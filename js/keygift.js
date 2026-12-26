'use strict';
/* =====================================================================
   KEYGIFT — the key goes home (the last beat of the human tower, js/mini_castell.js).
   Ahmele takes the key out of her pocket, shows it, stands on tiptoe on the last shoulders and stretches up;
   Carme leans over the rail with both hands; the key passes from one hand to the other; Carme holds it to her heart.
   One clock (S.pt) drives both bodies, the key, the ribbon and six cameras.
   ===================================================================== */
const KEYGIFT = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, ss = (a, b, t) => sm((t - a) / (b - a)), PI = Math.PI, END = 11.2;
  // an old brass door key: trefoil bow, turned collars, tapering stem, bit with its wards. The origin is where the fingers hold the stem; the bow points up (+y)
  const keyG = () => KIT.geo('kg_key', b => { const A = 0xc9973a, L = 0xe9c063, D = 0x7d571c; b.mat('metal', 0.26, 0.92);
    for (const [x, y] of [[0, 0.123], [-0.026, 0.083], [0.026, 0.083]]) b.tor(0.0205, 0.0062, x, y, 0, A, 0, 0, 0, PI * 2, 36).tor(0.0205, 0.0022, x, y, 0.0056, L, 0, 0, 0, PI * 2, 36).tor(0.0205, 0.0022, x, y, -0.0056, L, 0, 0, 0, PI * 2, 36);
    b.sph(0.0125, 0, 0.0955, 0, L, 1, 1, 0.75).sph(0.006, 0, 0.0955, 0.0085, 0xb03028, 1, 1, 0.6).sph(0.006, 0, 0.0955, -0.0085, 0xb03028, 1, 1, 0.6).sph(0.0072, 0, 0.151, 0, L);
    b.turn([[0, 0.064], [0.0085, 0.063], [0.0135, 0.059], [0.0085, 0.054], [0.0105, 0.05], [0.0145, 0.046], [0.0105, 0.041], [0.0078, 0.037], [0.0074, 0.0], [0.0066, -0.075], [0.0095, -0.079], [0.0095, -0.085], [0.0066, -0.088], [0.0062, -0.122], [0.0078, -0.126], [0.0055, -0.133], [0, -0.135]], 28, A);
    for (const y of [0.026, 0.018, -0.082]) b.tor(0.0078, 0.0013, 0, y, 0, D, PI / 2, 0, 0, PI * 2, 28);
    /* the bit: three teeth of different length, cut by the wards */
    b.rbox(0.013, 0.036, 0.0066, 0.0012, 0.0115, -0.104, 0, A).rbox(0.017, 0.0085, 0.0064, 0.001, 0.026, -0.0905, 0, L).rbox(0.022, 0.0075, 0.0064, 0.001, 0.0285, -0.104, 0, A).rbox(0.0155, 0.0085, 0.0064, 0.001, 0.0255, -0.1175, 0, L).rbox(0.0045, 0.018, 0.0064, 0.001, 0.0375, -0.098, 0, A); return b.mat(); });
  // the ribbon of the neighbours, tied to the bow: two tails that lag behind the hand
  const ribG = s => KIT.geo('kg_rib' + s, b => { b.mat('cloth', 0.75).sheet((u, v) => [(u - 0.5) * 0.017 * (1 - 0.12 * Math.sin(v * 9)) + s * v * 0.02, -v * 0.14 + (v > 0.97 ? Math.abs(u - 0.5) * -0.014 : 0), Math.sin(v * 7 + s) * 0.006], 3, 18, s > 0 ? 0xd62839 : 0xf2b632, {two:true}); return b.mat(); });
  const knotG = () => KIT.geo('kg_knot', b => { b.mat('cloth', 0.75).sph(0.0085, 0, 0, 0, 0xd62839, 1.2, 0.8, 0.9); for (const s of [-1, 1]) b.tor(0.012, 0.0036, s * 0.013, 0.003, 0, 0xd62839, 0, 0, s * 0.4, PI * 2, 18); return b.mat(); });
  function key() { const g = new THREE.Group(), k = KIT.put(keyG(), g), tie = new THREE.Group(); tie.position.set(0, 0.066, 0.004); g.add(tie); KIT.put(knotG(), tie); const tails = [-1, 1].map(s => { const h = new THREE.Group(); KIT.put(ribG(s), h); tie.add(h); return h; }); const gl = glowSprite('rgba(255,240,200,.95)', 'rgba(255,190,80,0)', 0.17); gl.material.blending = THREE.AdditiveBlending; gl.material.depthWrite = false; gl.position.set(0.01, 0.12, 0.01); g.add(gl); g.scale.setScalar(1.25);
    g.userData = {tails, gl, v:V(), p:V(), q:new THREE.Quaternion()}; return g; }
  const _m = new THREE.Matrix4(), _u = V(), _f = V(), _s = V(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
  const pose = (up, face, out) => { _u.copy(up).normalize(); _s.crossVectors(_u, face).normalize(); _f.crossVectors(_s, _u); return out.setFromRotationMatrix(_m.makeBasis(_s, _u, _f)); };   /* y along the stem, z towards whoever looks */
  const bend = (B, n, x = 0, y = 0, z = 0) => { const q = B && B[n]; if (q) { q.rotation.x += x; q.rotation.y += y; q.rotation.z += z; } };
  const MEET = S => V(13.43, S.by + 0.83, S.o.z + 0.02);   // in the air, just outside the rail
  // ---------------------------------------------------------------- Ahmele, on the last shoulders. p: where her feet are
  function hero(S, c, dt, p) { const t = S.pt, G = c.glb, B = G && G.B, tip = ss(3.7, 4.9, t) * (1 - ss(6.3, 7.1, t)), lean = tip, wob = Math.sin(S.T * 2.6) * (1 - 0.6 * tip);
    c.root.position.set(p.x + 0.16 * ss(0.2, 1.2, t) + 0.18 * tip, p.y + 0.27 * tip   /* on tiptoe, and the last two push her up */, p.z); _e.setFromQuaternion(c.root.quaternion, 'YXZ'); c.root.rotation.set(0, _e.y + Math.atan2(Math.sin(PI / 2 - _e.y), Math.cos(PI / 2 - _e.y)) * Math.min(1, dt * 6), 0); animChar(c, dt, 0, 'idle'); if (!B) return;
    bend(B, 'spine', 0.2 * lean + 0.02 * wob, 0, 0.03 * wob); bend(B, 'chest', 0.1 * lean); for (const n of ['foot_n', 'foot_p']) bend(B, n, 0.42 * tip);
    const look = t < 2.0 ? 0.22 * ss(0.9, 1.4, t) : 0.22 * (1 - ss(2.0, 2.4, t)) - 0.42 * ss(3.0, 3.7, t); bend(B, 'head', look); c.root.updateMatrixWorld(true);
    /* the right hand: pocket, show, up to the balcony, then the open wave; the left keeps the balance, then comes to help */
    const W = (x, y, z) => c.root.localToWorld(_t.set(x, y, z)).clone(), sx = -1, rest = W(sx * 0.34, 0.86, 0.1), pk = W(sx * 0.17, 0.93, 0.15), show = W(sx * 0.06, 1.42, 0.36), M = MEET(S), hi = W(sx * 0.32, 1.95, 0.12), heart = W(0.03, 1.2, 0.17);
    let r = rest.lerp(pk, ss(0.5, 1.2, t)); r.lerp(W(sx * 0.3, 1.12, 0.26), ss(1.55, 2.0, t)); r.lerp(show, ss(1.85, 2.5, t)); r.lerp(M.clone().add(V(-0.08, -0.05, 0.01)), ss(3.6, 4.9, t)); r.lerp(heart, ss(6.2, 7.1, t)); r.lerp(hi, ss(8.6, 9.2, t)); if (t > 9.1) r.add(V(0, 0, Math.sin((t - 9.1) * 9) * 0.07));
    const fist = t < 1.4 ? 0.3 + 0.5 * ss(1.1, 1.4, t) : 0.8 - 0.65 * ss(5.75, 6.1, t), a = ARSON.gripAt(c, 0, r, fist, 0.7, -0.75, -0.25);
    let l = W(-sx * 0.44, 1.02 + 0.05 * wob, 0.12); l.lerp(W(-sx * 0.16, 1.24, 0.3), 0.55 * ss(2.0, 2.6, t) * (1 - ss(3.4, 3.9, t))); l.lerp(W(-sx * 0.5, 1.18 + 0.06 * wob, 0.05), ss(3.6, 4.4, t) * (1 - ss(5.0, 5.4, t))); l.lerp(M.clone().add(V(-0.07, -0.13, 0.09)), ss(5.0, 5.5, t) * (1 - ss(6.2, 6.9, t))); ARSON.gripAt(c, 1, l, 0.25, 0.8, -0.7, -0.2); S.kh = a; }
  const _t = V();
  // ---------------------------------------------------------------- Carme, at the rail
  function carme(S, dt) { const c = S.carme, t = S.pt, G = c.glb, B = G && G.B; animChar(c, dt, 0, 'idle'); if (!B) return; const lean = ss(3.1, 4.7, t) * (1 - ss(6.0, 7.0, t)), hug = ss(6.1, 7.2, t), joy = ss(2.2, 2.8, t) * (1 - ss(3.1, 3.7, t));
    c.root.position.x = 14.18 - 0.1 * ss(2.6, 3.6, t); bend(B, 'spine', 0.56 * lean + 0.05 * hug); bend(B, 'chest', 0.2 * lean); bend(B, 'head', 0.1 * lean + 0.22 * ss(6.9, 7.4, t) * (1 - ss(7.9, 8.4, t)) + 0.16 * ss(8.2, 8.7, t), 0, 0.05 * hug); c.root.updateMatrixWorld(true);
    const W = (x, y, z) => c.root.localToWorld(_t.set(x, y, z)).clone(), M = MEET(S), bow = Math.sin(t * 7) * 0.012 * joy;
    for (const i of [0, 1]) { const s = i ? 1 : -1, face = W(s * 0.09, 1.24 + bow, 0.2), rail = W(s * 0.3, 1.02, 0.2), chest = W(s * 0.05, 1.09 - i * 0.05, 0.21), take = M.clone().add(V(0.05, i ? -0.035 : 0.045, (i ? 0.075 : -0.075) * (1 - 0.62 * ss(5.3, 5.8, t)))); let q = rail.lerp(face, joy); q.lerp(take, ss(3.3, 4.9, t)); q.lerp(chest, hug); const a = ARSON.gripAt(c, i, q, 0.12 + 0.6 * ss(5.35, 5.8, t), 0.75, -0.7, -0.2); if (!i) S.kc = a; if (!i) S.kd = a.p.distanceTo(M); } }
  // ---------------------------------------------------------------- the key: in her fist, across, in the old hands
  function tick(S, dt) { const g = S.key, t = S.pt, D = g.userData; g.visible = t > 1.35; if (!S.kc || (!S.kh && !S.keyHeld)) return; if (S.keyHeld) S.kh = S.kc; const view = V().subVectors(camera.position, g.position).normalize(), toC = V(-0.2, 0, 1).lerp(view, 0.35), up1 = V(0.12, 1, 0.05).addScaledVector(S.kh.d, 0.5), q1 = pose(up1, toC, new THREE.Quaternion()), p1 = S.kh.p.clone().addScaledVector(V(0, 1, 0), 0.02);
    const p2 = S.kc.p.clone().add(V(-0.02, 0.0, 0.03)), q2 = pose(V(-0.1, 1, 0.3), V(-1, 0.1, 0.45), new THREE.Quaternion()), k = S.keyHeld ? 1 : ss(5.45, 6.0, t); g.position.lerpVectors(p1, p2, k); g.position.y += Math.sin(k * PI) * 0.012; g.quaternion.copy(q1).slerp(q2, k);
    D.v.lerp(V().subVectors(g.position, D.p).divideScalar(Math.max(dt, 0.001)), Math.min(1, dt * 5)); D.p.copy(g.position); _q.copy(g.quaternion).invert(); const dn = V(0, -1, 0).addScaledVector(D.v, -0.35).add(V(Math.sin(S.T * 2.1) * 0.12, 0, Math.sin(S.T * 1.7 + 1) * 0.1)).applyQuaternion(_q).normalize(); D.tails.forEach((h, i) => { const d = dn.clone().add(V((i ? 1 : -1) * 0.2, 0, i * 0.12)).normalize(); h.quaternion.slerp(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), d), Math.min(1, dt * 9)); });
    const tw = Math.max(ss(2.3, 2.7, t) * (1 - ss(2.9, 3.4, t)), 0.8 * ss(5.9, 6.15, t) * (1 - ss(6.3, 6.8, t))); D.gl.material.opacity = tw; D.gl.scale.setScalar(0.1 + 0.16 * tw); D.gl.material.rotation = t * 1.4; }
  // ---------------------------------------------------------------- six pictures: the stretch of street, her face and the key, the two of them, the hands, the smile, the whole tower
  const CUT = [0, 1.75, 3.45, 5.0, 6.35, 8.45];
  function cam(S) { const t = S.pt, p = S.top, M = MEET(S), z = S.o.z; let n = 0; while (n < 5 && t >= CUT[n + 1]) n++; const u = cl((t - CUT[n]) / ((CUT[n + 1] || END) - CUT[n]), 0, 1), e = sm(u); let a, l, f;
    if (n === 0) { a = V(p.x - 1.5 + 0.35 * e, p.y + 2.1, p.z + 3.4 - 0.5 * e); l = V(p.x + 0.55, p.y + 1.62, z); f = 46; }
    else if (n === 1) { a = V(p.x + 1.06 - 0.1 * e, p.y + 1.62 + 0.05 * e, p.z + 0.78 - 0.05 * e); l = V(p.x + 0.24, p.y + 1.5, p.z - 0.03); f = 40; }
    else if (n === 2) { a = V(M.x - 0.75 + 0.35 * e, M.y + 0.25, z + 2.55 - 0.45 * e); l = V(M.x - 0.02, M.y - 0.02 + 0.06 * e, z); f = 42; }
    else if (n === 3) { a = V(M.x - 0.12, M.y + 0.2 + 0.03 * e, z + 0.98 - 0.12 * e); l = V(M.x - 0.01, M.y - 0.01, z); f = 34; }
    else if (n === 4) { a = V(M.x - 0.78 + 0.12 * e, S.by + 1.28, z + 0.66 - 0.05 * e); l = V(14.06, S.by + 1.25, z + 0.02); f = 38; }
    else { a = V(p.x - 1.9 - 2.3 * e, p.y + 2.0 + 0.9 * e, z + 3.7 + 2.2 * e); l = V(p.x + 0.75, p.y + 1.55 - 0.95 * e, z); f = 48 + 6 * e; }
    camera.up.set(0, 1, 0); camera.position.copy(a); camera.lookAt(l); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } S.cp = (S.cp || V()).copy(a); S.cl2 = (S.cl2 || V()).copy(l); }
  return {key, hero, carme, tick, cam, END};
})();
