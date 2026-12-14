import {forecourtClip,addForecourt12} from './forecourt12.js';
import * as T from 'three';
// For the game only. Local east/up/south in metres, Y values are contact
// heights. Median samples across the original deck at 1 m spacing, with
// the small survey seam and transient clutter excluded from the fit.
function strip(name,width,x0,z0,x1,z1,profile){
 return {name,width,points:profile.map(([z,y])=>[x0+(z-z0)*(x1-x0)/(z1-z0),y,z])};
}
export const roads=[
 strip('吐露港公路 · 大學站段',17.3,865.9,300,817.6,560,[
  [300,5.83],[340,5.82],[390,5.82],[409,5.83],[428,5.91],[450,6.04],
  [475,6.21],[498,6.36],[517,6.4],[536,6.34],[560,6.35]
 ]),
 strip('吐露港公路 · 運動場段',16,912,-24,913.8,172,[
  [-24,6.1],[5,6.13],[30,6.17],[55,6.13],[80,6.07],[104,6.08],
  [125,6.16],[152,6.25],[172,6.31]
 ]),
 {name:'百萬大道 · 步行區',width:14.2,points:[75,94,115,135,155,180,207,225,250].map(x=>[x,100.73,1])}
];
export const roadShadow10={value:new T.Vector4(0,-100,0,0)};
// Excise only obstructions in the practice strips. Keep the trees at
// both edges of the mall, the Gate of Wisdom and the overhead crossings.
export const roadClip10=`
 ${forecourtClip}
 if(p.y<29.0 && p.x>798.0){
   if(p.z>299.0 && p.z<561.0 && abs(p.x-865.9+(p.z-300.)*.18576923)<8.80)discard;
   if(p.z>-25. && p.z<173. && abs(p.x-912.-(p.z+24.)*.00918367)<8.17)discard;
 }
 if(p.y<10.5 && p.x>798.0){
   if(p.z>303.4 && p.z<564.0 && abs(p.x-886.24+(p.z-300.)*.18576923)<10.68)discard;
   if(p.z>-24.8 && p.z<173. && abs(p.x-892.6-(p.z+24.)*.00918367)<10.50)discard;
 }
 if(p.z>-24.7 && p.z<172.1 && p.y<10.5 && abs(p.x-902.74-(p.z+24.)*.00918367)<1.55)discard;
 if(p.x>73. && p.x<253. && abs(p.z-1.)<14.02 && p.y>99.84 && p.y<106.13)discard;
 if(p.x>72.7 && p.x<253.40 && abs(p.z-1.)<13.75 && p.y>99.6 && p.y<115.25)discard;
`;
export const roadTrees10=`
 if(origin.x>250. && origin.x<267. && abs(origin.z-1.1)<15.2 && origin.y<110.)skip=true;
 if(origin.x>224. && origin.x<262. && origin.z> -51.9 && origin.z< -11. && origin.y<108.5)skip=true;
 if(origin.x>795. && origin.y<38.){
   if(origin.z>296. && origin.z<564. && abs(origin.x-865.9+(origin.z-300.)*.18576923)<10.3)skip=true;
   if(origin.z>-27. && origin.z<175. && abs(origin.x-912.-(origin.z+24.)*.00918367)<9.44)skip=true;
 }
 if(origin.x>71. && origin.x<254. && abs(origin.z-1.)<13.12 && origin.y<121.)skip=true;
`;
const vs=`
 varying vec3 pos; varying vec2 ab;
 void main(){pos=position;ab=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
`;
const fs=`
 varying vec3 pos; varying vec2 ab;
 uniform float radius; uniform float deckLength;
 uniform vec4 flyShadow;
 uniform sampler2D grain;
 uniform vec2 pits[30];
 float paint(float v,float w){
   float aa=max(.001,fwidth(v));
   return clamp((w-abs(v))/aa+.5,0.,1.)*min(1.,2.*w/aa);
 }
 float hash(vec2 p){
  vec3 m=fract(p.xyx*vec3(.1031,.1030,.0973));
  m+=dot(m,m.yzx+33.33);return fract((m.x+m.y)*m.z);
 }
 float grit(vec2 p){return texture2D(grain,p).r-.5;}
 vec3 paving(){
   vec2 p=ab;
   vec2 q=p/vec2(.64,1.28);
   q.y+=.5*mod(floor(q.x),2.);
   float light=hash(floor(q));
   vec2 st=(fract(q+.5)-.5)*vec2(.64,1.28);
   float joint=paint(st.x,.008)+paint(st.y,.009);
   float transverse=abs(mod(p.y+2.75,5.5)-2.75);
   float longways=abs(abs(p.x)-4.85);
   float trim=max(paint(transverse,.135),paint(longways,.39));
   float edge=max(paint(abs(p.x)-7.89,.12),paint(abs(p.x)-7.6,.034));
   vec3 base=mix(vec3(.371,.342,.325),vec3(.419,.394,.378),light);
   base=mix(base,vec3(.56,.543,.506),trim);
   base=mix(base,vec3(.267,.262,.249),edge);
   base=mix(base,mix(vec3(.315,.18,.126),vec3(.489,.334,.253),light),step(8.02,abs(p.x)));
   base*=1.-.23*min(1.,joint);
   base*=1.+.118*grit(p*.184)+.091*grit(p*.026);
   float shade=smoothstep(4.,9.,p.x+2.5*grit(p*.019));
   float dapple=grit(p*.025)*1.52+grit(p*.0031)*1.15;
   float canopy=smoothstep(4.1,8.8,abs(p.x)+dapple*2.6+sin(p.y*.71)*1.58);
   float edgeOcclusion=smoothstep(7.8,11.6,abs(p.x));
   float leafshade=0., scatter=grit(p*.107);
   // Match the canopy cast to the surveyed tree pits. Sun points to SE.
   for(int i=0;i<30;i++){
     vec2 centre=pits[i];
     vec2 from=pos.xz-centre;
     float root=1.-smoothstep(.12,.94,length(from));
     float stem=1.-smoothstep(.11,.27,length(from-clamp(dot(from,vec2(-.825,-.525)),0.,3.1)*vec2(-.825,-.525)));
     vec2 q=from+vec2(4.68,3.04);
     float blots=1.-smoothstep(2.15,3.95,length(q*vec2(.87,1.))+.75*dapple);
     leafshade=max(leafshade,max(blots*(.72+.23*scatter),.65*max(root,stem)));
   }
   return base*(1.-shade*.13-.23*canopy-.14*edgeOcclusion)*(1.-.49*leafshade);
 }
 vec3 carriageway(){
   vec2 p=ab;
   float w=(radius-1.43)*.5;
   float scale=abs(p.x);
   float grooved=fract((p.x+.5*w)/w)-.5;
   float dash=paint(mod(p.y+4.35,9.)-4.5,1.53);
   float stripe=max(paint(p.x,.077),paint(scale-w,.078))*dash;
   stripe=max(stripe,paint(scale-w*2.,.101));
   float stud=paint(mod(p.y+7.21,9.)-4.5,.07)*max(paint(p.x,.047),paint(scale-w,.047));
   float scuff=exp(-110.*pow(abs(abs(grooved)-.251),2.));
   float scatter=grit(p*.145), tonal=grit(p*.0026), coarse=grit(p*.026);
   float shade=.231+.041*tonal+.028*coarse+.083*scatter;
   shade-=scuff*.028;
   shade+=.013*step(.01,p.x)-.027*smoothstep(2.*w,2.*w+1.42,scale);
   vec3 base=vec3(.993,.967,.991)*shade;
   base=mix(base,vec3(.84,.813,.742)*(.93+.24*scatter),stripe);
   base=mix(base,vec3(.83,.85,.77),stud);
   float edge=radius-scale;
   float seams=paint(scale-radius+.44,.009)+paint(scale-w*.13,.011)*.2;
   base*=1.-.24*seams;
   base*=.94+.06*min(1.,abs(p.x)/radius);
   base*=1.-.225*(1.-smoothstep(0.,1.2,edge));
   float edgeMix=smoothstep(-2.2,11.,min(ab.y,deckLength-ab.y));
   return mix(vec3(.429,.433,.472)*(1.+.1*coarse),base,edgeMix);
 }
 void main(){
   vec3 col;
   #ifdef MALL
    col=paving();
   #else
    col=carriageway();
   #endif
   float h=flyShadow.y-pos.y;
   if(h>0. && h<154.){
     vec2 offset=pos.xz-flyShadow.xz+h*vec2(.825,.525);
     vec2 lateral=vec2(cos(flyShadow.w),sin(flyShadow.w));
     vec2 q=vec2(dot(offset,lateral),dot(offset,vec2(-lateral.y,lateral.x)));
     vec2 spans=abs(q)-vec2(5.68,.55-.051*abs(q.x));
     float mask=min(max(spans.x,spans.y),length(q/vec2(.435,3.04))*.49-.49);
     vec2 tail=abs(q-vec2(0,2.83))-vec2(1.68,.37);
     mask=min(mask,max(tail.x,tail.y));
     // Soft ground contact beneath the three tyre stations.
     vec2 actual=pos.xz-flyShadow.xz;
     vec2 local=vec2(dot(actual,lateral),dot(actual,vec2(-lateral.y,lateral.x)));
     float v=min(length((local-vec2(0.,-1.92))/vec2(.145,.245)),
         length((vec2(abs(local.x),local.y)-vec2(.955,.43))/vec2(.165,.28)));
     col*=1.-.71*(1.-smoothstep(.37,1.13,v))*(1.-smoothstep(1.16,1.51,h));
     float blur=.08+.006*h;
     col*=1.-.46*(1.-smoothstep(-blur,blur,mask))*(1.-smoothstep(38.,154.,h));
   }
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
 }
`;
export function addRoads10(scene){
 const bytes=new Uint8Array(512*512);
 let seed=17201;
 for(let i=0;i<bytes.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;bytes[i]=seed>>>24;}
 const tex=new T.DataTexture(bytes,512,512,T.RedFormat);
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=true;
 tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=8;tex.needsUpdate=true;
  const north=[74,98,105,111,131,137,145,152,161,181,205,233,241];
 const south=[74,87,95,103,111,120,128,136,175,182,190,198,206,228,236,244,251];
 const pits=north.map(x=>new T.Vector2(x,-9.38+.23*Math.cos(x))).concat(south.map(x=>new T.Vector2(x,11.71+.24*Math.cos(x))));
 const barriers=[];
 // The neighbouring carriageway is visual only. The median separates the
 // registered contact corridors from its traffic lanes.
 const opposite=roads.slice(0,2).map(({name,width,points},id)=>{
  const x=points.at(-1)[0]-points[0][0],z=points.at(-1)[2]-points[0][2],len=Math.hypot(x,z);
  const side=id?-19.4:20.;
  return {name:name+' · 對向',width:18.5,points:points.map(([a,b,c])=>[a+z/len*side,b+(id?-.31:.08),c-x/len*side])};
 });
 for(const [id,{name,width,points}] of [...roads,...opposite].entries()){
  const mall=id===2,start=points[0],end=points.at(-1),dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz);
  const tx=dx/length,tz=dz/length,r=mall?14.34:id>=3?10.61:width/2+.64;
  if(id<2){
   const side=id?-9.3:9.85;
   for(let i=0;i<points.length-1;i++){
    const [a,h,c]=points[i],[x,y,z]=points[i+1];
    const len=Math.hypot(x-a,z-c);
    for(const [width,base,top,col] of [[1.38,-.69,.23,0x666568],[.88,.22,.62,0x85858a],[.44,.60,.83,0xafa9a6]]){
      barriers.push([(a+x)/2+tz*side,(h+y+base+top)/2,(c+z)/2-tx*side,width,top-base,len+.05,Math.atan2(tx,tz),-Math.atan2(y-h,len),col]);
    }
   }
  }
  const geom=new T.BufferGeometry(),v=[],uv=[],ix=[];
  function cross(s,y){
   const j=v.length/3;
   for(const a of [-r,-r,r,r]){
    const edge=(v.length/3)%4;
    v.push(start[0]+s*tx+a*tz,y-(edge===0||edge===3?1.4:0),start[2]+s*tz-a*tx);
    uv.push(a,s);
   }
   if(j>0)for(let k=j-4;k<j-1;k++)ix.push(k,k+1,k+4,k+4,k+1,k+5);
  }
  cross(mall?-2.88:-3.2,start[1]-(mall?.7:.35));
  cross(mall?-2.46:-2.8,start[1]);
  for(const [x,y,z] of points)cross(Math.hypot(x-start[0],z-start[2]),y);
  cross(length+(mall?3.65:2.8),end[1]);
  cross(length+(mall?4.2:3.2),end[1]-.65);
  geom.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geom.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geom.setIndex(ix);
  const m=new T.ShaderMaterial({side:T.DoubleSide,defines:mall?{MALL:1}:{},
   uniforms:{pits:{value:pits},grain:{value:tex},radius:{value:width/2},deckLength:{value:length},flyShadow:roadShadow10},vertexShader:vs,fragmentShader:fs});
  const mesh=new T.Mesh(geom,m);mesh.name=name;scene.add(mesh);
 }

 addForecourt12(scene,tex);
 addMallTrunks(scene);
 if(barriers.length){
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),barriers.length);
  const m=new T.Matrix4(),c=new T.Color();
  barriers.forEach(([x,y,z,w,h,d,angle,tilt,col],i)=>{
    m.makeRotationFromEuler(new T.Euler(tilt,angle,0,'YXZ')).scale(new T.Vector3(w,h,d)).setPosition(x,y,z);
    mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(col));
  });
  mesh.name='吐露港公路 · 中央分隔帶';scene.add(mesh);
 }
}

