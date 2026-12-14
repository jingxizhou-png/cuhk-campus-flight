import {sportsTrees12} from './sports12.js';
import { woodlandCells12 } from './woodland12.js';
import * as T from 'three';
import {roadTrees10} from './roads10.js';
import { eastTree9 } from './east8.js';
import { northTree8 } from './north8.js';
import { cells, seeds } from './tree-data.js';

// The source mesh remains the canopy core. Build foliage on the measured
// surface, including its sides and overhangs, so branches retain the real
// silhouette, sunlit colour and deep shade of each tree from all headings.
function sprays() {
  const canvas = document.createElement('canvas'),
    s = 640,
    tile = 1024;
  canvas.width = tile * 4;
  canvas.height = tile * 4;
  const ctx = canvas.getContext('2d');
  ctx.scale(tile / s, tile / s);
  let state = 1452094;
  const rand = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  const bell = () => rand() + rand() + rand() - 1.5;
  function leaf(x, y, ang, length, width, luma) {
    const dx = Math.cos(ang),
      dy = Math.sin(ang);
    const X = x + length * dx,
      Y = y + length * dy;
    const bend = (rand() - 0.5) * width * 0.65,
      twist = (rand() - 0.5) * width * 0.34;
    const g = Math.floor(Math.min(248, luma * (0.86 + rand() * 0.28)));
    const yellow = 0.85 + rand() * 0.21;
    const blue = 0.88 + rand() * 0.21;
    for (let side = 0; side < 2; side++) {
      const w = width * (side ? -0.55 : 0.55) + bend;
      const c = g * (side ? 0.86 : 1.05);
      ctx.fillStyle =
        'rgb(' + Math.round(c * yellow) + ',' + Math.round(c) + ',' + Math.round(c * blue) + ')';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(
        x + dx * length * 0.29 - dy * w,
        y + dy * length * 0.29 + dx * w,
        x + dx * length * 0.69 - dy * w * 0.93,
        y + dy * length * 0.69 + dx * w * 0.93,
        X,
        Y,
      );
      ctx.quadraticCurveTo(
        x + length * dx * 0.52 - dy * (bend + twist),
        y + length * dy * 0.52 + dx * (bend + twist),
        x,
        y,
      );
      ctx.fill();
    }
    if (length > 11) {
      ctx.strokeStyle = 'rgba(232,234,191,.43)';
      ctx.lineWidth = 0.47;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(X, Y);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(201,216,191,.27)';
      ctx.lineWidth = 0.39;
      ctx.beginPath();
      for (let k = 1; k <= 3; k++)
        for (let side of [-1, 1]) {
          const t = 0.15 * k;
          ctx.moveTo(x + dx * length * t, y + dy * length * t);
          ctx.lineTo(
            x + dx * length * (t + 0.22) - side * dy * width * 0.285,
            y + dy * length * (t + 0.22) + side * dx * width * 0.285,
          );
        }
      ctx.stroke();
    }
  }
  for (let q = 0; q < 16; q++) {
    ctx.save();
    ctx.translate((q % 4) * s, (q >> 2) * s);
    ctx.beginPath();
    ctx.rect(4, 4, s - 8, s - 8);
    ctx.clip();
    const widths = [0.58, 0.55, 0.46, 0.61, 0.45, 0.38, 0.69, 0.55];
    const sizes = [18, 16, 18, 22, 22, 21, 22, 17];
    const spread = sizes[q % 8] * (q < 8 ? 1.1 : 1.3);
    const density = Math.round(101 * (27 / spread) ** 1.55);
    const stems = [];
    const start = rand() * 6.28;
    const counts = 7 + Math.floor(rand() * 5);
    for (let k = 0; k < counts; k++) {
      const a = (k * 6.283) / counts + start + bell() * 0.35;
      const length = (0.59 + 0.41 * rand()) * s * 0.367;
      const x = s * 0.5,
        y = s * 0.54;
      const dx = length * Math.cos(a),
        dy = length * Math.sin(a);
      const twist = bell() * 20;
      stems.push([x, y, dx, dy, twist]);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 0.48 * dx + twist, y + 0.56 * dy, x + dx, y + dy);
      ctx.strokeStyle = 'rgb(80,69,62)';
      ctx.lineWidth = 1.7;
      ctx.stroke();
    }
    for (let k = 0; k < density; k++) {
      let [x, y, dx, dy, t] = stems[k % counts];
      const u = 0.15 + 0.89 * rand(),
        branch = Math.atan2(dy, dx);
      x += dx * u + bell() * 26 + t * Math.sin(3.14 * u);
      y += dy * u + bell() * 28;
      const l = spread * (0.7 + rand() * 0.63);
      const bright = (67 + 55 * u + (43 * k) / density) * (1 + bell() * 0.48);
      for (let v = 0; v < 5; v++) {
        let a = branch + (v - 2) * 1.01 + bell() * 0.65;
        const bx = x + Math.cos(a) * l * (1.18 + rand() * 0.8);
        const by = y + Math.sin(a) * l * (1.26 + rand() * 0.7);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(bx, by);
        ctx.lineWidth = 0.75;
        ctx.stroke();
        let n = 3 + Math.floor(rand() * 3);
        for (let i = 0; i < n; i++) {
          const u = (i + 0.38 + rand() * 0.38) / n;
          const tilt = a + (i % 2 ? 1 : -1) * (0.6 + 0.68 * rand());
          const len = l * (0.53 + rand() * 0.68);
          leaf(
            x + (bx - x) * u,
            y + (by - y) * u,
            tilt,
            len,
            len * widths[q % 8] * 1.115,
            bright * (0.69 + rand() * 0.64),
          );
        }
      }
    }
    ctx.restore();
  }
  // Premultiply the cutout atlas so mipmaps retain foliage colour near the tips.
  const tex = new T.CanvasTexture(canvas);
  tex.premultiplyAlpha = true;
  tex.flipY = false;
  tex.name = 'Leaf sprays / 4096';
  tex.anisotropy = 16;
  return tex;
}

