import * as T from 'three';
import {sitePhoto,photoQuad} from './photo10.js';
// The LandsD capture includes temporary scaffolding around the entire TKP
// tower. Retain the surveyed plant room, rooftop, ground and neighbours.
export const towerClip10 = `
 if(p.y>97.78 && p.y<142.94 && p.z>-17.53 && p.z<19.61 && p.x>-51.49 && p.x<-27.37 && (p.y<141.22 || p.x< -50.93 || p.x> -28.71 || p.z< -17.0 || p.z>19.01)) discard;
 if(p.x>-54.5 && p.x<-51.26 && p.z>-17.9 && p.z<19.52 && p.y>105.98 && p.y<108.7) discard;
 if(p.x>-165.82 && p.x<-154.15 && p.z>-10.8 && p.z<-7.46 && p.y>114.92 && p.y<116.81) discard;
 if(p.x>-55.94 && p.x<-51.26 && abs(p.z-1.03)<6.36 && p.y>102.31 && p.y<106.91) discard;
 if(p.x>-51.66 && p.x<-17.4 && p.z>19.42 && p.z<21.91 && p.y>106.78 && p.y<108.19) discard;
 if(p.y>97.73 && p.y<112.03 && p.z>16.4 && p.z<19.67 && p.x>-27.44 && p.x<-17.44) discard;
`;
export function addTower10(scene){
 const g=new T.Group();g.name='Tin Ka Ping · Fung King Hey · Lee Shau Kee';scene.add(g);
 const blocks=[];
 function box(x,y,z,w,h,d,c){blocks.push([x,y,z,w,h,d,c])}
 // Citobun, Jan 22 2014. CC BY-SA 3.0. Project each plane separately;
 // do not flatten the inset clerestory and stepped parapet into one photo.
 const im=sitePhoto('tower-tin.jpg');
 const cx=-39.81,cz=1.03;
 const wall=0x969ca7,cream=0xf1f0eb;
 for(const [a,b,w,d,c] of [
 [97.36,102.01,22.27,35.92,0x525860],[102,106.62,22.98,36.65,cream],
 [106.61,108.97,22.52,36.18,0x757a83],[108.96,133.12,22.91,36.60,wall],
 [133.11,134.88,22.59,36.30,0x67757f],[134.85,142.91,23.19,36.92,cream]
 ])box(cx,(a+b)*.5,cz,w,b-a,d,c);
 // In photo order, from camera left to right for each visible elevation.
 for(const [nx,nz,gain] of [[-1,0,.88],[0,1,.97],[1,0,.76],[0,-1,.58]]){
  const west=nx!==0,W=west?36.60:22.91,D=west?11.455:18.30;
  const xyz=(u,y,v)=>[cx+nz*u+nx*(D+v),y,cz-nx*u+nz*(D+v)];
  const slab=(u,y,v,w,h,d,c)=>box(...xyz(u,y,v),west?d:w,h,west?w:d,c);
  function face(top,base,off,l,r,uv,k=1){
   photoQuad(g,im,[xyz(l,top,off),xyz(r,top,off),xyz(r,base,off),xyz(l,base,off)],uv,k*gain);
  }
  const L=-W/2,R=W/2;
  const cool=nx===1||nz===-1;
  const light=cool?0xd4d7da:0xf0efeb;
  face(142.90,134.86,.169,L-.15,R+.15,west?
   [[392,657],[903,285],[904,509],[394,820]]:
   [[906,285],[1367,485],[1364,674],[906,511]]);
  face(134.86,133.12,-.13,L+.16,R-.16,west?
   [[409,822],[906,517],[906,569],[409,861]]:
   [[909,523],[1353,692],[1352,725],[909,571]]);
  // Shadow and foreground obstructions cross the bottom floors. The
  // clean rectangular bays in row two fill the masked lower intervals.
  if (west) {
    face(133.12,123.35,.025,L,R,[[409,866],[906,574],[906,860],[409,1080]]);
    for (let i=0;i<3;i++)face(123.35-4.797*i,123.35-4.797*(i+1),.025,L,R,
       [[409,973],[906,729],[906,860],[409,1080]]);
  } else {
    face(133.12,113.8,.025,L,R,[[909,575],[1352,729],[1350,1196],[909,1122]]);
    face(113.80,108.96,.025,L,R,[[909,738],[1352,863],[1352,973],[909,871]]);
  }
  face(108.95,106.63,-.157,L+.20,R-.20,west?
   [[791,1315],[893,1290],[893,1345],[791,1367]]:
   [[924,1293],[985,1299],[985,1355],[924,1348]]);
  if(west){
   slab(6.94,121.04,.101,3.03,24.16,.208,cool?0xabaeb3:0xd4d3d1);
   slab(5.59,121.04,.12,.062,24.16,.19,0xbfbfc1);
  }else{
   slab(-7.28,121.04,.094,2.02,24.16,.237,cool?0xbcbfbf:0xe7e6e1);
   slab(-6.25,121.04,.023,.11,24.16,.081,0x8b8f96);
  }
  slab(0,134.87,.065,W+.3,.115,.27,0x494c50);
  slab(0,133.14,.011,W,.083,.072,light);
  slab(0,108.96,.005,W,.105,.135,0x5e6368);
  const lowerDivisions=west?18:12;
  for (let i=0;i<=lowerDivisions;i++){
   slab(L+.06+(W-.12)*i/lowerDivisions,107.77,-.09,.079,2.25,.22,0x626971);
  }
  slab(0,106.61,.042,W+.09,.132,.13,light);
  // Cap ribs and curtain-wall mullions cast a new silhouette at grazing angles.
  const count=west?18:12;
  for(let k=0;k<=count;k++){
   const u=L+.16+(W-.32)*k/count;
   slab(u,138.97,.199,.102,8.17,.145,light);
   slab(u,134,-.09,.062,1.7,.126,0xb5bdc1);
  }
  if(!west){for(const u of [-7.33,5.8])slab(u,121.06,.091,.21,24.13,.25,cool?0x92969c:0xc1c4cb)}
  else {for(const u of [-5.46,4.24])slab(u,121.06,.10,.13,24.13,.24,cool?0x969da3:0xb1b6bf)}
  const steps=west?6:5;
  for(let i=0;i<steps;i++){
    const w=W/steps,u=L+w*(i+.5);
    slab(u-w/2+.28,100.04,-.12,.56,4.41,.38,light);
    slab(u,99.78,-.26,w-.61,4.32,.084,0x59626c);
    slab(u,99.69,-.19,.072,4.41,.07,0x424747);
    if(nx===-1&&i>=2&&i<=3){
     slab(u,103.81,.03,w-.085,2.99,.1,0x272527);
     slab(u,103.8,.118,.081,3.1,.083,0x85878b);
    }else for(let j=0;j<3;j++){
      const m=u+(j-1)*w/3;
      face(106.52,102.06,.022,m-w/6,m+w/6,[[929,1357],[959,1361],[959,1481],[929,1479]]);
    }
  }
 }
 // The narrower covered link to the south of University Library.
 box(-22.91,104.81,17.87,10.87,14.63,2.98,0x92959b);
 box(-22.91,104.26,19.26,10.87,4.61,.42,cream);
 box(-22.91,107.8,19.47,10.87,2.04,.097,0x849298);
 for(let i=0;i<5;i++){
   const x=-28.36+i*2.16;
   photoQuad(g,im,[[x,108.83,19.54],[x+2.16,108.83,19.54],[x+2.16,106.65,19.54],[x,106.65,19.54]],[[924,1293],[985,1299],[985,1355],[924,1348]],.91);
   box(x,107.73,19.56,.071,2.2,.074,0x727882);
 }
 box(-22.91,109,19.48,10.87,.21,.23,0x626366);
 for(let j=0;j<7;j++){
  const x=-28.37+(j+.5)*1.56;
  photoQuad(g,im,[[x-.78,106.51,19.49],[x+.78,106.51,19.49],[x+.78,102.02,19.49],[x-.78,102.02,19.49]],[[929,1357],[959,1361],[959,1481],[929,1479]],.96);
 }
 for(let j=0;j<3;j++)box(-27.99+j*5.14,99.80,19.38,.59,4.44,.28,cream);
 box(-22.93,111.93,17.98,10.83,.19,3.31,0xdcdcd9);
 box(-53.29,102.26,1.03,4.64,.41,11.86,cream);
 box(-53.29,102.029,1.03,4.64,.069,11.86,0x646267);
 box(-51.13,99.85,1.03,.22,4.11,11.8,0x252328);
 for(let i=-4;i<=4;i++)box(-51.29,99.87,1.03+i*1.38,.09,4,.055,0x847f7a);
 // The east parapet of the link belongs to the TKP scaffold envelope.
 box(-23.16,113.74,-15.91,10.7,12.78,.27,0xbabbbc);
 // Screen the equipment enclosure within the surveyed parapet.
 for(const [x,z,w,d,c] of [[-47.39,1.40,.14,23.25,0xb1b0ae],[-32.4,1.4,.14,23.25,0xb0ada7],[-39.9,13.02,15.1,.17,0xc9c7c2]]){
   box(x,144.21,z,w,3.16,d,c);
   box(x,145.78,z,w+.066,.089,d+.066,0xd9d9d9);
 }
 for(let j=0;j<3;j++){
   box(-39.9,143.32+j*.69,13.12,15.12,.032,.058,0xb2b1ab);
   box(-47.49,143.32+j*.69,1.4,.058,.032,23.15,0x9c9b99);
 }
 addFung(g,box);
 addLee(g,box);
 const bm=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),blocks.length);
 const m=new T.Matrix4(),col=new T.Color();
 blocks.forEach(([x,y,z,w,h,d,c],i)=>{bm.setMatrixAt(i,m.makeScale(w,h,d).setPosition(x,y,z));bm.setColorAt(i,col.setHex(c));});
 g.add(bm);
 batch(g);
}
// Lee Shau Kee. The 38.5 m front sits 1.3 m forward of the northern
// office wing. Retain the campus bridge and the Li Dak Sum return.
function addLee(g,box){
 const s=sitePhoto('tower-lsk.jpg'),n=sitePhoto('tower-lsk-north.jpg');
 function east(x,l,r,t,b,im,uv,k=1){
  photoQuad(g,im,[[x,t,l],[x,t,r],[x,b,r],[x,b,l]],uv,k);
 }
 function end(z,l,r,t,b,im,uv,k=1){
  photoQuad(g,im,[[l,t,z],[r,t,z],[r,b,z],[l,b,z]],uv,k);
 }
 const trim=0xccc9c3;
 // A separate glass return, facia, glazed head and sunshades remain visible
 // from the north and from below at both ends of the academic block.
 east(-86.74,22.11,18.68,139.82,120.18,s,[[570,138],[612,170],[630,481],[586,461]],1.01);
 east(-86.74,18.68,10.45,139.82,120.18,s,[[616,170],[693,232],[715,523],[632,481]],.81);
 box(-86.768,129.97,-2.99,.118,19.68,26.86,0xb9b9b9);
 // The second exposure looks the other way. Use its largest clear ribbon
 // windows, bounded by the actual raised shades rather than a single print.
 for(let i=0;i<5;i++){
   const y=139.78-i*3.925;
   box(-86.701,y-1.943,-2.992,.062,3.88,26.83,0xc9c9c7);
   box(-86.642,y-.128,-2.992,.034,.23,26.83,0x838284);
   east(-86.638,10.45,-16.39,y-.231,y-2.71,n,i%2
      ? [[364,531],[576,462],[576,525],[362,582]]
      : [[267,479],[577,345],[577,403],[266,522]],1.17);
   box(-86.68,y-2.76,-3.055,.207,.099,26.91,0x999a9c);
   for(let j=0;j<18;j++)box(-86.609,y-1.44,10.38-1.57*j,.075,2.52,.039,0x707984);
 }
 east(-86.20,22.14,-16.41,141.74,139.80,s,[[567,102],[904,385],[905,403],[568,134]],1.06);
 east(-88.011,-16.4,-33.32,140.18,120.08,n,[[632,307],[949,177],[955,844],[620,856]],1.20);
 box(-87.4,130.11,-34.06,1.41,20.74,1.53,0x98a19d);
 east(-86.67,-33.31,-34.83,140.47,120.06,n,[[952,175],[1009,156],[1010,841],[960,837]],1.06);
 for(let i=0;i<4;i++){
  const y=136.05-3.99*i;
  box(-86.54,y,.96,.69,.16,35.1,trim);
  box(-86.58,y-.116,.96,.61,.084,35.1,0x5a5860);
  box(-87.85,y,-24.68,.51,.14,16.52,0xa8adb0);
  box(-87.85,y-.11,-24.68,.51,.079,16.52,0x525557);
 }
 box(-86.57,139.83,2.83,.76,.083,38.54,0x55565b);
 box(-86.59,141.77,2.83,.84,.1,38.58,0xdcdad4);
 box(-86.64,120.11,2.83,.47,.12,38.54,0xb9b9b7);
 // Glazing on the south corner, split at the projecting lift overrun.
 for(let i=0;i<5;i++){
   const y=139.8-i*3.94,left=i<2?-94.83:-101.56;
   const right=-86.73;
   for(const [x1,x2] of (i<2?[[left,right]]:[[left,-94.82],[-94.82,right]])){
     end(22.18,x1,x2,y,y-3.94,s,[[463,236],[568,173],[573,241],[464,299]],1.03);
   }
 }
 end(27.32,-101.59,-94.8,150.19,134.21,s,[[312,70],[376,7],[375,221],[306,275]],.87);
 east(-94.70,27.23,22.08,150.20,134.2,s,[[383,7],[456,69],[460,270],[381,220]],.81);
 for(let i=0;i<10;i++){
  const y=120.13+i*1.965;
  box(-90.8,y,22.199,8.14,.059,.101,0x707a7c);
 }
 // North bridge passes through the lower glazed band.
 end(-35.92,-88.91,-108.93,140.59,132.41,n,[[1039,167],[1290,345],[1283,514],[1044,455]],1.04);
 const corner=[[1015,163],[1056,203],[1072,773],[1012,815]];
 end(-35.94,-86.76,-88.91,140.62,119.99,n,corner,1.04);
 
 east(-86.68,-34.82,-35.94,140.61,120,n,corner,1.04);
 box(-87.7,119.97,-34.61,2.43,.13,2.65,0xb1ae9f);
 box(-87.7,140.64,-34.61,2.43,.13,2.65,0xb1ae9f);
 const glass=[[1092,475],[1234,536],[1236,595],[1095,561]];
 for(let j=0;j<4;j++){
   end(-35.92,-88.91,-108.93,132.43-j*3.13,129.30-j*3.13,n,glass,1.13);
   box(-98.91,132.44-j*3.13,-35.99,20,.086,.16,0x656e77);
 }
 for(let i=0;i<=11;i++)box(-88.92-1.812*i,126.17,-35.96,.057,12.54,.15,0x646769);
 box(-97.91,140.78,-35.49,22.39,.43,1.04,0xacabad);
 // Ground-level louvres. The right-hand bay in the photograph is hidden
 // by a tree. The podium repeats the clear middle bay behind the fins.
 const lower=[[476,526],[660,599],[660,745],[475,785]];
 for(let i=0;i<3;i++){
   const z0=23.98-13.473*i;
   east(-86.74,z0,z0-13.473,115.98,106.21,s,lower,.92);
   box(-86.64,111.105,z0-.03,.242,9.78,.074,0x4e504f);
 }
 for(let i=0;i<17;i++)box(-86.64,115.87-i*.46,3.75,.18,.067,40.38,0xb4b3a8);
 box(-86.65,116.08,3.74,.22,.192,40.48,0xb2aea7);
}

