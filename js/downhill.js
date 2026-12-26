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
    [500, 0.18, 0, 14, 5], [900, 0, 0, 14, 5]];   // the avenue runs on far beyond the finish line, towards the Leme
  const END_Y = 2.4, START_S = 12, RUNOUT = 970;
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
  // a soft contact shadow on the ground under a racer (not on the bike, which leans, tips and leaves the ground)
  let SHT = null; const shadowTex = () => SHT || (SHT = (() => { const t = canvasTex(64, 128, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 14; i++) { const k = i / 13; g.fillStyle = 'rgba(0,0,0,0.085)'; g.beginPath(); g.ellipse(w / 2, h / 2, (w / 2 - 2) * (1 - k * 0.8), (h / 2 - 2) * (1 - k * 0.7), 0, 0, Math.PI * 2); g.fill(); } }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t; })());
  function racer(kind, c, veh, s, d) { const rig = new THREE.Group(); scene.add(rig); rig.rotation.order = 'YXZ'; rig.add(veh.g); if (c) { rig.add(c.root); c.root.position.y = 0.05; }
    veh.g.traverse(o => { if (o.name === 'cshadow') o.visible = false; if (kind !== 'moto' && o.isMesh) o.castShadow = false; });   // thin spokes and tubes make a blocky smudge in the shadow map: the contact shadow below grounds the bike instead
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:shadowTex(), transparent:true, depthWrite:false, opacity:0.5, polygonOffset:true, polygonOffsetFactor:-6, polygonOffsetUnits:-6})); sh.rotation.order = 'YXZ'; sh.renderOrder = 2; scene.add(sh);
    return {sh, kind, c, veh, rig, s, d, v:0, dv:0, vy:0, air:0, rampY:0, crashT:0, slipT:0, boostT:0, shieldT:0, blindT:0, wob:0, wobS:1, steer:0, pedal:0, place:0, fin:false, finT:0, ai:null, hit:{}, lastAir:0}; }
  // ---------------- input
  const GPS = {prev:[]};
  function input(dt) {
    const m = readMove(); let steer = m.ix, pedal = 0.62, brake = 0, hop = false, pause = false;
    if (keys.KeyW || keys.ArrowUp || m.iz > 0.4 || isTouch) pedal = 1; if (keys.KeyS || keys.ArrowDown || m.iz < -0.62) { brake = 1; pedal = 0; }
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), pr = i => b(i) && !GPS.prev[i];
      const rt = gp.buttons[7] ? gp.buttons[7].value : 0, lt = gp.buttons[6] ? gp.buttons[6].value : 0; if (rt > 0.2) pedal = Math.max(pedal, 0.62 + rt * 0.38); if (lt > 0.2 || b(1)) { brake = Math.max(brake, lt || 1); pedal = 0; }
      if (pr(0)) hop = true; if (pr(9)) pause = true; GPS.prev = gp.buttons.map(x => x.pressed); }
    if (R.hopKey) { hop = true; R.hopKey = false; }
    return {steer:cl(steer, -1, 1), pedal, brake, hop, pause}; }
  const onKey = e => { if (!R || E.state !== 'downhill') return; if (e.code === 'Space') { R.hopKey = true; e.preventDefault(); }
    if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopPropagation(); if (R.mode === 'race' || R.mode === 'count') togglePause(); else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; }
    else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };
  const onTap = e => { if (!R || E.state !== 'downhill') return; if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };

  // ---------------- physics, the same for everyone
  const CD = 0.0056, PA = 6.2, VP = 17.5, GRID = [[10.4, -2.4], [10.4, 2.4], [7.0, -3.9], [7.0, 3.9]];   // the start grid: two rivals in front, two a little behind, the hero last, in the middle
  function step(r, dt, k) {
    const W = widthAt(r.s), g = gradeAt(r.s), cu = curvAt(r.s), ground = r.air <= 0 && r.vy <= 0;
    if (r.slideT > 0) { const o = r.slideLog, sp = Math.max(7, r.v * 0.58);   // grinding the trunk: the bike rides along its top, chips flying from the back wheel, then pops off the end
      r.s += sp * dt; r.d = mix(r.d, o ? o.d : r.d, 1 - Math.exp(-dt * 14)); r.air = r.slideH + Math.sin(R.T * 40) * 0.012; r.vy = 0; r.dv *= 0.8; const u = cl((r.s - r.slideS0) / Math.max(0.5, r.slideEnd - r.slideS0), 0, 1); r.slideT = Math.max(0.001, 1 - u);
      if (Math.random() < dt * 45) { P(r.s - 0.45, r.d, r.slideH, _w); chips(_w, r.slideDir, r === R.hero ? 2 : 1); }
      if (r === R.hero) { E.cam.shake = Math.max(E.cam.shake || 0, 0.05); if (Math.random() < dt * 14) sfx(150 + Math.random() * 70, 0.05, 'sawtooth', 0.014, 95); }
      if (r.s >= r.slideEnd) { r.slideT = 0; r.vy = 3.4; r.air = r.slideH; r.lastAir = R.t; r.kickT = 3; r.v = Math.max(r.v, 11); P(r.s, r.d, r.slideH, _w); chips(_w, -r.slideDir, r === R.hero ? 6 : 2); if (r === R.hero) { msg('🪵 ' + TX('logSlide'), 1.8); S('ui_powerup', {vol:0.6}); } } return; }
    r.hdt = dt; if (r.crashT > 0) { r.crashT -= dt * (r.gripT > 0 ? 2 : 1); k = {steer:0, pedal:0, brake:0.25}; }
    let a = 9.8 * g * 0.97 - 0.1 - CD * r.v * r.v;
    const mt = r.mateT > 0; if (ground) { a += k.pedal * PA * (mt ? 1.35 : 1) * Math.max(0, 1 - r.v / (mt ? VP * 1.25 : VP)); a -= k.brake * 8.5; } else a = -CD * r.v * r.v;
    if (r.boostT > 0) { r.boostT -= dt; a += 7.5 * Math.max(0, 1 - r.v / 25.5); }
    if (r.kickT > 0) { r.kickT -= dt; a += 3.4 * Math.max(0, 1 - r.v / 22); } if (r.mateT > 0) r.mateT -= dt; if (r.gripT > 0) r.gripT -= dt;
    r.v = cl(r.v + a * dt, 0, 26.5); if (r.fin && r.s > C.FIN + (r === R.hero ? 18 : 5)) r.v = Math.max(0, r.v - 16 * dt);   /* past the line everyone pulls up before the rally (the rivals at once, on the city side) */ r.pedal = ground ? k.pedal * (r.boostT > 0 ? 1.4 : 1) : 0;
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
    for (const o of R.obst) { if (o.gone) continue; if (o.heavy) { solid(r, o); continue; } if (!near(o, o.len, o.r)) continue; if (r.hit[o.id] && R.t - r.hit[o.id] < 2.5) continue;
      if (o.log && r.air > 0.18 && r.slideT <= 0 && r.s < o.s + o.len - 0.6) { r.hit[o.id] = R.t; r.slideT = 1; r.slideH = o.h + 0.04; r.vy = 0; r.slideDir = Math.abs(r.dv) > 0.4 ? Math.sign(r.dv) : (r.d > o.d ? 1 : -1); r.slideLog = o; r.slideS0 = r.s; r.slideEnd = o.s + o.len; S('tool_sign_fall', {vol:r === R.hero ? 0.35 : 0.12}); continue; }
      if (r.air > o.h) continue; r.hit[o.id] = R.t; bump(r, o.soft ? 'soft' : 'crash', o); }
    for (const q of R.traps) { if (q.gone || !near(q, q.r, q.r) || r.air > q.h || (q.owner === r && q.t < 2)) continue; if (r.hit['t' + q.id]) continue; r.hit['t' + q.id] = R.t; bump(r, q.kind, q); }
    for (const p of R.pick) { if (p.taken || !near(p, 1.0, 1.1) || (p.high ? r.air < 0.9 : r.air > 1.8)) continue; if (r !== R.hero && p.kind !== 'boost') continue;
      p.taken = true; p.back = 20; p.sp.visible = p.ring.visible = false; if (r === R.hero) { EFX.shock(p.sp.position.x, p.sp.position.y, p.sp.position.z, p.color, 2.6, 0.45, false); EFX.glints(p.sp.position.x, p.sp.position.y, p.sp.position.z, p.color, 44, 6); take(p.kind); } else r.boostT = 2.2; }
    if (r === R.hero) for (const b of R.pads) if (near(b, b.len, b.w / 2) && r.air <= 0 && r.boostT < 0.6) { r.boostT = 1.4; S('ui_powerup', {vol:0.5}); }
  }
  // a standing vehicle: nobody rides through it. Head on it is a crash and the bike slides round it on the open side; a brush along its flank only costs speed; a shield turns the crash into a hop right over it; a clean, close pass earns a push
  function solid(r, o) {
    const ds = r.s - o.s, dd = r.d - o.d, L = o.len + 0.6, w = o.r + 0.34, me = r === R.hero, id = 'c' + o.id; if (ds < -L - 1 || ds > L + 6) return;
    if (ds > L) { if (me && r.hit[id] === undefined && Math.abs(dd) < w + 0.75 && r.v > 11 && r.air < o.h && r.crashT <= 0) { r.hit[id] = R.t; r.kickT = Math.max(r.kickT, 1.6); msg('😎 ' + TX('nearMiss'), 1.2); S('ui_goal_tick', {vol:0.5}); } else if (r.hit[id] === undefined) r.hit[id] = R.t; return; }
    if (ds < -L || Math.abs(dd) > w || r.air > o.h || (r.ghostT || 0) > R.t) return; const W = widthAt(o.s) / 2 - 0.55, dt = r.hdt || 1 / 60, depth = w - Math.abs(dd), fromBehind = ds < -L + 1.3 && r.air <= 0.3, roomL = o.d - w > -W, roomR = o.d + w < W, sd = !roomL ? 1 : !roomR ? -1 : dd >= 0 ? 1 : -1;
    if (fromBehind && depth > 0.42) {
      if (r.v > 4 && !(R.t - (r.hit['h' + o.id] || -9) < 2.5)) { r.hit['h' + o.id] = R.t; r.hit[id] = R.t; if (r.shieldT > 0) { r.shieldT = 0; r.ghostT = R.t + 1.1; r.vy = 8; r.air = 0.05; r.lastAir = R.t; if (me) { msg('🛡️ ' + TX('shieldBlock'), 1.6); S('tool_water_hit', {vol:0.6}); } return; } const v0 = r.v; bump(r, 'crash', null); r.crashT = 0.75; r.v = Math.min(3.2, v0 * 0.25); if (me) msg('🚗 ' + TX('parkedHit'), 1.6); if (o.car && o.car.indicate) o.car.indicate('H'); }
      r.s = Math.min(r.s, o.s - L + 0.02); r.v = Math.min(r.v, 3.2); r.d += sd * 4.6 * dt; r.dv = 0; return; }
    r.d = o.d + sd * w; r.dv = sd * Math.max(0, sd * r.dv); r.v *= 1 - 0.9 * dt; r.hit[id] = R.t; if (me && R.t - (R.scrT || 0) > 0.4) { R.scrT = R.t; E.cam.shake = Math.max(E.cam.shake || 0, 0.1); sfx(210, 0.09, 'sawtooth', 0.025, 130); } }
  function bump(r, kind, o) {
    const me = r === R.hero;
    if (r.shieldT > 0 && kind !== 'soft') { r.shieldT = 0; if (o && o.mesh) knock(o); if (me) { msg('🛡️ ' + TX('shieldBlock'), 1.6); S('tool_water_hit', {vol:0.6}) || sfx(660, 0.15, 'triangle', 0.05, 990); } return; }
    if (r.gripT > 0 && (kind === 'oil' || kind === 'banana')) { if (me) msg('🥥 ' + TX('gripSave'), 1.4); return; }
    if (kind === 'soft') { r.v *= 0.72; if (me) { msg((o && o.say) || ('🐒 ' + TX('saguis')), 1.6); sfx(520, 0.08, 'triangle', 0.03, 700); } if (o && o.flee) o.flee(); return; }
    if (kind === 'oil') { r.slipT = 1.5; r.v *= 0.84; if (!me && Math.abs(r.s - R.hero.s) < 60 && R.t - (R.rcT || -9) > 2.5) { R.rcT = R.t; msg('🛢️ ' + TX('rivalSlip', {n:TX('rivals')[r.idx]}), 1.6); } if (me) { msg('🛢️ ' + TX('oil'), 1.8); sfx(180, 0.3, 'sawtooth', 0.03, 120); } return; }
    if (kind === 'fake') { r.v *= 0.9; if (me) { r.blindT = 2.0; papers(); msg('📰 ' + TX('fake'), 2.0); S('tool_sign_fall', {vol:0.5}); } return; }
    r.crashT = kind === 'banana' ? 0.6 : kind === 'coco' ? 0.55 : 1.0; r.v *= kind === 'banana' ? 0.62 : kind === 'coco' ? 0.68 : 0.4; r.wob = 1; r.wobS = Math.random() * 6; r.dv = 0;
    if (o && o.mesh && kind !== 'banana') knock(o);
    r.fallS = Math.random() < 0.5 ? -1 : 1; P(r.s, r.d, 0.2, _w); for (let i = 0; i < 6; i++) smokePuff(_w.x, _w.y, _w.z, 0.6);
    if (!me && Math.abs(r.s - R.hero.s) < 60 && R.t - (R.rcT || -9) > 2.5) { R.rcT = R.t; msg('💥 ' + TX(o && o.owner === r ? 'rivalOwn' : 'rivalCrash', {n:TX('rivals')[r.idx]}), 1.8); }
    if (me) { E.cam.shake = 0.38; S('char_hurt') || sfx(140, 0.25, 'square', 0.06, 70); msg((kind === 'banana' ? '🍌 ' + TX('banana') : kind === 'coco' ? '🥥 ' + TX('coco') : '💥 ' + TX('crash')), 1.6); R.crashes++; }
  }
  function knock(o) { o.gone = true; o.knockT = 0; R.flying.push(o); }
  function take(kind) { const h = R.hero; S('ui_powerup') || sfx(880, 0.09, 'triangle', 0.05, 1320);
    if (kind === 'boost') { h.boostT = Math.min(5, Math.max(h.boostT, 0) + 3.2); h.crashT = Math.min(h.crashT, 0.2); msg('⚡ ' + TX('boost'), 1.6); } else if (kind === 'shield') { h.shieldT = 10; msg('🛡️ ' + TX('shield'), 1.8); }
    else if (kind === 'mate') { h.mateT = 9; msg('🧉 ' + TX('mate'), 1.8); } else if (kind === 'coco') { h.gripT = 10; h.crashT = Math.min(h.crashT, 0.15); h.slipT = 0; msg('🥥 ' + TX('cocoPw'), 1.8); } else if (kind === 'mega') mega(); }
  function mega() {   // the megaphone of truth: a shout that knocks the rivals just ahead off their line and sweeps their traps off the road
    const h = R.hero; let n = 0; S('tool_megaphone', {vol:0.9}) || sfx(220, 0.4, 'sawtooth', 0.06, 440);
    for (const r of R.rivals) if (r.s > h.s - 10 && r.s < h.s + 50 && !r.fin && r.shieldT <= 0) { r.crashT = 0.9; r.v *= 0.72; r.wob = 1; r.fallS = r.d > h.d ? 1 : -1; n++; }
    for (const q of R.traps) if (!q.gone && q.s > h.s - 2 && q.s < h.s + 80) { q.gone = true; scene.remove(q.mesh); P(q.s, q.d, 0.3, _w); smokePuff(_w.x, _w.y, _w.z, 0.8); }
    const ring = EFX.wave('wave'); ring.rotation.order = 'YXZ'; ring.rotation.set(-Math.PI / 2 + Math.atan2(yAt(h.s + 8) - yAt(Math.max(0, h.s - 2)), 10), headAt(h.s), 0); P(h.s, h.d, 0.12, ring.position); scene.add(ring); R.fx.push({m:ring, t:0, life:0.9, grow:26});
    msg('📣 ' + (n ? TX('megaMsg', {n}) : TX('megaSweep')), 2); E.cam.shake = 0.2; }
  // ---------------- the rivals: a lane free of hazards, a speed that keeps the race close, traps behind them when the hero is near
  function aiCtrl(r, dt) {
    const h = R.hero, gap = r.s - h.s, A = r.ai, dk = E.diff === 'hard' ? 0.05 : E.diff === 'easy' ? -0.07 : 0;
    let m = 0.94 + r.skill * 0.08 + dk; if (gap > 45) m *= 0.9; else if (gap > 20) m *= 0.95; else if (gap < -150) m *= 1.6; else if (gap < -90) m *= 1.42; else if (gap < -50) m *= 1.2; else if (gap < -25) m *= 1.1; else if (gap < -10) m *= 1.04;
    if (r.s > C.zr[2][0] && gap > -25) m *= 0.978;   /* through the parked traffic the rivals ride a little more carefully: the hero has the same slalom to weave through */
    if (gap < -70 && r.crashT <= 0 && r.kickT < 0.2) r.kickT = 0.25;   // far behind: a hidden push (the pedalling a rider finds when the race is getting away), out of the hero's sight
    const vT = cl((13.8 + gradeAt(r.s) * 40) * m, 9.5, gap < -90 ? 25 : gap < -40 ? 23.5 : 22);
    A.lt -= dt; if (A.lt <= 0) { A.lt = 0.22; A.lane = lane(r); }
    let steer = cl((A.lane - r.d) * 0.9, -1, 1), hop = false;
    for (const o of R.all) { if (o === r) continue; const ds = o.s - r.s, dd = o.d - r.d; if (Math.abs(ds) < 2.2 && Math.abs(dd) < 1.6 && Math.sign(dd) === Math.sign(steer) && !(r.kind === 'moto' && o === R.hero)) steer *= 0.2; }
    if (A.go > 0) { A.go -= dt; return {steer:0, pedal:0, brake:0, hop:false}; }
    if (r.kind === 'moto' && Math.abs(gap) < 2.4 && Math.abs(r.d - h.d) < 2.6 && A.ram <= 0 && !h.fin) { steer = cl((h.d - r.d) * 1.6, -1, 1);
      if (Math.abs(r.d - h.d) < 1.0 && Math.abs(gap) < 1.5) { A.ram = rand(6, 9); if (h.shieldT > 0) { h.shieldT = 0; r.wob = 1; r.v *= 0.8; msg('🛡️ ' + TX('shieldBlock'), 1.5); } else { h.d += Math.sign(h.d - r.d || 1) * 1.3; h.v *= 0.86; h.wob = 0.8; E.cam.shake = 0.3; msg('🏍️ ' + TX('ram'), 1.5); sfx(110, 0.2, 'square', 0.05, 70); } } }
    A.ram -= dt; A.trap -= dt;
    for (const o of R.obst) { const f = o.s - (o.log ? o.len : 0); if (!o.gone && o.h < 0.6 && f > r.s + 1 && f < r.s + 4.5 && Math.abs(o.d - r.d) < o.r + 0.5 && !A.miss[o.id]) hop = true; }
    if (gap > 12 && gap < 48 && A.trap <= 0 && !r.fin && R.mode === 'race' && R.t - (R.lastDrop || -9) > 3 && R.t > 6) { A.trap = rand(9, 13) * (E.diff === 'easy' ? 1.4 : E.diff === 'hard' ? 0.8 : 1); R.lastDrop = R.t; drop(r); }
    return {steer, pedal:r.v < vT ? 1 : 0.2, brake:r.v > vT + 2.5 ? 0.45 : 0, hop}; }
  function lane(r) { const W = widthAt(r.s), A = r.ai, c = [-0.36, -0.18, 0, 0.18, 0.36].map(f => f * W); let best = r.d, bc = 1e9;
    for (const d of c) { let cost = Math.abs(d - r.d) * 0.25;
      for (const o of R.obst) { if (o.gone || o.s < r.s + 2 || o.s > r.s + 34) continue; if (A.miss[o.id] === undefined) A.miss[o.id] = Math.random() < (o.heavy ? 0.04 : 0.2 * (1.45 - r.skill)); if (A.miss[o.id]) continue; if (Math.abs(o.d - d) < o.r + (o.heavy ? 0.75 : 0.9)) cost += o.heavy ? 20 : 12; }
      for (const q of R.traps) { if (q.gone || q.owner === r || q.s < r.s + 2 || q.s > r.s + 30 || Math.abs(q.d - d) > q.r + 0.8) continue; if (A.miss['t' + q.id] === undefined) A.miss['t' + q.id] = Math.random() < 0.28; if (!A.miss['t' + q.id]) cost += 8; }
      for (const q of R.ramps) if (q.s0 > r.s + 3 && q.s0 < r.s + 30 && Math.abs(q.d - d) < q.w / 2 - 0.3) cost -= 1.5;
      for (const o of R.all) { if (o === r || o.fin) continue; const ds = o.s - r.s; if (ds > -3 && ds < 9 && Math.abs((o === R.hero ? o.d : (o.ai ? o.ai.lane : o.d)) - d) < 1.5) cost += 4 * (1 - Math.max(0, ds) / 9) + 1; }
      if (cost < bc) { bc = cost; best = d; } }
    return best; }
  // ---------------- traps the rivals drop
  let TID = 0;
  function drop(r) {
    const kind = r.trap, W = widthAt(r.s), ground = yAt(r.s);
    const add = (q) => { q.id = ++TID; q.owner = r; q.t = 0; R.traps.push(q); scene.add(q.mesh); return q; };
    if (kind === 'oil') { const q = add({kind, s:r.s - 2.5, d:r.d, r:1.45, h:0.3, life:20, mesh:TM.oil()}); P(q.s, q.d, 0.035, q.mesh.position); q.mesh.rotation.y = headAt(q.s); }
    else if (kind === 'banana') { const gapI = Math.random() * 3 | 0; for (let i = 0; i < 3; i++) { if (i === gapI) continue; const q = add({kind, s:r.s - 2 - i * 1.2, d:cl(r.d + (i - 1) * 1.7, -W / 2 + 0.8, W / 2 - 0.8), r:0.42, h:0.3, life:24, mesh:TM.banana()}); P(q.s, q.d, 0.04, q.mesh.position); q.mesh.rotation.y = Math.random() * 6; } }
    else if (kind === 'coco') { for (let i = 0; i < 3; i++) { const q = add({kind, s:r.s - 1.5, d:cl(r.d + (i - 1) * 1.8, -W / 2 + 0.7, W / 2 - 0.7), r:0.38, h:0.45, life:6, vs:-(3.5 + i * 0.8), vd:(i - 1) * 0.6, mesh:TM.coco()}); } S('ball_kick', {vol:0.5}); }
    else if (kind === 'fake') { const q = add({kind, s:r.s - 3, d:r.d, r:2.3, h:3, life:6.5, mesh:TM.cloud()}); P(q.s, q.d, 0, q.mesh.position); }
    if (Math.abs(r.s - R.hero.s) < 60 && R.t - (R.taunt || 0) > 9) { R.taunt = R.t; msg(TX('rivalTrap', {n:TX('rivals')[r.idx], t:TX('trapName')[kind]}), 2.0); }
  }
  // trap and token models (shared geometry, built once per run)
  const TM = {};
  function trapModels() {
    const oilM = new THREE.MeshStandardMaterial({color:0x140c10, roughness:0.05, metalness:0.6, transparent:true, opacity:0.92, polygonOffset:true, polygonOffsetFactor:-3}), oilG = new THREE.CircleGeometry(1.6, 28);
    { const p = oilG.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 0.8 + 0.2 * Math.sin(a * 3 + 1) + 0.1 * Math.sin(a * 7); p.setXY(i, p.getX(i) * k, p.getY(i) * k * 0.75); } oilG.rotateX(-Math.PI / 2); }
    { const c = canvasTex(256, 256, (q, w) => { const im = q.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const n = KIT.noise(x * 0.02, y * 0.02, 2) + 0.5 * KIT.noise(x * 0.05, y * 0.05, 7), h = n * 9 + Math.hypot(x - 128, y - 128) * 0.035, i = (y * w + x) * 4; im.data[i] = 34 + 40 * (0.5 + 0.5 * Math.sin(h)); im.data[i + 1] = 28 + 34 * (0.5 + 0.5 * Math.sin(h + 2.1)); im.data[i + 2] = 40 + 52 * (0.5 + 0.5 * Math.sin(h + 4.2)); im.data[i + 3] = 255; } q.putImageData(im, 0, 0); }); oilM.map = c; oilM.color.set(0xffffff); oilM.needsUpdate = true; const uv = oilG.attributes.uv, p = oilG.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.4 + 0.5, p.getZ(i) / 3.4 + 0.5); }
    TM.oil = () => { const g = new THREE.Group(); g.add(new THREE.Mesh(oilG, oilM)); for (let k = 0; k < 5; k++) { const a = Math.random() * 6.28, d = 1.5 + Math.random() * 0.5, m = new THREE.Mesh(oilG, oilM); m.scale.setScalar(0.06 + Math.random() * 0.1); m.position.set(Math.cos(a) * d, 0, Math.sin(a) * d * 0.8); g.add(m); } return g; };
    TM.banana = () => OBJ.put(null, OBJ.banana()); TM.coco = () => { const g = new THREE.Group(); OBJ.put(g, OBJ.cocoNut()); return g; };
    const ppr = canvasTex(64, 80, (g, w, h) => { g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6001c'; g.fillRect(4, 6, w - 8, 14); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.textAlign = 'center'; g.fillText('FAKE', w / 2, 17); g.fillStyle = '#555'; for (let y = 26; y < h - 4; y += 6) g.fillRect(6, y, w - 12 - (y % 18), 2); });
    const pM = new THREE.MeshStandardMaterial({map:ppr, side:THREE.DoubleSide, roughness:0.85}), pG = new THREE.PlaneGeometry(0.34, 0.42, 6, 6); { const p = pG.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin(p.getX(i) * 8 + 0.6) + 0.045 * Math.cos(p.getY(i) * 9)); pG.computeVertexNormals(); }
    TM.cloud = () => { const g = new THREE.Group(); for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(pG, pM); m.userData.a = Math.random() * 6; m.userData.r = 0.4 + Math.random() * 2.1; m.userData.y = 0.3 + Math.random() * 2.4; m.userData.w = 1 + Math.random() * 2; g.add(m); } g.userData.papers = true; return g; };
    // tokens: the same look as the map's power-ups, a bowl of açaí for speed, a fact-check shield
    TM.tok = {boost:'#b06aff', shield:'#3ae08a', mega:'#ffb020', coco:'#7ad06a', mate:'#e8c040'};
    TM.bubble = EFX.bubbleMat('#5affb0');
  }
  function token(kind, s, d, high) { const c = TM.tok[kind], {sp, ring} = EFX.pickup(kind, c, {high, scale:high ? 1.7 : 1.35}), y = high ? 3.0 : 1.3;
    P(s, d, y, sp.position); P(s, d, high ? y : 0.06, ring.position); if (high) { ring.rotation.y = headAt(s); ring.scale.setScalar(1.35); } scene.add(sp, ring); R.pick.push({kind, s, d, sp, ring, color:c, y, high, t:Math.random() * 6, taken:false, back:0}); }

  // ---------------- HUD
  function hud() {
    const K = CINE._k; R.was = K.hideHud();
    const el = document.createElement('div'); el.id = 'dhUI'; document.body.appendChild(el);
    el.style.cssText = 'position:fixed;inset:0;z-index:24;pointer-events:none;color:#fff;font-family:Inter,system-ui,sans-serif;overflow:hidden';
    el.dataset.on = 0; el.innerHTML = `<style>#dhUI .bx{background:rgba(10,14,24,.72);border-radius:10px;padding:6px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3)}
      #dhUI .big{font:800 clamp(28px,5vw,54px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.04em}
      #dhMsg{transition:opacity .25s,transform .25s} #dhPapers span{position:absolute;font-size:clamp(40px,7vw,86px);animation:dhP 2.4s ease-out forwards}
      @keyframes dhP{0%{transform:translateY(-30vh) rotate(0);opacity:0}15%{opacity:1}100%{transform:translateY(80vh) rotate(260deg);opacity:0}}
      @keyframes dhPulse{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.12)}}</style>
      <div id="dhSpeedL" style="position:absolute;inset:0;opacity:0;transition:opacity .3s;background:repeating-conic-gradient(from 0deg at 50% 52%,rgba(255,255,255,.0) 0deg 7deg,rgba(255,255,255,.16) 7deg 8deg);-webkit-mask:radial-gradient(circle at 50% 52%,transparent 32%,#000 75%);mask:radial-gradient(circle at 50% 52%,transparent 32%,#000 75%)"></div>
      <div class="rh" id="dhTop" style="position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(62vw,640px)">
        <div id="dhZone" style="text-align:center;font:700 clamp(12px,1.5vw,15px) Oswald,sans-serif;letter-spacing:.16em;text-shadow:0 2px 6px rgba(0,0,0,.6);margin-bottom:6px"></div>
        <div style="position:relative;height:10px;border-radius:6px;background:rgba(10,14,24,.6);box-shadow:inset 0 0 0 2px rgba(255,255,255,.25)"><div id="dhBar" style="position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#00a651,#ffd400)"></div><div id="dhDots"></div>
          <div style="position:absolute;right:-6px;top:-7px;font-size:18px">${UI.icon("flag")}</div></div></div>
      <div class="bx rh" id="dhP" style="position:absolute;left:16px;top:14px;text-align:center;min-width:74px"><div id="dhPos" class="big">–</div><div style="font:600 11px Inter;opacity:.8;letter-spacing:.12em">${esc(TX('place'))}</div></div>
      <div class="bx rh" id="dhT" style="position:absolute;right:16px;top:14px;text-align:right"><div id="dhTime" style="font:700 24px Oswald,sans-serif">0:00.0</div><div id="dhBest" style="font:600 11px Inter;opacity:.75"></div></div>
      <div class="bx rh" id="dhS" style="position:absolute;${isTouch ? "left:50%;transform:translateX(-50%);bottom:12px" : "left:16px;bottom:18px"};display:flex;gap:12px;align-items:baseline"><div id="dhSpd" class="big" style="font-size:clamp(24px,3.8vw,40px)">0</div><div style="font:600 12px Inter;opacity:.8">km/h</div><div id="dhFx" style="font:700 15px Inter"></div></div>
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
      <div style="position:absolute;left:0;right:0;bottom:12vh;display:flex;justify-content:center"><div id="dhLine" style="display:none;background:var(--pan,rgba(10,14,24,.86));clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%);border-left:4px solid var(--ac,#ffd400);max-width:min(84vw,860px);padding:12px 32px 12px 18px;font:600 clamp(14px,2vw,20px)/1.4 Inter;text-align:left"></div></div>
      <div id="dhFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .6s"></div>
      <div id="dhSkip" style="position:absolute;right:18px;bottom:16px;padding:7px 20px 7px 16px;background:var(--pan,rgba(10,14,24,.86));clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%);font:600 12.5px Inter,sans-serif;display:none">${UI.icon('play')} ${esc(T('ui.skipCine'))}</div>`;
    const dots = el.querySelector('#dhDots'); R.dots = R.all.map((r, i) => { const d = document.createElement('i'); d.style.cssText = `position:absolute;top:-4px;width:${i ? 12 : 16}px;height:${i ? 12 : 16}px;margin-left:${i ? -6 : -8}px;border-radius:50%;border:2px solid #fff;background:${i ? '#e0303a' : '#00c060'};${i ? '' : 'z-index:2;'}box-shadow:0 1px 6px rgba(0,0,0,.5)`; if (!i) d.style.top = '-5px'; dots.appendChild(d); return d; });
    R.ui = el;
    if (isTouch) { const tch = $('touch'); tch.classList.remove('hidden'); ['tTalk', 'tCrouch', 'tSprint', 'tUse', 'tFire', 'tMega', 'tPhone', 'tCam'].forEach(i => $(i) && $(i).classList.add('hidden')); ['tJump', 'tPause'].forEach(i => $(i) && $(i).classList.remove('hidden'));
      R.tJ = e => { R.hopKey = true; e.stopPropagation(); }; R.tP = e => { if (R.mode === 'race' || R.mode === 'count') togglePause(); e.stopPropagation(); }; $('tJump').addEventListener('pointerdown', R.tJ); $('tPause').addEventListener('pointerdown', R.tP, true); }
  }
  function msg(t, sec) { if (!R || !R.ui) return; const m = $('dhMsg'); m.textContent = t; m.style.opacity = 1; m.style.transform = 'translateX(-50%) scale(1.08)'; setTimeout(() => m && (m.style.transform = 'translateX(-50%) scale(1)'), 120); R.msgT = sec || 1.6; }
  function papers() { const p = $('dhPapers'); if (!p) return; p.innerHTML = ''; for (let i = 0; i < 9; i++) { const s = document.createElement('span'); s.textContent = '📰'; s.style.left = (5 + Math.random() * 85) + '%'; s.style.top = (Math.random() * 40) + '%'; s.style.animationDelay = (Math.random() * 0.5) + 's'; p.appendChild(s); } }
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + Math.floor(t * 10 % 10);
  function hudTick(dt) { $('dhUI').dataset.on = R.mode === 'finish' || R.mode === 'lose' ? 0 : 1;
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
    if (r.sh) { const gy = r.slideT > 0 ? r.slideH - 0.02 : r.rampY, hgt = Math.max(0, air - gy), k = 1 / (1 + hgt * 0.45), wide = r.kind === 'moto' ? 1.0 : 0.8;
      P(r.s, r.d, gy + 0.05, r.sh.position); r.sh.rotation.set(Math.atan(gradeAt(r.s)) - (r.rampY > 0 && r.air <= 0 ? Math.atan2(0.85, 3.2) : 0), r.rig.rotation.y, 0); r.sh.scale.set(wide * k, 1, (r.kind === 'moto' ? 2.3 : 2.0) * k); r.sh.material.opacity = 0.55 * k * k; r.sh.visible = r.rig.visible !== false; }
    const su = 1 - r.slideT, sl = r.slideT > 0 ? sm(cl(su * 3.5, 0, 1)) * sm(cl((1 - su) * 3.5, 0, 1)) : 0, h = headAt(r.s), g = gradeAt(r.s), yaw = h - Math.atan2(r.dv, Math.max(4, r.v)) * 0.85 - (r.slideDir || 1) * sl * 0.5;
    const pitch = r.slideT > 0 ? Math.atan(g) * 0.5 - 0.05 : r.air > 0 ? cl(Math.atan(g) - Math.atan2(r.vy, Math.max(6, r.v)) * 0.7, -0.5, 0.6) : (r.rampY > 0 ? Math.atan(g) - 0.32 : Math.atan(g));
    const bank = cl(r.dv * 0.055 - curvAt(r.s) * r.v * r.v * 0.012, -0.42, 0.42) + Math.sin(R.T * 22 + r.wobS) * 0.28 * r.wob + (r.crashT > 0 ? (r.fallS || 1) * Math.min(1, r.crashT * 1.8) * 0.8 : 0) + (r.slideT > 0 ? (r.slideDir || 1) * sl * 0.22 : 0);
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
  function chips(p, dir, n) { if (!TM.chipG) { TM.chipG = new THREE.BoxGeometry(0.07, 0.025, 0.04); TM.chipM = [0x8a5a30, 0xc8945a, 0x5a3a1e].map(c => toon(c, {roughness:0.9})); }
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(TM.chipG, pick(TM.chipM)); m.position.copy(p); scene.add(m); R.chips.push({m, v:V(rand(-2.5, 2.5), rand(1.5, 3.6), rand(-2.5, 2.5)), t:0}); } }
  function entities(dt) {
    for (let i = R.chips.length - 1; i >= 0; i--) { const c = R.chips[i]; c.t += dt; c.v.y -= 12 * dt; c.m.position.addScaledVector(c.v, dt); c.m.rotation.x += dt * 14; c.m.rotation.y += dt * 9; if (c.t > 0.9) { scene.remove(c.m); R.chips.splice(i, 1); } }
    for (const r of R.all) { const o = r.slideLog; if (!o || !o.mesh || !o.home) continue; if (r.slideT > 0) { o.mesh.rotation.z = o.home[1].z + Math.sin(R.T * 60) * 0.04; } else { o.mesh.rotation.z = o.home[1].z; r.slideLog = null; } }
    for (const p of R.pick) { if (p.taken) { if (p.back > 0 && (p.back -= dt) <= 0) { p.taken = false; p.sp.visible = p.ring.visible = true; } continue; } p.t += dt; P(p.s, p.d, p.y + Math.sin(p.t * 2.4) * 0.14, p.sp.position); EFX.spin(p, p.t); }
    for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; const k = f.t / f.life; f.m.scale.setScalar(1 + k * f.grow); f.m.material.opacity = 0.8 * (1 - k); if (k >= 1) { scene.remove(f.m); R.fx.splice(i, 1); } }
    for (const r of R.all) if (r.air <= 0 && r.v > 7 && zoneAt(r.s) === 1 && Math.random() < dt * 7) { P(r.s - 0.8, r.d, 0.1, _w); smokePuff(_w.x, _w.y, _w.z, 0.55); }
    for (const q of R.traps) { if (q.gone) continue; q.t += dt;
      if (q.kind === 'coco') { q.s += q.vs * dt; q.d = cl(q.d + q.vd * dt, -widthAt(q.s) / 2 + 0.4, widthAt(q.s) / 2 - 0.4); P(q.s, q.d, 0.25, q.mesh.position); q.mesh.rotation.y = headAt(q.s); q.mesh.children[0].rotation.x += q.vs * dt / 0.24; }
      if (q.kind === 'fake') q.mesh.children.forEach(m => { const u = m.userData, a = u.a + q.t * u.w; m.position.set(Math.cos(a) * u.r, u.y + Math.sin(q.t * u.w * 1.3 + u.a) * 0.35, Math.sin(a) * u.r); m.rotation.set(q.t * u.w, a, q.t * 0.7); });
      if (q.t > q.life) { q.gone = true; scene.remove(q.mesh); } }
    if (R.traps.length > 40) R.traps = R.traps.filter(q => !q.gone);
    for (let i = R.flying.length - 1; i >= 0; i--) { const o = R.flying[i]; o.knockT += dt; const m = o.mesh; if (!m) { R.flying.splice(i, 1); continue; }
      m.position.y += (4 - o.knockT * 12) * dt; m.rotation.x += dt * 8; m.rotation.z += dt * 5; if (o.knockT > 1.1) { m.visible = false; R.flying.splice(i, 1); } }
    if (R.near && ((R.nearN = (R.nearN || 0) + 1) % 12 === 1)) { const q = R.hero.s; for (const [m, s, r] of R.near) m.visible = s > q - 45 && s < q + r;
      const film = R.mode === 'intro' || R.mode === 'finish', p = R.hero.rig.position; for (const c of R.crowd) { const o = c.root.position, f = !film && (o.x - p.x) ** 2 + (o.z - p.z) ** 2 > 48400; if (f !== !!c._far) { c._far = f; c.root.visible = !f; } } }   // people more than 220 m away are neither drawn nor animated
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
    const h = R.hero; Object.assign(h, {s:3.2, d:0}); R.rivals.forEach((r, i) => Object.assign(r, {s:GRID[i][0], d:GRID[i][1]}));
    for (const r of R.all) Object.assign(r, {v:0, dv:0, vy:0, air:0, rampY:0, crashT:0, slipT:0, boostT:0, shieldT:0, blindT:0, kickT:0, mateT:0, gripT:0, slideT:0, ramped:false, ghostT:0, wob:0, fin:false, finT:0, place:0, hit:{}});
    R.rivals.forEach((r, i) => { r.ai = {lane:r.d, lt:2.6 + i * 0.35, trap:rand(6, 9), ram:rand(4, 7), miss:{}, go:i < 2 ? 0 : 0.25}; });
    for (const q of R.traps) if (!q.gone) { q.gone = true; scene.remove(q.mesh); } R.traps = [];
    for (const o of R.obst) { o.gone = false; if (o.mesh && o.home) { o.mesh.visible = true; o.mesh.position.copy(o.home[0]); o.mesh.rotation.copy(o.home[1]); } } R.flying = [];
    for (const p of R.pick) { p.taken = false; p.back = 0; p.sp.visible = p.ring.visible = true; }
    R.order = []; R.t = 0; R.crashes = 0; R.lost = null; R.shownPl = 0; R.zone = -1;
  }
  function race(dt) {
    const h = R.hero, k = input(dt); if (k.pause) return togglePause();
    R.t += dt; step(h, dt, h.fin ? {steer:0, pedal:0, brake:0.6} : k);
    for (const r of R.rivals) step(r, dt, r.fin || r.s > C.FIN + 6 ? {steer:((-2.0 - r.idx * 1.25) - r.d) * 0.3, pedal:0, brake:0.7} : aiCtrl(r, dt));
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
  function togglePause() { if (!R || R.paused) return; R.paused = true; const back = () => { R.paused = false; GPS.prev = Array(20).fill(true); };
    E.pauseChallenge({state:'downhill', status, name:TX('title'), touch:isTouch && [['🕹', MOB.L('steer'), MOB.L('steerD')], [MOB.ic('brake'), MOB.L('brake'), MOB.L('brakeD')], [MOB.ic('jump'), T('ui.act.jump'), MOB.L('tapD')]], cmds:() => E.cmdLines(TX('title'), TX('ctlKeys'), TX('ctlPad'), TX('ctlTouch')), resume:back, restart() { back(); restart(); }, skip() { back(); end(); }}); }
  function status() { const h = R.hero, n = 1 + R.all.filter(r => r !== h && (r.fin || r.s > h.s)).length, k = cl(h.s / C.FIN, 0, 1); return {id:'rio', kicker:TX('kicker'), title:TX('title'), hero:T('rio.hero'), t:R.t || 0, tiles:[['cup', n + '/' + R.all.length, TX('place')]], goal:TX('goal'), rows:[{k:'flag', t:TX('tentFinish'), v:Math.floor(k * 100) + '%', p:k}]}; }

  // ---------------- the finish film: the line in slow motion, the stop, the hero joins the rally by the trio elétrico and says the mission starts, then up over Copacabana (about 20 s)
  // the hero among the people of the rally: rumours debunked, three rules, and off they go (about 23 seconds)
  function rallyTalk() {
    const RT = k => REEL.T(k), c = R.hero.c, [da, ca, lu] = R.rally.greet, B = R.walk.to.clone(), hh = headAt(R.hero.s), fx = Math.sin(hh), fz = Math.cos(hh), rx = -fz, rz = fx, K = CINE._k;   /* f: towards the rally, r: to the right of whoever looks that way */
    const put = (q, s, d, turn) => { q.root.position.set(B.x + rx * s + fx * d, B.y, B.z + rz * s + fz * d); q.root.rotation.set(0, hh + Math.PI - turn, 0); }, at = (s, d, y, ls, ld, ly) => { camera.position.set(B.x + rx * s + fx * d, B.y + y, B.z + rz * s + fz * d); camera.lookAt(B.x + rx * ls + fx * ld, B.y + ly, B.z + rz * ls + fz * ld); };
    put(c, -0.55, 0, -0.55); put(da, 0.5, 0.1, 0.6); put(ca, 1.35, 0.5, 0.75); put(lu, -1.5, 0.55, -0.6); for (const q of [da, ca, lu, c]) { q.cheerMode = 'idle'; q.noMoves = false; }
    K.mountUI('<div style="--rl:#9dffc4;position:absolute;inset:0">' + REEL.LINE + '</div>' + K.skipHint()); const z = $('cineUI').style.zIndex; $('cineUI').style.zIndex = 40; const f0 = camera.fov, S1 = (k, who, ch, cam, on) => ({s:RT(k), who, c:ch, d:[...RT(k)].length / (lang === 'zh' ? 7.4 : 19) + 1.0, f:40, cam, on}), e = REEL.sm;
    const F = REEL.runner([
      S1('rio1', RT('rio_n1'), da, u => at(-0.2 - 0.5 * e(u), -3.9 + 0.9 * e(u), 1.75, 0.05, 0.1, 1.32), () => { E.react(da, 'greet', 4); S('crowd_cheer', {vol:0.5}); }),
      S1('rio2', T('rio.hero'), c, u => at(0.5, -1.75 + 0.1 * u, 1.58, -0.5, 0, 1.4), () => { put(c, -0.55, 0, -0.35); }),
      S1('rio3', RT('rio_n2'), ca, u => at(0.35, -1.55, 1.6, 1.25, 0.5, 1.4), () => { put(c, -0.55, 0, -0.8); put(ca, 1.35, 0.5, 0.35); }),
      S1('rio4', RT('rio_n3'), lu, u => at(-0.7 + 0.1 * u, -1.5, 1.56, -1.45, 0.55, 1.33), () => { put(lu, -1.5, 0.55, -0.2); E.react(lu, 'proud', 4); }),
      S1('rio5', T('rio.hero'), c, u => at(-0.35, -1.95 + 0.35 * e(u), 1.42, -0.52, 0, 1.4), () => { put(c, -0.55, 0, -0.08); E.react(c, 'engage', 5); }),
      S1('rio6', RT('rio_all'), da, u => at(-0.1, -2.9 - 1.0 * e(u), 1.5 + 0.7 * e(u), 0, 0.3, 1.45), () => { put(c, -0.55, 0, -0.1); put(da, 0.5, 0.1, 0.1); put(ca, 1.35, 0.5, 0.2); E.say(ca, 2); E.say(lu, 2); E.say(c, 2); for (const q of [c, da, ca, lu]) E.react(q, 'victory', 4); S('crowd_cheer', {vol:0.8}); })]);
    return {F, tick(dt) { R.T += dt; entities(dt); for (const r of R.all) if (r !== R.hero) pose(r, dt); if (R.crowd) R.crowd.forEach(q => animChar(q, dt, 0, q.cheerMode || 'cheer')); animChar(c, dt, 0, 'idle'); }, end() { K.unmountUI(); $('cineUI').style.zIndex = z; camera.fov = f0; for (const q of [da, ca, lu]) q.cheerMode = 'cheer'; camL.set(B.x + fx * 4.5, B.y + 1.1, B.z + fz * 4.5); }}; }
  function finish(dt) {
    if (R.talk) { R.talk.tick(dt); if (R.skipReq) { R.skipReq = false; R.talk.F.skip(); } if (R.talk.F.step(dt)) return; R.talk.end(); R.talk = null; R.ft = 13.2; }
    if (!R.talked && R.dis && R.ft > 6.7) { R.talked = true; try { R.talk = rallyTalk(); return; } catch (e) { console.error(e); R.ft = 13.2; } }
    const h = R.hero, ft = (R.ft += dt), sl = ft < 2.6 ? 0.38 + ft * 0.1 : 1, d2 = dt * sl, T2 = 13.2, TE = 20.6, RL = R.rally;
    step(h, d2, {steer:(0 - h.d) * 0.25, pedal:0, brake:h.s > C.FIN + 4 ? 0.9 : 0.15});
    for (const r of R.rivals) { step(r, d2, r.s > C.FIN + 4 ? {steer:((-2.0 - r.idx * 1.25) - r.d) * 0.3, pedal:0, brake:0.8} : aiCtrl(r, d2)); if (!r.fin && r.s >= C.FIN) { r.fin = true; r.finT = R.t; R.order.push(r); } }
    if (ft > 0.4 && !R.conf1) { R.conf1 = true; for (const s2 of [-1, 1]) { P(C.FIN, s2 * (widthAt(C.FIN) / 2 + 0.5), 5.2, _v); burst(E.confetti, _v.x, _v.y, _v.z, 120, 7, CC); } }
    if (ft > 3.2 && !R.conf2) { R.conf2 = true; P(h.s + 4, 0, 3, _v); burst(E.confetti, _v.x, _v.y, _v.z, 160, 8, CC); S('crowd_cheer', {vol:0.7}); }
    if (ft > 5.2 && !R.dis && h.v < 1.5) { R.dis = true; h.off = true; const c = h.c; scene.attach(c.root); P(h.s - 0.2, h.d - 0.95, 0, c.root.position); c.root.rotation.set(0, headAt(h.s) + Math.PI * 0.85, 0); c.pedalPts = null; c.seatPt = null; c.gripPts = null; h.rig.rotation.z = 0.12;
      R.walk = {to:P(Math.max(h.s + 3, Math.min(h.s + 8, C.FIN + 27.5)), 2.6, 0, V())}; S('crowd_cheer', {vol:0.6}); }
    // the hero walks over to the rally, the front row comes to meet him
    if (R.dis && R.walk) { const c = h.c, p = c.root.position, to = R.walk.to, dx = to.x - p.x, dz = to.z - p.z, dd = Math.hypot(dx, dz);
      if (dd > 0.2) { const sp = Math.min(1.6, dd * 2) * dt; p.x += dx / dd * sp; p.z += dz / dd * sp; c.root.rotation.y = Math.atan2(dx, dz); R.walk.on = true; }
      else { R.walk.on = false; const tg = P(C.FIN + 40, 3.2, 0, V()); c.root.rotation.y = Math.atan2(tg.x - p.x, tg.z - p.z); }
      if (RL && ft > 6.0) RL.greet.forEach((g, i) => { const q = g.root.position, ux = q.x - to.x, uz = q.z - to.z, ul = Math.hypot(ux, uz) || 1, rr = 1.5 + i * 0.35, tx = to.x + ux / ul * rr, tz = to.z + uz / ul * rr, ex = tx - q.x, ez = tz - q.z, el = Math.hypot(ex, ez);
        if (el > 0.15) { const sp = Math.min(1.3, el * 2) * dt; q.x += ex / el * sp; q.z += ez / el * sp; g.root.rotation.y = Math.atan2(ex, ez); g.cheerMode = 'walk'; } else { g.root.rotation.y = Math.atan2(p.x - q.x, p.z - q.z); g.cheerMode = i === 0 ? 'greet' : 'cheer'; } }); }
    R.T += d2; entities(d2); for (const r of R.all) if (!(r === h && R.dis)) pose(r, d2);
    if (R.dis) { const on = R.walk && R.walk.on; animChar(h.c, dt, on ? 1.4 : 0, on ? 'walk' : ft > 9.2 && ft < T2 - 0.4 ? 'talk' : ft < 9.2 ? 'greet' : 'cheer'); }
    if (R.crowd) R.crowd.forEach(c => { if (!c._far) animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'); });
    // the welcome from the trio, then the hero's words: the mission starts here
    { const A = TX('arrive'), el = $('dhLine'), li = -1;   /* the welcome is now a scene of its own: rallyTalk() */
      if (li < 0 || !Array.isArray(A)) el.style.display = 'none'; else { const st = li ? 9.2 : 6.2, who = li ? T('rio.hero') : A[0], txt = who + ': ' + A[li + 1], n = Math.min(txt.length, Math.floor((ft - st) * 52) + who.length + 2); el.style.display = ''; el.textContent = txt.slice(0, n); } }
    // the camera: low beside the line, round the hero as he stops, beside him as he joins the rally, then up over the crowd, the trio and the beach
    const hp = R.dis ? h.c.root.position.clone().add(V(0, 1.25, 0)) : P(h.s, h.d, 1.2, V()), hh = headAt(h.s);
    if (ft < 3.4) { P(C.FIN + 3, -widthAt(C.FIN) / 2 + 1.2, 0.9, _v); camera.position.lerp(_v, ft < 0.05 ? 1 : 1 - Math.exp(-dt * 5)); camera.lookAt(hp); camera.fov = mix(camera.fov, 42, 1 - Math.exp(-dt * 3)); }
    else if (ft < 6.4) { const a = (ft - 3.4) / 3.0, ang = hh + Math.PI * (0.35 + a * 0.5); _v.set(hp.x + Math.sin(ang) * 5.2, hp.y + 1.0 + a * 0.5, hp.z + Math.cos(ang) * 5.2); camera.position.lerp(_v, 1 - Math.exp(-dt * 3)); camera.lookAt(hp); camera.fov = mix(camera.fov, 48, 1 - Math.exp(-dt * 2)); }
    else if (ft < T2) { const a = (ft - 6.4) / (T2 - 6.4), fx = Math.sin(hh), fz = Math.cos(hh), lx = Math.cos(hh), lz = -Math.sin(hh);   // forward along the avenue, and to the left (city side)
      _v.set(hp.x - fx * (2.6 - a * 1.2) + lx * (5.6 - a * 1.0), hp.y + 0.5, hp.z - fz * (2.6 - a * 1.2) + lz * (5.6 - a * 1.0)); camera.position.lerp(_v, 1 - Math.exp(-dt * 2.2));
      _w.set(hp.x + fx * 4.5 - lx * 1.2, hp.y - 0.1, hp.z + fz * 4.5 - lz * 1.2); camL.lerp(_w, ft < 6.5 ? 1 : 1 - Math.exp(-dt * 2.5)); camera.lookAt(camL); camera.fov = mix(camera.fov, 50, 1 - Math.exp(-dt * 2)); }
    else { const a = sm(cl((ft - T2) / 6.4, 0, 1)); P(h.s - 6 - a * 24, -2 - a * 18, 4 + a * 32, _v);   /* up over the road first, clear of the palms */ camera.position.lerp(_v, 1 - Math.exp(-dt * 2.2)); P(C.FIN + 52 + a * 110, 4 + a * 90, 1.5 - a * 6, _w); camL.lerp(_w, 1 - Math.exp(-dt * 2.5)); camera.lookAt(camL); camera.fov = mix(camera.fov, 55, 1 - Math.exp(-dt * 1.5)); }
    camera.updateProjectionMatrix();
    if (ft > 6.0 && !R.ban2) { R.ban2 = true; $('dhBanner').style.opacity = 0; }
    if (ft > T2 + 0.6 && !R.ban3) { R.ban3 = true; $('dhBanA').textContent = TX('copa'); $('dhBanB').textContent = TX('copaSub'); $('dhBanC').textContent = ''; $('dhBanner').style.opacity = 1; S('crowd_cheer', {vol:0.5}); }
    if (ft > TE - 1.4 && !R.fade) { R.fade = true; const f = $('dhFade'); f.style.background = '#fff'; f.style.transition = 'opacity 1.2s'; f.style.opacity = 1; }
    if (ft > TE || (R.skipReq && ft > 0.8)) { R.skipReq = false; $('dhLine').style.display = 'none'; end(); }
  }

  // ---------------- entry and exit
  let onDone = null;
  function play(done) {
    onDone = done; E.state = 'downhill'; closeOvl(); $('title').classList.add('hidden');
    const RP = PHASES.find(p => p.id === 'rio'); E.phase = {id:'downhill', sky:{}};
    newScene({top:0x2a78d0, bot:0xcfe4f4, fog:0xd4e6f2, sunPos:[260, 320, -1000], clouds:16, cloudZ:0, fogNear:320, fogFar:3600, sun:2.2}); camera.far = 3700; camera.updateProjectionMatrix(); if (window.FXP) FXP.setLook('downhill');
    renderer.setClearColor(0x9cc8ea, 1);
    R = {chips:[], T:0, t:0, mode:'intro', it:0, obst:[], ramps:[], pick:[], pads:[], traps:[], flying:[], anim:[], crowd:[], order:[], fx:[], blds:[], msgT:0};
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
    for (const r of R.all) { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), TM.bubble); b.position.y = 1.0; b.visible = false; r.rig.add(b); r.shield = b;
      const fl = EFX.flame(0.26, 1.6); fl.position.set(0, 0.5, -1.4); fl.visible = false; r.rig.add(fl); r.flame = fl; }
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
    camera.far = 2600; camera.updateProjectionMatrix(); E.player.vehicle = null; R = null; if (done) done();
  }
  // ---------------- the prologue's prologue: the summit, the message about the rally, the rivals roaring up, "let's see who gets there first"
  const SH = [4.8, 10.0, 15.2, 18.4, 24.4];   // ends of: the aerial view, the phone, the rivals, mounting, the course card
  function story(dt) {
    const h = R.hero, hc = h.c; R.T += dt;
    { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { if (p.buttons.some((b, i) => b.pressed && !GPS.prev[i])) R.skipReq = true; GPS.prev = p.buttons.map(x => x.pressed); break; } }
    if (R.skipReq && R.it > 0.6) { R.skipReq = false; R.it = R.it < SH[3] ? SH[3] : SH[4]; }
    const u = (R.it += dt), shot = SH.findIndex(e => u < e); $('dhSkip').style.display = '';
    R.rivals.forEach((r, i) => { const k = sm(cl((u - SH[1] + 0.4 - i * 0.3) / 4.4, 0, 1)), ns = mix(-80 - i * 7, GRID[i][0], k); r.v = k < 1 ? Math.max(0, (ns - r.s) / Math.max(dt, 1e-3)) : 0; r.s = ns; r.v = Math.min(r.v, 22); });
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
    entities(dt); R.all.forEach(r => pose(r, dt)); if (R.crowd) R.crowd.forEach(c => { if (!c._far) animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'); });
    if (u >= SH[4]) { el.style.display = 'none'; $('dhCard').style.opacity = 0; $('dhPhone').style.opacity = 0; $('dhTitle').style.opacity = 0; $('dhSkip').style.display = 'none'; R.mode = 'count'; R.ct = 0;
      if (h.off) { h.off = false; h.rig.add(hc.root); hc.root.position.set(0, 0.05, 0); hc.root.rotation.set(0, 0, 0); } R.rivals.forEach((r, i) => { r.s = GRID[i][0]; r.d = GRID[i][1]; r.v = 0; }); chase(0, true); } }
  function update(dt) {
    if (!R) return; if (R.hero) { R.fakeV.vF = R.hero.v; R.fakeV.pos.copy(R.hero.rig.position); E.player.pos.copy(R.hero.rig.position); } if (R.paused) return;
    if (R.mode === 'intro') { story(dt); return; }
    R.T += dt; clocks();
    if (R.mode === 'count') { const was = Math.floor(R.ct); R.ct += dt; const n = Math.floor(R.ct), el = $('dhCount'); if (input(dt).pause) return togglePause();
      if (n !== was || R.ct === dt) { if (n < 3) { el.textContent = 3 - n; el.style.color = '#fff'; S('ui_goal_tick') || sfx(660, 0.12, 'square', 0.05); } else { el.textContent = TX('go'); el.style.color = '#ffd400'; S('ref_whistle') || sfx(990, 0.3, 'square', 0.06); } el.style.opacity = 1; }
      (R.lights || []).forEach((l, i) => l.material.color.setHex(R.ct >= 3 ? 0x20ff60 : i < n + 1 ? 0xff2020 : 0x301010));
      entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); if (R.crowd) R.crowd.forEach(c => { if (!c._far) animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'); });
      if (R.ct >= 3) { R.mode = 'race'; R.all.forEach(r => r.v = 2.5); } return; }
    if (R.mode === 'race' || R.mode === 'lose') { const el = $('dhCount'); if (el.style.opacity !== '0' && R.t > 0.8) el.style.opacity = 0;
      if (R.mode === 'race') race(dt); else { const h = R.hero; step(h, dt, {steer:0, pedal:0, brake:0.8}); for (const r of R.rivals) step(r, dt, r.s > C.FIN + 6 ? {steer:0, pedal:0, brake:0.8} : aiCtrl(r, dt)); }
      if (!R) return; entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); sounds(); if (R.crowd) R.crowd.forEach(c => { if (!c._far) animChar(c, dt, c.cheerMode === 'walk' ? 1.2 : 0, c.cheerMode || 'cheer'); }); E.player.pos.copy(R.hero.rig.position); return; }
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
  const SUM = {u:-46, d:-6, a:54, b:30};   // the summit plateau: an ellipse behind the start in (along, across) coordinates
  function landAt(x, zz) {   // nearest course point (coarse then fine) → s, signed d → blended zone profiles
    let bi = 0, bd = 1e18; for (let i = 0; i < C.N; i += 8) { const dx = x - C.X[i], dz = zz - C.Z[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
    for (let i = Math.max(0, bi - 8); i <= Math.min(C.N - 1, bi + 8); i++) { const dx = x - C.X[i], dz = zz - C.Z[i], q = dx * dx + dz * dz; if (q < bd) { bd = q; bi = i; } }
    if (bi < 40) { const h0 = C.H[0], u = (x - C.X[0]) * Math.sin(h0) + (zz - C.Z[0]) * Math.cos(h0), dd = -(x - C.X[0]) * Math.cos(h0) + (zz - C.Z[0]) * Math.sin(h0);   // the summit plateau behind the start
      if (u < 4) { const r = Math.hypot((u - SUM.u) / SUM.a, (dd - SUM.d) / SUM.b); if (r < 1) return {s:0, d:dd, y:C.Y[0] - 0.03, z:0, e:r * 30, plaza:r, u}; } }
    const h = C.H[bi], d = -(x - C.X[bi]) * Math.cos(h) + (zz - C.Z[bi]) * Math.sin(h), s = bi, W = C.W[bi] / 2;
    const far = Math.sqrt(bd); if (far > 420) return {s, d, y:-6, z:C.Zn[bi], e:far};
    const [t0, t1] = C.zr[4], inT = s > t0 + 2 && s < t1 - 2;
    if (Math.abs(d) < W + (inT ? 7.5 : 0.3)) return {s, d, y:C.Y[bi] - 0.45, z:C.Zn[bi], e:Math.abs(d) - W, road:true};   // under the road (and, in the tunnel, under its walls too)
    let y = 0, wt = 0;
    for (let z = 0; z < 6; z++) { let w = zoneW(s, z); if (!w) continue; if (z === 4) { const e4 = Math.abs(d) - W, din = Math.min(s - t0 - 2, t1 - 2 - s), k = cl((din - 7) / 4, 0, 1); if (e4 < 44) w *= mix(k, 1, cl((e4 - 24) / 20, 0, 1)); }   /* next to the street the hill only rises well behind the portal's face (the 6 m ground triangles must not ramp up in front of it); farther out, behind the buildings, it blends in */ if (z !== 4 && inT) w = 0; if (!w) continue; y += w * profile(z, s, d, x, zz); wt += w; }
    y = wt ? y / wt : yAt(s); if (far > 300) y = mix(y, -6, (far - 300) / 120);
    if (bi < 40) { const h0 = C.H[0], u = (x - C.X[0]) * Math.sin(h0) + (zz - C.Z[0]) * Math.cos(h0), dd = -(x - C.X[0]) * Math.cos(h0) + (zz - C.Z[0]) * Math.sin(h0), r = Math.hypot((u - SUM.u) / SUM.a, (dd - SUM.d) / SUM.b);
      if (r < 1.6 && u < 30) { const edge = C.Y[0] - 0.03 - (r - 1) * (r - 1) * 160 - (r - 1) * 8; if (edge > y) return {s, d, y:edge, z:0, e:Math.abs(d) - W, rim:true}; } }   // its rocky rim
    return {s, d, y, z:C.Zn[bi], e:Math.abs(d) - W}; }
  function terrain() {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < C.N; i += 4) { x0 = Math.min(x0, C.X[i]); x1 = Math.max(x1, C.X[i]); z0 = Math.min(z0, C.Z[i]); z1 = Math.max(z1, C.Z[i]); }
    const M = 330, cs = 6; x0 -= M; x1 += M; z0 -= M; z1 += M; const nx = Math.ceil((x1 - x0) / cs), nz = Math.ceil((z1 - z0) / cs);
    const g = new THREE.PlaneGeometry(nx * cs, nz * cs, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), info = new Array(p.count), c = new THREE.Color();
    const K = {rock:lc(0x8f8a82), rockD:lc(0x6c6862), forest:lc(0x3f6a2e), forestD:lc(0x2c4f22), soil:lc(0x7a6448), grass:lc(0x6a8a3c), sand:lc(0xe6d2a4), wet:lc(0xb8a27a), pave:lc(0x9a968e), under:lc(0x6a7a6a), litter:lc(0x5e4a30)};
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), zz = p.getZ(i), L = landAt(x, zz); p.setY(i, L.y); info[i] = L; }
    g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { const L = info[i], x = p.getX(i), zz = p.getZ(i), y = p.getY(i), steep = 1 - nr.getY(i), n = fbm(x * 0.04, zz * 0.04);
      if (L.plaza !== undefined) { c.copy(K.forest).lerp(K.forestD, n * 0.8).lerp(K.grass, 0.25); if (L.plaza < 0.62) c.lerp(K.pave, cl((0.62 - L.plaza) * 9, 0, 1)); c.multiplyScalar(0.9 + n * 0.2); }
      else if (L.rim) { c.copy(K.rock).lerp(K.rockD, n).lerp(K.forest, cl(0.5 - steep, 0, 0.5)); }
      else if (y < -0.6) c.copy(K.under).lerp(K.sand, cl((y + 3) / 2.4, 0, 1));
      else if (L.z === 5 && L.d > 0 && L.e > 5) c.copy(K.sand).lerp(K.wet, cl((L.e - 60) / 14, 0, 1));
      else if ((L.z >= 2 && L.z !== 4) && L.e < (L.z === 2 ? 38 : 85) && Math.abs(y - yAt(L.s)) < 1.2) c.copy(K.pave).multiplyScalar(0.9 + n * 0.2);
      else { c.copy(K.forest).lerp(K.forestD, n); if (L.z <= 1 || L.z === 4) c.lerp(K.soil, cl(0.3 - L.e * 0.02, 0, 0.3)); if (L.z <= 1 || L.z === 4) { c.lerp(K.litter, cl(0.25 + (fbm(x * 0.15, zz * 0.15) - 0.5) * 0.9, 0, 0.6)).multiplyScalar(0.8); }
        const rock = cl((steep - 0.32) * 2.5, 0, 1); c.lerp(K.rock, cl(rock, 0, 1)).multiplyScalar(0.85 + n * 0.3); }   // the summit's flanks are wooded like the rest of the hill; bare granite only where it is steep
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // a fine detail texture in world space (grain, blades, pebbles, nearly white so the vertex colours keep their hue), so slopes are never flat colour
    { const uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 7, p.getZ(i) / 7); }
    const dt = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#e6e6e6'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.18, 1); noiseOverlay(q, w, h, 0.1, 4);
      for (let i = 0; i < 900; i++) { const x = rand(0, w), y = rand(0, h), l = rand(3, 9), a = -Math.PI / 2 + rand(-0.6, 0.6), v = rand(150, 255) | 0; q.strokeStyle = `rgba(${v},${v},${v},0.55)`; q.lineWidth = 1.2; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); q.stroke(); }
      for (let i = 0; i < 160; i++) { const v = rand(120, 200) | 0; q.fillStyle = `rgba(${v},${v},${v},0.7)`; q.beginPath(); q.ellipse(rand(0, w), rand(0, h), rand(1, 3), rand(1, 2.4), rand(0, 3), 0, 6.283); q.fill(); } });
    const m = new THREE.Mesh(g, vcM({roughness:0.95, map:dt})); m.receiveShadow = true; scene.add(m);
    // the height of the drawn ground (the 6 m triangles, not the smooth profile between their corners): what trees and plants stand on
    const W1 = nx + 1, gx0 = p.getX(0), gz0 = p.getZ(0); R.gy = (x, zz) => { const fx = (x - gx0) / cs, fz = (zz - gz0) / cs, ix = Math.floor(fx), iz = Math.floor(fz); if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return landAt(x, zz).y;
      const u = fx - ix, v = fz - iz, ya = p.getY(iz * W1 + ix), yb = p.getY((iz + 1) * W1 + ix), yc = p.getY((iz + 1) * W1 + ix + 1), yd = p.getY(iz * W1 + ix + 1); return u + v <= 1 ? ya + u * (yd - ya) + v * (yb - ya) : yc + (1 - u) * (yb - yc) + (1 - v) * (yd - yc); };
    R.foot = (x, zz, r) => Math.min(R.gy(x, zz), R.gy(x + r, zz), R.gy(x - r, zz), R.gy(x, zz + r), R.gy(x, zz - r));   // the low side of a trunk of radius r on a slope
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
          #include <fog_fragment_linear>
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
    TEX.granite = getTex('concrete');
    TEX.dirt = getTex('dirt');
    TEX.cobble = getTex('cobble');
    TEX.asphalt = getTex('asphalt');
    TEX.wave = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#f2efe8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1c1c1e'; const A = 46, per = 256;   // the Copacabana promenade: black and white Portuguese stone in waves
      for (let k = -1; k < 3; k++) { g.beginPath(); const y0 = k * per; for (let x = 0; x <= w; x += 4) g.lineTo(x, y0 + 64 + Math.sin(x / w * Math.PI * 2) * A); for (let x = w; x >= 0; x -= 4) g.lineTo(x, y0 + 64 + 128 + Math.sin(x / w * Math.PI * 2) * A); g.closePath(); g.fill(); }
      g.globalAlpha = 0.25; noiseFill(g, w, h, ['#000', '#fff', '#888'], 2600, 3); g.globalAlpha = 1; });
    TEX.stone = getTex('paving');
    TEX.planks = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { const v = 120 + Math.random() * 40 | 0; g.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.45 | 0})`; g.fillRect(0, i * 32, w, 30); g.fillStyle = 'rgba(40,25,10,.6)'; g.fillRect(0, i * 32 + 30, w, 2); g.fillStyle = 'rgba(50,30,15,.35)'; for (let k = 0; k < 6; k++) g.fillRect(Math.random() * w, i * 32 + Math.random() * 28, 30 + Math.random() * 60, 1); } });
    TEX.tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8e6e0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,118,110,.5)'; for (let i = 0; i <= 16; i++) { g.beginPath(); g.moveTo(0, i * 16); g.lineTo(w, i * 16); g.stroke(); g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16, h); g.stroke(); } g.fillStyle = '#e07a1a'; g.fillRect(0, 150, w, 22); g.fillStyle = '#1d5fa8'; g.fillRect(0, 176, w, 8); });
    for (const k in TEX) { TEX[k].anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); }
  }
  function roads() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    const SM = (n, o) => { const m = texMat(getTex(n), 1, 1, o); return m; }, mats = {0:SM('stone', {roughness:0.85, color:0xb4aea4}), 1:SM('dirt', {roughness:1, color:0xa58d78}), 2:SM('cobble', {roughness:0.8}), 3:SM('asphalt', {roughness:0.75}), 4:SM('asphalt', {roughness:0.7}), 5:SM('asphalt', {roughness:0.75})};
    for (let z = 0; z < 6; z++) { const [a, b] = zr[z]; ribbon(Math.max(0, a - 1), Math.min(C.L, b + 1), s => [-W(s), W(s), 0.02], mats[z], {tile:z === 1 ? 7 : z === 2 ? 3 : z === 0 ? 4.4 : 6}); }
    const skirt = stdMat({color:0x5a5650, roughness:1, side:THREE.DoubleSide}); for (const sd of [-1, 1]) ribbon(0, C.L, s => [sd * W(s), sd * W(s), 0.02, -0.9], skirt, {uA:0, uB:1});
    // lane lines on the asphalt, the city kerbs and pavements
    const line = new THREE.MeshBasicMaterial({color:0xf2efe6, polygonOffset:true, polygonOffsetFactor:-2}), yel = new THREE.MeshBasicMaterial({color:0xf2c400, polygonOffset:true, polygonOffsetFactor:-2});
    for (const z of [3, 4, 5]) { const [a, b] = zr[z]; for (let s = a + 4; s < b - 4; s += 9) ribbon(s, s + 4.5, () => [-0.08, 0.08, 0.04], line, {step:4.5}); for (const sd of [-1, 1]) ribbon(a, b, s => [sd * (W(s) - 0.45), sd * (W(s) - 0.3), 0.04], z === 4 ? yel : line, {step:3}); }
    const kerb = stdMat({color:0xc8c4bc, roughness:0.8, side:THREE.DoubleSide}), pave = SM('paving', {roughness:0.85}), wave = stdMat({map:TEX.wave, roughness:0.8});
    for (const z of [2, 3, 5]) { const [a, b] = zr[z]; for (const sd of [-1, 1]) { const wid = z === 5 && sd > 0 ? 7 : 4, m = z === 5 ? wave : pave;
      ribbon(a - 10, b + (z === 5 ? 0 : 10), s => [sd * W(s), sd * W(s), 0.02, 0.17], kerb, {uA:0, uB:1, step:2});
      ribbon(a - 10, b + (z === 5 ? 0 : 10), s => sd < 0 ? [-W(s) - wid, -W(s), 0.17] : [W(s), W(s) + wid, 0.17], m, {tile:z === 5 ? 7 : 2, step:2}); } }
    // Copacabana: the other carriageway of the Avenida Atlântica beyond the median, with its own pavement
    { const [a, b] = zr[5]; ribbon(a, b, s => [-W(s) - 4 - 11, -W(s) - 4, 0.03], mats[5], {tile:6}); ribbon(a, b, s => [-W(s) - 4 - 11 - 5, -W(s) - 4 - 11, 0.17], wave, {tile:7}); }
  }
  // ---------------- props: merged, vertex-coloured models (one draw each), cached per kind
  const PC = {}, VCM = vcM({roughness:0.75});
  const prop = (key, fn) => { if (!PC[key]) { const b = PROP.B(); fn(b); PC[key] = b.build(); } const m = new THREE.Mesh(PC[key], VCM); m.castShadow = true; m.receiveShadow = true; return m; };
  // street furniture is drawn only while the race is near it
  const near = (m, s, r = 210) => { (R.near || (R.near = [])).push([m, s, r]); return m; };
  function place(m, s, d, yo, ry, parent) { if (R && m.material && m.material === KIT.mat() && !parent && s > 300) near(m, s); P(s, d, yo || 0, m.position); m.rotation.order = 'YXZ'; m.rotation.y = headAt(s) + (ry || 0); (parent || scene).add(m); return m; }
  let OID = 0;
  function obstacle(m, s, d, r, len, h, o = {}) { const q = Object.assign({id:++OID, s, d, r, len, h, mesh:m, soft:false}, o); if (m) q.home = [m.position.clone(), m.rotation.clone()]; if (E.diff === 'easy' && !q.heavy && !q.keep && !q.soft && (R.oN = (R.oN || 0) + 1) % 3 === 0) { if (m) m.visible = false; return q; }   /* EASY: one hazard in three is cleared off the road */ R.obst.push(q); return q; }
  const P_ = {
    rock:(s) => boulder(typeof s === 'number' ? s : String(s).length * 3.7 + String(s).charCodeAt(String(s).length - 1)),
    log:() => prop('log', b => { b.merge(OBJ.log(1, 3.4, 0.24, 0), b.M(0, 0, 0, 0, Math.PI / 2, 0)); return; b.cyl(0.24, 0.24, 3.4, 10, 0, 0.24, 0, 0x6a4a2c, 0, 0, Math.PI / 2); for (const x of [-1.71, 1.71]) b.cyl(0.2, 0.2, 0.02, 10, x, 0.24, 0, 0xc8a070, 0, 0, Math.PI / 2); b.sph(0.12, 0.6, 0.46, 0.05, 0x4a7a2a, 1.6, 0.5, 1, 6, 4); b.sph(0.1, -0.9, 0.45, -0.08, 0x5a8a3a, 1.5, 0.5, 1, 6, 4); }),
    cone:() => prop('cone', b => { b.merge(EFX.itemGeo('clear'), b.M(0, 0.35, 0, 0, 0, -0.14, 0.88, 0.88, 0.88)); return; b.box(0.42, 0.04, 0.42, 0, 0.02, 0, 0x222222); b.cyl(0.04, 0.17, 0.62, 10, 0, 0.33, 0, 0xf06010); b.cyl(0.105, 0.13, 0.1, 10, 0, 0.36, 0, 0xf2f2f2); }),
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
  // the street and beach furniture comes from the workshop (js/rioprops.js, js/objects.js); these take the place of the first simple versions above
  { const K = f => (...a) => { const m = new THREE.Mesh(f(...a), KIT.mat()); m.castShadow = m.receiveShadow = true; return m; };
    for (const k of ['cone', 'barrier', 'cocoCart', 'kiosk', 'lamp', 'newsstand', 'hotdog', 'posto', 'volley', 'crowdBar', 'boat', 'iceTrike', 'triangle', 'handTruck', 'fruit']) P_[k] = K(RPROP[k]);
    P_.table = K(() => RPROP.table()); P_.bench = K(() => OBJ.bench(1.8)); P_.parasol = K(c => OBJ.cafe(c, 0xf6f4ee)); P_.fallen = K(c => OBJ.cafe(c, 0xf6f4ee, {nobase:true})); P_.beachChair = K(c => OBJ.beachChair(c, 0xf6f4ee));
    P_.rock = s => { const g = new THREE.Group(), m = K(RPROP.rock)(typeof s === 'number' ? s : String(s).length * 3 + String(s).charCodeAt(String(s).length - 1)); m.scale.setScalar(0.98); g.add(m); return g; }; }
  // facades: pastel Urca houses with shutters, Copacabana and Botafogo apartment towers with balconies
  const FAC = {};
  // ---------------- Copacabana façades in depth: the same builders as the Rio map (copied, so the map itself is untouched)
  const LSPH = new THREE.SphereGeometry(1, 8, 6);   // small round goods: a light sphere
  let RI = null, RF = null, RZ = null, RS = null; const RPG = new THREE.PlaneGeometry(1, 1), RMC = {};
  const rPlane = (key, mk, w, h, p, ry) => { const mat = RMC[key] || (RMC[key] = Object.assign(mk(), {polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4})), q = new THREE.Mesh(RPG, mat); q.scale.set(w, h, 1); q.position.set(...p); q.rotation.y = ry; RS.add(q); return q; };   // labels and signs: one material per text, batched
  function rzM() {
    if (RZ) return RZ; const env = vxEnv(), met = (c, r = 0.35, m = 0.7) => { const q = stdMat({color:c, roughness:r, metalness:m}); if (env) { q.envMap = env; q.envMapIntensity = 0.8; } return q; };
    const glass = stdMat({color:0xa9bccb, roughness:0.05, metalness:0.7, transparent:true, opacity:0.22, depthWrite:false}); if (env) { glass.envMap = env; glass.envMapIntensity = 0.65; }
    const plasterT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 1); noiseOverlay(g, w, h, 0.03, 5);
      for (let i = 0; i < 18; i++) { const x = rand(0, w), l = rand(30, 160), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(90,80,70,.12)'); gr.addColorStop(1, 'rgba(90,80,70,0)'); g.fillStyle = gr; g.fillRect(x, rand(0, h), rand(2, 6), l); } });
    const blindT = canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, '#fbfaf5'); gr.addColorStop(0.65, '#e9e5dc'); gr.addColorStop(1, '#aaa49a'); g.fillStyle = gr; g.fillRect(0, y, w, 7); g.fillStyle = 'rgba(45,40,34,.6)'; g.fillRect(0, y + 7, w, 1); } });
    const shutT = canvasTex(64, 128, (g, w, h) => { for (let y = 0; y < h; y += 6) { const gr = g.createLinearGradient(0, y, 0, y + 6); gr.addColorStop(0, '#f0eee8'); gr.addColorStop(0.7, '#d4d0c6'); gr.addColorStop(1, '#8a867e'); g.fillStyle = gr; g.fillRect(0, y, w, 6); } });
    const curT = canvasTex(128, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 12), v = 214 + s * 38 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } });
    return (RZ = {plasterT, glass, alu:met(0xc8ccd2, 0.3, 0.8), bronze:met(0x3a322a, 0.4, 0.6), steel:met(0xc9ccd0, 0.25, 0.9), white:toon(0xf4f3ee, {roughness:0.45}), stone:toon(0xe8e2d6, {roughness:0.55}),
      marble:stdMat({map:canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#ece8e0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(130,120,110,.3)'; for (let k = 0; k < 10; k++) { g.beginPath(); let x = rand(0, w), y = 0; g.moveTo(x, y); while (y < h) { x += rand(-12, 12); y += rand(6, 18); g.lineTo(x, y); } g.stroke(); } }), roughness:0.25, metalness:0.05}),
      core:toon(0x24272c, {roughness:0.95}), slab:toon(0xdcd8d0, {roughness:0.8}), curtain:stdMat({map:curT, roughness:0.9}), shutter:stdMat({map:shutT, roughness:0.6}), dark:toon(0x1c1d20, {roughness:0.5}),
      lit:stdMat({color:0x2a2620, emissive:0xffd8a0, emissiveIntensity:0, roughness:0.9}), lampOn:new THREE.MeshBasicMaterial({color:lin(0xfff0c8)}), blindT, w:toon(0xffffff, {roughness:0.55}), g:toon(0xffffff, {roughness:0.22}), tile:toon(0x6a6660, {roughness:0.6})});
  }
  const rBlind = (k) => { const key = 'bl' + k; return RZ[key] || (RZ[key] = (() => { const t = RZ.blindT.clone(); t.needsUpdate = true; t.repeat.set(1, k * 1.3 / 0.3); return stdMat({map:t, roughness:0.6}); })()); };
  const rPlaster = {}; const plasterMat = (c) => rPlaster[c] || (rPlaster[c] = (() => { const t = rzM().plasterT.clone(); t.needsUpdate = true; return stdMat({map:t, color:c, roughness:0.85}); })());
  const RFace = (ox, oz, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return {ox, oz, ry, c, s, w:(a, y, d) => [ox + a * c + d * s, y, oz - a * s + d * c], n:[s, 0, c], t:[c, 0, -s]}; };
  function RShell(mat, TU = 3) {
    const P = [], N = [], U = [], I = []; const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const quad = (v, n, uv) => { const b = P.length / 3, e1 = sub(v[1], v[0]), e2 = sub(v[2], v[0]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (let i = 0; i < 4; i++) { P.push(...v[i]); N.push(...n); U.push(uv[i][0] / TU, uv[i][1] / TU); } if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    return {piece(F, a0, a1, y0, y1, d0, d1, S) { const w = F.w, neg = v => [-v[0], -v[1], -v[2]];
        if (S.f) quad([w(a0, y0, d1), w(a1, y0, d1), w(a1, y1, d1), w(a0, y1, d1)], F.n, [[a0, y0], [a1, y0], [a1, y1], [a0, y1]]);
        for (const [on, a, n] of [[S.l, a0, neg(F.t)], [S.r, a1, F.t]]) if (on) for (const [ya, yb] of on) quad([w(a, ya, d0), w(a, ya, d1), w(a, yb, d1), w(a, yb, d0)], n, [[d0, ya], [d1, ya], [d1, yb], [d0, yb]]);
        if (S.t) quad([w(a0, y1, d0), w(a1, y1, d0), w(a1, y1, d1), w(a0, y1, d1)], [0, 1, 0], [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]);
        if (S.b) quad([w(a0, y0, d0), w(a1, y0, d0), w(a1, y0, d1), w(a0, y0, d1)], [0, -1, 0], [[a0, d0], [a1, d0], [a1, d1], [a0, d1]]); },
      build() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
        const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; scene.add(m); return m; }};
  }
  function rSkin(SH, F, A0, A1, H, T, ops) {
    const xs = [...new Set([A0, A1, ...ops.flatMap(o => [o.a0, o.a1])])].filter(x => x >= A0 && x <= A1).sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; if (xb - xa < 1e-4) continue;
      const here = ops.filter(o => o.a0 < xb - 1e-4 && o.a1 > xa + 1e-4).sort((p, q) => p.y0 - q.y0);
      const side = (ya, yb, e) => ops.filter(o => Math.abs((e === 'l' ? o.a1 : o.a0) - (e === 'l' ? xa : xb)) < 1e-4 && o.y0 < yb && o.y1 > ya).map(o => [Math.max(ya, o.y0), Math.min(yb, o.y1)]);
      let y = 0, prev = false; const put = (ya, yb, top, bot) => { if (yb - ya < 1e-4) return; const l = side(ya, yb, 'l'), r = side(ya, yb, 'r'); if (i === 0) l.push([ya, yb]); if (i === xs.length - 2) r.push([ya, yb]); SH.piece(F, xa, xb, ya, yb, -T, 0, {f:1, l:l.length && l, r:r.length && r, t:top, b:bot}); };
      for (const o of here) { put(y, o.y0, true, prev); y = o.y1; prev = true; } put(y, H, false, prev); }
  }
  const lookOf = (seed) => { const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, r2 = Math.abs(Math.sin(seed * 78.233) * 12345.678) % 1;
    return r < 0.4 ? {t:'blind', k:[0.25, 0.45, 0.7, 1][r2 * 4 | 0]} : r < 0.72 ? {t:'cur', col:[0xf3ede2, 0xe8e2d4, 0xdcd6ca, 0xd4dbd2, 0xe9dfcf, 0xf2d8c8][r2 * 6 | 0]} : {t:'shut', k:[0.2, 0.45, 0.8, 1][r2 * 4 | 0]}; };
  // what fills one upper-floor opening, and its sill, head band and (for balcony doors) the balcony
  function rOpening(F, o, T, look, rail, lit) {
    const Z = rzM(), w = o.a1 - o.a0, h = o.y1 - o.y0, ac = (o.a0 + o.a1) / 2, dg = -T + 0.08, ft = 0.05, fd = 0.07;
    const put = (I, k, mat, a, y, d, sa, sy, sd, c) => { const p = F.w(a, y, d); I.add('r' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    put(RF, 'fr', Z.alu, o.a0 + ft / 2, o.y0 + h / 2, dg, ft, h, fd); put(RF, 'fr', Z.alu, o.a1 - ft / 2, o.y0 + h / 2, dg, ft, h, fd); put(RF, 'fr', Z.alu, ac, o.y1 - ft / 2, dg, w, ft, fd); put(RF, 'fr', Z.alu, ac, o.y0 + ft / 2, dg, w, ft, fd);
    put(RF, 'fr', Z.alu, ac + (o.k === 'B' ? 0 : w * 0.02), o.y0 + h / 2, dg + 0.015, ft * 1.2, h, fd * 0.6);   // the sliding sashes meet in the middle
    put(RF, 'gl', Z.glass, ac, o.y0 + h / 2, dg, w - 0.03, h - 0.03, 0.006);
    if (lit) put(RF, 'lit', Z.lit, ac, o.y0 + h / 2, -T + 0.018, w - 0.04, h - 0.04, 0.004);
    const db = -T + 0.035;
    if (look.t === 'blind') { const bh = Math.max(0.12, (h - 0.06) * look.k); const p = F.w(ac, o.y1 - 0.03 - bh / 2, db); RF.add('rbl' + look.k, CG.box, rBlind(look.k), p[0], p[1], p[2], w - 0.08, bh, 0.008, F.ry); put(RF, 'fr', Z.alu, ac, o.y1 - 0.03 - bh, db + 0.004, w - 0.08, 0.016, 0.025); }
    else if (look.t === 'cur') { const pw = Math.min(0.5, w * 0.3); for (const sd of [-1, 1]) put(RF, 'cur', Z.curtain, ac + sd * (w / 2 - 0.04 - pw / 2), o.y0 + h / 2 + 0.02, db, pw, h - 0.06, 0.03, look.col); }
    else { const sh = Math.max(0.1, h * look.k); put(RF, 'shut', Z.shutter, ac, o.y1 - sh / 2, dg + 0.04, w - 0.06, sh, 0.012); put(RF, 'shbox', Z.white, ac, o.y1 + 0.08, -T + 0.12, w + 0.04, 0.16, 0.2); }   // roller shutter in front of the glass, its box at the head
    if (o.k !== 'B') put(RI, 'sill', Z.stone, ac, o.y0 - 0.03, (-T + 0.1) / 2 + 0.02, w + 0.14, 0.06, T + 0.06);
    if (o.k === 'B') {   // balcony slab with a white steel railing, a glass one or a low parapet with a rail
      const bw = w + 0.6, dd = 0.95, y0 = o.y0 - 0.02;
      put(RI, 'slab', Z.slab, ac, y0 - 0.08, dd / 2, bw, 0.16, dd); put(RF, 'slabE', Z.white, ac, y0 - 0.08, dd + 0.01, bw + 0.02, 0.18, 0.02);
      if (rail === 'parapet') { put(RI, 'par', Z.white, ac, y0 + 0.45, dd - 0.06, bw, 0.9, 0.1); for (const sd of [-1, 1]) put(RI, 'par', Z.white, ac + sd * (bw / 2 - 0.05), y0 + 0.45, dd / 2, 0.1, 0.9, dd - 0.02); put(RF, 'rail', Z.steel, ac, y0 + 0.93, dd - 0.06, bw, 0.04, 0.06); }
      else { const R = rail === 'glass' ? Z.steel : Z.white; for (const [y, s] of [[y0 + 1.0, 0.05], [y0 + 0.1, 0.03]]) { put(RF, 'rail' + rail, R, ac, y, dd - 0.04, bw, s, 0.05); for (const sd of [-1, 1]) put(RF, 'rail' + rail, R, ac + sd * (bw / 2 - 0.025), y, dd / 2, 0.05, s, dd - 0.02); }
        if (rail === 'glass') { put(RF, 'balG', Z.glass, ac, y0 + 0.55, dd - 0.04, bw - 0.06, 0.85, 0.012); for (const sd of [-1, 1]) put(RF, 'balG', Z.glass, ac + sd * (bw / 2 - 0.025), y0 + 0.55, dd / 2, 0.012, 0.85, dd - 0.06); }
        else { for (let x = -bw / 2 + 0.12; x < bw / 2 - 0.05; x += 0.12) put(RF, 'bal', Z.white, ac + x, y0 + 0.55, dd - 0.04, 0.02, 0.86, 0.02); for (const sd of [-1, 1]) for (let z = 0.14; z < dd - 0.08; z += 0.12) put(RF, 'bal', Z.white, ac + sd * (bw / 2 - 0.025), y0 + 0.55, z, 0.02, 0.86, 0.02); } } }
    else put(RI, 'head', Z.stone, ac, o.y1 + 0.07, 0.012, w + 0.22, 0.14, 0.04);
  }
  // ground floor: a shop front (display window, recessed door, lit interior with the goods of its trade, the sign), the lobby, the garage
  function rShop(F, a0, a1, name, bg, fg, i) {
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, dg = -0.32, dd = -0.62, db = -1.98, aD = a1 - 0.75, aW1 = a1 - 1.45;   // glass line, door line, back wall; door bay at the right end
    const A = (k, geo, mat, a, y, d, sa, sy, sd, c, I = RI) => { const p = F.w(a, y, d); I.add('s' + k, geo, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    const B = (k, mat, a, y, d, sa, sy, sd, c, I) => A(k, CG.box, mat, a, y, d, sa, sy, sd, c, I);
    const col = new THREE.Color(bg).getHex(), wc = [0xf4e2c8, 0xdce8ee, 0xe8f0dc, 0xf6dcd6, 0xeae2f2, 0xf2ecd8][i % 6];
    B('floor', Z.tile, ac, 0.01, (db + 0) / 2, W, 0.02, -db, 0xd8d2c6); B('wall' + wc, toon(wc, {emissive:wc, emissiveIntensity:0.08, roughness:0.9}), ac, 1.8, db + 0.02, W, 3.6, 0.04);
    for (const a of [a0 + W * 0.3, a0 + W * 0.7]) B('light', Z.lampOn, a, 3.57, -1.2, W * 0.3, 0.02, 0.25, undefined, RF);
    for (const a of [a0 - 0.02, a1 + 0.02]) B('part' + wc, toon(wc, {emissive:wc, emissiveIntensity:0.08, roughness:0.9}), a, 2.3, (db - 0.25) / 2, 0.04, 4.6, -db - 0.25);   // side walls of the shop
    // display window, bulkhead, frame, transom; door vestibule with its side light; the door
    B('bulk', Z.tile, (a0 + aW1) / 2, 0.24, dg + 0.08, aW1 - a0, 0.48, 0.22, 0x3a3a3a); B('gl', Z.glass, (a0 + aW1) / 2, 1.6, dg, aW1 - a0 - 0.05, 2.24, 0.006, undefined, RF); B('gl', Z.glass, ac, 3.15, dg, W - 0.05, 0.74, 0.006, undefined, RF);
    for (const a of [a0 + 0.03, (a0 + aW1) / 2, aW1]) B('alu', Z.alu, a, 1.79, dg, 0.06, 3.58, 0.09); B('alu', Z.alu, a1 - 0.03, 1.79, dg, 0.06, 3.58, 0.09);
    for (const [y, h, a, w] of [[0.5, 0.05, (a0 + aW1) / 2, aW1 - a0], [2.75, 0.09, ac, W], [3.56, 0.06, ac, W]]) B('alu', Z.alu, a, y, dg, w, h, 0.09);
    B('gl', Z.glass, aW1, 1.6, (dg + dd) / 2, 0.006, 2.24, dg - dd, undefined, RF); B('alu', Z.alu, (aW1 + a1) / 2, 2.735, (dg + dd) / 2, a1 - aW1, 0.04, dg - dd);
    B('gl', Z.glass, aD, 1.36, dd, 1.16, 2.62, 0.006, undefined, RF); for (const [a, y, w, h] of [[aD - 0.6, 1.36, 0.08, 2.72], [aD + 0.6, 1.36, 0.08, 2.72], [aD, 2.67, 1.3, 0.1], [aD, 0.14, 1.3, 0.28]]) B('alu', Z.alu, a, y, dd, w, h, 0.07);
    B('steel', Z.steel, aD - 0.42, 1.1, dd + 0.09, 0.03, 0.75, 0.03); B('steel', Z.steel, aD, 0.14, dd + 0.04, 1.1, 0.22, 0.006);
    // sign: a raised panel with the name, over the opening
    rPlane('sign' + name + (i % 3), () => { const t = BRAND.tex(name, {city:'downhill', seed:i % 3, w:640, h:116, bg, fg, sub:SIGNART.SUB[name]}); return stdMat({map:t, emissive:0xffffff, emissiveIntensity:0.14, emissiveMap:t, roughness:0.45}); }, W - 0.4, 0.72, F.w(ac, 4.0, 0.085), F.ry); B('signBk', Z.dark, ac, 4.0, 0.035, W - 0.3, 0.8, 0.07);
    rPlane('open', () => new THREE.MeshBasicMaterial({map:textTex('ABERTO', {w:128, h:48, bg:'#14060a', color:'#ff3a4a'}), toneMapped:false}), 0.62, 0.24, F.w(a0 + 0.6, 2.35, dg - 0.04), F.ry);
    rGoods(name, F, a0 + 0.15, aW1 - 0.1, db, A, B);
  }
  function rGoods(N, F, X0, X1, db, A, B) {
    const Z = rzM(), R = rand, P = pick, zW = db + 0.02, zm = -1.25, zw = -0.55, yw = 0.6, XC = (X0 + X1) / 2, XL = X1 - X0;
    const bottleG = () => RZ.bottleG || (RZ.bottleG = new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.5, 0.62], [0.42, 0.72], [0.2, 0.8], [0.18, 1], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 12));
    const cylX = () => RZ.cylX || (RZ.cylX = new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2));
    const shelves = (ys, d = 0.4, c = 0xf2f2ee) => { for (const y of ys) B('shelf', Z.w, XC, y, zW + d / 2, XL, 0.03, d, c); for (const a of [X0, XC, X1]) B('shelf', Z.w, a, (ys[ys.length - 1] + 0.05) / 2, zW + d / 2, 0.03, ys[ys.length - 1] + 0.05, d + 0.02, c); };
    const riser = (c = 0x3a3d42) => B('riser', Z.w, XC, yw - 0.06, zw, XL - 0.1, 0.12, 0.3, c);
    const counter = (c = 0x6a4a32) => { B('counter', Z.w, XC + XL * 0.15, 0.47, zm, XL * 0.6, 0.94, 0.5, c); B('ctop', Z.g, XC + XL * 0.15, 0.96, zm, XL * 0.6 + 0.04, 0.04, 0.55, 0xe8e4dc); return 0.98; };
    const bottle = (a, y, d, r, h, c, cap = 0x1a1a1a) => { A('bottle', bottleG(), Z.g, a, y, d, r * 2, h, r * 2, c); A('cap', CG.cyl, Z.w, a, y + h + 0.012, d, r * 0.38, 0.024, r * 0.38, cap); };
    const box = (a, y, d, w, h, dp, c) => B('pack', Z.w, a, y + h / 2, d, w, h, dp, c);
    const menu = (title, lines, bgc, fgc) => rPlane('menu' + title, () => stdMat({map:textTex([title, ...lines], {w:400, h:150, bg:bgc, color:fgc}), roughness:0.6}), XL * 0.7, 0.6, F.w(XC, 2.15, zW + 0.03), F.ry);
    const caseG = (y0, h) => { B('caseB', Z.w, XC - XL * 0.15, y0 / 2, zm, XL * 0.6, y0, 0.5, 0xf2f0ea); B('caseG', Z.glass, XC - XL * 0.15, y0 + h / 2, zm + 0.25, XL * 0.6, h, 0.006, undefined, RF); B('caseG', Z.glass, XC - XL * 0.15, y0 + h, zm, XL * 0.6, 0.006, 0.5, undefined, RF); };
    const crate = (a, y, d, fr, n = 10) => { box(a, y, d, 0.36, 0.14, 0.28, 0xa8804a); for (let k = 0; k < n; k++) A('fruit', LSPH, Z.g, a + R(-0.14, 0.14), y + 0.15 + R(0, 0.04), d + R(-0.1, 0.1), 0.04, 0.04, 0.04, fr); };
    if (N === 'PADARIA' || N === 'LANCHONETE' || N === 'SORVETERIA') {
      menu(N, N === 'PADARIA' ? ['Pão francês 0,90  Pão de queijo 3,50', 'Cafezinho 4,00  Bolo 9,00'] : N === 'LANCHONETE' ? ['Coxinha 7  Pastel 9  Misto 12', 'Suco de laranja 8  Açaí 15'] : ['Chocolate  Morango  Coco', 'Casquinha 9  Taça 16'], N === 'SORVETERIA' ? '#e05090' : '#2a1a12', '#fff2d0');
      B('back', Z.w, XC, 0.45, zW + 0.3, XL, 0.9, 0.5, 0xd8d4cc); caseG(0.55, 0.45);
      const cx0 = XC - XL * 0.45, n = Math.floor(XL * 0.6 / 0.15);
      for (const ty of [0.7, 0.86]) for (let k = 0; k < n; k++) { const a = cx0 + k * 0.15, d = zm + (k % 2 ? -0.1 : 0.08);
        if (N === 'PADARIA') { if (ty < 0.8) A('pao', LSPH, Z.w, a, ty + 0.03, d, 0.06, 0.035, 0.045, 0xd8984a); else A('pqueijo', LSPH, Z.w, a, ty + 0.025, d, 0.03, 0.025, 0.03, 0xf2d080); }
        else if (N === 'LANCHONETE') { if (k % 2) { A('coxinha', CG.cone, Z.w, a, ty + 0.05, d, 0.035, 0.07, 0.035, 0xd88a3a); A('coxB', LSPH, Z.w, a, ty + 0.025, d, 0.04, 0.03, 0.04, 0xd88a3a); } else B('pastel', Z.w, a, ty + 0.012, d, 0.13, 0.02, 0.08, 0xf2c870); }
        else { A('tub', CG.cyl, Z.g, a, ty + 0.03, d, 0.065, 0.06, 0.065, P([0x6a3a20, 0xf4a0b0, 0xf8f4e8, 0x8ad07a, 0xf2d040, 0xb050a0])); } }
      if (N === 'PADARIA') { for (let k = 0; k < 6; k++) A('bag', cylX(), Z.w, XC - XL * 0.4 + k * 0.12, 1.05, zW + 0.25, 0.03, 0.5, 0.03, 0xd8984a); box(XC + XL * 0.35, 0.9, zW + 0.3, 0.45, 0.4, 0.4, 0xc9ccd0); A('cake', CG.cyl, Z.w, XC, 0.94 + 0.06, zW + 0.3, 0.13, 0.12, 0.13, 0xf4f0e6); }
      if (N === 'LANCHONETE') { box(XC + XL * 0.3, 0.9, zW + 0.3, 0.3, 0.42, 0.3, 0xc9ccd0); for (let k = 0; k < 6; k++) A('orange', LSPH, Z.g, XC + XL * 0.3 + R(-0.1, 0.1), 1.34 + R(0, 0.06), zW + 0.3 + R(-0.08, 0.08), 0.045, 0.045, 0.045, 0xf28a1a); for (let k = 0; k < 3; k++) { A('stool', CG.cyl, Z.steel, XC - XL * 0.3 + k * 0.5, 0.35, zm + 0.42, 0.03, 0.7, 0.03); A('stoolS', CG.cyl, Z.g, XC - XL * 0.3 + k * 0.5, 0.72, zm + 0.42, 0.16, 0.07, 0.16, 0xc8201c); } }
      if (N === 'SORVETERIA') for (let k = 0; k < 8; k++) A('cone', CG.cone, Z.w, XC + XL * 0.25 + (k % 4) * 0.08, 1.0 + (k < 4 ? 0 : 0.03), zW + 0.3, 0.025, 0.12, 0.025, 0xd8a050);
      riser(N === 'SORVETERIA' ? 0xf4c0d8 : 0x6a4a32); for (let k = 0; k < 4; k++) { const a = X0 + 0.4 + k * (XL - 0.8) / 3;
        if (N === 'PADARIA') { A('basket', CG.cyl, Z.w, a, yw + 0.05, zw, 0.16, 0.1, 0.12, 0xa8804a); for (let j = 0; j < 3; j++) A('pao', LSPH, Z.w, a + (j - 1) * 0.07, yw + 0.12, zw, 0.06, 0.035, 0.045, 0xd8984a); }
        else if (N === 'LANCHONETE') { A('juice', CG.cyl, Z.glass, a, yw + 0.09, zw, 0.04, 0.18, 0.04, undefined, RF); A('juiceF', CG.cyl, Z.g, a, yw + 0.07, zw, 0.036, 0.13, 0.036, P([0xf28a1a, 0x7a2a6a, 0x4aa83a])); }
        else { A('coneW', CG.cone, Z.w, a, yw + 0.1, zw, 0.04, 0.2, 0.04, 0xd8a050); A('scoop', LSPH, Z.g, a, yw + 0.25, zw, 0.055, 0.05, 0.055, P([0x6a3a20, 0xf4a0b0, 0x8ad07a])); A('scoop', LSPH, Z.g, a, yw + 0.33, zw, 0.05, 0.045, 0.05, P([0xf8f4e8, 0xf2d040, 0xb050a0])); } } }
    else if (N === 'BAR DO ZÉ') {
      for (const y of [1.2, 1.55, 1.9]) { B('barShelf', Z.g, XC, y, zW + 0.1, XL, 0.03, 0.18, 0x6a4a32); for (let a = X0 + 0.08; a < X1 - 0.06; a += 0.11) bottle(a, y + 0.015, zW + 0.1, 0.03, R(0.2, 0.26), P([0x5a3a10, 0x2a5a2a, 0xe8e0c8, 0x7a1a10, 0xc8a050])); }
      B('back', Z.w, XC, 0.47, zW + 0.3, XL, 0.94, 0.5, 0x5a3a24); B('tv', Z.dark, XC, 2.6, zW + 0.05, 0.9, 0.52, 0.05);
      const tv = rPlane('tv', () => new THREE.MeshBasicMaterial({map:canvasTex(96, 54, (g, w, h) => { g.fillStyle = '#2a8a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(4, 4, w - 8, h - 8); g.beginPath(); g.moveTo(w / 2, 4); g.lineTo(w / 2, h - 4); g.stroke(); g.beginPath(); g.arc(w / 2, h / 2, 8, 0, 7); g.stroke(); g.fillStyle = '#111'; g.fillRect(4, 4, 30, 8); g.fillStyle = '#fff'; g.font = '7px Arial'; g.fillText('FLA 1x0 FLU', 5, 10); })}), 0.85, 0.47, F.w(XC, 2.6, zW + 0.08), F.ry);
      for (let k = 0; k < 3; k++) B('crate', Z.w, X1 - 0.3, 0.13 + k * 0.26, zm, 0.4, 0.25, 0.3, 0xe8b800);
      for (let k = 0; k < 2; k++) { const a = X0 + 0.5 + k * 1.1; A('table', CG.cyl, Z.g, a, 0.72, zm, 0.32, 0.03, 0.32, 0xd8201c); A('tableL', CG.cyl, Z.g, a, 0.36, zm, 0.03, 0.72, 0.03, 0xd8201c);
        for (const sd of [-1, 1]) { B('chair', Z.g, a + sd * 0.42, 0.44, zm, 0.36, 0.04, 0.36, 0xd8201c); B('chair', Z.g, a + sd * 0.58, 0.68, zm, 0.04, 0.46, 0.36, 0xd8201c); }
        bottle(a, 0.735, zm, 0.035, 0.26, 0x5a3a10, 0xc8a050); A('copo', CG.cyl, Z.glass, a + 0.1, 0.78, zm + 0.05, 0.03, 0.09, 0.03, undefined, RF); }
      riser(0x5a3a24); for (let k = 0; k < 5; k++) bottle(X0 + 0.3 + k * (XL - 0.6) / 4, yw, zw, 0.04, 0.3, P([0x5a3a10, 0x2a5a2a, 0xc8a050]), 0xc8a050); }
    else if (N === 'FARMÁCIA' || N === 'LIVRARIA' || N === 'PAPELARIA' || N === 'HORTIFRUTI') {
      const ys = [0.3, 0.75, 1.2, 1.65, 2.1]; shelves(ys, 0.38, N === 'LIVRARIA' ? 0x6a4a32 : 0xf2f2ee);
      for (const y of ys) for (let a = X0 + 0.06; a < X1 - 0.06;) {
        if (N === 'LIVRARIA') { const t = R(0.025, 0.05), h = R(0.2, 0.3); B('spine', Z.w, a + t / 2, y + 0.015 + h / 2, zW + 0.17, t, h, R(0.15, 0.2), P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060, 0xe8e0d0, 0x3a3a3a])); a += t + 0.003; }
        else if (N === 'FARMÁCIA') { if (Math.random() < 0.6) box(a, y + 0.015, zW + 0.2, 0.1, R(0.1, 0.18), 0.12, P([0xffffff, 0xffffff, 0x1d6fb0, 0x2aa87a, 0xe8604a])); else bottle(a, y + 0.015, zW + 0.2, 0.03, R(0.1, 0.16), P([0xffffff, 0xd88a2a, 0x2a6ab0]), 0xf4f4f0); a += R(0.11, 0.15); }
        else if (N === 'PAPELARIA') { if (y < 1.0) { box(a, y + 0.015, zW + 0.2, 0.22, R(0.08, 0.2), 0.28, P([0xd8201c, 0x1d4fb0, 0xf2c400, 0x2a8a3a, 0xe05090])); a += 0.24; } else { box(a, y + 0.015, zW + 0.18, 0.03, 0.28, 0.21, P([0xd8201c, 0x1d4fb0, 0xf2c400, 0x2a8a3a, 0xf4f4f0, 0x8a2aa8])); a += 0.035; } }
        else { if (y < 1.3) { crate(a + 0.18, y + 0.015, zW + 0.2, P([0xd8201c, 0xf28a1a, 0xf2d020, 0x6aa82a, 0x8a2a6a, 0x3a8a2a]), 6); a += 0.4; } else { bottle(a, y + 0.015, zW + 0.2, 0.04, 0.2, P([0xf2c400, 0x2a8a3a, 0xc8281c]), 0xf4f4f0); a += 0.12; } } }
      if (N === 'FARMÁCIA') { counter(0xf2f2ee); rPlane('cross', () => stdMat({map:textTex('+', {w:64, h:64, bg:'#1d9a4a', color:'#fff'}), emissive:0x1d9a4a, emissiveIntensity:0.6}), 0.5, 0.5, F.w(X1 - 0.4, 2.35, -0.36), F.ry); }
      riser(N === 'HORTIFRUTI' ? 0x6a4a2a : 0xf4f4f0); const n = Math.floor((XL - 0.3) / 0.5);
      for (let k = 0; k < n; k++) { const a = X0 + 0.35 + k * 0.5;
        if (N === 'HORTIFRUTI') crate(a, yw, zw, [0xd8201c, 0xf28a1a, 0xf2d020, 0x6aa82a, 0x8a2a6a, 0x3a8a2a][k % 6], 12);
        else if (N === 'LIVRARIA') B('bookS', Z.w, a, yw + 0.13, zw, 0.18, 0.26, 0.04, P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060]));
        else if (N === 'PAPELARIA') { box(a, yw, zw, 0.3, 0.3, 0.12, P([0xd8201c, 0x1d4fb0, 0x8a2aa8])); A('globe', LSPH, Z.g, a, yw + 0.45, zw, 0.12, 0.12, 0.12, k % 2 ? 0x2a6ac8 : 0x3a9a4a); }
        else for (let j = 0; j < 3; j++) box(a + (j - 1) * 0.13, yw, zw, 0.11, 0.14, 0.09, P([0xffffff, 0x1d6fb0, 0x2aa87a])); } }
    else if (N === 'SALÃO' || N === 'ÓTICA') {
      if (N === 'SALÃO') { for (let k = 0; k < 2; k++) { const a = X0 + 0.6 + k * 1.3; B('mirror', Z.steel, a, 1.6, zW + 0.02, 0.8, 1.0, 0.02); A('chairB', CG.cyl, Z.steel, a, 0.25, zm, 0.2, 0.5, 0.2); B('chairS', Z.g, a, 0.55, zm, 0.55, 0.12, 0.5, 0x1a1a1a); B('chairS', Z.g, a, 0.95, zm - 0.2, 0.55, 0.7, 0.1, 0x1a1a1a);
          A('dryer', CG.hem, Z.g, a, 1.25, zm - 0.12, 0.25, 0.22, 0.25, 0xe8e8e8); for (let j = 0; j < 4; j++) bottle(a - 0.3 + j * 0.2, 1.0, zW + 0.12, 0.03, 0.14, P([0xe05090, 0x8a2aa8, 0xf4f4f0, 0x2aa8a8]), 0x1a1a1a); }
          B('ledge', Z.g, XC, 0.98, zW + 0.12, XL, 0.03, 0.22, 0xf4f4f0); riser(0xe8c8d8); for (let k = 0; k < 6; k++) bottle(X0 + 0.3 + k * (XL - 0.6) / 5, yw, zw, 0.04, 0.2, P([0xe05090, 0x8a2aa8, 0xf4f4f0, 0x2aa8a8]), 0x1a1a1a); }
      else { const glasses = (a, y, d, c) => { for (const sd of [-1, 1]) A('lens', RZ.ringG || (RZ.ringG = new THREE.TorusGeometry(1, 0.18, 4, 10)), Z.g, a + sd * 0.035, y, d, 0.03, 0.025, 0.03, c); B('bridge', Z.g, a, y + 0.01, d, 0.025, 0.006, 0.006, c); };
        for (let r = 0; r < 6; r++) { B('ledge', Z.g, XC, 0.9 + r * 0.25, zW + 0.06, XL, 0.015, 0.1, 0xf4f4f0); for (let a = X0 + 0.15; a < X1 - 0.1; a += 0.17) glasses(a, 0.95 + r * 0.25, zW + 0.08, P([0x1a1a1a, 0x6a3a1a, 0xc8a050, 0x1d3f7a, 0xd8201c])); }
        counter(0xf4f4f0); B('mirrorS', Z.steel, XC + XL * 0.15, 1.15, zm, 0.3, 0.35, 0.02);
        riser(0xf4f4f0); for (let k = 0; k < 5; k++) { const a = X0 + 0.35 + k * (XL - 0.7) / 4; A('stand', CG.cyl, Z.steel, a, yw + 0.08, zw, 0.01, 0.16, 0.01); glasses(a, yw + 0.17, zw, P([0x1a1a1a, 0x6a3a1a, 0xc8a050])); } } }
    else { shelves([0.3, 0.8, 1.3, 1.8]); riser(); }
  }
  function rLobby(F, a0, a1, name, num) {   // marble surround, brass name, glass double doors set back, a lit lobby with a mirror and mailboxes, the intercom
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, dg = -0.6, db = -1.98, put = (k, mat, a, y, d, sa, sy, sd, I = RI, c) => { const p = F.w(a, y, d); I.add('l' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry, c); };
    put('floor', Z.marble, ac, 0.012, db / 2, W, 0.02, -db); put('back', toon(0xf2ece0, {emissive:0xffe8c0, emissiveIntensity:0.12}), ac, 1.6, db + 0.02, W, 3.2, 0.04); put('mirror', Z.steel, ac, 1.5, db + 0.05, W * 0.5, 1.6, 0.02);
    for (const a of [a0 - 0.02, a1 + 0.02]) put('part', Z.marble, a, 2.3, (db - 0.25) / 2, 0.04, 4.6, -db - 0.25);
    put('mail', Z.bronze, a0 + 0.35, 1.3, -1.2, 0.04, 0.7, 0.5); put('step', Z.marble, ac, 0.06, 0.3, W + 0.4, 0.12, 0.6); put('light', Z.lampOn, ac, 3.18, -1.1, 0.5, 0.02, 0.5, RF);
    for (const sd of [-1, 1]) { const a = ac + sd * 0.45; put('door', Z.glass, a, 1.25, dg, 0.86, 2.4, 0.012, RF); for (const [da, y, w, h] of [[-0.42, 1.25, 0.06, 2.5], [0.42, 1.25, 0.06, 2.5], [0, 0.06, 0.9, 0.12], [0, 2.47, 0.9, 0.06]]) put('frame', Z.bronze, a + da, y, dg, w, h, 0.06); put('handle', Z.bronze, ac + sd * 0.1, 1.15, dg + 0.06, 0.03, 0.5, 0.03); }
    put('transom', Z.glass, ac, 2.85, dg, 1.8, 0.7, 0.012, RF); put('frame', Z.bronze, ac, 3.2, dg, 1.9, 0.05, 0.06);
    for (const sd of [-1, 1]) put('clad', Z.marble, ac + sd * (W / 2 + 0.3), 1.7, 0.03, 0.6, 3.4, 0.06); put('clad', Z.marble, ac, 3.55, 0.03, W + 1.2, 0.3, 0.06);
    rPlane('lname' + name, () => stdMat({map:textTex(name, {w:308, h:36, bg:'#e8e2d6', color:'#8a6a28'}), roughness:0.4, metalness:0.3}), W + 0.8, 0.26, F.w(ac, 3.55, 0.065), F.ry);
    put('intercom', Z.dark, a1 + 0.35, 1.35, 0.05, 0.22, 0.34, 0.04); for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) put('btn', Z.steel, a1 + 0.3 + c * 0.09, 1.25 + r * 0.06, 0.075, 0.05, 0.03, 0.01);
    rPlane('num' + num, () => stdMat({map:textTex('Nº ' + num, {w:100, h:40, bg:'#1d2a3a', color:'#f4efe4'})}), 0.5, 0.2, F.w(a0 - 0.35, 2.4, 0.07), F.ry);
  }
  function rGarage(F, a0, a1) {
    const Z = rzM(), ac = (a0 + a1) / 2, W = a1 - a0, put = (k, mat, a, y, d, sa, sy, sd) => { const p = F.w(a, y, d); RI.add('g' + k, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, F.ry); };
    const roll = RZ.roll || (RZ.roll = stdMat({map:canvasTex(64, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = '#9aa0a6'; g.fillRect(0, y, w, 3); g.fillStyle = '#6a6e74'; g.fillRect(0, y + 3, w, 1); } }), roughness:0.45, metalness:0.5}));
    const t = roll.map.clone(); t.needsUpdate = true; t.repeat.set(1, 4); const rm = RZ['roll' + W.toFixed(1)] || (RZ['roll' + W.toFixed(1)] = stdMat({map:t, roughness:0.45, metalness:0.5}));
    const p = F.w(ac, 1.5, -0.3); RI.add('groll' + W.toFixed(1), CG.box, rm, p[0], p[1], p[2], W, 3.0, 0.04, F.ry);
    put('guide', Z.dark, a0 + 0.04, 1.5, -0.27, 0.08, 3.0, 0.1); put('guide', Z.dark, a1 - 0.04, 1.5, -0.27, 0.08, 3.0, 0.1); put('box', Z.dark, ac, 3.1, -0.22, W, 0.22, 0.25);
    rPlane('stripe', () => stdMat({map:canvasTex(128, 16, (g, w, h) => { for (let x = -16; x < w; x += 16) { g.fillStyle = '#f2c400'; g.fillRect(x, 0, 8, h); g.fillStyle = '#111'; g.fillRect(x + 8, 0, 8, h); } })}), W, 0.16, F.w(ac, 3.32, 0.02), F.ry);
    rPlane('garage', () => stdMat({map:textTex('GARAGEM', {w:140, h:32, bg:'#1d3f7a', color:'#fff'})}), 1.4, 0.32, F.w(ac, 3.7, 0.03), F.ry);
  }
  // a building on the course with a façade in depth (the Rio map's look): s along the course, sd the side, e its distance behind the kerb, w its frontage
  const GFI = {i:0, j:0};
  const DSHOPS = [['PADARIA', '#7a3b1a', '#f2c46a'], ['FARMÁCIA', '#1d6f4a', '#ffffff'], ['BAR DO ZÉ', '#8a1c1c', '#ffe08a'], ['LANCHONETE', '#c84a10', '#ffffff'], ['HORTIFRUTI', '#2f7a2a', '#fff4c8'], ['SALÃO', '#6a2a6a', '#ffffff'], ['ÓTICA', '#1d3f7a', '#ffffff'], ['SORVETERIA', '#e05090', '#ffffff'], ['LIVRARIA', '#2a2a2a', '#f2c400'], ['PAPELARIA', '#1d5fa8', '#ffffff']];
  const DNAMES = ['EDIFÍCIO PASTEUR', 'EDIFÍCIO BOTAFOGO', 'EDIFÍCIO URCA', 'EDIFÍCIO PRAIA VERMELHA', 'EDIFÍCIO LEME', 'EDIFÍCIO PRINCESA', 'EDIFÍCIO MAR AZUL', 'EDIFÍCIO SOLAR', 'EDIFÍCIO GUANABARA', 'EDIFÍCIO ATLÂNTICO'];
  const DFace = (ox, oy, oz, ry) => { const c = Math.cos(ry), s = Math.sin(ry); return {ox, oz, ry, c, s, w:(a, y, d) => [ox + a * c + d * s, oy + y, oz - a * s + d * c], n:[s, 0, c], t:[c, 0, -s]}; };
  const uvBoxD = (sx, sy, sz, k = 3) => { const g = new THREE.BoxGeometry(sx, sy, sz), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >> 2; uv.setXY(i, uv.getX(i) * (f < 2 ? sz : sx) / k, uv.getY(i) * (f === 2 || f === 3 ? sz : sy) / k); } return g; };
  function fBuilding(s, sd, e, w, h, d, colHex, o = {}) {
    const hd = headAt(s), ry = Math.atan2(sd * Math.cos(hd), -sd * Math.sin(hd)), b0 = P(s, sd * (widthAt(s) / 2 + e), 0.17), F = DFace(b0.x, b0.y, b0.z, ry), house = !!o.house;
    const T = 0.25, GF = house ? 3.1 : 4.6, fh = 2.9, nf = Math.max(1, Math.floor((h - GF - (house ? 0.2 : 0.6)) / fh)), A0 = -w / 2, A1 = w / 2, ops = [], pm = plasterMat(colHex), Z = rzM();
    const box = (geo, mat, a, y, dd, cast = true) => { const m = new THREE.Mesh(geo, mat), p = F.w(a, y, dd); m.position.set(p[0], p[1], p[2]); m.rotation.y = ry; m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
    box(uvBoxD(w, h - GF, d - T - 0.03), pm, 0, GF + (h - GF) / 2, -(d + T + 0.03) / 2);
    box(uvBoxD(w, GF, d - 2.0), pm, 0, GF / 2, -(2.0 + (d - 2.0) / 2), false);
    { const p = F.w(0, GF + (h - GF) / 2, -T + 0.002); RF.add('rcoreF', CG.box, Z.core, p[0], p[1], p[2], w, h - GF, 0.002, ry); }
    for (const a of [A0 + 0.02, A1 - 0.02]) { const p = F.w(a, GF / 2, -1.0); RI.add('dgEnd' + colHex, CG.box, pm, p[0], p[1], p[2], 0.04, GF, 2.0, ry); }
    if (house) {   // a Urca house: a panelled front door with a fanlight, windows with shutters on every floor, a tiled hip roof
      const dc = A0 + w * 0.32; ops.push({a0:dc - 0.6, a1:dc + 0.6, y0:0, y1:2.5}); { const p = F.w(dc, 1.2, -0.18); RI.add('door', CG.box, toon(0xffffff, {roughness:0.7}), p[0], p[1], p[2], 1.16, 2.4, 0.06, ry, pick([0x6a3a1c, 0x1d4f3a, 0x1d3f6a, 0x8a2a1c])); const q = F.w(dc + 0.38, 1.15, -0.14); RI.add('knob', LSPH, Z.bronze, q[0], q[1], q[2], 0.05, 0.05, 0.05, ry); }
      for (const a of [A0 + w * 0.68]) { const oo = {k:'W', a0:a - 0.6, a1:a + 0.6, y0:0.95, y1:2.3}; ops.push(oo); rOpening(F, oo, T, lookOf(s + a), 'bars', false); }
      const nb = Math.max(2, Math.round(w / 3.2)), bw = (w - 0.4) / nb;
      for (let f = 0; f < nf; f++) { const fy = GF + f * fh; for (let i = 0; i < nb; i++) { const ac = A0 + 0.2 + (i + 0.5) * bw, bal = (i + f) % 3 === 1, ow = Math.min(1.3, bw - 0.8);
          const oo = {k:bal ? 'B' : 'W', a0:ac - ow / 2, a1:ac + ow / 2, y0:fy + (bal ? 0.05 : 0.9), y1:fy + 2.25}; ops.push(oo); rOpening(F, oo, T, {t:'shut', k:[0.15, 0.4, 0.7][(i + f) % 3]}, 'bars', false); }
        const p = F.w(0, fy - 0.07, 0.02); RI.add('rband', CG.box, Z.stone, p[0], p[1], p[2], w + 0.02, 0.12, 0.04, ry); }
      const rf = new THREE.Mesh(new THREE.ConeGeometry(0.7071, 1, 4, 1).rotateY(Math.PI / 4), toon(0xa8482a, {roughness:0.8})); const rp = F.w(0, h + 0.85, -d / 2); rf.position.set(rp[0], rp[1], rp[2]); rf.rotation.y = ry; rf.scale.set(w + 0.9, 1.9, d + 0.9); rf.castShadow = true; scene.add(rf);
      { const p = F.w(0, h + 0.06, -d / 2); RI.add('eave', CG.box, Z.white, p[0], p[1], p[2], w + 0.7, 0.14, d + 0.7, ry); } }
    else {
      const units = []; let rest = w - 0.6; units.push(['lobby', 3.6]); rest -= 3.6; if (rest > 6 && Math.random() < 0.4) { units.push(['garage', 3.4]); rest -= 3.4; } while (rest > 3.2) { const uw = Math.min(rest, rand(3.6, 5.2)); units.push(['shop', uw]); rest -= uw; } shuffle(units);
      let a = A0 + 0.3 + (w - 0.6 - units.reduce((q, u) => q + u[1], 0)) / 2;
      for (const [kind, uw] of units) { const a0 = a, a1 = a + uw; a = a1;
        if (kind === 'shop') { const [nm, bg, fg] = DSHOPS[GFI.i++ % DSHOPS.length]; ops.push({a0:a0 + 0.25, a1:a1 - 0.25, y0:0, y1:3.6}); rShop(F, a0 + 0.25, a1 - 0.25, nm, bg, fg, GFI.i); }
        else if (kind === 'lobby') { const c = (a0 + a1) / 2; ops.push({a0:c - 1.0, a1:c + 1.0, y0:0, y1:3.2}); rLobby(F, c - 1.0, c + 1.0, DNAMES[GFI.j++ % DNAMES.length], 100 + GFI.j * 38); }
        else { ops.push({a0:a0 + 0.2, a1:a1 - 0.2, y0:0, y1:3.0}); rGarage(F, a0 + 0.2, a1 - 0.2); } }
      const nb = Math.max(3, Math.round(w / 3.1)), bw = (w - 0.4) / nb, style = pick(['balc', 'mixed', 'mixed', 'win']), rail = pick(['bars', 'glass', 'parapet']), seed = s * 0.37 + sd;
      const bays = Array.from({length:nb}, (_, i) => style === 'balc' ? 'B' : style === 'win' ? 'W' : (i === 0 || i === nb - 1 ? 'W' : 'B'));
      for (let f = 0; f < nf; f++) { const fy = GF + f * fh;
        bays.forEach((t, i) => { const ac = A0 + 0.2 + (i + 0.5) * bw, ow = t === 'B' ? Math.min(1.9, bw - 0.7) : Math.min(1.6, bw - 0.8), y0 = fy + (t === 'B' ? 0.05 : 0.95), y1 = fy + (t === 'B' ? 2.25 : 2.3);
          const oo = {k:t, a0:ac - ow / 2, a1:ac + ow / 2, y0, y1}; ops.push(oo); rOpening(F, oo, T, lookOf(seed + i * 3.1 + f * 7.7), rail, false); });
        const p = F.w(0, fy - 0.07, 0.02); RI.add('rband', CG.box, Z.stone, p[0], p[1], p[2], w + 0.02, 0.12, 0.04, ry); }
      { const p = F.w(0, 4.47, 0.85); RI.add('marq', CG.box, toon(0xe6e2da, {roughness:0.8}), p[0], p[1], p[2], w - 0.2, 0.2, 1.7, ry); }
      { const p = F.w(0, h + 0.4, -d / 2); RI.add('parapet', CG.box, toon(0x8f857c), p[0], p[1], p[2], w + 0.3, 0.8, d + 0.3, ry); }
      if (Math.random() < 0.8) { const p = F.w(rand(-w / 4, w / 4), h + 2, -d / 2 + rand(-2, 2)); RI.add('tankH', CG.box, toon(0xd8d4cc, {roughness:0.9}), p[0], p[1], p[2], 3.2, 2.4, 3.2, ry); }
      if (Math.random() < 0.5) { const p = F.w(rand(-w / 3, w / 3), h + 1.3, -d / 2 + rand(-3, 3)); RI.add('tankB', CG.cyl, toon(0x2a6ac8, {roughness:0.6}), p[0], p[1], p[2], 1.0, 1.3, 1.0, ry); } }
    if (!house) {   // the gable the riders see where a block stands taller than its neighbour or closes the street: bathroom and bedroom windows with sills, a rain pipe, the marks of the floors
      const q0 = F.w(A0, 0, -d / 2), q1 = F.w(A1, 0, -d / 2), ux = Math.sin(hd), uz = Math.cos(hd), low = q0[0] * ux + q0[2] * uz < q1[0] * ux + q1[2] * uz ? A0 : A1, sg = low === A0 ? -1 : 1, gm = stdMat({color:0x33434e, roughness:0.16, metalness:0.35});
      for (let f = 0; f < nf; f++) { const fy = GF + f * fh; [[-3.2, 1.25, 1.3, 0.95], [-6.9, 0.62, 0.7, 1.45], [-9.1, 0.62, 0.7, 1.45], [-12.9, 1.25, 1.3, 0.95]].forEach(([dd, ww, hh, up], k) => { if (-dd > d - 1.4) return; const p = F.w(low + sg * 0.02, fy + up + hh / 2, dd); RI.add('gwF', CG.box, Z.white, p[0], p[1], p[2], 0.06, hh + 0.12, ww + 0.12, ry); const g = F.w(low + sg * 0.045, fy + up + hh / 2, dd); RI.add('gwG' + ((f * 3 + k) % 4 === 0 ? 'b' : ''), CG.box, (f * 3 + k) % 4 === 0 ? toon(0xcfcabf, {roughness:0.8}) : gm, g[0], g[1], g[2], 0.04, hh, ww, ry); const sl = F.w(low + sg * 0.09, fy + up - 0.05, dd); RI.add('gwS', CG.box, Z.stone, sl[0], sl[1], sl[2], 0.2, 0.06, ww + 0.24, ry); });
        const b = F.w(low + sg * 0.01, fy - 0.07, -d / 2); RI.add('rband', CG.box, Z.stone, b[0], b[1], b[2], 0.03, 0.08, d - 0.1, ry); }
      const pp = F.w(low + sg * 0.09, h / 2, -8.0); RI.add('gwP', CG.cyl, toon(0xc8c2b6, {roughness:0.7}), pp[0], pp[1], pp[2], 0.06, h - 0.6, 0.06, ry); }
    const SH = RShell(pm, 3); rSkin(SH, F, A0, A1, h, T, ops); SH.build();
    R.blds.push({s, side:sd, w, real:true});
  }
  // a row of buildings shoulder to shoulder along one side between s0 and s1
  function fRow(s0, s1, sd, e, o) { for (let s = s0; s < s1;) { let w = o.house ? rand(7, 9.5) : rand(11, 19), h = o.house ? (Math.random() < 0.55 ? 2 : 3) * 2.9 + 3.1 + 0.3 : rand(o.hMin || 16, o.hMax || 40), d = o.house ? rand(9, 11) : 16;
      if (s + w > s1 + 2) { const rest = s1 + 2 - s; if (rest < 6) break; w = rest; }   /* the last one fills the row to its end (no gap before a tunnel portal or a corner) */ fBuilding(s + w / 2, sd, e, w, h, d, o.house ? pick([0xf2c8a0, 0xa8d0c8, 0xf2e0a0, 0xe8b0b8, 0xc8d8f0, 0xf6f0e4, 0xd8e8b0, 0xf0b890]) : pick([0xefe8da, 0xecd5c3, 0xd9e2ea, 0xefe0b8, 0xe4dcea, 0xd5e8db, 0xf4f1ea]), o); s += w + (o.house ? rand(0.2, 1.2) : 0.15); } }
  // ---------------- the Atlantic forest: several species instanced in two levels of detail; ferns and grass tufts along the trail edges
  function crownGeo(detail, seed) {   // a lumpy crown, darker underneath and sunlit on top, in vertex colours
    const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, v = V(), col = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = 1 + (vn(v.x * 2.1 + seed, v.z * 2.1 + v.y * 1.7) - 0.5) * 0.5; v.multiplyScalar(n); if (v.y < 0) v.y *= 0.55; p.setXYZ(i, v.x, v.y, v.z);
      const t = cl((v.y + 0.6) / 1.6, 0, 1), k = 0.55 + t * 0.55 + (hsh(v.x * 9, v.z * 9) - 0.5) * 0.12; col.push(k, k * (1.02 + t * 0.05), k * (0.92 - t * 0.1)); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const nr = g.attributes.normal, acc = {}; for (let i = 0; i < p.count; i++) { const k = p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3), a = acc[k] || (acc[k] = [0, 0, 0]); a[0] += nr.getX(i); a[1] += nr.getY(i); a[2] += nr.getZ(i); }   // soft shading: average the faces' normals at shared corners
    for (let i = 0; i < p.count; i++) { const a = acc[p.getX(i).toFixed(3) + ',' + p.getY(i).toFixed(3) + ',' + p.getZ(i).toFixed(3)], l = Math.hypot(a[0], a[1], a[2]) || 1; nr.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } return g; }

  function tuftGeo() { const g = [], P2 = [], U = [], I = []; for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI, c = Math.cos(a) * 0.5, s = Math.sin(a) * 0.5, b = P2.length / 3; P2.push(-c, 0, -s, c, 0, s, c, 1, s, -c, 1, -s); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    const n = geo.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0); return geo; }
  const startLane = (x, z) => { const h0 = C.H[0], u = (x - C.X[0]) * Math.sin(h0) + (z - C.Z[0]) * Math.cos(h0), dd = -(x - C.X[0]) * Math.cos(h0) + (z - C.Z[0]) * Math.sin(h0); return u > -100 && u < 30 && Math.abs(dd) < 15; };   // the start grid and the plaza behind it: the riders' and the camera's sightline
  const nearPortal = (L) => { const [a, b] = C.zr[4]; return L.e < 30 && L.s > a - 14 && L.s < b + 14 && Math.min(L.s - a - 2, b - 2 - L.s) < 11; };   // nothing in front of the tunnel's faces, nor on the bare ground just behind their tops
  function domeWood() {   // the summit dome's wooded cap: Atlantic-forest crowns and a few flowering trees on its gentle upper slopes, clearings left bare, nothing on the summit itself, the trail or the cable car's way
    const D = R.dome; if (!D || typeof VM === 'undefined' || !VM.hasImp('M1')) return; const {g, x, z, h, seed} = D, p = g.attributes.position, nr = g.attributes.normal; let k = 0;
    for (let j = 0; j < p.count && k < 3200; j++) { const Y = p.getY(j); if (Y < h * 0.36 || nr.getY(j) < 0.38) continue; if (fbm(p.getX(j) * 0.03 + seed, p.getZ(j) * 0.03, 3) < 0.3) continue;
      for (let t = 0; t < 3; t++) { const wx = x + p.getX(j) + rand(-3, 3), wz = z + p.getZ(j) + rand(-3, 3), wy = -4 + Y; if (R.gy(wx, wz) > wy - 1.0) continue;   // under the summit's own ground there: nothing to see
        const L = landAt(wx, wz); if (L.plaza !== undefined || L.road || L.rim || L.e < 12 || (startLane(wx, wz) && wy + 16 > C.Y[0])) continue; if (R.noTree && R.noTree(wx, wz, 15)) continue;
        const r = Math.random(); if (r < 0.72) VM.place('M1', wx, wy - 0.7, wz, rand(9, 14), Math.random() * 6.283, rand(0.9, 1.15)); else VM.place(r < 0.88 ? 'A20' : r < 0.95 ? 'A18' : 'A19', wx, wy - 0.35, wz, rand(8, 13), Math.random() * 6.283, rand(0.9, 1.1)); k++; } } }
  function forest(T) {
    domeWood(); const pts = []; const { g, info } = T, p = g.attributes.position, col = g.attributes.color;
    for (let i = 0; i < p.count; i++) { const L = info[i], y = p.getY(i); if (L.road || y < 0.8 || L.e < 1.6 || L.e > 300 || (L.plaza !== undefined && L.plaza < 0.72)) continue; if (g.attributes.normal.getY(i) < 0.7) continue; if (!(L.z <= 1 || L.z === 4) && col.getY(i) < col.getX(i) * 1.05) continue; if (L.z === 0 && (L.plaza !== undefined || (L.s < 70 && L.e < 14) || startLane(p.getX(i), p.getZ(i)))) continue; if (nearPortal(L)) continue;   // on the forest hills everywhere but sheer rock (the leaf-litter floor is brownish); elsewhere only where it is green
      const dense = L.z === 1 || L.z === 4 ? 1 : L.z === 0 ? 0.85 : 0.6; if (Math.random() > dense) continue;
      for (let k = 0; k < (L.e < 25 && L.z === 1 ? 4 : L.e < 60 ? 2 : 1); k++) pts.push([p.getX(i) + rand(-2.8, 2.8), y, p.getZ(i) + rand(-2.8, 2.8), L]); }
    const n = Math.min(pts.length, 9500), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), eY = new THREE.Euler(0, 0, 0, 'YXZ'), sc = V(), ps = V(), cc = new THREE.Color(), dir = V(), UP = V(0, 1, 0);
    const IMPF = typeof VM !== 'undefined' && VM.hasImp('A20');   // the Tripo trees: detailed near the camera, light a little farther, impostors beyond
    if (IMPF) { shuffle(pts);
      for (let i = 0; i < n; i++) { const [x, y, z, L] = pts[i], r = Math.random(), forestZ = L.z === 1 || L.z === 4;
        let sp = !forestZ ? (r < 0.03 ? 'ipe' : 'broad') : r < 0.08 ? 'emb' : r < 0.2 ? 'palm' : r < 0.225 ? 'ipe' : r < 0.25 ? 'quar' : 'broad'; if ((sp === 'ipe' || sp === 'quar') && L.e < 14) sp = 'broad';
        const h = (forestZ ? rand(9, 17) : rand(6, 11)) * (sp === 'palm' ? 1.05 : sp === 'emb' ? 1.15 : 1), code = {palm:'P2', emb:'A17', ipe:'A18', quar:'A19'}[sp] || (Math.random() < 0.3 ? 'A21' : 'A20');
        if (R.noTree && R.noTree(x, z, h)) continue; VM.place(code, x, R.foot(x, z, h * 0.06) - 0.25, z, h, Math.random() * 6.283, rand(0.9, 1.1)); }
      // the canopy of the hillsides away from the trail: groups of Atlantic-forest crowns on every forest vertex, a few flowering ipês and quaresmeiras among them
      for (let i = 0; i < p.count; i++) { const L = info[i], y = p.getY(i); if (L.road || y < 0.8 || L.e < 34 || L.e > 320 || g.attributes.normal.getY(i) < (L.z === 0 ? 0.42 : 0.6)) continue; if (!(L.z <= 1 || L.z === 4)) continue;
        const r = Math.random(), x = p.getX(i) + rand(-3, 3), z = p.getZ(i) + rand(-3, 3); if ((R.noTree && R.noTree(x, z, 15)) || (L.z === 0 && (L.plaza !== undefined || startLane(x, z))) || nearPortal(L)) continue;
        if (r < 0.86) VM.place('M1', x, R.foot(x, z, 1.5) - 0.5, z, rand(10, 15), Math.random() * 6.283, rand(0.9, 1.15)); else VM.place(r < 0.93 ? 'A20' : r < 0.97 ? 'A18' : 'A19', x, R.foot(x, z, 0.7) - 0.25, z, rand(9, 14)); } }
    if (!IMPF) {
    // materials: dense leaf texture shaded darker underneath, a neutral blossom texture for the flowering trees, bark, leafy sprig cards, palm fronds
    const leafT = getTex('leaves').clone(); leafT.needsUpdate = true; leafT.repeat.set(1.6, 1.6);
    const leafM = new THREE.MeshStandardMaterial({map:leafT, vertexColors:true, roughness:0.86}); leafM.onBeforeCompile = leafShade;
    const bloomM = new THREE.MeshStandardMaterial({map:VEG.bloom(0xffffff).map, vertexColors:true, roughness:0.85}); bloomM.onBeforeCompile = leafShade;
    const barkM = new THREE.MeshStandardMaterial({map:VEG.bark(0xffffff).map, roughness:0.95}), sprigM = VEG.cut('sprigF', VEG.tex('sprig'), 0xffffff), palmBarkM = VEG.bark(0xffffff, 'palmbark'), frondM = VEG.cut('frond', VEG.tex('frond'), 0xffffff);
    const gN = crownGeo(2, 3.1), gF = crownGeo(1, 7.7);
    const crownN = new THREE.InstancedMesh(gN, leafM, n * 4), crownF = new THREE.InstancedMesh(gF, leafM, n * 3), bloomN = new THREE.InstancedMesh(gN, bloomM, n), tm = new THREE.InstancedMesh(CG.trunk, barkM, n), limbs = new THREE.InstancedMesh(CG.limb, barkM, n * 3);
    const sprigs = new THREE.InstancedMesh(CG.sprig, sprigM, n * 12), pt = new THREE.InstancedMesh(CG.palmTrunk, palmBarkM, n), fr = new THREE.InstancedMesh(CG.frond, frondM, n * 12);
    const greens = [0xb8d0a0, 0xa8c890, 0xc8dca8, 0x98b880, 0xb0c890, 0xc0d498, 0x9cc088, 0xd0e0a8].map(lc), bark = [0x8a7a68, 0x9a8a76, 0x7a6a5a, 0xa89880, 0x6a5e50].map(lc), emb = lc(0xd8d4c8), embLeaf = lc(0xd8e8dc), ipe = lc(0xf2c820), quar = lc(0x9a6ac8);
    let jn = 0, jf = 0, jb = 0, js = 0, jl = 0, jp = 0, jr = 0;
    const lobe = (im, x, y, z, rx, ry, rz, c, rot) => { const j = im === crownN ? jn++ : im === crownF ? jf++ : jb++; e.set(0, rot, 0); q.setFromEuler(e); M4.compose(ps.set(x, y, z), q, sc.set(rx, ry, rz)); im.setMatrixAt(j, M4); im.setColorAt(j, c); };
    const sprigAt = (cx, cy, cz, rx, ry, size, c, k) => { for (let i = 0; i < k; i++) { const a = Math.random() * Math.PI * 2, el = rand(-0.25, 1.3); dir.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el));
        q.setFromUnitVectors(UP, dir); q.multiply(new THREE.Quaternion().setFromAxisAngle(UP, Math.random() * 6)); const s = size * rand(0.8, 1.25); M4.compose(ps.set(cx + dir.x * rx * 0.8, cy + dir.y * ry * 0.8, cz + dir.z * rx * 0.8), q, sc.set(s, s, s)); sprigs.setMatrixAt(js, M4); sprigs.setColorAt(js, cc.copy(c).multiplyScalar(rand(1.0, 1.3))); js++; } };
    shuffle(pts);
    for (let i = 0; i < n; i++) { const [x, y, z, L] = pts[i], near = L.e < 38, r = Math.random(), forestZ = L.z === 1 || L.z === 4;
      let sp = !forestZ ? (r < 0.03 ? 'ipe' : 'broad') : r < 0.08 ? 'emb' : r < 0.2 ? 'palm' : r < 0.225 ? 'ipe' : r < 0.25 ? 'quar' : 'broad'; if ((sp === 'ipe' || sp === 'quar') && L.e < 14) sp = 'broad';
      const h = (forestZ ? rand(9, 17) : rand(6, 11)) * (sp === 'palm' ? 1.05 : sp === 'emb' ? 1.15 : 1), lean = (hsh(x, z) - 0.5) * 0.12, yaw = Math.random() * 6;
      if (sp === 'palm') {   // a juçara: slender ringed trunk, a crown of arching pinnate fronds
        tm.setMatrixAt(i, M4.makeScale(0, 0, 0)); tm.setColorAt(i, cc.setRGB(1, 1, 1));
        const th = 0.5; eY.set(0, yaw, 0); q.setFromEuler(eY); M4.compose(ps.set(x, y - 0.3, z), q, sc.set(h * th, h, h * th)); pt.setMatrixAt(jp++, M4);
        const off = VEG.palmCurve(1) * h * th, tx = x + Math.cos(yaw) * off, tz = z - Math.sin(yaw) * off, ty = y - 0.35 + h;
        for (let k = 0; k < 11; k++) { const tier = k % 3, a = k / 11 * Math.PI * 2 + rand(-0.15, 0.15), pitch = tier === 0 ? rand(-0.95, -0.55) : tier === 1 ? rand(-0.35, -0.05) : rand(0.15, 0.5), s = 2.5 * rand(0.85, 1.1); eY.set(pitch, a, rand(-0.12, 0.12)); q.setFromEuler(eY); M4.compose(ps.set(tx, ty, tz), q, sc.set(s * 1.15, s, s)); fr.setMatrixAt(jr++, M4); }
        continue; }
      const th = h * (sp === 'emb' ? 0.8 : 0.6), tr = cl(h * (sp === 'emb' ? 0.014 : 0.022), 0.13, 0.36);
      e.set(lean, yaw, (hsh(z, x) - 0.5) * 0.12); q.setFromEuler(e); M4.compose(ps.set(x, y - 0.25 + th / 2, z), q, sc.set(tr, th, tr)); tm.setMatrixAt(i - 0, M4); tm.setColorAt(i, sp === 'emb' ? emb : cc.copy(pick(bark)).multiplyScalar(rand(0.85, 1.1)));
      const top = y - 0.25 + th, tx = x + Math.sin(lean) * th * 0.6, tz = z;
      const nl = near ? (sp === 'emb' ? 4 : 3) : 0; for (let k = 0; k < nl; k++) { const a = k / nl * Math.PI * 2 + rand(-0.4, 0.4), t = sp === 'emb' ? rand(0.9, 1.15) : rand(0.55, 0.9); dir.set(Math.cos(a) * Math.sin(t), Math.cos(t), Math.sin(a) * Math.sin(t)); q.setFromUnitVectors(UP, dir); M4.compose(ps.set(tx, top - th * 0.12, tz), q, sc.set(tr * 0.55, h * (sp === 'emb' ? 0.2 : 0.24), tr * 0.55)); limbs.setMatrixAt(jl++, M4); limbs.setColorAt(jl - 1, sp === 'emb' ? emb : pick(bark)); }
      if (sp === 'emb') {   // embaúba: pale trunk, candelabra branches, flat silvery leaf clusters at their tips
        for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.random(), rr = h * 0.17, c = cc.copy(embLeaf).multiplyScalar(rand(0.9, 1.1)).clone(); lobe(near ? crownN : crownF, tx + Math.cos(a) * rr, top + h * 0.12 + rand(0, 0.6), tz + Math.sin(a) * rr, h * 0.12, h * 0.045, h * 0.12, c, Math.random() * 6); if (near) sprigAt(tx + Math.cos(a) * rr, top + h * 0.12, tz + Math.sin(a) * rr, h * 0.12, h * 0.05, h * 0.07, c, 2); }
        continue; }
      const flower = sp === 'ipe' || sp === 'quar', base = flower ? (sp === 'ipe' ? ipe : quar) : pick(greens), R0 = h * rand(0.24, 0.31), im = flower ? bloomN : near ? crownN : crownF, lobes = near ? 4 : 2;
      for (let k = 0; k < lobes; k++) { const a = k * 2.1 + Math.random() * 1.2, off = k ? R0 * rand(0.45, 0.62) : 0, r2 = R0 * (k ? rand(0.6, 0.78) : 1), yy = top + (k === 3 ? R0 * 0.75 : k ? rand(-0.15, 0.3) * R0 : R0 * 0.25);
        lobe(im, tx + Math.cos(a) * off, yy, tz + Math.sin(a) * off, r2, r2 * rand(0.66, 0.82), r2, cc.copy(base).multiplyScalar(rand(0.85, 1.15)).clone(), Math.random() * 6); }
      if (near) sprigAt(tx, top + R0 * 0.3, tz, R0 * 1.12, R0 * 0.86, Math.min(1.5, R0 * 0.42), base, 10); }
    tm.count = n; crownN.count = jn; crownF.count = jf; bloomN.count = jb; sprigs.count = js; limbs.count = jl; pt.count = jp; fr.count = jr;
    for (const m of [tm, crownN, crownF, bloomN, limbs, pt, fr]) { m.castShadow = true; m.receiveShadow = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); }
    sprigs.castShadow = false; sprigs.receiveShadow = true; if (sprigs.instanceColor) sprigs.instanceColor.needsUpdate = true; scene.add(sprigs);
    // the canopy of the hillsides away from the trail: a continuous carpet of crowns over every forest vertex, so the slopes read as forest from any distance
    { const cn = []; for (let i = 0; i < p.count; i++) { const L = info[i], y = p.getY(i); if (L.road || y < 0.8 || L.e < 34 || L.e > 320 || g.attributes.normal.getY(i) < 0.6) continue; if (!(L.z === 1 || L.z === 4 || (L.z === 0 && L.s > 170))) continue; cn.push(i); }
      const cm = new THREE.InstancedMesh(gF, leafM, cn.length); let k = 0;
      for (const i of cn) for (let j = 0; j < 1; j++) { const r = rand(4.2, 6.2), base = pick(greens); e.set(0, Math.random() * 6, 0); q.setFromEuler(e); M4.compose(ps.set(p.getX(i) + rand(-3, 3), p.getY(i) + rand(3, 8), p.getZ(i) + rand(-3, 3)), q, sc.set(r, r * rand(0.6, 0.8), r)); cm.setMatrixAt(k, M4); cm.setColorAt(k, cc.copy(base).multiplyScalar(rand(0.8, 1.05))); k++; }
      cm.count = k; cm.castShadow = false; cm.receiveShadow = true; if (cm.instanceColor) cm.instanceColor.needsUpdate = true; scene.add(cm); }
    }
    // grass tufts and ferns along the edges of the trail and the roads' verges
    const grassT = canvasTex(128, 128, (q2, w, hh) => { q2.clearRect(0, 0, w, hh); for (let i = 0; i < 80; i++) { const x0 = rand(6, w - 6), lean2 = rand(-26, 26), top = rand(4, hh * 0.55), gv = rand(0, 1), gr = q2.createLinearGradient(0, hh, 0, top);   // blades darker at the root, sunlit at the tip
      gr.addColorStop(0, `hsl(${95 + gv * 20},45%,${16 + gv * 6}%)`); gr.addColorStop(1, `hsl(${80 + gv * 30},${50 + gv * 15}%,${38 + gv * 16}%)`); q2.strokeStyle = gr; q2.lineWidth = rand(1.6, 3.4); q2.beginPath(); q2.moveTo(x0, hh); q2.quadraticCurveTo(x0 + lean2 * 0.25, (hh + top) / 2, x0 + lean2, top); q2.stroke(); }
      for (let i = 0; i < 6; i++) { const x0 = rand(16, w - 16), y0 = rand(8, 30); q2.strokeStyle = '#9a8a5a'; q2.lineWidth = 1.2; q2.beginPath(); q2.moveTo(x0, hh); q2.lineTo(x0 + rand(-6, 6), y0); q2.stroke(); q2.fillStyle = '#c8b878'; q2.beginPath(); q2.ellipse(x0, y0, 2.5, 7, 0, 0, 6.283); q2.fill(); } });
    const tuftM = new THREE.MeshStandardMaterial({map:grassT, alphaTest:0.45, side:THREE.DoubleSide, roughness:0.95}), tufG = tuftGeo(), tuft = new THREE.InstancedMesh(tufG, tuftM, 4200), fern = new THREE.InstancedMesh(CG.frond, VEG.cut('fernF', VEG.tex('fern'), 0xffffff), 900 * 8), eF = new THREE.Euler(0, 0, 0, 'YXZ');
    let nt = 0, nf2 = 0; const zr = C.zr;
    for (let s = 2; s < C.zr[3][0] && nt < 4200; s += 0.9) { const W2 = widthAt(s) / 2, z0 = zoneAt(s); if (z0 > 2) break;
      for (const sd of [-1, 1]) for (let k = 0; k < (z0 === 1 ? 2 : 1); k++) { const d = sd * (W2 + rand(0.1, z0 === 1 ? 4.5 : 1.5)); if (z0 === 2 && sd > 0) continue; P(s + rand(-0.4, 0.4), d, 0, _v); const L = landAt(_v.x, _v.z); if (L.road || L.y < 0.3) continue;
        if (z0 === 0 && sd > 0 && Math.abs(d) - W2 > 0.6) continue; const k2 = rand(0.35, 0.8); e.set(0, Math.random() * 6, 0); q.setFromEuler(e); M4.compose(ps.set(_v.x, L.y - 0.05, _v.z), q, sc.set(k2 * 1.3, k2, k2 * 1.3)); tuft.setMatrixAt(nt, M4); tuft.setColorAt(nt, cc.setRGB(rand(0.8, 1.1), rand(0.9, 1.1), rand(0.7, 0.95))); nt++;
        if (z0 === 1 && nf2 < 900 * 8 - 8 && Math.random() < 0.3) { const k3 = rand(0.6, 1.2); P(s, sd * (W2 + rand(0.8, 5)), 0, _v); const L2 = landAt(_v.x, _v.z); if (L2.road) continue; e.set(0, Math.random() * 6, 0); q.setFromEuler(e); const fc = cc.copy(pick([0x8ab070, 0x9ac080, 0x7aa060, 0xa8c890].map(lc))).clone(); for (let f = 0; f < 8; f++) { eF.set(f % 2 ? rand(-0.75, -0.45) : rand(-0.4, -0.1), f / 8 * 6.283 + rand(-0.3, 0.3), rand(-0.15, 0.15)); q.setFromEuler(eF); const l = k3 * rand(0.8, 1.15); M4.compose(ps.set(_v.x, L2.y - 0.02, _v.z), q, sc.set(l * 1.3, l, l)); fern.setMatrixAt(nf2, M4); fern.setColorAt(nf2, fc); nf2++; } } } }
    { const N = tufG.attributes.normal, c = tufG.attributes.position.count, a = new Float32Array(c * 3); for (let i = 0; i < c; i++) a[i * 3 + 1] = 1; tufG.setAttribute('normal', new THREE.BufferAttribute(a, 3)); tuftM.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')); }; }   // lit like the ground they grow on, both sides alike
    tuft.count = nt; fern.count = nf2; for (const m of [tuft, fern]) { m.receiveShadow = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); }
    // lianas hanging from the canopy over the trail
    const liM = toon(0x4a5a2a, {roughness:1}); for (let i = 0; i < 26; i++) { const s = rand(zr[1][0] + 10, zr[1][1] - 10), sd = Math.random() < 0.5 ? -1 : 1, W2 = widthAt(s) / 2, A = P(s, sd * (W2 + rand(2, 4)), rand(7, 10), V()), B = P(s + rand(-3, 3), sd * (W2 + rand(0.5, 1.5)), rand(2.8, 4), V());
      const mid = A.clone().lerp(B, 0.5).add(V(0, -1.2, 0)); const tg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([A, mid, B, B.clone().add(V(0, -0.8, 0))]), 12, 0.035, 4, false); scene.add(new THREE.Mesh(tg, liM)); } }

  // ---------------- landmarks: the Pão de Açúcar's own dome under the start, the Morro da Urca, the ridges round the bay, the city
  function landmarks() {
    const dome = (r, h, x, z, col, seed, kind) => { const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, rr = r * Math.sin(t * Math.PI / 2) ** 0.55; pts.push(new THREE.Vector2(Math.max(0.01, rr), h * Math.cos(t * Math.PI / 2) ** 0.75)); }
      pts.reverse(); const g = new THREE.LatheGeometry(pts, kind && kind !== 'far' ? 96 : 48), p = g.attributes.position, uv = g.attributes.uv, c = [];
      for (let i = 0; i < p.count; i++) { const X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), an = Math.atan2(Z, X), n = fbm(X * 0.02 + seed, Z * 0.02 + Y * 0.01, 4), rib = kind === 'granite' ? (vn(an * 26 + seed, Y * 0.02) - 0.5) * 0.05 : (vn(X * 0.08, Z * 0.08 + Y * 0.05) - 0.5) * 0.03, k = 0.85 + n * 0.3;
        p.setX(i, X * (0.92 + n * 0.16 + rib)); p.setZ(i, Z * (0.92 + n * 0.16 + rib)); uv.setXY(i, an * r / 9, Y / 9);
        const cl2 = lc(col).multiplyScalar(k);
        if (kind === 'granite') { const streak = cl((vn(an * 40 + seed, Y * 0.004) - 0.55) * 3, 0, 1), veg = cl((fbm(X * 0.05, Z * 0.05 + Y * 0.03, 3) - 0.52) * 5, 0, 1) * cl(1 - Y / (h * 0.75), 0, 1); cl2.lerp(lc(0x3e3a34), streak * 0.55).lerp(lc(0x4a6a2e), veg * 0.85); if (Y < h * 0.22) cl2.lerp(lc(0x3a6a2e), 0.7);
          const cap = cl((Y - h * 0.34) / (h * 0.14), 0, 1) * (fbm(X * 0.03 + seed, Z * 0.03, 3) < 0.3 ? 0.25 : 1); cl2.lerp(lc(0x34502a), cap * 0.85); }   // the wooded cap of the hill (planted with crowns in forest()), bare slabs in its clearings
        else if (Y < h * 0.22) cl2.lerp(lc(0x3a6a2e), 0.7);
        c.push(cl2.r, cl2.g, cl2.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
      let mat; if (kind === 'granite') { const t = TEX.granite.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; mat = vcM({map:t, roughness:0.85}); } else if (kind === 'forest' || kind === 'far') { const t = getTex('leaves').clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); mat = vcM({map:t}); } else mat = vcM();
      const m = new THREE.Mesh(g, mat); m.position.set(x, -4, z); m.receiveShadow = !!kind; scene.add(m); if (kind === 'granite') R.dome = {g, x, z, h, seed};
      if (kind === 'forest') {   // a canopy of crowns over the hill's flanks (the top is left for the cable car station)
        const gC = new THREE.IcosahedronGeometry(1, 1), cm2 = new THREE.MeshStandardMaterial({map:mat.map, roughness:0.88}); cm2.onBeforeCompile = leafShade; const N = 1400, im = new THREE.InstancedMesh(gC, cm2, N), M4 = new THREE.Matrix4(), q2 = new THREE.Quaternion(), cc2 = new THREE.Color(); let k2 = 0;
        for (let i = 0; i < N * 3 && k2 < N; i++) { const j = Math.random() * p.count | 0, Y = p.getY(j); if (Y > h * 0.86 || Y < 2) continue; const rr = rand(4, 7); M4.compose(V(x + p.getX(j), -4 + Y + rr * 0.25, z + p.getZ(j)), q2.setFromAxisAngle(V(0, 1, 0), Math.random() * 6), V(rr, rr * 0.7, rr)); im.setMatrixAt(k2, M4); im.setColorAt(k2, cc2.set(pick([0xa8c890, 0xb8d0a0, 0x98b880, 0xc0d498])).multiplyScalar(rand(0.75, 1))); k2++; }
        im.count = k2; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); }
      return m; };
    P(-25, 40, 0, _v); dome(150, yAt(0) - 8, _v.x, _v.z, 0x7c776e, 3, 'granite');   // centred off the sea side, so its flank never rises through the forest trail                               // the granite dome under the summit
    const [f0, f1] = C.zr[1]; P(f1 - 40, -150, 0, _v); dome(120, yAt(f1) + 85, _v.x, _v.z, 0x6a7a52, 9, 'forest'); R.urca = _v.clone().setY(yAt(f1) + 81);   // Morro da Urca, forested
    panorama(); }
  // ---------------- the panorama (js/riobg.js), in two pictures that change over inside the Túnel Novo, where neither can be seen: across the bay from the Urca — Botafogo, Santa Marta, the Corcovado, the
  // Sumaré, the Pedra da Gávea, the bridge, the Serra dos Órgãos — and, on the Avenida Atlântica, the Morro do Leme with the Pão de Açúcar behind it. Hang-gliders and paragliders over both
  function panorama() {
    RIOBG.begin(V(-0.85, 0.4, -0.1), 0.3, 0.5); const GA = new THREE.Group(), GB = new THREE.Group(); scene.add(GA, GB);
    const h0 = -0.85, vx = -497, vz = 862, A = RIOBG.bay(GA); A.g.position.set(vx + Math.sin(h0) * 700, 0, vz + Math.cos(h0) * 700); A.g.rotation.y = Math.PI - h0; A.g.rotation.y = Math.atan2(-Math.sin(h0), -Math.cos(h0));
    const he = C.H[C.N - 1], E0 = P(C.N - 1, 0, 0, V()), B = RIOBG.leme(GB, {haze:0.68, hk:0.0006, corcoX:-128}); B.g.position.set(E0.x, 0, E0.z); B.g.rotation.y = Math.atan2(-Math.sin(he), -Math.cos(he)); B.g.scale.setScalar(1.9);
    // the same clouds, banked up behind the mountains of each picture
    { const cs = E.sky.clouds; for (const [G, z0, sc, y0] of [[A.g, -1560, 2.3, 400], [B.g, -900, 1.3, 230]]) cs.forEach((c, i) => { const q = c.clone(), hi = c.children.length < 2; q.position.set((((i * 7) % cs.length) / cs.length - 0.5) * (z0 * -2.1) + rand(-60, 60), (hi ? y0 * 2 : y0 + rand(-30, y0 * 0.5)), z0 - rand(0, 260)); q.scale.setScalar(sc); G.add(q); const x0 = q.position.x; R.anim.push((dt, t) => { q.position.x = x0 + Math.sin(t * 0.006 + i) * 90; }); }); }
    // the blocks of the town on the flat ground beside the course
    { const L = []; let cx = 0, cz = 0, n = 0; for (let i = 0; i <= C.FIN + 70; i += 10) { cx += C.X[i]; cz += C.Z[i]; n++; } cx /= n; cz /= n;
      for (let i = 0; i < 4000 && L.length < 420; i++) { const x = cx + rand(-1700, 1500), z = cz + rand(-900, 2900), q = landAt(x, z); if (q.y < 0.6 || q.y > 40 || q.e < 120) continue; L.push([x, q.y - 1, z, rand(15, 27), rand(18, 56), rand(14, 23), q.s ? headAt(q.s) + rand(-0.06, 0.06) : 0, pick(RIOBG.PAL)]); }
      if (L.length) RIOBG.blocks(scene, L, {haze:0.5, w:1.1}); }
    const W = (s, d, y) => { const p = P(s, d, 0, V()); return {x:p.x, y, z:p.z}; }, F = (s, d, y, o) => Object.assign(W(s, d, y), o);
    const fa = RIOBG.fly(GA, [
      F(1230, 210, 96, {k:'hang', c:0, A:150, B:80, dir:0.6, ph:0.3}), F(1330, 150, 78, {k:'para', c:0, A:38, type:'thermal', ph:1}), F(1420, 260, 128, {k:'para', c:2, tandem:true, A:120, B:60, dir:1.1, ph:2}), F(1180, 330, 142, {k:'hang', c:1, tandem:true, A:190, B:90, dir:0.2, ph:3.6}),
      F(1500, 190, 104, {k:'para', c:1, A:44, type:'thermal', ph:4.2}), F(1050, 240, 118, {k:'hang', c:2, A:60, type:'thermal', ph:2.6}), F(400, 260, 170, {k:'para', c:3, A:90, B:50, dir:0.4, ph:1.2}), F(300, 330, 205, {k:'hang', c:3, A:150, B:80, dir:0.9, ph:5}), F(960, 120, 74, {k:'para', c:4, A:70, B:40, dir:0.1, ph:0.6}), F(1130, 95, 52, {k:'hang', c:4, A:80, B:44, dir:0.5, ph:1.1, dy:4}), F(1300, 120, 60, {k:'hang', c:3, A:74, B:40, dir:0.9, ph:4.4, dy:4})]);
    const fb = RIOBG.fly(GB, [
      F(2260, 75, 66, {k:'para', c:2, tandem:true, A:62, B:40, dir:0.7, ph:0.7}), F(2420, 140, 104, {k:'hang', c:0, A:150, B:70, dir:0.1, ph:1.9}), F(2520, 90, 118, {k:'para', c:0, A:40, type:'thermal', ph:3}), F(2620, 220, 150, {k:'hang', c:1, tandem:true, A:180, B:90, dir:0.5, ph:4.1}),
      F(2700, 60, 96, {k:'para', c:1, A:90, B:50, dir:-0.3, ph:2.4}), F(2120, 170, 92, {k:'hang', c:4, A:120, B:60, dir:1.0, ph:5.3}), F(2860, 170, 170, {k:'para', c:3, A:52, type:'thermal', ph:0.2}), F(3000, 40, 190, {k:'hang', c:2, A:140, B:70, dir:0.3, ph:3.3}), F(2350, 260, 128, {k:'para', c:4, A:46, type:'thermal', ph:5.8}), F(2100, 48, 50, {k:'hang', c:3, A:58, B:34, dir:0.4, ph:2.2, dy:4}), F(2215, 62, 58, {k:'hang', c:0, tandem:true, A:66, B:38, dir:-0.2, ph:0.4, dy:4})]);
    let t = 0, warm = 0; GB.traverse(o => { o.frustumCulled = false; });
    R.anim.push(dt => { t += dt; const far = R.hero && R.hero.s > 1800; if (warm < 3) { warm++; GA.visible = GB.visible = true; } else { if (warm === 3) { warm = 4; GB.traverse(o => { if (o.isMesh && !o.isInstancedMesh) o.frustumCulled = true; }); } GA.visible = !far; GB.visible = far; }   /* both are drawn once behind the loading curtain, so the change-over never stutters */
      if (far) { B.tick(dt, t); fb.tick(dt); } else { A.tick(dt, t); fa.tick(dt); } }); }
  // ---------------- the cable car: summit station, towers, the cabins gliding over the forest to the Morro da Urca
  // ---------------- boulders: granite in three shapes, displaced and weathered (moss in the hollows and on top, lichen spots), with pebbles at the foot
  const RK = {};
  function rockGeo(seed) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, v = V(), c = [];
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = vn(v.x * 1.3 + seed, v.z * 1.3 + v.y * 0.9) - 0.5, b2 = vn(v.x * 3.7 - seed, v.y * 3.7 + v.z * 2.1) - 0.5, fl = Math.floor((v.y + 1) * 2.2 + a) / 2.2;   // big lumps, fine pits, a hint of the sheet joints granite splits along
      let r = 1 + a * 0.55 + b2 * 0.14; v.multiplyScalar(r); v.y = mix(v.y, fl - 0.9, 0.18); if (v.y < -0.15) v.y = -0.15 + (v.y + 0.15) * 0.25; p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); const nr = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const up = nr.getY(i), k = 0.78 + hsh(v.x * 11 + seed, v.z * 11) * 0.3, moss = cl((up - 0.55) * 2.6, 0, 1) * cl(vn(v.x * 2 + seed, v.z * 2) * 1.6 - 0.2, 0, 1), lich = hsh(v.x * 23, v.y * 23 + seed) > 0.93 ? 1 : 0, wet = cl((-v.y + 0.05) * 3, 0, 1);
      const col = lc(0xb0aca4).multiplyScalar(k).lerp(lc(0x5e7a34), moss * 0.85).lerp(lc(0xd8d4b0), lich * 0.6).multiplyScalar(1 - wet * 0.35); c.push(col.r, col.g, col.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); return g; }
  function rockMat() { if (RK.m) return RK.m; const t = TEX.granite.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2.5); return (RK.m = new THREE.MeshStandardMaterial({map:t, vertexColors:true, roughness:0.82})); }
  function boulder(seed) { if (!RK.g) RK.g = [1.3, 4.7, 8.9].map(rockGeo); const g = new THREE.Group(), i = Math.abs(Math.round(seed)) % 3, m = new THREE.Mesh(RK.g[i], rockMat()); m.scale.set(0.95, 0.85, 0.8); m.position.y = 0.12; m.rotation.y = seed; m.castShadow = m.receiveShadow = true; g.add(m);
    for (let k = 0; k < 5; k++) { const pb = new THREE.Mesh(RK.g[(i + k + 1) % 3], rockMat()), a = k / 5 * 6.283 + seed, r = rand(0.85, 1.25), s = rand(0.09, 0.2); pb.scale.set(s * 1.2, s, s); pb.position.set(Math.cos(a) * r, s * 0.25, Math.sin(a) * r * 0.85); pb.rotation.y = rand(0, 6); pb.receiveShadow = true; g.add(pb); }
    return g; }
  // ---------------- the cable car: glass cabins hanging from a carriage on two track ropes, modern concrete-and-glass stations, steel pylons where the ropes need lifting clear of the ground
  function cabin() { const g = new THREE.Group(), env = vxEnv(), white = stdMat({color:0xf7f6f2, roughness:0.22, metalness:0.08}), red = stdMat({color:0xc8261f, roughness:0.28, metalness:0.1}), steel = stdMat({color:0x9aa0a6, metalness:0.85, roughness:0.3}), dark = toon(0x2a2a2e, {roughness:0.5}), frame = stdMat({color:0x3a3e44, roughness:0.35, metalness:0.6});
    const glass = new THREE.MeshStandardMaterial({color:0x8fc2d4, transparent:true, opacity:0.34, roughness:0.04, metalness:0.6, side:THREE.DoubleSide, depthWrite:false}); if (env) { glass.envMap = env; glass.envMapIntensity = 1.6; for (const m of [steel, white, red, frame]) { m.envMap = env; m.envMapIntensity = 0.8; } }
    const rr = (w, h, r) => { const s = new THREE.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
    const body = new THREE.ExtrudeGeometry(rr(2.5, 2.3, 0.7), {depth:3.6, bevelEnabled:true, bevelThickness:0.35, bevelSize:0.3, bevelSegments:4, curveSegments:8}); body.translate(0, 0, -1.8);
    const gl = new THREE.Mesh(body, glass); g.add(gl);
    const floor = mesh(CG.box, white, g, 0, -1.05, 0); floor.scale.set(2.9, 0.42, 4.1); const skirt = mesh(CG.box, red, g, 0, -1.3, 0); skirt.scale.set(2.95, 0.1, 4.15);
    const roof = mesh(CG.box, white, g, 0, 1.25, 0); roof.scale.set(2.7, 0.26, 3.9); const band = mesh(CG.box, red, g, 0, 1.08, 0); band.scale.set(2.95, 0.1, 4.15);
    for (const x of [-1.42, 1.42]) for (const z of [-1.95, -0.65, 0.65, 1.95]) { const mu = mesh(CG.box, frame, g, x, 0.02, z); mu.scale.set(0.06, 2.1, 0.08); }
    for (const z of [-2.12, 2.12]) for (const x of [-0.7, 0.7]) { const mu = mesh(CG.box, frame, g, x, 0.02, z); mu.scale.set(0.08, 2.1, 0.06); }
    // a dark rubber floor inside, a rounded equipment hood on the roof, the door's seams, a name plate under the roof band
    { const fl = mesh(CG.box, toon(0x2e3034, {roughness:0.9}), g, 0, -0.83, 0); fl.scale.set(2.5, 0.02, 3.6); const hood = new THREE.Mesh(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), white); hood.scale.set(0.9, 0.32, 1.45); hood.position.y = 1.38; g.add(hood);
      for (const z of [-0.62, 0.62]) { const sm2 = mesh(CG.box, frame, g, 1.46, 0.02, z); sm2.scale.set(0.02, 2.0, 0.03); }
      const nt = canvasTex(256, 32, (q, w, h) => { q.fillStyle = '#c8261f'; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = 'bold 22px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('PÃO DE AÇÚCAR · URCA', w / 2, h / 2 + 1); });
      for (const sx of [-1, 1]) { const np = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.3), new THREE.MeshBasicMaterial({map:nt})); np.position.set(sx * 1.481, 1.08, 0); np.rotation.y = sx * Math.PI / 2; g.add(np); } }
    const rail = mesh(CG.box, steel, g, 0, -0.35, 0); rail.scale.set(2.6, 0.05, 3.7);
    // passengers: the game's own tourist and bather models, looking out, filming, taking selfies
    for (let k = 0; k < 4; k++) { const c = makeChar(k % 2 ? outfit(pick(['retiree', 'student', 'worker', 'uni'])) : bather()); c.keepLod = true; c.root.position.set(k % 2 ? 0.55 : -0.55, -0.84, -1.2 + (k >> 1) * 1.6 + (k % 2) * 0.5); c.root.rotation.y = (k % 2 ? 1 : -1) * Math.PI / 2 + rand(-0.4, 0.4); g.add(c.root); c.cheerMode = pick(['look', 'selfie', 'film', 'talk']); R.crowd.push(c); }
    // hanger arm, carriage and its wheels on the track ropes
    const arm = mesh(CG.box, steel, g, 0, 2.3, 0); arm.scale.set(0.16, 2.1, 0.22); const yoke = mesh(CG.box, steel, g, 0, 1.4, 0); yoke.scale.set(1.2, 0.14, 0.4);
    const car = mesh(CG.box, dark, g, 0, 3.45, 0); car.scale.set(0.55, 0.45, 2.6); for (const x of [-0.55, 0.55]) { const bm = mesh(CG.box, steel, g, x * 0.6, 3.55, 0); bm.scale.set(0.1, 0.14, 2.6); for (const z of [-1.1, -0.4, 0.4, 1.1]) { const w = mesh(CG.cyl, dark, g, x * 1.1, 3.72, z); w.scale.set(0.16, 0.08, 0.16); w.rotation.z = Math.PI / 2; } }
    g.traverse(o => { if (o.isMesh && o.material !== glass) { o.castShadow = true; } }); return g; }   // the track ropes run at y = 3.8 above the cabin's centre
  // station surfaces, drawn once: stone cladding for the plinth, white façade panels, an anti-slip deck
  const STX = {}; function stTex() { if (STX.stone) return STX;
    STX.stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#9c9488'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32 - 32; x < w; x += 64) { g.fillStyle = pick(['#aaa294', '#968e82', '#a49c8e', '#8e877c', '#b2aa9c']); g.fillRect(x + 2, y + 2, 60, 28); }
      g.fillStyle = 'rgba(40,36,30,.3)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2); noiseOverlay(g, w, h, 0.12, 1);
      for (let i = 0; i < 10; i++) { const x = rand(0, w), l = rand(40, 160), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(50,56,40,.28)'); gr.addColorStop(1, 'rgba(50,56,40,0)'); g.fillStyle = gr; g.fillRect(x, 0, rand(3, 7), l); } });
    STX.panel = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f1efe9'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.035, 2); g.fillStyle = 'rgba(70,66,60,.22)'; for (let x = 0; x <= w; x += 64) g.fillRect(x - 1, 0, 2, h); g.fillRect(0, h * 0.5 - 1, w, 1.5);
      const gr = g.createLinearGradient(0, h * 0.7, 0, h); gr.addColorStop(0, 'rgba(90,84,70,0)'); gr.addColorStop(1, 'rgba(90,84,70,.16)'); g.fillStyle = gr; g.fillRect(0, h * 0.7, w, h * 0.3); });
    STX.deck = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#a8a49c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); g.fillStyle = 'rgba(60,58,54,.35)'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 1.5, h); for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 1.5); });
    for (const k of ['stone', 'panel', 'deck']) STX[k].wrapS = STX[k].wrapT = THREE.RepeatWrapping; return STX; }
  const texd = (t, rx, ry) => { const c = t.clone(); c.needsUpdate = true; c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rx, ry); return c; };
  function cStation(signText) { const g = new THREE.Group(), X = stTex(), env = vxEnv();
    const stone = stdMat({map:texd(X.stone, 5, 1), roughness:0.9}), wall = stdMat({map:texd(X.panel, 4, 1.4), roughness:0.55}), wallS = stdMat({map:texd(X.panel, 3, 1.4), roughness:0.55});
    const win = stdMat({map:(() => { const t = getTex('window').clone(); t.needsUpdate = true; t.repeat.set(6, 1); return t; })(), roughness:0.12, metalness:0.45, color:0xcfe2ea}), white = stdMat({color:0xf6f5f0, roughness:0.35, metalness:0.05});
    const steel = stdMat({color:0x7e858c, metalness:0.85, roughness:0.32}), red = stdMat({color:0xc8261f, roughness:0.4, metalness:0.1}), deckM = stdMat({map:texd(X.deck, 6, 3), roughness:0.85}), dark = toon(0x1a1c20), colM = stdMat({color:0xdcdad4, roughness:0.5});
    const glass = new THREE.MeshStandardMaterial({color:0xa8d0dc, transparent:true, opacity:0.32, roughness:0.05, metalness:0.5, depthWrite:false});
    if (env) for (const m of [win, white, steel, red, glass]) { m.envMap = env; m.envMapIntensity = m === win ? 1.3 : 0.7; }
    const cols = [];
    // a granite-clad plinth on the rock (grounded by groundStation), the hall on top with its glazing, the cantilevered roof over the platform where the cabins arrive (local +z)
    const plinth = mesh(CG.box, stone, g, 0, 1.3, -1); plinth.scale.set(16, 2.6, 14); mesh(CG.box, colM, g, 0, 2.66, -1).scale.set(16.3, 0.14, 14.3);
    const hall = mesh(CG.box, wall, g, 0, 4.3, -2.5); hall.scale.set(15, 3.4, 11); for (const sx of [-1, 1]) { const sw = mesh(CG.box, wallS, g, sx * 7.52, 4.3, -2.5); sw.scale.set(0.04, 3.4, 11); }
    const gl = mesh(CG.box, win, g, 0, 4.4, 3.05); gl.scale.set(14.6, 2.4, 0.1); for (let i = 0; i <= 8; i++) { const mu = mesh(CG.box, steel, g, -7.2 + i * 1.8, 4.4, 3.12); mu.scale.set(0.1, 2.5, 0.08); } mesh(CG.box, steel, g, 0, 5.66, 3.12).scale.set(14.7, 0.1, 0.1); mesh(CG.box, steel, g, 0, 3.16, 3.12).scale.set(14.7, 0.1, 0.1);
    // glazed doors onto the platform
    for (const x of [-1.1, 1.1]) { const d = mesh(CG.box, glass, g, x, 4.0, 3.2); d.scale.set(1.9, 2.3, 0.04); mesh(CG.box, steel, g, x + (x < 0 ? 0.85 : -0.85), 4.0, 3.25).scale.set(0.04, 0.6, 0.05); }
    // the roof slab: white, a red fascia, a dark soffit with recessed lights
    const roofS = mesh(CG.box, white, g, 0, 6.42, 0.5); roofS.scale.set(16.4, 0.36, 17); const sof = mesh(CG.box, toon(0x3a3c40), g, 0, 6.22, 0.5); sof.scale.set(16.2, 0.04, 16.8);
    const fascia = mesh(CG.box, red, g, 0, 6.4, 9.05); fascia.scale.set(16.4, 0.5, 0.12); for (const sx of [-1, 1]) mesh(CG.box, red, g, sx * 8.23, 6.4, 0.5).scale.set(0.1, 0.5, 17.1);
    const lampM = stdMat({color:0xfff6dc, emissive:0xfff0c8, emissiveIntensity:1.1}); for (const x of [-5, 0, 5]) for (const z of [4.8, 7.8]) { const l = mesh(CG.cyl, lampM, g, x, 6.19, z); l.scale.set(0.22, 0.04, 0.22); l.castShadow = false; }
    // round columns under the roof's corners, on steel base plates (their feet are set on the ground by groundStation)
    for (const x of [-7.6, 7.6]) for (const z of [4.5, 8.6]) { const c = mesh(CG.cyl, colM, g, x, 3.2, z); c.scale.set(0.28, 6.0, 0.28); c.userData.top = 6.2; cols.push(c); }
    const deck = mesh(CG.box, deckM, g, 0, 2.75, 6.2); deck.scale.set(15, 0.3, 6.4); mesh(CG.box, colM, g, 0, 2.62, 9.35).scale.set(15, 0.06, 0.14);
    // the bull-wheel and the rope anchors in the open platform
    const bw = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.16, 8, 32), steel); bw.rotation.x = Math.PI / 2; bw.position.set(0, 5.6, 5.4); g.add(bw); for (let k = 0; k < 6; k++) { const sp = mesh(CG.box, steel, g, 0, 5.6, 5.4); sp.scale.set(4.3, 0.08, 0.1); sp.rotation.y = k * Math.PI / 6; }
    mesh(CG.cyl, steel, g, 0, 4.25, 5.4).scale.set(0.22, 2.7, 0.22); for (const x of [-1.2, 1.2]) { const an = mesh(CG.box, dark, g, x, 6.6 - 0.25, 8.2); an.scale.set(0.5, 0.5, 1.2); }
    // glass balustrade on the platform's open sides, a steel handrail on top
    const bal = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), ry = Math.atan2(x1 - x0, z1 - z0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      const p = mesh(CG.box, glass, g, cx, 3.4, cz); p.scale.set(0.03, 1.0, L); p.rotation.y = ry; p.castShadow = false; const h = mesh(CG.box, steel, g, cx, 3.92, cz); h.scale.set(0.07, 0.06, L); h.rotation.y = ry; };
    bal(-7.25, 3.2, -7.25, 9.3); bal(7.25, 3.2, 7.25, 9.3); bal(-7.25, 9.3, -2.2, 9.3); bal(2.2, 9.3, 7.25, 9.3);
    // the sign: a red cable-car pictogram and the name, on both faces of the roof
    const tx = canvasTex(1024, 128, (q, w, h) => { q.fillStyle = '#ffffff'; q.fillRect(0, 0, w, h); q.fillStyle = '#c8261f'; q.fillRect(0, h - 10, w, 10);
      q.save(); q.translate(110, 60); q.strokeStyle = '#c8261f'; q.lineWidth = 5; q.beginPath(); q.moveTo(-70, -38); q.lineTo(70, -18); q.stroke(); q.fillRect(-4, -30, 8, 20); q.beginPath(); q.roundRect ? q.roundRect(-34, -12, 68, 52, 10) : q.rect(-34, -12, 68, 52); q.fill(); q.fillStyle = '#fff'; q.fillRect(-26, -4, 22, 18); q.fillRect(4, -4, 22, 18); q.restore();
      q.fillStyle = '#c8261f'; q.font = 'bold 74px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(signText, w / 2 + 60, h / 2 - 2); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.25), new THREE.MeshBasicMaterial({map:tx})); sg.position.set(0, 7.15, 9.12); g.add(sg); const sg2 = sg.clone(); sg2.position.z = -8.02; sg2.rotation.y = Math.PI; g.add(sg2);
    for (const z of [9.08, -8.0]) { const bk = mesh(CG.box, white, g, 0, 7.15, z); bk.scale.set(10.3, 1.45, 0.06); }
    g.userData.cols = cols; g.userData.plinth = plinth;
    g.traverse(o => { if (o.isMesh && o.material !== glass) { o.castShadow = true; o.receiveShadow = true; } }); return g; }   // the ropes leave at (0, ~6.6, 9) in local space
  // set a station on its ground: every column down to the ground under it, the plinth down to the lowest ground under its footprint (never more than 14 m)
  function groundStation(st) { st.updateMatrixWorld(true); const wp = (lx, lz) => new THREE.Vector3(lx, 0, lz).applyMatrix4(st.matrixWorld), gy = (w) => R.gy ? R.gy(w.x, w.z) : landAt(w.x, w.z).y;
    for (const c of st.userData.cols) { const w = wp(c.position.x, c.position.z), bot = Math.max(-14, Math.min(0.2, gy(w) - st.position.y - 0.35)), top = c.userData.top; c.scale.y = top - bot; c.position.y = (top + bot) / 2;
      const f = mesh(CG.box, stdMat({color:0x9a968e, roughness:0.85}), st, c.position.x, bot + 0.2, c.position.z); f.scale.set(1.0, 0.5, 1.0); f.castShadow = f.receiveShadow = true; }
    const pl = st.userData.plinth; let lo = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) lo = Math.min(lo, gy(wp(-8 + i * 2, -8 + j * 1.75)) - st.position.y - 0.4); lo = Math.max(lo, -14); pl.scale.y = 2.6 - lo; pl.position.y = (2.6 + lo) / 2;
    pl.material.map.repeat.set(5, pl.scale.y / 2.6); }
  function pylon(h) { const g = new THREE.Group(), st = stdMat({color:0x8a8e92, metalness:0.7, roughness:0.4}), n = Math.max(3, Math.round(h / 4));
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = mesh(CG.box, st, g, x * 1.1, h / 2, z * 1.1); l.scale.set(0.22, h, 0.22); l.rotation.set(-z * 0.04, 0, x * 0.04); l.userData.leg = [x * 1.1, z * 1.1, h]; }
    for (let i = 1; i <= n; i++) { const y = i / n * h, w = 2.4 - i / n * 0.6; for (const [a, b] of [[0, 1], [1, 0]]) { const br = mesh(CG.box, st, g, 0, y, 0); br.scale.set(a ? w : 0.12, 0.12, b ? w : 0.12); } }
    const arm = mesh(CG.box, st, g, 0, h + 0.3, 0); arm.scale.set(4.2, 0.5, 0.8); for (const x of [-1.2, 1.2]) { const sh = mesh(CG.box, toon(0x2a2a2a), g, x, h + 0.7, 0); sh.scale.set(0.3, 0.35, 1.4); }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }
  function cableCar() {
    // the summit station on the left of the trail, facing the Morro da Urca; the lower station on the Urca
    P(34, -(widthAt(34) / 2 + 13), 0, _v); const s1 = cStation('PÃO DE AÇÚCAR'), y1 = landAt(_v.x, _v.z).y; s1.position.set(_v.x, Math.max(y1, yAt(34)) - 0.6, _v.z); scene.add(s1);
    const s2 = cStation('MORRO DA URCA'); s2.position.copy(R.urca).add(V(0, -4.5, 0)); scene.add(s2);
    s1.rotation.y = Math.atan2(s2.position.x - s1.position.x, s2.position.z - s1.position.z); s2.rotation.y = s1.rotation.y + Math.PI; groundStation(s1); groundStation(s2);
    const exitOf = st => V(0, 6.6, 9.2).applyAxisAngle(V(0, 1, 0), st.rotation.y).add(st.position), A = exitOf(s1), B = exitOf(s2);
    // the rope path: supports at the two stations, plus pylons wherever a sagging span would bring a cabin within 14 m of the ground
    const clear = t => { const p = A.clone().lerp(B, t); let gy = -1e9; for (const [dx, dz] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) gy = Math.max(gy, landAt(p.x + dx, p.z + dz).y); return gy + 14; };
    const sagOf = span => span * 0.035, ropeY = (sup, t) => { let i = 0; while (i < sup.length - 2 && t > sup[i + 1].t) i++; const a = sup[i], b = sup[i + 1], u = (t - a.t) / (b.t - a.t), span = A.distanceTo(B) * (b.t - a.t); return mix(a.y, b.y, u) - 4 * sagOf(span) * u * (1 - u); };
    const sup = [{t:0, y:A.y}, {t:1, y:B.y}];
    for (let it = 0; it < 4; it++) { let worst = 0, wt = -1; for (let i = 1; i < 120; i++) { const t = i / 120, v = clear(t) - ropeY(sup, t); if (v > worst) { worst = v; wt = t; } } if (wt < 0) break; const y = clear(wt) + 4; sup.push({t:wt, y, tower:true}); sup.sort((a, b) => a.t - b.t); }
    for (const s of sup) if (s.tower) { const p = A.clone().lerp(B, s.t), gy = landAt(p.x, p.z).y, pl = pylon(s.y - gy - 0.7); pl.position.set(p.x, gy - 0.5, p.z); pl.rotation.y = s1.rotation.y; scene.add(pl); (R.pylons = R.pylons || []).push(pl);
      // each leg down to the ground under its own foot, on a concrete footing (on a slope the downhill legs would otherwise stand in the air)
      pl.updateMatrixWorld(true); const fm = stdMat({color:0x9a968e, roughness:0.85}); pl.children.slice().forEach(l => { if (!l.userData.leg) return; const [lx, lz, lh] = l.userData.leg, w = new THREE.Vector3(lx, 0, lz).applyMatrix4(pl.matrixWorld), bot = Math.min(0, (R.gy ? R.gy(w.x, w.z) : landAt(w.x, w.z).y) - pl.position.y - 0.3);
        l.scale.y = lh - bot; l.position.y = (lh + bot) / 2; const f = mesh(CG.box, fm, pl, lx, bot + 0.25, lz); f.scale.set(0.9, 0.7, 0.9); f.castShadow = f.receiveShadow = true; }); }
    { const AB = B.clone().sub(A), L2 = AB.x * AB.x + AB.z * AB.z;
      R.noTree = (x, z, h) => { for (const st of [s1, s2]) if (Math.hypot(x - st.position.x, z - st.position.z) < 21) return true;
        const t = ((x - A.x) * AB.x + (z - A.z) * AB.z) / L2; if (t < 0 || t > 1 || Math.hypot(x - A.x - AB.x * t, z - A.z - AB.z * t) > 7) return false; return landAt(x, z).y + h + 2 > ropeY(sup, t) - 5.4; }; }   // the cabins hang 3.8 m under the ropes, 1.6 m tall
    const at = (t, off) => { const p = A.clone().lerp(B, t); p.y = ropeY(sup, t); const side = V(Math.cos(s1.rotation.y), 0, -Math.sin(s1.rotation.y)).multiplyScalar(off); return p.add(side); };
    const ropeM = toon(0x2a2a2a, {roughness:0.4, metalness:0.5});
    for (const off of [-1.2, -0.95, 0.95, 1.2]) { const pts = []; for (let i = 0; i <= 160; i++) pts.push(at(i / 160, off)); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, Math.abs(off) > 1 ? 0.035 : 0.022, 4, false), ropeM)); }
    // two cabins shuttling in opposite directions, each on its own pair of ropes, hanging 3.8 m below them, swaying a little
    const cabs = [cabin(), cabin()]; cabs.forEach(c => scene.add(c)); R.st1 = s1; R.st2 = s2; R.cabs = cabs;
    R.anim.push((dt, t) => { const u = (t / 50) % 2, k = u < 1 ? u : 2 - u, e2 = k * k * (3 - 2 * k); cabs.forEach((c, i) => { const tt = i ? 1 - e2 : e2, off = i ? 1.07 : -1.07, p = at(cl(tt, 0.01, 0.99), off); c.position.set(p.x, p.y - 3.8, p.z); c.rotation.set(Math.sin(t * 0.9 + i) * 0.02, s1.rotation.y, Math.sin(t * 0.7 + i * 2) * 0.025); }); });
  }
  // ---------------- each part of the course
  function dress() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    // the summit: railings at the drop, tourists at the lookout, the start gate
    { const [a, b] = zr[0], rail = toon(0x6a5a48), post = new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6);
      for (const sd of [-1, 1]) { const im = new THREE.InstancedMesh(post, rail, 200); let k = 0; for (let s = a + 2; s < b + 20 && k < 200; s += 2.5) { P(s, sd * (W(s) + 0.3), 0.55, _v); im.setMatrixAt(k++, new THREE.Matrix4().setPosition(_v)); } im.count = k; scene.add(im);
        ribbon(a + 2, b + 20, s => [sd * (W(s) + 0.28), sd * (W(s) + 0.32), 1.05, 1.12], rail, {step:2.5}); ribbon(a + 2, b + 20, s => [sd * (W(s) + 0.28), sd * (W(s) + 0.32), 0.55, 0.6], rail, {step:2.5}); }
      const sg = place(P_.sign(), 26, W(26) + 2.2, 0, -0.5); const tx = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px Oswald, sans-serif'; g.textAlign = 'center'; g.fillText('PÃO DE AÇÚCAR', w / 2, 42); g.font = '20px Inter, sans-serif'; g.fillText('Rio de Janeiro', w / 2, 76); });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.05), new THREE.MeshBasicMaterial({map:tx})); sp.position.set(0, 2.2, 0.05); sg.add(sp);
      for (const [s, d] of [[70, -3], [120, 3.2], [165, -1.5], [215, 2.4], [245, -3.5]]) { const m = place(P_.rock(s), s, d, -0.05, Math.random() * 6); m.scale.setScalar(rand(0.9, 1.2)); obstacle(m, s, d, 0.85, 0.7, 0.9); } }
    // the trail through the forest: fallen trunks lying along it (jump onto one and grind it), rocks, marmosets watching from the edge, a bridge over the stream
    { const [a, b] = zr[1];
      for (const [s, d] of [[a + 40, 1.2], [a + 175, -1.4], [a + 290, 0.8], [a + 400, -0.6], [a + 470, 1.8]]) { const m = place(P_.log(), s, d, 0, Math.PI / 2 + rand(-0.04, 0.04)); m.scale.x = 1.6; obstacle(m, s, d, 0.42, 2.7, 0.48, {log:true}); }
      for (const [s, d] of [[a + 70, -2.4], [a + 125, 2.4], [a + 210, -2.2], [a + 255, 2.6], [a + 330, 2.2], [a + 360, -2.4], [a + 445, 2.5], [a + 505, -2.5]]) { const m = place(P_.rock(s), s, d, -0.05, Math.random() * 6); obstacle(m, s, d, 0.85, 0.7, 0.9); }
      for (const [s, sd] of [[a + 100, -1], [a + 235, 1], [a + 380, -1]]) sagui(s, sd);
      const bs = a + 515; const br = place(P_.bridge(16), bs - 2, 0, 0.12); br.rotation.x = Math.atan(gradeAt(bs)); ribbon(bs - 20, bs + 20, () => [-30, 30, -6.5], new THREE.MeshStandardMaterial({color:0x2a6a7a, roughness:0.15, metalness:0.2, transparent:true, opacity:0.85}), {step:4});
      for (let i = 0; i < 70; i++) { const s = rand(a, b), sd = Math.random() < 0.5 ? -1 : 1, d = sd * (W(s) + rand(0.4, 3)), L = landAt(...(() => { P(s, d, 0, _v); return [_v.x, _v.z]; })());
        const g = VEG.rosette({kind:Math.random() < 0.4 ? 'broad' : 'thin', len:rand(0.6, 1.4), color:pick([0x4a8a3a, 0x6a9a3a, 0x3a7a4a])}); g.position.set(_v.x, L.y, _v.z); g.rotation.y = Math.random() * 6; scene.add(g); }
      for (let i = 0; i < 16; i++) { const s = rand(a + 10, b - 10), d = (Math.random() < 0.5 ? -1 : 1) * (W(s) + rand(2, 6)); P(s, d, 0, _v); const L = landAt(_v.x, _v.z), pm = VEG.palm({h:rand(6, 10), kind:Math.random() < 0.5 ? 'acai' : 'coco'}); pm.position.set(_v.x, L.y, _v.z); pm.rotation.y = Math.random() * 6; scene.add(pm); } }
    // Urca: pastel houses, botecos, the Mureta along the bay with boats, bunting across the street
    { const [a, b] = zr[2], cols = ['#f2c8a0', '#a8d0c8', '#f2e0a0', '#e8b0b8', '#c8d8f0', '#f6f0e4', '#d8e8b0'];
      fRow(a + 2, b - 4, -1, 4.2, {house:true});
      const wall = toon(0xd8d0c0, {roughness:0.85, side:THREE.DoubleSide}); ribbon(a - 8, b + 8, s => [W(s) + 4.0, W(s) + 4.6, 0.95], wall, {step:2}); ribbon(a - 8, b + 8, s => [W(s) + 4.0, W(s) + 4.0, 0.95, -3], wall, {step:2, uA:0, uB:1}); ribbon(a - 8, b + 8, s => [W(s) + 4.6, W(s) + 4.6, -3, 0.95], wall, {step:2, uA:0, uB:1});
      for (let i = 0; i < 10; i++) { const s = a + 20 + i * 44, m = P_.boat(pick([0x1d5f9f, 0xd8302a, 0x2a8a4a, 0xf2c400, 0xe86a10])); place(m, s, W(s) + rand(14, 40), -0.15 - yAt(s), rand(0, 6)); R.anim.push((dt, t) => { m.rotation.z = Math.sin(t * 0.9 + i) * 0.05; }); }
      for (let i = 0; i < 6; i++) { const s = a + 30 + i * 70, c = makeChar(outfit(pick(['retiree', 'student', 'bather', 'artist']))); c.keepLod = true; P(s, W(s) + 3.3, 0.17, c.root.position); c.root.rotation.y = headAt(s) - Math.PI / 2; scene.add(c.root); c.cheerMode = i % 3 ? 'cheer' : 'talk'; R.crowd.push(c); }
      for (const s of [a + 60, a + 230, a + 380]) { for (let k = 0; k < 3; k++) { const m = place(P_.table(), s + k * 2.3, -(W(s) + 1.6), 0.17, rand(0, 2)); } place(P_.parasol(0xf2c400), s + 2.3, -(W(s) + 2.9), 0.17); }
      for (const [s, d] of [[a + 95, -(W(a + 95) - 1.1)], [a + 300, -(W(a + 300) - 1.2)]]) { const m = place(P_.table(), s, d, 0.02, 0.4); obstacle(m, s, d, 1.05, 1.0, 1.0); }
      { const s = a + 160, d = W(a + 160) - 1.4, m = place(P_.cocoCart(), s, d, 0.02, Math.PI / 2); obstacle(m, s, d, 0.72, 1.1, 1.5); }
      for (const s of [a + 120, a + 340]) { const m = place(P_.cone(), s, 0.5, 0.02); obstacle(m, s, 0.5, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); const m2 = place(P_.cone(), s + 1.5, -1.6, 0.02); obstacle(m2, s + 1.5, -1.6, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); }
      bunting(a + 40, b - 10, 22); for (let s = a + 10; s < b; s += 26) place(P_.lamp(), s, W(s) + 3.6, 0.17, -Math.PI / 2); }
    // Botafogo: towers with balconies, palms, a bus at its stop, roadworks
    { const [a, b] = zr[3], cols = ['#f2efe8', '#e8dcc8', '#d8e0e8', '#f0e4d0', '#e0e8e0'];
      for (const sd of [-1, 1]) fRow(a - 6, b + 2, sd, 4.0, {hMin:18, hMax:40});
      for (let s = a + 12; s < b - 6; s += 16) for (const sd of [-1, 1]) { P(s, sd * (W(s) + 2.2), 0.17, _v); const pm = VEG.palm({h:rand(7, 10)}); pm.position.copy(_v); scene.add(pm); }
      for (let s = a + 6; s < b; s += 30) for (const sd of [-1, 1]) place(P_.lamp(), s, sd * (W(s) + 1.0), 0.17, sd < 0 ? Math.PI / 2 : -Math.PI / 2);
      { const s = a + 150; for (let k = 0; k < 2; k++) { const m = place(P_.barrier(), s + k * 0.4, -W(s) + 1.2 + k * 2.0, 0.02); obstacle(m, s + k * 0.4, -W(s) + 1.2 + k * 2.0, 1.0, 0.35, 1.0); } for (let k = 0; k < 4; k++) { const m = place(P_.cone(), s - 6 + k * 1.6, -W(s) + 1.0 + k * 0.9, 0.02); obstacle(m, s - 6 + k * 1.6, -W(s) + 1.0 + k * 0.9, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')}); } }
      { const s = a + 285, m = place(P_.hotdog(), s, 1.4, 0.02, Math.PI / 2); obstacle(m, s, 1.4, 0.9, 0.6, 1.4); }
      walkers(a, b, 7);
      place(P_.newsstand(), a + 110, -(W(a + 110) + 2.4), 0.17, Math.PI / 2); place(P_.newsstand(), a + 260, W(a + 260) + 2.4, 0.17, -Math.PI / 2); }
    // the Túnel Novo: tiled walls, a lit ceiling, speed pads, a broken-down car
    { const [a, b] = zr[4], t0 = a + 2, t1 = b - 2, wm = stdMat({map:TEX.tiles, roughness:0.4, side:THREE.DoubleSide}), cm = toon(0x4a4a4c, {roughness:0.9, side:THREE.DoubleSide}), H = 6.2;
      // the bore: tiled walls (a dark dado, a yellow band, pale tiles) up to the springing line, a pale vault over the road, lamps in two lines along it
      const AY = 3.6, NA = 20, lin = canvasTex(256, 128, (q, w, h) => { q.fillStyle = '#d8d4ca'; q.fillRect(0, 0, w, h); for (let x = w * 0.3; x < w; x += 16) for (let y = ((x / 16) % 2) * 8; y < h; y += 32) { q.fillStyle = pick(['#e2ded4', '#d0ccc2', '#dad6cc']); q.fillRect(x + 1, y + 1, 14, 30); }
          q.fillStyle = 'rgba(40,36,30,.16)'; for (let x = w * 0.3; x < w; x += 16) q.fillRect(x, 0, 1.5, h); q.fillStyle = '#34363a'; q.fillRect(0, 0, w * 0.24, h); q.fillStyle = '#e0b830'; q.fillRect(w * 0.24, 0, w * 0.04, h); noiseOverlay(q, w, h, 0.08, 1); }),
        vault = canvasTex(128, 128, (q, w, h) => { q.fillStyle = '#c8c4bc'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.1, 2); q.fillStyle = 'rgba(60,56,50,.18)'; for (let y = 0; y < h; y += 32) q.fillRect(0, y, w, 1.5); });
      lin.wrapT = vault.wrapS = vault.wrapT = THREE.RepeatWrapping; const linM = stdMat({map:lin, roughness:0.6, side:THREE.DoubleSide}), vaultM = stdMat({map:vault, roughness:0.85, side:THREE.DoubleSide});
      for (const sd of [-1, 1]) ribbon(t0, t1, s => [sd * W(s), sd * W(s), 0, AY], linM, {uA:0, uB:1, tile:4, step:2});
      for (let k = 0; k < NA; k++) { const a0 = Math.PI * k / NA, a1 = Math.PI * (k + 1) / NA; ribbon(t0, t1, s => { const r = W(s); return [r * Math.cos(a0), r * Math.cos(a1), AY + r * Math.sin(a0), AY + r * Math.sin(a1)]; }, vaultM, {uA:k / NA * 3, uB:(k + 1) / NA * 3, tile:6, step:2}); }
      const top = AY + W(t0); ribbon(t0, t1, s => [-W(s) - 8, W(s) + 8, AY + W(s) + 1.2, AY + W(s) + 1.2], toon(0x3e5a30), {step:4});   // the earth and grass over the vault, out to the hill on both sides
      const lamp = stdMat({color:0xfff0c8, emissive:0xffe0a0, emissiveIntensity:1.5}); for (let s = t0 + 3; s < t1; s += 6) for (const sd of [-1, 1]) { const m = new THREE.Mesh(CG.box, lamp); const r = W(s), an = Math.PI / 2 + sd * 0.5; place(m, s, r * 0.97 * Math.cos(an), AY + r * 0.97 * Math.sin(an)); m.scale.set(0.42, 0.1, 2.6); m.rotation.z = -sd * 0.5; m.castShadow = false; }
      for (let s = t0 + 4; s < t1; s += 9) for (const sd of [-1, 1]) { const st = new THREE.Mesh(CG.box, stdMat({color:0xff8a20, emissive:0xff7a10, emissiveIntensity:1.1})); place(st, s, sd * (W(s) - 0.04), 0.95); st.scale.set(0.06, 0.12, 0.2); st.castShadow = false; }
      // the portals: a stone-clad face with the arch cut out, a concrete arch ring standing proud of it, the tunnel's name, shrubs and creepers along the top
      const X = stTex(), stoneM = stdMat({map:texd(X.stone, 1, 1), roughness:0.9}); stoneM.map.repeat.set(1 / 6, 1 / 6); const ringM = toon(0xd8d4cc, {roughness:0.8});
      const portal = (s, fwd) => { const g = new THREE.Group(); place(g, s, 0, 0); const r = W(s), HW = r + 26, HT = top + 4.6;
        const sh = new THREE.Shape(); sh.moveTo(-HW, -1.2); sh.lineTo(HW, -1.2); sh.lineTo(HW, HT - 3); sh.lineTo(HW - 5, HT); sh.lineTo(-HW + 5, HT); sh.lineTo(-HW, HT - 3); sh.lineTo(-HW, -1.2);
        const hole = new THREE.Path(); hole.moveTo(-r, -1.2); hole.lineTo(r, -1.2); hole.lineTo(r, AY); hole.absarc(0, AY, r, 0, Math.PI, false); hole.lineTo(-r, -1.2); sh.holes.push(hole);
        const face = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth:2.4, bevelEnabled:false, curveSegments:28}), stoneM); face.position.z = fwd < 0 ? 0 : -2.4; face.castShadow = face.receiveShadow = true; g.add(face);
        mesh(CG.box, ringM, g, 0, HT + 0.2, fwd * -1.2).scale.set(2 * HW - 10, 0.4, 3.0);
        const ring = new THREE.Shape(); ring.absarc(0, AY, r + 0.9, Math.PI, 0, true); ring.lineTo(r, AY); ring.absarc(0, AY, r, 0, Math.PI, false); ring.lineTo(-r - 0.9, AY);
        const rm = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, {depth:0.5, bevelEnabled:false, curveSegments:28}), ringM); rm.position.z = fwd < 0 ? -0.5 : 0; rm.castShadow = true; g.add(rm);
        for (const x of [-r - 0.45, r + 0.45]) { const pl = mesh(CG.box, ringM, g, x, (AY - 1.2) / 2, fwd * 0.25); pl.scale.set(0.9, AY + 1.2, 0.5); }
        const nm = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('TÚNEL NOVO', {w:420, h:60, bg:'#a49c90', color:'#2a2622', size:40}), roughness:0.8})); nm.position.set(0, top + 1.9, fwd * 0.03 + (fwd < 0 ? 0 : 0)); nm.position.z = fwd < 0 ? -0.03 : 0.03; nm.rotation.y = fwd > 0 ? 0 : Math.PI; g.add(nm);
        const GP = new THREE.Group(); for (let i = 0; i < 16; i++) { const b = VEG.bush({r:rand(1.3, 2.3), lobes:5, sprigs:8, color:pick([0x5e8a3c, 0x4e7a32, 0x6e9a44])}); b.position.set(rand(-HW + 5, HW - 5), HT + rand(-0.4, 0.3), fwd * -rand(0.8, 3.5)); GP.add(b); }
        g.add(GP); g.updateMatrixWorld(true); bake(GP); };
      portal(t0, -1); portal(t1, 1);
      const padT = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(180,90,255,.9)'; for (const y of [8, 30]) { g.beginPath(); g.moveTo(6, y + 22); g.lineTo(32, y); g.lineTo(58, y + 22); g.lineTo(46, y + 22); g.lineTo(32, y + 10); g.lineTo(18, y + 22); g.fill(); } });
      const pm = new THREE.MeshBasicMaterial({map:padT, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-3}); for (const [s, d] of [[a + 40, 0], [a + 95, -2.5], [a + 150, 2.5], [a + 195, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 3.2).rotateX(-Math.PI / 2), pm); place(m, s, d, 0.05); R.pads.push({s, d, w:2.6, len:1.6}); R.anim.push((dt, t) => { m.material.opacity = 0.65 + Math.sin(t * 8) * 0.3; }); }
    }
    // Copacabana: the wavy promenade, kiosks, umbrellas on the sand, the sea, the crowd at the finish
    { const [a, b] = zr[5], cols = ['#f2efe8', '#e8dcc8', '#f0e4d0', '#e8e0f0', '#dfeef0'];
      fRow(a + 2, C.FIN + 340, -1, 4 + 11 + 5 + 1, {hMin:26, hMax:48});
      const PB = {}, pbin = s => { const k = Math.floor(s / 200); if (!PB[k]) { PB[k] = new THREE.Group(); scene.add(PB[k]); } return PB[k]; };
      for (let s = a + 10; s < b; s += 18) { P(s, -(W(s) + 2.0), 0.17, _v); const pm = VEG.palm({h:rand(8, 11)}); pm.position.copy(_v); pbin(s).add(pm); } for (const k in PB) bake(PB[k]);
      for (let s = a + 30; s < b; s += 55) { place(P_.kiosk(), s, W(s) + 9.5, 0.06, Math.PI / 2); for (let k = 0; k < 3; k++) place(P_.table(), s + (k - 1) * 2.6, W(s) + 5.4, 0.17, rand(0, 2)); }
      const umb = [[0xd8303a, 0xffffff], [0xf2b820, 0xffffff], [0x2470c0, 0xffffff], [0xe86a1c, 0xfff2dc], [0x2a8f56, 0xffffff], [0x7a3fa0, 0xf2c030]], PL = {}, put = (k, f, v, l, far) => { (PL[k] || (PL[k] = {f, l, far, list:[]})).list.push(v); };   // striped parasols with folding chairs, loungers, cool boxes and towels round them: instanced, detailed near the road, light farther off
      for (let i = 0; i < 170; i++) { const s = rand(a, C.FIN + 520), e = rand(15, 62); P(s, W(s) + e, 0, _v); const L = landAt(_v.x, _v.z); if (L.y < 0.15) continue; const c = pick(umb), c2 = pick(umb), x = _v.x, z = _v.z, h = headAt(s) - Math.PI / 2 + rand(-0.4, 0.4), at2 = (u, w) => [x + Math.cos(h) * u + Math.sin(h) * w, L.y, z - Math.sin(h) * u + Math.cos(h) * w];
        put('p' + c, () => OBJ.beach(c[0], c[1], 0.1), [x, L.y, z, rand(0, 6), 1.06], () => RPROP.liteParasol(c[0], c[1]), 420); for (const u of [-0.66, 0.66]) { const lo = Math.random() < 0.25, q = at2(u + rand(-0.08, 0.08), 1.2 + rand(-0.1, 0.25)); put((lo ? 'l' : 'c') + c2, () => lo ? OBJ.lounger(c2[0], c2[1]) : OBJ.beachChair(c2[0], c2[1]), [...q, h + rand(-0.25, 0.25), 1], () => RPROP.liteChair(c2[0], c2[1], lo), 210); }
        if (Math.random() < 0.5) put('k', () => OBJ.cooler(0x2470c0), [...at2(0, 0.95), h + rand(-0.5, 0.5), 1], null, 46); if (Math.random() < 0.35) put('t', () => OBJ.towel(0xd8303a, 0xf2b820), [...at2(1.7, 0.6), h + rand(-0.3, 0.3), 1], null, 46); if (Math.random() < 0.14) put('b', () => OBJ.ballB(), [...at2(2.3, -0.4), 0, 1], null, 46); }
      { const sort = RPROP.field(scene, Object.values(PL).map(k => ({geo:k.f(), lite:k.l && k.l(), list:k.list, far:k.far}))); let n = 0; const dir = V(); R.anim.push(() => { if (n++ % 10) return; camera.getWorldDirection(dir); sort(camera.position.x, camera.position.z, dir.x, dir.z); }); }
      for (const s of [a + 58, a + 268, C.FIN + 62]) RPROP.pinStand(scene, ...(() => { P(s, W(s) + 6.6, 0.17, _v); return [_v.x, _v.y, _v.z]; })(), headAt(s) + Math.PI + 0.5, (f, g) => { let n = 0; R.anim.push((dt, t) => { if (R.hero && Math.abs(R.hero.s - s) < 130 && (n++ & 1) === 0) f(dt, t); }); }, 1.15);
      { const s = a + 140; P(s, W(s) + 30, 0, _v); const L = landAt(_v.x, _v.z), m = P_.volley(); m.position.set(_v.x, L.y, _v.z); m.rotation.y = headAt(s); scene.add(m); }
      { const s = a + 210; P(s, W(s) + 48, 0, _v); const L = landAt(_v.x, _v.z), m = P_.posto(); m.position.set(_v.x, L.y, _v.z); m.rotation.y = headAt(s) - Math.PI / 2; scene.add(m); }
      for (let i = 0; i < 6; i++) { const s = a + 40 + i * 55, c = makeChar(bather()); c.keepLod = true; P(s, W(s) + rand(20, 50), 0, _v); const L = landAt(_v.x, _v.z); c.root.position.set(_v.x, L.y, _v.z); c.root.rotation.y = headAt(s) - Math.PI / 2 + rand(-1, 1); scene.add(c.root); c.cheerMode = pick(['cheer', 'bather', 'talk']); R.crowd.push(c); }
      { const s = a + 70; const m = place(P_.cocoCart(), s, -(W(s) - 1.2), 0.02, Math.PI / 2); obstacle(m, s, -(W(s) - 1.2), 0.72, 1.1, 1.5); }
      { const s = a + 175; const m = place(P_.fallen(0xd8302a), s, 1.0, 0.02, 0); m.rotation.z = 1.25; m.position.y += 0.6; obstacle(m, s, 1.0, 1.2, 1.1, 1.2, {say:'⛱️ ' + TX('umbrella')}); }
      { const s = a + 250; for (let k = 0; k < 3; k++) { const m = place(P_.table(), s + k * 1.2, W(s) - 1.0 - k * 1.3, 0.02, k); obstacle(m, s + k * 1.2, W(s) - 1.0 - k * 1.3, 1.0, 1.0, 1.0); } }
      walkers(a, C.FIN - 140, 8);
      // the finish: no arch, no barriers — just a line sprayed on the asphalt by the riders themselves
      chalkLine(C.FIN, 'CHEGADA', 0xf2f2f2); }
    chalkLine(START_S, 'LARGADA', 0xf2d040);
  }
  // ---------------- vehicles standing in the street: the course through the town is a slalom between a badly parked car, a van being unloaded, a bus at its stop, a bump in the tunnel. Each scene has its reason, its warning
  // (hazard lights, triangle, cones, people) and always a way through; three of them stand behind a ramp, to be jumped. [zone, metres into it, d (from the centre, or 'L'/'R' + metres in from the kerb), type, colour, turn, options]
  const DIM = {sedan:[1.02, 2.3, 1.25], suv:[1.06, 2.42, 1.4], taxiRio:[1.02, 2.3, 1.3], pickup:[1.1, 2.9, 1.4], bus:[1.42, 5.8, 3.1], truck:[1.32, 4.1, 3.0], scooter:[0.45, 0.95, 1.0]};
  const PARK = [
    [2, 30, 'L0.95', 'sedan', 0x2b4a8a, 0.05], [2, 52, 'L0.9', 'suv', 0xe8e6e0, 0.02], [2, 128, 'R1.25', 'pickup', 0xb5161e, 0, {haz:1, load:'fruit', who:['worker', 'talk', 2.6, -1.3]}], [2, 186, 'L1.35', 'suv', 0x26282c, 0, {haz:1}], [2, 212, 'R0.8', 'scooter', 0xd8302a, 0.5], [2, 213.4, 'R0.8', 'scooter', 0x1f8a4c, 0.5], [2, 214.8, 'R0.8', 'scooter', 0xf0b81c, 0.5],
    [2, 262, 'R1.35', 'taxiRio', 0xf2c400, 0, {haz:1, who:['retiree', 'phone', -3.4, 0.9]}], [2, 322, 'L1.5', 'pickup', 0xf0eee6, 0.1, {haz:1, load:'coco'}], [2, 352, 'R1.3', 'sedan', 0x8a1c1c, -0.04], [2, 403.1, -2.6, 'sedan', 0xd8d8d8, 0.06, {tri:1, haz:1, jump:1}], [2, 446, 'R0.95', 'suv', 0x2a6a4a, 0],
    [3, 24, 'L1.1', 'sedan', 0x6a6a6a, 0], [3, 31, 'L1.1', 'suv', 0x1f3d6a, 0], [3, 38, 'L1.1', 'taxiRio', 0xf2c400, 0], [3, 52, 'L3.6', 'truck', 0xf4f2ec, 0, {haz:1, cones:1, gear:1, who:['worker', 'hold', -5.6, -1.2]}], [3, 82, 'R1.6', 'bus', 0x1d6ab8, 0, {haz:'R'}], [3, 117.9, 0, 'sedan', 0xc8c4bc, 0.05, {tri:1, haz:1, jump:1, who:['uni', 'phone', 0.4, 2.0]}],
    [3, 180, 'R1.2', 'taxiRio', 0xf2c400, 0], [3, 187, 'R1.2', 'taxiRio', 0xf2c400, 0], [3, 194, 'R1.2', 'taxiRio', 0xf2c400, 0], [3, 205, 'R3.7', 'taxiRio', 0xf2c400, -0.12, {haz:1}], [3, 232, 'L1.3', 'pickup', 0x4d5257, 0, {haz:1, load:'fruit'}], [3, 310, 'L1.2', 'suv', 0xd8d8d8, 0],
    [4, 66, 'R2.0', 'suv', 0x2b4a8a, 0.22, {haz:1, tri:1}], [4, 71.4, 'R2.5', 'sedan', 0xd2d2d2, -0.16, {haz:1, who:['worker', 'phone', 0.6, -2.0]}], [4, 126, 'L1.5', 'sedan', 0x8a8a8a, 0, {haz:1, cones:1}],
    [5, 34, 'R1.6', 'bus', 0xe8a400, 0, {haz:'R'}], [5, 96, 'R1.2', 'pickup', 0x1f9aa8, 0, {haz:1, load:'boards'}], [5, 142, 'L0.8', 'scooter', 0xd8302a, 0.6], [5, 143.4, 'L0.8', 'scooter', 0xf4f2ec, 0.6], [5, 144.8, 'L0.8', 'scooter', 0x1d5fa8, 0.6], [5, 146.2, 'L0.8', 'scooter', 0x1f8a4c, 0.6], [5, 205, 'L1.4', 'sedan', 0x2a6a4a, 0, {haz:1}], [5, 226, 'L3.9', 'truck', 0x1d8a5a, 0, {haz:1, cones:1, gear:1}],
    [5, 307.9, 2.4, 'taxiRio', 0xf2c400, 0.05, {tri:1, haz:1, jump:1}], [5, 348, 'L1.2', 'suv', 0x26282c, 0], [5, 372, 'R3.2', 'sedan', 0xe6dcc8, -0.1, {haz:1, tri:1}]];
  function parked() {
    const V2 = [], soft = (m, s, d) => obstacle(m, s, d, 0.3, 0.3, 0.6, {soft:true, say:'🚧 ' + TX('cone')});
    for (const [z, f, dd, type, col, turn, o = {}] of PARK) { const s = C.zr[z][0] + f, W = widthAt(s) / 2, d = typeof dd === 'number' ? dd : dd[0] === 'L' ? -W + +dd.slice(1) : W - +dd.slice(1), [r, len, h] = DIM[type], car = makeVehicle(type, col, {region:'rio'}), left = d < 0;
      place(car.g, s, d, 0.02, turn); car.g.rotation.x = Math.atan(gradeAt(s)); const q = obstacle(car.g, s, d, r + Math.abs(turn) * 1.4, len, h, type === 'scooter' ? {} : {heavy:true, jump:!!o.jump, car}); if (o.haz && car.indicate) car.indicate(o.haz === 1 ? 'H' : o.haz); V2.push({g:car.g, s, car, haz:!!o.haz}); const at2 = (m, ds, off, yo, ry) => place(m, s + ds, d + off, yo, ry);
      if (o.tri) { const m = at2(P_.triangle(), -len - 7, 0, 0.02, Math.PI); m.scale.setScalar(1.5); if (!o.jump) soft(m, s - len - 7, d); else m.position.y += 0; if (o.jump) { m.visible = true; place(m, s - len - 7.6, d + (left ? 2.3 : -2.3), 0.02, Math.PI); soft(m, s - len - 7.6, d + (left ? 2.3 : -2.3)); } }
      if (o.cones) for (let k = 0; k < 4; k++) { const cs = s - len - 1.4 - k * 2.0, cd = d + (left ? 1 : -1) * (r - 0.15 - k * 0.62), m = place(P_.cone(), cs, cd, 0.02, k); soft(m, cs, cd); }
      if (o.gear) { at2(P_.handTruck(), -len - 0.9, left ? -1.0 : 1.0, 0.02, 0.4); at2(P_.fruit(), -1.5, left ? -r - 1.0 : r + 1.0, 0.1, Math.PI / 2); }
      if (o.load) { const G = new THREE.Group(); car.g.add(G); G.position.set(0, 0.86, -1.75); if (o.load === 'fruit') { const m = P_.fruit(); m.rotation.y = Math.PI / 2; m.scale.setScalar(0.72); m.position.y = -0.02; G.add(m); } else if (o.load === 'coco') { KIT.put(COCOS(), G, 0, 0, 0); } else [[0xf4f2ea, 0xd8303a], [0x8ad0d8, 0xffffff], [0xf6d868, 0x1f7a8a]].forEach(([a, b], i) => { const m = new THREE.Mesh(OBJ.board(a, b), KIT.mat()); m.castShadow = true; m.rotation.set(-1.24, 0, 0); m.position.set(-0.45 + i * 0.45, 0.3, 0.75); G.add(m); }); }
      if (o.who) { const [kind, mode, ds, off] = o.who, c = makeChar(outfit(kind)); c.keepLod = true; P(s + ds, d + off, Math.abs(d + off) > W ? 0.17 : 0.02, c.root.position); c.root.rotation.y = headAt(s) + (left ? -1.2 : 1.2) + (mode === 'phone' ? 0.6 : 0); scene.add(c.root); c.cheerMode = mode; R.crowd.push(c); } }
    let n = 0; R.anim.push(dt => { const hs = R.hero ? R.hero.s : 0; if (n++ % 8 === 0) for (const v of V2) v.g.visible = hs > v.s - 230 && hs < v.s + (R.mode === 'finish' ? 200 : 60); for (const v of V2) if (v.haz && v.g.visible && v.car.tick) v.car.tick(dt); });   // only what is near is drawn
    // the ice-cream man and another hot-dog cart by the promenade
    { const [a] = C.zr[5]; for (const [f, k, d0] of [[186, 'iceTrike', 2.0], [282, 'iceTrike', 2.4], [330, 'hotdog', 2.2]]) { const s = a + f, d = widthAt(s) / 2 + d0; place(P_[k](), s, d, 0.17, Math.PI / 2 + 0.2); } } }
  const COCOS = () => KIT.geo('dh_cocos', b => { KIT.seed(8); b.mat('wax', 0.5); for (let l = 0; l < 3; l++) for (let i = 0; i < 6 - l; i++) for (let j = 0; j < 8 - l; j++) b.sph(0.115, (i - (5 - l) / 2) * 0.235 + KIT.rr(-0.02, 0.02), 0.1 + l * 0.17, (j - (7 - l) / 2) * 0.235 + KIT.rr(-0.02, 0.02), [0x4f8f2c, 0x5f9e34, 0x74ab3c, 0x458428][(i * 3 + j + l) % 4], 1, 1.12, 1, 9, 7); return b.mat(); });
  // ---------------- start and finish: aluminium truss gantries with LED boards, start lights, a race clock, pop-up tents, feather flags, a podium at the finish
  const TRS = {};
  function trussGeo(len, sz) { const k = len.toFixed(1) + '_' + sz; if (TRS[k]) return TRS[k]; const b = PROP.B(), c = 0xd8dce0, r = sz * 0.07, hs = sz / 2, n = Math.max(1, Math.round(len / sz)), up = V(0, 1, 0), dir = V(), mid = V();
    const bar = (p, q, rr) => { dir.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); const l = dir.length(); const g = new THREE.CylinderGeometry(rr, rr, l, 6, 1, true); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, dir.normalize()))); mid.set((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2); g.translate(mid.x, mid.y, mid.z); b.add(g, c); };
    const C4 = [[-hs, -hs], [hs, -hs], [hs, hs], [-hs, hs]];
    for (const [x, z] of C4) bar([x, 0, z], [x, len, z], r);
    for (let i = 0; i <= n; i++) { const y = i * len / n; for (let j = 0; j < 4; j++) { const A = C4[j], B2 = C4[(j + 1) % 4]; bar([A[0], y, A[1]], [B2[0], y, B2[1]], r * 0.6); } }
    for (let i = 0; i < n; i++) { const y0 = i * len / n, y1 = (i + 1) * len / n; for (let j = 0; j < 4; j++) { const A = C4[j], B2 = C4[(j + 1) % 4], f = (i + j) % 2; bar([A[0], f ? y0 : y1, A[1]], [B2[0], f ? y1 : y0, B2[1]], r * 0.55); } }
    return (TRS[k] = b.build()); }
  const ALU = () => { const m = stdMat({vertexColors:true, metalness:0.85, roughness:0.28}); const env = vxEnv(); if (env) { m.envMap = env; m.envMapIntensity = 0.9; } return m; };
  function ledBoard(text, w, h, bg, fg, accent) { const t = canvasTex(1024, Math.round(1024 * h / w), (q, ww, hh) => { const gr = q.createLinearGradient(0, 0, 0, hh); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); q.fillStyle = gr; q.fillRect(0, 0, ww, hh);
      q.fillStyle = accent; q.fillRect(0, 0, ww, hh * 0.08); q.fillRect(0, hh * 0.92, ww, hh * 0.08); q.globalAlpha = 0.08; q.fillStyle = '#fff'; for (let y = 0; y < hh; y += 4) q.fillRect(0, y, ww, 1); q.globalAlpha = 1;
      q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; let fs = hh * 0.56; q.font = `bold ${fs}px Oswald, sans-serif`; while (q.measureText(text).width > ww * 0.92 && fs > 10) { fs -= 2; q.font = `bold ${fs}px Oswald, sans-serif`; } q.shadowColor = fg; q.shadowBlur = 18; q.fillText(text, ww / 2, hh / 2 + 3); });
    return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.55, roughness:0.4})); }
  function featherFlag(g, x, z, col, txt) { const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 4.2, 6), toon(0x9a9a9a, {metalness:0.6})); pole.position.set(x, 2.1, z); g.add(pole);
    const t = canvasTex(64, 256, (q, w, h) => { q.fillStyle = col; q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.save(); q.translate(w / 2 + 6, h / 2); q.rotate(-Math.PI / 2); q.font = 'bold 30px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, -14, 0); q.restore(); q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(0, 0, 6, h); });
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0, 3.4); sh.quadraticCurveTo(0.9, 3.5, 0.95, 2.6); sh.lineTo(0.75, 0.3); sh.lineTo(0, 0); const fg = new THREE.ShapeGeometry(sh, 8), uv = fg.attributes.uv, pp = fg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 0.95, pp.getY(i) / 3.5);
    const f = new THREE.Group(), fb = fg.clone(), ub = fb.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setX(i, 1 - ub.getX(i)); f.add(new THREE.Mesh(fg, new THREE.MeshStandardMaterial({map:t, roughness:0.8})), new THREE.Mesh(fb, new THREE.MeshStandardMaterial({map:t, side:THREE.BackSide, roughness:0.8}))); f.position.set(x, 0.6, z); g.add(f); const ph = Math.random() * 6; R.anim.push((dt, tt) => { f.rotation.y = Math.sin(tt * 1.7 + ph) * 0.35; }); }
  function tent(parent, x, z, ry, col, txt) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; parent.add(g); const leg = toon(0xb8b8b8, {metalness:0.6});
    for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) mesh(CG.cyl, leg, g, a, 0.75, b).scale.set(0.04, 3.1, 0.04);   // the legs reach a little below the ground, for a slope
    const roof = new THREE.Mesh(new THREE.ConeGeometry(2.2, 0.9, 4, 1).rotateY(Math.PI / 4), toon(col, {roughness:0.75})); roof.position.y = 2.75; g.add(roof);
    const val = canvasTex(512, 64, (q, w, h) => { q.fillStyle = '#' + new THREE.Color(col).getHexString(); q.fillRect(0, 0, w, h); q.fillStyle = '#fff'; q.font = 'bold 40px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, w / 2, h / 2 + 2); });
    for (let k = 0; k < 4; k++) { const v = new THREE.Mesh(new THREE.PlaneGeometry(3.05, 0.34), new THREE.MeshStandardMaterial({map:val, side:THREE.DoubleSide})); v.position.set(Math.sin(k * Math.PI / 2) * 1.53, 2.17, Math.cos(k * Math.PI / 2) * 1.53); v.rotation.y = k * Math.PI / 2; g.add(v); }
    const tb = mesh(CG.box, toon(0xf2f2f2), g, 0, 0.74, -0.6); tb.scale.set(1.8, 0.05, 0.7); for (let k = 0; k < 6; k++) mesh(CG.cyl, toon(0x6ab0e0, {roughness:0.2}), g, -0.6 + k * 0.24, 0.88, -0.6).scale.set(0.04, 0.24, 0.04); return g; }
  // an informal line: spray paint across the road with a hand-written word beside it — a challenge between riders, not an official race
  function chalkLine(s, word, col) { const W = widthAt(s) / 2, hex = '#' + new THREE.Color(col).getHexString();
    const t = canvasTex(1024, 64, (q, w, h) => { q.clearRect(0, 0, w, h); q.strokeStyle = hex; q.lineCap = 'round'; for (let k = 0; k < 3; k++) { q.globalAlpha = 0.55 + k * 0.15; q.lineWidth = 9 - k * 2; q.beginPath(); q.moveTo(10, h / 2 + rand(-6, 6)); for (let x = 10; x < w - 10; x += 40) q.lineTo(x, h / 2 + rand(-5, 5)); q.stroke(); }
      q.globalAlpha = 0.25; q.fillStyle = hex; for (let i = 0; i < 260; i++) q.fillRect(rand(0, w), h / 2 + rand(-22, 22), 2, 2); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 2 - 0.6, 1.0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:t, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4})); place(m, s, 0, 0.045);
    const tw = canvasTex(512, 128, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = hex; q.globalAlpha = 0.85; q.font = 'italic bold 88px "Comic Sans MS", "Marker Felt", cursive'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.save(); q.translate(w / 2, h / 2); q.rotate(-0.04); q.fillText(word, 0, 0); q.restore(); });
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:tw, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4})); place(wm, s - 1.6, -W * 0.45, 0.045, Math.PI); }
  function clocks() { if (!R || R.T - (R.clockT || 0) < 0.15) return; R.clockT = R.T; const t = R.hero && R.hero.fin ? R.hero.finT : R.mode === 'race' || R.mode === 'finish' || R.mode === 'lose' ? R.t : 0;
    for (const ck of [R.startClock, R.finClock]) { if (!ck) continue; const c = ck.image, q = c.getContext('2d'); q.fillStyle = '#050505'; q.fillRect(0, 0, c.width, c.height); q.fillStyle = '#ff3a2a'; q.shadowColor = '#ff3a2a'; q.shadowBlur = 10; q.font = 'bold 70px "Courier New", monospace'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(clock(t), c.width / 2, c.height / 2 + 4); q.shadowBlur = 0; ck.needsUpdate = true; } }
  // ---------------- ramps: wooden kickers with stringers, posts, a steel lip and painted chevrons; earth kickers with a log lip in the forest; a granite slab on the summit
  const RAMPT = {};
  function rampTex() { if (RAMPT.ch) return RAMPT; RAMPT.ch = canvasTex(128, 256, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = '#ffd400'; for (const y of [30, 110, 190]) { q.beginPath(); q.moveTo(12, y + 40); q.lineTo(64, y); q.lineTo(116, y + 40); q.lineTo(96, y + 40); q.lineTo(64, y + 16); q.lineTo(32, y + 40); q.fill(); } });
    RAMPT.hz = canvasTex(256, 32, (q, w, h) => { for (let x = -32; x < w + 32; x += 32) { q.fillStyle = '#f2c400'; q.beginPath(); q.moveTo(x, h); q.lineTo(x + 16, 0); q.lineTo(x + 32, 0); q.lineTo(x + 16, h); q.fill(); q.fillStyle = '#151515'; q.beginPath(); q.moveTo(x + 16, h); q.lineTo(x + 32, 0); q.lineTo(x + 48, 0); q.lineTo(x + 32, h); q.fill(); } }); RAMPT.hz.wrapS = THREE.RepeatWrapping; return RAMPT; }
  function rampMesh(z, w, L, h) { const g = new THREE.Group(), T = rampTex();
    if (z === 1) {   // an earth kicker: a curved mound of packed dirt, stones along its flanks, a log as the lip
      const sh = new THREE.Shape(); sh.moveTo(-0.8, 0); sh.quadraticCurveTo(L * 0.55, 0.02, L, h); sh.lineTo(L + 0.6, h - 0.1); sh.quadraticCurveTo(L + 1.4, h * 0.5, L + 1.5, 0); sh.lineTo(-0.8, 0);
      const geo = new THREE.ExtrudeGeometry(sh, {depth:w, bevelEnabled:true, bevelThickness:0.25, bevelSize:0.2, bevelSegments:3, curveSegments:10}); geo.rotateY(-Math.PI / 2); geo.translate(w / 2, 0, 0);
      const m = new THREE.Mesh(geo, stdMat({map:TEX.dirt, roughness:1})); m.castShadow = m.receiveShadow = true; g.add(m);
      const lg = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, w + 0.4, 10).rotateZ(Math.PI / 2), toon(0x5a3a22, {roughness:0.95})); lg.position.set(0, h + 0.02, L - 0.05); lg.castShadow = true; g.add(lg);
      for (let i = 0; i < 8; i++) { const r = P_.rock('rr' + (i % 3)); r.scale.setScalar(rand(0.25, 0.45)); r.position.set((i % 2 ? 1 : -1) * (w / 2 + rand(0.1, 0.5)), 0, rand(-0.5, L + 1)); r.rotation.y = rand(0, 6); g.add(r); }
      return g; }
    const deckM = z === 0 ? stdMat({map:TEX.granite, roughness:0.75}) : stdMat({map:TEX.planks, roughness:0.72}), steel = stdMat({color:0x9aa0a6, metalness:0.8, roughness:0.35}), sl = Math.atan2(h, L), Ld = Math.hypot(L, h);
    const deck = mesh(CG.box, deckM, g, 0, h / 2 - 0.03 * Math.cos(sl), L / 2 + 0.03 * Math.sin(sl)); deck.scale.set(w, 0.06, Ld); deck.rotation.x = -sl; deck.castShadow = deck.receiveShadow = true;
    for (const sd of [-1, 1]) { const ss = new THREE.Shape(); ss.moveTo(0, 0); ss.lineTo(L, h); ss.lineTo(L, 0); ss.lineTo(0, 0); const sg = new THREE.ShapeGeometry(ss), uv = sg.attributes.uv, pp = sg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 1.2, pp.getY(i) / 0.3);
      let mt; if (z === 0) mt = toon(0x8a857c, {side:THREE.DoubleSide}); else { const t = T.hz.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; mt = new THREE.MeshStandardMaterial({map:t, side:THREE.DoubleSide, roughness:0.7}); }
      const sp = new THREE.Mesh(sg, mt); sp.rotation.y = -Math.PI / 2; sp.position.x = sd * (w / 2 + 0.006); g.add(sp);
      if (z !== 0) { const st = mesh(CG.box, toon(0x5a3a22, {roughness:0.9}), g, sd * (w / 2 + 0.05), h / 2 - 0.02, L / 2); st.scale.set(0.08, 0.1, Ld); st.rotation.x = -sl;   // the stringer under the deck edge
        const bol = mesh(CG.cyl, toon(0xe86a10, {roughness:0.6}), g, sd * (w / 2 + 0.25), 0.45, L - 0.1); bol.scale.set(0.07, 0.9, 0.07); const bw = mesh(CG.cyl, toon(0xf6f6f6), g, sd * (w / 2 + 0.25), 0.62, L - 0.1); bw.scale.set(0.075, 0.12, 0.075); } }
    const back = mesh(CG.box, z === 0 ? toon(0x7a756e) : toon(0x6a4a2c), g, 0, h / 2, L - 0.02); back.scale.set(w, h, 0.04);
    const lip = mesh(CG.box, steel, g, 0, h - 0.01, L - 0.07); lip.scale.set(w + 0.04, 0.04, 0.16); lip.castShadow = true;
    const toe = mesh(CG.box, steel, g, 0, 0.012, 0.15); toe.scale.set(w, 0.025, 0.32);
    const chev = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.42, Ld * 0.7), new THREE.MeshBasicMaterial({map:T.ch, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-4})); chev.rotation.x = -Math.PI / 2 - sl; chev.position.set(0, h / 2 + 0.002, L / 2); g.add(chev);
    return g; }
  function walkers(a, b, n) {   // people on the pavements: they stroll along, chat, film the race go by
    for (let i = 0; i < n; i++) { const s = rand(a + 10, b - 10), sd = Math.random() < 0.5 ? -1 : 1, c = makeChar(outfit(pick(['student', 'retiree', 'bather', 'worker', 'business', 'grandma', 'uni']))); c.keepLod = true; scene.add(c.root);
      const o = {s, d:sd * (widthAt(s) / 2 + rand(1.2, 3.2)), v:rand(0.9, 1.4) * (Math.random() < 0.5 ? -1 : 1), watch:Math.random() < 0.4}; c.cheerMode = o.watch ? pick(['cheer', 'phone', 'film']) : 'walk'; R.crowd.push(c);
      R.anim.push((dt) => { if (!o.watch) o.s = cl(o.s + o.v * dt, a, b); P(o.s, o.d, 0.17, c.root.position); c.root.rotation.y = headAt(o.s) + (o.watch ? (o.d > 0 ? -Math.PI / 2 : Math.PI / 2) : o.v > 0 ? 0 : Math.PI); if (o.s <= a || o.s >= b) o.v = -o.v; }); } }
  function bunting(s0, s1, every) { const pos = [], col = [], cs = [0x1d8a3a, 0xf2c400, 0x1d5fa8, 0xf2f2f2].map(lc);
    for (let s = s0; s < s1; s += every) { const A = P(s, -(widthAt(s) / 2 + 4.5), 6.2), B = P(s + 6, widthAt(s) / 2 + 3.6, 5.6); for (let i = 0; i < 22; i++) { const t = i / 22, t2 = (i + 0.6) / 22, sag = (t) => -Math.sin(t * Math.PI) * 1.2;
      const p1 = A.clone().lerp(B, t).add(V(0, sag(t), 0)), p2 = A.clone().lerp(B, t2).add(V(0, sag(t2), 0)), m = p1.clone().lerp(p2, 0.5).add(V(0, -0.45, 0)); pos.push(p1.x, p1.y, p1.z, p2.x, p2.y, p2.z, m.x, m.y, m.z); const c = cs[i % 4]; for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide}))); }
  function sagui(s, sd) {   // marmosets watch the race from the edge of the trail: scenery, never in the riders' way
    const W = widthAt(s) / 2, m = new THREE.Group(), ph0 = P_.sagui(); ph0.scale.setScalar(1.6); m.add(ph0); scene.add(m);
    accLoad('models/sagui.glb', g => { g.scale.setScalar(0.75); m.remove(ph0); m.add(g); });   /* the modelled marmoset (Tripo, baked to 9k triangles) replaces the simple shapes once loaded */
    const d = sd * (W + 1.0); let ph = Math.random() * 6;
    P(s, d, 0, m.position); m.position.y = Math.max(m.position.y, landAt(m.position.x, m.position.z).y); const face = headAt(s) + (sd > 0 ? Math.PI / 2 : -Math.PI / 2), y0 = m.position.y;   /* turned towards the trail */
    R.anim.push((dt) => { ph += dt; m.position.y = y0 + Math.max(0, Math.sin(ph * 2.2)) * 0.05; m.rotation.y = face + Math.sin(ph * 0.7) * 0.5; }); }
  function items() {   // ramps, speed and shield tokens along the course
    const zr = C.zr;
    const ramp = (s, d, w, z) => { const L = 3.2, h = 0.85, m = rampMesh(z, w, L, h); place(m, s, d, 0.01); m.rotation.x = Math.atan(gradeAt(s)); R.ramps.push({s0:s, s1:s + L, d, w, h, k:0.34}); };
    const Z = (z, f) => zr[z][0] + f;
    [[Z(0, 95), 2.5, 3, 0], [Z(0, 200), -2.2, 3, 0], [Z(1, 85), 0, 3, 1], [Z(1, 265), 1.6, 2.8, 1], [Z(1, 420), -1.6, 2.8, 1], [Z(2, 130), 2.6, 3, 2], [Z(2, 395), -2.6, 3, 2], [Z(3, 110), 0, 3.4, 3], [Z(3, 255), 3.2, 3, 3], [Z(5, 120), -3.2, 3.2, 5], [Z(5, 300), 2.4, 3.2, 5]].forEach(q => ramp(...q));
    // over every ramp, high in the air: only a jump reaches it
    ['boost', 'boost', 'boost', 'coco', 'boost', 'mate', 'boost', 'boost', 'shield', 'boost', 'mega'].forEach((k, i) => { const q = R.ramps[i]; if (q) token(k, q.s1 + 5.5, q.d, true); });
    // on the ground: a megaphone where the rivals are close ahead, shields before the trap-dense stretches, coconut water on the slippery dirt, mate on the long flats, açaí on the straights (often beside a hazard)
    [[0, 40, 'mega', 0], [0, 150, 'boost', -0.28], [0, 245, 'shield', 0.22], [1, 30, 'coco', 0.22], [1, 150, 'shield', -0.22], [1, 212, 'boost', 0.3], [1, 345, 'boost', -0.28], [1, 462, 'shield', 0.26], [1, 500, 'mega', 0],
     [2, 22, 'mate', -0.22], [2, 205, 'boost', 0.3], [2, 286, 'shield', -0.26], [2, 332, 'mega', 0], [3, 15, 'mate', 0.26], [3, 195, 'boost', -0.3], [3, 300, 'coco', 0.22], [4, 62, 'mega', 0], [4, 162, 'boost', 0.26],
     [5, 25, 'boost', 0.26], [5, 160, 'shield', -0.26], [5, 212, 'mate', 0.22], [5, 335, 'mega', 0]].forEach(([z, f, k, df]) => { const s = Z(z, f); token(k, s, df * widthAt(s)); }); }
  // ---------------- a trail motorbike for the militiamen
  // the rivals' trail bikes: knobbly tyres on spoked rims with brake discs, a telescopic fork, an air-cooled single with finned barrel and chrome covers, a swept exhaust,
  // a shaped tank with shrouds, a long seat, high fenders, a number plate with the headlight, hand guards, mirrors, a mono-shock and chain, painted in glossy olive with chrome and alloy.
  // The rider's anchors are unchanged: seat (0, 1.02, -0.32), grips (±0.33, 1.12, 0.42), pegs (±0.2, 0.36, -0.1); wheels of radius 0.33 at z 0.7 and -0.65.
  const MOTO = {}; let MOTON = 0;
  function motoWheel() { if (MOTO.wheel) return MOTO.wheel; const R = 0.33, rub = PROP.B(), al = PROP.B(), ch = PROP.B(), M4 = (x, y, z, rx, ry, rz) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));
    rub.add(new THREE.TorusGeometry(R - 0.056, 0.056, 10, 40).rotateY(Math.PI / 2), 0x1b1b1d);
    for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, o = i % 2 ? 0.03 : -0.03; rub.add(new THREE.BoxGeometry(0.034, 0.024, 0.034), 0x222224, M4(o, Math.cos(a) * (R - 0.004), Math.sin(a) * (R - 0.004), a, 0, 0)); rub.add(new THREE.BoxGeometry(0.026, 0.022, 0.03), 0x222224, M4(o > 0 ? -0.052 : 0.052, Math.cos(a) * (R - 0.03), Math.sin(a) * (R - 0.03), a, 0, 0)); }
    al.add(new THREE.TorusGeometry(R - 0.118, 0.013, 6, 40).rotateY(Math.PI / 2), 0x2a2c30); al.add(new THREE.CylinderGeometry(0.045, 0.045, 0.15, 14), 0x9a9ea4, M4(0, 0, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, sd = i % 2 ? 1 : -1, len = R - 0.118 - 0.04, g = new THREE.CylinderGeometry(0.0035, 0.0035, len, 4); g.translate(0, 0.04 + len / 2, 0); ch.add(g, 0xc8ccd0, M4(sd * 0.03, 0, 0, a, 0, sd * 0.06)); }
    ch.add(new THREE.CylinderGeometry(0.115, 0.115, 0.006, 28), 0xa8acb0, M4(0.075, 0, 0, 0, 0, Math.PI / 2)); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; ch.add(new THREE.CylinderGeometry(0.012, 0.012, 0.008, 8), 0x3a3c40, M4(0.075, Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0, 0, Math.PI / 2)); }
    return MOTO.wheel = {rub:rub.build(), al:al.build(), ch:ch.build()}; }
  function motoMats() { if (MOTO.mats) return MOTO.mats; const env = vxEnv(), m = (o) => { const x = stdMat(Object.assign({vertexColors:true}, o)); if (env && o.metalness > 0.1) { x.envMap = env; x.envMapIntensity = o.env || 0.9; } return x; };
    return MOTO.mats = {chrome:m({roughness:0.14, metalness:0.95, env:1.3}), dark:m({roughness:0.45, metalness:0.25}), alloy:m({roughness:0.32, metalness:0.75}), rubber:m({roughness:0.9, metalness:0}), light:stdMat({color:0xfff6dc, emissive:0xfff0c8, emissiveIntensity:1.1, roughness:0.2}), tail:stdMat({color:0xd02018, emissive:0xb01010, emissiveIntensity:0.7, roughness:0.25})}; }
  function motoBike(col) {
    const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const MT = motoMats(), env = vxEnv(), paintM = stdMat({vertexColors:true, roughness:0.26, metalness:0.2}); if (env) { paintM.envMap = env; paintM.envMapIntensity = 0.85; }
    const P2 = PROP.B(), K = PROP.B(), D = PROP.B(), A = PROP.B(), C0 = col, Cd = new THREE.Color(col).multiplyScalar(0.62).getHex(), BLK = 0x1c1d20, FR = 0x26282c;
    const M4 = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
    // painted bodywork: tank, its shrouds, side panels, high fenders, the front plate with the headlight cowl, hand guards
    P2.add(new THREE.SphereGeometry(0.2, 22, 14), C0, M4(0, 0.975, 0.15, -0.05, 0, 0, 0.95, 0.7, 1.55)); for (const x of [-1, 1]) { P2.rbox(0.035, 0.2, 0.32, 0.014, x * 0.175, 0.9, 0.3, Cd, 0, x * 0.18, 0); P2.rbox(0.03, 0.2, 0.36, 0.012, x * 0.165, 0.84, -0.4, C0, 0.12, 0, 0); }
    const fender = (w, d, sag, taper) => { const gq = new THREE.BoxGeometry(w, 0.022, d, 4, 1, 14), q = gq.attributes.position; for (let i = 0; i < q.count; i++) { const u = q.getZ(i) / (d / 2); q.setY(i, q.getY(i) - sag * u * u); q.setX(i, q.getX(i) * (1 - taper * Math.max(0, u))); } gq.computeVertexNormals(); return gq; };   // a shell bent over the wheel, narrowing to its tip
    P2.add(fender(0.2, 0.62, 0.05, 0.35), C0, M4(0, 0.95, -0.86, 0.22, Math.PI, 0)); P2.add(fender(0.165, 0.5, 0.07, 0.45), C0, M4(0, 0.76, 0.76, -0.1)); P2.rbox(0.29, 0.32, 0.05, 0.03, 0, 1.0, 0.66, C0, -0.32);
    for (const x of [-1, 1]) P2.rbox(0.11, 0.05, 0.13, 0.02, x * 0.34, 1.13, 0.5, C0, 0, x * -0.3, 0);
    // dark parts: frame and cradle, subframe, seat, bars, dash, chain, pegs, shock body, plate holder, muffler, kickstand
    D.tube([[0, 1.04, 0.52], [0, 0.82, 0.42], [0, 0.6, 0.3], [0, 0.36, 0.08], [0, 0.36, -0.14], [0, 0.6, -0.2], [0, 0.9, -0.18]], 0.024, FR, 24, 6);
    for (const x of [-1, 1]) { D.tube([[x * 0.06, 1.0, 0.5], [x * 0.1, 0.95, 0.18], [x * 0.1, 0.92, -0.18], [x * 0.09, 0.9, -0.66]], 0.018, FR, 16, 5); D.tube([[x * 0.09, 0.6, -0.2], [x * 0.09, 0.78, -0.46], [x * 0.09, 0.9, -0.66]], 0.014, FR, 10, 5); }
    D.rbox(0.25, 0.08, 0.76, 0.035, 0, 1.0, -0.36, BLK, 0.04); D.rbox(0.27, 0.02, 0.7, 0.01, 0, 0.955, -0.35, 0x34363a, 0.04);
    D.cyl(0.016, 0.016, 0.66, 10, 0, 1.12, 0.42, BLK, 0, 0, Math.PI / 2); D.rbox(0.16, 0.045, 0.05, 0.018, 0, 1.15, 0.43, 0x3a3c40); D.rbox(0.13, 0.07, 0.06, 0.015, 0, 1.13, 0.53, BLK, -0.45);
    D.box(0.018, 0.03, 0.62, -0.13, 0.38, -0.36, 0x2a2a2c, -0.18); D.box(0.022, 0.05, 0.3, -0.14, 0.42, -0.28, FR, -0.18);
    for (const x of [-1, 1]) { D.box(0.12, 0.028, 0.06, x * 0.2, 0.36, -0.1, BLK); D.box(0.03, 0.03, 0.18, x * 0.12, 0.38, -0.04, FR, 0.2); }
    D.cyl(0.03, 0.03, 0.3, 10, 0, 0.66, -0.27, 0x2e3034, -0.5); D.rbox(0.16, 0.12, 0.02, 0.01, 0, 0.84, -1.1, 0xf2f2ee, 0.5); D.box(0.04, 0.16, 0.03, 0, 0.88, -1.06, FR, 0.5);
    D.cyl(0.064, 0.058, 0.46, 16, 0.2, 0.78, -0.5, 0x2a2c30, Math.PI / 2 + 0.3); D.cyl(0.012, 0.01, 0.34, 6, -0.17, 0.24, -0.14, FR, 0.3, 0, 0.95);
    // chrome: fork stanchions, exhaust header and muffler tip, engine covers, tank cap, levers, mirror stalks
    const fB = V(0, 0.33, 0.7), fT = V(0, 1.04, 0.515), fu = fT.clone().sub(fB), fl = fu.length(); fu.normalize(); const fr = -Math.atan2(-fu.z, fu.y);
    for (const x of [-0.09, 0.09]) { const up = fB.clone().addScaledVector(fu, fl * 0.71), lo = fB.clone().addScaledVector(fu, fl * 0.24); K.cyl(0.024, 0.024, fl * 0.58, 12, x, up.y, up.z, 0xd8dce0, fr); D.cyl(0.034, 0.032, fl * 0.48, 12, x, lo.y, lo.z, 0x2e3034, fr); }
    K.tube([[0.05, 0.76, 0.27], [0.1, 0.64, 0.32], [0.16, 0.47, 0.2], [0.19, 0.48, -0.06], [0.2, 0.69, -0.28]], 0.022, 0xd0d4d8, 20, 7);
    { const e = V(0.2, 0.78, -0.5).add(V(0, Math.sin(0.3), -Math.cos(0.3)).multiplyScalar(0.25)); K.cyl(0.03, 0.026, 0.08, 12, e.x, e.y, e.z, 0xd0d4d8, Math.PI / 2 + 0.3); }
    for (const x of [-1, 1]) K.cyl(0.096, 0.096, 0.026, 22, x * 0.137, 0.5, 0.0, 0xd8dce0, 0, 0, Math.PI / 2); K.cyl(0.036, 0.036, 0.016, 14, 0, 1.115, 0.21, 0xd8dce0);
    for (const x of [-1, 1]) { K.box(0.13, 0.012, 0.022, x * 0.25, 1.12, 0.49, 0xc8ccd0, 0, x * 0.25, 0); K.cyl(0.007, 0.007, 0.17, 6, x * 0.27, 1.2, 0.44, 0xc8ccd0, 0, 0, x * -0.4); }
    // alloy: engine cases, the finned barrel leaning forward, triple clamps, swingarm, calipers (gold)
    A.rbox(0.25, 0.27, 0.34, 0.05, 0, 0.52, 0.02, 0x8a8e94); { const dir = V(0, Math.cos(0.35), Math.sin(0.35)), b0 = V(0, 0.63, 0.1); for (let i = 0; i < 7; i++) { const p = b0.clone().addScaledVector(dir, i * 0.026); A.cyl(i % 2 ? 0.1 : 0.112, i % 2 ? 0.1 : 0.112, 0.012, 20, 0, p.y, p.z, 0x9a9ea4, 0.35); }
      const hd = b0.clone().addScaledVector(dir, 0.2); A.rbox(0.2, 0.08, 0.2, 0.025, 0, hd.y, hd.z, 0x6a6e74, 0.35); }
    A.rbox(0.27, 0.04, 0.1, 0.015, 0, fT.y, fT.z, 0x9a9ea4, fr); { const lc2 = fT.clone().addScaledVector(fu, -0.1); A.rbox(0.25, 0.035, 0.09, 0.012, 0, lc2.y, lc2.z, 0x9a9ea4, fr); }
    for (const x of [-1, 1]) { A.rbox(0.035, 0.06, 0.58, 0.012, x * 0.12, 0.39, -0.375, 0x8a8e94, -0.214); A.rbox(0.03, 0.07, 0.09, 0.01, 0.1, x > 0 ? 0.41 : 0.25, x > 0 ? 0.64 : -0.72, 0xc8a030); }   /* calipers on the disc side, gripping the discs */
    // the mono-shock's spring in safety yellow
    { const dir = V(0, Math.cos(0.5), -Math.sin(0.5)).negate(), b0 = V(0, 0.66, -0.27).addScaledVector(dir, 0.12); for (let i = 0; i < 7; i++) { const p = b0.clone().addScaledVector(dir, -i * 0.035); A.add(new THREE.TorusGeometry(0.045, 0.008, 5, 14), 0xe0b818, M4(p.x, p.y, p.z, Math.PI / 2 - 0.5, 0, 0)); } }
    const mk = (b2, mat, cast = true) => { const m = new THREE.Mesh(b2.build(), mat); m.castShadow = cast; m.receiveShadow = true; body.add(m); return m; };
    mk(P2, paintM); mk(K, MT.chrome); mk(D, MT.dark); mk(A, MT.alloy);
    // lights: the headlight in the front plate, the tail light; the front plate's number
    { const hg = new THREE.Group(); hg.position.set(0, 0.925, 0.692); hg.rotation.x = -0.32; hg.scale.setScalar(1.35); body.add(hg); const bz = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 8, 24), MT.chrome); hg.add(bz);
      const rf = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), stdMat({color:0x9aa0a6, metalness:0.9, roughness:0.2})); rf.position.z = -0.006; hg.add(rf); const hl = new THREE.Mesh(new THREE.SphereGeometry(0.058, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), stdMat({color:0xfff2cc, emissive:0xffe8b0, emissiveIntensity:0.55, roughness:0.08, metalness:0.1, transparent:true, opacity:0.92})); hl.rotation.x = Math.PI / 2; hl.scale.y = 0.35; hg.add(hl); const tl = mesh(CG.box, MT.tail, body, 0, 0.98, -1.1); tl.scale.set(0.1, 0.035, 0.03); tl.rotation.x = 0.2;
      const num = ['13', '22', '07', '31'][MOTON++ % 4], nt = canvasTex(128, 96, (q, w, h) => { q.clearRect(0, 0, w, h); q.fillStyle = '#f4f2ea'; q.beginPath(); q.ellipse(w / 2, h / 2, w * 0.46, h * 0.44, 0, 0, 7); q.fill(); q.fillStyle = '#14161a'; q.font = 'bold 64px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(num, w / 2, h / 2 + 3); });
      const np = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.15), new THREE.MeshStandardMaterial({map:nt, transparent:true, roughness:0.5})); np.position.set(0, 1.07, 0.69); np.rotation.x = -0.32; body.add(np);
      for (const x of [-1, 1]) { const mr = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 8), MT.dark); mr.scale.set(1.5, 0.95, 0.4); mr.position.set(x * 0.31, 1.28, 0.44); mr.rotation.y = x * 0.25; body.add(mr); const gl = new THREE.Mesh(new THREE.CircleGeometry(0.036, 16), MT.chrome); gl.scale.set(1.45, 0.9, 1); gl.position.set(x * 0.31, 1.28, 0.425); gl.rotation.y = Math.PI + x * 0.25; body.add(gl); } }
    // the wheels: tyre, rim and hub, spokes and disc, spinning on their axles; the front one steers with the fork
    const W = motoWheel(), wheels = [], front = [];
    for (const z of [0.7, -0.65]) { const pv = new THREE.Group(); pv.position.set(0, 0.33, z); g.add(pv); const w = new THREE.Group(); w.userData.r = 0.33; pv.add(w);
      for (const [geo, mat] of [[W.rub, MT.rubber], [W.al, MT.alloy], [W.ch, MT.chrome]]) { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; w.add(m); } wheels.push(w); if (z > 0) front.push(pv); }
    return {g, body, wheels, front}; }
  // ---------------- life and detail: shopfronts, trees, fishermen, butterflies and birds, kites, traffic, the rally at the finish
  function holdProp(c, obj) {   // a prop in the right hand; once the character's model has loaded it moves onto the model's hand
    c.handR.add(obj); let t = 0; R.anim.push((dt) => { if (obj.userData.done) return; t += dt; if (c.glb) { obj.userData.done = true; try { adoptProp(c, obj, 1); } catch (e) {} } else if (t > 8) obj.userData.done = true; }); }
  function signTex(text, col) { return canvasTex(320, 200, (g, w, h) => { SIGNART.panel(g, w, h, '#fffdf4', {hi:0.1, lo:0.12}); g.strokeStyle = col; g.lineWidth = 14; g.strokeRect(7, 7, w - 14, h - 14);   // a hand-made placard: card, a painted border, the pictogram its words call for, the slogan in marker capitals
    const key = SIGNART.match(text) || 'megaphone'; SIGNART.badge(g, key, w / 2, 50, 32, col); g.fillStyle = '#14161c'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = String(text).split(' '), lines = []; let cur = ''; for (const wd of words) { const t = cur ? cur + ' ' + wd : wd; g.font = 'bold 34px Oswald, sans-serif'; if (g.measureText(t).width > w - 44 && cur) { lines.push(cur); cur = wd; } else cur = t; } lines.push(cur);
    const fs = lines.length > 2 ? 26 : 34; lines.forEach((l, i) => SIGNART.text(g, l, w / 2, 138 + (i - (lines.length - 1) / 2) * (fs + 3), w - 40, fs, {color:'#14161c', shadow:'rgba(0,0,0,.12)'})); }); }
  function placard(c, text, col) { const g = new THREE.Group(), pole = mesh(CG.stick, toon(0x8a6a40), g, 0, -0.62, 0); pole.scale.y = 1.4;
    const bd = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.44), new THREE.MeshBasicMaterial({map:signTex(text, col), side:THREE.DoubleSide})); bd.position.set(0, -1.35, 0); bd.rotation.x = Math.PI; g.add(bd); holdProp(c, g); c.cheerMode = 'flag'; }
  // static plant groups baked into one mesh per material: a garden of VEG plants costs a handful of draw calls instead of hundreds
  function bake(g) { g.updateMatrixWorld(true); const by = new Map(), vm = [];
    g.traverse(o => { if (o.isMesh && o.userData.vm) vm.push(o); if (!o.isMesh || o.isInstancedMesh || o.userData.vm) return; const k = o.material; if (!by.has(k)) by.set(k, []); by.get(k).push(o); });
    for (const [mat, list] of by) { let n = 0; const gs = list.map(o => { const q = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()); q.applyMatrix4(o.matrixWorld); n += q.attributes.position.count; return q; });
      const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2); let off = 0;
      for (const q of gs) { const c = q.attributes.position.count; P2.set(q.attributes.position.array, off * 3); if (q.attributes.normal) N2.set(q.attributes.normal.array, off * 3); if (q.attributes.uv) U2.set(q.attributes.uv.array, off * 2); off += c; q.dispose(); }
      const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P2, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); out.computeBoundingSphere();
      const m = new THREE.Mesh(out, mat); m.castShadow = list.some(o => o.castShadow); m.receiveShadow = true; scene.add(m); }
    for (const o of vm) { o.parent.remove(o); o.matrixWorld.decompose(o.position, o.quaternion, o.scale); scene.add(o); }   // vegetation models stay whole: VM.lodScan instances them (near: detailed, far: light)
    if (g.parent) g.parent.remove(g); }
  // ---------------- a crowd of many people in two instanced meshes (clothes tinted per person, skin tinted per person), swaying and cheering
  function crowdGeo(up) { const cl2 = PROP.B(), sk = PROP.B();
    cl2.cyl(0.17, 0.15, 0.62, 8, 0, 1.18, 0, 0xffffff); cl2.cyl(0.075, 0.07, 0.86, 6, -0.09, 0.43, 0, 0x3a3a4a); cl2.cyl(0.075, 0.07, 0.86, 6, 0.09, 0.43, 0, 0x3a3a4a);
    for (const sd of [-1, 1]) { if (up) cl2.cyl(0.05, 0.05, 0.36, 6, sd * 0.27, 1.62, 0, 0xffffff, 0, 0, sd * -0.35); else cl2.cyl(0.05, 0.05, 0.5, 6, sd * 0.22, 1.2, 0, 0xffffff, 0, 0, sd * 0.12); }
    sk.sph(0.13, 0, 1.66, 0, 0xffffff, 1, 1.1, 1, 10, 8); for (const sd of [-1, 1]) { if (up) sk.sph(0.055, sd * 0.33, 1.84, 0, 0xffffff); else sk.sph(0.05, sd * 0.25, 0.94, 0, 0xffffff); }
    return [cl2.build(), sk.build()]; }
  function crowd(spots, opts = {}) {   // spots: [[x, y, z, facing]]
    const shirts = (opts.colors || [0x1d8a3a, 0xf2c400, 0x1d5fa8, 0xf2f2f2, 0xd8302a, 0xe86a10, 0x2a2a2a, 0x8a3ac8, 0x2ab0a8]).map(lc), skins = [0xf1c9a5, 0xd9a47a, 0xb07a52, 0x8a5634, 0x5e3a22, 0xe8b890].map(lc), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(), ps = V();
    const mat = new THREE.MeshStandardMaterial({vertexColors:true, roughness:0.85});
    for (const up of [0, 1]) { const list = spots.filter((_, i) => opts.calm ? !up : (i % 3 === 0) === !!up); if (!list.length) continue; const [g1, g2] = crowdGeo(up), A = new THREE.InstancedMesh(g1, mat, list.length), B = new THREE.InstancedMesh(g2, mat, list.length);
      const ph = list.map(() => Math.random() * 6), k = list.map(() => rand(0.92, 1.08));
      list.forEach((p, i) => { A.setColorAt(i, pick(shirts)); B.setColorAt(i, pick(skins)); });
      const put = (t) => { list.forEach((p, i) => { const j = up ? Math.abs(Math.sin(t * 5 + ph[i])) * 0.18 : Math.sin(t * 2 + ph[i]) * 0.03; e.set(0, p[3] + Math.sin(t * 0.7 + ph[i]) * 0.15, Math.sin(t * 1.6 + ph[i]) * 0.04); q.setFromEuler(e); M4.compose(ps.set(p[0], p[1] + j, p[2]), q, sc.set(k[i], k[i], k[i])); A.setMatrixAt(i, M4); B.setMatrixAt(i, M4); }); A.instanceMatrix.needsUpdate = B.instanceMatrix.needsUpdate = true; };
      put(0); for (const m of [A, B]) { m.castShadow = !!opts.shadow; m.receiveShadow = true; m.frustumCulled = false; if (m.instanceColor) m.instanceColor.needsUpdate = true; scene.add(m); }
      let acc = 0; R.anim.push((dt, t) => { acc += dt; if (acc < 1 / 20) return; acc = 0; if (camera.position.distanceTo(V(list[0][0], list[0][1], list[0][2])) > 260) return; put(t); }); } }
  // a sign on two posts, or on a wall: a lit board with text
  function board(parent, text, w, h, x, y, z, ry, bg = ['#0e2a5a', '#06183a'], fg = '#ffffff', acc = '#f2c400') { const b = ledBoard(text, w, h, bg, fg, acc); b.position.set(x, y, z); b.rotation.y = ry || 0; parent.add(b); return b; }
  function stall(s, d, ry, col, label) { const g = new THREE.Group(); place(g, s, d, 0.17, ry); tent(g, 0, 0, 0, col, label); return g; }
  // ---------------- the summit behind the start: a paved plaza with the race paddock, a snack bar, a lookout, gardens
  function summit() {
    const W = widthAt(0) / 2, Y0 = yAt(0), trail = texMat(getTex('stone'), 1, 1, {roughness:0.85, color:0xb4aea4}), pave = texMat(getTex('paving'), 1, 1, {roughness:0.85});
    ribbon(-104, 0.5, s => [-W, W, 0.02], trail, {tile:6, step:3});
    // the plaza: an ellipse of stone paving behind the start, with a granite kerb
    { const sh = new THREE.Shape(); for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; const u = SUM.u + Math.cos(a) * SUM.a * 0.6, d = SUM.d + Math.sin(a) * SUM.b * 0.6; P(u, d, 0, _v); i ? sh.lineTo(_v.x, _v.z) : sh.moveTo(_v.x, _v.z); }
      const g = new THREE.ShapeGeometry(sh, 2); g.rotateX(Math.PI / 2); const uv = g.attributes.uv, pp = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 5, pp.getZ(i) / 5);
      const m = new THREE.Mesh(g, Object.assign(pave.clone(), {side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-1})); m.position.y = Y0 + 0.015; m.receiveShadow = true; scene.add(m); }
    const L = (s, d) => { P(s, d, 0, _v); return landAt(_v.x, _v.z).y; }, at = (m, s, d, ry) => { place(m, s, d, 0, ry); m.position.y = L(s, d) + 0.02; return m; };
    // the snack bar and the souvenir shop at the back of the plaza, with tables in the shade
    { const k = at(P_.kiosk(), -66, -16, Math.PI / 2), sg = board(k, 'LANCHONETE · AÇAÍ · MATE', 3.4, 0.5, 0, 3.05, 1.65, 0, ['#c84a10', '#8a2a08'], '#ffffff', '#f2c400');
      for (let i = 0; i < 4; i++) { const s = -60 + (i % 2) * 4, d = -9 - (i >> 1) * 4; at(P_.table(), s, d, rand(0, 2)); const pa = at(P_.parasol([0xd8302a, 0x1d8a3a, 0xf2c400, 0x1d5fa8][i]), s, d, 0); }
      const n = at(P_.newsstand(), -80, -4, Math.PI / 2); board(n, 'LEMBRANÇAS', 2.4, 0.42, 0, 2.7, 1.02, 0, ['#1d6a3a', '#0e3a1e'], '#ffffff', '#f2c400');
      for (let i = 0; i < 5; i++) at(P_.bench(), -40 - i * 9, 9.5, -Math.PI / 2);
      for (let i = 0; i < 6; i++) { const s = -34 - i * 12; at(P_.lamp(), s, i % 2 ? 7.5 : -W - 1.5, i % 2 ? -Math.PI / 2 : Math.PI / 2); }
    }
    // the lookout over the bay on the right rim: a railing following the plateau's edge, coin telescopes, a sign
    { const rim = s => { const u = (s - SUM.u) / SUM.a; return SUM.d + SUM.b * Math.sqrt(Math.max(0, 1 - u * u)) * 0.93; }, rail = toon(0x6a5a48);
      ribbon(-96, -8, s => [rim(s), rim(s) + 0.06, 1.0, 1.08], rail, {step:2}); ribbon(-96, -8, s => [rim(s), rim(s) + 0.06, 0.5, 0.55], rail, {step:2});
      const im = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 1.1, 6), rail, 60); let k = 0; for (let s = -96; s < -8 && k < 60; s += 2) { P(s, rim(s) + 0.03, 0.55, _v); _v.y = L(s, rim(s)) + 0.55; im.setMatrixAt(k++, new THREE.Matrix4().setPosition(_v)); } im.count = k; scene.add(im);
      for (const s of [-30, -52, -74]) { const t = at(prop('tele', () => {}), s, rim(s) - 0.7, -Math.PI / 2); }
      const sg = place(P_.sign(), -42, rim(-42) - 1.2, 0, -Math.PI / 2); sg.position.y = L(-42, rim(-42) - 1.2); const tx = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#2a5a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 26px Oswald, sans-serif'; g.textAlign = 'center'; g.fillText('BAÍA DE GUANABARA', w / 2, 42); g.font = '20px Inter, sans-serif'; g.fillText('MIRANTE · 396 m', w / 2, 76); });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.05), new THREE.MeshBasicMaterial({map:tx})); sp.position.set(0, 2.2, 0.05); sg.add(sp); }
    // gardens: palms, flowering shrubs and trees round the plaza, planters along the trail
    const GD = new THREE.Group();
    for (let i = 0; i < 34; i++) { const a = i / 34 * Math.PI * 2 + rand(-0.06, 0.06), rr = rand(0.66, 0.8), s = SUM.u + Math.cos(a) * SUM.a * rr, d = SUM.d + Math.sin(a) * SUM.b * rr; if (s > -6 || Math.abs(d) < W + 2.5) continue;
      P(s, d, 0, _v); const y = L(s, d), open = s > -110 && Math.abs(d) < W + 16; let r = Math.random(), t; if (open && r < 0.75) r = 0.3 + r * 0.4;   // nothing tall in front of the start: the riders, the trail and the view stay clear
      if (r < 0.3) t = VEG.palm({h:rand(6, 9), kind:Math.random() < 0.5 ? 'coco' : 'acai'}); else if (r < 0.6) t = VEG.bush({r:rand(0.8, 1.4), color:pick([0x6a9a4a, 0x7aa85a]), flowers:[pick([0xe84a7a, 0xf2c400, 0xd8301a, 0xffffff])]});
      else if (r < 0.75) t = VEG.tree({h:rand(5, 7), r:rand(2, 2.8), color:pick([0x5a8a3a, 0x6a9a3e])}); else { t = new THREE.Group(); VEG.rosette({into:t, kind:'broad', len:rand(1.1, 1.7), up:true, flower:Math.random() < 0.7}); }
      t.position.set(_v.x, y, _v.z); t.rotation.y = Math.random() * 6; GD.add(t); }
    for (let s = -100; s < -4; s += 8) for (const sd of [-1, 1]) { if (s > -30 && s < 4) continue; const d = sd * (W + 0.9); const p = VEG.pot({kind:Math.random() < 0.5 ? 'flowers' : 'fern', s:0.9, pot:0x8a857c}); P(s, d, 0, _v); p.position.set(_v.x, L(s, d), _v.z); GD.add(p); }
    scene.add(GD); bake(GD);
  }
  // all the bather models in turn, so the beach shows every one of them: [female, variant]
  const BATHERS = [[1, 1], [0, 1], [1, 2], [0, 2], [1, 3]]; let BI = 0;
  const bather = () => { const [f, v] = BATHERS[BI++ % BATHERS.length], o = outfit('bather', !!f); o.variant = v; return o; };
  // ---------------- Copacabana's beach-goers: on the promenade and on the sand (none gathered at the finish line)
  function beach() {
    const [a, b] = C.zr[5], fin = C.FIN, W = s => widthAt(s) / 2, free = s => Math.abs(s - fin) > 35;
    const ground = (s, d) => { P(s, d, 0, _v); return [_v.x, landAt(_v.x, _v.z).y, _v.z]; };
    const person = (mode, s, d, face) => { const c = makeChar(bather()); c.keepLod = true; const [x, y, z] = ground(s, d); c.root.position.set(x, Math.max(y, 0.02), z); c.root.rotation.y = face; scene.add(c.root); c.cheerMode = mode; R.crowd.push(c); return c; };
    const ball = (col) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), toon(col, {roughness:0.4})); m.castShadow = true; scene.add(m); return m; };
    // on the sand: chatting under the umbrellas, stretching, looking at the sea, taking photos
    for (let i = 0; i < 12; i++) { const s = rand(a + 20, fin + 420); if (!free(s)) continue; const d = W(s) + rand(14, 46); person(pick(['talk', 'idle', 'stretch', 'look', 'selfie', 'phone', 'talk']), s, d, headAt(s) + rand(-Math.PI, Math.PI)); }
    // along the water's edge: people walking up and down the shore
    for (let i = 0; i < 6; i++) { const c = person('walk', a + 60 + i * 90, W(a) + rand(58, 66), 0), o = {s:a + 60 + i * 90, d:W(a) + rand(58, 66), v:rand(0.8, 1.2) * (i % 2 ? 1 : -1)};
      R.anim.push(dt => { o.s += o.v * dt; if (o.s < a + 20 || o.s > fin + 500) o.v = -o.v; const [x, y, z] = ground(o.s, o.d); c.root.position.set(x, Math.max(y, -0.1), z); c.root.rotation.y = headAt(o.s) + (o.v > 0 ? 0 : Math.PI); }); }
    // altinha: a ring of friends keeping a ball in the air
    for (const s0 of [a + 95, fin + 150]) { const d0 = W(s0) + 34, n = 4, cs = []; for (let k = 0; k < n; k++) { const an = k / n * Math.PI * 2; cs.push(person('kick', s0 + Math.cos(an) * 2.2, d0 + Math.sin(an) * 2.2, 0)); }
      const [cx, cy, cz] = ground(s0, d0); cs.forEach(c => { c.root.rotation.y = Math.atan2(cx - c.root.position.x, cz - c.root.position.z); }); const bl = ball(0xf2f2f2);
      R.anim.push((dt, t) => { const k = (t * 0.8) % n | 0, f = (t * 0.8) % 1, A = cs[k].root.position, B = cs[(k + 2) % n].root.position; bl.position.set(mix(A.x, B.x, f), cy + 0.4 + Math.sin(f * Math.PI) * 3.2, mix(A.z, B.z, f)); }); }
    // frescobol: pairs hitting a little ball back and forth near the water
    for (const s0 of [a + 190, a + 300, fin + 260]) { const d0 = W(s0) + 52, A = person('play', s0 - 3.5, d0, 0), B = person('play', s0 + 3.5, d0, 0); A.root.rotation.y = headAt(s0); B.root.rotation.y = headAt(s0) + Math.PI; const bl = ball(0x1a1a1a); bl.scale.setScalar(0.5);
      R.anim.push((dt, t) => { const f = (Math.sin(t * 2.6) + 1) / 2, p = A.root.position, q = B.root.position; bl.position.set(mix(p.x, q.x, f), p.y + 1.2 + Math.sin(f * Math.PI) * 0.6, mix(p.z, q.z, f)); }); }
    // on the promenade: joggers and strollers (both ways), kept off the finish line
    for (let i = 0; i < 10; i++) { const run = i % 3 === 0, s1 = rand(a + 20, fin + 400), o = {s:free(s1) ? s1 : s1 + 80, d:W(a) + rand(1.6, 6.2), v:(run ? rand(2.6, 3.4) : rand(0.9, 1.3)) * (Math.random() < 0.5 ? -1 : 1)}, c = person(run ? 'run' : 'walk', o.s, o.d, 0);
      R.anim.push(dt => { o.s += o.v * dt; if (o.s < a + 10 || o.s > fin + 520 || !free(o.s)) { o.s -= o.v * dt; o.v = -o.v; } const [x, y, z] = ground(o.s, o.d); c.root.position.set(x, yAt(o.s) + 0.17, z); c.root.rotation.y = headAt(o.s) + (o.v > 0 ? 0 : Math.PI); }); }
    // the busy beach farther off: bathers standing, chatting, looking at the sea, in the shallows — all real bather models
    for (let i = 0; i < 44; i++) { const s = rand(a + 10, fin + 560), d = W(s) + rand(18, 72); if (!free(s) && d < W(s) + 30) continue; const c = person(pick(['idle', 'talk', 'look', 'stretch', 'talk', 'idle', 'selfie']), s, d, headAt(s) + rand(-Math.PI, Math.PI));
      if (d > W(s) + 62) c.root.position.y = Math.max(c.root.position.y, -0.25); }
  }
  // ---------------- the city carries on: lighter blocks of flats (one mesh) along the avenue past the finish, and the streets of blocks behind the seafront row
  function cityOn() {
    const [a, b] = C.zr[5], W = s => widthAt(s) / 2;
    const tex = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 1);
      for (let f = 0; f < 2; f++) for (let i = 0; i < 2; i++) { const x = 16 + i * 128, y = 22 + f * 128; g.fillStyle = '#3a4652'; g.fillRect(x, y, 96, 70); g.fillStyle = 'rgba(190,215,230,.45)'; g.fillRect(x + 4, y + 4, 40, 26);
        g.fillStyle = 'rgba(240,238,232,.9)'; g.fillRect(x, y + 10, 96, 6); g.fillStyle = '#f4f2ec'; g.fillRect(x - 10, y + 70, 116, 12); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 10, y + 82, 116, 4);
        g.fillStyle = '#e8e6e0'; for (let k = 0; k < 12; k++) g.fillRect(x - 8 + k * 9.5, y + 50, 2, 20); g.fillRect(x - 10, y + 48, 116, 3); } });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; const T6 = 6;   // one tile: two bays by two floors, 6 m by 6 m
    const P3 = [], N3 = [], U3 = [], C3 = [], cols = [0xefe8da, 0xecd5c3, 0xd9e2ea, 0xefe0b8, 0xe4dcea, 0xd5e8db, 0xf4f1ea, 0xe8dcc8].map(lc), roofC = lc(0x9a948a);
    const quad = (A, B, Cc, D, n, u0, u1, v0, v1, c) => { for (const [p, u, v] of [[A, u0, v0], [B, u1, v0], [Cc, u1, v1], [A, u0, v0], [Cc, u1, v1], [D, u0, v1]]) { P3.push(p.x, p.y, p.z); N3.push(n.x, n.y, n.z); U3.push(u, v); C3.push(c.r, c.g, c.b); } };
    const block = (s, w, e, dep, h) => { const y0 = yAt(s) + 0.1, f0 = P(s - w / 2, -(W(s) + e), 0, V()), f1 = P(s + w / 2, -(W(s) + e), 0, V()), b0 = P(s - w / 2, -(W(s) + e + dep), 0, V()), b1 = P(s + w / 2, -(W(s) + e + dep), 0, V());
      for (const p of [f0, f1, b0, b1]) p.y = y0; const up = p => p.clone().setY(y0 + h), c = pick(cols), nF = f1.clone().sub(f0).cross(V(0, 1, 0)).normalize().negate(), nS = f1.clone().sub(f0).normalize(), uw = w / T6, ud = dep / T6, vh = h / T6;
      quad(f1, f0, up(f0), up(f1), nF, 0, uw, 0, vh, c); quad(b0, b1, up(b1), up(b0), nF.clone().negate(), 0, uw, 0, vh, c);
      quad(f0, b0, up(b0), up(f0), nS.clone().negate(), 0, ud, 0, vh, c); quad(b1, f1, up(f1), up(b1), nS, 0, ud, 0, vh, c);
      quad(up(f0), up(b0), up(b1), up(f1), V(0, 1, 0), 0.02, 0.03, 0.02, 0.03, roofC); };
    for (let s = C.FIN + 340; s < b + 40;) { const w = rand(12, 20); block(s + w / 2, w, 4 + 11 + 5 + 1, 16, rand(26, 48)); s += w + 0.2; }   // the seafront row carries on
    for (const [e, dep] of [[4 + 11 + 5 + 1 + 16 + 10, 18], [4 + 11 + 5 + 1 + 16 + 10 + 18 + 10, 18]]) for (let s = a - 60; s < b + 40;) { const w = rand(12, 22); if (Math.random() < 0.9) block(s + w / 2, w, e, dep, rand(18, 42)); s += w + (Math.random() < 0.15 ? 10 : 0.3); }   // the streets behind, with a cross street now and then
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U3, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C3, 3)); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, stdMat({map:tex, vertexColors:true, roughness:0.85, side:THREE.DoubleSide})); m.castShadow = m.receiveShadow = true; scene.add(m);
    // palms on the median and kiosks carry on with it (already placed to the end); a few more lamps on the far stretch
    for (let s = C.FIN + 40; s < b; s += 30) place(P_.lamp(), s, -(W(s) + 1.0), 0.17, Math.PI / 2);
  }
  // ---------------- the Atlantic forest of Rio: granite boulders with moss, bananeiras, helicônias, bromélias, tree ferns, an understorey of shrubs, a darker leaf-litter floor
  function rioForest() {
    const [a, b] = C.zr[1], [s0] = C.zr[0], M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(), ps = V(), cc = new THREE.Color();
    const spot = (s, d) => { P(s, d, 0, _v); const L = landAt(_v.x, _v.z); return L.road ? null : [_v.x, R.gy ? R.gy(_v.x, _v.z) : L.y, _v.z, L]; };
    // granite boulders, moss on their tops
    const rg = new THREE.IcosahedronGeometry(1, 2), rp = rg.attributes.position, rc = []; for (let i = 0; i < rp.count; i++) { _v.fromBufferAttribute(rp, i); const n = 1 + (vn(_v.x * 1.7 + 4, _v.z * 1.7 + _v.y) - 0.5) * 0.45; _v.multiplyScalar(n); _v.y *= _v.y < 0 ? 0.4 : 0.75; rp.setXYZ(i, _v.x, _v.y, _v.z); const moss = cl((_v.y - 0.25) * 2.2, 0, 1), k = 0.75 + hsh(_v.x * 7, _v.z * 7) * 0.3, c2 = lc(0x8a857c).multiplyScalar(k).lerp(lc(0x4a6a2a), moss * 0.85); rc.push(c2.r, c2.g, c2.b); }
    rg.setAttribute('color', new THREE.Float32BufferAttribute(rc, 3)); rg.computeVertexNormals();
    const rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({map:(() => { const t = TEX.granite.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); return t; })(), vertexColors:true, roughness:0.85}), 260); let nr = 0;
    for (let i = 0; i < 260; i++) { const s = rand(s0 + 120, b + 40), sd = Math.random() < 0.5 ? -1 : 1, big = Math.random() < 0.2, d = sd * (widthAt(s) / 2 + (big ? rand(5, 22) : rand(0.8, 9))), p = spot(s, d); if (!p || p[1] < 0.5) continue;
      const r = big ? rand(2, 4.5) : rand(0.4, 1.3); e.set(rand(-0.2, 0.2), Math.random() * 6, rand(-0.2, 0.2)); q.setFromEuler(e); M4.compose(ps.set(p[0], p[1] - r * 0.15, p[2]), q, sc.set(r * rand(1, 1.5), r, r * rand(0.9, 1.3))); rocks.setMatrixAt(nr++, M4); }
    rocks.count = nr; rocks.castShadow = rocks.receiveShadow = true; scene.add(rocks);
    // understorey: low lumpy shrubs packed between the trunks
    const sg = crownGeo(2, 11.3), shM = new THREE.MeshStandardMaterial({map:(() => { const t = getTex('leaves').clone(); t.needsUpdate = true; t.repeat.set(1.3, 1.3); return t; })(), vertexColors:true, roughness:0.88}); shM.onBeforeCompile = leafShade; const shrub = new THREE.InstancedMesh(sg, shM, 2600), SB = typeof VM !== 'undefined' && VM.hasImp('B2'); let ns = 0; const sh = [0xa8c890, 0xb8d0a0, 0x98b880, 0xc0d498, 0x90b078].map(lc);
    for (let s = s0 + 150; s < b + 60 && ns < 2600; s += 0.55) { const z0 = zoneAt(s); if (z0 > 1) break; for (const sd of [-1, 1]) { if (z0 === 0 && sd > 0) continue; const d = sd * (widthAt(s) / 2 + rand(1.4, 26)), p = spot(s + rand(-0.3, 0.3), d); if (!p || p[1] < 0.5 || Math.random() < 0.25) continue;
      const r = rand(0.7, 1.9); if (SB) { VM.place('B2', p[0], R.foot(p[0], p[2], r * 0.5) - 0.12, p[2], r * 1.35, Math.random() * 6.283, rand(0.9, 1.15)); ns++; continue; }   // the Tripo bush when it loaded
      e.set(rand(-0.15, 0.15), Math.random() * 6, rand(-0.15, 0.15)); q.setFromEuler(e); M4.compose(ps.set(p[0], p[1] - r * 0.12, p[2]), q, sc.set(r * 1.2, r * 1.05, r * 1.2)); shrub.setMatrixAt(ns, M4); shrub.setColorAt(ns, cc.copy(pick(sh)).multiplyScalar(rand(0.85, 1.15))); ns++; } }
    shrub.count = SB ? 0 : ns; shrub.castShadow = true; shrub.receiveShadow = true; if (shrub.instanceColor) shrub.instanceColor.needsUpdate = true; scene.add(shrub);
    // near the trail, the plants a visitor to the Tijuca or the Urca trail would see: bananeiras, helicônias, bromélias on the rocks, tree ferns
    const near = (n, fn) => { for (let i = 0; i < n; i++) { const s = rand(s0 + 160, b - 10), sd = Math.random() < 0.5 ? -1 : 1; if (zoneAt(s) === 0 && sd > 0) continue; const d = sd * (widthAt(s) / 2 + rand(1.0, 5.5)), p = spot(s, d); if (!p || p[1] < 0.5) continue; const g = fn(); g.position.set(p[0], p[1], p[2]); g.rotation.y = Math.random() * 6; bin(s).add(g); } };
    const bins = {}, bin = s => { const k = Math.floor(s / 160); if (!bins[k]) { bins[k] = new THREE.Group(); scene.add(bins[k]); } return bins[k]; };
    near(60, () => { const vb = typeof VM !== 'undefined' && VM.make('C6', rand(2.6, 3.4)); if (vb) return vb; const g = new THREE.Group(), h = rand(1.6, 2.6), st = mesh(CG.cyl, toon(0x7a8a4a, {roughness:0.9}), g, 0, h / 2, 0); st.scale.set(0.12, h, 0.12); VEG.rosette({into:g, kind:'broad', len:rand(1.6, 2.2), y:h, n:6}); return g; });   // bananeira
    near(80, () => { const g = new THREE.Group(); VEG.rosette({into:g, kind:'broad', len:rand(0.9, 1.4), up:true, n:6, flower:true}); if (Math.random() < 0.6) VEG.rosette({into:g, kind:'broad', len:rand(0.8, 1.2), up:true, n:4, flower:true, x:0.5, z:0.3}); return g; });   // helicônia
    near(110, () => { const g = new THREE.Group(); VEG.rosette({into:g, kind:'broad', len:rand(0.35, 0.55), n:9, color:pick([0x9ac860, 0xc8a050, 0x8ab070])}); const c = mesh(CG.cone, toon(pick([0xd8301a, 0xe8508a, 0xf2a010]), {roughness:0.6}), g, 0, 0.18, 0); c.scale.set(0.09, 0.32, 0.09); return g; });   // bromélia
    near(45, () => { const g = new THREE.Group(), h = rand(2.2, 3.6), st = mesh(CG.cyl, toon(0x3a2a1a, {roughness:1}), g, 0, h / 2, 0); st.scale.set(0.12, h, 0.12); VEG.rosette({into:g, len:rand(1.4, 1.9), y:h, n:11}); return g; });   // samambaiaçu
    // a few whole trees of the Mata Atlântica a little back from the trail: embaúbas, ipês-amarelos and quaresmeiras in flower, broadleaf trees (Tripo models, when they loaded)
    if (typeof VM !== 'undefined') for (const [k, n, h0, h1] of [['A17', 14, 8, 12], ['A18', 8, 8, 10], ['A19', 8, 6, 8], ['A20', 22, 8, 12]]) for (let i = 0; i < n && VM.has(k); i++) {
      const s = rand(s0 + 160, b - 10), sd = Math.random() < 0.5 ? -1 : 1; if (zoneAt(s) === 0 && sd > 0) continue; const p = spot(s, sd * (widthAt(s) / 2 + rand(3.5, 9))); if (!p || p[1] < 0.5) continue;
      const H = rand(h0, h1), g = VM.make(k, H); g.position.set(p[0], R.foot(p[0], p[2], H * 0.06) - 0.2, p[2]); bin(s).add(g); }
    for (const k in bins) bake(bins[k]);
  }
  function polish() {
    const zr = C.zr, W = s => widthAt(s) / 2;
    // shopfronts: an awning and a painted sign on the ground floor of the towers that face the street
    const shops = ['PADARIA', 'FARMÁCIA', 'LANCHONETE', 'SUCOS', 'SORVETERIA', 'PAPELARIA', 'BAR', 'RESTAURANTE', 'MERCADINHO', 'ÓTICA', 'LIVRARIA', 'AÇAÍ'], aw = [0x1d8a3a, 0xd8302a, 0x1d5fa8, 0xe86a10, 0xf2c400, 0x8a3ac8];
    R.blds.forEach((b, i) => { if (b.real || b.kind === 'house' || (b.z !== 3 && b.z !== 5)) return; const sd = b.side, ac = aw[i % aw.length];
      const a = mesh(CG.box, toon(ac, {roughness:0.7}), b.m, sd * (b.w / 2 + 0.8), 3.35, 0); a.scale.set(1.6, 0.12, b.dpt * 0.86); a.rotation.z = sd * 0.18;
      const tx = BRAND.tex(shops[i % shops.length], {city:'downhill', seed:i, w:512, h:96, sub:SIGNART.SUB[shops[i % shops.length]]});
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(b.dpt * 0.6, b.dpt * 0.6 * 48 / 256), new THREE.MeshBasicMaterial({map:tx})); sg.position.set(sd * (b.w / 2 + 0.03), 4.1, 0); sg.rotation.y = sd > 0 ? Math.PI / 2 : -Math.PI / 2; b.m.add(sg);
      const gl = mesh(CG.box, stdMat({color:0x2a3a44, roughness:0.15, metalness:0.3}), b.m, sd * (b.w / 2 + 0.01), 1.6, 0); gl.scale.set(0.05, 2.4, b.dpt * 0.8); });
    // the summit: coin telescopes at the railing, flags on poles
    { const tel = prop('tele', b => { b.cyl(0.06, 0.08, 1.0, 8, 0, 0.5, 0, 0x6a6a6a); b.box(0.36, 0.22, 0.26, 0, 1.12, 0, 0x2a5a9a); for (const x of [-0.08, 0.08]) b.cyl(0.06, 0.07, 0.34, 10, x, 1.15, 0.2, 0x1a1a1a, Math.PI / 2); });
      place(tel, 52, W(52) + 0.8, 0, -Math.PI / 2); for (const s of [88, 132]) place(prop('tele', () => {}), s, W(s) + 0.8, 0, -Math.PI / 2);
    }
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
      { const s = a + 140; for (let i = 0; i < 4; i++) { const c = makeChar(bather()); c.keepLod = true; P(s + (i % 2 ? 3 : -3), W(s) + 30 + (i < 2 ? -3 : 3), 0, _v); const L = landAt(_v.x, _v.z); c.root.position.set(_v.x, L.y, _v.z); c.root.rotation.y = headAt(s) + (i < 2 ? -Math.PI / 2 : Math.PI / 2); scene.add(c.root); c.cheerMode = 'play'; R.crowd.push(c); }
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), toon(0xf2f2f2)); scene.add(ball); R.anim.push((dt, t) => { const u = (Math.sin(t * 1.3) + 1) / 2; P(s, W(s) + 27 + u * 6, 0, _v); const L = landAt(_v.x, _v.z); ball.position.set(_v.x, L.y + 1.2 + Math.abs(Math.sin(t * 1.3 * Math.PI / 2)) * 3.2, _v.z); }); }
      const lanes = [-(W(a) + 4 + 2.8), -(W(a) + 4 + 8.2)]; for (let i = 0; i < 10; i++) { const car = makeVehicle(pick(['sedan', 'taxiRio', 'suv', 'taxiRio', 'bus', 'sedan']), pick([0xf2c400, 0xd8d8d8, 0x2a4a8a, 0x8a1c1c]), {region:'rio'}); scene.add(car.g); let s = a + i * 70; const lane = lanes[i % 2], sp = rand(9, 13);
        R.anim.push((dt) => { s -= sp * dt; if (s < a - 30) s = b + 30; car.g.visible = !R.hero || Math.abs(s - R.hero.s) < 330; if (!car.g.visible) return; P(s, lane, 0.03, car.g.position); car.g.rotation.y = headAt(s) + Math.PI; try { vxRoll(car, sp * dt, dt); } catch (e) {} }); } }
  }
  // ---------------- the rally at the finish: the trio elétrico of the Rio phase, the people of the city's demonstration around it, a banner across the lane
  function trio(s0, d0) {   // the rally's sound truck (js/trio.js, the same as in the Rio phase): a few merged meshes already, and moving lights, so it is not baked
    const T = trioTruck(); place(T.root, s0, d0, 0.02); T.root.updateMatrixWorld(true); return T.deck.map(p => T.root.localToWorld(p.clone())); }
  function rally() {
    const F = C.FIN, W = widthAt(F) / 2, deck = trio(F + 60, W - 1.8), plac = TX('placards'), cols = ['#1d8a3a', '#f2c400', '#1d5fa8', '#d8302a'], kinds = ['student', 'uni', 'teacher', 'artist', 'worker', 'retiree', 'crowd', 'crowd'];
    const face = (c, x, z) => { c.root.rotation.y = Math.atan2(x - c.root.position.x, z - c.root.position.z); };
    const person = (s, d, mode, kind) => { const o = outfit(kind || pick(kinds)); if (mode === 'flagbr') o.flag = 'br'; const c = makeChar(o); c.keepLod = true; P(s, d, d > W ? 0.17 : 0.02, c.root.position); scene.add(c.root);
      if (mode === 'placard') placard(c, pick(plac), pick(cols)); else c.cheerMode = mode === 'flagbr' ? 'flag' : mode; R.crowd.push(c); return c; };
    R.rally = {greet:[]};
    // the singer and two dancers on the trio's top deck
    deck.forEach((p, i) => { const c = makeChar(outfit(i ? pick(['artist', 'student']) : 'artist')); c.keepLod = true; c.root.position.copy(p); c.root.rotation.y = headAt(F + 60) + Math.PI + rand(-0.4, 0.4); scene.add(c.root); c.cheerMode = i ? 'cheer' : 'megaphone'; R.crowd.push(c); });
    // the crowd: on the lane by the trio and on the promenade, flags, placards, arms in the air; the front row waits for the riders
    for (let i = 0; i < 30; i++) { let s, d; for (let t = 0; t < 30; t++) { s = F + rand(32, 82); d = rand(0.4, W + 6); if (!(s > F + 50 && s < F + 70 && d > W - 3.6 && d < W + 0.2)) break; }
      const r = Math.random(), c = person(s, d, r < 0.3 ? 'flagbr' : r < 0.55 ? 'placard' : r < 0.85 ? 'cheer' : 'talk'); c.root.rotation.y = headAt(s) + Math.PI + rand(-0.6, 0.6); }
    // the banner of the rally across the lane, held at both ends
    { const s = F + 34, d0 = 0.9, d1 = W - 0.6, a = P(s, d0, 0, V()), b = P(s, d1, 0, V()), mid = a.clone().add(b).multiplyScalar(0.5), L = a.distanceTo(b);
      const tx = textTex(TX('rallyBanner'), {w:1024, h:128, bg:'#f4f1e6', color:'#0e3a1e', size:46}); const bn = new THREE.Mesh(new THREE.PlaneGeometry(L - 0.6, 1.0), stdMat({map:tx, side:THREE.DoubleSide, roughness:0.9}));
      bn.position.copy(mid).add(V(0, 1.95, 0)); bn.rotation.y = headAt(s) + Math.PI; scene.add(bn); R.anim.push((dt, t) => { bn.rotation.x = Math.sin(t * 1.3) * 0.04; });
      for (const [dd, p] of [[d0, a], [d1, b]]) { const pole = mesh(CG.cyl, toon(0x8a6a40), scene, p.x, p.y + 1.35, p.z); pole.scale.set(0.03, 2.7, 0.03); const c = person(s + 0.45, dd + (dd < 1 ? -0.3 : 0.3), 'cheer'); c.cheerMode = 'hold'; c.root.rotation.y = headAt(s) + Math.PI; } }
    // three who come to meet the hero when he gets off his bike
    for (let i = 0; i < 3; i++) { const o = outfit(['artist', 'uni', 'student'][i], i !== 1), c = makeChar(Object.assign(o, {hat:null})); c.keepLod = true; P(F + 31 + i * 0.8, 2.2 + i * 1.3, 0.02, c.root.position); scene.add(c.root); c.cheerMode = 'cheer'; R.crowd.push(c); c.root.rotation.y = headAt(F) + Math.PI; R.rally.greet.push(c); }
    R.rally.face = face; }
  function buildWorld() {
    textures(); const T = terrain(); sea(); roads(); landmarks(); cableCar(); forest(T); RI = InstBatch(); RF = InstBatch(); RS = new THREE.Group(); scene.add(RS); rzM(); GFI.i = 0; GFI.j = 0; dress(); try { parked(); } catch (e) { console.error(e); } try { polish(); } catch (e) { console.error(e); } RI.build(true); RF.build(false); for (const f of [summit, rioForest, cityOn, beach, rally]) try { f(); } catch (e) { console.error(e); } items(); R.clockT = -1; clocks();
    R.anim.push(() => {}); }
  return {play, update, active:() => !!R, _R:() => R, _C:() => C, _chase:() => chase(0, true), P:(s, d, y) => P(s, d, y)};
})();
window.DOWNHILL = DOWNHILL;
