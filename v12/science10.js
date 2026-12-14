import * as T from 'three';
import { material } from './facade.js';
import { sitePhoto, photoQuad, weights } from './photo10.js';

// Remove the temporary white marquee and its banner on the raised podium.
// Retain the surveyed structure and all the paving below it.
export const scienceClip10 = `
  if(p.x>296.9 && p.x<314.3 && abs(p.z-1.1)<15.52 && p.y>102.31 && p.y<108.085) discard;
  if(p.x>257.6 && p.x<272.6 && p.z>-10.75 && p.z<12.6 && p.y>102.32 && p.y<110.6) discard;
`;

export function addScience10(scene){
  const root = new T.Group();
  root.name = 'Science Centre · research wings and medical building';
  scene.add(root);
  const temp = new T.Object3D(),
    col = new T.Color(),
    mat = material(),
    items = [];
  let seed = 894721;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cream = 0xe9e4d8,
    white = 0xebeae5,
    gray = 0x979590,
    silver = 0xcdceca,
    dark = 0x353e42,
    terra = 0xad6853,
    cool = 0x526575;
  function run(x, z, X, Z, gain = 1) {
    const len = Math.hypot(X - x, Z - z),
      u = (X - x) / len,
      v = (Z - z) / len,
      a = Math.atan2(-v, u);
    const point = (s, y, d) => [x + s * u - d * v, y, z + s * v + d * u];
    const box = (s, y, w, h, d, t, c, tag = 0, turn = 0, light = 1) => {
      temp.position.set(...point(s, y, d));
      temp.rotation.y = a + turn;
      temp.scale.set(w, h, t);
      temp.updateMatrix();
      col
        .set(c)
        .multiplyScalar(gain * (tag === -2 ? 0.968 + 0.064 * rand() : 0.924 + 0.148 * rand()) * light);
      items.push([temp.matrix.clone(), col.clone(), tag, rand()]);
    };

    function plate(tex,s1,s2,b,t,d,uv,gain=1){
      project(tex,[point(s1,t,d),point(s2,t,d),point(s2,b,d),point(s1,b,d)],uv,gain);
    }
    return {box,point,len,plate};
  }
  function finish(name) {
    const g = new T.BoxGeometry(1, 1, 1),
      m = new T.InstancedMesh(g, mat, items.length),
      fields = [];
    items.forEach(([matrix, c, tag, id], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, c);
      fields.push(tag, id);
    });
    g.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(fields), 2));
    m.name = name;
    m.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    root.add(m);
    items.length = 0;
  }
  // Group rectified photographic patches by source and exposure. The vertex
  // attributes follow photoQuad exactly so a whole wall fits in one draw.
  const plates=new Map();
  const main=sitePhoto('science-main.jpg'), med=sitePhoto('science-medletters.jpg'), arch=sitePhoto('science-medarch.jpg');
  const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
  function project(tex,pos,q,gain=1){
    const key=tex.name+'-'+gain;
    // Main reference points were surveyed on a 1280x960 contact proof.
    const uv=tex===main?q.map(([u,v])=>[u*3,v*3]):q;
    if(!plates.has(key))plates.set(key,{mesh:photoQuad(root,tex,pos,uv,gain),P:[],U:[],I:[]});
    const {P,U,I}=plates.get(key),n=P.length/3,w=weights(uv);
    P.push(...pos.flat());
    U.push(...uv.flatMap(([x,y],i)=>[x*w[i],y*w[i],w[i]]));
    I.push(n,n+2,n+1,n,n+3,n+2);
  }
  const pale=0xd6d4cd, muted=0xbfbfbd, deep=0x474949;
  const slab=run(0,0,1,0);
  // Match the grey and white banding of the west approach. The emblem
  // and panel seams come from Will629's 2022 University Mall photograph.
  slab.box(279.9,102.275,39.65,.065,1.1,18.42,0x958e83,-2);
  for(let i=0;i<22;i++){
    const x=260.98+i*1.786;
    for(let j=-5;j<=5;j++){
      const z=1.1+j*1.663, c=Math.abs(j)===3?0xd8d5cd:[0x8e8b83,0x9a988c,0xaba59a,0x85827b][Math.floor(rand()*4)];
      slab.box(x,102.318,1.77,.04,z,1.644,c,-2);
      if(Math.abs(j)===3){
        slab.box(x,102.344,1.1,.02,z,.215,deep);
        slab.box(x-.53,102.344,.18,.02,z+.24,.6,deep);
        slab.box(x+.53,102.344,.18,.02,z-.24,.6,deep);
      }
    }
  }
  for(const k of [-1,1]){
    slab.box(279,102.29,25.9,.075,1.1+k*12.4,6.35,0x3f542e,-3);
    slab.box(279,102.36,25.9,.14,1.1+k*9.24,.13,muted);
  }
  // The west fan forms the arrival front of the
  // split auditorium. The exterior curvature is sampled in survey metres.
  const arc=(z,offset=0)=>[325.78-Math.sqrt(28.21**2-z*z)-offset,z+1.1];
  const span=(a,b)=>run(...arc(a,.201),...arc(b,.201));
  function ribbon(a,b,y0,y1,Q,n=5,gain=1,depth=.1) {
    const at=(p1,p2,t)=>Q[p1].map((v,k)=>v+(Q[p2][k]-v)*t);
    for(let i=0;i<n;i++) {
      const l=i/n-.00055, r=(i+1)/n+.00055, s=span(a+l*(b-a),a+r*(b-a));
      s.plate(main,-.015,s.len+.015,y0,y1,depth+.048,[at(0,1,l),at(0,1,r),at(3,2,r),at(3,2,l)],gain);
    }
  }
  for(let i=-10;i<10;i++){
    const s=span(i*1.19,(i+1)*1.19);
    s.box(s.len*.5,111.37,s.len+.03,6.69,-.133,.321,deep,-2);
    s.box(s.len*.5,108.12,s.len+.05,.18,.035,.246,0x979898);
    s.box(s.len*.5,114.735,s.len+.04,.068,.028,.2,muted);
  }
  ribbon(-3.2,3.2,111.022,114.747,[[539,199],[789,199],[790,346],[537,346]],7,1,.17);
  ribbon(-3.12,3.12,108.13,109.04,rect(553,454,773,492),5,1,.155);
  ribbon(-3.18,3.18,109.035,111.04,rect(550,349,780,390),5,1,.123);
  for (const k of [-1,1]) {
    const [lo,hi]=k<0?[-10.95,-3.69]:[3.8,10.73];
    ribbon(lo,hi,113.32,114.73,k<0?[[300,229],[508,203],[508,251],[298,276]]:[[820,203],[1032,229],[1032,276],[820,251]],6);
    ribbon(lo,hi,109.86,113.318,k<0?[[359,276],[504,260],[504,393],[344,400]]:[[824,259],[967,274],[989,391],[825,392]],6);
    ribbon(lo,hi,108.17,109.86,[[290,406],[502,395],[502,443],[290,454]],6);
    for (const z of [3.475,11.135]){
      const s=span(k*z-.355,k*z+.355);
      s.box(s.len/2,111.55,s.len,7.12,.148,.818,0xd0d0cf,-2);
      s.box(s.len/2,115.122,s.len+.044,.074,.148,.836,0xadaeae);
      s.box(s.len/2,107.915,s.len,.204,.148,.814,0x8a8e91);
    }
    const edge=k<0?run(314,-5.62,300.06,-10.87):run(300.17,13.19,314.02,7.77);
    edge.box(edge.len/2,111.42,edge.len,6.6,.052,.176,0xc8c9c6,-2);
    for(let j=0;j<5;j++){
      edge.box((j+.5)*edge.len/5,111.41,.032,6.62,.145,.04,0x999d9e);
    }
    edge.box(edge.len/2,113.32,edge.len,1.48,.162,.1,0x9b9d9e,-2);
    for(let j=0;j<16;j++)edge.box(.473+j*.872,113.32,.057,1.48,.223,.084,0x60666b);
  }
  // Fluted support below the cantilever. Each tapered soffit is a
  // distinct plane. Never project the upper walls down over the undercut.

  for(let i=-6;i<6;i++){
    const a=i*1.976,b=a+1.976;
    const [x,z]=arc(a,.213),[X,Z]=arc(b,.213);
    project(main,[[x,108.005,z],[X,108.005,Z],[306.11,105.025,1.1+b*.488],[306.11,105.025,1.1+a*.488]],[[582,509],[746,509],[708,589],[624,589]],.93);
  }
  const under=run(0,0,1,0,.59);
  under.box(309.89,103.734,8.8,3.193,1.1,11.32,0x767672,-2);
  under.box(310.07,106.695,8.44,2.837,1.1,11.697,0x6e6e6e,-2);
  const support=run(305.48,-4.53,305.48,6.73,.524);
  for(let n=0;n<92;n++)support.box((n+.5)*support.len/92,103.749,.042,2.93,.039,.063,0x494949);
  support.plate(main,4.46,6.64,102.4,104.827,.119,rect(634,377,690,391),.671);
  for(const k of [-1,1]) {
    under.box(313.51,105.629,1.45,.629,1.1+k*10.392,10.106,0xb9b9b7,-2);
    under.box(312.83,106.423,.245,1.22,1.1+k*10.392,10.106,0xe0dfdc,-2);
    const cx=308.15, cz=1.1+k*11.415;
    const at=(angle,r)=>[cx+Math.cos(angle)*r,cz+k*Math.sin(angle)*r];
    const h=3.35, n=48;
    for(let j=0;j<n;j++){
      const a=Math.PI*(.51+1.51*j/n),b=Math.PI*(.51+1.51*(j+1)/n), t=102.335+h*(j+1)/n;
      const step=run(...at(a,2.62),...at(b,2.62),.75);
      step.box(step.len*.5,t-.188,step.len+.017,.378,k*.853,1.868,0x97958f,-2);
      step.box(step.len*.5,t+.34,step.len+.014,1.358,0,.138,0xd7d5d1,-2);
      step.box(step.len*.5,t+1.035,step.len+.012,.052,0,.16,0xdedad3);
    }
    for(let j=0;j<32;j++){
      const s=run(...at(j*Math.PI/16,.915),...at((j+1)*Math.PI/16,.915),.716);
      s.box(.09,105.02,.193,5.476,0,.13,0xc2c2bf,-2);
      s.box(.18,105.02,.039,5.476,-k*.069,.043,0x8b8a87);
    }
    under.box(311.43,105.481,2.695,.351,cz,1.866,0xb9baba,-2);
    const infill=k<0?run(314.27,-5.881,300.35,-10.811):run(300.35,13.034,314.27,8.144);
    infill.box(infill.len/2,108.05,infill.len,.129,-.058,.349,0x7e8182);
  }
  // Rebuild the deck in the cutout. Carry the colour of the shaded
  // lobby through to the return wall, so the exposed floor has no holes.
  under.box(306.86,102.266,16.14,.143,1.1,31.47,0x898881,-2);
  for (const k of [-1,1]) {
    const gallery=run(314.1,1.1+k*5.64,314.1,1.1+k*15.53,.54);
    gallery.box(4.94,105.182,9.98,5.728,0,.235,0x717470,-2);
    for(let j=0;j<8;j++){
      const m=(j+.5)*1.229;
      gallery.box(m,103.746,1.157,2.657,k*.195,.128,0x364145,1);
      gallery.box(m-.602,103.746,.067,2.732,k*.221,.178,0x959793);
      gallery.box(m,104.412,1.202,.062,k*.25,.094,silver);
    }
    const s=span(k*11-1.08,k*11+1.08);
    s.box(s.len/2,111.39,s.len+.017,6.68,.313,.244,0xbfbfbc,-2);
  }
  // The Science Centre twin lab wings, including their narrow ribbon
  // windows. Use only real, unobstructed glazing from the south gallery.
  const fascia=[[1112,444],[1218,404],[1226,490],[1115,517]];
  const slit=[[1112,423],[1217,375],[1218,400],[1112,443]];
  function wing(x,z,X,Z,base,gain){
    const s=run(x,z,X,Z,gain),count=36,p=s.len/count;
    for(let row=0;row<5;row++){
      const y=114.41-row*3.49;if(y<base)break;
      s.box(s.len/2,y-1.4,s.len,3.45,.044,.2,0xc5c4c1,-2);
      for(let i=0;i<count;i++){
        const a=i*p;
        s.plate(main,a,a+p,y-.622,y+.055,.183,slit,gain);
        s.plate(main,a,a+p,y-3.389,y-.628,.195,fascia,gain);
        s.box(a,y-.304,.125,.826,.161,.235,0x525355);
        s.box(a+p*.462,y-.278,.045,.722,.22,.084,0x4a4b4e);
        s.box(a,y-2.016,.025,2.762,.212,.039,0x9c9c99);
      }
      s.box(s.len/2,y-.637,s.len,.09,.254,.304,0xcfd0cc);
      s.box(s.len/2,y+.063,s.len,.129,.251,.334,0xb9b9b5);
    }
    s.box(s.len/2,115.43,s.len,1.59,.107,.4,0xb8b9b7,-2);
    s.box(s.len/2,116.24,s.len,.152,.15,.518,0xb4b6b2);
  }
  wing(269.28,-16,378.36,-16,102.3,1.18);
  wing(378.34,17.93,269.25,17.93,102.3,.828);
  wing(269.26,35.08,378.36,35.08,96,1.25);
  wing(378.36,-33.02,269.27,-33.02,101,.75);
  for(const [z,dir,xs] of [[-16,1,[270.94,280.08,301.33,331.77,362.2,377.06]],[17.93,-1,[270.86,280.1,301.14,331.93,353.19,362.43,377.32]],[35.08,1,[270.91,279.82,307.33,325.59,353.09,362.3,377.04]],[-33,-1,[271.2,280.13,307.71,325.76,353.25,376.99]]]){
    for(const x of xs){
      const bottom=z>34?97:102.3,cyl=t=>[x+1.556*Math.sin(t),z+dir*1.671*Math.cos(t)];
      for(let a=-9;a<9;a++){
        const r=run(...cyl(a*Math.PI/18),...cyl((a+1)*Math.PI/18));
        r.box(.14,(bottom+116.03)/2,.311,116.03-bottom,.0,.125,0xd5d5d2,-2);
        r.box(.28,(bottom+116.03)/2,.03,116.03-bottom,.063*dir,.042,0x999994);
      }
    }
  }
  finish('University Science Centre · paired gallery wings');
  // 56.9 m from surveyed west to east gable. The long medical elevations
  // differ by almost a metre at the screen, and the south face has a plant
  // enclosure which interrupts the horizontal bands.
  const tower=[run(436.35,-9.39,379.48,-9.39,.737),run(379.48,12.107,436.35,12.107,1.187)];
  for(const [side,s] of tower.entries()){
    const south=side===1,n=18,p=s.len/n,d=south?.47:.939, gain=south?1.28:.89;
    const stone=south?0xf2ece2:0xc6c7c6;
    s.box(s.len/2,128.54,s.len,1.78,d*.44,.29,stone,-2);
    s.box(s.len/2,129.46,s.len,.12,d*.51,.36,muted);
    for(let i=0;i<n;i++){
      const x=(i+.5)*p,screen=south&&i>=4&&i<=8;
      s.box(x,123.03,p+.02,9.16,d-.032,.12,0x4b5052,-2);
      for(let j=0;j<3;j++){
        const y=119.93+j*3.01;
        s.box(x,y,1.31,2.682,d+.04,.086,0x505d67,1);
        s.box(x,y+.66,1.3,.056,d+.122,.098,silver);
        s.box(x,y-1.37,1.46,.111,d+.14,.301,0x93969a);
        s.box(x-.025,y,.055,2.725,d+.099,.077,silver);
      }
      s.box(x-p*.5+.482,123.025,.984,9.114,d+.225,.513,stone,-2);
      s.box(x+p*.5-.482,123.025,.984,9.114,d+.225,.513,stone,-2);
      s.box(x-p*.5+.07,123.02,.074,9.145,d+.51,.183,silver);
      s.box(x+p*.5-.479,118.515,.98,.112,d+.224,.542,0x9c9d9a);
      s.box(x-p*.5+.479,118.515,.98,.112,d+.224,.542,0x9c9d9a);
      if((i&1)===0)s.box(x,128.51,.224,1.63,d*.43+.308,.682,stone,-2);
      if(screen)continue;
      // Four recessed levels below the vertical solar screens. Match
      // each individual fanlight and concrete pier instead of stretching
      // the 2013 elevation across the entire 57 m surface.
      for(let j=0;j<4;j++){
        const y=105.497+j*3.262;
        s.box(x,y+1.68,p+.012,3.35,.104,.179,stone,-2);
        const k=Math.floor(rand()*3)*374;
        s.plate(med,x-p*.5+.053,x+p*.5-.053,y+.077,y+2.857,.21,[[20+k,227-k*.018],[384+k,221-k*.018],[384+k,533-k*.018],[20+k,537-k*.018]],gain);
        s.box(x,y+1.528,p,.081,.28,.195,stone,-2);
        s.box(x,y+.864,.104,1.454,.27,.223,stone,-2);
        s.box(x-p/2,y+1.501,.142,3.076,.303,.337,stone,-2);
        s.box(x,y+.035,p,.136,.287,.295,stone,-2);
        s.box(x,y+2.969,p,.402,.221,.195,stone,-2);
        s.box(x,y+2.757,p,.045,.21,.348,0x717574);
        for(const k of [-1,1]){
          s.box(x+k*p*.25,y+.831,.025,1.241,.244,.045,silver);
          s.box(x+k*p*.25,y+.648,p*.458,.029,.252,.063,silver);
        }
      }
    }
    s.box(s.len/2,105.058,s.len,1.386,.824,1.776,0xbebfbe,-2);
    s.box(s.len/2,105.784,s.len,.275,.887,1.866,0xe2e0dc,-2);
    {
      for(let i=0;i<9;i++){
        const w=2*p,x=(i+.5)*w;
        s.plate(arch,x-w*.5,x+w*.5,101.213,104.455,.187,[[111,705],[408,701],[410,906],[114,948]],.976);
        s.box(x-w*.5+.11,100.908,.29,6.65,.181,.395,0xbdbeb9,-2);
        if(!south&&i===8)continue;
        s.box(x,101.875,w-.891,1.478,1.022,1.513,0xc9c9c1,-2);
        s.box(x,102.948,w-.891,.203,1.576,.575,0xc4c6c4,-2);
        s.box(x,103.064,w-.822,.073,1.567,.644,silver);
        for(let j=0;j<5;j++)s.box(x+(j-2)*(w-.999)/4,102.718,.118,.501,1.722,.243,muted);
      }
      if(!south)s.plate(med,s.len-10.19,s.len-2.76,104.435,105.627,1.745,[[270,675],[825,668],[825,784],[270,787]],1.12);
    }
  }
  finish('Choh-Ming Li Basic Medical Sciences · brise-soleil and arched arcade');
  for(const {mesh,P,U,I} of plates.values()){
    const g=mesh.geometry;
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('sampleQ',new T.Float32BufferAttribute(U,3));
    g.setIndex(I);g.computeBoundingSphere();
  }
}
