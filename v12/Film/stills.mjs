import {tab} from './base.mjs';
import {writeFileSync,readFileSync,appendFileSync} from 'node:fs';
const [prefix,w,h,...shots]=process.argv.slice(2);
const views=JSON.parse(readFileSync('full.json'));
const {p,close,errors}=await tab('optics.html',+w,+h);
try{
 await p.waitForFunction(()=>!!window.still,null,{timeout:90000});
 for(const i of shots.length?shots:Object.keys(views)){
  const t=Date.now();
  const [state,jpg]=await p.evaluate((v)=>window.still(0,0,v),views[i]);
  if(state.failed||errors.length||!jpg.startsWith('data:image/jpeg;base64,'))throw Error(JSON.stringify(errors));
  console.log('camera',i,Date.now()-t,state);
  writeFileSync(prefix+i+'.jpg',Buffer.from(jpg.split(',')[1],'base64'))
  appendFileSync(prefix+'.jsonl',JSON.stringify({i,...state})+'\n');
 }
}finally{await close()}
