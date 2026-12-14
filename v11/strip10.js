import {roads} from './road-profiles.js';
const strips=roads.map(({name,width,points},id)=>{
 const [x,,z]=points[0],[b,,d]=points.at(-1),length=Math.hypot(b-x,d-z);
 const u=(b-x)/length,v=(d-z)/length;
 return {id,name,x,z,u,v,length,width,grade:points.map(([a,h,c])=>[(a-x)*u+(c-z)*v,h])};
});
function level(r,s){
 const g=r.grade;
 for(let j=1;j<g.length;j++)if(s<=g[j][0]){
   const [a,y]=g[j-1],[b,h]=g[j];
   return y+(h-y)*Math.max(0,(s-a)/(b-a));
 }
 return g.at(-1)[1];
}
export function roadAt(x,z,margin=0){
 for(const r of strips){
  const offset=(z-r.z)*r.u-(x-r.x)*r.v;
  if(Math.abs(offset)>r.width*.5+margin)continue;
  const s=(x-r.x)*r.u+(z-r.z)*r.v;
  if(s<0||s>r.length)continue;
  return {r,offset,s,y:level(r,s)};
 }
 return null;
}
export function practice(i=0){
 const r=strips[i],s=22;
 return {pose:[r.x+s*r.u,level(r,s)+10.6,r.z+s*r.v,Math.atan2(r.u,-r.v)],speed:12,cn:r.name,pin:50+i};
}
export const roadSights=strips.map((r,i)=>practice(i));
