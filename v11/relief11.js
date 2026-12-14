import {addCourts} from './courts11.js';
// Extruded window runs recovered in survey space. Each run has its own glass
// and spandrel colour measured from its source triangles. No facade atlas.
import {addEsther} from './esther11.js';
import * as T from 'three';
import {openings} from './openings11.js';
import {stoneMaps, detail9} from './skin9.js';
export function addRelief11(scene){
 addEsther(scene);addCourts(scene);
 const buckets = new Map();
 for (const [id,x,z,a,b,runs] of openings) {
   if ([120,205,1057,1085,848,906,1005,728,736,705,744].includes(id))continue;
   const cell=Math.floor(x/104)+','+Math.floor(z/104);
   if(!buckets.has(cell)) buckets.set(cell,[]);
   for(const [l,r,y,h,n,...rgb] of runs)
     buckets.get(cell).push([x+b*l,y,z-a*l,a,b,r-l,h-y,n,...rgb]);
 }
 const shader=new T.ShaderMaterial({uniforms:stoneMaps,toneMapped:false,
   vertexShader:`
   attribute vec3 origin,extent,glass,frame;
   attribute vec2 axis,extrude;
   varying vec3 pos,N,ink,surround,shape;
   varying vec2 uvM;
   varying float edge;
   void main(){
     uvM=position.xy*extent.xy;
     N=vec3(axis.x,0.,axis.y);
     pos=origin+vec3(axis.y*uvM.x,uvM.y+extrude.x,-axis.x*uvM.x)+N*position.z;
     edge=extrude.y;
     shape=extent;
     ink=pow(glass,vec3(2.18)); surround=pow(frame,vec3(2.18));
     gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
   }`,
   fragmentShader:detail9+`
   varying vec3 pos,N,ink,surround,shape;
   varying vec2 uvM;
   varying float edge;
   void main(){
     float dist=length(cameraPosition-pos);
     if(dist>475.)discard;
     float width=shape.x/shape.z;
     float bay=uvM.x/width;
     vec2 p=min(uvM,shape.xy-uvM);
     float d=min(min(p.x,p.y),abs(fract(bay+.5)-.5)*width);
     float aa=max(.003,max(fwidth(uvM.x),fwidth(uvM.y))*.55);
     float post=1.-smoothstep(.029-aa,.029+aa,d);
     float jamb=1.-smoothstep(.065-aa,.065+aa,min(p.x,p.y));
     float rand=fract(sin(floor(bay)*73.3+floor(pos.y-uvM.y+.005)*13.17)*147.72);
     // Differentiate recesses from the pale wall texels baked into
     // a low-resolution observation. Keep the sampled tint per row.
     vec3 base=ink*(.44+.41*rand)*vec3(.85,.926,1.);
     float split=abs(uvM.y-shape.y*.71);
     float narrow=abs(fract(bay)-.5)*width;
     float transom=1.-smoothstep(.019-aa,.019+aa,min(split,narrow));
     vec3 c=pane9(base,pos,N,mod(floor(pos.x-N.z*uvM.x+.05)+floor(pos.z+N.x*uvM.x+.05),12.),.97);
     float canopy=shape.y-uvM.y;
     c*=.62+.38*smoothstep(.03,.23,canopy);
     c*=.72+.28*smoothstep(.02,.12,d);
     c*=mix(.78,1.,smoothstep(-aa,aa,uvM.y-shape.y*.71));
     float bar=max(max(post,jamb),transom*.82);
     vec3 rim=mix(ink,surround,.96)*(.58+.58*smoothstep(.002,.03,d));
     c=mix(c,rim,bar);
     if(edge>.1)c=surround*edge;
     gl_FragColor=vec4(c,1.);
     #include <colorspace_fragment>
   }`});
 // x is along the facade, y scales with window height, z is physical depth.
 const points=[],extra=[],indices=[];
 function quad(y0,y1,z0,z1,d0,d1,shade){
   const base=points.length/3;
   points.push(0,y0,z0,1,y0,z0,1,y1,z1,0,y1,z1);
   extra.push(d0,shade,d0,shade,d1,shade,d1,shade);
   indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 quad(0,1,.155,.155,0,0,0);
 quad(1,1,.25,.25,-.015,.047,.89);
 quad(1,1,.25,-.015,.047,.047,1.12);
 quad(1,1,-.015,.25,-.015,-.015,.48);
 quad(0,0,.205,.205,-.04,.022,.74);
 quad(0,0,.205,-.015,.022,.022,1.07);
 for(const [cell,entries] of buckets){
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('extrude',new T.Float32BufferAttribute(extra,2));
   g.setIndex(indices);g.instanceCount=entries.length;
   const box=new T.Box3();
   for (const [x,y,z,a,b,w,h] of entries){
     box.expandByPoint(new T.Vector3(x,y,z));
     box.expandByPoint(new T.Vector3(x+b*w,y+h,z-a*w));
   }
   g.boundingSphere=box.expandByScalar(.48).getBoundingSphere(new T.Sphere());
   for(const [key,first,count] of [['origin',0,3],['axis',3,2],['extent',5,3],['glass',8,3],['frame',11,3]]){
     const vals=entries.flatMap(v=>v.slice(first,first+count));
     g.setAttribute(key,new T.InstancedBufferAttribute(first>=8?new Uint8Array(vals):new Float32Array(vals),count,first>=8));
   }
   const mesh=new T.Mesh(g,shader);mesh.name='Survey windows '+cell;
   mesh.raycast=()=>{};scene.add(mesh);
 }
}
