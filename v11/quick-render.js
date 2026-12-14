// Canvas 2D height-field renderer. The two maps use the same coordinates as
// pilot.js. Each column walks towards the horizon, drawing only visible rows.
// All texture decoding and all canvas readbacks happen once, before takeoff.
import { clamp } from './pilot.js';
import { roadAt } from './strip10.js';

export const sources = [
  'quick-campus.webp', 'quick-elevation.png', 'quick-ridges.webp',
  'quick-relief.png', 'quick-sky.webp',
];
const TAU = Math.PI*2;
export function terrainData(images) {
  const stage = document.createElement('canvas');
  function unpack(img, size, rows, scalar) {
    if (img.naturalWidth!==size || img.naturalHeight!==rows) throw Error('地图尺寸与版本不符');
    stage.width=size;
    stage.height=rows;
    const ctx=stage.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(img,0,0);
    const rgba=ctx.getImageData(0,0,size,rows).data;
    if(!scalar) return new Uint32Array(rgba.buffer);
    const values=new Uint8Array(size*rows);
    for(let i=0;i<values.length;i++) values[i]=rgba[i*4];
    return values;
  }
  const land=unpack(images[0],2048,2048,false);
  const heights=unpack(images[1],2048,2048,true);
  const ridges=unpack(images[2],1024,1024,false);
  const far=unpack(images[3],1024,1024,true);
  const sky=unpack(images[4],2048,400,false);
  stage.width=stage.height=1;
  function ground(x,z) {
    const road=roadAt(x,z);
    if(road)return road.y;
    x=clamp(x+799.5,0,2046);z=clamp(z+1023.5,0,2046);
    const i=(x|0)+((z|0)<<11), a=x%1,b=z%1;
    return (heights[i]*(1-a)+heights[i+1]*a)*(1-b)
          +(heights[i+2048]*(1-a)+heights[i+2049]*a)*b;
  }
  return {land,heights,ridges,far,sky,ground};
}

