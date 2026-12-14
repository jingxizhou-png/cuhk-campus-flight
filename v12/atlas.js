import {addCentral12} from './central12.js';
import {addHarbor12} from './harbor12.js';
import {addRainbow12} from './rainbow12.js';
import {addMei12} from './mei12.js';
import {addSports12} from './sports12.js';
import {addBay10} from './bay10.js';
import {addMed11} from './med11.js';
import {addEngineering11} from './engineering11.js';
import {addRelief11} from './relief11.js';
import {addScience10} from './science10.js';
import {addTower10} from './tower10.js';
import {addMall10} from './mall10.js';
import {addRoads10} from './roads10.js';
import { addNorth8 } from './north8.js';
import { addEast8 } from './east8.js';
import { addWest8 } from './west8.js';
import { addSouth8 } from './south8.js';
import { addLibraryFront } from './libfront.js';
import { addFacades } from './facade.js';
import { addCWChu } from './cwchu.js';
import { addTrees } from './trees.js';
import { addTowers } from './towers.js';
import { addLakeside } from './lakeside.js';
import { addQuadrangle } from './quadrangle.js';
import { createTour } from './flight.js';
import * as T from 'three';
import { places } from './places.js';
import { loadEarth } from './earth.js';

const style = `
#atlas{--bg:#0b1c20eb;--soft:#bed2d2;--hot:#ffca65;position:fixed;inset:0;z-index:999;color:#fff;isolation:isolate;font-family:"Helvetica Neue","PingFang SC",sans-serif;background:#2d4145;touch-action:none}
#survey{position:absolute;inset:0;width:100%;height:100%;outline:none;touch-action:none;cursor:grab}
#survey:active{cursor:grabbing}
#atlas:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(#09161c57,transparent 17%,transparent 73%,#0816209c);z-index:0}
#atlas button{padding:0;display:inline-flex;align-items:center;justify-content:center;letter-spacing:.03em;font-weight:500;font-size:13px;text-transform:none;white-space:nowrap;color:inherit;border-radius:8px;min-height:36px}
#atlas .slab{position:absolute;z-index:3;border:1px solid #eaf4ee40;background:var(--bg);border-radius:13px;box-shadow:0 5px 20px #08182428;backdrop-filter:blur(14px)}
#atlas button:hover,#atlas button:focus-visible{background:#ebfffd23}
#atlas svg{width:19px;height:19px;stroke-width:1.7;stroke-linejoin:round;stroke-linecap:round}
#atlas .brandbox{left:23px;top:23px;padding:13px 16px;display:flex;align-items:center;gap:13px;cursor:pointer}
#atlas .brandbox svg{width:32px;height:32px;color:var(--hot);stroke-width:1.35}
#atlas .brandbox b{display:block;font-size:17px;letter-spacing:.15em;line-height:1.4}
#atlas .brandbox small{font:10px var(--mono);letter-spacing:.12em;color:var(--soft);display:block;margin-top:3px}
#atlas #modes{top:23px;right:23px;display:flex;align-items:center;gap:4px;padding:6px}
#atlas #modes button{padding:0 15px;gap:8px;height:38px;font-weight:600}
#atlas #modes #soar{background:var(--hot);color:#162428}
#atlas #modes #soar:hover{background:#ffe2a3}
#atlas #modes #soar[aria-pressed=true]{background:#f7f6e8;color:#0c282c}
#atlas #modes #walkNow{background:#ffffff1c;color:#fff}
#atlas #modes #walkNow:hover{background:#ffffff38}
#atlas #findBox{top:104px;left:23px;width:252px}
#placeFind{display:flex;align-items:center;gap:10px;padding:0 13px;height:44px;color:var(--soft)}
#placeFind input{background:none;border:0;color:white;min-width:0;width:100%;outline:0;padding:6px 0;user-select:text;font-size:14px;letter-spacing:.03em;cursor:text}
#placeFind input::placeholder{color:#d7e1de}
#placeFind kbd{border:1px solid #d4dad942;color:#ccdadd;min-width:21px;height:21px;font-size:12px;padding:2px;text-align:center;background:#fff1;border-radius:5px}
#atlas #hits{overflow:auto;max-height:min(52vh,440px);overscroll-behavior:contain;touch-action:pan-y;scrollbar-width:thin;padding:0 5px 6px}
#atlas #hits button{display:block;text-align:left;width:100%;padding:8px 10px;font-size:14px}
#atlas #hits button small{display:block;color:var(--soft);font-size:11px;letter-spacing:.015em;margin-top:3px;text-overflow:ellipsis;overflow:hidden;width:100%}
#atlas #hits button.active{background:#ffffff17;color:var(--hot)}
#atlas #mTools{display:flex;right:24px;top:50%;transform:translateY(-50%);padding:5px;flex-direction:column;gap:3px}
#atlas #mTools button{width:40px;height:39px;font-size:15px;font-weight:600}
#atlas #mTools button.on{color:var(--hot);background:#ffffff14}
#atlas #mTools hr{width:27px;border:none;border-bottom:1px solid #fff3;margin:1px auto}
#atlas #mTools svg{width:21px;height:21px}
#atlas #north svg{width:32px;height:32px;stroke:none}
#atlas #north text{font:bold 8px var(--mono)}
#atlas #launchers{bottom:52px;left:50%;transform:translateX(-50%);max-width:calc(100% - 50px);padding:6px;display:flex;gap:1px;overflow-x:auto;scrollbar-width:none;touch-action:pan-x}
#atlas #launchers button{padding:0 clamp(12px,1.32vw,24px);height:38px;gap:6px;letter-spacing:.04em;font-weight:600}
#atlas #launchers button.active{background:#f7f6e8;color:#0c282c}
#atlas #launchers button svg{width:17px}
#atlas #note{pointer-events:none;position:absolute;bottom:119px;left:50%;transform:translateX(-50%);text-shadow:0 1px 3px #000,0 0 12px #000;font-size:12px;letter-spacing:.09em;font-weight:600;white-space:nowrap;z-index:1}
#atlas #foot{position:absolute;bottom:0;left:0;right:0;min-height:30px;gap:10px;padding:5px 22px;display:flex;align-items:center;justify-content:space-between;background:#071b21cb;z-index:3;font-size:11px;color:#e6edec}
#atlas #foot a{color:inherit;text-underline-offset:3px;text-decoration-color:#fff6}
#mapScale{display:flex;align-items:center;gap:9px;font:11px var(--mono);white-space:nowrap}
#scaleLeg{display:inline-block;height:6px;border:1px solid;border-top:none;margin:-2px 0 0}
#readout{font:11px var(--mono);letter-spacing:.05em}
#atlas .tag{position:absolute;left:0;top:0;z-index:2;height:26px;min-height:26px;padding:0 10px;border:1px solid #f3f4e864;border-radius:6px;color:#fff;background:#112129db;box-shadow:0 2px 5px #14201f40;font-size:13px;font-weight:600;white-space:nowrap;will-change:transform}
#atlas .tag:before{content:'';position:absolute;left:50%;top:100%;height:calc(13px + var(--rise,0px));width:1px;background:#fff}
#atlas .tag:after{content:'';position:absolute;left:calc(50% - 3px);top:calc(100% + 11px + var(--rise,0px));height:6px;width:6px;background:white;border-radius:50%;box-shadow:0 1px 2px #0007,0 0 0 2px #16242f99}
#atlas .tag:hover,#atlas .tag.selected{background:var(--hot);color:#11242a;border-color:#ffe9b0}
#atlas .tag.selected:after{background:var(--hot);box-shadow:0 0 0 2px #152c30,0 0 0 6px #ffcb6766}
#atlas .tag.major{font-size:14px;background:#fcfbedf5;color:#0f2228;font-weight:650;letter-spacing:.06em}
#atlas .tag.major:hover,#atlas .tag.major.selected{background:var(--hot)}
#atlas #waitMap{position:absolute;inset:0;display:grid;place-content:center;text-align:center;background:#10232b;z-index:6;font-size:15px;letter-spacing:.14em;transition:opacity .32s;pointer-events:none}
#atlas #waitMap.fault{pointer-events:auto;z-index:12;padding:20px}
#atlas #waitMap.fault div{display:none}
#atlas #waitMap.fault span{max-width:34em;line-height:1.8;letter-spacing:.04em;font-size:14px;overflow-wrap:anywhere}
#atlas #waitMap a{pointer-events:auto;color:var(--hot);padding:15px 8px;margin:12px auto 0;font-size:14px}
#atlas #waitMap button{margin:20px auto 0;padding:0 20px;background:var(--hot);color:#10232b;font-weight:600}
#waitMap span{display:block;margin-top:13px;font:11px var(--mono);letter-spacing:.16em;color:#ced7da}
#waitMap div{height:3px;width:210px;background:#fff2;margin-top:19px}
#waitMap i{display:block;height:100%;width:0;background:#ffcb6a;transition:width .15s}
#atlas #mapInfo{bottom:120px;left:50%;transform:translateX(-50%);width:min(445px,90vw);padding:19px 22px;color:#f6f6f3;line-height:1.8;font-size:13px;max-height:60vh;overflow:auto;touch-action:pan-y}
#atlas #mapInfo b{font-size:16px;color:var(--hot)}
#atlas #mapInfo p{margin:8px 0}
#atlas #mapInfo button{border:1px solid #fff4;padding:0 15px;margin-top:5px}
#atlas #mapInfo a{color:#ffcf75}
#atlas #mapInfo #closeInfo{float:right;width:30px;min-height:30px;padding:0;border:0;font-size:20px;margin:0}
#atlas #markMe{position:absolute;top:0;left:0;z-index:2;pointer-events:none;border:2px solid #fff;background:#1689e0;width:14px;height:14px;border-radius:100%;box-shadow:0 0 0 10px #298cff51,0 1px 4px #000a}
#atlas #stream{position:absolute;top:0;left:0;height:2px;background:#ffcb6a;z-index:5;pointer-events:none;transition:width .13s}
@media(max-width:880px){#readout{display:none}#atlas #foot{padding:6px 12px;font-size:10px}#atlas .brandbox{left:12px;top:12px;padding:9px;gap:8px}#atlas .brandbox svg{width:26px}#atlas .brandbox b{font-size:14px}#atlas .brandbox small{font-size:9px}#atlas #modes{top:12px;right:12px}#atlas #modes button{padding:0 9px;gap:5px;font-size:12px}#atlas #findBox{left:12px;top:79px;width:206px}#atlas #mTools{right:12px}#atlas #launchers{max-width:calc(100% - 24px);bottom:44px}#atlas #note{bottom:103px}}
@media(max-width:640px),(max-height:530px){
#atlas #modes{padding:3px;gap:1px}#atlas #modes button{height:33px;min-height:33px;padding:0 8px}#atlas #modes button svg,#atlas #note,#mapScale,#atlas .brandbox small{display:none}#atlas #findBox{top:64px;width:170px}#atlas .brandbox{padding:8px 10px}#atlas .brandbox b{font-size:13px;letter-spacing:.06em}#atlas .brandbox svg{height:20px;width:19px}
#placeFind{height:38px;padding:0 9px;gap:5px}#placeFind input{font-size:12px}#placeFind kbd{display:none}
#atlas #mTools{top:52%;padding:3px;gap:1px}#atlas #mTools button{width:33px;height:31px;min-height:31px}
#atlas #mTools hr{display:none}#atlas #launchers{padding:4px;bottom:39px}#atlas #launchers button{height:32px;min-height:32px;padding:0 11px;font-size:12px}
#atlas #foot{font-size:9px;min-height:24px}#atlas .tag,#atlas .tag.major{font-size:11px;height:22px;min-height:22px;padding:0 6px}#atlas #mapInfo{bottom:85px}
}
@media(max-width:605px){#atlas #modes #enterMatch{display:none}#atlas #modes:has(#resumeMap:not([hidden])) #soar{display:none}#atlas #modes{gap:4px}}
@media(max-width:375px){#atlas .brandbox svg{display:none}#atlas #modes button{font-size:11px;padding:0 6px}}
@media(max-height:530px){#atlas #mTools{top:56%;flex-wrap:wrap;height:145px;width:76px}#atlas #hits{max-height:42vh}#atlas #launchers{bottom:30px}#atlas #mapInfo{bottom:70px}}
`;
const icon = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
const glyphs = {
  map: 'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15',
  search: 'M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0Zm-2 6 6 6',
  walk: 'M15 4a1.7 1.7 0 1 0-3.4 0A1.7 1.7 0 1 0 15 4ZM6 22l4-6 3-9 3 5 4 1M5 13l2-4 6-2m-3 7 5 3 1 5',
  play: 'm3 7 5-2h8l5 2 2 10-2 2-5-4H8l-5 4-2-2zM5 10h5M7.5 7.5v5m9-1h.1m2-2h.1',
  pin: 'M3 3h12l6 6-12 12-6-6zM10 8a2 2 0 1 0-4 0 2 2 0 0 0 4 0Z',
  home: 'M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m4-3 5-4 5 4-5 4z',
  info: 'M22 12a10 10 0 1 0-20 0 10 10 0 1 0 20 0ZM12 7.2v.5M11 11h1v6h1',
  back: 'M9 4 2 11l7 7M2 11h13q6 0 6 9',
};
const btn = (id, text, title = '') =>
  '<button type="button" id="' +
  id +
  '" aria-label="' +
  title +
  '" title="' +
  title +
  '">' +
  text +
  '</button>';
