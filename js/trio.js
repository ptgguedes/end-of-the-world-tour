// the trio elétrico: the sound truck of the rally, shared by the end of the downhill and the Rio phase.
// trioTruck() -> {root, g, dyn, deck}: root holds the static truck (g, safe to bake into merged meshes) and the moving parts (dyn: moving-head lights,
// animated LED panels and light bars, which animate themselves while on screen). Local frame: +z towards the cab, x across, y up; length ~16 m,
// width 2.6 m, deck at 4.5 m, lighting truss at 7.9 m. deck: points on the top deck (local) where people can stand.
const TRIO = (() => {
  const C = {};
  function tex() { if (C.tex) return C.tex; const T = {};
    // a wall of speaker cabinets: two woofers and a horn tweeter per cabinet, dark grilles, a joint between cabinets
    T.spk = canvasTex(256, 256, (c) => { c.fillStyle = '#121316'; c.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const ox = x * 128, oy = y * 128; c.fillStyle = '#1b1d22'; c.fillRect(ox + 3, oy + 3, 122, 122); c.strokeStyle = '#3a3d44'; c.lineWidth = 2; c.strokeRect(ox + 4, oy + 4, 120, 120);
        for (const [cx, cy, r] of [[ox + 40, oy + 72, 30], [ox + 88, oy + 72, 30]]) { const gr = c.createRadialGradient(cx - 6, cy - 7, 2, cx, cy, r); gr.addColorStop(0, '#6a6e78'); gr.addColorStop(0.28, '#2c2f36'); gr.addColorStop(0.72, '#0b0c0f'); gr.addColorStop(0.9, '#454852'); gr.addColorStop(1, '#202227'); c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); c.fillStyle = '#8d929c'; c.beginPath(); c.arc(cx, cy, 6, 0, 7); c.fill(); }
        c.fillStyle = '#2a2d33'; c.beginPath(); c.moveTo(ox + 34, oy + 18); c.lineTo(ox + 94, oy + 18); c.lineTo(ox + 80, oy + 36); c.lineTo(ox + 48, oy + 36); c.fill(); c.fillStyle = '#0a0b0d'; c.fillRect(ox + 54, oy + 24, 20, 8); }
      noiseOverlay(c, 256, 256, 0.05, 1); });
    // the livery: a green and yellow wave with a blue stripe on white, for the cab doors and the skirt along the body
    T.liv = canvasTex(512, 128, (c, w, h) => { c.fillStyle = '#f6f5f0'; c.fillRect(0, 0, w, h); const wave = (y0, a, col, th) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 8) c.lineTo(x, y0 + Math.sin(x / w * Math.PI * 2) * a); c.lineTo(w, h); c.fill(); };
      wave(70, 18, '#0f8a3c', 0); wave(86, 14, '#f2c400', 0); wave(104, 10, '#1d4fa8', 0); });
    T.led = canvasTex(2048, 128, (c, w, h) => { c.fillStyle = '#05060a'; c.fillRect(0, 0, w, h); c.font = 'bold 66px Oswald, sans-serif'; c.textBaseline = 'middle';
      const parts = [['♪ BLOCO DA CIDADANIA ♪', '#ffd400'], ['VOTE · PARTICIPE · FISCALIZE', '#4aff8a'], ['DEMOCRACIA SIM!', '#5ac8ff']], tw = parts.reduce((a, [t]) => a + c.measureText(t).width, 0), gap = (w - tw) / parts.length; let x = gap / 2;
      for (const [t, col] of parts) { c.fillStyle = col; c.fillText(t, x, h / 2 + 4); x += c.measureText(t).width + gap; }   /* the three phrases spread evenly over the loop, so the scroll never cuts one */
      c.fillStyle = 'rgba(0,0,0,.35)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1); for (let x2 = 0; x2 < w; x2 += 4) c.fillRect(x2, 0, 1, h); });
    T.led.wrapS = THREE.RepeatWrapping; T.spk.wrapS = T.spk.wrapT = THREE.RepeatWrapping;
    T.plate = canvasTex(128, 128, (c) => { c.fillStyle = '#5a5e66'; c.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 16) for (let x = (y / 16 % 2) * 8; x < 128; x += 16) { c.fillStyle = '#8a8e96'; c.save(); c.translate(x + 4, y + 4); c.rotate(0.6); c.fillRect(-4, -1.5, 8, 3); c.restore(); } noiseOverlay(c, 128, 128, 0.08, 1); });
    T.plate.wrapS = T.plate.wrapT = THREE.RepeatWrapping; return C.tex = T; }
  function mats() { if (C.mats) return C.mats; const env = typeof vxEnv === 'function' ? vxEnv() : null, m = (o) => { const x = stdMat(Object.assign({vertexColors:true}, o)); if (env && (o.metalness || 0) > 0.05) { x.envMap = env; x.envMapIntensity = o.env || 0.9; } return x; };
    return C.mats = {paint:m({roughness:0.26, metalness:0.12, env:0.7}), chrome:m({roughness:0.12, metalness:0.95, env:1.3}), dark:m({roughness:0.5, metalness:0.2}), alloy:m({roughness:0.3, metalness:0.8}), rubber:m({roughness:0.92, metalness:0}),
      glass:(() => { const g = stdMat({color:0x1e2a34, roughness:0.05, metalness:0.6}); if (env) { g.envMap = env; g.envMapIntensity = 1.5; } return g; })(), clear:(() => { const g = new THREE.MeshStandardMaterial({color:0xb8d8e4, transparent:true, opacity:0.28, roughness:0.05, metalness:0.4, depthWrite:false}); if (env) { g.envMap = env; g.envMapIntensity = 1.2; } return g; })()}; }
  const M4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
  function wheelGeo() { if (C.wheel) return C.wheel; const r = PROP.B(), s = PROP.B();
    r.add(new THREE.TorusGeometry(0.4, 0.15, 10, 32).rotateY(Math.PI / 2), 0x18191b); for (let i = 0; i < 32; i++) { const a = i / 32 * Math.PI * 2; r.add(new THREE.BoxGeometry(0.26, 0.02, 0.05), 0x222326, M4(0, Math.cos(a) * 0.552, Math.sin(a) * 0.552, a)); }
    s.add(new THREE.CylinderGeometry(0.34, 0.34, 0.2, 28), 0xdcdcd6, M4(0, 0, 0, 0, 0, Math.PI / 2)); s.add(new THREE.CylinderGeometry(0.16, 0.18, 0.26, 18), 0xb8bcc2, M4(0, 0, 0, 0, 0, Math.PI / 2));
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; s.add(new THREE.CylinderGeometry(0.022, 0.022, 0.3, 6), 0x9a9ea4, M4(0, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, 0, Math.PI / 2)); s.add(new THREE.CylinderGeometry(0.04, 0.04, 0.22, 10), 0x8a8e94, M4(0, Math.cos(a + 0.3) * 0.25, Math.sin(a + 0.3) * 0.25, 0, 0, Math.PI / 2)); }
    return C.wheel = {r:r.build(), s:s.build()}; }
  // a box-section aluminium truss beam from a to b: three chords and zig-zag lacing
  function truss(b, a, c, w) { const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...c), d = Bv.clone().sub(A), L = d.length(), u = d.clone().normalize(), up = Math.abs(u.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(u, up).normalize(), s2 = new THREE.Vector3().crossVectors(u, s1).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u), chords = [s1.clone().multiplyScalar(w / 2), s1.clone().multiplyScalar(-w / 2).addScaledVector(s2, w * 0.4), s1.clone().multiplyScalar(-w / 2).addScaledVector(s2, -w * 0.4)];
    for (const o of chords) { const p = A.clone().add(o).addScaledVector(u, L / 2); b.add(new THREE.CylinderGeometry(0.025, 0.025, L, 6), 0xc8ccd2, new THREE.Matrix4().compose(p, q, new THREE.Vector3(1, 1, 1))); }
    const n = Math.max(2, Math.round(L / 0.5)); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const o0 = chords[k], o1 = chords[(k + 1) % 3], p0 = A.clone().add(o0).addScaledVector(u, i / n * L), p1 = A.clone().add(o1).addScaledVector(u, (i + 1) / n * L), dd = p1.clone().sub(p0);
      b.add(new THREE.CylinderGeometry(0.011, 0.011, dd.length(), 4), 0xb8bcc2, new THREE.Matrix4().compose(p0.clone().add(p1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dd.normalize()), new THREE.Vector3(1, 1, 1))); } }
  function build() {
    const root = new THREE.Group(), g = new THREE.Group(), dyn = new THREE.Group(); root.add(g, dyn); const T = tex(), MT = mats();
    const P = PROP.B(), K = PROP.B(), D = PROP.B(), A = PROP.B(), R = PROP.B(), G = PROP.B(), WHITE = 0xf5f4ef, BLK = 0x16171b, GRN = 0x0f8a3c, YEL = 0xf2c400, BLU = 0x1d4fa8;
    // ---- the cab: rounded, with a roof fairing, the windscreen and side windows, grille, lights, bumper, steps, mirrors, horns and the exhaust stack
    P.rbox(2.5, 2.5, 2.3, 0.22, 0, 2.05, 6.75, WHITE); P.rbox(2.36, 0.7, 1.5, 0.3, 0, 3.55, 6.35, WHITE, 0.12); P.rbox(2.52, 0.12, 2.32, 0.05, 0, 0.86, 6.75, 0x2a2c30);
    G.rbox(2.18, 1.0, 0.06, 0.06, 0, 2.78, 7.9, 0, -0.1); for (const x of [-1, 1]) G.rbox(0.05, 0.78, 1.1, 0.05, x * 1.255, 2.78, 6.95, 0);
    D.rbox(1.9, 0.72, 0.05, 0.04, 0, 1.6, 7.91, 0x2a2c30); for (let i = 0; i < 6; i++) K.box(1.8, 0.04, 0.04, 0, 1.33 + i * 0.11, 7.94, 0xd0d4d8); K.rbox(1.96, 0.78, 0.04, 0.03, 0, 1.6, 7.9, 0xc8ccd0);
    D.rbox(2.64, 0.42, 0.38, 0.1, 0, 0.82, 7.98, 0x34363c); for (const x of [-1, 1]) { D.rbox(0.42, 0.05, 0.3, 0.02, x * 0.95, 0.5, 7.3, BLK); D.rbox(0.42, 0.05, 0.3, 0.02, x * 0.95, 0.85, 7.3, BLK); }
    for (const x of [-1, 1]) { K.cyl(0.02, 0.02, 0.6, 6, x * 1.45, 2.8, 7.55, 0xc8ccd0, 0, 0, Math.PI / 2); D.rbox(0.2, 0.5, 0.1, 0.04, x * 1.72, 2.7, 7.55, BLK); }
    for (const x of [-0.3, 0.3]) K.cyl(0.05, 0.08, 0.5, 10, x, 4.0, 6.0, 0xd0d4d8, Math.PI / 2);
    K.cyl(0.09, 0.09, 2.4, 14, 1.12, 3.0, 5.35, 0xd0d4d8); K.cyl(0.1, 0.12, 0.2, 14, 1.12, 4.25, 5.35, 0xb8bcc0);
    // ---- the chassis: rails, fuel tanks, side skirts, mudguards; the body: the speaker box, the LED panels, the livery along its foot
    D.box(1.1, 0.3, 13.9, 0, 0.62, 0.45, 0x202226); for (const x of [-1, 1]) { K.cyl(0.32, 0.32, 1.3, 20, x * 1.05, 0.95, 4.3, 0xd0d4d8, Math.PI / 2); D.rbox(0.06, 0.5, 6.4, 0.02, x * 1.3, 0.85, 0.75, 0x2a2c30); }
    for (const z of [6.4, -3.4, -4.9]) for (const x of [-1, 1]) R.add(new THREE.TorusGeometry(0.66, 0.06, 6, 20, Math.PI), BLK, M4(x * 1.14, 0.55, z, 0, Math.PI / 2, 0));
    D.rbox(2.62, 3.4, 12.4, 0.1, 0, 2.72, -0.6, 0x1a1c22); D.rbox(2.7, 0.18, 12.5, 0.05, 0, 1.02, -0.6, 0x2e3036);
    for (const x of [-1, 1]) { for (let k = 0; k <= 6; k++) D.box(0.06, 2.5, 0.08, x * 1.34, 2.25, -6.6 + k * 2.0, 0x34373e); for (const y of [1.0, 2.2, 3.4]) D.box(0.06, 0.07, 12.4, x * 1.34, y, -0.6, 0x34373e); }
    // ---- the top deck: diamond-plate floor, yellow edge, a glass balustrade with a chrome rail, speaker stacks at both ends, the DJ booth, a ladder at the back
    A.rbox(2.95, 0.14, 12.8, 0.04, 0, 4.47, -0.6, 0x8a8e96); for (const x of [-1, 1]) P.box(0.06, 0.16, 12.8, x * 1.48, 4.44, -0.6, YEL);
    for (const x of [-1, 1]) { K.cyl(0.03, 0.03, 12.6, 8, x * 1.42, 5.5, -0.6, 0xd8dce0, Math.PI / 2); for (let k = -6; k <= 6; k++) K.cyl(0.025, 0.025, 1.0, 6, x * 1.42, 5.0, -0.6 + k, 0xd0d4d8); }
    for (const z of [-5.6, 4.6]) { D.rbox(2.5, 1.7, 1.0, 0.06, 0, 5.4, z, BLK); }
    D.rbox(1.7, 1.0, 0.8, 0.06, 0, 5.0, 3.3, BLK); K.box(1.72, 0.03, 0.82, 0, 5.52, 3.3, 0xc8ccd0); A.rbox(1.3, 0.08, 0.5, 0.02, 0, 5.56, 3.3, 0x3a3d44, -0.15);
    for (let k = 0; k < 9; k++) K.box(0.6, 0.03, 0.03, 0, 1.2 + k * 0.38, -6.86, 0xc8ccd0); for (const x of [-0.3, 0.3]) K.cyl(0.025, 0.025, 3.6, 6, x, 2.9, -6.86, 0xc8ccd0);
    // ---- the lighting truss over the stage: four towers and a frame, with speaker arrays flown from its front corners
    const TY = 7.9; for (const [x, z] of [[-1.35, -6.4], [1.35, -6.4], [-1.35, 4.9], [1.35, 4.9]]) truss(A, [x, 4.55, z], [x, TY, z], 0.3);
    truss(A, [-1.35, TY, -6.4], [-1.35, TY, 4.9], 0.3); truss(A, [1.35, TY, -6.4], [1.35, TY, 4.9], 0.3); truss(A, [-1.35, TY, -6.4], [1.35, TY, -6.4], 0.3); truss(A, [-1.35, TY, 4.9], [1.35, TY, 4.9], 0.3); truss(A, [-1.35, TY, -0.75], [1.35, TY, -0.75], 0.3);
    for (const x of [-1, 1]) for (let k = 0; k < 4; k++) D.rbox(0.7, 0.32, 0.55, 0.04, x * 1.0, TY - 0.6 - k * 0.34, 5.35 - k * 0.02, BLK, -k * 0.05);
    // flags of Brazil's colours at the corners
    for (const [fx, fz, col] of [[-1.35, -6.4, GRN], [1.35, -6.4, YEL], [-1.35, 4.9, BLU], [1.35, 4.9, WHITE]]) { K.cyl(0.025, 0.025, 1.6, 6, fx, TY + 0.95, fz, 0xd0d4d8); P.box(0.02, 0.6, 0.95, fx, TY + 1.4, fz - 0.5, col); }
    const mk = (b, mat, cast = true) => { const m = new THREE.Mesh(b.build(), mat); m.castShadow = cast; m.receiveShadow = true; g.add(m); return m; };
    mk(P, MT.paint); mk(K, MT.chrome); mk(D, MT.dark); mk(A, MT.alloy); mk(R, MT.rubber); mk(G, MT.glass);
    // textured surfaces: the speaker walls, the livery on the doors and along the foot of the body, the deck floor
    const spkM = stdMat({map:T.spk, roughness:0.6}), livM = stdMat({map:T.liv, roughness:0.35, metalness:0.1});
    const plane = (w, h, mat, x, y, z, ry, parent = g, rep) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(x, y, z); m.rotation.y = ry; m.receiveShadow = true; parent.add(m); return m; };
    { const sm = spkM.clone(); sm.map = T.spk.clone(); sm.map.needsUpdate = true; sm.map.repeat.set(6, 1.2); for (const x of [-1, 1]) plane(12.2, 2.4, sm, x * 1.315, 2.2, -0.6, x * Math.PI / 2); const sb = spkM.clone(); sb.map = T.spk.clone(); sb.map.needsUpdate = true; sb.map.repeat.set(1.2, 1.5); plane(2.5, 3.0, sb, 0, 2.6, -6.82, Math.PI);
      const sf = spkM.clone(); sf.map = T.spk.clone(); sf.map.needsUpdate = true; sf.map.repeat.set(1.2, 0.8); for (const z of [-5.6, 4.6]) plane(2.4, 1.6, sf, 0, 5.4, z + (z > 0 ? 0.51 : -0.51), z > 0 ? 0 : Math.PI); }
    for (const x of [-1, 1]) { plane(2.2, 1.5, livM, x * 1.258, 1.75, 6.75, x * Math.PI / 2); const lv = livM.clone(); lv.map = T.liv.clone(); lv.map.needsUpdate = true; lv.map.repeat.set(4, 0.6); lv.map.wrapS = THREE.RepeatWrapping; plane(12.4, 0.5, lv, x * 1.36, 0.78, -0.6, x * Math.PI / 2); }
    { const pm = stdMat({map:T.plate, roughness:0.4, metalness:0.6}); pm.map = T.plate.clone(); pm.map.needsUpdate = true; pm.map.repeat.set(3, 12); const f = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 12.7), pm); f.rotation.x = -Math.PI / 2; f.position.set(0, 4.545, -0.6); g.add(f); }
    // lights on the cab: headlights, indicators, roof markers; tail lights
    const lit = (col, int) => stdMat({color:col, emissive:col, emissiveIntensity:int, roughness:0.2});
    for (const x of [-1, 1]) { mesh(CG.box, lit(0xfff4d8, 0.9), g, x * 0.92, 1.12, 7.95).scale.set(0.42, 0.18, 0.06); mesh(CG.box, lit(0xffa020, 0.6), g, x * 1.2, 1.12, 7.92).scale.set(0.12, 0.16, 0.06); mesh(CG.box, lit(0xd01818, 0.7), g, x * 1.0, 1.0, -6.85).scale.set(0.3, 0.16, 0.04); }
    for (let i = 0; i < 5; i++) mesh(CG.box, lit(0xffa020, 0.7), g, -0.6 + i * 0.3, 3.92, 7.04).scale.set(0.12, 0.06, 0.06);
    // wheels
    const WG = wheelGeo(); for (const z of [6.4, -3.4, -4.9]) for (const x of [-1, 1]) { const w = new THREE.Group(); w.position.set(x * 1.14, 0.55, z); const a = new THREE.Mesh(WG.r, MT.rubber), b = new THREE.Mesh(WG.s, MT.alloy); a.castShadow = b.castShadow = true; w.add(a, b); g.add(w); }
    g.traverse(o => { if (o.isMesh && o.material !== MT.clear) { o.castShadow = true; o.receiveShadow = true; } });
    // ---- the moving parts: LED panels scrolling the rally's words, the DJ booth's strip, light bars chasing colours, moving heads sweeping over the crowd
    const ledMs = [], ledM = (w, h) => { const m = stdMat({map:T.led.clone(), emissive:0xffffff, emissiveIntensity:0.75, roughness:0.4}); m.map.needsUpdate = true; m.map.wrapS = THREE.RepeatWrapping; m.map.repeat.x = (w / h) / 16; m.emissiveMap = m.map; ledMs.push(m); return m; };   // letters keep their shape on every panel
    const leds = []; for (const x of [-1, 1]) leds.push(plane(12.2, 0.9, ledM(12.2, 0.9), x * 1.318, 3.86, -0.6, x * Math.PI / 2, dyn)); leds.push(plane(1.66, 0.32, ledM(1.66, 0.32), 0, 5.1, 3.71, 0, dyn)); leds.push(plane(2.5, 0.7, ledM(2.5, 0.7), 0, 3.75, -6.83, Math.PI, dyn));
    const chase = [0xff3a5a, 0xffd400, 0x3ab0ff, 0x4aff7a].map(c => lit(c, 0.9)), bars = [];
    for (const x of [-1, 1]) for (let k = 0; k < 24; k++) { const b = mesh(CG.box, chase[k % 4], dyn, x * 1.49, 4.32, -6.8 + k * 0.54); b.scale.set(0.04, 0.06, 0.42); b.castShadow = false; bars.push(b); }
    const beamM = new THREE.MeshBasicMaterial({color:0xfff2c0, transparent:true, opacity:0.1, blending:THREE.AdditiveBlending, depthWrite:false, side:THREE.DoubleSide}), beamG = new THREE.ConeGeometry(0.9, 7, 16, 1, true).translate(0, -3.5, 0), heads = [];
    for (const [x, z] of [[-1.35, -4.6], [1.35, -2.4], [-1.35, 0.6], [1.35, 3.0]]) { const h = new THREE.Group(); h.position.set(x, TY - 0.32, z); dyn.add(h); const y = new THREE.Group(); h.add(y);
      mesh(CG.box, MT.dark, y, 0, 0.12, 0).scale.set(0.34, 0.16, 0.3); const yo = mesh(CG.box, MT.dark, y, 0, -0.08, 0); yo.scale.set(0.42, 0.24, 0.08); const hd = new THREE.Group(); hd.position.y = -0.18; y.add(hd);
      const body = mesh(CG.cyl, MT.dark, hd, 0, -0.12, 0); body.scale.set(0.15, 0.3, 0.15); const lens = mesh(CG.cyl, lit(0xfff2c0, 1.2), hd, 0, -0.28, 0); lens.scale.set(0.12, 0.02, 0.12); lens.castShadow = false;
      const beam = new THREE.Mesh(beamG, beamM); beam.position.y = -0.3; hd.add(beam); heads.push({y, hd, ph:heads.length * 1.7}); }
    // animation, only while the truck is on screen (the LED panel's own render triggers it), so it costs nothing elsewhere
    let last = -1; leds[0].onBeforeRender = () => { const t = performance.now() / 1000; if (Math.abs(t - last) < 1 / 60) return; last = t; ledMs.forEach((m, i) => { m.map.offset.x = (t * 0.03 + i * 0.31) % 1; });
      chase.forEach((m, i) => { m.emissiveIntensity = 0.35 + 0.75 * Math.max(0, Math.sin(t * 4 - i * 1.57)); }); for (const h of heads) { h.y.rotation.y = Math.sin(t * 0.6 + h.ph) * 1.1; h.hd.rotation.x = 0.45 + Math.sin(t * 0.9 + h.ph * 1.3) * 0.4; }
      beamM.color.setHSL((t * 0.05) % 1, 0.6, 0.65); };
    return {root, g, dyn, deck:[[-0.5, 4.56, -3.2], [0.55, 4.56, -0.6], [-0.45, 4.56, 1.9]].map(p => new THREE.Vector3(...p))}; }
  return {build};
})();
function trioTruck() { return TRIO.build(); }
