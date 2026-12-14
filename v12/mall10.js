import * as T from 'three';
import { sitePhoto, photoQuad } from './photo10.js';

// Sills, jambs and slab edges sit outside the measured skin. Preserve roof
// machinery, returns, recessed entrances, podiums and the existing ground.
export const mallClip10 = '';
const pearl=0xdeddd8, fascia=0xc6c6c3, soffit=0x7a7e83, grey=0x93979e;
const scale=(a,s)=>a.map(([u,v])=>[u*s,v*s]);

// Batch projected faces by photo and exposure. Projective weights remain
// independent at every corner, including the corners of repeated bays.
export function addMall10(scene){
 const group=new T.Group();group.name='University Mall • three surveyed elevations';scene.add(group);
 const trays=new Map(),dummy=new T.Group();
 const solids=[],m=new T.Matrix4();
 function finish(name){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.ShaderMaterial({
   toneMapped:false,vertexShader:`varying vec3 p,n,c;
   void main(){vec4 q=instanceMatrix*vec4(position,1.);p=q.xyz;n=normalize(mat3(instanceMatrix)*normal);c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*q;}`,
   fragmentShader:`varying vec3 p,n,c;
   void main(){
    vec2 uv=abs(n.y)>.5?p.xz:vec2(abs(n.x)>.5?p.z:p.x,p.y);
    float detail=1.-smoothstep(.009,.08,length(fwidth(uv)));
    float grain=fract(sin(dot(floor(uv*154.),vec2(3.741,1.778)))*1715.);
    float shade=.83+.20*dot(n,vec3(.47,.82,.33))-.32*max(-n.y,0.);
    gl_FragColor=vec4(c*shade*(1.+detail*(grain-.5)*.055),1.);
    #include <colorspace_fragment>
   }`}),solids.length);
  mesh.name=name;
  solids.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(c))});
  mesh.computeBoundingSphere();group.add(mesh);solids.length=0;
  for(const list of trays.values()){
   const first=list[0],geo=new T.BufferGeometry();
   for(const attr of ['position','sampleQ'])geo.setAttribute(attr,new T.Float32BufferAttribute(list.flatMap(o=>Array.from(o.geometry.getAttribute(attr).array)),3));
   geo.setIndex(list.flatMap((o,i)=>[0,2,1,0,3,2].map(j=>4*i+j)));
   geo.computeBoundingSphere();
   const face=new T.Mesh(geo,first.material);
   face.name=name+' / '+first.name;group.add(face);
   list.forEach((obj,i)=>{obj.geometry.dispose();if(i)obj.material.dispose()});
  }
  trays.clear();dummy.clear();
 }
 // x,z = left edge as seen from outside. Positive local depth points out.
 function wall(x,z,nx,nz){
  const point=(u,y,d)=>[x+u*nz+d*nx,y,z-u*nx+d*nz];
  function block(a,b,lo,hi,s,t,color){
   if(a>=b||lo>=hi||s>=t)return;
   m.makeRotationY(Math.atan2(nx,nz)).scale(new T.Vector3(b-a,hi-lo,t-s));
   solids.push([m.clone().setPosition(...point((a+b)*.5,(lo+hi)*.5,(s+t)*.5)),color]);
  }
  function panel(tex,a,b,lo,hi,d,pixels,gain=1){
   const obj=photoQuad(dummy,tex,[point(a,hi,d),point(b,hi,d),point(b,lo,d),point(a,lo,d)],pixels,gain);
   const key=tex.name+' '+gain;
   if(!trays.has(key))trays.set(key,[]);
   trays.get(key).push(obj);
  }
  return [block,panel];
 }

 const west=sitePhoto('mall-pao-west.jpg'),south=sitePhoto('mall-pao-south.jpg');
 // The end wall is 22.26 m. The three uneven rows are laid out from the
 // respective window centres on the west elevation, reflected on the east.
 for(const side of [-1,1]){
  const [b,p]=side===-1?wall(77.96,-37.23,-1,0):wall(103.10,-14.69,1,0);
  const L=22.54,gain=side<0?.82:1.03;
  b(0,L,104,116.5,-.15,.02,fascia);
  for(let i=0;i<6;i++)p(west,i*L/6,(i+1)*L/6,104.02,116.46,.026,[[1177,185],[1316,172],[1316,909],[1177,916]],gain);
  for(const y of [104.76,108.41,112.02,114.48,115.35]){
   b(0,L,y,y+.028,.022,.045,grey);
  }
  const rows=[
   [2.94,5.23,6.25,7.27,8.29,9.31,10.33,11.35,13.98,15.03,16.08,17.13,18.5],
   [2.94,-8.68,10.91,11.94,13.17,14.20,15.43,16.48,18.5],
   [2.94,-8.68,-11.37,-13.56,-15.76,18.5]
  ];
  const large=[
   [[538,370],[611,365],[612,444],[538,449]],
   [[682,360],[758,355],[758,433],[683,437]],
   [[803,350],[882,344],[883,423],[803,428]],
   [[931,340],[1013,334],[1013,412],[931,416]],
   [[538,589],[610,585],[611,659],[539,662]]
  ];
  const small=[[[1129,553],[1157,551],[1157,633],[1129,635]],[[986,563],[1010,561],[1010,640],[986,641]],[[736,576],[755,575],[755,653],[736,654]],[[857,794],[882,793],[882,871],[857,872]]];
  rows.forEach((row,j)=>row.forEach((u,k)=>{
   const largeBay=u<0, mid=side<0?Math.abs(u):L-Math.abs(u),w=largeBay?1.59:.55;
   const a=mid-w*.5,r=mid+w*.5,y=105.54+3.55*j,h=1.41;
   b(a-.22,r+.02,y-.26,y+h+.08,.027,.049,0x9a9da4);
   b(a-.08,r+.08,y-.075,y+h+.094,.046,.293,soffit);
   b(a-.095,a,y,y+h,.289,.57,pearl);b(r,r+.095,y,y+h,.289,.57,pearl);
   b(a-.095,r+.095,y-.085,y,.28,.57,pearl);
   b(a-.095,r+.095,y+h,y+h+.108,.28,.57,pearl);
   // Sloped, solid eyebrows. The back edge rises 43 cm to meet the wall.
   b(a-.095,r+.095,y+h+.008,y+h+.104,.019,.57,pearl);
   const lid=solids.at(-1)[0];lid.elements[9]=-.43;lid.elements[13]+=.215;
   for(const c of [a-.095,r]) {
    b(c,c+.095,y+h-.01,y+h+.13,.025,.392,fascia);
    b(c,c+.095,y+h+.07,y+h+.224,.025,.285,fascia);
    b(c,c+.095,y+h+.20,y+h+.31,.025,.17,fascia);
   }
   p(west,a,r,y,y+h,.299,largeBay?large[j===1?4:k-1]:small[(k+j)%4],gain);
  }));
 }
 // The front grid changes from twelve to fourteen lights, then to seven
 // above the entry terrace. Keep the actual final row partly behind trees.
 const frontUV=[
  [[683,68],[751,64],[750,136],[681,140]],[[760,65],[828,60],[826,132],[758,136]],
  [[840,59],[914,54],[911,128],[837,132]],[[922,54],[998,49],[996,122],[920,126]],
  [[793,192],[909,188],[908,264],[792,267]],[[962,186],[996,185],[995,262],[960,262]]
 ].map(q=>scale(q,3264/1156));
 for(const n of [1,-1]){
  const [b,p]=n>0?wall(77.96,-14.68,0,1):wall(103.1,-37.24,0,-1);
  const L=25.14,gain=n>0?.89:.51;
  b(0,L,104,116.51,-.22,.04,n>0?0xd1cec7:grey);
  // The recessed band below the cantilever.
  const [plinth,glass]=n>0?wall(78.96,-15.59,0,1):wall(102.27,-35.53,0,-1);
  plinth(0,23.08,100.45,104.02,-.08,.05,0x606569);
  for(let i=0;i<13;i++){
   const x=i*1.76+.12;
   glass(south,x,x+1.66,101.18,103.85,.065,frontUV[2+i%2],n>0?.195:.11);
   plinth(x-.08,x,101.12,103.92,.06,.13,0x42474b);
  }
  if(n>0){
   plinth(9.08,14.12,100.49,103.91,.08,.19,0x545659);
   for(let k=0;k<4;k++){
    const x=9.52+.98*k;
    glass(south,x,x+.95,100.64,103.45,.21,frontUV[5],.14);
    plinth(x,x+.95,101.65,101.69,.21,.235,grey);
   }
  }
  for(let i=0;i<7;i++)p(west,i*L/7,(i+1)*L/7,114.58,116.48,.05,[[866,195],[1090,173],[1090,273],[866,293]],gain);
  b(0,L,104,104.67,.035,.33,pearl);
  b(0,L,114.58,114.75,.035,.33,pearl);
  const rows=n>0?[[3,2,2,2,1,1,1],[1.5,1.5,.5,.5,.5,.5,.5,.5,1,1,1,1,1,1],Array(12).fill(1)]:[Array(7).fill(1),Array(7).fill(1),Array(7).fill(1)];
  rows.forEach((row,j)=>{
   const y=105.36+3.38*j;
   let a=.04;
   b(0,L,y-.74,y-.54,.025,.38,pearl);
   b(0,L,y+2.10,y+2.585,.036,.079,soffit);
   b(0,L,y+1.99,y+2.112,.045,.38,pearl);
   const sum=row.reduce((a,c)=>a+c,0);
   row.forEach((span,k)=>{
    const r=a+(L-.08)*span/sum;
    b(a-.046,a+.046,y-.66,y+2.11,.036,.452,pearl);
    b(a+.045,r-.045,y-.08,y+1.99,.034,.063,0x494948);
    const pieces=span>1.5?2:1;
    for(let part=0;part<pieces;part++)p(south,a+.064+(r-a-.128)*part/pieces,a+.064+(r-a-.128)*(part+1)/pieces,y,y+1.89,.072,frontUV[span===.5?5:(j===1||n<0?4:(k+part)%4)],gain);
    a=r;
   });
   b(L-.09,L,y-.66,y+2.11,.036,.452,pearl);
  });
 }
 finish('兆龍樓');
 // The source is a 9248 x 6936 JPG. Upload only the 896 x 2496 unobscured
 // swath of the corner at full native resolution, without resampling.
 const raw=sitePhoto('mall-pichiu.jpg'),pi=raw.clone();
 const crop=document.createElement('canvas');crop.width=896;crop.height=2496;
 pi.source=new T.Source(crop);pi.userData.originalSize=new T.Vector2(crop.width,crop.height);
 function extract(){
  crop.getContext('2d',{alpha:false}).drawImage(raw.image,4544,2736,896,2496,0,0,896,2496);
  pi.needsUpdate=true;
 }
 if(raw.image.complete&&raw.image.naturalWidth)extract();
 else raw.image.addEventListener('load',extract,{once:true});
 const samples=[
   [[149,966],[222,968],[222,1186],[148,1186]], // ground-floor blinds
   [[151,697],[222,707],[222,855],[151,851]],
   [[233,708],[304,716],[304,862],[233,857]],
   [[151,394],[217,408],[217,471],[151,459]],
   [[89,75],[159,96],[159,199],[89,180]],
   [[171,100],[240,120],[240,221],[171,202]],
   [[251,124],[316,145],[316,240],[251,223]],
   [[324,149],[388,168],[388,262],[324,244]],
   [[232,656],[300,666],[300,705],[232,696]],
   [[153,965],[219,968],[219,1008],[153,1004]],
   [[151,709],[199,716],[199,819],[151,813]]
 ].map(x=>scale(x,2));
 // Translate the front grid into the return and rear widths measured at
 // 106.6 m. The central bay steps back by 2.1 m beneath the roof parapet.
 function piElevation(x,z,nx,nz,L,bays,start,levels=4,mode='main'){
   const [b,p]=wall(x,z,nx,nz);
   const color=nx<0||nz<0?0xa6acb8:0xd4d6db;
   const gain=nx<0?.79:nz<0?.72:1.12;
   const pitch=L/bays;
   b(0,L,start,114.12,-.106,.056,color);
   if(mode==='end'){
    for(let i=0;i<12;i++)b(i*L/12,i*L/12+.022,start,114.12,.053,.061,0xadb0b5);
   }
   for(let j=4-levels;j<4;j++){
    const y=[101.25,105.11,108.65,112.47][j],h=[2.63,2.49,2.42,1.37][j];
    const end=mode==='end',stairs=mode==='stairs';
    if(y<start)continue;
    if(!end&&!stairs){
     b(0,L,y-.43,y-.092,.054,.113,j===1||j===2?0x69727d:0x767a80);
     b(0,L,y-.122,y+.035,.053,.287,color);
     b(0,L,y+h,y+h+.139,.053,.29,color);
    }else b(0,L,y-.36,y-.326,.054,.061,grey);
    for(let i=0;i<bays;i++){
     const a=i*pitch,r=(i+1)*pitch;
     if(!stairs&&!end)b(a,a+.145,y-.42,y+h+.14,.049,.338,color);
     if(end && ![2,3,5,6].includes(i))continue;
     const n=end||stairs?1:4;
     const l=a+(end?.37:stairs?.10:.176),w=(pitch-(end?.74:stairs?.2:.28))/n;
     for(let k=0;k<n;k++){
      const A=l+k*w,B=A+w-.063;
      const off=stairs?y+.85:y,hh=stairs?.62:h;
      const t=stairs?8:j===3?4+(k+i)%4:j===2&&k%3===0?3:j===0?0:1+(i+k)%2;
      b(A-.068,A,off,off+hh,.053,.254,color);
      b(B,B+.068,off,off+hh,.053,.258,color);
      b(A,B,off-.058,off+.012,.055,.26,fascia);
      b(A,B,off+hh-.01,off+hh+.078,.055,.265,color);
      if(j===0||j===3||stairs){
       p(pi,A,B,off,off+hh,.085,samples[t],gain);
      }else{
       p(pi,A,B,off,off+hh-.64,.085,samples[t],gain);
       p(pi,A,B,off+hh-.51,off+hh,.085,samples[8+(k+i)%2],gain);
       b(A,B,off+hh-.647,off+hh-.51,.07,.259,color);
      }
     }
    }
   }
 }
 piElevation(125.86,-16.43,0,1,22.65,4,104.58,3);
 piElevation(148.51,-18.46,0,1,15.53,3,104.58,3);
 piElevation(164.04,-16.39,0,1,12.02,2,104.58,3);
 piElevation(183.89,-16.45,0,1,11.26,2,104.58,3);
 piElevation(195.11,-33.84,0,-1,29.51,5,100.36);
 piElevation(165.6,-33.84,0,-1,5.75,4,100.36,4,'stairs');
 piElevation(159.85,-33.84,0,-1,22.86,4,100.36);
 piElevation(131.49,-33.84,0,-1,5.62,1,100.36);
 piElevation(125.72,-33.81,-1,0,17.38,9,104.54,3,'end');
 piElevation(195.26,-16.41,1,0,17.41,9,108.47,2,'end');
 for(const [x,z,n] of [[125.23,-34.36,-1],[195.54,-15.8,1]]){
  const [edge]=wall(x,z,n,0);
  edge(0,18.56,114.07,115.51,-.35,.07,n>0?pearl:0xa6acb9);
  edge(0,18.56,115.49,115.55,-.26,.1,0xc5c5bd);
  for(let j=1;j<15;j++)edge(j*1.234,j*1.234+.018,114.08,115.49,.065,.083,0x929596);
 }
 for(const [x,z,n] of [[137.05,-34.66,-1],[176.05,-15.69,1]]){
  const [b,p]=wall(x,z,0,n);
  const span=n<0?5.59:7.86,A=n<0?.26:3.05;
  b(0,span,100.04,114.12,-.92,.11,n<0?0x959fae:0xdbdad6);
  b(-.14,span+.14,114.1,115.54,-.8,.18,0x555d66);
  b(0,.21,100.02,114.1,.10,.21,0x464e56);
  b(span-.21,span,100.02,114.1,.1,.21,0x464e56);
  b(span-1.84,span-.29,100.02,102.28,.105,.123,0x20242c);
  for(let j=0;j<7;j++){
   const y=101.02+j*1.95;
   for(let i=0;i<(j?2:1);i++){
    const a=A+(i?3.48:0),width=i?1.14:2.41;
    b(a-.06,a+width+.06,y-.05,y+1.06,.1,.18,0x393d48);
    for(let k=0;k<(i?2:4);k++){
     const w=width/(i?2:4);
     p(pi,a+k*w,a+(k+1)*w,y,y+1.02,.186,samples[j%3?10:9],n<0?.70:1.04);
     b(a+k*w,a+k*w+.034,y,y+1.02,.181,.205,0x50535b);
    }
   }
  }
 }
 {
  const [b]=wall(148.42,-18.46,0,1);
  for(let i=0;i<=3;i++){
   const x=i*5.16;
   b(x-.18,x+.18,100.05,114.24,-.07,1.98,pearl);
   b(x-.18,x+.18,100.05,114.14,1.978,2.03,0xcececa);
  }
  for(const [X,Z,n] of [[125.27,-15.81,1],[195.44,-34.35,-1]]){
   const [edge]=wall(X,Z,0,n);
   edge(0,70.17,114.08,115.51,-.18,.07,n>0?pearl:0xc3c4c5);
   edge(0,70.17,115.49,115.55,-.22,.1,0xc5c5bd);
   edge(0,70.17,114,114.08,-.18,.05,0x8a8b8d);
   for(let j=1;j<57;j++)edge(j*1.23,j*1.23+.018,114.09,115.49,.065,.084,0x929596);
  }
 }
 finish('碧秋樓');

 // Run Run Shaw Hall. The fly tower and loading dock retain the survey.
 // The fascia and recessed screen here are two separate planes over 5 m
 // apart. Match the four structural cantilevers at the canopy.
 const shaw=sitePhoto('mall-shaw.jpg');
 {
  const [b,p]=wall(221.04,-46.78,0,1);
  b(0,27.57,109.1,116.15,-.38,.02,pearl);
  p(shaw,.02,27.54,109.14,116.12,.04,[[485,469],[1328,383],[1328,640],[485,667]],.94);
  for(let i=1;i<23;i++)b(1.198*i,1.198*i+.017,109.14,116.15,.04,.059,0xbebebc);
  b(-.03,27.6,109.02,109.17,-.33,.065,0xd5d3cc);
  b(.03,27.57,108.96,109.06,-5.72,-.14,0x85847d);
  for(const x of [.17,9.22,18.34,27.27]){
   b(x-.28,x+.28,108.67,109.15,-5.78,.21,0xaaa9a3);
   b(x-.4,x+.4,109.07,109.51,.04,.23,pearl);
  }
 }
 {
  const [b,p]=wall(221.12,-52.28,0,1);
  b(.06,32.9,100.19,108.95,-.24,.07,0xedeae4);
  const span=32.88/4;
  for(let i=0;i<4;i++)p(shaw,i*span,(i+1)*span,104.52,108.92,.21,[[791,711],[935,706],[931,855],[787,857]],.91);
  b(0,32.87,104.41,104.58,.04,.23,soffit);
  b(0,32.87,104.29,104.42,.063,.093,0xafafac);
  for(let i=0;i<152;i++)b(i*32.88/152,i*32.88/152+.036,104.55,108.91,.20,.245,0x83868b);
  // Trace the name in its original location. A 294 px crop lost the small
  // Chinese strokes at low altitude. Keep the wall visible through the mask.
  const sign=document.createElement('canvas');sign.width=4096;sign.height=192;
  const ctx=sign.getContext('2d');
  ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.shadowOffsetX=-7;ctx.shadowOffsetY=10;ctx.shadowBlur=7;ctx.shadowColor='rgba(37,32,23,.45)';
  ctx.fillStyle='#383330';
  function line(text,x,w,font){
    ctx.font=font;
    Array.from(text).forEach((ch,i)=>ctx.fillText(ch,x+(i+.5)*w/text.length,97));
  }
  line('邵逸夫堂',10,922,'bold 142px "PingFang HK","Noto Sans CJK TC",sans-serif');
  line('SIR RUN RUN SHAW HALL',1102,2980,'bold 182px Arial,sans-serif');
  const lettering=new T.CanvasTexture(sign);lettering.colorSpace=T.SRGBColorSpace;lettering.anisotropy=8;
  const nameplate=new T.Mesh(new T.PlaneGeometry(11.63,.545),new T.MeshBasicMaterial({map:lettering,transparent:true,depthWrite:false}));
  nameplate.name='邵逸夫堂 · 牆上題字';nameplate.position.set(236.565,102.4,-52.179);group.add(nameplate);
  for(const x of [2.4,27.55]){
   b(x,x+1.66,100.21,104.44,.068,.11,0x222429);
   p(shaw,x,x+1.66,100.26,104.39,.117,[[1315,858],[1370,856],[1370,1004],[1315,1006]],.85);
   b(x-.053,x,100.22,104.44,.071,.142,grey);
   b(x+1.66,x+1.71,100.22,104.44,.072,.142,grey);
  }
 }
 finish('邵逸夫堂');
}
