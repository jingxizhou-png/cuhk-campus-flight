window.go=async (shots,low)=>{
 const {m,c,finish,record,grab}=recorder(low);deck.stop();
 for(const [j,[x,y,z,a,b,k,f]]of shots.entries()){
  const th=Math.atan2(x-a,z-k),rad=Math.hypot(x-a,z-k),span=([0,6,7,10,16,26,31].includes(j)?.092:.167)*(j%2?-1:1);
  const pose=t=>{if([23,28,29,30].includes(j))t=t<0?t*.070:t*(.07+t*(1.7-.82*t));if(j>=48)t*=.46;return [a+Math.sin(th+t*span)*rad*(1.-t*.082),y-t*Math.min(rad*.071,3.6),k+Math.cos(th+t*span)*rad*(1.-t*.082),a,b,k,f]};
  const goal=shotSet(pose(1));n.copy(cam);const pre=shotSet(pose(-1));e.focus(cam,pre.target,pre.d,'tour',n);await waitTiles();
  for(let i=0;i<45;i++){
   const {target,d}=shotSet(pose((i-22)/22));
   if(i===17){e.focus(cam,target,d,'tour',n);await waitTiles()}
   lens.render(r,s,cam,d,0,8+i/30);
   c.drawImage(r.domElement,0,0);
   if(i===22){await grab('new'+j,.965);console.log('pose',j,JSON.stringify(e.stats()));}
   if(i===0||i===44)await grab('edge'+j+'-'+i,.8)
   await record(i===0);
  }
 }
 return finish()
}
