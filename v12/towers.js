import { detail9, stoneMaps } from './skin9.js';
import * as T from 'three';

// New Asia and United College. Measured envelopes in survey metres.
// Architectural references for the deep stair openings and curved shoulders:
// https://www.na.cuhk.edu.hk/wp-content/uploads/2022/07/君子塔-2.jpg
// https://ccco.cuhk.edu.hk/wp-content/uploads/2024/07/2_Water-Tower-1.jpg
// Retain both original surveyed roof decks, their equipment and their mapped shadows.
export const towerClip = `
 if(p.y>182.53 && p.y<183.72 && abs(p.x-384.69)<4.79 && abs(p.z+134.265)<6.55 && (abs(p.x-384.69)>3.59 || abs(p.z+134.265)>5.95))discard;
 if(p.y>149.02 && p.y<(abs(p.z+134.265)>1.72?182.37:181.91) && abs(p.x-384.69)<4.79 && abs(p.z+134.265)<(p.y<174.?3.12:6.55))discard;
 if(p.y>149.05 && p.y<181.31 && abs(p.z+147.43)<4.14 && abs(p.x-36.02)<(p.y<174.?3.65:6.68))discard;
`;

// Material tags distinguish structural concrete, recess, landing, steel and flute.
// Texture coordinates are local metres. The small details are filtered at distance.
function concrete() {
  return new T.ShaderMaterial({
    uniforms: { ...stoneMaps },
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
    attribute float finish;
    varying float tag;
    varying vec3 q, vn;
    void main(){
      q=position;
      vn=normal;
      tag=finish;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:
      detail9 +
      `
    varying float tag;
    varying vec3 q, vn;
    float rnd(vec2 p) {
      vec3 a=fract(vec3(p.x,p.y,p.x)*vec3(.1031,.1030,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float fb(vec2 p) {
      vec2 b=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(rnd(b),rnd(b+vec2(1.,0.)),f.x),mix(rnd(b+vec2(0.,1.)),rnd(b+1.),f.x),f.y)-.5;
    }
    float seam(float k,float r) {
      float w=max(.001,fwidth(k));
      return (1.-smoothstep(r*.5,r+w*.75,abs(fract(k+.5)-.5)))*min(1.,2.*r/w);
    }
    void main(){
      vec3 n=normalize(vn);
      float sun=max(0.,dot(n,normalize(vec3(.87,.9,.45))));
      float u=abs(n.x)>.5?q.z:q.x;
      vec2 a=vec2(u,q.y-148.);
      if(abs(n.y)>.97)a=q.xz;
      // Wrap the cast surfaces around each column and follow the shoulder's arc.
      if(tag<-.5 && abs(n.y)<.95) a.x=.754*atan(n.z,n.x)+sign(q.z)*2.244;
      bool arch=tag>5.5 && tag<6.5 && abs(n.z)<.01 && n.y<-.0001 && q.y>173.24 && q.y<176.23;
      if(arch) a=vec2(q.z,25.25+2.97*atan(-n.y,max(.0001,abs(n.x))));
      float w=length(fwidth(a));
      float light=1.-smoothstep(.015,.085,w);
      vec2 panel=a/vec2(1.54,1.95);
      float raw=.112*fb(a*.41)+.072*fb(a*1.13)+.046*fb(a*2.7)+.035*fb(a*7.9);
      float rain=fb(a*vec2(9.,.5))*.045+fb(a*vec2(31.,.45))*.025;
      float sand=.042*fb(38.*a)+.032*fb(84.*a);
      float pores=.12*smoothstep(.38,.48,fb(55.*a));
      float joints=.122*seam(panel.y,.009)+.065*seam(panel.x,.006);
      float bolts=length((fract(panel*2.)-.5)*vec2(.61,.72));
      float tie=.16*(1.-smoothstep(.008,.024+w*.7,bolts))*min(1.,.019/max(w,.001));
      float slab=.053*(rnd(floor(panel))-.5);
      float soot=fb(a*vec2(2.,.46))+.5*fb(a*.54);
      float dirty=smoothstep(.05,.55,soot)*smoothstep(168.,181.,q.y);
      vec3 stone=vec3(.677,.664,.624)+raw+slab-joints-tie+rain*(.48+.52*light)+(sand-pores)*light;
      stone-=vec3(.13,.116,.094)*dirty;
      stone+=vec3(.066,.059,.046)*seam(panel.y-.025,.006);
      // Run-off concentrates below the coping and on vertical board joints.
      float runoff=max(.0,fb(vec2(7.*a.x,.36*a.y))+.34*fb(vec2(a.x*1.77,.6*a.y)));
      float edge=smoothstep(179.5+fb(a*.44)*4.,182.5,q.y);
      stone-=vec3(.108,.108,.116)*runoff*(.36+edge);
      stone*=1.-.082*exp(-abs(q.y-182.37)*3.);
      stone+=.014*smoothstep(-.2,.45,fb(a*vec2(11.,.15)));
      float grime=fb(a*vec2(1.25,.4))+.24*fb(a*1.81);
      stone+=vec3(-.053,-.028,-.063)*smoothstep(.21,.47,grime)*(1.-smoothstep(152.,159.,q.y));
      if((tag>4.5&&tag<5.5&&abs(n.x)>.65)||arch){
        float flute=.5+.5*cos(6.283185*5.05*q.z);
        stone+=.15*(flute-.56)*(1.-smoothstep(.038,.185,w));
      }
      if(tag>5.5&&tag<6.5&&n.z>.8){
        float rust=exp(-abs(q.x-1.73+.04*fb(a)) * 6.5);
        stone-=vec3(.084,.19,.246)*rust*smoothstep(158.,175.,q.y);
      }
      // Directional daylight and cool, softly occluded undersides.
      float side=.700+.51*sun+.062*n.y;
      vec3 bounce=mix(vec3(.818,.930,1.10),vec3(1.037,1.021,.99),smoothstep(.0,.55,sun));
      vec3 c=stone*side*bounce;
      if(tag<.5||tag>4.5) {
        c*=.67+.33*smoothstep(149.,160.,q.y);
        float drop=smoothstep(170.1,176.12,q.y)*(1.-smoothstep(176.12,176.2,q.y));
        if(tag<.5 && abs(q.z)<1.92)c*=1.-drop*.42;
        if(tag>4.5 && tag<6.5 && n.x>.5)c*=1.-drop*.23;
        if(tag>7.5){
          float ledge=1.-smoothstep(176.1,176.39,q.y);
          float occluded=(1.-smoothstep(0.,1.4,abs(q.z)-2.95))*abs(n.x);
          c*=1.-.26*occluded-.12*ledge;
        }
        if(tag>6.5&&tag<7.5) c*=.65+.35*smoothstep(.0,.56,1.67-abs(q.z));
        c*=1.-.44*smoothstep(.1,.9,-n.y);
      } else if(tag<1.5) c=vec3(.10,.103,.107)+.3*raw;
      else if(tag<2.5)c=vec3(.22,.219,.215)*side+.3*raw;
      else if(tag<3.5)c=vec3(.43,.445,.452)*(.77+.8*sun+.12*n.y);
      else c=vec3(.27,.278,.29)*(.74+.81*sun);
      c=relief9(c,q,n,0.,.83);
      gl_FragColor=sRGBTransferEOTF(vec4(clamp(c,.018,.97),1.));
      #include <colorspace_fragment>
    }`,
  });
}

function build(scene, material, x, z, name) {
  const verts = [],
    normals = [],
    tags = [],
    indices = [];
  function append(g, tag = 0) {
    const k = verts.length / 3;
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      verts.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n.getX(i), n.getY(i), n.getZ(i));
      tags.push(tag);
    }
    if (g.index) for (const i of g.index.array) indices.push(i + k);
    else for (let i = 0; i < p.count; i++) indices.push(k + i);
    g.dispose();
  }
  function box(a, b, c, w, h, d, tag = 0) {
    append(new T.BoxGeometry(w, h, d).translate(a, b, c), tag);
  }
  function cylinder(a, b, c, r, h, tag = 0) {
    append(new T.CylinderGeometry(r, r, h, 30).translate(a, b, c), tag);
  }
  // The perimeter rail follows the measured tank edges.
  function rails(cx, cy, cz, w, d) {
    for (const side of [-1, 1]) {
      for (let i = 0; i <= Math.round(w / 1.65); i++)
        box(
          cx + w * (i / Math.round(w / 1.65) - 0.5),
          cy + 0.43,
          cz + side * d * 0.5,
          0.033,
          0.89,
          0.033,
          3,
        );
      for (let i = 1; i < Math.round(d / 1.65); i++)
        box(
          cx + side * w * 0.5,
          cy + 0.43,
          cz + d * (i / Math.round(d / 1.65) - 0.5),
          0.033,
          0.89,
          0.033,
          3,
        );
      for (let k of [0.45, 0.87]) {
        box(cx, cy + k, cz + side * d * 0.5, w, 0.031, 0.03, 3);
        box(cx + side * w * 0.5, cy + k, cz, 0.03, 0.031, d, 3);
      }
    }
  }
  function done() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
    g.setAttribute('finish', new T.Float32BufferAttribute(tags, 1));
    g.setIndex(indices);
    const mesh = new T.Mesh(g, material);
    mesh.position.set(x, 0, z);
    mesh.name = name;
    scene.add(mesh);
  }
  return { box, cylinder, append, rails, done };
}

