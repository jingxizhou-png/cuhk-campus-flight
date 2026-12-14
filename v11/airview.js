import * as T from 'three';
import { createAircraft } from './aircraft.js';
import { surface, makePilot, clamp } from './pilot.js';
import { engine } from './ambience.js';
import { sample } from './voyage.js';
import { places } from './places.js';

const $ = (id) => document.getElementById(id);
const views = ['跟随', '机头', '俯瞰', '侧后追拍'];
const axes = new Set([
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'KeyE',
  'KeyQ',
  'KeyW',
  'KeyS',
  'ShiftLeft',
  'ShiftRight',
]);
function pair(keys, plus, minus) {
  return Number(plus.some((k) => keys.has(k))) - Number(minus.some((k) => keys.has(k)));
}
export function flightDeck(scene, sound) {
  const plane = createAircraft();
  scene.add(plane.root);
  plane.root.visible = false;
  const hum = engine(sound);
  const held = new Set();
  const up = new Set(),
    down = new Set();
  let terrain,
    sim,
    earth,
    view = 0,
    stick = null,
    stickX = 0,
    stickY = 0,
    clock = 0,
    wheelTurn = 0,
    wheelEnd = 0,
    gesture = 0,
    gestureAt = -1000,
    priorSpeed = 15,
    cruise = 15;
  let scrollUntil=0,scrollPower=0;
  let lastRead = 0,
    zoom = 1,
    requested = 1,
    userWheelAfter = 0;
  let orbit = null,
    pan = 0,
    tilt = 0,
    named = null;
  function init(e) {
    earth = e;
    if (!terrain) {
      terrain = e.ground || surface(e.group);
      sim = makePilot(terrain);
    }
  }
  function release() {
    orbit = null;
    stick = null;
    stickX = stickY = wheelTurn = wheelEnd = 0;
    gesture = gestureAt = 0;
    scrollUntil=0;
    held.clear();
    up.clear();
    down.clear();
    for (const id of ['push', 'pull']) $(id).classList.remove('engaged');
    $('padRing').hidden = true;
    hum.stop();
  }
  for (const [id, set] of [
    ['push', up],
    ['pull', down],
  ]) {
    const b = $(id);
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      set.add(e.pointerId);
      if (sim) sim.p.throttle = clamp(sim.p.throttle + (id === 'push' ? 1.3 : -1.3), 0, 46);
      b.classList.add('engaged');
    };
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          set.delete(e.pointerId);
          if (!set.size) b.classList.remove('engaged');
        };
    b.onclick = (e) => {
      if (!e.detail && sim) sim.p.throttle = clamp(sim.p.throttle + (id === 'push' ? 3 : -3), 0, 46);
    };
  }
  window.addEventListener('keyup', (e) => held.delete(e.code), true);
  window.addEventListener('blur', release);
  function changeView() {
    pan = tilt = 0;
    orbit = null;
    view = (view + 1) % views.length;
    $('cameraName').textContent = views[view];
    zoom = requested = 1;
  }
  function reset(location, speed = 15, pin = null, defaultView = false) {
    release();
    if (defaultView) {
      view = 0;
      $('cameraName').textContent = views[0];
    }
    pan = tilt = 0;
    named = pin !== null && pin >= 0 ? { pin, until: clock + 6 } : null;
    sim?.reset(location, speed);
    priorSpeed = cruise = speed;
    groundBlend=1-T.MathUtils.smoothstep(sim?.p.above??20,2.4,16);
    zoom = requested = 1;
    lastRead = 0;
  }
  function fromShot(t, approach = false, pin = null) {
    const [x, y, z, a, b, c] = sample(t);
    // Reframe the approach for a chase camera. The cinematic overhead poses
    // otherwise place the landmark beneath the fuselage.
    const altitude = approach ? Math.min(y, b + 0.46 * Math.hypot(x - a, z - c) - 5) : y;
    reset([x, altitude, z, Math.atan2(a - x, z - c)], approach ? 10 : 13, pin);
  }
  function stop() {
    release();
    plane.root.visible = false;
    earth?.aircraft(null);
  }
  function key(e) {
    if (axes.has(e.code)) {
      if (held.has(e.code)) return true;
      held.add(e.code);
      if (e.code === 'KeyW' || e.code === 'KeyS') {
        sim.p.throttle = clamp(sim.p.throttle + (e.code === 'KeyW' ? 1.15 : -1.15), 0, 46);
        userWheelAfter = performance.now() + 280;
      }
      if (e.code.startsWith('Arrow') || e.code === 'KeyA' || e.code === 'KeyD') wheelTurn = wheelEnd = 0;
      return true;
    }
    if(sim.p.wheels&&(e.code==='KeyX'||e.code==='KeyZ'))return true;
    if (e.code === 'KeyZ') {
      if (!e.repeat) {
        const p = sim.p;
        if (!p.precision) cruise = p.throttle || priorSpeed;
        p.precision = !p.precision;
        p.throttle = p.precision ? 5 : cruise;
        userWheelAfter = performance.now() + 460;
        wheelTurn = wheelEnd = 0;
      }
      return true;
    }
    if (e.code === 'KeyX') {
      if (!e.repeat) {
        const p = sim.p;
        if (p.throttle > 0) {
          priorSpeed = p.throttle;
          p.throttle = 0;
        } else p.throttle = priorSpeed;
        wheelEnd = wheelTurn = 0;
        userWheelAfter = performance.now() + 600;
        scrollUntil=0;
    held.clear();
        up.clear();
        down.clear();
      }
      return true;
    }
    return false;
  }
  function pointer(e, kind) {
    if (kind === 'down') {
      if (stick || orbit) return;
      if (e.altKey || e.button === 2) {
        orbit = { x: e.clientX, y: e.clientY, id: e.pointerId, pan, tilt };
        return;
      }
      stick = { x: e.clientX, y: e.clientY, id: e.pointerId };
      const dot = $('padRing');
      dot.hidden = false;
      dot.style.left = stick.x + 'px';
      dot.style.top = stick.y + 'px';
      dot.firstElementChild.style.transform = 'none';
      return;
    }
    if (orbit && orbit.id === e.pointerId) {
      if (kind === 'up') {
        orbit = null;
        return;
      }
      pan = clamp(orbit.pan + ((orbit.x - e.clientX) / innerWidth) * 5.4, -Math.PI, Math.PI);
      tilt = clamp(orbit.tilt + ((orbit.y - e.clientY) / innerHeight) * 2, -1, 1.36);
      return;
    }
    if (!stick || stick.id !== e.pointerId) return;
    if (kind === 'up') {
      orbit = null;
      stick = null;
      stickX = stickY = 0;
      $('padRing').hidden = true;
      return;
    }
    const range = clamp(Math.min(innerWidth, innerHeight) * 0.105, 42, 95);
    const x = (e.clientX - stick.x) / range,
      y = (stick.y - e.clientY) / range;
    const axis = (v) => Math.sign(v) * Math.pow(clamp((Math.abs(v) - 0.032) / 0.968, 0, 1), 1.34);
    stickX = axis(x);
    stickY = axis(y);
    const size = Math.min(1, 1 / Math.max(1, Math.hypot(x, y))) * ($('padRing').clientWidth * 0.38);
    $('padRing').firstElementChild.style.transform = 'translate(' + x * size + 'px,' + -y * size + 'px)';
  }
  function wheel(e, paused = false) {
    const now = performance.now();
    if (!e.ctrlKey && (now < userWheelAfter || held.has('KeyW') || held.has('KeyS'))) return;
    let a = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 300 : 1;
    if (e.ctrlKey) {
      requested = clamp(requested * Math.exp(clamp(e.deltaY * 0.009, -0.18, 0.18)), 0.64, 1.3);
      if (paused) zoom = requested;
    } else {
      // Lock each continuous two-finger gesture to one axis. Integrate
      // horizontal displacement once, then smooth it over simulation time.
      const x = e.deltaX * a,
        y = e.deltaY * a;
      if (Math.max(Math.abs(x), Math.abs(y)) < 0.1) return;
      if (now - gestureAt > 140 || !gesture) gesture = Math.abs(x) > Math.abs(y) * 1.14 ? 1 : 2;
      gestureAt = now;
      if (gesture === 1) {
        if (Math.sign(wheelTurn) !== Math.sign(x) && Math.abs(x) > 1) wheelTurn = 0;
        wheelTurn = clamp(wheelTurn + x * 0.00265, -0.41, 0.41);
        wheelEnd = now + 530;
      } else {
        if(sim.p.wheels && Math.abs(y)>.6){scrollUntil=now+145;scrollPower=-Math.sign(y)}
        sim.p.throttle = clamp(sim.p.throttle - clamp(y * (sim.p.precision ? 0.018 : 0.044), -6, 6), 0, 46);
      }
    }
  }
  function nearest(p) {
    if (named && clock < named.until) return named.pin;
    let dist = Infinity,
      id = 0;
    for (let k = 0; k < places.length; k++) {
      const [, , x, z] = places[k],
        d = Math.hypot(x - p.x, z - p.z);
      const score = k <= 14 ? d : d * 1.7 + 12;
      if (score < dist) {
        dist = score;
        id = k;
      }
    }
    return id;
  }
  function display(p, now) {
    const set = (id, v) => {
      const el = $(id);
      if (el.textContent !== v) el.textContent = v;
    };
    const n = nearest(p),
      heading = ((Math.round((p.yaw * 180) / Math.PI) % 360) + 360) % 360;
    const strip=p.road&&p.above<24;
    set('regionName', strip?p.road.r.name:places[n][0].split(' · ')[0]);
    if($('heightAGL')){
      set('heightAGL',p.wheels?'0.0':Math.max(0,p.above-1.17).toFixed(p.above<25?1:0));
      const plate=$('gearState');
      if(plate){
        plate.hidden=!strip&&!p.wheels;
        plate.dataset.phase=p.phase;
        plate.dataset.rolling=p.wheels?'yes':'no';
        plate.dataset.gear=p.gear.toFixed(2);
        set('gearState',(p.wheels?(p.speed<.08?'驻停':p.braking?'制动':p.phase==='rotate'?'抬轮':'滑跑'):p.phase==='lift'?'离地':p.gear>.95?'起落架已放下':p.gear>.04?'收放中':'起落架已收起')+'  ·  余 '+Math.max(0,Math.round(p.lengthLeft))+' m');
      }
    }
    set('altitude', String(Math.round(p.y)));
    set('airspeed', String(Math.round(p.speed * 3.6)));
    set('bearing', String(heading).padStart(3, '0') + '°');
    $('needle').style.transform = 'rotate(' + heading + 'deg)';
    $('thrustBar').style.transform = 'scaleX(' + clamp(p.throttle / 46, 0, 1) + ')';
    let status = p.edge
      ? '接近地图边缘 · 自动转回'
      : p.guard
        ? '前方受阻 · 转向或按 ↑ 拉升'
        : p.y > 419
          ? '已达高度上限'
          : p.throttle === 0 && p.speed < 0.5
            ? '悬停 · 按 W 或 ＋ 前进'
            : '';
    if (matchMedia('(pointer:coarse)').matches && p.throttle === 0 && p.speed < 0.5 && !p.edge && !p.guard)
      status = '悬停 · 按 ＋ 前进';
    $('assist').hidden = !status;
    if (p.precision && !status) status = '慢飞 · Z 恢复';
    $('assist').hidden = !status;
    const touch=matchMedia('(pointer:coarse)').matches;
    if (p.wheels) {
      status=p.guard?'接近路肩或路端 · L 重新进场':
       p.lengthLeft<23?'余量不足 · 按住 S 刹停，按 L 重新进场':
       p.speed<7?(touch?'按住 ＋ 并向上拖动起飞':'按住 W ＋ ↑ 滑跑起飞　·　S 刹车'):
       (touch?'按住 ＋ 并向上拖动抬轮':'持续按住 W ＋ ↑ 拉起　·　42 km/h 离地');
    } else if(strip && p.phase==='final'){
      status=p.speed>30?'进场过快 · 按住 ↓ 辅助减速':
        p.speed<3.33?'速度不足 · 加速至 12 km/h 以上':
        !p.aligned?'对正道路 · 轻按 ← → 修正':
        touch?'持续向下拖动至接地':'按住 ↓ 至接地　·　松开方向键辅助对正';
    } else if(p.phase==='lift')status='已离地 · 收起起落架';
    else if(strip&&!p.aligned)status='对正道路 · 轻按 ← → 修正';
    $('assist').hidden=!status;
    set('assist', status);
    lastRead = now;
  }
  const centre = new T.Vector3();
  let groundBlend=0;
  function camera(cam, p, future) {
    const t = future ? 0.68 : 0;
    const yaw = p.viewYaw + t * p.rate + pan + (view===3?.63+.21*p.bank:0);
    const x = p.x + Math.sin(p.yaw + t * 0.5 * p.rate) * t * p.speed,
      z = p.z - Math.cos(p.yaw + t * 0.5 * p.rate) * t * p.speed,
      y = p.y + p.rise * t;
    const aspect = innerWidth / innerHeight;
    const zoomOut = clamp((1.1 - aspect) * 1.5, 0, 1.25);
    const scale = 1 + zoomOut * 0.62;
    let back = (view === 1 ? 0 : view === 2 ? 10 : view === 3 ? 14.8 : 17.6 + p.speed * .053) * scale;
    let up = (view === 1 ? 0.43 : view === 2 ? 33 : view === 3 ? 4.45 : 7.35 + p.speed * .041) * scale;
    // Smooth the boom over abrupt changes of canopy / rooftop height.
    const groundCam=groundBlend;
    if(view===0){
      back=T.MathUtils.lerp(back,15.3*scale,groundCam);
      up=T.MathUtils.lerp(up,3.56*scale,groundCam);
    }
    if (view !== 1 && tilt) {
      const radius = Math.hypot(back, up);
      const angle = clamp(Math.atan2(up, back) + tilt, 0.09, 1.55);
      up = radius * Math.sin(angle);
      back = radius * Math.cos(angle);
    }
    let cx = x - Math.sin(yaw) * back,
      cz = z + Math.cos(yaw) * back;
    // Test the boom from the fuselage to the lens, retracting the camera
    // on a wall instead of swinging to rooftop level.
    if(view===3 || (view===0 && !p.road)){
      let t=1;
      for(let k=1;k<=14;k++){
        const a=k/14;
        if(terrain(x+(cx-x)*a,z+(cz-z)*a)>y+up*a-1.06){t=Math.max(.12,(k-1.65)/14);break;}
      }
      back*=t;up*=t;cx=x-Math.sin(yaw)*back;cz=z+Math.cos(yaw)*back;
    }
    const cy = Math.max(y+up,terrain(cx,cz)+(view===1?.21:.69));
    cam.position.set(cx, cy, cz);
    cam.aspect = aspect;
    cam.fov = (view === 1 ? 60 : view === 2 ? 48 : 46) + zoomOut * 11 + p.speed * 0.096;
    cam.fov *= view === 1 ? zoom : clamp(zoom, 0.85, 1.18);
    cam.near = 0.48;
    cam.far = 1250;
    const down =
      view === 1
        ? clamp(.264-.23*groundCam - p.pitch * 0.67 + tilt, -0.84, 1.5)
        : Math.atan2(cy - y, back) - (view === 2 ? 0.052 : view === 3 ? .058 : .134-.066*groundCam) - p.pitch * 0.16;
    cam.rotation.set(-down, -yaw, -p.bank * (view === 1 ? 0.49 : view === 2 ? 0.04 : view===3?.072:.15), 'YXZ');
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const d = clamp((y - terrain(x, z, true) + up) / Math.max(0.24, Math.sin(down)), 60, 540);
    if (!future) {
      cam.getWorldDirection(centre).multiplyScalar(d).add(cam.position);
      return { target: centre, dist: d };
    }
  }
  function update(cam, ahead, dt, now, run) {
    const p = sim.p;
    if (run) {
      const dx = pair(held, ['ArrowRight', 'KeyD'], ['ArrowLeft', 'KeyA']);
      if (dx || stickX || now > wheelEnd) wheelTurn = 0;
      const swept = clamp(wheelTurn * -Math.expm1(-dt * 13), -dt, dt);
      wheelTurn -= swept;
      const input = {
        turn: dx || stickX || (dt > 0 ? swept / dt : 0),
        climb: pair(held, ['ArrowUp', 'KeyE'], ['ArrowDown', 'KeyQ']) || stickY,
        power: pair(held, ['KeyW'], ['KeyS']) || Number(up.size > 0) - Number(down.size > 0) || (now<scrollUntil?scrollPower:0),
        boost: held.has('ShiftLeft') || held.has('ShiftRight'),
      };
      sim.advance(dt, input);
      clock += dt;
      if (Math.abs(input.turn) > 0.1) named = null;
      if (!orbit) {
        const fall = Math.exp(-dt * 5.2);
        pan *= fall;
        tilt *= fall;
        if (Math.abs(pan) + Math.abs(tilt) < 0.0001) pan = tilt = 0;
      }
      zoom += (requested - zoom) * -Math.expm1(-dt * 12);
    }
    plane.root.visible = view !== 1;
    plane.root.position.set(p.x, p.y, p.z);
    plane.root.rotation.set(p.pitch, -p.yaw, -p.bank, 'YXZ');
    plane.update(run ? dt : 0, p.speed, p.bank, p.pitch, p.turn,p.climb,p.gear,p.compression,p.wheels?p.turn:0);
    earth.aircraft(p);
    groundBlend+=((1-T.MathUtils.smoothstep(p.above,2.4,16))-groundBlend)*-Math.expm1(-dt*5.8);
    const c = camera(cam, p, false);
    camera(ahead, p, true);
    if (!lastRead || now - lastRead >= 65 || !run) display(p, now);
    hum.tick(p, run && !document.hidden);
    return c;
  }
  return {
    update,
    init,
    reset,
    fromShot,
    changeView,
    key,
    pointer,
    wheel,
    release,
    stop,
    get time() {
      return clock;
    },
    get pos() {
      return sim?.p;
    },
    get region() {
      return sim ? nearest(sim.p) : 0;
    },
  };
}
