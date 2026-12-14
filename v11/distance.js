import { skyline } from './shoreline.js';
import * as T from 'three';
import { relief } from './ridges.js';
import { harbour } from './harbour.js';
import { skyPanorama } from './sky-panorama.js';

// The pass writes display-referred colour. Keep both jpg samplers untagged
// and apply aerial perspective here so the far terrain remains independent
// of the surveying camera's depth range.
export function horizon() {
  const loader = new T.TextureLoader();
  const photo = loader.load(harbour),
    clouds = loader.load(skyPanorama);
  photo.anisotropy = 8;
  clouds.wrapS = T.RepeatWrapping;
  const raw = Uint8Array.from(atob(relief), (c) => c.charCodeAt(0));
  const h = new Int16Array(raw.buffer);
  const g = new T.PlaneGeometry(20000, 20000, 400, 400);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  // Satellite and DEM coverage overlap by a kilometre inside the survey.
  // Avoid flattening sea and land into the same untextured disc.
  for (let i = 0; i < p.count; i++) p.setY(i, h[i]);
  g.computeVertexNormals();
  const s = new T.Scene(),
    cam = new T.PerspectiveCamera(40, 1, 12, 15900);
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { sat: { value: photo }, seconds: { value: 0 } },
    vertexShader: `
      varying float light;
      varying vec3 at;
      void main(){
        at=position;
        light=dot(normal,normalize(vec3(.66,.73,.26)));
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
      }`,
    fragmentShader: `
      varying float light;
      varying vec3 at;
      uniform sampler2D sat;
      uniform float seconds;
      float hash(vec2 p){
        vec3 p3=fract(vec3(p.xyx)*.1031);
        p3+=dot(p3,p3.yzx+33.33);
        return fract((p3.x+p3.y)*p3.z);
      }
      float grain(vec2 p){
        vec2 k=floor(p),t=fract(p);
        t=t*t*(3.-2.*t);
        return mix(mix(hash(k),hash(k+vec2(1,0)),t.x),
            mix(hash(k+vec2(0,1)),hash(k+vec2(1)),t.x),t.y)-.5;
      }
      void main(){
        float d=length(cameraPosition-at);
        // UTM 49N grid convergence at the survey origin. Our north axis is -Z.
        vec2 uv=(mat2(1.0006,.0214,.0214,-1.0006)*at.xz+vec2(10484.7,10482.8))/20960.;
        vec3 albedo=texture2D(sat,uv).rgb;
        float lum=dot(albedo,vec3(.2126,.7152,.0722));
        float wet=(1.-smoothstep(.5,9.,at.y))*(1.-smoothstep(.15,.31,lum));
        vec2 q=at.xz+.17*at.y;
        // Attenuate detail smaller than a pixel to keep mountain forests
        // and ripples stable during banks, especially at the horizon.
        vec2 footprint=fwidth(q);
        float mpp=max(footprint.x,footprint.y);
        float canopy=.038*grain(q*.035)*(1.-smoothstep(13.,30.,mpp))+
                     .055*grain(q*.082)*(1.-smoothstep(5.,15.,mpp))+
                     .055*grain(q*.23)*(1.-smoothstep(1.6,5.,mpp));
        vec3 land=mix(vec3(lum),albedo,.7)*vec3(.94,1.07,1.09);
        land=land*(.76+.23*light)+vec3(.045,.06,.061)+canopy*1.7*(1.-smoothstep(2500.,7000.,d));
        land=min(land,vec3(.53,.54,.55))+.055*grain(q*.33)*(1.-smoothstep(1.,3.,mpp));
        vec3 sea=albedo*.16+vec3(.103,.265,.331);
        if(wet>.001){
          vec3 view=normalize(cameraPosition-at);
          float grazing=pow(1.-clamp(view.y,0.,1.),4.);
          vec2 wind=q+seconds*vec2(.68,-.38);
          float swell=grain(wind*vec2(.022,.095))*(1.-smoothstep(5.,12.,mpp));
          float chop=grain((wind+vec2(0.,seconds*.66))*vec2(.047,.41))*(1.-smoothstep(1.,3.,mpp));
          float streaks=grain(wind*vec2(.006,.032))*(1.-smoothstep(17.,40.,mpp));
          sea+=.045*grain(q*.003)+.041*streaks+.046*swell+.052*chop;
          sea=mix(sea,vec3(.64,.79,.88),(.28+.12*swell)*grazing);
          float glint=dot(view.xz,vec2(-.844,-.537));
          sea+=vec3(1.,.89,.68)*.19*smoothstep(.80,.995,glint)*smoothstep(.06,.37,swell+.65*chop);
        }
        vec3 c=mix(land,sea,wet);
        float fog=.18+.82*(1.-exp(-.00021*d));
        float haze=max(fog,.93*smoothstep(5800.,10700.,d));
        vec3 air=mix(vec3(.58,.718,.813),vec3(.8,.87,.936),smoothstep(1300.,9800.,d));
        c=mix(c,air,haze);
        gl_FragColor=vec4(c,1.);
      }`,
  });
  const land = new T.Mesh(g, m);
  s.add(land);
  s.add(districts());
  const sky = new T.Mesh(
    new T.SphereGeometry(14600, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { clouds: { value: clouds } },
      vertexShader: `varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
      varying vec3 v;
      uniform sampler2D clouds;
      void main(){
        vec3 dir=normalize(v);
        float u=atan(dir.z,dir.x)*.15915494+.52;
        float h=max(0.,dir.y);
        float e=asin(h)*.318309886;
        vec3 t=texture2D(clouds,vec2(u,.519+e*.96)).rgb;
        t=mix(t,vec3(.94,.975,1.),.095);
        float f=smoothstep(-.071,.32,h);
        vec3 c=mix(vec3(.792,.862,.924),t,.32+.68*f);
        gl_FragColor=vec4(c,1.);
      }`,
    }),
  );
  sky.renderOrder = 1;
  sky.frustumCulled = false;
  s.add(sky);
  let buf;
  function close() {
    buf?.dispose();
    buf = null;
  }
  function draw(renderer, source, w, h, seconds = 0) {
    m.uniforms.seconds.value = seconds;
    const full = !matchMedia('(pointer: coarse)').matches && w * h > 3100000;
    const scale = full ? Math.min(1, 3072 / w, 1728 / h) : Math.min(1, 2048 / w, 1280 / h);
    w = Math.max(1, Math.floor(w * scale));
    h = Math.max(1, Math.floor(h * scale));
    if (!buf || w !== buf.width || h !== buf.height) {
      close();
      buf = new T.WebGLRenderTarget(w, h);
    }
    cam.position.copy(source.position);
    sky.position.copy(cam.position);
    cam.quaternion.copy(source.quaternion);
    cam.fov = source.fov;
    cam.aspect = source.aspect;
    cam.updateProjectionMatrix();
    if (source.view?.enabled) {
      const v = source.view;
      cam.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height);
    } else if (cam.view?.enabled) cam.clearViewOffset();
    renderer.setRenderTarget(buf);
    renderer.render(s, cam);
    return buf.texture;
  }
  return { close, draw };
}

