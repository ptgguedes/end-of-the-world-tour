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
      return {h:[[V(-0.006, -0.004, 0.18), V(0.5, 0.35, 0.8), V(0.8, -0.35, -0.3), 0.55], [V(0.004, -0.046, 0.168), V(0.1, 0.55, 0.83), V(-1, 0.05, 0.05), 0.78]], poles:[V(-0.9, -0.6, -0.2), V(0.9, -0.6, 0)], tilt:-0.08,
        rest:{x:0.03, y:-0.13, z:0.10, z2:V(0.20, -0.93, 0.30), y2:V(0.12, 0.35, 0.93), h:[[V(-0.004, -0.02, 0.135), V(0.62, -0.72, 0.30), V(0.45, -0.05, -0.9), 0.72], [V(0.004, -0.03, 0.215), V(-0.72, -0.62, 0.30), V(-0.45, -0.05, -0.9), 0.74]], poles:[V(-0.85, -0.6, -0.35), V(0.85, -0.6, -0.35)]}};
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
      return {h:[[V(0, -0.05, 0.3), V(0.35, 0.65, 0.68), V(0.9, -0.2, -0.2), 0.7], [V(0.04, -0.06, 0.045), V(-0.1, 0.7, 0.7), V(-1, 0, 0), 0.75]], poles:[V(-0.9, -0.6, -0.1), V(0.8, -0.7, -0.2)], tilt:-0.05,
        rest:{x:-0.05, y:-0.03, z:0.10, z2:V(0.10, -0.97, 0.20), y2:V(-0.98, -0.08, 0.10), h:[[V(0, -0.045, 0.3), V(0.70, -0.45, 0.50), V(0.45, 0.05, -0.85), 0.74], [V(0.075, -0.12, 0.17), V(-0.70, -0.50, 0.42), V(-0.45, 0.05, -0.85), 0.74]], poles:[V(-0.85, -0.6, -0.35), V(0.85, -0.6, -0.35)]}};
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
      const hv = [V(0.0, -0.285, 0.055), V(0.62, -0.30, 0.72), V(0.1, -0.92, -0.32), 0.42], hb = [V(0.17, -0.80, 0.10), V(-0.62, 0.05, 0.78), V(0.08, 1, 0.02), 0.34];
      return {h:[hv, hb], scale:0.85, poles:[V(-0.95, -0.4, -0.25), V(0.95, -0.35, -0.3)], tilt:-0.05, strap:[0.03, [[-0.02, -0.40, 0.07], [0.20, -0.45, 0.06]]],
        rest:{mouth:true, x:0, y:-0.105, z:0.075, z2:V(0, -0.02, 1), y2:V(-0.03, 1, 0.02), h:[hv, hb], poles:[V(-0.95, -0.4, -0.25), V(0.95, -0.35, -0.3)]}};
    },
    sax(g, P) { const m = mats();
      lathe(g, [[0.004, 0], [0.011, 0.01], [0.01, 0.06]], m.ebony);
      tube(g, [[0, 0, 0.055], [0, -0.012, 0.09], [-0.005, -0.06, 0.12], [-0.015, -0.12, 0.12]], 0.007, m.brass);   // neck
      const bd = V(0, -0.993, -0.119), b0 = V(-0.015, -0.12, 0.12);
      const body = lathe(g, [[0.009, 0], [0.016, 0.12], [0.024, 0.26], [0.033, 0.4], [0.04, 0.48]], m.brass, 20); body.quaternion.setFromUnitVectors(V(0, 0, 1), bd); body.position.copy(b0);
      { const b = add(g, new THREE.TorusGeometry(0.1, 0.04, 12, 22, Math.PI), m.brass, -0.015, -0.597, 0.167); b.rotation.set(0, Math.PI / 2, Math.PI); }   // bow
      { const bg = new THREE.Group(); bg.position.set(-0.015, -0.6, 0.267); bg.quaternion.setFromUnitVectors(V(0, 0, 1), V(0, 0.939, 0.342)); g.add(bg); lathe(bg, flare(0, 0.22, 0.04, 0.08, 7), m.brassD, 24); add(bg, new THREE.TorusGeometry(0.08, 0.005, 6, 30), m.brass, 0, 0, 0.224); }   // bell
      P.keys = []; for (let i = 0; i < 6; i++) { const at = b0.clone().addScaledVector(bd, 0.1 + i * 0.062), r = 0.016 + 0.024 * (0.1 + i * 0.062) / 0.48; const k = add(g, new THREE.CylinderGeometry(0.011, 0.011, 0.006, 12), m.pearl); k.position.copy(at).add(V(0, -bd.z, bd.y).multiplyScalar(-r - 0.003)); aim(k, V(0, -bd.z, bd.y).negate()); P.keys.push(k); }
      const hr = [V(-0.03, -0.47, 0.085), V(0.62, -0.16, 0.76), V(0.76, 0, -0.62), 0.52], hl = [V(-0.004, -0.27, 0.105), V(-0.62, -0.10, 0.76), V(-0.76, 0, -0.62), 0.52];
      return {h:[hr, hl], poles:[V(-0.9, -0.5, -0.35), V(0.9, -0.6, -0.3)], tilt:-0.08, strap:[0.014, [[-0.012, -0.15, 0.105], [0.004, -0.15, 0.105]]],
        rest:{mouth:true, x:0.015, y:-0.24, z:0.04, z2:V(0.05, -0.05, 1), y2:V(0.10, 1, 0.05), h:[hr, hl], poles:[V(-0.9, -0.5, -0.35), V(0.9, -0.6, -0.3)]}};
    },
    clarinet(g, P) { const m = mats(), d = V(0, -0.74, 0.67).normalize(), at = (k) => d.clone().multiplyScalar(k);
      const L = (pts, mat, seg) => { const o = lathe(g, pts, mat, seg); o.quaternion.setFromUnitVectors(V(0, 0, 1), d); return o; };
      L([[0.004, 0], [0.01, 0.012], [0.012, 0.07]], m.ebony); L([[0.0125, 0.07], [0.0145, 0.085], [0.0145, 0.115], [0.0125, 0.13]], m.ebony);
      L([[0.0125, 0.13], [0.0125, 0.58]], m.ebony, 16); L(flare(0.57, 0.11, 0.0125, 0.042, 7), m.ebony, 22);
      for (const k of [0.072, 0.128, 0.3, 0.33, 0.57, 0.66]) { const r = add(g, new THREE.TorusGeometry(0.0135, 0.0022, 6, 18), m.silver); r.position.copy(at(k)); r.quaternion.setFromUnitVectors(V(0, 0, 1), d); }
      P.keys = []; for (let i = 0; i < 7; i++) { const k = add(g, new THREE.CylinderGeometry(0.004, 0.004, 0.004, 8), m.silver); k.position.copy(at(0.18 + i * 0.055)).add(V(0, 0.0095, 0.0105)); aim(k, V(0, 0.67, 0.74)); P.keys.push(k); }
      return {h:[[at(0.42), V(0.62, 0.42, 0.66), V(0.74, -0.18, -0.62), 0.5], [at(0.225), V(-0.62, 0.42, 0.66), V(-0.74, -0.18, -0.62), 0.5]], poles:[V(-0.9, -0.6, -0.1), V(0.9, -0.6, -0.1)], tilt:0,
        rest:{x:0.04, y:-0.03, z:0.10, z2:V(0.04, -0.53, 0.85), y2:V(-0.10, 0.85, 0.53), h:[[at(0.36), V(0.76, -0.50, 0.32), V(0.42, 0, -0.9), 0.78], [at(0.215), V(-0.76, -0.42, 0.32), V(-0.42, 0, -0.9), 0.78]], poles:[V(-0.85, -0.6, -0.35), V(0.85, -0.6, -0.35)]}};
    },
    drum(g, P) { const m = mats();   // marching snare, worn at the hip on a sling
      cyl(g, 0.175, 0.15, m.shellR, 0, 0, 0, 'y', 28); cyl(g, 0.172, 0.004, m.head, 0, 0.078, 0, 'y', 28);
      for (const y of [0.076, -0.076]) add(g, new THREE.TorusGeometry(0.178, 0.009, 6, 32), m.silver, 0, y, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; const l = cyl(g, 0.006, 0.13, m.silver, Math.cos(a) * 0.181, 0, Math.sin(a) * 0.181); }
      add(g, new THREE.CylinderGeometry(0.1765, 0.1765, 0.03, 32, 1, true), m.white, 0, 0.012, 0); add(g, new THREE.CylinderGeometry(0.1768, 0.1768, 0.016, 32, 1, true), m.shellB, 0, -0.016, 0);   // a white and blue band round the red shell
      P.sticks = [stick(m, false), stick(m, false)];
      return {drum:true, at:{y:-0.37, z:0.2}, pitch:0.16, head:0.08, strap:[0.03, [[-0.125, 0.07, -0.125], [0.125, 0.07, -0.125]]], poles:[V(-0.9, -0.55, -0.35), V(0.9, -0.55, -0.35)]};
    },
    bassdrum(g, P) { const m = mats();   // worn upright on the chest, beaten on both heads with felt mallets
      const sh = cyl(g, 0.27, 0.26, m.shellB, 0, 0, 0, 'x', 36);
      for (const x of [-0.131, 0.131]) { cyl(g, 0.262, 0.004, m.head, x, 0, 0, 'x', 36); const h = add(g, new THREE.TorusGeometry(0.272, 0.014, 8, 40), m.shellR, x, 0, 0); h.rotation.y = Math.PI / 2; }
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cyl(g, 0.006, 0.24, m.silver, 0, Math.cos(a) * 0.277, Math.sin(a) * 0.277, 'x'); }
      P.sticks = [stick(m, true), stick(m, true)];
      return {drum:true, bass:true, at:{y:-0.25, z:0.25}, pitch:0, strap:[0.036, [[-0.095, 0.245, -0.125], [0.095, 0.245, -0.125]]], poles:[V(-0.95, -0.35, -0.3), V(0.95, -0.35, -0.3)]};
    },
    cymbals(g, P) { const m = mats();
      P.plates = [0, 1].map(() => { const p = new THREE.Group(), d = lathe(p, [[0.0, 0.0], [0.03, 0.004], [0.04, 0.012], [0.06, 0.016], [0.17, 0.03], [0.185, 0.032]], m.bronze, 32); d.rotation.x = 0;
        cyl(p, 0.012, 0.02, m.strap, 0, 0, -0.008, 'z'); add(p, new THREE.TorusGeometry(0.03, 0.007, 6, 14), m.strap, 0, 0, -0.03); return p; });
      return {cym:true, poles:[V(-0.9, -0.55, -0.35), V(0.9, -0.55, -0.35)]};
    },
  };
  function stick(m, mallet) { const s = new THREE.Group(); const sh = cyl(s, mallet ? 0.006 : 0.0055, mallet ? 0.36 : 0.4, m.wood, 0, 0, mallet ? 0.18 : 0.2, 'z', 8);
    if (mallet) add(s, new THREE.SphereGeometry(0.038, 14, 10), m.felt, 0, 0, 0.37); else add(s, new THREE.SphereGeometry(0.009, 8, 6), m.wood, 0, 0, 0.4); s.traverse(o => { if (o.isMesh) o.castShadow = true; }); return s; }

  // ---------------------------------------------------------------- give / hide the old instrument
  const off = o => { if (o.parent) o.parent.remove(o); };
  B_.give = (c, type) => {
    if (!BUILD[type] || !c) return false; if (c.band && c.band.type === type) return true;
    if (c.band) B_.take(c);
    const g = new THREE.Group(), P = {}, spec = BUILD[type](g, P); g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.userData.instr = 1; } });
    c.band = {type, g, P, spec, w:0, slide:0, slideT:0, gap:-1}; c.root.add(g); g.visible = false; b_pts(c.band); if (spec.strap) { c.band.strap = ribbon(c, spec.strap[0]); }
    if (c.board && c.board.kind) { off(c.board.g); c.board = null; }   /* the books or the laptop go into the bag: both hands are for the instrument */
    (P.sticks || []).concat(P.plates || []).forEach(o => { o.visible = false; c.root.add(o); o.traverse(m => { if (m.isMesh) m.userData.instr = 1; }); });
    return true;
  };
  B_.take = (c) => { const b = c.band; if (!b) return; off(b.g); (b.P.sticks || []).concat(b.P.plates || []).forEach(o => off(o)); if (b.strap) { off(b.strap); b.strap.geometry.dispose(); } c.band = null; legacy(c, true); };
  function legacy(c, show) {   // the simple instrument from makeInstrument (still used before the model arrives)
    if (c.instrG) c.instrG.visible = show;
    const hide = (o) => { if (o.userData.instr) o.visible = show; };
    (c.wrists || []).forEach(w => w.children.forEach(hide));
    if (c.glb && c.glb.B) ['hand_n', 'hand_p'].forEach(n => { const hb = c.glb.B[n]; if (hb) hb.children.forEach(hide); });
  }

  // points of the instrument that must stay outside the clothes (in its own space)
  function b_pts(b) { const L = [], v = V(0, 0, 0); b.g.updateMatrixWorld(true); const inv = b.g.matrixWorld.clone().invert(); b.g.traverse(o => { if (!o.isMesh) return; const a = o.geometry.attributes.position, st = Math.max(1, Math.floor(a.count / 9)); for (let i = 0; i < a.count; i += st) L.push(v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).applyMatrix4(inv).clone()); }); b.pts = L; }
  // a carrying strap: one ribbon that lies on the shoulders of this body, behind the neck and down both sides of the chest to the two rings of the instrument
  const RN = 12;   // steps on each side
  function ribbon(c, w) { const n = RN * 2 + 1, g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
    const m = new THREE.Mesh(g, M.strapR || (M.strapR = stdMat({color:0x1d2433, roughness:0.8, side:THREE.DoubleSide}))); m.frustumCulled = false; m.castShadow = true; m.visible = false; m.userData.instr = 1; m.w = w; c.root.add(m); return m; }
  const rP = Array.from({length:RN * 2 + 1}, () => V(0, 0, 0)), rT = V(0, 0, 0), rW = V(0, 0, 0), rNn = V(0, 0, 0), rC = V(0, 0, 0);
  function drawStrap(c, b, B, s) {
    const m = b.strap, path = MOVES.strapPath(c, m.w > 0.02 ? 0.082 : 0.062); if (!path) { m.visible = false; return; } m.visible = true; const K = path.length, Bd = MOVES.outline(c), iv = 1 / (c.root.scale.y || 1);
    for (let sd = 0; sd < 2; sd++) { const sg = sd ? 1 : -1, end = b.spec.strap[1][sd]; rT.set(end[0], end[1], end[2]); b.g.localToWorld(rT); B.chest.worldToLocal(rT).add(Bd.ch);   /* the ring, in the space of the chest at rest */
      let last = K - 1; while (last > 3 && path[last][1] < rT.y + 0.05) last--;   /* the strap follows the chest down to just above the ring */
      for (let i = 0; i <= RN; i++) { const u = i / RN, k = u * (last + 1), a = Math.min(last, Math.floor(k)), f = k - a, p = path[a], q = a < last ? path[a + 1] : null, o = rP[RN + sg * i]; const x0 = i ? sg * p[0] : 0;
        if (q) o.set(sg * (p[0] + (q[0] - p[0]) * f), p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f); else o.set(x0 + (rT.x - x0) * f, p[1] + (rT.y - p[1]) * f, p[2] + (rT.z - p[2]) * f);
        if (!i) o.x = 0; if (!q && f > 0 && f < 1) { const z = MOVES.frontZ(Bd, o.x, o.y) + 0.006; if (o.z < z) o.z = z; } } }
    const A = m.geometry.attributes.position, N = m.geometry.attributes.normal; for (let i = 0; i <= RN * 2; i++) { const p = rP[i], a = rP[Math.max(0, i - 1)], q = rP[Math.min(RN * 2, i + 1)]; rC.subVectors(q, a).normalize(); rNn.set(p.x * 0.4, Math.max(0, p.y - Bd.nk.y + 0.1) * 6, p.z - (path[0][2] + 0.02) * 0.5).normalize(); rNn.addScaledVector(rC, -rNn.dot(rC)).normalize(); rW.crossVectors(rC, rNn).multiplyScalar(m.w * 0.5);
      for (let j = 0; j < 2; j++) { rT.copy(p).addScaledVector(rW, j ? 1 : -1).addScaledVector(rNn, 0.004).sub(Bd.ch); B.chest.localToWorld(rT); c.root.worldToLocal(rT); A.setXYZ(i * 2 + j, rT.x, rT.y, rT.z); } B.chest.getWorldQuaternion(_hq); rT.copy(rNn).applyQuaternion(_hq); c.root.getWorldQuaternion(_hp); rT.applyQuaternion(_hp.invert()); N.setXYZ(i * 2, rT.x, rT.y, rT.z); N.setXYZ(i * 2 + 1, rT.x, rT.y, rT.z); }
    A.needsUpdate = N.needsUpdate = true;
  }
  // ---------------------------------------------------------------- per frame, after the body pose (called from syncGlb)
  const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qr = new THREE.Quaternion(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
  const _f2 = V(0, 0, 0), _o = V(0, 0, 0), _p = V(0, 0, 0), _t = V(0, 0, 0), _a = V(0, 0, 0), _b = V(0, 0, 0), _f = V(0, 0, 0), _u = V(0, 0, 0), _l = V(0, 0, 0), _h = V(0, 0, 0), _n = V(0, 0, 0), _g = V(0, 0, 0), _w = V(0, 0, 0), _z = V(0, 0, 0);
  const _hq = new THREE.Quaternion(), _hp = new THREE.Quaternion();
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function place(obj, c, pos, q) { c.root.getWorldQuaternion(_qr); obj.quaternion.copy(_qr).invert().multiply(q); obj.position.copy(c.root.worldToLocal(_t.copy(pos))); }
  const W = (x, y, z, out) => out.copy(_l).multiplyScalar(x).addScaledVector(_u, y).addScaledVector(_f, z);   // the player's left, up, forward -> world
  const Wv = (v, out) => W(v.x, v.y, v.z, out);
  // a hand closes round the point g (world): fingers along f, palm looking along n. The middle of the palm goes there, the wrist stays behind it
  function hold(c, G, i, g, f, n, pole, curl, s) { const L = (G.mv && G.mv.hs[i] ? G.mv.hs[i].len : 0.17) * s; f.normalize(); n.addScaledVector(f, -n.dot(f)).normalize(); _w.copy(g).addScaledVector(f, -0.47 * L).addScaledVector(n, -0.026 * s); return MOVES.holdAt(c, i, _w, pole.normalize(), f, n, curl); }
  // how far forward the instrument must move so that no part of it is inside the clothes (world metres)
  function clear(c, B, b, pos, q, k, r) { let m = 0; const Bd = MOVES.outline(c); MOVES.gapSet(B); for (const p of b.pts) { _z.copy(p).multiplyScalar(k).applyQuaternion(q).add(pos); const d = MOVES.gapAt(B, Bd, _z, r); if (d > m) m = d; } return m; }
  B_.ik = (c, G, B) => {
    const b = c.band; if (!b || !B.head || !B.chest || typeof MOVES === 'undefined') return; const I = _ik; c.root.updateMatrixWorld(true); I.s = B.hips.getWorldScale(I.r).y; const s = I.s, rs = c.root.scale.y || 1;
    if (!b.shown) { b.shown = true; b.g.visible = !b.spec.cym; legacy(c, false); }
    const dt = Math.min(0.05, c.dt || 0.016), play = c.bandPlay ? 1 : 0; b.w += (play - b.w) * (1 - Math.exp(-dt * 5)); const w = sm(b.w);
    const beat = c.bandBeat !== undefined ? c.bandBeat : c.t * 2.133, sw = Math.sin(beat * Math.PI);   // sway on the beat
    // the body's frame: facing of the chest, levelled (instruments stay upright when the chest breathes or leans a little)
    B.chest.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q); _f.y *= 0.3; _f.normalize(); _u.set(0, 1, 0); _l.crossVectors(_u, _f).normalize(); _u.crossVectors(_f, _l).normalize();   // _l: the player's left
    _m.makeBasis(_l, _u, _f); _q.setFromRotationMatrix(_m);
    B.head.getWorldPosition(_h); B.chest.getWorldPosition(_a); const sp = b.spec, k = s * (sp.scale || 1);
    if (sp.drum || sp.cym) { drums(c, G, B, b, s, rs, w, beat); if (b.strap) drawStrap(c, b, B, s); return; }
    // winds: the mouthpiece at the lips when playing; at rest the instrument comes down in front of the body, always outside the clothes
    if (!b.lip) { const Q = typeof FACES !== 'undefined' && FACES.mouthOf(c); if (Q || (b.lipN = (b.lipN || 0) + 1) > 40) b.lip = Q || [0.03, 0.1]; } const lip = b.lip || [0.03, 0.1], R = sp.rest;
    const mouth = _o.set(0, lip[0], lip[1] + 0.004); B.head.localToWorld(mouth);
    const pitchPlay = sp.tilt + (b.type === 'trumpet' ? -0.05 * Math.max(0, Math.sin(beat * Math.PI * 0.5)) : 0) + (b.type === 'sax' || b.type === 'clarinet' ? 0.05 * sw : 0) - (b.lean || 0), roll = b.type === 'sax' ? 0.06 * sw : b.type === 'tuba' ? 0.03 * sw : 0;
    _q2.copy(_q).multiply(_qr.setFromEuler(_e.set(pitchPlay, b.type === 'trombone' ? 0.04 : 0, roll, 'YXZ')));
    // at rest: its own axes laid along the body's
    const br = 0.004 * Math.sin(c.t * 1.7), rest = _b.copy(R.mouth ? mouth : _a).add(W(R.x * s, (R.y + br) * s, R.z * s, _p)); Wv(R.z2, _g).normalize(); Wv(R.y2, _n); _n.addScaledVector(_g, -_n.dot(_g)).normalize(); _w.crossVectors(_n, _g); _m.makeBasis(_w, _n, _g); _q3.setFromRotationMatrix(_m);
    if (b.gap < 0 || (b.gn = (b.gn || 0) + 1) % 4 === 0) { const g = clear(c, B, b, rest, _q3, k, 0.014 * s); b.gapT = g; if (b.gap < 0) b.gap = g;
      /* while playing the mouthpiece stays at the lips: a long instrument swings its lower end forward instead */
      if (w > 0.02 && (b.type === 'tuba' || b.type === 'sax' || b.type === 'clarinet')) { let t = 0; const Bd = MOVES.outline(c); MOVES.gapSet(B); for (const p of b.pts) { if (p.y > -0.12) continue; _z.copy(p).multiplyScalar(k).applyQuaternion(_q2).add(mouth); const d = MOVES.gapAt(B, Bd, _z, 0.012 * s); if (d > 0) t = Math.max(t, d / Math.max(0.12, mouth.y - _z.y)); } b.leanT = Math.min(0.5, (b.lean || 0) + t - (t ? 0 : 0.012)); if (b.leanT < 0) b.leanT = 0; } }
    b.gap += ((b.gapT || 0) - b.gap) * (1 - Math.exp(-dt * 6)); b.lean = (b.lean || 0) + ((b.leanT || 0) - (b.lean || 0)) * (1 - Math.exp(-dt * 6));
    rest.addScaledVector(_f, b.gap); const pos = _p.copy(rest).lerp(mouth, w); if (w > 0.01 && w < 0.99) pos.addScaledVector(_f, 0.10 * s * Math.sin(w * Math.PI));   /* up and down in a small arc in front of the chest */
    _q2.slerp(_q3, 1 - w); if (b.type === 'tuba') pos.addScaledVector(_u, 0.012 * Math.max(0, Math.cos(beat * Math.PI)) * s * w);
    b.g.scale.setScalar(k / rs); place(b.g, c, pos, _q2); b.g.updateMatrixWorld(true);
    // moving parts
    if (b.P.valves) b.P.valves.forEach((v, i) => { const on = w > 0.5 && ((Math.floor(beat * 2) + i * 3) % 4 === 0 || (Math.floor(beat * 2 + 1.3) * 7 + i) % 5 === 0); v.position.y = (b.type === 'tuba' ? -0.305 : 0.02) - (on ? 0.012 : 0); });
    if (b.P.slide) { if (beat - b.slideT > 0.5 || beat < b.slideT) { b.slideT = Math.floor(beat * 2) / 2; const n = Math.floor(beat * 2); b.slideGoal = w > 0.5 ? [0.0, 0.1, 0.22, 0.05, 0.3, 0.14, 0.02, 0.18][n % 8] : 0; }
      if (w < 0.5) b.slideGoal = 0; b.slide += ((b.slideGoal || 0) - b.slide) * (1 - Math.exp(-dt * 18)); b.P.slide.position.z = b.slide; }
    if (b.P.keys) b.P.keys.forEach((q, i) => { q.scale.y = w > 0.5 && (Math.floor(beat * 2) + i) % 3 === 0 ? 0.4 : 1; });
    // hands on the instrument: from the way it is played to the way it is carried
    for (let i = 0; i < 2; i++) { const A = sp.h[i], Z = R.h[i], own = A === Z; const g = _t.copy(Z[0]).lerp(A[0], w); if (b.type === 'trombone' && i === 0) g.z += b.slide; b.g.localToWorld(g); _g.copy(g);
      const f = _f2.copy(A[1]).applyQuaternion(_q2), n = _n.copy(A[2]).applyQuaternion(_q2); if (!own) { const e = w; f.multiplyScalar(e).addScaledVector(Wv(Z[1], _z), 1 - e); n.multiplyScalar(e).addScaledVector(Wv(Z[2], _z), 1 - e); }
      _z.copy(R.poles[i]).lerp(sp.poles[i], w); Wv(_z, _ikP); hold(c, G, i, _g, f, n, _ikP, Z[3] + (A[3] - Z[3]) * w, s); }
    if (b.strap) drawStrap(c, b, B, s);
  };
  // drums and cymbals: carried on the body; the sticks strike in time, the plates crash on the beat
  function drums(c, G, B, b, s, rs, w, beat) {
    const sp = b.spec, P = b.P, dt = Math.min(0.05, c.dt || 0.016);
    if (sp.cym) {   // crash on beats 2 and 4 when playing, then the plates open to the audience; at rest they lie against the body, one half over the other, the backs of the hands outside
      const ph = (beat % 2) / 2, hit = Math.exp(-ph * 9), op = sm(ph < 0.75 ? ph / 0.75 : 1 - (ph - 0.75) / 0.25), open = 0.03 + 0.19 * op, Bd = MOVES.outline(c);
      if (b.gap < 0 || (b.gn = (b.gn || 0) + 1) % 4 === 0) { let m = 0; MOVES.gapSet(B); for (const [x, y] of [[0, 0], [0.12, 0], [-0.12, 0], [0, 0.15], [0, -0.15], [0.1, -0.12], [-0.1, -0.12], [0.2, 0], [-0.2, 0]]) { _z.copy(_a).add(W(x * s, (-0.30 + y) * s, 0.05 * s, _p)); m = Math.max(m, MOVES.gapAt(B, Bd, _z, 0.012 * s)); } b.gapT = m; if (b.gap < 0) b.gap = m; } b.gap += (b.gapT - b.gap) * (1 - Math.exp(-dt * 6));
      for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1, pl = P.plates[i];
        _o.copy(_a).add(W(sg * 0.105 * s, (-0.30 + 0.006 * Math.sin(c.t * 1.7)) * s, 0.05 * s + b.gap + (i ? 0.036 : 0.004) * s, _p)); _b.copy(_a).add(W(sg * open * s, (-0.05 + 0.05 * op + 0.02 * hit * -sg) * s, 0.36 * s, _p)); _o.lerp(_b, w);   /* the middle of the plate */
        /* the side of the strap looks: forward at rest, outwards in the crash */ const a = sg * (0.24 + (1.45 - 0.75 * op - 0.24) * w); W(Math.sin(a), 0.10 * (1 - w) + 0.12 * op * w, Math.cos(a), _n).normalize(); if (w > 0.3) { W(sg * Math.sin(1.52 + 0.55 * op), 0.10 * op, Math.cos(1.52 + 0.55 * op), _g).normalize(); _n.lerp(_g, sm((w - 0.3) / 0.7)).normalize(); }
        _q2.setFromUnitVectors(_g.set(0, 0, -1), _n); pl.visible = true; pl.scale.setScalar(s / rs); place(pl, c, _o, _q2);
        _g.copy(_o).addScaledVector(_n, 0.030 * s); const f = W(-sg * 0.80 * (1 - w), -0.60 * (1 - w) + 0.70 * w, 0.72 * w, _f2), n = _p.copy(_n).negate(); _ikP.copy(sp.poles[i]); Wv(_ikP, _z); _ikP.copy(_z); hold(c, G, i, _g, f, n, _ikP, 0.62, s); }
      return;
    }
    // the drum hangs from the shoulders, just in front of this body (bass drum: before the chest)
    _q2.copy(_q).multiply(_qr.setFromEuler(_e.set(sp.pitch, 0, 0, 'YXZ'))); const pos = _b.copy(_a).add(W(0, sp.at.y * s, sp.at.z * s, _p));
    if (b.gap < 0 || (b.gn = (b.gn || 0) + 1) % 4 === 0) { b.gapT = clear(c, B, b, pos, _q2, s, 0.012 * s); if (b.gap < 0) b.gap = b.gapT; } b.gap += (b.gapT - b.gap) * (1 - Math.exp(-dt * 6)); pos.addScaledVector(_f, b.gap);
    b.g.visible = true; b.g.scale.setScalar(s / rs); place(b.g, c, pos, _q2); b.g.updateMatrixWorld(true);
    for (let i = 0; i < 2; i++) { const sg = i ? 1 : -1;
      // stroke: 16ths alternating on the snare when playing, quarter notes on the bass drum (right) with the left on the off-beat; at rest the sticks lie on the head, the mallets on top of the big drum
      const rate = sp.bass ? 1 : 2, ph = ((beat * rate + (i ? 0.5 : 0)) % 1 + 1) % 1, up = ph < 0.12 ? 1 - ph / 0.12 : sm((ph - 0.12) / 0.88);
      const hand = _g, tip = _o; if (sp.bass) { hand.set(sg * (0.255 + 0.05 * up), 0.10 + 0.05 * up, -0.17); tip.set(sg * (0.172 + 0.10 * up), 0.01 + 0.03 * up, 0.02); _t.set(sg * 0.085, 0.312, -0.10); _p.set(sg * 0.035, 0.300, 0.13); }
      else { hand.set(sg * 0.135, sp.head + 0.065 + 0.06 * up, -0.165); tip.set(sg * 0.03, sp.head + 0.012 + 0.12 * up, 0.075); _t.set(sg * 0.118, sp.head + 0.046, -0.175); _p.set(sg * 0.03, sp.head + 0.014, 0.075); }
      hand.lerpVectors(_t, hand.clone(), w); tip.lerpVectors(_p, tip.clone(), w); b.g.localToWorld(hand); b.g.localToWorld(tip);
      const dir = _f2.subVectors(tip, hand).normalize(), L = (sp.bass ? 0.37 : 0.4) * s; _z.copy(tip).addScaledVector(dir, -L); _m.lookAt(V(0, 0, 0), _t.copy(dir).negate(), _u); _q3.setFromRotationMatrix(_m); const st = P.sticks[i]; st.visible = true; st.scale.setScalar(s / rs); place(st, c, _z, _q3);
      Wv(sp.poles[i], _ikP); W(-sg * 0.35, -1, 0, _n); W(-sg * 0.30, 0, 0, _p).add(dir); hold(c, G, i, hand, _p, _n, _ikP, 0.8, s); }
  }
  // ---------------------------------------------------------------- the reporter's microphone: a black interview mic with a steel grille, a satin barrel and the WORLD NEWS cube on its neck.
  // Local axis: +y up through the head of the mic; the origin is the middle of the grille
  function micModel() {
    const g = new THREE.Group(), e = env(), S = (o) => new THREE.MeshStandardMaterial(Object.assign({envMap:e, envMapIntensity:1.1}, o, {color:new THREE.Color(o.color).convertSRGBToLinear()}));
    const mesh2 = canvasTex(256, 128, (c, w, h) => { c.fillStyle = '#23262b'; c.fillRect(0, 0, w, h); for (let y = 0; y < 22; y++) for (let x = 0; x < 45; x++) { const X = (x + (y % 2) * 0.5) * w / 44, Y = y * h / 21; c.fillStyle = '#8d949e'; c.beginPath(); c.arc(X, Y, 2.5, 0, 7); c.fill(); c.fillStyle = '#0b0c0e'; c.beginPath(); c.arc(X, Y, 1.7, 0, 7); c.fill(); } });
    const grille = S({color:0xffffff, map:mesh2, bumpMap:mesh2, bumpScale:0.002, metalness:0.75, roughness:0.38}), steel = S({color:0xd7dce2, metalness:0.95, roughness:0.16}), satin = S({color:0x17191d, metalness:0.45, roughness:0.42}), rubber = S({color:0x0b0c0e, metalness:0.05, roughness:0.85});
    const turnY = (pts, m, seg = 32) => { const o = new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), m); o.castShadow = true; g.add(o); return o; };
    { const p = []; for (let i = 0; i <= 14; i++) { const a = -0.95 + i / 14 * (Math.PI / 2 + 0.95); p.push([Math.cos(a) * 0.0265, Math.sin(a) * 0.03]); } turnY(p, grille); }
    turnY([[0.0268, -0.0035], [0.0285, -0.0025], [0.029, 0], [0.0285, 0.0025], [0.0268, 0.0035]], steel); turnY([[0.0155, -0.0245], [0.02, -0.027], [0.0205, -0.034], [0.0175, -0.037]], steel);
    turnY([[0.0172, -0.036], [0.0168, -0.12], [0.0158, -0.2], [0.0148, -0.262], [0.0155, -0.268], [0.0155, -0.274], [0, -0.276]], satin); for (const y of [-0.128, -0.262]) turnY([[0.0166, y + 0.0022], [0.0176, y + 0.001], [0.0176, y - 0.001], [0.0166, y - 0.0022]], steel);
    turnY([[0.006, -0.274], [0.0066, -0.29], [0.005, -0.3], [0, -0.3]], rubber, 12); { const sw = new THREE.Mesh(new THREE.BoxGeometry(0.009, 0.02, 0.004), steel); sw.position.set(0, -0.145, 0.0172); g.add(sw); const led = new THREE.Mesh(new THREE.SphereGeometry(0.0022, 8, 6), new THREE.MeshBasicMaterial({color:0x35ff6a})); led.position.set(0, -0.131, 0.0168); g.add(led); }
    // the cube: a soft-edged block, each side printed with the channel's mark
    const w = 0.066, h = 0.056, r = 0.008, sh = new THREE.Shape(), a = w / 2 - r; sh.moveTo(-a, -w / 2); sh.lineTo(a, -w / 2); sh.absarc(a, -a, r, -Math.PI / 2, 0, false); sh.lineTo(w / 2, a); sh.absarc(a, a, r, 0, Math.PI / 2, false); sh.lineTo(-a, w / 2); sh.absarc(-a, a, r, Math.PI / 2, Math.PI, false); sh.lineTo(-w / 2, -a); sh.absarc(-a, -a, r, Math.PI, Math.PI * 1.5, false);
    const cg = new THREE.ExtrudeGeometry(sh, {depth:h - 0.006, bevelEnabled:true, bevelThickness:0.003, bevelSize:0.003, bevelSegments:3, curveSegments:6}); cg.rotateX(-Math.PI / 2); const cube = new THREE.Mesh(cg, S({color:0xc4001a, metalness:0.05, roughness:0.28})); cube.position.y = -0.099; cube.castShadow = true; g.add(cube);
    const art = canvasTex(512, 432, (c, W, H) => { c.fillStyle = '#d4001c'; c.fillRect(0, 0, W, H); const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,0,8,.3)'); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.strokeStyle = '#fff'; c.lineWidth = 9; c.beginPath(); c.arc(W / 2, 92, 62, 0, 7); c.stroke(); c.lineWidth = 6; for (const k of [0.36, 0.75]) { c.beginPath(); c.ellipse(W / 2, 92, 62 * k, 62, 0, 0, 7); c.stroke(); } for (const y of [-30, 0, 30]) { const q = Math.sqrt(62 * 62 - y * y); c.beginPath(); c.moveTo(W / 2 - q, 92 + y); c.lineTo(W / 2 + q, 92 + y); c.stroke(); }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '700 128px Oswald, "Arial Narrow", sans-serif'; c.fillText('WORLD', W / 2, 232, W - 50); c.fillStyle = '#fff'; c.fillRect(26, 304, W - 52, 106); c.fillStyle = '#14161a'; c.font = '700 104px Oswald, "Arial Narrow", sans-serif'; c.fillText('NEWS', W / 2, 362, W - 90); });
    const am = S({color:0xffffff, map:art, roughness:0.26, metalness:0.05}); for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.0506), am); const t = k * Math.PI / 2; f.position.set(Math.sin(t) * (w / 2 + 0.0034), -0.0735, Math.cos(t) * (w / 2 + 0.0034)); f.rotation.y = t; g.add(f); }
    return g;
  }
  B_.giveMic = (c) => { const g = micModel(); g.visible = false; c.root.add(g); c.mic = {g, k:1}; return g; };
  // the model's hand is flat (no finger bones): in a copy of its mesh the fingers are rolled round a bar held across the palm. Bind pose: arm out along -x, thumb up (+y), palm forward (+z)
  function grip(c, B, m) {
    const sk = c.glbSk, S = sk.skeleton, hs = typeof MOVES !== 'undefined' ? MOVES.handIdx(sk, 'n') : new Set([S.bones.indexOf(B.hand_n)]), bi = S.bones.indexOf(B.hand_n), M = S.boneInverses[bi].clone().invert(), H = V(0, 0, 0).setFromMatrixPosition(M), g = sk.geometry.clone(), p = g.attributes.position, nr = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, T0 = 0.068, R0 = 0.03;
    { const sh = V(0, 0, 0).setFromMatrixPosition(S.boneInverses[S.bones.indexOf(B.upperarm_n)].clone().invert()), sx = Math.abs(sh.x), hx = Math.abs(H.x), st = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };   // tailored sleeves: this model's are ballooned
      for (let i = 0; i < p.count; i++) { const x = Math.abs(p.getX(i)); if (x < sx - 0.03 || Math.abs(p.getY(i) - sh.y) > 0.16) continue; const k = 1 - 0.24 * st(sx - 0.03, sx + 0.08, x) * (1 - st(hx - 0.1, hx - 0.01, x)); p.setY(i, sh.y + (p.getY(i) - sh.y) * k); p.setZ(i, sh.z + (p.getZ(i) - sh.z) * k); } }
    for (let i = 0; i < p.count; i++) { let w = 0; for (const k of ['getX', 'getY', 'getZ', 'getW']) if (hs.has(si[k](i))) w += sw[k](i); if (w < 0.5) continue; const t = H.x - p.getX(i), y = p.getY(i) - H.y, e = p.getZ(i) - H.z;
      if (y > 0.027 && t > 0.028 && t < 0.1) { p.setZ(i, p.getZ(i) + 0.016 * Math.min(1, (y - 0.027) / 0.02)); continue; } if (t <= T0) continue;
      const a = Math.min(3.6, (t - T0) / R0), q = R0 - e * 0.75, sn = Math.sin(a), cs = Math.cos(a), nx = -nr.getX(i), nz = nr.getZ(i); p.setX(i, H.x - (T0 + sn * q)); p.setZ(i, H.z + R0 - cs * q); nr.setX(i, -(nx * cs - nz * sn)); nr.setZ(i, nx * sn + nz * cs); }
    for (const [n, k] of [['upperarm_n', 1], ['upperarm_p', -1]]) { const b = B[n], pi = S.bones.indexOf(b.parent); if (pi >= 0) b.position.add(V(0.032 * k, -0.012, 0).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(S.boneInverses[pi]))); }   // and its shoulders too wide
    sk.geometry = g; const q0 = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(-1, 0, 0), V(0, 0, 1), V(0, 1, 0))).invert(); m.bind = q0.multiply(new THREE.Quaternion().setFromRotationMatrix(M));
  }
  const _mx = V(0, 0, 0), _my = V(0, 0, 0), _mz = V(0, 0, 0);
  B_.micIK = (c, G, B) => {   // held in the right hand just below the lips, tilted out so the cube faces the camera; it follows the head
    const m = c.mic; if (!B.head || !B.chest) return; c.root.updateMatrixWorld(true); const s = B.hips.getWorldScale(_ik.r).y; _ik.s = s;
    B.head.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q); _f.y *= 0.4; _f.normalize(); _u.set(0, 1, 0); _l.crossVectors(_u, _f).normalize(); B.head.getWorldPosition(_h);
    const at = (x, y, z, out) => out.copy(_h).addScaledVector(_l, x * s).addScaledVector(_u, y * s).addScaledVector(_f, z * s), id = String(c.glbT && c.glbT.url).split('/').pop().replace('.glb', ''), mo = typeof MOUTH_AT !== 'undefined' && MOUTH_AT[id],
    FM = typeof FACES !== 'undefined' && FACES.mouthOf ? FACES.mouthOf(c) : null; if (FM && !m.fm) { m.fm = FM; } const my = m.fm ? m.fm[0] : mo && m.hy === undefined ? (m.hy = mo[0] - (c.glbSk.skeleton.boneInverses[c.glbSk.skeleton.bones.indexOf(B.head)].clone().invert().elements[13])) : m.hy !== undefined ? m.hy : 0.03, mz = m.fm ? m.fm[1] : mo ? mo[1] : 0.12;
    at(-0.03, my - 0.058, mz + 0.062, _o); const bob = 0.004 * Math.sin(c.t * 2.3); _o.y += bob * s;   // the grille: a few centimetres in front of the chin, the mouth stays in view
    _my.copy(_u).multiplyScalar(0.9).addScaledVector(_f, -0.3).addScaledVector(_l, 0.22).normalize(); _mz.copy(_f).addScaledVector(_l, -0.12).addScaledVector(_my, -_f.dot(_my)).normalize(); _mz.addScaledVector(_my, -_mz.dot(_my)).normalize(); _mx.crossVectors(_my, _mz).normalize(); _m.makeBasis(_mx, _my, _mz); _q2.setFromRotationMatrix(_m);
    const z = s * 1.12; m.g.visible = true; m.g.scale.setScalar(z / c.root.scale.y); place(m.g, c, _o, _q2);
    // hands with fingers of their own: a real fist round the barrel, thumb up along it, the back of the hand outwards, elbow low and close to the body
    if (typeof MOVES !== 'undefined' && c.glbSk.geometry.userData.fingers && c.glbSk.geometry.userData.fingers.n && !/npc_journalist/.test(id)) { const L = (G.mv && G.mv.hs[0] ? G.mv.hs[0].len : 0.17) * s, d = _a.copy(_l).multiplyScalar(0.55).addScaledVector(_f, 0.30).addScaledVector(_u, 0.10); d.addScaledVector(_my, -d.dot(_my)).normalize(); const n = _b.crossVectors(_my, d).normalize();
      _t.copy(_o).addScaledVector(_my, -0.150 * z).addScaledVector(d, -0.50 * L).addScaledVector(n, -0.034 * s); _ikP.copy(_l).multiplyScalar(-0.55).addScaledVector(_u, -1).addScaledVector(_f, -0.05).normalize(); if (MOVES.holdAt(c, 0, _t, _ikP, d, n, 0.74)) return; }
