import * as T from 'three';
import { roadShadow10 } from './roads10.js';

// Fit to the doubles, singles and service line peaks in the aerial survey.
// Coordinates are metres in this court frame. Both pads span the cut from a
// high resolution survey tile into a tile with almost no surface detail.
const cos = 0.93636622,
  sin = 0.35102465;
const tennis = [-0.16, -0.32, 22.66, 17.64, 38.69];
const adjacent = [12.98, 27.63, 17.08, 9.67, 39.16];
export const sportsTrees12 = `
 if (origin.y>38. && origin.y<42.6 && abs(origin.z+496.)<20.) {
   vec2 onPad=mat2(.93636622,-.35102465,.35102465,.93636622)*(origin.xz-vec2(105.,-527.));
   if(all(lessThan(abs(onPad-vec2(12.98,27.63)),vec2(17.04,9.63)))) skip=true;
 }`;
export const sportsClip12 = `
 if (p.y>38.61 && p.y<43. && abs(p.x-105.)<36. && abs(p.z+516.)<37.) {
   vec2 court=mat2(.93636622,-.35102465,.35102465,.93636622)*(p.xz-vec2(105.,-527.));
   if (all(lessThan(abs(court+vec2(.16,.32)),vec2(22.63,17.61)))) discard;
   if (court.x>22.43 && court.x<30.04 && court.y>6.84 && court.y<18.08 && p.y<41.3) discard;
   if (court.x>-4.03 && court.x<22.53 && court.y>17.24 && court.y<18.08) discard;
   if (all(lessThan(abs(court-vec2(12.98,27.63)),vec2(17.05,9.64)))) discard;
 }`;

// The paint and chain links are defined in metres and integrated over the
// pixel footprint. Thin lines retain their coverage in high passes and dives.
const vert = `
varying vec3 local, world;
attribute vec3 coord;
void main(){
  local=coord;
  vec4 p=modelMatrix*vec4(position,1.);
  world=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}`;
