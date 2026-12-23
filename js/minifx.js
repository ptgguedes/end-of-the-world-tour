'use strict';
/* =====================================================================
   MFX — effects and modelling helpers shared by the epilogues (js/mini_*.js):
   camera-facing puffs (smoke, steam, spray), animated flames, lofted hulls, a rotor sound.
   ===================================================================== */
const MFX = (() => {
  const FOG = {uFc:{value:new THREE.Color()}, uFn:{value:50}, uFf:{value:500}, uT:{value:0}, uTh:{value:0}};   // shared by every effect: the map's fog, the clock, the thermal view
  const tick = dt => { FOG.uT.value += dt; if (scene.fog) { FOG.uFc.value.copy(scene.fog.color); FOG.uFn.value = scene.fog.near; FOG.uFf.value = scene.fog.far; } };
  const quad = () => { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
  // ---- puffs: n soft billboards moved by the CPU. spawn(x,y,z, vx,vy,vz, {life, s0, s1, a, c, drag, g, rise}); kind 0 = smoke / steam (lit, billowing), 1 = water (bright, streaky), 2 = additive spark
  const PF = `precision highp float;uniform vec3 uFc;uniform float uFn,uFf,uT,uTh,uKind;uniform vec3 uKey;varying vec2 vU;varying vec4 vC;varying float vD,vS;
#include <common>
float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vU-0.5;float r=length(p)*2.;if(r>1.)discard;float a;vec3 c=vC.rgb;
if(uKind<0.5){float n=ns(p*4.+vS*17.)*0.6+ns(p*9.+vS*31.-uT*0.12)*0.4;a=smoothstep(1.,0.15,r+(n-0.5)*0.9)*(0.55+0.6*n);float l=clamp(0.62+p.y*0.75+(n-0.5)*0.7,0.25,1.25);c*=l;c+=uKey*pow(clamp(0.5-p.y,0.,1.),2.)*0.55;a*=1.-0.93*uTh;}
else if(uKind<1.5){float n=ns(vec2(p.x*9.,p.y*4.)+vS*23.);a=smoothstep(1.,0.,r)*(0.25+1.1*smoothstep(0.35,0.8,n));c*=0.8+0.5*n;c=mix(c,vec3(0.),uTh*0.9);}
else{a=pow(1.-r,2.);}
gl_FragColor=vec4(c,a*vC.a);if(gl_FragColor.a<0.004)discard;
#include <tonemapping_fragment>
#include <encodings_fragment>
float f=smoothstep(uFn,uFf,vD);if(uKind<1.5)gl_FragColor.rgb=mix(gl_FragColor.rgb,pow(uFc,vec3(0.4545)),f*0.8);}`;
  const PV = `attribute vec3 iP;attribute vec4 iC;attribute vec3 iS;varying vec2 vU;varying vec4 vC;varying float vD,vS;void main(){vU=position.xy+0.5;vC=iC;vS=iS.z;vec4 m=modelViewMatrix*vec4(iP,1.);float c=cos(iS.y),s=sin(iS.y);m.xy+=mat2(c,s,-s,c)*position.xy*iS.x;vD=-m.z;gl_Position=projectionMatrix*m;}`;
  function puffs(n, kind, key) {
    const g = quad(), P = new Float32Array(n * 3), C = new Float32Array(n * 4), Z = new Float32Array(n * 3), aP = new THREE.InstancedBufferAttribute(P, 3), aC = new THREE.InstancedBufferAttribute(C, 4), aS = new THREE.InstancedBufferAttribute(Z, 3);
    for (const a of [aP, aC, aS]) a.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', aP); g.setAttribute('iC', aC); g.setAttribute('iS', aS);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms:Object.assign({uKind:{value:kind}, uKey:{value:key || new THREE.Color(0, 0, 0)}}, FOG), vertexShader:PV, fragmentShader:PF, transparent:true, depthWrite:false, blending:kind === 2 ? THREE.AdditiveBlending : THREE.NormalBlending}));
    m.frustumCulled = false; m.renderOrder = kind === 0 ? 6 : 7; g.instanceCount = 0; const L = [], free = [];
    const o = {mesh:m, L, spawn(x, y, z, vx, vy, vz, q) { if (L.length >= n) return null; const p = free.pop() || {}; Object.assign(p, {x, y, z, vx, vy, vz, t:0, life:2, s0:1, s1:3, a:0.5, c:null, drag:0.5, g:0, fi:0.15, r:Math.random() * 6.28, w:(Math.random() - 0.5) * 0.5, sd:Math.random(), hit:null, tag:null}, q); L.push(p); return p; },
      update(dt) { let k = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; p.t += dt; const u = p.t / p.life; if (u >= 1 || (p.hit && p.hit(p, dt))) { L[i] = L[L.length - 1]; L.pop(); free.push(p); i--; continue; }
          const d = Math.exp(-p.drag * dt); p.vx *= d; p.vz *= d; p.vy = p.vy * d - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += p.w * dt; }
        L.length && kind === 0 && L.sort((a, b) => dist(b) - dist(a));
        for (const p of L) { const u = p.t / p.life, s = p.s0 + (p.s1 - p.s0) * Math.sqrt(u), a = p.a * Math.min(1, u / p.fi) * (1 - u) * (u > 0.5 ? 1 : 1); P[k * 3] = p.x; P[k * 3 + 1] = p.y; P[k * 3 + 2] = p.z; C[k * 4] = p.c.r; C[k * 4 + 1] = p.c.g; C[k * 4 + 2] = p.c.b; C[k * 4 + 3] = a; Z[k * 3] = s; Z[k * 3 + 1] = p.r; Z[k * 3 + 2] = p.sd; k++; }
        g.instanceCount = k; aP.needsUpdate = aC.needsUpdate = aS.needsUpdate = true; }, clear() { L.length = 0; g.instanceCount = 0; }};
    return o; }
  const dist = p => { const c = camera.position; return (p.x - c.x) ** 2 + (p.y - c.y) ** 2 + (p.z - c.z) ** 2; };
  // ---- flames: upright quads that turn to the camera, the fire itself drawn by noise rising through a teardrop. set(i, x,y,z, w,h, k, phase)
  function flames(n) {
    const g = quad(), A = new Float32Array(n * 3), B = new Float32Array(n * 4), aA = new THREE.InstancedBufferAttribute(A, 3), aB = new THREE.InstancedBufferAttribute(B, 4); aA.setUsage(THREE.DynamicDrawUsage); aB.setUsage(THREE.DynamicDrawUsage); g.setAttribute('iP', aA); g.setAttribute('iS', aB);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({uniforms:Object.assign({uWind:{value:new THREE.Vector2(0.3, 0)}, uG:{value:1}}, FOG), transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.OneMinusSrcAlphaFactor,
      vertexShader:`attribute vec3 iP;attribute vec4 iS;uniform vec2 uWind;varying vec2 vU;varying float vK,vP,vD;void main(){vU=position.xy+0.5;vK=iS.z;vP=iS.w;vec3 r=normalize(vec3(viewMatrix[0][0],0.,viewMatrix[2][0]));vec3 w=iP+r*position.x*iS.x+vec3(0.,vU.y*iS.y,0.);w.xz+=uWind*vU.y*vU.y*iS.y;vec4 m=viewMatrix*vec4(w,1.);vD=-m.z;gl_Position=projectionMatrix*m;}`,
      fragmentShader:`precision highp float;uniform float uT,uTh,uFn,uFf,uG;varying vec2 vU;varying float vK,vP,vD;
#include <common>
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 u=vU;float t=uT*1.5+vP*9.;vec2 q=vec2(u.x*3.2+vP*13.,u.y*2.6-t*1.5);float n=ns(q)*0.55+ns(q*2.1+vec2(3.1,-t*0.9))*0.3+ns(q*4.3+vec2(1.7,-t*1.9))*0.15;
float x=(u.x-0.5)*2.+(n-0.5)*0.9*u.y;float w=mix(0.78,0.1,pow(u.y,0.75));float b=1.-smoothstep(w*0.35,w,abs(x));float v=b*(1.15-u.y*1.1)+(n-0.55)*(0.65+0.9*u.y);
float a=smoothstep(0.16,0.42,v)*smoothstep(0.,0.07,u.y);float k=clamp((v-0.2)*1.5,0.,1.)*mix(0.75,1.05,vK);
vec3 c=mix(vec3(0.75,0.07,0.005),vec3(1.35,0.24,0.012),smoothstep(0.05,0.55,k));c=mix(c,vec3(1.9,0.72,0.07),smoothstep(0.55,0.86,k));c=mix(c,vec3(2.4,1.5,0.5),smoothstep(0.9,1.05,k));
a*=smoothstep(0.,0.25,vK)*(1.-smoothstep(.7,1.,abs(u.x-.5)*2.))*(1.-smoothstep(.8,1.,u.y));c=mix(c,vec3(9.),uTh);c*=uG;gl_FragColor=vec4(c*a,a*mix(mix(0.96,0.55,uG),0.95,uTh));if(a<0.01)discard;
#include <tonemapping_fragment>
#include <encodings_fragment>
gl_FragColor.rgb*=1.-0.35*smoothstep(uFn,uFf,vD);}`}));   /* uG < 1: a fire seen from close by keeps its orange (the flames cover one another instead of adding up to white) */
    m.frustumCulled = false; m.renderOrder = 5; g.instanceCount = 0;
    return {mesh:m, n, set(i, x, y, z, w, h, k, ph) { A[i * 3] = x; A[i * 3 + 1] = y; A[i * 3 + 2] = z; B[i * 4] = w; B[i * 4 + 1] = h; B[i * 4 + 2] = k; B[i * 4 + 3] = ph; }, flush(c) { g.instanceCount = c; aA.needsUpdate = aB.needsUpdate = true; }}; }
  // ---- a hull lofted through cross sections along z: [z, centre y, half width, half height, squareness 2 (ellipse) … 5 (box), flatness of the belly 0…1]
  function loft(sec, seg = 28, caps = true) { const pos = [], uv = [], idx = [], n = sec.length; for (let i = 0; i < n; i++) { const [z, cy, w, h, e = 2.4, bl = 0] = sec[i]; for (let j = 0; j <= seg; j++) { const a = j / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (v) => Math.sign(v) * Math.pow(Math.abs(v), 2 / e); let y = f(s) * h; if (y < 0) y *= 1 - 0.35 * bl; pos.push(f(c) * w, cy + y, z); uv.push(j / seg, (sec[0][0] - z) / (sec[0][0] - sec[n - 1][0])); } }
    const q = seg + 1; for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * q + j, b = a + 1, c = a + q, d = c + 1; idx.push(a, c, b, b, c, d); }
    if (caps) for (const i of [0, n - 1]) { const k = pos.length / 3; pos.push(0, sec[i][1], sec[i][0]); uv.push(0.5, i ? 1 : 0); for (let j = 0; j < seg; j++) { const a = i * q + j; i ? idx.push(k, a + 1, a) : idx.push(k, a, a + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    { const N = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * q, b = a + seg, x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l); } } return g; }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const rod = (m, par, a, b, r, r2) => { const l = a.distanceTo(b), o = new THREE.Mesh(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, l, 10), m); o.position.copy(a).add(b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); o.castShadow = true; par.add(o); return o; };
  const tube = (m, par, pts, r, seg = 24) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 8), m); o.castShadow = true; par.add(o); return o; };
  // ---- a continuous sound made once in a buffer: f(t, noise) -> sample; returns {vol(v), rate(r), stop()}
  function drone(sec, f, post) { const none = {vol() {}, rate() {}, stop() {}}; try { if (!SFX.init() || !M.ctx) return none; const c = M.ctx, sr = 22050, n = Math.round(sec * sr), b = c.createBuffer(1, n, sr), d = b.getChannelData(0); let lp = 0, bp = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * 0.06; bp += (w - bp) * 0.35; d[i] = f(i / sr, lp, bp, w); }
      const x = Math.round(0.03 * sr); for (let i = 0; i < x; i++) d[i] = d[i] * (i / x) + d[n - x + i] * (1 - i / x);
      const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.loopEnd = sec - 0.03; const g = c.createGain(); g.gain.value = 0; s.connect(g); g.connect(SFX.out); s.start(); return {vol(v) { g.gain.setTargetAtTime(M.muted || M.fxOn === false ? 0 : v, c.currentTime, 0.12); }, rate(r) { s.playbackRate.setTargetAtTime(r, c.currentTime, 0.15); }, stop() { g.gain.setTargetAtTime(0, c.currentTime, 0.15); try { s.stop(c.currentTime + 0.8); } catch (e) {} }}; } catch (e) { return none; } }
  // a single sound made on the spot (thunder, a clunk): f(t, low noise, band noise, white)
  function shot(sec, f, vol = 0.5, pan = 0) { try { if (!SFX.on() || M.muted) return; const c = M.ctx, sr = 22050, n = Math.round(sec * sr), b = c.createBuffer(1, n, sr), d = b.getChannelData(0); let lp = 0, bp = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; lp += (w - lp) * 0.03; bp += (w - bp) * 0.3; d[i] = f(i / sr, lp, bp, w); } const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = vol; s.connect(g); g.connect(SFX.out); s.start(); } catch (e) {} }
  return {shot, FOG, tick, puffs, flames, loft, rod, tube, drone, V};
})();
