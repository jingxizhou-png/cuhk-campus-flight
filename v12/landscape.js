import * as T from 'three';
import { rng, clamp, canvasMap } from './world.js';
const P = Math.PI,
  tau = 2 * P,
  V = T.Vector3,
  random = rng(2885),
  rn = (a, b) => a + (b - a) * random();
function noiseField() {
  const data = Float32Array.from({ length: 65536 }, random);
  const val = (x, y) => data[(x & 255) + ((y & 255) << 8)],
    mix = (a, b, t) => a + t * (b - a),
    s = (t) => t * t * (3 - 2 * t);
  const smooth = (x, y) => {
    const a = Math.floor(x),
      b = Math.floor(y),
      u = s(x - a),
      v = s(y - b);
    return mix(mix(val(a, b), val(a + 1, b), u), mix(val(a, b + 1), val(a + 1, b + 1), u), v);
  };
  return (x, y) =>
    smooth(x, y) * 0.45 +
    smooth(x * 2, y * 2) * 0.25 +
    smooth(x * 4, y * 4) * 0.15 +
    smooth(x * 8, y * 8) * 0.083 +
    smooth(x * 16, y * 16) * 0.046 +
    smooth(x * 32, y * 32) * 0.021;
}
const noise = noiseField();
const mix = (a, b, t) => a + (b - a) * t,
  UP = new V(0, 1, 0);