const surface = `
varying vec3 local, world;
uniform vec4 flyShadow;
float hash(vec2 p){
  vec3 v=fract(p.xyx*vec3(.107,.121,.113));
  v+=dot(v,v.yzx+27.62);
  return fract((v.x+v.z)*v.y);
}
float noise2d(vec2 p){
  vec2 f=fract(p),b=floor(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(b),hash(b+vec2(1,0)),f.x),
             mix(hash(b+vec2(0,1)),hash(b+1.),f.x),f.y);
}
float stripe(float d,float w,float a){
  return clamp((w*.5-abs(d))/a+.5,0.,min(1.,w/a));
}
float edge(float d,float a){return 1.-smoothstep(-a*.55,a*.55,d);}
float box2d(vec2 p,vec2 b){return max(abs(p.x)-b.x,abs(p.y)-b.y);}
float castPost(vec2 p,float len,float aa){
  float t=clamp(dot(p,vec2(-.985,-.205)),0.,len);
  float d=length(p+vec2(.974,.202)*t);
  return stripe(d,.125,aa+.013*t);
}
void main(){
  vec2 pos=local.xy;
  vec2 dd=max(fwidth(pos),vec2(.0001));
  float aa=max(dd.x,dd.y);
  float grain=(noise2d(pos*69.)-.5)*(1.-smoothstep(.007,.035,aa))
            +.53*(noise2d(pos*17.)-.5)*(1.-smoothstep(.028,.13,aa))
            +.31*(noise2d(pos*5.3)-.5)*(1.-smoothstep(.11,.35,aa));
  float mottled=noise2d(pos*.34)+.32*noise2d(pos*1.36)-.66;
  float canopy=noise2d(pos*.67)*1.65+noise2d(pos*1.5)*.96+noise2d(pos*5.2)*.4;
  vec3 base;
  float paint,shade=0.,rim;
  if(local.z>2.5){
    // Paved apron at the eastern end and the rise to the higher pad.
    vec2 b=pos*1.5;
    vec2 joints=abs(fract(b)-.5), width=fwidth(b);
    float grout=max(stripe(.5-joints.x,.015,width.x),stripe(.5-joints.y,.014,width.y));
    vec3 path=mix(vec3(.488,.473,.44),vec3(.603,.593,.556),hash(floor(b)));
    path*=1.-.41*grout-.21*edge(pos.x-23.2,.4);
    path+=.107*grain;
    path*=1.-vec3(.53,.45,.35)*edge(min(30.-pos.x,pos.y-6.87)-canopy,1.64);
    path*=1.-.35*edge(box2d(pos-vec2(23.56,12.894),vec2(.35,2.76)),aa+.064);
    gl_FragColor=sRGBTransferEOTF(vec4(path,1.));
    #include <colorspace_fragment>
    return;
  }
  if(local.z>1.5){
    // Close the clipped hillside along the high sides of the two pads.
    vec2 b=pos*vec2(1.25,3.6);
    b.x+=.5*mod(floor(b.y),2.);
    vec2 joints=abs(fract(b)-.5);
    vec2 width=fwidth(b);
    float mortar=max(stripe(.5-joints.x,.015,width.x),stripe(.5-joints.y,.04,width.y));
    float aging=noise2d(pos*vec2(3.,.6))+.36*noise2d(pos*10.);
    vec3 rock=mix(vec3(.165,.192,.189),vec3(.311,.347,.339),hash(floor(b)));
    rock*=.76+.4*aging;
    rock=mix(rock,vec3(.134,.153,.147),mortar*.77);
    vec3 ivy=vec3(.057,.141,.125)+vec3(.088,.142,.079)*canopy*.32;
    rock=mix(rock,ivy,smoothstep(1.,1.38,aging+canopy*.22+.135*pos.y));
    rock+=.12*grain;
    gl_FragColor=sRGBTransferEOTF(vec4(rock,1.));
    #include <colorspace_fragment>
    return;
  }
  if(local.z<.5){
    float lane=clamp(floor(pos.x/14.62+.5),-1.,1.);
    vec2 p=abs(pos-vec2(lane*14.62,0.));
    vec2 outside=p-vec2(5.485,11.885);
    rim=min(22.66-abs(pos.x),17.64-p.y);
    float wear=exp(-.67*abs(p.y-12.))*(.44+.56*noise2d(pos*.81));
    float inPlay=edge(max(outside.x,outside.y),aa);
    base=mix(vec3(.618,.427,.448),vec3(.512,.534,.476),inPlay);
    base+=vec3(.026,.012,.004)*wear+lane*.006;
    paint=max(stripe(min(abs(outside.x),abs(p.x-4.115)),.057,dd.x)*edge(outside.y,dd.y),
              stripe(outside.y,.086,dd.y)*edge(outside.x,dd.x));
    paint=max(paint,max(stripe(p.y-6.4,.055,dd.y)*edge(p.x-4.115,dd.x),
              stripe(p.x,.055,dd.x)*max(edge(p.y-6.4,dd.y),edge(abs(p.y-11.79)-.085,dd.y))));
    // Net, rim and the four lighting standards. Sun direction follows the
    // survey lighting rather than the viewing direction.
    float net=edge(abs(pos.y+.099)-.1,dd.y)*edge(abs(pos.x-lane*14.62+.48)-6.35,dd.x);
    shade+=.18*net+.42*stripe(pos.y+.199,.044,dd.y+.01)*edge(abs(pos.x-lane*14.62+.93)-6.4,dd.x);
    for(int i=0;i<4;i++){
      vec2 q=pos-vec2(-21.93+14.62*float(i),0.);
      shade+=.52*castPost(q,8.15,aa);
      shade+=.41*edge(box2d(q+vec2(7.94,1.65),vec2(.52,.42)),aa+.12);
    }
    shade+=.36*edge(min(22.6-pos.x,17.53+pos.y)-1.85-canopy,1.9);
    shade+=.54*edge(min(22.5+pos.x,17.53-pos.y)-canopy+.7,1.5);
    shade+=.34*edge(box2d(vec2(abs(pos.x+.46)-7.31,abs(pos.y+.09)-2.08),vec2(.29,.99)),aa+.074);
    shade+=.19*stripe(p.x-7.31,.14,dd.x)*edge(p.y-17.,dd.y);
  } else {
    vec2 p=abs(pos);
    vec2 hoop=vec2(p.x-12.425,p.y);
    rim=min(17.08-p.x,9.67-p.y);
    float boundary=box2d(pos,vec2(14.,7.5));
    float key=max(8.2-p.x,p.y-2.45);
    float radius=length(vec2(8.2-p.x,p.y));
    base=mix(vec3(.262,.535,.64),vec3(.481,.628,.527),edge(boundary,aa));
    base=mix(base,vec3(.683,.393,.384),edge(max(min(key,radius-1.8),boundary),aa));
    float arc=p.x<12.425?length(hoop)-6.75:p.y-6.75;
    paint=max(stripe(boundary,.061,aa),
        max(stripe(key,.055,aa),stripe(arc,.058,aa)));
    paint=max(paint,max(stripe(p.x,.06,dd.x),stripe(length(pos)-1.8,.06,aa)));
    paint=max(paint,max(stripe(radius-1.8,.055,aa),
        stripe(length(hoop)-1.25,.055,aa)*edge(hoop.x,aa)))*edge(boundary-.044,aa);
    for(int i=0;i<2;i++){
      float side=float(i)*2.-1.;
      vec2 post=pos-vec2(side*15.4,0.);
      shade+=.39*castPost(post,3.05,aa);
      shade+=.42*edge(box2d(pos-vec2(side*12.8-3.43,-.71),vec2(.51,.88)),aa+.09);
    }
    shade+=.54*edge(min(9.66-pos.y,.74*(17.08-p.x))-2.3*canopy,2.5);
    shade+=.31*edge(9.66+pos.y-canopy,2.2);
  }
  vec3 color=mix(base,vec3(.916,.902,.843),paint*.95);
  color+=mottled*.063+grain*.107;
  color*=1.-.20*edge(rim-.15,aa+.27);
  color=mix(color,vec3(.51,.49,.448),edge(rim-.13,aa));
  color*=1.-clamp(shade,0.,.66)*vec3(.68,.53,.34);
  float h=flyShadow.y-world.y;
  if(h>0. && h<154.){
    vec2 v=world.xz-flyShadow.xz+h*vec2(.825,.525);
    vec2 q=mat2(cos(flyShadow.w),-sin(flyShadow.w),sin(flyShadow.w),cos(flyShadow.w))*v;
    float mask=min(box2d(q,vec2(5.68,.55-.051*abs(q.x))),length(q/vec2(.435,3.04))*.49-.49);
    mask=min(mask,box2d(q-vec2(0,2.83),vec2(1.68,.37)));
    color*=1.-.24*edge(mask,.15+.012*h)*(1.-smoothstep(38.,154.,h));
  }
  gl_FragColor=sRGBTransferEOTF(vec4(color,1.));
  #include <colorspace_fragment>
}`;
const meshNet = `
varying vec3 local, world;
void main(){
  bool fence=local.z>.5;
  vec2 p=fence?vec2(local.x-local.y,local.x+local.y)*13.7:local.xy*23.;
  vec2 a=max(fwidth(p),vec2(.0001));
  vec2 d=abs(fract(p)-.5);
  float w=fence?.046:.043;
  vec2 lines=mix(clamp((w*.5-d)/a+.5,vec2(0.),min(vec2(1.),w/a)),
                 vec2(w),smoothstep(vec2(.46),vec2(1.09),a));
  float coverage=1.-(1.-lines.x)*(1.-lines.y);
  gl_FragColor=vec4(fence?vec3(.023,.07,.052):vec3(.011,.017,.016),coverage);
  #include <colorspace_fragment>
}`;

