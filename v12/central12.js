import * as T from 'three';
import { detail9, stoneMaps } from './skin9.js';

// Lands Department HKSAR survey sections in local metres. Keep photographed
// faces visible. These are additive trims, so the flight mesh is unchanged.
export const centralClip12 = '';

export function addCentral12(scene) {
  const boxes = [], panes = [], normals = [];
  function block(x0, x1, y0, y1, z0, z1, color) {
    boxes.push([(x0+x1)*.5, (y0+y1)*.5, (z0+z1)*.5,
      x1-x0, y1-y0, z1-z0, color]);
  }

  // Folded library roof. Keep the survey's different levels, including
  // the slotted west edge and narrow drainage kerbs on the east.
  const cream=0xdfdfdb, zinc=0xbac0c6, lip=0xe4e4df, edge=0x757d87;
  function rim(x0,x1,y,z0,z1,w,depth,c) {
    block(x0,x1,y-depth,y,z0,z0+w,c);
    block(x0,x1,y-depth,y,z1-w,z1,c);
    for (const x of [x0,x1-w]) block(x,x+w,y-depth,y,z0+w,z1-w,c);
  }
  rim(-3.246,3.375,123.365,-9.668,11.613,.185,.107,cream);
  rim(-4.772,3.36,123.046,-9.66,11.608,.077,.082,edge);
  for (const x of [-4.752,3.274]) {
    for (const z of [-9.667,11.482]) block(x,x+.105,118.23,123.037,z,z+.128,zinc);
  }
  block(-4.755,-3.201,123.021,123.053,-9.64,11.565,edge);
  for(let j=0;j<42;j++) {
    const z=-9.596+j*.505;
    block(-4.76,-3.204,123.05,123.098,z,z+.072,lip);
  }
  for(const [l,r] of [[-10.017,-8.898],[-3.112,-1.87],[3.79,5.064],[10.62,11.836]]) {
    const x0=l>0&&l<7?7.773:l===-3.112?7.766:3.38;
    const x1=l>8||l<-8?22:23.296;
    for(const z of [l,r]) {
      block(x0,x1,118.916,119.002,z-.053,z+.053,lip);
      block(x0,x1,118.815,118.915,z-.03,z+.03,0xa7acb5);
    }
  }
  for(const [l,r] of [[-16.43,-15.789],[-9.562,-8.897],[-2.77,-2.111],[4.035,4.727],[10.9,11.567],[17.78,18.4]]) {
    for(const z of [l,r]) block(-17.438,-8.69,118.405,118.49,z-.04,z+.04,lip);
  }
  block(-17.399,23.257,119.181,119.284,20.61,20.76,lip);
  block(23.331,23.527,119.193,119.283,-18.66,20.743,lip);
  // New wing. The upper block extends 50.12 m; only its south facade
  // has the measured 1.9 m overhang at 121.10–121.50 m.
  rim(-40.654,9.586,123.637,-35.582,-28.352,.167,.142,zinc);
  block(-40.61,9.555,123.38,123.488,-35.57,-35.47,edge);
  // Top band and its narrow uprights on the shaded north face. The
  // survey resolves the top and bottom of this strip, not each mullion.
  block(-40.6,9.528,122.484,122.57,-35.595,-35.47,0x55626c);
  block(-40.6,9.528,122.895,122.95,-35.567,-35.488,0x6c7683);
  for (let j=0;j<=42;j++) {
    const x=-40.551+1.191*j;
    block(x-.035,x+.035,122.563,123.45,-35.58,-35.473,0x89929e);
  }
  block(-40.638,9.566,121.416,121.545,-26.568,-26.393,lip);
  block(-40.632,9.551,121.082,121.16,-26.566,-26.45,edge);
  for (const x of [-40.655,9.488]) {
    block(x,x+.101,121.28,121.549,-28.424,-26.553,cream);
    for (const z of [-35.583,-28.487]) block(x,x+.101,118.56,123.49,z,z+.134,zinc);
  }
  // Narrow balustrades at the north edge of the extension. Measured
  // heights change between the west link and the eastern projection.
  block(-50.087,22.35,119.161,119.272,-38.312,-38.1,0x536473);
  block(-49.315,21.265,119.521,119.606,-37.403,-37.189,zinc);
  block(-23.782,8.47,119.467,119.553,-21.884,-21.331,lip);
  block(8.48,21.455,119.614,119.716,-21.885,-21.231,lip);
  block(-17.22,21.42,119.4,119.489,-18.922,-18.808,zinc);
  block(22.657,22.936,119.527,119.62,-35.91,-22.34,zinc);
  for(let j=0;j<=52;j++) {
    const x=-49.294+1.356*j;
    block(x,x+.034,118.551,119.556,-37.38,-37.2,0x647784);
  }

  // Library and Tin Ka Ping rooftop equipment. Bounds are traced from
  // the roof mesh. Grilles are estimated between the visible perimeter
  // rails, leaving the original survey image visible in each opening.
  function plant(x0,x1,y0,y1,z0,z1,sections,large) {
    const w=large ? .079 : .048;
    const dark=large?0x5b6069:0x979ca4;
    rim(x0-w,x1+w,y1+.042,z0-w,z1+w,w*1.85,.098,cream);
    rim(x0-w,x1+w,y0+.114,z0-w,z1+w,w*1.76,.127,dark);
    for(const x of [x0-w,x1-w*.31]){
      for (let j=0;j<=sections;j++) {
        const z=z0+(z1-z0)*j/sections;
        block(x,x+w*1.31,y0+.08,y1-.04,z-w*.82,z+w*.82,zinc);
      }
      if (large) {
        const y=y0+(y1-y0)*.52;
        block(x,x+w*1.34,y-.051,y+.051,z0,z1,0xbabec5);
        for(let j=1;j<19;j++){
          if(j===10)continue;
          const h=y0+(y1-y0)*j/19;
          block(x+.014,x+w*1.14,h-.016,h+.016,z0,z1,dark);
        }
      }
    }
    if(!large)return;
    for(const z of [z0-w,z1-.019]){
      const divisions=Math.max(1,Math.round((x1-x0)/1.03));
      for(let j=1;j<divisions;j++){
        const x=x0+(x1-x0)*j/divisions;
        block(x-.047,x+.047,y0+.026,y1-.033,z,z+w*1.24,zinc);
      }
      block(x0,x1,(y0+y1)*.5-.047,(y0+y1)*.5+.047,z,z+w*1.18,0xc6c8c7);
    }
  }
  plant(6.466,7.755,118.956,121.628,-3.105,.055,3,true);
  plant(6.395,7.762,118.954,121.582,1.642,4.762,3,true);
  plant(3.895,4.683,118.975,119.983,5.074,8.344,3,false);
  plant(3.856,4.786,118.202,120.263,2.133,3.503,2,false);
  plant(4.044,5.012,118.199,120.253,-5.348,-3.465,2,false);
  plant(4.108,4.936,118.206,120.303,-8.121,-6.717,2,false);
  plant(-48.898,-44.775,142.925,145.484,-15.512,-11.522,4,true);
  plant(-43.396,-41.344,142.925,145.454,-15.461,-11.523,4,true);
  plant(-39.706,-35.534,142.925,145.464,-15.402,-11.518,4,true);
  plant(-34.514,-32.306,142.925,143.744,-15.961,-13.84,2,false);
  plant(-31.456,-29.256,142.925,143.714,-15.959,-13.799,2,false);
  plant(-32.553,-31.619,142.925,143.981,6.002,8.301,2,false);
  plant(-32.553,-31.846,142.925,145.387,4.432,5.942,1,false);
  plant(-32.547,-31.457,142.925,143.932,-4.129,-1.69,2,false);
  rim(-51.473,-28.147,143.062,-17.511,19.57,.244,.195,0xe4e3dc);
  rim(-47.324,-32.477,145.788,-9.448,11.411,.216,.129,cream);
  block(-47.39,-32.339,145.66,145.789,-10.131,-9.969,zinc);
  for(const z of [-.64,5.28,11.2])block(-32.307,-32.266,142.96,145.714,z,z+.031,0xa6a7a5);

  // Tin Ka Ping. Bounds measured in the rectified Citobun photograph
  // projected by tower10.js (CC BY-SA 3.0, see CREDITS.md). Preserve its
  // window asymmetry, blinds and dark panes. The first and second rows
  // have different openings; lower repeated bays follow the same source
  // selection as the photograph. The two unseen sides are estimates.
  const longSlots=[[168,182],[206,226],[257,272],[298,313],[344,359],[383,397],
    [434,447],[469,489],[561,581],[610,625],[701,717],[736,757],[787,801],
    [822,845],[872,890],[911,930],[959,977],[996,1016]];
  const shortSlots=[[352,375],[390,408],[439,460],[480,499],[570,588],[618,641],
    [710,732],[752,771],[803,824],[842,860]];
  const longBands=[
    [[162,325,7],[342,369,1],[480,656,9],[818,863,2],[881,1041,7]],
    [[162,325,7],[342,369,1],[512,619,5],[818,863,2],[881,1041,7]],
    [[160,311,7],[330,355,1],[493,599,5],[811,849,2],[869,1041,8]]
  ];
  const shortBands=[
    [[330,393,3],[538,698,9],[792,866,3]],
    [[330,393,3],[573,662,5],[792,867,3]],
    [[330,393,3],[570,658,5],[790,865,3]]
  ];
  // Source registration is in 4 cm sample units, centred on each face.
  const u=p=>(p-600)*.04;
  for(const [nx,nz] of [[1,0],[-1,0],[0,1],[0,-1]]) {
    const long=nx!==0,D=long?11.455:18.3;
    const xyz=(a,y,v)=>[-39.81+nz*a+nx*(D+v),y,1.03-nx*a+nz*(D+v)];
    function trim(l,r,b,t,v,d,c){
      const [x,y,z]=xyz((l+r)*.5,(b+t)*.5,v+d*.5);
      boxes.push([x,y,z,long?d:r-l,t-b,long?r-l:d,c]);
    }
    function windowRun(a,b,floor,head,depth,n,upper){
      const l=u(a),r=u(b),h=head-floor;
      const at=(s,y)=>xyz(s,y,depth+.021);
      const corners=[at(l,floor),at(r,floor),at(r,head),at(l,head)];
      for(const i of [0,1,2,2,3,0]){panes.push(...corners[i]);normals.push(nx,0,nz)}
      const tint=upper?0xe7e7e1:0xcbd1d3;
      trim(l-.052,r+.052,floor-.087,floor-.029,depth-.014,.105,0x7d858e);
      trim(l-.061,r+.061,floor-.034,floor+.039,depth-.018,.162,tint);
      trim(l-.045,r+.045,head-.078,head+.047,depth-.017,.127,0x485566);
      trim(l-.054,r+.054,head+.016,head+.071,depth+.003,.143,tint);
      for (const s of [l,r]) {
        trim(s-.041,s+.041,floor+.025,head-.019,depth-.014,.139,tint);
        const inner=s===l?s+.061:s-.061;
        trim(inner-.021,inner+.021,floor+.031,head-.043,depth+.023,.055,0x384451);
      }
      for(let i=1;i<n;i++){
        const x=l+(r-l)*i/n;
        trim(x-.041,x+.04,floor+.038,head-.056,depth+.008,.064,0x455464);
        trim(x-.027,x+.028,floor+.038,head-.041,depth+.056,.038,0xd6d8d6);
      }
      if(upper){
        for(const k of [1/3,2/3]){
          trim(l,r,floor+h*k-.04,floor+h*k+.035,depth+.012,.069,0x455461);
          trim(l,r,floor+h*k-.008,floor+h*k+.035,depth+.079,.014,0xcdd6d6);
        }
      }
    }
    for(const [l,r] of (long?longSlots:shortSlots)){
      windowRun(l,r,136.775,140.507,.17,r-l>=20?2:1,true);
    }
    const yrows=long?[[394,428],[501,536],[621,656],[741,776],[861,896]]
                    :[[396,431],[506,541],[617,652],[728,763],[848,883]];
    const bands=long?longBands:shortBands;
    for(let j=0;j<5;j++){
      const group=long?Math.min(2,j):j===4?2:Math.min(j,1);
      for (const [l,r,count] of bands[group]) {
        const shift=long?(l>400&&l<720?-(j===0?.48:.46):0):
                         (l>400&&l<720?-.28:l>700?(j===4?.32:.15):0);
        const [top,bottom]=yrows[j];
        windowRun(l,r,146-bottom*.04-shift,146-top*.04-shift,.026,count,false);
      }
    }
    for(const sign of [-1,1]){
      const e=sign*((long?18.3:11.455)+.072);
      trim(e-.101,e+.101,134.868,142.943,.096,.172,0xe3e4de);
    }
    // Close the torn sliver where the photograph ends at the return.
    if (long) trim(17.625,18.368,134.938,142.912,.146,.082,0xe1e1db);
    else trim(-11.518,-10.94,134.938,142.912,.146,.082,0xe1e1db);
    const w=long?18.272:11.435;
    trim(-w,w,134.728,134.854,-.024,.253,0x535d69);
    trim(-w,w,134.842,134.939,.157,.138,cream);
    trim(-w,w,133.09,133.218,-.013,.165,zinc);
  }

  // One draw call for opaque detail. Face-dependent vertex values keep
  // undersides in shade even outside the high-resolution sunlight tiles.
  const geometry=new T.BoxGeometry();
  const normal=geometry.attributes.normal;
  const faceColors=[];
  for(let i=0;i<normal.count;i++){
    const x=normal.getX(i),y=normal.getY(i),z=normal.getZ(i);
    const k = y>0 ? 1.12 : y<0 ? .41 : z>0 ? .96 : x>0 ? .81 : z<0 ? .57 : .78;
    faceColors.push(k,k,k);
  }
  geometry.setAttribute('color',new T.Float32BufferAttribute(faceColors,3));
  const frames=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false
  }),boxes.length);
  const matrix=new T.Matrix4(),color=new T.Color();
  boxes.forEach(([x,y,z,w,h,d,c],i)=>{
    frames.setMatrixAt(i,matrix.makeScale(w,h,d).setPosition(x,y,z));
    frames.setColorAt(i,color.setHex(c));
  });
  frames.name='大學圖書館與田家炳樓 · 筒體、屋脊與窗框';
  scene.add(frames);

  const windows=new T.BufferGeometry();
  windows.setAttribute('position',new T.Float32BufferAttribute(panes,3));
  windows.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
  const glass=new T.Mesh(windows,new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{...stoneMaps},
    vertexShader:`
      varying vec3 vPoint, vFace;
      void main(){
        vPoint=position;vFace=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:detail9+`
      varying vec3 vPoint,vFace;
      void main(){
        vec3 view=normalize(cameraPosition-vPoint);
        float graze=1.-clamp(dot(view,vFace),0.,1.);
        vec3 reflection=pane9(vec3(.056,.095,.128),vPoint,vFace,9.,1.22);
        gl_FragColor=vec4(reflection,.29+.42*graze*graze);
        #include <colorspace_fragment>
      }`
  }));
  glass.name='田家炳樓 · 玻璃反射';
  scene.add(glass);
}
