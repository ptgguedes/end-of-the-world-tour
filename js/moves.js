// MOVES: body language. A move is a short piece of acting written as a function of time (js/movelib.js); this file turns it into joints on any body.
// The feet are planted and the legs solved from them (so weight shifts, dips and steps come out of the pelvis), the spine bends in layers, the shoulder girdle follows the arms,
// the hands are aimed (where the palm looks, where the fingers point) and the fingers curl. Every model is measured once: torso and head outlines keep arms and hands on the
// outside of its clothes, leg and arm lengths scale the move. Changing from one move to another, or to a walk, blends all the joints.
const MOVES = (() => {
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, V = (x = 0, y = 0, z = 0) => new V3(x, y, z), TAU = Math.PI * 2;
  const cl = (x, a, b) => x < a ? a : x > b ? b : x, sm = (x) => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  const M_ = {defs:{}, on:true};
  // ------------------------------------------------------------ fingers: two joints for the four fingers together and one for the thumb, added to each hand of a model
  const handIdx = (sk, t) => { const L = sk.skeleton.bones, S = new Set(); L.forEach((b, i) => { if (b.name === 'hand_' + t || b.name === 'fingA_' + t || b.name === 'fingB_' + t || b.name === 'thumb_' + t) S.add(i); }); return S; };
  M_.handIdx = handIdx;
  // the shape of a hand at rest: d = along the fingers, n = out of the palm, w = towards the thumb, len = wrist to fingertips
  function handShape(sk, t) {
    const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, bones = sk.skeleton.bones, S = handIdx(sk, t), hi = bones.findIndex(b => b.name === 'hand_' + t), fi = bones.findIndex(b => b.name === 'forearm_' + t);
    if (hi < 0 || fi < 0) return null; const at = i => V().setFromMatrixPosition(sk.skeleton.boneInverses[i].clone().invert()), H = at(hi), fd = H.clone().sub(at(fi)).normalize(), L = [], ids = [], side = Math.sign(H.x) || 1;
    for (let k = 0; k < P.count; k++) { let w = 0; for (let j = 0; j < 4; j++) if (S.has(SI[k * 4 + j])) w += SW[k * 4 + j]; if (w < 0.5) continue; const q = V().fromBufferAttribute(P, k).applyMatrix4(sk.bindMatrix).sub(H); if (q.dot(fd) < -0.02) continue; L.push(q); ids.push(k); }
    if (L.length < 24) return null;
    const far = L.map(q => q.dot(fd)).sort((a, b) => a - b), len0 = far[Math.floor(far.length * 0.985)], d = V(); L.forEach(q => { if (q.dot(fd) > len0 * 0.55) d.add(q); }); d.normalize(); if (d.dot(fd) < 0.8) d.copy(fd);
    const tt = L.map(q => q.dot(d)), len = tt.slice().sort((a, b) => a - b)[Math.floor(tt.length * 0.985)]; if (!(len > 0.05)) return null;
    // thinnest direction across the fingers = the palm's normal
    const u = V(0, 1, 0).addScaledVector(d, -d.y).normalize(), v = V().crossVectors(d, u); let cxx = 0, cxy = 0, cyy = 0, mx = 0, my = 0, n = 0; L.forEach((q, i) => { if (tt[i] < len * 0.3) return; const x = q.dot(u), y = q.dot(v); mx += x; my += y; n++; }); mx /= n; my /= n;
    L.forEach((q, i) => { if (tt[i] < len * 0.3) return; const x = q.dot(u) - mx, y = q.dot(v) - my; cxx += x * x; cxy += x * y; cyy += y * y; });
    const th = 0.5 * Math.atan2(2 * cxy, cxx - cyy), w = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th)).normalize(), nn = V().crossVectors(d, w).normalize(), c0 = u.clone().multiplyScalar(mx).addScaledVector(v, my);
    // the thumb is the side that sticks out nearer the wrist
    const fw = []; L.forEach((q, i) => { if (tt[i] > len * 0.72) fw.push(q.dot(w)); }); fw.sort((a, b) => a - b); const lo = fw[Math.floor(fw.length * 0.04)] || -0.03, hi2 = fw[Math.floor(fw.length * 0.96)] || 0.03; let ep = 0, em = 0;
    L.forEach((q, i) => { if (tt[i] > len * 0.2 && tt[i] < len * 0.7) { const x = q.dot(w); ep = Math.max(ep, x - hi2); em = Math.max(em, lo - x); } });
    // with the arms held out at rest a thumb points forward or up, never back or down
    const sure = Math.abs(ep - em) > 0.006, neg = w.dot(v.set(0, 0.7, 1)) < 0; if (neg) w.negate(); const edge = neg ? -lo : hi2;
    // right hand (-x): palm = thumb x fingers; left hand mirrored
    const pal = V().crossVectors(w, d).multiplyScalar(side < 0 ? 1 : -1).normalize();
    return {H, d, n:pal, w, len, edge:Math.max(0.012, edge), sure, side, zc:c0.dot(pal), ids, L, tt, hi};
  }
  M_.addFingers = (sk) => {   // once per model file, after the other weights are settled
    const g = sk.geometry, skel = sk.skeleton, bones = skel.bones; if (g.userData.fingers || !g.attributes.skinIndex || bones.length > 52) return; g.userData.fingers = {};
    const A = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array; let any = false;
    for (const t of ['n', 'p']) { const s = handShape(sk, t); if (!s) continue; const hb = bones[s.hi], add = (name, par, pos) => { const b = new THREE.Bone(); b.name = name + '_' + t; b.position.copy(pos); par.add(b); b.updateMatrixWorld(true); bones.push(b); return bones.length - 1; };
      const k1 = s.len * 0.5, k2 = s.len * 0.755, a = s.d.clone().multiplyScalar(k1).addScaledVector(s.n, s.zc), b = s.d.clone().multiplyScalar(k2 - k1), th = s.d.clone().multiplyScalar(s.len * 0.2).addScaledVector(s.w, s.edge * 0.5).addScaledVector(s.n, s.zc);
      const iA = add('fingA', hb, a), iB = add('fingB', bones[iA], b), iT = add('thumb', hb, th), inv = (p) => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z);
      const P0 = s.H.clone().add(a), P1 = P0.clone().add(b), PT = s.H.clone().add(th); skel.boneInverses.push(inv(P0), inv(P1), inv(PT));
      s.ids.forEach((k, m) => { const q = s.L[m], tt = s.tt[m], lat = q.dot(s.w); let hw = 0; for (let j = 0; j < 4; j++) if (A[k * 4 + j] === s.hi) hw += W[k * 4 + j]; if (hw < 0.02) return;
        const thumb = sm((lat - s.edge + 0.003) / 0.014) * (1 - sm((tt - s.len * 0.72) / (s.len * 0.08))) * sm((tt - s.len * 0.14) / (s.len * 0.12)), f1 = sm((tt - s.len * 0.43) / (s.len * 0.14)) * (1 - thumb), f2 = f1 * sm((tt - s.len * 0.7) / (s.len * 0.12));
        const parts = [[s.hi, hw * Math.max(0, 1 - thumb - f1)], [iA, hw * (f1 - f2)], [iB, hw * f2], [iT, hw * thumb]].filter(p => p[1] > 0.004), rest = []; for (let j = 0; j < 4; j++) if (A[k * 4 + j] !== s.hi && W[k * 4 + j] > 0) rest.push([A[k * 4 + j], W[k * 4 + j]]);
        const all = parts.concat(rest).sort((x, y) => y[1] - x[1]).slice(0, 4); let sum = 0; all.forEach(p => sum += p[1]); for (let j = 0; j < 4; j++) { A[k * 4 + j] = all[j] ? all[j][0] : 0; W[k * 4 + j] = all[j] ? all[j][1] / sum : 0; } });
      g.userData.fingers[t] = {d:s.d.toArray(), n:s.n.toArray(), w:s.w.toArray(), len:s.len, sure:s.sure, side:s.side}; any = true; }
    if (!any) return; skel.boneMatrices = new Float32Array(bones.length * 16); if (skel.boneTexture) { skel.boneTexture.dispose(); skel.boneTexture = null; }
    g.attributes.skinIndex.needsUpdate = true; g.attributes.skinWeight.needsUpdate = true;
  };
  // ------------------------------------------------------------ the outline of a body at rest (once per model file)
  function measure(T, sk) {
    if (T.body) return T.body; const g = sk.geometry, P = g.attributes.position, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, bones = sk.skeleton.bones, nm = bones.map(b => b.name), at = n => { const i = nm.indexOf(n); return i < 0 ? null : V().setFromMatrixPosition(sk.skeleton.boneInverses[i].clone().invert()); };
    const kind = nm.map(n => /^(upperarm|forearm|hand|fing|thumb|shoulderhelp)/.test(n) ? 1 : n === 'head' ? 2 : /^(thigh|shin|foot|toe)/.test(n) ? 3 : 0), hip = at('hips'), ch = at('chest'), nk = at('neck'), hd = at('head'), y0 = hip.y - 0.34, STEP = 0.04, NS = Math.ceil((nk.y + 0.02 - y0) / STEP), S = Array.from({length:NS}, () => [[], []]), head = [], v = V(); let mid = 0, legs = 0;
    for (let k = 0; k < P.count; k++) { let a = 0, h = 0, lg = 0; for (let j = 0; j < 4; j++) { const w = SW[k * 4 + j], b = kind[SI[k * 4 + j]]; if (b === 1) a += w; else if (b === 2) h += w; else if (b === 3) lg += w; } v.fromBufferAttribute(P, k).applyMatrix4(sk.bindMatrix);
      if (h > 0.7) { head.push([Math.abs(v.x), v.y, v.z]); continue; } if (a > 0.35) continue;
      if (Math.abs(v.y - (hip.y - 0.27)) < 0.05) { legs++; if (Math.abs(v.x - hip.x) < 0.016) mid++; }
      const i = Math.floor((v.y - y0) / STEP); if (i >= 0 && i < NS) { S[i][0].push(Math.abs(v.x)); S[i][1].push(v.z); } }
    const pc = (L, p) => L.length ? L[Math.min(L.length - 1, Math.floor(L.length * p))] : 0, sl = S.map(([x, z]) => { x.sort((a, b) => a - b); z.sort((a, b) => a - b); return x.length > 5 ? [pc(x, 0.95), pc(z, 0.97), pc(z, 0.03)] : null; });
    for (let i = 0; i < NS; i++) if (!sl[i]) { let j = 1; while (j < NS && !sl[i - j] && !sl[i + j]) j++; sl[i] = (sl[i - j] || sl[i + j] || [0.15, 0.1, -0.1]).slice(); }
    const hy = head.map(q => q[1]).sort((a, b) => a - b), top = pc(hy, 0.99), bot = pc(hy, 0.02), xs = head.map(q => q[0]).sort((a, b) => a - b), id = String(T.url).split('/').pop().replace('.glb', ''), mo = typeof MOUTH_AT !== 'undefined' && MOUTH_AT[id], my = mo ? mo[0] : bot + (top - bot) * 0.22, fz = mo ? mo[1] : pc(head.filter(q => Math.abs(q[1] - my) < 0.03).map(q => q[2]).sort((a, b) => a - b), 0.97) || 0.1;
    return T.body = {y0, STEP, sl, hip, ch, nk, hd, top, chin:my - 0.045, my, fz, hr:Math.min(0.13, pc(xs, 0.9)), skirt:legs > 20 && mid / legs > 0.045, skr:+(mid / Math.max(1, legs)).toFixed(3)};
  }
  const slice = (Bd, y, out) => { const u = cl((y - Bd.y0) / Bd.STEP - 0.5, 0, Bd.sl.length - 1.001), i = Math.floor(u), f = u - i, a = Bd.sl[i], b = Bd.sl[i + 1] || a; out[0] = a[0] + (b[0] - a[0]) * f; out[1] = a[1] + (b[1] - a[1]) * f; out[2] = a[2] + (b[2] - a[2]) * f; return out; };
  // ------------------------------------------------------------ the pose a move writes. Side 1 is the "acting" side, side 0 the other; a mirrored performance swaps them
  const P = {p:[0, 0, 0], pr:[0, 0, 0], ry:0, jy:0, s:[0, 0, 0], c:[0, 0, 0], h:[0, 0, 0], shr:[0, 0], shf:[0, 0], f:[[0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0]], a:[{}, {}], fw:[1, 1], m:0, look:0.6};
  function reset() { const z = (a) => { for (let i = 0; i < a.length; i++) a[i] = 0; }; z(P.p); z(P.pr); z(P.s); z(P.c); z(P.h); z(P.shr); z(P.shf); z(P.f[0]); z(P.f[1]); P.ry = P.jy = 0; P.look = 0.6; P.sk = 0; P.fw[0] = P.fw[1] = 1; for (let i = 0; i < 2; i++) { const a = P.a[i]; a.w = 0; a.fr = 0; a.o = 0; a.sx = 0.03; a.out = 0.02; a.el = -0.2; a.sy = 0; a.wx = 0; a.wz = 0; a.g = 0.3; a.ex = 0.5; a.ey = -0.8; a.ez = -0.3; } }
  const ix = (i) => P.m ? 1 - i : i, sd = () => P.m ? -1 : 1;
  const X = M_.dsl = {
    pel(x = 0, y = 0, z = 0, yaw = 0, tilt = 0, pitch = 0) { P.p[0] += x * sd(); P.p[1] += y; P.p[2] += z; P.pr[1] += yaw * sd(); P.pr[2] += tilt * sd(); P.pr[0] += pitch; },   // metres; tilt > 0: hip of side 1 up
    spine(fwd = 0, yaw = 0, side = 0) { P.s[0] += fwd; P.s[1] += yaw * sd(); P.s[2] -= side * sd(); },   // side > 0: leans to side 1
    chest(fwd = 0, yaw = 0, side = 0) { P.c[0] += fwd; P.c[1] += yaw * sd(); P.c[2] -= side * sd(); },
    head(nod = 0, yaw = 0, tilt = 0) { P.h[0] += nod; P.h[1] += yaw * sd(); P.h[2] -= tilt * sd(); },
    turn(a) { P.ry += a * sd(); }, jump(y) { P.jy += y; }, shrug(i, up = 0, fwd = 0) { P.shr[ix(i)] += up; P.shf[ix(i)] += fwd; },
    foot(i, x = 0, y = 0, z = 0, heel = 0, yaw = 0, knee = 0) { const f = P.f[ix(i)]; f[0] += x; f[1] += y; f[2] += z; f[3] += heel; f[4] += yaw; f[5] += knee; },   // x, yaw, knee: outwards; heel > 0 lifts the heel, < 0 the toes
    // a hanging or swung arm: forward angle (negative raises), outwards, elbow (negative bends), turn of the upper arm, wrist
    arm(i, sx, out = 0.05, el = -0.2, sy = 0, wx = 0, wz = 0) { const a = P.a[ix(i)]; a.w = 0; a.sx = sx; a.out = out; a.el = el; a.sy = sy; a.wx = wx; a.wz = wz; },
    // a hand brought to a place: from its shoulder, in arm lengths (x out, y up, z forward); then where the elbow points
    hand(i, x, y, z, ex = 0.6, ey = -0.8, ez = -0.25, w = 1) { const a = P.a[ix(i)]; a.w = w; a.fr = 0; a.x = x; a.y = y; a.z = z; a.ex = ex; a.ey = ey; a.ez = ez; },
    face(i, x, y, z, ex = 0.8, ey = -0.7, ez = 0.1, w = 1) { X.hand(i, x, y, z, ex, ey, ez, w); P.a[ix(i)].fr = 1; },   // from the middle of the head, in head sizes: (0,-0.55,1) is the mouth
    hip(i, x, y, z, ex = 1, ey = 0.1, ez = -0.35, w = 1) { X.hand(i, x, y, z, ex, ey, ez, w); P.a[ix(i)].fr = 2; },   // from the pelvis: x in half widths of the body there, y in metres, z in half depths
    palm(i, fx, fy, fz, nx, ny, nz, o = 1) { const a = P.a[ix(i)]; a.o = o; a.fx = fx; a.fy = fy; a.fz = fz; a.nx = nx; a.ny = ny; a.nz = nz; },   // fingers point (f), the palm looks (n); x outwards
    grip(i, g) { P.a[ix(i)].g = g; }, grips(g) { P.a[0].g = P.a[1].g = g; }, look(v) { P.look = v; },
    mixArm(i, w) { P.a[ix(i)].w *= w; }};
  // ------------------------------------------------------------ joints from the pose
  const q0 = new Q4(), qH = new Q4(), qS = new Q4(), qC = new Q4(), qN = new Q4(), qHd = new Q4(), qY = new Q4(), qa = new Q4(), qb = new Q4(), qc = new Q4(), qT = new Q4(), qSh = new Q4(), qU = new Q4(), qF = new Q4(), qW = new Q4(), E1 = new THREE.Euler();
  const hp = V(), spP = V(), chP = V(), nkP = V(), hdP = V(), J = V(), T = V(), K = V(), d = V(), n1 = V(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), bx = V(), by = V(), bz = V(), S0 = V(), FT = [V(), V()], m4 = new THREE.Matrix4(), sl3 = [0, 0, 0], AX = V(1, 0, 0), AY = V(0, 1, 0);
  const eul = (q, x, y, z) => q.setFromEuler(E1.set(x, y, z, 'YXZ'));
  function prep(c) {   // rest geometry of this character's skeleton
    const G = c.glb, B = G.B; if (G.mv) return G.mv; const Bd = measure(c.glbT, c.glbSk), R = G.mv = {Bd, L:G.Lt + G.Ls, foot:[], Tq:[], Sq:[], rU:[], rF:[], La:[], Lf:[], hs:[]}; R.k = R.L / 0.87; R.lt = ['n', 'p'].map(t => B['shin_' + t].position.length()); R.ls = ['n', 'p'].map(t => B['foot_' + t].position.length()); R.ll = [0, 1].map(i => R.lt[i] + R.ls[i]);   /* the two legs of a scan are not always equally long */ const dn = V(0, -1, 0), fing = c.glbSk.geometry.userData.fingers || {};
    for (let i = 0; i < 2; i++) { const t = i ? 'p' : 'n'; R.Tq.push(new Q4().setFromUnitVectors(B['shin_' + t].position.clone().normalize(), dn)); R.Sq.push(new Q4().setFromUnitVectors(B['foot_' + t].position.clone().normalize(), dn));
      const a = B['shin_' + t].position.clone().applyQuaternion(G.Rl[i]).add(B['foot_' + t].position.clone().applyQuaternion(G.Rs[i])); R.foot.push(G.hipsRest.clone().add(B['thigh_' + t].position).add(a));
      R.rU.push(B['forearm_' + t].position.clone().normalize()); R.rF.push(B['hand_' + t].position.clone().normalize()); R.La.push(B['forearm_' + t].position.length()); R.Lf.push(B['hand_' + t].position.length());
      const f = fing[t]; if (f) { const D = V(...f.d), N = V(...f.n); R.hs.push({d:D, n:N, w:V().crossVectors(D, N), th:V(...f.w), len:f.len, inv:new Q4().setFromRotationMatrix(m4.makeBasis(D, N, V().crossVectors(D, N))).invert()}); } else R.hs.push(null); }
    /* scanned with the feet apart or one before the other: a person at rest has them under the hips, side by side, soles on the ground */
    if (c.glbNpc || !(E.player && E.player.c === c)) { const I = c.glbSk.skeleton.boneInverses, L_ = c.glbSk.skeleton.bones, zm = (R.foot[0].z + R.foot[1].z) / 2; for (let i = 0; i < 2; i++) { const F = R.foot[i], t = i ? 'p' : 'n', tx = B['thigh_' + t].position.x + G.hipsRest.x, sg = Math.sign(tx) || (i ? 1 : -1), j = L_.findIndex(b => b.name === 'foot_' + t); F.x = sg * cl(Math.abs(F.x), Math.min(0.075, Math.abs(tx)), Math.abs(tx) + 0.025); F.z = zm + cl(F.z - zm, -0.02, 0.02); if (j >= 0) { const y = V().setFromMatrixPosition(I[j].clone().invert()).y; if (y > F.y && y < 0.16) F.y = y; } } const hy = G.hipsRest.y + (B.thigh_n.position.y + B.thigh_p.position.y) / 2, ay = Math.max(R.foot[0].y, R.foot[1].y); R.up = cl(ay + Math.min(R.ll[0], R.ll[1]) * 0.996 - hy, 0, 0.09); /* legs that were apart are longer than the hips were high */ }
    R.ah = Math.max(0.05, R.foot[1].y - 0.0); R.skirt = Bd.skirt && !(c.opts && c.opts.trousers); R.spC = B.spine.position; return R;
  }
  // keeps a point (root space) out of the body: torso and hips as stacked ovals that move with chest and pelvis, the head as an egg. r = thickness of what must stay outside
  function push(R, p, r) {
    const Bd = R.Bd; v3.copy(p).sub(hdP).applyQuaternion(qb.copy(qHd).invert()).add(Bd.hd); let hit = 0;
    if (v3.y > Bd.chin - 0.01) { const cy = (Bd.top + Bd.chin) / 2, ry = (Bd.top - Bd.chin) / 2 + r, rx = Bd.hr + r, rz = Bd.fz * 0.98 + r, y = v3.y - cy, e = (v3.x * v3.x) / (rx * rx) + (y * y) / (ry * ry) + (v3.z * v3.z) / (rz * rz); if (e < 1) { const m = 1 / Math.sqrt(Math.max(e, 0.02)); v3.x *= m; v3.z *= m; v3.y = cy + y * Math.min(m, 1.15); p.copy(v3.sub(Bd.hd)).applyQuaternion(qHd).add(hdP); return 1; } return 0; }
    v3.copy(p).sub(chP).applyQuaternion(qb.copy(qC).invert()).add(Bd.ch); let low = false; if (v3.y < Bd.ch.y - 0.05) { low = true; v3.copy(p).sub(hp).applyQuaternion(qb.copy(qH).invert()).add(Bd.hip); } if (v3.y > Bd.nk.y + 0.02 || v3.y < Bd.y0) return 0;
    slice(Bd, v3.y, sl3); const zc = (sl3[1] + sl3[2]) / 2, a = Math.min(sl3[0], 0.3) + r, b = (sl3[1] - sl3[2]) / 2 + r, z = v3.z - zc, e = Math.pow(Math.abs(v3.x) / a, 2.4) + Math.pow(Math.abs(z) / b, 2.4);
    if (e < 1) { const m = Math.pow(1 / Math.max(e, 0.01), 1 / 2.4); if (e < 0.02) v3.z = zc + b; else { v3.x *= m; v3.z = zc + z * m; } if (low) p.copy(v3.sub(Bd.hip)).applyQuaternion(qH).add(hp); else p.copy(v3.sub(Bd.ch)).applyQuaternion(qC).add(chP); hit = 1; } return hit;
  }
  // for things carried in front of the body (js/band.js): the outline of this body, the front of its clothes at a place (rest space), how far a point (world) must come forward to be outside them (world metres)
  M_.outline = c => prep(c).Bd;
  M_.frontZ = (Bd, x, y) => { slice(Bd, y, sl3); const zc = (sl3[1] + sl3[2]) / 2, a = Math.min(sl3[0], 0.3), u = Math.abs(x) / a; return u >= 1 ? zc : zc + (sl3[1] - zc) * Math.pow(1 - Math.pow(u, 2.4), 1 / 2.4); };
  const gp = V(), gC = new THREE.Matrix4(), gH = new THREE.Matrix4(); M_.gapSet = B => { gC.copy(B.chest.matrixWorld).invert(); gH.copy(B.hips.matrixWorld).invert(); };   /* once before a series of gapAt */
  M_.gapAt = (B, Bd, p, r) => { gp.copy(p).applyMatrix4(gC).add(Bd.ch); if (gp.y > Bd.nk.y + 0.02) return 0; if (gp.y < Bd.ch.y - 0.05) gp.copy(p).applyMatrix4(gH).add(Bd.hip); const u = _ik.s || 1; r /= u; if (gp.y < Bd.y0 - 0.25) return 0; slice(Bd, Math.max(gp.y, Bd.y0), sl3); if (Math.abs(gp.x) >= Math.min(sl3[0], 0.3) + r) return 0; return Math.max(0, M_.frontZ(Bd, Math.max(0, Math.abs(gp.x) - r), Math.max(gp.y, Bd.y0)) + r - gp.z) * u; };
  // where a carrying strap lies on this body, from behind the neck over the shoulder and down the chest: [x, y, z] at a distance of about x0 from the middle (once per model file)
  M_.strapPath = (c, x0) => { const T = c.glbT, Bd = prep(c).Bd, K = T.strapP || (T.strapP = {}); if (K[x0] !== undefined) return K[x0]; const sk = c.glbSk, g = sk.geometry, P_ = g.attributes.position, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, nm = sk.skeleton.bones.map(b => b.name), v = V(), top = {}, fr = {};
    for (let k = 0; k < P_.count; k++) { let h = 0; for (let j = 0; j < 4; j++) if (nm[SI[k * 4 + j]] === 'head' || /^(forearm|hand|fing|thumb)/.test(nm[SI[k * 4 + j]])) h += SW[k * 4 + j]; if (h > 0.5) continue; v.fromBufferAttribute(P_, k).applyMatrix4(sk.bindMatrix); const ax = Math.abs(v.x); if (Math.abs(ax - x0) > 0.024 || v.y > Bd.nk.y + 0.045 || v.y < Bd.y0) continue; const zi = Math.round(v.z / 0.025), yi = Math.round(v.y / 0.03); if (v.y > Bd.ch.y + 0.05) { if (top[zi] === undefined || v.y > top[zi]) top[zi] = v.y; } if (fr[yi] === undefined || v.z > fr[yi]) fr[yi] = v.z; }
    const zs = Object.keys(top).map(Number).sort((a, b) => a - b); let pk = null; for (const z of zs) if (pk === null || top[z] > top[pk]) pk = z; if (pk === null) return K[x0] = null; const yT = top[pk], out = [[0.0, Math.min(Bd.nk.y + 0.02, yT + 0.03), pk * 0.025 - 0.055], [x0 * 0.62, yT + 0.012, pk * 0.025 - 0.035], [x0, yT + 0.004, pk * 0.025]]; for (let y = yT - 0.03; y > Bd.y0 + 0.05; y -= 0.04) { const i = Math.round(y / 0.03), z = Math.max(fr[i] === undefined ? -1 : fr[i], fr[i + 1] === undefined ? -1 : fr[i + 1], fr[i - 1] === undefined ? -1 : fr[i - 1]); if (z > -1) out.push([x0 + Math.min(0.03, (yT - y) * 0.1), y, z + 0.004]); } return K[x0] = out.length > 4 ? out : null; };
  const elbow = (R, i, pole) => { d.subVectors(T, S0); const a1 = R.La[i], a2 = R.Lf[i]; let D = d.length(); D = cl(D, Math.abs(a1 - a2) + 0.02, (a1 + a2) * 0.992); d.normalize(); const a = (a1 * a1 - a2 * a2 + D * D) / (2 * D), h = Math.sqrt(Math.max(0, a1 * a1 - a * a)); v1.copy(pole).addScaledVector(d, -pole.dot(d)); if (v1.lengthSq() < 1e-6) v1.set(0, -1, 0).addScaledVector(d, d.y); v1.normalize(); K.copy(S0).addScaledVector(d, a).addScaledVector(v1, h); T.copy(S0).addScaledVector(d, D); };
  function solve(c) {
    const G = c.glb, B = G.B, R = prep(c), Bd = R.Bd, k = R.k, sk = P.sk || (R.skirt ? 0.55 : 1);
    qY.setFromAxisAngle(AY, P.ry); eul(qH, P.pr[0], P.pr[1], P.pr[2]).premultiply(qY); hp.set(P.p[0] * k, P.p[1] * k, P.p[2] * k).applyQuaternion(qY).add(G.hipsRest); hp.y += (R.up || 0) + P.jy * k - (P.sk === 1 ? 0.008 : 0.003);
    // feet first: where each ankle must be; the pelvis comes down until both reach
    let low = 0; for (let i = 0; i < 2; i++) { const f = P.f[i], sg = i ? 1 : -1, F = FT[i].copy(R.foot[i]); F.x += sg * f[0] * k * sk; F.y += f[1] * k * (sk < 1 && f[1] > 0.14 ? 0.6 : 1); F.z += f[2] * k * sk; const h = f[3]; if (h) { const bl = h > 0 ? 0.105 : -0.045, ah = R.ah, s = Math.sin(h), co = Math.cos(h); F.y += -ah + ah * co + bl * s; F.z += bl - bl * co + ah * s; }
      F.applyQuaternion(qY); F.y += P.jy * k; J.copy(B['thigh_' + (i ? 'p' : 'n')].position).applyQuaternion(qH).add(hp); const dx = F.x - J.x, dz = F.z - J.z, L = R.ll[i] * (P.sk === 1 ? 0.9815 : 0.993), r2 = L * L - dx * dx - dz * dz; low = Math.max(low, (J.y - (F.y + Math.sqrt(Math.max(0.01, r2)))) * P.fw[i]); }
    if (low > 0) hp.y -= Math.min(low, 0.4 * k);
    B.hips.position.copy(hp); B.hips.position.x += 0; B.hips.quaternion.copy(qH);
    for (let i = 0; i < 2; i++) { const t = i ? 'p' : 'n', th = B['thigh_' + t], sh = B['shin_' + t], ft = B['foot_' + t], f = P.f[i], sg = i ? 1 : -1, F = FT[i]; J.copy(th.position).applyQuaternion(qH).add(hp); d.subVectors(F, J); let D = d.length(); { const x0 = R.ll[i] * (P.sk === 1 ? 0.935 : 0.984), x1 = R.ll[i] * (P.sk === 1 ? 0.990 : 0.9985);   /* (someone standing rests on an almost straight leg) */ if (D > x0) D = x0 + (x1 - x0) * (1 - Math.exp(-(D - x0) / (x1 - x0))); } D = Math.max(D, R.L * 0.3); d.normalize();   /* a leg that stretches slows down before it is straight: no snapping knee */
      const LT = R.lt[i], LS = R.ls[i], a = (LT * LT - LS * LS + D * D) / (2 * D), h = Math.sqrt(Math.max(0, LT * LT - a * a)), ka = P.ry + sg * (0.1 + f[4] * 0.65 + f[5]) + P.pr[1] * 0.3; v1.set(Math.sin(ka), 0.02, Math.cos(ka)); if (Math.abs(d.y) < 0.6) v1.y += 0.8; v1.addScaledVector(d, -v1.dot(d)).normalize(); K.copy(J).addScaledVector(d, a).addScaledVector(v1, h);
      by.subVectors(J, K).normalize(); bz.copy(v1).addScaledVector(by, -v1.dot(by)).normalize(); bx.crossVectors(by, bz); qT.setFromRotationMatrix(m4.makeBasis(bx, by, bz)).multiply(R.Tq[i]); th.quaternion.copy(qb.copy(qH).invert()).multiply(qT);
      v2.copy(J).addScaledVector(d, D); by.subVectors(K, v2).normalize(); bz.crossVectors(bx, by).normalize(); qSh.setFromRotationMatrix(m4.makeBasis(bx, by, bz)).multiply(R.Sq[i]); sh.quaternion.copy(qb.copy(qT).invert()).multiply(qSh);
      eul(qa, f[3], P.ry + sg * f[4], 0).multiply(G.Rl[i]); ft.quaternion.copy(qb.copy(qSh).invert()).multiply(qa); if (B['toe_' + t]) B['toe_' + t].quaternion.setFromAxisAngle(AX, f[3] > 0 ? -Math.min(0.9, f[3] * 0.95) : 0); }
    // spine: takes back most of the pelvis' tilt, so the hips move under a quiet chest; then its own bend, spread over two joints
    const br = Math.sin(c.t * 1.7) * 0.014, cx = -P.pr[0] * 0.85, cy = -P.pr[1] * 0.8, cz = -P.pr[2] * 0.9;
    eul(B.spine.quaternion, P.s[0] * 0.45 + cx * 0.55, P.s[1] * 0.4 + cy * 0.5, P.s[2] * 0.45 + cz * 0.55); eul(B.chest.quaternion, P.s[0] * 0.55 + P.c[0] + cx * 0.45 + br, P.s[1] * 0.6 + P.c[1] + cy * 0.5, P.s[2] * 0.55 + P.c[2] + cz * 0.45);
    qS.copy(qH).multiply(B.spine.quaternion); spP.copy(B.spine.position).applyQuaternion(qH).add(hp); qC.copy(qS).multiply(B.chest.quaternion); chP.copy(B.chest.position).applyQuaternion(qS).add(spP);
    const lk = P.look, hx = P.h[0] - (P.s[0] + P.c[0]) * lk + (c.nodX || 0), hy = P.h[1] - (P.s[1] + P.c[1]) * lk, hz = P.h[2] - (P.s[2] + P.c[2]) * lk; eul(B.neck.quaternion, hx * 0.4, hy * 0.42, hz * 0.45); eul(B.head.quaternion, hx * 0.6, hy * 0.58, hz * 0.55);
    qN.copy(qC).multiply(B.neck.quaternion); nkP.copy(B.neck.position).applyQuaternion(qC).add(chP); qHd.copy(qN).multiply(B.head.quaternion); hdP.copy(B.head.position).applyQuaternion(qN).add(nkP);
    for (let i = 0; i < 2; i++) armSolve(c, G, B, R, i);
  }
  // how much of the hand's turn the forearm takes (pronation). The turn is followed from frame to frame, so passing half a circle never flips the arm, and it settles smoothly
  function share(c, R, i, tw) { const X0 = R.tw || (R.tw = [0, 0]), Y = R.ts || (R.ts = [0, 0]); while (tw - X0[i] > Math.PI) tw -= TAU; while (tw - X0[i] < -Math.PI) tw += TAU; if (tw > 3.7) tw -= TAU; else if (tw < -3.7) tw += TAU; X0[i] = tw; Y[i] += (tw * 0.55 - Y[i]) * (R.tn === undefined ? 1 : 1 - Math.exp(-Math.min(0.05, c.dt || 0.016) * 14)); if (i) R.tn = 1; return Y[i]; }
  function armSolve(c, G, B, R, i) {
    const t = i ? 'p' : 'n', sg = i ? 1 : -1, a = P.a[i], cv = B['clavicle_' + t], ua = B['upperarm_' + t], fa = B['forearm_' + t], hd = B['hand_' + t], Bd = R.Bd, A = R.La[i] + R.Lf[i], hs = R.hs[i], w = a.w;
    // the shoulder girdle: rises with a raised arm, comes forward with a reaching one, plus the shrug
    const up = w > 0 && a.fr === 0 ? cl(a.y * 0.5 + 0.35, 0, 1) * w : w > 0 && a.fr === 1 ? 0.5 * w : 0, upF = cl((-a.sx - 0.5) / 2, 0, 1) * (1 - w), fw = w > 0 && a.fr === 0 ? cl(a.z, -0.4, 1) * 0.2 * w : cl(-a.sx, -0.6, 1) * 0.1 * (1 - w);
    eul(qa, 0, -sg * (fw + P.shf[i]), sg * ((up + upF) * 0.24 + P.shr[i])); cv.quaternion.copy(qa); qc.copy(qC).multiply(qa); S0.copy(cv.position).applyQuaternion(qC).add(chP); S0.add(v1.copy(ua.position).applyQuaternion(qc));
    if (w < 1) {   // swung arm, in the same terms as the rest of the game's poses
      qU.setFromEuler(E1.set(a.sx, a.sy * sg, a.out * sg, 'XYZ')).multiply(G.Ra[i]).premultiply(qC); qF.copy(G.Rai[i]).multiply(qb.setFromAxisAngle(AX, a.el)).multiply(G.Raf[i]); qW.copy(G.Rafi[i]).multiply(qb.setFromEuler(E1.set(a.wx - 0.08, 0, a.wz * sg))).multiply(G.Raf[i]);
      // clear of the clothes: turn the arm outwards until elbow and wrist are outside
      v1.copy(fa.position).applyQuaternion(qU).add(S0); v2.copy(hd.position).applyQuaternion(qa.copy(qU).multiply(qF)).add(v1); K.copy(v1); T.copy(v2); const h1 = push(R, K, 0.03), h2 = push(R, T, 0.025); if (h1 || h2) { const dv = Math.max(0, (T.x - v2.x) * sg, (K.x - v1.x) * sg * 1.6); if (dv > 0) qU.premultiply(qb.setFromAxisAngle(v4.set(0, 0, 1), sg * Math.min(0.5, dv / A * 1.05))); }
      ua.quaternion.copy(qb.copy(qc).invert()).multiply(qU); fa.quaternion.copy(qF); hd.quaternion.copy(qW);
      const kr = sm((-a.sx - 0.8) / 0.5); if (kr > 0) {   // a raised arm: same elbow, same wrist, same hand, but the upper arm gets there without wringing the shoulder
        v1.copy(fa.position).applyQuaternion(qU); qa.copy(qU).multiply(qF); v2.copy(hd.position).applyQuaternion(qa); qH0.copy(qa).multiply(qW);
        v3.copy(v1).applyQuaternion(qb.copy(qc).invert()).normalize(); qb.setFromUnitVectors(R.rU[i], v3); ua.quaternion.slerp(qb, kr); qU.copy(qc).multiply(ua.quaternion); v3.copy(v2).applyQuaternion(qb.copy(qU).invert()).normalize(); fa.quaternion.setFromUnitVectors(R.rF[i], v3); qF.copy(qU).multiply(fa.quaternion);
        qa.copy(qF).invert().multiply(qH0); const ax = R.rF[i]; let tw = 2 * Math.atan2(qa.x * ax.x + qa.y * ax.y + qa.z * ax.z, qa.w); qb.setFromAxisAngle(ax, share(c, R, i, tw)); fa.quaternion.multiply(qb); qF.multiply(qb); hd.quaternion.copy(qb.copy(qF).invert()).multiply(qH0); } }
    if (w > 0) { const u0 = w < 1 ? qu0.copy(ua.quaternion) : null, f0 = w < 1 ? qf0.copy(fa.quaternion) : null, h0 = w < 1 ? qh0.copy(hd.quaternion) : null; let fq = qC;
      if (a.fr === 0) { T.copy(cv.position); T.x += ua.position.x; T.y += ua.position.y; T.z += ua.position.z; T.x += sg * (a.x < 0 ? a.x / 0.42 * Math.abs(cv.position.x + ua.position.x) : a.x * A);   /* inwards: -0.42 is the middle of this body, whatever its shoulders */ T.y += a.y * A; T.z += a.z * A; T.applyQuaternion(qC).add(chP); }
      else if (a.fr === 1) { fq = qHd; const cy = (Bd.top + Bd.chin) / 2 - Bd.hd.y; T.set(sg * a.x * Bd.hr, cy + a.y * (Bd.top - Bd.chin) / 2, a.z * Bd.fz - Bd.hd.z).applyQuaternion(qHd).add(hdP); if (hs && a.o > 0) T.addScaledVector(v1.set(sg * a.fx, a.fy, a.fz).applyQuaternion(qHd).normalize(), -hs.len * 0.52); }   // the middle of the hand goes there, the wrist stays behind it
      else { fq = qH; slice(Bd, Bd.hip.y + a.y, sl3); T.set(sg * a.x * sl3[0], a.y, (sl3[1] + sl3[2]) / 2 + a.z * (sl3[1] - sl3[2]) / 2 - Bd.hip.z).applyQuaternion(qH).add(hp); }
      const pole = v4.set(sg * a.ex, a.ey, a.ez).applyQuaternion(qC).normalize(); let hx = null;
      if (hs) { if (a.o > 0) { n1.set(sg * a.fx, a.fy, a.fz).applyQuaternion(fq).normalize(); v2.copy(T).addScaledVector(n1, hs.len * 0.75); v1.copy(v2); if (push(R, v2, 0.012)) T.add(v2.sub(v1)); } }
      push(R, T, 0.022); elbow(R, i, pole); v2.copy(K); if (push(R, v2, 0.035)) { pole.copy(v2).sub(v1.copy(S0).add(T).multiplyScalar(0.5)).normalize(); elbow(R, i, pole); } v2.copy(K).add(T).multiplyScalar(0.5); v1.copy(v2); if (push(R, v2, 0.032)) { v2.sub(v1); T.addScaledVector(v2, 1.25); v3.copy(K).add(v2).sub(v1.copy(S0).add(T).multiplyScalar(0.5)); pole.copy(v3).normalize(); elbow(R, i, pole); }
      v1.subVectors(K, S0).applyQuaternion(qb.copy(qc).invert()).normalize(); ua.quaternion.setFromUnitVectors(R.rU[i], v1); qU.copy(qc).multiply(ua.quaternion); v1.subVectors(T, K).normalize(); const fd = v2.copy(v1); v1.applyQuaternion(qb.copy(qU).invert()); fa.quaternion.setFromUnitVectors(R.rF[i], v1); qF.copy(qU).multiply(fa.quaternion);
      if (hs) { if (a.o > 0) { by.set(sg * a.nx, a.ny, a.nz).applyQuaternion(fq); bx.copy(n1); } else { bx.copy(fd); by.set(-sg * 0.8, -0.35, 0.25).applyQuaternion(qC); }
        { const ang = bx.angleTo(fd), MX = 1.2; if (ang > MX) { v3.crossVectors(fd, bx).normalize(); bx.copy(fd).applyAxisAngle(v3, MX); } } if (a.wx) { v3.crossVectors(by, bx).normalize(); bx.applyAxisAngle(v3, a.wx); }
        by.addScaledVector(bx, -by.dot(bx)); if (by.lengthSq() < 1e-4) by.set(0, -1, 0).addScaledVector(bx, bx.y); by.normalize(); bz.crossVectors(bx, by); qW.setFromRotationMatrix(m4.makeBasis(bx, by, bz)).multiply(hs.inv);
        // the turn of the hand is shared with the forearm, as in a real arm: the wrist never wrings
        qa.copy(qF).invert().multiply(qW); const ax = R.rF[i]; let tw = 2 * Math.atan2(qa.x * ax.x + qa.y * ax.y + qa.z * ax.z, qa.w); qb.setFromAxisAngle(ax, share(c, R, i, tw)); fa.quaternion.multiply(qb); qF.multiply(qb); hd.quaternion.copy(qb.copy(qF).invert()).multiply(qW); }
      else hd.quaternion.identity();
      if (w < 1) { const e = sm(w); ua.quaternion.copy(qa.copy(u0).slerp(qb.copy(ua.quaternion), e)); fa.quaternion.copy(qa.copy(f0).slerp(qb.copy(fa.quaternion), e)); hd.quaternion.copy(qa.copy(h0).slerp(qb.copy(hd.quaternion), e)); } }
    M_.curl(c, i, a.g);
  }
  const qH0 = new Q4(), qu0 = new Q4(), qf0 = new Q4(), qh0 = new Q4();
  M_.curl = (c, i, g) => { const G = c.glb, R = G.mv || prep(c), hs = R.hs[i], t = i ? 'p' : 'n', A = G.B['fingA_' + t]; if (!hs || !A) return; const k = cl(g, -0.6, 1); A.quaternion.setFromAxisAngle(hs.w, k * 1.55); G.B['fingB_' + t].quaternion.setFromAxisAngle(hs.w, k * 1.75); v1.crossVectors(hs.th, hs.n).normalize(); G.B['thumb_' + t].quaternion.setFromAxisAngle(v1, Math.max(0, k - 0.15) * 0.75); };
  // a hand brought to a thing it really holds: wrist at T, fingers along f, palm looking along n (all in world space); the arm is solved, the turn of the hand shared with the forearm, the fingers close. Used after a pose
  const _hq = new Q4(), _hr = new Q4(), _hw = new Q4(), _hx = V(), _hy = V(), _hz = V();
  M_.holdAt = (c, i, T, pole, f, n, g) => { const G = c.glb, B = G.B, R = G.mv || prep(c), hs = R.hs[i], t = i ? 'p' : 'n'; if (!hs) return false; _ik.s = B.hips.getWorldScale(_ik.r).y; armIK(G, B, i, T, pole); const fa = B['forearm_' + t], hd = B['hand_' + t];
    _hx.copy(f).normalize(); _hy.copy(n).addScaledVector(_hx, -n.dot(_hx)).normalize(); _hz.crossVectors(_hx, _hy); _hw.setFromRotationMatrix(m4.makeBasis(_hx, _hy, _hz)).multiply(hs.inv); fa.getWorldQuaternion(_hq); _hr.copy(_hq).invert().multiply(_hw); const ax = R.rF[i]; let tw = 2 * Math.atan2(_hr.x * ax.x + _hr.y * ax.y + _hr.z * ax.z, _hr.w); while (tw > Math.PI) tw -= TAU; while (tw < -Math.PI) tw += TAU;
    _hr.setFromAxisAngle(ax, tw * 0.6); fa.quaternion.multiply(_hr); _hq.multiply(_hr); hd.quaternion.copy(_hq.invert().multiply(_hw)); hd.updateMatrixWorld(true); fa.updateMatrixWorld(true); M_.curl(c, i, g); return hs.len; };
  // ------------------------------------------------------------ what is in the hands: a hand that carries something keeps carrying it, the other one acts
  const CARRY = {flag:[-2.55, 0.12, -0.35], sign:null, cane:[-0.12, 0.08, -0.35], phone:[-0.35, 0.05, -1.15], bag:[0.02, 0.1, -0.12], book:[-0.2, 0.06, -1.35], hold:[-0.35, 0.05, -0.95]};
  function hands(c) {
    const o = c.opts || {}, ex = new Set(o.extras || []), H = [null, null], vis = (i) => { const hb = c.glb.B['hand_' + (i ? 'p' : 'n')]; return hb && hb.children.some(x => x.visible && !x.isBone && (x.isMesh || x.children.some(y => y.visible))); };
    for (let i = 0; i < 2; i++) if (vis(i)) H[i] = 'hold';
    if (H[1]) H[1] = c.signArm ? 'sign' : c.hasFlag || o.flag ? 'flag' : ex.has('cane') ? 'cane' : ex.has('briefcase') ? 'bag' : ex.has('phone') ? 'phone' : 'hold'; if (H[0]) H[0] = ex.has('skateboard') || ex.has('shield') ? 'bag' : ex.has('books') || ex.has('bible') || ex.has('laptop') ? 'book' : 'hold';
    if (c.signArm) H[1] = 'sign'; if (c.mic) H[0] = 'ik'; if (c.board) H[c.board.side] = 'ik'; if (c.radio && c.radio.k > 0.02) H[0] = 'ik'; if (c.band) H[0] = H[1] = 'ik'; return H;
  }
  // ------------------------------------------------------------ choosing what to do next
  M_.def = (name, dur, o, fn) => { M_.defs[name] = Object.assign({name, dur, u:2, fn}, o); };
  M_.pools = {}; M_.themes = {}; M_.FAM = {idle:'idle', talk:'talk', cheer:'cheer', greet:'greet', flag:'flag', phone:'phone', film:'film', hold:'idle', play:'play', dance:'dance', sad:'sad', reject:'reject', angry:'angry', scared:'scared', laugh:'laugh', applaud:'applaud', engage:'engage', bored:'bored', proud:'proud', think:'think', victory:'victory', defeat:'defeat'};
  const REACT_OVER = new Set(['idle', 'walk', 'run', 'hold', 'talk', 'cheer', 'greet', 'engage', 'bored', 'think']);
  // one-off feelings: E.react(c, 'reject', 2.5) plays that family for a while whenever the character is standing
  E.react = (c, fam, sec = 2.6, delay = 0) => { if (!c) return; c.re = {fam, t:sec, d:delay}; };
  M_.bpm = 112; M_.clock = null; M_.beat = () => { if (M_.clock) { const b = M_.clock(); if (b !== null && b === b) return b; } return (E.time || 0) * ((E.phase && M_.BPM[E.phase.id]) || M_.bpm) / 60; };
  M_.BPM = {rio:104, amazon:92, houston:116, barcelona:108, paris:108, ba:120, delhi:112, china:100, geneva:96, seville:112};
  const OLD = /retiree|grand/;
  function choose(c, fam) {
    const id = (E.phase && E.phase.id) || '', th = (M_.themes[id] || {})[fam], base = M_.pools[fam] || M_.pools.idle, S = c.mvS, old = OLD.test((c.opts || {}).kind || (c.opts || {}).npc || ''), H = c.mvH = hands(c), free = (H[0] ? 0 : 1) + (H[1] ? 0 : 1), hero = E.player && E.player.c === c;
    const L = c.movePool && c.movePool.lead && c.movePool[fam] ? c.movePool[fam] : c.movePool && (c.movePool[fam] || c.movePool.all) && !(c.re && !(c.re.d > 0)) ? c.movePool[fam] || c.movePool.all : (th ? (Math.random() < (fam === 'idle' ? 0.35 : 0.72) ? th : base) : base), ok = (n) => { const m = M_.defs[n]; return m && !(m.u === 2 && free < 2) && !(m.u === 1 && free < 1) && !(m.j && old) && !(m.sk && prep(c).Bd.skirt) && !(m.nh && hero); };
    let C = L.filter(ok); if (!C.length) C = base.filter(ok); if (!C.length) C = ['stand']; const last = c.mvLast || (c.mvLast = []); let D = C.filter(n => !last.includes(n)); if (!D.length) D = C; const n = D[Math.random() * D.length | 0], m = M_.defs[n]; last.push(n); if (last.length > Math.min(4, C.length - 1)) last.shift();
    let mir = Math.random() < 0.5 ? 1 : 0; if (m.u === 1) mir = H[1] && !H[0] ? 1 : H[0] && !H[1] ? 0 : m.side ? 0 : mir; if (m.side === 1) mir = 0;
    return {m, fam, t:0, dur:m.dur[0] + Math.random() * (m.dur[1] - m.dur[0]), mir, amp:(old ? 0.72 : 1) * (0.88 + Math.random() * 0.22), key:(M_._k = (M_._k || 0) + 1)};
  }
  M_.play = (c, name, dur) => { const m = M_.defs[name]; if (!m || !c.glb) return; c.mvS = c.mvS || {tp:1, ph:0}; c.mvH = hands(c); c.mvForce = {m, fam:'force', t:0, dur:dur || m.dur[1], mir:0, amp:1, key:(M_._k = (M_._k || 0) + 1)}; };
  M_.direct = (c, dt, speed, mode) => {
    if (c.re) { if (c.re.d > 0) c.re.d -= dt; else if ((c.re.t -= dt) <= 0) c.re = null; }
    const LM = c.movePool && c.movePool.lead && c.movePool.modes; let fam = (LM && LM[mode]) || M_.FAM[mode]; c.mvWalk = false; if (M_.on && c.glb && !c.noMoves && !(c.reach > 0) && !(c.land > 0) && GAIT.has(mode) && (speed > 0.15 || mode === 'crouch' || (mode === 'megaphone' && c.mode))) { if (!c.mvWalkOn) { c.mvH = hands(c); c.mvWalkOn = true; } else if ((c.mvHt = (c.mvHt || 0) + dt) > 1.2) { c.mvHt = 0; c.mvH = hands(c); } c.mv = null; c.mvWalk = true; return; } c.mvWalkOn = false; if (speed <= 0.15) c.gw = 0; if (speed <= 0.15 && (mode === 'walk' || mode === 'run')) fam = 'idle';
    if (!M_.on || !c.glb || c.noMoves || speed > 0.15 || (!fam && !c.mvForce) || c.reach > 0 || (c.land > 0 && mode !== 'cheer')) { c.mv = null; return; }
    if (!c.mvS) c.mvS = {tp:0.9 + Math.random() * 0.2, ph:(Math.random() - 0.5) * 0.12};
    if (c.mvForce) { const f = c.mvForce; f.t += dt; if (f.t < f.dur) { c.mv = f; return; } c.mvForce = null; if (!fam) { c.mv = null; return; } }
    if (c.g === 'none' && c.gT > 1e8) fam = 'still'; else if (c.re && !(c.re.d > 0) && REACT_OVER.has(mode)) fam = c.re.fam; else if (fam === 'idle' && c.talkT > 0.05 && c.movePool && c.movePool.lead) fam = 'talk'; if (c.radio && c.radio.mode && c.movePool && c.movePool.radio) fam = c.talkT > 0.05 ? 'radio' : 'radioIdle';
    if (fam === 'play' && !c.band) { c.mv = null; return; } if (c.band && (fam === 'idle' || fam === 'cheer')) fam = c.bandPlay ? 'play' : 'bandRest';   /* waiting for their turn they stand at ease, the instrument lowered in both hands */
    const cur = c.mv; if (c.villain && fam === 'idle') fam = 'villain'; if (cur && cur.fam === fam && cur.t < cur.dur) { cur.t += dt * (cur.m.beat ? 1 : c.mvS.tp); return; }
    c.mv = choose(c, fam);
  };
  // ------------------------------------------------------------ one frame: write the pose, solve it, blend from what was there before
  const BN = ['hips', 'spine', 'chest', 'neck', 'head', 'clavicle_n', 'upperarm_n', 'forearm_n', 'hand_n', 'fingA_n', 'fingB_n', 'thumb_n', 'clavicle_p', 'upperarm_p', 'forearm_p', 'hand_p', 'fingA_p', 'fingB_p', 'thumb_p', 'thigh_n', 'shin_n', 'foot_n', 'toe_n', 'thigh_p', 'shin_p', 'foot_p', 'toe_p'];
  const SNAPPY = new Set(['volley', 'header', 'bike', 'jump', 'kick', 'pass', 'dive', 'slide', 'getup', 'gkReady', 'gkSave', 'gkCatch', 'gkJump', 'gkGetup', 'gkGetupBall', 'gkThrow', 'gkHold', 'poke', 'receive', 'pose', 'statue', 'ride', 'scooter', 'drive']);
  M_.begin = (c, snap) => {   // before the joints of this frame are written: remember the old ones if the character is about to do something else
    const G = c.glb, key = c.mv ? c.mv.key : c.mvWalk ? -2 : -1; if (G.mvKey === undefined || snap) { G.mvKey = key; G.bl = null; return key !== -1; }
    if (key !== G.mvKey) { const S = G.snap || (G.snap = {q:BN.map(() => new Q4()), p:V()}); for (let k = 0; k < BN.length; k++) { const b = G.B[BN[k]]; if (b) S.q[k].copy(b.quaternion); } S.p.copy(G.B.hips.position); const walk = !c.mv; G.bl = SNAPPY.has(c.mode) ? null : {t:0, d:walk ? 0.24 : G.mvKey < 0 ? 0.36 : c.mv.fam === 'scared' || c.mv.fam === 'victory' ? 0.28 : c.movePool && c.movePool.film ? 0.85 : 0.55}; if (key === -1) G.cur = {}; G.mvKey = key; }
    return key !== -1;
  };
  M_.pose = (c, dt) => {   // the whole body from the current move
    if (!c.mv) return M_.gait(c, dt);
    const mv = c.mv, m = mv.m, S = c.mvS, H = c.mvH || [null, null]; reset(); P.m = mv.mir; const b = m.beat ? M_.beat() + S.ph : 0; X.amp = mv.amp; X.c = c; X.dur = mv.dur; m.fn(mv.t, b, mv.amp, c); P.m = 0;
    for (let i = 0; i < 2; i++) if (H[i] && H[i] !== 'ik' && !(m.prop && m.prop === H[i])) { const a = P.a[i], lv = Math.sin(c.t * 1.3 + i) * 0.02; a.w = 0; a.sy = 0; a.wx = a.wz = 0; a.g = 0.72;
      if (H[i] === 'sign') { const pump = P.jy * 1.2 + (P.p[1] || 0) * 0.8; a.sx = -2.5 + Math.sin(c.t * 2.2) * 0.07 + pump; a.out = 0.16 + Math.sin(c.t * 1.1) * 0.05; a.el = -0.32 - pump * 1.5; }
      else { const K = CARRY[H[i]] || CARRY.hold; a.sx = K[0] + lv - P.s[0] * 0.3; a.out = K[1]; a.el = K[2] + lv; if (H[i] === 'flag') { a.sx += Math.sin(c.t * 2.6) * 0.16; a.out += Math.sin(c.t * 1.3) * 0.22; a.el += Math.sin(c.t * 2.6 + 0.6) * 0.14; } } }
    solve(c); if (c.glbSk) c.body.position.y = c.glb.B.hips.position.y - c.glb.hipsRest.y;
  };
  // no joint of an arm turns faster than an arm can: whatever a move asks for, a sudden change of place becomes a quick gesture
  const ARM = ['upperarm_n', 'forearm_n', 'hand_n', 'upperarm_p', 'forearm_p', 'hand_p'], limit = (c, dt) => { const G = c.glb, O = G.arm || (G.arm = ARM.map(() => new Q4())), fresh = G.armT === undefined || c.t - G.armT > 0.2 || c.t < G.armT || SNAPPY.has(c.mode), mx = (c.movePool && c.movePool.film ? 9 : 14) * Math.min(0.05, Math.max(0.004, dt)); G.armT = c.t; for (let k = 0; k < 6; k++) { const q = G.B[ARM[k]].quaternion; if (!fresh) { const a = O[k].angleTo(q); if (a > mx) q.copy(qa.copy(O[k]).slerp(q, mx / a)); } O[k].copy(q); } };
  // and it neither starts nor stops at once: two light filters, one after the other, take the corners off every turn of spine, head and arms (longer in front of a film camera)
  const SOFT = ['spine', 'chest', 'neck', 'head', ...ARM], soften = (c, dt) => { const G = c.glb, F = G.soft || (G.soft = {a:SOFT.map(() => new Q4()), b:SOFT.map(() => new Q4()), t:-1}), fresh = F.t < 0 || c.t - F.t > 0.2 || c.t < F.t || SNAPPY.has(c.mode) || c.snapPose; F.t = c.t; const film = c.movePool && c.movePool.film, k = 1 - Math.exp(-Math.min(0.05, dt) / (film ? 0.062 : 0.026)); for (let j = 0; j < SOFT.length; j++) { const b = G.B[SOFT[j]]; if (!b) continue; const q = b.quaternion; if (fresh) { F.a[j].copy(q); F.b[j].copy(q); continue; } F.a[j].slerp(q, k); F.b[j].slerp(F.a[j], k); q.copy(F.b[j]); } };
  M_.finish = (c, dt) => { blendIn(c, dt); limit(c, dt); soften(c, dt); };
  const blendIn = (c, dt) => { const G = c.glb, L = G.bl; if (!L) return; L.t += dt; const w = sm(L.t / L.d); if (w >= 1) { G.bl = null; return; } const S = G.snap; for (let k = 0; k < BN.length; k++) { const b = G.B[BN[k]]; if (b) b.quaternion.copy(qa.copy(S.q[k]).slerp(b.quaternion, w)); } G.B.hips.position.lerpVectors(S.p, v1.copy(G.B.hips.position), w); };
  // ------------------------------------------------------------ walking, jogging, sprinting, creeping. The timing comes from the length of each body's own legs: how many steps a minute, how long a foot stays down,
  // how far it reaches. On the ground a foot travels back at exactly the speed of the body and rolls from heel to toe; it leaves and lands at that same speed, so no joint ever starts or stops at once.
  // The knee folds only as much as the pace asks for; pelvis, spine, shoulders and arms answer one after the other, a few degrees each. Everybody has a way of walking
  function style(c) { const k = (c.opts || {}).kind || (c.opts || {}).npc || '', old = OLD.test(k), r = (a, b) => a + Math.random() * (b - a), hero = E.player && E.player.c === c, F = (c.opts || {}).female; return {st:old ? 0.84 : hero ? 1 : r(0.93, 1.07), arm:old ? 0.62 : hero ? 1 : r(0.75, 1.25), sway:(F ? 1.2 : 0.85) * (hero ? 1 : r(0.7, 1.35)), stoop:old ? r(0.1, 0.2) : hero ? 0 : r(-0.03, 0.05), el:r(-0.05, 0.25), out:hero ? 0.09 : r(0.05, 0.16), bob:r(0.7, 1.3), hd:hero ? 0 : r(-0.05, 0.1), ex:(c.opts || {}).loose || 0, asym:hero ? 0 : r(-0.12, 0.12)}; }
  // steps: cycles a second for a leg of 0.69 m; other legs swing faster or slower, like pendulums
  const PACE = [[0, 0.3], [0.3, 0.46], [0.8, 0.84], [1.4, 1.12], [2, 1.27], [2.8, 1.42], [4.4, 1.6], [6, 1.78], [7.6, 2], [10, 2.2], [99, 2.3]], pace = v => { let i = 1; while (v > PACE[i][0]) i++; const a = PACE[i - 1], b = PACE[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };
  const legK = c => c.glb ? Math.sqrt(0.69 / Math.max(0.35, prep(c).L * (c.root.scale.y || 1))) : 1;
  M_.stride = (c, v) => { const s = legK(c), R = c.glb && prep(c); return v / (s * pace(v * s)) * (c.gs || (c.gs = style(c))).st * (R && R.skirt ? 0.92 : 1) * (c.mode === 'crouch' ? 0.82 : 1); };
  const GAIT = new Set(['walk', 'run', 'idle', 'hold', 'phone', 'film', 'megaphone', 'talk', 'cheer', 'flag', 'greet', 'crouch', 'play']); M_.GAIT = GAIT;
  M_.gait = (c, dt) => {
    const gs = c.gs || (c.gs = style(c)), v = c.spd || 0, cr = c.mode === 'crouch', R0 = prep(c), gt = c.gvT !== undefined && c.t >= c.gvT && c.t - c.gvT < 0.2, gv = c.gv = gt ? c.gv + (v - c.gv) * (1 - Math.exp(-dt / 0.1)) : v, vs = gv * legK(c), run = sm((vs - 1.7) / 1.2) * (cr ? 0.25 : 1), spr = cl((vs - 4.7) / 3, 0, 1), rs = c.root.scale.y || 1, H = c.mvH, k = R0.k, W = v > 0.15 ? 1 : 0; reset(); P.m = 0; P.look = 0.92; P.sk = 1;
    const w = c.gw = (c.gw || 0) + (W - (c.gw || 0)) * Math.min(1, dt * 9), ph = c.phase / TAU, dty = c.duty = 0.61 - 0.35 * run - 0.07 * spr, stride = M_.stride(c, v) / rs / k, tr = stride * dty * w, lift = (0.045 + 0.018 * gs.bob + 0.135 * run + 0.1 * spr) * w * (R0.skirt ? 0.7 : 1), bias = (-0.035 - 0.025 * run) * w, off = 0.92 + 0.06 * run, mt = -(1 - dty) / dty * (1 - 0.5 * run - 0.1 * spr); let load = 0;
    c.acc = (c.acc || 0) + (cl(((v - (c.pv === undefined ? v : c.pv)) / Math.max(dt, 0.004)), -9, 9) - (c.acc || 0)) * Math.min(1, dt * 5); c.pv = v;
    for (let i = 0; i < 2; i++) { let x = ph + i * 0.5 + (i ? gs.asym * 0.06 : 0); x -= Math.floor(x); const f = P.f[i]; f[0] = (-0.022 - 0.018 * run) * w; f[4] = gs.out * (1 - 0.6 * run);
      if (x < dty) { const q = x / dty; P.fw[i] = 1; f[2] = bias + tr * (0.5 - q); const hs = 1 - sm(q / 0.22), to = sm((q - 0.46) / 0.54); f[3] = (-0.36 * hs * (1 - run * 0.8) + off * Math.pow(to, 1.7)) * w; load += (i ? 1 : -1) * Math.sin(q * Math.PI); }
      else { const q = (x - dty) / (1 - dty), q2 = q * q, q3 = q2 * q; P.fw[i] = Math.max(1 - sm(q / 0.16), sm((q - 0.86) / 0.14)); f[2] = bias + tr * (-0.5 * (2 * q3 - 3 * q2 + 1) + 0.5 * (3 * q2 - 2 * q3) + mt * (2 * q3 - 3 * q2 + q)); f[1] = lift * 10.06 * Math.pow(q, 1.3) * Math.pow(1 - q, 2.2); f[3] = kfm(q, off, 0.3 + 0.5 * run + 0.15 * spr, -0.36 * (1 - run * 0.8)) * w; } }
    const c1 = Math.cos(c.phase), c2 = Math.cos(c.phase * 2), sway = gs.sway, air = -Math.cos(c.phase * 2 - TAU * dty);   // leg 0 strikes at phase 0, leg 1 half a turn later; air: +1 in the middle of the flight, -1 with the weight on one leg
    P.p[0] = load * 0.02 * sway * (1 - run * 0.55); P.p[1] = (-0.006 - 0.034 * run - 0.01 * spr + 0.007 * gs.bob * -c2 * (1 - run) + 0.021 * air * run) * w; P.jy = 0;
    P.pr[1] = c1 * (0.085 - 0.01 * run + 0.035 * spr) * w; P.pr[2] = load * (0.042 - 0.012 * run) * sway * w; P.pr[0] = 0.025 * run;
    const lean = 0.015 + 0.055 * run + 0.075 * spr + gs.stoop + cl(c.acc * 0.011, -0.07, 0.09), bank = cl((c.turn || 0) * (0.022 + 0.03 * run), -0.13, 0.13), tw = 0.075 + 0.02 * run + 0.045 * spr; P.s[0] = lean * (cr ? 1.2 : 1); P.s[1] = -c1 * tw * 0.6 * w; P.c[1] = -Math.cos(c.phase - 0.3) * tw * 0.4 * w; P.s[2] = -bank - load * 0.01; P.c[0] = 0.01 * c2 * w; P.h[0] = -0.015 + gs.hd * 0.6 + 0.012 * Math.cos(c.phase * 2 + 0.7) * w; P.h[1] = cl((c.turn || 0) * 0.1, -0.35, 0.35); P.h[2] = bank * 0.4;
    P.pr[2] += -bank * 0.3; if (gs.ex) { const x = gs.ex * w; P.pr[2] += load * 0.02 * x; P.s[1] -= c1 * 0.03 * x; P.s[2] -= load * 0.014 * x; P.c[2] += load * 0.012 * x; P.h[1] += Math.cos(c.phase - 0.2) * 0.03 * x; }   /* a lighter, looser way of going */
    // the arms hang and swing from the shoulder, the elbow a moment later, then the hand; the faster the pace, the more the elbow stays bent and the further back it drives
    const A = (0.29 + 0.11 * run + 0.2 * spr) * gs.arm * w * cl(0.45 + v * 0.5, 0, 1); for (let i = 0; i < 2; i++) { const a = P.a[i], g = i ? 1 : -1, p = c.phase - 0.14, sw = g * Math.cos(p), le = g * Math.cos(p - 0.6), lh = g * Math.cos(p - 1.1); a.w = 0;
      a.sx = -sw * A * (sw > 0 ? 0.92 : 1) + 0.03 + 0.11 * run; a.el = -(0.2 + gs.el * 0.6 + 1.14 * run + 0.12 * spr + (0.5 + 0.5 * le) * (0.24 + 0.1 * run) * w); a.out = 0.045 + 0.085 * run; a.sy = 0.08 * run * sw - 0.16 * run; a.wx = (-0.05 - 0.13 * lh * (1 - run * 0.6)) * w; a.g = 0.32 + 0.3 * run; P.shf[i] = sw * (0.045 + 0.02 * spr) * w; P.shr[i] = -load * g * 0.014 + 0.015 * run; }
    if (c.duck > 0.01) { const u = c.duck; P.p[1] -= 0.05 * u; P.s[0] += 0.3 * u; P.c[0] += 0.12 * u; P.h[0] += 0.1 * u; const a = P.a[0]; a.w = u; a.fr = 1; a.x = 0.5; a.y = 1.0; a.z = 0.3; a.ex = 0.9; a.ey = -0.35; a.ez = 0.35; a.o = u; a.fx = -0.6; a.fy = 0.35; a.fz = 0.4; a.nx = -0.4; a.ny = -0.9; a.nz = 0; a.g = 0.3; }   /* running low under a turning rotor, one hand on the helmet */
    if (cr) { P.p[1] -= 0.27; P.pr[0] += 0.22; P.p[2] -= 0.05; P.s[0] += 0.42; P.look = 0.95; P.h[1] += 0.3 * Math.sin(c.t * 1.1) * (1 - w * 0.6); for (let i = 0; i < 2; i++) { P.f[i][0] += 0.05; P.f[i][3] = Math.max(P.f[i][3], 0.2 * (1 - w)); const a = P.a[i], sw = (i ? 1 : -1) * c1 * w; a.w = 1; a.fr = 0; a.x = 0.12; a.y = -0.42 + 0.04 * sw; a.z = 0.5 + 0.12 * sw; a.ex = 0.8; a.ey = -0.7; a.ez = -0.3; a.o = 1; a.fx = -0.2; a.fy = 0.25; a.fz = 0.9; a.nx = -0.5; a.ny = -0.8; a.nz = 0.1; a.g = 0.35; } }
    const M = c.mode; for (let i = 0; i < 2; i++) { const a = P.a[i]; if (H && H[i] && H[i] !== 'ik') { const K = H[i] === 'sign' ? [-2.5, 0.16, -0.3] : CARRY[H[i]] || CARRY.hold, q = H[i] === 'cane' || H[i] === 'bag' ? 0.5 : 0.16; a.w = 0; a.sx = K[0] + (a.sx - 0.02) * q; a.out = K[1]; a.el = K[2] + 0.05 * Math.cos(c.phase * 2) * w; a.sy = 0; a.wx = 0; a.g = 0.72; } }
    if (M === 'phone') { const a = P.a[1]; a.w = 0; a.sx = -0.42 + 0.02 * c2; a.out = -0.08; a.el = -1.92; a.sy = 0; a.wx = 0; a.g = 0.55; P.h[0] += 0.26; P.look = 0.3; } else if (M === 'film') { const a = P.a[1]; a.w = 0; a.sx = -1.35 + 0.02 * c2; a.out = -0.22; a.el = -0.75; a.sy = 0; a.g = 0.55; }
    else if (M === 'megaphone') { const a = P.a[1]; a.w = 1; a.fr = 0; a.x = -0.3; a.y = 0.27 + 0.01 * c2; a.z = 0.52; a.ex = 0.9; a.ey = -0.8; a.ez = 0; a.o = 1; a.fx = -0.05; a.fy = 0.12; a.fz = 1; a.nx = -1; a.ny = 0; a.nz = 0; a.wx = 0; a.g = 0.8;   /* brought to the mouth */ const b = P.a[0]; if (!H || !H[0]) { b.w = 0; b.sx = -0.35 - 0.3 * Math.max(0, Math.sin(c.t * 2.3)); b.out = 0.3; b.el = -0.7; b.g = 0.2; } P.s[0] += 0.03; }
    /* a foot never moves faster than a leg can swing at this pace: a sudden stop or start becomes one last quick step, not a jump */
    { const F = c.gf || (c.gf = [[0, 0, 0], [0, 0, 0]]), mx = (1.8 + 1.08 * Math.max(gv, v)) / rs / k * Math.min(0.05, dt); for (let i = 0; i < 2; i++) { const f = P.f[i], o = F[i]; if (gt) { const a = f[1] - o[0], b = f[2] - o[1], d = Math.hypot(a, b); if (d > mx) { f[1] = o[0] + a * mx / d; f[2] = o[1] + b * mx / d; } f[3] = o[2] + cl(f[3] - o[2], -20 * dt, 20 * dt); } o[0] = f[1]; o[1] = f[2]; o[2] = f[3]; } c.gvT = c.t; }
    solve(c); c.body.position.y = c.glb.B.hips.position.y - c.glb.hipsRest.y;
  };
  const kfm = (q, a, m, b) => q < 0.4 ? a + (m - a) * sm(q / 0.4) : m + (b - m) * sm((q - 0.4) / 0.6);
  M_.prep = prep; M_.P = P; M_.hands = hands; M_.reset = reset; M_.solve = solve;
  return M_;
})();
