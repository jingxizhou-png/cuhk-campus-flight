import { readFileSync as read, writeFileSync as write, appendFileSync as append,
  readdirSync, mkdirSync, copyFileSync, statSync } from 'node:fs';
import { execFileSync as run } from 'node:child_process';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const folder = process.argv[2] === '--folder';
const reader = process.argv[2] === '--reader';
const defaultName = folder ? 'CUHK-Campus-Offline' : reader ? 'CUHK-Flight-Launcher.html' : 'CUHK Campus v11.html';
const dest = resolve(process.argv[folder || reader ? 3 : 2] || defaultName);
const out = folder ? join(dest, 'index.html') : dest;
process.chdir(dirname(fileURLToPath(import.meta.url)));
if (out === resolve('index.html')) throw Error('Choose a different output path from the source index.html');
const code = run(process.env.ESBUILD || 'esbuild', [
  'main.js', '--bundle', '--target=es2020', '--alias:three=./vendor/three',
  '--legal-comments=none', '--minify', '--charset=utf8',
], { maxBuffer: 58000000 }).toString().replace(/<\/script/gi, '<\\/script');

const html = read('index.html', 'utf8').replace(
  /url\(["']?cover\.jpg["']?\)/,
  'url("data:image/jpeg;base64,' + read('cover.jpg').toString('base64') + '")',
);
if (!html.includes('data:image/jpeg;base64,')) throw Error('Cover image was not embedded');
const start = html.indexOf('<!-- game entry -->'), end = html.lastIndexOf('</script>') + 9;
if (start === -1 || end < start) throw Error('Missing script tags');

const entries = {};
for (const dir of ['mats', 'photos']) {
  for (const name of readdirSync(dir).filter(x => x.endsWith('.jpg')).sort()) {
    const path = dir + '/' + name;
    entries[path] = { size: statSync(path).size };
  }
}
for (const part of JSON.parse(read('map/manifest.json', 'utf8'))) {
  const path = 'map/' + part.name;
  if (createHash('sha256').update(read(path)).digest('hex') !== part.sha256 ||
      statSync(path).size !== part.size) throw Error('Bad map part: ' + path);
  entries[path] = part;
}

mkdirSync(dirname(out), { recursive: true });
write(out, html.slice(0, start) + '<script>\n' + read('offline-pack.js', 'utf8'));
if (reader) {
  append(out, read('legacy-reader.js', 'utf8'));
} else {
  append(out, '\nglobalThis.campusAssets = offlinePack(' + JSON.stringify(entries) + ', ' + !folder + ');');
}
append(out, '\n</script>\n');
for (const path of reader ? [] : Object.keys(entries)) {
  const payload = read(path).toString('base64');
  if (folder) {
    const file = join(dest, 'data', path + '.js');
    mkdirSync(dirname(file), { recursive: true });
    write(file, 'document.currentScript.payload="' + payload + '";\n');
  } else {
    append(out, '<script type="application/octet-stream">' + payload +
      '</script><script>campusAssets.ingest("' + path + '");</script>\n');
  }
}
if (folder) {
  for (const file of ['CREDITS.md', 'REFERENCES.md', 'THREE-LICENSE'])
    copyFileSync(file, join(dest, file));
}
const boot = reader ? 'selectV11(' + JSON.stringify(entries) + ', () => {\n' + code + '});' :
  'if (!campusAssets.failed) {\n' + code + '}';
append(out, '<script>/* Three.js r170\n' + read('THREE-LICENSE', 'utf8') + '*/\n' +
  boot + '</script><span hidden id="game-end"></span>' + html.slice(end));
console.log(out);
