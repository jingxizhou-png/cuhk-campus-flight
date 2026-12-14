import { detail9, stoneMaps } from './skin9.js';
import * as T from 'three';

// Locations, datums and cross-sections fitted to the survey in metres. Trim
// only the elevations replaced below. Keep original roof plant and terrain.
// Clear the approach, keeping the crown above the roof line and the
// trunks beside the porch. A common mask trims the survey and leaf anchors.
const westEntry = `
if(p.x>174. && p.x<203. && p.z>370. && p.z<403. && p.y>30.63) {
 vec2 v=mat2(.99316,-.11673,.11673,.99316)*(p.xz-vec2(215.09,388.41));
 if(v.x> -35.84 && v.x< -17.58 && abs(v.y-.32)<10.93 && p.y<43.54+.085*v.y) discard;
}
`;
export const eastTree9 = westEntry.replaceAll(/\bp\b/g, 'origin').replaceAll('discard;', 'skip=true;');
export const eastClip8 =
  westEntry +
  `
if(p.x>356.32 && p.x<392.23 && p.z> -235.02 && p.z< -231.26 && p.y>140.69 && p.y<156.42)discard;
if(p.x>382.64 && p.x<389.08 && p.z> -232.03 && p.z< -225.31 && p.y>156.25 && p.y<162.95)discard;
if(p.x>366.79 && p.x<371.62 && p.z> -232.99 && p.z< -228.02 && p.y>156.37 && p.y<161.17)discard;

if(p.x>189. && p.x<245. && p.z>372. && p.z<407.){
 vec2 c8=mat2(.99316,-.11673,.11673,.99316)*(p.xz-vec2(215.09,388.41));
 if(c8.x>-18.24 && c8.x<25.26 && c8.y> -10.81 && c8.y<11.56 && p.y>30.83 && p.y<43.56)discard;
 if(c8.x>14. && c8.x<25.46 && abs(c8.y)<10.89 && p.y>24.22 && p.y<=30.86)discard;
}
if(p.x>354.5 && p.x<393. && p.z> -236. && p.z< -198.4 && p.y>140.87){
 if(p.x<359.25 && p.y<156.32 && p.z>-234.37)discard;
 if(p.z> -202.84 && p.y<156.34)discard;
 if(p.x>389.53 && p.y<156.18) discard;
}
if(p.y>143.17 && p.x>339.49 && p.x<345.5 && p.z> -212.8 && p.z< -206.64 && p.y<155.7)discard;
if(p.x>338.7 && p.x<359.3 && p.z> -185.3 && p.z< -164.7 && p.y>140.622 && p.y<151.36){
 vec2 v8=p.xz-vec2(349.,-175.);
 if(dot(v8,v8)<103.3)discard;
}
if(p.x>334.1 && p.x<354. && p.z> -179.3 && p.z< -160.2 && p.y>140.69 && p.y<151.28){
 vec2 g8=p.xz-vec2(349.,-175.);
 if(dot(g8,g8)<192.5 && g8.y-g8.x>1.41 && g8.y> -3.45 && g8.x<3.45)discard;
}
if(p.x>338. && p.x<370. && p.z> -195. && p.z< -171.&&p.y>140.67 && p.y<145.94){
 vec2 d=p.xz-vec2(349.,-175.);
 float r2=dot(d,d);
 if(r2<385. && d.x>2. && d.y< -2. && p.y>144.16 && r2>308.)discard;
 if(r2<332.1 && r2>88. && d.y<3.27 && d.x> -3.08 && d.x-d.y>3.0)discard;
}
`;

function surface() {
  return new T.ShaderMaterial({
    uniforms: { ...stoneMaps },
    side: T.DoubleSide,
    toneMapped: false,
    vertexColors: true,
    vertexShader: `
 attribute float finish;
 varying vec3 base8,world8;
 varying float type8; varying vec2 corner8;
 void main(){
   int j=gl_VertexID%4;
   corner8=vec2((j==1||j==2)?1.:0.,(j>1)?1.:0.);
   type8=finish;base8=color;world8=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(world8,1.);
 }`,
    fragmentShader:
      detail9 +
      `
 varying vec3 base8,world8; varying float type8; varying vec2 corner8;
 vec2 hash8(vec2 p){
  vec3 a=fract(vec3(p.xyy)*vec3(.1031,.103,.0973));a+=dot(a,a.yzx+33.33);
  return fract((a.xy+a.yz)*a.zy);
 }
 void main(){
  vec3 d=world8-cameraPosition,v=normalize(d);
  vec3 n=normalize(cross(dFdx(d),dFdy(d)));
  if(dot(n,v)>0.)n=-n;
  vec3 p=world8;
  vec2 uv=abs(n.y)>.63?p.xz:vec2(abs(n.z)>.7?p.x:p.z,p.y);
  float fine=hash8(floor(uv*83.)).x-.5;
  float grain=hash8(floor(uv*19.)).x-.5;
  float patina=.027*sin(uv.y*1.118-.6*sin(uv.x*1.36))+.012*sin(uv.x*16.7);
  float sun=max(0.,dot(n,normalize(vec3(.801,1.,.462))));
  vec3 tint=mix(vec3(.905,.949,1.069),vec3(1.04,1.015,.964),min(sun*1.7,1.));
  vec3 c=base8;
  if(type8==4.){
   vec2 m=abs(corner8-.5);
   float irregular=hash8(floor(vec2(p.x+p.z*.72,p.y)*27.)).x;
   float edge=min(.5-m.x,.5-m.y);
   if(irregular+.06<(.24-edge)*3.77)discard;
   vec3 glow=mix(vec3(.64,.71,.76),vec3(1.11,1.17,.91),corner8.y);
   c*=glow*(.62+.54*irregular+.46*fine+.37*grain);
  }else if(type8==1.){
   // Split granite pieces with pale mortar joints, as on the chapel gable.
   vec2 b=uv*vec2(2.46,3.03),g=floor(b),f=fract(b);
   float v1=4.,v2=4.; vec2 sp=vec2(0.);
   for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){
    vec2 o=vec2(i,j),q=o+.23+.54*hash8(o+g)-f;
    float h=dot(q,q);
    if(h<v1){v2=v1;v1=h;sp=hash8(o+g+8.);}else v2=min(h,v2);
   }
   float joint=sqrt(v2)-sqrt(v1);
   vec3 stone=mix(vec3(.174,.156,.145),vec3(.446,.35,.258),sp.x)*(.71+.57*sp.y);
   stone*=1.+.58*fine+.32*grain;
   stone*=.67+.33*smoothstep(.023,.094,joint);
   float a=min(.11,fwidth(b.x)+.002);
   c*=mix(vec3(.826,.714,.579),stone,smoothstep(.053-a,.073+a,joint));
  }else if(type8==2.){
   vec3 r=reflect(v,n);
   float fres=pow(1.-abs(dot(n,v)),3.);
   float k=smoothstep(.05,.22,r.y+.036*cos(r.z*29.)+.052*sin(r.x*55.+r.z*16.));
   vec3 forest=vec3(.036,.072,.056)*(.88+.26*cos(r.z*50.+r.x*34.));
   vec3 sky=mix(vec3(.58,.65,.71),vec3(.18,.28,.44),smoothstep(.03,.76,r.y));
   c=mix(c,mix(forest,sky,k),.17+.34*fres);
   c*=.948+.052*sin(uv.x*58.+sin(1.7*uv.y));
  }else if(type8==3.){
   vec2 pl=uv*1.38;
   vec2 tile=abs(fract(pl)-.5);
   c*=1.+.126*(hash8(floor(pl)).x-.5)-.29*smoothstep(.467,.503,max(tile.x,tile.y));
  }
  float contrast=type8==2.?1.:.76+.39*sun;
  if(p.z>330.){
    vec2 q=mat2(.99316,-.11673,.11673,.99316)*(p.xz-vec2(215.09,388.41));
    float around=abs(q.y-.26);
    float rim=42.51-around*.195;
    if(p.y<rim && p.y>34.89){
     float h=rim-p.y;
     float ledge=q.x>18.3?24.04-.383*around-q.x:7.76-around;
     float shadow=1.-smoothstep(ledge*.77-.11,ledge*.87+.22,h);
     c*=mix(vec3(1.),vec3(.5,.544,.604),shadow*.89);
     c*=.73+.27*smoothstep(0.,1.65,h);
     if(q.x>18.3&&around>4.03)c*=.79+.21*smoothstep(4.06,5.0,around);
    }
    if(p.y<31.1){
     float shade=1.-smoothstep(17.92,21.3,q.x);
     float apron=1.-smoothstep(23.33,24.1,q.x+(27.84-p.y)*.57);
     if(p.y<27.83)shade=max(shade,apron);
     c*=mix(vec3(1.),vec3(.43,.493,.588),shade);
     if(abs(n.y)>.75 && p.y<28.39){
      float dist=abs(fract(q.y/3.60+.5)-.5)*3.6;
      float shadow=1.-smoothstep(.145,.34,dist);
      c*=1.-.23*shadow*(1.-smoothstep(.28,.94,abs(q.x-(p.y<26.?22.:18.3))));
     }
    }
  }
  c*=tint*contrast*(1.+patina+.114*fine+.059*grain);
  if(n.y<-.57)c*=.62;
  if(p.x<370.&&p.z> -195.5&&p.z< -160.){
    float edge=length(p.xz-vec2(349.,-175.));
    float shift=fract((edge-10.14)/.852);
    float shade=1.-smoothstep(.12,.85,shift);
    if(edge>10.14&&edge<17.88&&p.x>345.7&&p.z<-171.56&&p.y<144.)
      c*=.77+.23*shade;
    c*=.97+.055*sin(.627*p.x+.15*p.z)+.027*cos(p.z*2.13);
    if(p.y<141.12){
     float d8=length(p.xz-vec2(345.,-170.));
     c*=.58+.42*smoothstep(1.,6.,d8+grain*.94);
    }
  }
  if(p.x>350.&&p.z< -198.52&&p.y<158.6){
    if(p.y<150.22){
     float over=1.-smoothstep(149.42,150.13,p.y);
     c*=.67+.33*over;
     if(p.y<146.31)c*=.58+.42*(1.-smoothstep(144.1,146.31,p.y));
    }
    if(p.y>=152.05&&p.y<=155.41)c*=.80+.20*(1.-smoothstep(154.,155.4,p.y));
    c*=mix(vec3(.928,.951,.978),vec3(1.),smoothstep(148.,154.,p.y));
  }
  if(type8==2.)c=pane9(c,world8,n,world8.z>330.?0.:1.,.93);
  c=relief9(c,world8,n,type8==1.?2.:0.,type8==2.||type8==4.?0.:type8==1.?.68:.92);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`,
  });
}