// Reconstruct a distant silhouette from local roof reflectance and DEM
// relief. Height and massing outside the LandsD mesh are approximate.
function districts() {
  const mat = new T.ShaderMaterial({
    vertexShader: `
      varying vec3 at;
      varying float sun,roof,shade;
      varying vec2 fac;
      void main(){
        
        at=(instanceMatrix*vec4(position,1.)).xyz;
        fac=vec2(uv.x,position.y+.5);
        vec3 n=normalize(mat3(instanceMatrix)*normal);
        sun=dot(normalize(vec3(.63,.76,.23)),n);
        roof=max(0.,normal.y);
        shade=fract(instanceMatrix[3].x*.23873+instanceMatrix[3].z*.0832);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(at,1.);
      }`,
    fragmentShader: `
      varying vec3 at;
      varying float sun,roof,shade;
      varying vec2 fac;
      void main(){
        float d=length(at-cameraPosition);
        float tier=at.y/3.15;
        float bay=fac.x*mix(7.,13.,shade);
        float tex=fract(sin(dot(floor(vec2(bay,tier)),vec2(7.127,3.881)))*913.47);
        float spandrel=smoothstep(.08,.15,fract(tier));
        float pillar=smoothstep(.15,.36,fract(bay));
        float wall=mix(.26,.51,shade)+.15*sun;
        wall+=.048*cos(bay*1.9)+.031*cos(bay*3.8);
        wall+=mix(.033-.11*pillar*spandrel,0.,smoothstep(.12,1.7,fwidth(bay)))+.068*(tex-.5);
        wall*=.68+.32*smoothstep(.0,.86,fac.y);
        vec3 c=mix(vec3(wall)+vec3(.0,.012,.015),vec3(.395+shade*.18),roof);
        c+=vec3(.062,.016,-.047)*cos(shade*18.);
        c=mix(c,vec3(.65,.742,.823),.245+.73*(1.-exp(-.00024*d)));
        gl_FragColor=vec4(c,1.);
      }`,
  });
  // Keep estimated skyline behind the near terrain. Avoid projecting a
  // satellite-derived tower at the edge of the photographed campus.
  const distant = skyline.filter(
    ([x, z]) => Math.hypot(Math.max(0, Math.abs(x - 212) - 957), Math.max(0, Math.abs(z - 65) - 742)) > 560,
  );
  const blocks = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), mat, distant.length * 3);
  const item = new T.Object3D();
  distant.forEach(([x, z, lo, hi, w], i) => {
    const top = lo + (hi - lo) * (0.77 + 0.19 * Math.sin(x * 0.48 + z * 2.26));
    item.position.set(x, lo + (top - lo) * 0.5, z);
    item.rotation.y = 0.42 * Math.sin(0.006 * x + 0.003 * z);
    item.scale.set(w * (1.12 + 0.24 * Math.sin(x)), top - lo, w * (1.34 + 0.24 * Math.cos(z)));
    item.updateMatrix();
    blocks.setMatrixAt(i * 3, item.matrix);
    const floor = item.scale.y;
    item.scale.multiply(new T.Vector3(0.48, 1, 0.52));
    item.scale.y = Math.min(5.5, floor * 0.095);
    item.position.set(x, top + item.scale.y * 0.48, z);
    item.updateMatrix();
    blocks.setMatrixAt(i * 3 + 1, item.matrix);
    item.scale.set(w * 0.88, floor * 0.92, w * 0.77);
    item.position.set(x + w * 0.45, lo + floor * 0.46, z + w * 0.38);
    item.updateMatrix();
    blocks.setMatrixAt(i * 3 + 2, item.matrix);
  });
  return blocks;
}
