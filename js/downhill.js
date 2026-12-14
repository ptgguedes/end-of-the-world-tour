'use strict';
/* =====================================================================
   PRÓLOGO DO RIO — Downhill: do Pão de Açúcar a Copacabana
   A bike race before the Rio map: from the summit of the Pão de Açúcar down a trail through the Atlantic forest,
   along the Mureta da Urca, through Botafogo and the Túnel Novo, to the finish on the Avenida Atlântica, where the
   Rio map begins. Thiago must cross first; four rivals (two militiamen on motorbikes, two fake-news preachers on
   bikes) race him and drop traps. Ramps, speed and shield tokens, a countdown, a 15 s finish film into the map.
   The course is a ribbon in track coordinates: s (metres along it) and d (metres to the right of its centre line).
   ===================================================================== */
const DOWNHILL = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const sm = x => x * x * (3 - 2 * x), cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const ZN = ['summit', 'forest', 'urca', 'avenue', 'tunnel', 'copa'];
  // the course, piece by piece: [length m, total turn (rad, + = to the left), drop per metre, width m, zone]
  const SEGS = [
    [60, 0, 0.015, 12, 0], [90, -0.5, 0.13, 11, 0], [120, 0.85, 0.17, 10, 0],
    [110, -1.5, 0.2, 8, 1], [90, 1.15, 0.21, 8, 1], [120, -1.35, 0.2, 8, 1], [100, 0.95, 0.19, 8, 1], [90, -0.9, 0.17, 8, 1], [110, 0.6, 0.11, 8.5, 1],
    [150, 0.4, 0.025, 10, 2], [200, -0.45, 0.008, 10, 2], [120, 0.75, 0.008, 10, 2],
    [180, 0, 0.002, 14, 3], [150, -0.55, 0.002, 14, 3],
    [220, 0.25, 0.002, 12, 4],
    [500, 0.18, 0, 14, 5]];
  const END_Y = 2.4, START_S = 12, RUNOUT = 70;
  let C = null;   // the course arrays
  function course() {
    const per = []; SEGS.forEach((g, k) => { for (let m = 0; m < g[0]; m++) per.push([k, (m + 0.5) / g[0]]); });
    const N = per.length + 1, X = new Float32Array(N), Y = new Float32Array(N), Z = new Float32Array(N), H = new Float32Array(N), W = new Float32Array(N), G = new Float32Array(N), K = new Float32Array(N), Zn = new Uint8Array(N);
    const g0 = new Float32Array(N), w0 = new Float32Array(N);
    for (let i = 0; i < N; i++) { const [k] = per[Math.min(i, per.length - 1)]; g0[i] = SEGS[k][2]; w0[i] = SEGS[k][3]; Zn[i] = SEGS[k][4]; }
    const blur = (a, r) => { const o = new Float32Array(a.length); for (let i = 0; i < a.length; i++) { let s = 0, n = 0; for (let j = -r; j <= r; j++) { const q = cl(i + j, 0, a.length - 1); s += a[q]; n++; } o[i] = s / n; } return o; };
    const gS = blur(blur(g0, 18), 18), wS = blur(blur(w0, 12), 12);
    let x = 0, y = 0, z = 0, h = 0;
    for (let i = 0; i < N; i++) { const [k, u] = per[Math.min(i, per.length - 1)], sg = SEGS[k], rate = i < per.length ? sg[1] / sg[0] * Math.PI / 2 * Math.sin(Math.PI * u) : 0;
      X[i] = x; Y[i] = y; Z[i] = z; H[i] = h; G[i] = gS[i]; W[i] = wS[i]; K[i] = rate; h += rate; x += Math.sin(h); z += Math.cos(h); y -= gS[i]; }
    const dy = END_Y - Y[N - 1]; for (let i = 0; i < N; i++) Y[i] += dy;
    const zb = []; let a = 0; SEGS.forEach(g => { if (!zb.length || zb[zb.length - 1][0] !== g[4]) zb.push([g[4], a]); a += g[0]; });   // [zone, first metre]
    const zr = ZN.map((_, z2) => { const i0 = zb.findIndex(q => q[0] === z2); return [zb[i0][1], i0 + 1 < zb.length ? zb[i0 + 1][1] : N - 1]; });
    C = {N, L:N - 1, X, Y, Z, H, W, G, K, Zn, zr, FIN:N - 1 - RUNOUT}; return C; }
  const idx = s => { const i = cl(Math.floor(s), 0, C.N - 2); return [i, cl(s - i, 0, 1)]; };
  const at = (A, s) => { const [i, f] = idx(s); return A[i] + (A[i + 1] - A[i]) * f; };
  const headAt = s => at(C.H, s), widthAt = s => at(C.W, s), gradeAt = s => at(C.G, s), curvAt = s => at(C.K, s), yAt = s => at(C.Y, s);
  const zoneAt = s => C.Zn[cl(Math.round(s), 0, C.N - 1)];
  function P(s, d, yo, out) { const sc = cl(s, 0, C.N - 1), ex = s - sc, [i, f] = idx(sc), h = C.H[i] + (C.H[i + 1] - C.H[i]) * f, x = C.X[i] + (C.X[i + 1] - C.X[i]) * f, z = C.Z[i] + (C.Z[i + 1] - C.Z[i]) * f;   // beyond either end: straight on along the last heading
    return (out || V()).set(x + Math.sin(h) * ex - Math.cos(h) * d, C.Y[i] + (C.Y[i + 1] - C.Y[i]) * f - C.G[i] * ex + (yo || 0), z + Math.cos(h) * ex + Math.sin(h) * d); }   // right of the heading (sin h, cos h) is (-cos h, sin h)
  function zoneW(s, z) { const [a, b] = C.zr[z], f = 24; return cl((s - a + f) / (2 * f), 0, 1) * cl((b - s + f) / (2 * f), 0, 1); }   // a zone's share at s, cross-faded over 48 m at its ends

  // ------------------------------------------------------------------ the run
  let R = null;
  const RIVALS = [{kind:'moto', npc:'militia', trap:'oil', col:0x4a5a35, skill:0.82}, {kind:'moto', npc:'militia', trap:'coco', col:0x6b6b45, skill:0.76},
    {kind:'bike', npc:'preacher', trap:'fake', col:0x1a1a1f, skill:0.8}, {kind:'bike', npc:'preacher', trap:'banana', col:0x5a0f0f, skill:0.72}];
  const TX = (k, o) => { const v = T('downhill.' + k); return o ? fmt(v, o) : v; };
  function racer(kind, c, veh, s, d) { const rig = new THREE.Group(); scene.add(rig); rig.rotation.order = 'YXZ'; rig.add(veh.g); if (c) { rig.add(c.root); c.root.position.y = 0.05; }
    return {kind, c, veh, rig, s, d, v:0, dv:0, vy:0, air:0, rampY:0, crashT:0, slipT:0, boostT:0, shieldT:0, blindT:0, wob:0, wobS:1, steer:0, pedal:0, place:0, fin:false, finT:0, ai:null, hit:{}, lastAir:0}; }
  // ---------------- input
  const GPS = {prev:[]};
  function input(dt) {
    const m = readMove(); let steer = m.ix, pedal = 0.62, brake = 0, hop = false, pause = false;
    if (keys.KeyW || keys.ArrowUp || m.iz > 0.4) pedal = 1; if (keys.KeyS || keys.ArrowDown || m.iz < -0.5) { brake = 1; pedal = 0; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), pr = i => b(i) && !GPS.prev[i];
      const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0; if (rt > 0.2) pedal = Math.max(pedal, 0.62 + rt * 0.38); if (lt > 0.2 || b(1)) { brake = Math.max(brake, lt || 1); pedal = 0; }
      if (pr(0)) hop = true; if (pr(9)) pause = true; GPS.prev = gp.buttons.map(x => x.pressed); }
    if (R.hopKey) { hop = true; R.hopKey = false; }
    return {steer:cl(steer, -1, 1), pedal, brake, hop, pause}; }
  const onKey = e => { if (!R || E.state !== 'downhill') return; if (e.code === 'Space') { R.hopKey = true; e.preventDefault(); }
    if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (R.mode === 'race' || R.mode === 'count') togglePause(); else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; }
    else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };
  const onTap = e => { if (!R || E.state !== 'downhill') return; if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };

  // ---------------- physics, the same for everyone
  const CD = 0.0056, PA = 6.2, VP = 17.5;
  function step(r, dt, k) {
    const W = widthAt(r.s), g = gradeAt(r.s), cu = curvAt(r.s), ground = r.air <= 0 && r.vy <= 0;
    if (r.slideT > 0) { r.slideT -= dt; r.s += r.v * dt; r.air = r.slideH; r.vy = 0; r.dv *= 0.9; if (Math.random() < dt * 30) { P(r.s, r.d, r.slideH, _w); smokePuff(_w.x, _w.y, _w.z, 0.45); }
      if (r.slideT <= 0) { r.vy = 2.4; r.lastAir = R.t; r.kickT = 3; if (r === R.hero) { msg('🪵 ' + TX('logSlide'), 1.8); S('ui_powerup', {vol:0.6}); } } return; }
    if (r.crashT > 0) { r.crashT -= dt * (r.gripT > 0 ? 2 : 1); k = {steer:0, pedal:0, brake:0.25}; }
    let a = 9.8 * g * 0.97 - 0.1 - CD * r.v * r.v;
    const mt = r.mateT > 0; if (ground) { a += k.pedal * PA * (mt ? 1.35 : 1) * Math.max(0, 1 - r.v / (mt ? VP * 1.25 : VP)); a -= k.brake * 8.5; } else a = -CD * r.v * r.v;
    if (r.boostT > 0) { r.boostT -= dt; a += 7.5 * Math.max(0, 1 - r.v / 25.5); }
    if (r.kickT > 0) { r.kickT -= dt; a += 3.4 * Math.max(0, 1 - r.v / 22); } if (r.mateT > 0) r.mateT -= dt; if (r.gripT > 0) r.gripT -= dt;
    r.v = cl(r.v + a * dt, 0, 26.5); r.pedal = ground ? k.pedal * (r.boostT > 0 ? 1.4 : 1) : 0;
    let st = k.steer; if (r.slipT > 0) { r.slipT -= dt; st = st * 0.35 + Math.sin(R.t * 9 + r.wobS) * 0.9; }
    const rate = ground ? (5.2 + r.v * 0.2) * (r.gripT > 0 ? 1.2 : 1) : 2.4; r.dv = mix(r.dv, st * rate, 1 - Math.exp(-dt * 7));
    r.d += (r.dv + cu * r.v * r.v * 0.11 * (ground ? 1 : 0.4)) * dt;
    const lim = W / 2 - 0.55; if (Math.abs(r.d) > lim) { r.d = Math.sign(r.d) * lim; r.v *= 1 - 1.4 * dt; r.dv *= 0.3; if (r === R.hero && R.t - (R.scrT || 0) > 0.5) { R.scrT = R.t; E.cam.shake = Math.max(E.cam.shake || 0, 0.12); sfx(120, 0.1, 'sawtooth', 0.03, 80); } }
    const s0 = r.s; r.s += r.v * dt;
    // ramps: up the wedge, off the lip into the air
    r.rampY = 0; for (const q of R.ramps) { if (r.s < q.s0 - 1 || s0 > q.s1 + 1 || Math.abs(r.d - q.d) > q.w / 2) continue;
      if (r.air <= 0 && r.s >= q.s0 && r.s < q.s1) r.rampY = (r.s - q.s0) / (q.s1 - q.s0) * q.h;
      if (r.air <= 0 && s0 < q.s1 && r.s >= q.s1) { r.air = q.h; r.vy = 1.6 + Math.min(r.v, 22) * q.k; r.lastAir = R.t; r.ramped = true; if (r === R.hero) S('char_jump'); } }
    if (k.hop && ground && r.crashT <= 0 && r.rampY === 0) { r.air = 0.01; r.vy = 4.6; r.lastAir = R.t; if (r === R.hero) S('char_jump') || sfx(300, 0.08, 'triangle', 0.03, 380); }
    if (r.air > 0 || r.vy > 0) { r.vy -= 21 * dt; r.air += r.vy * dt;
      if (r.air <= 0) { const t = R.t - r.lastAir, me = r === R.hero; r.air = 0; r.vy = 0;
        if (r.ramped) { r.ramped = false; if (t > 0.5 && Math.abs(r.dv) < 3.2 && r.crashT <= 0) { r.kickT = 5; if (me) { msg('🚀 ' + TX('perfect'), 1.8); S('ui_powerup', {vol:0.6}); } } else if (me) { r.v *= 0.9; msg('😬 ' + TX('badLand'), 1.3); } }
        if (t > 0.35) { P(r.s, r.d, 0.1, _w); for (let i = 0; i < 4; i++) smokePuff(_w.x, _w.y, _w.z, zoneAt(r.s) === 1 ? 0.5 : 0.7); }
        if (me) { E.cam.shake = Math.max(E.cam.shake || 0, Math.min(0.25, t * 0.2)); sfx(90, 0.12, 'square', 0.04, 60); } } }
    r.wob = Math.max(0, r.wob - dt * 1.6);
  }
  // ---------------- what is on the course
  function hitTest(r) {
    if (r.fin) return; const near = (o, len, wid) => Math.abs(r.s - o.s) < len + 0.55 && Math.abs(r.d - o.d) < wid + 0.32;
    for (const o of R.obst) { if (o.gone || !near(o, o.len, o.r)) continue; if (r.hit[o.id] && R.t - r.hit[o.id] < 2.5) continue;
      if (o.log && r.air > 0.18 && r.slideT <= 0) { r.hit[o.id] = R.t; r.slideT = 0.42; r.slideH = o.h + 0.04; r.vy = 0; S('tool_sign_fall', {vol:r === R.hero ? 0.45 : 0.15}); continue; }   // over the log: the bike grinds along it, then shoots off
      if (r.air > o.h) continue; r.hit[o.id] = R.t; bump(r, o.soft ? 'soft' : 'crash', o); }
    for (const q of R.traps) { if (q.gone || !near(q, q.r, q.r) || r.air > q.h || (q.owner === r && q.t < 2)) continue; if (r.hit['t' + q.id]) continue; r.hit['t' + q.id] = R.t; bump(r, q.kind, q); }
    for (const p of R.pick) { if (p.taken || !near(p, 1.0, 1.1) || (p.high ? r.air < 0.9 : r.air > 1.8)) continue; if (r !== R.hero && p.kind !== 'boost') continue;
      p.taken = true; p.back = 24; p.sp.visible = p.ring.visible = false; if (r === R.hero) take(p.kind); else r.boostT = 2.6; }
    if (r === R.hero) for (const b of R.pads) if (near(b, b.len, b.w / 2) && r.air <= 0 && r.boostT < 0.6) { r.boostT = 1.4; S('ui_powerup', {vol:0.5}); }
  }
  function bump(r, kind, o) {
    const me = r === R.hero;
    if (r.shieldT > 0 && kind !== 'soft') { r.shieldT = 0; if (o && o.mesh) knock(o); if (me) { msg('🛡️ ' + TX('shieldBlock'), 1.6); S('tool_water_hit', {vol:0.6}) || sfx(660, 0.15, 'triangle', 0.05, 990); } return; }
    if (r.gripT > 0 && (kind === 'oil' || kind === 'banana')) { if (me) msg('🥥 ' + TX('gripSave'), 1.4); return; }
    if (kind === 'soft') { r.v *= 0.72; if (me) { msg((o && o.say) || ('🐒 ' + TX('saguis')), 1.6); sfx(520, 0.08, 'triangle', 0.03, 700); } if (o && o.flee) o.flee(); return; }
    if (kind === 'oil') { r.slipT = 1.7; r.v *= 0.8; if (!me && Math.abs(r.s - R.hero.s) < 60 && R.t - (R.rcT || -9) > 2.5) { R.rcT = R.t; msg('🛢️ ' + TX('rivalSlip', {n:TX('rivals')[r.idx]}), 1.6); } if (me) { msg('🛢️ ' + TX('oil'), 1.8); sfx(180, 0.3, 'sawtooth', 0.03, 120); } return; }
    if (kind === 'fake') { r.v *= 0.86; if (me) { r.blindT = 2.4; papers(); msg('📰 ' + TX('fake'), 2.0); S('tool_sign_fall', {vol:0.5}); } return; }
    r.crashT = kind === 'banana' ? 0.85 : 1.1; r.v *= kind === 'banana' ? 0.5 : 0.35; r.wob = 1; r.wobS = Math.random() * 6; r.dv = 0;
    if (o && o.mesh && kind !== 'banana') knock(o);
    r.fallS = Math.random() < 0.5 ? -1 : 1; P(r.s, r.d, 0.2, _w); for (let i = 0; i < 6; i++) smokePuff(_w.x, _w.y, _w.z, 0.6);
    if (!me && Math.abs(r.s - R.hero.s) < 60 && R.t - (R.rcT || -9) > 2.5) { R.rcT = R.t; msg('💥 ' + TX(o && o.owner === r ? 'rivalOwn' : 'rivalCrash', {n:TX('rivals')[r.idx]}), 1.8); }
    if (me) { E.cam.shake = 0.38; S('char_hurt') || sfx(140, 0.25, 'square', 0.06, 70); msg((kind === 'banana' ? '🍌 ' + TX('banana') : kind === 'coco' ? '🥥 ' + TX('coco') : '💥 ' + TX('crash')), 1.6); R.crashes++; }
  }
  function knock(o) { o.gone = true; o.knockT = 0; R.flying.push(o); }
  function take(kind) { const h = R.hero; S('ui_powerup') || sfx(880, 0.09, 'triangle', 0.05, 1320);
    if (kind === 'boost') { h.boostT = 3.2; msg('⚡ ' + TX('boost'), 1.6); } else if (kind === 'shield') { h.shieldT = 12; msg('🛡️ ' + TX('shield'), 1.8); }
    else if (kind === 'mate') { h.mateT = 9; msg('🧉 ' + TX('mate'), 1.8); } else if (kind === 'coco') { h.gripT = 10; h.crashT = Math.min(h.crashT, 0.15); h.slipT = 0; msg('🥥 ' + TX('cocoPw'), 1.8); } else if (kind === 'mega') mega(); }
  function mega() {   // the megaphone of truth: a shout that knocks the rivals just ahead off their line and sweeps their traps off the road
    const h = R.hero; let n = 0; S('tool_megaphone', {vol:0.9}) || sfx(220, 0.4, 'sawtooth', 0.06, 440);
    for (const r of R.rivals) if (r.s > h.s - 3 && r.s < h.s + 55 && !r.fin) { r.crashT = 0.8; r.v *= 0.7; r.wob = 1; r.fallS = r.d > h.d ? 1 : -1; n++; }
    for (const q of R.traps) if (!q.gone && q.s > h.s - 2 && q.s < h.s + 80) { q.gone = true; scene.remove(q.mesh); P(q.s, q.d, 0.3, _w); smokePuff(_w.x, _w.y, _w.z, 0.8); }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 40), new THREE.MeshBasicMaterial({color:0xffc040, transparent:true, opacity:0.8, blending:THREE.AdditiveBlending, depthWrite:false}));
    ring.rotation.x = Math.PI / 2; P(h.s, h.d, 1.1, ring.position); scene.add(ring); R.fx.push({m:ring, t:0, life:0.9, grow:26});
    msg('📣 ' + (n ? TX('megaMsg', {n}) : TX('megaSweep')), 2); E.cam.shake = 0.2; }
  // ---------------- the rivals: a lane free of hazards, a speed that keeps the race close, traps behind them when the hero is near
  function aiCtrl(r, dt) {
    const h = R.hero, gap = r.s - h.s, A = r.ai, dk = E.diff === 'hard' ? 0.05 : E.diff === 'easy' ? -0.07 : 0;
    let m = 0.94 + r.skill * 0.08 + dk; if (gap > 40) m *= 0.9; else if (gap > 18) m *= 0.96; else if (gap < -110) m *= 1.28; else if (gap < -60) m *= 1.19; else if (gap < -30) m *= 1.1; else if (gap < -12) m *= 1.04;
    if (C.FIN - r.s < 380 && gap > -25) m *= 1.025;
    const vT = cl((13.8 + gradeAt(r.s) * 40) * m, 9.5, 22);
    A.lt -= dt; if (A.lt <= 0) { A.lt = 0.22; A.lane = lane(r); }
    let steer = cl((A.lane - r.d) * 0.9, -1, 1), hop = false;
    if (r.kind === 'moto' && Math.abs(gap) < 2.4 && Math.abs(r.d - h.d) < 2.6 && A.ram <= 0 && !h.fin) { steer = cl((h.d - r.d) * 1.6, -1, 1);
      if (Math.abs(r.d - h.d) < 1.0 && Math.abs(gap) < 1.5) { A.ram = rand(6, 9); if (h.shieldT > 0) { h.shieldT = 0; r.wob = 1; r.v *= 0.8; msg('🛡️ ' + TX('shieldBlock'), 1.5); } else { h.d += Math.sign(h.d - r.d || 1) * 1.3; h.v *= 0.86; h.wob = 0.8; E.cam.shake = 0.3; msg('🏍️ ' + TX('ram'), 1.5); sfx(110, 0.2, 'square', 0.05, 70); } } }
    A.ram -= dt; A.trap -= dt;
    for (const o of R.obst) if (!o.gone && o.h < 0.6 && o.s > r.s + 1 && o.s < r.s + 4.5 && Math.abs(o.d - r.d) < o.r + 0.5 && !A.miss[o.id]) hop = true;
    if (gap > 5 && gap < 48 && A.trap <= 0 && !r.fin && R.mode === 'race') { A.trap = rand(7, 11) * (E.diff === 'easy' ? 1.4 : E.diff === 'hard' ? 0.8 : 1); drop(r); }
    return {steer, pedal:r.v < vT ? 1 : 0.2, brake:r.v > vT + 2.5 ? 0.45 : 0, hop}; }
  function lane(r) { const W = widthAt(r.s), A = r.ai, c = [-0.36, -0.18, 0, 0.18, 0.36].map(f => f * W); let best = r.d, bc = 1e9;
    for (const d of c) { let cost = Math.abs(d - r.d) * 0.25;
      for (const o of R.obst) { if (o.gone || o.s < r.s + 2 || o.s > r.s + 34) continue; if (A.miss[o.id] === undefined) A.miss[o.id] = Math.random() < 0.2 * (1.45 - r.skill); if (A.miss[o.id]) continue; if (Math.abs(o.d - d) < o.r + 0.9) cost += 12; }
      for (const q of R.traps) { if (q.gone || q.owner === r || q.s < r.s + 2 || q.s > r.s + 30 || Math.abs(q.d - d) > q.r + 0.8) continue; if (A.miss['t' + q.id] === undefined) A.miss['t' + q.id] = Math.random() < 0.28; if (!A.miss['t' + q.id]) cost += 8; }
      for (const q of R.ramps) if (q.s0 > r.s + 3 && q.s0 < r.s + 30 && Math.abs(q.d - d) < q.w / 2 - 0.3) cost -= 1.5;
      if (cost < bc) { bc = cost; best = d; } }
    return best; }
  // ---------------- traps the rivals drop
  let TID = 0;
  function drop(r) {
    const kind = r.trap, W = widthAt(r.s), ground = yAt(r.s);
    const add = (q) => { q.id = ++TID; q.owner = r; q.t = 0; R.traps.push(q); scene.add(q.mesh); return q; };
    if (kind === 'oil') { const q = add({kind, s:r.s - 2.5, d:r.d, r:1.55, h:0.3, life:26, mesh:TM.oil()}); P(q.s, q.d, 0.035, q.mesh.position); q.mesh.rotation.y = headAt(q.s); }
    else if (kind === 'banana') { for (let i = 0; i < 3; i++) { const q = add({kind, s:r.s - 2 - i * 1.2, d:cl(r.d + (i - 1) * 1.4, -W / 2 + 0.8, W / 2 - 0.8), r:0.42, h:0.3, life:30, mesh:TM.banana()}); P(q.s, q.d, 0.04, q.mesh.position); q.mesh.rotation.y = Math.random() * 6; } }
    else if (kind === 'coco') { for (let i = 0; i < 3; i++) { const q = add({kind, s:r.s - 1.5, d:cl(r.d + (i - 1) * 1.6, -W / 2 + 0.7, W / 2 - 0.7), r:0.4, h:0.45, life:7, vs:-(4.5 + i), vd:(i - 1) * 0.5, mesh:TM.coco()}); } S('ball_kick', {vol:0.5}); }
    else if (kind === 'fake') { const q = add({kind, s:r.s - 3, d:r.d, r:2.3, h:3, life:6.5, mesh:TM.cloud()}); P(q.s, q.d, 0, q.mesh.position); }
    if (Math.abs(r.s - R.hero.s) < 60 && R.t - (R.taunt || 0) > 9) { R.taunt = R.t; msg(TX('rivalTrap', {n:TX('rivals')[r.idx], t:TX('trapName')[kind]}), 2.0); }
  }
  // trap and token models (shared geometry, built once per run)
  const TM = {};
  function trapModels() {
    const oilM = new THREE.MeshStandardMaterial({color:0x140c10, roughness:0.05, metalness:0.6, transparent:true, opacity:0.92, polygonOffset:true, polygonOffsetFactor:-3}), oilG = new THREE.CircleGeometry(1.6, 28);
    { const p = oilG.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 0.8 + 0.2 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7); p.setXY(i, p.getX(i) * k, p.getY(i) * k * 0.75); } oilG.rotateX(-Math.PI / 2); }
    TM.oil = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(oilG, oilM)); const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0x8a6ac8, transparent:true, opacity:0.35, blending:THREE.AdditiveBlending, depthWrite:false})); sh.position.set(0.3, 0.01, -0.2); sh.scale.set(1.4, 1, 0.6); g.add(sh); return g; };
    const ban = PROP.B(); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; ban.sph(0.16, Math.cos(a) * 0.15, 0.03, Math.sin(a) * 0.15, 0xf0d040, 1.4, 0.25, 0.55, 8, 4); } ban.sph(0.07, 0, 0.05, 0, 0xe8c838, 1, 0.9, 1, 8, 6); ban.cyl(0.02, 0.02, 0.06, 5, 0, 0.1, 0, 0x5a4020);
    const banG = ban.build(), vm = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.6}); TM.banana = () => { const m = new THREE.Mesh(banG, vm); m.castShadow = true; return m; };
    const coG = new THREE.SphereGeometry(0.24, 14, 10), coM = toon(0x6aa030, {roughness:0.6}); TM.coco = () => { const g = new THREE.Group(), m = new THREE.Mesh(coG, coM); m.scale.set(1, 1.15, 1); m.castShadow = true; g.add(m); const t = mesh(CG.cyl, toon(0x8a9a40), m, 0, 0.24, 0); t.scale.set(0.05, 0.05, 0.05); return g; };
    const ppr = canvasTex(64, 80, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6001c'; g.fillRect(4, 6, w - 8, 14); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('FAKE', w / 2, 17); g.fillStyle = '#555'; for (let y = 26; y < h - 4; y += 6) g.fillRect(6, y, w - 12 - (y % 18), 2); });
    const pM = new THREE.MeshBasicMaterial({map:ppr, side:THREE.DoubleSide}), pG = new THREE.PlaneGeometry(0.34, 0.42);
    TM.cloud = () => { const g = new THREE.Group(); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(pG, pM); m.userData.a = Math.random() * 6; m.userData.r = 0.4 + Math.random() * 2.1; m.userData.y = 0.3 + Math.random() * 2.4; m.userData.w = 1 + Math.random() * 2; g.add(m); } g.userData.papers = true; return g; };
    // tokens: the same look as the map's power-ups, a bowl of açaí for speed, a fact-check shield
    const tok = (icon, c) => canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); const gr = g.createRadialGradient(64, 64, 20, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.62, c); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill();
      g.fillStyle = 'rgba(16,18,26,.82)'; g.beginPath(); g.arc(64, 64, 40, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 4; g.stroke(); g.font = '46px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(icon, 64, 68); });
    TM.tok = {boost:[tok('⚡', '#b06aff'), '#b06aff'], shield:[tok('🛡️', '#3ae08a'), '#3ae08a'], mega:[tok('📣', '#ffb020'), '#ffb020'], coco:[tok('🥥', '#7ad06a'), '#7ad06a'], mate:[tok('🧉', '#e8c040'), '#e8c040']};
    TM.bubble = new THREE.MeshBasicMaterial({color:0x5affb0, transparent:true, opacity:0.12, blending:THREE.AdditiveBlending, depthWrite:false});
  }
  function token(kind, s, d, high) { const [t, c] = TM.tok[kind], sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false})); sp.scale.set(1.3, 1.3, 1);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 24), new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:0.75, depthWrite:false, side:THREE.DoubleSide})); ring.rotation.x = -Math.PI / 2;
    const y = high ? 3.0 : 1.3; if (high) { sp.scale.set(1.6, 1.6, 1); ring.rotation.x = 0; ring.scale.setScalar(1.6); }
    P(s, d, y, sp.position); P(s, d, high ? y : 0.06, ring.position); if (high) ring.rotation.y = headAt(s); scene.add(sp, ring); R.pick.push({kind, s, d, sp, ring, y, high, t:Math.random() * 6, taken:false, back:0}); }

  // ---------------- HUD
  function hud() {
    const K = CINE._k; R.was = K.hideHud();
    const el = document.createElement('div'); el.id = 'dhUI'; document.body.appendChild(el);
    el.style.cssText = 'position:fixed;inset:0;z-index:24;pointer-events:none;color:#fff;font-family:Inter,system-ui,sans-serif;overflow:hidden';
    el.innerHTML = `<style>#dhUI .bx{background:rgba(10,14,24,.72);border-radius:10px;padding:6px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3)}
      #dhUI .big{font:800 clamp(28px,5vw,54px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.04em}
      #dhMsg{transition:opacity .25s,transform .25s} #dhPapers span{position:absolute;font-size:clamp(40px,7vw,86px);animation:dhP 2.4s ease-out forwards}
      @keyframes dhP{0%{transform:translateY(-30vh) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(80vh) rotate(260deg);opacity:0}}
      @keyframes dhPulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.12)}}</style>
      <div id="dhSpeedL" style="position:absolute;inset:0;opacity:0;transition:opacity .3s;background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(255,255,255,.0) 0deg 7deg,rgba(255,255,255,.16) 7deg 8deg);-webkit-mask:radial-gradient(circle at 50% 52%,transparent 32%,#000 75%);mask:radial-gradient(circle at 50% 52%,transparent 32%,#000 75%)"></div>
      <div id="dhTop" style="position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(62vw,640px)">
        <div id="dhZone" style="text-align:center;font:700 clamp(12px,1.5vw,15px) Oswald,sans-serif;letter-spacing:.16em;text-shadow:0 2px 6px rgba(0,0,0,.6);margin-bottom:6px"></div>
        <div style="position:relative;height:10px;border-radius:6px;background:rgba(10,14,24,.6);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)"><div id="dhBar" style="position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#00a651,#ffd400)"></div><div id="dhDots"></div>
          <div style="position:absolute;right:-6px;top:-7px;font-size:18px">🏁</div></div></div>
      <div class="bx" style="position:absolute;left:16px;top:14px;text-align:center;min-width:74px"><div id="dhPos" class="big">–</div><div style="font:600 11px Inter;opacity:.8;letter-spacing:.12em">${esc(TX('place'))}</div></div>
      <div class="bx" style="position:absolute;right:16px;top:14px;text-align:right"><div id="dhTime" style="font:700 24px Oswald,sans-serif">0:00.0</div><div id="dhBest" style="font:600 11px Inter;opacity:.75"></div></div>
      <div class="bx" style="position:absolute;left:16px;bottom:18px;display:flex;gap:12px;align-items:baseline"><div id="dhSpd" class="big" style="font-size:clamp(24px,3.8vw,40px)">0</div><div style="font:600 12px Inter;opacity:.8">km/h</div><div id="dhFx" style="font:700 15px Inter"></div></div>
      <div id="dhMsg" style="position:absolute;left:50%;top:24%;transform:translateX(-50%);opacity:0;font:800 clamp(18px,2.8vw,30px) Oswald,sans-serif;letter-spacing:.04em;text-shadow:0 3px 14px rgba(0,0,0,.65);text-align:center;white-space:nowrap"></div>
      <div id="dhCount" class="big" style="position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:clamp(70px,14vw,170px);text-shadow:0 6px 30px rgba(0,0,0,.6);opacity:0"></div>
      <div id="dhPapers" style="position:absolute;inset:0"></div>
      <div id="dhCard" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,620px);text-align:center;opacity:0;transition:opacity .5s">
        <div style="font:700 clamp(12px,1.6vw,16px) Inter;letter-spacing:.3em;color:#ffd400">${esc(TX('kicker'))}</div>
        <div class="big" style="font-size:clamp(30px,5.6vw,64px);margin:8px 0 6px;text-shadow:0 4px 22px rgba(0,0,0,.6)">${esc(TX('title'))}</div>
        <div style="font:600 clamp(13px,1.7vw,17px)/1.45 Inter;text-shadow:0 2px 10px rgba(0,0,0,.8)">${esc(TX('goal'))}</div>
        <div class="bx" style="display:inline-block;margin-top:14px;font:600 clamp(12px,1.5vw,14px)/1.6 Inter;text-align:left">${(isTouch ? TX('ctlTouch') : GP.connected ? TX('ctlPad') : TX('ctlKeys')).map(s => '• ' + esc(s)).join('<br>')}</div>
        <div style="margin-top:12px;font:600 13px Inter;opacity:.8">${esc(TX('legend'))}</div></div>
      <div id="dhBanner" style="position:absolute;left:0;right:0;top:30%;text-align:center;opacity:0;transition:opacity .6s"><div id="dhBanA" class="big" style="font-size:clamp(40px,8vw,96px);color:#ffd400;text-shadow:0 6px 30px rgba(0,0,0,.55)"></div><div id="dhBanB" style="font:700 clamp(15px,2.1vw,24px)/1.4 Inter;margin:10px auto 0;max-width:min(86vw,900px);text-shadow:0 3px 14px rgba(0,0,0,.8)"></div><div id="dhBanC" style="font:600 clamp(12px,1.5vw,16px) Inter;margin-top:8px;opacity:.85;text-shadow:0 2px 10px rgba(0,0,0,.8)"></div></div>
      <div id="dhTitle" style="position:absolute;left:0;right:0;top:20%;text-align:center;opacity:0;transition:opacity 1s"><div style="font:700 clamp(12px,1.6vw,16px) Inter;letter-spacing:.35em;color:#ffd400">${esc(TX('kicker'))}</div><div class="big" style="font-size:clamp(34px,6.5vw,76px);margin-top:8px;text-shadow:0 5px 26px rgba(0,0,0,.6)">${esc(TX('introTitle'))}</div><div style="font:600 clamp(13px,1.8vw,19px) Inter;margin-top:6px;letter-spacing:.12em;text-shadow:0 2px 12px rgba(0,0,0,.8)">${esc(TX('introSub'))}</div></div>
      <div id="dhPhone" style="position:absolute;right:6vw;top:18%;width:min(36vw,330px);opacity:0;transform:translateY(-16px);transition:opacity .4s,transform .4s;background:rgba(250,250,252,.96);color:#14161c;border-radius:18px;padding:12px 14px;box-shadow:0 14px 40px rgba(0,0,0,.45)">
        <div style="display:flex;align-items:center;gap:8px;font:700 12px Inter;color:#666"><span style="background:#00a651;color:#fff;border-radius:6px;padding:2px 6px">💬</span>${esc(TX('phoneApp'))}<span style="margin-left:auto;font-weight:600">${esc(TX('phoneNow'))}</span></div>
        <div style="font:700 15px Inter;margin-top:8px">${esc(TX('phoneTitle'))}</div><div style="font:500 14px/1.4 Inter;margin-top:4px">${esc(TX('phoneMsg'))}</div></div>
      <div style="position:absolute;left:0;right:0;bottom:12vh;display:flex;justify-content:center"><div id="dhLine" style="display:none;background:rgba(10,14,24,.82);max-width:min(84vw,860px);padding:10px 18px;border-radius:8px;font:600 clamp(14px,2vw,20px)/1.42 Inter;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3)"></div></div>
      <div id="dhFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .6s"></div>
      <div id="dhSkip" style="position:absolute;right:18px;bottom:16px;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.45);font:600 13px system-ui,sans-serif;display:none">⏭ ${esc(T('ui.skipCine'))}</div>`;
    const dots = el.querySelector('#dhDots'); R.dots = R.all.map((r, i) => { const d = document.createElement('i'); d.style.cssText = `position:absolute;top:-4px;width:${i ? 12 : 16}px;height:${i ? 12 : 16}px;margin-left:${i ? -6 : -8}px;border-radius:50%;border:2px solid #fff;background:${i ? '#e0303a' : '#00c060'};${i ? '' : 'z-index:2;'}box-shadow:0 1px 6px rgba(0,0,0,.5)`; if (!i) d.style.top = '-5px'; dots.appendChild(d); return d; });
    R.ui = el;
    if (isTouch) { const tch = $('touch'); tch.classList.remove('hidden'); ['tTalk', 'tCrouch', 'tSprint', 'tUse', 'tFire', 'tMega', 'tPhone', 'tCam'].forEach(i => $(i) && $(i).classList.add('hidden')); ['tJump', 'tPause'].forEach(i => $(i) && $(i).classList.remove('hidden'));
      R.tJ = e => { R.hopKey = true; e.stopPropagation(); }; R.tP = e => { if (R.mode === 'race' || R.mode === 'count') togglePause(); e.stopPropagation(); }; $('tJump').addEventListener('pointerdown', R.tJ); $('tPause').addEventListener('pointerdown', R.tP, true); }
  }
  function msg(t, sec) { if (!R || !R.ui) return; const m = $('dhMsg'); m.textContent = t; m.style.opacity = 1; m.style.transform = 'translateX(-50%) scale(1.08)'; setTimeout(() => m && (m.style.transform = 'translateX(-50%) scale(1)'), 120); R.msgT = sec || 1.6; }
  function papers() { const p = $('dhPapers'); if (!p) return; p.innerHTML = ''; for (let i = 0; i < 9; i++) { const s = document.createElement('span'); s.textContent = '📰'; s.style.left = (5 + Math.random() * 85) + '%'; s.style.top = (Math.random() * 40) + '%'; s.style.animationDelay = (Math.random() * 0.5) + 's'; p.appendChild(s); } }
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + Math.floor(t * 10 % 10);
  function hudTick(dt) {
    const h = R.hero; if (R.msgT > 0) { R.msgT -= dt; if (R.msgT <= 0) $('dhMsg').style.opacity = 0; }
    const order = R.all.slice().sort((a, b) => (b.fin ? 1e6 - b.finT * 10 : b.s) - (a.fin ? 1e6 - a.finT * 10 : a.s)); const pl = order.indexOf(h) + 1;
    if (pl !== R.shownPl) { if (R.shownPl && R.mode === 'race') { if (pl < R.shownPl) { msg('⬆ ' + TX('overtake'), 1.1); S('veh_bike_bell', {vol:0.6}); } } R.shownPl = pl; $('dhPos').innerHTML = pl + '<span style="font-size:.5em">º/' + R.all.length + '</span>'; $('dhPos').style.color = pl === 1 ? '#ffd400' : '#fff'; }
    $('dhTime').textContent = clock(Math.max(0, R.t)); $('dhSpd').textContent = Math.round(h.v * 3.6);
    $('dhBar').style.width = (cl(h.s / C.FIN, 0, 1) * 100).toFixed(1) + '%';
    R.all.forEach((r, i) => { R.dots[i].style.left = (cl(r.s / C.FIN, 0, 1) * 100).toFixed(2) + '%'; });
    const fx = []; if (h.boostT > 0) fx.push('⚡ ' + h.boostT.toFixed(1)); if (h.kickT > 0) fx.push('🚀 ' + h.kickT.toFixed(1)); if (h.mateT > 0) fx.push('🧉 ' + Math.ceil(h.mateT)); if (h.gripT > 0) fx.push('🥥 ' + Math.ceil(h.gripT)); if (h.shieldT > 0) fx.push('🛡️ ' + Math.ceil(h.shieldT)); $('dhFx').textContent = fx.join('  ');
    $('dhSpeedL').style.opacity = h.boostT > 0 ? 1 : h.kickT > 0 ? 0.7 : cl((h.v - 17) / 12, 0, 0.5);
    const z = zoneAt(h.s); if (z !== R.zone) { R.zone = z; $('dhZone').textContent = TX('zones')[z].toUpperCase(); if (R.mode === 'race' && R.t > 1) msg('📍 ' + TX('zones')[z], 1.8); }
  }

  // ---------------- poses: bike, rider, the camera
  const _v = V(), _w = V(), _ik = V();
  function pose(r, dt) {
    const air = r.air + r.rampY; P(r.s, r.d, air, r.rig.position);
    const h = headAt(r.s), g = gradeAt(r.s), yaw = h - Math.atan2(r.dv, Math.max(4, r.v)) * 0.85 + (r.slideT > 0 ? 0.6 : 0);
    const pitch = r.air > 0 ? cl(Math.atan(g) - Math.atan2(r.vy, Math.max(6, r.v)) * 0.7, -0.5, 0.6) : (r.rampY > 0 ? Math.atan(g) - 0.32 : Math.atan(g));
    const bank = cl(r.dv * 0.055 - curvAt(r.s) * r.v * r.v * 0.012, -0.42, 0.42) + Math.sin(R.T * 22 + r.wobS) * 0.28 * r.wob + (r.crashT > 0 ? (r.fallS || 1) * Math.min(1, r.crashT * 1.8) * 0.8 : 0) + (r.slideT > 0 ? -0.3 : 0);
    r.rig.rotation.set(mix(r.rig.rotation.x, pitch, 1 - Math.exp(-dt * 10)), yaw, mix(r.rig.rotation.z, bank, 1 - Math.exp(-dt * 8)));
    const v = r.veh; for (const w of v.wheels) w.rotation.x += Math.min(0.5, r.v * dt / (w.userData.r || 0.34)); for (const f of v.front || []) f.rotation.y = cl(-r.dv * 0.06, -0.4, 0.4);
    if (r.shield) { r.shield.visible = r.shieldT > 0; if (r.shieldT > 0) { const k = 1 + Math.sin(R.T * 6) * 0.04; r.shield.scale.set(0.95 * k, 1.2 * k, 1.35 * k); r.shield.material.opacity = r.shieldT < 2.5 ? (Math.sin(R.T * 18) > 0 ? 0.2 : 0.05) : 0.16; } }
    if (r.flame) { r.flame.visible = r.boostT > 0 || r.kickT > 0; r.flame.material.color.setHex(r.boostT > 0 ? 0xb070ff : 0xff8a30); if (r.flame.visible) r.flame.scale.set(1, 1, 0.8 + Math.random() * 0.6); }
    const c = r.c; if (!c || r.off) return;
    if (r === R.hero && E.riderScale && !r.scaled && c.glb) { r.scaled = true; v.g.scale.setScalar(E.riderScale); }
    r.rig.updateMatrixWorld(true);
    if (r.kind !== 'moto') { const cr = v.g.userData.crank; if (cr) { cr.rotation.x += r.v * dt * 0.9 * (r.pedal > 0.1 ? 1 : 0.15); cr.updateWorldMatrix(true, false);
        c.pedal = cr.rotation.x; c.pedalPts = c.pedalPts || [V(), V()]; c.pedalPts[0].set(-0.11, -0.16, 0).applyMatrix4(cr.matrixWorld); c.pedalPts[1].set(0.11, 0.16, 0).applyMatrix4(cr.matrixWorld);
        const bm = cr.parent.matrixWorld; c.seatPt = (c.seatPt || V()).set(0, 0.995, -0.235).applyMatrix4(bm); c.gripPts = c.gripPts || [V(), V()]; c.gripPts[0].set(-0.235, 1.025, 0.395).applyMatrix4(bm); c.gripPts[1].set(0.235, 1.025, 0.395).applyMatrix4(bm); } }
    else { const M = v.g.matrixWorld; c.pedal = 0; c.pedalPts = c.pedalPts || [V(), V()]; c.pedalPts[0].set(-0.2, 0.36, -0.1).applyMatrix4(M); c.pedalPts[1].set(0.2, 0.36, -0.1).applyMatrix4(M);
      c.seatPt = (c.seatPt || V()).set(0, 1.02, -0.32).applyMatrix4(M); c.gripPts = c.gripPts || [V(), V()]; c.gripPts[0].set(-0.33, 1.12, 0.42).applyMatrix4(M); c.gripPts[1].set(0.33, 1.12, 0.42).applyMatrix4(M); }
    animChar(c, dt, 0, 'ride');
  }
  const camP = V(), camL = V();
  function chase(dt, snap) {
    const h = R.hero, tun = zoneAt(h.s) === 4, back = 5.6 + h.v * 0.1, up = (tun ? 2.0 : 2.5) + h.air * 0.35;
    P(Math.max(0, h.s - back), h.d * 0.55, up + Math.max(0, yAt(Math.max(0, h.s - back)) < yAt(h.s) ? 0 : 0), _v); _v.y = Math.max(_v.y, yAt(h.s) + up - 0.6);
    P(h.s + 7, h.d * 0.75, 1.0 + h.air * 0.5 + h.rampY, _w);
    const k = snap ? 1 : 1 - Math.exp(-dt * 7); camP.lerp(_v, k); camL.lerp(_w, snap ? 1 : 1 - Math.exp(-dt * 10));
    camera.position.copy(camP); camera.lookAt(camL);
    const fov = 60 + cl((h.v - 9) * 0.75, 0, 13) + (h.boostT > 0 ? 6 : h.kickT > 0 ? 3 : 0); camera.fov = mix(camera.fov, fov, 1 - Math.exp(-dt * 4)); camera.near = 0.1; camera.updateProjectionMatrix();
  }
  // ---------------- the moving bits of the course
  function entities(dt) {
    for (const p of R.pick) { if (p.taken) { if (p.back > 0 && (p.back -= dt) <= 0) { p.taken = false; p.sp.visible = p.ring.visible = true; } continue; } p.t += dt; P(p.s, p.d, p.y + Math.sin(p.t * 2.4) * 0.14, p.sp.position); p.ring.scale.setScalar((p.high ? 1.6 : 1) * (1 + Math.sin(p.t * 3) * 0.12)); }
    for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; const k = f.t / f.life; f.m.scale.setScalar(1 + k * f.grow); f.m.material.opacity = 0.8 * (1 - k); if (k >= 1) { scene.remove(f.m); R.fx.splice(i, 1); } }
    for (const r of R.all) if (r.air <= 0 && r.v > 7 && zoneAt(r.s) === 1 && Math.random() < dt * 7) { P(r.s - 0.8, r.d, 0.1, _w); smokePuff(_w.x, _w.y, _w.z, 0.55); }
    for (const q of R.traps) { if (q.gone) continue; q.t += dt;
      if (q.kind === 'coco') { q.s += q.vs * dt; q.d = cl(q.d + q.vd * dt, -widthAt(q.s) / 2 + 0.4, widthAt(q.s) / 2 - 0.4); P(q.s, q.d, 0.25, q.mesh.position); q.mesh.rotation.y = headAt(q.s); q.mesh.children[0].rotation.x += q.vs * dt / 0.24; }
      if (q.kind === 'fake') q.mesh.children.forEach(m => { const u = m.userData, a = u.a + q.t * u.w; m.position.set(Math.cos(a) * u.r, u.y + Math.sin(q.t * u.w * 1.3 + u.a) * 0.35, Math.sin(a) * u.r); m.rotation.set(q.t * u.w, a, q.t * 0.7); });
      if (q.t > q.life) { q.gone = true; scene.remove(q.mesh); } }
    if (R.traps.length > 40) R.traps = R.traps.filter(q => !q.gone);
    for (let i = R.flying.length - 1; i >= 0; i--) { const o = R.flying[i]; o.knockT += dt; const m = o.mesh; if (!m) { R.flying.splice(i, 1); continue; }
      m.position.y += (4 - o.knockT * 12) * dt; m.rotation.x += dt * 8; m.rotation.z += dt * 5; if (o.knockT > 1.1) { m.visible = false; R.flying.splice(i, 1); } }
    for (const f of R.anim) f(dt, R.T);
  }
  function sounds() {
    const h = R.hero; SFX.loop('dhBike', 'veh_bike_loop', {vol:cl(h.v / 14, 0, 1) * 0.55 * (h.air > 0 ? 0.35 : 1), rate:0.8 + h.v / 40});
    let near = 99; for (const r of R.rivals) if (r.kind === 'moto') near = Math.min(near, Math.abs(r.s - h.s) + Math.abs(r.d - h.d) * 0.5);
    if (near < 60) SFX.loop('dhMoto', 'veh_scooter_loop', {vol:cl(1 - near / 60, 0, 1) * 0.55, rate:1.45});
    const z = zoneAt(h.s); SFX.ambOverride = {name:z === 1 ? 'amb_amazon_forest' : 'amb_rio_beach', v:z === 1 ? 0.4 : z === 4 ? 0.08 : z === 5 ? 0.55 : 0.25};
  }
  // ---------------- the race
  function grid() {
    const h = R.hero; Object.assign(h, {s:4, d:0}); R.rivals.forEach((r, i) => Object.assign(r, {s:8.5, d:[-3.3, -1.1, 1.1, 3.3][i]}));
    for (const r of R.all) Object.assign(r, {v:0, dv:0, vy:0, air:0, rampY:0, crashT:0, slipT:0, boostT:0, shieldT:0, blindT:0, kickT:0, mateT:0, gripT:0, slideT:0, ramped:false, wob:0, fin:false, finT:0, place:0, hit:{}});
    R.rivals.forEach(r => { r.ai = {lane:r.d, lt:0, trap:rand(4, 7), ram:rand(3, 6), miss:{}}; });
    for (const q of R.traps) if (!q.gone) { q.gone = true; scene.remove(q.mesh); } R.traps = [];
    for (const o of R.obst) { o.gone = false; if (o.mesh && o.home) { o.mesh.visible = true; o.mesh.position.copy(o.home[0]); o.mesh.rotation.copy(o.home[1]); } } R.flying = [];
    for (const p of R.pick) { p.taken = false; p.back = 0; p.sp.visible = p.ring.visible = true; }
    R.order = []; R.t = 0; R.crashes = 0; R.lost = null; R.shownPl = 0; R.zone = -1;
  }
  function race(dt) {
    const h = R.hero, k = input(dt); if (k.pause) return togglePause();
    R.t += dt; step(h, dt, h.fin ? {steer:0, pedal:0, brake:0.6} : k);
    for (const r of R.rivals) step(r, dt, r.fin || r.s > C.FIN + 6 ? {steer:(0 - r.d) * 0.3, pedal:0, brake:0.7} : aiCtrl(r, dt));
    for (const r of R.all) { hitTest(r); if (r.s > C.L - 3) { r.s = C.L - 3; r.v = 0; } }
    for (let i = 0; i < R.all.length; i++) for (let j = i + 1; j < R.all.length; j++) { const a = R.all[i], b = R.all[j], ds = Math.abs(a.s - b.s), dd = b.d - a.d;
      if (ds < 1.7 && Math.abs(dd) < 0.95) { const p = (0.95 - Math.abs(dd)) / 2 * Math.sign(dd || 1); a.d -= p; b.d += p; } }
    for (const r of R.all) if (!r.fin && r.s >= C.FIN) { r.fin = true; r.finT = R.t; R.order.push(r); r.place = R.order.length;
      if (r === h) { if (r.place === 1) win(); else R.loseT = 1.2; } else if (r.place === 1) { R.lost = r; msg('🏁 ' + TX('rivalWon', {n:TX('rivals')[r.idx]}), 3); R.loseT = 7; } }
    if (R.loseT !== undefined && R.loseT !== null && R.mode === 'race') { R.loseT -= dt; if (R.loseT <= 0) { R.loseT = null; lose(); } }
  }
  function win() { R.mode = 'finish'; R.ft = 0; R.slow = 1; R.hero.shieldT = 0; R.hero.boostT = 0; S('crowd_cheer', {vol:0.9}); S('ui_mission_complete', {must:true}); $('dhSkip').style.display = '';
    $('dhBanA').textContent = TX('won'); $('dhBanB').textContent = TX('wonSub'); $('dhBanC').textContent = '⏱ ' + clock(R.t); $('dhBanner').style.opacity = 1; msg('', 0.01);
    try { const best = +localStorage.getItem('eowt_dh_best') || 0; if (!best || R.t < best) localStorage.setItem('eowt_dh_best', R.t.toFixed(2)); } catch (e) {} }
  function lose() { R.mode = 'lose'; const pl = R.hero.fin ? R.hero.place : Math.max(2, R.order.length + 1);
    ovl(`<div class="card" style="max-width:520px"><div class="hd"><span>${esc(TX('title'))}</span><span>🏁</span></div><div class="bd"><h2 style="margin:0 0 8px">${esc(TX('loseTitle', {n:pl}))}</h2><p>${esc(TX('loseText'))}</p></div>
      <div class="ft"><button class="btn alt" id="dhSkipB">${esc(TX('skip'))}</button><button class="btn" id="dhRetry">${esc(TX('retry'))}</button></div></div>`);
    $('dhRetry').onclick = () => { closeOvl(); restart(); }; $('dhSkipB').onclick = () => { closeOvl(); end(); }; }
  function restart() { grid(); R.mode = 'count'; R.ct = 0; chase(0, true); $('dhBanner').style.opacity = 0; }
  function togglePause() { if (!R) return; R.paused = !R.paused;
    if (R.paused) { ovl(`<div class="card" style="max-width:420px"><div class="hd"><span>${esc(TX('title'))}</span><span>⏸</span></div><div class="bd"><p>${esc(TX('pauseText'))}</p></div>
      <div class="ft" style="flex-wrap:wrap;gap:8px"><button class="btn alt" id="dhPs">${esc(TX('skip'))}</button><button class="btn alt" id="dhPr">${esc(TX('restart'))}</button><button class="btn" id="dhPc">${esc(TX('resume'))}</button></div></div>`);
      $('dhPc').onclick = () => togglePause(); $('dhPr').onclick = () => { R.paused = false; closeOvl(); restart(); }; $('dhPs').onclick = () => { R.paused = false; closeOvl(); end(); }; }
    else closeOvl(); }

  // ---------------- the finish film: the line in slow motion, the stop, the cheer, up over Copacabana into the map (about 15 s)
  function finish(dt) {
    const h = R.hero, ft = (R.ft += dt), sl = ft < 2.6 ? 0.38 + ft * 0.1 : 1, d2 = dt * sl;
    step(h, d2, {steer:(0 - h.d) * 0.25, pedal:0, brake:h.s > C.FIN + 4 ? 0.9 : 0.15});
    for (const r of R.rivals) { step(r, d2, r.s > C.FIN + 4 ? {steer:(((R.rivals.indexOf(r) - 1.5) * 2.2) - r.d) * 0.3, pedal:0, brake:0.8} : aiCtrl(r, d2)); if (!r.fin && r.s >= C.FIN) { r.fin = true; r.finT = R.t; R.order.push(r); } }
    if (ft > 0.4 && !R.conf1) { R.conf1 = true; for (const s2 of [-1, 1]) { P(C.FIN, s2 * (widthAt(C.FIN) / 2 + 0.5), 5.2, _v); burst(E.confetti, _v.x, _v.y, _v.z, 120, 7, CC); } }
    if (ft > 3.2 && !R.conf2) { R.conf2 = true; P(h.s + 4, 0, 3, _v); burst(E.confetti, _v.x, _v.y, _v.z, 160, 8, CC); S('crowd_cheer', {vol:0.7}); }
    if (ft > 5.2 && !R.dis && h.v < 1.5) { R.dis = true; h.off = true; const c = h.c; scene.attach(c.root); P(h.s - 0.2, h.d - 0.95, 0, c.root.position); c.root.rotation.set(0, headAt(h.s) + Math.PI * 0.85, 0); c.pedalPts = null; c.seatPt = null; c.gripPts = null; h.rig.rotation.z = 0.12; }
    R.T += d2; entities(d2); for (const r of R.all) if (!(r === h && R.dis)) pose(r, d2); if (R.dis) animChar(h.c, dt, 0, ft < 9 ? 'cheer' : 'greet');
    if (R.crowd) R.crowd.forEach(c => animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'));
    // the camera: low beside the line, round the hero, then up and over the beach
    const hp = P(h.s, h.d, 1.2, V()), side = R.finSide || (R.finSide = 1);
    if (ft < 3.4) { P(C.FIN + 3, -widthAt(C.FIN) / 2 + 1.2, 0.9, _v); camera.position.lerp(_v, ft < 0.05 ? 1 : 1 - Math.exp(-dt * 5)); camera.lookAt(hp); camera.fov = mix(camera.fov, 42, 1 - Math.exp(-dt * 3)); }
    else if (ft < 9.2) { const a = (ft - 3.4) / 5.8, ang = headAt(h.s) + Math.PI * (0.35 + a * 0.75); _v.set(hp.x + Math.sin(ang) * 5.2, hp.y + 1.0 + a * 0.8, hp.z + Math.cos(ang) * 5.2); camera.position.lerp(_v, 1 - Math.exp(-dt * 3)); camera.lookAt(hp); camera.fov = mix(camera.fov, 48, 1 - Math.exp(-dt * 2)); }
    else { const a = sm(cl((ft - 9.2) / 6.6, 0, 1)), hh = headAt(h.s); P(h.s - 6 - a * 30, -6 - a * 20, 3 + a * 34, _v); camera.position.lerp(_v, 1 - Math.exp(-dt * 2.2)); P(h.s + 40 + a * 120, 30 + a * 80, -a * 6, _w); camL.lerp(_w, 1 - Math.exp(-dt * 2.5)); camera.lookAt(ft < 9.3 ? hp : camL); camera.fov = mix(camera.fov, 55, 1 - Math.exp(-dt * 1.5)); }
    camera.updateProjectionMatrix();
    if (ft > 7.4 && !R.ban2) { R.ban2 = true; $('dhBanner').style.opacity = 0; }
    if (ft > 9.6 && !R.ban3) { R.ban3 = true; $('dhBanA').textContent = TX('copa'); $('dhBanB').textContent = TX('copaSub'); $('dhBanC').textContent = ''; $('dhBanner').style.opacity = 1; }
    if (ft > 15.2 && !R.fade) { R.fade = true; const f = $('dhFade'); f.style.background = '#fff'; f.style.transition = 'opacity 1.2s'; f.style.opacity = 1; }
    if (ft > 16.6 || (R.skipReq && ft > 0.8)) { R.skipReq = false; end(); }
  }

  // ---------------- entry and exit
  let onDone = null;
  function play(done) {
    onDone = done; E.state = 'downhill'; closeOvl(); $('title').classList.add('hidden');
    const RP = PHASES.find(p => p.id === 'rio'); E.phase = {id:'downhill', sky:{}};
    newScene({top:0x2a78d0, bot:0xcfe4f4, fog:0xd4e6f2, sunPos:[260, 320, -1000], clouds:16, fogNear:260, fogFar:2300, sun:2.2});
    renderer.setClearColor(0x9cc8ea, 1);
    R = {T:0, t:0, mode:'intro', it:0, obst:[], ramps:[], pick:[], pads:[], traps:[], flying:[], anim:[], crowd:[], order:[], fx:[], blds:[], msgT:0};
    course(); trapModels();
    try { buildWorld(); } catch (e) { console.error(e); }
    // the riders
    const hc = makeChar(Object.assign({}, RP.hero)); hc.keepLod = true; E.player.c = hc; E.player.vehicle = null;
    const hb = makeVehicle('bike', 0x1d5fa8); R.hero = racer('hero', hc, hb, 4, 0);
    R.rivals = RIVALS.map((o, i) => { const c = o.npc === 'militia'
        ? makeChar({npc:'enemy_rio_militia', skin:pick(SKINS), top:{tex:'camo', a:'#4b5a35', b:'#2f3a22', c:'#6b6b45'}, legs:{tex:'camo', a:'#4b5a35', b:'#2f3a22', c:'#6b6b45'}, longSleeve:true, hat:i ? 'beret' : 'military', hatColor:0x2f3a22, extras:['shades', 'armband'], shoes:'boots', bootColor:0x111111, angry:true, style:'buzz', hair:0x111111})
        : makeChar({npc:'enemy_rio_preacher', skin:pick(SKINS), top:0xffffff, jacket:0x1a1a1f, sleeve:0x1a1a1f, longSleeve:true, legs:0x1a1a1f, extras:['tie'], tieColor:0x5a0f0f, angry:true, style:'short', hair:0x2b2016, shoes:0x111111});
      c.keepLod = true; const veh = o.kind === 'moto' ? motoBike(o.col) : makeVehicle('bike', o.col); const r = racer(o.kind, c, veh, 8, 0); r.idx = i; r.trap = o.trap; r.skill = o.skill; return r; });
    R.all = [R.hero].concat(R.rivals);
    for (const r of R.all) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), TM.bubble); b.position.y = 1.0; b.visible = false; r.rig.add(b); r.shield = b;
      const fl = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.4, 10, 1, true).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0xb070ff, transparent:true, opacity:0.55, blending:THREE.AdditiveBlending, depthWrite:false})); fl.position.set(0, 0.5, -1.4); fl.visible = false; r.rig.add(fl); r.flame = fl; }
    R.fakeV = {vF:0, pos:V()}; E.player.vehicle = R.fakeV;   // the main loop refreshes shadows every frame while the player moves fast
    grid(); hud(); R.hero.off = true; scene.add(hc.root); try { const t2 = giveTools(hc); Object.keys(t2).forEach(n => t2[n].visible = false); } catch (e) {} R.rivals.forEach((r, i) => r.s = -80 - i * 7); R.all.forEach(r => pose(r, 0.016));
    ['veh_bike_loop', 'veh_scooter_loop', 'veh_bike_bell', 'char_jump', 'char_hurt', 'crowd_cheer', 'ui_powerup', 'ui_goal_tick', 'ref_whistle', 'ball_kick', 'tool_sign_fall', 'ui_mission_complete', 'amb_rio_beach', 'amb_amazon_forest', 'tool_water_hit'].forEach(n => { try { SFX_META[n] && SFX.pack(SFX_META[n].p); } catch (e) {} });
    M.play('sambaEnredo', 0.3);
    addEventListener('keydown', onKey, true); canvas.addEventListener('pointerdown', onTap);
    camP.copy(camera.position); 
  }
  function end() {
    if (!R) return; const done = onDone; onDone = null;
    removeEventListener('keydown', onKey, true); canvas.removeEventListener('pointerdown', onTap);
    if (R.tJ) { $('tJump').removeEventListener('pointerdown', R.tJ); $('tPause').removeEventListener('pointerdown', R.tP, true); $('touch').classList.add('hidden'); }
    if (R.ui) R.ui.remove(); SFX.ambOverride = null; closeOvl(); try { CINE._k.restoreHud(R.was); } catch (e) {}
    E.player.vehicle = null; R = null; if (done) done();
  }
  // ---------------- the prologue's prologue: the summit, the message about the rally, the rivals roaring up, "let's see who gets there first"
  const SH = [4.8, 10.0, 15.2, 18.4, 24.4];   // ends of: the aerial view, the phone, the rivals, mounting, the course card
  function story(dt) {
    const h = R.hero, hc = h.c; R.T += dt;
    { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { if (p.buttons.some((b, i) => b.pressed && !GPS.prev[i])) R.skipReq = true; GPS.prev = p.buttons.map(x => x.pressed); break; } }
    if (R.skipReq && R.it > 0.6) { R.skipReq = false; R.it = R.it < SH[3] ? SH[3] : SH[4]; }
    const u = (R.it += dt), shot = SH.findIndex(e => u < e); $('dhSkip').style.display = '';
    R.rivals.forEach((r, i) => { const k = sm(cl((u - SH[1] + 0.4 - i * 0.3) / 4.4, 0, 1)), ns = mix(-80 - i * 7, 8.5, k); r.v = k < 1 ? Math.max(0, (ns - r.s) / Math.max(dt, 1e-3)) : 0; r.s = ns; r.v = Math.min(r.v, 22); });
    if (h.off && u < SH[2] + 1.2) { P(4.4, -1.35, 0, hc.root.position); { const cp = P(6.3, -0.3, 0, V()); hc.root.rotation.y = Math.atan2(cp.x - hc.root.position.x, cp.z - hc.root.position.z) + (u < SH[1] ? 0.35 : -0.6); } const ph = u > SH[0] && u < SH[1] - 0.2;
      if (hc.tools && hc.tools.phone) hc.tools.phone.visible = ph; animChar(hc, dt, 0, ph ? 'phone' : 'idle'); }
    else if (h.off) { h.off = false; if (hc.tools && hc.tools.phone) hc.tools.phone.visible = false; h.rig.add(hc.root); hc.root.position.set(0, 0.05, 0); hc.root.rotation.set(0, 0, 0); }
    const L = TX('story'), who = [T('rio.hero'), TX('rivals')[0], TX('rivals')[2], T('rio.hero')], li = u < SH[0] ? -1 : u < SH[1] ? 0 : u < SH[1] + 2.6 ? 1 : u < SH[2] ? 2 : u < SH[3] ? 3 : -1, el = $('dhLine');
    if (li < 0) el.style.display = 'none'; else { const st = [SH[0], SH[1], SH[1] + 2.6, SH[2]][li], txt = who[li] + ': ' + L[li], n = Math.min(txt.length, Math.floor((u - st) * 48) + who[li].length + 2); el.style.display = ''; el.textContent = txt.slice(0, n); }
    $('dhTitle').style.opacity = u > 0.5 && u < SH[0] - 0.5 ? 1 : 0;
    const pn = $('dhPhone'), pv = u > SH[0] + 0.7 && u < SH[1] - 0.3; pn.style.opacity = pv ? 1 : 0; pn.style.transform = pv ? 'none' : 'translateY(-16px)'; if (pv && !R.buzz) { R.buzz = true; S('tool_phone_ring', {vol:0.5}) || sfx(880, 0.08, 'sine', 0.04); }
    $('dhCard').style.opacity = u > SH[3] + 0.3 && u < SH[4] - 0.4 ? 1 : 0;
    // the camera: a cut at every shot, a slow move within it
    const hp = V().copy(hc.root.getWorldPosition(V())).add(V(0, 1.55, 0));
    if (shot === 0) { const a = sm(u / SH[0]); P(90 - 70 * a, 150 - 125 * a, 95 - 80 * a, _v); P(4, 0, 6 * (1 - a) + 1.2, _w); }
    else if (shot === 1) { const a = (u - SH[0]) / (SH[1] - SH[0]); P(6.4 - a * 0.4, -0.2 - a * 0.2, 1.75, _v); _w.copy(hp).add(V(0, -0.05, 0)); }
    else if (shot === 2) { const r0 = R.rivals[0]; P(13.5, 3.4, 2.1, _v); P(Math.max(-30, r0.s - 3), 0, 1.0, _w); if (u > SH[2] - 1.2) _w.lerp(hp, sm((u - SH[2] + 1.2) / 1.2)); }
    else if (shot === 3) { const a = (u - SH[2]) / (SH[3] - SH[2]); P(-1.8 - a, 0.6, 2.3, _v); P(12, 0, 1.0, _w); }
    else { const a = sm((u - SH[3]) / (SH[4] - SH[3])); P(-1.6 - a * 2, 0.4, 2.4 + a * 1.4, _v); P(16 + a * 60, 0, 1.0, _w); }
    if (shot !== R.shot) { R.shot = shot; camP.copy(_v); camL.copy(_w); } else { camP.lerp(_v, 1 - Math.exp(-dt * 3)); camL.lerp(_w, 1 - Math.exp(-dt * 4)); }
    camera.position.copy(camP); camera.lookAt(camL); camera.fov = shot === 1 ? 40 : 56; camera.updateProjectionMatrix();
    if (u < 1.2) $('dhFade').style.opacity = 0;
    entities(dt); R.all.forEach(r => pose(r, dt)); if (R.crowd) R.crowd.forEach(c => animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'));
    if (u >= SH[4]) { el.style.display = 'none'; $('dhCard').style.opacity = 0; $('dhPhone').style.opacity = 0; $('dhTitle').style.opacity = 0; $('dhSkip').style.display = 'none'; R.mode = 'count'; R.ct = 0;
      if (h.off) { h.off = false; h.rig.add(hc.root); hc.root.position.set(0, 0.05, 0); hc.root.rotation.set(0, 0, 0); } R.rivals.forEach((r, i) => { r.s = 8.5; r.v = 0; }); chase(0, true); } }
  function update(dt) {
    if (!R) return; if (R.hero) { R.fakeV.vF = R.hero.v; R.fakeV.pos.copy(R.hero.rig.position); E.player.pos.copy(R.hero.rig.position); } if (R.paused) { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { const s = p.buttons[9] && p.buttons[9].pressed; if (s && !GPS.prev[9]) togglePause(); GPS.prev = p.buttons.map(x => x.pressed); break; } return; }
    if (R.mode === 'intro') { story(dt); return; }
    R.T += dt;
    if (R.mode === 'count') { const was = Math.floor(R.ct); R.ct += dt; const n = Math.floor(R.ct), el = $('dhCount'); if (input(dt).pause) return togglePause();
      if (n !== was || R.ct === dt) { if (n < 3) { el.textContent = 3 - n; el.style.color = '#fff'; S('ui_goal_tick') || sfx(660, 0.12, 'square', 0.05); } else { el.textContent = TX('go'); el.style.color = '#ffd400'; S('ref_whistle') || sfx(990, 0.3, 'square', 0.06); } el.style.opacity = 1; }
      (R.lights || []).forEach((l, i) => l.material.color.setHex(R.ct >= 3 ? 0x20ff60 : i < n + 1 ? 0xff2020 : 0x301010));
      entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); if (R.crowd) R.crowd.forEach(c => animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'));
      if (R.ct >= 3) { R.mode = 'race'; R.all.forEach(r => r.v = 2.5); } return; }
    if (R.mode === 'race' || R.mode === 'lose') { const el = $('dhCount'); if (el.style.opacity !== '0' && R.t > 0.8) el.style.opacity = 0;
      if (R.mode === 'race') race(dt); else { const h = R.hero; step(h, dt, {steer:0, pedal:0, brake:0.8}); for (const r of R.rivals) step(r, dt, r.s > C.FIN + 6 ? {steer:0, pedal:0, brake:0.8} : aiCtrl(r, dt)); }
      if (!R) return; entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); sounds(); if (R.crowd) R.crowd.forEach(c => animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer')); E.player.pos.copy(R.hero.rig.position); return; }
    if (R.mode === 'finish') { finish(dt); if (R) { hudTick(dt); sounds(); E.player.pos.copy(R.hero.rig.position); } }
  }
  // =====================================================================  the world
  const hsh = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return mix(mix(hsh(xi, yi), hsh(xi + 1, yi), u), mix(hsh(xi, yi + 1), hsh(xi + 1, yi + 1), u), v); };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += vn(x * f, y * f) * a; f *= 2.03; a *= 0.5; } return s; };
  const lc = (h) => new THREE.Color(h).convertSRGBToLinear();
  const vcM = (o) => new THREE.MeshStandardMaterial(Object.assign({vertexColors:true, roughness:0.9}, o || {}));
  // the land: one height grid round the course; each point takes the zone profile of its nearest course point
  function profile(z, s, d, x, zz) { const W = widthAt(s) / 2, e = Math.abs(d) - W, L = d < 0, y = yAt(s), n = fbm(x * 0.012, zz * 0.012) - 0.5, n2 = fbm(x * 0.05 + 7, zz * 0.05) - 0.5;
    switch (z) {
      case 0: return L ? y + Math.min(e * 0.4, 7) - Math.max(0, e - 26) * 1.25 + n * 5 + n2 * 1.5 : y - e * 1.05 - Math.max(0, e - 20) * 0.5 + n * 4 + n2 * 2;
      case 1: return L ? y + e * 0.55 - Math.max(0, e - 120) * 1.1 + n * 10 + n2 * 2 : y - e * 0.62 + n * 7 + n2 * 2;
      case 2: return L ? (e < 38 ? y + 0.1 : y + 0.1 + (e - 38) * 0.75 + n * 14) : (e < 4.2 ? y + 0.1 : -2.6 + n * 0.6);
      case 3: return L ? (e < 85 ? y + 0.1 : y + 0.1 + (e - 85) * 0.5 + n * 16) : (e < 72 ? y + 0.1 : -2.6);
      case 4: return y + 11 + e * 0.55 - Math.max(0, e - 80) * 0.9 + n * 10 + n2 * 2;
      default: return L ? (e < 100 ? y - 0.02 : y + 0.1 + (e - 100) * 0.35 + n * 12) : (e < 7 ? y + 0.05 : e < 74 ? mix(y - 0.15, -0.45, (e - 7) / 67) + n2 * 0.25 : -3.2); } }
  function landAt(x, zz) {   // nearest course point (coarse then fine) → s, signed d → blended zone profiles
    let bi = 0, bd = 1e18; for (let i = 0; i < C.N; i += 8) { const dx = x - C.X[i], dz = zz - C.Z[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
    for (let i = Math.max(0, bi - 8); i <= Math.min(C.N - 1, bi + 8); i++) { const dx = x - C.X[i], dz = zz - C.Z[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
    const h = C.H[bi], d = -(x - C.X[bi]) * Math.cos(h) + (zz - C.Z[bi]) * Math.sin(h), s = bi, W = C.W[bi] / 2;
    const far = Math.sqrt(bd); if (far > 420) return {s, d, y:-6, z:C.Zn[bi], e:far};
    const [t0, t1] = C.zr[4], inT = s > t0 + 2 && s < t1 - 2;
    if (Math.abs(d) < W + (inT ? 7.5 : 0.3)) return {s, d, y:C.Y[bi] - 0.45, z:C.Zn[bi], e:Math.abs(d) - W, road:true};   // under the road (and, in the tunnel, under its walls too)
    let y = 0, wt = 0;
    for (let z = 0; z < 6; z++) { let w = zoneW(s, z); if (!w) continue; if (z === 4 && !inT && Math.abs(d) < W + 7) w *= cl((Math.abs(d) - W - 1) / 6, 0, 1); if (z !== 4 && inT) w = 0; if (!w) continue; y += w * profile(z, s, d, x, zz); wt += w; }
    y = wt ? y / wt : yAt(s); if (far > 300) y = mix(y, -6, (far - 300) / 120); return {s, d, y, z:C.Zn[bi], e:Math.abs(d) - W}; }
  function terrain() {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < C.N; i += 4) { x0 = Math.min(x0, C.X[i]); x1 = Math.max(x1, C.X[i]); z0 = Math.min(z0, C.Z[i]); z1 = Math.max(z1, C.Z[i]); }
    const M = 330, cs = 6; x0 -= M; x1 += M; z0 -= M; z1 += M; const nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs);
    const g = new THREE.PlaneGeometry(nx * cs, nz * cs, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), info = new Array(p.count), c = new THREE.Color();
    const K = {rock:lc(0x8f8a82), rockD:lc(0x6c6862), forest:lc(0x3f6a2e), forestD:lc(0x2c4f22), soil:lc(0x7a6448), grass:lc(0x6a8a3c), sand:lc(0xe6d2a4), wet:lc(0xb8a27a), pave:lc(0x9a968e), under:lc(0x6a7a6a)};
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = p.getZ(i), L = landAt(x, zz); p.setY(i, L.y); info[i] = L; }
    g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const L = info[i], x = p.getX(i), zz = p.getZ(i), y = p.getY(i), steep = 1 - nr.getY(i), n = fbm(x * 0.04, zz * 0.04);
      if (y < -0.6) c.copy(K.under).lerp(K.sand, cl((y + 3) / 2.4, 0, 1));
      else if (L.z === 5 && L.d > 0 && L.e > 5) c.copy(K.sand).lerp(K.wet, cl((L.e - 60) / 14, 0, 1));
      else if ((L.z >= 2 && L.z !== 4) && L.e < (L.z === 2 ? 38 : 85) && Math.abs(y - yAt(L.s)) < 1.2) c.copy(K.pave).multiplyScalar(0.9 + n * 0.2);
      else { c.copy(K.forest).lerp(K.forestD, n); if (L.z <= 1 || L.z === 4) c.lerp(K.soil, cl(0.3 - L.e * 0.02, 0, 0.3));
        const rock = cl((steep - 0.32) * 2.5, 0, 1) + (L.z === 0 ? 0.65 : 0); c.lerp(K.rock, cl(rock, 0, 1)).multiplyScalar(0.85 + n * 0.3); }
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, vcM({roughness:0.95})); m.receiveShadow = true; scene.add(m);
    return {g, info, nx, nz, x0, z0, cs}; }
  // the sea round it all (the bay on one side, the Atlantic on the other)
  function sea() {
    const u = {t:{value:0}, deep:{value:lc(0x0f4a6a)}, shal:{value:lc(0x2a8aa0)}, sky:{value:lc(0xbfe0f4)}, sun:{value:new THREE.Vector3(260, 320, -1000).normalize()}};
    const m = new THREE.ShaderMaterial({uniforms:THREE.UniformsUtils.merge([THREE.UniformsLib.fog, u]), fog:true,
      vertexShader:`varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`uniform float t; uniform vec3 deep, shal, sky, sun; varying vec3 vW;
        #include <common>
        #include <fog_pars_fragment>
        void main(){ vec2 p = vW.xz; vec2 g = vec2(0.);
          g += vec2(.8,.6)*.06*cos(dot(vec2(.8,.6),p)*.07+t*.9); g += vec2(-.5,.86)*.05*cos(dot(vec2(-.5,.86),p)*.11+t*1.1); g += vec2(.98,-.2)*.05*cos(dot(vec2(.98,-.2),p)*.27+t*1.3); g += vec2(-.3,-.95)*.04*cos(dot(vec2(-.3,-.95),p)*.53+t*1.7);
          vec3 n = normalize(vec3(-g.x,1.,-g.y)), v = normalize(cameraPosition - vW); float fr = pow(1. - max(dot(n, v), 0.), 4.);
          vec3 r = reflect(-v, n); float sp = pow(max(dot(r, sun), 0.), 140.) * 5. + pow(max(dot(r, sun), 0.), 12.) * .25;
          float dd = length(cameraPosition.xz - p); vec3 c = mix(shal, deep, clamp(dd / 260., 0., 1.)); c = mix(c, sky, clamp(fr * 1.3, 0., .65)) + vec3(1.,.95,.85) * sp;
          gl_FragColor = vec4(c, 1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
          #include <fog_fragment>
        }`});
    const s = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), m); s.rotation.x = -Math.PI / 2; s.position.set(C.X[C.N >> 1], 0, C.Z[C.N >> 1]); scene.add(s);
    R.anim.push((dt) => { m.uniforms.t.value += dt; }); }
  // ribbons along the course: f(s) gives [d0, d1, y offset]; texture u across (metres / tile), v along
  function ribbon(s0, s1, f, mat, o = {}) {
    const step = o.step || 2, tile = o.tile || 4, pos = [], uv = [], col = o.col ? [] : null, idx = []; let n = 0, vv = 0, prev = null;
    for (let s = s0; s <= s1 + 1e-6; s += step) { const [a, b, yo, yo2] = f(s), A = P(s, a, yo), B = P(s, b, yo2 !== undefined ? yo2 : yo); if (prev) vv += prev.distanceTo(A) / tile; prev = A.clone();
      pos.push(A.x, A.y, A.z, B.x, B.y, B.z); uv.push(o.uA !== undefined ? o.uA : a / tile, vv, o.uB !== undefined ? o.uB : b / tile, vv); if (col) { const c = o.col(s); col.push(c.r, c.g, c.b, c.r, c.g, c.b); }
      if (n) { const i = n * 2; idx.push(i - 2, i - 1, i, i - 1, i + 1, i); } n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; if (o.cast) m.castShadow = true; scene.add(m); return m; }
  const TEX = {};
  function textures() {
    const noiseFill = (g, w, h, cols, n, sz) => { for (let i = 0; i < n; i++) { g.fillStyle = cols[i % cols.length]; g.fillRect(Math.random() * w, Math.random() * h, sz * (0.5 + Math.random()), sz * (0.5 + Math.random())); } };
    TEX.granite = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9a958c'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, ['#8a857c', '#aaa59c', '#7a756e', '#b8b2a8', '#6a665f'], 2600, 3); g.strokeStyle = 'rgba(60,55,50,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 7; i++) { g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += rand(-30, 30); y += rand(-30, 30); g.lineTo(x, y); } g.stroke(); } });
    TEX.dirt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a6a48'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, ['#7a5a3a', '#9a7a56', '#6a4c30', '#a8885e', '#5a4028'], 3000, 3); g.fillStyle = 'rgba(60,40,20,.25)'; for (const x of [0.36, 0.64]) g.fillRect(w * x - 8, 0, 16, h); noiseFill(g, w, h, ['#c8c0b0', '#8a8478'], 120, 5); });
    TEX.cobble = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a3632'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 10; x < w; x += 20) { const v = 95 + Math.random() * 50 | 0; g.fillStyle = `rgb(${v},${v - 6},${v - 14})`; g.beginPath(); g.roundRect ? g.roundRect(x + 1, y + 1, 18, 14, 4) : g.rect(x + 1, y + 1, 18, 14); g.fill(); } });
    TEX.asphalt = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3c3e42'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, ['#34363a', '#46484c', '#2c2e32', '#505256'], 3500, 2); g.fillStyle = 'rgba(20,20,22,.3)'; for (let i = 0; i < 5; i++) g.fillRect(Math.random() * w, 0, 2, h); });
    TEX.wave = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1e'; const A = 46, per = 256;   // the Copacabana promenade: black and white Portuguese stone in waves
      for (let k = -1; k < 3; k++) { g.beginPath(); const y0 = k * per; for (let x = 0; x <= w; x += 4) g.lineTo(x, y0 + 64 + Math.sin(x / w * Math.PI * 2) * A); for (let x = w; x >= 0; x -= 4) g.lineTo(x, y0 + 64 + 128 + Math.sin(x / w * Math.PI * 2) * A); g.closePath(); g.fill(); }
      g.globalAlpha = 0.25; noiseFill(g, w, h, ['#000', '#fff', '#888'], 2600, 3); g.globalAlpha = 1; });
    TEX.stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8d4cc'; g.fillRect(0, 0, w, h); noiseFill(g, w, h, ['#c8c4bc', '#e4e0d8', '#b8b4ac'], 2000, 3); g.strokeStyle = 'rgba(90,86,80,.4)'; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(0, i * 64); g.lineTo(w, i * 64); g.stroke(); g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, h); g.stroke(); } });
    TEX.planks = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const v = 120 + Math.random() * 40 | 0; g.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.45 | 0})`; g.fillRect(0, i * 32, w, 30); g.fillStyle = 'rgba(40,25,10,.6)'; g.fillRect(0, i * 32 + 30, w, 2); g.fillStyle = 'rgba(50,30,15,.35)'; for (let k = 0; k < 6; k++) g.fillRect(Math.random() * w, i * 32 + Math.random() * 28, 30 + Math.random() * 60, 1); } });
    TEX.tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,118,110,.5)'; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); } g.fillStyle = '#e07a1a'; g.fillRect(0, 150, w, 22); g.fillStyle = '#1d5fa8'; g.fillRect(0, 176, w, 8); });
    for (const k in TEX) { TEX[k].anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); }
  }
  function roads() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    const mats = {0:stdMat({map:TEX.granite, roughness:0.85}), 1:stdMat({map:TEX.dirt, roughness:1}), 2:stdMat({map:TEX.cobble, roughness:0.8}), 3:stdMat({map:TEX.asphalt, roughness:0.75}), 4:stdMat({map:TEX.asphalt, roughness:0.7}), 5:stdMat({map:TEX.asphalt, roughness:0.75})};
    for (let z = 0; z < 6; z++) { const [a, b] = zr[z]; ribbon(Math.max(0, a - 1), Math.min(C.L, b + 1), s => [-W(s), W(s), 0.02], mats[z], {tile:z === 1 ? 8 : z === 2 ? 3 : 6}); }
    const skirt = stdMat({color:0x5a5650, roughness:1, side:THREE.DoubleSide}); for (const sd of [-1, 1]) ribbon(0, C.L, s => [sd * W(s), sd * W(s), 0.02, -0.9], skirt, {uA:0, uB:1});
    // lane lines on the asphalt, the city kerbs and pavements
    const line = new THREE.MeshBasicMaterial({color:0xf2efe6, polygonOffset:true, polygonOffsetFactor:-2}), yel = new THREE.MeshBasicMaterial({color:0xf2c400, polygonOffset:true, polygonOffsetFactor:-2});
    for (const z of [3, 4, 5]) { const [a, b] = zr[z]; for (let s = a + 4; s < b - 4; s += 9) ribbon(s, s + 4.5, () => [-0.08, 0.08, 0.04], line, {step:4.5}); for (const sd of [-1, 1]) ribbon(a, b, s => [sd * (W(s) - 0.45), sd * (W(s) - 0.3), 0.04], z === 4 ? yel : line, {step:3}); }
    const kerb = stdMat({color:0xc8c4bc, roughness:0.8, side:THREE.DoubleSide}), pave = stdMat({map:TEX.stone, roughness:0.85}), wave = stdMat({map:TEX.wave, roughness:0.8});
    for (const z of [2, 3, 5]) { const [a, b] = zr[z]; for (const sd of [-1, 1]) { const wid = z === 5 && sd > 0 ? 7 : 4, m = z === 5 ? wave : pave;
      ribbon(a - 10, b + (z === 5 ? 0 : 10), s => [sd * W(s), sd * W(s), 0.02, 0.17], kerb, {uA:0, uB:1, step:2});
      ribbon(a - 10, b + (z === 5 ? 0 : 10), s => sd < 0 ? [-W(s) - wid, -W(s), 0.17] : [W(s), W(s) + wid, 0.17], m, {tile:z === 5 ? 7 : 2, step:2}); } }
    // Copacabana: the other carriageway of the Avenida Atlântica beyond the median, with its own pavement
    { const [a, b] = zr[5]; ribbon(a, b, s => [-W(s) - 4 - 11, -W(s) - 4, 0.03], mats[5], {tile:6}); ribbon(a, b, s => [-W(s) - 4 - 11 - 5, -W(s) - 4 - 11, 0.17], wave, {tile:7}); }
  }
  // ---------------- props: merged, vertex-coloured models (one draw each), cached per kind
  const PC = {}, VCM = vcM({roughness:0.75});
  const prop = (key, fn) => { if (!PC[key]) { const b = PROP.B(); fn(b); PC[key] = b.build(); } const m = new THREE.Mesh(PC[key], VCM); m.castShadow = true; m.receiveShadow = true; return m; };
  function place(m, s, d, yo, ry, parent) { P(s, d, yo || 0, m.position); m.rotation.order = 'YXZ'; m.rotation.y = headAt(s) + (ry || 0); (parent || scene).add(m); return m; }
  let OID = 0;
  function obstacle(m, s, d, r, len, h, o = {}) { const q = Object.assign({id:++OID, s, d, r, len, h, mesh:m, soft:false}, o); if (m) q.home = [m.position.clone(), m.rotation.clone()]; R.obst.push(q); return q; }
  const P_ = {
    rock:(s) => prop('rock' + s, b => { b.sph(0.6, 0, 0.35, 0, 0x8a857c, 1.3, 0.75, 1, 9, 6); b.sph(0.38, 0.45, 0.25, 0.2, 0x9a958c, 1, 0.8, 1, 8, 5); b.sph(0.3, -0.5, 0.2, -0.15, 0x7a756e, 1, 0.8, 1, 7, 5); }),
    log:() => prop('log', b => { b.cyl(0.24, 0.24, 3.4, 10, 0, 0.24, 0, 0x6a4a2c, 0, 0, Math.PI / 2); for (const x of [-1.71, 1.71]) b.cyl(0.2, 0.2, 0.02, 10, x, 0.24, 0, 0xc8a070, 0, 0, Math.PI / 2); b.sph(0.12, 0.6, 0.46, 0.05, 0x4a7a2a, 1.6, 0.5, 1, 6, 4); b.sph(0.1, -0.9, 0.45, -0.08, 0x5a8a3a, 1.5, 0.5, 1, 6, 4); }),
    cone:() => prop('cone', b => { b.box(0.42, 0.04, 0.42, 0, 0.02, 0, 0x222222); b.cyl(0.04, 0.17, 0.62, 10, 0, 0.33, 0, 0xf06010); b.cyl(0.105, 0.13, 0.1, 10, 0, 0.36, 0, 0xf2f2f2); }),
    barrier:() => prop('barrier', b => { for (const x of [-0.9, 0.9]) { b.box(0.06, 0.9, 0.06, x, 0.45, 0.2, 0xd8d8d8, 0.3); b.box(0.06, 0.9, 0.06, x, 0.45, -0.2, 0xd8d8d8, -0.3); }
      for (let i = 0; i < 6; i++) b.box(0.3, 0.26, 0.04, -0.75 + i * 0.3, 0.78, 0, i % 2 ? 0xf2f2f2 : 0xe86a10); b.box(1.9, 0.03, 0.05, 0, 0.92, 0, 0xd8d8d8); b.sph(0.06, -0.95, 0.98, 0, 0xffb020); b.sph(0.06, 0.95, 0.98, 0, 0xffb020); }),
    table:() => prop('table', b => { const Y = 0xf2c400; b.cyl(0.42, 0.42, 0.04, 16, 0, 0.72, 0, Y); for (const [x, z] of [[0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]]) b.box(0.035, 0.72, 0.035, x, 0.36, z, Y);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, x = Math.cos(a) * 0.75, z = Math.sin(a) * 0.75; b.box(0.42, 0.04, 0.42, x, 0.44, z, 0xf2f2f2, 0, a); b.box(0.42, 0.42, 0.04, x + Math.cos(a) * 0.2, 0.66, z + Math.sin(a) * 0.2, 0xf2f2f2, 0, a + Math.PI / 2); for (const o of [-0.17, 0.17]) b.box(0.03, 0.44, 0.03, x + Math.cos(a + 1.57) * o, 0.22, z + Math.sin(a + 1.57) * o, 0xe8e8e8); }
      b.cyl(0.03, 0.04, 0.25, 8, 0.05, 0.86, 0.05, 0x2a6a3a); b.cyl(0.035, 0.035, 0.16, 8, -0.12, 0.82, -0.08, 0xd8a020); b.cyl(0.03, 0.03, 0.1, 8, 0.15, 0.79, -0.15, 0xeeeeee); }),
    parasol:(c) => prop('para' + c, b => { b.cyl(0.03, 0.03, 2.4, 6, 0, 1.2, 0, 0xdddddd); for (let k = 0; k < 8; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(1.25, 0); sh.lineTo(Math.cos(Math.PI / 4) * 1.25, Math.sin(Math.PI / 4) * 1.25); b.ext(sh, 0.01, 0, 2.35, 0, k % 2 ? 0xf2f2f2 : c, Math.PI / 2 - 0.28, k * Math.PI / 4, 0); } }),
    beachChair:(c) => prop('bch' + c, b => { b.box(0.5, 0.04, 0.6, 0, 0.32, 0, c, -0.15); b.box(0.5, 0.6, 0.04, 0, 0.55, -0.34, c, -0.4); for (const x of [-0.24, 0.24]) { b.box(0.025, 0.4, 0.025, x, 0.18, 0.25, 0xcccccc, 0.4); b.box(0.025, 0.7, 0.025, x, 0.3, -0.2, 0xcccccc, -0.5); } }),
    cocoCart:() => prop('ccart', b => { b.box(1.4, 0.7, 0.8, 0, 0.75, 0, 0x2a8a4a); b.box(1.5, 0.05, 0.9, 0, 1.12, 0, 0xf2f2f2); for (let i = 0; i < 14; i++) b.sph(0.13, -0.5 + (i % 5) * 0.25, 1.25 + (i / 5 | 0) * 0.16, -0.2 + (i % 3) * 0.2, i % 4 ? 0x5a9a30 : 0x7aae40, 1, 1.15, 1, 8, 6);
      for (const x of [-0.55, 0.55]) b.tor(0.28, 0.04, x, 0.3, 0.45, 0x222222, 0, Math.PI / 2, 0); b.box(0.04, 0.6, 0.04, 0.8, 0.9, 0, 0x888888, 0, 0, -0.6); b.cyl(0.02, 0.02, 1.8, 6, -0.6, 2.0, 0, 0xcccccc); for (let k = 0; k < 6; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.9, 0); sh.lineTo(Math.cos(1.05) * 0.9, Math.sin(1.05) * 0.9); b.ext(sh, 0.01, -0.6, 2.85, 0, k % 2 ? 0xf2c400 : 0x1d8a3a, Math.PI / 2 - 0.3, k * 1.047, 0); } }),
    kiosk:() => prop('kiosk', b => { b.box(4.2, 0.12, 3.2, 0, 0.06, 0, 0xd8d4cc); b.box(3.6, 2.4, 2.6, 0, 1.3, 0, 0xe8f4f6); for (const z of [-1.31, 1.31]) for (let i = 0; i < 5; i++) b.box(0.6, 1.4, 0.02, -1.4 + i * 0.7, 1.55, z, 0x2a4a5a);
      b.box(4.6, 0.2, 3.6, 0, 2.6, 0, 0xf6f6f4); b.box(4.6, 0.35, 0.05, 0, 2.45, 1.78, 0x1d8a7a); b.box(1.2, 0.9, 0.05, 0, 3.0, 0, 0x1d8a7a); for (const x of [-2.3, 2.3]) b.box(0.08, 2.5, 0.08, x, 1.25, 1.7, 0xdddddd); b.box(3.6, 0.95, 0.5, 0, 0.48, 1.6, 0xc8b8a0); }),
    lamp:() => prop('lamp', b => { b.cyl(0.07, 0.1, 6.5, 8, 0, 3.25, 0, 0x3a4a4a); b.tube([[0, 6.4, 0], [0.4, 6.9, 0], [1.2, 6.95, 0]], 0.05, 0x3a4a4a, 8, 5); b.box(0.6, 0.14, 0.3, 1.35, 6.88, 0, 0x3a4a4a); b.box(0.5, 0.04, 0.24, 1.35, 6.8, 0, 0xfff0c8); }),
    bench:() => prop('bench', b => { b.box(1.6, 0.06, 0.45, 0, 0.45, 0, 0x8a5a30); b.box(1.6, 0.4, 0.05, 0, 0.7, -0.22, 0x8a5a30, -0.1); for (const x of [-0.7, 0.7]) b.box(0.06, 0.45, 0.4, x, 0.22, 0, 0x2a2a2a); }),
    boat:(c) => prop('boat' + c, b => { const sh = new THREE.Shape(); sh.moveTo(-2.4, 0.6); sh.lineTo(2.6, 0.6); sh.quadraticCurveTo(2.4, 0.1, 1.8, -0.2); sh.lineTo(-2.2, -0.2); sh.lineTo(-2.4, 0.6); b.ext(sh, 1.6, 0, 0, -0.8, c, 0, 0, 0, 0.05);
      b.box(4.6, 0.06, 1.5, 0, 0.6, 0, 0xd8c8a0); b.box(1.2, 0.9, 1.1, -0.9, 1.05, 0, 0xf2f2f2); b.box(1.3, 0.08, 1.2, -0.9, 1.52, 0, 0x2a5a8a); b.cyl(0.03, 0.03, 2.2, 5, 0.8, 1.7, 0, 0xcccccc); b.box(4.7, 0.1, 1.64, 0, 0.12, 0, 0xf2f2f2); }),
    newsstand:() => prop('banca', b => { b.box(2.6, 2.3, 1.6, 0, 1.15, 0, 0x1d6a3a); b.box(3.0, 0.12, 2.0, 0, 2.35, 0, 0x16502c); for (let i = 0; i < 12; i++) b.box(0.32, 0.42, 0.02, -1.0 + (i % 6) * 0.4, 0.9 + (i / 6 | 0) * 0.5, 0.81, [0xd8302a, 0xf2c400, 0x2a6ac8, 0xf2f2f2, 0xe86a10, 0x8a3ac8][i % 6]); b.box(2.2, 0.35, 0.03, 0, 2.05, 0.82, 0xf2f2f2); }),
    hotdog:() => prop('hotdog', b => { b.box(1.3, 0.9, 0.7, 0, 0.85, 0, 0xd8302a); b.box(1.35, 0.05, 0.75, 0, 1.32, 0, 0xcccccc); for (const x of [-0.45, 0.45]) b.tor(0.22, 0.04, x, 0.24, 0.38, 0x222222, 0, Math.PI / 2, 0); b.cyl(0.02, 0.02, 1.5, 6, 0, 2.0, 0, 0xcccccc); for (let k = 0; k < 6; k++) { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.8, 0); sh.lineTo(Math.cos(1.05) * 0.8, Math.sin(1.05) * 0.8); b.ext(sh, 0.01, 0, 2.7, 0, k % 2 ? 0xf2f2f2 : 0xd8302a, Math.PI / 2 - 0.3, k * 1.047, 0); } }),
    posto:() => prop('posto', b => { for (const [x, z] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) b.box(0.12, 2.6, 0.12, x, 1.3, z, 0xeeeeee); b.box(2.2, 1.6, 2.2, 0, 3.4, 0, 0xf2f2f2); b.box(2.24, 0.5, 2.24, 0, 3.0, 0, 0xe86a10); b.box(2.6, 0.15, 2.6, 0, 4.28, 0, 0xe86a10); for (const z of [-1.11, 1.11]) b.box(1.6, 0.6, 0.02, 0, 3.6, z, 0x2a4a6a); b.cyl(0.03, 0.03, 2.2, 5, 0.9, 5.4, 0.9, 0xcccccc); b.box(0.8, 0.5, 0.02, 1.3, 6.2, 0.9, 0xd8302a); }),
    volley:() => prop('volley', b => { for (const x of [-4.5, 4.5]) b.cyl(0.05, 0.05, 2.6, 6, x, 1.3, 0, 0xdddddd); b.box(9, 0.9, 0.02, 0, 2.0, 0, 0x222222); b.box(9, 0.06, 0.03, 0, 2.45, 0, 0xf2f2f2); }),
    cablecar:() => prop('cabin', b => { b.rbox(2.2, 1.9, 3.2, 0.5, 0, 0, 0, 0xcfe6ee); b.box(2.25, 0.2, 3.25, 0, -0.95, 0, 0xd8302a); b.box(2.25, 0.12, 3.25, 0, 0.92, 0, 0xd8302a); b.box(0.2, 1.6, 0.2, 0, 1.8, 0, 0x6a6a6a); b.box(1.4, 0.3, 0.6, 0, 2.6, 0, 0x8a8a8a); for (const x of [-0.5, 0.5]) b.cyl(0.18, 0.18, 0.12, 10, x, 2.85, 0, 0x333333, 0, 0, Math.PI / 2); }),
    station:() => prop('station', b => { b.box(16, 5, 12, 0, 2.5, 0, 0xd8d4cc); b.box(16.2, 2.4, 12.2, 0, 3.4, 0, 0x5a8aa0); b.box(17, 0.5, 13, 0, 5.25, 0, 0xe8e6e0); b.box(6, 3.6, 0.3, 0, 5.4, 6.2, 0xe8e6e0); for (let i = 0; i < 6; i++) b.box(0.15, 2.4, 0.2, -7 + i * 2.8, 3.4, 6.1, 0xe8e6e0); }),
    tower:() => prop('ctower', b => { for (const [x, z] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) b.box(0.3, 18, 0.3, x * 0.6, 9, z * 0.6, 0x7a7a7a, z * 0.05, 0, -x * 0.05); for (let i = 0; i < 6; i++) b.box(2.0 - i * 0.12, 0.15, 2.0 - i * 0.12, 0, 2 + i * 3, 0, 0x8a8a8a); b.box(4, 0.4, 0.6, 0, 18, 0, 0x6a6a6a); }),
    sign:() => prop('sign', b => { for (const x of [-1.1, 1.1]) b.box(0.12, 2.4, 0.12, x, 1.2, 0, 0x6a4a2c); b.box(2.8, 1.1, 0.08, 0, 2.2, 0, 0x2a5a3a); }),
    bridge:(L) => prop('bridge' + L, b => { b.box(4.2, 0.18, L, 0, -0.09, L / 2, 0x7a5a36); for (const x of [-2.05, 2.05]) { b.box(0.1, 1.0, L, x, 0.5, L / 2, 0x6a4a2c); for (let z = 0; z <= L; z += 2) b.box(0.14, 1.1, 0.14, x, 0.55, z, 0x5a3a20); b.box(0.12, 0.08, L, x, 1.05, L / 2, 0x8a6a40); } }),
    tank:() => prop('tank', b => { b.cyl(0.9, 1.0, 1.3, 14, 0, 0.65, 0, 0x2a6ac8); b.cyl(0.95, 0.95, 0.12, 14, 0, 1.36, 0, 0x1d5aa8); }),
    sagui:() => prop('sagui', b => { b.sph(0.11, 0, 0.16, 0, 0x8a7a68, 1.3, 1, 1.6, 10, 8); b.sph(0.075, 0, 0.27, 0.15, 0x6a5a4a, 1, 1, 1, 10, 8); b.sph(0.03, 0, 0.27, 0.215, 0x2a2018); for (const x of [-0.07, 0.07]) b.sph(0.035, x, 0.31, 0.13, 0xf6f4ee, 1, 1.3, 0.6, 6, 5);
      for (let i = 0; i < 9; i++) { const t = i / 8; b.sph(0.03, 0, 0.18 + Math.sin(t * 2.6) * 0.22, -0.16 - t * 0.28, i % 2 ? 0x3a3028 : 0xb8a890, 1, 1, 1, 6, 4); } for (const x of [-0.06, 0.06]) for (const z of [-0.06, 0.07]) b.box(0.03, 0.12, 0.03, x, 0.06, z, 0x5a4a3a); }),
    gateLeg:() => prop('gleg', b => { b.cyl(0.35, 0.45, 5.4, 14, 0, 2.7, 0, 0x1d8a3a); b.box(1.0, 0.3, 1.0, 0, 0.15, 0, 0x333333); }),
    crowdBar:() => prop('cbar', b => { b.box(2.4, 0.04, 0.04, 0, 1.05, 0, 0xc8c8c8); b.box(2.4, 0.04, 0.04, 0, 0.2, 0, 0xc8c8c8); for (let i = 0; i < 12; i++) b.box(0.025, 0.85, 0.025, -1.1 + i * 0.2, 0.62, 0, 0xc8c8c8); for (const x of [-1.15, 1.15]) b.box(0.05, 0.08, 0.6, x, 0.04, 0, 0xa8a8a8); b.box(2.2, 0.5, 0.01, 0, 0.62, 0.03, 0x1d8a3a); }),
  };
  // facades: pastel Urca houses with shutters, Copacabana and Botafogo apartment towers with balconies
  const FAC = {};
  function facade(kind, base) { const k = kind + base; if (FAC[k]) return FAC[k];
    const t = canvasTex(128, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.04)`; g.fillRect(Math.random() * w, Math.random() * h, 6, 6); }
      if (kind === 'house') { for (let f = 0; f < 2; f++) for (let i = 0; i < 2; i++) { const x = 22 + i * 56, y = 30 + f * 128; g.fillStyle = '#2a3a44'; g.fillRect(x, y, 30, 54); g.fillStyle = pick(['#2a6a4a', '#1d5f9f', '#8a3a2a', '#f2f2f2']); g.fillRect(x - 10, y, 9, 54); g.fillRect(x + 31, y, 9, 54); g.fillStyle = '#f6f2ea'; g.fillRect(x - 12, y + 54, 54, 6); } }
      else { for (let f = 0; f < 4; f++) { const y = f * 64; g.fillStyle = kind === 'glass' ? '#3a5a6a' : '#2a3440'; g.fillRect(10, y + 14, 108, 34); g.fillStyle = 'rgba(200,230,240,.35)'; g.fillRect(12, y + 16, 50, 14);
        if (kind !== 'glass') { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(4, y + 44, 120, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, y + 52, 120, 4); for (let x = 8; x < 120; x += 8) g.fillRect(x, y + 36, 2, 8); } } } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return (FAC[k] = stdMat({map:t, roughness:0.85})); }
  function boxUV(w, h, d, uw, vh) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let f = 0; f < 6; f++) { const ww = f < 2 ? d : w, hh = f === 2 || f === 3 ? d : h; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * ww / uw, uv.getY(i) * hh / vh); } } g.translate(0, h / 2, 0); return g; }
  function building(s, side, e, w, dpt, floors, kind, col, roof) { const fh = kind === 'house' ? 3.4 : 3.0, h = floors * fh, m = new THREE.Mesh(boxUV(w, h, dpt, kind === 'house' ? 5.5 : 6, kind === 'house' ? fh * 2 : fh * 4), facade(kind, col));
    m.castShadow = m.receiveShadow = true; const W = widthAt(s) / 2, d = side * (W + e + w / 2); place(m, s, d, -0.2); R.blds.push({m, s, side, w, dpt, kind, z:zoneAt(s)}); m.position.y = Math.min(m.position.y, yAt(s) + 0.1) - 0.2;
    if (roof === 'tile') { const r = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(w, dpt) / 2 * 1.02, 1.8, 4), toon(0xb8502a, {roughness:0.85})); r.rotation.y = Math.PI / 4; r.scale.set(w / Math.hypot(w, dpt) * 1.42, 1, dpt / Math.hypot(w, dpt) * 1.42); r.position.y = h + 0.9; m.add(r); }
    else if (roof === 'tank' && Math.random() < 0.7) { const tk = P_.tank(); tk.position.set(rand(-w / 4, w / 4), h, rand(-dpt / 4, dpt / 4)); m.add(tk); }
    return m; }
  // ---------------- trees: instanced trunks and lumpy crowns over the green land
  function forest(T) {
    const pts = []; const { g, info } = T, p = g.attributes.position, col = g.attributes.color;
    for (let i = 0; i < p.count; i++) { const L = info[i], y = p.getY(i); if (L.road || y < 0.8 || L.e < 1.6 || L.e > 300) continue; if (col.getY(i) < col.getX(i) * 1.05) continue;   // only where it is green
      const dense = L.z === 1 || L.z === 4 ? 1 : L.z === 0 ? 0.3 : 0.6; if (Math.random() > dense) continue;
      for (let k = 0; k < (L.e < 25 && L.z === 1 ? 4 : L.e < 60 ? 2 : 1); k++) pts.push([p.getX(i) + rand(-2.8, 2.8), y, p.getZ(i) + rand(-2.8, 2.8), L]); }
    const n = Math.min(pts.length, 6500), trunkG = new THREE.CylinderGeometry(0.16, 0.26, 1, 6).translate(0, 0.5, 0), crownG = CG.blob;
    const tm = new THREE.InstancedMesh(trunkG, toon(0x5a4a3a, {roughness:1}), n), cm = new THREE.InstancedMesh(crownG, new THREE.MeshStandardMaterial({roughness:0.9}), n * 2), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(), ps = V(), cc = new THREE.Color();
    const greens = [0x2f5a24, 0x3a6a2a, 0x4a7a30, 0x2a4f22, 0x5a8a36, 0x3f6a3a].map(lc); let j = 0;
    shuffle(pts); for (let i = 0; i < n; i++) { const [x, y, z, L] = pts[i]; const near = L.e < 30, h = (L.z === 1 ? rand(9, 16) : rand(6, 11)) * (near ? 1 : 0.9);
      // keep a clear corridor over the trail: no trunk inside the ribbon, the crown leans away from it
      sc.set(1, h * 0.55, 1); ps.set(x, y - 0.2, z); M4.compose(ps, q.identity(), sc); tm.setMatrixAt(i, M4);
      for (let k = 0; k < 2; k++) { const r = h * rand(0.22, 0.32) * (k ? 0.75 : 1); sc.set(r, r * rand(0.7, 0.9), r); ps.set(x + rand(-1, 1), y + h * (k ? 0.82 : 0.62), z + rand(-1, 1)); q.setFromEuler(new THREE.Euler(0, Math.random() * 6, 0)); M4.compose(ps, q, sc); cm.setMatrixAt(j, M4); cm.setColorAt(j, cc.copy(pick(greens)).multiplyScalar(rand(0.85, 1.15))); j++; } }
    tm.count = n; cm.count = j; tm.castShadow = cm.castShadow = true; tm.receiveShadow = cm.receiveShadow = true; scene.add(tm, cm); }
  // ---------------- landmarks: the Pão de Açúcar's own dome under the start, the Morro da Urca, the ridges round the bay, the city
  function landmarks() {
    const dome = (r, h, x, z, col, seed) => { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, rr = r * Math.sin(t * Math.PI / 2) ** 0.55; pts.push(new THREE.Vector2(Math.max(0.01, rr), h * Math.cos(t * Math.PI / 2) ** 0.75)); }
      pts.reverse(); const g = new THREE.LatheGeometry(pts, 48), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const n = fbm(p.getX(i) * 0.02 + seed, p.getZ(i) * 0.02 + p.getY(i) * 0.01, 4), k = 0.85 + n * 0.3; p.setX(i, p.getX(i) * (0.92 + n * 0.16)); p.setZ(i, p.getZ(i) * (0.92 + n * 0.16));
        const cl2 = lc(col).multiplyScalar(k); if (p.getY(i) < h * 0.22) cl2.lerp(lc(0x3a6a2e), 0.7); c.push(cl2.r, cl2.g, cl2.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, vcM()); m.position.set(x, -4, z); scene.add(m); return m; };
    P(-15, -30, 0, _v); dome(170, yAt(0) - 8, _v.x, _v.z, 0x7c776e, 3);                               // the granite dome under the summit
    const [f0, f1] = C.zr[1]; P(f1 - 40, -150, 0, _v); dome(120, yAt(f1) + 85, _v.x, _v.z, 0x6a7a52, 9); R.urca = _v.clone().setY(yAt(f1) + 81);   // Morro da Urca, forested
    let cx = 0, cz = 0; for (let i = 0; i < C.N; i += 10) { cx += C.X[i]; cz += C.Z[i]; } cx /= C.N / 10; cz /= C.N / 10;
    const hills = [[-1400, 600, 520, 340], [-1700, 1500, 640, 700], [-1500, 2400, 560, 420], [-1100, 3100, 600, 380], [900, -900, 420, 220], [1300, 300, 500, 260], [1600, 1700, 520, 300], [-600, -1000, 380, 180]];
    hills.forEach(([x, z, r, h], i) => { const m = dome(r, h, cx + x, cz + z, i === 1 ? 0x6a7660 : 0x5a6e4a, 20 + i * 7); m.scale.y = 1; });
    // the city between the hills: instanced blocks with lit windows
    const ft = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#e8e4da'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) { g.fillStyle = Math.random() < 0.2 ? '#8aa0b0' : '#3a4450'; g.fillRect(x, y, 6, 6); } });
    const bm = stdMat({map:ft, roughness:0.85}), bg = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), N = 420, im = new THREE.InstancedMesh(bg, bm, N), M4 = new THREE.Matrix4(), cc = new THREE.Color(); let k = 0;
    for (let i = 0; i < 4000 && k < N; i++) { const x = cx + rand(-1700, 1500), z = cz + rand(-900, 2900), L = landAt(x, z); if (L.y < 0.6 || L.y > 40 || L.e < 120) continue;
      const w = rand(14, 30), d = rand(14, 28), h = rand(18, 60); M4.compose(V(x, L.y - 1, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand(0, 3), 0)), V(w, h, d)); im.setMatrixAt(k, M4); im.setColorAt(k, cc.setHSL(rand(0.06, 0.12), rand(0.05, 0.3), rand(0.7, 0.92))); k++; }
    im.count = k; im.castShadow = false; scene.add(im);
    // sailing boats out in the bay
    for (let i = 0; i < 14; i++) { const g = new THREE.Group(), x = cx + rand(-1400, 1400), z = cz + rand(-1200, 3000); if (landAt(x, z).y > -1) continue; const hull = mesh(CG.box, toon(0xf2f2f2), g, 0, 0.3, 0); hull.scale.set(1.6, 0.6, 6);
      const sail = new THREE.Mesh(new THREE.ConeGeometry(2.2, 8, 3, 1, true), toon(0xfbf8f0, {side:THREE.DoubleSide})); sail.scale.set(0.12, 1, 1); sail.position.y = 4.6; g.add(sail); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; scene.add(g);
      R.anim.push((dt, t) => { g.position.y = Math.sin(t + i) * 0.15; g.translateZ(dt * 1.2); }); }
  }
  // ---------------- the cable car: summit station, towers, the cabins gliding over the forest to the Morro da Urca
  function cableCar() {
    const st = place(P_.station(), 34, -(widthAt(34) / 2 + 12), -0.3, Math.PI / 2); const a = st.position.clone().add(V(0, 5, 0)), b = R.urca.clone().add(V(0, 4, 0));
    const st2 = P_.station(); st2.position.copy(R.urca).add(V(0, -4.5, 0)); st2.lookAt(a.x, st2.position.y, a.z); scene.add(st2);
    const mid = a.clone().lerp(b, 0.5); const ml = landAt(mid.x, mid.z); const tw = P_.tower(); tw.position.set(mid.x, ml.y - 1, mid.z); tw.scale.y = Math.max(1, (mix(a.y, b.y, 0.5) - ml.y - 6) / 18); scene.add(tw);
    const curve = (t) => V().copy(a).lerp(b, t).add(V(0, -Math.sin(t * Math.PI) * 18, 0));
    const cab = []; const lm = new THREE.LineBasicMaterial({color:0x2a2a2a});
    for (const o of [-1.2, 1.2]) { const pts = []; for (let i = 0; i <= 40; i++) { const q = curve(i / 40); pts.push(q.x + o, q.y + 3.3, q.z); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); scene.add(new THREE.Line(g, lm)); }
    for (let i = 0; i < 2; i++) { const c = P_.cablecar(); c.castShadow = true; scene.add(c); cab.push(c); }
    R.anim.push((dt, t) => { const u = (t / 40) % 1; cab.forEach((c, i) => { const k = i ? 1 - u : u, q = curve(k); c.position.set(q.x + (i ? 1.2 : -1.2), q.y, q.z); c.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); }); }); }
  // ---------------- each part of the course
  function dress() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    // the summit: railings at the drop, tourists at the lookout, the start gate
    { const [a, b] = zr[0], rail = toon(0x6a5a48), post = new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6);
      for (const sd of [-1, 1]) { const im = new THREE.InstancedMesh(post, rail, 200); let k = 0; for (let s = a + 2; s < b + 20 && k < 200; s += 2.5) { P(s, sd * (W(s) + 0.3), 0.55, _v); im.setMatrixAt(k++, new THREE.Matrix4().setPosition(_v)); } im.count = k; scene.add(im);
        ribbon(a + 2, b + 20, s => [sd * (W(s) + 0.28), sd * (W(s) + 0.32), 1.05, 1.12], rail, {step:2.5}); ribbon(a + 2, b + 20, s => [sd * (W(s) + 0.28), sd * (W(s) + 0.32), 0.55, 0.6], rail, {step:2.5}); }
      const sg = place(P_.sign(), 26, W(26) + 2.2, 0, -0.5); const tx = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px Oswald, sans-serif'; g.textAlign = 'center'; g.fillText('PÃO DE AÇÚCAR', w / 2, 42); g.font = '20px Inter, sans-serif'; g.fillText('Rio de Janeiro', w / 2, 76); });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.05), new THREE.MeshBasicMaterial({map:tx})); sp.position.set(0, 2.2, 0.05); sg.add(sp);
      for (let i = 0; i < 5; i++) { const c = makeChar(Object.assign(outfit(pick(['student', 'retiree', 'bather'])), {extras:['phone']})); c.keepLod = true; const s = 40 + i * 9, d = (i % 2 ? 1 : -1) * (W(s) + 1.6); P(s, d, 0, c.root.position); c.root.rotation.y = headAt(s) + (d > 0 ? -Math.PI / 2 : Math.PI / 2) + rand(-0.4, 0.4); scene.add(c.root); c.cheerMode = i % 2 ? 'selfie' : 'phone'; R.crowd.push(c); }
      for (const [s, d] of [[70, -3], [120, 3.2], [165, -1.5], [215, 2.4], [245, -3.5]]) { const m = place(P_.rock(s), s, d, -0.05, Math.random() * 6); m.scale.setScalar(rand(0.9, 1.2)); obstacle(m, s, d, 0.85, 0.7, 0.9); } }
    // the trail through the forest: logs, rocks, roots, marmosets, a bridge over the stream
    { const [a, b] = zr[1];
      for (const [s, d] of [[a + 40, 1.2], [a + 175, -1.4], [a + 290, 0.8], [a + 400, -0.6], [a + 470, 1.8]]) { const m = place(P_.log(), s, d, 0, Math.PI / 2 + rand(-0.15, 0.15)); m.scale.x = 0.6; obstacle(m, s, d, 1.05, 0.35, 0.48, {log:true}); }
      for (const [s, d] of [[a + 70, -2.4], [a + 125, 2.4], [a + 210, -2.2], [a + 255, 2.6], [a + 330, 2.2], [a + 360, -2.4], [a + 445, 2.5], [a + 505, -2.5]]) { const m = place(P_.rock(s), s, d, -0.05, Math.random() * 6); obstacle(m, s, d, 0.85, 0.7, 0.9); }
      for (const s of [a + 100, a + 235, a + 380]) sagui(s);
      const bs = a + 515; const br = place(P_.bridge(16), bs - 2, 0, 0.12); br.rotation.x = Math.atan(gradeAt(bs)); ribbon(bs - 20, bs + 20, () => [-30, 30, -6.5], new THREE.MeshStandardMaterial({color:0x2a6a7a, roughness:0.15, metalness:0.2, transparent:true, opacity:0.85}), {step:4});
      for (let i = 0; i < 70; i++) { const s = rand(a, b), sd = Math.random() < 0.5 ? -1 : 1, d = sd * (W(s) + rand(0.4, 3)), L = landAt(...(() => { P(s, d, 0, _v); return [_v.x, _v.z]; })());
        const g = VEG.rosette({kind:Math.random() < 0.4 ? 'broad' : 'thin', len:rand(0.6, 1.4), color:pick([0x4a8a3a, 0x6a9a3a, 0x3a7a4a])}); g.position.set(_v.x, L.y, _v.z); g.rotation.y = Math.random() * 6; scene.add(g); }
      for (let i = 0; i < 16; i++) { const s = rand(a + 10, b - 10), d = (Math.random() < 0.5 ? -1 : 1) * (W(s) + rand(2, 6)); P(s, d, 0, _v); const L = landAt(_v.x, _v.z), pm = VEG.palm({h:rand(6, 10), kind:Math.random() < 0.5 ? 'acai' : 'coco'}); pm.position.set(_v.x, L.y, _v.z); pm.rotation.y = Math.random() * 6; scene.add(pm); } }
    // Urca: pastel houses, botecos, the Mureta along the bay with boats, bunting across the street
    { const [a, b] = zr[2], cols = ['#f2c8a0', '#a8d0c8', '#f2e0a0', '#e8b0b8', '#c8d8f0', '#f6f0e4', '#d8e8b0'];
      for (let s = a + 6; s < b - 6; s += rand(8.5, 11)) building(s, -1, 4.2, rand(7, 9), rand(8, 11), Math.random() < 0.6 ? 2 : 3, 'house', pick(cols), 'tile');
      const wall = toon(0xd8d0c0, {roughness:0.85, side:THREE.DoubleSide}); ribbon(a - 8, b + 8, s => [W(s) + 4.0, W(s) + 4.6, 0.95], wall, {step:2}); ribbon(a - 8, b + 8, s => [W(s) + 4.0, W(s) + 4.0, 0.95, -3], wall, {step:2, uA:0, uB:1}); ribbon(a - 8, b + 8, s => [W(s) + 4.6, W(s) + 4.6, -3, 0.95], wall, {step:2, uA:0, uB:1});
      for (let i = 0; i < 10; i++) { const s = a + 20 + i * 44, m = P_.boat(pick([0x1d5f9f, 0xd8302a, 0x2a8a4a, 0xf2c400, 0xe86a10])); place(m, s, W(s) + rand(14, 40), -0.15 - yAt(s), rand(0, 6)); R.anim.push((dt, t) => { m.rotation.z = Math.sin(t * 0.9 + i) * 0.05; }); }
      for (let i = 0; i < 6; i++) { const s = a + 30 + i * 70, c = makeChar(outfit(pick(['retiree', 'student', 'bather', 'artist']))); c.keepLod = true; P(s, W(s) + 3.3, 0.17, c.root.position); c.root.rotation.y = headAt(s) - Math.PI / 2; scene.add(c.root); c.cheerMode = i % 3 ? 'cheer' : 'talk'; R.crowd.push(c); }
      for (const s of [a + 60, a + 230, a + 380]) { for (let k = 0; k < 3; k++) { const m = place(P_.table(), s + k * 2.3, -(W(s) + 1.6), 0.17, rand(0, 2)); } place(P_.parasol(0xf2c400), s + 2.3, -(W(s) + 2.9), 0.17); }
      for (const [s, d] of [[a + 95, -(W(a + 95) - 1.1)], [a + 300, -(W(a + 300) - 1.2)]]) { const m = place(P_.table(), s, d, 0.02, 0.4); obstacle(m, s, d, 1.05, 1.0, 1.0); }
      { const s = a + 160, d = W(a + 160) - 1.4, m = place(P_.cocoCart(), s, d, 0.02, Math.PI / 2); obstacle(m, s, d, 1.0, 0.8, 1.6); }
      { const s = a + 265, m = makeVehicle('taxiRio', 0xf2c400); place(m.g, s, W(s) - 1.5, 0.02); obstacle(m.g, s, W(s) - 1.5, 1.05, 2.3, 1.6); }
      for (const s of [a + 120, a + 340]) { const m = place(P_.cone(), s, 0.5, 0.02); obstacle(m, s, 0.5, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); const m2 = place(P_.cone(), s + 1.5, -1.6, 0.02); obstacle(m2, s + 1.5, -1.6, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); }
      bunting(a + 40, b - 10, 22); for (let s = a + 10; s < b; s += 26) place(P_.lamp(), s, W(s) + 3.6, 0.17, -Math.PI / 2); }
    // Botafogo: towers with balconies, palms, a bus at its stop, roadworks
    { const [a, b] = zr[3], cols = ['#f2efe8', '#e8dcc8', '#d8e0e8', '#f0e4d0', '#e0e8e0'];
      for (const sd of [-1, 1]) for (let s = a + 4; s < b; s += rand(20, 28)) building(s, sd, 4.5, rand(16, 22), rand(14, 18), rand(6, 13) | 0, Math.random() < 0.25 ? 'glass' : 'tower', pick(cols), 'tank');
      for (let s = a + 12; s < b - 6; s += 16) for (const sd of [-1, 1]) { P(s, sd * (W(s) + 2.2), 0.17, _v); const pm = VEG.palm({h:rand(7, 10)}); pm.position.copy(_v); scene.add(pm); }
      for (let s = a + 6; s < b; s += 30) for (const sd of [-1, 1]) place(P_.lamp(), s, sd * (W(s) + 1.0), 0.17, sd < 0 ? Math.PI / 2 : -Math.PI / 2);
      { const s = a + 70, bus = makeVehicle('bus', 0x1d6ab8); place(bus.g, s, W(s) - 1.7, 0.02); obstacle(bus.g, s, W(s) - 1.7, 1.45, 5.8, 3.2); }
      { const s = a + 150; for (let k = 0; k < 2; k++) { const m = place(P_.barrier(), s + k * 0.4, -W(s) + 1.2 + k * 2.0, 0.02); obstacle(m, s + k * 0.4, -W(s) + 1.2 + k * 2.0, 1.0, 0.35, 1.0); } for (let k = 0; k < 4; k++) { const m = place(P_.cone(), s - 6 + k * 1.6, -W(s) + 1.0 + k * 0.9, 0.02); obstacle(m, s - 6 + k * 1.6, -W(s) + 1.0 + k * 0.9, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); } }
      { const s = a + 230, t = makeVehicle('taxiRio', 0xf2c400); place(t.g, s, -W(s) + 1.5, 0.02, Math.PI); obstacle(t.g, s, -W(s) + 1.5, 1.05, 2.3, 1.6); }
      { const s = a + 285, m = place(P_.hotdog(), s, 1.4, 0.02, Math.PI / 2); obstacle(m, s, 1.4, 0.9, 0.6, 1.4); }
      walkers(a, b, 7);
      place(P_.newsstand(), a + 110, -(W(a + 110) + 2.4), 0.17, Math.PI / 2); place(P_.newsstand(), a + 260, W(a + 260) + 2.4, 0.17, -Math.PI / 2); }
    // the Túnel Novo: tiled walls, a lit ceiling, speed pads, a broken-down car
    { const [a, b] = zr[4], t0 = a + 2, t1 = b - 2, wm = stdMat({map:TEX.tiles, roughness:0.4, side:THREE.DoubleSide}), cm = toon(0x4a4a4c, {roughness:0.9, side:THREE.DoubleSide}), H = 6.2;
      for (const sd of [-1, 1]) ribbon(t0, t1, s => [sd * W(s), sd * W(s), 0, H], wm, {uA:0, uB:1.5, tile:4, step:2});
      ribbon(t0, t1, s => [-W(s), W(s), H, H], cm, {step:2}); ribbon(t0, t1, s => [-W(s) - 1.5, W(s) + 1.5, H + 1.2, H + 1.2], toon(0x4a6a3a), {step:4});
      const lamp = new THREE.MeshBasicMaterial({color:0xffc070}); for (let s = t0 + 2; s < t1; s += 7) { const m = new THREE.Mesh(CG.box, lamp); place(m, s, 0, H - 0.08); m.scale.set(2.6, 0.08, 0.5); for (const sd of [-1, 1]) { const w2 = new THREE.Mesh(CG.box, lamp); place(w2, s, sd * (W(s) - 0.05), 4.2); w2.scale.set(0.06, 0.12, 1.4); } }
      const portal = (s, fwd) => { const g = new THREE.Group(); place(g, s, 0, 0); const wl = toon(0x8a8478, {roughness:0.85}); const w = W(s) * 2 + 16;
        for (const sd of [-1, 1]) mesh(CG.box, wl, g, sd * (W(s) + 4), H / 2 + 3, 0).scale.set(8, H + 6, 1.6); mesh(CG.box, wl, g, 0, H + 3, 0).scale.set(w, 6, 1.6);
        const tx = canvasTex(512, 96, (q, ww, hh) => { q.fillStyle = '#26303a'; q.fillRect(0, 0, ww, hh); q.fillStyle = '#fff'; q.font = 'bold 52px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('TÚNEL NOVO', ww / 2, hh / 2 + 2); });
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(7, 1.3), new THREE.MeshBasicMaterial({map:tx})); sg.position.set(0, H + 1.6, fwd * 0.82); sg.rotation.y = fwd > 0 ? Math.PI : 0; g.add(sg); };
      portal(t0, -1); portal(t1, 1);
      const padT = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(180,90,255,.9)'; for (const y of [8, 30]) { g.beginPath(); g.moveTo(6, y + 22); g.lineTo(32, y); g.lineTo(58, y + 22); g.lineTo(46, y + 22); g.lineTo(32, y + 10); g.lineTo(18, y + 22); g.fill(); } });
      const pm = new THREE.MeshBasicMaterial({map:padT, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3}); for (const [s, d] of [[a + 40, 0], [a + 95, -2.5], [a + 150, 2.5], [a + 195, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2).rotateX(-Math.PI / 2), pm); place(m, s, d, 0.05); R.pads.push({s, d, w:2.6, len:1.6}); R.anim.push((dt, t) => { m.material.opacity = 0.65 + Math.sin(t * 8) * 0.3; }); }
      { const s = a + 120, car = makeVehicle('sedan', 0x8a8a8a); place(car.g, s, -W(s) + 1.5, 0.02); obstacle(car.g, s, -W(s) + 1.5, 1.05, 2.3, 1.6); car.indicate && car.indicate('H'); R.anim.push(dt => car.tick && car.tick(dt));
        for (let k = 0; k < 3; k++) { const m = place(P_.cone(), s - 5 - k * 2.5, -W(s) + 1.2 + k * 0.6, 0.02); obstacle(m, s - 5 - k * 2.5, -W(s) + 1.2 + k * 0.6, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); } } }
    // Copacabana: the wavy promenade, kiosks, umbrellas on the sand, the sea, the crowd at the finish
    { const [a, b] = zr[5], cols = ['#f2efe8', '#e8dcc8', '#f0e4d0', '#e8e0f0', '#dfeef0'];
      for (let s = a + 4; s < b + 20; s += rand(22, 30)) building(s, -1, 4 + 11 + 5 + 1, rand(18, 26), rand(16, 20), rand(9, 15) | 0, Math.random() < 0.2 ? 'glass' : 'tower', pick(cols), 'tank');
      for (let s = a + 10; s < b; s += 18) { P(s, -(W(s) + 2.0), 0.17, _v); const pm = VEG.palm({h:rand(8, 11)}); pm.position.copy(_v); scene.add(pm); }
      for (let s = a + 30; s < b; s += 55) { place(P_.kiosk(), s, W(s) + 9.5, 0.12 - 0.3, -Math.PI / 2); for (let k = 0; k < 3; k++) place(P_.table(), s + (k - 1) * 2.6, W(s) + 5.4, 0.17, rand(0, 2)); }
      const umb = [0xd8302a, 0x1d8a3a, 0xf2c400, 0x1d5fa8, 0xe86a10, 0xf2f2f2]; for (let i = 0; i < 90; i++) { const s = rand(a, b + 40), e = rand(16, 62); P(s, W(s) + e, 0, _v); const L = landAt(_v.x, _v.z); if (L.y < 0.15) continue; const c = pick(umb), m = P_.parasol(c); m.position.set(_v.x, L.y, _v.z); m.rotation.y = Math.random() * 6; scene.add(m);
        for (let k = 0; k < 2; k++) { const ch = P_.beachChair(pick(umb)); ch.position.set(_v.x + rand(-1.4, 1.4), L.y, _v.z + rand(-1.4, 1.4)); ch.rotation.y = headAt(s) - Math.PI / 2 + rand(-0.5, 0.5); scene.add(ch); } }
      { const s = a + 140; P(s, W(s) + 30, 0, _v); const L = landAt(_v.x, _v.z), m = P_.volley(); m.position.set(_v.x, L.y, _v.z); m.rotation.y = headAt(s); scene.add(m); }
      { const s = a + 210; P(s, W(s) + 48, 0, _v); const L = landAt(_v.x, _v.z), m = P_.posto(); m.position.set(_v.x, L.y, _v.z); m.rotation.y = headAt(s) - Math.PI / 2; scene.add(m); }
      for (let i = 0; i < 6; i++) { const s = a + 40 + i * 55, c = makeChar(outfit('bather')); c.keepLod = true; P(s, W(s) + rand(20, 50), 0, _v); const L = landAt(_v.x, _v.z); c.root.position.set(_v.x, L.y, _v.z); c.root.rotation.y = headAt(s) - Math.PI / 2 + rand(-1, 1); scene.add(c.root); c.cheerMode = pick(['cheer', 'bather', 'talk']); R.crowd.push(c); }
      { const s = a + 70; const m = place(P_.cocoCart(), s, -(W(s) - 1.2), 0.02, Math.PI / 2); obstacle(m, s, -(W(s) - 1.2), 1.0, 0.8, 1.6); }
      { const s = a + 175; const m = place(P_.parasol(0xd8302a), s, 1.0, 0.02, 0); m.rotation.z = 1.25; m.position.y += 0.6; obstacle(m, s, 1.0, 1.2, 1.1, 1.2, {say:'⛱️ ' + TX('umbrella')}); }
      { const s = a + 250; for (let k = 0; k < 3; k++) { const m = place(P_.table(), s + k * 1.2, W(s) - 1.0 - k * 1.3, 0.02, k); obstacle(m, s + k * 1.2, W(s) - 1.0 - k * 1.3, 1.0, 1.0, 1.0); } }
      walkers(a, C.FIN - 140, 8);
      // the finish: crowd barriers, fans with flags, the arch, the chequered line
      const fin = C.FIN; for (let s = fin - 130; s < fin + 30; s += 2.4) for (const sd of [-1, 1]) place(P_.crowdBar(), s, sd * (W(s) + 0.4), 0.17, 0);
      for (let i = 0; i < 14; i++) { const s = fin - 110 + i * 9 + rand(-2, 2), sd = i % 2 ? 1 : -1, c = makeChar(outfit(pick(['student', 'bather', 'retiree', 'worker', 'uni']))); c.keepLod = true; P(s, sd * (W(s) + 1.3), 0.17, c.root.position); c.root.rotation.y = headAt(s) + (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + rand(-0.3, 0.3); scene.add(c.root);
        if (i % 3 === 0) { try { giveFlag(c, 'br'); c.cheerMode = 'flag'; } catch (e) { c.cheerMode = 'cheer'; } } else c.cheerMode = 'cheer'; R.crowd.push(c); }
      gate(fin, TX('finishBanner'), false); }
    gate(START_S, TX('startBanner'), true);
  }
  function gate(s, text, start) { const g = new THREE.Group(); place(g, s, 0, 0); const W = widthAt(s) / 2 + 0.9;
    for (const sd of [-1, 1]) { const l = P_.gateLeg(); l.position.set(sd * W, 0, 0); g.add(l); }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, W * 2 + 1, 16), toon(start ? 0x1d8a3a : 0xf2c400)); bar.rotation.z = Math.PI / 2; bar.position.y = 5.6; g.add(bar);
    const tx = canvasTex(1024, 128, (q, w, h) => { q.fillStyle = start ? '#1d8a3a' : '#f2c400'; q.fillRect(0, 0, w, h); q.fillStyle = start ? '#f2c400' : '#1d5fa8'; q.fillRect(0, 0, w, 10); q.fillRect(0, h - 10, w, 10); q.fillStyle = start ? '#fff' : '#0e3a1e'; q.font = 'bold 74px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, w / 2, h / 2 + 4); });
    for (const f of [-1, 1]) { const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 1, 1.3), new THREE.MeshBasicMaterial({map:tx})); bn.position.set(0, 4.7, f * 0.52); bn.rotation.y = f > 0 ? 0 : Math.PI; g.add(bn); }
    const ck = canvasTex(128, 16, (q, w, h) => { for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { q.fillStyle = (i + j) % 2 ? '#111' : '#fff'; q.fillRect(i * 8, j * 8, 8, 8); } }); ck.magFilter = THREE.NearestFilter;
    const line = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 1.6, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:ck, polygonOffset:true, polygonOffsetFactor:-3})); line.position.y = 0.05; g.add(line);
    if (start) { R.lights = []; for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({color:0x301010})); l.position.set(-0.9 + i * 0.9, 6.5, -0.2); g.add(l); R.lights.push(l); } } }
  function walkers(a, b, n) {   // people on the pavements: they stroll along, chat, film the race go by
    for (let i = 0; i < n; i++) { const s = rand(a + 10, b - 10), sd = Math.random() < 0.5 ? -1 : 1, c = makeChar(outfit(pick(['student', 'retiree', 'bather', 'worker', 'business', 'grandma', 'uni']))); c.keepLod = true; scene.add(c.root);
      const o = {s, d:sd * (widthAt(s) / 2 + rand(1.2, 3.2)), v:rand(0.9, 1.4) * (Math.random() < 0.5 ? -1 : 1), watch:Math.random() < 0.4}; c.cheerMode = o.watch ? pick(['cheer', 'phone', 'film']) : 'walk'; R.crowd.push(c);
      R.anim.push((dt) => { if (!o.watch) o.s = cl(o.s + o.v * dt, a, b); P(o.s, o.d, 0.17, c.root.position); c.root.rotation.y = headAt(o.s) + (o.watch ? (o.d > 0 ? -Math.PI / 2 : Math.PI / 2) : o.v > 0 ? 0 : Math.PI); if (o.s <= a || o.s >= b) o.v = -o.v; }); } }
  function bunting(s0, s1, every) { const pos = [], col = [], cs = [0x1d8a3a, 0xf2c400, 0x1d5fa8, 0xf2f2f2].map(lc);
    for (let s = s0; s < s1; s += every) { const A = P(s, -(widthAt(s) / 2 + 4.5), 6.2), B = P(s + 6, widthAt(s) / 2 + 3.6, 5.6); for (let i = 0; i < 22; i++) { const t = i / 22, t2 = (i + 0.6) / 22, sag = (t) => -Math.sin(t * Math.PI) * 1.2;
      const p1 = A.clone().lerp(B, t).add(V(0, sag(t), 0)), p2 = A.clone().lerp(B, t2).add(V(0, sag(t2), 0)), m = p1.clone().lerp(p2, 0.5).add(V(0, -0.45, 0)); pos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, m.x, m.y, m.z); const c = cs[i % 4]; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide}))); }
  function sagui(s) { const W = widthAt(s) / 2, m = P_.sagui(); m.scale.setScalar(1.6); scene.add(m); const o = obstacle(null, s, -W, 0.35, 0.4, 0.5, {soft:true, say:'🐒 ' + TX('saguis')}); let ph = Math.random() * 6, run = 0;
    o.flee = () => { run = 1.2; };
    R.anim.push((dt) => { ph += dt * 0.32; const u = (Math.sin(ph) + 1) / 2; o.d = mix(-W - 1, W + 1, u); if (run > 0) run -= dt;
      P(s, o.d, Math.abs(Math.sin(ph * 30)) * 0.12 + (run > 0 ? run * 1.6 : 0), m.position); m.rotation.y = headAt(s) + (Math.cos(ph) > 0 ? -Math.PI / 2 : Math.PI / 2); o.gone = run > 0; }); }
  function items() {   // ramps, speed and shield tokens along the course
    const zr = C.zr, rm = {0:stdMat({map:TEX.granite, roughness:0.8}), 1:stdMat({color:0x7a5a3a, roughness:1}), 2:stdMat({map:TEX.planks, roughness:0.8}), 3:stdMat({map:TEX.planks, roughness:0.8}), 5:stdMat({map:TEX.planks, roughness:0.8})};
    const ramp = (s, d, w, z) => { const L = 3.2, h = 0.85, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(L, 0); sh.lineTo(L, h); sh.lineTo(0, 0); const g = new THREE.ExtrudeGeometry(sh, {depth:w, bevelEnabled:false}); g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0);
      const m = new THREE.Mesh(g, rm[z] || rm[2]); m.castShadow = m.receiveShadow = true; place(m, s, d, 0.01); m.rotation.x = Math.atan(gradeAt(s)); R.ramps.push({s0:s, s1:s + L, d, w, h, k:0.34});
      const ar = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.6, 0.8).rotateX(-Math.PI / 2 + Math.atan(h / L)), new THREE.MeshBasicMaterial({color:0xffd400, transparent:true, opacity:0.85})); ar.position.set(0, h / 2 + 0.03, L / 2); m.add(ar); };
    const Z = (z, f) => zr[z][0] + f;
    [[Z(0, 95), 2.5, 3, 0], [Z(0, 200), -2.2, 3, 0], [Z(1, 85), 0, 3, 1], [Z(1, 265), 1.6, 2.8, 1], [Z(1, 420), -1.6, 2.8, 1], [Z(2, 130), 2.6, 3, 2], [Z(2, 395), -2.6, 3, 2], [Z(3, 110), 0, 3.4, 3], [Z(3, 255), 3.2, 3, 3], [Z(5, 120), -3.2, 3.2, 5], [Z(5, 300), 2.4, 3.2, 5]].forEach(q => ramp(...q));
    // over every ramp, high in the air: only a jump reaches it
    ['boost', 'boost', 'boost', 'coco', 'boost', 'mate', 'boost', 'boost', 'shield', 'boost', 'mega'].forEach((k, i) => { const q = R.ramps[i]; if (q) token(k, q.s1 + 5.5, q.d, true); });
    // on the ground: a megaphone where the rivals are close ahead, shields before the trap-dense stretches, coconut water on the slippery dirt, mate on the long flats, açaí on the straights (often beside a hazard)
    [[0, 40, 'mega', 0], [0, 150, 'boost', -0.28], [0, 245, 'shield', 0.22], [1, 30, 'coco', 0.22], [1, 150, 'shield', -0.22], [1, 212, 'boost', 0.3], [1, 345, 'boost', -0.28], [1, 462, 'shield', 0.26], [1, 500, 'mega', 0],
     [2, 22, 'mate', -0.22], [2, 205, 'boost', 0.3], [2, 286, 'shield', -0.26], [2, 332, 'mega', 0], [3, 15, 'mate', 0.26], [3, 195, 'boost', -0.3], [3, 300, 'coco', 0.22], [4, 62, 'mega', 0], [4, 162, 'boost', 0.26],
     [5, 25, 'boost', 0.26], [5, 160, 'shield', -0.26], [5, 212, 'mate', 0.22], [5, 335, 'mega', 0]].forEach(([z, f, k, df]) => { const s = Z(z, f); token(k, s, df * widthAt(s)); }); }
  // ---------------- a trail motorbike for the militiamen
  function motoBike(col) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
    const b = PROP.B(); b.rbox(0.36, 0.26, 0.62, 0.1, 0, 0.92, 0.12, col); b.box(0.3, 0.1, 0.62, 0, 0.98, -0.34, 0x1a1a1a); b.box(0.4, 0.34, 0.42, 0, 0.6, -0.02, 0x3a3a3a); b.cyl(0.05, 0.05, 0.9, 8, 0.2, 0.62, -0.45, 0xb8b8b8, 1.25, 0, 0);
      b.box(0.06, 0.06, 0.9, 0, 0.78, 0.25, 0x2a2a2a, -0.6); for (const x of [-0.1, 0.1]) b.box(0.04, 0.75, 0.04, x, 0.72, 0.6, 0xb8b8b8, 0.45); b.box(0.7, 0.04, 0.04, 0, 1.12, 0.42, 0x1a1a1a); b.cyl(0.08, 0.08, 0.08, 10, 0, 0.98, 0.62, 0xfff4c8, Math.PI / 2);
      b.box(0.2, 0.05, 0.5, 0, 0.68, 0.72, col, -0.3); b.box(0.2, 0.05, 0.5, 0, 0.62, -0.75, col, 0.35); for (const x of [-0.2, 0.2]) b.box(0.14, 0.03, 0.06, x, 0.36, -0.1, 0x555555); b.box(0.22, 0.16, 0.02, 0, 0.74, -0.98, 0xf2f2f2);
    const bm = new THREE.Mesh(b.build(), VCM); bm.castShadow = true; body.add(bm);
    const wg = vxBikeWheelGeo(0.33, 0.06, 0), wm = vcM({roughness:0.7}), wheels = [], front = [];
    for (const z of [0.7, -0.65]) { const pv = new THREE.Group(); pv.position.set(0, 0.33, z); g.add(pv); const w = new THREE.Mesh(wg, wm); w.userData.r = 0.33; w.castShadow = true; pv.add(w); wheels.push(w); if (z > 0) front.push(pv); }
    return {g, body, wheels, front}; }
  // ---------------- life and detail: shopfronts, trees, fishermen, butterflies and birds, kites, traffic, the rally at the finish
  function holdProp(c, obj) {   // a prop in the right hand; once the character's model has loaded it moves onto the model's hand
    c.handR.add(obj); let t = 0; R.anim.push((dt) => { if (obj.userData.done) return; t += dt; if (c.glb) { obj.userData.done = true; try { adoptProp(c, obj, 1); } catch (e) {} } else if (t > 8) obj.userData.done = true; }); }
  function signTex(text, col) { return canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#fffdf4'; g.fillRect(0, 0, w, h); g.strokeStyle = col; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#14161c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = String(text).split(' '), lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; g.font = 'bold 34px Oswald, sans-serif'; if (g.measureText(t).width > w - 36 && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur);
    const fs = lines.length > 2 ? 28 : 34; g.font = `bold ${fs}px Oswald, sans-serif`; lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (fs + 4))); }); }
  function placard(c, text, col) { const g = new THREE.Group(), pole = mesh(CG.stick, toon(0x8a6a40), g, 0, -0.62, 0); pole.scale.y = 1.4;
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.44), new THREE.MeshBasicMaterial({map:signTex(text, col), side:THREE.DoubleSide})); bd.position.set(0, -1.35, 0); bd.rotation.x = Math.PI; g.add(bd); holdProp(c, g); c.cheerMode = 'flag'; }
  function polish() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    // shopfronts: an awning and a painted sign on the ground floor of the towers that face the street
    const shops = ['PADARIA', 'FARMÁCIA', 'LANCHONETE', 'SUCOS', 'SORVETERIA', 'PAPELARIA', 'BAR', 'RESTAURANTE', 'MERCADINHO', 'ÓTICA', 'LIVRARIA', 'AÇAÍ'], aw = [0x1d8a3a, 0xd8302a, 0x1d5fa8, 0xe86a10, 0xf2c400, 0x8a3ac8];
    R.blds.forEach((b, i) => { if (b.kind === 'house' || (b.z !== 3 && b.z !== 5)) return; const sd = b.side, ac = aw[i % aw.length];
      const a = mesh(CG.box, toon(ac, {roughness:0.7}), b.m, sd * (b.w / 2 + 0.8), 3.35, 0); a.scale.set(1.6, 0.12, b.dpt * 0.86); a.rotation.z = sd * 0.18;
      const tx = canvasTex(256, 48, (g, w, h) => { g.fillStyle = '#' + new THREE.Color(ac).getHexString(); g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px Oswald, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(shops[i % shops.length], w / 2, h / 2 + 2); });
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(b.dpt * 0.6, b.dpt * 0.6 * 48 / 256), new THREE.MeshBasicMaterial({map:tx})); sg.position.set(sd * (b.w / 2 + 0.03), 4.1, 0); sg.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; b.m.add(sg);
      const gl = mesh(CG.box, stdMat({color:0x2a3a44, roughness:0.15, metalness:0.3}), b.m, sd * (b.w / 2 + 0.01), 1.6, 0); gl.scale.set(0.05, 2.4, b.dpt * 0.8); });
    // the summit: coin telescopes at the railing, flags on poles
    { const tel = prop('tele', b => { b.cyl(0.06, 0.08, 1.0, 8, 0, 0.5, 0, 0x6a6a6a); b.box(0.36, 0.22, 0.26, 0, 1.12, 0, 0x2a5a9a); for (const x of [-0.08, 0.08]) b.cyl(0.06, 0.07, 0.34, 10, x, 1.15, 0.2, 0x1a1a1a, Math.PI / 2); });
      place(tel, 52, W(52) + 0.8, 0, -Math.PI / 2); for (const s of [88, 132]) place(prop('tele', () => {}), s, W(s) + 0.8, 0, -Math.PI / 2);
      for (const s of [6, 18, 30]) for (const sd of [-1, 1]) { const g = new THREE.Group(); place(g, s, sd * (W(s) + 1.0), 0); mesh(CG.stick, toon(0xd8d8d8, {metalness:0.6}), g, 0, 2.2, 0).scale.y = 4.4; const f = flagMesh('br', 1.2, 0.84); f.position.set(0.62, 3.9, 0); f.userData.wave = true; g.add(f); R.anim.push((dt, t) => { f.rotation.y = Math.sin(t * 2.2 + s) * 0.25; }); } }
    // the Atlantic forest: butterflies along the trail, birds over the canopy
    { const [a, b] = zr[1], wingT = [0x2a6ae0, 0xf08a20, 0xf2d020, 0xffffff].map(c => new THREE.MeshBasicMaterial({color:c, side:THREE.DoubleSide})), wg = new THREE.CircleGeometry(0.09, 6);
      for (let i = 0; i < 26; i++) { const s = rand(a, b), d = (Math.random() < 0.5 ? -1 : 1) * (W(s) + rand(-0.5, 2.5)), g = new THREE.Group(), m = pick(wingT), L = new THREE.Mesh(wg, m), Rw = new THREE.Mesh(wg, m); L.position.x = -0.08; Rw.position.x = 0.08; g.add(L, Rw); scene.add(g); const ph = Math.random() * 6;
        R.anim.push((dt, t) => { const f = Math.sin(t * 22 + ph); L.rotation.y = f * 1.1; Rw.rotation.y = -f * 1.1; P(s + Math.sin(t * 0.4 + ph) * 2.5, d + Math.cos(t * 0.5 + ph) * 1.2, 1.2 + Math.sin(t * 1.3 + ph) * 0.5, g.position); g.rotation.y = t * 0.6 + ph; }); }
      const bm = new THREE.MeshBasicMaterial({color:0x1a1a1a, side:THREE.DoubleSide}), bgeo = new THREE.BufferGeometry(); bgeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.3, -0.9, 0.15, -0.1, 0, 0, -0.2, 0, 0, 0.3, 0.9, 0.15, -0.1, 0, 0, -0.2], 3));
      for (let f = 0; f < 3; f++) { const c0 = P(a + 120 + f * 170, -40 + f * 30, 45 + f * 8, V()); for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(bgeo, bm); scene.add(m); const o = (i - 3) * 2.2, k = Math.abs(i - 3) * 1.6, rr = 40 + f * 12;
        R.anim.push((dt, t) => { const an = t * 0.18 + f * 2; m.position.set(c0.x + Math.cos(an) * rr + Math.cos(an + 1.57) * o, c0.y + Math.sin(t * 3 + i) * 0.4, c0.z + Math.sin(an) * rr + Math.sin(an + 1.57) * o - k); m.rotation.y = -an; m.scale.y = 1 + Math.sin(t * 9 + i) * 0.6; }); } } }
    // Urca: almond trees on the pavement, fishermen at the Mureta
    { const [a, b] = zr[2]; for (let s = a + 14; s < b - 10; s += 26) { P(s, -(W(s) + 1.6), 0.17, _v); const t = VEG.tree({h:rand(6, 8), r:rand(2.4, 3.2), color:pick([0x4a8a3a, 0x5a9a3e, 0x6a8a30])}); t.position.copy(_v); t.rotation.y = Math.random() * 6; scene.add(t); }
      for (let i = 0; i < 4; i++) { const s = a + 70 + i * 95, c = makeChar(outfit(pick(['retiree', 'worker', 'grandpa']), false)); c.keepLod = true; P(s, W(s) + 3.55, 0.17, c.root.position); c.root.rotation.y = headAt(s) - Math.PI / 2; scene.add(c.root);
        const rod = new THREE.Group(), st = mesh(CG.stick, toon(0x3a2a1a), rod, 0, -1.2, 0); st.scale.y = 2.6; holdProp(c, rod); c.cheerMode = 'hold'; R.crowd.push(c); } }
    // Copacabana: kites over the sand, a game of footvolley, the traffic on the other carriageway
    { const [a, b] = zr[5], kc = ['#d8302a', '#1d8a3a', '#f2c400', '#1d5fa8', '#e86a10', '#8a3ac8'];
      for (let i = 0; i < 9; i++) { const s = rand(a + 20, b + 40), d = W(s) + rand(25, 90), y = rand(22, 42), col = kc[i % kc.length];
        const tx = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = col; g.beginPath(); g.moveTo(w / 2, 2); g.lineTo(w - 4, h / 2); g.lineTo(w / 2, h - 2); g.lineTo(4, h / 2); g.closePath(); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(w / 2, 2); g.lineTo(w / 2, h - 2); g.moveTo(4, h / 2); g.lineTo(w - 4, h / 2); g.stroke(); });
        const k = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), new THREE.MeshBasicMaterial({map:tx, transparent:true, side:THREE.DoubleSide})); scene.add(k); const base = P(s, d, y, V()), gnd = P(s - 10, d - 25, 1, V()), lg = new THREE.BufferGeometry().setFromPoints([gnd, base]); const ln = new THREE.Line(lg, new THREE.LineBasicMaterial({color:0xeeeeee, transparent:true, opacity:0.5})); scene.add(ln);
        R.anim.push((dt, t) => { k.position.set(base.x + Math.sin(t * 0.7 + i) * 2, base.y + Math.sin(t * 1.1 + i * 2) * 1.2, base.z + Math.cos(t * 0.6 + i) * 2); k.rotation.set(0.3, Math.sin(t * 0.5 + i) * 0.4, Math.sin(t * 1.4 + i) * 0.3); const pp = ln.geometry.attributes.position; pp.setXYZ(1, k.position.x, k.position.y, k.position.z); pp.needsUpdate = true; }); }
      { const s = a + 140; for (let i = 0; i < 4; i++) { const c = makeChar(outfit('bather')); c.keepLod = true; P(s + (i % 2 ? 3 : -3), W(s) + 30 + (i < 2 ? -3 : 3), 0, _v); const L = landAt(_v.x, _v.z); c.root.position.set(_v.x, L.y, _v.z); c.root.rotation.y = headAt(s) + (i < 2 ? -Math.PI / 2 : Math.PI / 2); scene.add(c.root); c.cheerMode = 'play'; R.crowd.push(c); }
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), toon(0xf2f2f2)); scene.add(ball); R.anim.push((dt, t) => { const u = (Math.sin(t * 1.3) + 1) / 2; P(s, W(s) + 27 + u * 6, 0, _v); const L = landAt(_v.x, _v.z); ball.position.set(_v.x, L.y + 1.2 + Math.abs(Math.sin(t * 1.3 * Math.PI / 2)) * 3.2, _v.z); }); }
      const lanes = [-(W(a) + 4 + 2.8), -(W(a) + 4 + 8.2)]; for (let i = 0; i < 6; i++) { const car = makeVehicle(pick(['sedan', 'taxiRio', 'suv', 'taxiRio', 'bus', 'sedan']), pick([0xf2c400, 0xd8d8d8, 0x2a4a8a, 0x8a1c1c])); scene.add(car.g); let s = a + i * 70; const lane = lanes[i % 2], sp = rand(9, 13);
        R.anim.push((dt) => { s -= sp * dt; if (s < a - 30) s = b + 30; P(s, lane, 0.03, car.g.position); car.g.rotation.y = headAt(s) + Math.PI; try { vxRoll(car, sp * dt, dt); } catch (e) {} }); } }
    // the rally on the seafront: a banner across the avenue, placards in the crowd, balloons at the arch
    { const fin = C.FIN, s = fin - 64, g = new THREE.Group(); place(g, s, 0, 0); const w = W(s) * 2 + 6; for (const sd of [-1, 1]) mesh(CG.cyl, toon(0xd8d8d8, {metalness:0.5}), g, sd * w / 2, 3.5, 0).scale.set(0.12, 7, 0.12);
      const tx = canvasTex(1024, 128, (q, ww, hh) => { q.fillStyle = '#1d5fa8'; q.fillRect(0, 0, ww, hh); q.fillStyle = '#f2c400'; q.fillRect(0, 0, ww, 12); q.fillRect(0, hh - 12, ww, 12); q.fillStyle = '#fff'; q.font = 'bold 64px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(TX('rallyBanner'), ww / 2, hh / 2 + 3); });
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 8, 16, 1), new THREE.MeshBasicMaterial({map:tx, side:THREE.DoubleSide})); bn.position.y = 6.2; g.add(bn); R.anim.push((dt, t) => { const pp = bn.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 0.4 + t * 3) * 0.15); pp.needsUpdate = true; });
      const pls = TX('placards'), pc = ['#1d8a3a', '#1d5fa8', '#f2c400', '#d8302a']; let k = 0; R.crowd.forEach(c => { if (c.cheerMode === 'cheer' && c.root.position.distanceTo(P(fin - 60, 0, 0, V())) < 75 && k < 8) { placard(c, pls[k % pls.length], pc[k % pc.length]); k++; } });
      for (let i = 0; i < 8; i++) { const sd = i % 2 ? 1 : -1, s2 = fin - 115 + i * 7, c = makeChar(outfit(pick(['student', 'uni', 'retiree', 'worker', 'artist']))); c.keepLod = true; P(s2, sd * (W(s2) + 2.4), 0.17, c.root.position); c.root.rotation.y = headAt(s2) + (sd > 0 ? -Math.PI / 2 : Math.PI / 2); scene.add(c.root); R.crowd.push(c); placard(c, pls[(i + 3) % pls.length], pc[i % pc.length]); }
      const bc = [0x1d8a3a, 0xf2c400, 0x1d5fa8, 0xf2f2f2]; for (const sd of [-1, 1]) { const base = P(fin, sd * (W(fin) + 0.9), 5.4, V()); for (let i = 0; i < 9; i++) { const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), toon(bc[i % 4], {roughness:0.3})); b2.scale.y = 1.2; scene.add(b2); const o = V(rand(-0.8, 0.8), rand(0.6, 2.2), rand(-0.8, 0.8)); R.anim.push((dt, t) => { b2.position.copy(base).add(o).add(V(Math.sin(t * 1.5 + i) * 0.15, Math.sin(t * 2 + i) * 0.1, 0)); }); } } }
  }
  function buildWorld() {
    textures(); const T = terrain(); sea(); roads(); landmarks(); cableCar(); forest(T); dress(); try { polish(); } catch (e) { console.error(e); } items();
    R.anim.push(() => {}); }
  return {play, update, active:() => !!R, _R:() => R, _C:() => C, P:(s, d, y) => P(s, d, y)};
})();
window.DOWNHILL = DOWNHILL;
