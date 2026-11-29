// detailed street & garden props, each one merged into a single vertex-coloured geometry (one draw call per prop type when instanced)
// origin at the ground, centred, facing +z. PROPM / PROPMM: shared materials (painted / metallic).
const PROP = (() => {
  const cache = {}, _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function B() {
    const parts = [];
    const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => new THREE.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz));
    const b = {
      add(geo, col, m) { const g = geo.index ? geo.toNonIndexed() : geo.clone(); if (m) g.applyMatrix4(m); if (!g.attributes.normal) g.computeVertexNormals();
        const c = lin(col), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
        g.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const k in g.attributes) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); parts.push(g); return b; },
      box(w, h, d, x, y, z, col, rx = 0, ry = 0, rz = 0) { return b.add(new THREE.BoxGeometry(w, h, d), col, M(x, y, z, rx, ry, rz)); },
      rbox(w, h, d, r, x, y, z, col, rx = 0, ry = 0, rz = 0) { // rounded box: a rounded rectangle extruded with a bevel
        r = Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3); const s = new THREE.Shape(), W = w / 2 - r, H = h / 2 - r;
        s.moveTo(-W, -H); s.lineTo(W, -H); s.lineTo(W, H); s.lineTo(-W, H); s.lineTo(-W, -H);
        const g = new THREE.ExtrudeGeometry(s, {depth:Math.max(1e-3, d - 2 * r), bevelEnabled:true, bevelThickness:r, bevelSize:r, bevelSegments:2, curveSegments:2}); g.translate(0, 0, -(d - 2 * r) / 2);
        return b.add(g, col, M(x, y, z, rx, ry, rz)); },
      cyl(r0, r1, h, seg, x, y, z, col, rx = 0, ry = 0, rz = 0, open = false) { return b.add(new THREE.CylinderGeometry(r0, r1, h, seg, 1, open), col, M(x, y, z, rx, ry, rz)); },
      sph(r, x, y, z, col, sx = 1, sy = 1, sz = 1, ws = 10, hs = 6, t0 = 0, tl = Math.PI) { return b.add(new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, t0, tl), col, M(x, y, z, 0, 0, 0, sx, sy, sz)); },
      tor(R, r, x, y, z, col, rx = 0, ry = 0, rz = 0, arc = Math.PI * 2, seg = 12) { return b.add(new THREE.TorusGeometry(R, r, 5, seg, arc), col, M(x, y, z, rx, ry, rz)); },
      lathe(pts, seg, x, y, z, col) { return b.add(new THREE.LatheGeometry(pts.map(([u, v]) => new THREE.Vector2(u, v)), seg), col, M(x, y, z)); },
      tube(pts, r, col, seg = 12, rs = 5) { return b.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), seg, r, rs, false), col); },
      ext(shape, depth, x, y, z, col, rx = 0, ry = 0, rz = 0, bevel = 0) { return b.add(new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:bevel > 0, bevelThickness:bevel, bevelSize:bevel, bevelSegments:1, curveSegments:8}), col, M(x, y, z, rx, ry, rz)); },
      build() { let n = 0; parts.forEach(g => n += g.attributes.position.count); const P = new Float32Array(n * 3), N = new Float32Array(n * 3), C = new Float32Array(n * 3); let o = 0;
        parts.forEach(g => { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); });
        const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setAttribute('color', new THREE.BufferAttribute(C, 3)); out.computeBoundingSphere(); return out; }
    };
    return b;
  }
  const get = (key, fn) => cache[key] || (cache[key] = fn());

  // fire hydrant (US dry-barrel): flanged foot, ribbed barrel, bonnet dome with the pentagon operating nut, two hose nozzles and the big pumper nozzle with chained caps
  const hydrant = (body = 0xc81e1e, cap = 0xe8e4dc) => get('hyd' + body + cap, () => { const b = B(), dark = 0x5a1010, steel = 0x8a8a86;
    b.cyl(0.17, 0.19, 0.06, 14, 0, 0.03, 0, dark); b.cyl(0.155, 0.155, 0.035, 14, 0, 0.075, 0, body);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.cyl(0.014, 0.014, 0.03, 6, Math.cos(a) * 0.14, 0.105, Math.sin(a) * 0.14, steel); }   // flange bolts
    b.lathe([[0, 0], [0.12, 0], [0.118, 0.06], [0.112, 0.36], [0.118, 0.42], [0.13, 0.43], [0.13, 0.46], [0, 0.46]], 16, 0, 0.09, 0, body);   // barrel with the upper flange
    for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * Math.PI * 2; b.cyl(0.011, 0.011, 0.03, 6, Math.cos(a) * 0.123, 0.535, Math.sin(a) * 0.123, steel); }
    b.sph(0.118, 0, 0.55, 0, cap, 1, 0.8, 1, 16, 6, 0, Math.PI / 2);   // bonnet
    b.cyl(0.04, 0.045, 0.05, 5, 0, 0.665, 0, steel); b.cyl(0.05, 0.05, 0.012, 14, 0, 0.64, 0, cap);
    for (const s of [-1, 1]) { b.cyl(0.042, 0.048, 0.08, 10, s * 0.15, 0.38, 0, body, 0, 0, Math.PI / 2); b.cyl(0.05, 0.05, 0.035, 6, s * 0.205, 0.38, 0, cap, 0, 0, Math.PI / 2);   // hose nozzles + caps
      b.tube([[s * 0.2, 0.34, 0.03], [s * 0.16, 0.27, 0.07], [s * 0.1, 0.3, 0.1]], 0.004, steel, 6, 3); }
    b.cyl(0.07, 0.075, 0.09, 12, 0, 0.33, 0.15, body, Math.PI / 2); b.cyl(0.078, 0.078, 0.045, 6, 0, 0.33, 0.215, cap, Math.PI / 2);   // pumper nozzle facing the street
    b.cyl(0.02, 0.02, 0.03, 5, 0, 0.33, 0.25, steel, Math.PI / 2);
    return b.build(); });

  // 96-gallon wheelie bin: tapered body with ribs and a recessed panel, overhanging lid with a hinge bar and handle, wheels and axle at the back, lifting lip at the front
  const wheelieBin = (col, lid) => get('bin' + col + '|' + lid, () => { const b = B(), dk = new THREE.Color(col).multiplyScalar(0.6).getHex(), tyre = 0x1a1a1a, hub = 0x6a6a6a;
    const s = new THREE.Shape(); s.moveTo(-0.27, 0.06); s.lineTo(0.27, 0.06); s.lineTo(0.31, 1.0); s.lineTo(-0.31, 1.0); s.lineTo(-0.27, 0.06);
    const g = new THREE.ExtrudeGeometry(s, {depth:0.6, bevelEnabled:true, bevelThickness:0.025, bevelSize:0.025, bevelSegments:2}); g.translate(0, 0, -0.3);
    g.rotateY(Math.PI / 2); b.add(g, col);   // tapered in depth: the profile is front-back
    for (const x of [-0.29, 0.29]) b.box(0.02, 0.8, 0.5, x * 1.04, 0.55, 0, dk);   // side ribs/recess shadow
    b.box(0.46, 0.5, 0.012, 0, 0.52, 0.322, dk); b.box(0.42, 0.46, 0.014, 0, 0.52, 0.322, col);   // recessed front panel
    b.rbox(0.66, 0.05, 0.78, 0.02, 0, 1.055, -0.01, lid); b.box(0.6, 0.03, 0.04, 0, 1.03, 0.36, lid);   // lid + front lip
    b.cyl(0.022, 0.022, 0.62, 8, 0, 1.06, -0.4, dk, 0, 0, Math.PI / 2); b.box(0.5, 0.06, 0.06, 0, 1.0, -0.36, dk);   // handle bar at the back
    b.box(0.5, 0.06, 0.05, 0, 0.92, 0.33, dk);   // lifting lip
    b.cyl(0.015, 0.015, 0.62, 6, 0, 0.1, -0.31, hub, 0, 0, Math.PI / 2);
    for (const x of [-0.3, 0.3]) { b.cyl(0.1, 0.1, 0.05, 14, x, 0.1, -0.31, tyre, 0, 0, Math.PI / 2); b.cyl(0.05, 0.05, 0.055, 10, x, 0.1, -0.31, hub, 0, 0, Math.PI / 2); }
    b.box(0.08, 0.06, 0.04, 0, 0.03, 0.27, dk);   // front foot
    return b.build(); });

  // split-system AC condenser on a concrete pad: louvred sides, corner posts, top grille with fan, service panel, copper line set and disconnect box on the wall behind (-z)
  const acUnit = () => get('ac', () => { const b = B(), cas = 0xc8ccc8, dk = 0x3a3e40, pad = 0xb0aca4, cu = 0xb8743a;
    b.box(1.0, 0.08, 1.0, 0, 0.04, 0, pad);
    b.box(0.76, 0.74, 0.76, 0, 0.47, 0, dk);   // dark coil behind the louvres
    for (let i = 0; i < 16; i++) { const y = 0.14 + i * 0.044; for (const [x, z, ry] of [[0, 0.385, 0], [0, -0.385, 0], [0.385, 0, Math.PI / 2], [-0.385, 0, Math.PI / 2]]) b.box(0.7, 0.02, 0.012, x, y, z, cas, -0.35, ry); }
    for (const x of [-0.38, 0.38]) for (const z of [-0.38, 0.38]) b.box(0.05, 0.76, 0.05, x, 0.47, z, cas);
    b.box(0.8, 0.05, 0.8, 0, 0.105, 0, cas); b.box(0.8, 0.03, 0.8, 0, 0.845, 0, cas);
    b.cyl(0.3, 0.3, 0.02, 24, 0, 0.865, 0, 0x2a2a2a); for (const r of [0.1, 0.18, 0.26]) b.tor(r, 0.006, 0, 0.88, 0, 0x9a9a9a, Math.PI / 2);
    for (let i = 0; i < 4; i++) b.box(0.6, 0.006, 0.012, 0, 0.88, 0, 0x9a9a9a, 0, i * Math.PI / 4);   // grille spokes
    for (let i = 0; i < 3; i++) b.box(0.24, 0.012, 0.08, Math.cos(i * 2.09) * 0.12, 0.855, Math.sin(i * 2.09) * 0.12, 0x555555, 0.3, -i * 2.09);   // fan blades
    b.cyl(0.05, 0.05, 0.05, 12, 0, 0.87, 0, 0x555555);
    b.box(0.22, 0.42, 0.02, 0.26, 0.45, 0.393, cas); b.box(0.16, 0.06, 0.01, 0.26, 0.6, 0.405, 0x2a2a2a);   // service panel + label
    b.tube([[-0.2, 0.25, -0.39], [-0.22, 0.25, -0.5], [-0.22, 0.9, -0.52], [-0.2, 1.1, -0.52]], 0.018, cu, 10); b.tube([[-0.28, 0.2, -0.39], [-0.3, 0.2, -0.5], [-0.3, 1.0, -0.52], [-0.3, 1.1, -0.52]], 0.011, cu, 10);
    b.cyl(0.03, 0.03, 0.9, 8, -0.22, 0.6, -0.53, 0x1a1a1a);   // insulation
    b.rbox(0.22, 0.3, 0.1, 0.01, 0.22, 1.05, -0.5, 0x9a9e9a); b.cyl(0.015, 0.015, 0.6, 6, 0.22, 0.6, -0.5, 0x5a5a5a);   // disconnect box + conduit
    return b.build(); });

  // curbside mailbox: 4x4 post with a cross arm, arched box with a door and handle, red flag
  const mailbox = (col = 0x1e1e1e) => get('mbx' + col, () => { const b = B(), wood = 0x6a4a2e, flag = 0xc81e1e;
    b.box(0.1, 1.1, 0.1, 0, 0.55, 0, wood); b.box(0.09, 0.08, 0.55, 0, 1.0, 0.05, wood); b.box(0.06, 0.24, 0.06, 0, 0.92, 0.16, wood, -0.8);
    const s = new THREE.Shape(); s.moveTo(-0.11, 0); s.lineTo(0.11, 0); s.lineTo(0.11, 0.13); s.absarc(0, 0.13, 0.11, 0, Math.PI, false); s.lineTo(-0.11, 0);
    b.ext(s, 0.48, 0, 1.04, -0.18, col, 0, 0, 0, 0.008);
    b.ext(s, 0.012, 0, 1.04, 0.31, new THREE.Color(col).multiplyScalar(1.4).getHex(), 0, 0, 0, 0.004);   // door
    b.box(0.03, 0.06, 0.03, 0, 1.24, 0.33, 0x8a8a8a);   // latch
    b.box(0.012, 0.22, 0.02, 0.125, 1.12, -0.02, flag); b.box(0.012, 0.07, 0.12, 0.125, 1.2, 0.04, flag);
    b.box(0.08, 0.025, 0.012, 0, 1.15, 0.33, 0xf2f2f2);   // house number plate
    return b.build(); });

  // fuel dispenser (two-sided, faces ±x): plinth, stainless body with rounded edges, branded header, displays, grade buttons, holstered nozzles with hoses, bollards
  const pump = (brand = 0xc81e2a) => get('pump' + brand, () => { const b = B(), body = 0xe8e8e4, steel = 0xa8aca8, dk = 0x24282c, glass = 0x2a4a5a, hose = 0x161616;
    b.rbox(0.62, 0.12, 1.3, 0.03, 0, 0.06, 0, 0x8a8a86);
    b.rbox(0.56, 1.5, 1.2, 0.05, 0, 0.87, 0, body);
    b.rbox(0.6, 0.34, 1.26, 0.04, 0, 1.78, 0, brand); b.box(0.62, 0.05, 1.28, 0, 1.6, 0, 0xf2f2f2);
    for (const s of [-1, 1]) { const x = s * 0.285;
      b.box(0.01, 0.3, 0.5, x, 1.32, -0.25, dk); b.box(0.012, 0.22, 0.42, x * 1.01, 1.32, -0.25, glass);   // display
      b.box(0.012, 0.1, 0.42, x * 1.01, 1.08, -0.25, 0x0a0a0a); for (let k = 0; k < 3; k++) b.box(0.016, 0.07, 0.11, x * 1.02, 0.92, -0.39 + k * 0.14, [0x2a8a3a, 0x1d5fb0, 0xc8a01e][k]);   // grade buttons
      b.box(0.012, 0.16, 0.14, x * 1.01, 1.25, 0.3, 0x3a3a3a); b.box(0.014, 0.05, 0.1, x * 1.02, 1.32, 0.3, 0x111111);   // card reader + keypad
      for (const z of [0.1, 0.42]) { b.box(0.1, 0.22, 0.1, x + s * 0.05, 0.95, z, steel);   // holster
        b.box(0.05, 0.2, 0.05, x + s * 0.1, 0.92, z, dk); b.cyl(0.012, 0.012, 0.16, 6, x + s * 0.16, 0.86, z, steel, 0, 0, s * 0.9);   // nozzle grip + spout
        b.tube([[x + s * 0.1, 0.83, z], [x + s * 0.24, 0.55, z + 0.05], [x + s * 0.22, 0.6, z - 0.2], [x + s * 0.02, 1.5, z - 0.1]], 0.02, hose, 16, 5); } }
    for (const z of [-0.8, 0.8]) { b.cyl(0.07, 0.07, 0.9, 10, 0, 0.45, z, 0xf2c400); b.sph(0.07, 0, 0.9, z, 0xf2c400, 1, 0.6, 1, 10, 4, 0, Math.PI / 2); for (const y of [0.3, 0.6]) b.cyl(0.072, 0.072, 0.04, 10, 0, y, z, 0x1a1a1a); }
    return b.build(); });

  // gas grill: cart with doors, side shelves, domed lid with thermometer and handle, wheels, propane tank peeking out
  const grill = () => get('grill', () => { const b = B(), blk = 0x1e1e1e, ss = 0xb4b8b8, tank = 0xf2f2ee;
    b.rbox(0.62, 0.62, 0.46, 0.02, 0, 0.45, 0, blk); b.box(0.28, 0.5, 0.01, -0.15, 0.45, 0.235, ss); b.box(0.28, 0.5, 0.01, 0.15, 0.45, 0.235, ss);
    for (const x of [-0.05, 0.05]) b.box(0.015, 0.25, 0.03, x, 0.5, 0.25, 0x666666);
    b.rbox(0.66, 0.16, 0.5, 0.02, 0, 0.84, 0, blk); b.cyl(0.25, 0.25, 0.64, 16, 0, 0.92, -0.02, ss, 0, 0, Math.PI / 2, false); b.box(0.64, 0.02, 0.5, 0, 0.92, 0, ss);   // lid (half cylinder look)
    b.cyl(0.012, 0.012, 0.5, 6, 0, 1.12, 0.24, 0x2a2a2a, 0, 0, Math.PI / 2); for (const x of [-0.22, 0.22]) b.box(0.02, 0.05, 0.04, x, 1.1, 0.22, 0x2a2a2a);
    b.cyl(0.03, 0.03, 0.01, 10, 0, 1.0, 0.255, 0xf2f2f2, Math.PI / 2);
    for (const s of [-1, 1]) { b.box(0.3, 0.025, 0.42, s * 0.47, 0.86, 0, ss); for (let k = 0; k < 3; k++) b.cyl(0.02, 0.02, 0.02, 8, -0.12 + k * 0.12, 0.84, 0.255, 0x111111, Math.PI / 2); }
    for (const x of [-0.27, 0.27]) b.cyl(0.07, 0.07, 0.04, 12, x, 0.07, -0.18, 0x111111, 0, 0, Math.PI / 2);
    b.cyl(0.13, 0.13, 0.3, 14, 0.42, 0.17, 0, tank); b.sph(0.13, 0.42, 0.32, 0, tank, 1, 0.5, 1, 14, 4, 0, Math.PI / 2); b.tor(0.06, 0.012, 0.42, 0.42, 0, 0x8a8a8a, 0, 0, 0, Math.PI * 2, 10);
    return b.build(); });

  // patio set: round glass-top table with an umbrella, four slatted chairs
  const patio = (canopy = 0x1d5fb0) => get('patio' + canopy, () => { const b = B(), frame = 0x2a2a2a, glass = 0x8aa8b0, wood = 0x8a5a34;
    b.cyl(0.55, 0.55, 0.02, 24, 0, 0.73, 0, glass); b.tor(0.55, 0.012, 0, 0.73, 0, frame, Math.PI / 2, 0, 0, Math.PI * 2, 24);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; b.tube([[Math.cos(a) * 0.5, 0.72, Math.sin(a) * 0.5], [Math.cos(a) * 0.46, 0.35, Math.sin(a) * 0.46], [Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5]], 0.014, frame, 6, 4); }
    b.cyl(0.02, 0.02, 2.3, 8, 0, 1.15, 0, 0xd8d8d0);   // umbrella pole
    const can = new THREE.ConeGeometry(1.25, 0.42, 8, 1, true); b.add(can, canopy, new THREE.Matrix4().makeTranslation(0, 2.1, 0)); b.add(new THREE.ConeGeometry(1.25, 0.42, 8, 1, true).scale(1, -1, 1), new THREE.Color(canopy).multiplyScalar(0.7).getHex(), new THREE.Matrix4().makeTranslation(0, 2.1, 0));
    b.sph(0.04, 0, 2.33, 0, 0xd8d8d0); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(0.04, 0.12, 0.02, Math.cos(a) * 1.24, 1.84, Math.sin(a) * 1.24, canopy, 0, -a); }   // valance
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, cx = Math.sin(a) * 0.95, cz = Math.cos(a) * 0.95, ry = a + Math.PI, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
      const P = (u, v) => [cx + rx * u + fx * v, cz + rz * u + fz * v];
      for (const u of [-0.22, 0.22]) for (const v of [-0.2, 0.2]) { const [x, z] = P(u, v); b.cyl(0.014, 0.014, 0.44, 6, x, 0.22, z, frame); }
      for (let k = 0; k < 4; k++) { const [x, z] = P(0, -0.18 + k * 0.12); b.box(0.48, 0.022, 0.09, x, 0.45, z, wood, 0, ry); }   // seat slats
      for (const u of [-0.22, 0.22]) { const [x, z] = P(u, -0.21); b.box(0.025, 0.5, 0.025, x, 0.68, z, frame, -0.12, ry); }
      for (let k = 0; k < 3; k++) { const [x, z] = P(0, -0.24 - k * 0.02); b.box(0.46, 0.08, 0.02, x, 0.6 + k * 0.13, z, wood, -0.12, ry); }   // back slats
      for (const u of [-0.24, 0.24]) { const [x, z] = P(u, 0); b.box(0.04, 0.025, 0.4, x, 0.64, z, frame, 0, ry); } }   // armrests
    return b.build(); });

  // public litter basket: perforated steel cylinder with rim bands on a pedestal foot, domed lid with an opening
  const litter = (col = 0x2a4a3a) => get('lit' + col, () => { const b = B(), dk = 0x1a1a1a;
    b.cyl(0.2, 0.22, 0.04, 16, 0, 0.02, 0, dk); b.cyl(0.05, 0.05, 0.1, 8, 0, 0.09, 0, dk);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; b.box(0.035, 0.66, 0.012, Math.cos(a) * 0.25, 0.5, Math.sin(a) * 0.25, col, 0, -a + Math.PI / 2); }   // vertical straps
    for (const y of [0.18, 0.5, 0.82]) b.tor(0.255, 0.014, 0, y, 0, col, Math.PI / 2, 0, 0, Math.PI * 2, 18);
    b.cyl(0.24, 0.24, 0.02, 16, 0, 0.17, 0, dk); b.cyl(0.235, 0.235, 0.6, 16, 0, 0.48, 0, 0x2a2a2a, 0, 0, 0, true);   // liner seen through the straps
    b.sph(0.27, 0, 0.84, 0, col, 1, 0.45, 1, 16, 5, 0, Math.PI / 2); b.cyl(0.08, 0.08, 0.06, 12, 0, 0.98, 0, col);
    b.box(0.18, 0.08, 0.02, 0, 0.92, 0.235, dk, -0.5);   // throw-in opening
    return b.build(); });

  // dogs: articulated (body, neck/head, two-segment legs with paws, three-joint tail), vertex-coloured breed coats; anim(dt, speed) walks, trots, sniffs and wags
  const BREEDS = {
    lab:{len:0.62, h:0.56, girth:0.17, coat:[0xd8b070, 0xe8c890], ear:'flop', snout:0.15, tail:0.36, tailUp:0.25},
    blacklab:{len:0.62, h:0.56, girth:0.17, coat:[0x1e1c1a, 0x2a2826], ear:'flop', snout:0.15, tail:0.36, tailUp:0.25},
    beagle:{len:0.48, h:0.4, girth:0.13, coat:[0xb8763a, 0xf2ece2, 0x1e1a16], ear:'long', snout:0.12, tail:0.26, tailUp:0.9},
    shepherd:{len:0.7, h:0.62, girth:0.17, coat:[0xb0723a, 0x1c1814], ear:'up', snout:0.17, tail:0.42, tailUp:-0.7},
    dachshund:{len:0.55, h:0.26, girth:0.11, coat:[0x7a3a1a, 0x5a2a12], ear:'long', snout:0.13, tail:0.24, tailUp:0.3},
    husky:{len:0.62, h:0.58, girth:0.16, coat:[0x6a6e74, 0xf2f2f0], ear:'up', snout:0.14, tail:0.34, tailUp:1.4}};
  function dog(breed = 'lab') {
    const T = BREEDS[breed] || BREEDS.lab, [c0, c1, c2 = c1] = T.coat, M = mat(), L = T.len, Hh = T.h, G = T.girth, legH = Hh - G * 0.9;
    const g = new THREE.Group(), body = new THREE.Group(); body.position.y = legH + G * 0.55; g.add(body);
    const mk = (fn) => { const b = B(); fn(b); const m = new THREE.Mesh(b.build(), M); m.castShadow = true; return m; };
    // torso: ribcage, waist and hindquarters, a lighter belly/chest, the saddle for two-tone breeds
    body.add(mk(b => { b.sph(G, 0, 0, L * 0.22, c0, 1.0, 1.05, 1.5, 14, 8); b.sph(G * 0.86, 0, -0.01, -L * 0.18, c0, 0.95, 0.95, 1.45, 14, 8); b.sph(G * 0.72, 0, -0.03, 0.02, c0, 0.9, 0.9, 1.6, 12, 6);
      b.sph(G * 0.7, 0, -G * 0.42, L * 0.24, c1, 0.95, 0.6, 1.1, 12, 6);   // chest
      if (breed === 'shepherd' || breed === 'beagle') b.sph(G * 0.92, 0, G * 0.3, -0.02, breed === 'shepherd' ? c1 : c2, 1.1, 0.62, 2.1, 12, 6);   // saddle
      if (breed === 'husky') b.sph(G * 0.95, 0, -G * 0.2, 0.0, c1, 0.92, 0.75, 2.1, 12, 6); }));
    const neck = new THREE.Group(); neck.position.set(0, G * 0.55, L * 0.42); body.add(neck);
    neck.add(mk(b => { b.cyl(G * 0.5, G * 0.62, G * 1.3, 10, 0, G * 0.35, 0, c0, 0.55); b.tor(G * 0.56, 0.012, 0, G * 0.2, 0.02, 0xc81e2a, Math.PI / 2 + 0.55); b.sph(0.016, 0, G * 0.0, G * 0.36, 0xd8b030); }));   // neck + collar + tag
    const head = new THREE.Group(); head.position.set(0, G * 1.0, G * 0.45); neck.add(head);
    const S = T.snout * 0.8, hr = G * 0.8, light = breed === 'beagle' || breed === 'husky' ? c1 === 0xf2f2f0 ? c1 : 0xf2ece2 : c0;
    head.add(mk(b => { b.sph(hr, 0, 0, 0, c0, 1, 0.95, 1.05, 14, 8);
      b.sph(hr * 0.56, 0, -hr * 0.22, hr * 0.62 + S * 0.3, light, 0.98, 0.82, S / hr * 0.85 + 0.55, 12, 6);   // muzzle
      b.sph(hr * 0.2, 0, -hr * 0.06, hr * 0.62 + S * 0.78, 0x141210, 1.25, 0.9, 0.85, 8, 5);   // nose
      b.sph(hr * 0.34, 0, -hr * 0.5, hr * 0.48 + S * 0.32, light, 0.85, 0.45, 1.25, 10, 4);   // jaw
      for (const s of [-1, 1]) { b.sph(hr * 0.15, s * hr * 0.42, hr * 0.2, hr * 0.78, 0x2a1a0e, 1, 1, 0.6, 8, 6); b.sph(hr * 0.06, s * hr * 0.44, hr * 0.25, hr * 0.86, 0xffffff, 1, 1, 0.6, 5, 4);   // eyes with a highlight
        b.sph(hr * 0.12, s * hr * 0.36, hr * 0.42, hr * 0.68, c2 === c0 ? 0x2a2018 : c2, 1.4, 0.4, 0.6, 6, 4);   // brows
        if (T.ear === 'up') { const sh = new THREE.ConeGeometry(hr * 0.5, hr * 1.25, 6); b.add(sh, c0, new THREE.Matrix4().compose(new THREE.Vector3(s * hr * 0.52, hr * 0.95, -hr * 0.12), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, -s * 0.25)), new THREE.Vector3(1, 1, 0.55))); }
        else { const long = T.ear === 'long'; b.sph(hr * 0.46, s * hr * 0.88, -hr * (long ? 0.4 : 0.18), -hr * 0.08, breed === 'lab' ? 0xc89a58 : c0, 0.32, long ? 1.6 : 1.15, 0.9, 8, 6); } }
      if (breed === 'beagle' || breed === 'husky') b.sph(hr * 0.22, 0, hr * 0.55, hr * 0.62, light, 0.7, 1.4, 0.6, 8, 5); }));   // blaze
    const tongue = mk(b => b.box(hr * 0.32, 0.01, hr * 0.5, 0, -hr * 0.5, hr * 0.85 + S * 0.6, 0xd85a6a, -0.5)); tongue.visible = false; head.add(tongue);
    // legs: hip/shoulder pivot -> upper; knee/elbow pivot -> lower + paw
    const legs = [], ld = legH * 0.5;
    for (const [x, z, front] of [[-1, 1, 1], [1, 1, 1], [-1, -1, 0], [1, -1, 0]]) {
      const hip = new THREE.Group(); hip.position.set(x * G * 0.62, legH, z * L * (front ? 0.3 : 0.26)); g.add(hip);
      const tw = G * (front ? 0.4 : 0.5), up = mk(b => { b.sph(tw, 0, 0, 0, c0, 1, 1, front ? 1 : 1.25, 10, 6); b.cyl(tw * (front ? 1 : 1.2), tw * 0.62, ld, 10, 0, -ld / 2, 0, c0, 0, 0, 0, true); b.sph(tw * 0.62, 0, -ld, 0, c0, 1, 1, 1, 8, 6); }); hip.add(up);
      const knee = new THREE.Group(); knee.position.set(0, -ld, front ? 0 : -0.03); hip.add(knee);
      const pc = breed === 'beagle' || breed === 'husky' ? 0xf2ece2 : breed === 'shepherd' ? c0 : c0;
      knee.add(mk(b => { b.cyl(tw * 0.55, tw * 0.42, ld, 8, 0, -ld * 0.5, 0, pc, 0, 0, 0, true); b.sph(tw * 0.66, 0, -ld + 0.02, tw * 0.3, pc, 1, 0.55, 1.35, 8, 5);   // lower leg + paw
        for (const s of [-1, 1]) b.sph(tw * 0.18, s * tw * 0.22, -ld + 0.006, tw * 0.95, 0x2a2420, 1, 0.6, 1, 4, 3); }));   // claws
      legs.push({hip, knee, front, ph:(x > 0) === !!front ? 0 : Math.PI}); }   // diagonal pairs move together
    const tail = [], tb = new THREE.Group(); tb.position.set(0, legH + G * 0.75, -L * 0.42); g.add(tb); let par = tb; const seg = T.tail / 3;
    for (let i = 0; i < 3; i++) { const j = new THREE.Group(); if (i) j.position.y = seg; par.add(j);
      j.add(mk(b => b.cyl(G * (0.2 - i * 0.05) * (breed === 'husky' ? 1.6 : 1), G * (0.16 - i * 0.04) * (breed === 'husky' ? 1.6 : 1), seg * 1.15, 6, 0, seg * 0.5, 0, i === 2 && (breed === 'beagle' || breed === 'husky') ? 0xf2ece2 : c0)));
      tail.push(j); par = j; }
    tail[0].rotation.x = -(Math.PI / 2 - T.tailUp * 0.9);
    const d = {g, body, neck, head, legs, tail, tongue, t:Math.random() * 10, ph:0, sniff:0, look:0, breed, T, collar:new THREE.Vector3()};
    d.anim = (dt, spd) => { d.t += dt; const mv = Math.min(1, spd / 1.3), trot = Math.max(0, Math.min(1, (spd - 1.6) / 1.4));
      d.ph += dt * (spd > 0.05 ? 2.4 + spd * 3.2 / (Hh / 0.5) : 0);
      const a = 0.45 * mv + 0.15 * trot;
      for (const l of legs) { const p = d.ph + l.ph, sw = Math.sin(p);
        l.hip.rotation.x = (l.front ? sw : sw * 0.9) * a; l.knee.rotation.x = l.front ? -Math.max(0, Math.cos(p)) * 0.9 * mv : Math.max(0, -Math.cos(p)) * 0.8 * mv; if (!mv) { l.hip.rotation.x *= 0.85; l.knee.rotation.x *= 0.85; } }
      body.position.y = legH + G * 0.55 + Math.abs(Math.cos(d.ph)) * 0.012 * mv; body.rotation.x = Math.sin(d.ph * 2) * 0.03 * mv; body.rotation.z = Math.sin(d.ph) * 0.03 * mv;
      // head: bob in step, sniff the ground now and then when slow, look around when standing
      if (Math.random() < dt * 0.25) d.sniff = d.sniff > 0 ? 0 : 1; if (Math.random() < dt * 0.4) d.look = (Math.random() - 0.5) * 1.2;
      const sn = d.sniff * (1 - trot) * 0.9; neck.rotation.x += ((-0.15 + sn * 0.9 + Math.sin(d.ph * 2) * 0.05 * mv) - neck.rotation.x) * Math.min(1, dt * 4);
      head.rotation.y += ((mv > 0.5 ? 0 : d.look) - head.rotation.y) * Math.min(1, dt * 3); head.rotation.x = -sn * 0.4 + Math.sin(d.t * (sn ? 18 : 0)) * 0.04;
      tongue.visible = trot > 0.3 || (mv > 0.6 && Math.sin(d.t * 0.4) > 0.2);
      const wag = Math.sin(d.t * (6 + mv * 8)) * (0.35 + 0.25 * (1 - sn)); tail[0].rotation.z = wag; tail[1].rotation.z = wag * 0.6; tail[2].rotation.z = wag * 0.4;
      tail[1].rotation.x = T.tailUp > 0 ? 0.25 + T.tailUp * 0.25 : -0.15; tail[2].rotation.x = T.tailUp > 0 ? 0.2 + T.tailUp * 0.25 : -0.1;
      neck.updateWorldMatrix(true, false); d.collar.set(0, G * 0.2, 0.02).applyMatrix4(neck.matrixWorld); };
    return d;
  }


  // ---- modelled dogs (Tripo meshes, ~7k triangles): skinned at load time on a simple rig (body, neck/head, tail x2, four legs with knee) so they walk, nod, sniff and wag
  const DOGRIG = {1:{ymax:0.766, fz:0.267, bz:-0.271, fx:0.123, bx:0.128, belly:0.212, tailY:0.581, headY:0.61}, 2:{ymax:0.853, fz:0.252, bz:-0.369, fx:0.139, bx:0.126, belly:0.256, tailY:0.45, headY:0.682}, 3:{ymax:0.857, fz:0.225, bz:-0.225, fx:0.088, bx:0.114, belly:0.248, tailY:0.533, headY:0.704}};
  const DOGGEO = {}, sstep = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function dogSkin(n, geo) {   // vertex weights from position: legs by distance to the leg axis and height, head/neck by z and height, tail by z
    if (DOGGEO[n]) return DOGGEO[n]; const R = DOGRIG[n], P = geo.attributes.position, N = P.count, si = new Float32Array(N * 4), sw = new Float32Array(N * 4), hipY = R.belly + 0.05, kneeY = hipY * 0.5;
    const legs = [[R.fz, R.fx, 1], [R.fz, R.fx, -1], [R.bz, R.bx, 1], [R.bz, R.bx, -1]];   // bones: 0 root, 1 head, 2 tail, 3 tail tip, 4.. hip/knee per leg (FL, FR, BL, BR)
    for (let i = 0; i < N; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), inf = [];
      let wL = 0, li = -1; legs.forEach(([lz, lx, sg], k) => { if (Math.sign(x || 1) !== sg || (z > (R.fz + R.bz) / 2) !== (k < 2)) return; const d = Math.hypot(x - sg * lx, z - lz), w = sstep((hipY - y) / 0.09) * sstep((0.19 - d) / 0.07); if (w > wL) { wL = w; li = k; } });
      const wh = sstep((z - 0.19) / 0.1) * sstep((y - 0.5 * R.ymax) / 0.1) * (1 - wL), wt = sstep((-z - 0.37) / 0.07) * sstep((y - R.belly) / 0.08) * (1 - wL), wt2 = sstep((-z - 0.45) / 0.04);
      if (li >= 0 && wL > 0) { const wk = sstep((kneeY + 0.03 - y) / 0.07); inf.push([4 + li * 2, wL * (1 - wk)], [5 + li * 2, wL * wk]); }
      if (wh > 0) inf.push([1, wh]); if (wt > 0) inf.push([2, wt * (1 - wt2)], [3, wt * wt2]);
      const sum = inf.reduce((a, q) => a + q[1], 0); if (sum < 1) inf.push([0, 1 - sum]); inf.sort((a, b) => b[1] - a[1]); const top = inf.slice(0, 4), tot = top.reduce((a, q) => a + q[1], 0) || 1;
      for (let j = 0; j < 4; j++) { si[i * 4 + j] = top[j] ? top[j][0] : 0; sw[i * 4 + j] = top[j] ? top[j][1] / tot : 0; } }
    const g = geo.clone(); if (!g.attributes.normal) g.computeVertexNormals(); g.setAttribute('skinIndex', new THREE.Float32BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); return (DOGGEO[n] = g);
  }
  function dogGLB(n = 1, size = 0.7) {
    const R = DOGRIG[n], g = new THREE.Group(), d = {g, t:Math.random() * 10, ph:Math.random() * 6, sniff:0, look:0, collar:new THREE.Vector3(), bones:null};
    d.anim = (dt, spd) => { const B = d.bones; if (!B) return; d.t += dt; const mv = Math.min(1, spd / 1.3), trot = Math.max(0, Math.min(1, (spd - 1.6) / 1.4));
      d.ph += dt * (spd > 0.05 ? 3.2 + spd * 3.4 : 0); const a = 0.42 * mv + 0.16 * trot;
      B.legs.forEach((l, k) => { const p = d.ph + ((k === 0 || k === 3) ? 0 : Math.PI), sw = Math.sin(p), lift = Math.max(0, Math.cos(p)), front = k < 2;
        l.hip.rotation.x += ((front ? sw * a : sw * a * 0.9) * mv - l.hip.rotation.x) * Math.min(1, dt * 14);
        l.knee.rotation.x += ((front ? lift * 0.8 : lift * 0.55) * mv - l.knee.rotation.x) * Math.min(1, dt * 14); });
      B.root.position.y = Math.abs(Math.cos(d.ph)) * 0.012 * mv / size * 0.7; B.root.rotation.x = Math.sin(d.ph * 2) * 0.03 * mv; B.root.rotation.z = Math.sin(d.ph) * 0.035 * mv;
      if (Math.random() < dt * 0.25) d.sniff = d.sniff > 0 ? 0 : 1; if (Math.random() < dt * 0.4) d.look = (Math.random() - 0.5) * 1.1;
      const sn = d.sniff * (1 - trot) * (mv > 0.8 ? 0.3 : 1), want = sn * 0.45 + Math.sin(d.ph * 2) * 0.04 * mv - 0.05;
      B.head.rotation.x += (want - B.head.rotation.x) * Math.min(1, dt * 4); B.head.rotation.y += ((mv > 0.5 ? 0 : d.look) - B.head.rotation.y) * Math.min(1, dt * 3);
      const wag = Math.sin(d.t * (6 + mv * 8)) * (0.4 + 0.25 * (1 - sn)); B.tail.rotation.y = wag * 0.6; B.tail2.rotation.y = wag * 0.5; B.tail.rotation.x = -0.1 + Math.sin(d.t * 2) * 0.05;
      g.updateMatrixWorld(true); d.collar.set(0, R.headY * 0.78 * size, 0.2 * size).applyMatrix4(g.matrixWorld); };
    accLoad('models/dog' + n + '.glb', sc => { let src = null; sc.traverse(o => { if (o.isMesh && !src) src = o; }); if (!src) return;
      const geo = dogSkin(n, src.geometry), mat = new THREE.MeshToonMaterial({map:src.material.map, gradientMap:src.material.gradientMap, skinning:true, toneMapped:false});
      const mk = (name, x, y, z, parent) => { const b = new THREE.Bone(); b.name = name; b.userData.w = new THREE.Vector3(x, y, z); b.position.set(x, y, z).sub(parent ? parent.userData.w : new THREE.Vector3()); if (parent) parent.add(b); return b; };
      const hipY = R.belly + 0.05, kneeY = hipY * 0.5, root = mk('root', 0, 0, 0), head = mk('head', 0, R.headY * 0.8, 0.17, root), tail = mk('tail', 0, R.tailY, -0.37, root), tail2 = mk('tail2', 0, R.tailY, -0.46, tail), legs = [];
      for (const [lz, lx, sg] of [[R.fz, R.fx, 1], [R.fz, R.fx, -1], [R.bz, R.bx, 1], [R.bz, R.bx, -1]]) { const hip = mk('hip', sg * lx, hipY, lz, root), knee = mk('knee', sg * lx, kneeY, lz, hip); legs.push({hip, knee}); }
      const bones = [root, head, tail, tail2]; legs.forEach(l => bones.push(l.hip, l.knee));
      const sm = new THREE.SkinnedMesh(geo, mat); sm.add(root); sm.castShadow = true; sm.frustumCulled = false; sm.scale.setScalar(size); g.add(sm); g.updateMatrixWorld(true);
      sm.bind(new THREE.Skeleton(bones)); d.bones = {root, head, tail, tail2, legs}; });
    return d;
  }

  const mats = {};
  const mat = (kind = 'paint') => mats[kind] || (mats[kind] = stdMat({color:0xffffff, vertexColors:true, roughness:kind === 'metal' ? 0.35 : 0.62, metalness:kind === 'metal' ? 0.45 : 0.05}));
  return {hydrant, wheelieBin, acUnit, mailbox, pump, grill, patio, litter, dog, dogGLB, BREEDS, mat, B};
})();
