import { detail9, stoneMaps } from './skin9.js';
import * as T from 'three';

// Local coordinates are east / elevation / south. Both positions and wall
// planes were fitted to the point samples in the LandsD three-dimensional map.
const theatreMask = `
if(p.x < -303. && p.x > -370. && p.z< -293. && p.z> -341. && p.y>80.26 && p.y<104.) {
 vec2 d=p.xz+vec2(338.36,326.54);
 vec2 e9=vec2(dot(d,vec2(-.97435,.225)),dot(d,vec2(-.225,-.97435)));
 vec2 l=p.xz+vec2(340.296,330.925);
 vec2 w9=vec2(dot(l,vec2(-.98136,-.1922)),dot(l,vec2(.1922,-.98136)));
 if(e9.x > -12.32 && e9.x < -8.86 && e9.y > -23.41 && e9.y < .18 && p.y<95.09)discard;
 if(e9.x > 9.21 && e9.x < 10.43 && e9.y > -23.32 && e9.y < -.12 && p.y<95.01)discard;
 if(w9.x > 3.34 && w9.x < 19.32 && w9.y > -21.23 && w9.y < -4.12 && p.y<88.49)discard;
 if(w9.x > 15.4 && w9.x < 19.33 && w9.y > -5.04 && w9.y < .07 && p.y<88.65)discard;
 if(w9.x>16.82 && w9.x<23.17 && w9.y> -20.93 && w9.y< -5.427 && p.y<89.19)discard;
 if(e9.x> -18.19 && e9.x< -10.02 && e9.y> -21.57 && e9.y<1.85 && p.y<94.65)discard;
}

if(p.x < -308. && p.x > -374. && p.z< -312. && p.z> -354. && p.y>80.34 && p.y<103.) {
 vec2 d=p.xz+vec2(338.36,326.54);
 vec2 uv=vec2(dot(d,vec2(-.97237,.23344)),dot(d,vec2(-.23344,-.97237)));
 vec2 lobby=uv-vec2(.86,4.71);
 float along=dot(lobby,vec2(.9087,.4175));
 float outwards=dot(lobby,vec2(-.4175,.9087));
 if(along>2.8 && along<18.89 && outwards>0.12 && outwards<6.31 && p.y<84.3) discard;

 if(uv.x> -10.92 && uv.x< -.15 && uv.y>4.4 && uv.y<10.46 && p.y<84.2) discard;
 if(uv.y>3.64 && uv.y<17. && uv.x>7.42 && uv.x<17.1 && p.y<92. && p.y>80.92 && outwards>0.) discard;
 if(uv.x> -10.45 && uv.x<10.5 && uv.y>-.59 && uv.y<3.2 && p.y<95.93) discard;
 if(uv.x> -1.5 && uv.x<13.55 && uv.y>0.02 && outwards> -4.7 && along<11.79 && outwards<4.5 && p.y<92.) discard;
 if(uv.y>4.84 && uv.y<13.51 && uv.x>8.42 && uv.x<20.5 && outwards>-.33 && p.y>80.85 && p.y<93.) discard;
 if(uv.y>4.9 && uv.y<10.6 && uv.x> -10.6 && uv.x<2. && p.y>80.82 && p.y<93.) discard;
}`;
export const northClip8 =
  `
if(p.x> -18.21 && p.x<4.94 && p.z> -172.35 && p.z< -142.57 && p.y>140.73 && p.y<146.91)discard;
if(p.x> -64.92 && p.x< -26.1 && p.z> -169.8 && p.z< -144.2 && p.y>=142.54 && p.y<143.72) discard;
if(p.x > -12.08 && p.x< -1.78 && p.z > -162.7 && p.z < -146.86 && p.y>154.73 && p.y<160.21) discard;
if(p.x > -26.12 && p.x < -2.30 && p.z > -171.40 && p.z < -135.65 &&
    p.y>142.71 && p.y<154.76) discard;
` + theatreMask;
export const northTree8 =
  'if(origin.x > -365. && origin.x < -332. && origin.z> -345. && origin.z < -327. && origin.y<93.5)skip=true; if(origin.x > -47.4 && origin.x < -17.6 && origin.z > -170.1 && origin.z < -144.5 && origin.y<146.2)skip=true;' +
  theatreMask.replaceAll(/\bp\b/g, 'origin').replaceAll('discard;', 'skip=true;');

