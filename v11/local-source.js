// Only run when the modular source page is opened directly from disk.
// The user explicitly selects their trusted checkout. Read only dependencies
// of main.js and the assets the game requests, never upload the directory.
(() => {
  const loading = document.getElementById('loading');
  loading.classList.add('source');
  loading.innerHTML = `
    <strong>飞越中大 · 本地源码</strong>
    <p>请选择刚解压的 <b>v11</b> 文件夹，允许浏览器读取其中的地图并运行游戏代码。仅选择可信的项目目录，文件只在本机使用。</p>
    <label>选择并运行 v11 文件夹<input type="file" webkitdirectory multiple></label>
    <p role="status"></p>
    <details><summary>也可以用本地服务器打开</summary>
      <p>在 v11 目录执行以下命令，再打开 <a href="http://127.0.0.1:8080/">本地游戏</a>。</p>
      <code>python3 -m http.server 8080 --bind 127.0.0.1</code>
    </details>`;
  const input = loading.querySelector('input');
  const status = loading.querySelector('[role=status]');
  if (!('webkitdirectory' in input)) input.parentElement.hidden = true;

  input.onchange = async () => {
    if (!input.files.length) return;
    input.disabled = true;
    status.textContent = '正在检查本地游戏文件…';
    const files = new Map();
    for (const file of input.files) {
      const name = file.webkitRelativePath.split('/').slice(1).join('/');
      if (/^(?:[\w-]+\.js|vendor\/three\/[\w./-]+\.js|map\/(?:manifest\.json|\d+\.bin)|(?:photos|mats)\/[\w-]+\.jpg)$/.test(name))
        files.set(name, file);
    }
    input.value = '';
    const read = (path) => {
      const file = files.get(path);
      if (!file) throw Error('缺少 ' + path + '，请重新选择包含 main.js 的 v11 文件夹。');
      return file;
    };
    const urls = new Map(), visiting = new Set();
    // Blob modules have no relative base URL. Resolve the source tree's
    // static imports first, sharing one URL per module (especially Three.js).
    async function moduleURL(path) {
      if (urls.has(path)) return urls.get(path);
      if (visiting.has(path)) throw Error('模块存在循环依赖，请使用下方的本地服务器。');
      visiting.add(path);
      const source = await read(path).text();
      const pattern = /\bfrom\s*(['"])(\.\/[\w-]+\.js|three(?:\/addons\/[\w/-]+\.js)?)\1/g;
      const imports = new Map();
      for (const [, , spec] of source.matchAll(pattern)) {
        const dep = spec === 'three' ? 'vendor/three/three.module.js' :
          spec.startsWith('three/') ? 'vendor/' + spec : spec.slice(2);
        imports.set(spec, await moduleURL(dep));
      }
      const code = source.replace(pattern, (_, quote, spec) => 'from ' + quote + imports.get(spec) + quote);
      const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }));
      urls.set(path, url);
      visiting.delete(path);
      return url;
    }
    try {
      const parts = JSON.parse(await read('map/manifest.json').text());
      for (const part of parts) {
        if (read('map/' + part.name).size !== part.size) throw Error('请重新解压地图文件 ' + part.name);
      }
      const entry = await moduleURL('main.js');
      globalThis.campusAssets = { read, parts };
      for (const name of files.keys()) if (name.endsWith('.js')) files.delete(name);
      status.textContent = '正在启动校园场景…';
      await import(entry);
    } catch (error) {
      status.textContent = '启动失败 · ' + error.message;
      input.value = '';
      input.disabled = false;
    } finally {
      for (const url of urls.values()) URL.revokeObjectURL(url);
    }
  };
})();