// Perspective projection of the CU-11 livery in aircraft space. The +Z axis
// points forward, pitch pivots around the wings and the gear follows the pilot.
function drawAircraft(ctx,p,cx,cy,scale,view) {
  const bank=p.bank, elev=(view===2?.68:.31)+p.pitch*.7;
  const t=Math.cos(bank),s=Math.sin(bank),u=Math.cos(elev),v=Math.sin(elev);
  const yaw=(p.yaw-p.viewYaw),a=Math.sin(yaw),b=Math.cos(yaw);
  function project(x,y,z) {
    const transverse=x*t+y*s,up=y*t-x*s;
    const ahead=z*b-transverse*a,side=transverse*b+z*a;
    const k=scale*17/(17+ahead*u-up*v);
    return [cx+k*side,cy-k*(up*u+ahead*v)];
  }
  function poly(color,...pts) {
    ctx.fillStyle=color;ctx.beginPath();
    for(const point of pts)ctx.lineTo(...project(...point));
    ctx.closePath();ctx.fill();
  }
  const ink='#0b2339',red='#f95627',ochre='#ffb34b',blue='#205386';
  const white='#f9fbf4',shade='#a6bac6';
  function panel(sign) {
    const wing=(paint,...points)=>poly(paint,...points.map(([x,y,z])=>[x*sign,y,z]));
    const side=sign>0;
    wing(ink,[.22,0,-.84],[5.58,.22,-.42],[5.9,.56,.34],[.3,0,.88]);
    wing(side?white:'#e1ebef',[.23,.085,-.74],[5.45,.29,-.34],[5.76,.54,.29],[.28,.08,.89]);
    wing(blue,[.45,.12,-.72],[2.5,.185,-.57],[3.9,.25,.5],[3.25,.22,.57]);
    wing(ink,[.45,.13,-.73],[2.24,.19,-.6],[3.45,.235,.57],[2.96,.22,.62]);
    wing(red,[1.55,.16,-.65],[1.8,.17,-.64],[3.2,.24,.6],[3.02,.23,.62]);
    wing(red,[5.2,.33,-.33],[5.59,.29,-.38],[5.88,.59,.33],[5.55,.53,.34]);
    wing(ochre,[5.49,.52,.06],[5.79,.54,.08],[5.9,.58,.34],[5.58,.58,.32]);
    wing(side?'#14d8a7':'#ff4926',[5.57,.25,-.42],[5.93,.64,.32],[5.77,.62,.34]);
    if(p.gear>.05){
      const h=-.87*p.gear+.12*p.compression;
      wing('#546474',[.23,-.16,-.4],[.96,h,-.53],[.88,h,-.53],[.16,-.16,-.4]);
      ctx.fillStyle='#122233';
      ctx.beginPath();ctx.ellipse(...project(.94,h,-.5),scale*.1,scale*.21*p.gear,bank,0,TAU);ctx.fill();
    }
  }
  panel(-1); panel(1);
  const sections=[
    [2.58,.10,.04,.14],[2.1,.35,.02,.33],[1.32,.53,.14,.54],[.57,.6,.24,.69],
    [-.22,.59,.21,.63],[-.87,.47,.08,.44],[-1.9,.24,.18,.23],[-3.12,.12,.34,.13],
  ];
  const paints=[ink,ink,blue,white,'#e2eaf1',shade,ink,ink];
  for(let i=1;i<sections.length;i++){
    function ring(j,k) {
      const [z,w,y,r]=sections[j],theta=(k-4)*Math.PI/8;
      return [Math.sin(theta)*w,y+Math.cos(theta)*r,z];
    }
    for(let k=0;k<8;k++){
      const glass=i>=3&&i<=5&&k>=1&&k<=6;
      const c=glass?['','#102b45','#24415a','#49728b','#8eafbf','#294b64','#10293e'][k]:paints[k];
      poly(c,ring(i-1,k),ring(i-1,k+1),ring(i,k+1),ring(i,k));
    }
  }
  for(const q of [-1,1]){
    poly(ink,[0,.33,-2.33],[q*1.82,.39,-2.83],[q*1.83,.37,-3.3],[0,.31,-3.13]);
    poly(white,[0,.38,-2.32],[q*1.78,.44,-2.8],[q*1.8,.43,-3.18],[0,.37,-3.08]);
    poly(red,[q*1.25,.45,-2.67],[q*1.56,.45,-2.74],[q*1.74,.45,-3.18],[q*1.4,.45,-3.15]);
  }
  poly(ink,[-.08,.34,-3.2],[0,1.56,-3.3],[.07,1.52,-2.97],[.10,.38,-2.04]);
  poly(white,[-.05,.4,-3.2],[0,1.5,-3.3],[.05,1.52,-2.96],[.04,.42,-2.34]);
  poly(red,[-.05,1.26,-3.2],[0,1.58,-3.3],[.06,1.52,-2.96],[.055,1.27,-2.85]);
}

