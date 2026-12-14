import * as T from 'three';
import { tiles } from './tiles.js';
import { roadAt } from './strip10.js';
import { getBytes, inflate, prepareMaterials, rangeReader } from './hd-files.js';

// Unpack the far LOD into spatial batches. Each patch keeps its own index
// span so that replacing one tile is atomic, even during a camera cut.
function unpack(data, group, material) {
  const header = new DataView(data);
  if (new TextDecoder().decode(new Uint8Array(data,0,8)) !== 'CUHKHD01' ||
      header.getUint32(8,true) !== tiles.length) throw Error('校园模型版本不匹配');
  const hashes = new Uint8Array(data.slice(16,16+16*tiles.length));
  const records = new Array(tiles.length);
  let offset = 16+hashes.byteLength;
  const word = () => {const n=header.getUint32(offset,true);offset+=4;return n};
  for(let i=0;i<header.getUint32(12,true);i++) {
    const count=word(),nv=word(),ni=word();
    const positions=new Float32Array(nv*3), colors=new Uint8Array(nv*3);
    const indices=nv>65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    const geometry=new T.BufferGeometry();
    const original=new indices.constructor(ni);
    let start=0,base=0;
    for(let j=0;j<count;j++) {
      const id=word(),n=word(),length=word();
      const row=tiles[id];
      const [,,,,,,,x,y,z,w,h,d]=row;
      const coords=new Uint16Array(data,offset,3*n);
      offset+=6*n;
      for(let k=0;k<n*3;k+=3) {
        positions[base*3+k]=x+w*coords[k]/65535;
        positions[base*3+k+1]=y+h*coords[k+1]/65535;
        positions[base*3+k+2]=z+d*coords[k+2]/65535;
      }
      colors.set(new Uint8Array(data,offset,n*3),base*3);
      offset+=3*n+n%2;
      const local=new Uint16Array(data,offset,length);
      offset=(offset+2*length+3)&~3;
      for(let k=0;k<length;k++) indices[start+k]=base+local[k];
      records[id]={
        id,row,geometry,original,start,length,
        sphere:new T.Sphere(new T.Vector3(x+w*.5,y+h*.5,z+d*.5),Math.hypot(w,h,d)*.5),
        level:0,want:0,attempts:0,retryAt:0,job:null,mesh:null,source:null,
      };
      start+=length;base+=n;
    }
    if(start!==ni||base!==nv)throw Error('地图索引不完整');
    original.set(indices);
    geometry.setIndex(new T.BufferAttribute(indices,1).setUsage(T.DynamicDrawUsage));
    geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    geometry.setAttribute('color',new T.BufferAttribute(colors,3,true));
    geometry.computeBoundingSphere();
    group.add(new T.Mesh(geometry,material));
  }
  if(offset!==data.byteLength)throw Error('地图长度不匹配');
  return {records,hashes};
}

function toggleBase(t,show) {
  const attribute=t.geometry.index, end=t.start+t.length;
  if(show)attribute.array.set(t.original.subarray(t.start,end),t.start);
  else attribute.array.fill(0,t.start,end);
  attribute.needsUpdate=true;
}

export function decodeGround(buffer) {
  const grid=new Uint16Array(buffer);
  if(grid.length!==2000*1832)throw Error('飞行地形数据不完整');
  for(let i=0;i<grid.length;i++)if(i%2000)grid[i]+=grid[i-1];
  return (x,z)=>{
    const road=roadAt(x,z);
    if(road)return road.y;
    x=T.MathUtils.clamp(x+770,1,1998);
    z=T.MathUtils.clamp(z+980,1,1830);
    const i=(z|0)*2000+(x|0),u=x%1,v=z%1;
    return ((grid[i]*(1-u)+grid[i+1]*u)*(1-v)+(grid[i+2000]*(1-u)+grid[i+2001]*u)*v)/32;
  };
}

function freeBitmap(image) {
  if(image?.close)image.close();
  else if(image?.getContext)image.width=image.height=1;
}

