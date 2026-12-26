'use strict';
/* =====================================================================
   MAESTRO — the young conductor of the fanfare in the Paris finale (js/phases/paris.js).
   He stands on a small painted podium at the front corner of the band and beats every bar of the real score: the right hand draws the
   four-in-a-bar figure with the baton (down, in, out, up: it falls on the beat and rebounds), the left hand leads the phrase
   (mirrors, calls a section in, lifts a crescendo, shuts it off with a fist, listens), and the whole body goes along: knees, back, head,
   little jumps on the big refrains, a spin before the last one.
   ===================================================================== */
const MAESTRO = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
  const batonG = () => KIT.geo('ms_baton', b => { b.mat('paint', 0.35).turn([[0, -0.052], [0.009, -0.05], [0.0135, -0.036], [0.0125, -0.018], [0.0062, 0.004], [0.0036, 0.012]], 20, 0x7a3b1c).turn([[0.0036, 0.01], [0.003, 0.12], [0.0014, 0.385], [0, 0.39]], 12, 0xf6f1e4); return b.mat(); });
  // the podium: two octagonal steps, tricolour cloth round the riser, brass edge, a rubber mat
  const podiumG = () => KIT.geo('ms_podium', b => { const oct = (r, y0, y1, c) => b.cyl(r, r + 0.012, y1 - y0, 8, 0, (y0 + y1) / 2, 0, c, 0, PI / 8); b.mat('wood', 0.55); oct(0.82, 0, 0.14, 0x5a3219); oct(0.62, 0.14, 0.3, 0x6b3c1f); b.mat('metal', 0.3, 0.85).tor(0.6, 0.011, 0, 0.3, 0, 0xd8b048, PI / 2, 0, PI / 8, PI * 2, 8).tor(0.8, 0.011, 0, 0.14, 0, 0xd8b048, PI / 2, 0, PI / 8, PI * 2, 8); b.mat('wax', 0.9).cyl(0.53, 0.53, 0.008, 40, 0, 0.304, 0, 0x1b1d22); b.mat('cloth', 0.8); const C = [0x0b3f9a, 0xf4f2ec, 0xd0222e]; for (let i = 0; i < 24; i++) { const a0 = i / 24 * PI * 2, a1 = (i + 1) / 24 * PI * 2; b.sheet((u, v) => { const a = a0 + (a1 - a0) * u, r = 0.642 + 0.012 * Math.sin(u * PI); return [Math.sin(a) * r, 0.285 - v * (0.085 + 0.035 * Math.sin(u * PI)), Math.cos(a) * r]; }, 6, 3, C[i % 3], {two:true}); } return b.mat(); });
  const fr2 = x => x - Math.floor(x), SING = [[0.8, 0.1], [0.55, 0.5], [0.7, -0.6], [0.35, 0.7], [0.85, 0.1], [0.5, -0.8], [0.6, 0.4], [0.05, 0]];   // vowel by vowel: jaw, then wide or round
  // the beating hand, in arm lengths from its shoulder (outwards, up, forward): where each beat falls, and how high the hand rises before the next one. It falls like a weight and bounces, so every beat can be read
  const FALL = [[0.06, -0.34, 0.64], [-0.17, -0.27, 0.62], [0.44, -0.24, 0.54], [0.20, -0.14, 0.60]], RISE = [0.03, 0.08, 0.15, 0.46], mod4 = n => ((n % 4) + 4) % 4;
  const beatHand = (bt, amp, out) => { const n = Math.floor(bt), u = bt - n, a = FALL[mod4(n)], b = FALL[mod4(n + 1)], tp = RISE[mod4(n)], U = 0.52, k = sm(u), y = u < U ? a[1] + (tp - a[1]) * (1 - Math.pow(1 - u / U, 2)) : b[1] + (tp - b[1]) * (1 - Math.pow((u - U) / (1 - U), 2)), x = mix(a[0], b[0], k); return out.set(0.14 + (x - 0.14) * amp, -0.13 + (y + 0.13) * amp, mix(a[2], b[2], k) + 0.05 * (amp - 1)); };
  // a spring without bounce: the hand arrives a moment after the thought, never in a jump
  const spring = (o, tx, ty, tz, w, dt) => { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n; for (let i = 0; i < n; i++) for (const [k, t] of [['x', tx], ['y', ty], ['z', tz]]) { o.v[k] += (w * w * (t - o.p[k]) - 2 * w * o.v[k]) * h; o.p[k] += o.v[k] * h; } };
  // the pulse the body feels: a soft wave with its lowest point on the beat, deepest on the first of the bar. Knees first, then chest, then head: each asks for it a little later
  const pulse = b => Math.pow(0.5 + 0.5 * Math.cos(b * PI * 2), 1.7) * (0.70 + 0.30 * Math.cos(b * PI / 2)), swing = b => Math.sin(b * PI / 2);
  let CUR = null;
  { const {pel, spine, chest, head, foot, hand, palm, grip, jump, turn, look, shrug, arm} = MOVES.dsl;
    MOVES.def('msConduct', [1e6, 1e6], {side:1, u:0}, () => { const o = CUR; if (!o) return; const A = o.A, b = o.b, w = o.wait, s0 = swing(b - 0.05) * A + 0.35 * Math.sin(o.t * 0.62) * w, s1 = swing(b - 0.22) * A, s2 = swing(b - 0.36) * A, d0 = pulse(b - 0.03) * A, d1 = pulse(b - 0.12) * A, d2 = pulse(b - 0.20) * A, R = o.R.p, L = o.L.p, br = 0.012 * Math.sin(o.t * 1.6), lf = o.lift;
      pel(0.052 * s0, -0.014 - 0.046 * d0 - 0.075 * o.crouch, 0.012 * d1, 0.11 * s0, 0.055 * s0, 0.02 * d0); spine(0.045 * d1 - 0.03 * lf + br, 0.03 * s1, 0.03 * s1); chest(0.07 * d1 - 0.07 * lf, 0.10 * s1, 0.035 * s1); head(0.13 * d2 - 0.05 - 0.10 * lf, o.lookY + 0.05 * s2, 0.06 * s2 + 0.03 * w); look(0.75);
      for (const i of [0, 1]) { const g = i ? 1 : -1, un = Math.max(0, -g * s0); foot(i, 0.035 + 0.02 * A, 0, i ? 0.05 : -0.02, 0.16 * un * Math.min(1, A) + 0.55 * o.air, 0.16, 0.10 + 0.10 * un); }
      if (o.jy) jump(o.jy); if (o.tw) turn(o.tw); shrug(0, 0.05 * lf); shrug(1, 0.07 * lf + 0.04 * d0);
      hand(0, R.x, R.y, R.z, 0.85, -0.72, -0.22); palm(0, -0.10 + 0.25 * R.x, 0.24 + o.flick, 0.95, -0.28, -0.95, 0.05); grip(0, 0.66);
      const f = o.Lf, n = o.Ln; hand(1, L.x, L.y, L.z, 0.85, -0.72, -0.22); palm(1, f.x, f.y, f.z, n.x, n.y, n.z); grip(1, o.Lg); }); }
  // what the left hand says: place, where the fingers point, where the palm looks, how closed it is
  const LEFT = {
    mirror:(b, bk, a) => { beatHand(b, a * 0.92, T1); return [T1.x, T1.y, T1.z, -0.1, 0.25, 0.95, -0.35, -0.93, 0, 0.14, 20]; },
    lift:(b, bk) => { const q = sm((bk % 8) / 7.2), t = 0.02 * Math.sin(b * PI * 4) * q; return [0.02 + 0.12 * q, -0.52 + 0.90 * q + t, 0.62 - 0.12 * q, 0, 0.35, 0.93, 0, 0.95, -0.25, 0.10, 7]; },   // palm up: the sound rises with it
    hush:(b, bk) => { const q = 0.5 + 0.5 * Math.cos(bk * PI / 4); return [0.05, -0.36 + 0.12 * q, 0.66, -0.1, 0.30, 0.95, 0, -0.9, 0.45, 0.06, 6]; },   // palm down, asking for less
    cue:(b, bk) => { const k = bk % 4, q = sm(k / 0.55) * (1 - 0.6 * sm((k - 1.3) / 1.6)); return [0.02 + 0.30 * q, -0.32 + 0.38 * q, 0.42 + 0.46 * q, 0.10, 0.10 + 0.2 * q, 0.97, -0.55, -0.80, 0, 0.36 - 0.24 * q, 11]; },   // your turn
    fist:(b, bk) => [0.10 + 0.03 * swing(b), -0.02 + 0.15 * (1 - pulse(b)), 0.48, -0.15, 0.95, 0.15, -0.9, 0.1, -0.35, 0.98, 14],
    sway:(b, bk) => [-0.02 + 0.30 * swing(b - 0.1), -0.10 + 0.10 * Math.cos(b * PI), 0.62, -0.1 + 0.35 * Math.cos(b * PI / 2), 0.30, 0.90, -0.25 - 0.3 * Math.cos(b * PI / 2), -0.85, 0.1, 0.08, 8],   // draws the long line of the phrase in the air
    heart:(b, bk) => [-0.36, -0.30 + 0.015 * Math.sin(b * PI), 0.33, -0.9, 0.30, -0.05, -0.1, 0, -1, 0.10, 6],
    ear:(b, bk) => [0.16, 0.42, 0.10, -0.12, 0.98, 0.05, -0.75, 0.05, 0.62, 0.14, 7],
    raise:() => [0.20, 0.34, 0.52, -0.1, 0.5, 0.85, -0.3, -0.93, 0, 0.12, 4.5],   // both arms go up: the whole band breathes in
    open:() => [0.22, -0.34, 0.60, 0.15, 0.3, 0.9, 0, 0.95, 0.2, 0.12, 5],
    rest:(b, bk) => [-0.05, -0.66, 0.42, -0.35, -0.2, 0.9, -0.5, -0.8, 0, 0.32, 5]}, T1 = V(), T2 = V();
  function make(x, z, y = 0) {
    const c = makeChar({kind:'uni', npc:'npc_maestro', female:false, skin:0xe0b48e, hair:0x2a1a10, style:'short', top:0xf4f2ec, longSleeve:true, legs:0x1d2026, shoes:'dress', hat:null, extras:[]}); c.keepLod = true; scene.add(c.root);
    const pod = KIT.put(podiumG(), scene, x, y, z), bat = KIT.put(batonG(), scene); pod.castShadow = pod.receiveShadow = true; bat.visible = false; c.movePool = {idle:['msConduct'], all:['msConduct']};
    const o = {c, pod, bat, x, z, y:y + 0.308, h:PI, amp:0.6, t:0, spin:0, lk:'rest', lkT:0, A:0, b:0, wait:1, lift:0, crouch:0, air:0, jy:0, tw:0, flick:0, lookY:0, R:{p:V(-0.05, -0.62, 0.45), v:V()}, L:{p:V(-0.05, -0.66, 0.42), v:V()}, Lf:V(0, 0, 1), Ln:V(0, -1, 0), Lg:0.3}, up = V(0, 1, 0), P = V(), Q = V(), D = V(), qh = new THREE.Quaternion();
    /* bt: beats since the start of the song (undefined: no music yet) · kind: intro, call, answer, tutti, build, tag, listen · face: what he looks at · heat 0…1 */
    o.step = (dt, bt, kind, face, heat = 0.6, live) => { o.t += dt; const on = bt !== undefined && bt > -4, big = kind === 'tutti' || kind === 'build' || kind === 'tag' || live, G = c.glb, B = G && G.B, ez = r => 1 - Math.exp(-dt * r);
      const wantA = !on ? 0 : kind === 'answer' ? 0.66 : big ? 1.2 : kind === 'intro' ? 0.88 : 0.96; o.amp += ((on ? wantA * (0.86 + 0.24 * heat) : 0.6) - o.amp) * ez(2.2); o.A += ((on ? wantA * (0.8 + 0.3 * heat) : 0) - o.A) * ez(2.6); o.wait += ((on ? 0 : 1) - o.wait) * ez(2.4); if (on) { const v = o.pb === undefined || Math.abs(bt - o.pb) > 1 ? 2 : (bt - o.pb) / Math.max(dt, 1e-3); o.bps = (o.bps || 2) + (cl(v, 0.5, 4) - (o.bps || 2)) * ez(3); o.pb = bt; o.b = bt; }
      // a gesture of the left hand for each phrase of two bars, chosen by what the music is doing; it is prepared a beat ahead, as conductors do
      const bk = on ? bt + 0.6 : 0, bar = on ? Math.floor(bk / 8) : -1 - (o.show || 0); if (bar !== o.bar) { o.bar = bar; const pool = !on ? [o.show === 2 ? 'raise' : o.show === 1 ? 'open' : 'rest'] : kind === 'build' ? ['lift', 'lift', 'fist'] : kind === 'tutti' || kind === 'tag' || live ? ['mirror', 'lift', 'mirror', 'fist', 'sway'] : kind === 'answer' ? ['hush', 'ear', 'sway', 'heart'] : kind === 'intro' ? ['cue', 'mirror'] : ['cue', 'sway', 'mirror', 'lift']; o.lk = pool[((bar * 7 + 3) % pool.length + pool.length) % pool.length]; o.lkT = 0; if (on && big && bar % 4 === 3) o.leap = 1; }
      o.lkT += dt; const g = LEFT[o.lk](o.b, ((bk % 8) + 8) % 8, o.amp), wL = g[10] * (0.45 + 0.55 * sm(o.lkT / 0.7)); spring(o.L, g[0], g[1], g[2], wL, dt); const kf = ez(Math.min(14, wL)); o.Lf.lerp(T2.set(g[3], g[4], g[5]), kf); o.Ln.lerp(T2.set(g[6], g[7], g[8]), kf); o.Lg += (g[9] - o.Lg) * kf; o.lift += (((o.lk === 'lift' ? sm((((bk % 8) + 8) % 8) / 7.2) : 0) + (big ? 0.15 : 0)) * (on ? 1 : 0) - o.lift) * ez(4);
      // the right hand: the pattern read a little ahead, so that after the spring the low point falls exactly on the beat; the wrist trails the arm and snaps at the end
      const wR = 24; if (on) beatHand(bt + (1.9 / wR + 0.055) * o.bps, o.amp, Q); else if (o.show === 1) Q.set(-0.10 + 0.03 * Math.sin(o.t * 1.3), -0.10 + 0.02 * Math.sin(o.t * 1.9), 0.60); else if (o.show === 2) Q.set(0.18, 0.32, 0.54); else Q.set(-0.04, -0.60 + 0.012 * Math.sin(o.t * 1.6), 0.46); spring(o.R, Q.x, Q.y, Q.z, on ? wR : 5, dt);   /* o.show: before the music he holds the baton up to be seen (1), or lifts both arms for the first breath (2) */ o.flick += (cl(-o.R.v.y * 0.16, -0.5, 0.65) - o.flick) * ez(16);
      // on the big refrains he leaves the ground on the last beat and lands on the first one; once in a while he turns round in the air
      const f = on ? fr2(bt) : 0, n = on ? mod4(Math.floor(bt)) : 0, hopOn = on && big && heat > 0.45, q = cl((f - 0.26) / 0.70, 0, 1), H = (o.leap ? 0.26 : 0.12) * Math.min(1.15, o.amp); o.jy = hopOn && n === 3 ? H * 4 * q * (1 - q) : 0; o.crouch += ((hopOn && (n === 2 && f > 0.7 || n === 3 && f < 0.24) ? 1 : 0) - o.crouch) * ez(13); o.air += ((o.jy > 0.01 ? 1 : 0) - o.air) * ez(16); o.tw = o.leap && hopOn && n === 3 ? sm(cl((f - 0.2) / 0.8, 0, 1)) * PI * 2 : 0; if (o.leap === 1 && n === 3) o.leap = 2; if (o.leap === 2 && n === 0) o.leap = 0; if (!hopOn) o.leap = 0;
      const want = Math.atan2(face.x - x, face.z - z), da = ang(want - o.h); o.hv = (o.hv || 0) + (da * 16 - (o.hv || 0) * 8) * Math.min(0.05, dt); o.h += o.hv * Math.min(0.05, dt); o.lookY += (cl(da, -0.5, 0.5) + (on ? 0.20 * Math.sin(bt * PI / 8) : 0.18 * Math.sin(o.t * 0.5)) - o.lookY) * ez(5);   /* the head arrives first, the shoulders follow */
      c.root.position.set(x, o.y, z); c.root.rotation.set(0, o.h, 0); /* he sings along on the refrains and counts the entries in with his lips; in the quiet verses he only smiles */
      if (on && (big || kind === 'intro') && n >= 0) { const e2 = fr2(bt * (big ? 1 : 0.5)), v = SING[mod4(Math.floor(bt * (big ? 1 : 0.5))) + (Math.floor(bt * (big ? 1 : 0.5)) & 4 ? 4 : 0)]; c.singO = v[0] * Math.sin(PI * Math.min(1, e2 * 1.18)) * (0.6 + 0.4 * heat); c.singW = v[1]; } else c.singO = null;
      c.mood = !on ? null : big ? 'cheer' : 'play'; c.eyesShut = on && (o.lk === 'ear' || o.lk === 'heart') ? 0.8 : 0;
      CUR = o; animChar(c, dt, 0, 'idle'); if (!B) return; c.root.updateMatrixWorld(true); const hs = G.mv && G.mv.hs[0]; bat.visible = true;
      /* the baton lies between thumb and first finger and carries the line of the hand on */
      if (hs) { B.hand_n.getWorldQuaternion(qh); B.hand_n.getWorldPosition(P); const s = B.hips.getWorldScale(D).y; P.addScaledVector(D.copy(hs.d).applyQuaternion(qh), hs.len * 0.52 * s).addScaledVector(D.copy(hs.n).applyQuaternion(qh), 0.022 * s).addScaledVector(D.copy(hs.th).applyQuaternion(qh), 0.012 * s); bat.position.copy(P); D.copy(hs.d).applyQuaternion(qh).multiplyScalar(0.94).addScaledVector(T2.copy(hs.th).applyQuaternion(qh), 0.36).normalize(); bat.quaternion.setFromUnitVectors(up, D); } };
    o.remove = () => { scene.remove(c.root, pod, bat); const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }; return o; }
  return {make};
})();
window.MAESTRO = MAESTRO;
