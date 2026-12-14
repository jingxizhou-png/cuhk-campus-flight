// Only the standalone HD flight entry uses this path. The full project and
// local, folder and single-file exports continue using the original survey.
export const streaming = typeof document !== 'undefined' &&
  document.documentElement?.hasAttribute('data-hd-flight');

export async function getBytes(path, progress, signal, range) {
  const controller = new AbortController();
  const abort = () => controller.abort();
  let timer;
  const arm = () => {
    clearTimeout(timer);
    timer = setTimeout(abort, 30000);
  };
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
  signal?.addEventListener('abort',abort,{once:true});
  arm();
  try {
    const headers = range ? {Range:'bytes='+range[0]+'-'+range[1]} : {};
    const res = await fetch(path,{headers,signal:controller.signal});
    if (!res.ok) throw Error(path+' · HTTP '+res.status);
    if (range && res.status === 206 &&
        res.headers.get('content-range') !== 'bytes '+range[0]+'-'+range[1]+'/'+range[2])
      throw Error('地图切片范围不匹配');
    if (!range && res.status === 206) throw Error('资源下载不完整');
    const chunks=[];
    let used=0;
    const reader=res.body.getReader();
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      arm();
      chunks.push(value);
      used+=value.length;
      progress?.(used);
    }
    const blob=new Blob(chunks);
    if (range) {
      if (res.status===200 && used===range[2]) return blob;
      if (res.status!==206 || used!==range[1]-range[0]+1) throw Error('地图切片不完整');
    }
    return blob;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort',abort);
  }
}

export function inflate(blob) {
  return new Response(blob.stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer();
}

// Read only the part of each original file occupied by a requested tile.
// On simple local servers without Range support keep two whole parts at most.
export function rangeReader(parts, hashes) {
  let total=0;
  const files=parts.map(({name,size})=>{
    const start=total;
    total+=size;
    return {start,end:total,path:'../v11/map/'+name,size};
  });
  const cache=new Map();
  let whole=false;
  async function segment(file, start, end, signal) {
    const a=start-file.start,b=end-file.start;
    if (cache.has(file)) return (await cache.get(file)).slice(a,b);
    const request=getBytes(file.path,null,signal,[a,b-1,file.size]);
    if (whole) cache.set(file,request);
    try {
      const data=await request;
      if (data.size===file.size) {
        whole=true;
        cache.set(file,Promise.resolve(data));
        while (cache.size>2) cache.delete(cache.keys().next().value);
        return data.slice(a,b);
      }
      if(cache.get(file)===request)cache.delete(file);
      return data;
    } catch(e) {
      if(cache.get(file)===request)cache.delete(file);
      throw e;
    }
  }
  return async function load(id,row,signal) {
    if(signal?.aborted)throw new DOMException("Cancelled","AbortError");
    const [,start,geometry,texture]=row;
    const end=start+geometry+texture;
    const chunks=[];
    for (const f of files) {
      if (f.start>=end) break;
      if (f.end>start) chunks.push(await segment(f,Math.max(f.start,start),Math.min(f.end,end),signal));
    }
    const tile=new Blob(chunks);
    if (tile.size!==end-start) throw Error('图块长度不匹配');
    if (globalThis.crypto?.subtle) {
      const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',await tile.arrayBuffer()));
      for(let i=0;i<16;i++) if(hash[i]!==hashes[id*16+i]) throw Error('图块校验失败');
    }
    return tile;
  };
}

let plates;
export function prepareMaterials(progress) {
  // The full-resolution window patch comes from photos/mei-yun.jpg,
  // (896,1280) to (3136,4224), packed at 1:1 as WebP for the mobile GPU.
  return plates ??= Promise.all([
    getBytes('../v11/hd-materials.bin',progress), getBytes('./hd-mei.bin')
  ]).then(async ([file,windowPatch])=>{
    const size=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0,true);
    const table=JSON.parse(await file.slice(4,4+size).text());
    let complete;
    return name=>{
      if(name==='mei-yun.jpg')return {
        blob:windowPatch.slice(0,windowPatch.size,'image/webp'),width:2240,height:2944,
      };
      const [offset,bytes,width,height,start,length]=table[name];
      const from=4+size+offset;
      if(from+bytes>file.size)throw Error('建筑材质不完整');
      const detail=length && (async signal=>{
        const data=complete||await getBytes('../v11/hd-facades.bin',null,signal,[start,start+length-1,table.total]);
        if(data.size===table.total)complete=data;
        const index=data.size===table.total?start:0;
        return data.slice(index,index+length,'image/webp');
      });
      return {blob:file.slice(from,from+bytes,'image/webp'),width,height,detail};
    };
  });
}
