import {chromium} from 'playwright';
import http from 'node:http';
import {readFileSync,createReadStream,existsSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
export async function tab(url,width=1440,height=900,mobile=false){
 const srv=http.createServer((req,res)=>{
 const file=req.url==='/'?'index.html':req.url.slice(1);
 const src= file==='optics.html'&&process.env.GAME_ROOT?process.env.GAME_ROOT+'/Film/optics.html':['optics.html','orthos.html','filmcam.html'].includes(file)?file:(process.env.GAME_ROOT||'..')+'/'+file;
 if(!/^[a-zA-Z0-9\-\/\.]+\.(html|js|jpg|bin|json)$/.test(file)||file.includes('..')||!existsSync(src)){res.statusCode=204;return res.end()}
 res.setHeader('Content-Type',file.endsWith('js')?'text/javascript':file.endsWith('bin')?'application/octet-stream':file.endsWith('jpg')?'image/jpeg':'text/html; charset=UTF-8');
 createReadStream(src).pipe(res)
 });
 srv.listen(0,'127.0.0.1');
 const browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
 const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile});
 const errors=[];
 p.on('console',a=>{console.log(a.type(),a.text().slice(0,1500)); if(a.type()==='error')errors.push(a.text())});
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
 p.on('requestfailed',r=>errors.push(r.url()));
 if(url?.startsWith('.')){await p.context().setOffline(true);await p.goto(pathToFileURL(path.resolve(url)).href);}
 else await p.goto('http://127.0.0.1:'+srv.address().port+'/'+url);
 return {p,browser,errors,close:async()=>{await browser.close();srv.close();}};
}
