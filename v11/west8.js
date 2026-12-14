import { detail9, stoneMaps } from './skin9.js';
import * as T from 'three';

// University survey, in metres. These frames follow the main dormitory walls.
// The central rooflines and forecourts retain the original survey relief.
// Architectural references: CUHK Campus Development Office, Lee Woo Sing
// College campus introduction and Wu Yee Sun College facilities photographs.
export const westClip8 = `
if(abs(p.y-102.66)<1.735 && abs(p.x+55.)<12.8 && abs(p.z+309.)<14.2) {
   vec2 a=p.xz+vec2(54.,322.);
   vec2 q=vec2(.999968*a.x+.008*a.y,.999968*a.y-.008*a.x);
   if(q.x< -8.024 && q.x> -10.341 && q.y>6.871 && q.y<17.98)discard;
   if(q.x>1.51 && q.x<4.41 && q.y>6.152 && q.y<25.96)discard;
}`;
const wallShader = {
  uniforms: { ...stoneMaps },
  vertexShader: `
  attribute vec2 style;
  varying vec3 c,pos;
  varying vec2 flag,tc;
  void main(){
    vec4 w=modelMatrix*vec4(position,1.);
    c=color;pos=w.xyz;
    flag=style;
    tc=uv;
    gl_Position=projectionMatrix*viewMatrix*w;
  }`,
  fragmentShader:
    detail9 +
    `
  varying vec3 c,pos;
  varying vec2 flag,tc;
  float rnd(vec2 p){
     vec3 v=fract(p.xyx*vec3(.1031,.103,.0973));
     v+=dot(v,v.yzx+31.73);
     return fract((v.x+v.y)*v.z);
  }
  void main(){
    vec3 albedo=c;
    vec3 v=pos-cameraPosition;
    vec3 n=normalize(cross(dFdx(v),dFdy(v)));
    vec2 st=abs(n.y)>.65?pos.xz:vec2(pos.x+pos.z,pos.y);
    float fine=1.-smoothstep(35.,125.,length(v));
    float glow=flag.y;
    if(flag.x>.5&&flag.x<1.5){
       vec3 dir=normalize(v);
       vec3 r=reflect(dir,n);
       float hue=.5+.5*cos(r.x*36.+r.z*51.+glow*.41);
       float sky=smoothstep(.05,.41,r.y+.045*hue+.045*sin(r.z*20.));
       vec3 canopy=mix(vec3(.031,.051,.044),vec3(.128,.157,.135),hue);
       vec3 cloud=mix(vec3(.25,.37,.485),vec3(.57,.683,.69),hue);
       float fresnel=pow(1.-abs(dot(n,dir)),3.0);
       float blind=smoothstep(.902,.954,tc.y+1.41*max(0.,glow-.6));
       albedo=mix(albedo,vec3(.27,.261,.24)*(.94+.06*sin(tc.x*121.)),blind*.52);
       albedo=mix(albedo,mix(canopy,cloud,sky),.154+.42*fresnel);
       albedo*=.62+.38*smoothstep(0.,.18,min(1.-tc.y,tc.x));
       albedo*=.9+.1*smoothstep(0.,.12,tc.y);
    }else{
       float g=rnd(floor(st*34.))-.5;
       float chip=rnd(floor(st*vec2(7.,15.)))-.5;
       albedo*=1.+fine*(g*.062+chip*.041)+.024*sin(st.y*1.7+sin(st.x*3.));
       if(flag.x<-.5){
         vec2 tile=tc;
         vec2 dist=abs(fract(tile+.5)-.5);
         vec2 aa=max(fwidth(tile),vec2(.0001));
         vec2 line=1.-smoothstep(vec2(.0),aa+vec2(.007,.004),dist);
         vec2 vis=line*min(vec2(1.),vec2(.013,.009)/aa);
         albedo*=1.-.29*max(vis.x,vis.y)+.027*(rnd(floor(tile))-.5);
       }else if(flag.x>1.5&&flag.x<2.5){
         vec2 p=tc*vec2(4.,8.);
         p.x+=.5*mod(floor(p.y),2.);
         float t=rnd(floor(p))-.5;
         float grout=smoothstep(.448,.5,max(abs(fract(p.x)-.5),abs(fract(p.y)-.5)));
         albedo*=1.+t*.162-grout*.19*fine;
       }else if(flag.x>2.5&&flag.x<3.5){
         albedo*=.946+.054*sin(tc.x*34.)*(1.-smoothstep(.032,.118,fwidth(tc.x)));
       }else if(flag.x>3.5&&flag.x<4.5){
         albedo*=1.-.16*pow(tc.y,6.);
       }else if(flag.x>4.5&&flag.x<5.5){
         albedo*=.68+.32*smoothstep(0.,.14,min(tc.x,tc.y));
         albedo*=.8+.2*smoothstep(.0,.1,min(1.-tc.x,1.-tc.y));
       }else if(flag.x>5.5){
         vec2 r=(tc-.5)*2.;
         float rad=dot(r,r);
         if(rad>1.)discard;
         albedo*=mix(.56,1.,smoothstep(.22,1.,rad));
       }
    }
    if(abs(pos.x+66.)<51.&&abs(pos.z+311.)<39.){
      vec2 d=pos.xz+vec2(54.,322.);
      vec2 P=vec2(.999968*d.x+.008*d.y,.999968*d.y-.008*d.x);
      float evening=1.-smoothstep(101.,131.,pos.y);
      float under=(1.-smoothstep(17.,18.4,P.y))*smoothstep(-44.,-26.,P.x)*(1.-smoothstep(0.,1.,P.x));
      albedo*=mix(vec3(1.),vec3(.508,.582,.723),under*evening);
      if(abs(pos.y-100.878)<.026 && P.x< -8.){
         vec2 seat=P-vec2(1.273,.822);
         float shadow=min(length(seat-vec2(-26.4,12.14)),length(seat-vec2(-26.7,7.94)));
         shadow=min(shadow,min(length(seat-vec2(-22.82,7.82)),length(seat-vec2(-22.76,12.04))));
         shadow=min(shadow,min(length(seat-vec2(-14.31,14.34)),length(seat-vec2(-14.13,10.22))));
         float edge=min(min(abs(P.y-18.),abs(P.x+8.)),abs(P.x+33.7));
         albedo*=.5+.5*smoothstep(1.317,1.784,shadow);
         albedo*=.54+.46*smoothstep(.0,2.,edge);
      }
      if(pos.y<104. && P.x>1. && P.x<6.445 && P.y>5. && P.y<15.588)
        albedo*=vec3(.53,.59,.67)+.36*smoothstep(4.84,6.39,P.x);
    }
    if(abs(pos.x+232.)<47. && abs(pos.z+295.)<56.){
      vec2 d=pos.xz+vec2(232.,295.);
      vec2 q=vec2(.9756*d.x+.2197*d.y,.9756*d.y-.2197*d.x);
      float inside=smoothstep(-22.,-9.,q.y)*(1.-smoothstep(12.,26.,abs(q.x)));
      float low=1.-smoothstep(99.,137.,pos.y);
      albedo*=mix(vec3(1.),vec3(.36,.47,.61),inside*low);
      albedo*=mix(vec3(.79,.85,.95),vec3(1.),.54+.46*n.y);
      if(abs(pos.y-101.688)<.01) {
         vec2 a=q+vec2(1.12,.68);
         float t=min(distance(a,vec2(-5.32,-14.231)),min(distance(a,vec2(-2.041,-14.294)),distance(a,vec2(-4.961,-17.573))));
         albedo*=.51+.49*smoothstep(.926,1.46,t);
      }
    }
    if(abs(flag.x-1.)<.4)albedo=pane9(albedo,pos,n,pos.x< -152.?7.:6.,1.08);
    float rx9=flag.x>2.5&&flag.x<3.5?3.:0.;
    albedo=relief9(albedo,pos,n,rx9,(flag.x>.5&&flag.x<1.5)||flag.x>5.5?0.:.88);
    gl_FragColor=vec4(albedo,1.);
    #include <colorspace_fragment>
  }`,
  vertexColors: true,
  side: T.DoubleSide,
  toneMapped: false,
};

