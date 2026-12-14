import * as T from 'three';
import { rng, canvasMap } from './world.js';
const pi = Math.PI,
  V = T.Vector3;

// Shallow dark pool. The camera reflected about the water plane sees only
// geometry above it. Oblique near clipping prevents the surrounding paving
// and terrain from blocking the reflections of the trees.
function infinityPond(world) {
  const s = new T.Shape();
  s.moveTo(-11, 8.9);
  s.bezierCurveTo(-6.6, 5.9, -3.5, 5.9, 0, 10);
  s.lineTo(0, -10);
  s.bezierCurveTo(-3.5, -5.9, -6.6, -5.9, -11, -8.9);
  s.closePath();
  const mirror = new T.PerspectiveCamera(),
    proj = new T.Matrix4(),
    axis = new V(0, 1, 0),
    fwd = new V(),
    clip = new T.Plane(),
    c = new T.Vector4(),
    q = new T.Vector4();
  const target = new T.WebGLRenderTarget(576, 344, { depthBuffer: true, stencilBuffer: false });
  const u = {
    mirrorView: { value: proj },
    surface: { value: target.texture },
    amount: { value: 0 },
    t: { value: 0 },
  };
  const mat = new T.ShaderMaterial({
    uniforms: u,
    vertexShader: `
 uniform mat4 mirrorView;
 varying vec4 projected;varying vec3 pos;
 void main(){
  vec4 p=modelMatrix*vec4(position,1.);
  projected=mirrorView*p;pos=p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
 }`,
    fragmentShader: `
 uniform float t,amount;
 uniform sampler2D surface;
 varying vec4 projected;varying vec3 pos;
 void main(){
  vec2 uv=projected.xy/max(projected.w,.01)*.5+.5;
  vec2 a=pos.xz;
  float r1=sin(38.*a.x+3.*a.y+sin(6.*a.y+t)+t*2.2);
  float r2=sin(17.*a.x-5.*a.y+sin(2.2*a.x-t*.6)+t*1.5);
  vec2 wave=vec2(r2+.2*r1,r1+.36*r2)*.00125;
  vec3 ref=texture2D(surface,clamp(uv+wave,.002,.998)).rgb;
  vec3 eye=normalize(cameraPosition-pos);
  float fres=pow(1.-abs(eye.y),3.);
  vec2 seams=abs(fract(a*vec2(1.5,1.))-.5);
  float line=1.-smoothstep(.487,.498,max(seams.x,seams.y));
  vec3 base=vec3(.034,.076,.103)+.014*(1.-line);
  ref=mix(vec3(.25,.47,.68),ref,amount);
  vec3 shade=mix(base,ref*vec3(.80,.94,1.),.38+fres*.58);
  gl_FragColor=vec4(shade,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`,
  });
  const pool = new T.Mesh(new T.ShapeGeometry(s, 48), mat);
  pool.position.set(42, 0.021, -12);
  pool.rotation.set(-pi / 2, world.rotated ? -pi / 2 : 0, 0, 'YXZ');
  if (world.rotated) pool.position.applyAxisAngle(axis, -pi / 2);
  if (world.offset) pool.position.add(world.offset);
  pool.renderOrder = 1;
  world.scene.add(pool);
  let last = -100,
    prevFov = 0;
  const prevPosition = new V(),
    prevAngle = new T.Quaternion();
  pool.onBeforeRender = (renderer, scene, camera) => {
    const height = pool.position.y,
      d = camera.position.distanceTo(pool.position),
      now = performance.now();
    u.amount.value = 1 - T.MathUtils.smoothstep(d, 21, 33);
    if (!u.amount.value || camera.position.y <= height || camera === mirror) return;
    u.t.value = now / 1000;
    // Avoid sampling obsolete projections following teleportation or fast turns.
    if (
      now - last < 32 &&
      prevPosition.distanceToSquared(camera.position) < 0.09 &&
      Math.abs(prevAngle.dot(camera.quaternion)) > 0.9996 &&
      Math.abs(camera.fov - prevFov) < 1.8
    )
      return;
    prevPosition.copy(camera.position);
    prevAngle.copy(camera.quaternion);
    prevFov = camera.fov;
    last = now;
    mirror.position.copy(camera.position);
    mirror.position.y = 2 * height - mirror.position.y;
    camera.getWorldDirection(fwd).reflect(axis).add(mirror.position);
    mirror.up.set(0, 1, 0).applyQuaternion(camera.quaternion).reflect(axis);
    mirror.lookAt(fwd);
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    clip.set(axis, -height).applyMatrix4(mirror.matrixWorldInverse);
    c.set(clip.normal.x, clip.normal.y, clip.normal.z, clip.constant);
    const a = mirror.projectionMatrix.elements;
    q.set((Math.sign(c.x) + a[8]) / a[0], (Math.sign(c.y) + a[9]) / a[5], -1, (1 + a[10]) / a[14]);
    c.multiplyScalar(2 / c.dot(q));
    a[2] = c.x;
    a[6] = c.y;
    a[10] = c.z + 1;
    a[14] = c.w;
    mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
    proj.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    const prev = renderer.getRenderTarget(),
      sh = renderer.shadowMap.autoUpdate;
    pool.visible = false;
    renderer.shadowMap.autoUpdate = false;
    try {
      renderer.setRenderTarget(target);
      renderer.clear();
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(prev);
      renderer.shadowMap.autoUpdate = sh;
      pool.visible = true;
    }
  };
}

