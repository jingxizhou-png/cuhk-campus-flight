import * as T from 'three';
import { sitePhoto, photoQuad } from './photo10.js';

// Sills, jambs and slab edges sit outside the measured skin. Preserve roof
// machinery, returns, recessed entrances, podiums and the existing ground.
export const engineeringClip11 = '';
const pearl=0xdeddd8, fascia=0xc6c6c3, soffit=0x7a7e83, grey=0x93979e;
const scale=(a,s)=>a.map(([u,v])=>[u*s,v*s]);

// Batch projected faces by photo and exposure. Projective weights remain
// independent at every corner, including the corners of repeated bays.
export function addEngineering11(scene){
 const group=new T.Group();group.name='Engineering Hill • projected building elevations';scene.add(group);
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

 // The north face of SHB is visible in two full camera files from
 // University Avenue. The long view from the opposite side records both
 // engineering buildings, their link and the three-storey opening.
 const pair=sitePhoto('eng-pair.jpg'),night=sitePhoto('eng-shb.jpg'),approach=sitePhoto('eng-bridge.jpg');
 const ink=0x435164,metal=0x7e8a98,pale=0xe2e3e0,off=0xb8c1cd,blue=0x93acb8;
 const uv=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]];
 const hshWindows=[
    [[210,297],[348,285],[346,313],[208,323]],
    [[203,368],[343,359],[341,389],[201,395]],
    [[196,443],[336,437],[335,468],[194,471]],
    [[191,520],[332,516],[330,546],[190,548]]
 ].map(q=>scale(q,3));
 const lightWindows=[uv(712,336,855,364),uv(712,409,856,438),uv(711,483,856,510),uv(710,555,855,585)];
 // A recessed light band and the horizontal drip edge on the spandrel.
 function study(side,W,first,count,bays,north,gain,h=4.104){
  const [b,p]=side,s=W/bays;
  b(0,W,first,first+count*h,-.19,.039,north?0xa6b0bd:0xd2cec8);
  for(let j=0;j<count;j++){
   const y=first+j*h,lo=y+h*.485,hi=y+h*.885;
   b(.01,W-.01,y+.033,lo-.09,.023,.168,north?off:pale);
   b(0,W,lo-.09,lo,.04,.236,north?metal:fascia);
   b(0,W,hi,y+h,.035,.184,north?off:pale);
   b(0,W,y+h-.105,y+h-.02,.18,.222,north?0x73818e:0xacaeab);
   for(let k=0;k<bays;k++){
    const a=k*s,r=(k+1)*s,v=(j+2*k)%4;
    p(north?night:pair,a+.05,r-.05,lo,hi,.07,north?hshWindows[v]:lightWindows[v],gain);
    b(a,a+.06,lo,hi,.04,.214,north?off:pale);
    b(r-.06,r,lo,hi,.04,.214,north?off:pale);
    for(let m=1;m<6;m++){
     const u=a+m*s/6;
     b(u-.02,u+.02,lo,hi,.071,.117,north?0x88949e:0xc4c8ca);
    }
    b(a+.04,r-.04,hi-.29,hi-.25,.069,.121,north?0x858f9d:0xced3cf);
    for(let i=0;i<3;i++){
     const u=a+(i+.5)*s/3;
     b(u-.009,u+.009,y+.04,lo-.09,.166,.17,north?0x919eaa:0xbdbbb6);
    }
   }
  }
 }

 // Banded service shafts. In plan the stair returns project independently
 // of the central laboratory bays. The roof caps are at different heights.
 function shaft(side,W,top,gain,tone,screen=false){
  const [b,p]=side;
  const start=66.16,step=4.103;
  b(0,W,65.47,top,-.16,.05,tone);
  for(let i=0;i<13;i++){
   const y=start+i*step;
   const stop=Math.min(top,y+step);
   if(stop<y+.2)break;
   b(0,W,y,Math.min(stop,y+1.06),.04,.105,ink);
   if(stop>y+1.2){
    const v=i%3;
    const photo=screen||W>6||gain<.55?uv(916,452,988,501):uv(307,336+v*74,383,386+v*74);
    p(pair,.04,W-.04,y+1.06,stop,.068,photo,gain);
    for(let j=1;j<4;j++)b(W*j/4-.011,W*j/4+.011,y+1.06,stop,.062,.074,tone);
   }
   if(screen&&stop>y+2){
    b(.22,W-.22,y+1.2,stop-.06,.07,.142,0x788992);
    for(let k=0;k<10;k++){
     const u=y+1.35+k*.26;
     b(.24,W-.24,u,u+.063,.121,.239,0xa3b3bb);
    }
    b(-.07,W+.07,y+.44,y+.59,.1,.34,0xb6babc);
   }
  }
  b(0,W,top-1.91,top,.046,.097,screen?0x91827a:tone);
  b(-.012,W+.012,top-.109,top+.03,.06,.16,0xb1b6b5);
 }

 // Front entrance and footbridge side. The screen is four solid piers
 // with narrow glazed slots, including the pink strip below the windows.
 {
  const [b,p]=wall(259.1,144.60,0,-1);
  b(0,17.38,94.26,113.19,-.30,.065,ink);
  p(approach,0,17.38,94.31,113.13,.082,scale([[562,223],[856,214],[864,556],[555,555]],3),1.19);
  for(const [a,r] of [[0,3.23],[4.25,7.54],[9.39,12.61],[13.7,17.13]]){
    for(let j=0;j<4;j++){
      const y=94.34+j*4.105;
      b(a,r,y,y+.074,.08,.189,ink);
      b(a,r,y+4.002,y+4.083,.08,.217,0x556375);
      b(a,a+.064,y,y+4.06,.081,.202,metal);
      b(r-.054,r,y,y+4.04,.08,.204,0x9dabb6);
    }
    b(a,r,113.07,113.27,.05,.262,off);
  }
  const [left,front]=wall(268.36,139.89,0,-1);
  left(0,9.35,93.85,111.93,-.38,.065,ink);
  front(night,.032,9.32,93.9,111.87,.087,scale([[213,249],[348,235],[329,588],[184,586]],3),1.08);
  for(let j=0;j<5;j++)left(0,9.35,93.88+j*4.066,94.02+j*4.066,.07,.246,metal);
  for(let j=0;j<4;j++){
   const y=95.84+j*3.847;
   for(let k=0;k<=11;k++)left(.093+k*.83,.142+k*.83,y,y+1.49,.084,.155,0x9faaba);
  }
  front(night,.16,9.24,90.69,93.78,.11,scale([[210,598],[329,599],[326,648],[210,646]],3),.55);
  left(0,9.35,90.3,90.7,.04,.31,metal);
  for(let j=0;j<6;j++)left(.09+1.81*j,.19+1.81*j,90.3,93.88,.02,.21,ink);
  left(0,9.35,111.87,111.97,.04,.23,pale);
  const [entry,glass]=wall(259.14,143.20,0,-1);
  entry(0,17.42,87.16,94.28,-.27,.04,0x344154);
  for(let i=0;i<4;i++){
    const a=i*4.35;
    glass(approach,a,a+4.33,90.67,94.27,.063,scale([[568,560],[643,560],[643,626],[568,626]],3),.47);
    glass(approach,a,a+4.33,87.25,90.07,.064,scale([[577,639],[640,639],[640,664],[577,664]],3),.39);
    entry(a,a+.14,87.18,94.26,.045,.31,ink);
  }
  entry(0,17.42,90.07,90.7,.02,.28,ink);
  entry(8.56,9.1,87.13,94.3,.07,.86,metal);
 }

 // South face. The measured bay below 98.3 m steps back to z=194.45.
 {
   const [b,p]=wall(232.63,196.93,0,1);
   b(0,17.4,98.29,112.02,-.27,.025,ink);
   p(pair,.02,17.38,98.31,111.93,.06,[[396,295],[697,295],[697,558],[395,558]],.88);
   for(const z of [98.31,102.03,105.78,109.49,111.96])b(0,17.4,z,z+.08,.05,.24,0x747578);
   for(const x of [.02,3.71,8.08,12.66,17.16])b(x,x+.115,98.36,111.91,.055,.19,0xcac8c4);
   const [beam,recess]=wall(232.64,194.60,0,1);
   for(let i=0;i<5;i++){
    const y=78.91+i*3.99;
    for(let j=0;j<2;j++)recess(pair,.03+j*8.65,8.62+j*8.65,y,y+3.93,.055,i===2?uv(396,638,539,700):uv(561,569,698,633),.60);
    beam(0,17.32,y,y+.46,.044,.47,metal);
   }
   study(wall(250,199.59,0,1),9.08,66.63,11,1,false,.91);
   study(wall(232.67,198.35,0,1),17.33,66.58,3,2,false,.79);
 }

 // East side facing Mong. The three concrete ladders of beams and their
 // joints are kept as surveyed. New ribbons of windows sit behind them.
 study(wall(259.75,198.85,1,0),15.5,66.64,11,2,false,.91);
 study(wall(264.27,179.84,1,0),19.40,66.64,11,2,false,.86);
 study(wall(268.72,156.96,1,0),16.23,66.64,11,2,false,.86);
 shaft(wall(267.74,183.35,1,0),3.56,118.52,.86,blue,true);
 shaft(wall(272.16,160.46,1,0),3.54,119.03,.86,blue,true);
 shaft(wall(259.61,183.49,0,1),8.12,118.52,.65,blue);
 shaft(wall(267.71,179.66,0,-1),3.6,118.52,.65,blue);
 shaft(wall(264.13,160.52,0,1),7.99,119.03,.66,blue);
 shaft(wall(272.08,156.82,0,-1),3.54,119.03,.6,blue);
 shaft(wall(228,199.14,0,1),4.76,120.95,.80,0xb4bab7);
 shaft(wall(241.74,140.29,0,-1),4.83,120.85,.52,blue);
 shaft(wall(237.10,140.39,-1,0),16.46,120.91,.42,blue);
 shaft(wall(227.83,183.43,-1,0),15.59,120.96,.43,blue);
 shaft(wall(230.69,156.8,-1,0),6.16,120.95,.39,blue);
 shaft(wall(227.04,177.02,-1,0),6.52,120.95,.45,blue);
 shaft(wall(236.97,156.66,0,-1),6.13,120.94,.45,blue);
 shaft(wall(232.53,176.88,0,-1),5.35,120.94,.41,blue);

 // West core, with a dark mullioned central curtain wall.
 {
   const [b,p]=wall(232.31,162.9,-1,0);
   b(0,14.17,65.65,120,-.21,.039,ink);
   for(let j=0;j<12;j++){
    const y=66.04+j*4.14;
    b(0,14.17,y,y+.44,.035,.243,metal);
    for(let k=0;k<2;k++){
     const a=7.08*k;
     p(night,a+.12,a+6.97,y+.45,y+4.08,.066,hshWindows[(j+k)%4],.51);
     b(a+.08,a+6.98,y+2.71,y+2.81,.06,.153,0x566573);
     for(let m=0;m<=6;m++)b(a+.076+m*1.14,a+.14+m*1.14,y+.43,y+4.14,.051,.18,metal);
    }
   }
   for(const x of [.02,1.51,6.92,12.58,13.89])b(x,x+.21,65.63,120.01,.052,.363,0x5a697a);
   b(0,14.17,115.59,120,-.08,.088,0xa8b1b8);
 }
 // The three standing frames have different surveyed beam spacing.
 function ribs(x,z,w,rows,height){
  const [b]=wall(x,z,1,0);
  for(const u of [0,w-.82]){
   b(u,u+.82,66,113.23,-2.32,.034,0xa4adb7);
   b(u,u+.044,66,113.23,.032,.062,0xb4bdc6);
   b(u+.78,u+.82,66,113.23,.032,.063,0x808998);
  }
  for(const y of rows){
    b(.73,w-.73,y-.03,y+height+.04,-.72,-.027,0x8292a3);
    b(.79,w-.79,y+height-.07,y+height+.05,-.82,.002,0xa7b2bf);
  }
 }
 ribs(261.89,196.35,5.31,[69.5,73.6,78.1,82.2,86.6,90.5,94.6,98.6,102.8,106.9],1.08);
 ribs(266.45,175.07,9.92,[69.8,78,86.4,94.6,103,111.1],.98);
 ribs(270.94,148.3,5.23,[69.5,73.8,78,82.3,86.8,90.3,94.4,98.6,102.7,106.7],1.29);
 finish('何善衡工程學大樓');

 // William M.W. Mong. A 31.2 m south elevation with a void underneath
 // the centre truss. Bottom of the boxed connection was measured at
 // 76.88 m and the exposed lower tie at 72.8 m.
 const windowSets=[
   [[1486,629],[1614,628],[1614,666],[1486,667]],
   [[1487,697],[1615,696],[1615,734],[1487,735]],
   [[1835,626],[1960,625],[1961,662],[1835,663]],
   [[1839,765],[1966,763],[1966,801],[1839,802]],
   [[1490,834],[1616,832],[1616,870],[1490,870]]
 ];
 const slab=0x8d9194,frame=0xd9dcd8,stone=0xc6c6bf,cool=0x99a0aa;
 const pitch=4.14,base=47.92;
 // Measured south bays show a dark central division every two lights,
 // and short top panes. Project each unoccluded strip separately.
 function mongBay(side,W,layout,gain,depth=.36){
  const [b,p]=side;
  const sun=layout==='south',east=layout==='east',back=layout==='back';
  const concrete=sun?0xaea99e:east?0x92979c:0x707987;
  const spandrel=sun?0xb6aea2:east?0xc1c5c7:0x7b8189;
  const edge=sun?0xeceae3:east?0xd4d8d6:0x99a7b2;
  b(0,W,47.68,98.55,-.29,.032,concrete);
  b(0,.41,47.71,98.52,.02,depth,concrete);
  b(W-.41,W,47.71,98.52,.02,depth,concrete);
  b(0,W,97.81,98.6,.025,depth+.05,concrete);
  for(let i=sun?1:0;i<12;i++){
    const y=base+i*pitch;
    const a=.61,r=W-.61;
    const lo=y+.98,hi=y+3.36;
    const count=east?8:6;
    const w=(r-a)/count;
    b(a-.18,r+.18,y+.04,y+3.98,.02,.05,0x485660);
    b(a-.16,r+.16,y+.10,lo,.052,.174,spandrel);
    b(a-.18,r+.18,hi,y+3.97,.051,.193,spandrel);
    b(0,W,y-.08,y+.71,.06,depth+.03,concrete);
    b(a-.22,r+.22,y+.71,lo-.15,.052,.153,0x666765);
    b(a-.14,r+.14,lo-.14,lo,.09,.228,edge);
    p(pair,a,r,lo,hi,.084,windowSets[(i+(east?3:0))%windowSets.length],gain);
    for(let j=0;j<=count;j++){
      const x=a+j*w,d=j%2===0?.043:.027;
      b(x-d,x+d,lo,hi,.084,.172,edge);
      if(j%2===1&&!east)b(x-w+.03,x-.02,lo+.53,lo+.584,.085,.155,edge);
    }
    b(a-.045,r+.045,hi-.93,hi-.852,.08,.235,edge);
    b(a-.045,r+.045,hi-.86,hi-.81,.08,.171,0x778486);
    b(a-.05,r+.05,hi-.055,hi+.014,.08,.23,metal);
    // Shallow external brise-soleil along the east side.
    if(east){
      b(a-.09,r+.09,lo+1.42,hi-.07,.17,.201,0x35445a);
      b(a-.18,r+.18,hi-.69,hi-.55,.09,.95,edge);
      b(a-.12,r+.12,hi-.74,hi-.686,.13,.915,0x696e77);
      b(a-.18,r+.18,hi+.19,hi+.38,.09,.65,edge);
      for(const x of [a+.34,r-.4])b(x,x+.055,hi-.69,hi+.32,.386,.457,0x888f93);
    }else if(!back){
      b(a-.08,r+.08,hi-.89,hi-.79,.145,.54,edge);
      b(a-.08,r+.08,hi-.946,hi-.888,.12,.469,0x7a7c78);
    }
    for(let j=1;j<6;j++){
      const x=W*j/6;
      b(x-.011,x+.011,y+.08,y+.688,depth+.027,depth+.035,0x777a77);
    }
  }
 }
 mongBay(wall(294.6,175.38,0,1),10.24,'south',.86);
 mongBay(wall(315.58,175.38,0,1),10.49,'south',.86);
 {
  const [b,p]=wall(304.81,175.37,0,1);
  b(0,10.8,76.88,98.53,-.25,.02,stone);
  for(let j=0;j<5;j++){
   const y=76.9+j*pitch;
   if(j<2){
    for(let k=0;k<2;k++){
     const x=.083+k*5.4;
     p(pair,x,x+5.23,y+.13,y+3.84,.058,k?uv(1737,828,1817,881):uv(1640,829,1718,881),.8);
     for(let i=1;i<4;i++)b(x+1.31*i-.035,x+1.31*i+.035,y+.11,y+3.85,.064,.169,0x79968d);
    }
    b(5.27,5.54,y+.04,y+4.14,.049,.352,frame);
    b(.045,10.72,y-.066,y+.458,.035,.318,frame);
   }else{
    const low=615+(4-j)*68.6;
    p(pair,.046,10.77,y+.12,y+4.1,.055,uv(1637,low,1810,low+66),.84);
    b(0,10.8,y+2.51,y+2.59,.05,.35,pale);
    b(0,10.8,y-.045,y+.095,.06,.2,fascia);
    for(let k=0;k<9;k++)b(.15+1.298*k,.192+1.298*k,y+1.07,y+3.26,.053,.127,frame);
   }
  }
  b(0,10.8,72.81,73.38,-.94,.062,slab);
  b(5.27,5.54,73.31,76.89,-.61,.07,frame);
  b(0,10.8,76.91,77.62,.255,.42,slab);
  // The inset glazed wall behind the opening is 6.2 m deeper than the towers.
  const [rib,screen]=wall(304.76,169.17,0,1);
  for(let i=0;i<5;i++){
    const y=56.74+i*4.035;
    screen(pair,.04,10.84,y+.07,y+4.01,.056,windowSets[(i+2)%5],.44);
    rib(.03,10.84,y,y+.49,.02,.27,cool);
    for(let k=0;k<9;k++)rib(k*1.34,k*1.34+.065,y+.49,y+4.032,.052,.16,cool);
  }
 }
 const eastwall=326.09;
 mongBay(wall(eastwall,175.32,1,0),12.16,'east',.69);
 mongBay(wall(eastwall,150.48,1,0),12.57,'east',.69);
 {
   const [b,p]=wall(eastwall,163.18,1,0);
   b(.01,12.68,47.32,98.53,-.22,.035,stone);
   for(let i=0;i<12;i++){
    const y=base+i*pitch;
    const inset=i>=6&&i<=8;
    const lo=inset?y+1.23:y+1.05;
    p(pair,.12,12.53,lo,y+3.4,.062,windowSets[i%5],inset?.34:.65);
    b(0,12.62,y+.01,lo,.032,.223,inset?cool:fascia);
    b(0,12.62,y+3.4,y+4.093,.04,.392,frame);
    b(.06,12.59,y+2.41,y+2.58,.063,inset?.215:.91,frame);
    for(let j=0;j<=10;j++){
     const x=.112+1.24*j;
     b(x-.028,x+.042,lo,y+3.4,.057,.161,frame);
    }
    if(inset)b(6.2,6.46,y+.04,y+4.12,.054,.46,stone);
   }
 }
 // The two service blocks have very different widths and return depths.
 function core(side,W,gain){
   const [b,p]=side,top=103.71;
   b(0,W,47.79,top,-.46,.105,0xbeccd1);
   const l=W*.278,r=W-l;
   b(l,r,47.92,98.14,.09,.149,0x63707b);
   for(let i=0;i<12;i++){
    const y=47.92+i*pitch;
    const a=l+W*.094,t=r-W*.094;
    b(a,t,y,y+pitch,.148,.215,0xb9c3c6);
    for(const x of [l,r-W*.09]){
     p(pair,x,x+W*.093,y+.037,y+4.08,.186,uv(1488,628,1519,667),gain);
     b(x-.05,x+.018,y,y+pitch,.18,.255,cool);
     b(x+W*.09-.016,x+W*.09+.064,y,y+pitch,.18,.25,cool);
     b(x,x+W*.09,y+2.41,y+2.47,.181,.24,cool);
    }
    if(i>=2){
     b(a+.32,t-.32,y+.97,y+3.44,.21,.235,0x617181);
     for(let j=0;j<14;j++)b(a+.34,t-.34,y+1+j*.171,y+1.071+j*.171,.23,.334,0x9aa3a5);
    }
    b(.02,W-.02,y,y+.025,.105,.128,0x8a989e);
   }
   b(-.047,W+.05,top-.14,top+.02,.084,.216,0xdee0de);
   for(let j=1;j<8;j++)b(W*j/8,W*j/8+.018,47.91,top-.14,.101,.113,0x9da6ac);
 }
 core(wall(318.36,135.47,0,-1),16.32,.38);
 core(wall(291.33,148.13,-1,0),16.99,.34);
 mongBay(wall(326.04,137.88,0,-1),7.52,'back',.35);
 mongBay(wall(301.97,137.88,0,-1),7.33,'back',.35);
 mongBay(wall(294.6,137.93,-1,0),9.8,'back',.36);
 mongBay(wall(294.57,165.79,-1,0),9.52,'back',.36);
 {
  const [b]=wall(294.62,175.46,0,1);
  b(-.36,31.8,98.46,98.76,-.32,.52,0xd2d0c8);
  b(-.36,.08,98.46,98.76,-37.59,-.32,0xd2d0c8);
  b(31.32,31.8,98.46,98.76,-37.59,-.32,0xd2d0c8);
  b(-.37,31.8,98.45,98.57,.48,.55,0x7e7972);
 }
 finish('蒙民偉工程學大樓');
}
