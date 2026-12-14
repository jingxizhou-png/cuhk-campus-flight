// 新亞書院梅雲堂. East and west roof sections measured at 2 m intervals
// on the Lands Department mesh. Walls follow their real, shallow curves.
// Window samples reprojected from 建園春秋's July 2023 image (CC BY-SA 4.0).
// See CREDITS.md. Unseen bays and roof equipment are approximations.
import * as T from 'three';
import {sitePhoto} from './photo10.js';
import {stoneMaps,detail9} from './skin9.js';

export const meiClip12 = `
 if(p.x>328.&&p.x<416.&&p.z> -105.&&p.z< -74.&&p.y>133.9&&p.y<151.6){
   float north=-97.33+.00455*(p.x-388.)*(p.x-388.);
   float west=-89.76-.0037*(p.x-346.)*(p.x-346.);
   if(p.x>=376.28&&p.x<=415.66-.13*(p.z-north)&&p.z>north-1.83&&p.z<north+14.29&&p.y>134.31)discard;
   if(p.x>=329.24&&p.x<=362.02&&p.z>west-1.24&&p.z<west+14.55&&p.y>134.92)discard;
   if(p.x>347.75&&p.x<378.71&&p.z> -102.4&&p.z< -86.74&&p.y>135.22&&p.y<144.)discard;
 }
`;

