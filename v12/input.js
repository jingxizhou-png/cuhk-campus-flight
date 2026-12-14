import { createTouch } from './touch.js';
import { $ } from './ui.js';
import { clamp } from './world.js';

const fields = [
  ['aim', '切换瞄准', 'KeyQ'],
  ['jump', '跳跃', 'KeyE'],
  ['reload', '换弹', 'KeyR'],
  ['crouch', '切换蹲姿', 'KeyC'],
  ['auto', '自动前进', 'KeyF'],
  ['brake', '急停', 'KeyX'],
];
const names = { pad: '触控板', mouse: '鼠标', touch: '触摸屏' };
const label = (key) => key.replace(/^Key|^Digit/, '');
const prefsKey = 'cuhk-input-v3';
const defaults = Object.fromEntries(fields.map(([key, , code]) => [key, code]));
const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
const fixed = [...moveKeys, 'KeyP', 'KeyM'];
const gains = { pitch: 0.8, gestures: 1, steering: 1, bridge: 0.3 };
export function createInput({
  canvas,
  controls,
  camera,
  sound,
  state,
  player,
  keys,
  mouse,
  mode,
  pause,
  reload,
  deploy,
  capture,
  select,
}) {
  let type = matchMedia('(pointer: coarse)').matches ? 'touch' : 'pad',
    reverse = false,
    steady = true,
    steer = true,
    tapWalk = true;
  let bindings = { ...defaults },
    tune = { ...gains },
    listening = '';
  let lockedAt = 0,
    auto = false,
    autoRun = false,
    ads = false,
    crouched = false,
    space = false,
    drag = false,
    moved = false;
  let dx = 0,
    dz = 0,
    wheelX = 0,
    wheelZ = 0,
    expiry = 0,
    wheelAt = -1e5,
    braking = false,
    onWheel = false;
  let lastW = -1e5,
    quickRun = false,
    downAt = 0;
  const playing = () => mode() === 'playing',
    usable = () => playing() && player.alive;
  function save() {
    try {
      localStorage.setItem(
        prefsKey,
        JSON.stringify({ type, reverse, steady, steer, tapWalk, bindings, tune }),
      );
    } catch {}
  }
  try {
    const conf = JSON.parse(localStorage.getItem(prefsKey));
    if (conf && names[conf.type]) {
      type = conf.type;
      reverse = !!conf.reverse;
      steady = conf.steady !== false;
      steer = conf.steer !== false;
      tapWalk = conf.tapWalk !== false;
      const options = Object.keys(defaults).map((k) => conf.bindings?.[k]);
      if (
        options.every((key) => /^(Key[A-Z]|Digit[0-9])$/.test(key) && !fixed.includes(key)) &&
        new Set(options).size === options.length
      )
        bindings = { ...conf.bindings };
      for (const k in gains)
        if (Number.isFinite(conf.tune?.[k]))
          tune[k] = clamp(conf.tune[k], Number($(k).min), Number($(k).max));
    }
  } catch {}
  function look(x, y, factor) {
    if (!usable()) return;
    const mult = factor * controls.pointerSpeed;
    camera.rotation.y -= x * mult;
    camera.rotation.x = clamp(camera.rotation.x - y * mult * tune.pitch, -1.45, 1.45);
    sway(x, y);
  }
  function sway(x, y) {
    state.swayX = clamp(state.swayX + 0.007 * x, -1, 1);
    state.swayY = clamp(state.swayY + 0.007 * y, -1, 1);
  }
  function jump() {
    if (usable()) state.jumpAt = state.time;
  }
  function fire(down) {
    mouse.left = !!(usable() && down && !state.tour);
    if (mouse.left) mouse.tap = true;
  }
  function aim(down) {
    ads = !!(usable() && down);
  }
  function aimToggle() {
    aim(!ads);
  }
  function stopAuto() {
    auto = autoRun = false;
    state.cruise = false;
    $('cruise').hidden = true;
  }
  function toggleAuto(run) {
    if (auto) {
      brake();
      return;
    }
    auto = true;
    autoRun = !!run;
    crouched = false;
    expiry = 0;
    braking = true;
    $('cruise').textContent =
      (autoRun ? '自动冲刺' : '自动前进') +
      '　·　' +
      (type === 'pad' && tapWalk ? '轻点停止' : label(bindings.brake) + ' 急停');
    $('cruise').hidden = false;
  }
  function brake() {
    stopAuto();
    quickRun = false;
    lastW = -1e5;
    expiry = 0;
    braking = true;
    dx = dz = 0;
    if (drag) moved = true;
    for (const code of moveKeys) keys.delete(code);
    if (player.grounded) state.vx = state.vz = 0;
  }
  const touch = createTouch({
    canvas,
    look: (x, y) => look(x, y, 0.0049),
    fire,
    aim,
    jump,
    reload,
    pause,
    gain: () => tune.gestures,
  });
  function renderHelp() {
    const instructions = {
      pad:
        '双指滑动与 WASD 同速，单指转向。' +
        (tapWalk ? '轻点启停。' : '轻点切换瞄准。') +
        '按住前推，左右拖动' +
        (steer ? '转弯' : '横移') +
        '，松手停下。连按两次 W 冲刺，双指滑动有间断时可延长滑动缓冲时间。',
      mouse: '移动鼠标转向，按住右键瞄准，按住左键或空格开火。',
      touch:
        '左侧摇杆控制方向，向前推到底冲刺。右侧滑动转向，按住橙色按钮开火时也能转向。顶部按钮可打开地图或暂停。',
    };
    $('guide').textContent = instructions[type];
    $('padOptions').hidden = type !== 'pad';
    $('gesturesRow').hidden = type === 'mouse';
    $('bridgeRow').hidden = type !== 'pad';
    $('steeringRow').hidden = type !== 'pad' || !steer;
    $('steer').checked = steer;
    $('tapWalk').checked = tapWalk;
    $('reverse').checked = reverse;
    $('steady').checked = steady;
    for (const k in tune) {
      $(k).value = tune[k];
      $(k + 'Out').textContent = tune[k].toFixed(2);
    }
    $('profileNote').textContent = {
      pad: '双指移动  ·  ' + (tapWalk ? '轻点启停' : '单指转向') + '  ·  空格开火',
      mouse: 'WASD 移动  ·  右键瞄准  ·  空格开火',
      touch: '左侧移动  ·  右侧转向  ·  按住开火',
    }[type];
    document
      .querySelectorAll('[data-device]')
      .forEach((b) => b.setAttribute('aria-pressed', String(type === b.dataset.device)));
    $('binds').innerHTML = fields
      .map(
        ([key, action]) =>
          '<button data-bind="' +
          key +
          '" type="button" class="' +
          (listening === key ? 'waiting' : '') +
          '">' +
          action +
          ' <kbd>' +
          (listening === key ? '请按键' : label(bindings[key])) +
          '</kbd></button>',
      )
      .join('');
    $('bindNote').textContent = listening
      ? '按字母或数字改键，Esc 取消。'
      : '点击下方按键可改绑，设置会保存在本机。';
    $('runKey').textContent = 'SHIFT + ' + label(bindings.auto);
  }
  function clear() {
    stopAuto();
    space = drag = ads = crouched = quickRun = false;
    dx = dz = wheelX = wheelZ = expiry = 0;
    wheelAt = lastW = -1e5;
    braking = onWheel = false;
    mouse.left = mouse.right = mouse.tap = false;
    state.board = false;
    $('padGuide').hidden = true;
    touch.clear();
  }
  function activate() {
    clear();
    document.body.classList.toggle('tour-mode', !!state.tour && playing());
    touch.setActive(playing() && type === 'touch');
    state.touch = type === 'touch';
    state.steady = steady;
    state.reloadKey = label(bindings.reload);
    if (!playing()) return;
    canvas.focus({ preventScroll: true });
    state.unlocked = type !== 'touch';
    if (type !== 'touch') {
      lockedAt = performance.now();
      capture();
    }
    const primary =
      type === 'pad'
        ? '双指移动    ' +
          (tapWalk ? '轻点启停' : label(bindings.auto) + ' 自动前进') +
          '    ' +
          label(bindings.brake) +
          ' 急停'
        : 'WASD 移动    ' + label(bindings.auto) + ' 自动前进';
    $('hint').textContent =
      type === 'touch'
        ? '左侧移动  ·  右侧转向  ·  ' + (state.tour ? '取景框放大' : '按住开火')
        : primary +
          '    ' +
          (state.tour ? label(bindings.aim) + ' 放大' : '空格开火') +
          '    M 地图    Esc 暂停';
    $('hint').classList.remove('show');
    void $('hint').offsetWidth;
    $('hint').classList.add('show');
  }
  function guide(x, z, active, sprint) {
    const ring = $('padGuide');
    if (ring.hidden === active) ring.hidden = !active;
    if (!active) return;
    ring.classList.toggle('steering', drag && steer);
    ring.classList.toggle('running', sprint);
    $('padDot').style.transform =
      'translate(' + clamp(x, -1, 1) * 21 + 'px,' + clamp(-z, -1, 1) * 21 + 'px)';
  }
  const reset = () => {
    listening = '';
    renderHelp();
  };
  $('binds').onclick = (e) => {
    const b = e.target.closest('[data-bind]');
    if (b) {
      listening = b.dataset.bind;
      renderHelp();
    }
  };
  $('restore').onclick = () => {
    bindings = { ...defaults };
    reverse = false;
    steady = steer = tapWalk = true;
    tune = { ...gains };
    $('detail').checked = !$('detail').disabled;
    $('detail').onchange();
    $('sensitivity').value = '1';
    $('sensitivity').dispatchEvent(new Event('input'));
    save();
    reset();
    sound.ui();
  };
  $('reverse').onchange = () => {
    reverse = $('reverse').checked;
    save();
  };
  $('steady').onchange = () => {
    steady = $('steady').checked;
    save();
  };
  $('tapWalk').onchange = () => {
    tapWalk = $('tapWalk').checked;
    save();
    reset();
  };
  $('steer').onchange = () => {
    steer = $('steer').checked;
    save();
    reset();
  };
  for (const k in tune)
    $(k).oninput = () => {
      tune[k] = +$(k).value;
      $(k + 'Out').textContent = tune[k].toFixed(2);
      save();
    };
  for (const b of document.querySelectorAll('[data-device]'))
    b.onclick = () => {
      type = b.dataset.device;
      reset();
      save();
      sound.ui();
    };
  $('close').addEventListener('click', reset);
  $('controls').addEventListener('click', reset);
  reset();
  function assign(e) {
    if (e.code === 'Escape') {
      reset();
      return;
    }
    if (!/^(Key[A-Z]|Digit[0-9])$/.test(e.code) || fixed.includes(e.code)) {
      $('bindNote').textContent = '请选择 WASD、M 和 P 以外的字母或数字键。';
      return;
    }
    const old = bindings[listening];
    for (const k in bindings) if (bindings[k] === e.code) bindings[k] = old;
    bindings[listening] = e.code;
    save();
    reset();
    sound.ui();
  }
  window.addEventListener('keydown', (e) => {
    // A macOS Command shortcut can swallow keyup for keys already held.
    if (e.code === 'MetaLeft' || e.code === 'MetaRight') {
      if (playing()) {
        keys.clear();
        clear();
      }
      return;
    }
    if (e.metaKey || e.altKey || e.ctrlKey || e.defaultPrevented || e.isComposing) return;
    if (!$('modal').hidden) {
      if (listening) {
        e.preventDefault();
        if (!e.repeat) assign(e);
        return;
      }
      if (e.code === 'Escape') $('close').click();
      else if (e.code === 'Tab') {
        const items = [...$('modal').querySelectorAll('button,input')].filter(
          (b) => b.offsetParent !== null,
        );
        if (e.shiftKey && e.target === items[0]) {
          e.preventDefault();
          items.at(-1).focus();
        }
        if (!e.shiftKey && e.target === items.at(-1)) {
          e.preventDefault();
          items[0].focus();
        }
      }
      return;
    }
    if (mode() === 'replay') {
      if (e.code === 'Escape') $('stopReplay').click();
      return;
    }
    if (!playing()) {
      if (e.code === 'Enter' && e.target.tagName !== 'BUTTON' && !e.repeat) deploy();
      if (mode() === 'menu' && e.target.tagName !== 'INPUT') {
        if (e.code === 'ArrowRight') select(1);
        if (e.code === 'ArrowLeft') select(-1);
      }
      return;
    }
    if (['Tab', 'Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code))
      e.preventDefault();
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (!e.repeat) pause();
      return;
    }
    if (keys.has(bindings.brake) && (moveKeys.includes(e.code) || e.code === bindings.auto)) return;
    if (moveKeys.includes(e.code) && e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Tab') state.board = !state.tour;
    if (e.repeat || !usable()) return;
    if (e.code === 'Space') {
      if (!state.tour) {
        space = true;
        mouse.tap = true;
      }
      return;
    }
    if (moveKeys.includes(e.code)) {
      expiry = 0;
      braking = true;
      if (e.code === 'KeyW' || e.code === 'KeyS') stopAuto();
      if (e.code === 'KeyW') {
        const now = performance.now();
        quickRun = now - lastW < 285;
        lastW = now;
        if (quickRun) crouched = false;
      }
    }
    if (e.code === bindings.aim) aimToggle();
    if (e.code === bindings.jump) jump();
    if (e.code === bindings.reload && !state.tour) reload();
    if (e.code === bindings.auto) toggleAuto(e.shiftKey);
    if (e.code === bindings.brake) brake();
    if (e.code === bindings.crouch) {
      crouched = !crouched;
      stopAuto();
    }
  });
  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    if (e.code === 'Tab') state.board = false;
    if (e.code === 'Space') space = false;
    if (e.code === 'KeyW') quickRun = false;
  });
  // A Mac trackpad emits irregular wheel pulses, frequently below one pixel.
  // Use the wheel vector for direction only. Keep a unit
  // movement vector between events and use the same acceleration as WASD.
  window.addEventListener(
    'wheel',
    (e) => {
      if (!playing() || type !== 'pad' || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      e.preventDefault();
      if (!usable() || drag) return;
      const m = reverse ? -1 : 1;
      let x = -e.deltaX * m,
        z = e.deltaY * m;
      if (!Number.isFinite(x + z) || (!x && !z)) return;
      const now = performance.now(),
        ms = now - wheelAt;
      wheelAt = now;
      // Do not let inertial scroll restart movement immediately after a brake.
      if (keys.has(bindings.brake) || moveKeys.some((code) => keys.has(code))) {
        // The keyboard owns motion until release. Remember the rejected vector
        // so a remaining scroll tail cannot pull the player back afterwards.
        braking = true;
        wheelX = x;
        wheelZ = z;
        expiry = 0;
        return;
      }
      if (braking && ms < 115 && x * wheelX + z * wheelZ > 0) return;
      braking = false;
      // Suppress small lateral deviations, retaining full diagonal input.
      // Hysteresis keeps almost-straight swipes from toggling diagonal travel.
      const continuing = expiry > state.time;
      if (Math.abs(x) < (continuing && !wheelX ? 0.44 : 0.32) * Math.abs(z)) x = 0;
      if (Math.abs(z) < (continuing && !wheelZ ? 0.44 : 0.32) * Math.abs(x)) z = 0;
      const len = Math.hypot(x, z);
      wheelX = x / len;
      wheelZ = z / len;
      const hold = tune.bridge;
      const gap = ms * 0.001;
      expiry = state.time + (expiry > state.time ? clamp(gap * 1.3 + 0.035, hold, hold * 1.22) : hold);
      if (auto && wheelZ < 0) stopAuto();
    },
    { passive: false },
  );
  canvas.addEventListener('mousedown', (e) => {
    if (!playing() || type === 'touch') return;
    e.preventDefault();
    if (!controls.isLocked && performance.now() - lockedAt > 240) {
      lockedAt = performance.now();
      capture();
    }
    if (!usable()) return;
    if (e.button === 2) mouse.right = true;
    if (e.button !== 0) return;
    if (type === 'mouse') {
      fire(true);
      return;
    }
    onWheel = expiry > state.time;
    drag = true;
    moved = false;
    downAt = performance.now();
    dx = dz = expiry = 0;
    controls.enabled = false;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) {
      if (drag) {
        if (
          !keys.has(bindings.brake) &&
          !moved &&
          performance.now() - downAt < 400 &&
          Math.hypot(dx, dz) < 7
        ) {
          if (tapWalk) {
            if (onWheel || moveKeys.some((k) => keys.has(k))) brake();
            else toggleAuto(e.shiftKey);
          } else aimToggle();
        }
        drag = false;
        dx = dz = 0;
      }
      fire(false);
    }
    if (e.button === 2) mouse.right = false;
  });
  canvas.oncontextmenu = (e) => e.preventDefault();
  // PointerLockControls manages pointer capture and standard mouse rotation.
  // A trackpad additionally needs independent pitch gain and steering, so
  // suppress its native rotation before the control's document listener.
  document.addEventListener(
    'mousemove',
    () => {
      controls.enabled = usable() && type === 'mouse' && tune.pitch === 1;
    },
    true,
  );
  document.addEventListener('mousemove', (e) => {
    if (!usable() || type === 'touch') return;
    // Recover a drag released outside the window when pointer lock is denied.
    if (!controls.isLocked && e.isTrusted && drag && !(e.buttons & 1)) {
      drag = moved = false;
      dx = dz = 0;
    }
    const x = e.movementX || 0,
      y = e.movementY || 0;
    if (Math.abs(x) > 700 || Math.abs(y) > 700) return;
    if (drag) {
      if (keys.has(bindings.brake)) return;
      dx = clamp(dx + x * tune.gestures, -100, 100);
      dz = clamp(dz - y * tune.gestures, -102, 102);
      if (!moved && Math.hypot(dx, dz) > 7) {
        stopAuto();
        moved = true;
      }
      return;
    }
    if (controls.isLocked && controls.enabled) sway(x, y);
    else if (
      controls.isLocked ||
      (e.target === canvas && state.unlocked && performance.now() - lockedAt > 120)
    )
      look(x, y, type === 'pad' ? 0.003 : 0.002);
  });
  function axis(p, dead, range) {
    return Math.sign(p) * clamp((Math.abs(p) - dead) / range, 0, 1);
  }
  const motion = {};
  function sample(dt = 1 / 60) {
    let x = 0,
      z = 0,
      turn = 0,
      sprint = false;
    if (type === 'touch') {
      x = touch.input.x;
      z = touch.input.z;
      sprint = touch.input.sprint;
      if (auto && (x || z)) stopAuto();
    }
    if (type === 'pad') {
      if (drag && moved && !keys.has(bindings.brake)) {
        if (steer) {
          z = axis(dz, 7, 54);
          turn = axis(dx, 10, 71);
          // Small horizontal pressure trims the heading, full pressure turns
          // continuously. Integrate against simulation time, not event rate.
          camera.rotation.y -=
            turn * Math.abs(turn) ** 0.45 * 2.62 * tune.steering * (1 - 0.42 * (state.ads || 0)) * dt;
        } else {
          const mag = Math.hypot(dx, dz),
            gain = clamp((mag - 7) / 54, 0, 1) / Math.max(mag, 0.01);
          x = dx * gain;
          z = dz * gain;
        }
        sprint = dz > 78;
      } else if (expiry > state.time) {
        x = wheelX;
        z = wheelZ;
      }
      guide(turn || x, z, (drag && moved) || Math.abs(x) + Math.abs(z) > 0.05, sprint);
    }
    controls.enabled = usable() && type === 'mouse' && tune.pitch === 1;
    state.cruise = auto;
    const held = keys.has(bindings.brake);
    motion.x = held ? 0 : x;
    motion.z = held ? 0 : auto ? 1 : z;
    motion.sprint = sprint || quickRun || autoRun;
    motion.crouch = crouched || touch.input.crouch;
    motion.fire = !state.tour && (space || mouse.left);
    motion.aim = ads || mouse.right;
    return motion;
  }
  return {
    clear,
    activate,
    sample,
    get type() {
      return type;
    },
  };
}