async function decodeTexture(blob,width,height,limit) {
  const ratio=Math.min(1,limit/Math.max(width,height));
  const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio));
  let image,url;
  try {
    // WebKit can reject resize options or return the original dimensions.
    if(typeof createImageBitmap==='function') {
      const options={premultiplyAlpha:'none',colorSpaceConversion:'none'};
      if(ratio<1)Object.assign(options,{resizeWidth:w,resizeHeight:h,resizeQuality:'high'});
      try {image=await createImageBitmap(blob,options)} catch { /* use the image decoder below */ }
    }
    if(!image) {
      url=URL.createObjectURL(blob);
      image=new Image(); image.src=url;
      await image.decode();
    }
    if(image.width===w&&image.height===h)return image;
    const canvas=document.createElement('canvas');
    canvas.width=w;canvas.height=h;
    const ctx=canvas.getContext('2d',{alpha:false});
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,0,0,w,h);
    freeBitmap(image);
    return canvas;
  } finally { if(url)URL.revokeObjectURL(url); }
}

// A recessed underlay seals subpixel cracks between neighbouring LODs.
// Sample a local minimum so it cannot cover a doorway or a practice road.
function underlay(ground,map) {
  const g=new T.PlaneGeometry(1980,1818,330,303);
  g.rotateX(-Math.PI/2);
  g.translate(229,0,-65);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),z=p.getZ(i);
    let y=ground(x,z);
    for(const u of [-5,5]) for(const v of [-5,5])y=Math.min(y,ground(x+u,z+v));
    p.setY(i,y-8);
    g.attributes.uv.setXY(i,(x+800)/2048,(z+1024)/2048);
  }
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({map,color:0xcbd0c8,toneMapped:false}));
  mesh.raycast=()=>{};
  mesh.renderOrder=2;
  return mesh;
}

// Facade UVs are in the original photograph's pixel space. Keep that scale
// when swapping between the overview and the closest two detailed plates.
function facadeFocus(scene,redraw) {
  const photos=new Map();
  scene.updateMatrixWorld(true);
  scene.traverse(mesh=>{
    const slot=mesh.material?.uniforms?.plate;
    const tex=slot?.value;
    if(!tex?.userData?.detail)return;
    if(!photos.has(tex))photos.set(tex,{tex,slots:new Set(),bounds:[],retryAt:0});
    const photo=photos.get(tex);
    photo.slots.add(slot);
    if(!mesh.geometry.boundingSphere)mesh.geometry.computeBoundingSphere();
    photo.bounds.push(mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld));
  });
  let busy=false;
  async function upgrade(t){
    busy=true;
    const task=t.job=new AbortController();
    let url;
    try{
      const blob=await t.tex.userData.detail(task.signal);
      if(task.signal.aborted)return;
      const image=new Image();
      image.src=url=URL.createObjectURL(blob);
      await image.decode();
      if(task.signal.aborted)return;
      const hi=t.hi=new T.Texture(image);
      hi.colorSpace=T.SRGBColorSpace;
      hi.anisotropy=12;
      hi.needsUpdate=true;
      for(const slot of t.slots)slot.value=hi;
      redraw();
    }catch(error){
      if(!task.signal.aborted){
        t.retryAt=performance.now()+30000;
        console.warn('Building detail',t.tex.name,error.message);
      }
    }finally{
      if(url)URL.revokeObjectURL(url);
      t.job=null;
      busy=false;
      pump();
    }
  }
  function pump(){
    if(busy)return;
    const t=[...photos.values()].find(t=>t.keep&&!t.hi&&t.retryAt<=performance.now());
    if(t)upgrade(t);
  }
  return (camera,frustum)=>{
    const near=[];
    for(const t of photos.values()){
      let distance=Infinity;
      if(camera)for(const b of t.bounds){
        if(frustum.intersectsSphere(b))distance=Math.min(distance,b.distanceToPoint(camera.position));
      }
      t.distance=distance * (t.keep ? .8 : 1);
      if(t.distance<180)near.push(t);
    }
    const top=near.sort((a,b)=>a.distance-b.distance).slice(0,2);
    for(const t of photos.values()){
      t.keep=top.includes(t);
      if(t.keep)continue;
      t.job?.abort();
      if(!t.hi)continue;
      for(const slot of t.slots)slot.value=t.tex;
      t.hi.dispose();
      t.hi=null;
    }
    pump();
  };
}

