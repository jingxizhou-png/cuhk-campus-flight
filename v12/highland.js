import * as T from 'three';
import { canvasMap, clamp, rng } from './world.js';

// Paths and heights in the game's local metre grid. The switchbacks and
// roadside details are scenic approximations between the campus districts.
const V = T.Vector3,
  pi = Math.PI,
  up = new V(0, 1, 0);
const route = (knots) => knots.map(([x, z, y]) => new V(x, y, z));
const step = 34 / 212;
const uc = route([
  [42, -2, 0],
  [56, -2, 0],
  [56, -43, 64 * step],
  [94, -43, 128 * step],
  [94, -73, 177 * step],
  [114, -73, 34],
]);
const na = route([
  [42, 228, 0],
  [78, 228, 40 * step],
  [78, 274, 92 * step],
  [125, 274, 148 * step],
  [125, 345, 34],
  [157, 345, 34],
]);
function curve(points) {
  const c = new T.CatmullRomCurve3(route(points));
  const line = [c.getPoint(0)];
  for (let i = 0; i < points.length - 1; i++) {
    const count = Math.ceil(c.points[i].distanceTo(c.points[i + 1]) / 6);
    for (let j = 1; j <= count; j++) line.push(c.getPoint((i + j / count) / (points.length - 1)));
  }
  return line;
}
const ramp = curve([
  [56, 1, 0],
  [56, 31, 2.2],
  [66, 63, 5.2],
  [76, 92, 8],
  [79, 124, 11.4],
  [86, 157, 14.7],
  [87, 190, 17.7],
  [102, 207, 20.4],
  [118, 190, 22.7],
  [127, 175, 24],
  [135, 175, 24],
]);
const ridge = curve([
  [132, -34, 34],
  [132, -2, 34],
  [146, 28, 33.4],
  [158, 55, 31.6],
  [161, 92, 29.3],
  [150, 130, 26.6],
  [140, 155, 24.7],
  [140, 168, 24],
  [140, 175, 24],
  [140, 182, 24],
  [140, 190, 24.35],
  [148, 212, 25.6],
  [176, 242, 29.4],
  [190, 261, 31.5],
  [196, 283, 33.25],
  [196, 303, 34],
]);
export const highlandPaths = Object.fromEntries(
  Object.entries({ uc, na, ramp, ridge }).map(([k, p]) => [k, p.map((v) => [v.x, v.z])]),
);
const tiles = [];
function register(a, b, r) {
  const dx = b.x - a.x,
    dz = b.z - a.z;
  tiles.push({
    a,
    b,
    dx,
    dz,
    inv: 1 / (dx * dx + dz * dz),
    r,
    left: Math.min(a.x, b.x) - r,
    right: Math.max(a.x, b.x) + r,
    front: Math.min(a.z, b.z) - r,
    back: Math.max(a.z, b.z) + r,
  });
}
for (const [path, r] of [
  [uc, 3],
  [na, 3],
  [ramp, 2.6],
  [ridge, 5.1],
]) {
  for (let i = 1; i < path.length; i++) register(path[i - 1], path[i], r);
}
function distanceAlong(t, x, z) {
  return clamp(((x - t.a.x) * t.dx + (z - t.a.z) * t.dz) * t.inv, 0, 1);
}
export function isHighland(x, z) {
  if (x < 41.5) return false;
  for (const t of tiles) {
    if (x < t.left || x > t.right || z < t.front || z > t.back) continue;
    const u = distanceAlong(t, x, z),
      dx = x - t.a.x - t.dx * u,
      dz = z - t.a.z - t.dz * u;
    if (dx * dx + dz * dz < (t.r - 0.49) ** 2) return true;
  }
  return false;
}

