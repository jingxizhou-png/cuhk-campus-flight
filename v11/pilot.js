import {roadAt} from './strip10.js';
// Local metres, east / up / south. A course of zero faces north.
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const damp = (x, to, hz, dt) => x + (to - x) * -Math.expm1(-dt * hz);
const mix = (a, b, t) => a + (b - a) * t;

// An upper envelope of survey faces. It includes buildings and canopies.
// Rasterise once on load, then each look-ahead probe costs four grid reads.
export function surface(group) {
  const w = 2000,
    h = 1832,
    field = new Float32Array(w * h);
  for (const mesh of group.children) {
    const g = mesh.geometry,
      p = g.attributes.position.array,
      ix = g.index.array;
    for (let k = 0; k < ix.length; k += 3) {
      const i = ix[k] * 3,
        j = ix[k + 1] * 3,
        l = ix[k + 2] * 3;
      const a = (p[i] + 770),
        b = (p[i + 2] + 980);
      const c = (p[j] + 770),
        d = (p[j + 2] + 980);
      const e = (p[l] + 770),
        f = (p[l + 2] + 980);
      
      const x0 = Math.floor(Math.min(a, c, e)),
        x1 = Math.ceil(Math.max(a, c, e));
      const z0 = Math.floor(Math.min(b, d, f)),
        z1 = Math.ceil(Math.max(b, d, f));
      {
        if(x1<0||x0>=w||z1<0||z0>=h)continue;
        const u = c - a,
          v = d - b,
          m = e - a,
          n = f - b,
          det = u * n - m * v;
        if (Math.abs(det) < 0.001) continue;
        for (let z = Math.max(0,z0); z <= Math.min(h-1,z1); z++)
          for (let x = Math.max(0,x0); x <= Math.min(w-1,x1); x++) {
            const t = ((x - a) * n - (z - b) * m) / det,
              r = ((z - b) * u - (x - a) * v) / det;
            if (t < -.003 || r < -.003 || t+r>1.003) continue;
            const k = z * w + x,
              hy = p[i + 1] * (1 - t - r) + p[j + 1] * t + p[l + 1] * r;
            if (field[k] < hy) field[k] = hy;
          }
      }
    }
  }
  // The flight surface follows the actual deck instead of the survey
  // vehicles removed by roads10. No dilation from neighbouring rooftops.
  return (x, z) => {
    const deck=roadAt(x,z);
    if(deck)return deck.y;
    x = clamp((x + 770), 1, w - 2);
    z = clamp((z + 980), 1, h - 2);
    const k = (z | 0) * w + (x | 0),
      f = field;
    x %= 1;
    z %= 1;
    return mix(mix(f[k], f[k + 1], x), mix(f[k + w], f[k + w + 1], x), z);
  };
}

