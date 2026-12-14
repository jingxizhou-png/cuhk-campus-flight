import * as T from 'three';
import { buildHighland, isHighland } from './highland.js';
import { buildNewAsia } from './newasia.js';
import { buildUnited } from './united.js';

// Local court axes point toward their main entrances. Transform the solids
// and the render geometry together so steps, benches and trees coincide.
export function upperCampus(world, trees) {
  function court(build, x, z, angle) {
    const rotated = angle !== Math.PI,
      offset = new T.Vector3(x, 34, z);
    const axis = new T.Matrix4().makeRotationY(angle).setPosition(offset);
    const at = (u, h, v) => new T.Vector3(u, h, v).applyMatrix4(axis);
    const patch = {
      scene: world.scene,
      offset,
      rotated,
      solid(u, h, v, w, H, d) {
        world.solid(...at(u, h, v).toArray(), rotated ? d : w, H, rotated ? w : d);
      },
      box(u, h, v, w, H, d, m, o = {}) {
        world.box(...at(u, h, v).toArray(), w, H, d, m, { ...o, yaw: angle + (o.yaw || 0), solid: false });
        if (o.solid !== false) patch.solid(u, h, v, w, H, d);
      },
      add(mesh) {
        mesh.applyMatrix4(axis);
        world.add(mesh);
      },
    };
    const plants = [];
    build(patch, plants);
    for (const t of plants) {
      const p = at(t.x, t.y, t.z);
      trees.push({ ...t, x: p.x, y: p.y, z: p.z });
    }
  }
  court(buildUnited, 156, -73, Math.PI);
  court(buildNewAsia, 196, 345, -Math.PI / 2);
  buildHighland(world, trees);
  world.setHighlandBounds(
    (x, z) =>
      isHighland(x, z) ||
      (Math.abs(x - 156) < 41.85 && Math.abs(z + 73) < 38.85) ||
      (Math.abs(x - 196) < 38.85 && Math.abs(z - 345) < 41.85),
  );
}
export const arrivals = [
  [0, 26, 0, 0.108],
  [-2, 0.4, -0.2, 0.22],
  [0, 244, Math.PI, 0.18],
  [5, -22, 0.34, 0.24],
  [156, -101, Math.PI, 0.158],
  [208, 374.75, Math.PI, -0.112],
  [173, 346, -1.146, 0.137],
  [39, 228, -Math.PI / 2, 0.245],
];