export function addSports12(scene) {
  const root = new T.Group();
  root.name = 'North courts';
  root.position.set(105, 0, -527);
  root.rotation.y = -Math.atan2(sin, cos);
  scene.add(root);
  function batch(name, attribute, material) {
    const p = [],
      attrib = [],
      indices = [];
    const geo = new T.BufferGeometry();
    const mesh = new T.Mesh(geo, material);
    mesh.name = name;
    root.add(mesh);
    return {
      quad(v, a) {
        const n = p.length / 3;
        for (let i = 0; i < 4; i++) {
          p.push(...v[i]);
          attrib.push(...a[i]);
        }
        indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
      },
      finish() {
        geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        geo.setAttribute(attribute, new T.Float32BufferAttribute(attrib, 3));
        geo.setIndex(indices);
        geo.computeBoundingSphere();
      },
    };
  }
  const pads = batch(
    'Painted hard courts',
    'coord',
    new T.ShaderMaterial({
      uniforms: { flyShadow: roadShadow10 },
      vertexShader: vert,
      fragmentShader: surface,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  const gear = batch(
    'Nets, posts, luminaires and baskets',
    'color',
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.DoubleSide,
      toneMapped: false,
    }),
  );
  const links = batch(
    'Chain link and netting',
    'coord',
    new T.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: meshNet,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  const green = 0x41675d,
    iron = 0x535d61,
    white = 0xe5e4d9,
    stone = 0x918d83;
  function face(points, paint, light) {
    const col = new T.Color(paint).multiplyScalar(light).toArray();
    gear.quad(points, [col, col, col, col]);
  }
  function box(x, y, z, w, h, d, color) {
    const x0 = x - w / 2,
      x1 = x + w / 2,
      z0 = z - d / 2,
      z1 = z + d / 2,
      b = y - h / 2,
      t = y + h / 2;
    const corners = [
      [x0, z0],
      [x0, z1],
      [x1, z1],
      [x1, z0],
    ];
    const row = (h) => corners.map(([u, v]) => [u, h, v]);
    const bot = row(b),
      top = row(t);
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      face(
        [bot[i], bot[n], top[n], top[i]],
        color,
        [0.54, 0.85, 0.94, 0.65][i],
      );
    }
    face(top, color, 1.12);
    face(bot, color, 0.45);
  }
  function fence(x, y, z, dx, dz, h) {
    const len = Math.hypot(dx, dz),
      count = Math.ceil(len / 3.1);
    for (let i = 0; i < count; i++) {
      const u = x + (dx * i) / count,
        v = z + (dz * i) / count;
      box(u, y + h / 2, v, 0.073, h + 0.07, 0.073, green);
      box(u, y + 0.09, v, 0.16, 0.18, 0.16, stone);
    }
    for (const t of [0.14, h * 0.51, h])
      box(
        x + dx / 2,
        y + t,
        z + dz / 2,
        Math.abs(dx) + 0.04,
        0.047,
        Math.abs(dz) + 0.04,
        green,
      );
    links.quad(
      [
        [x, y + 0.1, z],
        [x + dx, y + 0.1, z + dz],
        [x + dx, y + h, z + dz],
        [x, y + h, z],
      ],
      [
        [0, 0.1, 1],
        [len, 0.1, 1],
        [len, h, 1],
        [0, h, 1],
      ],
    );
  }
  [tennis, adjacent].forEach(([x, z, w, d, y], i) => {
    const corners = [
      [-w, -d],
      [-w, d],
      [w, d],
      [w, -d],
    ];
    pads.quad(
      corners.map(([u, v]) => [x + u, y, z + v]),
      corners.map(([u, v]) => [u, v, i]),
    );
    for (let j = 0; j < 4; j++) {
      const [u, v] = corners[j],
        [U, V] = corners[(j + 1) % 4];
      box(
        x + (u + U) * 0.5,
        y - 0.65,
        z + (v + V) * 0.5,
        Math.abs(U - u) + 0.055,
        1.31,
        Math.abs(V - v) + 0.055,
        stone,
      );
    }
    w -= 0.09;
    d -= 0.09;
    const height = i ? 3.04 : 3.68;
    fence(x - w, y, z - d, 2 * w, 0, height);
    fence(x + w, y, z - d, 0, 2 * d, height);
    fence(x + w, y, z + d, -2 * w, 0, height);
    fence(x - w, y, z + d, 0, -2 * d, height);
  });
  box(9.25, 38.52, 17.65, 26.55, 0.82, 0.83, 0x85847b);
  // Ground under the stair nosings also closes the small seam where the
  // original southern slope merges into the upper playing surface.
  box(26.26, 38.41, 12.427, 7.63, 0.5, 11.24, stone);
  box(30.05, 38.918, 19.63, 0.16, 0.88, 10.76, stone);
  box(30.05, 39.362, 19.63, 0.188, 0.056, 10.81, 0xb8b2a4);
  box(30.05, 38.61, 10.565, 0.142, 0.46, 7.47, stone);
  const paving = [
    [22.45, 6.82],
    [22.45, 18.02],
    [30.06, 18.02],
    [30.06, 6.82],
  ];
  pads.quad(
    paving.map(([x, z]) => [x, 38.674, z]),
    paving.map(([x, z]) => [x, z, 3]),
  );
  for (let i = 0; i < 3; i++) {
    box(
      26.27,
      38.582 + i * 0.081,
      17.53 + i * 0.316,
      7.59,
      0.49 + i * 0.162,
      0.316,
      stone,
    );
    box(
      26.27,
      38.834 + i * 0.162,
      17.404 + i * 0.316,
      7.59,
      0.016,
      0.044,
      0xb3ad99,
    );
  }
  for (const z of [11.69, 14.24]) {
    for (let j = -1; j <= 1; j++)
      box(24.03 + 0.166 * j, 39.146, z, 0.152, 0.062, 2.22, 0x758982);
    for (const d of [-1, 1])
      box(24.03, 38.901, z + d * 0.85, 0.433, 0.452, 0.093, iron);
  }
  function bank(x, z, dx, dz, y, high) {
    const length = Math.hypot(dx, dz);
    box(
      x + dx * 0.5,
      y + high,
      z + dz * 0.5,
      Math.abs(dx) + 0.18,
      0.066,
      Math.abs(dz) + 0.18,
      0x525c54,
    );
    pads.quad(
      [
        [x, y, z],
        [x + dx, y, z + dz],
        [x + dx, y + high, z + dz],
        [x, y + high, z],
      ],
      [
        [0, 0, 2],
        [length, 0, 2],
        [length, high, 2],
        [0, high, 2],
      ],
    );
  }
  bank(-4.07, 37.25, 13.52, 0, 39.13, 3.93);
  bank(-4.07, 30.5, 0, 6.75, 39.13, 3.93);
  bank(30.03, 33.4, 0, 3.85, 39.13, 3.93);
  bank(-22.79, -17.93, 27.14, 0, 38.68, 4.36);
  bank(10.2, -17.93, 5.8, 0, 38.68, 4.36);
  bank(-22.79, -17.93, 0, 35.22, 38.68, 4.36);
  bank(-22.79, 17.29, 7.81, 0, 38.68, 4.36);
  bank(22.47, -16.13, 0, 5.43, 38.68, 4.36);
  bank(24.03, 6.84, 6.01, 0, 38.67, 2.67);
  const [tx, tz, , , ty] = tennis;
  for (const offset of [-14.62, 0, 14.62]) {
    const x = tx + offset;
    for (const sign of [-1, 1])
      box(x + sign * 6.4, ty + 0.54, tz, 0.091, 1.08, 0.091, green);
    const high = (u) => 0.914 + 0.156 * (u / 6.4) ** 2;
    for (let i = 0; i < 16; i++) {
      const u = -6.4 + i * 0.8,
        v = u + 0.8,
        a = high(u),
        b = high(v);
      const ribbon = (l, r, L, R) => [
        [x + u, ty + l, tz],
        [x + v, ty + r, tz],
        [x + v, ty + R, tz],
        [x + u, ty + L, tz],
      ];
      links.quad(ribbon(0.025, 0.025, a, b), [
        [u, 0, 0],
        [v, 0, 0],
        [v, b, 0],
        [u, a, 0],
      ]);
      face(ribbon(a - 0.061, b - 0.061, a, b), white, 0.86);
      face(
        [
          [x + u, ty + a, tz - 0.014],
          [x + v, ty + b, tz - 0.014],
          [x + v, ty + b, tz + 0.014],
          [x + u, ty + a, tz + 0.014],
        ],
        white,
        1,
      );
    }
    box(x, ty + 0.455, tz, 0.05, 0.91, 0.039, white);
  }
  for (const u of [-21.93, -7.31, 7.31, 21.93]) {
    const x = tx + u;
    box(x, ty + 0.26, tz, 0.35, 0.52, 0.35, stone);
    box(x, ty + 4.21, tz, 0.126, 8.42, 0.126, iron);
    box(x, ty + 8.33, tz, 1.12, 0.094, 0.1, iron);
    for (const sign of [-1, 1])
      for (const dir of [-1, 1]) {
        box(
          x + sign * 0.34,
          ty + 8.23,
          tz + dir * 0.22,
          0.45,
          0.285,
          0.29,
          iron,
        );
        box(
          x + sign * 0.34,
          ty + 8.085,
          tz + dir * 0.24,
          0.399,
          0.021,
          0.242,
          white,
        );
      }
    if (Math.abs(u) > 10) continue;
    for (const sign of [-1, 1]) {
      const z = tz + sign * 2.08;
      for (let i = -1; i <= 1; i++)
        box(x + 0.158 * i, ty + 0.48, z, 0.143, 0.071, 1.94, 0x729994);
      for (const d of [-1, 1])
        box(x, ty + 0.23, z + d * 0.81, 0.39, 0.46, 0.085, iron);
    }
  }
  // The neighbouring pad's paint has no readable linework in the survey.
  // Infer the linework from the visible 28 by 15 m green area and red ends.
  const [bx, bz, , , by] = adjacent;
  for (const sign of [-1, 1]) {
    const x = bx + sign * 12.8,
      post = bx + sign * 15.4;
    box(post, by + 1.69, bz, 0.144, 3.38, 0.144, green);
    box(post, by + 0.84, bz, 0.294, 1.68, 0.294, 0x386378);
    box((post + x) / 2, by + 3.33, bz, 2.6, 0.134, 0.144, green);
    box(x, by + 3.475, bz, 0.089, 1.05, 1.8, white);
    for (const k of [-1, 1]) {
      box(
        x - sign * 0.05,
        by + 3.255 + k * 0.225,
        bz,
        0.025,
        0.044,
        0.617,
        iron,
      );
      box(
        x - sign * 0.05,
        by + 3.255,
        bz + k * 0.286,
        0.025,
        0.45,
        0.044,
        iron,
      );
    }
    const point = (i, r, t) => [
      bx + sign * 12.425 + Math.cos((i * Math.PI) / 10) * r,
      by + t,
      bz + Math.sin((i * Math.PI) / 10) * r,
    ];
    for (let i = 0; i < 20; i++) {
      face(
        [
          point(i, 0.24, 3.05),
          point(i + 1, 0.24, 3.05),
          point(i + 1, 0.214, 3.05),
          point(i, 0.214, 3.05),
        ],
        0xdd592a,
        1,
      );
      face(
        [
          point(i, 0.24, 3.05),
          point(i + 1, 0.24, 3.05),
          point(i + 1, 0.24, 3.02),
          point(i, 0.24, 3.02),
        ],
        0xdd592a,
        0.72,
      );
      face(
        [
          point(i, 0.22, 3.02),
          point(i + 0.148, 0.22, 3.02),
          point(i + 0.148, 0.142, 2.62),
          point(i, 0.142, 2.62),
        ],
        white,
        0.87,
      );
    }
    box(x - sign * 0.078, by + 3.04, bz, 0.157, 0.056, 0.09, 0xdd592a);
  }
  pads.finish();
  gear.finish();
  links.finish();
}