function finish() {
  const m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, stoneMaps);
    sh.vertexShader =
      'attribute float skinN; varying float kindN; varying vec3 worldN;\n' +
      sh.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nkindN=skinN; worldN=position;',
      );
    sh.fragmentShader =
      detail9 +
      `
varying vec3 worldN; varying float kindN;
float cellN(vec2 a){
vec3 u=fract(a.xyy*vec3(.1061,.1136,.0973)); u+=dot(u,u.yxz+32.03);
return fract((u.x+u.y)*u.z);
}
` +
      sh.fragmentShader.replace(
        '#include <color_fragment>',
        `
#include <color_fragment>
vec3 eyeN=worldN-cameraPosition;
vec3 nN=normalize(cross(dFdx(eyeN),dFdy(eyeN)));
vec2 planeN=vec2(dot(worldN.xz,vec2(nN.z,-nN.x)),worldN.y);
if(abs(nN.y)>.72)planeN=worldN.xz;
vec3 tintN=diffuseColor.rgb;
float tileN=kindN;
float distN=length(eyeN);
float sunN=clamp(dot(nN,normalize(vec3(.825,1.,.54))),0.,1.);
float randN=cellN(floor(planeN*88.));
float grainN=cellN(floor(planeN*vec2(16.,4.)));
float skyN=smoothstep(0.,.8,nN.y);
if(tileN<1.5){
   float light=.79+.421*sunN+.072*skyN;
   tintN*=mix(vec3(.879,.935,1.063),vec3(1.044,1.013,.935),sunN)*light;
   tintN*=1.+.084*(randN-.5)+.043*(grainN-.5)+.031*sin(planeN.x*.8+planeN.y*.6);
   tintN*=1.-.055*cellN(floor(planeN*vec2(5.,.47)));
   if(tileN>.5){
     vec2 u=planeN*12.5,aa=fwidth(u);
     vec2 edge=abs(fract(u)-.5);
     vec2 g=smoothstep(vec2(.435)-aa*.44,vec2(.49)+aa*.44,edge);
     tintN*=1.-.175*max(g.x,g.y)*(1.-smoothstep(.24,1.75,max(aa.x,aa.y)))+.069*(cellN(floor(u))-.5);
   }
   if(nN.y<-.46)tintN*=.69;
}else if(tileN<2.5){
  vec3 r=reflect(normalize(eyeN),nN);
  float blur=.013*sin(planeN.x*3.31)+.023*sin(planeN.x*.84);
  float line=.125+.095*cos(12.*r.x+3.*r.z)+.058*sin(17.*r.z+13.*r.x)+blur;
  float tree=smoothstep(line-.05,line+.024,r.y);
  vec3 foliage=mix(vec3(.043,.064,.057),vec3(.117,.131,.096),.5+.5*sin(27.*r.x+19.*r.z));
  vec3 sky=vec3(.39,.50,.63)+.097*r.y;
  vec3 mirror=mix(foliage,sky,tree);
  float fres=pow(1.-abs(dot(nN,normalize(eyeN))),3.);
  tintN=mix(tintN,mirror,.197+.49*fres);
  tintN*=.928+.095*grainN;
}else if(tileN<3.5){
  vec2 u=planeN*vec2(1.88,1.88);
  vec2 g=smoothstep(vec2(.466),vec2(.497),abs(fract(u)-.5));
  float stone=cellN(floor(u));
  tintN*=.869+.26*stone-.206*max(g.x,g.y)+.063*(randN-.5);
  if(worldN.x> -50.){ tintN*=.71;
    tintN*=.36+.64*smoothstep(-26.3,-24.5,worldN.x);
    tintN*=.43+.57*(1.-smoothstep(-23.72,-18.65,worldN.x));
    float ff=abs(worldN.x+24.7);
    for(int k=0;k<6;k++){
      float pp=abs(worldN.z+153.43+float(k/2-1)*12.15+float(k%2)*2.92-1.46);
      tintN*=.66+.34*smoothstep(.23,1.02,max(ff,pp));
    }
  }else{
    vec2 b=worldN.xz+vec2(345.92,332.03);
    vec2 s=vec2(dot(b,vec2(-.981,-.193)),dot(b,vec2(.193,-.981)));
    tintN*=.48+.52*smoothstep(-1.8,3.2,s.y);
    tintN*=.57+.43*smoothstep(.51,2.8,length(s-vec2(5.3,1.1)));
  }
}else{
  tintN*=.78+.36*sunN+.13*(randN-.5);
}
if(worldN.x< -285.){
 vec2 a=worldN.xz+vec2(340.296,330.925);
 vec2 uv=vec2(dot(a,vec2(-.98136,-.1922)),dot(a,vec2(.1922,-.98136)));
 vec2 h=worldN.xz+vec2(338.36,326.54);
 vec2 xy=vec2(dot(h,vec2(-.97435,.225)),dot(h,vec2(-.225,-.97435)));
 if(tileN<1.5){
  float low=1.-smoothstep(80.,88.,worldN.y);
  tintN*=1.-.195*low;
  float inside=smoothstep(-.32,-.21,uv.x)*(1.-smoothstep(8.14,8.4,uv.x))*(1.-smoothstep(-1.24,.0,uv.y));
  tintN*=1.-.495*inside*(1.-smoothstep(86.,88.52,worldN.y));
  float contact=1.-smoothstep(.16,1.1,worldN.y-80.45);
  tintN*=1.-.44*contact;
  float corner=(1.-smoothstep(0.,1.78,abs(uv.x-2.74)))*(1.-smoothstep(86.,88.,worldN.y));
  tintN*=1.-.37*corner*(1.-smoothstep(-4.05,-1.32,uv.y));
  if(tileN>.5&&xy.y<.22){
    float palmShadow=length((vec2(xy.x,worldN.y)-vec2(-4.31,86.94))*vec2(.72,.73));
    float palm2=length((vec2(xy.x,worldN.y)-vec2(-.72,89.78))*vec2(.79,.87));
    float cshade=1.-smoothstep(.55,2.49,min(palmShadow,palm2)+.38*grainN);
    tintN*=1.-.18*cshade;
  }
  vec2 palmCoord=(worldN.y-80.)*vec2(.24,.32)+uv*.67;
  float canopy=1.-smoothstep(.74,3.66,length((vec2(uv.x-11.93,worldN.y-86.18))*vec2(1.,.63)));
  float twigs=smoothstep(.14,.34,cellN(floor(palmCoord*13.)));
  tintN*=1.-.31*canopy*(.5+.5*twigs);
  tintN*=.956+.057*cellN(floor(planeN*vec2(3.5,.39)))+.03*cos(planeN.x*3.+planeN.y*.4);
 }
 if(tileN>2.5&&tileN<3.5){
    float dark=1.-smoothstep(.48,2.22,abs(xy.y-1.8));
    float edge=1.-smoothstep(.13,.94,abs(uv.y-.06));
    float stamp=min(length(uv-vec2(.17,0.)),length(uv-vec2(8.18,.0)));
    float shrub=1.-smoothstep(1.3,2.5,length((uv-vec2(14.,2.09))*vec2(.3,1.)));
    tintN*=1.-dark*.286-edge*.15;
    tintN*=1.-.45*(1.-smoothstep(.1,1.4,stamp))-.29*shrub;
    tintN*=.84+.11*smoothstep(.8,4.3,uv.y)+.11*smoothstep(1.,5.6,xy.y);
    tintN*=1.-.44*(1.-smoothstep(.74,2.02,abs(xy.y-3.1)))*smoothstep(-6.7,-5.3,xy.x)*(1.-smoothstep(-.17,.81,xy.x));
 }
}else{
  if(tileN<1.5){
    float level=1.-smoothstep(143.1,146.24,worldN.y);
    tintN*=1.-.41*level*smoothstep(-25.11,-19.65,worldN.x);
    float wake=fract((worldN.y-146.17)/3.89);
    tintN*=.98+.057*cos(planeN.x*.32);
    tintN*=1.-.113*(1.-smoothstep(.0,.059,wake))*smoothstep(146.16,146.19,worldN.y);
    tintN*=1.-.39*(1.-smoothstep(142.68,143.28,worldN.y));
    tintN*=1.-.29*smoothstep(145.56,146.1,worldN.y)*(1.-smoothstep(146.1,146.19,worldN.y));
  }
}
if(abs(tileN-2.)<.4)tintN=pane9(tintN,worldN,nN,worldN.x< -285.?3.:2.,1.);
diffuseColor.rgb=relief9(tintN,worldN,nN,tileN>.5&&tileN<1.5?3.:0.,tileN<.5?1.:tileN<1.5?.37:tileN>2.5&&tileN<3.5?.68:0.);
`,
      );
  };
  return m;
}

function structures(scene, name, material) {
  const vertices = [],
    colors = [],
    types = [],
    faces = [];
  const root = new T.Group();
  root.name = name;
  scene.add(root);
  const c = new T.Color();
  let seed = 121268;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function quad(a, b, d, e, col, shade = 1, style = 0) {
    let i = types.length;
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3);
    vertices.push(...a, ...b, ...d, ...e);
    c.setHex(col).multiplyScalar(shade * (0.984 + 0.028 * random()));
    for (let j = 0; j < 4; j++) {
      colors.push(c.r, c.g, c.b);
      types.push(style);
    }
  }
  function basis(x, z, yaw) {
    const co = Math.cos(yaw),
      si = Math.sin(yaw);
    const at = (u, y, v) => [x + co * u + si * v, y, z - si * u + co * v];
    function box(l, b, r, t, v, w, col, shade = 1, style = 0) {
      const a = at(l, b, v),
        p = at(r, b, v),
        q = at(r, t, v),
        s = at(l, t, v),
        d = at(l, b, w),
        e = at(r, b, w),
        f = at(r, t, w),
        g = at(l, t, w);
      quad(d, e, f, g, col, shade, style);
      quad(p, a, s, q, col, shade, style);
      quad(a, d, g, s, col, shade * 0.93, style);
      quad(e, p, q, f, col, shade * 0.81, style);
      quad(s, g, f, q, col, shade, style);
      quad(a, p, e, d, col, shade * 0.71, style);
    }
    function face(l, b, r, t, w, color, shade = 1, style = 0) {
      quad(at(l, b, w), at(r, b, w), at(r, t, w), at(l, t, w), color, shade, style);
    }
    function letters(
      text,
      l,
      b,
      r,
      t,
      w,
      color = '#302f2a',
      weight = '600',
      font = '"Songti TC","STSong",serif',
      slope = 0,
    ) {
      const map = document.createElement('canvas');
      map.height = 176;
      map.width = Math.min(3072, Math.round((176 * (r - l)) / (t - b)));
      const ctx = map.getContext('2d');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = color;
      const spaced = Array.from(text);
      let step = map.width / spaced.length;
      ctx.font = weight + ' 140px ' + font;
      for (let i = 0; i < spaced.length; i++) ctx.fillText(spaced[i], step * (i + 0.5), 91, step * 0.98);
      const tex = new T.CanvasTexture(map);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      const obj = new T.Mesh(
        new T.PlaneGeometry(r - l, (t - b) * Math.sqrt(1 + slope * slope)),
        new T.MeshBasicMaterial({ map: tex, alphaTest: 0.22, alphaToCoverage: true }),
      );
      obj.position.set(...at((l + r) / 2, (b + t) / 2, w));
      obj.rotation.set(Math.atan(slope), yaw, 0, 'YXZ');
      root.add(obj);
    }
    function panes(l, b, r, t, w, count, body, shade = 0.72, cross = true) {
      let width = (r - l) / count;
      for (let j = 0; j < count; j++) {
        const u = l + j * width;
        face(u, b, u + width, t, w, body, shade * (0.72 + 0.56 * random()), 2);
        if (random() < 0.44)
          face(
            u,
            b + (t - b) * (0.38 + 0.53 * random()),
            u + width,
            t,
            w + 0.006,
            0x858b89,
            shade * 0.74,
            2,
          );
        box(u - 0.027, b, u + 0.027, t, w - 0.022, w + 0.049, 0x333e43, 0.88);
      }
      box(r - 0.029, b, r + 0.029, t, w - 0.022, w + 0.049, 0x373b41);
      box(l, t - 0.079, r, t, w - 0.022, w + 0.051, 0x292c32, 0.78);
      box(l, b, r, b + 0.072, w - 0.022, w + 0.056, 0x384345);
      if (cross) box(l, t - 0.826, r, t - 0.773, w - 0.022, w + 0.047, 0x455054, 0.78);
    }
    return { at, box, face, letters, panes };
  }
  function rod(a, b, ra, rb, color, shade = 1, n = 7) {
    const u = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const v = new T.Vector3()
      .crossVectors(u, Math.abs(u.y) > 0.93 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
      .normalize();
    const w = new T.Vector3().crossVectors(u, v);
    const ring = (p, r, i) =>
      new T.Vector3(...p)
        .addScaledVector(v, Math.cos((i * 6.283185) / n) * r)
        .addScaledVector(w, Math.sin((i * 6.283185) / n) * r)
        .toArray();
    for (let i = 0; i < n; i++)
      quad(ring(a, ra, i), ring(a, ra, i + 1), ring(b, rb, i + 1), ring(b, rb, i), color, shade);
  }
  function seal() {
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    shape.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    shape.setAttribute('skinN', new T.Float32BufferAttribute(types, 1));
    shape.setIndex(faces);
    const mesh = new T.Mesh(shape, material);
    mesh.name = name;
    root.add(mesh);
  }
  return { basis, quad, random, rod, seal };
}

