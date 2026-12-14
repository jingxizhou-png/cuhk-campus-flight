// Bake the distant, fully 3D level of the streamed survey. Detailed tiles are
// not repacked: their native meshes, UVs and images still live in map/*.bin.
import {readFileSync as read, writeFileSync as write} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {inflateSync, deflateSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {MeshoptSimplifier} from 'meshoptimizer';
import {tiles} from './tiles.js';
import {surface} from './pilot.js';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
await MeshoptSimplifier.ready;
sharp.cache(false);

const raw=Buffer.concat(JSON.parse(read('map/manifest.json')).map(p=>read('map/'+p.name)));
const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
const groups=new Map(), groundMeshes=[], hashes=[];
let vertices=0, triangles=0;

async function buildTile(row, id) {
  const [,off,sz,len,n,m,wide,X,Y,Z,w,h,d]=row;
  hashes.push(createHash('sha256').update(raw.subarray(off,off+sz+len)).digest().subarray(0,16));
  const buf=inflateSync(raw.subarray(off,off+sz));
  const points=new Uint16Array(buf.buffer,buf.byteOffset,n*3);
  const end=(wide?14:10)*n;
  const uv=wide ? new Float32Array(Uint8Array.from(buf.subarray(6*n,end)).buffer)
                : new Uint16Array(buf.buffer,buf.byteOffset+6*n,n*2);
  const src=n>65535 ? new Uint32Array(Uint8Array.from(buf.subarray(end)).buffer)
                    : new Uint16Array(buf.buffer,buf.byteOffset+end,m);
  const {data,info}=await sharp(raw.subarray(off+sz,off+sz+len)).removeAlpha()
    .toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  const coords=new Float32Array(n*3), remap=new Uint32Array(n), unique=new Map();
  const rgb=new Float32Array(n*4);
  const scale=wide?1:1/65535;
  for(let j=0;j<n;j++){
    const k=j*3;
    coords[k]=X+w*points[k]/65535;
    coords[k+1]=Y+h*points[k+1]/65535;
    coords[k+2]=Z+d*points[k+2]/65535;
    // Weld vertices split only at UV seams. The near level keeps these seams.
    const key=Math.round(coords[k]*32)+65536*(Math.round(coords[k+1]*32)+65536*Math.round(coords[k+2]*32));
    if(!unique.has(key))unique.set(key,j);
    remap[j]=unique.get(key);
  }
  groundMeshes.push({geometry:{attributes:{position:{array:coords}},index:{array:src}}});
  const idx=new Uint32Array(m);
  for(let j=0;j<m;j+=3){
    const a=src[j]*2,b=src[j+1]*2,c=src[j+2]*2;
    const u=(uv[a]+uv[b]+uv[c])/3, v=(uv[a+1]+uv[b+1]+uv[c+1])/3;
    for(let p=j;p<j+3;p++){
      const q=src[p],r=(idx[p]=remap[q])*4;
      // Stay a little inside the photographed triangle, away from atlas padding.
      const x=Math.floor((uv[q*2]*.69+.31*u)*scale*info.width);
      const y=Math.floor((uv[q*2+1]*.69+.31*v)*scale*info.height);
      const i=3*(((y%info.height+info.height)%info.height)*info.width+(x%info.width+info.width)%info.width);
      rgb[r]+=data[i];rgb[r+1]+=data[i+1];rgb[r+2]+=data[i+2];rgb[r+3]++;
    }
  }
  const target=Math.min(m,Math.max(24,3*Math.ceil(m*.124/3)));
  let [lod]=MeshoptSimplifier.simplify(idx,coords,3,target,4,['ErrorAbsolute']);
  // Disconnected photogrammetry fragments sometimes prevent edge collapse.
  // Cluster only those tiles, preserving real survey vertices in each cell.
  if(lod.length>target*1.36){
    const map=new Uint32Array(n), reduced=new Uint32Array(lod.length);
    const size=Math.sqrt(Math.max(w*d,h*w,h*d,1)/target*6);
    for(const factor of [.62,.86,1.08,1.38,1.76,2.2,3]){
      const step=Math.max(.04,size*factor);
      unique.clear();
      for(let j=0;j<n;j++){
        const k=j*3;
        const key=Math.round(coords[k]/step)+65536*(Math.round(coords[k+1]/step)+65536*Math.round(coords[k+2]/step));
        if(!unique.has(key))unique.set(key,remap[j]);
        map[j]=unique.get(key);
      }
      let out=0;
      const seen=new Set();
      for(let j=0;j<lod.length;j+=3){
        const a=map[lod[j]],b=map[lod[j+1]],c=map[lod[j+2]];
        if(a===b||a===c||b===c)continue;
        const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
        const key=(lo*n+(a+b+c-lo-hi))*n+hi;
        if(seen.has(key))continue;
        seen.add(key);
        reduced[out++]=a;reduced[out++]=b;reduced[out++]=c;
      }
      if(out>0&&(out<=target*1.35||factor===3)){
        lod=reduced.slice(0,out);break;
      }
    }
  }
  if(!lod.length)lod=idx;
  const [mapping,count]=MeshoptSimplifier.compactMesh(lod);
  if(count>65535 || !count)throw Error('Unexpected tile size '+id+' '+count);
  const packed=new Uint16Array(count*3),colors=new Uint8Array(count*3);
  for(let k=0;k<mapping.length;k++){
    const j=mapping[k];
    if(j>=count)continue;
    for(let i=0;i<3;i++){
      packed[j*3+i]=points[k*3+i];
      colors[j*3+i]=Math.round(rgb[k*4+i]/rgb[k*4+3]);
    }
  }
  const key=Math.floor((X+w*.5)/168)+','+Math.floor((Z+d*.5)/168);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({id,count,packed,colors,idx:Uint16Array.from(lod)});
  vertices+=count;triangles+=lod.length/3;
}
for(let i=0;i<tiles.length;i++){
  await buildTile(tiles[i],i);
  if(i%250===0) console.log(i,vertices,triangles);
}
const output=[Buffer.from('CUHKHD01'),bytes(new Uint32Array([tiles.length,groups.size])),...hashes];
for(const group of groups.values()){
  const nv=group.reduce((a,t)=>a+t.count,0),ni=group.reduce((a,t)=>a+t.idx.length,0);
  output.push(bytes(new Uint32Array([group.length,nv,ni])));
  for(const t of group) {
    output.push(bytes(new Uint32Array([t.id,t.count,t.idx.length])),bytes(t.packed),bytes(t.colors),
      Buffer.alloc(t.count%2),bytes(t.idx),Buffer.alloc((4-(t.count*9+t.count%2+t.idx.length*2)%4)%4));
  }
}
function compress(name,data){
  const buf=deflateSync(data,{level:9});
  console.log(name,data.length,'=>',buf.length);
  write(name,buf);
}
compress('hd-terrain.bin',Buffer.concat(output));
console.log({vertices,triangles,groups:groups.size});
const ground=surface({children:groundMeshes});
const grid=new Uint16Array(2000*1832);
// Preserve the original collision surface independently of the visible LOD.
for(let z=0;z<1832;z++){
  let prev=0;
  for(let x=0;x<2000;x++){
    const h=Math.round(ground(x-770,z-980)*32);
    grid[z*2000+x]=h-prev;prev=h;
  }
}
compress('hd-ground.bin',bytes(grid));
