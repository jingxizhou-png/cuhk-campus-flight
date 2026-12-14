import * as T from 'three';
import { sample } from './voyage.js';

export function aerialCamera() {
  return new T.PerspectiveCamera(40, 1, 1.0, 1110);
}
export function compose(cam, t, yaw = 0, pitch = 0, zoom = 1) {
  const [x, y, z, a, b, c, fov] = sample(t);
  cam.position.set(x, y, z);
  const target = new T.Vector3(a, b, c);
  const delta = target.clone().sub(cam.position);
  const dist = delta.length();
  const bearing = Math.atan2(delta.x, -delta.z) + yaw;
  const base = Math.asin(-delta.y / dist);
  const down = T.MathUtils.clamp(base + pitch, 0.26, 1.485);
  const aspect = innerWidth / innerHeight;
  cam.aspect = aspect;
  const extra = T.MathUtils.clamp((1.32 - aspect) * 18, 0, 17);
  cam.fov = T.MathUtils.clamp((fov + extra) * zoom, 19, 64);
  cam.rotation.set(-down, -bearing, 0, 'YXZ');
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  cam.getWorldDirection(target).multiplyScalar(dist).add(cam.position);
  return { target, dist };
}
