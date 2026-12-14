// Science Centre west steps and the walk to Sir Run Run Shaw Hall.
// Centred on the surveyed Mall axis (z=1.1 m). The number of steps and
// the outlines of the planted beds are estimates from the two site photos.
import * as T from 'three';
export const forecourtClip = `
 if(p.x>218. && p.x<266. && p.y>98.5 && p.y<111.8){
   if(p.x>250. && p.x<260.83 && abs(p.z-1.1)<14.53) discard;
   if(p.x>224. && p.x<261.5 && p.z< -12.32 && p.z> -35.2 && p.y<107.85)discard;
   if(p.x>220. && p.x<262. && p.z< -35.1 && p.z> -51.9 && p.y<103.)discard;
 }
`;
export function addForecourt12(scene,grain){
 const blocks=[],mat=new T.Matrix4();
 // Only the pavement and the treads use the joint pattern.
 function box(x,z,w,d,top,h,color,finish=0){
   mat.makeScale(w,h,d).setPosition(x,top-h*.5,z);
   blocks.push([mat.clone(),new T.Color(color),finish]);
 }
 const granite=0xb6afa1;
 box(254.97,1.1,3.85,29.64,100.717,2.6,0xbfb8ab,1);
 // Ten treads span the measured 1.61 m rise. Tuck the risers into the deck.
 for(let i=0;i<10;i++){
   const x=256.78+i*.338,y=100.73+.161*(i+1);
   box(x+.173,1.1,.355,29.58,y,2.38,granite,2);
   box(x+.015,1.1,.057,29.58,y+.003,.039,0xd4ccbd);
   box(x+.005,1.1,.026,29.58,y-.036,.027,0x766f65);
 }
 for(const side of [-1,1]){
   const z=1.1+side*14.69;
   for(let i=0;i<10;i++)box(256.95+i*.338,z,.345,.26,101.02+.161*(i+1),2.46,0xcac4b9);
   box(263.21,1.1+side*12.01,6.38,5.72,102.302,2.68,0x626f43,4);
   box(263.18,1.1+side*9.24,6.35,.13,102.42,1.98,0xbbb6aa);
 }
 // Walk, brick apron, stone kerb, planting strip and asphalt lane.
 box(243.25,-24,38.94,21.95,100.682,2.26,0xb7afa2,1);
 box(236.15,-24.5,24.60,19.62,100.697,.14,0xad7564,3);
 box(243.3,-35.08,38.96,1.38,100.659,2.24,0xb4afa6,1);
 box(243.3,-35.69,38.96,.16,100.697,.68,0xd2ccbe);
 box(241.25,-40.32,42.79,9.17,100.19,1.98,0x7d7a79,5);
 box(241.25,-48.76,42.79,7.82,100.259,1.84,0xc6bcb2,1);
 box(241.25,-44.91,42.79,.13,100.276,.4,0xd4cfc6);
 for(let i=-1;i<7;i++)box(227.15+5.23*i,-40.38,2.43,.105,100.197,.04,0xf0eadf);
 for(const z of [-35.94,-44.68])box(241.25,z,42.79,.1,100.201,.04,0xe4d3a8);
 for(const z of [-15.71,-33.35]){
   box(237.18,z,23.37,1.61,100.862,.29,0xbab6ab);
   box(237.18,z,23.15,1.36,100.889,.1,0x594837);
   box(237.18,z,22.96,1.25,101.384,.57,0x46582e,4);
   for(let i=0;i<39;i++){
     box(226.14+i*.58,z+.042*Math.cos(i),.63,1.19+.1*Math.sin(i),101.39+.085*Math.sin(i*2.7),.41,0x596a36,4);
   }
 }
 for(const x of [227.7,235.6,243.5,251.4]){
   box(x,-47.06,3.4,1.35,100.46,.37,0xa9a69f);
   box(x,-47.06,3.17,1.12,100.82,.49,0x58713a,4);
 }
 for(const x of [226.5,247.65])for(const z of [-16.54,-32.52]){
   box(x,z,.33,.33,101.03,.46,0x535654);
   box(x,z,.078,.078,103.92,3.12,0x393c3a);
   box(x,z,.37,.37,104.09,.23,0xdde3df);
   box(x,z,.49,.49,104.16,.075,0x595a56);
 }
 const surface=new T.ShaderMaterial({
   uniforms:{grain:{value:grain}},
   vertexShader:`attribute float pattern;
   varying vec3 p,n,c; varying float kind;
   void main(){
     p=(instanceMatrix*vec4(position,1.)).xyz;
     n=normal;c=instanceColor;kind=pattern;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
   fragmentShader:`varying vec3 p,n,c; varying float kind;
    uniform sampler2D grain;
    float noiseAt(vec2 p){return texture2D(grain,p).r-.5;}
    void main(){
     vec2 q=abs(n.y)>.5?p.xz:vec2(abs(n.x)>.5?p.z:p.x,p.y);
     float l=.73+.26*dot(n,vec3(.38,1.,.31));
     if(kind>.5&&kind<3.5){
       vec2 uv=q/(kind<1.5?vec2(1.03,.76):kind<2.5?vec2(18.,1.25):vec2(.24,.12));
       uv.x+=.5*mod(floor(uv.y),2.);
       vec2 axis=abs(fract(uv+.5)-.5);
       vec2 aa=max(fwidth(uv),vec2(.00001));
       vec2 g=clamp((vec2(.008)-axis)/aa+.5,0.,1.)*min(vec2(1.),.016/aa);
       l*=1.-.24*max(g.x,g.y);
       l+=.105*noiseAt((floor(uv)+.5)/512.);
     }
     float micro=noiseAt(q*.141),coarse=noiseAt(q*.017);
     l*=1.+.14*micro+.103*coarse+.15*noiseAt(q*.0032);
     if(kind>3.5&&kind<4.5)l*=1.+.75*noiseAt(q*.041)+.61*micro;
     if(p.z< -13.&&p.z> -35.&&p.x<250.){
       vec2 edge=abs(p.xz-vec2(236.59,-24.97))-vec2(11.58,0.);
       float hedge=1.-smoothstep(.6,1.37,max(edge.x,abs(edge.y-8.82)));
       if(p.y<100.81)l*=1.-.38*hedge;
       float shade=length((p.xz-vec2(236.,-14.4))*vec2(.33,1.));
       l*=.63+.37*smoothstep(2.,5.6,shade+1.5*coarse+micro);
     }
     if(p.z< -44.8){
       float shade=1.-smoothstep(-49.6,-46.6,p.z+.04*(p.x-232.));
       l*=1.-.38*shade;
       vec2 shrub=abs(vec2(mod(p.x-223.42,7.9)-3.95,p.z+47.35))-vec2(1.56,.58);
       if(p.y<100.33)l*=1.-.42*(1.-smoothstep(.0,.41,max(shrub.x,shrub.y)));
     }
     vec2 s=p.xz-vec2(221.,-14.);
     float edge=smoothstep(253.,264.,p.x);
     if(p.z< -13.&&p.z> -35.7&&p.y<100.83){
        float d=length((s-vec2(6.3,-5.1))*vec2(.93,.82));
        l*=.65+.35*smoothstep(2.2,6.,d+coarse*2.+micro*.62);
        vec2 a=vec2(mod(p.x-215.91,21.15)-10.575,mod(p.z+24.53,15.98)-7.99);
        vec2 shadow=vec2(-2.61,-1.78);
        float rod=length(a-shadow*clamp(dot(a,shadow)/dot(shadow,shadow),0.,1.));
        l*=1.-.4*max((1.-smoothstep(.02,.085,rod)),(1.-smoothstep(.14,.32,length(a-shadow))));
     }
     if(kind>4.5){
        l*=.83+.06*edge+.047*noiseAt(.0015*q);
        float tracks=abs(mod(p.z+40.37,4.3)-2.15);
        l*=1.-.086*(1.-smoothstep(.0,.46,abs(tracks-.76)));
     }
     if(p.y<100.8&&p.z> -35.2&&p.z< -12.&&p.x<258.)l*=.92+.17*noiseAt(.00125*q);
     
     if(kind<1.5&&p.x>255.9&&p.x<256.8&&abs(p.z-1.1)<14.79)l*=.65+.35*smoothstep(0.,.62,256.8-p.x);
     gl_FragColor=vec4(max(c*l,vec3(0.)),1.);
     #include <colorspace_fragment>
   }`
 });
 const geom=new T.BoxGeometry();
 geom.setAttribute('pattern',new T.InstancedBufferAttribute(new Float32Array(blocks.map(b=>b[2])),1));
 const mesh=new T.InstancedMesh(geom,surface,blocks.length);
 blocks.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});
 mesh.name='百萬大道東段 · 科學館台階及邵逸夫堂前庭';
 mesh.computeBoundingSphere();scene.add(mesh);
}
