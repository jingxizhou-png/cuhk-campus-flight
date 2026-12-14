// CUHK Medical Centre, surveyed room axes. The two curtain wall wings step
// back at different places on the station and highway elevations.
import * as T from 'three';
import {sitePhoto,photoQuad} from './photo10.js';
export const medClip11 = '';
export function addMed11(scene){
 const g=new T.Group();
 g.name='香港中文大學醫院 ‧ CUHK Medical Centre';
 g.position.set(660,0,665);g.rotation.y=-.246112;scene.add(g);
 const north=sitePhoto('med-north.jpg'),south=sitePhoto('med-south.jpg'),east=sitePhoto('med-east.jpg');
 const blocks=[];
 const box=(x,y,z,w,h,d,c)=>blocks.push([x,y,z,w,h,d,c]);
 const render=(group,woodland=false)=>{
   const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),blocks.length);
   if(woodland) {
     // Warm roof and edges in direct light, mottled shade under the canopy.
     mesh.material.onBeforeCompile=sh=>{
       sh.vertexShader='varying vec3 medLocal;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmedLocal=(instanceMatrix*vec4(position,1.)).xyz;');
       sh.fragmentShader=`varying vec3 medLocal;
         float medHash(vec2 q){return fract(52.982*.012*dot(fract(vec2(.06711056,.23583715)*q),vec2(17.19,42.73)));}
         float medNoise(vec2 p){
           vec2 a=floor(p),u=fract(p);u*=u*(3.-2.*u);
           return mix(mix(medHash(a),medHash(a+vec2(1,0)),u.x),mix(medHash(a+vec2(0,1)),medHash(a+1.),u.x),u.y);
         }
         `+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
           vec3 p=medLocal;
           vec2 at=vec2(p.x+p.z,p.y+.25*p.z);
           float n=medNoise(at*.38)+.59*medNoise(at*1.4)+.24*medNoise(at*4.);
           float light=smoothstep(8.8,23.5,p.y+5.*(n-.98));
           float grain=medNoise(at*9.)+.9*medNoise(at*vec2(5.,.5));
           diffuseColor.rgb*=mix(vec3(.23,.29,.33),vec3(.87,.9,.89),light)*(.81+.18*grain);
         `);
     };
   }
   const m=new T.Matrix4(),col=new T.Color();
   blocks.forEach(([x,y,z,w,h,d,c],i)=>{mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));mesh.setColorAt(i,col.set(c))});
   group.add(mesh);blocks.length=0;
 };
 const top=78.55,N=-33.75,S=33.63,W=-57.62,E=58.2;
 // XYZ per elevation with signed normal displacement, in metres.
 function wall(side,out){
   const xz=side==='N'||side==='S',dir=side==='N'||side==='W'?-1:1;
   const pt=(u,y,v=0)=>xz?[u,y,out+dir*v]:[out+dir*v,y,u];
   const plate=(tex,a,b,hi,lo,q,gain=1)=>{
     if(tex===south)q=q.map(([x,y])=>[x+810,y+540]);
     photoQuad(g,tex,[pt(a,hi),pt(b,hi),pt(b,lo),pt(a,lo)],q,gain);
   };
   const bar=(u,w,y,h,d,c,off=.02)=>box(...pt(u,y,off),xz?w:d,h,xz?d:w,c);
   const ledge=(a,b,y,c=0xb4bfbc,h=.122)=>bar((a+b)/2,Math.abs(b-a),y,h,.34,c);
   const fins=(a,b,hi,lo,n)=>{
     for(let i=0;i<=n;i++){
       const u=a+(b-a)*i/n;
       bar(u,.082,(hi+lo)/2,hi-lo,.235,side==='N'?0x7f8d8f:0x839193);
       bar(u,.043,(hi+lo)/2,hi-lo,.024,0xc3cbc8,.145);
     }
   };
   return {plate,bar,ledge,fins};
 }
 // North, two named wards and the lower central logo panel.
 const n=wall('N',N);
 n.plate(north,E,16.08,top,22,[[518,401],[736,424],[749,833],[558,778]],1.08);
 n.plate(north,16.08,4.38,45.84,22,[[749,695],[810,710],[815,853],[750,834]],1.01);
 n.plate(north,4.38,W,top,17.5,[[802,434],[1242,485],[1221,992],[817,841]],1.06);
 n.fins(57.76,16.42,73.35,58.8,30);
 n.fins(57.76,16.42,53.7,36.6,30);
 n.fins(57.76,16.42,32.6,22.25,30);
 n.fins(-7.6,-56.18,68.97,43.85,35);
 n.fins(-7.6,-40.51,43.85,26.65,23);
 n.fins(4.02,-6.4,top,57.65,7);
 for(const y of [58.45,53.98,36.48,32.74,22])n.ledge(E,16.1,y);
 n.ledge(W,-7.5,68.92);n.ledge(-40.45,W,41.9);n.ledge(-40.45,W,37.62);
 for(let y=17.9;y<32.5;y+=.575)n.ledge(-40.45,W,y,0x9a9da1,.135);
 // Highway end: keep the dark recessed staircase between the wings.
 const e=wall('E',E);
 e.plate(east,S,1.73,top,21.8,[[602,517],[744,511],[746,860],[607,894]],.53);
 e.plate(east,-5.4,N,top,21.8,[[774,508],[870,504],[872,836],[776,869]],.62);
 e.fins(33.12,2.01,73.3,56.1,22);e.fins(33.12,2.01,51.52,35.67,22);
 e.fins(24.37,2.01,32.7,22,16);
 e.fins(-5.7,-33.24,73.31,56.31,20);
 e.fins(-5.7,-33.24,51.61,35.6,20);e.fins(-5.7,-33.24,32,22,20);
 for(const [a,b,y] of [[S,9.7,56.1],[S,9.7,51.5],[16,1.73,35.6],[16,1.73,32.5],[-5.4,N,73.38],[-5.4,N,56.16],[-5.4,N,51.6],[-5.4,N,35.5],[-5.4,N,32.5]])e.ledge(a,b,y);
 // South entrance and the station side from one oblique aerial.
 const s=wall('S',S);
 s.plate(south,W,.62,top,36.5,[[803,111],[1803,37],[1765,714],[825,968]],1.27);
 s.plate(south,16.54,E,top,36.5,[[1999,14],[2441,-9],[2371,555],[1952,662]],1.34);
 s.plate(south,W,E,36.5,22,[[825,968],[2371,549],[2347,766],[837,1280]],1.27);
 s.fins(W+.42,-48.28,78.35,36.6,6);s.fins(-47.72,.36,67.69,36.6,34);s.fins(16.85,57.7,73.51,56.66,29);
 s.fins(16.85,57.7,51.78,36.62,29);s.fins(W+.3,.35,32,22.2,40);s.fins(16.87,57.6,32,22.2,28);
 s.ledge(-48.1,.62,67.73);s.ledge(W,.62,36.55);s.ledge(W,.62,32);s.ledge(W,E,22);s.ledge(16.54,E,36.55);s.ledge(16.54,52,73.42);
 const w=wall('W',W);
 w.plate(south,N,-5.35,top,36.5,[[88,4],[329,41],[383,751],[143,637]],1.12);
 w.plate(south,2.14,S,top,36.5,[[393,50],[797,110],[817,961],[450,790]],1.19);
 w.plate(south,N,S,36.5,17.25,[[146,640],[821,966],[842,1482],[201,1095]],1.1);
 for(const [a,b] of [[N,-5.35],[2.14,S]]){
   w.fins(a+.29,b-.29,67.2,36.7,Math.round((b-a)/1.41));
   w.ledge(a,b,67.32);w.ledge(a,b,36.5);
 }
 w.ledge(N,S,32.05);w.fins(3.41,32.8,31.71,22,21);
 for(let y=17.55;y<29.7;y+=.575)w.ledge(N,1.77,y,0x999ea4,.13);
 // Recesses are shadowed window ribbons. Keep all four reveals and
 // their front-to-back parallax independent of the main curtain wall.
 const nr=wall('N',-25.29),sr=wall('S',26.37);
 nr.plate(north,16.12,4.29,78.1,45.76,[[770,417],[799,423],[807,650],[781,649]],1.32);
 sr.plate(south,.64,16.57,78.15,41.72,[[1808,24],[1878,23],[1855,599],[1785,609]],1.48);
 wall('W',16.05).plate(north,N,-25.18,78.46,45.68,[[740,423],[765,419],[781,662],[746,672]],1.1);
 wall('E',4.32).plate(north,-25.18,N,78.46,45.68,[[740,423],[765,419],[781,662],[746,672]],.92);
 wall('W',16.53).plate(south,26.25,S,78.37,41.44,[[1883,99],[1991,106],[1950,659],[1860,631]],1.1);
 wall('E',.72).plate(south,S,26.25,78.37,41.44,[[1883,99],[1991,106],[1950,659],[1860,631]],.98);
 for(let j=0;j<8;j++){
   const y=76.3-4.3*j;
   if(y>46)nr.ledge(16.13,4.27,y,0x435058,.092);
   sr.ledge(.65,16.58,y,0x384249,.092);
 }
 for(const [a,b,face] of [[16.11,4.29,nr],[.64,16.57,sr]]) for(let i=1;i<7;i++)face.bar(a+(b-a)*i/7,.053,62,32,.061,0x29363e);
 s.plate(south,.61,16.53,41.9,36.5,[[1772,679],[1948,636],[1944,706],[1772,757]],1.1);
 s.ledge(.6,16.54,41.86,0x556660);
 const wr=wall('W',-56.92),er=wall('E',57.38);
 wr.plate(south,-5.33,2.11,78.3,36.5,[[352,47],[395,56],[445,762],[390,739]],1.23);
 er.plate(east,1.78,-5.4,78.35,17.55,[[747,516],[771,516],[773,888],[749,888]],.66);
 // Ground-floor glazing, recessed public entrance and canopy supports.
 s.plate(south,W,-15.5,22,17.34,[[837,1287],[1525,1057],[1520,1271],[845,1486]],1.38);
 s.plate(south,32.66,E,22,17.34,[[2099,865],[2330,778],[2326,881],[2093,976]],1.43);
 wall('S',30.81).plate(south,-15.5,32.65,22.1,16.9,[[1533,1068],[2079,888],[2077,965],[1531,1170]],1.06);
 for(let k=0;k<7;k++){
   const x=-15.51+8.02*k;
   box(x,19.31,32.96,1.21,5.16,1.41,0xb0b2ad);
   box(x-.5,19.31,33.68,.18,5.1,.04,0x888e89);
 }
 for(let u=-15.55;u<58.02;u+=1.9)box(u,21.62,35.22,.032,.16,2.85,0x82998f);
 box(21.16,21.55,36.56,73.6,.2,.17,0x9daea9);
 n.plate(north,E,16.1,22,17.29,[[560,787],[590,795],[591,815],[562,807]],.78);
 e.plate(east,S,1.73,21.85,17.39,[[606,858],[740,823],[741,857],[608,889]],.49);
 e.plate(east,-5.38,N,21.85,17.39,[[777,870],[870,838],[870,864],[777,891]],.72);
 for(const [side,a,b] of [[e,S,1.73],[e,-5.43,N],[s,W,-15.5],[s,32.66,E],[n,E,16.1]]){
   side.ledge(a,b,17.38,0x606969);
   for(let x=Math.min(a,b)+1;x<Math.max(a,b);x+=1.51)side.bar(x,.051,19.62,4.54,.12,0x2c393e);
 }
 // Measured outer edge of the south drop-off. Break the panel at the
 // access lane to retain the surveyed underpass.
 const rim=wall('S',46.58);
 for(let y=15.65;y<=17.9;y+=.82)rim.ledge(-56.28,56.84,y,0x5b6063,.088);
 rim.plate(south,-56.28,56.84,17.9,15.17,[[1006,1650],[2456,1024],[2454,1111],[1007,1726]],1.45);
 rim.plate(south,-8.62,4.94,15.16,11.43,[[1655,1438],[1747,1392],[1747,1447],[1654,1490]],1.0);
 rim.plate(south,-58.46,-8.62,15.16,6.2,[[1058,1717],[1734,1411],[1735,1478],[1064,1821]],1.15);
 rim.plate(south,4.94,59.8,15.16,6.2,[[1469,1519],[1750,1398],[1752,1457],[1470,1588]],.98);
 for(const [a,b] of [[-58.47,-8.62],[4.94,59.8]]){
   rim.ledge(a,b,14.85,0x66696c);
   for(let u=a;u<b;u+=3.61)rim.bar(u,.027,10.56,8.94,.071,0x646a6c);
 }
 // Southern terrace and low screening in front of the services deck.
 for(let j=0;j<20;j++){
   const x=-55+j*5.69,h=.19+.13*Math.sin(2*j);
   box(x,17.93+h/2,45.76,5.69,h,.84,[0x566843,0x526640,0x47603f,0x4b5d38][j%4]);
 }
 // Minor outer mullions and side reveals bridge the original UV seams.
 e.ledge(1.72,-5.36,21.81,0x445460);
 e.bar(-1.84,7.11,19.52,4.49,.16,0x354346);
 for(let i=-5.25;i<2;i+=1.35)e.bar(i,.06,19.56,4.5,.21,0x657371);
 w.plate(south,-5.36,2.15,41.95,36.45,[[395,657],[434,676],[445,774],[395,743]],.89);
 w.ledge(-5.35,2.08,40.25,0x5b696b);
 for(const [face,a,b] of [[n,E,16.1],[n,4.38,W],[s,W,.62],[s,16.54,E],[w,N,-5.35],[w,2.14,S],[e,S,1.73],[e,-5.4,N]]){
   face.ledge(a,b,top,0x919b9e,.185);
   for(const u of [a,b])face.bar(u,.115,50.17,56.75,.18,0x647579);
 }
 render(g);
 // Small rectangular structure amid trees beside the cycle path. Only
 // its measured perimeter, pale edge strips and roof parapet are resolved.
 const f=new T.Group();f.position.set(769.72,0,501.63);f.rotation.y=-.40172;scene.add(f);
 f.name='吐露港公路側 ‧ 林間樓體';
 box(0,13.44,0,13.04,14.93,9.63,0x969894);
 for(const i of [-1,1]){
   box(i*6.52,13.44,0,.09,14.93,9.68,i===1?0xc2c3bf:0x858988);
   for(const j of [-1,1])box(i*6.28,13.48,j*4.69,.62,15.08,.51,0xbfc0bb);
   box(0,20.76,i*4.8,13.19,.65,.32,0xc8c9c5);box(i*6.46,20.76,0,.32,.65,9.75,0xc1c1bf);
   for(let y=7.2;y<=20.2;y+=1.65)box(0,y,i*4.823,12.52,.025,.045,0x616565);
   for(let x=-4.5;x<6;x+=1.5)box(x,13.4,i*4.823,.022,14.0,.038,0x626460);
 }
 box(0,20.925,0,12.62,.03,9.28,0xa09c93);
 render(f,true);
}