// Keep the surveyed crown positions, replacing only the photogrammetric
// skirts inside the ceremonial avenue. Place trunks under measured crowns.
function addMallTrunks(scene){
 const north=[74,98,105,111,131,137,145,152,161,181,205,233,241];
 const south=[74,87,95,103,111,120,128,136,175,182,190,198,206,228,236,244,251];
 const shafts=[],roots=[];
 const one=(x,z)=>{
   const r=.15+.05*Math.sin(x*9);
   roots.push([x,z]);
   shafts.push([x,100.54,z,x+.12,103.8,z,r]);
   for(let j=0;j<3;j++){
    const a=x*17+j*2.094;
    shafts.push([x+.11,102.3+.3*j,z,x+Math.cos(a)*.89,104.83+.24*Math.sin(a),z+Math.sin(a)*.88,r*.52]);
   }
 };
 north.forEach(x=>one(x,-9.38+.23*Math.cos(x)));
 south.forEach(x=>one(x,11.71+.24*Math.cos(x)));
 const geometry=new T.CylinderGeometry(.73,1.18,1,11);
 const colors=[],a=geometry.attributes.position;
 for(let i=0;i<a.count;i++){
   const scale=.73+.4*a.getX(i)+.09*Math.sin(i*4.13);
   colors.push(scale,scale,scale);
 }
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const trunks=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({color:0x6b5e51,vertexColors:true}),shafts.length);
 const up=new T.Vector3(0,1,0),m=new T.Matrix4(),q=new T.Quaternion();
 shafts.forEach(([x,y,z,a,b,c,r],i)=>{
   const v=new T.Vector3(a-x,b-y,c-z),h=v.length();
   q.setFromUnitVectors(up,v.normalize());
   m.compose(new T.Vector3(.5*(a+x),.5*(y+b),.5*(z+c)),q,new T.Vector3(r,h,r));
   trunks.setMatrixAt(i,m);
 });
 trunks.name='百萬大道 · 行道樹';trunks.visible=false;scene.add(trunks);
 const beds=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),roots.length*3);
 const c=new T.Color();
 roots.forEach(([x,z],i)=>{
  let k=i*3;
  for(const [d,h,tone] of [[1.46,.017,0x8e7b70],[1.33,.023,0x554537],[1.10,.029,0x433628]]){
    beds.setMatrixAt(k,m.makeScale(d,.04,d).setPosition(x,100.73+h,z));
    beds.setColorAt(k,c.setHex(tone));k++;
  }
 });
 beds.name='百萬大道 · 樹池';scene.add(beds);
}
