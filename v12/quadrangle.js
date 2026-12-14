import * as T from 'three';

// Survey coordinates, east/up/south. Photos used for the two elevations:
// https://www.cpr.cuhk.edu.hk/tc/cuhkphoto/university-main-campus/
// https://www.conferencecentre.cuhk.edu.hk/tc/planner-resources/guide-for-foreign-visitors/explore-cuhk/landmarks/
export function addQuadrangle(scene) {
  const gate = new T.Group();
  gate.name = '仲門 · The Gate of Wisdom';
  gate.rotation.y = Math.PI * 0.5;
  gate.position.set(47.67, 100.87, 1.23);
  scene.add(gate);
  let seed = 329;
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function texture(w, h, paint) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    paint(ctx, w, h);
    const t = new T.CanvasTexture(canvas);
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  function grit(g, w, h, k) {
    const img = g.getImageData(0, 0, w, h),
      a = img.data;
    for (let i = 0; i < a.length; i += 4) {
      let s = (rand() - 0.5) * k;
      a[i] += s;
      a[i + 1] += s;
      a[i + 2] += s;
    }
    g.putImageData(img, 0, 0);
  }
  // A carved bronze arch. Each form is faceted in depth as well as in
  // silhouette, with independent chisel planes, joints and casting grain.
  const copperMap = texture(768, 768, (g, w, h) => {
    g.fillStyle = '#48433f';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 2500; j++) {
      const x = rand() * w,
        y = rand() * h,
        r = rand() * 60;
      g.fillStyle = ['#dbceb00e', '#311d1420', '#8d968e12', '#4e472827'][j % 4];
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
      g.strokeStyle = ['#31231a64', '#433a2d66', '#c5bba829', '#adab8e1d'][i % 4];
      g.lineWidth = rand() * 0.75;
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
    grit(g, w, h, 27);
  });
  copperMap.wrapS = copperMap.wrapT = T.RepeatWrapping;
  const carvings = [],
    tints = [],
    coords = [];
  const sun = new T.Vector3(-0.65, 1, 0.43).normalize();
  function chunk(points, angle = 0.04, shade = 1, depth = 1.08, warp = 0.055) {
    const front = points.map(([u, v, d]) => [(u - 447) * 0.0171, (322 - v) * 0.0166, d * 0.92]);
    const back = front.map(([x, y, z]) => [
      x + rand() * 0.06 - 0.03,
      y,
      z - depth * 0.92 - rand() * 0.06,
    ]);
    const c = Math.cos(angle),
      s = Math.sin(angle);
    const center = (a) => a.reduce((p, v) => p.map((x, i) => x + v[i] / a.length), [0, 0, 0]);
    const A = center(front),
      B = center(back),
      mid = center([A, B]);
    A[2] += warp;
    B[2] -= warp;
    function tri(a, b, p, k, edge = false) {
      const n = new T.Triangle(...[a, b, p].map((v) => new T.Vector3(...v))).getNormal(
        new T.Vector3(),
      );
      if (n.dot(new T.Vector3(...center([a, b, p])).sub(new T.Vector3(...mid))) < 0) n.negate();
      const light =
        0.4 + Math.max(n.y, 0) * 0.36 + Math.max(0, n.dot(sun)) * 0.99 - Math.max(-n.y, 0) * 0.23;
      for (const [x, y, z] of [a, b, p]) {
        carvings.push(x, y, z);
        const u = edge ? x + z : x,
          v = edge ? y - z : y;
        coords.push((u * c - v * s) / 1.4, (u * s + v * c) / 1.4);
        const t =
          light * shade * k * 1.08 * (0.95 + rand() * 0.1) * (1 - 0.48 * Math.max(0, 1 - y * 0.95));
        const sky = Math.max(0, 1 - n.dot(sun));
        tints.push(t, t * (1 + sky * 0.05), t * (1 + sky * 0.18));
      }
    }
    for (let i = 0; i < front.length; i++) {
      const j = (i + 1) % front.length;
      tri(A, front[i], front[j], 0.93 + rand() * 0.1);
      tri(B, back[j], back[i], 0.95);
      tri(front[j], front[i], back[i], 0.95, true);
      tri(back[i], back[j], front[j], 0.92, true);
    }
  }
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
      [590, 100, 1.09],
      [625, 139, 1.04],
      [579, 174, 1.22],
      [575, 177, 0.98],
    ],
    -0.62,
    1.17,
    1.2,
  );
  const sculpture = new T.BufferGeometry();
  sculpture.setAttribute('position', new T.Float32BufferAttribute(carvings, 3));
  sculpture.setAttribute('color', new T.Float32BufferAttribute(tints, 3));
  sculpture.setAttribute('uv', new T.Float32BufferAttribute(coords, 2));
  sculpture.computeVertexNormals();
  const copper = new T.MeshBasicMaterial({
    map: copperMap,
    side: T.DoubleSide,
    vertexColors: true,
    toneMapped: false,
  });
  copper.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 worldQ;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n worldQ=(modelMatrix*vec4(position,1.)).xyz;',
      );
    shader.fragmentShader =
      'varying vec3 worldQ;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 eyeQ=normalize(cameraPosition-worldQ);
      vec3 N=normalize(cross(dFdx(worldQ),dFdy(worldQ)));
      vec3 R=reflect(-eyeQ,N);
      float specular=pow(max(dot(R,normalize(vec3(.43,1.,.65))),0.),14.);
      float sky=smoothstep(-.1,.85,R.y);
      diffuseColor.rgb+=vec3(.013,.017,.022)*sky+specular*vec3(.064,.06,.046);
    `,
      );
  };
  gate.add(new T.Mesh(sculpture, copper));

  // Restore the paving underneath the survey's occluded span. The stone
  // joints and the cast shadow continue the ones visible beyond the cut.
  const granite = texture(768, 384, (g, w, h) => {
    g.fillStyle = '#e1d7d2';
    g.fillRect(0, 0, w, h);
    g.save();
    g.translate(w / 2, h / 2);
    g.scale(w / 9.6, h / 4.8);
    for (let x = -5.4; x < 5; x += 0.9)
      for (let z = -2.7; z < 2.5; z += 0.9) {
        g.fillStyle = 'rgba(255,255,250,' + rand() * 0.058 + ')';
        g.fillRect(x, z, 0.9, 0.9);
        g.strokeStyle = 'rgba(87,73,62,.22)';
        g.lineWidth = 0.006;
        g.strokeRect(x, z, 0.9, 0.9);
      }
    g.restore();
    g.save();
    g.fillStyle = '#7e8ba7';
    g.filter = 'blur(5.1px)';
    g.beginPath();
    // Contour measured on the original photographed ground plane.
    for (const [u, v] of [
      [416, 322],
      [408, 295],
      [440, 272],
      [463, 261],
      [484, 240],
      [521, 219],
      [558, 199],
      [630, 208],
      [633, 256],
      [679, 261],
      [731, 279],
      [737, 335],
      [675, 340],
      [670, 327],
      [647, 323],
      [620, 315],
      [576, 323],
      [542, 298],
      [555, 277],
      [550, 246],
      [532, 247],
      [526, 263],
      [490, 286],
      [465, 329],
    ]) {
      g.lineTo(w * 0.5 + (u - 505) * 2.25, h * 0.5 + (v - 304) * 2.23);
    }
    g.fill();
    g.restore();
    for (const x of [-2.38, 1.54]) {
      const cx = w / 2 + x * 80;
      const shadow = g.createRadialGradient(cx, h / 2, 30, cx, h / 2, 123);
      shadow.addColorStop(0, 'rgba(39,29,23,.82)');
      shadow.addColorStop(0.35, 'rgba(64,45,28,.32)');
      shadow.addColorStop(1, 'rgba(105,86,58,0)');
      g.fillStyle = shadow;
      g.fillRect(cx - 128, h / 2 - 128, 256, 256);
    }
    grit(g, w, h, 21);
    const img = g.getImageData(0, 0, w, h);
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const a = T.MathUtils.smoothstep(Math.abs(i - w / 2) / 80, 3.84, 4.34);
        const b = T.MathUtils.smoothstep(Math.abs(j - h / 2) / 80, 1.84, 2.21);
        img.data[(j * w + i) * 4 + 3] = 255 * (1 - a) * (1 - b);
      }
    g.putImageData(img, 0, 0);
  });
  const apron = new T.PlaneGeometry(9.6, 4.8, 24, 24);
  apron.rotateX(-Math.PI / 2);
  const p = apron.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const fall = Math.max(0, Math.abs(p.getX(i)) - 4.05, (Math.abs(p.getZ(i)) - 1.93) * 1.8);
    p.setY(i, -fall * fall * 0.72);
  }
  gate.add(
    new T.Mesh(
      apron,
      new T.MeshBasicMaterial({
        map: granite,
        toneMapped: false,
        transparent: true,
        alphaTest: 0.01,
      }),
    ),
  );
  // Under the canopy the aerial reconstruction ends at an untextured
  // rectangle. Its surveyed edges are z = -2.74 / 4.70, soffit y = 103.71.
  // Model the dark glazing and shallow steps visible in CUHK photo 03.
  const glazing = texture(768, 256, (g, w, h) => {
    const gradient = g.createLinearGradient(0, 0, 0, h);
    ['#191b1e', '#313c42', '#24292c', '#353e44', '#212629'].forEach((c, i) =>
      gradient.addColorStop(i * 0.25, c),
    );
    g.fillStyle = gradient;
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 58; i++) {
      g.fillStyle = i % 2 ? '#a6babb0c' : '#0015211d';
      g.fillRect(rand() * w, 120 + rand() * 46, 8 + rand() * 45, 100);
    }
    for (const x of [0, 118, 216, 370, 398, 552, 650, 765]) {
      g.fillStyle = '#171c1f';
      g.fillRect(x, 0, 6, 256);
      g.fillStyle = '#636c6e';
      g.fillRect(x + 1, 0, 2, 256);
    }
    g.fillStyle = '#181e23';
    g.fillRect(0, 47, w, 7);
    g.fillStyle = '#646662';
    g.fillRect(0, 46, w, 1);
    grit(g, w, h, 9);
  });
  const doors = new T.Mesh(
    new T.PlaneGeometry(7.47, 2.55),
    new T.MeshBasicMaterial({ map: glazing }),
  );
  doors.rotation.y = Math.PI / 2;
  doors.position.set(21.5, 102.453, 0.98);
  scene.add(doors);
  const vertices = [],
    colours = [];
  function stone(x, y, z, l, h, d, col) {
    const box = new T.BoxGeometry(l, h, d).toNonIndexed();
    box.translate(x, y, z);
    vertices.push(...box.attributes.position.array);
    const n = box.attributes.normal;
    const base = new T.Color(col);
    for (let i = 0; i < n.count; i++) {
      const depth = (box.attributes.position.getX(i) - 21.4) / 4.3;
      const k = (n.getY(i) > 0.5 ? 1 : 0.74) * (0.52 + depth * 0.48);
      colours.push(k * base.r, k * base.g, k * base.b);
    }
    box.dispose();
  }
  stone(22.39, 100.86, 0.98, 1.9, 0.8, 7.42, 0x8e8580);
  for (let i = 0; i < 6; i++) {
    const h = 0.9 - i * 0.12;
    stone(23.53 + i * 0.38, 100.25 + h / 2, 0.98, 0.38, h, 7.42, 0xa79d92);
  }
  for (const z of [-2.71, 4.67]) {
    stone(23.52, 100.77, z, 4.21, 0.99, 0.16, 0xb1b2ac);
    for (let x = 21.6; x < 25.7; x += 1.3) stone(x, 101.72, z, 0.052, 0.92, 0.052, 0x949a9b);
    stone(23.52, 102.18, z, 4.21, 0.06, 0.06, 0x9ca2a4);
  }
  const threshold = new T.BufferGeometry();
  threshold.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  threshold.setAttribute('color', new T.Float32BufferAttribute(colours, 3));
  scene.add(new T.Mesh(threshold, new T.MeshBasicMaterial({ vertexColors: true })));
  return gate;
}
