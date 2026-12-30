'use strict';
/* =====================================================================
   FASE 6 — GENEBRA · Salão da ONU · Novembro 2028
   RPG de negociação: escute cada delegação e proponha uma solução em que
   todos ganham. 15 das 26 delegações a favor aprovam a resolução de paz.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const RX = 40, RZ = 30, HGT = 15;
  const CODES = ['no', 'eg', 'qa', 'tr', 'in', 'cn', 'za', 'de', 'jp', 'br', 'us', 'fr', 'id', 'ng', 'ch', 'gh', 'co', 'jo', 'ca', 'ie', 'it', 'kr', 'ke', 'bd', 'rw', 'mx'], ARC = 14;   // the first 14 sit in the two middle arcs, the others in the front and back rows
  const P = {
    camBox:{x:[-RX + 1.5, RX - 1.5], y:[0.6, HGT - 1.5], z:[-RZ + 1.5, RZ - 1.5]}, cineYaw:Math.PI, cineScale:0.6,   // cutscene camera stays inside the hall
    npcRegion:'gva', // NPC models: this map's own cast first (npc_gva_<kind>_<f|m>), then the shared cast
    id:'geneva', cine:true, flag:'un', music:'orchestral', callMode:'video', need:15, time:450, touch:['talk', 'sprint', 'mega'],
    sky:{top:0x2f6fb0, bot:0xcfe0f0, fog:0xdfe6ee, fogNear:400, fogFar:900, indoor:true, hemi:0.62, sun:0.55, sunPos:[100, 300, 200]},
    hero:{glb:'models/hero_geneva.glb', armSpread:0.1, noPack:true, female:true, skin:0x6a3f27, eye:0x2b1d14, hair:0x111111, style:'afro', top:0x1d2a5a, longSleeve:true, legs:0x1d2a5a, bottom:'skirt', shoes:0x111111, extras:['glasses']},
  };
  const LANGS = ['Français', 'English', 'Español', 'العربية', '中文', 'Русский'];   // the six languages the interpreters work in
  const DL = d => d.set === 'tech' ? T('geneva.tech')[d.ti] : T('geneva.' + d.set)[d.i];   // what this delegation says today
  const TECH4 = {10:1, 5:1, 11:1, 7:1};   // the United States, China, France, Germany: more often about AI and Big Tech
  const FMG = {}; let dels, screen, screenMat, delegates;
  // the public exit at the back of the hall: a deep stone-and-walnut surround, a pair of walnut doors set back in the reveal, tall frosted vision panels lit from the corridor behind, stainless push bars and kick plates, a lit EXIT sign above
  function exitDoor(woodM) {
    const Z = RZ, W = 3.6, H = 3.0, g = new THREE.Group(); scene.add(g);
    const stone = toon(0xd8d0c0, {roughness:0.7}), steel = toon(0xc8ccd0, {metalness:0.85, roughness:0.25}), dark = toon(0x1a1612, {roughness:0.8});
    const veneer = canvasTex(128, 256, (c, w, h) => { c.fillStyle = '#6e4428'; c.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 2) { c.fillStyle = `rgba(${rand(30, 60) | 0},${rand(15, 30) | 0},8,${rand(0.05, 0.22).toFixed(2)})`; c.fillRect(x, 0, 1, h); } for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(40,22,10,.25)'; c.lineWidth = 1; c.beginPath(); let x = rand(0, w); c.moveTo(x, 0); for (let y = 0; y < h; y += 12) { x += rand(-2, 2); c.lineTo(x, y); } c.stroke(); } c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.strokeRect(10, 10, w - 20, h - 20); c.strokeStyle = 'rgba(255,220,170,.15)'; c.lineWidth = 1; c.strokeRect(13, 13, w - 26, h - 26); });
    const leafM = stdMat({map:veneer, roughness:0.45});
    const frost = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff4dc'); gr.addColorStop(1, '#e8d2a8'); c.fillStyle = gr; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,100,80,.25)'; c.fillRect(w * 0.35, h * 0.3, w * 0.3, h * 0.6); noiseOverlay(c, w, h, 0.05, 1); });
    const glassM = new THREE.MeshBasicMaterial({map:frost});
    // dark corridor visible in the reveal, behind the doors
    mesh(CG.box, dark, g, 0, H / 2, Z + 0.02).scale.set(W, H, 0.04);
    // surround: stone jambs and head projecting from the wall, walnut architrave, a stone threshold
    for (const sx of [-1, 1]) { mesh(CG.box, stone, g, sx * (W / 2 + 0.25), H / 2 + 0.15, Z - 0.3).scale.set(0.5, H + 0.3, 0.6); mesh(CG.box, woodM, g, sx * (W / 2 + 0.56), H / 2 + 0.2, Z - 0.55).scale.set(0.14, H + 0.4, 0.12); mesh(CG.box, steel, g, sx * (W / 2 + 0.04), H / 2, Z - 0.3).scale.set(0.06, H, 0.6); }
    mesh(CG.box, stone, g, 0, H + 0.3, Z - 0.3).scale.set(W + 1.0, 0.6, 0.6); mesh(CG.box, woodM, g, 0, H + 0.66, Z - 0.55).scale.set(W + 1.3, 0.14, 0.14); mesh(CG.box, steel, g, 0, H + 0.03, Z - 0.3).scale.set(W, 0.06, 0.6);
    mesh(CG.box, stone, g, 0, 0.03, Z - 0.35).scale.set(W + 1.0, 0.06, 0.8);
    // the two leaves, set back in the reveal
    for (const sx of [-1, 1]) { const x = sx * W / 4, lf = mesh(CG.box, leafM, g, x, H / 2, Z - 0.12); lf.scale.set(W / 2 - 0.04, H - 0.02, 0.08);
      const gl = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1.5), glassM); gl.position.set(x - sx * 0.45, 1.85, Z - 0.165); gl.rotation.y = Math.PI; g.add(gl); mesh(CG.box, steel, g, x - sx * 0.45, 1.85, Z - 0.17).scale.set(0.4, 1.56, 0.01).visible = false;
      for (const [w, h, y] of [[0.42, 0.04, 2.62], [0.42, 0.04, 1.08], [0.04, 1.58, 1.85]]) for (const dx of (w > 0.1 ? [0] : [-0.19, 0.19])) mesh(CG.box, steel, g, x - sx * 0.45 + dx, y, Z - 0.17).scale.set(w, h, 0.02);
      const bar = mesh(CG.cyl, steel, g, x, 1.05, Z - 0.26); bar.scale.set(0.035, W / 2 - 0.4, 0.035); bar.rotation.z = Math.PI / 2; for (const e of [-1, 1]) mesh(CG.box, steel, g, x + e * (W / 4 - 0.25), 1.05, Z - 0.2).scale.set(0.06, 0.1, 0.12);
      mesh(CG.box, steel, g, x, 0.18, Z - 0.165).scale.set(W / 2 - 0.12, 0.3, 0.01);
      for (const y of [0.4, 1.5, 2.6]) mesh(CG.box, steel, g, sx * (W / 2 - 0.03), y, Z - 0.17).scale.set(0.03, 0.14, 0.04); }
    mesh(CG.box, dark, g, 0, H / 2, Z - 0.165).scale.set(0.02, H - 0.05, 0.01);
    // door mat, a downlight in the soffit, the EXIT sign on a stand-off above the head
    mesh(CG.box, toon(0x2a2a2e, {roughness:1}), g, 0, 0.012, Z - 1.4).scale.set(W, 0.02, 1.4);
    const dl = mesh(new THREE.CircleGeometry(0.12, 16), new THREE.MeshBasicMaterial({color:0xfff2d0}), g, 0, H - 0.001, Z - 0.45); dl.rotation.x = Math.PI / 2;
    const sgn = mesh(CG.box, toon(0xe8ecee), g, 0, H + 1.25, Z - 0.3); sgn.scale.set(1.5, 0.46, 0.12);
    const ex = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.4), new THREE.MeshBasicMaterial({map:textTex('🚪 EXIT · SORTIE', {w:320, h:92, bg:'#1d8a3a', color:'#fff', size:34})})); ex.position.set(0, H + 1.25, Z - 0.37); ex.rotation.y = Math.PI; g.add(ex);
    E.boxes.push({x0:-W / 2 - 0.5, x1:W / 2 + 0.5, z0:Z - 0.6, z1:Z + 1, h:5});
  }
  const screenTex = (lines, o) => ASM.tex(lines, Object.assign({kick:T('geneva.city').toUpperCase() + ' · 2028', codes:CODES}, o));
  function world() {
    E.sky.sky.visible = false; E.sky.sunSprite.visible = false; E.sky.moon.visible = false;
    scene.background = new THREE.Color(0x1a2233);
    const carpet = canvasTex(64, 64, (g) => { g.fillStyle = '#2b4f8f'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#244680'; for (let i = 0; i < 64; i += 8) g.fillRect(i, 0, 4, 64); });
    plane(-RX, RX, -RZ, RZ, surf('carpet', 14, 10, {color:0x9aa0b4, roughness:1}), 0.01);
    { // the medallion woven into the carpet in front of the dais: a gilt compass rose inside two rings and a wreath of small leaves
      const med = canvasTex(1024, 1024, (g, w) => { const c = w / 2, ring = (r, l, col) => { g.strokeStyle = col; g.lineWidth = l; g.beginPath(); g.arc(c, c, r, 0, 7); g.stroke(); }; g.fillStyle = '#16274f'; g.beginPath(); g.arc(c, c, 506, 0, 7); g.fill(); ring(496, 12, '#b08e54'); ring(474, 4, '#b08e54'); g.fillStyle = '#24407c'; g.beginPath(); g.arc(c, c, 372, 0, 7); g.fill(); ring(372, 7, '#b08e54');
        for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; g.save(); g.translate(c + Math.cos(a) * 424, c + Math.sin(a) * 424); g.rotate(a + 1.57 + (i % 2 ? 0.7 : -0.7)); g.fillStyle = i % 2 ? '#a8894f' : '#c2a263'; g.beginPath(); g.ellipse(0, 0, 25, 9, 0, 0, 7); g.fill(); g.restore(); }
        for (const [n, r0, r1, a0, c1, c2] of [[16, 60, 210, 0.196, '#7f6a44', '#5e5038'], [8, 60, 280, 0.3927, '#9a7f4c', '#6e5a38'], [4, 70, 352, 0, '#d2b272', '#94773f']]) for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + (n === 8 ? 0.7854 : a0), hw = n === 4 ? 0.7854 : 0.3927, P = (r, b) => [c + Math.cos(b) * r, c + Math.sin(b) * r]; for (const s of [-1, 1]) { g.fillStyle = s > 0 ? c1 : c2; g.beginPath(); g.moveTo(c, c); g.lineTo(...P(r0, a + s * hw)); g.lineTo(...P(r1, a)); g.closePath(); g.fill(); } }
        g.fillStyle = '#16274f'; g.beginPath(); g.arc(c, c, 34, 0, 7); g.fill(); ring(34, 6, '#d2b272'); g.globalAlpha = 0.1; for (let i = 0; i < 1024; i += 4) { g.fillStyle = i % 8 ? '#000' : '#fff'; g.fillRect(0, i, w, 2); } g.globalAlpha = 1; });
      const mm = new THREE.Mesh(new THREE.CircleGeometry(5.2, 64), stdMat({map:med, roughness:1, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4})); mm.rotation.x = -Math.PI / 2; mm.position.set(0, 0.02, -RZ + 16); mm.receiveShadow = true; scene.add(mm); }
    // acoustic wall panels (vertical grooves), walnut wainscot, coffered ceiling
    const acoustic = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#e6e0d4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x + 2, 0, 1, h); } g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, 2); g.fillRect(0, 0, 2, h); noiseOverlay(g, w, h, 0.04, 1); });
    const walnut = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#7a4e30'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(${rand(40, 70)},${rand(20, 35)},10,${rand(0.05, 0.2)})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 2, h); } g.fillStyle = '#c8a060'; g.fillRect(0, 4, w, 3); });
    const wallM = texMat(acoustic, 30, 2, {color:0xe2d6c2}), woodM = texMat(walnut, 4, 1, {roughness:0.5});
    const wainL = texMat(walnut, 16, 1, {roughness:0.5}), wainS = texMat(walnut, 12, 1, {roughness:0.5});
    boxAt(2 * RX + 2, HGT, 1, 0, HGT / 2, -RZ - 0.5, wallM); boxAt(2 * RX + 2, HGT, 1, 0, HGT / 2, RZ + 0.5, wallM);
    // the side walls are cut open where the interpreters sit: each booth is a room behind its window
    for (const sx of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-RZ, 0); sh.lineTo(RZ, 0); sh.lineTo(RZ, HGT); sh.lineTo(-RZ, HGT); for (let z = -18; z <= 18; z += 9) { const p = new THREE.Path(); p.moveTo(z - 3, 7.7); p.lineTo(z - 3, 10.7); p.lineTo(z + 3, 10.7); p.lineTo(z + 3, 7.7); sh.holes.push(p); } const g = new THREE.ShapeGeometry(sh), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, (u.getX(i) + RZ) / (2 * RZ), u.getY(i) / HGT); const m = new THREE.Mesh(g, wallM); m.position.x = sx * RX; m.rotation.y = -sx * Math.PI / 2; m.receiveShadow = true; scene.add(m); }
    boxAt(2 * RX + 2, 3, 0.4, 0, 1.5, -RZ + 0.2, wainL); for (const sx of [-1, 1]) boxAt(RX - 1.4, 3, 0.4, sx * (RX + 3.4) / 2, 1.5, RZ - 0.2, texMat(walnut, 8, 1, {roughness:0.5}));
    boxAt(0.4, 3, 2 * RZ, -RX + 0.2, 1.5, 0, wainS); boxAt(0.4, 3, 2 * RZ, RX - 0.2, 1.5, 0, wainS);
    const coffer = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#b8ad98'; g.fillRect(0, 0, w, h); g.fillStyle = '#d8cfbc'; g.fillRect(10, 10, w - 20, h - 20); g.fillStyle = '#cfc5b0'; g.fillRect(18, 18, w - 36, h - 36); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(10, 10, w - 20, 3); g.fillRect(10, 10, 3, h - 20); });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(2 * RX + 2, 2 * RZ + 2), texMat(coffer, 14, 10, {color:0x8a8478})); ceil.rotation.x = Math.PI / 2; ceil.position.y = HGT; scene.add(ceil);
    hallDetail(woodM, walnut);
    // interpreter booths along the side walls: lit glass windows high up, interpreters with headsets behind them
    for (const sx of [-1, 1]) for (let z = -18; z <= 18; z += 9) { const b = OBJ.put(scene, OBJ.booth((z + 18) / 9 % 3 + (sx > 0 ? 1 : 0)), sx * (RX - 0.16), 9.2, z, -sx * Math.PI / 2); b.castShadow = false; { const G = new THREE.Group(); G.position.set(sx * (RX - 0.3), 9.2, z); G.rotation.y = -sx * Math.PI / 2; scene.add(G); const gl = new THREE.Mesh(new THREE.PlaneGeometry(5.84, 2.84), ASM.glass()); gl.renderOrder = 4; G.add(gl); KIT.put(ASM.clips(), G).castShadow = false; const n = (z + 18) / 9 + (sx > 0 ? 5 : 0), pl = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.32), stdMat({map:ASM.plate(n + 1, LANGS[n % 6]), roughness:0.3, metalness:0.55})); pl.position.set(0, -1.98, 0.02); G.add(pl); const bk = mesh(CG.box, toon(0x5a3c22), G, 0, -1.98, -0.02); bk.scale.set(1.82, 0.42, 0.05);
        const wl = new THREE.Mesh(new THREE.PlaneGeometry(6, 3), FMG.boothGlow || (FMG.boothGlow = new THREE.MeshBasicMaterial({color:0xffdca6, transparent:true, opacity:0.16, depthWrite:false, blending:THREE.AdditiveBlending}))); wl.position.z = -1.55; G.add(wl); }
      const sill = mesh(CG.box, woodM, scene, sx * (RX - 0.25), 7.55, z); sill.scale.set(0.5, 0.15, 6.4); }
    { const W = [['npc_business', 1], ['npc_lawyer', 0], ['npc_teacher', 1], ['npc_uni', 0], ['npc_lawyer', 1], ['npc_business', 0]], L = []; let n = 0; for (const sx of [-1, 1]) for (let z = -18; z <= 18; z += 9) for (const s of [-1, 1]) { const [npc, f] = W[n++ % 6]; L.push({npc, f, pose:'sit', head:[0.12, 0], x:sx * (RX - 0.16) + sx * 0.94, y:9.2 - (f ? 1.36 : 1.46), z:z + sx * s * 1.45, ry:-sx * Math.PI / 2}); } STILL.put(scene, L, {shadow:false}); }
    // public gallery: rows of seats at the back of the hall
    { const G = new THREE.Group(), seat = toon(0x1d3f7a, {roughness:0.8}), leg = toon(0x2a2a2a, {metalness:0.5});
      for (let r = 0; r < 3; r++) for (let x = -34; x <= 34; x += 1.1) { if (Math.abs(x) < 4) continue; const z = RZ - 2.2 - r * 1.3;
        OBJ.put(G, OBJ.theatre(), x, 0, z, Math.PI); }
      bake(G); for (let r = 0; r < 3; r++) { const z = RZ - 2.2 - r * 1.3; E.box(-34.5, -3.5, z - 0.45, z + 0.45, 1.3); E.box(3.5, 34.5, z - 0.45, z + 0.45, 1.3); } }
    plane(-2, 2, -RZ + 8, RZ, stdMat({color:0x8a1c22, roughness:0.95}), 0.015); // red aisle runner
    // (the old round ceiling lamps are replaced by the light rafts in hallDetail)
    [[-20, 10, -10], [20, 10, -10], [0, 10, 15]].forEach(([x, y, z]) => { const p = new THREE.PointLight(0xfff2d8, 0.35, 70); p.position.set(x, y, z); scene.add(p); });
    // podium (stepped dais with a marble front), the presidency table and the lectern, the screen behind
    dais(woodM);
    screenMat = ASM.wall(screenTex([T('geneva.screen1'), T('geneva.screen2')]));
    { const W = 23.2, H = 8.7, G = new THREE.Group(); G.position.set(0, 8.75, -RZ); scene.add(G); KIT.put(ASM.surround(W, H), G).castShadow = false; screen = new THREE.Mesh(new THREE.PlaneGeometry(W, H), screenMat.m); screen.position.z = 0.2; G.add(screen);
      // light that spills from the screen: a halo on the stone and a cool wash over the dais
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(W + 3.4, H + 2.4), new THREE.MeshBasicMaterial({map:canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.filter = 'blur(7px)'; g.strokeStyle = 'rgba(150,195,255,.85)'; g.lineWidth = 9; g.strokeRect(17, 15, w - 34, h - 30); }), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, opacity:0.55})); hl.position.z = 0.135; G.add(hl); const pl = new THREE.PointLight(0x8ab8ff, 0.55, 26, 1.5); pl.position.set(0, 6.5, -RZ + 5.5); scene.add(pl); }
    // the delegations' flags in a row on the dais, hanging from their poles
    CODES.slice(0, 10).forEach((c, i) => { const s = i % 2 ? 1 : -1, x = s * (6.1 + (i >> 1) * 1.5), g = new THREE.Group(); g.position.set(x, 1.2, -RZ + 1.35); g.rotation.y = s > 0 ? 0.15 : -0.15; scene.add(g); KIT.put(ASM.pole(), g); const f = new THREE.Mesh(ASM.drape(i * 1.7), stdMat({map:flagTex(c), side:THREE.DoubleSide, roughness:0.75})); f.position.y = 3.3; f.castShadow = true; g.add(f); });
    // flags along the side walls
    CODES.forEach((c, i) => {
      const side = i % 2 ? 1 : -1, z = -22 + (i >> 1) * 3.65;
      mesh(CG.cyl, toon(0xd8c070, {metalness:0.8, roughness:0.3}), scene, side * (RX - 1.5), 2.5, z).scale.set(0.045, 5, 0.045); mesh(CG.sph, toon(0xd8b040, {metalness:0.85, roughness:0.25}), scene, side * (RX - 1.5), 5.08, z).scale.setScalar(0.09);
      const base = new THREE.Mesh(PROP_G.flagBase(), PROP.mat('metal')); base.position.set(side * (RX - 1.5), 0, z); scene.add(base);
      const f = flagMesh(c, 1.6, 1.07); f.position.set(side * (RX - 1.5), 4.4, z + 0.85); f.rotation.y = Math.PI / 2; scene.add(f);
    });
  }
  // ---- refined furniture (merged vertex-coloured geometry, one draw per kind)
  const PROP_G = (() => { const C = {}, get = (k, f) => C[k] || (C[k] = f());
    return {
      desk:() => get('desk', () => { const b = PROP.B(), top = 0x3a2416, leather = 0x24402e, steel = 0xb8bcc0, dark = 0x1a1a1c;
        b.rbox(3.3, 0.06, 1.05, 0.025, 0, 1.03, 0, top); b.box(2.9, 0.006, 0.62, 0, 1.064, 0.06, leather);   // top with a leather writing inlay
        for (const sx of [-1.48, 1.48]) b.rbox(0.07, 1.0, 0.95, 0.02, sx, 0.5, 0.05, 0x5a3a24);
        b.box(3.0, 0.04, 0.8, 0, 0.32, 0.12, 0x4a3020);   // shelf
        b.tube([[0.6, 1.07, 0.15], [0.6, 1.25, 0.12], [0.62, 1.42, 0.2], [0.62, 1.48, 0.3]], 0.008, dark, 10, 4); b.cyl(0.05, 0.06, 0.03, 12, 0.6, 1.075, 0.15, dark); b.cyl(0.022, 0.018, 0.09, 10, 0.62, 1.49, 0.33, dark, 1.3);   // gooseneck microphone
        b.box(0.11, 0.025, 0.07, 0.6, 1.08, 0.24, 0x2a2a2a); for (let k = 0; k < 3; k++) b.box(0.016, 0.006, 0.016, 0.57 + k * 0.03, 1.095, 0.24, [0xc81e1e, 0x2a8a3a, 0xd8d8d8][k]);   // console buttons
        b.rbox(0.52, 0.32, 0.03, 0.01, -0.55, 1.28, -0.25, dark, -0.25); b.box(0.48, 0.28, 0.005, -0.55, 1.28, -0.232, 0x1d3a5a, -0.25); b.cyl(0.02, 0.02, 0.12, 6, -0.55, 1.12, -0.28, steel); b.box(0.2, 0.012, 0.14, -0.55, 1.065, -0.28, steel);   // monitor
        b.rbox(0.32, 0.012, 0.23, 0.004, -0.2, 1.07, 0.18, 0xf4f2ea, 0, 0.15); b.rbox(0.32, 0.01, 0.23, 0.004, -0.18, 1.08, 0.2, 0xece8dc, 0, -0.05);   // papers
        b.cyl(0.006, 0.006, 0.14, 5, 0.05, 1.07, 0.2, 0x1d3f7a, 0, 0, Math.PI / 2);   // pen
        b.tor(0.075, 0.012, 0.95, 1.075, 0.1, dark, Math.PI / 2, 0, 0, Math.PI, 10); for (const sx of [-1, 1]) b.cyl(0.035, 0.035, 0.02, 10, 0.95 + sx * 0.075, 1.08, 0.1, dark, 0, 0, Math.PI / 2);   // headset
        return b.build(); }),
      chair:() => get('chair', () => { const b = PROP.B(), lea = 0x1c2a44, frame = 0x2a2a2c, chrome = 0xc0c4c8;
        b.rbox(0.56, 0.1, 0.52, 0.04, 0, 0.5, 0, lea); b.rbox(0.54, 0.62, 0.09, 0.04, 0, 0.9, -0.27, lea, -0.14);
        for (const sx of [-1, 1]) { b.box(0.05, 0.03, 0.4, sx * 0.3, 0.7, -0.02, frame); b.box(0.03, 0.2, 0.03, sx * 0.3, 0.6, 0.12, chrome); }
        b.cyl(0.03, 0.03, 0.34, 8, 0, 0.3, 0, chrome); for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; b.box(0.04, 0.03, 0.3, Math.sin(a) * 0.15, 0.08, Math.cos(a) * 0.15, chrome, 0, a); b.sph(0.03, Math.sin(a) * 0.3, 0.035, Math.cos(a) * 0.3, frame); }
        return b.build(); }),
      flagBase:() => get('fbase', () => { const b = PROP.B(); b.cyl(0.18, 0.24, 0.05, 16, 0, 0.025, 0, 0xb8963a); b.cyl(0.08, 0.12, 0.12, 12, 0, 0.11, 0, 0xc8a64a); return b.build(); }),
      tvcam:() => get('tvcam', () => { const b = PROP.B(), blk = 0x1a1a1c, al = 0x9a9ea2;
        for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; b.tube([[0, 1.25, 0], [Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45]], 0.015, al, 2, 4); }
        b.cyl(0.05, 0.05, 0.12, 8, 0, 1.3, 0, blk); b.rbox(0.22, 0.26, 0.55, 0.03, 0, 1.5, 0.05, blk); b.cyl(0.08, 0.1, 0.3, 14, 0, 1.52, 0.45, blk, Math.PI / 2); b.cyl(0.07, 0.07, 0.01, 14, 0, 1.52, 0.6, 0x3a5a7a, Math.PI / 2);
        b.box(0.18, 0.12, 0.02, 0.15, 1.62, -0.1, 0x223344, 0, 0.6); b.tube([[0, 1.45, -0.2], [0, 1.35, -0.6]], 0.012, al, 2, 4); return b.build(); }),
      stanchion:() => get('stan', () => { const b = PROP.B(), br = 0xc8a040; b.cyl(0.16, 0.18, 0.04, 14, 0, 0.02, 0, br); b.cyl(0.025, 0.025, 0.95, 8, 0, 0.5, 0, br); b.sph(0.045, 0, 0.98, 0, br); return b.build(); }),
    }; })();
  const plateTex = (code) => { let name = code.toUpperCase(); try { name = new Intl.DisplayNames([(typeof lang !== 'undefined' && lang) || 'en'], {type:'region'}).of(code.toUpperCase()); } catch (e) {}
    return canvasTex(384, 84, (g, w, h) => { SIGNART.panel(g, w, h, '#f4f0e6', {hi:0.12, lo:0.14}); g.fillStyle = '#1d3f7a'; g.fillRect(0, h - 6, w, 6); SIGNART.flag(g, code, 12, 14, 75, 50); SIGNART.text(g, name, (100 + w - 10) / 2, h / 2 - 2, w - 114, name.length > 14 ? 30 : 38, {color:'#1a1a1a', shadow:'rgba(0,0,0,.15)'}); }); };
  function hallDetail(woodM, walnut) {
    // the ceiling gets depth: suspended light rafts (glowing panels framed in wood) over the delegations, a lit cove around the edge, acoustic baffles in a gentle wave
    const glowM = new THREE.MeshBasicMaterial({color:0xe2d6bc}), frameM = toon(0x6a4a30, {roughness:0.6}), baffleM = toon(0xd8d0c0, {roughness:0.9});
    for (let x = -28; x <= 28; x += 14) for (let z = -16; z <= 18; z += 11) { const r = new THREE.Mesh(CG.box, glowM); r.scale.set(9, 0.04, 6); r.position.set(x, HGT - 1.66, z); scene.add(r);
      const f = mesh(CG.box, frameM, scene, x, HGT - 1.55, z); f.scale.set(9.6, 0.16, 6.6); f.castShadow = false;
      for (const [dx, dz] of [[-4.4, -2.9], [4.4, -2.9], [-4.4, 2.9], [4.4, 2.9]]) { const w = mesh(CG.cyl, toon(0x888888, {metalness:0.7}), scene, x + dx, HGT - 0.75, z + dz); w.scale.set(0.01, 1.5, 0.01); } }
    for (let i = 0; i < 9; i++) { const x = -RX + 4 + i * 9, y = HGT - 0.45; const bf = mesh(CG.box, toon(0x5a4030, {roughness:0.7}), scene, x, y, 0); bf.scale.set(0.3, 0.5, 2 * RZ - 4); bf.castShadow = false; }   // walnut beams between the rafts
    for (const [w, d, x, z] of [[2 * RX, 0.4, 0, -RZ + 0.3], [2 * RX, 0.4, 0, RZ - 0.3], [0.4, 2 * RZ, -RX + 0.3, 0], [0.4, 2 * RZ, RX - 0.3, 0]]) { const c = new THREE.Mesh(CG.box, glowM); c.scale.set(w, 0.06, d); c.position.set(x, HGT - 0.25, z); scene.add(c); }
    // side walls: vertical walnut fins with warm wall-wash light between them, above the wainscot
    const finM = texMat(walnut, 1, 3, {roughness:0.5}), washM = new THREE.MeshBasicMaterial({color:0xffe6c0, transparent:true, opacity:0.22, depthWrite:false});
    for (const sx of [-1, 1]) for (let z = -RZ + 2; z <= RZ - 2; z += 3) { if (Math.abs(z - 9.2) < 0 ) continue; const fin = mesh(CG.box, finM, scene, sx * (RX - 0.3), 5.0, z); fin.scale.set(0.5, 4.0, 0.22);
      const wsh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.2), washM); wsh.position.set(sx * (RX - 0.04), 5.0, z + 1.5); wsh.rotation.y = -sx * Math.PI / 2; scene.add(wsh); }
    for (const sx of [-1, 1]) for (let x = 19; x <= 38; x += 2.7) { const fin = mesh(CG.box, finM, scene, sx * x, 6.5, -RZ + 0.2); fin.scale.set(0.22, 7.0, 0.4); if (x < 36) { const wsh = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 7.2), washM); wsh.position.set(sx * (x + 1.35), 6.5, -RZ + 0.03); scene.add(wsh); } }   // the same rhythm on both sides of the great screen
    for (const sx of [-1, 1]) { const st = new THREE.Mesh(CG.box, glowM); st.scale.set(0.06, 0.05, 2 * RZ - 2); st.position.set(sx * (RX - 0.45), 3.05, 0); scene.add(st); }   // light line on top of the wainscot
    // back wall: tall walnut slat screen with the public gallery entrance
    for (let x = -RX + 1; x <= RX - 1; x += 0.6) { if (Math.abs(x) < 2.6) continue; const sl = mesh(CG.box, woodM, scene, x, 6.5, RZ - 0.15); sl.scale.set(0.14, 7, 0.12); sl.castShadow = false; }
    exitDoor(woodM);
    // parquet border around the carpet, stanchions with velvet ropes along the aisle, plants, two TV cameras for the press
    const parq = canvasTex(128, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 64) { g.fillStyle = `rgb(${150 + Math.random() * 30 | 0},${100 + Math.random() * 20 | 0},${60 + Math.random() * 15 | 0})`; const px = x + (y / 16 % 2) * 32; g.fillRect(px, y, 63, 16); if (px + 64 > w) g.fillRect(px - w, y, 63, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 1); } });
    const pm = texMat(parq, 1, 1, {roughness:0.45});
    for (const [x0, x1, z0, z1] of [[-RX, RX, -RZ, -RZ + 1.4], [-RX, RX, RZ - 1.4, RZ], [-RX, -RX + 1.4, -RZ, RZ], [RX - 1.4, RX, -RZ, RZ]]) { const m = plane(x0, x1, z0, z1, pm, 0.02); m.material = texMat(parq, Math.max(1, (x1 - x0) / 3), Math.max(1, (z1 - z0) / 3), {roughness:0.45}); }
    const rope = toon(0x8a1420, {roughness:0.7});
    for (const sx of [-2.3, 2.3]) { let prev = null; for (let z = -RZ + 9; z <= RZ - 5; z += 3.2) { const st = new THREE.Mesh(PROP_G.stanchion(), PROP.mat('metal')); st.position.set(sx, 0, z); scene.add(st); E.circle(sx, z, 0.16);
        if (prev !== null) { const rp = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(sx, 0.92, prev), new THREE.Vector3(sx, 0.62, (prev + z) / 2), new THREE.Vector3(sx, 0.92, z)), 10, 0.022, 5), rope); scene.add(rp); } prev = z; } }
    for (const [x, z, k] of [[-RX + 2.4, -RZ + 2.2, 'fern'], [RX - 2.4, -RZ + 2.2, 'fern'], [-RX + 2.4, RZ - 6, 'shrub'], [RX - 2.4, RZ - 6, 'shrub'], [-14.5, -RZ + 8.6, 'fern'], [14.5, -RZ + 8.6, 'fern']]) { const pt = VEG.pot({kind:k, s:1.5, pot:0x2a2a2c}); pt.position.set(x, 0, z); scene.add(pt); E.circle(x, z, 0.6); }
    for (const sx of [-1, 1]) { const tc = new THREE.Mesh(PROP_G.tvcam(), PROP.mat()); tc.position.set(sx * 6.5, 0, RZ - 6.5); tc.rotation.y = Math.PI + sx * 0.12; tc.castShadow = true; scene.add(tc); E.circle(sx * 6.5, RZ - 6.5, 0.5); }
  }
  function dais(woodM) {
    const marble = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#ece6dc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.strokeStyle = `rgba(${120 + Math.random() * 40 | 0},${110 + Math.random() * 30 | 0},100,${0.15 + Math.random() * 0.2})`; g.lineWidth = 0.5 + Math.random() * 1.5; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 30; y += 8 + Math.random() * 14; g.lineTo(x, y); } g.stroke(); } });
    const marM = texMat(marble, 6, 1, {roughness:0.25, metalness:0.05});
    boxAt(26, 1.2, 8, 0, 0.6, -RZ + 4, woodM, {collide:true});
    boxAt(26.1, 1.0, 0.1, 0, 0.6, -RZ + 8.02, marM);   // marble face
    for (let k = 0; k < 3; k++) boxAt(8 - k * 1.5, 0.4 * (k + 1), 0.45, 0, 0.2 * (k + 1), -RZ + 8.7 - k * 0.45, toon(0x5a3a24, {roughness:0.6}));   // steps up the middle
    boxAt(26.2, 0.06, 0.06, 0, 1.2, -RZ + 8.0, toon(0xd8c070, {metalness:0.8, roughness:0.3}));   // brass nosing
    // presidency table with three chairs and microphones, the lectern in front
    boxAt(9, 0.08, 1.4, 0, 1.2 + 0.78, -RZ + 3.2, toon(0x3a2416, {roughness:0.35})); boxAt(9, 0.74, 0.08, 0, 1.2 + 0.39, -RZ + 3.85, woodM);
    for (const x of [-3, 0, 3]) { const ch = new THREE.Mesh(PROP_G.chair(), PROP.mat()); ch.position.set(x, 1.2, -RZ + 2.0); ch.scale.setScalar(1.08); scene.add(ch);
      const mic = new THREE.Mesh(PROP_G.desk(), PROP.mat()); mic.visible = false; }
    const lec = new THREE.Group(); mesh(CG.box, woodM, lec, 0, 0.6, 0).scale.set(1.3, 1.2, 0.7); mesh(CG.box, toon(0x3a2416), lec, 0, 1.24, -0.05).scale.set(1.45, 0.06, 0.85); mesh(CG.box, toon(0x1d3f7a, {roughness:0.5}), lec, 0, 0.75, 0.36).scale.set(0.9, 0.6, 0.02);
    const em = new THREE.Mesh(new THREE.CircleGeometry(0.27, 40), new THREE.MeshBasicMaterial({map:ASM.emblem()})); em.position.set(0, 0.75, 0.375); lec.add(em);
    lec.position.set(0, 1.2, -RZ + 5.6); scene.add(lec);
  }
  P.build = () => {
    world();
    E.bounds = [-RX + 1.5, RX - 1.5, -RZ + 9, RZ - 1.5];
    dels = []; delegates = [];
    const DESKM = {wood:texMat(canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#6e4428'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(30,15,5,${rand(0.05, 0.2)})`; g.fillRect(0, y, w, 1); } }), 2, 1, {roughness:0.5}), top:toon(0x3a2416, {roughness:0.35}), metal:toon(0x9a9a9a, {metalness:0.8, roughness:0.3}), dark:toon(0x1a1a1a), chair:toon(0x1d1d22, {roughness:0.7})};
    const D = T('geneva.dels');
    // the free places: the front row (four desks) and every second desk of the back row
    const SPOT = []; for (const [ring, n, amax] of [[8.5, 6, 0.9], [28.5, 15, 0.95]]) for (let k = 0; k < n; k++) { const a = -amax + k / (n - 1) * 2 * amax, x = Math.sin(a) * ring * 1.35, z = -RZ + 6 + Math.cos(a) * ring; if (z > RZ - 9 || Math.abs(x) < 3.2) continue; SPOT.push({ring, k, a, x, z, taken:ring < 9 || k % 2 === 0}); }
    const SEAT = SPOT.filter(q => q.taken).sort((p, q) => (p.k * 5) % 7 - (q.k * 5) % 7);
    CODES.forEach((code, i) => {
      const st = i >= ARC ? SEAT[i - ARC] : null, a = st ? st.a : -1.25 + i / (ARC - 1) * 2.5, ring = st ? st.ring : i % 2 ? 22 : 15;
      let x = Math.sin(a) * ring * 1.35; const z = -RZ + 6 + Math.cos(a) * ring; if (Math.abs(x) < 4.6) x = Math.sign(x) * 4.6;   // the central runner stays clear
      const h = Math.atan2(-x, -RZ + 4 - z);
      const desk = new THREE.Group();
      mesh(CG.box, DESKM.wood, desk, 0, 0.48, 0.1).scale.set(3.0, 0.96, 0.08);   // modesty panel (walnut)
      const dm = new THREE.Mesh(PROP_G.desk(), PROP.mat()); dm.castShadow = true; dm.receiveShadow = true; desk.add(dm);
      const ch = new THREE.Mesh(PROP_G.chair(), PROP.mat()); ch.position.set(0, 0, 1.75); ch.rotation.y = Math.PI + rand(-0.2, 0.2); ch.castShadow = true; desk.add(ch);
      const np = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.2), stdMat({map:plateTex(code), roughness:0.4})); np.position.set(0, 1.2, -0.29); np.rotation.set(-0.35, Math.PI, 0); desk.add(np);   // nameplate facing the hall
      const led = new THREE.Mesh(CG.sph, new THREE.MeshBasicMaterial({color:0x40ff60})); led.scale.setScalar(0.022); led.position.set(0.62, 1.49, 0.28); desk.add(led);
      const fl = flagMesh(code, 0.42, 0.28); fl.position.set(1.15, 1.42, -0.1); desk.add(fl); mesh(CG.stick, toon(0xd8c070, {metalness:0.8}), desk, 1.15, 1.25, -0.32).scale.y = 0.5;
      desk.position.set(x, 0, z); desk.rotation.y = h + Math.PI; scene.add(desk);
      E.circle(x, z, 1.5);
      const dx = x - Math.sin(h) * 1.4, dz = z - Math.cos(h) * 1.4;
      const c = makeChar(Object.assign(outfit('business', Math.random() < 0.45), {skin:pick(SKINS)}));
      const v = E.addVoter(c, dx, dz, {}); v.noTalk = true; v.h = h + Math.PI; E.circle(dx, dz, 0.5);
      const el = E.label('', '');
      dels.push({i, code, v, el, ...topic(i), ok:false, cool:0, pressured:false, front:new THREE.Vector3(x + Math.sin(h) * 1.6, 0, z + Math.cos(h) * 1.6)});
    });
    { const dm = PROP_G.desk(), cm = PROP_G.chair(), mat = PROP.mat(), dk = []; const wood = DESKM.wood;   // the other delegations' places: outer arcs of desks with their chairs and nameplates
      for (const {x, z, taken} of SPOT) { if (taken) continue; const h = Math.atan2(-x, -RZ + 4 - z);
        const g = new THREE.Group(); mesh(CG.box, wood, g, 0, 0.48, 0.1).scale.set(3.0, 0.96, 0.08); const d = new THREE.Mesh(dm, mat); g.add(d); const ch = new THREE.Mesh(cm, mat); ch.position.set(0, 0, 1.75); ch.rotation.y = Math.PI + rand(-0.25, 0.25); g.add(ch);
        g.position.set(x, 0, z); g.rotation.y = h + Math.PI; scene.add(g); E.circle(x, z, 1.5); } }
    const PATHS = [[[-34, 24], [34, 24]], [[34, 12], [-34, 12]], [[-36, -16], [-36, 26]], [[36, 26], [36, -16]]];
    E.enemyPaths(PATHS).forEach((path) => {
      const c = makeChar({npc:'enemy_gva_lobbyist', skin:pick(SKINS), hair:0x111111, style:'short', top:0x111111, longSleeve:true, legs:0x111111, extras:['shades', 'briefcase', 'tie'], tieColor:0x8a0000, angry:true});
      E.addEnemy(c, path, {lines:'geneva.fake', patrol:1.8, chase:3.9, rangeMul:0.8});
    });
    E.setHero(P.hero, 0, RZ - 4, Math.PI);
    E.cam.dist = 5.5;
  };
  P.camClamp = (w) => { w.x = clamp(w.x, -RX + 1, RX - 1); w.z = clamp(w.z, -RZ + 1, RZ - 1); w.y = Math.min(w.y, HGT - 1); };
  // what a delegation brings today: the subjects of our time (AI, Big Tech, crypto-assets, the cost of living, trade, blocs: js/lang/story4.js, geneva3.js) about every other visit, two in three for the four big ones; the rest of the time the war and its consequences
  function topic(i) { const te = (window.GVA_TECH || {})[i], two = i < T('geneva.dels2').length, old = () => ({set:two && E.draw('geneva.v' + i, 2) ? 'dels2' : 'dels'}); if (!te) return old(); const n = TECH4[i] ? 3 : 2; return E.draw('geneva.w' + i, n) > 0 ? {set:'tech', ti:te[E.draw('geneva.t' + i, te.length)]} : old(); }
  function nearestDel() { let best = null, bd = 3.4; for (const d of dels) { if (d.ok) continue; const dd = d.front.distanceTo(E.player.pos); if (dd < bd) { bd = dd; best = d; } } return best; }
  P.prompt = () => { const d = nearestDel(); if (!d) return null; return {text:(GP.connected ? 'Ⓧ ' : isTouch ? '🤝 ' : '[E] ') + T('geneva.negotiate') + ' · ' + DL(d)[0] + (d.cool > 0 ? ' …' : ''), x:d.v.pos.x, y:3.1, z:d.v.pos.z}; };
  P.action = (a) => {
    if (a === 'mega' || a === 'phone') return false;   /* filming a lobbyist works here too */
    if (a !== 'talk') return true;
    const d = nearestDel(); if (!d) return true;
    if (d.cool > 0) { toast(T('geneva.wait'), 1.4); return true; }
    const D = DL(d); let trust = d.pressured ? 25 : 40;
    E.quiz({who:D[0], say:D[1], ask:T('geneva.step1'), trust, noBalance:D.even, tails:T('voice.tails.geneva1'), options:[D[2], D[3], D[4]], correct:0, onResult:(ok) => {
      trust += ok ? 30 : -15; S(ok ? 'npc_yes' : 'npc_no', {pos:d.v.pos, delay:0.25}) || sfx(ok ? 700 : 220, 0.12, 'triangle', 0.05);
      E.quiz({who:D[0], say:T('geneva.ask'), ask:T('geneva.step2'), trust, noBalance:D.even, tails:T('voice.tails.geneva2'), options:[D[5], D[6], D[7]], correct:0, onResult:(ok2) => {
        trust += ok2 ? 40 : -20;
        if (trust >= 90) {
          d.ok = true; E.count++; d.v.heart = {m:makeHeart(0xffffff, 0x4b9fe1), t:0}; d.v.hop = 1.5;
          burst(E.confetti, d.v.pos.x, 2.5, d.v.pos.z, 80, 5, [new THREE.Color(0xffffff), new THREE.Color(0x4b9fe1)]);
          toast(D[0] + ': ' + VOICE.pick('y'), 3.4); S('npc_yes', {pos:d.v.pos, delay:0.25}); jingle(); updHUD();
          if (E.count >= P.need) E.later(() => E.complete(), 1500);
        } else { d.cool = 6; toast(D[0] + ': ' + VOICE.pick('n'), 3); S('npc_no', {pos:d.v.pos, delay:0.25}) || sfx(200, 0.3, 'sawtooth', 0.05, 120); }
      }});
    }});
    return true;
  };
  P.question = () => null;
  P.update = (dt) => {
    const D = T('geneva.dels');
    dels.forEach(d => {
      if (d.cool > 0) d.cool -= dt;
      if (!d.ok && !d.pressured && E.enemies.some(e => e.pos.distanceTo(d.v.pos) < 4)) { d.pressured = true; toast('⚠ ' + DL(d)[0] + ': ' + T('geneva.pressured'), 1.8); }
      const status = d.ok ? '✓' : (d.pressured ? '⚠' : '');
      const html = `<div class="tagname ${d.ok ? 'ok' : ''}">${status} ${esc(DL(d)[0])}</div>`;
      if (d.el.innerHTML !== html) d.el.innerHTML = html;
      if (d.v.pos.distanceTo(E.player.pos) < 26) E.place(d.el, d.v.pos.x, 2.4, d.v.pos.z); else d.el.style.display = 'none';
    });
    M.I = 0.3 + Math.min(1, E.count / P.need) * 0.7;
  };
  P.always = (dt) => { if (screenMat) screenMat.tick(dt || 0.016); };
  P.onLang = () => { if (screenMat && E.state !== 'outro') { screenMat.map = screenTex([T('geneva.screen1'), T('geneva.screen2')]); screenMat.needsUpdate = true; } };
  P.counters = () => [['🌐 ' + T('geneva.counter'), E.count, P.need]];   // no cap: extras score
  P.overtime = true;
  P.goal = () => fmt(T('geneva.goal'), {n:E.count, need:P.need});
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.1) * 12, 8, 24); camera.lookAt(0, 4, -20); };
  P.mini = {x0:-RX, x1:RX, z0:-RZ, z1:RZ,
    bg(g, mx, mz, s) { g.fillStyle = '#2b4f8f'; g.fillRect(mx(-RX), mz(-RZ), 2 * RX * s, 2 * RZ * s); g.fillStyle = '#8a5a3c'; g.fillRect(mx(-13), mz(-RZ), 26 * s, 8 * s); },
    marks(g, mx, mz) { dels.forEach(d => { g.fillStyle = d.ok ? '#00c060' : (d.pressured ? '#ff9a00' : '#ffffff'); g.beginPath(); g.arc(mx(d.v.pos.x), mz(d.v.pos.z), 3, 0, 7); g.fill(); }); }
  };
  P.focus = new THREE.Vector3(0, 0, -10);
  P.outroDur = 8;
  P.outroStart = () => {
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.el.style.display = 'none'; e.converted = true; });
    dels.forEach(d => d.el.style.display = 'none');
    const yes = 141 + E.count, no = 6, ab = 193 - yes - no;
    screenMat.map = screenTex([T('geneva.vote'), ''], {vote:[[T('geneva.yes'), yes, '#38d07a'], [T('geneva.no'), no, '#e8604a'], [T('geneva.abst'), ab, '#c9d2dc']]}); screenMat.needsUpdate = true;
    if (!S('cine_finale_applause', {duck:0.3})) { sfx(523, 0.3, 'triangle', 0.07); setTimeout(() => sfx(659, 0.3, 'triangle', 0.07), 200); setTimeout(() => sfx(784, 0.6, 'triangle', 0.07), 400); }   // the vote passes: the hall applauds
  };
  P.outroUpdate = (dt, t) => {
    camera.position.lerp(tmpV.set(Math.sin(t * 0.2) * 6, 4.5, 6), 1 - Math.exp(-dt * 1.2)); camera.lookAt(0, 6, -RZ);
    dels.forEach(d => { d.v.custom = true; d.v.c.root.position.copy(d.v.pos); animChar(d.v.c, dt, 0, 'cheer'); });
    const pc = E.player.c; pc.root.position.set(0, 1.2, -RZ + 5); pc.root.rotation.y = 0; animChar(pc, dt, 0, 'cheer');
    if (Math.random() < dt * 4) burst(E.confetti, rand(-25, 25), 13, rand(-25, 20), 50, 3, [new THREE.Color(0xffffff), new THREE.Color(0x4b9fe1), new THREE.Color(0xffd400)]);
  };
  P.news = () => ({kicker:T('geneva.news.kicker'), title:T('geneva.news.title'), line:T('geneva.news.line'),
    portraits:window.PHASES.map(Q => [portrait(Q.id, Q.hero), T(Q.id + '.hero')])});
  return P;
})());
