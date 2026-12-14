import { setupAtlas } from './atlas.js';
import { start } from './game.js';
let atlas, ground;
const loading = document.getElementById('loading');
function openMap(position, flight, sound) {
  try {
    if (!atlas) atlas = setupAtlas((action, dest) => ground(action, dest), position, flight, sound);
    else atlas.open(position, flight);
  } catch (e) {
    console.error(e);
    document.getElementById('atlas')?.remove();
    for (const el of document.body.children) el.inert = false;
    atlas = null;
    ground('return', 0);
    loading.hidden = false;
    loading.textContent = '无法载入实景地图，请确认浏览器支持 WebGL 2。';
    setTimeout(() => (loading.hidden = true), 2400);
  }
}
try {
  ground = start(openMap);
} catch (e) {
  console.error(e);
  loading.hidden = false;
  loading.textContent = '无法建立游戏场景，请使用支持 WebGL 2 的新版 Chrome。';
}
