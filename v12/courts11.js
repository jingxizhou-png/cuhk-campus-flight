import * as T from 'three';
import {sitePhoto,photoQuad} from './photo10.js';
// Site-specific fenestration from CUHK AVSU, surveyed wall sections in metres.
export function addCourts(scene){
 const red=[],white=[];
 function quad(tex,x,z,a,b,l,r,y,h,depth,uv,levels,gain=.60){
   const pos=(u,v,f=depth)=>[x+b*u+a*f,v,z-a*u+b*f];
   photoQuad(scene,tex,[pos(l,h),pos(r,h),pos(r,y),pos(l,y)],uv,gain);
   if(levels>0){
     for(let k=0;k<levels;k++){
       const t=h-(k+.26)*(h-y)/levels;
       red.push([pos((l+r)/2,t,depth+.17),r-l,.12,.38,Math.atan2(a,b)]);
     }
     white.push([pos((l+r)/2,(h+y)/2,depth+.02),.115,h-y,.09,Math.atan2(a,b)]);
   }
 }
 const sino=sitePhoto('sino.jpg'),wong=sitePhoto('wong.jpg');
 const sr=[[422,143],[537,129],[550,296],[423,302]];
 const sl=[[190,174],[289,160],[286,320],[167,329]];
 const wl=[[75,42],[273,42],[247,324],[1,324]];
 const wr=[[482,42],[684,42],[702,242],[494,242]];
 function glass(tex,x,z,a,b,l,r,uv){

   for(const k of [0,1]){
     const section=uv;
     quad(tex,x,z,a,b,l,r,32.8+k*10.38,43.18+k*10.38,.33,section,uv===wr?2:3,.53);
   }
   if(a>.85 && x<272 && x!==270.085 && x!==250.475){
     const top=tex===sino ? [[421,80],[525,65],[527,98],[421,112]] : [[76,4],[273,4],[272,39],[74,39]];
     quad(tex,x,z,a,b,l,r,53.56,57.86,-.29,top,0,.56);
   }
 }
 glass(sino,249.391,456.913,.863,-.505,-4.71,4.72,sl);
 glass(sino,235.361,432.973,.864,-.504,-13.79,-4.31,sr);
 glass(wong,270.15,492.286,.863,-.506,-4.68,4.69,wl);
 glass(wong,262.972,479.688,.86,-.51,-.19,9.3,wr);
 for(const [x,z,tex,uv] of [[245.073,432.267,sino,sr],[286.505,503.012,wong,wl],[289.778,491.329,wong,wl],[270.085,457.707,sino,sr],[250.475,424.159,sino,sr]]){
   const side=z===432.267||z===503.012,a=side?.508:.863,b=side?.861:-.505;
   for(const u of [-1,1]){
     const w=side?8.56:8.3;
     glass(tex,x,z,a,b,u===-1?-w:0,u===-1?0:w,uv);
   }
 }
 function tower(tex,x,z,a,b){
   const isS=tex===sino;
   const proj=isS?[[334,128],[376,124],[372,342],[325,347]]:[[340,23],[407,23],[416,312],[327,312]];
   const wall=isS?[[308,41],[324,39],[314,312],[297,314]]:[[285,2],[330,2],[314,285],[262,285]];
   for(const [l,r] of [[-4.5,-2.04],[2.04,4.49]])quad(tex,x,z,a,b,l,r,32.8,62.98,.34,wall,0,.73);
   for(const k of [0,1]){
    const y=34+k*12.15;
    // The projecting stair windows meet at a ridge. Use two projection
    // planes so the return is still visible in a lateral fly-by.
    const point=(u,h,d)=>[x+b*u+a*d,h,z-a*u+b*d];
    const mid=(u,v)=>u.map((n,i)=>(n+v[i])*.5);
    const [lt,rt,rb,lb]=proj;
    for(const sign of [-1,1]){
      const out=sign<0?-2.20:2.20;
      photoQuad(scene,tex,[point(out,y+12.15,1.14),point(0,y+12.15,2.42),
        point(0,y,2.42),point(out,y,1.14)],
        [sign<0?lt:rt,mid(lt,rt),mid(lb,rb),sign<0?lb:rb],.86);
    }
   }
   quad(tex,x,z,a,b,-2.04,2.04,58.25,62.96,2.22,wall,0,.67);
 }
 tower(sino,245.03,448.674,.862,-.507);
 tower(wong,265.46,484.27,.862,-.507);
 for(const [items,color] of [[white,0xcbcccf],[red,0x91433e]]){
   const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color}),items.length),o=new T.Object3D();
   items.forEach(([p,w,h,d,yaw],i)=>{o.position.set(...p);o.rotation.y=yaw;o.scale.set(w,h,d);o.updateMatrix();mesh.setMatrixAt(i,o.matrix)});scene.add(mesh);
 }
}
