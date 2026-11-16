'use strict';
/* =====================================================================
   FASE 8 — PEQUIM · Hutongs perto de Houhai · Outubro 2028
   "Céu Azul de Pequim": a poluição volta a subir com o inverno. Lin Mei,
   engenheira ambiental, troca fogões a carvão dos pátios por aquecimento
   elétrico (segurar R / clique / RT), convence moradores com fatos sobre
   a qualidade do ar e espanta vendedores de "curas milagrosas". O índice
   de qualidade do ar (IQA) cai e o céu fica azul.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -80, X1 = 80, Z0 = -80, Z1 = 80, NEED2 = 8, AQI0 = 320;
  const P = {
    id:'china', flag:'cn', music:'guzheng', callMode:'chat', need:10, touch:['talk', 'fire', 'sprint', 'use', 'mega'], touchIcons:{fire:'stove'}, touchLabels:{fire:'stove'},
    sky:{top:0x9a9a8a, bot:0xd8d0b8, fog:0xb8b0a0, sunPos:[-300, 220, -900], clouds:2, hemi:0.55, sunColor:0xffe8c8},
    hero:{glb:'models/hero_china.glb', female:true, face:'ea', bangs:true, skin:0xf2d4b6, eye:0x2a1608, hair:0x0a0808, style:'bob', top:0x2a5a8a, jacket:0x3a3a42, sleeve:0x3a3a42, longSleeve:true, legs:0x1a1a22, shoes:0xf2f2f2, extras:['megaphone', 'glasses']},
  };
  let stoves, fixed, aqi, smokeTex, aqiEl, crowd, holdT, lanterns, gates, GATE = null;

  let GREY = null, HALL = null; // Beijing hutong grey brick: blue-grey fired bricks, lime mortar, soot near the ground
  const brick = () => texMat(GREY || (GREY = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c4bc'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 16; g.fillStyle = `hsl(${rand(200, 230)},${rand(3, 8)}%,${rand(42, 56)}%)`; g.fillRect(x + 2, y + 2, 60, 12); }
    noiseOverlay(g, w, h, 0.12, 1); const gr = g.createLinearGradient(0, h * 0.75, 0, h); gr.addColorStop(0, 'rgba(30,30,30,0)'); gr.addColorStop(1, 'rgba(30,30,30,.3)'); g.fillStyle = gr; g.fillRect(0, h * 0.75, w, h * 0.25); })), 4, 1, {roughness:0.9});
  function tileRoof(x, z, w, d, h, rot = 0) { // grey tiled roof with upturned eaves
    const g = new THREE.Group(); g.position.set(x, h, z); g.rotation.y = rot; scene.add(g);
    const tiles = canvasTex(64, 64, (gg) => { gg.fillStyle = '#4a4a4e'; gg.fillRect(0, 0, 64, 64); for (let i = 0; i < 64; i += 8) { gg.fillStyle = 'rgba(0,0,0,.35)'; gg.fillRect(i, 0, 3, 64); gg.fillStyle = 'rgba(255,255,255,.08)'; gg.fillRect(i + 4, 0, 2, 64); } });
    const m = stdMat({map:tiles, roughness:0.8}); m.map.repeat.set(w / 2, 1);
    for (const s of [-1, 1]) { const r = mesh(CG.box, m, g, 0, 0.7, s * d / 4); r.scale.set(w + 0.8, 0.12, d / 2 + 0.7); r.rotation.x = s * 0.5; }
    mesh(CG.box, toon(0x3a3a3e), g, 0, 1.25, 0).scale.set(w + 1.2, 0.25, 0.3);
    for (const s of [-1, 1]) { const e = mesh(CG.cone, toon(0x3a3a3e), g, s * (w / 2 + 0.6), 1.4, 0); e.scale.set(0.15, 0.4, 0.15); e.rotation.z = -s * 0.6; }
    return g;
  }
  let LM = null;
  function lantern(x, y, z, cord) { // red silk lantern: body, gold caps, cord and tassel (baked)
    LM = LM || {red:stdMat({color:0xd8201a, emissive:0xff3010, emissiveIntensity:0.45, roughness:0.6}), gold:toon(0xc8a040, {metalness:0.6, roughness:0.35}), dark:toon(0x2a2a2a)};
    const g = new THREE.Group(); g.position.set(x, y, z);
    mesh(CG.sph, LM.red, g, 0, 0, 0).scale.set(0.34, 0.3, 0.34);
    for (const k of [-1, 1]) mesh(CG.cyl, LM.gold, g, 0, k * 0.27, 0).scale.set(0.17, 0.06, 0.17);
    mesh(CG.box, LM.red, g, 0, -0.45, 0).scale.set(0.05, 0.3, 0.05);
    mesh(CG.box, LM.dark, g, 0, 0.3 + cord / 2, 0).scale.set(0.015, cord, 0.015);
    bake(g); lanterns.push(LM.red);
  }
  let SMAT = null;
  function stoveMats() { if (SMAT) return SMAT; // materials of the stoves and heat pumps, made once
    const iron = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2e2c2a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); for (let i = 0; i < 26; i++) { g.fillStyle = pick(['rgba(130,62,28,.35)', 'rgba(160,82,36,.28)', 'rgba(90,44,22,.35)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(3, 14), rand(2, 9), rand(0, 3), 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); });
    const flue = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#5a5854'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.2, 1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,10,10,.75)'); gr.addColorStop(0.5, 'rgba(20,20,20,.2)'); gr.addColorStop(1, 'rgba(40,30,20,.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(140,70,30,.3)'; g.fillRect(rand(0, w), rand(0, h), rand(3, 10), rand(6, 20)); } });
    const brick = canvasTex(64, 64, (g) => { g.fillStyle = '#141414'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.25, 1); g.fillStyle = '#050505'; for (const [x, y] of [[32, 32], [20, 22], [44, 22], [20, 42], [44, 42], [32, 12], [32, 52], [12, 32], [52, 32]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
    const grille = canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.strokeStyle = '#2a2c30'; g.lineWidth = 2.4; for (let r = 10; r < 64; r += 7) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke(); } g.fillStyle = '#2a2c30'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); });
    const louver = canvasTex(64, 128, (g) => { g.fillStyle = '#dcdedd'; g.fillRect(0, 0, 64, 128); for (let y = 2; y < 128; y += 7) { g.fillStyle = '#5a5e62'; g.fillRect(3, y, 58, 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(3, y + 3, 58, 1); } });
    const casing = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.035, 1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,90,100,.08)'; g.fillRect(0, h - 10, w, 10); });
    const plate = textTex(['LÜSE · 绿色', 'HEAT PUMP  R290', '3.5 kW · COP 4.2'], {w:256, h:110, bg:'#2a3a4a', color:'#e8f0f4', size:22});
    const label = canvasTex(64, 96, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#1d5fb0'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.fillText('能效 1', 14, 12); ['#00a651', '#50b848', '#bed630', '#fff200', '#fdb913', '#f37021', '#ed1c24'].forEach((c, i) => { g.fillStyle = c; g.fillRect(6, 22 + i * 10, 20 + i * 5, 8); }); g.fillStyle = '#111'; g.beginPath(); g.moveTo(58, 22); g.lineTo(48, 26); g.lineTo(58, 30); g.fill(); });
    const pad = canvasTex(64, 64, (g) => { g.fillStyle = '#a8a69e'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.2, 1); });
    SMAT = {iron:stdMat({map:iron, roughness:0.85, metalness:0.35}), iron2:toon(0x1e1c1a, {roughness:0.6, metalness:0.5}), flue:stdMat({map:flue, roughness:0.75, metalness:0.4}), steel:toon(0xb8bcc0, {metalness:0.8, roughness:0.28}),
      glow:stdMat({color:0x2a1008, emissive:0xff5a14, emissiveIntensity:1.1}), brick:stdMat({map:brick, roughness:1}), coal:toon(0x111111, {roughness:0.9}), bucket:toon(0x3a4a5a, {metalness:0.5, roughness:0.5}),
      soot:new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.32, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}),
      pad:stdMat({map:pad, roughness:1}), rubber:toon(0x1a1a1a, {roughness:0.9}), dkgrey:toon(0x3a3e42, {metalness:0.4, roughness:0.5}), casing:stdMat({map:casing, roughness:0.35, metalness:0.15}), casing2:toon(0xd8dcdc, {roughness:0.3, metalness:0.2}),
      dark:toon(0x16181a, {roughness:0.8}), blade:toon(0x2c3034, {roughness:0.4, metalness:0.3}), grille:stdMat({map:grille, transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.5, metalness:0.4}),
      louver:stdMat({map:louver, roughness:0.4}), plate:stdMat({map:plate, roughness:0.4, metalness:0.3}), label:stdMat({map:label, roughness:0.6}), foam:toon(0x151515, {roughness:0.95}), copper:toon(0xc87a48, {metalness:0.8, roughness:0.3})};
    return SMAT; }
  function siheyuan(cx, cz, face, withStove) { // courtyard house: grey brick walls, red gate with lanterns, coal stove in the yard
    const W = 18, D = 16, wallH = 3.4;
    const bm = brick();
    for (const [x, z, w, d] of [[0, -D / 2, W, 0.6], [-W / 2, 0, 0.6, D], [W / 2, 0, 0.6, D]]) boxAt(w, wallH, d, cx + x, wallH / 2, cz + z * face, bm, {collide:true});
    boxAt(W / 2 - 1.6, wallH, 0.6, cx - W / 4 - 0.8, wallH / 2, cz + D / 2 * face, bm, {collide:true}); boxAt(W / 2 - 1.6, wallH, 0.6, cx + W / 4 + 0.8, wallH / 2, cz + D / 2 * face, bm, {collide:true});
    // red gate + lanterns
    { // gate: a frame of red posts and lintel, a stone threshold and two drum stones, and two lacquered leaves with gold studs and ring knockers hung on hinges — some gates stand open, some ajar, the others open as the heroine walks up to them
      const gz = cz + D / 2 * face, red = toon(0x8a1a14, {roughness:0.55}), gold = toon(0xd8a840, {metalness:0.75, roughness:0.3}), stone = toon(0xa8a49c, {roughness:0.9});
      for (const sx of [-1, 1]) { mesh(CG.box, red, scene, cx + sx * 1.68, 1.6, gz).scale.set(0.22, 3.2, 0.5); const dr = mesh(CG.cyl, stone, scene, cx + sx * 1.95, 0.42, gz + face * 0.45); dr.scale.set(0.34, 0.12, 0.34); dr.rotation.x = Math.PI / 2; mesh(CG.box, stone, scene, cx + sx * 1.95, 0.18, gz + face * 0.4).scale.set(0.5, 0.36, 0.6); }
      mesh(CG.box, red, scene, cx, 3.05, gz).scale.set(3.6, 0.32, 0.5); mesh(CG.box, stone, scene, cx, 0.08, gz).scale.set(3.4, 0.16, 0.55);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), stdMat({map:textTex('福 · 安', {w:192, h:58, bg:'#1a1a1a', color:'#e8c050', size:34})})); pl.position.set(cx, 3.05, gz + face * 0.26); if (face < 0) pl.rotation.y = Math.PI; scene.add(pl);
      const leafT = GATE || (GATE = canvasTex(128, 256, (g) => { g.fillStyle = '#b4241a'; g.fillRect(0, 0, 128, 256); noiseOverlay(g, 128, 256, 0.08, 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 6, 256); g.fillRect(122, 0, 6, 256); g.fillRect(0, 0, 128, 6); g.fillRect(0, 250, 128, 6); for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const x = 20 + c * 29, y = 28 + r * 30; const gr = g.createRadialGradient(x - 2, y - 2, 1, x, y, 7); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#d8a840'); gr.addColorStop(1, '#7a5a18'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); } }));
      const lm = stdMat({map:leafT, roughness:0.45}), base = 0;   // every gate is shut until the heroine walks up to it
      const leaves = [-1, 1].map(sx => { const hinge = new THREE.Group(); hinge.position.set(cx + sx * 1.56, 0, gz); scene.add(hinge); const lf = mesh(CG.box, lm, hinge, -sx * 0.77, 1.5, 0); lf.scale.set(1.54, 2.86, 0.09);
        const kn = mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 14), gold, hinge, -sx * 1.32, 1.4, face * 0.07); const bs = mesh(CG.cyl, gold, hinge, -sx * 1.32, 1.5, face * 0.05); bs.scale.set(0.06, 0.03, 0.06); bs.rotation.x = Math.PI / 2; return {hinge, sx}; });
      const box = {x0:cx - 1.56, x1:cx + 1.56, z0:gz - 0.12, z1:gz + 0.12, h:3}; E.boxes.push(box); gates.push({x:cx, z:gz, face, leaves, base:[base, base], a:[0, 0], open:0, box, hall:[]}); }
    tileRoof(cx, cz + D / 2 * face, 4.2, 1.6, 3.2);
    for (const s of [-1, 1]) lantern(cx + s * 1.9, 2.75, cz + (D / 2 + 0.5) * face, 0.55);
    // main hall at the back + side rooms
    boxAt(W - 3, 3.0, 5, cx, 1.5, cz - (D / 2 - 3.4) * face, surf('stucco', 2, 1, {color:0xb8b4ac}), {collide:true});
    tileRoof(cx, cz - (D / 2 - 3.4) * face, W - 3, 5.6, 3.0);
    { const hz = cz - (D / 2 - 5.95) * face, lat = HALL || (HALL = canvasTex(128, 128, (g) => { g.fillStyle = '#efe4c8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8a2216'; g.lineWidth = 5; g.strokeRect(3, 3, 122, 122); g.lineWidth = 3; for (let k = 16; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 128); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(128, k); g.stroke(); } g.strokeStyle = 'rgba(138,34,22,.7)'; g.lineWidth = 2; for (let k = 0; k < 128; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 32, 32); g.stroke(); } })), lm = stdMat({map:lat, roughness:0.8, emissive:0x302010, emissiveIntensity:0.25}), fr = toon(0x8a2216, {roughness:0.55});
      for (let k = -2; k <= 2; k++) { const x = cx + k * 3; mesh(CG.box, fr, scene, x, 1.5, hz).scale.set(2.2, 2.4, 0.14);
        if (k) { const w = mesh(CG.box, lm, scene, x, 1.75, hz + face * 0.04); w.scale.set(1.8, 1.5, 0.1); mesh(CG.box, fr, scene, x, 0.55, hz + face * 0.05).scale.set(1.9, 0.7, 0.1); }
        else { mesh(CG.box, toon(0x140c08), scene, x, 1.2, hz + face * 0.02).scale.set(1.7, 2.1, 0.08); for (const sx of [-1, 1]) { const h2 = new THREE.Group(); h2.position.set(x + sx * 0.85, 0, hz + face * 0.06); scene.add(h2); const d2 = mesh(CG.box, lm, h2, -sx * 0.42, 1.2, 0); d2.scale.set(0.84, 2.1, 0.06); h2.rotation.y = 0; gates[gates.length - 1].hall.push({h:h2, sx, x, z:hz}); } } }
      for (let k = -2.5; k <= 2.5; k++) mesh(CG.cyl, fr, scene, cx + k * 3, 1.5, hz + face * 0.35).scale.set(0.14, 3.0, 0.14); }
    { const tg = VEG.tree({h:7.4, r:2.7, tr:0.25, mat:VEG.bloom(0xe8c84a), mat2:VEG.bloom(0xd8b03a), sprigColor:0xd8c860, sprigs:14}); tg.position.set(cx + 4, 0, cz); bake(tg); } E.circle(cx + 4, cz, 0.35);
    if (withStove) {
      const sx = cx - 4.5, sz = cz - (D / 2 - 7.2) * face;
      const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = face > 0 ? 0 : Math.PI; scene.add(g);
      const SM = stoveMats(), old = new THREE.Group(); g.add(old);
      // old coal stove: a cast-iron honeycomb-briquette stove on three legs, ash door with a grate, a kettle on the hob, a flue pipe with an elbow and a rain cap, briquettes stacked beside it, a coal bucket and tongs
      const body = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 22), SM.iron, old, 0, 0.62, 0);
      for (const y of [0.18, 1.08]) mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 22), SM.iron2, old, 0, y, 0).rotation.x = Math.PI / 2;
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const l = mesh(CG.box, SM.iron2, old, Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36); l.scale.set(0.07, 0.16, 0.07); }
      mesh(CG.cyl, SM.iron2, old, 0, 1.13, 0).scale.set(0.47, 0.06, 0.47); const hob = mesh(CG.cyl, SM.glow, old, 0, 1.165, 0); hob.scale.set(0.16, 0.012, 0.16);
      const door = mesh(CG.box, SM.iron2, old, 0, 0.36, 0.44); door.scale.set(0.3, 0.22, 0.04); mesh(CG.box, SM.glow, old, 0, 0.36, 0.461).scale.set(0.22, 0.13, 0.01); for (let k = -2; k <= 2; k++) mesh(CG.box, SM.iron, old, k * 0.045, 0.36, 0.468).scale.set(0.012, 0.14, 0.01);
      mesh(CG.cyl, SM.steel, old, 0.05, 1.3, 0).scale.set(0.17, 0.24, 0.17); mesh(CG.sph, SM.steel, old, 0.05, 1.42, 0).scale.set(0.17, 0.08, 0.17); const sp = mesh(CG.cyl, SM.steel, old, 0.24, 1.32, 0); sp.scale.set(0.025, 0.2, 0.025); sp.rotation.z = -0.9; const hd = mesh(new THREE.TorusGeometry(0.11, 0.012, 5, 12, Math.PI), SM.iron, old, 0.05, 1.5, 0); hd.rotation.y = Math.PI / 2;
      const pipe = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 12), SM.flue, old, -0.2, 1.4, -0.22); const elb = mesh(CG.sph, SM.flue, old, -0.2, 1.66, -0.22); elb.scale.setScalar(0.08);
      const up = mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 12), SM.flue, old, -0.2, 2.6, -0.22); for (const y of [2.0, 2.9]) mesh(new THREE.TorusGeometry(0.08, 0.012, 5, 12), SM.iron2, old, -0.2, y, -0.22).rotation.x = Math.PI / 2;
      const cap = mesh(CG.cone, SM.iron2, old, -0.2, 3.66, -0.22); cap.scale.set(0.2, 0.12, 0.2); for (const e of [-1, 1]) mesh(CG.box, SM.iron2, old, -0.2 + e * 0.07, 3.6, -0.22).scale.set(0.01, 0.12, 0.01);
      const coal = [];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (r > 1 && k > 2 - r + 1) continue; const b = mesh(CG.cyl, SM.brick, old, 0.82 + (k % 2) * 0.27, 0.06 + r * 0.115, -0.15 + (k >> 1) * 0.27); b.scale.set(0.12, 0.11, 0.12); coal.push(b); }
      const bk = mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.32, 14, 1, true), SM.bucket, old, -0.75, 0.16, 0.2); bk.material.side = THREE.DoubleSide; mesh(CG.cyl, SM.coal, old, -0.75, 0.27, 0.2).scale.set(0.155, 0.04, 0.155); const bh = mesh(new THREE.TorusGeometry(0.16, 0.008, 4, 12, Math.PI), SM.iron, old, -0.75, 0.32, 0.2); bh.rotation.y = 0.4;
      const tg = mesh(CG.box, SM.iron, old, -0.62, 0.5, 0.36); tg.scale.set(0.02, 0.9, 0.02); tg.rotation.z = 0.2;
      const soot = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), SM.soot); soot.rotation.x = -Math.PI / 2; soot.position.set(0.1, 0.012, 0); old.add(soot);
      // new air-source heat pump: rounded casing on rubber feet on a concrete pad, a fan behind a round grille, louvred side, insulated copper pipes into the wall, a rating plate and an energy label
      const pump = new THREE.Group(); pump.visible = false; g.add(pump);
      mesh(CG.box, SM.pad, pump, 0, 0.06, 0).scale.set(1.35, 0.12, 0.7);
      for (const e of [-0.42, 0.42]) { mesh(CG.box, SM.rubber, pump, e, 0.15, 0).scale.set(0.12, 0.06, 0.48); mesh(CG.box, SM.dkgrey, pump, e, 0.19, 0).scale.set(0.08, 0.04, 0.5); }
      const W = 1.1, Hh = 0.86, Dd = 0.42, y0 = 0.21;
      mesh(CG.box, SM.casing, pump, 0, y0 + Hh / 2, 0).scale.set(W, Hh, Dd); for (const [yy, ss] of [[y0 + Hh, 1], [y0, 1]]) { const ed = mesh(CG.box, SM.casing2, pump, 0, yy, 0); ed.scale.set(W + 0.02, 0.03, Dd + 0.02); }
      mesh(CG.box, SM.casing2, pump, 0, y0 + Hh + 0.02, 0).scale.set(W - 0.06, 0.02, Dd - 0.06);
      const fx = -0.14, fy = y0 + Hh / 2 + 0.02, fr = 0.31; const ring = mesh(new THREE.TorusGeometry(fr, 0.025, 8, 28), SM.casing2, pump, fx, fy, Dd / 2 + 0.01);
      mesh(new THREE.CircleGeometry(fr, 28), SM.dark, pump, fx, fy, Dd / 2 - 0.08);
      const fan = new THREE.Group(); fan.position.set(fx, fy, Dd / 2 - 0.05); pump.add(fan); mesh(CG.cyl, SM.dkgrey, fan, 0, 0, 0).scale.set(0.07, 0.06, 0.07); fan.children[0].rotation.x = Math.PI / 2;
      for (let k = 0; k < 3; k++) { const bl = new THREE.Group(); bl.rotation.z = k * Math.PI * 2 / 3; fan.add(bl); const b = mesh(CG.box, SM.blade, bl, 0, 0.15, 0); b.scale.set(0.13, 0.22, 0.012); b.rotation.y = 0.35; }
      const gr = new THREE.Mesh(new THREE.CircleGeometry(fr, 28), SM.grille); gr.position.set(fx, fy, Dd / 2 + 0.012); pump.add(gr);
      const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.32, Hh - 0.12), SM.louver); lv.position.set(0.37, y0 + Hh / 2, Dd / 2 + 0.003); pump.add(lv);
      for (const e of [-1, 1]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(Dd - 0.06, Hh - 0.16), SM.louver); sl.position.set(e * (W / 2 + 0.003), y0 + Hh / 2, 0); sl.rotation.y = e * Math.PI / 2; pump.add(sl); }
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.13), SM.plate); plate.position.set(0.37, y0 + Hh - 0.1, Dd / 2 + 0.006); pump.add(plate);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.18), SM.label); lab.position.set(0.44, y0 + 0.2, Dd / 2 + 0.006); pump.add(lab);
      const bar = mesh(CG.box, SM.casing2, pump, fx, fy, Dd / 2 + 0.02); bar.scale.set(0.02, fr * 2 - 0.04, 0.012);
      for (const [yy, rr, m] of [[0.58, 0.032, SM.foam], [0.42, 0.024, SM.foam]]) { const p1 = mesh(CG.cyl, m, pump, W / 2 + 0.06, yy + 0.2, -0.05); p1.scale.set(rr, 0.42, rr); const p2 = mesh(CG.cyl, m, pump, W / 2 + 0.06, yy + 0.41, -0.32); p2.scale.set(rr, 0.55, rr); p2.rotation.x = Math.PI / 2; mesh(CG.cyl, SM.copper, pump, W / 2 + 0.06, yy + 0.41, -0.6).scale.set(rr * 0.6, 0.06, rr * 0.6); }
      const cond = mesh(CG.cyl, SM.dkgrey, pump, -W / 2 + 0.1, 0.17, Dd / 2 - 0.05); cond.scale.set(0.015, 0.1, 0.015);
      const smokeT = smokeTex; const smoke = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:smokeT, depthWrite:false, transparent:true, color:0x403c38})); g.add(s); smoke.push({s, t:i / 5}); }
      E.circle(sx, sz, 0.75, 1.2);
      stoves.push({x:sx, z:sz, g, old, coal, pump, smoke, fan, done:false, p:0, pipeTop:new THREE.Vector3(-0.2, 3.7, -0.22)});
    }
  }
  // ------------------------------------------------------------------ the city beyond the playable area, after the real Beijing: hutongs with tiled roofs round Houhai, the Drum and Bell Towers, Jingshan hill and the Forbidden City to the south, the Temple of Heaven, the Olympic Green with the Bird's Nest and the Water Cube to the north, the 2nd Ring Road all round, residential compounds, a shopping mall, the CBD towers to the east, the Central Radio & TV Tower and the Western Hills
  let ring2, bullet, streetCars;
  function backdrop() {
    const MG = {};
    const add = (key, mat, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const b = MG[key] || (MG[key] = {mat, list:[]}); b.list.push({geo, m:new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz))}); };
    const flush = () => { for (const k in MG) { let n = 0; const gs = MG[k].list.map(({geo, m}) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); n += g.attributes.position.count; return g; });
      const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2); let o = 0; for (const g of gs) { P2.set(g.attributes.position.array, o * 3); N2.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U2.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); const me = new THREE.Mesh(g, MG[k].mat); me.receiveShadow = true; scene.add(me); } };
    const tbox = (w, h, d, tw, th) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) { uv.setXY(i, 0.02, 0.02); continue; } uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(dims[f][0] / tw)), uv.getY(i) * Math.max(1, Math.round(dims[f][1] / th))); } return g; };
    const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 20), CO = new THREE.ConeGeometry(1, 1, 4, 1), SP = new THREE.SphereGeometry(1, 16, 10);
    const T = (w, h, f) => { const t = canvasTex(w, h, f); t.anisotropy = 4; return t; }, M = (map, o = {}) => stdMat(Object.assign({map, roughness:0.85}, o));
    // ---------- materials
    // residential facade: one bay = 2 flats wide, 3 floors high; enclosed balconies with white frames, windows with curtains, air conditioners, a few lights on
    const aptT = (wall, band) => T(256, 192, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); for (let r = 0; r < 3; r++) { const y0 = r * 64; g.fillStyle = band; g.fillRect(0, y0 + 58, w, 6); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y0 + 64 - 1, w, 1);
        for (let c = 0; c < 4; c++) { const x0 = c * 64; if (c % 2 === 0) { g.fillStyle = '#e8ecee'; g.fillRect(x0 + 4, y0 + 10, 56, 44); const gr = g.createLinearGradient(0, y0 + 12, 0, y0 + 52); gr.addColorStop(0, '#7f97ab'); gr.addColorStop(1, '#3c4d5c'); g.fillStyle = gr; g.fillRect(x0 + 7, y0 + 13, 50, 30); g.fillStyle = '#e8ecee'; for (let k = 1; k < 4; k++) g.fillRect(x0 + 7 + k * 12.5, y0 + 13, 2, 30); g.fillStyle = wall; g.fillRect(x0 + 4, y0 + 44, 56, 10); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x0 + 4, y0 + 44, 56, 2); if (Math.random() < 0.3) { g.fillStyle = pick(['#d8c0a0', '#c8a8a8', '#a8b8a0']); g.fillRect(x0 + 8 + rand(0, 30), y0 + 14, 10, 28); } }
          else { g.fillStyle = '#2e3a46'; g.fillRect(x0 + 14, y0 + 14, 36, 32); g.fillStyle = 'rgba(150,180,205,.4)'; g.fillRect(x0 + 15, y0 + 15, 16, 30); g.fillStyle = '#e4e4e0'; g.fillRect(x0 + 31, y0 + 14, 2, 32); g.fillRect(x0 + 12, y0 + 46, 40, 3); if (Math.random() < 0.6) { g.fillStyle = '#f0f0ec'; g.fillRect(x0 + 50, y0 + 34, 12, 10); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 52, y0 + 36, 8, 6); } }
          if (Math.random() < 0.12) { g.fillStyle = 'rgba(255,214,140,.55)'; g.fillRect(x0 + 8, y0 + 14, 48, 28); } } } });
    const APT = [['#e2d6c2', '#cfc1a8'], ['#e8cfc4', '#d2b2a4'], ['#dcd8cc', '#c2bdb0'], ['#e9e1cc', '#d6c9a8'], ['#d6dde0', '#bcc6cc']].map(([a, b]) => M(aptT(a, b), {roughness:0.9}));
    // curtain walls: mullions, spandrels at every floor, the sky reflected panel by panel, offices lit here and there
    const glassT = (tint, sky) => T(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky); gr.addColorStop(0.55, tint); gr.addColorStop(1, sky); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(${rand(200, 255) | 0},${rand(220, 255) | 0},255,${rand(0, 0.16).toFixed(2)})`; g.fillRect(c * 32, r * 32, 32, 26); if (Math.random() < 0.05) { g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(c * 32 + 2, r * 32 + 2, 28, 22); } }
      g.fillStyle = 'rgba(30,40,50,.55)'; for (let r = 0; r < 16; r++) g.fillRect(0, r * 32 + 26, w, 6); g.fillStyle = 'rgba(220,228,236,.75)'; for (let c = 0; c <= 8; c++) g.fillRect(c * 32 - 1, 0, 2, h); });
    const GL = [['#3d6584', '#a9c4da'], ['#2f5566', '#9cbcc8'], ['#4f6f92', '#c4d6e6'], ['#2a3f52', '#8aa6bc'], ['#5a7f8c', '#c8dee4']].map(([a, b]) => M(glassT(a, b), {roughness:0.12, metalness:0.55}));
    const tileT = (base) => T(128, 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(x, 0, 8, h); } for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y, w, 1); } noiseOverlay(g, w, h, 0.08, 1); });
    const tileG = M(tileT('#55585c'), {roughness:0.7}), tileY = M(tileT('#d8a42a'), {roughness:0.45, metalness:0.15}), tileB = M(tileT('#22407a'), {roughness:0.45, metalness:0.1}), tileGn = M(tileT('#2c6a50'), {roughness:0.5});
    const brickG = M(T(128, 64, (g, w, h) => { g.fillStyle = '#7d7f80'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) { g.fillStyle = pick(['#8a8c8d', '#74777a', '#82847f', '#6e7174']); g.fillRect(x, y, 15, 7); } noiseOverlay(g, w, h, 0.1, 1); }));
    const redW = M(T(128, 64, (g, w, h) => { g.fillStyle = '#9c2a1c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 2); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(60,20,10,.15)'; g.fillRect(rand(0, w), 0, rand(2, 6), h); } }), {roughness:0.9}), red = toon(0xa8241a, {roughness:0.6}), white = toon(0xece8de, {roughness:0.7}), gold = toon(0xe0b040, {metalness:0.7, roughness:0.3});
    const conc = M(T(64, 64, (g) => { g.fillStyle = '#b0aca4'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.12, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 30, 64, 2); }), {roughness:0.9}), water = stdMat({color:0x4f6f7f, roughness:0.06, metalness:0.35});
    const shopT = T(512, 64, (g, w, h) => { g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); const S = ['超市', '药店', '银行', '面馆', '咖啡', '书店', '花店', '饺子']; for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = pick(['#c8203a', '#1d5fb0', '#2f8a3a', '#e8a010', '#6a3a8a']); g.fillRect(x + 4, 4, 56, 16); g.fillStyle = '#fff'; g.font = 'bold 12px sans-serif'; g.fillText(S[i], x + 18, 17); g.fillStyle = '#2a3440'; g.fillRect(x + 6, 24, 52, 38); g.fillStyle = 'rgba(255,226,160,.6)'; g.fillRect(x + 8, 26, 48, 34); g.fillStyle = '#e8e2d6'; g.fillRect(x + 31, 24, 2, 38); } });
    const shopM = M(shopT, {emissive:0x403020, emissiveIntensity:0.4}), road = M(T(64, 64, (g) => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.15, 1); g.fillStyle = '#e6e4d8'; g.fillRect(31, 0, 2, 30); }), {roughness:0.95});
    const prism = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, {depth:1, bevelEnabled:false}); g.translate(0, 0, -0.5); return g; })();
    // a hip roof with up-turned eaves: a flared, four-sided cone
    const hip = (() => { const g = new THREE.LatheGeometry([new THREE.Vector2(1.0, 0), new THREE.Vector2(0.86, 0.16), new THREE.Vector2(0.6, 0.42), new THREE.Vector2(0.3, 0.78), new THREE.Vector2(0.02, 1)], 4); g.rotateY(Math.PI / 4); return g; })();
    const gr = (x0, x1, z0, z1, m, y) => plane(x0, x1, z0, z1, m, y, false);
    // ---------- hutongs: real courtyard blocks (siheyuan) — a main hall on the north side, wings east and west, a gate wall on the alley with a red door, a tree in the yard — mixed with a few 3–5 storey brick blocks, along a grid of alleys and tree-lined streets with traffic
    const pave = surf('paving', 1, 1, {color:0x7e7c76}), alley = M(T(64, 64, (g) => { g.fillStyle = '#6c6a66'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.16, 1); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,36,30,.12)'; g.beginPath(); g.ellipse(rand(0, 64), rand(0, 64), rand(4, 12), rand(3, 8), 0, 0, 7); g.fill(); } }), {roughness:0.95});
    gr(-345, -80, -455, 505, M(alley.map, {roughness:0.95}), 0.002); gr(-80, 315, 80, 505, M(alley.map), 0.002); gr(-80, 315, -455, -80, M(alley.map), 0.002);
    for (const m of [alley]) m.map.repeat.set(1, 1);
    const inPlay = (x, z) => x > -86 && x < 52 && z > -86 && z < 86, lakeZ = (x, z) => x > -86 && x < 8 && z < -64 && z > -154, towers = (x, z) => x > -70 && x < -10 && z < -150 && z > -240, jing = (x, z) => Math.hypot((x + 10) / 78, (z - 262) / 52) < 1, fc = (x, z) => x > -130 && x < 110 && z > 300 && z < 500, mall = (x, z) => (x > 120 && x < 290 && z > 20 && z < 190) || (z > -372 && z < -288) || (x > 100 && x < 330 && z > 160 && z < 330);
    const blocked = (x, z, r = 14) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => inPlay(x + a, z + b) || lakeZ(x + a, z + b) || towers(x + a, z + b) || jing(x + a, z + b) || fc(x + a, z + b) || mall(x + a, z + b));
    const yardTrees = [];
    const court = (cx, cz) => { const W = rand(22, 26), D = rand(22, 26), h = rand(3.2, 3.6), rh = rand(2.2, 2.6), rot = Math.random() < 0.5 ? 0 : Math.PI; // a 2x mirrored layout keeps variety
      const part = (x, z, w, d, along) => { add('wall', brickG, BX, x, h / 2, z, 0, w, h, d); if (along) { add('roof', tileG, prism, x, h - 0.05, z, 0, d + 1.4, rh * 2, w + 0.8); add('ridge', toon(0x3a3c40), BX, x, h - 0.05 + rh, z, 0, w + 1.0, 0.32, 0.36); } else { add('roof', tileG, prism, x, h - 0.05, z, Math.PI / 2, d + 0.8, rh * 2, w + 1.4); add('ridge', toon(0x3a3c40), BX, x, h - 0.05 + rh, z, 0, 0.36, 0.32, d + 1.0); } };
      const s = rot ? -1 : 1; part(cx, cz - s * (D / 2 - 3.5), W - 1, 7, true); part(cx - W / 2 + 3, cz, 5.5, D - 14, false); part(cx + W / 2 - 3, cz, 5.5, D - 14, false);
      add('cwall', brickG, BX, cx, 1.4, cz + s * (D / 2 - 0.3), 0, W - 1, 2.8, 0.6); add('ccap', tileG, BX, cx, 2.9, cz + s * (D / 2 - 0.3), 0, W - 0.6, 0.3, 1.0);
      const gx = cx + rand(-W * 0.3, W * 0.3); add('gate', red, BX, gx, 1.25, cz + s * (D / 2 + 0.02), 0, 1.7, 2.5, 0.1); add('gater', tileG, prism, gx, 2.9, cz + s * (D / 2), Math.PI / 2, 1.6, 1.4, 2.6);
      if (Math.random() < 0.8) yardTrees.push([cx + rand(-3, 3), cz + rand(-2, 3) * s]); };
    const lowrise = (cx, cz) => { const w = rand(18, 30), d = rand(12, 16), fl = 3 + (Math.random() * 3 | 0), h = fl * 3.2, st = pick([0, 1, 3]); add('apt' + st, APT[st], tbox(w, h, d, 16, 12), cx, h / 2, cz); add('lrc', conc, BX, cx, h + 0.25, cz, 0, w + 0.4, 0.5, d + 0.4); add('tank', toon(0x9aa0a6, {metalness:0.4}), CY, cx + w * 0.3, h + 1.4, cz, 0, 1.2, 2.4, 1.2); };
    const STREETX = [-130, -230, -330, 110, 230], STREETZ = [-150, -260, -380, 150, 240, 380];
    const onStreet = (x, z, m = 22) => STREETX.some(sx => Math.abs(x - sx) < m) || STREETZ.some(sz => Math.abs(z - sz) < m);
    for (let x = -330; x < 300; x += 30) for (let z = -440; z < 490; z += 29) { const px = x + rand(-1.5, 1.5), pz = z + rand(-1.5, 1.5); if (blocked(px, pz) || onStreet(px, pz) || Math.random() < 0.06) continue; if ((Math.abs(px) > 120 || Math.abs(pz) > 250 ? Math.random() < 0.22 : Math.random() < 0.08) && !onStreet(px, pz, 26)) lowrise(px, pz); else court(px, pz); }
    // streets: asphalt with lane lines and kerbs, double rows of trees, lamp posts, cars and buses moving along them
    const st = M(T(64, 64, (g) => { g.fillStyle = '#3e3e42'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.14, 1); g.fillStyle = '#e8e6da'; g.fillRect(0, 31, 28, 1.5); g.fillRect(0, 15, 64, 0.8); g.fillRect(0, 47, 64, 0.8); g.fillStyle = '#e8c840'; g.fillRect(0, 1, 64, 1.5); g.fillRect(0, 61.5, 64, 1.5); }), {roughness:0.95});
    const street = (x0, x1, z0, z1, alongX) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? x1 - x0 : z1 - z0, alongX ? z1 - z0 : x1 - x0), M(st.map.clone(), {roughness:0.95})); m.material.map.needsUpdate = true; m.material.map.repeat.set((alongX ? x1 - x0 : z1 - z0) / 10, 1); m.rotation.x = -Math.PI / 2; if (!alongX) m.rotation.z = Math.PI / 2; m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };
    for (const sx of STREETX) street(sx - 9, sx + 9, -455, 505, false); for (const sz of STREETZ) street(-345, 315, sz - 9, sz + 9, true);
    const lampM = toon(0x50565c, {metalness:0.5}), lampH = toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.6});
    for (const sx of STREETX) for (let z = -440; z < 500; z += 18) { if (blocked(sx, z, 0) || STREETZ.some(sz => Math.abs(z - sz) < 12)) continue; for (const e of [-1, 1]) { yardTrees.push([sx + e * 11, z, 1]); if ((z / 18 | 0) % 2 === 0) { add('lp', lampM, BX, sx + e * 9.6, 4, z + 7, 0, 0.16, 8, 0.16); add('lh', lampH, BX, sx + e * 8.8, 8, z + 7, 0, 1.6, 0.2, 0.4); } } }
    for (const sz of STREETZ) for (let x = -340; x < 310; x += 18) { if (blocked(x, sz, 0) || STREETX.some(sx => Math.abs(x - sx) < 12)) continue; for (const e of [-1, 1]) { yardTrees.push([x, sz + e * 11, 1]); if ((x / 18 | 0) % 2 === 0) { add('lp', lampM, BX, x + 7, 4, sz + e * 9.6, 0, 0.16, 8, 0.16); add('lh', lampH, BX, x + 7, 8, sz + e * 8.8, 0, 0.4, 0.2, 1.6); } } }
    streetCars = []; for (let i = 0; i < 36; i++) { const alongX = i % 2 === 0, line = alongX ? pick(STREETZ) : pick(STREETX), dir = Math.random() < 0.5 ? 1 : -1, bus = Math.random() < 0.12; const v = makeVehicle(bus ? 'bus' : pick(['sedan', 'suv', 'sedan', 'scooter']), bus ? 0x2a7ad0 : pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020]), {lod:1}); scene.add(v.g); streetCars.push({v, alongX, line, dir, t:rand(alongX ? -340 : -450, alongX ? 310 : 500), sp:bus ? 9 : rand(10, 15), off:dir * (bus ? 5.5 : pick([2.2, 5.5]))}); }
    // trees: scholar trees in the yards, double rows along the streets, a few poplars, all with a dark summer green
    yardTrees.forEach(([x, z, street]) => { const pop = !street && Math.random() < 0.15, t = pop ? VEG.tree({h:rand(12, 15), r:rand(1.4, 1.8), kind:'tall', tr:0.22, mat:VEG.bloom(0x6a9446), mat2:VEG.bloom(0x5a8a3c), sprigs:0, limbs:0, lobes:3}) : VEG.tree({h:rand(6.5, 9), r:rand(2.4, 3.2), tr:0.28, mat:VEG.bloom(pick([0x5e8a3c, 0x6e9a44, 0x4e7a32])), mat2:VEG.bloom(0x7aa050), sprigs:0, limbs:0, lobes:4}); t.rotation.y = rand(0, 6); t.position.set(x, 0, z); bake(t); });
    // ---------- Houhai to the north, stone embankments, weeping willows; the Drum Tower (red, grey tiles) and the Bell Tower (grey stone, green tiles)
    gr(-82, 4, -150, -79, water, 0.03); for (const [x0, x1, z0, z1] of [[-83, 5, -151, -150], [-83, -82, -151, -79], [4, 5, -151, -79]]) { add('emb', conc, BX, (x0 + x1) / 2, 0.3, (z0 + z1) / 2, 0, x1 - x0, 0.6, z1 - z0); }
    for (let z = -146; z < -84; z += 8) for (const x of [-86, 8]) { const t = VEG.tree({h:rand(6, 7.5), r:rand(2.4, 2.9), kind:'wide', tr:0.3, color:0x9cc070, sprigs:10}); t.position.set(x, 0, z); bake(t); }
    const hall = (x, z, w, d, h0, base, roofM, tiers = 2) => { add('hb' + base.uuid, base, BX, x, h0 / 2, z, 0, w, h0, d); add('hbt', white, BX, x, h0 + 0.3, z, 0, w + 1.2, 0.6, d + 1.2);
      for (let k = -3; k <= 3; k++) for (const e of [-1, 1]) add('hcol', red, CY, x + k * w / 7.2, h0 + 3.6, z + e * d * 0.38, 0, 0.4, 6.6, 0.4); add('hcore', red, BX, x, h0 + 3.6, z, 0, w * 0.82, 6.6, d * 0.62);
      for (let t = 0; t < tiers; t++) { const y = h0 + 6.9 + t * 5.2, s = 1 - t * 0.2; add('hroof' + roofM.uuid, roofM, hip, x, y, z, 0, w * 0.86 * s, 5.2 * (t === tiers - 1 ? 1.1 : 0.7), d * 1.15 * s); if (t < tiers - 1) add('hcore', red, BX, x, y + 2.6, z, 0, w * 0.6 * s, 3.4, d * 0.48 * s); }
      add('hgold', gold, SP, x, h0 + 6.9 + (tiers - 1) * 5.2 + 5.6, z, 0, 0.5, 0.7, 0.5); };
    hall(-40, -178, 34, 20, 13, redW, tileG, 2); hall(-40, -218, 24, 24, 12, brickG, tileGn, 2);
    // ---------- Jingshan hill with its pavilion, the Forbidden City (moat, red walls with yellow caps, corner towers, halls on white marble terraces)
    { const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(T(128, 128, (g, w, h) => { g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = pick(['#4a6a2e', '#6a8a42', '#3e5a28', '#7a9a50']); g.beginPath(); g.arc(rand(0, w), rand(0, h), rand(2, 6), 0, 7); g.fill(); } }), {roughness:1}));
      { const P3 = hill.geometry.attributes.position; for (let i = 0; i < P3.count; i++) { const px = P3.getX(i), py = P3.getY(i), pz = P3.getZ(i), n = Math.sin(px * 9 + pz * 5) * 0.05 + Math.sin(px * 17 - pz * 13) * 0.03; P3.setXYZ(i, px * (1 + n), py * (1 + n * 1.5), pz * (1 + n)); } hill.geometry.computeVertexNormals(); }
      hill.scale.set(70, 42, 45); hill.position.set(-10, -2, 262); scene.add(hill);
      for (let i = 0; i < 70; i++) { const a = rand(0, 6.283), r = Math.sqrt(rand(0.05, 0.92)), hx = Math.cos(a) * r * 70, hz = Math.sin(a) * r * 45, hy = 42 * Math.sqrt(Math.max(0, 1 - r * r)) - 2.5; if (r < 0.25) continue; const t = VEG.tree({h:rand(6, 9), r:rand(2.6, 3.4), tr:0.3, mat:VEG.bloom(pick([0x4e7a32, 0x5e8a3c, 0x3e6a2a])), mat2:VEG.bloom(0x6a9446), sprigs:0, limbs:0, lobes:4}); t.position.set(-10 + hx, hy, 262 + hz); bake(t); } hall(-10, 262, 12, 12, 40, white, tileY, 3); for (const e of [-1, 1]) hall(-10 + e * 34, 262, 7, 7, 22, white, tileGn, 2); }
    const FC = {x0:-110, x1:90, z0:320, z1:480};
    gr(FC.x0 - 16, FC.x1 + 16, FC.z0 - 16, FC.z0 - 4, water, 0.03); gr(FC.x0 - 16, FC.x0 - 4, FC.z0 - 4, FC.z1 + 4, water, 0.03); gr(FC.x1 + 4, FC.x1 + 16, FC.z0 - 4, FC.z1 + 4, water, 0.03);
    for (const [x, z, w, d] of [[(FC.x0 + FC.x1) / 2, FC.z0, FC.x1 - FC.x0, 2.4], [FC.x0, (FC.z0 + FC.z1) / 2, 2.4, FC.z1 - FC.z0], [FC.x1, (FC.z0 + FC.z1) / 2, 2.4, FC.z1 - FC.z0]]) { add('fcw', redW, tbox(w, 10, d, 8, 10), x, 5, z); add('fcc', tileY, BX, x, 10.4, z, 0, w + 1, 0.8, d + 1); }
    for (const [x, z] of [[FC.x0, FC.z0], [FC.x1, FC.z0]]) { add('fct', white, BX, x, 10.6, z, 0, 10, 1.2, 10); hall(x, z, 9, 9, 11, white, tileY, 2); }
    hall((FC.x0 + FC.x1) / 2, FC.z0, 40, 14, 12, redW, tileY, 2); // the north gate
    for (const [z, w, d, h0] of [[390, 64, 30, 8], [440, 48, 24, 7]]) { const cx = (FC.x0 + FC.x1) / 2; for (let t = 0; t < 3; t++) add('terr', white, BX, cx, 0.9 + t * 1.8, z, 0, w + 24 - t * 8, 1.8, d + 16 - t * 5); hall(cx, z, w, d, h0, white, tileY, 2); }
    for (let i = 0; i < 24; i++) { const x = rand(FC.x0 + 8, FC.x1 - 8), z = rand(FC.z0 + 14, FC.z1 - 8); if (Math.abs(x - (FC.x0 + FC.x1) / 2) < 44 && z > 365) continue; add('fcs', redW, BX, x, 3, z, 0, 18, 6, 10); add('fcsr', tileY, hip, x, 6, z, 0, 14, 3.5, 9); }
    // ---------- the 2nd Ring Road: an elevated expressway on columns all round, lamp posts, green signs, traffic both ways
    const R = {x0:-345, x1:315, z0:-455, z1:505}, RY = 9;
    const deck = (x0, x1, z0, z1) => { add('deck', conc, BX, (x0 + x1) / 2, RY, (z0 + z1) / 2, 0, x1 - x0, 1.1, z1 - z0); const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0;
      for (const e of [-1, 1]) add('bar', conc, BX, along ? (x0 + x1) / 2 : (e > 0 ? x1 : x0) - e * 0.25, RY + 1.0, along ? (e > 0 ? z1 : z0) - e * 0.25 : (z0 + z1) / 2, 0, along ? L : 0.5, 1.0, along ? 0.5 : L);
      for (let t = 13; t < L; t += 28) { const px = along ? x0 + t : (x0 + x1) / 2, pz = along ? (z0 + z1) / 2 : z0 + t; add('pcap', conc, BX, px, RY - 1.1, pz, 0, along ? 2.4 : 14, 1.2, along ? 14 : 2.4); add('pcol', conc, CY, px, (RY - 1.6) / 2, pz, 0, 1.0, RY - 1.6, 1.0);
        if ((t / 28 | 0) % 2 === 0) { add('lamp', toon(0x8a8e94, {metalness:0.5}), BX, px, RY + 4.5, pz, 0, 0.16, 7.5, 0.16); add('lampa', toon(0xf4f0d8, {emissive:0xfff0c0, emissiveIntensity:0.5}), BX, px, RY + 8.3, pz, 0, along ? 0.4 : 3, 0.18, along ? 3 : 0.4); } }
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(along ? L : 21, along ? 21 : L), new THREE.MeshStandardMaterial({map:road.map.clone(), roughness:0.95})); lane.material.map.needsUpdate = true; lane.material.map.wrapS = lane.material.map.wrapT = THREE.RepeatWrapping; lane.material.map.repeat.set(along ? L / 8 : 3, along ? 3 : L / 8); if (!along) lane.material.map.rotation = Math.PI / 2;
      lane.rotation.x = -Math.PI / 2; lane.position.set((x0 + x1) / 2, RY + 0.56, (z0 + z1) / 2); scene.add(lane); };
    deck(R.x0, R.x1, R.z1 - 11, R.z1 + 11); deck(R.x0, R.x1, R.z0 - 11, R.z0 + 11); deck(R.x0 - 11, R.x0 + 11, R.z0 + 11, R.z1 - 11); deck(R.x1 - 11, R.x1 + 11, R.z0 + 11, R.z1 - 11);
    const sign = (x, z, ry, lines) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), stdMat({map:textTex(lines, {w:400, h:104, bg:'#0f6a3a', color:'#fff', size:30}), side:THREE.DoubleSide})); s.position.set(x, RY + 7, z); s.rotation.y = ry; scene.add(s); add('sp', toon(0x8a8e94, {metalness:0.5}), BX, x, RY + 3.5, z, 0, 0.3, 7, 0.3); };
    sign(-60, R.z1 - 8, 0, ['二环 · 2nd Ring Rd', '前门 Qianmen →']); sign(120, R.z0 + 8, Math.PI, ['二环 · 2nd Ring Rd', '德胜门 Deshengmen →']); sign(R.x0 + 8, 60, Math.PI / 2, ['二环 · 2nd Ring Rd', '西直门 Xizhimen →']); sign(R.x1 - 8, -80, -Math.PI / 2, ['二环 · 2nd Ring Rd', '东直门 Dongzhimen →']);
    ring2 = []; const per = [R.x1 - R.x0, R.z1 - R.z0]; for (let i = 0; i < 44; i++) { const v = makeVehicle(pick(['sedan', 'suv', 'sedan', 'pickup', 'sedan']), pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020, 0x2a6a4a]), {lod:1}); scene.add(v.g); ring2.push({v, side:i % 4, dir:i % 2 ? 1 : -1, t:Math.random(), sp:rand(14, 22) / per[i % 2], lane:(Math.random() < 0.5 ? 2.2 : 6.2)}); }
    ring2.R = R; ring2.RY = RY;
    // ---------- railway viaduct with a bullet train beyond the east side of the ring
    const RW = 345; add('rail', conc, BX, RW, 7, 0, 0, 10, 1.2, 1100); for (let z = -540; z < 540; z += 30) { add('rpier', conc, CY, RW, 3.2, z, 0, 1.4, 6.4, 1.4); add('rcap', conc, BX, RW, 6.1, z, 0, 9, 0.8, 2); }
    for (const e of [-1.6, 1.6]) add('rtrack', toon(0x5a5a5e, {metalness:0.6}), BX, RW + e, 7.7, 0, 0, 0.2, 0.15, 1100); for (let z = -540; z < 540; z += 50) { add('cat', toon(0x8a8e94, {metalness:0.5}), BX, RW + 4.6, 11, z, 0, 0.2, 7, 0.2); add('cat', toon(0x8a8e94, {metalness:0.5}), BX, RW + 2.4, 14.4, z, 0, 4.6, 0.15, 0.15); }
    { const TT = T(256, 64, (g) => { g.fillStyle = '#f4f6f8'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#1d4a9a'; g.fillRect(0, 40, 256, 5); g.fillStyle = '#c8203a'; g.fillRect(0, 46, 256, 2); g.fillStyle = '#1a2430'; for (let i = 0; i < 12; i++) g.fillRect(8 + i * 20, 16, 14, 14); }), cm = stdMat({map:TT, roughness:0.3, metalness:0.2}), wm = toon(0xf4f6f8, {roughness:0.3});
      bullet = new THREE.Group(); for (let k = 0; k < 8; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(3.3, 3.6, 25), [cm, cm, wm, wm, wm, wm]); c.position.set(0, 2.2, -k * 25.6); bullet.add(c); } const nose = mesh(CG.sph, wm, bullet, 0, 1.9, 12.6); nose.scale.set(1.65, 1.6, 6); mesh(CG.sph, toon(0x14202c, {roughness:0.2}), bullet, 0, 2.7, 15.2).scale.set(1.3, 0.6, 2.4);
      bullet.position.set(RW + 1.6, 7.6, -500); scene.add(bullet); }
    // ---------- residential compounds: rows of slab towers on shop podiums, rooftop machine rooms and water tanks, trees between them
    const compound = (cx, cz, nx, nz, rot) => { const w = rand(34, 46), d = rand(13, 15), h = rand(48, 96), st = pick([0, 1, 2, 3, 4]); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = cx + (i - (nx - 1) / 2) * (rot ? d + 26 : w + 18), z = cz + (j - (nz - 1) / 2) * (rot ? w + 18 : d + 26), hh = h + rand(-6, 6), W2 = rot ? d : w, D2 = rot ? w : d;
        add('apt' + st, APT[st], tbox(W2, hh, D2, 16, 12), x, hh / 2 + 6, z); add('pod', shopM, tbox(W2 + 6, 6, D2 + 6, 64, 6), x, 3, z); add('podr', conc, BX, x, 6.1, z, 0, W2 + 6.4, 0.3, D2 + 6.4);
        add('crown', white, BX, x, hh + 6 + 1.6, z, 0, W2 * 0.3, 3.2, D2 * 0.6); add('crownb', toon(0x8a3a2a), BX, x, hh + 6 + 0.25, z, 0, W2 + 0.6, 0.5, D2 + 0.6); add('tank', toon(0x9aa0a6, {metalness:0.4}), CY, x + W2 * 0.3, hh + 6 + 1.5, z, 0, 1.5, 3, 1.5); }
      for (let k = 0; k < nx * nz * 2; k++) { const t = VEG.tree({h:rand(7, 10), r:rand(2.4, 3), tr:0.3, mat:VEG.bloom(0x7aa050), mat2:VEG.bloom(0x6a9446), sprigs:0, limbs:0, lobes:4}); t.position.set(cx + rand(-40, 40), 0, cz + rand(-40, 40)); bake(t); } };
    for (let x = -280; x <= 260; x += 135) compound(x, -560, 3, 1, 0);
    for (let z = -380; z <= 420; z += 115) { compound(-430, z, 1, 2, 1); compound(-540, z + 40, 1, 2, 1); }
    for (let x = -300; x <= 260; x += 120) { if (Math.abs(x - 200) < 60) continue; compound(x, 600, 2, 1, 0); }
    for (let x = -280; x <= 260; x += 140) compound(x, -330, 2, 1, 0);
    for (let x = 140; x <= 280; x += 120) compound(x, 230, 1, 2, 1);
    // ---------- shopping mall: glass box on a stone base, LED wall, roof plant, car park
    { const mx = 200, mz = 110; add('mall', GL[2], tbox(110, 22, 70, 10, 6), mx, 13, mz); add('mallb', M(T(64, 64, (g) => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.06, 2); g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 1); })), BX, mx, 1.2, mz, 0, 114, 2.4, 74); add('mallc', white, BX, mx, 24.4, mz, 0, 112, 1.2, 72);
      for (let k = 0; k < 6; k++) add('mallr', toon(0x9aa0a6, {metalness:0.4}), BX, mx - 40 + k * 16, 26.5, mz + 10, 0, 8, 3, 6);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(38, 13), stdMat({map:textTex(['购物中心 · MALL', '双十一 · 欢迎光临'], {w:640, h:220, bg:'#0a0e1a', color:'#ffd400', size:60}), emissive:0xffffff, emissiveIntensity:0.55, roughness:0.4})); led.position.set(mx - 20, 15, mz - 35.7); led.rotation.y = Math.PI; scene.add(led);
      gr(mx - 70, mx + 70, mz - 80, mz - 36, surf('asphalt', 20, 10), 0.02); for (let i = 0; i < 40; i++) { const v = makeVehicle(pick(['sedan', 'suv', 'sedan']), pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a]), {lod:1}); v.g.position.set(mx - 60 + (i % 20) * 6, 0, mz - 70 + (i / 20 | 0) * 14); v.g.rotation.y = Math.PI / 2 * (i / 20 | 0 ? -1 : 1); bake(v.g); } }
    // ---------- CBD: a tower shaped like the ancient zun vessel, the looped CCTV headquarters, a stepped tower with a lit crown, and many glass towers
    const tower = (x, z, w, d, h, gi, crown = 1) => { add('cbd' + gi, GL[gi], tbox(w, h, d, 12, 16), x, h / 2, z); if (crown) { add('cbdc', toon(0xd8dde2, {metalness:0.5, roughness:0.3}), BX, x, h + 2, z, 0, w * 0.86, 4, d * 0.86); add('cbdm', toon(0x9aa0a6, {metalness:0.4}), CY, x, h + 7, z, 0, 0.3, 8, 0.3); } add('cbdp', conc, BX, x, 4, z, 0, w + 10, 8, d + 10); };
    for (let i = 0; i < 9; i++) tower(62 + rand(-2, 2), -72 + i * 18, 14, 14, rand(40, 110), i % 5); // office towers just beyond the avenue
    for (let i = 0; i < 30; i++) { const x = rand(400, 700), z = rand(-380, 360), w = rand(26, 42); if (Math.hypot(x - 520, z + 40) < 60 || Math.hypot(x - 470, z - 150) < 70 || Math.hypot(x - 580, z - 70) < 40) continue; tower(x, z, w, w * rand(0.7, 1), rand(80, 210), i % 5); }
    { const zun = new THREE.LatheGeometry([[34, 0], [30, 30], [26, 90], [24, 160], [25.5, 230], [30, 285], [33, 300], [0.1, 300]].map(([r, y]) => new THREE.Vector2(r, y)), 4); zun.rotateY(Math.PI / 4); const zm = new THREE.Mesh(zun, GL[2]); zm.material = zm.material.clone(); zm.material.map = zm.material.map.clone(); zm.material.map.needsUpdate = true; zm.material.map.repeat.set(4, 18); zm.position.set(520, 0, -40); scene.add(zm); }
    { const m = GL[3], x = 470, z = 150; add('cctv', m, tbox(26, 150, 26, 12, 16), x - 26, 75, z, 0, 1, 1, 1, 0, 0.1); add('cctv', m, tbox(26, 180, 26, 12, 16), x + 26, 90, z + 8, 0, 1, 1, 1, 0, -0.1); add('cctv', m, tbox(96, 36, 26, 12, 16), x, 170, z + 4); add('cctv', m, tbox(96, 28, 26, 12, 16), x, 14, z + 4);
      for (let i = -3; i <= 3; i++) add('cctvx', toon(0x3a3e44), BX, x + i * 13, 170, z + 17.2, 0, 0.6, 36, 0.4, 0, i % 2 ? 0.6 : -0.6); }
    { const x = 580, z = 70; for (let s = 0; s < 4; s++) add('cwtc', GL[0], tbox(40 - s * 6, 70, 40 - s * 6, 12, 16), x, 35 + s * 70, z); add('cwtcc', toon(0xe8f0f8, {emissive:0x9ac8ff, emissiveIntensity:0.5}), BX, x, 286, z, 0, 18, 12, 18); }
    // ---------- Temple of Heaven: three white marble terraces, the round hall with three blue roofs and a golden finial
    { const x = 260, z = 650; for (let t = 0; t < 3; t++) add('toh', white, CY, x, 1 + t * 2, z, 0, 42 - t * 7, 2, 42 - t * 7); add('tohr', red, CY, x, 12, z, 0, 15, 12, 15);
      const cone = new THREE.ConeGeometry(1, 1, 28); for (let i = 0; i < 3; i++) { add('tohb', tileB, cone, x, 19 + i * 8.5, z, 0, 21 - i * 4.6, 5, 21 - i * 4.6); if (i < 2) add('tohr', red, CY, x, 23.5 + i * 8.5, z, 0, 12 - i * 3.5, 6, 12 - i * 3.5); } add('tohg', gold, SP, x, 40, z, 0, 1.6, 2.6, 1.6); }
    // ---------- Olympic Green: the Bird's Nest (a saddle-shaped bowl of crossing steel) and the Water Cube (blue bubbles)
    { const nest = T(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#8c8f94'; for (let i = 0; i < 70; i++) { g.lineWidth = rand(2, 5); g.beginPath(); const x = rand(-60, w + 60); g.moveTo(x, 0); g.lineTo(x + rand(-120, 120), h); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.moveTo(0, 3); g.lineTo(w, 3); g.stroke(); });
      const prof = []; for (let i = 0; i <= 10; i++) { const t = i / 10; prof.push(new THREE.Vector2(1 - 0.2 * Math.sin(t * Math.PI) - 0.1 * t, t)); } const bowl = new THREE.LatheGeometry(prof, 48); const P2 = bowl.attributes.position; for (let i = 0; i < P2.count; i++) { const a = Math.atan2(P2.getZ(i), P2.getX(i)); P2.setY(i, P2.getY(i) * (1 + 0.16 * Math.cos(2 * a))); } bowl.computeVertexNormals();
      const nm = new THREE.Mesh(bowl, stdMat({map:nest, transparent:true, alphaTest:0.4, side:THREE.DoubleSide, metalness:0.5, roughness:0.5})); nm.material.map.repeat.set(6, 1); nm.scale.set(150, 62, 115); nm.position.set(70, 0, -660); scene.add(nm);
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(118, 100, 40, 40, 1, true), toon(0xb8202a, {side:THREE.DoubleSide})); inner.scale.set(1, 1, 0.76); inner.position.set(70, 20, -660); scene.add(inner); gr(-30, 170, -740, -580, M(T(64, 64, (g) => { g.fillStyle = '#c4c0b6'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.08, 2); })), 0.02);
      const cube = T(128, 128, (g, w, h) => { g.fillStyle = '#4ab0e0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 120; i++) { const r = rand(5, 16); g.strokeStyle = 'rgba(230,248,255,.75)'; g.lineWidth = 2; g.beginPath(); g.arc(rand(0, w), rand(0, h), r, 0, 7); g.stroke(); g.fillStyle = 'rgba(160,220,250,.35)'; g.fill(); } });
      const wc = new THREE.Mesh(new THREE.BoxGeometry(170, 30, 170), stdMat({map:cube, roughness:0.2, metalness:0.1, emissive:0x1a5a8a, emissiveIntensity:0.25})); wc.material.map.repeat.set(5, 1); wc.position.set(-170, 15, -660); scene.add(wc); }
    // ---------- the Central Radio & TV Tower to the west, the Western Hills on the horizon
    { const x = -650, z = 80, gtw = toon(0xd8dcd8, {roughness:0.6}); add('ctv', gtw, new THREE.CylinderGeometry(4, 10, 1, 16), x, 120, z, 0, 1, 240, 1); add('ctvd', GL[1], CY, x, 225, z, 0, 22, 14, 22); add('ctvd2', gtw, CY, x, 233, z, 0, 18, 2, 18); add('ctva', toon(0xc8203a), CY, x, 270, z, 0, 0.8, 70, 0.8); for (const a of [0, 2.1, 4.2]) add('ctvl', gtw, BX, x + Math.cos(a) * 12, 12, z + Math.sin(a) * 12, a, 4, 24, 4); }
    const rock = stdMat({map:T(128, 128, (g, w, h) => { g.fillStyle = '#6e7a64'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = pick(['rgba(70,90,58,.55)', 'rgba(110,116,90,.45)', 'rgba(58,72,52,.5)', 'rgba(140,130,110,.3)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(2, 8), rand(2, 6), 0, 0, 7); g.fill(); } }), roughness:1});
    for (const [x, z, rx, ry, rz] of [[-980, -260, 300, 150, 340], [-1040, 180, 340, 190, 300], [-940, 520, 260, 120, 240], [-880, -620, 280, 130, 240], [-600, -980, 360, 110, 200], [-1100, -20, 260, 220, 260]]) { const g = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), P3 = g.attributes.position; for (let i = 0; i < P3.count; i++) { const px = P3.getX(i), py = P3.getY(i), pz = P3.getZ(i), n = Math.sin(px * 7.1 + pz * 3.3) * 0.06 + Math.sin(px * 13.7 - pz * 9.1) * 0.035 + Math.sin(Math.atan2(pz, px) * 9) * 0.05 * py; P3.setXYZ(i, px * (1 + n), py * (1 + n * 1.6), pz * (1 + n)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, rock); m.scale.set(rx, ry, rz); m.position.set(x, -4, z); scene.add(m); }
    flush();
  }
  function world() {
    smokeTex = smokeTex || canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
    plane(-900, 900, -900, 900, surf('asphalt', 120, 120), -0.05);
    plane(X0, X1, Z0, Z1, surf('paving', 40, 40, {color:0x9a9890}), 0.004);
    // grid of hutong alleys between courtyard houses
    let k = 0;
    for (const cz of [-50, -18, 18, 50]) for (const cx of [-50, -22, 6]) { siheyuan(cx, cz, cz < 0 ? 1 : -1, true); k++; }
    // wide avenue on the east with e-bikes, modern towers beyond
    plane(28, 44, Z0, Z1, surf('asphalt', 4, 40), 0.012);
    for (let z = Z0; z < Z1; z += 6) plane(35.8, 36.2, z, z + 3, MB(0xf0f0f0), 0.02, false);
    const glass = canvasTex(128, 256, (g) => { g.fillStyle = '#5a6a7a'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 12) for (let x = 0; x < 128; x += 12) { g.fillStyle = `rgba(${rand(150, 210)},${rand(170, 220)},${rand(200, 240)},${rand(0.25, 0.55)})`; g.fillRect(x + 1, y + 1, 10, 10); } });
    // (the office towers beyond the avenue are built with the backdrop)
    // Houhai-style lake + pavilion with red columns (north-west)
    const lake = plane(-78, -2, -79, -68, stdMat({color:0x5a7a8a, roughness:0.08, metalness:0.3}), 0.03); E.box(-78, -2, -79, -68, 99);
    const pav = new THREE.Group(); pav.position.set(-40, 0, -64); scene.add(pav);
    for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) { mesh(CG.cyl, toon(0xa8201a), pav, x, 1.6, z).scale.set(0.18, 3.2, 0.18); E.circle(-40 + x, -64 + z, 0.25); }
    const pr = mesh(CG.cone, toon(0x2a5a4a, {roughness:0.6}), pav, 0, 4.1, 0); pr.scale.set(4.2, 1.6, 4.2); pr.rotation.y = Math.PI / 4;
    mesh(CG.cyl, toon(0xe8d8b0), pav, 0, 0.15, 0).scale.set(3.4, 0.3, 3.4);
    // street trees (scholar trees), bike racks, lanterns over the alleys
    for (let z = Z0 + 6; z < Z1; z += 12) for (const x of [29.5, 42.5]) { const g = VEG.tree({h:rand(6, 7), r:rand(2.1, 2.5), tr:0.24, mat:VEG.bloom(0xe8c84a), mat2:VEG.bloom(0xd8a83a), sprigColor:0xd8c860, sprigs:12}); g.rotation.y = Math.random() * 6; g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.35); }
    for (let i = 0; i < 12; i++) { const b = makeVehicle('bike', pick([0x2a8a4a, 0xf2c400, 0x1d5fb0]), {share:true}); b.g.position.set(30.5, 0, -60 + i * 1.2); b.g.rotation.y = Math.PI / 2; bake(b.g); }
    // strings of lanterns across the alleys: a sagging cord between poles, lanterns hanging from it
    const sag = (x) => 5 - Math.abs(Math.sin((x - X0 - 2) / 8 * Math.PI)) * 0.45;
    for (const z of [-34, 0, 34]) { const pts = []; for (let x = X0 + 2; x <= 24; x += 1) pts.push(new THREE.Vector3(x, sag(x), z)); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x2a2a2a})));
      for (let x = X0 + 2; x <= 24; x += 8) { mesh(CG.cyl, toon(0x4a3a2a), scene, x, 2.6, z + 2.6).scale.set(0.06, 5.2, 0.06); }
      for (let x = X0 + 6; x < 24; x += 8) lantern(x, sag(x) - 0.25, z, 0.25); }
    backdrop();
    flushBake();
    E.bounds = [X0 + 1, 46, Z0 + 1, Z1 - 1];
  }
  P.build = () => {
    SMAT = null; stoves = []; fixed = 0; aqi = AQI0; crowd = []; holdT = 0; lanterns = []; gates = [];
    world();
    // residents: elders playing xiangqi, delivery riders, students, shop owners
    const types = ['grandpa', 'grandma', 'uni', 'worker', 'shopkeeper', 'engineer', 'student', 'artist'];
    const nV = E.voterN(14);
    for (let i = 0; i < nV; i++) { const t = types[i % types.length]; const o = outfit(t); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); o.hair = t === 'grandpa' || t === 'grandma' ? 0xc8c8c8 : 0x0d0b0a;
      const x = pick([-36, -8, 20, rand(-70, 20)]), z = pick([-34, 0, 34, rand(-60, 60)]) + rand(-3, 3);
      const v = E.addVoter(makeChar(o), x + rand(-4, 4), z, {type:t}); v.wander = true; v.home = v.pos.clone(); }
    // sellers of miracle cures and smog denial
    E.enemyPaths([[[-64, -34], [20, -34]], [[20, 34], [-64, 34]], [[-36, -70], [-36, 70]], [[-8, 70], [-8, -70]], [[36, -70], [36, 70]], [[-64, 0], [20, 0]]]).forEach(path => {
      const c = makeChar({skin:pick([0xf0d0b0, 0xe8c4a0]), hair:0x0d0b0a, style:'short', top:0xe8e8e8, jacket:0x6a2a2a, sleeve:0x6a2a2a, longSleeve:true, legs:0x2a2a2a, extras:['shades', 'briefcase'], angry:true, shoes:0x111111});
      E.addEnemy(c, path, {lines:'china.fake', patrol:1.7, chase:4.0, kind:'seller'});
    });
    E.addVehicle(makeVehicle('bike', 0x2a8a4a), 33, 60, Math.PI, 'bike');
    aqiEl = E.label('', ''); aqiEl.style.display = 'none';
    E.setHero(P.hero, 36, 64, Math.PI);
    kAir = 0; kStep = 0; makeHaze(); applyAir(0, true);
  };
  // the sky follows the air quality, smoothly: brown smog and a dim orange sun at the start; the haze thins, the light warms to white, clouds turn white and the sky goes deep blue as the stoves are replaced
  let kAir = 0, kStep = 0, haze = null;
  function applyAir(dt, now) {
    const target = clamp((AQI0 - aqi) / (AQI0 - 60), 0, 1); kAir = now ? target : kAir + (target - kAir) * Math.min(1, (dt || 0) * 0.7);
    const k = kAir, e = k * k * (3 - 2 * k);
    if (!E.sky || !scene.fog) return;
    E.sky.u.top.value.copy(lin(new THREE.Color(0x8a8270).lerp(new THREE.Color(0x9aa4a8), Math.min(1, k * 2)).lerp(new THREE.Color(0x2f7fd8), Math.max(0, k * 1.6 - 0.6)).getHex()));
    E.sky.u.bot.value.copy(lin(new THREE.Color(0xc8b48e).lerp(new THREE.Color(0xd8dcd8), Math.min(1, k * 2)).lerp(new THREE.Color(0xd4e8f8), Math.max(0, k * 1.6 - 0.6)).getHex()));
    scene.fog.color.copy(lin(new THREE.Color(0xa89878).lerp(new THREE.Color(0xc8ccc8), Math.min(1, k * 2)).lerp(new THREE.Color(0xd8e6f0), Math.max(0, k * 1.6 - 0.6)).getHex())); scene.fog.near = 6 + e * 120; scene.fog.far = 70 + e * 720;
    if (E.sky.sun) { E.sky.sun.intensity = 0.9 + e * 1.5; E.sky.sun.color.copy(lin(new THREE.Color(0xe8a868).lerp(new THREE.Color(0xfff4e0), e).getHex())); }
    if (E.sky.hemi) E.sky.hemi.intensity = 0.42 + e * 0.32;
    if (E.sky.sunSprite) { E.sky.sunSprite.material.color.copy(new THREE.Color(0xff9a50).lerp(new THREE.Color(0xffffff), e)); E.sky.sunSprite.scale.setScalar(160 + e * 120); }
    if (E.sky.clouds) E.sky.clouds.forEach(g => g.traverse(o => { if (o.material) { o.material.color.copy(new THREE.Color(0x8a8070).lerp(new THREE.Color(0xffffff), e)); } }));
    if (haze) haze.forEach(h => { h.s.material.opacity = (1 - e) * h.o; h.s.visible = e < 0.98; });
    const step = k > 0.95 ? 3 : k > 0.62 ? 2 : k > 0.3 ? 1 : 0; if (step > kStep) { kStep = step; toast(['', '🌤 ' + T('china.sky1'), '⛅ ' + T('china.sky2'), '☀️ ' + T('china.sky3')][step], 2.6); }
  }
  function makeHaze() { // low banks of brown smog drifting between the roofs
    const tx = canvasTex(128, 64, (g) => { const gr = g.createRadialGradient(64, 32, 4, 64, 32, 62); gr.addColorStop(0, 'rgba(170,150,115,.9)'); gr.addColorStop(0.6, 'rgba(160,140,110,.45)'); gr.addColorStop(1, 'rgba(150,130,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); });
    haze = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tx, transparent:true, depthWrite:false, opacity:0.5})); const w = rand(40, 90); s.scale.set(w, w * rand(0.25, 0.4), 1); s.position.set(rand(-150, 150), rand(6, 26), rand(-150, 150)); scene.add(s); haze.push({s, o:rand(0.25, 0.5), v:rand(0.4, 1.2)}); }
  }
  const aqiTxt = () => { const a = Math.round(aqi), c = a > 300 ? '#7e0023' : a > 200 ? '#8f3f97' : a > 150 ? '#d6001c' : a > 100 ? '#ff7e00' : a > 50 ? '#e0c000' : '#00a651'; return `<span style="background:${c};color:#fff;padding:2px 8px;border-radius:4px;font-weight:800">IQA ${a}</span>`; };
  function lowerAqi(n) { aqi = Math.max(55, aqi - n); updHUD(); }
  P.qKey = 'china.q';
  P.question = (v) => { const q = T('china.q')[v.data.qi]; return {who:typeName(v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = () => { lowerAqi(11); check(); };
  function check() { if (E.count >= P.need && fixed >= NEED2) E.later(() => E.complete(), 1500); }
  P.action = (a) => a === 'fire';
  function nearestStove(r) { let best = null, bd = r; for (const s of stoves) { if (s.done) continue; const d = Math.hypot(s.x - E.player.pos.x, s.z - E.player.pos.z); if (d < bd) { bd = d; best = s; } } return best; }
  P.prompt = () => { if (E.player.vehicle) return null; const s = nearestStove(3.2); if (!s) return null; return {text:(GP.connected ? 'RT ' : isTouch ? '🔧 ' : '[R] ') + T('china.swap') + (s.p > 0 ? ' ' + Math.round(s.p * 100) + '%' : ''), x:s.x, y:2.6, z:s.z}; };
  P.update = (dt) => {
    const p = E.player;
    const s = !p.vehicle && E.holding() ? nearestStove(3.2) : null;
    if (s) { s.p += dt / 2.2; p.h = turnTo(p.h, Math.atan2(s.x - p.pos.x, s.z - p.pos.z), dt * 10); if (Math.random() < dt * 8) sfx(rand(300, 700), 0.04, 'square', 0.01);
      if (s.p >= 1) { s.done = true; fixed++; s.old.visible = false; s.pump.visible = true; toast(T('china.swapped'), 2); jingle(); lowerAqi(13); E.checkpoint.copy(p.pos); burst(E.confetti, s.x, 1.5, s.z, 50, 4, [new THREE.Color(0x00a651), new THREE.Color(0xffffff)]); check(); } }
    stoves.forEach(st => {
      if (st.done) { st.fan.rotation.z += dt * 14; st.smoke.forEach(sm => sm.s.visible = false); return; }
      st.smoke.forEach(sm => { sm.t += dt * 0.15; if (sm.t > 1) sm.t -= 1; sm.s.position.set(st.pipeTop.x + Math.sin(sm.t * 5) * 0.6 * sm.t, st.pipeTop.y + sm.t * 9, st.pipeTop.z + Math.cos(sm.t * 4) * 0.6 * sm.t); const ss = 1 + sm.t * 5; sm.s.scale.set(ss, ss, 1); sm.s.material.opacity = (1 - sm.t) * 0.55; });
    });
    gates.forEach(gt => { // gates (and the hall doors behind them) swing open as the heroine approaches and close again behind her
      const d = Math.hypot(p.pos.x - gt.x, p.pos.z - gt.z), near = d < 4.2 && !p.vehicle;
      if (near !== gt.near) sfx(near ? rand(170, 230) : rand(110, 140), near ? 0.35 : 0.25, 'sawtooth', 0.012, near ? 120 : 70); gt.near = near;
      gt.leaves.forEach((lf, i) => { const want = near ? 1.5 : gt.base[i]; gt.a[i] += (want - gt.a[i]) * Math.min(1, dt * (near ? 3.0 : 1.6)); lf.hinge.rotation.y = -lf.sx * gt.face * gt.a[i]; });
      if (gt.box) gt.box.h = gt.a[0] < 0.7 && !(d < 1.6) ? 3 : -10;   // a shut gate is solid; it never closes on her
      gt.hall.forEach(hd => { const n2 = Math.hypot(p.pos.x - hd.x, p.pos.z - hd.z) < 3.2 && !p.vehicle; hd.a = (hd.a || 0) + ((n2 ? 1.35 : 0) - (hd.a || 0)) * Math.min(1, dt * (n2 ? 3 : 1.6)); hd.h.rotation.y = -hd.sx * gt.face * hd.a; if (n2 !== hd.n) { hd.n = n2; sfx(n2 ? 200 : 130, 0.25, 'sawtooth', 0.01, 100); } }); });
    E.place(aqiEl, p.pos.x, 3.4, p.pos.z); aqiEl.innerHTML = '<div class="tagname">' + aqiTxt() + '</div>';
    applyAir(dt); if (haze) haze.forEach(h => { h.s.position.x += h.v * dt; if (h.s.position.x > 160) h.s.position.x = -160; });
    M.I = 0.3 + clamp((AQI0 - aqi) / (AQI0 - 60), 0, 1) * 0.7;
  };
  P.always = (dt) => { // traffic on the ring road and the bullet train on its viaduct
    if (ring2) { const R = ring2.R, Y = ring2.RY + 0.6; for (const c of ring2) { c.t = (c.t + c.dir * c.sp * dt + 1) % 1; const lo = c.lane * c.dir; let x, z, ry;
      if (c.side === 0) { x = R.x0 + (R.x1 - R.x0) * c.t; z = R.z1 + lo; ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else if (c.side === 1) { x = R.x0 - lo; z = R.z0 + (R.z1 - R.z0) * c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      else if (c.side === 2) { x = R.x0 + (R.x1 - R.x0) * c.t; z = R.z0 - lo; ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { x = R.x1 + lo; z = R.z0 + (R.z1 - R.z0) * c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      c.v.g.position.set(x, Y, z); c.v.g.rotation.y = ry; } }
    if (streetCars) for (const c of streetCars) { c.t += c.dir * c.sp * dt; if (c.alongX) { if (c.t > 312) c.t = -340; if (c.t < -340) c.t = 312; c.v.g.position.set(c.t, 0, c.line + c.off); c.v.g.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { if (c.t > 500) c.t = -450; if (c.t < -450) c.t = 500; c.v.g.position.set(c.line - c.off, 0, c.t); c.v.g.rotation.y = c.dir > 0 ? 0 : Math.PI; } }
    if (bullet) { bullet.position.z += 42 * dt; if (bullet.position.z > 760) bullet.position.z = -740; }
  };
  P._dbg = () => ({stoves});
  P.counters = () => [['🍳 ' + T('china.counterA'), Math.min(fixed || 0, NEED2), NEED2], ['🏮 ' + T('china.counterB'), Math.min(E.count, P.need), P.need]];
  P.goal = () => fmt(T('china.goal'), {n:fixed || 0, need:NEED2, m:E.count, need2:P.need});
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 50, 25, Math.cos(t * 0.06) * 50); camera.lookAt(0, 3, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#8a8880'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#5a5a5e'; for (const b of E.boxes) if (b.h > 2 && b.x1 - b.x0 < 40) g.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); g.fillStyle = '#5a7a8a'; g.fillRect(mx(-78), mz(-79), 76 * s, 11 * s); },
    marks(g, mx, mz) { stoves.forEach(s => { g.fillStyle = s.done ? '#00c060' : '#333'; g.beginPath(); g.arc(mx(s.x), mz(s.z), 3, 0, 7); g.fill(); }); }
  };
  P.focus = new THREE.Vector3(-8, 0, 0);
  P.outroDur = 9;
  P.outroStart = () => {
    aqiEl.style.display = 'none'; aqi = 45; applyAir(0, true);
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; });
    for (let i = 0; i < 18; i++) { const o = outfit(pick(['crowd', 'grandpa', 'grandma', 'uni'])); o.skin = pick([0xf0d0b0, 0xe8c4a0]); o.hair = 0x0d0b0a; if (Math.random() < 0.4) o.flag = 'cn'; const c = makeChar(o); c.root.position.set(-8 + rand(-8, 8), 0, rand(-4, 4)); c.root.rotation.y = rand(0, 6); scene.add(c.root); crowd.push({c, flag:!!o.flag}); }
  };
  P.outroUpdate = (dt, t) => {
    applyAir(dt);
    const a = t * 0.1;
    camera.position.lerp(tmpV.set(-8 + Math.sin(a) * 16, 8, 16), 1 - Math.exp(-dt * 1.2)); camera.lookAt(-8, 6, -20);
    const pc = E.player.c; pc.root.position.set(-8, 0, 4); pc.root.rotation.y = Math.PI; animChar(pc, dt, 0, 'cheer');
    crowd.forEach(p => animChar(p.c, dt, 0, p.flag ? 'flag' : 'cheer'));
    if (Math.random() < dt * 2) burst(E.confetti, rand(-20, 4), rand(6, 10), rand(-8, 6), 30, 3, [new THREE.Color(0xde2910), new THREE.Color(0xffde00), new THREE.Color(0x3d8fe0)]);
  };
  P.news = () => ({kicker:T('china.news.kicker'), title:T('china.news.title'), line:T('china.news.line'),
    bars:[[T('china.news.a'), 74, 'linear-gradient(90deg,#3d8fe0,#9fd8ff)', T('china.news.won')], [T('china.news.b'), 26, '#888']]});
  return P;
})());