function site(scene, id, x, z, rotation) {
  const group = new T.Group();
  group.position.set(x, 0, z);
  group.rotation.y = -Math.asin(rotation);
  group.name = id;
  scene.add(group);
  let coords = [],
    cols = [],
    uv = [],
    skin = [],
    indices = [],
    seed = 45897;
  const color = new T.Color();
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const material = new T.ShaderMaterial(wallShader);
  function flush(label) {
    if (!indices.length) return;
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('style', new T.Float32BufferAttribute(skin, 2));
    g.setIndex(indices);
    const m = new T.Mesh(g, material);
    m.name = id + ' / ' + label;
    group.add(m);
    coords = [];
    cols = [];
    uv = [];
    skin = [];
    indices = [];
  }
  function quad(a, b, c, d, rgb, gain = 1, kind = 0, u = 1, v = 1) {
    const i = coords.length / 3;
    coords.push(...a, ...b, ...c, ...d);
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    uv.push(0, 0, u, 0, u, v, 0, v);
    const s = rand();
    color.set(rgb).multiplyScalar(gain * (0.952 + 0.089 * s));
    for (let j = 0; j < 4; j++) {
      cols.push(color.r, color.g, color.b);
      skin.push(kind, s);
    }
  }
  function wall(x, z, degrees, gain = 1) {
    const a = (degrees * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    const pt = (u, y, d) => [x + c * u + s * d, y, z - s * u + c * d];
    function face(l, b, r, t, d, col, k = 0, g = 1) {
      quad(pt(l, b, d), pt(r, b, d), pt(r, t, d), pt(l, t, d), col, g * gain, k);
    }
    function box(l, b, r, t, v, d, col, top = col, g = 1) {
      const p = pt(l, b, d),
        q = pt(r, b, d),
        o = pt(r, t, d),
        m = pt(l, t, d),
        P = pt(l, b, v),
        Q = pt(r, b, v),
        O = pt(r, t, v),
        M = pt(l, t, v);
      quad(p, q, o, m, col, g * gain);
      quad(M, O, o, m, top, g * (gain * 0.38 + 0.684));
      quad(p, q, Q, P, col, g * gain * 0.43);
      quad(P, p, m, M, col, g * gain * (c > 0 ? 0.75 : 0.54));
      quad(q, Q, O, o, col, g * gain * (c > 0 ? 0.56 : 0.84));
      if (v > 0.09 || v < -0.18) quad(Q, P, M, O, col, g * gain * 0.58);
    }
    function text(value, l, b, r, t, v, ink, vertical = false) {
      const canvas = document.createElement('canvas'),
        text = Array.from(value);
      const ratio = (r - l) / (t - b);
      canvas.width = vertical ? 104 : Math.min(2048, Math.round(122 * ratio));
      canvas.height = vertical ? Math.round(104 / ratio) : 122;
      const ctx = canvas.getContext('2d');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = ink;
      ctx.font = '600 ' + (vertical ? 90 : 96) + 'px "PingFang TC","Helvetica Neue",sans-serif';
      if (vertical)
        text.forEach((ch, j) => ctx.fillText(ch, 52, ((j + 0.5) * canvas.height) / text.length, 101));
      else ctx.fillText(value, canvas.width / 2, 63, canvas.width * 0.98);
      const map = new T.CanvasTexture(canvas);
      map.anisotropy = 8;
      map.colorSpace = T.SRGBColorSpace;
      const label = new T.Mesh(
        new T.PlaneGeometry(r - l, t - b),
        new T.MeshBasicMaterial({ map, alphaTest: 0.32 }),
      );
      label.position.set(...pt((l + r) / 2, (t + b) / 2, v));
      label.rotation.y = a;
      group.add(label);
    }
    function glass(l, b, r, t, d, cols = 2, rows = 1, glass = 0x445667, frame = 0x8e9a9e) {
      face(l - 0.04, b - 0.042, r + 0.04, t + 0.04, d, 0x252d33);
      for (let i = 0; i < cols; i++)
        for (let j = 0; j < rows; j++) {
          const u = l + ((r - l) * i) / cols,
            y = b + ((t - b) * j) / rows,
            dx = (r - l) / cols,
            dy = (t - b) / rows;
          face(
            u + 0.026,
            y + 0.018,
            u + dx - 0.026,
            y + dy - 0.028,
            d + 0.025,
            glass,
            1,
            0.68 + rand() * 0.48,
          );
        }
      for (let j = 0; j <= cols; j++) {
        const u = l + ((r - l) * j) / cols;
        face(u - 0.027, b, u + 0.027, t, d + 0.043, frame);
      }
      for (let j = 0; j <= rows; j++) {
        const y = b + ((t - b) * j) / rows;
        face(l, y - 0.031, r, y + 0.031, d + 0.048, frame);
      }
    }
    function rail(l, r, y, d, height = 1.09, glass = false) {
      box(l, y + height - 0.067, r, y + height, d, d + 0.081, 0x514845, 0x827164);
      for (let u = l; u <= r + 0.01; u += glass ? 1.52 : 0.132) {
        if (glass) {
          box(u - 0.027, y, u + 0.027, y + height, d, d + 0.063, 0x454d53);
          face(u + 0.033, y + 0.045, Math.min(u + 1.49, r), y + height - 0.08, d + 0.014, 0x495c5b, 1);
        } else face(u - 0.018, y, u + 0.018, y + height, d + 0.031, 0x535558);
      }
    }
    return { pt, box, face, text, rail, glass };
  }
  const world = wall(0, 0, 0);
  function deck(x, z, x2, z2, y, col, g = 1) {
    quad([x, y, z], [x2, y, z], [x2, y, z2], [x, y, z2], col, g, 2, x2 - x, z2 - z);
  }
  function disc(x, y, z, r, h, col, g = 1, pieces = 12) {
    for (let j = 0; j < pieces; j++) {
      const a = (j * 2 * Math.PI) / pieces,
        b = ((j + 1) * 2 * Math.PI) / pieces;
      const p = [x + r * Math.cos(a), y, z + r * Math.sin(a)],
        q = [x + r * Math.cos(b), y, z + r * Math.sin(b)];
      const t = [p[0], y + h, p[2]],
        u = [q[0], y + h, q[2]];
      quad(p, q, u, t, col, g * (0.58 + 0.19 * Math.cos(a)));
      quad(t, u, [x, y + h, z], [x, y + h, z], col, g);
    }
  }
  function canopy(x, y, z, r, col, g = 1) {
    const p = (a, d, dy) => [x + d * Math.cos(a), y + dy, z + d * Math.sin(a)];
    world.box(x - 0.037, y, x + 0.037, y + 2.76, z - 0.037, z + 0.037, 0x434043);
    disc(x, y + 0.018, z, 0.146, 0.063, 0x33312d, g * 0.36);
    disc(x, y, z, 0.076, 0.93, 0x464144, g);
    disc(x, y + 0.784, z, 0.645, 0.071, 0x7c7772, g);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + 0.28,
        b = a + Math.PI / 4;
      quad(
        p(a, r, 2.24),
        p(b, r, 2.24),
        p(b, 0.049, 2.827),
        p(a, 0.049, 2.827),
        col,
        g * (1 + Math.cos(a) * 0.33),
      );
      quad(p(a, r, 2.109), p(b, r, 2.109), p(b, r, 2.24), p(a, r, 2.24), col, g * 0.55);
      if (i % 2) {
        const X = x + Math.cos(a) * 0.926,
          Z = z + Math.sin(a) * 0.926;
        const w = wall(X, Z, 90 - (a * 180) / Math.PI, g);
        w.box(-0.234, y + 0.4, 0.234, y + 0.473, -0.23, 0.23, 0x34585a, 0x477872);
        w.box(-0.234, y + 0.44, 0.234, y + 0.86, 0.19, 0.245, 0x375b58);
        for (const sx of [-0.2, 0.2])
          for (const sz of [-0.18, 0.18])
            w.box(sx - 0.017, y, sx + 0.017, y + 0.421, sz - 0.017, sz + 0.017, 0x444848);
      }
    }
  }
  return { group, world, wall, quad, deck, disc, canopy, flush, rand };
}
const cream = 0xe0d1b5,
  steel = 0x8d9598,
  sand = 0xd8b991,
  pearl = 0xefece7,
  grey = 0x514d51,
  beige = 0xd6c4b5,
  slate = 0x393a42;