// Wu Chung Library. The measured horizontals sit at 146.27 and 154.79 m.
// The 1970s construction photographs show a splayed section on all sides
// and continuous clerestories. The five characters read right to left.
function library(scene, mat) {
  const { basis, quad, random, rod, seal } = structures(scene, '聯合書院 · 胡忠圖書館', mat);
  const angle = -Math.PI / 2 - 0.0132;
  const west = basis(-14.11, -153.42, angle);
  const { at, box } = west;
  const co = (u, v, turn) => {
    const [x, , z] = at(u, 0, v);
    return basis(x, z, angle + turn);
  };
  const walls = [
    co(0, 10.76, 0),
    co(17.22, 0, Math.PI / 2),
    co(0, -10.76, Math.PI),
    co(-17.22, 0, -Math.PI / 2),
  ];
  const white = 0xf2f1eb,
    under = 0xc6c6bd;
  const w = 17.22,
    d = 10.76;
  function profile(y, r, h, s, col, gain) {
    const corners = (b, a) =>
      [
        [-w - a, d + a],
        [w + a, d + a],
        [w + a, -d - a],
        [-w - a, -d - a],
      ].map(([x, z]) => at(x, b, z));
    const below = corners(y, r),
      above = corners(h, s);
    for (let i = 0; i < 4; i++) {
      let j = (i + 1) % 4;
      quad(below[i], below[j], above[j], above[i], col, gain * (i === 0 ? 0.95 : i === 3 ? 0.82 : 1.02), 1);
    }
  }
  for (let i = 0; i < 3; i++) {
    const y = 146.17 + i * 3.89;
    profile(y, -0.024, y + 0.963, 0.839, white, 0.88);
    profile(y + 0.963, 0.839, y + 1.026, 0.839, 0xc8c9c4, 0.89);
    profile(y + 1.026, 0.839, y + 1.14, 0.817, 0xefede5, 1.03);
    profile(y + 1.14, 0.817, y + 2.018, -0.014, white, 1);
    if (i < 2) {
      profile(y + 2.018, -0.014, y + 2.02, -0.22, 0xc9c6c1, 0.75);
    } else {
      profile(y + 2.018, -0.014, y + 2.018, -0.286, white, 1);
      profile(y + 2.018, -0.286, 154.72, -0.286, 0x9b998e, 0.8);
    }
  }
  box(-17.16, 146.16, 17.16, 146.36, -10.71, 10.71, 0xa3a3a1, 0.78);
  box(-17.13, 154.56, 17.13, 154.79, -10.58, 10.58, 0x9b9e9e);
  for (let j = 0; j < 4; j++) {
    const side = walls[j],
      hw = j % 2 ? 10.76 : 17.22,
      sg = j === 0 ? 0.87 : j === 3 ? 0.71 : 1;
    for (let i = 0; i < 2; i++) {
      const b = 148.14 + 3.89 * i;
      side.panes(
        -hw + 0.136,
        b,
        hw - 0.136,
        b + 1.95,
        -0.134,
        j % 2 ? 20 : 34,
        j < 2 ? 0x618187 : 0x67818a,
        0.82 * sg,
      );
      side.box(-hw + 0.05, b + 0.947, hw - 0.05, b + 1.055, -0.18, -0.061, 0x333e40, 0.97);
      const patch = (l, r) => {
        side.box(l, b - 0.04, r, b + 1.05, -0.183, 0.012, white, sg, 1);
        side.box(l, b + 1.014, r, b + 1.055, 0.012, 0.051, 0xe9e8e0, sg);
      };
      if (j === 0) patch(-hw, hw);
      else if (j % 2) {
        patch(-hw, -3.92);
        patch(3.92, hw);
      } else {
        patch(-hw, -8.5);
        patch(-3.9, 3.9);
        patch(8.5, hw);
      }
      side.box(-hw + 0.03, b, -hw + 0.19, b + 1.96, -0.184, -0.044, 0x495352, sg);
    }
  }
  // The raised library has a deep shaded portico lined by narrow columns.
  box(-17.59, 140.59, 17.58, 142.686, -5.2, 11.86, 0xb9bab2, 0.9, 3);
  box(-16.99, 142.66, 17.02, 142.728, 1.65, 11.48, 0xb8b8b0, 0.9, 3);
  for (const u of [-15.77, -7.13, -4.39, 4.39, 7.13, 15.77]) {
    box(u - 0.42, 142.6, u + 0.42, 146.226, 9.72, 10.54, 0xd5d9d3, 0.84);
    box(u - 0.43, 142.66, u + 0.43, 142.83, 9.71, 10.55, 0x979995, 0.85);
    box(u - 0.42, 145.95, u + 0.42, 146.18, 9.71, 10.557, 0xb4b9b3, 0.71);
  }
  for (let i = -16; i <= 16; i += 2) {
    box(i - 0.15, 145.76, i + 0.15, 146.19, -10.47, 10.36, 0x9d9d98, 0.77);
  }
  box(-18.35, 140.35, 10.33, 146.26, -17.95, 3.71, 0x9b9f9a, 0.58);
  box(-18.39, 145.66, 10.41, 146.78, -18.04, 3.73, 0xbdbfc0, 0.96);
  box(-18.33, 146.76, 10.28, 146.87, -17.93, -10.61, 0xabb1af);
  west.panes(-6.6, 142.55, 10.33, 145.78, 3.76, 13, 0x37454b, 0.63);
  west.panes(-16.87, 144.94, -6.625, 145.82, 3.76, 8, 0x55625e, 0.54, false);
  box(-16.82, 142.65, -6.57, 144.962, 3.72, 3.91, 0xc4c1b3, 0.58);
  box(-4.6, 145.05, 4.6, 145.26, 3.71, 5.14, 0x7b8387);
  west.panes(-3.65, 142.742, 3.65, 145.096, 3.922, 6, 0x2e3c37, 0.63, false);
  for (let i of [-2.5, -2.33, -0.08, 0.08, 2.33, 2.5])
    box(i - 0.024, 143.34, i + 0.024, 144.13, 4, 4.08, 0xa5a9ad);
  for (const u of [-15.77, 15.77]) {
    for (let v of [3.29, -3.22, -9.77])
      box(u - 0.427, 141.65, u + 0.427, 146.24, v - 0.4, v + 0.41, 0xd0cec7, 0.85);
  }
  const south = co(10.42, 0, Math.PI / 2);
  south.panes(-3.5, 142.63, 14.5, 145.65, 0.03, 17, 0x4b6960, 0.83);
  for (let i = 0; i < 14; i++) {
    west.box(14.18, 139.33, 17.72, 142.7 - 0.212 * i, -5.15 - 0.358 * i, -4.74 - 0.358 * i, 0xc8c5b8, 0.98);
  }
  // The library name is recessed into the lower, outward-sloping soffit.
  for (const [i, letter] of Array.from('館書圖忠胡').entries()) {
    const u = (i - 2) * 0.968;
    const t = west;
    t.letters(letter, u - 0.315, 146.311, u + 0.315, 146.936, 11.242, '#151e23', 800, undefined, 0.896);
  }
  // Service cores. Retain the measured roof, plant and parapet beyond the cores.
  for (const u of [-6.77, 3.97]) {
    let x = -6.21,
      z = -153.42 + u;
    const shaft = basis(x, z, 0);
    shaft.box(-2.41, 146.21, 2.38, 159.27, -1.37, 1.37, 0xddddd6, 0.92);
    shaft.box(-2.41, 159.18, 2.4, 159.44, -1.406, 1.41, 0xc0c3bf, 0.92);
    for (let k = 0; k < 18; k++) {
      const a = (k * Math.PI) / 18 - Math.PI / 2,
        b = a + Math.PI / 18;
      const point = (f, y) => [x + 2.36 + 1.383 * Math.cos(f), y, z + 1.383 * Math.sin(f)];
      quad(point(a, 146.21), point(b, 146.21), point(b, 159.39), point(a, 159.39), 0xd6d5cf);
      quad(point(a, 159.39), point(b, 159.39), [x + 2.36, 159.39, z], [x + 2.36, 159.39, z], 0xf4f3ef);
    }
  }
  const plant = basis(0, 0, 0);
  plant.box(-12.22, 154.7, -1.66, 154.86, -162.78, -146.8, 0xbebcb6, 0.94);
  plant.box(-11.195, 154.79, -4.36, 158.71, -158.78, -151.99, 0xc5c8c5, 0.93, 1);
  plant.box(-11.324, 158.71, -4.21, 158.83, -158.914, -151.925, 0xc1c6c9);
  for (const x of [-11.2, -8.8, -6.4]) {
    plant.box(x, 158.85, x + 1.83, 159.12, -158.37, -152.3, 0x74787c);
    for (let i = 0; i < 30; i++) {
      const z = -158.4 + 0.196 * i;
      plant.box(x - 0.05, 159.119, x + 1.83, 159.24, z, z + 0.085, 0xe1dfd5);
    }
  }
  for (let i = 0; i < 16; i++) {
    plant.box(-11.26, 155.1 + 0.218 * i, -11.17, 155.209 + 0.218 * i, -158.39, -152.27, 0x879196);
  }
  // East elevation seen from the court. A raised platform with ribbon
  // glazing continues around the north and south returns of the podium.
  const east = basis(3.79, -153.89, Math.PI / 2);
  const eb = east.box;
  eb(-11.38, 139.46, 18.29, 145.71, -3.51, 0.513, 0xe7e6df, 0.97, 1);
  eb(-11.45, 145.13, 18.43, 145.85, -0.94, 1.02, 0xdedfd7, 0.98, 1);
  eb(-11.45, 145.83, 18.43, 146.68, -0.25, 0.81, white, 0.98, 1);
  eb(-11.48, 146.65, 18.46, 146.82, -0.26, 0.848, white, 1.05);
  eb(-11.43, 142.33, 18.34, 142.41, 0.51, 0.59, 0xc6c6bf);
  east.panes(-11.32, 142.63, 18.28, 143.49, 0.556, 28, 0x365254, 0.72, false);
  eb(-11.38, 143.48, 18.29, 143.6, 0.42, 0.86, 0x949790, 0.82);
  eb(-11.39, 142.48, 18.35, 142.62, 0.441, 0.72, 0xf4f4ef, 0.95, 1);
  for (let u = -11.28; u < 18.2; u += 7.36) {
    eb(u, 140.32, u + 0.063, 142.47, 0.513, 0.556, 0xb9b7ac);
    eb(u, 143.61, u + 0.062, 145.12, 0.513, 0.556, 0xb9b7ac);
  }
  const baseNorth = basis(-7.04, -171.84, Math.PI);
  const baseSouth = basis(-7.04, -142.73, 0);
  for (const wing of [baseSouth, baseNorth]) {
    wing.box(-11.27, 139.77, 11.28, 145.56, -1.45, 0.4, 0xe3e4df, 0.94, 1);
    wing.panes(-11.18, 142.59, 11.18, 143.52, 0.45, 21, 0x425054, 0.76, false);
    wing.box(-11.29, 143.46, 11.3, 143.53, 0.41, 0.67, 0x959997, 0.85);
    wing.box(-11.28, 142.49, 11.32, 142.61, 0.324, 0.655, white, 0.98, 1);
    wing.box(-11.45, 145.12, 11.45, 146.8, -1.21, 0.68, white, 0.92, 1);
    wing.box(-11.45, 146.68, 11.45, 146.826, -0.86, 0.724, white, 1.02);
    wing.box(-2.53, 140.22, 2.53, 143.53, 0.444, 0.487, 0x2c3d40, 0.67);
    wing.panes(-2.41, 140.24, 2.447, 143.46, 0.513, 6, 0x385356, 0.71);
  }
  // Narrow vertical grilles down both rounded stair towers, plus seams
  // where the facing changes direction. Keep the surveyed cores intact.
  const rear = basis(-2.462, -153.42, Math.PI / 2);
  for (const u of [6.77, -3.97]) {
    rear.box(u - 0.34, 146.77, u + 0.34, 158.97, -0.119, 0.047, 0x727b79, 0.73);
    for (let j = -2; j <= 2; j++)
      rear.box(u + j * 0.145 - 0.035, 146.81, u + j * 0.145 + 0.034, 159.17, 0.04, 0.124, 0xbdbebb, 0.94);
    for (let k = 0; k < 30; k++) {
      const y = 146.81 + k * 0.412;
      rear.box(u - 0.34, y, u + 0.34, y + 0.061, 0.043, 0.127, 0xdcdfdc, 0.96);
    }
    rear.box(u - 0.415, 159.08, u + 0.415, 159.39, -0.095, 0.155, white);
  }
  // Thin planting strip, modelled as separate leaves to prevent a flat
  // coloured line when seen from a nearly edge-on viewpoint.
  eb(-11.24, 146.81, 18.16, 147.44, -1.14, -0.33, 0xa89b86, 0.89);
  eb(-11.26, 147.41, 18.2, 147.49, -1.16, -0.295, 0x685f45);
  eb(-11.12, 139.26, 18.53, 140.571, -2.42, 3.53, 0xbcb6ab, 1.92, 3);
  baseNorth.box(-11.47, 139.44, 11.63, 140.738, -1.69, 4.42, 0xb0a79b, 2.17, 3);
  for (let j = 0; j < 3; j++)
    baseNorth.box(-3.172, 140.69, 3.162, 141.06 - 0.106 * j, 0.184, 1.05 + 0.37 * j, 0xaba79c);
  const green = [0x45592b, 0x617335, 0x7b8334, 0x505d23, 0x854548, 0x73642b];
  for (let i = 0; i < 1320; i++) {
    let u = -11.17 + 29.22 * random(),
      v = -0.983 + 0.78 * random(),
      h = 147.61 + 0.218 * random() + 0.07 * Math.cos(u * 2.95);
    const w = 0.08 + 0.13 * random(),
      a = random() * Math.PI,
      dx = w * Math.cos(a),
      dz = w * Math.sin(a);
    const e = (du, dv, y) => east.at(u + du, y, v + dv);
    const flowers = random() < 0.18 && Math.cos(1.36 * u) > 0.14;
    quad(
      e(-dx, -dz, 147.468),
      e(dx, dz, 147.468),
      e(dx + dz * 0.47, dz - dx * 0.47, h - 0.06),
      e(-dx * 0.2 + dz * 0.4, -dz * 0.2 - dx * 0.4, h),
      flowers ? 0xb85160 : green[Math.floor(random() * green.length)],
      0.77 + 0.44 * random(),
    );
  }
  // Pedestrian lamps trace the circular lawn paths in the survey.
  const park = basis(0, 0, 0);
  for (const [x, z] of [
    [-31, -163.25],
    [-41, -161.45],
    [-47.4, -160.13],
    [-50.8, -154.68],
    [-46.7, -150.84],
    [-32.3, -145.47],
    [-43.1, -146.03],
    [-57, -153.7],
    [-59, -156.8],
    [-41, -167.4],
  ]) {
    rod([x, 142.39, z], [x, 143.41, z], 0.057, 0.05, 0x29332d);
    park.box(x - 0.073, 143.41, x + 0.073, 143.608, z - 0.073, z + 0.073, 0x989a8a);
    park.box(x - 0.104, 143.59, x + 0.104, 143.64, z - 0.101, z + 0.104, 0x2b3531);
    for (let j = 0; j <= 4; j++) {
      let h = 143.416 + j * 0.033;
      park.box(x - 0.083, h, x + 0.083, h + 0.009, z - 0.083, z + 0.083, 0x202421);
    }
  }
  seal();
}

