import * as T from 'three';
import { material } from './facade.js';

// Points are survey metres. A module follows the measured outside plane
// from left to right when viewed from the courtyard. Avoid scaling an
// entire building to compensate for the sloping ground.
export function addSouth8(scene) {
  const root = new T.Group();
  root.name = 'Morningside / S.H. Ho';
  scene.add(root);
  const temp = new T.Object3D(),
    col = new T.Color(),
    mat = material(),
    items = [];
  let seed = 894721;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const cream = 0xe9e4d8,
    white = 0xebeae5,
    gray = 0x979590,
    silver = 0xcdceca,
    dark = 0x353e42,
    terra = 0xad6853,
    cool = 0x526575;
  function run(x, z, X, Z, gain = 1) {
    const len = Math.hypot(X - x, Z - z),
      u = (X - x) / len,
      v = (Z - z) / len,
      a = Math.atan2(-v, u);
    const point = (s, y, d) => [x + s * u - d * v, y, z + s * v + d * u];
    const box = (s, y, w, h, d, t, c, tag = 0, turn = 0, light = 1) => {
      temp.position.set(...point(s, y, d));
      temp.rotation.y = a + turn;
      temp.scale.set(w, h, t);
      temp.updateMatrix();
      col
        .set(c)
        .multiplyScalar(gain * (tag === -2 ? 0.968 + 0.064 * rand() : 0.924 + 0.148 * rand()) * light);
      items.push([temp.matrix.clone(), col.clone(), tag, rand()]);
    };
    function windows(start, b, end, top, d, n, rows, c = cool, frame = silver) {
      const width = (end - start) / n,
        h = (top - b) / rows;
      for (let i = 0; i < n; i++) {
        const x = start + (i + 0.5) * width;
        for (let j = 0; j < rows; j++) {
          const y = b + (j + 0.5) * h;
          box(x, y, width - 0.023, h - 0.055, d, 0.045, c, 1, 0, 0.74 + 0.43 * rand());
          box(x, y + h * 0.221, width, 0.046, d + 0.052, 0.068, frame);
        }
        box(x - width / 2, (b + top) / 2, 0.063, top - b, d + 0.037, 0.098, frame);
      }
      box(end, (b + top) / 2, 0.061, top - b, d + 0.038, 0.098, frame);
      for (let j = 0; j <= rows; j++)
        box((start + end) / 2, b + h * j, end - start, 0.094, d + 0.042, 0.107, frame);
    }
    function letters(t, x0, y, d, width, height, c = '#363330') {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round((150 * width) / height);
      canvas.height = 150;
      const ctx = canvas.getContext('2d');
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = c;
      ctx.font = '600 116px "PingFang TC",Helvetica,Arial';
      const advance = canvas.width / t.length;
      Array.from(t).forEach((ch, i) => ctx.fillText(ch, advance * (i + 0.5), 78, advance * 0.94));
      const tex = new T.CanvasTexture(canvas);
      tex.colorSpace = T.SRGBColorSpace;
      tex.anisotropy = 8;
      const mesh = new T.Mesh(
        new T.PlaneGeometry(width, height),
        new T.MeshBasicMaterial({ map: tex, alphaTest: 0.35 }),
      );
      mesh.position.set(...point(x0, y, d));
      mesh.rotation.y = a;
      root.add(mesh);
    }
    return { box, windows, letters, len, point };
  }
  function finish(name) {
    const g = new T.BoxGeometry(1, 1, 1),
      m = new T.InstancedMesh(g, mat, items.length),
      fields = [];
    items.forEach(([matrix, c, tag, id], i) => {
      m.setMatrixAt(i, matrix);
      m.setColorAt(i, c);
      fields.push(tag, id);
    });
    g.setAttribute('finish', new T.InstancedBufferAttribute(new Float32Array(fields), 2));
    m.name = name;
    m.computeBoundingSphere();
    m.matrixAutoUpdate = false;
    root.add(m);
    items.length = 0;
  }
  // Maurice R. Greenberg Building. The original curved slab is a succession
  // of tangents. Each run is fitted independently to the 74.8 m cross section.
  const curve = [
    [538.18, 55.67],
    [545.03, 56.54],
    [551.35, 56.56],
    [557.43, 55.78],
    [563.85, 54.98],
    [572.8, 52.13],
    [581.57, 48.44],
    [587.18, 45.13],
    [592.23, 41.57],
    [597.14, 37.41],
    [600.16, 34.27],
  ];
  let bay = 0;
  for (let i = 1; i < curve.length; i++) {
    const w = run(...curve[i - 1], ...curve[i], 0.97),
      { len: L, box: b, windows: glass } = w;
    const n = Math.round(L / 3.1),
      p = L / n;
    b(L / 2, 71.74, L + 0.055, 12.82, 0.024, 0.14, 0xd2cebf, -2);
    b(L / 2, 77.94, L + 0.08, 0.57, 0.128, 0.31, cream);
    b(L / 2, 78.21, L + 0.104, 0.102, 0.142, 0.45, 0xc0bdb6);
    b(L / 2, 65.48, L + 0.16, 0.52, 0.104, 0.37, cream);
    b(L / 2, 65.2, L + 0.1, 0.11, 0.07, 0.34, 0x686460);
    if (i !== 8 && i !== 10) {
      b(L / 2, 62.23, L + 0.018, 5.96, 0.009, 0.068, 0x29383c);
      glass(0.055, 59.33, L - 0.055, 65.16, 0.126, n * 3, 2, 0x415052, 0x99978d);
    }
    for (let k = 0; k < n; k++) {
      const cx = (k + 0.5) * p;
      for (let j = 0; j < 4; j++) {
        const y = 67.06 + j * 3.04;
        const side = (Math.floor(bay / 2) + j) % 2 ? 1 : -1;
        const bx = cx + side * p * 0.285,
          x = cx - side * p * 0.203;
        b(cx, y - 1.35, p + 0.02, 0.37, 0.155, 0.23, 0xe5e2db);
        b(cx, y, p - 0.094, 2.78, 0.09, 0.073, gray);
        b(bx, y + 0.075, p * 0.363, 2.68, 0.209, 0.247, (bay + j) % 4 === 1 ? 0xa97465 : 0xae806e, -2);
        b(bx, y - 1.25, p * 0.388, 0.093, 0.278, 0.21, white);
        b(x, y, p * 0.51, 2.56, 0.139, 0.048, 0x40454b);
        if ((j + bay) % 6 === 1) {
          glass(x - p * 0.235, y - 0.19, x + p * 0.235, y + 1.25, 0.19, 2, 1, 0x687382);
          b(x, y - 0.732, p * 0.47, 0.99, 0.195, 0.046, 0xa2a29a);
        } else
          glass(
            x - p * 0.235,
            y - 1.17,
            x + p * 0.235,
            y + 1.25,
            0.19,
            2,
            2,
            rand() < 0.56 ? 0x566b71 : 0x83979b,
          );
        if ((bay + j) % 3 !== 2) {
          b(x, y + 0.82, p * 0.49, 0.63, 0.262, 0.182, 0xd5d2c8);
          b(x, y + 0.82, p * 0.42, 0.48, 0.367, 0.035, 0x514f49);
          for (let l = -2; l <= 2; l++) b(x, y + 0.822 + l * 0.09, p * 0.44, 0.032, 0.401, 0.038, 0xbebeb4);
        }
        b(x, y - 0.41, p * 0.5, 0.056, 0.32, 0.1, silver);
      }
      b(k * p, 71.72, 0.138, 12.32, 0.303, 0.22, cream);
      if (bay % 2 === 0 || k === 0) b(k * p, 62.17, 0.47, 6.24, 0.23, 0.58, cream);
      bay++;
    }
  }
  finish('Greenberg · curved courtyard facade');
  // The hill-facing arc has a tighter radius than the quadrangle. Follow
  // each surveyed tangent around the concrete stair and ventilation cores.
  // Do not clone the entrance glazing on the service side.
  function shutter(w, x, y, width, height, d, blades, vertical = false, c = 0x78483d) {
    w.box(x, y, width, height, d, 0.081, 0x302b2a);
    const pitch = (vertical ? width : height) / blades;
    for (let l = 0; l < blades; l++) {
      const o = (l + 0.5 - blades / 2) * pitch;
      w.box(
        x + (vertical ? o : 0),
        y + (vertical ? 0 : o),
        vertical ? pitch * 0.62 : width,
        vertical ? height : pitch * 0.56,
        d + 0.079,
        0.115,
        c,
        0,
        vertical ? 0.29 : 0,
      );
    }
    for (const e of [-1, 1]) w.box(x + e * width * 0.5, y, 0.042, height + 0.02, d + 0.07, 0.211, 0x543f38);
  }
  function panelSlab(w, a, b, bottom, top, width = 2.1, height = 3.066, c = 0xd6d2c5, offset = 0.055) {
    const m = Math.ceil((b - a) / width),
      pitch = (b - a) / m;
    w.box((a + b) * 0.5, (top + bottom) * 0.5, b - a, top - bottom, offset - 0.053, 0.109, 0x73706b);
    for (let j = 0; j < m; j++) {
      for (let y = top; y > bottom + 0.027; y -= height) {
        const l = Math.max(y - height, bottom);
        w.box(
          a + pitch * (j + 0.5),
          (y + l) / 2,
          pitch - 0.024,
          y - l - 0.021,
          offset + 0.01,
          0.044,
          c,
          -2,
        );
      }
    }
  }
  function residenceBay(w, x, width, side, start = 0, end = 4) {
    const b = w.box;
    for (let j = start; j < end; j++) {
      const y = 67.02 + 3.04 * j;
      const windowX = x + side * width * 0.175,
        panelX = x - side * width * 0.296;
      const half = width * 0.275;
      b(x, y, width - 0.01, 3.056, 0.035, 0.139, 0x403933);
      if ((j + side + 3) % 3 === 1) shutter(w, panelX, y, width * 0.34, 2.771, 0.154, 21);
      else {
        b(panelX, y, width * 0.358, 2.807, 0.117, 0.16, 0x94604a, -2);
        for (let h = -2; h <= 2; h++) b(panelX + width * 0.062 * h, y, 0.018, 2.77, 0.201, 0.014, 0x674635);
      }
      w.windows(
        windowX - half,
        y - 1.296,
        windowX + half,
        y + 1.323,
        0.147,
        2,
        2,
        j % 3 === 0 ? 0x727e84 : 0x4d636b,
        0xbdbbb1,
      );
      b(windowX, y - 0.546, half * 2, 0.068, 0.329, 0.077, silver);
      b(x, y - 1.431, width + 0.032, 0.218, 0.307, 0.535, 0xd8d5c7);
      for (const sign of [-1, 1]) b(x + sign * width * 0.475, y, 0.12, 3.04, 0.239, 0.442, 0xc9c4b6);
    }
  }
  const backArc = [
    [590.4, 25.59],
    [588.21, 27.9],
    [584.5, 31.01],
    [580.01, 34.16],
    [576.04, 36.41],
    [571.94, 38.43],
    [567.46, 40.11],
    [562.87, 41.58],
    [558.48, 42.48],
    [553.97, 42.97],
    [548.38, 43.26],
    [540.54, 42.87],
  ];
  for (let i = 1; i < backArc.length; i++) {
    const w = run(...backArc[i - 1], ...backArc[i], 0.68),
      { box: b, len: L } = w;
    const core = i === 3 || i === 8 || i === 9;
    b(L / 2, 77.98, L + 0.098, 0.754, 0.126, 0.307, cream);
    b(L / 2, 78.39, L + 0.126, 0.106, 0.093, 0.403, gray);
    b(L / 2, 78.913, L + 0.041, 1.041, 0.029, 0.232, 0x8c948f, -2);
    b(L / 2, 79.467, L + 0.068, 0.119, 0.055, 0.389, 0xbdbeb6);
    for (let j = 0; j < 4; j++) b((L * j) / 4, 78.911, 0.036, 0.987, 0.154, 0.043, 0x696e6b);
    b(L / 2, 65.37, L + 0.084, 0.389, 0.234, 0.53, cream);
    b(L / 2, 65.16, L + 0.062, 0.076, 0.189, 0.402, 0x505451);
    if (core) {
      panelSlab(w, -0.024, L + 0.024, 60.14, 77.61, 2.41, 3.04);
      for (let j = 0; j < 4; j++) {
        const y = 67.77 + 3.04 * j;
        b(L / 2, y, L * 0.736, 0.37, 0.114, 0.071, dark);
        b(L / 2, y - 0.21, L * 0.768, 0.099, 0.19, 0.261, 0xb9b5a9);
        shutter(w, L * 0.5, y, L * 0.301, 0.387, 0.16, 4, false, 0xaaa89c);
      }
    } else {
      const n = Math.round(L / 2.49),
        p = L / n;
      for (let k = 0; k < n; k++) residenceBay(w, (k + 0.5) * p, p, k % 2 === 0 ? -1 : 1);
      panelSlab(w, 0, L, 60.12, 65.1, 1.6, 1.05, 0xaaa590);
    }
  }
  // Side windows wrap both corners. The service end is set back at the
  // vertical recess. Mirror the two runs independently on the shorter end.
  for (const [x, z, X, Z, s] of [
    [540.54, 42.87, 539.6, 49.06, 1],
    [596.2, 30.36, 590.4, 25.59, -1],
  ]) {
    const w = run(x, z, X, Z, 0.86);
    panelSlab(w, 0, w.len, 60, 78.54, 2.34, 3.038);
    for (let j = 0; j < 4; j++) {
      const cx = w.len * (s === 1 ? 0.665 : 0.32),
        y = 67.23 + j * 3.04;
      w.box(cx, y, 1.065, 1.297, 0.128, 0.079, 0x403d39);
      w.windows(cx - 0.434, y - 0.538, cx + 0.434, y + 0.54, 0.181, 1, 1, 0x3e505c, 0x686e6f);
      w.box(cx, y - 0.631, 1.09, 0.14, 0.296, 0.455, cream);
      w.box(cx, y + 0.681, 1.09, 0.103, 0.226, 0.324, 0xc8c7bb);
      for (const e of [-1, 1]) w.box(cx + e * 0.491, y, 0.085, 1.263, 0.254, 0.326, 0xa8a597);
    }
    w.box(w.len * 0.5, 78.57, w.len + 0.16, 0.104, 0.021, 0.338, cream);
    w.box(w.len * 0.5, 78.98, w.len + 0.074, 0.933, 0.021, 0.252, 0x939c9a, -2);
    w.box(w.len * 0.5, 79.467, w.len + 0.101, 0.121, 0.049, 0.389, 0xc3c4c2);
  }
  for (const [x, z, X, Z, sign] of [
    [539.015, 50.15, 538.18, 55.67, -1],
    [600.16, 34.27, 596.2, 30.36, 1],
  ]) {
    const w = run(x, z, X, Z, 0.99);
    const a = w.len * 0.5;
    residenceBay(w, a * 0.5, a, sign);
    residenceBay(w, a * 1.5, a, sign);
    w.box(a, 77.986, w.len + 0.104, 0.659, 0.133, 0.513, cream);
    w.box(a, 78.34, w.len + 0.181, 0.135, 0.087, 0.608, gray);
    w.box(a, 65.218, w.len + 0.078, 0.434, 0.208, 0.453, cream);
    if (sign < 0) panelSlab(w, 0, w.len, 60.1, 65.04, 1.37, 0.476, 0xbbad97);
  }
  finish('Greenberg · terracotta screens and folded north elevation');

  // Morningside tower: brick and glazed fins on the short ends.
  const front = run(571.09, 77.62, 569.28, 62.28, 0.92);
  for (let k = 0; k < 5; k++) {
    const x = ((k + 0.5) * front.len) / 5;
    front.box(x, 62.47, 3.06, 6.5, 0.055, 0.13, 0x303637);
    front.windows(x - 1.44, 59.31, x + 1.44, 65.72, 0.208, 3, 2, 0x384950, 0x504949);
    front.box(x, 65.53, 3.04, 0.176, 0.798, 1.58, 0xd9d7c5);
    front.box(x - 1.51, 62.48, 0.24, 6.53, 0.17, 0.33, 0x8a4e3c, -2);
  }
  // The west elevation has a central pair of narrow windows continuing
  // above the main floors. Recesses and tiled panels reference the
  // architect's oblique photograph of both residential blocks.
  const back = run(550.29, 67.06, 552.13, 82.64, 0.79);
  const bw = back.len;
  back.box(bw / 2, 83.77, bw, 39.697, 0.018, 0.119, 0x998e7a, -2);
  panelSlab(back, 0, bw, 101.18, 103.701, 1.57, 1.75, 0xd7d3c5);
  back.box(bw / 2, 103.725, bw + 0.146, 0.12, 0.087, 0.461, 0xbcbeb2);
  function paired(w, x, y, n = 2) {
    for (let i = 0; i < n; i++) {
      const u = x + (i - (n - 1) * 0.5) * 0.811;
      w.box(u, y, 0.765, 2.596, 0.111, 0.126, 0x292c30);
      w.windows(u - 0.299, y - 0.1, u + 0.299, y + 1.165, 0.165, 1, 1, 0x506172, 0x7d7f7b);
      w.box(u, y - 0.655, 0.605, 1.076, 0.172, 0.065, 0x56585a, -2);
      for (const e of [-1, 1]) w.box(u + e * 0.371, y, 0.064, 2.592, 0.225, 0.248, 0xbab7a9);
      w.box(u, y - 1.253, 0.802, 0.117, 0.233, 0.279, 0xc9c9bf);
    }
  }
  for (let j = 0; j < 12; j++) {
    const y = 66.17 + 3.066 * j;
    back.box(bw / 2, y - 1.49, bw + 0.04, 0.532, 0.129, 0.19, 0xc1bcb0);
    for (const [x, width] of [
      [1.75, 3.51],
      [5.61, 1.212],
      [8.49, 1.58],
      [10.78, 1.797],
      [14.25, 2.52],
    ]) {
      back.box(x, y, width, 2.515, 0.12, 0.16, 0x9c695a, -2);
      const n = Math.round(width / 0.187);
      for (let i = 1; i < n; i++)
        back.box(x - width * 0.5 + (i * width) / n, y, 0.018, 2.5, 0.202, 0.022, 0x744f43);
    }
    back.box(7.142, y, 3.5, 2.58, 0.062, 0.108, 0xc9c4b4, -2);
    paired(back, 4.248, y);
    paired(back, 6.955, y);
    paired(back, 9.503, y, 1);
    paired(back, 12.403, y);
    if (j === 11) {
      back.box(13.98, y, 2.021, 2.539, 0.252, 0.081, 0x484744);
      back.box(13.98, y - 0.943, 2.121, 0.725, 0.321, 0.175, 0xbab9b4);
    }
  }
  paired(back, 6.955, 102.376);
  const returnFace = run(556.59, 65.11, 550.29, 67.06, 0.68);
  panelSlab(returnFace, 0, returnFace.len, 64.46, 103.733, 2.33, 3.063);
  for (let i = 0; i < 12; i++) {
    const y = 66.23 + i * 3.067;
    const w = returnFace;
    w.box(3.115, y + 0.17, 4.474, 0.451, 0.145, 0.09, 0x2d3438);
    w.box(3.115, y - 0.132, 4.649, 0.188, 0.262, 0.455, 0xc0bbaa);
    w.box(3.075, y - 1.212, 6.581, 0.347, 0.112, 0.125, 0xb9b1a6);
    w.box(5.953, y + 0.251, 1.05, 2.478, 0.191, 0.208, 0x925d4b, -2);
    for (let n = 0; n <= 5; n++) w.box(1.026 + n * 0.793, y + 0.173, 0.037, 0.46, 0.226, 0.097, silver);
  }
  const flank = run(569.26, 62.29, 556.45, 63.79, 0.76);
  flank.box(6.422, 80.189, 12.846, 42.179, 0.04, 0.16, 0x873f30, -2);
  flank.windows(6.323, 60, 12.749, 99.763, 0.158, 6, 13, 0x384954, dark);
  // Slatted stair enclosure over glass with full-height support rails.
  for (let n = 0; n < 116; n++) flank.box(10.233, 64.841 + n * 0.302, 5.11, 0.092, 0.426, 0.652, 0x858989);
  for (const x of [7.69, 10.237, 12.747]) flank.box(x, 82.267, 0.077, 35.193, 0.55, 0.383, silver);
  flank.box(10.228, 100.36, 5.264, 1.855, 0.28, 0.56, 0xa19e94);
  flank.box(6.415, 101.314, 12.897, 0.105, 0.065, 0.438, 0xb4b1a7);

  for (const [a, b] of [[552.14, 82.64]]) {
    const face = run(a, b, 564.03, 78.9, 1.06);
    face.box(6.24, 84.82, 12.49, 37.93, 0.02, 0.084, 0xe3dfcf, -2);
    for (let j = 0; j < 11; j++) {
      const y = 67.7 + j * 3.14;
      for (let k = 0; k < 4; k++) {
        const x = (k + 0.5) * 3.12;
        face.box(x - 0.72, y, 1.13, 2.51, 0.144, 0.23, 0xb7765e, -2);
        face.windows(x - 0.033, y - 1.2, x + 1.34, y + 1.238, 0.157, 2, 2, 0x66798a, silver);
        face.box(x, y - 1.43, 3.12, 0.345, 0.161, 0.24, 0xe0dfd5);
      }
    }
  }
  const end = run(564.9, 78.35, 571.09, 77.62);
  end.box(3.15, 78.84, 6.279, 39.056, 0.037, 0.156, 0x975d49, -2);
  for (let j = 0; j < 10; j++) {
    const x = 1.578,
      y = 65.52 + 3.11 * j;
    end.windows(x - 0.787, y - 1.043, x + 0.787, y + 1.046, 0.176, 2, 2, 0x5e717b);
    end.box(x, y - 1.101, 1.73, 0.121, 0.231, 0.269, 0xb2a692);
  }
  end.windows(0.42, 59.56, 5.91, 64.157, 0.187, 6, 2, 0x435560);
  // Open roof slot and railing, visible from the lawn.
  end.box(3.129, 98.279, 6.52, 0.208, 0.167, 0.518, 0x7e4636);
  end.box(3.129, 101.147, 6.52, 0.319, 0.157, 0.52, 0x8f4b36, -2);
  for (let k = 0; k <= 30; k++) end.box(0.08 + k * 0.199, 98.98, 0.036, 1.35, 0.226, 0.067, silver);
  for (const y of [98.53, 99.62]) end.box(3.137, y, 6.31, 0.081, 0.227, 0.103, silver);
  // The exposed six-metre return faces the bridge and the glazed strip.
  const lobby = run(556.43, 63.8, 556.59, 65.11, 0.59);
  lobby.box(0.65, 82.86, 1.383, 37, 0.042, 0.16, 0x888377, -2);

  const bridge = run(561, 56.13, 561.92, 63.18);
  bridge.box(3.55, 64.08, 7.26, 3.88, 0.014, 0.38, 0x878786);
  bridge.windows(0, 62.64, 7.1, 65.64, 0.26, 6, 1, 0x526369, gray);
  finish('Morningside · tower and arcade');
  // S.H. Ho: return facades, terracotta cheek walls and projecting AC cages.
  function hoRows(w, left, n, top, rows, slope = 1) {
    const { box: b, windows: g } = w;
    for (let k = 0; k < n; k++) {
      const x = left + (k + 0.5) * 2.97;
      for (let j = 0; j < rows; j++) {
        const y = top - 3.066 * j,
          side = (j % 2 ? 1 : -1) * slope;
        b(x, y, 2.97, 3.081, 0.02, 0.085, 0xe1ded6, -2);
        b(x + 0.103 * side, y, 2.17, 1.79, 0.079, 0.068, 0x364649);
        g(
          x + 0.103 * side - 1.019,
          y - 0.797,
          x + 0.103 * side + 1.019,
          y + 0.78,
          0.136,
          3,
          1,
          rand() < 0.72 ? 0x5d737d : 0x7a8c8e,
          0xabaeaa,
        );
        b(x - side * 1.21, y, 0.226, 2.93, 0.34, 0.636, 0x965f4c);
        b(x - side * 1.337, y, 0.076, 2.97, 0.38, 0.73, white);
        b(x, y - 0.914, 2.81, 0.204, 0.385, 0.73, white);
        b(x, y + 1.086, 2.81, 0.263, 0.393, 0.756, white);
        b(x + side * 0.45, y + 0.84, 1.42, 0.514, 0.33, 0.524, 0x505352);
        for (let f = -4; f <= 4; f++)
          b(x + 0.45 * side + f * 0.158, y + 0.846, 0.043, 0.52, 0.637, 0.059, 0xb0b2ad);
        // Slotted grille behind the external guards, with drip edge.
        const center = x + 0.45 * side;
        for (let j = 0; j < 4; j++) b(center, y + 0.665 + 0.111 * j, 1.322, 0.041, 0.606, 0.041, 0x888a82);
        b(center, y + 0.569, 1.569, 0.072, 0.472, 0.463, 0xd5d5cc);
        b(x, y - 1.048, 2.745, 0.066, 0.603, 0.239, 0xbcbdb7);
        for (const end of [-1, 1]) {
          b(x + 0.103 * side + end * 1.066, y, 0.072, 1.724, 0.25, 0.279, 0x858e8f);
          b(x + 0.103 * side + end * 0.936, y - 0.495, 0.059, 0.67, 0.327, 0.189, 0xc3c6bf);
        }
        b(x + 0.103 * side, y - 0.205, 2.208, 0.074, 0.397, 0.1, silver);
        for (let f = -3; f <= 3; f++)
          b(x + 0.103 * side + 0.309 * f, y - 0.545, 0.025, 0.634, 0.412, 0.035, silver);
      }
    }
  }
  // Ho Tim Hall looks towards the high block, Lee Quo Wei Hall
  // towards the hillside. Their rear elevations have a different window
  // count to the lawn side. Survey baselines at 72.11 and 87.30 m.
  const htn = run(552.98, 95.43, 520.91, 100.65, 0.744);
  const lqw = run(510.31, 115.32, 492.29, 152.69, 0.843);
  function coping(w, top) {
    w.box(w.len * 0.5, top - 0.203, w.len + 0.086, 0.338, 0.137, 0.145, 0xd0cfc8);
    w.box(w.len * 0.5, top - 0.028, w.len + 0.173, 0.105, 0.078, 0.486, 0xeae8de);
  }
  panelSlab(htn, -0.02, 3.2, 60.32, 100.898, 1.634, 3.066, cream);
  panelSlab(htn, 18.05, htn.len + 0.025, 60.32, 100.898, 2.44, 3.066, cream);
  panelSlab(htn, -0.03, htn.len + 0.03, 100.875, 103.66, 2.98, 2.788, cream);
  coping(htn, 103.66);
  panelSlab(lqw, -0.02, 13.1, 59.56, 88.107, 2.24, 3.066, 0xe0ddd8);
  panelSlab(lqw, 24.98, 27.63, 59.56, 88.107, 1.4, 3.066, 0xe0ddd8);
  panelSlab(lqw, 39.51, lqw.len + 0.02, 59.56, 88.107, 1.133, 3.066, 0xe0ddd8);
  panelSlab(lqw, 0, lqw.len, 88.107, 91.08, 2.949, 2.975, cream);
  coping(lqw, 91.08);
  hoRows(htn, 3.2, 5, 99.27, 13);
  hoRows(lqw, 13.1, 4, 86.54, 9, -1);
  hoRows(lqw, 27.63, 4, 86.54, 9);
  for (const [w, top, n, slots] of [
    [
      htn,
      99.26,
      13,
      [
        [1.695, 2.134],
        [28.532, 2.539],
      ],
    ],
    [
      lqw,
      86.54,
      9,
      [
        [3.368, 2.634],
        [26.245, 2.02],
      ],
    ],
  ]) {
    for (let i = 0; i < n; i++) {
      const y = top - i * 3.066;
      for (const [x, width] of slots) {
        w.box(x, y, width + 0.067, 0.451, 0.129, 0.077, 0x262828);
        w.box(x, y, width - 0.069, 0.348, 0.183, 0.02, 0x354754, 1);
        w.box(x, y + 0.24, width + 0.239, 0.137, 0.352, 0.547, 0xd5d2ca, -2);
        w.box(x, y - 0.237, width + 0.133, 0.093, 0.215, 0.269, 0xc3c2bb);
        for (const sd of [-1, 1])
          w.box(x + sd * (width * 0.5 - 0.022), y, 0.048, 0.434, 0.216, 0.121, 0xb1b2ad);
        for (let j = 1; j <= 2; j++)
          w.box(x + ((j - 1.5) * width) / 3, y, 0.035, 0.399, 0.211, 0.072, 0x737876);
      }
      // Ventilation ledge returns to the service shaft at each landing.
      const start = w === htn ? 18.069 : 1.951;
      const width = w === htn ? 11.956 : 11.105;
      w.box(start + width * 0.5, y + 0.231, width, 0.104, 0.306, 0.421, 0xd3d3c9, -2);
      w.box(start + width * 0.5, y + 0.177, width, 0.046, 0.481, 0.045, 0x8e8f88);
    }
  }
  // Vertical risers stand about 0.66 / 0.70 m proud of the two downhill
  // ends. The opposite ends are punctured by a narrow stairwell light.
  for (const [x, z, X, Z, t, n, riser] of [
    [492.29, 152.69, 503.64, 158.16, 91.09, 9, 0.706],
    [521.66, 120.79, 510.31, 115.32, 91.09, 9, 0],
    [555.01, 107.87, 552.98, 95.43, 103.64, 13, 0.672],
    [520.91, 100.65, 522.95, 113.1, 103.64, 13, 0],
  ]) {
    const w = run(x, z, X, Z, x > 535 ? 0.934 : x < 500 ? 1.01 : 0.725);
    const b = w.box,
      L = w.len,
      base = n === 9 ? 59.71 : 60.11;
    panelSlab(w, -0.032, L + 0.032, base, t, 2.112, 3.066, 0xe0e1d9);
    coping(w, t);
    if (riser) {
      const off = n === 9 ? 6.131 : 6.667,
        cap = t - 1.47,
        width = 1.744;
      b(off, (base + cap) * 0.5, width, cap - base, riser * 0.5, riser + 0.059, 0xd6d6d0, -2);
      for (let k = 0; k < n + 1; k++) {
        const y = cap - 3.066 * k;
        b(off, y, width + 0.115, 0.062, riser * 0.527, riser + 0.242, 0x9b9c94);
      }
      b(off, cap + 0.051, width + 0.231, 0.134, riser * 0.55, riser + 0.343, cream);
      b(off, cap + 0.038, width - 0.319, 0.102, riser + 0.199, 0.15, 0x6f7574);
      for (const side of [-1, 1]) {
        b(
          off + side * (width * 0.5 - 0.042),
          (base + cap) * 0.5,
          0.127,
          cap - base,
          riser + 0.044,
          0.087,
          0xdeddd7,
        );
        b(
          off + side * (width * 0.5 + 0.019),
          (base + cap) * 0.5,
          0.075,
          cap - base,
          0.203,
          0.115,
          0x8b8b82,
        );
      }
    } else {
      for (let k = 0; k < n; k++) {
        const y = t - 4.287 - 3.066 * k,
          cx = n === 9 ? 6.381 : 6.745;
        b(cx, y, 1.079, 1.795, 0.146, 0.09, 0x323433);
        w.windows(cx - 0.443, y - 0.781, cx + 0.443, y + 0.761, 0.211, 1, 1, 0x475563, 0x9da4a4);
        for (const e of [-1, 1]) {
          b(cx + e * 0.478, y, 0.091, 1.72, 0.224, 0.251, 0xb6b7b1);
          b(cx, y + 0.872 * e, 1.168, 0.131, 0.269, 0.38, 0xd7d6cd);
        }
      }
    }
  }

  const ho = run(522.95, 113.1, 554.93, 107.89),
    lee = run(503.64, 158.16, 521.66, 120.79);
  for (const [w, t, c, e, rows, start, end] of [
    [ho, 103.55, '何 添 堂', 'HO TIM HALL', 12, 0.02, 5.52],
    [lee, 91.08, '利 國 偉 堂', 'LEE QUO WEI HALL', 8, 35.71, 41.49],
  ]) {
    w.box(w.len / 2, t - 1.588, w.len, 3.021, 0.044, 0.172, cream, -2);
    w.box(w.len / 2, t - 0.04, w.len, 0.149, 0.117, 0.372, white);
    w.windows(start, t - 3.02 - rows * 3.063, end, t - 3.02, 0.127, 4, rows, 0x6f858a, silver);
    for (let i = 1; i < 4; i++)
      w.box(
        start + ((end - start) * i) / 4,
        t - 3.02 - rows * 1.53,
        0.145,
        rows * 3.06,
        0.24,
        0.274,
        white,
      );
    const x = w === ho ? 26.25 : 6.07;
    w.letters(c, x, t - 1.07, 0.171, 4.2, 0.88);
    w.letters(e, x, t - 2.015, 0.172, w === ho ? 4.767 : 6.842, 0.47);
  }
  // Surveyed glass bay projecting from the west end of Ho Tim Hall.
  // The slab starts at 96.21 m and stops below the 103.82 m coping.
  for (const [x, z, X, Z] of [
    [522.08, 107.82, 518.96, 108.33],
    [518.96, 108.33, 519.71, 112.98],
    [519.71, 112.98, 522.845, 112.46],
  ]) {
    const w = run(x, z, X, Z, 0.88),
      L = w.len;
    w.box(L / 2, 99.511, L + 0.103, 6.605, 0.044, 0.218, 0x465050);
    w.windows(0.024, 97.16, L - 0.024, 102.221, 0.219, Math.round(L / 0.792), 2, 0x53677a, 0xbfc4c3);
    w.box(L / 2, 96.676, L + 0.102, 0.941, 0.153, 0.277, 0x72818a, -2);
    w.box(L / 2, 96.283, L + 0.159, 0.184, 0.18, 0.414, 0xc0c4c0);
    w.box(L / 2, 103.015, L + 0.092, 1.56, 0.096, 0.252, 0xd7d7cf, -2);
    for (let k = 1; k <= 3; k++) w.box(L / 2, 96.27 + k * 0.202, L, 0.034, 0.3, 0.042, 0x535f64);
    coping(w, 103.826);
  }

  finish('S.H. Ho · Lee Quo Wei and Ho Tim halls');
  // Shaded aperture between the halls, and the lawn facing Tolo Harbour.
  const quad = run(525.55, 115.13, 555.16, 110.34, 1.02);
  const pad = quad.box;
  pad(14.67, 60.792, 29.32, 0.069, 11.42, 22.49, 0x849257, -3);
  for (let i = 0; i < 16; i++) {
    const z = 1 + i * 1.49,
      x = 1.8 + 0.426 * i + 0.015 * i * i;
    pad(x, 60.85, 5, 0.088, z, 1.82, 0xd3c4ae, -2, Math.atan(0.29 + 0.02 * i));
  }
  for (const u of [1.65, 7.37, 12.99, 18.6, 24.2, 28.32]) {
    pad(u, 60.99, 2.35, 0.26, 0.887, 1.5, 0x586440, -3);
    pad(u, 61.17, 2.1, 0.29, 0.887, 1.22, 0x627540, -3);
  }
  for (const [x, z] of [
    [25.9, 17.62],
    [22.16, 17.62],
    [12.79, 6.61],
  ]) {
    for (let k = 0; k < 6; k++) pad(x, 61.33, 2.2, 0.057, z + k * 0.092, 0.081, 0x976e4b);
    for (let i = 0; i < 4; i++) pad(x, 61.5 + i * 0.115, 2.2, 0.098, z + 0.51, 0.068, 0xa7794c);
    for (const k of [-1, 1]) pad(x + k * 0.84, 61.09, 0.108, 0.51, z + 0.237, 0.545, dark);
  }
  // Approximate the form of the abstract dark calligraphic sculpture, including
  // its plinth, reflecting facets and surrounding garden square.
  const sx = 19.07,
    sz = 12.33;
  pad(sx, 60.87, 6.07, 0.126, sz, 6.15, 0xb48b76, -2);
  for (const d of [-1, 1]) {
    pad(sx, 61.144, 6.5, 0.484, sz + 3.25 * d, 0.468, 0x405531, -3);
    pad(sx + 3.25 * d, 61.15, 0.493, 0.481, sz, 6.51, 0x536333, -3);
  }
  pad(sx, 61.17, 3.34, 0.527, sz, 2.79, 0x29211e, -2);
  pad(sx, 61.78, 2.13, 1.017, sz, 1.89, 0x342b2b, -2);
  const strokes = [
    [
      [0.26, 2.48],
      [-0.16, 2.9],
      [-0.21, 3.48],
      [0.45, 4.66],
      [0.31, 4.85],
      [-0.6, 4.11],
      [-0.79, 4.22],
      [0.7, 5.32],
      [0.37, 5.82],
      [-0.34, 5.53],
      [-0.77, 5.04],
      [0.14, 5.01],
      [0.52, 5.62],
      [0.35, 6.18],
    ],
    [
      [0.73, 2.8],
      [0.44, 3.64],
      [-0.11, 3.94],
      [-0.55, 3.77],
      [-0.44, 3.0],
      [-0.1, 2.63],
      [0.18, 3.17],
      [0.06, 3.88],
      [0.56, 4.02],
      [0.86, 3.92],
    ],
    [
      [0.12, 4.05],
      [0.47, 4.53],
      [0.91, 4.44],
      [1.22, 4.13],
    ],
  ];
  for (const path of strokes) {
    const pts = path.map(
      ([x, h], i) => new T.Vector3(...quad.point(sx + x, 59.87 + h, sz + 0.288 * Math.sin(i))),
    );
    const mesh = new T.Mesh(
      new T.TubeGeometry(new T.CatmullRomCurve3(pts), 48, 0.071, 7, false),
      new T.MeshMatcapMaterial({ color: 0x443c3a }),
    );
    root.add(mesh);
  }
  for (const [w, top, h, n] of [
    [ho, 63.82, 3.02, 27],
    [lee, 63.39, 3.9, 32],
  ]) {
    for (let i = 0; i < n; i++) {
      const p = w.len / n,
        x = (i + 0.5) * p;
      w.box(x, top - h / 2, p, h, 0.096, 0.074, 0xe5dfd5, -2);
      if (i % 6 !== 0)
        w.windows(x - 0.439 * p, top - h + 0.17, x + 0.434 * p, top - 0.35, 0.173, 1, 1, 0x5c7579, silver);
      w.box(x, top - 0.18, p, 0.31, 0.191, 0.346, 0xd8d5c8);
    }
  }
  for (let j = 0; j < 825; j++) {
    const a = rand() * 4,
      k = (a | 0) % 2 === 0 ? 1 : -1,
      q = (a % 1) * 6.37 - 3.18;
    const x = a < 2 ? k * 3.21 : q,
      z = a < 2 ? q : k * 3.21;
    const c = rand() > 0.58 ? 0x646f36 : 0x586436;
    pad(
      sx + x,
      61.34 + rand() * 0.084,
      0.173,
      0.176,
      sz + z + rand() * 0.3 - 0.15,
      0.264,
      c,
      -3,
      rand() * 2,
    );
  }
  finish('S.H. Ho · courtyard lawn');
}
