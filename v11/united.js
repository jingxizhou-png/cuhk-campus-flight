import * as T from 'three';
import { canvasMap, rng } from './world.js';

// United College lawn, looking towards the white, folded elevation of
// Wu Chung Library. Dimensions inferred from the spacing of windows and
// pilotis, rather than survey data. All terrain and landmarks use local metres.
export function buildUnited(world, trees) {
  const random = rng(120678),
    rnd = (a, b) => a + random() * (b - a),
    V = T.Vector3,
    pi = Math.PI;
  const add = (geo, m, x = 0, y = 0, z = 0, yaw = 0, cast = true) => {
    const a = new T.Mesh(geo, m);
    a.position.set(x, y, z);
    a.rotation.y = yaw;
    a.userData.cast = cast;
    world.add(a);
  };
  const tex = (w, h, paint, strength = 0) => {
    const t = canvasMap(w, h, (g, w, h) => {
      paint(g, w, h);
      if (!strength) return;
      const im = g.getImageData(0, 0, w, h),
        d = im.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = (random() + random() - 1) * strength;
        d[i] += v;
        d[i + 1] += v;
        d[i + 2] += v;
      }
      g.putImageData(im, 0, 0);
    });
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = 8;
    return t;
  };
  const material = (color, map, scale, bump = 0.012, opt = {}) => {
    const a = new T.MeshStandardMaterial({ color, roughness: 0.88, ...opt });
    if (map) {
      a.map = map;
      if (bump) {
        a.bumpMap = map;
        a.bumpScale = bump;
      }
      a.userData.scale = scale;
    }
    return a;
  };
  function box(x, y, z, w, h, d, m, solid = false) {
    if (!m.userData.scale) return world.box(x, y, z, w, h, d, m, { solid });
    const geo = new T.BoxGeometry(w, h, d),
      uv = geo.attributes.uv,
      s = m.userData.scale;
    for (let i = 0; i < 24; i++)
      uv.setXY(i, (uv.getX(i) * (i < 8 ? d : w)) / s, (uv.getY(i) * (i >= 8 && i < 16 ? d : h)) / s);
    add(geo, m, x, y, z);
    if (solid) world.solid(x, y, z, w, h, d);
  }
  function post(x, y, z, r, h, m, rt = r) {
    add(new T.CylinderGeometry(rt, r, h, 10), m, x, y + h / 2, z);
  }
  function lettering(
    text,
    x,
    y,
    z,
    w,
    h,
    color = '#20272c',
    font = '700 120px "Songti TC","PMingLiU",serif',
    yaw = 0,
  ) {
    const t = canvasMap(1024, 180, (g, W, H) => {
      g.font = font;
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const paint = [...text],
        d = (W - 164) / Math.max(1, paint.length - 1);
      paint.forEach((ch, i) => g.fillText(ch, 82 + i * d, H * 0.51));
    });
    add(
      new T.PlaneGeometry(w, h),
      material(0xffffff, t, 0, 0, { alphaTest: 0.39, side: T.DoubleSide }),
      x,
      y,
      z,
      yaw,
      false,
    );
  }
  function plant(x, z, s = 1, kind = 'tree', y = 0) {
    trees.push({ x, z, y, scale: s, kind });
  }
  function tile(type) {
    const grass = type === 'grass',
      tank = type === 'tower',
      wall = type === 'wall',
      brick = type === 'brick';
    return tex(
      512,
      512,
      (g, w, h) => {
        g.fillStyle = grass
          ? '#43752f'
          : tank
            ? '#787263'
            : wall
              ? '#d6d5d2'
              : brick
                ? '#635341'
                : '#86847f';
        g.fillRect(0, 0, w, h);
        if (!grass) {
          const rows = wall ? 4 : tank ? 5 : brick ? 32 : 8,
            cols = wall ? 64 : tank ? 4 : brick ? 16 : 8;
          for (let j = 0; j < rows; j++)
            for (let i = -1; i < cols; i++) {
              const u = w / cols,
                v = h / rows,
                x = i * u + (brick && j % 2 ? u / 2 : 0),
                y = j * v;
              const c = wall ? rnd(237, 248) : tank ? rnd(153, 174) : brick ? rnd(116, 164) : rnd(152, 177);
              g.fillStyle =
                'rgb(' +
                c +
                ',' +
                (c + (brick ? -31 : tank ? -8 : -2)) +
                ',' +
                (c + (brick ? -49 : tank ? -17 : -7)) +
                ')';
              g.fillRect(x + 1, y + 1, u - 1, v - 1);
              if (tank)
                for (const dx of [15, u - 15])
                  for (const dy of [14, v - 14]) {
                    g.fillStyle = '#4e46397c';
                    g.fillRect(x + dx, y + dy, 2.3, 2.3);
                  }
            }
        }
        for (let i = 0; i < (grass ? 180 : 92); i++) {
          const x = random() * w,
            y = random() * h,
            r = rnd(8, 108),
            gradient = g.createRadialGradient(x, y, 0, x, y, r);
          gradient.addColorStop(
            0,
            random() < 0.5
              ? grass
                ? '#e6dc713b'
                : tank
                  ? '#4c412c58'
                  : '#3133310a'
              : grass
                ? '#203b1140'
                : tank
                  ? '#eeddca45'
                  : '#f1e9cc0c',
          );
          gradient.addColorStop(1, 'transparent');
          g.fillStyle = gradient;
          g.fillRect(x - r, y - r, r * 2, r * 2);
        }
        for (let i = 0; i < (grass ? 41000 : 8100); i++) {
          const x = random() * w,
            y = random() * h;
          g.fillStyle =
            random() < 0.51
              ? grass
                ? '#cdd67342'
                : tank
                  ? '#37251527'
                  : '#382c1707'
              : grass
                ? '#16441151'
                : tank
                  ? '#f1dec738'
                  : '#ffeed827';
          g.fillRect(x, y, rnd(0.4, 2.4), rnd(1, grass ? 5 : tank ? 88 : wall ? 31 : 9));
        }
      },
      grass ? 55 : tank ? 41 : wall ? 10 : 24,
    );
  }
  const tileMap = tile('wall'),
    grey = material(0xfcfcfc, tileMap, 4.3, 0.008),
    white = material(0xffffff, tileMap, 4.3, 0.007),
    old = material(0xe8e5e4, tile('tower'), 5.8, 0.031),
    dark = material(0x2d3439),
    metal = material(0x707573, null, 0, 0, { metalness: 0.22, roughness: 0.37 }),
    edge = material(0xe3e1db),
    paving = material(0xd8d1c7, tile('tiles'), 3.8),
    earth = material(0xffffff, tile('brick'), 3.6, 0.026, { side: T.DoubleSide }),
    turf = material(0xf0ffee, tile('grass'), 6, 0.018),
    tan = material(0xa65534);
  const glassTile = tex(
    1024,
    256,
    (g, w, h) => {
      const gradient = g.createLinearGradient(0, 0, 0, h);
      for (const [p, c] of [
        [0, '#203942'],
        [0.19, '#91b9bd'],
        [0.68, '#527471'],
        [1, '#304846'],
      ])
        gradient.addColorStop(p, c);
      g.fillStyle = gradient;
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++) {
        const x = j * 128;
        g.fillStyle = random() < 0.5 ? '#071b265c' : '#c4dac52b';
        g.fillRect(x, 0, 128, h);
        if (random() < 0.6) {
          const depth = rnd(58, 223);
          g.fillStyle = '#d3ede56e';
          g.fillRect(x, 0, 128, depth);
          g.fillStyle = '#2b3e4112';
          for (let y = 1; y < depth; y += 4) g.fillRect(x, y, 128, 1.5);
        }
        if (j % 3 === 2) {
          g.fillStyle = '#ffe3b473';
          g.fillRect(x + 10, 50, 85, 2);
        }
      }
      for (let i = 0; i < 800; i++) {
        const x = rnd(0, 1024),
          y = 218 + 33 * Math.sin(x * 0.011) + 21 * Math.sin(x * 0.065) + rnd(-56, 52);
        g.fillStyle = random() < 0.7 ? '#18342b1e' : '#2c61421a';
        g.fillRect(x, y, 4, 9);
      }
    },
    7,
  );
  const pane = (tint, emit) =>
    material(tint, glassTile, 0, 0, { emissiveMap: glassTile, emissive: emit, roughness: 0.24 });
  const glass = pane(0xe8f8ff, 0x989c94),
    deep = pane(0x748791, 0x5b606a);
  const ground = (x, z, w, d, y, m) => {
    const geo = new T.PlaneGeometry(w, d),
      uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, (uv.getX(i) * w) / m.userData.scale, (uv.getY(i) * d) / m.userData.scale);
    geo.rotateX(-pi / 2);
    add(geo, m, x, y, z, 0, false);
  };
  box(0, -0.24, 0, 84, 0.48, 78, paving, true);
  ground(0, 12.9, 51.4, 47, 0.008, turf);
  // Sinuous brick paths crossing the lawn. The same curves clear the grass blades.
  const paths = [];
  function path(points, width) {
    const line = new T.CatmullRomCurve3(points.map(([x, z]) => new V(x, 0, z)));
    const length = line.getLength(),
      n = Math.ceil(length * 2),
      p = [],
      uv = [],
      idx = [];
    const sp = line.getSpacedPoints(n),
      y = 0.022 + paths.length * 0.004;
    paths.push({ points: sp, width });
    for (let i = 0; i <= n; i++) {
      const v = sp[i],
        dir = sp[Math.min(i + 1, n)]
          .clone()
          .sub(sp[Math.max(i - 1, 0)])
          .normalize();
      for (const t of [-0.5, 0.5]) {
        p.push(v.x + t * width * dir.z, y, v.z - t * width * dir.x);
        uv.push(((t + 0.5) * width) / 3.6, ((i / n) * length) / 3.6);
      }
      const a = i * 2;
      if (i) idx.push(a - 2, a, a - 1, a - 1, a, a + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setIndex(idx);
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    add(geo, earth, 0, 0, 0, 0, false);
  }
  path(
    [
      [0, 36.9],
      [-1, 30],
      [3, 24],
      [11, 19],
      [14, 13],
      [13, 5],
      [11, -3],
      [12, -10.7],
    ],
    1.7,
  );
  path(
    [
      [13, 8],
      [4, 5],
      [-3, 2],
      [-13, 1],
      [-19, 5],
      [-21, 12],
      [-19, 20],
      [-11, 25],
      [-1, 26],
      [4, 23.5],
    ],
    1.54,
  );
  path(
    [
      [-20, 9],
      [-20, 3],
      [-17, -3],
      [-15, -10.7],
    ],
    1.6,
  );
  path(
    [
      [12, 1],
      [18, 2],
      [25.8, 0],
    ],
    1.65,
  );
  // Lawn surface, with flecks of light on individual blades.
  const positions = [],
    colors = [],
    olive = new T.Color(0x56903c),
    straw = new T.Color(0xabab55);
  for (let i = 0; i < 11060; i++) {
    const x = rnd(-25.65, 25.65),
      z = rnd(-10.5, 36.3);
    if (
      paths.some((l) =>
        l.points.some((v) => Math.abs(v.x - x) < 1 && Math.hypot(v.x - x, v.z - z) < l.width * 0.46),
      )
    )
      continue;
    const c = olive
      .clone()
      .lerp(straw, random() ** 2)
      .multiplyScalar(rnd(0.45, 1.32));
    const a = rnd(0, 2 * pi),
      u = Math.sin(a) * 0.018,
      v = Math.cos(a) * 0.018;
    positions.push(x - u, 0.008, z + v, x + u, 0.008, z - v, x + v * 2, 0.02 + random() * 0.082, z + u * 2);
    for (const q of [0.51, 0.64, 1.19]) colors.push(c.r * q, c.g * q, c.b * q);
  }
  const blades = new T.BufferGeometry();
  blades.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  blades.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  const normals = new Float32Array(positions.length);
  for (let i = 1; i < normals.length; i += 3) normals[i] = 1;
  blades.setAttribute('normal', new T.BufferAttribute(normals, 3));
  add(blades, new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true }), 0, 0, 0, 0, false);
  // A closed rectangular section with two sloping folded faces. Use mitres
  // at the corners to preserve the continuous wrap of the sunshades.
  const midZ = -24.45,
    hw = 20.25,
    hd = 9.45;
  function folded(y) {
    const layers = [
      [0, 0],
      [1.1, 1.11],
      [1.1, 1.22],
      [0, 2.37],
    ];
    for (let i = 0; i < 3; i++) {
      const [b1, h1] = layers[i],
        [b2, h2] = layers[i + 1];
      for (let side = 0; side < 4; side++) {
        const p = [],
          uv = [],
          geo = new T.BufferGeometry();
        for (const [b, h] of [layers[i], layers[i + 1]]) {
          const w = hw + b,
            d = hd + b,
            ring = [
              [-w, d],
              [w, d],
              [w, -d],
              [-w, -d],
            ];
          for (const n of [side, (side + 1) % 4]) {
            const [x, z] = ring[n];
            p.push(x, y + h, z + midZ);
            uv.push((side % 2 === 0 ? x : z) / 4.3, (h - h1) / 4.3);
          }
        }
        geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
        geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        geo.setIndex([0, 1, 2, 2, 1, 3]);
        geo.computeVertexNormals();
        add(geo, i === 0 ? grey : white);
      }
    }
    box(0, y + 1.16, midZ, 40.5, 2.32, 18.9, white);
  }
  // Recessed entrance and open gallery.
  box(-14.96, 1.79, -25.7, 9.9, 3.58, 15.3, white, true);
  box(0, 1.78, -28.45, 20.15, 3.56, 9.75, grey, true);
  box(0, 3.54, midZ, 40.5, 0.22, 18.9, grey, true);
  for (const x of [-19.86, -8.25, -4.8, 4.8, 8.25, 19.86])
    for (const z of [-15.6, -33.11]) {
      box(x, 1.8, z, 0.95, 3.6, 1.12, white, true);
      box(x, 0.07, z, 1, 0.14, 1.18, grey);
    }
  for (const z of [-21.4, -27.7]) for (const x of [14, 19.86]) box(x, 1.8, z, 0.94, 3.6, 0.95, white, true);
  box(0, 1.7, -23.51, 19.9, 3.4, 0.18, deep);
  for (let j = -6; j <= 6; j++) box(1.52 * j, 1.72, -23.37, 0.087, 3.44, 0.13, dark);
  for (const y of [0.16, 1.32, 2.77, 3.22]) box(0, y, -23.38, 19.7, 0.084, 0.16, y === 1.32 ? metal : dark);
  for (const x of [-3.13, -2.92, 2.92, 3.13]) box(x, 1.22, -23.23, 0.039, 0.71, 0.07, edge);
  box(-14.9, 2.84, -18, 9.75, 1.04, 0.18, deep);
  for (let j = -19; j <= -11; j++) box(j, 2.85, -17.88, 0.073, 1.08, 0.08, dark);
  for (const x of [-7.6, -4.1, 4.1, 7.6]) {
    post(x, 0, -14.88, 0.14, 0.44, tan, 0.25);
    post(x, 0.37, -14.88, 0.27, 0.07, tan);
    plant(x, -14.88, 0.64, 'lily', 0.44);
  }
  for (let i = 0; i < 3; i++) {
    const y = 3.6 + i * 4.65;
    folded(y);
    if (i === 2) break;
    box(0, y + 3.07, midZ, 40.3, 1.54, 18.7, white);
    for (const s of [-1, 1]) {
      const z = midZ + s * 9.45;
      box(0, y + 4.12, z, 40.5, 0.97, 0.13, glass);
      box(s * 20.24, y + 4.12, midZ, 0.13, 0.97, 18.9, glass);
      for (const h of [3.64, 4.59]) {
        box(0, y + h, z, 40.56, 0.09, 0.23, dark);
        box(s * 20.27, y + h, midZ, 0.2, 0.09, 18.92, dark);
      }
      for (let j = 0; j <= 34; j++) {
        const x = -20.25 + (j * 40.5) / 34;
        box(x, y + 4.12, z, 0.1, 0.95, 0.23, dark);
        if (j % 7 === 1) box(x + 0.48, y + 4.12, z, 0.068, 0.95, 0.23, dark);
      }
      for (let j = 0; j <= 16; j++)
        box(s * 20.27, y + 4.12, midZ - 9.45 + (j * 18.9) / 16, 0.2, 0.95, 0.09, dark);
    }
  }
  world.solid(0, 9.5, midZ, 40.5, 11.8, 18.9);
  // Traditional right-to-left lettering attached to the sloping face.

  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 1.21;
    const t = canvasMap(160, 160, (g) => {
      g.fillStyle = '#161717';
      g.font = '900 130px "Songti TC","PMingLiU",serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('館書圖忠胡'[i], 80, 80);
    });
    const m = material(0xffffff, t, 0, 0, { alphaTest: 0.35, side: T.DoubleSide });
    const sign = new T.PlaneGeometry(0.74, 0.86);
    sign.rotateX(0.78);
    add(sign, m, x, 4.18, -14.35);
  }
  for (const x of [-5.55, 5.55]) {
    post(x, 15.22, -27.6, 1.61, 0.68, white);
    post(x, 15.75, -27.6, 1.64, 0.1, grey);
  }
  post(5.4, 15.22, -23.2, 0.038, 4.86, metal);
  // Noticeboard, recessed book return and poster windows below the eaves.
  const boardMap = canvasMap(768, 288, (g, w, h) => {
    g.fillStyle = '#294742';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ebe3ca';
    g.font = '700 24px "PingFang TC",sans-serif';
    g.fillText('聯合書院胡忠圖書館    •    WU CHUNG LIBRARY', 24, 37);
    const colors = ['#9a343c', '#33506f', '#e8ae52', '#007359', '#846283', '#2f615b'];
    for (let j = 0; j < 6; j++) {
      const x = 21 + j * 122;
      g.fillStyle = '#f2ede3';
      g.fillRect(x, 58, 112, 201);
      g.fillStyle = colors[j];
      g.fillRect(x, 58, 112, 104);
      g.fillStyle = '#fff3d9';
      g.font = '600 16px Arial';
      g.fillText(['READ', 'BOOKS', 'ART', 'STUDY', 'CULTURE', 'HISTORY'][j], x + 9, 86);
      for (let i = 0; i < 5; i++) g.fillRect(x + 9 + i * 15, 101, 10, 22 + random() * 33);
      g.fillStyle = '#78675a';
      for (let i = 0; i < 10; i++) g.fillRect(x + 8, 170 + i * 8, 48 + random() * 47, 2.1);
    }
  });
  const board = material(0xffffff, boardMap, 0, 0, { emissiveMap: boardMap, emissive: 0x676659 });
  box(-13.49, 1.51, -17.95, 3.44, 1.35, 0.22, dark, true);
  add(new T.PlaneGeometry(3.31, 1.24), board, -13.49, 1.51, -17.824);
  box(-17.49, 1.61, -17.91, 1.21, 0.97, 0.31, metal, true);
  box(-17.49, 1.32, -17.74, 0.88, 0.17, 0.12, dark);
  lettering('還書箱', -17.49, 1.75, -17.73, 0.76, 0.36, '#f6f1de');
  box(-0.03, 0.014, -22.35, 8.12, 0.03, 1.68, dark);
  for (const x of [-7.5, -2.5, 2.5, 7.5, 14.5]) {
    box(x, 3.39, -18.3, 1.44, 0.09, 0.19, metal);
    box(x, 3.34, -18.3, 1.31, 0.04, 0.16, edge);
  }
  for (const x of [-6.08, 6.08]) {
    box(x, 0.28, -20.95, 0.82, 0.56, 0.85, grey, true);
    plant(x, -20.95, 1.08, 'bush', 0.48);
  }
  // Weathered concrete tank rising behind the roof, separated central slit.
  const tx = 2.6,
    tz = -35.75;
  box(tx, 13.32, tz, 5.44, 26.64, 5.84, old, true);
  box(tx, 27.16, tz, 5.48, 4.13, 9.19, old, true);
  for (const s of [-1, 1]) {
    box(tx + s * 2.746, 14.96, tz, 0.11, 29.66, 1.06, dark);
    for (const n of [-1, 1]) post(tx + s * 2.81, 0, tz + n * 0.75, 0.27, 29.9, old);
    for (const y of [29.49, 29.89]) {
      box(tx + s * 2.58, y, tz, 0.045, 0.047, 8.74, edge);
      box(tx, y, tz + s * 4.35, 5.2, 0.047, 0.045, edge);
    }
    for (let j = -3; j <= 3; j++) post(tx + s * 2.58, 29.19, tz + j * 1.45, 0.023, 0.72, edge);
    for (let j = -2; j <= 2; j++) post(tx + j * 1.29, 29.19, tz + s * 4.35, 0.023, 0.72, edge);
  }

  // The shaded arcade passes through both lateral wings.
  for (const s of [-1, 1]) {
    const x = 34.1 * s;
    box(x, 1.86, 15.4, 10.3, 3.72, 24.8, grey, true);
    box(x, 1.86, -15.4, 10.3, 3.72, 24.8, grey, true);
    for (let j = 0; j <= 12; j++)
      if (j !== 6) box(s * 27.5, 1.86, -27 + j * 4.5, 0.54, 3.72, 0.54, white, true);
    box(x, 3.78, 0, 14.3, 0.54, 56.7, grey, true);
    const floors = s > 0 ? 3 : 1;
    for (let n = 0; n < floors; n++) {
      const y = 4.06 + n * 3.46;
      box(x, y + 1.72, 0, 12.74, 3.44, 55.26, white, true);
      box(x, y + 3.31, 0, 13.76, 0.39, 56.28, white);
      for (const m of [-1, 1]) {
        const u = x + m * 6.43;
        for (let j = -4; j <= 4; j++) {
          box(u, y + 1.68, j * 6, 0.19, 2.36, 5.66, glass);
          for (let k = -2; k <= 2; k++)
            box(u + 0.23 * m, y + 1.68, j * 6 + k * 1.2, n === 0 ? 0.8 : 0.39, 2.65, 0.17, white);
        }
        box(u, y + 2.01, 0, 0.31, 0.11, 54, dark);
        for (let k = -4; k <= 4; k++) box(u + 0.26 * m, y + 1.69, 3 + 6 * k, 0.62, 2.81, 0.11, white);
        box(u, y + 0.39, 0, 0.78, 0.17, 55.7, white);
        box(x, y + 1.71, m * 27.73, 11.4, 2.34, 0.26, deep);
        for (let j = -4; j <= 4; j++) box(x + 1.3 * j, y + 1.71, m * 27.84, 0.22, 2.45, 0.51, white);
      }
    }
    // The library looks west, with T.C. Cheng to its north, Tsang Shiu Tim to the south.
    lettering(
      s > 0 ? '樓添肇曾' : '樓材棟鄭',
      s * 26.918,
      3.78,
      0,
      6.4,
      0.64,
      '#111515',
      '900 125px "Songti TC",serif',
      -s * pi * 0.5,
    );
    for (const z of [-24, -13, 13, 24]) {
      box(s * 28.91, 1.37, z, 0.21, 2.67, 5.6, deep);
      box(s * 28.81, 2.68, z, 0.19, 0.16, 5.64, metal);
      for (let k = -2; k <= 2; k++) box(s * 28.77, 1.37, z + k * 1.12, 0.135, 2.73, 0.063, dark);
      box(s * 28.77, 1.19, z, 0.11, 0.042, 5.57, edge);
    }
  }
  function lamp(x, z) {
    post(x, 0, z, 0.089, 0.62, dark);
    post(x, 0.6, z, 0.127, 0.25, grey, 0.146);
    for (const s of [-1, 1]) box(x + s * 0.101, 0.72, z + 0.089, 0.021, 0.32, 0.022, dark);
    for (let j = 0; j < 6; j++) post(x, 0.61 + j * 0.048, z, 0.135 + j * 0.003, 0.022, dark);
    post(x, 0.867, z, 0.162, 0.04, dark, 0.13);
    world.solid(x, 0.45, z, 0.175, 0.9, 0.175);
  }
  for (const [x, z] of [
    [-18, 5.6],
    [-11, -1.85],
    [6, 4.07],
    [14.96, 10.2],
    [10.49, 16.7],
    [16, 4],
    [-15.6, 25.8],
    [-4.8, 27.8],
    [5.46, 24.55],
    [-19, 18],
    [-17.8, -6.2],
    [13.3, -6.9],
  ])
    lamp(x, z);
  for (const [x, z, s] of [
    [-21, -5, 1.68],
    [20, -5, 1.86],
    [20.91, 5, 1.62],
    [20.95, 17, 1.87],
    [-24, 14, 1.76],
    [-23, 26, 2.14],
    [18, 31, 1.58],
    [-14, 34, 1.73],
    [36, 35, 1.36],
    [-34, 34, 1.28],
    [26.21, -31, 1.53],
    [-24, -28, 1.43],
  ])
    plant(x, z, s);
  for (const s of [-1, 1]) {
    for (const z of [-16, -9, 9, 18, 28]) {
      for (let j = -1; j <= 1; j++) plant(s * 25.1, z + j, 1.05, 'bush');
    }
    for (const z of [11, 29]) for (let j = 0; j < 3; j++) plant(s * (22 + j * 1.2), z, 1.31, 'conifer');
  }
  for (const [x, z, a] of [
    [7.81, 24, 0.57],
    [8.92, 23.6, 0.49],
    [8.9, 24.46, 0.61],
  ]) {
    const g = new T.IcosahedronGeometry(a, 1);
    g.scale(1.34, 0.9, 1.08);
    g.rotateY(rnd(0, pi));
    const p = g.attributes.position,
      uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      let dx = p.getX(i),
        dy = p.getY(i),
        dz = p.getZ(i);
      const value = 1 + 0.14 * Math.sin(dx * 15 + dy * 11) + 0.05 * Math.sin(19 * dz + dy * 9);
      uv.setXY(i, dx + dz * 0.39, dy + dz * 0.12);
      p.setXYZ(i, dx * value, dy * value, dz * value);
    }
    g.computeVertexNormals();
    add(g, old, x, 0.1, z);
    world.solid(x, 0.24, z, 1, 0.48, 0.8);
  }
  // Original brushed-metal forms in the sculpture garden at the end of the lawn.
  const silver = material(0xc1cad0, null, 0, 0, { roughness: 0.33, metalness: 0.31 });
  const stone = material(0xa0978d, tileMap, 1.4);
  function ribbon(cx, cz, points, thickness, width, angle) {
    const rail = new T.CatmullRomCurve3(points.map((q) => new V(...q)));
    const p = [],
      uv = [],
      idx = [],
      q = rail.getSpacedPoints(32);
    for (let j = 0; j <= 32; j++) {
      const dir = q[Math.min(32, j + 1)]
        .clone()
        .sub(q[Math.max(0, j - 1)])
        .normalize();
      const n = new V(-dir.y, dir.x, 0).normalize(),
        f = new V().crossVectors(dir, n).normalize();
      for (const [a, b] of [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ]) {
        p.push(
          ...q[j]
            .clone()
            .addScaledVector(n, (a * thickness) / 2)
            .addScaledVector(f, (b * width) / 2)
            .toArray(),
        );
        uv.push(a, j / 32);
      }
      if (j)
        for (let i = 0; i < 4; i++) {
          const a = j * 4 + i,
            b = j * 4 + ((i + 1) % 4);
          idx.push(a - 4, b - 4, b, a - 4, b, a);
        }
    }
    idx.push(0, 3, 2, 0, 2, 1, 128, 129, 130, 128, 130, 131);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    const flat = g.toNonIndexed();
    flat.computeVertexNormals();
    add(flat, silver, cx, 0.43, cz, angle);
  }
  box(13.56, 0.21, 33.11, 3.06, 0.42, 2.22, stone, true);
  ribbon(
    13.56,
    33.11,
    [
      [-0.83, 2.75, 0.1],
      [-1.15, 1.02, 0],
      [-0.81, 0.3, 0.12],
      [-0.11, 0.16, 0.22],
      [0.73, 0.39, 0.11],
      [0.97, 1.28, -0.12],
      [0.64, 2.05, -0.32],
    ],
    0.33,
    0.64,
    -0.28,
  );
  ribbon(
    13.56,
    33.11,
    [
      [0.06, 0.02, -0.01],
      [0.03, 0.82, -0.43],
      [0.42, 1.28, -0.42],
      [0.16, 2, 0.09],
      [0.11, 2.96, 0.34],
    ],
    0.26,
    0.41,
    -0.28,
  );
  world.solid(13.56, 1.65, 33.11, 2.25, 2.48, 1.03);
  box(-9, 1.2, 34, 6.4, 1.79, 0.31, old, true);
  box(-9, 0.18, 34, 6.86, 0.36, 0.67, grey, true);
  lettering('聯合書院', -9, 1.42, 34.18, 4.94, 1.16, '#282727');
  lettering('UNITED COLLEGE', -9, 0.75, 34.18, 4.42, 0.61, '#2f332d', '600 81px Arial');
  for (const x of [-13, -5]) plant(x, 34, 1.2, 'bush');
  for (let j = 0; j < 10; j++) plant(-12.3 + 0.69 * j, 33.21, 1.09, 'bush');
  for (const s of [-1, 1])
    for (const z of [-21, 21]) {
      const x = 25.97 * s;
      for (let k = -1; k <= 1; k++) box(x + k * 0.203, 0.45, z, 0.193, 0.085, 2.63, tan);
      box(x + 0.25 * s, 0.72, z, 0.04, 0.44, 2.63, tan);
      for (const d of [-0.89, 0.89]) {
        box(x, 0.2, z + d, 0.49, 0.4, 0.22, grey);
        box(x + 0.26 * s, 0.62, z + d, 0.082, 0.63, 0.044, metal);
      }
      world.solid(x, 0.45, z, 0.63, 0.9, 2.64);
    }
}
