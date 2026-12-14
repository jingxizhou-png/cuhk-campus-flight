// node --experimental-vm-modules --test v11/QA/offline.test.mjs
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { resolveObjectURL } from 'node:buffer';
import { test } from 'node:test';
import vm from 'node:vm';
import { survey } from '../stream.js';

const root = new URL('../', import.meta.url);
const text = name => readFileSync(new URL(name, root), 'utf8');
const part = (name, content) => ({
  name, size: content.length, sha256: createHash('sha256').update(content).digest('hex'),
});
const parts = [part('00.bin', 'data'), part('01.bin', 'test')];

test('offline survey never fetches, preserves ordering, detects missing and corrupt bytes', async t => {
  const read = t.mock.fn(async name => new Blob([name.endsWith('00.bin') ? 'data' : 'test']));
  globalThis.campusAssets = { parts, read };
  t.after(() => { delete globalThis.campusAssets; });
  const network = t.mock.method(globalThis, 'fetch', () => assert.fail('attempted network access'));
  const progress = [];
  const map = await survey(n => progress.push(n));
  assert.equal(await map.text(), 'datatest');
  assert.deepEqual(progress, [.425, .85]);
  assert.equal(network.mock.callCount(), 0);
  globalThis.campusAssets.read = async () => new Blob(['abc']);
  await assert.rejects(survey(() => {}), /不完整.*00.bin/);
  globalThis.campusAssets.read = async () => new Blob(['abcd']);
  await assert.rejects(survey(() => {}), /校验失败.*00.bin/);
});

test('online resume retains the partial bytes, even if another part finishes first', async t => {
  let tries = 0;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url.endsWith('manifest.json')) return Response.json(parts);
    if (url.endsWith('01.bin')) return new Response('test');
    if (!tries++) return new Response('da');
    assert.equal(options.headers.Range, 'bytes=2-');
    return new Response('ta', { status: 206, headers: { 'Content-Range': 'bytes 2-3/4' } });
  });
  const map = await survey(() => {});
  assert.equal(await map.text(), 'datatest');
  assert.equal(tries, 2);
});

test('both offline package layouts decode data and release their temporary scripts', async () => {
  let removed = 0;
  const element = () => ({ remove() { removed++; } });
  const document = {
    getElementById: () => ({}), addEventListener() {},
    createElement: element,
    head: { appendChild(script) {
      assert.equal(script.src, './data/map/00.bin.js');
      script.payload = 'ZGF0YQ==';
      script.onload();
    } },
    currentScript: { ...element(), previousElementSibling: { ...element(), textContent: 'ZGF0YQ==' } },
  };
  const pack = vm.runInNewContext(text('offline-pack.js') + '\nofflinePack', { document, Blob, atob });
  const entry = { 'map/00.bin': parts[0] };
  const inline = pack(entry, true);
  inline.ingest('map/00.bin');
  assert.equal(await (await inline.read('map/00.bin')).text(), 'data');
  assert.equal(await (await pack(entry, false).read('map/00.bin')).text(), 'data');
  assert.equal(removed, 3);
});

test('local checkout resolves and links the actual module graph without HTTP', async () => {
  const paths = ['.', 'vendor/three', 'vendor/three/addons/controls', 'vendor/three/addons/utils', 'map'];
  const files = paths.flatMap(dir => readdirSync(new URL(dir + '/', root))
    .map(name => dir === '.' ? name : dir + '/' + name)
    .filter(name => /\.(js|bin|json)$/.test(name))
    .map(name => ({
      webkitRelativePath: 'v11/' + name, size: statSync(new URL(name, root)).size,
      text: async () => text(name),
    })));
  const input = { files: [], webkitdirectory: true }, status = {};
  const loading = { classList: { add() {} }, querySelector: sel => sel === 'input' ? input : status };
  const ctx = { document: { getElementById: () => loading }, URL, Blob };
  const modules = new Map();
  function getModule(id) {
    if (!modules.has(id)) modules.set(id, (async () => {
      assert.ok(id.startsWith('blob:'), 'unresolved import ' + id);
      return new vm.SourceTextModule(await resolveObjectURL(id).text(), { identifier: id });
    })());
    return modules.get(id);
  }
  let linked = false;
  vm.runInNewContext(text('local-source.js'), ctx, {
    async importModuleDynamically(entry) {
      const main = await getModule(entry);
      await main.link(getModule);
      linked = true;
      return import('node:assert'); // Test linking without creating a GPU context.
    },
  });
  input.files = files.filter(f => !f.webkitRelativePath.endsWith('00.bin'));
  await input.onchange();
  assert.match(status.textContent, /00.bin/);
  input.files = files;
  await input.onchange();
  assert.ok(linked, status.textContent);
  assert.equal(ctx.campusAssets.parts.length, 24);
  assert.throws(() => ctx.campusAssets.read('main.js'));
  for (const url of modules.keys()) assert.equal(resolveObjectURL(url), undefined);
});

test('a truncated single file leaves a useful message instead of an endless spinner', () => {
  const loading = {};
  let finished;
  const document = {
    getElementById: id => id === 'loading' ? loading : null,
    addEventListener(type, callback) {
      assert.equal(type, 'DOMContentLoaded');
      finished = callback;
    },
  };
  const pack = vm.runInNewContext(text('offline-pack.js') + '\nofflinePack', { document });
  pack({ 'map/00.bin': parts[0] }, true);
  finished();
  assert.match(loading.textContent, /下载不完整/);
});

test('launcher rejects incomplete releases and reads the archived v11 data without executing it',
  { skip: !process.env.CUHK_V11_ORIGINAL && 'set CUHK_V11_ORIGINAL to the original release HTML' },
  async () => {
    const { openAsBlob } = await import('node:fs');
    const original = await openAsBlob(process.env.CUHK_V11_ORIGINAL);
    const input = { files: [original.slice(0, 1024)] }, status = {};
    const loading = { classList: { add() {}, remove() {} }, querySelector: sel => sel === 'input' ? input : status };
    const ctx = { document: { getElementById: () => loading }, Blob, atob };
    const select = vm.runInNewContext(text('offline-pack.js') + '\n' + text('legacy-reader.js') + '\nselectV11', ctx);
    const entries = {}, expected = new Map();
    const digests = new Map(JSON.parse(text('QA/materials.json')).map(o => [o.file, o.sha256]));
    for (const dir of ['mats', 'photos']) {
      for (const file of readdirSync(new URL(dir + '/', root)).filter(f => f.endsWith('.jpg')).sort()) {
        const path = dir + '/' + file;
        entries[path] = { size: statSync(new URL(path, root)).size };
        expected.set(path, digests.get(file));
      }
    }
    for (const part of JSON.parse(text('map/manifest.json'))) {
      entries['map/' + part.name] = part;
      expected.set('map/' + part.name, part.sha256);
    }
    let starts = 0;
    select(entries, () => { starts++; });
    await input.onchange();
    assert.equal(starts, 0);
    assert.match(status.textContent, /大小不符/);
    input.files = [original];
    await input.onchange();
    assert.equal(starts, 1, status.textContent);
    assert.equal(expected.size, 50);
    for (const [path, hash] of expected) {
      const file = await ctx.campusAssets.read(path);
      assert.equal(file.size, entries[path].size, path);
      assert.equal(createHash('sha256').update(new Uint8Array(await file.arrayBuffer())).digest('hex'), hash, path);
    }
  });