function site(owner, name, X, Z, angle, material) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  const point = (x, y, z) => [X + x * cos - z * sin, y, Z + x * sin + z * cos];
  const pos = [],
    col = [],
    style = [],
    idx = [],
    tmp = new T.Color();
  function face(a, b, c, d, color, kind = 0, gain = 1) {
    const i = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    tmp.set(color).multiplyScalar(gain);
    for (let j = 0; j < 4; j++) {
      col.push(tmp.r, tmp.g, tmp.b);
      style.push(kind);
    }
  }
  // A wall frame uses metres along its face, absolute height, outward offset.
  function wall(x = 0, z = 0, yaw = 0) {
    const cs = Math.cos(yaw),
      sn = Math.sin(yaw);
    const at = (u, y, v) => point(x + cs * u + sn * v, y, z - sn * u + cs * v);
    function box(l, b, r, t, v, w, color, kind = 0, gain = 1) {
      const a = at(l, b, w),
        a1 = at(l, t, w),
        c = at(r, b, w),
        c1 = at(r, t, w),
        e = at(l, b, v),
        e1 = at(l, t, v),
        f = at(r, b, v),
        f1 = at(r, t, v);
      face(a, c, c1, a1, color, kind, gain);
      if (v === w) return;
      face(c, f, f1, c1, color, kind, gain * 0.85);
      face(e, a, a1, e1, color, kind, gain * 0.84);
      face(e1, a1, c1, f1, color, kind, gain);
      face(f, c, a, e, color, kind, gain * 0.53);
      face(f, e, e1, f1, color, kind, gain * 0.8);
    }
    function label(text, l, b, r, t, v, color, size = 118) {
      const can = document.createElement('canvas');
      can.height = 144;
      can.width = Math.floor((144 * (r - l)) / (t - b));
      const ctx = can.getContext('2d');
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      ctx.fillStyle = color;
      ctx.font = '700 ' + size + 'px "PingFang TC","Helvetica Neue",Arial,sans-serif';
      const chars = Array.from(text);
      const s = can.width / chars.length;
      chars.forEach((ch, i) => ctx.fillText(ch, s * (i + 0.5), 74, s * 0.98));
      const map = new T.CanvasTexture(can);
      map.colorSpace = T.SRGBColorSpace;
      map.anisotropy = 8;
      const plate = new T.Mesh(
        new T.PlaneGeometry(r - l, t - b),
        new T.MeshBasicMaterial({ map, alphaTest: 0.3 }),
      );
      plate.position.set(...at((l + r) / 2, (b + t) / 2, v));
      plate.rotation.y = yaw - angle;
      owner.add(plate);
    }
    function glass(l, b, r, t, v, n, m, c, metal = 0x353b43, bar = 0.062) {
      const dx = (r - l) / n,
        dy = (t - b) / m;
      for (let i = 0; i < n; i++) {
        const x = l + i * dx;
        box(x, b, x + dx, t, v, v, c, 2, 0.84 + 0.26 * fract(Math.sin(x * 11.67 + v) * 700));
      }
      for (let i = 0; i <= n; i++) {
        const x = l + i * dx;
        box(x - bar * 0.5, b, x + bar * 0.5, t, v + 0.003, v + 0.074, metal);
      }
      for (let i = 0; i <= m; i++) {
        const y = b + i * dy;
        box(l, y - bar * 0.5, r, y + bar * 0.5, v + 0.004, v + 0.069, metal);
      }
      box(l, t - 0.09, r, t, v + 0.001, v + 0.002, 0x252d34, 0, 0.51);
    }
    return { box, at, glass, label };
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('finish', new T.Float32BufferAttribute(style, 1));
    g.setIndex(idx);
    g.computeBoundingSphere();
    const obj = new T.Mesh(g, material);
    obj.name = name;
    owner.add(obj);
  }
  return { wall, face, point, finish };
}
const fract = (v) => v - Math.floor(v);
const ivory = 0xede4d1,
  chalk = 0xefece5,
  shade = 0xbeb8ad,
  steel = 0x575f60;
