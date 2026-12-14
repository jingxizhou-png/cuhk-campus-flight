import { makePilot, clamp } from './pilot.js';
import { practice } from './strip10.js';
import { places } from './places.js';
import { terrainData, createView, sources } from './quick-render.js';

const $ = id => document.getElementById(id);
const canvas=$('world'),start=$('start'),route=$('route'),camera=$('camera');
const fields=['speed','alt','bearing','phase'].map($);
const touch=navigator.maxTouchPoints>0;
const controls=touch?'拖动画面转向或升降，按住 ＋ / − 调速。':'方向键转向和升降，W / S 调速，C 切换视角。';
const locations=[
  ['校园上空',[-80,234,280,.85]],
  ['百万大道',[290,200,8,-1.60]],
  ['未圆湖',[360,112,571,.51]],
  ['大学图书馆',[-181,224,166,.86]],
  ['敬文书院',[154,133,-802,Math.PI]],
  ['崇基学院',[350,143,740,.42]],
  ['新亚书院',[263,230,-115,1.1]],
  ['联合书院',[-166,235,-280,2.37]],
  ['逸夫书院',[-514,213,-281,.96]],
  ['晨兴书院',[709,183,165,-.84]],
  ['善衡书院',[552,170,307,-.22]],
  ['和声书院',[27,236,-469,-2.65]],
  ['伍宜孙书院',[-326,228,-485,2.74]],
  ['大学站',[592,125,765,-.43]],
];
const pins=places.slice(0,14).map(([name,,x,z])=>({name,x,z}));
const phases={air:'巡航',final:'进场',brake:'制动',park:'停稳',lift:'离地',roll:'滑跑',rotate:'抬轮'};
const views=['跟随','机头','俯瞰'];
const keys=new Set(),thrust=new Map();
let sim,map,view,mode=0,running=false,frame=0,stick=null,steer=0,lift=0;
let scale=1,elapsed=0,lastTip='',tipEnd=0,lastHud=-1,average=0,frames=0;

