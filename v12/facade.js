import { detail9, stoneMaps } from './skin9.js';
import * as T from 'three';

// Wall datums fitted to vertical survey faces. Each row gives x/z, horizontal
// outward unit normal, elevation and centre of a 14 sample/metre rectification.
// The original photos remain visible behind the new relief and sun screens.
const axes = {
  uc0: [-52.1697, -187.2276, 0.0019, 1.0, 151.4931, 804, 139],
  uc2: [-38.1242, -104.3495, 0.0011, 1.0, 149.83895, 489, 117],
  cc1: [392.9268, 340.7862, 0.4331, 0.9013, 22.4073, 369, 73],
  sh3: [514.6062, 135.4198, 0.9008, 0.4343, 69.1602, 362, 319],
  sh6: [551.8501, 108.3871, 0.1611, 0.9869, 76.4911, 418, 426],
  mc0: [566.5243, 45.5688, 0.989, -0.1478, 74.4417, 462, 385],
  ws6: [-78.1733, -291.4694, -0.008, 1.0, 108.5562, 357, 463],
  ws7: [-7.5955, -295.7787, -0.9999, 0.0133, 124.5317, 565, 299],
  wys0: [-205.0538, -294.2403, 0.9756, 0.2197, 120.48585, 401, 347],
  wys1: [-217.9552, -292.0727, -0.9756, -0.2198, 120.9341, 326, 342],
  shaw2: [-375.7094, -435.0448, 0.8489, 0.5285, 77.4247, 129, 292],
  shaw8: [-393.9674, -441.7458, 0.5452, -0.8383, 75.7586, 93, 269],
  shaw11: [-384.0271, -444.2551, -0.8382, -0.5453, 75.70905, 93, 268],
};
const scale = 14;