function chapel(root, material) {
  const { wall, face, point: P, finish } = site(root, 'Chung Chi Chapel', 215.09, 388.41, 0.117, material);
  const { box } = wall(),
    front = wall(0, 0, Math.PI / 2);
  // Stone nave. The attached south porch, arcade and rising drive have
  // independent levels. The east end opens to the lower garden.
  box(-18.45, 30.65, 18.48, 41.01, -7.14, 7.33, 0x978f84);
  box(13.74, 23.54, 17.56, 30.76, -7.2, 7.25, 0xa59b87);
  box(-3.71, 23.24, 15.11, 30.79, -7.14, 7.31, 0xa89d83, 1);
  box(13.82, 23.98, 19.05, 30.95, -10.64, -10.48, 0xb7ae94, 1);
  box(13.82, 23.98, 19.05, 30.95, 10.34, 10.51, 0xb7ae94, 1);
  for (const k of [-1, 1]) {
    const side = wall(0, 0, k === 1 ? 0 : Math.PI);
    const L = k === 1 ? -18.55 : -18.54,
      R = 18.54;
    side.box(L, 30.7, R, 34.74, 7.01, 10.78, 0x4e4b43);
    side.box(L - 0.08, 34.51, R + 0.11, 34.89, 7.04, 11.15, 0xc3bcaa);
    side.box(L - 0.11, 30.66, R + 0.16, 31.08, 7.02, 11.22, ivory);
    const row = (w, a, b, v, lo, hi) => {
      const n = Math.round((b - a) / 0.411),
        dx = (b - a) / n;
      for (let j = 0; j < 9; j++) {
        const y = lo + ((hi - lo) * j) / 9,
          h = (hi - lo) / 9;
        w.box(a, y, b, y + 0.091, v - 0.15, v, ivory);
        for (let i = 0; i < n; i++) {
          const x = a + dx * (i + (j % 2 ? 0.25 : 0.75));
          w.box(x - 0.049, y + 0.085, x + 0.049, y + h, v - 0.161, v + 0.006, ivory);
        }
      }
    };
    row(side, L, R, 10.994, 31.04, 34.55);
    for (let j = 0; j <= 6; j++) {
      const x = L + ((R - L) * j) / 6;
      side.box(x - 0.114, 30.82, x + 0.107, 34.83, 10.812, 11.091, ivory);
    }
    // Purple mosaic panels and transoms between upper reinforced ribs.
    const y0 = 34.87,
      y1 = 40.96;
    side.box(L, y0, R, y1, 7.08, 7.34, 0x625e66);
    const breaks =
      k === 1
        ? [L, -13.19, -9.07, -5.18, -1.19, 2.79, 6.85, 10.75, R]
        : [L, -10.84, -6.89, -2.91, 1, 5.03, 9.07, 13.14, R];
    for (let i = 0; i < 8; i++) {
      const l = breaks[i],
        r = breaks[i + 1],
        delta = r - l;
      if (delta > 6) {
        const n = 6,
          m = 5,
          dx = delta / n,
          dy = 5.74 / m;
        for (let a = 0; a < n; a++)
          for (let j = 0; j < m; j++) {
            const u = l + a * dx,
              y = 34.86 + j * dy,
              z = 7.83,
              w = 0.117;
            side.box(u, y, u + w, y + dy, z - 0.18, z, ivory);
            side.box(u + w, y, u + dx, y + w, z - 0.18, z, ivory);
            side.box(u + dx * 0.47, y + w, u + dx * 0.47 + w, y + 0.58 * dy, z - 0.18, z, ivory);
            side.box(u + w, y + 0.48 * dy, u + dx * 0.47, y + 0.48 * dy + w, z - 0.18, z, ivory);
            side.box(u + dx * 0.47, y + 0.49 * dy, u + dx * 0.47 + w, y + dy, z - 0.18, z - 0.012, ivory);
            side.box(u + dx * 0.47 + w, y + 0.66 * dy, u + dx, y + 0.66 * dy + w, z - 0.18, z, ivory);
          }
      } else {
        const b = delta > 4.7 ? 35.59 : 38.68;
        side.box(l, 34.87, r, b, 7.3, 7.394, delta > 4.7 ? 0xaca796 : 0xa28e9c);
        side.glass(l + 0.04, b, r - 0.04, 40.33, 7.395, 5, delta > 4.7 ? 4 : 2, 0x404955, 0x737776);
        for (const [x, y] of [
          [0.5, 35.62],
          [0.5, 37.78],
          [0.24, 36.65],
          [0.76, 36.65],
        ]) {
          if (delta > 4.7) continue;
          const d = l + x * delta;
          side.box(d - 0.1, y - 0.1, d + 0.1, y + 0.1, 7.396, 7.403, 0x685e6c);
        }
      }
      side.box(l - 0.084, y0, l + 0.183, 41.06, 7.32, 7.82, ivory);
      side.box(l + 0.18, 34.92, l + 0.31, 40.38, 7.398, 7.401, 0x5c5662);
    }
    side.box(L, 40.43, R, 41.29, 7.25, 7.78, ivory);
    side.box(k === 1 ? 18.26 : -18.7, 34.86, k === 1 ? 18.7 : -18.26, 41.1, 7.314, 7.9, 0xf4eee3, 1);
    const l = k === 1 ? 7.07 : -10.99,
      r = k === 1 ? 10.99 : -7.07;
    front.box(l, 30.67, r, 34.79, 18.07, 18.42, 0x433d36);
    row(front, l, r, 18.61, 31.05, 34.55);
    front.box(l, 34.52, r, 34.88, 17.62, 18.73, ivory);
    front.box(l, 30.71, r, 31.09, 17.63, 18.82, ivory);
    front.box(l, 30.82, l + 0.16, 34.76, 18.39, 18.68, ivory);
    front.box(r - 0.16, 30.82, r, 34.76, 18.39, 18.68, ivory);
    // Pitched sheet roof including angled eaves, verge and local shadows.
    function roof(t, h) {
      return P(t === 1 ? 24.04 - h * 0.383 : -21.61 + h * 0.218, 42.943 - h * 0.196, k * h + 0.26);
    }
    const lower = (a, d) => [a[0], a[1] - d, a[2]];
    const a = roof(0, 0),
      b = roof(1, 0),
      c = roof(1, 7.73),
      d = roof(0, 7.73);
    face(a, b, c, d, 0xb7837c, 0, k > 0 ? 1 : 0.77);
    face(...[a, b, c, d].map((v) => lower(v, 0.36)), ivory);
    for (const [x, y] of [
      [b, c],
      [d, a],
      [c, d],
    ])
      face(x, y, lower(y, 0.365), lower(x, 0.365), 0xeae5dc);
    for (let x = -19.9; x < 20.9; x += 0.61) {
      const p = (w, h) => P(x + w, 42.991 - h * 0.196, k * h + 0.26);
      face(p(0, 0), p(0.046, 0), p(0.046, 7.73), p(0, 7.73), 0x925e58);
    }
    face(
      P(-18.46, 42.67, 0.26),
      P(18.58, 42.67, 0.26),
      P(18.58, 41, 7.5 * k + 0.26),
      P(-18.46, 41, 7.5 * k + 0.26),
      0x978272,
    );
  }
  box(-21.6, 42.92, 24, 43.038, 0.18, 0.35, 0xf2e0d6);
  const F = front.box;
  // Western end from a horizontal section through the porch: two outer
  // window groups, double entry below the four clerestories, and a flat visor.
  const west = wall(0, 0, -Math.PI / 2);
  const W = west.box;
  W(-10.67, 30.54, 10.66, 34.74, 18.4, 18.62, 0xe0d6bf);
  W(-7.16, 34.74, 7.31, 41.06, 18.36, 18.6, 0xb4a2a4);
  for (const k of [-1, 1]) {
    face(
      west.at(0.26, 41.04, 18.61),
      west.at(0.26 + 7.1 * k, 41.04, 18.61),
      west.at(0.26 + 7.1 * k, 41.19, 18.61),
      west.at(0.26, 42.58, 18.61),
      0xd0bdb6,
    );
  }
  W(-4.33, 34.69, 3.45, 38.56, 18.56, 19.35, 0xe5d6bc);
  W(-4.45, 38.47, 3.58, 38.69, 18.4, 19.71, ivory);
  W(-4.24, 36, 3.41, 36.12, 19.31, 19.57, 0xd1c3ac);
  for (let j = 0; j < 4; j++) {
    const x = -3.84 + j * 1.77;
    west.glass(x, 36.17, x + 1.56, 37.65, 19.37, 3, 2, 0x435257, 0x645951, 0.068);
    W(x - 0.06, 36.07, x + 1.62, 36.18, 19.38, 19.51, 0x837869);
    W(x - 0.061, 37.6, x + 1.62, 37.695, 19.35, 19.58, 0xf2e1c2);
  }
  for (const [a, b, h, j] of [
    [-10.2, -6.93, 31.75, 3],
    [-6.07, -5.18, 32.18, 1],
    [-4.25, -3.13, 32.34, 1],
    [-1.95, 1.36, 30.93, 4],
    [2.46, 3.58, 32.33, 1],
    [4.68, 5.82, 32.16, 1],
    [6.83, 10.16, 31.71, 3],
  ]) {
    west.glass(a, h, b, 34.17, 18.654, j, 2, 0x394644, 0x583e2f, 0.08);
    W(a - 0.07, h - 0.09, b + 0.07, h, 18.61, 18.91, 0x785b46);
    W(a - 0.07, 34.1, b + 0.07, 34.26, 18.61, 18.88, 0xbdb2a5);
    if (h < 31)
      for (const d of [-1, 1])
        W(-0.29 + 0.127 * d, 31.69, -0.257 + 0.127 * d, 32.56, 18.72, 18.83, 0xc1b39e);
  }
  W(-10.83, 34.59, 10.79, 34.87, 18.42, 20.67, ivory);
  W(-10.86, 34.79, 10.81, 34.94, 20.64, 20.75, 0x726c64);
  for (const z of [-10.65, -4.28, 3.61, 10.57]) {
    W(z - 0.105, 30.64, z + 0.105, 34.73, 20.21, 20.52, 0xe5dac4);
    W(z - 0.139, 30.61, z + 0.139, 30.86, 20.16, 20.56, 0x958980);
  }
  W(-10.97, 28.45, 10.98, 30.72, 18.02, 30.44, 0xab9e8b, 3);
  W(-10.89, 29.98, 10.86, 30.75, 18.02, 28.93, 0xb3a99a, 3);
  W(-11.35, 29.83, -10.65, 31.03, 18.43, 28.97, 0xcabda8, 1);
  W(10.71, 29.83, 11.61, 31.02, 18.48, 28.99, 0xcabda8, 1);
  for (let i = 0; i < 3; i++)
    W(-4.88, 30.58, 4.33, 30.93 - i * 0.086, 18.56 + i * 0.4, 18.98 + i * 0.4, 0xd5ccbd);
  // Restore the exposed switchback at the south gallery and its open rails.
  const run = (x0, x1, y0, y1, z0, z1) => {
    const n = Math.max(1, Math.round((y1 - y0) / 0.165));
    for (let j = 0; j < n; j++) {
      const x = x0 + ((x1 - x0) * j) / n,
        r = x + (x1 - x0) / n,
        y = y0 + ((j + 1) * (y1 - y0)) / n;
      box(Math.min(x, r), y - 0.449, Math.max(x, r), y, z0, z1, 0xd2c6b4);
      if (j % 4 === 0)
        for (const z of [z0, z1]) box(x - 0.032, y - 0.09, x + 0.032, y + 0.91, z - 0.03, z + 0.03, steel);
    }
    for (const z of [z0, z1]) {
      const strip = (a, b, c) => {
        for (let k = 0; k < 2; k++) {
          const dr = 0.045 * k;
          face(
            P(x0, y0 + a, z + dr),
            P(x1, y1 + a, z + dr),
            P(x1, y1 + b, z + dr),
            P(x0, y0 + b, z + dr),
            c,
          );
        }
        face(P(x0, y0 + b, z), P(x1, y1 + b, z), P(x1, y1 + b, z + 0.045), P(x0, y0 + b, z + 0.045), c);
      };
      strip(-0.274, 0.13, 0xc6bcac);
      for (let j = 0; j < 3; j++) strip(0.43 + 0.32 * j, 0.47 + 0.32 * j, steel);
      box(x1 - 0.03, y1 - 0.06, x1 + 0.03, y1 + 1.096, z0 - 0.03, z0 + 0.03, steel);
    }
  };
  box(10.03, 25.83, 11.83, 26.21, 7.48, 10.65, 0xd7c8b1);
  box(14.69, 24.04, 19.44, 24.34, 7.43, 10.76, 0xbcaa96, 3);
  run(15.46, 11.79, 24.34, 26.21, 7.55, 8.93);
  run(11.77, 15.77, 26.21, 28.21, 9.18, 10.62);
  run(15.85, 11.21, 28.21, 30.89, 7.49, 8.86);
  for (const x of [-6.65, -2.72, 1.14, 5.18, 9.27]) {
    box(x - 1.02, 34.875, x + 0.98, 35.62, 8.25, 8.95, 0xdcd8cd);
    box(x - 0.91, 35, x + 0.86, 35.52, 8.947, 8.965, 0x6a7678);
    for (let j = 0; j < 7; j++)
      box(x - 0.93, 35 + j * 0.073, x + 0.89, 35.03 + j * 0.073, 8.965, 8.991, 0xc6c2b7);
  }
  // Step the retaining face down to the lower stair landing.
  for (let i = 0; i < 16; i++) {
    const x = -3.9 + i * 0.88,
      height = 30.65 - Math.max(0, i - 5) * 0.622;
    box(x, 22.98, x + 0.887, height, 7.14, 11.42, 0xd3c7b9, 1);
    box(x - 0.033, height - 0.04, x + 0.92, height + 0.099, 10.78, 11.59, ivory);
  }
  box(9.82, 23.1, 11.97, 26.04, 7.23, 10.76, 0xd0c5ae, 1);
  box(13.97, 23.61, 15.42, 25.12, 7.14, 7.54, 0xbcb4a4);
  box(5.9, 22.89, 16.54, 24.012, 10.32, 13.17, 0xaba497, 3);
  for (const x of [-3.74, 2.39, 8.58]) {
    box(x - 0.15, 29.9, x + 0.16, 30.74, 7.04, 11.21, 0xe0d6c6);
    box(x - 0.12, 28.63, x + 0.13, 30.14, 7.14, 8.49, 0xbcb4a9);
  }
  for (const x of [-4.1, 3.15]) {
    W(x, 35.25, x + 0.09, 35.77, 19.318, 19.48, 0x716c5f);
    W(x - 0.044, 35.41, x + 0.134, 35.74, 19.48, 19.56, 0xded5b5);
  }
  for (const s of [-1, 1]) {
    let x = s * 8.57;
    W(x - 1.48, 30.72, x + 1.46, 31.26, 19.32, 20.19, 0x927968, 1);
    W(x - 1.49, 31.22, x + 1.48, 31.33, 19.27, 20.24, 0xc6b7a1);
    W(x - 1.42, 31.32, x + 1.39, 31.41, 19.36, 20.15, 0x473624);
    for (let j = 0; j < 100; j++) {
      const a = fract(Math.sin(j * 7.32) * 483),
        c = fract(Math.sin(j * 176.14) * 2947),
        b = fract(Math.sin(j * 1.434) * 358);
      const u = x - 1.38 + a * 2.71,
        v = 19.39 + 0.69 * b;
      const pt = (d, f, h) => west.at(u + d, 31.36 + h, v + f);
      face(
        pt(0, 0, 0),
        pt(0.083, 0.07, 0.13),
        pt(0.23 * b - 0.11, 0.27 * c - 0.14, 0.175 + 0.36 * c),
        pt(-0.06, -0.084, 0.14),
        j % 2 ? 0x55713b : 0x385433,
      );
    }
  }
  // The central glass is inset behind two projecting piers.
  F(-7.3, 30.96, 7.14, 41.1, 18.3, 18.636, 0xe9e7e4, 1);
  for (const k of [-1, 1])
    face(
      front.at(0.0, 41.074, 18.65),
      front.at(k * 7.11, 41.074, 18.65),
      front.at(k * 7.11, 41.186, 18.65),
      front.at(0.0, 42.578, 18.65),
      0xe8e3d8,
      1,
    );
  for (const k of [-1, 1]) {
    const l = k === 1 ? 2.13 : -4.03;
    F(l, 32.02, l + 1.9, 41.45, 18.57, 20.725, 0xfff4e8, 1);
    const x = l + (k === 1 ? 0 : 1.9),
      side = x + k * 1.9;
    face(
      front.at(x, 41.437, 20.725),
      front.at(side, 41.437, 20.725),
      front.at(side, 41.78, 20.725),
      front.at(x, 42.04, 20.725),
      0xfaf2e5,
      1,
    );
  }
  F(-2.16, 32.11, 2.16, 42.08, 18.32, 20.54, 0x696457);
  front.glass(-2.14, 32.11, 2.14, 41.14, 20.55, 5, 7, 0xa0b9bd, 0x829494, 0.064);
  F(-2.14, 41.14, 2.14, 42.11, 20.53, 20.584, ivory);
  F(-0.137, 34.9, 0.137, 41.24, 20.66, 20.872, 0x878d87);
  F(-1.22, 38.58, 1.22, 38.81, 20.67, 20.866, 0x8a8c83);
  F(-4.16, 31.7, 4.16, 32.12, 18.1, 21.05, 0xf1ebdc);
  F(-4.09, 31.12, 4.09, 31.68, 18.16, 20.14, ivory, 1);
  F(-11, 27.84, 11, 28.226, 15.7, 24.06, 0xdfd5c3, 3);
  F(-11, 27.69, 11, 28.01, 23.93, 24.17, ivory);
  F(-10.91, 23.46, 10.91, 24.31, 14.37, 25.46, 0xb5aa97, 3);
  F(-10.91, 24.28, 10.91, 24.34, 25.29, 25.48, 0x928575);
  for (let i = 0; i < 4; i++)
    F(-2.39, 23.44, 2.39, 24.34 - 0.121 * i, 25.42 + 0.394 * i, 25.83 + 0.394 * i, 0xb6aa95);
  F(-7.5, 24.17, 7.5, 24.42, 16.8, 18.24, shade);
  for (const s of [-1, 1]) {
    box(18.26, 28.2, 24.06, 28.32, s * 10.89 - 0.072, s * 10.89 + 0.072, steel);
    box(18.26, 29.3, 24.06, 29.36, s * 10.89 - 0.048, s * 10.89 + 0.048, steel);
    for (let i = 0; i < 5; i++)
      box(18.31 + 1.4 * i, 28.23, 18.37 + 1.4 * i, 29.32, s * 10.89 - 0.04, s * 10.89 + 0.04, steel);
  }
  for (let floor = 0; floor < 2; floor++) {
    const b = floor ? 28.195 : 24.167,
      t = floor ? 31.016 : 27.85;
    F(-7.34, b, 7.34, t, 17.37, 17.7, 0xd9c9b2);
    for (let i = -3; i <= 3; i++) {
      const x = i * 2;
      front.glass(x - 0.612, b + 0.1, x + 0.612, t - 0.44, 17.724, 3, 2, 0x3f4744, 0x776b5c);
      F(x - 0.712, b, x + 0.707, b + 0.1, 17.715, 17.88, 0x988477);
    }
  }
  for (const x of [-10.67, -7.15, -3.6, -0.01, 3.6, 7.15, 10.67]) {
    F(x - 0.195, 23.92, x + 0.195, 27.98, 21.92, 22.34, 0xd3c5b3);
    F(x - 0.201, 28.22, x + 0.19, 30.78, 18.12, 18.55, ivory);
  }
  F(-7.32, 30.76, 7.14, 31.09, 17.52, 18.92, ivory);
  for (let i = 0; i < 18; i++) {
    const x = -10.81 + i * 1.27;
    F(x - 0.028, 28.22, x + 0.028, 29.35, 23.87, 23.92, steel);
  }
  for (const y of [28.39, 28.69, 29, 29.33]) F(-10.865, y, 10.85, y + 0.047, 23.86, 23.94, steel);
  cypress(P, face, 25.18, 7.02, 24.06, 6.27, 1.15);
  cypress(P, face, 25.89, 8.89, 24.1, 4.43, 0.92);
  box(13.76, 42.91, 13.818, 45.14, 0.19, 0.24, 0x585860);
  finish();
}

