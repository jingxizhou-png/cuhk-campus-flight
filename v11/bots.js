import * as THREE from 'three';

const rand = (lo, hi) => lo + (hi - lo) * Math.random();
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
const angle = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const range = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const bell = () => 2 * (Math.random() + Math.random() + Math.random() - 1.5);

// Sample the same collision surfaces that constrain the player. Edges are
// tested at full character width, including across diagonal stair transitions.
function navigation(api) {
  // The playable match remains within the library and western end of the Mall.
  const step = 1.2,
    cols = 69,
    rows = 72,
    grid = Array(cols * rows).fill(null);
  const walk = (a, b) => api.canWalk(a.x, a.y, a.z, b.x, b.y, b.z);
  const nodes = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const x = (i - 34) * step,
        z = (j - 38) * step,
        y = api.walkHeight(x, z);
      if (!Number.isFinite(y) || y < -5) continue;
      const n = { x, y, z, links: [], island: 0, seen: 0, closed: 0, cost: 0, via: null };
      grid[i + cols * j] = n;
      nodes.push(n);
      for (const [di, dj] of [
        [-1, 0],
        [-1, -1],
        [0, -1],
        [1, -1],
      ]) {
        if (i + di < 0 || i + di >= cols) continue;
        const p = grid[i + di + cols * (j + dj)];
        if (!p || Math.abs(y - p.y) > 1.06 || !walk(p, n)) continue;
        const cost = Math.hypot(x - p.x, y - p.y, z - p.z);
        n.links.push({ to: p, cost });
        p.links.push({ to: n, cost });
      }
    }
  let island = 0;
  for (const n of nodes) {
    if (n.island) continue;
    const open = [n];
    n.island = ++island;
    while (open.length) {
      for (const { to } of open.pop().links)
        if (!to.island) {
          to.island = island;
          open.push(to);
        }
    }
  }

  // For a destination, project onto the same connected island as the bot.
  // At a start point, favor nodes directly accessible from its current feet.
  function nearest(p, component = 0) {
    const u = Math.round(p.x / step) + 34,
      v = Math.round(p.z / step) + 38;
    let best = null,
      score = Infinity,
      fallback = null,
      next = Infinity;
    for (let r = 0; r < 96; r++) {
      if (score < ((r - 0.5) * step) ** 2 || (!component && r > 4)) break;
      for (let j = Math.max(v - r, 0); j <= Math.min(v + r, rows - 1); j++) {
        for (let i = Math.max(u - r, 0); i <= Math.min(u + r, cols - 1); i++) {
          if (Math.abs(i - u) !== r && Math.abs(j - v) !== r) continue;
          const n = grid[i + j * cols];
          if (!n || !n.links.length || (component && component !== n.island)) continue;
          const d = (n.x - p.x) ** 2 + (n.z - p.z) ** 2 + 1.5 * (n.y - p.y) ** 2;
          if (d < next) {
            next = d;
            fallback = n;
          }
          if (d < score && (component || walk(p, n))) {
            score = d;
            best = n;
          }
        }
      }
    }
    return best || fallback;
  }

  // An agent can be nudged into a narrow space between two planters where
  // no grid point fits. Find a straight exit before rejoining the graph.
  function entry(p) {
    const n = nearest(p);
    if (n && walk(p, n)) return n;
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, -1],
      [0, 1],
    ]) {
      for (let i = 1; i <= 10; i++) {
        const x = p.x + dx * i * 0.55,
          z = p.z + dz * i * 0.55;
        const q = { x, z, y: api.walkHeight(x, z) };
        if (q.y < -5 || !walk(p, q)) break;
        const to = nearest(q);
        if (to && walk(q, to)) {
          q.island = to.island;
          q.links = [{ to, cost: range(q, to) }];
          return q;
        }
      }
    }
    return n;
  }

  // A* with a binary heap. A search stamp avoids clearing the map between
  // queries. The extra edge cost nudges agents away from dead ends.
  const heap = [];
  let stamp = 0;
  function push(n, f) {
    let i = heap.length;
    while (i > 0) {
      const k = (i - 1) >> 1;
      if (heap[k].f <= f) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = { n, f };
  }
  function pop() {
    const n = heap[0].n,
      tail = heap.pop();
    if (heap.length) {
      let i = 0;
      while (i * 2 + 1 < heap.length) {
        let k = i * 2 + 1;
        if (k + 1 < heap.length && heap[k + 1].f < heap[k].f) k++;
        if (heap[k].f >= tail.f) break;
        heap[i] = heap[k];
        i = k;
      }
      heap[i] = tail;
    }
    return n;
  }
  function path(start, end, avoid) {
    if (!start || !end) return [];
    heap.length = 0;
    start.seen = ++stamp;
    start.cost = 0;
    start.via = null;
    push(start, 0);
    while (heap.length) {
      const n = pop();
      if (n.closed === stamp) continue;
      if (n === end) {
        const result = [];
        for (let p = n; p; p = p.via) result.push(p);
        return result.reverse();
      }
      n.closed = stamp;
      for (const { to, cost } of n.links) {
        if (to.closed === stamp) continue;
        const g = n.cost + cost + (to.links.length <= 4 ? 0.18 : 0) + (to === avoid ? 6 : 0);
        if (to.seen === stamp && to.cost <= g) continue;
        to.seen = stamp;
        to.cost = g;
        to.via = n;
        push(to, g + range(to, end));
      }
    }
    return [];
  }
  return { nearest, entry, path, walk };
}

