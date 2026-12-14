import { competition, points, buildRing, rings } from './league.js';
import { upperCampus, arrivals } from './districts.js';
import { bounceLight, fallenLeaves } from './indirect.js';
import { createPipeline } from './render.js';
import { createInput } from './input.js';
import * as T from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { buildCampus } from './campus.js';
import { createWorld, clamp } from './world.js';
import { lightWorld, greenery, surroundings, breeze, updateGreenery } from './landscape.js';
import { createAI } from './bots.js';
import { createBotModel, createViewModel } from './models.js';
import { AudioBus } from './audio.js';
import { createFX, shade } from './fx.js';
import { createHUD } from './hud.js';
import { setupMenu, showMenu, views, $ } from './ui.js';

export function start(requestMap) {
  const canvas = $('view'),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  const pipe = createPipeline(renderer);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(71, 1, 0.062, 1600);
  camera.rotation.order = 'YXZ';
  const hands = new T.Scene(),
    cam2 = new T.PerspectiveCamera(60, 1, 0.01, 6);
  const key = new T.DirectionalLight(0xffe2bc, 2.45),
    rim = new T.DirectionalLight(0xb2dcff, 1.4);
  key.position.set(-6, 9, -4);
  rim.position.set(3, 2, 3);
  hands.add(new T.HemisphereLight(0xddeeff, 0xddcbc0, 2.1), key, rim);
  const model = createViewModel(hands, cam2),
    world = createWorld(scene),
    { sky, sun } = lightWorld(scene);
  const { trees } = buildCampus(world);
  upperCampus(world, trees);
  shade(world);
  surroundings(world);
  greenery(world, trees);
  world.finish();
  bounceLight(world);
  fallenLeaves(world);
  const sound = new AudioBus(),
    fx = createFX(scene),
    controls = new PointerLockControls(camera, canvas);
  controls.minPolarAngle = 0.105;
  controls.maxPolarAngle = Math.PI - 0.105;
  const actors = ['YOU', 'KITE', 'NOVA', 'ECHO', 'ONYX', 'FLINT', 'VIPER', 'JUNO'].map((name, id) => {
    const team = id < 4 ? 0 : 1,
      body = id ? createBotModel(team, id) : null;
    if (body) {
      body.root.visible = false;
      scene.add(body.root);
    }
    return {
      id,
      player: !id,
      team,
      name,
      body,
      pos: new T.Vector3(),
      yaw: 0,
      pitch: 0,
      alive: false,
      crouch: 0,
      kills: 0,
      deaths: 0,
    };
  });
  const player = actors[0],
    draw = createHUD(world, camera, actors);
  const eye = (b) => b.pos.clone().add(new T.Vector3(0, 1.63 - b.crouch * 0.48, 0));
  const ai = createAI({
    actors,
    eye,
    canSee: world.canSee,
    canWalk: world.canWalk,
    walkHeight: world.walkHeight,
    move: world.move,
    shoot,
    objective: () => (state.zone ? rings[state.zoneIndex] : null),
  });
  const keys = new Set(),
    mouse = { left: false, right: false, tap: false };
  const state = { time: 0, score: [0, 0], feed: [], unlocked: false, board: false };
  const league = competition(state, actors, sound),
    zoneRing = buildRing(scene);
  const pi = Math.PI,
    sin = Math.sin,
    cos = Math.cos,
    abs = Math.abs;
  const mix = (a, b, t) => a + (b - a) * t,
    approach = (v, t, k, dt) => mix(v, t, 1 - Math.exp(-dt * k));
  let mode = 'menu',
    index = 0,
    last = 0,
    dirty = true,
    hurt = 0,
    replayTime = 0;
  const spots = [
    [
      [0, 19],
      [-5.8, 25],
      [5.8, 25],
      [0, 31],
      [-16, 28],
      [16, 28],
      [-3.2, 32],
      [3.2, 32],
    ],
    [
      [-4, -32],
      [4, -32],
      [-12, -31],
      [12, -31],
      [0, -42],
      [21, -31],
      [-21, -31],
      [-3, -36],
      [3, -36],
    ],
  ];
  function spawn(a, first = false) {
    a.tour = a.player && state.tour;
    const list = spots[a.team];
    let spawn = list[a.id % 4];
    if (!first) {
      let best = -Infinity;
      for (const pt of list) {
        let rank = Math.random() * 9;
        for (const b of actors) {
          if (!b.alive || a === b) continue;
          const d = Math.hypot(pt[0] - b.pos.x, pt[1] - b.pos.z);
          if (d < 4) rank -= 30;
          if (a.team !== b.team) rank -= Math.max(0, 20 - d) * 1.8;
        }
        if (rank > best) {
          best = rank;
          spawn = pt;
        }
      }
    }
    const [x, z] = spawn;
    a.pos.set(x, world.walkHeight(x, z), z);
    Object.assign(a, {
      alive: true,
      health: 100,
      yaw: a.team ? pi : 0,
      pitch: 0,
      hitTime: -20,
      fireTime: -20,
      spawnTime: state.time,
      died: -20,
      grounded: true,
      crouch: 0,
      move: 0,
      vy: 0,
      flash: 0,
    });
    if (a.player) {
      Object.assign(state, {
        ammo: 30,
        reserve: 120,
        reload: 0,
        sprint: 0,
        ads: 0,
        kick: 0,
        air: 0,
        swayX: 0,
        swayY: 0,
        bloom: 0,
        aimKick: 0,
        hit: -5,
        lastKill: -5,
        vx: 0,
        vz: 0,
        bob: 0,
        step: 0,
        jumpAt: -20,
        camY: a.pos.y,
        ready: state.time + 0.08,
      });
      hurt = 0;
      mouse.left = mouse.right = mouse.tap = false;
      camera.fov = 71;
      camera.updateProjectionMatrix();
      camera.rotation.set(0.045, 0, 0, 'YXZ');
      camera.position.copy(eye(a));
      camera.updateMatrixWorld();
      model.update({ time: state.time, dt: 0, ammo: 30 });
    } else {
      a.body.root.visible = true;
      a.body.root.position.copy(a.pos);
      a.body.root.rotation.y = a.yaw;
      a.body.update({ time: state.time, dt: 0 });
      a.body.root.updateMatrixWorld();
      if (!first) ai.spawned(a);
    }
  }
  function newMatch() {
    league.start();
    history.length = shots.length = 0;
    fx.clear();
    state.time = 0;
    state.score = [0, 0];
    state.feed = [];
    for (const a of actors) {
      a.kills = 0;
      a.deaths = 0;
      spawn(a, true);
    }
    ai.reset();
  }
  function clearInput() {
    input.clear();
    keys.clear();
    mouse.left = mouse.right = mouse.tap = state.board = false;
    state.jumpAt = -20;
  }
  function change(next) {
    mode = next;
    dirty = true;
    clearInput();
    if (mode === 'menu') state.tour = false;
    $('where').hidden = !(mode === 'playing' && state.tour);
    showMenu(mode, player, state.score, state.tour);
    league.panel(mode);
    input.activate();
    controls.enabled = mode === 'playing' && player.alive;
    if (mode !== 'playing') {
      if (document.pointerLockElement === canvas) controls.unlock();
      if (mode === 'menu') {
        for (const a of actors) if (!a.player) a.body.root.visible = false;
        fx.clear();
        select(0);
      }
    }
  }
  function capture() {
    try {
      const p = canvas.requestPointerLock?.();
      if (p && p.catch)
        p.catch(() => {
          state.unlocked = !controls.isLocked;
        });
    } catch {
      state.unlocked = true;
    }
  }
  function deploy() {
    if (mode === 'replay' || mode === 'playing' || !$('modal').hidden) return;
    if (mode === 'menu' && league.fly) {
      sound.ui();
      map(true);
      return;
    }
    if (mode === 'end' || mode === 'menu') {
      state.tour = false;
      newMatch();
    }
    sound.enter();
    change('playing');
    last = performance.now();
  }
  function pause() {
    if (mode === 'playing') change('paused');
  }
  function select(dir) {
    index = (index + dir + views.length) % views.length;
    $('mapname').textContent = views[index][0];
    $('mapcn').textContent = views[index][1];
    dirty = true;
  }
  $('detail').disabled = !pipe.supported;
  try {
    $('detail').checked = pipe.supported && localStorage.getItem('cuhk-quality') !== 'normal';
  } catch {
    $('detail').checked = pipe.supported;
  }
  $('detail').onchange = () => {
    dirty = true;
    try {
      localStorage.setItem('cuhk-quality', $('detail').checked ? 'ultra' : 'normal');
    } catch {}
  };
  $('start4k').checked = !matchMedia('(pointer: coarse)').matches &&
    (navigator.deviceMemory ?? 8) > 4 && location.hash !== '#smooth';
  setupMenu(
    sound,
    deploy,
    () => {
      sound.ui();
      change('menu');
    },
    select,
  );
  controls.addEventListener('lock', () => {
    if (mode !== 'playing') {
      controls.unlock();
      return;
    }
    state.unlocked = false;
  });
  controls.addEventListener('unlock', pause);
  document.addEventListener('pointerlockerror', () => {
    state.unlocked = !controls.isLocked;
  });
  window.addEventListener('blur', () => {
    pause();
    clearInput();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  const input = createInput({
    canvas,
    controls,
    camera,
    sound,
    state,
    player,
    keys,
    mouse,
    mode: () => mode,
    pause,
    reload,
    deploy,
    capture,
    select,
  });
  $('explore').onclick = () => {
    if (mode !== 'menu') return;
    state.tour = true;
    state.birdAt = 1.4;
    state.score = [0, 0];
    state.time = 0;
    state.feed = [];
    fx.clear();
    spawn(player, true);
    for (const b of actors)
      if (!b.player) {
        b.alive = false;
        b.body.root.visible = false;
      }
    const [px, pz, yaw, pitch] = arrivals[index];
    player.pos.set(px, px > 100 ? world.floor(px, pz, 34.55) : world.walkHeight(px, pz), pz);
    if (player.pos.y < -10) player.pos.set(0, 0, 18);
    state.camY = player.pos.y;
    camera.rotation.set(pitch, yaw, 0, 'YXZ');
    camera.position.copy(eye(player));
    camera.updateMatrixWorld();
    sound.ui();
    change('playing');
    last = performance.now();
  };
  function reload() {
    if (state.tour || !player.alive || !state.reserve || state.reload || state.ammo === 30) return;
    state.reload = 0.0001;
    mouse.tap = false;
    sound.reload(0);
  }
  function damage(from, to, head, point) {
    const t = state.time,
      s = state;
    to.hitTime = t;
    to.health = Math.max(0, to.health - (from.player ? 34 : 16) * (head ? 2.5 : 1));
    if (to.player) {
      hurt = 1;
      s.hurtAngle = Math.atan2(from.pos.x - to.pos.x, to.pos.z - from.pos.z);
      sound.thud();
    }
    if (from.player) {
      s.hit = t;
      s.hitKill = !to.health;
      sound.hit(s.hitKill);
    }
    if (to.health) return;
    to.alive = false;
    to.died = t;
    to.deaths++;
    from.kills++;
    if (!s.zone) s.score[from.team]++;
    s.feed.unshift({ from, to, head, time: t });
    if (s.feed.length > 5) s.feed.pop();
    if (to.player) {
      s.killer = from.name;
      controls.enabled = false;
      clearInput();
    } else fx.spray(point, new T.Vector3(0, 1, 0), to.team, true);
    if (from.player) {
      s.lastKill = t;
      s.eliminated = to.name;
      s.headshot = head;
    }
    checkScore();
  }
  function checkScore() {
    if (mode !== 'playing' || state.ended || state.tour) return;
    const [a, b] = state.score;
    if (Math.max(a, b) >= state.limit || (state.time >= state.elapsedLimit && a !== b)) {
      league.finish();
      sound.end(a > b);
      change('end');
    }
  }
  function panOf(point) {
    const dx = point.x - player.pos.x,
      dz = point.z - player.pos.z;
    return (dx * cos(player.yaw) - dz * sin(player.yaw)) / Math.max(1, Math.hypot(dx, dz));
  }
  const centerY = [1.685, 1.285, 0.91, 0.58, 0.246],
    duckY = [0.48, 0.48, 0.45, 0.27, 0.11],
    radii = [0.229, 0.333, 0.315, 0.286, 0.243];
  const ray = new T.Ray(),
    sphere = new T.Sphere(),
    out = new T.Vector3(),
    normal = new T.Vector3();
  function shoot(a, direction) {
    if (mode !== 'playing' || !a.alive) return;
    a.fireTime = state.time;
    a.flash = 1;
    ai.heard(a);
    const origin = a.player ? camera.position.clone() : eye(a);
    const dir = direction.clone().normalize();
    ray.set(origin, dir);
    let dist = world.trace(origin, dir, 130, normal),
      target = null,
      head = false;
    for (const b of actors) {
      if (b.team === a.team || !b.alive || state.time - b.spawnTime < 1.18) continue;
      const crouch = b.crouch;
      // Separate head, torso, pelvis and lower-body volumes follow the animated rig.
      for (let j = 0; j < 5; j++) {
        const y = centerY[j] - duckY[j] * crouch;
        sphere.center.copy(b.pos);
        sphere.center.y += y;
        sphere.radius = radii[j];
        if (!ray.intersectSphere(sphere, out)) continue;
        const hit = origin.distanceTo(out);
        if (hit < dist) {
          target = b;
          dist = hit;
          head = j === 0;
        }
      }
    }
    const point = origin.clone().addScaledVector(dir, dist);
    let start = new T.Vector3();
    if (a.player) {
      model.muzzle.getWorldPosition(start);
      start.project(cam2);
      start.z = 0.92;
      start.unproject(camera);
    } else a.body.muzzle.getWorldPosition(start);
    shots.push({
      a: a.id,
      start,
      point,
      normal: target ? dir.clone().negate() : normal.clone(),
      impact: dist < 129.99,
      target: target ? target.team : -1,
    });
    fx.trace(start, point, a.team);
    sound.shot(a.player, a.pos.distanceTo(player.pos), panOf(a.pos));
    if (target) {
      fx.spray(point, dir.clone().negate(), target.team);
      damage(a, target, head, point);
    } else if (dist < 129.99) {
      fx.spray(point, normal);
      fx.mark(point, normal);
      const d = point.distanceTo(player.pos);
      if (d < 22) sound.impact(d, panOf(point));
    }
  }
  function fire() {
    const s = state,
      p = player;
    s.ammo--;
    s.ready = s.time + 0.097;
    const spread =
      (0.005 + 0.01 * s.bloom + 0.007 * p.move + 0.012 * s.air) * (1 - 0.86 * s.ads) * (1 - 0.3 * p.crouch);
    const r = spread * Math.sqrt(Math.random()),
      theta = 2 * pi * Math.random();
    const dir = new T.Vector3(cos(theta) * r, sin(theta) * r, -1).applyQuaternion(camera.quaternion);
    shoot(p, dir);
    s.kick = 1;
    s.bloom = clamp(s.bloom + 0.39, 0, 1);
    const recoil = (0.012 + Math.random() * 0.004) * (1 - s.ads * 0.56);
    camera.rotation.x = clamp(camera.rotation.x + recoil, -1.45, 1.45);
    camera.rotation.y += (Math.random() - 0.5) * 0.007 * (1 - 0.5 * s.ads);
    s.aimKick += recoil * 0.92;
  }
  function updatePlayer(dt) {
    const s = state,
      p = player;
    if (!p.alive) {
      const t = clamp((s.time - p.died) / 0.48, 0, 1);
      camera.position.y = approach(camera.position.y, p.pos.y + 0.38, 9, dt);
      camera.rotation.z = -0.19 * t;
      return;
    }
    const motion = input.sample(dt);
    const key = (k) => +keys.has(k);
    const nextCrouch = approach(p.crouch, +motion.crouch, 15, dt);
    if (nextCrouch > p.crouch || !world.blocked(p.pos.x, p.pos.y, p.pos.z, 1.84 - 0.48 * nextCrouch, 0.355))
      p.crouch = nextCrouch;
    const aim = motion.aim && !s.reload,
      forward = clamp(key('KeyW') - key('KeyS') + motion.z, -1, 1),
      side = clamp(key('KeyD') - key('KeyA') + motion.x, -1, 1);
    const run =
      (motion.sprint || keys.has('ShiftLeft') || keys.has('ShiftRight')) &&
      !aim &&
      !s.reload &&
      !motion.fire &&
      !mouse.tap &&
      p.crouch < 0.25 &&
      forward > 0;
    s.ads = approach(s.ads, aim ? 1 : 0, 16, dt);
    s.sprint = approach(s.sprint, run ? 1 : 0, 11, dt);
    controls.pointerSpeed = +$('sensitivity').value * (1 - 0.4 * s.ads);
    const kick = s.aimKick * (1 - Math.exp(-dt * 10));
    s.aimKick -= kick;
    camera.rotation.x = clamp(
      camera.rotation.x - kick + 1.45 * dt * (key('ArrowUp') - key('ArrowDown')),
      -1.46,
      1.46,
    );
    camera.rotation.y += 1.83 * dt * (key('ArrowLeft') - key('ArrowRight'));
    p.yaw = camera.rotation.y;
    p.pitch = camera.rotation.x;
    const speed =
      ((s.tour ? 3.8 + s.sprint * 3.4 : 5.15 + s.sprint * 3.3) *
        (1 - 0.47 * p.crouch) *
        (1 - 0.38 * s.ads)) /
      Math.max(1, Math.hypot(side, forward));
    const accel = p.grounded ? 16 : 5.5;
    s.vx = approach(s.vx, (side * cos(p.yaw) - forward * sin(p.yaw)) * speed, accel, dt);
    s.vz = approach(s.vz, (-side * sin(p.yaw) - forward * cos(p.yaw)) * speed, accel, dt);
    if (s.time - s.jumpAt < 0.17 && p.grounded) {
      p.vy = 6.65;
      p.grounded = false;
      s.jumpAt = -20;
      sound.step(true);
    }
    const falling = p.vy < -4.7;
    world.move(p, s.vx, s.vz, dt);
    if (falling && p.grounded) sound.step(true);
    s.camY = approach(s.camY, p.pos.y, p.grounded ? 25 : 43, dt);
    s.air = approach(s.air, p.grounded ? 0 : 1, 13, dt);
    if (p.grounded && p.move > 0.1) {
      s.bob += dt * p.move * (8 + s.sprint * 4.15);
      s.step += dt * p.move * (2.55 + 1.25 * s.sprint);
      if (s.step >= 1) {
        s.step -= 1;
        sound.step(run);
      }
    }
    camera.position.copy(p.pos);
    camera.position.y =
      s.camY +
      1.63 -
      0.48 * p.crouch +
      sin(2 * s.bob) * (s.steady ? 0.006 : 0.019) * (1 - 0.78 * s.ads) * p.move * (1 - s.air);
    camera.fov = (s.tour ? 59 : 71) - s.ads * (s.tour ? 29 : 24) + (s.steady ? 1.2 : 4.2) * s.sprint;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    if (s.reload) {
      let prev = s.reload;
      s.reload += dt / 1.69;
      if (prev < 0.66 && s.reload >= 0.66) sound.reload(1);
      if (s.reload >= 1) {
        const refill = Math.min(s.reserve, 30 - s.ammo);
        s.ammo += refill;
        s.reserve -= refill;
        s.reload = 0;
      }
    } else if ((motion.fire || mouse.tap) && !s.tour && s.time >= s.ready) {
      mouse.tap = false;
      if (s.ammo > 0) fire();
      else if (s.reserve) reload();
    } else if (!s.ammo && s.reserve && s.time > s.ready + 0.16) reload();
    s.kick *= Math.exp(-dt * 14);
    s.bloom *= Math.exp(-dt * 4.3);
    s.swayX *= Math.exp(-dt * 9);
    s.swayY *= Math.exp(-dt * 9);
  }
  function tick(dt) {
    const s = state;
    s.time += dt;
    if (s.tour) {
      if (s.time >= (s.birdAt || 1.4)) {
        s.birdAt = s.time + 4 + Math.random() * 7;
        sound.birds();
      }
      updatePlayer(dt);
      return;
    }
    for (const b of actors) {
      if (!b.alive && s.time - b.died >= 3) spawn(b);
      if (b.alive && s.time - b.hitTime > 4) b.health = Math.min(100, b.health + dt * 30);
      b.flash = Math.max(0, b.flash - dt * 17);
    }
    fx.update(dt);
    updatePlayer(dt);
    if (mode === 'playing') ai.update(dt, s.time);
    if (mode === 'playing') {
      if (s.zone) points(s, actors, dt);
      checkScore();
    }
    hurt *= Math.exp(-dt * 4.7);
  }
  function pose(dt) {
    for (const b of actors) {
      if (b.player) continue;
      const dead = b.alive ? 0 : clamp((state.time - b.died) / 0.61, 0, 1);
      b.body.root.visible = dead < 1;
      if (dead >= 1) continue;
      b.body.root.position.copy(b.pos);
      b.body.root.rotation.y = b.yaw;
      b.body.update({
        time: state.time,
        dt,
        move: b.move,
        crouch: b.crouch,
        aimPitch: b.pitch,
        flash: b.flash,
        dead,
      });
    }
    model.update({
      ...state,
      dt,
      move: player.move * (state.steady ? 0.6 : 1),
      crouch: player.crouch,
      flash: player.flash,
    });
  }
  let quality = 1,
    windowMs = 0,
    frames = 0,
    slow = 0,
    fast = 0;
  for (const id of ['adaptive', 'fps']) {
    const option = $(id);
    try {
      option.checked = (localStorage.getItem('cuhk-' + id) ?? (id === 'fps' ? 'off' : 'on')) === 'on';
    } catch {}
    option.onchange = () => {
      try {
        localStorage.setItem('cuhk-' + id, option.checked ? 'on' : 'off');
      } catch {}
      if (id === 'adaptive') {
        quality = 1;
        size();
      } else $('fpsBox').hidden = !option.checked;
    };
  }
  function monitor(ms) {
    if ((mode !== 'playing' && mode !== 'replay') || mapOpen) {
      $('fpsBox').hidden = true;
      frames = 0;
      windowMs = 0;
      fast = slow = 0;
      return;
    }
    windowMs += ms;
    frames++;
    if (windowMs < 950) return;
    const rate = (1000 * frames) / windowMs;
    frames = 0;
    windowMs = 0;
    $('fpsBox').hidden = !$('fps').checked;
    if ($('fps').checked)
      $('fpsBox').textContent = Math.round(rate) + ' FPS　·　' + Math.round(quality * 100) + '%';
    if (!$('adaptive').checked || mode === 'replay') return;
    slow = rate < 43 ? slow + 1 : 0;
    fast = rate > 56 ? fast + 1 : 0;
    if ((slow >= 2 && quality > 0.66) || (fast >= 6 && quality < 1)) {
      quality = clamp(quality + (slow >= 2 ? -0.12 : 0.06), 0.64, 1);
      size();
      slow = fast = 0;
    }
  }
  function size() {
    const aspect = innerWidth / innerHeight;
    camera.aspect = cam2.aspect = aspect;
    cam2.fov = 60 + Math.max(0, 1 - aspect) * 46;
    renderer.setPixelRatio(
      Math.min(devicePixelRatio, 1.6, Math.sqrt(2350000 / (innerWidth * innerHeight))) * quality,
    );
    renderer.setSize(innerWidth, innerHeight, false);
    camera.updateProjectionMatrix();
    cam2.updateProjectionMatrix();
    dirty = true;
  }
  window.addEventListener('resize', () => {
    quality = 1;
    size();
  });
  size();
  $('restore').addEventListener('click', () => {
    $('adaptive').checked = true;
    $('adaptive').onchange();
    $('fps').checked = false;
    $('fps').onchange();
  });
  let lastCell = '';
  const lightDir = new T.Vector3(-44, 48, 30);
  function localShadows() {
    const p = camera.position;
    const x = Math.round(p.x / 29) * 29,
      z = Math.round(p.z / 29) * 29,
      y = Math.round(p.y / 14) * 14;
    const cell = x + ',' + y + ',' + z;
    if (cell !== lastCell) {
      sun.target.position.set(x, y, z);
      sun.position.copy(sun.target.position).add(lightDir);
      renderer.shadowMap.needsUpdate = true;
      lastCell = cell;
    }
  }
  // The flight menu has an opaque photographic cover. Avoid uploading the
  // separate ground scene, shadows and multisample buffers behind it.
  for (const button of document.querySelectorAll('[data-format]')) {
    button.addEventListener('click', () => { dirty = true; });
  }
  function render() {
    if (mode === 'menu' && league.fly) {
      dirty = false;
      return;
    }
    if (mode === 'menu') {
      let [name, cn, x, y, z, X, Y, Z, fov] = views[index];
      if (index < 4) X *= clamp(camera.aspect / 1.65, 0.35, 1.35);
      camera.fov = fov;
      camera.position.set(x, y, z);
      camera.lookAt(X, Y, Z);
      camera.updateProjectionMatrix();
    }
    breeze.value = mode === 'menu' ? 0 : state.time;
    sky.position.copy(camera.position);
    updateGreenery(camera.position);
    localShadows();
    zoneRing(state, mode !== 'menu');
    pipe.render(scene, camera, $('detail').checked);
    if (mode === 'playing' && state.tour) {
      const { x, z } = player.pos;
      const loc =
        x > 114 && z < -33
          ? '聯合書院'
          : x > 155 && z > 302
            ? '新亞書院'
            : x > 44
              ? '山坡步道'
              : z < -17
                ? '大學圖書館'
                : z < 1.61
                  ? '烽火台'
                  : z > 224
                    ? '科學館'
                    : '百萬大道';
      if ($('tourPlace').textContent !== loc) $('tourPlace').textContent = loc;
    }
    if (mode !== 'menu' && player.alive && !state.tour) {
      renderer.clearDepth();
      renderer.render(hands, cam2);
    }
    if (mode === 'playing' || mode === 'replay') {
      $('hud').hidden = !!state.tour;
      if (!state.tour) draw(state);
      if (mode === 'replay') {
        const ctx = $('hud').getContext('2d'),
          w = $('hud').width;
        ctx.save();
        ctx.resetTransform();
        const scale = $('hud').height / 800;
        ctx.fillStyle = '#08131ad9';
        ctx.fillRect(w * 0.5 - 83 * scale, 74 * scale, 166 * scale, 29 * scale);
        ctx.font = 'bold ' + 13 * scale + 'px Arial';
        ctx.fillStyle = '#ffc559';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('精彩回放　·　' + replaySpeed + '×', w * 0.5, 88 * scale);
        ctx.fillRect(
          w * 0.5 - 83 * scale,
          102 * scale,
          166 *
            scale *
            clamp((replayTime - history[0].s.time) / (history.at(-1).s.time - history[0].s.time), 0, 1),
          2 * scale,
        );
        ctx.restore();
      }
      $('hurt').style.opacity = clamp((1 - player.health / 100) * 0.83 + hurt * 0.44, 0, 1);
    }
    dirty = false;
  }
  // Six seconds of local pose history. Playback renders the saved match and
  // shot events, leaving navigation and scoring stopped until the next game.
  const history = [],
    shots = [];
  let cursor = 0;
  function recordFrame() {
    if (mode !== 'end' && history.length && state.time - history.at(-1).s.time < 0.012) return;
    const s = {
      ...state,
      score: state.score.slice(),
      scoreClock: state.scoreClock.slice(),
      feed: state.feed.slice(),
      board: false,
      unlocked: false,
    };
    const roster = actors.map((a) => ({ ...a, pos: a.pos.clone() }));
    history.push({
      s,
      roster,
      hurt,
      fov: camera.fov,
      at: camera.position.clone(),
      rot: camera.quaternion.clone(),
      shots: shots.splice(0),
    });
    while (history.length > 1 && history[0].s.time < state.time - 6) history.shift();
  }
  function showFrame(f) {
    Object.assign(state, f.s);
    hurt = f.hurt;
    for (let i = 0; i < 8; i++) {
      const pos = actors[i].pos.copy(f.roster[i].pos);
      Object.assign(actors[i], f.roster[i], { pos });
    }
    camera.position.copy(f.at);
    camera.quaternion.copy(f.rot);
    camera.fov = f.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  let replaySpeed = 1;
  $('replayRate').onclick = () => {
    replaySpeed = replaySpeed === 1 ? 0.5 : replaySpeed === 0.5 ? 0.25 : 1;
    $('replayRate').textContent = replaySpeed + '×';
  };
  function stopReplay() {
    if (mode !== 'replay') return;
    $('replayRate').hidden = $('stopReplay').hidden = true;
    fx.clear();
    showFrame(history.at(-1));
    pose(0);
    change('end');
  }
  $('replay').onclick = () => {
    if (mode !== 'end' || history.length < 2) return;
    fx.clear();
    mode = 'replay';
    showMenu('playing', player, state.score);
    $('hint').classList.remove('show');
    replaySpeed = 1;
    $('replayRate').textContent = '1×';
    $('replayRate').hidden = $('stopReplay').hidden = false;
    cursor = 0;
    replayTime = history[0].s.time;
    last = performance.now();
    sound.ui();
  };
  $('stopReplay').onclick = stopReplay;
  function playFrame(dt) {
    dt *= replaySpeed;
    replayTime += dt;
    if (replayTime > history.at(-1).s.time + 0.52) {
      stopReplay();
      return;
    }
    fx.update(dt);
    while (cursor < history.length && history[cursor].s.time <= replayTime) {
      const f = history[cursor++];
      showFrame(f);
      for (const e of f.shots) {
        const a = actors[e.a];
        fx.trace(e.start, e.point, a.team);
        if (e.impact) fx.spray(e.point, e.normal, e.target);
        sound.shot(a.player, a.pos.distanceTo(player.pos), panOf(a.pos));
        if (a.player && e.target >= 0) sound.hit(f.s.hitKill);
      }
      pose(cursor === 1 ? 0 : f.s.time - history[cursor - 2].s.time);
    }
    if (cursor > 0 && cursor < history.length) {
      const a = history[cursor - 1],
        b = history[cursor],
        u = clamp((replayTime - a.s.time) / Math.max(0.00001, b.s.time - a.s.time), 0, 1);
      if (a.roster[0].alive === b.roster[0].alive && a.at.distanceToSquared(b.at) < 9) {
        camera.position.lerpVectors(a.at, b.at, u);
        camera.quaternion.slerpQuaternions(a.rot, b.rot, u);
        camera.fov = mix(a.fov, b.fov, u);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
      }
      for (let i = 1; i < actors.length; i++) {
        const aa = a.roster[i],
          bb = b.roster[i];
        if (aa.alive !== bb.alive || aa.pos.distanceToSquared(bb.pos) > 9) continue;
        const root = actors[i].body.root;
        root.position.lerpVectors(aa.pos, bb.pos, u);
        root.rotation.y = mix(aa.yaw, bb.yaw, u);
      }
    }
    render();
  }
  function frame(now) {
    monitor(Math.max(1, now - last));
    const elapsed = clamp((now - last) * 0.001, 0.0001, 0.12);
    last = now;
    if (mapOpen) {
      requestAnimationFrame(frame);
      return;
    }
    if (mode === 'playing') {
      const n = Math.ceil(elapsed * 60);
      for (let i = 0; i < n && mode === 'playing'; i++) tick(elapsed / n);
      if (!state.tour) {
        pose(elapsed);
        recordFrame();
      }
      render();
    } else if (mode === 'replay') playFrame(elapsed);
    else if (dirty) render();
    requestAnimationFrame(frame);
  }
  let mapOpen = false;
  function map(racing = false) {
    if (mapOpen || !$('modal').hidden || mode === 'replay') return;
    if (mode === 'playing') pause();
    mapOpen = true;
    requestMap(
      mode === 'paused' ? player.pos.clone() : null,
      racing === 'detail' ? 'detail' : racing === true,
      sound,
    );
  }
  $('inspectStart').onclick = () => {
    if (mode === 'menu' && league.fly) {
      sound.ui();
      map('detail');
    }
  };
  $('atlasBtn').onclick = map;
  window.addEventListener('campus-map', map);
  window.addEventListener(
    'keydown',
    (e) => {
      if (mapOpen) return;
      if (e.code === 'KeyM' && !e.repeat && !e.metaKey && !e.ctrlKey && $('modal').hidden) {
        e.preventDefault();
        map();
      }
    },
    true,
  );
  change('menu');
  render();
  $('loading').hidden = true;
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    pause();
    $('loading').textContent = 'RESTORING GRAPHICS';
    $('loading').hidden = false;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    renderer.shadowMap.needsUpdate = true;
    dirty = true;
    $('loading').hidden = true;
  });
  requestAnimationFrame(frame);

  return function enter(action, destination) {
    mapOpen = false;
    dirty = true;
    last = performance.now();
    if (action === 'resume' && mode === 'paused') {
      deploy();
      return;
    }
    if (mode !== 'menu') change('menu');
    if (action !== 'return') index = destination;
    select(0);
    league.panel('menu');
    if (action === 'walk') $('explore').click();
  };
}