if (!m.bind) grip(c, B, m);
    // the palm closes on the barrel under the cube: fingers run round the front, knuckles out, thumb up along it
    const d = _a.copy(_l).multiplyScalar(0.7).addScaledVector(_f, 0.6); d.addScaledVector(_my, -d.dot(_my)).normalize(); const n = _b.crossVectors(_my, d).normalize();
    _t.copy(_o).addScaledVector(_my, -0.182 * z).addScaledVector(d, -0.068 * s).addScaledVector(n, -0.03 * s); _ikP.copy(_l).multiplyScalar(-0.35).addScaledVector(_u, -0.9).addScaledVector(_f, -0.15).normalize(); armIK(G, B, 0, _t, _ikP);
    const hd = B.hand_n; _q2.setFromRotationMatrix(_m.makeBasis(d, n, _my)).multiply(m.bind); hd.parent.getWorldQuaternion(_hp); hd.quaternion.copy(_hp.invert().multiply(_q2)); hd.updateMatrixWorld(true);
  };
  // ---------------------------------------------------------------- the reporter's clipboard: along the left forearm, its lower edge at the waist, turned to her eyes; the hand holds it from below, thumb on top
  function boardModel() { const g = new THREE.Group(), S = p => new THREE.MeshStandardMaterial(p), add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; };
    const rr = (w, h, r) => { const q = new THREE.Shape(), a = w / 2, b = h / 2; q.moveTo(-a + r, -b); q.lineTo(a - r, -b); q.quadraticCurveTo(a, -b, a, -b + r); q.lineTo(a, b - r); q.quadraticCurveTo(a, b, a - r, b); q.lineTo(-a + r, b); q.quadraticCurveTo(-a, b, -a, b - r); q.lineTo(-a, -b + r); q.quadraticCurveTo(-a, -b, -a + r, -b); return q; };
    add(new THREE.ExtrudeGeometry(rr(0.225, 0.312, 0.012), {depth:0.0028, bevelEnabled:true, bevelThickness:0.0008, bevelSize:0.0008, bevelSegments:2, curveSegments:6}), S({color:0x1b2436, roughness:0.42, metalness:0.05}), 0, 0, -0.0028);
    const sheet = canvasTex(420, 594, (q, w, h) => { q.fillStyle = '#fdfcf7'; q.fillRect(0, 0, w, h); q.fillStyle = '#d6001c'; q.fillRect(0, 0, w, 58); q.fillStyle = '#fff'; q.font = '700 34px Oswald, sans-serif'; q.textAlign = 'left'; q.textBaseline = 'middle'; q.fillText('WORLD NEWS', 24, 31); q.fillStyle = '#20262e'; q.font = '700 24px Oswald, sans-serif'; q.fillText('LIVE · 11-N', 24, 92); q.fillStyle = '#5a6470'; for (let i = 0; i < 17; i++) q.fillRect(24, 126 + i * 25, (w - 48) * (i % 5 === 4 ? 0.46 : 0.86 + 0.13 * Math.sin(i * 7)), 7); q.fillStyle = 'rgba(255,214,40,.55)'; q.fillRect(20, 219, w * 0.7, 17); q.fillRect(20, 369, w * 0.52, 17); q.strokeStyle = '#1f55c0'; q.lineWidth = 3.4; q.beginPath(); q.ellipse(150, 330, 84, 17, -0.05, 0, 7); q.stroke(); });
    const pages = new THREE.Group(); g.add(pages); for (const [dx, a] of [[0.0015, 0.012], [0, 0]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.283), S({map:sheet, roughness:0.85})); m.position.set(dx, -0.007, a ? 0.0014 : 0.0022); m.rotation.z = a; pages.add(m); }
    const st = S({color:0xc9ced4, metalness:0.85, roughness:0.28}); add(new THREE.BoxGeometry(0.1, 0.026, 0.006), st, 0, 0.142, 0.005); const roll = add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.1, 14), st, 0, 0.155, 0.006); roll.rotation.z = Math.PI / 2; add(new THREE.BoxGeometry(0.044, 0.018, 0.003), st, 0, 0.162, 0.011).rotation.x = -0.5;
    const pen = new THREE.Group(); const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0042, 0.115, 12), S({color:0x1f55c0, roughness:0.3})); pen.add(b1); const b2 = new THREE.Mesh(new THREE.ConeGeometry(0.0042, 0.013, 12), st); b2.position.y = -0.064; b2.rotation.x = Math.PI; pen.add(b2); pen.rotation.z = Math.PI / 2; pen.position.set(0.004, 0.166, 0.013); g.add(pen); g.userData.pages = pages; return g; }
  B_.giveBoard = c => { const g = boardModel(); g.visible = false; c.root.add(g); c.board = {g, side:1}; return g; };
  // what people of the street carry in front of them on one forearm: the engineer's rugged tablet, an open laptop, a stack of books. One geometry each, a lit screen where there is one
  let scrT = null; const screens = () => scrT || (scrT = [canvasTex(256, 176, (q, w, h) => { q.fillStyle = '#0d1c2c'; q.fillRect(0, 0, w, h); q.fillStyle = '#1f6fd6'; q.fillRect(0, 0, w, 20); q.strokeStyle = '#6fd0ff'; q.lineWidth = 2; for (let i = 0; i < 3; i++) { q.strokeRect(14 + i * 46, 38, 36, 52); q.beginPath(); q.moveTo(32 + i * 46, 90); q.lineTo(32 + i * 46, 112); q.lineTo(150, 112); q.stroke(); } q.strokeStyle = '#ffd65a'; q.beginPath(); for (let x = 0; x < 84; x += 4) q.lineTo(162 + x, 70 + Math.sin(x * 0.18) * 16); q.stroke(); q.fillStyle = '#57e0a0'; for (let i = 0; i < 6; i++) q.fillRect(162 + i * 14, 150 - (i * 37 % 40), 9, 10 + (i * 37 % 40)); q.fillStyle = 'rgba(255,255,255,.7)'; for (let i = 0; i < 4; i++) q.fillRect(14, 124 + i * 11, 90 - (i * 31) % 40, 4); }),
    canvasTex(256, 160, (q, w, h) => { q.fillStyle = '#10151d'; q.fillRect(0, 0, w, h); const C = ['#7fd0ff', '#ffd65a', '#9dffc4', '#ff9ec0', '#c8d2dc']; for (let i = 0; i < 15; i++) { let x = 12 + (i * 7 % 4) * 12; for (let k = 0; k < 4; k++) { const l = 14 + (i * 13 + k * 29) % 38; q.fillStyle = C[(i + k * 2) % 5]; q.fillRect(x, 10 + i * 10, l, 4); x += l + 6; } } })].map(t => new THREE.MeshBasicMaterial({map:t, toneMapped:false})));
  const carryG = {tablet:() => KIT.geo('cr_tablet', b => { b.mat('wax', 0.6, 0.05).rbox(0.272, 0.192, 0.016, 0.012, 0, 0, 0, 0x202327); b.rbox(0.256, 0.176, 0.018, 0.004, 0, 0, 0.0008, 0x0a0b0d); for (const x of [-1, 1]) for (const y of [-1, 1]) b.rbox(0.040, 0.040, 0.024, 0.009, x * 0.122, y * 0.082, 0, 0xf2b400); b.rbox(0.10, 0.012, 0.020, 0.004, 0, 0.094, 0, 0xf2b400); return b; }),
    laptop:() => KIT.geo('cr_laptop', b => { b.mat('metal', 0.38, 0.65).rbox(0.30, 0.205, 0.013, 0.006, 0, 0, 0, 0x9aa2ab); b.mat('wax', 0.6, 0); for (let r = 0; r < 5; r++) for (let q = 0; q < 12; q++) b.rbox(0.0185, 0.0165, 0.003, 0.0015, -0.121 + q * 0.022, 0.070 - r * 0.020, 0.0072, 0x1c1f24); b.rbox(0.085, 0.050, 0.002, 0.002, 0, -0.066, 0.0068, 0x868e97); b.at(0, 0.104, 0.004, 1.92, 0, 0); b.mat('metal', 0.38, 0.65).rbox(0.30, 0.200, 0.008, 0.005, 0, 0.100, 0, 0x9aa2ab); b.mat('wax', 0.4, 0).rbox(0.288, 0.186, 0.004, 0.002, 0, 0.100, 0.004, 0x0b0d10); b.at(); return b; }),
    books:() => KIT.geo('cr_books', b => { [[0x7e1c20, 0.160, 0.225, 0.034, 0.02, 0], [0x1d4a80, 0.150, 0.215, 0.026, -0.04, 0.031], [0x2f6a3c, 0.138, 0.200, 0.022, 0.06, 0.056]].forEach(([c, w, h, d, r, z]) => { b.at(0, 0, z, 0, 0, r); b.mat('cloth', 0.75, 0); b.rbox(w, h, 0.0035, 0.002, 0, 0, -d / 2 + 0.002, c); b.rbox(w, h, 0.0035, 0.002, 0, 0, d / 2 - 0.002, c); b.rbox(0.006, h, d, 0.0025, -w / 2 + 0.003, 0, 0, c); b.mat('stone', 0.95, 0).box(w - 0.012, h - 0.012, d - 0.007, 0.002, 0, 0, 0xefe7d4); b.mat('metal', 0.4, 0.6); b.box(w * 0.5, 0.008, 0.0006, 0.006, h * 0.28, d / 2 + 0.0002, 0xd8b45a); b.box(w * 0.34, 0.005, 0.0006, 0.006, h * 0.20, d / 2 + 0.0002, 0xd8b45a); }); b.at(); return b; }),
    bible:() => KIT.geo('cr_bible', b => { const w = 0.142, h = 0.205, d = 0.042; b.mat('wax', 0.55, 0); b.rbox(w, h, 0.004, 0.003, 0, 0, -d / 2 + 0.002, 0x131313); b.rbox(w, h, 0.004, 0.003, 0, 0, d / 2 - 0.002, 0x131313); b.rbox(0.007, h, d, 0.003, -w / 2 + 0.0035, 0, 0, 0x131313); b.mat('metal', 0.4, 0.5).box(w - 0.012, h - 0.010, d - 0.008, 0.002, 0, 0, 0xc9a24a); b.box(0.006, 0.075, 0.0008, 0.004, 0.012, d / 2 + 0.0002, 0xd8b45a); b.box(0.046, 0.006, 0.0008, 0.004, 0.028, d / 2 + 0.0002, 0xd8b45a); return b; })};
  B_.giveCarry = (c, kind, side = 0) => { const g = new THREE.Group(), m = KIT.put(carryG[kind](), g); m.castShadow = true; if (kind === 'tablet' || kind === 'laptop') { const s = new THREE.Mesh(new THREE.PlaneGeometry(kind === 'tablet' ? 0.236 : 0.276, kind === 'tablet' ? 0.156 : 0.172), screens()[kind === 'tablet' ? 0 : 1]); if (kind === 'tablet') s.position.z = 0.0102; else { s.position.set(0, 0.104 + Math.cos(1.92) * 0.1 - Math.sin(1.92) * 0.0064, 0.004 + Math.sin(1.92) * 0.1 + Math.cos(1.92) * 0.0064); s.rotation.x = 1.92; } g.add(s); } g.visible = false; c.root.add(g); c.board = {g, side, kind, th:kind === 'books' ? 0.019 : kind === 'bible' ? 0.021 : 0.008, w:kind === 'books' ? 0.072 : kind === 'bible' ? 0.062 : 0.105, up:kind === 'laptop' ? 0.55 : 0}; return g; };
  const bT = V(0, 0, 0), bN = V(0, 0, 0), bY = V(0, 0, 0), bX = V(0, 0, 0), bD = V(0, 0, 0), bP = V(0, 0, 0), bL = V(0, 0, 0), bF = V(0, 0, 0), bU = V(0, 1, 0);
  B_.boardIK = (c, G, B) => { const m = c.board, i = m.side, sg = i ? 1 : -1; if (!B.chest || !G) return; const M0 = c.mode || 'idle'; if (c.lodMid === false || c.noMoves && !/^sit/.test(M0) || !(MOVES.GAIT.has(M0) || /^sit|^anchor/.test(M0))) { m.g.visible = false; return; } c.root.updateMatrixWorld(true); const s = B.hips.getWorldScale(_ik.r).y; _ik.s = s; B.chest.getWorldQuaternion(_q); bF.set(0, 0, 1).applyQuaternion(_q); bF.y = 0; bF.normalize(); bL.crossVectors(bU, bF).normalize().multiplyScalar(sg); B.chest.getWorldPosition(bT);
    const t = c.t || 0, talk = c.talkT > 0 ? 1 : 0, w = m.w || 0.085, fl = m.up || 0; m.k = (m.k || 0) + (talk - (m.k || 0)) * 0.06; const br = 0.005 * Math.sin(t * 1.7) + m.k * 0.006 * Math.sin(t * 3.1), rd = m.r = (m.r || 0) + ((Math.sin(t * 0.43 + 1) > 0.72 ? 1 : 0) - (m.r || 0)) * 0.04;   /* now and then it is raised a little to read a line */
    bY.copy(bF).multiplyScalar(0.80 + 0.2 * fl).addScaledVector(bU, (0.60 + 0.14 * rd) * (1 - fl * 0.75)).addScaledVector(bL, -0.30).normalize(); bN.copy(bF).multiplyScalar(-0.55 * (1 - fl * 0.8)).addScaledVector(bU, 0.80); bN.addScaledVector(bY, -bN.dot(bY)).normalize(); bX.crossVectors(bY, bN).normalize();   // up the page, towards the eyes, across
    const L = (G.mv && G.mv.hs[i] ? G.mv.hs[i].len : 0.17) * s, sx = Math.sign(bX.dot(bL)), dz = G.mv && G.mv.Bd ? cl0(G.mv.Bd.sl, 0.7) : 0.12; bP.copy(bT).addScaledVector(bL, 0.075 * s).addScaledVector(bF, Math.max(0.285, dz + 0.165) * s).addScaledVector(bU, (-0.055 + br + 0.035 * rd - 0.05 * fl) * s);   // the middle of the board, clear of this body's belly
    bD.copy(bX).multiplyScalar(-sx).addScaledVector(bY, 0.42).normalize(); _t.copy(bP).addScaledVector(bX, sx * w * s).addScaledVector(bY, (m.kind ? -0.035 : -0.085) * s).addScaledVector(bD, -0.42 * L).addScaledVector(bN, -(0.026 + (m.th || 0.004)) * s);
    _ikP.copy(bL).multiplyScalar(0.7).addScaledVector(bU, -1).addScaledVector(bF, -0.35).normalize(); const ok = MOVES.holdAt(c, i, _t, _ikP, bD, bN, 0.2); m.g.visible = !!ok; _m.makeBasis(bX, bY, bN); _q2.setFromRotationMatrix(_m); m.g.scale.setScalar(s / c.root.scale.y); place(m.g, c, bP, _q2); };
  const cl0 = (sl, k) => { const r = sl[Math.max(0, Math.min(sl.length - 1, Math.floor(sl.length * k)))]; return r ? r[1] : 0.12; };
  // ---------------------------------------------------------------- the forest crew's two-way radio: orange-black VHF handset with aerial, screen, knob, keys and a clip. In the fist, thumb on the key; to the mouth when she speaks, beside the ear when she listens
  const radioG = () => KIT.geo('vhf_radio', b => { const K = 0x1b1d20, O = 0xe8590c; b.mat('wax', 0.5, 0.05); b.rbox(0.056, 0.118, 0.030, 0.007, 0, 0, 0, K); b.rbox(0.060, 0.026, 0.034, 0.006, 0, 0.052, 0, O); b.rbox(0.060, 0.014, 0.034, 0.005, 0, -0.056, 0, O); b.rbox(0.050, 0.10, 0.012, 0.004, 0, -0.004, -0.018, 0x26292d); for (let i = 0; i < 6; i++) b.box(0.034, 0.0022, 0.002, 0, 0.034 - i * 0.0052, 0.0152, 0x08090a); b.mat('glow', 0.3, 0).box(0.036, 0.018, 0.0016, 0, -0.006, 0.0154, 0x9fe8a0); b.mat('wax', 0.55, 0); for (let r = 0; r < 3; r++) for (let q = 0; q < 3; q++) b.box(0.0095, 0.0062, 0.003, -0.0125 + q * 0.0125, -0.022 - r * 0.0095, 0.0155, 0x3b4046);
    b.box(0.006, 0.038, 0.016, -0.030, 0.012, 0, 0x3a3f45); b.cyl(0.0068, 0.0082, 0.014, 16, 0.012, 0.071, 0, 0x2b2e33); b.cyl(0.0052, 0.0052, 0.012, 14, -0.002, 0.070, 0, O); b.cyl(0.0058, 0.0072, 0.024, 16, -0.019, 0.076, 0, K); b.cyl(0.0032, 0.0054, 0.13, 14, -0.019, 0.150, 0, K); b.sph(0.0036, -0.019, 0.216, 0, K); b.mat('metal', 0.35, 0.8).box(0.016, 0.055, 0.0022, 0, 0.012, -0.027, 0xb8bec4); b.mat('glow', 0.2, 0).sph(0.0024, 0.021, 0.0665, 0.004, 0xff3a1a); return b; });
  B_.giveRadio = c => { if (c.radio) return c.radio; const g = KIT.put(radioG(), c.root); g.castShadow = true; g.visible = false; return (c.radio = {g, mode:null, k:0, e:0}); };
  const rq = [0, 1, 2].map(() => new THREE.Quaternion()), rN = ['upperarm_n', 'forearm_n', 'hand_n'];
  B_.radioIK = (c, G, B, dt) => { const m = c.radio, on = m.mode === 'use'; m.k += ((on ? 1 : 0) - m.k) * (1 - Math.exp(-dt * 6.5)); m.g.visible = !!m.mode; if (!m.mode && m.k < 0.02) return; const s = B.hips.getWorldScale(_ik.r).y; _ik.s = s;
    if (m.k > 0.01) { c.root.updateMatrixWorld(true); m.e += ((c.talkT > 0 ? 0 : 1) - m.e) * (1 - Math.exp(-dt * 4)); const e = m.e; B.head.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q); _u.set(0, 1, 0).applyQuaternion(_q); _l.crossVectors(_u, _f).normalize(); B.head.getWorldPosition(_h); const M = (m.m || (m.m = FACES.mouthOf(c) || [0.03, 0.12]));
      // where the handset is: a hand's breadth before the lips, or upright beside the cheek
      _o.copy(_h).addScaledVector(_l, (-0.045 - 0.075 * e) * s).addScaledVector(_u, (M[0] - 0.035 + 0.045 * e) * s).addScaledVector(_f, (M[1] + 0.070 - 0.045 * e) * s); _my.copy(_u).multiplyScalar(0.92).addScaledVector(_f, 0.16 - 0.30 * e).addScaledVector(_l, -0.26 + 0.10 * e).normalize();
      const n = _b.copy(_f).multiplyScalar(-0.80 + 0.42 * e).addScaledVector(_l, 0.42 + 0.45 * e); n.addScaledVector(_my, -n.dot(_my)).normalize(); const d = _a.crossVectors(n, _my).normalize(), L = (G.mv && G.mv.hs[0] ? G.mv.hs[0].len : 0.17) * s; if (d.dot(_l) < 0) d.negate();
      _t.copy(_o).addScaledVector(_my, -0.028 * s).addScaledVector(d, -0.50 * L).addScaledVector(n, -0.036 * s); _ikP.copy(_l).multiplyScalar(-0.75).addScaledVector(_u, -1).addScaledVector(_f, -0.10).normalize(); rN.forEach((k, i) => rq[i].copy(B[k].quaternion)); MOVES.holdAt(c, 0, _t, _ikP, d, n, 0.62); if (m.k < 0.995) rN.forEach((k, i) => { rq[i].slerp(B[k].quaternion, m.k * m.k * (3 - 2 * m.k)); B[k].quaternion.copy(rq[i]); }); c.root.updateMatrixWorld(true); } else MOVES.curl(c, 0, 0.62);
    const hs = G.mv && G.mv.hs[0]; if (!hs) return; const hd = B.hand_n; hd.updateWorldMatrix(true, true); hd.getWorldQuaternion(_q); hd.getWorldPosition(_o); _mz.copy(hs.n).applyQuaternion(_q).normalize(); _my.copy(hs.th).applyQuaternion(_q); _my.addScaledVector(_mz, -_my.dot(_mz)).normalize(); _mx.crossVectors(_my, _mz).normalize(); _a.copy(hs.d).applyQuaternion(_q);
    _o.addScaledVector(_a, hs.len * 0.50 * s).addScaledVector(_mz, 0.036 * s).addScaledVector(_my, 0.028 * s); _m.makeBasis(_mx, _my, _mz); _q2.setFromRotationMatrix(_m); m.g.scale.setScalar(1.05 * s / c.root.scale.y); place(m.g, c, _o, _q2); };
  return B_;
})();