const $ = (id) => document.getElementById(id);
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
const V = T.Vector3,
  pi = Math.PI;
const shortcuts = [-1, 0, 1, 2, 3, 4, 5, 7, -2];
const grade = (i) => [3, 4, 6, 8, 9, 10, 11, 12, 13].includes(i);
const indexWalk = {
  0: 0,
  1: 3,
  2: 2,
  3: 4,
  4: 5,
  14: 1,
  15: 4,
  16: 6,
  17: 5,
  19: 4,
  20: 6,
  21: 4,
  22: 6,
  23: 6,
  25: 0,
  26: 0,
  28: 0,
  31: 2,
};
const traditional =
  '萬圖書館學聯亞圓湖站東門臺陽樓華號禮體訓賽運動豐藝鍾儀孫興聲錢穆鄭棟鍊護養醫龍圖鐘橋關體總湯鄧闊陳張慶傳達餘實際崇義麗懷雲粵語飯網';
const simple =
  '万图书馆学联亚圆湖站东门台阳楼华号礼体训赛运动丰艺钟仪孙兴声钱穆郑栋炼护养医龙图钟桥关体总汤邓阔陈张庆传达余实际崇义丽怀云粤语饭网';
function clean(t) {
  return [...t.toLowerCase()]
    .map((c) => simple[traditional.indexOf(c)] || c)
    .join('')
    .replace(/[\s.’'·-]/g, '');
}
export function setupAtlas(onExit, initial = null, initialTour = false, sound, boot = null) {
  const el = document.createElement('section');
  el.id = 'atlas';
  el.setAttribute('aria-label', '中大校园实景地图');
  el.innerHTML = `<style>${style}</style><canvas id="survey" tabindex="0" aria-label="实景三维地图"></canvas>
 <header class="brandbox slab" title="回到校园全景">${icon(glyphs.map)}<div><b>香港中文大学</b><small>CUHK / 3D CAMPUS</small></div></header>
 <section id="findBox" class="slab"><label id="placeFind">${icon(glyphs.search)}<input id="findPlace" autocomplete="off" placeholder="搜索书院或地标" aria-label="搜索书院或地标"><kbd>/</kbd></label><div id="hits" hidden></div></section>
 <nav id="modes" class="slab"><button id="soar" title="低空浏览航拍实景 · G" aria-pressed="false">${icon('M2 12 22 3l-7 18-4-8-9-1Zm9 1L22 3')}低空浏览</button><button id="resumeMap" hidden>${icon(glyphs.back)}返回</button><button id="enterMatch">${icon(glyphs.play)}游戏菜单</button><button id="walkNow">${icon(glyphs.walk)}<span>地面漫游</span></button></nav>
 <div id="pins"></div><span hidden id="markMe"></span>
 <aside id="mTools" class="slab">
 ${btn('north', '<svg viewBox="0 0 32 32"><text x="16" y="7" text-anchor="middle" fill="white">N</text><path d="M16 9 23 28 16 23 9 28Z" fill="#ffc665"/><path d="M16 9 16 23 9 28Z" fill="#fff"/></svg>', '朝北')}
 ${btn('plus', icon('M4 12h16M12 4v16'), '放大')}${btn('minus', icon('M4 12h16'), '缩小')}<hr>
 ${btn('plan', '2D', '切换俯视和倾斜视角')}${btn('turn', icon('M4 9a9 9 0 1 1 0 7M4 4v5h5'), '旋转 45°')}
 ${btn('tags', icon(glyphs.pin), '地名标注')}${btn('info', icon(glyphs.info), '操作与数据来源')}</aside>
 <div id="note">拖动平移　 ·　 双指缩放　 ·　 按住 Shift 拖动旋转　 ·　 双击靠近</div>
 <nav id="launchers" class="slab" aria-label="常用地点"></nav>
 <section id="mapInfo" class="slab" hidden><button id="closeInfo" aria-label="关闭">×</button>
 <b>校园实景地图</b><p>拖动平移，双指滑动或捏合缩放。按住 Shift 或鼠标右键拖动可旋转和调整俯角。双击地图可聚焦，按 0 回到全景。用方向键或 WASD 平移。按 M 往返地图与当前场景。从游戏菜单选择「环校飞行」，可自动巡游校园。底部的「全校俯视」可同时查看九所书院。按 G 进入低空浏览，拖动转向，双指前进或横移，按住 Shift 加速，X 急停。</p>
 <p>地图采用香港特区政府地政总署的<a href="https://data.gov.hk/en-data/dataset/hk-landsd-openmap-3d-visualisation-map-tile-based-models" target="_blank" rel="noopener">倾斜航拍模型</a>，地名来自<a href="https://www.cuhk.edu.hk/english/campus/cuhk-campus-map.html" target="_blank" rel="noopener">中大校园地图</a>。本版图幅修订于 2023 至 2024 年。拍摄时间可能更早，树下、立面和数据边缘可能模糊或缺失。地图仅供浏览。</p>
 <p>地面漫游和对战使用独立的程序化场景，蓝点表示估算位置。可从百万大道、图书馆、科学馆、联合书院或新亚书院开始漫游。对战范围为图书馆前广场和大道西段。</p><button id="mobileMenu">进入游戏菜单</button></section>
 <footer id="foot"><span id="mapScale"><i id="scaleLeg"></i><span id="scaletext"></span></span><span id="readout"></span><span>© 香港特别行政区政府地政总署 · <a href="https://portal.csdi.gov.hk/" target="_blank" rel="noopener">CSDI</a>　地标 © <a href="https://www.cuhk.edu.hk/english/campus/cuhk-campus-map.html" target="_blank" rel="noopener">CUHK</a></span></footer>
 <div id="stream" hidden></div>
 <div id="waitMap">香港中文大学 · 三维实景<span id="loadMsg" role="status">LOADING CAMPUS</span><div><i id="loadBar"></i></div>
 <button id="retryMap" hidden>以流畅模式重新加载</button>
 ${!globalThis.campusAssets && location.protocol !== 'file:' ? '<a href="../v11/fly.html">返回轻量驾驶</a>' : ''}</div>`;
  let hdStream;
  if (boot) {
    const canvas = boot.canvas;
    canvas.id = 'survey';
    canvas.tabIndex = 0;
    canvas.setAttribute('aria-label','实景三维地图');
    el.querySelector('#survey').replaceWith(canvas);
    hdStream = document.createElement('button');
    hdStream.id = 'hdStream';
    hdStream.hidden = true;
    hdStream.onclick = () => earth?.retry();
    el.append(hdStream);
  }
  document.body.appendChild(el);
  const setMapFocus = (on) => {
    for (const child of document.body.children)
      if (child !== el && child.tagName !== 'SCRIPT') child.inert = on;
  };
  setMapFocus(true);
  const canvas = $('survey'),
    scene = new T.Scene(),
    renderer = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    });
  scene.background = new T.Color('#172e36');
  addLakeside(scene);
  addQuadrangle(scene);
  addCWChu(scene);
  addSouth8(scene);
  addWest8(scene);
  addEast8(scene);
  addRoads10(scene);
  addNorth8(scene);
  addMed11(scene);
  addEngineering11(scene);
  addRelief11(scene);
  addBay10(scene);
  addScience10(scene);
  addTower10(scene);
  addMall10(scene);
  addTowers(scene);
  addLibraryFront(scene);
  addFacades(scene);
  addTrees(scene);
  addCentral12(scene);
  addHarbor12(scene);
  addRainbow12(scene);
  addMei12(scene);
  addSports12(scene);


  let fromFlight = false,
    ultra = boot ? $('start4k').checked : !matchMedia('(pointer: coarse)').matches;
  const camera = new T.PerspectiveCamera(40, 1, 0.25, 3800),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0.2, 3900);
  const origin = new V(),
    temp = new V();
  let failure;
  function fail(message) {
    failure = message;
    const panel = $('waitMap');
    panel.hidden = false;
    panel.classList.add('fault');
    $('loadMsg').textContent = message;
    earth?.suspend();
    $('retryMap').hidden = false;
    if (visible) $('retryMap').focus();
  }
  $('retryMap').onclick = () => {
    location.hash = 'smooth';
    location.reload();
  };
  canvas.addEventListener('webglcontextlost', () => {
    fail('图形资源不足或显卡连接中断。关闭其他占用显存的页面后重试。');
  });
  let dirty = true,
    visible = false,
    earth,
    selected = -1,
    northUp = false,
    labels = true,
    first = true,
    active = null;
  let here = null,
    waiting = 0,
    lastTime = 0,
    lastTileTime = 0,
    refresh = true;
  const pxPerHeight = 2 * Math.tan((camera.fov * pi) / 360);
  const goal = { x: 177, z: -67, y: 115, d: 520, a: 0.19, b: 0.856 },
    pose = { ...goal };
  const q = $('findPlace'),
    list = $('hits');
  const small = () => innerWidth < 650 || innerHeight < 530;
  if (matchMedia('(pointer: coarse)').matches)
    $('note').textContent = '拖动平移　 ·　 双指捏合缩放　 ·　 双指转动旋转地图';
  const hint = $('note').textContent;
  function localReversed() {
    try {
      return !!JSON.parse(localStorage.getItem('cuhk-input-v3') || '{}').reverse;
    } catch {
      return false;
    }
  }
  let flying = false,
    flyUntil = 0,
    flyX = 0,
    flyZ = 0;
  function flight(on, restore = true) {
    if (on === flying) return;
    flying = on;
    flyUntil = 0;
    buttons.clear();
    $('soar').setAttribute('aria-pressed', String(on));
    $('soar').lastChild.textContent = on ? '退出低空' : '低空浏览';
    $('note').textContent = on
      ? '拖动转向　 ·　 双指或 WASD 移动　 ·　 Shift 加速　 ·　 X 急停　 ·　 G 返回'
      : hint;
    if (on) {
      plan(false);
      if (selected < 0 && goal.d > 380) Object.assign(goal, { x: 95, z: 1, a: 1.53 });
      goal.d = clamp(goal.d * 0.52, 83, 137);
      goal.b = 0.48;
      goal.y = earth?.height(goal.x, goal.z) ?? goal.y;
    } else if (restore) {
      goal.b = 0.884;
      goal.d = Math.max(235, goal.d * 1.7);
    }
    mark();
  }
  const entries = places.map(([name, en, x, z], i) => {
    const tag = document.createElement('button');
    tag.className = 'tag' + (grade(i) ? ' major' : '');
    tag.innerText = name;
    tag.hidden = true;
    tag.title = name + ' / ' + en;
    tag.onclick = () => choose(i);
    $('pins').appendChild(tag);
    return {
      name,
      en,
      i,
      p: new V(x, 110, z),
      tag,
      query: clean(
        name +
          en +
          ([
            '百万大道',
            '大学图书馆UL',
            '科学馆SC',
            '联合书院UC',
            '新亚书院NA',
            '未圆湖',
            '崇基学院CC',
            '大学站港铁MTR',
            '逸夫书院Shaw',
            '晨兴MC',
            '善衡SHHO',
            '和声LWS',
            '敬文CWC',
            '伍宜孙WYS',
            '仲门烽火台Beacon',
            'UCL',
            'NAL',
          ][i] || ''),
      ),
    };
  });
  function action(kind) {
    if (!visible) return;
    closeList();
    flight(false, false);
    buttons.clear();
    points.clear();
    visible = false;
    earth?.suspend();
    setMapFocus(false);
    el.hidden = true;
    pendingPosition = null;
    const dest = kind === 'menu' ? 0 : (indexWalk[selected] ?? 0);
    onExit(kind, dest);
  }
  const buttons = new Set(),
    points = new Map();
  const tour = createTour({
    atlas: el,
    scene,
    canvas,
    leave: () => action('return'),
    mark,
    sound,
    quality: (on) => {
      if (ultra !== on) {
        ultra = on;
        size();
      }
    },
    showMap: (i, p) => {
      fromFlight = true;
      $('resumeMap').hidden = false;
      $('resumeMap').lastChild.textContent = '返回飞行';
      $('walkNow').hidden = true;
      $('enterMatch').hidden = false;
      plan(false);
      choose(i, true);
      if (p) {
        here = new V(p.x, earth.height(p.x, p.z) + 2, p.z);
        Object.assign(goal, { x: p.x, z: p.z, y: here.y, d: 410 });
        Object.assign(pose, goal);
      }
      waiting = 0;
      first = true;
      $('loadMsg').textContent = '正在切换地图';
      $('waitMap').hidden = false;
    },
  });
  let pendingPosition = null;
  function resetAngle(angle) {
    goal.a += Math.atan2(Math.sin(angle - goal.a), Math.cos(angle - goal.a));
  }
  function choose(i, instant = false) {
    flight(false, false);
    selected = i;
    closeList();
    $('mapInfo').hidden = true;
    if (i === -2) plan(true);
    if (i === -1) plan(false);
    const pin = entries[i]?.p;
    const ratio = clamp((1.36 * innerHeight) / innerWidth, 1, 2.9);
    if (i === -2) {
      const w = innerWidth,
        h = innerHeight;
      const mpp = Math.max(1300 / Math.max(300, h - 212), 1120 / Math.max(215, w - 118));
      Object.assign(goal, { x: 206, z: 29 + 30 * mpp, y: 105, d: (mpp * h) / pxPerHeight, b: 1.16 });
      resetAngle(0);
    } else if (!pin) {
      Object.assign(goal, { x: 180, z: -70, y: 116, d: 553 * ratio, b: 0.884 });
      resetAngle(0.19);
    } else {
      let d = grade(i)
        ? 244
        : i === 0
          ? 298
          : i === 14
            ? 77
            : i === 1
              ? 126
              : i === 2
                ? 129
                : i === 5
                  ? 278
                  : [7, 40].includes(i)
                    ? 300
                    : i > 23
                      ? 156
                      : 134;
      const bearing =
        { 0: 1.32, 1: 1.15, 2: -1.34, 12: 2.995, 3: -0.55, 4: 0.22, 14: 1.34, 15: -0.97, 17: -1, 16: 0.53 }[
          i
        ] ?? -0.29;
      resetAngle(bearing);
      Object.assign(goal, {
        x: pin.x,
        z: pin.z,
        y: i === 12 ? 33 : pin.y - 1,
        d: ratio * (i === 12 ? 115 : d),
        b: i === 12 ? 0.482 : grade(i) ? 0.888 : i === 0 ? 0.804 : i === 1 ? 0.62 : 0.76,
      });
      if (i === 1) Object.assign(goal, { x: 18, z: 1, y: 106 });
      if (i === 3) Object.assign(goal, { x: -20, z: -170, y: 149 });
      if (i === 4) Object.assign(goal, { x: 422, z: -197, y: 148, d: 278 * ratio });
      if (i === 12) Object.assign(goal, { z: -589, d: 166 * ratio, b: 1.12 });
      if (i === 14) Object.assign(goal, { x: 39, z: 1, y: 102, d: 82 * ratio });
    }
    if (instant) Object.assign(pose, goal);
    for (const { tag, i: n } of entries) tag.classList.toggle('selected', n === i);
    for (const b of $('launchers').children) b.classList.toggle('active', +b.dataset.i === i);
    $('walkNow').querySelector('span').textContent =
      indexWalk[i] === undefined && i >= 0 ? '漫游起点' : '地面漫游';
    mark();
  }
  for (const i of shortcuts) {
    const b = document.createElement('button');
    b.dataset.i = i;
    b.onclick = () => choose(i);
    b.innerHTML =
      i === -1 ? icon(glyphs.home) + '全景' : i === 7 ? '大学站' : i === -2 ? '全校俯视' : entries[i].name;
    $('launchers').appendChild(b);
  }
  function mark() {
    dirty = true;
    refresh = true;
  }
  function size() {
    // Draw to the actual target resolution. CSS scales the result to the window.
    // Preserve the vertical field of view on 16:10 displays.
    const w = Math.max(1, innerWidth),
      h = Math.max(1, innerHeight);
    const edge = Math.min(
      renderer.capabilities.maxTextureSize,
      renderer.getContext().getParameter(renderer.getContext().MAX_RENDERBUFFER_SIZE),
      6144,
    );
    const long = Math.max(w, h),
      short = Math.min(w, h);
    const scale = ultra
      ? Math.min(Math.max(3840 / long, 2160 / short), Math.sqrt(10485760 / (w * h)), edge / long)
      : Math.min(Math.max(1.1, devicePixelRatio), 2, Math.sqrt(3100000 / (w * h)), edge / long);
    const px = Math.round(w * scale),
      py = Math.round(h * scale);
    if (canvas.width !== px || canvas.height !== py) renderer.setDrawingBufferSize(px, py, 1);
    const dims = px + ' × ' + py;
    for (const id of ['tcQuality', 'cvQuality']) {
      const button = $(id);
      if (!button) continue;
      button.title = dims + ' · 切换画质 U';
      button.textContent = ultra ? '4K' : '流畅';
      button.setAttribute('aria-pressed', String(ultra));
      button.setAttribute('aria-label', button.title);
    }
    canvas.dataset.resolution = dims;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    mark();
  }
  function zoom(factor) {
    goal.d = clamp(
      goal.d * factor,
      flying ? 55 : 31,
      flying ? 310 : Math.max(2230, (1510 * innerHeight) / innerWidth),
    );
    mark();
  }
  function plan(set) {
    if (set) flight(false, false);
    northUp = set;
    $('plan').textContent = set ? '3D' : '2D';
    $('plan').classList.toggle('on', set);
    mark();
  }
  function pan(x, y) {
    const k = (goal.d * pxPerHeight) / innerHeight,
      a = northUp ? 0 : goal.a;
    const v = y / (northUp ? 1 : Math.max(0.46, Math.sin(goal.b)));
    goal.x = clamp(goal.x - (x * Math.cos(a) + v * Math.sin(a)) * k, -685, 1080);
    goal.z = clamp(goal.z - (-x * Math.sin(a) + v * Math.cos(a)) * k, -939, 781);
    if (earth) goal.y = earth.height(goal.x, goal.z);
    mark();
  }
  function moveByMetres(x, z) {
    const a = goal.a;
    goal.x = clamp(goal.x + x * Math.cos(a) - z * Math.sin(a), -670, 1090);
    goal.z = clamp(goal.z - x * Math.sin(a) - z * Math.cos(a), -895, 750);
    const y = earth.height(goal.x, goal.z);
    goal.y += (y - goal.y) * Math.min(0.26, 0.15 * Math.hypot(x, z));
    mark();
  }
  function rotate(x, y) {
    if (northUp) {
      plan(false);
      goal.a = 0;
    }
    goal.a -= x * 0.006;
    goal.b = clamp(goal.b + y * 0.005, 0.29, 1.55);
    mark();
  }
  function closeList() {
    list.hidden = true;
    q.value = '';
    q.blur();
  }
  el.addEventListener('pointerdown', (e) => {
    if (!$('findBox').contains(e.target)) closeList();
  });
  let cursor = 0;
  function matches() {
    cursor = 0;
    list.hidden = false;
    list.replaceChildren();
    for (const item of entries.filter((e) => e.query.includes(clean(q.value)))) {
      const b = document.createElement('button');
      b.className = list.childElementCount ? '' : 'active';
      b.innerHTML = item.name + '<small>' + item.en + '</small>';
      b.onclick = () => choose(item.i);
      list.appendChild(b);
    }
    if (!list.childElementCount) list.textContent = '没有匹配的地点';
  }
  q.onfocus = q.oninput = () => {
    buttons.clear();
    flyUntil = 0;
    matches();
  };
  el.querySelector('.brandbox').onclick = () => choose(-1);
  $('info').onclick = () => {
    $('mapInfo').hidden = !$('mapInfo').hidden;
  };
  $('closeInfo').onclick = () => ($('mapInfo').hidden = true);
  $('plus').onclick = () => zoom(0.7);
  $('minus').onclick = () => zoom(1 / 0.7);
  $('plan').onclick = () => plan(!northUp);
  $('north').onclick = () => {
    resetAngle(0);
    mark();
  };
  $('turn').onclick = () => {
    if (northUp) plan(false);
    goal.a += pi / 4;
    mark();
  };
  $('tags').classList.add('on');
  $('tags').onclick = () => {
    labels = !labels;
    $('tags').classList.toggle('on', labels);
    dirty = true;
  };
  function resumeFlight() {
    fromFlight = false;
    here = null;
    closeList();
    $('mapInfo').hidden = true;
    flight(false, false);
    buttons.clear();
    points.clear();
    $('stream').hidden = true;
    first = true;
    waiting = 0;
    $('waitMap').hidden = false;
    $('loadMsg').textContent = '正在返回飞行';
    tour.open(true);
    mark();
  }
  $('resumeMap').onclick = () => (fromFlight ? resumeFlight() : action('resume'));
  $('mobileMenu').onclick = $('enterMatch').onclick = () => action('menu');
  $('soar').onclick = () => {
    closeList();
    flight(!flying);
  };
  $('walkNow').onclick = () =>
    action(indexWalk[selected] === undefined && selected >= 0 ? 'choose' : 'walk');
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.addEventListener('pointerdown', (e) => {
    if (tour.active) {
      tour.pointer(e, 'down');
      return;
    }
    closeList();
    $('mapInfo').hidden = true;
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, [e.clientX, e.clientY]);
  });
  canvas.onpointerup = canvas.onpointercancel = (e) =>
    tour.active ? tour.pointer(e, 'up') : points.delete(e.pointerId);
  canvas.onlostpointercapture = canvas.onpointerup;
  canvas.onpointermove = (e) => {
    if (tour.active) {
      tour.pointer(e, 'move');
      return;
    }
    const u = points.get(e.pointerId);
    if (!u) return;
    const x = e.clientX,
      y = e.clientY,
      dx = x - u[0],
      dy = y - u[1];
    if (points.size === 2) {
      const v = [...points.values()].find((p) => p !== u);
      const a = Math.atan2(u[1] - v[1], u[0] - v[0]),
        b = Math.atan2(y - v[1], x - v[0]);
      const k = Math.hypot(u[0] - v[0], u[1] - v[1]) / Math.max(6, Math.hypot(x - v[0], y - v[1]));
      zoom(clamp(k, 0.62, 1.45));
      if (!northUp) goal.a += Math.atan2(Math.sin(b - a), Math.cos(b - a));
      pan(dx * 0.5, dy * 0.5);
    } else if (flying || e.shiftKey || e.buttons === 2 || e.buttons === 4) rotate(dx, dy);
    else pan(dx, dy);
    points.set(e.pointerId, [x, y]);
  };
  canvas.ondblclick = (e) => {
    if (!earth || tour.active) return;
    const p = earth.pick(active, e.clientX, e.clientY);
    if (p) {
      goal.x = p.x;
      goal.y = p.y;
      goal.z = p.z;
      zoom(0.51);
    }
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (tour.active) {
        tour.scroll(e);
        return;
      }
      if (flying && !e.ctrlKey) {
        let x = -e.deltaX,
          z = e.deltaY;
        if (!x && !z) return;
        if (Math.abs(x) < 0.32 * Math.abs(z)) x = 0;
        if (Math.abs(z) < 0.32 * Math.abs(x)) z = 0;
        if (buttons.has('KeyX')) return;
        if (localReversed()) {
          x = -x;
          z = -z;
        }
        const len = Math.hypot(x, z);
        flyX = x / len;
        flyZ = z / len;
        flyUntil = performance.now() + 300;
      } else if (e.shiftKey) rotate(e.deltaX || e.deltaY, 0);
      else
        zoom(Math.exp(clamp(e.deltaY * (e.ctrlKey ? 0.009 : e.deltaMode ? 0.043 : 0.0026), -0.55, 0.55)));
    },
    { passive: false },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (!visible || e.ctrlKey || e.metaKey || e.altKey) return;
      if (failure) {
        if (e.code === 'Escape') action('return');
        return;
      }
      e.stopImmediatePropagation();
      if (tour.active) {
        tour.key(e);
        return;
      }
      if (e.target === q) {
        if (e.key === 'Escape') {
          closeList();
          return;
        }
        if (e.key === 'Enter') {
          list.children[cursor]?.click();
          return;
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          cursor = clamp(cursor + (e.key === 'ArrowDown' ? 1 : -1), 0, list.childElementCount - 1);
          Array.from(list.children).forEach((b, i) => b.classList.toggle('active', i === cursor));
          list.children[cursor]?.scrollIntoView({ block: 'nearest' });
        }
        return;
      }
      if (e.key === '/') {
        e.preventDefault();
        q.focus();
        return;
      }
      if (e.code === 'Escape' && !$('mapInfo').hidden) {
        $('mapInfo').hidden = true;
        return;
      }
      if (e.code === 'KeyG' || (e.code === 'Escape' && flying)) {
        if (!e.repeat) flight(!flying);
        return;
      }
      if (flying && e.code === 'KeyX') {
        flyUntil = 0;
        buttons.clear();
        buttons.add('KeyX');
        Object.assign(goal, pose);
        mark();
        return;
      }
      if (e.code === 'KeyM' || e.code === 'Escape') {
        e.preventDefault();
        if (!e.repeat) fromFlight ? resumeFlight() : action($('resumeMap').hidden ? 'menu' : 'resume');
        return;
      }
      if (e.key === '0') choose(-1);
      if (e.key === '+' || e.key === '=') zoom(0.82);
      if (e.key === '-') zoom(1.22);
      if (e.code.startsWith('Arrow')) e.preventDefault();
      buttons.add(e.code);
    },
    true,
  );
  window.addEventListener('keyup', (e) => buttons.delete(e.code), true);
  window.addEventListener('blur', () => {
    buttons.clear();
    flyUntil = 0;
  });
  window.addEventListener('resize', size);
  const occupied = [];
  function project(p) {
    temp.copy(p).project(active);
    temp.x = (0.5 + temp.x / 2) * innerWidth;
    temp.y = (0.5 - temp.y / 2) * innerHeight;
    return temp;
  }
  function annotate() {
    const W = innerWidth,
      H = innerHeight;
    occupied.length = 0;
    const smallView = small();
    for (let j = -1; j < entries.length; j++) {
      if (j === selected || (j === -1 && selected < 0)) continue;
      const { i, p, tag, name } = entries[j < 0 ? selected : j];
      if (
        !labels ||
        (j !== -1 &&
          ((i >= 14 && pose.d > (smallView ? 275 : i === 14 ? 630 : 418)) ||
            (i > 7 && !grade(i) && pose.d > 1120)))
      ) {
        tag.hidden = true;
        continue;
      }
      const { x, y, z } = project(p),
        hw = name.length * (smallView ? 5.8 : 7.6) + 11;
      const fits = (py) =>
        !occupied.some((a) => Math.abs(a.x - x) < a.w + hw + 7 && Math.abs(a.y - py) < 43);
      const rise =
        !fits(y) && northUp && pose.d > 1100 && i < 14 ? [44, 63, 88].find((r) => fits(y - r)) || 0 : 0;
      const labelY = y - rise;
      if (
        z > 1 ||
        z < -1 ||
        x < hw + 10 ||
        x > W - hw - 12 ||
        labelY < 61 ||
        y > H - (smallView ? 76 : 126) ||
        (x < (smallView ? 199 : 280) + hw && labelY < (smallView ? 135 : 190)) ||
        (x > W - (smallView ? 175 : 378) - hw && labelY < (smallView ? 90 : 112)) ||
        (x > W - (smallView ? 47 : 82) - hw && labelY > H * 0.5 - 134 && labelY < H * 0.5 + 171) ||
        !fits(labelY)
      ) {
        tag.hidden = true;
        continue;
      }
      occupied.push({ x, y: labelY, w: hw });
      tag.hidden = false;
      tag.style.setProperty('--rise', rise + 'px');
      tag.style.transform =
        'translate(' + Math.round(x) + 'px,' + Math.round(labelY - 14) + 'px) translate(-50%,-100%)';
    }
    $('markMe').hidden = !here;
    if (here) {
      const { x, y, z } = project(here);
      $('markMe').hidden = Math.abs(z) > 1;
      $('markMe').style.transform = 'translate(' + (x - 7) + 'px,' + (y - 7) + 'px)';
    }
    $('north').firstElementChild.style.transform = 'rotate(' + (northUp ? 0 : pose.a) + 'rad)';
    const pm = (pose.d * pxPerHeight) / innerHeight;
    const len = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].filter((t) => t < pm * 118).at(-1) || 1;
    $('scaleLeg').style.width = len / pm + 'px';
    $('scaletext').textContent = len + ' m';
    $('readout').textContent =
      (22.419498675716074 - pose.z / 110740).toFixed(5) +
      '° N     ' +
      (114.20491129159927 + pose.x / 102950).toFixed(5) +
      '° E';
  }
  function frame(now) {
    if (!visible || failure) return;
    requestAnimationFrame(frame);
    try {
      drawFrame(now);
      if (boot && earth && !first && !failure) {
        const {refining,visible,failed} = earth.stats();
        const failedIdle = failed && !refining;
        hdStream.hidden = !refining && !failed;
        hdStream.classList.toggle('fault',!!failedIdle);
        hdStream.disabled = !failedIdle;
        hdStream.style.width = failedIdle ? 'auto' : 100 * visible / Math.max(1,visible+refining) + '%';
        const message = failedIdle ? '部分高清图块未载入 · 点此重试' : '';
        if (hdStream.textContent !== message) hdStream.textContent = message;
      }
    } catch (error) {
      console.error(error);
      fail('三维场景未能绘制。请确认浏览器支持 WebGL 2 并已启用图形加速。');
    }
  }
  function drawFrame(now) {
    const dt = clamp((now - lastTime) / 1000, 0.001, 0.07);
    lastTime = now;
    if (!earth) return;
    if (tour.active) {
      if (tour.idle && !dirty && !first) return;
      dirty = false;
      const wait = tour.frame(now, earth, renderer, first);
      if (wait) {
        const { active, pending } = earth.stats(),
          n = active + pending;
        waiting = Math.max(n, waiting);
        const base = boot ? 80 : 30;
        const loaded = Math.floor(base + (100 - base) * (1 - n / Math.max(1, waiting)));
        $('loadBar').style.width = loaded + '%';
        $('loadMsg').textContent = '正在加载校园实景　' + loaded + '%';
      } else if (first) {
        first = false;
        $('waitMap').hidden = true;
        boot?.launched();
      }
      return;
    }
    const down = (k, b) => +(buttons.has('Key' + k) || buttons.has('Arrow' + b));
    const x = down('A', 'Left') - down('D', 'Right'),
      y = down('W', 'Up') - down('S', 'Down');
    if (flying) {
      if (!buttons.has('KeyX') && (x || y || now < flyUntil)) {
        const speed = (buttons.has('ShiftLeft') || buttons.has('ShiftRight') ? 54 : 21) * dt;
        const length = Math.max(1, Math.hypot(x, y));
        if (x || y) {
          flyUntil = 0;
          moveByMetres((-x * speed) / length, (y * speed) / length);
        } else moveByMetres(flyX * speed, flyZ * speed);
      }
    } else if (x || y) pan(x * dt * 390, y * dt * 390);
    let moving = false;
    for (const key in pose) {
      const delta = goal[key] - pose[key];
      if (Math.abs(delta) < (key === 'a' || key === 'b' ? 0.00009 : 0.009)) {
        pose[key] = goal[key];
        continue;
      }
      pose[key] += delta * (1 - Math.exp(-dt * 10));
      moving = true;
    }
    if (!dirty && !moving && !refresh && !first) return;
    dirty = false;
    origin.set(pose.x, pose.y, pose.z);
    if (northUp) {
      active = flat;
      const v = (pose.d * pxPerHeight) / 2;
      flat.left = -(flat.right = v * camera.aspect);
      flat.bottom = -(flat.top = v);
      flat.updateProjectionMatrix();
      flat.up.set(0, 0, -1);
      flat.position.copy(origin);
      flat.position.y += 1380;
    } else {
      active = camera;
      const horizontal = pose.d * Math.cos(pose.b);
      camera.position.set(
        pose.x + horizontal * Math.sin(pose.a),
        pose.y + pose.d * Math.sin(pose.b),
        pose.z + horizontal * Math.cos(pose.a),
      );
      if (pose.d < 310)
        camera.position.y = Math.max(
          camera.position.y,
          earth.height(camera.position.x, camera.position.z) + 5,
        );
    }
    active.lookAt(origin);
    active.updateMatrixWorld();
    if ((moving && now - lastTileTime > 80) || (!moving && refresh)) {
      earth.high(ultra,canvas.height);
      earth.focus(active, origin, pose.d);
      refresh = moving;
      lastTileTime = now;
    }
    if (moving) refresh = true;
    if (first) {
      const r = earth.stats(),
        n = r.active + r.pending;
      waiting = Math.max(n, waiting);
      $('loadBar').style.width = 30 + 70 * (1 - n / Math.max(waiting, 1)) + '%';
      $('loadMsg').textContent =
        '正在加载航拍模型　' + Math.floor(30 + 70 * (1 - n / Math.max(waiting, 1))) + '%';
      if (n > 0) return;
      first = false;
      $('waitMap').hidden = true;
    }
    renderer.render(scene, active);
    annotate();
    const count = earth.stats();
    $('stream').hidden = count.pending + count.active === 0;
    $('stream').style.width = (100 * count.visible) / Math.max(1, count.visible + count.pending) + '%';
  }
  function place(position) {
    pendingPosition = position;
    here = null;
    if (position && earth) {
      const { x, z } = position;
      // Approximate placement across the compressed eastern plateau.
      const plateau = clamp((x - 100) / 70, 0, 1);
      const px = z + 39 + plateau * (z < 15 ? 16 : clamp((z - 340) * 2.4, 0, 100)),
        pz = -x;
      here = new V(px, earth.height(px, pz) + 1, pz);
      choose(x > 90 ? (z < 80 ? 3 : 4) : z < -15 ? 1 : z > 213 ? 2 : 0, true);
      Object.assign(goal, { x: px, z: pz, y: here.y, d: 250 });
      Object.assign(pose, goal);
    }
    mark();
  }
  function open(position, flight = false) {
    if (visible) return;
    visible = true;
    el.hidden = false;
    setMapFocus(true);
    fromFlight = false;
    $('resumeMap').lastChild.textContent = '返回';
    $('resumeMap').hidden = !position;
    $('enterMatch').hidden = !!position;
    $('walkNow').hidden = !!position || !!boot;
    $('mobileMenu').hidden = !!position;
    $('stream').hidden = true;
    first = true;
    waiting = 0;
    lastTileTime = 0;
    $('waitMap').hidden = false;
    if (failure) return fail(failure);
    $('loadBar').style.width = earth ? '30%' : '0%';
    $('loadMsg').textContent = flight ? '正在准备环校飞行' : '正在加载航拍实景';
    place(position);
    if (flight) {
      closeList();
      $('mapInfo').hidden = true;
      tour.open(false, flight === 'detail');
    }
    mark();
    requestAnimationFrame(frame);
  }
  size();
  choose(-1, true);
  open(initial, initialTour);
  loadEarth(
    scene,
    (t, label) => {
      if (failure) return;
      $('loadBar').style.width = (boot ? 80 : 30) * t + '%';
      if (label) $('loadMsg').textContent = label;
    },
    () => {
      dirty = true;
    },
  )
    .then((e) => {
      earth = e;
      for (const a of entries) a.p.y = earth.height(a.p.x, a.p.z) + 1.6;
      if (pendingPosition) place(pendingPosition);
      mark();
    })
    .catch((e) => {
      console.error(e);
      if (failure) return;
      if (typeof DecompressionStream === 'undefined' || typeof createImageBitmap === 'undefined') {
        fail('浏览器缺少解压地图或解码图片的功能。请用新版桌面 Chrome 打开。');
      } else if (globalThis.campusAssets) {
        fail('离线数据无法载入。请检查下载是否完整，解压整个文件夹后重试。' + e.message);
      } else {
        fail('地图加载中断，请检查网络或本地服务器后重试。' + e.message);
      }
    });
  return {
    open,
    get active() {
      return visible;
    },
    choose,
  };
}
