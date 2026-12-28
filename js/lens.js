'use strict';
/* =====================================================================
   LENS — the camera operator of every film.
   1. The lens never cuts into a person: before each picture the camera steps back, along its own line of sight, until heads, hands,
      forearms and shoulders of everyone who matters are clear of it; the field of view narrows by as much, so the framing stays.
   In a conversation, the arrival on a map and the scenes acted in the middle of a mission only this first rule applies.
   2. Extras in front of the lens, or between it and whoever is speaking, are left out from the first picture of the shot (never in the
      middle of it). Should one walk in later, he goes while still out of frame; if already in frame, he fades away instead of vanishing.
   ===================================================================== */
const LENS = (() => {
  const V = () => new THREE.Vector3(), cl = (v, a, b) => v < a ? a : v > b ? b : v, D = V(), R = V(), U = V(), P = V(), T = V(), W = V(), F = V(), st = new Map(), touch = typeof isTouch !== 'undefined' && isTouch;
  /* bone, radius, how far its surface stays from the lens, second bone (the point half way) */ const PARTS = [['head', 0.17, 0.3, null, 0.09], ['chest', 0.19, 0.22], ['hips', 0.19, 0.18], ['forearm_n', 0.07, 0.16, 'hand_n'], ['forearm_p', 0.07, 0.16, 'hand_p'], ['hand_n', 0.1, 0.18], ['hand_p', 0.1, 0.18], ['upperarm_n', 0.09, 0.18], ['upperarm_p', 0.09, 0.18]];
  const inScene = (c, sc) => { let o = c.root; while (o) { if (!o.visible) return false; if (o === sc) return true; o = o.parent; } return false; };
  const lead = c => c.keepLod || c.mic || c.sayText || c.staged || E.focusC === c || (E.player && E.player.c === c);
  const S0 = [], sp = (i) => S0[i] || (S0[i] = {p:V(), r:0, m:0, x:0, y:0, z:0});
  function look(cam) { cam.getWorldPosition(P); const e = cam.matrixWorld.elements; R.set(e[0], e[1], e[2]).normalize(); U.set(e[4], e[5], e[6]).normalize(); D.set(-e[8], -e[9], -e[10]).normalize(); }
  // is a point of radius r inside the picture?
  const framed = (x, y, z, r, tx, ty) => z > -r && Math.abs(x) < r + (z + r) * tx && Math.abs(y) < r + (z + r) * ty;
  // how far back the camera must go so that n spheres are clear; k: how strictly
  function back(n, tx, ty, k) { let best = 0, bv = 1e9; for (let s = 0; s <= 1.6001; s += 0.05) { let bad = 0; for (let i = 0; i < n; i++) { const q = S0[i], z = q.z + s; if (z + q.r > 0.02 && z - q.r < q.m * k + 0.1 && framed(q.x, q.y, z, q.r, tx, ty)) bad += 1 + q.r - Math.min(z, 0.5); } if (bad <= 0) return s; if (bad < bv - 0.05) { bv = bad; best = s; } } return best; }
  function extras(cam, s, cut, dt, tx, ty, sc) { const foc = []; const add = c => { if (!c || foc.some(f => f.c === c) || !inScene(c, sc)) return; c.root.getWorldPosition(F); const dx = F.x - P.x, dz = F.z - P.z, d = Math.hypot(dx, dz); if (d < 0.5 || d > 26 || dx * D.x + dz * D.z < 0) return; foc.push({c, x:F.x, y:F.y, z:F.z, d}); };
    add(E.player && E.player.c); add(E.focusC); for (const c of ALLCHARS) if (c.keepLod && c.sayText) add(c);
    for (const c of ALLCHARS) { if (!c.root.parent || lead(c) || foc.some(f => f.c === c) || !c.glb) { if (c.wf) { c.wf = 0; c.wh = 0; } continue; } if (!c.root.visible) continue;
      c.root.getWorldPosition(W); const ex = W.x - P.x, ez = W.z - P.z, ed = Math.hypot(ex, ez); if (ed > 26) { c.wh = 0; c.wf = 0; continue; } W.sub(P); W.y += 0.95; const vx = W.dot(R), vy = W.dot(U), vz = W.dot(D), seen = framed(vx, vy, vz, 0.95, tx, ty), tall = Math.abs(W.y) < 1.75;
      const lim = cut || !seen ? 1.9 : 1.35; let hit = ed < lim && tall && vz > -0.5; if (!hit) for (const f of foc) { const fx = (f.x - P.x) / f.d, fz = (f.z - P.z) / f.d, t = ex * fx + ez * fz; if (t < 0.2 || t > f.d - 0.3) continue; if (Math.abs(ex * fz - ez * fx) > (cut || !seen ? 0.7 : 0.5)) continue; const k = t / f.d, y0 = W.y + P.y - 0.95, lo = P.y + (f.y + 0.1 - P.y) * k, hi = P.y + (f.y + 1.75 - P.y) * k; if (y0 + 1.95 > lo && y0 < hi) { hit = true; break; } }
      if (cut) { c.wh = hit ? 1 : 0; c.wf = c.wh; } else if (hit && !c.wh) { c.wh = 1; if (!seen || touch) c.wf = 1; } else if (!hit && c.wh && !seen && c.wf >= 1) { c.wh = 0; c.wf = 0; }
      if (c.wh && c.wf < 1) c.wf = Math.min(1, (c.wf || 0) + dt / 0.4); } }
  function arrange(sc, cam, light) { let s = st.get(cam); if (!s) st.set(cam, s = {p:V(), d:V(), k:0, t:-1, e:''}); if (s.t === E.time) return s; const dt = cl(E.time - s.t, 0, 0.1), tag = E.state + (E.phase ? E.phase.id : ''); look(cam); const cut = s.t < 0 || E.time - s.t > 0.5 || E.time < s.t || s.e !== tag || P.distanceTo(s.p) > 0.7 || D.dot(s.d) < 0.94 || Math.abs(cam.fov - s.f) > 6; s.t = E.time; s.e = tag; s.p.copy(P); s.d.copy(D); s.f = cam.fov; s.cut = cut;
    const ty = Math.tan(cam.fov * Math.PI / 360), tx = ty * cam.aspect; if (!light) extras(cam, s, cut, dt, tx, ty, sc);
    let n = 0, dist = 1e9; for (const c of ALLCHARS) { const G = c.glb; if (!G || !c.root.parent || !c.root.visible || c.wf > 0) continue; c.root.getWorldPosition(W); const far = W.distanceTo(P); W.sub(P); if (lead(c)) { const z = W.dot(D); if (z > 0.5 && z < dist && Math.abs(W.dot(R)) < z * tx) dist = z; } if (far > 3.6 || !inScene(c, sc)) continue; c.root.updateMatrixWorld(true);
      for (const [b, r, m, b2, up] of PARTS) { const B = G.B[b]; if (!B) continue; const q = sp(n++), e = B.matrixWorld.elements; q.p.set(e[12], e[13], e[14]); if (b2 && G.B[b2]) { const f = G.B[b2].matrixWorld.elements; q.p.x = (q.p.x + f[12]) / 2; q.p.y = (q.p.y + f[13]) / 2; q.p.z = (q.p.z + f[14]) / 2; } if (up) q.p.y += up; q.r = r; q.m = m; T.copy(q.p).sub(P); q.x = T.dot(R); q.y = T.dot(U); q.z = T.dot(D); } }
    const top = light ? 0.6 : 1.6, want = n ? Math.min(top, back(n, tx, ty, 1)) : 0; if (cut) s.k = want; else { const least = want > 0 ? Math.min(want, back(n, tx, ty, 0.25)) : 0; s.k += (want - s.k) * (1 - Math.exp(-dt * (want > s.k ? 5 : 1.2))); if (s.k < least) s.k = least; } if (s.k < 0.004) s.k = 0; s.D = cl(dist, 0.9, 6); s.n = n; return s; }
  const _p = V(), _i = V();
  /* one picture: fn draws it */ function shoot(sc, cam, hide, fn, light) { const s = arrange(sc, cam, light); for (const c of ALLCHARS) if (c.wf >= 1 && c.wh) hide(c.root); else if (c.wf > 0 && c.glbSk) c.glbSk.onBeforeRender = fade; const near = cam.near; if (!s.k && near <= 0.1) return fn(); const f = cam.fov; _p.copy(cam.position); if (s.k) { _i.copy(D); if (cam.parent) { cam.parent.updateWorldMatrix(true, false); look(cam); _i.copy(D).transformDirection(T4.copy(cam.parent.matrixWorld).invert()); } else look(cam), _i.copy(D); cam.position.addScaledVector(_i, -s.k); cam.fov = Math.atan(Math.tan(f * Math.PI / 360) * s.D / (s.D + s.k)) * 360 / Math.PI; } cam.near = Math.min(near, 0.1); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    try { fn(); } finally { cam.position.copy(_p); cam.fov = f; cam.near = near; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); } }
  const T4 = new THREE.Matrix4();
  // how far somebody has faded travels in a spare cell of the matrix every skinned body sends to the shader anyway
  function fade() { let o = this; const c = o.who; o.bindMatrixInverse.elements[3] = c && c.wh ? cl(c.wf || 0, 0, 1) : 0; if (!c || !c.wf) { o.onBeforeRender = THREE.Object3D.prototype.onBeforeRender; o.bindMatrixInverse.elements[3] = 0; } }
  const reset = () => { for (const c of ALLCHARS) if (c.wf || c.wh) { c.wf = 0; c.wh = 0; } st.clear(); };
  // the part of the shader
  function shader(sh) { if (touch) return; sh.vertexShader = 'varying float vFade;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_SKINNING\n vFade = bindMatrixInverse[0][3];\n#else\n vFade = 0.0;\n#endif'); sh.fragmentShader = 'varying float vFade;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'if (vFade > 0.004 && fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) < vFade * 1.02) discard;\n#include <map_fragment>'); }
  return {shoot, shader, reset, arrange, _st:st, _S:S0};
})();
