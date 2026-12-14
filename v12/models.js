import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2,
  HALF = Math.PI * 0.5;
const { sin, cos, max, min, abs } = Math;
const ease = (a, b, x) => THREE.MathUtils.smoothstep(x, a, b);
const vec = (v) => new THREE.Vector3(...v);
function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

// Crisp planar facets on each edge, including the eight corner cuts.
function chamfer(w, h, d, bevel) {
  const p = [],
    e = [w / 2, h / 2, d / 2];
  const b = min(bevel, ...e.map((v) => v * 0.95));
  const point = (axis, s) => s.map((sign, i) => sign * (e[i] - (axis === i ? 0 : b)));
  function tri(a, b, c) {
    const normal = vec(b)
      .sub(vec(a))
      .cross(vec(c).sub(vec(a)));
    if (normal.dot(vec(a)) > 0) p.push(...a, ...b, ...c);
    else p.push(...a, ...c, ...b);
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1])
      for (const z of [-1, 1]) {
        const s = [x, y, z];
        tri(point(0, s), point(1, s), point(2, s));
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3,
            k = (i + 2) % 3;
          if (s[k] < 0) {
            const t = s.slice();
            t[k] = 1;
            const a = point(i, s),
              b = point(j, s),
              c = point(j, t),
              d = point(i, t);
            tri(a, b, c);
            tri(a, c, d);
          }
        }
      }
  for (let i = 0; i < 3; i++)
    for (const sign of [-1, 1]) {
      const corner = (u, v) => {
        const s = [];
        s[i] = sign;
        s[(i + 1) % 3] = u;
        s[(i + 2) % 3] = v;
        return point(i, s);
      };
      const a = corner(1, 1),
        b = corner(-1, 1),
        c = corner(-1, -1),
        d = corner(1, -1);
      tri(a, b, c);
      tri(a, c, d);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.computeVertexNormals();
  return geo;
}

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function grain(fabric) {
  const tex = paint(256, 256, (g, w, h) => {
    let s = 238;
    const rand = () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) >>> 8) / 16777216;
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = (x + y * w) * 4;
        const v = fabric
          ? 212 + rand() * 24 + 12 * sin(((x - y) * TAU) / 8) + 8 * sin(((x + y) * TAU) / 4)
          : 231 + 24 * rand();
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    if (!fabric) {
      for (let i = 0; i < 140; i++) {
        const x = rand() * w,
          y = rand() * h;
        g.strokeStyle = 'rgba(44,42,40,.13)';
        g.lineWidth = 0.6 * rand();
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + rand() * 11, y + rand() * 4);
        g.stroke();
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

const mat = (roughness, metalness, opts = {}) =>
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness, ...opts });
const light = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
const suit = mat(0.68, 0.1),
  visor = mat(0.22, 0.33);
let alloy, cloth, polymer;
function materials() {
  if (alloy) return;
  const m = grain(false),
    f = grain(true);
  alloy = mat(0.41, 0.44, { map: m, bumpMap: m, bumpScale: 0.00019 });
  polymer = mat(0.64, 0.16, { map: m, bumpMap: m, bumpScale: 0.00033 });
  cloth = mat(0.91, 0.02, { map: f, bumpMap: f, bumpScale: 0.00041 });
}

// Vertex tinting keeps all of a limb's plates, stripes and joints in one draw.
class Parts {
  constructor(parent, base = suit, receive = true) {
    this.g = parent;
    this.base = base;
    this.receive = receive;
    this.bins = new Map();
  }
  part(geo, x, y, z, color, m = this.base, rotation) {
    if (geo.index) geo = geo.toNonIndexed();
    if (rotation) {
      const q = rotation.isQuaternion
        ? rotation
        : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rotation));
      geo.applyQuaternion(q);
    }
    geo.translate(x, y, z);
    const p = geo.attributes.position,
      n = geo.attributes.normal;
    const col = new THREE.Color(color),
      cs = new Float32Array(p.count * 3),
      uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      col.toArray(cs, i * 3);
      if (m.map) {
        const nx = abs(n.getX(i)),
          ny = abs(n.getY(i)),
          nz = abs(n.getZ(i));
        uv[i * 2] = (nx > max(ny, nz) ? p.getZ(i) : p.getX(i)) * 6.8;
        uv[i * 2 + 1] = (ny > max(nx, nz) ? p.getZ(i) : p.getY(i)) * 6.8;
      }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cs, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (!this.bins.has(m)) this.bins.set(m, []);
    this.bins.get(m).push(geo);
  }
  box(x, y, z, w, h, d, color, b = 0, m = this.base, r) {
    this.part(b ? chamfer(w, h, d, b) : new THREE.BoxGeometry(w, h, d), x, y, z, color, m, r);
  }
  cyl(x, y, z, r, l, c, m = this.base, axis = 'z', segments = 14, r2 = r) {
    this.part(
      new THREE.CylinderGeometry(r, r2, l, segments),
      x,
      y,
      z,
      c,
      m,
      axis === 'z' ? [HALF, 0, 0] : axis === 'x' ? [0, 0, -HALF] : undefined,
    );
  }
  between(a, b, w, d, color, cut = 0, m = this.base) {
    const delta = vec(b).sub(vec(a));
    const center = vec(a).lerp(vec(b), 0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      delta.clone().normalize(),
    );
    this.box(center.x, center.y, center.z, w, delta.length(), d, color, cut, m, q);
  }
  flush() {
    for (const [material, geoms] of this.bins) {
      const mesh = new THREE.Mesh(mergeGeometries(geoms, false), material);
      // The large campus shadow map is baked once, before the match.
      mesh.receiveShadow = this.receive && material !== light;
      mesh.castShadow = false;
      this.g.add(mesh);
    }
    this.bins.clear();
  }
}

