import * as T from 'three';

import { streaming, prepareMaterials } from './hd-files.js';
export const surfaceNames = ['sky0','sky1','sky2'];
export const stoneMaps = Object.fromEntries(surfaceNames.map((n) => ['u9' + n, { value: null }]));
let ready;
async function readMap(name) {
  const embedded = document.getElementById('skin-' + name);
  let blob;
  if (embedded && !streaming) {
    const s = embedded.textContent;
    const bytes = Uint8Array.fromBase64
      ? Uint8Array.fromBase64(s)
      : Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
    blob = new Blob([bytes], { type: 'image/jpeg' });
    embedded.remove();
  } else if (streaming) {
    blob = (await prepareMaterials())(name+'.jpg').blob;
  } else if (globalThis.campusAssets) {
    blob = await campusAssets.read('mats/' + name + '.jpg');
  } else {
    const response = await fetch('./mats/' + name + '.jpg');
    if (!response.ok) throw new Error(name + ' material missing');
    blob = await response.blob();
  }
  let image;
  if (streaming) {
    const url=URL.createObjectURL(blob);
    try {
      image=new Image();
      image.src=url;
      await image.decode();
    } finally { URL.revokeObjectURL(url); }
  } else image = await createImageBitmap(blob, {
    imageOrientation: 'flipY',
    colorSpaceConversion: 'none',
    premultiplyAlpha: 'none',
  });
  const size=streaming ? 1024 : 4096;
  if (image.width !== size || image.height !== size) throw new Error(name + ' size mismatch');
  const tex = new T.Texture(image);
  tex.name = 'CUHK / ' + name + ' ' + size;
  tex.flipY = !!streaming;
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.generateMipmaps = true;
  tex.minFilter = T.LinearMipMapLinearFilter;
  tex.magFilter = T.LinearFilter;
  tex.anisotropy = 16;
  // The raw RGB encodes relative reflectance or a tangent-space normal.
  tex.colorSpace = T.NoColorSpace;
  tex.needsUpdate = true;
  stoneMaps['u9' + name].value = tex;
}
export function loadSurfaces() {
  return (ready ??= (async () => {
    for (let i = 0; i < surfaceNames.length; i += 2)
      await Promise.all(surfaceNames.slice(i, i + 2).map(readMap));
  })());
}

export const detail9 = /*glsl*/ `
uniform sampler2D u9sky0,u9sky1,u9sky2;
// Twelve local environment probes, four 90 degree sectors per row. Standard
// cube orientation. Clamp to the interior of each sector at tile boundaries.
vec3 pane9(vec3 c,vec3 p,vec3 n,float index,float factor){
 vec3 v=normalize(p-cameraPosition);
 vec3 r=reflect(v,n);
 if(abs(n.y)>.73)return c;
 vec3 m=abs(r);
 float w=max(.00001,max(m.x,m.z));
 float col=m.z>m.x?(r.z<0.?0.:2.):(r.x>0.?1.:3.);
 vec2 uv=vec2(m.z>m.x?-r.x*sign(r.z):r.z*sign(r.x),r.y)/w;
 uv=vec2(col,3.-mod(index,4.))+.5+clamp(uv,-.99,.99)*.493;
 float lod=clamp(log2(max(1.,length(p-cameraPosition)*.036)),.33,2.6);
 vec3 src=index<4.?textureLod(u9sky0,uv*.25,lod).rgb:
 (index<8.?textureLod(u9sky1,uv*.25,lod).rgb:textureLod(u9sky2,uv*.25,lod).rgb);
 vec3 linear=pow(max(src,vec3(.002)),vec3(2.18));
 linear=mix(linear,vec3(.41,.56,.72),smoothstep(.59,.81,r.y));
 linear=mix(linear,vec3(.055,.069,.05),smoothstep(.55,.80,-r.y));
 float fres=1.-abs(dot(v,n));
 return mix(c,linear*vec3(.69,.85,.97),(.225+.43*fres*fres)*factor);
}
// Keep the original building colours. Site photos are separate projections.
vec3 relief9(vec3 c,vec3 p,vec3 n,float kind,float power){return c;}
`;
export function paper9(mat){return mat;}
