import {addRoofReturns} from './relief12.js';
import {addCourts} from './courts11.js';
// Extruded window runs recovered in survey space. Each run has its own glass
// and spandrel colour measured from its source triangles. No facade atlas.
import {addEsther} from './esther11.js';
import * as T from 'three';
import {openings} from './openings11.js';
import {stoneMaps, detail9} from './skin9.js';
export function addRelief11(scene){
 addEsther(scene);addCourts(scene);
 const buckets = new Map(), walls = new Map();
 for (const [id,x,z,a,b,runs] of openings) {
   if ([340,918,1108,120,205,1057,1085,848,906,1005,728,736,705,744].includes(id))continue;
   walls.set(id,[id,x,z,a,b]);
   const cell=Math.floor(x/104)+','+Math.floor(z/104);
   if(!buckets.has(cell)) buckets.set(cell,[]);
   for(const [l,r,y,h,n,...rgb] of runs)
     buckets.get(cell).push([x+b*l,y,z-a*l,a,b,r-l,h-y,n,...rgb]);
 }
 addRoofReturns(scene,walls);
 const shader=new T.ShaderMaterial({uniforms:stoneMaps,toneMapped:false,
   vertexShader:`
   attribute vec3 origin,extent,glass,frame;
   attribute vec2 axis;
   attribute vec3 extrude;
   varying vec3 pos,N,ink,surround,shape;
   varying vec2 uvM;
   varying float edge;
   void main(){
     uvM=position.xy*extent.xy+vec2(extrude.z,0.);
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
   // Integrate a finite-width strip over the pixel footprint. Clipping
   // both sides independently prevents subpixel posts becoming broad lines.
   float coverage(float d,float radius,float halfPixel){
     vec2 e=clamp((vec2(radius,-radius)-d)/(2.*halfPixel)+.5,0.,1.);
     return e.x-e.y;
   }
   void main(){
     float dist=length(cameraPosition-pos);
     if(dist>475.)discard;
     float width=shape.x/shape.z;
     float bay=uvM.x/width;
     vec2 p=min(uvM,shape.xy-uvM);
     float d=min(min(p.x,p.y),abs(fract(bay+.5)-.5)*width);
     vec2 aa=max(vec2(.003),fwidth(uvM)*.54);
     float post=coverage(abs(fract(bay+.5)-.5)*width,.029,aa.x);
     float jamb=max(coverage(p.x,.065,aa.x),coverage(p.y,.065,aa.y));
     float rand=fract(sin(floor(bay)*73.3+floor(pos.y-uvM.y+.005)*13.17)*147.72);
     // Differentiate recesses from the pale wall texels baked into
     // a low-resolution observation. Keep the sampled tint per row.
     vec3 base=ink*(.44+.41*rand)*vec3(.85,.926,1.);
     float split=abs(uvM.y-shape.y*.71);
     float narrow=abs(fract(bay)-.5)*width;
     float transom=max(coverage(split,.019,aa.y),coverage(narrow,.019,aa.x));
     vec3 c=pane9(base,pos,N,mod(floor(pos.x-N.z*uvM.x+.05)+floor(pos.z+N.x*uvM.x+.05),12.),.97);
     float canopy=shape.y-uvM.y;
     c*=.62+.38*smoothstep(.03,.23,canopy);
     c*=.72+.28*smoothstep(.02,.12,d);
     c*=mix(.78,1.,smoothstep(-aa.y,aa.y,uvM.y-shape.y*.71));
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
   extra.push(d0,shade,0,d0,shade,0,d1,shade,0,d1,shade,0);
   indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 quad(0,1,.155,.155,0,0,0);
 quad(1,1,.25,.25,-.015,.047,.89);
 quad(1,1,.25,-.015,.047,.047,1.12);
 quad(1,1,-.015,.25,-.015,-.015,.48);
 quad(0,0,.205,.205,-.04,.022,.74);
 quad(0,0,.205,-.015,.022,.022,1.07);
 // Close both ends of the glass with a physical jamb, including a
 // sheltered inner reveal and a return to the surveyed wall behind it.
 // Shared template, constant metre widths, no per-window draw calls.
 function jamb(side){
   const x=side>0?1:0;
   const section=[[0,-.019],[0,.197],[.014,.222],[.061,.222],[.061,.154]];
   const start=points.length/3;
   for(const [inset,depth] of section){
     points.push(x,0,depth,x,1,depth);
     const k=depth<0 ? .60 : inset===.061 && depth<.18 ? .50 : depth>.21 ? 1.08 : .79;
     extra.push(.022,k,-side*inset,-.015,k,-side*inset);
   }
   for(let i=start;i<points.length/3-2;i+=2){
     if(side>0)indices.push(i,i+1,i+3,i,i+3,i+2);
     else indices.push(i,i+3,i+1,i,i+2,i+3);
   }
 }
 jamb(-1);jamb(1);
 for(const [cell,entries] of buckets){
   const g=new T.InstancedBufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('extrude',new T.Float32BufferAttribute(extra,3));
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
