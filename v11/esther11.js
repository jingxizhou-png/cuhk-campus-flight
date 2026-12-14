import * as T from 'three';
import {photoQuad,sitePhoto} from './photo10.js';
// Esther Lee Building. World planes independently fitted to LandsD faces.
// Source pixels in ELB.jpg (5312 x 2988), never re-encoded for runtime use.
export function addEsther(scene) {
 const tex=sitePhoto('est.jpg');
 const strips=[],pilasters=[];
 function face(x,z,nx,nz,l,r,hi,y,raw,n,rows,shade){
   const d=l>16?-3.02:.24, pos=(u,h,t=d)=>[x+u*nz+t*nx,h,z-u*nx+t*nz];
   const pts=raw.map(([a,b])=>[a+1440,b+280]);
   photoQuad(scene,tex,[pos(l,hi),pos(r,hi),pos(r,y),pos(l,y)],pts,shade);
   const width=(r-l)/n, height=(hi-y)/rows;
   for(let i=0;i<n;i++){
     for(let k=0;k<rows;k++){
       const t=hi-(k+.22)*height;
       strips.push([pos(l+width*(i+.5),t,d+.14),width*.86,.079,.32,Math.atan2(nx,nz)]);
     }
     pilasters.push([pos(l+width*i,(hi+y)*.5,d+.055),.16,hi-y,.14,Math.atan2(nx,nz)]);
   }
 }
 face(386.769,640.465,.876,-.482,-8.6,18.76,71.25,57.075,[[501,172],[1274,462],[1264,881],[476,640]],4,4,.85);
 for(const k of [0,1,2]){
  face(386.769,640.465,.876,-.482,-8.6,18.76,57.075-k*7.08,49.995-k*7.08,[[489,421],[1268,685],[1264,881],[476,640]],4,2,.95);
 }
 const red=[[1313,544],[1486,591],[1495,916],[1328,863]];
 for(const [x,z] of [[377.979,620.117],[365.036,596.625]]){
   face(x,z,.875,-.483,-3.21,3.21,68.22,57.58,red,1,3,.82);
   face(x,z,.875,-.483,-3.21,3.21,46.94,36.30,red,1,3,.79);
   face(x,z,.875,-.483,-3.21,3.21,57.58,46.94,red,1,3,.87);
 }
 face(372.457,607.882,.875,-.483,-10.13,10.13,68.28,43.36,[[1497,590],[1950,756],[1990,1278],[1507,1190]],3,7,.91);
 face(372.457,607.882,.875,-.483,16.75,29.91,68.24,43.36,[[2063,859],[2253,915],[2295,1298],[2076,1239]],2,7,.82);
 function bars(list,c){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:c}),list.length);
  const obj=new T.Object3D();
  list.forEach(([xyz,w,h,d,yaw],i)=>{
    obj.position.set(...xyz);obj.rotation.y=yaw;obj.scale.set(w,h,d);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)
  });scene.add(mesh);
 }
 bars(strips,0x646265);bars(pilasters,0xbfb9b1);
}
