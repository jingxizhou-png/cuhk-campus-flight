import {streaming} from './hd-files.js';
import {streamEarth} from './hd-earth.js';
import {survey} from './stream.js';
import {woodlandGLSL, woodlandUniforms} from './woodland12.js';
import {harborClip12} from './harbor12.js';
import {meiClip12} from './mei12.js';
import {sportsClip12} from './sports12.js';
import {engineeringClip11} from './engineering11.js';
import {medClip11} from './med11.js';
import {scienceClip10} from './science10.js';
import {towerClip10} from './tower10.js';
import {mallClip10} from './mall10.js';
import {roadClip10,roadShadow10} from './roads10.js';
import {photosReady} from './photo10.js';
import { loadSurfaces, detail9, stoneMaps } from './skin9.js';
import * as T from 'three';
import { northClip8 } from './north8.js';
import { eastClip8 } from './east8.js';
import { westClip8 } from './west8.js';
import { cwClip } from './cwchu.js';
import { treeClip } from './trees.js';
import { towerClip } from './towers.js';
import { tiles } from './tiles.js';

// Read only the image header. The survey's texture atlases vary from 64 × 64
// to 2048 × 2048, and many are rectangular. Byte length is a poor proxy for
// either the amount of detail or the cost of uploading a mip chain.
function imageSize(data, start, length) {
  const header = new DataView(data.buffer, data.byteOffset + start, length);
  if (header.getUint8(0) === 137) return [header.getUint32(16), header.getUint32(20)];
  for (let p = 2; p + 9 < length && header.getUint8(p) === 255; ) {
    const tag = header.getUint8(p + 1);
    if (tag >= 0xc0 && tag <= 0xc3) return [header.getUint16(p + 7), header.getUint16(p + 5)];
    p += 2 + header.getUint16(p + 2);
  }
  return [1024, 1024];
}

