'use strict';
/* =====================================================================
   EPÍLOGO DE TANGSHAN — Corrida de drones sobre a cidade
   After Lin Mei completes the Tangshan missions, Zhao Feng, owner of the Lanyun drone factory, challenges her to a
   race: from the factory roof, low over the hutong roofs and lantern strings, along the canal under the stone
   bridges, through the modernised steel shed (cranes, laser scanners), between the filtered chimneys and the
   cooling-tower updrafts, over the solar fields (they recharge the battery) and through the turning wind turbines,
   under the high-speed-rail viaduct as the train passes, to the finish gate over the lake of Nanhu Park.
   Flight is in course coordinates: s (metres along the line), x (metres to the right of it) and the altitude.
   ===================================================================== */
const DRONERACE = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const sm = x => x * x * (3 - 2 * x), cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
  const TX = (k, o) => { const v = T('drone.' + k); return o ? fmt(v, o) : v; };
  const GPS = {prev:[]};
  // the line through the sky: [x, altitude, z, zone, corridor half-width, floor, ceiling]
  const PTS = [
    [0, 26, -40, 0, 9, 22.6, 34], [0, 25.5, 25, 0, 12, 22.6, 36],
    [3, 15, 100, 1, 14, 4, 30], [-20, 9, 180, 1, 12, 3.6, 22], [12, 8, 270, 1, 11, 3.6, 20], [-14, 8, 360, 1, 11, 3.6, 20], [6, 8, 450, 1, 12, 3.6, 20],
    [30, 6, 540, 2, 13, 1.6, 18], [100, 4, 600, 2, 12, 1.4, 16], [190, 4, 625, 2, 12, 1.4, 16], [280, 4, 610, 2, 12, 1.4, 16], [360, 5, 570, 2, 12, 1.4, 18],
    [430, 11, 520, 3, 14, 3, 26], [472, 11.5, 452, 3, 12, 3, 24], [480, 10, 392, 3, 8.5, 2.4, 16.5], [480, 10, 290, 3, 8.5, 2.4, 16.5], [480, 10, 182, 3, 8.5, 2.4, 16.5],
    [470, 16, 110, 4, 14, 3, 32], [520, 18, 40, 4, 14, 3, 34], [480, 20, -40, 4, 14, 3, 38], [420, 22, -100, 4, 15, 3, 40],
    [330, 12, -150, 5, 15, 2.5, 30], [230, 5.5, -170, 5, 14, 2.6, 22], [120, 5.5, -170, 5, 14, 2.6, 22], [20, 12, -185, 5, 16, 3, 40],
    [-80, 27, -215, 5, 18, 8, 48], [-180, 28, -235, 5, 18, 8, 48], [-280, 24, -225, 5, 18, 6, 46],
    [-360, 14, -180, 6, 16, 3, 32], [-410, 10, -110, 6, 16, 3, 30], [-430, 9, -30, 6, 15, 3, 28],
    [-430, 8, 60, 7, 15, 2, 24], [-385, 6, 125, 7, 16, 1.6, 22], [-300, 6, 150, 7, 16, 1.6, 22], [-215, 6, 135, 7, 16, 1.6, 24], [-145, 7, 100, 7, 16, 1.6, 26],
    [-95, 10, 62, 7, 18, 1.6, 30], [-55, 14, 32, 7, 18, 1.6, 30]];   // a loop: the park turns east along the lake and brings the race back to the Lanyun factory
  const FIN_PT = 35, START_S = 18;
  let C = null, R = null;
  function course() {
    const curve = new THREE.CatmullRomCurve3(PTS.map(p => V(p[0], p[1], p[2])), false, 'centripetal'), L = Math.round(curve.getLength()), sp = curve.getSpacedPoints(L);
    C = {N:sp.length, X:new Float32Array(sp.length), Y:new Float32Array(sp.length), Z:new Float32Array(sp.length), H:new Float32Array(sp.length), W:new Float32Array(sp.length), F:new Float32Array(sp.length), Ce:new Float32Array(sp.length), Zn:new Uint8Array(sp.length), ps:[]};
    sp.forEach((p, i) => { C.X[i] = p.x; C.Y[i] = p.y; C.Z[i] = p.z; });
    for (let i = 0; i < C.N; i++) { const a = Math.max(0, i - 2), b = Math.min(C.N - 1, i + 2); C.H[i] = Math.atan2(C.X[b] - C.X[a], C.Z[b] - C.Z[a]); }
    let j = 0; PTS.forEach(p => { let best = 1e9, bi = j; for (let i = j; i < C.N; i++) { const d = Math.hypot(C.X[i] - p[0], C.Z[i] - p[2]); if (d < best) { best = d; bi = i; } if (d > best + 40) break; } C.ps.push(bi); j = bi; });
    for (let k = 0; k < PTS.length - 1; k++) { const a = C.ps[k], b = C.ps[k + 1], A = PTS[k], B = PTS[k + 1];
      for (let i = a; i <= b; i++) { const t = b > a ? sm((i - a) / (b - a)) : 0; C.W[i] = mix(A[4], B[4], t); C.F[i] = mix(A[5], B[5], t); C.Ce[i] = mix(A[6], B[6], t); C.Zn[i] = (i - a) < (b - a) * 0.5 ? A[3] : B[3]; } }
    for (let i = C.ps[PTS.length - 1]; i < C.N; i++) { const A = PTS[PTS.length - 1]; C.W[i] = A[4]; C.F[i] = A[5]; C.Ce[i] = A[6]; C.Zn[i] = A[3]; }
    C.FIN = C.ps[FIN_PT]; C.L = C.N - 1;
    C.zr = []; for (let z = 0; z < 8; z++) { let a = -1, b = -1; for (let i = 0; i < C.N; i++) if (C.Zn[i] === z) { if (a < 0) a = i; b = i; } C.zr.push([a, b]); }
  }
  const idx = s => { const c = cl(s, 0, C.N - 1.001), i = Math.floor(c); return [i, c - i]; };
  const at = (A, s) => { const [i, f] = idx(s); return A[i] + (A[i + 1] - A[i]) * f; };
  const headAt = s => { const [i, f] = idx(s); let a = C.H[i], b = C.H[i + 1], d = b - a; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d * f; };
  const yAt = s => at(C.Y, s), wAt = s => at(C.W, s), floorAt = s => { let f = at(C.F, s); if (R && R.dips) for (const d of R.dips) { const u = Math.abs(s - d[0]) / d[1]; if (u < 1) f = Math.min(f, mix(d[2], f, u * u * (3 - 2 * u))); } return f; }, ceilAt = s => at(C.Ce, s), zoneAt = s => C.Zn[idx(s)[0]];
  // world position of (s, x to the right, absolute altitude); beyond the ends the line runs straight on
  function P(s, x, alt, out) { const sc = cl(s, 0, C.N - 1), ex = s - sc, [i, f] = idx(sc), h = headAt(sc), px = C.X[i] + (C.X[i + 1] - C.X[i]) * f + Math.sin(h) * ex, pz = C.Z[i] + (C.Z[i + 1] - C.Z[i]) * f + Math.cos(h) * ex;
    (out || (out = V())).set(px - Math.cos(h) * x, alt, pz + Math.sin(h) * x); return out; }
  function place(m, s, x, alt, ry = 0, parent) { P(s, x, alt, m.position); m.rotation.y = headAt(s) + ry; (parent || scene).add(m); return m; }

  // ---------------- the drones: the same physics for both pilots
  const CRUISE = 23, TURBO = 31, BOOST = 14, VMAX = 47;
  function pilot(kind, g) { const rig = new THREE.Group(); rig.rotation.order = 'YXZ'; rig.add(g); scene.add(rig);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:shadowTex(), transparent:true, depthWrite:false, opacity:0.4, polygonOffset:true, polygonOffsetFactor:-6})); scene.add(sh);
    return {kind, rig, g, sh, s:START_S, x:0, y:0, v:0, vx:0, vy:0, bat:1, boostT:0, shieldT:0, magnetT:0, ghostT:0, stunT:0, empT:0, ringV:0, combo:0, comboT:0, slot:null, slipT:0, fin:false, finT:0, place:0, hit:{}, spin:0, tilt:0, pitch:0, turbo:false}; }
  let SHT = null; const shadowTex = () => SHT || (SHT = canvasTex(64, 64, (g, w, h) => { for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(0,0,0,0.09)'; g.beginPath(); g.arc(w / 2, h / 2, (w / 2 - 2) * (1 - i / 13), 0, 6.283); g.fill(); } }));
  function step(r, dt, k) {
    if (r.fin && r !== R.hero) { r.v = Math.max(0, r.v - dt * 14); }
    const z = zoneAt(r.s), lo = floorAt(r.s), hi = ceilAt(r.s), W = wAt(r.s);
    for (const key of ['boostT', 'shieldT', 'magnetT', 'ghostT', 'stunT', 'empT', 'comboT', 'slipT']) if (r[key] > 0) r[key] -= dt;
    // battery: a slow drain (about 6 min on cruise), turbo about 35 s from full; during a boost the turbo costs nothing; the sun over the solar fields recharges it
    const solar = R.solar.some(([a, b]) => r.s > a && r.s < b) && r.y < 6.2, turbo = k.turbo && r.bat > 0.02 && r.stunT <= 0;
    r.bat = cl(r.bat - dt * (0.0028 + (turbo && r.boostT <= 0 ? 0.026 : 0)) + (solar ? dt * 0.12 : 0), 0, 1); r.solar = solar; r.turbo = turbo;
    let tv = (turbo ? TURBO : CRUISE) * (r.bat < 0.12 ? mix(0.62, 1, r.bat / 0.12) : 1) + (r.boostT > 0 ? BOOST : 0) + (r.slipT > 0 ? 7 : 0) + r.ringV + (k.speedMul ? (k.speedMul - 1) * CRUISE : 0);
    if (r.empT > 0) tv *= 0.7; if (r.stunT > 0) tv = 7; if (r.fin) tv = 0;
    r.ringV = Math.max(0, r.ringV - dt * 1.6);
    r.v += (tv - r.v) * (1 - Math.exp(-dt * (tv > r.v ? 1.6 : 2.4))); r.v = cl(r.v, 0, VMAX);
    // steering: sideways and up/down, eased; a stunned or jammed drone wobbles
    let sx = k.sx, sy = k.sy; if (r.empT > 0) { sx += Math.sin(R.T * 31) * 0.8; sy += Math.cos(R.T * 27) * 0.6; } if (r.stunT > 0) { sx *= 0.3; sy *= 0.3; }
    r.vx += (sx * 15 - r.vx) * (1 - Math.exp(-dt * 6)); r.vy += (sy * 11 - r.vy) * (1 - Math.exp(-dt * 6));
    let ay = 0; for (const u of R.updrafts) if (Math.abs(r.s - u.s) < u.r && Math.abs(r.x - u.x) < u.r && r.y < u.top) { ay += 16; if (r === R.hero && !R.upMsg) { R.upMsg = 1; msg('♨️ ' + TX('updraft'), 1.4); } }
    r.y += (r.vy + ay * 0.6) * dt; r.x += r.vx * dt; r.s += r.v * dt;
    // the corridor: a soft force field at its sides, floor and ceiling
    const lim = W - 0.8; if (Math.abs(r.x) > lim) { r.x = Math.sign(r.x) * lim; r.vx *= -0.3; if (r === R.hero) wall(); }
    if (r.y < lo + 0.6) { r.y = lo + 0.6; r.vy = Math.max(0, r.vy); if (r === R.hero && r.y < lo + 0.65 && k.sy < -0.3) wall(); }
    if (r.y > hi - 0.6) { r.y = hi - 0.6; r.vy = Math.min(0, r.vy); if (r === R.hero && k.sy > 0.3) wall(); }
    // the wake of the turbines and the canal breeze: glowing slipstreams
    for (const q of R.slips) if (r.s > q.s0 && r.s < q.s1) { const qx = q.x(r.s), qy = q.y(r.s); if (Math.hypot(r.x - qx, r.y - qy) < 2.4) { if (r.slipT <= 0 && r === R.hero) { msg('🌀 ' + TX('slip'), 1); sfx(520, 0.25, 'sine', 0.03, 1200); } r.slipT = 0.5; } }
  }
  function wall() { if (R.wallT > 0) return; R.wallT = 0.5; $('drWall').style.opacity = 1; setTimeout(() => { const w = $('drWall'); if (w) w.style.opacity = 0; }, 260); sfx(180, 0.08, 'square', 0.03, 120); }

  // ---------------- what the drones meet: rings, tokens, obstacles (hard ones crash, soft ones only brake)
  function hitTest(r) {
    for (const g of R.rings) { if (g.done[r.kind]) continue; if (r.s >= g.s && r.s - r.v * 0.05 - 0.6 < g.s) { const d = Math.hypot(r.x - g.x, r.y - g.y), mag = r.magnetT > 0 && d < 8;
        if (d < g.r * 0.92 || mag) { g.done[r.kind] = 1; r.combo++; r.comboT = 4; r.ringV = Math.min(9, r.ringV + (g.gold ? 5 : 2.2)); const add = r.combo % 5 === 0 ? 0.25 : r.combo % 3 === 0 ? 0.1 : 0; if (add) { r.bat = Math.min(1, r.bat + add); if (r === R.hero) R.batFx = 1; } if (r === R.hero) ringFx(g, add); } }
      else if (r.s > g.s + 2 && !g.done[r.kind]) { g.done[r.kind] = -1; if (r.combo >= 2 && r === R.hero) msg('✖ ' + TX('streakLost'), 1.1); r.combo = 0; } }
    for (const p of R.tokens) { if (p.taken || Math.abs(r.s - p.s) > 2.2) continue; if (Math.hypot(r.x - p.x, r.y - p.y) < (r.magnetT > 0 ? 6 : 2.2)) { p.taken = true; p.back = 18; p.m.visible = false; if (r === R.hero) { const q = p.m.position; EFX.shock(q.x, q.y, q.z, TOK[p.kind][1], 3, 0.45, false); EFX.glints(q.x, q.y, q.z, TOK[p.kind][1], 44, 7); } take(r, p.kind); } }
    if (r.ghostT > 0) return;
    for (const o of R.obst) { if (r.s < o.s0 - 1 || r.s > o.s1 + 1 || (r.hit[o.id] && R.t - r.hit[o.id] < 1.2)) continue;
      if (o.test(r, R.T)) { r.hit[o.id] = R.t; if (o.soft) { r.v *= 0.82; if (r === R.hero) { msg(o.msg || ('🏮 ' + TX('soft')), 1.1); sfx(300, 0.1, 'triangle', 0.03, 200); } continue; } crash(r, o); } }
  }
  function crash(r, o) { if (r.shieldT > 0) { r.shieldT = 0; if (r === R.hero) { msg('🛡️ ' + TX('shieldBlock'), 1.4); S('ui_powerup', {vol:0.5}); } return; }
    r.stunT = 0.75; r.v *= 0.45; r.spin = 1; r.combo = 0; if (r === R.hero) { msg('💥 ' + (o.msg || TX('crash')), 1.5); S('char_hurt', {vol:0.6}) || sfx(120, 0.25, 'sawtooth', 0.05, 60); E.cam.shake = 0.5; } else if (R.hero.s - r.s < 60 && R.hero.s - r.s > -40) msg('💥 ' + TX('rivalCrash'), 1.4);
    P(r.s, r.x, r.y, _v); smokePuff(_v.x, _v.y, _v.z, 0.4); burst(E.confetti, _v.x, _v.y, _v.z, 26, 5, SPARK); }
  const SPARK = [new THREE.Color(0xffd040), new THREE.Color(0xff8020), new THREE.Color(0xffffff)];
  function take(r, kind) { const me = r === R.hero;
    if (kind === 'battery') { r.bat = Math.min(1, r.bat + 0.3); if (me) R.batFx = 1; if (me) { msg('🔋 ' + TX('pwBattery'), 1.4); S('ui_powerup'); } return; }
    if (!me) { if (kind === 'boost') r.boostT = 2.6; else if (kind === 'shield') r.shieldT = 10; else if (kind === 'emp') r.ai.emp = true; else if (kind === 'magnet') r.magnetT = 8; else r.ghostT = 4; return; }
    if (r.slot) { use(r, r.slot); }   // a full slot is used at once so the new one can be held
    r.slot = kind; S('ui_powerup') || sfx(880, 0.09, 'triangle', 0.05, 1320); msg(TOK[kind][0] + ' ' + TX('pw_' + kind) + ' · ' + (isTouch ? '🎮' : GP.connected ? 'Ⓐ' : '[Espaço]'.replace('Espaço', TX('spaceKey'))), 1.8); }
  function use(r, kind) { const me = r === R.hero; if (me) r.slot = null;
    if (kind === 'boost') { r.boostT = 2.6; if (me) { msg('⚡ ' + TX('useBoost'), 1.2); sfx(400, 0.4, 'sawtooth', 0.03, 1400); } }
    else if (kind === 'shield') { r.shieldT = 12; if (me) msg('🛡️ ' + TX('useShield'), 1.2); }
    else if (kind === 'magnet') { r.magnetT = 9; if (me) msg('🧲 ' + TX('useMagnet'), 1.2); }
    else if (kind === 'ghost') { r.ghostT = 5; if (me) msg('👻 ' + TX('useGhost'), 1.2); }
    else if (kind === 'emp') { const o = me ? R.rival : R.hero, gap = o.s - r.s; P(r.s, r.x, r.y, _v); R.fx.push({k:'emp', p:_v.clone(), t:0});
      if (Math.abs(gap) < 80) { if (o.shieldT > 0) { o.shieldT = 0; if (me) msg('📡 ' + TX('empBlocked'), 1.4); else msg('🛡️ ' + TX('shieldBlock'), 1.4); }
        else { o.empT = 1.9; o.boostT = 0; o.bat = Math.max(0, o.bat - 0.1); if (me) msg('📡 ' + TX('empHit'), 1.6); else { msg('📡 ' + TX('empOnYou'), 1.8); $('drStatic').style.opacity = 1; setTimeout(() => { const s = $('drStatic'); if (s) s.style.opacity = 0; }, 1500); S('char_hurt', {vol:0.4}); } } }
      else if (me) msg('📡 ' + TX('empMiss'), 1.4);
      sfx(90, 0.5, 'square', 0.05, 40); } }
  const TOK = {boost:['⚡', '#ffd400'], shield:['🛡️', '#3aa0ff'], emp:['📡', '#ff4fd8'], magnet:['🧲', '#ff5a3c'], ghost:['👻', '#b8f0ff'], battery:['🔋', '#3cff8a']};
  function ringFx(g, add) { const n = R.hero.combo; g.flash = 1; sfx(660 + Math.min(n, 12) * 70, 0.12, 'sine', 0.05, 1320 + n * 60); if (add) { msg('🔋 +' + Math.round(add * 100) + '% · ' + TX('combo', {n}), 1.5); S('ui_powerup', {vol:0.5}); } else if (g.gold) msg('🌟 ' + TX('goldRing'), 1.2); }

  // ---------------- the rival: Zhao Feng flies the racing line, reads the hazards ahead, uses his power-ups
  function aiCtrl(r, dt) {
    const A = r.ai, h = r === R.hero ? R.rival : R.hero; let gap = r.s - h.s; A.t -= dt;
    if (A.t <= 0) { A.t = 0.18; const look = cl(r.v * 1.1, 18, 40), sT = r.s + look, W = wAt(sT), lo = floorAt(sT) + 1.2, hi = ceilAt(sT) - 1.2;
      // candidates: the next ring, the centre line, a grid of offsets; the cost of each: hazards on the way, distance from now
      const ring = R.rings.find(g => !g.done.rival && g.s > r.s + 4 && g.s < r.s + 70), cand = [];
      if (ring) cand.push([ring.x, ring.y, -2.2 - (ring.gold ? 1.5 : 0)]);
      for (const fx of [-0.6, -0.3, 0, 0.3, 0.6]) for (const fy of [0.15, 0.4, 0.7]) cand.push([fx * W, mix(lo, hi, fy), 0]);
      const tok = R.tokens.find(p => !p.taken && p.s > r.s + 5 && p.s < r.s + 50); if (tok && r.skill > 0.5) cand.push([tok.x, tok.y, -1.4]);
      let best = null, bc = 1e9;
      for (const [cx, cy, bonus] of cand) { let c = bonus + Math.hypot(cx - r.x, cy - r.y) * 0.06 + Math.abs(cy - yAt(sT)) * 0.02;
        for (let k = 1; k <= 4; k++) { const ss = r.s + look * k / 4, tt = R.T + (ss - r.s) / Math.max(8, r.v), px = mix(r.x, cx, k / 4), py = mix(r.y, cy, k / 4), probe = {s:ss, x:px, y:py};
          for (const o of R.obst) if (ss > o.s0 - 1.5 && ss < o.s1 + 1.5 && !A.miss[o.id] && o.test(probe, tt, 1.2)) c += o.soft ? 2 : 9; }
        if (c < bc) { bc = c; best = [cx, cy]; } }
      A.tx = best[0]; A.ty = best[1];
      // a canal bridge ahead: commit early, either low through the middle of the arch or clear over the deck, never in between
      for (const [bs] of R.arches) { const d = bs - r.s; if (d > -3 && d < 50) { if (A.ty < 5.5) { A.ty = 1.5; A.tx = cl(A.tx, -1.4, 1.4); } else A.ty = Math.max(A.ty, 8.4); } }
      for (const o of R.obst) if (o.s0 > r.s && o.s0 < r.s + 60 && A.miss[o.id] === undefined) A.miss[o.id] = Math.random() < 0.13 * (1.5 - r.skill);   // now and then he misjudges one
      if (A.emp && h.s > r.s && h.s - r.s < 60 && Math.random() < 0.5) { A.emp = false; use(r, 'emp'); }
      if (A.emp && h.s < r.s && r.s - h.s < 25 && Math.random() < 0.3) { A.emp = false; use(r, 'emp'); }
    }
    const sx = cl((A.tx - r.x) * 0.5, -1, 1), sy = cl((A.ty - r.y) * 0.45, -1, 1);
    // rubber band, gently: he is a fair sport, but he does not like losing
    let m = 1; if (r !== R.rival) gap = 0; if (gap > 60) m = 0.87; else if (gap > 25) m = 0.93; else if (gap < -140) m = 1.2; else if (gap < -70) m = 1.1; else if (gap < -30) m = 1.04; if (r === R.rival) m *= 0.978;
    m *= E.diff === 'easy' ? 0.95 : E.diff === 'hard' ? 1.04 : 1;
    const turbo = r.bat > (gap < -20 ? 0.18 : 0.45) && (gap < 15 || Math.random() < 0.02);
    return {sx, sy, turbo, speedMul:m};
  }
  const _v = V(), _w = V();
  // ---------------- controls: steer with the stick or WASD/arrows (up and down climb and dive), Shift or RT turbo, Space or Ⓐ uses the power-up
  function input() {
    const m = readMove(); let use = false, pause = false, turbo = !!(keys.ShiftLeft || keys.ShiftRight) || R.touchTurbo;
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; let gp = null; for (const p of pads) if (p && p.connected) { gp = p; break; }
    if (gp) { const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed), pr = i => b(i) && !GPS.prev[i]; if ((gp.buttons[7] && gp.buttons[7].value > 0.3) || b(5)) turbo = true; if (pr(0) || pr(2)) use = true; if (pr(9)) pause = true; GPS.prev = gp.buttons.map(x => x.pressed); }
    if (R.useKey) { use = true; R.useKey = false; }
    return {sx:cl(m.ix, -1, 1), sy:cl(m.iz, -1, 1), turbo, use, pause}; }
  const onKey = e => { if (!R || E.state !== 'dronerace') return; if (e.code === 'Space') { R.useKey = true; e.preventDefault(); }
    if (e.code === 'Enter' || e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopPropagation(); if (R.mode === 'race' || R.mode === 'count') togglePause(); else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; }
    else if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };
  const onTap = () => { if (!R || E.state !== 'dronerace') return; if (R.mode === 'intro' || R.mode === 'finish') R.skipReq = true; };

  // ---------------- the HUD
  function hud() {
    const K = CINE._k; R.was = K.hideHud();
    const el = document.createElement('div'); el.id = 'drUI'; document.body.appendChild(el);
    el.style.cssText = 'position:fixed;inset:0;z-index:24;pointer-events:none;color:#fff;font-family:Inter,system-ui,sans-serif;overflow:hidden';
    el.dataset.on = 0; el.innerHTML = `<style>#drUI .bx{background:rgba(6,14,28,.72);border-radius:10px;padding:6px 12px;box-shadow:0 4px 16px rgba(0,0,0,.3),inset 0 0 0 1px rgba(80,220,255,.25)}
      #drUI .big{font:800 clamp(28px,5vw,54px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.04em}
      #drMsg{transition:opacity .25s,transform .25s} #drSlot{transition:transform .2s}
      #drStatic{background:repeating-linear-gradient(0deg,rgba(255,255,255,.08) 0 2px,rgba(0,0,0,.1) 2px 4px),radial-gradient(circle,rgba(255,79,216,.0) 40%,rgba(255,79,216,.35));animation:drSt .12s steps(2) infinite}
      @keyframes drSt{0%{transform:translateY(0)}100%{transform:translateY(3px)}}
      #drWall{background:radial-gradient(circle,transparent 55%,rgba(80,220,255,.55)),repeating-linear-gradient(60deg,rgba(80,220,255,.12) 0 2px,transparent 2px 18px),repeating-linear-gradient(-60deg,rgba(80,220,255,.12) 0 2px,transparent 2px 18px)}</style>
      <canvas id="drSpeedL" style="position:absolute;inset:0;width:100%;height:100%;opacity:0"></canvas>
      <div id="drWall" style="position:absolute;inset:0;opacity:0;transition:opacity .25s"></div>
      <div id="drStatic" style="position:absolute;inset:0;opacity:0;transition:opacity .3s"></div>
      <div class="rh" id="drTop" style="position:absolute;left:50%;top:12px;transform:translateX(-50%);width:min(62vw,640px)">
        <div id="drZone" style="text-align:center;font:700 clamp(12px,1.5vw,15px) Oswald,sans-serif;letter-spacing:.16em;text-shadow:0 2px 6px rgba(0,0,0,.6);margin-bottom:6px"></div>
        <div style="position:relative;height:10px;border-radius:6px;background:rgba(6,14,28,.6);box-shadow:inset 0 0 0 2px rgba(80,220,255,.35)"><div id="drBar" style="position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#00b8ff,#7dffb0)"></div><div id="drDots"></div>
          <div style="position:absolute;right:-6px;top:-7px;font-size:18px">${UI.icon("flag")}</div></div></div>
      <div class="bx rh" id="drP" style="position:absolute;left:16px;top:14px;text-align:center;min-width:74px"><div id="drPos" class="big">–</div><div style="font:600 11px Inter;opacity:.8;letter-spacing:.12em">${esc(TX('place'))}</div></div>
      <div class="bx rh" id="drT" style="position:absolute;right:16px;top:14px;text-align:right"><div id="drTime" style="font:700 24px Oswald,sans-serif">0:00.0</div><div id="drBest" style="font:600 11px Inter;opacity:.75"></div></div>
      <div class="bx rh" id="drS" style="position:absolute;${isTouch ? "left:50%;transform:translateX(-50%);bottom:10px;min-width:180px" : "left:16px;bottom:18px;min-width:210px"}">
        <div style="display:flex;gap:10px;align-items:baseline"><div id="drSpd" class="big" style="font-size:clamp(24px,3.8vw,40px)">0</div><div style="font:600 12px Inter;opacity:.8">km/h</div><div id="drAlt" style="font:600 12px Inter;opacity:.85;margin-left:auto"></div></div>
        <div style="display:flex;align-items:center;gap:8px;margin-top:6px;font:700 12px Inter"><span style="width:16px;height:16px;display:inline-flex">${UI.icon("bolt")}</span><div style="flex:1;height:9px;border-radius:5px;background:rgba(255,255,255,.18);overflow:hidden"><div id="drBat" style="height:100%;width:100%;background:linear-gradient(90deg,#3cff8a,#b8ff3c)"></div></div><span id="drBatT">100%</span></div>
        <div id="drFx" style="font:700 14px Inter;margin-top:5px;min-height:18px"></div></div>
      <div class="bx rh" id="drI" style="position:absolute;${isTouch ? "right:16px;top:74px;min-width:64px;zoom:.8" : "right:16px;bottom:18px;min-width:86px"};text-align:center"><div style="font:600 11px Inter;opacity:.8;letter-spacing:.12em">${esc(TX('slot'))}</div><div id="drSlot" style="font-size:40px;line-height:1.2;min-height:48px">·</div><div style="font:600 11px Inter;opacity:.75">${isTouch ? '🎮' : GP.connected ? 'Ⓐ' : esc(TX('spaceKey'))}</div></div>
      <div id="drCombo" style="position:absolute;right:16px;top:86px;font:800 22px Oswald,sans-serif;color:#7dffb0;text-shadow:0 2px 10px rgba(0,0,0,.6);opacity:0;transition:opacity .2s"></div>
      <div id="drMsg" style="position:absolute;left:50%;top:24%;transform:translateX(-50%);opacity:0;font:800 clamp(18px,2.8vw,30px) Oswald,sans-serif;letter-spacing:.04em;text-shadow:0 3px 14px rgba(0,0,0,.65);text-align:center;white-space:nowrap"></div>
      <div id="drCount" class="big" style="position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:clamp(70px,14vw,170px);text-shadow:0 6px 30px rgba(0,0,0,.6);opacity:0"></div>
      <div id="drCard" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(88vw,640px);text-align:center;opacity:0;transition:opacity .5s">
        <div style="font:700 clamp(12px,1.6vw,16px) Inter;letter-spacing:.3em;color:#7de0ff">${esc(TX('kicker'))}</div>
        <div class="big" style="font-size:clamp(30px,5.6vw,64px);margin:8px 0 6px;text-shadow:0 4px 22px rgba(0,0,0,.6)">${esc(TX('title'))}</div>
        <div style="font:600 clamp(13px,1.7vw,17px)/1.45 Inter;text-shadow:0 2px 10px rgba(0,0,0,.8)">${esc(TX('goal'))}</div>
        <div class="bx" style="display:inline-block;margin-top:14px;font:600 clamp(12px,1.5vw,14px)/1.6 Inter;text-align:left">${(isTouch ? TX('ctlTouch') : GP.connected ? TX('ctlPad') : TX('ctlKeys')).map(s => '• ' + esc(s)).join('<br>')}</div>
        <div style="margin-top:12px;font:600 13px/1.5 Inter;opacity:.85">${esc(TX('legend'))}</div></div>
      <div id="drBanner" style="position:absolute;left:0;right:0;top:28%;text-align:center;opacity:0;transition:opacity .6s"><div id="drBanA" class="big" style="font-size:clamp(36px,7vw,88px);color:#7de0ff;text-shadow:0 6px 30px rgba(0,0,0,.55)"></div><div id="drBanB" style="font:700 clamp(15px,2.1vw,24px)/1.4 Inter;margin:10px auto 0;max-width:min(86vw,900px);text-shadow:0 3px 14px rgba(0,0,0,.8)"></div><div id="drBanC" style="font:600 clamp(12px,1.5vw,16px) Inter;margin-top:8px;opacity:.85;text-shadow:0 2px 10px rgba(0,0,0,.8)"></div></div>
      <div id="drTitle" style="position:absolute;left:0;right:0;top:18%;text-align:center;opacity:0;transition:opacity 1s"><div style="font:700 clamp(12px,1.6vw,16px) Inter;letter-spacing:.35em;color:#7de0ff">${esc(TX('kicker'))}</div><div class="big" style="font-size:clamp(34px,6.5vw,76px);margin-top:8px;text-shadow:0 5px 26px rgba(0,0,0,.6)">${esc(TX('introTitle'))}</div><div style="font:600 clamp(13px,1.8vw,19px) Inter;margin-top:6px;letter-spacing:.12em;text-shadow:0 2px 12px rgba(0,0,0,.8)">${esc(TX('introSub'))}</div></div>
      <div style="position:absolute;left:0;right:0;bottom:12vh;display:flex;justify-content:center"><div id="drLine" style="display:none;background:var(--pan,rgba(10,14,24,.86));clip-path:polygon(0 0,100% 0,calc(100% - 14px) 100%,0 100%);border-left:4px solid var(--ac,#ffd400);max-width:min(84vw,860px);padding:12px 32px 12px 18px;font:600 clamp(14px,2vw,20px)/1.4 Inter;text-align:left"></div></div>
      <div id="drFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .6s"></div>
      <div id="drSkip" style="position:absolute;right:18px;bottom:16px;padding:7px 20px 7px 16px;background:var(--pan,rgba(10,14,24,.86));clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%);font:600 12.5px Inter,sans-serif;display:none">${UI.icon('play')} ${esc(T('ui.skipCine'))}</div>`;
    const dots = el.querySelector('#drDots'); R.dots = R.all.map((r, i) => { const d = document.createElement('i'); d.style.cssText = `position:absolute;top:${i ? -4 : -5}px;width:${i ? 12 : 16}px;height:${i ? 12 : 16}px;margin-left:${i ? -6 : -8}px;border-radius:50%;border:2px solid #fff;background:${i ? '#ff4a3a' : '#2ad0ff'};${i ? '' : 'z-index:2;'}box-shadow:0 1px 6px rgba(0,0,0,.5)`; dots.appendChild(d); return d; });
    R.ui = el;
    try { const b = +localStorage.getItem('eowt_dr_best'); if (b) $('drBest').textContent = '🏆 ' + clock(b); } catch (e) {}
    if (isTouch) { const tch = $('touch'); tch.classList.remove('hidden'); ['tTalk', 'tCrouch', 'tUse', 'tFire', 'tMega', 'tPhone', 'tCam'].forEach(i => $(i) && $(i).classList.add('hidden')); ['tJump', 'tSprint', 'tPause'].forEach(i => $(i) && $(i).classList.remove('hidden'));
      R.tJ = e => { R.useKey = true; e.stopPropagation(); }; R.tS = e => { R.touchTurbo = e.type === 'pointerdown'; e.stopPropagation(); }; R.tP = e => { if (R.mode === 'race' || R.mode === 'count') togglePause(); e.stopPropagation(); };
      $('tJump').addEventListener('pointerdown', R.tJ); $('tSprint').addEventListener('pointerdown', R.tS); $('tSprint').addEventListener('pointerup', R.tS); $('tSprint').addEventListener('pointercancel', R.tS); $('tPause').addEventListener('pointerdown', R.tP, true); }
  }
  function msg(t, sec) { if (!R || !R.ui) return; const m = $('drMsg'); m.textContent = t; m.style.opacity = 1; m.style.transform = 'translateX(-50%) scale(1.08)'; setTimeout(() => m && (m.style.transform = 'translateX(-50%) scale(1)'), 120); R.msgT = sec || 1.6; }
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0') + '.' + Math.floor(t * 10 % 10);
  const prog = r => r.fin ? 1e6 - r.finT * 10 : r.s;
  // speed lines: thin streaks that rush out from the centre toward the edges, longer and brighter with speed, gold-tinted on a boost; clear in the middle, where the drone flies
  function speedLines(dt, k, gold) { const cv = $('drSpeedL'); if (!cv) return; const S = R.spd || (R.spd = {k:0, p:[]}); S.k += (k - S.k) * (1 - Math.exp(-dt * 5));
    cv.style.opacity = S.k > 0.01 ? 1 : 0; if (S.k <= 0.01) return;
    const W = Math.round(cv.clientWidth / 2) || 640, H = Math.round(cv.clientHeight / 2) || 360; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const q = cv.getContext('2d'), cx = W / 2, cy = H * 0.47, D = Math.hypot(W, H) / 2; q.clearRect(0, 0, W, H);
    while (S.p.length < 90) S.p.push({a:Math.random() * 6.283, r:0.3 + Math.random() * 0.7, v:0.8 + Math.random() * 1.2, w:0.6 + Math.random() * 1.2});
    q.lineCap = 'round'; const n = Math.round(30 + 60 * S.k);
    for (let i = 0; i < n; i++) { const p = S.p[i]; p.r += dt * p.v * (0.9 + S.k * 1.6); if (p.r > 1.1) { p.r = 0.3 + Math.random() * 0.15; p.a = Math.random() * 6.283; p.v = 0.8 + Math.random() * 1.2; }
      const r0 = p.r * D, len = D * (0.05 + 0.16 * S.k) * p.v, ca = Math.cos(p.a), sa = Math.sin(p.a) * 0.92, f = Math.min(1, (p.r - 0.3) / 0.25) * Math.min(1, (1.1 - p.r) / 0.2);
      const g = q.createLinearGradient(cx + ca * r0, cy + sa * r0, cx + ca * (r0 + len), cy + sa * (r0 + len)), c = gold ? '255,226,140' : '190,240,255';
      g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(1, 'rgba(' + c + ',' + (0.85 * f * S.k).toFixed(3) + ')'); q.strokeStyle = g; q.lineWidth = p.w * (0.9 + S.k * 0.9);
      q.beginPath(); q.moveTo(cx + ca * r0, cy + sa * r0); q.lineTo(cx + ca * (r0 + len), cy + sa * (r0 + len)); q.stroke(); }
    // a faint coloured edge, as if the air at the borders of the view were thickening
    const vg = q.createRadialGradient(cx, cy, D * 0.55, cx, cy, D * 1.05); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, gold ? 'rgba(255,190,60,' + (0.3 * S.k).toFixed(3) + ')' : 'rgba(40,190,255,' + (0.22 * S.k).toFixed(3) + ')'); q.fillStyle = vg; q.fillRect(0, 0, W, H); }
  function hudTick(dt) { $('drUI').dataset.on = R.mode === 'finish' || R.mode === 'lose' ? 0 : 1;
    const h = R.hero; if (R.msgT > 0) { R.msgT -= dt; if (R.msgT <= 0) $('drMsg').style.opacity = 0; } if (R.wallT > 0) R.wallT -= dt;
    const pl = prog(h) >= prog(R.rival) ? 1 : 2;
    if (pl !== R.shownPl) { if (R.shownPl && R.mode === 'race') { msg(pl === 1 ? '⬆ ' + TX('overtake') : '⬇ ' + TX('overtaken'), 1.1); sfx(pl === 1 ? 880 : 330, 0.15, 'triangle', 0.04); } R.shownPl = pl; $('drPos').innerHTML = pl + '<span style="font-size:.5em">º/2</span>'; $('drPos').style.color = pl === 1 ? '#7dffb0' : '#fff'; }
    $('drTime').textContent = clock(Math.max(0, R.t)); $('drSpd').textContent = Math.round(h.v * 3.6); $('drAlt').textContent = '⬍ ' + Math.round(h.y) + ' m';
    $('drBar').style.width = (cl(h.s / C.FIN, 0, 1) * 100).toFixed(1) + '%'; R.all.forEach((r, i) => { R.dots[i].style.left = (cl(r.s / C.FIN, 0, 1) * 100).toFixed(2) + '%'; });
    const b = $('drBat'); b.style.width = (h.bat * 100).toFixed(0) + '%'; b.style.background = h.bat < 0.15 ? '#ff4a3a' : h.solar ? 'linear-gradient(90deg,#ffd400,#fff27a)' : 'linear-gradient(90deg,#3cff8a,#b8ff3c)'; $('drBatT').textContent = (h.solar ? '☀️ ' : '') + Math.round(h.bat * 100) + '%';
    if (h.bat < 0.12 && !R.lowMsg) { R.lowMsg = 1; msg('🪫 ' + TX('lowBat'), 2); } if (h.bat > 0.3) R.lowMsg = 0;
    const fx = []; if (h.boostT > 0) fx.push('⚡' + h.boostT.toFixed(1)); if (h.shieldT > 0) fx.push('🛡️' + Math.ceil(h.shieldT)); if (h.magnetT > 0) fx.push('🧲' + Math.ceil(h.magnetT)); if (h.ghostT > 0) fx.push('👻' + Math.ceil(h.ghostT)); if (h.slipT > 0) fx.push('🌀'); if (h.turbo) fx.push('🔥'); $('drFx').textContent = fx.join('  ');
    $('drSlot').textContent = h.slot ? TOK[h.slot][0] : '·'; const cb = $('drCombo'); if (h.combo >= 1) { const n3 = 3 - h.combo % 3, n5 = 5 - h.combo % 5, nx = Math.min(n3, n5); cb.innerHTML = '✦ ' + h.combo + 'x<div style="font:700 12px Inter;color:#fff;opacity:.85;text-align:right">🔋 +' + (n5 <= n3 ? 25 : 10) + '% ' + TX('streakNext', {n:nx}) + '</div>'; cb.style.opacity = 1; } else cb.style.opacity = 0;
    if (R.batFx > 0) { R.batFx = Math.max(0, R.batFx - dt * 1.5); b.parentNode.style.boxShadow = '0 0 ' + (14 * R.batFx).toFixed(0) + 'px rgba(60,255,138,' + R.batFx.toFixed(2) + ')'; }
    speedLines(dt, h.boostT > 0 ? 1 : h.turbo ? 0.62 : cl((h.v - 26) / 14, 0, 0.35), h.boostT > 0);
    const z = zoneAt(h.s); if (z !== R.zone) { R.zone = z; $('drZone').textContent = TX('zones')[z].toUpperCase(); if (R.mode === 'race' && R.t > 1) msg('📍 ' + TX('zones')[z], 1.8); }
  }

  // ---------------- poses and the camera
  function pose(r, dt) {
    P(r.s, r.x, r.y, r.rig.position); const h = headAt(r.s);
    r.tilt = mix(r.tilt, -r.vx * 0.045, 1 - Math.exp(-dt * 8)); r.pitch = mix(r.pitch, -0.18 - r.v * 0.004 + r.vy * 0.02, 1 - Math.exp(-dt * 6));
    if (r.spin > 0) r.spin = Math.max(0, r.spin - dt * 1.3);
    r.rig.rotation.set(r.pitch + Math.sin(R.T * 40) * (r.empT > 0 ? 0.08 : 0), h - Math.atan2(r.vx, Math.max(6, r.v)) * 0.6 + r.spin * 9, r.tilt + Math.sin(R.T * 2.1 + (r === R.hero ? 0 : 2)) * 0.02 + (r.empT > 0 ? Math.sin(R.T * 33) * 0.12 : 0));
    r.rot.forEach((p, i) => p.rotation.y += dt * (60 + r.v * 2) * (i % 2 ? 1 : -1));
    if (r.bubble) { r.bubble.visible = r.shieldT > 0; r.bubble.material.opacity = 0.18 + Math.sin(R.T * 6) * 0.06; }
    if (r.trail) r.trail.visible = false; jetFx(r, dt);
    r.g.traverse(o => { if (o.isMesh && o.material && o.material._ghost !== undefined) o.material.opacity = r.ghostT > 0 ? 0.4 : 1; });
    // the shadow: on the ground, the water or the roofs below
    const gy = groundAt(r.s, r.x, r.y); P(r.s, r.x, gy + 0.06, r.sh.position); const hh = Math.max(0, r.y - gy), k = 1 / (1 + hh * 0.08); r.sh.scale.set(1.8 * k, 1, 1.8 * k); r.sh.material.opacity = 0.45 * k; r.sh.visible = hh < 40;
  }
  const camP = V(), camL = V();
  function chase(dt, snap) { const h = R.hero, hd = headAt(h.s), back = 6.2 + h.v * 0.06, fov = 62 + cl((h.v - 24) * 0.7, 0, 16);
    P(h.s - back, h.x * 0.75, h.y + 1.7 + Math.max(0, -h.vy) * 0.05, _v); const lo = groundAt(h.s - back, h.x * 0.75, h.y + 0.5) + 1.2; if (_v.y < lo) _v.y = lo;
    P(h.s + 14, h.x * 0.9, h.y + 0.2, _w);
    if (snap) { camP.copy(_v); camL.copy(_w); } else { camP.lerp(_v, 1 - Math.exp(-dt * 7)); camL.lerp(_w, 1 - Math.exp(-dt * 9)); }
    // under a bridge the camera follows the drone through the arch instead of rising into the stone
    if (h.y < 2.9) for (const [bs, au] of R.arches) { const d = Math.abs(h.s - back - bs); if (d > 6) continue; const cap = au(Math.min(6.4, Math.abs(h.x * 0.75))) - 0.4, u = cl((d - 2) / 4, 0, 1), top = mix(cap, 40, u * u * (3 - 2 * u)); if (camP.y > top) camP.y = top; }
    const sh = E.cam.shake || 0; if (sh > 0) E.cam.shake = Math.max(0, sh - dt * 1.6);
    camera.position.copy(camP).add(V((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh)); camera.lookAt(camL); camera.rotation.z += h.tilt * 0.35;
    camera.fov = mix(camera.fov, fov, 1 - Math.exp(-dt * 3)); camera.updateProjectionMatrix(); }
  function entities(dt) {
    for (const f of R.anim) f(dt, R.T);
    for (const p of R.tokens) { if (p.taken) { p.back -= dt; if (p.back <= 0) { p.taken = false; p.m.visible = true; } continue; } p.m.rotation.y += dt * 1.6; p.m.position.y = p.y0 + Math.sin(R.T * 2 + p.s) * 0.25; }
    for (const g of R.rings) { if (g.flash > 0) { g.flash -= dt * 2; g.m.scale.setScalar((g.sc || 1) * (1 + (1 - Math.max(0, g.flash)) * 0.4)); g.m.material.opacity = Math.max(0.15, g.flash); } else if (g.done.hero === 1) g.m.material.opacity = 0.18; else if (g.done.hero === -1) g.m.material.opacity = 0.08; g.m.rotation.z += dt * (g.gold ? 1.2 : 0.4); }
    for (let i = R.fx.length - 1; i >= 0; i--) { const f = R.fx[i]; f.t += dt; if (!f.m) { f.m = EFX.burstShell('#ff4fd8'); f.m.position.copy(f.p); scene.add(f.m); }
      f.m.scale.setScalar(1 + f.t * 60); f.m.material.opacity = Math.max(0, 0.5 - f.t * 0.6); if (f.t > 0.9) { scene.remove(f.m); R.fx.splice(i, 1); } }
  }
  function sounds() { const h = R.hero; SFX.loop('drone', 'veh_drone_loop', {vol:R.mode === 'race' ? 0.8 : 0.4, rate:0.85 + Math.min(0.55, h.v * 0.012) + (h.turbo ? 0.1 : 0)}); }

  // ---------------- the race, the finish, losing, pausing
  function race(dt) {
    const h = R.hero, k = R.autoHero ? Object.assign(aiCtrl(h, dt), {use:!!h.slot && Math.random() < 0.02}) : input(); if (k.pause) return togglePause();   // autoHero: the test pilot
    if (k.use && h.slot && !h.fin) use(h, h.slot);
    R.t += dt; step(h, dt, h.fin ? {sx:-h.x * 0.1, sy:0, turbo:false} : k); step(R.rival, dt, R.rival.fin ? {sx:0, sy:0} : aiCtrl(R.rival, dt));
    for (const r of R.all) { hitTest(r); if (r.s > C.L - 4) { r.s = C.L - 4; r.v = 0; } }
    { const a = h, b = R.rival; if (Math.abs(a.s - b.s) < 1.4 && Math.hypot(a.x - b.x, a.y - b.y) < 1.3) { const dx = (a.x - b.x) || 0.1, dy = a.y - b.y, l = Math.hypot(dx, dy) || 1; a.x += dx / l * 0.3; b.x -= dx / l * 0.3; a.y += dy / l * 0.2; b.y -= dy / l * 0.2; } }
    for (const r of R.all) if (!r.fin && r.s >= C.FIN) { r.fin = true; r.finT = R.t; R.order.push(r); r.place = R.order.length;
      if (r === h) { if (r.place === 1) win(); else R.loseT = 1.0; } else if (r.place === 1) { msg('🏁 ' + TX('rivalWon'), 3); R.loseT = 5.5; } }
    if (R.loseT !== undefined && R.loseT !== null && R.mode === 'race') { R.loseT -= dt; if (R.loseT <= 0) { R.loseT = null; lose(); } }
  }
  function win() { R.mode = 'finish'; R.ft = 0; S('crowd_cheer', {vol:0.8}); S('ui_mission_complete', {must:true}); $('drSkip').style.display = '';
    E.drWon = true; $('drBanA').textContent = TX('won'); $('drBanB').textContent = TX('wonSub'); $('drBanC').textContent = '⏱ ' + clock(R.t) + ' · ' + TX('gap', {t:'+' + Math.max(0, (C.FIN - R.rival.s) / Math.max(10, R.rival.v)).toFixed(1)}); $('drBanner').style.opacity = 1; msg('', 0.01);
    try { const best = +localStorage.getItem('eowt_dr_best') || 0; if (!best || R.t < best) localStorage.setItem('eowt_dr_best', R.t.toFixed(2)); } catch (e) {} }
  function lose() { R.mode = 'lose';
    ovl(`<div class="card" style="max-width:520px"><div class="hd"><span>${esc(TX('title'))}</span><span>🏁</span></div><div class="bd"><h2 style="margin:0 0 8px">${esc(TX('loseTitle'))}</h2><p>${esc(TX('loseText'))}</p></div>
      <div class="ft"><button class="btn alt" id="drSkipB">${esc(TX('skip'))}</button><button class="btn" id="drRetry">${esc(TX('retry'))}</button></div></div>`);
    $('drRetry').onclick = () => { closeOvl(); restart(); }; $('drSkipB').onclick = () => { closeOvl(); end(); }; }
  function grid() { const h = R.hero, r = R.rival; Object.assign(h, {s:START_S, x:-2.2, y:yAt(START_S) - 1.6, v:0, vx:0, vy:0, bat:1, boostT:0, shieldT:0, magnetT:0, ghostT:0, stunT:0, empT:0, ringV:0, combo:0, slot:null, slipT:0, fin:false, hit:{}, spin:0});
    Object.assign(r, {s:START_S, x:2.2, y:yAt(START_S) - 1.6, v:0, vx:0, vy:0, bat:1, boostT:0, shieldT:0, magnetT:0, ghostT:0, stunT:0, empT:0, ringV:0, combo:0, slot:null, slipT:0, fin:false, hit:{}, spin:0}); r.ai = {t:0, tx:2.2, ty:yAt(START_S), miss:{}, emp:false}; h.ai = {t:0, tx:-2.2, ty:yAt(START_S), miss:{}, emp:false}; h.skill = 0.95;
    R.order = []; R.t = 0; R.loseT = null; R.shownPl = 0; R.rings.forEach(g => { g.done = {}; g.flash = 0; g.m.material.opacity = g.op0; g.m.scale.setScalar(g.sc || 1); }); R.batFx = 0; R.tokens.forEach(p => { p.taken = false; p.m.visible = true; }); }
  function restart() { grid(); R.mode = 'count'; R.ct = 0; chase(0, true); $('drBanner').style.opacity = 0; }
  function togglePause() { if (!R || R.paused) return; R.paused = true; const back = () => { R.paused = false; GPS.prev = Array(20).fill(true); };
    E.pauseChallenge({state:'dronerace', status, name:TX('title'), touch:isTouch && [['🕹', TX('ctlTouch')[0].replace(/^[^:：]*[:：]\s*/, ''), MOB.L('moveD')], [MOB.ic('bolt'), MOB.L('turbo'), ''], [MOB.ic('bag'), MOB.L('item'), '']], cmds:() => E.cmdLines(TX('title'), TX('ctlKeys'), TX('ctlPad'), TX('ctlTouch')), resume:back, restart() { back(); restart(); }, skip() { back(); end(); }}); }
  function status() { const h = R.hero, n = 1 + R.all.filter(r => r !== h && (r.fin || prog(r) > prog(h))).length, k = cl(h.s / C.FIN, 0, 1); return {id:'china', kicker:TX('kicker'), title:TX('title'), hero:T('china.hero'), t:R.t || 0, tiles:[['cup', n + '/' + R.all.length, TX('place')]], goal:TX('goal'), rows:[{k:'flag', t:TX('finishGate'), v:Math.floor(k * 100) + '%', p:k}]}; }
  // the finish film: through the gate in slow motion, the drone hovers over the lake as the fireworks go up, then both drones fly home across the park
  // and land on their pads beside Lin and Zhao Feng on the factory roof; Zhao Feng keeps his word
  const HOME_T = 9.5;
  function finish(dt) {
    const h = R.hero, r = R.rival, ft = (R.ft += dt), sl = ft < 2.4 ? 0.35 + ft * 0.12 : 1, d2 = dt * sl, roofY = yAt(START_S) - 3.4;
    if (ft < 7) { step(h, d2, {sx:-h.x * 0.08, sy:cl((yAt(h.s) + 2 - h.y) * 0.4, -1, 1), turbo:false}); if (!r.fin) { step(r, d2, aiCtrl(r, d2)); if (r.s >= C.FIN) { r.fin = true; r.finT = R.t; } } else step(r, d2, {sx:0, sy:cl((yAt(r.s) + 2 - r.y) * 0.4, -1, 1)}); }
    R.T += d2; entities(d2); if (ft < 7) R.all.forEach(q => pose(q, d2)); else homeward(dt, ft - 7, roofY);
    if (ft > 0.3 && !R.fw1) { R.fw1 = true; fireworks(); } if (ft > 2.4 && !R.fw2) { R.fw2 = true; fireworks(); }
    const hp = h.rig.position;
    if (ft < 3.6) { P(C.FIN + 5, wAt(C.FIN) * 0.55, yAt(C.FIN) + 1.5, _v); camera.position.lerp(_v, ft < 0.05 ? 1 : 1 - Math.exp(-dt * 5)); camera.lookAt(hp); camera.fov = mix(camera.fov, 44, 1 - Math.exp(-dt * 3)); camL.copy(hp); }
    else if (ft < 7) { const a = (ft - 3.6) / 3.4, ang = headAt(h.s) + Math.PI * (0.3 + a * 0.9); _v.set(hp.x + Math.sin(ang) * 5.5, hp.y + 0.8 + a, hp.z + Math.cos(ang) * 5.5); camera.position.lerp(_v, 1 - Math.exp(-dt * 3)); camera.lookAt(hp); camL.copy(hp); camera.fov = mix(camera.fov, 50, 1 - Math.exp(-dt * 2)); }
    else { const k = cl((ft - 7) / HOME_T, 0, 1), H = R.home[0];
      if (k < 0.7) { _w.set(H.p3.x - H.p0.x, 0, H.p3.z - H.p0.z).normalize(); _v.copy(hp).addScaledVector(_w, -9).add(V(0, 3.6, 0)); camera.position.lerp(_v, 1 - Math.exp(-dt * 2.5)); camL.lerp(hp, 1 - Math.exp(-dt * 6)); camera.fov = mix(camera.fov, 58, 1 - Math.exp(-dt * 2)); }
      else { P(START_S + 3.5, 7.5, roofY + 2.8, _v); camera.position.lerp(_v, 1 - Math.exp(-dt * 1.6)); P(START_S - 5, -0.5, roofY + 1.15, _w); camL.lerp(_w, 1 - Math.exp(-dt * 2)); camera.fov = mix(camera.fov, 50, 1 - Math.exp(-dt * 1.5)); }
      camera.lookAt(camL); }
    camera.updateProjectionMatrix();
    if (ft > 6.2 && !R.ban2) { R.ban2 = true; $('drBanner').style.opacity = 0; }
    const L = R.landT;
    if (L !== undefined) {
      if (R.ft > L + 0.5 && !R.greet) { R.greet = true; R.zfA = 'cheer'; R.linA = 'idle'; const lp = R.lin.root.position, zp = R.zf.root.position; R.lin.root.rotation.y = Math.atan2(zp.x - lp.x, zp.z - lp.z); R.zf.root.rotation.y = Math.atan2(lp.x - zp.x, lp.z - zp.z); fireworks(true); S('crowd_cheer', {vol:0.5}); }
      if (R.ft > L + 1.8 && !R.ban3) { R.ban3 = true; R.zfA = 'bizTalk'; R.zf.sayText = TX('promiseSub'); R.zf.sayDur = 3.2; R.zf.talkT = 3.2; R.zfTalkEnd = R.ft + 3.2; $('drBanA').textContent = TX('promise'); $('drBanB').textContent = TX('promiseSub'); $('drBanC').textContent = ''; $('drBanner').style.opacity = 1; }
      if (R.ft > L + 4.2) R.linA = 'greet'; if (R.ft > L + 5.0) R.zfA = 'idle';
      if (R.ft > L + 6.4 && !R.fade) { R.fade = true; const f = $('drFade'); f.style.background = '#fff'; f.style.transition = 'opacity 1.2s'; f.style.opacity = 1; }
      if (R.ft > L + 7.8) { R.skipReq = false; return end(); } }
    if (R.skipReq && ft > 0.8) { R.skipReq = false; end(); }
  }
  // the flight home: a curve up out of the park, over the plaza and down onto the pad; the rotors run down after touching
  function homeward(dt, u, roofY) {
    if (!R.home) R.home = R.all.map((q, i) => { const p0 = q.rig.position.clone(), p3 = P(START_S, i ? 2.2 : -2.2, roofY + 0.42, V()), up = Math.max(p0.y, p3.y) + 10;
      q.sh.visible = false; if (q.trail) q.trail.visible = false; if (q.bubble) q.bubble.visible = false; q.g.traverse(o => { if (o.isMesh && o.material && o.material._ghost !== undefined) o.material.opacity = 1; });
      return {q, p0, p1:V(p0.x, up, p0.z), p2:V(p3.x, up + 4, p3.z), p3, yaw:q.rig.rotation.y, delay:i ? 0.6 : 0, spin:70, sx:i ? 2.2 : -2.2}; });
    const bz = (H, t, o) => { const m = 1 - t; return o.set(0, 0, 0).addScaledVector(H.p0, m * m * m).addScaledVector(H.p1, 3 * m * m * t).addScaledVector(H.p2, 3 * m * t * t).addScaledVector(H.p3, t * t * t); };
    const a = V(), b = V();
    for (const H of R.home) { const q = H.q, k = cl((u - H.delay) / (HOME_T - H.delay), 0, 1), e = k * k * (3 - 2 * k);
      bz(H, e, a); bz(H, Math.min(1, e + 0.01), b); q.v = a.distanceTo(q.rig.position) / Math.max(dt, 1e-3); q.rig.position.copy(a);
      const want = k < 0.9 && Math.hypot(b.x - a.x, b.z - a.z) > 1e-3 ? Math.atan2(b.x - a.x, b.z - a.z) : headAt(START_S); let d = want - H.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); H.yaw += d * (1 - Math.exp(-dt * 3));
      const lean = Math.sin(k * Math.PI) * 0.22; q.rig.rotation.set(-lean, H.yaw, Math.sin(R.T * 2.1 + H.sx) * 0.02 * (1 - k));
      if (k >= 1) { H.spin *= Math.exp(-dt * 1.4); if (!H.landed) { H.landed = true; q.v = 0; P(START_S, H.sx, roofY + 0.06, q.sh.position); q.sh.scale.set(1.5, 1, 1.5); q.sh.material.opacity = 0.45; q.sh.visible = true; if (q === R.hero) { R.landT = R.ft; S('ui_goal_tick') || sfx(660, 0.12, 'square', 0.04); } } }
      q.rot.forEach((p, i) => p.rotation.y += dt * H.spin * (i % 2 ? 1 : -1)); }
  }
  function fireworks(home) { for (let k = 0; k < 5; k++) setTimeout(() => { if (!R) return; if (home) P(START_S + rand(-40, 40), rand(-50, 50), yAt(START_S) + rand(20, 40), _v); else P(C.FIN + rand(20, 70), rand(-50, 50), yAt(C.FIN) + rand(30, 55), _v); burst(E.confetti, _v.x, _v.y, _v.z, 140, 14, k % 2 ? SPARK : CC); sfx(200 + k * 80, 0.3, 'sawtooth', 0.03, 60); }, k * 280); }
  // ---------------- turbo: two light ribbons that stream from the rear rotors along the path actually flown (white-hot at the drone, the pilot's colour as they fade),
  // a soft wide wake between them, a glow on each rear motor that flickers with the throttle, and a ring of pressure thrown back when the turbo kicks in
  const JET_V = `attribute float aA; attribute float aV; varying float vA; varying float vV; void main() { vA = aA; vV = aV; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const JET_F = `uniform vec3 uCol; uniform float uCore; varying float vA; varying float vV; void main() { float e = abs(vV * 2.0 - 1.0), soft = 1.0 - e * e;
    vec3 c = mix(uCol, vec3(1.0), pow(vA, 2.2) * uCore * (1.0 - e)); gl_FragColor = vec4(c * vA * soft, 1.0); }`;
  let GLOWT = null, RINGT = null;
  const glowTex = () => GLOWT || (GLOWT = canvasTex(64, 64, (q, w, h) => { const g = q.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.55)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h); }));
  const ringTex = () => RINGT || (RINGT = canvasTex(128, 128, (q, w, h) => { const g = q.createRadialGradient(w / 2, h / 2, w * 0.28, w / 2, h / 2, w / 2); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.55, 'rgba(255,255,255,.9)'); g.addColorStop(0.7, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(0, 0, w, h); }));
  function jetRibbon(col, core) { const N = 40, geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 2 * 3), aA = new Float32Array(N * 2), aV = new Float32Array(N * 2), ix = [];
    for (let i = 0; i < N; i++) { aV[i * 2] = 0; aV[i * 2 + 1] = 1; if (i < N - 1) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); geo.setAttribute('aV', new THREE.BufferAttribute(aV, 1)); geo.setIndex(ix);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({uniforms:{uCol:{value:new THREE.Color(col)}, uCore:{value:core}}, vertexShader:JET_V, fragmentShader:JET_F, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide}));
    m.frustumCulled = false; m.visible = false; m.renderOrder = 5; scene.add(m); return m; }
  const _jA = V(), _jB = V(), _jS = V(), _jC = V();
  function jetFx(r, dt) {
    if (!r.jet) { const rival = r.kind !== 'hero', col = rival ? 0xff7a2a : 0x38d8ff, sp = (c, o) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex(), color:c, transparent:true, opacity:o, blending:THREE.AdditiveBlending, depthWrite:false})); m.visible = false; scene.add(m); return m; };
      r.jet = {I:0, on:false, hist:[], rib:[jetRibbon(col, 1), jetRibbon(col, 1), jetRibbon(col, 0.25)], glow:[sp(col, 1), sp(col, 1)], ring:sp(0xffffff, 0), ringT:0}; r.jet.ring.material.map = ringTex(); }
    const J = r.jet, want = r.boostT > 0 ? 1 : r.turbo ? 0.72 : r.slipT > 0 ? 0.45 : 0, firing = want > 0 && !r.fin && R.mode !== 'intro';
    J.I += ((firing ? want : 0) - J.I) * (1 - Math.exp(-dt * (firing ? 9 : 3.5)));
    // the two rear motors in the world (the rotor hubs behind the body), sampled every frame; a jump (a reset, the film's cuts) starts the trail over
    r.g.updateMatrixWorld(true); r.rot[2].getWorldPosition(_jA); r.rot[3].getWorldPosition(_jB);
    const H = J.hist, last = H[0]; if (last && last.a.distanceToSquared(_jA) > 36) H.length = 0;
    H.unshift({a:_jA.clone(), b:_jB.clone(), t:R.T}); while (H.length > 40 || (H.length > 2 && R.T - H[H.length - 1].t > 0.22)) H.pop();
    const show = J.I > 0.01 && H.length > 2;
    J.rib.forEach(m => m.visible = show); J.glow.forEach(m => m.visible = show);
    if (show) { const n = H.length, cam = camera.position, fl = 0.85 + 0.15 * Math.sin(R.T * 47 + (r.kind === 'hero' ? 0 : 1.3)) * Math.sin(R.T * 31);
      for (let k = 0; k < 3; k++) { const m = J.rib[k], P3 = m.geometry.attributes.position.array, A = m.geometry.attributes.aA.array, wide = k === 2, w0 = wide ? 0.55 : 0.13;
        for (let i = 0; i < 40; i++) { const j = Math.min(i, n - 1), u = j / Math.max(1, n - 1), pt = wide ? _jC.copy(H[j].a).add(H[j].b).multiplyScalar(0.5) : H[j][k ? 'b' : 'a'];
          const pj = H[Math.max(0, j - 1)][k ? 'b' : 'a'], pk = H[Math.min(n - 1, j + 1)][k ? 'b' : 'a']; _jS.subVectors(pj, pk); if (_jS.lengthSq() < 1e-6) _jS.set(0, 0, 1);
          const side = _jA.subVectors(cam, pt).cross(_jS).normalize(), w = w0 * (wide ? (0.6 + u * 1.4) : (1 - u * 0.65)) * (0.75 + J.I * 0.35) * (k < 2 ? fl : 1);
          P3[i * 6] = pt.x - side.x * w; P3[i * 6 + 1] = pt.y - side.y * w; P3[i * 6 + 2] = pt.z - side.z * w; P3[i * 6 + 3] = pt.x + side.x * w; P3[i * 6 + 4] = pt.y + side.y * w; P3[i * 6 + 5] = pt.z + side.z * w;
          const dc = pt.distanceTo(cam), a = (i >= n ? 0 : Math.pow(1 - u, wide ? 1.4 : 1.6)) * J.I * (wide ? 0.32 : 0.95) * Math.min(1, i / 1.5 + 0.35) * cl((dc - 2.2) / 3, 0, 1);   /* never smeared across the lens */ A[i * 2] = A[i * 2 + 1] = a; }
        m.geometry.attributes.position.needsUpdate = m.geometry.attributes.aA.needsUpdate = true; }
      r.rot[2].getWorldPosition(_jA); J.glow.forEach((g, i) => { g.position.copy(i ? _jB : _jA); g.scale.setScalar((0.55 + 0.35 * J.I) * fl); g.material.opacity = Math.min(1, J.I * 1.3); }); }
    // the pressure ring when the turbo (or a boost) kicks in
    if (firing && !J.on && J.I < 0.35) J.ringT = 0.38; J.on = firing;
    const rg = J.ring; if (J.ringT > 0) { J.ringT -= dt; const u = 1 - J.ringT / 0.38; rg.visible = true; _jC.copy(_jA).add(_jB).multiplyScalar(0.5); _jS.copy(_jC).sub(r.rig.position).setY(0).normalize(); rg.position.copy(_jC).addScaledVector(_jS, 0.4 + u * 1.6); rg.scale.setScalar(0.6 + u * 3.2); rg.material.opacity = (1 - u) * 0.7; rg.material.color.set(r.kind === 'hero' ? 0xbff4ff : 0xffd2b0); } else rg.visible = false;
  }
  // ---------------- the drones' bodies: the game's quadcopter model (white for Lin, carbon-and-red for Zhao Feng), spinning rotor discs, navigation lights, a shield bubble and a light trail
  function droneBody(rival) { const g = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = Math.PI; inner.scale.setScalar(1.15); g.add(inner);
    accLoad('models/drone.glb', sc => { sc.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals();
      if (rival) { o.material = o.material.clone(); const c = o.material.color || new THREE.Color(1, 1, 1); o.material.color = c.clone().multiply(new THREE.Color(0.32, 0.3, 0.32)); if (o.material.map) o.material.color.lerp(new THREE.Color(0xd8302a), 0.35); } } }); inner.add(sc); });
    const rot = new THREE.MeshBasicMaterial({color:rival ? 0x5a1810 : 0x303438, transparent:true, opacity:0.22, depthWrite:false, side:THREE.DoubleSide}), rotors = [];
    for (const [x, y, z] of [[-0.372, 0.238, -0.25], [0.364, 0.238, -0.255], [-0.362, 0.23, 0.312], [0.35, 0.23, 0.318]]) { const pr = new THREE.Group(); pr.position.set(x, y, z); inner.add(pr); const disc = mesh(new THREE.CircleGeometry(0.17, 20), rot, pr, 0, 0.004, 0); disc.rotation.x = -Math.PI / 2; const bl = mesh(CG.box, toon(0x1a1c1e, {roughness:0.5}), pr, 0, 0.006, 0); bl.scale.set(0.32, 0.004, 0.025); rotors.push(pr); }
    // navigation lights: red port, green starboard, white strobe; a coloured stripe so the two drones read apart
    for (const [x, c] of [[-0.42, 0xff2020], [0.42, 0x20ff60]]) { const l = mesh(CG.sph, new THREE.MeshBasicMaterial({color:c, toneMapped:false}), inner, x, 0.22, -0.28); l.scale.setScalar(0.035); }
    const st = mesh(CG.sph, new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false}), inner, 0, 0.3, 0.1); st.scale.setScalar(0.03);
    const band = mesh(CG.box, new THREE.MeshBasicMaterial({color:rival ? 0xff3a20 : 0x20c8ff, toneMapped:false}), inner, 0, 0.28, 0); band.scale.set(0.5, 0.01, 0.08);
    g.scale.setScalar(1.6);
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.75, 40, 28), EFX.bubbleMat('#60c8ff')); bubble.visible = false; g.add(bubble);
    const trail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 2.4, 12, 1, true).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color:rival ? 0xff6a30 : 0x40e0ff, transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false})); trail.position.set(0, 0.2, -1.5); trail.visible = false; g.add(trail);
    return {g, rotors, bubble, trail, strobe:st}; }

  // ---------------- entry and exit
  let onDone = null, lastLin = null;
  function play(done) { E.drWon = false; lastLin = null; ['cnCall', 'cnUI'].forEach(id => { const cc = document.getElementById(id); if (cc) cc.remove(); });
    onDone = done; E.state = 'dronerace'; closeOvl(); $('title').classList.add('hidden');
    const CP = PHASES.find(p => p.id === 'china'); E.phase = {id:'dronerace', npcRegion:'chn', npcGeneric:false, sky:{}};
    newScene({top:0x2a80d8, bot:0xd8ecf8, fog:0xd0e4f2, sunPos:[-300, 260, -900], clouds:14, fogNear:300, fogFar:3000, sun:2.1}); if (window.FXP) FXP.setLook('dronerace');
    renderer.setClearColor(0xa8d0ee, 1);
    R = {T:0, t:0, mode:'intro', it:0, obst:[], rings:[], tokens:[], slips:[], updrafts:[], solar:[], roofs:{}, lows:[], dips:[], arches:[], frames:[], wet:[], tg:{}, bld:{}, anim:[], fx:[], crowd:[], order:[], msgT:0, wallT:0};
    course(); R.near0 = camera.near; camera.near = 0.35; camera.updateProjectionMatrix();   /* a deeper depth buffer for the whole city: distant surfaces close together stop flickering */
    try { buildWorld(); } catch (e) { console.error(e); }
    const hb = droneBody(false), rb = droneBody(true);
    R.hero = pilot('hero', hb.g); R.rival = pilot('rival', rb.g); R.all = [R.hero, R.rival];
    for (const [r, b] of [[R.hero, hb], [R.rival, rb]]) { r.rot = b.rotors; r.bubble = b.bubble; r.trail = b.trail; r.strobe = b.strobe; }
    R.rival.skill = 0.85;
    // the pilots on the factory roof, with their remotes
    const lin = makeChar(Object.assign({}, CP.hero)); lin.keepLod = true; E.player.c = lin; E.player.vehicle = null; scene.add(lin.root); try { const t2 = giveTools(lin); Object.keys(t2).forEach(n => t2[n].visible = n === 'phone'); } catch (e) {}
    const zf = makeChar(Object.assign(outfit('business', false), {extras:[], npc:'npc_zhao'})); zf.keepLod = true; scene.add(zf.root); try { const t3 = giveTools(zf); Object.keys(t3).forEach(n => t3[n].visible = false); } catch (e) {}
    R.lin = lin; R.zf = zf; zf.mouthAmp = 0.9;   /* a measured speaker: his jaw opens a little less than the default */ const roofY = yAt(START_S) - 3.4;
    P(START_S - 9, -1.75, roofY, lin.root.position); P(START_S - 9, 1.75, roofY, zf.root.position);
    R.fakeV = {vF:0, pos:V()}; E.player.vehicle = R.fakeV;
    grid(); hud(); R.all.forEach(r => pose(r, 0.016)); chase(0, true);
    ['veh_drone_loop', 'ui_powerup', 'ui_goal_tick', 'ref_whistle', 'crowd_cheer', 'char_hurt', 'ui_mission_complete', 'tool_phone_ring'].forEach(n => { try { SFX_META[n] && SFX.pack(SFX_META[n].p); } catch (e) {} });
    M.play('guzheng', 1);
    addEventListener('keydown', onKey, true); canvas.addEventListener('pointerdown', onTap);
  }
  function end() {
    if (!R) return; const done = onDone; onDone = null;
    removeEventListener('keydown', onKey, true); canvas.removeEventListener('pointerdown', onTap);
    if (R.tJ) { $('tJump').removeEventListener('pointerdown', R.tJ); $('tSprint').removeEventListener('pointerdown', R.tS); $('tSprint').removeEventListener('pointerup', R.tS); $('tSprint').removeEventListener('pointercancel', R.tS); $('tPause').removeEventListener('pointerdown', R.tP, true); $('touch').classList.add('hidden'); }
    if (R.ui) R.ui.remove(); closeOvl(); try { CINE._k.restoreHud(R.was); } catch (e) {} try { SFX.stopLoop('drone'); } catch (e) {}
    E.player.vehicle = null; camera.near = (R && R.near0) || 0.1; camera.updateProjectionMatrix();
    // Lin stays on the Lanyun roof for the call to Léa that closes the map: facing along the course, so the call's camera shows her with the city behind
    lastLin = null; if (R.lin && R.lin.root.parent) { lastLin = R.lin; lastLin.root.rotation.y = headAt(START_S); E.player.pos.copy(lastLin.root.position); if (R.zf) R.zf.root.visible = false; }
    const seen = R.fin3 || R.greet || R.mode === 'finish', zf = R.zf, lin = R.lin; R = null; if (!done) return;
    if (seen && lin && zf && zf.root.parent && window.REEL) { try { roofNews(lin, zf, done); return; } catch (err) { console.error(err); } } done();
  }
  // ---------------- World News on the roof: the reporter, live among the pilots, on what technology shows and people change. A little drone has the last word
  function roofNews(lin, zf, done) { const K = k => REEL.T(k), W = REEL.crew({lamp:1.1, board:true}), S0 = START_S - 9, ry = yAt(START_S) - 3.4, hd = headAt(START_S), e = REEL.sm, won = E.drWon, at = (x, y, s, lx, ly, ls) => { P(S0 + s, x, ry + y, _v); P(S0 + ls, lx, ry + ly, _w); camera.position.copy(_v); camera.lookAt(_w); };
    const set = o => { for (const [k, c] of [['rep', W.rep], ['lin', lin], ['zf', zf]]) { const q = o[k]; if (q) { P(S0 + (q[2] || 0), q[0], ry, c.root.position); c.root.rotation.set(0, hd + Math.PI + q[1], 0); c.root.visible = true; } else c.root.visible = false; } W.cam.root.visible = false; P(S0 - 2.2, 0, ry + 2.7, W.lamp.position); };
    for (const c of [lin, zf]) try { const t = giveTools(c); Object.keys(t).forEach(n => t[n].visible = false); } catch (err) {}
    // the thief: a small quadcopter that comes down, takes the card with her notes out of her hand and flies off with it
    const dr = LANYUN.drone(0.5), card = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.24), new THREE.MeshStandardMaterial({side:THREE.DoubleSide, roughness:0.7, map:canvasTex(128, 180, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#d6001c'; g.fillRect(0, 0, w, 26); g.fillStyle = '#fff'; g.font = '700 16px Oswald, sans-serif'; g.textAlign = 'center'; g.fillText('WORLD NEWS', w / 2, 19); g.fillStyle = '#47525e'; for (let i = 0; i < 8; i++) g.fillRect(12, 42 + i * 16, w - 24 - (i * 37) % 40, 5); })})); dr.visible = card.visible = false; scene.add(dr, card);
    let th = -1, T1 = 0, grabbed = false; const hv = V(), q0 = V(), handP = o => { const G = W.rep.glb && W.rep.glb.B; return G ? G.hand_p.getWorldPosition(o) : o.copy(W.rep.root.position).add(V(0, 1.1, 0)); };
    const L = [
      {live:1, place:K('dn_place'), head:K('dn_head'), s:K('dn1'), who:K('rep'), c:W.rep, f:44, on() { set({rep:[0, 0], lin:[-1.15, 0.2, 0.35], zf:[1.15, -0.2, 0.35]}); card.visible = true; }, cam:u => at(3.4 - 3.3 * e(u), 5.6 - 3.95 * e(u), -8.5 + 5.6 * e(u), 0, 1.75 - 0.32 * e(u), 0)},
      {s:K('dn2'), who:K('rep'), c:W.rep, f:40, on() { set({rep:[0.55, -0.6], lin:[-0.5, 0.5]}); card.visible = true; }, cam:u => at(-0.85, 1.62, -1.75 + 0.1 * u, 0.4, 1.4, 0)},
      {s:K('dn3'), who:T('china.hero'), c:lin, f:38, on() { set({rep:[0.75, -0.75], lin:[-0.45, 0.22]}); card.visible = true; E.react(lin, 'proud', 9); }, cam:u => at(0.12 - 0.12 * u, 1.55, -1.8 + 0.18 * u, -0.42, 1.36, 0)},
      {s:K(won ? 'dn4w' : 'dn4l'), who:TX('owner'), c:zf, f:38, on() { set({rep:[-0.75, 0.75], zf:[0.45, -0.22]}); card.visible = true; E.react(zf, 'talk', 8); }, cam:u => at(-0.1, 1.7, -1.9 + 0.12 * u, 0.42, 1.58, 0)},
      {s:K('dn5'), who:K('rep'), c:W.rep, f:40, on() { set({rep:[0.1, 0], lin:[-0.85, 0.35, 0.2], zf:[1.05, -0.35, 0.2]}); card.visible = true; th = 0; dr.visible = true; }, cam:u => at(-0.15 + 0.15 * u, 1.64, -2.5 - 0.25 * u, 0.08, 1.5, 0)},
      {s:K('dn6'), who:K('rep'), c:W.rep, f:42, on() { set({rep:[0.1, 0], lin:[-0.85, 0.35, 0.2], zf:[1.05, -0.35, 0.2]}); E.react(W.rep, 'surprise', 1.6); E.react(lin, 'laugh', 7); E.react(zf, 'laugh', 7, 0.5); }, cam:u => at(0.0, 1.66 + 2.6 * e(u), -2.8 - 4.8 * e(u), 0.05, 1.5 + 1.0 * e(u), 0)}];
    const dur5 = REEL.durOf(K('dn5'));
    REEL.play(L, {ac:'#8fd0ff', tick(dt) { T1 += dt; W.tick(dt); animChar(lin, dt, 0, 'idle'); animChar(zf, dt, 0, 'idle'); W.rep.root.updateMatrixWorld(true); handP(hv);
      if (th >= 0) { th += dt; const g = dur5 - 0.35, a = _v; P(S0 - 0.35, 0.1, ry + 1.2, a); const over = a.clone().add(V(0, 0.55, 0)); if (th < g) { const k = e(th / (g * 0.94)); P(S0 + 3.5 - 3.5 * k, 3.6 * (1 - k), ry + 4.6, q0); dr.position.lerpVectors(q0, hv.clone().add(V(0, 0.34, 0)), k * k); } else { if (!grabbed) { grabbed = true; sfx(1200, 0.08, 'sine', 0.05, 1800); } const k = (th - g) / 2.6; dr.position.addScaledVector(V(Math.sin(hd) * -0.25, 0.9 + k * 0.9, Math.cos(hd) * -0.25).add(V(Math.cos(hd) * 0.8, 0, -Math.sin(hd) * 0.8)), dt * (0.5 + k * 1.5)); } dr.rotation.set(Math.sin(T1 * 2.2) * 0.05, hd + Math.sin(T1 * 0.8) * 0.3, Math.sin(T1 * 1.7) * 0.06); (dr.userData.rot || []).forEach((p, i) => p.rotation.y += dt * 60 * (i % 2 ? 1 : -1)); }
      if (card.visible) { if (grabbed) { card.position.copy(dr.position).add(V(0, -0.24, 0)); card.rotation.set(Math.sin(T1 * 7) * 0.35, hd, 0); } else if (W.rep.board && W.rep.board.g.visible) { const b = W.rep.board.g; b.updateWorldMatrix(true, false); card.position.set(0.004, -0.012, 0.009).applyMatrix4(b.matrixWorld); b.getWorldQuaternion(card.quaternion); hv.copy(card.position); } else { card.position.copy(hv).add(V(0, 0.1, 0)); card.rotation.set(-0.35, hd + Math.PI + 0.25, 0, 'YXZ'); } }   /* the loose page lies on her clipboard until the drone takes it */ },
      end() { W.remove(); scene.remove(dr, card); zf.root.visible = false; P(S0, -1.75, ry, lin.root.position); lin.root.rotation.set(0, hd, 0); lin.root.visible = true; E.player.pos.copy(lin.root.position); }}, done); }
  // ---------------- the meeting on the Lanyun roof: Tangshan from the air, then Zhao Feng and Lin Mei talk (what she did for the air, the climate and the
  // district; a job offer; the friendly dare; her stake, the reforestation of the sands to the north), the drones on their pads, the rules card.
  // Each line holds long enough to read it; the camera cuts between the speakers, the drones and the city; Space / a click skips to the card.
  const WHO = [0, 1, 0, 0, 1, 0, 1, 1, 0], SHOT = ['onZ', 'onH', 'onZ', 'onZ2', 'onH', 'pads', 'city', 'onH2', 'onZ2'], GEST = ['bizTalk', 'talk', 'bizTalk', 'bizTalk', 'talk', 'bizTalk', 'confTalk', 'talk', 'bizTalk'], T0 = 5.0, CARD = 4.8;
  function plan() { if (R.plan) return R.plan; let t = T0; const ln = TX('story').map((s, i) => { const d = cl(1.8 + [...s].length / (lang === 'zh' ? 7 : 16), 3.6, 9.5), o = {t0:t, t1:t + d, s, who:WHO[i] || 0, shot:SHOT[i] || 'onZ', g:GEST[i] || 'talk'}; t += d; return o; }); return (R.plan = {ln, card:t, end:t + CARD}); }
  function story(dt) {
    R.T += dt; { const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { if (p.buttons.some((b, i) => b.pressed && !GPS.prev[i])) R.skipReq = true; GPS.prev = p.buttons.map(x => x.pressed); break; } }
    const PL = plan(); if (R.skipReq && R.it > 0.6) { R.skipReq = false; R.it = R.it < PL.card ? PL.card : PL.end; }
    const u = (R.it += dt), li = PL.ln.findIndex(o => u >= o.t0 && u < o.t1), L = li >= 0 ? PL.ln[li] : null, shot = u < T0 ? 'air' : L ? L.shot + ':' + li : 'card', el = $('drLine'); $('drSkip').style.display = '';
    if (!L) el.style.display = 'none'; else { const nm = L.who ? T('china.hero') : TX('owner'), txt = nm + ': ' + L.s, n = Math.min([...txt].length, Math.floor((u - L.t0) * (lang === 'zh' ? 20 : 46)) + [...nm].length + 2); el.style.display = ''; el.textContent = [...txt].slice(0, n).join(''); }
    $('drTitle').style.opacity = u > 0.5 && u < T0 - 0.5 ? 1 : 0; $('drCard').style.opacity = u > PL.card + 0.3 && u < PL.end - 0.4 ? 1 : 0;
    const lp = R.lin.root.position, zp = R.zf.root.position, spk = L ? L.who : -1;
    R.lin.root.rotation.y = Math.atan2(zp.x - lp.x, zp.z - lp.z) + (spk === 1 ? 0 : 0.5); R.zf.root.rotation.y = Math.atan2(lp.x - zp.x, lp.z - zp.z) + (spk === 0 ? 0 : 0.5);
    // lip-sync: the speaker gets the line's text (the mouth follows its syllables) for as long as it takes to say it, then closes; the listener's stays shut
    if (L && R.sayLi !== li) { R.sayLi = li; const c = L.who ? R.lin : R.zf, n = [...L.s].length, d = cl(n * (lang === 'zh' ? 0.2 : 0.058), 1.2, L.t1 - L.t0 - 0.5); c.sayText = L.s; c.sayDur = d; R.sayEnd = L.t0 + d; }
    const speaking = L && u < R.sayEnd; if (speaking) (L.who ? R.lin : R.zf).talkT = 0.12;
    animChar(R.lin, dt, 0, spk === 1 ? (speaking ? L.g : 'idle') : u >= PL.card ? 'phone' : 'idle'); animChar(R.zf, dt, 0, spk === 0 ? (speaking ? L.g : 'idle') : u >= PL.card ? 'phone' : 'idle');
    const mid = lp.clone().add(zp).multiplyScalar(0.5).add(V(0, 1.5, 0)), hd = headAt(START_S), a = L ? (u - L.t0) / (L.t1 - L.t0) : 0, kind = L ? L.shot : '';
    if (u < T0) { const b = sm(u / T0); P(START_S + 260 - b * 200, -120 + b * 90, 90 - b * 50, _v); P(START_S + 40 - b * 30, 0, 20, _w); }
    else if (/^on/.test(kind)) {   // over the listener's shoulder (onZ / onH), or a medium close-up from in front of the speaker (onZ2 / onH2); a slow push-in
      const d = zp.clone().sub(lp).setY(0).normalize(), sd = V(d.z, 0, -d.x), toZ = kind[2] === 'Z', sp = toZ ? zp : lp, ls = toZ ? lp : zp, away = toZ ? -1 : 1, close = kind.length > 3, tall = toZ ? 0.12 : 0;
      if (close) { const r = 2.3 - a * 0.35; _v.copy(sp).addScaledVector(d, away * r).addScaledVector(sd, (toZ ? 1 : -1) * 1.05).add(V(0, 1.62 + tall * 0.6, 0)); _w.copy(sp).add(V(0, 1.5 + tall, 0)); }
      else { const r = 1.45 - a * 0.2; _v.copy(ls).addScaledVector(d, -away * r).addScaledVector(sd, (toZ ? 1 : -1) * 0.72).add(V(0, toZ ? 1.74 : 1.92, 0)); _w.copy(sp).add(V(0, 1.45 + tall, 0)); } }
    else if (kind === 'pads') { P(START_S - 4 - a * 3, 6, yAt(START_S) + 0.5 + a, _v); P(START_S + 2, 0, yAt(START_S) - 1.4, _w); }
    else if (kind === 'city') { const b = sm(a); P(START_S + 12 + b * 10, 14 - b * 6, yAt(START_S) + 5 + b * 7, _v); P(START_S + 260, 40 - b * 80, 40, _w); }
    else { const b = sm((u - PL.card) / CARD); P(START_S - 7 - b * 2, 0, yAt(START_S) + 0.6 + b * 1.2, _v); P(START_S + 40 + b * 80, 0, yAt(START_S) - 4, _w); }
    if (shot !== R.shot) { R.shot = shot; camP.copy(_v); camL.copy(_w); } else { camP.lerp(_v, 1 - Math.exp(-dt * 3)); camL.lerp(_w, 1 - Math.exp(-dt * 4)); }
    camera.position.copy(camP); camera.lookAt(camL); camera.fov = /^on/.test(kind) ? 40 : 58; camera.updateProjectionMatrix();
    if (u < 1.2) $('drFade').style.opacity = 0;
    entities(dt); R.all.forEach(r => pose(r, dt));
    if (u >= PL.end) { el.style.display = 'none'; $('drCard').style.opacity = 0; $('drTitle').style.opacity = 0; $('drSkip').style.display = 'none'; R.mode = 'count'; R.ct = 0; chase(0, true); }
  }
  function update(dt) {
    if (!R) return; if (R.hero) { R.fakeV.vF = R.hero.v; R.fakeV.pos.copy(R.hero.rig.position); E.player.pos.copy(R.hero.rig.position); }
    if (R.paused) return;
    if (R.mode === 'intro') { story(dt); return; }
    R.T += dt; animChar(R.lin, dt, 0, R.linA || 'phone'); animChar(R.zf, dt, 0, R.zfA || 'phone');
    if (R.mode === 'count') { const was = Math.floor(R.ct); R.ct += dt; const n = Math.floor(R.ct), el = $('drCount'); if (input().pause) return togglePause();
      if (n !== was || R.ct === dt) { if (n < 3) { el.textContent = 3 - n; el.style.color = '#fff'; S('ui_goal_tick') || sfx(660, 0.12, 'square', 0.05); } else { el.textContent = TX('go'); el.style.color = '#7de0ff'; S('ref_whistle') || sfx(990, 0.3, 'square', 0.06); } el.style.opacity = 1; }
      R.all.forEach(r => { r.y = mix(r.y, yAt(START_S) + 0.2, 1 - Math.exp(-dt * 2)); }); entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); sounds();
      if (R.ct >= 3) { R.mode = 'race'; R.all.forEach(r => r.v = 6); } return; }
    if (R.mode === 'race' || R.mode === 'lose') { const el = $('drCount'); if (el.style.opacity !== '0' && R.t > 0.8) el.style.opacity = 0;
      if (R.mode === 'race') race(dt); else { step(R.hero, dt, {sx:0, sy:0}); step(R.rival, dt, R.rival.fin ? {sx:0, sy:0} : aiCtrl(R.rival, dt)); }
      if (!R) return; entities(dt); R.all.forEach(r => pose(r, dt)); chase(dt); hudTick(dt); sounds(); return; }
    if (R.mode === 'finish') { finish(dt); if (R) { hudTick(dt); sounds(); } }
  }
  // =====================================================================  the world
  let OID = 0;
  const pad0 = 0.7;   // the drone's radius
  function obs(o) { o.id = ++OID; R.obst.push(o); return o; }
  // a box in course coordinates: s0..s1 along, x0..x1 across, y0..y1 altitude
  function boxObs(s0, s1, x0, x1, y0, y1, o = {}) { return obs(Object.assign({s0, s1, test:(r, t, p = 0) => { const q = pad0 + p; return r.s > s0 - q && r.s < s1 + q && r.x > x0 - q && r.x < x1 + q && r.y > y0 - q && r.y < y1 + q; }}, o)); }
  function colObs(s, x, rad, y0, y1, o = {}) { return obs(Object.assign({s0:s - rad, s1:s + rad, test:(r, t, p = 0) => Math.hypot(r.s - s, r.x - x) < rad + pad0 + p && r.y > y0 - pad0 && r.y < y1 + pad0}, o)); }
  function lineObs(s, x0, x1, yAtX, o = {}) { return obs(Object.assign({s0:s - 0.6, s1:s + 0.6, test:(r, t, p = 0) => Math.abs(r.s - s) < 0.6 + p * 0.5 && r.x > x0 && r.x < x1 && Math.abs(r.y - yAtX(r.x)) < 0.45 + p}, o)); }
  function roof(s0, s1, x0, x1, top, under) { for (let b = Math.floor(s0 / 20); b <= Math.floor(s1 / 20); b++) (R.roofs[b] || (R.roofs[b] = [])).push([s0, s1, x0, x1, top, under]); }   /* under: an arch or a deck with room below it; whatever is lower than that is not on it */
  function groundAt(s, x, y) { let g = 0; if (R && R.lows) for (const [a, b, hw, yy] of R.lows) if (s > a && s < b && Math.abs(x) < hw) g = yy; const L = R && R.roofs[Math.floor(s / 20)]; if (L) for (const [a, b, c, d, top, un] of L) if (s > a && s < b && x > c && x < d && top > g && !(un !== undefined && y !== undefined && y < un)) g = top; return g; }
  const MAT = {};
  const mat = (k, f) => MAT[k] || (MAT[k] = f());
  // textures drawn once
  function tex() {
    MAT.brickT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c4bc'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 16; g.fillStyle = `hsl(${rand(200, 230)},${rand(3, 8)}%,${rand(42, 56)}%)`; g.fillRect(x + 2, y + 2, 60, 12); } noiseOverlay(g, w, h, 0.12, 1); });
    MAT.glassT = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#4a7aa8'); gr.addColorStop(0.5, '#9ac8e8'); gr.addColorStop(1, '#3a5a80'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(230,240,250,.9)'; for (let x = 0; x <= w; x += 32) g.fillRect(x - 1, 0, 3, h); for (let y = 0; y <= h; y += 40) g.fillRect(0, y - 1, w, 4); noiseOverlay(g, w, h, 0.05, 1); });
    MAT.towerT = canvasTex(256, 512, (g, w, h) => { g.fillStyle = '#d8dce0'; g.fillRect(0, 0, w, h); for (let y = 8; y < h; y += 24) for (let x = 8; x < w; x += 24) { const lit = Math.random() < 0.12; g.fillStyle = lit ? '#fff2c0' : `rgba(${60 + rand(0, 40) | 0},${90 + rand(0, 40) | 0},${120 + rand(0, 40) | 0},1)`; g.fillRect(x, y, 16, 15); } noiseOverlay(g, w, h, 0.06, 1); });
    MAT.solarT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#18284a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7a8aa8'; g.lineWidth = 1; for (let x = 0; x <= w; x += 21) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 21) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    MAT.waterT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#3a7a8a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,60,70'},${rand(0.05, 0.18).toFixed(2)})`; g.lineWidth = 1.5; const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 8, y - 3, x + 16, y); g.stroke(); } }); MAT.waterT.wrapS = MAT.waterT.wrapT = THREE.RepeatWrapping;
    MAT.paveT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a8a49a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(40,${rand(3, 8)}%,${rand(55, 66)}%)`; g.fillRect(x + ((y / 32) % 2) * 32 + 1, y + 1, 62, 30); } noiseOverlay(g, w, h, 0.1, 1); }); MAT.paveT.wrapS = MAT.paveT.wrapT = THREE.RepeatWrapping;
    MAT.grassT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#6a9a48'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = rand(-14, 14); g.fillStyle = `hsl(${95 + v},${40 + v}%,${32 + rand(0, 14)}%)`; g.fillRect(rand(0, w), rand(0, h), 2, rand(2, 5)); } }); MAT.grassT.wrapS = MAT.grassT.wrapT = THREE.RepeatWrapping;
    MAT.concT = getTex('concrete');
    MAT.hutT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#5e5e5a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < w; x += 32) { g.fillStyle = `hsl(${rand(30, 50)},${rand(2, 6)}%,${rand(44, 58)}%)`; g.fillRect(x + 1.5, y + 1.5, 29, 13); } noiseOverlay(g, w, h, 0.12, 1); for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(30,34,26,.1)'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(8, 30), rand(4, 12), rand(0, 3), 0, 7); g.fill(); } });
  }
  // a strip along the course: f(s) → [x0, x1, y]; textured in world metres
  function ribbon(s0, s1, f, m, o = {}) { const P3 = [], U = [], I = [], st = o.step || 4; let n = 0;
    for (let s = s0; s <= s1 + 0.01; s += st) { const [a, b, y] = f(s), A = P(s, a, y, V()), B = P(s, b, y, V()); P3.push(A.x, A.y, A.z, B.x, B.y, B.z); U.push(s / (o.tile || 8), a / (o.tile || 8), s / (o.tile || 8), b / (o.tile || 8)); if (n) I.push((n - 1) * 2, (n - 1) * 2 + 1, n * 2, (n - 1) * 2 + 1, n * 2 + 1, n * 2); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals();
    if (o.back) { m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = o.back; } const me = new THREE.Mesh(g, m); me.receiveShadow = true; scene.add(me); return me; }
  // ---------------- the city around each district: a street runs along both edges of its grounds and across both its ends, so the streets of the grid meet it at junctions
  // instead of stopping at the edge of a pavement. Same asphalt, kerbs and markings as the grid (16 m: 3 m pavements, a 10 m carriageway); laid under every district's own
  // ground (lower and pushed back further) and over the city floor (higher, pushed back less), never over the canal or the lake
  // the street round a district: its pavement on the district's side only, then 13 m of asphalt that runs straight into the grid's own streets (no kerb or pavement
  // cutting across them), double yellow line and lane lines. innerLow: the district's side lies at the low end of the texture coordinate
  function edgeRoadT(across, innerLow) { const key = 'er' + (across ? 'A' : 'L') + (innerLow ? 1 : 0); if (DX[key]) return DX[key];
    DX[key] = canvasTex(256, 256, (g, w, h) => { const at = q => across ? (innerLow ? q : 256 - q) : (innerLow ? 256 - q : q), L = (a, b) => { const u = at(a), v = at(b), lo = Math.min(u, v), hi = Math.max(u, v); across ? g.fillRect(lo, 0, hi - lo, h) : g.fillRect(0, lo, w, hi - lo); };
      g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1); g.fillStyle = '#bdb9b0'; L(0, 46); g.fillStyle = '#e2e0da'; L(46, 49);
      g.fillStyle = 'rgba(255,255,255,.55)'; L(52, 54); g.fillStyle = '#e8c020'; L(149, 151); L(154, 156);
      g.fillStyle = 'rgba(245,245,240,.85)'; for (const q of [100, 204]) for (let t = 0; t < 256; t += 64) { const u = at(q); across ? g.fillRect(u - 1, t, 3, 26) : g.fillRect(t, u - 1, 26, 3); }
    }); DX[key].wrapS = DX[key].wrapT = THREE.RepeatWrapping; return DX[key]; }
  function roadBandT(across) { const key = across ? 'rbA' : 'rbL'; if (DX[key]) return DX[key];
    DX[key] = canvasTex(256, 256, (g, w, h) => { const L = (a, b) => across ? g.fillRect(a, 0, b - a, h) : g.fillRect(0, a, w, b - a);
      g.fillStyle = '#b4b0a6'; g.fillRect(0, 0, w, h); g.fillStyle = '#9a968c'; L(46, 50); L(206, 210); g.fillStyle = '#46484c'; L(50, 206); g.fillStyle = 'rgba(255,255,255,.5)'; L(53, 55); L(201, 203);
      g.fillStyle = 'rgba(240,240,230,.8)'; for (let t = 0; t < 256; t += 64) across ? g.fillRect(127, t, 3, 26) : g.fillRect(t, 127, 26, 3);
      g.strokeStyle = 'rgba(0,0,0,.05)'; for (let t = 0; t < 256; t += 16) { g.beginPath(); across ? (g.moveTo(0, t), g.lineTo(46, t), g.moveTo(210, t), g.lineTo(w, t)) : (g.moveTo(t, 0), g.lineTo(t, 46), g.moveTo(t, 210), g.lineTo(t, h)); g.stroke(); }
      noiseOverlay(g, w, h, 0.07, 1); }); DX[key].wrapS = DX[key].wrapT = THREE.RepeatWrapping; return DX[key]; }
  const wetS = (a, b) => { for (const [w0, w1] of R.wet) if (b > w0 && a < w1) return true; return false; };
  function cityFrame(s0, s1, WL, WR = WL, o = {}) { R.frames.push([s0, s1, WL, WR, o]); }
  // the streets round every district, laid once all of them are known: each gives way to the grounds of every other district, and to the streets of the districts
  // laid before it, so no two streets ever lie on top of each other (no flicker) and none crosses another district's ground
  function frameRoads() { const B = 16; R.frames.forEach(([s0, s1, WL, WR, fo], fi) => { if (fo && fo.noRoads) return; const mfn = j => j < fi ? 18 : 0;
    for (const [sd, W] of [[-1, WL], [1, WR]]) { const t = edgeRoadT(false, sd > 0).clone(); t.needsUpdate = true; t.offset.set(0, -((sd > 0 ? W : -W - B) / B));
      ribbon(s0, s1, yields(() => sd > 0 ? [W, W + B, 0.012] : [-W - B, -W, 0.012], fi, mfn), stdMat({map:t, roughness:0.9}), {tile:B, back:32, step:3}); }
    for (const [e0, e1] of [[s0 - B, s0], [s1, s1 + B]]) { if (wetS(e0 - 2, e1 + 2) || e0 < 2 || e1 > C.L - 2) continue; const far = e0 >= s1 ? e1 + 4 : e0 - 4; P(far, 0, 0, _cq); const both = owner(_cq.x, _cq.z, fi) >= 0, t = (both ? roadBandT(true) : edgeRoadT(true, e0 >= s1)).clone();   /* between two districts the street has a pavement on each side */ t.needsUpdate = true; t.offset.set(-e0 / B, 0);
      ribbon(e0, e1, yields(() => [-WL - B, WR + B, 0.012], fi, mfn), stdMat({map:t, roughness:0.9}), {tile:B, back:32, step:2}); } }); }
  // which district's grounds (with their perimeter street) a point of the city floor belongs to, if any (skip: the asking district itself)
  function owner(x, z, skip, mfn) { for (let i = 0; i < R.frames.length; i++) { if (Array.isArray(skip) ? skip.includes(i) : i === skip) continue; const m = mfn ? mfn(i) : 18, ext = m > 0 ? 16 : 0, [f0r, f1r, WL, WR] = R.frames[i], f0 = f0r - ext, f1 = f1r + ext, j0 = Math.max(0, Math.floor(f0)), j1 = Math.min(C.N - 1, Math.ceil(f1)); let best = 1e18, bj = -1;
      for (let j = j0; j <= j1; j += 3) { const d = (C.X[j] - x) ** 2 + (C.Z[j] - z) ** 2; if (d < best) { best = d; bj = j; } } if ((bj > j0 + 2 || f0 < 3) && (bj < j1 - 3 || f1 > C.N - 4) && Math.sqrt(best) < Math.max(WL, WR) + m) return i; } return -1; }   /* m: how far past its grounds a district claims the city (18: its perimeter street; with it, the streets across its ends); a district that runs past the course's start or end owns the ground beyond it */
  // a ground strip that gives way: it runs out from its inner edge and stops where the grounds of an earlier district begin (where the loop brings two districts together)
  const _cq = new THREE.Vector3();
  const yields = (f, skip, mfn) => s => { const [a, b, y] = f(s); if (b > 0 && a >= 0) { let e = a; while (e < b && (P(s, Math.min(b, e + 2), 0, _cq), owner(_cq.x, _cq.z, skip, mfn) < 0)) e = Math.min(b, e + 2); return [a, e, y]; }
      if (a < 0 && b <= 0) { let e = b; while (e > a && (P(s, Math.max(a, e - 2), 0, _cq), owner(_cq.x, _cq.z, skip, mfn) < 0)) e = Math.max(a, e - 2); return [e, b, y]; }
      let l = 0, r = 0; while (r < b && (P(s, Math.min(b, r + 2), 0, _cq), owner(_cq.x, _cq.z, skip, mfn) < 0)) r = Math.min(b, r + 2); while (l > a && (P(s, Math.max(a, l - 2), 0, _cq), owner(_cq.x, _cq.z, skip, mfn) < 0)) l = Math.max(a, l - 2); return [l, r, y]; };
  const freeAt = (s, x, skip) => { P(s, x, 0, _cq); return owner(_cq.x, _cq.z, skip) < 0; };
  // the promenade's planters: a flamed-granite trough on a darker plinth, a polished coping round its rim, dark mulch inside planted with clipped box balls and
  // tufts of flowers between them; along the side facing the walk, a cantilevered bench of hardwood slats on dark steel brackets ([s, x, side] each)
  function planterRow(pl) { if (!pl.length) return; const gT = DX.granT || (DX.granT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9b5ac'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const c = Math.random(); g.fillStyle = c < 0.45 ? 'rgba(60,58,56,.35)' : c < 0.8 ? 'rgba(255,255,255,.35)' : 'rgba(150,110,90,.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } }));
    const wT = DX.woodT || (DX.woodT = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#a8703e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '70,40,18' : '200,150,100'},${(0.15 + Math.random() * 0.25).toFixed(2)})`; g.lineWidth = 1; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + rand(-3, 3), w * 0.6, y + rand(-3, 3), w, y + rand(-2, 2)); g.stroke(); } }));
    const gran = stdMat({map:gT, color:0xdcd8d0, roughness:0.85}), dark = stdMat({map:gT, color:0x7a7874, roughness:0.8}), cope = stdMat({map:gT, color:0xf0ece4, roughness:0.35, metalness:0.05}), mulch = stdMat({color:0x3a2a1e, roughness:1}), wood = stdMat({map:wT, roughness:0.6}), steel = toon(0x2a2e34, {metalness:0.6, roughness:0.4});
    const L = {plinth:[], body:[], copeL:[], copeE:[], soil:[], box:[], flower:[], slat:[], brk:[]};
    for (const [q, x, sd] of pl) { L.plinth.push([q, x, 0.06, 1.52, 0.12, 5.12]); L.body.push([q, x, 0.34, 1.4, 0.46, 5]); for (const o of [-0.62, 0.62]) L.copeL.push([q, x + o, 0.61, 0.24, 0.08, 5.1]); for (const o of [-2.44, 2.44]) L.copeE.push([q + o, x, 0.61, 1.0, 0.08, 0.22]);
      L.soil.push([q, x, 0.6, 1.02, 0.04, 4.7]); for (const o of [-1.65, -0.55, 0.55, 1.65]) { const r = rand(0.36, 0.46); L.box.push([q + o + rand(-0.08, 0.08), x, 0.6 + r * 0.62, r, r * 0.82, r]); }
      for (const o of [-1.1, 0, 1.1]) for (const dx of [-0.3, 0.3]) for (let f = 0; f < 4; f++) { const a = f * 1.57 + rand(0, 1), r = rand(0.06, 0.1); L.flower.push([q + o + Math.cos(a) * 0.1, x + dx + Math.sin(a) * 0.1, 0.66 + rand(0, 0.08), r, r * 0.7, r]); }   /* each tuft a few small blooms */
      const bx = x - sd * 0.95;   /* the bench on the walk side */ for (let i = 0; i < 4; i++) L.slat.push([q, bx - sd * (i * 0.11 - 0.17), 0.47, 0.085, 0.045, 3.8]); for (const o of [-1.6, 0, 1.6]) L.brk.push([q + o, bx + sd * 0.02, 0.43, 0.5, 0.05, 0.06], [q + o, x - sd * 0.72, 0.3, 0.04, 0.3, 0.06]); }
    inst(CG.box, dark, L.plinth, true); inst(CG.box, gran, L.body, true); inst(CG.box, cope, L.copeL, true); inst(CG.box, cope, L.copeE, true); inst(CG.box, mulch, L.soil);
    const sph = new THREE.SphereGeometry(1, 14, 10); inst(sph, VEG.leaf(0x3f7a30), L.box, true); const fl = inst(sph, toon(0xffffff, {roughness:0.8}), L.flower), col = new THREE.Color(); L.flower.forEach((f, i) => fl.setColorAt(i, col.copy(lin(pick([0xe86a9a, 0xf4f0f4, 0xf2c84a, 0xd85a8a, 0xc86ad8]))))); fl.instanceColor.needsUpdate = true;
    inst(CG.box, wood, L.slat, true); inst(CG.box, steel, L.brk, true); }
  // ---- the yard's props, refined: shared geometries, materials and textures (drawn once a session), so the instanced and baked parts batch into few draw calls
  // a box whose six faces each take their own region of one texture (u0, v0, u1, v1 per face: +x, -x, +y, -y, +z, -z)
  const atlasBox = (F) => { const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv; ['px', 'nx', 'py', 'ny', 'pz', 'nz'].forEach((k, f) => { const [u0, v0, u1, v1] = F[k]; for (let j = 0; j < 4; j++) { const i = f * 4 + j; uv.setXY(i, u0 + (u1 - u0) * uv.getX(i), v0 + (v1 - v0) * uv.getY(i)); } }); return g; };
  // an ISO container, painted white so each takes its colour from the instance: corrugated sides between the top and bottom rails and corner posts, cast corner
  // fittings, the owner code and the data plate; at one end the twin doors with their four locking bars, cam handles and hinges, the other end ribbed
  const contT = () => DX.cont || (DX.cont = canvasTex(1024, 512, (g) => { const frame = (x, y, w, h) => { g.fillStyle = '#8c8c8c'; g.fillRect(x, y, w, 12); g.fillRect(x, y + h - 12, w, 12); g.fillRect(x, y, 16, h); g.fillRect(x + w - 16, y, 16, h);
      g.fillStyle = '#4a4a4a'; for (const [cx, cy] of [[x, y], [x + w - 22, y], [x, y + h - 16], [x + w - 22, y + h - 16]]) { g.fillRect(cx, cy, 22, 16); g.fillStyle = '#1a1a1a'; g.fillRect(cx + 7, cy + 4, 8, 7); g.fillStyle = '#4a4a4a'; } };
    g.fillStyle = '#e8e8e6'; g.fillRect(0, 0, 768, 256); for (let x = 22; x < 746; x += 14) { g.fillStyle = 'rgba(0,0,0,.13)'; g.fillRect(x, 12, 6, 232); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x + 7, 12, 3, 232); }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(110,60,25,${(0.05 + Math.random() * 0.1).toFixed(2)})`; const x = 20 + Math.random() * 720; g.fillRect(x, 12, 2 + Math.random() * 3, 30 + Math.random() * 150); }
    frame(0, 0, 768, 256); g.fillStyle = '#141414'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'right'; g.fillText('TSLU 204871', 700, 52); g.strokeStyle = '#141414'; g.lineWidth = 3; g.strokeRect(706, 26, 26, 32); g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('2', 719, 51);
    g.font = 'bold 22px Arial'; g.textAlign = 'right'; g.fillText('22G1', 732, 84); g.fillStyle = '#c8c8c4'; g.fillRect(40, 186, 70, 46); g.fillStyle = '#141414'; g.font = '11px Arial'; g.textAlign = 'left'; ['MAX GROSS 30480 KG', 'TARE 2200 KG', 'NET 28280 KG'].forEach((t, i) => g.fillText(t, 120, 198 + i * 14));
    g.fillStyle = '#dededc'; g.fillRect(768, 0, 256, 256); for (let x = 786; x < 1006; x += 12) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x, 12, 5, 232); } g.fillStyle = '#2a2a2a'; g.fillRect(895, 12, 3, 232);
    for (const bx of [818, 856, 936, 974]) { g.fillStyle = '#6e6e6e'; g.fillRect(bx, 14, 6, 228); g.fillStyle = '#4c4c4c'; g.fillRect(bx - 3, 30, 12, 8); g.fillRect(bx - 3, 218, 12, 8); g.fillRect(bx - 2, 128, 22, 7); g.fillStyle = '#c8a020'; g.fillRect(bx + 14, 126, 6, 11); }
    g.fillStyle = '#505050'; for (const y of [36, 92, 160, 214]) { g.fillRect(780, y, 14, 10); g.fillRect(1010, y, 14, 10); } frame(768, 0, 256, 256); g.fillStyle = '#141414'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText('TSLU 204871 2', 896, 40);
    g.fillStyle = '#e0e0de'; g.fillRect(768, 256, 256, 256); for (let y = 272; y < 500; y += 14) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(784, y, 224, 6); } frame(768, 256, 256, 256);
    g.fillStyle = '#d4d4d2'; g.fillRect(0, 256, 768, 256); for (let x = 30; x < 760; x += 64) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, 268, 4, 232); } frame(0, 256, 768, 256); }));
  const pipeT = (kind) => DX['pipe' + kind] || (DX['pipe' + kind] = canvasTex(512, 64, (g, w, h) => { const C = {steam:['#cfd3d7', '#c8201a', '#1a1a1a', '蒸汽 STEAM'], water:['#3f8a52', '#2a6a3c', '#ffffff', '水 WATER'], gas:['#d8b030', '#b88a18', '#1a1a1a', '煤气 GAS']}[kind];
      g.fillStyle = C[0]; g.fillRect(0, 0, w, h); if (kind === 'steam') { g.fillStyle = 'rgba(0,0,0,.18)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 3; x < w; x += 64) g.fillRect(x, 0, 2, h); }
      g.fillStyle = C[1]; g.fillRect(40, 0, 22, h); g.fillRect(450, 0, 22, h); g.fillStyle = C[2]; g.font = 'bold 18px "Noto Sans SC", Arial'; g.textBaseline = 'middle';
      for (const y of [h * 0.25, h * 0.75]) { g.fillText(C[3], 90, y); g.beginPath(); g.moveTo(330, y - 6); g.lineTo(400, y - 6); g.lineTo(400, y - 12); g.lineTo(420, y); g.lineTo(400, y + 12); g.lineTo(400, y + 6); g.lineTo(330, y + 6); g.fill(); } }));
  const contGeo = () => DX.contG || (DX.contG = atlasBox({px:[0, 0.5, 0.75, 1], nx:[0, 0.5, 0.75, 1], py:[0, 0, 0.75, 0.5], ny:[0, 0, 0.75, 0.5], pz:[0.75, 0.5, 1, 1], nz:[0.75, 0, 1, 0.5]}));
  // steel coils: a hollow roll (the eye through it) whose ends show the wound layers, three steel straps round it, rubber chocks under it
  const coilGeo = () => DX.coilG || (DX.coilG = new THREE.LatheGeometry([new THREE.Vector2(0.34, -0.75), new THREE.Vector2(1, -0.75), new THREE.Vector2(1, 0.75), new THREE.Vector2(0.34, 0.75), new THREE.Vector2(0.34, -0.75)], 36).rotateX(Math.PI / 2));
  const coilT = () => DX.coilT || (DX.coilT = canvasTex(64, 512, (g, w, h) => { for (const [y0, y1] of [[0, 128], [256, 384]]) { g.fillStyle = '#b8bcc0'; g.fillRect(0, y0, w, y1 - y0); for (let y = y0; y < y1; y += 3) { g.fillStyle = `rgba(40,44,48,${(0.25 + Math.random() * 0.3).toFixed(2)})`; g.fillRect(0, y, w, 1); } }
    const gr = g.createLinearGradient(0, 128, 0, 256); gr.addColorStop(0, '#9ea4aa'); gr.addColorStop(0.5, '#d8dcdf'); gr.addColorStop(1, '#9ea4aa'); g.fillStyle = gr; g.fillRect(0, 128, w, 128); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 196, w, 2);
    g.fillStyle = '#4a4e52'; g.fillRect(0, 384, w, 128); }));
  const strapGeo = () => DX.strapG || (DX.strapG = (() => { const parts = [-0.5, 0, 0.5].map(z => new THREE.TorusGeometry(1.012, 0.022, 4, 36).translate(0, 0, z)); return mergeGeos(parts); })());
  const mergeGeos = (list) => { const P3 = [], N3 = [], I = []; let o = 0; for (const gg of list) { const g2 = gg.index ? gg : gg; const p = g2.attributes.position, n = g2.attributes.normal; for (let i = 0; i < p.count; i++) { P3.push(p.getX(i), p.getY(i), p.getZ(i)); N3.push(n.getX(i), n.getY(i), n.getZ(i)); } if (g2.index) for (let i = 0; i < g2.index.count; i++) I.push(g2.index.getX(i) + o); else for (let i = 0; i < p.count; i++) I.push(i + o); o += p.count; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); out.setIndex(I); return out; };
  // a warehouse's materials and shared shapes (one set a race): ribbed cladding in four colours, a ribbed roof, concrete plinth, clerestory glass, roller shutters,
  // hazard-striped door jambs, dark steel, a unit triangular prism for the gable ends, numbered signs
  const yardKit = () => R.yk || (R.yk = (() => { const k = {};
    k.walls = [0x9aa4ac, 0xb8bcc0, 0x7e8a94, 0xc8c0b0].map(c => cladMat(c, 6, 2.5)); k.roof = cladMat(0x5e646c, 10, 4); k.plinth = stdMat({map:getTex('concrete'), color:0xbcb8b0, roughness:0.9});
    k.glass = stdMat({color:0x9cc0d4, emissive:0x2a4a5a, emissiveIntensity:0.35, roughness:0.12, metalness:0.5}); k.steel = toon(0x3a4048, {metalness:0.5, roughness:0.45}); k.light = new THREE.MeshBasicMaterial({color:0xfff4d8});
    k.shut = stdMat({map:DX.shutT || (DX.shutT = canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = '#a8aeb4'; g.fillRect(0, y, w, 8); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y + 6, w, 2); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y, w, 1); } g.fillStyle = '#5a6066'; g.fillRect(0, h - 10, w, 10); })), metalness:0.4, roughness:0.45});
    k.haz = stdMat({map:hazT(), roughness:0.6}); k.yellow = toon(0xf2c400, {roughness:0.5}); k.vent = stdMat({color:0xc8ccd0, metalness:0.7, roughness:0.3});
    k.prism = new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(0, 1)]), {depth:1, bevelEnabled:false}).translate(0, 0, -0.5);
    k.cyl = new THREE.CylinderGeometry(1, 1, 1, 14); k.signs = ['1号仓库', '2号仓库', '3号仓库', '成品库', '备件库', '4号仓库'].map((t, i) => stdMat({map:canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#1d4f8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(6, 6, w - 12, 3); g.fillRect(6, h - 9, w - 12, 3);
      g.font = 'bold 64px "Noto Sans SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w * 0.42, h / 2 + 2); g.font = 'bold 40px Oswald, Arial'; g.fillText('W' + (i + 1), w * 0.86, h / 2 + 2); }), roughness:0.5}));
    return k; })());
  // a warehouse: concrete plinth, clad walls, a shallow gable roof with gutters and downpipes, clerestory glazing under the eaves, on the side facing the corridor
  // one or two roller shutters (striped jambs, the drum's hood, yellow bollards) and a personnel door under a canopy with its lamp, the shed's sign; turbine vents on the ridge
  function warehouse(s, L, xc, D, h, sd, ci) { const k = yardKit(), g = new THREE.Group(); place(g, s, xc, 0, 0); const B = (mat, x, y, z, sx, sy, sz, rz = 0, geo = CG.box) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz; m.castShadow = m.receiveShadow = true; g.add(m); return m; };
    const fx = sd, wl = k.walls[ci % 4], a = 0.105, rise = D / 2 * Math.tan(a);   /* the corridor side: local +x for a shed right of the course, -x on the left */
    B(k.plinth, 0, 0.25, 0, D + 0.3, 0.5, L + 0.3); B(wl, 0, h / 2, 0, D, h, L); B(wl, 0, h, 0, D, rise, L, 0, k.prism);
    for (const sg of [-1, 1]) { B(k.roof, sg * (D / 4 + 0.15), h + rise / 2 + 0.12, 0, (D / 2 + 0.7) / Math.cos(a), 0.16, L + 0.8, -sg * a); B(k.steel, sg * (D / 2 + 0.45), h - 0.08, 0, 0.26, 0.24, L + 0.7);
      for (const z of [-1, 1]) B(k.steel, sg * (D / 2 + 0.45), h / 2, z * (L / 2 + 0.1), 0.17, h, 0.17, 0, k.cyl); B(k.glass, sg * (D / 2 + 0.035), h - 1.05, 0, 0.05, 1.0, L - 2.4); }
    const doors = L > 24 ? [-L / 4, L / 4] : [L / 6]; for (const z of doors) { B(k.shut, fx * (D / 2 + 0.2), 2.4, z, 0.08, 4.8, 4.4); for (const zz of [-2.35, 2.35]) B(k.haz, fx * (D / 2 + 0.24), 2.5, z + zz, 0.3, 5.0, 0.3); B(k.steel, fx * (D / 2 + 0.45), 5.15, z, 0.62, 0.62, 5.0);
      for (const zz of [-2.7, 2.7]) B(k.yellow, fx * (D / 2 + 1.3), 0.55, z + zz, 0.16, 1.1, 0.16, 0, k.cyl); }
    const pz = L > 24 ? 0 : -L / 4; B(k.steel, fx * (D / 2 + 0.2), 1.1, pz, 0.08, 2.2, 1.0); B(k.steel, fx * (D / 2 + 0.8), 2.62, pz, 1.2, 0.08, 1.7); B(k.light, fx * (D / 2 + 0.22), 2.9, pz, 0.12, 0.14, 0.34);
    B(k.signs[ci % k.signs.length], fx * (D / 2 + 0.05), h - 2.55, pz + (L > 24 ? 0 : 0), 0.04, 1.1, Math.min(5.2, L * 0.24));
    for (let z = -L / 2 + 4; z <= L / 2 - 4; z += 6) { B(k.vent, 0, h + rise + 0.28, z, 0.34, 0.56, 0.34, 0, k.cyl); B(k.vent, 0, h + rise + 0.62, z, 0.46, 0.16, 0.46, 0, k.cyl); }
    bake(g); }
  // an industrial yard's furnishings between xin and xout on both sides: warehouses, stacks of shipping containers, steel coils on the ground, storage tanks,
  // all kept clear of what already stands there (avoid: [s, x, r]); a chain-link fence with posts along the yard's edge
  function yardDress(s0, s1, xin, xout, avoid, kinds) { const took = [], fits = (a, b, x0, x1) => !took.some(([p, q, u, v]) => a < q + 3 && b > p - 3 && x0 < v + 3 && x1 > u - 3) && !avoid.some(([as, ax, ar]) => Math.max(a - as, as - b, 0) ** 2 + Math.max(x0 - ax, ax - x1, 0) ** 2 < ar * ar);
    const cont = [], coils = [], chocks = [], tanks = [], posts = [], CC = [0xa8432a, 0x2a5a8a, 0x2f7a4a, 0xe8e6e0, 0xc89a28, 0x6a6e74, 0x8a2a2a, 0x2a6a7a];
    for (const sd of [-1, 1]) { let s = s0 + 6; while (s < s1 - 12) { const k = pick(kinds);
        if (k === 'shed') { const L = rand(20, 30), D = rand(11, Math.min(16, xout - xin - 2)), x0 = xin + rand(0, Math.max(0, xout - xin - D - 1)); if (fits(s, s + L, x0, x0 + D)) { took.push([s, s + L, x0, x0 + D]); warehouse(s + L / 2, L, sd * (x0 + D / 2), D, rand(7, 9.5), sd, Math.random() * 4 | 0); s += L + rand(6, 12); continue; } }
        else if (k === 'cont') { const n = 2 + (Math.random() * 3 | 0), D = n * 2.6, x0 = xin + rand(0, Math.max(0, xout - xin - D - 1)), rows = 1 + (Math.random() * 2 | 0); if (fits(s, s + rows * 6.6, x0, x0 + D)) { took.push([s, s + rows * 6.6, x0, x0 + D]);
            for (let q = 0; q < rows; q++) for (let i = 0; i < n; i++) { const hh = 1 + (Math.random() * 3 | 0); for (let l = 0; l < hh; l++) cont.push([s + 3.1 + q * 6.6, sd * (x0 + 1.3 + i * 2.6), 1.3 + l * 2.6, 2.44, 2.59, 6.06, Math.random() < 0.5 ? Math.PI : 0, Math.random() * CC.length | 0]); } s += rows * 6.6 + rand(5, 10); continue; } }
        else if (k === 'coil') { const x0 = xin + rand(0, Math.max(0, xout - xin - 6)); if (fits(s, s + 14, x0, x0 + 5)) { took.push([s, s + 14, x0, x0 + 5]); for (let i = 0; i < 6; i++) for (const dx of [1.2, 3.6]) { const q = s + 1.2 + i * 2.2; coils.push([q, sd * (x0 + dx), 1.09, 0.95, 0.95, 1]); for (const ox of [-0.56, 0.56]) chocks.push([q, sd * (x0 + dx) + ox, 0.17, 0.34, 0.34, 1.3]); } s += 14 + rand(5, 10); continue; } }
        else if (k === 'tank') { const rr = rand(4, 6), x0 = xin + rr + rand(0, Math.max(0, xout - xin - 2 * rr - 1)); if (fits(s, s + 2 * rr, x0 - rr, x0 + rr)) { took.push([s, s + 2 * rr, x0 - rr, x0 + rr]); const h = rand(8, 13); tanks.push([s + rr, sd * x0, h / 2, rr, h, rr]); s += 2 * rr + rand(5, 9); continue; } }
        s += rand(3, 6); }
      for (let q = s0 + 1; q < s1 - 1; q += 3.2) posts.push([q, sd * (xout + 1), 1.25, 0.08, 2.5, 0.08]); }
    if (cont.length) { const im = inst(contGeo(), stdMat({map:contT(), roughness:0.55, metalness:0.3}), cont.map(q => q.slice(0, 7)), true), col = new THREE.Color(); cont.forEach((q, i) => im.setColorAt(i, col.copy(lin(CC[q[7]])))); im.instanceColor.needsUpdate = true; }
    if (coils.length) { inst(coilGeo(), stdMat({map:coilT(), metalness:0.75, roughness:0.32}), coils, true); inst(strapGeo(), toon(0x2a2e34, {metalness:0.6}), coils, true); inst(CG.box, toon(0x26282a, {roughness:0.9}), chocks, true); }
    if (tanks.length) { inst(new THREE.CylinderGeometry(1, 1, 1, 32), stdMat({color:0xe4e6e2, metalness:0.3, roughness:0.45}), tanks, true);
      inst(new THREE.SphereGeometry(1, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2), stdMat({color:0xdadcd8, metalness:0.3, roughness:0.45}), tanks.map(([s, x, y, r, h]) => [s, x, h, r, r * 0.18, r]), true);
      inst(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true), toon(0x8a9096, {metalness:0.5, side:THREE.DoubleSide}), tanks.flatMap(([s, x, y, r, h]) => [[s, x, h * 0.34, r + 0.04, 0.22, r + 0.04], [s, x, h * 0.67, r + 0.04, 0.22, r + 0.04], [s, x, h + 0.55, r * 0.92, 0.06, r * 0.92]]));
      inst(CG.box, toon(0x5a6068, {metalness:0.5}), tanks.flatMap(([s, x, y, r, h]) => [[s, x + Math.sign(x) * -(r + 0.35), h / 2 + 0.3, 0.1, h + 0.6, 0.9], [s - 0.42, x + Math.sign(x) * -(r + 0.35), h / 2 + 0.3, 0.06, h + 0.6, 0.06], [s + 0.42, x + Math.sign(x) * -(r + 0.35), h / 2 + 0.3, 0.06, h + 0.6, 0.06]]), true); }
    flushBake(); inst(CG.box, toon(0x6a7076, {metalness:0.5}), posts, true);

    const fT = DX.fence || (DX.fence = (() => { const t = canvasTex(64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(150,158,164,.95)'; g.lineWidth = 2; for (let i = -64; i < 128; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, h); g.moveTo(i + 64, 0); g.lineTo(i, h); g.stroke(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })());
    const fM = new THREE.MeshStandardMaterial({map:fT, transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.5, metalness:0.4, depthWrite:false});
    for (const sd of [-1, 1]) vwall(s0, s1, sd * (xout + 1), 0.05, 2.45, fM, {tile:1.2, step:3}); }
  // =====================================================================  refined surfaces, drawn once per session: façades in true scale, the city floor, water, granite, ribbed steel, hazard stripes
  const DX = {}, BK = {cv:(...a) => BAPORT.cv(...a), tx:(...a) => BAPORT.tx(...a), nrm:(...a) => BAPORT.nrm(...a), speck:(...a) => BAPORT.speck(...a)};   // BAPORT loads after this file
  // façades: the texture is laid in metres on every face of a box whatever its size (16 m across, 24 m up), the ground floor reads as a dark lobby,
  // a light parapet crowns the top and the roof is flat concrete; works on single meshes and on instanced ones (the instance colour tints it)
  const facadeShade = (TW, TH, cyl) => sh => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFH;').replace('#include <uv_vertex>', `#include <uv_vertex>
#ifdef USE_INSTANCING
  mat4 fM = instanceMatrix;
#else
  mat4 fM = modelMatrix;
#endif
  vec3 fsc = vec3(length(fM[0].xyz), length(fM[1].xyz), length(fM[2].xyz)); vec3 fop = position * fsc; float fh = fop.y + fsc.y * 0.5;
  float fof = fract(fM[3].x * 0.0131 + fM[3].z * 0.0071) * ${TW.toFixed(1)};
  vUv = vec2(${cyl ? '(atan(position.z, position.x) + 3.14159) * fsc.x * 0.5 + fof' : '((abs(normal.x) > 0.5 ? fop.z : fop.x) + fof + (normal.x + normal.z > 0.0 ? 5.3 : 0.0))'} / ${TW.toFixed(1)}, fh / ${TH.toFixed(1)});
  vFH = vec3(fh, fsc.y, normal.y);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFH;').replace('#include <map_fragment>', `#include <map_fragment>
  if (vFH.z > 0.5) diffuseColor.rgb = vec3(0.16, 0.165, 0.17);
  else { diffuseColor.rgb *= mix(0.42, 1.0, step(4.6, vFH.x)) * mix(0.74, 1.0, smoothstep(0.0, 18.0, vFH.x)); if (vFH.x > vFH.y - 1.1) diffuseColor.rgb = vec3(0.55, 0.56, 0.57); }`);
  };
  const FAC = {
    glass(g, W, H, ppm) { g.fillStyle = '#1e3040'; g.fillRect(0, 0, W, H); const fl = 4 * ppm, mu = 1.6 * ppm;
      for (let y = 0; y < H; y += fl) for (let x = 0; x < W - 1; x += mu) { const l = rand(24, 42), hu = rand(196, 214), gr = g.createLinearGradient(0, y, 0, y + fl); gr.addColorStop(0, `hsl(${hu},${rand(22, 38)}%,${l + 20}%)`); gr.addColorStop(0.55, `hsl(${hu},${rand(26, 40)}%,${l}%)`); gr.addColorStop(1, `hsl(${hu},30%,${l - 9}%)`); g.fillStyle = gr; g.fillRect(x, y, mu, fl);
        if (Math.random() < 0.12) { g.fillStyle = 'rgba(232,226,212,.35)'; g.fillRect(x, y + 4, mu, rand(10, fl * 0.6)); } if (Math.random() < 0.05) { g.fillStyle = 'rgba(255,236,190,.32)'; g.fillRect(x, y, mu, fl); } }
      g.fillStyle = 'rgba(255,255,255,.09)'; for (let i = 0; i < 6; i++) { const x = rand(-W, W); g.beginPath(); g.moveTo(x, H); g.lineTo(x + W * 0.6, 0); g.lineTo(x + W * 0.6 + rand(30, 90), 0); g.lineTo(x + rand(30, 90), H); g.fill(); }
      for (let y = 0; y < H; y += fl) { g.fillStyle = '#2b3946'; g.fillRect(0, y + fl - 0.9 * ppm, W, 0.9 * ppm); g.fillStyle = 'rgba(210,220,228,.9)'; g.fillRect(0, y + fl - 0.9 * ppm, W, 3); g.fillRect(0, y + fl - 3, W, 3); }
      g.fillStyle = 'rgba(205,215,225,.9)'; for (let x = 0; x < W + 1; x += mu) g.fillRect(x - 1.5, 0, 3, H); },
    res(g, W, H, ppm) { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, W, H); noiseOverlay(g, W, H, 0.06, 2); const fl = 3 * ppm, bay = 4 * ppm;
      for (let y = 0; y < H; y += fl) for (let bx = 0; bx < W; bx += bay) { const bal = (bx / bay) % 2 === 0;
        if (bal) { g.fillStyle = '#8c8880'; g.fillRect(bx + 6, y + 8, bay - 12, fl - 14); const gr = g.createLinearGradient(0, y + 12, 0, y + fl - 8); gr.addColorStop(0, '#9fb4c4'); gr.addColorStop(1, '#2e3e4c'); g.fillStyle = gr; g.fillRect(bx + 18, y + 14, bay - 36, fl - 26); g.fillStyle = 'rgba(240,240,236,.9)'; g.fillRect(bx + bay / 2 - 2, y + 14, 4, fl - 26);
          if (Math.random() < 0.4) { g.fillStyle = pick(['#c8463a', '#3a6ab8', '#e8c040', '#f0f0f0', '#6a9a4a']); for (let k = 0; k < 4; k++) g.fillRect(bx + 24 + k * 18, y + 30 + rand(-4, 4), 12, 20); }   // laundry on the balcony
          g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(bx + 2, y + fl - 6, bay - 4, 10); g.fillStyle = '#f4f0e8'; g.fillRect(bx + 2, y + fl - 8, bay - 4, 7); g.fillStyle = 'rgba(150,180,200,.55)'; g.fillRect(bx + 4, y + fl - 38, bay - 8, 30); g.fillStyle = '#d8d8d4'; g.fillRect(bx + 4, y + fl - 40, bay - 8, 3); }
        else { const ww = 2.0 * ppm, wh = 1.5 * ppm, wx = bx + (bay - ww) / 2, wy = y + 22; g.fillStyle = '#f6f4ee'; g.fillRect(wx - 4, wy - 4, ww + 8, wh + 8); const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#a8bccb'); gr.addColorStop(1, '#34444f'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); g.fillStyle = '#f6f4ee'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
          if (Math.random() < 0.6) { g.fillStyle = '#d4d4d0'; g.fillRect(wx + ww + 6, wy + wh - 20, 22, 20); g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 0; k < 5; k++) g.fillRect(wx + ww + 8, wy + wh - 18 + k * 4, 18, 1.5); } } }   // air-conditioning units
      for (let x = 0; x < W; x += bay) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x - 1, 0, 2, H); } },
    office(g, W, H, ppm) { const fl = 4 * ppm, sp = 1.3 * ppm, mu = 1.6 * ppm; g.fillStyle = '#d6d2c8'; g.fillRect(0, 0, W, H); noiseOverlay(g, W, H, 0.07, 2);
      for (let y = 0; y < H; y += fl) { const gy = y + 0.25 * ppm, gh = fl - sp; for (let x = 0; x < W - 1; x += mu) { const l = rand(20, 32), gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, `hsl(190,22%,${l + 16}%)`); gr.addColorStop(1, `hsl(195,25%,${l - 6}%)`); g.fillStyle = gr; g.fillRect(x, gy, mu, gh); if (Math.random() < 0.1) { g.fillStyle = 'rgba(240,236,220,.3)'; g.fillRect(x, gy, mu, gh * rand(0.2, 0.6)); } }
        g.fillStyle = 'rgba(40,46,50,.9)'; for (let x = 0; x < W + 1; x += mu) g.fillRect(x - 2, gy, 4, gh); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, gy + gh, W, 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, gy - 3, W, 2); } },
    tech(g, W, H, ppm) { g.fillStyle = '#122028'; g.fillRect(0, 0, W, H); const fl = 4 * ppm, mu = 1.5 * ppm;
      for (let y = 0; y < H; y += fl) for (let x = 0; x < W - 1; x += mu) { const l = rand(16, 26), gr = g.createLinearGradient(0, y, 0, y + fl); gr.addColorStop(0, `hsl(${rand(188, 200)},34%,${l + 18}%)`); gr.addColorStop(0.6, `hsl(195,32%,${l}%)`); gr.addColorStop(1, `hsl(200,30%,${l - 7}%)`); g.fillStyle = gr; g.fillRect(x, y, mu, fl);
        if (Math.random() < 0.08) { g.fillStyle = 'rgba(200,240,255,.22)'; g.fillRect(x, y + 8, mu, fl * 0.55); } }
      g.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 5; i++) { const x = rand(-W, W); g.beginPath(); g.moveTo(x, H); g.lineTo(x + W * 0.5, 0); g.lineTo(x + W * 0.5 + rand(30, 80), 0); g.lineTo(x + rand(30, 80), H); g.fill(); }
      for (let y = 0; y < H; y += fl) { const sy = y + fl - 0.8 * ppm; g.fillStyle = '#1c2a32'; g.fillRect(0, sy, W, 0.8 * ppm); g.fillStyle = 'rgba(220,235,240,.32)'; for (let yy = sy + 3; yy < y + fl - 2; yy += 5) for (let xx = (yy % 10) ? 2 : 4.5; xx < W; xx += 5) g.fillRect(xx, yy, 2, 2);
        g.fillStyle = 'rgba(210,222,230,.95)'; g.fillRect(0, sy - 2, W, 3); g.fillRect(0, y + fl - 3, W, 3); }
      g.fillStyle = 'rgba(200,212,222,.95)'; for (let x = 0; x < W + 1; x += mu) g.fillRect(x - 1.5, 0, 3, H); },
    brick(g, W, H, ppm) { g.fillStyle = '#8e5844'; g.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 8) for (let x = (y / 8) % 2 ? -8 : 0; x < W; x += 16) { g.fillStyle = `hsl(${rand(10, 22)},${rand(30, 45)}%,${rand(30, 42)}%)`; g.fillRect(x + 1, y + 1, 14, 6); }
      const fl = 3 * ppm, step = W / 6; for (let y = 0; y < H; y += fl) for (let x = 0; x < W - 1; x += step) { const ww = 1.3 * ppm, wh = 1.7 * ppm, wx = x + (step - ww) / 2, wy = y + 0.6 * ppm; g.fillStyle = '#e8e2d4'; g.fillRect(wx - 5, wy - 8, ww + 10, 7); g.fillRect(wx - 5, wy + wh, ww + 10, 6); const gr = g.createLinearGradient(0, wy, 0, wy + wh); gr.addColorStop(0, '#8aa0b0'); gr.addColorStop(1, '#26323c'); g.fillStyle = gr; g.fillRect(wx, wy, ww, wh); g.fillStyle = '#ece6da'; g.fillRect(wx + ww / 2 - 2, wy, 4, wh); g.fillRect(wx, wy + wh * 0.4, ww, 3); }
      noiseOverlay(g, W, H, 0.06, 1); } };
  function facadeMat(kind, cyl) { const key = 'f' + kind + (cyl ? 'c' : ''); if (DX[key]) return DX[key];
    const c = BK.cv(512, 768, g => FAC[kind](g, 512, 768, 32)), o = {map:BK.tx(c), roughness:0.78, metalness:0};
    if (kind === 'glass' || kind === 'tech') Object.assign(o, {roughness:0.14, metalness:0.6}); else if (kind === 'office') Object.assign(o, {roughness:0.38, metalness:0.25});
    if (kind === 'res' || kind === 'brick') { o.normalMap = BK.nrm(c, 2.2); o.normalScale = new THREE.Vector2(0.8, 0.8); }
    const m = new THREE.MeshStandardMaterial(o), env = (kind === 'glass' || kind === 'office' || kind === 'tech') && vxEnv(); if (env) { m.envMap = env; m.envMapIntensity = kind === 'office' ? 0.8 : 1.3; }
    m.onBeforeCompile = facadeShade(16, 24, cyl); m.customProgramCacheKey = () => cyl ? 'facadecyl' : 'facade16x24'; return (DX[key] = m); }
  // the city seen from above: a street grid every 64 m with lane marks and zebra crossings, pavements, courtyards with trees, plazas, car parks, low roofs (one tile = 256 m)
  function cityFloorT() { if (DX.city) return DX.city; DX.city = BK.tx(BK.cv(1024, 1024, (g, w, h) => {
      g.fillStyle = '#7d7f7c'; g.fillRect(0, 0, w, h);
      for (let by = 0; by < 4; by++) for (let bx = 0; bx < 4; bx++) { const x0 = bx * 256 + 40, y0 = by * 256 + 40, L = 176; let cuts = [[x0, y0, L, L]];
        if (Math.random() < 0.8) { const k = rand(0.35, 0.65) * L; cuts = Math.random() < 0.5 ? [[x0, y0, k - 3, L], [x0 + k + 3, y0, L - k - 3, L]] : [[x0, y0, L, k - 3], [x0, y0 + k + 3, L, L - k - 3]]; }
        for (const [x, y, ww, hh] of cuts) { const r = Math.random();
          if (r < 0.34) { g.fillStyle = '#6a8a4a'; g.fillRect(x, y, ww, hh); for (let i = 0; i < ww * hh / 90; i++) { const tx = x + rand(4, ww - 4), ty = y + rand(4, hh - 4), tr = rand(3, 6); g.fillStyle = 'rgba(20,40,16,.35)'; g.beginPath(); g.arc(tx + 2, ty + 2, tr, 0, 7); g.fill(); g.fillStyle = `hsl(${rand(90, 115)},${rand(30, 45)}%,${rand(24, 34)}%)`; g.beginPath(); g.arc(tx, ty, tr, 0, 7); g.fill(); } }
          else if (r < 0.58) { g.fillStyle = '#5e6064'; g.fillRect(x, y, ww, hh); g.fillStyle = '#6e7074'; g.fillRect(x + 3, y + 3, ww - 6, hh - 6); for (let i = 0; i < 3; i++) { g.fillStyle = '#4e5054'; g.fillRect(x + rand(8, ww - 24), y + rand(8, hh - 20), rand(8, 16), rand(6, 12)); } }
          else if (r < 0.8) { g.fillStyle = '#bcb6a8'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(0,0,0,.08)'; for (let i = x; i < x + ww; i += 8) { g.beginPath(); g.moveTo(i, y); g.lineTo(i, y + hh); g.stroke(); } }
          else { g.fillStyle = '#56585a'; g.fillRect(x, y, ww, hh); g.strokeStyle = 'rgba(240,240,240,.6)'; for (let i = x + 4; i < x + ww - 4; i += 10) { g.beginPath(); g.moveTo(i, y + 4); g.lineTo(i, y + 20); g.stroke(); g.beginPath(); g.moveTo(i, y + hh - 20); g.lineTo(i, y + hh - 4); g.stroke(); } for (let i = 0; i < ww * hh / 500; i++) { g.fillStyle = pick(['#d8d8d8', '#2a2a2a', '#8a1a1a', '#e8e8e8', '#3a4a6a']); g.fillRect(x + 5 + Math.floor(rand(0, (ww - 12) / 10)) * 10, Math.random() < 0.5 ? y + 6 : y + hh - 18, 6, 12); } } } }
      g.fillStyle = '#b4b0a6'; for (let k = 0; k <= 4; k++) { const c = k * 256; g.fillRect(c - 40, 0, 80, h); g.fillRect(0, c - 40, w, 80); }
      g.fillStyle = '#46484c'; for (let k = 0; k <= 4; k++) { const c = k * 256; g.fillRect(c - 28, 0, 56, h); g.fillRect(0, c - 28, w, 56); }
      g.fillStyle = 'rgba(240,240,230,.75)'; for (let k = 0; k <= 4; k++) { const c = k * 256; for (let t = 0; t < w; t += 24) { if (t % 256 > 36 && t % 256 < 220) { g.fillRect(c - 1, t, 2, 12); g.fillRect(t, c - 1, 12, 2); } } }
      for (let ky = 0; ky <= 4; ky++) for (let kx = 0; kx <= 4; kx++) { const cx = kx * 256, cy = ky * 256; g.fillStyle = 'rgba(240,240,230,.7)'; for (let i = -24; i < 24; i += 7) { g.fillRect(cx + i, cy - 38, 4, 9); g.fillRect(cx + i, cy + 29, 4, 9); g.fillRect(cx - 38, cy + i, 9, 4); g.fillRect(cx + 29, cy + i, 9, 4); } }
      noiseOverlay(g, w, h, 0.08, 2); })); return DX.city; }
  // water: a tinted mirror of the sky broken up by a ripple normal map that drifts
  function waterMat(col) { const key = 'w' + col; if (DX[key]) return DX[key];
    if (!DX.ripple) DX.ripple = BK.nrm(BK.cv(256, 256, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = rand(0, w), y = rand(0, h), r = rand(4, 16), v = Math.random() < 0.5 ? 255 : 0; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); gr.addColorStop(0, `rgba(${v},${v},${v},.12)`); gr.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r); } } }), 3.2);
    const n = DX.ripple.clone(); n.needsUpdate = true; const m = new THREE.MeshStandardMaterial({color:lin(col), roughness:0.07, metalness:0.2, normalMap:n, normalScale:new THREE.Vector2(0.65, 0.65)}), env = vxEnv(); if (env) { m.envMap = env; m.envMapIntensity = 1.15; } return (DX[key] = m); }
  // dressed granite in courses, with water stains (one tile = 4 m) — embankments, bridges, the lake's edge
  function stoneMat(rep, col) { if (!DX.stone) { const c = BK.cv(256, 256, (g, w, h) => { g.fillStyle = '#5a5852'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) { let x = -rand(0, 40); while (x < w) { const L = rand(40, 90), l = rand(54, 70); g.fillStyle = `hsl(${rand(30, 45)},${rand(4, 9)}%,${l}%)`; g.fillRect(x + 2, y + 2, L - 4, 28); g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(x + 2, y + 2, L - 4, 3); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x + 2, y + 26, L - 4, 4); x += L; } }
        BK.speck(g, 0, 0, w, h, 2500, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)', 'rgba(70,90,60,.12)'], [1, 3]); for (let i = 0; i < 12; i++) { const gr = g.createLinearGradient(0, h * 0.5, 0, h); gr.addColorStop(0, 'rgba(40,50,35,0)'); gr.addColorStop(1, 'rgba(40,50,35,.22)'); g.fillStyle = gr; g.fillRect(rand(0, w), 0, rand(4, 14), h); } });
      DX.stone = {map:BK.tx(c), normal:BK.nrm(c, 2.5)}; }
    const t = DX.stone.map.clone(), n = DX.stone.normal.clone(); t.needsUpdate = n.needsUpdate = true; t.repeat.set(rep, rep); n.repeat.set(rep, rep); return new THREE.MeshStandardMaterial({map:t, normalMap:n, color:lin(col || 0xffffff), roughness:0.88, side:THREE.DoubleSide}); }
  // ribbed steel cladding (one tile = 2 m, a rib every 25 cm)
  function cladMat(col, rx, ry) { if (!DX.clad) { const c = BK.cv(128, 128, (g, w, h) => { for (let x = 0; x < w; x++) { const k = 0.5 + 0.5 * Math.sin(x / w * Math.PI * 16); g.fillStyle = `rgb(${150 + k * 90 | 0},${150 + k * 90 | 0},${150 + k * 90 | 0})`; g.fillRect(x, 0, 1, h); } BK.speck(g, 0, 0, w, h, 500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.06)', 'rgba(120,80,40,.06)'], [1, 2]); }); DX.clad = {map:BK.tx(c), normal:BK.nrm(c, 4)}; }
    const t = DX.clad.map.clone(), n = DX.clad.normal.clone(); t.needsUpdate = n.needsUpdate = true; t.repeat.set(rx, ry); n.repeat.set(rx, ry); return new THREE.MeshStandardMaterial({map:t, normalMap:n, color:lin(col), roughness:0.42, metalness:0.5}); }
  const hazT = () => DX.haz || (DX.haz = BK.tx(BK.cv(128, 32, (g, w, h) => { g.fillStyle = '#f2c400'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1a1a'; for (let x = -32; x < w + 32; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); } })));
  const puffT = () => DX.puff || (DX.puff = canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 7; i++) { const x = rand(40, 88), y = rand(44, 84), r = rand(26, 40), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.6, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }));
  // a vertical strip along the course at a fixed offset x, from y0 to y1 (embankment and quay walls)
  function vwall(s0, s1, x, y0, y1, m, o = {}) { const P3 = [], U = [], I = [], st = o.step || 4, tl = o.tile || 4; let n = 0;
    for (let s = s0; s <= s1 + 0.01; s += st) { const A = P(s, x, y0, V()), B2 = P(s, x, y1, V()); P3.push(A.x, A.y, A.z, B2.x, B2.y, B2.z); U.push(s / tl, y0 / tl, s / tl, y1 / tl); if (n) I.push((n - 1) * 2, n * 2, (n - 1) * 2 + 1, (n - 1) * 2 + 1, n * 2, n * 2 + 1); n++; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); me.receiveShadow = true; scene.add(me); return me; }
  // a wall across the course at s (the ends of the canal and of the lake)
  function endWall(s, x0, x1, y0, y1, m) { const a = P(s, x0, y0, V()), b = P(s, x1, y0, V()), c = P(s, x1, y1, V()), d = P(s, x0, y1, V()), g = new THREE.BufferGeometry(), tl = 4;
    g.setAttribute('position', new THREE.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, d.x, d.y, d.z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([x0 / tl, y0 / tl, x1 / tl, y0 / tl, x1 / tl, y1 / tl, x0 / tl, y1 / tl], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); const me = new THREE.Mesh(g, m); scene.add(me); return me; }
  // trees are gathered per district and baked into one mesh per material: a few draw calls instead of thousands
  function tg(k) { if (!R.tg[k]) { R.tg[k] = new THREE.Group(); scene.add(R.tg[k]); } return R.tg[k]; }
  function bakeTrees() { for (const k of Object.keys(R.tg)) { const g = R.tg[k]; g.updateMatrixWorld(true); const by = new Map(); { const vm = []; g.traverse(o => { if (o.isMesh && o.userData.vm) vm.push(o); }); for (const o of vm) { o.parent.remove(o); o.matrixWorld.decompose(o.position, o.quaternion, o.scale); scene.add(o); } g.updateMatrixWorld(true); }   /* modelled trees stay whole: VM.lodScan batches them */
      g.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; if (!by.has(o.material)) by.set(o.material, []); by.get(o.material).push(o); });
      for (const [m, list] of by) { let n = 0; const gs = list.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(o.matrixWorld); n += q.attributes.position.count; return q; });
        const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2); let off = 0;
        for (const q of gs) { const c = q.attributes.position.count; P2.set(q.attributes.position.array, off * 3); if (q.attributes.normal) N2.set(q.attributes.normal.array, off * 3); if (q.attributes.uv) U2.set(q.attributes.uv.array, off * 2); off += c; q.dispose(); }
        const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P2, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); out.computeBoundingSphere();
        const me = new THREE.Mesh(out, m); me.castShadow = list.some(o => o.castShadow); me.receiveShadow = true; scene.add(me); }
      scene.remove(g); } R.tg = {}; }
  // many copies of one shape in course coordinates: [s, x, y, sx, sy, sz, yaw, pitch, roll]
  function inst(geo, mat, list, cast) { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), p = V(), sc = V();
    list.forEach(([s, x, y, sx, sy, sz, ry = 0, rx = 0, rz = 0], i) => { P(s, x, y, p); e.set(rx, headAt(s) + ry, rz); q.setFromEuler(e); M4.compose(p, q, sc.set(sx, sy, sz)); im.setMatrixAt(i, M4); }); im.count = list.length; im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }
  // =====================================================================  modern buildings, assembled from instanced parts (a handful of draw calls for the whole city):
  // stepped tiers in their façades, aluminium fins standing proud of the glass, light lines at each setback and along the crown, round glass towers,
  // spires with beacons, helipads, plant rooms, pergola frames on the residential slabs, cornices on the brick blocks
  const LEDS = [0x9fefff, 0xffffff, 0x7fd8ff, 0xc0b0ff, 0x8fffd0, 0x9fefff];
  const ledC = () => pick(LEDS);
  function bldB(n) { return R.bld[n] || (R.bld[n] = {}); }
  function bput(b, key, x, y, z, yaw, sx, sy, sz, col) { (b[key] || (b[key] = [])).push([x, y, z, yaw, sx, sy, sz, col]); }
  const brot = (cx, cz, yaw, lx, lz) => [cx + lx * Math.cos(yaw) + lz * Math.sin(yaw), cz - lx * Math.sin(yaw) + lz * Math.cos(yaw)];
  // vertical fins on the four faces of a w × d block, from y0 to y1
  function bfins(b, cx, cz, yaw, w, d, y0, y1, step, dep) { if (y1 - y0 < 2) return;
    for (const [fw, sg, ax] of [[w, 1, 1], [w, -1, 1], [d, 1, 0], [d, -1, 0]]) { const n = Math.max(2, Math.round(fw / step)); for (let i = 1; i < n; i++) { const t = -fw / 2 + i * fw / n, lx = ax ? t : sg * (w / 2 + dep / 2), lz = ax ? sg * (d / 2 + dep / 2) : t, [x, z] = brot(cx, cz, yaw, lx, lz);
      bput(b, 'fin', x, (y0 + y1) / 2, z, yaw, ax ? 0.16 : dep, y1 - y0, ax ? dep : 0.16); } } }
  // four light strips around a block's edge at height y (a box would cover the roof)
  function bledRim(b, cx, cz, yaw, w, d, y, col, t = 0.16) { for (const sg of [-1, 1]) { let [x, z] = brot(cx, cz, yaw, 0, sg * (d / 2 + 0.05)); bput(b, 'led', x, y, z, yaw, w + 0.2, t, 0.12, col); [x, z] = brot(cx, cz, yaw, sg * (w / 2 + 0.05), 0); bput(b, 'led', x, y, z, yaw, 0.12, t, d + 0.2, col); } }
  function building(bn, cx, cz, yaw, kind, w, d, h, o = {}) { const b = bldB(bn), tint = o.tint || 0xffffff, led = ledC();
    if (kind === 'round') { const r = Math.min(w, d); bput(b, 'c:glass', cx, h / 2, cz, yaw, r, h, r, tint); for (const y of [h * 0.5, h - 0.5]) bput(b, 'cled', cx, y, cz, yaw, r + 0.45, 0.35, r + 0.45, led);
      bput(b, 'ccap', cx, h + 1.6, cz, yaw, r * 0.72, 3.2, r * 0.72); bput(b, 'cled', cx, h + 2.85, cz, yaw, r * 0.74, 0.25, r * 0.74, led);
      if (h > 90) { const sh = rand(14, 26); bput(b, 'spire', cx, h + 3.2 + sh / 2, cz, yaw, 0.6, sh, 0.6); bput(b, 'beacon', cx, h + 3.3 + sh, cz, yaw, 0.5, 0.5, 0.5); } return; }
    let tiers = [[w, d, h]];
    if ((kind === 'glass' || kind === 'tech') && h > 60) tiers = [[w, d, h * rand(0.48, 0.6)], [w * 0.84, d * 0.84, h * rand(0.78, 0.88)], [w * 0.66, d * 0.68, h]];
    else if ((kind === 'office' || kind === 'tech') && h > 40 && Math.random() < 0.6) tiers = [[w, d, h * rand(0.6, 0.75)], [w * 0.78, d * 0.88, h]];
    let y0 = 0; tiers.forEach(([tw, td, top], i) => { bput(b, 'f:' + kind, cx, (y0 + top) / 2, cz, yaw, tw, top - y0, td, tint);
      if (kind === 'glass' || kind === 'tech') bfins(b, cx, cz, yaw, tw, td, y0 + (i ? 0.2 : 5), top - 0.5, kind === 'tech' ? 2.0 : 2.6, 0.42);
      else if (kind === 'office') bfins(b, cx, cz, yaw, tw, td, y0 + (i ? 0.2 : 5), top - 1.2, 3.4, 0.3);
      if (kind !== 'res' && kind !== 'brick') bledRim(b, cx, cz, yaw, tw + (kind === 'office' ? 0.6 : 0.84), td + (kind === 'office' ? 0.6 : 0.84), top - 0.3, led);
      if (i < tiers.length - 1) bput(b, 'slab', cx, top + 0.15, cz, yaw, tw + 0.3, 0.3, td + 0.3);   // the terrace at a setback
      y0 = top; });
    const [tw, td] = tiers[tiers.length - 1];
    if (kind === 'res') {   // a pergola frame crowns the slab, a plant room inside it, a light line under the frame
      for (const [lx, lz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = brot(cx, cz, yaw, lx * tw * 0.44, lz * td * 0.42); bput(b, 'frame', x, h + 2.4, z, yaw, 0.6, 4.8, 0.6); }
      for (const sg of [-1, 1]) { let [x, z] = brot(cx, cz, yaw, 0, sg * td * 0.42); bput(b, 'frame', x, h + 4.6, z, yaw, tw * 0.9, 0.5, 0.5); [x, z] = brot(cx, cz, yaw, sg * tw * 0.44, 0); bput(b, 'frame', x, h + 4.6, z, yaw, 0.5, 0.5, td * 0.86); }
      for (let i = -2; i <= 2; i++) { const [x, z] = brot(cx, cz, yaw, i * tw * 0.17, 0); bput(b, 'frame', x, h + 4.85, z, yaw, 0.25, 0.2, td * 0.84); }
      bput(b, 'cap', cx, h + 1.5, cz, yaw, tw * 0.42, 3.0, td * 0.42); bledRim(b, cx, cz, yaw, tw * 0.9, td * 0.86, h + 4.3, 0xffffff, 0.1); }
    else if (kind === 'brick') { bput(b, 'cornice', cx, h - 0.2, cz, yaw, tw + 0.6, 0.55, td + 0.6); bput(b, 'cornice', cx, 4.7, cz, yaw, tw + 0.3, 0.3, td + 0.3); bput(b, 'cap', cx, h + 1.2, cz, yaw, tw * 0.3, 2.4, td * 0.3); }
    else { const pad = Math.min(tw, td) > 17 && Math.random() < 0.3;
      if (pad) { const r = Math.min(tw, td) * 0.7; bput(b, 'pad', cx, h + 0.4, cz, yaw, r, 0.8, r); for (let k = 0; k < 16; k++) { const an = k / 16 * Math.PI * 2; bput(b, 'beacon', cx + Math.cos(an) * r * 0.52, h + 0.85, cz + Math.sin(an) * r * 0.52, 0, 0.22, 0.12, 0.22, 0x9fefff); } }
      else { bput(b, 'cap', cx, h + 1.6, cz, yaw, tw * rand(0.4, 0.58), 3.2, td * rand(0.4, 0.6)); const [x, z] = brot(cx, cz, yaw, tw * 0.3, -td * 0.25); bput(b, 'cap', x, h + 0.9, z, yaw, 3, 1.8, 2.4); }
      if (kind === 'glass' && h > 95 && !pad && Math.random() < 0.7) { const sh = rand(12, 24); bput(b, 'spire', cx, h + 3.2 + sh / 2, cz, yaw, 0.55, sh, 0.55); bput(b, 'beacon', cx, h + 3.3 + sh, cz, yaw, 0.5, 0.5, 0.5); }
      if ((kind === 'glass' || kind === 'tech') && h > 70) { const y0t = tiers.length > 1 ? tiers[tiers.length - 2][2] : 5, ht = h - y0t; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, z] = brot(cx, cz, yaw, sx * (tw / 2 + 0.3), sz * (td / 2 + 0.3)); bput(b, 'led', x, y0t + ht / 2, z, yaw, 0.2, ht - 1, 0.2, led); } } }
  }
  let PADT = null; const padT = () => PADT || (PADT = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#3a3e44'; q.fillRect(0, 0, w, h); q.strokeStyle = '#f2c400'; q.lineWidth = 10; q.beginPath(); q.arc(w / 2, h / 2, w / 2 - 22, 0, 7); q.stroke(); q.fillStyle = '#f2f2f2'; q.font = 'bold 120px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('H', w / 2, h / 2 + 8); }));
  function flushBuildings() { const GEO = {box:CG.box, cyl:new THREE.CylinderGeometry(0.5, 0.5, 1, 40), cyl8:new THREE.CylinderGeometry(0.5, 0.5, 1, 8), sph:new THREE.SphereGeometry(0.5, 10, 8)};
    const fin = stdMat({color:0xdfe4e8, metalness:0.7, roughness:0.28}), env = vxEnv(); if (env) { fin.envMap = env; fin.envMapIntensity = 0.9; }
    const DEF = {fin:[GEO.box, fin], led:[GEO.box, new THREE.MeshBasicMaterial({toneMapped:false})], cled:[GEO.cyl, new THREE.MeshBasicMaterial({toneMapped:false})], cap:[GEO.box, toon(0x6c7074, {roughness:0.7, metalness:0.3})], ccap:[GEO.cyl, toon(0x6c7074, {roughness:0.7, metalness:0.3})],
      slab:[GEO.box, toon(0xe4e6e8, {roughness:0.6})], frame:[GEO.box, toon(0xf0efea, {roughness:0.6})], cornice:[GEO.box, toon(0xe4dccc, {roughness:0.8})], spire:[GEO.cyl8, toon(0xc8ccd0, {metalness:0.8, roughness:0.25})], beacon:[GEO.sph, new THREE.MeshBasicMaterial({color:0xff2a20, toneMapped:false})],
      pad:[GEO.cyl, stdMat({map:padT(), roughness:0.8})], 'c:glass':[GEO.cyl, facadeMat('glass', true)]};
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), p = V(), sc = V(), col = new THREE.Color();
    for (const [bn, b] of Object.entries(R.bld)) for (const [key, list] of Object.entries(b)) { const [geo, mat] = key.startsWith('f:') ? [GEO.box, facadeMat(key.slice(2))] : DEF[key]; if (!geo) continue;
      const im = new THREE.InstancedMesh(geo, mat, list.length); let tinted = false;
      list.forEach(([x, y, z, yaw, sx, sy, sz, c], i) => { M4.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), sc.set(sx, sy, sz)); im.setMatrixAt(i, M4); if (c !== undefined) { im.setColorAt(i, col.setHex(c)); tinted = true; } else if (tinted || key === 'led' || key === 'cled' || key.startsWith('f:') || key === 'c:glass' || key === 'beacon') im.setColorAt(i, col.setHex(key === 'beacon' ? 0xff2a20 : 0xffffff)); });
      if (im.instanceColor) im.instanceColor.needsUpdate = true; im.frustumCulled = false; im.castShadow = bn === 'near' && !/led|beacon/.test(key); im.receiveShadow = true; scene.add(im); }
    R.bld = {}; }
  // ---------------- 0 · the Lanyun drone factory: a glass-and-steel hall, a roof with two launch pads, solar panels and antennas
  function factoryHQ() {
    const s0 = -38, s1 = 46, W = 24, H = yAt(START_S) - 3.4, g = new THREE.Group(); place(g, (s0 + s1) / 2, 0, 0);
    // the headquarters: a dark high-performance curtain wall behind aluminium fins, slab edges standing out at every floor, a glass balustrade with a light line on the roof
    const len = s1 - s0, body = mesh(CG.box, facadeMat('tech'), g, 0, (H - 0.1) / 2, 0); body.scale.set(W * 2, H - 0.1, len); body.castShadow = body.receiveShadow = true;
    const slabM = stdMat({color:0xe8ecee, metalness:0.4, roughness:0.35}); for (let y = 4.6; y < H - 1; y += 4) { const b = mesh(CG.box, slabM, g, 0, y, 0); b.scale.set(W * 2 + 1.1, 0.34, len + 1.1); }
    { const B = bldB('near'); P((s0 + s1) / 2, 0, 0, _v); const cx = _v.x, cz = _v.z, yaw = headAt((s0 + s1) / 2); bfins(B, cx, cz, yaw, W * 2, len, 4.8, H - 0.2, 2.0, 0.45); bledRim(B, cx, cz, yaw, W * 2 + 0.66, len + 0.66, H - 0.25, 0x40d8ff, 0.14); bledRim(B, cx, cz, yaw, W * 2 + 1.12, len + 1.12, 4.42, 0x9fefff, 0.08);
      for (const [x, c] of [[-2.2, 0x40d8ff], [2.2, 0xff5a40]]) for (let k = 0; k < 22; k++) { const an = k / 22 * Math.PI * 2; P(START_S + Math.sin(an) * 2.35, x + Math.cos(an) * 2.35, H + 0.08, _w); bput(B, 'beacon', _w.x, _w.y, _w.z, 0, 0.15, 0.08, 0.15, c); } }
    { const gl = stdMat({color:0xcfeaf5, transparent:true, opacity:0.32, roughness:0.05, metalness:0.4, depthWrite:false}); for (const sx of [-1, 1]) { const a = mesh(CG.box, gl, g, sx * (W - 0.15), H + 1.6, 0); a.scale.set(0.06, 1.2, len); a.castShadow = false; } for (const sz of [-1, 1]) { const a = mesh(CG.box, gl, g, 0, H + 1.6, sz * (len / 2 - 0.15)); a.scale.set(W * 2, 1.2, 0.06); a.castShadow = false; } }
    // the entrance on the street side: a cantilevered canopy lit from below on two slender columns, full-height glass doors
    { const z0 = len / 2, cm = stdMat({color:0xeef0f2, metalness:0.5, roughness:0.3}); const cn = mesh(CG.box, cm, g, 0, 5.0, z0 + 2.6); cn.scale.set(18, 0.4, 5.2); const ul = mesh(new THREE.PlaneGeometry(17, 4.6).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color:0xcff6ff, toneMapped:false}), g, 0, 4.78, z0 + 2.6); ul.castShadow = false;
      for (const x of [-7.5, 7.5]) mesh(CG.cyl, cm, g, x, 2.4, z0 + 4.6).scale.set(0.18, 4.8, 0.18); const dr2 = mesh(new THREE.PlaneGeometry(9, 3.8), stdMat({color:0x0c1820, metalness:0.7, roughness:0.08}), g, 0, 1.9, z0 + 0.09); dr2.castShadow = false;
      for (const x of [-2.25, 0, 2.25]) mesh(CG.box, cm, g, x, 1.9, z0 + 0.12).scale.set(0.08, 3.8, 0.04); }
    // a media screen on each long side: the company's mark and a drone over a grid of light
    { const scT = canvasTex(512, 384, (q, w, h) => { const gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#062030'); gr.addColorStop(1, '#020a12'); q.fillStyle = gr; q.fillRect(0, 0, w, h); q.strokeStyle = 'rgba(64,216,255,.14)'; q.lineWidth = 1; for (let x = 0; x < w; x += 24) { q.beginPath(); q.moveTo(x, 0); q.lineTo(x, h); q.stroke(); } for (let y = 0; y < h; y += 24) { q.beginPath(); q.moveTo(0, y); q.lineTo(w, y); q.stroke(); }
        q.strokeStyle = '#40d8ff'; q.lineWidth = 5; const cx = w / 2, cy = 120; q.beginPath(); q.moveTo(cx - 60, cy - 34); q.lineTo(cx + 60, cy + 34); q.moveTo(cx + 60, cy - 34); q.lineTo(cx - 60, cy + 34); q.stroke(); for (const [dx, dy] of [[-60, -34], [60, -34], [-60, 34], [60, 34]]) { q.beginPath(); q.ellipse(cx + dx, cy + dy, 30, 10, 0, 0, 7); q.stroke(); } q.fillStyle = '#40d8ff'; q.fillRect(cx - 16, cy - 12, 32, 24);
        q.fillStyle = '#ffffff'; q.font = 'bold 92px "Noto Sans SC", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('蓝云', w / 2, 248); q.fillStyle = '#7fe8ff'; q.font = 'bold 40px Oswald, sans-serif'; q.fillText('LANYUN DRONES', w / 2, 320); q.fillStyle = 'rgba(255,255,255,.6)'; q.font = '24px "Noto Sans SC", sans-serif'; q.fillText('智能制造', w / 2, 360); });
      const scM = new THREE.MeshBasicMaterial({map:scT, toneMapped:false}), fr = stdMat({color:0x1a1e22, metalness:0.6, roughness:0.4});
      for (const sx of [-1, 1]) { const fb = mesh(CG.box, fr, g, sx * (W + 0.5), 12.6, -len / 4); fb.scale.set(0.44, 9.8, 13.2); const sc = new THREE.Mesh(new THREE.PlaneGeometry(12.4, 9.3), scM); sc.position.set(sx * (W + 0.82), 12.6, -len / 4); sc.rotation.y = sx * Math.PI / 2; g.add(sc); }
      R.anim.push((dt, t) => { scM.color.setScalar(0.86 + Math.sin(t * 2.2) * 0.08); }); }
    const rfT = canvasTex(512, 512, (q, w, h) => { q.fillStyle = '#8e9296'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.12, 1); q.strokeStyle = 'rgba(60,64,70,.5)'; q.lineWidth = 2; for (let k = 0; k <= 8; k++) { q.beginPath(); q.moveTo(k * 64, 0); q.lineTo(k * 64, h); q.stroke(); q.beginPath(); q.moveTo(0, k * 64); q.lineTo(w, k * 64); q.stroke(); } }); rfT.wrapS = rfT.wrapT = THREE.RepeatWrapping; rfT.repeat.set(W / 8, len / 8);
    const rf = mesh(CG.box, stdMat({map:rfT, roughness:0.85}), g, 0, H - 0.057, 0); rf.scale.set(W * 2 - 0.02, 0.12, len - 0.02);   /* its top is the floor people stand on: it used to stick out eleven centimetres and swallow their feet, the pads and the walkway */ rf.receiveShadow = true;
    // a yellow walkway from the stair house to the pads, rooftop units, skylights over the assembly hall
    const walk = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:canvasTex(64, 512, (q, w, h) => { q.fillStyle = '#4a5058'; q.fillRect(0, 0, w, h); q.fillStyle = '#f2c400'; q.fillRect(0, 0, 6, h); q.fillRect(w - 6, 0, 6, h); for (let y = 0; y < h; y += 48) q.fillRect(10, y, w - 20, 8); }), polygonOffset:true, polygonOffsetFactor:-2})); place(walk, START_S - 14, 0, H + 0.02);
    const hut = mesh(CG.box, facadeMat('tech'), scene, 0, 0, 0); hut.scale.set(7, 3.6, 6); place(hut, START_S - 30, 0, H + 1.8); const dr = mesh(CG.box, stdMat({color:0x0c1820, metalness:0.7, roughness:0.1}), scene, 0, 0, 0); dr.scale.set(1.8, 2.6, 0.08); place(dr, START_S - 26.97, 0, H + 1.3);
    { const rs = mesh(CG.box, stdMat({color:0xeef0f2, metalness:0.4, roughness:0.35}), scene, 0, 0, 0); rs.scale.set(8.6, 0.36, 7.6); place(rs, START_S - 30, 0, H + 3.85); P(START_S - 30, 0, 0, _v); bledRim(bldB('near'), _v.x, _v.z, headAt(START_S - 30), 8.6, 7.6, H + 3.62, 0x40d8ff, 0.08); }
    for (const [ds, x] of [[-24, -14], [-24, 14], [-10, -16], [4, 15]]) { const u = OBJ.put(scene, OBJ.chiller()); place(u, START_S + ds, x, H); const bl = OBJ.put(scene, OBJ.fanBlades()); place(bl, START_S + ds, x, H + 1.98); R.anim.push((dt, t) => { bl.rotation.y += dt * 9; }); }
    for (let k = 0; k < 4; k++) place(OBJ.put(scene, OBJ.skylight()), START_S + 6 + (k % 2) * 12, k < 2 ? -9 : 9, H);
    for (const [ds, x] of [[-20, -20], [-4, -20], [12, 20], [-16, 20]]) place(OBJ.put(scene, OBJ.roofPipes()), START_S + ds, x > 0 ? Math.min(x, W - 2.2) : -Math.min(-x, W - 2.2), H);
    { const rl = toon(0xc8ccd0, {metalness:0.5}); for (const sd of [-1, 1]) { const r1 = mesh(CG.box, rl, scene, 0, 0, 0); r1.scale.set(0.06, 0.06, len); place(r1, (s0 + s1) / 2, sd * (W - 0.3), H + 1.15); } }
    const par = toon(0xd8dce0); for (const sx of [-1, 1]) { const p = mesh(CG.box, par, g, sx * (W - 0.15), H + 0.5, 0); p.scale.set(0.3, 1.0, len); } for (const sz of [-1, 1]) { const p = mesh(CG.box, par, g, 0, H + 0.5, sz * (len / 2 - 0.15)); p.scale.set(W * 2, 1.0, 0.3); }
    roof(s0, s1, -W, W, H);
    // the launch pads: dark discs, a lit ring, an H and the pilots' colours
    for (const [x, c] of [[-2.2, '#20c8ff'], [2.2, '#ff3a20']]) { const t = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#1c2026'; q.beginPath(); q.arc(w / 2, h / 2, w / 2 - 2, 0, 7); q.fill(); q.strokeStyle = c; q.lineWidth = 10; q.beginPath(); q.arc(w / 2, h / 2, w / 2 - 14, 0, 7); q.stroke(); q.strokeStyle = '#f2f2f2'; q.lineWidth = 4; q.setLineDash([14, 10]); q.beginPath(); q.arc(w / 2, h / 2, w / 2 - 34, 0, 7); q.stroke(); q.setLineDash([]); q.fillStyle = '#f2f2f2'; q.font = 'bold 110px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('H', w / 2, h / 2 + 6); });
      const pd = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 4.2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({map:t, transparent:true, polygonOffset:true, polygonOffsetFactor:-2})); place(pd, START_S, x, H + 0.03); }
    // solar panels on the back half of the roof, antennas, a wind sock, the company's sign on the parapet facing the course
    const sp = stdMat({map:MAT.solarT, roughness:0.25, metalness:0.5}); for (let i = 0; i < 6; i++) for (const sx of [-1, 1]) { const p = new THREE.Mesh(CG.box, sp); p.scale.set(7, 0.08, 3.2); p.rotation.x = -0.35; place(p, s0 + 6 + i * 4.2, sx * 14, H + 0.8); }
    for (const [x, hh] of [[-18, 7], [-16, 4.5], [17, 6]]) { const a = mesh(CG.cyl, toon(0xb8bcc0, {metalness:0.6}), scene, 0, 0, 0); a.scale.set(0.06, hh, 0.06); place(a, s0 + 10, x, H + hh / 2); const d = mesh(CG.sph, new THREE.MeshBasicMaterial({color:0xff3030}), scene, 0, 0, 0); d.scale.setScalar(0.12); place(d, s0 + 10, x, H + hh); }
    const sgT = canvasTex(1024, 192, (q, w, h) => { q.fillStyle = '#0a1a2e'; q.fillRect(0, 0, w, h); q.fillStyle = '#40d8ff'; q.font = 'bold 120px Oswald, sans-serif'; q.textBaseline = 'middle'; q.fillText('LANYUN', 40, h / 2 + 6); q.fillStyle = '#ffffff'; q.font = 'bold 110px "Noto Sans SC", sans-serif'; q.fillText('蓝云', 470, h / 2 + 8); q.fillStyle = '#9ad8ff'; q.font = 'bold 64px Oswald, sans-serif'; q.fillText('DRONES', 720, h / 2 + 4); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(26, 4.9), new THREE.MeshStandardMaterial({map:sgT, emissive:0xffffff, emissiveMap:sgT, emissiveIntensity:0.6})); place(sg, s1 + 0.4, 0, H + 3.0); scene.add(sg);
    for (const sx of [-1, 1]) { const post = mesh(CG.box, toon(0x2a2e34), scene, 0, 0, 0); post.scale.set(0.25, 3.2, 0.25); place(post, s1 + 0.2, sx * 12.5, H + 1.6); }
    // the plaza around the factory and the street out of the gate
    ribbon(s0 - 30, s1 + 30, () => [-60, 60, 0.044], stdMat({map:MAT.paveT, roughness:0.9}), {tile:6, back:8}); cityFrame(s0 - 30, s1 + 30, 60);
    // the plaza furnished: a row of trees in round granite planters along each side and across both ends, a staff car park beside the building with its bays
    // painted, lamps between the parking and the trees
    { const pl = [], lines = [], lp = [], lh = [], Wc = wAt(s0) + 6; R.cityParked = R.cityParked || [];
      const tree = (q, x) => { P(q, x, 0.6, _v); const t = VEG.tree({h:rand(7.5, 9), r:rand(2.2, 2.7), color:pick([0x6a9a44, 0x5f8f3e, 0x7aa84c]), sprigs:10}); t.position.copy(_v); tg('fplaza').add(t); pl.push([q, x, 0.3, 1.8, 0.6, 1.8]); };
      for (let q = s0 - 24; q <= s1 + 24; q += 10) for (const sd of [-1, 1]) tree(q, sd * 53);
      for (const q of [s0 - 25, s1 + 25]) for (let x = 14; x <= 46; x += 10) for (const sd of [-1, 1]) if (x > Wc) tree(q, sd * x);
      for (const sd of [-1, 1]) { for (let q = s0 + 3; q <= s1 - 3; q += 2.6) { lines.push([q - 1.3, sd * 31.5, 0.05, 5, 0.02, 0.12]); if (Math.random() < 0.5) { P(q, sd * 31.5, 0, _v); const h = headAt(q); R.cityParked.push([_v.x, _v.z, Math.atan2(Math.cos(h) * sd, -Math.sin(h) * sd) + rand(-0.03, 0.03)]); } }
        for (let q = s0; q <= s1; q += 20) { lp.push([q, sd * 44, 3.2, 0.12, 6.4, 0.12]); lh.push([q, sd * 44, 6.45, 0.5, 0.16, 0.5]); } }
      inst(new THREE.CylinderGeometry(1, 1, 1, 18), stdMat({color:0xbab4a8, roughness:0.8}), pl, true); inst(CG.box, new THREE.MeshBasicMaterial({color:0xf0f0ea}), lines); inst(CG.box, toon(0x2a2e34, {metalness:0.5}), lp, true); inst(CG.box, new THREE.MeshBasicMaterial({color:0xfff2d0}), lh); }
  }
  // ---------------- 1 · the hutong: courtyard houses of grey brick under curved tiled roofs, red doors, lanterns strung across the lane, a memorial arch
  function hutong() {
    const [a0] = C.zr[1], a = Math.max(a0, 120), b = C.zr[2][0] - 24, bm = texMat(MAT.brickT, 3, 1, {roughness:0.9}), red = toon(0xa01e16, {roughness:0.6}), lane = 4.6, hE = C.zr[2][0] - 10, deco = {wood:[], stone:[], paper:[], lant:[]};
    const hS = Math.max(a - 60, R.frames[0][1] + 1);   // the hutong's ground begins where the factory's plaza ends
    ribbon(hS, hE, () => [-lane, lane, 0.05], stdMat({map:MAT.hutT, roughness:0.92}), {tile:3}); cityFrame(hS, hE, 32);
    ribbon(hS, hE, () => [-32, -lane, 0.036], stdMat({map:MAT.hutT, color:0xd8d4cc, roughness:0.95}), {tile:5, back:16}); ribbon(hS, hE, () => [lane, 32, 0.036], stdMat({map:MAT.hutT, color:0xd8d4cc, roughness:0.95}), {tile:5, back:16});
    for (const sd of [-1, 1]) for (let s = Math.max(a - 50, hS + 2); s < b;) { const w = rand(10, 14), dp = rand(8, 11), x0 = lane + rand(0.2, 0.8), h = 3.2, roofTop = h + dp * 0.3 + 0.5;
      const hs = s + w / 2, hx = sd * (x0 + dp / 2), wall = new THREE.Mesh(CG.box, bm); wall.scale.set(dp, h, w - 0.4); place(wall, hs, hx, h / 2, 0); wall.castShadow = wall.receiveShadow = true;
      P(hs, hx, 0, _v); CNP.hallRoof(_v.x, _v.z, w - 0.4, dp, h, headAt(hs) + Math.PI / 2);
      const door = mesh(CG.box, red, scene, 0, 0, 0); door.scale.set(1.6, 2.4, 0.12); place(door, hs, sd * (x0 - 0.02), 1.2, Math.PI / 2);
      // the doorway: a dark lintel, a stone step, two stone drums, red couplets either side, a pair of lanterns; a tree in the courtyard behind
      deco.wood.push([hs, sd * (x0 - 0.08), 2.55, 2.3, 0.32, 0.22, Math.PI / 2]); deco.stone.push([hs, sd * (x0 - 0.45), 0.1, 2.4, 0.2, 0.8, Math.PI / 2], [hs - 1.05, sd * (x0 - 0.32), 0.36, 0.42, 0.7, 0.42], [hs + 1.05, sd * (x0 - 0.32), 0.36, 0.42, 0.7, 0.42]);
      deco.paper.push([hs - 1.0, sd * (x0 - 0.04), 1.4, 0.3, 1.35, 0.03, Math.PI / 2], [hs + 1.0, sd * (x0 - 0.04), 1.4, 0.3, 1.35, 0.03, Math.PI / 2]); deco.lant.push([hs - 1.25, sd * (x0 - 0.35), 2.3, 0.26, 0.3, 0.26], [hs + 1.25, sd * (x0 - 0.35), 2.3, 0.26, 0.3, 0.26]);
      if (Math.random() < 0.55) { P(hs + rand(-2, 2), sd * (x0 + dp + 3.4), 0, _v); const tr = VEG.tree({h:rand(8.5, 11), r:rand(2.2, 2.6), color:0x6f9a44}); tr.position.copy(_v); tg('hutong').add(tr); }
      boxObs(s + 0.2, s + w - 0.2, sd > 0 ? x0 - 0.2 : -(x0 + dp), sd > 0 ? x0 + dp : -(x0 - 0.2), 0, roofTop, {msg:TX('hitRoof')}); roof(s, s + w, sd > 0 ? x0 : -(x0 + dp), sd > 0 ? x0 + dp : -x0, roofTop);
      // a second row of courtyards behind, lower detail
      if (Math.random() < 0.85) { const w2 = rand(10, 14), wall2 = new THREE.Mesh(CG.box, bm); wall2.scale.set(dp, h, w2 - 0.4); place(wall2, hs, sd * (x0 + dp + 6 + dp / 2), h / 2, 0); P(hs, sd * (x0 + dp + 6 + dp / 2), 0, _v); CNP.hallRoof(_v.x, _v.z, w2 - 0.4, dp, h, headAt(hs) + Math.PI / 2); }
      s += w + rand(0.3, 2.5); }
    { const n0 = scene.children.length; CNP.flush(bm);
      // the roofs' dark underside lies only 12 cm under the tiles: far off the depth buffer can't tell them apart and they flicker; the underside is pushed back (a copy of
      // the kit's material, so the China map's own roofs are untouched)
      for (let i = n0; i < scene.children.length; i++) scene.children[i].traverse(o => { if (o.isMesh && o.material && o.material.color && o.material.color.getHex() === 0x060708) { o.material = o.material.clone(); o.material.polygonOffset = true; o.material.polygonOffsetFactor = 2; o.material.polygonOffsetUnits = 8; } }); }
    inst(CG.box, toon(0x3a2216, {roughness:0.7}), deco.wood, true); inst(CG.box, toon(0x9a988e, {roughness:0.85}), deco.stone, true); inst(CG.box, toon(0xc8201a, {roughness:0.6}), deco.paper); inst(CG.sph, toon(0xd8201a, {roughness:0.5}), deco.lant, true);
    // lanterns strung across the lane (soft: the drone brushes them), higher strings of kites above the roofs
    const lanternM = toon(0xd8201a, {roughness:0.5}), gold = toon(0xe0b850), cord = toon(0x3a2a1a);
    for (let s = a + 25; s < b - 10; s += rand(34, 46)) { const y0 = rand(6.2, 7.6), sag = 1.2, sp = 12, yx = x => y0 - sag * (1 - (x / sp) ** 2);
      const pts = []; for (let i = 0; i <= 16; i++) { const x = -sp + i * 2 * sp / 16; pts.push(P(s, x, yx(x), V())); } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 4, false), cord));
      for (let x = -sp + 2; x < sp - 1; x += 2.4) { const l = new THREE.Group(), body = mesh(CG.sph, lanternM, l, 0, 0, 0); body.scale.set(0.34, 0.3, 0.34); mesh(CG.cyl, gold, l, 0, 0.3, 0).scale.set(0.18, 0.06, 0.18); mesh(CG.cyl, gold, l, 0, -0.3, 0).scale.set(0.18, 0.06, 0.18); const ts = mesh(CG.box, toon(0xf2c400), l, 0, -0.52, 0); ts.scale.set(0.05, 0.3, 0.05); place(l, s, x, yx(x) - 0.45); const ph = Math.random() * 6; R.anim.push((dt, t) => { l.rotation.z = Math.sin(t * 1.4 + ph) * 0.12; }); }
      lineObs(s, -sp, sp, x => yx(x) - 0.4, {soft:true, msg:'🏮 ' + TX('lantern')}); }
    // the memorial arch (pailou) across the lane, three bays and four columns: red-lacquered columns with gilded rings on stone plinths flanked by drum
    // stones, two tiers of beams painted in the xuanzi manner (blue and green bands, a central medallion, rosettes, gold outlines), a row of brackets
    // (dougong) under each roof, glazed green tile roofs with a sagging curve, upturned eaves and a ridge with end ornaments; the centre bay rises higher,
    // a framed plaque on both faces; fly through the middle opening
    { const s = mix(a, b, 0.55), g = new THREE.Group(); place(g, s, 0, 0);
      const lacq = stdMat({map:canvasTex(64, 256, (q, w, h) => { q.fillStyle = '#9a1a12'; q.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(${Math.random() < 0.5 ? '60,0,0' : '255,120,90'},${rand(0.03, 0.08).toFixed(2)})`; q.fillRect(rand(0, w), 0, rand(1, 3), h); } }), roughness:0.32, metalness:0.05});
      const gold = stdMat({color:0xe0b040, roughness:0.3, metalness:0.8}), stone = stdMat({map:getTex('concrete'), color:0xc8c2b4, roughness:0.85});
      const paint = canvasTex(512, 128, (q, w, h) => { q.fillStyle = '#1f4f86'; q.fillRect(0, 0, w, h);
        for (const x0 of [0, w - 46]) { for (let k = 0; k < 4; k++) { q.fillStyle = k % 2 ? '#2f7a5a' : '#1f4f86'; q.fillRect(x0 + k * 11.5, 0, 11.5, h); } q.fillStyle = '#e0b850'; q.fillRect(x0, 0, 2, h); q.fillRect(x0 + 44, 0, 2, h); }
        for (const cx of [100, w - 100]) { q.fillStyle = '#2f7a5a'; q.fillRect(cx - 54, 6, 108, h - 12); for (const [r, c] of [[40, '#e8eef2'], [32, '#1f4f86'], [24, '#e8eef2'], [16, '#2f7a5a'], [8, '#e0b850']]) { q.fillStyle = c; q.beginPath(); q.ellipse(cx, h / 2, r * 1.1, r * 1.1 * (h / 128), 0, 0, 7); q.fill(); } for (const dy of [-1, 1]) { q.fillStyle = '#e8eef2'; q.beginPath(); q.arc(cx - 40, h / 2 + dy * 34, 12, 0, 7); q.arc(cx + 40, h / 2 + dy * 34, 12, 0, 7); q.fill(); } }
        q.fillStyle = '#e0b850'; q.beginPath(); q.moveTo(170, h / 2); q.lineTo(196, 8); q.lineTo(w - 196, 8); q.lineTo(w - 170, h / 2); q.lineTo(w - 196, h - 8); q.lineTo(196, h - 8); q.closePath(); q.fill();
        q.fillStyle = '#163a66'; q.beginPath(); q.moveTo(178, h / 2); q.lineTo(200, 13); q.lineTo(w - 200, 13); q.lineTo(w - 178, h / 2); q.lineTo(w - 200, h - 13); q.lineTo(200, h - 13); q.closePath(); q.fill();
        q.strokeStyle = 'rgba(224,184,80,.55)'; q.lineWidth = 2; for (let x = 220; x < w - 220; x += 26) { q.beginPath(); q.moveTo(x, h / 2); q.quadraticCurveTo(x + 13, h / 2 - 22, x + 26, h / 2); q.stroke(); }
        q.fillStyle = '#e0b850'; q.fillRect(0, 0, w, 3); q.fillRect(0, h - 3, w, 3); noiseOverlay(q, w, h, 0.04, 1); });
      const beamM = stdMat({map:paint, roughness:0.55}), panelM = stdMat({color:0x8a1810, roughness:0.5});
      const tileC = BK.cv(256, 256, (q, w, h) => { for (let y = 0; y < h; y += 32) { const gr = q.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, '#0f3a28'); gr.addColorStop(0.35, '#3a9a6a'); gr.addColorStop(0.55, '#5ab88a'); gr.addColorStop(1, '#0f3a28'); q.fillStyle = gr; q.fillRect(0, y, w, 32); } for (let x = 0; x < w; x += 64) { q.fillStyle = 'rgba(0,0,0,.18)'; q.fillRect(x, 0, 3, h); } noiseOverlay(q, w, h, 0.06, 1); });
      const tileM = new THREE.MeshStandardMaterial({map:BK.tx(tileC), normalMap:BK.nrm(tileC, 3), roughness:0.28, metalness:0.15}); tileM.map.repeat.set(0.6, 0.55); tileM.normalMap.repeat.set(0.6, 0.55); const env = vxEnv(); if (env) { tileM.envMap = env; tileM.envMapIntensity = 0.6; }
      const ridgeM = stdMat({color:0x1d5a40, roughness:0.35, metalness:0.1}), dgA = stdMat({color:0x2f7a5a, roughness:0.5}), dgB = stdMat({color:0x1f4f86, roughness:0.5});
      // a roof: the curved cross-section extruded along the bay, a ridge with end ornaments, eaves turning up at the four corners
      const roof = (xc, L, y0, D) => { const sh = new THREE.Shape(); sh.moveTo(-D, -0.08); sh.quadraticCurveTo(-D * 0.45, 0.12, 0, 1.15); sh.quadraticCurveTo(D * 0.45, 0.12, D, -0.08); sh.lineTo(D * 0.92, -0.26); sh.quadraticCurveTo(D * 0.4, -0.06, 0, 0.82); sh.quadraticCurveTo(-D * 0.4, -0.06, -D * 0.92, -0.26); sh.lineTo(-D, -0.08);
        const rg = new THREE.ExtrudeGeometry(sh, {depth:L, bevelEnabled:false, curveSegments:12}); rg.rotateY(Math.PI / 2); rg.translate(xc - L / 2, y0, 0); g.add(new THREE.Mesh(rg, tileM));
        const rd = mesh(CG.box, ridgeM, g, xc, y0 + 1.22, 0); rd.scale.set(L + 0.2, 0.26, 0.3);
        for (const sx of [-1, 1]) { const orn = mesh(CG.box, ridgeM, g, xc + sx * (L / 2 + 0.05), y0 + 1.5, 0); orn.scale.set(0.22, 0.6, 0.26); orn.rotation.z = -sx * 0.35; const ball = mesh(CG.sph, gold, g, xc + sx * (L / 2 + 0.18), y0 + 1.86, 0); ball.scale.setScalar(0.11);
          for (const sz of [-1, 1]) { const ev = mesh(CG.box, ridgeM, g, xc + sx * (L / 2 - 0.1), y0 + 0.02, sz * (D - 0.1)); ev.scale.set(0.7, 0.12, 0.22); ev.rotation.z = sx * 0.45; ev.rotation.y = sx * sz * 0.5; } } };
      // columns: lacquered shafts, gilded rings, plinths and drum stones
      for (const x of [-7, -2.8, 2.8, 7]) { const ctr = Math.abs(x) < 4, H = ctr ? 10.25 : 8.4, c = mesh(new THREE.CylinderGeometry(0.36, 0.4, 1, 16), lacq, g, x, 0.6 + (H - 0.6) / 2, 0); c.scale.set(1, H - 0.6, 1);
        for (const y of [H - 0.25, H - 1.1]) mesh(CG.cyl, gold, g, x, y, 0).scale.set(0.42, 0.1, 0.42);
        const pl = mesh(CG.box, stone, g, x, 0.3, 0); pl.scale.set(1.2, 0.6, 1.2); mesh(CG.cyl, stone, g, x, 0.68, 0).scale.set(0.52, 0.16, 0.52);
        for (const sz of [-1, 1]) { const bk = mesh(CG.box, stone, g, x, 0.55, sz * 0.95); bk.scale.set(0.5, 1.1, 0.7); const dr = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.36, 22), stone, g, x, 1.35, sz * 1.0); dr.rotation.z = Math.PI / 2; const dc = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.46, 16), stdMat({color:0xa8a294, roughness:0.8}), g, x, 1.35, sz * 1.0); dc.rotation.z = Math.PI / 2; }
        colObs(s, -x, 0.5, 0, H); }
      // the bays: a great beam, a red panel, a small beam, a row of brackets, then the roof (higher over the middle)
      for (const [x0, x1, yb, D] of [[-2.8, 2.8, 8.7, 1.55], [-7, -2.8, 6.9, 1.35], [2.8, 7, 6.9, 1.35]]) { const xc = (x0 + x1) / 2, L = x1 - x0 + 0.8;
        const bb = mesh(CG.box, beamM, g, xc, yb, 0); bb.scale.set(L, 0.72, 0.56); const pn = mesh(CG.box, panelM, g, xc, yb + 0.53, 0); pn.scale.set(L - 0.2, 0.34, 0.4); const sb = mesh(CG.box, beamM, g, xc, yb + 0.9, 0); sb.scale.set(L, 0.42, 0.5);
        const n = Math.round((L + 0.6) / 0.48); for (let i = 0; i < n; i++) { const x = x0 - 0.7 + (i + 0.5) * (L + 0.6) / n; const b1 = mesh(CG.box, i % 2 ? dgA : dgB, g, x, yb + 1.25, 0); b1.scale.set(0.26, 0.24, 0.62); const b2 = mesh(CG.box, i % 2 ? dgB : dgA, g, x, yb + 1.46, 0); b2.scale.set(0.34, 0.18, 0.9); const b3 = mesh(CG.box, gold, g, x, yb + 1.12, 0); b3.scale.set(0.2, 0.04, 0.58); }
        roof(xc, L + 1.4, yb + 1.62, D); boxObs(s - D, s + D, -x1 - 0.5, -x0 + 0.5, yb - 0.4, yb + 2.85); }
      // the plaque, framed in gold, on both faces of the middle bay
      const pl = canvasTex(256, 112, (q, w, h) => { q.fillStyle = '#e0b850'; q.fillRect(0, 0, w, h); q.fillStyle = '#b8862a'; for (let x = 4; x < w; x += 14) { q.fillRect(x, 2, 7, 5); q.fillRect(x, h - 7, 7, 5); } for (let y = 4; y < h; y += 14) { q.fillRect(2, y, 5, 7); q.fillRect(w - 7, y, 5, 7); } q.fillStyle = '#122e5e'; q.fillRect(12, 12, w - 24, h - 24); q.strokeStyle = '#e0b850'; q.lineWidth = 2; q.strokeRect(17, 17, w - 34, h - 34); q.fillStyle = '#f0c860'; q.font = 'bold 60px "Noto Sans SC", serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('蓝天', w / 2, h / 2 + 3); });
      for (const sz of [-1, 1]) { const fr = mesh(CG.box, gold, g, 0, 9.35, sz * 0.36); fr.scale.set(2.7, 1.15, 0.1); const pq = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.08), stdMat({map:pl, roughness:0.4, metalness:0.2})); pq.position.set(0, 9.35, sz * 0.44); pq.rotation.y = sz > 0 ? 0 : Math.PI; g.add(pq); }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); R.arch = s; }
    // kites over the lane (soft: the drone brushes them), in the Weifang tradition: Beijing swallow kites (沙燕) painted with bats, clouds and peaches,
    // a butterfly, red diamond kites with 福 and ribbon tails, a dragon-headed centipede kite whose discs ripple behind it; each painted on paper over a bamboo
    // frame (the spars drawn through it), bowed back a little, tethered by a thin line that sags away to a courtyard behind and to the left, where the wind comes from
    const KT = DX.kites || (DX.kites = (() => { const out = {}, ink = '#1a1410';
      const T = (fn) => canvasTex(512, 512, (g, w, h) => { g.lineJoin = g.lineCap = 'round'; fn(g, w, h); });
      const spar = (g, pts) => { g.strokeStyle = 'rgba(80,56,30,.85)'; g.lineWidth = 5; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.stroke(); };
      const swallow = (wing, band, body) => T((g) => { const sym = f => { f(1); g.save(); g.translate(512, 0); g.scale(-1, 1); f(-1); g.restore(); };
        sym(() => { g.beginPath(); g.moveTo(250, 150); g.bezierCurveTo(170, 96, 60, 92, 8, 132); g.bezierCurveTo(24, 220, 90, 292, 170, 318); g.bezierCurveTo(205, 326, 232, 322, 250, 312); g.closePath(); g.fillStyle = wing; g.fill(); g.lineWidth = 7; g.strokeStyle = ink; g.stroke();
          g.save(); g.clip(); g.fillStyle = band; g.beginPath(); g.moveTo(250, 170); g.bezierCurveTo(170, 140, 80, 140, 30, 160); g.lineTo(40, 178); g.bezierCurveTo(90, 165, 170, 168, 250, 196); g.fill();
          g.fillStyle = '#2a5aa8'; g.beginPath(); g.ellipse(140, 222, 46, 26, -0.45, 0, 6.283); g.fill(); g.fillStyle = '#f2c400'; g.beginPath(); g.ellipse(140, 222, 26, 13, -0.45, 0, 6.283); g.fill(); g.fillStyle = '#d8201a'; g.beginPath(); g.arc(140, 222, 7, 0, 6.283); g.fill();
          g.strokeStyle = '#1d8a3a'; g.lineWidth = 6; for (const [cx, cy] of [[70, 168], [96, 262], [200, 286]]) { g.beginPath(); g.arc(cx, cy, 13, 0.3, 3.6); g.stroke(); g.beginPath(); g.arc(cx + 16, cy + 4, 9, 3.4, 6.2); g.stroke(); } g.restore();   /* a cloud scroll and a peach-shaped medallion on each wing */
          g.beginPath(); g.moveTo(236, 330); g.bezierCurveTo(222, 390, 196, 450, 160, 502); g.lineTo(206, 486); g.bezierCurveTo(230, 430, 246, 384, 256, 352); g.closePath(); g.fillStyle = band; g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); });
        g.beginPath(); g.ellipse(256, 246, 36, 96, 0, 0, 6.283); g.fillStyle = body; g.fill(); g.lineWidth = 7; g.strokeStyle = ink; g.stroke();
        g.fillStyle = '#f2c400'; for (const y of [210, 250, 290]) { g.beginPath(); g.arc(256, y, 12, 0, 6.283); g.fill(); }
        g.beginPath(); g.arc(256, 118, 44, 0, 6.283); g.fillStyle = ink; g.fill(); for (const sx of [-1, 1]) { g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(256 + sx * 20, 112, 13, 10, 0, 0, 6.283); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(256 + sx * 20, 113, 6, 0, 6.283); g.fill(); }
        g.fillStyle = '#d8201a'; g.beginPath(); g.moveTo(244, 136); g.lineTo(268, 136); g.lineTo(256, 152); g.fill();
        spar(g, [256, 80, 256, 360]); spar(g, [24, 136, 140, 128, 256, 160, 372, 128, 488, 136]); });
      out.swallowR = swallow('#f6ecd2', '#c8201a', '#d8201a'); out.swallowB = swallow('#f6ecd2', '#1d5fa8', '#1d6fd8');
      out.butterfly = T((g) => { const lobe = (x, y, rx, ry, rot, c1, c2) => { const gr = g.createRadialGradient(x, y, 4, x, y, Math.max(rx, ry)); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.283); g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); };
        for (const sx of [-1, 1]) { lobe(256 + sx * 128, 170, 122, 96, sx * 0.35, '#ffd84a', '#e0601a'); lobe(256 + sx * 98, 330, 84, 70, -sx * 0.4, '#ffb0c8', '#c8285a');
          g.fillStyle = ink; g.beginPath(); g.arc(256 + sx * 150, 160, 30, 0, 6.283); g.fill(); g.fillStyle = '#2a7ad8'; g.beginPath(); g.arc(256 + sx * 150, 160, 18, 0, 6.283); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(256 + sx * 144, 154, 6, 0, 6.283); g.fill();
          g.strokeStyle = 'rgba(26,20,16,.7)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(256 + sx * 14, 200); g.quadraticCurveTo(256 + sx * (60 + k * 30), 120 + k * 12, 256 + sx * (150 + k * 22), 90 + k * 40); g.stroke(); } }
        g.fillStyle = ink; g.beginPath(); g.ellipse(256, 250, 18, 120, 0, 0, 6.283); g.fill(); g.beginPath(); g.arc(256, 124, 24, 0, 6.283); g.fill();
        g.strokeStyle = ink; g.lineWidth = 5; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(256 + sx * 8, 106); g.quadraticCurveTo(256 + sx * 40, 40, 256 + sx * 70, 30); g.stroke(); }
        spar(g, [256, 110, 256, 370]); spar(g, [20, 170, 256, 196, 492, 170]); });
      out.fu = T((g) => { g.beginPath(); g.moveTo(256, 14); g.lineTo(498, 256); g.lineTo(256, 498); g.lineTo(14, 256); g.closePath(); g.fillStyle = '#d01a14'; g.fill(); g.lineWidth = 16; g.strokeStyle = '#e8b41c'; g.stroke();
        g.beginPath(); g.moveTo(256, 60); g.lineTo(452, 256); g.lineTo(256, 452); g.lineTo(60, 256); g.closePath(); g.lineWidth = 4; g.strokeStyle = 'rgba(232,180,28,.8)'; g.stroke();
        g.fillStyle = '#f2c84a'; g.font = 'bold 200px "Noto Sans SC", "Noto Serif SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', 256, 268); spar(g, [256, 18, 256, 494]); spar(g, [18, 256, 494, 256]); });
      out.head = T((g) => { g.beginPath(); g.arc(256, 256, 236, 0, 6.283); g.fillStyle = '#d01a14'; g.fill(); g.lineWidth = 14; g.strokeStyle = '#e8b41c'; g.stroke();
        for (const sx of [-1, 1]) { g.fillStyle = '#1d8a3a'; g.beginPath(); g.moveTo(256 + sx * 60, 90); g.lineTo(256 + sx * 170, 10); g.lineTo(256 + sx * 120, 120); g.fill();
          g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(256 + sx * 90, 210, 56, 44, 0, 0, 6.283); g.fill(); g.lineWidth = 8; g.strokeStyle = ink; g.stroke(); g.fillStyle = ink; g.beginPath(); g.arc(256 + sx * 96, 214, 22, 0, 6.283); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(256 + sx * 88, 206, 7, 0, 6.283); g.fill();
          g.strokeStyle = '#e8b41c'; g.lineWidth = 7; g.beginPath(); g.moveTo(256 + sx * 60, 350); g.bezierCurveTo(256 + sx * 160, 360, 256 + sx * 200, 420, 256 + sx * 240, 380); g.stroke(); }
        g.fillStyle = '#f2c400'; g.beginPath(); g.ellipse(256, 340, 90, 50, 0, 0, Math.PI); g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); g.fillStyle = '#ffffff'; for (let x = 186; x <= 326; x += 28) { g.beginPath(); g.moveTo(x, 340); g.lineTo(x + 12, 362); g.lineTo(x + 24, 340); g.fill(); } });
      out.disc = T((g) => { g.beginPath(); g.arc(256, 256, 236, 0, 6.283); g.fillStyle = '#1d8a3a'; g.fill(); g.lineWidth = 16; g.strokeStyle = '#e8b41c'; g.stroke(); g.beginPath(); g.arc(256, 256, 150, 0, 6.283); g.fillStyle = '#d01a14'; g.fill();
        g.beginPath(); g.arc(256, 256, 70, 0, 6.283); g.fillStyle = '#f2c400'; g.fill(); g.lineWidth = 6; g.strokeStyle = ink; g.stroke(); });
      out.tail = canvasTex(32, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d01a14'); gr.addColorStop(0.5, '#f2c400'); gr.addColorStop(1, '#d01a14'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      return out; })());
    const kMat = (map, side = THREE.FrontSide) => new THREE.MeshStandardMaterial({map, alphaTest:0.5, side, roughness:0.75}), lineM = new THREE.LineBasicMaterial({color:0xe8e4da, transparent:true, opacity:0.55});
    const bowed = (W, H, bow) => { const g = new THREE.PlaneGeometry(W, H, 8, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -Math.abs(p.getX(i)) / (W / 2) * bow); g.computeVertexNormals(); return g; };
    const ribbonG = (n, w) => { const g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 2 * 3), uv = [], idx = []; for (let i = 0; i <= n; i++) { uv.push(0, i / n, 1, i / n); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } } g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.userData.w = w; g.userData.n = n; return g; };
    const tailM = new THREE.MeshStandardMaterial({map:KT.tail, emissive:0xffffff, emissiveMap:KT.tail, emissiveIntensity:0.32, side:THREE.DoubleSide, roughness:0.7}), discG = new THREE.CircleGeometry(0.5, 20), featherM = toon(0x2a2018), discM = kMat(KT.disc, THREE.DoubleSide);
    const KINDS = [['swallowR', 3.0, 2.9, 0.35, 0], ['fu', 2.0, 2.0, 0.12, 2], ['butterfly', 3.2, 3.0, 0.4, 2], ['centipede', 1.5, 1.5, 0, 0], ['swallowB', 3.0, 2.9, 0.35, 0], ['fu', 2.0, 2.0, 0.12, 2], ['butterfly', 3.2, 3.0, 0.4, 2]];
    const up = V(0, 1, 0), tmp = V(), tmp2 = V();
    KINDS.forEach(([kind, kw, kh, bow, tails], i) => { const s = a + 30 + (b - a - 60) * (i + rand(0.15, 0.85)) / KINDS.length, x = rand(-5, 5), y = rand(13, 17), ph = Math.random() * 6.283, kt = new THREE.Group(); scene.add(kt);
      const twoFace = (geo, map) => { const g = new THREE.Group(), back = geo.clone(), uv = back.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i)); g.add(new THREE.Mesh(geo, kMat(map)), new THREE.Mesh(back, kMat(map, THREE.BackSide))); return g; };   /* the painting reads the right way round from either side */
      const face = twoFace(kind === 'centipede' ? discG : bowed(kw, kh, bow), KT[kind === 'centipede' ? 'head' : kind]); if (kind === 'centipede') face.scale.setScalar(kw * 1.4); kt.add(face);
      const parts = [];   // things trailing downwind: ribbon tails, or the centipede's discs with their feather tips
      for (let k = 0; k < tails; k++) { const g = ribbonG(18, 0.09), m = new THREE.Mesh(g, tailM); m.frustumCulled = false; scene.add(m); parts.push({kind:'tail', m, g, off:(k - (tails - 1) / 2) * 0.5, len:kind === 'fu' ? 7 : 5}); }
      if (kind === 'centipede') for (let k = 0; k < 18; k++) { const d = new THREE.Mesh(discG, discM), r = 1.25 - k * 0.04; d.scale.setScalar(r); scene.add(d); const f = new THREE.Mesh(CG.box, featherM); d.add(f); f.position.z = -0.02; f.scale.set(1.9, 0.04, 0.04); parts.push({kind:'disc', m:d, k}); }
      const line = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(17 * 3), 3)), lineM); line.frustumCulled = false; scene.add(line);
      const cur = {s, x, y}, pos = V(), anc = V(), wind = V(), side = V();
      R.anim.push((dt, t) => { cur.x = x + Math.sin(t * 0.55 + ph) * 1.4 + Math.sin(t * 1.7 + ph * 2) * 0.3; cur.y = y + Math.sin(t * 0.9 + ph) * 0.9; P(s, cur.x, cur.y, pos); kt.position.copy(pos);
        P(s - 30, -30, 1, anc); wind.copy(pos).sub(anc).setY(0).normalize();   /* the flyer stands in a courtyard back on the left: the wind blows from there, slantwise over the lane, so the kites half face the drones coming up the lane */
        tmp2.copy(anc).sub(pos).normalize(); kt.lookAt(tmp.copy(pos).add(tmp2)); kt.rotateZ(Math.sin(t * 1.3 + ph) * 0.22);   /* the face turns to its flyer, rocking on the wind */
        side.crossVectors(wind, up).normalize();
        for (const pt of parts) { if (pt.kind === 'tail') { const p = pt.g.attributes.position.array, n = pt.g.userData.n, w = pt.g.userData.w; for (let i = 0; i <= n; i++) { const f = i / n, L = f * pt.len, wav = Math.sin(t * 5 + ph - f * 7) * 0.5 * f;
              tmp.copy(pos).addScaledVector(up, -kh * (kind === 'butterfly' ? 0.22 : 0.47) - L * 0.45).addScaledVector(wind, L * 0.85).addScaledVector(side, pt.off + wav); for (const [j, sg] of [[0, -1], [1, 1]]) { const o = (i * 2 + j) * 3; p[o] = tmp.x + side.x * sg * w; p[o + 1] = tmp.y + Math.sin(t * 6 + f * 9) * 0.04 * sg; p[o + 2] = tmp.z + side.z * sg * w; } }
            pt.g.attributes.position.needsUpdate = true; pt.g.computeVertexNormals(); }
          else { const k = pt.k + 1, L = k * 1.15; pt.m.position.copy(pos).addScaledVector(wind, L * 0.95).addScaledVector(up, -L * 0.2 + Math.sin(t * 3 + ph - k * 0.55) * 0.35 * Math.min(1, k / 4)).addScaledVector(side, Math.sin(t * 2.2 + ph - k * 0.45) * 0.7 * Math.min(1, k / 5)); pt.m.quaternion.copy(kt.quaternion); } }
        const lp = line.geometry.attributes.position.array; for (let i = 0; i <= 16; i++) { const f = i / 16; tmp.copy(pos).lerp(anc, f); tmp.y -= Math.sin(f * Math.PI) * 2.4; lp[i * 3] = tmp.x; lp[i * 3 + 1] = tmp.y; lp[i * 3 + 2] = tmp.z; } line.geometry.attributes.position.needsUpdate = true; });
      obs({s0:s - 2, s1:s + 2, soft:true, msg:'🪁 ' + TX('kite'), test:(r, t, p = 0) => Math.hypot(r.s - s, r.x - cur.x, r.y - cur.y) < Math.max(kw, kh) * 0.55 + p}); });
  }
  // ---------------- 2 · the canal: the water lies a metre below the street between granite embankments with a coping and a balustrade; willows and lamps
  // along the promenades, studios and flats beyond, arched stone bridges (under them or over them), pleasure boats
  const CWL = -0.9;
  function canal() {
    const [a, b] = C.zr[2], c0 = a - 10, c1 = b + 30, wM = waterMat(0x2c5a60), stone = stoneMat(1), cope = stdMat({map:getTex('concrete'), color:0xd8d4ca, roughness:0.75});
    R.lows.push([c0, c1, 9, CWL]);
    ribbon(c0, c1, () => [-9.05, 9.05, CWL], wM, {tile:7}); R.anim.push((dt, t) => { wM.normalMap.offset.set(t * 0.03, t * 0.017); });
    const pave = stdMat({map:MAT.paveT, roughness:0.9}); cityFrame(c0, c1, 48); ribbon(c0, c1, () => [-48, -9.6, 0.036], pave, {tile:5, back:16}); ribbon(c0, c1, () => [9.6, 48, 0.036], pave, {tile:5, back:16});
    for (const sd of [-1, 1]) { vwall(c0, c1, sd * 9, CWL - 0.4, 0.1, stone, {tile:4}); ribbon(c0, c1, () => sd > 0 ? [8.8, 9.7, 0.11] : [-9.7, -8.8, 0.11], cope, {tile:3}); }
    for (const s of [c0, c1]) endWall(s, -9, 9, CWL - 0.4, 0.1, stone);
    // the balustrade: square stone posts, a rail along the top; the lamps of the promenade
    const bridges = []; for (let k = 0; k < 4; k++) bridges.push(mix(a + 40, b - 50, k / 3));
    const posts = [], lampP = [], lampA = [], lampH = [];
    for (const sd of [-1, 1]) { for (let s = c0 + 1; s < c1 - 1; s += 2.4) if (!bridges.some(q => Math.abs(q - s) < 2.4)) posts.push([s, sd * 9.3, 0.62, 0.24, 1.0, 0.24]);
      const pts = []; for (let s = c0 + 1; s < c1 - 1; s += 6) pts.push(P(s, sd * 9.3, 1.14, V())); scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.ceil(pts.length * 2), 0.08, 5, false), cope));
      for (let s = c0 + 12; s < c1 - 6; s += 26) { lampP.push([s, sd * 10.8, 2.3, 0.14, 4.6, 0.14]); lampA.push([s, sd * 10.25, 4.55, 1.2, 0.08, 0.08]); lampH.push([s, sd * 9.7, 4.45, 0.55, 0.16, 0.32]); } }
    inst(CG.box, cope, posts, true); inst(CG.box, toon(0x2a2e34, {metalness:0.5, roughness:0.4}), lampP.concat(lampA), true); inst(CG.box, new THREE.MeshBasicMaterial({color:0xfff2d0}), lampH);
    // willows on the banks
    for (let s = c0 + 6; s < c1 - 6; s += rand(11, 16)) for (const sd of [-1, 1]) { P(s, sd * rand(12.8, 16), 0, _v); const t = VEG.tree({h:rand(6, 8), r:rand(2.4, 3.2), color:0x8ab050, weep:true}); t.position.copy(_v); tg('canal').add(t); }
    // warehouses turned into studios and new flats beyond the promenades
    for (let s = c0 + 10; s < c1 - 10; s += rand(24, 34)) for (const sd of [-1, 1]) { const k = pick(['res', 'office', 'brick', 'res', 'tech']), h = k === 'brick' ? rand(12, 20) : rand(20, 44), w = rand(14, 20), d = rand(12, 16); P(s, sd * rand(30, 34), 0, _v); building('near', _v.x, _v.z, headAt(s), k, d, w, h); }
    // the bridges: a humped deck on a stone arch with a ring of voussoirs, a balustrade with a rail, end blocks; under the arch there is just room for a drone
    // the underside of the arch: a quadratic from the springing (x 7, y 0) through (7, 2.8) to the crown (0, 2.9), sampled once; beyond the springing it is solid pier
    const AU = []; for (let i = 0; i <= 40; i++) { const u = i / 40; AU.push([(1 - u) * (1 - u) * 7 + 2 * (1 - u) * u * 7, 2 * (1 - u) * u * 2.8 + u * u * 2.9]); }
    const archUnder = ax => { if (ax >= 7) return -99; for (let i = 1; i < AU.length; i++) if (AU[i][0] <= ax) { const [x0, y0] = AU[i - 1], [x1, y1] = AU[i], f = (ax - x0) / ((x1 - x0) || 1e-6); return y0 + (y1 - y0) * f; } return 2.9; };
    const bm = stoneMat(0.25), ringM = stdMat({color:0xd8d2c4, roughness:0.8}), B0 = CWL - 0.4;
    const BAL = {post:[], cap:[], collar:[], panel:[], rail:[], kerb:[], drum:[], foot:[]};
    for (const s of bridges) { const g = new THREE.Group(); place(g, s, 0, 0, 0);
      const sh = new THREE.Shape(); sh.moveTo(-12, B0); sh.lineTo(-12, 3.4); sh.quadraticCurveTo(0, 4.6, 12, 3.4); sh.lineTo(12, B0); sh.lineTo(7.4, B0); sh.lineTo(7, 0); sh.quadraticCurveTo(7, 2.8, 0, 2.9); sh.quadraticCurveTo(-7, 2.8, -7, 0); sh.lineTo(-7.4, B0); sh.lineTo(-12, B0);
      const geo = new THREE.ExtrudeGeometry(sh, {depth:3.2, bevelEnabled:true, bevelThickness:0.06, bevelSize:0.06, bevelSegments:1, curveSegments:18}); geo.translate(0, 0, -1.6); const m = new THREE.Mesh(geo, bm); m.castShadow = m.receiveShadow = true; g.add(m);
      const qb = (p0, p1, p2, u) => (1 - u) * (1 - u) * p0 + 2 * (1 - u) * u * p1 + u * u * p2, arc = []; for (let i = 0; i <= 12; i++) arc.push(new THREE.Vector3(qb(7.25, 7.25, 0, i / 12), qb(0, 2.98, 3.12, i / 12), 0)); for (let i = 1; i <= 12; i++) arc.push(new THREE.Vector3(qb(0, -7.25, -7.25, i / 12), qb(3.12, 2.98, 0, i / 12), 0));
      for (const z of [-1.66, 1.66]) { const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc.map(p => p.clone().setZ(z))), 40, 0.2, 6, false), ringM); g.add(tb); }
      // the balustrade stands on the deck: its line follows the deck's own curve (the quadratic of the shape above: 3.4 at the ends, 4.0 at the crown).
      // Carved stone panels (栏板) between square posts (望柱) with lotus-bud heads, a rounded handrail along the panels, drum stones (抱鼓石) closing each end
      { const dY = x => 3.4 + 0.6 * (1 - (x / 12) ** 2), XS = []; for (let i = 0; i <= 10; i++) XS.push(-11 + i * 2.2); g.updateMatrixWorld(true); const L4 = (x, y, z, sx, sy, sz, rz = 0) => g.matrixWorld.clone().multiply(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(sx, sy, sz)));
        for (const z of [-1.42, 1.42]) { for (const x of XS) { const y = dY(x); BAL.post.push(L4(x, y + 0.6, z, 0.26, 1.2, 0.26)); BAL.cap.push(L4(x, y + 1.29, z, 0.2, 0.2, 0.2)); BAL.collar.push(L4(x, y + 1.17, z, 0.32, 0.08, 0.32)); }
          for (let i = 0; i < XS.length - 1; i++) { const xa = XS[i] + 0.13, xb = XS[i + 1] - 0.13, ya = dY(xa), yb = dY(xb), l = Math.hypot(xb - xa, yb - ya), an = Math.atan2(yb - ya, xb - xa), xm = (xa + xb) / 2, ym = (ya + yb) / 2;
            BAL.panel.push(L4(xm, ym + 0.42, z, l, 0.74, 0.1, an)); BAL.rail.push(L4(xm, ym + 0.86, z, l + 0.02, 0.12, 0.18, an)); BAL.kerb.push(L4(xm, ym + 0.03, z, l + 0.28, 0.08, 0.34, an)); }
          for (const sx of [-1, 1]) { BAL.drum.push(L4(sx * 11.66, dY(11.66) + 0.52, z, 0.34, 0.34, 0.2)); BAL.foot.push(L4(sx * 11.66, dY(11.66) + 0.09, z, 0.62, 0.18, 0.3)); } } }
      // what hits is the stone itself: the arch's underside (the same curve as the opening above) and the piers beside it, the deck and balustrade above; the corridor's floor dips there so the drone can drop under it
      obs({s0:s - 2.4, s1:s + 2.4, msg:TX('hitBridge'), test:(r, t, p = 0) => { const q = pad0 + p; if (Math.abs(r.s - s) > 1.6 + q * 0.8 || r.y > 5.7 + q) return false; return r.y + q * 0.8 > archUnder(Math.abs(r.x) + q * 0.6); }});
      roof(s - 1.6, s + 1.6, -12, 12, 4.6, 2.4); R.dips.push([s, 16, 0.5]); R.arches.push([s, archUnder]);
      ring(s, 0, 1.7, true, 0.68); }   /* a smaller gold ring that fits inside the arch */
    { const panT = DX.balT || (DX.balT = canvasTex(256, 96, (q, w, h) => { q.fillStyle = '#ddd7ca'; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(0,0,0,.16)'; q.fillRect(14, 12, w - 28, h - 24); q.fillStyle = '#e4dfd2'; q.fillRect(18, 16, w - 36, h - 32);
          q.strokeStyle = 'rgba(90,80,64,.55)'; q.lineWidth = 3; for (const cx of [w * 0.3, w * 0.7]) { q.beginPath(); q.arc(cx, h / 2, 14, 0.4, 5.6); q.stroke(); q.beginPath(); q.arc(cx + 20, h / 2 + 4, 9, 3.3, 6.0); q.stroke(); q.beginPath(); q.arc(cx - 20, h / 2 + 4, 9, 3.4, 6.1); q.stroke(); }
          q.beginPath(); q.moveTo(w * 0.42, h / 2); q.bezierCurveTo(w * 0.47, h / 2 - 14, w * 0.53, h / 2 + 14, w * 0.58, h / 2); q.stroke(); BK.speck(q, 0, 0, w, h, 400, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.1)']); }));
      const stoneL = stdMat({color:0xe0dace, roughness:0.85}), panM = stdMat({map:panT, roughness:0.85}), cylZ = new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2), bud = new THREE.SphereGeometry(1, 12, 8);
      const mk = (geo, mat, list) => { if (!list.length) return; const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); };
      mk(CG.box, stoneL, BAL.post); mk(bud, stoneL, BAL.cap); mk(CG.box, stoneL, BAL.collar); mk(CG.box, panM, BAL.panel); mk(CG.box, stoneL, BAL.kerb); mk(cylZ, stoneL, BAL.drum); mk(CG.box, stoneL, BAL.foot);
      { const rg = new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateZ(Math.PI / 2); mk(rg, stoneL, BAL.rail); } }
    // pleasure boats drifting on the water (hard: their canopies)
    for (let k = 0; k < 3; k++) { const bt = CNP.boat(k % 2 === 1); const s0 = mix(a + 70, b - 70, k / 2), x = k % 2 ? 4 : -4; place(bt, s0, x, CWL + 0.1, 0); bt.scale.setScalar(1.1); const sp = (k % 2 ? 1 : -1) * 1.2, ph = k * 30;
      R.anim.push((dt, t) => { const s = s0 + ((t * sp + ph) % 60 + 60) % 60 - 30; P(s, x, CWL + 0.1 + Math.sin(t * 1.4 + k) * 0.04, bt.position); bt.rotation.y = headAt(s) + (sp > 0 ? 0 : Math.PI); bt.rotation.z = Math.sin(t * 1.2 + k) * 0.03; });
      obs({s0:s0 - 34, s1:s0 + 34, msg:TX('hitBoat'), test:(r, t, p = 0) => { const s = s0 + ((t * sp + ph) % 60 + 60) % 60 - 30; return Math.abs(r.s - s) < 3.4 + pad0 + p && Math.abs(r.x - x) < 1.5 + pad0 + p && r.y < CWL + 3.9 + p; }}); }
    // the canal breeze: a slipstream low over the water
    R.slips.push({s0:a + 10, s1:b - 10, x:s => Math.sin(s * 0.03) * 4, y:s => 2.4 + Math.sin(s * 0.05) * 0.4});
  }
  // ---------------- 3 · the steel shed, modernised: ribbed steel walls with a band of clerestory glazing, I-beam columns, lattice roof trusses and a sawtooth
  // roof of north lights; overhead cranes on rails with swinging hook blocks, laser quality scanners, robot arms, a line of glowing slabs on rollers
  function shed() {
    const s0 = C.ps[14] - 4, s1 = C.ps[16] + 4, W = 9.5, H = 17.5, len = s1 - s0, sm0 = (s0 + s1) / 2;
    const steel = stdMat({color:0x4c5a68, metalness:0.65, roughness:0.4}), orange = stdMat({color:0xe8661a, roughness:0.36, metalness:0.15}), dark = stdMat({color:0x2a2e34, roughness:0.5, metalness:0.4}), yellow = stdMat({color:0xf2c000, roughness:0.45, metalness:0.1}), haz = stdMat({map:hazT(), roughness:0.5});
    // between the canal's promenades and the steelworks' yard: a linear park, so the course never crosses a bare patch of street grid. Lawn with a paved walk
    // along each side, rows of trees and benches, its own streets round it like every district
    { const g0 = R.frames[R.frames.length - 1][1] + 1, g1 = s0 - 61; if (g1 - g0 > 10) { cityFrame(g0, g1, 44); const me = R.frames.length - 1;
        ribbon(g0, g1, yields(() => [-44, 44, 0.03], me), stdMat({map:MAT.grassT, roughness:0.95}), {tile:10, back:22});
        const walk = stdMat({map:MAT.paveT, color:0xd8d0c0, roughness:0.9}); for (const sd of [-1, 1]) ribbon(g0, g1, () => sd > 0 ? [17, 20.5, 0.05] : [-20.5, -17, 0.05], walk, {tile:4, back:14});
        const Wc = Math.max(wAt(g0), wAt(g1)) + 4, bn = []; for (let q = g0 + 5; q < g1 - 3; q += 9) for (const sd of [-1, 1]) for (const x of [24, 31, 38]) { if (x < Wc || !freeAt(q, sd * x, me)) continue; P(q + (x === 31 ? 4.5 : 0), sd * x, 0.03, _v); const t = VEG.tree({h:rand(7, 9.5), r:rand(2.2, 2.8), color:pick([0x6a9a44, 0x5f8f3e, 0x7aa84c]), sprigs:10}); t.position.copy(_v); tg('linpark').add(t); }
        for (let q = g0 + 9; q < g1 - 5; q += 18) for (const sd of [-1, 1]) bn.push([q, sd * 21.4, 0.3, 0.6, 0.45, 1.8]); inst(CG.box, toon(0x7a5a3a, {roughness:0.8}), bn, true); } }
    ribbon(s0 - 60, s1 + 60, () => [-44, 44, 0.032], stdMat({map:getTex('concrete'), color:0x9a9e9e, roughness:0.9}), {tile:8, back:20}); cityFrame(s0 - 60, s1 + 60, 44);
    yardDress(s0 - 40, s1 + 56, 20, 41, [], ['shed', 'coil', 'coil', 'cont', 'shed']);
    // the steelworks' gate, where the yard begins: two clad steel pylons on hazard-striped plinths, a deep header with the works' name lit on both faces
    // and floodlights on top, chain-link fence from the pylons out to the yard's side fences, and on each side a truck lane with a gatehouse and a boom barrier
    { const s = s0 - 46, Wg = wAt(s) + 2.6, Hc = ceilAt(s) + 1.6, g = new THREE.Group(); place(g, s, 0, 0);
      const clad = cladMat(0x46525e, 2, 6), plinthM = new THREE.MeshStandardMaterial({map:(() => { const t = hazT().clone(); t.needsUpdate = true; t.repeat.set(1, 1); return t; })(), roughness:0.6});
      for (const sd of [-1, 1]) { const c = mesh(CG.box, clad, g, sd * Wg, Hc / 2 + 1, 0); c.scale.set(2.2, Hc + 2, 2.4); const pl = mesh(CG.box, plinthM, g, sd * Wg, 0.6, 0); pl.scale.set(2.6, 1.2, 2.8);
        const bead = mesh(CG.box, new THREE.MeshBasicMaterial({color:0x7dffb0, toneMapped:false}), g, sd * (Wg - 1.12), Hc / 2 + 1, 0); bead.scale.set(0.06, Hc - 1, 0.5); colObs(s, sd * Wg, 1.7, 0, Hc + 4, {msg:TX('crash')}); }
      const hd = mesh(CG.box, cladMat(0x3a4652, (2 * Wg + 2.2) / 3, 1.5), g, 0, Hc + 2.1, 0); hd.scale.set(2 * Wg + 2.2, 4.2, 2.6);
      const sgT = canvasTex(1024, 160, (q, w, h) => { q.fillStyle = '#0f1a22'; q.fillRect(0, 0, w, h); q.strokeStyle = '#7dffb0'; q.lineWidth = 4; q.strokeRect(6, 6, w - 12, h - 12); q.fillStyle = '#7dffb0'; q.font = 'bold 76px Oswald, "Noto Sans SC", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('绿色钢铁 · ' + TX('greenSteel'), w / 2, h / 2 + 4, w - 40); });
      for (const sz of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(2 * Wg, 20), Math.min(2 * Wg, 20) / 6.4), new THREE.MeshStandardMaterial({map:sgT, emissive:0xffffff, emissiveMap:sgT, emissiveIntensity:0.6})); sg.position.set(0, Hc + 2.2, sz * 1.32); sg.rotation.y = sz > 0 ? 0 : Math.PI; g.add(sg);
        const hb = new THREE.Mesh(new THREE.PlaneGeometry(2 * Wg + 2.2, 0.5), new THREE.MeshBasicMaterial({map:(() => { const t = hazT().clone(); t.needsUpdate = true; t.repeat.set(12, 1); return t; })()})); hb.position.set(0, Hc + 0.25, sz * 1.31); hb.rotation.y = sz > 0 ? 0 : Math.PI; g.add(hb); }
      for (const x of [-Wg * 0.6, 0, Wg * 0.6]) { const fl = mesh(CG.box, toon(0x2a2e34, {metalness:0.5}), g, x, Hc + 4.5, -0.6); fl.scale.set(1.2, 0.5, 0.5); const fh = mesh(CG.box, new THREE.MeshBasicMaterial({color:0xfff6dc, toneMapped:false}), g, x, Hc + 4.45, -0.88); fh.scale.set(1.0, 0.36, 0.05); }
      const fT = DX.fence, fM = new THREE.MeshStandardMaterial({map:fT, transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.5, metalness:0.4, depthWrite:false});
      for (const sd of [-1, 1]) { const x0 = Wg + 1.1, x1 = 42, mid = sd * (x0 + x1) / 2, L = x1 - x0;
        // the truck lane beside the pylon: a gatehouse with a band of windows, a flat roof, a boom barrier striped red and white
        const gh = mesh(CG.box, cladMat(0xd8dcdc, 1.5, 1), g, sd * (Wg + 9), 1.7, 2.5); gh.scale.set(4.2, 3.4, 3.6); const win = mesh(CG.box, stdMat({color:0x1a2632, roughness:0.1, metalness:0.6}), g, sd * (Wg + 9), 2.3, 2.5); win.scale.set(4.3, 1.0, 3.7);
        const rf = mesh(CG.box, toon(0x5a6068), g, sd * (Wg + 9), 3.5, 2.5); rf.scale.set(4.8, 0.25, 4.2);
        const bp = mesh(CG.box, toon(0x3a3e44), g, sd * (Wg + 4.5), 0.6, -1.2); bp.scale.set(0.4, 1.2, 0.4); const arm = mesh(CG.box, new THREE.MeshBasicMaterial({map:(() => { const t = canvasTex(64, 8, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#ffffff' : '#d01818'; q.fillRect(i * 8, 0, 8, h); } }); t.repeat.set(1, 1); return t; })()}), g, sd * (Wg + 4.5 + 3), 1.15, -1.2); arm.scale.set(6, 0.14, 0.14);
        const fn = new THREE.Mesh(new THREE.PlaneGeometry(L - 14, 2.45), fM); fn.material.map = (() => { const t = DX.fence.clone(); t.needsUpdate = true; t.repeat.set((L - 14) / 1.2, 2.45 / 1.2); return t; })(); fn.position.set(sd * (x0 + 14 + (L - 14) / 2), 1.25, 0); g.add(fn); }
      g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
    // the floor inside: sealed concrete, yellow walkway lines, hatched bands along the hot line
    ribbon(s0, s1, () => [-W, W, 0.04], stdMat({map:getTex('concrete'), color:0x7e868c, roughness:0.32, metalness:0.1}), {tile:6});
    const ym = new THREE.MeshBasicMaterial({color:0xe8b800}); for (const x of [-W + 2.4, W - 2.4]) ribbon(s0 + 1, s1 - 1, () => [x - 0.09, x + 0.09, 0.06], ym, {tile:4, step:6});
    for (const sd of [-1, 1]) ribbon(s0 + 4, s1 - 4, () => sd > 0 ? [1.95, 2.45, 0.055] : [-2.45, -1.95, 0.055], haz, {tile:1, step:6});
    // the walls: ribbed steel, a strip of clerestory glass with mullions near the top
    const glassBand = stdMat({color:0xcfe6f2, emissive:0x9fc4d8, emissiveIntensity:0.45, roughness:0.15, metalness:0.3}), mull = [];
    for (const sd of [-1, 1]) { const w = new THREE.Mesh(CG.box, cladMat(0x5c6e80, len / 2, H / 2)); w.scale.set(0.5, H, len); place(w, sm0, sd * (W + 0.25), H / 2); w.receiveShadow = true;
      const gl = new THREE.Mesh(CG.box, glassBand); gl.scale.set(0.66, 2.4, len - 2); place(gl, sm0, sd * (W + 0.25), H - 4.2); for (let s = s0 + 2; s < s1 - 1; s += 3) mull.push([s, sd * (W + 0.25), H - 4.2, 0.74, 2.4, 0.12]); }
    // roof: a deck, then the sawtooth of north-light glazing, one tooth per bay
    const rf = new THREE.Mesh(CG.box, cladMat(0x6a747c, (2 * W + 1) / 2, len / 2)); rf.scale.set(2 * W + 1, 0.4, len); place(rf, sm0, 0, H + 0.2); rf.castShadow = true;
    { const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(8, 0); sh.lineTo(0, 2.6); sh.lineTo(0, 0); const tg = new THREE.ExtrudeGeometry(sh, {depth:2 * W + 0.6, bevelEnabled:false}); tg.rotateY(-Math.PI / 2); tg.translate((2 * W + 0.6) / 2, 0, 0);
      const tm = stdMat({color:0x737d86, metalness:0.5, roughness:0.45}), gm = stdMat({color:0xbfe2f2, emissive:0x6a8a9a, emissiveIntensity:0.3, roughness:0.1, metalness:0.5});
      for (let s = s0 + 2; s < s1 - 9; s += 12) { const t = new THREE.Mesh(tg, tm); t.castShadow = true; place(t, s, 0, H + 0.4); const gp = new THREE.Mesh(CG.box, gm); gp.scale.set(2 * W, 2.3, 0.08); place(gp, s - 0.1, 0, H + 1.6); } }
    // columns (I-beams: two flanges and a web), crane rails along the walls, lattice trusses across the hall
    const stl = [];
    for (let s = s0; s <= s1 + 0.1; s += 12) { for (const sd of [-1, 1]) { const x = sd * (W - 0.45); stl.push([s, x - 0.26, H / 2, 0.07, H, 0.62], [s, x + 0.26, H / 2, 0.07, H, 0.62], [s, x, H / 2, 0.52, H, 0.08]); }
      stl.push([s, 0, H - 0.35, 2 * W, 0.22, 0.3], [s, 0, H - 2.7, 2 * W, 0.22, 0.3]); const n = 10, dx = 2 * W / n;
      for (let i = 0; i <= n; i++) { const x = -W + i * dx; stl.push([s, x, H - 1.52, 0.12, 2.35, 0.14]); if (i < n) { const L = Math.hypot(dx, 2.35), an = Math.atan2(2.35, dx) * (i % 2 ? 1 : -1); stl.push([s, x + dx / 2, H - 1.52, L, 0.1, 0.12, 0, 0, an]); } } }
    for (const sd of [-1, 1]) stl.push([sm0, sd * (W - 0.6), H - 2.95, 0.36, 0.3, len]);
    inst(CG.box, steel, stl, true); inst(CG.box, dark, mull);
    for (let s = s0; s <= s1; s += 12) { const sky = new THREE.Mesh(new THREE.PlaneGeometry(2 * W - 2, 5).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({color:0xdff4ff, side:THREE.DoubleSide})); place(sky, s + 6, 0, H - 0.02); }
    for (const sd of [-1, 1]) { const strip = new THREE.Mesh(CG.box, new THREE.MeshBasicMaterial({color:0xbfefff, toneMapped:false})); strip.scale.set(0.15, 0.15, len); place(strip, sm0, sd * (W - 0.9), H - 3.4); }
    // the entrance portal: a header with the sign and hazard stripes along its lower edge
    const sgT = canvasTex(1024, 160, (q, w, h) => { q.fillStyle = '#123'; q.fillRect(0, 0, w, h); q.fillStyle = '#7dffb0'; q.font = 'bold 84px Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('绿色钢铁 · ' + TX('greenSteel'), w / 2, h / 2 + 4); });
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(18, 2.8), new THREE.MeshStandardMaterial({map:sgT, emissive:0xffffff, emissiveMap:sgT, emissiveIntensity:0.55})); place(sg, s0 - 0.45, 0, H - 1.55, Math.PI);
    const front = new THREE.Mesh(CG.box, cladMat(0x46525e, (2 * W + 1) / 2, 2)); front.scale.set(2 * W + 1, 3.5, 0.5); place(front, s0, 0, H - 1.6); boxObs(s0 - 0.3, s0 + 0.3, -W, W, H - 3.4, H + 1);
    const hb = new THREE.Mesh(new THREE.PlaneGeometry(2 * W + 1, 0.45), new THREE.MeshBasicMaterial({map:(() => { const t = hazT().clone(); t.needsUpdate = true; t.repeat.set(10, 1); return t; })()})); place(hb, s0 - 0.34, 0, H - 3.2, Math.PI);
    // the line of glowing slabs on rollers down the middle of the floor, a heat glow over each
    const hotT = canvasTex(64, 256, (q, w, h) => { const gr = q.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#a02808'); gr.addColorStop(0.25, '#ff7a20'); gr.addColorStop(0.5, '#ffd27a'); gr.addColorStop(0.75, '#ff7a20'); gr.addColorStop(1, '#a02808'); q.fillStyle = gr; q.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { q.fillStyle = `rgba(${Math.random() < 0.5 ? '120,20,0' : '255,240,180'},${rand(0.05, 0.25).toFixed(2)})`; q.fillRect(rand(0, w), rand(0, h), rand(2, 6), rand(2, 10)); } });
    const hot = new THREE.MeshBasicMaterial({map:hotT, toneMapped:false}), glowM = new THREE.MeshBasicMaterial({map:puffT(), color:0xff8a30, transparent:true, opacity:0.5, blending:THREE.AdditiveBlending, depthWrite:false, toneMapped:false}), rol = [];
    for (let s = s0 + 6; s < s1 - 6; s += 2.2) rol.push([s, 0, 0.9, 3.2, 0.4, 0.4, 0, 0, 0]);
    inst(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).rotateZ(Math.PI / 2), dark, rol); inst(CG.box, steel, [[sm0, -1.75, 0.75, 0.16, 0.5, len - 12], [sm0, 1.75, 0.75, 0.16, 0.5, len - 12]]);
    const slabs = []; for (let k = 0; k < 6; k++) { const m = new THREE.Mesh(CG.box, hot); m.scale.set(2.4, 0.35, 7); scene.add(m); const gw = new THREE.Mesh(new THREE.PlaneGeometry(5, 10).rotateX(-Math.PI / 2), glowM); scene.add(gw); slabs.push([m, gw]); }
    R.anim.push((dt, t) => slabs.forEach(([m, gw], k) => { const s = s0 + 6 + ((t * 6 + k * 34) % (len - 12)); place(m, s, 0, 1.25); place(gw, s, 0, 1.6); gw.material.opacity = 0.42 + Math.sin(t * 7 + k) * 0.06; }));
    boxObs(s0 + 4, s1 - 4, -1.8, 1.8, 0, 1.6, {msg:TX('hitHot')});
    // overhead cranes: a yellow girder with hazard stripes and end trucks on the rails, a trolley, a striped hook block swinging on its cables
    for (let k = 0; k < 3; k++) { const sc = mix(s0 + 30, s1 - 30, k / 2), g = new THREE.Group(); scene.add(g); const gir = mesh(CG.box, yellow, g, 0, 0, 0); gir.scale.set(2 * W - 1.4, 0.9, 1.2); const hzb = mesh(CG.box, haz, g, 0, -0.47, 0); hzb.scale.set(2 * W - 1.6, 0.05, 1.0);
      for (const sd of [-1, 1]) { const tk = mesh(CG.box, dark, g, sd * (W - 0.9), -0.1, 0); tk.scale.set(0.8, 0.8, 2.6); for (const z of [-0.9, 0.9]) { const wh = mesh(CG.cyl, steel, g, sd * (W - 0.6), -0.55, z); wh.rotation.z = Math.PI / 2; wh.scale.set(0.25, 0.5, 0.25); } }
      const hook = new THREE.Group(); g.add(hook); const cab = mesh(CG.box, dark, hook, 0, 0.2, 0); cab.scale.set(1.6, 0.7, 1.6);
      for (const dx of [-0.3, 0.3]) mesh(CG.cyl, toon(0x1a1a1a), hook, dx, -3.6, 0).scale.set(0.03, 6.4, 0.03); const sv = mesh(CG.cyl, steel, hook, 0, -6.6, 0); sv.rotation.x = Math.PI / 2; sv.scale.set(0.42, 0.5, 0.42);
      const blk = mesh(CG.box, haz, hook, 0, -7.1, 0); blk.scale.set(1.0, 1.0, 0.7); const hk = mesh(new THREE.TorusGeometry(0.4, 0.11, 8, 14, Math.PI * 1.3), toon(0x3a3a3a, {metalness:0.6}), hook, 0, -7.95, 0); hk.rotation.z = Math.PI;
      const ph = k * 2.1, xs = t => Math.sin(t * 0.55 + ph) * (W - 3), sw = t => Math.sin(t * 1.7 + ph) * 0.6;
      R.anim.push((dt, t) => { place(g, sc, 0, H - 2.2); hook.position.x = -xs(t); hook.rotation.z = sw(t) * 0.25; });
      obs({s0:sc - 1, s1:sc + 1, msg:TX('hitCrane'), test:(r, tt, p = 0) => Math.abs(r.s - sc) < 0.9 + pad0 + p && Math.abs(r.x - (xs(tt) + Math.sin(sw(tt) * 0.25) * 6)) < 0.8 + pad0 + p && r.y > H - 10.8 - p && r.y < H - 2.6}); boxObs(sc - 0.7, sc + 0.7, -W, W, H - 2.8, H, {msg:TX('hitCrane')}); }
    // laser quality scanners: a red sheet of light sweeping up and down across the hall between two emitter masts with lenses and beacons
    const lens = new THREE.MeshBasicMaterial({color:0xff3040, toneMapped:false});
    for (let k = 0; k < 3; k++) { const s = mix(s0 + 18, s1 - 18, (k + 0.5) / 3) + 9, g = new THREE.Group(), lm = new THREE.MeshBasicMaterial({color:0xff2030, transparent:true, opacity:0.6, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide, toneMapped:false});
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2 * W - 1, 0.12), lm); g.add(sheet); for (let i = 0; i < 9; i++) mesh(new THREE.PlaneGeometry(2 * W - 1, 0.03), lm, g, 0, (i - 4) * 0.04, 0);
      for (const sd of [-1, 1]) { const em = new THREE.Mesh(CG.box, dark); em.scale.set(0.5, H - 3, 0.5); place(em, s, sd * (W - 0.3), (H - 3) / 2); const bc = mesh(CG.sph, lens, scene, 0, 0, 0); bc.scale.setScalar(0.14); place(bc, s, sd * (W - 0.3), H - 2.9); const ln = mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 12).rotateZ(Math.PI / 2), lens, g, sd * -(W - 0.62), 0, 0); }
      const yv = t => 7.8 + Math.sin(t * (1.1 + k * 0.25) + k * 2) * 4.6; place(g, s, 0, 8); R.anim.push((dt, t) => { g.position.y = yv(t); lm.opacity = 0.45 + Math.sin(t * 20) * 0.15; });
      obs({s0:s - 0.6, s1:s + 0.6, msg:TX('hitLaser'), test:(r, tt, p = 0) => Math.abs(r.s - s) < 0.5 + pad0 * 0.5 + p * 0.5 && Math.abs(r.y - yv(tt)) < 0.45 + p}); }
    // robot arms beside the line, reaching out over the edges: a base on a plate, a turret, jointed arms and a gripper, a hazard ring on the floor around their reach
    const ringG = new THREE.RingGeometry(3.3, 3.6, 40).rotateX(-Math.PI / 2), ringT = hazT().clone(); ringT.needsUpdate = true; ringT.repeat.set(12, 1); const ringM = new THREE.MeshBasicMaterial({map:ringT, polygonOffset:true, polygonOffsetFactor:-2});
    for (let k = 0; k < 6; k++) { const s = mix(s0 + 14, s1 - 14, k / 5), sd = k % 2 ? 1 : -1, g = new THREE.Group(); place(g, s, sd * (W - 2.2), 0);
      mesh(CG.cyl, dark, g, 0, 0.12, 0).scale.set(1.15, 0.24, 1.15); mesh(CG.cyl, orange, g, 0, 0.75, 0).scale.set(0.8, 1.05, 0.8); const rg = new THREE.Mesh(ringG, ringM); rg.position.y = 0.07; g.add(rg);
      const up = new THREE.Group(); up.position.y = 1.3; g.add(up); mesh(CG.cyl, dark, up, 0, 0, 0).scale.set(0.62, 0.3, 0.62); mesh(CG.sph, dark, up, 0, 0.2, 0).scale.setScalar(0.46);
      const a1 = mesh(CG.box, orange, up, 0, 1.6, 0); a1.scale.set(0.5, 3.0, 0.55); const el = new THREE.Group(); el.position.y = 3.2; up.add(el); mesh(CG.sph, dark, el, 0, 0, 0).scale.setScalar(0.38);
      const a2 = mesh(CG.box, orange, el, 0, 0, 1.4); a2.scale.set(0.4, 0.42, 2.5); const wr = mesh(CG.cyl, dark, el, 0, 0, 2.75); wr.rotation.x = Math.PI / 2; wr.scale.set(0.24, 0.3, 0.24);
      for (const fx of [-0.13, 0.13]) mesh(CG.box, toon(0x9aa0a6, {metalness:0.7, roughness:0.3}), el, fx, 0, 3.08).scale.set(0.07, 0.2, 0.36);
      const ph = k * 1.3, yaw = t => Math.sin(t * 0.9 + ph) * 0.9; R.anim.push((dt, t) => { up.rotation.y = (sd > 0 ? -Math.PI / 2 : Math.PI / 2) + yaw(t); el.rotation.x = Math.sin(t * 1.3 + ph) * 0.3; });
      obs({s0:s - 3.5, s1:s + 3.5, msg:TX('hitRobot'), test:(r, tt, p = 0) => { const reach = 3 * Math.cos(yaw(tt)), along = 3 * Math.sin(yaw(tt)) * -sd, tx = sd * (W - 2.2) - sd * reach; return Math.abs(r.s - (s + along)) < 0.6 + pad0 + p && Math.abs(r.x - tx) < 0.7 + pad0 + p && r.y > 3.4 - pad0 && r.y < 5.6 + pad0; }}); }
    ring(mix(s0, s1, 0.3), 0, 8, false); ring(mix(s0, s1, 0.5), -4, 5, true); ring(mix(s0, s1, 0.72), 3, 11, false);
  }
  // ---------------- 4 · chimneys and cooling towers: a slalom between the filtered stacks (service galleries, aviation lights, scrubbers at their feet),
  // cooling towers on their ring of legs with plumes of water vapour, pipe racks along the corridor, steam vents that lift the drone
  function stacks() {
    const [a, b] = C.zr[4];
    const band = canvasTex(64, 256, (q, w, h) => { for (let i = 0; i < 8; i++) { q.fillStyle = i % 2 ? '#d8d8d4' : '#c8301e'; q.fillRect(0, i * 32, w, 32); } noiseOverlay(q, w, h, 0.08, 1); });
    const pourT = canvasTex(128, 256, (q, w, h) => { q.fillStyle = '#c6c3bc'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.1, 1); for (let y = 0; y < h; y += 32) { q.fillStyle = 'rgba(0,0,0,.13)'; q.fillRect(0, y, w, 2); q.fillStyle = 'rgba(255,255,255,.12)'; q.fillRect(0, y + 2, w, 1); } for (let i = 0; i < 14; i++) { const x = rand(0, w), gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,52,44,.22)'); gr.addColorStop(1, 'rgba(60,52,44,0)'); q.fillStyle = gr; q.fillRect(x, 0, rand(2, 8), h * rand(0.3, 1)); } });
    pourT.repeat.set(3, 6);
    const plain = stdMat({map:pourT, roughness:0.9}), bandM = stdMat({map:band, roughness:0.7}), grate = toon(0x3a3e44, {metalness:0.6, roughness:0.4}), rail = toon(0xd8a020, {roughness:0.5}), beacon = new THREE.MeshBasicMaterial({color:0xff2020, toneMapped:false}), tankM = stdMat({color:0xb4c0ba, metalness:0.45, roughness:0.35});
    const xs = [[-5, 0.22], [6, 0.38], [-7, 0.55], [4, 0.72], [-3, 0.88]], gal = [], tanks = [], sup = [];
    for (const [x, f] of xs) { const s = mix(a, b, f), hh = 52, rAt = y => 2.6 - 0.8 * (y / hh), c = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 2.6, hh, 24), plain); place(c, s, x, hh / 2); c.castShadow = true; const top = new THREE.Mesh(new THREE.CylinderGeometry(1.88, 2.02, 9, 24), bandM); place(top, s, x, hh - 4.5);
      // service galleries: a grated ring and a yellow guard rail, at two thirds of the height and under the band; red beacons on top
      for (const gy of [hh * 0.6, hh - 9.4]) { const r = rAt(gy) + 0.8, pl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.16, 24), grate); place(pl, s, x, gy); const rl = new THREE.Mesh(new THREE.TorusGeometry(r - 0.04, 0.05, 4, 32).rotateX(Math.PI / 2), rail); place(rl, s, x, gy + 1.05); for (let k = 0; k < 8; k++) { const an = k / 8 * Math.PI * 2; gal.push([s + Math.sin(an) * (r - 0.05), x + Math.cos(an) * (r - 0.05), gy + 0.55, 0.05, 1.0, 0.05]); } }
      for (let k = 0; k < 3; k++) { const an = k / 3 * Math.PI * 2, bc = mesh(CG.sph, beacon, scene, 0, 0, 0); bc.scale.setScalar(0.22); P(s + Math.sin(an) * 1.9, x + Math.cos(an) * 1.9, hh + 0.2, bc.position); R.anim.push((dt, t) => { bc.visible = Math.sin(t * 3.2) > 0; }); }
      // the scrubbers: two horizontal tanks on saddles and a duct into the chimney's foot (all below the corridor's floor)
      const sd = x > 0 ? 1 : -1; for (const ds of [-2.4, 2.4]) { tanks.push([s + ds, x + sd * 4.6, 1.35, 1.1, 4.3, 1.1, 0, Math.PI / 2]); sup.push([s + ds - 1.4, x + sd * 4.6, 0.4, 1.9, 0.8, 0.35], [s + ds + 1.4, x + sd * 4.6, 0.4, 1.9, 0.8, 0.35]); }
      sup.push([s, x + sd * 2.8, 1.5, 1.6, 0.9, 0.9]);
      colObs(s, x, 2.3, 0, hh, {msg:TX('hitChimney')});
      const st = []; for (let i = 0; i < 6; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({map:puffT(), color:0xffffff, transparent:true, opacity:0.55, depthWrite:false})); scene.add(p); st.push(p); }
      const base = P(s, x, hh, V()); R.anim.push((dt, t) => st.forEach((p, i) => { const u = ((t * 0.25 + i / 6) % 1); p.position.set(base.x + u * 6, base.y + 1 + u * 14, base.z + u * 3); p.scale.setScalar(3 + u * 8); p.material.opacity = 0.6 * (1 - u); })); }
    inst(CG.box, rail, gal); inst(new THREE.CylinderGeometry(1, 1, 1, 16), tankM, tanks, true); inst(CG.box, grate, sup, true);
    // cooling towers: the hyperbolic shell on a ring of raking legs, a rim, rain streaks; a plume of vapour drifting off each
    const ctT = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#d6d2ca'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.1, 2); for (let i = 0; i < 40; i++) { const x = rand(0, w), gr = q.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,64,56,.16)'); gr.addColorStop(rand(0.3, 1), 'rgba(70,64,56,0)'); q.fillStyle = gr; q.fillRect(x, 0, rand(2, 10), h); } for (let y = 0; y < h; y += 21) { q.fillStyle = 'rgba(0,0,0,.05)'; q.fillRect(0, y, w, 1); } });
    ctT.repeat.set(8, 1);
    const ct = []; for (let i = 0; i <= 24; i++) { const t = i / 24, r = 15 - Math.sin(t * Math.PI * 0.85) * 5.5 + t * 2; ct.push(new THREE.Vector2(r, 3.2 + t * 43)); } const ctg = new THREE.LatheGeometry(ct, 48), ctM = stdMat({map:ctT, roughness:0.92, side:THREE.DoubleSide}), legM = [], dq = new THREE.Quaternion();
    const plumeM = []; for (const [f, x] of [[0.3, -44], [0.5, 46], [0.78, -46]]) { const s = mix(a, b, f), m = new THREE.Mesh(ctg, ctM); place(m, s, x, 0); m.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(ct[24].x, 0.4, 6, 48).rotateX(Math.PI / 2), stdMat({color:0xbcb8b0, roughness:0.9})); place(rim, s, x, 46.2);
      const c0 = P(s, x, 0, V()); for (let k = 0; k < 28; k++) { const an = k / 28 * Math.PI * 2, rad = V(Math.cos(an), 0, Math.sin(an)); dq.setFromAxisAngle(rad, (k % 2 ? 1 : -1) * 0.24); legM.push(new THREE.Matrix4().compose(V(c0.x + rad.x * 14.7, 1.6, c0.z + rad.z * 14.7), dq.clone(), V(0.55, 3.5, 0.55))); }
      for (let i = 0; i < 9; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({map:puffT(), color:0xf6f8fa, transparent:true, opacity:0.5, depthWrite:false})); scene.add(p); plumeM.push([p, P(s, x, 46, V()), i / 9]); } }
    { const im = new THREE.InstancedMesh(CG.box, ctM, legM.length); legM.forEach((m, i) => im.setMatrixAt(i, m)); im.castShadow = true; scene.add(im); }
    R.anim.push((dt, t) => plumeM.forEach(([p, b0, o]) => { const u = (t * 0.035 + o) % 1; p.position.set(b0.x + u * 40, b0.y + 4 + u * 55, b0.z + u * 14); p.scale.setScalar(16 + u * 40); p.material.opacity = 0.55 * Math.min(1, u * 6) * (1 - u); }));
    // pipe racks outside the corridor: portal frames every 12 m carrying three pipes
    // pipe racks outside the corridor: portal frames every 12 m of I-section steel on concrete pedestals, knee braces under the top beam, three pipes on shoes,
    // flanged every 6 m and marked to the national colour code (GB 7231): aluminium-clad steam with red bands, water in green, gas in yellow, each with its flow arrow
    const IG = (() => { const sh = new THREE.Shape(), f = 0.15, t = 0.03, w = 0.012; sh.moveTo(-f, -f); sh.lineTo(f, -f); sh.lineTo(f, -f + t); sh.lineTo(w, -f + t); sh.lineTo(w, f - t); sh.lineTo(f, f - t); sh.lineTo(f, f); sh.lineTo(-f, f); sh.lineTo(-f, f - t); sh.lineTo(-w, f - t); sh.lineTo(-w, -f + t); sh.lineTo(-f, -f + t); sh.lineTo(-f, -f);
      return new THREE.ExtrudeGeometry(sh, {depth:1, bevelEnabled:false}).translate(0, 0, -0.5); })();
    const cols = [], beams = [], braces = [], peds = [], shoes = [], flanges = [];
    for (const sd of [-1, 1]) { for (let s = a - 10; s < b + 10; s += 12) { for (const cx of [21.5, 24.5]) { cols.push([s, sd * cx, 3.65, 1, 7.3, 1]); peds.push([s, sd * cx, 0.2, 0.7, 0.4, 0.7]);
          const dx = Math.sign(23 - cx) * sd * 0.75; braces.push([s, sd * cx + dx / 2, 6.62, 1.06, 0.1, 0.1, 0, 0, Math.atan2(0.62, -dx)]); }
        beams.push([s, sd * 23, 7.1, 3.6, 1, 1], [s, sd * 23, 4.6, 3.6, 0.8, 0.8]); }
      [[-1, 0.36, 'steam'], [0, 0.26, 'water'], [1, 0.3, 'gas']].forEach(([dx, rr, kind]) => { const pts = []; for (let s = a - 10; s < b + 10; s += 8) pts.push(P(s, sd * (23 + dx), 7.25 + rr + 0.08, V()));
        const t = pipeT(kind).clone(); t.needsUpdate = true; t.repeat.set((b - a + 20) / 14, 1); const tb = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 3, rr, 14, false), stdMat({map:t, metalness:0.45, roughness:0.4})); tb.castShadow = true; scene.add(tb);
        for (let s = a - 10; s < b + 10; s += 12) shoes.push([s, sd * (23 + dx), 7.28, 0.26, 0.1, 0.4]); for (let s = a - 4; s < b + 6; s += 6) flanges.push([s, sd * (23 + dx), 7.25 + rr + 0.08, rr * 1.34, rr * 1.34, 0.09]); }); }
    inst(IG.clone().rotateX(Math.PI / 2), grate, cols, true); inst(IG.clone().rotateY(Math.PI / 2), grate, beams, true); inst(CG.box, grate, braces, true); inst(CG.box, stdMat({map:getTex('concrete'), color:0xc4c0b8, roughness:0.9}), peds, true);
    inst(CG.box, toon(0x3a3e44, {metalness:0.5}), shoes, true); inst(new THREE.CylinderGeometry(1, 1, 1, 16).rotateX(Math.PI / 2), stdMat({color:0x8a9096, metalness:0.7, roughness:0.35}), flanges, true);
    // steam vents in the corridor: grated pits ringed with hazard stripes; columns of rising warm air
    const ventT = canvasTex(128, 128, (q, w, h) => { q.fillStyle = '#1a1c1e'; q.fillRect(0, 0, w, h); q.fillStyle = '#5a6066'; for (let i = 0; i < w; i += 10) { q.fillRect(i, 0, 3, h); q.fillRect(0, i, w, 3); } }), vM = new THREE.MeshStandardMaterial({map:ventT, metalness:0.6, roughness:0.4, polygonOffset:true, polygonOffsetFactor:-2}), hzT = hazT().clone(); hzT.needsUpdate = true; hzT.repeat.set(14, 1); const hzM = new THREE.MeshBasicMaterial({map:hzT, polygonOffset:true, polygonOffsetFactor:-2});
    for (const [f, x] of [[0.3, 2], [0.47, -4], [0.63, 3], [0.82, -2]]) { const s = mix(a, b, f), r = 3.6; R.updrafts.push({s, x, r, top:34}); const gr = new THREE.Mesh(new THREE.CircleGeometry(r, 32).rotateX(-Math.PI / 2), vM); place(gr, s, x, 0.05); const hr = new THREE.Mesh(new THREE.RingGeometry(r, r + 0.5, 40).rotateX(-Math.PI / 2), hzM); place(hr, s, x, 0.06);
      const pf = []; for (let i = 0; i < 9; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({map:puffT(), color:0xf4f8fa, transparent:true, opacity:0.4, depthWrite:false})); scene.add(p); pf.push(p); }
      const base = P(s, x, 0, V()); R.anim.push((dt, t) => pf.forEach((p, i) => { const u = ((t * 0.45 + i / 9) % 1); p.position.set(base.x + Math.sin(i * 2.1 + t) * 0.8, 0.5 + u * 30, base.z + Math.cos(i * 1.7 + t) * 0.8); p.scale.setScalar(2.4 + u * 6); p.material.opacity = 0.45 * (1 - u); }));
      ring(s + 8, x, 22, true); }
    const yS = Math.max(a - 20, R.frames[R.frames.length - 1][1] + 1);   // the chimneys' yard begins where the steelworks' yard ends
    ribbon(yS, b + 20, () => [-70, 70, 0.028], stdMat({map:getTex('concrete'), color:0x9a9e9a, roughness:0.9}), {tile:8, back:24}); cityFrame(yS, b + 20, 70);
    yardDress(Math.max(a - 16, yS + 4), b + 16, 28, 67, [[mix(a, b, 0.3), 44, 20], [mix(a, b, 0.5), 46, 20], [mix(a, b, 0.78), 46, 20]], ['tank', 'cont', 'shed', 'tank', 'cont']);
  }
  // ---------------- 5 · the energy park: solar fields (fly low: they charge the battery), wind turbines turning across the corridor, power lines
  function energy() {
    const [a, b0] = C.zr[5], sA = C.ps[22] - 20, sB = C.ps[23] + 20, eEnd = Math.min(b0 + 30, C.zr[6][0] + 31 - 18), b = eEnd - 30;   // the park stops at its wall, before the avenue where the streets begin
    const eS = Math.max(a - 30, R.frames[R.frames.length - 1][1] + 17);   // the park begins across the street that closes the chimneys' yard
    cityFrame(eS, b + 30, 120); ribbon(eS, b + 30, yields(() => [-120, 120, 0.024], R.frames.length - 1), stdMat({map:MAT.grassT, roughness:0.95}), {tile:10, back:28});
    R.solar.push([sA, sB]);
    const panel = stdMat({map:MAT.solarT, roughness:0.2, metalness:0.55}), frame = toon(0x9aa0a6, {metalness:0.6}); const env = vxEnv(); if (env) { panel.envMap = env; panel.envMapIntensity = 1.0; }
    const PI = new THREE.InstancedMesh(CG.box, panel, 1400), FI = new THREE.InstancedMesh(CG.box, frame, 1400); let n = 0; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
    for (let s = sA - 40; s < sB + 40; s += 4.2) for (let x = -60; x <= 60; x += 3.4) { if (n >= 1400) break; P(s, x, 1.5, _v); e.set(-0.5, headAt(s) + Math.PI, 0); q.setFromEuler(e); M4.compose(_v, q, V(3, 0.06, 3.6)); PI.setMatrixAt(n, M4); M4.compose(V(_v.x, 0.75, _v.z), q.identity(), V(0.12, 1.5, 0.12)); FI.setMatrixAt(n, M4); n++; }
    PI.count = FI.count = n; PI.receiveShadow = true; scene.add(PI, FI); roof(sA - 40, sB + 40, -60, 60, 2.2);
    const sun = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), new THREE.MeshBasicMaterial({map:canvasTex(512, 128, (q2, w, h) => { q2.fillStyle = '#f2c400'; q2.fillRect(0, 0, w, h); q2.fillStyle = '#1a1a1a'; q2.font = 'bold 60px Oswald, sans-serif'; q2.textAlign = 'center'; q2.textBaseline = 'middle'; q2.fillText('☀ ' + TX('solarSign'), w / 2, h / 2 + 3); })})); place(sun, sA + 2, 13, 4.2, Math.PI); const sp = mesh(CG.box, frame, scene, 0, 0, 0); sp.scale.set(0.2, 3, 0.2); place(sp, sA + 2, 13, 1.5);
    // wind turbines: white towers, nacelles, three blades sweeping half the corridor each
    const tw = stdMat({color:0xf2f4f4, roughness:0.4}), bladeG = (() => { const sh = new THREE.Shape(); sh.moveTo(0, -0.6); sh.quadraticCurveTo(4, -1.4, 22, -0.25); sh.lineTo(22, 0.25); sh.quadraticCurveTo(4, 0.9, 0, 0.6); return new THREE.ExtrudeGeometry(sh, {depth:0.25, bevelEnabled:false}); })();
    const TUR = [[C.ps[25], -16, 30, 0.22], [C.ps[25] + 70, 15, 32, -0.2], [C.ps[26] + 30, -14, 30, 0.24], [C.ps[27] - 10, 17, 30, -0.26]];
    for (const [s, x, hub, spd] of TUR) { const g = new THREE.Group(); place(g, s, x, 0); const tower = mesh(new THREE.CylinderGeometry(1.1, 2.0, hub, 16), tw, g, 0, hub / 2, 0); tower.castShadow = true;
      const nac = mesh(new THREE.CylinderGeometry(1.15, 1.25, 5.6, 18).rotateX(Math.PI / 2), tw, g, 0, hub, -1.2); mesh(CG.sph, tw, g, 0, hub, -4.0).scale.set(1.15, 1.15, 0.7); mesh(CG.box, toon(0x9aa4a8, {roughness:0.6}), g, 0, hub + 1.25, -2).scale.set(0.9, 0.12, 2.4); const trf = mesh(CG.box, toon(0xd8dcd8, {roughness:0.6}), g, 3.6, 1.0, 0); trf.scale.set(2.2, 2.0, 1.8); const rot = new THREE.Group(); rot.position.set(0, hub, 1.8); g.add(rot); mesh(CG.sph, tw, rot, 0, 0, 0).scale.set(1.3, 1.3, 1.8);
      for (let k = 0; k < 3; k++) { const bl = new THREE.Mesh(bladeG, tw); bl.rotation.z = k * 2 * Math.PI / 3; bl.castShadow = true; rot.add(bl); }
      R.anim.push((dt, t) => { rot.rotation.z = t * spd * 2 * Math.PI; });
      colObs(s, x, 2.0, 0, hub + 1.5, {msg:TX('hitTurbine')});
      obs({s0:s, s1:s + 3.6, msg:TX('hitBlade'), test:(r, tt, p = 0) => { if (Math.abs(r.s - (s + 1.8)) > 1.1 + p) return false; const dx = -(r.x - x), dy = r.y - hub; for (let k = 0; k < 3; k++) { const an = tt * spd * 2 * Math.PI + k * 2 * Math.PI / 3, ux = Math.cos(an), uy = Math.sin(an), along = dx * ux + dy * uy; if (along < 0 || along > 22.5) continue; if (Math.abs(-dx * uy + dy * ux) < 1.1 + pad0 + p) return true; } return false; }});
      R.slips.push({s0:s + 8, s1:s + 60, x:() => x * 0.6, y:() => hub}); ring(s + 1.8, x > 0 ? -6 : 6, hub, true); }
    { const grav = stdMat({map:getTex('dirt'), color:0xc8c0b0, roughness:0.95}), cab = []; for (const sd of [-1, 1]) { ribbon(sA - 40, sB + 40, () => sd > 0 ? [61.5, 65.5, 0.035] : [-65.5, -61.5, 0.035], grav, {tile:6}); for (let s = sA - 30; s < sB + 30; s += 42) cab.push([s, sd * 67.2, 1.26, 1.4, 2.2, 3.0, sd > 0 ? 0 : Math.PI]); }
      /* each turbine string's box transformer (箱变): a pale steel cabinet on a concrete pad facing the track, twin doors with handles and a warning sign,
         louvred vents, a rain hood overhanging its top */
      const cabT = DX.cabT || (DX.cabT = canvasTex(512, 256, (g) => { g.fillStyle = '#e2e4e0'; g.fillRect(0, 0, 512, 256); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(127, 14, 3, 230); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.strokeRect(12, 12, 232, 234);
        for (const x of [110, 146]) { g.fillStyle = '#5a5e62'; g.fillRect(x, 108, 6, 34); } g.fillStyle = '#8a8e92'; for (const [x, y] of [[16, 40], [16, 200], [238, 40], [238, 200]]) g.fillRect(x, y, 5, 16);
        const louv = (x, y, w, n) => { for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(0,0,0,.32)'; g.fillRect(x, y + i * 7, w, 3); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(x, y + i * 7 + 3, w, 1); } };
        louv(30, 200, 80, 5); louv(146, 200, 80, 5);
        g.fillStyle = '#f2c400'; g.beginPath(); g.moveTo(64, 40); g.lineTo(92, 88); g.lineTo(36, 88); g.closePath(); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 4; g.stroke(); g.fillStyle = '#1a1a1a'; g.beginPath(); g.moveTo(66, 52); g.lineTo(56, 70); g.lineTo(64, 70); g.lineTo(60, 82); g.lineTo(72, 64); g.lineTo(64, 64); g.closePath(); g.fill();
        g.fillStyle = '#ffffff'; g.fillRect(150, 40, 80, 30); g.fillStyle = '#1d4f8a'; g.font = 'bold 18px "Noto Sans SC", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('箱变 T-07', 190, 56); g.fillStyle = '#c8201a'; g.font = 'bold 13px "Noto Sans SC", sans-serif'; g.fillText('高压危险', 64, 104);
        g.fillStyle = '#dcdedb'; g.fillRect(256, 0, 256, 256); louv(290, 40, 188, 8); louv(290, 160, 188, 8); g.strokeStyle = 'rgba(0,0,0,.2)'; g.strokeRect(268, 12, 232, 234); }));
      const cabG = DX.cabG || (DX.cabG = atlasBox({px:[0, 0, 0.5, 1], nx:[0.5, 0, 1, 1], py:[0.5, 0, 1, 1], ny:[0.5, 0, 1, 1], pz:[0.5, 0, 1, 1], nz:[0.5, 0, 1, 1]}));
      inst(cabG, stdMat({map:cabT, roughness:0.5, metalness:0.2}), cab, true); inst(CG.box, stdMat({color:0xc8ccd0, metalness:0.4, roughness:0.4}), cab.map(([s, x]) => [s, x, 2.42, 1.75, 0.12, 3.35]), true);
      inst(CG.box, stdMat({map:getTex('concrete'), color:0xc4c0b8, roughness:0.9}), cab.map(([s, x]) => [s, x, 0.08, 1.9, 0.16, 3.5]), true);
      for (const sd of [-1, 1]) for (let s = Math.max(a - 20, eS + 4); s < b + 20; s += rand(10, 14)) { P(s, sd * rand(80, 84), 0, _v); const t = VEG.tree({h:rand(12, 15), r:rand(3.2, 3.8), kind:'tall', limbs:0, color:0x5f8a3a}); t.position.copy(_v); tg('energy' + (s > (a + b) / 2 ? 1 : 0)).add(t); } }
    // the park's grounds: a gravel service track inside each tree line with spurs to the turbines' feet, and the lawn broken up into meadow patches
    // (longer grass, darker or straw-tinted, with soft edges) so the field reads as land and not as a painted floor
    { const grav = stdMat({map:getTex('dirt'), color:0xc8c0b0, roughness:0.95}), me = R.frames.length - 1; for (const sd of [-1, 1]) ribbon(Math.max(a - 20, eS + 2), b + 20, yields(() => sd > 0 ? [70, 73.5, 0.04] : [-73.5, -70, 0.04], me), grav, {tile:6, back:20});
      const spur = []; for (const [s, x] of TUR) spur.push([s, (x + Math.sign(x) * 71.75) / 2, 0.045, Math.abs(Math.sign(x) * 71.75 - x), 0.02, 3.2]); inst(CG.box, grav, spur);
      const mT = DX.meadow || (DX.meadow = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#000'; q.fillRect(0, 0, w, h); for (let i = 0; i < 9000; i++) { const an = Math.random() * 6.283, r = Math.sqrt(Math.random()) * w / 2, wob = 0.78 + 0.22 * Math.sin(an * 3 + 1) * Math.sin(an * 5 + 2), k = 1 - r / (w / 2 * wob); if (k <= 0 || Math.random() > k * 1.6) continue; q.fillStyle = `rgba(255,255,255,${(0.12 + 0.2 * k).toFixed(2)})`; q.fillRect(w / 2 + Math.cos(an) * r, h / 2 + Math.sin(an) * r, 3, 3); } }));   /* ragged, thinning edges: grass, not a painted disc */
      for (const [col, n] of [[0x7a9a44, 26], [0xb0a860, 14], [0x68883a, 18]]) { const L = []; for (let i = 0; i < n * 3 && L.length < n; i++) { const s = rand(Math.max(a - 10, eS + 12), b + 10), x = (Math.random() < 0.5 ? -1 : 1) * rand(16, 66), r = rand(7, 18); if (s > sA - 44 && s < sB + 44 && Math.abs(x) < 66) continue; if (!freeAt(s, x + Math.sign(x) * r, me)) continue; L.push([s, x, 0.034, r, 1, r * rand(0.6, 1), rand(0, 3)]); }
        inst(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({map:MAT.grassT, alphaMap:mT, color:col, transparent:true, depthWrite:false, roughness:0.95, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-4}), L); } }
    // high-voltage lines crossing the corridor on lattice pylons
    for (const s of [C.ps[24] - 10, C.ps[26] + 80]) { for (const sd of [-1, 1]) { const py = pylonLat(34); place(py, s, sd * 26, 0); } for (const yy of [30.5, 33]) { const pts = []; for (let i = 0; i <= 20; i++) { const x = -26 + i * 2.6; pts.push(P(s, x, yy - 3 * (1 - (x / 26) ** 2), V())); } scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.05, 4, false), toon(0x2a2a2a)));
        lineObs(s, -26, 26, x => yy - 3 * (1 - (x / 26) ** 2), {msg:TX('hitWire')}); } }
  }
  function pylonLat(h) { const g = new THREE.Group(), m = toon(0x8a9096, {metalness:0.5}); for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = mesh(CG.box, m, g, x * 1.2, h / 2, z * 1.2); l.scale.set(0.18, h, 0.18); l.rotation.set(-z * 0.04, 0, x * 0.04); } for (let i = 1; i < 8; i++) { const b = mesh(CG.box, m, g, 0, i * h / 8, 0); b.scale.set(2.6 - i * 0.15, 0.12, 0.12); } const arm = mesh(CG.box, m, g, 0, h - 1, 0); arm.scale.set(8, 0.3, 0.4); return g; }
  // ---------------- 6 · the high-speed line: a double-track box-girder viaduct that comes in from the west across the city on oval piers, crosses the corridor
  // and ends in Tangshan's elevated station (a glass concourse on the ground, a vaulted train hall above); one train arrives, another departs, and each
  // sweeps across the corridor; underneath is safe, if you mind the piers
  const RAIL = {x0:-1150, st0:100, st1:300, deck:12, trk:2.3, enc:180};   // ... and enc, the length of the noise enclosure at the west end   // along the line (local x, metres): west end, the station hall's two ends; deck height; track offset
  function railFrame() { const s = C.ps[29] + 25, o = P(s, 0, 0, V()); return {s, ox:o.x, oz:o.z, h:headAt(s)}; }   // its own vector: the shared scratch _v holds the caller's position
  function nearRail(x, z, m) { const F = railFrame(), dx = x - F.ox, dz = z - F.oz, lx = dx * Math.cos(F.h) - dz * Math.sin(F.h), lz = dx * Math.sin(F.h) + dz * Math.cos(F.h); return lx > RAIL.x0 - m && lx < RAIL.st1 + m && Math.abs(lz) < m + 14; }
  function viaduct() {
    const F = railFrame(), s = F.s, deck = RAIL.deck, g = new THREE.Group(); place(g, s, 0, 0, 0);
    const L0 = RAIL.x0, L1 = RAIL.st1, len = L1 - L0, mid = (L0 + L1) / 2, conT = getTex('concrete').clone(); conT.needsUpdate = true; conT.repeat.set(1 / 6, 1 / 6);
    const conG = stdMat({map:conT, color:0xd8d4cc, roughness:0.85}), con = stdMat({map:getTex('concrete'), color:0xd4d0c8, roughness:0.85}), dk2 = toon(0x4a4e52, {roughness:0.7}), steelR = toon(0x8a9096, {metalness:0.7, roughness:0.3}), mast = toon(0x9aa0a6, {metalness:0.5});
    // the girder: a trapezoid box with cantilevered wings wide enough for two tracks
    { const sh = new THREE.Shape(); sh.moveTo(-5.8, 0.8); sh.lineTo(5.8, 0.8); sh.lineTo(5.8, 0.42); sh.lineTo(3.6, 0.2); sh.lineTo(2.9, -0.95); sh.lineTo(-2.9, -0.95); sh.lineTo(-3.6, 0.2); sh.lineTo(-5.8, 0.42); sh.lineTo(-5.8, 0.8);
      const gg = new THREE.ExtrudeGeometry(sh, {depth:len, bevelEnabled:false}); gg.translate(0, 0, -len / 2); gg.rotateY(Math.PI / 2); const dk = new THREE.Mesh(gg, conG); dk.position.set(mid, deck, 0); dk.castShadow = dk.receiveShadow = true; g.add(dk); }
    for (const zz of [-5.65, 5.65]) { const pa = mesh(CG.box, con, g, mid, deck + 1.3, zz); pa.scale.set(len, 1.0, 0.24); }
    for (const tz of [-RAIL.trk, RAIL.trk]) { const sl = mesh(CG.box, dk2, g, mid, deck + 0.92, tz); sl.scale.set(len, 0.24, 2.9); for (const zz of [-0.72, 0.72]) { const rl = mesh(CG.box, steelR, g, mid, deck + 1.1, tz + zz); rl.scale.set(len, 0.16, 0.08); } }
    // piers every 32 m up to the station (an oval shaft, a hammerhead cap, a footing), catenary masts every 50 m with arms over both tracks
    const pierG = new THREE.CylinderGeometry(1.15, 1.3, deck - 2.4, 20), pierL = [], capL = [], ftL = [], mL = [], aL = [], M4 = new THREE.Matrix4(), Q0 = new THREE.Quaternion(), one = V(1, 1, 1);
    for (let x = -8; x > L0 + 10; x -= 32) pierL.push(x); for (let x = 24; x < RAIL.st0 - 6; x += 32) pierL.push(x);
    for (const x of pierL) { const cx = -x; if (Math.abs(cx) < 40) { boxObs(s - 1.7, s + 1.7, cx - 1.1, cx + 1.1, 0, deck, {msg:TX('hitPier')}); boxObs(s - 3.6, s + 3.6, cx - 1.3, cx + 1.3, deck - 2.4, deck - 0.8, {msg:TX('hitPier')}); } }
    const IM = (geo, mat, list, mk) => { const im = new THREE.InstancedMesh(geo, mat, list.length); list.forEach((v, i) => im.setMatrixAt(i, mk(v))); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); };
    IM(pierG, con, pierL, x => M4.compose(V(x, (deck - 2.4) / 2, 0), Q0, V(1, 1, 1.4))); IM(CG.box, con, pierL, x => M4.compose(V(x, deck - 1.65, 0), Q0, V(2.6, 1.5, 7.4))); IM(CG.box, con, pierL, x => M4.compose(V(x, 0.25, 0), Q0, V(3.8, 0.5, 5.2)));
    for (let x = L0 + 20; x < RAIL.st0 - 4; x += 50) for (const zz of [-5.3, 5.3]) { mL.push([x, zz]); aL.push([x, zz]); }
    IM(CG.box, mast, mL, ([x, zz]) => M4.compose(V(x, deck + 4.6, zz), Q0, V(0.24, 7.2, 0.24))); IM(CG.box, steelR, aL, ([x, zz]) => M4.compose(V(x, deck + 6.9, zz * 0.6), Q0, V(0.08, 0.08, 4.6)));
    for (const tz of [-RAIL.trk, RAIL.trk]) { const w = mesh(CG.box, toon(0x2a2a2a), g, (L0 + RAIL.st0) / 2, deck + 6.4, tz); w.scale.set(RAIL.st0 - L0, 0.04, 0.04); w.castShadow = false; }
    boxObs(s - 5.8, s + 5.8, -200, 200, deck - 0.95, deck + 0.8, {msg:TX('hitViaduct')}); for (const ds of [-5.65, 5.65]) boxObs(s + ds - 0.2, s + ds + 0.2, -200, 200, deck + 0.8, deck + 1.85, {msg:TX('hitViaduct')});
    for (const tz of [-RAIL.trk, RAIL.trk]) lineObs(s + tz, -40, 40, () => deck + 6.4, {msg:TX('hitWire')}); lineObs(s, -40, 40, () => deck + 6.9, {msg:TX('hitWire')});
    // at the far west end the line comes down to the ground on a grassed embankment between retaining walls
    { const sh = new THREE.Shape(); sh.moveTo(L0 + 1, 0); sh.lineTo(L0 + 1, deck + 0.8); sh.lineTo(L0 - 150, 0); sh.lineTo(L0 + 1, 0); const eg = new THREE.ExtrudeGeometry(sh, {depth:11.6, bevelEnabled:false}); eg.translate(0, 0, -5.8); const em = new THREE.Mesh(eg, [stdMat({map:getTex('concrete'), color:0xc8c4bc, roughness:0.9}), stdMat({map:MAT.grassT, roughness:0.95})]); em.castShadow = em.receiveShadow = true; g.add(em); }
    station(g, deck, con, steelR);
    // the west end: a fully enclosed noise barrier over both tracks (ribbed steel vault, a band of translucent panels, ribs), closed at its far end; the trains appear and vanish inside it
    { const E = RAIL.enc, xm = L0 + E / 2, vM = cladMat(0xcfd6dc, E / 2, 3), rib = toon(0x8a949c, {metalness:0.6, roughness:0.35});
      const v = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.4, E, 32, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), vM); v.material.side = THREE.DoubleSide; v.position.set(xm, deck + 0.8, 0); v.castShadow = true; g.add(v);
      for (const zz of [-1, 1]) { const band = mesh(CG.box, stdMat({color:0xa8c8d4, transparent:true, opacity:0.55, roughness:0.1, metalness:0.3}), g, xm, deck + 3.4, zz * 6.05); band.scale.set(E - 4, 1.2, 0.12); band.rotation.x = -zz * 0.42; band.castShadow = false; }
      for (let x = L0 + 2; x <= L0 + E; x += 10) { const r = mesh(new THREE.TorusGeometry(6.55, 0.16, 6, 24, Math.PI), rib, g, x, deck + 0.8, 0); r.rotation.y = Math.PI / 2; }
      const cap = new THREE.Mesh(new THREE.CircleGeometry(6.4, 32, 0, Math.PI), vM); cap.rotation.y = -Math.PI / 2; cap.position.set(L0 + 0.5, deck + 0.8, 0); g.add(cap);
      const inner = mesh(CG.box, new THREE.MeshBasicMaterial({color:0x0a0f14}), g, xm - 4, deck + 3.2, 0); inner.scale.set(E - 12, 4.6, 10.8); inner.castShadow = false;
      const lip = mesh(new THREE.TorusGeometry(6.5, 0.35, 8, 32, Math.PI), stdMat({color:0xeef0f2, metalness:0.5, roughness:0.3}), g, L0 + E, deck + 0.8, 0); lip.rotation.y = Math.PI / 2; }
    // the trains: js/trains.js, six cars of 26 m; the leading car's centre is the position, y = 0 on the rail
    const train = () => { const tr = TRAINS.bullet(6); tr.position.y = deck + 0.78; g.add(tr); return tr; };
    // eastbound: in from the far west, into the hall, where it stays until the next run; westbound: out of the hall, away to the west (one every 9 s at the corridor)
    const spd = 95, per = 16, LEN = 6 * 26, e0 = L0 + 155, eStop = RAIL.st1 - 35, trE = train(), trW = train(); trE.position.z = RAIL.trk; trW.position.z = -RAIL.trk; trW.rotation.y = Math.PI;
    const xE = t => e0 + Math.min(eStop - e0, (t % per) * spd), xW = t => RAIL.st0 + 30 - ((t + per / 2) % per) * spd;   // positions of the leading car (nose tip 19.5 m ahead, tail 149.5 m behind)
    const lamps = []; for (const sd of [-1, 1]) { const post = mesh(CG.box, toon(0x2a2e34), scene, 0, 0, 0); post.scale.set(0.25, deck - 0.4, 0.25); place(post, s - 7, sd * 14, (deck - 0.4) / 2); const hs = mesh(CG.box, toon(0x1a1a1a), scene, 0, 0, 0); hs.scale.set(1.2, 0.7, 0.5); place(hs, s - 7, sd * 14, deck - 0.4); const l = mesh(new THREE.CircleGeometry(0.22, 16), new THREE.MeshBasicMaterial({color:0x401010, toneMapped:false}), scene, 0, 0, 0); place(l, s - 7.3, sd * 14 + 0.3, deck - 0.4, Math.PI); const l2 = l.clone(); l2.material = l.material; place(l2, s - 7.3, sd * 14 - 0.3, deck - 0.4, Math.PI); lamps.push(l); }
    const near = t => { const e = xE(t), w = xW(t); return (e > -220 && e - LEN < 60) || (w < 220 && w + LEN > -60); };
    R.anim.push((dt, t) => { trE.position.x = xE(t); trW.position.x = xW(t); trW.visible = xW(t) + 149.5 > L0 + RAIL.enc - 2; const warn = near(t); lamps.forEach((l, i) => l.material.color.setHex(warn && Math.sin(t * 12 + i * 3) > 0 ? 0xff2020 : 0x401010));
      if (warn && R.hero && Math.abs(R.hero.s - s) < 160 && R.hero.s < s && !R.trainMsgT) { R.trainMsgT = 1; msg('🚄 ' + TX('trainWarn'), 1.6); } if (!warn) R.trainMsgT = 0; });
    obs({s0:s - 5, s1:s + 5, msg:TX('hitTrain'), test:(r, tt, p = 0) => { if (r.y < deck + 0.8 - p || r.y > deck + 5.0 + p) return false; const lx = -r.x;
      if (Math.abs(r.s - (s + RAIL.trk)) < 1.8 + pad0 + p) { const e = xE(tt); if (lx < e + 20 && lx > e - LEN - 8) return true; }
      if (Math.abs(r.s - (s - RAIL.trk)) < 1.8 + pad0 + p) { const w = xW(tt); if (lx > w - 20 && lx < w + LEN + 8) return true; } return false; }});
    ring(s, 0, 5.5, true);
  }
  // Tangshan station, at the end of the viaduct: a glass concourse from the ground to the tracks, a vaulted train hall clad in ribbed steel with a clerestory
  // of glass and a light line under its eaves, the name on its flank; the trains run into the dark of the hall
  function station(g, deck, con, steelR) {
    const x0 = RAIL.st0, x1 = RAIL.st1, L = x1 - x0, xm = (x0 + x1) / 2, W = 26;
    const base = mesh(CG.box, facadeMat('tech'), g, xm, (deck - 0.95) / 2, 0); base.scale.set(L, deck - 0.95, W); R._stB = {g, base, xm, L, W, deck, con, l2:[], signs:[]};
    const plat = mesh(CG.box, stdMat({color:0xe8ecee, metalness:0.3, roughness:0.4}), g, xm, deck - 0.4, 0); plat.scale.set(L + 1, 1.1, W + 1.2);
    for (const zz of [-8.2, 8.2]) { const pf = mesh(CG.box, stdMat({map:getTex('paving'), roughness:0.8}), g, xm, deck + 0.85, zz); pf.scale.set(L - 4, 0.5, 6.2); const edge = mesh(CG.box, toon(0xf2c400), g, xm, deck + 1.11, zz - Math.sign(zz) * 3.0); edge.scale.set(L - 4, 0.02, 0.25); }
    const wallM = cladMat(0xd8dde2, L / 2, 4), dark = new THREE.MeshBasicMaterial({color:0x0a0f14});
    for (const zz of [-W / 2, W / 2]) { const w = mesh(CG.box, wallM, g, xm, deck + 3.2, zz); w.scale.set(L, 5.6, 0.4); const gl = mesh(CG.box, stdMat({color:0xbfe2f2, emissive:0x6a8a9a, emissiveIntensity:0.35, roughness:0.08, metalness:0.5}), g, xm, deck + 6.8, zz); gl.scale.set(L, 1.6, 0.52); }
    const vault = new THREE.Mesh(new THREE.CylinderGeometry(W / 2 + 0.6, W / 2 + 0.6, L + 2, 40, 1, true, 0, Math.PI).rotateZ(Math.PI / 2), stdMat({color:0xe4e8ec, metalness:0.55, roughness:0.3, side:THREE.DoubleSide})); vault.scale.set(1, 0.42, 1); vault.position.set(xm, deck + 7.6, 0); vault.castShadow = true; g.add(vault);
    for (let x = x0 + 6; x < x1; x += 12) { const rb = mesh(new THREE.TorusGeometry(W / 2 + 0.7, 0.18, 6, 32, Math.PI), steelR, g, x, deck + 7.6, 0); rb.rotation.y = Math.PI / 2; rb.scale.set(1, 0.42, 1); }
    const inner = mesh(CG.box, dark, g, xm + 8, deck + 4.2, 0); inner.scale.set(L - 18, 6.2, W - 1.2); inner.castShadow = false;   // the hall's dark interior beyond the mouth
    const mouth = mesh(CG.box, wallM, g, x0, deck + 8.8, 0); mouth.scale.set(0.6, 2.6, W + 1.2);
    for (const [x, full] of [[x0 - 1.08, false], [x1 + 1.08, true]]) { const gb = new THREE.Mesh(new THREE.CircleGeometry(W / 2 + 0.6, 40, 0, Math.PI), wallM); gb.rotation.y = Math.PI / 2; gb.scale.set(1, 0.42, 1); gb.position.set(x, deck + 7.6, 0); g.add(gb);
      if (full) { const ew = mesh(CG.box, wallM, g, x, deck + 3.6, 0); ew.scale.set(0.6, 8.0, W + 1.2); const eg = mesh(CG.box, stdMat({color:0xbfe2f2, emissive:0x6a8a9a, emissiveIntensity:0.35, roughness:0.08, metalness:0.5}), g, x + 0.42, deck + 3.4, 0); eg.scale.set(0.05, 3.6, W - 6); } }
    const led = new THREE.MeshBasicMaterial({color:0x40d8ff, toneMapped:false}); for (const zz of [-W / 2 - 0.25, W / 2 + 0.25]) { const l = mesh(CG.box, led, g, xm, deck + 7.62, zz); l.scale.set(L, 0.14, 0.08); l.castShadow = false; const l2 = mesh(CG.box, led, g, xm, 4.5, zz * 1.0 + Math.sign(zz) * 0.05); l2.scale.set(L, 0.1, 0.08); l2.castShadow = false; R._stB.l2.push(l2); }
    const sgT = canvasTex(1024, 160, (q, w, h) => { q.fillStyle = '#0a1420'; q.fillRect(0, 0, w, h); q.fillStyle = '#ffffff'; q.font = 'bold 92px "Noto Sans SC", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('唐山站', w * 0.32, h / 2 + 4); q.fillStyle = '#7fe8ff'; q.font = 'bold 80px Oswald, sans-serif'; q.fillText('TANGSHAN', w * 0.72, h / 2 + 4); });
    for (const sd of [-1, 1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(36, 5.6), new THREE.MeshBasicMaterial({map:sgT, toneMapped:false})); sg.position.set(xm, deck - 2.6, sd * (W / 2 + 0.16)); sg.rotation.y = sd > 0 ? 0 : Math.PI; g.add(sg); R._stB.signs.push(sg); }
    const cn = mesh(CG.box, stdMat({color:0xeef0f2, metalness:0.5, roughness:0.3}), g, xm, 5.0, W / 2 + 3); cn.scale.set(40, 0.4, 6); R._stB.cn = cn;   // the entrance canopy over the forecourt
  }
  // the boulevard district's two cross avenues no longer stop in the grass on the station's side: a link road curves out from the end of one, under the
  // station (whose ground floor opens for it) and back into the end of the other, with pavements, street trees and lamps
  function linkRoad() { const S = R._stB, av = R.avenueS; if (!S || !av || av.length < 2 || !DX.stT) return; S.g.updateMatrixWorld(true); const sc = V(S.xm, 0, 0).applyMatrix4(S.g.matrixWorld), inv = S.g.matrixWorld.clone().invert(), XE = 112;
    const d = sd => P(av[0], sd * XE, 0, V()).distanceTo(sc) + P(av[1], sd * XE, 0, V()).distanceTo(sc), sd = d(-1) < d(1) ? -1 : 1;
    const p0 = P(av[0], sd * (XE - 6), 0, V()), p1 = P(av[0], sd * (XE + 46), 0, V()), p2 = P(av[1], sd * (XE + 46), 0, V()), p3 = P(av[1], sd * (XE - 6), 0, V());
    const bz = t => { const u = 1 - t; return V(u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, 0, u * u * u * p0.z + 3 * u * u * t * p1.z + 3 * u * t * t * p2.z + t * t * t * p3.z); };
    const pts = []; for (let i = 0; i <= 400; i++) pts.push(bz(i / 400)); const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const Lt = cum[cum.length - 1], n = Math.ceil(Lt / 2.5), at = l => { let i = 1; while (i < cum.length - 1 && cum[i] < l) i++; const f = (l - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]); return pts[i - 1].clone().lerp(pts[i], f); };
    const S2 = []; for (let i = 0; i <= n; i++) { const l = Lt * i / n, a = at(Math.max(0, l - 1)), b = at(Math.min(Lt, l + 1)), tx = b.x - a.x, tz = b.z - a.z, tl = Math.hypot(tx, tz) || 1; S2.push({l, p:at(l), nx:tz / tl, nz:-tx / tl}); }
    const strip = (mat, w0, w1, y, ut) => { const pos = [], uv = [], idx = []; S2.forEach((q, i) => { for (const [w, v] of [[w0, 0], [w1, 1]]) { pos.push(q.p.x + q.nx * w, y, q.p.z + q.nz * w); uv.push(q.l / ut, v); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m; };
    const off = u => ({polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:u, side:THREE.DoubleSide});
    const road = strip(stdMat(Object.assign({map:DX.stT, roughness:0.9}, off(24))), -6, 6, 0.02, 16), walkM = stdMat(Object.assign({map:MAT.paveT, color:0xdedad0, roughness:0.9}, off(26)));
    strip(walkM, -9.5, -6, 0.016, 4); strip(walkM, 6, 9.5, 0.016, 4); (R._roadM = R._roadM || []).push(road);
    // trees and lamps along it, none under the station
    const under = (x, z) => { const l = V(x, 0, z).applyMatrix4(inv); return l.x > S.xm - S.L / 2 - 4 && l.x < S.xm + S.L / 2 + 4 && Math.abs(l.z) < S.W / 2 + 4; }, trees = [], lp = [];
    for (let l = 14; l < Lt - 14; l += 13) { const q = at(l), a = at(l - 1), b = at(l + 1), tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / tl, nz = -(b.x - a.x) / tl; for (const w of [-11.2, 11.2]) { const x = q.x + nx * w, z = q.z + nz * w; if (!under(x, z)) trees.push([x, 0, z, rand(7, 9), rand(2, 2.6)]); } }
    for (let l = 20; l < Lt - 10; l += 34) { const q = at(l), a = at(l - 1), b = at(l + 1), tl = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / tl, nz = -(b.x - a.x) / tl, x = q.x + nx * 7, z = q.z + nz * 7; if (!under(x, z)) lp.push([x, 3.6, z, 0.12, 7.2, 0.12, 0]); }
    treesW(trees); if (lp.length) instW(CG.box, toon(0x3a3e44, {metalness:0.55, roughness:0.4}), lp, true);
    R.link = {pts:S2.map(q => [q.p.x, q.p.z, q.nx, q.nz]), L:Lt, sd};
  }
  // where the city's streets run under the station, its ground floor opens: the hall stands on a deep girder over the street (a lit soffit, the walls of the
  // concourse closing either side), the concourse kept wherever the ground is free
  function stationOpen() { const S = R._stB, RM = R._roadM; if (!S || !RM || !RM.length) return; const {g, base, xm, L, W, deck, con} = S; g.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(), dn = V(0, -1, 0), w = V(), n = Math.ceil(L / 2), x0 = xm - L / 2, ZS = []; for (let z = -W / 2 - 1; z <= W / 2 + 1; z += 2.5) ZS.push(z);
    // only the road triangles near the station, gathered into one small mesh, so the probing is quick
    const c0 = V(xm, 0, 0).applyMatrix4(g.matrixWorld), r2 = (L / 2 + 30) ** 2, tp = []; for (const m of RM) { const pa = m.geometry.attributes.position.array, ix = m.geometry.index.array;
      for (let t = 0; t < ix.length; t += 3) { let near = false; for (let k = 0; k < 3 && !near; k++) { const o = ix[t + k] * 3; near = (pa[o] - c0.x) ** 2 + (pa[o + 2] - c0.z) ** 2 < r2; } if (near) for (let k = 0; k < 3; k++) { const o = ix[t + k] * 3; tp.push(pa[o], pa[o + 1], pa[o + 2]); } } }
    if (!tp.length) return; const tg2 = new THREE.BufferGeometry(); tg2.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); const probe = [new THREE.Mesh(tg2, new THREE.MeshBasicMaterial({side:THREE.DoubleSide}))];
    const hit = ZS.map(() => new Uint8Array(n + 1)); let any = false;
    for (let i = 0; i <= n; i++) ZS.forEach((z, zi) => { w.set(x0 + i * 2, 0, z).applyMatrix4(g.matrixWorld); rc.set(V(w.x, 40, w.z), dn); if (rc.intersectObjects(probe, false).length) { hit[zi][i] = 1; any = true; } }); tg2.dispose();
    if (!any) return;
    const road = new Uint8Array(n + 1); for (let i = 0; i <= n; i++) for (let d = -2; d <= 2; d++) if (hit.some(h => h[i + d])) road[i] = 1;   /* 4 m clear of the kerb */
    const runs = []; let a = null; for (let i = 0; i <= n + 1; i++) { const free = i <= n && !road[i]; if (free && a === null) a = i; if (!free && a !== null) { if ((i - a) * 2 >= 10) runs.push([x0 + a * 2, x0 + (i - 1) * 2]); a = null; } }
    g.remove(base); const fm = base.material, led = S.l2.length ? S.l2[0].material : null, hb = deck - 0.95;
    for (const [r0, r1] of runs) { const b = mesh(CG.box, fm, g, (r0 + r1) / 2, hb / 2, 0); b.scale.set(r1 - r0, hb, W); if (led) for (const zz of [-W / 2 - 0.3, W / 2 + 0.3]) { const l = mesh(CG.box, led, g, (r0 + r1) / 2, 4.5, zz); l.scale.set(r1 - r0, 0.1, 0.08); l.castShadow = false; } }
    S.l2.forEach(l => g.remove(l));
    // the girder over the openings: a soffit 6.4 m clear, light strips under it, its fascia carrying the name
    const lit = new THREE.MeshBasicMaterial({color:0xfff2d6}), gaps = []; { let p0 = x0; for (const [r0, r1] of runs.concat([[x0 + L, x0 + L]])) { if (r0 - p0 > 0.5) gaps.push([p0, r0]); p0 = r1; } }
    for (const [p0, p1] of gaps) { const sl = mesh(CG.box, con, g, (p0 + p1) / 2, hb - 2.3, 0); sl.scale.set(p1 - p0, 4.6, W); for (let z = -W / 2 + 3; z < W / 2 - 2; z += 5) { const l = mesh(CG.box, lit, g, (p0 + p1) / 2, hb - 4.62, z); l.scale.set(p1 - p0 - 2, 0.05, 0.5); l.castShadow = false; } }
    // the name and the canopy stay on the concourse: the longest stretch of it
    const best = runs.slice().sort((p, q) => (q[1] - q[0]) - (p[1] - p[0]))[0]; if (best) { const cx = (best[0] + best[1]) / 2; S.signs.forEach(sg => sg.position.x = cx); if (S.cn) { if (best[1] - best[0] > 44) S.cn.position.x = cx; else g.remove(S.cn); } } else if (S.cn) g.remove(S.cn);
  }
  // ---------------- 6 · the new town under the high-speed line: a boulevard (planted median, two lanes each way, green cycle lanes) with cross streets,
  // kerbs and pavements, street trees, lamps and signals, perimeter blocks with shops on the ground floor and towers behind, cars and buses driving
  const SHOPS = ['超市', '面馆', '药店', '茶馆', '书店', '咖啡', '便利店', '银行', '花店', '水果', '饺子', '电器'];
  function shopT(k) { const key = 'shop' + k; if (DX[key]) return DX[key]; const name = SHOPS[k % SHOPS.length], col = ['#b8221c', '#1d5fa8', '#2a7a4a', '#d89a10', '#6a2a8a', '#1a1a1a'][k % 6];
    return (DX[key] = canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#d8d2c6'; g.fillRect(0, 0, w, h); const sb = 58; g.save(); g.translate(14, 8); BRAND.draw(g, name, {city:'drone', seed:k}, w - 28, sb); g.restore();
      const gy = sb + 20, gh = h - gy - 6, gr = g.createLinearGradient(0, gy, 0, gy + gh); gr.addColorStop(0, '#5a6a74'); gr.addColorStop(1, '#1e2830'); g.fillStyle = gr; g.fillRect(14, gy, w - 28, gh);
      for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(${pick(['255,220,160', '220,240,255', '255,200,200', '200,255,210'])},${rand(0.12, 0.3).toFixed(2)})`; g.fillRect(rand(20, w - 80), gy + rand(10, gh - 40), rand(20, 60), rand(10, 30)); }   // shelves and lit displays
      g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(60, gy + gh); g.lineTo(120, gy); g.lineTo(150, gy); g.lineTo(90, gy + gh); g.fill();
      g.fillStyle = '#c8c2b6'; for (const x of [10, w / 2 - 4, w - 18]) g.fillRect(x, gy, 8, gh); g.fillStyle = '#2a2e34'; g.fillRect(w / 2 + 30, gy + 10, 70, gh - 10); g.fillStyle = 'rgba(255,240,200,.25)'; g.fillRect(w / 2 + 34, gy + 14, 62, gh - 18);
      g.fillStyle = '#bdb6aa'; g.fillRect(0, h - 6, w, 6); noiseOverlay(g, w, h, 0.05, 1); })); }
  // the boulevard's asphalt with its markings, laid in metres: across = 20 m (x from -10 to 10), along = 20 m per tile
  function boulevardT() { if (DX.blvd) return DX.blvd; DX.blvd = canvasTex(256, 512, (g, w, h) => { const Y = x => (1 - (x / 20 + 0.5)) * h, pm = h / 20;
      g.fillStyle = '#3c3e42'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); noiseOverlay(g, w, h, 0.06, 3);
      for (const x of [-5.2, -2.5, 2.5, 5.2]) for (const d of [-0.75, 0.75]) { g.fillStyle = 'rgba(20,20,22,.18)'; g.fillRect(0, Y(x + d) - 5, w, 10); }   // tyre tracks
      for (const sd of [-1, 1]) { g.fillStyle = '#466e5a'; g.fillRect(0, Math.min(Y(sd * 7.05), Y(sd * 9.7)), w, 2.65 * pm); g.fillStyle = '#e8e8e0'; g.fillRect(0, Y(sd * 1.3) - 2, w, 4); g.fillRect(0, Y(sd * 6.95) - 3, w, 6);
        for (let u = 0; u < w; u += w * 0.5) g.fillRect(u, Y(sd * 3.85) - 2, w * 0.3, 4); g.fillStyle = '#9a9890'; g.fillRect(0, Math.min(Y(sd * 9.7), Y(sd * 10)), w, 0.3 * pm); }
      for (const sd of [-1, 1]) { g.fillStyle = 'rgba(240,240,230,.75)'; const y = Y(sd * 8.4); g.beginPath(); g.arc(w * 0.25 - 10, y, 7, 0, 7); g.arc(w * 0.25 + 10, y, 7, 0, 7); g.fill(); }   // cycle-lane symbol
      noiseOverlay(g, w, h, 0.05, 2); }); DX.blvd.offset.set(0, 0.5); return DX.blvd; }
  function streets() {
    const d0 = C.zr[6][0] + 31, sv = C.ps[29] + 25, d1 = C.zr[7][0] - 24 - 16, crosses = [sv - 78, sv], CW = 7;
    const blocks = []; let s = d0; for (const c of crosses) { blocks.push([s, c - CW]); s = c + CW; } blocks.push([s, d1]);
    const curb = stdMat({map:getTex('concrete'), color:0xd8d6d0, roughness:0.8}), pave = stdMat({map:getTex('paving'), roughness:0.88}), asph = stdMat({map:getTex('asphalt'), roughness:0.9});
    // a cross avenue at each end of the district, running left and right to the streets round it (T-junctions with the boulevard): carriageway with its markings,
    // pavements, a zebra and signals at the junction, trees, traffic both ways; on the energy park's side a low stone wall with pillars and a clipped hedge,
    // on the lake's side a railing along the quay
    const crossAvenue = (e0, bSide) => { const XW = 112, t = roadBandT(true).clone(); cityFrame(e0, e0 + 16, XW, XW, {noRoads:true}); t.needsUpdate = true; t.offset.set(-e0 / 16, 0); const jn = bSide > 0 ? e0 + 16 : e0, Wc = wAt(jn);
      ribbon(e0, e0 + 16, () => [-XW, XW, 0.05], stdMat({map:t, roughness:0.9}), {tile:16, back:10, step:2});
      const zeb = [], wall = [], pil = [], cap = [], hedge = [], rail = [];
      for (let x = -9.2; x <= 9.3; x += 1.15) zeb.push([jn + bSide * 2.4, x, 0.045, 0.5, 0.02, 3.2]); inst(CG.box, new THREE.MeshBasicMaterial({color:0xe8e8e0}), zeb);
      const fs = bSide > 0 ? e0 - 0.6 : e0 + 16.6;   // the far side of the avenue, away from the boulevard
      if (bSide > 0) { const wM = stoneMat(0.5, 0xd8d2c6); for (let x = -116; x < 116; x += 8) { wall.push([fs, x + 4, 0.45, 8, 0.9, 0.45]); cap.push([fs, x + 4, 0.95, 8, 0.1, 0.62]); pil.push([fs, x, 0.6, 0.62, 1.2, 0.62]); if (Math.abs(x + 4) > Wc + 3) hedge.push([fs - 1.3, x + 4, 0.55, 7.6, 1.1, 1.4]); } pil.push([fs, 116, 0.6, 0.62, 1.2, 0.62]);
        inst(CG.box, wM, wall, true); inst(CG.box, wM, pil, true); inst(CG.box, stdMat({color:0xe4e0d6, roughness:0.8}), cap, true); inst(CG.box, VEG.leaf(0x4a7a34), hedge, true); }
      else { for (let x = -46; x <= 46; x += 2.4) rail.push([fs + 1.6, x, 0.55, 0.08, 1.1, 0.08]); for (const y of [1.08, 0.6]) rail.push([fs + 1.6, 0, y, 0.06, 0.06, 92]);   /* the quay rail runs along the lake only */ inst(CG.box, toon(0x3a3e44, {metalness:0.5}), rail.filter(r => r[4] > 1), true); inst(CG.box, toon(0x3a3e44, {metalness:0.5}), rail.filter(r => r[4] <= 1).map(r => [r[0], r[1], r[2], r[5], r[4], r[3]])   /* the top and mid rails run along the quay, across the course */); }
      for (let x = -XW + 6; x < XW - 4; x += 12) if (Math.abs(x) > Wc + 5) { P(fs + bSide * 2.0, x, 0.05, _v); const tt = VEG.tree({h:rand(7, 8.5), r:rand(2, 2.4), color:0x6a9a44, sprigs:10}); tt.position.copy(_v); tg('avenue').add(tt); }
      { const pp = [], hh = [], LL = [[], [], []]; for (const sd of [-1, 1]) { const q = jn + bSide * 1.2; pp.push([q, sd * 11.4, 2.6, 0.14, 5.2, 0.14], [q, sd * 8.2, 5.1, 6.4, 0.12, 0.12]); hh.push([q, sd * 5.4, 4.5, 0.36, 1.05, 0.34]); [0, 1, 2].forEach(i => LL[i].push([q - bSide * 0.19, sd * 5.4, 4.84 - i * 0.33, 0.06, 0.22, 0.22])); }
        inst(CG.box, toon(0x3a3e44, {metalness:0.5}), pp, true); inst(CG.box, toon(0x1c1e20), hh); [0xff3020, 0xffb020, 0x30e070].forEach((c, i) => { const m = new THREE.MeshBasicMaterial({color:c, toneMapped:false}); inst(CG.box, m, LL[i]); R.anim.push((dt, tt) => { const ph = (tt % 20) / 20; m.color.setHex(i === 0 ? (ph < 0.5 ? c : 0x401010) : i === 1 ? ((ph > 0.45 && ph < 0.5) || ph > 0.95 ? c : 0x403010) : (ph >= 0.5 && ph < 0.95 ? c : 0x104020)); }); }); }
      const RR2 = R, cars2 = [], fill2 = () => { if (R !== RR2) return; for (const [ds, dir] of [[5.4, 1], [10.6, -1]]) for (let i = 0; i < 0; i++) {   /* the avenue's own through traffic now comes from the street network */ const veh = makeVehicle(pick(['sedan', 'suv', 'sedan', 'pickup']), pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020]), {lod:1}); scene.add(veh.g); cars2.push({veh, s:e0 + ds, dir, v:rand(10, 13), o:i * 75 + rand(0, 20)}); } };
      if (typeof VXG !== 'undefined' && !VXG.ready) VXG.load(fill2); else fill2();
      R.anim.push((dt, tt) => { for (const c of cars2) { const L = 2 * XW - 8, u = ((c.o + tt * c.v) % L + L) % L, x = c.dir > 0 ? -XW + 4 + u : XW - 4 - u, k = Math.min(1, u / 5, (L - u) / 5); P(c.s, x, 0.05, c.veh.g.position); const h = headAt(c.s); c.veh.g.rotation.y = Math.atan2(-Math.cos(h) * c.dir, Math.sin(h) * c.dir); c.veh.g.scale.setScalar(Math.max(0.001, k)); } }); };
    R.avenueS = [d0 - 8, d1 + 8]; crossAvenue(d0 - 16, 1); crossAvenue(d1, -1);
    // the boulevard, its planted median, the cross streets
    ribbon(d0, d1, () => [-10, 10, 0.03], stdMat({map:boulevardT(), roughness:0.85}), {tile:20, step:3}); cityFrame(d0, d1, 96);
    ribbon(d0, d1, () => [-1.0, 1.0, 0.2], stdMat({map:MAT.grassT, roughness:0.95}), {tile:3, step:3}); for (const sd of [-1, 1]) vwall(d0, d1, sd * 1.0, 0.03, 0.2, curb, {tile:2, step:3});
    const marks = [], zebra = [], shrubs = [];
    for (const c of crosses) { for (const sd of [-1, 1]) { ribbon(c - CW, c + CW, () => sd > 0 ? [10, 96, 0.03] : [-96, -10, 0.03], asph, {tile:6, step:2}); for (let x = 14; x < 94; x += 6) marks.push([c, sd * x, 0.045, 3, 0.02, 0.15]); }
      for (const ds of [-CW - 2.2, CW + 2.2]) for (let x = -9.2; x <= 9.3; x += 1.15) zebra.push([c + ds, x, 0.045, 0.5, 0.02, 3.2]); }
    for (let q = d0 + 4; q < d1 - 4; q += 2.6) if (!crosses.some(c => Math.abs(q - c) < CW + 4)) shrubs.push([q, rand(-0.4, 0.4), 0.55, rand(0.5, 0.7), rand(0.4, 0.55), rand(0.6, 0.9), rand(0, 6)]);
    inst(CG.box, new THREE.MeshBasicMaterial({color:0xe8e8e0}), marks.concat(zebra)); inst(CG.blob, VEG.leaf(0x5a8a3a), shrubs, true);
    // the blocks: kerbs, pavements, street trees, lamps and signals; buildings along the street with shopfronts and awnings, towers behind
    const lampP = [], lampH = [], sig = [], sigL = [], bands = {}, awn = [], caps = [];
    blocks.forEach(([b0, b1], bi) => { for (const sd of [-1, 1]) {
      ribbon(b0, b1, () => sd > 0 ? [10, 96, 0.18] : [-96, -10, 0.18], pave, {tile:4, step:3}); vwall(b0, b1, sd * 10, 0.03, 0.18, curb, {tile:2, step:3}); for (const e of [b0, b1]) endWall(e, sd > 0 ? 10 : -96, sd > 0 ? 96 : -10, 0.03, 0.18, curb);
      roof(b0, b1, sd > 0 ? 10 : -96, sd > 0 ? 96 : -10, 0.18);
      for (let q = b0 + 5; q < b1 - 3; q += 10) { P(q, sd * 13, 0.18, _v); const t = VEG.tree({h:rand(7.5, 9), r:rand(2.0, 2.4), color:0x6a9a44}); t.position.copy(_v); tg('street' + bi).add(t); colObs(q, sd * 13, 2.2, 3.4, 10, {soft:true, msg:'🌳 ' + TX('soft')}); }
      for (let q = b0 + 10; q < b1 - 3; q += 20) { lampP.push([q, sd * 11.2, 3.68, 0.14, 7, 0.14], [q, sd * 10.7, 7.1, 1.1, 0.1, 0.1]); lampH.push([q, sd * 10.2, 7.0, 0.6, 0.14, 0.34]); colObs(q, sd * 11.2, 0.35, 0, 7.2, {msg:TX('crash')}); }
      for (const e of [b0, b1]) { if (e === d0 || e === d1) continue; const q = e + (e === b0 ? 1.2 : -1.2); sig.push([q, sd * 10.6, 1.65, 0.12, 3.3, 0.12], [q, sd * 10.6, 3.05, 0.34, 0.95, 0.3]); [0xff2a20, 0xffc020, 0x30e070].forEach((c, i) => sigL.push([q + (e === b0 ? -0.16 : 0.16), sd * 10.6, 3.35 - i * 0.29, 0.2, 0.2, 0.06, c])); }
      // frontage: one to three buildings, each with a row of shopfronts 8 m wide and awnings, and a plant room on the roof
      let q = b0 + 3; while (q < b1 - 10) { const L = Math.min(b1 - 3 - q, rand(18, 34)); if (L < 10) break; const k = pick(['res', 'office', 'brick', 'res']), h = k === 'brick' ? rand(14, 22) : rand(20, 44), dp = rand(14, 18), x = sd * (19.4 + dp / 2), sm0 = q + L / 2;
        P(sm0, x, 0, _v); building('near', _v.x, _v.z, headAt(sm0), k, dp, L, h);
        const n = Math.max(1, Math.floor(L / 8)), seg = L / n; for (let i = 0; i < n; i++) { const qq = q + seg * (i + 0.5), kk = Math.floor(Math.random() * SHOPS.length); (bands[kk] || (bands[kk] = [])).push([qq, sd * 19.0, 2.4, 0.9, 4.4, seg - 0.1, sd > 0 ? Math.PI : 0]); awn.push([qq, sd * 18.1, 3.12, 1.4, 0.06, seg * 0.8, 0, 0, sd * 0.32, pick([0xb8221c, 0x1d5fa8, 0x2a7a4a, 0xd8a020, 0xe8e4da])]); }
        q += L + rand(2.5, 5); }
      // a tower behind the frontage, a low pavilion in the courtyard
      { const k = pick(['glass', 'res', 'office', 'tech', 'round']), h = k === 'glass' || k === 'round' ? rand(55, 95) : rand(40, 75), w = Math.min(b1 - b0 - 14, rand(18, 26)), dd = rand(16, 22), sm0 = mix(b0, b1, rand(0.35, 0.65)), x = sd * rand(52, 68);
        if (w > 10) { P(sm0, x, 0, _v); building('near', _v.x, _v.z, headAt(sm0), k, dd, w, h); } }
    } });
    inst(CG.box, toon(0x3a3e44, {metalness:0.6, roughness:0.4}), lampP.concat(sig), true); inst(CG.box, new THREE.MeshBasicMaterial({color:0xfff4d8}), lampH); inst(CG.box, toon(0x6c7074, {roughness:0.8}), caps, true);
    for (const k of Object.keys(bands)) inst(CG.box, stdMat({map:shopT(+k), roughness:0.5}), bands[k], true);
    { const im = inst(CG.box, stdMat({roughness:0.7}), awn.map(a => a.slice(0, 9)), true); awn.forEach((a, i) => im.setColorAt(i, new THREE.Color(a[9]))); im.instanceColor.needsUpdate = true; }
    { const lm = new THREE.MeshBasicMaterial({toneMapped:false}), im = inst(CG.box, lm, sigL.map(a => a.slice(0, 6))); const phase = sigL.map((a, i) => Math.floor(i / 3)), col = new THREE.Color();
      R.anim.push((dt, t) => { sigL.forEach((a, i) => { const cyc = (t / 7 + phase[i] * 0.5) % 1, on = i % 3 === 0 ? cyc < 0.45 : i % 3 === 1 ? cyc >= 0.45 && cyc < 0.55 : cyc >= 0.55; im.setColorAt(i, col.setHex(on ? a[6] : 0x1a1a1a)); }); im.instanceColor.needsUpdate = true; }); }
    // the traffic: the game's own cars, SUVs, pickups and blue city buses (as on the Tangshan streets), each lane at its own pace, looping along the boulevard;
    // the models load first if the race was opened straight from the menu
    const COLS = [0xf2f2f2, 0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020, 0x2a6a4a], len = d1 - d0, cars = [], RR = R;
    const fill = () => { if (R !== RR) return; for (const [x, dir, sp] of [[2.5, 1, rand(12, 13.5)], [5.2, 1, 9.5], [-2.5, -1, rand(12, 13.5)], [-5.2, -1, 9.5]]) for (let i = 0; i < 7; i++) { const bus = Math.abs(x) > 4 && i === 3, veh = makeVehicle(bus ? 'bus' : pick(['sedan', 'suv', 'sedan', 'suv', 'pickup']), bus ? 0x2a7ad0 : pick(COLS), bus ? {lod:1, sign:'NANHU PARK'} : {lod:1}); scene.add(veh.g); cars.push({veh, x, dir, v:sp, o:(i / 7) * len + rand(0, 6)}); } };
    if (typeof VXG !== 'undefined' && !VXG.ready) VXG.load(fill); else fill();
    // each lane's cars come off one avenue, turn right into the boulevard, run its length and turn right onto the other avenue, out of sight far along it
    const AXW = 260, AX = (e, si) => (R.axe && R.axe[e][si]) || 106, sA = d0 - 5.4, sB = d1 + 5.4, legs = x => x > 0 ? [[sA, AX(0, 1), sA, x], [sA, x, sB, x], [sB, x, sB, AX(1, 1)]] : [[sB, -AX(1, 0), sB, x], [sB, x, sA, x], [sA, x, sA, -AX(0, 0)]];   /* each avenue end: as far as that side's streets reach */
    // each lane's route as a polyline in the world, built on the first frame (the street network and the link road come later in the build); where the
    // link road joins the two avenues on one side, that side's lanes run a closed loop: in along one avenue, the boulevard, out along the other, back on the link
    const routes = new Map(), route = x => { if (routes.has(x)) return routes.get(x); const lk = R.link && Math.sign(x) === R.link.sd ? R.link : null, L = legs(x), pts = [];
        if (lk) { L[0][1] = Math.sign(x) * 106; L[2][3] = Math.sign(x) * 106; }
        for (const [s0, x0, s1, x1] of L) { const n = Math.max(2, Math.ceil((Math.abs(s1 - s0) + Math.abs(x1 - x0)) / 2)); for (let i = pts.length ? 1 : 0; i <= n; i++) { const f = i / n; P(s0 + (s1 - s0) * f, x0 + (x1 - x0) * f, 0.05, _v); pts.push([_v.x, _v.z]); } }
        if (lk) { const toA = L[2][0] === sB, lp = toA ? lk.pts.slice().reverse() : lk.pts, o = toA ? 3 : -3; for (const [x, z, nx, nz] of lp) pts.push([x + nx * o, z + nz * o]); pts.push(pts[0]); }
        const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const r = {pts, cum, tot:cum[cum.length - 1], loop:!!lk}; routes.set(x, r); return r; };
    R.anim.push((dt, t) => { for (const c of cars) { const r = route(c.x); let u = ((c.o * r.tot / len + t * c.v) % r.tot + r.tot) % r.tot; let lo = 0, hi = r.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= u) lo = m; else hi = m; }
        const a = r.pts[lo], b = r.pts[hi], f = (u - r.cum[lo]) / Math.max(1e-6, r.cum[hi] - r.cum[lo]); c.veh.g.position.set(a[0] + (b[0] - a[0]) * f, 0.05, a[1] + (b[1] - a[1]) * f);
        const want = Math.atan2(b[0] - a[0], b[1] - a[1]); if (c.yaw === undefined) c.yaw = want; let dd = want - c.yaw; dd = Math.atan2(Math.sin(dd), Math.cos(dd)); c.yaw += dd * Math.min(1, dt * 6); c.veh.g.rotation.y = c.yaw;
        c.veh.g.visible = r.loop || (u > 3 && u < r.tot - 3);
        try { vxRoll(c.veh, c.v * dt, dt, 0); } catch (e) {} } });
  }
  // ---------------- 7 · Nanhu Park: a lake on old mining land with granite edges, a lakeside path, willows, lotus beds, island pavilions, boats, a lit finish gate over the water
  const PWL = -0.6;
  function park() {
    const [a, b] = C.zr[7], p0 = a - 20, p1 = C.FIN + 30, wM = waterMat(0x356a72), stone = stoneMat(1, 0xe4e0d8);
    R.lows.push([p0, p1, 40, PWL]); cityFrame(p0, p1, 85, 120); cityFrame(p1, C.L - 6, 62, 100);   /* the lake, then the narrower promenade; stops short of the course's end: the factory's grounds (where the loop closes) are the factory's */ const me = [R.frames.length - 2, R.frames.length - 1];
    ribbon(p0, p1, () => [-40.2, 40.2, PWL], wM, {tile:8});
    ribbon(p1, C.L + 30, yields(() => [-28, 28, 0.04], me), stdMat({map:getTex('paving'), color:0xc8c2b4, roughness:0.9}), {tile:4, back:12}); for (const sd of [-1, 1]) ribbon(p1, C.L + 30, yields(() => sd > 0 ? [28, 100, 0.04] : [-62, -28, 0.04], me), stdMat({map:MAT.grassT, roughness:0.95}), {tile:10, back:12});
    // the promenade from the finish back to the factory: a double row of trees along its lawns, lamps, low granite planters with clipped shrubs
    { const lp = [], lh = [], pl = [], sh = []; for (let q = p1 + 6; q < C.L - 4; q += 12) for (const sd of [-1, 1]) { if (!freeAt(q, sd * 34, me)) continue; for (const x of [31.5, 36.5]) { if (!freeAt(q + (x > 32 ? 6 : 0), sd * x, me)) continue; P(q + (x > 32 ? 6 : 0), sd * x, 0.04, _v); const t = VEG.tree({h:rand(7, 9), r:rand(2.2, 2.8), color:0x6a9a44}); t.position.copy(_v); tg('prom').add(t); }
        if (Math.round(q / 12) % 2 === 0) { lp.push([q, sd * 25.5, 2.4, 0.12, 4.8, 0.12]); lh.push([q, sd * 25.5, 4.9, 0.42, 0.24, 0.42]); pl.push([q + 6, sd * 22, sd]); } }
      inst(CG.box, toon(0x2a2e34, {metalness:0.5}), lp, true); inst(CG.box, new THREE.MeshBasicMaterial({color:0xfff2d0}), lh); planterRow(pl); } R.anim.push((dt, t) => { wM.normalMap.offset.set(t * 0.022, -t * 0.014); });
    const grass = stdMat({map:MAT.grassT, roughness:0.95}), path = stdMat({map:MAT.paveT, color:0xd8d0c0, roughness:0.9}), cope = stdMat({color:0xd8d4ca, roughness:0.8});
    for (const sd of [-1, 1]) { vwall(p0, p1, sd * 40, PWL - 0.3, 0.32, stone, {tile:4}); ribbon(p0, p1, () => sd > 0 ? [39.8, 40.9, 0.34] : [-40.9, -39.8, 0.34], cope, {tile:3}); ribbon(p0, p1, yields(() => sd > 0 ? [40.9, 120, 0.3] : [-85, -40.9, 0.3], me), grass, {tile:10}); }
    for (const sd of [-1, 1]) { ribbon(p0, p1, () => sd > 0 ? [41.6, 44.4, 0.335] : [-44.4, -41.6, 0.335], path, {tile:4}); }
    for (const s of [p0, p1]) endWall(s, -40, 40, PWL - 0.3, 0.32, stone);
    // willows along the path, trees beyond, lamps
    for (const sd of [-1, 1]) for (let s = a; s < p1 - 8; s += rand(14, 20)) { P(s, sd * rand(45.5, 47), 0.3, _v); const t = VEG.tree({h:rand(7, 9), r:rand(2.6, 3.2), color:0x8ab050, weep:true}); t.position.copy(_v); tg('park').add(t); P(s + 7, sd * rand(50, sd < 0 ? 56 : 62), 0.3, _v); const t2 = VEG.tree({h:rand(7, 10), r:rand(2.8, 3.6), color:0x6a9a40}); t2.position.copy(_v); tg('park').add(t2); }
    // lotus beds near the shores: notched leaves floating on the water, a few pink flowers on stalks
    const padG = new THREE.CircleGeometry(1, 14, 0.3, Math.PI * 2 - 0.6).rotateX(-Math.PI / 2), pads = [], fl = [];
    for (let k = 0; k < 10; k++) { const s = mix(a + 10, C.FIN + 8, k / 9) + rand(-8, 8), x = (k % 2 ? 1 : -1) * rand(29, 36); for (let i = 0; i < 24; i++) { const ds = rand(-7, 7), dx = rand(-3.5, 3.5), r = rand(0.35, 0.85); if (Math.abs(x + dx) > 39.3) continue; pads.push([s + ds, x + dx, PWL + 0.03 + i * 0.0005, r, 1, r, rand(0, 6.28)]); if (Math.random() < 0.18) fl.push([s + ds + 0.3, x + dx, PWL + 0.45, 0.2, 0.32, 0.2]); } }
    inst(padG, stdMat({color:0x4a8a3a, roughness:0.6, side:THREE.DoubleSide}), pads); inst(new THREE.ConeGeometry(1, 1, 7).rotateX(Math.PI), stdMat({color:0xf090b0, roughness:0.5}), fl);
    // the islands with their pavilions, the boats
    for (const [f, x] of [[0.3, -28], [0.62, 30]]) { const s = mix(a, C.FIN, f); P(s, x, 0, _v); const isl = new THREE.Mesh(new THREE.CylinderGeometry(9, 10.5, 1.0, 28), grass); isl.position.set(_v.x, -0.45, _v.z); scene.add(isl); const rim = new THREE.Mesh(new THREE.CylinderGeometry(10.5, 10.6, 0.5, 28, 1, true), stone); rim.position.set(_v.x, -0.7, _v.z); scene.add(rim); CNP.pavilion(_v.x, _v.z, headAt(s)); }
    for (let k = 0; k < 4; k++) { const bt = CNP.boat(k % 2 === 0); const s = mix(a + 20, C.FIN - 20, k / 3), x = (k % 2 ? 1 : -1) * rand(18, 30); place(bt, s, x, PWL + 0.1, rand(0, 6)); const ph = k; R.anim.push((dt, t) => { bt.position.y = PWL + 0.1 + Math.sin(t + ph) * 0.05; }); }
    // the pagoda on the far shore
    { const s = C.FIN - 55, g = new THREE.Group(); place(g, s, 72, 0.3); for (let i = 0; i < 7; i++) { const w = 9 - i * 0.9, body = mesh(CG.box, toon(0xe8e0d0), g, 0, 1.6 + i * 4, 0); body.scale.set(w, 3.2, w); const rf = mesh(new THREE.ConeGeometry(w * 0.82, 1.4, 4), toon(0x1d4a3a, {roughness:0.5}), g, 0, 3.6 + i * 4, 0); rf.rotation.y = Math.PI / 4; } mesh(new THREE.ConeGeometry(0.4, 4, 8), toon(0xe0b850), g, 0, 31, 0); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); }
    // the finish gate: two lit towers on stone plinths and an arch of LEDs over the water
    { const s = C.FIN, W = wAt(s) + 1.5, g = new THREE.Group(); place(g, s, 0, 0); const st = stdMat({color:0x2a3240, metalness:0.7, roughness:0.3}), led = new THREE.MeshBasicMaterial({color:0x40e0ff, toneMapped:false});
      for (const sd of [-1, 1]) { const pl = mesh(CG.box, stone, g, sd * W, -0.1, 0); pl.scale.set(2.8, 1.2, 2.8); const tw = mesh(CG.box, st, g, sd * W, 9, 0); tw.scale.set(1.6, 18, 1.6); const strip = mesh(CG.box, led, g, sd * (W - 0.82), 9, 0); strip.scale.set(0.08, 17, 1.0); colObs(s, sd * W, 1.2, 0, 18); }
      const arc = new THREE.Mesh(new THREE.TorusGeometry(W, 0.5, 10, 48, Math.PI), st); arc.position.y = 9; g.add(arc); const arc2 = new THREE.Mesh(new THREE.TorusGeometry(W - 0.55, 0.12, 6, 48, Math.PI), led); arc2.position.y = 9; g.add(arc2);
      const bt = canvasTex(1024, 160, (q, w, h) => { q.fillStyle = '#0a1420'; q.fillRect(0, 0, w, h); q.fillStyle = '#40e0ff'; q.font = 'bold 96px "Noto Sans SC", Oswald, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('终点 · ' + TX('finishGate'), w / 2, h / 2 + 4); });
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.3, W * 0.2), new THREE.MeshStandardMaterial({map:bt, emissive:0xffffff, emissiveMap:bt, emissiveIntensity:0.8, side:THREE.DoubleSide})); bn.position.y = 9 + W * 0.75; bn.rotation.y = Math.PI; g.add(bn);
      R.anim.push((dt, t) => { led.color.setHSL((t * 0.08) % 1, 0.8, 0.6); }); }
  }
  // =====================================================================  the street grid, built as streets: every block is 64 m, streets on the multiples of 64 m (14 m carriageways:
  // two lanes each way, a double yellow line, dashed lane lines, zebra crossings at every junction), 3.5 m pavements with tree pits and kerbs, paved block interiors.
  // In 3D: street trees in their pits, lamps, traffic signals at every junction, moving traffic (the game's own cars and buses) on the open streets,
  // and in the empty blocks near the course a pocket park, a plaza with a fountain or a car park; nothing on the districts' grounds, over water or in the flight corridor
  function cellT() { if (DX.cell) return DX.cell; const S = 512, k = S / 64, M = v => v * k;
    DX.cell = BK.tx(BK.cv(S, S, (g, w, h) => {
      g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1);
      g.fillStyle = '#bdb9b0'; g.fillRect(M(7), M(7), M(50), M(50));                                    // pavements
      g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1; for (let v = 7; v <= 57; v += 0.6) { g.beginPath(); g.moveTo(M(v), M(7)); g.lineTo(M(v), M(57)); g.moveTo(M(7), M(v)); g.lineTo(M(57), M(v)); g.stroke(); }
      g.fillStyle = '#ccc8be'; g.fillRect(M(10.5), M(10.5), M(43), M(43));                              // the block's own paving: large slabs
      g.strokeStyle = 'rgba(0,0,0,.07)'; for (let v = 10.5; v <= 53.6; v += 1.8) { g.beginPath(); g.moveTo(M(v), M(10.5)); g.lineTo(M(v), M(53.5)); g.moveTo(M(10.5), M(v)); g.lineTo(M(53.5), M(v)); g.stroke(); }
      g.strokeStyle = '#e2e0da'; g.lineWidth = M(0.25); g.strokeRect(M(7.1), M(7.1), M(49.8), M(49.8));  // kerbs
      g.fillStyle = '#5a4a3a'; for (const t of [16, 32, 48]) for (const e of [8.2, 55.8]) { g.fillRect(M(t - 0.6), M(e - 0.6), M(1.2), M(1.2)); g.fillRect(M(e - 0.6), M(t - 0.6), M(1.2), M(1.2)); }   // tree pits
      g.fillStyle = '#e8c020'; for (const e of [0.1, 63.75]) { g.fillRect(M(12), M(e), M(40), M(0.15)); g.fillRect(M(e), M(12), M(0.15), M(40)); }   // half of each double yellow line: from stop line to stop line, never across the zebras
      g.fillStyle = 'rgba(245,245,240,.85)'; for (const e of [3.5, 60.5]) for (let t = 13; t < 51; t += 7) { g.fillRect(M(t), M(e - 0.07), M(3), M(0.14)); g.fillRect(M(e - 0.07), M(t), M(0.14), M(3)); }   // lane lines
      for (const [a0, a1] of [[7.6, 11], [53, 56.4]]) for (const [b0, b1] of [[0.4, 6.8], [57.2, 63.6]]) for (let y = b0; y < b1 - 0.3; y += 1.0) { g.fillRect(M(a0), M(y), M(a1 - a0), M(0.5)); g.fillRect(M(y), M(a0), M(0.5), M(a1 - a0)); }   // zebras
      g.fillRect(M(11.4), M(0.3), M(0.35), M(6.6)); g.fillRect(M(52.25), M(57.1), M(0.35), M(6.6)); g.fillRect(M(57.1), M(11.4), M(6.6), M(0.35)); g.fillRect(M(0.3), M(52.25), M(6.6), M(0.35));   // stop lines, right-hand traffic
    })); DX.cell.wrapS = DX.cell.wrapT = THREE.RepeatWrapping; try { DX.cell.anisotropy = renderer.capabilities.getMaxAnisotropy(); } catch (e) {} return DX.cell; }
  // world-space instancing: [x, y, z, sx, sy, sz, yaw]
  function instW(geo, mat, list, cast) { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length)), M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = V(), sc = V();
    list.forEach(([x, y, z, sx, sy, sz, ry = 0], i) => { e.set(0, ry, 0); q.setFromEuler(e); M4.compose(p.set(x, y, z), q, sc.set(sx, sy, sz)); im.setMatrixAt(i, M4); }); im.count = list.length; im.castShadow = !!cast; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); return im; }
  // a whole street tree in two instanced meshes: trunk and a rounded crown (two lobes)
  // street trees. Near the course: the game's own broadleaf tree (bark trunk and limbs, clumped crown with leafy twigs), built once in four variants
  // and instanced (one draw per variant and material); farther out a lighter version: textured bark, two leafy lobes, each tree its own shade of green
  function treesW(list) { if (!list.length) return; if (typeof VM !== 'undefined' && VM.hasImp('A21') && VM.has('A21')) { for (const [x, y, z, h] of list) VM.place(Math.random() < 0.72 ? 'A21' : 'A20', x, y - 0.1, z, h * rand(0.95, 1.15), Math.random() * 6.283, rand(0.9, 1.1)); return; }   // the modelled trees: whole near the course, photographed impostors beyond
    const near = [], far = []; for (const t of list.filter(t => nearC(t[0], t[2])[0] <= 270 || Math.random() < 0.55)) (near.length < 700 && nearC(t[0], t[2])[0] < 140 ? near : far).push(t);
    const VAR = [{kind:'round', color:0x6a9a44}, {kind:'round', color:0x7aa84c}, {kind:'wide', color:0x5f8f3e}, {kind:'tall', color:0x6f9f48}].map(o => { const g = VEG.tree(Object.assign({h:8, r:2.5, limbs:2, sprigs:0, lobes:7}, o)); g.updateMatrixWorld(true); const by = new Map();
      g.traverse(m => { if (!m.isMesh) return; if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); });
      return [...by].map(([mat, ms]) => { let n = 0; const gs = ms.map(m => { const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); q.applyMatrix4(m.matrixWorld); n += q.attributes.position.count; return q; });
        const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2); let off = 0; for (const q of gs) { const c = q.attributes.position.count; P2.set(q.attributes.position.array, off * 3); if (q.attributes.normal) N2.set(q.attributes.normal.array, off * 3); if (q.attributes.uv) U2.set(q.attributes.uv.array, off * 2); off += c; }
        const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P2, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); out.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); return {geo:out, mat, cast:!mat.alphaTest}; }); });
    const groups = VAR.map(() => []); near.forEach(t => groups[Math.random() * VAR.length | 0].push(t));
    VAR.forEach((parts, vi) => { const L = groups[vi]; if (!L.length) return; for (const pt of parts) instW(pt.geo, pt.mat, L.map(([x, y, z, h]) => { const k = h / 8 * rand(0.92, 1.08); return [x, y, z, k, k, k, Math.random() * 6.283]; }), pt.cast); });
    if (!far.length) return; const crown = new THREE.IcosahedronGeometry(1, 1), small = new THREE.IcosahedronGeometry(1, 0), trunk = new THREE.CylinderGeometry(0.14, 0.22, 1, 7), T = [], A = [], B = [];
    for (const [x, y, z, h, r] of far) { T.push([x, y + h * 0.3, z, 1, h * 0.6, 1]); A.push([x, y + h * 0.68, z, r, r * 0.82, r, Math.random() * 6]); B.push([x + r * 0.45, y + h * 0.8, z - r * 0.25, r * 0.62, r * 0.55, r * 0.62, Math.random() * 6]); }
    instW(trunk, VEG.bark(0xffffff), T, false); const ca = instW(crown, VEG.leaf(0xffffff), A, false), cb = instW(small, VEG.leaf(0xffffff), B, false), col = new THREE.Color();   /* far trees: no shadow pass */
    for (const im of [ca, cb]) { for (let i = 0; i < im.count; i++) im.setColorAt(i, col.setHSL(rand(0.24, 0.3), rand(0.38, 0.5), rand(0.3, 0.4))); im.instanceColor.needsUpdate = true; } }
  const nearC = (x, z) => { let best = 1e18, bj = 0; for (let j = 0; j < C.N; j += 4) { const d = (C.X[j] - x) ** 2 + (C.Z[j] - z) ** 2; if (d < best) { best = d; bj = j; } } return [Math.sqrt(best), bj]; };
  // the city's leftovers: where the districts' streets come close together the grid is left in slivers (a few metres of street between two curved streets,
  // a corner cut off). A raster of who owns the ground (8 m cells) is opened morphologically: free ground narrower than ~50 m, or a small pocket, is a sliver,
  // and becomes a lawn with trees instead of a stub of street
  function sliverMap() { const cs = 8, pad = 470; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < C.N; j += 8) { x0 = Math.min(x0, C.X[j]); x1 = Math.max(x1, C.X[j]); z0 = Math.min(z0, C.Z[j]); z1 = Math.max(z1, C.Z[j]); }
    const ox = x0 - pad, oz = z0 - pad, nx = Math.ceil((x1 - x0 + 2 * pad) / cs), nz = Math.ceil((z1 - z0 + 2 * pad) / cs), own = new Uint8Array(nx * nz), id = (x, z) => { const i = Math.floor((x - ox) / cs), k = Math.floor((z - oz) / cs); return i < 0 || k < 0 || i >= nx || k >= nz ? -1 : k * nx + i; };
    for (const [f0, f1, WL, WR] of R.frames) for (let q = f0 - 16; q <= f1 + 16; q += 3) for (let x = -WL - 18; x <= WR + 18; x += 4) { P(q, x, 0, _cq); const c = id(_cq.x, _cq.z); if (c >= 0) own[c] = 1; }
    const R3 = 5, er = new Uint8Array(nx * nz), op = new Uint8Array(nx * nz);
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let okk = 1; for (let dk = -R3; dk <= R3 && okk; dk++) for (let di = -R3; di <= R3; di++) { if (di * di + dk * dk > R3 * R3 + 1) continue; const ii = i + di, kk = k + dk; if (ii < 0 || kk < 0 || ii >= nx || kk >= nz || own[kk * nx + ii]) { okk = 0; break; } } er[k * nx + i] = okk; }
    for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) if (er[k * nx + i]) for (let dk = -R3; dk <= R3; dk++) for (let di = -R3; di <= R3; di++) { if (di * di + dk * dk > R3 * R3 + 1) continue; const ii = i + di, kk = k + dk; if (ii >= 0 && kk >= 0 && ii < nx && kk < nz) op[kk * nx + ii] = 1; }
    // pockets of open ground smaller than a few blocks count as slivers too
    const comp = new Int32Array(nx * nz).fill(-1), sizes = []; for (let c0 = 0; c0 < nx * nz; c0++) { if (!op[c0] || own[c0] || comp[c0] >= 0) continue; const st = [c0], cid = sizes.length; let n = 0; comp[c0] = cid; while (st.length) { const c = st.pop(); n++; const i = c % nx, k = (c / nx) | 0; for (const [di, dk] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + di, kk = k + dk; if (ii < 0 || kk < 0 || ii >= nx || kk >= nz) continue; const d = kk * nx + ii; if (op[d] && !own[d] && comp[d] < 0) { comp[d] = cid; st.push(d); } } } sizes.push(n); }
    const sl = new Uint8Array(nx * nz); for (let c = 0; c < nx * nz; c++) if (!own[c] && (!op[c] || sizes[comp[c]] < 90)) sl[c] = 1;
    R.sliv = {id, sl, cs, ox, oz, nx, nz}; }
  const isSliver = (x, z) => { const S = R.sliv; if (!S) return false; const c = S.id(x, z); return c >= 0 && S.sl[c] === 1; };
  const LIFE_R = 400, inCity = (x, z, m = 0) => { if (isSliver(x, z)) return false; const [d, j] = nearC(x, z); return d < LIFE_R && d > C.W[j] + 7 + m && owner(x, z, -1) < 0; };
  function sliverLawns() { const S = R.sliv, L = [], T = []; for (let c = 0; c < S.sl.length; c++) { if (!S.sl[c]) continue; const x = S.ox + (c % S.nx + 0.5) * S.cs, z = S.oz + ((c / S.nx | 0) + 0.5) * S.cs, [d, j] = nearC(x, z); if (d > 520) continue;
      L.push([x, -0.045, z, S.cs, 0.1, S.cs]); if (Math.random() < 0.32 && d > C.W[j] + 8) T.push([x + rand(-2.5, 2.5), 0, z + rand(-2.5, 2.5), rand(7, 9.5), rand(2, 2.6)]); }
    instW(CG.box, new THREE.MeshStandardMaterial({map:MAT.grassT, roughness:0.95, polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:36}), L); return T; }
  function cityLife() { sliverMap(); const lawnTrees = sliverLawns(); const GS = 64; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < C.N; j += 8) { x0 = Math.min(x0, C.X[j]); x1 = Math.max(x1, C.X[j]); z0 = Math.min(z0, C.Z[j]); z1 = Math.max(z1, C.Z[j]); }
    const I0 = Math.floor((x0 - LIFE_R) / GS), I1 = Math.ceil((x1 + LIFE_R) / GS), K0 = Math.floor((z0 - LIFE_R) / GS), K1 = Math.ceil((z1 + LIFE_R) / GS);
    const trees = [], poles = [], arms = [], heads = [], lights = [[], [], []], lampP = [], lampA = [], lampH = [], lawns = [], plazas = [], lots = [], groves = [], basins = [], water = [], planters = [], benches = [], parked = [];
    for (let i = I0; i <= I1; i++) for (let k = K0; k <= K1; k++) { const cx = i * GS, cz = k * GS, [dc] = nearC(cx + 32, cz + 32); if (dc > LIFE_R + 50) continue;
      // street trees and lamps on the four pavements of the block
      for (const t of [16, 32, 48]) for (const [px, pz] of [[cx + t, cz + 8.2], [cx + t, cz + 55.8], [cx + 8.2, cz + t], [cx + 55.8, cz + t]]) if (inCity(px, pz)) trees.push([px, 0, pz, rand(6.5, 8.5), rand(1.9, 2.5)]);
      for (const [px, pz, ax, az] of [[cx + 20, cz + 7.6, 0, -1], [cx + 44, cz + 56.4, 0, 1], [cx + 7.6, cz + 44, -1, 0], [cx + 56.4, cz + 20, 1, 0]]) if (inCity(px, pz)) { const ry = Math.atan2(ax, az); lampP.push([px, 3.6, pz, 0.12, 7.2, 0.12]); lampA.push([px + ax * 0.65, 7.15, pz + az * 0.65, 0.1, 0.1, 1.3, ry]); lampH.push([px + ax * 1.3, 7.05, pz + az * 1.3, 0.36, 0.14, 0.6, ry]); }
      // the junction at the block's corner: four signal poles, arms over the lanes coming in, three-lamp heads
      if (inCity(cx, cz, -6)) for (const [sx, sz] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) { const px = cx + sx * 8.4, pz = cz + sz * 8.4, alongX = sx * sz > 0, ry = alongX ? 0 : Math.PI / 2;
        if (!inCity(px, pz, -4)) continue; poles.push([px, 3.1, pz, 0.16, 6.2, 0.16]); const ex = alongX ? -sx * 3.4 : 0, ez = alongX ? 0 : -sz * 3.4; arms.push([px + ex, 5.9, pz + ez, alongX ? 6.8 : 0.14, 0.14, alongX ? 0.14 : 6.8]);
        const hx = px + ex * 1.6, hz = pz + ez * 1.6; heads.push([hx, 5.3, hz, 0.42, 1.15, 0.42]); [0, 1, 2].forEach(c => lights[c].push([hx + (alongX ? 0 : sz * 0.22), 5.68 - c * 0.37, hz + (alongX ? sx * 0.22 : 0), 0.22, 0.22, 0.22])); }
      // the block itself when no tower stands in it: a pocket park, a plaza with a fountain, or a car park
      if (R.towerCells && R.towerCells.has(i + ',' + k)) continue; const bx = cx + 32, bz = cz + 32;
      const pts = []; for (let u = -21; u <= 21; u += 7) for (let v = -21; v <= 21; v += 7) pts.push([bx + u, bz + v]);   // every 7 m over the block, edges included: nothing may lie on a street round a district
      if (!pts.every(([x, z]) => inCity(x, z, 3))) {   // a block cut by a district's edge or the corridor: a grove on whatever part of it is free
        if (nearC(bx, bz)[0] > LIFE_R) continue; for (let u = -17; u <= 17; u += 6.8) for (let v = -17; v <= 17; v += 6.8) { const px = bx + u + rand(-1.5, 1.5), pz = bz + v + rand(-1.5, 1.5); if (Math.random() < 0.8 && inCity(px, pz, 3)) trees.push([px, 0, pz, rand(7, 10), rand(2, 2.8)]); } continue; }
      let r = Math.random(); if (r >= 0.64 && r < 0.9 && parked.length > 300) r = 0.3;
      if (r < 0.42) { lawns.push([bx, 0.05, bz, 42.6, 0.3, 42.6]); for (let n = 0; n < 40 && trees.length < 9000; n++) { const u = rand(-19, 19), v = rand(-19, 19); if (Math.abs(Math.abs(u) - Math.abs(v)) < 3.2 || Math.hypot(u, v) < 8.5) continue; if (Math.random() < 0.55) trees.push([bx + u, 0.2, bz + v, rand(7, 10), rand(2, 3)]); }
        for (const a of [0.785, 2.356, 3.927, 5.498]) benches.push([bx + Math.cos(a) * 9.6, 0.65, bz + Math.sin(a) * 9.6, 1.8, 0.45, 0.6, -a + Math.PI / 2]); }
      else if (r < 0.64) { plazas.push([bx, -0.06, bz, 42.6, 0.1, 42.6]); basins.push([bx, 0.3, bz, 5.2, 0.6, 5.2]); water.push([bx, 0.52, bz, 4.7, 0.05, 4.7]); for (let a = 0; a < 8; a++) { const px = bx + Math.cos(a * 0.785) * 14, pz = bz + Math.sin(a * 0.785) * 14; planters.push([px, 0.25, pz, 1.6, 0.5, 1.6]); trees.push([px, 0.5, pz, rand(6, 7.5), rand(1.6, 2)]); benches.push([bx + Math.cos(a * 0.785 + 0.39) * 9, 0.25, bz + Math.sin(a * 0.785 + 0.39) * 9, 1.8, 0.45, 0.6, -(a * 0.785 + 0.39) + Math.PI / 2]); } }
      else if (r < 0.9) { const rot = Math.random() < 0.5; lots.push([bx, -0.06, bz, 42.6, 0.1, 42.6, rot ? Math.PI / 2 : 0]);
        for (const [rowV, face] of [[18.8, -1], [8.2, 1], [3.2, -1], [-7.4, 1], [-12.4, -1]]) for (let u = -19.6; u <= 19.7; u += 2.5) if (Math.random() < 0.62) { const ox = rot ? rowV : u, oz = rot ? u : rowV; parked.push([bx + ox, bz + oz, (rot ? (face > 0 ? Math.PI / 2 : -Math.PI / 2) : (face > 0 ? 0 : Math.PI)) + rand(-0.04, 0.04)]); } }
      else { groves.push([bx, 0.02, bz, 42.6, 0.24, 42.6]); for (let n = 0; n < 14; n++) trees.push([bx + rand(-18, 18), 0.14, bz + rand(-18, 18), rand(7, 10.5), rand(2, 3)]); } }
    // the streets round the districts get their own rows of trees, on the outer pavement, wherever no other district's ground lies
    R.frames.forEach(([f0, f1, WL, WR], fi) => { for (let q = Math.max(2, f0 + 4); q < Math.min(C.L - 2, f1 - 4); q += 14) for (const sd of [-1, 1]) { const W = sd > 0 ? WR : WL; P(q, sd * (W + 14.7), 0, _cq); const x = _cq.x, z = _cq.z; if (nearC(x, z)[0] > LIFE_R || owner(x, z, fi) >= 0) continue; trees.push([x, 0, z, rand(6.5, 8.5), rand(1.9, 2.4)]); } });
    trees.push(...lawnTrees); treesW(trees);
    const steel = toon(0x3a3e44, {metalness:0.55, roughness:0.4}); instW(CG.box, steel, poles.concat(arms, lampP, lampA), true); instW(CG.box, toon(0x1c1e20), heads);
    [0xff3020, 0xffb020, 0x30e070].forEach((c, ci) => { const m = new THREE.MeshBasicMaterial({color:c, toneMapped:false}); instW(CG.box, m, lights[ci]); R.anim.push((dt, t) => { const ph = (t % 24) / 24; m.color.setHex(ci === 0 ? (ph < 0.5 ? c : 0x401010) : ci === 1 ? (ph > 0.45 && ph < 0.5 || ph > 0.95 ? c : 0x403010) : (ph > 0.5 && ph < 0.95 ? c : 0x104020)); }); });
    instW(CG.box, new THREE.MeshBasicMaterial({color:0xfff2d0}), lampH);
    const parkT = DX.park || (DX.park = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#c8c4ba'; g.fillRect(0, 0, w, h); g.fillStyle = '#6f9a48'; g.fillRect(6, 6, w - 12, h - 12); for (let n = 0; n < 9000; n++) { g.fillStyle = `hsl(${rand(85, 110)},${rand(30, 45)}%,${rand(30, 42)}%)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 3); }
      g.strokeStyle = '#d8ceb4'; g.lineWidth = 36; g.beginPath(); g.moveTo(6, 6); g.lineTo(w - 6, h - 6); g.moveTo(w - 6, 6); g.lineTo(6, h - 6); g.stroke(); g.fillStyle = '#d8ceb4'; g.beginPath(); g.arc(w / 2, h / 2, 100, 0, 7); g.fill(); g.fillStyle = '#6f9a48'; g.beginPath(); g.arc(w / 2, h / 2, 58, 0, 7); g.fill();
      g.strokeStyle = '#c8c4ba'; g.lineWidth = 12; g.strokeRect(6, 6, w - 12, h - 12); }));
    const plazaT = DX.plazaT || (DX.plazaT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d4cfc4'; g.fillRect(0, 0, w, h); for (let r = 20; r < 360; r += 20) { g.strokeStyle = r % 60 ? 'rgba(0,0,0,.07)' : 'rgba(150,110,80,.35)'; g.lineWidth = r % 60 ? 1 : 6; g.beginPath(); g.arc(w / 2, h / 2, r, 0, 7); g.stroke(); } for (let a = 0; a < 16; a++) { g.strokeStyle = 'rgba(0,0,0,.06)'; g.beginPath(); g.moveTo(w / 2, h / 2); g.lineTo(w / 2 + Math.cos(a / 16 * 6.283) * 400, h / 2 + Math.sin(a / 16 * 6.283) * 400); g.stroke(); } }));
    const lotT = DX.lotT || (DX.lotT = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#505256'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1); const k = w / 42.6; g.fillStyle = 'rgba(240,240,235,.85)';
      for (const [r0, r1] of [[0, 5], [10.6, 20.6], [26.2, 36.2]]) { for (let u = 0.6; u <= 42.6; u += 2.5) g.fillRect(u * k, r0 * k, 2, (r1 - r0) * k); if (r1 - r0 > 6) g.fillRect(0.6 * k, (r0 + 5) * k - 1, 40 * k, 2); }
      g.fillStyle = 'rgba(240,240,235,.6)'; for (const y of [7.8, 23.4, 39.4]) for (let u = 2; u < 41; u += 6) g.fillRect(u * k, y * k, 3 * k, 2); }));
    const bm = (map, rough) => new THREE.MeshStandardMaterial({map, roughness:rough});
    instW(CG.box, bm(parkT, 0.95), lawns); instW(CG.box, bm(plazaT, 0.8), plazas); instW(CG.box, bm(lotT, 0.9), lots); instW(CG.box, stdMat({map:MAT.grassT, roughness:0.95}), groves);
    instW(new THREE.CylinderGeometry(1, 1, 1, 28), stdMat({color:0xd8d2c4, roughness:0.7}), basins, true); instW(new THREE.CylinderGeometry(1, 1, 1, 28), stdMat({color:0x4a8ab0, roughness:0.1, metalness:0.3}), water);
    instW(new THREE.CylinderGeometry(1, 1, 1, 16), stdMat({color:0xbcb6aa, roughness:0.8}), planters, true); instW(CG.box, toon(0x7a5a3a, {roughness:0.8}), benches, true);
    R.cityParked = (R.cityParked || []).concat(parked); }
  // the traffic of the grid: lanes on every open stretch of street (both directions, right-hand traffic), the game's cars, SUVs, taxis and city buses,
  // drawn as instanced parts (a handful of draw calls for all of them); the parked cars of the car parks use the same parts
  // the traffic of the grid moves on its network: junctions are the nodes, open stretches of street (64 m, both ends and all along free of the districts) the edges.
  // Each car drives on the right, and at every junction carries on straight or turns onto another open street (a U-turn only at a dead end): no car ever vanishes
  function gridTraffic() { const GS = 64, TR = 420; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < C.N; j += 8) { x0 = Math.min(x0, C.X[j]); x1 = Math.max(x1, C.X[j]); z0 = Math.min(z0, C.Z[j]); z1 = Math.max(z1, C.Z[j]); }
    const ok = (x, z) => { if (isSliver(x, z)) return false; const [d] = nearC(x, z); return d < TR && owner(x, z, -1) < 0; };
    const I0 = Math.floor((x0 - TR) / GS), I1 = Math.ceil((x1 + TR) / GS), K0 = Math.floor((z0 - TR) / GS), K1 = Math.ceil((z1 + TR) / GS), node = new Map(), key = (i, k) => i + ',' + k;
    for (let i = I0; i <= I1; i++) for (let k = K0; k <= K1; k++) if (ok(i * GS, k * GS)) node.set(key(i, k), {i, k, nb:[]});
    let edges = 0; for (const n of node.values()) for (const [di, dk] of [[1, 0], [0, 1]]) { const m = node.get(key(n.i + di, n.k + dk)); if (!m) continue; let free = true; for (let t = 8; t < GS; t += 8) if (!ok((n.i + di * t / GS) * GS, (n.k + dk * t / GS) * GS)) { free = false; break; } if (free) { n.nb.push(m); m.nb.push(n); edges++; } }
    const nodes = [...node.values()].filter(n => n.nb.length), cars = [];
    for (let c = 0; c < Math.min(240, Math.round(edges * 0.45)); c++) { const a = pick(nodes), b = pick(a.nb), outer = Math.random() < 0.4; cars.push({a, b, p:rand(0, GS), off:outer ? 5.25 : 1.75, v:outer ? rand(8, 10) : rand(10.5, 13.5), bus:outer && Math.random() < 0.15, yaw:null}); }
    const parked = (R.cityParked || []).slice(0, 320);
    // light cars: a body with its roof (painted, one colour per car), a glasshouse that narrows to the roof, four wheels; a city bus in the blue Tangshan livery
    const geoOf = (parts) => { const P3 = [], N3 = []; for (const [g, m] of parts) { const q = g.toNonIndexed(); q.applyMatrix4(m); q.computeVertexNormals(); P3.push(...q.attributes.position.array); N3.push(...q.attributes.normal.array); } const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); return out; };
    const Mt = (x, y, z, rz = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(1, 1, 1));
    const cabin = new THREE.BoxGeometry(1.62, 0.56, 2.3); { const pa = cabin.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0) { pa.setX(i, pa.getX(i) * 0.86); pa.setZ(i, pa.getZ(i) * 0.74); } }
    const nose = new THREE.BoxGeometry(1.76, 0.2, 1.1); { const pa = nose.attributes.position; for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0 && pa.getZ(i) > 0) pa.setY(i, pa.getY(i) - 0.14); }
    const paintG = geoOf([[new THREE.BoxGeometry(1.8, 0.62, 4.4), Mt(0, 0.62, 0)], [nose, Mt(0, 1.02, 1.5)], [new THREE.BoxGeometry(1.4, 0.07, 1.62), Mt(0, 1.49, -0.25)]]);
    const glassG = geoOf([[cabin, Mt(0, 1.2, -0.25)]]), lampG = geoOf([[new THREE.BoxGeometry(0.4, 0.12, 0.05), Mt(-0.6, 0.78, 2.21)], [new THREE.BoxGeometry(0.4, 0.12, 0.05), Mt(0.6, 0.78, 2.21)]]), tailG = geoOf([[new THREE.BoxGeometry(1.5, 0.12, 0.05), Mt(0, 0.82, -2.21)]]);
    const wheel = new THREE.CylinderGeometry(0.34, 0.34, 0.26, 10), wheelG = geoOf([[-0.82, 1.42], [0.82, 1.42], [-0.82, -1.38], [0.82, -1.38]].map(([x, z]) => [wheel, Mt(x, 0.34, z, Math.PI / 2)]));
    const busT = DX.busT || (DX.busT = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#f2f4f6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d6fd8'; g.fillRect(0, h * 0.62, w, h * 0.38); g.fillStyle = '#1a2430'; g.fillRect(0, h * 0.18, w, h * 0.34); g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 0; x < w; x += 22) g.fillRect(x, h * 0.18, 2, h * 0.34); }));
    const busG = geoOf([[new THREE.BoxGeometry(2.5, 2.8, 11.6), Mt(0, 1.85, 0)]]), busUV = (() => { const g = new THREE.BoxGeometry(2.5, 2.8, 11.6).toNonIndexed(); return g.attributes.uv; })(); busG.setAttribute('uv', busUV);
    const busWheelG = geoOf([[-1.05, 3.9], [1.05, 3.9], [-1.05, -3.6], [1.05, -3.6]].map(([x, z]) => [new THREE.CylinderGeometry(0.5, 0.5, 0.3, 12), Mt(x, 0.5, z, Math.PI / 2)]));
    const nCar = cars.filter(c => !c.bus).length + parked.length, nBus = cars.filter(c => c.bus).length;
    const mk = (g, mat, n, tint) => { const im = new THREE.InstancedMesh(g, mat, Math.max(1, n)); im.count = n; im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; scene.add(im); return im; };
    const paint = mk(paintG, new THREE.MeshStandardMaterial({color:0xffffff, roughness:0.35, metalness:0.35}), nCar), glass = mk(glassG, new THREE.MeshStandardMaterial({color:0x1a2632, roughness:0.08, metalness:0.6}), nCar),
      wheels = mk(wheelG, new THREE.MeshStandardMaterial({color:0x141618, roughness:0.8}), nCar), lamps = mk(lampG, new THREE.MeshBasicMaterial({color:0xfff6e0}), nCar), tails = mk(tailG, new THREE.MeshBasicMaterial({color:0xd01818}), nCar),
      bus = mk(busG, new THREE.MeshStandardMaterial({map:busT, roughness:0.4, metalness:0.2}), nBus), busW = mk(busWheelG, wheels.material, nBus);
    const COLS = [0xf2f2f2, 0xf2f2f2, 0xe8e8e8, 0x1a1a1a, 0x9a9a9a, 0xb8bcc0, 0xc8203a, 0x1d3f7a, 0xe8b020, 0x2a6a4a, 0x3a7ad8], col = new THREE.Color();
    for (let i = 0; i < nCar; i++) paint.setColorAt(i, col.setHex(Math.random() < 0.08 ? 0x2fb84a : pick(COLS))); paint.instanceColor.needsUpdate = true;
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = V(), sc = V();
    const put = (list, i, x, z, yaw, k) => { e.set(0, yaw, 0); q.setFromEuler(e); M4.compose(pv.set(x, 0.03, z), q, sc.set(k, k, k)); for (const im of list) im.setMatrixAt(i, M4); };
    const CAR = [paint, glass, wheels, lamps, tails], BUS = [bus, busW]; let ci = 0, bi = 0;
    for (const p of parked) put(CAR, ci++, p[0], p[1], p[2], 1);
    const live = cars.map(c => ({c, list:c.bus ? BUS : CAR, idx:c.bus ? bi++ : ci++}));
    const next = (c) => { const opts = c.b.nb.filter(n => n !== c.a); const nb = opts.length ? (Math.random() < 0.55 && opts.find(n => n.i - c.b.i === c.b.i - c.a.i && n.k - c.b.k === c.b.k - c.a.k)) || pick(opts) : c.a; c.a = c.b; c.b = nb; };
    const step = (dt) => { for (const l of live) { const c = l.c; c.p += c.v * dt; while (c.p >= GS) { c.p -= GS; next(c); }
        const dx = c.b.i - c.a.i, dz = c.b.k - c.a.k, x = (c.a.i + dx * c.p / GS) * GS - dz * c.off, z = (c.a.k + dz * c.p / GS) * GS + dx * c.off, want = Math.atan2(dx, dz);
        if (c.yaw === null) c.yaw = want; let d = want - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 7);   // the turn is eased, not snapped
        put(l.list, l.idx, x, z, c.yaw, 1); }
      for (const im of CAR.concat(BUS)) im.instanceMatrix.needsUpdate = true; };
    step(0); R.anim.push((dt) => step(Math.min(dt, 0.1))); }
  // =====================================================================  the city round the course, laid out along it.
  // The course is the city's spine: on each side a frontage street follows every district's edge (eased round each change of width, so it never jogs or ends),
  // cross streets leave it at right angles every ~80 m, parallel streets run 72 m apart further out, and the blocks between them hold the towers, parks,
  // plazas and car parks. Where the loop brings two parts of the course near each other the streets of each stop at the seam between them (a Voronoi limit)
  // at a junction, never in the middle of a block. Every street ends in a junction; traffic drives this network and turns at its junctions
  function cityNet() {
    const NS = 4, J = Math.floor(C.L / NS) + 1, wrap = i => ((i % (J - 1)) + (J - 1)) % (J - 1), qm = q => ((q % C.L) + C.L) % C.L;
    const nearJ = (x, z) => { let b = 1e18, bj = 0; for (let j = 0; j < C.N; j += 8) { const d = (C.X[j] - x) ** 2 + (C.Z[j] - z) ** 2; if (d < b) { b = d; bj = j; } } for (let j = Math.max(0, bj - 8); j <= Math.min(C.N - 1, bj + 8); j++) { const d = (C.X[j] - x) ** 2 + (C.Z[j] - z) ** 2; if (d < b) { b = d; bj = j; } } return bj; };
    const WD = [new Float32Array(J), new Float32Array(J)];
    for (const [f0, f1, WL, WR, o] of R.frames) if (!(o && o.noRoads)) for (let i = 0; i < J; i++) { const q = i * NS; if (q >= f0 - 2 && q <= f1 + 2) { WD[0][i] = Math.max(WD[0][i], WL); WD[1][i] = Math.max(WD[1][i], WR); } }
    for (const A of WD) { for (let i = 1; i < J; i++) if (!A[i]) A[i] = A[i - 1]; for (let i = J - 2; i >= 0; i--) if (!A[i]) A[i] = A[i + 1]; }
    const ease = A => { const M = new Float32Array(J), O = new Float32Array(J), r = 18; for (let i = 0; i < J; i++) { let m = 0; for (let d = -r; d <= r; d++) m = Math.max(m, A[wrap(i + d)]); M[i] = m; } for (let i = 0; i < J; i++) { let a = 0; for (let d = -r; d <= r; d++) a += M[wrap(i + d)]; O[i] = a / (2 * r + 1); } return O; };
    const FX = [ease(WD[0]), ease(WD[1])], LM = [new Float32Array(J), new Float32Array(J)];
    for (let i = 0; i < J; i++) { const q = i * NS; for (const si of [0, 1]) { let x = FX[si][i]; for (; x < 470; x += 8) { P(q, (si ? 1 : -1) * x, 0, _cq); const jn = nearJ(_cq.x, _cq.z), dn = Math.hypot(C.X[jn] - _cq.x, C.Z[jn] - _cq.z); if (dn < x * 0.85 - 8) break;   /* another stretch of the course (or the far side of a tight bend) is nearer than this one: the seam */ } LM[si][i] = x - 6; } }
    for (const A of LM) { const B = A.slice(); for (let i = 0; i < J; i++) { let m = 1e9; for (let d = -6; d <= 6; d++) m = Math.min(m, B[wrap(i + d)]); A[i] = m; } }
    const look = (A, q) => { const f = qm(q) / NS, i = Math.floor(f), t = f - i; return A[wrap(i)] * (1 - t) + A[wrap(i + 1)] * t; };
    const fx = (si, q) => look(FX[si], q), lm = (si, q) => look(LM[si], q);
    const Lc = (k, si, q) => k === 0 ? fx(si, q) + 9.5 : fx(si, q) + 82 + 72 * (k - 1), Hw = k => k === 0 ? 6.5 : 6;
    const okL = (k, si, q) => k === 0 ? lm(si, q) > fx(si, q) + 16 : lm(si, q) > Lc(k, si, q) + 6;
    const okRun = (k, si, a, b) => { for (let q = a; q <= b; q += 6) if (!okL(k, si, q)) return false; return okL(k, si, b); };
    // cross streets every ~80 m; the two avenues at the boulevard's ends are cross streets too
    const SC = []; for (let q = 40; q < C.L - 30; q += 80) SC.push(q); for (const a of R.avenueS || []) { let bi = 0; SC.forEach((q, i) => { if (Math.abs(q - a) < Math.abs(SC[bi] - a)) bi = i; }); if (Math.abs(SC[bi] - a) < 45) SC[bi] = a; }
    SC.sort((a, b) => a - b); const NC = SC.length;
    const Kof = (c, si) => { const q = SC[c]; if (!okL(0, si, q)) return -1; let k = 0; while (k < 6 && okL(k + 1, si, q)) k++; return k; };
    const KK = [SC.map((q, c) => Kof(c, 0)), SC.map((q, c) => Kof(c, 1))];
    // no cross street runs on past the last parallel street it meets: each is cut back to the furthest line that carries on from it, one way or the other
    { const conn = (si, c) => { const c2 = c + 1 < NC ? c + 1 : 0, q = SC[c], q2 = c + 1 < NC ? SC[c + 1] : SC[0] + C.L; let k = 0; while (k < Math.min(KK[si][c], KK[si][c2]) && okRun(k + 1, si, q + 6, q2 - 6)) k++; return k; };
      for (let it = 0; it < 3; it++) for (const si of [0, 1]) { const cn = SC.map((q, c) => conn(si, c)); for (let c = 0; c < NC; c++) if (KK[si][c] > 0) KK[si][c] = Math.min(KK[si][c], Math.max(cn[c], cn[(c - 1 + NC) % NC])); } }
    // ---- geometry, merged per material: strips along the course (u along, v across 0..1) and across it
    const buf = new Map(), add = (key, mat, pos, uv, idx) => { if (!buf.has(key)) buf.set(key, {mat, P:[], U:[], I:[]}); const b = buf.get(key), o = b.P.length / 3; b.P.push(...pos); b.U.push(...uv); for (const i of idx) b.I.push(i + o); };
    const bandS = (key, mat, si, q0, q1, xa, xb, y, ut = 16) => { const sd = si ? 1 : -1, pos = [], uv = [], idx = []; let n = 0; const st = Math.max(1, Math.ceil((q1 - q0) / 3));
      for (let i = 0; i <= st; i++) { const q = q0 + (q1 - q0) * i / st; for (const [x, v] of [[xa(q), 0], [xb(q), 1]]) { P(qm(q), sd * x, y, _cq); pos.push(_cq.x, _cq.y, _cq.z); uv.push(q / ut, v); } if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; } add(key, mat, pos, uv, idx); };
    // x0, x1: a number, or a function of the position along the course, so each edge meets the strips along the course exactly where they are
    const bandX = (key, mat, si, q, hw, x0, x1, y, ut = 16) => { const sd = si ? 1 : -1, pos = [], uv = [], idx = []; let n = 0; const X0 = typeof x0 === 'function' ? x0 : () => x0, X1 = typeof x1 === 'function' ? x1 : () => x1, st = Math.max(1, Math.ceil((X1(q) - X0(q)) / 3));
      for (let i = 0; i <= st; i++) { for (const [dq, v] of [[-hw, 0], [hw, 1]]) { const a = X0(q + dq), x = a + (X1(q + dq) - a) * i / st; P(qm(q + dq), sd * x, y, _cq); pos.push(_cq.x, _cq.y, _cq.z); uv.push(x / ut, v); } if (i) idx.push(n - 2, n - 1, n, n - 1, n + 1, n); n += 2; } add(key, mat, pos, uv, idx); };
    const off = (u) => ({polygonOffset:true, polygonOffsetFactor:1, polygonOffsetUnits:u, side:THREE.DoubleSide});
    const stT = DX.stT || (DX.stT = (() => { const t = canvasTex(256, 192, (g, w, h) => { g.fillStyle = '#4a4c50'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(0, 6, w, 3); g.fillRect(0, h - 9, w, 3);
        g.fillStyle = '#e8c020'; g.fillRect(0, h / 2 - 5, w, 3); g.fillRect(0, h / 2 + 2, w, 3); g.fillStyle = 'rgba(245,245,240,.85)'; for (const y of [h * 0.25, h * 0.75]) for (let x = 0; x < w; x += 128) g.fillRect(x, y - 1, 64, 3); }); t.wrapS = THREE.RepeatWrapping; return t; })());
    const M = {front:stdMat(Object.assign({map:edgeRoadT(false, true), roughness:0.9}, off(20))), street:stdMat(Object.assign({map:stT, roughness:0.9}, off(20))), junc:stdMat(Object.assign({color:0x4a4c50, roughness:0.9}, off(14))),
      lawn:stdMat(Object.assign({map:MAT.grassT, roughness:0.95}, off(26))), lot:stdMat(Object.assign({color:0x55575b, roughness:0.9}, off(26))), walk:stdMat(Object.assign({map:MAT.paveT, color:0xdedad0, roughness:0.9}, off(22))), plaza:stdMat(Object.assign({map:MAT.paveT, color:0xd2cdc2, roughness:0.9}, off(28))), verge:stdMat(Object.assign({map:MAT.grassT, roughness:0.95}, off(30)))}; M.fillet = stdMat(Object.assign({map:MAT.paveT, color:0xdedad0, roughness:0.9}, off(10)));
    const closed = Math.hypot(C.X[0] - C.X[C.N - 1], C.Z[0] - C.Z[C.N - 1]) < 40, KEEP = [[], []], LOOP = [false, false], inKeep = (si, q0, q1) => q1 > C.L ? LOOP[si] && inKeep(si, q0, C.L) && inKeep(si, 0, q1 - C.L) : KEEP[si].some(([a, b]) => a <= q0 + 0.5 && q1 <= b + 0.5), hedges = [], CAP = new Set(), trees = [], zeb = [], lines = [], poles = [], arms = [], heads = [], lit = [[], [], []], lampP = [], lampA = [], lampH = [], basins = [], water = [], planters = [], benches = [], parked = R.cityParked || [];
    for (const si of [0, 1]) { const sd = si ? 1 : -1;
      // frontage: every run where it fits, and a planted verge between it and the district's own ground
      const runs = []; { let a0 = null; for (let q = 0; q <= C.L + 3; q += 3) { const ok = q <= C.L && okL(0, si, q); if (ok && a0 === null) a0 = q; if ((!ok || q > C.L) && a0 !== null) { const b0 = Math.min(q - 3, C.L); if (b0 - a0 > 20) runs.push([a0, b0]); a0 = null; } } }
      // a frontage run never just stops: it begins and ends at a street that leaves it (an L corner), closed by a kerb and a hedge; unless it carries on round the loop's closure
      const loopOn = closed && runs.length && runs[0][0] === 0 && runs[runs.length - 1][1] === C.L; LOOP[si] = loopOn;
      for (let [a, b] of runs) { const nd = SC.filter((q2, c) => KK[si][c] >= 1 && q2 >= a + 6 && q2 <= b - 6); if (!nd.length) continue;
        const capA = !(a === 0 && loopOn), capB = !(b === C.L && loopOn); if (capA) a = nd[0] - 6; if (capB) b = nd[nd.length - 1] + 6; KEEP[si].push([a, b]);
        for (const [q2, sg, on] of [[a, -1, capA], [b, 1, capB]]) if (on) { bandX('walk', M.walk, si, q2 + sg * 1.5, 1.5, t => fx(si, t) - 0.5, t => fx(si, t) + 19, 0.016, 4); hedges.push([qm(q2 + sg * 4), sd * (fx(si, q2) + 9.3), 0.55, 19.6, 1.1, 1.3]); }
        { const fa = capA ? a + 12 : a, fb = capB ? b - 12 : b; if (fb > fa) bandS('front', M.front, si, fa, fb, q2 => fx(si, q2), q2 => fx(si, q2) + 16, 0.02);   /* at an L corner the lane markings stop: plain asphalt where the frontage turns into the cross street */
          for (const [u0, u1, on, qn] of [[a, a + 12, capA, a + 6], [b - 12, b, capB, b - 6]]) if (on) { bandS('junc', M.junc, si, u0, u1, q2 => fx(si, q2), q2 => fx(si, q2) + 16, 0.02); CAP.add(si + ':' + qn);
            /* the kerb rounds the corner: a pavement fillet whose edge is an arc about the inner corner, tangent to the frontage's kerb line */
            { const dir = u0 === a ? 1 : -1, oc = dir > 0 ? a : b, ic = oc + dir * 12, pts = [[oc, 0], [ic, 0]]; for (let i = 0; i <= 10; i++) { const ph = Math.asin(12 / 13) * i / 10; pts.push([ic - dir * 13 * Math.sin(ph), 16 - 13 * Math.cos(ph)]); }
              const pos = [], uv = [], idx = []; for (const [qq, xo] of pts) { P(qm(qq), sd * (fx(si, qq) + xo), 0.025, _cq); pos.push(_cq.x, _cq.y, _cq.z); uv.push(qq / 4, xo / 4); } for (let i = 1; i < pts.length - 1; i++) idx.push(0, i, i + 1); add('fillet', M.fillet, pos, uv, idx); } } { const cuts = SC.filter((q2, c) => KK[si][c] >= 1 && q2 > a && q2 < b); let w0 = a; for (const q2 of cuts.concat([b + 6])) { const w1 = Math.min(b, q2 - 6); if (w1 - w0 > 2) bandS('walk', M.walk, si, w0, w1, t => fx(si, t) + 16, t => fx(si, t) + 19, 0.016, 4); w0 = q2 + 6; } }   /* the outer pavement stops at every street that leaves the frontage */
            bandS('verge', M.verge, si, a, b, q2 => look(WD[si], q2), q2 => Math.max(look(WD[si], q2), fx(si, q2) - 0.2), 0.012, 10);
            for (let t = a + 4; t < b - 4; t += 11) { const g = fx(si, t) - look(WD[si], t); if (g > 6) { P(t, sd * (fx(si, t) - g / 2), 0, _cq); trees.push([_cq.x, 0, _cq.z, rand(7, 9), rand(2, 2.6)]); } }
            for (let t = a + 10; t < b - 10; t += 36) { const x = fx(si, t) + 16.6; lampP.push([t, sd * x, 3.6, 0.12, 7.2, 0.12]); lampA.push([t, sd * (x - 0.7), 7.15, 1.4, 0.1, 0.1]); lampH.push([t, sd * (x - 1.4), 7.05, 0.6, 0.14, 0.36]); } } }
      for (let c = 0; c < NC; c++) { const K = KK[si][c], q = SC[c]; if (K < 0) continue;
        // the cross street, segment by segment between junctions, a zebra at its mouth on the frontage
        for (let k = 1; k <= K; k++) { const X0 = t => k === 1 ? fx(si, t) + 16 : Lc(k - 1, si, t) + 6, X1 = t => Lc(k, si, t) - 6, x0 = X0(q), x1 = X1(q); if (k === 1) { bandX('junc', M.junc, si, q, 6, X0, t => X0(t) + 7, 0.02); bandX('street', M.street, si, q, 6, t => X0(t) + 7, X1, 0.02); } else bandX('street', M.street, si, q, 6, X0, X1, 0.02);   /* plain asphalt under the zebra at the mouth: the centre line starts after it */ for (const sg of [-1, 1]) bandX('walk', M.walk, si, q + sg * 7.5, 1.5, t => X0(t) + (k === 1 ? 3 : 0), X1, 0.016, 4);
          for (const sg of [-1, 1]) for (let x = x0 + 6; x < x1 - 5; x += 12) trees.push([...(P(q + sg * 7.8, sd * x, 0, _cq), [_cq.x, 0, _cq.z]), rand(6.5, 8.5), rand(1.9, 2.4)]);
          bandS('junc', M.junc, si, q - 6, q + 6, t => Lc(k, si, t) - 6, t => Lc(k, si, t) + 6, 0.03); }
        if (K >= 1) for (let y = -5; y <= 5; y += 1.05) zeb.push([q + y, sd * (fx(si, q + y) + 20.6), 0.045, 2.6, 0.02, 0.5]);
        if (K >= 1 && !CAP.has(si + ':' + q)) for (const sg of [-1, 1]) { const pq = q + sg * 7.6, px = sd * (fx(si, q) + 16.8); poles.push([pq, px, 2.6, 0.14, 5.2, 0.14]); arms.push([pq, sd * (fx(si, q) + 13.6), 5.1, 6.4, 0.12, 0.12]); const hx = sd * (fx(si, q) + 11 - sg * 0); heads.push([pq, hx, 4.5, 0.34, 1.05, 0.36]); [0, 1, 2].forEach(i => lit[i].push([pq - sg * 0.2, hx, 4.84 - i * 0.33, 0.22, 0.22, 0.06])); }
        // parallel streets to the next cross street, and the blocks between
        const c2 = c + 1 < NC ? c + 1 : 0, q2 = c + 1 < NC ? SC[c + 1] : SC[0] + C.L, K2 = KK[si][c2];
        for (let k = 1; k <= Math.min(K, K2); k++) { if (!okRun(k, si, q + 6, q2 - 6)) break; for (const [u0, u1, ky] of [[q + 6, q + 10.5, 'junc'], [q + 10.5, q2 - 10.5, 'street'], [q2 - 10.5, q2 - 6, 'junc']]) bandS(ky, M[ky], si, u0, u1, t => Lc(k, si, t) - 6, t => Lc(k, si, t) + 6, 0.02);   /* the zebras at each end lie on plain asphalt */ for (const sg of [-1, 1]) bandS('walk', M.walk, si, q + 9, q2 - 9, t => Lc(k, si, t) + (sg > 0 ? 6 : -9), t => Lc(k, si, t) + (sg > 0 ? 9 : -6), 0.016, 4);
          for (let t = q + 14; t < q2 - 12; t += 12) for (const sg of [-1, 1]) { P(qm(t), sd * (Lc(k, si, t) + sg * 7.8), 0, _cq); trees.push([_cq.x, 0, _cq.z, rand(6.5, 8.5), rand(1.9, 2.4)]); }
          for (const [qq, sg] of [[q + 6, 1], [q2 - 6, -1]]) for (let x = -5; x <= 5; x += 1.05) zeb.push([qm(qq + sg * 1.8), sd * (Lc(k, si, qq) + x), 0.045, 0.5, 0.02, 2.6]);
          block(si, q + 6, q2 - 6, t => k === 1 ? fx(si, t) + 16 : Lc(k - 1, si, t) + 6, t => Lc(k, si, t) - 6, k); }
        // beyond the last street, to the seam: one more row of blocks, closed by the seam
        { let k = Math.min(K, K2); while (k >= 1 && !okRun(k, si, q + 6, q2 - 6)) k--; if (k >= 0 && okRun(k, si, q + 6, q2 - 6) && (k > 0 || inKeep(si, q, q2))) { const inner = t => k === 0 ? fx(si, t) + 16 : Lc(k, si, t) + 6, ok2 = t => lm(si, t) - inner(t) > 30; if (ok2(q + 6) && ok2(q2 - 6) && ok2((q + q2) / 2)) { block(si, q + 6, q2 - 6, inner, t => Math.min(lm(si, t), inner(t) + 64), k + 1);
              // what is left up to the seam with the next part of the city: a green belt, lawn and trees
              const b0 = t => inner(t) + 64, b1 = t => lm(si, t) - 2; if (b1(q) - b0(q) > 12 || b1(q2) - b0(q2) > 12) { bandS('lawn', M.lawn, si, q - 6, q2 + 6, t => Math.min(b0(t), b1(t)), b1, 0.01, 10);
                for (let t = q; t < q2; t += 9) for (let x = 0; x < 200; x += 10) { const xx = b0(t) + 5 + x; if (xx > b1(t) - 4) break; if (Math.random() < 0.45) { P(qm(t + rand(-3, 3)), sd * xx, 0, _cq); trees.push([_cq.x, 0.01, _cq.z, rand(7, 10), rand(2, 2.8)]); } } } } } } } }
    // ---- a block: ground and what stands on it
    function block(si, q0, q1, xa, xb, k) { let low = false; const sd = si ? 1 : -1, qc = (q0 + q1) / 2, xc = (xa(qc) + xb(qc)) / 2, bw = xb(qc) - xa(qc), bl = q1 - q0; if (bw < 24 || bl < 24) return; P(qm(qc), sd * xc, 0, _cq); const cx = _cq.x, cz = _cq.z, yaw = headAt(qm(qc));
      for (const t of [q0 + 4, q1 - 4]) for (let x = 6; x < bw - 4; x += 12) { P(qm(t), sd * (xa(t) + x), 0, _cq); if (Math.random() < 0.6) trees.push([_cq.x, 0, _cq.z, rand(6.5, 8.5), rand(1.9, 2.4)]); }
      { const A = P(START_S + 260, -120, 0, V()), B = P(START_S + 40, -30, 0, V()), ab = B.clone().sub(A), p = V(cx, 0, cz), t = cl(p.clone().sub(A).dot(ab) / ab.lengthSq(), 0, 1); if (p.distanceTo(A.addScaledVector(ab, t)) < 60 || nearRail(cx, cz, 40)) low = true; }   /* under the opening shot's path or the railway: only low things */
      const r = low ? 0.5 + Math.random() * 0.5 : Math.random(), TK = ['glass', 'round', 'tech', 'res', 'res', 'office', 'office', 'brick'];
      if (!low && r < (k === 1 ? 0.5 : 0.72) || (r >= 0.84 && r < 0.92)) bandS('plaza', M.plaza, si, q0 + 3, q1 - 3, t => xa(t) + 3, t => xb(t) - 3, 0.008, 6);
      if (!low && r < (k === 1 ? 0.5 : 0.72)) { const kind = k === 1 ? pick(['res', 'office', 'res', 'brick', 'tech']) : pick(TK), h = kind === 'glass' ? rand(75, 170) : kind === 'round' ? rand(60, 130) : kind === 'tech' ? rand(45, 110) : kind === 'res' ? rand(45, 100) : kind === 'office' ? rand(30, 80) : rand(14, 30);
        if (kind === 'res' && bl > 50) { for (const sg of [-1, 1]) { P(qm(qc + sg * (bl / 2 - 10)), sd * xc, 0, _cq); building('far', _cq.x, _cq.z, yaw, kind, Math.min(bw - 10, 36), 12, h * (sg > 0 ? 1 : rand(0.75, 1)), {tint:0xffffff}); } }
        else { if ((kind === 'glass' || kind === 'tech' || kind === 'round') && Math.random() < 0.55) building('far', cx, cz, yaw, 'office', bw - 6, bl - 6, rand(8, 12), {tint:0xf0ece4}); const w = kind === 'round' ? Math.min(bw, bl) * 0.55 : Math.min(bw - 12, 34), d = kind === 'round' ? w : Math.min(bl - 12, 34); building('far', cx, cz, yaw, kind, w, d, h, {tint:0xffffff}); } return; }
      if (r < 0.84) { bandS('lawn', M.lawn, si, q0 + 3, q1 - 3, t => xa(t) + 3, t => xb(t) - 3, 0.01, 10); for (let n = 0; n < Math.round(bw * bl / 160); n++) { P(qm(qc + rand(-bl / 2 + 6, bl / 2 - 6)), sd * (xc + rand(-bw / 2 + 6, bw / 2 - 6)), 0, _cq); trees.push([_cq.x, 0.01, _cq.z, rand(7, 10), rand(2, 2.9)]); }
        for (let n = 0; n < 4; n++) benches.push([qm(qc + (n - 1.5) * 6), sd * xc, 0.3, 1.8, 0.45, 0.6]); return; }
      if (r < 0.92) { basins.push([qm(qc), sd * xc, 0.3, 5.2, 0.6, 5.2]); water.push([qm(qc), sd * xc, 0.52, 4.7, 0.05, 4.7]); for (let a2 = 0; a2 < 8; a2++) { const dq = Math.cos(a2 * 0.785) * 13, dx = Math.sin(a2 * 0.785) * 13; planters.push([qm(qc + dq), sd * (xc + dx), 0.25, 1.6, 0.5, 1.6]); P(qm(qc + dq), sd * (xc + dx), 0, _cq); trees.push([_cq.x, 0.5, _cq.z, rand(6, 7.5), rand(1.6, 2)]); } return; }
      bandS('lot', M.lot, si, q0 + 3, q1 - 3, t => xa(t) + 3, t => xb(t) - 3, 0.01, 10);
      for (const xr of [6, 13.5, 18.5, 26, 31]) if (xr < bw - 6) for (let t = q0 + 6; t < q1 - 6; t += 2.6) { lines.push([qm(t - 1.3), sd * (xa(t) + xr), 0.03, 5, 0.02, 0.12]); if (Math.random() < 0.38 && parked.length < 420) { P(qm(t), sd * (xa(t) + xr), 0, _cq); const h2 = headAt(qm(t)); parked.push([_cq.x, _cq.z, Math.atan2(-Math.cos(h2), Math.sin(h2)) + (Math.random() < 0.5 ? Math.PI : 0)]); } } }
    // ---- build it
    for (const {mat, P:Pp, U, I} of buf.values()) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); }
    inst(CG.box, new THREE.MeshBasicMaterial(Object.assign({color:0xe8e8e0}, off(8))), zeb); inst(CG.box, new THREE.MeshBasicMaterial(Object.assign({color:0xf0f0ea}, off(8))), lines);
    const steel = toon(0x3a3e44, {metalness:0.55, roughness:0.4}); inst(CG.box, steel, poles.concat(arms, lampP, lampA), true); inst(CG.box, toon(0x1c1e20), heads); inst(CG.box, new THREE.MeshBasicMaterial({color:0xfff2d0}), lampH);
    [0xff3020, 0xffb020, 0x30e070].forEach((c, ci) => { const m = new THREE.MeshBasicMaterial({color:c, toneMapped:false}); inst(CG.box, m, lit[ci]); R.anim.push((dt, t) => { const ph = (t % 24) / 24; m.color.setHex(ci === 0 ? (ph < 0.5 ? c : 0x401010) : ci === 1 ? ((ph > 0.45 && ph < 0.5) || ph > 0.95 ? c : 0x403010) : (ph >= 0.5 && ph < 0.95 ? c : 0x104020)); }); });
    inst(new THREE.CylinderGeometry(1, 1, 1, 28), stdMat({color:0xd8d2c4, roughness:0.7}), basins, true); inst(new THREE.CylinderGeometry(1, 1, 1, 28), stdMat({color:0x4a8ab0, roughness:0.1, metalness:0.3}), water);
    inst(new THREE.CylinderGeometry(1, 1, 1, 16), stdMat({color:0xbcb6aa, roughness:0.8}), planters, true); inst(CG.box, toon(0xa27c54, {roughness:0.8}), benches, true); if (hedges.length) inst(CG.box, VEG.leaf(0x4a7a34), hedges, true);
    treesW(trees); R.cityParked = parked; R._roadM = scene.children.filter(m => m.isMesh && (m.material === M.front || m.material === M.street || m.material === M.junc));
    // the avenues' traffic runs out to the end of their cross streets
    R.axe = (R.avenueS || []).map(a => { const c = SC.indexOf(a); return [0, 1].map(si => c < 0 ? 0 : KK[si][c] >= 1 ? Lc(KK[si][c], si, a) : KK[si][c] === 0 && inKeep(si, a - 1, a + 1) ? fx(si, a) + 9.5 : 0); });
    // ---- the traffic: nodes are the junctions (frontage = line 0), edges the streets between them
    const node = new Map(), key = (si, c, k) => si + ':' + c + ':' + k, N = (si, c, k) => { const kk = key(si, c, k); if (!node.has(kk)) node.set(kk, {si, c, k, nb:[]}); return node.get(kk); };
    for (const si of [0, 1]) for (let c = 0; c < NC; c++) { const K = KK[si][c]; if (K < 0) continue; const c2 = (c + 1) % NC, q = SC[c], q2 = c + 1 < NC ? SC[c + 1] : SC[0] + C.L, K2 = KK[si][c2];
      for (let k = 0; k <= Math.min(K, K2); k++) if (okRun(k, si, q, q2) && (k > 0 || inKeep(si, q, q2))) { const a = N(si, c, k), b = N(si, c2, k); a.nb.push(b); b.nb.push(a); }
      for (let k = 0; k < K; k++) { const a = N(si, c, k), b = N(si, c, k + 1); a.nb.push(b); b.nb.push(a); } }
    const nodes = [...node.values()].filter(n => n.nb.length); if (!nodes.length) return;
    const qOf = (n, ref) => { let q = SC[n.c]; if (ref !== undefined) { while (q - ref > C.L / 2) q -= C.L; while (ref - q > C.L / 2) q += C.L; } return q; };
    const posOn = (c, f, out) => { const a = c.a, b = c.b, sd = a.si ? 1 : -1, oo = c.off;
      if (a.k === b.k) { const qa = qOf(a), qb = qOf(b, qa), q = qa + (qb - qa) * f, dir = Math.sign(qb - qa) || 1; return P(qm(q), sd * Lc(a.k, a.si, q) + dir * oo, 0.03, out); }
      const q = SC[a.c], xa = Lc(a.k, a.si, q), xb = Lc(b.k, b.si, q), m = xa + (xb - xa) * f, dirX = Math.sign(sd * (xb - xa)) || 1; return P(qm(q - dirX * oo), sd * m, 0.03, out); };
    const cars = []; for (let i = 0; i < Math.min(130, nodes.length * 1.2); i++) { const a = pick(nodes), b = pick(a.nb), outer = Math.random() < 0.4; cars.push({a, b, f:Math.random(), off:outer ? 4.6 : 1.7, v:outer ? rand(8, 10) : rand(10.5, 13.5), bus:outer && Math.random() < 0.15, yaw:null}); }
    const lenOf = c => { const p0 = posOn(c, 0, V()), p1 = posOn(c, 1, V()); return Math.max(8, p0.distanceTo(p1)); };
    cars.forEach(c => c.len = lenOf(c));
    netCars(cars, parked, (c, dt) => { c.f += c.v * dt / c.len; while (c.f >= 1) { c.f -= 1; const opts = c.b.nb.filter(n => n !== c.a), nb = opts.length ? (Math.random() < 0.5 && opts.find(n => n.k === c.b.k && c.a.k === c.b.k)) || pick(opts) : c.a; c.a = c.b; c.b = nb; c.len = lenOf(c); }
      const p = posOn(c, c.f, _cq), x = p.x, z = p.z, p2 = posOn(c, Math.min(1, c.f + 0.6 / c.len), V()); let want = Math.atan2(p2.x - x, p2.z - z); if (c.f + 0.6 / c.len > 1) want = c.yaw === null ? want : c.yaw;
      if (c.yaw === null) c.yaw = want; let d = want - c.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); c.yaw += d * Math.min(1, dt * 7); return [x, z, c.yaw]; }); }
  // the light cars of the city (instanced: a few draw calls for all of them), moving or parked
  function netCars(cars, parked, move) {
    // the game's own cars (the light, batched versions of its sedan, SUV, pickup and EV, and its city bus), each part one instanced draw call,
    // the paint tinted per car; parked cars far out in the city (beyond 220 m of the course) are left out: from the air the lots still read by their lines
    const near = p => { let b = 1e18; for (let j = 0; j < C.N; j += 6) { const d = (C.X[j] - p[0]) ** 2 + (C.Z[j] - p[1]) ** 2; if (d < b) b = d; } return b < 220 * 220; };
    parked = shuffle(parked.filter(near)).slice(0, 150);
    const COLS = [0xf2f2f2, 0xf2f2f2, 0xeeeeee, 0x16181a, 0x16181a, 0xa8acb0, 0xc4c8cc, 0x6a6e74, 0x9a1c22, 0x1d3f7a, 0x2a5a8a, 0xb89a6a];
    const TY = ['sedan', 'sedan', 'suv', 'suv', 'ev', 'pickup'], all = [];
    for (const p of parked) all.push({type:pick(TY), col:Math.random() < 0.06 ? 0x2fb84a : pick(COLS), fixed:p});
    for (const c of cars) all.push({type:c.bus ? 'bus' : pick(TY), col:c.bus ? 0x2a7ad0 : Math.random() < 0.06 ? 0x2fb84a : pick(COLS), c});
    const kinds = {}; for (const a of all) { const K = kinds[a.type] || (kinds[a.type] = {list:[]}); a.idx = K.list.length; K.list.push(a); }
    for (const t in kinds) { const K = kinds[t], v = makeVehicle(t, 0xffffff, t === 'bus' ? {lod:1, proc:true, sign:'NANHU PARK'} : {lod:1, proc:true}); v.g.updateMatrixWorld(true); K.parts = [];
      v.g.traverse(o => { if (!o.isMesh || !o.visible) return; const im = new THREE.InstancedMesh(o.geometry, o.material, K.list.length); im.frustumCulled = false; im.receiveShadow = true; im.castShadow = false; im.renderOrder = o.renderOrder; scene.add(im);
        const tint = o.userData.tint !== undefined; if (tint) { const col = new THREE.Color(); K.list.forEach((a, i) => im.setColorAt(i, col.copy(lin(a.col)))); im.instanceColor.needsUpdate = true; } K.parts.push({im, local:o.matrixWorld.clone()}); }); }
    const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = V(), sc = V(1, 1, 1);
    const put = (a, x, z, yaw) => { e.set(0, yaw, 0); q.setFromEuler(e); M4.compose(pv.set(x, 0.03, z), q, sc); for (const pt of kinds[a.type].parts) pt.im.setMatrixAt(a.idx, M5.multiplyMatrices(M4, pt.local)); };
    for (const a of all) if (a.fixed) put(a, a.fixed[0], a.fixed[1], a.fixed[2]);
    const live = all.filter(a => a.c), parts = Object.values(kinds).flatMap(K => K.parts.map(p => p.im));
    const step = dt => { for (const a of live) { const [x, z, yaw] = move(a.c, dt); put(a, x, z, yaw); } for (const im of parts) im.instanceMatrix.needsUpdate = true; };
    step(0); for (const im of parts) im.instanceMatrix.needsUpdate = true; R.anim.push(dt => step(Math.min(dt, 0.1))); }
  // ---------------- the city around: towers of the new Tangshan (glass towers, residential slabs with balconies, offices with ribbon windows, brick mid-rises),
  // plant rooms on their roofs, podiums under some of them, all on a city floor of streets, courtyards and car parks
  function skyline() { const TINT = {glass:[0xffffff, 0xd8ecf0, 0xe0f0e4, 0xd4dcf0], round:[0xffffff, 0xd8ecf0, 0xe4eef8], tech:[0xffffff, 0xdcecf0], res:[0xffffff, 0xf4e8d8, 0xf2dcd6, 0xe4e8ec, 0xece4f0], office:[0xffffff, 0xf0e8dc, 0xe0e4e8], brick:[0xffffff, 0xe8d8d0, 0xd8d0c8]}, put = [];
    // the towers stand in the blocks of the street grid (64 m, streets on every multiple of 64 m: 44 m of land between the pavements), square to the streets;
    // one tower per block, or a pair of slabs; never on a district's grounds or its perimeter street, the lake's lawns, the energy fields, the rail line or the opening shot's path
    const used = new Set(), GS = 64;
    const clear = (x, z, m) => { let best = 1e9, bj = 0; for (let j = 0; j < C.N; j += 3) { const d = Math.hypot(C.X[j] - x, C.Z[j] - z); if (d < best) { best = d; bj = j; } }
      if (best < 430 + m) return false;   /* nearer in, the towers stand in the city's own blocks (cityNet) */
      for (const [f0, f1, WL, WR] of R.frames) if (bj > f0 - 30 && bj < f1 + 30 && best < Math.max(WL, WR) + 16 + 24 + m) return false;
      return true; };
    for (let i = 0; i < 2600 && put.length < 300; i++) { const s = rand(-100, C.L + 100), x = (Math.random() < 0.5 ? -1 : 1) * rand(100, 460); P(s, x, 0, _v);
      const bx = Math.floor(_v.x / GS), bz = Math.floor(_v.z / GS), key = bx + ',' + bz; if (used.has(key)) continue; used.add(key);
      const cxB = bx * GS + GS / 2, czB = bz * GS + GS / 2; if (!clear(cxB, czB, 0)) continue;
      if (nearRail(cxB, czB, 46)) continue;
      { const A = P(START_S + 260, -120, 0, V()), B = P(START_S + 40, -30, 0, V()), ab = B.clone().sub(A), q = _v.set(cxB, 0, czB), t = cl(q.clone().sub(A).dot(ab) / ab.lengthSq(), 0, 1); if (q.distanceTo(A.addScaledVector(ab, t)) < 60) continue; }
      const r = Math.random(), k = r < 0.16 ? 'glass' : r < 0.25 ? 'round' : r < 0.33 ? 'tech' : r < 0.62 ? 'res' : r < 0.86 ? 'office' : 'brick', yaw = Math.random() < 0.5 ? 0 : Math.PI / 2;
      const h = k === 'glass' ? rand(75, 170) : k === 'round' ? rand(60, 130) : k === 'tech' ? rand(45, 110) : k === 'res' ? rand(45, 100) : k === 'office' ? rand(30, 80) : rand(14, 30);
      put.push([cxB, czB, 30]); (R.towerCells || (R.towerCells = new Set())).add(key);
      if (k === 'res') { const w = rand(30, 38), d = rand(11, 13), h2 = h * rand(0.75, 1);   // two slabs on the long sides of the block, a garden between
        for (const sg of [-1, 1]) { const o = sg * (22 - d / 2 - 1.5), ox = yaw ? o : 0, oz = yaw ? 0 : o; building('far', cxB + ox, czB + oz, yaw, k, w, d, sg > 0 ? h : h2, {tint:pick(TINT[k])}); } continue; }
      const w = k === 'round' ? rand(24, 30) : rand(24, 34), d = k === 'round' ? w : Math.min(36, w * rand(0.8, 1.05));
      if ((k === 'glass' || k === 'tech' || k === 'round') && Math.random() < 0.55) building('far', cxB, czB, yaw, 'office', 42, 42, rand(8, 12), {tint:0xf0ece4});   // a podium filling the block
      building('far', cxB, czB, yaw, k, w, d, h, {tint:pick(TINT[k])}); }
    // the city floor, with the canal and the lake cut out of it (their water lies below the street)
    const gT = (DX.floorT || (DX.floorT = (() => { const t = MAT.grassT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })())).clone(); gT.needsUpdate = true; gT.repeat.set(1 / 10, 1 / 10);   /* the city stands in parkland: whatever no street or block covers is meadow */ const cx = (C.X[0] + C.X[C.L]) / 2, cz = (C.Z[0] + C.Z[C.L]) / 2;
    const sh = new THREE.Shape([[cx - 2100, -cz - 2100], [cx + 2100, -cz - 2100], [cx + 2100, -cz + 2100], [cx - 2100, -cz + 2100]].map(([x, y]) => new THREE.Vector2(x, y)));
    for (const [s0, s1, hw] of [[C.zr[2][0] - 10, C.zr[2][1] + 30, 9.4], [C.zr[7][0] - 20, C.FIN + 30, 40.5]]) { const L2 = [], R2 = []; for (let q = s0; q <= s1 + 0.01; q += 3) { P(q, -hw, 0, _v); L2.push(new THREE.Vector2(_v.x, -_v.z)); P(q, hw, 0, _v); R2.push(new THREE.Vector2(_v.x, -_v.z)); } sh.holes.push(new THREE.Path(L2.concat(R2.reverse()))); }
    const base = new THREE.Mesh(new THREE.ShapeGeometry(sh).rotateX(-Math.PI / 2), stdMat({map:gT, color:0xb4c49a, roughness:0.95, polygonOffset:true, polygonOffsetFactor:2, polygonOffsetUnits:40})); base.position.y = -0.1; base.receiveShadow = true; scene.add(base); }
  // ---------------- race gates at the entry of each district: two lit pylons, a beam with the district's name (in Chinese and in the player's language)
  function gates() { const Z = TX('zones'), zh = I18N.zh && I18N.zh.drone && I18N.zh.drone.zones, led = new THREE.MeshBasicMaterial({color:0x40e0ff, toneMapped:false}), frame = stdMat({color:0x22303e, metalness:0.7, roughness:0.35});
    for (const z of [2, 4, 5, 6, 7]) { const s = C.zr[z][0] + (z === 2 ? 6 : 0), W = wAt(s) + 1.6, lo = z === 7 ? PWL - 0.3 : 0, hi = ceilAt(s) + 1.2, H2 = hi - lo, g = new THREE.Group(); place(g, s, 0, 0);
      for (const sd of [-1, 1]) { const p = mesh(CG.box, frame, g, sd * W, lo + H2 / 2, 0); p.scale.set(1.0, H2, 1.0); const st = mesh(CG.box, led, g, sd * (W - 0.52), lo + H2 / 2, 0); st.scale.set(0.06, H2 - 0.6, 0.5); const ft = mesh(CG.box, frame, g, sd * W, lo + 0.3, 0); ft.scale.set(1.8, 0.6, 1.8); }
      const bm = mesh(CG.box, frame, g, 0, hi + 0.5, 0); bm.scale.set(2 * W + 1, 1.0, 1.0); const st = mesh(CG.box, led, g, 0, hi - 0.02, 0); st.scale.set(2 * W - 0.6, 0.06, 0.5);
      const label = (zh && lang !== 'zh' ? zh[z] + ' · ' : '') + Z[z].toUpperCase(), bw = Math.min(2 * W, 18), t = canvasTex(1024, 128, (q, w, h) => { q.fillStyle = '#0a1420'; q.fillRect(0, 0, w, h); q.strokeStyle = '#40e0ff'; q.lineWidth = 5; q.strokeRect(5, 5, w - 10, h - 10); q.fillStyle = '#ffffff'; q.font = 'bold 66px Oswald, "Noto Sans SC", sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(label, w / 2, h / 2 + 4, w - 50); });
      const bn = new THREE.Mesh(new THREE.PlaneGeometry(bw, bw / 8), new THREE.MeshBasicMaterial({map:t, side:THREE.DoubleSide, toneMapped:false})); bn.position.set(0, hi + 1.0 + bw / 16, 0); bn.rotation.y = Math.PI; g.add(bn); g.traverse(o => { if (o.isMesh) o.castShadow = false; }); }
    R.anim.push((dt, tt) => led.color.setHSL(0.52 + Math.sin(tt * 1.5) * 0.04, 0.9, 0.62)); }
  // ---------------- rings and power-up tokens
  function ring(s, x, y, gold, sc = 1) { const m = EFX.gate(!!gold); place(m, s, x, y); m.scale.setScalar(sc);
    R.rings.push({s, x, y, sc, r:(gold ? 1.7 : 2.1) * sc, gold, m, done:{}, flash:0, op0:m.material.opacity}); }
  function token(kind, s, x, y) { const [ic, col] = TOK[kind], g = new THREE.Group(); place(g, s, x, y);
    const {sp, ring} = EFX.pickup(kind, col, {high:true, scale:1.9}); ring.scale.setScalar(1.25); g.add(sp, ring);
    R.tokens.push({kind, s, x, y, y0:g.position.y, m:g, taken:false, back:0}); }
  function items() {
    // rings along the racing line: every 40 m or so, swinging side to side and up and down; the special ones (gold) sit where it is risky
    for (let s = 60; s < C.FIN - 10; s += 38) { const z = zoneAt(s); if (z === 3 || (s > C.ps[14] - 15 && s < C.ps[16] + 15)) continue; if (R.rings.some(g => Math.abs(g.s - s) < 14)) continue;
      const lo = floorAt(s) + 2.2, hi = ceilAt(s) - 2.2, y = cl(yAt(s) + Math.sin(s * 0.021) * 2.5, lo, hi), x = Math.sin(s * 0.017) * wAt(s) * 0.45; let ok = true; for (const o of R.obst) if (s > o.s0 - 2 && s < o.s1 + 2 && o.test({s, x, y}, 0, 1.5)) { ok = false; break; } if (ok) ring(s, x, y, false); }
    // tokens: a mix, often a little off the line so that taking one is a choice
    const T = [['boost', 0.08], ['battery', 0.14], ['shield', 0.2], ['magnet', 0.27], ['emp', 0.33], ['boost', 0.4], ['ghost', 0.47], ['battery', 0.53], ['emp', 0.6], ['boost', 0.66], ['shield', 0.72], ['magnet', 0.79], ['battery', 0.85], ['ghost', 0.9], ['boost', 0.95]];
    for (const [k, f] of T) { let s = C.FIN * f, x = (Math.random() < 0.5 ? -1 : 1) * wAt(s) * rand(0.25, 0.55), y = cl(yAt(s) + rand(-2, 3), floorAt(s) + 2, ceilAt(s) - 2);
      for (let tries = 0; tries < 6 && R.obst.some(o => s > o.s0 - 2 && s < o.s1 + 2 && o.test({s, x, y}, 0, 1.5)); tries++) { s += 7; y = cl(yAt(s), floorAt(s) + 2, ceilAt(s) - 2); x *= 0.5; } token(k, s, x, y); }
  }
  // ---------------- the tech of the new Tangshan: holographic air-quality boards, delivery drones crossing the corridor (hard), a maglev of light
  function techCity() {
    const holo = (s, x, y, w, h, title, sub, col) => { const t = canvasTex(512, 256, (q, W2, H2) => { q.clearRect(0, 0, W2, H2); q.strokeStyle = col; q.lineWidth = 6; q.strokeRect(6, 6, W2 - 12, H2 - 12); q.fillStyle = col.replace(')', ',.14)').replace('rgb', 'rgba'); q.fillRect(6, 6, W2 - 12, H2 - 12);
        q.fillStyle = '#ffffff'; q.font = 'bold 64px Oswald, "Noto Sans SC", sans-serif'; q.textAlign = 'center'; q.fillText(title, W2 / 2, 110); q.fillStyle = col; q.font = 'bold 40px Inter, "Noto Sans SC", sans-serif'; q.fillText(sub, W2 / 2, 180); for (let y = 0; y < H2; y += 4) { q.fillStyle = 'rgba(255,255,255,.05)'; q.fillRect(0, y, W2, 1); } });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({map:t, transparent:true, opacity:0.85, side:THREE.DoubleSide, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false})); place(m, s, x, y, x > 0 ? -0.5 : 0.5); const ph = Math.random() * 6; R.anim.push((dt, tt) => { m.material.opacity = 0.7 + Math.sin(tt * 3 + ph) * 0.12 + (Math.random() < 0.01 ? -0.4 : 0); });
      const base = mesh(CG.cyl, toon(0x2a2e34, {metalness:0.6}), scene, 0, 0, 0); base.scale.set(0.3, y - h / 2, 0.3); place(base, s, x, (y - h / 2) / 2); };
    const [c0, c1] = C.zr[2], [p0] = C.zr[7];
    holo(c0 + 60, 17, 11, 12, 6, TX('aqi') + ' 38', '😊 ' + TX('aqiGood'), 'rgb(80,255,160)'); holo(C.ps[13], -18, 16, 12, 6, '☀️ ⚡', TX('holoSolar'), 'rgb(255,210,60)');
    holo(C.ps[21], 20, 18, 12, 6, 'CO₂ ↓', TX('holoCo2'), 'rgb(80,200,255)'); holo(p0 + 80, -20, 12, 12, 6, TX('aqi') + ' 31', '🌳 ' + TX('aqiGood'), 'rgb(80,255,160)');
    // delivery drones crossing the corridor on their routes: an aerodynamic white body with the Lanyun stripe and a sensor dome, carbon arms, motors under
    // guarded two-blade propellers that really spin, skids, navigation lights (red to port, green to starboard, a white strobe astern), and a parcel
    // swinging on its tether; each faces its way and leans into it
    const white = stdMat({color:0xf4f6f8, roughness:0.22, metalness:0.15}), blueM = stdMat({color:0x1d6fd8, roughness:0.3, metalness:0.2}), darkG = stdMat({color:0x14181c, roughness:0.08, metalness:0.7}), motorM = stdMat({color:0x2a2e34, roughness:0.35, metalness:0.7}), capM = stdMat({color:0xc8ccd0, roughness:0.2, metalness:0.9});
    const carbT = canvasTex(64, 64, (q, w, h) => { for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { const g = ((x + y) / 8) % 2 ? 34 : 52; q.fillStyle = `rgb(${g},${g + 2},${g + 6})`; q.fillRect(x, y, 8, 8); q.fillStyle = 'rgba(255,255,255,.06)'; q.fillRect(x, y, 8, 2); } }); carbT.repeat.set(1, 6);
    const carbM = stdMat({map:carbT, roughness:0.3, metalness:0.4}), guardM = stdMat({color:0xe8ecef, roughness:0.3, metalness:0.1}), bladeM = stdMat({color:0x1c1f22, roughness:0.4}), blurM = new THREE.MeshBasicMaterial({color:0x9aa4ac, transparent:true, opacity:0.16, depthWrite:false, side:THREE.DoubleSide});
    const parcelT = canvasTex(256, 256, (q, w, h) => { q.fillStyle = '#c49a64'; q.fillRect(0, 0, w, h); noiseOverlay(q, w, h, 0.1, 2); q.fillStyle = 'rgba(232,218,180,.9)'; q.fillRect(w / 2 - 22, 0, 44, h); q.fillStyle = 'rgba(255,255,255,.18)'; q.fillRect(w / 2 - 22, 0, 6, h);
      q.fillStyle = '#ffffff'; q.fillRect(26, 150, 150, 84); q.fillStyle = '#1d6fd8'; q.fillRect(26, 150, 150, 26); q.fillStyle = '#ffffff'; q.font = 'bold 20px "Noto Sans SC", sans-serif'; q.textBaseline = 'middle'; q.fillText('蓝云快递', 36, 164); q.fillStyle = '#111'; for (let x = 34; x < 168; x += rand(2, 5)) q.fillRect(x, 186, rand(1, 3), 34);
      q.strokeStyle = 'rgba(60,40,20,.5)'; q.lineWidth = 3; q.beginPath(); q.moveTo(196, 60); q.lineTo(196, 24); q.moveTo(184, 36); q.lineTo(196, 22); q.lineTo(208, 36); q.stroke(); });
    const parcelM = stdMat({map:parcelT, roughness:0.85}), navR = new THREE.MeshBasicMaterial({color:0xff2a20, toneMapped:false}), navG = new THREE.MeshBasicMaterial({color:0x30ff70, toneMapped:false}), strobeM = new THREE.MeshBasicMaterial({color:0xffffff, toneMapped:false});
    const sph = new THREE.SphereGeometry(1, 20, 14), cylG = new THREE.CylinderGeometry(1, 1, 1, 16), bladeG = new THREE.BoxGeometry(1, 1, 1), guardG = new THREE.TorusGeometry(0.4, 0.022, 6, 28).rotateX(Math.PI / 2), discG = new THREE.CircleGeometry(0.37, 24).rotateX(-Math.PI / 2);
    const buildDrone = () => { const root = new THREE.Group(), yaw = new THREE.Group(), tilt = new THREE.Group(); root.add(yaw); yaw.add(tilt); yaw.rotation.y = -Math.PI / 2; const props = [];
      const body = mesh(sph, white, tilt, 0, 0, 0); body.scale.set(0.3, 0.14, 0.5); const top = mesh(sph, white, tilt, 0, 0.07, -0.04); top.scale.set(0.24, 0.12, 0.36);
      const band = mesh(sph, blueM, tilt, 0, 0.005, 0); band.scale.set(0.318, 0.05, 0.52); const dome = mesh(sph, darkG, tilt, 0, -0.02, 0.4); dome.scale.set(0.12, 0.09, 0.12); const lens = mesh(cylG, capM, tilt, 0, -0.04, 0.5); lens.rotation.x = Math.PI / 2; lens.scale.set(0.035, 0.02, 0.035);
      for (const [ax, az] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const ex = ax * 0.62, ez = az * 0.62, L = Math.hypot(ex, ez), arm = mesh(CG.box, carbM, tilt, ex / 2, 0.02, ez / 2); arm.scale.set(0.07, 0.045, L); arm.rotation.y = Math.atan2(ex, ez);
        const mo = mesh(cylG, motorM, tilt, ex, 0.06, ez); mo.scale.set(0.075, 0.11, 0.075); const cap = mesh(cylG, capM, tilt, ex, 0.125, ez); cap.scale.set(0.05, 0.02, 0.05);
        const gd = mesh(guardG, guardM, tilt, ex, 0.13, ez); for (const k of [0, 1, 2]) { const an = k * 2.1 + 0.6, st = mesh(CG.box, guardM, tilt, ex + Math.sin(an) * 0.2, 0.1, ez + Math.cos(an) * 0.2); st.scale.set(0.02, 0.02, 0.4); st.rotation.y = an; }
        const pr = new THREE.Group(); pr.position.set(ex, 0.145, ez); tilt.add(pr); const bl = mesh(bladeG, bladeM, pr, 0, 0, 0); bl.scale.set(0.72, 0.012, 0.06); bl.rotation.x = 0.12; mesh(discG, blurM, pr, 0, 0.004, 0).castShadow = false; props.push(pr);
        const nav = mesh(sph, az > 0 ? (ax < 0 ? navR : navG) : strobeM, tilt, ex * 1.12, 0.03, ez * 1.12); nav.scale.setScalar(0.035); if (az < 0) nav.userData.strobe = true; }
      for (const sx of [-0.2, 0.2]) { const sk = mesh(cylG, motorM, tilt, sx, -0.22, 0); sk.rotation.x = Math.PI / 2; sk.scale.set(0.014, 0.62, 0.014); for (const sz of [-0.18, 0.18]) { const lg = mesh(cylG, motorM, tilt, sx * 0.8, -0.13, sz); lg.scale.set(0.012, 0.18, 0.012); lg.rotation.z = -sx * 0.9; } }
      const teth = new THREE.Group(); teth.position.y = -0.12; tilt.add(teth); const cb = mesh(cylG, darkG, teth, 0, -0.28, 0); cb.scale.set(0.008, 0.56, 0.008); const hook = mesh(sph, capM, teth, 0, -0.57, 0); hook.scale.setScalar(0.03); const pk = mesh(CG.box, parcelM, teth, 0, -0.78, 0); pk.scale.set(0.42, 0.36, 0.42);
      root.traverse(o => { if (o.isMesh && o.material !== blurM && o.material !== navR && o.material !== navG && o.material !== strobeM) o.castShadow = true; });
      const strobes = []; root.traverse(o => { if (o.userData.strobe) strobes.push(o); }); return {root, tilt, props, teth, strobes}; };
    const lanes = [[c0 + 120, 10.5], [c0 + 260, 10], [C.ps[22] - 30, 9], [C.ps[24], 14], [p0 + 40, 8], [p0 + 160, 9], [p0 + 250, 7]];
    for (const [s, y] of lanes) { const W = wAt(s) + 6, sp = rand(5, 8), ph = Math.random() * 10, D = buildDrone(), d = D.root; d.scale.setScalar(1.5); scene.add(d); const xf = t => ((t * sp + ph * W) % (2 * W)) - W, yf = t => y + Math.sin(t * 2 + ph) * 0.3;
      R.anim.push((dt, t) => { place(d, s, xf(t), yf(t)); D.tilt.rotation.x = 0.14 + Math.sin(t * 1.7 + ph) * 0.02; D.tilt.rotation.z = Math.sin(t * 1.3 + ph) * 0.03; D.props.forEach((p, i) => p.rotation.y += dt * 60 * (i % 2 ? 1 : -1)); D.teth.rotation.x = -0.18 + Math.sin(t * 2.6 + ph) * 0.08; D.teth.rotation.z = Math.sin(t * 2.1 + ph) * 0.05; D.strobes.forEach(o => o.visible = ((t + ph) % 1.2) < 0.08); });
      obs({s0:s - 1.2, s1:s + 1.2, msg:TX('hitDelivery'), test:(r, t, p = 0) => Math.abs(r.s - s) < 1.3 + pad0 + p && Math.abs(r.x - xf(t)) < 1.4 + pad0 + p && r.y < yf(t) + 0.5 + pad0 + p && r.y > yf(t) - 1.9 - pad0 - p}); }
  }
  // people out on the canal's promenades: walking along the paving beyond the willows, each at their own pace, turning back at the ends;
  // only those near the camera are drawn and animated
  function canalWalkers() { const [a, b] = C.zr[2], s0 = a + 8, s1 = b + 18, KS = ['retiree', 'student', 'worker', 'uni', 'business', 'grandpa', 'grandma', 'crowd', 'artist', 'engineer', 'student', 'uni'], W = [];
    for (let i = 0; i < 22; i++) { const sd = i % 2 ? 1 : -1, kind = KS[i % KS.length], fem = kind === 'grandma' ? true : kind === 'grandpa' ? false : Math.random() < 0.5, o = outfit(kind, fem);
      o.skin = pick([SKINS[0], SKINS[1], SKINS[1], SKINS[2]]); if (!['retiree', 'grandpa', 'grandma'].includes(kind)) o.hair = pick([0x161210, 0x1a1612, 0x241c16]);
      try { const c = makeChar(o); scene.add(c.root); W.push({c, lane:sd * pick([16.7, 17.6, 18.5]), dir:Math.random() < 0.5 ? 1 : -1, v:kind === 'grandpa' || kind === 'grandma' || kind === 'retiree' ? rand(0.8, 1.0) : rand(1.1, 1.45), s:rand(s0, s1)}); } catch (e) { console.error('walker', e); } }
    R.anim.push(dt => { const cp = camera.position; for (const w of W) { w.s += w.dir * w.v * dt; if (w.s > s1) { w.s = s1; w.dir = -1; } else if (w.s < s0) { w.s = s0; w.dir = 1; }
      P(w.s, w.lane, 0.04, w.c.root.position); w.c.root.rotation.y = headAt(w.s) + (w.dir > 0 ? 0 : Math.PI); const on = w.c.root.position.distanceTo(cp) < 300; w.c.root.visible = on; if (on && dt > 0) try { animChar(w.c, dt, w.v, 'walk'); } catch (e) {} } }); }
  function buildWorld() { tex(); R.wet = [[C.zr[2][0] - 10, C.zr[2][1] + 30], [C.zr[7][0] - 20, C.FIN + 30]]; factoryHQ(); hutong(); canal(); shed(); stacks(); energy(); viaduct(); streets(); park(); skyline(); cityNet(); linkRoad(); stationOpen(); gates(); techCity(); items(); try { canalWalkers(); } catch (e) { console.error(e); } flushBuildings(); bakeTrees(); }

  return {play, update, _end:end, get active() { return !!R; }, get lastLin() { return lastLin; }, _R:() => R, _C:() => C, P};
})();
window.DRONERACE = DRONERACE;