export function createAI(api) {
  const nav = navigation(api),
    minds = new Map();
  const direction = new THREE.Vector3(),
    sample = new THREE.Vector3();
  let time = 0;

  function spawned(bot) {
    if (bot.player) return;
    minds.set(bot, {
      mode: 'patrol',
      path: [],
      nextScan: time + rand(0.04, 0.24),
      nextPlan: 0,
      nextShot: time + 0.8,
      burst: 0,
      target: null,
      head: false,
      coverAfter: 0,
      hideUntil: 0,
      lostAt: -10,
      last: new THREE.Vector3(),
      heardAt: -10,
      sound: new THREE.Vector3(),
      patrol: 0,
      stuck: 0,
      avoid: null,
      shortcut: 0,
      prev: bot.pos.clone(),
      side: Math.random() < 0.5 ? -1 : 1,
      vx: 0,
      vz: 0,
      hold: 0,
      arrived: false,
      sidestep: 0,
      turn: rand(7, 10),
    });
    bot.crouch = 0;
  }
  function reset() {
    minds.clear();
    time = 0;
    for (const bot of api.actors) spawned(bot);
  }
  function heard(shooter) {
    for (const [b, s] of minds) {
      if (!b.alive || b.team === shooter.team || s.target || time - s.heardAt < 0.75) continue;
      const d = range(b.pos, shooter.pos);
      if (d > 34) continue;
      s.sound.copy(shooter.pos);
      s.sound.x += rand(-1, 1) * d * 0.095;
      s.sound.z += rand(-1, 1) * d * 0.095;
      s.heardAt = time;
      if (s.mode !== 'cover') s.nextPlan = Math.min(s.nextPlan, time + rand(0.2, 0.55));
    }
  }

  function scan(b, s) {
    const from = api.eye(b),
      p = b.pos;
    const fx = -Math.sin(b.yaw),
      fz = -Math.cos(b.yaw);
    let best = null,
      bestScore = Infinity,
      head = false;
    for (const enemy of api.actors) {
      if (enemy.team === b.team || !enemy.alive || time - enemy.spawnTime < 1.2) continue;
      const q = enemy.pos,
        d = range(p, q);
      if (d > 47) continue;
      const dot = (q.x - p.x) * fx + (q.z - p.z) * fz;
      const alert =
        d < 8 ||
        enemy === s.target ||
        time - b.hitTime < 0.85 ||
        (time - s.heardAt < 1.2 && range(s.sound, q) < 6);
      if (!alert && dot < d * 0.35) continue;
      const score = d * (enemy === s.target ? 0.68 : 1) + (d - dot) * 0.16;
      if (score >= bestScore) continue;
      sample.copy(q);
      sample.y += 1.19 - 0.48 * enemy.crouch;
      const high = !api.canSee(from, sample);
      if (high && !api.canSee(from, api.eye(enemy))) continue;
      best = enemy;
      bestScore = score;
      head = high;
    }
    if (s.target !== best) {
      s.burst = 0;
      s.nextShot = Math.max(s.nextShot, time + rand(0.32, 0.64));
      if (s.mode !== 'cover') s.nextPlan = 0;
    }
    s.target = best;
    s.head = head;
    if (best) {
      s.last.copy(best.pos);
      s.lostAt = time;
    }
  }

  function route(s, start, end) {
    s.path = nav.path(start, end, s.avoid);
    s.avoid = null;
    s.shortcut = 0;
    s.arrived = false;
    s.stuck = 0;
  }

  // Score a small set of nearby reachable positions, checking both standing
  // and crouching sight lines. A route may lead behind a pillar or a planter.
  function reposition(b, s, start, hide) {
    const foe = s.target,
      p = b.pos,
      a = foe.pos,
      eye = api.eye(foe);
    const d = Math.max(0.1, range(p, a)),
      dx = (a.x - p.x) / d,
      dz = (a.z - p.z) / d;
    let best = null,
      bestValue = -Infinity;
    for (let k = 0; k < (hide ? 22 : 9); k++) {
      const r = hide ? rand(1.4, 6.4) : rand(2, 5);
      const side = hide ? Math.cos(k * 2.4) * r : r * (k < 5 ? s.side : -s.side);
      const along = hide ? Math.sin(k * 2.4) * r : clamp((d - 13) * 0.43, -3, 6) + rand(-1.5, 1.5);
      sample.set(p.x + dx * along - dz * side, p.y, p.z + dz * along + dx * side);
      const n = nav.nearest(sample, start.island);
      if (!n || range(n, p) < 1.15 || Math.abs(n.y - p.y) > 3.5) continue;
      sample.set(n.x, n.y + 1.63, n.z);
      const clear = api.canSee(eye, sample);
      let value = rand(0, 1.1);
      if (hide) {
        sample.y -= 0.48;
        if (api.canSee(eye, sample)) continue;
        value += (clear ? 2 : 0) - range(n, p) * 0.56;
      } else {
        if (!clear) continue;
        value += (k < 5 ? 1 : 0) - Math.abs(range(n, a) - 13) * 0.34;
      }
      for (const ally of api.actors) {
        if (ally !== b && ally.alive && ally.team === b.team && range(n, ally.pos) < 2) value -= 2;
      }
      if (value > bestValue) {
        best = n;
        bestValue = value;
      }
    }
    if (!best) return false;
    route(s, start, best);
    if (hide) {
      s.mode = 'cover';
      s.nextPlan = time + 3.5;
      s.hideUntil = 0;
    } else {
      s.mode = 'engage';
      s.nextPlan = time + rand(1.1, 2.1);
      s.side *= -1;
      s.hold = Math.random() < 0.32 ? time + rand(0.3, 0.7) : 0;
    }
    return true;
  }

  function plan(b, s) {
    const start = nav.entry(b.pos);
    s.nextPlan = time + 0.6;
    if (!start) return;
    const ring = api.objective?.();
    if (ring) {
      // Each participant is assigned its own sector in the scoring circle.
      const a = ((b.id + 0.5) * Math.PI) / 4 + Math.floor(time / 25) * 0.65;
      const r = ring.r * 0.57;
      sample.set(ring.x + Math.sin(a) * r, ring.y, ring.z + Math.cos(a) * r);
      if (range(b.pos, sample) > 0.78 || s.mode !== 'zone') {
        s.mode = 'zone';
        s.hold = 0;
        route(s, start, nav.nearest(sample, start.island));
      }
      s.nextPlan = time + 0.48;
      return;
    }
    if (s.target) {
      if (time > s.coverAfter && (b.health < 62 || Math.random() < 0.13)) {
        s.coverAfter = time + rand(4.2, 6.4);
        if (reposition(b, s, start, true)) return;
      }
      if (reposition(b, s, start, false)) return;
    }
    if (time - Math.max(s.heardAt, s.lostAt) < 4.2) {
      s.mode = 'investigate';
      s.nextPlan = time + rand(1.5, 2.5);
      const q = s.lostAt > s.heardAt ? s.last : s.sound;
      route(s, start, nav.nearest(q, start.island));
      return;
    }
    // Space the teams across the Mall on their first visit. Later
    // patrols alternate between the upper square and the lower promenade.
    const lane = ((b.id % 4) * 2 - 3) * 3.1;
    const first = s.patrol++ === 0,
      upper = first ? b.team === 0 : Math.random() < 0.54;
    const x = first ? lane : rand(-14, 14);
    const z = upper ? rand(-27, -12) : rand(5, 21);
    sample.set(x, upper ? 2.4 : 0, z);
    s.mode = 'patrol';
    s.nextPlan = time + rand(6, 10);
    route(s, start, nav.nearest(sample, start.island));
  }

  function follow(b, s, dt) {
    const p = b.pos,
      path = s.path;
    while (path.length && range(p, path[0]) < 0.38) path.shift();
    if (path.length > 1 && s.shortcut <= time) {
      s.shortcut = time + 0.19;
      for (let k = Math.min(4, path.length - 1); k > 0; k--) {
        if (nav.walk(p, path[k])) {
          path.splice(0, k);
          break;
        }
      }
    }
    if (!path.length && !s.arrived) {
      s.arrived = true;
      if (s.mode === 'cover') {
        s.hideUntil = time + rand(0.75, 1.6);
        s.nextPlan = s.hideUntil;
      } else if (s.mode === 'patrol') s.nextPlan = time + 0.26;
    }
    let vx = 0,
      vz = 0;
    if (path.length && s.hold <= time) {
      const n = path[0],
        d = Math.max(range(n, p), 0.01);
      const speed =
        s.mode === 'engage' ? 2.45 : s.mode === 'cover' ? 5.2 : s.mode === 'investigate' ? 4.65 : 5.4;
      vx = ((n.x - p.x) / d) * speed;
      vz = ((n.z - p.z) / d) * speed;
      const progress = range(p, s.prev);
      s.stuck = progress < dt * 0.7 ? s.stuck + dt : Math.max(0, s.stuck - dt);
      if (s.stuck > 0.45) {
        s.avoid = n;
        s.stuck = 0;
        s.nextPlan = time + 0.24;
        s.sidestep = time + 0.23;
        s.side *= -1;
      }
      if (time < s.sidestep) [vx, vz] = [-vz * s.side, vx * s.side];
      // Short probes protect the smoothed path against corner cutting.
      if (d > 1.8 && time >= s.sidestep && !nav.walk(p, n)) s.nextPlan = Math.min(s.nextPlan, time + 0.15);
    }
    let sx = 0,
      sz = 0;
    for (const a of api.actors) {
      if (a === b || !a.alive || Math.abs(a.pos.y - p.y) > 1.6) continue;
      const d = range(p, a.pos);
      if (d < 1.45 && d > 0.001) {
        const k = ((1.45 - d) * 3.9) / d;
        sx += (p.x - a.pos.x) * k;
        sz += (p.z - a.pos.z) * k;
      }
    }
    if (sx || sz) {
      sample.set(p.x + (vx + sx) * 0.15, p.y, p.z + (vz + sz) * 0.15);
      sample.y = api.walkHeight(sample.x, sample.z);
      if (Math.abs(sample.y - p.y) < 0.7 && nav.walk(p, sample)) {
        vx += sx;
        vz += sz;
      }
    }
    const lerp = 1 - Math.exp(-dt * 14);
    s.vx += (vx - s.vx) * lerp;
    s.vz += (vz - s.vz) * lerp;
    const scale = Math.max(1, Math.hypot(s.vx, s.vz) / 5.7);
    s.prev.copy(p);
    api.move(b, s.vx / scale, s.vz / scale, dt);
  }

  function turnAndFire(b, s, dt) {
    const p = b.pos,
      enemy = s.target;
    let dx = s.vx,
      dz = s.vz,
      pitch = 0;
    if (enemy) {
      const q = enemy.pos;
      dx = q.x - p.x;
      dz = q.z - p.z;
      const dh = q.y + (s.head ? 1.63 : 1.19) - enemy.crouch * 0.48 - (p.y + 1.63 - b.crouch * 0.48);
      pitch = Math.atan2(dh, Math.hypot(dx, dz));
    } else if (s.mode === 'investigate' || (s.mode === 'cover' && s.arrived)) {
      const q = s.heardAt > s.lostAt ? s.sound : s.last;
      dx = q.x - p.x;
      dz = q.z - p.z;
      pitch = Math.atan2(q.y - p.y, Math.max(1, Math.hypot(dx, dz)));
    }
    const yaw = Math.abs(dx) + Math.abs(dz) > 0.1 ? Math.atan2(-dx, -dz) : b.yaw;
    const t = 1 - Math.exp(-s.turn * dt);
    b.yaw += angle(yaw - b.yaw) * t;
    b.pitch += (pitch - b.pitch) * t;
    if (
      !enemy ||
      !enemy.alive ||
      time < s.nextShot ||
      time - b.spawnTime < 1.1 ||
      Math.abs(angle(yaw - b.yaw)) > 0.16 ||
      Math.abs(pitch - b.pitch) > 0.13
    )
      return;
    const eye = api.eye(b);
    sample.copy(enemy.pos);
    sample.y += (s.head ? 1.63 : 1.19) - enemy.crouch * 0.48;
    if (!api.canSee(eye, sample)) return;
    if (s.burst <= 0) s.burst = Math.floor(rand(3, 6));
    const d = Math.max(0.01, Math.hypot(dx, dz));
    const sigma = (0.16 + 0.022 * d) * (enemy.player ? 1.1 : 1) * (1 + 0.14 * b.move - 0.15 * b.crouch);
    const spread = bell() * sigma;
    direction.subVectors(sample, eye);
    direction.x += (spread * dz) / d;
    direction.z -= (spread * dx) / d;
    direction.y += bell() * sigma * 0.73;
    api.shoot(b, direction.normalize());
    s.nextShot = time + (--s.burst ? rand(0.105, 0.155) : rand(0.82, 1.43));
  }

  function update(dt, now) {
    time = now;
    for (const [b, s] of minds) {
      if (!b.alive) continue;
      if (time >= s.nextScan || (s.target && !s.target.alive)) {
        scan(b, s);
        s.nextScan = time + rand(0.085, 0.155);
      }
      if (time >= s.nextPlan) plan(b, s);
      const crouch = s.mode === 'cover' && time < s.hideUntil ? 1 : 0;
      b.crouch += (crouch - b.crouch) * (1 - Math.exp(-dt * 12));
      follow(b, s, dt);
      turnAndFire(b, s, dt);
    }
  }
  return { reset, spawned, heard, update };
}