const vertexShader = `
attribute vec2 leafLift;
attribute vec3 ground;
attribute vec2 axis;
attribute float rgb565;
varying vec2 tile;
varying vec3 tone;
varying float repel;
varying float actual;
vec3 rnd(vec3 p){
 p=fract(p*vec3(.1031,.1030,.0973));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
void main(){
 vec3 origin=ground/vec3(24.,64.,24.)-vec3(1024.,0.,1300.);
 if(origin.y>=512.)origin.y-=512.;
 bool skip=false;
 ${roadTrees10}
 ${sportsTrees12}
 ${eastTree9}
 if(origin.x<0.){
   ${northTree8}
 }
 if(skip){gl_Position=vec4(2.,2.,2.,1.);return;}
 vec2 o=axis/127.5-1.;
 vec3 n=vec3(o,1.-abs(o.x)-abs(o.y));
 n.xy+=clamp(-n.z,0.,1.)*mix(vec2(1.),vec2(-1.),step(0.,n.xy));
 n=normalize(n);
 float d=length(cameraPosition-origin);
 float layer=position.z;
 vec3 seed=rnd(ground*.03125+layer);
 vec3 root=rnd(ground*.04127);
 float fade=layer<1.5
   ? 1.-smoothstep(184.+root.y*27.,251.+root.y*41.,d)
   : 1.-smoothstep(105.+root.y*24.,153.+root.y*29.,d);
 if(layer<0.){
   // Narrow lenses keep a useful projected leaf size farther away.
   float zoom=clamp(sqrt(.45*projectionMatrix[1][1]),1.,2.18);
   fade=smoothstep(184.+root.y*18.,235.+root.y*17.,d)
        *(1.-smoothstep(462.+root.z*53.,580.+root.z*75.,d/zoom));
 }
 if(layer>=5.)fade=1.-smoothstep(32.+root.y*8.,67.+root.y*10.,d);
 if(layer>7.5)fade=1.-smoothstep(13.+root.y*3.,27.+root.y*6.,d);
 if(fade<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
 float a=6.283*root.x+layer*2.39+seed.x*.37;
 vec3 right=normalize(cross(n,abs(n.y)>.932?vec3(1,0,0):vec3(0,1,0)));
 vec3 forward=cross(n,right);
 vec3 radial=right*cos(a)+forward*sin(a);
 vec3 crosswise=cross(n,radial);
 float c=layer<0.?.17+.39*seed.x:(layer==0.?.07:.54+.25*seed.x);
 vec3 across=normalize(radial*(1.-c)+n*c);
 float radius=layer>=5. ? 1.14+.67*seed.z:2.86+.67*root.z+.58*seed.y;
 if(layer<1.5)radius+=smoothstep(38.,171.,d)*.76;
 if(layer<0.)radius=5.6+1.2*seed.z;
 float hub=1.-step(.1,abs(position.x)+abs(position.y));
 vec3 bend=normalize(cross(across,crosswise))*(.15+.28*seed.z)*hub;
 float outward=layer>=5.?(.65+.46*seed.x):(.20+root.y*.31);
 bool garden=ground.y>=32768.;
 float shrub=garden ? mix(.315,.62,smoothstep(8.,9.4,origin.y)) : 1.;
 vec3 P=origin+shrub*(.65+.35*fade)*(n*outward+bend+
    ((layer<=0.)?vec3(0.):radial*(layer>=5.?.72:.51))+radius*(crosswise*position.x+across*position.y));
 float id=floor(15.999*seed.z);
 tile=vec2(mod(id,4.),floor(id*.25))+position.xy+.5;
 tile*=.25;
 vec3 raw=vec3(floor(rgb565/2048.),mod(floor(rgb565/32.),64.),mod(rgb565,32.))*vec3(176./31.,180./63.,176./31.)/255.;
 vec3 sky=vec3(.72,.99,1.07),sun=vec3(.88,1.01,.69);
 vec3 shift=mix(sky,sun,smoothstep(.21,.49,raw.g));
 vec3 sunVec=normalize(vec3(.825,1.,.525));
 float rim=max(0.,dot(n,sunVec));
 float dap=.5+.5*cos(dot(origin*.71+radial*.48,vec3(.97,2.21,.59)));
 float exposure=.773+.263*seed.y+.112*position.y+.16*rim+.084*hub+.077*dap;
 exposure*=layer>=5.?1.055:1.;
 vec3 season=mix(vec3(.97,1.,1.04),vec3(1.045,1.,.925),rnd(floor(origin*.153)).x);
 tone=(raw*.72+raw.g*shift*.28)*exposure*season;
 // True near-field twigs. The centre stem and paired, folded leaf blades
 // share a branch coordinate frame. They do not follow the camera.
 actual=0.;
 if(layer>7.5){
    vec3 growth=normalize(n*.86+radial*.42+vec3(0.,.32,0.));
    vec3 side=crosswise;
    vec3 mid=normalize(cross(side,growth));
    vec3 bud=n*(.40+.29*seed.x)+radial*(.39+.36*seed.z);
    P=origin+shrub*fade*(bud+growth*position.y+side*position.x+mid*leafLift.x);
    float backlight=dot(growth,sunVec);
    tone*=leafLift.y*(.96+.18*backlight);
    if(leafLift.y<.4)tone=tone.g*vec3(1.62,1.24,.78);
    actual=1.;tile=vec2(.125,.125);
 }
 repel=fade;
 gl_Position=projectionMatrix*(modelViewMatrix*vec4(P,1.));
}
`;
const fragmentShader = `
uniform sampler2D branches;
varying vec2 tile;
varying vec3 tone;
varying float repel;
varying float actual;
void main(){
 if(actual>.5){
   gl_FragColor=sRGBTransferEOTF(vec4(tone,1.));
   #include <colorspace_fragment>
   return;
 }
 vec4 t=texture2D(branches,tile);
 float mask=t.a*min(repel*1.9,1.);
 if(mask<.147)discard;
 vec3 w=t.rgb/max(.001,t.a);
 vec3 albedo=clamp(tone*vec3(.959,.967,.936)*(.24+w*1.37),.0,1.);
 gl_FragColor=sRGBTransferEOTF(vec4(albedo,smoothstep(.12,.54,mask)));
 #include <colorspace_fragment>
}
`;