const display=(el,s)=>{if(el.textContent!==String(s))el.textContent=s};
function tip(text,seconds=3){
  if(text===lastTip&&elapsed<tipEnd)return;
  $('tip').textContent=lastTip=text;
  $('tip').hidden=false;
  tipEnd=elapsed+seconds;
}
function fit(draw=true){
  const ratio=clamp(canvas.clientWidth/Math.max(1,canvas.clientHeight),.25,4);
  const height=Math.max(160,Math.round(Math.min(1024/ratio,1040,Math.sqrt(605000/ratio))*scale));
  view.resize(Math.max(120,Math.round(ratio*height)),height);
  if(draw)view.draw(sim.p,mode);
}
function centerStick(){
  stick=null;steer=lift=0;
  $('pad').style.transform='';
}
function clearControls(){
  centerStick();keys.clear();thrust.clear();
  $('faster').classList.remove('held');$('slower').classList.remove('held');
}
function selectStart(){
  const index=Number(route.value);
  if(index<locations.length)sim.reset(locations[index][1],index===0?21:15);
  else{
    const r=practice(index-locations.length);
    sim.reset(r.pose,r.speed);
  }
  clearControls();
  mode=0;camera.querySelector('span').textContent=views[mode];
  view.draw(sim.p,mode);
  if(running)brief();
  else{
    $('title').textContent='飞越中大';
    $('cta').textContent='开始飞行';
    $('status').textContent=index<locations.length?controls:'持续下按或向下拖动降落。按住加速并上滑起飞。';
    $('restart').hidden=true;
  }
  lastHud=-1;
}
function brief(){
  if(sim.p.road&&sim.p.above<21)tip(touch?'下滑并保持至接地，按住 − 刹车':'按住 ↓ 直到接地，S 刹车',5);
  else tip(controls,4);
}
function toggleView(){
  mode=(mode+1)%views.length;
  camera.querySelector('span').textContent=views[mode];
  tip(views[mode]+'视角',1.5);
}
function hud(){
  const p=sim.p;
  display(fields[0],Math.round(p.speed*3.6));
  display(fields[1],Math.max(0,Math.round(p.above-1.17)));
  const degrees=(Math.round(p.yaw*180/Math.PI)%360+360)%360;
  display(fields[2],String(degrees).padStart(3,'0')+'°');
  $('north').style.transform='rotate('+(-degrees)+'deg)';
  display(fields[3],p.edge?'回转':p.guard&&!p.wheels?'悬停':phases[p.phase]);
  let nearest=null;
  for(const pin of pins){
    const pos=view.project(pin.x,pin.z,pin.level);
    if(!pos||pos[0]<.13||pos[0]>.87||pos[1]<.24||pos[1]>.77||
       (pos[1]>.51&&Math.abs(pos[0]-.5)<.22&&mode!==1))continue;
    const score=pos[2]*(1+Math.abs(pos[0]-.5));
    if(!nearest||score<nearest.score)nearest={pin,pos,score};
  }
  const tag=$('pin');
  tag.hidden=!nearest;
  if(nearest){
    const {pos,pin}=nearest;
    tag.style.left=(pos[0]*100)+'%';
    tag.style.top=(pos[1]*100)+'%';
    display(tag.firstElementChild,pin.name+' · '+(Math.round(pos[2]/10)*10)+' m');
  }
  if(p.guard&&!p.wheels)tip(touch?'向上拖动爬升，再按 ＋ 前进':'按 ↑ 爬升，再按 W 前进',1.6);
  else if(p.wheels&&p.speed<.1)tip(touch?'按住 ＋，同时向上拖动起飞':'按住 W 和 ↑ 起飞',1.5);
  $('tip').hidden=elapsed>=tipEnd;
}
let last=0;
function loop(now){
  if(!running)return;
  const dt=clamp((now-last)*.001,0,.12);last=now;elapsed+=dt;
  const down=k=>Number(keys.has(k));
  let power=down('KeyW')-down('KeyS');
  for(const axis of thrust.values())power+=axis;
  sim.advance(dt,{turn:clamp(steer+down('ArrowRight')-down('ArrowLeft'),-1,1),
    climb:clamp(lift+down('ArrowUp')-down('ArrowDown'),-1,1),
    power:clamp(power,-1,1),boost:!!down('ShiftLeft')});
  const begin=performance.now();
  view.draw(sim.p,mode);
  average+=performance.now()-begin;
  // Keep the simulation and CSS text at full precision. Only resize the
  // background pixel buffer, with hysteresis to avoid oscillating on mobile.
  if(++frames===30){
    const next=average/frames>35?Math.max(.52,scale-.12):average/frames<16?Math.min(1,scale+.08):scale;
    if(Math.abs(next-scale)>.01){scale=next;fit()}
    average=frames=0;
  }
  if(elapsed-lastHud>.092){hud();lastHud=elapsed}
  frame=requestAnimationFrame(loop);
}
function play(){
  if(running||!sim)return;
  running=true;
  $('menu').hidden=true;$('hud').hidden=false;
  $('routeSlot').appendChild($('choose'));
  start.blur();
  brief();hud();
  last=performance.now();
  frame=requestAnimationFrame(loop);
}
function pause(){
  if(!running)return;
  running=false;cancelAnimationFrame(frame);clearControls();
  $('controls').insertBefore($('choose'),start);
  $('hud').hidden=$('pin').hidden=true;$('menu').hidden=false;
  $('title').textContent='飞行暂停';$('cta').textContent='继续飞行';
  $('restart').hidden=false;$('status').textContent=controls;
}
function steerByPointer(e){
  if(e.pointerId!==stick?.id)return;
  steer=clamp((e.clientX-stick.x)/stick.radius,-1,1);
  lift=clamp((stick.y-e.clientY)/stick.radius,-1,1);
  const mag=Math.max(1,Math.hypot(steer,lift));
  $('pad').style.transform='translate('+(steer/mag*90)+'%,'+(-lift/mag*90)+'%)';
}
canvas.onpointerdown=e=>{
  if(!running||stick||e.button!==0)return;
  e.preventDefault();
  const box=$('stick').getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;
  const ring=Math.hypot(e.clientX-x,e.clientY-y)<box.width*.6;
  stick={id:e.pointerId,x:ring?x:e.clientX,y:ring?y:e.clientY,radius:ring?box.width*.35:65};
  canvas.setPointerCapture(e.pointerId);
  steerByPointer(e);
};
canvas.onpointermove=steerByPointer;
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===stick?.id)centerStick()};
for(const [name,sign] of [['faster',1],['slower',-1]]){
  const key=$(name);
  key.onpointerdown=e=>{
    e.preventDefault();key.setPointerCapture(e.pointerId);
    thrust.set(e.pointerId,sign);key.classList.add('held');
  };
  key.onpointerup=key.onpointercancel=key.onlostpointercapture=e=>{
    thrust.delete(e.pointerId);key.classList.remove('held');
  };
  key.onclick=e=>{if(!e.detail&&running)sim.p.throttle=clamp(sim.p.throttle+sign*3,0,46)};
}
addEventListener('keydown',e=>{
  if(!sim||e.altKey||e.ctrlKey||e.metaKey||e.target===route)return;
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){
    e.preventDefault();if(!e.repeat)running?pause():play();return;
  }
  if(!running)return;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyS','ShiftLeft'].includes(e.code)){
    keys.add(e.code);e.preventDefault();
  }else if(!e.repeat){
    if(e.code==='KeyC')toggleView();
    if(e.code==='Escape')pause();
    if(e.code==='KeyL'){route.value=locations.length;selectStart()}
  }
});
addEventListener('keyup',e=>keys.delete(e.code));
addEventListener('blur',clearControls);
addEventListener('pagehide',pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
addEventListener('resize',()=>{if(view){fit();if(running)hud()}});
$('pause').onclick=pause;
$('restart').onclick=()=>{selectStart();play()};
camera.onclick=toggleView;
route.onchange=()=>{route.blur();selectStart()};
start.onclick=play;

async function launch(){
  let ready=0,failed=false;
  const images=await Promise.all(sources.map(name=>new Promise((resolve,reject)=>{
    const img=new Image();
    img.onload=()=>{
      if(failed){resolve(img);return}
      $('start').style.setProperty('--progress',(100*++ready/sources.length)+'%');
      $('status').textContent='正在载入地形与影像　'+ready+' / '+sources.length;
      resolve(img);
    };
    img.onerror=()=>{failed=true;reject(Error('未能载入 '+name+'，请检查网络后重试。'))};
    img.src='./'+name;
  })));
  map=terrainData(images);
  for(const pin of pins)pin.level=map.ground(pin.x,pin.z)+2;
  sim=makePilot(map.ground);view=createView(canvas,map);
  route.textContent='';
  const group=document.createElement('optgroup');group.label='环校飞行';
  locations.forEach(([label],i)=>group.append(new Option(label,i)));
  route.append(group);
  const runs=document.createElement('optgroup');runs.label='起降练习';
  ['吐露港公路 · 大学站','吐露港公路 · 运动场','百万大道 · 步行区'].forEach((label,i)=>runs.append(new Option(label,i+locations.length)));
  route.append(runs);route.value='0';
  fit(false);selectStart();
  $('retry').hidden=true;
  route.disabled=start.disabled=false;
}
launch().catch(e=>{
  console.error(e);
  window.flightFailed(e.message.startsWith('未能载入')?e.message:'校园地图未能绘制。请重新载入，或在 Safari 中重新打开。');
}).finally(()=>clearTimeout(window.waitForFlight));
