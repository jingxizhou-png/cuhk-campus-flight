import * as T from 'three';
import { streaming, prepareMaterials } from './hd-files.js';
const files = new Map();
// Limit simultaneous full-resolution decodes. The largest photo alone is
// 64 megapixels, even though only a small region is used by the GPU.
const lanes = [Promise.resolve(), Promise.resolve()];
async function decodePhoto(tex, name, crop) {
  const im = tex.image;
  const plate=streaming ? (await prepareMaterials())(name) : null;
  const data = document.getElementById('photo-' + name);
  const url = data ? 'data:image/jpeg;base64,' + data.textContent : plate ? URL.createObjectURL(plate.blob) : globalThis.campusAssets
    ? URL.createObjectURL(await campusAssets.read('photos/' + name))
    : './photos/' + name;
  try {
    im.src = url;
    if (data) data.remove();
    await im.decode();
    if (crop && !plate) {
      const [x, y, w, h] = crop;
      const region = document.createElement('canvas');
      region.width = w;
      region.height = h;
      region.getContext('2d', { alpha: false }).drawImage(im, x, y, w, h, 0, 0, w, h);
      tex.image = region;
    }
    if (plate?.detail) tex.userData.detail=plate.detail;
    tex.userData.originalSize.set(plate?.width ?? tex.image.width, plate?.height ?? tex.image.height);
    tex.needsUpdate = true;
  } catch (error) {
    throw Error('建筑照片加载失败 · ' + name, { cause: error });
  } finally {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
  }
}
export function sitePhoto(name, crop) {
  if (files.has(name)) return files.get(name);
  const tex = new T.Texture(new Image());
  tex.userData.originalSize = new T.Vector2(1, 1);
  tex.colorSpace = T.SRGBColorSpace;
  tex.name = name;
  tex.anisotropy = 16;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  const lane = files.size % lanes.length;
  lanes[lane] = lanes[lane].then(() => decodePhoto(tex, name, crop));
  files.set(name, tex);
  return tex;
}
export function photosReady() { return Promise.all(lanes); }
// Project the image plane onto each side of a building using homogeneous
// coordinates. Dividing AFTER interpolation keeps lines straight through
// the shared diagonal even for strongly converging source photographs.
export function weights(q){
  const [[a,b],[c,d],[e,f],[g,h]]=q;
  const dx=c-e,dy=d-f,rx=g-e,ry=h-f,det=dx*ry-dy*rx;
  const u=a-c+e-g,v=b-d+f-h;
  const k=(u*ry-v*rx)/det,l=(v*dx-u*dy)/det;
  return [1,1+k,1+k+l,1+l];
}
export function photoQuad(parent,tex,positions,uvPixels,gain=1){
 const geo=new T.BufferGeometry();
 const w=weights(uvPixels);
 geo.setAttribute('position',new T.Float32BufferAttribute(positions.flat(),3));
 geo.setAttribute('sampleQ',new T.Float32BufferAttribute(uvPixels.flatMap(([x,y],i)=>[x*w[i],y*w[i],w[i]]),3));
 geo.setIndex([0,2,1,0,3,2]);
 geo.computeBoundingSphere();
 const mat=new T.ShaderMaterial({
   side:T.DoubleSide,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   uniforms:{plate:{value:tex},srcSize:{value:tex.userData.originalSize},gain:{value:gain}},
   vertexShader:`attribute vec3 sampleQ; varying vec3 uvq;
   void main(){uvq=sampleQ;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 uvq;uniform sampler2D plate;uniform float gain;uniform vec2 srcSize;
   void main(){
    vec2 uv=uvq.xy/(uvq.z*srcSize);
    uv.y=1.-uv.y;
    // UVs stay in the original source coordinate system. Filtering tracks
    // the physical texel spacing after the streaming tier is replaced.
    vec2 grid=vec2(textureSize(plate,0));
    vec2 dx=dFdx(uv),dy=dFdy(uv);
    vec2 px=uv*grid-.5;
    float footprint=max(length(grid*dx),length(grid*dy));
    vec3 src=textureGrad(plate,uv,dx*.84,dy*.84).rgb;
    // Catmull-Rom reconstruction for magnified photos. Four linear samples
    // cover the central lobes, surrounded by the negative outer coefficients.
    if(footprint<1.12){
      vec2 t=fract(px), base=(floor(px)+.5)/grid;
      vec2 w0=t*(-.5+t*(1.-.5*t));
      vec2 w1=1.+t*t*(-2.5+1.5*t);
      vec2 w2=t*(.5+t*(2.-1.5*t));
      vec2 w3=t*t*(-.5+.5*t);
      vec2 w12=w1+w2;
      vec2 m=base+w2/(w12*grid),a=base-1./grid,b=base+2./grid;
      vec3 cc=textureLod(plate,m,0.).rgb*w12.x*w12.y+
        (textureLod(plate,vec2(a.x,m.y),0.).rgb*w0.x+textureLod(plate,vec2(b.x,m.y),0.).rgb*w3.x)*w12.y+
        (textureLod(plate,vec2(m.x,a.y),0.).rgb*w0.y+textureLod(plate,vec2(m.x,b.y),0.).rgb*w3.y)*w12.x+
        (textureLod(plate,a,0.).rgb*w0.x+textureLod(plate,vec2(b.x,a.y),0.).rgb*w3.x)*w0.y+
        (textureLod(plate,vec2(a.x,b.y),0.).rgb*w0.x+textureLod(plate,b,0.).rgb*w3.x)*w3.y;
      vec3 limit=.012+src*.14;
      src=mix(src,clamp(cc,max(vec3(0.),src-limit),src+limit),1.-smoothstep(.60,1.12,footprint));
    }
    gl_FragColor=vec4(src*gain,1.);
    #include <colorspace_fragment>
   }`});
 const obj=new T.Mesh(geo,mat);
 obj.name=tex.name;parent.add(obj);return obj;
}
