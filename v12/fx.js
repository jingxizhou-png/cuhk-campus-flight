import * as T from 'three';
import { canvasMap, clamp } from './world.js';
const up = new T.Vector3(0, 1, 0),
  axis = new T.Vector3(0, 0, 1),
  tmp = new T.Vector3();
export function shade(world) {
  const shadow = canvasMap(128, 128, (g, w, h) => {
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = 'rgba(11,19,27,' + 0.012 * i + ')';
      g.lineWidth = 2;
      g.strokeRect(i + 1, i + 1, w - i * 2 - 2, h - i * 2 - 2);
    }
    g.fillStyle = '#0d161e76';
    g.fillRect(26, 26, w - 52, h - 52);
  });
  const mat = new T.MeshBasicMaterial({
    map: shadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.66,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const b of world.blocks) {
    const w = b.X - b.x,
      d = b.Z - b.z;
    if (b.y < -0.02 || b.y > 5.41 || b.Y - b.y < 0.34 || d < 0.35 || w < 0.3 || w * d > 90) continue;
    if (![0, 2.4, 5.4, 4.2].some((k) => Math.abs(b.y - k) < 0.01)) continue;
    const spread = Math.min(1.5, Math.max(0.6, Math.min(w, d) * 0.62));
    const mesh = new T.Mesh(new T.PlaneGeometry(w + spread, d + spread), mat);
    mesh.position.set((b.x + b.X) / 2, b.y + 0.022, (b.z + b.Z) / 2);
    mesh.rotation.x = -Math.PI / 2;
    mesh.userData.cast = false;
    world.add(mesh);
  }
}
export function createFX(scene) {
  const n = 360,
    props = new T.Object3D(),
    particles = [],
    geo = new T.BoxGeometry(1, 1, 1);
  const batch = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ toneMapped: false }), n);
  batch.frustumCulled = false;
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
  batch.count = 0;
  scene.add(batch);
  const trails = [],
    lines = new T.CylinderGeometry(0.008, 0.011, 1, 5),
    markGeo = new T.PlaneGeometry(0.125, 0.125);
  const impactMap = canvasMap(64, 64, (g, w, h) => {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    grad.addColorStop(0, '#070605f8');
    grad.addColorStop(0.3, '#1d160ad8');
    grad.addColorStop(0.5, '#221b1483');
    grad.addColorStop(1, '#39322500');
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
  });
  const marks = [],
    markMat = new T.MeshBasicMaterial({
      map: impactMap,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  let ti = 0,
    mi = 0;
  for (let i = 0; i < 40; i++) {
    const o = new T.Mesh(
      lines,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
      }),
    );
    o.visible = false;
    scene.add(o);
    trails.push(o);
    const m = new T.Mesh(markGeo, markMat);
    m.visible = false;
    scene.add(m);
    marks.push(m);
  }
  const shades = [
    new T.Color(0xffdd63),
    new T.Color(0xff9d28),
    new T.Color(0xcabcaa),
    new T.Color(0xfff1c8),
    new T.Color(0x51e1ff),
    new T.Color(0xf95334),
  ];
  function spray(point, normal, who = -1, fall = false) {
    for (let j = 0; j < (fall ? 34 : 8); j++) {
      if (particles.length >= n) particles.shift();
      const d = new T.Vector3()
        .randomDirection()
        .multiplyScalar((fall ? 4 : 3) * Math.random())
        .addScaledVector(normal, Math.random() * 2.1);
      let life = 0.09 + Math.random() * (fall ? 0.56 : 0.275);
      particles.push({
        pos: point.clone(),
        d,
        life,
        max: life,
        scale: (fall ? 0.07 : 0.018) + Math.random() * 0.035,
        c: who >= 0 && j % 2 ? 4 + who : j % 4,
      });
    }
  }
  function mark(p, n) {
    const m = marks[mi++ % marks.length];
    m.position.copy(p).addScaledVector(n, 0.005);
    m.quaternion.setFromUnitVectors(axis, n);
    m.visible = true;
  }
  function trace(a, b, red) {
    const o = trails[ti++ % trails.length];
    tmp.subVectors(b, a);
    o.position.copy(a).lerp(b, 0.5);
    o.scale.y = tmp.length();
    o.quaternion.setFromUnitVectors(up, tmp.normalize());
    o.visible = true;
    o.userData.age = 0;
    o.material.color.set(red ? 0xff7333 : 0x9cefff);
    o.material.opacity = 0.85;
  }
  function clear() {
    for (const o of [...trails, ...marks]) o.visible = false;
    particles.length = batch.count = 0;
  }
  function update(dt) {
    for (const o of trails)
      if (o.visible) {
        o.userData.age += dt;
        o.material.opacity = clamp(1 - o.userData.age / 0.092, 0, 1);
        o.visible = o.userData.age < 0.092;
      }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.d.y -= dt * 10;
      p.pos.addScaledVector(p.d, dt);
    }
    batch.count = particles.length;
    for (let i = 0; i < batch.count; i++) {
      const p = particles[i],
        s = p.scale * (p.life / p.max);
      props.position.copy(p.pos);
      props.scale.set(s, s, s * 2.5);
      props.quaternion.setFromUnitVectors(axis, tmp.copy(p.d).normalize());
      props.updateMatrix();
      batch.setMatrixAt(i, props.matrix);
      batch.setColorAt(i, shades[p.c]);
    }
    batch.instanceMatrix.needsUpdate = true;
    if (batch.instanceColor) batch.instanceColor.needsUpdate = true;
  }
  return { spray, mark, trace, update, clear };
}