export function addTowers(scene) {
  const material = concrete();
  {
    const { box, cylinder, rails, done } = build(
      scene,
      material,
      384.69,
      -134.265,
      '君子塔 · New Asia College',
    );
    // Openings recessed between the four cylindrical pilasters.
    box(0, 162.2, 0, 5.35, 29, 3.64, 1);
    for (const side of [-1, 1]) {
      box(0, 162.05, side * 1.677, 7.97, 28.8, 0.36);
      box(side * 3.87, 179.085, 0, 0.22, 5.8, 3.8, 7);
      box(0, 179.27, side * 4.06, 7.99, 6.32, 4.79, 8);
      for (const face of [-1, 1]) {
        cylinder(side * 3.96, 165.59, face * 2.244, 0.754, 36.13, -1);
        box(side * 3.35, 162.1, face * 1.39, 1.22, 27.8, 0.22, 2);
        box(side * 3.1, 162, face * 1.175, 0.085, 28, 0.085, 4);
      }
      for (let i = 0; i < 6; i++) {
        const y = 151.1 + 4.48 * i;
        box(side * 3.255, y, 0, 1.44, 1.68, 3.35, 7);
        box(side * 3.2, y + 0.86, 0, 1.31, 0.064, 2.7, 2);
        box(side * 3.59, y + 1.18, 0, 0.042, 0.038, 2.7, 4);
        for (const q of [-1, 0, 1]) box(side * 3.59, y + 1.045, q * 1.16, 0.036, 0.31, 0.034, 4);
        for (let j = 0; j < 14; j++)
          box(side * 2.9, y + 0.95 + j * 0.16, side * (-1.2 + j * 0.186), 0.51, 0.183, 0.206, 2);
        box(side * 2.89, y + 3.035, side * 1.26, 0.67, 0.144, 0.36, 2);
      }
    }
    box(0, 179.035, 0, 7.94, 5.875, 4.4, 7);
    rails(0, 182.51, 0, 7.55, 12.51);
    // Low upstands, vents and access hatches registered to the survey's roof texture.
    for (const side of [-1, 1]) {
      box(0, 182.505, 6.375 * side, 8.01, 0.226, 0.17);
      box(side * 3.93, 182.505, 0, 0.16, 0.226, 12.71);
      box(side * 3.948, 182.192, 0, 0.128, 0.672, 3.65, 7);
      box(0.03, 182.56, 1.7 * side, 7.79, 0.167, 0.125);
      box(2.29, 182.62, 2.65 * side, 0.47, 0.29, 0.49, 3);
      box(2.29, 182.765, 2.65 * side, 0.54, 0.04, 0.53, 4);
    }
    box(-1.75, 182.37, -0.32, 0.81, 0.81, 1.25, 3);
    box(-1.75, 182.825, -0.32, 0.9, 0.11, 1.32, 4);
    box(0.55, 182.21, 0.9, 1.03, 0.47, 0.77, 3);
    box(0.55, 182.44, 0.9, 1.1, 0.055, 0.85, 4);
    for (const side of [-1, 1]) {
      box(side * 3.35, 182.31, 0.1, 0.07, 0.68, 2.3, 3);
      box(side * 3.35, 182.61, 0.1, 0.21, 0.09, 2.41, 4);
    }
    cylinder(3.91, 184.82, -2.23, 0.042, 2.4, 3);
    cylinder(-3.9, 184.45, 2.24, 0.031, 1.8, 3);
    done();
  }
  {
    const { box, append, rails, done } = build(scene, material, 36.02, -147.43, '淑女塔 · United College');
    // Two slim openings flank the central pier. The sides fan out under the tank.
    box(0.2, 160.24, 0, 6.22, 26.06, 6.64, 1);
    for (const s of [-1, 1]) {
      box(0.2, 160.24, s * 3.59, 2.03, 26.09, 0.86, 6);
      box(0.2, 160.24, s * 3.51, 3.13, 26.09, 0.34, 2);
      for (let j = 0; j < 6; j++) box(0.2, 151.2 + j * 4.1, s * 3.75, 3.39, 0.45, 0.26, 2);
    }
    for (const side of [-1, 1]) {
      const a = side < 0 ? 3.12 : 3.53;
      const sx = side < 0 ? 1.24 : 1.64;
      box(side * (a + sx) * 0.5, 160.21, 0, a - sx, 26.2, 8.055, 5);
      box(side * (sx + 0.045), 160.21, 0, 0.135, 26.2, 8.08, 6);
      // Construct a true quarter-ellipse in cross section with segmented curved soffit.
      const shape = new T.Shape();
      shape.moveTo(0, 172.96);
      shape.lineTo(side * a, 172.96);
      shape.lineTo(side * a, 173.25);
      for (let i = 1; i <= 26; i++) {
        const t = (i * Math.PI) / 52;
        shape.lineTo(side * (a + (6.5 - a) * (1 - Math.cos(t))), 173.25 + 2.97 * Math.sin(t));
      }
      shape.lineTo(side * 6.5, 181.36);
      shape.lineTo(0, 181.36);
      shape.closePath();
      const arc = new T.ExtrudeGeometry(shape, { depth: 8.105, bevelEnabled: false, steps: 1 }).translate(
        0,
        0,
        -4.0525,
      );
      // Extrusion gives the curved surface flat normals. Use the local ellipse
      // gradient so grazing light stays continuous without rounding the outer lip.
      const p = arc.attributes.position,
        n = arc.attributes.normal;
      for (let i = 0; i < n.count; i++) {
        if (n.getY(i) >= -0.001 || p.getY(i) < 173.24) continue;
        const nx = (6.5 * side - p.getX(i)) / (6.5 - a) ** 2;
        const ny = (173.25 - p.getY(i)) / 2.97 ** 2;
        const scale = 1 / Math.hypot(nx, ny);
        n.setXYZ(i, nx * scale, ny * scale, 0);
      }
      append(arc, 6);
    }
    rails(-0.06, 182.51, 0, 9.95, 7.63);
    for (const side of [-1, 1]) {
      box(-0.06, 182.54, side * 3.928, 10.56, 0.12, 0.124);
      box(-0.09, 181.933, side * 4.005, 10.61, 1.145, 0.123, 6);
      box(-0.09 + 5.249 * side, 181.954, 0, 0.19, 1.102, 8.08, 6);
      box(-0.06 + 5.17 * side, 182.54, 0, 0.133, 0.12, 7.92);
      box(-0.06 + 1.79 * side, 182.54, 0, 0.133, 0.12, 7.95);
      box(-0.06 + 2.51 * side, 182.68, 1.46, 0.42, 0.34, 0.56, 3);
      box(-0.06 + 2.51 * side, 182.87, 1.46, 0.52, 0.043, 0.62, 4);
    }
    box(-0.24, 182.26, 1.95, 2.49, 0.71, 0.88, 3);
    box(-0.24, 182.645, 1.95, 2.56, 0.071, 0.96, 4);
    box(0.9, 182.31, 2.37, 0.44, 0.83, 0.66, 3);
    box(-0.44, 182.295, 3.45, 1.68, 0.77, 0.53, 4);
    done();
  }
}
