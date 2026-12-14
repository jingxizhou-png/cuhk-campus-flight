import * as T from 'three';
import {sitePhoto,photoQuad} from './photo10.js';
// x,z section lines measured through the survey at +49 and +68 m.
// The two towers have different offsets, floor intervals and side returns.
export function addBay10(scene){
 const photo=sitePhoto('yia-court.jpg'), overview=sitePhoto('yia-overview.jpg'),street=sitePhoto('cyt-street.jpg');
 const group=new T.Group();scene.add(group);
 const dummy=new T.Group(),m=new T.Matrix4();
 let solids=[],lists=new Map();
 function finish(title){
  const inst=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({toneMapped:false,
    vertexShader:`varying vec3 co;
    void main(){vec3 n=normalize(mat3(instanceMatrix)*normal);
      co=instanceColor*(.79+.295*dot(n,vec3(.78,.95,.56))-.28*max(-n.y,0.));
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 co;
    void main(){gl_FragColor=vec4(co,1.);
    #include <colorspace_fragment>
    }`}),solids.length);
  solids.forEach(([M,c],j)=>{inst.setMatrixAt(j,M);inst.setColorAt(j,new T.Color(c))});
  group.add(inst);inst.name=title;
  for(const arr of lists.values()){
   const g=new T.BufferGeometry();
   for(const key of ['position','sampleQ'])g.setAttribute(key,new T.Float32BufferAttribute(arr.flatMap(o=>Array.from(o.geometry.attributes[key].array)),3));
   g.setIndex(arr.flatMap((_,j)=>[0,2,1,0,3,2].map(i=>4*j+i)));
   const o=new T.Mesh(g,arr[0].material);o.name=title+' · '+arr[0].name;group.add(o);
   arr.forEach((q,i)=>{q.geometry.dispose();if(i)q.material.dispose()});
  }
  dummy.clear();solids=[];lists.clear()
 }
 function line([x,z],[ex,ez]){
   const W=Math.hypot(ex-x,ez-z),nx=(z-ez)/W,nz=(ex-x)/W;
   function pos(s,h,t){return [x+nz*s+nx*t,h,z-nx*s+nz*t]}
   function box(a,b,l,h,d,e,col){
     if(b<=a||h<=l||e<=d)return;
     m.makeRotationY(Math.atan2(nx,nz)).scale(new T.Vector3(b-a,h-l,e-d));
     solids.push([m.clone().setPosition(...pos((a+b)*.5,(h+l)*.5,(d+e)*.5)),col])
   }
   function face(tex,a,b,l,h,d,rect,scale=1,gain=1){
     const tri=photoQuad(dummy,tex,[pos(a,h,d),pos(b,h,d),pos(b,l,d),pos(a,l,d)],rect.map(([x,y])=>[x*scale,y*scale]),gain);
     const key=tex.name+gain;
     if(!lists.has(key))lists.set(key,[]);lists.get(key).push(tri);
   }
   return {W,box,face}
 }
 const white=0xe3e4e2,light=0xcacdcf,trim=0x747f87,steel=0x495663;
 // Paired lights, running external sun shades and a recessed fanlight.
 // Sample several unobstructed windows at their native pixel pitch.
 const bays=[
 [[366,210],[409,198],[409,240],[367,253]],
 [[419.5,193],[468,179],[469,225],[420.6,238]],
 [[481,175],[535,159],[536,206],[482,220]],
 [[365,159],[407,143.5],[408,185],[366,199]],
 [[420,140],[467,122],[468,167],[421,183]],
 [[315,177],[357,162],[357,203],[317,217]],
 [[367,265],[409,252],[410,294],[368,306]],
 [[420,250],[470,237],[470,279],[422,291]],
 [[482,233],[536,218],[537,262],[484,275]]];
 function curtain(A,B,lo,hi,cols,rows,border,base,bright,fn){
  const {W,box,face}=line(A,B),du=(W-2*border)/cols,dy=(hi-lo)/rows;
  const panel=bright?white:light;
  box(0,W,lo-.22,hi+.15,-.08,base,panel);
  for(let j=0;j<rows;j++){
   let y=lo+j*dy;
   for(let i=0;i<cols;i++){
    let a=border+i*du+.098*du,b=a+.804*du;
    let low=y+.142*dy,top=y+.92*dy;
    if(fn)fn(face,i,j,a,b,low,top,base);
    else face(photo,a,b,low,top,base+.025,bays[(i*4+j*5+i*j)%9],2.5,bright?.91:.63);
    box(a-.065,b+.065,top-.035,top+.067,base,base+.61,trim);
    for(let s=0;s<4;s++){
     let yy=top-.09-.115*s;
     box(a-.08,b+.08,yy-.023,yy+.026,base+.23,base+.67,s%2?0x87919a:0x9aa1a6)
    }
    for(let s of [a,b]){
     box(s-.034,s+.034,top-.57,top+.05,base+.1,base+.64,steel);
     box(s-.061,s+.061,low-.035,top+.046,base,base+.13,panel);
    }
    const cut=low+(top-low)*.433;
    box(a,b,cut-.042,cut+.055,base+.026,base+.128,light);
    box((a+b)/2-.045,(a+b)/2+.045,low,top,base+.026,base+.103,light);
    box(a-.055,b+.055,low-.06,low+.03,base,base+.22,0x959ca1);
   }
  }
  box(0,W,lo-.3,lo,-.22,base+.055,panel);
  box(0,W,hi,hi+.235,-.22,base+.055,panel);
 }
 // YIA: the front is visible in the high-resolution courtyard photograph.
 // For the back the same tower's windows fill measured, narrower grid spans.
 curtain([620.125,336.75],[637.94,384.7],25.48,67.73,8,8,1.03,.21,false);
 curtain([651.75,361.2],[639.06,327.03],24.15,75.74,5,10,.92,.23,true);
 function returns(A,B,rect,lo,hi,gain,rows){
   const {W,box,face}=line(A,B);
   face(overview,0,W,lo,hi,.21,rect,1,gain);
   for(let j=0;j<=rows;j++){
    const y=lo+(hi-lo)*j/rows;
    box(0,W,y-.26,y+.26,-.1,.46,white);
    if(j)box(0,W,y-.63,y-.49,-.08,.84,trim)
   }
   for(let j=0;j<=7;j++){
    const x=W*j/7;box(x-.048,x+.048,lo,hi,0,.30,trim)
   }
 }
 returns([637.94,384.7],[646.63,376.43],[[375,250],[430,250],[430,476],[387,483]],25.48,67.73,.92,8);
 const {box:rail,face:topper,W:length}=line([620.125,336.75],[637.94,384.7]);
 topper(overview,1,length-.6,68.05,75.2,.3,[[272,195],[369,196],[369,248],[272,244]],1,.86);
 for(let i=0;i<=32;i++)rail(1+(length-1.6)*i/32-.065,1+(length-1.6)*i/32+.065,68.1,75.3,.22,.64,trim);
 finish('康本國際學術園');
 // Wu Ho Man Yuen tower. The right side of the campus overview shows
 // this elevation; four rows of tall window groups flank the grey core.

 curtain([690.05,332.05],[717.55,304.51],29.27,55.38,8,5,.61,.26,true,(face,i,j,a,b,low,top,d)=>{
   const l=617.5+i*12.65,r=l+10.9,y=308.8+(3-j)*25.3-.079*(l-617);
   face(overview,a,b,low,top,d+.02,[[l,y],[r,y-.7],[r,y+19],[l,y+19.8]],1,.56);
 });
 const cap=line([690.05,332.05],[717.55,304.51]);
 cap.box(-.8,cap.W+.35,55.41,60.92,-.15,.32,0x595961);
 for(let j=0;j<8;j++){
   const k=cap.W/8,offset=k*j;
   cap.face(overview,offset+.06,offset+k-.06,55.62,59.24,.38,[[672,279],[681,278],[681,300],[672,300]],1,.55);
   cap.box(offset-.29,offset+.29,55.46,59.44,-.05,1.35,white);
 }
 cap.box(0,cap.W+.2,59.24,59.82,.15,1.33,white);
 cap.box(0,cap.W+.2,55.19,55.54,.15,1.33,white);
 returns([677.9,344.12],[685.75,336.22],[[566,341],[587,339],[587,415],[566,420]],31.43,47.7,.79,3);
 finish('伍何曼原樓');
 // Cheng Yu Tung Building: distinct tangent per vertical bay on the actual arc.
 // The curtain wall, crown, continuous fascia and lettering have separate depths.
 const edge=[[609.48,801.98],[607.9,798.21],[605.6,794.9],[602.81,791.72],[599.95,788.89],[596.41,786.24],[592.82,784.16],[589.25,782.62],[585.69,781.35],[582.11,780.4],[578.28,779.8]];
 const top=[[358,147],[365,139],[375,130],[388,121],[403,112],[420,104],[440,96],[463,88],[487,81],[514,75],[542,71]];
 const bot=[[338,455],[347,452],[357,449],[372,445],[388,441],[408,437],[430,434],[453,431],[478,428],[504,426],[533,424]];
 for(let j=0;j<10;j++){
  const {W,box,face}=line(edge[j],edge[j+1]);
  face(street,-.015,W+.015,34.12,76.83,.415,[top[j],top[j+1],bot[j+1],bot[j]],3.2,1.21);
  box(-.12,W+.12,76.76,77.08,-.07,.87,light);
  box(-.12,W+.12,33.93,34.25,.03,.89,light);
  for(let i=0;i<2;i++)box(i*W-.21,i*W+.21,34.07,76.95,-.13,.85,0xc8c9cb);
  for(let i=1;i<5;i++){
    const y=34.14+8.52*i;
    box(0,W,y-.105,y+.1,.39,.81,0xadb3bc);
  }
 }
 const {W,box,face}=line([578.28,779.8],[564.8,777.4]);
 face(street,0,W,34,68.2,.28,[[553,139],[642,127],[644,406],[547,413]],3.2,1.22);
 for(let i=0;i<=8;i++)box(i*W/8-.05,i*W/8+.05,34.,68.32,.26,.38,steel);
 for(let i=0;i<=10;i++)box(0,W,33.96+3.41*i,34.06+3.41*i,.26,.39,steel);
 box(-.25,.45,33.1,77.06,-.02,.89,light);
 box(W-.5,W+.12,33.1,77.05,-.02,.89,light);
 box(-.12,W+.12,76.1,77.06,-.02,.89,light);
 // Remove sky from the photo crop, retain the actual glazed head of the tower.
 for(let i=0;i<2;i++)face(street,.45,W-.5,68.15+i*3.94,72.09+i*3.94,.15,[[555,141],[641,129],[641,157],[554,169]],3.2,.76);
 face(street,0,W,9.4,31,.31,[[540,461],[659,448],[659,634],[540,639]],3.2,1.);
 const fascia=line([595.16,785.4],[564.8,777.4]);
 const d=2.49;
 fascia.face(street,0,fascia.W,30.31,34.14,d+.01,[[379,446],[658,407],[658,442],[379,471]],3.2,1.04);
 fascia.box(0,fascia.W,30.31,34.12,-.34,d,light);
 fascia.box(-.05,fascia.W+.05,30.07,30.34,-.1,d+.03,white);
 for(let j=2;j<10;j++){
  const {W,box,face}=line(edge[j],edge[j+1]);
  const x=431+(j%3)*14;
  face(street,-.06,W+.06,9.96,30.4,.65,[[x,467],[x+14,465],[x+14,544],[x,546]],3.2,.92);
  for(let n=0;n<3;n++)box(n*W/3-.046,n*W/3+.046,9.9,30.42,-.08,.78,trim);
  for(let n=0;n<4;n++)box(-.14,W+.12,10+n*5.1,10.12+n*5.1,-.03,.76,steel);
 }
 finish('鄭裕彤樓');
}
