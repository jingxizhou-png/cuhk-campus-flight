// The unmodified GitHub v11 release contains 26 JPEG tags followed by
// 372 separately padded map tags. Only slice data, never execute its code.
function selectV11(entries, launch) {
  const loading = document.getElementById('loading');
  loading.classList.add('source');
  loading.innerHTML = `
    <strong>飞越中大 · 离线启动器</strong>
    <p>选择已下载的 <b>CUHK-Campus-v11.html</b>（约 622 MB）。启动器只在本机读取原版的地图和照片，不需要联网。</p>
    <label>选择原版 HTML<input type="file" accept=".html,.htm"></label>
    <p role="status"></p>`;
  const input = loading.querySelector('input');
  const status = loading.querySelector('[role=status]');
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    if (file.size !== 622267936) {
      status.textContent = '文件大小不符。请选择完整的 v11 原版单文件（622,267,936 字节）。';
      return;
    }
    input.disabled = true;
    try {
      const chunks = new Map(), parts = [];
      // Byte offset of the first data tag in the archived release. Tags
      // and base64 are ASCII, so character counts equal bytes from here.
      let offset = 2671021;
      for (const [path, entry] of Object.entries(entries)) {
        const map = path.startsWith('map/');
        if (map) parts.push(entry);
        const id = path.startsWith('mats/') ? 'skin-' + path.slice(5, -4) : 'photo-' + path.slice(7);
        const attr = map ? 'class="tilepack"' : 'id="' + id + '"';
        const tag = '<script type="application/octet-stream" ' + attr + '>';
        const blocks = [];
        for (let left = entry.size; left > 0;) {
          const size = map ? Math.min(left, 1048576) : left;
          const start = offset + tag.length;
          const end = start + 4 * Math.ceil(size / 3);
          blocks.push({ tag, start, end, size });
          offset = end + 10; // closing script tag and line feed
          left -= size;
        }
        chunks.set(path, blocks);
      }
      const first = chunks.get('mats/sky0.jpg')[0];
      if (await file.slice(2671021, first.start).text() !== first.tag || offset !== 606277686)
        throw Error('无法识别原版数据，请检查所选文件。');
      async function read(path) {
        const data = [];
        for (const { tag, start, end, size } of chunks.get(path)) {
          const text = await file.slice(start - tag.length, end).text();
          if (!text.startsWith(tag)) throw Error('数据位置不符 · ' + path);
          data.push(decodeBlock(path, text.slice(tag.length), size));
        }
        return new Blob(data, { type: data[0].type });
      }
      globalThis.campusAssets = { parts, read };
      loading.classList.remove('source');
      loading.textContent = '正在启动校园场景';
      launch();
    } catch (error) {
      status.textContent = error.message;
      input.disabled = false;
    }
  };
}
