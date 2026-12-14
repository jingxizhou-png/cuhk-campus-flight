import {chromium} from 'playwright';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {existsSync,readFileSync} from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const here=path.dirname(fileURLToPath(import.meta.url));
const file=path.resolve(process.argv[2]||path.join(here,'../../outputs/CUHK Campus v11 - Grand Tour.html'));
const mp4=file.replace(/\.html$/,'.mp4');
assert(existsSync(file)&&existsSync(mp4),'Place the finished HTML and MP4 in the same directory');
const chrome='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||(existsSync(chrome)?chrome:undefined),args:['--no-first-run']});
try{
 const ctx=await browser.newContext({viewport:{width:1376,height:885},offline:true,acceptDownloads:true});
 const p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected online request '+r.url())});
 p.setDefaultTimeout(14000);
 await p.goto(pathToFileURL(file).href,{waitUntil:'domcontentloaded'});
 await p.waitForFunction(()=>(ready&&film.readyState>=2)||film.error);
 assert.equal(await p.isVisible('#miss'),false,JSON.stringify(await p.evaluate(()=>[film.error?.message,film.videoWidth,film.duration,$('reason').textContent])));
 const [n,cuts,mall,width,height,duration]=await p.evaluate(()=>[data.rows.length,data.chapters.map(c=>c.frame),data.focus,film.videoWidth,film.videoHeight,film.duration]);
 assert.deepEqual([width,height],[3840,2160]);
 assert(Math.abs(duration-n/30)<.1);
 if(!process.argv[2]){
   assert.equal(n,3240);
   const shots=JSON.parse(readFileSync(path.join(here,'../chapters.json'),'utf8'));
   assert.deepEqual(cuts,shots.map(c=>Math.round(c.start*30)));
   assert(mall.landing>0&&mall.lift>mall.landing,'Missing Mall ground contact or lift-off');
 }
 assert.equal(await p.locator('#chapters button').count(),cuts.length);
 assert.equal(await p.locator('#pick option').count(),cuts.length);
 assert.equal(await p.locator('#openFilm').evaluate(a=>a.href),pathToFileURL(mp4).href);
 assert.equal(await p.getAttribute('#toQA','href'),'#report');
 assert(await p.evaluate(()=>document.querySelectorAll('header a').length===2&&document.querySelectorAll('#credits a[href^=https]').length===53&&data.rows.every(r=>r[7]<.92)));
 const checkWidth=async()=>assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await checkWidth();
 // Check the actual frame presented by Chrome, not only the requested time.
 await p.evaluate(()=>{
  window.shown=-1;
  const ack=(t,m)=>{window.shown=Math.round(m.mediaTime*30);film.requestVideoFrameCallback(ack)};
  film.requestVideoFrameCallback(ack)
 });
 async function frame(k){
  if(process.env.SHOTS)console.log(k,await p.evaluate(()=>[current,window.shown,film.currentTime,film.paused]));
  await p.waitForFunction(k=>film.paused&&!film.seeking&&film.readyState>=2&&window.shown===k,k);
  const values=await p.evaluate(()=>[current,Number($('frame').value),Number($('seek').value),Number(document.querySelector('tr.on').dataset.n),Math.floor(film.currentTime*30)]);
  assert.deepEqual(values,Array(5).fill(k));
  assert(await p.evaluate(k=>Number($('pick').value)===data.rows[k][0]&&$('velocity').textContent===format(data.rows[k][3])&&$('bank').textContent.includes(format(Math.abs(data.rows[k][1]))),k));
 }
 if(process.env.SHOTS)await p.screenshot({path:path.join(here,'desktop.jpg'),quality:88,fullPage:true});
 await p.click('#cover');await p.waitForFunction(()=>!film.paused&&current>=4);
 await p.click('#play');assert(await p.evaluate(()=>film.paused));
 await p.keyboard.press('Space');await p.waitForFunction(()=>!film.paused&&current>=8);
 await p.keyboard.press('Space');assert(await p.evaluate(()=>film.paused));
 await p.selectOption('#speed','.5');assert.equal(await p.evaluate(()=>film.playbackRate),.5);
 await p.click('#mute');assert(await p.evaluate(()=>film.muted));
 await p.click('#flyMall');
 await p.waitForFunction(()=>!film.paused&&current>=2221&&current<2340);
 await p.click('#play');assert(await p.evaluate(()=>film.paused));
 for(let j=0;j<cuts.length;j++){
   await p.locator('#chapters button').nth(j).click();
   await frame(cuts[j])
 }
 for(const tag of ['begin','landing','lift'])if(mall[tag]!=null){
  await p.click('#'+tag);await frame(mall[tag]);
  if(tag==='landing')assert.equal(await p.textContent('#wheels'),'已接地');
  if(process.env.SHOTS)await p.screenshot({path:path.join(here,tag+'.jpg'),quality:94});
 }
 await p.click('#prev');await frame(mall.lift-1);
 await p.click('#next');await frame(mall.lift);
 await p.keyboard.press('ArrowRight');await frame(mall.lift+1);
 await p.keyboard.press('ArrowLeft');await frame(mall.lift);
 for(const k of [n-1,0,1,Math.floor(n/2)]){
  await p.fill('#frame',String(k));await p.locator('#frame').press('Enter');await frame(k)
 }
 await p.locator('#seek').evaluate(input=>{input.value=137;input.dispatchEvent(new Event('input'))});
 await frame(137);
 await p.click('#toQA');assert(p.url().endsWith('#report'));
 await p.click('#plot');const halfway=Number(await p.inputValue('#frame'));assert(Math.abs(halfway-n/2)<4);await frame(halfway);
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#save')]);
 assert.equal(download.suggestedFilename(),path.basename(mp4,'.mp4')+'.csv');
 const csv=readFileSync(await download.path(),'utf8').trim().split('\r\n');
 assert.equal(csv.length,n+1);assert(csv.at(-1).startsWith((n-1)+','));
 await p.click('summary');
 for(const width of [1024,815,414,375,320]){
  await p.setViewportSize({width,height:808});await checkWidth();
 }
 await p.setViewportSize({width:390,height:820});
 await p.selectOption('#pick','1');await frame(cuts[1]);
 await p.evaluate(()=>scrollTo(0,0));
 if(process.env.SHOTS)await p.screenshot({path:path.join(here,'phone.jpg'),quality:90,fullPage:true});
 // Simulate a missing sibling file, then test the local replacement path.
 await p.evaluate(()=>{film.src='./missing-grand-tour-film.mp4'});
 await p.waitForSelector('#miss');
 await p.setInputFiles('#file',mp4);
 await p.waitForFunction(()=>document.querySelector('#miss').hidden&&film.readyState>=2);
 await p.click('#next');await frame(cuts[1]+1);
 assert.deepEqual(errors,[]);
 console.log('OK',n,'frames,',cuts.length,'shots,',mall,'seek / stepping / playback / local replacement / CSV / responsive');
} finally {await browser.close()}
