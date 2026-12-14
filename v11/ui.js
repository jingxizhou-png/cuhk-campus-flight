import { rng } from './world.js';
export const $ = (id) => document.getElementById(id);
export function wordmark() {
  const c = $('wordmark'),
    g = c.getContext('2d'),
    r = rng(78212);
  const glyph = {
    C: [70, 'M0 12L12 0H58L70 12V39H45V21H25V79H45V61H70V88L58 100H12L0 88Z'],
    U: [70, 'M0 0H25V79H45V0H70V88L58 100H12L0 88Z'],
    H: [70, 'M0 0H25V39H45V0H70V100H45V61H25V100H0Z'],
    K: [77, 'M0 0H25V38L49 0H76L46 46L77 100H48L29 64L25 70V100H0Z'],
    T: [66, 'M0 0H66V21H45V100H21V21H0Z'],
    A: [76, 'M0 100L19 0H57L76 100H50L48 83H28L26 100ZM31 64H45L38 21Z'],
    I: [24, 'M0 0H24V100H0Z'],
    L: [58, 'M0 0H24V79H58V100H0Z'],
    O: [70, 'M0 12L12 0H58L70 12V88L58 100H12L0 88ZM25 21V79H45V21Z'],
    P: [68, 'M0 0H56L68 12V56L56 68H24V100H0ZM24 20V48H44V20Z'],
    S: [68, 'M0 12L12 0H56L68 12V33H44V20H24V37L58 44L68 54V88L56 100H12L0 88V67H24V80H44V63L10 56L0 46Z'],
    ' ': [21, ''],
  };
  function row(txt, y, h, gap, color) {
    const w = [...txt].reduce((a, c) => a + glyph[c][0] + gap, -gap);
    g.save();
    g.translate(0, y);
    g.scale(c.width / w, h / 100);
    g.fillStyle = color;
    for (const ch of txt) {
      g.fill(new Path2D(glyph[ch][1]), 'evenodd');
      g.translate(glyph[ch][0] + gap, 0);
    }
    g.restore();
  }
  row('CUHK', 0, 541, 6, '#f7f6eb');
  row('TACTICAL OPS', 582, 226, 7, '#ffb436');
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 32600; i++) {
    let x = r() * 1600,
      y = r() * 808,
      s = r() ** 5 * 3.8 + 0.4;
    g.fillStyle = 'rgba(0,0,0,' + (r() * 0.58 + 0.11) + ')';
    g.fillRect(x, y, s * r(), s);
    if (i < 290) for (let j = 0; j < 36; j++) g.fillRect(x + r() * 25, y + r() * 7, r() * 3, r() * 2);
  }
  const pat = document.createElement('canvas');
  pat.width = pat.height = 170;
  const ctx = pat.getContext('2d'),
    noise = ctx.createImageData(170, 170);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = r() * 255;
    noise.data[i + 3] = 255;
  }
  ctx.putImageData(noise, 0, 0);
  document.documentElement.style.setProperty('--noise', 'url(' + pat.toDataURL() + ')');
}
export const views = [
  ['University Mall', '百萬大道', 4.4, 2.32, 19.8, -10.5, 5.7, -10, 54],
  ['Gate of Wisdom', '仲門 · 烽火台', -6.6, 3.48, 3.5, -4.2, 5.9, -9, 57],
  ['Science Centre', '科學館', -2, 3, 241, 8, 6, 264, 54],
  ['University Library', '大學圖書館', 10, 3.66, -17, -9, 9, -33, 65],
  ['United College', '聯合書院 · 胡忠圖書館', 154.2, 35.75, -110, 161, 41, -65, 45],
  ['Pavilion of Harmony', '新亞書院 · 合一亭', 208, 35.69, 374.75, 204, 34.12, 391, 61],
  ['New Asia College', '新亞書院 · 錢穆圖書館', 173, 35.65, 346, 208, 40, 337, 61],
  ['Hillside Walk', '山坡步道', 40, 1.74, 228, 61, 37 - 31, 220, 59],
];
export function setupMenu(sound, onAction, onBack, select) {
  wordmark();
  const slider = $('sensitivity');
  function update() {
    $('value').textContent = (+slider.value).toFixed(2);
    slider.style.setProperty('--pct', ((slider.value - 0.25) / 2.25) * 100 + '%');
    try {
      localStorage.setItem('cuhk-sensitivity', slider.value);
    } catch {}
  }
  try {
    slider.value = localStorage.getItem('cuhk-sensitivity') || '1';
  } catch {}
  slider.oninput = update;
  slider.onchange = () => sound.ui();
  update();
  $('controls').onclick = () => {
    $('modal').hidden = false;
    $('close').focus();
    sound.ui();
  };
  $('close').onclick = () => {
    $('modal').hidden = true;
    $('controls').focus();
    sound.ui();
  };
  $('modal').onclick = (e) => {
    if (e.target === $('modal')) $('close').click();
  };
  $('sound').onclick = () => {
    sound.toggle();
    $('waves').setAttribute('d', sound.muted ? 'M16 9l6 6M22 9l-6 6' : 'M16 9q3 3 0 6M19 6q6 6 0 12');
    $('sound').title = sound.muted ? 'Enable sound' : 'Mute sound';
    $('sound').setAttribute('aria-label', $('sound').title);
  };
  if (!document.fullscreenEnabled && !document.webkitFullscreenEnabled) $('full').hidden = true;
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement)
        (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      else
        await (
          document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
        ).call(document.documentElement);
    } catch {}
  };
  $('deploy').onclick = onAction;
  $('back').onclick = onBack;
  $('next').onclick = () => {
    select(1);
    sound.ui();
  };
  $('prev').onclick = () => {
    select(-1);
    sound.ui();
  };
}
export function showMenu(state, player, score, tour = false) {
  const home = state === 'menu',
    end = state === 'end';
  $('explore').hidden = !home;
  $('modeText').textContent = tour ? 'CAMPUS WALK' : '中央校园 · 团队对战';
  $('menu').className = state;
  $('hud').hidden = state !== 'playing';
  $('menu').hidden = state === 'playing';
  $('map').hidden = !home;
  $('back').hidden = home;
  $('replay').hidden = !end;
  $('wordmark').hidden = !home;
  $('subtitle').hidden = !home;
  $('headline').hidden = home;
  $('headline').textContent = end ? (score[0] > score[1] ? 'Victory' : 'Defeat') : 'Paused';
  $('headline').style.color = end ? (score[0] > score[1] ? '#ffbe49' : '#ff7957') : '';
  $('action').innerHTML = home
    ? 'DEPLOY <small>开始对战</small>'
    : end
      ? 'PLAY AGAIN <small>再来一局</small>'
      : 'RESUME <small>继续</small>';
  $('result').hidden = home || tour;
  const r = player.kills / Math.max(1, player.deaths);
  $('result').innerHTML = [
    ['比分', score.join(' – ')],
    ['淘汰', player.kills],
    ['出局', player.deaths],
    ['K/D', r.toFixed(2)],
  ]
    .map(([l, n]) => '<div class="stat"><b>' + n + '</b><small>' + l + '</small></div>')
    .join('');
  $('hurt').style.opacity = 0;
}