export function addMei12(scene){
 const parts=[],sashes=[];
 const sheet=[896,1280,2240,2944];
 const texture=sitePhoto('mei-yun.jpg',sheet);
 const u=x=>(x*9248/1900-sheet[0])/sheet[2],v=y=>(y*6936/1425-sheet[1])/sheet[3];
 // Four measured image coordinates per opening, on the original 9248 px photograph.
 const samples=[
 [260,285,302,297,288,411,248,399],[380,321,417,331,407,442,369,431],
 [483,353,517,363,507,470,476,460],[583,387,613,396,605,497,578,488],
 [238,470,283,479,268,608,225,597],[362,495,403,504,393,627,351,619],
 [467,522,505,531,497,649,462,639],[576,548,605,556,597,668,568,660],
 [214,668,260,673,246,811,199,806],[345,690,386,696,377,823,334,817],
 [455,707,495,714,487,840,448,836]
 ];
 const pale=0xe3e3e0,lip=0xf4f3eb,metal=0xbcc0c6,shadow=0x909ba8;
 const transform=new T.Object3D();
 function box(x,y,z,w,h,d,col,rot=0,sample=-1){
   transform.position.set(x,y,z);
   transform.rotation.y=rot;
   transform.scale.set(w,h,d);
   transform.updateMatrix();
   const tint=new T.Color(col);
   (sample>=0?sashes:parts).push([transform.matrix.clone(),tint,sample]);
 }
 function wing(x0,x1,curve,slope,top,base,count,east){
   const step=(x1-x0)/count;
   const depth=east?13.24:13.66;
   const belt=top-.57;
   for(let i=0;i<count;i++){
     const x=x0+(i+.5)*step, z=curve(x), a=Math.atan(slope(x)),cs=Math.cos(a),sn=Math.sin(a);
     const span=step/cs;
     // local u runs along the bays, v goes from the street to the garden.
     const place=(u,y,v,w,h,t,c,s=-1)=>box(x+cs*u-sn*v,y,z+sn*u+cs*v,w,h,t,c,-a,s);
     place(0,(belt+base)/2,depth/2,span+.24,belt-base,depth-.16,pale);
     place(0,belt+.012,depth/2,span+.33,.10,depth,0xc7c4b9);
     // A narrow recessed roof spine, folded skylights and standing seams.
     place(0,belt+.115,depth*.48,span+.105,.185,3.69,0xe6e3d7);
     place(0,belt+.216,depth*.48,span+.101,.065,2.98,0x8293a2);
     place(-span*.5,belt+.28,depth*.48,.08,.12,3.67,metal);
     for(const k of [-1,1]){
       place(0,belt+.15,depth*.48+k*1.84,span+.13,.29,.16,lip);
       place(-span*.5,belt+.075,depth*.48+k*3.78,.046,.075,3.44,0xe2dfda);
     }
     for(const sign of [-1,1]){
       const v=sign<0?0:depth;
       const wall=(u,y,t,w,h,d,c,s=-1)=>place(u,y,v+sign*t,w,h,d,c,s);
       wall(0,(belt+base)/2,.012,span+.24,belt-base,.204,pale);
       wall(0,top-.27,.025,span+.28,.57,.19,lip);
       wall(0,top+.03,.03,span+.24,.062,.248,0xb5b5b2);
       wall(0,top+.25,.014,span+.23,.045,.045,metal);
       wall(-span*.5,top+.13,0,.046,.24,.05,metal);
       for(let j=0;j<3;j++){
         const y=top-2.474-3.116*j;
         const sample=(i*7+j*5+(east?0:1)+(sign>0?3:0))%samples.length;
         const width=.662+.024*(i%2);
         wall(0,y,.117,width+.17,2.28,.055,0x9ba0aa);
         wall(0,y,.155,width+.092,2.21,.048,0x485662);
         wall(0,y,.188,width,2.094,.032,0xfdfdfd,sample);
         for(const k of [-1,1]){
          wall(k*(width*.5+.044),y,.228,.065,2.24,.23,0xd5d9dc);
          wall(0,y+k*1.09,.229,width+.19,.077,.26,k<0?lip:metal);
         }
         wall(0,y+.57,.221,width+.06,.071,.073,0xe2e4e4);
         wall(0,y-.42,.212,width,.021,.038,0x74858e);
         wall(0,y-1.213,.136,width+.17,.071,.044,0xb9bec4);
       }
       // Vertical white sun screens are projected out in front of the glass.
       const fins=i%2===0?4:6;
       for(let k=0;k<fins;k++){
         const u=-span*.5+(k-(fins-1)*.5)*.108;
         wall(u,top-6.037,.326,.054,12.86,.427,0xe3e6ea);
         wall(u,top-6.037,.548,.052,12.86,.027,0xcbd0d9);
       }
       for(let k=0;k<4;k++)
        wall(-span*.5,top-1.05-k*3.04,.245,fins*.108,.058,.155,shadow);
       if(i%2===1) {
        wall(0,top-11.37,.139,.486,.895,.104,0x808285);
        for(let k=0;k<8;k++)wall(0,top-11.703+k*.095,.198,.47,.038,.04,0xc4c5c1);
       }
     }
   }
   for(const x of [x0,x1]){
     const a=Math.atan(slope(x)),sign=x===x1?1:-1;
     const end=(d,y,t,w,h,r,c)=>box(x-d*Math.sin(a)+sign*t*Math.cos(a),y,curve(x)+d*Math.cos(a)+sign*t*Math.sin(a),r,h,w,c,-a);
     end(depth/2,(base+top)/2,.03,depth+.38,top-base,.57,0xe8e6df);
     end(depth/2,top+.017,.03,depth+.47,.094,.59,lip);
     for(const d of [1.75,6.6]){
       end(d,top-2.2,.33,.62,1.45,.065,0x7a8894);
       end(d,top-2.22,.372,.51,1.29,.038,0x35424d);
       end(d,top-2.77,.42,.77,.079,.22,lip);
     }
     end(depth*.466,top-5.65,.34,1.02,2.10,.09,0x374047);
     end(depth*.466,top-4.53,.44,1.38,.1,.38,0xd4d2cc);
   }
 }
 wing(377.72,414.77,x=>-97.33+.00455*(x-388)**2,x=>.0091*(x-388),148.89,127.86,22,true);
 wing(330.35,361.16,x=>-89.76-.0037*(x-346)**2,x=>-.0074*(x-346),149.08,127.57,18,false);
 // Glazed entrance connecting both wings and roof-level access.
 box(363.22,137.77,-94.66,31.4,8.19,15.98,0x648285);
 for(let i=0;i<21;i++){
   const x=348.22+i*1.496;
   box(x,138.31,-102.76,1.448,6.93,.14,i%5?0x71969c:0x5b777d);
   box(x-.735,138.32,-102.86,.085,7.02,.205,0xe0e2de);
 }
 for(let k=0;k<3;k++)box(363.21,135.06+k*3.24,-102.87,31.52,.092,.23,metal);
 box(363.24,141.88,-94.58,31.77,.45,16.83,lip);
 box(363.24,142.13,-94.58,31.44,.083,16.4,0xb0b7b7);
 box(363.24,142.275,-94.58,30.97,.234,2.46,0xc1cacd);
 for(const z of [-102.65,-86.51])box(363.2,142.45,z,31.62,.89,.14,0xdfdedd);
 // Service channels, roof vents and raised seams on the lower volume.
 for(let i=0;i<22;i++){
   const x=348.60+1.394*i;
   box(x,142.39,-94.54,.045,.07,2.51,metal);
   box(x,142.188,-98.99,.032,.025,6.32,metal);
 }
 for(const z of [-87.14,-101.83]){
  box(363.18,142.29,z,31.17,.125,.19,0x9a9c99);
  box(363.18,142.37,z,31.24,.028,.158,lip);
 }
 for(const x of [384.43,388.49]){
   const z=-91.25;
   box(x,148.67,z,2.82,.44,2.8,0x909a9d);
   box(x,149.48,z,2.21,1.42,2.22,0x59707a);
   for(let j=0;j<9;j++)box(x,148.89+j*.147,z,2.29,.055,2.27,0x98a8a6);
   box(x,150.21,z,2.33,.095,2.36,0xc7cfd1);
   box(x,150.28,z,1.67,.05,1.65,0x384953);
   for(let j=-5;j<=5;j++)box(x+j*.14,150.321,z,.032,.033,1.61,0x859199);
 }
 for(const x of [397.55,404.23,410.91]){
   box(x,148.66,-89.32,5.80,.53,1.57,0xc0c0b6);
   box(x,148.96,-89.32,5.94,.105,1.65,0xdbdacf);
 }
 function batch(list,photo){
  const g=new T.BoxGeometry(), corners=[],bottom=[];
  const mat=new T.ShaderMaterial({
   uniforms:photo?{...stoneMaps,glassPhoto:{value:texture}}:{},
   defines:photo?{USE_PLATE:1}:{},
   vertexShader:`
    varying vec3 c,p,n;
    varying vec2 tex;
    #ifdef USE_PLATE
     attribute vec4 upperQ,lowerQ;
    #endif
    void main(){
     p=(instanceMatrix*vec4(position,1.)).xyz;
     n=normalize(mat3(instanceMatrix)*normal);
     c=instanceColor;
     #ifdef USE_PLATE
      float u=normal.z<0.?uv.x:1.-uv.x;
      tex=mix(mix(lowerQ.xy,lowerQ.zw,u),mix(upperQ.xy,upperQ.zw,u),uv.y);
      tex.y=1.-tex.y;
     #endif
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
   fragmentShader:(photo?detail9:'')+`
    varying vec3 c,p,n;
    varying vec2 tex;
    #ifdef USE_PLATE
     uniform sampler2D glassPhoto;
    #endif
    void main(){
     vec3 color=c;
     #ifdef USE_PLATE
       color=texture2D(glassPhoto,tex).rgb;
       color=pane9(color,p,normalize(n),6.,.54);
     #else
       vec3 normal=normalize(n);
       float l=max(0.,dot(normal,normalize(vec3(.5,1.,.41))));
       
       color*=vec3(.61,.66,.72)+vec3(.40,.33,.27)*l;
       color*=.68+.32*smoothstep(129.,140.,p.y);
       float grain=fract(sin(dot(floor(p*98.),vec3(12.78,41.42,81.63)))*1794.15)-.5;
       float east=step(374.,p.x);
       float entry=step(347.,p.x)*step(p.x,379.)*step(p.z,-91.)*step(p.y,142.94);
       float roof=mix(149.08,148.89,east);
       float bay=mix((p.x-330.35)/1.71166,(p.x-377.72)/1.68409,east);
       float hub=abs(fract(bay+.5)-.5)*1.69;
       float fin=1.-smoothstep(.14,.51,hub);
       float theWall=smoothstep(.89,1.,abs(normal.z))*(1.-entry);
       float belowHead=fract((roof-p.y-1.24)/3.116);
       float lintel=(1.-smoothstep(.0,.076,belowHead))*step(roof-10.2,p.y);
       color*=1.-(.24*fin+.21*lintel)*theWall;
       if(entry>.5 && abs(normal.z)>.97 && p.z< -102.54 && c.r<.28){
          float h=smoothstep(134.,142.,p.y);
          color*=.76+.18*h+.046*cos(p.x*7.5);
       }
       if(normal.y>.98&&p.y>141.76){
         vec2 panel=p.xz*vec2(1.13,1.75);
         vec2 f=abs(fract(panel+.5)-.5);
         vec2 line=1.-smoothstep(vec2(.002),max(fwidth(panel)*.78,vec2(.012)),f);
         color*=1.-max(line.x,line.y)*.10;
       }
       color+=grain*.018*(1.-smoothstep(12.,48.,length(p-cameraPosition)));
     #endif
     gl_FragColor=vec4(max(color,vec3(0.)),1.);
     #include <colorspace_fragment>
    }`,toneMapped:false});
  const mesh=new T.InstancedMesh(g,mat,list.length);
  list.forEach(([m,c,q],i)=>{
   mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);
   if(photo){
    const [a,b,d,e,f,h,j,k]=samples[q];
    corners.push(u(a),v(b),u(d),v(e));
    bottom.push(u(j),v(k),u(f),v(h));
   }
  });
  if(photo){
   g.setAttribute('upperQ',new T.InstancedBufferAttribute(new Float32Array(corners),4));
   g.setAttribute('lowerQ',new T.InstancedBufferAttribute(new Float32Array(bottom),4));
  }
  mesh.name=photo?'Mei Yun Tang / photographic glazing':'Mei Yun Tang / fins, roof and frames';
  mesh.computeBoundingSphere();scene.add(mesh);
 }
 batch(parts,false);batch(sashes,true);
}
