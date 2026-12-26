'use strict';
/* =====================================================================
   MAESTRO — the young conductor of the fanfare in the Paris finale (js/phases/paris.js).
   He stands on a small painted podium at the front corner of the band and beats every bar of the real score: the right hand draws the
   four-in-a-bar figure with the baton (down, in, out, up, with a rebound after each beat), the left hand leads the phrase
   (mirrors, calls a section in, lifts a crescendo, shuts it off with a fist, listens), and the whole body goes along: knees, back, head,
   little jumps on the big refrains, a spin before the last one.
   ===================================================================== */
const MAESTRO = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k, ang = a => Math.atan2(Math.sin(a), Math.cos(a));
  const batonG = () => KIT.geo('ms_baton', b => { b.mat('paint', 0.35).turn([[0, -0.052], [0.009, -0.05], [0.0135, -0.036], [0.0125, -0.018], [0.0062, 0.004], [0.0036, 0.012]], 20, 0x7a3b1c).turn([[0.0036, 0.01], [0.003, 0.12], [0.0014, 0.385], [0, 0.39]], 12, 0xf6f1e4); return b.mat(); });
  // the podium: two octagonal steps, tricolour cloth round the riser, brass edge, a rubber mat
  const podiumG = () => KIT.geo('ms_podium', b => { const oct = (r, y0, y1, c) => b.cyl(r, r + 0.012, y1 - y0, 8, 0, (y0 + y1) / 2, 0, c, 0, PI / 8); b.mat('wood', 0.55); oct(0.82, 0, 0.14, 0x5a3219); oct(0.62, 0.14, 0.3, 0x6b3c1f); b.mat('metal', 0.3, 0.85).tor(0.6, 0.011, 0, 0.3, 0, 0xd8b048, PI / 2, 0, PI / 8, PI * 2, 8).tor(0.8, 0.011, 0, 0.14, 0, 0xd8b048, PI / 2, 0, PI / 8, PI * 2, 8); b.mat('wax', 0.9).cyl(0.53, 0.53, 0.008, 40, 0, 0.304, 0, 0x1b1d22); b.mat('cloth', 0.8); const C = [0x0b3f9a, 0xf4f2ec, 0xd0222e]; for (let i = 0; i < 24; i++) { const a0 = i / 24 * PI * 2, a1 = (i + 1) / 24 * PI * 2; b.sheet((u, v) => { const a = a0 + (a1 - a0) * u, r = 0.642 + 0.012 * Math.sin(u * PI); return [Math.sin(a) * r, 0.285 - v * (0.085 + 0.035 * Math.sin(u * PI)), Math.cos(a) * r]; }, 6, 3, C[i % 3], {two:true}); } return b.mat(); });
  // a red bow tie and a carnation: laid on the cloth of the model at rest (a ray finds it), then carried by the chest
  const tieG = () => KIT.geo('ms_tie', b => { b.mat('cloth', 0.45); for (const s of [-1, 1]) b.sheet((u, v) => { const x = s * (0.006 + 0.05 * u), w = 0.011 + 0.019 * Math.pow(u, 0.8), y = (v - 0.5) * 2 * w; return [x, y, 0.010 * Math.sin(u * PI) + 0.004 * Math.cos(v * PI * 4) * u]; }, 8, 10, 0xc81e2e, {two:true}); b.rbox(0.017, 0.022, 0.014, 0.005, 0, 0, 0.006, 0xa81624); return b.mat(); });
  const flowerG = () => KIT.geo('ms_flower', b => { b.mat('cloth', 0.7); for (let r = 0; r < 3; r++) for (let i = 0; i < 7 + r; i++) { const a = i / (7 + r) * PI * 2 + r, R = 0.007 + r * 0.005; b.sph(0.0062, Math.cos(a) * R, Math.sin(a) * R, 0.008 - r * 0.002, [0xf4f2ec, 0xe8443a, 0xd22a34][r], 1, 1, 0.6); } b.mat('leaf', 0.8).tube([[0, -0.008, 0.002], [0.002, -0.03, 0.002]], 0.0016, 0x3f7a30, 6, 5); return b.mat(); });
  function dress(c) { if (c.dressed || !c.glb || !c.glbSk) return; c.dressed = 1; const sk = c.glbSk, bi = sk.skeleton.bones.findIndex(b => b.name === 'chest'), ni = sk.skeleton.bones.findIndex(b => b.name === 'neck'); if (bi < 0) return; const rest = i => V().setFromMatrixPosition(sk.skeleton.boneInverses[i].clone().invert()), probe = new THREE.Mesh(sk.geometry, new THREE.MeshBasicMaterial({side:THREE.DoubleSide})), R = new THREE.Raycaster(); probe.updateMatrixWorld(true); const hit = (x, y) => { R.set(V(x, y, 1), V(0, 0, -1)); const h = R.intersectObject(probe, false)[0]; return h ? h.point.z : 0.12; }, y0 = ni >= 0 ? rest(ni).y : rest(bi).y + 0.2, H = new THREE.Group(); H.matrixAutoUpdate = false; H.matrix.copy(sk.skeleton.boneInverses[bi]); KIT.put(tieG(), H, 0, y0 - 0.012, hit(0, y0 - 0.012) + 0.004); KIT.put(flowerG(), H, 0.098, y0 - 0.135, hit(0.098, y0 - 0.135) + 0.004); sk.skeleton.bones[bi].add(H); probe.material.dispose(); }
  // where the baton's hand is on each beat (x to the outside, y, z forward) and how high it rebounds afterwards
  const ICT = [[0.2, 1.02, 0.46], [0.03, 1.1, 0.43], [0.47, 1.12, 0.36], [0.3, 1.2, 0.4]], REB = [0.24, 0.16, 0.2, 0.44];
  const hand4 = (bt, amp, out) => { const n = Math.floor(bt), p = bt - n, a = ICT[((n % 4) + 4) % 4], b = ICT[((n + 1) % 4 + 4) % 4], k = p < 0.12 ? 0 : sm((p - 0.12) / 0.88), h = REB[((n % 4) + 4) % 4] * amp * Math.pow(Math.sin(PI * Math.pow(p, 0.8)), 1.15), wx = mix(a[0], b[0], k), cx = 0.24; return out.set(cx + (wx - cx) * amp, mix(1.1, mix(a[1], b[1], Math.pow(k, 1.6)), Math.min(1, amp)) + h, mix(a[2], b[2], k)); };
  function make(x, z, y = 0) {
    const c = makeChar({kind:'uni', npc:'npc_lawyer_m', female:false, skin:0xe0b48e, hair:0x2a1a10, style:'short', top:0xf4f2ec, longSleeve:true, legs:0x1d2026, shoes:'dress', hat:null, extras:[]}); c.keepLod = true; scene.add(c.root);
    const pod = KIT.put(podiumG(), scene, x, y, z), bat = KIT.put(batonG(), scene); pod.castShadow = pod.receiveShadow = true; bat.visible = false; c.movePool = {idle:['stand']};
    const o = {c, pod, bat, x, z, y:y + 0.308, h:PI, amp:0.6, t:0, g:0, gT:0, jump:0, spin:0, lk:0}, P = V(), Q = V(), D = V(), up = V(0, 1, 0);
    // one gesture of the left hand per two bars, chosen by what the music is doing
    const left = (k, bt, W) => { const p = (bt * 0.5) % 1, b2 = Math.abs(Math.sin(bt * PI)); switch (k) {
      case 'mirror': { hand4(bt, o.amp * 0.92, Q); return [W(1, Q.x, Q.y, Q.z), 0.12]; }
      case 'lift': { const q = sm((bt % 8) / 7); return [W(1, 0.3 + 0.05 * Math.sin(bt * PI), 0.95 + 0.78 * q, 0.42), 0.02]; }
      case 'cue': { const q = sm((bt % 4) / 0.6) * (1 - 0.35 * sm((bt % 4 - 1.2) / 2)); return [W(1, 0.42, 1.1 + 0.36 * q, 0.3 + 0.26 * q), 0.35]; }
      case 'fist': return [W(1, 0.34, 1.34 + 0.16 * b2, 0.34), 1];
      case 'sway': return [W(1, 0.3 + 0.24 * Math.sin(bt * PI / 2), 1.28 + 0.09 * Math.cos(bt * PI), 0.44), 0.06];
      case 'ear': return [W(1, 0.17, 1.63, 0.1), 0.1];
      default: return [W(1, 0.2, 1.06, 0.3), 0.2]; } };
    /* bt: beats since the start of the song (undefined: no music yet) · kind: intro, call, answer, tutti, build, tag, listen · face: what he looks at · heat 0…1 */
    o.step = (dt, bt, kind, face, heat = 0.6, live) => { o.t += dt; const on = bt !== undefined && bt > -4, big = kind === 'tutti' || kind === 'build' || kind === 'tag' || live, G = c.glb, B = G && G.B; const wantA = !on ? 0 : kind === 'answer' ? 0.62 : big ? 1.22 : kind === 'intro' ? 0.85 : 0.95; o.amp += (wantA * (0.86 + 0.24 * heat) - o.amp) * Math.min(1, dt * 2.5);
      const bar = on ? Math.floor(bt / 8) : -1; if (bar !== o.bar) { o.bar = bar; const pool = !on ? ['rest'] : kind === 'build' ? ['lift', 'lift', 'fist'] : kind === 'tutti' || kind === 'tag' || live ? ['mirror', 'mirror', 'fist', 'sway'] : kind === 'answer' ? ['sway', 'ear', 'sway'] : kind === 'intro' ? ['cue', 'mirror'] : ['cue', 'sway', 'mirror', 'lift']; o.lk = pool[((bar * 7 + 3) % pool.length + pool.length) % pool.length]; if (on && big && bar % 4 === 3) o.spin = 1; }
      const f = on ? bt - Math.floor(bt) : 0, n = on ? ((Math.floor(bt) % 4) + 4) % 4 : 0, dip = on ? Math.pow(1 - f, 2) : 0, down = n === 0 ? dip : dip * 0.5, sway = on ? Math.sin(bt * PI / 2) : Math.sin(o.t * 1.1) * 0.3;
      /* on the big refrains he leaves the ground on the last beat and lands on the first one */
      const hop = on && big && heat > 0.45 && n === 3 ? Math.sin(PI * f) * 0.13 * o.amp : 0; let want = Math.atan2(face.x - x, face.z - z); if (o.spin > 0) { o.spin = Math.max(0, o.spin - dt / 1.05); } o.h += ang(want - o.h) * Math.min(1, dt * 4.5); const tw = o.spin > 0 ? sm(1 - o.spin) * PI * 2 : 0;
      c.root.position.set(x, o.y + hop, z); c.root.rotation.set(0, o.h + tw + 0.16 * sway * o.amp, 0); animChar(c, dt, 0, 'idle'); dress(c); if (!B) return;
      const r = (nm, a, b, d) => { const q = B[nm]; if (q) { q.rotation.x += a; q.rotation.y += b; q.rotation.z += d; } }, A = on ? o.amp : 0, sq = 0.085 * down * A; B.hips.position.y -= sq; if (hop > 0) for (const s of ['n', 'p']) { r('thigh_' + s, -0.35 * hop * 6, 0, 0); r('shin_' + s, 0.75 * hop * 6, 0, 0); } else for (const s of ['n', 'p']) { r('thigh_' + s, -sq * 4.6, 0, 0); r('shin_' + s, sq * 9.2, 0, 0); r('foot_' + s, -sq * 4.6, 0, 0); }
      r('spine', 0.15 * down * A - 0.06 * A * (o.lk === 'lift' ? 1.6 : 0.4), 0, 0.05 * sway * A); r('chest', 0.08 * down * A, 0.1 * sway * A, 0.04 * sway * A); r('head', 0.2 * down * A - 0.08, 0.1 * Math.sin((bt || 0) * PI / 4), 0.07 * sway * A); c.root.updateMatrixWorld(true);
      const W = (s, X, Y, Z) => c.root.localToWorld(P.set((s ? 1 : -1) * X, Y, Z)).clone(); if (on) hand4(bt, o.amp, Q); else Q.set(0.22, 1.06 + 0.02 * Math.sin(o.t * 2), 0.36); const g = ARSON.gripAt(c, 0, W(0, Q.x, Q.y, Q.z), 0.72, 0.9, -0.5, -0.35); const [lp, fist] = left(o.lk, on ? bt : 0, W); o.lp = o.lp ? o.lp.lerp(lp, Math.min(1, dt * (o.lk === 'mirror' ? 26 : 12))) : lp; ARSON.gripAt(c, 1, o.lp, fist, 0.9, -0.5, -0.35);
      /* the baton carries the line of the forearm on, a little up and inwards */
      D.copy(g.d).multiplyScalar(0.55).add(V(0, 0.42 + 0.35 * Math.sin(PI * f), 0)).add(V(Math.sin(o.h), 0, Math.cos(o.h)).multiplyScalar(0.45)).normalize(); bat.visible = true; bat.position.copy(g.p); bat.quaternion.setFromUnitVectors(up, D); };
    o.remove = () => { scene.remove(c.root, pod, bat); const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }; return o; }
  return {make};
})();
window.MAESTRO = MAESTRO;
