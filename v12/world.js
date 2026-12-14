import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
export function rng(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
}
export function canvasMap(w, h, paint, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c);
  if (srgb) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function createWorld(scene) {
  const groups = new Map(),
    blocks = [],
    slopes = [],
    grid = new Map(),
    unit = new T.BoxGeometry(),
    v = new T.Vector3();
  const key = (x, z) => Math.floor(x / 3) * 1024 + Math.floor(z / 3);
  function add(mesh) {
    mesh.updateMatrixWorld(true);
    const m = mesh.material;
    const cast = mesh.userData.cast !== false,
      receive = mesh.userData.receive !== false;
    // Keep the long promenade in sections so frustum culling can discard
    // whole blocks of the campus behind the camera.
    const zone =
      mesh.position.x > 70 ? 'h' : mesh.position.z < 52 ? 'w' : mesh.position.z < 160 ? 'c' : 'e';
    const tag = m.id + '-' + cast + receive + zone;
    if (!groups.has(tag)) groups.set(tag, { list: [], m, cast, receive });
    const geo = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (!geo.attributes.normal) geo.computeVertexNormals();
    if (!geo.attributes.uv)
      geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    for (let a in geo.attributes)
      if (!['position', 'normal', 'uv'].includes(a) && !(a === 'color' && m.vertexColors))
        geo.deleteAttribute(a);
    geo.applyMatrix4(mesh.matrixWorld);
    groups.get(tag).list.push(geo);
  }
  function finish() {
    for (let { list, m, cast, receive } of groups.values()) {
      const obj = new T.Mesh(mergeGeometries(list), m);
      obj.castShadow = cast;
      obj.receiveShadow = receive;
      obj.matrixAutoUpdate = false;
      scene.add(obj);
    }
    groups.clear();
  }
  function solid(x, y, z, w, h, d) {
    const b = {
      x: x - w / 2,
      X: x + w / 2,
      y: y - h / 2,
      Y: y + h / 2,
      z: z - d / 2,
      Z: z + d / 2,
      stamp: 0,
    };
    blocks.push(b);
    for (let i = Math.floor((b.x - 0.48) / 3); i <= Math.floor((b.X + 0.48) / 3); i++)
      for (let j = Math.floor((b.z - 0.48) / 3); j <= Math.floor((b.Z + 0.48) / 3); j++) {
        const k = i * 1024 + j;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(b);
      }
  }
  function box(x, y, z, w, h, d, m, o = {}) {
    let mesh = new T.Mesh(unit, m);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    mesh.rotation.y = o.yaw || 0;
    mesh.userData = o;
    add(mesh);
    if (o.solid !== false) solid(x, y, z, w, h, d);
  }
  const slopeGrid = new Map();
  function ramp(x1, z1, x2, z2, y1, y2, width) {
    const dx = x2 - x1,
      dz = z2 - z1,
      d2 = dx * dx + dz * dz;
    if (!d2) return;
    const span = width / 2 + 0.64;
    const surface = { x1, z1, y1, y2, dx, dz, d2, half: width / 2, len: Math.sqrt(d2) };
    slopes.push(surface);
    for (
      let a = Math.floor((Math.min(x1, x2) - span) / 3);
      a <= Math.floor((Math.max(x1, x2) + span) / 3);
      a++
    )
      for (
        let b = Math.floor((Math.min(z1, z2) - span) / 3);
        b <= Math.floor((Math.max(z1, z2) + span) / 3);
        b++
      ) {
        const k = a * 1024 + b;
        if (!slopeGrid.has(k)) slopeGrid.set(k, []);
        slopeGrid.get(k).push(surface);
      }
  }
  function slope(x, z, r) {
    let top = -1000;
    for (const s of slopeGrid.get(key(x, z)) || empty) {
      const rx = x - s.x1,
        rz = z - s.z1;
      if (Math.abs(rx * s.dz - rz * s.dx) > (s.half + r) * s.len) continue;
      const u = (rx * s.dx + rz * s.dz) / s.d2;
      if (u * s.len < -r || u * s.len > s.len + r) continue;
      top = Math.max(top, s.y1 + (s.y2 - s.y1) * clamp(u + (Math.sign(s.y2 - s.y1) * r) / s.len, 0, 1));
    }
    return top;
  }
  const near = (b, x, z, r) => x + r > b.x && x - r < b.X && z + r > b.z && z - r < b.Z;
  const empty = [];
  const nearby = (x, z) => grid.get(key(x, z)) || empty;
  function floor(x, z, limit, r = 0.36) {
    let h = slope(x, z, r);
    if (h > limit) h = -1000;
    for (const b of nearby(x, z)) if (b.Y <= limit + 0.0001 && b.Y > h && near(b, x, z, r)) h = b.Y;
    return h;
  }
  function blocked(x, y, z, h, r = 0.36) {
    for (const b of nearby(x, z))
      if (b.Y > y + 0.001 && b.y < y + h - 0.001 && near(b, x, z, r)) return true;
    return false;
  }
  // Sample only terrain levels available to a walker on each route.
  // The library forecourt and the sculpture share one continuous terrace.
  const westEdge = -4.6,
    steps = 1.6;
  let highlandBounds = null;
  function setHighlandBounds(test) {
    highlandBounds = test;
  }
  function walkHeight(x, z) {
    const ax = Math.abs(x);
    let base = ax > 36.7 ? (z <= -18.3 ? 2.4 : 0) : z <= westEdge ? 2.4 : 0;
    if (ax < 8.83) base = clamp((steps - z + 0.36) / 6.2, 0, 1) * 2.4;
    else if (ax > 15 && ax <= 36.7 && z < -0.4) base = 2.4;
    if (Math.abs(x - 19) < 1.52 && z > 61.7 && z < 73.6) base = clamp((72.96 - z) / 10.6, 0, 1) * 4.2;
    if (ax <= 16 && z > 247.6) base = clamp((z + 0.36 - 248) / 2.8, 0, 1) * 1.08;
    const s = slope(x, z, 0.36);
    let y = Math.max(s, floor(x, z, base + 0.39));
    return blocked(x, y, z, 1.82) || y < -2 ? -1000 : y;
  }
  function canWalk(x, y, z, X, Y, Z) {
    let n = Math.max(1, Math.ceil(Math.hypot(X - x, Z - z) / 0.27));
    for (let i = 1; i <= n; i++) {
      let u = i / n,
        a = x + (X - x) * u,
        b = z + (Z - z) * u;
      let h = floor(a, b, y + 0.37);
      if (h < y - 0.64 || slope(a, b, 0.36) > y + 0.37 || blocked(a, h, b, 1.82)) return false;
      y = h;
    }
    return Math.abs(Y - y) < 0.4;
  }
  function move(a, vx, vz, dt) {
    const p = a.pos,
      h = 1.84 - a.crouch * 0.48,
      r = 0.355;
    let dx = vx * dt,
      dz = vz * dt,
      step = a.grounded ? 0.365 : 0.045;
    const horizontal = (x, z) => {
      if (a.tour) {
        if (x > 41.6) {
          // The highland path module owns the two connections and the plateaux.
          const entry = x <= 48 && (Math.abs(z + 2) < 3.6 || Math.abs(z - 228) < 3.6);
          if (!entry && highlandBounds && !highlandBounds(x, z)) return false;
        } else if (z < -45.6 || z > 277.6) return false;
      }
      let bottom = floor(x, z, p.y + step, r);
      if (bottom < -500) return false;
      const next = Math.max(bottom, p.y);
      if (blocked(x, next, z, h, r) || slope(x, z, r) > p.y + step) return false;
      p.x = x;
      p.z = z;
      if (next > p.y) {
        p.y = next;
        a.vy = Math.max(0, a.vy);
      }
      return true;
    };
    let x = a.tour ? Math.max(p.x + dx, -41.6) : clamp(p.x + dx, -41.6, 41.6);
    let z = a.tour ? p.z + dz : clamp(p.z + dz, -45.6, 39.6);
    let ox = p.x,
      oz = p.z;
    if (!horizontal(x, z)) {
      horizontal(x, p.z);
      horizontal(p.x, z);
    }
    a.move = clamp(Math.hypot(p.x - ox, p.z - oz) / dt / 5, 0, 1);
    a.vy -= 21 * dt;
    let gy = floor(p.x, p.z, p.y + 0.035, r),
      ny = p.y + a.vy * dt;
    if (a.vy > 0 && blocked(p.x, ny, p.z, h, r)) {
      a.vy = 0;
      ny = p.y;
    }
    if (ny <= gy + (a.grounded && a.vy <= 0 ? 0.39 : 0.001)) {
      p.y = gy;
      a.vy = 0;
      a.grounded = true;
    } else {
      p.y = ny;
      a.grounded = false;
    }
  }
  let stamp = 0;
  function trace(o, d, dist = 140, normal) {
    let dx = 1 / (d.x || 1e-10),
      dy = 1 / (d.y || 1e-10),
      dz = 1 / (d.z || 1e-10),
      best = dist;
    stamp++;
    let ix = Math.floor(o.x / 3),
      iz = Math.floor(o.z / 3);
    const sx = dx > 0 ? 1 : -1,
      sz = dz > 0 ? 1 : -1;
    let nextX = (3 * (ix + (sx > 0 ? 1 : 0)) - o.x) * dx,
      nextZ = (3 * (iz + (sz > 0 ? 1 : 0)) - o.z) * dz;
    for (let f = 0; f < 120; f++) {
      const bucket = grid.get(ix * 1024 + iz);
      if (bucket)
        for (const b of bucket) {
          if (b.stamp === stamp) continue;
          b.stamp = stamp;
          const x = ((dx > 0 ? b.x : b.X) - o.x) * dx,
            X = ((dx > 0 ? b.X : b.x) - o.x) * dx;
          const z = ((dz > 0 ? b.z : b.Z) - o.z) * dz,
            Z = ((dz > 0 ? b.Z : b.z) - o.z) * dz;
          const y = ((dy > 0 ? b.y : b.Y) - o.y) * dy,
            Y = ((dy > 0 ? b.Y : b.y) - o.y) * dy;
          const t = Math.max(x, y, z);
          if (t < 0.001 || t > best || t > Math.min(X, Y, Z)) continue;
          best = t;
          if (normal) normal.set(t === x ? -sx : 0, t === y ? -Math.sign(dy) : 0, t === z ? -sz : 0);
        }
      if (Math.min(nextX, nextZ) > best) break;
      if (nextX < nextZ) {
        ix += sx;
        nextX += 3 * Math.abs(dx);
      } else {
        iz += sz;
        nextZ += 3 * Math.abs(dz);
      }
    }
    // The sloping decks have finite width and use the same endpoints as
    // walking physics. Intersect the sloped face before accepting a hit.
    for (const s of slopes) {
      const gx = (s.dx * (s.y2 - s.y1)) / s.d2,
        gz = (s.dz * (s.y2 - s.y1)) / s.d2;
      const denom = d.y - d.x * gx - d.z * gz;
      if (Math.abs(denom) < 1e-7) continue;
      const t = (s.y1 + gx * (o.x - s.x1) + gz * (o.z - s.z1) - o.y) / denom;
      if (t < 0.001 || t >= best) continue;
      const x = o.x + t * d.x - s.x1,
        z = o.z + t * d.z - s.z1;
      const u = x * s.dx + z * s.dz;
      if (u < 0 || u > s.d2 || Math.abs(x * s.dz - z * s.dx) > s.half * s.len) continue;
      best = t;
      if (normal)
        normal
          .set(-gx, 1, -gz)
          .normalize()
          .multiplyScalar(denom < 0 ? 1 : -1);
    }
    return best;
  }
  function canSee(a, b) {
    v.subVectors(b, a);
    let dist = v.length();
    v.normalize();
    return trace(a, v, dist) >= dist - 0.01;
  }
  return {
    scene,
    box,
    add,
    solid,
    ramp,
    finish,
    nearby,
    floor,
    blocked,
    walkHeight,
    canWalk,
    canSee,
    trace,
    move,
    slopes,
    blocks,
    setHighlandBounds,
  };
}
