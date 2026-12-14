// Fetch the original survey in bounded parallel batches. Keep file order and
// exact tile offsets, even if a part needs to be fetched again.
export async function survey(progress) {
  const response = await fetch('../v12/map/manifest.json');
  if (!response.ok) throw Error('Missing map manifest');
  const parts = await response.json();
  let size = 0, next = 0;
  for (const p of parts) { p.start = size; size += p.size; }
  const buffer = new Uint8Array(size);
  const loaded = parts.map(() => 0);
  let high = 0;
  function update(i, n) {
    loaded[i] = n;
    const done = loaded.reduce((a,b) => a+b,0);
    if (done < high) return;
    high = done;
    const mb = x => Math.round(x / 1e6);
    progress(done / size * 0.85, '正在加载校园地图　' + mb(done) + ' / ' + mb(size) + ' MB');
  }
  async function load(i, attempt) {
    const p = parts[i];
    // Slow connections can take several minutes per part. Only time out
    // stalled reads, then resume from the last received byte if possible.
    const controller = new AbortController();
    let timer;
    function arm() {
      clearTimeout(timer);
      timer = setTimeout(() => controller.abort(), 90000);
    }
    let used = loaded[i] === p.size ? 0 : loaded[i];
    const part = buffer.subarray(p.start, p.start + p.size);
    arm();
    try {
      const res = await fetch('../v12/map/' + p.name, {
        cache: attempt ? 'reload' : 'default',
        headers: used ? { Range: 'bytes=' + used + '-' } : {},
        signal: controller.signal
      });
      if (!res.ok) throw Error('Map part ' + p.name + ' HTTP ' + res.status);
      if (res.status === 206) {
        if (!res.headers.get('Content-Range')?.startsWith('bytes ' + used + '-')) {
          update(i, 0);
          throw Error('Invalid map byte range');
        }
      } else {
        used = 0;
      }
      const reader = res.body.getReader();
      while (true) {
        arm();
        const {value, done} = await reader.read();
        if (done) break;
        part.set(value, used);
        used += value.length;
        update(i, used);
      }
    } finally {
      clearTimeout(timer);
    }
    if (used !== p.size) throw Error('Incomplete map data');
    if (globalThis.crypto?.subtle) {
      const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', part));
      if (Array.from(hash, v => v.toString(16).padStart(2, '0')).join('') !== p.sha256)
        throw Error('Damaged map part ' + p.name);
    }
  }
  async function worker() {
    while (next < parts.length) {
      const i = next++;
      for (let attempt = 0; ; ++attempt) {
        try { await load(i, attempt); break; }
        catch (error) {
          if (attempt >= 2) throw error;
          await new Promise(r => setTimeout(r, 700 * (attempt + 1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4}, worker));
  return buffer;
}
