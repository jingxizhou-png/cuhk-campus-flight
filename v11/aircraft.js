import * as T from 'three';

// CU-11, a two-seat light sport aircraft. Units are metres, the nose points down -Z.
// Airframe and hinged surfaces share a draw call. The enamel and acrylic
// shader evaluates the sun against the world normal, so it needs no scene lights.
const vertexShader = `
attribute float part;
attribute vec4 hinge;
uniform vec3 command;
varying vec3 N,P,local,lightLocal,sight;
varying vec2 coord;
varying float skin;
void main(){
  vec3 p=position, n=normal;
  local=p;
  skin=part;
  coord=uv;
  if(hinge.z>0.0){
    // Split ailerons rotate in opposition. The elevator and rudder are
    // hinged about their spanwise and vertical axes respectively.
    float a=hinge.x*command.x+hinge.y*command.y;
    if(part==3.)a=command.z;
    float s=sin(a),c=cos(a);
    mat2 turn=mat2(c,-s,s,c);
    p.yz-=hinge.wz;
    if(part==3.){
      p.xz=turn*p.xz;
      n.xz=turn*n.xz;
    }else{
      p.yz=turn*p.yz;
      n.yz=turn*n.yz;
    }
    p.yz+=hinge.wz;
  }
  N=normalize((vec4(normalMatrix*n,0.)*viewMatrix).xyz);
  P=(modelMatrix*vec4(p,1.)).xyz;
  lightLocal=normalize((vec4(.66,.80,.42,0.)*modelMatrix).xyz);
  sight=(vec4(cameraPosition-P,0.)*modelMatrix).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
}`;
const fragmentShader = `
varying vec3 N,P,local,lightLocal,sight;
varying vec2 coord;
varying float skin;
uniform float strobe;
uniform sampler2D insignia;
float above(float x,float k){
  float w=max(.00019,.56*fwidth(x));
  return smoothstep(k-w,k+w,x);
}
float stroke(float x,float a,float b){return above(x,a)-above(x,b);}
float dots(float u){
  return (.5+.5*cos(u*6.283185))*(1.-smoothstep(.21,.65,fwidth(u)));
}
float ink(vec2 p){
  return texture2D(insignia,clamp(p,0.,1.)).a;
}
float shade(vec3 ray,vec3 center,vec3 size){
  vec3 p=(local-center)/size, rd=normalize(ray/size);
  vec3 nearPt=p-rd*min(0.,dot(rd,p));
  return 1.-smoothstep(.81,1.09,dot(nearPt,nearPt));
}
vec3 surround(vec3 r){
  // Sky highlights, a narrow horizon and reflected terrain stay in
  // world space as the aircraft banks through the light.
  float ridge=.033*sin(7.*r.x+3.*r.z)+.011*sin(17.*r.z-10.*r.x);
  float h=r.y-.018-ridge;
  float patches=sin(8.*r.z+15.*r.x+1.6*sin(r.x*15.+12.*r.y));
  vec3 ground=mix(vec3(.031,.049,.044),vec3(.105,.132,.117),.5+.5*patches);
  vec3 sky=mix(vec3(.91,.949,.99),vec3(.131,.35,.724),smoothstep(.032,.73,r.y));
  float haze=.44*sin(14.*r.y+3.*r.z+2.47*r.x)+.25*sin(26.*r.y-7.*r.x+2.*r.z)
            +.126*sin(37.*r.y+6.*r.x+15.*r.z);
  vec3 clouds=vec3(.99,.947,.907)*smoothstep(.12,.69,haze)*smoothstep(0.,.42,h);
  return mix(ground,sky+clouds*.43,smoothstep(-.041,.051,h));
}
void main(){
  #ifdef GLAZING
    vec3 n=-normalize(N);
  #else
    vec3 n=normalize(N)*(gl_FrontFacing?1.:-1.);
  #endif
  vec3 eye=normalize(cameraPosition-P);
  vec3 sun=normalize(vec3(.66,.80,.42));
  vec3 r=reflect(-eye,n);
  vec3 L=normalize(lightLocal);
  float t=coord.x,k=coord.y;
  float f=pow(1.-clamp(dot(n,eye),0.,1.),4.);
  float light=max(dot(r,sun),0.);
  float glint=pow(light,88.)*.199+pow(light,720.)*1.62;
  vec3 env=surround(r);
  vec3 pearl=vec3(.802,.823,.836);
  vec3 navy=vec3(.004,.024,.081);
  vec3 blue=vec3(.012,.079,.228);
  vec3 ember=vec3(1.,.099,.013);
  vec3 copper=vec3(1.,.414,.075);
  vec3 seal=vec3(.008,.013,.021);
  // A single continuous aperture is evaluated by both body and glass.
  float bay=(t+.494)/1.328;
  float frame=k-.288-.68*pow(abs(bay),3.08)-.068*smoothstep(-.51,1.,t);
  float arch=abs(t-.196-.385*(1.-k));
  float wind=abs(t+1.27+.446*(1.-k));
  float trim=min(min(arch-.036,wind-.018),frame);
  #ifdef GLAZING
    if(trim<0.)discard;
    #ifdef INNER_GLASS
    {
      gl_FragColor=vec4(.008,.026,.048,.524);
      #include <colorspace_fragment>
      return;
    }
    #endif
    float border=1.-smoothstep(.0,.074,trim);
    vec3 tint=mix(vec3(.013,.051,.072),vec3(.013,.066,.125),smoothstep(.18,1.,k));
    float ridge=.052+.02*sin(4.*r.x+5.*r.z);
    float reflected=exp(-8.8*abs(r.y-ridge));
    float horizon=exp(-92.*abs(r.y-ridge));
    vec3 glaze=tint+env*(.098+.69*f+.283*reflected)+vec3(.81,.913,1.)*(horizon*.165+glint);
    float coating=smoothstep(.04,.85,f+.36*abs(r.y));
    glaze=mix(glaze,glaze*vec3(.91,1.08,1.17),coating);
    glaze*=1.-.45*border;
    gl_FragColor=vec4(glaze,.642+.251*f+.092*border+.20*glint);
  #else
    vec3 col=pearl;
    float gloss=.79,ao=1.,shadow=0.;
    if(skin<.5){
      // The continuous belly ribbon sweeps up around the tail. The
      // metallic keyline is narrower and keeps a clean negative space.
      float y=local.y;
      float tail=smoothstep(.28,3.16,t);
      float line=-.172-.164*exp(-1.47*pow(abs(t+.42),2.))+.307*tail+.148*(1.-smoothstep(-2.8,-1.43,t));
      float w=1.-.668*smoothstep(.54,2.921,t);
      float belt=(y-line)/w;
      col=mix(navy,pearl,above(belt,0.));
      col=mix(col,blue,stroke(belt,-.093,-.004));
      col=mix(col,ember,stroke(belt,.027,.115));
      col=mix(col,copper,stroke(belt,.098,.115));
      col=mix(col,navy,stroke(belt,.137,.155));
      // Back-swept wedges flow from the sill to the wing saddle.
      float aft=t+.702*y;
      float sweep=.176+.197*smoothstep(-1.5,.3,t)-.190*smoothstep(.3,1.17,t);
      col=mix(col,navy,above(y,sweep)*stroke(aft,-1.80,.421));
      col=mix(col,navy,stroke(aft,.412,.788)*above(belt,.178));
      col=mix(col,ember,stroke(aft,.808,.942)*above(belt,.178));
      col=mix(col,copper,stroke(aft,.963,1.011)*above(belt,.178));
      // Registration is right-reading on both fuselage sides.
      vec2 lettering=vec2(.5-sign(local.x)*(t-1.604)/1.02,.5+(y-.188-.052*(t-1.561))/.247);
      col=mix(col,navy,ink(lettering));
      col*=1.-.22*(stroke(t,-2.321,-2.312)+stroke(t,-1.91,-1.90)+stroke(t,1.07,1.079));
      col*=1.-.13*stroke(t,-2.30,-2.27)*dots(k*9.);
      // Elliptical engine service panel and three cowling louvers.
      float hatch=length(vec2((t+2.085)/.208,(y-.117)/.123));
      col*=1.-.26*stroke(hatch,.969,1.);
      float duct=t-.32*y;
      float slot=stroke(duct,-2.21,-2.169)+stroke(duct,-2.124,-2.083)+stroke(duct,-2.038,-1.997);
      col=mix(col,seal,slot*stroke(y,.05,.164));
      col=mix(col,navy,1.-above(t,-2.697));
      col=mix(col,ember,stroke(t,-2.831,-2.761));
      col=mix(col,copper,stroke(t,-2.758,-2.741));
      col=mix(col,seal,stroke(t,-2.717,-2.682));
      col=mix(col,pearl,1.-above(t,-3.096));
      if(frame>-.065){
        if(trim>=0.)discard;
        col=mix(col,navy,above(frame,-.061));
        col=mix(col,seal,above(frame,-.018));
        col=mix(col,pearl,above(frame,-.041)*stroke(frame,-.054,-.032));
        col=mix(col,navy,(1.-above(arch,.028))*above(frame,-.033));
        col=mix(col,copper,stroke(arch,.021,.026)*above(frame,.009));
      }
      if(gl_FrontFacing){
        col=mix(vec3(.032,.043,.055),seal,smoothstep(.0,.451,y));
        gloss=.062;
      }
      ao-=.264*(1.-smoothstep(-.343,.016,y))*(1.-smoothstep(.37,1.25,abs(t)));
    }else if(skin<1.5){
      // Left and right graphics are mirrored in plan. All stripes
      // are in airfoil coordinates, including the upturned tips.
      float sweep=t+(.286-.171*t)*k+.048*k*k;
      float paint=above(sweep,.779);
      col=mix(col,navy,paint);
      col=mix(col,blue,stroke(sweep,.796,.934)*(.20+.80*pow(k,1.4)));
      col=mix(col,navy,stroke(sweep,.696,.711));
      col=mix(col,ember,stroke(sweep,.726,.768));
      col=mix(col,copper,stroke(sweep,.729,.739));
      float flare=t-.047*k;
      col=mix(col,pearl,stroke(flare,.865,.883));
      col=mix(col,ember,above(flare,.886));
      col=mix(col,copper,stroke(flare,.889,.897));
      col=mix(col,navy,above(flare,.927));
      col=mix(col,ember,above(t,.973));
      col=mix(col,copper,stroke(t,.965,.972));
      col=mix(col,navy,stroke(t,.068,.122)*stroke(k,.397,.985));
      if(local.x<0.){
        vec2 v=vec2((.519-t)*2.92,(.729-k)*2.28);
        col=mix(col,navy,ink(v));
      }
      if(local.x>0.){
        vec2 uv=vec2((local.x-1.676)/1.075,(-local.z+.152)/.856);
        float stripe=uv.y-.48*uv.x;
        float stem=uv.x-.439*uv.y;
        float a=stroke(stripe,.125,.29)*stroke(stem,.065,.794);
        float b=stroke(stripe,-.022,.083)*stroke(stem,.153,.708);
        float c=stroke(stripe,-.144,-.058)*stroke(stem,.241,.592);
        col=mix(col,navy,a);
        col=mix(col,ember,b);
        col=mix(col,copper,c);
      }
      float seam=stroke(k,.744,.755)+stroke(k,.100,.106)+stroke(t,.493,.496)*above(k,.74)
                +stroke(t,.904,.908)*above(k,.74)+stroke(t,.298,.2992)*stroke(k,.11,.74);
      col*=1.-min(1.,seam)*.53;
      col*=1.-.08*above(k,.756);
      col*=1.-.21*dots(t*74.)*(stroke(k,.706,.718)+stroke(k,.117,.128));
      col+=.023*stroke(k,.756,.765);
      float cap=length(vec2((t-.163)*3.64,k-.272));
      col=mix(col,vec3(.233,.263,.30),1.-above(cap,.038));
      col=mix(col,seal,stroke(cap,.027,.032));
      col=mix(col,pearl,1.-above(cap,.011));
      ao=.54+.46*smoothstep(.044,.178,t);
      shadow=max(shade(L,vec3(0.,.294,-.46),vec3(.604,.672,1.61)),
                 shade(L,vec3(0.,.082,-.146),vec3(.581,.474,2.22)));
    }else if(skin<2.5){
      float tip=t+.21*k+.032*k*k;
      col=mix(col,navy,above(tip,.726));
      col=mix(col,blue,stroke(tip,.849,.935));
      col=mix(col,ember,stroke(tip,.623,.694));
      col=mix(col,copper,stroke(tip,.598,.619));
      col=mix(col,ember,above(t,.928));
      col*=1.-stroke(k,.688,.704)*.57;
      ao=.604+.396*smoothstep(.018,.233,t);
      float toFin=-local.x/(abs(L.x)>.01?L.x:.01);
      vec3 h=local+toFin*L;
      float level=(h.y-.156)/1.461;
      float edge=1.605+1.417*level-.375*exp(-8.2*max(0.,level));
      float mask=min(min(1.-level,level),min(h.z-edge,3.423+.342*level-h.z));
      shadow=step(.0,toFin)*smoothstep(-.042,.042,mask);
    }else if(skin<3.5){
      // Three tapered cuts in the fin read as an ascending wing.
      vec2 v=vec2((local.z-2.508)/.849,(local.y-.496)/.864);
      float height=t+.35*k;
      col=mix(col,navy,above(height,.206));
      col=mix(col,blue,stroke(height,.33,.659)*.366);
      col=mix(col,ember,stroke(height,.139,.192));
      col=mix(col,copper,stroke(height,.103,.131));
      float stripe=v.y-.525*v.x;
      float stem=v.x-.524*v.y;
      float a=stroke(stripe,.12,.295)*stroke(stem,.067,.764);
      float b=stroke(stripe,-.022,.083)*stroke(stem,.162,.654);
      float c=stroke(stripe,-.147,-.053)*stroke(stem,.274,.556);
      col=mix(col,pearl,a);
      col=mix(col,ember,b);
      col=mix(col,copper,c);
      col=mix(col,copper,stroke(t,.885,.907));
      col=mix(col,ember,above(t,.929));
      col*=1.-stroke(k,.719,.733)*.598;
      ao=.667+.333*smoothstep(.01,.239,t);
    }else if(skin<4.5){
      col=seal;gloss=.16;
    }else if(skin<5.5){
      col=vec3(.286,.311,.322);gloss=1.47;
    }else if(skin<8.5){
      col=skin<6.5?vec3(1.,.006,.002):skin<7.5?vec3(.001,1.,.33):vec3(1.,.956,.832);
      gl_FragColor=vec4(col*(skin<7.5?1.56:.488+strobe),1.);
      #include <colorspace_fragment>
      return;
    }else if(skin>12.5){
      float lamp=smoothstep(.26,.916,dot(eye,n));
      gl_FragColor=vec4(mix(vec3(.42,.481,.51),vec3(1.,.926,.76),lamp)+glint,1.);
      #include <colorspace_fragment>
      return;
    }else{
      col=skin<9.5?vec3(.014,.023,.038):skin<10.5?vec3(.043,.061,.077)
          :skin<11.5?vec3(.18,.116,.071):vec3(.85,.124,.029);
      ao=.72;
      gloss=.046;
    }
    vec3 diffuse=mix(vec3(.24,.255,.276),vec3(.474,.537,.636),.5+.5*n.y);
    diffuse+=vec3(.712,.636,.523)*max(dot(n,sun),0.)*(1.-.91*shadow);
    glint*=1.-shadow;
    vec3 finish=col*diffuse+gloss*(.021+.173*f)*env+vec3(glint*gloss);
    gl_FragColor=vec4(ao*finish,1.);
  #endif
  #include <colorspace_fragment>
}`;

