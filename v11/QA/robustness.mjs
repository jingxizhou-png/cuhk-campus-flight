import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {makePilot} from '../pilot.js';
import {practice,roadAt} from '../strip10.js';
let results=[];
for(const fps of [15,30,60,120]){
 for(let j=0;j<3;j++){
  const sim=makePilot((x,z)=>roadAt(x,z)?.y??0),p=sim.p;
  const steps=(n,input)=>{for(let k=0;k<Math.ceil(n*fps);k++)sim.advance(1/fps,input)};
  const starter=practice(j),[x,y,z,a]=starter.pose;
  const r=roadAt(x,z).r;
  for(const dir of [1,-1])for(const dx of [-2.95,0,2.95])for(const speed of [5,12,26,35]){
    const along=dir===1?22:r.length-22;
    const xx=r.x+r.u*along-r.v*dx,zz=r.z+r.v*along+r.u*dx;
    const pose=[xx,roadAt(xx,zz).y+10.6,zz,a+(dir<0?Math.PI:0)+dir*Math.sign(dx)*.205];
    sim.reset(pose,speed);
    steps(.16,{climb:-1});steps(.7,{});assert(!p.wheels,'tap');
    sim.reset(pose,speed);
    let touched=0;while(!p.wheels&&touched<fps*6){sim.advance(1/fps,{climb:-1});touched++}
    assert(p.wheels,'no contact '+[fps,j,dir,dx,speed,p.x,p.z].join('/'));
    const err=Math.abs(p.road.offset),impact=p.impact;
    assert(err<1.3);assert(!p.guard);
    steps(3.6,{power:-1});assert(p.wheels&&p.speed===0);
    steps(.55,{climb:1});assert(p.wheels,'pitch only');
    let spin=0;while(p.wheels&&spin<fps*4){sim.advance(1/fps,{climb:1,power:1});spin++}
    assert(!p.wheels&&p.speed>=11.60,'no liftoff');
    results.push([j+1,fps,dir,dx,speed,touched/fps,err,impact,spin/fps,3.6*p.speed]);
  }
 }
}
writeFileSync('robustness.csv',['strip,fps,direction,offset_m,start_speed_m_s,contact_s,contact_deviation_m,impact_m_s,takeoff_from_standstill_s,rotation_kmh',...results.map(row=>row.map(x=>Math.round(x*1000)/1000).join(','))].join('\n'));
console.log('cases',results.length,'speed km/h',Math.min(...results.map(r=>r[9])),Math.max(...results.map(r=>r[9])),'time',Math.max(...results.map(r=>r[8])),'deviation',Math.max(...results.map(r=>r[6])));
