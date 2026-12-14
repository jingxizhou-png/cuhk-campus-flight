// A separate entry into the original flight scene. There is no ground-game
// renderer, geometry or shadow map competing for memory in this document.
const $=id=>document.getElementById(id);
const quality=$('start4k'), status=$('status'), recovery=$('recovery');
const pending='cuhk-v12-hd-start';
let atlas, sound, busy=false;
let interrupted=false;
try {
  const age=Date.now()-Number(sessionStorage.getItem(pending));
  interrupted=age>=0 && age<180000;
} catch {}
quality.checked=location.hash!=='#smooth' && !interrupted;
if(interrupted)status.textContent='上次启动中断，已选择原版流畅画质。进入场景后可再打开 4K。';
function label(){
  $('qualityHint').textContent=quality.checked?'高分辨率 · 适合近看建筑':'流畅 · 保留原版三维模型';
}
quality.onchange=label;
label();
function lock(value){
  busy=quality.disabled=$('deploy').disabled=$('inspectStart').disabled=value;
}
function launched(){
  try{sessionStorage.removeItem(pending)}catch{}
  lock(false);
  label();
  status.textContent='原版三维场景已就绪。';
}
function menu(){
  $('lobby').hidden=false;
  label();
  lock(false);
}
function fail(message) {
  document.getElementById('atlas')?.remove();
  $('lobby').inert=false;
  menu();
  status.textContent=message;
  recovery.hidden=false;
}
async function launch(mode) {
  if(busy)return;
  recovery.hidden=true;
  if(atlas) {
    $('lobby').hidden=true;
    atlas.open(null,mode);
    return;
  }
  if(!window.DecompressionStream || !HTMLScriptElement.supports?.('importmap')){
    fail('当前浏览器缺少地图解压或模块加载功能，请更新系统后用 Safari 直接打开。');
    return;
  }
  const canvas=document.createElement('canvas');
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance'})
    ||canvas.getContext('webgl2');
  if(!gl){
    fail('浏览器无法启用 WebGL 2。请在 Safari 新标签页直接打开，关闭其他 3D 页面后重试。');
    return;
  }
  lock(true);
  status.textContent='正在载入原版飞行程序和校园植被…';
  const timer=setTimeout(()=>{
    status.textContent='下载时间较长。你可以继续等待，或检查网络后重试。';
    recovery.hidden=false;
  },20000);
  try {
    const [{setupAtlas},{AudioBus}]=await Promise.all([import('./atlas.js'),import('./audio.js')]);
    clearTimeout(timer);
    recovery.hidden=true;
    sound=new AudioBus();
    $('sound').onclick=()=>sound.toggle();
    status.textContent='正在创建校园、飞机和光影…';
    if(quality.checked)try{sessionStorage.setItem(pending,String(Date.now()))}catch{}
    await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    atlas=setupAtlas(menu,null,mode,sound,{canvas,launched});
    $('lobby').hidden=true;
  } catch(e) {
    clearTimeout(timer);
    console.error(e);
    fail('原版启动失败。'+e.message);
  }
}
$('deploy').onclick=()=>launch(true);
$('inspectStart').onclick=()=>launch('detail');
recovery.firstElementChild.onclick=e=>{
  e.preventDefault();
  if(location.hash!=='#smooth')location.hash='smooth';
  location.reload();
};