// Lee Woo Sing. One wing runs alongside Residence Road; the second steps up
// along the contour. Bay spacing is 3.18 m. East and west fronts differ.
function wooSing(scene) {
  const { wall, world, quad, deck, disc, canopy, flush, rand } = site(scene, '和聲書院', -54, -322, 0.008);
  const enamel = 0xd5dce3,
    linen = 0xc1b7a7,
    frame = 0xaeb8be,
    ac = 0x768089;
  function bays(w, u, n, top, rows, pitch, dy, sunny = false, offset = 0) {
    const L = u - 0.495 * pitch,
      R = u + (n - 0.51) * pitch;
    w.face(L, top - dy * rows, R, top, offset + 0.015, 0x8b877e);
    for (let j = 0; j < rows; j++) {
      const h = top - dy * j,
        b = h - dy;
      w.box(L, b - 0.028, R, b + 0.15, offset + 0.02, offset + 0.536, 0x75797d, 0x8f949b);
      w.face(L, b + 0.151, R, h - 0.042, offset + 0.026, linen, 4);
      w.face(L, h - 0.68, R, h - 0.022, offset + 0.031, 0x726e65);
      w.face(L, b + 0.149, R, b + 0.295, offset + 0.033, 0x9d8d76);
      for (let i = 0; i < n; i++) {
        const x = u + pitch * i;
        const d = offset + 0.07;
        w.face(x - 1.091, b + 0.78, x + 1.093, h - 0.13, d - 0.021, 0x24292c);
        w.glass(x - 1.048, b + 0.887, x + 0.999, h - 0.17, d, 3, 1, sunny ? 0x50677a : 0x314153, frame);
        w.face(x - 1.038, h - 0.575, x + 0.997, h - 0.536, d + 0.061, 0xc2cccc);
        w.box(x - 1.1, b + 0.797, x + 1.08, b + 0.9, d - 0.01, d + 0.183, 0xc9bcab, 0xede2cb);
        // Return pier, aluminium AC screen and a projecting shade over the glass.
        w.box(x - 1.562, b + 0.048, x - 1.129, h - 0.09, d - 0.03, d + 0.379, 0xaeb5b9, enamel);
        w.box(x - 1.573, b + 0.12, x - 0.664, h - 0.55, d + 0.386, d + 0.457, enamel, 0xeff1eb);
        w.face(x - 1.538, b + 0.211, x - 0.722, h - 0.644, d + 0.46, 0xc8d1d8, 3);
        w.box(x - 0.731, h - 0.17, x + 1.102, h - 0.012, d - 0.02, d + 0.536, 0xe2e2d9, enamel);
        w.face(x - 0.738, h - 0.483, x + 1.101, h - 0.155, d + 0.543, 0xc6d0d8, 4);
        w.face(x - 1.495, h - 0.516, x - 0.753, h - 0.125, d + 0.303, ac, 3);
        w.box(x + 0.991, b + 0.055, x + 1.084, h - 0.042, d - 0.01, d + 0.35, linen);
        if (sunny) {
          quad(
            w.pt(x - 0.678, b + 0.38, d + 0.019),
            w.pt(x + 0.986, b + 0.84, d + 0.019),
            w.pt(x + 0.986, b + 0.87, d + 0.019),
            w.pt(x - 0.678, b + 0.87, d + 0.019),
            0x776757,
            0.79,
          );
        }
      }
    }
  }
  function windowStack(w, l, r, b, t, d, cols, rows) {
    w.glass(l, b, r, t, d, cols, rows, 0x57707d, 0xb2c0c6);
    const step = (t - b) / rows;
    for (let row = 0; row < rows; row++) {
      const h = b + row * step;
      w.face(l, h, r, h + step * 0.41, d + 0.055, 0x94a9ad);
      w.face(l, h + 0.69 * step, r, h + 0.69 * step + 0.049, d + 0.061, 0xadb5bb);
      w.box(l, h - 0.006, r, h + 0.063, d + 0.059, d + 0.18, 0xaebbc0);
    }
    for (let j = 0; j <= cols; j++) {
      const x = l + ((r - l) * j) / cols;
      w.box(x - 0.029, b, x + 0.029, t, d + 0.059, d + 0.182, 0x9aa7a8);
    }
  }
  const north = wall(0, 18, 180, 0.61);
  // The longer tower changes height by four floors at the glazed stair.
  bays(north, 5.313, 13, 122.55, 7, 3.181, 3.001);
  bays(north, 17.998 + 1.619, 9, 137.524, 5, 3.179, 2.995);
  bays(north, 5.313, 4, 125.691, 1, 3.181, 3.13);
  north.box(17.96, 137.494, 47.204, 142.417, -0.051, 0.169, beige);
  north.box(17.922, 122.14, 18.298, 137.49, -0.024, 0.267, 0xd9cbb9);
  north.box(-0.899, 125.694, 18.071, 129.385, -0.095, 0.223, linen, cream);
  north.text('Dorothy and Ti-Hua Koo Building', 0.093, 126.774, 13.67, 127.615, 0.269, '#2e3437');
  north.box(-0.922, 101.01, 0.188, 122.569, -0.043, 0.18, linen);
  windowStack(north, 0.189, 3.775, 101.077, 125.698, 0.138, 4, 8);
  north.box(3.761, 101.264, 3.917, 125.694, 0.089, 0.322, 0xb7ad9f);
  for (let i = 0; i < 13; i++) {
    const l = 4.31 + 3.238 * i;
    north.glass(l, 97.69, l + 2.285, 100.342, 0.132, 2, 1, 0x526777);
    north.face(l - 0.144, 100.34, l + 2.41, 100.47, 0.228, steel);
  }
  north.box(4.06, 100.691, 47.06, 101.362, 0.024, 0.293, 0xb7aa96, 0xe2e6dc);
  const shortEnd = wall(0.95, 0, 90, 1.12);
  shortEnd.box(-30.722, 105.04, -18.017, 129.388, -0.023, 0.085, 0xd8b798, 0xe8d6c6);
  shortEnd.box(-25.14, 107.716, -23.209, 127.33, 0.076, 0.414, 0x675e5c);
  shortEnd.face(-25.044, 107.828, -24.087, 127.25, 0.423, 0x485661, 1);
  shortEnd.face(-24.064, 107.828, -23.184, 127.25, 0.424, 0x52505a);
  for (let j = 0; j < 8; j++) {
    const y = 105.178 + 2.97 * j;
    shortEnd.face(-30.714, y, -25.15, y + 0.018, 0.096, 0xb89c7e);
    shortEnd.face(-23.207, y, -18.03, y + 0.019, 0.097, 0xaf937b);
    shortEnd.face(-24.941, y - 0.27, -24.154, y + 0.13, 0.433, steel);
  }
  shortEnd.text('顧鐵華費肇芬伉儷樓', -21.16, 119.46, -20.31, 127.331, 0.114, '#223938', true);
  flush('stepped hostel and stair glazing');

  // The far end of this wing turns north into the slope.
  const west = wall(0.193, 0, -90, 0.655),
    east = wall(12.647, 0, 90, 1.043);
  bays(west, -43.225, 13, 125.613, 7, 3.186, 2.788, false, 0.089);
  bays(east, -1.645, 15, 125.925, 7, 3.191, 2.812, true, 0.274);
  west.box(-44.731, 125.514, 3.257, 129.41, -0.061, 0.264, linen, cream);
  east.box(-3.28, 125.922, 44.746, 129.403, -0.411, 0.224, linen, cream);
  west.box(-3.754, 105.211, 2.854, 105.82, -0.094, 0.269, cream);
  windowStack(west, -2.71, 2.923, 106.076, 125.504, 0.209, 4, 7);
  west.box(-3.83, 114.27, -2.86, 118.695, 0.23, 0.532, 0x594945);
  bays(west, -30.475, 8, 104.814, 1, 3.179, 2.879, false, 0.1);
  bays(west, -30.474, 2, 100.778, 2, 3.179, 3.49, false, 0.171);
  bays(west, -30.472, 8, 92.675, 1, 3.179, 3.02, false, 0.092);
  for (let i = 0; i < 2; i++) {
    const x = -24.91 + i * 9.605;
    windowStack(west, x, x + 8.643, 93.684, 99.977, 0.213, 6, 2);
    west.box(x - 0.418, 93.184, x, 100.586, 0.21, 0.427, linen);
  }
  west.box(-32.09, 93.106, -4.311, 93.565, 0.11, 0.49, cream);
  west.box(-32.09, 100.01, -4.311, 100.563, 0.126, 0.495, cream);
  const last = wall(-8.911, 0, -90, 0.75);
  for (let j = 0; j < 3; j++) {
    for (let i = 0; i < 2; i++) {
      const z = -43.845 + i * 4.24,
        y = 90.925 + j * 4.05;
      last.glass(z, y, z + 3.43, y + 2.28, 0.104, 4, 2, 0x596678);
    }
  }
  const end = wall(0, 3.3, 0, 1.15);
  end.box(0.29, 105.54, 12.341, 129.406, -0.062, 0.197, 0xdac2a3, 0xe8d6bd);
  windowStack(end, 1.317, 11.322, 105.93, 125.655, 0.257, 7, 7);
  end.box(5.815, 114.059, 7.107, 127.334, 0.181, 0.973, 0xad917f, cream);
  end.face(6.229, 114.121, 6.969, 127.146, 0.989, 0x566471, 1);
  end.text('Lee Woo Sing College', 1.781, 127.919, 11.027, 128.619, 0.229, '#53483c');
  // Recesses at street level.
  for (let i = 0; i < 4; i++) {
    const z = -2.893 + i * 3.22;
    east.glass(z, 100.867, z + 2.4, 103.174, 0.228, 2, 1, 0x536575);
    east.face(z, 102.501, z + 2.4, 102.577, 0.325, steel);
  }
  flush('roadside wing and glazed podium');

  // The low connection between the two wings opens onto the circular drive.
  const lodge = wall(-8.05, 0, -90, 0.64);
  windowStack(lodge, -3.28, 17.97, 100.883, 104.849, 0.153, 16, 1);
  const door = wall(1.576, 0, 90, 1.02);
  door.box(-18.052, 101.05, -3.33, 105.637, -0.272, 0.022, 0x96a5a3);
  windowStack(door, -17.98, -3.382, 101.12, 105.56, 0.04, 8, 1);
  door.box(-17.994, 104.124, -3.419, 105.689, 0.218, 0.311, 0xa2b6b1, 0xd8daca);
  for (let i = 0; i <= 8; i++) {
    const u = -17.99 + 1.811 * i;
    door.box(u - 0.029, 104.138, u + 0.028, 105.678, 0.305, 0.417, 0xbcbdb5, 0xd6d7d3);
  }
  door.box(-14.784, 103.877, -6.119, 104.153, 0.358, 3.728, 0xb9b9b0, 0xd3d5d1);
  door.box(-14.795, 104.101, -6.11, 104.192, 3.707, 3.758, 0xd9dbd5);
  for (const u of [-14.577, -6.324]) door.box(u - 0.048, 101.07, u + 0.048, 104.023, 3.324, 3.422, steel);
  door.box(-15.199, 104.217, -5.692, 105.243, 0.414, 0.452, 0xb8d0c9);
  door.text('和 聲 書 院   Lee Woo Sing College', -15.118, 104.367, -5.879, 105.083, 0.466, '#152e43');
  door.box(-15.782, 101.041, -6.18, 101.174, 0.089, 4.11, 0xb1a797, 0xaaa198);
  // Granite drive, garden lobby, deep fascia returns and a glazed entrance.
  const air = wall(1.52, 0, 90, 0.91);
  air.glass(-17.796, 101.255, -3.51, 104.086, 0.734, 9, 1, 0x3b5157, 0xbac2c8);
  air.face(-17.88, 101.112, -3.38, 101.399, 0.811, 0x85918c);
  for (let j = 0; j < 9; j++) {
    const x = -17.921 + j * 1.61;
    air.face(x, 103.63, x + 1.532, 103.781, 0.821, 0x879697);
    air.box(x - 0.047, 101.21, x + 0.05, 104.134, 0.756, 0.938, 0x9ca9aa);
  }
  air.box(-17.858, 101.158, -14.803, 103.965, 0.93, 1.17, 0x545661, 0x656769);
  air.text('和聲書院', -17.55, 102.291, -14.976, 102.822, 1.195, '#f2d39f');
  air.glass(-12.773, 101.202, -7.401, 103.914, 0.921, 4, 1, 0x405f68, 0xd5dbd6);
  for (let i = 0; i < 5; i++) {
    const u = -12.734 + i * 1.324;
    air.box(u - 0.048, 101.142, u + 0.046, 103.884, 0.985, 1.085, 0xaeb8b6);
  }
  for (const u of [-10.178, -9.918, -11.478, -8.682])
    air.box(u - 0.021, 102.012, u + 0.027, 102.728, 1.102, 1.178, 0xdedcd1);
  air.face(-12.757, 101.279, -7.441, 101.421, 1.097, 0xa9adad);
  air.box(-17.93, 101.028, -3.4, 101.207, 0.215, 4.227, 0xb1a89e);
  air.box(-21.649, 100.96, -17.971, 104.017, -0.826, 0.238, 0xa78b75, 0xc6ad9d);
  air.glass(-21.44, 101.337, -18.123, 103.864, 0.341, 3, 1, 0x3b4e50);
  air.box(-22.084, 100.964, -21.659, 104.28, -0.522, 0.414, 0x857568);
  air.box(-22.089, 103.951, -17.867, 104.456, -0.846, 0.414, 0xbca590);
  air.box(-18.53, 104.052, -18.03, 105.681, -0.905, 0.206, 0xbb9c85);
  for (let i = 0; i < 7; i++)
    air.box(-17.912, 101.372 + 0.381 * i, -14.776, 101.384 + 0.381 * i, 1.174, 1.19, 0x484852);
  air.rail(-21.51, -18.683, 101.173, 1.799, 1.014, true);
  const arch = wall(0, 3.361, 0, 0.74);
  arch.glass(2.868, 101.104, 12.126, 105.644, 0.261, 8, 2, 0x52636a);
  arch.box(2.71, 104.768, 12.418, 105.758, 0.327, 0.418, 0xcebaa6);
  deck(1.258, 3.377, 13.049, 25.317, 101.18, 0xb3a496, 0.937);
  deck(4.997, 4.043, 10.736, 23.918, 101.203, 0xbbab9c, 0.856);
  world.box(2.279, 101.098, 5.634, 101.236, 7.613, 12.707, 0x737370, 0x545457);
  for (let i = 0; i < 12; i++) {
    const x = 5.721 + i * 0.606;
    if (i < 4 || i > 9) world.box(x, 101.183, x + 0.224, 101.214, 7.119, 14.726, 0xc7b18f);
  }
  const lobbyGarden = wall(-8.096, 0, -90, 0.849);
  lobbyGarden.glass(0.868, 100.91, 17.895, 104.347, 0.125, 14, 1, 0x4a5e5d);
  lobbyGarden.glass(6.13, 100.99, 12.714, 103.581, 0.204, 4, 1, 0x405451, 0xc5c6b7);
  lobbyGarden.box(5.94, 103.508, 12.921, 103.759, 0.257, 2.17, 0x719183, 0xacc9bd);
  for (const t of [6.077, 12.681])
    lobbyGarden.box(t - 0.043, 100.801, t + 0.047, 103.52, 1.862, 1.954, steel);

  // Courtyard deck, parasols and individually framed seats.
  deck(-33.51, 3.751, -8.22, 17.916, 100.878, 0xad8879, 0.58);
  quad(
    [-32.81, 100.878, 3.758],
    [-8.391, 100.878, -2.531],
    [-8.21, 100.878, 3.765],
    [-33.422, 100.878, 3.765],
    0x9c8080,
    0.57,
    2,
    24,
    6,
  );
  for (const [x, z] of [
    [-26.4, 12.14],
    [-26.7, 7.94],
    [-22.82, 7.82],
    [-22.76, 12.04],
    [-14.31, 14.34],
    [-14.13, 10.22],
  ]) {
    canopy(x, 100.882, z, 1.757, rand() > 0.5 ? 0x116b59 : 0x14725e, 0.86);
  }
  const edge = wall(-33.871, 0, -90, 0.66);
  edge.rail(3.791, 17.751, 100.897, 0.055, 1.02, true);
  windowStack(edge, 3.592, 17.913, 94.229, 99.398, 0.129, 11, 2);
  edge.box(3.392, 99.915, 17.95, 100.9, 0.023, 0.14, linen);
  const garden = wall(-33.811, 2.313, 180 + 15.07, 0.68);
  garden.rail(-25.793, 0.302, 100.865, 0.043, 1.04, true);
  windowStack(garden, -25.583, -0.021, 94.399, 99.891, 0.181, 20, 2);
  garden.box(-25.622, 99.791, 0.096, 100.917, -0.31, 0.193, linen);
  garden.box(-25.946, 94.21, 0.049, 100.918, -0.76, 0.097, 0x5a5d66, 0x807975);
  garden.box(-34.02, 99.912, -25.606, 100.913, -0.411, 0.277, 0x92877e, steel);
  windowStack(garden, -33.85, -25.548, 94.179, 99.89, 0.241, 7, 2);
  garden.box(-33.943, 93.869, 0.016, 94.346, -0.42, 0.335, 0x877865, 0x938c7f);
  for (let i = 0; i < 4; i++) {
    const x = -5.27 - i * 6.451;
    garden.box(x - 0.205, 92.58, x + 0.205, 100.861, 0.011, 0.275, 0x898a86);
  }
  // Low clipped hedge outside the glass lobby and planters by the rail.
  for (const [x, z, dx, dz] of [
    [-17.48, 3.561, 7.718, 0.89],
    [-32.684, 5.683, 1.03, 7.291],
    [-20.182, 15.748, 2.696, 0.862],
  ]) {
    world.box(x, 100.86, x + dx, 101.288, z, z + dz, 0x95877c, 0x544742);
    for (let i = 0; i < 65; i++) {
      const u = x + dx * rand(),
        v = z + dz * rand();
      const tone = rand() > 0.4 ? 0x415238 : 0x4c693d;
      for (let j = 0; j < 7; j++) {
        const a = rand() * 6.28,
          k = 0.129 + rand() * 0.171,
          y = 101.379 + rand() * 0.24;
        const c = Math.cos(a) * k,
          s = Math.sin(a) * k;
        quad(
          [u - c, y - 0.142, v - s],
          [u + c * 0.69, y - 0.115, v + s * 0.69],
          [u + c, y + 0.15, v + s],
          [u - c * 0.87, y + 0.144, v - s * 0.87],
          tone,
          0.4 + 0.66 * rand(),
          6,
        );
      }
    }
  }
  flush('Anita Leung Fung Yee Lobby and courtyard');
  // Exterior of the stepped wing. The survey's thirteen rows rise over the
  // western 29.2 m, while only eight rows continue to the entrance end.
  const hillside = wall(0, 30.727, 0, 1.032);
  const mount = 0xd8bf9f;
  function southRun(L, R, count, top, rows, parapet) {
    const step = (R - L) / count;
    const first = top - 3 * rows;
    hillside.box(L, first - 0.66, R, parapet, -0.123, 0.053, mount, cream);
    hillside.box(L, top - 0.012, R, parapet, 0.046, 0.193, sand, cream);
    hillside.box(L - 0.035, parapet - 0.101, R + 0.035, parapet + 0.012, -0.211, 0.267, 0xc3ac94, 0xd6cec0);
    for (let k = 0; k < count; k++) {
      const l = L + k * step,
        r = l + step,
        x = l + step * 0.5;
      hillside.face(l + 0.014, top + 0.016, r - 0.014, parapet - 0.113, 0.201, 0xdac3a8, 0, 0.994);
      for (let j = 0; j < rows; j++) {
        const y = top - 3 * j;
        hillside.face(l, y - 2.963, r, y - 0.016, 0.091, 0xd7b892, 4);
        hillside.face(l, y - 2.2, r, y - 0.146, 0.112, 0x846d58);
        hillside.box(l - 0.012, y - 0.182, r + 0.012, y - 0.008, 0.116, 0.668, 0x817364, 0xaa9786);
        hillside.box(l, y - 0.313, r, y - 0.191, 0.541, 0.714, 0xb0a294, 0xd7cbbb);
        const u = l + 0.114,
          v = r - 0.781;
        hillside.glass(
          u,
          y - 2.086,
          v,
          y - 0.407,
          0.153,
          3,
          1,
          rand() > 0.25 ? 0x4d5d65 : 0x706d62,
          0xc3b8a9,
        );
        hillside.face(u, y - 0.848, v, y - 0.804, 0.218, 0xaca699);
        hillside.box(u - 0.129, y - 2.188, v + 0.043, y - 2.044, 0.082, 0.381, 0xdfc6a6, cream);
        for (const edge of [u - 0.056, v + 0.035])
          hillside.box(edge - 0.044, y - 2.122, edge + 0.046, y - 0.233, 0.128, 0.344, 0xc9b298, 0xe7d9ca);
        // The white ventilation blade projects beyond the darker window frame.
        hillside.box(r - 0.771, y - 2.951, r - 0.065, y - 0.194, 0.135, 0.558, 0xacafa9, enamel);
        hillside.box(r - 0.808, y - 2.991, r + 0.034, y - 0.542, 0.512, 0.746, 0xdce1e5, 0xf2efe5);
        hillside.face(r - 0.768, y - 2.932, r - 0.019, y - 0.604, 0.752, 0xc0c8cd, 3);
        for (let j = 0; j < 6; j++) {
          const u = r - 0.732 + j * 0.131;
          hillside.face(u, y - 2.93, u + 0.021, y - 0.619, 0.76, 0xe5eaeb);
        }
        hillside.face(r - 0.776, y - 0.533, r - 0.043, y - 0.239, 0.583, ac, 3);
        hillside.box(l + 0.071, y - 0.367, v + 0.064, y - 0.195, 0.38, 0.85, enamel, 0xf3ece2);
        hillside.box(l + 0.071, y - 0.598, v + 0.064, y - 0.37, 0.806, 0.854, 0xd3d7d4);
        // Narrow steel guard in front of the lower sash.
        for (const height of [y - 1.83, y - 1.519])
          hillside.face(u, height, v, height + 0.026, 0.37, 0x777473);
      }
      hillside.glass(l + 0.267, first - 3.735, r - 0.274, first - 0.726, 0.084, 3, 1, 0x52545a);
    }
    hillside.box(L, first - 0.481, R, first + 0.034, -0.211, 0.672, 0xb99d7a, 0xb9ac9a);
  }
  southRun(-47.233, -18.024, 9, 140.983, 13, 142.407);
  southRun(-18.019, 0.955, 6, 125.993, 8, 129.371);
  const liftOuter = wall(0, 30.209, 0, 0.966);
  liftOuter.box(-24.935, 142.257, -18.012, 144.358, -0.124, 0.135, 0xd8bc9c, cream);
  liftOuter.box(-24.985, 144.351, -17.997, 144.465, -0.218, 0.195, 0xc9b59c, 0xe8dfd3);
  // Survey coordinates place the narrow stair windows at z=24.45 on
  // the west end and x=6.32 on the northern return of the other wing.
  function shaft(w, l, r, m, b, t, base, yaw) {
    w.box(l, b, r, t, -0.261, 0.071, 0xc8b195, 0xd1c6ba);
    w.box(l - 0.016, t - 0.14, r + 0.019, t + 0.025, -0.18, 0.192, 0xc8baa8, cream);
    const end = t - (yaw ? 0.14 : 1.8);
    w.box(m - 1.054, base, m + 1.073, end, 0.042, 0.563, 0x5c4b49, 0x827271);
    w.face(m - 0.992, base + 0.057, m - 0.012, end - 0.031, 0.579, 0x222732);
    w.face(m + 0.025, base + 0.061, m + 1.003, end - 0.01, 0.588, 0x594c4c);
    for (let y = base + 0.094; y < end - 0.64; y += yaw ? 3 : 2.804) {
      const h = Math.min(end - 0.081, y + 2.291);
      w.glass(m - 0.901, y, m - 0.117, h, 0.592, 1, 1, 0x324451, 0x55535b);
      w.face(m + 0.091, y + 0.273, m + 0.961, Math.min(y + 0.314, end), 0.59, 0x372f2f);
      for (const [left, right] of [
        [l, m - 1.055],
        [m + 1.082, r],
      ]) {
        w.face(left, y - 0.028, right, y, 0.083, 0x957e65);
        for (const u of [left + 0.205, right - 0.206])
          w.face(u - 0.034, y + 0.17, u + 0.035, y + 0.245, 0.084, 0x989692);
      }
    }
    w.box(m - 1.096, base - 0.061, m + 1.109, base + 0.051, 0.139, 0.584, 0x433d40, steel);
    w.box(m - 1.09, end - 0.082, m + 1.105, end + 0.082, 0.233, 0.616, 0x665951, steel);
  }
  shaft(wall(-47.239, 0, -90, 0.593), 17.954, 30.78, 24.476, 100.944, 142.39, 105.14, true);
  shaft(wall(0, -44.835, 180, 0.66), -12.733, 0.049, -6.349, 101.422, 129.39, 105.619, false);
  const stepEnd = wall(-18.017, 0, 90, 1.064);
  stepEnd.box(-30.736, 129.38, -17.971, 142.368, -0.037, 0.124, 0xd3b798, cream);
  stepEnd.box(-30.216, 142.28, -17.966, 144.385, -0.074, 0.106, mount, cream);
  stepEnd.box(-25.206, 129.378, -23.092, 142.39, -0.043, 0.355, 0x856f62, steel);
  windowStack(stepEnd, -25.12, -24.084, 129.435, 142.267, 0.385, 1, 4);
  for (let y = 130.82; y < 143; y += 3)
    for (const [l, r] of [
      [-30.72, -25.22],
      [-23.09, -18.02],
    ])
      stepEnd.face(l, y, r, y + 0.029, 0.138, 0xa68d78);
  // Return of the hillside podium immediately below the northern stair.
  const plinth = wall(0, -46.81, 180, 0.719);
  plinth.box(-12.179, 97.19, 8.982, 101.814, -0.36, 0.074, 0xa48d77, 0xd1c7b9);
  plinth.box(-12.23, 101.581, 9.026, 102.043, -0.35, 0.288, 0xb69f86, 0xb3a597);
  for (let j = 0; j < 7; j++) {
    const x = -11.91 + j * 2.968;
    plinth.glass(x, 98.244, x + 2.298, 99.897, 0.128, 3, 1, 0x495b68);
    plinth.box(x - 0.042, 98.126, x + 2.36, 98.238, 0.094, 0.379, 0x877a70, 0xb6b2ad);
  }
  const vents = wall(-9.01, 0, -90, 0.621);
  vents.box(-46.658, 91.355, -34.23, 101.91, -0.16, 0.026, 0x827463);
  for (let j = 0; j < 3; j++) {
    const y = 91.05 + j * 3.42;
    for (let i = 0; i < 3; i++)
      vents.glass(-46.438 + i * 4.01, y, -42.864 + i * 4.01, y + 2.138, 0.08, 4, 1, 0x3c505f);
    vents.box(-46.581, y + 2.164, -34.226, y + 2.4, 0.047, 0.324, 0x9d8f80, 0xc3baac);
  }
  vents.box(-46.61, 101.926, -34.222, 102.117, -0.075, 0.172, 0xbeab97, cream);
  flush('hillside bays, three stair returns and lower wing');
  // The academic podium stands on concrete trestles over a steep slope.
  // Rectified planes at 80, 85, 90 and 93 m locate each return. Preserve
  // the rock beneath them and give the shallow survey recess actual depth.
  function trestle(w, l, r, y, t, N, diagonal = true) {
    const shade = 0x4c5863;
    const stone = 0x958d84;
    w.face(l, y, r, t, 0.142, shade, 4, 0.849);
    for (const h of [y + (t - y) * 0.23, y + (t - y) * 0.73]) {
      w.box(l, h - 0.272, r, h + 0.172, 0.121, 0.236, 0x636674, 0x787e7b, 0.757);
      w.face(l, h + 0.189, r, h + 0.923, 0.154, 0x394556, 3, 0.848);
      w.box(l, h + 0.937, r, h + 1.126, 0.173, 0.259, 0x586270, 0x888884, 0.802);
    }
    for (let i = 0; i < N; i++) {
      const x = l + ((r - l) * i) / N;
      const dx = (r - l) / N;
      w.box(x + 0.482, y, x + 0.593, t, 0.144, 0.241, 0x677078, 0x757777, 0.71);
      if (diagonal) {
        const a = i % 2 ? x + 0.059 : x + dx - 0.053,
          b = i % 2 ? x + dx - 0.048 : x + 0.061;
        const q = (x0, y0, d) => w.pt(x0, y0, d);
        const M = (y + t) * 0.5;
        quad(
          q(a, t, 0.476),
          q(a, t - 0.64, 0.476),
          q(b, M - 0.31, 0.476),
          q(b, M + 0.34, 0.476),
          0x716c69,
          0.585,
        );
        quad(q(a, t, 0.476), q(a, t, 0.271), q(b, M + 0.34, 0.271), q(b, M + 0.34, 0.476), 0xb3a99a, 0.69);
        quad(
          q(b, M + 0.34, 0.465),
          q(b, M - 0.32, 0.465),
          q(a, y, 0.465),
          q(a, y + 0.627, 0.465),
          0x706868,
          0.586,
        );
      }
      w.box(x - 0.263, y, x + 0.263, t, 0.108, 0.691, stone, cream, 0.793);
    }
    w.box(r - 0.268, y, r + 0.225, t, 0.108, 0.691, stone, cream, 0.836);
    w.box(l - 0.237, t - 0.69, r + 0.211, t, 0.122, 0.689, 0xaca393, stone, 0.749);
    w.box(
      l - 0.198,
      (y + t) * 0.5 - 0.351,
      r + 0.268,
      (y + t) * 0.5 + 0.368,
      0.128,
      0.571,
      0x948e82,
      stone,
      0.766,
    );
    w.box(l - 0.203, y, r + 0.214, y + 0.557, 0.122, 0.632, 0x8c867f, stone, 0.794);
  }
  trestle(wall(-34.031, 0, -90, 0.629), 3.035, 17.833, 76.36, 92.524, 2);
  trestle(wall(-47.267, 0, -90, 0.58), 18.269, 30.533, 84.2, 100.975, 2);
  trestle(wall(0, 17.986, 180, 0.63), 34.281, 46.976, 85.6, 97.369, 2);
  trestle(wall(-0.007, 0, -90, 0.62), -34.47, -5.053, 78.023, 88.701, 4, false);
  trestle(garden, -25.323, -0.04, 75.467, 92.79, 4);
  const under = wall(-34.01, 0, -90, 0.652);
  under.box(2.971, 92.626, 17.921, 94.281, -0.072, 0.261, 0x938c83, 0xaaa08e);
  under.glass(3.327, 92.893, 17.634, 94.014, 0.287, 17, 1, 0x374754, 0x919492);
  garden.box(-25.793, 92.675, 0.204, 93.989, -0.122, 0.287, 0x928c82);
  garden.glass(-25.404, 92.947, -0.18, 93.822, 0.301, 28, 1, 0x3f4e56);
  // Recessed band over the plant room and its upper rail.
  const fascia = wall(-0.027, 0, -90, 0.725);
  fascia.box(-44.664, 101.911, -32.221, 105.735, -0.118, 0.115, 0xc1b59e);
  fascia.glass(-44.421, 102.581, -32.604, 104.735, 0.151, 10, 1, 0x44525b);
  fascia.box(-44.622, 104.783, -32.446, 105.48, 0.143, 0.556, 0x9a8d79, 0xe4d0b7);
  vents.box(-46.617, 86.327, -34.288, 90.966, -0.391, 0.12, 0xa99882, 0xc7bdb1);
  vents.rail(-46.498, -34.356, 102.09, 0.031, 0.998);
  for (let i = 0; i < 5; i++) {
    const u = -43.314 + 1.86 * i;
    world.box(-8.575, 101.091, -7.15, 102.069, u, u + 1.283, 0x868989, 0x9e9997);
    disc(-7.939, 102.071, u + 0.627, 0.441, 0.057, 0x5b5d5f, 0.826);
  }
  flush('hillside podium and bracing');
}