export function addNorth8(scene) {
  const mat = finish();
  library(scene, mat);
  theatre(scene, mat);
  garden(scene);
}
// The Lecture Theatre's upper volume and glazed lobby are on different
// bearings. Fit each separately so the open portal stays square to its glazing.
function theatre(scene, mat) {
  const { basis, quad, random, rod, seal } = structures(scene, '逸夫書院 · 大講堂', mat);
  const main = basis(-338.36, -326.54, Math.atan2(-0.225, -0.97435));
  const fw = Math.atan2(0.1922, -0.98136);
  const entry = basis(-340.296, -330.925, fw);
  const { box, at, face, letters } = entry;
  const white = 0xe8e5df,
    blue = 0xb8cbd7,
    iron = 0x78838b,
    chrome = 0xc3c5be;
  main.box(-10.12, 80.27, 10.12, 96, -0.6, 0.065, blue, 1, 1);
  main.box(-10.11, 95.91, 10.11, 96.04, -0.29, 0.105, 0xf2eee4);
  for (let k = 0; k < 3; k++) {
    for (let j = 0; j < 4; j++) {
      const x = -9.49 + k * 6.519,
        y = 80.814 + j * 3.815;
      main.face(x, y, x + 5.87, y + 3.168, 0.08, white, 0.97, 1);
      main.face(x, y + 3.06, x + 5.87, y + 3.168, 0.083, 0xe3e1d8, 0.96, 1);
    }
  }
  // High and low wing returns. Keep the scanned solar panels in place.
  const sidePos = main.at(-10.082, 80.3, 0);
  const side = basis(sidePos[0], sidePos[2], Math.atan2(0.974, -0.225));
  side.box(-23.08, 80.25, 0.024, 95.195, -0.23, 0.014, blue, 0.98, 1);
  for (let k = 0; k < 4; k++)
    for (let j = 0; j < 4; j++) {
      const x = -22.69 + k * 5.697,
        y = 80.84 + j * 3.813;
      side.face(x, y, x + 5.17, Math.min(94.58, y + 3.133), 0.037, white, 0.95, 1);
    }
  main.box(-4.994, 93.5, 5.27, 98.55, -8.64, -2.83, 0xcececa, 0.9, 1);
  main.box(-5.18, 98.51, 5.32, 98.69, -8.69, -2.71, 0xd9dde1);
  main.box(-4.63, 95.2, 4.73, 97.14, -2.81, -2.643, 0x676d76, 0.86);
  for (let i = 0; i < 18; i++)
    main.box(-4.61, 95.25 + 0.104 * i, 4.71, 95.319 + 0.104 * i, -2.75, -2.605, 0xb7c1c7, 0.93);
  for (let i = 0; i < 8; i++) {
    const u = -4.98 + i * 1.431;
    main.box(u, 98.6, u + 0.047, 99.592, -2.83, -2.779, 0x939b9e);
  }
  for (let i = 0; i < 2; i++)
    main.box(-5.04, 99 + i * 0.5, 5.14, 99.045 + i * 0.5, -2.834, -2.779, 0x939b9e);
  // The theatre's east side shows a large louvred vent in the bay nearest
  // the plaza. The service riser stands proud of the adjoining tile grid.
  side.box(-8.15, 80.21, -0.25, 95.03, 0.042, 0.094, blue, 0.92, 1);
  side.box(-7.83, 91.03, -0.72, 94.34, 0.095, 0.172, white, 0.96, 1);
  side.box(-7.65, 91.44, -0.87, 93.65, 0.16, 0.21, 0x545b5d, 0.83);
  for (let i = 0; i < 8; i++) {
    const y = 91.43 + i * 0.277;
    side.box(-7.66, y, -0.84, y + 0.122, 0.204, 0.403, 0xb9c1bf, 0.96);
    side.box(-7.68, y + 0.115, -0.87, y + 0.16, 0.21, 0.399, 0xe5e3d6, 0.95);
  }
  for (let i = 0; i < 7; i++)
    side.box(-7.65 + 1.119 * i, 91.4, -7.59 + 1.119 * i, 93.82, 0.24, 0.43, 0x888f8e);
  for (let k = 0; k < 3; k++) {
    const y = 80.88 + k * 3.693;
    side.box(-7.8, y, -0.69, y + 3.11, 0.096, 0.127, white, 0.97, 1);
  }
  for (let k = 0; k < 3; k++) {
    const x = -5.32 + k * 0.69;
    side.box(x, 89.64, x + 0.609, 90.19, 0.142, 0.174, 0x62635f, 0.94);
    for (let j = 0; j < 4; j++)
      side.box(x, 89.66 + 0.127 * j, x + 0.614, 89.693 + 0.127 * j, 0.173, 0.229, 0xbcbcb0, 0.91);
  }
  for (const x of [-7.53, -4.4, -0.6]) {
    side.box(x, 90.39, x + 0.31, 90.89, 0.11, 0.42, 0x6b736e);
    side.box(x + 0.034, 90.5, x + 0.26, 90.82, 0.42, 0.46, 0xbcbcae);
  }
  side.box(-2.86, 80.27, -0.81, 82.89, 0.127, 0.21, 0x464f52);
  for (let k = 0; k < 2; k++) {
    const x = -2.75 + 0.926 * k;
    side.box(x, 80.31, x + 0.91, 82.77, 0.212, 0.233, 0x857e6d);
    side.box(-1.98 + 0.182 * k, 81.28, -1.94 + 0.182 * k, 81.66, 0.23, 0.29, 0xbbbec0);
  }
  side.box(-3.08, 82.88, -0.63, 83.012, 0.09, 0.74, 0xb0b7bb);
  // Chamfer of the projecting shaft, fitted in the auditorium frame.
  const riser = [
    [-9.89, -8.24],
    [-12.03, -12.83],
    [-9.86, -13.42],
  ];
  for (let i = 0; i < 3; i++) {
    const a = riser[i],
      b = riser[(i + 1) % 3],
      m = main.at;
    quad(
      m(a[0], 80.24, a[1]),
      m(b[0], 80.24, b[1]),
      m(b[0], 93.66, b[1]),
      m(a[0], 93.66, a[1]),
      0xe7e1d6,
      1,
      1,
    );
  }
  const cap = riser.map(([x, z]) => main.at(x, 93.66, z));
  quad(...cap, cap[0], 0xcccac1);
  main.box(9.8, 80.23, 10.26, 95.08, -23.34, -0.04, blue, 0.83, 1);
  for (let u = 0; u < 4; u++)
    for (let j = 0; j < 4; j++) {
      let x = -22.93 + 5.686 * u,
        y = 80.86 + 3.796 * j;
      main.box(10.231, y, 10.316, y + 3.15, x, x + 5.09, white, 0.93, 1);
    }
  // West lobby return. Step the roof back independently from the north sign.
  box(3.74, 79.97, 14.21, 88.53, -20.71, -4.37, 0xe2dcd0, 0.84, 1);
  box(3.65, 88.49, 14.22, 88.69, -20.79, -4.27, white, 1, 1);
  box(13.94, 80.04, 17.14, 88.54, -18.16, -4.18, 0xe9e4db, 0.91, 1);
  box(13.85, 88.53, 17.22, 88.66, -18.24, -4.31, white, 0.96);
  const westPos = at(17.14, 0, 0);
  const lobby = basis(westPos[0], westPos[2], fw + Math.PI / 2);
  lobby.box(6.94, 82.78, 12.64, 87.89, -0.204, 1.32, white, 0.93, 1);
  lobby.box(6.87, 87.83, 12.72, 87.99, -0.103, 1.41, 0xc8c3be);
  lobby.box(6.91, 82.72, 12.69, 82.91, -0.12, 1.467, 0xa19e96);
  lobby.box(6.89, 80.1, 12.74, 82.77, -0.09, 0.05, 0x41484a);
  lobby.panes(6.97, 80.22, 12.65, 82.71, 0.074, 6, 0x334348, 0.73);
  for (const z of [6.71, 12.78]) lobby.box(z, 80.1, z + 0.26, 82.83, -0.06, 0.32, 0xc5c1b7);
  for (const y of [88.78, 89.03, 89.3, 89.55]) lobby.box(4.31, y, 18.07, y + 0.058, -0.31, -0.226, iron);
  for (let i = 0; i < 10; i++)
    lobby.box(4.37 + 1.51 * i, 88.65, 4.427 + 1.51 * i, 89.61, -0.321, -0.25, iron);
  // Return the rear ribbon windows and flat cap into the shadowed courtyard.
  const corner = at(9, 0, -20.68);
  const back = basis(corner[0], corner[2], fw + Math.PI);
  back.panes(-4.92, 81.39, 4.74, 82.88, 0.08, 8, 0x474e4b, 0.81, false);
  back.box(-5.05, 81.24, 4.88, 81.4, 0.06, 0.344, 0xacaea9);
  back.box(-5.08, 82.86, 4.91, 83.26, -0.049, 0.72, white, 0.97);
  back.box(-5.17, 87.68, 5.073, 87.83, 0.02, 0.12, 0xdbd9d2, 0.89, 1);
  for (let i = 0; i <= 6; i++) {
    back.box(-5 + i * 1.65, 88.67, -4.949 + i * 1.65, 89.59, -0.41, -0.36, chrome);
  }
  for (const y of [88.9, 89.18, 89.52]) back.box(-5.12, y, 5.15, y + 0.061, -0.42, -0.339, iron);

  // Repeat the two measured banks of tilted dark panels on the lower roof.
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      let u = 5.04 + 2.11 * i,
        v = -19.9 + 1.89 * j;
      const cell = (a, b) => at(u + a, 88.86 + 0.139 * b, v + b);
      quad(cell(0, 0), cell(2.04, 0), cell(2.04, 1.8), cell(0, 1.8), 0xa2a5a7, 0.92);
      for (let k = 0; k < 2; k++) {
        let t = k * 0.99 + 0.026;
        const panel = (a, b) => at(u + a, 88.89 + 0.139 * b, v + b);
        quad(
          panel(t, 0.05),
          panel(t + 0.957, 0.05),
          panel(t + 0.957, 1.76),
          panel(t, 1.76),
          0x243b55,
          0.75,
          2,
        );
      }
      for (const j of [0.1, 1.71])
        box(u + 0.27, 88.57, u + 1.77, 88.862 + 0.139 * j, v + j, v + j + 0.074, 0x6f7988);
    }
  // Anchor the cut edges in survey-height paving so the low entrance
  // grade continues all the way around the two side passages.
  main.box(-19.8, 78.24, -8.49, 80.314, -24.14, 2.14, 0x9d9f9d, 0.94, 3);
  main.box(-18.36, 80.289, -9.78, 80.42, -10.15, 0.38, 0xc3b9a4, 0.98, 3);
  main.box(-16.06, 80.4, -15.87, 80.54, -10.6, 0.25, 0xc5c1b2);
  main.box(-12.31, 79.73, -9.33, 80.48, -13.75, -8.06, 0xada997, 0.98, 1);
  main.box(-14.76, 80.26, -9.8, 80.811, -21.83, -13.84, 0xbbb29e);
  main.box(-14.63, 80.79, -9.83, 80.85, -21.63, -14.02, 0x564b36);
  box(7.91, 77.35, 24.72, 80.361, -27.95, -0.12, 0xbcb5a9, 1.25, 3);
  box(2.96, 77.35, 14.44, 80.359, -23.8, -12.5, 0xb4ab9a, 1.251, 3);
  box(17.03, 80.33, 18.49, 80.443, -12.87, -6.58, 0xc4bfa9, 1.08, 3);
  box(18.41, 80.33, 21.71, 80.841, -20.79, -14.21, 0xb5afa5, 0.87, 1);
  box(18.51, 80.835, 21.61, 80.862, -20.69, -14.31, 0x52422e);
  const tree = (base, u, v, height) => {
    let p = (x, y, z) => base.at(u + x, 80.84 + y, v + z);
    rod(p(0, -0.1, 0), p(0.12, height * 0.87, -0.04), 0.184, 0.065, 0x62533f, 0.87);
    const leaves = [0x354c2f, 0x36482d, 0x485d3f, 0x55673b, 0x5d7538, 0x435b39];
    for (let i = 0; i < 27; i++) {
      let a = i * 2.39;
      const radius = 1.11 + 1.18 * random(),
        x = radius * Math.cos(a),
        z = radius * Math.sin(a);
      const h = height * (0.316 + (0.625 * i) / 27);
      rod(p(0.1, h - 0.64, -0.03), p(x, h + 0.53, z), 0.056, 0.017, 0x67553b, 0.96, 5);
      for (let j = 0; j < 122; j++) {
        const dir = random() * Math.PI * 2,
          r = 1.28 * Math.sqrt(random()),
          dx = x + r * Math.cos(dir),
          dz = z + r * Math.sin(dir),
          y = h + 0.98 + random() - 0.91 * r;
        const b = random() * 6.283,
          depth = random() * 0.17,
          tip = 0.065 + random() * 0.132;
        const q = (t, l, dh) =>
          p(
            dx + tip * (t * Math.cos(b) + l * Math.sin(b)),
            y + depth * dh,
            dz + tip * (t * Math.sin(b) - l * Math.cos(b)),
          );
        quad(
          q(-1, 0, -0.46),
          q(-0.125, 0.715, 0.39),
          q(1, 0, 0.81),
          q(0.112, -0.72, 0.18),
          leaves[Math.floor(random() * leaves.length)],
          0.62 + 0.42 * random() + (0.31 * i) / 27,
        );
      }
    }
  };
  // The dark embankment returns around the planting bed at the
  // southern edge of the car park, below the overhanging trees.
  main.box(-20.05, 77.91, -8.16, 86.14, -24.38, -22.03, 0x646e57, 0.84, 1);
  main.box(-20.12, 86.08, -8.11, 86.33, -24.4, -21.96, 0x938f83, 0.76);
  main.box(-21.33, 78.07, -9.18, 80.311, -31.48, -19.11, 0x898782, 1.12, 3);
  tree(main, -13.34, -17.84, 12.38);
  tree(main, -16.52, -21.78, 11.2);
  tree(main, -11.3, -21.16, 9.12);
  tree(entry, 20.15, -17.61, 6.82);
  // Wing facing the roundabout: four tile-clad bays, three large openings.
  box(8.17, 79.17, 19.14, 88.65, -4.42, 0.045, white, 0.995, 1);
  box(8.13, 87.56, 19.16, 87.83, -4.41, 0.093, 0xe7e0d3, 0.88, 1);
  box(8.12, 88.57, 19.18, 88.69, -4.56, 0.106, white, 1.1);
  box(10.95, 80.25, 13.69, 88.49, -18.13, 0.032, 0xe8dfd3, 0.81, 1);
  box(0.06, 80.32, 8.82, 88.19, -6.08, -4.11, 0xb8b4a4, 0.62, 1);
  box(-0.08, 87.744, 8.62, 88.53, -5.62, 0.066, 0xf3eae0, 1, 1);
  box(-0.064, 88.35, 8.62, 88.65, -5.7, 0.051, 0xbabbb7, 0.94);
  for (const u of [0.2, 4.18, 8.113, 11.38]) {
    box(u - 0.317, 87.89, u + 0.319, 91.577, -0.364, 0.176, white, 1.02, 1);
    if (u === 0.2 || u === 8.113) box(u - 0.325, 80.32, u + 0.32, 88.114, -0.389, 0.18, white, 1.02, 1);
    box(u - 0.282, 90.96, u + 0.285, 91.54, -4.75, 0.08, white, 0.91, 1);
  }
  box(-0.116, 90.925, 11.7, 91.593, -0.36, 0.18, white, 1.03, 1);
  box(-0.118, 87.69, 11.7, 88.347, -0.415, 0.186, white, 1.01, 1);
  box(3.39, 80.26, 4.014, 87.89, -2.655, -2.007, white, 0.94, 1);
  for (const u of [0.22, 11.35]) {
    box(u - 0.16, 91.58, u + 0.16, 91.97, -0.27, 0.12, 0x757877);
    box(u - 0.252, 91.77, u + 0.25, 92.168, 0.058, 0.261, 0x76797a);
    face(u - 0.201, 91.812, u + 0.206, 92.136, 0.27, 0x918f85);
  }
  for (const u of [0.2, 8.123, 12.6, 18.3]) {
    box(u - 0.156, 82.877, u + 0.17, 83.16, 0.17, 0.31, 0x4d5354);
    face(u - 0.128, 82.951, u + 0.135, 83.115, 0.32, 0xb5b2a5);
  }
  for (let i = 0; i < 13; i++)
    box(0.12 + i * 1.533, 88.64, 0.154 + i * 1.533, 89.36, -0.248, -0.212, chrome);
  for (let k = 0; k < 3; k++)
    box(0.014, 88.82 + k * 0.236, 18.64, 88.858 + k * 0.236, -0.257, -0.208, chrome);
  // Silver awning and warm cladding at the inner wall.
  box(0.34, 80.26, 4.1, 84.435, -4.47, -4.01, 0xe9e1cf, 0.78, 1);
  box(0.087, 83.81, 3.46, 84.267, -4.06, 0.183, 0xc5c4ba, 0.82);
  box(-0.16, 83.803, 4.149, 84.2, 0.179, 0.274, chrome, 0.92);
  for (let i = 0; i < 9; i++)
    box(0.212 + 0.41 * i, 83.745, 0.239 + 0.41 * i, 83.805, -4.16, 0.108, 0x9d9a91, 0.54);
  for (let i = 0; i < 2; i++)
    box(0.57 + 1.31 * i, 81.501, 1.812 + 1.31 * i, 82.464, -4.01, -3.98, 0x8a8172, 0.65);
  // A glazed vestibule with visible stair flights and handrails behind it.
  box(4.021, 80.38, 11.483, 83.41, -3.24, -3.096, 0x343b3b, 0.71);
  box(4.021, 83.38, 11.483, 87.835, -4.121, -3.926, 0x3c4645, 0.71);
  box(3.93, 83.31, 11.562, 83.52, -3.48, -0.186, 0x7f8e92, 0.72);
  const flight = (x, h, s, z) => {
    for (let i = 0; i < 10; i++) {
      const u = x + s * 0.305 * i,
        y = h + 0.167 * i;
      box(u - 0.168, y - 0.167, u + 0.168, y, z - 1.45, z, 0x909697, 0.61);
      if (i % 2 === 0) rod(at(u, y, z), at(u, y + 0.962, z), 0.017, 0.017, 0xb7bba9);
    }
    for (const j of [0.43, 0.632, 0.985])
      rod(at(x, h + j, z), at(x + s * 2.904, h + 1.59 + j, z), 0.021, 0.021, 0x9ca4a0);
  };
  flight(4.742, 80.51, 1, -1.45);
  flight(7.662, 82.09, -1, -0.407);
  flight(4.74, 83.69, 1, -1.72);
  flight(7.66, 85.23, -1, -0.486);
  for (let i = 0; i < 6; i++)
    box(4.041 + i * 1.413, 80.388, 4.085 + i * 1.413, 87.76, -0.345, -0.298, 0x687a7a, 0.95);
  for (const h of [80.45, 82.96, 83.52, 85.58, 87.63])
    box(3.964, h, 11.436, h + 0.048, -0.344, -0.287, 0x7f8986);
  box(4.047, 83.209, 11.424, 83.519, -0.342, -0.111, white, 1, 1);
  box(3.958, 80.4, 4.02, 87.62, -3.19, -0.293, 0x526663, 0.53, 2);
  const entryGlass = new T.Mesh(
    new T.PlaneGeometry(7.323, 7.365),
    new T.MeshBasicMaterial({
      color: 0x637e80,
      transparent: true,
      opacity: 0.38,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  );
  entryGlass.position.set(...at(7.652, 84.047, -0.364));
  entryGlass.rotation.y = fw;
  scene.add(entryGlass);
  for (let i = 0; i < 8; i++) {
    const u = 4.031 + i * 0.93;
    box(u, 80.459, u + 0.021, 83.039, -0.267, -0.199, 0x9eb7b2);
    if (i % 2 === 1) box(u - 0.23, 81.29, u - 0.164, 82.021, -0.203, -0.155, 0xd0d6d2);
  }
  // Name and wayfinding, measured against the right-hand tiled bay.
  for (let j = 0; j < 3; j++) {
    letters('逸夫書'[j], 17.44, 87.534 - 0.48 * j, 17.929, 88.023 - 0.48 * j, 0.2, '#262521', 800);
    letters('大講堂'[j], 15.77, 86.57 - 1.066 * j, 16.884, 87.583 - 1.066 * j, 0.206, '#252429', 800);
  }
  letters('院', 17.44, 86.09, 17.929, 86.58, 0.205, '#262521', 800);
  letters('SHAW COLLEGE', 15.74, 83.344, 17.812, 83.656, 0.213, '#262421', 600, 'Arial');
  letters('LECTURE THEATRE', 14.3, 82.78, 17.848, 83.215, 0.213, '#242324', 600, 'Arial');
  // Setts, inset paving, two steps on the axis of the entrance.
  main.box(-11.26, 79.735, 1.04, 80.461, -0.5, 10.54, 0xafa897, 0.78, 3);
  main.box(-5.42, 79.735, 5.69, 80.383, -0.55, 7.94, 0xafa897, 0.78, 3);
  main.box(-1.18, 79.55, 5.69, 80.308, 7.81, 10.64, 0xa89c8d, 0.83, 3);
  main.box(-11.322, 79.668, 1.033, 80.483, 10.53, 10.726, 0xacab9f, 0.87, 1);
  main.box(-11.262, 80.379, 1.044, 80.516, 10.456, 10.553, 0x88877d, 0.87, 1);
  box(-0.39, 79.292, 18.95, 80.536, -4.248, 2.843, 0xbbb8a9, 0.95, 3);
  box(-1.56, 79.47, 18.95, 80.264, 2.82, 4.421, 0xb5b1a1, 0.82, 3);
  box(0.64, 79.67, 18.95, 80.216, 4.41, 4.598, 0xa7a396, 0.88);
  box(2.316, 80.14, 10.513, 80.311, 3.52, 3.828, 0xa7a398, 0.92, 3);
  box(2.61, 79.01, 18.91, 80.346, 2.63, 6.398, 0xa79e8e, 0.87, 3);
  box(2.61, 79.01, 18.938, 80.357, 6.376, 6.482, 0xcbc2b9, 0.87, 1);
  box(9.389, 80.22, 18.958, 80.861, 2.771, 3.224, 0xb6c7d0, 0.98, 1);
  for (let i = 0; i < 78; i++) {
    const x = 2.65 + i * 0.206;
    box(x, 80.25, x + 0.201, 80.376, 6.374, 6.551, 0xbdb8b2, 0.88);
  }
  box(7.027, 80.208, 8.373, 80.302, 3.546, 6.392, 0xb9b1a5, 0.79, 3);
  box(9.218, 80.23, 18.902, 80.815, 2.852, 3.743, 0x9ca7ad, 0.99, 1);
  box(9.21, 80.741, 18.887, 80.838, 2.881, 3.786, 0xe2dfd7, 0.94);
  box(9.271, 80.808, 18.673, 80.864, 2.81, 3.626, 0x404c29, 0.88, 4);
  for (let i = 0; i < 57; i++) {
    const a = 9.354 + i * 0.164;
    box(a, 80.84, a + 0.17, 80.931 + 0.073 * random(), 2.955, 3.53, i % 2 ? 0x586427 : 0x686f29, 0.97, 4);
  }

  box(0.871, 79.49, 16.414, 80.512, 2.71, 2.846, 0x8a887e, 0.59);
  box(-0.24, 80.19, 11.372, 80.445, 2.83, 3.194, 0xa6a29a, 0.99, 3);
  box(0.06, 80.063, 11.367, 80.366, 3.194, 3.531, 0xb8ada2, 0.92, 3);
  box(3.9, 80.41, 11.23, 80.603, -2.942, 0.068, 0xaba597, 0.95, 3);
  const motif = basis(-336.538, -330.672, Math.atan2(-0.225, -0.97435) + Math.PI * 0.25);
  for (let j = -1; j <= 1; j++)
    for (let k = 0; k <= 1; k++) {
      const u = 2.92 * j,
        v = 2.92 * k;
      for (const [a, b, col] of [
        [1.446, 80.468, 0xbfbeb9],
        [1.137, 80.476, 0x998f85],
        [0.4, 80.485, 0xb4b2aa],
      ])
        motif.box(u - a, 80.376, u + a, b, v - a, v + a, col, 0.85, 3);
    }
  main.box(-6.27, 80.34, 0.21, 80.922, 0.48, 2.641, blue, 0.963, 1);
  main.box(-6.198, 80.919, 0.073, 80.957, 0.52, 2.521, 0x5c533c, 0.79);
  box(9.68, 80.278, 18.87, 80.757, 0.374, 2.99, blue, 0.988, 1);
  box(9.85, 80.734, 18.747, 80.81, 0.41, 2.864, 0x55472e, 0.67);
  for (let j = 0; j < 2; j++) {
    const start = -5.79 + 3.12 * j;
    for (let i = 0; i < 5; i++) {
      main.box(start, 80.847, start + 1.95, 80.897, 2.89 + i * 0.114, 2.97 + i * 0.114, 0x82543b, 0.995);
      main.box(start, 80.909 + i * 0.09, start + 1.95, 80.985 + i * 0.09, 2.81, 2.86, 0x946747);
    }
    for (const offset of [0.136, 1.811]) {
      main.box(start + offset, 80.36, start + offset + 0.051, 81.33, 2.762, 2.889, 0x4a5152);
      main.box(start + offset, 80.36, start + offset + 0.051, 80.889, 3.261, 3.39, 0x4a5152);
    }
  }
  plantNorth({ quad, rod, random, main, entry });
  seal();
}

function plantNorth({ quad, rod, random, main, entry }) {
  // Palm fronds are built on descending rachises with individual leaflet pairs.
  function palm(base, u, v, h) {
    const dx = random() * 0.62 - 0.3,
      dz = random() * 0.36;
    const pt = (t) => base.at(u + dx * t + 0.069 * Math.sin(4 * t), 80.79 + h * t, v + dz * t);
    for (let j = 0; j < 16; j++) {
      const s = j / 16,
        e = s + 0.0625,
        r = 0.085 - 0.038 * s;
      rod(pt(s), pt(e), r, r - 0.013, j < 13 ? 0x827364 : 0x676b43, 0.88 + random() * 0.25, 6);
    }
    const crown = pt(1);
    for (let j = 0; j < 12; j++) {
      const a = j * 2.39 + random() * 0.58,
        si = Math.sin(a),
        co = Math.cos(a);
      const spread = 1.997 - j * 0.093 + random() * 0.47,
        reach = 1.61 + j * 0.134 + random() * 0.41,
        fall = 2.978 - j * 0.157 + random() * 0.41;
      const at = (s, x = 0, y = 0) => [
        crown[0] + si * spread * s + co * x,
        crown[1] + reach * s - fall * s * s - y,
        crown[2] + co * spread * s - si * x,
      ];
      const shade = 0.68 + 0.071 * j + random() * 0.164;
      for (let k = 0; k < 16; k++) {
        const s = k / 16,
          t = (k + 1) / 16;
        const len = 0.29 * Math.sin(0.6 + 2.51 * s) + random() * 0.126;
        const color = j < 5 ? 0x344c26 : 0x526535;
        for (let sign of [-1, 1]) {
          const p = at(s),
            q = at(t),
            b = at(t + len * 0.31, sign * len * 0.83, len * 0.62),
            e = at(s + len * 0.39, sign * len, len * 0.67);
          quad(p, q, b, e, color, shade * (0.8 + random() * 0.31), 4);
        }
        quad(at(s, -0.011), at(t, -0.011), at(t, 0.011), at(s, 0.011), 0x64663a, shade, 4);
      }
    }
  }
  function bush(base, u, v, h, r, tint, dense = 106) {
    for (let k = 0; k < dense; k++) {
      const a = 2.4 * k,
        y = random(),
        e = Math.sqrt(1 - y * y) * r;
      const c = Math.cos(a),
        s = Math.sin(a),
        b = 80.77;
      const p = (x, z, dy) => base.at(u + c * (e + z) - s * x, b + h * y + dy, v + s * (e + z) + c * x);
      quad(
        p(-0.14, -0.196, -0.285),
        p(0.139, -0.196, -0.285),
        p(0.067, 0.055, 0.074),
        p(-0.061, 0.05, 0.08),
        tint,
        0.6 + 0.59 * y + random() * 0.29,
        4,
      );
      if (k % 2 === 0)
        quad(
          p(-0.096, -0.063, -0.092),
          p(0.076, -0.053, -0.166),
          p(0.045, 0.122, 0.051),
          p(-0.037, 0.118, 0.093),
          tint,
          0.73 + 0.62 * y,
          4,
        );
    }
  }
  for (const [u, v, h] of [
    [-4.8, 1.27, 6.21],
    [-3.85, 1.18, 5.41],
    [-2.44, 1.65, 7.96],
    [-1.95, 1.5, 8.52],
    [0.115, 1.452, 10.793],
  ])
    palm(main, u, v, h);
  for (const [u, v, h] of [
    [11.119, 0.916, 6.3],
    [11.978, 1.14, 8.351],
    [12.356, 1.756, 5.76],
    [12.778, 1.349, 7.862],
  ])
    palm(entry, u, v, h);
  for (let i = 0; i < 11; i++)
    bush(main, -5.97 + i * 0.61, 1.996, 0.59 + random() * 0.32, 0.513, 0x49662e, 92);
  for (let i = 0; i < 21; i++)
    bush(entry, 9.967 + i * 0.421, 2.63, 0.348 + random() * 0.112, 0.389, 0x717e36, 67);
  for (let i = 0; i < 11; i++)
    bush(entry, 10.166 + i * 0.787, 1.713, 0.61 + random() * 0.67, 0.534 + random() * 0.14, 0x445c2c, 173);
  // Lamp by the curb.
  const at = entry.at;
  rod(at(-1.3, 80.16, 3.26), at(-1.3, 85.3, 3.26), 0.061, 0.047, 0xb8b2a4);
  rod(at(-1.3, 85.3, 3.26), at(-1.3, 85.53, 3.85), 0.048, 0.067, 0xb8b2a4);
  entry.box(-1.417, 85.51, -1.19, 85.649, 3.704, 4.15, 0xe6e5e0);
}

// Fine grass and brick paths in front of the west colonnade. The two
// intersecting arcs follow the overhead survey, with a gently falling grade.
function garden(scene) {
  const g = new T.PlaneGeometry(41, 27.2, 43, 29);
  g.rotateX(-Math.PI / 2);
  g.translate(-45.54, 0, -157.12);
  const a = g.attributes.position;
  for (let i = 0; i < a.count; i++) {
    const x = a.getX(i),
      z = a.getZ(i);
    a.setY(i, 142.594 + 0.39 * T.MathUtils.smoothstep(-x, 25, 65) + 0.057 * Math.cos(0.21 * x + 0.11 * z));
  }
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `
    varying vec2 coord;
    void main(){
      coord=position.xz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    varying vec2 coord;
    float hashP(vec2 p){
     vec3 a=fract(p.xyx*vec3(.1031,.11369,.13787));
     a+=dot(a,a.yzx+19.19);
     return fract((a.x+a.y)*a.z);
    }
    void main(){
      vec2 p=coord;
      float leaf=hashP(floor(p*47.));
      float mid=hashP(floor(p*9.));
      float fine=1.-smoothstep(.013,.093,fwidth(p.x)+fwidth(p.y));
      float field=.069*cos(p.x*.59+p.y*.21)+.064*sin(p.y*.82-.31*p.x)+.091*sin(p.x*2.7-p.y*.72);
      float low=.713+field+.197*mid+.541*(leaf-.38)*(.5+.5*fine);
      vec3 grass=vec3(.136,.187,.056)*low;
      vec2 da=p-vec2(-41.22,-157.99),db=p-vec2(-55.17,-166.77);
      float pathA=abs(length(da)-12.87);
      float pathB=abs(length(db)-11.79);
      float linear=abs(p.y+146.22);
      float path=min(max(linear,-40.-p.x),min(max(pathA,p.x+41.),max(pathB,-169.9-p.y)));
      path=min(path,max(abs(p.y+169.91),-44.-p.x));
      float shade=1.-.55*(1.-smoothstep(.71,1.67,path))*.49;
      vec2 b=vec2(p.x*4.2,p.y*8.4);b.x+=.5*mod(floor(b.y),2.);
      float brick=hashP(floor(b));
      float seam=smoothstep(.441,.495,max(abs(fract(b.x)-.5),abs(fract(b.y)-.5)));
      vec3 paving=vec3(.264,.135,.084)*(.77+.26*brick+.25*mid+.23*(leaf-.5)-.18*seam*fine);
      vec3 c=mix(paving,grass,smoothstep(.624,.738,path+.108*(mid-.5)))*shade;
      float edge=1.-smoothstep(1.4,4.23,abs(p.x+26.23));
      c*=1.-.48*edge;
      float d=min(min(length(p-vec2(-39.,-142.5)),length(p-vec2(-34.,-172.4))),length(p-vec2(-58.,-143.84)));
      c*=mix(vec3(.58,.65,.77),vec3(1.),smoothstep(1.8,4.95,d+leaf*.42+mid*.25));
      float shadowN=1.-smoothstep(.1,.27,abs(p.x+26.99));
      c*=1.-.14*shadowN;
      float wind=sin(p.x*3.38+p.y*.72)+sin(p.y*8.1-p.x*2.3);
      float canopy=length((p-vec2(-47.,-146.23))*vec2(.88,1.31));
      float bush=length((p-vec2(-40.,-146.85))*vec2(.88,1.23));
      c*=mix(vec3(.49,.55,.68),vec3(1.),smoothstep(2.42,4.62,min(canopy,bush)+leaf*.66+mid*.5+.2*wind));
      c*=1.-.46*smoothstep(-31.5,-29.8,p.x);
      float lamps=1.;
      for(int i=0;i<10;i++){
        const vec2 lights[10]=vec2[10](vec2(-31.,-163.25),vec2(-41.,-161.45),vec2(-47.4,-160.13),vec2(-50.8,-154.68),vec2(-46.7,-150.84),vec2(-32.3,-145.47),vec2(-43.1,-146.03),vec2(-57.,-153.7),vec2(-59.,-156.8),vec2(-41.,-167.4));
        vec2 a=p-lights[i];
        float projection=clamp(dot(a,vec2(-.825,-.526)),0.,.72);
        lamps=min(lamps,smoothstep(.047,.146,length(a+projection*vec2(.825,.526))));
      }
      c*=.58+.42*lamps;
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  });
  const turf = new T.Mesh(g, mat);
  turf.name = '聯合書院 · 草坪';
  scene.add(turf);
}
