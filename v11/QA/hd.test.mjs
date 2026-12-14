// Run with Node 22.15+ from the repository. No GPU or network is needed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { tiles } from '../tiles.js';
import { rangeReader, getBytes, prepareMaterials } from '../hd-files.js';
import { practice } from '../strip10.js';
const root=new URL('../',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const manifest=JSON.parse(read('map/manifest.json'));
const terrain=inflateSync(read('hd-terrain.bin'));
const hashes=terrain.subarray(16,16+tiles.length*16);
registerHooks({resolve(spec,context,next){
  if(spec==='three')return {url:new URL('vendor/three/three.module.js',root).href,shortCircuit:true};
  return next(spec,context);
}});
const {decodeGround}=await import('../hd-earth.js');
const digest=buf=>createHash('sha256').update(buf).digest().subarray(0,16);

test('the HD overview covers every tile once with in-bounds indices',()=>{
  assert.equal(terrain.toString('ascii',0,8),'CUHKHD01');
  assert.equal(terrain.readUInt32LE(8),tiles.length);
  let offset=16+hashes.length;
  const seen=new Set();
  function word(){const v=terrain.readUInt32LE(offset);offset+=4;return v}
  for(let g=0;g<terrain.readUInt32LE(12);g++){
    const count=word(),vertices=word(),indices=word();
    let v=0,i=0;
    for(let n=0;n<count;n++){
      const id=word(),nv=word(),ni=word();
      assert(!seen.has(id) && tiles[id] && nv>0 && ni>0 && ni%3===0);
      seen.add(id);
      v+=nv;i+=ni;
      offset+=9*nv+nv%2;
      for(let j=0;j<ni;j++,offset+=2)assert(terrain.readUInt16LE(offset)<nv);
      offset=(offset+3)&~3;
    }
    assert.equal(vertices,v);assert.equal(indices,i);
  }
  assert.equal(offset,terrain.length);
  assert.equal(seen.size,tiles.length);
  const startup=['hd-terrain.bin','hd-ground.bin','hd-materials.bin'].reduce((n,f)=>n+read(f).length,0);
  assert(startup<20e6,'keep the three initial HD packs under 20 MB');
});

test('a real tile split across two map files is fetched exactly and verified',async t=>{
  const id=tiles.findIndex(row=>row[1]<manifest[0].size&&row[1]+row[2]+row[3]>manifest[0].size);
  assert(id>=0);
  let sent=0;
  t.mock.method(globalThis,'fetch',async (path,{headers})=>{
    const [,a,b]=headers.Range.match(/^bytes=(\d+)-(\d+)$/).map(Number);
    const file=read(path);
    sent+=b-a+1;
    return new Response(file.subarray(a,b+1),{status:206,headers:{'Content-Range':'bytes '+a+'-'+b+'/'+file.length}});
  });
  const load=rangeReader(manifest,hashes);
  const tile=await load(id,tiles[id]);
  assert.equal(sent,tiles[id][2]+tiles[id][3]);
  assert.equal(tile.size,sent);
  assert.equal(inflateSync(Buffer.from(await tile.slice(0,tiles[id][2]).arrayBuffer())).length,
    tiles[id][4]*(tiles[id][6]?14:10)+tiles[id][5]*(tiles[id][4]>65535?4:2));
});

test('local HTTP 200, broken partials and aborted requests',async t=>{
  const data=Buffer.from('abcdef');
  let count=0;
  const mock=t.mock.method(globalThis,'fetch',async ()=>{count++;return new Response(data)});
  const load=rangeReader([{name:'00.bin',size:6}],digest(data.subarray(2,5)));
  assert.equal(await (await load(0,['',2,1,2])).text(),'cde');
  assert.equal(await (await load(0,['',2,1,2])).text(),'cde');
  assert.equal(count,1);
  await assert.rejects(load(0,['',1,1,2]),/校验/);
  mock.mock.mockImplementation(async()=>new Response(data,{status:206,headers:{'Content-Range':'bytes 1-2/6'}}));
  await assert.rejects(getBytes('./map/00.bin',null,null,[0,1,6]),/范围/);
  const controller=new AbortController();
  controller.abort();
  await assert.rejects(load(0,['',0,1,1],controller.signal),{name:'AbortError'});
});

test('collision grid preserves all three road approaches without any resident tiles',()=>{
  const ground=decodeGround(Uint8Array.from(inflateSync(read('hd-ground.bin'))).buffer);
  for(let i=0;i<3;i++){
    const [x,y,z]=practice(i).pose;
    assert(Math.abs(y-ground(x,z)-10.6)<1e-5);
  }
  assert(ground(0,0)>90);
  assert.throws(()=>decodeGround(new ArrayBuffer(4)),/地形/);
});

test('pre-cropped plates preserve the source pixel coordinates and use independent ranges',async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(read(path)));
  const get=await prepareMaterials();
  const p=get('mall-pichiu.jpg');
  assert.deepEqual([p.width,p.height],[896,2496]);
  const large=await p.detail();
  assert(large.size>p.blob.size);
  assert.equal(await large.slice(8,12).text(),'WEBP');
  assert.equal(get('sky1.jpg').width,4096);
});