export function addTrees(scene) {
  const root = new T.Group();
  root.add(fanPalms());
  root.name = 'Canopy / CUHK';
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    toneMapped: false,
    alphaToCoverage: true,
    uniforms: { branches: { value: sprays() } },
  });
  // Batches follow the survey's spatial cells. Each instance uses XYZ,
  // a two-component octahedral surface normal, and sampled sRGB in RGB565.
  // The high bit on Y marks smaller managed plantings around the lake.
  const { words, combined } = woodlandCells12(cells, seeds, material.uniforms.branches.value);
  const pos = [],
    idx = [];
  for (let i = 0; i < 8; i++) {
    // Four facets share a lifted centre. The normal follows the branch,
    // producing angular parallax when the camera grazes the crown.
    pos.push(-0.5, -0.5, i, 0.5, -0.5, i, 0.5, 0.5, i, -0.5, 0.5, i, 0, 0, i);
    const a = i * 5;
    idx.push(a, a + 1, a + 4, a + 1, a + 2, a + 4, a + 2, a + 3, a + 4, a + 3, a, a + 4);
  }
  // Reuse a single folded-twig mesh at each measured anchor. Fade and
  // cull the high detail geometry independently of the core canopy.
  const lift = Array((pos.length / 3) * 2).fill(0);
  for (let branch = 8; branch < 13; branch++) {
    const tip = .68 + .062 * (branch - 8);
    const vert = (x, y, z, f) => {
      pos.push(x, y, branch);
      lift.push(z, f);
      return pos.length / 3 - 1;
    };
    let a = vert(-0.012, -0.32, 0, 0.33);
    vert(0.012, -0.32, 0, 0.33);
    vert(0.003, tip, 0, 0.31);
    vert(-0.003, tip, 0, 0.31);
    idx.push(a, a + 1, a + 2, a, a + 2, a + 3);
    for (let k = 0; k < 11; k++) {
      const dir = k % 2 === 0 ? -1 : 1,
        angle = 2.39996 * k + 0.65 * branch,
        t = k / 11;
      const l = (0.188 - 0.082 * t) * dir,
        Y = tip * (0.095 + 0.082 * k),
        w = 0.05 * (1 - t * 0.54);
      const sn = Math.sin(angle),
        cs = Math.cos(angle);
      const hue = 0.87 + 0.27 * t + 0.12 * cs;
      const leaf = (u, v, h, light) =>
        vert(
          u * l * cs - v * w * sn,
          Y + u * (0.116 + 0.024 * sn) + h,
          u * l * sn + v * w * cs,
          hue * light,
        );
      a = leaf(0, 0, 0, 0.7);
      leaf(0.37, -1, 0.012, 1.07);
      leaf(0.43, 0, 0.029, 1.13);
      leaf(0.38, 1, 0.009, 0.81);
      leaf(1, 0, -0.01, 1);
      idx.push(a, a + 1, a + 2, a, a + 2, a + 3, a + 2, a + 1, a + 4, a + 3, a + 2, a + 4);
    }
  }
  const blade = new T.Float32BufferAttribute(lift, 2);
  const vertices = new T.Float32BufferAttribute(pos, 3);
  const triangles = new T.Uint16BufferAttribute(idx, 1);
  let start = 0;
  const batches = [];
  for (const [x, y, z, radius, count] of combined) {
    const g = new T.InstancedBufferGeometry();
    g.setIndex(triangles);
    g.setAttribute('position', vertices);
    g.setAttribute('leafLift', blade);
    const wordView = words.subarray(start * 5, (start + count) * 5);
    const records = new T.InstancedInterleavedBuffer(wordView, 5);
    const oct = new Uint8Array(count * 2);
    for (let i = 0; i < count; i++) {
      oct[i * 2] = wordView[i * 5 + 3] & 255;
      oct[i * 2 + 1] = wordView[i * 5 + 3] >>> 8;
    }
    g.setAttribute('ground', new T.InterleavedBufferAttribute(records, 3, 0, false));
    g.setAttribute('axis', new T.InstancedBufferAttribute(oct, 2, false));
    g.setAttribute('rgb565', new T.InterleavedBufferAttribute(records, 1, 4, false));
    g.instanceCount = count;
    start += count;
    const center = new T.Vector3(x, y, z);
    g.boundingSphere = new T.Sphere(center, radius);
    const mesh = new T.Mesh(g, material);
    mesh.renderOrder = 4;
    root.add(mesh);
    batches.push([
      mesh,
      center,
      (radius + 183) ** 2,
      (radius + 293) ** 2,
      (radius + 78) ** 2,
      (radius + 34) ** 2,
    ]);
  }
  const distant = [];
  distantWoodland(root, words, material, distant);
  gardenTrees(root, material.uniforms.branches.value);
  scene.add(root);
  function update(camera) {
    const pos = camera.position;
    const zoom = T.MathUtils.clamp(Math.sqrt(.45 * camera.projectionMatrix.elements[5]), 1, 2.18);
    for (const [mesh, center, near, radius] of distant) {
      const d = center.distanceToSquared(pos);
      mesh.visible = d > near && d < (radius + 656 * zoom) ** 2;
    }
    for (const [mesh, center, near, far, close, micro] of batches) {
      const d = center.distanceToSquared(pos);
      mesh.visible = d < far;
      // Draw two sprays per clump at middle distance. The other three
      // have faded completely before the batch switches detail levels.
      mesh.geometry.setDrawRange(0, d < micro ? triangles.count : d < close ? 96 : d < near ? 60 : 24);
    }
  }
  // Multiple cameras share the survey. Cull independently of the map,
  // flight and panoramic passes, without a per-frame loop over every leaf.
  const prior = scene.onBeforeRender;
  scene.onBeforeRender = function (renderer, scene, camera, rt) {
    prior?.call(this, renderer, scene, camera, rt);
    update(camera);
  };
  return { root, update };
}