let flare;
function burst(parent, x, y, z, size) {
  const g = group(parent, x, y, z);
  if (!flare) {
    const map = paint(128, 128, (c, w, h) => {
      const s = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      s.addColorStop(0, '#fff');
      s.addColorStop(0.1, '#fffdce');
      s.addColorStop(0.2, 'rgba(255,184,37,.88)');
      s.addColorStop(0.52, 'rgba(255,133,22,.26)');
      s.addColorStop(1, 'rgba(255,110,0,0)');
      c.fillStyle = s;
      c.fillRect(0, 0, w, h);
    });
    flare = new THREE.SpriteMaterial({
      map,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
  }
  const glow = new THREE.Sprite(flare);
  glow.scale.setScalar(size);
  glow.position.z = -size * 0.08;
  g.add(glow);
  const p = new Parts(g, light, false);
  for (let i = 0; i < 7; i++) {
    const a = (i * TAU) / 7,
      L = size * (0.18 + 0.09 * (i % 3));
    p.part(
      new THREE.ConeGeometry(0.03 * size, L, 5),
      L * 0.5 * cos(a),
      L * 0.5 * sin(a),
      -size * 0.08,
      i % 2 ? 0xfff7ab : 0xffbd43,
      light,
      [0, 0, a - HALF],
    );
  }
  p.part(new THREE.ConeGeometry(size * 0.06, size * 0.48, 7), 0, 0, -size * 0.21, 0xfff3ca, light, [
    -HALF,
    0,
    0,
  ]);
  p.flush();
  g.visible = false;
  return g;
}
function ignite(g, v, time) {
  g.visible = v > 0.045;
  if (g.visible) {
    g.scale.setScalar((0.32 + 0.72 * v) * (1 + 0.17 * sin(time * 629)));
    g.rotation.z = time * 82;
  }
}

const dark = 0x19202b,
  black = 0x0d131c,
  carbon = 0x303741,
  slate = 0x536071,
  chrome = 0x8c9ca9,
  ceramic = 0xd9dfd7;
const azure = 0x058fab,
  ice = 0x76f7ff,
  amber = 0xff9144;
function decal(parent, texture, w, h, x, y, z, angle = 0) {
  const m = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const a = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  a.position.set(x, y, z);
  a.rotation.y = angle;
  parent.add(a);
  return a;
}

function optic(root) {
  const p = new Parts(root, alloy, false);
  p.box(0, -0.071, 0.006, 0.128, 0.033, 0.144, carbon, 0.007);
  p.box(0, -0.058, 0.003, 0.112, 0.026, 0.097, dark, 0.005);
  p.box(0, -0.053, 0.05, 0.086, 0.017, 0.006, slate, 0.002);
  p.box(0, -0.07, 0.079, 0.086, 0.015, 0.006, black, 0.001);
  const bars = group(root);
  const meter = new Parts(bars, light, false);
  for (let i = 0; i < 5; i++) meter.box(-0.028 + i * 0.014, -0.067, 0.0824, 0.01, 0.0035, 0.001, ice);
  meter.flush();
  const rgb = bars.children[0].geometry.attributes.color;
  const n = rgb.count / 5;
  let shown = 5;
  const updateMeter = (ammo) => {
    const count = min(5, max(0, Math.ceil(ammo / 6)));
    if (count === shown) return;
    shown = count;
    const tint = new THREE.Color();
    for (let i = 0; i < 5; i++) {
      tint.setHex(i >= count ? 0x304157 : count === 1 ? 0xff713c : ice);
      for (let j = 0; j < n; j++) tint.toArray(rgb.array, (i * n + j) * 3);
    }
    rgb.needsUpdate = true;
  };
  for (const side of [-1, 1]) {
    p.cyl(0.052 * side, -0.071, 0.079, 0.005, 0.004, black, polymer, 'z', 8);
    p.cyl(0.052 * side, -0.071, 0.082, 0.0028, 0.002, chrome, alloy, 'z', 6);
  }
  const frame = (size, t, z, d, c, m) => {
    const path = [
      [-0.041, -0.047],
      [0.041, -0.047],
      [0.055, -0.031],
      [0.055, 0.027],
      [0.036, 0.046],
      [-0.036, 0.046],
      [-0.055, 0.027],
      [-0.055, -0.031],
      [-0.041, -0.047],
    ];
    for (let i = 0; i < 8; i++) {
      const a = path[i],
        b = path[i + 1];
      const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
      p.box(
        ((a[0] + b[0]) * size) / 2,
        ((a[1] + b[1]) * size) / 2,
        z,
        Math.hypot(b[0] - a[0], b[1] - a[1]) * size + t * 0.46,
        t,
        d,
        c,
        min(0.0018, t * 0.32),
        m,
        [0, 0, angle],
      );
    }
  };
  frame(1, 0.014, -0.004, 0.08, carbon, alloy);
  frame(1.077, 0.01, -0.036, 0.018, slate, alloy);
  frame(0.912, 0.007, 0.002, 0.069, black, polymer);
  frame(1.034, 0.014, 0.033, 0.015, slate, alloy);
  frame(0.999, 0.013, 0.041, 0.006, dark, polymer);
  frame(0.901, 0.002, 0.043, 0.002, 0x778d94, alloy);
  for (const i of [-1, 1]) {
    p.box(i * 0.06, -0.025, 0.001, 0.023, 0.046, 0.094, dark, 0.007, polymer);
    p.box(i * 0.066, -0.024, 0.003, 0.016, 0.029, 0.084, carbon, 0.003);
    p.box(i * 0.06, -0.025, 0.049, 0.012, 0.026, 0.004, slate, 0.001);
    p.cyl(i * 0.06, -0.027, 0.052, 0.004, 0.003, black, alloy, 'z', 8);
    p.cyl(i * 0.06, -0.027, 0.054, 0.002, 0.002, chrome, alloy, 'z', 6);
    p.box(i * 0.057, 0.006, 0.044, 0.003, 0.012, 0.001, ice, 0, light);
    for (let j = 0; j < 4; j++)
      p.box(i * 0.074, -0.024, -0.021 + j * 0.014, 0.002, 0.018, 0.005, black, 0.0009);
  }
  p.cyl(-0.075, -0.015, -0.013, 0.018, 0.009, black, polymer, 'x', 20);
  p.cyl(-0.081, -0.015, -0.013, 0.015, 0.008, slate, alloy, 'x', 16);
  p.cyl(-0.086, -0.015, -0.013, 0.01, 0.003, dark, polymer, 'x');
  p.box(-0.088, -0.015, -0.013, 0.001, 0.011, 0.002, amber, 0, light);
  p.flush();
  const glass = paint(128, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, h, w, h * 0.1);
    g.addColorStop(0, 'rgba(49,196,212,.27)');
    g.addColorStop(0.45, 'rgba(50,124,151,.065)');
    g.addColorStop(0.75, 'rgba(109,212,238,.15)');
    g.addColorStop(1, 'rgba(223,243,250,.31)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const plate = decal(root, glass, 0.103, 0.084, 0, 0, 0.01);
  plate.renderOrder = 1;
  const target = paint(256, 256, (c, w, h) => {
    c.translate(w / 2, h / 2);
    c.shadowColor = '#ff3212';
    c.shadowBlur = 12;
    c.lineWidth = 7;
    c.strokeStyle = '#ff4625';
    c.fillStyle = '#ff3616';
    for (let i = 0; i < 4; i++) {
      c.rotate(HALF);
      c.beginPath();
      c.arc(0, 0, 68, 0.21, HALF - 0.21);
      c.stroke();
      c.fillRect(79, -3, 33, 6);
    }
    c.beginPath();
    c.arc(0, 0, 12, 0, TAU);
    c.fill();
    c.fillStyle = '#fff3ba';
    c.beginPath();
    c.arc(0, 0, 5.5, 0, TAU);
    c.fill();
  });
  const dot = decal(root, target, 0.026, 0.026, 0, 0, 0.024);
  dot.renderOrder = 2;
  return { dot, updateMeter };
}

function chassis(root) {
  const p = new Parts(root, alloy, false);
  // Upper shell and split cheek plates
  p.box(0, -0.156, -0.015, 0.121, 0.119, 0.406, carbon, 0.018);
  p.box(0, -0.111, -0.02, 0.127, 0.06, 0.431, slate, 0.012);
  p.box(0, -0.128, -0.042, 0.131, 0.006, 0.383, black, 0.002);
  p.box(0, -0.211, -0.038, 0.107, 0.046, 0.278, dark, 0.012, polymer);
  p.box(0, -0.124, 0.183, 0.125, 0.063, 0.076, black, 0.009, polymer);
  p.box(0, -0.166, 0.254, 0.104, 0.112, 0.189, dark, 0.015, polymer);
  p.box(0, -0.119, 0.242, 0.106, 0.057, 0.165, carbon, 0.011, polymer);
  p.box(0, -0.153, 0.098, 0.136, 0.092, 0.033, dark, 0.005);
  p.box(0, -0.121, 0.11, 0.128, 0.057, 0.021, azure, 0.006);
  p.box(0, -0.127, 0.126, 0.124, 0.059, 0.009, black, 0.002);
  p.box(0, -0.087, 0.004, 0.083, 0.027, 0.505, dark, 0.006);
  for (let i = 0; i < 22; i++) {
    const z = -0.255 + i * 0.021;
    if (z > -0.07 && z < 0.075) continue;
    p.box(0, -0.08, z, 0.094, 0.017, 0.014, i % 5 === 0 ? slate : carbon, 0.003);
    p.box(0, -0.071, z, 0.042, 0.002, 0.008, dark, 0.0006);
  }
  p.box(0, -0.165, -0.326, 0.114, 0.116, 0.262, dark, 0.014);
  p.box(0, -0.109, -0.333, 0.109, 0.05, 0.256, carbon, 0.009);
  p.box(0, -0.158, -0.23, 0.142, 0.142, 0.043, slate, 0.012);
  p.box(0, -0.153, -0.236, 0.145, 0.141, 0.014, azure, 0.013);
  p.box(0, -0.157, -0.449, 0.106, 0.124, 0.036, slate, 0.009);
  p.box(0, -0.16, -0.451, 0.11, 0.126, 0.012, dark, 0.009);
  p.cyl(0, -0.147, -0.506, 0.041, 0.151, black);
  p.cyl(0, -0.147, -0.494, 0.048, 0.059, carbon);
  for (let i = 0; i < 6; i++) p.cyl(0, -0.147, -0.485 - i * 0.009, 0.049, 0.004, slate);
  p.cyl(0, -0.147, -0.539, 0.045, 0.009, azure);
  p.cyl(0, -0.147, -0.593, 0.053, 0.091, carbon, alloy, 'z', 10);
  p.cyl(0, -0.147, -0.628, 0.057, 0.025, dark, alloy, 'z', 10);
  p.cyl(0, -0.147, -0.614, 0.054, 0.005, chrome, alloy, 'z', 10);
  p.box(0, -0.112, -0.409, 0.078, 0.035, 0.054, black, 0.006);
  for (const s of [-1, 1]) {
    const fastener = (x, y, z) => {
      p.cyl(s * x, y, z, 0.008, 0.006, black, polymer, 'x', 10);
      p.cyl(s * (x + 0.002), y, z, 0.0053, 0.004, chrome, alloy, 'x', 8);
      p.cyl(s * (x + 0.004), y, z, 0.0029, 0.001, dark, alloy, 'x', 6);
    };
    p.box(s * 0.061, -0.161, -0.078, 0.018, 0.052, 0.235, slate, 0.006);
    p.box(s * 0.07, -0.164, -0.08, 0.006, 0.039, 0.181, carbon, 0.003);
    p.box(s * 0.074, -0.163, -0.084, 0.005, 0.029, 0.165, dark, 0.002, polymer);
    p.box(s * 0.062, -0.111, -0.082, 0.008, 0.028, 0.234, dark, 0.003);
    p.box(s * 0.066, -0.109, -0.089, 0.006, 0.017, 0.15, black, 0.0025);
    for (let i = 0; i < 7; i++) {
      p.box(
        s * 0.069,
        -0.109,
        -0.15 + i * 0.018,
        0.002,
        0.007,
        0.014,
        i === 6 ? azure : ice,
        0.0008,
        light,
        [-0.28, 0, 0],
      );
    }
    p.box(s * 0.063, -0.11, 0.049, 0.012, 0.038, 0.091, azure, 0.004);
    p.box(s * 0.064, -0.151, 0.066, 0.015, 0.061, 0.047, azure, 0.005);
    p.box(s * 0.068, -0.111, 0.052, 0.008, 0.022, 0.053, carbon, 0.004);
    fastener(0.073, -0.112, 0.036);
    fastener(0.073, -0.112, 0.065);
    fastener(0.071, -0.161, 0.017);
    fastener(0.067, -0.159, -0.186);
    p.cyl(s * 0.073, -0.157, -0.226, 0.012, 0.008, dark, polymer, 'x', 12);
    p.cyl(s * 0.078, -0.157, -0.226, 0.006, 0.005, chrome, alloy, 'x', 6);
    p.box(s * 0.057, -0.156, -0.336, 0.011, 0.075, 0.164, slate, 0.005);
    for (let j = 0; j < 6; j++) {
      p.box(s * 0.055, -0.108, -0.278 - j * 0.026, 0.01, 0.029, 0.016, black, 0.004, polymer, [-0.3, 0, 0]);
      p.box(s * 0.062, -0.159, -0.278 - j * 0.026, 0.009, 0.054, 0.015, dark, 0.003);
    }
    p.box(s * 0.054, -0.184, -0.337, 0.015, 0.009, 0.156, black, 0.002);
    p.box(s * 0.064, -0.203, -0.064, 0.005, 0.007, 0.096, azure, 0.001);
    p.box(s * 0.056, -0.145, -0.585, 0.003, 0.031, 0.043, black, 0.001);
    p.box(s * 0.055, -0.093, -0.423, 0.013, 0.041, 0.026, slate, 0.003);
    p.box(s * 0.055, -0.08, -0.409, 0.008, 0.009, 0.002, amber, 0.001, light);
  }
  p.box(0, -0.249, -0.103, 0.105, 0.085, 0.123, dark, 0.012, polymer, [-0.13, 0, 0]);
  p.box(0, -0.283, 0.064, 0.091, 0.157, 0.084, black, 0.015, polymer, [-0.19, 0, 0]);
  p.box(0, -0.109, 0.144, 0.066, 0.034, 0.037, carbon, 0.005);
  p.box(0, -0.084, 0.141, 0.063, 0.016, 0.038, dark, 0.003);
  p.box(0, -0.075, 0.141, 0.046, 0.002, 0.011, azure, 0.001);
  p.flush();
  const brand = paint(640, 120, (c, w, h) => {
    c.fillStyle = '#63e7ee';
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      const x = 9 + i * 37;
      c.moveTo(x, 96);
      c.lineTo(x + 38, 24);
      c.lineTo(x + 67, 24);
      c.lineTo(x + 29, 96);
      c.fill();
    }
    c.fillStyle = '#e6e8e3';
    c.font = 'italic 900 82px Arial,sans-serif';
    c.fillText('AXIS', 164, 92);
    c.fillStyle = '#919fae';
    c.font = 'bold 39px monospace';
    c.fillText('PULSE  03', 398, 63);
    for (let i = 0; i < 36; i++) c.fillRect(399 + i * 5.7, 78, i % 3 === 0 ? 4 : 2, 14);
  });
  decal(root, brand, 0.146, 0.027, -0.0767, -0.163, -0.084, -HALF);
  const label = paint(256, 72, (c) => {
    c.fillStyle = '#ffb568';
    c.beginPath();
    c.moveTo(8, 64);
    c.lineTo(36, 6);
    c.lineTo(64, 64);
    c.fill();
    c.font = '900 40px Arial';
    c.fillStyle = '#151d28';
    c.fillText('!', 30, 58);
    c.fillStyle = '#f1f2ed';
    c.font = '700 26px monospace';
    c.fillText('HIGH FLUX', 86, 33);
    for (let i = 0; i < 24; i++) c.fillRect(86 + i * 6, 43, i % 4 ? 3 : 5, 15);
  });
  decal(root, label, 0.1, 0.028, -0.0542, -0.252, -0.102, -HALF).rotation.z = 0.13;
}

function gloves(root) {
  const hand = group(root, -0.049, -0.224, -0.338);
  const p = new Parts(hand, cloth, false);
  // Support glove and cuff
  p.between([-0.244, -0.274, 0.363], [-0.055, -0.041, 0.068], 0.136, 0.132, slate, 0.029);
  p.between([-0.233, -0.217, 0.318], [-0.143, -0.107, 0.191], 0.145, 0.141, carbon, 0.028);
  const elbow = vec([-0.143, -0.107, 0.191]),
    wrist = vec([-0.087, -0.039, 0.085]);
  const direction = wrist.clone().sub(elbow).normalize();
  const cuffQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const cuff = (center, r, l, c, m = cloth) => {
    const pos = elbow.clone().lerp(wrist, center);
    const mesh = new THREE.CylinderGeometry(r, r, l, 10, 1, false, Math.PI * 0.1).toNonIndexed();
    mesh.computeVertexNormals();
    p.part(mesh, pos.x, pos.y, pos.z, c, m, cuffQ);
  };
  cuff(0.48, 0.084, 0.15, dark);
  cuff(0.238, 0.085, 0.009, azure, polymer);
  cuff(0.59, 0.086, 0.023, black, polymer);
  p.box(-0.074, -0.021, 0.095, 0.109, 0.095, 0.106, carbon, 0.018, cloth, [0.33, -0.42, 0.25]);
  p.box(-0.091, 0.018, 0.109, 0.096, 0.037, 0.078, dark, 0.009, polymer, [0.38, -0.42, 0.18]);
  p.box(-0.092, 0.035, 0.101, 0.068, 0.012, 0.051, slate, 0.004, alloy, [0.38, -0.42, 0.18]);
  p.box(-0.094, 0.041, 0.097, 0.051, 0.008, 0.035, black, 0.003, polymer, [0.38, -0.42, 0.18]);
  for (let j = 0; j < 3; j++)
    p.box(
      -0.105 + 0.01 * j,
      0.047,
      0.098 + 0.004 * j,
      0.006,
      0.002,
      0.022,
      ice,
      0.0005,
      light,
      [0.38, -0.42, 0.18],
    );
  p.box(0.007, -0.032, 0.013, 0.138, 0.081, 0.151, carbon, 0.018, cloth, [0.03, 0, 0.22]);
  p.box(-0.025, 0.006, 0.021, 0.058, 0.102, 0.116, dark, 0.014, cloth, [0.25, -0.03, 0.19]);
  p.between([-0.03, 0.012, 0.038], [-0.043, 0.074, 0.009], 0.051, 0.05, carbon, 0.011);
  p.between([-0.043, 0.054, 0.018], [-0.032, 0.088, -0.049], 0.045, 0.046, slate, 0.011);
  p.box(-0.035, 0.084, -0.045, 0.042, 0.041, 0.043, dark, 0.011, polymer, [-0.26, 0, 0]);
  for (let i = 0; i < 4; i++) {
    const z = -0.057 + i * 0.034;
    p.box(0.058, -0.037, z, 0.127, 0.051, 0.031, dark, 0.009, cloth, [0, 0.045, 0.15]);
    p.box(0.117, -0.006, z, 0.041, 0.064, 0.03, carbon, 0.008, cloth, [0, 0, 0.13]);
    p.box(0.114, 0.029, z, 0.036, 0.051, 0.03, black, 0.009, polymer, [0.03, 0, 0.22]);
    p.box(-0.016, -0.029, z, 0.033, 0.041, 0.028, black, 0.007, polymer);
  }
  p.flush();
  const right = new Parts(root, cloth, false);
  right.box(0.065, -0.281, 0.071, 0.103, 0.128, 0.144, carbon, 0.021, cloth, [-0.26, 0, 0.22]);
  right.between([0.208, -0.434, 0.318], [0.086, -0.278, 0.113], 0.146, 0.133, dark, 0.024);
  for (let i = 0; i < 4; i++)
    right.box(-0.012, -0.236 - i * 0.033, 0.024, 0.093, 0.031, 0.047, dark, 0.008);
  right.flush();
  return hand;
}

export function createViewModel(scene, camera) {
  materials();
  const root = group(scene);
  chassis(root);
  const { dot, updateMeter } = optic(root);
  const hand = gloves(root);
  const cell = group(root, 0, -0.282, -0.102);
  const c = new Parts(cell, polymer, false);
  c.box(0, -0.075, 0, 0.086, 0.191, 0.106, carbon, 0.011);
  c.box(0, -0.15, 0, 0.098, 0.03, 0.118, dark, 0.006);
  c.box(0, -0.123, 0, 0.089, 0.012, 0.109, azure, 0.003);
  for (let i = 0; i < 3; i++) c.box(-0.044, -0.05, -0.027 + i * 0.027, 0.005, 0.097, 0.012, dark, 0.002);
  c.flush();
  const muzzle = burst(root, 0, -0.147, -0.65, 0.41);
  const pulse = new THREE.PointLight(0xffa346, 0, 1.7);
  pulse.position.set(-0.08, -0.03, -0.685);
  root.add(pulse);
  let step = 0;
  return {
    muzzle,
    root,
    update({
      time = 0,
      dt = 0,
      ads = 0,
      kick = 0,
      reload = 0,
      sprint = 0,
      move = 0,
      crouch = 0,
      air = 0,
      swayX = 0,
      swayY = 0,
      flash = 0,
      ammo = 30,
    } = {}) {
      updateMeter(ammo);
      const hip = 1 - ads,
        run = sprint * hip;
      step += dt * (8 + 5 * run) * move;
      const bob = move * sin(step),
        bounce = move * sin(step * 2 - 0.7);
      const tilt = ease(0, 0.26, reload) - ease(0.74, 1, reload);
      const drop = ease(0.18, 0.44, reload) - ease(0.47, 0.73, reload);
      const seat = ease(0.63, 0.71, reload) - ease(0.71, 0.84, reload);
      const drift = sin(time * 1.81) * 0.0023;
      root.position.set(
        hip * (0.17 + 0.011 * bob + 0.018 * swayX + drift - 0.061 * run) - 0.025 * tilt,
        hip *
          (-0.065 +
            (0.006 + run * 0.003) * bounce -
            0.017 * swayY +
            drift -
            0.037 * run -
            0.027 * air +
            0.009 * crouch) +
          0.051 * tilt +
          0.014 * seat +
          0.003 * kick * hip,
        -0.332 - 0.149 * hip + 0.048 * kick - 0.074 * tilt + 0.013 * run + 0.004 * bounce * hip,
      );
      root.rotation.order = 'YXZ';
      root.rotation.set(
        hip * (0.103 + 0.017 * swayY - 0.21 * run + 0.012 * bounce) +
          0.137 * tilt +
          0.052 * kick -
          0.054 * seat,
        hip * (0.15 - 0.03 * swayX + 0.61 * run - 0.016 * bob) + 0.57 * tilt,
        hip * (-0.041 - 0.018 * bob + 0.031 * swayX - 0.29 * run) - 0.67 * tilt - 0.018 * kick,
      );
      const reach = ease(0.1, 0.22, reload) - ease(0.7, 0.81, reload);
      hand.position.set(
        -0.049 - 0.021 * drop,
        -0.224 - 0.177 * reach - 0.31 * drop,
        -0.338 + 0.211 * reach - 0.064 * drop,
      );
      hand.rotation.set(-0.12 * reach, -0.11 * drop, 0.17 * reach);
      cell.position.set(-0.021 * drop, -0.282 - 0.307 * drop, -0.102 - 0.069 * drop);
      cell.rotation.set(0.13 + 0.18 * drop, 0, -0.18 * drop);
      dot.material.opacity = ease(0.42, 0.91, ads);
      dot.visible = dot.material.opacity > 0.005;
      pulse.intensity = 0.23 * flash;
      ignite(muzzle, flash, time);
      root.updateMatrixWorld();
    },
  };
}

function leg(base, s, color) {
  const thigh = group(base, s * 0.129, 0, 0);
  const shin = group(thigh, 0, -0.415, 0);
  const shoe = group(shin, 0, -0.424, 0);
  const p = new Parts(thigh);
  p.box(0, -0.178, 0, 0.197, 0.36, 0.213, carbon, 0.039);
  p.box(s * 0.026, -0.156, -0.059, 0.19, 0.211, 0.151, dark, 0.024);
  p.box(s * 0.038, -0.161, -0.069, 0.193, 0.127, 0.143, color, 0.019);
  p.box(0, -0.286, 0, 0.204, 0.046, 0.215, black, 0.012);
  p.box(0, -0.371, 0, 0.161, 0.143, 0.171, black, 0.029);
  p.flush();
  const k = new Parts(shin);
  k.box(0, -0.176, 0.006, 0.168, 0.363, 0.182, dark, 0.032);
  k.box(0, -0.028, -0.061, 0.19, 0.184, 0.143, slate, 0.029);
  k.box(0, -0.035, -0.12, 0.16, 0.095, 0.054, carbon, 0.018);
  k.box(0, -0.193, -0.066, 0.142, 0.195, 0.063, slate, 0.019);
  k.box(0, -0.155, -0.093, 0.121, 0.028, 0.021, color);
  k.box(0, -0.329, 0, 0.17, 0.113, 0.179, black, 0.019);
  k.flush();
  const f = new Parts(shoe);
  f.box(0, 0.006, -0.043, 0.18, 0.129, 0.283, dark, 0.026);
  f.box(0, -0.056, -0.042, 0.19, 0.048, 0.291, black, 0.013);
  f.box(0, 0.012, -0.132, 0.181, 0.084, 0.126, carbon, 0.024);
  f.flush();
  return { thigh, shin, shoe, s };
}

function helmet(base, color, glow, trim) {
  const node = group(base, 0, 0.776, -0.023);
  const h = new Parts(node);
  h.box(0, 0.014, 0, 0.327, 0.335, 0.344, dark, 0.073);
  h.box(0, 0.104, 0.009, 0.34, 0.173, 0.374, color, 0.056);
  h.box(0, 0.159, 0.012, 0.161, 0.077, 0.287, carbon, 0.022);
  h.box(0, 0.184, -0.013, 0.054, 0.03, 0.217, trim, 0.007);
  h.box(0, 0.062, -0.157, 0.304, 0.066, 0.109, carbon, 0.019);
  h.box(0, -0.069, -0.106, 0.219, 0.193, 0.202, carbon, 0.039);
  h.box(0, -0.098, -0.187, 0.153, 0.099, 0.064, dark, 0.023);
  for (let j = 0; j < 3; j++) h.box(0, -0.121 + 0.023 * j, -0.219, 0.095, 0.01, 0.006, black);
  h.box(0, -0.003, -0.14, 0.313, 0.117, 0.15, black, 0.036, visor);
  h.box(0, -0.005, -0.186, 0.255, 0.057, 0.061, 0x2b3f50, 0.016, visor);
  for (const s of [-1, 1]) {
    h.box(s * 0.158, -0.018, 0.006, 0.068, 0.185, 0.146, slate, 0.02);
    h.cyl(s * 0.193, -0.012, -0.008, 0.052, 0.025, black, suit, 'x', 10);
    h.cyl(s * 0.208, -0.012, -0.008, 0.036, 0.012, color, suit, 'x', 10);
    h.box(s * 0.113, -0.082, -0.14, 0.043, 0.115, 0.102, color, 0.012, suit, [-0.46, 0, -0.25 * s]);
    h.box(s * 0.069, 0.001, -0.216, 0.14, 0.024, 0.015, glow, 0.004, light, [0, 0, 0.13 * s]);
  }
  h.box(0, 0.049, 0.189, 0.155, 0.023, 0.018, glow, 0.005, light);
  h.flush();
  return node;
}

function chest(base, color, glow, trim, index) {
  const p = new Parts(base);
  p.box(0, 0.02, 0, 0.439, 0.187, 0.306, dark, 0.046);
  p.box(0, 0.12, 0, 0.431, 0.085, 0.335, black, 0.018);
  p.box(0, 0.12, -0.16, 0.109, 0.08, 0.038, slate, 0.012);
  for (const s of [-1, 1]) {
    p.box(s * 0.181, 0.107, -0.064, 0.125, 0.126, 0.258, carbon, 0.019);
    p.box(s * 0.183, 0.115, -0.1, 0.131, 0.036, 0.242, slate, 0.007);
  }
  p.flush();
  const node = group(base, 0, 0.13, 0);
  const c = new Parts(node);
  c.box(0, 0.193, 0, 0.434, 0.411, 0.296, carbon, 0.072);
  c.box(0, 0.342, 0, 0.545, 0.268, 0.353, color, 0.058);
  c.box(0, 0.493, 0, 0.194, 0.15, 0.188, black, 0.03);
  c.box(0, 0.304, -0.151, 0.404, 0.273, 0.129, dark, 0.031);
  c.box(0, 0.374, -0.19, 0.344, 0.121, 0.062, color, 0.02);
  for (const s of [-1, 1]) {
    c.box(s * 0.084, 0.346, -0.229, 0.175, 0.033, 0.015, trim, 0.004, suit, [0, 0, 0.29 * s]);
    c.box(s * 0.181, 0.329, -0.152, 0.061, 0.312, 0.105, carbon, 0.013);
    c.box(s * 0.18, 0.304, -0.201, 0.063, 0.075, 0.035, slate, 0.009);
    c.box(s * 0.237, 0.288, 0.038, 0.099, 0.265, 0.283, dark, 0.017);
    c.box(s * 0.164, 0.382, 0.172, 0.081, 0.19, 0.095, black, 0.02);
    c.box(s * 0.115, 0.473, -0.041, 0.082, 0.036, 0.199, trim, 0.012);
  }
  for (let i = -1; i <= 1; i++) {
    c.box(i * 0.109, 0.173, -0.167, 0.1, 0.173, 0.096, slate, 0.013);
    c.box(i * 0.109, 0.192, -0.173, 0.104, 0.067, 0.099, dark, 0.006);
  }
  c.box(0, 0.276, 0.189, 0.357, 0.39, 0.176, dark, 0.035);
  c.box(0, 0.307, 0.247, 0.321, 0.291, 0.098, color, 0.029);
  c.box(0, 0.3, 0.294, 0.167, 0.211, 0.023, carbon, 0.008);
  for (let i = 0; i < 3; i++) c.box(0, 0.255 + 0.041 * i, 0.306, 0.109, 0.021, 0.009, glow, 0.003, light);
  c.box(0, 0.162, 0.276, 0.24, 0.034, 0.019, trim, 0.005);
  if (index % 2) c.cyl(-0.148, 0.485, 0.185, 0.015, 0.298, carbon, suit, 'y', 7);
  c.flush();
  return node;
}

function arms(node, color, glow, trim) {
  const p = new Parts(node);
  for (const s of [-1, 1]) {
    const elbow = s > 0 ? [0.354, -0.251, -0.081] : [-0.32, -0.253, -0.251];
    const hand = s > 0 ? [0.103, -0.138, -0.296] : [0.029, -0.103, -0.557];
    p.between([s * 0.285, 0.032, -0.018], elbow, 0.145, 0.151, carbon, 0.025);
    p.box(s * 0.305, -0.05, -0.052, 0.187, 0.209, 0.223, color, 0.039, suit, [0.26, 0, 0.255 * s]);
    p.box(s * 0.314, -0.082, -0.061, 0.193, 0.046, 0.23, trim, 0.007, suit, [0.26, 0, 0.255 * s]);
    p.box(...elbow, 0.176, 0.164, 0.161, black, 0.031);
    p.between(elbow, hand, 0.145, 0.164, slate, 0.024);
    const mid = vec(elbow).lerp(vec(hand), 0.61);
    p.between(vec(elbow).lerp(vec(hand), 0.35).toArray(), mid.toArray(), 0.156, 0.172, color, 0.015);
    p.box(...hand, 0.153, 0.133, 0.175, dark, 0.029);
  }
  p.box(0.102, -0.033, -0.318, 0.137, 0.134, 0.594, dark, 0.027);
  p.box(0.102, -0.051, -0.14, 0.111, 0.126, 0.227, carbon, 0.019);
  p.box(0.102, -0.027, -0.458, 0.151, 0.085, 0.255, slate, 0.017);
  p.box(0.102, 0.026, -0.413, 0.115, 0.034, 0.317, black, 0.008);
  p.box(0.102, 0.059, -0.312, 0.095, 0.078, 0.135, carbon, 0.017);
  p.box(0.102, 0.056, -0.384, 0.057, 0.042, 0.018, black, 0.008);
  p.box(0.102, -0.158, -0.409, 0.096, 0.191, 0.13, dark, 0.017, suit, [0.16, 0, 0]);
  p.box(0.102, -0.173, -0.413, 0.102, 0.045, 0.135, color, 0.009, suit, [0.16, 0, 0]);
  p.cyl(0.102, -0.031, -0.674, 0.041, 0.212, carbon, suit, 'z', 10);
  p.cyl(0.102, -0.031, -0.732, 0.053, 0.085, black, suit, 'z', 10);
  p.cyl(0.102, -0.031, -0.772, 0.043, 0.019, glow, light, 'z', 10);
  for (let i = 0; i < 3; i++) p.box(0.102, -0.022, -0.584 + i * 0.048, 0.158, 0.017, 0.023, glow, 0, light);
  p.flush();
  return burst(node, 0.102, -0.031, -0.79, 0.63);
}

let contactGeometry, contactMaterial;
function contactShadow(parent) {
  if (!contactGeometry) {
    contactGeometry = new THREE.PlaneGeometry(1.14, 1.14);
    contactGeometry.rotateX(-HALF);
    const map = paint(64, 64, (c, w, h) => {
      const r = w / 2;
      const ink = c.createRadialGradient(r, r, 0, r, r, r);
      ink.addColorStop(0, 'rgba(10,14,20,.62)');
      ink.addColorStop(0.36, 'rgba(10,14,20,.42)');
      ink.addColorStop(0.74, 'rgba(10,14,20,.11)');
      ink.addColorStop(1, 'rgba(10,14,20,0)');
      c.fillStyle = ink;
      c.fillRect(0, 0, w, h);
    });
    contactMaterial = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }
  const mark = new THREE.Mesh(contactGeometry, contactMaterial);
  mark.position.y = 0.017;
  parent.add(mark);
  return mark;
}

export function createBotModel(team, index = 0) {
  const color = team === 0 ? 0x0784d1 : 0xeb321a;
  const glow = team === 0 ? 0x64f6ff : 0xffb049;
  const trim = team === 0 ? 0xcefbff : 0xffaf65;
  const root = new THREE.Group();
  const pivot = group(root),
    hip = group(pivot, 0, 0.91, 0);
  const contact = contactShadow(root);
  const legs = [leg(hip, -1, color), leg(hip, 1, color)];
  const torso = chest(hip, color, glow, trim, index);
  const head = helmet(hip, color, glow, trim);
  const shoulders = group(hip, 0, 0.493, -0.041);
  const muzzle = arms(shoulders, color, glow, trim);
  let stride = index * 2.4;
  return {
    root,
    muzzle,
    update({ time = 0, dt = 0, move = 0, crouch = 0, aimPitch = 0, flash = 0, dead = 0 } = {}) {
      const fall = ease(0, 0.91, dead);
      const side = index & 1 ? 1 : -1;
      const speed = move * (1 - fall);
      stride += dt * speed * 11.9;
      const phase = sin(stride),
        lift = cos(stride),
        breath = sin(time * 3.1 + index);
      const height = 0.91 - 0.48 * crouch - (0.036 + 0.038 * abs(phase)) * speed + 0.004 * breath;
      hip.position.set(0.021 * speed * phase, height, 0.073 * crouch);
      pivot.rotation.set(fall * 1.46, fall * 0.28, fall * 0.42 * side);
      pivot.position.y = fall * 0.139 + 0.07 * sin(fall * Math.PI);
      contact.position.z = -0.034 + 0.076 * crouch + 0.69 * fall;
      contact.scale.set(1 + 0.22 * crouch, 1, 0.98 + 0.23 * speed + 1.32 * fall);
      // Solve the two-bone gait from alternating stance and swing feet.
      for (const { thigh, shin, shoe, s } of legs) {
        const offset = s * ((0.097 + 0.053 * crouch) * (1 - speed) + phase * 0.302 * speed);
        const spread = 0.05 + 0.174 * crouch;
        const distance = (height - 0.08 - max(0, -s * lift) * 0.164 * speed) / cos(spread);
        const bend = Math.acos(min(0.999, Math.hypot(distance, offset) / 0.839));
        thigh.rotation.set(bend - Math.atan2(offset, distance) - fall * 0.26, 0, s * spread);
        shin.rotation.x = -2 * bend + 0.16 * fall;
        shoe.rotation.x = -(shin.rotation.x + thigh.rotation.x) + 0.13 * speed * max(0, -s * lift);
        shoe.rotation.y = -s * 0.102;
        shoe.rotation.z = -s * spread;
      }
      torso.rotation.set(
        -0.061 - 0.132 * crouch - 0.071 * speed,
        0.072 * phase * speed,
        -0.042 * phase * speed,
      );
      shoulders.rotation.set(
        aimPitch + 0.025 * breath + 0.017 * speed * lift + 0.053 * flash - 0.73 * fall,
        0.031 * phase * speed,
        0.058 * phase * speed,
      );
      shoulders.position.z = -0.045 - 0.073 * crouch + 0.054 * flash - 0.023 * speed;
      head.position.z = -0.058 - 0.083 * crouch - 0.034 * speed;
      head.rotation.set(aimPitch * 0.75 + 0.009 * breath, 0.035 * phase * speed, -0.24 * fall * side);
      ignite(muzzle, flash * (1 - fall), time);
    },
  };
}
