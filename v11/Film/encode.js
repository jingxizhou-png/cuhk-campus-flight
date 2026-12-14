import { stoneMaps } from './skin9.js';
import {createAircraft} from './aircraft.js';
function recorder(low){
 const tasks=new Set();
 const tgt=new Mp4Muxer.StreamTarget({chunked:true,chunkSize:524288,onData(b,pos){
    let s='';for(let a=0;a<b.length;a+=16384)s+=String.fromCharCode(...b.subarray(a,a+16384));
    let t=part(pos,btoa(s));tasks.add(t);t.then(()=>tasks.delete(t));
 }});
 const mux=new Mp4Muxer.Muxer({target:tgt,video:{codec:'avc',width:3840,height:2160,frameRate:30},firstTimestampBehavior:'offset',fastStart:false});
 let count=0,encoded=0,err;
 const enc=new VideoEncoder({output:(chunk,meta)=>{mux.addVideoChunk(chunk,meta);encoded++},error:e=>{err=e;console.error('encode',e.message)}});
 if(low===1)enc.configure({codec:'avc1.640033',width:3840,height:2160,bitrate:67000000,framerate:30,latencyMode:'realtime',avc:{format:'avc'}});
 const m=document.createElement('canvas');m.width=innerWidth;m.height=innerHeight;
 const c=m.getContext('2d',{alpha:false});
 const gl=r.getContext();
 const loaded=Object.values(stoneMaps).every(({value:t})=>t.image.width===4096&&t.image.height===4096);
 if(!loaded) throw Error('4K material failure');
 const finish=async()=>{
   if(low===1){await enc.flush();enc.close();mux.finalize();await Promise.all([...tasks]);}
   return {count,encoded,loaded:textureCount,failed:e.stats().failed};
 };
 const textureCount=Object.keys(stoneMaps).length;
 const record=async(keyFrame=false)=>{
  if(low!==1)return;
  const q=e.stats();
  if(err)throw err;
  if(q.active||q.pending||q.failed||gl.drawingBufferWidth!==3840||gl.drawingBufferHeight!==2160||gl.isContextLost())throw Error('Unfinished '+count);
  const v=new VideoFrame(m,{timestamp:Math.round(count*1e6/30),duration:Math.round(1e6/30)});
  enc.encode(v,{keyFrame:keyFrame||count%90===0});v.close();count++;
  while(enc.encodeQueueSize>4&&!err)await new Promise(f=>setTimeout(f,4));
 };
 const grab=async(name,q=.96)=>snap(name,m.toDataURL('image/jpeg',q).split(',')[1]);
 return {m,c,finish,record,grab};
}
const shotSet=(pose,roll=0)=>{
 const [x,y,z,a,b,k,f]=pose;
 cam.position.set(x,y,z);cam.fov=f;cam.near=.56;cam.far=1270;cam.aspect=16/9;
 const target=new T.Vector3(a,b,k);
 cam.lookAt(target);cam.rotateZ(roll);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 return {target,d:cam.position.distanceTo(target)}
};
