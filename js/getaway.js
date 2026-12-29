'use strict';
/* =====================================================================
   GETAWAY — the three land grabbers and their pick-up (js/mini_fire.js, js/arson.js): the boss runs to the door, opens it and drives;
   the two others go over the tailgate, a foot on the bumper, both hands on its edge, and sit in the bed holding on to the sides.
   Everything is placed in the space of the truck (x: the driver's side, y: up, z: forward), so it holds wherever the truck stands.
   ===================================================================== */
const GETAWAY = (() => {
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); }, mix = (a, b, k) => a + (b - a) * k;
  const key = (L, t) => { let i = 0; while (i < L.length - 1 && t >= L[i + 1][0]) i++; const a = L[i], b = L[i + 1]; return b ? mix(a[1], b[1], sm((t - a[0]) / (b[0] - a[0]))) : a[1]; };
  const BED = 0.86, RAIL = 1.42, GATE = [1.485, -2.72], BUMP = [0.60, -3.13], T1 = 2.15;   // floor of the bed, top of its sides, top edge of the tailgate, the step of the bumper; how long it takes to climb in
  const h = car => car.g.rotation.y, P0 = V(), P1 = V(), P2 = V();
  // a point of the truck in the space its people live in (they and the truck have the same parent)
  const at = (car, x, y, z, out = V()) => { car.g.updateMatrix(); car.body.updateMatrix(); return out.set(x, y, z).applyMatrix4(car.body.matrix).applyMatrix4(car.g.matrix); };
  const put = (c, car, x, y, z, turn) => { at(car, x, y, z, c.root.position); if (y === 0) c.root.position.y = car.g.position.y; c.root.rotation.set(0, h(car) + turn, 0); };
  // over the tailgate: [begins, ends, z, y, height of the arc] for the right foot, then the left; the way of the hips
  const ST = [[[0.10, 0.48, BUMP[1], BUMP[0], 0.10], [1.02, 1.56, -2.34, BED, 0.52]], [[0.52, 0.94, BUMP[1] + 0.03, BUMP[0], 0.10], [1.50, T1, -2.02, BED, 0.52]]], RZ = [[0, -3.62], [0.5, -3.50], [1.0, -3.16], [1.56, -2.72], [T1, -2.16], [2.9, -1.62]], RY = [[0.12, 0], [0.62, 0.14], [1.0, 0.52], [1.5, 0.74], [T1, BED]];
  const foot = (i, t) => { let z = RZ[0][1], y = 0, hl = 0; for (const [a, b, Z, Y, up] of ST[i]) { if (t >= b) { z = Z; y = Y; } else if (t > a) { const u = (t - a) / (b - a); z = mix(z, Z, sm(u)); y = mix(y, Y, sm(u * 1.3)) + up * Math.sin(u * Math.PI); hl = 0.7 * Math.sin(Math.min(1, u * 1.4) * Math.PI); break; } else break; } return [z, y, hl]; };
  MOVES.defs.gateClimb = {name:'gateClimb', u:0, dur:[9, 9], fn:(tt, b, amp, c) => { const D = c.clb; if (!D) return; const X = MOVES.dsl, P = MOVES.P, R = MOVES.prep(c), k = R.k, t = D.t, up = sm(t / 0.5) * (1 - sm((t - 1.7) / 0.6)), rs = c.root.scale.y || 1;
    for (let i = 0; i < 2; i++) { const f = P.f[i], sg = i ? 1 : -1; if (t < T1) { const [z, y, hl] = foot(i, t); f[0] = 0.02; f[1] = (y - D.y) / rs / k; f[2] = ((z - D.z) / rs - R.foot[i].z) / k; f[3] = hl; f[5] = 0.25 * up; } else { const w = (t - T1) * 1.9 + i * 0.5, s = Math.sin(w * Math.PI * 2); f[1] = 0.06 * Math.max(0, s); f[2] = 0.07 * Math.cos(w * Math.PI * 2); } }
    P.sk = 1; X.pel(0, -0.03 - 0.10 * up - (t > T1 ? 0.10 : 0), 0.02 - 0.05 * up); X.spine(0.34 * up + (t > T1 ? 0.3 : 0.05), 0, 0.06 * Math.sin(t * 4)); X.chest(0.12 * up); X.head(-0.2 * up, 0); for (const i of [0, 1]) X.arm(i, -0.5, 0.2, -0.7); X.grips(0.5); }};
  const api = {T1,
    // t: seconds since the foot leaves the ground; x: where on the tailgate
    climb(c, car, x, t) { if (!c.clb || c.clb.car !== car) { c.clb = {car, t:0, y:0, z:RZ[0][1]}; c.mvForce = null; MOVES.play(c, 'gateClimb', 60);
        c.hold = () => { const D = c.clb; if (!D) return; const w = sm((D.t + 0.12) / 0.3) * (1 - sm((D.t - 1.72) / 0.35)); if (w < 0.02) return; for (const i of [0, 1]) { const B = c.glb && c.glb.B; if (!B) return; B[i ? 'hand_p' : 'hand_n'].getWorldPosition(P1); const sx = Math.sign(c.root.worldToLocal(P0.copy(P1)).x) || (i ? 1 : -1); at(car, D.x + sx * 0.25, GATE[0] + 0.05, GATE[1] - 0.10, P2); if (car.g.parent) car.g.parent.localToWorld(P2); ARSON.gripAt(c, i, P1.lerp(P2, w), 0.6, 0.7, -0.5, -0.5); } }; }
      const D = c.clb; D.t = t; D.x = x; D.z = key(RZ, t); D.y = key(RY, t); put(c, car, x * (t > T1 ? 1 : 1), D.y, D.z, 0); if (D.y < 0.02) c.root.position.y = car.g.position.y; c.root.rotation.y += 0; c.mPrev = null; c.mSpd = 0; if (!c.mvForce && !c.mv) MOVES.play(c, 'gateClimb', 60); },
    free(c) { c.clb = null; c.hold = null; c.mvForce = null; c.mv = null; c.mPrev = null; },
    // seated on the floor of the bed, back to its side, one hand on the edge
    seat(c, car, k) { const x = k ? -0.43 : 0.43, z = k ? -1.72 : -1.16; at(car, x, 0.30, z, c.root.position); c.root.rotation.set(0, h(car) + (x > 0 ? -Math.PI / 2 : Math.PI / 2), 0); c.mPrev = null; c.mSpd = 0; if (!c.stg || c.stg !== car) { c.stg = car; c.clb = null; c.mvForce = null;
        c.hold = () => { if (c.stg !== car) return; for (const i of [0, 1]) { const B = c.glb && c.glb.B; if (!B) return; const sx = Math.sign(c.root.worldToLocal(B[i ? 'upperarm_p' : 'upperarm_n'].getWorldPosition(P0)).x) || 1, fw = x > 0 ? sx : -sx; at(car, x + Math.sign(x) * 0.40, RAIL + 0.02, z + fw * 0.40, P2); if (car.g.parent) car.g.parent.localToWorld(P2); ARSON.gripAt(c, i, P2, 0.7, 1, -0.2, -0.7); } }; } },
    unseat(c) { c.stg = null; c.hold = null; },
    // the boss: door, one foot up, in, door shut. t from the moment he stands at the door. Returns true once he is inside
    drive(c, car, t, back) { car.kind = car.kind || 'pickup'; car.mode = car.mode || 'drive'; if (back) t = 1.28 - t; const o = sm(t / 0.38) * (1 - sm((t - 0.94) / 0.34)), k = cl((t - 0.38) / 0.56, 0, 1); E.carDoor(car, 1, o); const s = E.doorSpot(car, 1); put(c, car, mix(s[0] - 0.12, 0.62, sm(k)), 0.5 * sm(k), s[1] - 0.05, mix(-Math.PI / 2, 0, sm(k * 1.3))); c.root.visible = k < 0.8; return k >= 0.8; },
    doorMode:t => t < 0.38 ? 'idle' : 'enter',
    // the truck itself: wheels, the nose that rises when it pulls away, the shaking of the ground
    roll(car, v, dt, a = 0, T = 0) { if (car.wheels) car.wheels.forEach(m => { m.rotation.x += v * dt / 0.43; }); car.body.rotation.x = -0.012 * a; car.body.rotation.z = Math.sin(T * 7.3) * 0.006 * Math.min(1, v / 6); car.body.position.y = Math.sin(T * 11) * 0.012 * Math.min(1, v / 6) + Math.sin(T * 6.1) * 0.012 * Math.min(1, v / 6); },
    at};
  return api;
})();
window.GETAWAY = GETAWAY;