// Wu Yee Sun: 12.7 degree site rotation, two asymmetric hostel towers,
// green bridge, amphitheatre, deck, white stepped house and gymnasium.
function yeeSun(scene) {
  const { wall, world, quad, deck, disc, canopy, flush, rand } = site(
    scene,
    '伍宜孫書院',
    -232,
    -295,
    0.2197,
  );
  const green = 0x5a915c,
    brown = 0x514c52,
    mid = 0x6c6262,
    metal = 0x444750;
  function outer(w, left, right) {
    const c0 = left + 1.495;
    w.face(left - 0.14, 113.49, right + 0.14, 136.679, 0.026, slate);
    w.box(left - 0.164, 136.362, right + 0.177, 136.627, 0.091, 1.171, 0xafafb3, 0xc8c6c3);
    w.box(left - 0.165, 136.662, right + 0.178, 136.807, 0.107, 1.112, 0x595f62);
    for (let i = 0; i < 7; i++) {
      const u = c0 + i * 2.996;
      for (const side of [-1, 1]) {
        const a = (side * Math.PI) / 6;
        const at = (x, y, depth) =>
          w.pt(
            u + 0.747 * side + Math.cos(a) * x + Math.sin(a) * depth,
            y,
            0.481 - x * Math.sin(a) + Math.cos(a) * depth,
          );
        const pane = (l, b, r, t, d, col, k = 0, g = 1) =>
          quad(at(l, b, d), at(r, b, d), at(r, t, d), at(l, t, d), col, g * (side > 0 ? 0.535 : 0.88), k);
        for (let j = 0; j < 7; j++) {
          const h = 136.213 - j * 3.291,
            b = h - 3.289;
          pane(-0.871, b, 0.871, h, 0.006, side < 0 ? 0xd8d6d1 : 0xdbdad8, 4);
          const m = -side * 0.302,
            W = side > 0 ? 0.394 : 0.493;
          pane(m - W - 0.066, b + 0.81, m + W + 0.066, h - 0.829, 0.031, 0x686971);
          pane(m - W, b + 0.887, m + W, h - 0.892, 0.055, 0x455260, 1, 0.836);
          pane(m - W, h - 1.315, m + W, h - 1.265, 0.062, 0xa6aabd);
          pane(m - W - 0.071, b + 0.803, m + W + 0.077, b + 0.871, 0.104, 0xb6b6b8);
          pane(-0.861, h - 0.078, 0.861, h, 0.057, 0xa7a4a2);
          quad(
            at(-0.864, h, 0.001),
            at(0.864, h, 0.001),
            at(0.864, h, 0.113),
            at(-0.864, h, 0.113),
            0xddddda,
            0.84,
          );
        }
      }
    }
    w.box(left - 0.28, 113.071, left - 0.024, 136.79, 0.117, 0.961, brown, mid);
    w.box(right + 0.009, 113.071, right + 0.235, 136.79, 0.117, 0.961, brown, mid);
  }
  const inside = wall(-18.614, 0, 90, 0.89),
    outside = wall(-30.233, 0, -90, 0.65);
  outer(inside, -10.451, 10.495);
  outer(outside, -11.151, 9.824);
  function upper(w, l, r, n) {
    w.face(l, 137.361, r, 139.912, 0.046, 0x242632);
    w.glass(l + 0.066, 137.57, r - 0.066, 139.638, 0.061, n, 1, 0x373f45);
    w.box(l - 0.079, 139.771, r + 0.079, 144.538, 0.062, 0.137, brown, mid);
    w.box(l - 0.17, 144.429, r + 0.17, 144.628, 0.061, 0.241, 0x7c7370, 0xa19a93);
    for (let j = 0; j <= n; j++) {
      const x = l + ((r - l) * j) / n;
      w.box(x - 0.057, 137.454, x + 0.061, 139.8, 0.022, 0.312, mid);
      w.face(x, 139.818, x + 0.017, 144.426, 0.154, 0x443e44);
    }
    w.box(l, 137.301, r, 137.458, 0.038, 0.377, grey, beige);
    for (const y of [140.456, 141.42, 142.411, 143.412]) w.face(l, y, r, y + 0.015, 0.15, 0x413e43);
  }
  upper(inside, -16.413, 10.718, 5);
  upper(outside, -13.415, 16.929, 8);
  upper(wall(26.483, 0, 90, 0.918), -15.4, 18.591, 9);
  upper(wall(14.336, 0, -90, 0.689), -22.464, 16.974, 9);
  for (let i = 0; i < 7; i++) {
    const y = 115.18 + i * 3.29;
    outside.glass(12.016, y - 0.699, 12.965, y + 0.676, 0.062, 1, 1, 0x35444b);

    const nw = wall(-22.988, 0, 90, 0.691);
    nw.glass(12.247, y - 0.709, 13.451, y + 0.651, 0.113, 2, 1, 0x374044);
    for (const x of [-13.12, 15.86]) {
      outside.glass(x - 0.521, y - 0.874, x + 0.52, y + 0.813, 0.13, 2, 1, 0x35444b);
      outside.face(x - 0.55, y + 0.85, x + 0.565, y + 2.35, 0.154, 0x838289);
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -9.72 + i * 4.8;
    outside.glass(x, 110.241, x + 3.45, 111.72, 0.095, 4);
    inside.glass(x, 110.241, x + 3.45, 111.72, 0.135, 4);
  }
  // Alternating step-back laundry balconies on both towers, as seen from the harbour.
  for (const [u, z, sign] of [
    [-30.229, -20.318, -1],
    [26.494, -32.483, 1],
  ]) {
    const w = wall(0, z, 180, 0.67);
    const l0 = -u + (sign < 0 ? -7.242 : 0);
    w.box(l0, 108.837, l0 + 7.18, 137.681, 0.035, 0.127, brown, mid);
    w.box(l0 - 0.071, 137.704, l0 + 7.24, 139.904, 0.004, 0.142, 0x6e6767, grey);
    w.box(l0 - 0.04, 139.915, l0 + 7.22, 144.584, 0.035, 0.141, brown, steel);
    for (let side = 0; side < 2; side++) {
      const l = l0 + 0.129 + side * 3.475;
      const x = l + 3.359;
      for (let i = 0; i < 8; i++) {
        const h = 137.313 - i * 3.286;
        const open = (i + side + (sign < 0 ? 1 : 0)) % 2 === 0;
        if (!open) {
          w.face(l + 0.028, h - 3.329, x - 0.084, h - 0.051, 0.192, i > 3 ? 0x679761 : 0x4f8a6a, 5);
          w.face(l + 0.081, h - 3.232, x - 0.152, h - 3.109, 0.205, 0x8aba84);
        } else {
          w.glass(l + 0.079, h - 3.21, x - 0.136, h - 0.22, 0.207, 4, 1, 0x283238, 0x484c53);
          w.box(l - 0.057, h - 3.34, x + 0.009, h - 2.691, 0.159, 0.741, brown, grey);
          w.rail(l + 0.048, x - 0.1, h - 2.684, 0.651, 0.529);
        }
      }
    }
  }
  flush('staggered balconies and folded bay windows');
  // A double-sided, three-storey green bridge above the recessed entrance.
  const outerLink = wall(0, 21.912, 0, 0.914),
    innerLink = wall(0, 10.332, 180, 0.76);
  function link(w, left, bays, total, deep, stair) {
    const right = left + bays * 3.003;
    w.face(left, deep ? 108.891 : 114.991, right, 125.115, 0.061, green, 4);
    w.box(left, 124.468, right, 125.147, 0.051, 0.34, 0x79ad65, 0x9baea2);
    for (let j = 0; j < total; j++) {
      const h = 123.99 - j * 3.288;
      const bottom = j === 3 ? h - 2.769 : h - 1.982;
      w.face(left, bottom - 0.386, right, h + 0.026, 0.078, j === 3 ? 0x739f63 : 0x6e9861, 4);
      for (let i = 0; i < bays; i++) {
        const x = left + (i + 0.5) * 3.003,
          y = h - 0.281;
        w.glass(x - 1.004, bottom, x + 1.001, y, 0.133, 3, 1, 0x3d4c56, 0x75848c);
        w.face(x - 1.01, y - 0.475, x + 1.011, y - 0.421, 0.211, 0x869598);
        w.box(x - 1.081, bottom - 0.076, x + 1.083, bottom - 0.015, 0.097, 0.325, 0x86a778, 0x9bb28c);
      }
      w.box(left, h + 0.076, right, h + 0.173, 0.115, 0.553, 0xafb9a9, 0xe0e6dc);
      w.face(left, h - 0.044, right, h + 0.081, 0.51, 0xa7b3ab);
    }
    for (let i = 0; i <= bays; i++) {
      const u = left + i * 3.003;
      if (i % 2 === 0 || i === bays)
        w.box(u - 0.058, deep ? 109.266 : 114.884, u + 0.051, 124.656, 0.065, 0.293, 0x668c56, 0x98ad95);
    }
    if (stair)
      for (const u of [left - 2.831, right + 0.126]) {
        for (let j = 0; j < 3; j++) {
          w.glass(u, 115.21 + j * 3.29, u + 2.596, 117.407 + j * 3.29, 0.159, 3, 1, 0x293a3e, 0x3f5956);
          w.rail(u, u + 2.591, 115.283 + j * 3.29, 0.38, 0.829);
        }
      }
  }
  link(outerLink, -18.635, 11, 4, true, false);
  link(innerLink, -11.23, 9, 3, false, true);
  const base = wall(0, 10.303, 180, 0.73);
  base.box(-14.264, 112.641, 18.595, 114.831, 0.048, 0.493, 0x45825b);
  base.box(-14.264, 112.47, 18.595, 112.679, 0.067, 0.528, grey);
  base.face(-14.23, 107.768, 18.514, 112.482, 0.162, slate);
  base.glass(-14.123, 108.069, 18.434, 112.426, 0.223, 28, 1, 0x324044, 0x374349);
  base.box(-14.202, 108.339, 18.371, 110.542, 0.277, 0.614, 0x548460, 0x83aa69);
  for (const u of [-14, -8.221, -2.474, 6.625, 12.47, 18.252])
    base.box(u - 0.219, 106.149, u + 0.248, 112.559, 0.232, 0.876, brown);
  const lobby = wall(0, 20.472, 0, 0.61);
  lobby.glass(-17.411, 101.292, 13.661, 108.558, 0.147, 28, 2, 0x324242, 0x646569);
  lobby.box(-17.511, 104.016, 13.644, 105.131, 0.041, 0.344, 0x506d5f);
  for (const u of [-17.323, -12.091, -6.924, 0.722, 6.252, 11.87])
    lobby.box(u - 0.303, 101.175, u + 0.293, 108.721, 0.265, 1.062, brown);
  lobby.glass(-5.19, 101.296, -0.988, 103.793, 0.383, 4, 1, 0x536261, 0x859293);
  lobby.box(-6.62, 103.77, 0.301, 104.866, 0.366, 0.492, 0x38544a);
  lobby.text('伍 宜 孫 書 院', -6.235, 103.92, -0.132, 104.689, 0.507, '#dedac3');
  for (let i = 0; i < 22; i++) {
    const x = -18.283 + 1.5 * i;
    lobby.box(x, 108.263, x + 0.062, 108.548, 1.0, 4.447, steel);
    lobby.box(x + 0.077, 108.301, x + 1.441, 108.365, 1.18, 4.46, 0x758789, 0x91a4ab);
  }
  lobby.box(-18.461, 108.282, 14.28, 108.551, 4.44, 4.677, 0x797572, steel);
  flush('double-sided green bridge and entrance canopy');
  // Amphitheatre seating descends to the original deck at +97.26 m.
  deck(-13.768, -11.89, 12.234, 6.004, 97.307, 0xbb7550, 0.685);
  deck(-5.75, -34.793, -0.59, -11.858, 97.306, 0xbb7550, 0.628);

  for (let row = 0; row < 8; row++) {
    const z = 2.667 + row * 0.719,
      h = 97.38 + row * 0.331;
    for (const [x0, x1] of [
      [-12.091, -5.288],
      [-3.63, 3.598],
      [5.253, 11.936],
    ]) {
      world.box(x0, 97.283, x1, h, z, z + 0.73, 0xb8b5ad, 0xd3d2c8);
      for (let x = x0; x < x1; x += 1.088)
        world.box(
          x,
          h - 0.016,
          Math.min(x + 0.997, x1),
          h + 0.025,
          z + 0.061,
          z + 0.653,
          0xd0cdc6,
          0xdcd7cf,
        );
    }
    for (const x0 of [-5.283, 3.603]) {
      world.box(x0, 97.274, x0 + 1.646, h - 0.146, z, z + 0.37, 0x989894, 0xb6b8b1);
      world.box(x0, 97.273, x0 + 1.646, h, z + 0.369, z + 0.729, 0xafaea7, 0xc8c7bf);
    }
  }
  world.box(-12.095, 97.284, 11.932, 99.981, 8.342, 8.62, 0xcccbc1, pearl);
  deck(-12.038, -2.58, 11.939, 2.656, 97.337, 0xb5b8b1, 0.701);
  for (const x of [-12.141, -9.15, -6.154, -3.158, -0.163, 2.833, 5.828, 8.829, 11.841]) {
    world.box(x, 97.317, x + 0.053, 97.354, -2.594, 2.66, 0x57575a, 0x4c4d52);
  }
  // The first floor of the west podium overlooks the forecourt.
  const westEdge = wall(-14.262, 0, 90, 0.789);
  westEdge.rail(1.05, 26.912, 105.139, 0.095, 1.051, true);
  westEdge.glass(1.266, 97.844, 16.572, 101.582, 0.092, 12, 2, 0x405253);
  westEdge.box(1.956, 101.751, 15.92, 104.055, 0.037, 0.206, 0x625e65);
  const frontR = wall(13.08, 0, -90, 0.618);
  frontR.rail(-10.447, 3.581, 105.197, 0.163, 1.04, true);
  frontR.glass(-10.606, 97.72, 3.651, 102.162, 0.174, 12, 2, 0x486365);
  for (let j = 0; j < 9; j++) {
    const u = -10.513 + j * 1.59;
    frontR.box(u - 0.058, 97.423, u + 0.064, 103.74, -0.027, 0.333, mid);
  }
  // Gym roof, tiles and courtyard stairs at the retained building.
  const gym = wall(6.244, -34.082, 180 + 2.75, 0.825);
  gym.glass(-6.432, 97.429, 6.615, 99.87, 0.344, 10, 1, 0x575858, 0xb9bebf);
  for (let i = 0; i < 11; i++) {
    const x = -6.475 + i * 1.31;
    gym.box(x - 0.059, 97.272, x + 0.06, 99.964, 0.34, 0.392, 0xdeddd0);
  }
  gym.box(-6.837, 99.861, 6.945, 100.444, -0.337, 0.739, 0xa34234, 0xb56354);
  for (let j = 0; j < 75; j++)
    gym.face(-6.822 + 0.181 * j, 99.882, -6.81 + 0.181 * j, 100.437, 0.749, 0x7c3d37);
  const roof = (L, R, Z0, Z1, Y0, Y1, col) => {
    const zSlope = Y0 < 102.53;
    const pt = (u, v, h) => [L + u * (R - L), Y0 + (Y1 - Y0) * (zSlope ? v : u) + h, Z0 + v * (Z1 - Z0)];
    const n = Math.floor(Math.abs(R - L) / 0.249),
      m = Math.floor(Math.abs(Z1 - Z0) / 0.29);
    quad(pt(0, 0, -0.01), pt(1, 0, -0.01), pt(1, 1, -0.01), pt(0, 1, -0.01), 0x8e4c37, 0.88);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const u = i / n,
          v = j / m,
          dx = 0.957 / n,
          dz = 0.986 / m;
        quad(
          pt(u, v, 0.016),
          pt(u + dx, v, 0.016),
          pt(u + dx, v + dz, 0.034),
          pt(u, v + dz, 0.034),
          col,
          0.957 + rand() * 0.131,
        );
      }
  };
  roof(-0.674, 13.291, -34.041, -30.585, 100.464, 100.993, 0xbd5540);
  roof(5.411, 13.812, -30.616, -23.854, 101.11, 102.007, 0xb55040);
  roof(1.056, 4.522, -22.21, -19.691, 102.949, 105.128, 0xcd6949);
  roof(6.369, 11.629, -23.883, -21.068, 103.497, 106.319, 0xd46742);
  roof(11.27, 13.425, -17.22, -12.795, 105.98, 105.376, 0xbf5a39);
  const arch = wall(0, -30.631, 180, 0.79);
  arch.face(-5.427, 100.821, 0.442, 104.413, 0.111, 0xf5f5ef);
  arch.box(-5.51, 104.316, 0.554, 104.493, -0.063, 0.215, 0xe3e3dd);
  function arched(w, x, y, r, h, d) {
    w.glass(x - r, y, x + r, y + h, d, 2, 1, 0x455062, 0x737475);
    for (let i = 0; i < 13; i++) {
      const a = (i * Math.PI) / 13,
        b = ((i + 1) * Math.PI) / 13;
      const p = (theta, rad, depth) =>
        w.pt(x + Math.cos(theta) * rad, y + h + Math.sin(theta) * rad, depth);
      const C = w.pt(x, y + h, d + 0.022);
      quad(C, p(a, r, d + 0.024), p(b, r, d + 0.024), C, 0x354451, 0.7);
      quad(
        p(a, r, d + 0.06),
        p(b, r, d + 0.06),
        p(b, r + 0.092, d + 0.06),
        p(a, r + 0.092, d + 0.06),
        0xd1ccc5,
        0.721,
      );
    }
    w.face(x - 0.019, y + h, x + 0.019, y + h + r, d + 0.069, steel);
    w.box(x - r - 0.146, y - 0.082, x + r + 0.149, y - 0.012, d - 0.096, d + 0.168, 0xa7abaa, pearl);
  }
  for (const x of [-3.979, -2.553, -1.138]) arched(arch, x, 100.872, 0.457, 1.11, 0.156);
  world.box(-7.122, 97.406, -0.04, 100.708, -16.588, -12.394, 0xe3e3dc, 0xc8c1b2);
  deck(-6.932, -20.246, 0.095, -12.56, 100.737, 0xca815c, 0.967);
  const lower = wall(0, -12.357, 0, 0.779);
  for (const u of [-5.894, -4.947, -4.001]) arched(lower, u, 98.26, 0.282, 1.05, 0.042);
  lower.glass(-2.657, 97.516, -1.468, 99.912, 0.053, 2, 1, 0x465366);
  for (const [x, z] of [
    [-5.32, -14.231],
    [-2.041, -14.294],
    [-4.961, -17.573],
  ]) {
    canopy(x, 101.696, z, 1.225, 0xd48142, 0.976);
  }
  const sideHouse = wall(6.873, 0, -90, 1.04);
  sideHouse.face(-19.229, 97.446, -12.681, 104.36, 0.095, 0xeae9df);
  for (let i = 0; i < 3; i++) arched(sideHouse, -17.793 + 1.398 * i, 99.144, 0.438, 1.393, 0.115);
  // Measured dark lower-storey planes, faceted corners and support posts.
  const northEnd = wall(0, -22.98, 180, 0.738),
    westEnd = wall(0, -10.81, 180, 0.714);
  for (const [ww, l, r] of [
    [northEnd, -18.997, -14.323],
    [westEnd, 18.635, 22.926],
  ]) {
    ww.box(l, 106.15, r, 144.542, 0.016, 0.14, brown, mid);
    ww.box(l + 0.065, 137.246, r - 0.059, 139.86, 0.132, 0.157, 0x49474b);
    for (let j = 0; j < 11; j++) {
      const y = 107.056 + j * 3.296;
      ww.face(l + 0.056, y, r - 0.076, y + 0.017, 0.164, 0x424044);
    }
  }
  const returnLeft = wall(18.984, 0, -90, 0.686);
  returnLeft.box(-32.623, 107.82, -22.947, 0.049 + 144.52, 0.037, 0.136, brown);
  for (let j = 0; j < 8; j++) {
    const y = 111.53 + j * 3.291;
    returnLeft.glass(-27.638, y, -26.357, y + 1.398, 0.159, 2, 1, 0x2d3742, 0x555a61);
  }
  const stage = wall(-1.241, 5.273, 180 - 5.974, 0.763);
  stage.box(-13.409, 99.64, 13.016, 105.166, -1.426, 0.252, 0x49454b, 0x8c8784);
  stage.glass(-13.151, 100.013, 12.773, 104.089, 0.333, 19, 2, 0x394e5d);
  stage.box(-13.416, 103.932, 13.076, 105.146, 0.29, 0.666, 0x625d5f, 0x8c8889);
  stage.rail(-13.315, 13.001, 105.176, 0.525, 1.067, true);
  for (let i = 0; i <= 5; i++) {
    const x = -13.304 + 5.203 * i;
    stage.box(x - 0.174, 99.859, x + 0.174, 104.572, 0.316, 0.643, grey);
  }
  base.box(-14.291, 105.281, 18.339, 108.221, 0.11, 0.209, 0x475051, 0x888580);
  base.glass(-14.121, 105.333, 18.185, 108.226, 0.31, 28, 1, 0x35464c, 0x788688);
  base.box(-14.332, 107.944, 18.369, 108.351, 0.331, 0.684, 0x626464);
  for (const x of [-12.139, -8.039, -2.461, 6.627, 12.463, 17.871])
    base.box(x - 0.231, 105.166, x + 0.268, 108.632, 0.284, 0.883, 0x615960);
  const sideDeck = wall(-12.332, 0, 90 - 5.23, 0.69);
  sideDeck.box(-6.173, 97.351, 10.993, 105.127, -1.419, 0.221, brown, mid);
  sideDeck.glass(-6.013, 97.943, 10.824, 102.221, 0.248, 14, 2, 0x38464b, 0x82817f);
  sideDeck.rail(-6.073, 10.984, 105.101, 0.143, 1.107, true);
  for (let i = 0; i <= 4; i++) {
    const u = -6.067 + i * 4.184;
    sideDeck.box(u - 0.175, 97.264, u + 0.173, 104.728, 0.227, 0.513, grey);
  }
  // West podium with a deep roof, a recessed horizontal window and rail.
  const veranda = wall(0, -36.84, 180 + 5.45, 0.743);
  veranda.box(14.877, 96.181, 31.884, 104.032, -4.602, 0.037, 0x55545b, 0xa39c91);
  veranda.glass(15.25, 97.13, 31.396, 99.434, 0.113, 12, 1, 0x374c59, 0x737876);
  veranda.box(14.988, 99.588, 31.694, 100.067, 0.037, 0.393, 0x6e6d71);
  veranda.box(14.377, 103.923, 31.894, 105.051, 0.033, 0.735, 0x6f6864, 0xa8a295);
  veranda.rail(14.674, 31.681, 105.111, 0.519, 1.005, true);
  const ledge = wall(0, -37.44, 180, 0.725);
  ledge.box(15.072, 96.261, 31.953, 104.827, -5.281, 0.228, 0x595761, 0x9a8d7f);
  ledge.glass(15.79, 97.071, 31.436, 99.229, 0.253, 14, 1, 0x3c4952, 0x686b72);
  ledge.box(15.03, 99.222, 31.957, 99.783, 0.284, 0.671, 0x796f69, 0xa8988c);
  ledge.glass(15.421, 100.337, 31.551, 102.452, 0.334, 14, 1, 0x445259, 0x585a62);
  ledge.box(15.022, 103.553, 31.994, 105.136, -4.293, 0.737, 0x645d59, 0xb6ac9e);
  ledge.rail(15.071, 31.896, 105.146, 0.531, 1.008, true);
  const river = wall(-32.518, 0, -90, 0.678);
  river.glass(-37.43, 0.052 + 97, -0.66, 99.22, 0.116, 32, 1, 0x394458, 0x686b77);
  river.box(-37.439, 99.293, -0.661, 99.789, -0.667, 0.285, grey, mid);
  river.glass(-37.28, 100.14, -0.809, 102.622, 0.163, 32, 1, 0x46525c, 0x808081);
  river.box(-37.446, 102.84, -0.643, 104.088, -0.679, 0.266, 0x615c57, 0x777169);
  const eastUnderside = wall(0, -33.109, 180, 0.764);
  eastUnderside.box(-26.578, 97.184, -18.73, 108.701, -0.638, 0.19, 0x444349, 0x4f4e53);
  eastUnderside.glass(-25.836, 101.647, -19.375, 103.398, 0.212, 6, 1, 0x3e5053, 0x516067);
  eastUnderside.box(-26.162, 100.414, -19.283, 100.716, 0.074, 0.741, 0x618a6a);
  eastUnderside.glass(-25.82, 97.81, -19.48, 100.111, 0.246, 6, 1, 0x445553, 0x778180);
  const eastCourtyard = wall(14.166, 0, -90, 0.63);
  eastCourtyard.box(-21.69, 105.34, 10.23, 113.074, -0.221, 0.067, 0x5e5957);
  for (let j = 0; j < 6; j++) {
    const z = -21.29 + 5.199 * j;
    eastCourtyard.glass(z, 109.824, z + 4.059, 111.539, 0.134, 5, 1, 0x435058, 0x797e76);
  }
  const eastPodium = wall(12.303, 0, -90, 0.682);
  eastPodium.box(-12.41, 97.317, 6.559, 105.321, -1.24, 0.129, brown, mid);
  eastPodium.glass(-12.296, 97.67, 6.295, 101.984, 0.227, 14, 2, 0x3c494c, steel);
  eastPodium.box(-12.404, 103.592, 6.472, 105.124, 0.118, 0.421, 0x6c6561, 0x998677);
  eastPodium.rail(-12.334, 6.32, 105.16, 0.296, 1.041, true);
  const gymDiv = wall(0, -34.193, 180, 0.827);
  gymDiv.glass(-12.931, 97.366, 0.621, 100.03, 0.553, 11, 1, 0x525454, 0xb7b5ac);
  gymDiv.box(-13.012, 99.977, 0.799, 100.47, 0.357, 0.763, 0x9b4337, 0xb76355);
  for (let i = 0; i < 12; i++) {
    const u = -12.951 + i * 1.239;
    gymDiv.box(u - 0.056, 97.294, u + 0.056, 100.041, 0.543, 0.66, 0xd4d3c8);
  }
  const courtStone = 0xe6e3db;
  world.box(-7.165, 97.267, -0.053, 101.641, -20.736, -11.943, courtStone, 0xfaf8eb, 0.747);
  deck(-6.969, -20.108, -0.234, -12.201, 101.688, 0xcc8e6e, 0.884);
  const arcade = wall(0, -11.925, 0, 0.77);
  for (const u of [-5.9, -4.9, -3.9]) arched(arcade, u, 98.104, 0.326, 1.408, 0.063);
  arcade.glass(-2.532, 97.476, -1.23, 99.953, 0.083, 2, 1, 0x47646b);
  arcade.box(-7.237, 101.212, -0.091, 101.709, 0.006, 0.155, pearl, 0xf5efde);
  // White side walls and red tiled treads of the smaller upper terrace.
  world.box(-0.043, 97.435, 4.49, 101.346, -20.818, -15.222, courtStone, 0xe0d6c9);
  world.box(2.103, 97.269, 7.272, 101.577, -18.019, -14.753, courtStone, 0xf2ecdd, 0.79);
  world.box(7.232, 97.317, 13.088, 104.439, -20.18, -12.387, courtStone, 0xf9f6ee, 0.819);
  world.box(4.468, 100.704, 7.085, 104.382, -21.329, -18.163, courtStone, 0xf9f6ef, 0.816);
  world.box(-3.276, 100.51, 1.325, 104.377, -25.629, -22.462, courtStone, pearl);
  const sideFront = wall(0, -12.348, 0, 0.77);
  for (const u of [8.153, 9.297, 10.441]) arched(sideFront, u, 99.124, 0.337, 1.447, 0.049);
  sideFront.box(7.165, 104.31, 13.2, 104.454, -0.134, 0.102, pearl);
  sideFront.glass(11.633, 97.598, 12.611, 100.091, 0.059, 2, 1, 0x526064);
  const whiteWest = wall(-0.665, 0, -90, 0.728);
  whiteWest.box(-30.791, 97.283, -22.5, 104.406, -0.504, 0.149, courtStone, pearl);
  for (const u of [-29.693, -28.495, -27.211]) arched(whiteWest, u, 101.155, 0.346, 1.141, 0.18);
  for (let j = 0; j < 14; j++) {
    const z = -15.033 - j * 0.257;
    world.box(4.166, 101.515, 6.964, 101.711 + j * 0.19, z - 0.252, z, 0xbe6a45, 0xda8455);
  }
  const oldEntry = wall(0, -10.37, 0, 0.79);
  oldEntry.box(-4.556, 97.249, -0.057, 101.116, -1.782, 0.223, 0xe4ddd0, pearl);
  oldEntry.glass(-3.571, 97.36, -1.241, 99.817, 0.24, 3, 1, 0x435357, 0x787875);
  oldEntry.box(-4.601, 100.949, 0.004, 101.211, -0.117, 0.248, 0xeeece4, pearl);
  oldEntry.text('伍 宜 孫', -3.281, 100.101, -1.413, 100.577, 0.241, '#545753');
  const alcove = wall(0, -14.67, 0, 0.725);
  alcove.box(1.809, 97.234, 7.217, 101.876, -1.539, 0.729, 0xf3f1e7, pearl);
  alcove.glass(2.412, 97.392, 4.241, 99.817, 0.788, 2, 1, 0x394b4c, 0x999990);
  alcove.box(1.758, 101.858, 7.22, 101.968, -0.229, 0.744, 0xdcd8cc, pearl);
  for (let i = 0; i < 157; i++) {
    const dx = rand() * 5,
      dz = rand() * 2.566;
    {
      const X = 0.439 + dx,
        Z = -12.787 + dz;
      for (let j = 0; j < 7; j++) {
        const r = rand() * 0.21 + 0.16,
          a = rand() * 6.28,
          dx = r * Math.cos(a),
          dz = r * Math.sin(a),
          H = 97.412 + rand() * 0.259;
        quad(
          [X - dx, H - 0.193, Z - dz],
          [X + dx * 0.77, H - 0.121, Z + dz * 0.77],
          [X + dx, H + 0.167, Z + dz],
          [X - dx * 0.79, H + 0.167, Z - dz * 0.79],
          rand() > 0.56 ? 0x426138 : 0x415339,
          0.87 + rand() * 0.29,
          6,
        );
      }
    }
  }
  flush('amphitheatre, house and gym');
  // Summer sun reaches the dark stone surround before it reaches the
  // pleated window wall. These projections keep that reveal legible when
  // travelling parallel to either hostel, including the two rear returns.
  const stone = 0x766964,
    reveal = 0x493e40;
  function panel(w, l, r, b, t, d, shade = 1) {
    w.box(l, b, r, t, -0.108, d, stone, 0x92837a, shade);
    // Shadows of open construction joints and copper-coloured coping.
    quad(
      w.pt(l, b, d + 0.013),
      w.pt(r, b, d + 0.013),
      w.pt(r, t, d + 0.013),
      w.pt(l, t, d + 0.013),
      stone,
      shade * 0.95 * (w.pt(0, 0, 1)[0] - w.pt(0, 0, 0)[0] > 0.7 ? 1.02 : 0.75),
      -1,
      (r - l) / 1.918,
      (t - b) / 3.291,
    );
    w.box(l - 0.014, t - 0.113, r + 0.024, t + 0.021, -0.116, d + 0.074, 0x988879, 0xbfb5a9, 0.953 * shade);
  }
  function openings(w, u, y, width, height, d, n) {
    w.face(u - 0.088, y - 0.083, u + width + 0.088, y + height + 0.093, d - 0.022, reveal);
    w.glass(u, y, u + width, y + height, d, n, 1, 0x404751, 0x817775);
    w.box(u - 0.135, y - 0.122, u + width + 0.137, y - 0.033, d - 0.044, d + 0.198, 0x71625b, 0x96867a);
    w.box(
      u - 0.093,
      y + height + 0.046,
      u + width + 0.111,
      y + height + 0.106,
      d - 0.067,
      d + 0.136,
      0x796b62,
      0xa9a191,
    );
  }
  function jointedScreen(w, l, r, b, t, d, n = 4) {
    w.face(l, b, r, t, d, 0x28262b);
    w.glass(
      l + 0.052,
      b + 0.071,
      r - 0.045,
      t - 0.061,
      d + 0.038,
      n,
      Math.round((t - b) / 1.22),
      0x42525b,
      0x736b67,
    );
    for (let k = 0; k <= n; k++) {
      const u = l + (k * (r - l)) / n;
      w.box(u - 0.031, b, u + 0.034, t, d + 0.058, d + 0.207, 0x736c68, 0x959291);
    }
    const floors = Math.round((t - b) / 3.291);
    for (let j = 0; j <= floors; j++) {
      const y = b + (j * (t - b)) / floors;
      w.box(l, y - 0.066, r, y + 0.087, d + 0.067, d + 0.232, 0x897e73, 0xbfb6af);
    }
  }
  // South elevation at University Avenue. Both stair wells sit about
  // 2.5 metres behind the sides of their respective projecting cheeks.
  function recessed(l, r, za, zb, zc, westWing) {
    const a = l + (westWing ? 5.305 : 3.01),
      b = r - (westWing ? 2.892 : 5.57);
    const lo = wall(0, za, 0, 0.933),
      hi = wall(0, zc, 0, 0.932),
      core = wall(0, zb, 0, 0.705);
    panel(lo, l, a, 101.633, 144.555, 0.087);
    panel(hi, b, r, 101.612, 144.573, 0.091);
    const from = westWing ? l + 0.046 : r - 2.213,
      to = westWing ? l + 2.533 : r - 0.084;
    const panes = westWing ? lo : hi;
    panes.box(from - 0.062, 101.476, to + 0.069, 140.011, 0.094, 0.267, 0x3d3433);
    jointedScreen(panes, from, to, 101.66, 139.771, 0.289);
    for (const [u, ang, fromZ, shade] of [
      [a, 90, za, 0.84],
      [b, -90, zc, 0.61],
    ]) {
      const w = wall(u, 0, ang, shade),
        f = ang > 0 ? -fromZ : zb,
        k = ang > 0 ? -zb : fromZ;
      panel(w, f, k, 101.431, 144.554, 0.066, 0.854);
    }
    core.box(a, 101.386, b, 144.407, -0.064, 0.073, 0x948c83, 0xb4aaa1);
    for (let j = 0; j < 10; j++) {
      const y = 111.523 + j * 3.292;
      openings(core, a + 0.148, y, b - a - 0.301, 1.427, 0.122, 4);
      core.face(a + 0.196, y + 0.963, b - 0.192, y + 0.997, 0.191, 0x998f85);
    }
    core.glass(a + 0.162, 101.844, b - 0.125, 108.579, 0.15, 4, 3, 0x283b43);
    core.box(a, 109.021, b, 109.353, 0.066, 0.402, 0x6c5c52, 0x9b8881);
    core.box(a, 144.397, b, 144.556, 0.051, 0.252, 0x786d65, 0x908074);
  }
  recessed(-30.219, -18.621, 23.066, 20.087, 22.626, true);
  recessed(14.341, 26.454, 22.484, 20.311, 22.863, false);
  flush('recessed stairs and twin glass screens');

  // South-west tower, exposed to the hill. The topographic survey
  // and the campus development photographs agree on seven pairs.
  const westFlank = wall(-30.231, 0, -90, 0.718);
  panel(westFlank, -20.322, -13.477, 105.156, 144.56, 0.129);
  panel(westFlank, -13.449, -11.343, 109.32, 137.26, 0.101, 0.72);
  panel(westFlank, 10.027, 16.986, 109.276, 137.267, 0.113);
  panel(westFlank, 16.975, 23.047, 101.583, 144.566, 0.114);
  panel(westFlank, -13.422, 16.942, 139.941, 144.555, 0.159);
  for (let row = 0; row < 8; row++) {
    const h = 111.008 + row * 3.29;
    openings(westFlank, -13.265, h, 1.05, 1.684, 0.184, 2);
    openings(westFlank, 11.642, h, 1.083, 1.539, 0.184, 2);
    openings(westFlank, 15.625, h, 1.151, 1.497, 0.185, 2);
    if (row > 0) {
      westFlank.box(-11.355, h - 0.892, -11.122, h + 2.412, 0.034, 1.041, stone, 0x938371);
      westFlank.box(9.851, h - 0.892, 10.187, h + 2.412, 0.041, 1.043, stone, 0xa59587);
    }
  }
  jointedScreen(westFlank, 19.899, 23.047, 101.891, 139.668, 0.173);
  westFlank.box(-11.493, 113.04, 10.204, 113.339, 0.077, 1.184, 0x746353, 0x918579);
  westFlank.box(-13.385, 106.537, 17.028, 109.751, -0.059, 0.09, stone);
  westFlank.glass(-13.217, 105.844, 16.92, 107.467, 0.151, 27, 1, 0x2d3844, 0x5c554f);
  westFlank.box(-13.305, 105.47, 17.096, 105.721, 0.073, 0.464, 0x746761, 0x8b8179);
  for (let i = 0; i < 5; i++) {
    const x = -12.86 + i * 6.037;
    westFlank.box(x - 0.169, 105.742, x + 0.154, 108.872, 0.136, 0.331, 0x605651);
  }
  const westHall = wall(-18.607, 0, 90, 0.954);
  panel(westHall, -22.581, -16.408, 125.092, 144.58, 0.082);
  panel(westHall, -16.382, -10.582, 125.116, 137.275, 0.095);
  const westHallRear = wall(-22.973, 0, 90, 0.931);
  panel(westHallRear, 10.712, 20.364, 105.16, 144.551, 0.161);
  for (let j = 0; j < 7; j++) {
    const y = 114.174 + j * 3.291;
    openings(westHallRear, 12.286, y, 1.342, 1.429, 0.2, 2);
    if (j > 3) openings(westHall, -15.636, y, 3.371, 1.353, 0.218, 4);
  }
  westHall.box(-10.702, 113.117, 10.519, 113.349, 0.048, 1.103, stone, 0x968575);
  westHall.box(-10.771, 136.269, 10.742, 136.477, 0.05, 1.255, stone, 0xab9a8c);
  westHall.box(-10.455, 105.418, 10.407, 113.088, -0.05, 0.085, 0x625a55);
  for (let j = 0; j < 3; j++) {
    const x = -9.58 + j * 6.678;
    openings(westHall, x, 110.495, 4.786, 1.548, 0.197, 5);
    westHall.box(x - 0.635, 105.253, x - 0.104, 113.017, 0.041, 0.391, 0x867a71);
  }
  flush('stone returns, tower screens and west frame');
  // The eastern tower has eleven pairs of folded bays. The existing
  // instanced panes are retained, with a continuous deep reveal and sill.
  const eastFlank = wall(26.471, 0, 90, 1.165);
  panel(eastFlank, -22.85, -18.667, 103.591, 144.541, 0.109);
  panel(eastFlank, -18.618, -10.247, 110.036, 137.284, 0.113);
  panel(eastFlank, 22.776, 32.477, 109.111, 144.559, 0.134);
  panel(eastFlank, -18.632, 22.75, 139.942, 144.551, 0.156);
  panel(eastFlank, 18.608, 22.737, 137.434, 139.934, 0.117, 0.742);
  jointedScreen(eastFlank, -22.801, -19.779, 106.604, 140.01, 0.179);
  for (let row = 0; row < 7; row++) {
    const y = 114.794 + row * 3.289;
    for (const x of [-17.935, -13.947, -12.81, 24.209])
      openings(eastFlank, x, y, x < -15 ? 1.03 : 0.764, 1.709, 0.181, 1);
    eastFlank.face(-13.953, y + 1.089, -12.046, y + 1.13, 0.264, 0xa69b8f);
  }
  function baySurround(w, l, r, b, t) {
    for (let u of [l - 0.389, r]) {
      w.box(u, b - 0.228, u + 0.39, t + 0.374, -0.07, 1.106, 0x76645a, 0xaa9686);
      w.face(u + 0.051, b - 0.106, u + 0.091, t + 0.359, 1.117, 0x52423b);
    }
    w.box(l - 0.301, b - 0.378, r + 0.33, b - 0.01, 0.071, 1.166, 0x614f47, 0xac9989);
    w.box(l - 0.351, t + 0.019, r + 0.382, t + 0.312, 0.084, 1.243, 0x7c6d65, 0xb6afa6);
    w.box(l - 0.42, t + 0.144, r + 0.443, t + 0.285, 1.223, 1.372, 0xa09082, 0xb9b0a0);
    for (let x = l + 0.017; x < r; x += 2.996) {
      for (let j = 0; j < 7; j++) {
        const y = b + j * 3.294;
        // Aluminium apex, sill return, horizontal sun brow.
        w.box(x + 1.467, y + 0.052, x + 1.529, y + 3.23, 0.868, 0.992, 0xbabab5, 0xd6d5ca);
        for (let side of [-1, 1]) {
          const u = x + 1.497 + side * 0.587;
          const at = (du, dy, dx) => w.pt(u + du, y + dy, 0.785 + dx - 0.566 * du * side);
          for (const [a, c0, col] of [
            [0.838, 0.958, 0xada697],
            [2.546, 2.649, 0xe2e2dd],
          ]) {
            quad(
              at(-0.532, a, 0.082),
              at(0.53, a, 0.082),
              at(0.53, c0, 0.082),
              at(-0.532, c0, 0.082),
              col,
              0.96,
            );
            quad(
              at(-0.532, c0, 0.041),
              at(0.53, c0, 0.041),
              at(0.53, c0, 0.206),
              at(-0.532, c0, 0.206),
              0xd8d8d3,
              0.927,
            );
            quad(
              at(-0.532, a, 0.086),
              at(0.53, a, 0.086),
              at(0.53, a, 0.204),
              at(-0.532, a, 0.204),
              0x8a8583,
              0.659,
            );
            quad(
              at(-0.532, a, 0.203),
              at(0.53, a, 0.203),
              at(0.53, c0, 0.203),
              at(-0.532, c0, 0.203),
              col,
              0.906,
            );
          }
        }
      }
    }
  }
  baySurround(eastFlank, -10.207, 22.742, 114.316, 137.375);
  const eastHall = wall(14.322, 0, -90, 0.697);
  baySurround(eastHall, -22.651, 10.294, 113.676, 136.739);
  panel(eastHall, 10.345, 17.038, 125.156, 137.292, 0.122);
  panel(eastHall, 17.017, 22.427, 125.144, 144.544, 0.134);
  for (let j = 0; j < 3; j++) {
    const y = 126.27 + 3.29 * j;
    openings(eastHall, 11.105, y, 4.003, 1.493, 0.213, 4);
    openings(eastHall, 15.916, y, 0.732, 1.483, 0.201, 1);
  }
  eastHall.box(-22.938, 105.257, 10.309, 113.244, -0.104, 0.13, 0x675755);
  for (let i = 0; i < 5; i++) {
    const u = -22.481 + i * 6.51;
    openings(eastHall, u + 0.211, 110.167, 4.088, 1.515, 0.196, 5);
    eastHall.box(u - 0.361, 105.252, u + 0.144, 113.453, 0.084, 0.455, 0x846f63);
  }
  eastFlank.box(-22.748, 103.027, 30.921, 114.082, -0.067, 0.095, stone);
  eastFlank.glass(0.714, 110.145, 21.615, 112.496, 0.176, 20, 1, 0x42535b, 0x7a7774);
  eastFlank.glass(-18.793, 110.079, -12.81, 112.514, 0.183, 5, 1, 0x3e4a50);
  eastFlank.face(-9.262, 110.112, 0.483, 112.587, 0.152, 0x594f49, 3);
  for (let i = 0; i < 8; i++) {
    const x = -9.091 + i * 1.205;
    eastFlank.box(x, 110.098, x + 0.071, 112.663, 0.134, 0.23, 0x988678);
  }
  eastFlank.box(-18.671, 109.844, 24.54, 110.083, 0.113, 0.318, 0x7f7067, 0x99877b);
  for (let i = 0; i < 5; i++) {
    const x = -6.904 + i * 6.55;
    openings(eastFlank, x, 105.463, 3.943, 2.042, 0.214, 4);
    eastFlank.box(x - 0.293, 107.658, x + 4.274, 107.816, 0.115, 0.511, 0x78655b, 0x897c6a);
    eastFlank.box(x + 0.102, 105.339, x + 0.993, 106.145, 0.34, 0.911, 0x9c9b9b, 0xc2bec4);
    eastFlank.face(x + 0.152, 105.403, x + 0.934, 106.071, 0.93, 0x514d4e, 3);
  }
  eastFlank.box(-7.451, 101.866, 27.227, 103.622, 0.092, 2.15, 0x776558, 0x958579);
  eastFlank.rail(-7.306, 27.157, 103.641, 2.045, 1.013, true);
  eastFlank.glass(-7.013, 99.027, 26.786, 101.159, 2.197, 29, 1, 0x3b5059, 0x6e6664);
  eastFlank.box(-7.496, 98.328, 27.257, 98.873, -0.292, 2.351, 0x5a4d47, 0x7d726b);

  // Lift landing and external maintenance deck. The west wing makes a
  // 4.36 m return at z = -10.74, so its narrow window stack is set back
  // on x = -22.99 instead of continuing the plane of the bay windows.
  const landing = wall(0, -20.34, 180, 0.719);
  landing.box(22.982, 105.119, 30.224, 108.867, -0.109, 0.168, 0x71625b, 0xb4aca3);
  landing.glass(23.469, 105.189, 26.014, 108.106, 0.206, 3, 1, 0x33414b);
  landing.box(23.347, 108.108, 26.161, 108.304, 0.168, 0.874, 0x877a70, 0xb6ad9d);
  landing.box(26.883, 105.235, 29.751, 108.189, 0.138, 0.325, 0x635754);
  for (let j = 0; j < 18; j++) {
    const y = 105.388 + j * 0.144;
    landing.box(27.028, y, 29.611, y + 0.073, 0.313, 0.396, 0x837b72);
  }
  deck(-31.815, -37.105, -16.341, -24.73, 105.171, 0xbb947b, 0.814);
  deck(-31.851, -24.734, -23.242, -20.5, 105.177, 0xb99b81, 0.744);
  const balcony = wall(-31.92, 0, -90, 0.788);
  balcony.rail(-37.179, -20.441, 105.181, 0.03, 1.027, true);
  const pillar = wall(-32.512, 0, -90, 0.728);
  for (const u of [-36.64, -22.52, -18.78, -10.44]) {
    const v = -30.242;
    world.box(v, 85.177, u - 0.611, v + 1.164, 96.568, u + 0.616, 0x756c64, 0xb4a898, 0.766);
    world.box(v - 0.153, 95.885, u - 0.811, v + 1.442, 96.661, u + 0.791, 0x675f58, 0xafa9a6, 0.77);
  }
  pillar.box(-37.492, 96.003, -0.608, 97.027, -2.618, 0.267, 0x6b6059, 0x8d7d6f);
  flush('east folded bay surrounds, service galleries and balcony');
}

export function addWest8(scene) {
  wooSing(scene);
  yeeSun(scene);
}
