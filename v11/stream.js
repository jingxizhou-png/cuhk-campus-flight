async function verify(part, bytes) {
  if (!globalThis.crypto?.subtle) return;
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(hash, v => v.toString(16).padStart(2, '0')).join('') !== part.sha256)
    throw Error('地图校验失败 · ' + part.name);
}

// Blob slices reference the original files. Only one part needs to be in
// the JS heap at a time, including during the optional integrity check.
async function offlineSurvey({ parts, read }, progress) {
  const blobs = [];
  for (const part of parts) {
    const blob = await read('map/' + part.name);
    if (blob.size !== part.size) throw Error('地图文件不完整 · ' + part.name);
    if (globalThis.crypto?.subtle) await verify(part, await blob.arrayBuffer());
    blobs.push(blob);
    progress(.85 * blobs.length / parts.length, '正在读取离线地图　' + blobs.length + ' / ' + parts.length);
  }
  return new Blob(blobs);
}

// Fetch the original survey in bounded parallel batches. Keep file order and
// exact tile offsets, even if a part needs to be fetched again.
export async function survey(progress) {
  if (globalThis.campusAssets) return offlineSurvey(globalThis.campusAssets, progress);
  const response = await fetch('./map/manifest.json');
  if (!response.ok) throw Error('Missing map manifest');
  const parts = await response.json();
  let next = 0;
  const size = parts.reduce((total, part) => total + part.size, 0);
  const blobs = [];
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
  async function load(i, attempt, part) {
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
    arm();
    try {
      const res = await fetch('./map/' + p.name, {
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
    await verify(p, part);
  }
  async function worker() {
    while (next < parts.length) {
      const i = next++;
      const part = new Uint8Array(parts[i].size);
      for (let attempt = 0; ; ++attempt) {
        try {
          await load(i, attempt, part);
          blobs[i] = new Blob([part]);
          break;
        }
        catch (error) {
          if (attempt >= 2) throw error;
          await new Promise(r => setTimeout(r, 700 * (attempt + 1)));
        }
      }
    }
  }
  await Promise.all(Array.from({length:4}, worker));
  return new Blob(blobs);
}
