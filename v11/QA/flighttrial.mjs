import {makePilot} from '../pilot.js';import {practice} from '../strip10.js';import assert from 'node:assert/strict';
const sim=makePilot(()=>0),p=sim.p,run=(t,cmd)=>{for(let i=0;i<Math.round(t*100);i++)sim.advance(.01,cmd);};
for(let j=0;j<3;j++){
 const {pose,speed}=practice(j);
 sim.reset(pose,speed);
 run(.14,{climb:-1});run(1.4,{});assert(!p.wheels);assert(p.above>4);
 sim.reset(pose,speed);
 let v='';
 for(let i=0;i<360;i++){
  sim.advance(1/30,i<120?{climb:-1}:i<170?{}:i<230?{power:1}:{climb:1,power:1});
  if(p.phase!==v){console.log(j,i,p.phase,p.speed.toFixed(1),p.above.toFixed(2),p.lengthLeft.toFixed(1),p.impact);v=p.phase;}
  if(i===120)assert(p.wheels);if(i===228)assert(p.wheels);if(i===267)assert(!p.wheels);
 }
 sim.reset(pose,speed);run(4,{climb:-1});run(3.5,{power:-1});assert.equal(p.speed,0);assert(p.wheels);run(1.1,{climb:1});assert(p.wheels);
 run(2.7,{power:1});assert(p.wheels);run(.15,{power:1,climb:1});assert(p.wheels);
 run(.74,{power:1,climb:1});assert(!p.wheels);
 sim.reset(pose,36);run(2.9,{climb:-1,power:1});assert(!p.wheels);assert(p.above>1.25);
 for(const sign of [-1,1])for(const v of [4,12,26,35]){
   let [x,y,z,a]=pose;
   sim.reset([x+3*sign*Math.cos(a),y,z+3*sign*Math.sin(a),a+sign*.22],v);
   run(3.8,{climb:-1});assert(p.wheels, 'off-centre approach '+j+' '+v);
   assert(Math.abs(p.road.offset)<1.3);
   run(4,{power:-1});assert(p.wheels);
   run(1.4,{power:1,climb:1});assert(p.wheels);
   run(.46,{power:1,climb:1});assert(!p.wheels);
 }
}
