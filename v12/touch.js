// Each finger owns its action until it lifts, even when it crosses the middle.
// The fire control doubles as a look surface for two-thumb play.
export function createTouch({ canvas, look, fire, aim, jump, reload, pause, gain = () => 1 }) {
  const input = { x: 0, z: 0, sprint: false, crouch: false };
  const hud = document.createElement('div');
  hud.id = 'touch-pad';
  hud.hidden = true;
  hud.setAttribute('role', 'group');
  hud.setAttribute('aria-label', '触屏操作');
  const icons = {
    fire: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3.6" stroke="none" fill="currentColor"/><path d="M2 12h2m16 0h2M12 2v2m0 16v2"/>',
    aim: '<path d="M3 8V3h5m8 0h5v5m0 8v5h-5m-8 0H3v-5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" stroke="none" fill="currentColor"/>',
    reload:
      '<path d="M20.5 10a8.6 8.6 0 0 0-15-3.3L3 9m0-5v5h5m-4.5 5a8.6 8.6 0 0 0 15 3.3L21 15m0 5v-5h-5"/>',
    jump: '<path d="M4 12l8-8 8 8m-8-8v12M5 20h14"/>',
    crouch:
      '<circle cx="15.5" cy="4.5" r="2.4" fill="currentColor" stroke="none"/><path stroke-width="2.5" d="M12 8l-5 6 8 1-3 6m0-13 3 3h5M7 14l-4 6h4"/>',
    map: '<path d="M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16"/>',
    pause: '<path stroke-width="4" d="M8 5v14M16 5v14"/>',
  };
  const labels = {
    fire: '按住开火，滑动调整视角',
    aim: '切换瞄准',
    reload: '换弹',
    jump: '跳跃',
    crouch: '切换蹲下',
    pause: '暂停',
    map: '校园地图',
  };
  const svg = (body) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + body + '</svg>';
  hud.innerHTML = `
    <style>
    #touch-pad{position:fixed;inset:0;z-index:2;touch-action:none;overscroll-behavior:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent;overflow:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px);--ice:#75e8ff;--amber:#ffbe4e}
    #touch-pad[hidden]{display:none}
    #touch-pad *{box-sizing:border-box;touch-action:none}
    #touch-pad svg{pointer-events:none;width:56%;height:56%;stroke:currentColor;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.9;fill:none;filter:drop-shadow(0 1px 1.5px #07121b77)}
    #touch-pad .pad-control,#touch-pad .pad-stick{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;border-radius:50%;border:1.5px solid #f1faffb0;background:#0a18249c;color:#f6f8ed;box-shadow:0 1px 4px #06121f44,inset 0 0 12px #06121f23}
    #touch-pad .pad-control{appearance:none;width:var(--key);height:var(--key);padding:0;margin:0;outline-offset:3px;transition:color .08s,background .08s,border-color .08s,box-shadow .08s}
    #touch-pad .pad-control[data-action="fire"]{width:calc(1.47 * var(--key));height:calc(1.47 * var(--key));border:2px solid var(--amber);color:var(--amber);background:#261807ab;box-shadow:0 1px 5px #1d0c0044,inset 0 0 0 4px #ffba3530}
    #touch-pad .pad-control[data-action="fire"] svg{width:64%;height:64%;stroke-width:1.35}
    #touch-pad .pad-control[data-action="map"],#touch-pad .pad-control[data-action="pause"]{border-radius:7px;background:#07121abb}
    #touch-pad .pad-control.on{color:var(--ice);border-color:var(--ice);background:#04425bd1;box-shadow:0 0 8px #00dfff4f,inset 0 0 0 3px #55e6ff2b}
    #touch-pad .pad-control[data-action="fire"].on{color:#231700;background:#ffb332dc;box-shadow:0 0 11px #e7952d57,inset 0 0 0 3px #ffdf96d9}
    #touch-pad .pad-stick{pointer-events:none;width:var(--diam);height:var(--diam);border-color:#eef6fb87;background:radial-gradient(circle,#0b172321,#06182460 70%,#07182390)}
    #touch-pad .pad-stick:before{content:"";position:absolute;inset:8%;border:1px dashed #f9fcfa6e;border-radius:50%}
    #touch-pad .pad-stick:after{content:"";position:absolute;inset:2%;border:3px solid transparent;border-top-color:currentColor;border-radius:50%;clip-path:polygon(18% 0,82% 0,50% 48%);opacity:.83}
    #touch-pad .pad-stick svg{width:22%;height:22%;position:absolute;left:39%;top:6%;stroke-width:2.1}
    #touch-pad .pad-thumb{width:44%;height:44%;border-radius:50%;border:1.5px solid #f4faffcf;background:#effbff63;box-shadow:0 1px 7px #08172848,inset 0 0 0 3px #0a142020;will-change:transform}
    #touch-pad .pad-stick.on{color:var(--ice);border-color:var(--ice)}
    #touch-pad .pad-stick.on .pad-thumb{border-color:var(--ice);background:#64e4ff90}
    #touch-pad .pad-stick.on svg{opacity:.13}
    #touch-pad .pad-stick.dash{color:var(--amber);border-color:var(--amber)}
    #touch-pad .pad-stick.dash .pad-thumb{border-color:var(--amber);background:#ffb536c4}
    </style>
    <div class="pad-stick" role="img" aria-label="左侧滑动移动，向上推到底冲刺">
      ${svg('<path d="M5 12l7-7 7 7M5 19l7-7 7 7"/>')}
      <div class="pad-thumb"></div>
    </div>
    ${Object.keys(icons)
      .map(
        (name) =>
          '<button tabindex="-1" type="button" class="pad-control" data-action="' +
          name +
          '" aria-label="' +
          labels[name] +
          '" title="' +
          labels[name] +
          '">' +
          svg(icons[name]) +
          '</button>',
      )
      .join('')}
  `;
  canvas.parentElement.appendChild(hud);
  const stick = hud.querySelector('.pad-stick'),
    thumb = hud.querySelector('.pad-thumb');
  const buttons = Object.fromEntries([...hud.querySelectorAll('button')].map((b) => [b.dataset.action, b]));
  const place = (el, x, y) => {
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const fingers = new Map();
  let active = false,
    aimed = false,
    moving = null,
    firing = null,
    turning = null;
  let homeX, homeY, originX, originY, radius, zoneEdge;
  function layout() {
    const w = innerWidth,
      h = innerHeight,
      css = getComputedStyle(hud);
    const left = parseFloat(css.paddingLeft) || 0,
      right = parseFloat(css.paddingRight) || 0;
    const bottom = parseFloat(css.paddingBottom) || 0,
      top = parseFloat(css.paddingTop) || 0;
    const scale = clamp(Math.min(w / 1260, h / 765), 0.73, 1.72);
    const d = clamp(Math.min(h / 9.35, (w - left - right) / 10.4), 42, 70);
    const low = h - Math.max(bottom + 12, 105 * scale);
    const fireX = w - right - 2.12 * d;
    const fireY = clamp(
      low - Math.min(2.4 * d, Math.max(h * 0.18, 1.56 * d)),
      top + 2 * d + 32,
      low - 1.1 * d,
    );
    place(buttons.fire, fireX, fireY);
    place(buttons.aim, fireX - 1.08 * d, fireY - 0.94 * d);
    place(buttons.jump, fireX + 1.08 * d, fireY - 0.94 * d);
    place(buttons.reload, fireX - 1.3 * d, fireY + 0.51 * d);
    place(buttons.crouch, fireX + 1.3 * d, fireY + 0.51 * d);
    const pauseSize = clamp(d * 0.82, 39, 53);
    const room = w * 0.5 > 369 * scale + pauseSize;
    const tour = document.body.classList.contains('tour-mode');
    const row = tour
      ? top + pauseSize * 0.5 + 12
      : Math.max(top + pauseSize * 0.5 + 4, room ? 40 * scale : 69 * scale + pauseSize * 0.5);
    const offset = room ? 132 * scale + pauseSize * 0.5 : pauseSize * 0.59;
    for (const [button, side] of [
      [buttons.map, -1],
      [buttons.pause, 1],
    ]) {
      place(
        button,
        tour ? w - right - 13 - (side === 1 ? 0.5 : 1.7) * pauseSize : w * 0.5 + side * offset,
        row,
      );
      button.style.width = button.style.height = pauseSize + 'px';
    }
    radius = clamp(Math.min(1.19 * d, (h - 293 * scale - 24) * 0.5), 35, 83);
    homeX = left + clamp((w - left - right) * 0.155, radius + 18, 2.5 * radius);
    homeY = clamp(
      fireY + 0.31 * d,
      216 * scale + radius + 7,
      h - Math.max(bottom + 10, 77 * scale + 8) - radius,
    );
    zoneEdge = w * 0.445;
    hud.style.setProperty('--key', d + 'px');
    hud.style.setProperty('--diam', 2 * radius + 'px');
    place(stick, homeX, homeY);
  }
  function highlight(action, on) {
    buttons[action].classList.toggle('on', on);
    if (action === 'crouch' || action === 'aim') buttons[action].setAttribute('aria-pressed', String(on));
  }
  function updateStick(x, y) {
    const dx = x - originX,
      dy = y - originY,
      length = Math.hypot(dx, dy),
      travel = radius * 0.77;
    const force = clamp(((length * gain()) / travel - 0.095) / 0.905, 0, 1),
      unit = 1 / Math.max(length, 0.01);
    input.x = dx * unit * force;
    input.z = -dy * unit * force;
    input.sprint = input.z > 0.66 && force > 0.93 && !input.crouch;
    const factor = Math.min(1, travel * unit);
    thumb.style.transform = 'translate3d(' + dx * factor + 'px,' + dy * factor + 'px,0)';
    stick.classList.toggle('dash', input.sprint);
  }
  function resetStick() {
    moving = null;
    input.x = input.z = 0;
    input.sprint = false;
    thumb.style.transform = '';
    stick.classList.remove('on', 'dash');
    if (homeX !== undefined) place(stick, homeX, homeY);
  }
  function clear() {
    const ids = [...fingers.keys()];
    fingers.clear();
    for (const id of ids) {
      try {
        if (hud.hasPointerCapture(id)) hud.releasePointerCapture(id);
      } catch {}
    }
    if (firing !== null) fire(false);
    if (aimed) aim(false);
    firing = turning = null;
    aimed = input.crouch = false;
    for (const action in buttons) highlight(action, false);
    resetStick();
  }
  function down(e) {
    if (!active || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const id = e.pointerId,
      x = e.clientX,
      y = e.clientY;
    let action = e.target.closest('[data-action]')?.dataset.action;
    if (action === 'pause') {
      clear();
      pause();
      return;
    }
    if (action === 'map') {
      clear();
      window.dispatchEvent(new CustomEvent('campus-map'));
      return;
    }
    if (!action) action = x < zoneEdge ? 'move' : 'look';
    if (
      (action === 'move' && moving !== null) ||
      (action === 'look' && turning !== null) ||
      (action === 'fire' && firing !== null)
    )
      return;
    fingers.set(id, { action, x, y });
    if (hud.isConnected && e.isTrusted) {
      try {
        hud.setPointerCapture(id);
      } catch {
        fingers.delete(id);
        return;
      }
    }
    if (action === 'move') {
      moving = id;
      // Starting on the visible pad gives immediate directional movement.
      // Else start a new stick under the thumb anywhere on the left side.
      const inRing = Math.hypot(x - homeX, y - homeY) <= radius * 1.12;
      originX = inRing ? homeX : x;
      originY = inRing ? homeY : y;
      place(stick, originX, originY);
      stick.classList.add('on');
      updateStick(x, y);
    } else if (action === 'look') turning = id;
    else if (action === 'fire') {
      firing = id;
      highlight(action, true);
      fire(true);
    } else if (action === 'aim') {
      aimed = !aimed;
      highlight(action, aimed);
      aim(aimed);
    } else if (action === 'crouch') {
      input.crouch = !input.crouch;
      highlight(action, input.crouch);
      const p = fingers.get(moving);
      if (p) updateStick(p.x, p.y);
    } else {
      highlight(action, true);
      if (action === 'jump') jump();
      if (action === 'reload') reload();
    }
  }
  function drag(e) {
    const p = fingers.get(e.pointerId);
    if (!p) return;
    e.preventDefault();
    e.stopPropagation();
    const x = e.clientX,
      y = e.clientY;
    if (p.action === 'move') updateStick(x, y);
    else if (p.action === 'look' || (p.action === 'fire' && turning === null)) look(x - p.x, y - p.y);
    p.x = x;
    p.y = y;
  }
  function end(e) {
    const id = e.pointerId,
      p = fingers.get(id);
    if (!p) return;
    fingers.delete(id);
    if (id === moving) resetStick();
    else if (id === turning) turning = null;
    else if (id === firing) {
      firing = null;
      highlight('fire', false);
      fire(false);
    } else if (p.action === 'jump' || p.action === 'reload') highlight(p.action, false);
  }
  hud.addEventListener('pointerdown', down);
  hud.addEventListener('pointermove', drag);
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) hud.addEventListener(type, end);
  hud.addEventListener('contextmenu', (e) => e.preventDefault());
  hud.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  window.addEventListener('blur', clear);
  window.addEventListener('resize', () => {
    if (active) {
      clear();
      layout();
    }
  });
  function setActive(value) {
    if (active === !!value) return;
    active = !!value;
    clear();
    hud.hidden = !active;
    if (active) {
      const label = document.body.classList.contains('tour-mode') ? '切换放大' : labels.aim;
      buttons.aim.title = label;
      buttons.aim.setAttribute('aria-label', label);
      layout();
    }
  }
  return { setActive, clear, input };
}