export function buildNewAsia(world, trees) {
  const rand = rng(9359),
    between = (a, b) => a + (b - a) * rand(),
    stone = (color, props = {}) => new T.MeshStandardMaterial({ color, roughness: 0.89, ...props });
  function grain(base, grit = 24, tile = 0) {
    const tex = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      if (tile) {
        const d = w / tile;
        for (let i = 0; i < tile; i++)
          for (let j = 0; j < tile; j++) {
            g.fillStyle = rand() < 0.5 ? '#16171c11' : '#fffdfa0d';
            g.fillRect(i * d, j * d, d, d);
            g.lineWidth = 1.35;
            g.strokeStyle = '#14162282';
            g.strokeRect(i * d, j * d, d, d);
            g.strokeStyle = '#ffffff28';
            g.strokeRect(i * d + 2, j * d + 2, d - 3, d - 3);
          }
      }
      const im = g.getImageData(0, 0, w, h),
        data = im.data;
      for (let i = 0; i < data.length; i += 4) {
        let q = (rand() + rand() + rand() - 1.5) * grit;
        if (rand() < 0.038) q *= 2.5;
        data[i] += q;
        data[i + 1] += q;
        data[i + 2] += q;
      }
      g.putImageData(im, 0, 0);
    });
    tex.wrapS = tex.wrapT = T.RepeatWrapping;
    return stone(0xffffff, { map: tex, bumpMap: tex, bumpScale: 0.035 });
  }
  const pale = grain('#dadad5', 13),
    rough = grain('#a6a198'),
    granite = grain('#74716c', 31, 5),
    stoneTile = grain('#aaa8a3', 19, 7),
    earth = grain('#473b2d', 47),
    grass = grain('#627345', 53),
    dark = grain('#464c53', 18, 6),
    glass = stone(0x284554, { roughness: 0.25, metalness: 0.14 }),
    alum = stone(0x8d999a, { roughness: 0.33, metalness: 0.32 }),
    ink = stone(0x31383c),
    bamboo = stone(0x77914c),
    white = stone(0xecece6),
    bulb = stone(0xdde0d5, { emissive: 0x373627 });
  function mesh(geo, m, x, y, z, ry = 0, rx = 0, cast = true) {
    const obj = new T.Mesh(geo, m);
    obj.position.set(x, y, z);
    obj.rotation.set(rx, ry, 0, 'YXZ');
    obj.userData.cast = cast;
    world.add(obj);
  }
  function box(x, y, z, w, h, d, m, solid = false, yaw = 0) {
    if (!m.map) world.box(x, y, z, w, h, d, m, { solid, yaw });
    else {
      let g = new T.BoxGeometry(w, h, d),
        p = g.attributes.position,
        uv = g.attributes.uv;
      for (let i = 0; i < p.count; i++) {
        const j = i >> 3,
          k = m === grass ? 3.1 : m === earth ? 1.2 : m === stoneTile ? 5.04 : 4;
        uv.setXY(i, (j === 0 ? p.getZ(i) : p.getX(i)) / k, (j === 1 ? p.getZ(i) : p.getY(i)) / k);
      }
      mesh(g, m, x, y, z, yaw);
      if (solid) world.solid(x, y, z, w, h, d);
    }
  }
  function cyl(x, y, z, r, h, m, solid = false, n = 16) {
    mesh(new T.CylinderGeometry(r, r, h, n), m, x, y + h / 2, z);
    if (solid) world.solid(x, y + h / 2, z, r * 1.86, h, r * 1.86);
  }
  const plant = (x, z, scale = 1, kind = 'tree', y = 0.07) => {
    if (Math.abs(x + 33) < 4.3 && Math.abs(z - 20) < 5.5) return;
    trees.push({ x, y, z, scale, kind });
  };
  function label(x, y, z, w, h, str, col, size, rot = 0) {
    const ww = 1024,
      hh = Math.ceil((ww * h) / w);
    const tx = canvasMap(ww, hh, (g) => {
      g.font = 'bold ' + Math.floor(hh * size) + 'px "Songti TC","STSong","PingFang TC",serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = col;
      g.fillText(str, ww / 2, hh * 0.52, ww * 0.965);
    });
    mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshLambertMaterial({
        map: tx,
        transparent: true,
        alphaTest: 0.18,
        emissive: col === '#fffde3' ? 0x9f9375 : 0,
      }),
      x,
      y,
      z,
      rot,
      0,
      false,
    );
  }
  function lamp(x, z) {
    cyl(x, 0, z, 0.115, 0.46, ink, true);
    cyl(x, 0.43, z, 0.054, 2.9, ink);
    cyl(x, 3.28, z, 0.14, 0.12, ink);
    mesh(new T.SphereGeometry(0.295, 15, 11), bulb, x, 3.61, z);
    cyl(x, 3.64, z, 0.3, 0.044, alum);
  }
  function garden(x, z, w, d) {
    box(x, 0.125, z, w, 0.25, d, rough, true);
    box(x, 0.26, z, w - 0.36, 0.04, d - 0.36, grass);
  }
  box(0, -1, 0, 84, 2, 78, stoneTile, true);
  box(31.7, -0.14, -12, 20.6, 0.306, 28, dark);
  for (const [x, z, w, d] of [
    [-31, -10, 19, 9],
    [-33, 18, 14, 26],
    [-10.5, 29, 10.8, 10.7],
    [13, 25, 13, 20],
    [30, 23, 20, 26],
    [26, -30, 26, 14],
    [-4, -13, 13, 6],
    [10, -12, 8, 9],
  ]) {
    garden(x, z, w, d);
    for (let i = 0; i < Math.floor((w * d) / 65) + 1; i++)
      plant(x + between(-0.38, 0.38) * w, z + between(-0.37, 0.37) * d, between(1.04, 1.64), 'tree', 0.28);
    for (let i = 0; i < Math.floor((w + d) * 0.25); i++)
      plant(x + between(-0.39, 0.39) * w, z + between(-0.41, 0.41) * d, between(0.65, 1.17), 'bush', 0.27);
  }
  // Low stone seats and benches along the circular court.
  for (const [x, z] of [
    [-19, -5.46],
    [-9, 20.3],
    [-33, -3.8],
    [9, 1.94],
    [16, 2],
    [25.4, 9.3],
    [10, -8.19],
  ]) {
    box(x, 0.43, z, 3, 0.165, 0.61, granite, true);
    for (const sign of [-1, 1]) box(x + sign * 0.95, 0.19, z, 0.35, 0.38, 0.52, rough, true);
  }
  // The white library facade is organized around two recessed square windows,
  // folded lintels over the entrance and long bands of dark clerestory glass.
  const lx = -12;
  box(lx, 6.36, -30, 40, 12.72, 15, pale, true);
  box(lx, 1.87, -22.47, 39.6, 3.65, 0.15, ink);
  // Layered painting of vertical blinds, warm ceiling fixtures and leaves.
  const glazings = Array.from({ length: 5 }, (_, j) => {
    const rand = rng(666 + j * 133);
    const tx = canvasMap(192, 384, (g, w, h) => {
      const f = g.createLinearGradient(0, 0, 0, h);
      f.addColorStop(0, '#132d39');
      f.addColorStop(0.17, '#436274');
      f.addColorStop(0.63, '#445554');
      f.addColorStop(1, '#1a2931');
      g.fillStyle = f;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 3; i++) {
        g.fillStyle = '#14242d';
        g.fillRect(0, 22 + i * 39, 192, 5);
        g.fillStyle = '#fff6ca';
        g.fillRect(30 + 13 * i, 12 + i * 39, 86 - 11 * i, 5 - i * 0.5);
      }
      if (j < 3)
        for (let i = 0; i < 11; i++) {
          g.fillStyle = 'rgba(216,202,166,' + (0.18 + 0.38 * rand()) + ')';
          g.fillRect(i * 18, 0, 14 + rand() * 3, 379);
          g.fillStyle = '#2c312b88';
          g.fillRect(i * 18, 0, 3, 379);
        }
      g.fillStyle = '#25311e77';
      for (let i = 0; i < 580; i++) {
        let x = rand() * 192,
          y = rand() * 188;
        if (y < 64 + 31 * Math.sin(x * 0.066) || y > 160 - 28 * Math.sin(x * 0.026)) continue;
        g.fillRect(x, y + 72, 4 + rand() * 12, 5 + rand() * 9);
      }
      g.fillStyle = '#6e8eab2c';
      g.fillRect(0, 0, 192, 384);
      g.strokeStyle = '#171d21';
      g.lineWidth = 5;
      g.strokeRect(1, 1, 190, 382);
    });
    return stone(0xffffff, {
      map: tx,
      roughness: 0.29,
      metalness: 0.025,
      emissiveMap: tx,
      emissive: 0x484c4b,
    });
  });
  for (let j = -17; j < 18; j++) {
    const x = lx + j + 0.5;
    mesh(new T.PlaneGeometry(0.96, 2.47), glazings[(25 + j) % 5], x, 2.05, -22.283);
    mesh(new T.PlaneGeometry(0.94, 1.73), glazings[(27 + j) % 5], x, 10.23, -22.303);
  }
  for (const side of [-1, 1])
    for (const y of [2.3, 6.23, 10.62]) {
      for (let j = 0; j < 11; j++)
        mesh(
          new T.PlaneGeometry(0.92, 1.63),
          glazings[j % 5],
          lx + 20.01 * side,
          y,
          -35 + j,
          pi * 0.5 * side,
        );
      box(lx + 20.23 * side, y + 1.14, -30, 0.81, 0.23, 14.4, pale);
    }
  for (let j = 0; j < 9; j++) box(lx - 17 + 0.248 * j, 13.17, -32, 0.13, 1.08, 5.6, alum);
  for (let j = 0; j < 7; j++) box(lx - 16 + j * 5, 12.97, -35.47, 3.31, 0.61, 1.43, rough);
  box(lx + 12.3, 13.67, -32, 7, 1.9, 8, pale);
  box(lx + 12.3, 14.7, -32, 7.24, 0.17, 8.23, rough);

  for (let j = -17; j < 18; j++) {
    const tint = j % 3 ? glass : alum;
    box(lx + j + 0.5, 2.05, -22.34, 0.95, 2.45, 0.095, glass);
    box(lx + j + 0.5, 10.23, -22.39, 0.93, 1.75, 0.16, glass);
    box(lx + j + 0.5, 7.49, -22.46, 0.95, 0.56, 0.13, tint);
    box(lx + j, 2.12, -22.24, 0.048, 2.56, 0.08, alum);
    if (j % 6 === 0) box(lx + j, 7.57, -22.19, 0.66, 0.065, 0.16, bulb);
  }
  for (const i of [-19, -15, -10, -4, 4, 10, 15, 19]) {
    box(lx + i, 1.98, -21.99, 0.65, 3.96, 1.21, pale, true);
    box(lx + i, 3.96, -21.66, 0.65, 0.69, 2.18, pale);
  }
  for (let side of [-1, 1]) {
    box(lx + side * 11.9, 0.42, -22.15, 15.75, 0.84, 0.8, pale, true);
    box(lx + side * 11.9, 3.54, -22.06, 15.75, 0.49, 0.8, rough);
    box(lx + side * 19, 10.39, -22.31, 2, 3.06, 0.62, pale);
    box(lx + side * 3.87, 1.79, -21.2, 0.31, 3.58, 2.5, pale, true);
    box(lx + side * 1.7, 1.72, -20.24, 3.67, 3.42, 0.12, glass, true);
    for (const j of [0.92, 2.69])
      mesh(new T.PlaneGeometry(1.79, 3.41), glazings[4], lx + side * j, 1.72, -20.169);
    box(lx + side * 1.77, 2.61, -20.13, 3.48, 0.065, 0.09, alum);
    box(lx + side * 1.77, 0.13, -20.13, 3.48, 0.26, 0.09, alum);
    for (const j of [0.06, 1.68, 3.46]) box(lx + side * j, 1.73, -20.14, 0.057, 3.4, 0.062, alum);
    box(lx + side * 0.27, 1.34, -20.04, 0.04, 0.76, 0.053, alum);
  }
  for (const [y, h, z, d] of [
    [5.58, 3.09, -22.13, 1.19],
    [8.56, 1.52, -22.04, 1.34],
    [11.83, 1.33, -22.21, 1.13],
    [10.6, 0.14, -22.12, 0.6],
    [12.65, 0.3, -22.23, 0.82],
  ]) {
    box(lx, y, z, 40, h, d, pale);
  }
  box(lx, 3.82, -20.8, 8.59, 0.48, 3.65, white);
  box(lx, 11.57, -21.04, 17.35, 4.19, 1.12, pale);
  for (let side of [-1, 1]) {
    let x = lx + side * 4.95;
    box(x, 10.15, -20.91, 2.03, 1.96, 0.87, rough);
    box(x, 10.15, -20.44, 0.95, 0.97, 0.12, white);
    box(x, 10.15, -20.36, 0.72, 0.71, 0.1, glass);
    box(x, 10.15, -20.31, 0.046, 0.72, 0.024, alum);
  }
  label(lx, 4.57, -21.52, 6.6, 0.59, '錢 穆 圖 書 館', '#552a28', 0.78);
  label(lx, 3.8, -18.96, 5.8, 0.34, 'CH’IEN MU LIBRARY', '#37282a', 0.83);
  label(lx - 13, 11.87, -21.62, 8.8, 0.62, '新 亞 書 院    NEW ASIA COLLEGE', '#393236', 0.77);
  // College water tower, with straight cap and paired concrete ribs.
  box(-33, 14.3, 20, 5.5, 28.6, 6.4, rough, true);
  box(-33, 32.25, 20, 13, 8.5, 7.7, rough, true);
  box(-33, 36.59, 20, 13.2, 0.21, 7.94, granite);
  for (let i = 1; i < 21; i++) {
    const y = i * 1.35;
    for (const side of [-1, 1]) box(-33 + side * 2.756, y, 20, 0.025, 0.026, 6.38, granite);
  }
  for (let i = 0; i < 6; i++) {
    for (const side of [-1, 1]) box(-33, 28.25 + 1.35 * i, 20 + side * 3.86, 12.98, 0.023, 0.023, granite);
  }
  for (let side of [-1, 1]) {
    cyl(-33 + side * 1.82, 0, 24.02, 0.75, 36.4, rough, true);
    cyl(-33 + side * 1.82, 0, 15.98, 0.75, 36.4, rough, true);
    for (let i = 0; i < 6; i++) box(-33, 3.9 + i * 4.26, 20 + side * 3.25, 2.08, 2.93, 0.12, ink);
  }
  // Circular forecourt and the square-in-circle clock.
  const circleMap = canvasMap(1024, 1024, (g) => {
    g.fillStyle = '#9f8d84';
    g.fillRect(0, 0, 1024, 1024);
    g.translate(512, 512);
    for (let i = 1; i <= 31; i++) {
      let n = Math.max(5, Math.round(i * 3.3));
      for (let j = 0; j < n; j++) {
        g.beginPath();
        g.arc(0, 0, i * 16.52, (j * pi * 2) / n, ((j + 1) * pi * 2) / n);
        g.arc(0, 0, (i - 1) * 16.52, ((j + 1) * pi * 2) / n, (j * pi * 2) / n, true);
        g.closePath();
        g.fillStyle = 'hsl(26,7%,' + (i % 9 === 0 ? 55 : between(58, 66)) + '%)';
        g.fill();
        g.strokeStyle = '#3b37353d';
        g.stroke();
      }
    }
  });
  mesh(
    new T.CircleGeometry(11.5, 88),
    stone(0xffffff, { map: circleMap, bumpMap: circleMap, bumpScale: 0.018 }),
    -14,
    0.034,
    9,
    0,
    -pi / 2,
    false,
  );
  // Open-air amphitheatre with a fan of low stone steps and the
  // traditional right-to-left college name above the engraved panels.
  const cx = -14,
    cz = 9,
    span = 0.87;
  const plaques = stone(0xffffff, {
    map: canvasMap(256, 384, (g, w, h) => {
      g.fillStyle = '#aaa49a';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#48443e77';
      for (let i = 0; i < 16; i++)
        for (let j = 0; j < 22; j++)
          for (let k = 0; k < 4; k++)
            g.fillRect(
              12 + i * 15 + rand() * 6,
              14 + j * 16 + rand() * 8,
              rand() * 5 + 0.8,
              rand() * 3 + 1,
            );
    }),
  });
  function arcBand(side, r, depth, height, mat, n, angle = span) {
    const path = new T.Shape();
    path.absarc(0, 0, r + depth / 2, -angle, angle, false);
    path.absarc(0, 0, r - depth / 2, angle, -angle, true);
    path.closePath();
    const g = new T.ExtrudeGeometry(path, { depth: height, curveSegments: 32, bevelEnabled: false });
    g.rotateX(-pi / 2);
    if (side < 0) g.rotateY(pi);
    mesh(g, mat, cx, 0, cz);
    for (let j = 0; j < n; j++) {
      let a = angle * ((2 * (j + 0.5)) / n - 1),
        x = cx + side * r * Math.cos(a),
        z = cz + r * Math.sin(a);
      world.solid(x, height * 0.5, z, depth * 0.92, height, (2 * angle * r) / n + 0.04);
    }
  }
  for (let i = 0; i < 6; i++) {
    arcBand(-1, 5.45 + 0.78 * i, 0.78, 0.28 + i * 0.282, pale, 34);
  }
  arcBand(-1, 9.91, 0.32, 2.27, rough, 34);
  arcBand(1, 6.04, 0.41, 1.97, pale, 25, 1.1);
  for (let j = 0; j < 23; j++) {
    const a = ((2 * (j + 0.5)) / 23 - 1) * span;
    mesh(
      new T.PlaneGeometry(0.718, 0.468),
      plaques,
      cx - 9.72 * Math.cos(a),
      1.997,
      cz + 9.72 * Math.sin(a),
      pi / 2 + a,
    );
  }
  for (let j = 0; j < 14; j++) {
    const a = ((2 * (j + 0.5)) / 14 - 1) * 1.1,
      x = cx + 5.79 * Math.cos(a),
      z = cz + 5.79 * Math.sin(a);
    mesh(new T.PlaneGeometry(0.883, 1.34), plaques, x, 1.24, z, -pi / 2 - a);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i - 1.5) * 0.225,
      x = cx + 6 * Math.cos(a),
      z = cz + 6 * Math.sin(a);
    label(x, 2.35, z, 0.97, 0.93, '院書亞新'[i], '#fffde3', 0.84, -pi / 2 - a);
    cyl(x + 0.04, 1.94, z, 0.024, 0.13, ink);
  }
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.26;
    plant(cx + 7.5 * Math.cos(a), cz + 7.5 * Math.sin(a), 2.55, 'conifer', 0.03);
  }
  // Two triangular pillars beneath a cylindrical band give the four
  // clock faces a square silhouette from pedestrian level.
  cyl(13, 0, 10, 1.26, 0.28, rough, true, 32);
  for (let sign of [-1, 1]) {
    const profile = new T.Shape();
    profile.moveTo(-0.46, -0.46);
    profile.lineTo(0.46, -0.46);
    profile.lineTo(0.46, 0.46);
    profile.closePath();
    const g = new T.ExtrudeGeometry(profile, { depth: 5.46, bevelEnabled: false });
    g.rotateX(-pi / 2);
    if (sign < 0) g.rotateY(pi);
    mesh(g, rough, 13 + sign * 0.086, 0.26, 10 + sign * 0.086);
  }
  world.solid(13, 2.98, 10, 1.13, 5.46, 1.13);
  box(13, 6.7, 10, 1.67, 1.99, 1.67, granite);
  for (const y of [5.55, 7.67]) cyl(13, y, 10, 1.22, 0.19, granite, false, 32);
  const clock = new T.MeshLambertMaterial({
    map: canvasMap(384, 384, (g) => {
      g.fillStyle = '#e7e8e6';
      g.fillRect(0, 0, 384, 384);
      g.translate(192, 192);
      g.strokeStyle = g.fillStyle = '#263948';
      g.font = 'bold 40px Georgia';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      for (let i = 0; i < 60; i++) {
        let a = (i * pi) / 30;
        g.save();
        g.rotate(a);
        g.fillRect(-1, -179, i % 5 ? 2 : 5, i % 5 ? 7 : 15);
        g.restore();
        if (i % 5 === 0) g.fillText(String(i / 5 || 12), Math.sin(a) * 136, -Math.cos(a) * 136);
      }
      for (const [a, h] of [
        [-0.87, 104],
        [-1.11, 155],
      ]) {
        g.save();
        g.rotate(a);
        g.fillRect(-6, -h, 12, h + 17);
        g.restore();
      }
    }),
  });
  for (let j = 0; j < 4; j++) {
    const a = j * pi * 0.5;
    mesh(
      new T.PlaneGeometry(1.51, 1.51),
      clock,
      13 + 0.843 * Math.sin(a),
      6.66,
      10 + 0.843 * Math.cos(a),
      a,
    );
  }
  for (const [x, z] of [
    [-23, -8],
    [-6, -7],
    [-25.5, 5],
    [-22, 18],
    [-5.15, 21],
    [5, 10],
    [5, -6],
    [21, 5],
    [22, 27],
    [19, -20],
  ])
    lamp(x, z);
  // Direction marker at the two paths.
  for (const [x, z, angle] of [
    [-6.4, 34.85, 0],
    [-37.5, -4.26, -pi / 2],
  ]) {
    const dx = Math.sin(angle),
      dz = Math.cos(angle);
    box(x, 1.36, z, 3.14, 1.89, 0.13, ink, false, angle);
    world.solid(x, 1.15, z, angle ? 0.17 : 3.2, 2.31, angle ? 3.2 : 0.17);
    box(x + dx * 0.088, 2.24, z + dz * 0.088, 3.06, 0.053, 0.061, white, false, angle);
    cyl(x, 0, z, 0.125, 0.6, ink);
    label(x + dx * 0.078, 1.81, z + dz * 0.078, 2.75, 0.47, '新 亞 書 院', '#fffcdf', 0.71, angle);
    label(x + dx * 0.078, 1.37, z + dz * 0.078, 2.81, 0.28, 'NEW ASIA COLLEGE', '#e6decb', 0.79, angle);
    label(
      x + dx * 0.078,
      0.81,
      z + dz * 0.078,
      2.6,
      0.27,
      angle ? '合 一 亭   ↑' : '合 一 亭   ↗',
      '#f4e3b6',
      0.81,
      angle,
    );
  }
  // Pavilion of Harmony. The shallow mirror is flanked by two mature trees.
  infinityPond(world);
  const pane = new T.MeshPhongMaterial({
    color: 0xb9dddd,
    transparent: true,
    opacity: 0.37,
    side: T.DoubleSide,
    specular: 0xe8ffff,
    shininess: 64,
    depthWrite: false,
  });
  for (let j = 0; j < 9; j++) {
    const z = -19.4 + j * 1.25;
    box(26.3, 3.46, z, 8.65, 0.135, 0.058, alum);
    if (j < 8) mesh(new T.PlaneGeometry(8.55, 1.23), pane, 26.3, 3.511, z + 0.625, 0, -pi / 2, false);
  }
  for (const x of [22.18, 28.76]) {
    box(x, 3.29, -14.4, 0.18, 0.21, 10.6, white);
    for (const z of [-18.9, -9.85]) {
      box(x, 1.59, z, 0.19, 3.2, 0.19, white, true);
      box(x, 0.12, z, 0.3, 0.24, 0.3, granite);
    }
  }
  for (const z of [-17.94, -10.66]) {
    box(25.36, 0.39, z, 4.6, 0.17, 0.65, pale, true);
    for (const x of [23.74, 26.98]) box(x, 0.16, z, 0.38, 0.32, 0.51, rough, true);
  }
  box(22.26, 1.6, -14.44, 0.37, 3.2, 7.78, pale, true);
  label(22.067, 2.22, -14.44, 4.8, 0.86, '天 人 合 一', '#493931', 0.8, -pi / 2);
  label(22.067, 1.49, -14.44, 4.8, 0.38, 'PAVILION  OF  HARMONY', '#513b2d', 0.72, -pi / 2);
  label(22.067, 0.95, -14.44, 2.85, 0.27, '新 亞 書 院', '#8b3730', 0.75, -pi / 2);
  box(20.71, 0.185, -14.42, 2, 0.37, 8.19, rough, true);
  box(20.71, 0.384, -14.42, 1.72, 0.06, 7.96, earth);
  // Each culm carries short side shoots and drooping, narrow leaves.
  const leafPos = [],
    leafColors = [];
  function leaves(x, y, z, length, angle, drop, width) {
    let dx = Math.sin(angle) * length,
      dz = Math.cos(angle) * length;
    const a = new V(x, y, z),
      b = new V(x + dx * 0.48, y + length * 0.24, z + dz * 0.48),
      c = new V(x + dx, y - drop, z + dz);
    const side = new V(dz * width, 0.013, -dx * width);
    const e = b.clone().add(side),
      f = b.clone().sub(side);
    const g = between(0.095, 0.27);
    for (let pt of [a, e, b, a, b, f, b, e, c, b, c, f]) {
      leafPos.push(pt.x, pt.y, pt.z);
      leafColors.push(g * 0.56, g, g * 0.24);
    }
  }
  for (let side of [-1, 1])
    for (let i = 0; i < 9; i++) {
      const x = between(20.54, 21.41),
        z = -14.42 + side * between(3.25, 3.83);
      const h = between(2.34, 4.65);
      cyl(x, 0.39, z, 0.024, h, bamboo, false, 6);
      for (let j = 0; j < 9; j++) {
        const y = h + 0.39 - j * 0.185,
          angle = j * 2.385 + rand();
        const dx = 0.37 * Math.sin(angle),
          dz = 0.37 * Math.cos(angle);
        const st = new V(x, y, z),
          end = new V(x + dx, y + 0.21, z + dz);
        mesh(new T.TubeGeometry(new T.LineCurve3(st, end), 1, 0.009, 3, false), bamboo, 0, 0, 0);
        for (let k = 0; k < 10; k++) {
          const t = (k + 1) / 10;
          leaves(
            x + t * dx,
            y + 0.21 * t,
            z + t * dz,
            between(0.18, 0.36),
            angle + between(-1.54, 1.54),
            between(0.04, 0.22),
            between(0.043, 0.11),
          );
        }
      }
    }
  for (const side of [-1, 1]) {
    const z = -12 + side * 10.4;
    // Both stone lips follow the same Bézier as the water, at a height
    // that clears the pool by a few centimetres.
    const points = [];
    for (let i = 0; i <= 36; i++) {
      const t = i / 36,
        b = 1 - t;
      let x = 42 - 11 * b * b * b - 19.8 * b * b * t - 10.5 * b * t * t;
      let y = 8.9 * b * b * b + 17.7 * t * b + 10 * t * t * t;
      points.push(new V(x, 0.04, -12 + side * (y + 0.081)));
    }
    const curve = new T.CatmullRomCurve3(points);
    mesh(new T.TubeGeometry(curve, 48, 0.093, 6, false), rough, 0, 0, 0);
    cyl(36.5, 0, z, 2.9, 0.067, earth, false, 44);
    plant(36.5, z, 2.05, 'tree', 0.05);
    plant(39.8, z + side * 2.86, 1.53, 'tree', 0.02);
    for (let i = 0; i < 9; i++)
      plant(33 + between(0, 8), z + side * between(2, 3.5), between(0.7, 1.37), 'bush');
    for (let i = 0; i < 13; i++) {
      const x = 36.5 + between(-0.37, 0.4),
        dz = z + between(-0.43, 0.43);
      cyl(x, 0.035, dz, between(0.045, 0.154), between(1.84, 3.7), earth, false, 6);
    }
    for (let i = 0; i < 4; i++) {
      const v = new V(36.51, 3.89, z),
        p = new V(36.51 + (i - 1.5) * 1.06, 5.84 + i * 0.19, z - side * 1.91),
        end = new V(36.51 + (i - 1.5) * 2.45, 7.04 + i * 0.36, z - side * 5.77);
      mesh(new T.TubeGeometry(new T.CatmullRomCurve3([v, p, end]), 9, 0.073, 6, false), earth, 0, 0, 0);
      for (let j = 0; j < 90; j++) {
        const pt = p.clone().lerp(end, j / 90);
        leaves(pt.x, pt.y, pt.z, between(0.15, 0.69), between(0, 6.28), between(-0.43, 0.47), 0.15);
        leaves(pt.x, pt.y, pt.z, between(0.14, 0.36), between(0, 6.28), between(0.05, 0.26), 0.21);
      }
    }
    for (let i = 0; i < 56; i++) {
      const x = between(33.4, 38),
        dz = z - side * between(1.9, 4.97),
        len = between(0.24, 1.91);
      cyl(x, between(5.18, 6.47) - len, dz, between(0.006, 0.013), len + 4.59, earth, false, 3);
    }
  }
  for (const [x, z, sc] of [
    [-40, -35, 1.6],
    [-37, -23, 1.43],
    [-36, -19, 1.5],
    [-31, -18, 1.25],
    [-24, -11, 1.38],
    [-6, 36, 1.44],
    [15, -19, 1.33],
    [24, 4, 1.34],
    [27, 8, 1.53],
    [32, 7, 1.44],
    [-20, 31, 1.69],
    [-19, 22, 1.45],
    [38, 6, 1.44],
    [38, -31, 1.49],
    [20, -37, 1.96],
  ])
    plant(x, z, sc);
  for (const [x, z, w, d] of [
    [0, -38.85, 84, 0.3],
    [-41.85, -21.5, 0.3, 35],
    [-41.85, 21.5, 0.3, 35],
    [-23.5, 38.85, 37, 0.3],
    [23.5, 38.85, 37, 0.3],
    [41.85, -30.75, 0.3, 16.5],
    [41.85, 18.75, 0.3, 40.5],
  ]) {
    box(x, 0.3, z, w, 0.6, d, granite, true);
    box(x, 0.625, z, w + 0.09, 0.06, d + 0.09, rough);
  }
  const blade = new T.BufferGeometry();
  blade.setAttribute('position', new T.Float32BufferAttribute(leafPos, 3));
  blade.setAttribute('color', new T.Float32BufferAttribute(leafColors, 3));
  blade.computeVertexNormals();
  mesh(blade, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), 0, 0, 0);
  world.solid(42, 1, -12, 0.17, 3.8, 21);
}