export function createAircraft() {
  const root = new T.Group();
  root.name = 'CU-11 · light sport aircraft';
  const { sin, cos, PI } = Math;
  const pos = [],
    uv = [],
    type = [],
    joints = [],
    indices = [];
  function sheet(part, m, n, section) {
    const first = pos.length / 3;
    for (let i = 0; i <= m; i++)
      for (let j = 0; j <= n; j++) {
        const [x, y, z, u, v, l = 0, e = 0, h = 0, midY = 0] = section(i / m, j / n);
        pos.push(x, y, z);
        type.push(part);
        uv.push(u, v);
        joints.push(l, e, h, midY);
        if (i && j) {
          const a = first + (i - 1) * (n + 1) + j - 1,
            b = a + n + 1;
          indices.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
  }
  function bulb(part, x, y, z, w, h, d) {
    sheet(part, 8, 12, (u, v) => {
      const a = (u - 0.5) * PI,
        b = 2 * PI * v;
      return [x + w * cos(a) * cos(b), y + h * sin(a), z + d * cos(a) * sin(b), u, v];
    });
  }
  // Cross sections are [longitudinal station, semi-beam, keel, deck,
  // canopy height]. The turtle deck runs into the base of the fin.
  const stations = [
    [-3.148,.001,.024,.028,0],
    [-3.127,.062,-.036,.088,0],
    [-3.074,.114,-.088,.140,0],
    [-2.968,.166,-.140,.192,0],
    [-2.817,.203,-.177,.229,0],
    [-2.728,.210,-.184,.236,0],
    [-2.684,.201,-.175,.227,0],
    [-2.646,.248,-.221,.274,0],
    [-2.514,.341,-.334,.333,0],
    [-2.235,.437,-.433,.385,0],
    [-1.915,.498,-.494,.410,0],
    [-1.681,.532,-.526,.424,.089],
    [-1.381,.570,-.553,.431,.287],
    [-1.036,.601,-.577,.439,.440],
    [-.611,.617,-.579,.448,.512],
    [-.215,.602,-.543,.461,.503],
    [.206,.565,-.486,.472,.392],
    [.616,.512,-.410,.485,.203],
    [1.030,.451,-.322,.486,.064],
    [1.566,.357,-.209,.464,0],
    [2.111,.261,-.099,.385,0],
    [2.641,.180,.008,.320,0],
    [3.041,.141,.059,.282,0],
    [3.318,.102,.101,.250,0],
    [3.515,.056,.142,.223,0],
    [3.603,.003,.179,.186,0],
  ];
  const splines = [0,1,2,3,4].map(k =>
    new T.SplineCurve(stations.map((a,i)=>new T.Vector2(i,a[k]))));
  const samples = (stations.length-1)*6;
  const loft = Array.from({length:samples+1},(_,i)=>splines.map(s=>s.getPoint(i/samples).y));
  sheet(0,samples,72,(u,v)=>{
    const [z,rx,b,t,h]=loft[Math.round(samples*u)],a=2*PI*v-PI*.5,k=sin(a);
    const brow=Math.max(k,0);
    const width=rx*cos(a)*(1+.17*h*brow+.045*h*brow**2);
    return [width,(b+t+(t-b)*k)*.5+h*brow**1.19,z,z,k];
  });
  const hullEnd=indices.length;
  // Thickness follows a closed trailing-edge section. Root fillets and
  // washout are continuous across the flap and aileron seams.
  function foil(id,side,start,end,spanCuts,from,to,chordCuts,hinged=false){
    const elevator=id===2,fin=id===3;
    const first=type.length;
    for(const face of [1,-1]){
      sheet(id,spanCuts,chordCuts,(u,v)=>{
        const s=start+(end-start)*u, q=from+(to-from)*(.5-.5*cos(v*PI));
        const bend=Math.max(0,(s-.842)/.158);
        const tip=Math.max(0,(s-.932)/.068);
        const lead=fin
          ?1.605+1.417*s-.375*Math.exp(-8.2*s)+.111*tip**3
          :elevator
          ?2.338+.602*s+.124*s*s+.081*tip**2
          :-1.178+.782*s+.394*s*s+.263*bend**2;
        const trailing=fin
          ?3.423+.342*s-.058*tip**4
          :elevator
          ?3.438+.111*s-.083*tip**3
          :.665-.285*s+.265*s*s+.059*bend**2-.071*tip**3+.187*Math.exp(-s*s*58);
        const chord=trailing-lead;
        const thick=(fin?.106:elevator?.114:.149-.047*s)*5*chord*
          (.2969*Math.sqrt(q)-.126*q-.3516*q*q+.2843*q**3-.1036*q**4);
        const taper=Math.sqrt(Math.max(0,1-tip**7));
        const fat=face*thick*taper;
        const x=fin?fat:side*(elevator?1.805*s:5.857*s);
        const z=lead+q*chord;
        const camber=k=>-.204+.447*s+.075*s*s+.485*bend**3+
          chord*(.094*k*(1-k)-(.034-.039*s)*(k-.5));
        const mid=elevator?.194+.109*s+.038*s*s:camber(q);
        // Smooth fillet at the wing saddle without a second surface.
        const saddle=id===1&&face===1?.29*Math.max(0,1-s/.177)**2.8*Math.sqrt(q*(1-q)):0;
        const y=fin?.156+1.461*s:mid+fat+saddle;
        const pivot=fin?0:elevator?mid:camber(from);
        return [x,y,z,s,q,id===1?side:0,elevator?1:0,hinged?lead+from*chord:0,pivot];
      });
    }
    // Independent rib faces follow the hinges, including the narrow
    // end-grain revealed at the inboard and outboard aileron cuts.
    const stride=chordCuts+1, lower=(spanCuts+1)*stride;
    function closeRib(offset,skip,steps){
      sheet(id,steps,1,(u,v)=>{
        const i=first+offset+Math.round(u*steps)*skip+v*lower;
        return [pos[3*i],pos[3*i+1],pos[3*i+2],uv[2*i],uv[2*i+1],
                joints[4*i],joints[4*i+1],joints[4*i+2],joints[4*i+3]];
      });
    }
    if(hinged)closeRib(0,stride,spanCuts);
    if(!hinged && to<1)closeRib(chordCuts,stride,spanCuts);
    if(from>0&&start>0)closeRib(0,1,chordCuts);
    if(from>0&&end<1)closeRib(spanCuts*stride,1,chordCuts);
  }
  for(const side of [-1,1]){
    for(const [a,b,m,turn] of [[0,.495,28,false],[.495,.906,23,true],[.906,1,18,false]]){
      foil(1,side,a,b,m,0,.75,22);
      foil(1,side,a,b,m,.75,1,9,turn);
    }
    foil(2,side,0,1,32,0,.695,18);
    foil(2,side,0,1,32,.695,1,8,true);
    // Recessed cowling scoops and a pair of short polished exhaust lips.
    bulb(5,side*.227,-.061,-2.587,.133,.077,.092);
    bulb(4,side*.227,-.061,-2.605,.118,.064,.089);
    bulb(5,side*.369,-.294,-2.055,.044,.039,.144);
    bulb(4,side*.372,-.303,-1.990,.039,.036,.086);
    // Paired inset leading-edge landing lamps, under a polished rim.
    const x=side*2.464;
    bulb(5,x,.020,-.772,.133,.043,.042);
    bulb(4,x,.020,-.778,.117,.036,.041);
    for(const q of [-1,1])bulb(13,x+q*.044,.020,-.795,.033,.026,.026);
    // The navigation light follows the curved winglet rather than
    // floating above the tip when viewed from the ground.
    bulb(5,side*5.799,.716,.354,.039,.042,.099);
    bulb(side<0?6:7,side*5.810,.743,.333,.043,.052,.092);
    bulb(8,side*5.815,.753,.449,.036,.041,.053);
  }
  foil(3,1,0,1,37,0,.726,18);
  foil(3,1,0,1,37,.726,1,8,true);
  bulb(8,0,.186,3.586,.046,.040,.061);
  bulb(8,0,1.595,3.395,.031,.029,.078);

  // The canopy is transparent mesh, with real seating, harnesses, a
  // coaming, and a rear luggage shelf below the glazing.
  function ellipsoid(part,x,y,z,rx,ry,rz,tilt=0) {
    sheet(part,13,22,(u,v)=>{
      const a=(u-.5)*PI,b=2*PI*v;
      const h=ry*sin(a),w=rx*cos(a)*cos(b),d=rz*cos(a)*sin(b);
      return [x+w,y+h*cos(tilt)-d*sin(tilt),z+d*cos(tilt)+h*sin(tilt),u,v];
    });
  }
  ellipsoid(9,0,.103,-.482,.565,.110,1.347);
  ellipsoid(9,0,.266,-1.337,.488,.151,.364,-.18);
  ellipsoid(10,0,.391,-1.318,.352,.078,.203,-.18);
  ellipsoid(9,0,.248,.363,.487,.197,.373,.17);
  for(const side of [-1,1]){
    const x=side*.243;
    ellipsoid(10,x,.306,-.34,.202,.273,.115,.328);
    ellipsoid(11,x,.372,-.38,.162,.212,.098,.304);
    ellipsoid(10,x,.614,-.255,.143,.106,.085,.236);
    ellipsoid(11,x,.616,-.285,.125,.088,.075,.239);
    for(const j of [-1,1])ellipsoid(12,x+.100*j,.393,-.439,.026,.181,.033,.477);
    // Inset console with a glazed primary display and analog instruments.
    ellipsoid(9,x,.196,-.675,.203,.089,.307);
    for(const k of [-1,1]){
      const cx=x+k*.068;
      ellipsoid(5,cx,.331,-1.086,.046,.046,.012,.23);
      ellipsoid(4,cx,.332,-1.077,.038,.038,.011,.23);
    }
    ellipsoid(9,side*.232,.294,-.967,.092,.048,.088,.14);
  }
  const geometry = new T.BufferGeometry();
  for (const [name, values, size] of [
    ['position', pos, 3],
    ['uv', uv, 2],
    ['part', type, 1],
    ['hinge', joints, 4],
  ])
    geometry.setAttribute(name, new T.Float32BufferAttribute(values, size));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  const tag = document.createElement('canvas');
  tag.width = 1024;
  tag.height = 256;
  const ctx = tag.getContext('2d');
  ctx.font = 'bold 229px Helvetica,Arial,sans-serif';
  ctx.transform(1.28,0,-.166,1,20,0);
  ctx.textAlign = 'center';
  ctx.fillText('CU-11', 398, 209, 732);
  const code = new T.CanvasTexture(tag);
  code.anisotropy = 12;
  const deflections = new T.Vector3();
  const material = new T.ShaderMaterial({
    vertexShader,
    fragmentShader,
    side: T.DoubleSide,
    toneMapped: false,
    uniforms: { command: { value: deflections }, strobe: { value: 0 }, insignia: { value: code } },
  });
  const body=new T.Mesh(geometry,material);
  body.name='CU-11 · airframe and cabin';
  root.add(body);

  // Share loft attributes and restrict the transparent acrylic pass to the hull.
  // The inner surface attenuates light passing through the opposite window.
  const roof=new T.BufferGeometry();
  for (const [k,a] of Object.entries(geometry.attributes))roof.setAttribute(k,a);
  const glassIndices=[];
  for(let i=0;i<hullEnd;i+=3){
    const a=2*indices[i];
    if(uv[a]>-1.99 && uv[a]<1.06 && uv[a+1]>.159)
      glassIndices.push(indices[i],indices[i+1],indices[i+2]);
  }
  roof.setIndex(glassIndices);
  const glaze = new T.ShaderMaterial({
    vertexShader,fragmentShader,defines:{GLAZING:1},
    side:T.BackSide,transparent:true,depthWrite:false,toneMapped:false,
    uniforms:material.uniforms
  });
  // Make one pass for the opposite face first. The subsequent near
  // surface never depends on triangle order near the canopy silhouette.
  const lining=new T.ShaderMaterial({
    vertexShader,fragmentShader,defines:{GLAZING:1,INNER_GLASS:1},
    side:T.FrontSide,transparent:true,depthWrite:false,toneMapped:false,
    uniforms:material.uniforms
  });
  const farGlass=new T.Mesh(roof,lining);
  farGlass.name='CU-11 · inner canopy';
  farGlass.renderOrder=3;
  root.add(farGlass);
  const canopy=new T.Mesh(roof,glaze);
  canopy.name='CU-11 · bubble canopy';
  canopy.renderOrder=4;
  root.add(canopy);

  // A shutter-integrated prop arc reduces aliasing at high RPM.
  const prop = new T.Mesh(
    new T.RingGeometry(0.184, 0.903, 80, 1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { phase: { value: 0 }, spin: { value: 0 } },
      vertexShader: `varying vec2 p;
       void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;uniform float phase,spin;
       void main(){
         float r=length(p);
         float tip=smoothstep(.756,.779,r);
         float blades=pow(.5+.5*cos(3.*atan(p.y,p.x)-phase+.58*r),4.);
         float angle=atan(p.y,p.x)-.333333*phase-.18*r;
         float sector=abs(mod(angle+1.0471976,2.094395)-1.0471976);
         float width=.013+.078*sqrt(max(0.,1.-pow(abs((r-.36)/.55),2.)));
         float hard=(1.-smoothstep(width-.004,width+.004,r*sector))*(1.-smoothstep(.852,.903,r));
         float blur=(.058+.105*blades)*(1.-smoothstep(.794,.902,r));
         vec3 paint=mix(vec3(.026,.035,.051),vec3(1.,.269,.029),tip);
         paint=mix(paint,vec3(.86,.89,.92),smoothstep(.83,.84,r));
         gl_FragColor=vec4(paint,mix(.988*hard,blur,spin));
         #include <colorspace_fragment>
       }`,
    }),
  );
  prop.position.set(0, 0.026, -2.71);
  root.add(prop);
  // Local ground contacts in metres. At full extension all three touch
  // y = -1.17 + 0.12 * compression. The prop arc ends at y = -0.877.
  const bogie = new T.Group();
  bogie.name = 'CU-11 · retractable undercarriage';
  bogie.visible = false;
  root.add(bogie);
  // Pack tires, machined hub, fasteners and wear marks together. A moving
  // wheel or shock absorber needs only one draw, with no external lights.
  const metal = new T.ShaderMaterial({
    toneMapped: false,
    vertexShader: `
      attribute vec3 pigment;
      attribute float shine;
      varying vec3 c, n, viewRay;
      varying float f;
      void main(){
        c = pigment;
        f = shine;
        n = normalize((vec4(normalMatrix*normal, 0.)*viewMatrix).xyz);
        vec4 p = modelMatrix*vec4(position,1.);
        viewRay = cameraPosition-p.xyz;
        gl_Position = projectionMatrix*viewMatrix*p;
      }`,
    fragmentShader: `
      varying vec3 c, n, viewRay;
      varying float f;
      void main(){
        vec3 N = normalize(n), v = normalize(viewRay);
        vec3 light = normalize(vec3(.66,.8,.42));
        vec3 r = reflect(-v,N);
        float h = clamp(.5+.5*N.y,0.,1.);
        vec3 diffuse = mix(vec3(.22,.216,.209),vec3(.53,.56,.62),h);
        diffuse += vec3(.7,.62,.5)*max(dot(N,light),0.);
        float a = max(dot(light,r),0.);
        vec3 mirror = mix(vec3(.1,.09,.07),vec3(.49,.62,.74),smoothstep(-.08,.07,r.y));
        gl_FragColor=vec4(c*diffuse+f*(.174*mirror+vec3(.78*pow(a,86.)+.08*pow(a,14.))),1.);
        #include <colorspace_fragment>
      }`,
  });
  function assembly(parent,name,build) {
    const p=[],n=[],c=[],f=[],ix=[];
    function add(g,tint,shine) {
      const color = new T.Color(tint), id=p.length/3;
      p.push(...g.attributes.position.array);
      n.push(...g.attributes.normal.array);
      for(let i=0;i<g.attributes.position.count;i++){
        c.push(color.r,color.g,color.b);
        f.push(shine);
      }
      for(const i of g.index.array) ix.push(i+id);
      g.dispose();
    }
    function bar(a,b,r1,r2,color,gloss=.37,segments=12){
      const A=new T.Vector3(...a), B=new T.Vector3(...b);
      const q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),B.clone().sub(A).normalize());
      const g=new T.CylinderGeometry(r2,r1,A.distanceTo(B),segments).applyQuaternion(q);
      add(g.translate(...A.lerp(B,.5).toArray()),color,gloss);
    }
    build(add,bar);
    const g=new T.BufferGeometry();
    for(const [key,arr,k] of [['position',p,3],['normal',n,3],['pigment',c,3],['shine',f,1]]){
      g.setAttribute(key,new T.Float32BufferAttribute(arr,k));
    }
    g.setIndex(ix);
    const obj=new T.Mesh(g,metal);
    obj.name=name;
    parent.add(obj);
    return obj;
  }
  const alloy=0xb6bdc3, enamel=0xe4e5df, ink=0x162c47, chrome=0x838e9b, amber=0xffbd40;
  const gearUnits=[];
  for(const side of [-1,1,0]){
    const nose=side===0,r=nose?.155:.188,z=nose?-1.92:.43;
    const leg = new T.Group();
    bogie.add(leg);
    leg.name=nose?'Nose gear':side<0?'Left main gear':'Right main gear';
    leg.position.set(0,-.16,z);
    const truck=new T.Group();
    leg.add(truck);
    const wheel=assembly(truck,'Grooved tire and hub',(add,bar)=>{
      // Radius is exactly r at the crown. Recessed grooves go inward only.
      const trace=[[.49,-.24],[.61,-.309],[.75,-.333],[.86,-.312],[.947,-.26],
        [.993,-.204],[1,-.14],[.95,-.128],[.95,-.105],[1,-.093],
        [1,-.025],[.952,-.015],[.952,.015],[1,.025],
        [1,.093],[.95,.105],[.95,.128],[1,.14],[.993,.204],
        [.947,.26],[.86,.312],[.75,.333],[.61,.309],[.49,.24],[.49,-.24]];
      const profile=trace.map(([u,v])=>new T.Vector2(u*r,v*r));
      add(new T.LatheGeometry(profile,48).rotateZ(-PI/2),0x202328,.028);
      bar([-r*.26,0,0],[r*.26,0,0],.537*r,.537*r,alloy,.53,28);
      for(const dir of [-1,1]){
        const x=dir*r;
        bar([x*.26,0,0],[x*.273,0,0],r*.414,r*.414,ink,.285,24);
        bar([x*.273,0,0],[x*.311,0,0],r*.223,r*.182,chrome,.854,22);
        for(let j=0;j<6;j++){
          const y=r*.326*cos(j*PI/3),zz=r*.326*sin(j*PI/3);
          bar([x*.273,y,zz],[x*.291,y,zz],.007,.006,alloy,.6,6);
        }
        // A witness stripe on the sidewall reads as rotation at taxi speed.
        add(new T.BoxGeometry(.008,r*.125,r*.055).translate(x*.333,r*.722,0),amber,.077);
      }
    });
    assembly(truck,'Sliding piston and axle',(add,bar)=>{
      bar([-.086,0,0],[.086,0,0],.019,.019,chrome,.91);
      const dirs=nose?[-1,1]:[-side];
      for(const k of dirs){
        const x=k*.079;
        bar([x,0,0],[x,.162,-.031],.018,.024,ink);
        bar([x,.162,-.031],[0,.233,-.046],.024,.022,enamel);
      }
      bar([0,.22,-.046],[0,.453,-.046],.022,.022,chrome,.904);
      bar([0,.224,-.046],[0,.249,-.046],.036,.036,ink);
    });
    const upper=assembly(leg,'Oleo cylinder',(add,bar)=>{
      bar([0,.383,-.046],[0,.589,-.046],.036,.048,enamel);
      bar([0,.383,-.046],[0,.409,-.046],.043,.043,ink);
      bar([0,.421,-.046],[0,.437,-.046],.039,.039,amber);
    });
    // A split knee keeps the axle upright while the main legs fold in.
    // Both links use +Y in local space and are stretched between pivots.
    const link=assembly(leg,'Upper link',(add,bar)=>{
      bar([0,0,0],[0,1,0],.046,.058,enamel,.421);
      bar([0,.11,0],[0,.21,0],.052,.055,ink);
    });
    const brace=assembly(leg,'Drag brace',(add,bar)=>{
      bar([0,0,0],[0,1,0],.017,.027,chrome,.516);
    });
    gearUnits.push({side,nose,r,leg,truck,wheel,upper,link,brace,spin:0});
  }
  const axis = new T.Vector3(0,1,0);
  const linkDir = new T.Vector3();
  function connect(obj,x,y,z,X,Y,Z){
    obj.position.set(x,y,z);
    linkDir.set(X-x,Y-y,Z-z);
    obj.scale.y=Math.max(.0001,linkDir.length());
    obj.quaternion.setFromUnitVectors(axis,linkDir.normalize());
  }
  function wheels(dt,speed,gear,compression,steer){
    const g=T.MathUtils.clamp(gear,0,1);
    bogie.visible=g>.001;
    if(!bogie.visible){
      for(const u of gearUnits)u.spin=0;
      return;
    }
    const t=g*g*(3-2*g),load=T.MathUtils.clamp(compression,0,1);
    const rake=-T.MathUtils.clamp(steer,-1,1)*.441*t;
    for(const u of gearUnits){
      const {side,nose,r,leg,truck,wheel,upper,link,brace}=u;
      // The nose wheel rotates aft into its well. The main track folds
      // symmetrically inboard, clear of the cabin and the opposite tire.
      leg.rotation.x=nose?-(1-t)*PI*.5:0;
      const x=side*(.108+.847*t), y=nose?r-1.01:.079+(r-1.089)*t;
      truck.position.set(x,y+.12*load*t,0);
      const angle=nose?rake:0;
      truck.rotation.y=angle;
      upper.position.set(x,y,0);
      upper.rotation.y=angle;
      const jx=x-.046*sin(angle),jz=-.046*cos(angle);
      connect(link,side*.321,0,0,jx,y+.561,jz);
      connect(brace,side*.242,.022,-.37,jx,y+.428,jz);
      // A negative X rotation gives +Z velocity at the bottom of the
      // tire, cancelling the aircraft's forward (-Z) motion at contact.
      const roadSpeed=nose?speed/cos(rake):speed*(1+x*Math.tan(rake)/2.35);
      if(load>.001&&g>.965)u.spin=roadSpeed/r;
      else u.spin*=Math.exp(-dt*1.56);
      wheel.rotation.x=(wheel.rotation.x-u.spin*dt)%(2*PI);
    }
  }
  let seconds = 0, propAngle = .811;
  const target = new T.Vector3();
  function update(dt, speed, bank, pitch, turn, climb, gear = 0, compression = 0, steer = 0) {
    wheels(dt, speed, gear, compression, steer);
    seconds += dt;
    target.set(0.27 * (turn - 0.76 * bank), 0.255 * climb - 0.14 * pitch, 0.172 * turn);
    deflections.lerp(target, 1 - Math.exp(-12 * dt));
    const pulse = seconds % 1.38;
    material.uniforms.strobe.value = pulse < 0.056 || (pulse > 0.16 && pulse < 0.214) ? 1.7 : 0;
    propAngle=(propAngle+dt*3*Math.min(5.42,speed*1.08))%(Math.PI*6);
    prop.material.uniforms.phase.value = propAngle;
    prop.material.uniforms.spin.value = Math.min(1, Math.max(0, speed * 0.24));
  }
  return { root, update };
}
