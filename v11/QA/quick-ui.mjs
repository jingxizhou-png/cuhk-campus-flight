// Node 24. Run instructions are in v11/README.md. Exercise actual modules,
// decoded map pixels and pointer handlers without a GPU or network requests.
import { strict as assert } from 'node:assert';
import { readFileSync, statSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { JSDOM } from 'jsdom';
import { sources } from '../quick-render.js';

const root = new URL('../', import.meta.url);
const path = name => fileURLToPath(new URL(name, root));
const html = readFileSync(path('fly.html'), 'utf8');
const files = new Set(['fly.html', ...sources]);
function visit(name) {
  if (files.has(name)) return;
  files.add(name);
  for (const [, spec] of readFileSync(path(name), 'utf8').matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)) {
    assert.match(spec, /^\.\/[\w.-]+\.js$/, 'expected a local module, no import map or GPU dependencies');
    visit(spec.slice(2));
  }
}
visit('quick.js');
const bytes = [...files].reduce((n, f) => n + statSync(path(f)).size, 0);
assert(bytes < 3_000_000, 'quick launch should fit in 3 MB');
console.log(files.size, 'files,', bytes, 'bytes');

async function trial(missing = '') {
  const { window } = new JSDOM(html, {
    url: 'https://example.org/cuhk-campus-flight/v11/fly.html',
    runScripts: 'outside-only', pretendToBeVisual: true,
  });
  const { document } = window;
  const $ = id => document.getElementById(id);
  const world = $('world');
  let width = 1180, height = 820, nextFrame, now;
  Object.defineProperties(world, {
    clientWidth: { get: () => width }, clientHeight: { get: () => height },
  });
  const canvases = new WeakMap();
  window.HTMLCanvasElement.prototype.getContext = function (mode) {
    assert.equal(mode, '2d');
    const buffer = createCanvas(this.width, this.height);
    canvases.set(this,buffer);
    if (this === world) {
      for (const dim of ['width','height']) {
        Object.defineProperty(world,dim,{
          get: () => buffer[dim],
          set: n => {buffer[dim] = n},
        });
      }
    }
    const context = buffer.getContext(mode);
    const draw = context.drawImage.bind(context);
    context.drawImage = (img,...args) => draw(img.decoded,...args);
    return context;
  };
  window.HTMLElement.prototype.setPointerCapture = () => {};
  const pending = [];
  class Image {
    set src(src) {
      const name = src.slice(2);
      assert(sources.includes(name));
      if (name === missing) return queueMicrotask(() => this.onerror());
      pending.push(loadImage(path(name)).then(image => {
        this.decoded = image;
        this.naturalWidth = image.width;
        this.naturalHeight = image.height;
        this.onload();
      }));
    }
  }
  Object.defineProperty(globalThis,'navigator',{ configurable:true, value:{maxTouchPoints:5} });
  Object.assign(globalThis, {
    window,document,Image,Option:window.Option,addEventListener:window.addEventListener.bind(window),
    requestAnimationFrame: cb => {nextFrame=cb;return 1},
    cancelAnimationFrame: () => {nextFrame=null},
  });
  const step = n => {for(let i=0;i<n;i++) nextFrame(now+=100)};
  const pointer = (id,event,x,y,pointerId=1) => $(id)['onpointer'+event]({
    clientX:x,clientY:y,pointerId,button:0,preventDefault(){},
  });
  const route = i => {
    $('route').value=String(i);
    $('route').dispatchEvent(new window.Event('change'));
  };
  const report = console.error;
  const errors = [];
  console.error = error => errors.push(String(error));
  try {
    window.eval(document.querySelector('script').textContent);
    await import('../quick.js?test='+missing);
    await Promise.all(pending);
    await wait(0);
    if (missing) {
      assert.equal(errors.length,1);
      assert(errors[0].includes(missing));
      assert($('start').disabled && !$('retry').hidden);
      assert($('status').textContent.includes(missing));
      console.log('Missing file reported with retry after remaining assets loaded');
      return;
    }
    assert.deepEqual(errors,[]);
    assert(!$('start').disabled, $('status').textContent);
    assert($('status').textContent.includes('拖动'));
    assert.equal($('route').options.length,17);
    const ctx = canvases.get(world).getContext('2d');
    const frame = () => ctx.getImageData(0,0,world.width,world.height).data;
    const first = frame();
    assert(new Set(first).size>100);
    $('start').click();
    assert(!$('hud').hidden && $('menu').hidden);
    now=performance.now();
    const heading = $('bearing').textContent;
    const speed = Number($('speed').textContent);
    pointer('world','down',225,610);
    pointer('world','move',146,495);
    pointer('faster','down',1080,632,2);
    step(14);
    assert.notEqual(heading,$('bearing').textContent);
    assert(Number($('speed').textContent)>speed);
    const moved = frame();
    assert(first.some((pixel,i) => moved[i] !== pixel));
    pointer('world','up',146,495);
    pointer('faster','cancel',1080,632,2);
    assert(!$('faster').classList.contains('held'));
    width=820;height=1180;
    window.dispatchEvent(new window.Event('resize'));
    assert(world.width<world.height);
    $('camera').click();step(2);
    assert.equal($('camera').textContent,'机头');
    $('pause').click();
    assert(!nextFrame && !$('menu').hidden);
    $('start').click();now=performance.now();
    for(let i=0;i<14;i++)route(i);
    for(let i=14;i<17;i++){
      route(i);
      pointer('world','down',200,520);
      pointer('world','move',200,620);
      step(40);
      pointer('world','up',200,620);
      pointer('slower','down',760,1010,2);
      step(35);
      pointer('slower','up',760,1010,2);
      assert.equal($('speed').textContent,'0');
      assert.equal($('alt').textContent,'0');
      pointer('world','down',210,550);
      pointer('world','move',210,460);
      pointer('faster','down',760,940,2);
      step(48);
      pointer('world','up',210,460);
      pointer('faster','up',760,940,2);
      assert(Number($('alt').textContent)>4, 'takeoff from '+i);
    }
    window.dispatchEvent(new window.Event('pagehide'));
    assert(!nextFrame && !$('menu').hidden);
    console.log('Landscape, portrait, multi-touch, camera, pause, 17 starts, 3 landings and takeoffs passed');
  } finally { console.error = report; window.close() }
}
await trial();
await trial(sources[0]);