export async function streamEarth(scene, notify, redraw, api) {
  const progress=[0,0,0,0];
  const report=i=>bytes=>{
    progress[i]=bytes;
    const mb=progress.reduce((a,b)=>a+b,0)/1e6;
    notify(Math.min(.92,mb/25),'正在载入三维实景　'+mb.toFixed(1)+' MB');
  };
  const [terrain,field,manifest]=await Promise.all([
    getBytes('../v11/hd-terrain.bin',report(0)).then(inflate),
    getBytes('../v11/hd-ground.bin',report(1)).then(inflate),
    getBytes('../v11/map/manifest.json').then(r=>r.text()).then(JSON.parse),
    prepareMaterials(report(2)),api.loadSurfaces(),api.photosReady(),
  ]);
  notify(.96,'正在准备原版三维场景');
  const group=new T.Group();
  group.userData.surveyBase=true;
  scene.add(group);
  const tour={value:false},cast=api.cast;
  const overhead=new T.TextureLoader().load('../v11/quick-campus.webp',redraw);
  overhead.flipY=false;
  overhead.colorSpace=T.SRGBColorSpace;
  overhead.anisotropy=4;
  const {records,hashes}=unpack(terrain,group,api.tileMaterial(tour,cast,overhead));
  const readTile=rangeReader(manifest,hashes);
  const facades=facadeFocus(scene,redraw);
  const ground=decodeGround(field);
  group.add(underlay(ground,overhead));
  const ray=new T.Raycaster(),frustum=new T.Frustum(),future=new T.Frustum();
  const matrix=new T.Matrix4(),vector=new T.Vector3();
  let high=false, active=0,queue=[],suspended=false,started=0,ready=0;
  const residents=new Set();
  const mobile=matchMedia('(any-pointer: coarse)').matches || navigator.maxTouchPoints>0;
  const workers=mobile?3:5;
  function drop(t) {
    t.want=0;
    t.job?.abort();
    if(!t.mesh)return;
    toggleBase(t,true);
    const {material,geometry}=t.mesh;
    group.remove(t.mesh);
    freeBitmap(material.map.image);
    material.map.dispose(); material.dispose(); geometry.dispose();
    t.mesh=t.source=null;t.level=0;
    residents.delete(t);
  }
  async function refine(t) {
    const job=t.job=new AbortController();
    active++;
    let geometry;
    try {
      const {signal}=job;
      const [,,sz,len]=t.row;
      let source=t.source;
      if(!source){
        const tile=await readTile(t.id,t.row,signal);
        if(signal.aborted)return;
        const bytes=new Uint8Array(await tile.arrayBuffer());
        const [w,h]=api.imageSize(bytes,sz,len);
        const type=bytes[sz]===137?'image/png':'image/jpeg';
        source={blob:tile.slice(sz,sz+len,type),w,h};
        const data=await inflate(tile.slice(0,sz));
        if(signal.aborted)return;
        geometry=api.tileGeometry(data,t.row);
      }
      const level=Math.min(t.want,Math.max(source.w,source.h));
      const bitmap=await decodeTexture(source.blob,source.w,source.h,level);
      if(signal.aborted||!t.want||suspended){freeBitmap(bitmap);return}
      const tex=new T.Texture(bitmap);
      tex.flipY=false;
      tex.colorSpace=T.SRGBColorSpace;
      tex.wrapS=tex.wrapT=T.RepeatWrapping;
      tex.anisotropy=level>=512?16:6;
      tex.onUpdate=texture=>{freeBitmap(texture.image);texture.onUpdate=null};
      tex.needsUpdate=true;
      if(!t.mesh){
        const material=api.tileMaterial(tour,cast);
        material.map=tex;
        t.mesh=new T.Mesh(geometry,material);
        t.mesh.name=t.row[0];
        t.source=source;
        geometry=null;
        group.add(t.mesh);
        residents.add(t);
        toggleBase(t,false);
        ready++;
      }else{
        const mat=t.mesh.material;
        freeBitmap(mat.map.image);
        mat.map.dispose(); mat.map=tex;
      }
      t.level=level;t.attempts=t.retryAt=0;
      redraw();
    }catch(error){
      if(!job.signal.aborted){
        // Keep the distant mesh visible. A failed tile cannot block a launch.
        t.attempts++;
        t.retryAt=performance.now()+(t.attempts<3?1800:60000);
        console.warn('HD tile',t.row[0],error.message);
      }
    }finally{
      geometry?.dispose();
      active--;t.job=null;
      pump();
    }
  }
  function pump(){
    while(!suspended && active<workers && queue.length){
      const t=queue.shift();
      if(t.want&&!t.job&&t.level!==t.want&&performance.now()>=t.retryAt)refine(t);
    }
  }
  function focus(camera,centre,distance,air,ahead){
    if(!started)started=performance.now();
    suspended=false;
    tour.value=air==='tour';
    frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(ahead)future.setFromProjectionMatrix(matrix.multiplyMatrices(ahead.projectionMatrix,ahead.matrixWorldInverse));
    facades(high?camera:null,frustum);
    const ranked=[];
    for(const t of records){
      const b=t.sphere, here=frustum.intersectsSphere(b);
      t.want=0;
      if(!here && !(ahead&&future.intersectsSphere(b)))continue;
      const d=Math.max(1,camera.position.distanceTo(b.center)-b.radius*.68);
      vector.copy(b.center).project(camera);
      const central=1/(1+.5*vector.x**2+.36*vector.y**2);
      // Hysteresis retains an existing atlas at tier boundaries and keeps
      // the central route sharp while adjacent tiles are still downloading.
      t.rank=(here?1:.32)*(.4+.6*central)*Math.sqrt(Math.min(55,b.radius))/d*
        (t.mesh||t.job?1.25:1);
      ranked.push(t);
    }
    ranked.sort((a,b)=>b.rank-a.rank);
    let vertices=0,bytes=0,count=0;
    queue=[];
    const now=performance.now();
    for(const t of ranked){
      if(count>=(mobile?(high?112:80):180))break;
      if(bytes+t.row[3]>(mobile?25:50)*1e6||vertices+t.row[4]>(mobile?780000:1600000))continue;
      let level=count<4?1536:count<14?1024:count<42?512:256;
      if(!high)level=Math.min(level,768);
      if(!mobile&&high&&count<8)level=2048;
      if(t.source)level=Math.min(level,Math.max(t.source.w,t.source.h));
      t.want=level;
      vertices+=t.row[4];bytes+=t.row[3];count++;
      if(!t.job&&t.level!==level&&now>=t.retryAt)queue.push(t);
    }
    for(const t of residents)if(!t.want)drop(t);
    for(const t of records)if(t.job&&!t.want)t.job.abort();
    pump();
  }
  return {
    height:ground,ground,group,focus,
    high(value){high=value},
    aircraft(p){
      if(p)cast.value.set(p.x,p.y,p.z,p.yaw);
      else cast.value.y=-100;
    },
    pick(camera,x,y){
      ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera);
      return ray.intersectObjects(group.children,false)[0]?.point;
    },
    retry(){
      for(const t of records)if(t.want&&t.attempts&&!t.job){
        t.attempts=t.retryAt=0;
        if(!queue.includes(t))queue.push(t);
      }
      pump();
    },
    suspend(){
      suspended=true;queue=[];ready=started=0;
      facades(null);
      for(const t of records)drop(t);
    },
    stats(){
      // Never gate the first frame, a cut or a close-up on a distant request.
      const refining=active+queue.length;
      const waiting=ready<6&&performance.now()-started<2400;
      return {active:waiting?active:0,pending:waiting?queue.length:0,
        visible:residents.size,refining,failed:records.filter(t=>t.want&&t.attempts).length};
    },
  };
}