// Ch'ien Mu Library. An offset entrance under the two square windows,
// double horizontal window bands and the recessed concrete frame at the top.
function library(root, material) {
  const {
    wall,
    face,
    point: P,
    finish,
  } = site(root, "New Asia · Ch'ien Mu Library", 374.34, -217.02, 0.0033, material);
  const { box } = wall();
  const front = wall(0, 0, -Math.PI / 2);
  const F = front.box;
  const edge = 0xc7c8c4,
    pale = 0xe4e4df,
    whit = 0xf7f6f3;
  box(-15.74, 140.34, 15.74, 149.86, -15.46, 14.64, 0x64686a);
  box(-17.3, 150.24, 17.41, 155.82, -16.85, 17.24, 0x52616a);
  box(-17.78, 150.14, 17.88, 151.97, -17.28, 17.75, pale);
  box(-17.8, 155.59, 17.92, 156.09, -17.29, -14.0, 0xc2bebb, 3);
  box(-17.8, 155.59, 17.92, 156.09, 13.97, 17.68, 0xcac4bb, 3);
  box(-17.8, 155.59, -14.69, 156.09, -14.0, 13.97, 0xdad3c6, 3);
  box(14.63, 155.59, 17.92, 156.09, -14.0, 13.97, 0xdad3c6, 3);
  box(-14.69, 155.43, 14.63, 155.9, -14, 13.97, 0xb7afa6, 3);
  box(-17.8, 156.2, 17.9, 156.38, 17.37, 17.77, whit);
  box(-17.86, 156.21, -17.54, 156.37, -17.25, 17.75, whit);
  const iron = 0x373e45;
  function low(w, l, r, id) {
    const b = 142.15,
      br = 143.22,
      t = 146.41;
    const n = Math.round((r - l) / 1.56);
    w.box(l, 140.22, r, br, 15.22, 15.94, edge);
    w.box(l, br - 0.14, r, br + 0.03, 15.75, 16.0, whit);
    w.glass(l, br, r, t, 15.847, n, 2, 0x344149, iron, 0.079);
    for (let i = 0; i < n * 7; i++) {
      const xx = l + ((i + 0.44) * (r - l)) / (n * 7);
      w.box(xx - 0.017, br, xx + 0.017, t, 15.946, 15.994, 0x807d71);
    }
    for (let y = b; y < br - 0.07; y += 0.24) w.box(l, y, r, y + 0.016, 15.947, 15.951, 0x8d9193);
    w.box(l, 146.35, r, 149.41, 15.19, 15.97, pale);
    w.glass(l, 149.35, r, 150.21, 15.837, n, 1, 0x46515d, iron);
    w.box(l, 149.35, r, 149.47, 15.88, 16.06, 0xb4babc);
    w.box(l, 146.36, r, 146.54, 15.982, 16.21, edge);
    for (let i = 0; i <= 4; i++) {
      const xx = l + ((r - l) * i) / 4;
      if (id === 2 && i === 0) continue;
      w.box(xx - 0.195, 140.36, xx + 0.19, 146.36, 15.88, 16.32, 0xcacac8);
      w.box(xx - 0.19, 145.86, xx + 0.19, 146.47, 16.29, 16.76, pale);
    }
  }
  for (const yaw of [0, Math.PI / 2, -Math.PI / 2]) {
    const w = wall(0, 0, yaw),
      z = yaw === 0 ? 17.72 : 17.75;
    const l = yaw === 0 ? -17.7 : -17.3,
      r = 17.69;
    if (yaw === 0) low(w, -15.85, 15.88, 1);
    if (yaw > 0) low(w, -15.66, 15.85, 2);
    w.box(l, 150.18, r, 152.05, z - 0.88, z, pale);
    w.box(l, 150.31, r, 150.36, z, z + 0.023, edge);
    w.box(l, 151.95, r, 152.14, z - 0.15, z + 0.11, whit);
    w.glass(l, 152.1, r, 155.3, z - 0.39, 26, 4, 0x354454, 0x3d4044, 0.081);
    w.box(l, 154.63, r, 155.48, z - 0.27, z - 0.25, 0x7e8689);
    w.box(l, 154.34, r, 154.53, z - 0.41, z + 0.038, pale);
    w.box(l, 155.25, r, 156.75, z - 0.89, z + 0.01, pale);
    w.box(l, 156.53, r, 156.729, z + 0.01, z + 0.042, whit);
    for (const x of [-14.98, -7.81, 7.92, 15.14]) {
      w.box(x - 0.23, 151.85, x + 0.23, 156.78, z - 0.61, z + 0.23, whit);
      w.box(x - 0.24, 154.17, x + 0.21, 154.54, z + 0.23, z + 0.45, edge);
      w.box(x - 0.04, 151.87, x + 0.035, 155.43, z + 0.234, z + 0.316, edge);
    }
    for (let y = 156.83; y < 157.55; y += 0.19)
      w.box(l + 0.44, y, r - 0.44, y + 0.042, z - 0.477, z - 0.434, iron);
    for (let x = l + 0.56; x < r - 0.37; x += 2.13)
      w.box(x, 156.35, x + 0.051, 157.51, z - 0.51, z - 0.43, iron);
    for (let j = -14; j < 15; j += 7) w.box(j, 151.64, j + 0.011, 151.96, z + 0.018, z + 0.021, edge);
  }
  // The north elevation is not a copy of the entrance. In the orthographic
  // survey it has paired vents over a recessed sill and a covered connection
  // on the western end. Preserve the scanned bridge beyond the parapet.
  const north = wall(0, 0, Math.PI);
  const nb = north.box;
  nb(-15.92, 139.83, 15.94, 143.55, 14.39, 14.72, 0x9ca3a3, 0, 0.82);
  nb(-15.95, 143.47, 16.04, 145.49, 15.3, 16.29, 0xcaced1);
  north.glass(-15.9, 145.47, 15.93, 147.18, 16.14, 32, 1, 0x445360, 0x41464c, 0.081);
  nb(-16, 145.43, 16, 145.59, 16.07, 16.41, 0xb7babd);
  nb(-16, 147.14, 16, 150.32, 15.41, 16.294, pale);
  nb(-16, 149.03, 16, 149.09, 16.29, 16.322, edge);
  for (let j = -2; j <= 2; j++) {
    const x = 7.72 * j;
    nb(x - 0.26, 139.71, x + 0.255, 150.1, 14.38, 16.48, 0xe9e9e6);
    nb(x - 0.275, 143.49, x + 0.274, 143.67, 16.42, 16.59, whit);
    for (const d of [-0.76, 0.76]) {
      if (Math.abs(x + d) > 15.85) continue;
      const c = x + d;
      nb(c - 0.405, 148.31, c + 0.406, 148.96, 16.31, 16.35, 0x283238);
      for (let r = 0; r < 6; r++) {
        const y = 148.31 + r * 0.108;
        nb(c - 0.41, y, c + 0.41, y + 0.037, 16.346, 16.415, 0x676e71);
      }
      nb(c - 0.45, 148.24, c + 0.45, 148.31, 16.33, 16.48, edge);
    }
  }
  nb(-17.82, 150.16, 17.79, 151.58, 16.47, 17.87, pale);
  nb(-17.85, 151.55, 17.81, 151.68, 17.32, 17.95, whit);
  north.glass(-17.49, 151.63, 17.44, 155.42, 17.28, 30, 3, 0x354351, iron, 0.084);
  nb(-17.81, 151.66, 17.78, 153.12, 17.19, 17.75, pale);
  nb(-17.81, 153.08, 17.78, 153.19, 17.66, 17.84, whit);
  nb(-17.8, 154.37, 17.8, 154.56, 17.18, 17.94, whit);
  nb(-17.85, 155.12, 17.83, 156.51, 16.34, 17.87, pale);
  nb(-17.84, 156.44, 17.82, 156.6, 17.39, 17.95, whit);
  for (let j = -2; j <= 2; j++) {
    const x = 7.69 * j;
    nb(x - 0.307, 151.58, x + 0.31, 156.65, 17.22, 18.08, whit);
    nb(x - 0.35, 154.36, x + 0.35, 154.61, 18.05, 18.25, edge);
    nb(x - 0.058, 151.71, x + 0.058, 156.3, 18.06, 18.145, 0xc2c4bf);
  }
  // Close the two exposed north corners where the upper floor overhangs.
  for (const sign of [-1, 1]) {
    const sx = sign * 17.66;
    nb(sx - 0.24, 150.13, sx + 0.24, 156.62, 16.52, 17.9, pale);
    nb(sx - 0.29, 150.14, sx + 0.29, 150.23, 16.48, 17.94, edge);
  }
  // Surveyed rooftop equipment and small dome. Dimensions are from the
  // original ring vertices, not the silhouette of the water tower beyond.
  const pole = (a, r, y) => [385.84 + r * Math.cos(a), y, -228.662 + r * Math.sin(a)];
  const roundBand = (r, y, s, h, color, gain = 1) => {
    for (let j = 0; j < 52; j++) {
      const a = (j * Math.PI) / 26,
        b = a + Math.PI / 26;
      face(
        pole(a, r, y),
        pole(b, r, y),
        pole(b, s, h),
        pole(a, s, h),
        color,
        0,
        gain * (j % 4 === 0 ? 0.94 : 1),
      );
    }
  };
  box(8.36, 155.61, 14.64, 158.14, -14.96, -8.67, 0xdfdfda);
  box(8.25, 158.12, 14.78, 158.29, -15, -8.55, 0xf7f7f2);
  roundBand(2.56, 158.23, 2.56, 159.83, 0xd3d6d8);
  roundBand(2.584, 159.38, 2.584, 159.44, 0x777f85);
  roundBand(2.564, 159.78, 2.564, 159.86, 0x899199);
  for (let i = 0; i < 13; i++) {
    const a = (i * Math.PI) / 26,
      b = a + Math.PI / 26;
    roundBand(
      2.55 * Math.cos(a),
      159.83 + 2.35 * Math.sin(a),
      2.55 * Math.cos(b),
      159.83 + 2.35 * Math.sin(b),
      0xc3c8cf,
    );
  }
  box(-7.46, 155.61, -2.94, 158.53, -15.71, -11.3, 0xb9c1c3);
  for (const x of [-7.22, -5.14]) {
    box(x, 158.5, x + 1.936, 160.94, -15.53, -11.46, 0xd7dbd6);
    nb(-x - 1.86, 158.63, -x - 0.095, 160.76, 15.529, 15.55, 0x34414c);
    for (let i = 0; i < 16; i++)
      nb(-x - 1.86, 158.64 + i * 0.135, -x - 0.095, 158.679 + i * 0.135, 15.55, 15.62, 0x6f787b);
    for (let i = 0; i < 4; i++)
      nb(-x - 1.84 + i * 0.57, 158.6, -x - 1.81 + i * 0.57, 160.78, 15.59, 15.624, 0x979e9f);
  }
  // Upper east elevation: broad central panel and projecting sills
  // follow the profile of the side elevation above the tree canopy.
  const east = wall(0, 0, Math.PI / 2);
  east.box(-6.49, 150.27, 6.28, 153.98, 17.44, 17.96, 0xeaeae7);
  east.box(-6.55, 153.91, 6.33, 154.05, 17.74, 18.12, whit);
  for (const x of [-6.4, 0, 6.18]) east.box(x - 0.008, 150.52, x + 0.009, 153.87, 17.96, 17.964, edge);
  for (const w of [wall(), east]) {
    for (const x of [-14.91, -7.38, 0.1, 7.34, 14.76]) {
      for (const side of [-1, 1]) {
        const a = x + side * 0.73;
        if (Math.abs(a) > 15.52) continue;
        w.box(a - 0.34, 148.73, a + 0.34, 149.24, 15.976, 15.99, 0x44505b);
        for (let j = 0; j < 4; j++)
          w.box(a - 0.35, 148.74 + 0.124 * j, a + 0.35, 148.78 + 0.124 * j, 15.99, 16.04, 0x7e8283);
      }
    }
  }
  // Screen the service equipment over the north stairwell. This also
  // returns the glass bridge to the edge of the refurbished wall.
  box(1.63, 155.71, 4.8, 158.46, -13.98, -10.87, 0xbec0bf);
  box(1.58, 158.43, 4.84, 158.56, -14.01, -10.82, 0xe7e6dd);
  nb(-4.59, 156.65, -3.35, 158.26, 13.98, 14.021, 0x505558);
  nb(-3.11, 156.65, -1.87, 158.26, 13.98, 14.021, 0x505558);
  for (let r = 0; r < 12; r++)
    nb(-4.62, 156.61 + r * 0.14, -1.85, 156.65 + r * 0.14, 14.023, 14.09, 0xa1a2a1);
  north.box(-2.12, 155.89, 1.97, 157.92, 10.22, 16.33, 0xcececc);
  north.box(-2.2, 157.91, 2.05, 158.05, 10.16, 16.39, 0xb7babe);
  for (const x of [-1.98, -1.19, -0.37, 0.43, 1.25]) {
    nb(x, 156.76, x + 0.714, 157.83, 16.338, 16.399, 0x6b7376);
    for (let r = 0; r < 6; r++)
      nb(x, 156.78 + r * 0.17, x + 0.714, 156.84 + r * 0.17, 16.402, 16.43, 0xa7a9a7);
  }
  // Protective railing just inside the parapet.
  for (let j = 0; j < 22; j++)
    nb(-17.19 + j * 1.613, 156.42, -17.144 + j * 1.613, 157.38, 17.09, 17.133, steel);
  for (let k = 0; k < 3; k++)
    nb(-17.22, 156.82 + k * 0.252, 16.73, 156.861 + k * 0.252, 17.09, 17.16, steel);
  // Close the east court to the cut edge, with a short sloping return.
  box(14.14, 139.63, 21.48, 140.928, -17.54, 17.18, 0xb1afa6, 3);
  box(-11.36, 139.57, 16.34, 140.728, -18.52, -13.82, 0xa39d94, 3);
  // Screened machinery enclosure directly behind the east parapet.
  east.box(-6.32, 155.71, 6.11, 158.38, 7.49, 13.1, 0xb0b5ba);
  east.box(-6.39, 158.32, 6.17, 158.49, 7.44, 13.17, 0xdddeda);
  for (const x of [-5.14, -1.31, 2.62]) {
    east.box(x, 158.36, x + 3.1, 160.29, 8.24, 11.75, 0xe3e1dc);
    east.box(x + 0.14, 158.49, x + 2.97, 160.18, 11.74, 11.79, 0x515960);
    for (let j = 0; j < 12; j++)
      east.box(x + 0.14, 158.51 + j * 0.134, x + 2.97, 158.545 + j * 0.134, 11.79, 11.88, 0xb9bcb9);
  }
  // Library entrance threshold. Sidewalk and ramp descend below the western lawn.
  box(-20.45, 140.64, -15.67, 142.26, -11.08, 2.34, 0xc4bbad, 3);
  for (let i = 0; i < 4; i++)
    box(-20.66 - i * 0.342, 140.51, -20.26 - i * 0.342, 142.207 - i * 0.119, -10.97, 2.31, shade);
  F(-15.84, 146.291, 15.84, 149.36, 15.37, 16.326, pale);
  F(-15.85, 146.325, 15.85, 146.499, 16.31, 16.45, whit);
  F(-15.85, 149.2, 15.85, 149.36, 16.326, 16.41, edge);
  front.glass(-15.84, 149.36, 15.84, 150.16, 15.88, 26, 1, 0x38414b, iron, 0.072);
  F(-15.9, 140.27, -8.41, 146.31, 15.44, 15.855, edge);
  F(-15.26, 143.35, -8.88, 145.3, 15.827, 15.94, 0xb7b6ae);
  for (let i = 0; i < 18; i++)
    F(-15.29 + i * 0.36, 143.35, -15.255 + i * 0.36, 145.32, 15.94, 15.983, 0xd0cbc4);
  F(-0.82, 140.32, 15.84, 146.35, 15.44, 15.86, edge);
  front.glass(2.1, 143.28, 15.77, 145.71, 15.88, 12, 2, 0x354042, iron, 0.067);
  for (let i = 0; i < 88; i++) {
    const x = 2.12 + i * 0.157;
    F(x, 143.2, x + 0.036, 145.76, 15.954, 16.005, 0x645f52);
  }
  F(1.93, 143.12, 15.88, 143.28, 15.81, 16.12, whit);
  F(-8.245, 141.74, -0.81, 146.32, 15.44, 15.818, 0x28383c);
  front.glass(-8.21, 142.265, -0.88, 145.57, 15.849, 8, 2, 0x3e5c61, 0x707f81);
  for (let x of [-7.96, -6.31, -4.42, -2.67, -1.06])
    F(x - 0.048, 142.29, x + 0.048, 145.012, 15.932, 16.02, 0x65797a);
  F(-8.32, 142.3, -0.63, 142.36, 15.735, 16.72, 0x65696a);
  F(-8.23, 145.64, -0.8, 146.34, 15.74, 16.019, whit);
  for (const x of [-15.68, -8.36, -0.58, 7.61, 15.65]) {
    F(x - 0.18, 141.49, x + 0.18, 146.34, 15.768, 16.58, whit);
    F(x - 0.23, 145.79, x + 0.22, 146.35, 16.079, 16.83, edge);
  }
  front.label('錢穆圖書館', -5.68, 146.655, -3.22, 147.138, 16.371, '#65372c');
  front.label('CH’IEN MU LIBRARY', -5.79, 145.785, -3.11, 146.036, 16.042, '#654d42');
  // Recesses have splayed reveals and distinct sill, head and jamb shades.
  F(-7.89, 150.31, 7.85, 158.22, 13.91, 17.998, 0xdee3e2);
  F(-7.89, 150.27, 7.85, 150.64, 16.73, 18.414, edge);
  F(-7.89, 150.56, 7.85, 151.895, 17.94, 18.386, whit);
  F(-7.89, 153.93, 7.85, 158.15, 17.94, 18.386, whit);
  F(-7.89, 151.88, -4.68, 153.96, 17.94, 18.386, whit);
  F(-2.67, 151.88, 2.58, 153.96, 17.94, 18.386, whit);
  F(4.59, 151.88, 7.85, 153.96, 17.94, 18.386, whit);
  for (const x of [-3.675, 3.585]) {
    const pt = (i, k) =>
      front.at(
        x + (k ? 0.594 : 1.005) * (i === 0 || i === 3 ? -1 : 1),
        152.913 + (k ? 0.614 : 1.03) * (i < 2 ? -1 : 1),
        k ? 18.018 : 18.392,
      );
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face(pt(i, 0), pt(j, 0), pt(j, 1), pt(i, 1), [0xd9d7d3, 0xc7cbca, 0xaaaeb0, 0xc1c7c8][i]);
    }
    F(x - 0.56, 152.327, x + 0.56, 153.5, 18.076, 18.084, edge);
    front.glass(x - 0.515, 152.384, x + 0.515, 153.422, 18.085, 1, 1, 0x33434d, iron, 0.059);
    F(x - 0.61, 152.216, x + 0.61, 152.348, 18.045, 18.478, pale);
  }
  for (const y of [150.59, 151.89, 153.94, 155.374, 156.712]) {
    F(-7.86, y, 7.82, y + 0.023, 18.39, 18.394, 0xb9bcba);
  }
  F(-7.79, 158.128, 7.724, 158.3, 14.34, 18.332, whit);
  F(-7.8, 158.143, 7.8, 158.304, 6.762, 17.974, 0xd4cec2);
  for (let i = 0; i < 3; i++) {
    const xx = -6.3 + 1.89 * i;
    F(xx - 0.042, 142.88, xx + 0.041, 143.67, 15.94, 16.085, 0xd2d5ce);
  }
  // Extend retaining faces below the entrance landing on the low side
  // of the sloping plaza. Keep the existing lawn and bridge to the west.
  box(-19.91, 139.84, -15.64, 141.65, -11.1, 2.45, 0x928973);
  box(-18.03, 140.09, -15.61, 141.109, 2.168, 15.94, 0x928979, 3);
  box(-18.04, 140.08, 17.95, 140.91, 15.69, 18.7, 0x999287, 3);
  box(-17.29, 140.08, -15.62, 141.224, 2.22, 15.87, 0xb3aa9d, 3);
  // Lamp posts, handrail, thresholds and joints along the entry court.
  for (const x of [-17.39, -16.76]) {
    for (let i = 0; i < 6; i++) {
      const z = -9.61 - 0.8 * i;
      box(x, 141.96, x + 0.042, 143.09, z, z + 0.043, steel);
    }
    for (const y of [142.58, 143.04]) box(x, y, x + 0.045, y + 0.049, -13.63, -9.56, steel);
  }
  for (const x of [-26.61, -38.45]) {
    const z = -3.38;
    box(x, 142.18, x + 0.121, 145.95, z, z + 0.121, iron);
    box(x - 0.131, 142.44, x + 0.231, 142.96, z - 0.136, z + 0.243, steel);
    box(x - 0.156, 145.79, x + 0.26, 145.871, z - 0.149, z + 0.25, steel);
    const bulb = (j, i) => {
      const v = Math.PI * (j / 8 - 0.5),
        u = (i * Math.PI) / 6;
      return P(
        x + 0.06 + 0.235 * Math.cos(v) * Math.cos(u),
        146.088 + 0.235 * Math.sin(v),
        z + 0.06 + 0.235 * Math.cos(v) * Math.sin(u),
      );
    };
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 12; i++)
        face(
          bulb(j, i),
          bulb(j, i + 1),
          bulb(j + 1, i + 1),
          bulb(j + 1, i),
          0xd1cdb6,
          0,
          0.64 + (0.64 * j) / 8,
        );
  }
  const garden = (x, y, z) => P(x - 374.34, y, z + 217.02);
  face(
    garden(339.36, 143.11, -212.64),
    garden(345.37, 143.02, -212.64),
    garden(345.37, 142.99, -206.56),
    garden(339.36, 143.05, -206.56),
    0x455139,
  );
  for (const [x, z, h, w] of [
    [343.19, -210.18, 11.22, 1.91],
    [341.51, -208.79, 8.98, 1.47],
    [331.32, -209.66, 7.53, 1.58],
  ]) {
    cypress(P, face, x - 374.34, z + 217.02, 142.66, h, w);
  }
  finish();
}
// Locally fitted conifers. Radial fans rise from each crown independently,
// keeping the profiles tapered when flying over the amphitheatre.
function cypress(P, face, x, z, b, h, w) {
  let state = (Math.floor(x * 134.1 + z * 33.91) + 26725) >>> 0;
  const rng = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pt = (r, u, y) => P(x + Math.cos(u) * r, b + y * h, z + Math.sin(u) * r);
  for (let j = 0; j < 29; j++) {
    let t = j / 29;
    const radius = w * Math.pow(Math.max(0.012, 1 - t * t), 0.82) * (0.72 + 0.28 * Math.min(t * 6, 1));
    const col = [0x35523f, 0x2c4c3a, 0x284131, 0x314536, 0x486340][Math.floor(rng() * 5)];
    for (let k = 0; k < 12; k++) {
      const a = k * 0.5236 + t * 7,
        r = radius * (0.83 + rng() * 0.31);
      const q = pt(r, a, t + 0.045),
        x1 = pt(0.57 * r, a + 0.32, t + 0.014),
        x2 = pt(0.68 * r, a - 0.36, t + 0.021);
      face(x1, q, x2, pt(r * 0.26, a, t + 0.137), col, 4, 0.74 + 0.26 * t);
      face(
        pt(r * 0.72, a + 0.38, t + 0.046),
        pt(r * 0.67, a - 0.26, t + 0.027),
        pt(r * (0.78 + 0.27 * rng()), a - 0.15, t + 0.079 + rng() * 0.07),
        q,
        col,
        4,
        0.89 + 0.45 * rng(),
      );
    }
  }
}

