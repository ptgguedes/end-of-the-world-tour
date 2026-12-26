'use strict';
/* =====================================================================
   FASE 3 — SEVILHA · Real Alcázar · Novembro 2026
   Missão original: estourar os balões de "bulos" (fake news) com o
   megafone da verdade. Cada balão estourado revela um fato.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -70, X1 = 70, Z0 = -60, Z1 = 60;
  const P = {
    id:'seville', flag:'es', music:'sevillanas', callMode:'chat', need:20, touch:['fire', 'talk', 'sprint', 'mega'], crosshair:true,
    sky:{top:0x3d8fe0, bot:0xfbe2c0, fog:0xf6dcbc, sunPos:[-300, 220, -900], clouds:6, sunColor:0xffe2b8, nightTop:0x0b0f2e, nightBot:0x3a2550},
    hero:{female:true, skin:0xa8714a, eye:0x2a1a10, hair:0x161012, style:'curly', top:0xf2b632, longSleeve:true, legs:{tex:'denim', a:'#2d3f66'}, shoes:0xf4f4f4, extras:['megaphone']},
  };
  const NEED2 = 10;
  let balloons, waves, citizens, lights, lanterns, shotCD, calmed;
  // ---- walkable architecture: terraces with stairs, stepping blocks, mirador (jump to climb)
  const tileTop = () => surf('terracotta', 2, 2, {roughness:0.7});
  function solid(x0, x1, z0, z1, h, mat, y0 = 0) { const b = boxAt(x1 - x0, h - y0, z1 - z0, (x0 + x1) / 2, (h + y0) / 2, (z0 + z1) / 2, mat, {cast:true}); E.box(x0, x1, z0, z1, h); return b; }
  function balustrade(ax, az, bx, bz, y) {
    const l = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, rot = Math.atan2(bx - ax, bz - az);
    const g = new THREE.Group(); g.position.set(mx, y, mz); g.rotation.y = rot; scene.add(g);
    const st = toon(0xf2e6cc, {roughness:0.7});
    mesh(CG.box, st, g, 0, 0.95, 0).scale.set(0.3, 0.12, l); mesh(CG.box, st, g, 0, 0.06, 0).scale.set(0.3, 0.12, l);
    { const pts = []; for (let k = -l / 2 + 0.2; k <= l / 2 - 0.1; k += 0.32) pts.push([0, 0.5, k]); instRow(CG.cyl, st, g, pts, 0.07, 0.8, 0.07); }
    const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); E.box(mx - (0.18 * c + l / 2 * sn), mx + (0.18 * c + l / 2 * sn), mz - (0.18 * sn + l / 2 * c), mz + (0.18 * sn + l / 2 * c), y + 1.05);
  }
  function stairsZ(x0, x1, zStart, dir, n, rise, run, base, mat) { // flight climbing along z
    for (let i = 0; i < n; i++) { const za = zStart + dir * i * run, zb = za + dir * run; solid(x0, x1, Math.min(za, zb), Math.max(za, zb), base + (i + 1) * rise, mat, 0); }
  }
  function stairsX(xStart, dir, z0, z1, n, rise, run, base, mat) {
    for (let i = 0; i < n; i++) { const xa = xStart + dir * i * run, xb = xa + dir * run; solid(Math.min(xa, xb), Math.max(xa, xb), z0, z1, base + (i + 1) * rise, mat, 0); }
  }
  function terrace(x0, x1, z0, z1, h, stairSide) {
    const az = texMat(azulejo(), (x1 - x0) / 1.2, h / 1.2, {roughness:0.35});
    solid(x0, x1, z0, z1, h, az);
    plane(x0, x1, z0, z1, tileTop(), h + 0.01);
    const sm = surf('stone', 1, 1, {roughness:0.8});
    // stairs on the south side (towards +z), in the middle
    const cx = (x0 + x1) / 2, n = Math.round(h / 0.3), run = 0.42;
    stairsZ(cx - 1.6, cx + 1.6, z1 + n * run, -1, n, 0.3, run, 0, sm);
    balustrade(x0, z1, cx - 1.7, z1, h); balustrade(cx + 1.7, z1, x1, z1, h);
    balustrade(x0, z0, x1, z0, h); balustrade(x0, z0, x0, z1, h); balustrade(x1, z0, x1, z1, h);
    for (const s2 of [-1, 1]) { const px = cx + s2 * 1.75; mesh(CG.box, toon(0xf2e6cc), scene, px, h + 0.6, z1).scale.set(0.4, 1.2, 0.4); mesh(CG.sph, toon(0xe8a030, {roughness:0.4}), scene, px, h + 1.35, z1).scale.setScalar(0.22); }
  }
  function planterSteps(list) { const m = texMat(azulejo(), 1, 1, {roughness:0.4}); list.forEach(([x, z, h, w = 2.2]) => { solid(x - w / 2, x + w / 2, z - w / 2, z + w / 2, h, m); plane(x - w / 2, x + w / 2, z - w / 2, z + w / 2, tileTop(), h + 0.01); }); }
  function mirador(x, z) { // lookout tower (4.8 m) reached by a long open staircase
    const sm = surf('stone', 1, 1, {roughness:0.8}), wl = surf('stucco', 2, 2, {color:0xf0d6a0, roughness:0.85});
    solid(x - 3, x + 3, z - 3, z + 3, 4.8, wl);
    plane(x - 3, x + 3, z - 3, z + 3, tileTop(), 4.81);
    stairsX(x + 3 + 16 * 0.5, -1, z - 1, z + 1, 16, 0.3, 0.5, 0, sm);
    balustrade(x - 3, z + 3, x + 3, z + 3, 4.8); balustrade(x - 3, z - 3, x - 3, z + 3, 4.8); balustrade(x - 3, z - 3, x + 3, z - 3, 4.8); balustrade(x + 3, z + 1.1, x + 3, z + 3, 4.8); balustrade(x + 3, z - 3, x + 3, z - 1.1, 4.8);
    for (const k of [-2, 0, 2]) { mesh(CG.box, toon(0x8a5a3c, {roughness:0.8}), scene, x + k, 7.25, z).scale.set(0.18, 0.18, 6.2); mesh(CG.box, toon(0x8a5a3c, {roughness:0.8}), scene, x, 7.4, z + k).scale.set(6.2, 0.14, 0.14); }
    for (const [px, pz] of [[-2.8, -2.8], [2.8, -2.8], [-2.8, 2.8], [2.8, 2.8]]) { mesh(CG.cyl, toon(0xf4f1ea), scene, x + px, 6.0, z + pz).scale.set(0.16, 2.4, 0.16); E.circle(x + px, z + pz, 0.2); }
  }
  const balloonGeo = new THREE.SphereGeometry(1, 16, 12);

  function facadeTex() {
    return canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#ead7b0'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) {
        const x = 32 + i * 64;
        g.fillStyle = '#3a2618'; g.beginPath(); g.moveTo(x - 18, 118); g.lineTo(x - 18, 70); g.arc(x, 64, 21, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(x + 18, 118); g.fill();
        g.strokeStyle = '#b5523b'; g.lineWidth = 4; g.beginPath(); g.arc(x, 64, 26, Math.PI * 0.85, Math.PI * 2.15); g.stroke();
      }
      for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#1d4f8a' : '#f2c14e'; g.fillRect(x, 14, 16, 12); g.fillStyle = '#fff'; g.fillRect(x + 6, 18, 4, 4); }
    });
  }
  function azulejo() { return canvasTex(32, 32, (g) => { g.fillStyle = '#f4efe3'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#1d4f8a'; g.beginPath(); g.arc(16, 16, 9, 0, 7); g.fill(); g.fillStyle = '#f2c14e'; g.beginPath(); g.arc(16, 16, 4, 0, 7); g.fill(); g.fillStyle = '#1d4f8a'; [[0, 0], [32, 0], [0, 32], [32, 32]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }); }); }
  function orangeTree(x, z) {
    mesh(CG.cyl, surf('bark', 1, 1), scene, x, 1.1, z).scale.set(0.18, 2.2, 0.18);
    const lf = surf('leaves', 1.5, 1.5, {color:0x9ad08a, roughness:0.8});
    mesh(CG.blob, lf, scene, x, 2.9, z, 1.04).scale.set(1.5, 1.3, 1.5); mesh(CG.blob, lf, scene, x + 0.5, 3.4, z - 0.3).scale.set(0.9, 0.8, 0.9);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; mesh(CG.sph, toon(0xff8c00), scene, x + Math.cos(a) * 1.25, 2.8 + Math.sin(i * 2.3) * 0.5, z + Math.sin(a) * 1.25).scale.setScalar(0.14); }
    E.circle(x, z, 0.4);
  }
  function world() {
    plane(-900, 900, -900, 900, surf('drygrass', 140, 140), -0.05);
    // walkway: Sevillian terracotta bricks laid in a running bond, thin pale grout, every brick slightly different
    const tile = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d9b89a'; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 16; g.fillStyle = `hsl(${rand(10, 20)},${rand(42, 58)}%,${rand(40, 52)}%)`; g.fillRect(x + 1.5, y + 1.5, 61, 13); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, y + 2, 60, 3); }
      noiseOverlay(g, w, h, 0.1, 1); });
    plane(X0, X1, Z0, Z1, surf('sand', 20, 20, {roughness:1, color:0xf2c870}), 0.005); // albero (golden Sevillian sand)
    plane(-3, 3, Z0, Z1, texMat(tile, 2, (Z1 - Z0) / 3), 0.02);
    plane(X0, X1, 12, 18, texMat(tile, (X1 - X0) / 3, 2), 0.021);
    plane(X0, X1, -14, -8, texMat(tile, (X1 - X0) / 3, 2), 0.021);
    // walls with crenellations (instanced merlons)
    // rammed-earth / ashlar wall of the Alcázar: block courses, joints, weathering streaks and a darker damp base
    const wallM = texMat(canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#cf9f5c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 2);
      for (let r = 0; r < 8; r++) { const y = r * 32; g.fillStyle = 'rgba(110,70,35,.35)'; g.fillRect(0, y, w, 2); for (let x = (r % 2) * 40; x < w; x += 80) g.fillRect(x, y, 2, 32); for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(${rand(150, 200)},${rand(110, 140)},${rand(60, 90)},.18)`; g.fillRect(rand(0, w), y + 2, rand(20, 60), 30); } }
      for (let i = 0; i < 14; i++) { const x = rand(0, w); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(70,50,30,.18)'); gr.addColorStop(1, 'rgba(70,50,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, rand(2, 6), h * rand(0.3, 0.8)); }
      const base = g.createLinearGradient(0, h * 0.82, 0, h); base.addColorStop(0, 'rgba(90,60,30,0)'); base.addColorStop(1, 'rgba(90,60,30,.35)'); g.fillStyle = base; g.fillRect(0, h * 0.82, w, h * 0.18); }), 14, 1);
    boxAt(X1 - X0 + 4, 7, 2, 0, 3.5, Z1 + 1, wallM, {cast:true}); boxAt(2, 7, Z1 - Z0, X0 - 1, 3.5, 0, wallM, {cast:true}); boxAt(2, 7, Z1 - Z0, X1 + 1, 3.5, 0, wallM, {cast:true});
    const merl = []; for (let x = X0; x <= X1; x += 2.2) merl.push([x, Z1 + 1]); for (let z = Z0; z <= Z1; z += 2.2) { merl.push([X0 - 1, z]); merl.push([X1 + 1, z]); }
    const im = new THREE.InstancedMesh(CG.box, wallM, merl.length); const mm = new THREE.Matrix4();
    merl.forEach(([x, z], i) => { mm.compose(new THREE.Vector3(x, 7.6, z), new THREE.Quaternion(), new THREE.Vector3(1.1, 1.2, 2.2)); im.setMatrixAt(i, mm); }); im.frustumCulled = false; scene.add(im);
    // palace facade (north)
    const ft = facadeTex();
    boxAt(X1 - X0 + 4, 14, 14, 0, 7, Z0 - 7, texMat(ft, 10, 1), {cast:true});
    boxAt(18, 20, 16, 0, 10, Z0 - 6, texMat(ft, 2, 1), {cast:true});
    boxAt(19, 1.2, 17, 0, 20.6, Z0 - 6, toon(0x8a5a3c));
    boxAt(X1 - X0 + 5, 1, 15, 0, 14.5, Z0 - 7, toon(0x8a5a3c));
    // patio with long pool and arcade
    const az = azulejo();
    plane(-2.2, 2.2, -52, -20, toon(0x6fc6e8, {emissive:0x0a3a5a, emissiveIntensity:0.25}), 0.05);
    boxAt(5, 0.5, 33, 0, 0.25, -36, toon(0xe8d9bf)); E.box(-2.6, 2.6, -52.6, -19.4);
    plane(-9, -3, -50, -22, toon(0x5f9b4a), 0.04); plane(3, 9, -50, -22, toon(0x5f9b4a), 0.04);
    for (let z = -46; z <= -26; z += 6) { orangeTree(-6, z); orangeTree(6, z); }
    for (const s of [-1, 1]) {
      for (let z = -54; z <= -18; z += 3) { mesh(CG.cyl, toon(0xf4f1ea), scene, s * 12, 2.2, z).scale.set(0.22, 4.4, 0.22); E.circle(s * 12, z, 0.3); }
      boxAt(1.2, 1.4, 38, s * 12, 5, -36, texMat(ft, 6, 0.5));
      boxAt(1.4, 0.5, 2.5, s * 15.5, 0.25, -10, texMat(az, 1, 1), {collide:true});
    }
    // raised garden terraces (Jardín del Marqués de la Vega-Inclán style), stepping planters and a mirador
    terrace(-58, -34, -6, 2, 2.4); terrace(34, 58, -6, 2, 2.4);
    planterSteps([[-26, 6, 0.8], [-22, 3, 1.6], [-26, -0.5, 2.4, 2.4]]);
    planterSteps([[26, 6, 0.8], [22, 3, 1.6], [26, -0.5, 2.4, 2.4]]);
    planterSteps([[-14, 34, 0.8, 2], [-11, 37, 1.6, 2], [14, 34, 0.8, 2], [11, 37, 1.6, 2]]);
    mirador(-48, 40);
    // azulejo benches around the fountain (Plaza de España style)
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.26, bx = Math.cos(a) * 7.2, bz = 15 + Math.sin(a) * 7.2; const bn = boxAt(2.4, 0.5, 0.7, bx, 0.25, bz, texMat(azulejo(), 2, 0.5, {roughness:0.4})); bn.rotation.y = -a + Math.PI / 2; E.obb(bx, bz, 2.4, 0.7, -a + Math.PI / 2, 0.5); }
    // fountain
    mesh(CG.cyl, toon(0xe8d9bf), scene, 0, 0.5, 15, 1.02).scale.set(4.2, 1, 4.2); E.circle(0, 15, 4.4);
    mesh(CG.cyl, toon(0x6fc6e8, {emissive:0x0a3a5a, emissiveIntensity:0.3}), scene, 0, 0.95, 15).scale.set(3.8, 0.1, 3.8);
    mesh(CG.cyl, toon(0xe8d9bf), scene, 0, 1.6, 15).scale.set(0.4, 2.2, 0.4);
    mesh(CG.cyl, toon(0xe8d9bf), scene, 0, 2.6, 15).scale.set(1.4, 0.25, 1.4);
    // orange groves and palms
    for (let x = -60; x <= -12; x += 8) for (let z = -2; z <= 52; z += 9) orangeTree(x + rand(-1, 1), z + rand(-1, 1));
    for (let x = 14; x <= 24; x += 8) for (let z = -2; z <= 52; z += 9) orangeTree(x, z);
    for (let i = 0; i < 8; i++) { const x = pick([-66, 66]), z = rand(-50, 50); const g = new THREE.Group(); mesh(CG.cyl, toon(0x8b6a43), g, 0, 4, 0).scale.set(0.25, 8, 0.25); for (let k = 0; k < 7; k++) { const a = k / 7 * 6.28; const l = mesh(CG.sph, toon(0x2f9e45), g, Math.cos(a) * 1.3, 8, Math.sin(a) * 1.3); l.scale.set(1.7, 0.12, 0.45); l.rotation.y = -a; l.rotation.z = -0.35; } g.position.set(x, 0, z); scene.add(g); E.circle(x, z, 0.4); }
    // hedge maze (east)
    const hedgeM = surf('leaves', 6, 1, {color:0x7ab070, roughness:0.9});
    const H = (x0, z0, x1, z1) => { const w = Math.max(1.2, x1 - x0), d = Math.max(1.2, z1 - z0); boxAt(w, 2.2, d, (x0 + x1) / 2, 1.1, (z0 + z1) / 2, hedgeM, {cast:true, collide:true}); };
    H(30, 20, 64, 20); H(30, 20, 30, 40); H(30, 52, 64, 52); H(64, 20, 64, 46); H(36, 26, 58, 26); H(36, 26, 36, 46); H(42, 32, 64, 32); H(42, 38, 42, 52); H(48, 38, 58, 38); H(58, 38, 58, 46); H(36, 46, 52, 46);
    // bushes (hide)
    const bushM = [surf('leaves', 1.5, 1.5, {color:0x9ad08a, roughness:0.9}), surf('leaves', 1.5, 1.5, {color:0xb0e0a0, roughness:0.9})];
    [[-20, -6], [20, 6], [-40, 30], [-28, 50], [10, 40], [45, 10], [-55, -20], [55, -30], [30, -45], [-30, -45], [8, -2], [-8, 30]].forEach(([x, z]) => {
      const g = new THREE.Group(); [[0, 0.7, 0, 1.1], [0.8, 0.55, 0.3, 0.8], [-0.7, 0.55, -0.2, 0.85]].forEach(([a, b, c, s], i) => { const m = mesh(CG.blob, bushM[i % 2], g, a, b, c, 1.05); m.scale.set(s * 1.1, s, s * 1.1); });
      g.position.set(x, 0, z); scene.add(g); E.bushes.push({x, z, r:1.8});
    });
    // Giralda in the background
    const gt = canvasTex(64, 128, (g) => { g.fillStyle = '#d9a46a'; g.fillRect(0, 0, 64, 128); g.strokeStyle = '#9c6a3a'; g.lineWidth = 2; for (let y = 0; y < 128; y += 16) for (let x = 0; x < 64; x += 16) { g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + 8, y); g.lineTo(x + 16, y + 16); g.stroke(); } });
    const gx = -95, gz = -230;
    boxAt(16, 70, 16, gx, 35, gz, texMat(gt, 2, 6));
    boxAt(12, 12, 12, gx, 76, gz, toon(0xf0e0c0)); boxAt(13, 1, 13, gx, 82.5, gz, toon(0x9c6a3a));
    boxAt(8, 8, 8, gx, 87, gz, toon(0xf0e0c0)); boxAt(5, 5, 5, gx, 93.5, gz, toon(0xf0e0c0));
    mesh(CG.cone, toon(0x7ab0a0), scene, gx, 99, gz).scale.set(2.6, 6, 2.6);
    mesh(CG.box, toon(0x5a6a5a), scene, gx, 103.5, gz).scale.set(0.5, 3, 1.5);
    // distant city
    for (let i = 0; i < 40; i++) { const a = rand(0, 6.28), r = rand(120, 300); if (Math.abs(Math.cos(a) * r) < 90 && Math.abs(Math.sin(a) * r) < 90) continue; const h = rand(8, 18); boxAt(rand(10, 20), h, rand(10, 20), Math.cos(a) * r, h / 2, Math.sin(a) * r, toon(pick([0xf4ead8, 0xe8d0a8, 0xf2e2c4]))); }
    // string lights (night)
    lights = stdMat({color:0xfff4c8, emissive:0xffc860, emissiveIntensity:0});
    { const pts = []; for (let i = 0; i < 60; i++) { const t = i / 60, p2 = new THREE.Vector3(-40 + t * 80, 5 + Math.sin(t * Math.PI * 6) * 0.6, 15 + Math.sin(t * 9) * 3); pts.push(p2); mesh(CG.sph, lights, scene, p2.x, p2.y - 0.1, p2.z).scale.setScalar(0.07); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x333333}))); }
    lanterns = [new THREE.PointLight(0xffc860, 0, 50), new THREE.PointLight(0xff9a50, 0, 50)];
    lanterns[0].position.set(-12, 6, 15); lanterns[1].position.set(12, 6, 15); lanterns.forEach(l => scene.add(l));
    E.nightHooks.push(k => { lights.emissiveIntensity = k * 1.5; lanterns.forEach(l => l.intensity = k * 0.7); });
  }
  function spawnBalloon(x, y, z, owner) {
    const g = new THREE.Group();
    const m = mesh(balloonGeo, toon(pick([0x8a6fc7, 0x6b4bb3, 0x9b7fd4, 0x7a5cc0])), g, 0, 0, 0, 1.05); m.scale.set(0.9, 1.1, 0.9);
    mesh(CG.cone, toon(0x6b4bb3), g, 0, -1.15, 0).scale.set(0.15, 0.2, 0.15);
    const sg = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const str = new THREE.Line(sg, new THREE.LineBasicMaterial({color:0x333333})); str.frustumCulled = false; scene.add(str);
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.45), new THREE.MeshBasicMaterial({map:textTex('BULO', {w:128, h:48, bg:'#ffffff', color:'#6b4bb3'}), transparent:true}));
    mark.position.set(0, 0.1, 0.92); g.add(mark);
    g.position.set(x, y, z); scene.add(g);
    const b = {g, pos:g.position, str, owner, idx:E.drawT('seville.bulos'), el:E.label(''), bob:Math.random() * 6};
    b.el.style.display = 'none'; balloons.push(b); if (owner) owner.balloon = b; return b;
  }
  P.build = () => {
    balloons = []; waves = []; citizens = []; shotCD = 0; calmed = 0;
    world();
    E.bounds = [X0 + 0.5, X1 - 0.5, Z0 + 1, Z1 - 0.5];
    // neighbours (decor, cheer when bulos pop)
    for (let i = 0; i < 12; i++) { const c = makeChar(outfit(pick(['retiree', 'worker', 'student', 'owner', 'crowd']))); const x = rand(-50, 50), z = rand(-5, 50); const v = E.addVoter(c, x, z, {}); v.noTalk = true; citizens.push(v); }
    const PATHS = [[[-50, 10], [-50, 32], [-25, 32]], [[20, 8], [55, 8], [55, 16]], [[-30, -50], [-30, -20], [-55, -20]], [[30, -50], [30, -20], [55, -40]], [[-10, 30], [10, 30], [10, 55], [-10, 55]], [[-62, 55], [-62, 10]],
      [[-20, -16], [20, -16]], [[30, 19], [62, 19]], [[-40, 50], [-20, 50]], [[0, 0], [16, 8], [0, 24], [-16, 8]], [[-58, -40], [-40, -40]], [[46, -50], [60, -30]]];
    E.enemyPaths(PATHS).forEach((path) => {
      const c = makeChar({npc:'enemy_bcn_extremist', skin:pick(SKINS), hair:0x111111, style:'buzz', top:pick([0x1b1b1b, 0x2b2b33, 0x3a2a2a]), longSleeve:true, legs:0x2b2b33, extras:['shades', 'armband'], angry:true, shoes:'boots', bootColor:0x111111});
      const e = E.addEnemy(c, path, {lines:'seville.fake', patrol:1.8, chase:4.0, mode:'hold', rangeMul:0.9});
      spawnBalloon(e.pos.x, 4.6, e.pos.z, e);
    });
    E.setHero(P.hero, 0, 50, Math.PI);
    E.player.mode = 'hold';
  };
  function lineOfSight(a, b) { // the megaphone wave is blocked by walls, hedges and terraces
    for (let i = 1; i < 24; i++) { const t = i / 24, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
      if (E.boxes.some(q => y < q.h && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1)) return false; }
    return true;
  }
  const eye = () => new THREE.Vector3(E.player.pos.x, E.player.pos.y + 1.6, E.player.pos.z);
  function fireAt(b) {
    if (shotCD > 0) return; shotCD = 0.35;
    if (b && !lineOfSight(eye(), b.pos)) { toast(T('seville.blocked'), 1.4); b = null; }
    const from = eye();
    const ring = new THREE.Mesh(CG.torus, new THREE.MeshBasicMaterial({color:0xffd400, transparent:true, opacity:0.9})); ring.scale.setScalar(0.3); ring.position.copy(from); scene.add(ring);
    ring.lookAt(b ? b.pos : from.clone().add(new THREE.Vector3(-Math.sin(E.cam.yaw), 0.2, -Math.cos(E.cam.yaw))));
    waves.push({ring, from, to:b ? b.pos.clone() : null, b, t:0, dir:new THREE.Vector3(-Math.sin(E.cam.yaw), 0.15, -Math.cos(E.cam.yaw))});
    sfx(520, 0.18, 'sawtooth', 0.04, 1200);
    E.player.h = b ? Math.atan2(b.pos.x - E.player.pos.x, b.pos.z - E.player.pos.z) : E.player.h;
  }
  function pop(b) {
    if (b.popped) return; b.popped = true;
    burst(E.confetti, b.pos.x, b.pos.y, b.pos.z, 70, 6, [new THREE.Color(0x9b7fd4), new THREE.Color(0xffffff), new THREE.Color(0xffd400)]);
    scene.remove(b.g); scene.remove(b.str); b.el.remove(); balloons.splice(balloons.indexOf(b), 1);
    E.count++; const B = T('seville.bulos'), pair = B[b.idx % B.length];
    factCard(pair[0], T('seville.bulo'), pair[1], T('seville.fact'), 5, true);
    const e = b.owner; if (e) { e.balloon = null; e.deflated = true; e.bIdx = b.idx; e.stun = 1e9; e.pushT = 0; e.reT = 32; e.state = 'patrol'; e.bubbleShow = 2.5; e.el.innerHTML = '<div class="bubble">😟 ' + esc(T('seville.confused')) + '</div>'; }
    sfx(1400, 0.06, 'square', 0.06); sfx(200, 0.15, 'sawtooth', 0.04, 80); jingle();
    citizens.forEach(c => { if (c.pos.distanceTo(b.pos) < 18) c.hop = 1.2; });
    updHUD();
    checkDone();
  }
  function checkDone() { if (E.count >= P.need && calmed >= NEED2 && E.state === 'play') E.later(() => E.complete(), 1400); }
  function nearestDeflated(r = 3) { let best = null, bd = r; for (const e of E.enemies) { if (!e.deflated || e.converted) continue; const d = e.pos.distanceTo(E.player.pos); if (d < bd) { bd = d; best = e; } } return best; }
  function calmTalk(e) {
    const pair = T('seville.bulos')[e.bIdx % T('seville.bulos').length], bad = shuffle(T('seville.calmBad').slice());
    E.quiz({who:T('seville.agitator'), say:pair[0], ask:T('seville.calmAsk'), options:[fmt(T('seville.calmGood'), {fact:pair[1]}), bad[0], bad[1]], correct:0, onResult:ok => {
      if (ok) { e.converted = true; e.deflated = false; e.stun = 0; calmed++; e.calmMode = 'idle';
        burst(E.confetti, e.pos.x, 2.1, e.pos.z, 60, 5, [new THREE.Color(0xaa151b), new THREE.Color(0xf1bf00)]); toast(T('seville.calmed'), 2); jingle(); updHUD(); checkDone(); }
      else { toast(T('ui.bad'), 1.8); e.cool = 4; }
    }});
  }
  P.click = (x, y) => {
    let best = null, bd = 80;
    for (const b of balloons) {
      tmpV.copy(b.pos).project(camera); if (tmpV.z > 1) continue;
      const sx = (tmpV.x * 0.5 + 0.5) * innerWidth, sy = (-tmpV.y * 0.5 + 0.5) * innerHeight;
      const d = Math.hypot(sx - x, sy - y); if (d < bd) { bd = d; best = b; }
    }
    if (best) { if (best.pos.distanceTo(E.player.pos) > 32) toast(T('seville.tooFar'), 1.2); else fireAt(best); }
  };
  P.action = (a) => {
    if (a === 'talk') { const e = nearestDeflated(); if (e && !(e.cool > 0)) calmTalk(e); return true; }
    if (a !== 'fire') return false;
    E.player.megaT = Math.max(E.player.megaT || 0, 0.55); E.useTool('pistol', 'aim', 3);
    camera.getWorldDirection(tmpV2);
    let best = null, bs = -1;
    for (const b of balloons) { const d = b.pos.distanceTo(E.player.pos); if (d > 32) continue; tmpV.copy(b.pos).sub(camera.position).normalize(); const dot = tmpV.dot(tmpV2); if (dot > 0.88 && dot > bs) { bs = dot; best = b; } }
    if (!best) { let bd = 14; for (const b of balloons) { const d = b.pos.distanceTo(E.player.pos); if (d < bd) { bd = d; best = b; } } }
    fireAt(best); return true;
  };
  P.prompt = () => { const e = nearestDeflated(); if (!e) return null; return {text:(GP.connected ? 'Ⓧ ' : isTouch ? '💬 ' : '[E] ') + T('seville.calmBtn'), x:e.pos.x, y:2.6, z:e.pos.z}; };
  P.question = () => null;
  P.update = (dt) => {
    if (shotCD > 0) shotCD -= dt;
    for (const e of E.enemies) {
      if (e.cool > 0) e.cool -= dt;
      if (e.deflated && !e.converted) { e.reT -= dt; if (e.reT <= 0) { e.deflated = false; e.stun = 0; spawnBalloon(e.pos.x, 4.6, e.pos.z, e); e.bubbleShow = 2.5; e.el.innerHTML = '<div class="bubble bad">' + esc(pick(T('seville.fake'))) + '</div>'; } }
      if (e.deflated && !e.converted && !(e.bubbleShow > 0)) { e.el.innerHTML = '<div class="q">?</div>'; e.bubbleShow = 0.2; }
    }
    // labels for nearest balloons
    const near = balloons.map(b => [b, b.pos.distanceTo(E.player.pos)]).sort((a, b) => a[1] - b[1]);
    near.forEach(([b, d], i) => {
      if (i < 3 && d < 22) { const B = T('seville.bulos'); if (b.el.dataset.k !== lang + b.idx) { b.el.dataset.k = lang + b.idx; b.el.innerHTML = '<div class="bubble bulo"><b>' + esc(T('seville.bulo')) + ':</b> ' + esc(B[b.idx % B.length][0]) + '</div>'; } E.place(b.el, b.pos.x, b.pos.y + 1.6, b.pos.z); }
      else b.el.style.display = 'none';
    });
    // waves
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i]; w.t += dt;
      if (w.to) { w.ring.position.lerpVectors(w.from, w.to, Math.min(1, w.t / 0.28)); }
      else w.ring.position.addScaledVector(w.dir, dt * 40);
      w.ring.scale.setScalar(0.3 + w.t * 3); w.ring.material.opacity = Math.max(0, 0.9 - w.t * 1.8);
      if (w.to && w.t >= 0.28 && w.b && !w.b.popped) pop(w.b);
      if (w.t > 0.5) { scene.remove(w.ring); waves.splice(i, 1); }
    }
  };
  const handW = new THREE.Vector3();
  P.always = (dt) => {
    if (!balloons) return;
    for (const b of balloons) {
      b.bob += dt; const e = b.owner;
      if (e) { // tethered to the agitator's raised hand, swaying behind as he walks
        e.c.wrists[1].getWorldPosition(handW);
        const sx = Math.sin(b.bob * 1.1) * 0.5 - Math.sin(e.h) * Math.min(1, e.speed) * 0.6, sz = Math.cos(b.bob * 0.9) * 0.4 - Math.cos(e.h) * Math.min(1, e.speed) * 0.6;
        b.pos.set(handW.x + sx, handW.y + 3.0 + Math.sin(b.bob * 1.6) * 0.12, handW.z + sz);
        const a = b.str.geometry.attributes.position; a.setXYZ(0, handW.x, handW.y, handW.z); a.setXYZ(1, b.pos.x, b.pos.y - 1.15, b.pos.z); a.needsUpdate = true;
      }
      b.g.rotation.z = Math.sin(b.bob) * 0.1;
      b.g.rotation.y = Math.atan2(camera.position.x - b.pos.x, camera.position.z - b.pos.z);
    }
  };
  P.counters = () => [['✊ ' + T('seville.counter'), Math.min(E.count, P.need), P.need], ['👮 ' + T('seville.counterB'), Math.min(calmed, NEED2), NEED2]];
  P.goal = () => fmt(T('seville.goal'), {n:E.count, need:P.need, m:calmed, need2:NEED2});
  P.onLang = () => { if (balloons) balloons.forEach(b => b.el.dataset.k = ''); };
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 50, 22, 60); camera.lookAt(0, 4, -20); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#d9c7a0'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#2e7d32'; for (const b of E.boxes) g.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); },
    marks(g, mx, mz) { g.fillStyle = '#b48cff'; for (const b of balloons) { g.beginPath(); g.arc(mx(b.pos.x), mz(b.pos.z), 2.6, 0, 7); g.fill(); } }
  };
  P.focus = new THREE.Vector3(0, 0, 15);
  P.outroDur = 9;
  P.outroStart = () => {
    E.enemies.forEach(e => { e.c.root.visible = !!e.converted; e.holder.visible = false; e.el.style.display = 'none'; e.converted = true; if (e.c.root.visible) { const a = rand(0, 6.28); e.c.root.position.set(Math.cos(a) * 13, 0, 15 + Math.sin(a) * 13); e.c.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); giveFlag(e.c, 'es'); citizens.push({c:e.c, pos:e.c.root.position, custom:true, flag:true}); } });
    balloons.forEach(b => { scene.remove(b.g); scene.remove(b.str); b.el.remove(); }); balloons.length = 0;
    citizens.forEach((v, i) => { v.custom = true; const a = i / citizens.length * Math.PI * 2; v.pos.set(Math.cos(a) * 7.5, 0, 15 + Math.sin(a) * 7.5); v.c.root.position.copy(v.pos); v.c.root.rotation.y = Math.atan2(-v.pos.x, 15 - v.pos.z); });
    for (let i = 0; i < 6; i++) { const o = outfit('crowd'); o.flag = i % 2 ? 'es' : 'and'; const c = makeChar(o); const a = rand(0, 6.28); c.root.position.set(Math.cos(a) * 11, 0, 15 + Math.sin(a) * 11); scene.add(c.root); citizens.push({c, pos:c.root.position, custom:true, flag:true}); }
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 0.5) / 4, 0, 1));
    const a = t * 0.18;
    camera.position.lerp(tmpV.set(Math.sin(a) * 20, 6, 15 + Math.cos(a) * 20), 1 - Math.exp(-dt * 1.5)); camera.lookAt(0, 2.5, 15);
    const pc = E.player.c; pc.root.position.set(0, 0, 21); pc.root.rotation.y = Math.PI; animChar(pc, dt, 0, 'cheer');
    citizens.forEach(v => animChar(v.c, dt, 0, v.flag ? 'flag' : 'cheer'));
    if (t > 3 && Math.random() < dt * 2) { burst(E.fw, rand(-40, 40), rand(25, 45), rand(-40, -10), 140, 14, [new THREE.Color(0xaa151b), new THREE.Color(0xf1bf00), pick(CC)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  };
  P.news = () => ({kicker:T('seville.news.kicker'), title:T('seville.news.title'), line:T('seville.news.line'),
    bars:[[T('seville.news.a'), 54.6, 'linear-gradient(90deg,#d6001c,#ff6a6a)', T('seville.news.won')], [T('seville.news.b'), 11.2, '#555']]});
  return P;
})());