function tileGeometry(data, r) {
    const [,,,,count,indices,wide,X,Y,Z,sx,sy,szv]=r;
    const point = new Uint16Array(data, 0, count * 3);
    const pos = new Float32Array(point.length);
    for (let i = 0; i < point.length; i += 3) {
      pos[i] = X + (sx * point[i]) / 65535;
      pos[i + 1] = Y + (sy * point[i + 1]) / 65535;
      pos[i + 2] = Z + (szv * point[i + 2]) / 65535;
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    const texOff = count * 6,
      idxOff = texOff + (wide ? 8 : 4) * count;
    const uv = wide
      ? new Float32Array(data.slice(texOff, idxOff))
      : new Uint16Array(data, texOff, count * 2);
    g.setAttribute('uv', new T.BufferAttribute(uv, 2, !wide));
    const idx =
      count > 65535 ? new Uint32Array(data.slice(idxOff)) : new Uint16Array(data, idxOff, indices);
    g.setIndex(new T.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
}

function tileMaterial(tour, cast, distant = false) {
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false });
    mat.vertexColors = !!distant;
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, stoneMaps, woodlandUniforms);
      if (distant) shader.uniforms.hdOverview = { value: distant };
      shader.uniforms.scenic = tour;
      shader.uniforms.flyShadow = cast;
      shader.vertexShader =
        'varying vec3 surveyPosition;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nsurveyPosition=position;',
        );

      shader.fragmentShader =
        (distant ? 'uniform sampler2D hdOverview;\n' : '') +
        woodlandGLSL + detail9 +
        'varying vec3 surveyPosition; uniform bool scenic; uniform vec4 flyShadow;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
    vec3 p=surveyPosition;
    ${harborClip12}
    ${meiClip12}
    ${sportsClip12}
    ${engineeringClip11}
    ${medClip11}
    ${mallClip10}
    ${towerClip10}
    ${scienceClip10}
    ${roadClip10}
    ${northClip8}
    ${eastClip8}
    ${westClip8}
    ${cwClip}
    if(p.y>60.77 && p.y<65.21 && p.x>543.5 && p.x<551.2 && p.z>120.63 && p.z<127.33)discard;
    ${treeClip}
    ${towerClip}
    // Isolate the original low fidelity surfaces under the rebuilt landmarks.
    if(p.y>5.64 && p.y<11.65 && distance(p.xz,vec2(453.96,381.55))<3.68) discard;
    if(abs(p.x - (450.76 + .207 * (p.z-361.14))) < 1.16 && abs(p.z - 361.14) < 5.15 && p.y<5.2) discard;
    if(abs(p.x-47.67)<1.78 && abs(p.z-1.23)<3.78 && p.y>100.83 && p.y<105.5) discard;
    #ifdef USE_COLOR
      // Preserve fine roof and canopy detail between distant vertices.
      vec3 albedo=sRGBTransferEOTF(vec4(vColor,1.)).rgb;
      vec2 siteUV=(p.xz+vec2(800.,1024.))/2048.;
      vec3 overhead=texture2D(hdOverview,siteUV).rgb;
      vec3 normalLOD=normalize(cross(dFdx(p),dFdy(p)));
      float roof=smoothstep(.23,.83,abs(normalLOD.y));
      float same=1.-smoothstep(.18,.73,length(albedo-overhead));
      if (dot(overhead,overhead)>.0002)
        albedo=mix(albedo,overhead,(.24+.59*roof)*(.48+.52*same));
      diffuseColor.rgb=albedo;
    #elif defined(USE_MAP)
      // Keep perspective foreshortening and anisotropy. A modest sub-mip bias
      // retains mortar and cornices without pushing foliage to mip zero.
      vec2 gx = dFdx(vMapUv), gy = dFdy(vMapUv);
      diffuseColor *= textureGrad(map, vMapUv, gx*.83, gy*.83);
    #endif
    // Project the glider silhouette onto the actual survey surface along
    // the same direction as its sunlight, softening it with height.
    if(scenic && flyShadow.y>p.y){
      float h=flyShadow.y-p.y;
      vec2 offset=p.xz-flyShadow.xz+h*vec2(.825,.525);
      if(dot(offset,offset)<81.){
        vec2 lateral=vec2(cos(flyShadow.w),sin(flyShadow.w));
        vec2 q=vec2(dot(offset,lateral),dot(offset,vec2(-lateral.y,lateral.x)));
        vec2 spans=abs(q)-vec2(5.68,.55-.051*abs(q.x));
        float mask=min(max(spans.x,spans.y),length(q/vec2(.435,3.04))*.49-.49);
        vec2 tail=abs(q-vec2(0,2.83))-vec2(1.68,.37);
        mask=min(mask,max(tail.x,tail.y));
        float blur=.08+.006*h;
        diffuseColor.rgb*=1.-.46*(1.-smoothstep(-blur,blur,mask))*(1.-smoothstep(38.,154.,h));
      }
    }
    vec3 c=diffuseColor.rgb;
    vec3 plane=normalize(cross(dFdx(p),dFdy(p)));
    float wall=(1.-smoothstep(.14,.45,abs(plane.y))) * smoothstep(.065,.28,c.r);
    wall*=1.-smoothstep(.02,.086,c.g-c.r);
    #ifdef USE_MAP
    // Recover small edges from the original linearised survey texture. Fade
    // the filter when the pixel footprint spans multiple source samples.
    if(wall>.025 && distance(cameraPosition,p)<285.){
      vec2 dx=vec2(1./float(textureSize(map,0).x),0.);
      vec2 dy=vec2(0.,1./float(textureSize(map,0).y));
      vec3 neighbours=(texture(map,vMapUv+dx).rgb+texture(map,vMapUv-dx).rgb+
                       texture(map,vMapUv+dy).rgb+texture(map,vMapUv-dy).rgb)*.25;
      vec3 limit=.018+c*.072;
      c+=clamp(c-neighbours,-limit,limit)*wall*.91*(1.-smoothstep(110.,285.,distance(cameraPosition,p)));
    }
    #endif
    c=canopy12(c,p);
    diffuseColor.rgb=c;
    c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,1.14);
    if (!scenic) diffuseColor.rgb=clamp(c*1.046-vec3(.012,.014,.017),0.,1.);
   `,
        );
      if (distant) shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', '');
    };
    return mat;
}

// The local coordinate system is east/up/south, in metres with the
// University's map pin for the University Library as the horizontal origin.
// Each texture is the original image stored in the LandsD b3dm, including
// the UV mapping and baked colours of the aerial survey.
async function binary(progress) {
  const packs = document.querySelectorAll('script.tilepack');
  if (!packs.length) return survey(progress);
  const last = tiles.at(-1),
    data = new Uint8Array(last[1] + last[2] + last[3]);
  let n = 0;
  for (const e of packs) {
    const p = e.textContent;
    if (Uint8Array.fromBase64) {
      const a = Uint8Array.fromBase64(p);
      data.set(a, n);
      n += a.length;
    } else {
      const a = atob(p);
      for (let i = 0; i < a.length; i++) data[n++] = a.charCodeAt(i);
    }
    e.remove();
  }
  return data;
}
export async function loadEarth(scene, notify, redraw) {
  if (streaming) return streamEarth(scene, notify, redraw, {
    tileGeometry, tileMaterial, imageSize, loadSurfaces, photosReady, cast: roadShadow10,
  });
  const [raw] = await Promise.all([binary(notify), loadSurfaces(), photosReady()]);
  const tour = { value: false };
  const cast = roadShadow10;
  const records = [];
  let progress = 0;
  const group = new T.Group();
  group.userData.surveyBase = true;
  scene.add(group);
  async function mesh(r) {
    const [name, off, sz, bytes, count, indices, wide, X, Y, Z, sx, sy, szv] = r;
    const stream = new Blob([raw.subarray(off, off + sz)])
      .stream()
      .pipeThrough(new DecompressionStream('deflate'));
    const data = await new Response(stream).arrayBuffer();
    const g = tileGeometry(data, r);
    const mat = tileMaterial(tour, cast);
    const obj = new T.Mesh(g, mat);
    obj.visible = false;
    obj.name = name;
    group.add(obj);
    const [width, height] = imageSize(raw, off + sz, bytes);
    records.push({
      name,
      off: off + sz,
      len: bytes,
      width,
      height,
      obj,
      b: g.boundingSphere,
      lod: 0,
      want: 0,
      loading: false,
    });
    const ratio = ++progress / tiles.length;
    notify(.85 + .15 * ratio, '正在构建三维校园　' + Math.floor(100 * ratio) + '%');
  }
  for (let i = 0; i < tiles.length; i += 22) await Promise.all(tiles.slice(i, i + 22).map(mesh));
  const ray = new T.Raycaster(),
    down = new T.Vector3(0, -1, 0);
  function height(x, z) {
    ray.set(new T.Vector3(x, 400, z), down);
    return ray.intersectObjects(group.children, false)[0]?.point.y ?? 90;
  }
  let quality = false,
    renderHeight = 0;
  let active = 0,
    queue = [],
    suspended = false,
    failed = 0;
  async function texture(t) {
    const lv = t.want;
    t.loading = true;
    active++;
    try {
      const bytes = raw.subarray(t.off, t.off + t.len);
      const png = bytes[0] === 137;
      // Reuse the encoded bytes across LOD changes. Rebuilding a Blob on each
      // turn can exhaust the browser's quota before collection runs.
      const blob = (t.blob ??= new Blob([bytes], { type: png ? 'image/png' : 'image/jpeg' }));
      const opts = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
      if (lv < t.width) {
        opts.resizeWidth = lv;
        opts.resizeHeight = Math.round((t.height * lv) / t.width);
        opts.resizeQuality = 'high';
      }
      let bitmap;
      try {
        bitmap = await createImageBitmap(blob, opts);
      } catch (error) {
        // The <img> path uses a separate decode pipeline on WebKit.
        const img = new Image(),
          url = URL.createObjectURL(blob);
        try {
          img.src = url;
          await img.decode();
          const tile = document.createElement('canvas');
          tile.width = opts.resizeWidth || t.width;
          tile.height = opts.resizeHeight || t.height;
          const ctx = tile.getContext('2d');
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, 0, 0, tile.width, tile.height);
          bitmap = tile;
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      if (suspended || !t.want || (t.lod && t.want !== lv && (lv < t.lod || t.want < t.lod))) {
        bitmap.close?.();
        return;
      }
      const tex = new T.Texture(bitmap);
      tex.flipY = false;
      tex.colorSpace = T.SRGBColorSpace;
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.anisotropy = lv >= 512 ? 16 : 6;
      tex.onUpdate = texture => {
        texture.image.close?.();
        texture.onUpdate = null;
      };
      tex.needsUpdate = true;
      const m = t.obj.material;
      if (m.map) {
        m.map.image.close?.();
        m.map.dispose();
      } else m.needsUpdate = true;
      m.map = tex;
      t.obj.visible = true;
      t.lod = lv;
      redraw();
    } catch (error) {
      failed++;
      console.warn('Texture', t.name, error.message);
      t.error = true;
    } finally {
      active--;
      t.loading = false;
      if (!suspended && t.want && t.lod !== t.want && !t.error) queue.push(t);
      pump();
    }
  }
  function release(t) {
    if (t.lod) {
      const m = t.obj.material;
      m.map.image.close?.();
      m.map.dispose();
      m.map = null;
      t.lod = 0;
      t.obj.visible = false;
    }
  }
  function pump() {
    while (!suspended && active < 6 && queue.length) {
      const t = queue.shift();
      if (!t.loading && t.want && !t.error && t.lod !== t.want) texture(t);
    }
  }
  const frustum = new T.Frustum(),
    nextFrustum = new T.Frustum(),
    margin = new T.Frustum(),
    mat = new T.Matrix4(),
    mobile = matchMedia('(pointer:coarse)').matches;
  // Reserve coverage for the entire view, then spend remaining pixels where
  // they resolve the most detail. Include a guard band and the upcoming shot
  // to keep the edge of the survey filled during orbit and camera panning.
  function tourFocus(camera, centre, distance, ahead) {
    mat.copy(camera.projectionMatrix);
    mat.elements[0] *= 0.69;
    mat.elements[5] *= 0.8;
    margin.setFromProjectionMatrix(mat.multiply(camera.matrixWorldInverse));
    for (const plane of margin.planes) plane.constant += 12;
    if (ahead) {
      nextFrustum.setFromProjectionMatrix(
        mat.multiplyMatrices(ahead.projectionMatrix, ahead.matrixWorldInverse),
      );
    }
    const projectedHeight = Math.min(
      quality ? 3456 : mobile ? 1460 : 2200,
      (renderHeight || innerHeight * devicePixelRatio) * (quality ? 1.19 : 1),
    );
    const centreRadiusSq = Math.max(30, distance * 0.31) ** 2;
    const pixels = (cam, b) =>
      (projectedHeight * cam.projectionMatrix.elements[5] * b.radius) /
      Math.max(1, cam.position.distanceTo(b.center) - 0.35 * b.radius);
    const visible = [],
      steps = [];
    let budget = (mobile ? (quality ? 80 : 38) : quality ? 348 : 154) * 1024 * 1024;
    for (const t of records) {
      const b = t.b;
      const here = frustum.intersectsSphere(b);
      const near = camera.position.distanceTo(b.center)-b.radius;
      const future = ahead && nextFrustum.intersectsSphere(b);
      if (!here && !future && !margin.intersectsSphere(b)) {
        // Keep a small resident survey for immediate views during hard turns.
        const warm = mobile ? 64 : near < 52 ? 1024 : near < 106 ? 512 : near < 170 ? 256 : 64;
        t.priority = warm>64?3.5:5;
        t.want = Math.min(t.width, warm, (warm * t.width) / t.height);
        budget -= (t.want * t.want * t.height) / t.width;
        visible.push(t);
        continue;
      }
      const areaScale = Math.sqrt(t.height / t.width);
      const onAxis = 1.02 + .68 / (1 + b.center.distanceToSquared(centre) / centreRadiusSq);
      const extent = Math.max(
        (here ? onAxis : 0.66) * pixels(camera, b),
        future ? 1.03 * pixels(ahead, b) : 0,
      );
      t.priority = (here ? 0 : future ? 2 : 3) + 1 / (1 + extent);
      const previous = t.want;
      // Never replace a nearby wall with the 64/128px overview during a turn.
      const reserve = mobile ? 128 : near < 85 ? 2048 : near < 158 ? 512 : here || future ? 256 : 128;
      t.want = Math.min(t.width, reserve, (reserve * t.width) / t.height);
      budget -= (t.want * areaScale) ** 2;
      visible.push(t);
      for (let w = t.want * 2; w <= t.width; w *= 2) {
        // A small hysteresis band avoids repeatedly decoding the same level
        // when two buildings are barely changing order on screen.
        const weight =
          (((here || future) && near < 77 ? 2.25 : 1) *
            extent *
            (previous >= w ? 1.24 : 1)) /
          (w * areaScale);
        if (weight < 0.22) break;
        steps.push({ t, w, weight, cost: 0.75 * (w * areaScale) ** 2 });
      }
    }
    steps.sort((a, b) => b.weight - a.weight);
    for (const step of steps) {
      if (step.cost > budget || step.w !== step.t.want * 2) continue;
      step.t.want = step.w;
      budget -= step.cost;
    }
    queue = visible.filter((t) => !t.loading && !t.error && t.lod !== t.want);
    queue.sort((a, b) => a.priority - b.priority + Number(!!a.lod) - Number(!!b.lod));
    pump();
  }
  function focus(camera, centre, distance, air = false, ahead = null) {
    suspended = false;
    tour.value = air === 'tour';
    frustum.setFromProjectionMatrix(
      mat.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    queue = [];
    if (air === 'tour') return tourFocus(camera, centre, distance, ahead);
    const visible = [];
    for (const t of records) {
      const b = t.b;
      const show = frustum.intersectsSphere(b);
      t.priority = Math.max(0, b.center.distanceTo(centre) - b.radius);
      t.importance = b.radius / Math.max(1, b.center.distanceTo(camera.position));
      if (!show && !(air && t.priority < 148)) {
        t.want = 0;
        if (t.priority > (air ? 235 : distance * 1.1 + 240)) release(t);
        continue;
      }
      visible.push(t);
    }
    visible.sort((a, b) => a.priority - b.priority);
    let budget = mobile ? 46 : (quality ? 292 : 140);
    for (const t of visible) {
      if (air) {
        // Warm adjacent tiles before the camera turns. Keep texture tiers stable at the boundary.
        const d = t.priority;
        const res =
          t.len < 32000
            ? 1024
            : d < (t.lod === t.width ? 104 : 85) && !mobile
              ? 1024
              : d < (t.lod === 512 ? 190 : 165)
                ? 512
                : d < 360
                  ? 256
                  : 128;
        t.want = res === 1024 ? t.width : Math.min(res, t.width);
        if (!t.error && !t.loading && t.lod !== t.want) queue.push(t);
        continue;
      }
      const high = t.importance > 0.061 || t.priority < distance * 0.42;
      // Reserve decoded pixels for the rest of the campus when viewing the whole survey.
      if (distance > 1030 && t.len >= 32000) {
        const level = mobile ? 256 : budget > 0.95 && t.b.radius > 25 ? 1024 : budget > 0.35 ? 512 : 256;
        budget -= (level / 1024) ** 2;
        t.want = Math.min(level, t.width);
        if (!t.error && !t.loading && t.lod !== t.want) queue.push(t);
        continue;
      }
      const near = camera.position.distanceTo(t.b.center) - t.b.radius;
      let l = !mobile && near < 100 || high && budget > 1 ? 1024 : near < 180 || t.importance > 0.034 && budget > 0.26 ? 512 : 256;
      if (t.len < 32000) l = 1024;
      budget -= t.len < 32000 ? 0.02 : (l / 1024) ** 2;
      t.want = l === 1024 ? t.width : Math.min(l, t.width);
      if (!t.error && !t.loading && t.lod !== t.want) queue.push(t);
    }
    // Load the camera centre first. The outermost tiles are progressively refined.
    queue.sort((a, b) => a.priority - b.priority + ((a.lod ? 1 : 0) - (b.lod ? 1 : 0)) * 250);
    pump();
  }
  return {
    height,
    high(res, px = 0) {
      renderHeight = px;
      quality = res;
    },
    aircraft(p) {
      if (p) cast.value.set(p.x, p.y, p.z, p.yaw);
      else cast.value.y = -100;
    },
    group,
    focus,
    pick(camera, x, y) {
      ray.setFromCamera(new T.Vector2((x / innerWidth) * 2 - 1, 1 - (2 * y) / innerHeight), camera);
      return ray.intersectObjects(group.children, false)[0]?.point;
    },
    suspend() {
      suspended = true;
      queue = [];
      for (const t of records) {
        t.want = 0;
        release(t);
      }
    },
    stats: () => ({
      active,
      pending: queue.length,
      failed,
      visible: records.filter((t) => t.obj.visible).length,
    }),
  };
}