// Use one large, folded spray per small group of distant anchors. The
// budget is independent of the 13-layer near geometry. A 216 m spatial
// block culls together and the two distance ranges overlap at the join.
function distantWoodland(root, words, material, batches) {
  const cells = new Map();
  for (let j = 0; j < words.length; j += 5) {
    if (words[j+1] >= 32768) continue;
    const hash = Math.imul(words[j], 73856093) ^ Math.imul(words[j+1], 19349663) ^
      Math.imul(words[j+2], 83492791);
    if ((hash >>> 0) / 4294967296 > .385) continue;
    const key = ((words[j] / 5184) | 0) + 16 * ((words[j + 2] / 5184) | 0);
    let bucket = cells.get(key);
    if (!bucket) cells.set(key, bucket = []);
    bucket.push(j);
  }
  const vertices = new T.Float32BufferAttribute([
    -.5,-.5,-1, .5,-.5,-1, .5,.5,-1, -.5,.5,-1, 0,0,-1,
  ], 3);
  const lift = new T.Float32BufferAttribute(new Float32Array(10), 2);
  const triangles = new T.Uint16BufferAttribute([0,1,4, 1,2,4, 2,3,4, 3,0,4], 1);
  for (const bucket of cells.values()) {
    const coords = new Uint16Array(5 * bucket.length);
    const oct = new Uint8Array(2 * bucket.length);
    const box = new T.Box3(), point = new T.Vector3();
    let k = 0;
    for (const j of bucket) {
      for (let t = 0; t < 5; t++) coords[5*k+t] = words[j+t];
      oct[k*2] = words[j+3] & 255;
      oct[k*2+1] = words[j+3] >>> 8;
      box.expandByPoint(point.set(words[j]/24-1024,words[j+1]/64,words[j+2]/24-1300));
      k++;
    }
    const data = new T.InstancedInterleavedBuffer(coords, 5);
    const g = new T.InstancedBufferGeometry();
    g.setIndex(triangles);
    g.setAttribute('position', vertices);
    g.setAttribute('leafLift', lift);
    g.setAttribute('ground', new T.InterleavedBufferAttribute(data, 3, 0, false));
    g.setAttribute('axis', new T.InstancedBufferAttribute(oct, 2, false));
    g.setAttribute('rgb565', new T.InterleavedBufferAttribute(data, 1, 4, false));
    g.instanceCount = k;
    g.boundingSphere = box.expandByScalar(4).getBoundingSphere(new T.Sphere());
    const mesh = new T.Mesh(g, material);
    mesh.renderOrder = 5;
    root.add(mesh);
    const {center, radius} = g.boundingSphere;
    batches.push([mesh, center, Math.max(0, 184 - radius) ** 2, radius]);
  }
}

