// Pre-crop the original 64 MP plate and preserve surveyed UV dimensions for
// all 23 facade photos. WebKit can then decode them within its canvas budget.
import sharp from 'sharp';
import {writeFileSync, readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
sharp.cache(false);
const records={}, parts=[], detail=[];
let large=0;
let offset=0,pixels=0;
for(const name of [...readdirSync('photos').filter(n=>n.endsWith('.jpg')).sort(),'sky0.jpg','sky1.jpg','sky2.jpg']){
  const sky=/^sky\d/.test(name), limit=sky?1024:896;
  let input=sharp((sky?'mats/':'photos/')+name);
  let {width,height}=await input.metadata();
  if(name==='mall-pichiu.jpg'){
    width=896; height=2496;
    input=input.extract({left:4544,top:2736,width,height});
  }
  if(!sky && Math.max(width,height)>limit){
    const big=await input.clone().resize({width:2304,height:2304,fit:'inside',withoutEnlargement:true})
      .webp({quality:91}).toBuffer();
    detail.push(big);
    records[name]=[null,null,width,height,large,big.length];
    large+=big.length;
  }
  const {data,info}=await input.resize({width:limit,height:limit,fit:'inside',withoutEnlargement:true})
    .webp({quality:sky?84:90}).toBuffer({resolveWithObject:true});
  records[name]=[offset,data.length,width,height,...(records[name]?.slice(4)||[])];
  parts.push(data);offset+=data.length;pixels+=info.width*info.height;
}
records.total=large;
writeFileSync('hd-facades.bin',Buffer.concat(detail));
const header=Buffer.from(JSON.stringify(records));
const prefix=Buffer.alloc(4);prefix.writeUInt32LE(header.length);
writeFileSync('hd-materials.bin',Buffer.concat([prefix,header,...parts]));
console.log({pixels,offset,large});