// The seating rises about 3 m above the plaza. The two outer flights
// have half-height steps. Concentric joints are placed in survey metres.
function amphitheatre(root, material) {
  const { wall, face, point: P, finish } = site(root, 'New Asia Amphitheatre', 349, -175, 0, material);
  const rads = Math.PI / 180;
  const arc = (r, y, d) => P(r * Math.cos(d * rads), y, r * Math.sin(d * rads));
  const seat = (r, d) => wall(r * Math.cos(d * rads), r * Math.sin(d * rads), -Math.PI * 0.5 - d * rads);
  function band(ri, ro, b, t, l, h, tint, gain = 1, n = Math.max(1, Math.ceil((h - l) / 2.62))) {
    for (let j = 0; j < n; j++) {
      const a = l + ((h - l) * j) / n,
        aa = l + ((h - l) * (j + 1)) / n;
      face(arc(ri, b, a), arc(ri, b, aa), arc(ri, t, aa), arc(ri, t, a), tint, 0, gain * 0.81);
      face(arc(ro, b, aa), arc(ro, b, a), arc(ro, t, a), arc(ro, t, aa), tint, 0, gain * 0.82);
      face(arc(ri, t, a), arc(ri, t, aa), arc(ro, t, aa), arc(ro, t, a), tint, 0, gain);
      if (j === 0) face(arc(ri, b, a), arc(ro, b, a), arc(ro, t, a), arc(ri, t, a), tint, 0, gain * 0.76);
      if (j === n - 1)
        face(arc(ro, b, aa), arc(ri, b, aa), arc(ri, t, aa), arc(ro, t, aa), tint, 0, gain * 0.76);
    }
  }
  const stone = 0xa29c91,
    shadow = 0x645f57;
  const base = 140.846,
    first = 10.14,
    rise = 0.331,
    depth = 0.852;
  for (const [l, r, divide] of [
    [-106, -93, 2],
    [-93, 3, 1],
    [3, 17, 2],
  ]) {
    for (let i = 0; i < 9 * divide; i++) {
      const y = base + (rise * (i + 1)) / divide,
        d = first + (depth * i) / divide;
      band(d, d + depth / divide + 0.016, 140.36, y, l, r, stone, 0.915 + 0.083 * Math.cos(i * 4.4));
      band(d + 0.004, d + 0.056, y + 0.002, y + 0.006, l, r, 0xd5d0c7);
      band(
        d + depth / divide - 0.075,
        d + depth / divide - 0.005,
        y + 0.004,
        y + 0.009,
        l,
        r,
        shadow,
        0.85,
      );
      for (let j = l + 4.35; j < r; j += 4.35)
        band(d + 0.004, d + depth / divide - 0.062, y + 0.005, y + 0.011, j, j + 0.061, shadow);
    }
  }
  // Saw-cut paving and shadowed seating nosings.
  band(0.001, 10.29, 140.286, 140.808, -180, 180, 0xaaa7a4);
  band(0.001, 4.884, 140.31, 140.909, -180, 180, 0xa7a9a9);
  for (let i = 0; i < 4; i++) {
    band(0.3 + 1.11 * i, 0.34 + 1.11 * i, 140.83, 140.917, -180, 180, 0x88898a);
    for (let a = 0; a < 360; a += 15)
      band(0.3 + 1.11 * i, 1.4 + 1.11 * i, 140.863, 140.914, a, a + 0.47, 0x888887);
  }
  band(4.79, 10.166, 140.35, 140.828, -117, 27, 0xbab7b1);
  for (let i = 0; i < 6; i++) {
    const ri = 4.98 + i * 0.84;
    band(ri, ri + 0.025, 140.824, 140.838, -117, 27, 0x878684);
  }
  for (let a = -117; a < 26; a += 6.46) band(4.9, 10.144, 140.829, 140.835, a, a + 0.13, 0x92928c);
  band(9.13, 10.161, 140.44, base, -111, 21, 0xc7c3bb);
  band(9.81, 9.923, base, base + 0.016, -109, 20, 0x565555);
  band(17.78, 18.54, 140.45, 143.916, -101.3, 11.5, 0xb4aa99);
  for (let i = 0; i < 31; i++) {
    const a = -94 + (i * 98) / 31,
      d = 98 / 31;
    const middle = i >= 11 && i < 20;
    const top = middle ? 145.384 : 145.22;
    band(17.89, 18.31, 143.9, top, a, a + d, middle ? 0x887662 : 0xbcb9b2);
    if (!middle) band(17.856, 17.896, 144.07, 145.124, a + 0.068, a + d - 0.068, 0xd5d4ce);
    band(17.83, 18.34, top, top + 0.061, a, a + d, 0xd4cabb);
  }
  // Plantings immediately behind the outer retaining wall.
  for (const a of [-63, -59, -53, -49, -43, -39, -30, -26]) {
    const x = Math.cos(a * rads) * 19.61,
      z = Math.sin(a * rads) * 19.61;
    cypress(P, face, x, z, 143.07, 4.68 + 1.38 * Math.sin(a), 1.6);
  }
  const name = 'NEW ASIA COLLEGE';
  for (const [i, ch] of Array.from(name).entries()) {
    if (ch === ' ') continue;
    const a = -45 + (i - (name.length - 1) / 2) * 1.596,
      seatWall = seat(17.8, a);
    seatWall.label(ch, -0.263, 144.077, 0.263, 145.41, 0.008, '#f1eee3', 134);
  }
  // The low Chinese name-wall faces the upper seating. Raised plaques
  // follow the measured inner curve on the southwest side of the square.
  band(4.826, 14.065, 140.36, 140.94, 76, 194, 0x6d7a55);
  band(4.43, 9.83, 140.39, 140.86, 67, 204, 0x737e56);
  band(4.82, 5.18, 140.8, 143.16, 62, 207, 0x817b75);
  for (const [l, h, r] of [
    [71, 116, 9.32],
    [148, 199, 9.33],
    [105, 167, 13.36],
  ]) {
    band(r - 0.69, r + 0.68, 140.84, 141.01, l - 1, h + 1, 0xb8b6ad);
    band(r - 0.194, r + 0.212, 140.88, 142.84, l, h, 0xaaa9a1);
    for (let a = l; a < h - 3; a += 3.68) band(r - 0.235, r - 0.206, 141.83, 142.7, a, a + 3.54, 0xbbac8c);
  }
  band(17.76, 19.05, 143.22, 143.77, -82, -8, 0x555f42);
  for (let a = 63; a < 206; a += 7.16) {
    band(4.774, 4.829, 141.91, 143.08, a, a + 6.79, 0xb9aa87);
    for (let j = 0; j < 4; j++)
      band(4.78, 4.821, 140.91, 141.91, a + j * 1.79, a + j * 1.79 + 0.066, 0x504944);
  }
  for (const [i, ch] of Array.from('院書亞新').entries()) {
    const a = 135 + (i - 1.5) * 15.72;
    const w = seat(4.964, a);
    w.box(-0.054, 143.1, 0.056, 143.41, -0.044, 0.043, 0x757562);
    w.label(ch, -0.536, 143.113, 0.536, 144.181, 0.125, '#eae5d4', 134);
  }
  for (const [x, z, h, r] of [
    [-3.7, 4.39, 7.5, 1.12],
    [-2.34, 5.72, 6.83, 1.21],
    [-4.92, 3.06, 7.09, 0.97],
    [-5.54, 1.44, 5.78, 0.91],
  ]) {
    cypress(P, face, x, z, 141, h, r);
  }
  for (const [d, r] of [
    [-79, 8.25],
    [-45, 8.25],
    [-11, 8.25],
  ]) {
    const w = seat(r, d);
    w.box(-0.286, 140.53, 0.286, 140.845, -0.236, 0.236, 0x363d3a);
    for (let i = 0; i < 8; i++)
      w.box(-0.257 + i * 0.071, 140.844, -0.217 + i * 0.071, 140.857, -0.23, 0.23, steel);
  }
  finish();
}
export function addEast8(scene) {
  const mat = surface();
  chapel(scene, mat);
  library(scene, mat);
  amphitheatre(scene, mat);
}
