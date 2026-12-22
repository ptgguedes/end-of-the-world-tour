/* The fanfare's instruments, held for real by the character models.
   Each instrument is modelled in its own space: origin at the mouthpiece (winds) or at the carrying point (drums),
   +z away from the player, +y up, +x to the player's left. Every frame (after the body pose, in syncGlb) the instrument
   is placed from the model's bones (mouth or chest), and both arms reach its grips with the arm IK the violin uses.
   c.band = {type, g, w (0 rest .. 1 playing), parts}; c.bandPlay (0/1, set by the scene) and c.bandBeat (song beats) drive it. */
const BAND = (() => {
  const B_ = {};
  let ENV = null;
  function env() {   // a small sky-and-stone reflection so brass and chrome shine instead of going dark
    if (ENV) return ENV;
    const t = canvasTex(256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9cc4ee'); gr.addColorStop(0.42, '#f4f1e6'); gr.addColorStop(0.5, '#fff8e0'); gr.addColorStop(0.58, '#b9ab90'); gr.addColorStop(1, '#5a5046'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.ellipse(w * 0.3, h * 0.2, 22, 12, 0, 0, 7); g.fill(); });
    t.mapping = THREE.EquirectangularReflectionMapping;
    try { const pm = new THREE.PMREMGenerator(renderer); ENV = pm.fromEquirectangular(t).texture; pm.dispose(); } catch (e) { ENV = null; }
    return ENV;
  }
  const M = {};
  function mats() {
    if (M.brass) return M; const e = env();
    M.brass = new THREE.MeshStandardMaterial({color:new THREE.Color(0xd8a23a).convertSRGBToLinear(), metalness:0.92, roughness:0.22, envMap:e, envMapIntensity:1.25});
    M.brassD = new THREE.MeshStandardMaterial({color:new THREE.Color(0xb0782a).convertSRGBToLinear(), metalness:0.9, roughness:0.35, envMap:e, envMapIntensity:1.0, side:THREE.DoubleSide});
    M.silver = new THREE.MeshStandardMaterial({color:new THREE.Color(0xdfe3e8).convertSRGBToLinear(), metalness:0.95, roughness:0.18, envMap:e, envMapIntensity:1.3});
    M.pearl = stdMat({color:0xf4efe2, roughness:0.35});
    M.ebony = stdMat({color:0x15130f, roughness:0.32, metalness:0.05});
    M.head = stdMat({color:0xf3efe4, roughness:0.75});
    M.shellR = stdMat({color:0xc8102e, roughness:0.35, metalness:0.15}); M.shellB = stdMat({color:0x123c8c, roughness:0.35, metalness:0.15}); M.white = stdMat({color:0xf6f6f2, roughness:0.4});
    M.wood = stdMat({color:0xe7d3a6, roughness:0.55}); M.felt = stdMat({color:0xf2f2ee, roughness:0.95}); M.strap = stdMat({color:0x1d2433, roughness:0.8});
    M.bronze = new THREE.MeshStandardMaterial({color:new THREE.Color(0xc9963e).convertSRGBToLinear(), metalness:0.88, roughness:0.3, envMap:e, envMapIntensity:1.1, side:THREE.DoubleSide});
    return M;
  }
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  function add(g, geo, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
  function tube(g, pts, r, mat, seg = 40) { return add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), seg, r, 8, false), mat); }
  // a flared bell (or any turned shape) along +z: pts [r, z]
  function lathe(g, pts, mat, seg = 28) { const geo = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), seg); geo.rotateX(Math.PI / 2); return add(g, geo, mat); }
  const flare = (z0, len, r0, r1, n = 9) => { const p = []; for (let i = 0; i <= n; i++) { const t = i / n; p.push([r0 + (r1 - r0) * Math.pow(t, 3.2), z0 + len * t]); } p.push([r1 * 1.04, z0 + len + 0.004]); return p; };
  function cyl(g, r, h, mat, x, y, z, axis = 'y', seg = 14) { const m = add(g, new THREE.CylinderGeometry(r, r, h, seg), mat, x, y, z); if (axis === 'z') m.rotation.x = Math.PI / 2; if (axis === 'x') m.rotation.z = Math.PI / 2; return m; }
  function aim(o, dir) { o.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize()); }   // a y-axis shape along dir

  // ---------------------------------------------------------------- models
  const BUILD = {
    trumpet(g, P) { const m = mats();
      lathe(g, [[0.004, 0], [0.012, 0.004], [0.009, 0.014], [0.005, 0.03], [0.006, 0.05]], m.silver);   // mouthpiece
      tube(g, [[0.014, -0.012, 0.045], [0.014, -0.012, 0.29], [0.012, -0.036, 0.325], [0.006, -0.066, 0.29], [0.003, -0.066, 0.18], [0, -0.052, 0.15]], 0.0055, m.brass);   // leadpipe and main slide
      P.valves = []; for (let i = 0; i < 3; i++) { const z = 0.15 + i * 0.026; cyl(g, 0.0105, 0.072, m.brass, 0, -0.022, z); cyl(g, 0.012, 0.006, m.brass, 0, 0.016, z); const cap = new THREE.Group(); cap.position.set(0, 0.02, z); g.add(cap);
        cyl(cap, 0.0025, 0.02, m.silver, 0, 0.01, 0); cyl(cap, 0.0085, 0.005, m.pearl, 0, 0.022, 0); cyl(g, 0.0115, 0.006, m.brass, 0, -0.06, z); P.valves.push(cap); }
      tube(g, [[0, 0.008, 0.2], [0, 0.012, 0.27], [0, 0.012, 0.36]], 0.006, m.brass);   // bell pipe
      tube(g, [[-0.012, -0.03, 0.175], [-0.02, -0.06, 0.18], [-0.022, -0.075, 0.2], [-0.012, -0.06, 0.226]], 0.004, m.brass);   // third valve slide
      { const bg = new THREE.Group(); bg.position.y = 0.012; g.add(bg); lathe(bg, flare(0.355, 0.15, 0.006, 0.062), m.brassD); add(bg, new THREE.TorusGeometry(0.062, 0.0035, 6, 30), m.brass, 0, 0, 0.509); }   // bell and its rim
      return {grips:[V(-0.055, -0.005, 0.135), V(0.06, -0.045, 0.19)], fingers:[V(0.7, -0.3, 0.6), V(-0.7, 0.5, 0.3)], poles:[V(-0.9, -0.5, -0.2), V(0.9, -0.6, 0.1)], tilt:-0.08, rest:{y:-0.2, z:0.2, pitch:1.15}};
    },
    trombone(g, P) { const m = mats();
      lathe(g, [[0.004, 0], [0.014, 0.004], [0.011, 0.016], [0.006, 0.036], [0.007, 0.06]], m.silver);
      cyl(g, 0.0062, 0.36, m.silver, 0, 0, 0.23, 'z'); cyl(g, 0.0062, 0.36, m.silver, 0, -0.09, 0.23, 'z');   // inner slide
      cyl(g, 0.009, 0.05, m.brass, 0, -0.045, 0.06, 'y').rotation.set(0, 0, 0);   // stocking brace
      const S = new THREE.Group(); g.add(S); P.slide = S;   // the outer slide that the right hand moves
      cyl(S, 0.0078, 0.4, m.brass, 0, 0, 0.42, 'z'); cyl(S, 0.0078, 0.4, m.brass, 0, -0.09, 0.42, 'z');
      { const b = add(S, new THREE.TorusGeometry(0.045, 0.0078, 8, 18, Math.PI), m.brass, 0, -0.045, 0.62); b.rotation.set(0, Math.PI / 2, -Math.PI / 2); }
      cyl(S, 0.005, 0.09, m.brass, 0, -0.045, 0.3, 'y'); cyl(S, 0.011, 0.03, m.brass, 0, -0.045, 0.3, 'y');   // slide brace (the grip)
      // bell section: over the left shoulder and back to the bell beside the slide
      tube(g, [[0.004, 0, 0.05], [0.03, 0.0, 0.02], [0.06, -0.02, -0.09], [0.075, -0.07, -0.16], [0.075, -0.115, -0.09], [0.075, -0.12, 0.05], [0.075, -0.12, 0.25]], 0.0075, m.brass, 60);
      cyl(g, 0.005, 0.12, m.brass, 0.038, -0.06, 0.04, 'x');   // bell brace (the left hand's grip)
      const bell = lathe(g, flare(0.25, 0.27, 0.0075, 0.105), m.brassD); bell.position.set(0.075, -0.12, 0);
      add(g, new THREE.TorusGeometry(0.106, 0.005, 6, 36), m.brass, 0.075, -0.12, 0.522);
      return {grips:[V(-0.03, -0.09, 0.26), V(0.07, -0.08, 0.0)], fingers:[V(0.4, 0.8, 0.2), V(-0.5, 0.75, 0.3)], poles:[V(-0.9, -0.6, -0.1), V(0.8, -0.7, -0.2)], tilt:-0.05, rest:{y:-0.18, z:0.12, pitch:1.25}, gripSlide:0};
    },
    tuba(g, P) { const m = mats();   // upright in front of the body, the bell above the left shoulder; mouthpiece at the lips
      lathe(g, [[0.005, 0], [0.019, 0.005], [0.015, 0.022], [0.008, 0.045]], m.silver);
      tube(g, [[0, 0, 0.04], [0, -0.04, 0.07], [0.005, -0.15, 0.085], [0.02, -0.26, 0.07], [0.03, -0.3, 0.05]], 0.008, m.brass);   // leadpipe down to the valves
      P.valves = []; for (let i = 0; i < 4; i++) { const x = -0.03 + i * 0.03; cyl(g, 0.0135, 0.11, m.brass, x, -0.37, 0.05); const cap = new THREE.Group(); cap.position.set(x, -0.312, 0.05); g.add(cap); cyl(cap, 0.003, 0.025, m.silver, 0, 0.012, 0); cyl(cap, 0.011, 0.006, m.pearl, 0, 0.027, 0); P.valves.push(cap); }
      cyl(g, 0.026, 0.3, m.brass, 0.06, -0.53, 0.09);   // the inner column under the valves
      { const b = add(g, new THREE.TorusGeometry(0.095, 0.036, 12, 24, Math.PI), m.brass, 0.155, -0.68, 0.09); b.rotation.set(0, 0, Math.PI); }   // bottom bow
      { const bg = new THREE.Group(); bg.position.set(0.25, -0.68, 0.09); bg.quaternion.setFromUnitVectors(V(0, 0, 1), V(0.08, 1, 0.05).normalize()); g.add(bg);   // conical bell column
        lathe(bg, [[0.038, 0], [0.045, 0.2], [0.06, 0.42], [0.08, 0.6], [0.11, 0.7], [0.155, 0.78], [0.19, 0.82], [0.2, 0.83]], m.brassD, 32); add(bg, new THREE.TorusGeometry(0.2, 0.009, 6, 40), m.brass, 0, 0, 0.83); }
      add(g, new THREE.TorusGeometry(0.12, 0.012, 8, 32), m.brass, 0.15, -0.42, 0.16);   // wraps in front
      add(g, new THREE.TorusGeometry(0.085, 0.01, 8, 28), m.brass, 0.15, -0.44, 0.175);
      tube(g, [[0.06, -0.38, 0.09], [0.12, -0.3, 0.14], [0.2, -0.3, 0.13], [0.245, -0.36, 0.1]], 0.014, m.brass);
      return {grips:[V(-0.06, -0.27, -0.03), V(0.17, -0.5, 0.0)], fingers:[V(0.5, -0.3, 0.8), V(0.4, 0.2, 0.9)], scale:0.85, poles:[V(-0.9, -0.4, -0.2), V(0.9, -0.5, -0.1)], tilt:-0.05, rest:{y:-0.05, z:0.06, pitch:0.1}, big:true};
    },
    sax(g, P) { const m = mats();
      lathe(g, [[0.004, 0], [0.011, 0.01], [0.01, 0.06]], m.ebony);
      tube(g, [[0, 0, 0.055], [0, -0.012, 0.09], [-0.005, -0.06, 0.12], [-0.015, -0.12, 0.12]], 0.007, m.brass);   // neck
      const bd = V(0, -0.993, -0.119), b0 = V(-0.015, -0.12, 0.12);
      const body = lathe(g, [[0.009, 0], [0.016, 0.12], [0.024, 0.26], [0.033, 0.4], [0.04, 0.48]], m.brass, 20); body.quaternion.setFromUnitVectors(V(0, 0, 1), bd); body.position.copy(b0);
      { const b = add(g, new THREE.TorusGeometry(0.1, 0.04, 12, 22, Math.PI), m.brass, -0.015, -0.597, 0.167); b.rotation.set(0, Math.PI / 2, Math.PI); }   // bow
      { const bg = new THREE.Group(); bg.position.set(-0.015, -0.6, 0.267); bg.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, 0.939, 0.342)); g.add(bg); lathe(bg, flare(0, 0.22, 0.04, 0.08, 7), m.brassD, 24); add(bg, new THREE.TorusGeometry(0.08, 0.005, 6, 30), m.brass, 0, 0, 0.224); }   // bell
      P.keys = []; for (let i = 0; i < 6; i++) { const at = b0.clone().addScaledVector(bd, 0.1 + i * 0.062), r = 0.016 + 0.024 * (0.1 + i * 0.062) / 0.48; const k = add(g, new THREE.CylinderGeometry(0.011, 0.011, 0.006, 12), m.pearl); k.position.copy(at).add(V(0, -bd.z, bd.y).multiplyScalar(-r - 0.003)); aim(k, V(0, -bd.z, bd.y).negate()); P.keys.push(k); }
      tube(g, [[0, 0.0, 0.0], [0, 0.08, -0.06], [0, 0.18, -0.09]], 0.004, m.strap, 8);
      return {grips:[V(-0.07, -0.46, 0.05), V(0.06, -0.24, 0.05)], fingers:[V(0.8, -0.2, 0.5), V(-0.8, -0.2, 0.5)], poles:[V(-0.9, -0.5, -0.3), V(0.9, -0.6, -0.2)], tilt:-0.08, rest:{y:-0.04, z:0.05, pitch:0.15}};
    },
    clarinet(g, P) { const m = mats(), d = V(0, -0.74, 0.67).normalize(), at = (k) => d.clone().multiplyScalar(k);
      const L = (pts, mat, seg) => { const o = lathe(g, pts, mat, seg); o.quaternion.setFromUnitVectors(V(0, 0, 1), d); return o; };
      L([[0.004, 0], [0.01, 0.012], [0.012, 0.07]], m.ebony); L([[0.0125, 0.07], [0.0145, 0.085], [0.0145, 0.115], [0.0125, 0.13]], m.ebony);
      L([[0.0125, 0.13], [0.0125, 0.58]], m.ebony, 16); L(flare(0.57, 0.11, 0.0125, 0.042, 7), m.ebony, 22);
      for (const k of [0.072, 0.128, 0.3, 0.33, 0.57, 0.66]) { const r = add(g, new THREE.TorusGeometry(0.0135, 0.0022, 6, 18), m.silver); r.position.copy(at(k)); r.quaternion.setFromUnitVectors(V(0, 0, 1), d); }
      P.keys = []; for (let i = 0; i < 7; i++) { const k = add(g, new THREE.CylinderGeometry(0.004, 0.004, 0.004, 8), m.silver); k.position.copy(at(0.18 + i * 0.055)).add(V(0, 0.0095, 0.0105)); aim(k, V(0, 0.67, 0.74)); P.keys.push(k); }
      return {grips:[at(0.4).add(V(-0.02, -0.05, -0.035)), at(0.2).add(V(0.02, -0.05, -0.035))], fingers:[V(0.6, 0, 0.8), V(-0.6, 0, 0.8)], poles:[V(-0.9, -0.6, -0.1), V(0.9, -0.6, -0.1)], tilt:0, rest:{y:-0.06, z:0.08, pitch:0.5}};
    },
    drum(g, P) { const m = mats();   // marching snare, worn at the hip on a sling
      cyl(g, 0.175, 0.15, m.shellR, 0, 0, 0, 'y', 28); cyl(g, 0.172, 0.004, m.head, 0, 0.078, 0, 'y', 28);
      for (const y of [0.076, -0.076]) add(g, new THREE.TorusGeometry(0.178, 0.009, 6, 32), m.silver, 0, y, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const l = cyl(g, 0.006, 0.13, m.silver, Math.cos(a) * 0.181, 0, Math.sin(a) * 0.181); }
      add(g, new THREE.CylinderGeometry(0.1765, 0.1765, 0.03, 32, 1, true), m.white, 0, 0.012, 0); add(g, new THREE.CylinderGeometry(0.1768, 0.1768, 0.016, 32, 1, true), m.shellB, 0, -0.016, 0);   // a white and blue band round the red shell
      tube(g, [[0.15, 0.06, -0.1], [0.12, 0.35, -0.2], [0, 0.55, -0.25], [-0.12, 0.35, -0.2], [-0.15, 0.06, -0.1]], 0.012, m.strap, 24);
      P.sticks = [stick(m, false), stick(m, false)];
      return {drum:true, at:{y:-0.36, z:0.3}, pitch:-0.22, head:0.08, poles:[V(-0.8, -0.6, -0.4), V(0.8, -0.6, -0.4)]};
    },
    bassdrum(g, P) { const m = mats();   // worn upright on the chest, beaten on both heads with felt mallets
      const sh = cyl(g, 0.27, 0.26, m.shellB, 0, 0, 0, 'x', 36);
      for (const x of [-0.131, 0.131]) { cyl(g, 0.262, 0.004, m.head, x, 0, 0, 'x', 36); const h = add(g, new THREE.TorusGeometry(0.272, 0.014, 8, 40), m.shellR, x, 0, 0); h.rotation.y = Math.PI / 2; }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(g, 0.006, 0.24, m.silver, 0, Math.cos(a) * 0.277, Math.sin(a) * 0.277, 'x'); }
      tube(g, [[0.1, 0.2, -0.12], [0.1, 0.42, -0.24], [0, 0.5, -0.28], [-0.1, 0.42, -0.24], [-0.1, 0.2, -0.12]], 0.013, m.strap, 24);
      P.sticks = [stick(m, true), stick(m, true)];
      return {drum:true, bass:true, at:{y:-0.24, z:0.33}, pitch:0, poles:[V(-0.9, -0.4, -0.3), V(0.9, -0.4, -0.3)]};
    },
    cymbals(g, P) { const m = mats();
      P.plates = [0, 1].map(() => { const p = new THREE.Group(), d = lathe(p, [[0.0, 0.0], [0.03, 0.004], [0.04, 0.012], [0.06, 0.016], [0.17, 0.03], [0.185, 0.032]], m.bronze, 32); d.rotation.x = 0;
        cyl(p, 0.012, 0.02, m.strap, 0, 0, -0.008, 'z'); add(p, new THREE.TorusGeometry(0.03, 0.007, 6, 14), m.strap, 0, 0, -0.03); return p; });
      return {cym:true, poles:[V(-0.9, -0.6, -0.3), V(0.9, -0.6, -0.3)]};
    },
  };
  function stick(m, mallet) { const s = new THREE.Group(); const sh = cyl(s, mallet ? 0.006 : 0.0055, mallet ? 0.36 : 0.4, m.wood, 0, 0, mallet ? 0.18 : 0.2, 'z', 8);
    if (mallet) add(s, new THREE.SphereGeometry(0.038, 14, 10), m.felt, 0, 0, 0.37); else add(s, new THREE.SphereGeometry(0.009, 8, 6), m.wood, 0, 0, 0.4); s.traverse(o => { if (o.isMesh) o.castShadow = true; }); return s; }

  // ---------------------------------------------------------------- give / hide the old instrument
  B_.give = (c, type) => {
    if (!BUILD[type] || !c) return false; if (c.band && c.band.type === type) return true;
    if (c.band) B_.take(c);
    const g = new THREE.Group(), P = {}, spec = BUILD[type](g, P); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.instr = 1; } });
    c.band = {type, g, P, spec, w:0, slide:0, slideT:0}; c.root.add(g); g.visible = false;
    (P.sticks || []).concat(P.plates || []).forEach(o => { o.visible = false; c.root.add(o); o.traverse(m => { if (m.isMesh) m.userData.instr = 1; }); });
    return true;
  };
  B_.take = (c) => { const b = c.band; if (!b) return; b.g.removeFromParent(); (b.P.sticks || []).concat(b.P.plates || []).forEach(o => o.removeFromParent()); c.band = null; legacy(c, true); };
  function legacy(c, show) {   // the simple instrument from makeInstrument (still used before the model arrives)
    if (c.instrG) c.instrG.visible = show;
    const hide = (o) => { if (o.userData.instr) o.visible = show; };
    (c.wrists || []).forEach(w => w.children.forEach(hide));
    if (c.glb && c.glb.B) ['hand_n', 'hand_p'].forEach(n => { const hb = c.glb.B[n]; if (hb) hb.children.forEach(hide); });
  }

  // ---------------------------------------------------------------- per frame, after the body pose (called from syncGlb)
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
  const _f2 = V(0, 0, 0), _o = V(0, 0, 0), _p = V(0, 0, 0), _t = V(0, 0, 0), _a = V(0, 0, 0), _b = V(0, 0, 0), _f = V(0, 0, 0), _u = V(0, 0, 0), _l = V(0, 0, 0), _h = V(0, 0, 0);
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function place(obj, c, pos, q) { c.root.getWorldQuaternion(_qr); obj.quaternion.copy(_qr).invert().multiply(q); obj.position.copy(c.root.worldToLocal(_t.copy(pos))); }
  B_.ik = (c, G, B) => {
    const b = c.band; if (!b || !B.head || !B.chest) return; const I = _ik; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y; const s = I.s;
    if (!b.shown) { b.shown = true; b.g.visible = !b.spec.drum && !b.spec.cym; legacy(c, false); }
    const dt = Math.min(0.05, c.dt || 0.016), play = c.bandPlay ? 1 : 0; b.w += (play - b.w) * (1 - Math.exp(-dt * 5)); const w = sm(b.w);
    const beat = c.bandBeat !== undefined ? c.bandBeat : c.t * 2.133, sw = Math.sin(beat * Math.PI);   // sway on the beat
    // the body's frame: facing of the chest, levelled (instruments stay upright when the chest breathes or leans a little)
    B.chest.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q); _f.y *= 0.3; _f.normalize(); _u.set(0, 1, 0); _l.crossVectors(_u, _f).normalize();   // _l: the player's left
    _m.makeBasis(_l, _u, _f); _q.setFromRotationMatrix(_m);
    const W = (x, y, z, out) => out.copy(_l).multiplyScalar(x).addScaledVector(_u, y).addScaledVector(_f, z);
    B.head.getWorldPosition(_h); B.chest.getWorldPosition(_a);
    const sp = b.spec;
    if (sp.drum || sp.cym) return drums(c, G, B, b, s, w, beat, _q, W);
    // winds: the mouthpiece at the lips when playing; at rest the instrument comes down in front of the chest
    const mouth = _o.copy(_h).add(W(0, 0.018 * s, 0.1 * s, _p));
    const rest = _b.copy(_a).add(W(0, sp.rest.y * s, sp.rest.z * s, _p));
    const pitchPlay = sp.tilt + (b.type === 'trumpet' ? -0.05 * Math.max(0, Math.sin(beat * Math.PI * 0.5)) : 0) + (b.type === 'sax' || b.type === 'clarinet' ? 0.05 * sw : 0);
    const pitch = pitchPlay * w + sp.rest.pitch * (1 - w), roll = (b.type === 'sax' ? 0.06 * sw : b.type === 'tuba' ? 0.03 * sw : 0) * w;
    _q2.copy(_q).multiply(_qr.setFromEuler(_e.set(pitch, (b.type === 'trombone' ? 0.04 : 0), roll, 'YXZ')));
    const pos = _p.copy(rest).lerp(mouth, w);
    if (b.type === 'tuba') pos.add(W(0, 0.012 * Math.max(0, Math.cos(beat * Math.PI)) * s, 0, _t));
    b.g.scale.setScalar(s * (sp.scale || 1)); place(b.g, c, pos, _q2); b.g.updateMatrixWorld(true);
    // moving parts
    if (b.P.valves) b.P.valves.forEach((v, i) => { const on = w > 0.5 && ((Math.floor(beat * 2) + i * 3) % 4 === 0 || (Math.floor(beat * 2 + 1.3) * 7 + i) % 5 === 0); v.position.y = (b.type === 'tuba' ? -0.305 : 0.02) - (on ? 0.012 : 0); });
    if (b.P.slide) { if (beat - b.slideT > 0.5 || beat < b.slideT) { b.slideT = Math.floor(beat * 2) / 2; const k = Math.floor(beat * 2); b.slideGoal = w > 0.5 ? [0.0, 0.1, 0.22, 0.05, 0.3, 0.14, 0.02, 0.18][k % 8] : 0; }
      b.slide += ((b.slideGoal || 0) - b.slide) * (1 - Math.exp(-dt * 18)); b.P.slide.position.z = b.slide; }
    if (b.P.keys) b.P.keys.forEach((k, i) => { k.scale.y = w > 0.5 && (Math.floor(beat * 2) + i) % 3 === 0 ? 0.4 : 1; });
    // hands on the grips
    for (let i = 0; i < 2; i++) { _t.copy(sp.grips[i]); if (b.type === 'trombone' && i === 0) _t.z += b.slide; b.g.localToWorld(_t); _ikP.copy(sp.poles[i]); W(_ikP.x, _ikP.y, _ikP.z, _ikP).normalize(); armIK(G, B, i, _t, _ikP);
      if (sp.fingers) aimHand(B, i, _a.copy(sp.fingers[i]).normalize().applyQuaternion(_q2)); }
  };
  // the hand turns at the wrist so the fingers point along dir (world): round the valves, across the keys, along a stick
  const _hq = new THREE.Quaternion(), _hp = new THREE.Quaternion(), _ha = V(0, 0, 0);
  function aimHand(B, i, dir) { const hd = B['hand_' + (i ? 'p' : 'n')]; if (!hd) return; hd.updateMatrixWorld(true); hd.getWorldQuaternion(_hq);
    _ha.copy(hd.position).normalize().applyQuaternion(_hq); const d = _hp.setFromUnitVectors(_ha, dir); _hq.premultiply(d); hd.parent.getWorldQuaternion(_hp); hd.quaternion.copy(_hp.invert().multiply(_hq)); hd.updateMatrixWorld(true); }
  // drums and cymbals: carried on the body; the sticks strike in time, the plates crash on the beat
  function drums(c, G, B, b, s, w, beat, q, W) {
    const sp = b.spec, P = b.P;
    if (sp.cym) {   // crash on beats 2 and 4 when playing; held apart, still, when not
      const ph = (beat % 2) / 2, hit = Math.exp(-ph * 9), open = w > 0.5 ? 0.05 + 0.2 * sm(ph < 0.75 ? ph / 0.75 : 1 - (ph - 0.75) / 0.25) : 0.2;
      const cx = _b.copy(_a).add(W(0, -0.08 * s, 0.32 * s, _p));
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, hand = _t.copy(cx).add(W(sg * (open + 0.03) * s, (0.02 * hit * (1 - i * 2)) * s, 0, _p)); _ikP.copy(sp.poles[i]); W(_ikP.x, _ikP.y, _ikP.z, _ikP).normalize(); armIK(G, B, i, hand, _ikP); }
      for (let i = 0; i < 2; i++) { const t = i ? 'p' : 'n', hd = B['hand_' + t]; const sg = i ? 1 : -1; aimHand(B, i, W(-sg, 0.1, 0.4, _f2).normalize()); hd.updateMatrixWorld(true); hd.getWorldPosition(_o);
        _o.add(W(-sg * 0.045 * s, -0.02 * s, 0.03 * s, _p)); _q2.copy(q).multiply(_qr.setFromEuler(_e.set(0, -sg * Math.PI / 2, 0, 'YXZ')));
        const pl = P.plates[i]; pl.visible = true; pl.scale.setScalar(s); place(pl, c, _o, _q2); }
      if (w > 0.5 && hit > 0.97 && !b.flashT) b.flashT = 1;
      return;
    }
    // the drum hangs from the shoulders, in front of the hips (bass drum: in front of the chest)
    const pos = _b.copy(_a).add(W(0, sp.at.y * s, sp.at.z * s, _p)); _q2.copy(q).multiply(_qr.setFromEuler(_e.set(sp.pitch, 0, 0, 'YXZ')));
    b.g.visible = true; b.g.scale.setScalar(s); place(b.g, c, pos, _q2); b.g.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1;
      // stroke: 16ths alternating on the snare when playing, quarter notes on the bass drum (right) with the left on the off-beat; resting sticks lie over the head
      const rate = sp.bass ? 1 : 2, off = sp.bass ? (i ? 0.5 : 0) : (i ? 0.5 : 0), ph = ((beat * rate + off) % 1 + 1) % 1;
      const up = w > 0.5 ? (ph < 0.12 ? 1 - ph / 0.12 : sm((ph - 0.12) / 0.88)) : 0.25, lift = (sp.bass ? 0.16 : 0.13) * up + 0.015;
      let hand; if (sp.bass) hand = _t.set(sg * (0.4 + lift * 0.8), 0.03 + 0.05 * up, -0.1); else hand = _t.set(sg * 0.15, sp.head + 0.05 + lift, -0.16);
      b.g.localToWorld(hand);
      _ikP.copy(sp.poles[i]); W(_ikP.x, _ikP.y, _ikP.z, _ikP).normalize(); armIK(G, B, i, hand, _ikP);
      // the stick (or mallet) runs from the palm to where it strikes: the snare's head near the middle, the bass drum's side head
      const t = i ? 'p' : 'n', hd = B['hand_' + t]; hd.updateMatrixWorld(true); hd.getWorldPosition(_o);
      const tip = sp.bass ? _a.set(sg * (0.145 + 0.1 * up), 0.03 - 0.03 * up, 0.0) : _a.set(sg * 0.03, sp.head + 0.012 + 0.12 * up, 0.08); b.g.localToWorld(tip);
      const L = (sp.bass ? 0.37 : 0.4) * s, dir = _f2.subVectors(tip, _o), dl = dir.length(); dir.normalize();
      aimHand(B, i, dir);
      const from = _p.copy(tip).addScaledVector(dir, -(dl < L - 0.02 * s ? L : dl + 0.02 * s));   // the stick's butt end just behind the hand
      _m.lookAt(V(0, 0, 0), _t.copy(dir).negate(), _u); _q2.setFromRotationMatrix(_m);
      const st = P.sticks[i]; st.visible = true; st.scale.setScalar(s); st.scale.z = s * Math.max(1, (dl + 0.02 * s) / L); place(st, c, from, _q2);
      B.chest.getWorldPosition(_a);   // _a reused above: restore the chest point for the other hand
    }
  }
  return B_;
})();
