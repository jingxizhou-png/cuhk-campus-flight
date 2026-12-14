import { captureSun, shadeGLSL } from './sun8.js';
import * as T from 'three';
import { horizon } from './distance.js';

// The aerial survey already contains baked shadows. Handle colour and depth in
// screen space so the original light direction and materials stay consistent.
const grade = `
${shadeGLSL}
uniform sampler2D film, depths, relief;
uniform vec2 pixel;
uniform float nearClip, farClip, focus, warmth, seconds;
uniform mat4 unproject;
uniform mat3 viewRotation;
uniform vec3 eye;
varying vec2 uv0;

float depthAt(vec2 p) {
  float z = texture2D(depths,p).r;
  return nearClip * farClip / (farClip - z*(farClip-nearClip));
}
vec3 rgb(vec2 p) { return sRGBTransferOETF(texture2D(film,p)).rgb; }
float luma(vec3 c) {return dot(c,vec3(.2126,.7152,.0722));}
// Symmetric taps reject single sloping planes. The range gate avoids a halo
// behind far silhouettes and gently darkens creases between walls and roofs.
float contact(vec2 v, float z, float s) {
  vec2 h = (z - vec2(depthAt(uv0+v),depthAt(uv0-v))) / s;
  h *= 1. - smoothstep(vec2(2.),vec2(7.),abs(h));
  return smoothstep(.12,1.9,h.x+h.y);
}
void main() {
  vec4 v = unproject * vec4(uv0*2.-1.,1.,1.);
  vec3 ray = viewRotation * (v.xyz/(-v.z));
  float z = depthAt(uv0);
  vec3 pos = eye + z*ray;
  float d = z*length(ray);
  vec3 dir=normalize(ray);
  vec3 sky=texture2D(relief,uv0).rgb;
  sky=mix(sky,sky*vec3(1.025,.994,.945)+vec3(.024,.007,.0),warmth);
  if(z>farClip*.998){
    gl_FragColor=vec4(sky,1.);
    return;
  }
  vec3 raw=rgb(uv0);
  // Reuse the four contrast samples to find the local edge tangent. The
  // flight target has no MSAA at 4K or on touch screens. Sample along a
  // sloped edge there instead of boosting the staircase with sharpening.
  vec2 diag = vec2(pixel.x,-pixel.y);
  float ne = luma(rgb(uv0+pixel)), sw = luma(rgb(uv0-pixel));
  float se = luma(rgb(uv0+diag)),  nw = luma(rgb(uv0-diag));
  float lum = luma(raw);
  float low = min(lum,min(min(ne,sw),min(nw,se)));
  float high = max(lum,max(max(ne,sw),max(nw,se)));
  float span = high-low;
  float delta = lum-(ne+nw+se+sw)*.25;
  // Preserve local colour and limit overshoot in small lettering and leaves.
  float detail = clamp(delta*.67,-.026,.026)*(1.-smoothstep(.043,.135,abs(delta)));
  vec3 c = raw+clamp(detail,low-lum-.003,high-lum+.003);
  vec2 tangent = vec2(nw+ne-sw-se,nw+sw-ne-se);
  float strength = max(abs(tangent.x),abs(tangent.y));
  if(span>max(.065,high*.115) && strength>.055){
    vec2 stepUV = pixel*tangent/strength;
    vec3 along = .5*(rgb(uv0+.72*stepUV)+rgb(uv0-.72*stepUV));
    // Suppress isolated outliers and protect the silhouette against clear
    // pixels in the colour buffer. The backdrop is rendered separately.
    float difference = abs(luma(along)-lum);
    float blend = smoothstep(.055,.23,strength)*(1.-smoothstep(.34,.66,difference/max(span,.01)));
    if(blend>.01 && max(depthAt(uv0+stepUV),depthAt(uv0-stepUV))<farClip*.998)
      c = mix(c,along,blend*.63);
  }
  float green=smoothstep(.012,.088,c.g-c.r*.68-c.b*.32);
  c=mix(vec3(luma(c)),c,1.034);
  c*=vec3(1.026,1.011,.972);
  c+=green*vec3(.003,.013,-.017);
  vec3 lifted=vec3(.004,.012,.018)*(1.-smoothstep(.04,.27,lum));
  c+=lifted;
  // Slightly cool ambient shadows and smoothly compress sunlit whites.
  c=c+(c-.455)*.125*(1.-smoothstep(vec3(.25),vec3(.52),abs(c-.455)));
  c-=vec3(.026,.020,.015)*(1.-smoothstep(.2,.55,lum));
  c-=vec3(.027)*smoothstep(.74,1.,lum);
  c=max(c,vec3(.0));
  c=mix(c,c*vec3(1.023,1.,.949)+vec3(.025,.006,.0)*smoothstep(.09,.65,lum),warmth);
  float s=clamp(z*pixel.y*4.8,.25,2.);
  vec2 k=pixel*clamp(.0065/pixel.y,4.,11.);
  float ao= contact(vec2(k.x,0.),z,s)+contact(vec2(0.,k.y),z,s)+
            contact(k*.72,z,s)+contact(vec2(k.x,-k.y)*.72,z,s);
  c*=1.-ao*.024;
  c*=lightShade(pos,d);
  c = clamp(c,0.,1.);
  // Mask only the low, blue-grey lake basin. Reflections trace the
  // current survey's depth, with a sky fallback outside the frame.
  if(pos.x>416. && pos.x<551. && pos.z>322. && pos.z<454. && abs(pos.y-3.88)<.8 && raw.b>raw.r){
    float water=(1.-smoothstep(.27,.77,abs(pos.y-3.87)))*smoothstep(.012,.055,raw.b-raw.r);
    water*=1.-smoothstep(.31,.50,lum);
    if(water>.015 && ray.y < -.001){
      vec3 surf=eye+ray*((3.9-eye.y)/ray.y);
      vec2 p=surf.xz;
      float waves=sin(dot(p,vec2(2.17,4.1))+seconds*2.+sin(p.x*1.75))+
        .68*sin(dot(p,vec2(-.87,7.8))-seconds*1.6+sin(p.y*.96))+
        .4*sin(dot(p,vec2(3.8,14.1))+seconds*3.4);
      vec3 reflected=reflect(dir,normalize(vec3(.011*waves,1.,.024*waves)));
      vec3 refl=vec3(.62,.77,.83)+.035*waves;
      vec3 rd=transpose(viewRotation)*reflected;
      for(int i=1;i<=10;i++){
        float along=.58*float(i*i);
        vec3 hit=vec3(v.xy/-v.z,-1.)*z+rd*along;
        vec2 coord=vec2(.5)-.5*hit.xy/hit.z/vec2(unproject[0][0],unproject[1][1]);
        if(coord.x<.005||coord.x>.995||coord.y<.005||coord.y>.995)break;
        float dz=-hit.z-depthAt(coord);
        if(dz>0.&&dz<14.){
          vec2 edge=min(coord,1.-coord);
          float trust=smoothstep(.005,.074,min(edge.x,edge.y))*(1.-smoothstep(6.,14.,dz));
          refl=mix(refl,rgb(coord),trust);
          break;
        }
      }
      float fresnel=.09+.63*pow(1.+dir.y,3.);
      c=mix(c,mix(c*vec3(.91,1.09,1.055)+vec3(0.,.014,.012),refl,fresnel)+.004*waves,water);
    }
  }
  // Blend to the satellite landscape only at the survey boundary and
  // far clip. The near haze scatters light, without replacing buildings
  // or trees with a translucent copy of the mountains behind them.
  float fog=1.-exp(-max(0.,d-102.)*.000465);
  vec3 air=mix(vec3(.644,.742,.837),vec3(.835,.781,.723),warmth);
  c=mix(c,air,fog);
  float sea=(1.-smoothstep(.8,2.4,abs(pos.y)))*(1.-smoothstep(.24,.37,lum));
  c=mix(c,sky,sea);
  vec2 border=min(pos.xz-vec2(-750.,-963.),vec2(1188.,814.)-pos.xz);
  float dissolve=1.-smoothstep(0.,52.,min(border.x,border.y));
  dissolve=max(dissolve,smoothstep(.84*farClip,.996*farClip,z));
  c=mix(c,sky,dissolve*smoothstep(38.,110.,d));
  float vignette=dot(uv0-.5,uv0-.5);
  c*=1.-.105*vignette;
  gl_FragColor=vec4(c,1.);
}`;

