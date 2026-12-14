import {makePilot,surface} from './pilot.js';
import {practice} from './strip10.js';
// 54 bars / 120 BPM. All movement is in world space, before the lens pass.
window.go=async (poses,low)=>{
 const {m,c,record,finish,grab}=recorder(low);deck.stop();
 const vec=(...p)=>new T.Vector3(...p), jet=createAircraft();s.add(jet.root);
 const {PI,sin,cos,atan2}=Math,lerp=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.max(0,Math.min(1,t)),ease=t=>t*t*(3-2*t);
 function flight(points,framing){
  const path=new T.CatmullRomCurve3(points.map(q=>vec(...q)),false,'catmullrom',.45);
  return u=>{
   const t=.08+.84*u;
   const P=path.getPoint(t),D=path.getTangent(t),yaw=atan2(D.x,-D.z),pitch=Math.asin(D.y);
   const [trail,alt,side,angle,aim,dy,bank,roll,fov]=framing(u);
   const from=P.clone().add(vec(-sin(yaw+angle)*trail+cos(yaw)*side,alt,cos(yaw+angle)*trail+sin(yaw)*side));
   const at=P.clone().addScaledVector(D,aim).add(vec(0,dy,0));
   return {pose:[...from.toArray(),...at.toArray(),fov],roll,plane:{P,yaw,pitch,bank}}
  }
 }
 // A single continuous pass, integrated by the same flight loop as the game.
 // Cut cameras at four-second intervals while keeping the plane in world space.
 const replay=[],pilot=makePilot(surface(e.group)),initial=practice(0);
 pilot.reset(initial.pose,initial.speed);
 // Lead in by seven frames so the first tyre contact lands at 06.700.
 for(let k=0;k<7;k++)pilot.advance(1/30,{climb:-1});
 for(let i=0;i<360;i++){
   const keys=i<120?{climb:-1}:i<170?{}:i<230?{power:1}:i<281?{climb:1,power:1}:i<315?{climb:.76,turn:.44}:{climb:.23,turn:.33};
   pilot.advance(1/30,keys);
   const q=pilot.p;
   if(q.guard)throw Error('Obstructed approach '+i);
   replay.push({...q,keys});
 }
 const touchdown=replay.findIndex(q=>q.wheels),rotate=replay.findIndex((q,i)=>i>touchdown&&!q.wheels);
 console.log('physics',touchdown,rotate,replay[touchdown]?.impact,replay[rotate]?.speed);
 if(touchdown<80||touchdown>97||rotate<235||rotate>248)throw Error('Invalid takeoff');
 function roadCam(j){
   return u=>{
    let q=replay[(j-1)*120+Math.round(u*119)];
    const {yaw,pitch,bank,speed}=q,P=vec(q.x,q.y,q.z),f=vec(sin(yaw),0,-cos(yaw)),right=vec(cos(yaw),0,sin(yaw));
    let trail,height,side,look,targetY,FOV,roll;
    if(j===1){
      trail=24.-9*u;height=5.5-2.9*u;side=6.55-8.9*u;look=3.4;targetY=.16;FOV=39.5;roll=-.05+.062*u;
    }else if(j===2){
      trail=-7+14*u;height=.59+.67*u;side=13.2+1.75*u;look=.35;targetY=-.12;FOV=26.;roll=.032-.044*u;
    }else{
      trail=16+4*u;height=1.45+4.1*u;side=6.9-17*u;look=3.6-2*u;targetY=1.4*u;FOV=39;roll=-.023+.147*u;
    }
    const from=P.clone().addScaledVector(f,-trail).addScaledVector(right,side).add(vec(0,height,0));
    const at=P.clone().addScaledVector(f,look).add(vec(0,targetY,0));
    return {pose:[...from.toArray(),...at.toArray(),FOV],plane:{P,yaw,pitch,bank,q},roll}
   }
 }
 // Every manoeuvre runs through the same actuator, throttle and bank model
 // as keyboard/trackpad flight. Keep the dive and recovery in a single take.
 function run(name,pose,speed,duration,control){
   pilot.reset(pose,speed);
   const path=[];
   for(let i=0;i<duration*30;i++){
     const keys=control(i/30);pilot.advance(1/30,keys);
     const q=pilot.p;
     if(q.guard||q.edge)throw Error(name+' obstruction at '+i+' '+JSON.stringify([q.x,q.y,q.z,q.above]));
     path.push({...q,keys});
   }
   const low=Math.min(...path.map(q=>q.above));
   console.log(name,Math.round(low*10)/10,Math.round(Math.min(...path.map(q=>q.bank))*180/PI),Math.round(Math.max(...path.map(q=>q.bank))*180/PI));
   return path;
 }
 // Track a rotating side angle, but keep some bank relative to the horizon.
 function chase(path,frameFn){
   return u=>{
     const q=path[Math.round(u*(path.length-1))],{yaw,pitch,bank}=q;
     const P=vec(q.x,q.y,q.z),D=vec(sin(yaw),0,-cos(yaw));
     const [dist,height,angle,look,targetY,fov,roll]=frameFn(u,q);
     const from=P.clone().add(vec(-dist*sin(yaw+angle),height,dist*cos(yaw+angle)));
     const aim=P.clone().addScaledVector(D,look).add(vec(0,targetY,0));
     return {pose:[...from.toArray(),...aim.toArray(),fov],roll,plane:{P,yaw,pitch,bank,q}};
   };
 }
 const slalom=run('slalom',[259,142,5,-PI/2],31,6,t=>({
   turn:t<.65?.86:t<1.95?-.85:t<3.25?.85:t<4.55?-.85:t<5.24?.85:0,
   climb:t<1.8?-.31:t<3.2?.18:t<4?-.13:.36
 }));
 const climbing=run('climb',[713,89,292,-PI+.53],32,6,t=>({
   turn:t<.35?.27:t<4.2?.81:t<5.34?-.89:0,
   climb:t<.6?.1:t<3.4?.83:t<4.6?.4:.05,power:t>3.7&&t<4.3?.64:0
 }));
 const hero=run('orbit',[343,203,122,.63],30,4,t=>({
   turn:t<1.5?-.32:t<3.5?.49:0,climb:.16
 }));
 const dive=run('pull-up',[875.6,70,248,Math.atan2(-.185769,-1)],35,8,t=>({
   climb:t<2.85?-1:t<3.7?-.46:t<4.27?0:t<6.3?1:.47,
   turn:t<4.68?0:t<5.76?.89:t<7.26?-.89:0
 }));
 const crest=run('crest',[247,179,-201,PI/2+.21],41,4,t=>({
   turn:t<1.18?.65:t<3.28?-.83:.45,climb:t<1.5?-.36:.59
 }));
 const lake=run('lake',[543,20.8,401,-1.25],15.2,6,t=>({
    climb:t<2.15?-.212:t<4.1?.012:t<5.25?.48:.26,
    turn:t<1.35?0:t<2.2?-.154:t<3.8?0:t<5.17?.22:0
 }));
 const chapel=run('chapel',[299,47.7,402,-1.37],13.65,6,t=>({
    climb:t<1.77?-.195:t<3.2?.028:t<5.42?.56:.26,
    turn:t<2.1?0:t<3.43?-.107:t<4.5?0:.32
 }));
 const eng=run('engineering',[351,91,210,-1.59],17.2,6,t=>({
    climb:t<2.48?.17:t<4.9?.39:.2,
    turn:t<1.6?.069:t<3.35?-.071:t<4.5?0:-.19
 }));
 const science=run('science',[182,114.4,1,PI/2],16.1,6,t=>({
   climb:t<1.45?-.23:t<3.66?-.034:t<4.0?.19:1,
   turn:t<5.28?0:.34
 }));
 const chu=run('cwchu',[164,43.9,-717,PI],14.05,6,t=>({
    climb:t<2.45?-.227:t<3.12?.09:t<5.2?.78:.31,
    turn:t<4?0:t<5.5?-.27:0
 }));
 const na=run('newasia',[345,165.3,-142,.024],13.1,6,t=>({
    climb:t<1.61?.21:t<3.6?-.24:t<4.08?.01:.53,
    turn:t<2.6?-.031:t<4.6?.102:t<5.8?-.276:0
 }));
 const uc=run('united',[69,176.5,-117,-1.46],17.15,6,t=>({
    climb:t<2.76?-.242:t<4.2?-.205:.33,
    turn:t<2.01?0:t<3.42?.111:t<4.61?-.171:-.19
 }));
 // Single 540-sample integration towards the University Library. The camera
 // changes but the aircraft state, wheel spin and suspension do not reset.
 const mall=run('mall',[239,119.73,1,-PI/2],13.6,18,t=>
   t<4.18?{climb:-1}:t<8.85?{}:t<10.55?{power:-1}:t<341/30?{}:
   t<14.3?{climb:1,power:1}:t<16.7?{climb:.65}:{turn:-.53,climb:.29});
 const contact=mall.findIndex(q=>q.wheels),park=mall.findIndex(q=>q.wheels&&q.speed===0);
 const lift=mall.findIndex((q,k)=>k>contact&&!q.wheels);
 console.log('Mall',contact,park,lift,mall[contact].speed,mall[lift].speed);
 if(contact!==120||lift!==390||park!==296||mall.slice(contact,lift).some(q=>!q.wheels||q.road.r.id!==2||q.guard))throw Error('Mall sequence invalid');

 const shots=[
 [4,'飛越中大','CUHK GRAND TOUR',flight([[562,209,177],[616,178,201],[663,154,256],[691,131,334],[730,115,384]],u=>[14.6+3*u,4.15+3*u,0,-2.32+1.73*ease(u),-.65+.5*u,.53,.39-.69*u,-.061+.086*u,41]),.44],
 [4,'吐露港公路','TOLO HIGHWAY   /   APPROACH',roadCam(1),.28],
 [4,'接地滑跑','GROUND ROLL',roadCam(2),.26],
 [4,'抬輪離地','LIFT OFF',roadCam(3),.30],
 [6,'連續反向轉彎','UNIVERSITY MALL   /   S-TURNS',chase(slalom,(u,q)=>[16.4+1.6*cos(u*PI*2),5.9+1.5*cos(PI*u),-.16*q.turn,1.85,.4,42,-.091*q.bank]),.24],
 [6,'盤旋爬升','LOWER CAMPUS   /   CLIMBING TURN',chase(climbing,(u,q)=>[17.5,6.2+2.42*cos(PI*u),.34-.82*ease(u),1.8,1.,43,-.13*q.bank]),.27],
 [4,'雙座輕型機','CU–11   /   AIR TO AIR',chase(hero,(u,q)=>[14.9,2.6+6.*ease(u),2.8-2.6*ease(u),.11,.6,37,.062-.1*u]),.4],
 [6,'未圓湖','LAKE AD EXCELLENTIAM   /   CHUNG CHI',chase(lake,(u,q)=>[20.8,8.9-4.4*ease(u),-.36+.59*ease(u),5.7,.45,43,-.046*q.bank]),.39],
 [6,'崇基禮拜堂','CHUNG CHI COLLEGE CHAPEL',chase(chapel,(u,q)=>[20.4,5.55+4.6*ease(u),-.24+.27*u,5.45,.33,41,-.047*q.bank]),.32],
 [6,'工程學大樓','ENGINEERING BUILDINGS',chase(eng,(u,q)=>[22.85,5.2+4.7*u,.67+.68*ease(u),2.55,-1.26,43,-.04+.094*u]),.25],
 [6,'科學館','UNIVERSITY SCIENCE CENTRE',chase(science,(u,q)=>[20.6-2.35*u,4.9-2.58*u+.7*cos(PI*u),.166-.214*ease(u),3.55,.55+2*u,41,.028-.053*u]),.32],
 [6,'敬文書院','C.W. CHU COLLEGE   /   THE COURTYARD',chase(chu,(u,q)=>[21.4,7.3+3.52*u,.19-.51*ease(u),4.2,.45,43,-.075*q.bank]),.46],
 [6,'新亞書院','NEW ASIA   /   AMPHITHEATRE',chase(na,(u,q)=>[19,12.45-5.6*ease(u),-.27+.98*ease(u),3.58,-.72,45,-.055+.089*u]),.28],
 [6,'聯合書院','UNITED COLLEGE   /   THE LADY TOWER',chase(uc,(u,q)=>[21.15,7.23+1.44*sin(PI*u),.69-.42*ease(u),4.12,-.45,44,.037-.049*u]),.33],
 [6,'百萬大道 · 進場降落','UNIVERSITY MALL   /   TOUCHDOWN',chase(mall.slice(0,180),(u,q)=>[19-4.4*ease(u),7.05-5.11*ease(clamp(1.34*u)),.143-.325*ease(u),2.8,.03,40,-.016+.016*ease(u)]),.41],
 [4,'百萬大道 · 接地滑行','UNIVERSITY MALL   /   ROLL TO A STOP',chase(mall.slice(180,300),(u,q)=>[13.5,.48+.54*ease(u),2.56+.29*ease(u),.16,.02,37,-.015+.026*u]),.41],
 [4,'百萬大道 · 加速起飛','UNIVERSITY MALL   /   TAKEOFF',chase(mall.slice(300,420),(u,q)=>[14.75,1.05+.69*ease(u),.372-.41*ease(u),1.12,.18,36.8,.015-.015*u]),.41],
 [4,'飛越大學圖書館','UNIVERSITY LIBRARY   /   CLIMB OUT',chase(mall.slice(420),(u,q)=>[18.5+3*u,3.18+9.45*ease(u),-.12+.74*ease(u),3.2,.52,41,-.034+.102*u]),.41],
 [4,'俯衝進場','TOLO HIGHWAY   /   DESCENT',chase(dive.slice(0,120),(u,q)=>[15.75+2*u,12.5-8.9*ease(u),-.42+.48*ease(u),1.5,-.38,40,-.055*(1-u)]),.25],
 [4,'低空拉起','CUHK MEDICAL CENTRE   /   PULL UP',chase(dive.slice(120),(u,q)=>[15.7+1.9*u,3.53+3.1*u,.49-.87*ease(u),1.2,1.35*u,42,-.084*q.bank]),.33],
 [4,'越過山脊','NEW ASIA   /   OVER THE RIDGE',chase(crest,(u,q)=>[16.2+1.8*u,8.7,.38-.57*u,1.25,.2,42,-.069*q.bank]),.53],
 [4,'香港中文大學','THE CHINESE UNIVERSITY OF HONG KONG',flight([[264,244,116],[295,255,78],[348,273,56],[411,294,52],[473,311,29]],u=>[19+28*ease(u),9+17*u,0,-.77+.56*u,2,1,.53-.85*u,-.09+.064*u,45]),.83],
 ];
 let sec=0;
 const chapters=shots.map(([dur,cn,en])=>{const start=sec;sec+=dur;return {start,cn,en};});
 if(sec!==108)throw Error('Timing');
 await window.saveChapters(chapters);
 const paint=(j,name,en,u,i,count,frame,q)=>{
   c.save();c.scale(m.width/1920,m.height/1080);
   function text(txt,x,y,font,col,gap=0,align='left'){
    c.font=font;c.fillStyle=col;c.textAlign=align;c.letterSpacing=gap+'px';
    c.shadowColor='rgba(6,16,21,.55)';c.shadowBlur=13/low;c.shadowOffsetY=1;c.fillText(txt,x,y);c.shadowBlur=0;c.shadowOffsetY=0;
   }
   function rule(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
   const warm='#ffda82',white='#fffdf7',end=j===shots.length-1;
   const opacity=ease(clamp(i/(end?30:12)))*(end?1:ease(clamp((count-i)/12)));
   const bg=c.createLinearGradient(0,450,0,1080);
   bg.addColorStop(0,'rgba(4,20,27,0)');bg.addColorStop(1,'rgba(4,14,20,.39)');c.fillStyle=bg;c.fillRect(0,450,1920,630);
   c.save();c.globalAlpha=opacity;
   if(j===0||end){
     const glow=c.createLinearGradient(0,0,870,0);glow.addColorStop(0,'rgba(5,26,39,.53)');glow.addColorStop(1,'rgba(5,26,39,0)');c.fillStyle=glow;c.fillRect(0,0,870,1080);
     c.translate(117,691-38*ease(clamp(u*2.4)));
     rule(0,-86,83*ease(clamp(i/21)),4,warm);
     text(end?'CUHK    /    SHA TIN':'CUHK    /    4K    UHD','109',-77,'600 21px "Helvetica Neue",sans-serif',warm,4);
     text(name,-7,67,end?'700 88px "Songti TC",serif':'700 122px "Songti TC",serif',white,end?5:12);
     text(end?en:'C U – 1 1     /     G R A N D    T O U R',0,131,'500 22px "Helvetica Neue",sans-serif',white,end?3:4);
     if(end)text('SCORE    /    CROSSWIND ELEVEN',0,187,'500 16px "Helvetica Neue",sans-serif',warm,2);
   }else{
     const drift=29*(1-ease(clamp(i/18)));c.translate(93+drift,0);
     rule(0,867,4,91,warm);
     text(name,25,915,'600 50px "Songti TC",serif',white,5);
     text(en,28,954,'500 18px "Helvetica Neue",sans-serif',warm,3.5);
   }
   c.restore();
   if(q){
     const x=1810, y=909;
     c.save();
     const g=c.createLinearGradient(1310,0,1920,0);g.addColorStop(0,'rgba(0,14,22,0)');g.addColorStop(1,'rgba(0,14,22,.59)');
     c.fillStyle=g;c.fillRect(1310,799,610,211);
     const input=[q.keys.power>0?'W':q.keys.power<0?'S':'',q.keys.climb<0?'↓':q.keys.climb>0?'↑':'',q.keys.turn>0?'→':q.keys.turn<0?'←':''].filter(Boolean).join('  +  ')||'—';
     const deg=Math.round(q.bank*180/PI);
     const onMall=j>=14&&j<=17;
     const tag=onMall? (q.wheels?q.speed<.08?'STOPPED':q.braking?'BRAKING':q.phase==='rotate'?'ROTATE':'ON GROUND':j===14?'GEAR DOWN':'AIRBORNE'):j>3?('BANK   '+(deg>0?'R  ':deg<0?'L  ':'')+Math.abs(deg)+'°'):q.wheels?q.braking?'BRAKING':'ON GROUND':q.phase==='lift'||j===3?'AIRBORNE':'GEAR DOWN';
     text(tag+'    /    '+input,x,y-52,'600 21px "Helvetica Neue",sans-serif',warm,2.1,'right');
     text(String(Math.round(q.speed*3.6)).padStart(3,'0')+'  km/h',x-168,y+16,'500 29px Menlo,monospace',white,0,'right');
     text(j>3&&!onMall?(q.rise>=0?'+':'')+q.rise.toFixed(1)+' m/s':(q.wheels?0:Math.max(0,q.above-1.17)).toFixed(1)+' m',x,y+16,'500 29px Menlo,monospace',white,0,'right');
     rule(x-340,y+37,340,2,'#ffffff50');rule(x-340,y+37,q.speed/48*340,3,warm);
     c.restore();
   }
   const credit=["CUHK Campus Development Office", "SCMP  /  香港商報  /  CUHK Medical Centre", "", "SCMP  /  香港商報", "Citobun · CC BY-SA 3.0   /   建園春秋 · CC BY-SA 4.0   /   Michelle Lai Lai · CC BY-SA 2.0", "CUHK Campus Development Office   /   CUHK AVSU", "Citobun · CC BY-SA 3.0   /   Tlrmq · CC BY-SA 2.5", "", "© 1998–2020 Audio Visual Services Unit, Registry, The Chinese University of Hong Kong", "Citobun · CC BY-SA 3.0   /   Tlrmq · CC BY-SA 2.5", "Will629 · CC BY-SA 4.0   /   Biomedicinal · CC BY-SA 3.0", "", "", "", "Citobun · CC BY-SA 3.0   /   建園春秋 · CC BY-SA 4.0   /   Michelle Lai Lai · CC BY-SA 2.0", "Citobun · CC BY-SA 3.0   /   建園春秋 · CC BY-SA 4.0   /   Michelle Lai Lai · CC BY-SA 2.0", "Citobun · CC BY-SA 3.0   /   建園春秋 · CC BY-SA 4.0   /   Michelle Lai Lai · CC BY-SA 2.0", "Citobun · CC BY-SA 3.0   /   建園春秋 · CC BY-SA 4.0   /   Michelle Lai Lai · CC BY-SA 2.0   /   CUHK", "香港商報  /  SCMP", "香港商報  /  SCMP", "Will629 · CC BY-SA 4.0", ""];
   if(credit[j])text('立面影像改編    /    '+credit[j],1860,1014,'500 15px "PingFang TC",sans-serif','#ffffffed',.15,'right');
   text('三維實景 © 香港特別行政區政府地政總署    /    Mapzen · USGS    /    Contains modified Copernicus Sentinel data (2025)',1860,1041,'400 13px "PingFang TC",sans-serif','#ffffffe0',.1,'right');
   c.restore();
 };
 await document.fonts.ready;
 let frame=0;
 // Test each actual draw against the scene depth buffer before compositing.
 const gl=r.getContext(), queries=[], trace=[];
 const airframe=jet.root.children.find(obj=>obj.isMesh&&obj.geometry.attributes.part&&!obj.material.transparent);
 if(!airframe)throw Error('Missing airframe');
 airframe.renderOrder=9;
 airframe.onBeforeRender=()=>{const query=gl.createQuery();queries.push(query);gl.beginQuery(gl.ANY_SAMPLES_PASSED,query);};
 airframe.onAfterRender=()=>gl.endQuery(gl.ANY_SAMPLES_PASSED);
 async function poll(force=false){
   while(queries.length){
     const q=queries[0];
     if(!gl.getQueryParameter(q,gl.QUERY_RESULT_AVAILABLE)){
       if(!force)break;await new Promise(resolve=>setTimeout(resolve,4));continue;
     }
     const ok=gl.getQueryParameter(q,gl.QUERY_RESULT);
     if(!ok)throw Error('Aircraft occluded '+(frame-queries.length));
     gl.deleteQuery(q);queries.shift();
   }
 }
 for(let j=0;j<shots.length;j++){
   if(low>1 && window.draftShots?.length && !window.draftShots.includes(j))continue;
   const [dur,name,en,raw,warm]=shots[j],count=dur*30;
   // Calculate one constant lens adjustment for the whole shot, from
   // projected airframe vertices. This avoids clipped wingtips and zoom pumping.
   let coverage=0;
   const points=airframe.geometry.attributes.position.array,M=new T.Matrix4();
   function bounds(plane) {
     jet.root.position.copy(plane.P);jet.root.rotation.set(plane.pitch,-plane.yaw,-plane.bank,'YXZ');jet.root.updateMatrixWorld();
     M.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).multiply(jet.root.matrixWorld);
     const e=M.elements;
     let limit=0;
     for(let k=0;k<points.length;k+=3){
       const x=points[k],y=points[k+1],z=points[k+2];
       const w=e[3]*x+e[7]*y+e[11]*z+e[15];
       const a=Math.abs(e[0]*x+e[4]*y+e[8]*z+e[12]),b=Math.abs(e[1]*x+e[5]*y+e[9]*z+e[13]);
       limit=Math.max(limit,a/w,b/w);
     }
     return limit;
   }
   for(let i=0;i<count;i++){
     const u=i/(count-1),t=j>=1&&j<shots.length-1?u:u+.047*sin(PI*2*u);
     const {pose,roll,plane}=raw(t);shotSet(pose,roll);coverage=Math.max(coverage,bounds(plane));
   }
   console.log('bounds',j,coverage);
   function loc(t){
     const result=raw(t),v=result.pose;
     v[6]=Math.atan(Math.tan(v[6]*PI/360)*Math.max(1,coverage/.895))*360/PI;
     return result;
   }
   const final=shotSet(loc(1).pose);n.copy(cam);const pre=shotSet(loc(0).pose);
   e.focus(cam,pre.target,pre.d,'tour',n);await waitTiles();
   for(let i=0;i<count;i++){
     const pos=[0,Math.floor(count/2),count-1].indexOf(i);
     const idx=[0,Math.round((count-1)*.25),Math.floor(count/2),Math.round((count-1)*.75),count-1].indexOf(i);
     if(low>1&&idx<0)continue;
     const u=i/(count-1),t=j>=1&&j<shots.length-1?u:u+.047*sin(PI*2*u);
     const {pose,plane,roll}=loc(t),{target,d}=shotSet(pose,roll);
     jet.root.visible=!!plane;
     if(plane){
        const {P,yaw,pitch,bank}=plane;
        jet.root.position.copy(P);jet.root.rotation.set(pitch,-yaw,-bank,'YXZ');const q=plane.q;jet.update(1/30,q?q.speed:36,bank,pitch,q?q.turn:bank*.45,q?q.climb:.09,q?.gear||0,q?.compression||0,q?.turn||0);
        e.aircraft({x:P.x,y:P.y,z:P.z,yaw});
     }else e.aircraft(null);
     if(i&&(low>1||i%24===0)){
       const ahead=loc(Math.min(1,(i+23)/(count-1)));
       shotSet(ahead.pose,ahead.roll);n.copy(cam);shotSet(pose,roll);
       e.focus(cam,target,d,'tour',n);await waitTiles()
     }
     const xy=plane.P.clone().project(cam);
     if(Math.max(Math.abs(xy.x),Math.abs(xy.y))>.94||Math.abs(xy.z)>1)throw Error('Out of frame '+j+' '+i);
     const before=queries.length;
     lens.render(r,s,cam,d,warm,8+frame/30);
     if(queries.length!==before+1)throw Error('No plane draw '+frame);
     const q=plane.q;
     trace.push([frame,j,i,xy.x,xy.y,plane.bank,plane.pitch,q?.speed,q?.rise,q?.wheels??false,bounds(plane),plane.P.x,plane.P.y,plane.P.z,q?.gear??0,q?.compression??0]);
     if(frame%15===0)await poll();
     c.drawImage(r.domElement,0,0);paint(j,name,en,u,i,count,frame,plane?.q);
     if(idx>=0)await grab((low===1?'print':'draft')+j+'-'+idx,.94);
     await record(i===0);frame++;
   }
   console.log('sequence',j,name,frame);
 }
 await poll(true);
 console.log('aircraft visible',frame);
 if(low===1)await window.saveTrace?.(trace);
 return finish()
}
