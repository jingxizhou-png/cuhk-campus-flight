import { paper9, stoneMaps, detail9 } from './skin9.js';
import * as T from 'three';
import { streaming } from './hd-files.js';
// Lands Department, HKSAR. Plan section cut at y=113 through 22 folded bays.
// Splayed window arrangement, material and curtain wall from the CUHK photo
// https://www.cpr.cuhk.edu.hk/wp-content/uploads/resource/videoandphoto/photo-03.jpg
const folds = [
  [23.657, -17.771],
  [24.313, -17.352],
  [24.313, -16.563],
  [23.626, -16.313],
  [23.626, -16.063],
  [24.313, -15.625],
  [24.313, -14.837],
  [23.626, -14.688],
  [23.625, -14.29],
  [24.313, -13.884],
  [24.313, -13.134],
  [23.625, -12.813],
  [23.625, -12.638],
  [24.313, -12.196],
  [24.312, -11.391],
  [23.625, -11.118],
  [23.624, -10.79],
  [24.312, -10.485],
  [24.304, -9.649],
  [23.624, -9.309],
  [23.624, -9.0],
  [24.304, -8.747],
  [24.304, -7.997],
  [23.616, -7.673],
  [23.616, -7.313],
  [24.303, -7.047],
  [24.303, -6.297],
  [23.616, -5.97],
  [23.616, -5.735],
  [24.295, -5.297],
  [24.295, -4.559],
  [23.616, -4.262],
  [23.608, -4.001],
  [24.295, -3.641],
  [24.295, -2.907],
  [23.608, -2.582],
  [23.607, -2.36],
  [24.295, -1.93],
  [24.295, -1.172],
  [23.607, -0.969],
  [23.607, -0.626],
  [24.295, -0.282],
  [24.294, 0.468],
  [23.607, 0.773],
  [23.607, 1.078],
  [24.294, 1.539],
  [24.294, 2.285],
  [23.607, 2.562],
  [23.607, 2.875],
  [24.294, 3.187],
  [24.294, 3.976],
  [23.606, 4.195],
  [23.606, 4.515],
  [24.294, 4.89],
  [24.293, 5.679],
  [23.606, 5.929],
  [23.606, 6.277],
  [24.293, 6.624],
  [24.293, 7.375],
  [23.606, 7.675],
  [23.606, 8.117],
  [24.285, 8.344],
  [24.285, 9.117],
  [23.597, 9.398],
  [23.597, 9.648],
  [24.285, 9.996],
  [24.285, 10.812],
  [23.597, 11.062],
  [23.597, 11.656],
  [24.285, 11.804],
  [24.276, 12.55],
  [23.597, 12.859],
  [23.597, 13.105],
  [24.276, 13.351],
  [24.276, 14.211],
  [23.589, 14.511],
  [23.589, 14.929],
  [24.276, 15.164],
  [24.276, 15.961],
  [23.588, 16.254],
  [23.588, 16.5],
  [24.276, 16.797],
  [24.276, 17.621],
  [23.588, 17.937],
  [23.588, 18.25],
  [24.275, 18.593],
  [24.275, 19.316],
  [23.588, 19.84],
];

