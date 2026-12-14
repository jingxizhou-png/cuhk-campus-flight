import * as T from 'three';
const files = new Map(), loads = [];
export function sitePhoto(name){
  if(files.has(name))return files.get(name);
  const data=document.getElementById('photo-'+name), im=new Image();
  const tex=new T.Texture(im);tex.userData.originalSize=new T.Vector2(1,1);
  tex.colorSpace=T.SRGBColorSpace;
  tex.name=name;tex.anisotropy=16;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  im.src=data?'data:image/jpeg;base64,'+data.textContent:'./photos/'+name;
  if(data)data.remove();
  loads.push(im.decode().then(()=>{tex.userData.originalSize.set(im.naturalWidth,im.naturalHeight);tex.needsUpdate=true;}));
  files.set(name,tex);
  return tex;
}
export function photosReady(){return Promise.all(loads)}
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
    vec3 src=texture2D(plate,uv).rgb;
    gl_FragColor=vec4(src*gain,1.);
    #include <colorspace_fragment>
   }`});
 const obj=new T.Mesh(geo,mat);
 obj.name=tex.name;parent.add(obj);return obj;
}
