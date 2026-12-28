'use strict';
/* =====================================================================
   AQUA — the water of the whole game.
   Two small textures carry the detail: a wind sea worked out from its spectrum (slopes and height, with sharp crests) and the lace of the foam.
   open(o)    the sea: swell and chop at four sizes, light coming through the crests, sky, clouds and sun mirrored, whitecaps, and a shoreline
              where the bottom shows through, the water turns turquoise and lines of foam run up the beach
   still(o)   rivers, streams, lakes and canals: a true mirror image of the banks (or the sky and a tree line on phones), current, silt, a bed that is
              seen through the shallows, foam and wet ground along an uneven edge
   GLSL       the shared pieces, for the seas that need waves of their own (Copacabana, Cape Town)
   mirror     the planar reflection used by still(): only what AQUA.tag has marked is drawn a second time, trees as their light cards
   ===================================================================== */
const AQUA = (() => {
  const phone = typeof isTouch !== 'undefined' && isTouch, tag = 'textures/water/', V3 = (x, y, z) => new THREE.Vector3(x, y, z), V4 = (x, y, z, w) => new THREE.Vector4(x, y, z, w);
  const load = (n, rgb) => { const d = new THREE.DataTexture(new Uint8Array([...rgb, 255]), 1, 1, THREE.RGBAFormat), u = {value:d}; d.needsUpdate = true; new THREE.TextureLoader().load(tag + n + '.jpg', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.minFilter = THREE.LinearMipmapLinearFilter; u.value = t; }); return u; };
  const U = {aN:load('aqua_n', [128, 128, 128]), aF:load('aqua_f', [120, 60, 128]), aT:{value:0}}; let last = 0;
  const tick = () => { const n = performance.now() / 1000; U.aT.value = (U.aT.value + Math.min(0.1, Math.max(0, n - last))) % 7200; last = n; };
  const GLSL = `uniform sampler2D aN,aF;uniform float aT;uniform vec3 aSun,aSunC,aTop,aBot;uniform float aNight,aCloud;
float aH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*71.7);}
float aV(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(aH(i),aH(i+vec2(1.,0.)),f.x),mix(aH(i+vec2(0.,1.)),aH(i+vec2(1.,1.)),f.x),f.y);}
vec3 aDec(vec2 q){vec3 a=texture2D(aN,q).xyz*2.-1.;return vec3(a.xy*3.6,a.z*3.2);}
/* one train of waves: w the wind, L how many metres one tile covers; gives the slope in the world and the height, both in sigmas */
vec3 aTrain(vec2 p,vec2 w,float L,float t){vec2 q=vec2(dot(p,w),dot(p,vec2(-w.y,w.x)));vec3 a=aDec(q/L-vec2(t*.72/sqrt(L),0.));return vec3(w*a.x+vec2(-w.y,w.x)*a.y,a.z);}
vec2 aRot(vec2 w,float a){float c=cos(a),s=sin(a);return vec2(w.x*c-w.y*s,w.x*s+w.y*c);}
/* slopes of a whole sea; k: how steep each size is. .z = height of the big waves in sigmas */
vec3 aSea(vec2 p,vec2 w,float L,vec4 k,float t){vec3 a=aTrain(p,aRot(w,.10),L,t),b=aTrain(p+37.,aRot(w,-.42),L*.37,t),c=aTrain(p+11.,aRot(w,.55),L*.113,t),d=aTrain(p+5.,aRot(w,-.2),L*.031,t);return vec3(a.xy*k.x+b.xy*k.y+c.xy*k.z+d.xy*k.w,a.z*.7+b.z*.45);}
vec3 aSky(vec3 r){float y=max(r.y,0.);vec3 c=mix(aBot,aTop,pow(min(1.,y*1.25),.62));if(aCloud>0.){vec2 q=r.xz/(y+.16);float n=aV(q*.9+3.)*.55+aV(q*2.1+9.)*.3+aV(q*4.7)*.15;c=mix(c,mix(aBot,vec3(1.),.55)*mix(1.,.25,aNight),smoothstep(.52,.78,n)*aCloud*smoothstep(.03,.25,y));}
 float s=max(dot(r,aSun),0.);return c+aSunC*(pow(s,32.)*.22+pow(s,6.)*.05)*(1.-aNight);}
float aFres(float nv,float sg){return .02+.98*pow(1.-nv,5.*exp(-2.69*sg))/(1.+22.7*pow(sg,1.5));}
/* the sun on moving water: a soft road of light, and single glints on it that come and go */
vec3 aGlit(vec3 N,vec3 v,vec2 p,float D,float rough){vec3 h=normalize(v+aSun);float nh=max(dot(N,h),0.);float a=mix(rough,rough*2.2,1.-exp(-D*.004));a*=a;float d=nh*nh*(a-1.)+1.;float g=a/(3.1416*d*d);vec3 f=aDec(p*.9+vec2(aT*.05,0.))*.05;vec3 N2=normalize(N+vec3(f.x,0.,f.y));float nh2=max(dot(N2,h),0.);float gl=smoothstep(.9965,.9995,nh2)*exp(-D*.012);return aSunC*(min(g*.055,2.2)+gl*2.4)*(1.-aNight);}
/* foam: m how much of it there is (0..1); the lace tears into holes and threads as it thins out */
float aFoam(vec2 p,float m,float s){vec3 a=texture2D(aF,p*s).xyz,b=texture2D(aF,p.yx*s*2.63+.37).xyz;float l=a.x*.68+b.x*.32,q=l*(.8+.35*a.z);float th=1.-m;float f=smoothstep(th,th+.34,q)*smoothstep(0.,.12,m);return f*(.72+.28*mix(b.y,1.,smoothstep(.5,1.,m)));}
/* a bottom seen through d metres of water, and the water's own colour */
vec3 aBody(vec3 bed,vec3 scat,vec3 ab,float d){vec3 T=exp(-ab*d);return bed*T+scat*(1.-T);}
`;
  const skyU = o => { const s = o.sky || (typeof E !== 'undefined' && E.sky ? {top:E.sky.u.top, bot:E.sky.u.bot, night:E.sky.u.night} : null); return {aSun:{value:(o.sun || V3(40, 80, -50)).clone().normalize()}, aSunC:{value:o.sunC || new THREE.Color(1, 0.94, 0.82)}, aTop:s ? s.top : {value:new THREE.Color(0x4a8ad0)}, aBot:s ? s.bot : {value:new THREE.Color(0xcfe2f0)}, aNight:s && s.night ? s.night : {value:0}, aCloud:{value:o.clouds === undefined ? 0.6 : o.clouds}}; };
  const lin3 = h => new THREE.Color(h).convertSRGBToLinear();
  const VSF = '\n#include <fog_pars_vertex>\n', END = '\n gl_FragColor=vec4(col,A);\n#include <encodings_fragment>\n#include <fog_fragment>\n}';
  const mat = (un, vs, fs, o) => { const f = THREE.UniformsUtils.clone(THREE.UniformsLib.fog), m = new THREE.ShaderMaterial({uniforms:Object.assign(f, U, un), fog:o.fog !== false, transparent:!!o.alpha, depthWrite:!o.alpha, toneMapped:false, extensions:{derivatives:true}, defines:o.def || {}, vertexShader:vs, fragmentShader:fs}); if (o.offset) { m.polygonOffset = true; m.polygonOffsetFactor = o.offset; m.polygonOffsetUnits = o.offset * 2; } return m; };

  // ---------------------------------------------------------------- where the land is: distance to it, worked out once on a grid (0 at the shore, 1 at max metres)
  function shore(land, b, n, max) { const W = n, H = Math.max(8, Math.round(n * (b[3] - b[1]) / (b[2] - b[0]))), INF = 1e6, sx = (b[2] - b[0]) / (W - 1), sz = (b[3] - b[1]) / (H - 1), d = new Float32Array(W * H), dg = Math.hypot(sx, sz); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const y = land(b[0] + i * sx, b[1] + j * sz); d[j * W + i] = y > 0 ? 0 : INF; }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = j * W + i; if (i) d[k] = Math.min(d[k], d[k - 1] + sx); if (j) { d[k] = Math.min(d[k], d[k - W] + sz); if (i) d[k] = Math.min(d[k], d[k - W - 1] + dg); if (i < W - 1) d[k] = Math.min(d[k], d[k - W + 1] + dg); } }
    for (let j = H - 1; j >= 0; j--) for (let i = W - 1; i >= 0; i--) { const k = j * W + i; if (i < W - 1) d[k] = Math.min(d[k], d[k + 1] + sx); if (j < H - 1) { d[k] = Math.min(d[k], d[k + W] + sz); if (i) d[k] = Math.min(d[k], d[k + W - 1] + dg); if (i < W - 1) d[k] = Math.min(d[k], d[k + W + 1] + dg); } }
    const a = new Uint8Array(W * H * 4); for (let k = 0; k < W * H; k++) { const v = Math.min(1, d[k] / max), s = Math.round(Math.sqrt(v) * 255); a[k * 4] = a[k * 4 + 1] = a[k * 4 + 2] = s; a[k * 4 + 3] = 255; } const t = new THREE.DataTexture(a, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return {t, b:V4(b[0], b[1], b[2] - b[0], b[3] - b[1]), max}; }

  // ---------------------------------------------------------------- the open sea
  // o: {geo | x0, x1, z0, z1, seg, y, wind:[x,z], L, k:[4 steepnesses], lift (m the big waves rise), scat, bed, abs:[r,g,b per m], slope (m of depth per m from the shore), shore, caps, surf, sky, sun, sunC, clouds, fog, far (metres at which it takes the horizon's colour)}
  function open(o) {
    const g = o.geo || new THREE.PlaneGeometry(o.x1 - o.x0, o.z1 - o.z0, o.seg ? o.seg[0] : 1, o.seg ? o.seg[1] : 1).rotateX(-Math.PI / 2), w = new THREE.Vector2(...(o.wind || [1, 0.3])).normalize(), S = o.shore;
    const un = Object.assign(skyU(o), {uW:{value:w}, uL:{value:o.L || 60}, uK:{value:V4(...(o.k || [0.07, 0.075, 0.07, 0.05]))}, uLift:{value:o.lift || 0}, uSc:{value:lin3(o.scat || 0x0d5a72)}, uDp:{value:lin3(o.deep || 0x07304a)}, uBd:{value:lin3(o.bed || 0xd8c08c)}, uAb:{value:V3(...(o.abs || [0.42, 0.075, 0.055]))}, uSl:{value:o.slope || 0.05}, uCp:{value:o.caps === undefined ? 0.35 : o.caps}, uSf:{value:o.surf === undefined ? 1 : o.surf}, uFar:{value:o.far || 2600}, uSh:{value:S ? S.t : null}, uSb:{value:S ? S.b : V4(0, 0, 1, 1)}, uSm:{value:S ? S.max : 1}});
    const m = mat(un, `varying vec3 w0;uniform sampler2D aN;uniform float aT,uLift,uL;uniform vec2 uW;` + VSF + `void main(){vec4 w=modelMatrix*vec4(position,1.);w0=w.xyz;
 if(uLift>0.){vec2 q=vec2(dot(w.xz,uW),dot(w.xz,vec2(-uW.y,uW.x)))/uL-vec2(aT*.72/sqrt(uL),0.);float d=distance(cameraPosition.xz,w.xz);w.y+=(texture2D(aN,q).z*2.-1.)*3.2*uLift*(1.-smoothstep(120.,420.,d));}
 vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, `varying vec3 w0;uniform vec2 uW;uniform float uL,uSl,uCp,uSf,uFar,uSm;uniform vec4 uK,uSb;uniform vec3 uSc,uDp,uBd,uAb;uniform sampler2D uSh;
#include <fog_pars_fragment>
` + GLSL + `void main(){vec2 p=w0.xz;vec3 e=cameraPosition-w0;float D=length(e);vec3 v=e/D;
 float gust=aV(p*.004+aT*.01)*.6+aV(p*.013-aT*.013)*.4,calm=mix(.55,1.25,smoothstep(.25,.75,gust));
 float ds=1e4;
#ifdef SHORE
 { vec2 q=(p-uSb.xy)/uSb.zw; if(q.x>0.&&q.y>0.&&q.x<1.&&q.y<1.){float s=texture2D(uSh,q).x;float k1=smoothstep(.5,1.,s);ds=s*s*uSm+k1*k1*260.;if(s>.995)ds=1e4;} ds=max(0.,ds+(aV(p*.05)-.5)*9.+(aV(p*.21)-.5)*3.); }
#endif
 float sh=smoothstep(3.,45.,ds);vec3 s=aSea(p,uW,uL,uK*vec4(sh,mix(.35,1.,sh),1.,1.)*calm,aT);
 vec3 N=normalize(vec3(-s.x,1.,-s.y));N=normalize(N+v*max(0.,.02-dot(N,v)));float nv=max(dot(N,v),.02);
 float sg=length(uK)*calm*mix(.8,1.8,1.-exp(-D*.003)),F=aFres(nv,sg);
 vec3 R=reflect(-v,N);R.y=abs(R.y)+.02;vec3 rf=aSky(normalize(R));
 float dep=ds*uSl,crest=max(0.,s.z),thr=pow(max(dot(normalize(vec3(-v.x,0.,-v.z)),normalize(vec3(aSun.x,0.,aSun.z))),0.),2.)*.7+.3;
 vec3 deep=mix(uDp,uSc,clamp(.16+.13*s.z,0.,1.)+.10*(gust-.5));vec3 scat=mix(uSc*1.25,deep,1.-exp(-dep*.16));
 vec3 body=aBody(uBd*(.72+.2*aV(p*.7)+.25*max(0.,s.x+s.y)),scat,uAb,dep*1.6);body+=uSc*(crest*crest*.10*thr)*(.6+.6*max(dot(N,aSun),0.));body*=mix(1.,.13,aNight);
 vec3 col=mix(body,rf,F)+aGlit(N,v,p,D,.16);
 /* whitecaps: a crest that steepens turns over, and leaves its lace behind */
 float cp=smoothstep(1.35,2.5,s.z+(gust-.5)*1.2)*uCp*sh;float fo=aFoam(p-uW*aT*.35,cp,.075);
#ifdef SHORE
 if(uSf>0.&&ds<70.){ float n=aV(p*.03)*2.2+aV(p*.011)*3.; for(int i=0;i<2;i++){ float k=float(i),ph=fract(aT*.085+n*.31+k*.5),r0=(1.-ph)*(25.+9.*k); float x=ds-r0; float gro=smoothstep(.1,.6,ph),seg=smoothstep(.30,.68,aV(p*.035+k*5.+floor(aT*.085+k*.5)*3.)); float lip=exp(-x*x*.9)*gro,tr=step(0.,x)*exp(-x*(.22+.1*k))*gro*.62; fo=max(fo,aFoam(p+vec2(k*7.,0.),clamp(lip*.8+tr,0.,1.)*seg*(.45+.55*aV(p*.13+k*5.)),.16)); }
  fo=max(fo,aFoam(p*1.3,smoothstep(4.2,0.,ds+.8*sin(aT*.7+n*2.))*.8,.21)); }
#endif
 vec3 fc=(vec3(.80,.86,.90)*(.55+.45*max(dot(N,aSun),0.))+aSunC*.12)*mix(1.,.16,aNight);col=mix(col,fc,clamp(fo*uSf,0.,.96));
 col=mix(col,mix(aBot,aSky(normalize(vec3(-v.x,.02,-v.z))),.5),(1.-exp(-max(0.,D-uFar*.12)/uFar*1.6))*.8);
 float A=1.;` + END, Object.assign({def:S ? {SHORE:1} : {}}, o));
    const me = new THREE.Mesh(g, m); if (!o.geo) me.position.set((o.x0 + o.x1) / 2, o.y || 0, (o.z0 + o.z1) / 2); else me.position.y = o.y || 0; me.frustumCulled = false; me.onBeforeRender = tick; me.userData.un = un; me.userData.water = 1; return me; }

  // ---------------------------------------------------------------- a beach: one sheet of water from the open sea to the tip of the swash. The bottom shows through the shallows, crests glow
  // against the light and turn over each at its own place along the shore, and leave torn foam that thins out until the next one; the wash runs up fast with a ragged front and slides back slowly.
  // o: {out:[x,z] unit pointing offshore, at:[x,z] foot of the swash, y0 (height of the wash over the ground), y1 (sea level), ground: glsl `float ground(vec3 w)`, amp, len, far, time, colours bed s1 s2 s3 glow foam, sky, sun, sunC, clouds}
  const WAVE_P = 9.0, SHORE_X = 44.6;
  function beach(o) {
    const WAVES = `uniform float uTime, uAmp;
        float zOff(float z){ return sin(z*0.035)*1.2 + sin(z*0.011+1.3)*2.0; }
        float shoal(float x){ return smoothstep(140.0, 50.0, x); }
        float gOf(vec2 p){ float c = 1.6 + 0.05*max(p.x - ${SHORE_X.toFixed(1)}, 0.0); return fract((uTime + zOff(p.y)) / ${WAVE_P.toFixed(1)} + log(c/1.6) / (0.05*${WAVE_P.toFixed(1)})); }
        float swell(vec2 p){ float sh = shoal(p.x), g = gOf(p), g2 = g + 0.11*sh*sin(6.2831853*g);   // the front of each crest steepens near the beach
          float cr = pow(0.5 + 0.5*cos(6.2831853*g2), 1.0 + 5.0*sh);
          return uAmp * (cr - 0.3) * mix(0.32, 0.58, sh) * smoothstep(44.2, 50.0, p.x) * (0.85 + 0.15*sin(p.y*0.05 + floor((uTime + zOff(p.y)) / ${WAVE_P.toFixed(1)})*1.7)); }
        float chop(vec2 p){ float k = 0.35 + 0.65*(1.0 - shoal(p.x)) ; return k*smoothstep(44.0, 52.0, p.x)*(0.07*sin(0.21*(p.x*0.96 + p.y*0.28) + 6.2831853*uTime/4.5) + 0.045*sin(0.42*(p.x*0.82 - p.y*0.57) + 6.2831853*uTime/3.0) + 0.025*sin(0.9*(p.x*0.7 + p.y*0.71) + 6.2831853*uTime/2.1)); }
        float seaH(vec2 p){ return swell(p) + chop(p); }`;
    const of = new THREE.Vector2(...(o.out || [1, 0])), al = new THREE.Vector2(-of.y, of.x), at = o.at || [SHORE_X, 0], C3 = a => new THREE.Vector3(...a), sk = skyU(o), sn = sk.aSun.value, len = o.len || 2100, far = o.far || 1390;
    sk.aSun = {value:V3(sn.x * of.x + sn.z * of.y, sn.y, sn.x * al.x + sn.z * al.y)};
    const un = Object.assign(sk, {uTime:{value:0}, uAmp:{value:o.amp || 1}, uDamp:{value:o.damp || 0}, uOf:{value:of}, uAl:{value:al}, uAt:{value:new THREE.Vector2(...at)}, uY:{value:new THREE.Vector2(o.y0 === undefined ? 0.03 : o.y0, o.y1 === undefined ? -0.25 : o.y1)}, uBed:{value:C3(o.bed || [0.62, 0.47, 0.27])}, uS1:{value:C3(o.s1 || [0.045, 0.40, 0.42])}, uS2:{value:C3(o.s2 || [0.010, 0.125, 0.235])}, uS3:{value:C3(o.s3 || [0.006, 0.07, 0.16])}, uGl:{value:C3(o.glow || [0.05, 0.36, 0.33])}, uFm:{value:C3(o.foam || [0.84, 0.89, 0.92])}});
    const mk = near => { const m = mat(un, `varying vec3 vW; varying vec3 vN; varying vec2 vB; uniform vec2 uOf, uAl, uAt, uY;
        ${WAVES}
        #include <fog_pars_vertex>
        ${o.ground || 'float ground(vec3 w){return 0.0;}'}
        void main(){ vec4 w = modelMatrix * vec4(position,1.0); vec2 p = vec2(dot(w.xz - uAt, uOf) + ${SHORE_X.toFixed(1)}, dot(w.xz - uAt, uAl)); vB = p;
          float h = seaH(p), e = 0.35, sw = smoothstep(${SHORE_X.toFixed(1)}, 54.0, p.x);
          vN = normalize(vec3(-(seaH(p + vec2(e, 0.)) - seaH(p - vec2(e, 0.))) / (2.0*e), 1.0, -(seaH(p + vec2(0., e)) - seaH(p - vec2(0., e))) / (2.0*e)));
          w.y = mix(uY.x + (sw < 1.0 ? ground(w.xyz) : 0.0), uY.y, sw) + h; vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`, `varying vec3 vW; varying vec3 vN; varying vec2 vB; uniform vec2 uOf, uAl; uniform vec3 uBed, uS1, uS2, uS3, uGl, uFm; uniform float uDamp;
        #include <fog_pars_fragment>
        ${WAVES}
        ${GLSL}
        void main(){
          vec2 p = vB; vec3 e = cameraPosition - vW; float D = length(e); vec3 v = e / D; v = vec3(dot(v.xz, uOf), v.y, dot(v.xz, uAl)); vec2 wd = vec2(-0.97, 0.24);
          // the swash of this wave: how far up the sand it has run
          float zo = zOff(p.y), tt = (uTime + zo) / ${WAVE_P.toFixed(1)}, n = floor(tt), u = fract(tt), big = 0.55 + 0.6 * aH(vec2(n, 3.7)), up = 0.26;
          float r = u < up ? 1.0 - pow(1.0 - u / up, 2.2) : pow(1.0 - (u - up) / (1.0 - up), 1.5);
          float rag = (aV(vec2(p.y*0.45, n*7.3)) - 0.5) * 1.6 + (aV(vec2(p.y*1.9, n*3.1)) - 0.5) * 0.55 + (aV(p*5.0) - 0.5) * 0.14, R = 6.8 * big, xf = ${SHORE_X.toFixed(1)} - (R + rag) * r;
          float adv = u < up ? 1.0 : 1.0 - smoothstep(0.3, 0.8, u), film = max(0.0, p.x - xf), off = max(0.0, p.x - ${SHORE_X.toFixed(1)});
          float dep = film * 0.022 + off * 0.055;
          // the wind sea on top of the swell; it lies down in the shallows
          float lay = mix(0.35, 1.0, smoothstep(1.0, 26.0, off)), gust = aV(p*0.006 + uTime*0.01)*0.6 + aV(p*0.021)*0.4;
          vec3 s = aSea(p, wd, 34.0, vec4(0.055*smoothstep(8.0, 60.0, off), 0.075, 0.075, 0.055) * lay * mix(0.6, 1.25, gust), aT);
          vec3 N = normalize(vec3(vN.x/vN.y - s.x, 1.0, vN.z/vN.y - s.y)); N = normalize(N + v * max(0.0, 0.03 - dot(N, v))); float nv = max(dot(N, v), 0.02);
          float F = aFres(nv, 0.13 * lay + 0.10 * (1.0 - exp(-D*0.004)));
          vec3 Rr = reflect(-v, N); Rr.y = abs(Rr.y) + 0.02; vec3 rf = aSky(normalize(Rr));
          // colour: sand under clear water, turquoise, then the blue of the open sea; sandbars and darker bottom show as patches
          float bar = aV(p*vec2(0.018, 0.006) + 5.0)*0.6 + aV(p*vec2(0.05, 0.02))*0.4; float dp2 = dep * (0.75 + 0.7*bar);
          vec3 bed = uBed * (0.80 + 0.25*aV(p*1.9)); float ca = texture2D(aF, p*0.16 + s.xy*0.6 + vec2(aT*0.013, 0.)).x; bed *= 1.0 + 0.7*pow(ca, 3.0)*smoothstep(0.03, 0.25, dep)*exp(-dep*0.9);
          vec3 scat = mix(uS1, uS2, 1.0 - exp(-dp2*0.34)); scat = mix(scat, uS3, 1.0 - exp(-dp2*0.05));
          float front = clamp(-vN.x*2.6, 0.0, 1.0), back = pow(max(dot(normalize(vec3(-v.x, 0., -v.z)), normalize(vec3(aSun.x, 0., aSun.z))), 0.0), 2.0);
          vec3 body = aBody(bed, scat * (0.86 + 0.10*s.z), vec3(0.95, 0.16, 0.10), dp2); body += uGl * front * (0.35 + 0.65*back) * smoothstep(1.0, 9.0, off); body *= mix(1.0, 0.13, aNight);
          vec3 col = mix(body, rf, F * smoothstep(0.0, 0.03, dep)) + aGlit(N, v, p, D, 0.15) * smoothstep(0.02, 0.2, dep);
          // breaking: every wave turns over at its own place along the beach, runs in as white water and leaves its lace behind
          float g = gOf(p), wn = floor((uTime + zo) / ${WAVE_P.toFixed(1)} + log((1.6 + 0.05*off)/1.6) / (0.05*${WAVE_P.toFixed(1)}));
          float xb = 50.0 + 13.0*aV(vec2(p.y*0.024, wn*1.7)) + 3.0*aV(vec2(p.y*0.11, wn)), brk = smoothstep(xb + 0.8, xb - 1.2, p.x) * smoothstep(43.9, 45.6, p.x), sp0 = 1.6 + 0.05*off;
          float ragg = (aV(vec2(p.y*0.8 + wn, uTime*0.5)) - 0.5)*0.045 + (aV(p*vec2(1.3, 2.7) + uTime) - 0.5)*0.03, gg = fract(g + ragg);
          float lip = smoothstep(0.93, 0.985, gg), m = brk * max(max(lip, exp(-gg*5.5)), (1.0 - smoothstep(0.1, 0.95, gg)) * 0.55);
          m = max(m, smoothstep(0.955, 0.99, gg) * smoothstep(xb + 8.0, xb, p.x) * 0.5);                                   // the lip feathering before it falls
          vec2 fp = p + vec2(uTime*0.12 + gg*2.2, 0.0); float fo = aFoam(fp, m, 0.13); fo = mix(fo, 1.0, brk * smoothstep(0.55, 1.0, max(lip, exp(-gg*16.0))) * 0.75);
          // the swash: a thread of foam at its front, lace behind it that stretches as the water slides back
          float edg = exp(-pow((film - 0.22) / (0.20 + 0.30*adv), 2.0)) * (0.35 + 0.65*adv), sl = smoothstep(47.5, 44.0, p.x);
          vec2 sp1 = vec2(film*mix(1.7, 0.9, adv) + n*3.7, p.y); fo = max(fo, sl * max(aFoam(sp1, clamp(edg*0.95, 0., 1.), 0.30), aFoam(sp1, (0.30 + 0.34*adv) * smoothstep(0.0, 0.5, film) * smoothstep(8.5, 1.0, film), 0.16)));
          fo = max(fo, aFoam(p - wd*uTime*0.3, smoothstep(1.5, 2.6, s.z + (gust - 0.5)*1.2) * smoothstep(30.0, 90.0, off) * 0.3, 0.07));            // a few whitecaps far out
          vec3 fc = (uFm * (0.62 + 0.42*max(dot(N, aSun), 0.0)) - uFm * vec3(0.155, 0.09, 0.055) * smoothstep(0.75, 0.2, texture2D(aF, fp*0.31).y + 0.4*fo) ) * mix(1.0, 0.17, aNight);
          col = mix(col, fc, clamp(fo, 0.0, 0.97));
          col = mix(col, mix(aBot, aSky(normalize(vec3(-v.x, 0.03, -v.z))), 0.5), (1.0 - exp(-max(0.0, D - 260.0)*0.0011)) * 0.75);
          float A = 1.0;
          if (p.x < 46.5) { float cover = smoothstep(0.0, 0.06, film); A = max(cover * mix(0.30, 1.0, smoothstep(0.0, 0.11, dep)), clamp(fo, 0., 1.)*0.96*cover);
            // where the wave got to, the sand stays wet and holds the sky for a while
            float reach = ${SHORE_X.toFixed(1)} - R - rag, wet = (1.0 - cover) * smoothstep(reach - 0.2, reach + 0.8, p.x) * (u < up ? 0.6 * smoothstep(0.0, up, u) : 0.6 + 0.4*smoothstep(up, up + 0.05, u) - smoothstep(up + 0.05, 0.98, u)); vec3 r2 = reflect(-v, vec3(0., 1., 0.)); float f2 = 0.05 + 0.75*pow(1.0 - max(v.y, 0.0), 3.0);
            vec3 wc = mix(uBed * 0.31, aSky(r2)*0.9, f2) * mix(1.0, 0.3, aNight); float wa = wet * (0.42 + 0.45*f2), T2 = max(A + wa*(1.0 - A), 1e-3); col = (col*A + wc*wa*(1.0 - A)) / T2; A = T2;
            // damp sand all along the foot of the beach, with an uneven edge
            if (uDamp > 0.0) { float dk = uDamp * smoothstep(${(SHORE_X - 9.8).toFixed(1)} + 3.2*aV(vec2(p.y*0.11, 1.0)) + 1.6*aV(vec2(p.y*0.47, 5.0)) + 0.8*aV(p*2.1), 4.2 + ${(SHORE_X - 9.8).toFixed(1)}, p.x), db = dk * (0.36 + 0.35*f2); vec3 dc = mix(uBed * vec3(0.62, 0.56, 0.50) * (0.85 + 0.3*aV(p*1.3)), aSky(r2)*0.8, f2*0.45) * mix(1.0, 0.3, aNight); float T3 = max(A + db*(1.0 - A), 1e-3); col = (col*A + dc*db*(1.0 - A)) / T3; A = T3; } }
          if (A < 0.004) discard;
          gl_FragColor = vec4(col, A);
          #include <encodings_fragment>
          #include <fog_fragment>
        }`, {fog:o.fog}); m.transparent = near; if (near) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; } return m; };
    // built in beach space (x offshore, z along the shore), then turned to face the way it lies
    const G = new THREE.Group(), turn = Math.atan2(-of.y, of.x), a0 = o.along || 0; G.rotation.y = turn; { const c = V3(-SHORE_X, 0, a0).applyAxisAngle(V3(0, 1, 0), turn); G.position.set(at[0] + c.x, 0, at[1] + c.z); }
    const nx = phone ? 120 : 210, big = new THREE.PlaneGeometry(far, len, Math.round(far / 10), Math.round(len / 10.5)).rotateX(-Math.PI / 2); big.translate(119.9 + far / 2, 0, 0);
    const g = new THREE.PlaneGeometry(1, len, nx, Math.round(len / (phone ? 7 : 4))), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const k = q.getX(i) + 0.5; q.setX(i, 33.5 + 86.5 * (0.45 * k + 0.55 * k * k)); } g.rotateX(-Math.PI / 2);   // the shallows, finely meshed so the crests can be seen to rise and roll in
    const sea = new THREE.Mesh(big, mk(false)), nr = new THREE.Mesh(g, mk(true)); nr.renderOrder = 2; for (const m of [sea, nr]) { m.frustumCulled = false; m.userData.water = 1; m.onBeforeRender = tick; G.add(m); } G.userData.un = un; return G; }

  // ---------------------------------------------------------------- the mirror
  let MR = null, busy = false, need = false; const LY = 5;
  // once a map is built: everything that stands up is worth a reflection, the ground is not
  function after() { if (!need) return; need = false; try { mark((o, b) => { if (!b) return true; const y = b.max.y - b.min.y; return o.isMesh && y > 1.1 && b.max.y > 0.6; }); } catch (e) { console.error('mirror', e); } }
  const lights = () => { scene.traverse(o => { if (o.isLight) o.layers.enable(LY); }); if (E.sky) for (const o of [E.sky.sky, ...(E.sky.clouds || [])]) if (o) o.traverse(q => q.layers.enable(LY)); };
  // marks what is worth reflecting: fn(object, its box in the world) → true. Trees with a card for the distance are always drawn as that card
  function mark(fn) { lights(); const b = new THREE.Box3(), done = new Set(); scene.updateMatrixWorld(true); if (typeof VM !== 'undefined') for (const e of VM.L) { done.add(e.hi); done.add(e.mid); if (e.mds) done.add(e.mds); if (e.far) done.add(e.far); if (e.imp) { done.add(e.imp); if (fn(e.imp, null)) e.imp.layers.enable(LY); } else if (e.H[0] > 3 && fn(e.hi, null)) { e.hi.layers.enable(LY); e.mid.layers.enable(LY); if (e.mds) e.mds.layers.enable(LY); if (e.far) e.far.layers.enable(LY); } }
    let n = 0; scene.traverse(o => { if (!(o.isMesh || o.isSprite) || done.has(o) || o.userData.water || !o.visible) return; if (o.isInstancedMesh) { if (fn(o, null)) { o.layers.enable(LY); n++; } return; } if (o.isSkinnedMesh) return; b.setFromObject(o); if (fn(o, b)) { o.layers.enable(LY); n++; } }); return n; }
  function mirror(m, un, y, when) {
    if (phone) return; need = true; const cam = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = V4(0, 0, 0, 0), qv = V4(0, 0, 0, 0), P = V3(0, 0, 0), T = V3(0, 0, 0), up = V3(0, 0, 0), lm = new THREE.Matrix4(), key = new Float32Array(17), was = m.onBeforeRender;
    m.onBeforeRender = function (rd, sc, view) { was.apply(this, arguments); if (busy || !view.isPerspectiveCamera) return; const F = window.FXP; if (!F || F.q === 0 || view.position.y < y + 0.2 || when && !when(view)) { un.on.value = 0; return; }
      const el = view.matrixWorld.elements; let same = un.on.value > 0.5 && Math.abs(key[16] - view.fov) < 1e-3; for (let i = 0; i < 16; i++) { if (Math.abs(key[i] - el[i]) > 1e-5) same = false; key[i] = el[i]; } key[16] = view.fov; if (same && (m._n = (m._n || 0) + 1) % 5) return;
      if (!MR) { MR = new THREE.WebGLRenderTarget(F.q > 1 ? 1024 : 768, F.q > 1 ? 512 : 384, {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, stencilBuffer:false}); MR.texture.encoding = THREE.sRGBEncoding; }
      P.setFromMatrixPosition(view.matrixWorld); P.y = 2 * y - P.y; T.set(0, 0, -1).applyMatrix4(lm.extractRotation(view.matrixWorld)); T.y *= -1; T.add(P); up.set(0, 1, 0).applyMatrix4(lm); up.y *= -1; up.negate(); cam.position.copy(P); cam.up.copy(up); cam.lookAt(T); cam.near = view.near; cam.far = view.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(view.projectionMatrix); cam.layers.set(LY);
      un.mR.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
      pl.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), T.set(0, y - 0.02, 0)).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const pm = cam.projectionMatrix.elements; qv.set((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); cp.multiplyScalar(2 / cp.dot(qv)); pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1; pm[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const rt = rd.getRenderTarget(), sm = rd.shadowMap.needsUpdate, bg = sc.background, L = typeof VM !== 'undefined' ? VM.L.filter(q => q.imp) : [], keep = L.map(q => q.imp.material.uniforms.uLod.value.clone()); L.forEach(q => q.imp.material.uniforms.uLod.value.set(0.001, 0, 0.001));
      busy = true; rd.shadowMap.needsUpdate = false; m.visible = false; try { rd.setRenderTarget(MR); rd.clear(); rd.render(sc, cam); un.tR.value = MR.texture; un.on.value = 1; } catch (err) { console.error(err); un.on.value = 0; m.onBeforeRender = was; } finally { m.visible = true; L.forEach((q, i) => q.imp.material.uniforms.uLod.value.copy(keep[i])); rd.shadowMap.needsUpdate = sm; sc.background = bg; rd.setRenderTarget(rt); busy = false; } }; }

  // ---------------------------------------------------------------- rivers, streams, lakes, canals
  // o: {geo | x0, x1, z0, z1, y, mirrorY, L, k, flow:[x,z] m/s, body, silt, bed, abs, bank:{col, h}, edge: glsl for `float edge(vec2 p)` = metres of water inwards from the waterline, slope, wet (metres of damp ground outside the line), alpha, scum, mirror, when, fog, haze}
  function still(o) {
    const g = o.only ? null : o.geo || new THREE.PlaneGeometry(o.x1 - o.x0, o.z1 - o.z0).rotateX(-Math.PI / 2), bk = o.bank || {col:0x33402a, h:9};
    const un = Object.assign(skyU(o), {tR:{value:null}, mR:{value:new THREE.Matrix4()}, on:{value:0}, uFl:{value:new THREE.Vector2(...(o.flow || [0, 0]))}, uL:{value:o.L || 9}, uK:{value:V4(...(o.k || [0.018, 0.024, 0.026, 0.02]))}, uBo:{value:lin3(o.body || 0x24331f)}, uSi:{value:lin3(o.silt || 0x5a5236)}, uBe:{value:lin3(o.bed || 0x8a7448)}, uAb:{value:V3(...(o.abs || [1.1, 1.5, 2.4]))}, uSl:{value:o.slope || 0.25}, uBk:{value:lin3(bk.col)}, uBh:{value:bk.h}, uWe:{value:o.wet || 0}, uHz:{value:o.haze || 0}, uSu:{value:o.scum === undefined ? 1 : o.scum}, uHp:{value:V3(0, 99, 0)}, uTh:o.heat || {value:0}, uRg:{value:Array.from({length:6}, (_, i) => o.rings && o.rings[i] ? V4(...o.rings[i]) : V4(0, 1e5, 0, 0))}});
    const m = mat(un, 'varying vec3 w0;varying vec4 qr;uniform mat4 mR;' + VSF + `void main(){vec4 w=modelMatrix*vec4(position,1.);w0=w.xyz;qr=mR*w;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`, `varying vec3 w0;varying vec4 qr;uniform sampler2D tR;uniform float on,uL,uSl,uBh,uWe,uHz,uSu;uniform vec2 uFl;uniform vec4 uK,uRg[6];uniform vec3 uBo,uSi,uBe,uAb,uBk,uHp;uniform float uTh;
#include <fog_pars_fragment>
` + GLSL + `vec3 aL(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
` + (o.edge || 'float edge(vec2 p){return 1e3;}') + '\n' + (o.banks || `vec3 bank(vec2 p,vec3 R,vec3 sky,vec2 s){float az=atan(R.x,R.z)*9.;float h=uBh*(.6+.5*aV(vec2(az,1.))+.25*aV(vec2(az*4.,3.)))*.011;float d=distance(cameraPosition.xz,p);return mix(mix(uBk*(.6+.8*aV(vec2(az*7.,R.y*60.))),aBot,.12+.25*smoothstep(20.,160.,d)),sky,smoothstep(h-.05,h+.10,R.y+s.y*.3));}`) + `
void main(){vec2 p=w0.xz;vec3 e=cameraPosition-w0;float D=length(e);vec3 v=e/D;float A=1.;float d0=edge(p);float dn=d0+(aV(p*.9)-.5)*.7*min(1.,uWe+.4)+(aV(p*3.7)-.5)*.22;
#ifdef WET
 if(dn<0.){ /* damp ground outside the waterline: dark, shining where it is lowest */ float q=1.+dn/uWe+(aV(p*2.3)-.5)*.5;if(q<=0.)discard;q=clamp(q,0.,1.);float pd=smoothstep(.55,.75,aV(p*1.3+4.)+q*.3);vec3 r=reflect(-v,vec3(0.,1.,0.));float f=.03+.5*pow(1.-max(v.y,0.),4.);vec3 col=mix(uBe*.16,aSky(r)*.8,f*pd);A=q*mix(.55,.9,pd*q);` + END.replace(/\n}$/, '\n return;}') + `
#endif
 vec2 q0=p-uFl*aT;float lane=aV(q0*vec2(.03,.05))*.6+aV(q0*vec2(.11,.09)+7.)*.4,rip=mix(.35,1.25,smoothstep(.3,.68,lane));
 vec2 w1=normalize(uFl+vec2(.31,.17));float far=1./(1.+D*.012);vec3 s=aSea(q0,w1,uL,uK,aT*.8);s.xy*=rip*far;
 for(int i=0;i<6;i++){ if(uRg[i].z>0.){vec2 k=p-uRg[i].xy;float r=length(k)+1e-3;s.xy+=k/r*sin(r*uRg[i].w-aT*4.)*.05*exp(-r/uRg[i].z)*smoothstep(0.,.3,r);} }
 float hq=smoothstep(17.,6.,uHp.y),hr=distance(p,uHp.xz);if(hq>0.){vec2 k=(p-uHp.xz)/(hr+1e-3);s.xy+=k*(sin(hr*2.6-aT*13.)*.10+.05*(aV(p*3.+aT*4.)-.5))*hq*smoothstep(26.,3.,hr)*smoothstep(.2,2.,hr);}
 vec3 N=normalize(vec3(-s.x,1.,-s.y));float nv=max(dot(N,v),.02);float F=.022+.978*pow(1.-nv,5.);F=min(1.,F*1.12+.03);
 vec3 R=reflect(-v,N);R.y=abs(R.y);vec3 sky=aSky(R)*.92,rf;
 if(on>.5){vec2 uv=qr.xy/qr.w,k=s.xy*vec2(.16,.42)*(.4+.6*far);float sm=(.003+.012*rip)*(1.-far*.5);rf=vec3(0.);for(int i=0;i<5;i++){float f=float(i)-2.;rf+=aL(texture2D(tR,clamp(uv+k*(1.+f*.2)+vec2(0.,f*sm*.5),.002,.998)).rgb);}rf/=5.;}
 else rf=bank(p,R,sky,s.xy);
 /* what lies under: the bed drifts past more slowly than the surface, as it does through real depth */
 float dep=clamp(dn,0.,40.)*uSl;vec3 rr=refract(-v,N,.75);vec2 pb=p+rr.xz/max(-rr.y,.35)*min(dep,1.5);float gr=aV(pb*3.1)*.5+aV(pb*9.)*.3+aV(pb*27.)*.2;vec3 bed=uBe*(.45+.8*gr);float ca=texture2D(aF,pb*.21+s.xy*.5+vec2(aT*.012,0.)).x;bed*=1.+.55*pow(ca,3.)*exp(-dep*2.);
 vec3 bo=mix(uBo,uSi,smoothstep(.35,.8,aV(q0*.045)*.65+aV(q0*.14)*.35)*.6)*(.75+.5*max(dot(N,aSun),0.));vec3 body=aBody(bed,bo,uAb,dep*1.5);body*=mix(1.,.14,aNight);
 vec3 col=mix(body,rf,F)+aGlit(N,v,p*1.7,D,.10)*.7;
 /* the edge: a dark wet line, then a thread of foam and what the current gathers */
 float ln=smoothstep(.34+.12*sin(aT*.8+p.x*.6+p.y*.5),.04,abs(dn-.12));float fo=aFoam(q0*1.6,ln*.72*uSu,.21);float st=smoothstep(.74,.95,aV(q0*vec2(.35,.35))*.55+aV(q0*1.1)*.45)*uSu;fo=max(fo,aFoam(q0,st*.5,.13)*.6);if(hq>0.){vec2 k=normalize(p-uHp.xz+1e-3);fo=max(fo,hq*aFoam(p-k*fract(aT*.9)*2.4,smoothstep(17.,5.,hr)*smoothstep(.5,3.4,hr)*.8*(1.-fract(aT*.9)*.6),.16));fo=max(fo,hq*aFoam(p-k*fract(aT*.9+.5)*2.4+9.,smoothstep(17.,5.,hr)*smoothstep(.5,3.4,hr)*.8*(1.-fract(aT*.9+.5)*.6),.16));}
 col=mix(col,vec3(.62,.61,.54)*mix(1.,.2,aNight),clamp(fo,0.,.85));col=mix(col,aBot*.9,(1.-exp(-max(0.,D-60.)*uHz))*.7);
col=mix(col,vec3(.01),uTh);
#ifdef WET
 A=smoothstep(0.,.25,dn)*.25+.75;
#endif
` + END, Object.assign({def:o.wet ? {WET:1} : {}, alpha:!!o.wet}, o)); m.userData.un = un; if (o.only) return m;
    const me = new THREE.Mesh(g, m); if (!o.geo) me.position.set((o.x0 + o.x1) / 2, 0, (o.z0 + o.z1) / 2); me.position.y = o.y || 0; me.frustumCulled = o.cull !== false; me.onBeforeRender = tick; me.userData.un = un; me.userData.water = 1; if (o.mirror === true) mirror(me, un, o.mirrorY === undefined ? o.y || 0 : o.mirrorY, o.when); else if (o.mirror) { const q = o.mirror; for (const k of ['tR', 'mR', 'on']) m.uniforms[k] = un[k] = q.userData.un[k]; me.onBeforeRender = q.onBeforeRender; } return me; }
  return {GLSL, U, open, beach, still, shore, mirror, mark, after, tick, skyU, lin3, phone, mat, VSF, END, _mr:() => MR};
})();
window.AQUA = AQUA;
