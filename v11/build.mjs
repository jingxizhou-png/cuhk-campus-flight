import { readFileSync as read, writeFileSync as write, appendFileSync as append,readdirSync } from 'node:fs';
import { execFileSync as run } from 'node:child_process';
const out = process.argv[2] || 'CUHK Campus v11.html';
const code = run(
  process.env.ESBUILD || 'esbuild',
  [
    'main.js',
    '--bundle',
    '--target=es2020',
    '--alias:three=./vendor/three',
    '--legal-comments=none',
    '--minify',
    '--charset=utf8',
  ],
  { maxBuffer: 58000000 },
)
  .toString()
  .replace(/<\/script/gi, '<\\/script');
const html = read('original.html', 'utf8').replace(
  /url\(["']?cover\.jpg["']?\)/,
  'url("data:image/jpeg;base64,' + read('cover.jpg').toString('base64') + '")',
);
if (!html.includes('data:image/jpeg;base64,')) throw Error('Cover image was not embedded');
const start = html.indexOf('<script type="importmap">'),
  end = html.lastIndexOf('</script>') + 9;
if (start === -1 || end < start) throw Error('Missing script tags');
write(out, html.slice(0, start));
for (const m of JSON.parse(read('mats/sources.json', 'utf8'))) {
  const id = m.file.replace('.jpg', '');
  append(
    out,
    '<script type="application/octet-stream" id="skin-' +
      id +
      '">' +
      read('mats/' + m.file).toString('base64') +
      '</script>\n',
  );
}
for(const name of readdirSync('photos').filter(x=>x.endsWith('.jpg')).sort()){
  append(out, '<script type="application/octet-stream" id="photo-'+name+'">'+read('photos/'+name).toString('base64')+'</script>\n');
}
const bytes = Buffer.concat(JSON.parse(read('../v12/map/manifest.json', 'utf8')).map(p => read('../v12/map/' + p.name)));
for (let off = 0; off < bytes.length; off += 1048576)
  append(
    out,
    '<script type="application/octet-stream" class="tilepack">' +
      bytes.subarray(off, off + 1048576).toString('base64') +
      '</script>\n',
  );
append(
  out,
  '<script>/* Three.js r170\n' +
    read('THREE-LICENSE', 'utf8') +
    '*/\n' +
    code +
    '</script>' +
    html.slice(end),
);
