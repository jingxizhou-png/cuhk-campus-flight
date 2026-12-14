// Bake the real survey once so the lightweight player never downloads the
// 390 MB mesh or starts a GPU context. Run from any directory with Node 22+
// and sharp 0.34.5. The source imagery and attribution are in REFERENCES.md.
import { readFileSync as read } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { tiles } from './tiles.js';
import { relief } from './ridges.js';
import { harbour } from './harbour.js';
import { skyPanorama } from './sky-panorama.js';
import { skyline } from './shoreline.js';
import { roadAt } from './strip10.js';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
sharp.cache(false);
const W = 2048, N = W * 2;
const height = new Float32Array(N*N).fill(-1), rgb = Buffer.alloc(N*N*3);
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
const byte = x => clamp(Math.round(x),0,255);
const image = (a,w,h,channels) => sharp(a,{raw:{width:w,height:h,channels}});
const writeHeights = (a,w,name) => image(a,w,w,1).toColourspace('b-w').png({compressionLevel:9}).toFile(name);
const asJpeg = src => Buffer.from(src.split(',')[1],'base64');

// Render an orthographic depth pass with two sub-samples per axis. Coordinates
// are metres east/south of the library. UVs use the original top-left origin.
const raw=Buffer.concat(JSON.parse(read('map/manifest.json')).map(part=>read('map/'+part.name)));
function raster(row,tex,w,h){
  const [,off,sz,,count,indices,wide,X,Y,Z,sx,sy,szv]=row;
  const bytes=inflateSync(raw.subarray(off,off+sz));
  const p=new Uint16Array(bytes.buffer,bytes.byteOffset,3*count);
  const begin=6*count, end=begin+count*(wide?8:4);
  const uv=wide ? new Float32Array(Uint8Array.from(bytes.subarray(begin,end)).buffer)
                : new Uint16Array(bytes.buffer,bytes.byteOffset+begin,2*count);
  const ix=count>65535 ? new Uint32Array(Uint8Array.from(bytes.subarray(end)).buffer)
                       : new Uint16Array(bytes.buffer,bytes.byteOffset+end,indices);
  const v=new Float32Array(count*5);
  for(let i=0;i<count;i++){
    v[i*5]=(X+800+sx*p[i*3]/65535)*2-.5;
    v[i*5+1]=(Z+1024+szv*p[i*3+2]/65535)*2-.5;
    v[i*5+2]=Y+sy*p[i*3+1]/65535;
    v[i*5+3]=uv[i*2]*w/(wide?1:65535);
    v[i*5+4]=uv[i*2+1]*h/(wide?1:65535);
  }
  for(let k=0;k<indices;k+=3){
    const a=ix[k]*5,b=ix[k+1]*5,c=ix[k+2]*5;
    const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
    const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay,det=dx*ey-dy*ex;
    if(Math.abs(det)<1e-7)continue;
    const x0=Math.ceil(Math.min(ax,bx,cx)),x1=Math.floor(Math.max(ax,bx,cx));
    const y0=Math.ceil(Math.min(ay,by,cy)),y1=Math.floor(Math.max(ay,by,cy));
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const t=((x-ax)*ey-(y-ay)*ex)/det,r=((y-ay)*dx-(x-ax)*dy)/det;
      if(t<-.0001 || r<-.0001 || r+t>1.0001)continue;
      const s=1-t-r, i=y*N+x, e=v[a+2]*s+v[b+2]*t+v[c+2]*r;
      if(e<=height[i])continue;
      const u=Math.floor(v[a+3]*s+v[b+3]*t+v[c+3]*r),vv=Math.floor(v[a+4]*s+v[b+4]*t+v[c+4]*r);
      const j=(((vv%h+h)%h)*w+(u%w+w)%w)*3;
      height[i]=e;
      rgb[i*3]=tex[j];rgb[i*3+1]=tex[j+1];rgb[i*3+2]=tex[j+2];
    }
  }
}
let done=0;
for (const row of tiles) {
  const [,off,sz,size]=row;
  const {data,info}=await sharp(raw.subarray(off+sz,off+sz+size)).removeAlpha().toColourspace('srgb').raw().toBuffer({resolveWithObject:true});
  raster(row,data,info.width,info.height);
  if(++done%250===0)console.log('Survey',done,'/',tiles.length);
}