export const startPose = [258, 174, 6, -Math.PI * 0.5 - 0.014];
// Assisted campus aircraft. Solve suspension, roll and rotation in small
// time steps. Throttle and pitch are independent during the takeoff roll.
const gearHeight=1.17,stroke=.12,rotate=11.6;
export function makePilot(terrain){
 const p={};
 function reset([x,y,z,yaw]=startPose,speed=15){
   const h=terrain(x,z),road=roadAt(x,z);
   const altitude=clamp(Math.max(h+1.85,y),1.85,420);
   Object.assign(p,{x,y:altitude,z,yaw,speed,throttle:speed,rise:0,pitch:0,turn:0,bank:0,
    rate:0,viewYaw:yaw,edge:false,guard:false,steer:0,precision:false,climb:0,
    above:altitude-h,gear:road&&altitude-h<18?1:0,compression:0,shock:0,
    wheels:false,phase:'air',holdDown:0,rotation:0,road,run:0,depart:0,
    lengthLeft:0,aligned:false,braking:false,impact:0,thrustTime:0});
 }
 reset();
 const clearance=(x,z,yaw,bank,pitch)=>{
   const sx=Math.sin(yaw),cz=Math.cos(yaw);
   let h=terrain(x,z)+1.37;
   // Nine stations across the span, plus the engine and tail.
   for(let i=-4;i<=4;i++){
     let v=1.41*i;
     h=Math.max(h,terrain(x+cz*v,z+sx*v)+.63+v*Math.sin(bank));
   }
   h=Math.max(h,terrain(x+sx*2.66,z-cz*2.66)+1.06-2.66*Math.sin(pitch),
            terrain(x-sx*2.71,z+cz*2.71)+.73+2.71*Math.sin(pitch));
   return h
 };
 function tick(dt,{turn=0,climb=0,power=0,boost=false}){
  const thrust=power>.15||boost;
  p.depart=Math.max(0,p.depart-dt);p.guard=false;p.braking=false;
  p.throttle=clamp(p.throttle+power*(p.precision&&!p.wheels?5:18)*dt,0,46);
  p.holdDown=climb<-.16?p.holdDown+dt:0;
  p.climb=climb;
  // Direction-independent approach assist. Corrections only affect yaw
  // and drag. The pilot owns descent, power, brakes and rotation.
  const deck=p.road;
  const dot=deck?Math.sin(p.yaw)*deck.r.u-Math.cos(p.yaw)*deck.r.v:0;
  const assist=deck && Math.abs(dot)>.74 &&
    (p.wheels || p.above<21 && climb<-.16 && !p.depart);
  if(assist&&!p.wheels&&!thrust&&p.speed>17){
    p.throttle=Math.min(p.throttle,Math.max(17,p.speed-4.1));
  }
  const target=boost?48:p.throttle;
  let order=turn;
  if(p.wheels){
    p.edge=false;
    const drag=.44+.0026*p.speed*p.speed;
    p.braking=power<-.08||climb<-.55;
    let force=p.braking?(power<-.08?-8.4:-4.6):thrust?7.55:0;
    p.speed=clamp(p.speed+(force-drag)*dt,0,32);
    if(!thrust)p.throttle=p.speed;
    p.thrustTime=thrust?p.thrustTime+dt:0;
    p.rotation=thrust&&climb>.22&&p.speed>rotate-4.6?p.rotation+dt:0;
  }else{
    p.speed=damp(p.speed,target,p.speed>target?(target===0?5.3:4.4):3.05,dt);
    if(p.speed<.04&&!target)p.speed=0;
    const room=Math.min(p.x+544,970-p.x,p.z+876,826-p.z);
    const safe=18+p.speed*1.07/(1.36-.59*p.speed/48);
    const off=wrap(Math.atan2(210-p.x,p.z-22)-p.yaw);
    if(assist)p.edge=false;
    if(!assist&&!p.edge&&room<safe&&Math.abs(off)>1.26&&p.speed>1.2){
      p.edge=true;p.steer=Math.abs(order)>.33&&Math.abs(off)>2.3?Math.sign(order):Math.sign(off);
    }
    if(p.edge&&(Math.abs(off)<.48||room>safe+32||p.speed<.8))p.edge=false;
    if(p.edge)order=p.steer;
  }
  const cruise=p.speed/48,steer=p.wheels?Math.min(.94,p.speed*.26,5.45/Math.max(p.speed,1)):
     (1.36-.59*cruise)*(p.precision&&!boost?.61:1);
  if(assist && !p.edge && steer>.02){
    const dir=Math.sign(dot);
    const yaw=Math.atan2(dir*deck.r.u,-dir*deck.r.v)
      -Math.atan2(dir*deck.offset,Math.max(8,p.speed*.83));
    const rudder=clamp(wrap(yaw-p.yaw)*3.85/steer,-.94,.94);
    order=clamp(order*(p.wheels?.7:.56)+rudder*(1-.84*Math.abs(order)),-1,1);
  }
  p.turn=damp(p.turn,order,!order?14.5:p.turn*order<0?13:9.3,dt);
  p.rate=p.turn*steer;
  p.yaw+=p.rate*dt;
  const close=clamp((p.above-1.33)/4.4,0,1);
  p.bank=damp(p.bank,p.wheels?0:(assist?.35:1)*Math.atan2(p.speed*p.rate,14.8)*.79*close,8.5,dt);
  p.viewYaw+=wrap(p.yaw-p.viewYaw)*-Math.expm1(-dt*11.4);
  const ux=Math.sin(p.yaw),uz=-Math.cos(p.yaw);
  let x=clamp(p.x+p.speed*dt*ux,-561,988),z=clamp(p.z+p.speed*dt*uz,-895,839);
  let road=roadAt(x,z);
  const heading=road?ux*road.r.u+uz*road.r.v:0;
  const usable=road&&Math.abs(road.offset)<road.r.width*.5-1.69;
  p.aligned=usable&&Math.abs(heading)>.89&&Math.abs(road.offset)<=road.r.width*.5-3.99;
  p.lengthLeft=road?(heading>=0?road.r.length-road.s:road.s):0;
  if(p.wheels){
    // Edge braking arrests the roll; a road boundary can never launch the aircraft.
    if(!usable||p.lengthLeft<2.9||Math.abs(road.offset)>road.r.width*.5-3.87){
     p.guard=true;p.braking=true;p.speed=0;p.throttle=0;p.rotation=0;
     x=p.x;z=p.z;road=roadAt(x,z);
    }
    const lift=(p.speed/rotate)**2*clamp(.18+.82*Math.max(0,climb),0,1);
    const load=clamp(.52*(1.-.73*lift),.055,.64);
    p.shock+=((load-p.compression)*144-p.shock*15)*dt;
    p.compression=clamp(p.compression+p.shock*dt,.035,1);
    const nose=Math.min(1,p.rotation/.38);
    p.pitch=damp(p.pitch,.155*nose,7,dt);
    const y=road.y+gearHeight-stroke*p.compression+.43*Math.sin(p.pitch);
    p.rise=(y-p.y)/dt;p.y=y;p.x=x;p.z=z;
    p.above=p.y-road.y;p.road=road;
    p.run+=p.speed*dt;p.gear=1;
    p.phase=p.braking?'brake':p.speed<.1?'park':p.rotation>.08?'rotate':'roll';
    if(p.rotation>=.23&&p.thrustTime>=.28&&p.speed>=rotate&&lift>.82&&p.aligned){
      p.wheels=false;p.rise=1.8;p.depart=1.45;p.phase='lift';
      p.compression=0;p.precision=false;p.throttle=Math.max(13,p.speed);
    }
    return;
  }
  const runway=road&&p.aligned&&p.y-road.y<21;
  const ground=road?road.y:terrain(x,z);
  let agl=p.y-ground;
  // Reduce vertical authority over the last metres of the approach.
  // The pilot must keep commanding descent through the flare.
  const landing=runway&&p.depart<=0&&p.speed<=30&&p.speed>=3.33&&Math.abs(p.bank)<.195;
  p.gear=clamp(p.gear+(road&&agl<20&&p.depart===0&&p.rise<1.6||p.depart>.78?1:-1)*1.7*dt,0,1);
  let desired=climb*(p.precision&&!boost?5.4:13.5+cruise*8);
  if(desired<0){
    const sink=runway?Math.min(7.9,1.24+Math.max(agl-1.25,0)*.55):Math.min(22,1.35+Math.max(0,agl-1.8)*1.08);
    desired=Math.max(desired,-sink);
  }
  if(p.depart>0&&climb>0)desired=Math.min(desired,3.+(1.45-p.depart)*6.2);
  p.rise=damp(p.rise,Math.min(desired,(420-p.y)*2.8),!climb?13:8.6,dt);
  const canSettle=landing&&p.holdDown>.27&&p.gear>.989&&p.rise<0;
  let minY=(runway||p.depart>0&&road)?
    ground+(canSettle||p.depart>0?gearHeight:1.67):
    clearance(x,z,p.yaw,p.bank,p.pitch);
  // Stop horizontal travel at an abrupt obstacle. Never snap onto a roof
  // or force an uncommanded climb because of a building beside the road.
  if(minY>p.y+.074&&!runway){
    const old=clearance(p.x,p.z,p.yaw,p.bank,p.pitch);
    if(minY>old+.006||minY>p.y+.47&&minY>=old-.001){
      p.guard=true;p.speed=0;p.throttle=0;
      x=p.x;z=p.z;road=roadAt(x,z);
      minY=Math.min(p.y,old);
    }else minY=Math.min(p.y,minY);
  }
  const next=p.y+p.rise*dt;
  p.x=x;p.z=z;p.y=clamp(next,minY,420);
  p.road=road;p.above=p.y-(road?road.y:terrain(x,z));
  p.phase=p.depart>0||p.rise>0.6&&runway?'lift':runway?'final':'air';
  const flare=runway?clamp((4.6-p.above)/3.5,0,1):0;
  const attitude=clamp(Math.atan2(p.rise,Math.max(19,p.speed))*.76,-.42,.42);
  p.pitch=damp(p.pitch,mix(attitude,climb<0?.05:0,flare),7.6,dt);
  if(next<=minY&&canSettle){
    p.wheels=true;p.phase='roll';p.compression=.04;p.impact=-p.rise;
    p.shock=clamp(-p.rise*2.5,0,6.5);p.rise=0;p.precision=false;
    p.rotation=0;p.thrustTime=0;p.run=0;p.throttle=p.speed;p.bank=0;
    p.pitch=Math.max(.012,p.pitch);
  }else if(next<minY){
    p.rise=Math.max(0,p.rise);
    if(!runway)p.guard=true;
  }
 }
 function advance(dt,input){
   const count=Math.ceil(dt*100);
   for(let i=0;i<count;i++)tick(dt/count,input);
 }
 return {p,reset,advance};
}
