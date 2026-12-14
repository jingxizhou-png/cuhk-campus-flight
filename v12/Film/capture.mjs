import {tab} from './base.mjs';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [tag,scale]=process.argv.slice(2);
const poses=JSON.parse(fs.readFileSync(tag==='sides'?'extra.json':'full.json'));
const low=Number(scale||1);
let path=tag==='sides'?'orthos.html':'filmcam.html';
let html=fs.readFileSync('optics.html','utf-8').replace('</script>\n</body>', fs.readFileSync('encode.js','utf-8')+'\n'+fs.readFileSync(tag+'.js','utf-8')+'\n</script>\n</body>');
fs.writeFileSync(path,html);
const {p,close,errors}=await tab(path,3840/low,2160/low);
try{
 await p.addScriptTag({path:'node_modules/mp4-muxer/build/mp4-muxer.js'});
 await p.waitForFunction(()=>!!window.go,null,{timeout:90000});
 const out=tag+'.mp4';const fd=fs.openSync(low===1?out:'scratch.tmp','w');
 await p.exposeFunction('saveTrace',v=>fs.writeFileSync('airtrace.json',JSON.stringify(v)));
 await p.exposeFunction('snap',(name,str)=>fs.writeFileSync(name+'.jpg',Buffer.from(str,'base64')));
 await p.exposeFunction('part',(pos,x)=>{const b=Buffer.from(x,'base64');fs.writeSync(fd,b,0,b.length,pos)});
 const stats=await p.evaluate(([a,l])=>go(a,l),[poses,low]);fs.closeSync(fd);
 console.log('DONE',stats,errors);
 assert.equal(errors.length,0);
 if(low===1){assert.equal(stats.count,tag==='sides'?poses.length*45:1440);assert.equal(stats.count,stats.encoded)}
}finally{await close()}
