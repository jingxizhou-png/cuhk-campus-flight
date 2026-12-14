import * as T from 'three';
import { $ } from './ui.js';

const modes = {
  team: { label: '团队对战', desc: '每次淘汰得 1 分，率先达到目标的队伍获胜。', limits: [10, 20, 30] },
  zone: { label: '轮换占点', desc: '圈内人数占优的队伍每秒得 1 分，每 25 秒换区。', limits: [30, 60, 90] },
  flight: { label: '环校飞行', desc: '驾驶 CU-11 掠过校园，练习转弯和公路起降。' },
};
const key = 'campus-v4-matches';
const saved = () => {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
};
const store = (value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
};
export const clock = (t) => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');
const ranked = (actors, zone) =>
  actors
    .slice()
    .sort(
      (a, b) => (zone ? b.hold - a.hold : 0) || b.kills - a.kills || a.deaths - b.deaths || a.id - b.id,
    );

export function competition(state, actors, sound) {
  let preset = 'flight',
    length = 1,
    recorded = false;
  let settings = saved();
  if (typeof settings !== 'object' || Array.isArray(settings)) settings = {};
  if (Object.hasOwn(modes, settings.mode)) preset = settings.mode;
  if ([0, 1, 2].includes(settings.length)) length = settings.length;
  function sync() {
    const m = modes[preset],
      fly = preset === 'flight';
    $('menu').toggleAttribute('data-tour', fly);
    for (const b of document.querySelectorAll('[data-format]'))
      b.setAttribute('aria-pressed', b.dataset.format === preset);
    $('roundLength').hidden = fly;
    if (!fly)
      for (const [i, b] of Array.from($('roundLength').querySelectorAll('button')).entries()) {
        b.setAttribute('aria-pressed', length === i);
        b.textContent = m.limits[i] + ' 分';
      }
    $('formatDesc').textContent = m.desc;
    $('modeText').textContent = fly ? 'CUHK FROM ABOVE' : '中央校园 · ' + m.label;
    $('action').innerHTML = fly ? '开始飞行 <small>TAKE FLIGHT</small>' : 'DEPLOY <small>开始对战</small>';
    $('devices').hidden = fly;
    $('flightHelp').hidden = !fly;
    $('profileNote').hidden = fly;
    $('explore').hidden = false;
    const tally = settings[preset + '-' + length] || { n: 0, w: 0 };
    $('formatMeta').hidden = fly;
    $('formatMeta').textContent = fly
      ? ''
      : '4 VS 4　·　' +
        [3, 5, 7][length] +
        ' 分钟　·　' +
        (tally.n ? '本机 ' + tally.n + ' 局　' + tally.w + ' 胜' : '单人 + 7 名电脑玩家');
  }
  for (const b of document.querySelectorAll('[data-format]'))
    b.onclick = () => {
      preset = b.dataset.format;
      settings.mode = preset;
      store(settings);
      sync();
      sound.ui();
    };
  Array.from($('roundLength').querySelectorAll('button')).forEach(
    (b, i) =>
      (b.onclick = () => {
        length = i;
        settings.length = i;
        store(settings);
        sync();
        sound.ui();
      }),
  );
  function start() {
    recorded = false;
    const zone = preset === 'zone';
    Object.assign(state, {
      zone,
      limit: modes[preset].limits?.[length] || 20,
      zoneIndex: 0,
      owner: -1,
      blue: 0,
      red: 0,
      inside: false,
      scoreClock: [0, 0],
      swapAt: 25,
      elapsedLimit: [180, 300, 420][length],
      ended: false,
    });
    for (const b of actors) b.hold = 0;
  }
  function finish() {
    if (recorded) return;
    state.ended = true;
    recorded = true;
    const k = preset + '-' + length;
    const line = settings[k] || { n: 0, w: 0 };
    line.n++;
    line.w += +(state.score[0] > state.score[1]);
    settings[k] = line;
    store(settings);
  }
  function panel(mode) {
    const home = mode === 'menu',
      end = mode === 'end',
      board = $('matchBoard');
    $('rules').hidden = !home;
    $('devices').hidden = false;
    $('flightHelp').hidden = true;
    $('profileNote').hidden = false;
    board.hidden = state.tour || (!end && mode !== 'paused');
    if (home) sync();
    if (board.hidden) return;
    const zone = state.zone;
    $('modeText').textContent =
      (zone ? '轮换占点' : '团队对战') + '　·　' + state.limit + ' 分制　·　' + clock(state.time);
    const stat = settings[preset + '-' + length] || { n: 0, w: 0 };
    const rank = ranked(actors, zone);
    const leader = rank[0];
    board.innerHTML =
      '<header><b>' +
      (end ? '本局战报' : '实时战绩') +
      '</b><span>本机 ' +
      stat.n +
      ' 局　' +
      stat.w +
      ' 胜</span></header>' +
      [0, 1]
        .map(
          (team) =>
            '<section class="side' +
            team +
            '"><div><b>' +
            (team ? '红队' : '蓝队') +
            '　' +
            state.score[team] +
            '</b><small>淘汰</small><small>出局</small><small>' +
            (zone ? '占点 / 秒' : 'K/D') +
            '</small></div>' +
            rank
              .filter((x) => x.team === team)
              .map(
                (a) =>
                  '<div ' +
                  (a.player ? 'class="self"' : '') +
                  '><b>' +
                  a.name +
                  (a === leader && end ? ' <em>MVP</em>' : '') +
                  '</b><span>' +
                  a.kills +
                  '</span><span>' +
                  a.deaths +
                  '</span><span>' +
                  (zone ? a.hold.toFixed(1) : (a.kills / Math.max(1, a.deaths)).toFixed(2)) +
                  '</span></div>',
              )
              .join('') +
            '</section>',
        )
        .join('');
  }
  return {
    start,
    finish,
    panel,
    get fly() {
      return preset === 'flight';
    },
  };
}

