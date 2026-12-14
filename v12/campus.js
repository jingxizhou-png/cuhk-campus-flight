import * as THREE from 'three';

// The long axis of the central campus runs east (+z) from the library
// to Science Centre. +x is north. Local frames place rendered objects,
// plants, stairs, floors and blockers in the same coordinate system.
export function buildCampus(root) {
  const trees = [],
    sides = [-1, 1],
    PI = Math.PI;
  let ox = 0,
    oy = 0,
    oz = 0;
  function origin(x = 0, y = 0, z = 0) {
    ox = x;
    oy = y;
    oz = z;
  }
  const world = {
    add(mesh) {
      mesh.position.x += ox;
      mesh.position.y += oy;
      mesh.position.z += oz;
      root.add(mesh);
    },
    solid(x, y, z, ...rest) {
      root.solid(x + ox, y + oy, z + oz, ...rest);
    },
    box(x, y, z, ...rest) {
      root.box(x + ox, y + oy, z + oz, ...rest);
    },
    ramp(x, z, X, Z, y, Y, w) {
      root.ramp(x + ox, z + oz, X + ox, Z + oz, y + oy, Y + oy, w);
    },
  };
  const plant = (kind, x, y, z, scale = 1) => trees.push({ x: x + ox, y: y + oy, z: z + oz, kind, scale });
  let seed = 35108;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(w, h, draw, repeat = true) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }
  function grit(g, w, h, k) {
    const img = g.getImageData(0, 0, w, h),
      p = img.data;
    for (let i = 0; i < p.length; i += 4) {
      const v = k * (rand() + rand() - 1);
      p[i] += v;
      p[i + 1] += v;
      p[i + 2] += v;
    }
    g.putImageData(img, 0, 0);
  }
  function masonry(kind) {
    return texture(512, 512, (g, w, h) => {
      const tile = kind === 'tile',
        stone = kind === 'stone';
      g.fillStyle = stone ? '#776f65' : tile ? '#a99f93' : '#bfbab0';
      g.fillRect(0, 0, w, h);
      const rows = tile ? 8 : stone ? 7 : 4,
        dy = h / rows;
      for (let j = 0; j < rows; j++) {
        const n = stone ? 4 + Math.floor(rand() * 3) : tile ? 5 : 2,
          dx = w / n;
        const offset = j % 2 && kind !== 'form' ? -0.5 * dx : 0;
        const gap = stone ? 4 : tile ? 1.8 : 1;
        for (let i = 0; i <= n; i++) {
          const v = (stone ? 141 : tile ? 214 : 229) + Math.floor(rand() * (stone ? 42 : tile ? 20 : 11));
          const x = offset + i * dx,
            y = j * dy;
          g.fillStyle = 'rgb(' + v + ',' + (v - 3) + ',' + (v - 9) + ')';
          g.fillRect(x + gap, y + gap, dx - gap, dy - gap);
          g.fillStyle = 'rgba(255,255,255,.46)';
          g.fillRect(x + gap, y + gap, dx - gap, stone ? 2 : 1);
          if (kind === 'form') {
            for (const u of [25, dx - 25])
              for (const v of [20, dy - 20]) {
                g.fillStyle = '#fff8';
                g.beginPath();
                g.arc(x + u, y + v + 1, 2.8, 0, PI * 2);
                g.fill();
                g.fillStyle = '#757067a0';
                g.beginPath();
                g.arc(x + u, y + v, 2.5, 0, PI * 2);
                g.fill();
              }
          }
        }
      }
      for (let i = 0; i < 7200; i++) {
        g.fillStyle = rand() > 0.48 ? '#6a604d08' : '#fff1';
        g.fillRect(rand() * w, rand() * h, rand() * 3, rand() * (kind === 'form' ? 48 : 8));
      }
      grit(g, w, h, stone ? 41 : tile ? 18 : 16);
    });
  }
  const panel = masonry('form'),
    pave = masonry('tile'),
    stone = masonry('stone');
  function mat(color, map = null, span = 0, props = {}) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...props });
    if (map) m.map = map;
    if (span) {
      m.userData.span = span;
      m.bumpMap = map;
      m.bumpScale = 0.024;
      m.roughnessMap = map;
    }
    return m;
  }
  const cast = mat(0xfffef8, panel, 4.8),
    off = mat(0xe3dac9, panel, 4.8),
    light = mat(0xf1ede3),
    rock = mat(0xe1e1d2, stone, 4),
    tiles = mat(0xf4ede1, pave, 5),
    walk = mat(0xd7d2c7, pave, 4.2),
    granite = mat(0x676863, pave, 4),
    coal = mat(0x3d4643),
    trim = mat(0x23363a),
    soil = mat(0x504638),
    steel = mat(0x54676a, null, 0, { roughness: 0.38, metalness: 0.45 }),
    brass = mat(0xd7a15e, null, 0, { roughness: 0.43, metalness: 0.26 }),
    wood = mat(0xb27142),
    cedar = mat(0x935031),
    teal = mat(0x593c5d),
    accent = mat(0x8b313c),
    glow = mat(0xfff7dd, null, 0, { emissive: 0xffdb92, emissiveIntensity: 0.63 });
  function glass(tint) {
    const t = texture(256, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      ['#172e37', '#33505a', '#89acb4', '#42656d', '#243b43'].forEach((v, i) =>
        grad.addColorStop([0, 0.13, 0.32, 0.71, 1][i], v),
      );
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 64) {
        g.fillStyle = rand() > 0.42 ? '#12263071' : '#b9ddde18';
        g.fillRect(x, 0, 64, h);
        if (rand() > 0.4) {
          g.fillStyle = '#e4cfac30';
          g.fillRect(x, 0, 64, rand() * 150 + 35);
          for (let y = 12; y < 110; y += 6) {
            g.fillStyle = '#1729352b';
            g.fillRect(x, y, 64, 1);
          }
        }
        g.fillStyle = '#183136';
        g.fillRect(x, 0, 4, h);
        g.fillStyle = '#b8d5da';
        g.fillRect(x + 4, 0, 1, h);
        if (rand() > 0.53) {
          g.fillStyle = '#fff5ce88';
          g.fillRect(x + 12, 65, 32, 3);
        }
      }
      g.fillStyle = '#213438';
      g.fillRect(0, 70, w, 4);
      g.fillRect(0, 225, w, 4);
      grit(g, w, h, 5);
    });
    return mat(tint, t, 0, { roughness: 0.29, emissiveMap: t, emissive: 0x686864 });
  }
  const glassA = glass(0xd1eff3),
    glassB = glass(0xb9d4df);
  function art(w, h, draw) {
    const map = texture(w, h, draw, false);
    return mat(0xffffff, map, 0, { roughness: 0.73, emissiveMap: map, emissive: 0x272725 });
  }
  function sign(cn, en, bc = '#17474c', fc = '#fff6da') {
    return art(1024, 190, (g, w, h) => {
      g.fillStyle = bc;
      g.fillRect(0, 0, w, h);
      g.fillStyle = fc;
      g.textAlign = 'center';
      g.font = 'bold 85px "PingFang TC", sans-serif';
      g.fillText(cn, w / 2, 94, 940);
      g.font = '600 49px Arial, sans-serif';
      g.fillText(en, w / 2, 161, 940);
      g.fillStyle = '#d6a05b';
      g.fillRect(0, 0, 13, h);
    });
  }

  const mall = sign('百  萬  大  道', 'UNIVERSITY MALL');
  function banner(bg) {
    return art(256, 1024, (g, w, h) => {
      g.fillStyle = '#faf5e8';
      g.fillRect(0, 0, w, h);
      g.fillStyle = bg;
      g.fillRect(0, 161, w, 733);
      for (let i = 0; i < 5; i++) {
        g.fillStyle = ['#deb365', '#999b8e', '#e0c390', '#762f54', '#cba36c'][i];
        g.beginPath();
        g.arc(33 + i * 48, 129 - i * 18, 58 - i * 4, 0, Math.PI * 2);
        g.fill();
      }
      g.lineWidth = 3;
      g.strokeStyle = '#f9dc9c';
      g.strokeRect(12, 12, w - 24, h - 24);
      g.strokeStyle = '#ffe4b04b';
      for (let i = 0; i < 12; i++) {
        g.beginPath();
        g.moveTo(0, h - 45 - i * 13);
        g.lineTo(w, h - 175 - i * 10);
        g.stroke();
      }
      g.fillStyle = '#542b46';
      g.textAlign = 'center';
      g.font = '600 65px Arial';
      g.fillText('CUHK', 128, 978);
      g.fillStyle = '#fff2cf';
      g.fillRect(65, 151, 126, 5);
      g.font = 'bold 94px "PingFang TC", sans-serif';
      [...'香港中文大學'].forEach((s, i) => g.fillText(s, 128, 276 + i * 116));
    });
  }
  const flags = [banner('#55334f'), banner('#ad8e4f')];
  function finishMaterials() {
    const sequence = seed;
    const timber = texture(512, 128, (g, w, h) => {
      g.fillStyle = '#f5e9dc';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const y = rand() * h,
          x = rand() * w;
        g.strokeStyle = rand() < 0.5 ? '#67504133' : '#ffffff50';
        g.lineWidth = 0.3 + rand() * 1.3;
        g.beginPath();
        g.moveTo(x - 180, y);
        g.quadraticCurveTo(x, y + rand() * 4, x + 180, y + rand() * 2);
        g.stroke();
      }
      grit(g, w, h, 18);
    });
    for (const m of [wood, cedar]) {
      m.map = m.bumpMap = timber;
      m.bumpScale = 0.005;
      m.roughness = 0.72;
    }
    soil.map = texture(512, 512, (g, w, h) => {
      g.fillStyle = '#b2aba4';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8000; i++) {
        const x = rand() * w,
          y = rand() * h;
        g.fillStyle = rand() < 0.45 ? '#43372785' : '#fdf6b75e';
        g.beginPath();
        g.ellipse(x, y, rand() * 6, rand() * 2, rand() * PI, 0, 2 * PI);
        g.fill();
      }
      grit(g, w, h, 62);
    });
    soil.bumpMap = soil.map;
    soil.bumpScale = 0.016;
    seed = sequence;
  }
  finishMaterials();
  function mesh(geo, m, x, y, z, yaw = 0, pitch = 0) {
    const item = new THREE.Mesh(geo, m);
    item.position.set(x, y, z);
    item.rotation.set(pitch, yaw, 0, 'YXZ');
    item.castShadow = true;
    item.receiveShadow = true;
    world.add(item);
  }
  function block(x, y, z, w, h, d, m, solid = false, yaw = 0, pitch = 0) {
    if (m.userData.span || pitch) {
      const geo = new THREE.BoxGeometry(w, h, d);
      if (m.userData.span) {
        const uv = geo.attributes.uv,
          span = m.userData.span;
        for (let i = 0; i < 24; i++)
          uv.setXY(
            i,
            (uv.getX(i) * (i < 8 ? d : w)) / span,
            (uv.getY(i) * (i >= 8 && i < 16 ? d : h)) / span,
          );
      }
      mesh(geo, m, x, y, z, yaw, pitch);
      if (solid) world.solid(x, y, z, w, h, d);
    } else world.box(x, y, z, w, h, d, m, { solid, yaw });
  }
  function label(x, y, z, w, h, m, yaw = 0) {
    mesh(new THREE.PlaneGeometry(w, h), m, x, y, z, yaw);
  }
  function post(x, y, z, h, r, m) {
    mesh(new THREE.CylinderGeometry(r, r, h, 8), m, x, y + h / 2, z);
  }
  function line(a, b, t, m) {
    const start = new THREE.Vector3(...a),
      end = new THREE.Vector3(...b),
      dif = end.clone().sub(start);
    const rod = new THREE.Mesh(new THREE.BoxGeometry(t, dif.length(), t), m);
    rod.position.copy(start).lerp(end, 0.5);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dif.normalize());
    rod.castShadow = true;
    rod.receiveShadow = true;
    world.add(rod);
  }
  function terrace(x, base, z, w, d, rise, m = off) {
    block(x, base + rise / 2, z, w, rise, d, m, true);
    block(x, base + rise + 0.035, z, w + 0.1, 0.07, d + 0.1, light);
    block(x, base + rise + 0.08, z, w - 0.28, 0.04, d - 0.28, soil);
    return base + rise + 0.1;
  }
  // Low arching foliage and flowering borders on the central terraces.
  function plantBorder(x, y, z, w, d) {
    const sequence = seed;
    const n = Math.floor(w / 0.52);
    for (const side of sides)
      for (let j = 0; j < n; j++) {
        const u = (j + 0.5) / n - 0.5;
        plant(
          rand() < 0.27 ? 'lily' : 'grass',
          x + u * (w - 0.23),
          y,
          z + side * (d * 0.5 - 0.22),
          0.58 + 0.53 * rand(),
        );
      }
    seed = sequence;
  }
  function garden(x, y, z, w, d, kind = 'tree', s = 1, rise = 0.7) {
    const top = terrace(x, y, z, w, d, rise);
    if (Math.abs(x) < 15) plantBorder(x, top, z, w, d);
    if (kind) plant(kind, x, top, z, s);
    const n = Math.max(2, Math.round(Math.max(w, d) / 1.55));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n - 0.5;
      plant(
        'bush',
        x + (w > d ? u * w : (rand() - 0.5) * w * 0.44),
        top,
        z + (w > d ? (rand() - 0.5) * d * 0.44 : u * d),
        0.74 + rand() * 0.34,
      );
    }
  }
  function bench(x, y, z, w, dir) {
    block(x, y + 0.25, z, w - 0.14, 0.5, 0.72, off, true);
    for (let i = -1; i <= 1; i++) block(x, y + 0.54, z + i * 0.23, w, 0.08, 0.21, wood);
    block(x, y + 0.77, z + 0.36 * dir, w - 0.18, 0.57, 0.13, coal, true);
    for (let i = 0; i < 3; i++)
      block(x, y + 0.67 + i * 0.177, z + 0.36 * dir, w, 0.143, 0.175, i % 2 ? cedar : wood);
    for (const s of sides) {
      block(x + s * (w / 2 - 0.12), y + 0.55, z, 0.19, 1.1, 0.8, cast);
      for (let j = 0; j < 3; j++)
        block(x + s * (w / 2 - 0.29), y + 0.67 + j * 0.177, z + 0.448 * dir, 0.042, 0.042, 0.013, steel);
    }
  }

  // A continuous terrace extends behind the gate up to the library entrance.
  block(0, -0.6, 116, 96, 1.2, 336, walk, true);
  for (const [x, z, w, d] of [
    [0, -28.3, 73.4, 47.4],
    [-42.35, -35.15, 11.3, 33.7],
    [42.35, -35.15, 11.3, 33.7],
  ]) {
    block(x, 1.2, z, w, 2.4, d, rock, true);
    block(x, 2.379, z, w, 0.06, d, tiles);
  }
  for (const x of [-16, -7, 7, 16]) block(x, 2.414, -28.3, 0.25, 0.008, 47.4, granite);
  const tread = mat(0xd8d2cc, pave, 3.3),
    trimStone = mat(0xf2eee9, pave, 4.1);
  // Broad granite treads have a pale worn nose, a thin recessed joint
  // below the nosing, and a weathered contact strip where the next riser meets them.
  const graniteSeed = seed;
  const graniteRun = texture(1024, 192, (g, w, h) => {
    for (let i = 0; i < 6; i++) {
      const v = Math.floor(rand() * 18) + 186;
      g.fillStyle = 'rgb(' + v + ',' + (v - 2) + ',' + (v - 5) + ')';
      g.fillRect((w * i) / 6, 0, w / 6 + 1, h);
      g.fillStyle = '#36302b60';
      g.fillRect((i * w) / 6, 0, 1.6, h);
      g.fillStyle = '#fff5';
      g.fillRect((i * w) / 6 + 1.6, 0, 1, h);
    }
    for (let j = 0; j < 7500; j++) {
      g.fillStyle = j % 2 ? '#44382b2f' : '#ffffff40';
      g.fillRect(rand() * w, rand() * h, 1 + rand() * 2.8, rand() * 2.6);
    }
    for (let j = 0; j < 130; j++) {
      const x = rand() * w,
        h = rand() * 55;
      g.fillStyle = '#60574612';
      g.fillRect(x, 0, rand() * 15, h);
    }
    const f = g.createLinearGradient(0, 0, 0, h);
    for (const [k, v] of [
      [0, '#403627b8'],
      [0.09, '#74655365'],
      [0.35, '#655e5400'],
      [0.84, '#fffdfa00'],
      [0.98, '#fffdfb46'],
      [1, '#fffdfb96'],
    ])
      f.addColorStop(k, v);
    g.fillStyle = f;
    g.fillRect(0, 0, w, h);
    grit(g, w, h, 32);
  });
  const stairFace = mat(0xfffcf9, graniteRun, 0, {
    bumpMap: graniteRun,
    bumpScale: 0.008,
    roughness: 0.82,
  });
  function graniteStep(x, y, z, w, h, d, i) {
    const geo = new THREE.BoxGeometry(w, h, d),
      uv = geo.attributes.uv;
    for (let j = 0; j < 24; j++) {
      const u = uv.getX(j),
        v = uv.getY(j);
      uv.setXY(
        j,
        (u * (j < 8 ? d : w)) / (w / 2) + (i % 3) / 3,
        j >= 8 && j < 12 ? v : j >= 16 && j < 20 ? 1 - v * 0.48 : v,
      );
    }
    mesh(geo, stairFace, x, y, z);
    world.solid(x, y, z, w, h, d);
  }
  seed = graniteSeed;
  function stairs(x, z, y, rise, run, w, n) {
    const dy = rise / n,
      dz = run / n;
    for (let i = 0; i < n; i++) {
      const h = dy * (i + 1);
      if (w >= 10) {
        graniteStep(x, y + h / 2, z - dz * (i + 0.5), w, h, dz + 0.001, i);
        block(x, y + h - 0.033, z - i * dz + 0.003, w, 0.013, 0.008, granite);
        block(x, y + h - 0.01, z - i * dz - 0.013, w, 0.022, 0.047, trimStone);
      } else {
        block(x, y + h / 2, z - dz * (i + 0.5), w, h, dz + 0.001, tread, true);
        block(x, y + h + 0.003, z - i * dz - 0.032, w + 0.01, 0.009, 0.039, trimStone);
      }
    }
    for (const s of sides) {
      const u = x + s * (w / 2 - 0.19);
      for (let j = 0; j <= n; j += 4) {
        post(u, y + j * dy, z - j * dz, 0.92, 0.022, steel);
      }
      for (const h of [0.89]) line([u, y + h, z], [u, y + rise + h, z - run], 0.047, steel);
    }
  }
  function ramp(x, z, y, rise, run, w) {
    const inc = Math.atan2(rise, run),
      len = Math.hypot(run, rise);
    block(x, y + rise / 2 - 0.136 / Math.cos(inc), z - run / 2, w, 0.272, len + 0.02, walk, false, 0, inc);
    // A retaining wedge under the inclined paving closes the two sides.
    const profile = new THREE.Shape();
    profile.moveTo(0, 0);
    profile.lineTo(run, 0);
    profile.lineTo(run, rise - 0.15);
    profile.closePath();
    const backing = new THREE.ExtrudeGeometry(profile, { depth: w - 0.04, bevelEnabled: false });
    const coords = backing.attributes.uv;
    for (let i = 0; i < coords.count; i++) coords.setXY(i, coords.getX(i) / 4, coords.getY(i) / 4);
    mesh(backing, rock, x - w / 2 + 0.02, y, z, PI / 2);
    world.ramp(x, z, x, z - run, y, y + rise, w);
    for (const s of sides) {
      const u = x + s * (w / 2 - 0.09);
      line([u, y + 0.06, z], [u, y + rise + 0.06, z - run], 0.16, light);
      line([u, y + 0.95, z], [u, y + rise + 0.95, z - run], 0.077, steel);
      for (let i = 0; i <= 7; i++) post(u, y + (rise * i) / 7, z - (run * i) / 7, 0.96, 0.032, steel);
    }
  }

  stairs(0, 1.6, 0, 2.4, 6.2, 17.6, 16);
  for (const s of sides) {
    ramp(s * 13, 6.9, 0, 2.4, 11.5, 4.2);
    ramp(s * 39, -6.8, 0, 2.4, 11.5, 4.4);
    for (let j = 0; j < 3; j++) {
      const h = (j + 1) * 0.8,
        z = 1.6 - (6.2 * (j + 0.5)) / 3;
      block(9.85 * s, h / 2, z, 2.1, h, 6.2 / 3, rock, true);
      garden(9.85 * s, h, z, 1.99, 2, null, 0.9, 0.18);
    }
    block(s * 25.9, 1.2, -2.5, 21.6, 2.4, 4.2, rock, true);
    for (const u of [18, 24, 30, 35]) {
      garden(s * u, 2.4, -2.6, u === 35 ? 3.1 : 5.1, 3.2, null, 1, 0.41);
    }
    for (const x of [18.4, 29.9]) {
      garden(s * x, 0, 3.2, 4.32, 2.7, 'tree', 1.15, 0.44);
      bench(s * x, 0, 5.1, 3.63, -1);
      garden(s * x, 0, 17, 4.21, 2.74, 'tree', 1.03, 0.45);
      bench(s * x, 0, 15.14, 3.75, 1);
    }
  }
  // Grey washed aggregate, with white inlaid meanders framing each square.
  function aggregate() {
    const m = texture(1024, 1024, (g, w, h) => {
      g.fillStyle = '#595852';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 8; i++) {
          const v = 127 + Math.floor(rand() * 24);
          g.fillStyle = 'rgb(' + v + ',' + (v + 1) + ',' + (v - 3) + ')';
          g.fillRect(i * 128 + 1, j * 128 + 1, 127, 127);
          g.fillStyle = '#f3f1e65f';
          g.fillRect(i * 128 + 1, j * 128 + 1, 127, 1);
        }
      for (let i = 0; i < 5500; i++) {
        const x = w * rand(),
          y = h * rand(),
          r = 1 + rand() * 13;
        g.fillStyle = i % 2 ? '#493c2c09' : '#ece8d916';
        g.beginPath();
        g.ellipse(x, y, r * 1.6, r, rand() * 0.5, 0, 2 * PI);
        g.fill();
      }
      for (let i = 0; i < 60000; i++) {
        g.fillStyle = i % 2 ? '#473b3060' : '#fbfaf4a0';
        g.fillRect(w * rand(), h * rand(), rand() * 2.9, rand() * 2.7);
      }
      grit(g, w, h, 54);
    });
    return mat(0xf7f7f6, m, 7.2, { roughness: 0.93 });
  }
  const paving = aggregate();

  block(0, 0.001, 124.8, 15.4, 0.016, 246.4, paving);
  const chalk = texture(256, 128, (g, w, h) => {
    g.fillStyle = '#757775';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#efeee7';
    g.lineWidth = 24;
    g.beginPath();
    g.moveTo(-3, 12);
    g.lineTo(99, 12);
    g.lineTo(99, 81);
    g.lineTo(55, 81);
    g.lineTo(55, 52);
    g.moveTo(11, 0);
    g.lineTo(11, 116);
    g.lineTo(241, 116);
    g.lineTo(241, 12);
    g.lineTo(151, 12);
    g.lineTo(151, 81);
    g.lineTo(198, 81);
    g.lineTo(198, 52);
    g.stroke();
    g.fillStyle = '#efeee7';
    g.fillRect(243, 0, 13, 24);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = rand() > 0.5 ? '#1e140e15' : '#d3d5cd50';
      g.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 3);
    }
    g.fillStyle = '#100c0555';
    g.fillRect(126, 0, 2, h);
    g.fillRect(0, 0, 2, h);
    grit(g, w, h, 58);
  });
  const inlay = mat(0xfdfbf7, chalk, 0, { roughness: 0.79, bumpMap: chalk, bumpScale: 0.01 });
  function weave(x, z, n, yaw = 0) {
    const g = new THREE.PlaneGeometry(0.94 * n, 0.47),
      uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * n);
    mesh(g, inlay, x, 0.015, z, yaw, -PI / 2);
  }

  for (let i = 0; i < 26; i++) {
    const z = 3.3 + i * 9.4;
    weave(0, z, 12);
    if (i !== 25)
      for (const s of sides) for (let k = 0; k < 3; k++) weave(s * (5.405 - k * 0.47), z + 4.7, 9, PI / 2);
  }
  // Inlaid bands continue across the upper landing towards the library.
  origin(0, 2.417, 0);
  for (const z of [-13.64, -23.04, -32.44]) weave(0, z, 12);
  for (const z of [-18.34, -27.74])
    for (const s of sides) for (let k = 0; k < 3; k++) weave(s * (5.405 - k * 0.47), z, 9, PI / 2);
  origin();
  const ground = texture(512, 512, (g, w, h) => {
      g.fillStyle = '#7a783e';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 23000; i++) {
        const x = w * rand(),
          y = h * rand();
        g.fillStyle = ['#626a46a0', '#91836880', '#756b5480', '#bcaf7880', '#49792290'][
          Math.floor(rand() * 5)
        ];
        g.fillRect(x, y, 3 + rand() * 5, 2 + rand() * 6);
      }
      grit(g, w, h, 49);
    }),
    grass = mat(0xe9e5c2, ground, 3.3),
    iron = mat(0x242729, null, 0, { roughness: 0.37, metalness: 0.35 });
  const globe = mat(0xd3e0df, null, 0, {
    roughness: 0.21,
    metalness: 0.33,
    emissive: 0xbdb18b,
    emissiveIntensity: 0.14,
  });
  function lamppost(x, y, z, dual, idx) {
    const h = dual ? 4.36 : 3.8;
    post(x, y, z, h, 0.057, iron);
    post(x, y, z, 0.64, 0.103, iron);
    post(x, y + 0.64, z, 0.07, 0.087, steel);
    if (dual) block(x, y + h - 0.14, z, 1.08, 0.08, 0.074, iron);
    world.solid(x, y + 1.35, z, 0.112, 2.75, 0.112);
    for (const u of dual ? [-0.47, 0.47] : [0]) {
      post(x + u, y + h - 0.14, z, 0.27, 0.073, iron);
      post(x + u, y + h + 0.11, z, 0.1, 0.158, steel);
      mesh(new THREE.SphereGeometry(0.23, 14, 9), globe, x + u, y + h + 0.34, z);
    }
    if (dual) {
      post(x, y + 0.06, z, 0.12, 0.139, iron);
      post(x, y + h - 0.32, z, 0.22, 0.092, iron);
      for (const u of [-0.47, 0.47]) line([x, y + h - 0.57, z], [x + u, y + h - 0.14, z], 0.042, iron);
      return;
    }
    for (const dy of [0.9, 3.38]) block(x, y + dy, z, 0.82, 0.04, 0.055, iron);
    label(x, y + 2.14, z + 0.068, 0.725, 2.44, flags[idx]);
    label(x, y + 2.14, z - 0.068, 0.725, 2.44, flags[idx], PI);
  }

  // Openings in the planting strips align with entrances and the cross routes.
  for (const s of sides) {
    for (const [a, b] of [
      [8, 32],
      [37, 48],
      [56, 67],
      [76, 103],
      [110, 138],
      [145, 171],
      [178, 202],
      [209, 223],
      [233, 246],
    ]) {
      const z = (a + b) / 2,
        d = b - a;
      block(s * 9.28, 0.032, z, 3.1, 0.063, d, grass);
      if (a < 42 || a > 230) for (let i = 0; i < d; i++) plant('strip', s * 9.26, 0.059, a + 0.5 + i, 0.88);
      for (const u of [7.71, 10.86]) block(s * u, 0.037, z, 0.139, 0.085, d, off);
      const n = Math.max(2, Math.round(d / 9.9));
      for (let i = 0; i < n; i++) {
        const v = a + (i + 0.45) * (d / n);
        plant(
          a < 40 || a > 229 ? 'mall' : 'tree',
          s * (9.17 + rand() * 0.34),
          0.049,
          v,
          1.24 + rand() * 0.42,
        );
        if (i % 2 === 0) {
          const z = v - 1.93,
            x = s * 8.56;
          for (const side of sides) block(x, 0.27, z + side * 0.77, 0.59, 0.43, 0.32, granite);
          block(x, 0.505, z, 0.71, 0.133, 2.24, granite, true);
          block(x, 0.28, z, 0.27, 0.5, 1.9, granite, true);
          for (let k = 0; k < 3; k++)
            plant('bush', s * 10.42, 0.036, v - 1 + k * 0.83, 0.61 + rand() * 0.23);
        }
      }
      if (b < 250 && b !== 48) lamppost(7.86 * s, 0, b - 1.17, false, a % 2);
      if (a === 8 || a === 76 || a === 178 || a === 233) {
        const u = 10.31 * s;
        post(u, 0.045, z + 0.47, 0.86, 0.246, accent);
        world.solid(u, 0.555, z + 0.47, 0.49, 1.1, 0.49);
        post(u, 0.85, z + 0.47, 0.095, 0.26, iron);
        mesh(new THREE.SphereGeometry(0.245, 14, 7, 0, 2 * PI, 0, PI / 2), accent, u, 0.94, z + 0.47);
        block(u, 0.79, z + 0.714, 0.26, 0.125, 0.022, coal);
      }
    }
  }
  // A carved bronze arch. Each form is faceted in depth as well as in
  // silhouette, with independent chisel planes, joints and casting grain.
  const copperMap = texture(768, 768, (g, w, h) => {
    g.fillStyle = '#5e564e';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 2500; j++) {
      const x = rand() * w,
        y = rand() * h,
        r = rand() * 60;
      g.fillStyle = ['#dbceb017', '#311d1415', '#8d968e12', '#4e472827'][j % 4];
      g.fillRect(x, y, rand() * 30, r + 35);
    }
    for (let i = 0; i < 2900; i++) {
      let x = w * rand(),
        y = h * rand(),
        len = rand() * 420;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 1; j < 7; j++) {
        x += rand() * 1.9 - 0.87;
        g.lineTo(x, y + (len * j) / 6);
      }
      g.strokeStyle = ['#31231a64', '#433a2d66', '#c5bba847', '#adab8e55'][i % 4];
      g.lineWidth = rand() * 1.5;
      g.stroke();
    }
    for (let i = 0; i < 32; i++) {
      const x = rand() * w,
        y = rand() * h,
        depth = rand() * 360;
      g.fillStyle = '#16111096';
      g.fillRect(x, y, 1 + rand() * 3, depth);
      g.fillStyle = '#ddbd8f42';
      g.fillRect(x - 2, y, 2, depth);
    }
    grit(g, w, h, 33);
  });
  const copper = mat(0xffffff, copperMap, 0, {
    vertexColors: true,
    side: THREE.DoubleSide,
    metalness: 0.19,
    roughness: 0.64,
    bumpMap: copperMap,
    bumpScale: 0.019,
  });

  const centerZ = -8.4,
    base = 2.438;
  block(0, 2.42, centerZ, 11.5, 0.036, 6.05, tiles, true);
  const carvings = [],
    tints = [],
    coords = [];
  // The local profile is expressed on a 360-unit drawing grid.
  function chunk(points, angle = 0.04, shade = 1, d = 1.08, warp = 0.055) {
    const f = points.map(([x, y, z]) => [(x - 449) / 41.5, (322 - y) / 41.5, z]);
    const b = f.map(([x, y, z]) => [x + rand() * 0.08 - 0.04, y + rand() * 0.06, z - d - rand() * 0.07]);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    function tri(a, b, p, k, edge = false) {
      for (const [x, y, z] of [a, b, p]) {
        carvings.push(x, y, z);
        const u = edge ? x + z : x,
          v = edge ? y - z : y;
        coords.push((u * c - v * s) / 2.75, (u * s + v * c) / 2.75);
        const t = shade * k * (1.01 - 0.17 * Math.max(0, 1 - y * 3)) * (0.96 + rand() * 0.09);
        tints.push(t, t * 0.999, t * 0.984);
      }
    }
    const center = (a) => a.reduce((p, v) => p.map((x, i) => x + v[i] / a.length), [0, 0, 0]);
    const front = center(f),
      rear = center(b);
    front[2] += warp;
    rear[2] -= warp;
    for (let i = 0; i < f.length; i++) {
      const j = (i + 1) % f.length;
      tri(front, f[i], f[j], 0.93 + rand() * 0.1);
      tri(rear, b[j], b[i], 0.82);
      tri(f[j], f[i], b[i], 0.83, true);
      tri(b[i], b[j], f[j], 0.87, true);
    }
  }
  // Left leg, bent shoulder, wedge and block-cut span.
  chunk(
    [
      [285, 322, 0.71],
      [314, 322, 0.85],
      [341, 322, 0.54],
      [360, 229, 0.41],
      [335, 211, 0.56],
      [288, 238, 0.68],
      [275, 251, 0.74],
    ],
    1.58,
    1,
    1.48,
  );
  chunk(
    [
      [289, 241, 0.735],
      [313, 229, 0.82],
      [336, 215, 0.86],
      [359, 229, 0.45],
      [317, 249, 0.86],
      [296, 260, 0.88],
    ],
    0.51,
    0.72,
    1.29,
  );
  chunk(
    [
      [301, 244, 0.45],
      [341, 216, 0.54],
      [343, 182, 0.32],
      [315, 164, 0.34],
      [278, 197, 0.35],
    ],
    1.83,
    0.79,
  );
  chunk(
    [
      [274, 206, 0.86],
      [285, 223, 1.03],
      [300, 228, 0.99],
      [343, 195, 0.79],
      [314, 166, 0.65],
      [291, 181, 0.7],
    ],
    0.77,
    0.89,
    1.36,
  );
  chunk(
    [
      [279, 190, 0.36],
      [299, 177, 0.51],
      [315, 148, 0.43],
      [293, 139, 0.18],
      [272, 155, 0.15],
      [269, 177, 0.15],
    ],
    0.61,
    1.05,
  );
  chunk(
    [
      [290, 128, 0.37],
      [305, 124, 0.51],
      [332, 120, 0.63],
      [374, 120, 0.7],
      [372, 180, 0.77],
      [324, 172, 0.69],
      [308, 166, 0.57],
    ],
    0.24,
    1.04,
    1.45,
  );
  chunk(
    [
      [292, 127, 0.35],
      [301, 123, 0.41],
      [314, 160, 0.61],
      [310, 166, 0.64],
      [300, 159, 0.66],
    ],
    0.36,
    0.91,
    1.3,
  );
  chunk(
    [
      [374.8, 118, 0.74],
      [426, 126, 0.76],
      [433, 132, 0.77],
      [428, 193, 0.81],
      [375.5, 181, 0.77],
    ],
    -0.055,
    1.13,
    1.49,
  );
  chunk(
    [
      [430, 130, 0.77],
      [470, 138, 0.68],
      [516, 145, 0.76],
      [526, 154, 0.86],
      [530, 211, 0.93],
      [490, 202, 0.91],
      [425, 190, 0.89],
    ],
    -0.1,
    0.98,
    1.55,
  );
  // Right leg and interlocking planes rising to the projecting crown.
  chunk(
    [
      [498, 322, 0.51],
      [530, 322, 0.72],
      [562, 322, 0.64],
      [571, 235, 0.67],
      [533, 212, 0.64],
      [497, 208, 0.35],
    ],
    1.61,
    1.14,
    1.46,
  );
  chunk(
    [
      [494, 214, 0.47],
      [515, 245, 0.72],
      [532, 322, 0.8],
      [502, 318, 0.57],
      [496, 275, 0.42],
    ],
    -0.52,
    0.76,
    1.29,
  );
  chunk(
    [
      [491, 202, 0.49],
      [531, 231, 0.94],
      [553, 235, 0.92],
      [577, 245, 0.44],
      [578, 227, 0.61],
      [510, 194, 0.78],
    ],
    1.17,
    0.95,
    1.45,
  );
  chunk(
    [
      [475, 176, 0.68],
      [520, 198, 0.74],
      [568, 221, 0.85],
      [588, 229, 0.68],
      [600, 221, 0.35],
      [586, 192, 0.35],
      [550, 157, 0.42],
      [508, 146, 0.34],
    ],
    1.19,
    0.74,
    1.35,
  );
  chunk(
    [
      [520, 144, 0.81],
      [528, 148, 0.86],
      [541, 181, 0.83],
      [573, 197, 0.9],
      [581, 223, 0.82],
      [527, 214, 0.96],
    ],
    0.43,
    1.14,
    1.42,
  );
  chunk(
    [
      [546, 150, 0.77],
      [551, 138, 0.91],
      [572, 132, 0.7],
      [585, 149, 0.82],
      [561, 181, 0.99],
      [543, 170, 0.94],
    ],
    0.55,
    0.84,
    1.25,
  );
  chunk(
    [
      [551, 175, 0.53],
      [568, 138, 0.71],
      [592, 121, 0.72],
      [621, 159, 0.92],
      [585, 213, 0.72],
      [571, 190, 0.62],
    ],
    0.83,
    0.76,
    1.33,
  );
  chunk(
    [
      [565, 154, 0.96],
      [588, 112, 1.09],
      [625, 157, 1.04],
      [589, 186, 1.11],
      [575, 177, 0.98],
    ],
    -0.62,
    1.17,
    1.2,
  );
  const sculpture = new THREE.BufferGeometry();
  sculpture.setAttribute('position', new THREE.Float32BufferAttribute(carvings, 3));
  sculpture.setAttribute('color', new THREE.Float32BufferAttribute(tints, 3));
  sculpture.setAttribute('uv', new THREE.Float32BufferAttribute(coords, 2));
  sculpture.computeVertexNormals();
  mesh(sculpture, copper, 0, base, centerZ);
  for (const [x, y, w, h, z] of [
    [-3.22, 1.1, 1.56, 2.2, 0.07],
    [-3.42, 3.09, 1.49, 2.03, 0.08],
    [-2.87, 4.2, 1.75, 1.12, 0.03],
    [-1.07, 4.01, 1.88, 1.28, 0.04],
    [0.88, 3.66, 2.06, 1.26, 0.06],
    [2.05, 3.12, 1.91, 1.35, 0.13],
    [2.05, 1.14, 1.57, 2.28, -0.06],
    [3.49, 3.67, 0.97, 1.45, 0.31],
  ])
    world.solid(x, base + y, centerZ + z, w, h, 1.47);
  const plaque = art(512, 320, (g, w, h) => {
    g.fillStyle = '#e9e1cf';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#473f36';
    g.textAlign = 'center';
    g.font = 'bold 134px "KaiTi","Songti TC",serif';
    g.fillText('仲 門', 256, 148);
    g.font = '30px "Songti TC",serif';
    g.fillText('仲門 · 朱銘  1987', 256, 213);
    g.font = 'bold 35px Georgia';
    g.fillText('GATE OF WISDOM', 256, 257);
    g.font = '23px Georgia';
    g.fillText('Ju Ming', 256, 290);
    grit(g, w, h, 31);
  });
  mesh(new THREE.PlaneGeometry(1.25, 0.81), plaque, 0, base + 0.007, centerZ + 1.92, 0, -PI / 2);
  for (const s of sides) {
    lamppost(s * 6.47, 2.4, centerZ, true, 0);
  }
  const ivory = mat(0xfafafa, panel, 5.1),
    white = mat(0xffffff),
    porcelain = mat(0xf1f0ed),
    shale = mat(0x43494d);
  const bunker = mat(0x56534f),
    panes = mat(0x1f303a, null, 0, { roughness: 0.25, metalness: 0.12 });
  function lettering(cn, en, color) {
    const map = texture(
      1024,
      256,
      (g, w, h) => {
        g.textAlign = 'center';
        g.shadowColor = '#0006';
        g.shadowOffsetX = 3;
        g.shadowOffsetY = 3;
        g.shadowBlur = 3;
        g.fillStyle = color;
        g.font = 'bold 108px "PingFang TC",sans-serif';
        g.fillText(cn, 512, 118, 986);
        g.font = 'bold 66px Georgia';
        g.fillText(en, 512, 220, 998);
      },
      false,
    );
    return mat(0xffffff, map, 0, {
      transparent: true,
      alphaTest: 0.2,
      roughness: 0.65,
      emissiveMap: map,
      emissive: 0x323232,
    });
  }
  // Separate sky and courtyard reflections remain visible inside a deep window reveal.
  const glazingSeed = seed;
  const foldedGlass = texture(128, 512, (g, w, h) => {
    const t = g.createLinearGradient(0, 0, 0, h);
    for (const [v, c] of [
      [0, '#1c2a31'],
      [0.07, '#538191'],
      [0.38, '#436169'],
      [0.45, '#384751'],
      [0.53, '#232f33'],
      [1, '#182327'],
    ])
      t.addColorStop(v, c);
    g.fillStyle = t;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 17; i++) {
      g.fillStyle = '#dcd5bc23';
      g.fillRect(0, 30 + i * 11, w, 3);
    }
    g.fillStyle = '#bbc6ca66';
    g.fillRect(9, 5, 2, h - 10);
    g.fillStyle = '#ffe4bc88';
    g.fillRect(39, 171, 68, 4);
    grit(g, w, h, 8);
  });
  panes.map = panes.emissiveMap = foldedGlass;
  panes.emissive.setHex(0x979fa4);
  panes.color.setHex(0xd3dcdf);
  const doorMap = texture(1024, 512, (g, w, h) => {
    const t = g.createLinearGradient(0, 0, 0, h);
    for (const [v, c] of [
      [0, '#172a33'],
      [0.12, '#496267'],
      [0.47, '#7d8781'],
      [0.72, '#405054'],
      [1, '#202f35'],
    ])
      t.addColorStop(v, c);
    g.fillStyle = t;
    g.fillRect(0, 0, w, h);
    for (let k = 0; k < 8; k++) {
      const x = k * 128;
      g.fillStyle = k % 3 ? '#b7ab9036' : '#0b19254b';
      g.fillRect(x, 0, 128, h);
      for (let j = 0; j < 7; j++) {
        g.fillStyle = '#1f202746';
        g.fillRect(x, 251 + j * 23, 128, 5);
        for (let b = 0; b < 18; b++) {
          g.fillStyle = ['#dfc38b4a', '#c6b7985c', '#331d221e', '#1f474937', '#bad1cf40'][
            Math.floor(rand() * 5)
          ];
          g.fillRect(x + 7 * b, 233 + j * 23, 4 + rand() * 3, 18);
        }
      }
      g.fillStyle = '#fff4cdce';
      g.fillRect(x + 21, 198, 73, 3);
      g.fillStyle = '#1b272e';
      g.fillRect(x, 0, 5, h);
      g.fillStyle = '#cad5d3';
      g.fillRect(x + 5, 0, 1, h);
    }
    g.fillStyle = '#223439';
    g.fillRect(0, 134, w, 9);
    g.fillStyle = '#e6e9e575';
    g.fillRect(0, 345, w, 17);
    g.fillStyle = '#f4efe1';
    g.font = 'bold 13px Arial';
    g.textAlign = 'center';
    for (let j = 0; j < 4; j++) g.fillText('CUHK  LIBRARY', 128 + j * 256, 358);
    grit(g, w, h, 7);
  });
  const readingRoom = mat(0x93b4b9, doorMap, 0, {
    roughness: 0.29,
    emissiveMap: doorMap,
    emissive: 0xc1b9a9,
  });
  seed = glazingSeed;
  const libName = lettering('大 學 圖 書 館', 'UNIVERSITY LIBRARY', '#70254d');
  const sciName = lettering('科　學　館', 'SCIENCE CENTRE', '#3c332e');
  // A deep entrance shadow, ivory panel grid and the University's folded
  // vertical library screen. The glass addition has a separate curtain wall.

  origin(0, -3, 0);
  block(0, 12.01, -40.1, 34.96, 1, 11.37, ivory, true);
  block(0, 7.98, -46.13, 35, 5.16, 2.25, trim, true);
  for (let i = -5; i <= 5; i++) {
    block(i * 3.12, 7.95, -44.946, 3.08, 4.96, 0.09, glassB);
    block(i * 3.12 + 1.57, 7.95, -44.825, 0.1, 4.96, 0.18, steel);
  }
  label(0, 7.92, -44.865, 9.58, 4.99, readingRoom);
  for (const s of sides) {
    // Piers around the recessed lobby leave the centre open.
    block(s * 11.3, 8.47, -35.82, 12.28, 6.14, 0.91, ivory, true);
    block(s * 17.12, 8.47, -40.17, 0.75, 6.14, 8.29, ivory, true);
    block(s * 5.09, 6.99, -34.97, 0.49, 3.18, 1.52, white, true);
    block(s * 5.34, 7.65, -38.89, 0.32, 4.5, 5.8, ivory, true);
    block(s * 11.46, 8.34, -41.79, 1.75, 5.88, 5.15, cast, true);
    for (let i = 0; i < 16; i++) block(s * (5.66 + 0.75 * i), 8.46, -35.35, 0.012, 6.13, 0.02, off);
    for (const u of [6.04, 10.22, 11.22, 16.22]) {
      for (const v of [6.94, 10.18]) {
        block(s * u, v, -35.276, 0.54, 2.73, 0.16, shale);
        block(s * u, v, -35.187, 0.45, 2.64, 0.043, panes);
        block(s * u, v + 0.31, -35.139, 0.54, 0.063, 0.05, steel);
        block(s * u - 0.25, v, -35.16, 0.049, 2.75, 0.12, light);
      }
    }
    for (let j = 0; j < 5; j++) {
      block(s * (6.4 + j * 2.36), 5.61, -34.84, 2.36, 0.42, 0.84, off, true);
      plant('conifer', s * (6.4 + j * 2.36), 5.78, -34.86, 0.64 + rand() * 0.36);
      plant('conifer', s * (7.43 + j * 2.36), 5.78, -34.86, 0.77 + rand() * 0.25);
    }
    for (let i = 0; i < 4; i++) {
      block(s * 3, 11.52, -35.6 - i * 2.7, 3, 0.34, 0.25, steel);
      block(s * 3, 11.31, -35.6 - i * 2.7, 2.83, 0.07, 0.147, glow);
    }
    label(s * 5.09, 7.34, -34.198, 0.45, 0.72, flags[0]);
    garden(s * 23.02, 5.4, -34.8, 4.65, 2.32, null, 1, 0.47);
    bench(s * 16.85, 5.4, -30.1, 3.03, 1);
    bench(s * 7.58, 5.4, -40.25, 4.2, -1);
    garden(s * 29.64, 5.4, -36.92, 3.68, 3.24, 'tree', 1.04, 0.45);
    if (s < 0) block(s * 24.1, 7.62, -42.83, 1.83, 4.44, 4, cast, true);
  }
  label(-8.075, 8.61, -35.112, 3.79, 1.026, libName);
  // The recessed central portal carries a folded aluminium visor and brushed edging.
  block(0, 9.26, -32.716, 10.81, 0.09, 0.079, steel);
  block(0, 8.922, -32.738, 10.82, 0.046, 0.121, light);
  for (const s of sides) {
    for (const u of [1.8, 3.6]) block(s * u, 9.116, -32.731, 0.012, 0.31, 0.029, off);
    block(s * 3.1, 5.422, -42.8, 2.79, 0.018, 2.43, granite);
    for (let i = 0; i < 6; i++) block(s * 3.1, 5.436, -43.72 + i * 0.37, 2.74, 0.007, 0.028, steel);
    for (const j of [0, 1, 2]) block(s * 5.161, 7.01, -37.1 - j * 1.52, 0.102, 1.56, 1.05, steel);
  }
  const notice = art(512, 768, (g, w, h) => {
    g.fillStyle = '#efece3';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#442446';
    g.fillRect(0, 0, w, 156);
    g.fillStyle = '#f6e6c7';
    g.font = 'bold 48px Georgia';
    g.fillText('CUHK Library', 32, 78);
    g.font = '30px "PingFang TC",sans-serif';
    g.fillText('大學圖書館', 34, 128);
    g.fillStyle = '#b0b69c';
    g.fillRect(28, 183, 456, 267);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = ['#463952', '#b68750', '#8c3d3f', '#d5d1b0'][i % 4];
      const ht = 118 + 65 * Math.sin(i * 2.2);
      g.fillRect(44 + i * 36, 423 - ht, 32, ht);
      g.fillStyle = '#fff9';
      g.fillRect(50 + i * 36, 437 - ht, 20, 4);
    }
    g.fillStyle = '#412339';
    g.font = 'bold 61px Georgia';
    g.fillText('Collections', 32, 526);
    g.font = '34px "PingFang TC",sans-serif';
    g.fillText('館藏精選', 34, 588);
    g.fillStyle = '#938c7f';
    for (let j = 0; j < 6; j++) g.fillRect(34, 620 + j * 17, j === 5 ? 274 : 429, 6);
  });
  for (const s of sides)
    for (let j = 0; j < 3; j++) label(s * 5.1, 7.01, -37.1 - j * 1.52, 0.989, 1.49, notice, (-s * PI) / 2);
  block(0, 9.54, -34.85, 10.57, 1.22, 1.14, white, true);
  block(0, 9.12, -34.36, 10.8, 0.4, 3.24, porcelain, true);
  block(0, 8.87, -34.29, 10.07, 0.164, 2.91, light);
  block(0, 8.76, -33.35, 8.88, 0.07, 0.11, glow);
  block(0, 10.85, -35.6, 10.36, 1.63, 0.55, ivory);
  block(0, 10.23, -40.38, 9.9, 2.8, 9.85, off, true);
  for (let j = 0; j < 4; j++) {
    const z = -35.87 - j * 2.44;
    block(0, 8.811, z, 10.26, 0.29, 0.26, off);
    for (const s of sides) {
      block(s * 4.95, 7.05, z, 0.29, 3.28, 0.41, off, true);
      block(s * 2.56, 8.617, z, 2.51, 0.105, 0.162, glow);
    }
  }
  for (let j = -2; j <= 2; j++) {
    block(j * 1.65, 6.9, -44.62, 0.069, 2.96, 0.094, steel);
    block(j * 1.65 + 0.09, 6.72, -44.53, 0.032, 0.55, 0.042, light);
  }
  block(0, 8.19, -44.55, 9.82, 0.178, 0.25, steel);
  block(0, 6.13, -44.55, 9.82, 0.15, 0.14, coal);
  for (const s of sides) {
    const x = s * 4.32;
    for (let i = 0; i < 6; i++) post(x, 5.4, -33.44 - i * 1.3, 0.83, 0.022, steel);
    line([x, 6.23, -33.4], [x, 6.23, -40], 0.045, steel);
    block(s * 4.23, 5.97, -34.81, 0.39, 1.14, 0.41, coal, true);
    block(s * 4.23, 6.46, -34.81, 0.41, 0.052, 0.43, brass);
  }
  const fluting = texture(256, 256, (g, w, h) => {
    g.fillStyle = '#e9e8e9';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#c3c1bb';
    g.lineWidth = 1.72;
    for (let u = -256; u < 256; u += 16) {
      g.beginPath();
      g.moveTo(u, 0);
      g.lineTo(u + 256, 256);
      g.stroke();
    }
    grit(g, w, h, 9);
  });
  block(0, 12.83, -40.1, 36.28, 2.79, 13.02, mat(0xfbfafa, fluting, 2.2), true);
  block(0, 14.28, -40.1, 36.46, 0.31, 13.21, bunker);
  block(0, 18.64, -40.24, 35.2, 8.66, 12, porcelain, true);
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 1.71;
    block(x, 18.57, -33.74, 1.712, 8.57, 0.94, ivory);
    // Slit windows alternate with paired facets of folded white concrete.
    for (const j of [0, 1]) {
      const y = 16.78 + 3.36 * j;
      for (const side of sides) {
        const u = x + side * 0.217;
        block(u, y, -33.224, 0.335, 2.74, 0.1, trim);
        block(u, y, -33.16, 0.284, 2.62, 0.061, panes);
        block(u, y + 0.54, -33.122, 0.28, 0.049, 0.038, steel);
        block(u, y - 1.386, -33.051, 0.322, 0.054, 0.47, off);
        block(u + side * 0.16, y, -33.065, 0.042, 2.73, 0.4, white);
        block(u, y + 1.378, -33.052, 0.33, 0.053, 0.47, white);
      }
    }
    for (const side of sides) {
      block(
        x + side * 0.595,
        18.64,
        -32.91,
        0.674,
        8.83,
        0.112,
        side > 0 ? white : porcelain,
        false,
        side * -0.818,
      );
      block(x + side * 0.792, 18.66, -32.68, 0.135, 8.81, 0.194, white);
    }
    block(x, 18.64, -33.06, 0.106, 8.62, 0.495, white);
    block(x, 14.24, -33.21, 1.711, 0.111, 1.68, light);
  }
  block(0, 22.85, -40.69, 36.42, 0.29, 14.42, ivory);
  block(0, 23.31, -42.83, 35.81, 0.69, 9.08, off);
  block(0, 26.38, -48.66, 22.4, 7.7, 10.4, off);
  for (let i = 0; i < 4; i++) block(0, 25.3 + i * 0.21, -43.39, 21.9, 0.093, 0.25, steel);
  for (let j = -10; j <= 10; j++) {
    const x = j * 1.045;
    block(x, 28.41, -43.37, 0.84, 2.08, 0.28, j % 4 ? glassB : ivory);
    block(x, 24.89, -43.36, 1.02, 1.14, 0.22, glassA);
    block(x + 0.5, 28.17, -43.27, 0.157, 3.76, 0.45, ivory);
  }
  block(0, 30.34, -48.81, 22.9, 0.37, 10.72, cast);
  for (const x of [-8.65, -6.45, 7.7, 8.9]) {
    block(x, 31.04, -48.18, 1.87, 1.52, 4.16, off);
    for (let j = 0; j < 6; j++) block(x, 30.46 + j * 0.19, -46.05, 1.68, 0.072, 0.12, steel);
    post(x, 31.42, -48, 1.02 + rand() * 0.97, 0.044, steel);
  }
  // Blue-green reflected ridges and layered mullions on the annex.
  function wallGlass(n) {
    const sheet = texture(1024, 640, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      for (let [f, c] of [
        [0, '#6396a5'],
        [0.3, '#457987'],
        [0.72, '#385d65'],
        [1, '#24363e'],
      ])
        sky.addColorStop(f, c);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let k = 0; k < 4; k++) {
        g.fillStyle = ['#2c655f96', '#243e4259', '#202e2a4a', '#142c3569'][k];
        g.beginPath();
        g.moveTo(0, h);
        for (let i = 0; i < w; i += 4)
          g.lineTo(
            i,
            139 +
              k * 77 +
              rand() * 13 +
              Math.sin(i * 0.006 + k * 1.3) * 64 +
              22 * Math.cos(i * 0.019 + k) +
              Math.sin(i * 0.063) * 4,
          );
        g.lineTo(w, h);
        g.closePath();
        g.fill();
      }
      for (let i = 0; i < n; i++)
        for (let j = 0; j < 6; j++) {
          const x = (w * i) / n,
            y = (h * j) / 6;
          g.fillStyle = rand() > 0.45 ? '#63b3ba25' : '#102a3739';
          g.fillRect(x, y, w / n, h / 6);
          if (rand() > 0.7) {
            g.fillStyle = '#d7cda63a';
            g.fillRect(x + 7, y + 16, (w / n) * 0.69, 3);
          }
        }
      const state = seed;
      for (let i = 0; i < 9; i++) {
        const x = (i - 2) * 79;
        g.fillStyle = '#1c343b50';
        g.fillRect(x, h * 0.59, 11, h * 0.41);
        for (let j = 0; j < 160; j++) {
          const angle = rand() * PI * 2,
            r = rand() * 103;
          g.fillStyle = ['#0f222838', '#36453644', '#79937022', '#141f2c32'][j % 4];
          g.beginPath();
          g.arc(
            x + r * Math.cos(angle),
            h * 0.59 + Math.sin(x) * 64 + r * 0.79 * Math.sin(angle),
            1 + rand() * 16,
            0,
            PI * 2,
          );
          g.fill();
        }
      }
      for (let j = 1; j < 6; j++) {
        g.fillStyle = '#19242b35';
        g.fillRect(0, (h * j) / 6, w, 12);
        g.fillStyle = '#adc0bd3b';
        g.fillRect(0, (h * j) / 6 + 12, w, 1.75);
      }
      seed = state;
      grit(g, w, h, 7);
    });
    return mat(0xc9dadd, sheet, 0, {
      roughness: 0.18,
      metalness: 0.09,
      emissiveMap: sheet,
      emissive: 0xb0afb4,
    });
  }
  const aqua = wallGlass(11);
  block(25, 14.08, -42.3, 13.87, 17.3, 10.2, trim, true);
  block(25, 17.14, -36.52, 14.35, 11.14, 1.9, steel, true);
  label(25, 17.14, -35.554, 14.31, 11.09, aqua);
  label(17.807, 17.14, -41.37, 11.42, 11.09, aqua, -PI / 2);
  label(25, 8.53, -37.172, 13.81, 6.2, glassA);
  for (let j = 0; j <= 11; j++) {
    block(17.825 + (j * 14.35) / 11, 17.14, -35.515, 0.061, 11.28, 0.105, trim);
    block(17.78, 17.14, -35.57 - j * 1.04, 0.107, 11.28, 0.057, trim);
    block(18.065 + (j * 13.87) / 11, 8.54, -37.108, 0.084, 6.33, 0.169, steel);
  }
  for (let i = 0; i <= 6; i++) {
    block(25, 11.57 + (i * 11.14) / 6, -35.53, 14.4, 0.063, 0.084, trim);
    block(17.78, 11.57 + (i * 11.14) / 6, -41.26, 0.084, 0.063, 11.45, trim);
  }
  for (let j = 0; j < 6; j++) {
    block(-23.84 + j * 0.92, 7.17, -41.88, 0.55, 3.5, 0.64, cast, true);
    block(-23.84 + j * 0.92, 8.81, -41.88, 0.55, 0.24, 4.13, off);
  }
  garden(-23.33, 5.4, -38.42, 6.2, 2.83, 'tree', 1, 0.46);

  origin();
  // Low masonry and garden squares enclosing the library plaza.
  for (const s of sides) {
    for (const z of [-11.4, -20.3, -29.2]) {
      const x = 16.68 * s;
      if (z !== -29.2) garden(x, 2.4, z, 4.3, 4.42, 'conifer', 1.12, 0.36);
      if (z !== -29.2) bench(x, 2.4, z + 2.67, 3.72, -1);
      if (z !== -29.2 && s < 0) garden(-25.97, 2.4, z, 4.31, 4.43, 'conifer', 1.04, 0.39);
      if (s < 0) garden(-33.02, 2.4, z, 2.44, 4.4, 'tree', 1.1, 0.36);
    }
    for (const z of [-21, -30]) lamppost(s * 11.06, 2.4, z, true, 0);
  }
  // Rectangular water garden and stone colonnade, northeast edge of the court.
  const pond = mat(0x578685, glassTileMap(), 0, { roughness: 0.21, metalness: 0.08, emissive: 0x1d352e });
  function glassTileMap() {
    return texture(256, 256, (g, w, h) => {
      g.fillStyle = '#aac4b8';
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 1700; j++) {
        g.fillStyle = rand() < 0.55 ? '#376b731e' : '#f4ffe12b';
        g.fillRect(rand() * w, rand() * h, rand() * 21, rand() * 2);
      }
    });
  }
  block(25.81, 2.447, -20.16, 7.91, 0.081, 12.71, pond);
  for (const s of sides) {
    block(25.81 + 4 * s, 2.57, -20.16, 0.34, 0.34, 13.1, granite, true);
    block(25.81, 2.57, -20.16 + 6.41 * s, 8.28, 0.34, 0.32, granite, true);
  }
  block(30.66, 3.5, -20.16, 1.61, 2.2, 13.11, rock, true);
  for (let j = -2; j <= 2; j++) {
    const z = -20.16 + j * 3.04;
    block(30.65, 5.45, z, 0.47, 2.24, 0.47, cast, true);
    block(29.65, 6.56, z, 2.9, 0.32, 0.5, off);
  }
  block(30.53, 6.54, -20.16, 0.56, 0.37, 13.61, off);
  for (const s of sides) {
    // Parapets are interrupted exactly where the highland paths meet this level.
    const segments =
      s > 0
        ? [
            [-46, -18.3, 2.4],
            [-18.3, -6, 0],
            [2, 224, 0],
            [232, 278, 0],
          ]
        : [
            [-46, -18.3, 2.4],
            [-18.3, 278, 0],
          ];
    for (const [a, b, y] of segments) {
      const z = (a + b) / 2,
        d = b - a;
      block(s * 42.18, y + 0.44, z, 0.48, 0.88, d, rock, true);
      block(s * 42.18, y + 0.94, z, 0.61, 0.12, d, light);
      block(s * 42.18, y + 1.4, z, 0.1, 0.08, d, steel);
      for (let i = 0; i < d; i += 3) post(s * 42.18, y + 0.98, a + i, 0.44, 0.035, steel);
    }
    for (const z of [-40, -25, 7, 24, 73, 145, 182, 204, 240, 261]) {
      if (s === 1 && z >= 166 && z <= 209) continue;
      plant(z === 24 ? 'palm' : 'tree', 45 * s, z < -18.3 ? 2.4 : 0, z, 1.34 + rand() * 0.49);
    }
  }
  block(0, 2.96, -46.63, 84, 1.12, 0.56, rock, true);
  block(0, 3.58, -46.63, 84, 0.12, 0.72, off);
  block(0, 0.43, 278.06, 84, 0.86, 0.43, rock, true);
  block(0, 0.91, 278.06, 84, 0.14, 0.52, light);
  function wayfinding(arrows) {
    return art(384, 640, (g, w, h) => {
      g.fillStyle = '#1a4446';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#f5edd9';
      g.font = 'bold 48px Arial';
      g.fillText('CUHK', 24, 66);
      g.fillStyle = '#ddb165';
      g.fillRect(25, 98, 334, 5);
      g.font = 'bold 20px Arial';

      ['SCIENCE CENTRE', 'UNIVERSITY MALL', 'UNIVERSITY LIBRARY', 'ART MUSEUM', 'PI CHIU BUILDING'].forEach(
        (t, i) => {
          g.fillStyle = '#f6f4e6';
          g.fillText(t, 25, 173 + i * 90, 268);
          g.fillText(arrows[i], 313, 173 + i * 90);
          g.fillStyle = '#e0cdb359';
          g.fillRect(25, 204 + i * 90, 334, 1);
        },
      );
      g.fillStyle = '#ddb165';
      g.fillRect(25, 594, 334, 9);
    });
  }

  const eastDirectory = wayfinding('↓←↖←↓');
  function screenWall(s, u, z, len, h, y, face) {
    const bays = Math.round(len / 3.9),
      step = len / bays;
    for (let j = 0; j < bays; j++) {
      const v = (j + 0.5) * step - len / 2;
      const x = face ? s * (u + v) : s * u,
        zz = face ? z : z + v;
      block(x, y, zz, face ? step : 0.16, h, face ? 0.16 : step, (j + Math.round(y)) % 3 ? glassA : glassB);
      if (face) block(s * (u + v + step / 2), y, z, 0.13, h, 0.27, steel);
      else block(s * u, y, z + v + step / 2, 0.27, h, 0.13, steel);
    }
  }
  function roofUtility(s, x, y, z, w) {
    block(s * x, y + 0.69, z, w, 1.38, 1.7, off, true);
    for (let i = 0; i < 6; i++) {
      block(s * x, y + 0.21 + i * 0.185, z + 0.87, w - 0.24, 0.114, 0.08, steel);
      block(s * x, y + 0.21 + i * 0.185, z - 0.87, w - 0.24, 0.114, 0.08, steel);
    }
    block(s * x, y + 1.43, z, w + 0.11, 0.1, 1.77, light);
    for (const t of sides)
      mesh(new THREE.CylinderGeometry(0.52, 0.5, 0.16, 14), coal, s * (x + t * w * 0.23), y + 1.56, z);
  }

  function suiLoongPao() {
    const s = 1,
      libSide = false,
      color = teal,
      signage = sign('兆   龍   樓', 'SUI LOONG PAO BUILDING', '#5e4354');
    const x = 25.5,
      levels = 3,
      top = 4.2 + levels * 3.62;
    block(x, 3.93, 9, 17, 0.54, 30, cast, true);
    block(x, 3.64, 9, 16.82, 0.08, 29.8, off);
    block(x, 4.13, 19.99, 16.84, 0.16, 8.03, tiles);
    for (const z of [-5.15, 1.96, 9.08, 16.19, 23.3]) {
      for (const u of [18.08, 25.52, 32.96]) {
        block(s * u, 1.84, z, 0.65, 3.68, 0.71, cast, true);
        block(s * u, 0.18, z, 0.75, 0.36, 0.81, granite);
        block(s * u, 3.46, z, 0.9, 0.46, 1.09, light);
      }
      block(x, 3.48, z, 16.8, 0.42, 0.65, off);
      for (const u of [20.4, 30.7]) block(s * u, 3.235, z, 2.49, 0.08, 0.23, glow);
    }
    block(s * 29.4, 1.84, 6.5, 4.41, 3.68, 11.1, cast, true);
    screenWall(s, 27.05, 6.54, 10.8, 2.76, 1.56, false);
    block(s * 27.08, 0.24, 6.54, 0.28, 0.48, 11, off);
    block(s * 28.23, 1.84, 19.64, 4.21, 3.68, 2.3, off, true);
    block(s * 27.45, 2.12, 20.818, 2.46, 2.95, 0.12, color);
    label(s * 27.45, 2.11, 20.89, 1.63, 2.71, eastDirectory);
    block(s * 22.3, 0.56, 3.8, 1.14, 1.12, 5.62, cedar, true);
    block(s * 22.3, 1.16, 3.8, 1.33, 0.13, 5.85, off);
    for (let j = 0; j < 12; j++) block(s * 21.715, 0.58, 1.31 + j * 0.46, 0.07, 0.95, 0.05, wood);
    block(s * 22.3, 1.46, 4.91, 0.14, 0.49, 1.1, steel);
    block(s * 22.3, 3.02, 3.83, 0.12, 0.68, 3.74, color);
    label(s * 22.22, 3.02, 3.83, 3.62, 0.67, signage, (-s * PI) / 2);
    for (const v of [2.21, 5.45]) block(s * 22.3, 3.5, v, 0.06, 0.38, 0.06, steel);
    block(s * 23.03, 3.88, 24.053, 4.16, 0.81, 0.14, teal);
    label(s * 23.03, 3.88, 24.139, 4.03, 0.75, mall);
    block(s * 18.08, 2.06, 16.553, 0.69, 1.12, 0.04, color);
    label(s * 18.08, 2.06, 16.58, 0.64, 1.06, eastDirectory);
    for (const z of [-1.09, 11.58, 19.39]) {
      bench(s * 23.13, 0, z, 2.94, -1);
    }
    stairs(19 * s, 34.6, 0, 4.2, 10.6, 3, 28);
    block(s * 17.12, 4.6, 20, 0.24, 0.8, 8, off, true);
    block(s * 33.88, 4.6, 20, 0.24, 0.8, 8, off, true);
    block(s * 27.31, 4.6, 23.87, 13.39, 0.8, 0.26, off, true);
    for (const u of [17.12, 33.88]) block(s * u, 5.04, 20, 0.32, 0.085, 8.1, light);
    block(s * 27.31, 5.04, 23.87, 13.52, 0.085, 0.33, light);
    roofUtility(s, 30.18, 4.2, 18.9, 3.81);
    garden(s * 25.29, 4.2, 22.92, 4, 1.3, null, 1, 0.51);
    // Floor fascias, dark shadow gaps, four-pane glazing and projecting fins.
    block(x, (top + 4.2) / 2, 5, 14.71, top - 4.2, 19.96, trim, true);
    for (let j = 0; j < levels; j++) {
      const y = 4.2 + 3.62 * j;
      block(x, y + 0.39, 5, 16.6, 0.78, 21.69, cast);
      block(x, y + 0.87, 5, 16.75, 0.18, 21.92, light);
      block(x, y + 0.99, 5, 16.58, 0.064, 21.55, coal);
      block(x, y + 3.44, 5, 16.82, 0.38, 21.92, cast);
      block(x, y + 3.28, 5, 16.95, 0.12, 22.01, light);
      for (const t of sides) {
        screenWall(s, 25.5 + t * 7.48, 5, 20.7, 2.65, y + 2.16, false);
        screenWall(s, 25.5, 5 + t * 10.21, 14.96, 2.65, y + 2.16, true);
        for (let k = 0; k <= 10; k++) {
          block(s * (25.5 + t * 7.97), y + 2.1, -5.21 + k * 2.042, 1.27, 2.52, libSide ? 0.18 : 0.24, cast);
        }
        for (let k = 0; k <= 7; k++)
          block(s * (18.03 + k * 2.135), y + 2.1, 5 + t * 10.56, 0.17, 2.5, 0.97, off);
        if (!libSide) {
          for (let k = 0; k < 2; k++)
            block(s * (25.5 + t * 8.18), y + 2.53 + k * 0.32, 5, 0.65, 0.114, 20.76, light);
        }
      }
    }
    for (const z of libSide ? [-4.8, 5.2, 14.9] : [-4.8, 14.9]) {
      block(s * 17.23, (top + 4.2) / 2, z, 0.67, top - 4.2, 1.08, cast);
      block(s * 16.854, (top + 4.2) / 2, z, 0.11, top - 4.2, 0.26, off);
    }
    block(x, top + 0.22, 5, 17.28, 0.44, 22.23, light);
    block(x, top + 0.79, 5, 16.52, 0.71, 21.55, cast);
    block(s * 29.75, (top + 2.26 + 4.2) / 2, 4.16, 5.67, top + 2.26 - 4.2, 8.25, off);
    block(s * 29.75, top + 2.34, 4.16, 5.85, 0.16, 8.4, light);
    roofUtility(s, 23.56, top + 1.15, 10.63, 4.3);
    block(s * 23.45, 5.01, 16.14, 7.66, 1.52, 0.24, color);
    label(s * 23.45, 5.01, 16.275, 7.48, 1.39, signage);
    block(s * 16.81, 5.05, 3.22, 0.16, 1.59, 7.73, color);
    label(s * 16.716, 5.05, 3.22, 7.62, 1.41, signage, (-s * PI) / 2);
    block(s * 16.93, (top + 4.17) / 2, -1.78, 0.45, top - 4.1, 2.81, off);
    label(s * 16.69, (top + 4.17) / 2, -1.78, 1.56, 6.2, flags[libSide ? 0 : 1], (-s * PI) / 2);
    // Small southern courtyard with reading pergola.
    garden(s * 27.72, 0, 29.7, 5.5, 3.1, 'tree', 1.14, 0.8);
    bench(s * 27.71, 0, 27.61, 4.27, 1);
    garden(s * 34.55, 0, 34.22, 3.36, 4.75, 'palm', 1, 0.81);
    for (const u of [24.04, 32.93]) {
      block(s * u, 1.64, 35, 0.37, 3.28, 0.39, cast, true);
      block(s * u, 1.64, 38, 0.37, 3.28, 0.39, cast, true);
      block(s * u, 3.26, 36.5, 0.35, 0.26, 4.92, cedar);
    }
    for (let k = 0; k < 11; k++) block(s * 28.49, 3.47, 34.16 + k * 0.47, 10.24, 0.28, 0.2, wood);
    bench(s * 28.41, 0, 37.95, 4.75, 1);
  }

  origin(0, 0, 38);
  suiLoongPao();
  origin();
  // South of the Mall, two court buildings form the Institute of Chinese
  // Studies. A planted inner court and low colonnade open into the museum.
  const ink = '#363332',
    plaster = mat(0xd7d0c7, panel, 4.7);
  const museumName = lettering('香 港 中 文 大 學 文 物 館', 'ART MUSEUM  •  CUHK', ink);
  const research = lettering('中 國 文 化 研 究 所', 'INSTITUTE OF CHINESE STUDIES', ink);
  const piName = lettering('碧　秋　樓', "PI CH'IU BUILDING", ink);
  const hallName = lettering('邵　逸　夫　堂', 'SIR RUN RUN SHAW HALL', ink);
  function outerCourt() {
    // White concrete main entrance and shaded clerestory windows.
    for (const s of sides) {
      block(-21.51, 3.94, 52 + s * 10.39, 9.94, 7.88, 12.38, porcelain, true);
      block(-21.48, 7.98, 52 + s * 10.4, 10.24, 0.26, 12.59, white);
      for (const y of [2.78, 4.85, 7.71]) block(-16.53, y, 52 + s * 10.4, 0.045, 0.021, 12.38, off);
      for (let j = 0; j < 5; j++) {
        const z = 52 + s * (5.4 + j * 2.31);
        block(-16.454, 5.58, z, 0.19, 1.87, 1.22, trim);
        block(-16.331, 5.56, z, 0.082, 1.77, 1.14, glassB);
        block(-16.25, 5.53, z, 0.085, 0.054, 1.18, steel);
      }
      // A double-storey gallery encloses the sides of the courtyard.
      block(-32.99, 3.83, 52 + s * 15.14, 13.09, 7.66, 3.07, off, true);
      screenWall(1, -32.86, 52 + s * 13.55, 12.89, 2.42, 1.91, true);
      screenWall(1, -32.86, 52 + s * 13.55, 12.89, 2.52, 5.69, true);
      for (const y of [3.37, 7.32]) {
        block(-33.08, y, 52 + s * 12.22, 13.21, 0.47, 3.16, porcelain, true);
        block(-33.08, y - 0.28, 52 + s * 12.22, 13.14, 0.12, 3.01, cedar);
      }
      for (let k = 0; k <= 4; k++) {
        const x = -39 + k * 2.96;
        block(x, 3.66, 52 + s * 10.9, 0.32, 7.32, 0.38, ivory, true);
        if (k !== 4) block(x + 1.48, 4.15, 52 + s * 10.9, 2.99, 0.98, 0.12, plaster);
      }
      // Low rectangular borders echo the clipped hedges along the south side.
      for (const z of [52 + s * 8.73, 52 + s * 13.96]) {
        garden(-13.69, 0, z, 2.61, 3.77, null, 0.7, 0.25);
      }
    }
    block(-21.66, 5.87, 52, 9.69, 4.09, 9.1, ivory, true);
    block(-17.55, 4.18, 52, 5.01, 1.43, 9.41, porcelain, true);
    block(-17.63, 3.42, 52, 4.99, 0.12, 9.19, cedar);
    block(-21.65, 3.21, 52, 5.98, 0.27, 8.3, wood);
    label(-15.029, 4.21, 52, 4.68, 1.09, museumName, PI / 2);
    for (let j = -3; j <= 3; j++) {
      const z = 52 + j * 1.05;
      block(-16.77, 6.05, z, 0.18, 1.98, 1.04, glassB);
      block(-16.67, 6.05, z + 0.49, 0.074, 2.07, 0.071, shale);
    }
    for (const s of sides) {
      block(-16.8, 1.74, 52 + s * 3.55, 0.57, 3.48, 1.13, cast, true);
      block(-19.02, 1.69, 52 + s * 3.48, 0.26, 3.38, 1.43, glassB, true);
      block(-23.63, 1.82, 52 + s * 3.77, 0.39, 3.64, 0.51, ivory, true);
    }
    block(-40.1, 3.72, 52, 2.15, 7.44, 33, white, true);
    for (let k = 0; k < 2; k++) {
      const y = 1.84 + k * 3.83;
      screenWall(-1, 38.94, 52, 26.4, 2.66, y, false);
      block(-37.56, y + 1.6, 52, 3.28, 0.43, 26.84, porcelain, true);
      block(-37.56, y + 1.32, 52, 3.27, 0.12, 26.81, cedar);
    }
    for (let k = -3; k <= 3; k++) {
      const z = 52 + k * 3.36;
      block(-36.26, 3.62, z, 0.25, 7.24, 0.29, porcelain, true);
      if (k !== 3) block(-36.27, 4.03, z + 1.68, 0.14, 1.05, 3.31, ivory);
    }
    // Broad stone bridge between shallow reflecting pools.
    block(-31.17, 0.012, 52, 9.58, 0.021, 22.83, granite);
    for (const s of sides) {
      block(-31.18, 0.049, 52 + s * 6.04, 7.54, 0.065, 6.95, pond);
      for (const x of [-35.02, -27.34]) block(x, 0.12, 52 + s * 6.04, 0.16, 0.24, 7.23, off, true);
      for (const u of [2.51, 9.57]) block(-31.18, 0.12, 52 + s * u, 7.84, 0.24, 0.16, off, true);
      garden(-31.28, 0, 52 + s * 4.91, 2.86, 2.59, 'tree', 0.92, 0.35);
      bench(-32.1, 0, 52 + s * 1.92, 3.02, s);
    }
    // West-facing entrance.
    block(-28.87, 3.96, 30.5, 24.01, 7.92, 10.26, ivory, true);
    block(-28.87, 8.06, 30.5, 24.15, 0.31, 10.53, white);
    block(-28.91, 1.78, 25.26, 9.49, 3.49, 0.23, glassB);
    for (let k = -3; k <= 3; k++) block(-28.91 + k * 1.51, 1.78, 25.1, 0.095, 3.52, 0.13, steel);
    block(-28.91, 3.81, 24.08, 11.34, 1.51, 3.01, porcelain, true);
    block(-28.91, 3.01, 24.06, 11.18, 0.14, 2.97, cedar);
    label(-28.91, 3.78, 22.56, 5.56, 1.31, research, PI);
    screenWall(-1, 28.91, 25.22, 11.2, 2.27, 5.7, true);
    for (const s of sides) {
      const x = -28.91 + s * 7.72;
      garden(x, 0, 22.64, 3.27, 2.39, null, 0.8, 0.3);
    }
    block(-20.56, 4.01, 25.33, 4.9, 0.029, 0.1, off);
    // West and east wings of the museum, with deep window reveals.
    for (const z of [86.7, 108.5]) {
      block(-30.09, 3.78, z, 21.17, 7.56, 20.67, ivory, true);
      block(-30.09, 7.67, z, 21.52, 0.24, 21, off);
      for (const y of [1.77, 5.59]) {
        screenWall(-1, 19.41, z, 19, 2.78, y, false);
        block(-18.37, y + 1.57, z, 2.49, 0.45, 21, white);
        for (let j = -6; j <= 6; j++) block(-19.01, y, z + j * 1.55, 0.92, 2.98, 0.12, cast);
      }
      for (let j = -2; j <= 2; j++) block(-17.57, 3.69, z + j * 4.13, 0.38, 7.38, 0.38, cast, true);
      garden(-14.41, 0, z - 6.87, 3.25, 2.71, 'tree', 1.07, 0.42);
      garden(-14.41, 0, z + 6.87, 3.25, 2.71, 'tree', 1.07, 0.42);
      bench(-14.39, 0, z + 5.12, 3.25, 1);
    }
  }
  outerCourt();
  // Pi Ch'iu Building: long shaded classroom wing further east, on the
  // same side of the path as Sui Loong Pao Building.
  const pcZ = 113.8;
  block(27.03, 1.9, pcZ, 8.51, 3.8, 54.83, cast, true);
  block(25.6, 9.7, pcZ, 16.9, 11.97, 56.6, ivory, true);
  for (let i = -7; i <= 7; i++) {
    const z = pcZ + i * 3.91;
    block(17, 1.85, z, 0.79, 3.7, 0.47, cast, true);
    block(20.1, 3.45, z, 6.12, 0.42, 0.48, cast);
    block(22.59, 1.71, z, 0.28, 2.74, 3.5, glassB);
    block(22.41, 1.71, z, 0.12, 2.82, 0.09, shale);
    block(22.44, 2.59, z, 0.08, 0.14, 3.37, coal);
  }
  for (let i = 0; i < 3; i++) {
    const y = 3.81 + i * 3.84;
    block(25.6, y, pcZ, 18.29, 0.5, 57.32, cast);
    block(25.6, y + 0.29, pcZ, 18.36, 0.12, 57.43, white);
    screenWall(1, 16.98, pcZ, 55.74, 2.26, y + 1.98, false);
    for (let j = -14; j <= 14; j++) block(16.63, y + 1.94, pcZ + 1.96 * j, 1.15, 2.75, 0.17, ivory);
    for (const s of sides) {
      screenWall(1, 25.6, pcZ + s * 28.44, 16.43, 2.24, y + 1.98, true);
      for (let j = -3; j <= 3; j++)
        block(25.6 + j * 2.27, y + 2.02, pcZ + s * 28.53, 0.19, 2.8, 0.92, ivory);
    }
  }
  block(25.6, 15.96, pcZ, 18.37, 1.51, 57.19, ivory);
  block(25.6, 16.75, pcZ, 18.63, 0.16, 57.42, light);
  for (let j = -2; j <= 2; j++) roofUtility(1, 30, 16.82, pcZ + j * 10.87, 4.3);
  for (const z of [94, 132]) {
    block(15.31, 3.51, z, 5.72, 1.19, 7.21, white, true);
    block(15.31, 2.89, z, 5.51, 0.09, 7.01, cedar);
    label(12.44, 3.56, z, 4.1, 0.97, piName, -PI / 2);
    for (const s of sides) garden(14.07, 0, z + 4.8 * s, 3.7, 1.97, null, 1, 0.29);
  }
  // At the east end the theatre rises above its planted approach. Most
  // of the auditorium extends beyond the playable retaining wall.
  const hallZ = 187.4;
  block(61.28, 7.01, hallZ, 31.84, 22.21, 43.67, ivory);
  block(46.38, 1.18, hallZ, 4.58, 2.36, 41.11, rock);
  block(61.28, 14.13, hallZ, 32.24, 7.83, 43.98, off);
  block(60.03, 18.52, hallZ, 36.14, 1.15, 46.71, porcelain);
  block(60.03, 19.22, hallZ, 36.47, 0.31, 46.99, light);
  for (let i = -33; i <= 33; i++) block(45.09, 14.06, hallZ + 0.65 * i, 0.43, 7.58, 0.097, shale);
  for (const s of sides) {
    block(59, 10.84, hallZ + s * 21.46, 33.61, 16.75, 0.98, ivory);
    block(43.91, 16.15, hallZ + s * 21.4, 3.5, 5.02, 1.12, white);
  }
  label(45.33, 7.88, hallZ, 12.39, 2.18, hallName, -PI / 2);
  block(39.26, 4.75, hallZ - 13.2, 12.82, 0.48, 16.63, porcelain, true);
  block(40.04, 2.36, hallZ - 13.2, 3.29, 4.72, 16.41, glassA, true);
  for (let j = -2; j <= 2; j++) block(33.43, 2.34, hallZ - 13.2 + j * 3.75, 0.41, 4.68, 0.4, off, true);
  // Pockets of lawn, paths and seating punctuate the long central walk.
  for (const [s, z, d] of [
    [-1, 143, 35],
    [-1, 185, 36],
    [-1, 226, 36],
    [1, 155, 15],
    [1, 198, 25],
  ]) {
    const x = s * 26.32;
    block(x, 0.021, z, 26.69, 0.043, d, grass);
    for (const u of [13, 39.68]) block(s * u, 0.074, z, 0.19, 0.15, d + 0.15, off);
    for (const side of sides) {
      const v = z + side * (d * 0.5 - 0.06);
      block(x, 0.074, v, 26.69, 0.15, 0.19, off);
      bench(x, 0, v + side * 0.65, 3.98, -side);
      plant('tree', s * 18.58, 0.05, z + side * d * 0.27, 1.24 + rand() * 0.35);
      plant('tree', s * 34.39, 0.05, z + side * d * 0.24, 1.12 + rand() * 0.43);
      for (let j = 0; j < 5; j++)
        plant('bush', s * (15.33 + j * 0.82), 0.05, v - side * 0.65, 0.9 + rand() * 0.27);
    }
    block(x, 0.049, z, 26.98, 0.061, 3.7, tiles);
    for (const j of [-1, 1]) lamppost(s * 15.71, 0, z + j * 2.16, false, 1);
  }
  // At the east end, a broad, shallow flight leads to the upper portico.
  for (let i = 0; i < 8; i++) {
    const top = (i + 1) * 0.135;
    block(0, top * 0.5, 248.175 + i * 0.35, 32, top, 0.351, tread, true);
    block(0, top + 0.004, 248.03 + i * 0.35, 32, 0.008, 0.04, trimStone);
  }
  block(0, 0.54, 265.4, 32, 1.08, 29.2, tread, true);
  block(0, 1.083, 257.25, 15.4, 0.012, 12.86, paving);
  origin(0, 1.082, 0);
  weave(0, 257, 12);
  origin();
  for (const s of sides) {
    // Twin teaching blocks. The curved formwork at the parapets returns
    // along the two inner façades, above deep horizontal slot windows.
    const x = 24.3 * s;
    block(x, 7.3, 262.1, 16.6, 14.6, 33.8, ivory, true);
    block(x, 7.35, 244.98, 16.75, 14.7, 0.52, cast, true);
    for (let j = 0; j < 7; j++) block(x + s * (j - 3) * 2.21, 7.38, 244.698, 0.014, 14.54, 0.043, off);
    for (let j = 0; j < 4; j++) {
      const y = 2.89 + j * 3.41;
      block(15.91 * s, y, 262.19, 0.26, 1.4, 33.26, glassB);
      block(15.61 * s, y - 1.63, 262.19, 0.99, 2.28, 33.55, ivory);
      block(32.79 * s, y, 262.19, 0.6, 1.56, 33.26, glassA);
      block(32.87 * s, y - 1.77, 262.19, 1.19, 2.11, 33.55, ivory);
      for (let k = -7; k <= 7; k++) {
        block(15.66 * s, y, 262.19 + k * 2.2, 0.29, 1.48, 0.12, trim);
        block(33.18 * s, y, 262.19 + k * 2.2, 0.25, 1.58, 0.2, white);
      }
    }
    for (let j = 0; j < 4; j++) {
      const z = 245.72 + j * 9.68;
      block(15.07 * s, 7.31, z, 0.92, 14.62, 1.09, cast, true);
      for (let k = -4; k <= 4; k++) block(14.57 * s, 7.21, z + k * 0.116, 0.14, 14.42, 0.037, off);
    }
    const eave = new THREE.Shape();
    eave.moveTo(-8.4, 14.5);
    eave.quadraticCurveTo(-9.88, 14.48, -10.91, 17.41);
    eave.lineTo(-10.37, 17.64);
    eave.quadraticCurveTo(-9.62, 16.19, -8.4, 16.3);
    eave.lineTo(8.4, 16.3);
    eave.quadraticCurveTo(9.62, 16.19, 10.37, 17.64);
    eave.lineTo(10.91, 17.41);
    eave.quadraticCurveTo(9.88, 14.48, 8.4, 14.5);
    eave.closePath();
    mesh(
      new THREE.ExtrudeGeometry(eave, { depth: 36.24, bevelEnabled: false, curveSegments: 8 }),
      porcelain,
      x,
      0,
      243.14,
    );
    block(x, 15.46, 243.102, 16.8, 1.69, 0.11, cast);
    for (let j = -1; j <= 1; j++) roofUtility(s, 24.31, 16.32, 261.28 + j * 8.39, 3.22);
    label(15.074 * s, 4.56, 269.94, 3.14, 0.81, sciName, (-s * PI) / 2);
    block(15.44 * s, 0.57, 263.8, 1.19, 1.16, 29.6, off, true);
    block(15.36 * s, 0.34, 247.37, 1.41, 0.68, 3.11, off, true);
    garden(36.76 * s, 0, 255.62, 4.21, 7.71, 'tree', 1.15, 0.4);
    garden(36.76 * s, 0, 268.62, 4.21, 7.71, 'tree', 1.16, 0.4);
    garden(12.87 * s, 1.08, 254.37, 2.31, 4.81, 'tree', 1.31, 0.31);
    garden(12.87 * s, 1.08, 260.85, 2.31, 4.81, 'tree', 1.29, 0.31);
  }

  // Science Centre. The portico is set back slightly from the end of the Mall.
  origin(0, 1.08, 230);
  // Cantilevered horseshoe, recessed deck and side galleries of the
  // Science Centre. Its radial ribs follow the curved balcony in plan.
  const phoenix = art(768, 448, (g, w, h) => {
    const purple = '#5f2448',
      gold = '#e9c176';
    g.fillStyle = '#f1efec';
    g.fillRect(0, 0, w, h);
    g.translate(384, 3);
    function emblem(path, fill) {
      g.fillStyle = fill;
      g.strokeStyle = purple;
      g.lineWidth = 3.7;
      const p = new Path2D(path);
      g.fill(p);
      g.stroke(p);
    }
    emblem('M-136 21 L130 21 L130 173 Q130 255 0 343 Q-136 264 -136 173Z', gold);
    g.save();
    g.beginPath();
    g.rect(-150, 0, 150, 340);
    g.clip();
    emblem('M-136 21 L130 21 L130 173 Q130 255 0 343 Q-136 264 -136 173Z', purple);
    g.restore();
    function wing(fill) {
      g.fillStyle = fill;
      const p = new Path2D(
        'M-111 106 Q-119 54 -136 49 Q-102 47 -93 65 L-85 46 Q-70 65 -68 86 Q-57 70 -41 73 Q-48 86 -46 104 Q-35 111 -12 91 Q-13 115 -33 131 L7 134 Q17 110 14 74 Q48 45 59 29 Q67 65 44 81 Q73 78 86 59 Q76 94 45 99 Q75 102 99 80 Q91 116 39 122 Q92 126 111 98 Q103 140 55 151 Q88 149 113 136 Q106 180 48 181 Q93 188 107 170 Q97 218 14 218 Q42 245 84 216 Q87 255 39 262 Q64 267 72 267 Q49 293 10 282 L-10 310 L-15 287 Q-68 270 -100 241 Q-78 253 -61 235 L-69 232 Q-97 240 -115 199 Q-53 230 -31 187 Q-86 193 -116 141 Q-98 150 -83 147 Q-96 121 -110 118 Q-129 119 -137 139 Q-133 112 -111 106Z',
      );
      g.fill(p);
      g.fillRect(-59, 155, 90, 14);
    }
    for (let s of sides) {
      g.save();
      g.beginPath();
      g.rect(s < 0 ? -142 : 0, 26, 141, 286);
      g.clip();
      wing(s < 0 ? gold : purple);
      g.restore();
    }
    g.fillStyle = purple;
    g.beginPath();
    g.arc(-100, 108, 7, 0, 2 * PI);
    g.fill();
    emblem(
      'M-332 363L-329 408Q-243 389 -160 416L-158 370Q-269 345 -332 363ZM332 363L329 408Q243 389 160 416L158 370Q269 345 332 363Z',
      gold,
    );
    emblem('M-243 317 Q0 386 243 317 L243 370 Q0 440 -243 370Z', gold);
    g.fillStyle = purple;
    g.font = 'bold 37px "Songti TC",serif';
    g.textAlign = 'center';
    [...'博文約禮'].forEach((t, i) => g.fillText(t, -155 + i * 103, 377 - 6 * (i - 1.5) ** 2));
    grit(g, w, h, 14);
  });
  const arcCount = 24,
    step = 0.055,
    zc = 51.7;
  function bow(a, r, y, h, d, m, scale = 1, shift = 0) {
    const w = 2 * r * Math.tan(step / 2) * scale;
    block(
      Math.sin(a) * r + Math.cos(a) * shift,
      y,
      zc - Math.cos(a) * r + Math.sin(a) * shift,
      w,
      h,
      d,
      m,
      false,
      -a,
    );
  }
  for (let i = 0; i < arcCount; i++) {
    const a = (i - 11.5) * step;
    bow(a, 16.89, 5.17, 0.5, 1.21, off, 1.03);
    bow(a, 17.51, 6.03, 1.35, 0.67, porcelain, 1.023);
    bow(a, 16.16, 8.22, 5.17, 1.37, bunker, 1.072);
    bow(a, 17.41, 10.99, 1.31, 1.01, porcelain, 1.047);
    bow(a, 16.18, 10.69, 0.63, 1.8, off, 1.02);
    if (i % 2 === 0) {
      bow(a, 17.86, 6.04, 1.35, 0.024, off, 0.023, 0.49);
      bow(a, 17.91, 10.99, 1.31, 0.024, off, 0.021, 0.49);
    }
  }
  for (const s of sides) {
    for (const a of [0.22, 0.606]) {
      bow(a * s, 17.71, 8.48, 7.21, 1.32, cast, 0.55);
      line(
        [s * Math.sin(a) * 18.22, 4.81, zc - Math.cos(a) * 18.22],
        [s * Math.sin(a) * 11.7, 4.81, zc - Math.cos(a) * 11.7],
        0.65,
        cast,
      );
    }
    // Parallel low-rise wings and the external spiral stairs.
    post(s * 10.47, 0, 41.2, 5.05, 1.29, ivory);
    for (let i = 0; i < 25; i++) {
      const a = (i - 12) * 0.166;
      const dx = s * (10.47 + Math.sin(a) * 2.38),
        dz = 41.2 - Math.cos(a) * 2.38;
      const px = s * (10.47 + Math.sin(a) * 3.11),
        pz = 41.2 - Math.cos(a) * 3.11;
      block(px, 0.57 + i * 0.171, pz, 0.563, 1.13, 0.23, ivory, false, -a * s);
      block(dx, 0.08 + i * 0.171, dz, 0.562, 0.215, 2.27, off, false, -a * s);
      if (i % 3 === 0) world.solid(px, 0.74 + i * 0.171, pz, 1.36, 1.48, 1.36);
    }

    world.solid(s * 10.47, 2.22, 41.2, 4.37, 4.44, 4.41);
    lamppost(s * 10.39, 0, 30.54, false, 1);
  }
  block(0, 6.17, 33.74, 7.22, 1.34, 0.65, porcelain);
  block(0, 9.91, 33.87, 7.21, 4.38, 1, ivory);
  label(0, 9.93, 33.352, 7.15, 4.31, phoenix, PI);
  block(0, 7.98, 44.05, 15.47, 7.61, 10.8, off, true);
  block(0, 8.24, 39.95, 11.44, 6.39, 9, off, true);
  block(0, 7.28, 39.95, 9, 3.8, 9.15, bunker);
  for (const s of sides) {
    block(11.32 * s, 5.43, 44.24, 7.6, 1.24, 1.3, ivory);
    block(7.89 * s, 8.14, 40.02, 1.26, 4.79, 5.73, off);
    block(10.46 * s, 10.3, 42.34, 1.42, 2.96, 6.84, cast);
    block(8.39 * s, 8.21, 39.65, 0.429, 7.85, 7.39, cast);
  }
  block(0, 2.2, 42.47, 9.81, 4.4, 4.47, off, true);
  for (const s of sides) {
    for (const j of [2.2, 5.3]) block(s * j, 4.24, 38.27, 0.49, 0.69, 8.72, cast);
    for (let j = 0; j < 10; j++) block(s * (2.43 + j * 0.238), 2.07, 40.205, 0.039, 4.14, 0.102, ivory);
  }
  for (let i = 0; i < 8; i++) block(0, 4.65, 35.97 + i * 0.56, 12.57, 0.42, 0.17, off);
  block(0, 12.34, 46.6, 13.22, 1.45, 10.86, off);
  block(0, 13.5, 49.17, 9.12, 1.76, 7.61, cast);
  for (let i = 0; i < 11; i++) block(i * 0.782 - 3.92, 13.97, 45.32, 0.58, 0.67, 0.19, glassA);
  label(0, 2.653, 40.192, 3.4, 0.84, sciName, PI);

  origin();
  return { trees };
}
