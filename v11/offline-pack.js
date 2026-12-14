function decodeBlock(path, text, size) {
  let bytes;
  if (Uint8Array.fromBase64) {
    bytes = Uint8Array.fromBase64(text);
  } else {
    const binary = atob(text);
    bytes = new Uint8Array(binary.length);
    for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i);
  }
  if (bytes.length !== size) throw Error('离线数据不完整 · ' + path);
  return new Blob([bytes], { type: path.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream' });
}

// Included by build.mjs, before the bundled game. Classic scripts can read
// adjacent, trusted package files on file: without a server or a fetch().
function offlinePack(entries, inline) {
  const loading = document.getElementById('loading');
  const files = new Map();
  const parts = Object.keys(entries).filter(path => path.startsWith('map/'));
  let failed;
  if (inline) {
    document.addEventListener('DOMContentLoaded', () => {
      if (!failed && (files.size !== Object.keys(entries).length || !document.getElementById('game-end')))
        loading.textContent = '离线文件下载不完整，请重新下载或使用分包版。';
    });
  }

  // Consume each non-executable element as the HTML parser reaches it.
  // Avoid keeping the whole base64 map in the DOM until the first flight.
  function ingest(path) {
    const script = document.currentScript;
    const data = script.previousElementSibling;
    try {
      if (failed) return;
      files.set(path, decodeBlock(path, data.textContent, entries[path].size));
      loading.textContent = '正在解包离线数据　' + files.size + ' / ' + Object.keys(entries).length;
    } catch (error) {
      failed = error;
      loading.textContent = '离线文件损坏，请重新下载 · ' + path;
    } finally {
      data.remove();
      script.remove();
    }
  }

  async function read(path) {
    if (failed) throw failed;
    if (inline) {
      const blob = files.get(path);
      if (!blob) throw Error('离线文件缺少 ' + path);
      return blob;
    }
    const script = document.createElement('script');
    script.src = './data/' + path + '.js';
    try {
      await new Promise((resolve, reject) => {
        script.onload = resolve;
        script.onerror = () => reject(Error('请完整解压离线包，缺少 data/' + path + '.js'));
        document.head.appendChild(script);
      });
      return decodeBlock(path, script.payload, entries[path].size);
    } finally {
      script.payload = null;
      script.remove();
    }
  }

  return { parts: parts.map(path => entries[path]), read, ingest, get failed() { return failed; } };
}
