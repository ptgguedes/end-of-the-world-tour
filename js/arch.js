'use strict';
/* =====================================================================
   ARCH — buildings with depth.
   · ARCH.facade(opts): a material for the plain walls of a building. The wall is divided into floors and bays and every window is cut INTO it: reveal,
     sill, frame, mullions, glass that mirrors the sky, and behind the glass a real room in perspective (back wall, floor, ceiling lamps, furniture,
     curtains or blinds), some of them lit after dark. Works on any upright box, scaled and instanced as it likes.
   · ARCH.glass(opts): the same rooms behind a single modelled pane.
   ===================================================================== */
const ARCH = (() => {
  const SUN = {value:new THREE.Vector3(0.4, 0.8, 0.3)}, white = (() => { const t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; })();
  const VP = `
varying vec4 vF; varying vec3 vFN,vFP; varying float vFi;
#ifdef FA
attribute vec4 fa;
#endif
`, VM_ = `
{ mat4 fM=modelMatrix;
#ifdef USE_INSTANCING
fM=modelMatrix*instanceMatrix;
#endif
vec4 fw=fM*vec4(transformed,1.); vFP=fw.xyz; vFN=normalize(mat3(fM)*normal); vec3 fs=vec3(length(fM[0].xyz),length(fM[1].xyz),length(fM[2].xyz));
#ifdef FA
vF=fa; vFi=fract(sin(dot(floor(fa.zw*7.3)+floor(position.xz*.31),vec2(12.99,78.2)))*437.5); vFi=floor(vFi*997.)/997.;
if(abs(normal.y)>.6) vF.z=-1.;
#else
vFi=fract(sin(dot(fM[3].xyz,vec3(12.9898,7.13,78.233)))*43758.5); vFi=floor(vFi*997.)/997.;
if(abs(normal.y)>.6) vF=vec4(position.x*fs.x,position.z*fs.z,-1.,0.);
else { bool zf=abs(normal.z)>.5; float W=zf?fs.x:fs.z; vF=vec4(zf?position.x*fs.x*sign(normal.z):-position.z*fs.z*sign(normal.x),(position.y+BY0)*fs.y,W,fs.y); }
#endif
}`;
  const COMMON = `
varying vec4 vF; varying vec3 vFN,vFP; varying float vFi;
uniform vec3 uSunD,uTrim,uFrame,uGl,uSpan,uRoof; uniform vec4 uG,uWn,uFr,uO; uniform float uNightK,uRefl,uLobby,uRoom; uniform sampler2D uWT,uWN; uniform vec3 uTl;
#define aI (floor(vFi*997.+.5)/997.)
vec3 aC,aE,aNt; float aR,aMt;
float ah(vec3 p){p=fract(p*vec3(.1031,.1130,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z*17.13);}
// a room seen through its window: p on the glass (metres in the cell), d the ray, sz the cell, D the depth
vec3 aRoom(vec3 p,vec3 d,vec2 sz,float D,vec3 id,float kind){ float h1=ah(id),h2=ah(id+7.7),h3=ah(id+3.1),h4=ah(id+19.); d.z=max(d.z,.02);
 float tx=d.x>0.?(sz.x-p.x)/d.x:p.x/max(-d.x,1e-4), ty=d.y>0.?(sz.y-p.y)/d.y:p.y/max(-d.y,1e-4), tz=D/d.z, t=min(tx,min(ty,tz)); vec3 q=p+d*t,c;
 vec3 wl=kind>.5?mix(vec3(.62,.64,.65),vec3(.5,.55,.6),h1):mix(mix(vec3(.72,.6,.42),vec3(.45,.6,.58),h1),vec3(.75,.7,.64),h2);
 float lit=step(kind>.5?.35:.5,h3);
 if(t==tz){ c=wl; vec2 u=q.xy; if(kind>.5){ c*=.8+.2*step(.06,abs(fract(u.x*.8+h1)-.5)*2.); } else { vec2 pc=vec2(sz.x*(.3+.4*h4),sz.y*.6); vec2 e=abs(u-pc)-vec2(.28+.2*h1,.2+.15*h2); float m=max(e.x,e.y); c=mix(c,vec3(.12,.07,.04),step(m,0.)); c=mix(c,mix(vec3(.6,.35,.2),vec3(.2,.4,.55),h2),step(m,-.05)); } }
 else if(t==tx) c=wl*.78; else if(d.y>0.){ c=vec3(.78); vec2 g=kind>.5?abs(fract(vec2(q.x*.7,q.z*.55))-.5):vec2(length(q.xz-vec2(sz.x*.5,D*.45))*.8); c+=(kind>.5?step(g.x,.3)*step(g.y,.14):smoothstep(.3,.12,g.x))*(.35+lit*1.5); }
 else c=kind>.5?vec3(.2,.22,.25):mix(vec3(.3,.18,.1),vec3(.42,.36,.3),h2);
 if(kind>1.5){ if(t==tz) c=mix(vec3(.42,.27,.15),vec3(.5,.36,.22),step(.5,fract(q.x*3.)))*(1.+.9*smoothstep(.5,.2,abs(q.y-sz.y*.55))*step(.4,fract(q.x*.2))); else if(t==tx) c=vec3(.72,.7,.66); else if(d.y<0.) c=vec3(.6,.57,.52)*(.9+.1*step(.02,min(fract(q.x),fract(q.z)))); lit=1.; }
 else
 // furniture on two planes inside the room
 for(int k=0;k<2;k++){ float z=D*(k==0?.32:.62); float tt=z/d.z; if(tt<t){ vec2 u=(p+d*tt).xy; float hh=ah(id+float(k)*5.3+11.); float fx=fract(u.x/ (1.1+hh)+hh*7.), H=kind>.5?.78:.55+.35*hh; bool a=u.y<H&&fx>.12; if(kind>.5) a=a||(u.y<1.22&&u.y>.84&&fx>.3&&fx<.62); if(!a&&kind<.5&&hh>.55) a=u.y<1.55&&abs(u.x-sz.x*(.25+.5*hh))<.05+.17*step(1.25,u.y); if(a){ c=kind>.5?(u.y>.8?vec3(.06,.09,.14)+lit*vec3(.02,.05,.09):vec3(.34,.26,.18)):mix(vec3(.32,.16,.12),vec3(.18,.24,.32),hh)*(u.y>1.2?2.2:1.); t=tt; q=p+d*tt; } } }
 float day=mix(1.,.2,smoothstep(0.,D,q.z));
 vec3 lamp=kind>.5?vec3(1.,.97,.9):vec3(1.,.78,.5);
 return c*(day*.34*(1.-uNightK*.93)+lit*lamp*(.1+uNightK*.95)*mix(1.,.65,q.z/D)); }
// what hangs in the window: curtains at the sides, a roller blind, slats
vec4 aShade(vec2 u,vec2 sz,vec3 id,float kind){ if(kind>1.5) return vec4(0.); float h1=ah(id+2.2),h2=ah(id+5.9); float a=0.; vec3 c=vec3(0.); if(kind>.5){ float k=h1<.45?0.:(h1-.45)*1.5; if(u.y>sz.y*(1.-k)){ float s=abs(fract(u.y*16.)-.5); a=.93; c=mix(vec3(.72,.72,.68),vec3(.5),smoothstep(.3,.5,s)*.6); } }
 else if(h1<.62){ float k=min(.45,.1+.34*h2)*sz.x; float e=min(u.x,sz.x-u.x); if(e<k){ float f=.72+.28*sin(e*42.+sin(u.y*2.)*.6); a=1.; c=mix(mix(vec3(.75,.7,.6),vec3(.62,.24,.18),step(.6,h2)),mix(vec3(.25,.4,.5),vec3(.7,.55,.25),step(.85,h2)),step(.75,h2))*f; } }
 else { float k=(h1-.62)*2.1; if(u.y>sz.y*(1.-k)){ a=1.; c=vec3(.74,.68,.56)*(.92+.08*sin(u.y*40.)); if(u.y<sz.y*(1.-k)+.04) c*=.55; } } return vec4(c,a); }
// the pane itself, seen from outside: rect sz; frame widths; returns colour in aC/aE/aR/aMt/aNt
void aPane(vec2 u,vec2 sz,vec3 d,float fw,vec3 id,float kind,float D,float room){ float fr=uFr.x,nx=max(1.,uFr.y),ny=max(1.,uFr.z);
 vec2 cl=sz/vec2(nx,ny),g=mod(u,cl),pi=floor(u/cl); vec2 e=min(g,cl-g); vec2 ed=min(u,sz-u); float bar=fr*.55; float m=max(smoothstep(fw*.7,-fw*.7,min(ed.x,ed.y)-fr),max(smoothstep(fw*.7,-fw*.7,e.x-bar*.5),smoothstep(fw*.7,-fw*.7,e.y-bar*.5)));
 vec3 p=vec3(u+vec2(room*.35,room*.6),0.); vec2 rs=sz+vec2(room*.7,room); vec4 sh=aShade(u+d.xy/max(d.z,.1)*.1,sz,id,kind); vec3 r=aRoom(p,d,rs,D,id,kind); r=mix(r,sh.rgb*(.42*(1.-uNightK*.85)+.12*uNightK*step(.5,ah(id+3.1))),sh.a);
 float cs=clamp(d.z,0.,1.),F=.04+.96*pow(1.-cs,5.); vec2 tl=vec2(ah(id+vec3(pi,1.))-.5,ah(id+vec3(pi,4.))-.5)*.022; vec2 wob=vec2(sin(u.y*2.3+id.x)*.004,sin(u.x*1.9+id.y)*.004);
 aC=uGl*(.05+uRefl*.75); aE=r*uGl*(1.-F)*(1.-uRefl*.72); aR=.045; aMt=uRefl; aNt=normalize(vec3(tl+wob,1.));
 float sd=smoothstep(.09,0.,min(ed.x,sz.y-u.y)-fr)*.45; aE*=1.-sd; aC*=1.-sd*.6;
 // the frame catches the light on its edge
 vec3 fc=uFrame*(.86+.28*smoothstep(fr*.4,fr,min(ed.x,ed.y))); aC=mix(aC,fc,m); aE*=1.-m; aR=mix(aR,.5,m); aMt*=1.-m; aNt=normalize(mix(aNt,vec3(0.,0.,1.),m)); }
vec3 aRay(){ vec3 V=normalize(vFP-cameraPosition),N=normalize(vFN),T=normalize(cross(vec3(0.,1.,0.),N)); return vec3(dot(V,T),V.y,-dot(V,N)); }
vec3 aSunB(){ vec3 N=normalize(vFN),T=normalize(cross(vec3(0.,1.,0.),N)); return vec3(dot(uSunD,T),uSunD.y,dot(uSunD,N)); }
`;
  const FACADE = `
void aWall(vec2 u,float fw,float shade){ vec2 t=u/uTl.x; vec3 w=texture2D(uWT,t).rgb; vec3 n=texture2D(uWN,t).xyz*2.-1.; float far=1.-smoothstep(.01,.12,fw); float st=.93+.07*sin(u.x*.7+aI*9.)*sin(u.y*.45+aI*5.); aC=diffuse*mix(vec3(1.),w*uTl.z,uTl.y)*st*shade; aNt=normalize(vec3(n.xy*uTl.y*far*.8,1.)); aR=.9; aMt=0.; aE=vec3(0.); }
void aFacade(){ aE=vec3(0.); aNt=vec3(0.,0.,1.); aR=.92; aMt=0.; if(vF.z<0.){ vec2 rt=vFP.xz/uTl.x*.7; aC=uRoof*mix(vec3(1.),texture2D(uWT,rt).rgb*uTl.z,uTl.y); return; }
 float s=vF.x+vF.z*.5,y=vF.y,W=vF.z,H=vF.w; vec3 d=aRay(),sb=aSunB(); float fw=max(fwidth(s),fwidth(y))+1e-4;
 float bay=uG.x,fh=uG.y,gh=uG.z,mg=min(uG.w,W*.2),pr=uO.x; bool lob=y<gh; float nf=max(1.,floor((H-gh-pr)/fh+.4)); if(!lob) fh=max(.5,(H-gh-pr)/nf); float ww=uWn.x,wh=uWn.y,sl=uWn.z,R=uWn.w; float st=uFr.w; vec2 c0;
 if(lob){ bay=max(bay,3.4); fh=gh; ww=bay-.5; wh=gh-1.15; sl=.12; }
 float iw=W-2.*mg,n=max(1.,floor(iw/bay+.5)); bay=iw/n; if(st>.5||lob) ww=min(ww,bay-.12); if(st>1.5&&!lob) ww=bay; else ww=min(ww,bay-.25);
 float i=floor((s-mg)/bay),f=lob?0.:floor((y-gh)/fh),yb=lob?0.:gh+f*fh; vec2 u=vec2(s-mg-i*bay,y-yb); bool in_=i>=0.&&i<n&&(lob?uLobby>.5:f<nf); vec3 id=vec3(i+aI*91.,f+3.,aI*57.+floor(vFN.x*3.+.5)+floor(vFN.z*5.+.5)*2.); R*=1.-smoothstep(.06,.22,fw);
 vec2 a=vec2((bay-ww)*.5,sl),z=u-a,sz=vec2(ww,wh); float ed=min(min(z.x,sz.x-z.x),min(z.y,sz.y-z.y)); if(st>1.5&&!lob) ed=min(z.y,sz.y-z.y);
 // wall: courses at every floor, sills and heads, water stains under the sills, a cornice, darker foot
 float sh=1.; vec3 tr=vec3(-1.); float k;
 aWall(vec2(s,y),fw,1.);
 if(!lob&&f>=nf-.5||y>H-pr){ float t=H-y; k=smoothstep(fw,-fw,t-.35); aC=mix(aC,uTrim*.95,k*uO.y); aC*=1.-.4*uO.y*smoothstep(.75,.36,t)*step(.36,t); }
 if(!lob&&uO.y>.01){ float t=u.y; float bd=smoothstep(fw,-fw,abs(t-.09)-.09); aC=mix(aC,uTrim*(.86+.2*smoothstep(.0,.17,t)),bd*uO.y); float ub=fh-u.y; aC*=1.-.32*uO.y*smoothstep(.3,.0,ub); }
 if(in_&&!lob&&st<.5){ float xs=max(-z.x,z.x-sz.x); if(uO.z>.01){ float sill=smoothstep(fw,-fw,max(xs-.09,abs(z.y+.06)-.06)); aC=mix(aC,uTrim*(.9+.25*smoothstep(-.12,0.,z.y)),sill*uO.z); aC*=1.-.38*uO.z*step(z.y,-.12)*smoothstep(-.42,-.12,z.y)*smoothstep(fw,-fw,xs-.06); float hd=smoothstep(fw,-fw,max(xs-.1,abs(z.y-sz.y-.09)-.09)); aC=mix(aC,uTrim*(.88+.2*smoothstep(sz.y,sz.y+.18,z.y)),hd*uO.z);
  aC*=1.-.13*uO.z*step(z.y,-.12)*smoothstep(-1.4,-.2,z.y)*(.5+.5*sin(s*31.))*step(xs,.0); } }
 if(st>.5&&st<1.5&&!lob){ // glass skins: spandrel panels between the floors, fins outside
  vec3 wc=aC; aC=uSpan*(.9+.1*ah(id)); aR=.22; aMt=uRefl*.75; aNt=normalize(vec3((ah(id+3.)-.5)*.02,(ah(id+8.)-.5)*.02,1.)); if(i<0.||i>=n||f>=nf){ aC=uSpan; }
 }
 if(lob&&gh>.01){ aC=mix(aC,uTrim*.8,.6); aC*=.75+.25*smoothstep(0.,.5,y); float t=gh-y; float bn=smoothstep(fw,-fw,abs(t-.42)-.42); aC=mix(aC,uTrim,bn); aC*=1.-.4*smoothstep(.0,.12,t-.84)*smoothstep(1.3,.84,t); }
 if(in_){ float al=clamp(ed/fw+.5,0.,1.); if(al>0.){ vec3 c1=aC,e1=aE,n1=aNt; float r1=aR,m1=aMt; float dz=max(d.z,.03); vec2 h=z+d.xy/dz*R; vec2 q=clamp(h,vec2(0.),sz); bool side=(st>1.5&&!lob)?(h.y<0.||h.y>sz.y):(h.x<0.||h.y<0.||h.x>sz.x||h.y>sz.y);
  if(side){ float tx=1e3,ty=1e3; if(!(st>1.5&&!lob)) tx=d.x>0.?(sz.x-z.x)/d.x:z.x/max(-d.x,1e-4); ty=d.y>0.?(sz.y-z.y)/d.y:z.y/max(-d.y,1e-4); vec3 p=vec3(z,0.)+d*min(tx,ty); aWall(vec2(s,y)+(st>.5?0.:1.)*(p.xy-z),fw,.8); if(st>.5) aC=uFrame; aNt=tx<ty?vec3(-sign(d.x),0.,.05):vec3(0.,-sign(d.y),.05); if(tx>=ty&&d.y<0.) aC=mix(aC,uTrim,.7*uO.z); aC*=mix(1.,.6,clamp(p.z/max(R,.01),0.,1.)); }
  else { aPane(q,sz,d,fw,id,lob?2.:uRoom,lob?7.:(uRoom>.5?6.:4.2),lob?0.:1.);
   if(sb.z>.02){ vec2 o=q+sb.xy/sb.z*R; float l=min(min(o.x,sz.x-o.x),sz.y-o.y); if(st>1.5&&!lob) l=sz.y-o.y; float sd=smoothstep(.02,-.02,l); aC*=1.-.5*sd; } }
  aC=mix(c1,aC,al); aE=mix(e1,aE,al); aNt=normalize(mix(n1,aNt,al)); aR=mix(r1,aR,al); aMt=mix(m1,aMt,al); } }
 if(st>.5&&!lob&&uO.w>.01){ float x=mod(s-mg,bay); x=min(x,bay-x); float D=uO.w*(1.-smoothstep(.06,.25,fw)); // vertical fins stand proud of the glass: seen from the side they hide part of it
  float vx=d.x/max(d.z,.05); float sx=mod(s-mg,bay); float a0=sx,b0=bay-sx; float cv=0.,fc=0.; if(vx>0.){ cv=smoothstep(fw,-fw,a0-D*vx)*0.; } float lim=min(D*abs(vx),bay*.6); float dd=vx>0.?b0:a0; cv=smoothstep(fw,-fw,dd-lim-.035); fc=smoothstep(fw,-fw,x-.035); float mm=max(cv,fc); if(i>=0.&&i<=n){ aC=mix(aC,uFrame*(fc>.5?1.:.62),mm); aE*=1.-mm; aR=mix(aR,.42,mm); aMt=mix(aMt,.35,mm); aNt=normalize(mix(aNt,fc>.5?vec3(0.,0.,1.):vec3(-sign(vx),0.,.2),mm)); } }
}
`;
  const PANE = `
void aFacade(){ aE=vec3(0.); aNt=vec3(0.,0.,1.); aR=.5; aMt=0.; if(vF.z<0.){ aC=uFrame; return; } float s=vF.x+vF.z*.5,y=vF.y; vec3 d=aRay(); float fw=max(fwidth(s),fwidth(y))+1e-4; aPane(vec2(s,y),vF.zw,d,fw,vec3(aI*91.,aI*37.,aI*57.),uRoom,uRoom>.5?6.:4.2,1.); }
`;
  function mk(src, o, key) { const c = v => lin(v), m = stdMat({color:o.wall === undefined ? 0xffffff : o.wall, roughness:0.9}); const U = {uSunD:SUN, uTrim:{value:c(o.trim === undefined ? 0xe8e2d4 : o.trim)}, uFrame:{value:c(o.frame === undefined ? 0xf2f0ea : o.frame)}, uGl:{value:c(o.glass === undefined ? 0xe4eef2 : o.glass)}, uSpan:{value:c(o.span === undefined ? 0x2a3a48 : o.span)}, uRoof:{value:c(o.roof === undefined ? 0x9a958a : o.roof)},
      uG:{value:new THREE.Vector4(o.bay || 3, o.floor || 3.2, o.ground || 0, o.margin === undefined ? 0.4 : o.margin)}, uWn:{value:new THREE.Vector4(o.w || 1.4, o.h || 1.5, o.sill === undefined ? 0.9 : o.sill, o.depth === undefined ? 0.22 : o.depth)}, uFr:{value:new THREE.Vector4(o.fw === undefined ? 0.06 : o.fw, o.nx || 2, o.ny || 1, {punched:0, curtain:1, ribbon:2}[o.style || 'punched'])}, uO:{value:new THREE.Vector4(o.parapet === undefined ? 0.9 : o.parapet, o.bands === undefined ? 1 : o.bands, o.sills === undefined ? 1 : o.sills, o.fin || 0)},
      uNightK:window.FIN ? FIN.night : {value:0}, uRefl:{value:o.refl || 0}, uLobby:{value:o.lobby ? 1 : 0}, uRoom:{value:o.room === 'office' ? 1 : 0}, uWT:{value:white}, uWN:{value:white}, uTl:{value:new THREE.Vector3(o.tile || 3, 0, o.gain || 1)}};
    if (o.tex) { const t = getTex(o.tex), q = texMat(t, 1, 1); U.uWT.value = q.map; if (q.normalMap) U.uWN.value = q.normalMap; else U.uWN.value = flat(); U.uTl.value.y = o.texK === undefined ? 1 : o.texK; } else U.uWN.value = flat();
    m.userData.arch = U; m.userData.near = 1; m.userData.lit = 1; m.envMapIntensity = o.env === undefined ? 1.1 : o.env; m.defines = Object.assign(m.defines || {}, {BY0:o.y0 === undefined ? '.5' : o.y0.toFixed(3)}); if (o.fa) m.defines.FA = 1; m.extensions = {derivatives:true};
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U); if (window.FXP) { sh.uniforms.uNear = FXP.near; sh.uniforms.uHero = FXP.heroU; } sh.vertexShader = VP + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VM_);
      sh.fragmentShader = (window.FXP ? 'uniform vec3 uNear;uniform vec4 uHero;\n' : '') + 'uniform vec3 diffuse;\n' + COMMON + src + sh.fragmentShader.replace('uniform vec3 diffuse;', '').replace('#include <map_fragment>', (window.FXP ? THREE.ShaderChunk.fx_near : '') + '\naFacade(); diffuseColor.rgb=aC;').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=aR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=aMt;').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{ vec3 aN=normalize(vFN),aT=normalize(cross(vec3(0.,1.,0.),aN)); if(vF.z>0.) normal=normalize((viewMatrix*vec4(aT*aNt.x+vec3(0.,1.,0.)*aNt.y+aN*aNt.z,0.)).xyz); }').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=aE;'); };
    m.customProgramCacheKey = () => 'arch' + key + (o.fa ? 'a' : '') + m.defines.BY0; return m; }
  let _f = null; const flat = () => _f || (_f = (() => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1, THREE.RGBAFormat); t.needsUpdate = true; return t; })());
  const phone = typeof isTouch !== 'undefined' && isTouch, C = {};
  // the same options give the same material
  const memo = (k, o, src) => { const q = k + JSON.stringify(o); return C[q] || (C[q] = mk(src, o, k)); };
  return {SUN, facade:o => memo('F', o, FACADE), glass:(o = {}) => memo('G', o, PANE), phone, step() { const s = window.E && E.sky; if (s && s.sun) SUN.value.copy(s.sun.position).sub(s.sun.target.position).normalize(); }, cache:C};
})();
window.ARCH = ARCH;