// The course layout and all point calculations use the virtual arena's coordinates.
export const rings = [
  { id: 'A', x: 0, z: 6.65, y: 0, r: 5.35, title: '大道' },
  { id: 'B', x: 10.7, z: -14.2, y: 2.4, r: 5.35, title: '广场北' },
  { id: 'C', x: -10.7, z: -14.2, y: 2.4, r: 5.35, title: '广场南' },
];
export const zoneColors = [0x47e0ff, 0xff6a54, 0xffc346];
export function buildRing(scene) {
  const group = new T.Group();
  group.visible = false;
  scene.add(group);
  const bands = [];
  const mat = (opacity) => {
    const m = new T.MeshBasicMaterial({
      opacity,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    bands.push(m);
    return m;
  };
  function add(g, m, h) {
    const o = new T.Mesh(g, m);
    o.position.y = h;
    group.add(o);
    return o;
  }
  const aura = mat(0.068);
  add(new T.CircleGeometry(1, 80), aura, 0.035).rotation.x = -Math.PI / 2;
  add(new T.RingGeometry(0.975, 1, 80), mat(0.93), 0.052).rotation.x = -Math.PI / 2;
  add(new T.CylinderGeometry(1, 1, 0.39, 80, 1, true), mat(0.15), 0.215);
  const dash = mat(0.9);
  for (let j = 0; j < 32; j++) {
    const o = add(new T.RingGeometry(0.92, 0.966, 3, 1, (j * Math.PI) / 16, 0.046), dash, 0.062);
    o.rotation.x = -Math.PI / 2;
  }
  return (s, playing) => {
    group.visible = !!(playing && !s.tour && s.zone);
    if (!group.visible) return;
    const z = rings[s.zoneIndex];
    group.position.set(z.x, z.y, z.z);
    group.scale.set(z.r, 1, z.r);
    for (const m of bands) m.color.setHex(zoneColors[s.owner === 0 || s.owner === 1 ? s.owner : 2]);
    aura.opacity = 0.07 + 0.022 * Math.sin(s.time * 3);
  };
}
export function points(s, actors, dt) {
  const slot = Math.floor(s.time / 25);
  s.zoneIndex = slot % rings.length;
  s.swapAt = (slot + 1) * 25;
  const z = rings[s.zoneIndex];
  s.blue = 0;
  s.red = 0;
  s.inside = false;
  for (const a of actors) {
    if (!a.alive || Math.hypot(a.pos.x - z.x, a.pos.z - z.z) > z.r || Math.abs(a.pos.y - z.y) > 2.35)
      continue;
    if (a.team) s.red++;
    else s.blue++;
    if (a.player) s.inside = true;
  }
  s.owner = s.blue === s.red ? (s.blue ? -2 : -1) : s.blue > s.red ? 0 : 1;
  if (s.owner < 0) return;
  for (const a of actors) {
    if (
      a.alive &&
      a.team === s.owner &&
      Math.hypot(a.pos.x - z.x, a.pos.z - z.z) <= z.r &&
      Math.abs(a.pos.y - z.y) <= 2.35
    )
      a.hold += dt;
  }
  s.scoreClock[s.owner] += dt;
  if (s.scoreClock[s.owner] >= 1 - 1e-7) {
    s.scoreClock[s.owner] -= 1;
    s.score[s.owner]++;
  }
}