const add = (scene, geom, mat, cast = false, receive = false) => {
  const mesh = new T.Mesh(geom, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  scene.add(mesh);
  return mesh;
};
export function lightWorld(scene) {
  // Warm low-angle sun, soft sky bounce and bluish humidity over the valley.
  const sun = new T.DirectionalLight(0xffebcf, 3.74);
  sun.position.set(-44, 48, 27);
  sun.target.position.set(0, 0, -3);
  scene.add(sun, sun.target);
  const sh = sun.shadow;
  sh.mapSize.set(3072, 3072);
  Object.assign(sh.camera, { left: -62, right: 62, top: 60, bottom: -58, near: 1, far: 151 });
  sh.camera.updateProjectionMatrix();
  sh.normalBias = 0.025;
  sh.bias = -0.000135;
  sh.radius = 1.45;
  sun.castShadow = true;
  scene.add(new T.HemisphereLight(0xc9e4ff, 0xd3bfaa, 1.49));
  scene.fog = new T.FogExp2(0xb6cedf, 0.00256);
  scene.background = new T.Color(0xc8dfef);
  const cloud = canvasMap(
    768,
    768,
    (g, w, h) => {
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const p = (y * w + x) * 4;
          const n = noise(x / 102, y / 103);
          im.data[p] = n * 255;
          im.data[p + 1] = clamp(0.5 + (n - noise((x + 5) / 102, (y + 6) / 103)) * 5, 0, 1) * 255;
          im.data[p + 2] = 255 * random();
          im.data[p + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    },
    false,
  );
  cloud.wrapS = cloud.wrapT = T.MirroredRepeatWrapping;
  cloud.anisotropy = 1;
  const sky = add(
    scene,
    new T.SphereGeometry(234, 40, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { tex: { value: cloud }, sun: { value: sun.position.clone().normalize() } },
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;
   uniform sampler2D tex; uniform vec3 sun;
   void main(){
    vec3 d=normalize(dir);
    float h=max(d.y,0.),a=max(dot(d,sun),0.);
    vec3 blue=mix(vec3(.579,.730,.824),vec3(.061,.205,.468),1.-exp(-3.5*pow(h,.81)));
    float f=max(.001,h+.115);
    vec2 uv=vec2(d.x,d.z)*vec2(.255,.265)/f+vec2(.351,.652);
    vec3 field=texture2D(tex,uv).rgb;
    vec3 detail=texture2D(tex,uv*3.65+field.r*.046).rgb;
    float edge=texture2D(tex,uv*12.4+.76*detail.r).r;
    float n=field.r*.76+detail.r*.18+edge*.06-(h-.21)*.18;
    vec3 cloudc=mix(vec3(.515,.646,.792),vec3(1.18,1.16,1.085),smoothstep(.18,.8,field.g*.62+detail.g*.38));
    float under=texture2D(tex,uv+vec2(-.011,.007)).r;
    under=under*.80+texture2D(tex,uv+vec2(-.048,.023)).r*.20;
    float castShadow=smoothstep(.50,.61,under-n*.045);
    cloudc*=1.-.095*castShadow;
    cloudc+=vec3(.92,.914,.90)*clamp((n-under)*1.12,-.20,.12);
    cloudc=mix(cloudc,vec3(1.13,1.11,1.07),smoothstep(.58,.69,n)*.42);
    vec3 col=mix(blue,cloudc,smoothstep(.502,.607,n)*smoothstep(.026,.237,h));
    col+=max(0.,detail.r-.46)*vec3(.19,.155,.12)*smoothstep(.12,.69,h);
    col+=vec3(1.,.82,.63)*(.15*pow(a,4.)+.24*pow(a,25.)+.52*pow(a,245.)+2.*smoothstep(.99972,.99995,a));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
    }),
  );
  sky.renderOrder = -100;
  sky.frustumCulled = false;
  return { sky, sun };
}
const terrainRand = rng(210617),
  rr = (a, b) => a + (b - a) * terrainRand();
const smooth = (a, b, n) => {
  const t = clamp((n - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const seaLine = -6,
  edgeTrees = [];
// The shoulder of the central campus drops into the eastern inlet. Keep the
// foreground just below the walkable hill mesh and its two raised terraces.
function ground(x, z) {
  const north = smooth(42, 132 + 30 * smooth(-70, 345, z), x);
  const edge = Math.max(42 - x, x - 235, -112 - z, z - 392, 0);
  const extension = 32 * north * smooth(10, 44, edge) * (1 - smooth(74, 160, edge));
  const lower = Math.max(0, -42 - x, -46 - z, z - 270);
  const ridge = Math.max(0, noise(x / 84, z / 107) - 0.25);
  let y =
    -2 + extension - 0.26 * lower * smooth(-8, -155, x) + smooth(7, 90, Math.min(lower, edge)) * ridge * 36;
  // Bring the waterline close to the pavilion, leaving clear sight lines
  // from the sculpture terrace to the ridgeline across the inlet.
  const headland = 282 + 122 * smooth(12, 151, x);
  const shore = headland + (noise(x * 0.009, z * 0.003) - 0.5) * 102;
  const cliff = 1 - smooth(22, 52, Math.abs(x - 208));
  y = mix(y, seaLine - 7, smooth(shore, shore + 154, z));
  y = mix(y, Math.min(y, -2 - (z - 385) * 0.49), cliff * smooth(385, 398, z));
  y = mix(y, -69, smooth(120, 325, edge) * smooth(100, 210, z));
  return y;
}
function surface(scene, p, c, uv, idx, map, shaded = false) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setIndex(idx);
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const opts = { map, vertexColors: true, side: T.DoubleSide, fog: shaded };
  if (shaded) g.computeVertexNormals();
  const mat = shaded ? new T.MeshLambertMaterial(opts) : new T.MeshBasicMaterial(opts);
  add(scene, g, mat, false, shaded);
}
// Atmospheric perspective is applied in linear space so that wooded faces
// retain their relief while colours converge toward the humid horizon.
function hillsideMaterial() {
  const crowns = canvasMap(
    512,
    512,
    (g, w, h) => {
      const im = g.createImageData(w, h),
        seed = rng(6911);
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          const a = i / 18,
            b = j / 14,
            n = noise(a, b),
            wide = noise(i / 68, j / 58);
          const side = noise(a + 0.12, b + 0.18);
          const k = (j * w + i) * 4;
          im.data[k] = 128 + 129 * (n - 0.5) + 486 * (n - side) + 43 * (seed() - 0.5);
          im.data[k + 1] = 255 * wide;
          im.data[k + 2] = 255 * seed();
          im.data[k + 3] = 255;
        }
      g.putImageData(im, 0, 0);
    },
    false,
  );
  crowns.wrapS = crowns.wrapT = T.MirroredRepeatWrapping;
  return new T.ShaderMaterial({
    uniforms: { forest: { value: crowns } },
    side: T.DoubleSide,
    vertexColors: true,
    vertexShader: `varying vec3 at,paint,slope;
    void main(){at=position;paint=color;slope=normal;gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);}`,
    fragmentShader: `varying vec3 at,paint,slope;
    uniform sampler2D forest;
    void main(){
     vec3 view=at-cameraPosition;
     float distanceXZ=length(view.xz);
     vec3 n=normalize(slope);
     if(n.y<0.)n=-n;
     vec3 sun=normalize(vec3(-44.,48.,30.));
     vec2 p=vec2(at.x+.28*at.z,at.z-.31*at.x)+vec2(.33,-.72)*at.y;
     vec3 fine=texture2D(forest,p*.010).rgb;
     vec3 clumps=texture2D(forest,p*.0033).rgb;
     float direct=clamp(dot(sun,n)+.31*(clumps.r-.5),0.,1.);
     float brightness=.51+.74*direct+.63*(clumps.r-.5)+1.14*(fine.r-.5)+.15*(fine.b-.5);
     vec3 foliage=mix(vec3(.018,.046,.033),vec3(.13,.177,.061),smoothstep(.26,.78,paint.g*.53+clumps.g*.47));
     foliage=mix(foliage,vec3(.24,.217,.171),smoothstep(.63,.82,fine.g*.5+clumps.g*.5)*(1.-smoothstep(.62,.94,n.y)));
     foliage*=max(.17,brightness);
     float light=pow(max(0.,dot(normalize(view),sun)),3.);
     float mist=paint.r+.089*exp(-max(0.,at.y)*.023)+.11*light;
     float air=1.-exp(-distanceXZ*.000365-mist);
     vec3 haze=mix(vec3(.152,.289,.46),vec3(.492,.646,.79),smoothstep(.22,.93,air));
     haze+=vec3(.15,.093,.054)*light;
     gl_FragColor=vec4(mix(foliage,haze,air),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
  });
}
export function surroundings(world) {
  const { scene } = world;
  const canopy = canvasMap(512, 512, (g, w, h) => {
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const p = (y * w + x) * 4,
          n = noise(x / 24, y / 27),
          v = 175 + 102 * n + rr(-34, 32);
        im.data[p] = v;
        im.data[p + 1] = v;
        im.data[p + 2] = v;
        im.data[p + 3] = 255;
      }
    g.putImageData(im, 0, 0);
  });
  canopy.wrapS = canopy.wrapT = T.MirroredRepeatWrapping;
  canopy.anisotropy = 1;
  // Tessellated woodland shoulders. The upper surface contains no collision
  // geometry, allowing the walkable roads and retaining walls to own the edges.
  {
    const p = [],
      c = [],
      idx = [],
      uv = [],
      nx = 128,
      nz = 170;
    const lime = new T.Color(0x809348),
      deep = new T.Color(0x274133),
      shade = new T.Color();
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = i * 5 - 231,
          z = j * 5 - 224;
        const y = ground(x, z);
        p.push(x, y, z);
        uv.push(x / 49, z / 49);
        shade.copy(deep).lerp(lime, clamp((noise(x / 23, z / 36) - 0.21) * 1.6 + rr(-0.29, 0.28), 0, 1));
        c.push(shade.r, shade.g, shade.b);
        let n = i * (nz + 1) + j;
        if (i && j) idx.push(n - nz - 2, n - nz - 1, n, n - nz - 2, n, n - 1);
      }
    surface(scene, p, c, uv, idx, canopy, true);
  }
  // Terrain follows the shoreline in several overlapping depth bands. The
  // folded flanks are generated in world space to keep the gullies continuous.
  const hillside = hillsideMaterial();
  function patch(n, m, point) {
    const p = [],
      c = [],
      idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= m; j++) {
        const [x, y, z, air] = point((tau * (i % n)) / n, j / m);
        p.push(x, y, z);
        c.push(air, noise(x * 0.024, z * 0.021), 0);
        const q = i * (m + 1) + j;
        if (i && j) idx.push(q - m - 2, q - 1, q, q - m - 2, q, q - m - 1);
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(c, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    add(scene, geo, hillside);
  }
  const hills = (ox, oz, rx, rz, elev, phase, haze, n = 120, m = 19) => {
    patch(n, m, (a, t) => {
      const dx = Math.sin(a),
        dz = Math.cos(a),
        h = noise(phase + dx * 1.6, dz * 2.12);
      const r = (1 + 0.58 * (h - 0.5)) * (1 - t),
        x = dx * r * rx,
        z = dz * r * rz;
      const seed = noise((x / rx) * 1.9 + phase, (z / rz) * 2.2);
      const crest = noise(x / 32 + 47, z / 33 - 120);
      const height =
        seaLine -
        2 +
        elev *
          (t * (1.17 - 0.17 * t) + (0.53 * (seed - 0.5) + 0.22 * (crest - 0.55)) * smooth(0.02, 0.73, t));
      return [x + ox, height, z + oz, haze * 0.25];
    });
  };
  for (let k = 0; k < 3; k++) {
    patch(724, 18, (a, t) => {
      const dx = Math.sin(a),
        dz = Math.cos(a),
        bay = smooth(0.08, 0.71, dz);
      const n0 = noise(dx * 3.1 + k * 3, dz * 3.1 + 4);
      const ridge = (69 + 54 * k) * (1 + 0.22 * Math.cos((5 + k) * a + 0.58 * k)) * (0.53 + n0 * 0.84);
      const summit =
        ridge * mix(1, 0.4 + smooth(0.16, 0.66, Math.abs(dx - 0.02)) * 0.58, bay * (1 - k * 0.171));
      const rim = 341 + 142 * k + (548 - 57 * k) * bay;
      const r = rim + 211 * t + 133 * (n0 - 0.47) + 73 * (noise(dx * 10 + 4 * k, dz * 10) - 0.49);
      const x = 82 + r * dx,
        z = 118 + r * dz,
        spine = noise(x * 0.0087 + k * 41, z * 0.0087);
      const gully = noise(x * 0.026, z * 0.026 + 19 * k);
      const h =
        seaLine -
        6 +
        smooth(-0.11, 1.08, t) * (summit + 5) +
        Math.sqrt(t) * ((spine - 0.53) * 38 + (gully - 0.47) * 13);
      return [x, h, z, 0.12 + 0.31 * k + 0.025 * bay];
    });
  }
  hills(621, 927, 163, 86, 61, 3, 0.342);
  hills(425, 997, 138, 51, 39, 45, 0.39);
  hills(238, 926, 47, 23, 14, 23, 0.325, 68, 10);
  hills(30, 984, 78, 46, 21, 61, 0.38, 84, 10);
  hills(-218, 892, 188, 91, 65, 72, 0.27);
  hills(-252, 429, 145, 306, 96, 83, 0.17);
  hills(455, 333, 159, 223, 87, 101, 0.15);
  hills(88, -320, 412, 185, 67, 15, 0.19, 196, 36);
  hills(101, 816, 18, 11, 7.7, 27, 0.21, 50, 6);
  // Small shoreline clusters and a handful of sailing boats are kept
  // at a scale where the surrounding hills still dominate the skyline.
  const masonry = new T.MeshBasicMaterial({ color: 0xa5b4be, fog: false }),
    dark = new T.MeshBasicMaterial({ color: 0x45617b, fog: false });
  const white = new T.MeshBasicMaterial({ color: 0xe2e5df, side: T.DoubleSide, fog: false });
  const roofline = (x, y, z, w, h, d, mat) =>
    world.box(x, y, z, w, h, d, mat, { solid: false, cast: false, receive: false });
  for (const [ox, oz, spread, num] of [
    [546, 854, 46, 22],
    [-137, 816, 47, 18],
    [397, 985, 28, 15],
  ]) {
    roofline(ox, seaLine - 0.39, oz, spread * 2.25, 2.1, 54, dark);
    for (let i = 0; i < num; i++) {
      const x = ox + rr(-spread, spread),
        z = oz + rr(-17, 14),
        h = rr(1.4, 7.7),
        w = rr(3, 8.5);
      roofline(x, seaLine + h * 0.5, z, w, h, rr(3, 7), masonry);
      roofline(x, seaLine + h * 0.72, z, w + 0.17, 0.88, 7.23, dark);
    }
  }
  for (const [x, z, w] of [
    [331, 814, 5.3],
    [295, 785, 4.4],
    [78, 764, 5.9],
  ]) {
    roofline(x, seaLine + 0.44, z, w, 1.28, w * 0.27, white);
    roofline(x, seaLine + w * 0.41, z, 0.13, w * 1.03, 0.14, dark);
    const tri = new T.BufferGeometry();
    tri.setAttribute(
      'position',
      new T.Float32BufferAttribute(
        [x, seaLine + w * 1.07, z, x - 0.16, seaLine + 1.3, z, x - w * 0.46, seaLine + 1.3, z],
        3,
      ),
    );
    const sail = new T.Mesh(tri, white);
    sail.userData.cast = sail.userData.receive = false;
    world.add(sail);
  }
  // Broad, low-contrast wind ripples align across the inlet. The reflected
  // colour becomes bluer at grazing angles beyond the island.
  const seaMap = canvasMap(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#a9b6bb';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 7600; j++) {
        g.fillStyle = terrainRand() < 0.62 ? '#d2eeff3a' : '#11275136';
        g.fillRect(rr(0, w), rr(0, h), rr(1, 44), rr(0.4, 3.54));
      }
    },
    false,
  );
  seaMap.wrapS = seaMap.wrapT = T.MirroredRepeatWrapping;
  const water = add(
    scene,
    new T.PlaneGeometry(2880, 2872),
    new T.ShaderMaterial({
      uniforms: { tile: { value: seaMap }, wind: breeze },
      vertexShader: `varying vec3 pos;
    void main(){vec4 p=modelMatrix*vec4(position,1.);pos=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec3 pos;
    uniform sampler2D tile;uniform float wind;
    void main(){
     vec3 ray=pos-cameraPosition;float d=length(ray);
     vec2 uv=pos.xz*vec2(.006,.008);
     float a=texture2D(tile,uv+vec2(.0,wind*.0032)).r;
     float b=texture2D(tile,uv*3.8+vec2(wind*.004,-wind*.006)).r;
     float c=texture2D(tile,uv*.3).r;
     vec3 sea=mix(vec3(.027,.103,.112),vec3(.198,.333,.457),smoothstep(120.,930.,d));
     sea*=1.01+(a+b-1.36)*.42+(c-.67)*.41;
     sea+=vec3(.07,.082,.084)*smoothstep(.63,.73,c)*.41;
     float reflected=mix(.78,.98,smoothstep(.70,.92,normalize(ray).z));
     sea*=reflected;
     sea+=vec3(.09,.093,.095)*smoothstep(.79,.91,a)*smoothstep(.65,.89,b);
     gl_FragColor=vec4(sea,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`,
    }),
  );
  water.rotation.x = -P / 2;
  water.position.set(100, seaLine, 155);
  // Distant residential slabs and light industrial buildings follow the
  // shore, interspersed with isolated clusters on the facing foothills.
  const tower = canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = '#d4d1c9';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < 256; x += 22)
      for (let y = 0; y < 512; y += 16) {
        g.fillStyle = terrainRand() < 0.5 ? '#51728a' : '#90a3ad';
        g.fillRect(x + 1, y + 1, 15, 10);
        if (x % 66 === 0) {
          g.fillStyle = '#bebdb7';
          g.fillRect(x, y, 4, 16);
        }
        g.fillStyle = '#6d7576';
        g.fillRect(x + 1, y, 16, 2);
        if (terrainRand() > 0.58) {
          g.fillStyle = '#cfcbba';
          g.fillRect(x + 5, y + 7, 8, 5);
        }
      }
  });
  const face = new T.MeshBasicMaterial({ map: tower, color: 0xb6c3cf }),
    roof = new T.MeshBasicMaterial({ color: 0x7a8387 });
  for (const [x, z, h0, num, dx, dz] of [
    [-83, 221, 32, 7, -3, 14],
    [-69, 390, 23, 6, -2, -13],
    [330, 433, 19, 8, 15, 1],
    [61, 367, 14, 6, -13, -6],
    [490, 447, 20, 8, -13, 4],
  ]) {
    for (let i = 0; i < num; i++) {
      const X = x + dx * i + rr(-4, 4),
        Z = z + dz * i + rr(-6, 6),
        base = seaLine - 1;
      const h = h0 * rr(0.79, 1.25),
        w = rr(9, 15),
        d = rr(9, 17);
      roofline(X, base + 0.4, Z, w + 18, 2.15, d + 11, dark);
      world.box(X, base + h * 0.5, Z, w, h, d, face, { solid: false, cast: false });
      world.box(X, base + h + 0.6, Z, w * 0.64, 1.28, d * 0.74, roof, { solid: false, cast: false });
    }
  }
  edgeTrees.length = 0;
  for (let i = 0; i < 1750; i++) {
    const x = rr(-186, 361),
      z = rr(-182, 509);
    if ((x > -53 && x < 53 && z > -57 && z < 282) || (x >= 42 && x <= 255 && z >= -132 && z <= 412))
      continue;
    if (z > 340 && Math.abs(x - 208) < 55) continue;
    const y = ground(x, z);
    if (y < seaLine - 4) continue;
    edgeTrees.push({ x, y, z, scale: rr(0.88, 1.94), kind: 'copse' });
  }
}

// Each canopy card carries a branching spray. Small gaps remain between
// the leaf groups so sunlight can dapple paths even at grazing angles.
function foliageMap(type) {
  const size = type === 'twigs' ? 768 : 512;
  const tex = canvasMap(size, size, (g, w, h) => {
    g.scale(w / 512, h / 512);
    function leaf(x, y, a, l, b, v, hue = 86) {
      g.save();
      g.translate(x, y);
      g.rotate(a);
      g.fillStyle = 'hsl(' + hue + ', ' + rn(22, 40) + '%,' + v + '%)';
      g.beginPath();
      g.moveTo(-l * 0.87, 0);
      g.bezierCurveTo(-l * 0.29, -b, l * 0.32, -b, l, 0);
      g.bezierCurveTo(l * 0.48, b, -l * 0.17, b, -l * 0.87, 0);
      g.fill();
      g.fillStyle = '#efd48841';
      g.beginPath();
      g.moveTo(-l * 0.8, 0);
      g.quadraticCurveTo(0, -b * 0.98, l * 0.93, 0);
      g.fill();
      if (l > 12) {
        g.fillStyle = '#dee88a65';
        g.fillRect(-l * 0.75, 0, l * 1.59, 0.81);
      }
      g.restore();
    }
    function twig(x, y, a, l, b) {
      let dx = Math.cos(a),
        dy = Math.sin(a);
      let X = x + l * dx,
        Y = y + l * dy;
      g.strokeStyle = '#625439';
      g.lineWidth = b;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 0.48 * dx * l - 1, y + 0.42 * dy * l + 4, X, Y);
      g.stroke();
      return [X, Y];
    }
    if (type === 'palm') {
      for (let side of [-1, 1])
        for (let i = 0; i < 79; i++) {
          const y = 5 + i * 6.15,
            u = y / 512,
            s = Math.pow(Math.sin(u * P), 0.54) * (1.3 - 0.71 * u);
          const edge = 256 + rn(194, 249) * s * side,
            tip = y + rn(33, 103) * s;
          g.fillStyle = 'hsl(' + rn(74, 95) + ',' + rn(30, 52) + '%,' + rn(22, 45) + '%)';
          g.beginPath();
          g.moveTo(256, y);
          g.quadraticCurveTo(edge, y + 11, edge, tip);
          g.quadraticCurveTo(edge - side * rn(8, 36) * s, y + 20, 256, y + rn(4, 11));
          g.fill();
          g.strokeStyle = '#dbde723f';
          g.lineWidth = 1.3;
          g.beginPath();
          g.moveTo(256, y);
          g.quadraticCurveTo(edge, y + 16, edge, tip);
          g.stroke();
        }
      g.fillStyle = '#a6a450';
      g.beginPath();
      g.moveTo(250, 0);
      g.lineTo(256, 511);
      g.lineTo(263, 0);
      g.fill();
    } else if (type === 'grass') {
      for (let j = 0; j < 72; j++) {
        const x = rn(190, 315),
          y = 510,
          d = rn(-227, 227),
          v = rn(70, 426);
        g.fillStyle = 'hsl(' + rn(72, 103) + ',' + rn(24, 50) + '%,' + rn(22, 53) + '%)';
        g.beginPath();
        g.moveTo(x - 5, y);
        g.quadraticCurveTo(x + d * 0.5, 180 - rn(10, 206), 256 + d, v + Math.abs(d) * 0.36);
        g.quadraticCurveTo(x + d * 0.5, 168, x + 4, y);
        g.fill();
      }
    } else if (type === 'twigs') {
      const clusters = [];
      for (let j = 0; j < 9; j++) {
        let a = -P / 2 + (j / 8 - 0.5) * 2.5;
        const l = rn(0.75, 1);
        let X = 256 + Math.sin(a + P / 2) * 193 * l,
          Y = 416 - 337 * Math.cos(a + P / 2) * l;
        const base = rn(0.1, 0.26),
          u = rn(-38, 38);
        let x = 256 + u,
          y = 494;
        for (let k = 1; k <= 7; k++) {
          const t = k / 7,
            tx = mix(256 + u, X, t) + rn(-15, 15),
            ty = mix(494, Y, t) + rn(-9, 9);
          const theta = Math.atan2(ty - y, tx - x);
          twig(x, y, theta, Math.hypot(ty - y, tx - x), 4.7 - 3.8 * t);
          x = tx;
          y = ty;
          if (t < base) continue;
          for (let side of [-1, 1]) {
            let aa = a + rn(0.44, 1.26) * side;
            let [xx, yy] = twig(x, y, aa, rn(20, 61), 1.65);
            clusters.push([xx, yy, aa, t]);
          }
        }
      }
      for (let j = clusters.length - 1; j > 0; j--) {
        const k = Math.floor(random() * (j + 1));
        [clusters[j], clusters[k]] = [clusters[k], clusters[j]];
      }
      for (let [x, y, a, t] of clusters) {
        const h = rn(73, 100),
          v = rn(26, 46) + 4 * t;
        for (let i = 0; i < rn(23, 35); i++) {
          const theta = rn(0, tau),
            r = Math.sqrt(random()) * rn(22, 46);
          let u = x + Math.cos(theta) * r,
            w = y + Math.sin(theta) * r * 0.83;
          if (u < 11 || u > 499 || w < 10 || w > 495) continue;
          leaf(u, w, theta * 0.6 + a * 0.4, rn(4, 10), rn(3, 7.1), v + rn(-9, 10), h + rn(-8, 7));
        }
      }
    } else {
      const flower = type === 'flowers',
        pine = type === 'conifer';
      for (let i = 0; i < 138; i++) {
        const t = i / 138,
          theta = rn(0, tau),
          r = Math.sqrt(random()) * (1 - t * 0.1);
        const y = pine ? 456 - 368 * t : 278 + Math.cos(theta) * r * 178,
          x = 256 + 213 * Math.sin(theta) * r * (pine ? 1 - t * 0.87 : 1);
        const h = pine ? rn(92, 114) : rn(79, 109),
          v = rn(20, 43) + t * 5;
        for (let j = 0; j < 27; j++) {
          const a = rn(0, tau),
            l = Math.sqrt(random()) * rn(29, 47);
          const xx = x + Math.cos(a) * l,
            yy = y + Math.sin(a) * l;
          if (xx < 15 || xx > 497 || yy < 12 || yy > 499) continue;
          leaf(
            xx,
            yy,
            pine ? -P / 2 + rn(-0.52, 0.52) : a,
            rn(7, 14),
            pine ? rn(2, 5) : rn(5, 9),
            v + rn(-8, 7),
            h + rn(-5, 5),
          );
        }
        if (flower && i > 56 && random() < 0.38) {
          for (let j = 0; j < 13; j++) {
            const x1 = x + rn(-22, 22),
              y1 = y + rn(-17, 17);
            g.fillStyle = 'hsl(' + rn(-14, 18) + ',82%,' + rn(32, 68) + '%)';
            g.beginPath();
            g.arc(x1, y1, rn(3, 6), 0, tau);
            g.fill();
            g.fillStyle = '#ffd79f';
            g.fillRect(x1, y1, 1.8, 1.8);
          }
        }
      }
    }
  });
  tex.anisotropy = 2;
  return tex;
}
// Indexed leaf batches keep the dense tree line to a small number of draws.
export const breeze = { value: 0 };
// Spatial cells share a single material but have independent frustum bounds.
// Each geometry puts silhouette triangles first. Distance changes can then
// shrink a draw range without moving data between the CPU and the GPU.
const cells = [];
export function updateGreenery(eye) {
  for (const { obj, center, cuts, range, spread } of cells) {
    const distance = Math.hypot(eye.x - center.x, eye.z - center.z) - spread;
    obj.visible = distance < range;
    if (obj.visible) {
      // Retain all near leaves and reduce the distant canopy a few cards
      // at a time. A cut is always on a whole branch or leaf cluster.
      const quality = 1 - 0.46 * smooth(26, 83, distance) - 0.54 * smooth(83, 176, distance);
      obj.geometry.setDrawRange(0, cuts[Math.round(quality * (cuts.length - 1))]);
    }
  }
}
function clusters(scene, material, cast, withNormals, range) {
  const groups = new Map(),
    cell = range > 390 ? 118 : 58;
  function sector(p) {
    const i = Math.floor((p.x + 22) / cell),
      j = Math.floor((p.z + 22) / cell),
      k = i * 2048 + j;
    let batch = groups.get(k);
    if (!batch)
      groups.set(
        k,
        (batch = {
          pos: [],
          uv: [],
          normal: [],
          col: [],
          levels: Array.from({ length: 17 }, () => []),
          serial: 0,
        }),
      );
    return batch;
  }
  function draw() {
    for (const { pos, uv, normal, col, levels } of groups.values()) {
      const geo = new T.BufferGeometry();
      for (const [name, array] of [
        ['position', pos],
        ['normal', normal],
        ['uv', uv],
        ['color', col],
      ]) {
        if (array.length)
          geo.setAttribute(name, new T.Float32BufferAttribute(array, name === 'uv' ? 2 : 3));
      }
      const cuts = [];
      let count = 0;
      for (const level of levels) cuts.push((count += level.length));
      geo.setIndex([].concat(...levels));
      if (!withNormals) geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const obj = add(scene, geo, material, cast, cast),
        sphere = geo.boundingSphere;
      cells.push({ obj, center: sphere.center, spread: Math.min(sphere.radius, cell * 0.58), cuts, range });
    }
    groups.clear();
  }
  return { sector, draw };
}
function cards(world, material, cast = true, range = 320) {
  const { sector, draw } = clusters(world.scene, material, cast, true, range);
  // Suppress edge-on views of leaf cards and keep the fine tree silhouette.
  material.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    shader.vertexShader =
      'uniform float breeze;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    float phase=dot(position.xz,vec2(.71,.43))+breeze*1.36;
    float gust=sin(phase)*.027+.012*sin(phase*2.9+breeze*.47);
    transformed.xz+=vec2(gust,gust*.5)*(.22+uv.y*.78)*smoothstep(.05,2.4,position.y);
   `,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
    vec3 surfaceN=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));
    float facing=abs(dot(surfaceN,normalize(vViewPosition)));
    // The back of a leaf catches broad transmitted light. Preserve the
    // silhouettes of the branch tips without black pinpricks in the crown.
    float backlight=pow(max(0.,dot(normalize(-vViewPosition),mat3(viewMatrix)*normalize(vec3(-44.,48.,30.)))),3.);
    diffuseColor.rgb*=mix(vec3(1.,1.02,1.03),vec3(1.57,1.38,1.045),backlight);
    diffuseColor.a*=smoothstep(.093,.37,facing);
    #include <alphatest_fragment>
   `,
    );
  };
  function place(p, w, h, a, b, r, c, s) {
    const batch = sector(p),
      { pos, normal, uv, col, levels } = batch;
    const n = pos.length / 3,
      k = batch.serial++;
    const group = ((k * 5) ^ (k >> 2)) & 7;
    const idx = levels[!cast || k % 6 === 0 ? 0 : k % 2 === 0 ? 1 + group : 9 + group];
    const right = new V(Math.cos(a), 0, -Math.sin(a)),
      up = new V(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b));
    const q = right.clone().cross(up).normalize();
    right.applyAxisAngle(q, r).multiplyScalar(w * 0.5);
    up.applyAxisAngle(q, r).multiplyScalar(h * 0.5);
    const tint = new T.Color(c);
    for (const [x, y] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      let norm = q
        .clone()
        .addScaledVector(UP, 0.32 * y + 0.35)
        .addScaledVector(right, x * 0.33)
        .normalize();
      const flex = x * y * Math.min(w, h) * 0.039;
      pos.push(
        p.x + x * right.x + y * up.x + q.x * flex,
        p.y + x * right.y + y * up.y + q.y * flex,
        p.z + x * right.z + y * up.z + q.z * flex,
      );
      normal.push(norm.x, norm.y, norm.z);
      uv.push((x + 1) * 0.5, (y + 1) * 0.5);
      const m = s * (y < 0 ? 0.76 : 1.15);
      col.push(tint.r * m, tint.g * m, tint.b * m);
    }
    idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
  }
  place.draw = draw;
  return place;
}
function trunks(scene, material) {
  const { sector, draw } = clusters(scene, material, true, false, 280);
  function limb(path, radii, sides) {
    const { pos, uv, col, levels } = sector(path[0]);
    const level = clamp(Math.floor((0.11 - radii[0]) * 174), 0, 16);
    const idx = levels[level];
    let h = rn(0, 0.29),
      r = rn(0, tau),
      n = pos.length / 3;
    for (let j = 0; j < path.length; j++) {
      const p = path[j],
        dir = path[Math.min(path.length - 1, j + 1)]
          .clone()
          .sub(path[Math.max(0, j - 1)])
          .normalize();
      const q = new T.Quaternion().setFromUnitVectors(UP, dir);
      if (j) h += p.distanceTo(path[j - 1]) * 0.45;
      for (let k = 0; k <= sides; k++) {
        const a = (k / sides) * tau + r,
          t = radii[j] * (1 + 0.066 * Math.cos(4 * a) + 0.06 * Math.sin(7 * a));
        const off = new V(t * Math.cos(a), 0, t * Math.sin(a)).applyQuaternion(q);
        pos.push(p.x + off.x, p.y + off.y, p.z + off.z);
        uv.push(k / sides, h);
        const l = 0.9 + Math.cos(a * 3) * 0.07 + rn(-0.16, 0.13);
        col.push(l, l, l * 0.95);
        if (j && k) {
          const c = n + j * (sides + 1) + k;
          idx.push(c - sides - 2, c - 1, c, c - sides - 2, c, c - sides - 1);
        }
      }
    }
  }
  limb.draw = draw;
  return limb;
}
export function greenery(world, trees) {
  cells.length = 0;
  const bark = canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = '#63584a';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 24500; i++) {
      const x = random() * w,
        y = random() * h;
      g.fillStyle = random() < 0.5 ? '#b6af932e' : '#201d1839';
      g.fillRect(x + Math.sin(y * 0.1) * 0.5, y, rn(0.5, 3.7), rn(1, 18));
    }
    for (let i = 0; i < 186; i++) {
      g.fillStyle = '#bec2a326';
      g.beginPath();
      g.ellipse(random() * w, random() * h, rn(2, 9), rn(5, 25), rn(-0.36, 0.36), 0, tau);
      g.fill();
    }
  });
  bark.wrapS = bark.wrapT = T.RepeatWrapping;
  const branch = trunks(
    world.scene,
    new T.MeshStandardMaterial({
      map: bark,
      side: T.DoubleSide,
      vertexColors: true,
      bumpMap: bark,
      bumpScale: 0.046,
      roughness: 0.94,
    }),
  );
  const rough = canvasMap(
    128,
    128,
    (g, w, h) => {
      const im = g.createImageData(w, h);
      for (let i = 0; i < im.data.length; i += 4) {
        im.data[i] = im.data[i + 1] = im.data[i + 2] = rn(190, 250);
        im.data[i + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    },
    false,
  );
  const leafMat = (map, detail = false) =>
    detail
      ? new T.MeshStandardMaterial({
          map,
          bumpMap: map,
          bumpScale: 0.006,
          roughnessMap: rough,
          alphaTest: 0.32,
          side: T.DoubleSide,
          vertexColors: true,
          emissiveMap: map,
          emissive: 0x5c5c52,
          roughness: 0.98,
        })
      : new T.MeshLambertMaterial({
          map,
          alphaTest: 0.32,
          side: T.DoubleSide,
          vertexColors: true,
          emissiveMap: map,
          emissive: 0x62605c,
        });
  const leaf = foliageMap('twigs'),
    spray = cards(world, leafMat(leaf)),
    shrubs = cards(world, leafMat(foliageMap('shrub'), true), true, 135);
  const flowers = cards(world, leafMat(foliageMap('flowers')), true, 135),
    grasses = cards(world, leafMat(foliageMap('grass')), true, 66),
    pines = cards(world, leafMat(foliageMap('conifer'))),
    distant = cards(world, leafMat(leaf), false, 450);
  const palmMat = leafMat(foliageMap('palm'), true);
  palmMat.vertexColors = false;
  const palmBark = canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = '#7f7262';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 14) {
      g.fillStyle = 'hsl(32,12%,' + rn(32, 57) + '%)';
      g.fillRect(0, y, w, 12);
      g.fillStyle = '#2e231a69';
      g.fillRect(0, y, w, 2);
    }
    for (let i = 0; i < 11000; i++) {
      g.fillStyle = random() < 0.5 ? '#d7d68326' : '#2e231a26';
      g.fillRect(random() * w, random() * h, 2, rn(2, 16));
    }
  });
  palmBark.wrapS = palmBark.wrapT = T.RepeatWrapping;
  const palmTrunk = trunks(
    world.scene,
    new T.MeshStandardMaterial({
      map: palmBark,
      vertexColors: true,
      side: T.DoubleSide,
      bumpMap: palmBark,
      bumpScale: 0.045,
    }),
  );
  function palm(p, s) {
    const top = p.clone().add(new V(rn(-0.5, 0.5), rn(6.3, 8.8), rn(-0.42, 0.42)).multiplyScalar(s));
    const joint = p.clone().lerp(top, 0.84);
    palmTrunk([p, p.clone().lerp(top, 0.28), joint, top], [0.233 * s, 0.152 * s, 0.126 * s, 0.24 * s], 10);
    for (let i = 0; i < 19; i++) {
      const a = 2.4 * i + rn(-0.22, 0.22),
        f = i / 19,
        len = rn(2.62, 3.7) * s * (1 - 0.67 * f ** 4),
        wid = rn(0.48, 0.8) * s;
      const g = new T.PlaneGeometry(1, 1, 2, 8);
      const vx = Math.cos(a),
        vz = Math.sin(a),
        curve = rn(3.56, 4.46) - 1.29 * f;
      for (let j = 0; j < 9; j++)
        for (let k = 0; k < 3; k++) {
          let t = j / 8,
            x = (k - 1) * wid,
            rad = len * t;
          const y = s * (t * (1.8 + f * 4.15) - t * t * curve) - 0.4 * Math.abs(x);
          g.attributes.position.setXYZ(j * 3 + k, vx * rad - vz * x, y, vz * rad + vx * x);
        }
      g.computeVertexNormals();
      let m = new T.Mesh(g, palmMat);
      m.position.copy(top);
      world.add(m);
    }
  }
  function broadleaf(base, s, mall) {
    const a0 = rn(0, tau),
      scale = mall ? 0.99 : 1.05;
    const point = (x, y, z) => new V(x * s, y * s, z * s).add(base),
      polar = (a, r, y) => point(Math.cos(a) * r, y, Math.sin(a) * r);
    const lean = rn(0.08, 0.46),
      height = rn(1.28, 1.85),
      fork = polar(a0, lean, height),
      trunk = rn(0.145, 0.195) * s;
    const near = mall || Math.abs(base.x) < 20;
    const knot = polar(a0 + rn(-0.54, 0.54), lean * 0.52, height * 0.58);
    const upper = rn(5.03, 6.51);
    branch(
      [base, polar(a0 - 0.6, 0.045, 0.26), knot, fork],
      [1.41 * trunk, 1.07 * trunk, trunk, 0.89 * trunk],
      9,
    );
    if (near)
      for (let j = 0; j < 5; j++) {
        const ang = a0 + j * 2.4;
        branch(
          [polar(ang, 0.59, -0.018), polar(ang + 0.16, 0.25, 0.086), polar(a0 - 0.6, 0.045, 0.26)],
          [0.024, 0.074, 0.096],
          4,
        );
      }
    const tint = [0xfff3e4, 0xe0ecbb, 0xdbe6c2, 0xe6efc8, 0xc9e2c4][Math.floor(random() * 5)];
    const count = near ? 3 : 2;
    for (let group = 0; group < count; group++) {
      const main = a0 + group * 2.399 + rn(-0.37, 0.37);
      const first = group === 0 ? fork.clone().lerp(knot, rn(0.14, 0.62)) : fork;
      const jointH = height + rn(0.69, 1.56) + (group === 2 ? 0.38 : 0);
      const dx = group === 2 ? rn(0.17, 0.43) : rn(0.46, 0.9);
      const p1 = polar(main + rn(-0.2, 0.18), dx * 0.68, mix(first.y - base.y, jointH, 0.5));
      const hub = polar(main + rn(-0.12, 0.14), dx, jointH);
      const radius = rn(0.48, 0.78) * trunk;
      branch(
        [
          first,
          first
            .clone()
            .lerp(p1, 0.56)
            .add(new V(rn(-0.11, 0.1), 0, rn(-0.14, 0.11))),
          p1,
          hub,
        ],
        [radius * 1.27, radius * 1.19, radius, 0.79 * radius],
        7,
      );
      for (let j = 0; j < (group === 2 ? 2 : 3); j++) {
        const a = main + (j - 1) * 0.87 + rn(-0.31, 0.31),
          f = clamp(j * 0.26 + rn(0.03, 0.26) + (group === 2 ? 0.27 : 0), 0, 1);
        const r = rn(1.54, 2.53) * scale * (1 - 0.65 * f * f),
          y = upper - 1.27 + f * 1.2 + rn(-0.43, 0.47);
        const end = polar(a, r, y);
        const start = j === 0 ? hub.clone().lerp(p1, 0.68) : hub;
        const b1 = start
          .clone()
          .lerp(end, 0.32)
          .add(new V(rn(-0.28, 0.25), rn(-0.16, 0.31), rn(-0.22, 0.22)));
        const b2 = start
          .clone()
          .lerp(end, 0.74)
          .add(new V(rn(-0.22, 0.24), rn(-0.23, 0.22), rn(-0.19, 0.21)));
        const rad = rn(0.045, 0.078) * s;
        branch([start, b1, b2, end], [rad * 1.18, rad * 0.93, rad * 0.55, 0.016 * s], 5);
        if (near) {
          const off = polar(a + 0.5, r * 1.2, y - 0.56),
            other = b1
              .clone()
              .lerp(off, 0.48)
              .add(new V(rn(-0.23, 0.21), rn(0.1, 0.26), rn(-0.3, 0.23)));
          branch([b1, other, off], [rad * 0.63, rad * 0.34, 0.007 * s], 4);
          const q = other.clone().lerp(end, 0.54);
          branch([other, q, end], [0.018, 0.011, 0.003], 3);
          for (let j3 = 0; j3 < 4; j3++) {
            spray(
              off,
              rn(0.75, 1.17) * s,
              rn(0.81, 1.37) * s,
              rn(0, tau),
              rn(-1.3, 1.3),
              rn(-1.17, 1.17),
              tint,
              rn(0.72, 1.22),
            );
          }
        }
        for (let j2 = 0; j2 < 3; j2++) {
          const ang = a + (j2 - 1) * 1.24 + rn(-0.38, 0.38);
          const endpoint = end
            .clone()
            .add(
              new V(
                Math.cos(ang) * rn(0.32, 0.81),
                rn(-0.68, 0.75),
                Math.sin(ang) * rn(0.39, 0.88),
              ).multiplyScalar(s),
            );
          const root = j2 === 0 ? b2 : end;
          const mid = root
            .clone()
            .lerp(endpoint, 0.53)
            .add(new V(rn(-0.12, 0.12), rn(-0.14, 0.14), rn(-0.13, 0.13)));
          branch([root, mid, endpoint], [0.045 * s, 0.03 * s, 0.011 * s], 4);
          const size = rn(0.92, 1.31) * s;
          const bright = clamp(0.77 + f * 0.36 + rn(-0.14, 0.21), 0.5, 1.31);
          const count = mall ? 7 : 6;
          for (let k = 0; k < count; k++) {
            let phi = k * 2.4 + ang,
              dx = Math.cos(phi),
              dz = Math.sin(phi),
              u = rn(0.1, 0.67);
            const pos = endpoint.clone().add(new V(dx * u, rn(-0.31, 0.58), dz * u).multiplyScalar(size));
            spray(
              pos,
              size * rn(1.45, 2.1),
              size * rn(1.2, 2.05),
              -phi + P / 2 + rn(-0.51, 0.51),
              rn(-1.3, 1.3),
              rn(-1.17, 1.17),
              tint,
              bright * rn(0.77, 1.18),
            );
          }
        }
      }
    }
  }
  function bed(p, s, conifer) {
    const tint = conifer ? 0x889886 : random() < 0.47 ? 0xc0dc9e : 0xffedbb;
    const draw = conifer ? pines : Math.abs(p.x) > 11 && random() < 0.18 ? flowers : shrubs;
    const w = s * (conifer ? 0.86 : 1.18),
      h = s * (conifer ? 1.84 : 0.89);
    for (let i = 0; i < 8; i++) {
      const a = 2.4 * i,
        dx = Math.cos(a),
        dz = Math.sin(a);
      const q = p.clone().add(new V(dx * w * 0.18, h * (conifer ? 0.46 : rn(0.35, 0.52)), dz * w * 0.18));
      draw(
        q,
        w * rn(0.85, 1.29),
        h * rn(0.89, 1.29),
        -a + P / 2,
        conifer ? rn(-0.12, 0.12) : rn(-0.44, 0.44),
        conifer ? rn(-0.12, 0.12) : rn(-0.21, 0.21),
        tint,
        rn(0.69, 1.17),
      );
    }
    if (!conifer)
      for (let i = 0; i < 7; i++) {
        const a = 2.4 * i,
          dx = Math.cos(a),
          dz = Math.sin(a),
          q = p.clone().add(new V(dx * 0.52 * s, 0.2 * s, dz * 0.52 * s));
        grasses(
          q,
          0.67 * s,
          0.51 * s,
          -a + P / 2,
          rn(-0.22, 0.31),
          rn(-0.14, 0.14),
          0xe6e69f,
          rn(0.82, 1.14),
        );
      }
  }
  const turfSeed = rng(71218),
    tr = (a, b) => a + (b - a) * turfSeed();
  const debris = rng(651),
    fragments = [],
    shade = [];
  function scatter(p) {
    for (let i = 0; i < 42; i++) {
      const phi = debris() * tau,
        s = 0.024 + 0.036 * debris();
      const x = p.x + (debris() - 0.5) * 2.83,
        z = p.z + (debris() - 0.5) * 4.86,
        y = p.y + 0.012 + debris() * 0.004;
      const dx = s * Math.cos(phi),
        dz = s * Math.sin(phi);
      fragments.push(
        x - dx,
        y,
        z - dz,
        x + dx,
        y,
        z + dz,
        x - 0.36 * dz,
        y + 0.006,
        z + 0.36 * dx,
        x - dx,
        y,
        z - dz,
        x + 0.36 * dz,
        y + 0.006,
        z - 0.36 * dx,
        x + dx,
        y,
        z + dz,
      );
      const c = new T.Color(0x79592e).lerp(new T.Color(0xefbe6d), debris());
      for (let v = 0; v < 6; v++) shade.push(c.r, c.g, c.b);
    }
  }
  function strip(p, s) {
    for (let i = 0; i < 36; i++) {
      const x = ((i % 12) - 5.5) * 0.245 + tr(-0.052, 0.052),
        z = (Math.floor(i / 12) - 1) * 0.28 + tr(-0.12, 0.12);
      const h = tr(0.094, 0.225) * (0.77 + 0.2 * Math.sin(p.z * 1.75 + x) + 0.12 * Math.sin(x * 5.2));
      const q = p.clone().add(new V(x, h * 0.38, z).multiplyScalar(s));
      for (let j = 0; j < 2; j++) {
        grasses(
          q,
          tr(0.27, 0.41) * s,
          h * s,
          tr(0, 1.6) + (j * P) / 2,
          tr(-0.18, 0.18),
          tr(-0.21, 0.21),
          0xfad7a9,
          tr(0.81, 1.41),
        );
      }
    }
  }
  for (const { x, y, z, scale: s, kind } of [...trees, ...edgeTrees]) {
    const p = new V(x, y, z);
    if (kind === 'copse') {
      const tint = terrainRand() > 0.5 ? 0x99bfaa : 0xc1c69c;
      const base = rr(0, tau),
        brightness = rr(0.56, 1.12);
      for (let j = 0; j < 11; j++) {
        const a = base + j * 2.39996,
          dx = Math.sin(a),
          dz = Math.cos(a);
        const q = p.clone().add(new V(dx * 1.35, rr(0.65, 5.2), dz * 1.35).multiplyScalar(s));
        distant(
          q,
          s * rr(3.1, 5.7),
          s * rr(3.9, 6.2),
          a,
          rr(-0.67, 0.62),
          rr(-0.69, 0.67),
          tint,
          brightness * rr(0.65, 1.28),
        );
      }
      continue;
    }
    if (kind === 'strip') {
      strip(p, s);
      continue;
    }
    if (kind === 'grass' || kind === 'lily') {
      const lily = kind === 'lily';
      for (let i = 0; i < 4; i++) {
        const a = i * 2.4;
        (lily ? flowers : grasses)(
          p.clone().add(new V(0, 0.16 * s, 0)),
          0.48 * s,
          0.39 * s,
          a,
          tr(-0.32, 0.33),
          tr(-0.18, 0.2),
          0xeff9bd,
          tr(0.73, 1.14),
        );
      }
      continue;
    }
    if (kind === 'bush' || kind === 'conifer') {
      bed(p, s, kind === 'conifer');
      continue;
    }
    world.solid(x, y + 2 * s, z, 0.4 * s, 4 * s, 0.4 * s);
    if (kind === 'palm') palm(p, s);
    else broadleaf(p, s, kind === 'mall');
    if (kind === 'mall') scatter(p);
    if (kind === 'mall')
      for (let i = 0; i < 91; i++) {
        const theta = tr(0, tau),
          r = Math.sqrt(turfSeed()) * 1.3,
          u = tr(0.03, 0.086);
        const q = p.clone().add(new V(Math.cos(theta) * r, 0.01 + u * 0.26, Math.sin(theta) * r));
        grasses(
          q,
          tr(0.082, 0.19),
          u * 1.41,
          tr(0, tau),
          tr(-0.38, 0.41),
          tr(-0.46, 0.38),
          0xfdecb0,
          tr(1.05, 1.58),
        );
      }
  }
  if (fragments.length) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(fragments, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(shade, 3));
    geo.computeVertexNormals();
    add(
      world.scene,
      geo,
      new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
      false,
      true,
    );
  }
  for (const group of [branch, palmTrunk, spray, shrubs, flowers, grasses, pines, distant]) group.draw();
}
