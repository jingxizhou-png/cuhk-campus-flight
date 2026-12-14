import * as T from 'three';
// Linear lighting and depth are kept together so the shaded pavement,
// overhangs and small details share the same ambient contact shadows.
const vertexShader = `
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
const screen = `
varying vec2 st;
uniform sampler2D sceneDepth;
uniform vec2 pixel;
uniform vec2 extent;
uniform vec2 clipping;
float distanceAt(vec2 uv){
  float depth=texture2D(sceneDepth,uv).r;
  return clipping.x*clipping.y / (clipping.y-depth*(clipping.y-clipping.x));
}
vec3 locate(vec2 uv){
 float d=distanceAt(uv);
 return vec3((uv*2.-1.)*extent,-1.)*d;
}
`;
const ambient =
  screen +
  `
const float TAU=6.283185307;
float seed(vec2 p){
 return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));
}
void main(){
 vec2 uv=(floor(st/pixel)+.5)*pixel;
 vec3 p=locate(uv);
 float z=-p.z;
 if(z>74.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
 vec3 l=p-locate(uv-vec2(pixel.x,0.));
 vec3 r=locate(uv+vec2(pixel.x,0.))-p;
 vec3 b=p-locate(uv-vec2(0.,pixel.y));
 vec3 t=locate(uv+vec2(0.,pixel.y))-p;
 vec3 e=abs(r.z)<abs(l.z)?r:l;
 vec3 f=abs(t.z)<abs(b.z)?t:b;
 vec3 n=normalize(cross(e,f));
 float rand=seed(gl_FragCoord.xy);
 float a=TAU*rand;
 vec2 radial=vec2(cos(a),sin(a));
 float len=clamp(1.35/(2.*z*extent.y*pixel.y),6.,98.);
 float shade=0.;
 for(int i=0;i<14;i++){
   radial=mat2(-.73737,.67549,-.67549,-.73737)*radial;
   float fraction=(float(i)+rand+.45)/14.;
   vec2 delta=round(radial*(2.0+fraction*fraction*len))*pixel;
   vec3 ray=locate(uv+delta)-p;
   float dd=dot(ray,ray);
   float ao=max(dot(ray,n)*inversesqrt(max(dd,.00001))-.095,0.);
   shade+=ao*max(1.-dd*.465,0.);
 }
 float contact=clamp(shade*.205,0.,.63)*(1.-smoothstep(41.,74.,z));
 gl_FragColor=vec4(contact,z*.0125,0.,1.);
}`;
const combine =
  screen +
  `
uniform sampler2D illumination;
uniform sampler2D image;
void main(){
 vec3 color=texture2D(image,st).rgb;
 float z=distanceAt(st);
 float strength=0.;
 float weight=.00005;
 if(z<74.){
  for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
   vec2 offset=vec2(float(i),float(j));
   vec2 a=texture2D(illumination,st+offset*pixel*1.90).rg;
   float diff=abs(a.g*80.-z);
   float k=exp(-diff/(.125+z*.025)-dot(offset,offset)*.53);
   strength+=a.r*k;weight+=k;
  }
 }
 color*=1.-min(.56,strength/weight)*vec3(.94,.87,.79);
 // Soft lens response around sunlit concrete, without washing out shadows.
 vec3 halo=vec3(0.);
 for(int j=0;j<6;j++){
  float a=float(j)*1.0472;
  vec2 shift=vec2(cos(a),sin(a))*pixel*6.;
  halo+=max(texture2D(image,st+shift).rgb-vec3(1.02),vec3(0.));
 }
 color+=min(halo,vec3(7.))*.009;
 color=mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,.955);
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 gl_FragColor.rgb=gl_FragColor.rgb*1.027-vec3(.009,.008,.006);
}`;
export function createPipeline(renderer) {
  let supported = renderer.extensions.has('EXT_color_buffer_float');
  const mobile = matchMedia('(pointer: coarse)').matches;
  const target = new T.WebGLRenderTarget(2, 2, {
    type: T.HalfFloatType,
    format: T.RGBAFormat,
    depthBuffer: true,
    stencilBuffer: false,
    samples: mobile ? 0 : Math.min(4, renderer.capabilities.maxSamples),
    depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
  });
  const bounce = new T.WebGLRenderTarget(1, 1, {
    depthBuffer: false,
    stencilBuffer: false,
    type: T.HalfFloatType,
    format: T.RGBAFormat,
  });
  const plane = new T.PlaneGeometry(2, 2),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const uni = {
    pixel: { value: new T.Vector2() },
    clipping: { value: new T.Vector2() },
    extent: { value: new T.Vector2() },
    sceneDepth: { value: target.depthTexture },
    image: { value: target.texture },
  };
  function quad(fragmentShader, uniforms, toneMapped) {
    const q = new T.Mesh(
      plane,
      new T.ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms,
        depthWrite: false,
        depthTest: false,
        toneMapped,
      }),
    );
    q.frustumCulled = false;
    return q;
  }
  const ambientPass = quad(ambient, uni, false);
  const colorPass = quad(combine, { ...uni, illumination: { value: bounce.texture } }, true);
  const size = new T.Vector2();
  function render(scene, camera, high = true) {
    if (!supported || !high) {
      renderer.clear();
      renderer.render(scene, camera);
      return;
    }
    renderer.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) {
      target.setSize(size.x, size.y);
      bounce.setSize(Math.ceil(size.x / 2), Math.ceil(size.y / 2));
      uni.pixel.value.set(1 / size.x, 1 / size.y);
    }
    const m = camera.projectionMatrix.elements;
    uni.extent.value.set(1 / m[0], 1 / m[5]);
    uni.clipping.value.set(camera.near, camera.far);
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(bounce);
    renderer.render(ambientPass, lens);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(colorPass, lens);
  }
  return { render, supported };
}