export function addLibraryFront(scene) {
  const xyz = [],
    rgb = [],
    uv = [];
  let seed = 456;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const data = new Uint8Array(256 * 256 * 4);
  for (let i = 0; i < data.length; i += 4) {
    const k = 236 + random() * 18;
    data[i] = data[i + 1] = data[i + 2] = k;
    data[i + 3] = 255;
  }
  const map = new T.DataTexture(data, 256, 256);
  map.generateMipmaps = true;
  map.minFilter = T.LinearMipMapLinearFilter;
  map.magFilter = T.LinearFilter;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.needsUpdate = true;
  map.anisotropy = 4;
  function face(a, b, c, d, col, factors = [1, 1, 1, 1]) {
    const k = new T.Color(col);
    for (const i of [0, 1, 2, 2, 3, 0]) {
      const p = [a, b, c, d][i];
      xyz.push(...p);
      rgb.push(k.r * factors[i], k.g * factors[i], k.b * factors[i]);
      uv.push((p[0] * 0.67 + p[2]) * 0.34, p[1] * 0.38);
    }
  }
  function flat(x, l, r, lo, hi, c, k) {
    face([x, lo, l], [x, lo, r], [x, hi, r], [x, hi, l], c, k);
  }
  for (let j = 0; j < folds.length - 1; j++) {
    const [x, z] = folds[j],
      [X, Z] = folds[j + 1],
      type = j % 4;
    // Recesses are parallel to the actual local splay, so even grazing
    // flight paths reveal a different part of each glazed opening.
    const p = (u, y, d) => [x + (X - x) * u + d, y, z + (Z - z) * u];
    const panel = (l, r, b, t, d, c, k) => face(p(l, b, d), p(r, b, d), p(r, t, d), p(l, t, d), c, k);
    const b = 110.217,
      t = 119.255;
    const full = type === 1;
    const v = 0.93 + random() * 0.105;
    const L = [0.65, 1, 0.91, 0.62][type],
      R = [0.91, 1, 0.65, 0.62][type];
    panel(0, 1, b, t, 0.107, [0xadb9ca, 0xcad4df, 0xadbaca, 0xa6b3c4][type], [
      L * v,
      R * v,
      R * v * 1.07,
      L * v * 1.07,
    ]);
    for (const y of [t, b]) {
      face(p(0, y, -0.02), p(1, y, -0.02), p(1, y, 0.107), p(0, y, 0.107), y === t ? 0xece6dc : 0x868583);
    }
    if (full || type === 3) continue;
    const l = 0.12,
      r = 0.88;
    for (const [lo, hi] of [
      [111.82, 113.92],
      [114.52, 117.36],
    ]) {
      panel(l, r, lo, hi, 0.118, 0x202631);
      const glint = 0.72 + random() * 0.58;
      const color = type === 0 ? 0x364552 : 0x30404b;
      panel(l + 0.05, r - 0.05, lo + 0.066, hi - 0.07, 0.124, color, [
        0.56 * glint,
        0.7 * glint,
        1.42 * glint,
        1.08 * glint,
      ]);
      for (const y of [lo + 0.36, hi - 0.49]) {
        panel(l, r, y - 0.021, y + 0.021, 0.13, 0x1c242a);
        panel(l, r, y + 0.021, y + 0.033, 0.13, 0x65717b);
      }
      for (const u of [l, r])
        face(p(u, lo, 0.119), p(u, lo, 0.18), p(u, hi, 0.18), p(u, hi, 0.119), 0x525962);
      face(p(l, lo, 0.119), p(l, lo, 0.18), p(r, lo, 0.18), p(r, lo, 0.119), 0xb9c2cd);
      panel(l, r, lo - 0.041, lo, 0.18, 0x808994);
    }
  }
  // South side. The unequal widths are from a 113 m section in the
  // survey, each row giving two corners on a crest and two in a trough.
  const south = [
    [-15.851, -15.07, -14.866, -14.616],
    [-14.374, -13.601, -13.405, -13.085],
    [-12.866, -12.116, -11.913, -11.522],
    [-11.335, -10.648, -10.483, -10.046],
    [-9.851, -9.171, -9.022, -8.601],
    [-8.413, -7.694, -7.515, -7.069],
    [-6.843, -6.241, -6.077, -5.6],
    [-5.413, -4.819, -4.663, -4.148],
    [-3.952, -3.272, -3.171, -2.647],
    [-2.499, -1.757, -1.647, -1.194],
    [-1.038, -0.28, -0.178, 0.4],
    [0.548, 1.212, 1.306, 1.931],
    [2.025, 2.603, 2.72, 3.267],
    [3.415, 4.071, 4.181, 4.657],
    [4.837, 5.603, 5.728, 6.29],
    [6.415, 7.142, 7.274, 7.869],
    [7.978, 8.603, 8.759, 9.282],
    [9.415, 9.939, 10.087, 10.65],
    [10.822, 11.415, 11.556, 12.134],
    [12.22, 12.853, 13.017, 13.587],
    [13.798, 14.353, 14.533, 15.056],
    [15.197, 16.048, 16.181, 16.712],
    [16.869, 17.541, 17.744, 18.181],
    [18.384, 19.072, 19.283, 19.697],
    [19.9, 20.541, 20.704, 21.103],
    [21.306, 21.759],
  ];
  const shoulder = (x, h = 0) => 20.784 + 0.00118 * x + h;
  const contour = [[-16.186, 20.921]];
  for (const [l, r, a, b] of south) {
    contour.push([l, shoulder(l, 0.625)], [r, shoulder(r, 0.625)]);
    if (a !== undefined) contour.push([a, shoulder(a)], [b, shoulder(b)]);
  }
  contour.push([22.16, 21.039], [23.684, 21.025], [23.695, 19.82]);
  const bottom = 110.218,
    top = 119.259;
  const tint = (k) => [k, k, k, k];
  for (let i = 0; i + 1 < contour.length; i++) {
    const [x, z] = contour[i],
      [X, Z] = contour[i + 1];
    const p = (u, y, d) => [x + (X - x) * u, y, z + (Z - z) * u + d];
    const panel = (l, r, y, h, d, c, k) => face(p(l, y, d), p(r, y, d), p(r, h, d), p(l, h, d), c, k);
    const turn = i % 4;
    const gain = (0.95 + 0.09 * random()) * [0.83, 1.05, 0.67, 0.64][turn];
    panel(0, 1, bottom, top, 0.086, 0xe7e5da, [gain * 0.89, gain * 0.91, gain, gain]);
    for (const [h, col] of [
      [top, 0xe8e4d8],
      [bottom, 0x8c8a83],
    ]) {
      face(p(0, h, -0.19), p(1, h, -0.19), p(1, h, 0.087), p(0, h, 0.087), col);
    }
    if (turn === 1) {
      // Return the ribs beneath the projecting top-floor slab.
      const m = (x + X) * 0.5;
      const strip = (u, y, v) => [m + u, y, v];
      for (const a of [-0.21, 0.21]) {
        face(
          strip(a, 108.23, 19.39),
          strip(a, 109.28, 21.02),
          strip(a, 110.24, 21.02),
          strip(a, 110.24, 19.39),
          0xa6a6a2,
        );
      }
      face(
        strip(-0.21, 108.23, 19.39),
        strip(0.21, 108.23, 19.39),
        strip(0.21, 109.28, 21.02),
        strip(-0.21, 109.28, 21.02),
        0x767b7d,
      );
      face(
        strip(-0.21, 109.28, 21.02),
        strip(0.21, 109.28, 21.02),
        strip(0.21, 110.25, 21.02),
        strip(-0.21, 110.25, 21.02),
        0xbfc1be,
      );
    }
    if (i >= 104 || (turn !== 0 && turn !== 2)) continue;
    for (const [lo, hi] of [
      [111.82, 113.92],
      [114.52, 117.36],
    ]) {
      const l = 0.115,
        r = 0.886,
        k = 0.87 + 0.32 * random();
      panel(l, r, lo, hi, 0.093, 0x202932);
      panel(l + 0.053, r - 0.056, lo + 0.038, hi - 0.034, 0.102, turn === 0 ? 0x465261 : 0x324451, [
        0.65 * k,
        0.54 * k,
        1.16 * k,
        1.25 * k,
      ]);
      for (const y of [lo + 0.34, hi - 0.48]) {
        panel(l, r, y - 0.022, y + 0.023, 0.122, 0x212930);
        panel(l, r, y + 0.022, y + 0.038, 0.122, 0x79828b);
      }
      for (const u of [l, r])
        face(p(u, lo, 0.089), p(u, lo, 0.169), p(u, hi, 0.169), p(u, hi, 0.089), 0x6b6e71);
      face(p(l, lo, 0.092), p(r, lo, 0.092), p(r, lo, 0.176), p(l, lo, 0.176), 0xb7b9b9);
      panel(l - 0.01, r + 0.01, lo - 0.058, lo, 0.173, 0x7a8282);
    }
  }
  // The south wing steps out twice below the splayed wall.
  function cross(l, r, b, t, z, c, k) {
    face([l, b, z], [r, b, z], [r, t, z], [l, t, z], c, k);
  }
  function slab(l, r, b, t, a, z, c, k = 1) {
    cross(l, r, b, t, z, c, tint(k));
    cross(l, r, b, t, a, c, tint(k * 0.85));
    for (const x of [l, r]) flat(x, a, z, b, t, c, tint(k * (x === l ? 0.67 : 0.87)));
    for (const y of [b, t])
      face([l, y, a], [r, y, a], [r, y, z], [l, y, z], c, tint(k * (y === b ? 0.55 : 1.04)));
  }
  slab(-15.99, 21.53, 106.91, 110.237, 18.42, 19.478, 0xcecfc9, 0.93);
  slab(-16.15, 21.51, 106.74, 106.935, 18.42, 19.491, 0x777c81);
  slab(-16.14, 21.497, 97.52, 106.79, 18.41, 18.676, 0xdad8cf);
  for (let j = 0; j < 55; j++) {
    const x = -15.63 + j * 0.682;
    cross(x, x + 0.011, 97.65, 106.74, 18.682, 0xaeb0ad);
  }
  for (const [x, X] of [
    [-11, -8.22],
    [14.72, 17.49],
  ]) {
    slab(x, X, 103.53, 107.59, 18.46, 19.481, 0xe3e1db);
    const dir = x < 0 ? -1 : 1;
    const mid = dir < 0 ? x : X;
    face(
      [mid, 103.53, 19.482],
      [mid + dir * 3.89, 106.73, 19.482],
      [mid + dir * 3.89, 107.48, 19.482],
      [mid, 107.48, 19.482],
      0xe4e3dc,
    );
    face(
      [mid, 103.53, 19.482],
      [mid + dir * 3.89, 106.73, 19.482],
      [mid + dir * 3.89, 106.73, 18.63],
      [mid, 103.53, 18.63],
      0x928e86,
    );
  }
  const slots = [
    -14.77, -13.57, -12.18, -4.2, -2.985, 0.602, 3.06, 4.281, 6.687, 10.362, 11.632, 19.58, 20.71,
  ];
  for (const x of slots) {
    for (const [b, t] of [
      [98.13, 100.51],
      [101.26, 104.07],
      [104.91, 106.162],
    ]) {
      if (((x > 0 && x < 8 && x !== 3.06) || x > 19.1) && b < 99) continue;
      if ((x < -11.6 || x > 19) && b > 104) continue;
      slab(x - 0.311, x + 0.311, b - 0.053, t + 0.052, 18.67, 18.729, 0x797873);
      cross(x - 0.276, x + 0.276, b, t, 18.74, 0x222c33);
      cross(x - 0.23, x + 0.23, b + 0.044, t - 0.046, 18.747, 0x425560, [0.54, 0.65, 1.45, 1.29]);
      for (const y of [t - 0.46, b + 0.38])
        cross(x - 0.267, x + 0.267, y - 0.024, y + 0.022, 18.762, 0x202931);
      slab(x - 0.34, x + 0.34, b - 0.087, b, 18.668, 18.881, 0xbbbab4);
      for (const u of [x - 0.315, x + 0.315]) flat(u, 18.713, 18.836, b, t, 0xc1c0b8);
    }
  }
  cross(3.93, 6.97, 97.894, 100.59, 18.747, 0x342e2c);
  for (const x of [4.01, 5.48]) {
    cross(x, x + 1.416, 97.926, 100.51, 18.76, 0x806e5f, [0.7, 0.75, 0.5, 0.51]);
    cross(x + 0.096, x + 1.329, 99.21, 100.38, 18.775, 0x374145);
  }
  slab(3.8, 7.11, 100.54, 100.673, 18.662, 19.13, 0xcecbc2);
  slab(3.86, 7.08, 97.57, 97.986, 18.582, 19.34, 0xaaa69b);
  // The serrations in this band are the shadow of the projections above.
  // Its underlying face is planar in the survey.
  flat(21.54, -19.36, 19.36, 106.91, 110.224, 0xc6ced8, [0.99, 0.94, 0.73, 0.77]);
  for (let i = 0; i < 22; i++) {
    const z = -18.76 + i * 1.732;
    const a = [21.556, 110.22, z],
      b = [21.556, 110.22, z + 1.732];
    face(a, b, [21.556, 108.51, z + 1.732], [21.556, 107.97, z + 0.84], 0x909fb1, [0.64, 0.64, 0.97, 0.93]);
    face(
      a,
      [21.556, 107.97, z + 0.84],
      [21.556, 107.97, z],
      [21.556, 108.67, z],
      0x909fb1,
      [0.64, 0.93, 0.94, 0.87],
    );
  }
  flat(21.55, -19.36, 19.37, 106.83, 106.92, 0x868994);
  // The V6 model supplies the inset doors, railings, stairs and the Gate.
  // Keep the aperture open beneath the entrance canopy.
  const bays = [-18.24, -12.43, -11.16, -6.04, 2.88, 7.94, 9.23, 15.04];
  for (const [l, r, y] of [
    [-19.34, -2.78, 100.26],
    [4.72, 18.59, 100.26],
    [-2.78, 4.72, 103.7],
  ]) {
    flat(21.49, l, r, y, 106.91, 0xacb9c8, [1.02, 0.96, 0.6, 0.66]);
    for (let z = l + 0.66; z < r - 0.026; z += 0.66) {
      flat(21.505, z - 0.009, z + 0.009, y, 106.85, 0x8994a2, [1.04, 1.04, 0.7, 0.7]);
    }
  }
  flat(21.543, -19.36, 19.36, 106.72, 106.85, 0x667180);
  // Continued shadow from the overhang at the edge of the south wall.
  face(
    [21.513, 100.66, -19.34],
    [21.513, 100.66, -15.6],
    [21.513, 105.4, -19.34],
    [21.513, 105.4, -19.34],
    0xc2c8d0,
  );
  for (const z of bays)
    for (const [lo, hi] of [
      [100.66, 102.86],
      [103.84, 105.58],
    ]) {
      if (z === 2.88 && lo < 103) continue;
      flat(21.54, z - 0.297, z + 0.297, lo, hi, 0x1b2128);
      flat(21.57, z - 0.246, z + 0.246, lo + 0.05, hi - 0.05, 0x394755, [0.68, 0.7, 1.17, 1.06]);
      for (const y of [hi - 0.51, lo + 0.35]) {
        flat(21.59, z - 0.26, z + 0.26, y - 0.018, y + 0.019, 0x1c222a);
        flat(21.59, z - 0.26, z + 0.26, y + 0.019, y + 0.033, 0x656969);
      }
      face(
        [21.49, lo, z - 0.315],
        [21.636, lo, z - 0.315],
        [21.636, lo, z + 0.315],
        [21.49, lo, z + 0.315],
        0xc1c9d0,
      );
      flat(21.636, z - 0.315, z + 0.315, lo - 0.06, lo, 0x818b97);
    }
  // The bilingual lettering is in the survey texture to the right of the door.
  const canvas = document.createElement('canvas');
  const signScale = streaming ? 2 : 4;
  canvas.width = 1024 * signScale;
  canvas.height = 320 * signScale;
  const ctx = canvas.getContext('2d');
  ctx.scale(signScale, signScale);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#27232d';
  ctx.shadowColor = '#201c2580';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetX = 6;
  ctx.shadowOffsetY = 8;
  ctx.font = 'bold 150px "PingFang TC","Noto Sans TC",sans-serif';
  [...'大學圖書館'].forEach((v, i) => ctx.fillText(v, 110 + 199 * i, 164));
  ctx.font = 'bold 83px "Helvetica Neue",Arial,sans-serif';
  ctx.fillText('UNIVERSITY LIBRARY', 512, 277, 956);
  const signMap = new T.CanvasTexture(canvas);
  signMap.colorSpace = T.SRGBColorSpace;
  signMap.anisotropy = 8;
  const sign = new T.Mesh(
    new T.PlaneGeometry(3.43, 1.072),
    new T.MeshBasicMaterial({ map: signMap, transparent: true, depthWrite: false, toneMapped: false }),
  );
  sign.rotation.y = Math.PI * 0.5;
  sign.position.set(21.58, 102.37, -8.63);
  scene.add(sign);
  // Thin dark aluminium mullions retain underlying captured reflections.
  const z0 = -36.806,
    step = 15.551 / 13;
  const floors = [106.59, 107.8, 110.38, 111.4, 113.95, 114.96, 117.47, 119.19];
  for (let j = 0; j <= 13; j++) {
    const z = z0 + j * step;
    flat(23.846, z - 0.022, z + 0.022, 106.59, 119.19, 0x1f303a);
    flat(23.846, z + 0.022, z + 0.033, 106.59, 119.19, 0x526570);
  }
  for (let i = 0; i < floors.length; i++) {
    const y = floors[i];
    flat(23.91, z0, -21.255, y - 0.027, y + 0.021, 0x192932);
    flat(23.91, z0, -21.255, y + 0.021, y + 0.038, 0x65737c);
  }
  // Recessed glass foyer directly below the extension and glazed return.
  for (let i = 0; i <= 15; i++) {
    const z = -37.18 + i * 1.185;
    flat(21.506, z - 0.041, z + 0.041, 100.66, 106.59, 0x172327);
    flat(21.51, z + 0.037, z + 0.051, 100.66, 106.59, 0x42555d);
  }
  for (const y of [103.43, 104.38, 106.5]) {
    flat(21.54, -37.18, -19.4, y - 0.04, y + 0.036, 0x253137);
    flat(21.54, -37.18, -19.4, y + 0.036, y + 0.053, 0x465761);
  }
  for (const z of [-21.225, -36.836]) {
    for (const y of floors) {
      face(
        [21.47, y - 0.02, z],
        [23.852, y - 0.02, z],
        [23.852, y + 0.02, z],
        [21.47, y + 0.02, z],
        0x1b303a,
      );
    }
    for (const x of [22.603, 23.823]) {
      face(
        [x - 0.027, 106.59, z],
        [x + 0.027, 106.59, z],
        [x + 0.027, 119.19, z],
        [x - 0.027, 119.19, z],
        0x223944,
      );
    }
  }
  // The east end steps around a measured 1.45 m return. The extension
  // uses low-emissivity glazing; keep the north face in the cliff's shade.
  // Window material is separate from the mineral finish on the old wing.
  const glassPosition = [],
    glassTint = [];
  const pane = (a, b, c, d, color, shade = 1) => {
    const v = new T.Color(color).multiplyScalar(shade);
    for (const pt of [a, b, c, c, d, a]) {
      glassPosition.push(...pt);
      glassTint.push(v.r, v.g, v.b);
    }
  };
  const dark = 0x27343d,
    rim = 0x5a6770;
  const gfloor = [100.41, 103.41, 104.38, ...floors];
  function band(a, b, n, north = false, corner = false) {
    const width = (b - a) / n;
    for (let j = 0; j < n; j++) {
      const l = a + width * j,
        r = l + width;
      const gain = 0.87 + 0.21 * random();
      for (let k = 0; k < gfloor.length - 1; k++) {
        const lo = gfloor[k],
          hi = gfloor[k + 1];
        if (corner && lo < 106.55) continue;
        const lower = lo < 106.55;
        const transom = hi - lo < 1.76;
        const at = (u, y, d = 0) =>
          north
            ? [u, y, -38.254 - d]
            : corner
              ? [u, y, -36.847 - d]
              : [lower ? 21.48 + d : 23.823 + d, y, u];
        const metal = (a, b, h, t, d, c) => face(at(a, h, d), at(b, h, d), at(b, t, d), at(a, t, d), c);
        const body = north
          ? transom
            ? 0x222f3b
            : 0x283947
          : transom
            ? 0x465866
            : lower
              ? 0x273c43
              : 0x536a7d;
        pane(at(l, lo), at(r, lo), at(r, hi), at(l, hi), body, gain * (0.91 + 0.115 * random()));
        const col = north ? 0x17222b : dark;
        metal(l, l + 0.034, lo, hi, 0.043, col);
        metal(l + 0.034, l + 0.043, lo, hi, 0.043, rim);
        metal(l, r, lo, lo + 0.043, 0.047, col);
        metal(l, r, lo + 0.043, lo + 0.057, 0.047, rim);
        if (j === n - 1) metal(r - 0.057, r, lo, hi, 0.043, col);
        if (k === gfloor.length - 2) metal(l, r, hi - 0.125, hi, 0.07, dark);
        face(at(l, lo), at(l, hi), at(l, hi, 0.043), at(l, lo, 0.043), col);
        face(at(l, lo), at(l, lo, 0.047), at(r, lo, 0.047), at(r, lo), rim);
      }
    }
  }
  band(z0, z0 + 15.551, 13);
  band(22.348, 23.829, 1, false, true);
  band(-15.42, 22.384, 32, true, false);
  slab(22.319, 22.421, 106.56, 119.214, -38.3, -36.801, dark);
  flat(22.385, -38.285, -36.821, 106.63, 119.11, 0x354550);
  for (let j = 0; j < floors.length; j++)
    flat(22.429, -38.285, -36.799, floors[j] - 0.025, floors[j] + 0.021, dark);
  slab(-15.48, 22.364, 119.12, 119.26, -38.281, -37.855, 0x5e6670);
  const panesGeo = new T.BufferGeometry();
  panesGeo.setAttribute('position', new T.Float32BufferAttribute(glassPosition, 3));
  panesGeo.setAttribute('color', new T.Float32BufferAttribute(glassTint, 3));
  const panesMaterial = new T.ShaderMaterial({
    uniforms: { ...stoneMaps },
    vertexColors: true,
    side: T.DoubleSide,
    toneMapped: false,
    vertexShader: `
      varying vec3 glassPoint,glassColor;
      void main(){
        glassPoint=position;
        glassColor=color;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader:
      detail9 +
      `
      varying vec3 glassPoint,glassColor;
      void main(){
        vec3 v=normalize(glassPoint-cameraPosition);
        vec3 n=normalize(cross(dFdx(glassPoint),dFdy(glassPoint)));
        vec3 r=reflect(v,n);
        float graze=pow(clamp(1.-abs(dot(n,v)),0.,1.),3.);
        float edge=.14+.035*cos(r.x*37.+r.z*31.)+.027*sin(81.*r.x-57.*r.z);
        float h=smoothstep(edge-.036,edge+.053,r.y);
        float northern=step(.7,abs(n.z));
        vec3 sky=mix(vec3(.55,.66,.76),vec3(.18,.29,.52),smoothstep(.02,.89,r.y));
        vec3 green=vec3(.052,.103,.083)*(.76+.18*cos(r.z*23.+47.*r.x)+.08*sin(54.*r.z));
        vec3 c=mix(glassColor,mix(green,sky,h),(.23+.4*graze)*(1.-.7*northern));
        float f=fract((glassPoint.y-106.65)/3.59);
        c*=.79+.21*smoothstep(.0,.236,f);
        gl_FragColor=vec4(pane9(c,glassPoint,n,9.,1.1),1.);
        #include <colorspace_fragment>
      }`,
  });
  const glazing = new T.Mesh(panesGeo, panesMaterial);
  glazing.name = '大學圖書館 · New wing curtain wall';
  scene.add(glazing);
  // The raised parapet returns along three sides of the entrance canopy.
  flat(31.43, -2.765, 4.723, 103.697, 104.83, 0xeae2d8, [0.93, 0.95, 1.01, 0.94]);
  for (const z of [-2.764, 4.723]) {
    const inner = z < 0 ? -1.97 : 3.925;
    face([21.48, 104.83, z], [31.43, 104.83, z], [31.43, 104.83, inner], [21.48, 104.83, inner], 0xece2d9);
    face(
      [21.48, 103.7, z],
      [31.43, 103.7, z],
      [31.43, 104.83, z],
      [21.48, 104.83, z],
      0xc1bab5,
      [0.55, 0.91, 1.02, 0.78],
    );
    face(
      [21.48, 104.18, inner],
      [30.82, 104.18, inner],
      [30.82, 104.83, inner],
      [21.48, 104.83, inner],
      0xb7b3ad,
      [0.44, 0.62, 0.99, 0.6],
    );
  }
  face(
    [30.81, 104.83, -1.97],
    [31.43, 104.83, -1.97],
    [31.43, 104.83, 3.925],
    [30.81, 104.83, 3.925],
    0xf5eee4,
  );
  const roof = [-1.981, -1.51, 2.79, 3.24, 3.934],
    values = [0.39, 0.82, 0.92, 0.47, 0.4];
  for (let i = 0; i < 4; i++) {
    const a = roof[i],
      b = roof[i + 1],
      s = values[i],
      t = values[i + 1];
    face([21.51, 104.204, a], [30.837, 104.204, a], [30.837, 104.204, b], [21.51, 104.204, b], 0xb6aea5, [
      s * 0.74,
      s,
      t,
      t * 0.71,
    ]);
  }
  for (let i = 1; i <= 8; i++) {
    const z = -2.758 + i * 0.83;
    flat(31.456, z - 0.008, z + 0.008, 103.705, 104.815, 0xc2bcb5);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false, side: T.DoubleSide }),
  );
  paper9(mesh.material);
  mesh.name = '大學圖書館 · University Library';
  scene.add(mesh);
}