// The survey merged the crowns along the south edge of the island into one strip.
export const treeClip = `
  if(p.x>436.5 && p.x<457. && p.z>388.4 && p.z<394.7 && p.y>7.45 && p.y<17.) discard;
  if(p.x>440. && p.x<467. && p.z>368.&&p.z<395.&&p.y>4.5&&p.y<6.25) {
    vec2 a=p.xz-vec2(453.96,381.55);
    float r=length(a);
    vec2 step0=floor(p.xz*21.);
    vec3 d=fract(step0.xyx*vec3(.1031,.1030,.0973));
    d+=dot(d,d.yxz+33.33);
    float noise=fract((d.x+d.y)*d.z)-.5;
    float lawn=smoothstep(3.80,4.22,r)*smoothstep(454.52,455.44,p.x+.27*noise+.17*sin(p.z*1.9));
    float trail=smoothstep(.40,1.1,abs(p.z-388.23));
    trail=mix(trail,1.,smoothstep(453.,455.42,p.x));
    float edge=1.-.36*(1.-smoothstep(3.91,4.85,r));
    vec3 grass=vec3(.30,.517,.244)*(1.+.26*noise)*edge;
    diffuseColor.rgb*=mix(vec3(1.),grass,lawn*trail);
    float shade=smoothstep(.9,2.2,abs(p.z-390.1));
    float row=mod((p.x-440.5)*.319+.5,1.)-.5;
    float base=smoothstep(.02,1.04,length(vec2(row*3.13,p.z-391.24)));
    diffuseColor.rgb*=mix(.69,1.,shade)*mix(.63,1.,base);
    float front=length(vec2(a.x-.7,a.y+.28));
    diffuseColor.rgb*=mix(.67,1.,smoothstep(3.5,4.65,front));
  }
`;
// Fan palms along the path linking the pavilion to the southern bridge.
// The trunk row follows the measured strip of crowns. Heights, fan sizes
// and spacing are estimates from the two CUHK reference views.
function fanPalms() {
  const pos = [],
    col = [],
    ix = [];
  let s = 2321;
  const random = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
  const vec = (x, y, z) => new T.Vector3(x, y, z),
    tau = 2 * Math.PI;
  const sun = vec(0.825, 1, 0.525).normalize();
  function pt(p, c, t) {
    pos.push(p.x, p.y, p.z);
    t = Math.max(0.15, t);
    col.push(c.r * t, c.g * t, c.b * (t * 0.83 + 0.15));
    return pos.length / 3 - 1;
  }
  function quad(a, b, c, d) {
    ix.push(a, b, c, b, d, c);
  }
  function branch(base, tip, r1, r2, color, segments = 5, steps = 1) {
    const axis = tip.clone().sub(base).normalize();
    const side = vec(0, 0, 1).cross(axis).normalize(),
      face = axis.clone().cross(side);
    for (let j = 0; j <= steps; j++) {
      const y = j / steps,
        o = base.clone().lerp(tip, y);
      const r = (r1 + (r2 - r1) * y) * (0.937 + 0.09 * random());
      const h = (0.84 + 0.28 * random()) * (0.52 + 0.42 * Math.sin(y * 3.14));
      const start = pos.length / 3;
      for (let i = 0; i < segments; i++) {
        let a = (i * tau) / segments;
        const v = side.clone().multiplyScalar(Math.cos(a)).addScaledVector(face, Math.sin(a));
        const p = o.clone().addScaledVector(v, r);
        const index = pt(p, color, (0.43 + 0.54 * Math.max(0, v.dot(sun))) * h * (0.87 + 0.25 * random()));
        if (j > 0) {
          const next = start + ((i + 1) % segments);
          quad(index - segments, next - segments, index, next);
        }
      }
    }
  }
  const bark = new T.Color(0x958d7b),
    rib = new T.Color(0x788358);
  for (const [x, z, top, scale] of [
    [436.9, 391.4, 14.1, 1.03],
    [440.57, 391.3, 13.74, 1.02],
    [444.1, 391.17, 13.88, 0.99],
    [447.1, 391.08, 13.18, 0.91],
    [450.5, 391.5, 13.29, 0.94],
    [453.11, 391.4, 12.85, 0.91],
  ]) {
    const base = vec(x, 4.55, z),
      crown = vec(x + random() * 0.43 - 0.2, top, z + random() * 0.38 - 0.19);
    branch(base, crown, 0.207, 0.151, bark, 11, 84);
    branch(crown.clone().add(vec(0, -0.63, 0)), crown, 0.19, 0.28, new T.Color(0x66503b), 9, 13);
    for (let j = 0; j < 37; j++) {
      const angle = j * 2.4 + x,
        age = j / 36;
      const radial = vec(Math.cos(angle), 0, Math.sin(angle));
      const side = vec(-radial.z, 0, radial.x);
      const e = (1 - age) * 1.66 - 0.45 + random() * 0.32;
      const len = (1.12 + random() * 0.34) * scale;
      const foot = crown.clone().add(vec(0, -0.65 * age, 0));
      const fan = foot.clone().addScaledVector(radial, len * Math.cos(e));
      fan.y += len * Math.sin(e);
      branch(foot, fan, 0.048, 0.023, rib);
      const color =
        age > 0.9
          ? new T.Color(0xa0936e)
          : new T.Color([0x718760, 0x78936b, 0x769776, 0x8f9f78, 0x68826b, 0x9ca67e][j % 6]);
      const t = (0.36 + 0.44 * (1 - age) + 0.39 * Math.max(0, radial.dot(sun))) * (0.71 + 0.53 * random());
      const lobe = scale * (1.12 + random() * 0.39),
        count = 19;
      for (let k = 0; k < count; k++) {
        const q = (k + 0.5) / count - 0.5;
        const turn = q * 1.84,
          delta = 1.24 / count;
        const bend = 0.66 + age * 0.54 + random() * 0.55;
        const tipLen = lobe * (0.84 + 0.29 * random()) * (1 - 0.26 * q * q);
        for (let st = 0; st <= 4; st++) {
          const r = st / 4;
          for (let sign of [-1, 1]) {
            const az = turn + delta * sign * (1 - 0.89 * Math.pow(r, 3.4));
            const u = st < 3 ? r * lobe : r * tipLen;
            const slope = e + 0.13 - bend * r * r * 0.94;
            const d = fan
              .clone()
              .addScaledVector(radial, u * Math.cos(az) * Math.cos(slope))
              .addScaledVector(side, u * Math.sin(az));
            d.y += u * (Math.sin(slope) - 0.12 * r) + sign * u * 0.026;
            const index = pt(
              d,
              color,
              t * (0.71 + 0.4 * r) * (sign === 1 ? 1.16 : 0.79) * (0.87 + 0.27 * random()),
            );
            if (st && sign === 1) quad(index - 3, index - 2, index - 1, index);
          }
        }
      }
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setIndex(ix);
  g.computeBoundingSphere();
  const mesh = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
  );
  mesh.name = 'Lake Ad Excellentiam / fan palms';
  return mesh;
}

// Small garden trees, with forks and secondary twigs, follow the two
// visible rows of tree pits on the terraces. Heights and crown radii vary.
function gardenTrees(root, texture) {
  const data = [],
    ids = [],
    colour = [],
    pos = [],
    uv = [],
    tint = [],
    branches = [];
  let s = 19321;
  let avenue=false;
  function rng() {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  }
  const V = (...a) => new T.Vector3(...a),
    sun = V(0.825, 1, 0.525).normalize();
  const tone = new T.Color();
  function stem(a, b, r, k) {
    const i = data.length / 3;
    const w = b.clone().sub(a).normalize(),
      x = V(0, 0, 1).cross(w).normalize(),
      z = w.clone().cross(x);
    for (let j = 0; j < 6; j++) {
      const t = (j * Math.PI) / 3,
        N = x.clone().multiplyScalar(Math.cos(t)).addScaledVector(z, Math.sin(t));
      data.push(...a.clone().addScaledVector(N, r).toArray(), ...b.clone().addScaledVector(N, k).toArray());
      tone.set(0x897769).multiplyScalar(0.41 + 0.53 * Math.max(0, N.dot(sun)));
      colour.push(...tone.toArray(), ...tone.toArray());
      const e = i + 2 * j,
        f = i + ((j * 2 + 2) % 12);
      ids.push(e, e + 1, f, f, e + 1, f + 1);
    }
  }
  function floret(c, size, N) {
    for (let j = 0; j < 4; j++) {
      const a = 2 * Math.PI * rng(),
        t = 0.14 + 1.29 * rng(),
        x = V(Math.cos(a), 0, Math.sin(a)),
        v = V(-Math.sin(a) * Math.cos(t), Math.sin(t), Math.cos(a) * Math.cos(t)),
        O = c
          .clone()
          .addScaledVector(x, 0.29 * rng())
          .addScaledVector(v, 0.3 * rng());
      const z = pos.length / 3,
        id = Math.floor(8 * rng());
      const rad = size * (0.69 + 0.68 * rng());
      tone
        .set(avenue ? (rng() > .55 ? 0x647354 : 0x425e49) : (rng() > 0.55 ? 0x718650 : 0x5d7954))
        .multiplyScalar(0.54 + 0.71 * Math.max(0, N.dot(sun)) + 0.21 * rng());
      for (const [k, l] of [
        [-0.5, -0.5],
        [-0.5, 0.5],
        [0.5, 0.5],
        [0.5, -0.5],
      ]) {
        pos.push(
          ...O.clone()
            .addScaledVector(x, k * rad)
            .addScaledVector(v, l * rad)
            .toArray(),
        );
        uv.push(((id % 4) + 0.5 + k) / 4, ((id >> 2) + 0.5 - l) / 4);
        tint.push(...tone.toArray());
      }
      branches.push(z, z + 1, z + 2, z, z + 2, z + 3);
    }
  }
  const sites = [
    [529.4, 60.68, 117, 6.4, 2.05],
    [533.9, 60.67, 116.2, 5.42, 1.95],
    [539.9, 60.72, 115, 6.9, 2.21],
    [544.5, 60.68, 114.4, 5.63, 2.12],
    [553.7, 60.75, 131.2, 5.61, 2.16],
    [531.08, 60.68, 125.9, 6.67, 2.31],
    [579.1, 59.04, 69.01, 5.45, 1.96],
    [584.62, 59.04, 66.45, 6.3, 1.95],
    [590.07, 59.03, 63.8, 4.69, 1.75],
    [595.6, 59.04, 60.84, 5.56, 1.74],
    [600.8, 59.02, 57.6, 5.44, 2.17],
    [605.7, 59.04, 54.08, 5.19, 1.92],
  ];
  // Thirty tree pits on the two margins of the Mall, matching roads10.
  const north=[74,98,105,111,131,137,145,152,161,181,205,233,241];
  const south=[74,87,95,103,111,120,128,136,175,182,190,198,206,228,236,244,251];
  for(const x of north)sites.push([x,100.73,-9.38+.23*Math.cos(x),6.67+1.12*Math.sin(x),3.40+.43*Math.cos(x)]);
  for(const x of south)sites.push([x,100.73,11.71+.24*Math.cos(x),7.14+.73*Math.cos(x),3.49+.36*Math.sin(x)]);
  for (const [x, y, z, h, r] of sites) {
    avenue=y>95;
    const base = V(x, y, z),
      fork = V(x + 0.22 * rng(), y + h * 0.44, z + 0.21 * rng());
    stem(base, fork, h * 0.023, h * 0.015);
    // Five primary limbs split into the seventeen secondary sprays.
    // Every fork begins on the trunk or another limb.
    const leaders = [];
    if (avenue) {
      const phase = rng() * Math.PI * 2;
      for (let i = 0; i < 5; i++) {
        const a = phase + i * 1.25664 + (rng() - .5) * .34;
        const start = fork.clone().lerp(base, i === 0 ? 0 : .13 + rng() * .23);
        const spread = r * (.147 + .117 * rng());
        const end = V(x + spread*Math.sin(a), y + h*(.397+.13*rng()), z + spread*Math.cos(a));
        const mid = start.clone().lerp(end, .49).add(V(.18*rng()-.09,.28*rng()-.08,.18*rng()-.09));
        stem(start, mid, .091, .073);
        stem(mid, end, .073, .055);
        leaders.push({a, end});
      }
    }
    const stems = avenue ? 17 : 10;
    for (let j = 0; j < stems; j++) {
      const a = j * 2.4 + rng() * 0.57,
        frac = 0.02 + j / stems,
        off = r * (0.78 - 0.46 * frac) * (0.79 + 0.49 * rng());
      const to = V(x + off * Math.sin(a), y + h * (0.59 + 0.37 * frac), z + off * Math.cos(a));
      const parent = avenue
        ? leaders.reduce((u,v) => Math.cos(u.a-a) > Math.cos(v.a-a) ? u : v).end
        : fork;
      const joint = parent.clone().lerp(to, 0.54).add(V(0.08, 0.21, 0.03));
      if (avenue) joint.add(V(.36*rng()-.18, .38*rng()-.18, .33*rng()-.16));
      stem(parent, joint, avenue ? .048 : .065, .037);
      stem(joint, to, 0.038, 0.014);
      for (let c = 0; c < 6; c++) {
        const t = a + c * 2.391;
        const N = V(Math.sin(t), rng() - 0.072, Math.cos(t)).normalize();
        const tip = to.clone().addScaledVector(N, r * (0.24 + 0.224 * rng()));
        stem(to, tip, 0.016, 0.006);
        floret(tip, r * (0.46 + 0.228 * rng()), N);
      }
    }
  }
  const geometry = (p, i, c) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(i);
    g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    return g;
  };
  root.add(
    new T.Mesh(
      geometry(data, ids, colour),
      new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    ),
  );
  const foliage = geometry(pos, branches, tint);
  foliage.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const leaves = new T.MeshBasicMaterial({
    side: T.DoubleSide,
    map: texture,
    alphaTest: 0.285,
    vertexColors: true,
  });
  leaves.onBeforeCompile = (program) => {
    const varying = 'varying float onMall12;\n';
    program.vertexShader = varying + program.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nonMall12=step(95.,position.y);'
    );
    program.fragmentShader = varying + program.fragmentShader.replace(
      '#include <map_fragment>',
      `vec4 leaf=texture2D(map,vMapUv);
       vec3 tint=leaf.rgb/max(.02,leaf.a);
       vec3 shade=sRGBTransferEOTF(vec4(.19+1.55*tint,1.)).rgb;
       diffuseColor*=vec4(mix(.42+tint*1.13,shade,onMall12),leaf.a);`,
    );
  };
  root.add(new T.Mesh(foliage, leaves));
}