export function buildHighland(world, trees) {
  const rand = rng(51492),
    rn = (a, b) => a + (b - a) * rand();
  const mix = (a, b, t) => a + (b - a) * t,
    smooth = (a, b, x) => T.MathUtils.smoothstep(x, a, b);
  const add = (geo, mat, p = new V(), cast = true) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.copy(p);
    mesh.userData.cast = cast;
    world.add(mesh);
  };
  const mat = (color, opt = {}) => new T.MeshLambertMaterial({ color, ...opt });
  const grain = (type) => {
    const map = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = { asphalt: '#656564', stone: '#b1aba0', paver: '#a59b8c', moss: '#697443' }[type];
      g.fillRect(0, 0, w, h);
      if (type === 'paver') {
        for (let y = 0; y < h; y += 32)
          for (let x = y % 64 ? -32 : 0; x < w; x += 64) {
            const c = rn(136, 180);
            g.fillStyle = 'rgb(' + c + ',' + (c - 4) + ',' + (c - 13) + ')';
            g.fillRect(x, y, 62.6, 30.5);
          }
      }
      const im = g.getImageData(0, 0, w, h);
      for (let i = 0; i < im.data.length; i += 4) {
        const v = (rand() + rand() - 1) * (type === 'stone' ? 38 : type === 'asphalt' ? 39 : 59);
        for (let k = 0; k < 3; k++) im.data[i + k] += v;
      }
      g.putImageData(im, 0, 0);
      for (let i = 0; i < 680; i++) {
        const x = rn(0, w),
          y = rn(0, h),
          r = rn(6, 48),
          q = g.createRadialGradient(x, y, 0, x, y, r);
        q.addColorStop(0, rand() < 0.55 ? '#1e1e161b' : '#efd99411');
        q.addColorStop(1, '#18171000');
        g.fillStyle = q;
        g.fillRect(x - r, y - r, 2 * r, 2 * r);
      }
      if (type === 'moss')
        for (let i = 0; i < 17000; i++) {
          g.fillStyle = rand() < 0.5 ? '#202f0c49' : '#ecfe8d35';
          g.fillRect(rn(0, w), rn(0, h), rn(0.8, 3), rn(0.5, 8));
        }
      if (type === 'stone') {
        for (let y = 0; y < h; y += 128)
          for (let x = 0; x < w; x += 128) {
            g.fillStyle = '#5c594c72';
            g.fillRect(x, y, 0.92, 128);
            g.fillRect(x, y, 128, 0.92);
          }
      }
      if (type === 'asphalt') {
        for (let x of [96, 148, 364, 416]) {
          const g2 = g.createLinearGradient(x - 22, 0, x + 22, 0);
          g2.addColorStop(0, '#14151a00');
          g2.addColorStop(0.5, '#10131626');
          g2.addColorStop(1, '#14151a00');
          g.fillStyle = g2;
          g.fillRect(x - 22, 0, 44, 512);
        }
      }
    });
    map.wrapS = map.wrapT = T.RepeatWrapping;
    return map;
  };
  const granite = grain('stone'),
    stone = mat(0xffffff, { map: granite, side: T.DoubleSide }),
    stoneB = mat(0xd6d4d0, { map: granite });
  const brown = mat(0xc3bdaa, { side: T.DoubleSide }),
    steel = mat(0x787e7c),
    white = mat(0xeaeae5),
    yellow = mat(0xd3ad58),
    dark = mat(0x34413f);
  const asphalt = mat(0xffffff, { map: grain('asphalt'), side: T.DoubleSide }),
    pavers = mat(0xffffff, { map: grain('paver'), side: T.DoubleSide });
  const slab = (p, width, height, depth, m) => {
    const geo = new T.BoxGeometry(width, height, depth),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const x = i < 8 ? depth : width,
        z = i >= 8 && i < 16 ? depth : height;
      uv.setXY(i, (uv.getX(i) * x + p.x * 0.72) / 2.76, (uv.getY(i) * z + p.z * 0.71) / 2.76);
    }
    add(geo, m, p);
  };
  const side = (a, b) => new V(b.z - a.z, 0, a.x - b.x).normalize();
  const point = (p, s, t, y = 0) => p.clone().addScaledVector(s, t).addScaledVector(up, y);
  function beam(a, b, w, h, m, cast = true) {
    const dir = b.clone().sub(a),
      geo = new T.BoxGeometry(w, h, dir.length() + 0.014);
    const mesh = new T.Mesh(geo, m);
    mesh.position.lerpVectors(a, b, 0.5);
    mesh.lookAt(b);
    mesh.userData.cast = cast;
    world.add(mesh);
  }
  function rail(a, b, posts = true) {
    for (const h of [0.52, 1.01])
      beam(
        a.clone().addScaledVector(up, h),
        b.clone().addScaledVector(up, h),
        h < 1 ? 0.032 : 0.057,
        h < 1 ? 0.032 : 0.056,
        h < 1 ? steel : dark,
      );
    if (posts) {
      const n = Math.ceil(a.distanceTo(b) / 2.45);
      for (let i = 0; i < n; i++) {
        const p = a.clone().lerp(b, i / n);
        world.box(p.x, p.y + 0.485, p.z, 0.06, 1.05, 0.06, steel, { solid: false });
      }
    }
  }
  function terminal(a) {
    world.box(a.x, a.y + 0.495, a.z, 0.063, 1.036, 0.063, steel, { solid: false });
  }
  function lamp(p) {
    add(new T.CylinderGeometry(0.046, 0.081, 3.92, 7), dark, p.clone().addScaledVector(up, 1.96));
    add(new T.CylinderGeometry(0.18, 0.13, 0.42, 8), white, p.clone().addScaledVector(up, 3.88));
    add(new T.CylinderGeometry(0.11, 0.288, 0.117, 8), dark, p.clone().addScaledVector(up, 4.132));
  }
  const labels = {};
  function sign(p, yaw, name, en, arrow) {
    const id = name + arrow;
    if (!labels[id])
      labels[id] = mat(0xffffff, {
        map: canvasMap(640, 184, (g, w, h) => {
          g.fillStyle = '#114a49';
          g.fillRect(0, 0, w, h);
          g.fillStyle = '#ceab68';
          g.fillRect(0, h - 9, w, 9);
          g.fillStyle = '#fff9e9';
          g.textAlign = 'left';
          g.textBaseline = 'middle';
          g.font = '700 72px "PingFang TC",sans-serif';
          g.fillText(name, 33, 57, 442);
          g.font = '600 43px Arial';
          g.fillText(en, 34, 131, 444);
          g.font = '700 101px Arial';
          g.fillText(arrow, 494, 83);
        }),
      });
    const axis = new V(Math.sin(yaw), 0, Math.cos(yaw));
    add(new T.CylinderGeometry(0.044, 0.066, 1.7, 8), dark, point(p, axis, -0.072, 0.8));
    const at = point(p, axis, 0, 1.75);
    const geo = new T.BoxGeometry(2.06, 0.59, 0.07);
    geo.rotateY(yaw);
    add(geo, dark, at);
    const plane = new T.PlaneGeometry(2.04, 0.567);
    plane.rotateY(yaw);
    add(plane, labels[id], at.addScaledVector(axis, 0.04), false);
  }
  // Render discrete stone treads above a continuous collision surface. Each
  // stair flight ends at a full-width flat landing, so the eye stays stable.
  const sections = [];
  function stairs(path) {
    const width = 6;
    const nodes = [new V(48, path[0].y, path[0].z), ...path.slice(1)];
    for (let i = 1; i < nodes.length - 1; i++) {
      const p = nodes[i];
      slab(p.clone().addScaledVector(up, -0.67), width, 1.34, width, stone);
      world.solid(p.x, p.y - 0.67, p.z, width, 1.34, width);
      // Return each rail around the outside of its landing.
      for (const [x, z] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (i === 1 && path === uc && z === 1) continue;
        const normal = new V(x, 0, z),
          along = new V(z, 0, -x);
        if ([nodes[i - 1], nodes[i + 1]].some((q) => q.clone().sub(p).dot(normal) > 1)) continue;
        const q = point(p, normal, 2.87);
        const start = point(q, along, -2.99),
          end = point(q, along, 2.99);
        rail(start, end);
        beam(start, end, 0.23, 0.46, brown);
        world.box(end.x, p.y + 0.49, end.z, 0.06, 1.05, 0.06, steel, { solid: false });
      }
    }
    for (let i = 1; i < nodes.length; i++) {
      const a = nodes[i - 1],
        b = nodes[i],
        s = side(a, b),
        f = b.clone().sub(a);
      f.y = 0;
      f.normalize();
      const x0 = i > 1 ? 3 : 0,
        x1 = Math.hypot(b.x - a.x, b.z - a.z) - (i < nodes.length - 1 ? 3 : 0);
      const n = Math.round((b.y - a.y) / step),
        k = Math.max(1, Math.round(n / 12));
      function tile(dist, d, h, w, m, hgt = 0.85) {
        const p = point(a, f, dist + d * 0.5, h - a.y - hgt * 0.5);
        if (m.map) slab(p, f.x ? d : w, hgt, f.x ? w : d, m);
        else world.box(p.x, p.y, p.z, f.x ? d : w, hgt, f.x ? w : d, m, { solid: false });
      }
      function flight(from, to, y1, y2, count) {
        const p = point(a, f, from, y1 - a.y),
          q = point(a, f, to, y2 - a.y);
        sections.push([p, q, 3]);
        world.ramp(p.x, p.z, q.x, q.z, p.y, q.y, width);
        const d = (to - from) / count;
        for (let j = 0; j < count; j++) {
          const y = mix(y1, y2, (j + 1) / count),
            start = from + j * d;
          tile(start, d, y, width, rand() < 0.22 ? stoneB : stone, 1.14);
          if (count > 1)
            tile(
              start + 0.019,
              0.053,
              y + 0.006,
              width - 0.47,
              j === 0 || j === count - 1 ? yellow : steel,
              0.008,
            );
        }
        for (let l of [-1, 1]) {
          const A = point(p, s, l * 2.87),
            B = point(q, s, l * 2.87);
          rail(A, B);
          beam(A, B, 0.23, 0.46, brown);
          if (Math.abs(to - x1) < 0.02) terminal(B);
        }
      }
      if (!n) {
        flight(x0, x1, a.y, b.y, 1);
        continue;
      }
      const run = Math.min(0.361, (x1 - x0 - 2.1 - (k - 1) * 1.52) / n),
        gap = (x1 - x0 - run * n) / (k + 1);
      let x = x0,
        j = 0;
      for (let h = 0; h < k; h++) {
        const l = Math.round((n * (h + 1)) / k) - j;
        flight(x, x + gap, a.y + j * step, a.y + j * step, 1);
        x += gap;
        flight(x, x + run * l, a.y + j * step, a.y + (j + l) * step, l);
        x += run * l;
        j += l;
      }
      flight(x, x1, b.y, b.y, 1);
    }
  }
  stairs(uc);
  stairs(na);
  // Continuous, cambered-looking road ribbons. Shared cross sections keep
  // the kerbs, white lines and the footpath flush through the bends.
  const roof = mat(0x506260, { side: T.DoubleSide }),
    cap = mat(0xe9e8e0, { side: T.DoubleSide });
  function shelter(path, normals, start, end) {
    const h = 3.47,
      overhang = 2.91,
      post = 2.43;
    for (let i = start; i <= end; i++) {
      const p = path[i],
        s = normals[i];
      for (let side of [-1, 1]) {
        const p0 = point(p, s, post * side);
        add(new T.CylinderGeometry(0.082, 0.092, h, 8), white, p0.clone().addScaledVector(up, h / 2));
        add(new T.CylinderGeometry(0.111, 0.125, 0.285, 8), steel, p0.clone().addScaledVector(up, 0.139));
        beam(
          point(p, s, post * side, h - 0.63),
          point(p, s, (post - 0.55) * side, h - 0.07),
          0.082,
          0.122,
          white,
        );
      }
      beam(point(p, s, -overhang, h - 0.08), point(p, s, overhang, h - 0.08), 0.124, 0.22, white);
      if (i === end) continue;
      const q = path[i + 1],
        t = normals[i + 1];
      for (let side of [-1, 1]) {
        const e = overhang * side;
        beam(point(p, s, e, h), point(q, t, e, h), 0.09, 0.35, white);
        beam(point(p, s, e, h + 0.149), point(q, t, e, h + 0.149), 0.118, 0.1, roof);
        const verts = [
          point(p, s, e, h + 0.066),
          point(p, s, 0, h + 0.28),
          point(q, t, e, h + 0.066),
          point(q, t, 0, h + 0.28),
        ];
        if (side < 0) verts.reverse();
        const g = new T.BufferGeometry().setFromPoints(verts);
        g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 1, 1], 2));
        g.setIndex([0, 1, 2, 1, 3, 2]);
        g.computeVertexNormals();
        add(g, roof);
        for (let k of [0.35, 0.69]) {
          beam(
            point(p, s, e * k, h + 0.228 - k * 0.215),
            point(q, t, e * k, h + 0.228 - k * 0.215),
            0.058,
            0.11,
            white,
          );
        }
      }
      beam(point(p, s, 0, h + 0.1), point(q, t, 0, h + 0.1), 0.19, 0.16, white);
      beam(
        point(p, s, 0, h - 0.027).lerp(point(q, t, 0, h - 0.027), 0.34),
        point(p, s, 0, h - 0.027).lerp(point(q, t, 0, h - 0.027), 0.66),
        0.16,
        0.06,
        cap,
      );
    }
  }
  function road(path, main) {
    const half = main ? 5.1 : 2.6;
    const normals = path.map((p, i) =>
      side(path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]),
    );
    if (!main) {
      normals[0].set(1, 0, 0);
      normals.at(-1).set(0, 0, -1);
      shelter(path, normals, 1, 10);
      shelter(path, normals, 22, 29);
    }
    const length = [0];
    for (let i = 1; i < path.length; i++) length.push(length[i - 1] + path[i].distanceTo(path[i - 1]));
    function ribbon(offset1, offset2, h1, h2, m, repeat) {
      const pos = [],
        uv = [],
        idx = [];
      for (let j = 0; j < path.length; j++) {
        const p = path[j],
          s = normals[j];
        pos.push(...point(p, s, offset1, h1).toArray(), ...point(p, s, offset2, h2).toArray());
        uv.push(0, length[j] / repeat, Math.hypot(offset2 - offset1, h2 - h1) / repeat, length[j] / repeat);
        if (j) {
          const o = j * 2;
          idx.push(o - 2, o, o - 1, o, o + 1, o - 1);
        }
      }
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      add(g, m, new V(), false);
    }
    if (main) {
      ribbon(-3.25, 3.25, 0, 0, asphalt, 6.5);
      for (let l of [-1, 1]) {
        const [a, b] = l > 0 ? [3.25, half] : [-half, -3.25];
        ribbon(a, b, 0.068, 0.068, pavers, 3.4);
        ribbon(3.25 * l, 3.25 * l, 0, 0.068, brown, 1);
        ribbon(3.03 * l - 0.05, 3.03 * l + 0.05, 0.008, 0.008, white, 1);
      }
    } else ribbon(-half, half, 0, 0, pavers, 3.6);
    for (const l of [-1, 1]) ribbon(l * half, l * half, main ? 0.068 : 0, -1.68, stone, 3);
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i],
        dir = b.clone().sub(a).normalize();
      const p = a.clone().addScaledVector(dir, i > 1 ? -0.37 : 0),
        q = b.clone().addScaledVector(dir, i < path.length - 1 ? 0.37 : 0);
      world.ramp(p.x, p.z, q.x, q.z, p.y, q.y, half * 2);
      sections.push([a, b, half]);
      if (main && i > 1 && i < path.length - 1)
        beam(
          a.clone().lerp(b, 0.26).addScaledVector(up, 0.011),
          a.clone().lerp(b, 0.73).addScaledVector(up, 0.011),
          0.104,
          0.01,
          white,
          false,
        );
      for (let l of [-1, 1]) {
        if (main && l === -1 && a.z >= 167.9 && b.z <= 182.1) continue;
        const c = point(a, normals[i - 1], l * (half - 0.15), main ? 0.066 : 0),
          d = point(b, normals[i], l * (half - 0.15), main ? 0.066 : 0);
        rail(c, d);
        if (i === path.length - 1 || (main && l === -1 && Math.abs(b.z - 168) < 0.01)) terminal(d);
        if (
          i % 5 === 1 &&
          l === (i % 2 ? 1 : -1) &&
          (main || (i > 11 && i < path.length - 6 && !(i >= 22 && i <= 30)))
        )
          lamp(c);
        if (main && i % 4 === 0) {
          const drain = point(a, normals[i - 1], l * 3.165, 0.009),
            end = point(b, normals[i], l * 3.165, 0.009);
          const c0 = drain.clone().lerp(end, 0.36),
            c1 = drain.clone().lerp(end, 0.48);
          beam(c0, c1, 0.145, 0.012, dark, false);
          for (let j = 0; j <= 8; j++) {
            const p0 = c0.clone().lerp(c1, j / 8);
            beam(
              point(p0, normals[i], -0.068, 0.01),
              point(p0, normals[i], 0.068, 0.01),
              0.025,
              0.011,
              steel,
              false,
            );
          }
        }
      }
    }
  }
  road(ramp, false);
  road(ridge, true);
  sign(new V(58.87, 0, -3.19), -pi / 2, '聯合書院', 'United College', '←');
  sign(new V(58.87, 0, -0.81), -pi / 2, '上山步道', 'Hillside Walk', '→');
  sign(new V(56, 64 * step, -45.8), 0, '聯合書院', 'United College', '→');
  sign(new V(80.8, 40 * step, 229), -pi / 2, '新亞書院', 'New Asia College', '→');
  sign(new V(78, 92 * step, 276.8), pi, '新亞書院', 'New Asia College', '←');
  sign(new V(132.1, 24, 172.53), -pi / 2, '聯合書院', 'United College', '←');
  sign(new V(132.1, 24, 177.47), -pi / 2, '新亞書院', 'New Asia College', '→');
  sign(new V(144.78, 24, 175), -pi / 2, '大學本部', 'Central Campus', '↓');
  sign(new V(127.52, 34, -26), pi, '新亞書院', 'New Asia College', '↑');
  sign(new V(191.5, 33.73, 295), 0, '聯合書院', 'United College', '↑');
  sign(new V(112.68, 34, -70.4), pi / 2, '大學本部', 'Central Campus', '↑');
  sign(new V(155.14, 34, 342.39), pi / 2, '大學本部', 'Central Campus', '↑');

  sign(new V(125, 34, 347.77), pi, '新亞書院', 'New Asia College', '←');
  sign(new V(135.07, 24, 171.22), 0, '大學本部', 'Central Campus', '←');
  sign(new V(135.07, 24, 178.78), pi, '大學本部', 'Central Campus', '→');
  // The approach to each college court has a marked pedestrian crossing.
  for (let start of [true, false]) {
    const a = start ? ridge[0] : ridge.at(-1),
      b = start ? ridge[1] : ridge.at(-2),
      s = side(a, b);
    const spot = a.clone().lerp(b, 0.62);
    spot.y += 0.023;
    for (let l = -3; l <= 3; l++) {
      const p = point(spot, s, l * 0.818),
        dir = b.clone().sub(a).normalize();
      beam(
        p.clone().addScaledVector(dir, -1.17),
        p.clone().addScaledVector(dir, 1.17),
        0.393,
        0.01,
        white,
        false,
      );
    }
    for (let l of [-1, 1]) {
      const base = point(a.clone().lerp(b, 0.127), s, l * 3.13);
      add(new T.CylinderGeometry(0.074, 0.079, 0.88, 8), dark, base.clone().addScaledVector(up, 0.44));
      add(new T.CylinderGeometry(0.079, 0.079, 0.096, 8), yellow, base.clone().addScaledVector(up, 0.741));
    }
  }
  for (let i = 0; i < sections.length; i += 6) {
    const [a, b, w] = sections[i];
    if (w !== 3) continue;
    lamp(point(a, side(a, b), (i % 4 === 0 ? -1 : 1) * 2.84));
  }
  // Interpolate a cut-and-fill shoulder to fit each built surface. The
  // triangulated hill stays below the decks and flattens under each college.
  const profile = sections.map(([a, b, r]) => {
    const dx = b.x - a.x,
      dz = b.z - a.z;
    return {
      a,
      b,
      dx,
      dz,
      r,
      inv: 1 / (dx * dx + dz * dz),
      x0: Math.min(a.x, b.x) - 24,
      x1: Math.max(a.x, b.x) + 24,
      z0: Math.min(a.z, b.z) - 24,
      z1: Math.max(a.z, b.z) + 24,
    };
  });
  for (let z of [-2, 228])
    profile.push({
      a: new V(42, 0, z),
      b: new V(48, 0, z),
      dx: 6,
      dz: 0,
      inv: 1 / 36,
      r: 4,
      x0: 42,
      x1: 69,
      z0: z - 23,
      z1: z + 23,
    });
  const edge = (x, z) =>
    Math.min(
      Math.max(Math.abs(x - 156) - 42, Math.abs(z + 73) - 39),
      Math.max(Math.abs(x - 196) - 39, Math.abs(z - 345) - 42),
    );
  const hills = (x, z) => {
    const plateau = edge(x, z),
      low = 2.4 * smooth(2, 14, -z);
    const grading = smooth(42, 132 + 30 * smooth(-70, 345, z), x);
    const folds =
      Math.sin(x * 0.153 + z * 0.067) +
      0.8 * Math.sin(z * 0.109 - x * 0.125) +
      0.24 * Math.sin(z * 0.48 + x * 0.13) +
      0.12 * Math.cos(z * 0.69 + x * 0.29);
    let h = mix(low - 0.28, 33.28, grading) + folds * 2.32 * smooth(43, 70, x);
    h = mix(33.47, h, smooth(0, 11, plateau));
    let nearest = 80,
      best = 0,
      blend = 0,
      weight = 0;
    for (const t of profile) {
      if (x < t.x0 || x > t.x1 || z < t.z0 || z > t.z1) continue;
      const u = distanceAlong(t, x, z),
        dx = x - t.a.x - t.dx * u,
        dz = z - t.a.z - t.dz * u;
      const d = Math.sqrt(dx * dx + dz * dz),
        k = d - t.r;
      if (k > 20) continue;
      const v = mix(t.a.y, t.b.y, u),
        w = 1 / (0.27 + d * d);
      if (k < nearest) {
        nearest = k;
        best = v;
      }
      blend += v * w;
      weight += w;
    }
    if (nearest < 20) {
      const built = mix(best, blend / weight, smooth(0.1, 7, nearest));
      const side = -0.47 + 0.13 * Math.sin(x * 0.79 + z * 0.59) + 0.195 * Math.cos(z * 0.62 - x * 0.31);
      h = mix(built + side - 0.3 * (1 - smooth(-0.5, 1, nearest)), h, smooth(1.25, 20, nearest));
    }
    if (x <= 48) h = Math.min(h, low - 0.23);
    if (plateau < 2.8 && nearest > 1)
      h = mix(h, 33.48, smooth(1, 3, nearest) * (1 - smooth(0, 2.8, plateau)));
    if (plateau <= 0) h = Math.min(h, 33.5);
    // Blend the shoulder into the surrounding coarse terrain.
    const outer = Math.max(-112 - z, z - 392, x - 235, 0);
    h = mix(h, 23 * smooth(42, 145, x) - 3, smooth(4, 38, outer));
    if (z > 383 && x > 177) h -= 1.65 * (z - 383) * smooth(177, 192, x);
    return { h, nearest, plateau };
  };
  const moss = grain('moss');
  const grass = mat(0xe9ffef, { map: moss, side: T.DoubleSide, vertexColors: true });
  const light = new T.Color(0xc8d391),
    deep = new T.Color(0x616f68),
    tint = new T.Color();
  // Sectors keep faraway slopes out of the draw list.
  const cell = 1.65;
  for (let iz = 0; iz < 6; iz++) {
    const pos = [],
      uv = [],
      color = [],
      indices = [],
      nx = 144,
      nz = 58;
    for (let j = 0; j <= nz; j++)
      for (let i = 0; i <= nx; i++) {
        const x = 42 + i * cell,
          z = -150 + (iz * nz + j) * cell;
        const { h, nearest } = hills(x, z);
        pos.push(x, h, z);
        uv.push(x / 7, z / 7);
        tint
          .copy(deep)
          .lerp(
            light,
            clamp(
              0.56 +
                rn(-0.24, 0.24) +
                0.15 * Math.sin(x + z * 0.15) +
                0.15 * Math.cos(z * 0.091 + x * 0.11),
              0,
              1,
            ),
          );
        tint.multiplyScalar(0.64 + 0.47 * smooth(0, 3, nearest));
        color.push(tint.r, tint.g, tint.b);
        if (i && j) {
          const n = j * (nx + 1) + i;
          if (z < 387 || x < 182) indices.push(n - nx - 2, n - 1, n, n - nx - 2, n, n - nx - 1);
        }
      }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(color, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, grass);
    mesh.receiveShadow = true;
    world.scene.add(mesh);
  }
  function seed(x, z, kind, s) {
    if (
      (x < 83 && z > 160 && z < 214) ||
      x < 45 ||
      x > 244 ||
      z < -124 ||
      z > 379 ||
      Math.hypot(x - 208, z - 387) < 58
    )
      return false;
    const { h, nearest, plateau } = hills(x, z);
    const d = kind === 'copse' ? s * 4.8 : kind === 'tree' ? 1.87 : 0.48;
    if (nearest < d || plateau < d) return false;
    trees.push({ x, y: h - (kind === 'tree' ? 0.51 : 0.11), z, scale: s, kind });
    return true;
  }
  let crowns = 0,
    gardens = 0,
    clumps = 0;
  for (let i = 0; i < 1200 && (crowns < 38 || gardens < 187); i++) {
    const [a, b, w] = sections[Math.floor(rand() * sections.length)],
      sideDir = side(a, b),
      pointOn = a.clone().lerp(b, rand());
    const plantTree = crowns < 38 && rand() > 0.47;
    const p = point(
      pointOn,
      sideDir,
      (rand() > 0.5 ? 1 : -1) * (w + (plantTree ? rn(2.02, 3.77) : rn(0.5, 1.72))),
    );
    if (plantTree) {
      if (seed(p.x, p.z, 'tree', rn(1.1, 1.48))) crowns++;
    } else if (gardens < 187 && seed(p.x, p.z, rand() < 0.12 ? 'conifer' : 'bush', rn(1.07, 1.85)))
      gardens++;
  }
  for (let j = 0; j < 820 && clumps < 284; j++) {
    if (seed(rn(46, 243), rn(-124, 373), 'copse', rn(0.97, 1.97))) clumps++;
  }
  // Low irregular rock outcrops around the cut banks.
  const rock = mat(0x8a8683, { map: granite });
  for (let j = 0; j < 186; j++) {
    const [a, b, w] = sections[Math.floor(rand() * sections.length)];
    const root = point(a.clone().lerp(b, rand()), side(a, b), (rand() > 0.5 ? 1 : -1) * (w + rn(2.4, 5.6)));
    const { h, nearest, plateau } = hills(root.x, root.z);
    if (nearest < 2 || plateau < 2 || root.x < 45) continue;
    const g = new T.IcosahedronGeometry(1, 1);
    g.scale(rn(0.58, 1.8), rn(0.78, 1.65), rn(0.76, 1.95));
    g.rotateY(rand() * pi);
    root.y = h - 0.57;
    add(g, rock, root);
  }

  // The lower junction is cut into the bank. Warm-grey granite courses and a
  // projecting cap carry through to the shaded walk.
  const wallMap = canvasMap(512, 256, (g, w, h) => {
    g.fillStyle = '#57524b';
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 6; row++) {
      const y = (h * row) / 6,
        rise = h / 6;
      for (let x = -(row % 2) * 52; x < w; ) {
        const span = rn(63, 151),
          v = rn(114, 162);
        g.fillStyle = 'rgb(' + v + ',' + (v - 1) + ',' + (v - 9) + ')';
        g.beginPath();
        g.roundRect(x + 1.5, y + 1.5, span - 3, rise - 2.8, rn(1.1, 5.2));
        g.fill();
        g.strokeStyle = '#cbc4ac87';
        g.beginPath();
        g.moveTo(x + 4, y + rise - 5);
        g.lineTo(x + span - 4, y + rise - 5);
        g.stroke();
        x += span;
      }
    }
    const im = g.getImageData(0, 0, w, h);
    for (let i = 0; i < im.data.length; i += 4) {
      const r = (rand() + rand() - 1) * 78;
      for (let j = 0; j < 3; j++) im.data[i + j] += r;
    }
    g.putImageData(im, 0, 0);
  });
  const wall = mat(0xffffff, { map: wallMap });
  for (let j = -2; j <= 2; j++) {
    const z = j * 3.38 - 1.6,
      top = 0.97 + Math.max(-j, 0) * 0.38;
    world.box(62.46, top - 1.03, z, 0.61, 2.06, 3.38, wall, { solid: false });
    world.box(62.46, top + 0.061, z, 0.76, 0.128, 3.41, stone, { solid: false });
    for (let k = -1; k <= 1; k++)
      trees.push({ x: 62.84, y: top - 0.2, z: z + k * 1.1, kind: 'bush', scale: rn(0.93, 1.66) });
  }
  for (let i of [0, 1]) {
    const p = [new V(64.6, 0, -5.32), new V(66.39, 0, 4.84)][i];
    seed(p.x, p.z, 'tree', 1.21 + i * 0.34);
  }
  for (let i = 0; i < 80; i++) {
    const a = pathPoint(i);
    seed(a.x, a.z, 'bush', rn(1.07, 1.81));
  }
  function pathPoint(i) {
    const index = 1 + Math.floor(rand() * (ridge.length - 1));
    const a = ridge[index - 1],
      b = ridge[index];
    return point(a.clone().lerp(b, rand()), side(a, b), rn(5.8, 6.5) * (i % 4 < 2 ? 1 : -1));
  }
}