function addFung(g,box){
 const im=sitePhoto('tower-fung.jpg');
 function put(l,r,h,b,z,q,k){
    photoQuad(g,im,[[l,h,z],[r,h,z],[r,b,z],[l,b,z]],q,k);
 }
 // North entrance. The lift overrun (-165.2..-171.5) establishes the
 // location of the stepped central pier in the department's photograph.
 const stone=0xbab9ba;
 const front=-7.56;
 box(-178.02,123.25,-7.39,47.79,22.31,.284,0xa5a5a7);
 const east=[[518,451],[1786,320],[1741,1196],[361,1191]];
 const west=[[1988,302],[2980,193],[3098,1179],[1967,1178]];
 const main=[[1786,298],[1986,269],[1963,1419],[1735,1410]];
 const wall=[[655,439],[1518,347],[1458,1193],[494,1191]];
 put(-155.83,-165.24,134.34,116.82,front,east,.96);
 put(-165.24,-168.64,134.34,112.35,-7.68,main,.96);
 put(-168.64,-180.76,134.34,116.82,front,west,.96);
 put(-180.76,-192.9,134.34,116.82,front,wall,.96);
 put(-192.9,-201.74,134.34,116.82,front,west,.96);
 box(-166.94,123.15,-7.51,3.41,22.28,.29,stone);
 box(-178.05,127.18,-7.568,47.78,.088,.13,0xbababb);
 box(-178.05,134.415,-7.473,47.78,.12,.56,0xc7c8c8);
 for(const [l,r] of [[-155.83,-165.24],[-168.64,-180.76],[-180.76,-192.9],[-192.9,-201.74]]){
   const n=Math.round((l-r)/3.03),w=(l-r)/n;
   for(let j=0;j<n;j++){
     const x=l-w*j;
     if(j===0)box(x,123.04,-7.58,.157,21.93,.13,0xa6a5a7);
     put(x,x-w,116.82,112.29,front,[[2803,1192],[3037,1195],[3038,1377],[2803,1376]],.83);
   }
 }
 for (const x of [-162.26,-170.03]){
  box(x,114.35,-7.62,3.06,4.04,.21,0x39363a);
  put(x+1.53,x-1.53,116.21,112.56,-7.76,[[1280,1247],[1450,1248],[1447,1398],[1264,1395]],.95);
  box(x,116.22,-8.19,3.94,.29,1.83,0xb4b3b2);
 }
 put(-159.99,-164.6,116.48,116.07,-9.126,[[1135,1215],[1458,1215],[1458,1236],[1135,1234]],1.04);
 // South side above the foliage. The scan resolves the setback but not
 // the windows. Repeat uncluttered office bays, omitting the north doors.
 for(const [a,b,z] of [[-204.71,-165.08,4.24],[-165.08,-154.17,3.6]]){
  const n=Math.round((b-a)/11.46);
  box((a+b)/2,123.23,z-.13,b-a,22.18,.25,0xbbbabb);
  for(let i=0;i<n;i++){
   const l=a+(b-a)*i/n,r=a+(b-a)*(i+1)/n;
   put(l,r,134.32,116.68,z+.01,i%2?wall:west,1.29);
   put(l,r,116.68,112.24,z+.01,[[1977,823],[3036,801],[3053,977],[1974,982]],1.14);
   box(l+.13,123.31,z+.042,.17,22,.18,0xd1d0ca);
  }
  box((a+b)/2,134.374,z-.038,b-a,.13,.52,0xdbd8d2);
 }
 // Sunlit and shaded walls of the three plant rooms.
 for(const [l,r,n,s] of [[-189.6,-183.22,-.96,3.79],[-171.52,-165.19,-7.46,-3.72],[-162.14,-155.66,-4.0,3.50]]){
  const x=(l+r)/2,w=r-l;
  box(x,137.08,n-.012,w,5.58,.18,0xa2a4a8);
  for(const t of [l,r])box(t,137.08,(n+s)/2,.12,5.72,s-n,0x98999b);
  box(x,137.08,s+.012,w,5.58,.18,0xcbccca);
  box(x,139.9,(n+s)/2,w+.21,.135,s-n+.25,0xc4c5c4);
  for (const y of [135.55,136.98,138.41]){
    box(x,y,n-.12,w,.034,.055,0x7e8083);
    box(x,y,s+.12,w,.034,.055,0xb4b2b3);
  }
 }
}
// Batch per source and exposure. Low-altitude parallax is preserved
// while the 80+ individual photo panels take only a few draw calls.
function batch(g){
 const groups=new Map();
 for(const m of g.children){
   if(!m.geometry?.attributes.sampleQ)continue;
   const k=m.name+' '+m.material.uniforms.gain.value;
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push(m);
 }
 for(const list of groups.values()){
  if(list.length===1)continue;
  const p=[],q=[],ix=[];
  for(let i=0;i<list.length;i++){
    const m=list[i];p.push(...m.geometry.attributes.position.array);q.push(...m.geometry.attributes.sampleQ.array);
    for(const e of m.geometry.index.array)ix.push(e+4*i);
    g.remove(m);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geometry.setAttribute('sampleQ',new T.Float32BufferAttribute(q,3));
  geometry.setIndex(ix);geometry.computeBoundingSphere();
  const obj=new T.Mesh(geometry,list[0].material);obj.name=list[0].name;g.add(obj);
 }
}
