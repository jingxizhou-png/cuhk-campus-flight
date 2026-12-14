import * as T from 'three';
import { rng } from './world.js';

// Precompute how much diffuse skylight reaches each part of the campus.
// Multiple propagation directions give a soft transition under cantilevers
// and behind columns, including places outside the current camera view.
export function bounceLight(world) {
  const n = 160,
    ny = 52,
    n2 = n * n,
    s = n / 100;
  const occupied = new Uint8Array(n2 * ny),
    energy = new Uint8Array(occupied.length);
  const quant = (v) => Math.max(0, Math.min(n - 1, Math.floor((v + 50) * s)));
  function fill(x, y, z, X, Y, Z) {
    const l = quant(x),
      r = quant(X),
      f = quant(z),
      b = quant(Z);
    for (let j = Math.max(0, Math.floor(y * s)); j <= Math.min(ny - 1, Math.floor(Y * s)); j++)
      for (let k = f; k <= b; k++) {
        const o = j * n2 + k * n;
        occupied.fill(1, o + l, o + r + 1);
      }
  }
  for (const b of world.blocks) {
    if (b.Y <= 0 || b.Y - b.y < 0.12 || b.X - b.x < 0.18 || b.Z - b.z < 0.18) continue;
    fill(b.x, b.y, b.z, b.X, b.Y, b.Z);
  }
  const sample = (c, i) => (occupied[c + i] ? 0 : energy[c + i]);
  energy.fill(255);
  for (let j = ny - 2; j >= 0; j--)
    for (let k = 2; k < n - 2; k++)
      for (let i = 2; i < n - 2; i++) {
        const p = j * n2 + k * n + i,
          q = p + n2;
        const ax = sample(q, 1) + sample(q, -1) + sample(q, n) + sample(q, -n);
        const diag = sample(q, n + 1) + sample(q, n - 1) + sample(q, -n + 1) + sample(q, -n - 1);
        const wide = sample(q, 2) + sample(q, -2) + sample(q, 2 * n) + sample(q, -2 * n);
        energy[p] = Math.round(
          (sample(q, 0) * 0.23 + ax * 0.099 + diag * 0.056 + wide * 0.0375) * 0.965 + 8.925,
        );
      }
  const light = new T.Data3DTexture(energy, n, n, ny);
  light.format = T.RedFormat;
  light.type = T.UnsignedByteType;
  light.minFilter = light.magFilter = T.LinearFilter;
  light.needsUpdate = true;
  const used = new Set();
  world.scene.traverse((o) => {
    const m = o.material;
    if (!m?.isMeshStandardMaterial || m.alphaTest > 0 || used.has(m)) return;
    used.add(m);
    m.customProgramCacheKey = () => 'campusBakedLight';
    m.onBeforeCompile = (shader) => {
      shader.uniforms.skyVolume = { value: light };
      shader.vertexShader =
        'varying vec3 posCampus;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\n posCampus = ( modelMatrix * vec4( transformed, 1. ) ).xyz;',
        );
      shader.fragmentShader =
        'varying vec3 posCampus;\nuniform highp sampler3D skyVolume;\n' +
        shader.fragmentShader.replace(
          '#include <aomap_fragment>',
          `
   #include <aomap_fragment>
   vec3 outward=inverseTransformDirection(normal,viewMatrix);
   vec3 nearby=posCampus+outward*.66+vec3(0.,.12,0.);
   vec3 texCoord=(nearby.xzy+vec3(50.,50.,0.))/vec3(100.,100.,32.5);
   float ambientSky=texture(skyVolume,texCoord).r;
   float visibility=mix(.24,1.,smoothstep(.035,.99,ambientSky));
   reflectedLight.indirectDiffuse*=mix(vec3(.77,.81,.90),vec3(1.),visibility)*visibility;
   reflectedLight.indirectSpecular*=visibility;`,
        );
    };
  });
}

// Sparse, curled leaf litter collects at the two edges of the stone walk.
export function fallenLeaves(world) {
  const rand = rng(9543),
    p = [],
    color = [];
  const shades = [0x956333, 0xa88442, 0x9a742c, 0x817445, 0xad8e4c, 0x706232].map((v) => new T.Color(v));
  function point(x, z, a, b, u, v, h, c, k) {
    p.push(x + a * u - b * v, 0.016 + h, z + b * u + a * v);
    color.push(c.r * k, c.g * k, c.b * k);
  }
  for (let i = 0; i < 560; i++) {
    const x = (rand() < 0.5 ? -1 : 1) * (7.65 - rand() ** 3 * 5.8),
      z = -6.7 + rand() * 38;
    const angle = rand() * 2 * Math.PI,
      a = Math.sin(angle),
      b = Math.cos(angle);
    const size = 0.029 + rand() * 0.043,
      w = size * (0.27 + rand() * 0.16);
    const c = shades[Math.floor(rand() * shades.length)];
    for (const sign of [-1, 1]) {
      point(x, z, a, b, -size, 0, 0.002, c, 0.81);
      point(x, z, a, b, size * 0.06, sign * w, 0.004 + rand() * 0.012, c, sign === 1 ? 1.15 : 0.57);
      point(x, z, a, b, size, 0, 0.005, c, 0.85);
    }
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
  g.computeVertexNormals();
  const o = new T.Mesh(g, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }));
  o.receiveShadow = true;
  world.scene.add(o);
}