const DEM=new Int16Array(Uint8Array.from(Buffer.from(relief,'base64')).buffer);
const sat=await sharp(asJpeg(harbour)).removeAlpha().raw().toBuffer();
function backdrop(x,z,colors,i){
  const s=clamp(200+x/50,0,399.99),t=clamp(200+z/50,0,399.99);
  const k=(t|0)*401+(s|0),u=s%1,v=t%1;
  const alt=Math.max(0,(DEM[k]*(1-u)+DEM[k+1]*u)*(1-v)+(DEM[k+401]*(1-u)+DEM[k+402]*u)*v);
  const j=((10484.7+1.0006*x+.0214*z)/10|0)+2096*((10477.2+1.0006*z-.0214*x)/10|0);
  const r=sat[j*3],g=sat[j*3+1],b=sat[j*3+2];
  const water=alt<4 && (r+2*g+b)<275 && (x>875||Math.abs(z)>880);
  if(water){
    colors[i]=40+r*.29; colors[i+1]=101+g*.32; colors[i+2]=128+b*.28;
    return 0;
  }
  const gain=clamp(1+(DEM[k]-DEM[k+1]+DEM[k]-DEM[k+401])*.004,.72,1.22);
  colors[i]=byte(12+r*gain);colors[i+1]=byte(19+g*gain);colors[i+2]=byte(20+b*gain);
  return alt;
}
const F=1024,far=Buffer.alloc(F*F*3),farH=Buffer.alloc(F*F);
for(let n=0;n<F*F;n++)farH[n]=byte(backdrop(((n%F)-512)*16,((n/F|0)-512)*16,far,n*3)/4);
for(const [x,z,y,h,w] of skyline){
  const i=Math.round(z/16+512)*F+Math.round(x/16+512);
  if(Math.abs(x)<1100 && Math.abs(z)<1000)continue;
  farH[i]=Math.max(farH[i],byte((y+h)/4));
  far[i*3]=144;far[i*3+1]=152;far[i*3+2]=156;
}
const surface=Buffer.alloc(W*W*3),elev=Buffer.alloc(W*W);
for(let i=0;i<W*W;i++){
  const x=i%W-800,z=(i/W|0)-1024;
  const offset=((i/W|0)*2*N+i%W*2);
  let r=0,g=0,b=0,h=0,n=0;
  for(let dy=0;dy<=N;dy+=N)for(let j=offset+dy;j<offset+dy+2;j++){
    if(height[j]<0)continue;
    h+=height[j];r+=rgb[j*3];g+=rgb[j*3+1];b+=rgb[j*3+2];n++;
  }
  const lane=roadAt(x+.5,z+.5);
  if(lane){
    const dist=Math.abs(lane.offset), mall=lane.r.id===2;
    const stripe=dist>lane.r.width/2-.8||(!mall&&Math.abs(dist-2.2)<.52&&lane.s%9<4);
    const value=stripe?231:mall?161+((lane.s%4|0)===0?-14:0):76;
    const edge=mall&&dist>5;
    surface[i*3]=value+(edge?18:0);surface[i*3+1]=value-(edge?38:0);surface[i*3+2]=value-(mall?20:0);
    elev[i]=byte(lane.y);
  }else if(n){
    const lum=(r+g+b)/(3*n);
    surface[i*3]=byte((r/n-lum)*1.22+lum*1.10+3);
    surface[i*3+1]=byte((g/n-lum)*1.19+lum*1.095+4);
    surface[i*3+2]=byte((b/n-lum)*1.15+lum*1.055+4);
    elev[i]=byte(h/n);
  }else elev[i]=byte(backdrop(x,z,surface,i*3));
}
const outputs=await Promise.all([
  image(surface,W,W,3).webp({quality:85}).toFile('quick-campus.webp'),
  writeHeights(elev,W,'quick-elevation.png'),
  image(far,F,F,3).webp({quality:76}).toFile('quick-ridges.webp'),
  writeHeights(farH,F,'quick-relief.png'),
  sharp(asJpeg(skyPanorama)).resize(2048,1024).extract({left:0,top:100,width:2048,height:400}).webp({quality:82}).toFile('quick-sky.webp'),
]);
console.log(outputs.map(o=>o.size));
