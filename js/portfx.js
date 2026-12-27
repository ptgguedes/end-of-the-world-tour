'use strict';
/* =====================================================================
   PORTFX — light, weather and water for a working harbour seen from the opposite bank.
   weather(mat, o)   years of rain, soot, rust and dust on any plain material, measured in metres so it never repeats; o = {rust, run, dirt, algae, soot}
   bakeSun(objs, box) one shadow map of the whole bank, drawn once: every crane, stack and cornice throws its shadow, and it costs nothing afterwards
   sea(o)            the river: a true mirror image of the bank broken up by two trains of ripples, wind lanes, the murk of the Riachuelo, foam along hulls and walls
   ===================================================================== */
const PORTFX = (() => {
  const phone = typeof isTouch !== 'undefined' && isTouch, U = {pSh:{value:null}, pM:{value:new THREE.Matrix4()}, pOn:{value:0}, pT:{value:1 / 2048}, pHz:{value:new THREE.Color(0.55, 0.69, 0.83)}, pNi:{value:0}}, SUN = new THREE.Vector3(40, 80, -50).normalize();
  const NOI = `float pH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*71.7);}
float pN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(pH(i),pH(i+vec2(1.,0.)),f.x),mix(pH(i+vec2(0.,1.)),pH(i+vec2(1.,1.)),f.x),f.y);}
`;
  const FH = `varying vec3 pW;varying vec3 pNr;uniform vec4 pK;uniform vec2 pK2;uniform highp sampler2D pSh;uniform mat4 pM;uniform float pOn;uniform float pT;
uniform vec3 pHz;uniform float pNi;
const vec4 pUn=vec4(255./256./16777216.,255./256./65536.,255./256./256.,255./256.);
` + NOI + `float pShade(){ if(pOn<.5) return 1.; vec4 q=pM*vec4(pW+normalize(pNr)*.14,1.); vec3 c=q.xyz; if(c.x<0.||c.x>1.||c.y<0.||c.y>1.||c.z>1.) return 1.; float s=0.; c.z-=.0011; float a=6.283*pH(gl_FragCoord.xy); mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
 for(int i=0;i<6;i++){ float f=float(i); vec2 o=r*(vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/6.))*pT*1.5; s+=step(c.z,dot(texture2D(pSh,c.xy+o),pUn)); } return s/6.; }
`;
  const FM = `{ vec3 n=normalize(pNr),an=abs(n); vec2 q=an.y>.72?pW.xz:an.x>an.z?pW.zy:pW.xy; float px=length(fwidth(q)), up=1.-smoothstep(.55,.8,an.y);
 float big=pN(q*.19+3.)*.65+pN(q*.53)*.35, mid=pN(q*1.35+9.), fine=mix(pN(q*7.),.5,smoothstep(.06,.3,px));
 vec3 c=diffuseColor.rgb; float l=dot(c,vec3(.3,.59,.11));
 c*=.80+.30*big+.09*(mid-.5)+.08*(fine-.5);
 c=mix(c,vec3(l)*vec3(1.04,1.,.93)*1.08,.16*big*pK.y);                                                   /* sun-bleached */
 float run=pN(vec2(q.x*2.7+pN(q*.6)*1.3,q.y*.11))*.6+pN(vec2(q.x*8.5,q.y*.2+5.))*.4; run=smoothstep(.5,.82,run)*up*pK.y; c*=mix(vec3(1.),vec3(.60,.54,.48),run*.72);   /* rain runs */
 float fl=mix(pN(q*3.7+31.),.5,smoothstep(.12,.6,px)); float ru=smoothstep(.70,.86,fl*.36+fine*.22+pN(q*vec2(.6,.34)+21.)*.44+run*.2)*min(1.,pK.x*1.25); c=mix(c,mix(vec3(.115,.036,.014),vec3(.27,.105,.036),fine),ru*.86); roughnessFactor=mix(roughnessFactor,.96,ru); metalnessFactor*=1.-ru;
 float gr=smoothstep(3.4,-.2,pW.y-pK2.x+mid*1.3)*pK.z; c*=mix(vec3(1.),vec3(.58,.54,.49),gr*.8);        /* dust and splashes near the ground */
 c*=mix(1.,.62,pK2.y*smoothstep(.35,.85,pN(q*vec2(.31,.13)+40.))*up);                                      /* soot */
 float al=pK.w*(1.-smoothstep(-2.05,-1.25,pW.y+mid*.5)); c=mix(c,vec3(.020,.032,.016)*(.7+fine),al*.88); /* weed and wet at the waterline */
 c*=n.y<-.4?.62:1.; diffuseColor.rgb=c; }
`;
  function weather(m, o = {}) {
    const K = {value:new THREE.Vector4(o.rust || 0, o.run === undefined ? 0.6 : o.run, o.dirt === undefined ? 0.6 : o.dirt, o.algae || 0)}, K2 = {value:new THREE.Vector2(o.gy === undefined ? -1.2 : o.gy, o.soot || 0)};
    m.userData.near = 1; m.userData.lit = 1;
    m.onBeforeCompile = sh => { sh.uniforms.pK = K; sh.uniforms.pK2 = K2; Object.assign(sh.uniforms, U);
      sh.vertexShader = 'varying vec3 pW;varying vec3 pNr;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
{ mat4 pI=modelMatrix;
#ifdef USE_INSTANCING
pI=modelMatrix*instanceMatrix;
#endif
pW=(pI*vec4(position,1.)).xyz; pNr=normalize(mat3(pI)*(normal/vec3(dot(pI[0].xyz,pI[0].xyz),dot(pI[1].xyz,pI[1].xyz),dot(pI[2].xyz,pI[2].xyz)))); }`);
      sh.fragmentShader = FH + sh.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n' + FM)
        .replace('#include <lights_fragment_begin>', 'float pS1=pShade();\n' + THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight );', 'getDirectionalDirectLightIrradiance( directionalLight, geometry, directLight ); directLight.color*=pS1;'))
        .replace('#include <tonemapping_fragment>', '{ float hd=max(distance(cameraPosition,pW)-55.,0.); gl_FragColor.rgb=mix(gl_FragColor.rgb,pHz*mix(1.,.12,pNi),(1.-exp(-hd*.0014))*.78); }\n#include <tonemapping_fragment>')
        .replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.indirectDiffuse*=mix(.80,1.,pS1); reflectedLight.indirectSpecular*=mix(.55,1.,pS1);'); };
    m.customProgramCacheKey = () => 'portw4'; m.extensions = {derivatives:true}; return m; }

  // ---------------------------------------------------------------- the sun's shadows, drawn once
  let RT = null;
  function bakeSun(b, w = phone ? 1536 : 3072, h = w / 2) { // b: {c:[x,y,z], x, y, z} half sizes of what throws shadows; the objects are those on layer 6
    if (!RT) RT = new THREE.WebGLRenderTarget(w, h, {minFilter:THREE.NearestFilter, magFilter:THREE.NearestFilter, format:THREE.RGBAFormat, generateMipmaps:false});
    const c = new THREE.Vector3(...b.c), cam = new THREE.OrthographicCamera(-b.w, b.w, b.h, -b.h, 1, b.d * 2); cam.position.copy(c).addScaledVector(SUN, b.d); cam.up.set(0, 1, 0); cam.lookAt(c); cam.layers.set(6); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const dm = new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking, side:THREE.DoubleSide}), was = [renderer.getRenderTarget(), scene.background, scene.overrideMaterial, scene.fog, renderer.shadowMap.needsUpdate, scene.environment], cc = renderer.getClearColor(new THREE.Color()).clone(), ca = renderer.getClearAlpha();
    scene.background = null; scene.fog = null; scene.overrideMaterial = dm; scene.environment = null; renderer.shadowMap.needsUpdate = false; renderer.setClearColor(0xffffff, 1);
    try { renderer.setRenderTarget(RT); renderer.clear(); renderer.render(scene, cam); } finally { renderer.setRenderTarget(was[0]); scene.background = was[1]; scene.overrideMaterial = was[2]; scene.fog = was[3]; renderer.shadowMap.needsUpdate = was[4]; scene.environment = was[5]; renderer.setClearColor(cc, ca); dm.dispose(); }
    U.pM.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); U.pSh.value = RT.texture; U.pT.value = 1 / w; U.pOn.value = 1; }

  // ---------------------------------------------------------------- the river
  let MR = null; const HN = 14;
  function sea(o) { // o: {x0, x1, z0, z1, y, normal, hulls:[[x, z, halfX, halfZ]…]}
    const hulls = Array.from({length:HN}, (_, i) => { const q = o.hulls[i]; return q ? new THREE.Vector4(...q) : new THREE.Vector4(0, 1e5, 0, 0); });
    const un = {tR:{value:null}, mR:{value:new THREE.Matrix4()}, on:{value:0}, t:{value:0}, sun:{value:SUN}, nm:{value:o.normal}, zz:{value:new THREE.Vector2(o.z0, o.z1)}, hl:{value:hulls}, wk:{value:new THREE.Vector4(0, 1e5, 0, 0)}, top:{value:E.sky.u.top.value}, bot:{value:E.sky.u.bot.value}, night:E.sky.u.night};
    const mat = new THREE.ShaderMaterial({uniforms:un, toneMapped:false, extensions:{derivatives:true}, vertexShader:'varying vec3 w;varying vec4 q;uniform mat4 mR;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=mR*p;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader:`varying vec3 w;varying vec4 q;uniform sampler2D tR,nm;uniform float on,t,night;uniform vec3 sun,top,bot;uniform vec2 zz;uniform vec4 hl[${HN}];uniform vec4 wk;
` + NOI + `vec3 L(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
void main(){ vec2 p=w.xz; vec3 e=cameraPosition-w; float D=length(e); vec3 v=e/D;
 float lane=pN(p*vec2(.011,.045)+vec2(t*.012,0.))*.6+pN(p*vec2(.03,.12)+7.)*.4; float calm=smoothstep(.30,.62,lane);
 vec2 a=texture2D(nm,p*.052+vec2(t*.011,t*.005)).xy*2.-1., b=texture2D(nm,p.yx*vec2(.021,.017)-vec2(t*.004,-t*.006)).xy*2.-1., c=texture2D(nm,p*.19+vec2(-t*.02,t*.017)).xy*2.-1.;
 float far=1./(1.+D*.010); vec2 s=(a*.55+b*.75+c*.40*far)*mix(.35,1.,calm);
 /* the wake of whoever is passing: two arms and a churned path */
 vec2 k=p-wk.xy; k.x*=wk.w; float wz=0.,ch=0.; if(k.x<0.&&k.x>-90.){ float arm=abs(k.y)-(.8-k.x*.20); wz=exp(-arm*arm*.35)*exp(k.x*.028); ch=smoothstep(2.6,.0,abs(k.y)+k.x*.02)*exp(k.x*.05); s+=vec2(.5,sign(k.y))*wz*sin(arm*3.1+t*3.)*.9*wk.z; }
 vec3 N=normalize(vec3(s.x*.15,1.,s.y*.15)); float nv=max(dot(N,v),.0); float F=.022+.978*pow(1.-nv,5.); F=mix(F,min(1.,F*1.15+.04),.5);
 vec3 R=reflect(-v,N); R.y=abs(R.y);
 vec3 sky=mix(bot,top,pow(clamp(R.y*1.25,0.,1.),.62))*.86; vec3 rf;
 if(on>.5){ vec2 uv=q.xy/q.w; vec2 d=s*vec2(.022,.060)*(.35+.65*far); float sm=.004+.020*calm*(1.-far*.5); rf=vec3(0.); for(int i=0;i<5;i++){ float f=float(i)-2.; rf+=L(texture2D(tR,clamp(uv+d*(1.+f*.22)+vec2(0.,f*sm*.5),.002,.998)).rgb); } rf/=5.; }
 else { float h=R.z>.02?(zz.y-p.y)/R.z*R.y:99.; float ed=12.+9.*pN(vec2((p.x+R.x/max(R.z,.02)*(zz.y-p.y))*.07,1.)); vec3 bank=mix(vec3(.11,.075,.055),vec3(.16,.155,.145),smoothstep(.3,.7,pN(vec2((p.x+R.x/max(R.z,.02)*(zz.y-p.y))*.045,4.))*.7+pN(vec2((p.x+R.x/max(R.z,.02)*(zz.y-p.y))*.21,9.+s.y))*.3)); rf=mix(bank*(.8+.5*pN(vec2(p.x*.6+s.x*2.,h*.35))),sky,smoothstep(ed-5.,ed+3.,h+s.y*3.)); }
 float mud=pN(p*.035+2.)*.6+pN(p*.12)*.4; vec3 body=mix(vec3(.020,.031,.024),vec3(.050,.052,.032),mud); body*=.8+.5*max(0.,dot(N,sun)); body+=vec3(.012,.018,.012)*(1.-nv);
 vec3 col=mix(body,rf,clamp(F*1.05,0.,1.));
 vec3 N2=normalize(vec3(s.x*.22+c.x*.10,1.,s.y*.22+c.y*.10)); float sp=pow(max(dot(reflect(-v,N2),sun),0.),260.); col+=vec3(1.,.93,.78)*sp*1.6*(1.-night);
 /* walls and hulls: a dark contact line, a broken line of foam, scum and petals gathered in the corners */
 float dw=min(p.y-zz.x,zz.y-p.y), dh=1e3; for(int i=0;i<${HN};i++){ vec2 g=abs(p-hl[i].xy)-hl[i].zw; dh=min(dh,length(max(g,0.))+min(max(g.x,g.y),0.)); }
 float dd=min(dw,dh), fn=pN(mat2(.8,.6,-.6,.8)*p*3.1+vec2(t*.10,0.))*.46+pN(mat2(.6,-.8,.8,.6)*p*7.3-vec2(0.,t*.13))*.32+pN(p*17.+t*.1)*.22, la=smoothstep(.74,.98,1.-abs(2.*fn-1.)); col*=1.-.55*exp(-max(dd,0.)*1.1);
 float fo=smoothstep(.5+.2*sin(t*.7+p.x*.3),-.05,dd-fn*.6)*(la*.5+smoothstep(.5,.75,fn)*.18); fo=max(fo,ch*smoothstep(.45,.75,fn)*.8*wk.z); fo+=wz*smoothstep(.55,.8,fn)*.25*wk.z; col=mix(col,vec3(.56,.57,.52)*(1.-.75*night),clamp(fo,0.,.8));
 vec2 cl=floor(p*1.7),cf=fract(p*1.7)-.5; float h1=pH(cl),h2=pH(cl+17.); float pt=step(.965,h1)*smoothstep(9.,1.5,dw)*step(p.y,zz.x+12.); vec2 of=vec2(h2-.5,pH(cl+31.)-.5)*.5+vec2(sin(t*.3+h1*40.),cos(t*.24+h2*40.))*.05; float pe=smoothstep(.075,.05,length((cf-of)*vec2(1.,1.6))); col=mix(col,h2>.45?vec3(.30,.17,.52):vec3(.20,.17,.06),pt*pe*.9*(1.-night*.7));
 float hz=1.-exp(-max(0.,D-90.)*.0016); col=mix(col,bot*.80,hz*.55);
 gl_FragColor=vec4(col,1.);
#include <encodings_fragment>
}`});
    const g = new THREE.PlaneGeometry(o.x1 - o.x0, o.z1 - o.z0 + 1).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, mat); m.position.set((o.x0 + o.x1) / 2, o.y, (o.z0 + o.z1) / 2); scene.add(m);
    // the mirror: the bank, the boats, the bridge and the sky once more from below the surface, at reduced size
    if (!phone) { const cam = new THREE.PerspectiveCamera(), pl = new THREE.Plane(), cp = new THREE.Vector4(), qv = new THREE.Vector4(), P = new THREE.Vector3(), T = new THREE.Vector3(), up = new THREE.Vector3(), lm = new THREE.Matrix4(); let busy = false; const key = new Float32Array(17);
      m.onBeforeRender = (rd, sc, view) => { if (busy || !view.isPerspectiveCamera) return; const F = window.FXP; if (!F || F.q === 0 || view.position.z < 26 || view.position.y < o.y + 0.2) { un.on.value = 0; return; }
        const el = view.matrixWorld.elements; let same = un.on.value > 0.5 && Math.abs(key[16] - view.fov) < 1e-3; for (let i = 0; i < 16; i++) { if (Math.abs(key[i] - el[i]) > 1e-5) same = false; key[i] = el[i]; } key[16] = view.fov; if (same && (m._n = (m._n || 0) + 1) % 6) return;
        if (!MR) { MR = new THREE.WebGLRenderTarget(F.q > 1 ? 1024 : 768, F.q > 1 ? 512 : 384, {minFilter:THREE.LinearFilter, magFilter:THREE.LinearFilter, format:THREE.RGBAFormat, stencilBuffer:false}); MR.texture.encoding = THREE.sRGBEncoding; }
        P.setFromMatrixPosition(view.matrixWorld); P.y = 2 * o.y - P.y; T.set(0, 0, -1).applyMatrix4(lm.extractRotation(view.matrixWorld)); T.y *= -1; T.add(P); up.set(0, 1, 0).applyMatrix4(lm); up.y *= -1; up.negate(); cam.position.copy(P); cam.up.copy(up); cam.lookAt(T); cam.near = view.near; cam.far = view.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(view.projectionMatrix); cam.layers.set(5);
        un.mR.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        pl.setFromNormalAndCoplanarPoint(up.set(0, 1, 0), T.set(0, o.y - 0.02, 0)).applyMatrix4(cam.matrixWorldInverse); cp.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const pm = cam.projectionMatrix.elements; qv.set((Math.sign(cp.x) + pm[8]) / pm[0], (Math.sign(cp.y) + pm[9]) / pm[5], -1, (1 + pm[10]) / pm[14]); cp.multiplyScalar(2 / cp.dot(qv)); pm[2] = cp.x; pm[6] = cp.y; pm[10] = cp.z + 1; pm[14] = cp.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        const rt = rd.getRenderTarget(), sm = rd.shadowMap.needsUpdate, bg = sc.background; busy = true; rd.shadowMap.needsUpdate = false; m.visible = false; try { rd.setRenderTarget(MR); rd.clear(); rd.render(sc, cam); un.tR.value = MR.texture; un.on.value = 1; } catch (err) { console.error(err); un.on.value = 0; m.onBeforeRender = () => {}; } finally { m.visible = true; rd.shadowMap.needsUpdate = sm; sc.background = bg; rd.setRenderTarget(rt); busy = false; } }; }
    m.userData.un = un; return m; }
  return {weather, bakeSun, sea, phone, SUN, U};
})();