// Keep the colours of the overcast and sunlit elevations distinct. Reflectance
// varies across the laminated glazing as the camera passes the reveal.
export const material = () =>
  new T.ShaderMaterial({
    toneMapped: false,
    uniforms: { ...stoneMaps },
    vertexShader: `
    attribute vec2 finish;
    varying vec2 type;
    varying vec3 loc,eye,N,albedo,wp;
    void main(){
      vec4 pt=modelMatrix*instanceMatrix*vec4(position,1.);
      loc=position; wp=pt.xyz;
      N=normalize(mat3(modelMatrix*instanceMatrix)*normal);
      type=finish;eye=cameraPosition-pt.xyz;
      albedo=instanceColor;
      gl_Position=projectionMatrix*viewMatrix*pt;
    }`,
    fragmentShader:
      detail9 +
      `
    varying vec2 type;
    varying vec3 loc,eye,N,albedo,wp;
    float noise2(vec2 v) {
      vec3 a=fract(vec3(v.xyx)*vec3(.1031,.11369,.13787));
      a+=dot(a,a.yzx+19.19);
      return fract((a.x+a.y)*a.z);
    }
    void main(){
      float id=type.y;
      vec3 v=normalize(eye), n=normalize(N);
      float sun=dot(n,normalize(vec3(.69,.71,.32)));
      vec3 c=albedo;
      float s=max(sun,0.);
      float edge=abs(loc.x)+abs(loc.y);
      float small=1.-smoothstep(45.,140.,length(eye));
      if (type.x>.5){
        vec3 r=reflect(-v,n);
        float fres=pow(1.-max(dot(v,n),0.),3.);
        float y=loc.y+.5,x=loc.x+.5;
        float line=.026*sin(25.*r.x+id)+.034*cos(r.z*54.+id*.2);
        float sky=smoothstep(.03,.32,r.y+line);
        vec3 green=mix(vec3(.028,.051,.047),vec3(.054,.09,.081),.5+.5*cos(50.*r.x+6.*r.z));
        vec3 scene=mix(green,vec3(.35,.47,.58),sky);
        float beam=step(.99,fract(wp.y*.326+.037));
        float curtain=.86+.15*id+.084*cos(231.*x+11.*id);
        float scatter=cos(r.x*11.+r.z*4.)*.042;
        scene+=vec3(.44,.49,.555)*smoothstep(-.23,.31,r.y+scatter)*.23;
        c=mix(c*curtain,scene,.28+fres*.43);
        c*=.86+.14*step(.5,id)+.09*beam;
        // Alternating blind heights, recessed head and side shadows.
        float blind=smoothstep(.98,.995,y+.68*max(0.,id-.51));
        c=mix(c,vec3(.29,.32,.32)*(.95+.05*cos(x*87.)),blind*.68);
        c*=.75+.25*smoothstep(0.,.13,min(min(x,1.-x),1.-y));
        c*=.82+.18*smoothstep(.0,.25,1.-y);
      }else{
        float grain=noise2(floor((loc.xy+loc.zy*.32)*vec2(240.,150.))+id)-.5;
        float weather=cos(29.*loc.x+id*7.)*cos(11.*loc.y-id*4.);
        float relief=.82+.28*s+.1*n.y;
        c*=relief*(1.+small*(.052*grain+.017*weather));
        if(abs(n.y)>.5&&n.y<0.) c*=.63;
        if(type.x< -2.5){
          // Soil and shrub tones, broken up at leaf and clump scales.
          float tuft=noise2(floor((wp.xz+wp.y*.67)*21.));
          float speck=noise2(floor(wp.xz*4.));
          float shadow=distance(wp.xz,vec2(543.,126.));
          c*=.71+.4*tuft+.18*speck;
          c*=.7+.3*smoothstep(1.,5.,shadow);
        }else if(type.x< -1.5){
          vec2 st=abs(n.y)>.6?wp.xz:vec2(dot(wp.xz,vec2(n.z,-n.x)),wp.y);
          bool brick=albedo.r>albedo.g*1.48;
          st*=brick?vec2(4.5,12.):vec2(.86,1.43);
          if (brick)st.x+=.5*mod(floor(st.y),2.);
          vec2 edges=abs(fract(st)-.5);
          float line=smoothstep(.459,.496,max(edges.x,edges.y))*(1.-smoothstep(.04,.7,max(fwidth(st.x),fwidth(st.y))));
          c*=.956+.095*noise2(floor(st));
          c=mix(c,brick?vec3(.34,.27,.22):c*.61,.54*line);
        }
        if (type.x<-.1) c*=.76+.24*smoothstep(-.5,.1,loc.y);
      }
      if(wp.z>92. && wp.z<160. && wp.x>490. && wp.x<563.){
        float d=min(length(wp.xz-vec2(531.,126.)),length(wp.xz-vec2(554.,131.)));
        float tree=min(d,length(wp.xz-vec2(534.,116.)));
        float shadow=1.-smoothstep(.35,4.,tree+.64*sin(wp.x*4.+wp.z*3.));
        float h=smoothstep(67.,90.,wp.y);
        float halfShade=1.-smoothstep(.5,3.,wp.y-60.6+.7*(wp.z-120.));
        c*=1.-(.39*shadow+.13*halfShade)*(1.-smoothstep(61.,67.,wp.y));
        if(wp.y<61.2)c*=.72+.28*smoothstep(0.,3.4,d)+.05*noise2(floor(wp.xz*2.));
      }
      if(wp.x>538.&&wp.z<85.&&wp.z>35.){
        float shade=smoothstep(58.,78.,wp.y);
        float sw=smoothstep(.16,2.8,wp.x-.52*wp.z-524.);
        c*=.74+.22*shade+.084*sw;
      }
      if(type.x>.5){
        float idx9=wp.x< -280.?3.:wp.x< -150.?7.:wp.x<0.?(wp.z< -240.?6.:11.):wp.z<0.?1.:wp.z>260.?0.:wp.z>86.?5.:4.;
        c=pane9(c,wp,n,idx9,1.13);
      }
      float red9=step(1.48*albedo.g,albedo.r)*step(.12,albedo.r);
      float strength9=type.x>.5||type.x < -2.5?0.:(red9>.5?.71:.90);
      c=relief9(c,wp,n,red9,strength9);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });

export function addFacades(scene) {
  const mat = material(),
    dummy = new T.Object3D(),
    tint = new T.Color();
  let seed = 18539;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const groups = new Map();
  let axis, baseYaw, origin;
  function wall(id) {
    axis = axes[id];
    baseYaw = Math.atan2(axis[2], axis[3]);
    origin = id;
    groups.set(id, []);
  }
  function part(x, y, w, h, z, d, col, kind = 0, angle = 0) {
    // Pixel grid uses a downward y axis. Positive depth projects out of the wall.
    const [cx, cz, nx, nz, cy, u, v] = axis;
    const a = (x - u) / scale,
      b = (v - y) / scale;
    if (origin === 'mc0') z += 0.7766 + 0.0308 * a;
    dummy.position.set(cx + nz * a + nx * z, cy + b, cz - nx * a + nz * z);
    dummy.rotation.y = baseYaw + angle + (origin === 'mc0' ? -0.0308 : 0);
    dummy.scale.set(w / scale, h / scale, d);
    dummy.updateMatrix();
    tint.set(col).multiplyScalar(0.953 + rand() * 0.084);
    groups.get(origin).push([dummy.matrix.clone(), tint.clone(), kind, rand()]);
  }
  const strip = (x1, x2, y, h, d, c) => part((x1 + x2) / 2, y, x2 - x1, h, d * 0.46, d, c);
  const pier = (x, t, b, w, d, c) => part(x, (t + b) / 2, w, b - t, d * 0.46, d, c);
  function glazing(x, y, w, h, c, offset = 0.046, divisions = 2, metal = 0x87929a) {
    part(x, y, w, h, offset, 0.042, c, 1);
    for (let j = 1; j < divisions; j++)
      part(x + w * (j / divisions - 0.5), y, 0.78, h, offset + 0.035, 0.042, metal);
    part(x, y + h * 0.48, w + 0.65, 0.98, offset + 0.04, 0.075, metal);
  }
  const cream = 0xe0ddd3,
    concrete = 0xe6e4dd,
    silver = 0xbdc4c4;
  // S.H. Ho College. Staggered terracotta side fins, deep window boxes
  // and screened air-conditioning grilles of Lee Quo Wei and Ho Tim Halls.
  function ho(id, x, y, n, rows, pitch, step, side) {
    wall(id);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < n; i++) {
        const X = x + pitch * i,
          Y = y + step * j;
        if (id === 'sh6' && j === 12 && (i === 0 || i > 7)) continue;
        const edge = side * (j & 1 ? 1 : -1);
        const glass = X - edge * 1.65;
        const v = rand();
        part(X, Y + 1, 39, 31, 0.03, 0.07, 0xa9a49c, -1);
        glazing(glass, Y, 31, 19, v < 0.22 ? 0x819197 : v < 0.63 ? 0x60747f : 0x596970, 0.1, 3, 0xb5b9b6);
        part(X + edge * 17, Y + 0.6, 2.7, 35, 0.29, 0.61, 0x8b5740);
        part(X + edge * 19, Y, 1.4, 36, 0.31, 0.65, concrete);
        part(X, Y - 12.7, 39, 3, 0.31, 0.65, cream);
        part(X, Y + 14, 39, 3.2, 0.28, 0.59, cream);
        part(X - edge * 6, Y - 10.4, 21, 3.1, 0.3, 0.31, 0x56636a);
        for (let k = 0; k < 7; k++)
          part(X - edge * 6 + (k - 3) * 2.85, Y - 10.4, 0.59, 3, 0.48, 0.07, 0xb6b9b4);
        part(glass, Y + 4, 31, 0.86, 0.35, 0.065, 0xc0bcb2);
        for (let k = 0; k < 8; k++) part(glass + (k - 3.5) * 4.05, Y + 7.6, 0.33, 7.2, 0.35, 0.035, silver);
        part(X - edge * 18, Y - 3, 1.7, 24, 0.23, 0.49, 0xeae6df);
      }
    }
  }
  ho('sh3', 34.8, 73, 12, 9, 41.87, 43.25, 1);
  ho('sh6', 109.6, 77.5, 9, 13, 41.63, 42.72, -1);

  // Morningside's brick tower and pale blue glass behind the pilasters.
  wall('mc0');
  for (let i = 0; i < 5; i++) {
    for (let j = i < 2 ? 1 : 0; j < 11; j++) {
      const X = 31.6 + 41.5 * i,
        Y = 52.3 + j * 43.62;
      glazing(X, Y, 34, 20, rand() < 0.64 ? 0x516476 : 0x6d8292, 0.093, 3, 0x777f85);
      part(X, Y - 6, 34, 0.85, 0.125, 0.06, 0x92999d);
      part(X, Y - 11.8, 35, 1.55, 0.19, 0.41, 0x463e3a);
      part(X, Y + 12.9, 35, 1.8, 0.17, 0.34, 0xa1a3a1);
      part(X, Y + 2, 34, 0.54, 0.282, 0.04, 0x454747);
      for (let k = -3; k <= 3; k++) part(X + 5.25 * k, Y + 7, 0.33, 9.5, 0.28, 0.036, 0x505459);
    }
  }
  for (let i = 0; i < 6; i++) pier(10.4 + i * 41.69, i < 2 ? 73 : 15, 509, 5.1, 0.38, 0x714f43);

  // United College: two measured elevations with openings interrupted
  // by the central service cores. Keep the original shaded window infill.
  function frameRun(x0, x1, t, dy, rows, cols, paired) {
    const step = (x1 - x0) / cols;
    for (let i = 0; i <= cols; i++) {
      let x = x0 + step * i;
      const wide = paired && i % 4 === 0;
      pier(x, t, t + dy * rows, wide ? 3.2 : 1.52, wide ? 0.46 : 0.325, 0xe2ded8);
      if (i === cols) continue;
      for (let j = 0; j < rows; j++) {
        const X = x + step * 0.5,
          Y = t + j * dy;
        part(X, Y + dy * 0.24, step - 1.45, dy * 0.34, 0.034, 0.062, rand() < 0.6 ? 0x555c63 : 0x485461, 1);
        part(X, Y + dy * 0.44, step - 1, 1.3, 0.105, 0.228, 0xb2b4b3);
        part(X, Y + dy * 0.185, step - 1, 0.64, 0.088, 0.067, 0xa8acae);
        part(X + step * 0.27, Y + dy * 0.24, 0.7, dy * 0.34, 0.073, 0.072, silver);
        part(X, Y + dy * 0.7, step - 1, 0.61, 0.245, 0.043, 0x82878a);
        part(X, Y + dy * 0.89, step - 1, 2.2, 0.19, 0.407, 0xdad9d5);
      }
    }
    for (let j = 0; j <= rows; j++) strip(x0, x1, t + j * dy, 3.6, 0.395, 0xe3e2de);
  }
  wall('uc2');
  for (const [a, b, n] of [
    [97, 325, 12],
    [382, 801, 22],
    [883, 957, 4],
  ])
    frameRun(a, b, 54.5, 43.9, 3, n, true);
  wall('uc0');
  frameRun(866, 1379, 50.7, 40.3, 3, 30, true);
  frameRun(1447, 1591, 50.7, 40.3, 3, 8, true);

  // Elisabeth Luce Moore Library, Chung Chi. Horizontal concrete blades
  // sit forward of continuous recessed ribbon windows on the lake side.
  wall('cc1');
  for (const [t, b] of [
    [30, 63],
    [86, 118],
  ]) {
    for (let i = 0; i < 37; i++) {
      const x = 18.3 + i * 19.03;
      if (i > 14 && i < 18) continue;
      part(x + 9.5, (t + b) / 2, 18.95, b - t, 0.023, 0.037, rand() < 0.3 ? 0x827f72 : 0x74756e, 1);
      pier(x, t, b, 1.36, 0.41, 0xb3aa96);
      for (let j = 0; j < 5; j++)
        strip(x, x + 19, t + ((b - t) * j) / 4, 1.29, 0.46, j === 0 ? 0xcac2ab : 0xb3af9f);
      part(x + 8.8, (t + b) / 2, 0.61, b - t, 0.115, 0.125, 0x989588);
    }
  }
  // Shaw College, two shade elevations of the hostel, one day-lit face.
  function shaw(id, x, y, step, storeys, cols, bright) {
    wall(id);
    const tint = bright ? 0xe1deca : 0x969ea4;
    for (let j = 0; j < storeys; j++) {
      const Y = y + 41.12 * j;
      for (let i = 0; i < cols; i++) {
        const X = x + i * step;
        glazing(
          X,
          Y,
          step - 5,
          bright ? 9 : 15,
          bright ? 0x7b8280 : 0x424f5a,
          0.063,
          3,
          bright ? 0xa7a997 : 0x747d84,
        );
        part(X, Y - 6.5, step - 2, 1.25, 0.16, 0.346, tint);
        part(X, Y + 8.9, step - 2, 1.05, 0.137, 0.3, tint);
        pier(X - step * 0.48, Y - 9, Y + 21, 1.74, 0.349, tint);
      }
    }
  }
  shaw('shaw8', 30, 76, 40, 10, 4, false);
  shaw('shaw11', 30, 77, 40, 10, 4, false);
  shaw('shaw2', 75, 37, 41.2, 12, 4, true);

  // Lee Woo Sing College: measured projecting slab edges and alternating
  // louvres. Avoid carrying the grid through the planted lower hillside.
  wall('ws6');
  for (let j = 0; j < 8; j++)
    for (let i = 0; i < 15; i++) {
      if (i >= 9 && j < 5) continue;
      const x = 54 + i * 44.68,
        y = 12 + j * 41.9;
      if (y > 300 && i > 1 && i < 6) continue;
      part(x, y, 34, 2.55, 0.165, 0.346, 0xd4c3ad);
      pier(x - 18, y + 4, y + 37, 2.65, 0.34, 0xdedfdc);
      part(x + 2, y + 31, 28, 1.6, 0.146, 0.33, 0xe4c6a4);
      if (i >= 1 && i <= 4 && j > 0) glazing(x + 1, y + 9.8, 26, 9, 0x555f6b, 0.05, 3, 0x9a9390);
    }
  wall('ws7');
  for (let j = 0; j < 6; j++)
    for (let i = 0; i < 12; i++) {
      if ((i === 6 || i === 7) && j < 5) continue;
      const x = 602 + i * 41.82,
        y = 154 + 41.8 * j;
      part(x, y - 3, 38, 1.45, 0.13, 0.3, 0x979da5);
      part(x, y + 25, 33, 2.2, 0.25, 0.52, 0x888f93);
      part(x - 19, y + 13, 1.95, 39, 0.11, 0.28, 0x9499a4);
      for (const dx of [-10.7, 10.7]) part(x + dx, y + 22.4, 7.8, 5, 0.105, 0.11, 0x404a54, 1);
    }
  // Wu Yee Sun College has a folded, not a flat, screen. Model each angled
  // cheek independently so that the bays occlude one another in a side pass.
  function folds(id, x, y, step, dy, shade) {
    wall(id);
    for (let i = 0; i < 11; i++)
      for (let j = 0; j < 7; j++) {
        const X = x + step * i,
          Y = y + dy * j;
        for (let side of [-1, 1]) {
          const a = side * 0.515,
            co = Math.cos(a);
          const move = (u, v, w, h, d, depth, c, k = 0) =>
            part(
              X + side * step * 0.25 + co * u + Math.sin(a) * d * 14,
              Y + v,
              w,
              h,
              0.464 - (Math.sin(a) * u) / 14 + co * d,
              depth,
              c,
              k,
              a,
            );
          const white = shade ? (side > 0 ? 0x969297 : 0x878894) : side > 0 ? 0xe0e2e3 : 0xb8c2d0;
          move(0, 0, (step * 0.5) / co + 0.3, dy + 0.15, 0, 0.115, white);
          const off = -side * 4.5,
            ww = side > 0 ? 10.3 : 12.1;
          move(off, -1.5, ww + 1.4, 20.6, 0.068, 0.05, 0x515358);
          move(off, -1.5, ww, 19.1, 0.098, 0.038, shade ? 0x29323d : 0x465868, 1);
          move(off, -5.5, ww, 0.74, 0.127, 0.043, shade ? 0x606466 : 0x9ba5ab);
          move(off, 8, ww + 1.75, 1.15, 0.132, 0.109, white);
          move(0, -dy * 0.46, (step * 0.5) / co, 1.1, 0.06, 0.046, shade ? 0x727278 : 0x949da7);
        }
      }
  }
  folds('wys1', 33.1, 143.8, 41.91, 46.12, true);
  folds('wys0', 206.6, 133.6, 41.93, 46.12, false);
  const geo = new T.BoxGeometry(1, 1, 1);
  for (const [key, items] of groups) {
    if (key === 'ws6') continue; // South elevation is fully modeled in west8.js
    const g = geo.clone();
    const batch = new T.InstancedMesh(g, mat, items.length);
    const a = [];
    items.forEach(([matrix, c, tag, u], i) => {
      batch.setMatrixAt(i, matrix);
      batch.setColorAt(i, c);
      a.push(tag, u);
    });
    g.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(a), 2));
    batch.name = 'Survey facade ' + key;
    batch.computeBoundingSphere();
    batch.matrixAutoUpdate = false;
    scene.add(batch);
  }
}