export function createView(canvas,map) {
  const {land,heights,ridges,far,sky,ground}=map;
  const ctx=canvas.getContext('2d',{alpha:false});
  let w,h,frame,rgba,depth,project,columns,skyRows,fog,slopes;
  function resize(width,height) {
    if(width===w&&height===h)return;
    w=canvas.width=width;
    h=canvas.height=height;
    frame=ctx.createImageData(w,h);rgba=new Uint32Array(frame.data.buffer);
    columns=new Int32Array(w);
    skyRows=new Int32Array(h);
    slopes=new Float32Array(w);
    depth=[];fog=[];
    // Dense samples near the camera, coarser spacing on distant slopes.
    for(let d=2;d<6900;d+=d<75?.58:d<410?1.22:d<1200?2.4:d<2200?6:17){
      depth.push(d);
      fog.push(Math.floor(246*(1-Math.exp(-d*.00054))));
    }
    depth=Float32Array.from(depth);fog=Uint8Array.from(fog);
  }
  function draw(p,view=0) {
    const front=view===1,overhead=view===2;
    const yaw=p.viewYaw;
    const sine=Math.sin(yaw),cosine=Math.cos(yaw);
    const close=clamp((p.above-1)/28,0,1);
    const f=Math.max(h*1.08,w*.72);
    const chase=front?0:overhead?42:21;
    const cx=p.x-chase*sine,cz=p.z+chase*cosine;
    const cy=Math.max(ground(cx,cz)+2.6,p.y+(front?.8:overhead?29:6.4));
    const horizon=h*(overhead?-.06:.31-.035*close)+p.pitch*f*.36;
    const skyAt=2048*(.27+yaw/TAU);
    for(let y=0;y<h;y++) skyRows[y]=clamp(Math.floor(393+(y-horizon)*315/f),0,399)*2048;
    for(let x=0;x<w;x++){
      const slope=(x-w*.5)/f;slopes[x]=slope;
      columns[x]=Math.floor(skyAt+Math.atan(slope)*2048/TAU)&2047;
    }
    // Pixels are opaque RGBA in the native little-endian ImageData buffer.
    for(let x=0;x<w;x++){
      const dx=sine+cosine*slopes[x],dz=-cosine+sine*slopes[x];
      let bottom=h;
      for(let k=0;k<depth.length && bottom>0;k++){
        const d=depth[k],gx=cx+dx*d,gz=cz+dz*d;
        const ix=Math.floor(gx)+800,iz=Math.floor(gz)+1024;
        const near=((ix|iz)>>>0)<2048;
        const key=near?ix+(iz<<11):((gx+8192)>>4)+(((gz+8192)>>4)<<10);
        const elevation=near?heights[key]:4*(far[key]||0);
        const top=Math.max(0,Math.round(horizon+(cy-elevation)*f/d));
        if(top>=bottom)continue;
        const c=near?land[key]:ridges[key],air=fog[k],alpha=256-air;
        let r=c&255,g=(c>>>8)&255,b=(c>>>16)&255;
        const span=bottom-top;
        const wall=near&&span*d/f>3.1&&span>2&&elevation>5;
        const building=wall&&Math.max(r,g,b)-Math.min(r,g,b)<46&&r+g+b>272;
        if(elevation<=1&&(gx>835||Math.abs(gz)>880)&&b>r){
          r=40;g=109;b=143;
        }
        r=(r*alpha+183*air)>>8;g=(g*alpha+208*air)>>8;b=(b*alpha+225*air)>>8;
        const color=0xff000000|(b<<16)|(g<<8)|r;
        let dst=x+top*w;
        if(wall){
          // The survey only supplies roof colours from above. Use alternating
          // stories for vertical drops, shaded green for steep tree crowns.
          const floorPitch=3.65*f/d;
          const light=building?.83:.80;
          const shade=0xff000000|((b*light|0)<<16)|((g*light|0)<<8)|(r*light|0);
          const glass=0xff000000|(((b*.65+21)|0)<<16)|(((g*.55+17)|0)<<8)|((r*.50+13)|0);
          rgba[dst]=color;dst+=w;
          for(let y=1;y<span;y++,dst+=w){
            rgba[dst]=building&&floorPitch>2.3&&y%floorPitch>floorPitch*.47?glass:shade;
          }
        }else{
          for(let y=top;y<bottom;y++,dst+=w)rgba[dst]=color;
        }
        bottom=top;
      }
      for(let y=0,dst=x;y<bottom;y++,dst+=w){
        const pixel=sky[skyRows[y]+columns[x]];
        const a=clamp(Math.round((horizon-y)*850/f),55,228);
        rgba[dst]=0xff000000|((((pixel>>>16&255)*a+232*(256-a))>>8)<<16)
          |((((pixel>>>8&255)*a+216*(256-a))>>8)<<8)|(((pixel&255)*a+194*(256-a))>>8);
      }
    }
    ctx.putImageData(frame,0,0);
    if(!front){
      const size=Math.min(w*.36,h*.59);
      drawAircraft(ctx,p,w*.5,h*(overhead?.53:.595),size/11.8,view);
    }
    project=(x,z,y)=>{
      const ex=x-cx,ez=z-cz,d=sine*ex-cosine*ez;
      if(d<38)return null;
      return [(w*.5+(ex*cosine+ez*sine)*f/d)/w,(horizon+(cy-y)*f/d)/h,d];
    };
  }
  return {draw,resize,project:(...point)=>project(...point)};
}