export function makeLens() {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const sz = new T.Vector2();
  const backdrop = horizon();
  const uniforms = {
    sunAtlas: { value: null },
    sunView: { value: null },
    relief: { value: null },
    seconds: { value: 0 },
    film: { value: null },
    depths: { value: null },
    pixel: { value: new T.Vector2() },
    nearClip: { value: 0 },
    farClip: { value: 0 },
    focus: { value: 150 },
    warmth: { value: 0 },
    unproject: { value: new T.Matrix4() },
    viewRotation: { value: new T.Matrix3() },
    eye: { value: new T.Vector3() },
  };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: 'varying vec2 uv0; void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: grade,
    }),
  );
  quad.frustumCulled = false;
  scene.add(quad);
  let target, sun;
  function close() {
    backdrop.close();
    sun?.target.dispose();
    sun = null;
    target?.dispose();
    target = null;
    uniforms.film.value = uniforms.depths.value = null;
  }
  function render(renderer, world, cam, distance, warmth, seconds = 0) {
    renderer.getDrawingBufferSize(sz);
    const w = sz.x,
      h = sz.y;
    if (!target || w !== target.width || h !== target.height) {
      close();
      const aa = !matchMedia('(pointer:coarse)').matches && w * h <= 3100000;
      target = new T.WebGLRenderTarget(w, h, {
        depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType),
        samples: aa ? Math.min(2, renderer.capabilities.maxSamples) : 0,
        colorSpace: T.SRGBColorSpace,
        generateMipmaps: false,
      });
      uniforms.pixel.value.set(1 / w, 1 / h);
      uniforms.film.value = target.texture;
      uniforms.depths.value = target.depthTexture;
    }
    if (!sun) {
      sun = captureSun(renderer, world);
      uniforms.sunAtlas.value = sun.depth;
      uniforms.sunView.value = sun.matrices;
    }
    uniforms.eye.value.copy(cam.position);
    uniforms.viewRotation.value.setFromMatrix4(cam.matrixWorld);
    uniforms.nearClip.value = cam.near;
    uniforms.farClip.value = cam.far;
    uniforms.unproject.value.copy(cam.projectionMatrixInverse);
    uniforms.seconds.value = seconds;
    uniforms.focus.value = distance;
    uniforms.warmth.value = warmth;
    uniforms.relief.value = backdrop.draw(renderer, cam, w, h, seconds);
    renderer.setRenderTarget(target);
    renderer.render(world, cam);
    renderer.setRenderTarget(null);
    renderer.render(scene, camera);
  }
  return { render, close };
}
