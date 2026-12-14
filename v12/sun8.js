import {streaming} from './hd-files.js';
import * as T from 'three';
// Sixteen static shadow views, each with its own centre and width in survey metres.
// A depth atlas lets window brows, steps and trees cast directional shadows
// without redrawing the full campus for each frame.
const sites = [
  [218, 34, 388, 94],
  [361, 148, -197, 110],
  [-30, 147, -154, 118],
  [-345, 89, -330, 102],
  [574, 73, 55, 106],
  [531, 76, 126, 126],
  [-61, 113, -320, 154],
  [-235, 118, -286, 167],
  [163, 32, -639, 106],
  [372, 140, -92, 114],
  [324, 101,  79, 112],
  [103,  39,-512, 106],
  [-319, 31,-874, 232],
  [-6,  119,   1, 128],
  [160, 101,   1, 214],
  [270,  99, 157, 173],
];
export function captureSun(renderer, world) {
  const tile = streaming && matchMedia("(pointer:coarse)").matches ? 512 : renderer.capabilities.maxTextureSize >= 4096 ? 1024 : 512,
    n = tile * 4;
  const depth = new T.DepthTexture(n, n, T.UnsignedIntType);
  depth.minFilter = depth.magFilter = T.NearestFilter;
  const target = new T.WebGLRenderTarget(n, n, {
    depthTexture: depth,
    generateMipmaps: false,
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const material = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
  const masked = new Map(),
    proxies = new T.Scene();
  world.updateMatrixWorld(true);
  function collect(obj) {
    if (obj.userData.surveyBase || obj.name?.includes('CU-11')) return;
    if (obj.isMesh && obj.geometry.attributes.position && !obj.geometry.isInstancedBufferGeometry) {
      const tex = obj.material.map;
      const alpha = obj.material.alphaTest > 0.01;
      if (tex && alpha && !masked.has(tex))
        masked.set(
          tex,
          new T.MeshBasicMaterial({ map: tex, side: T.DoubleSide, colorWrite: false, alphaTest: 0.45 }),
        );
      const m = obj.isInstancedMesh ? obj.clone(false) : new T.Mesh(obj.geometry);
      m.material = tex && alpha ? masked.get(tex) : material;
      m.matrixAutoUpdate = false;
      m.matrix.copy(obj.matrixWorld);
      proxies.add(m);
    }
    obj.children.forEach(collect);
  }
  collect(world);
  const saved = renderer.getRenderTarget(),
    clear = renderer.autoClear;
  renderer.autoClear = false;
  renderer.setRenderTarget(target);
  renderer.clear();
  const matrices = [];
  for (let i = 0; i < sites.length; i++) {
    const [x, y, z, width] = sites[i],
      half = width * 0.5;
    const cam = new T.OrthographicCamera(-half, half, half, -half, 0.5, 315);
    const center = new T.Vector3(x, y, z);
    cam.position.set(0.825, 1, 0.525).normalize().multiplyScalar(156).add(center);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    matrices.push(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    renderer.state.viewport(new T.Vector4((i % 4) * tile, Math.floor(i / 4) * tile, tile, tile));
    renderer.render(proxies, cam);
  }
  renderer.setRenderTarget(saved);
  renderer.autoClear = clear;
  for (const m of proxies.children) if (m.isInstancedMesh) m.dispose();
  material.dispose();
  for (const m of masked.values()) m.dispose();
  return { target, depth, matrices };
}
export const shadeGLSL = `
uniform sampler2D sunAtlas;
uniform mat4 sunView[16];
float lightShade(vec3 pos,float d){
 if(d>325.)return 1.;
 int i;
 if(pos.x>310.&&pos.x<430.&&pos.z> -140.&&pos.z< -47.)i=9;
 else if(pos.x>266.&&pos.x<385.&&pos.z>53.&&pos.z<119.)i=10;
 else if(abs(pos.x-103.)<52.&&abs(pos.z+512.)<55.)i=11;
 else if(pos.z< -784.&&pos.x< -189.)i=12;
 else if(abs(pos.x+6.)<65.&&abs(pos.z)<66.)i=13;
 else if(abs(pos.x-160.)<108.&&abs(pos.z)<58.)i=14;
 else if(abs(pos.x-270.)<90.&&abs(pos.z-157.)<63.)i=15;
 else if(pos.x>450.)i=pos.z<89.?4:5;
 else if(pos.x>290.)i=1;
 else if(pos.x>100.)i=pos.z>100.?0:8;
 else if(pos.z> -228.)i=2;
 else i=pos.x<-304.?3:pos.x<-159.?7:6;
 vec3 q=(sunView[i]*vec4(pos,1.)).xyz*.5+.5;
 float edge=max(abs(q.x-.5),abs(q.y-.5));
 if(edge>.494||abs(q.z-.5)>.245)return 1.;
 vec2 at=(q.xy+vec2(float(i%4),float(i/4)))/4.;
 vec2 px=1./vec2(textureSize(sunAtlas,0));
 // Shift the quadratic weights continuously as the receiver crosses a
 // depth texel. Nine comparisons suffice and never blend raw depths.
 vec2 f=fract(at/px)-.5;
 vec2 base=at-f*px;
 float amount=0.;
 for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
  vec2 tap=vec2(float(j),float(k));
  vec2 dist=abs(tap-f);
  vec2 weight=mix(.75-dist*dist,.5*(1.5-dist)*(1.5-dist),step(vec2(.5),dist));
  float dz=q.z-texture2D(sunAtlas,base+px*tap).r;
  amount+=weight.x*weight.y*smoothstep(.00047,.00113,dz)*(1.-smoothstep(.21,.254,dz));
 }
 return 1.-.207*amount*(1.-smoothstep(.412,.492,edge))*(1.-smoothstep(212.,325.,d));
}
`;
