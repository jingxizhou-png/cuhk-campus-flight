import * as T from 'three';

// Lake Ad Excellentiam. Local profiles are tied to the survey's two path
// elevations. The survey includes baked daylight, so shade these surfaces
// once, at construction, and submit them as one small indexed mesh.
export function addLakeside(scene) {
  const p = [],
    c = [],
    idx = [],
    sun = new T.Vector3(0.57, 0.86, 0.37).normalize();
  const n = new T.Vector3(),
    pi = Math.PI,
    tau = pi * 2;
  const cx = 453.96,
    cz = 381.55;
  let seed = 617;
  function rand() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function place(g, tint, ao = 1) {
    const pos = g.attributes.position,
      norm = g.attributes.normal,
      start = p.length / 3;
    const col = new T.Color(tint);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i),
        y = pos.getY(i),
        z = pos.getZ(i);
      p.push(x, y, z);
      n.fromBufferAttribute(norm, i);
      const direct = Math.max(0, n.dot(sun));
      const sky = 0.39 + 0.13 * n.y,
        sunlit = 0.64 * direct;
      const a = typeof ao === 'number' ? ao : ao(x, y, z);
      c.push(
        col.r * (sky * 0.84 + sunlit * 1.09) * a,
        col.g * (sky * 0.97 + sunlit) * a,
        col.b * (sky * 1.18 + sunlit * 0.85) * a,
      );
    }
    if (g.index) for (const i of g.index.array) idx.push(i + start);
    else for (let i = 0; i < pos.count; i++) idx.push(i + start);
    g.dispose();
  }
  function drum(x, z, r, y, h, tint, sides = 16, ao = 1, top = r) {
    place(new T.CylinderGeometry(top, r, h, sides).translate(x, y + h / 2, z), tint, ao);
  }
  function turn(profile, tint, ao = 1, sides = 80) {
    place(
      new T.LatheGeometry(
        profile.map(([x, y]) => new T.Vector2(x, y)),
        sides,
      ).translate(cx, 0, cz),
      tint,
      ao,
    );
  }
  // A short pitched beam. Its width runs across the local longitudinal axis.
  function beam(a, b, width, height, tint, ao = 1, lap = 0) {
    const d = b.clone().sub(a),
      m = b.clone().lerp(a, 0.5);
    place(
      new T.BoxGeometry(width, height, d.length() + lap)
        .rotateX(-Math.asin(d.y / d.length()))
        .rotateY(Math.atan2(d.x, d.z))
        .translate(m.x, m.y, m.z),
      tint,
      ao,
    );
  }
  const polar = (a, r, y) => new T.Vector3(cx + Math.sin(a) * r, y, cz + Math.cos(a) * r);
  // Stone rings with the eave shadow fading towards the outer steps.
  drum(cx, cz, 3.91, 4.95, 0.515, 0xac9f89, 88, 0.72);
  drum(cx, cz, 3.71, 5.462, 0.188, 0xb8af9c, 88, 0.83);
  drum(cx, cz, 3.35, 5.65, 0.135, 0xcdc5b8, 88, 0.85);
  drum(cx, cz, 3.07, 5.785, 0.12, 0xbeb6a7, 88, 0.57);
  turn(
    [
      [3.08, 5.9],
      [3.05, 5.93],
      [2.74, 5.93],
      [2.35, 5.93],
      [1.25, 5.93],
      [0, 5.93],
    ],
    0xd0c8b8,
    (x, y, z) => 0.28 + Math.max(0, Math.hypot(x - cx, z - cz) - 1.5) * 0.24,
  );
  const red = 0xa63d2a;
  for (let i = 0; i < 6; i++) {
    const a = (i * pi) / 3,
      b = ((i + 1) * pi) / 3;
    const { x, z } = polar(a, 2.4, 0);
    drum(x, z, 0.223, 5.93, 0.14, 0x9b9180, 12, 0.65);
    drum(x, z, 0.197, 6.07, 0.18, 0xb8afa2, 16, 0.67, 0.165);
    drum(x, z, 0.154, 6.25, 2.48, red, 20, (_, y) => 0.88 - (y - 6.25) * 0.16);
    drum(x, z, 0.17, 6.23, 0.055, 0x772f20);
    drum(x, z, 0.203, 8.45, 0.11, red, 16, 0.53, 0.234);
    drum(x, z, 0.23, 8.56, 0.22, 0x832218, 8, 0.52, 0.34);
    const span = (r, y, w, h, tint, ao) => beam(polar(a, r, y), polar(b, r, y), w, h, tint, ao, 0.04);
    span(2.4, 8.685, 0.278, 0.26, 0x872b1c, 0.54);
    span(2.4, 8.58, 0.3, 0.04, 0xd9ac61, 0.6);
    if (i !== 1 && i !== 4) {
      span(2.4, 6.37, 0.42, 0.105, 0x9f8a73, 0.59);
      span(2.57, 6.78, 0.088, 0.089, 0xa4321e, 0.7);
      for (const f of [0.25, 0.75]) {
        const q = polar(a, 2.4, 0).lerp(polar(b, 2.4, 0), f);
        drum(q.x, q.z, 0.082, 5.92, 0.42, 0x8c7764, 8, 0.5);
      }
      for (let j = 1; j < 10; j++) {
        const q = polar(a, 2.57, 0).lerp(polar(b, 2.57, 0), j / 10);
        drum(q.x, q.z, 0.025, 6.39, 0.38, 0x883520, 6, 0.7);
      }
    }
    const arch = (f) =>
      polar(a, 2.4, 8.065 + 0.42 * Math.sqrt(Math.max(0, 4 * f * (1 - f)))).lerp(
        polar(b, 2.4, 8.065 + 0.42 * Math.sqrt(Math.max(0, 4 * f * (1 - f)))),
        f,
      );
    for (let j = 0; j < 14; j++) {
      const q = arch(j / 14),
        u = arch((j + 1) / 14);
      beam(q, u, 0.205, 0.116, red, 0.56, 0.035);
      const m = q.clone().lerp(u, 0.5);
      beam(m, new T.Vector3(m.x, 8.57, m.z), 0.13, 0.18, 0x872d20, 0.56);
    }
  }
  // Painted purlins, rafters, glazed roof, tapered half-round tile caps.
  turn(
    [
      [0, 8.79],
      [2.4, 8.79],
      [3.38, 8.895],
      [3.38, 9.01],
    ],
    0x892e20,
    0.65,
  );
  turn(
    [
      [3.345, 8.898],
      [3.38, 8.914],
      [3.38, 8.948],
    ],
    0xd7a76c,
    0.7,
  );
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40;
    beam(polar(a, 2.25, 8.733), polar(a, 3.3, 8.86), 0.071, 0.115, 0x9d331e, 0.72);
  }
  const h = (r) => 9.04 + 0.195 * (3.46 - r) + 1.53 * (1 - r / 3.46) ** 3.1;
  let profile = [
    [3.41, 8.966],
    [3.46, 8.98],
  ];
  for (let i = 0; i <= 16; i++) {
    const r = 3.46 - i * 0.202;
    if (i) profile.push([r + 0.018, h(r) - 0.028]);
    profile.push([r, h(r)]);
  }
  turn(profile, 0x6f8a70);
  const radialCount = 84;
  for (let k = 0; k < radialCount; k++) {
    const a = (tau * k) / radialCount;
    const points = [];
    for (let i = 0; i <= 11; i++) {
      const r = 0.235 + (3.24 * i) / 11;
      points.push(polar(a, r, h(Math.min(r, 3.46)) + 0.007));
    }
    const rib = new T.TubeGeometry(new T.CatmullRomCurve3(points), 11, 0.043, 6, false);
    const pos = rib.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const point = points[Math.floor(i / 7)];
      const s = 0.17 + 0.83 * Math.pow(((i / 7) | 0) / 11, 0.66);
      pos.setXYZ(
        i,
        point.x + (pos.getX(i) - point.x) * s,
        point.y + (pos.getY(i) - point.y) * s,
        point.z + (pos.getZ(i) - point.z) * s,
      );
    }
    rib.computeVertexNormals();
    place(rib, 0x8da77f, 0.86 + rand() * 0.2);
    const e = polar(a, 3.454, 9.006);
    place(new T.SphereGeometry(0.071, 7, 5).scale(0.93, 1.11, 0.93).translate(e.x, e.y, e.z), 0x88a579);
  }
  turn(
    [
      [0.32, 10.78],
      [0.32, 10.94],
      [0.29, 10.98],
      [0.25, 11.01],
      [0.145, 11.13],
      [0.134, 11.2],
      [0.19, 11.24],
      [0.154, 11.28],
      [0.095, 11.31],
      [0.14, 11.42],
      [0.116, 11.51],
      [0.065, 11.558],
      [0, 11.66],
    ],
    0x708566,
    1,
    22,
  );
  // Evergreen planting conceals the join at the back of the pavilion,
  // where the aerial survey connected the tree canopy to the roof.
  const greens = [0x728266, 0x516755, 0x61765c, 0x778457, 0x5c6e59, 0x62775b];
  function planting(x, y, z, s, h, b) {
    const bush = new T.SphereGeometry(1, 10, 7).scale(s, h, s).translate(x, y, z);
    const pos = bush.attributes.position;
    for (let j = 0; j < pos.count; j++) {
      const k = 0.07 * Math.sin(13 * pos.getX(j) + 11 * pos.getZ(j) + 24 * pos.getY(j));
      pos.setXYZ(j, pos.getX(j) + k, pos.getY(j) - k, pos.getZ(j) + k);
    }
    place(
      bush,
      greens[Math.floor(greens.length * rand())],
      (a, q) => b * (0.46 + 0.47 * rand() + (0.38 * (q - y)) / h),
    );
  }
  for (let j = 0; j < 26; j++) {
    const a = pi * 1.5 - 1.06 + (2.12 * j) / 25;
    const { x, z } = polar(a, 4.3 + rand() * 0.16, 0);
    const height = 0.65 + (0.9 + rand() * 0.55) * Math.sin((j / 25) * pi);
    planting(x, 5.25 + 0.73 * height, z, 0.97, height, 0.65);
    planting(x + 0.57, 5.94, z, 0.55 + 0.28 * rand(), 0.63 + rand() * 0.28, 0.82);
  }
  for (let j = 0; j < 8; j++) {
    const a = pi - 0.44 + 0.144 * j;
    const { x, z } = polar(a, 4.27, 0);
    const h = 0.66 + rand() * 0.39;
    planting(x, 5.77, z, 0.69 + rand() * 0.27, h, 0.93);
    planting(x + 0.07, 5.46, z + 0.18, 0.61 + rand() * 0.25, 0.69, 0.8);
  }
  // North footbridge. The old deck stops short of both shorelines. Continue
  // to the path at both ends and fit the crown to its surveyed centreline.
  const angle = 0.204;
  function at(x, y, z) {
    return new T.Vector3(
      450.76 + Math.cos(angle) * x + Math.sin(angle) * z,
      y,
      361.14 + Math.cos(angle) * z - Math.sin(angle) * x,
    );
  }
  const deck = (t) => 5.47 + 0.11 * t + 1.07 * (1 - t * t);
  const arch = (t) => 5.865 - 3.35 * t * t;
  const length = 7.8;
  function segment(x, t, u, offset, w, h, tint, ao = 1, curve = deck, lap = 0.005) {
    beam(at(x, curve(t) + offset, t * length), at(x, curve(u) + offset, u * length), w, h, tint, ao, lap);
  }
  for (let i = 0; i < 40; i++) {
    const t = i / 20 - 1,
      u = t + 0.05;
    segment(0, t, u, -0.17, 2.24, 0.3, 0xb4ab98, 0.8);
    segment(0, t, u, -0.016, 2.245, 0.032, 0xd2bfa9, 0.85 + rand() * 0.14, deck, -0.007);
    for (const side of [-1, 1]) {
      const x = side * 1.05;
      // Side panels and the voussoirs along the arch.
      const base = Math.max(3.8, arch((t + u) / 2));
      const cap = deck((t + u) / 2) - 0.13;
      const m = at(side * 1.052, (base + cap) / 2, ((t + u) * length) / 2);
      place(
        new T.BoxGeometry(0.128, cap - base + 0.13, 0.395).rotateY(angle).translate(m.x, m.y, m.z),
        0x9a978e,
        0.82 + rand() * 0.13,
      );
      if (base > 3.8)
        segment(side * 1.07, t, u, 0, 0.23, 0.29, 0xbbb8ae, 0.85 + rand() * 0.13, arch, -0.005);
      segment(x, t, u, 0.073, 0.235, 0.142, 0xb8b4ae);
      segment(side * 0.89, t, u, 0.004, 0.107, 0.01, 0x756b5d);
    }
  }
  for (const side of [-1, 1]) {
    const x = side * 1.042;
    for (let i = 0; i <= 12; i++) {
      const t = i / 6 - 1,
        u = t + 1 / 6;
      const q = at(x, deck(t), t * length);
      const post = (w, h, y, col) =>
        place(new T.BoxGeometry(w, h, w).rotateY(angle).translate(q.x, q.y + y, q.z), col);
      post(0.193, 1.045, 0.51, 0xbdb8af);
      post(0.239, 0.081, 0.195, 0xbeb3a1);
      post(0.238, 0.093, 1.027, 0xd6cbbb);
      drum(q.x, q.z, 0.123, q.y + 1.073, 0.082, 0xc7bfae, 8, 1, 0.071);
      if (i === 12) continue;
      segment(x, t, u, 0.913, 0.141, 0.11, 0xd0ccc5);
      segment(x, t, u, 0.685, 0.126, 0.088, 0xbeb9ad);
      segment(x, t, u, 0.38, 0.108, 0.416, 0xb9b7b0);
      segment(x + side * 0.055, t + 0.025, u - 0.025, 0.384, 0.022, 0.244, 0x8f8b83);
      segment(x + side * 0.064, t + 0.031, u - 0.031, 0.385, 0.02, 0.176, 0xb4afa5);
    }
  }
  // The discard in the survey material also clears the original flat
  // bridge. Reconnect both banks under the arch with shadowed lake water.
  for (let i = 0; i < 28; i++) {
    const t = i / 14 - 1,
      u = t + 1 / 14;
    segment(0, t, u, 0, 2.22, 0.129, 0x655d50, 0.45, arch, 0.018);
  }
  const water = at(0, 4.114, 0);
  place(
    new T.PlaneGeometry(3.2, 11.7, 7, 3)
      .rotateX(-pi / 2)
      .rotateY(angle)
      .translate(water.x, water.y, water.z),
    0x314960,
    (x, y, z) => 0.54 + 0.54 * Math.abs(x - 450.76 - 0.207 * (z - 361.14)),
  );
  const g = new T.BufferGeometry();
  g.setIndex(idx);
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3));
  const obj = new T.Mesh(
    g,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false }),
  );
  // World-space grain and contact shade are stationary when the camera
  // moves. A small mipmapped noise map avoids subpixel flicker in flight.
  const grain = new T.DataTexture(
    new Uint8Array(128 * 128).map(() => rand() * 256),
    128,
    128,
    T.RedFormat,
  );
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.magFilter = T.LinearFilter;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  obj.material.onBeforeCompile = (shader) => {
    shader.uniforms.mineral = { value: grain };
    shader.vertexShader =
      'varying vec3 localPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPoint=position;',
      );
    shader.fragmentShader =
      'varying vec3 localPoint; uniform sampler2D mineral;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec3 v=localPoint-vec3(453.96,0.,381.55);
      vec2 uvStone=v.xz+vec2(.71,-.32)*v.y;
      float grain=texture2D(mineral,uvStone*.23).r-.5;
      float mottling=texture2D(mineral,uvStone*.027).r-.5;
      float a=1.+.15*grain+.09*mottling;
      if(v.z < -10.){
        vec2 lane=localPoint.xz-vec2(450.76,361.14);
        float x=dot(lane,vec2(.979,-.2026));
        float z=dot(lane,vec2(.2026,.979));
        if(v.y>5.2 && abs(x)<.96){
          float slant=(x-.46)*1.7;
          float post=abs(fract((z+.62*(1.-x))/1.3+.5)-.5);
          float shade=max(smoothstep(-.10,.02,slant),smoothstep(.18,.25,x)*(1.-smoothstep(.06,.14,post)));
          a*=1.-.49*shade;
        }
        a*=.64+.36*smoothstep(4.25,6.21,v.y);
      } else if(v.y<8.7){
        float radius=length(v.xz);
        float angle=atan(v.x,v.z);

        float column=abs(fract(angle*.95492966+.5)-.5);
        float foot=length(vec2(radius-2.4,column*2.51));
        if(v.y<=5.95)a*=.61+.39*smoothstep(.18,.69,foot);
        if(v.y<5.97)a*=.64+.36*smoothstep(1.32,4.3,length(v.xz+vec2(1.54,1.08)));
        if(radius>3.06 && diffuseColor.g>1.06*diffuseColor.r)
          a*=.93+.38*grain+.44*mottling+.65*(texture2D(mineral,vec2(v.x+v.z,v.y)*.16).r-.5);
      }
      diffuseColor.rgb*=a;
    `,
      );
  };
  obj.name = 'Lake Ad Excellentiam · pavilion and stone footbridge';
  scene.add(obj);
  // Fade the contact of the foundation into the existing irregular path.
  const contact = new T.RingGeometry(3.69, 4.46, 64, 1).rotateX(-pi / 2);
  const shade = [];
  for (let i = 0; i < contact.attributes.position.count; i++)
    shade.push(0.033, 0.046, 0.054, i < 65 ? 0.59 : 0);
  contact.setAttribute('color', new T.Float32BufferAttribute(shade, 4));
  const shadow = new T.Mesh(
    contact,
    new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  shadow.position.set(cx, 5.48, cz);
  shadow.name = 'Lake Ad Excellentiam · foundation shade';
  scene.add(shadow);
}
