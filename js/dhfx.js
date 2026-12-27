/* =====================================================================
   The Downhill's effects on the riders: what the back tyre throws up, the slipstream of a burst of speed, the shield.
   DHFX.world()            — once per race: the pool of dust
   DHFX.rider(r)           — once per rider, on r.rig
   DHFX.pose(r, dt, o)     — every frame. o = {T: clock, dirt: riding on earth, on: racing}
   DHFX.puff(x, y, z, k, dirt) — a landing, a fall · DHFX.step(dt)
   ===================================================================== */
const DHFX = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), cl = (v, a, b) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), B = EFX.base, PM = EFX.PM, LOW = typeof isTouch !== 'undefined' && isTouch;
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const EARTH = lin(0xe6c79c), STONE = lin(0xf2eee4), GRIT = lin(0x6e4a2b), BOOST = lin(0xa060ff), KICK = lin(0xff9a2e), MINT = lin(0x4dffb8), TINT = lin(0xffffff);
  // ---------------------------------------------------------------- dust: soft grains of cloud, eaten away by a noise as they age, lit by the sun of the scene; and grit, tiny stones that fly and fall
  const N = LOW ? 150 : 280; let D = null;
  const VS = `attribute vec3 iP;attribute vec4 iA,iC;uniform float uT;varying vec4 vC;varying vec2 vU;varying float vA,vS,vG;
void main(){vU=position.xy;vC=iC;vA=iA.x;vS=iA.y;vG=step(iA.z,.05);float a=(iA.y-.5)*9.+iA.x*(fract(iA.y*7.3)-.5)*1.6;vec4 m=viewMatrix*vec4(iP,1.);float s=mix(iA.z,iA.w,1.-pow(1.-iA.x,2.2));vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*s;m.xy+=q;vC.a*=smoothstep(1.2,3.6,-m.z);gl_Position=projectionMatrix*m;if(vG<.5){vec4 b=projectionMatrix*vec4(m.xyz*(1.-.95*s/max(1.5,length(m.xyz))),1.);gl_Position.z=b.z/b.w*gl_Position.w;}}`;
  const FS = `precision highp float;uniform vec3 uLit,uAmb;varying vec4 vC;varying vec2 vU;varying float vA,vS,vG;
#include <common>
${EFX.NOISE}
void main(){float d=length(vU)*2.;if(d>1.)discard;float a;if(vG>.5)a=smoothstep(1.,.5,d);else{vec2 p=vU*3.4+vS*37.;float n=ns(p+vA*.8)*.62+ns(p*2.3-vA*1.1)*.38;a=smoothstep(1.,.1,d)*smoothstep(-.15+vA*.5,.5+vA*.4,n+(1.-d)*.4);}
a*=vC.a*smoothstep(0.,.07,vA)*pow(1.-vA,1.05);if(a<.003)discard;vec3 c=vC.rgb*(uAmb*.9+uLit*(vG>.5?.35:.62));gl_FragColor=vec4(c,1.);${EFX.OUT}gl_FragColor=vec4(gl_FragColor.rgb*a,a);}`;
  function world() { const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(N * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; }, P = at('iP', 3), A = at('iA', 4), C = at('iC', 4);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({uniforms:Object.assign({}, B), vertexShader:VS, fragmentShader:FS}, PM))); m.frustumCulled = false; m.renderOrder = 4; m.userData.noSSAO = true; scene.add(m);
    D = {m, P, A, C, i:0, q:Array.from({length:N}, () => ({l:0, L:1, v:V(0, 0, 0), g:0, k:0, y:0}))}; g.instanceCount = N; }
  function grain(x, y, z, vx, vy, vz, L, s0, s1, col, a, grit) { if (!D) return; const i = D.i = (D.i + 1) % N, q = D.q[i]; q.l = q.L = L; q.v.set(vx, vy, vz); q.g = grit ? 9.5 : -0.12; q.k = grit ? 0.6 : 3.4; D.P.setXYZ(i, x, y, z); D.A.setXYZW(i, 0, Math.random(), grit ? 0.045 * rnd(0.6, 1) : s0, grit ? 0.045 : s1); D.C.setXYZW(i, col.r, col.g, col.b, a); }
  function step(dt) { if (!D) return; const P = D.P.array, A = D.A.array; for (let i = 0; i < N; i++) { const q = D.q[i]; if (q.l <= 0) { if (A[i * 4] < 1) { A[i * 4] = 1; D.C.array[i * 4 + 3] = 0; } continue; } q.l -= dt; const f = Math.exp(-dt * q.k); q.v.x *= f; q.v.z *= f; if (q.g < 0) q.v.y *= f; q.v.y -= q.g * dt; P[i * 3] += q.v.x * dt; P[i * 3 + 1] += q.v.y * dt; P[i * 3 + 2] += q.v.z * dt; A[i * 4] = cl(1 - q.l / q.L, 0, 1); }
    D.P.needsUpdate = D.A.needsUpdate = D.C.needsUpdate = true; }
  function puff(x, y, z, k = 1, dirt = true) { const col = dirt ? EARTH : STONE, n = Math.round((dirt ? 13 : 8) * k); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.5, s = rnd(1.2, 2.8) * k; grain(x + Math.cos(a) * 0.12, y + 0.08, z + Math.sin(a) * 0.12, Math.cos(a) * s, rnd(0.2, 0.8), Math.sin(a) * s, rnd(0.6, 1.05), 0.2, rnd(0.6, 1.05) * k, col, dirt ? 0.42 : 0.26); if (dirt && i % 2) grain(x, y + 0.05, z, Math.cos(a) * s * 1.3, rnd(1.5, 3), Math.sin(a) * s * 1.3, 0.6, 0, 0, GRIT, 0.9, true); } }
  // ---------------------------------------------------------------- a ribbon of light along the path really ridden: soft at its edges, fading along its length
  const RV = 'attribute vec2 aU;varying vec2 vU;void main(){vU=aU;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
  const RF = `precision highp float;uniform vec3 uC;uniform float uT,uI;varying vec2 vU;
#include <common>
${EFX.NOISE}
void main(){float e=max(0.,1.-abs(vU.y*2.-1.)),u=clamp(vU.x,0.,1.),n=.72+.5*ns(vec2(u*7.+uT*9.,vU.y*2.));float a=(pow(e,1.6)*.5+pow(e,5.)*.75)*pow(1.-u,1.35)*smoothstep(0.,.04,u)*n*uI;a=min(a,.94);vec3 c=mix(uC*1.25,vec3(1.7),pow(e,5.)*pow(1.-u,1.6)*.8);gl_FragColor=vec4(c,1.);${EFX.OUT}gl_FragColor=vec4(gl_FragColor.rgb*a,a*.8);}`;
  const M = 22;
  function ribbon(w0, w1) { const g = new THREE.BufferGeometry(), u = new Float32Array(M * 4), ix = []; for (let i = 0; i < M; i++) { u[i * 4] = u[i * 4 + 2] = i / (M - 1); u[i * 4 + 3] = 1; if (i < M - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 6), 3)); g.setAttribute('aU', new THREE.BufferAttribute(u, 2)); g.setIndex(ix);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial(Object.assign({uniforms:{uC:{value:BOOST.clone()}, uT:B.uT, uI:{value:0}}, vertexShader:RV, fragmentShader:RF, side:THREE.DoubleSide}, PM))); m.frustumCulled = false; m.visible = false; m.renderOrder = 5; m.userData.noSSAO = true; scene.add(m); return {m, w0, w1, h:[]}; }
  const _a = V(0, 0, 0), _b = V(0, 0, 0), _c = V(0, 0, 0), _d = V(0, 0, 0);
  function lay(R, p, T, I, col, keep) { const H = R.h; if (H[0] && H[0].p.distanceToSquared(p) > 25) H.length = 0; H.unshift({p:p.clone(), t:T}); while (H.length > 60 || (H.length > 2 && T - H[H.length - 1].t > keep)) H.pop();
    const n = H.length, m = R.m; m.visible = I > 0.02 && n > 2; if (!m.visible) return; m.material.uniforms.uI.value = I; m.material.uniforms.uC.value.copy(col); const A = m.geometry.attributes.position.array;
    for (let i = 0; i < M; i++) { const f = i / (M - 1), x = f * (n - 1), j = Math.min(n - 2, Math.floor(x)); _a.copy(H[j].p).lerp(H[j + 1].p, x - j); _b.subVectors(H[Math.max(0, j - 1)].p, H[Math.min(n - 1, j + 2)].p); _c.subVectors(camera.position, _a).cross(_b); if (_c.lengthSq() < 1e-8) _c.set(1, 0, 0); _c.normalize().multiplyScalar(R.w0 + (R.w1 - R.w0) * f);
      A[i * 6] = _a.x - _c.x; A[i * 6 + 1] = _a.y - _c.y; A[i * 6 + 2] = _a.z - _c.z; A[i * 6 + 3] = _a.x + _c.x; A[i * 6 + 4] = _a.y + _c.y; A[i * 6 + 5] = _a.z + _c.z; } m.geometry.attributes.position.needsUpdate = true; }
  // the glint that runs round the rim of the back wheel
  const rimM = () => new THREE.ShaderMaterial(Object.assign({uniforms:{uC:{value:BOOST.clone()}, uT:B.uT, uI:{value:0}}, vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:`precision highp float;uniform vec3 uC;uniform float uT,uI;varying vec3 vP;
#include <common>
void main(){float a=fract(atan(vP.y,vP.z)/6.2832+uT*2.6),k=pow(a,2.2)*.8+.14;gl_FragColor=vec4(mix(uC,vec3(1.),pow(a,6.)*.6)*1.2,1.);${EFX.OUT}k*=uI;gl_FragColor=vec4(gl_FragColor.rgb*k,k*.6);}`, side:THREE.DoubleSide}, PM));
  // ---------------------------------------------------------------- the shield: a breath of glass seen only at its very edge, a thread of light that travels round the rider, a faint ring on the ground
  const glassM = () => new THREE.ShaderMaterial(Object.assign({uniforms:{uC:{value:MINT}, uT:B.uT, uI:{value:0}, uH:{value:0}, uR:{value:0}}, vertexShader:'varying vec3 vN,vV,vP;void main(){vP=position;vec4 m=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;vV=-m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader:`precision highp float;uniform vec3 uC;uniform float uT,uI,uH,uR;varying vec3 vN,vV,vP;
#include <common>
void main(){float f=1.-abs(dot(normalize(vN),normalize(vV))),up=smoothstep(-.75,.25,vP.y);float rise=exp(-pow((vP.y-(uR*2.6-1.3))*5.,2.))*step(uR,.999);
float k=(pow(f,3.6)*(.42+.9*uH)+pow(f,14.)*.35+pow(f,1.6)*rise*.45)*up*uI;gl_FragColor=vec4(mix(uC,vec3(1.),.2),1.);${EFX.OUT}gl_FragColor=vec4(gl_FragColor.rgb*k,k*.5);}`}, PM));
  const loopM = () => new THREE.ShaderMaterial(Object.assign({uniforms:{uC:{value:MINT}, uT:B.uT, uI:{value:0}, uS:{value:0.34}}, vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:`precision highp float;uniform vec3 uC;uniform float uT,uI,uS;varying vec2 vU;
#include <common>
void main(){float a=fract(vU.x-uT*uS),e=max(0.,1.-abs(vU.y*2.-1.)),k=pow(a,3.5)*1.1+.1;gl_FragColor=vec4(mix(uC,vec3(1.),pow(a,9.)*.8)*1.15,1.);${EFX.OUT}k*=pow(e,1.4)*uI;gl_FragColor=vec4(gl_FragColor.rgb*k,k*.55);}`, side:THREE.DoubleSide}, PM));
  const haloM = () => new THREE.ShaderMaterial(Object.assign({uniforms:{uC:{value:MINT}, uI:{value:0}}, vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader:`precision highp float;uniform vec3 uC;uniform float uI;varying vec2 vU;
#include <common>
void main(){float d=length(vU),k=exp(-pow((d-.86)*22.,2.))*.5+smoothstep(.2,.86,d)*smoothstep(.98,.84,d)*.13;gl_FragColor=vec4(uC,1.);${EFX.OUT}k*=uI;gl_FragColor=vec4(gl_FragColor.rgb*k,k*.5);}`, side:THREE.DoubleSide}, PM));
  // a flat band bent into a ring (uv.x runs round it)
  const band = (r, h) => { const g = new THREE.CylinderGeometry(r, r, h, 72, 1, true); return g; };
  let G = null; const geo = () => G || (G = {ball:new THREE.SphereGeometry(1, 40, 28), band:band(1, 0.07), halo:new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)});
  function rider(r) { const q = geo(), sh = new THREE.Group(), add = (g, m) => { const o = new THREE.Mesh(g, m); o.renderOrder = 6; o.userData.noSSAO = true; o.castShadow = o.receiveShadow = false; o.frustumCulled = false; sh.add(o); return o; };
    const glass = add(q.ball, glassM()), loop = add(q.band, loopM()), halo = add(q.halo, haloM()); glass.position.y = 0.98; glass.scale.set(0.66, 1.12, 1.04); loop.position.y = 0.92; loop.scale.set(0.74, 1, 1.12); halo.position.y = 0.05; halo.scale.set(0.8, 1, 1.22); sh.visible = false; r.rig.add(sh);
    r.rig.updateMatrixWorld(true); const wz = w => r.rig.worldToLocal(w.getWorldPosition(V(0, 0, 0))).z, wh = (r.veh.wheels || []).slice().sort((a, b) => wz(a) - wz(b))[0];   /* the back wheel */ let rim = null; if (wh) { const R0 = wh.userData.r || 0.34, g = new THREE.TorusGeometry(R0 * 0.88, 0.013, 6, 56); g.rotateY(Math.PI / 2); rim = new THREE.Mesh(g, rimM()); rim.renderOrder = 5; rim.userData.noSSAO = true; rim.visible = false; wh.add(rim); }
    r.fxd = {I:0, E:0, S:0, H:0, up:1, sh, glass, loop, halo, rim, wh, tyre:ribbon(0.13, 0.40), air:LOW ? [] : [ribbon(0.02, 0.05), ribbon(0.02, 0.05)], n:0, col:BOOST.clone(), p:V(0, 0, 0), v:V(0, 0, 0), was:0}; }
  function hit(r) { if (r.fxd) r.fxd.H = 1; }
  function pose(r, dt, o) { const F = r.fxd; if (!F) return; const rig = r.rig, me = r.kind === 'hero', seen = rig.visible !== false; dt = Math.max(dt, 1e-3);
    // how hard it goes: the açaí's burst, a kick, or simply a strong rider flying down
    const b = o.on && !r.fin && seen ? r.boostT > 0 ? 1 : r.kickT > 0 ? 0.78 : 0 : 0, fast = o.on && seen ? cl((r.v - 11) / 9, 0, 1) * (r.pedal > 0.7 ? 1 : 0.55) : 0; F.I += (b - F.I) * (1 - Math.exp(-dt * (b > F.I ? 9 : 3.2))); F.E += (fast - F.E) * (1 - Math.exp(-dt * 4)); if (b) F.col.lerp(r.boostT > 0 ? BOOST : KICK, 1 - Math.exp(-dt * 8));
    rig.updateMatrixWorld(true); if (F.wh) { F.wh.getWorldPosition(_d); _b.setFromMatrixColumn(rig.matrixWorld, 1); _d.addScaledVector(_b, -(F.wh.userData.r || 0.34) * F.wh.getWorldScale(_c).y + 0.03); _b.setFromMatrixColumn(rig.matrixWorld, 2); _d.addScaledVector(_b, -0.08); } else _d.set(0, 0.05, -0.55).applyMatrix4(rig.matrixWorld); const jump = F.p.distanceToSquared(_d) > 25; if (jump) F.v.set(0, 0, 0); else F.v.lerp(_a.subVectors(_d, F.p).divideScalar(dt), 0.35); F.p.copy(_d);
    const I = Math.max(F.I, 0); lay(F.tyre, _a.copy(_d).setY(_d.y + 0.05).clone(), o.T, I * 1.35 + (me ? F.E * 0.3 : 0), F.I > 0.05 ? F.col : STONE, 0.10 + 0.13 * I);
    if (F.air.length) for (let k = 0; k < 2; k++) lay(F.air[k], _b.set(k ? 0.3 : -0.3, 1.04, 0.3).applyMatrix4(rig.matrixWorld).clone(), o.T, I * 1.2 + (me ? cl((r.v - 15) / 8, 0, 1) * 0.35 : 0), F.I > 0.05 ? F.col : STONE, 0.11 + 0.08 * I);
    if (F.rim) { F.rim.visible = I > 0.02; if (F.rim.visible) { F.rim.material.uniforms.uI.value = I * 0.9; F.rim.material.uniforms.uC.value.copy(F.col); } }
    // the back tyre: earth flies on the trail; on stone and asphalt only a veil of dust
    const ground = r.air <= 0 && seen && r.v > 5 && o.on && !jump, near = me || _d.distanceToSquared(camera.position) < 1600; if (ground && near) { const rate = (o.dirt ? 70 + 70 * F.E + 60 * I : 22 * F.E + 110 * I) * (LOW ? 0.6 : 1) * (me ? 1 : 0.55); F.n += rate * dt; const col = TINT.copy(o.dirt ? EARTH : STONE).lerp(F.col, I * (o.dirt ? 0.12 : 0.3)), al = o.dirt ? 0.42 + 0.16 * F.E + 0.1 * I : 0.22 + 0.42 * I, sp = F.v.length(), sx = -F.v.z / (sp || 1), sz = F.v.x / (sp || 1);
      while (F.n > 1) { F.n--; const u = Math.random(), side = rnd(-1, 1), keep = rnd(0.5, 0.86); grain(_d.x - F.v.x * dt * u + sx * side * 0.05, _d.y + 0.04 - F.v.y * dt * u, _d.z - F.v.z * dt * u + sz * side * 0.05, F.v.x * keep + sx * side * 0.7, F.v.y * keep + rnd(0.15, 0.7), F.v.z * keep + sz * side * 0.7, rnd(0.45, 0.85), rnd(0.2, 0.32), rnd(0.65, 1.2) * (o.dirt ? 1 : 0.8), col, al * rnd(0.7, 1.1));
        if (o.dirt && Math.random() < 0.1 + 0.14 * I) grain(_d.x, _d.y + 0.03, _d.z, F.v.x * 0.72 + rnd(-0.8, 0.8), F.v.y * 0.72 + rnd(1.0, 2.6), F.v.z * 0.72 + rnd(-0.8, 0.8), rnd(0.3, 0.5), 0, 0, GRIT, 0.85, true); } } else F.n = 0;
    if (b && !F.was && ground) for (let i = 0; i < (LOW ? 5 : 9); i++) { const a = rnd(-1, 1); grain(_d.x, _d.y + 0.06, _d.z, F.v.x * 0.35 - F.v.z * 0.12 * a, F.v.y * 0.35 + rnd(0.2, 0.9), F.v.z * 0.35 + F.v.x * 0.12 * a, rnd(0.45, 0.8), 0.14, rnd(0.6, 1), o.dirt ? EARTH : STONE, o.dirt ? 0.36 : 0.2); } F.was = b;
    // the shield
    const on = r.shieldT > 0 && seen; if (on && F.S < 0.02 && F.up >= 1) F.up = 0; if (F.up < 1) F.up = Math.min(1, F.up + dt * 1.5); F.S += ((on ? 1 : 0) - F.S) * (1 - Math.exp(-dt * (on ? 7 : 4))); if (F.H > 0) F.H = Math.max(0, F.H - dt * 2.6);
    const vis = F.S > 0.015 || F.H > 0; F.sh.visible = vis; if (vis) { const br = on && r.shieldT < 2.5 ? 0.55 + 0.45 * Math.cos((2.5 - r.shieldT) * 7) : 1, k = Math.max(F.S * br, F.H), w = 1 + (F.H > 0 ? (1 - F.H) * 0.3 : 0), U = m => m.material.uniforms; U(F.glass).uI.value = k; U(F.glass).uH.value = F.H; U(F.glass).uR.value = F.up; U(F.loop).uI.value = F.S * br * 0.85; U(F.halo).uI.value = Math.max(F.S * br, F.H) * 0.8; F.glass.scale.set(0.66 * w, 1.12 * w, 1.04 * w);
      F.loop.rotation.set(0.16 + Math.sin(o.T * 0.9) * 0.05, 0, 0.13 * Math.cos(o.T * 0.7)); F.loop.position.y = 0.92 + Math.sin(o.T * 1.3) * 0.05; } }
  return {_D:() => D, world, rider, pose, puff, step, hit};
})();
window.DHFX = DHFX;
