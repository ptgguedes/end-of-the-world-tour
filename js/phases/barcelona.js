'use strict';
/* =====================================================================
   BARCELONA · La Rambla · 11 de novembro de 2026 — greve geral pela moradia
   A Rambla desce da Font de Canaletes até o monumento do porto: passeio
   central com plátanos, bancas de flores, prédios com sacadas, o mercado,
   a praça com palmeiras e laranjeiras. Ao fundo: as torres da basílica de
   um lado, o porto, a praia da Barceloneta e o hotel em forma de vela.
   Missão: derrubar com a pistola d'água 20 cartazes dos infiltrados
   (no chão e nas sacadas) e convencer 5 turistas, conversando, a aderir à marcha pela moradia digna.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const ZN = 96, ZS = -96, NEED = 15, NEED2 = 5;
  const P = {
    npcRegion:'bcn', // NPC models: this map's own cast first (npc_bcn_<kind>_<f|m>), then the shared cast
    id:'barcelona', cine:true, flag:'es', music:'sevillanas', callMode:'chat', need:NEED, touch:['talk', 'fire', 'sprint', 'mega', 'jump'], touchIcons:{fire:'squirt'}, touchLabels:{fire:'squirt'}, crosshair:true,
    sky:{top:0x2f86e0, bot:0xcfe6f8, fog:0xd8e8f4, sunPos:[-420, 300, -700], clouds:3, hemi:0.95, sun:2.05, sunColor:0xfff0d0, nightTop:0x0b0f2e, nightBot:0x3a2550},
    hero:{glb:'models/hero_barcelona.glb', female:true, skin:0xa8714a, eye:0x2a1a10, hair:0x161012, style:'curly', top:0xf2b632, longSleeve:true, legs:{tex:'denim', a:'#2d3f66'}, shoes:0xf4f4f4, extras:['megaphone']},
  };
  // the Rambla runs downhill from the fountain (north) to the port (south): about 8.5 m over 190 m
  const SLOPE = 0.045, Hgt = (z) => SLOPE * (clamp(z, ZS, 500) - ZS);
  P.slope = [SLOPE, ZS]; P.groundAt = (x, z) => Hgt(z); P.npcGround = true;
  const RNG = () => (E.fx.range > 0 ? 26 : 13), H = Hgt, SEA = -1.3, BY = (z) => (z < -124 ? (-124 - z) * (SEA - 0.25) / 62 : 0); let gondola, boats, seaM, foamM;
  let targets, hits, joined, shotCD, jets, crowd, tourists, balc, done, TX;
  const tex = (k, w, h, d) => TX[k] || (TX[k] = canvasTex(w, h, d));
  const FRIEND = ['LA VIVIENDA ES UN DERECHO', "L'HABITATGE ÉS UN DRET", 'BAJEMOS LOS ALQUILERES', 'CASAS PARA VIVIR', 'VAGA GENERAL 11-N', 'BARRIOS VIVOS', 'SALARIOS DIGNOS', 'DERECHOS HUMANOS'];
  const FOE = ['ALQUILERES SIN LÍMITE', 'NO AL ALQUILER SOCIAL', 'CIERREN LAS FRONTERAS', 'DERECHOS SOLO PARA ALGUNOS', 'MÁS PISOS TURÍSTICOS', 'FUERA VECINOS', 'NO A LA VIVIENDA PÚBLICA', 'ELLOS NO SON DE AQUÍ'];
  const signMat = {};
  function signOn(c, text, foe, y = 0) { // placard on a pole, held up in the right fist (arm raised: c.signArm)
    const k = text + foe, m = signMat[k] || (signMat[k] = stdMat({map:textTex(text.length > 14 ? text.split(' ').reduce((a, w) => { if ((a[a.length - 1] + ' ' + w).length > 12 && a[a.length - 1]) a.push(w); else a[a.length - 1] = (a[a.length - 1] + ' ' + w).trim(); return a; }, ['']) : text, {w:256, h:160, bg:foe ? '#141414' : '#fffdf2', color:foe ? '#ff4030' : '#b8141e', size:34, icon:foe ? false : undefined}), roughness:0.8, side:THREE.DoubleSide}));
    const g = new THREE.Group(); mesh(CG.cyl, toon(0x9a7a4a), g, 0, -0.45, 0).scale.set(0.024, 1.6, 0.024);   // pole: from just below the fist up past the board (the raised hand's -y points up)
    const b = mesh(CG.box, m, g, 0, -0.95, 0); b.scale.set(1.0, 0.64, 0.03); b.rotation.z = Math.PI;   /* the raised hand turns the placard over: the text is set the other way up so it reads right */ g.userData.y0 = 0;
    const hand = c.wrists && c.wrists[1]; if (!hand) { g.position.set(0.28, 2.55, 0.12); c.root.add(g); return g; }
    hand.add(g); if (c.glbNpc && c.glb) adoptProp(c, g, 1); c.signArm = true; return g;
  }

  // ------------------------------------------------------------------ textures
  // the same houses with depth: windows cut into the wall, rooms behind the glass; the bay of an arcade in cut stone with a shop front in its shade
  const EIX = i => { const [w, t, f] = [[0xe8d2a8, 0xf2e6cc, 0x4a3a2a], [0xe2b89a, 0xf0e0cc, 0x5a2f22], [0xd8d4c4, 0xf2eee2, 0x2f3f5a], [0xe8c880, 0xf4e8c4, 0x2f4f3c], [0xc8d4c8, 0xeef0e6, 0x3a4a44], [0xe4b0a0, 0xf4e2d6, 0x4a2a22]][i % 6]; return ARCH.facade({style:'punched', wall:w, trim:t, frame:f, glass:0xc4d4dc, roof:0xb8907a, bay:2.9, floor:3.6, ground:4.6, margin:0.7, w:1.2, h:2.35, sill:0.42, depth:0.34, fw:0.075, nx:2, ny:3, parapet:0.9, bands:1, sills:1, tex:'stucco', tile:3}); };
  const arcade = v => KIT.geo('bc_arcade' + v, b => { const W = 4, H = 4.6, D = 0.62, P = 0.42, c = [0xd8c8a4, 0xcdbb94, 0xe4d7b8]; b.mat('stone', 0.86, 0);
    for (const s of [-1, 1]) { const x = s * (W / 2 - P / 2); b.rbox(P + 0.1, 0.34, D + 0.08, 0.02, x, 0.17, D / 2, 0xa89c84); for (let k = 0; k < 5; k++) b.rbox(P, 0.46, D, 0.015, x, 0.57 + k * 0.468, D / 2, c[k % 3]); b.rbox(P + 0.1, 0.14, D + 0.1, 0.02, x, 2.86, D / 2, c[2]); }
    const R = W / 2 - P, y0 = 2.93, sh = new THREE.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(-R, 0); sh.absarc(0, 0, R, Math.PI, 0, true); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H - y0); sh.lineTo(-W / 2, H - y0); b.ext(sh, D - 0.06, 0, y0, 0.0, 0xd2c19a, 0, 0, 0, 0.012);
    for (let k = -4; k <= 4; k++) { const a = k * 0.335; b.rbox(0.36, k ? 0.3 : 0.44, 0.1, 0.015, Math.sin(a) * (R + 0.17), y0 + Math.cos(a) * (R + (k ? 0.14 : 0.18)), D - 0.02, k % 2 ? c[1] : c[2], 0, 0, -a); } b.rbox(W, 0.16, D + 0.16, 0.02, 0, H - 0.06, D / 2 + 0.02, 0xe4d7b8); b.rbox(W, 0.08, D + 0.26, 0.02, 0, H + 0.05, D / 2 + 0.04, 0xf0e6cc);
    // in the shade: a wooden shop front, half glass, a door, a fanlight, a lit lamp hanging from the vault
    b.mat('wood', 0.5, 0); const q = [0x24463a, 0x5a2a20, 0x2a3f5c][v % 3], l = KIT ? q : q; b.box(W - 2 * P, H - 0.2, 0.05, 0, (H - 0.2) / 2, 0.01, 0x2a2018); for (const x of [-1.52, -0.42, 0.42, 1.52]) b.rbox(0.1, 2.75, 0.12, 0.012, x, 1.38, 0.08, l); b.rbox(3.14, 0.14, 0.16, 0.015, 0, 2.76, 0.08, l); b.rbox(1.02, 0.62, 0.08, 0.012, -0.97, 0.36, 0.08, l); b.rbox(1.02, 0.62, 0.08, 0.012, 0.97, 0.36, 0.08, l); b.rbox(0.74, 0.85, 0.06, 0.012, 0, 0.5, 0.06, l); b.mat('metal', 0.3, 0.85).cyl(0.02, 0.02, 0.3, 10, 0.3, 1.15, 0.12, 0xd8b050);
    b.mat('wax', 0.08, 0.4); for (const [x, w, y, h] of [[-0.97, 1.0, 1.7, 2.0], [0.97, 1.0, 1.7, 2.0], [0, 0.72, 1.85, 1.75]]) b.box(w, h, 0.02, x, y, 0.05, 0x5a6a70); b.mat('glow', 0.4, 0); for (const x of [-0.97, 0.97]) b.box(0.9, 0.05, 0.02, x, 2.6, 0.065, 0xffd890); KIT.seed(v * 7 + 2); b.mat('wax', 0.4, 0); for (const x0 of [-0.97, 0.97]) for (let i = 0; i < 9; i++) b.cyl(0.05 + KIT.rnd() * 0.04, 0.05, 0.12 + KIT.rnd() * 0.22, 10, x0 - 0.4 + (i % 5) * 0.2, 0.85 + (i > 4 ? 0.62 : 0), 0.08, [0xc84a2a, 0xe8b040, 0x3a7a5a, 0xe8e0d0, 0x7a3a5a][i % 5]);
    b.mat('metal', 0.5, 0.6); b.line([0, H - 0.25, 0.36], [0, 3.75, 0.36], 0.012, 0x1c2022, 6); b.turn([[0.02, 0.36], [0.15, 0.26], [0.13, 0.24], [0.13, 0]], 6, 0x1c2022, b.M(0, 3.4, 0.36)); b.mat('glow', 0.3, 0).cyl(0.1, 0.09, 0.22, 6, 0, 3.52, 0.36, 0xffe2a8); return b; });
  const eixBox = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(CG.box, m); o.scale.set(w, h, d); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; o.userData.keep = o.userData.shear = 1; scene.add(o); E.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2); };
  const arcadeRow = (x, z, n, ry) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * 4; KIT.put(arcade(i % 3), scene, x + Math.cos(ry) * o, 0, z - Math.sin(ry) * o, ry); } };
  function facade(i) { // Eixample / Ciutat Vella fronts: stucco colours, tall shuttered windows, wrought-iron balconies, shop floor
    const pal = [['#e8d2a8', '#b8905a'], ['#e2b89a', '#a8684a'], ['#d8d4c4', '#8a8676'], ['#e8c880', '#b08a3a'], ['#c8d4c8', '#7a9080'], ['#e4b0a0', '#a05a4a']][i % 6];
    return tex('fac' + i, 512, 512, (g, w, h) => { g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.07, 1);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 30 + c * 128, y = 22 + r * 100;
        g.fillStyle = pal[1]; g.fillRect(x - 8, y - 8, 84, 84); g.fillStyle = '#f4efe2'; g.fillRect(x - 4, y - 4, 76, 78);
        g.drawImage(getTex('window').image, x, y, 68, 72);
        if ((r * 3 + c + i) % 4 !== 0) { g.fillStyle = ['#3a5a4a', '#5a3a2a', '#2a3a5a'][i % 3]; g.fillRect(x, y, 16, 72); g.fillRect(x + 52, y, 16, 72); for (let k = 4; k < 72; k += 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + k, 16, 1.5); g.fillRect(x + 52, y + k, 16, 1.5); } }
        g.fillStyle = '#1c1c1c'; g.fillRect(x - 16, y + 50, 100, 3); g.fillRect(x - 16, y + 76, 100, 4); for (let k = 0; k <= 100; k += 7) g.fillRect(x - 16 + k, y + 50, 1.6, 28);
        if ((r + c + i) % 5 === 0) { g.save(); g.translate(x - 8, y + 54); g.beginPath(); g.moveTo(0, 1); for (let k = 0; k <= 84; k += 6) g.lineTo(k, 1 + Math.sin(k * 0.2) * 1.2); for (let k = 84; k >= 0; k -= 6) g.lineTo(k, 22 + Math.sin(k * 0.2 + 1) * 1.2); g.closePath(); g.fillStyle = '#fffdf2'; g.fill(); g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 10; k < 84; k += 14) g.fillRect(k, 2, 3, 19);
          SIGNART.icon(g, 'house', 11, 11.5, 8.5); SIGNART.text(g, 'VIVIENDA', 50, 7.5, 60, 9, {color:'#b8141e', shadow:false}); SIGNART.text(g, 'DIGNA', 50, 16.5, 60, 9, {color:'#b8141e', shadow:false}); g.restore(); } }
      for (let r = 1; r < 4; r++) { g.fillStyle = pal[1]; g.fillRect(0, r * 100 + 8, w, 5); }
      g.fillStyle = pal[1]; g.fillRect(0, 0, w, 10); g.fillStyle = '#3a3632'; g.fillRect(0, 412, w, 100); // shop floor band (drawn over by the shops)
    });
  }
  const SHOPN = ['FARMÀCIA', 'FORN DE PA', 'TAPAS · BAR', 'LLIBRERIA', 'GELATS', 'SOUVENIRS', 'CAFÈ', 'FRUITERIA', 'XURRERIA', 'FLORS', 'PERRUQUERIA', 'BODEGA', 'CERÀMICA', 'ESTANC'];
  function shopTex(n) { return tex('shop' + n, 256, 128, (g, w, h) => { const col = ['#7a1c1c', '#1d4a3a', '#1d3f7a', '#8a5a1a', '#3a3a3a'][n.length % 5];
    g.fillStyle = '#2a2622'; g.fillRect(0, 0, w, h); g.fillStyle = col; g.fillRect(0, 0, w, 34); g.fillStyle = '#f4e8c8'; g.font = 'bold 20px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, 18);
    const gl = g.createLinearGradient(0, 40, 0, h); gl.addColorStop(0, '#9ab4c4'); gl.addColorStop(1, '#2a3640'); g.fillStyle = gl; g.fillRect(10, 42, 150, 80); g.fillRect(176, 42, 70, 86);
    for (let k = 0; k < 12; k++) { g.fillStyle = pick(['#e06010', '#f2c400', '#c8203a', '#f4f0e6', '#2a7a4a']); g.fillRect(16 + k * 12, 92 + (k % 3) * 6, 9, 14); }
    g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.moveTo(20, 122); g.lineTo(60, 42); g.lineTo(80, 42); g.lineTo(40, 122); g.fill(); if (n.length % 3 === 0) { g.fillStyle = '#fffdf2'; g.fillRect(180, 60, 62, 26); g.fillStyle = '#b8141e'; g.font = 'bold 10px Arial'; g.fillText('TANCAT', 211, 70); g.fillText('VAGA 11-N', 211, 81); } }); }
  const paveT = () => tex('rambla', 256, 256, (g, w, h) => { g.fillStyle = '#b8b2a6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.strokeStyle = y % 12 ? '#8e8a82' : '#d8d2c6'; g.lineWidth = 3; g.beginPath(); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x / w * Math.PI * 4) * 5); g.stroke(); } noiseOverlay(g, w, h, 0.08, 1); });
  const tileT = () => tex('panot', 128, 128, (g, w, h) => { g.fillStyle = '#9a968e'; g.fillRect(0, 0, w, h); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const cx = x * 64 + 32, cy = y * 64 + 32; g.strokeStyle = '#6e6a62'; g.lineWidth = 2; g.strokeRect(x * 64 + 1, y * 64 + 1, 62, 62); g.fillStyle = '#7e7a72'; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.78; g.beginPath(); g.arc(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15, 10, 0, 7); g.fill(); } g.beginPath(); g.arc(cx, cy, 6, 0, 7); g.fill(); } }); // the "flor de Barcelona" pavement tile

  // ------------------------------------------------------------------ props
  function plane_tree(x, z, G) { const g = VEG.tree({h:rand(9.5, 12), kind:'tall', r:rand(2.8, 3.3), tr:0.3, color:0xb4d49c, bark:VEG.bark(0xe0d8c4, 'planebark')}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; G.add(g); // London planes with mottled bark
    const gr = mesh(CG.cyl, surf('dirt', 1, 1, {color:0x8a7050}), G, x, 0.026, z); gr.scale.set(0.98, 0.03, 0.98); const kr = mesh(new THREE.TorusGeometry(1, 0.035, 6, 28), toon(0x6e665a, {roughness:0.8}), G, x, 0.045, z); kr.rotation.x = Math.PI / 2; E.circle(x, z, 0.35); }
  function orangeTree(x, z, G) { const g = VEG.tree({h:3.9, r:1.35, tr:0.12, limbs:2, sprigs:12, color:0x8fbf7a, fruit:[0xff8a10, 0xff9a20], dotN:16}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; G.add(g);
    OBJ.put(G, OBJ.pot(0xb4603a, 0.56, 0.62), x, 0, z); for (let k = 0; k < 5; k++) OBJ.put(G, OBJ.cover(k % 4), x + Math.cos(k * 1.26) * 0.28, 0.52, z + Math.sin(k * 1.26) * 0.28, k, 0.75); E.circle(x, z, 0.6, 0.6); }
  function kiosk(x, z, G, flowers) { // flower stall / newspaper kiosk: you can jump on the crates beside it and then on the roof
    OBJ.put(G, flowers ? OBJ.kiosk('flowers', pick([0x1f4a3c, 0x2a4a5a]), pick([0xc8283a, 0x2f8a4a])) : OBJ.kiosk('press', pick([0x1f4a3c, 0x33383c]), 0xd8a020), x, 0, z);
    E.box(x - 1.3, x + 1.3, z - 1.0, z + 1.0, 2.77); if (flowers) E.box(x - 1.3, x + 1.3, z + 1.0, z + 1.9, 0.5);
    for (const [dz, n] of [[-1.5, 2], [-2.4, 1]]) { for (let k = 0; k < n; k++) for (const s of [-1, 1]) OBJ.put(G, OBJ.crate(0.46, 0.44, 0.88, k ? 0xb88a54 : 0xa87a48), x + s * 0.235 + rand(-0.01, 0.01), k * 0.45, z + dz, rand(-0.03, 0.03)); E.box(x - 0.45, x + 0.45, z + dz - 0.45, z + dz + 0.45, n * 0.45); } }
  function lamp(x, z, G) { OBJ.put(G, OBJ.lampGlobes(), x, 0, z); E.circle(x, z, 0.16); }

  // ------------------------------------------------------------------ the Rambla houses in depth: a real stucco front layer with reveals over a rusticated stone ground floor;
  // balconeras with dark rooms, curtains, glazed doors, louvred shutters or slatted roll blinds, stone balconies on corbels with wrought-iron railings, mouldings,
  // string courses, a crowning cornice and balustrade; on the ground floor modernista shopfronts with a sales room and the goods of each trade, and the portal
  const FT = 0.32, SD = 2.6, GFH = 4.6, FLH = 3.05, OT = 3.5; // wall thickness, depth of the shops, ground-floor height, floor height, top of the shop openings
  let BG = null;
  const bg = () => BG || (BG = {
    glass:stdMat({color:0xb0c8d6, roughness:0.04, metalness:0.5, transparent:true, opacity:0.28, depthWrite:false}),
    room:toon(0x17120e, {roughness:1}), iron:toon(0x151515, {roughness:0.45, metalness:0.5}), stone:toon(0xe6dcc6, {roughness:0.85}), stone2:toon(0xd2c6ac, {roughness:0.9}),
    brass:toon(0xc8a040, {metalness:0.8, roughness:0.3}), marble:toon(0xece8e0, {roughness:0.25}), mirror:toon(0x9aa8b0, {metalness:0.9, roughness:0.08}), steel:toon(0xc0c4c8, {metalness:0.8, roughness:0.3}),
    lamp:toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.8}),
    paint:stdMat({color:0xffffff, roughness:0.6}), cloth:stdMat({color:0xffffff, roughness:0.95}), goods:stdMat({color:0xffffff, roughness:0.6}), // always tinted
    slat:stdMat({color:0xffffff, roughness:0.75, map:canvasTex(32, 64, (g, w, h) => { for (let y = 0; y < h; y += 4) { g.fillStyle = '#ffffff'; g.fillRect(0, y, w, 3); g.fillStyle = '#7a7a7a'; g.fillRect(0, y + 3, w, 1); } })}), // always tinted
    sph:new THREE.SphereGeometry(1, 8, 6), cyl:new THREE.CylinderGeometry(1, 1, 1, 10), cone:new THREE.ConeGeometry(1, 1, 8), arc:new THREE.TorusGeometry(1, 0.42, 5, 9, Math.PI * 1.15),
    ring:new THREE.TorusGeometry(1, 0.2, 4, 12), pl:new THREE.PlaneGeometry(1, 1),
    bal:new THREE.LatheGeometry([[0.5, 0], [0.5, 0.08], [0.3, 0.12], [0.42, 0.42], [0.22, 0.75], [0.32, 0.85], [0.5, 0.9], [0.5, 1]].map(p => new THREE.Vector2(p[0], p[1])), 8), // stone baluster
  });
  const stuccoT = () => tex('stucco', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 1); noiseOverlay(g, w, h, 0.04, 6); });
  const baseT = () => tex('rustic', 128, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.07, 1); for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, y + 3, w, 1); } for (let y = 0; y < h; y += 32) { const x = (y / 32 % 2) * 64 + 20; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x, y, 2, 32); } });
  const WALLC = [0xe8d2a8, 0xe2b89a, 0xd8d4c4, 0xe8c880, 0xc8d4c8, 0xe4b0a0, 0xf0e2c8, 0xd8c0a8];
  const PAINT = [0x2f5a3a, 0x5a3a24, 0x2a3a5a, 0x3a5a4a, 0x6a2a22, 0xf2efe6];
  const bx = (par, m, px, py, pz, sx, sy, sz, tint, geo = CG.box) => { const b = new THREE.Mesh(geo, m); b.position.set(px, py, pz); b.scale.set(sx, sy, sz); b.castShadow = false; b.receiveShadow = true; if (tint !== undefined) b.userData.tint = tint; par.add(b); return b; };
  const leaf = (par, hx, hy, hz, th, lw, lh, col) => { // a louvred shutter leaf (persiana de llibret) hinged at (hx, hz), turned th about y
    const L = new THREE.Group(), P = bg().paint; L.position.set(hx, hy, hz); L.rotation.y = th; par.add(L);
    bx(L, P, 0.025, 0, 0, 0.05, lh, 0.035, col); bx(L, P, lw - 0.025, 0, 0, 0.05, lh, 0.035, col); for (const y of [-lh / 2 + 0.035, lh / 2 - 0.035, -lh * 0.15]) bx(L, P, lw / 2, y, 0, lw - 0.06, 0.07, 0.036, col);
    for (let y = -lh / 2 + 0.1; y < lh / 2 - 0.07; y += 0.075) { if (Math.abs(y + lh * 0.15) < 0.05) continue; bx(L, P, lw / 2, y, 0, lw - 0.08, 0.012, 0.062, col).rotation.x = -0.62; } return L; };
  const casement = (par, cx, cy, ww, hh, zg, col, bars = 3) => { const P = bg().paint, y0 = cy - hh / 2, ty = cy + hh / 2 - 0.34;
    for (const s of [-1, 1]) bx(par, P, cx + s * (ww / 2 - 0.035), cy, zg, 0.07, hh, 0.07, col); bx(par, P, cx, cy + hh / 2 - 0.035, zg, ww, 0.07, 0.07, col); bx(par, P, cx, y0 + 0.04, zg, ww, 0.08, 0.075, col);
    bx(par, P, cx, ty, zg + 0.005, ww, 0.065, 0.08, col); bx(par, P, cx, (y0 + ty) / 2, zg + 0.008, 0.065, ty - y0, 0.075, col);
    for (let i = 1; i <= bars; i++) bx(par, P, cx, y0 + 0.45 + (ty - y0 - 0.45) * i / (bars + 1), zg, ww - 0.1, 0.026, 0.045, col);
    for (const s of [-1, 1]) bx(par, P, cx + s * ww / 4, y0 + 0.24, zg + 0.012, ww / 2 - 0.12, 0.34, 0.04, col); // kick panels
    bx(par, P, cx, (ty + cy + hh / 2) / 2, zg, 0.03, 0.28, 0.045, col); bx(par, bg().glass, cx, cy, zg - 0.012, ww - 0.06, hh - 0.06, 0.008); };
  const roomBack = (par, cx, cy, ww, hh, zb) => { const A = bg(); bx(par, A.room, cx, cy, zb, ww + 0.02, hh + 0.02, 0.02); const r = Math.random();
    if (r < 0.6) { const c = pick([0xf4ecd8, 0xe8dcb8, 0xf2f0ea, 0xd8c8a8, 0xc8203a, 0x7a9ab8, 0xe0a040]), cw = ww * rand(0.2, 0.34); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bx(par, A.cloth, cx + s * (ww / 2 - cw / 2) + (k - 1) * cw / 3, cy - 0.02, zb + 0.05 + (k % 2) * 0.025, cw / 3 + 0.01, hh * 0.96, 0.02, c);
      if (Math.random() < 0.6) bx(par, A.cloth, cx, cy, zb + 0.03, ww, hh * 0.96, 0.01, 0xf6f2e8); } // a sheer behind the drawn curtains
    else if (r < 0.85) { const k = hh * rand(0.25, 0.7); bx(par, A.cloth, cx, cy + hh / 2 - k / 2, zb + 0.07, ww, k, 0.015, pick([0xf2ead8, 0xe8d8a8, 0xd8d0c0])); } };
  const railX = (par, x0, x1, y, z, hg) => { const I = bg().iron, cx = (x0 + x1) / 2, L = x1 - x0; bx(par, I, cx, y + hg, z, L + 0.04, 0.045, 0.06); bx(par, I, cx, y + 0.06, z, L, 0.03, 0.035); bx(par, I, cx, y + hg - 0.16, z, L, 0.025, 0.03);
    for (let k = x0; k <= x1 + 1e-3; k += L / Math.max(1, Math.round(L / 0.11))) bx(par, I, k, y + hg / 2, z, 0.018, hg - 0.02, 0.018); for (let k = x0 + 0.2; k < x1 - 0.1; k += 0.4) bx(par, I, k, y + hg - 0.08, z, 0.055, 0.055, 0.012, undefined, bg().ring); };
  const railZ = (par, x, z0, z1, y, hg) => { const I = bg().iron, cz = (z0 + z1) / 2, L = z1 - z0; bx(par, I, x, y + hg, cz, 0.06, 0.045, L + 0.04); bx(par, I, x, y + 0.06, cz, 0.035, 0.03, L);
    for (let k = z0; k <= z1 + 1e-3; k += L / Math.max(1, Math.round(L / 0.11))) bx(par, I, x, y + hg / 2, k, 0.018, hg - 0.02, 0.018); };
  const balcony = (par, cx, y, bw, bd, corbels) => { const S = bg().stone; // a stone slab with a moulded lip on corbels, and its railing
    bx(par, S, cx, y - 0.07, bd / 2, bw, 0.14, bd); bx(par, S, cx, y - 0.17, bd / 2 - 0.02, bw - 0.08, 0.06, bd - 0.06); bx(par, S, cx, y - 0.005, bd - 0.01, bw + 0.04, 0.03, 0.04);
    for (let i = 0; i < corbels; i++) { const x = cx - bw / 2 + 0.2 + (bw - 0.4) * i / Math.max(1, corbels - 1); bx(par, S, x, y - 0.32, 0.12, 0.14, 0.3, 0.24); bx(par, S, x, y - 0.22, Math.min(0.32, bd * 0.55), 0.14, 0.1, Math.min(0.5, bd * 0.9)); }
    railX(par, cx - bw / 2 + 0.05, cx + bw / 2 - 0.05, y, bd - 0.05, 0.98); for (const s of [-1, 1]) railZ(par, cx + s * (bw / 2 - 0.05), 0.06, bd - 0.05, y, 0.98); };
  const SHOPCOL = {'FARMÀCIA':0x1d6a3a, 'FORN DE PA':0x7a1c1c, 'TAPAS · BAR':0x1d4a3a, 'LLIBRERIA':0x1d3f7a, 'GELATS':0x2a8ab0, 'SOUVENIRS':0xc8203a, 'CAFÈ':0x3a2416, 'FRUITERIA':0x2f8a4a, 'XURRERIA':0xc86a10, 'FLORS':0x8a3a6a, 'PERRUQUERIA':0x2a2a2a, 'BODEGA':0x5a1c22, 'CERÀMICA':0x1d4f9f, 'ESTANC':0x8a5a1a};
  function bcnShop(S, ka, name, notice) { // in the side group: x = a along the street, z = outward; the shop spans ka ± 1.8, the room goes back to -SD
    const A = bg(), P = A.paint, T = A.goods, fc = SHOPCOL[name] || 0x3a3a3a, RW = 3.6, zR = -FT, zB = -SD, dep = zR - zB, zM = (zR + zB) / 2;
    const K = (x, y, z, sx, sy, sz, c, geo, rx = 0, ry = 0, rz = 0) => { const m = bx(S, T, ka + x, y, z, sx, sy, sz, c, geo); if (rx || ry || rz) m.rotation.set(rx, ry, rz); return m; };
    const Q = (m, x, y, z, sx, sy, sz, tint, geo) => bx(S, m, ka + x, y, z, sx, sy, sz, tint, geo);
    const cyl = (x, y, z, r, hg, c) => K(x, y + hg / 2, z, r, hg, r, c, A.cyl), ball = (x, y, z, r, c, k = 1) => K(x, y + r * k, z, r, r * k, r, c, A.sph);
    const bottle = (x, y, z, c, s = 1) => { cyl(x, y, z, 0.034 * s, 0.19 * s, c); K(x, y + 0.205 * s, z, 0.03 * s, 0.03 * s, 0.03 * s, c, A.sph); cyl(x, y + 0.21 * s, z, 0.012 * s, 0.08 * s, c); };
    const pack = (x, y, z, c, c2, sx = 0.085, sy = 0.15, sz = 0.06) => { K(x, y + sy / 2, z, sx, sy, sz, c); K(x, y + sy * 0.6, z + sz / 2 + 0.002, sx + 0.002, sy * 0.25, 0.003, c2); };
    const fill = (x0, x1, y, z, step, fn) => { for (let x = x0 + step / 2; x < x1 - step * 0.3; x += step * rand(0.95, 1.12)) fn(x, y + 0.016, z); };
    const unit = (x0, x1, zc, dd, ys, col) => { const tp = ys[ys.length - 1] + 0.1, n = Math.max(1, Math.round((x1 - x0) / 1.2)); for (let i = 0; i <= n; i++) Q(P, x0 + (x1 - x0) * i / n, tp / 2, zc, 0.04, tp, dd, col);
      for (const y of ys) Q(P, (x0 + x1) / 2, y, zc, x1 - x0 + 0.04, 0.03, dd, col); Q(P, (x0 + x1) / 2, tp + 0.03, zc + 0.02, x1 - x0 + 0.12, 0.06, dd + 0.06, col); };
    const counter = (x0, x1, zc, dd, hg, col, topM = A.marble) => { Q(P, (x0 + x1) / 2, hg / 2, zc, x1 - x0, hg, dd, col); Q(P, (x0 + x1) / 2, hg / 2, zc + dd / 2 + 0.012, x1 - x0 - 0.12, hg - 0.2, 0.02, col); Q(topM, (x0 + x1) / 2, hg + 0.02, zc, x1 - x0 + 0.06, 0.04, dd + 0.06); return hg + 0.04; };
    const vitrine = (x0, x1, zc, dd, y, hg) => { Q(A.glass, (x0 + x1) / 2, y + hg / 2, zc, x1 - x0, hg, dd); for (const s of [-1, 1]) Q(A.brass, (x0 + x1) / 2, y + hg, zc + s * dd / 2, x1 - x0, 0.015, 0.015); };
    const crate = (x, y, z, c, kind, tilt = 0) => { const Cg = new THREE.Group(); Cg.position.set(ka + x, y, z); Cg.rotation.x = tilt; S.add(Cg);
      for (const [px, pz, sx, sz] of [[0, -0.15, 0.46, 0.02], [0, 0.15, 0.46, 0.02], [-0.22, 0, 0.02, 0.3], [0.22, 0, 0.02, 0.3]]) bx(Cg, P, px, 0.07, pz, sx, 0.14, sz, 0xb08850); bx(Cg, P, 0, 0.01, 0, 0.44, 0.02, 0.3, 0x9a7444);
      const r = kind === 'big' ? 0.07 : kind === 'leaf' ? 0.085 : 0.042; for (let i = -0.2 + r; i < 0.2; i += r * 1.9) for (let j = -0.14 + r; j < 0.14; j += r * 1.9) bx(Cg, T, i + rand(-0.008, 0.008), 0.1 + r * 0.8 + rand(0, 0.03), j, r, r * (kind === 'leaf' ? 0.75 : 0.95), r, c, A.sph); };
    const books = (x0, x1, y, z, dd = 0.17) => { for (let x = x0; x < x1 - 0.03;) { const t = rand(0.025, 0.06), hb = rand(0.18, 0.3); K(x + t / 2, y + 0.015 + hb / 2, z, t, hb, dd, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0x5a3a22, 0xe8e0d0, 0x3a3a3a, 0x7a3fa0, 0xc8603a, 0x2a6a8a])); x += t + 0.003; } };
    const PAL = [0xc8203a, 0xf2c400, 0x1d5fb0, 0x2f8a4a, 0xe86a10, 0xf2f2f2, 0x7a3fa0, 0x2aa0c8];
    // the room
    Q(P, 0, -0.01, zM, RW, 0.03, dep, pick([0xb8a890, 0x8a5a3a, 0xd8d0c0])); for (let x = -RW / 2 + 0.3; x < RW / 2; x += 0.6) Q(P, x, 0.006, zM, 0.012, 0.006, dep, 0x5a4a3a); // floor with joints
    Q(A.stone, 0, OT + 0.02, zM, RW, 0.04, dep); for (const s of [-1, 1]) Q(P, s * (RW / 2 + 0.02), OT / 2, zM, 0.04, OT, dep, 0xe8dcc4);
    Q(P, 0, OT / 2, zB + 0.01, RW, OT, 0.02, pick([0xe8dcc4, 0xf2e8d0, 0xd8c8b0])); Q(P, 0, 0.45, zB + 0.025, RW, 0.9, 0.01, fc);
    for (const x of [-0.9, 0.9]) { Q(A.iron, x, OT - 0.15, zM, 0.012, 0.3, 0.012); Q(A.lamp, x, OT - 0.36, zM, 0.13, 0.11, 0.13, undefined, A.sph); }
    // the modernista shopfront in the reveal: posts, transom lights, bulkhead with a panel, display glass, glazed door with kick panel and brass pull, a step
    const zF = -0.16, ty = OT - 0.42, by = 0.55, dcx = 1.15, dw = 1.0;
    for (const x of [-1.76, 0.62, 1.76]) Q(P, x, OT / 2, zF, 0.08, OT, 0.12, fc);
    Q(P, 0, ty, zF, RW, 0.08, 0.13, fc); Q(P, 0, OT - 0.03, zF, RW, 0.06, 0.12, fc); Q(A.glass, 0, (ty + OT) / 2, zF, RW - 0.1, OT - ty - 0.06, 0.01);
    for (const x of [-1.15, -0.55, 0.05]) Q(P, x, (ty + OT) / 2, zF, 0.03, OT - ty, 0.05, fc);
    Q(P, -0.57, by / 2, zF + 0.01, 2.38, by, 0.12, fc); Q(P, -0.57, by / 2, zF + 0.075, 2.0, by * 0.55, 0.025, fc); Q(A.marble, -0.57, by + 0.015, zF + 0.02, 2.42, 0.03, 0.2); Q(A.glass, -0.57, (by + ty) / 2, zF, 2.34, ty - by - 0.04, 0.012);
    { const zd = zF - 0.05; for (const s of [-1, 1]) Q(P, dcx + s * (dw / 2 - 0.045), ty / 2, zd, 0.09, ty, 0.06, fc); Q(P, dcx, ty - 0.06, zd, dw, 0.09, 0.06, fc);
      Q(P, dcx, 0.24, zd, dw - 0.1, 0.46, 0.06, fc); Q(A.glass, dcx, (0.47 + ty - 0.1) / 2, zd, dw - 0.16, ty - 0.57, 0.01); Q(A.brass, dcx - dw / 2 + 0.17, 1.05, zd + 0.05, 0.03, 0.42, 0.03); }
    Q(A.stone2, 0, 0.02, -FT / 2, RW, 0.04, FT);
    if (notice) { const pm = TX.vaga || (TX.vaga = stdMat({map:textTex(['TANCAT', 'VAGA 11-N'], {w:128, h:112, bg:'#fffdf2', color:'#b8141e', size:34}), roughness:0.9})); Q(pm, -0.2, 1.7, zF + 0.02, 0.5, 0.44, 1, undefined, A.pl); }
    // what each trade shows: shelves at the back, a counter, and a display stand behind the glass
    const zS = zB + 0.22, Y = [0.1, 0.56, 1.0, 1.44, 1.88, 2.32], py = by + 0.02, pz = zF - 0.42, plat = !['TAPAS · BAR', 'CAFÈ', 'PERRUQUERIA'].includes(name);
    if (plat) Q(P, -0.57, by - 0.005, pz, 2.34, 0.05, 0.58, fc);
    const G2 = {
      'FARMÀCIA'() { unit(-1.75, 1.75, zS, 0.3, Y.slice(0, 5), 0xf2efe6); for (const y of Y.slice(1, 5)) fill(-1.75, 1.75, y, zS, 0.07, (x, yy, z) => Math.random() < 0.7 ? pack(x, yy, z, 0xf6f6f2, pick([0x1ab060, 0x1d5fb0, 0xc8203a, 0xe86a10]), 0.06, rand(0.1, 0.16), 0.1) : bottle(x, yy, z, 0x8a4a10, 0.7));
        K(0, 2.95, zB + 0.04, 0.4, 0.12, 0.03, 0x1ab060); K(0, 2.95, zB + 0.04, 0.12, 0.4, 0.031, 0x1ab060); const ct = counter(-1.7, 0.4, -1.55, 0.5, 0.95, 0xf2efe6); vitrine(-1.65, 0.35, -1.5, 0.36, ct, 0.24);
        if (plat) { for (let r = 0; r < 3; r++) fill(-1.7 + r * 0.08, -0.4 - r * 0.08, py, pz, 0.12, (x, y) => pack(x, y + r * 0.13, pz, 0xf6f6f2, pick([0x1ab060, 0x2aa0c8, 0xf28aa0]), 0.1, 0.13, 0.08)); for (const [x, c] of [[-0.2, 0x8a4a10], [0.2, 0x1d5fb0]]) { cyl(x, py, pz, 0.09, 0.3, c); ball(x, py + 0.3, pz, 0.06, 0xc8a040); } } },
      'FORN DE PA'() { unit(-1.75, 1.75, zS, 0.38, [0.1, 0.62, 1.12, 1.62, 2.1], 0xc89a5a); for (const y of [0.62, 1.12, 1.62]) fill(-1.75, 1.75, y, zS, 0.44, (x, yy, z) => { K(x, yy + 0.05, z, 0.4, 0.1, 0.32, 0xb08040); for (let k = -1; k <= 1; k++) K(x + k * 0.12, yy + 0.12, z, 0.07, 0.055, 0.13, pick([0xc8883a, 0xb8762a, 0xd8a050]), A.sph, 0, rand(-0.3, 0.3)); });
        fill(-1.75, 1.75, 2.1, zS, 0.12, (x, y, z) => K(x, y + 0.14, z, 0.035, 0.3, 0.035, 0xd0a050, A.cyl, rand(-0.2, 0.2), 0, rand(-0.25, 0.25)));
        const ct = counter(-1.7, 0.4, -1.55, 0.55, 0.85, 0xf2efe6); vitrine(-1.65, 0.35, -1.55, 0.45, ct, 0.3); for (let x = -1.55; x < 0.3; x += 0.09) for (const z of [-1.65, -1.45]) Math.random() < 0.5 ? K(x, ct + 0.03, z, 0.04, 0.04, 0.04, 0xd89a40, A.arc, -Math.PI / 2, 0, rand(0, 3)) : (ball(x, ct, z, 0.035, 0xd8a050, 0.6), ball(x, ct + 0.035, z, 0.013, pick([0xc8203a, 0xf2c400])));
        if (plat) { for (const [x, c] of [[-1.4, 0xf2ead8], [-0.8, 0x5a2a1a]]) { cyl(x, py, pz, 0.03, 0.16, 0xf2f2f2); cyl(x, py + 0.16, pz, 0.17, 0.012, 0xf2f2f2); cyl(x, py + 0.17, pz, 0.14, 0.12, c); for (let a = 0; a < 6.2; a += 0.9) ball(x + Math.cos(a) * 0.1, py + 0.29, pz + Math.sin(a) * 0.1, 0.016, 0xc8203a); }
          K(-0.1, py + 0.02, pz, 0.7, 0.02, 0.42, 0xd8c090); for (let x = -0.4; x < 0.22; x += 0.12) K(x, py + 0.06, pz + rand(-0.1, 0.1), 0.05, 0.035, 0.22, 0xd8a050, A.sph); } }, // coca and croissants
      'TAPAS · BAR'() { bx(S, A.mirror, ka, 1.75, zB + 0.04, 3.0, 1.0, 0.02); unit(-1.6, 1.6, zS, 0.28, [1.15, 1.55, 1.95, 2.35], 0x3a2214); for (const y of [1.15, 1.55, 1.95]) fill(-1.6, 1.6, y, zS, 0.085, (x, yy, z) => bottle(x, yy, z, pick([0x2a3a1a, 0x3a0a14, 0xc8a040, 0xe8e0d0, 0xc84010])));
        const ct = counter(-1.75, 0.5, -1.4, 0.55, 1.05, 0x3a2214); for (let x = -1.6; x < 0.4; x += 0.32) { cyl(x, ct, -1.4, 0.09, 0.015, 0xf4f0e6); for (let k = 0; k < 4; k++) ball(x + rand(-0.04, 0.04), ct + 0.015, -1.4 + rand(-0.04, 0.04), 0.025, pick([0xc8601a, 0xe8c040, 0x5a8a2a, 0x8a2a1a, 0xf2e8c0]), 0.6); }
        Q(A.iron, -0.6, OT - 0.25, -0.75, 2.2, 0.03, 0.03); for (let x = -1.5; x < 0.4; x += 0.38) { K(x, OT - 0.75, -0.75, 0.11, 0.38, 0.09, 0x6a1a14, A.sph); K(x, OT - 0.44, -0.75, 0.02, 0.1, 0.02, 0x3a2a1a, A.cyl); } // jamones
        for (const x of [-1.2, -0.2]) { cyl(x, 0, -0.75, 0.24, 0.85, 0x6a3a1a); for (const y of [0.12, 0.72]) cyl(x, y, -0.75, 0.245, 0.03, 0x3a3a3a); cyl(x, 0.85, -0.75, 0.3, 0.04, 0x5a3218); } },
      'LLIBRERIA'() { unit(-1.75, 1.75, zS, 0.3, Y, 0x4a2a1a); for (const y of Y.slice(0, 5)) books(-1.73, 1.73, y, zS); Q(P, -0.6, 0.4, -1.3, 1.1, 0.04, 0.55, 0x5a3a22); for (const s of [-1, 1]) Q(P, -0.6 + s * 0.5, 0.19, -1.3, 0.05, 0.38, 0.5, 0x5a3a22);
        for (let x = -1.05; x < -0.15; x += 0.22) { let y = 0.42; for (let k = 0, n = 2 + (Math.random() * 4 | 0); k < n; k++) { const hb = rand(0.025, 0.045); K(x, y + hb / 2, -1.3, 0.17, hb, 0.24, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xe8e0d0]), undefined, 0, rand(-0.15, 0.15)); y += hb; } }
        if (plat) for (let x = -1.6; x < 0.5; x += 0.3) { K(x, py + 0.13, pz - 0.08, 0.21, 0.29, 0.03, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xc8603a, 0x2a6a8a]), undefined, -0.25); K(x, py + 0.04, pz, 0.04, 0.08, 0.04, 0x4a2a1a); } },
      'GELATS'() { const ct = counter(-1.75, 0.45, -1.35, 0.75, 0.9, 0xf2f2f0); Q(A.glass, -0.65, ct + 0.15, -1.55, 2.2, 0.3, 0.35); Q(A.glass, -0.65, ct + 0.12, -1.18, 2.2, 0.26, 0.02).rotation.x = -0.4;
        for (let x = -1.6; x < 0.35; x += 0.24) for (const z of [-1.5, -1.25]) { const c = pick([0xf6e8c8, 0x6a3a1a, 0xf2a8c0, 0x9ad070, 0xf2d040, 0xc8203a, 0xf4f4f0, 0x8a5a2a]); K(x, ct - 0.02, z, 0.21, 0.06, 0.2, 0xc0c4c8); K(x, ct + 0.03, z, 0.1, 0.05, 0.09, c, A.sph); }
        unit(-1.75, 1.75, zS, 0.3, [1.2, 1.6, 2.0], 0x2a8ab0); fill(-1.75, 1.75, 1.2, zS, 0.1, (x, y, z) => K(x, y + 0.12, z, 0.035, 0.24, 0.035, 0xd8a050, A.cone, Math.PI));
        if (plat) { for (let x = -1.6; x < 0.4; x += 0.35) { K(x, py + 0.12, pz, 0.05, 0.24, 0.05, 0xd8a050, A.cone, Math.PI); ball(x, py + 0.24, pz, 0.07, pick([0xf2a8c0, 0x9ad070, 0x6a3a1a, 0xf6e8c8])); ball(x, py + 0.33, pz, 0.06, pick([0xf2d040, 0xc8203a, 0xf4f4f0])); } } },
      'SOUVENIRS'() { for (const z of [-1.0, -1.8]) { Q(A.steel, -0.5, 1.6, z, 2.4, 0.02, 0.02); for (let x = -1.6; x < 0.6; x += 0.2) K(x, 1.2, z, 0.18, 0.62, 0.04, pick([0xc8203a, 0x1d3f7a, 0xf2c400, 0xf4f4f0, 0x1a1a1a, 0x2a6aa8])); }
        unit(-1.75, 1.75, zS, 0.28, [0.6, 1.1, 1.6, 2.1], 0xf2efe6); for (const y of [0.6, 1.1]) fill(-1.75, 1.75, y, zS, 0.12, (x, yy, z) => { cyl(x, yy, z, 0.04, 0.1, pick([0xf4f4f0, 0xc8203a, 0x1d3f7a])); });
        for (const y of [1.6, 2.1]) fill(-1.75, 1.75, y, zS, 0.16, (x, yy, z) => { for (let k = 0; k < 7; k++) K(x, yy + 0.04 + k * 0.05, z + 0.12, 0.13, 0.025, 0.01, k % 2 ? 0x1d3f7a : 0xa81c30); }); // blaugrana scarves
        if (plat) { for (let x = -1.6; x < 0.5; x += 0.28) { K(x, py + 0.12, pz, 0.1, 0.24, 0.1, pick([0xd8c09a, 0xc8a070]), A.cone); K(x, py + 0.3, pz, 0.02, 0.12, 0.02, 0xd8c09a, A.cyl); } for (let k = 0; k < 4; k++) K(-1.0 + k * 0.4, py + 0.4, pz + 0.18, 0.16, 0.16, 0.16, pick([0xc8203a, 0xf2c400, 0x1d5fb0]), A.arc, 0, 0, Math.PI / 2); } },
      'CAFÈ'() { const ct = counter(-1.75, 0.3, -1.85, 0.5, 1.0, 0x3a2416); K(-0.4, ct + 0.2, -1.95, 0.5, 0.38, 0.3, 0xc0c4c8); K(-0.4, ct + 0.44, -1.95, 0.14, 0.12, 0.14, 0xc8a040, A.sph); for (let k = 0; k < 4; k++) cyl(-1.5 + k * 0.14, ct, -1.72, 0.035, 0.05, 0xf2f2f2);
        unit(-1.75, 1.75, zS, 0.26, [1.3, 1.7, 2.1], 0x3a2416); for (const y of [1.3, 1.7]) fill(-1.75, 1.75, y, zS, 0.1, (x, yy, z) => Math.random() < 0.5 ? pack(x, yy, z, pick([0x5a3a1a, 0xc8203a, 0xf2e8c8]), 0xf2c400) : cyl(x, yy, z, 0.04, 0.09, 0xf2f2f2));
        const table = (x, z) => { cyl(x, 0, z, 0.12, 0.03, 0x1a1a1a); cyl(x, 0.03, z, 0.025, 0.7, 0x1a1a1a); cyl(x, 0.73, z, 0.3, 0.03, 0xece8e0); cyl(x + 0.1, 0.76, z, 0.04, 0.05, 0xf2f2f2);
          for (const a of [0.4, 3.0]) { const sx = x + Math.cos(a) * 0.48, sz = z + Math.sin(a) * 0.48; cyl(sx, 0.45, sz, 0.18, 0.03, 0x3a2214); for (let k = 0; k < 4; k++) K(sx + Math.cos(k * 1.57 + 0.78) * 0.12, 0.23, sz + Math.sin(k * 1.57 + 0.78) * 0.12, 0.012, 0.46, 0.012, 0x2a1a10, A.cyl); K(sx + Math.cos(a) * 0.16, 0.72, sz + Math.sin(a) * 0.16, 0.16, 0.2, 0.16, 0x2a1a10, A.ring, 0, -a + Math.PI / 2); } };
        table(-1.1, -0.85); table(0.2, -0.95); },
      'FRUITERIA'() { const PR = [[0xf28a10, 0], [0xc8201a, 0], [0x8ac83a, 0], [0xe8d020, 0], [0x8a6a3a, 0], [0x3a8a2a, 'leaf'], [0x6a2a5a, 0], [0xe88a20, 'big']];
        for (let t = 0; t < 3; t++) { const y = 0.45 + t * 0.42; K(0, y - 0.05, zB + 0.4, 3.5, 0.04, 0.6, 0x8a6a42, undefined, 0.3); for (let x = -1.5; x < 1.6; x += 0.48) { const [c, k] = pick(PR); crate(x, y, zB + 0.4, c, k, 0.3); } }
        Q(A.iron, -0.8, OT - 0.2, -1.1, 1.2, 0.02, 0.02); for (let x = -1.3; x < -0.3; x += 0.25) for (let k = 0; k < 5; k++) K(x + (k - 2) * 0.03, OT - 0.5, -1.1, 0.08, 0.08, 0.08, 0xe8d020, A.arc, 0, 0, Math.PI / 2 + (k - 2) * 0.2);
        const ct = counter(0.5, 1.7, -1.6, 0.5, 0.9, 0x2f8a4a); K(1.1, ct + 0.06, -1.6, 0.25, 0.12, 0.2, 0xf2f2f2); if (plat) for (let x = -1.6; x < 0.5; x += 0.48) { const [c, k] = pick(PR); crate(x, py, pz, c, k, 0.2); } },
      'XURRERIA'() { const ct = counter(-1.75, 0.5, -1.45, 0.6, 0.95, 0xf2efe6); K(-1.1, ct + 0.12, -1.5, 0.8, 0.24, 0.45, 0xc0c4c8); K(-1.1, ct + 0.245, -1.5, 0.72, 0.01, 0.38, 0x8a5a14); // the fryer
        for (let k = 0; k < 22; k++) K(-0.3 + rand(-0.3, 0.3), ct + 0.03 + rand(0, 0.06), -1.5 + rand(-0.12, 0.12), 0.02, 0.26, 0.02, 0xd89a40, A.cyl, Math.PI / 2, rand(-1.5, 1.5)); // churros
        for (let k = 0; k < 5; k++) { cyl(0.3, ct + k * 0.002, -1.35 + k * 0.0, 0.05, 0.08, 0x5a2a14); } unit(-1.75, 1.75, zS, 0.3, [1.2, 1.7, 2.2], 0xc86a10); for (const y of [1.2, 1.7]) fill(-1.75, 1.75, y, zS, 0.16, (x, yy, z) => cyl(x, yy, z, 0.05, 0.08, pick([0xf2f2f2, 0x5a2a14])));
        if (plat) { for (let x = -1.6; x < 0.4; x += 0.35) { K(x, py + 0.12, pz, 0.08, 0.24, 0.08, 0xf2f2f0, A.cone, Math.PI); for (let k = 0; k < 4; k++) K(x + (k - 1.5) * 0.025, py + 0.3, pz, 0.016, 0.2, 0.016, 0xd89a40, A.cyl, 0, 0, (k - 1.5) * 0.15); } } },
      'FLORS'() { const bucket = (x, y, z) => { cyl(x, y, z, 0.12, 0.24, pick([0x6a6e72, 0x2a5a3a, 0xc0c4c8])); const c = pick([0xc8203a, 0xf2c400, 0xf28aa0, 0xf4f4f0, 0x7a3fa0, 0xe86a10]); for (let k = 0; k < 9; k++) { const a = k * 0.7, r = k ? 0.07 : 0; K(x + Math.cos(a) * r, y + 0.4, z + Math.sin(a) * r, 0.008, 0.36, 0.008, 0x3a7a2a, A.cyl); ball(x + Math.cos(a) * r * 1.4, y + 0.56, z + Math.sin(a) * r * 1.4, 0.045, c); } };
        for (let t = 0; t < 3; t++) { K(0, 0.25 + t * 0.4, zB + 0.35 + t * 0.0, 3.5, 0.04, 0.45, 0x5a3a22); for (let x = -1.5; x < 1.6; x += 0.34) bucket(x, 0.27 + t * 0.4, zB + 0.35); }
        for (const x of [-1.2, 0.1]) { cyl(x, 0, -1.2, 0.18, 0.3, 0xb8603a); K(x, 0.62, -1.2, 0.32, 0.4, 0.32, 0x3a7a2a, A.sph); } if (plat) for (let x = -1.55; x < 0.5; x += 0.34) bucket(x, py, pz); },
      'PERRUQUERIA'() { bx(S, A.mirror, ka, 1.5, zB + 0.04, 3.2, 1.0, 0.02); Q(P, 0, 0.85, zB + 0.2, 3.3, 0.06, 0.32, 0x2a2a2a); fill(-1.6, 1.6, 0.88, zB + 0.2, 0.12, (x, y, z) => bottle(x, y, z, pick([0xf2f2f2, 0x1d5fb0, 0xc8203a, 0x2a2a2a]), 0.8));
        for (const x of [-1.0, 0.4]) { cyl(x, 0, -1.6, 0.25, 0.06, 0xc0c4c8); cyl(x, 0.06, -1.6, 0.05, 0.4, 0xc0c4c8); K(x, 0.52, -1.6, 0.5, 0.14, 0.5, 0x1a1a1a); K(x, 0.95, -1.85, 0.5, 0.7, 0.1, 0x1a1a1a); for (const s of [-1, 1]) K(x + s * 0.27, 0.7, -1.6, 0.06, 0.06, 0.45, 0xc0c4c8); }
        cyl(1.4, 0, -0.7, 0.05, 1.6, 0xf2f2f2); for (let k = 0; k < 6; k++) K(1.4, 0.2 + k * 0.24, -0.7, 0.052, 0.08, 0.052, k % 2 ? 0xc8203a : 0x1d5fb0, A.cyl, 0, 0, 0.6); },
      'BODEGA'() { for (let r = 0; r < 6; r++) for (let x = -1.65; x < 1.7; x += 0.11) { const y = 0.25 + r * 0.34; K(x, y, zB + 0.22, 0.034, 0.3, 0.034, pick([0x2a3a1a, 0x3a0a14, 0x1a2a14]), A.cyl, Math.PI / 2); }
        for (let r = 0; r <= 6; r++) Q(P, 0, 0.07 + r * 0.34, zB + 0.25, 3.5, 0.03, 0.36, 0x5a3218);
        for (const [x, y] of [[-1.25, 0], [-0.55, 0], [-0.9, 0.6]]) { K(x, y + 0.3, -1.2, 0.3, 0.6, 0.3, 0x7a4a22, A.cyl, Math.PI / 2); for (const zz of [-1.38, -1.02]) K(x, y + 0.3, zz, 0.31, 0.03, 0.31, 0x3a3a3a, A.cyl, Math.PI / 2); }
        const ct = counter(0.2, 1.7, -1.5, 0.5, 0.95, 0x5a1c22); for (let x = 0.35; x < 1.6; x += 0.2) bottle(x, ct, -1.5, pick([0x3a0a14, 0x2a3a1a]));
        if (plat) { for (let x = -1.6; x < 0.5; x += 0.12) bottle(x, py, pz - 0.1, pick([0x3a0a14, 0x2a3a1a, 0xc8a040])); for (let k = 0; k < 2; k++) K(-0.6 + k * 0.5, py + 0.12, pz + 0.15, 0.4, 0.24, 0.26, 0xb08850); } },
      'CERÀMICA'() { for (let r = 0; r < 4; r++) for (let x = -1.5; x < 1.6; x += 0.38) { const c = pick([0x1d4f9f, 0xf2c400, 0x2f8a4a, 0xc8203a, 0xe86a10]); K(x, 1.05 + r * 0.45, zB + 0.05, 0.16, 0.02, 0.16, 0xf4efe2, A.cyl, Math.PI / 2); K(x, 1.05 + r * 0.45, zB + 0.065, 0.1, 0.01, 0.1, c, A.cyl, Math.PI / 2); }
        unit(-1.75, 1.75, zS + 0.05, 0.36, [0.1, 0.55], 0x8a5a3a); fill(-1.75, 1.75, 0.55, zS + 0.05, 0.3, (x, y, z) => { const c = pick([0x1d4f9f, 0xc8603a, 0x2f8a4a, 0xf2c400]); K(x, y + 0.12, z, 0.1, 0.12, 0.1, c, A.sph); cyl(x, y + 0.2, z, 0.04, 0.1, c); });
        fill(-1.75, 1.75, 0.1, zS + 0.05, 0.36, (x, y, z) => { K(x, y + 0.18, z, 0.15, 0.18, 0.15, pick([0xb8603a, 0xe8d8b8, 0x1d4f9f]), A.sph); });
        if (plat) { for (let x = -1.55; x < 0.5; x += 0.3) { const c = pick([0x1d4f9f, 0xf2c400, 0x2f8a4a, 0xc8203a]); K(x, py + 0.14, pz, 0.12, 0.14, 0.12, c, A.sph); cyl(x, py + 0.24, pz, 0.05, 0.12, c); K(x, py + 0.35, pz + 0.22, 0.12, 0.012, 0.12, 0xf4efe2, A.cyl, Math.PI / 2 - 0.3); } } },
      'ESTANC'() { unit(-1.75, 1.75, zS, 0.26, Y.slice(0, 5), 0x8a5a1a); for (const y of Y.slice(1, 5)) fill(-1.75, 1.75, y, zS, 0.06, (x, yy, z) => pack(x, yy, z, pick([0xf2f2f2, 0xc8203a, 0x1a1a1a, 0xc8a040, 0x1d3f7a]), 0xf2f2f2, 0.05, 0.09, 0.025));
        const ct = counter(-1.75, 0.45, -1.5, 0.55, 0.95, 0x8a5a1a); vitrine(-1.7, 0.4, -1.45, 0.4, ct, 0.22); for (let x = -1.6; x < 0.3; x += 0.12) K(x, ct + 0.03, -1.45, 0.1, 0.02, 0.14, pick([0xf2c400, 0x2a6aa8, 0xf2f2f2]));
        K(1.3, 1.2, -1.0, 0.5, 0.8, 0.04, 0x2a6aa8, undefined, -0.2); for (let k = 0; k < 4; k++) K(1.3, 0.95 + k * 0.17, -0.97, 0.4, 0.12, 0.01, 0xf2f2f2, undefined, -0.2); // postcards
        if (plat) for (let k = 0; k < 6; k++) K(-1.5 + k * 0.33, py + 0.15, pz, 0.24, 0.3, 0.02, pick([0xc8203a, 0x1d5fb0, 0xf2c400, 0xf2f2f2]), undefined, -0.2); },
    };
    (G2[name] || G2['FARMÀCIA'])();
  }
  function portal(S, ka) { // the house entrance: a stone surround with a keystone, tall panelled double doors under a glazed iron fanlight, a dark vestibule
    const A = bg(), P = A.paint, W = 2.0, H2 = 3.3, zd = -FT + 0.08, col = pick([0x3a2416, 0x2a3a2a, 0x4a2a1a]);
    bx(S, A.room, ka, H2 / 2, -FT + 0.012, W, H2, 0.02); const dh = H2 - 0.75;
    for (const s of [-1, 1]) { bx(S, P, ka + s * W / 4, dh / 2, zd, W / 2 - 0.02, dh, 0.07, col); for (const [py, ph] of [[0.25, 0.32], [0.66, 0.4]]) bx(S, P, ka + s * W / 4, dh * py, zd + 0.045, W / 2 - 0.28, dh * ph, 0.03, col); bx(S, A.brass, ka + s * 0.12, 1.1, zd + 0.06, 0.04, 0.04, 0.04, undefined, A.sph); }
    bx(S, P, ka, dh + 0.04, zd, W, 0.08, 0.1, col); bx(S, A.glass, ka, dh + 0.38, zd, W - 0.1, 0.6, 0.008); for (let k = -3; k <= 3; k++) { const r = bx(S, A.iron, ka + k * 0.12, dh + 0.3, zd + 0.02, 0.016, 0.5, 0.016); r.rotation.z = -k * 0.28; }
    bx(S, A.iron, ka, dh + 0.2, zd + 0.02, 0.3, 0.3, 0.2, undefined, A.ring);
    for (const s of [-1, 1]) { bx(S, A.stone, ka + s * (W / 2 + 0.12), H2 / 2, 0.03, 0.24, H2, 0.06); bx(S, A.stone, ka + s * (W / 2 + 0.12), 0.2, 0.05, 0.3, 0.4, 0.1); }
    bx(S, A.stone, ka, H2 + 0.12, 0.04, W + 0.6, 0.24, 0.08); bx(S, A.stone2, ka, H2 + 0.1, 0.09, 0.26, 0.36, 0.06); bx(S, A.stone, ka, H2 + 0.28, 0.1, W + 0.8, 0.08, 0.2);
    bx(S, A.stone2, ka, 0.06, -FT / 2 + 0.05, W + 0.2, 0.12, FT + 0.1);
    const pm = TX.num || (TX.num = stdMat({map:textTex('Nº', {w:64, h:40, bg:'#1d3f7a', color:'#f4efe4', size:26})})); bx(S, pm, ka + W / 2 + 0.45, 2.5, 0.075, 0.26, 0.16, 1, undefined, A.pl);
  }
  function ramblaHouse(s, z, z1, h, pal, G) { // one house along the Rambla; returns the balconies of its principal floor
    const A = bg(), S = new THREE.Group(); S.rotation.y = -s * Math.PI / 2; S.position.set(s * 15.2, 0, 0); G.add(S); S.updateMatrix();
    const aL = Math.min(s * z, s * z1), aR = Math.max(s * z, s * z1), w = aR - aL, wc = WALLC[pal % WALLC.length], jc = pick(PAINT), sh = pick([0x2f5a3a, 0x3a5a4a, 0x5a3a24, 0x6a5a3a, 0x2a4a5a]);
    const nb = Math.max(0, Math.floor((w - 0.4) / 4.2)), bw = nb ? (w - 0.4) / nb : 4.4, a0 = aL + 0.2, bays = Array.from({length:nb}, (_, j) => a0 + bw * (j + 0.5));
    const nf = Math.max(2, Math.floor((h - GFH - 1.0) / FLH)), top = GFH + nf * FLH + 0.35; h = top + 0.9;
    // walls: merged pieces of the front layer (stone base, stucco above), the core behind
    const WK = 'st' + pal, piece = (key, x0, x1, y0, y1, d0, d1) => { if (x1 - x0 < 0.005 || y1 - y0 < 0.005) return; const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, d1 - d0), uv = g.attributes.uv, k = 3;
      for (let i = 0; i < uv.count; i++) { const f = i >> 2, su = f < 2 ? d1 - d0 : x1 - x0, sv = f === 2 || f === 3 ? d1 - d0 : y1 - y0; uv.setXY(i, uv.getX(i) * su / k + (f < 2 ? 0 : x0 / k), uv.getY(i) * sv / k + (f === 2 || f === 3 ? 0 : y0 / k)); }
      BHB.push({geo:g, mat:key, m:S.matrix.clone().multiply(new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (d0 + d1) / 2))}); BMAT[key] = key === 'base' ? null : wc; };
    const band = (key, y0, y1, holes) => { const xs = [aL, aR]; holes.forEach(q => xs.push(q[0], q[1])); xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 0.005) continue; const m = (a + b) / 2, q = holes.find(q => m > q[0] && m < q[1]);
        if (!q) piece(key, a, b, y0, y1, -FT, 0); else { piece(key, a, b, y0, q[2], -FT, 0); piece(key, a, b, q[3], y1, -FT, 0); } } };
    const portalJ = nb >= 3 ? 1 + (Math.random() * (nb - 2) | 0) : -1, gH = bays.map((k, j) => j === portalJ ? [k - 1.0, k + 1.0, -1, 3.3] : [k - 1.8, k + 1.8, -1, OT]);
    band('base', -1, GFH, gH); piece('base', aL, aL + 0.12, -1, GFH, -SD, -FT); piece('base', aR - 0.12, aR, -1, GFH, -SD, -FT);
    for (let f = 0; f < nf; f++) { const fy = GFH + f * FLH, hh = f === 0 ? 2.75 : 2.5; band(WK, fy, fy + FLH, bays.map(k => [k - 0.62, k + 0.62, fy + 0.04, fy + 0.04 + hh])); }
    band(WK, GFH + nf * FLH, h, []);
    { const core = new THREE.Mesh(new THREE.BoxGeometry(12 - FT, h - GFH, w), BCORE(wc)); core.position.set(s * (15.2 + FT + (12 - FT) / 2), GFH + (h - GFH) / 2, (z + z1) / 2); core.userData.shear = true; core.castShadow = true; scene.add(core);
      const gc = new THREE.Mesh(new THREE.BoxGeometry(12 - SD, GFH + 1, w), BCORE(0xd8ceb8)); gc.position.set(s * (15.2 + SD + (12 - SD) / 2), (GFH - 1) / 2, (z + z1) / 2); gc.userData.shear = true; scene.add(gc);
      E.box(s > 0 ? 15.2 : -27.2, s > 0 ? 27.2 : -15.2, z, z1, h); }
    // mouldings: plinth, the ground floor's entablature, string courses, the crowning cornice with its balustrade
    const St = A.stone, St2 = A.stone2, mid = (aL + aR) / 2;
    bx(S, St2, mid, 0.25, 0.04, w, 0.5, 0.08); bx(S, St, mid, GFH - 0.18, 0.05, w, 0.2, 0.1); bx(S, St, mid, GFH - 0.04, 0.12, w, 0.1, 0.24);
    for (let f = 1; f < nf; f++) bx(S, St, mid, GFH + f * FLH - 0.02, 0.05, w, 0.12, 0.1);
    for (let j = 0; j <= nb; j++) { const a = Math.min(aR - 0.3, Math.max(aL + 0.3, a0 + j * bw)); if (nb) { bx(S, St, a, (GFH + top) / 2, 0.025, 0.5, top - GFH, 0.05); bx(S, St2, a, top - 0.45, 0.05, 0.6, 0.3, 0.06); } } // pilasters between the bays
    bx(S, St, mid, top - 0.12, 0.05, w, 0.24, 0.1); for (let a = aL + 0.4; a < aR - 0.2; a += 0.55) bx(S, St2, a, top - 0.3, 0.1, 0.12, 0.12, 0.18); bx(S, St, mid, top + 0.03, 0.22, w + 0.1, 0.1, 0.44); bx(S, St, mid, top + 0.12, 0.3, w + 0.14, 0.08, 0.6);
    bx(S, St, mid, top + 0.22, 0.18, w, 0.1, 0.3); for (let a = aL + 0.2; a < aR - 0.1; a += 0.24) bx(S, St, a, top + 0.27, 0.18, 0.1, 0.52, 0.1, undefined, A.bal); bx(S, St, mid, top + 0.84, 0.18, w + 0.06, 0.09, 0.34);
    for (const a of [aL + 0.15, aR - 0.15]) bx(S, St, a, top + 0.5, 0.18, 0.3, 0.75, 0.32);
    // ground floor: shops and the portal; above each opening of a shop its sign board
    bays.forEach((k, j) => { const sz = s * k;
      if (j === portalJ) { portal(S, k); return; }
      const nm = SHOPN[(TX.sn = (TX.sn || 0) + 1) % SHOPN.length]; bcnShop(S, k, nm, nm.length % 3 === 0);
      bx(S, A.paint, k, 3.95, 0.04, 3.7, 0.7, 0.08, SHOPCOL[nm] || 0x3a3a3a); bx(S, A.brass, k, 3.95, 0.083, 3.74, 0.74, 0.004);
      const sm = TX['sg' + nm] || (TX['sg' + nm] = Object.assign(stdMat({map:BRAND.tex(nm, {city:'barcelona', seed:nm.length, w:600, h:108, bg:'#' + new THREE.Color(SHOPCOL[nm] || 0x3a3a3a).getHexString(), sub:{'FARMÀCIA':'FÓRMULES MAGISTRALS', 'FORN DE PA':'PA DE PAGÈS · DES DE 1924', 'TAPAS · BAR':'VERMUT · PINTXOS', LLIBRERIA:'LLIBRES · PREMSA', GELATS:'ARTESANS', CAFÈ:'ESMORZARS', FRUITERIA:'PRODUCTE DE PROXIMITAT', XURRERIA:'XOCOLATA DESFETA', FLORS:'RAMS · PLANTES', BODEGA:'VINS · CAVES', ESTANC:'SEGELLS · PREMSA'}[nm]}), roughness:0.45, metalness:0.1}), {polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4}));
      bx(S, sm, k, 3.95, 0.092, 3.5, 0.6, 1, undefined, A.pl); });
    // upper floors: balconeras with their balconies
    const out = [];
    for (let f = 0; f < nf; f++) { const fy = GFH + f * FLH, hh = f === 0 ? 2.75 : 2.5;
      bays.forEach((k, j) => { const cy = fy + 0.04 + hh / 2, ww = 1.24, lw = ww / 2 + 0.02, lh = hh + 0.03;
        roomBack(S, k, cy, ww, hh, -FT + 0.012); casement(S, k, cy, ww, hh, -0.15, jc);
        for (const s2 of [-1, 1]) bx(S, St, k + s2 * (ww / 2 + 0.07), cy + 0.04, 0.025, 0.14, hh + 0.08, 0.05); bx(S, St, k, cy + hh / 2 + 0.1, 0.035, ww + 0.4, 0.14, 0.07); bx(S, St, k, cy + hh / 2 + 0.2, 0.06, ww + 0.5, 0.06, 0.12);
        if (f === 0) { bx(S, St2, k, cy + hh / 2 + 0.34, 0.05, 0.9, 0.22, 0.08); bx(S, St, k, cy + hh / 2 + 0.47, 0.08, 1.1, 0.06, 0.14); } // the principal floor: a pediment over each door
        bx(S, St2, k, cy + hh / 2 + 0.1, 0.075, 0.18, 0.2, 0.04); // keystone
        const r = Math.random();
        if (r < 0.42) { leaf(S, k - ww / 2 - 0.15, cy, 0.04, Math.PI, lw, lh, sh); leaf(S, k + ww / 2 + 0.15, cy, 0.04, 0, lw, lh, sh); }
        else if (r < 0.72) { const kk = rand(0.15, 0.75), ph = hh * kk, R = new THREE.Group(); R.position.set(k, cy + hh / 2 - 0.1, 0.1); R.rotation.x = -rand(0.05, 0.3); S.add(R); // slatted roll blind let down outside and pushed out at the bottom
          bx(R, A.slat, 0, -ph / 2, 0, ww + 0.1, ph, 0.02, sh); bx(R, A.paint, 0, -ph, 0.01, ww + 0.12, 0.04, 0.04, sh); bx(S, A.paint, k, cy + hh / 2 - 0.04, 0.12, 0.06, ww + 0.14, 0.06, sh, A.cyl).rotation.z = Math.PI / 2;
          for (const s2 of [-1, 1]) bx(S, A.iron, k + s2 * 0.4, cy + hh / 2 - 0.1 - ph / 2, 0.1, 0.006, ph, 0.006); }
        else { const a = rand(1.0, 1.45); leaf(S, k - ww / 2 + 0.01, cy, -0.03, -a, lw, lh, sh); leaf(S, k + ww / 2 - 0.01, cy, -0.03, Math.PI + rand(1.0, 1.45), lw, lh, sh); }
        if (f === 0) { balcony(S, k, fy + 0.03, 3.0, 1.4, 0); out.push([s * 14.45, s * k, s]); }
        else balcony(S, k, fy + 0.03, 1.9, 0.6, 2);
        if (Math.random() < 0.16 && !(s > 0 && Math.abs(k - 30) < 3)) { const bm = TX.viv || (TX.viv = stdMat({map:textTex('VIVIENDA DIGNA', {w:256, h:64, bg:'#fffdf2', color:'#b8141e', size:30}), roughness:0.95, side:THREE.DoubleSide})); const bd = f === 0 ? 1.4 : 0.6;
          bx(S, bm, k, fy + 0.55, bd + 0.02, f === 0 ? 2.2 : 1.5, 0.55, 1, undefined, A.pl); }
        if (f > 0 && Math.random() < 0.25) for (let q = 0; q < 2; q++) { const px = k + (q ? 0.55 : -0.6); bx(S, A.paint, px, fy + 0.15, 0.35, 0.13, 0.22, 0.13, 0xb8603a, A.cyl); bx(S, A.goods, px, fy + 0.36, 0.35, 0.16, 0.13, 0.16, pick([0x3a7a2a, 0x4a8a3a]), A.sph); if (Math.random() < 0.5) bx(S, A.goods, px, fy + 0.45, 0.4, 0.04, 0.04, 0.04, pick([0xc8203a, 0xf28aa0, 0xf2c400]), A.sph); } // geraniums
      }); }
    return out;
  }
  let BHB = [], BMAT = {}; const BCM = {}, BCORE = (c) => BCM[c] || (BCM[c] = stdMat({color:c, roughness:0.9}));
  const MHOLE = [12.48, 14.32, -10.08, -5.92];
  function holedPlane(X0, X1, Z0, Z1, mk, rx, ry, y, H) { // a ground plane in four pieces around a hole, its texture running on unbroken
    for (const [a, b, c, d] of [[X0, X1, Z0, H[2]], [X0, X1, H[3], Z1], [X0, H[0], H[2], H[3]], [H[1], X1, H[2], H[3]]]) {
      const m = mk(rx * (b - a) / (X1 - X0), ry * (d - c) / (Z1 - Z0)); if (m.map) m.map.offset.set(rx * (a - X0) / (X1 - X0), ry * (Z1 - d) / (Z1 - Z0)); const p = plane(a, b, c, d, m, y); p.userData.shear = true; } }
  function metro(G, x, z) { // a metro entrance closed for the strike: a stairwell going down between tiled walls, a low parapet with a railing, the folding gate drawn across, the red diamond on its pole with the station's name
    const A = bg(), S = new THREE.Group(); S.position.set(x, 0, z); G.add(S); const W = 0.92, L = 2.08, n = 16, rise = 0.17, run = (2 * L - 0.3) / n;
    const tile = TX.mtile || (TX.mtile = (() => { const t = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k <= 64; k += 16) { g.fillRect(k, 0, 1, h); g.fillRect(0, k, w, 1); } g.fillStyle = '#c8202a'; g.fillRect(0, 40, w, 6); }); t.repeat.set(10, 4); return stdMat({map:t, roughness:0.35}); })());
    for (const s of [-1, 1]) bx(S, tile, s * (W + 0.02), -1.5, 0, 0.04, 3.0, 2 * L); bx(S, tile, 0, -1.5, -L - 0.02, 2 * W, 3.0, 0.04);
    for (let i = 0; i < n; i++) { const zt = L - 0.15 - i * run, yt = -rise * (i + 1); bx(S, A.stone2, 0, (yt - 3.2) / 2, zt - run / 2, 2 * W, yt + 3.2, run); bx(S, A.steel, 0, yt - 0.005, zt - 0.02, 2 * W, 0.012, 0.04); }
    bx(S, A.stone2, 0, -0.08, L - 0.08, 2 * W, 0.16, 0.16); bx(S, A.room, 0, -2.9, -L + 0.02, 2 * W - 0.04, 0.6, 0.01); bx(S, A.lamp, 0, -2.2, -L + 0.03, 1.2, 0.08, 0.02);
    for (const s of [-1, 1]) { const zc = 0, yc = -rise * ((L - 0.15 - zc) / run + 1) + 0.9; bx(S, A.steel, s * (W - 0.06), yc, zc, 0.04, 0.04, (2 * L - 0.3) / Math.cos(Math.atan2(rise, run))).rotation.x = -Math.atan2(rise, run); for (let i = 1; i < n; i += 4) { const zt = L - 0.15 - i * run; bx(S, A.steel, s * (W - 0.06), -rise * (i + 1) + 0.45, zt, 0.02, 0.9, 0.02); } }
    // parapet with a railing on three sides
    for (const s of [-1, 1]) { bx(S, A.stone, s * (W + 0.1), 0.2, 0, 0.2, 0.4, 2 * L + 0.2); bx(S, A.stone2, s * (W + 0.1), 0.42, 0, 0.26, 0.05, 2 * L + 0.26); railZ(S, s * (W + 0.1), -L - 0.05, L + 0.05, 0.44, 0.6); }
    bx(S, A.stone, 0, 0.2, -L - 0.1, 2 * W + 0.4, 0.4, 0.2); bx(S, A.stone2, 0, 0.42, -L - 0.1, 2 * W + 0.46, 0.05, 0.26); railX(S, -W - 0.1, W + 0.1, 0.44, -L - 0.1, 0.6);
    // the folding scissor gate, closed, with the strike notice
    for (const s of [-1, 1]) bx(S, A.iron, s * (W + 0.02), 0.6, L + 0.02, 0.05, 1.2, 0.05); bx(S, A.iron, 0, 1.18, L + 0.02, 2 * W, 0.04, 0.04); bx(S, A.iron, 0, 0.03, L + 0.02, 2 * W, 0.03, 0.04);
    for (let k = -W + 0.12; k < W; k += 0.24) for (const d of [-1, 1]) { const b = bx(S, A.iron, k, 0.6, L + 0.02 + d * 0.006, 0.014, 1.33, 0.012); b.rotation.z = d * 0.19; }
    const nm = TX.mclosed || (TX.mclosed = stdMat({map:textTex(['METRO TANCAT', 'VAGA GENERAL 11-N'], {w:256, h:120, bg:'#fffdf2', color:'#b8141e', size:34}), roughness:0.9})); bx(S, nm, 0, 0.72, L + 0.05, 0.7, 0.33, 1, undefined, A.pl);
    // the sign: a red diamond with the white M on a black pole, the station's name and the line
    const pz = L + 0.32; bx(S, A.iron, 0, 1.75, pz, 0.05, 3.5, 0.05, undefined, A.cyl); bx(S, A.iron, 0, 0.04, pz, 0.14, 0.08, 0.14, undefined, A.cyl);
    const dm = TX.mdia || (TX.mdia = stdMat({map:canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d6001c'; g.fillRect(0, 0, w, h); g.save(); g.translate(64, 64); g.rotate(-Math.PI / 4); g.fillStyle = '#ffffff'; g.font = 'bold 74px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('M', 0, 4); g.restore(); }), roughness:0.4, emissive:0x400000, emissiveIntensity:0.3}));
    for (const sd of [-1, 1]) { const d = bx(S, dm, 0, 3.55, pz + sd * 0.035, 0.66, 0.66, 1, undefined, A.pl); d.rotation.set(0, sd > 0 ? 0 : Math.PI, Math.PI / 4); } const dd = bx(S, A.iron, 0, 3.55, pz, 0.7, 0.7, 0.06); dd.rotation.z = Math.PI / 4;
    const lic = TX.mname || (TX.mname = stdMat({map:textTex('LICEU', {w:192, h:56, bg:'#1a1a1a', color:'#ffffff', size:38}), roughness:0.5}));
    for (const sd of [-1, 1]) { const p = bx(S, lic, 0, 2.85, pz + sd * 0.03, 0.7, 0.2, 1, undefined, A.pl); p.rotation.y = sd > 0 ? 0 : Math.PI; } bx(S, A.iron, 0, 2.85, pz, 0.72, 0.22, 0.05);
    const l3 = TX.ml3 || (TX.ml3 = stdMat({map:canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#1a1a1a'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f9a3a'; g.beginPath(); g.arc(32, 32, 28, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('L3', 32, 34); }), roughness:0.5}));
    for (const sd of [-1, 1]) { const p = bx(S, l3, 0, 2.55, pz + sd * 0.03, 0.26, 0.26, 1, undefined, A.pl); p.rotation.y = sd > 0 ? 0 : Math.PI; } bx(S, A.iron, 0, 2.55, pz, 0.28, 0.28, 0.05);
  }
  function boqStall(G, x, z, kind, col) { // a Boqueria island stall: painted counter, stepped trays heaped with produce in rows, price tags, a striped gable canopy on steel poles with a valance, lamps, the name board, strings of garlic and chillies
    const A = bg(), P = A.paint, T = A.goods, S = new THREE.Group(); S.position.set(x, 0, z); G.add(S);
    const K = (px, py, pz, sx, sy, sz, c, geo, rx = 0, ry = 0, rz = 0) => { const m = bx(S, T, px, py, pz, sx, sy, sz, c, geo); if (rx || ry || rz) m.rotation.set(rx, ry, rz); return m; };
    // counter: panelled sides, steel edge, kick plinth
    bx(S, P, 0, 0.33, 0, 2.2, 0.62, 1.4, col); bx(S, P, 0, 0.04, 0, 2.14, 0.08, 1.34, 0x2a2a2a); bx(S, A.steel, 0, 0.645, 0, 2.24, 0.03, 1.44);
    for (const sz of [-1, 1]) for (let k = -2; k <= 2; k++) bx(S, P, k * 0.42, 0.36, sz * 0.705, 0.36, 0.42, 0.02, new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.18).getHex());
    for (const sx of [-1, 1]) for (let k = -1; k <= 1; k++) bx(S, P, sx * 1.105, 0.36, k * 0.42, 0.02, 0.42, 0.36, new THREE.Color(col).lerp(new THREE.Color(0xffffff), 0.18).getHex());
    // stepped trays (green felt) and what lies on them
    const tiers = [[2.16, 1.36, 0.66], [1.8, 0.92, 0.79], [1.44, 0.46, 0.92]]; tiers.forEach(([w, d, y]) => bx(S, P, 0, y + 0.0, 0, w, 0.12, d, 0x2f5a32));
    const F = {
      orange:(px, py, pz) => K(px, py + 0.04, pz, 0.042, 0.04, 0.042, 0xf28a10, A.sph), apple:(px, py, pz) => K(px, py + 0.038, pz, 0.04, 0.038, 0.04, pick([0xc81a1a, 0xd8301a, 0x9ac83a]), A.sph),
      lemon:(px, py, pz) => K(px, py + 0.032, pz, 0.045, 0.032, 0.032, 0xf2d830, A.sph), tomato:(px, py, pz) => K(px, py + 0.035, pz, 0.04, 0.034, 0.04, 0xd8201a, A.sph),
      grape:(px, py, pz) => { const c = pick([0x6a2a5a, 0x9ac85a]); for (let k = 0; k < 7; k++) K(px + rand(-0.03, 0.03), py + 0.02 + (k % 3) * 0.02, pz + rand(-0.03, 0.03), 0.018, 0.018, 0.018, c, A.sph); },
      banana:(px, py, pz) => { for (let k = 0; k < 4; k++) K(px + (k - 1.5) * 0.018, py + 0.03, pz, 0.07, 0.07, 0.07, 0xe8d020, A.arc, Math.PI / 2, 0, Math.PI / 2 + (k - 1.5) * 0.15); },
      melon:(px, py, pz) => K(px, py + 0.07, pz, 0.1, 0.07, 0.075, pick([0x7aa03a, 0xd8c860]), A.sph), pepper:(px, py, pz) => K(px, py + 0.03, pz, 0.03, 0.03, 0.06, pick([0xc8101a, 0x2a8a2a, 0xf2c400]), A.sph),
      aubergine:(px, py, pz) => K(px, py + 0.03, pz, 0.03, 0.03, 0.08, 0x3a1a4a, A.sph), lettuce:(px, py, pz) => K(px, py + 0.05, pz, 0.07, 0.05, 0.07, pick([0x5aa83a, 0x8ac85a]), A.sph),
      carrot:(px, py, pz) => K(px, py + 0.025, pz, 0.02, 0.14, 0.02, 0xe8701a, A.cone, Math.PI / 2, rand(-0.3, 0.3)), potato:(px, py, pz) => K(px, py + 0.03, pz, 0.04, 0.03, 0.032, 0xb8905a, A.sph),
      cup:(px, py, pz) => { const c = pick([0xf28aa0, 0xf2a020, 0x8ac83a, 0xf2d830, 0xc8203a, 0x8a3aa0, 0xf26a5a]); K(px, py + 0.06, pz, 0.032, 0.12, 0.032, c, A.cyl); K(px, py + 0.125, pz, 0.034, 0.01, 0.034, 0xf2f2f2, A.cyl); K(px + 0.01, py + 0.17, pz, 0.004, 0.09, 0.004, pick([0xf2f2f2, 0x1d5fb0, 0xc8203a]), A.cyl, 0, 0, -0.2); },
      coconut:(px, py, pz) => { K(px, py + 0.04, pz, 0.06, 0.04, 0.06, 0x5a3a1a, A.sph); K(px, py + 0.075, pz, 0.05, 0.005, 0.05, 0xf4f0e6, A.cyl); },
      spice:(px, py, pz) => { const c = pick([0xd8501a, 0xc8201a, 0xe8b020, 0x8a5a2a, 0x5a7a2a, 0xa8301a]); K(px, py + 0.02, pz, 0.12, 0.04, 0.09, 0x8a6a42); K(px, py + 0.06, pz, 0.055, 0.07, 0.045, c, A.cone); },
      nut:(px, py, pz) => { K(px, py + 0.02, pz, 0.12, 0.04, 0.09, 0x8a6a42); for (let k = 0; k < 6; k++) K(px + rand(-0.04, 0.04), py + 0.05, pz + rand(-0.03, 0.03), 0.018, 0.012, 0.014, pick([0xb8803a, 0x8a5a2a, 0xd8b070, 0x4a2a1a]), A.sph); },
      candy:(px, py, pz) => { K(px, py + 0.02, pz, 0.12, 0.04, 0.09, 0xf2f2f2); for (let k = 0; k < 6; k++) K(px + rand(-0.04, 0.04), py + 0.05, pz + rand(-0.03, 0.03), 0.016, 0.016, 0.016, pick([0xc8203a, 0xf2c400, 0x2a9a5a, 0xf28aa0, 0x1d5fb0]), A.sph); },
    };
    const SETS = {FRUITES:[['orange', 'apple', 'lemon', 'grape'], ['banana', 'apple', 'orange'], ['melon', 'grape']], VERDURES:[['tomato', 'pepper', 'aubergine', 'carrot'], ['lettuce', 'potato', 'pepper'], ['lettuce', 'tomato']],
      SUCS:[['cup', 'cup', 'coconut', 'cup'], ['cup', 'cup', 'cup'], ['orange', 'melon']], 'FRUITS SECS':[['spice', 'nut', 'candy', 'spice'], ['nut', 'candy', 'spice'], ['candy', 'nut']]}[kind];
    tiers.forEach(([w, d, y], t) => { const top = y + 0.06, inner = tiers[t + 1], set = SETS[t], seg = w / set.length, step = set[0] === 'spice' || set[0] === 'nut' || set[0] === 'candy' ? 0.13 : 0.085;
      set.forEach((kd, i) => { const x0 = -w / 2 + seg * i, fn = F[kd], st = ['spice', 'nut', 'candy'].includes(kd) ? 0.13 : kd === 'melon' || kd === 'lettuce' ? 0.17 : kd === 'banana' ? 0.11 : step;
        for (let px = x0 + st / 2; px < x0 + seg - st * 0.4; px += st) for (let pz = -d / 2 + st / 2; pz < d / 2 - st * 0.4; pz += st) { if (inner && Math.abs(pz) < inner[1] / 2 + 0.02 && Math.abs(px) < inner[0] / 2 + 0.02) continue; fn(px + rand(-0.006, 0.006), top, pz + rand(-0.006, 0.006)); }
        for (const sz of [-1, 1]) { const tz = sz * (d / 2 - 0.03), tg = bx(S, A.paint, x0 + seg / 2, top + 0.13, tz, 0.11, 0.07, 0.006, 0xfffdf2); bx(S, A.paint, x0 + seg / 2, top + 0.13, tz + sz * 0.004, 0.08, 0.018, 0.002, 0xc8203a); bx(S, A.iron, x0 + seg / 2, top + 0.05, tz, 0.006, 0.12, 0.006); } }); });
    // canopy: four poles, a striped gable awning, a scalloped valance, the name boards at both ends, lamps, things hanging from the ridge
    const aw = TX['aw' + col] || (TX['aw' + col] = stdMat({map:canvasTex(64, 16, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f4f0e6' : '#' + new THREE.Color(col).getHexString(); g.fillRect(k * 8, 0, 8, h); } }), roughness:0.85, side:THREE.DoubleSide}));
    for (const [px, pz] of [[-1.08, -0.68], [1.08, -0.68], [-1.08, 0.68], [1.08, 0.68]]) { bx(S, A.steel, px, 1.3, pz, 0.025, 2.6, 0.025, undefined, A.cyl); }
    bx(S, A.steel, 0, 2.66, 0, 2.3, 0.04, 0.04); for (const sz of [-1, 1]) { const r = bx(S, aw, 0, 2.52, sz * 0.48, 2.36, 0.02, 1.02); r.rotation.x = sz * 0.3; bx(S, A.steel, 0, 2.35, sz * 0.96, 2.36, 0.03, 0.03);
      for (let px = -1.12; px < 1.15; px += 0.16) bx(S, P, px, 2.26, sz * 0.97, 0.14, 0.12, 0.01, Math.round((px + 1.12) / 0.16) % 2 ? 0xf4f0e6 : col); }
    const nm = TX['bn' + kind] || (TX['bn' + kind] = stdMat({map:textTex(kind, {w:256, h:64, bg:'#' + new THREE.Color(col).getHexString(), color:'#fff4d8', size:34, font:'Georgia, serif'}), roughness:0.6, side:THREE.DoubleSide}));
    for (const sx of [-1, 1]) { const b = bx(S, nm, sx * 1.132, 2.22, 0, 0.9, 0.26, 1, undefined, A.pl); b.rotation.y = sx * Math.PI / 2; bx(S, A.paint, sx * 1.115, 2.22, 0, 0.012, 0.3, 0.96, 0x1a1a1a); }
    for (const px of [-0.55, 0.55]) { bx(S, A.iron, px, 2.5, 0, 0.006, 0.28, 0.006); bx(S, A.lamp, px, 2.33, 0, 0.05, 0.065, 0.05, undefined, A.sph); }
    for (const px of [-0.85, -0.6, 0.6, 0.85]) { const garlic = px < 0; bx(S, A.iron, px, 2.36, -0.9, 0.004, 0.3, 0.004); for (let k = 0; k < 6; k++) K(px + (k % 2 ? 0.02 : -0.02), 2.18 - k * 0.07, -0.9, garlic ? 0.035 : 0.014, garlic ? 0.032 : 0.04, garlic ? 0.035 : 0.014, garlic ? 0xf2ead8 : 0xc8101a, A.sph); }
    // the stallholder's scale and paper bags on the corner, crates under the back
    bx(S, A.steel, 0.8, 0.7, 0.45, 0.22, 0.08, 0.16); bx(S, A.steel, 0.8, 0.76, 0.45, 0.18, 0.012, 0.14, undefined, A.cyl); bx(S, P, 0.8, 0.72, 0.535, 0.1, 0.05, 0.002, 0x2a2a2a);
    for (let k = 0; k < 3; k++) bx(S, P, -0.85 + k * 0.03, 0.72 + k * 0.008, 0.48, 0.14, 0.008, 0.2, 0xc8a070);
    for (let k = 0; k < 2; k++) { bx(S, P, -0.6 + k * 0.6, 0.12, -0.92, 0.5, 0.24, 0.32, 0xb08850); for (let j = 0; j < 5; j++) K(-0.75 + k * 0.6 + j * 0.075, 0.27, -0.92, 0.035, 0.035, 0.035, kind === 'VERDURES' ? 0xd8201a : 0xf28a10, A.sph); }
  }
  function stage() { // the assembly stage: a plank deck on a pleated black skirt, steps with handrails, an aluminium truss with lamps, the strike banner, speaker stacks, monitors, a lectern and microphones
    const PT = [], MT = {}, eu = new THREE.Euler(), qq = new THREE.Quaternion(), y0 = Hgt(86), add = (geo, key, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => PT.push({geo, mat:key, m:new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), qq.setFromEuler(eu.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))});
    const B = (key, x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0) => add(CG.box, key, x, y, z, sx, sy, sz, rx, ry, rz), C = (key, x, y, z, r, h, rx = 0, ry = 0, rz = 0) => add(CG.cyl, key, x, y, z, r, h, r, rx, ry, rz);
    const planks = tex('stplank', 128, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(${rand(26, 34)},${rand(30, 42)}%,${rand(34, 44)}%)`; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 15, w, 1); const x = rand(10, 110); g.fillRect(x, y, 1, 15); } noiseOverlay(g, w, h, 0.06, 1); });
    const pm = planks.clone(); pm.needsUpdate = true; pm.repeat.set(3, 2); MT.deck = stdMat({map:pm, roughness:0.7}); MT.black = toon(0x161616, {roughness:0.9}); MT.skirt = toon(0x1e1e22, {roughness:1}); MT.alu = toon(0xc4c8cc, {metalness:0.85, roughness:0.3});
    MT.lens = toon(0xfff0c0, {emissive:0xffe0a0, emissiveIntensity:0.9}); MT.grill = toon(0x2a2a2e, {roughness:0.6, metalness:0.3}); MT.red = toon(0xb8141e, {roughness:0.6}); MT.steel = toon(0x9a9ea2, {metalness:0.8, roughness:0.35});
    MT.banner = stdMat({map:textTex(["L'HABITATGE ÉS UN DRET", 'VAGA GENERAL · 11-N'], {w:1024, h:300, bg:'#b8141e', color:'#fffdf2', size:92}), roughness:0.9, side:THREE.DoubleSide});
    MT.sign = stdMat({map:textTex(['ASSEMBLEA', 'DE BARRI'], {w:256, h:160, bg:'#fffdf2', color:'#b8141e', size:52}), roughness:0.8});
    // deck and skirt
    B('deck', 0, 0.97, 88, 7, 0.06, 4); B('black', 0, 0.94, 86.02, 7.04, 0.1, 0.06); B('black', 0, 0.94, 89.98, 7.04, 0.1, 0.06); for (const s of [-1, 1]) B('black', s * 3.5, 0.94, 88, 0.06, 0.1, 4.04);
    for (let x = -3.45; x <= 3.46; x += 0.15) B('skirt', x, 0.45, 85.99 + (Math.round(x / 0.15) % 2 ? 0.02 : 0), 0.15, 0.9, 0.03); for (const s of [-1, 1]) for (let z = 86.1; z < 90; z += 0.15) B('skirt', s * (3.49 + (Math.round(z / 0.15) % 2 ? 0.02 : 0)), 0.45, z, 0.03, 0.9, 0.15);
    // steps with tread nosings and handrails
    for (let k = 0; k < 2; k++) { const h = 0.33 * (k + 1) - (Hgt(86) - Hgt(84.8 + k * 0.6)); B('deck', 0, h / 2, 85.1 + k * 0.6, 2.4, h, 0.6); B('alu', 0, h - 0.01, 84.81 + k * 0.6, 2.42, 0.03, 0.04); B('skirt', 0, h / 2, 84.79 + k * 0.6, 2.4, h - 0.03, 0.02); }
    for (const s of [-1, 1]) { for (const z of [84.9, 85.95]) C('alu', s * 1.25, (z < 85 ? 0 : 1.0) + 0.45, z, 0.025, 0.9); C('alu', s * 1.25, 1.4, 85.43, 0.022, Math.hypot(1.05, 1.0), Math.atan2(1.05, 1.0)); C('alu', s * 1.25, 0.9, 85.43, 0.015, Math.hypot(1.05, 1.0), Math.atan2(1.05, 1.0)); }
    // the truss: four posts and a ring of beams, a lamp bar at the front, the banner at the back
    const truss = (x0, y0t, z0, x1, y1t, z1) => { const dx = x1 - x0, dy = y1t - y0t, dz = z1 - z0, L = Math.hypot(dx, dy, dz), n = Math.max(1, Math.round(L / 0.5)), v = new THREE.Vector3(dx, dy, dz).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v), e2 = new THREE.Euler().setFromQuaternion(q);
      const side = Math.abs(v.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), u = new THREE.Vector3().crossVectors(v, side).normalize(), w2 = new THREE.Vector3().crossVectors(v, u).normalize();
      for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const o = u.clone().multiplyScalar(a * 0.14).add(w2.clone().multiplyScalar(b * 0.14)); add(CG.cyl, 'alu', (x0 + x1) / 2 + o.x, (y0t + y1t) / 2 + o.y, (z0 + z1) / 2 + o.z, 0.022, L, 0.022, e2.x, e2.y, e2.z); }
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = new THREE.Vector3(x0 + dx * t, y0t + dy * t, z0 + dz * t); for (const [a, b] of [[1, 0], [0, 1]]) { const o = u.clone().multiplyScalar(a * 0.14).add(w2.clone().multiplyScalar(b * 0.14)); add(CG.cyl, 'alu', p.x + o.x, p.y + o.y, p.z + o.z, 0.012, 0.3, 0.012, e2.x + (i % 2 ? 0.6 : -0.6) * a, e2.y, e2.z + (i % 2 ? 0.6 : -0.6) * b); } } };
    const TY = 5.4; for (const [x, z] of [[-3.3, 86.25], [3.3, 86.25], [-3.3, 89.75], [3.3, 89.75]]) { truss(x, 1.0, z, x, TY, z); B('steel', x, 1.03, z, 0.5, 0.04, 0.5); }
    truss(-3.3, TY, 86.25, 3.3, TY, 86.25); truss(-3.3, TY, 89.75, 3.3, TY, 89.75); for (const s of [-1, 1]) truss(s * 3.3, TY, 86.25, s * 3.3, TY, 89.75);
    for (let x = -2.7; x <= 2.71; x += 0.9) { B('black', x, TY - 0.3, 86.25, 0.04, 0.22, 0.04); C('black', x, TY - 0.5, 86.15, 0.12, 0.3, -0.6); add(CG.cyl, 'lens', x, TY - 0.6, 85.99, 0.1, 0.02, 0.1, -0.6 - Math.PI / 2 + Math.PI / 2 - 0.97); }
    add(CG.box, 'banner', 0, 3.3, 89.8, 6.2, 2.6, 0.02); for (const x of [-3.0, -1.5, 0, 1.5, 3.0]) { B('steel', x, 4.65, 89.8, 0.03, 0.1, 0.03); B('steel', x, 1.95, 89.8, 0.03, 0.1, 0.03); }
    // sound: speaker stacks beside the stage, monitor wedges on its edge; a lectern with the assembly sign and two microphones
    for (const s of [-1, 1]) { for (let k = 0; k < 2; k++) { const y = 0.45 + k * 0.92; B('black', s * 4.4, y, 87.4, 0.9, 0.9, 0.8); B('grill', s * 4.4, y, 86.99, 0.82, 0.82, 0.02); C('black', s * 4.4, y + 0.12, 86.97, 0.26, 0.03, Math.PI / 2); C('black', s * 4.4, y - 0.28, 86.97, 0.1, 0.03, Math.PI / 2); }
      B('black', s * 4.4, 2.1, 87.4, 0.7, 0.5, 0.6); B('grill', s * 4.4, 2.1, 87.09, 0.64, 0.44, 0.02); B('black', s * 1.9, 1.15, 86.45, 0.6, 0.3, 0.5, -0.5); B('grill', s * 1.9, 1.2, 86.28, 0.54, 0.24, 0.02, -0.5); }
    B('black', 0.9, 1.55, 87.0, 0.7, 1.1, 0.5); B('black', 0.9, 2.12, 86.95, 0.8, 0.06, 0.62, 0.25); add(CG.box, 'sign', 0.9, 1.55, 86.74, 0.62, 0.42, 0.01); C('steel', 0.9, 2.35, 86.8, 0.008, 0.4, 0.6); C('black', 0.9, 2.5, 86.72, 0.02, 0.07, 0.6);
    C('steel', -0.6, 1.04, 86.5, 0.15, 0.03); C('steel', -0.6, 1.8, 86.5, 0.012, 1.5); C('steel', -0.6, 2.5, 86.4, 0.008, 0.3, 0.9); C('black', -0.6, 2.58, 86.28, 0.025, 0.1, 0.9);
    for (let k = 0; k < 6; k++) B('black', -3.4 + k * 0.08, 1.02, 88.5 - k * 0.3, 0.015, 0.015, 0.6, 0, 0.3); // cables
    for (const s of [-1, 1]) { C('steel', s * 3.7, 4.0, 86.1, 0.025, 6); B('red', s * 3.7 + s * 0.4, 6.4, 86.1, 0.8, 1.1, 0.01); B('red', s * 3.7 + s * 0.4, 6.4 + 0.18, 86.1, 0.8, 0.12, 0.012); } // little flags on the corners
    const geos = vxMerge(PT), g = new THREE.Group(); for (const k in geos) { const m = new THREE.Mesh(geos[k], MT[k]); m.castShadow = true; m.receiveShadow = true; g.add(m); } g.position.y = y0; g.userData.flat = true; scene.add(g);
  }
  function world() {
    const first = scene.children.length, b0 = E.boxes.length, c0 = E.colliders.length;
    TX = {}; const G = new THREE.Group(), I = {};
    const inst = (k, geo, mat, x, y, z, sx, sy, sz, ry = 0) => (I[k] = I[k] || {geo, mat, a:[]}).a.push([x, y, z, sx, sy, sz, ry]);
    plane(-900, 900, -124, ZS, surf('concrete', 220, 4, {color:0xa8a49a}), -0.05); holedPlane(-900, 900, ZS, 900, (rx, ry) => surf('paving', rx, ry, {color:0x9a968c}), 300, 166, -0.05, MHOLE); // (the stairwell of the metro is cut out) // the city floor climbs with the street; the port stays level
    plane(-7, 7, ZS - 4, ZN + 4, texMat(paveT(), 2, 28, {roughness:0.85}), 0.02);                       // the promenade with its wave pavement
    for (const s of [-1, 1]) { plane(s > 0 ? 7 : -12, s > 0 ? 12 : -7, ZS - 4, ZN + 4, surf('asphalt', 1, 30), 0.01); if (s > 0) holedPlane(12, 15.2, ZS - 4, ZN + 4, (rx, ry) => texMat(tileT(), rx, ry, {roughness:0.9}), 2, 100, 0.04, MHOLE); else plane(-15.2, -12, ZS - 4, ZN + 4, texMat(tileT(), 2, 100, {roughness:0.9}), 0.04);
      boxAt(0.25, 0.14, ZN - ZS, s * 7.1, 0.07, 0, toon(0xb8b4aa)); boxAt(0.25, 0.14, ZN - ZS, s * 12, 0.07, 0, toon(0xb8b4aa)); }
    // Miró-style mosaic circle in the pavement and the Canaletes fountain
    { const m = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), stdMat({map:tex('mosaic', 256, 256, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); const c = ['#d6001c', '#f2c400', '#1d4f9f', '#141414']; for (let i = 0; i < 9; i++) { g.fillStyle = c[i % 4]; g.beginPath(); g.arc(rand(40, 216), rand(40, 216), rand(14, 44), rand(0, 6), rand(0, 6) + rand(2, 5)); g.fill(); } g.strokeStyle = '#141414'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke(); for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 1, h); g.fillRect(0, x, w, 1); } }), roughness:0.6})); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.035, -18); scene.add(m); }
    { const z = 78; OBJ.put(G, OBJ.fountainIron(), 0, 0, z, 0.4); E.circle(0, z, 0.85); }
    // rows of plane trees, lamps, benches, stalls
    for (let z = ZS + 6; z < ZN; z += 9) for (const s of [-1, 1]) { if (Math.abs(z + 18) < 5) continue; if (s > 0 && Math.abs(z + 3 - 30) < 14) { const g = new THREE.Group(); plane_tree(5.6, z + 3, g); g.position.y = Hgt(z + 3); g.traverse(o => { delete o.userData.vm; }); scene.add(g); (P._ctrees || (P._ctrees = [])).push(g); } else plane_tree(s * 5.6, z + (s > 0 ? 3 : 0), G);   /* the trees in front of Carme's house stand apart: the human tower (js/mini_castell.js) needs a clear view */ if ((z + 96) % 18 < 9) lamp(s * 6.6, z + 4.5, G); }
    [[-3.3, 62, 1], [3.3, 44, 0], [-3.3, 22, 1], [3.3, 2, 1], [-3.3, -38, 0], [3.3, -56, 1], [-3.3, -74, 1]].forEach(([x, z, f]) => kiosk(x, z, G, f));
    for (let z = ZS + 12; z < ZN; z += 21) for (const s of [-1, 1]) { const bx = s * 4.4; OBJ.put(G, z % 2 ? OBJ.bench(1.8) : OBJ.bench(1.8, 0x8a5a34), bx, 0, z, -s * Math.PI / 2); E.box(bx - 0.25, bx + 0.25, z - 0.9, z + 0.9, 0.5); }
    // the two walls of the Rambla: houses of different heights; openings for the market (west) and the palm-tree square (east)
    balc = []; BHB = []; BMAT = {};
    for (const s of [-1, 1]) { let z = ZS; let n = s > 0 ? 3 : 0;
      while (z < ZN) { const w = rand(11, 17), z1 = Math.min(ZN, z + w), gap = s < 0 ? (z < 14 && z1 > -4) : (z < -30 && z1 > -58);
        if (gap) { z = s < 0 ? 14 : -29.94; continue; }
        ramblaHouse(s, z, z1, s > 0 && z < 38 && z1 > 22 ? rand(17.5, 20) : rand(15, 21), n, G).forEach(([x, k, s2]) => { E.box(s > 0 ? 13.8 : -15.2, s > 0 ? 15.2 : -13.8, k - 1.5, k + 1.5, 4.63); balc.push([x, k, s2]); });
        z = z1 + 0.02; n++; } }
    { const geos = vxMerge(BHB); for (const k in geos) { const m = new THREE.Mesh(geos[k], k === 'base' ? stdMat({map:baseT(), color:0xdccfb6, roughness:0.9}) : stdMat({map:stuccoT(), color:BMAT[k], roughness:0.88})); m.castShadow = m.receiveShadow = true; m.userData.shear = true; scene.add(m); } BHB = []; }
    // west opening: the iron-and-glass market gate
    { const iron = toon(0x2a3a34, {metalness:0.5, roughness:0.5}); plane(-40, -15.2, -4, 14, texMat(tileT(), 12, 9, {roughness:0.9}), 0.04);
      for (const z of [-3, 13]) boxAt(1, 8, 1, -22, 4, z, iron, {cast:true, collide:true});
      const arch = new THREE.Mesh(new THREE.TorusGeometry(8, 0.4, 8, 24, Math.PI), iron); arch.position.set(-22, 8, 5); arch.rotation.y = Math.PI / 2; G.add(arch);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(7.6, 24, 0, Math.PI), stdMat({map:tex('vitral', 256, 128, (g, w, h) => { for (let i = 0; i < 60; i++) { g.fillStyle = pick(['#d6304a', '#f2c400', '#2a7ad0', '#2a9a5a', '#f4f0e6']); g.fillRect((i % 12) * 22, (i / 12 | 0) * 26, 20, 24); } g.fillStyle = '#141414'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.fillText('MERCAT', w / 2, 118); }), transparent:true, opacity:0.85, side:THREE.DoubleSide})); gl.position.set(-22, 8, 5); gl.rotation.y = Math.PI / 2; G.add(gl);
      eixBox(16, 12, 24, -34, 6, 5, EIX(1)); arcadeRow(-26, 5, 6, Math.PI / 2); E.box(-26.1, -25.3, -7, 17, 4.6);
      [['FRUITES', 0x2f6a3a], ['VERDURES', 0x7a1c1c], ['SUCS', 0xd8501a], ['FRUITS SECS', 0x6a3a1a]].forEach(([nm, c], i) => { const z = -1 + i * 4; boqStall(G, -18.5, z, nm, c); E.box(-19.6, -17.4, z - 0.7, z + 0.7, 1.0); }); }
    // east opening: arcaded square with palms, fountain and orange trees
    { plane(15.2, 46, -58, -30, texMat(tileT(), 14, 13, {roughness:0.9}), 0.04); const arc = EIX(3);
      eixBox(4, 16, 28, 48, 8, -44, arc); eixBox(33.8, 16, 4, 33.1, 8, -60, EIX(0)); eixBox(33.8, 16, 4, 33.1, 8, -28, EIX(0)); E.box(15.2, 16, -30, -26, 16); arcadeRow(46, -44, 7, -Math.PI / 2); arcadeRow(31, -58, 7, 0); arcadeRow(31, -30, 7, Math.PI); E.box(45.3, 46.1, -58, -30, 4.6); E.box(17, 45, -58.1, -57.3, 4.6); E.box(17, 45, -30.7, -29.9, 4.6);
      { const F = new THREE.Group(); F.position.set(31, 0, -44); OBJ.put(F, OBJ.fountainStone(2.9)); const w = DRESS.water(0x3a8aa4, {jets:[[31, -44, 1.7]]}); for (const [r, y] of [[2.7, 0.62], [1.36, 1.965], [0.7, 2.805]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 40), w); d.rotation.x = -Math.PI / 2; d.position.y = y; d.receiveShadow = true; F.add(d); }
        F.add(DRESS.falls([[1.5, 2.03], [1.62, 1.85], [1.7, 1.4], [1.74, 0.64]], 48), DRESS.falls([[0.78, 2.85], [0.88, 2.7], [0.94, 2.3], [0.97, 1.98]], 40), DRESS.falls([[0.03, 3.38], [0.05, 3.75], [0.14, 3.9], [0.3, 3.7], [0.42, 3.2], [0.48, 2.83]], 24, {n:40})); scene.add(F); }
      E.circle(31, -44, 3.2, 0.72);
      for (const [x, z] of [[22, -52], [40, -52], [22, -36], [40, -36]]) { const pg = VEG.palm({kind:'date', h:rand(8.5, 9.5)}); pg.rotation.y = Math.random() * 6; pg.position.set(x, 0, z); G.add(pg); E.circle(x, z, 0.35); }
      for (const [x, z] of [[18, -56], [26, -56], [36, -56], [44, -56], [18, -32], [26, -32], [36, -32], [44, -32], [44, -44]]) orangeTree(x, z, G); }
    for (const [x, z] of [[-9.5, 70], [9.5, 52], [-9.5, 30], [9.5, 12], [-9.5, -24], [9.5, -8], [-9.5, -66], [9.5, -72]]) orangeTree(x, z, G);
    for (const [x, z] of [[4.2, 68], [-4.2, 50], [4.2, 30], [-4.2, 8], [4.2, -24], [-4.2, -48], [4.2, -64]]) for (const dz of [-1.5, 1.5]) { // café terraces under parasols
      OBJ.put(G, OBJ.bistroTable(dz < 0 ? 'marble' : 'wood'), x, 0, z + dz, dz); for (const a of [0.8, 2.4, 3.9, 5.5]) { if (a > 5 && dz < 0) continue; OBJ.put(G, OBJ.slatChair(0x2c3034, 0xa87040), x + Math.cos(a) * 0.72, 0, z + dz + Math.sin(a) * 0.72, -a - Math.PI / 2 + rand(-0.2, 0.2)); } OBJ.put(G, OBJ.cafe(dz < 0 ? 0xf4e8c8 : 0xc8392a, dz < 0 ? 0 : 0xf4ead4, {nobase:1}), x, 0, z + dz, 0.2); E.circle(x, z + dz, 0.95, 0.76); }
    for (const [x, z] of [[-1.9, 34], [1.9, -4], [-1.9, -60]]) { OBJ.put(G, KIT.geo('plinth', b => { b.mat('stone', 0.88, 0); b.rbox(1.0, 0.1, 1.0, 0.02, 0, 0.05, 0, 0x9a948a); b.rbox(0.86, 0.32, 0.86, 0.015, 0, 0.26, 0, 0xb0aa9e); b.rbox(0.96, 0.09, 0.96, 0.03, 0, 0.455, 0, 0xa8a296); return b; }), x, 0, z); E.box(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.5); } // plinths of the living statues
    for (let k = 0; k < 6; k++) { const b = makeVehicle('bike', 0xd6001c, {share:true, lod:true}); b.g.position.set(-11.3, 0, 46 + k * 0.8); b.g.rotation.y = Math.PI / 2 - 0.3; G.add(b.g); } mesh(CG.box, toon(0x3a3a3a), G, -11.75, 0.45, 48).scale.set(0.12, 0.9, 5.4); E.box(-12, -10.4, 45.4, 50.6, 1.0);
    for (const [x, z, ry] of [[10.7, 12.6, 0], [10.7, 7.0, 0], [-10.7, -44, Math.PI], [10.7, -76, 0]]) { const t = makeVehicle('taxiBA', 0x141414, {lod:true, region:'paris'}); t.g.position.set(x, 0, z); t.g.rotation.y = ry; G.add(t.g); E.box(x - 1, x + 1, z - 2.3, z + 2.3, 1.5); }
    { metro(G, 13.4, -8); E.box(13.4 - 0.95, 13.4 + 0.95, -8 - 2.15, -8 + 2.15, 1.0); E.circle(13.4, -8 + 2.4, 0.12); }
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('GRAN TEATRE', {w:512, h:74, bg:'#3a2a1a', color:'#f2d27a', size:48}), roughness:0.6})); sg.position.set(-15.12, 5.6, -22); sg.rotation.y = Math.PI / 2; G.add(sg); }
    // a small stage for the assembly (steps you can climb) and banners across the street
    { stage(); E.box(-3.5, 3.5, 86, 90, 1.0); for (let k = 0; k < 2; k++) E.box(-1.2, 1.2, 84.8 + k * 0.6, 85.4 + k * 0.6, 0.33 * (k + 1));
      for (const [z, t] of [[58, 'LA VIVIENDA ES UN DERECHO'], [10, "L'HABITATGE ÉS UN DRET · VAGA GENERAL"], [-46, 'BAJEMOS LOS ALQUILERES']]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.5), stdMat({map:textTex(t, {w:1024, h:70, bg:'#fffdf2', color:'#b8141e', size:44}), roughness:0.9})); b.position.set(0, 8.2, z); G.add(b); const bk = new THREE.Mesh(b.geometry, b.material); bk.position.set(0, 8.2, z - 0.02); bk.rotation.y = Math.PI; G.add(bk);   /* printed on both sides, so it never reads mirrored */ for (const s of [-1, 1]) mesh(CG.cyl, toon(0x2a2a2a), G, s * 13.2, 8.6, z).scale.set(0.01, 0.01, 0.01); } }
    // south end: the port monument (column with a statue), then the harbour, the beach and the sail-shaped hotel
    { const gr = surf('granite', 3, 1), bz0 = toon(0x3e4a44, {metalness:0.55, roughness:0.45}), MG = new THREE.Group();
      boxAt(13, 0.6, 13, 0, 0.3, -104, gr, {collide:true}); boxAt(10.5, 0.6, 10.5, 0, 0.9, -104, gr, {collide:true}); boxAt(8, 3.2, 8, 0, 2.8, -104, gr, {cast:true, collide:true}); E.box(-4, 4, -108, -100, 99);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, lx = Math.cos(a) * 6.2, lz = -104 + Math.sin(a) * 6.2, L = new THREE.Group(); OBJ.put(L, OBJ.lion(), 0, 0, 0, 0, 1.15); L.position.set(lx, 1.2, lz); L.rotation.y = Math.atan2(lx, lz + 104); MG.add(L); } // bronze lions on the steps
      const col = new THREE.Mesh(new THREE.LatheGeometry([[2.4, 0], [2.4, 0.8], [1.9, 1.2], [1.7, 2.2], [1.45, 36], [1.5, 37.4], [2.3, 38.2], [2.5, 39.2], [2.5, 39.8], [0, 39.8]].map(p => new THREE.Vector2(p[0], p[1])), 20), texMat(tex('flute', 64, 64, (g) => { g.fillStyle = '#4c5650'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * 8, 0, 3, 64); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(i * 8 + 4, 0, 2, 64); } }), 3, 1, {metalness:0.5, roughness:0.5})); col.position.set(0, 4.4, -104); col.castShadow = true; scene.add(col);
      OBJ.put(MG, OBJ.capital(), 0, 41.0, -104);
      scene.add(MG); MG.traverse(o => { if (o.isMesh) o.castShadow = true; });
      const st = makeChar({style:'short', top:0, legs:0, hair:0, longSleeve:true}); st.root.traverse(x => { if (x.isMesh) x.material = bz0; }); st.root.scale.setScalar(3.4); st.root.position.set(0, 47, -104); st.root.rotation.y = Math.PI * 0.85; scene.add(st.root); for (let i = 0; i < 20; i++) animChar(st, 0.05, 0, 'statue'); }
    {
      { const am = surf('asphalt', 40, 1); am.polygonOffset = true; am.polygonOffsetFactor = -1; am.polygonOffsetUnits = -2; plane(-260, 260, -124, -112, am, 0.0); }
      seaM = texMat(tex('sea', 256, 256, (g, w, h) => { g.fillStyle = '#2c7fae'; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { g.strokeStyle = pick(['rgba(255,255,255,.16)', 'rgba(20,70,120,.3)', 'rgba(120,200,230,.2)', 'rgba(255,255,255,.08)']); g.lineWidth = rand(1, 2.4); const x = rand(0, w), y = rand(0, h), l = rand(8, 30); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + rand(-3, 3), x + l, y); g.stroke(); } }), 90, 50, {roughness:0.22, metalness:0.25});
      plane(-1400, 1400, -1300, -124, seaM, SEA).userData.flat = true; boxAt(330, 2.2, 1.2, -95, -0.95, -124.4, surf('granite', 80, 1)); boxAt(900, 2.2, 1.2, 880, -0.95, -124.4, surf('granite', 200, 1)); // the sea lies below the quay wall
      { const bg = new THREE.PlaneGeometry(360, 62, 1, 1), beach = new THREE.Mesh(bg, surf('sand', 30, 5)); beach.rotation.x = -Math.PI / 2 - Math.atan2(0.25 - SEA, 62); beach.position.set(250, (SEA - 0.25) / 2 + 0.02, -155); beach.receiveShadow = true; beach.userData.flat = true; scene.add(beach); // the sand slopes down into the water
        const foam = new THREE.Mesh(new THREE.PlaneGeometry(360, 2.4), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.55, depthWrite:false})); foam.rotation.x = -Math.PI / 2; foam.position.set(250, SEA + 0.05, -176.4); foam.userData.flat = true; scene.add(foam); foamM = foam; }
      // Barceloneta: seafront promenade with palms, parasols and loungers, beach bars, volleyball, the golden fish, two towers, the harbour cable car
      const prom = new THREE.Mesh(new THREE.PlaneGeometry(380, 9), texMat(tileT(), 100, 3, {roughness:0.9})); prom.rotation.x = -Math.PI / 2; prom.position.set(250, 0.03, -121); scene.add(prom);
      const BI = (geo, mat, list) => { const im = new THREE.InstancedMesh(geo, mat, list.length), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color(); list.forEach((it, i) => { e.set(it[7] || 0, it[6] || 0, it[8] || 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(it[0], it[1], it[2]), q, new THREE.Vector3(it[3], it[4], it[5])); im.setMatrixAt(i, m4); if (it[9] !== undefined) im.setColorAt(i, c.set(it[9]).convertSRGBToLinear()); }); im.frustumCulled = false; im.userData.flat = true; scene.add(im); return im; };
      const trunk = [], frond = [], umb = [], pole = [], bed = [];
      for (let x = 70; x < 430; x += 13) { const z = -117; const pg = VEG.palm({kind:'date', h:rand(7.5, 9)}); pg.position.set(x, 0, z); pg.rotation.y = Math.random() * 6; bake(pg); }
      for (let i = 0; i < 90; i++) { const x = rand(75, 425), z = rand(-168, -130), c = pick([0xd6304a, 0xf2c400, 0x2a7ad0, 0xffffff, 0xff7a10, 0x2a9a8a]); { const u = OBJ.put(scene, OBJ.beach(c, pick([0xffffff, 0xf4ecd8]), pick([0.1, -0.12, 0.05])), x, BY(z), z, rand(0, 6)); bake(u); } for (const s of [-1, 1]) bake(OBJ.put(scene, OBJ.lounger(...pick([[0xffffff, 0x2a7ad0], [0x2a7ad0, 0xffffff], [0xf2c400, 0xffffff]])), x + s * 0.95, BY(z + 0.6), z + 0.6, rand(-0.2, 0.2))); }
      BI(CG.cyl, toon(0x8b6e4e), trunk); BI(CG.sph, toon(0x3f8a3a), frond); BI(CG.cone, toon(0xffffff, {roughness:0.8}), umb); BI(CG.cyl, toon(0xd8d8d8), pole); BI(CG.box, toon(0xffffff, {roughness:0.9}), bed);
      for (const x of [120, 210, 300, 390]) { boxAt(9, 3, 5, x, 1.5, -128, toon(0xf4efe2)); boxAt(10, 0.25, 6.4, x, 3.1, -128, toon(pick([0x2a7ad0, 0xd6304a, 0x1d7a5a]))); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), stdMat({map:textTex('XIRINGUITO', {w:256, h:44, bg:'#141414', color:'#ffd27a', size:30})})); s2.position.set(x, 2.3, -125.4); scene.add(s2); }
      for (const x of [165, 255, 345]) { for (const s of [-1, 1]) mesh(CG.cyl, toon(0xf2c400), scene, x + s * 4.5, 1.2 + BY(-150), -150).scale.set(0.06, 2.4, 0.06); const net = mesh(CG.box, stdMat({color:0xffffff, transparent:true, opacity:0.5}), scene, x, 1.9 + BY(-150), -150); net.scale.set(9, 0.9, 0.02); }
      { const gold = stdMat({color:0xd8a030, metalness:0.9, roughness:0.3}); const f = mesh(CG.sph, gold, scene, 470, 20, -135); f.scale.set(26, 9, 5); f.rotation.z = 0.12; const tl = mesh(CG.cone, gold, scene, 446, 19, -135); tl.scale.set(7, 12, 3); tl.rotation.z = -Math.PI / 2; for (const k of [-1, 1]) mesh(CG.box, toon(0x8a8a86), scene, 470 + k * 10, 6, -135).scale.set(1.5, 12, 1.5);
        boxAt(26, 140, 26, 500, 70, -100, toon(0x6f8fa8, {metalness:0.5, roughness:0.2})); boxAt(26, 140, 26, 540, 70, -100.5, toon(0xd8d4c8)); }
      { for (const [x, hh] of [[-150, 70], [150, 80]]) bake(OBJ.put(scene, OBJ.lattice(hh, 11, 5), x, 0, -210));
        const cab = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-150, 68, -210), new THREE.Vector3(150, 78, -210), new THREE.Vector3(-150, 68, -210), new THREE.Vector3(-420, 110, -160)]), new THREE.LineBasicMaterial({color:lin(0x2a2a2a)})); cab.position.z = 0; cab.userData.flat = true; scene.add(cab);
        gondola = OBJ.put(scene, OBJ.cableCar(), 0, 70, -210, 0, 1.25); }
      boats = []; for (let i = 0; i < 7; i++) { const b = new THREE.Group(); OBJ.put(b, OBJ.yacht(pick([0xffffff, 0xf4e8c8, 0xe85a4a]), pick([0xf6f6f2, 0x24406e])), 0, 0, 0, 0, 1.15); b.position.set(rand(-200, 520), SEA + 0.25, rand(-420, -200)); b.rotation.y = Math.PI / 2; scene.add(b); boats.push({b, sp:rand(1.5, 4) * (i % 2 ? 1 : -1)}); }
      { const wd = new THREE.Mesh(new THREE.PlaneGeometry(7, 80), toon(0xa8793f, {roughness:0.9})); wd.rotation.x = -Math.PI / 2; wd.position.set(0, 0.5, -164); scene.add(wd); for (const s of [-1, 1]) boxAt(0.15, 1, 80, s * 3.5, 1.0, -164, toon(0xe8e8e8)); } // wooden walkway over the water
      for (let z = -128; z > -204; z -= 8) for (const sx of [-3, 3]) mesh(CG.cyl, toon(0x6a5238), scene, sx, -0.6, z).scale.set(0.3, 2.4, 0.3);
      boxAt(70, 2.6, 46, 338, SEA + 0.9, -226, surf('granite', 12, 8)); // jetty under the sail-shaped hotel
      { const hull = toon(0xf6f6f2, {roughness:0.5}), cx = -330, cz = -330; const hl = mesh(CG.box, toon(0x1d2f4a, {roughness:0.6}), scene, cx, SEA + 4, cz); hl.scale.set(150, 9, 22); const bow = mesh(CG.cone, toon(0x1d2f4a, {roughness:0.6}), scene, cx + 86, SEA + 4, cz); bow.scale.set(11, 22, 4.5); bow.rotation.z = -Math.PI / 2; for (let k = 0; k < 5; k++) mesh(CG.box, hull, scene, cx - 4 - k * 2, SEA + 10.5 + k * 3.2, cz).scale.set(132 - k * 12, 3, 20 - k * 1.2); const wn = stdMat({map:tex('ship', 256, 32, (g) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, 256, 32); g.fillStyle = '#2a4a6a'; for (let i = 0; i < 32; i++) g.fillRect(i * 8 + 1, 10, 5, 12); })}); wn.map.repeat.set(4, 1); for (let k = 0; k < 4; k++) for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(120 - k * 12, 2.2), wn); w.position.set(cx - 4 - k * 2, SEA + 10.6 + k * 3.2, cz + sd * (10.05 - k * 0.6)); if (sd < 0) w.rotation.y = Math.PI; w.userData.flat = true; scene.add(w); }
        const fn = mesh(CG.cyl, toon(0xd6001c), scene, cx - 30, SEA + 30, cz); fn.scale.set(9, 10, 6); mesh(CG.cyl, toon(0x141414), scene, cx - 30, SEA + 35.4, cz).scale.set(9.2, 1.4, 6.2);
        const cr = toon(0xc8402a, {roughness:0.6}); for (const gx of [-560, -500, -440]) { for (const [a, b] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) mesh(CG.box, cr, scene, gx + a, 22, -170 + b).scale.set(1.6, 44, 1.6); mesh(CG.box, cr, scene, gx, 44, -170).scale.set(22, 2.4, 22); const bm = mesh(CG.box, cr, scene, gx, 47, -200); bm.scale.set(3, 2.4, 96); mesh(CG.box, cr, scene, gx, 58, -176).scale.set(2, 22, 2); } boxAt(260, 3, 110, -500, 0.2, -178, surf('concrete', 30, 12));
        for (let i = 0; i < 40; i++) { const m = mesh(CG.box, toon(pick([0xc8203a, 0x1d5fb0, 0x2f8a4a, 0xe86a10, 0xf2c400, 0x8a8a8a])), scene, -600 + (i % 10) * 20 + rand(-2, 2), 3 + (i % 3) * 2.6, -150 + (i / 10 | 0) * 9); m.scale.set(12, 2.6, 2.5); } }
      for (let i = 0; i < 16; i++) { const m = mesh(CG.box, toon(0xf4f4f0), scene, rand(-120, -20), SEA + 0.5, rand(-170, -135)); m.scale.set(2, 1.2, rand(6, 12)); m.rotation.y = rand(0, 3); mesh(CG.cyl, toon(0xc8ccd0), scene, m.position.x, 5, m.position.z).scale.set(0.08, 10, 0.08); } // marina
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(26, 0); sh.quadraticCurveTo(30, 60, 2, 98); sh.lineTo(0, 98); const sail = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth:14, bevelEnabled:false}), stdMat({map:tex('sailglass', 128, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe0f4'); gr.addColorStop(1, '#5f8fb0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(20,40,60,.35)'; g.fillRect(0, y, w, 1.5); } for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(x, 0, 1, h); } }), roughness:0.1, metalness:0.6})); sail.geometry.attributes.uv.array.forEach((v, i, a) => a[i] = v / (i % 2 ? 98 : 26)); sail.position.set(330, 0, -235); sail.rotation.y = -0.5; scene.add(sail); }
    // background city: blocks on both sides, the basilica with its spindle towers (east), hills (north / west)
    { const fm = [0, 1, 2, 3, 4, 5].map(i => texMat(facade(i), 3, 1, {roughness:0.9}));
      { // the Eixample grid behind the Rambla: square blocks with chamfered corners, inner courtyards, tree-lined streets
        const roofT = tex('eixroof', 128, 128, (g, w, h) => { g.fillStyle = '#b89a84'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.14, 2); g.fillStyle = '#6f6a62'; g.fillRect(30, 30, 68, 68); g.fillStyle = '#5a7a4a'; g.fillRect(40, 40, 22, 22); g.fillStyle = '#8a857c'; g.fillRect(66, 44, 24, 18); g.fillRect(44, 70, 40, 18); for (let i = 0; i < 26; i++) { g.fillStyle = pick(['#d8d2c4', '#8a4a3a', '#e8e2d2']); g.fillRect(rand(2, 120), rand(2, 24), rand(3, 8), rand(3, 6)); g.fillRect(rand(2, 22), rand(2, 120), rand(3, 6), rand(3, 8)); g.fillRect(rand(100, 122), rand(2, 120), rand(3, 6), rand(3, 8)); g.fillRect(rand(2, 120), rand(100, 122), rand(3, 8), rand(3, 6)); } }), roofM = stdMat({map:roofT, roughness:0.95});
        const fm5 = [0, 1, 2, 3, 4, 5].map(EIX), lists = [[], [], [], [], [], []], trees = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(); let n = 0;
        for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) for (let j = 0; j < 11; j++) { const x = sd * (64 + i * 54), z = -72 + j * 54; if (Math.abs(x) < 100 && z > ZN - 12 && z < 300) continue; const h = rand(17, 24); lists[n++ % 6].push([x, h / 2 - 2, z, 40, h + 4, 40]);
          for (const [a, b] of [[-24, -24], [24, -24], [-24, 24], [24, 24], [0, -25], [0, 25], [-25, 0], [25, 0]]) trees.push([x + a, 4.5, z + b, 2.6, 3.4, 2.6]); }
        lists.forEach((L, k) => { if (!L.length) return; const im = new THREE.InstancedMesh(CG.box, [fm5[k], fm5[k], roofM, roofM, fm5[k], fm5[k]], L.length); L.forEach((it, i) => { m4.compose(v3.set(it[0], it[1], it[2]), q.identity(), sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); });
        { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), surf('leaves', 2, 2, {color:0x8eb070}), trees.length); trees.forEach((it, i) => { m4.compose(v3.set(it[0], it[1], it[2]), q.identity(), sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); } }
      const st = surf('stone', 2, 6, {color:0xd8c09a, roughness:0.9}), spire = (x, z, h, r) => { lathe([[r, 0], [r * 0.92, h * 0.45], [r * 0.6, h * 0.8], [r * 0.22, h * 0.95], [0, h]], 0, x, z, 1, 1, 0, st); mesh(CG.sph, toon(0xf2c400), scene, x, h + 0.6, z).scale.set(r * 0.3, r * 0.3, r * 0.3); };
      const bx = 0, bz = 232; { // the basilica of the Sagrada Família: the Nativity front with its three deep portals, the cypress and four perforated bell towers crowned in mosaic,
        // the nave with stained glass, buttress pinnacles crowned with fruit, the apse, the tower of Jesus with its cross, the towers of Mary and the four evangelists, the Passion towers behind, two tower cranes
        const PT = [], MT = {}, eu = new THREE.Euler(), qq = new THREE.Quaternion(), LS = new THREE.SphereGeometry(1, 7, 5), LC = new THREE.CylinderGeometry(1, 1, 1, 10), LK = new THREE.ConeGeometry(1, 1, 10);
        const add = (geo, key, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => PT.push({geo, mat:key, m:new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), qq.setFromEuler(eu.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz))});
        const B = (key, x, y, z, sx, sy, sz, ry = 0) => add(CG.box, key, x, y, z, sx, sy, sz, 0, ry);
        const sand = tex('sfsand', 128, 128, (g, w, h) => { g.fillStyle = '#cdb48c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 2); for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(90,70,40,.14)'; g.fillRect(rand(0, w), rand(0, h), rand(1, 3), rand(10, 50)); } });
        const towT = tex('sftower', 128, 256, (g, w, h) => { g.fillStyle = '#d2ba92'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 2); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(80,60,30,.22)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,240,210,.25)'; g.fillRect(x + 3, 0, 2, h); }
          for (let y = 6; y < h; y += 14) for (let x = 0; x < w; x += 16) { const o = (y * 0.6) % 16; g.fillStyle = '#2a2016'; g.beginPath(); g.moveTo(x + o + 5, y); g.lineTo(x + o + 12, y + 3); g.lineTo(x + o + 12, y + 10); g.lineTo(x + o + 5, y + 7); g.fill(); } });
        const glassT = tex('sfglass', 64, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) { g.fillStyle = pick(['#c8203a', '#2a6ad0', '#f2c400', '#2a9a5a', '#e8701a', '#6a3ab0', '#3ab0c8']); g.fillRect(x, y, 8, 8); } g.fillStyle = 'rgba(20,16,12,.8)'; for (let x = 0; x <= w; x += 16) g.fillRect(x - 1, 0, 2, h); for (let y = 0; y <= h; y += 16) g.fillRect(0, y - 1, w, 2); });
        const sm = (t, rx, ry, extra) => { const c = t.clone(); c.needsUpdate = true; c.repeat.set(rx, ry); return stdMat(Object.assign({map:c, roughness:0.9}, extra || {})); };
        MT.stone = sm(sand, 1, 1); MT.old = sm(sand, 1, 1, {color:0xc8b8a0}); MT.tower = sm(towT, 3, 10); MT.glass = sm(glassT, 1, 1, {emissive:0xffffff, emissiveMap:glassT, emissiveIntensity:0.35, roughness:0.3});
        const col = (c, o) => { const k = 'c' + c.toString(16); if (!MT[k]) MT[k] = toon(c, Object.assign({roughness:0.5}, o || {})); return k; };
        const DARK = col(0x1a140e), RED = col(0xc8202a, {roughness:0.35}), GOLD = col(0xe8b020, {roughness:0.3, metalness:0.3}), WHITE = col(0xf4f0e6, {roughness:0.3}), GREEN = col(0x3a7a3a, {roughness:0.6}), BRONZE = col(0x3a4a34, {metalness:0.5, roughness:0.45});
        const lathe = (pts, key, x, y, z, seg = 14) => add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg), key, x, y, z);
        const portalAt = (x, z, w, h, layers) => { // receding parabolic archivolts, bronze doors, stained glass above, dripping stone on the arches
          for (let i = 0; i < layers; i++) { const ow = w + (layers - i) * 1.6, oh = h + (layers - i) * 1.8, iw = w + (layers - i - 1) * 1.6, ih = h + (layers - i - 1) * 1.8, sh = new THREE.Shape(); sh.moveTo(-ow / 2, 0);
            for (let k = 0; k <= 18; k++) { const t = k / 18; sh.lineTo(-ow / 2 + ow * t, oh * (1 - Math.pow(Math.abs(2 * t - 1), 2.4))); } sh.lineTo(ow / 2, 0); sh.lineTo(iw / 2, 0);
            for (let k = 18; k >= 0; k--) { const t = k / 18; sh.lineTo(-iw / 2 + iw * t, ih * (1 - Math.pow(Math.abs(2 * t - 1), 2.4))); } sh.lineTo(-ow / 2, 0);
            add(new THREE.ExtrudeGeometry(sh, {depth:1.0, bevelEnabled:false, curveSegments:4}), i % 2 ? 'old' : 'stone', x, 0, z - (layers - i) * 1.0);
            for (let k = 1; k < 18; k += 2) { const t = k / 18; add(LK, 'old', x - iw / 2 + iw * t, ih * (1 - Math.pow(Math.abs(2 * t - 1), 2.4)) - 0.6, z - (layers - i) * 1.0 + 0.5, 0.28, 1.2, 0.28, Math.PI); } }
          const ds = new THREE.Shape(); ds.moveTo(-w / 2, 0); for (let k = 0; k <= 18; k++) { const t = k / 18; ds.lineTo(-w / 2 + w * t, h * (1 - Math.pow(Math.abs(2 * t - 1), 2.4))); } ds.lineTo(w / 2, 0);
          add(new THREE.ShapeGeometry(ds), DARK, x, 0, z + 0.2, 1, 1, 1, 0, Math.PI); add(new THREE.ShapeGeometry(ds), 'glass', x, h * 0.42, z + 0.15, 0.8, 0.5, 1, 0, Math.PI); add(CG.box, 'glass', x, h * 0.62, z - 0.05, w * 0.55, h * 0.3, 0.05);
          B(BRONZE, x, h * 0.22, z - 0.1, w * 0.62, h * 0.44, 0.2); for (let k = -2; k <= 2; k++) B(BRONZE, x + k * w * 0.11, h * 0.22, z - 0.22, 0.08, h * 0.42, 0.06); B(col(0xa88a4a, {metalness:0.6, roughness:0.4}), x, h * 0.46, z - 0.2, w * 0.66, 0.25, 0.1);
          B('stone', x, h * 0.45, z - 0.3, 0.5, h * 0.9, 0.5); // the trumeau
        };
        const blobs = (x0, x1, y0, y1, z, n, key = 'old') => { for (let i = 0; i < n; i++) { const r = rand(0.18, 0.55), x = rand(x0, x1), y = rand(y0, y1); add(LS, key, x, y, z + rand(-0.6, 0.4), r, r * rand(0.9, 2.2), r * 0.8); if (Math.random() < 0.3) add(LK, key, x, y - r - 0.5, z + rand(-0.3, 0.3), r * 0.5, 1.2, r * 0.5, Math.PI); } }; // sculpture: carved figures, foliage and dripping stone // sculpture: clouds of carved figures and foliage
        const crown = (x, y, z, R) => { // the mosaic pinnacle of a bell tower: stem, mitre, gold rings, a cross of arms with white balls
          add(LC, GOLD, x, y + 1.5, z, R * 0.42, 3, R * 0.42); lathe([[0, 0], [R * 0.62, 0.4], [R * 0.7, 2.5], [R * 0.5, 5.5], [R * 0.2, 7.5], [0, 8]], RED, x, y + 3, z, 8);
          for (const yy of [4.2, 6.4]) add(CG.box, WHITE, x, y + yy, z, R * 1.0, 0.25, 0.25, 0, Math.PI / 4), add(CG.box, WHITE, x, y + yy, z, R * 1.0, 0.25, 0.25, 0, -Math.PI / 4);
          add(new THREE.TorusGeometry(1, 0.12, 5, 16), GOLD, x, y + 3.4, z, R * 0.66, R * 0.66, R * 0.66, Math.PI / 2);
          for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; add(CG.box, GOLD, x + Math.cos(a) * R * 0.55, y + 9.5, z + Math.sin(a) * R * 0.55, R * 1.1, 0.5, 0.5, 0, -a); add(LS, WHITE, x + Math.cos(a) * R * 1.1, y + 9.5, z + Math.sin(a) * R * 1.1, R * 0.28, R * 0.28, R * 0.28);
            for (const dy of [-0.8, 0.8]) add(LS, WHITE, x + Math.cos(a) * R * 0.75, y + 9.5 + dy, z + Math.sin(a) * R * 0.75, R * 0.16, R * 0.16, R * 0.16); }
          add(LC, GOLD, x, y + 9.5, z, R * 0.3, 3.2, R * 0.3); add(LS, WHITE, x, y + 11.6, z, R * 0.42, R * 0.42, R * 0.42); add(CG.box, GOLD, x, y + 12.8, z, 0.25, 1.4, 0.25); add(CG.box, GOLD, x, y + 13.0, z, 0.9, 0.25, 0.25); };
        const belltower = (x, z, H, R, y0) => { // perforated parabolic shaft rising from a square base, a sculpted niche ring, the mosaic crown
          B('stone', x, y0 / 2, z, 4.2, y0, 4.2); for (const s of [-1, 1]) B(DARK, x + s * 0.9, y0 * 0.7, z - 2.12, 0.5, y0 * 0.36, 0.1);
          const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push([R * Math.pow(1 - t * 0.93, 0.62), (H - y0 - 13) * t]); } lathe(pts, 'tower', x, y0, z, 16);
          add(new THREE.TorusGeometry(1, 0.1, 4, 18), 'stone', x, y0 + 0.4, z, R * 1.05, R * 1.05, R * 1.05, Math.PI / 2);
          const yn = y0 + (H - y0) * 0.22; for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, rr = R * Math.pow(1 - 0.22 * 0.93, 0.62); add(CG.box, DARK, x + Math.cos(a) * rr, yn, z + Math.sin(a) * rr, 0.9, 2.6, 0.9, 0, -a); add(LS, 'old', x + Math.cos(a) * (rr + 0.3), yn - 0.3, z + Math.sin(a) * (rr + 0.3), 0.32, 1.0, 0.32); add(LS, 'old', x + Math.cos(a) * (rr + 0.3), yn + 0.95, z + Math.sin(a) * (rr + 0.3), 0.26, 0.26, 0.26); } // apostles in niches
          crown(x, H - 13, z, R * 0.55); };
        // the nave, the aisles and the apse
        const ZF = -40, ZA = 30;
        B('stone', 0, 22.5, (ZF + ZA) / 2, 26, 45, ZA - ZF); for (const s of [-1, 1]) B('stone', s * 17.5, 15, (ZF + ZA) / 2, 9, 30, ZA - ZF);
        lathe([[13, 0], [13, 38], [11, 44], [7, 48], [0, 50]], 'stone', 0, 0, ZA, 18);
        for (let k = 0; k < 9; k++) { const a = Math.PI * (k / 8), x = Math.cos(a) * 15.5, z = ZA + Math.sin(a) * 15.5; lathe([[1.6, 0], [1.4, 30], [0.9, 40], [0, 52]], 'tower', x, 0, z, 10); for (let q = 0; q < 5; q++) add(LS, pick([RED, GOLD, col(0x2a9a5a), col(0x2a6ad0)]), x + rand(-0.6, 0.6), 52 + rand(-0.4, 0.6), z + rand(-0.6, 0.6), 0.6, 0.6, 0.6); } // apse chapels' pinnacles with mosaic fruit
        for (let z = ZF + 8; z < ZA - 2; z += 7.5) for (const s of [-1, 1]) {
          B(DARK, s * 22.05, 13, z, 0.2, 18, 3.2); B('glass', s * 22.12, 13, z, 0.05, 17, 2.8); B('stone', s * 22.2, 13, z, 0.1, 17.2, 0.25); add(LK, 'stone', s * 22.2, 23.8, z, 1.9, 3.6, 0.6); // aisle windows
          B(DARK, s * 13.05, 37, z, 0.2, 12, 2.6); B('glass', s * 13.12, 37, z, 0.05, 11.4, 2.2); // clerestory
          const pz = z + 3.75; if (pz < ZA - 1) { B('stone', s * 22.6, 14, pz, 1.4, 28, 1.4); lathe([[0.9, 0], [0.8, 6], [0.3, 11], [0, 12]], 'stone', s * 22.6, 28, pz, 8); for (let q = 0; q < 6; q++) add(LS, pick([RED, GOLD, col(0xe8701a), col(0x6a3ab0), col(0x2a9a5a)]), s * 22.6 + rand(-0.7, 0.7), 40 + rand(-0.3, 0.8), pz + rand(-0.7, 0.7), 0.55, 0.55, 0.55);
            B('stone', s * 13.4, 40, pz, 0.8, 10, 0.8); lathe([[0.6, 0], [0.4, 5], [0, 7]], 'stone', s * 13.4, 45, pz, 8); for (let q = 0; q < 4; q++) add(LS, pick([RED, GOLD, WHITE]), s * 13.4 + rand(-0.4, 0.4), 52 + rand(0, 0.5), pz + rand(-0.4, 0.4), 0.4, 0.4, 0.4); } } // buttresses, pinnacles crowned with fruit
        for (let z = ZF + 6; z < ZA; z += 6) { lathe([[1.2, 0], [0.9, 3], [0, 5]], 'stone', 0, 45, z, 8); } // lanterns on the ridge
        // the Nativity front: a wall of carved stone with three portals, sculpture, the cypress with doves
        B('old', 0, 19, ZF - 0.5, 44, 38, 1); portalAt(0, ZF - 1.3, 6, 20, 4); for (const s of [-1, 1]) portalAt(s * 14.5, ZF - 1.3, 3.6, 14, 3);
        blobs(-7, 7, 27, 37, ZF - 3, 220); for (const s of [-1, 1]) blobs(s * 10.5, s * 18.5, 20, 30, ZF - 2.5, 110);
        for (let i = 0; i < 9; i++) { const hw = 8.5 * (1 - i / 9.5); B('old', 0, 37 + i * 2, ZF - 1.5, hw * 2, 2, 2.4 - i * 0.15); blobs(-hw, hw, 36.5 + i * 2, 38.5 + i * 2, ZF - 2.8, 26 - i * 2); } // the sculpted gable under the cypress
        for (let x = -20; x <= 20; x += 2.5) { if (Math.abs(x) < 9) continue; lathe([[0.45, 0], [0.3, 1.6], [0, 2.6]], 'old', x, 38, ZF - 0.6, 6); add(LS, pick([WHITE, GOLD]), x, 40.8, ZF - 0.6, 0.3, 0.3, 0.3); } // a crest of little pinnacles
        for (const s of [-1, 1]) for (const x of [s * 7.0, s * 9.5]) { lathe([[0.7, 0], [0.5, 1], [0.55, 14], [1.4, 16.5], [0.4, 17]], 'stone', x, 0, ZF - 1.9, 10); add(LS, col(0x6a6a5a), x, 0.5, ZF - 1.9, 1.3, 0.6, 1.6); } // palm-trunk columns standing on turtles
        add(LK, GREEN, 0, 58, ZF - 1.5, 3.2, 14, 3.2); for (let k = 0; k < 12; k++) { const a = rand(0, 6.28), t = rand(0, 1); add(LS, WHITE, Math.cos(a) * 3.2 * (1 - t) * 1.05, 51 + t * 14, ZF - 1.5 + Math.sin(a) * 3.2 * (1 - t) * 1.05, 0.45, 0.32, 0.6); } // cypress of life with its doves
        add(CG.box, RED, 0, 66.5, ZF - 1.5, 0.4, 3, 0.4); add(CG.box, RED, 0, 67.2, ZF - 1.5, 1.8, 0.4, 0.4);
        for (const [x, H] of [[-21, 100], [-8.25, 112], [8.25, 112], [21, 100]]) belltower(x, ZF + 1, H, 3.8, 38); // the four bell towers of the Nativity
        for (const [x, H] of [[-19, 92], [-8, 104], [8, 104], [19, 92]]) belltower(x, 22, H, 3.8, 36); // the Passion towers behind
        // the central towers: Jesus with the cross, Mary with the star, the four evangelists
        { const t = (x, z, H, R, y0, n = 16) => { const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([R * Math.pow(1 - u * 0.95, 0.55) * (1 + 0.04 * Math.sin(u * 40)), (H - y0) * u]); } lathe(pts, 'tower', x, y0, z, 18); };
          t(0, -6, 158, 9, 45); add(CG.box, WHITE, 0, 163, -6, 1.2, 10, 1.2); for (const [a, b] of [[1, 0], [0, 1]]) add(CG.box, WHITE, 0, 165, -6, 0.6 + a * 6.4, 1.2, 0.6 + b * 6.4); add(LS, col(0xbfe0ff, {emissive:0xa0d0ff, emissiveIntensity:0.6}), 0, 165, -6, 1.3, 1.3, 1.3);
          for (const [dx, dz] of [[-10, -14], [10, -14], [-10, 4], [10, 4]]) { t(dx, dz, 128, 5, 45, 12); add(LS, pick([GOLD, WHITE]), dx, 130, dz, 1.6, 1.6, 1.6); add(new THREE.TorusGeometry(1, 0.15, 4, 14), GOLD, dx, 129, dz, 2.2, 2.2, 2.2, Math.PI / 2); }
          t(0, 18, 138, 6.5, 45); const st = col(0xf4f8ff, {emissive:0xcfe4ff, emissiveIntensity:0.7}); add(LS, st, 0, 141, 18, 1.4, 1.4, 1.4); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; add(LK, st, Math.cos(a) * 1.8, 141 + Math.sin(a) * 1.8, 18, 0.4, 1.6, 0.4, 0, 0, a - Math.PI / 2); } }
        // two tower cranes still at work
        for (const k of [0, 1]) { const cx = 30 + k * 12, cz = -22 + k * 34, Hc = 175, Y = col(0xf2c400); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B(Y, cx + a, Hc / 2, cz + b, 0.25, Hc, 0.25);
          for (let y = 3; y < Hc; y += 3) { B(Y, cx, y, cz - 1, 2, 0.15, 0.15); B(Y, cx, y, cz + 1, 2, 0.15, 0.15); B(Y, cx - 1, y, cz, 0.15, 0.15, 2); B(Y, cx + 1, y, cz, 0.15, 0.15, 2); add(CG.box, Y, cx, y + 1.5, cz - 1, 0.12, 3.6, 0.12, 0, 0, 0.59); add(CG.box, Y, cx + 1, y + 1.5, cz, 0.12, 3.6, 0.12, 0.59); }
          const dir = k ? -1 : 1, L = 50; for (let x = 0; x < L; x += 2.5) { B(Y, cx + dir * (x + 1.25), Hc + 0.2, cz - 0.6, 2.5, 0.15, 0.15); B(Y, cx + dir * (x + 1.25), Hc + 0.2, cz + 0.6, 2.5, 0.15, 0.15); B(Y, cx + dir * (x + 1.25), Hc + 1.6, cz, 2.5, 0.15, 0.15); add(CG.box, Y, cx + dir * (x + 0.6), Hc + 0.9, cz, 0.1, 1.7, 0.1, 0, 0, dir * 0.8); }
          for (let x = 0; x < 18; x += 2.5) { B(Y, cx - dir * (x + 1.25), Hc + 0.2, cz - 0.6, 2.5, 0.15, 0.15); B(Y, cx - dir * (x + 1.25), Hc + 0.2, cz + 0.6, 2.5, 0.15, 0.15); } B(col(0x8a8a86), cx - dir * 15, Hc - 1.2, cz, 3, 2.4, 1.6);
          B(Y, cx, Hc + 5, cz, 0.6, 10, 0.6); add(CG.box, Y, cx + dir * 12, Hc + 5.2, cz, 0.08, 26, 0.08, 0, 0, dir * 1.18); add(CG.box, Y, cx - dir * 8, Hc + 5, cz, 0.08, 18, 0.08, 0, 0, -dir * 1.0); B(col(0x2a6ad0), cx + dir * 1.8, Hc - 1.5, cz, 2, 2.2, 1.8);
          const hx = cx + dir * (18 + k * 14); B(col(0x2a2a2a), hx, Hc - 30, cz, 0.05, 60, 0.05); B(Y, hx, Hc - 60.5, cz, 0.8, 1, 0.5); }
        const geos = vxMerge(PT), SF = new THREE.Group(); SF.position.set(bx, 0, bz); for (const k in geos) { const m = new THREE.Mesh(geos[k], MT[k]); m.castShadow = true; m.receiveShadow = true; SF.add(m); } scene.add(SF); }
      plane(-70, 70, ZN + 3, 190, surf('grass', 14, 9), 0.0); plane(-5, 5, ZN + 3, 190, texMat(tileT(), 5, 45, {roughness:0.9}), 0.03); // the square in front of the basilica: lawn, pond, trees
      { const pond = new THREE.Mesh(new THREE.CircleGeometry(16, 64), DRESS.water(0x2f6a72, {scale:0.8})); pond.rotation.x = -Math.PI / 2; pond.position.set(-30, 0.05, 150); pond.scale.set(1.5, 1, 1); scene.add(pond);
        for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * rand(9, 64), z = rand(ZN + 8, 186); if (Math.hypot((x + 30) / 1.5, z - 150) < 18) continue; const tg = VEG.tree({h:rand(7.5, 9.5), r:rand(2.8, 3.4), kind:i % 3 ? 'round' : 'wide', color:0xa8cc90}); tg.position.set(x, 0, z); tg.rotation.y = Math.random() * 6; bake(tg); } }
      { // life in the square: gravel paths, a fountain with flower beds, the pond's stone rim and reeds, benches, lamps, hedges, a kiosk, parked tour coaches, visitors, cranes over the basilica
        const Q = new THREE.Group(), gravel = surf('sand', 3, 14, {color:0xd8c8a8}), stone = surf('granite', 2, 1), iron = toon(0x1c1c1c, {metalness:0.6}), wd = toon(0x8a5a2a, {roughness:0.8});
        plane(-64, 64, 138, 142, surf('sand', 30, 1, {color:0xd8c8a8}), 0.02); for (const sx of [-1, 1]) { const pth = plane(sx * 30 - 2, sx * 30 + 2, ZN + 6, 186, gravel, 0.02); }
        { const fz = 140, F = new THREE.Group(); F.position.set(0, 0, fz); F.scale.setScalar(1.75); OBJ.put(F, OBJ.fountainStone(2.9)); const w = DRESS.water(0x3a8aa4, {jets:[[0, fz, 3]]}); for (const [r, y] of [[2.7, 0.62], [1.36, 1.965], [0.7, 2.805]]) { const d = new THREE.Mesh(new THREE.CircleGeometry(r, 44), w); d.rotation.x = -Math.PI / 2; d.position.y = y; d.receiveShadow = true; F.add(d); } F.add(DRESS.falls([[1.5, 2.03], [1.62, 1.85], [1.7, 1.4], [1.74, 0.64]], 48), DRESS.falls([[0.78, 2.85], [0.88, 2.7], [0.94, 2.3], [0.97, 1.98]], 40), DRESS.falls([[0.03, 3.38], [0.05, 3.75], [0.14, 3.9], [0.3, 3.7], [0.42, 3.2], [0.48, 2.83]], 24, {n:40})); Q.add(F);
          for (let k = 0; k < 8; k++) { const a2 = k / 8 * 6.283 + 0.39, fxp = Math.cos(a2) * 9, fzp = fz + Math.sin(a2) * 9; const bed = mesh(CG.cyl, toon(0x3a2616, {roughness:1}), Q, fxp, 0.1, fzp); bed.scale.set(2.2, 0.2, 2.2); VEG.flowers(Q, fxp, 0.2, fzp, 1.9, 14, k % 2 ? [0xe84a7a, 0xffffff, 0xf2c400] : [0xc84ae8, 0xff7a2a, 0xffffff], 0.16); const hb = VEG.bush({r:0.9, lobes:3, sprigs:6, color:0x8ab878}); hb.position.set(fxp, 0.1, fzp); Q.add(hb); } }
        { const rim = new THREE.Mesh(new THREE.TorusGeometry(16, 0.35, 6, 48), stone); rim.rotation.x = Math.PI / 2; rim.scale.set(1.5, 1, 1); rim.position.set(-30, 0.15, 150); Q.add(rim);
          for (let k = 0; k < 14; k++) { const a2 = rand(0, 6.283); VEG.rosette({into:Q, x:-30 + Math.cos(a2) * 22.5, z:150 + Math.sin(a2) * 15, y:0.05, kind:'broad', up:true, n:5, len:rand(1.2, 1.8), color:0xb8d8a0}); }
          for (let k = 0; k < 9; k++) { const pad = OBJ.put(Q, OBJ.lily(k % 3, k % 3 === 0), 0, 0, 0, rand(0, 6), rand(0.8, 1.3)); pad.position.set(-30 + rand(-18, 18), 0.08, 150 + rand(-11, 11)); }
          for (let k = 0; k < 5; k++) { const dk = new THREE.Group(), dx = -30 + rand(-16, 16), dz = 150 + rand(-10, 10); OBJ.put(dk, OBJ.duck(k % 2), 0, 0, 0, 0, 1.15); dk.position.set(dx, 0.05, dz); dk.rotation.y = rand(0, 6); Q.add(dk); } }
        const bench = (x, z, ry) => { OBJ.put(Q, OBJ.bench(1.9, 0x8a5a2a, 0x24282c), x, 0, z, ry); };
        for (const z of [108, 122, 158, 172]) for (const sx of [-1, 1]) { bench(sx * 6.4, z, -sx * Math.PI / 2); lamp(sx * 6.8, z + 7, Q); }
        for (const z of [112, 128, 152, 168, 182]) for (const sx of [-1, 1]) { bench(sx * 30 + (z % 16 ? 2.8 : -2.8), z, (z % 16 ? -1 : 1) * Math.PI / 2); }
        for (let z = ZN + 8; z < 186; z += 2.2) for (const sx of [-1, 1]) { if (Math.abs(z - 140) < 4) continue; const hg = mesh(CG.blob, VEG.leaf(0x88b070), Q, sx * 5.6, 0.45, z); hg.scale.set(0.5, 0.55, 1.2); } // clipped hedges along the central walk
        kiosk(14, 118, Q, true); kiosk(-14, 164, Q, false);
        for (const [x, z, col] of [[52, 112, 0xd6304a], [52, 126, 0x1d5fb0], [52, 140, 0xf2f2f2]]) { const v = makeVehicle('bus', col, {lod:1}); v.g.position.set(x, 0, z); v.g.rotation.y = 0; Q.add(v.g); }
        for (const [x, z, c2] of [[19, 122, 0xd6304a], [22.5, 118, 0xf2c400], [19, 114, 0xf4f0e6]]) { mesh(CG.cyl, iron, Q, x, 1.15, z).scale.set(0.04, 2.3, 0.04); mesh(CG.cone, toon(c2, {roughness:0.9}), Q, x, 2.45, z).scale.set(1.5, 0.45, 1.5); mesh(CG.cyl, toon(0xf4f4f0), Q, x, 0.72, z).scale.set(0.5, 0.04, 0.5); mesh(CG.cyl, iron, Q, x, 0.36, z).scale.set(0.05, 0.72, 0.05); for (const a3 of [0.5, 2.6, 4.7]) { const ch = mesh(CG.box, toon(0xc8ccd0, {metalness:0.5}), Q, x + Math.cos(a3) * 0.85, 0.45, z + Math.sin(a3) * 0.85); ch.scale.set(0.4, 0.9, 0.4); } }
        scene.add(Q); bake(Q);
        for (let i = 0; i < 6; i++) { const c = makeChar(TOUR()), a2 = i / 4 * 6.283, x = i < 4 ? Math.cos(a2) * 7.5 : rand(-4, 4), z = i < 4 ? 140 + Math.sin(a2) * 7.5 : rand(104, 132); c.root.position.set(x, 0, z); c.root.rotation.y = i < 4 ? Math.atan2(-x, 140 - z) : rand(0, 6); scene.add(c.root); animChar(c, 0.05, 0, i % 3 ? 'idle' : 'phone'); }
        const cr = toon(0xf2c400, {roughness:0.6}); for (const [x, z, h, arm] of [[-32, 214, 150, 46], [30, 250, 172, 52]]) { const m1 = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), cr); m1.position.set(x, h / 2, z); scene.add(m1); const jib = new THREE.Mesh(new THREE.BoxGeometry(arm + 14, 1.6, 1.6), cr); jib.position.set(x + (x < 0 ? 1 : -1) * (arm / 2 - 7), h - 4, z); scene.add(jib); const cw = new THREE.Mesh(new THREE.BoxGeometry(5, 4, 3), toon(0x6a6a66)); cw.position.set(x - (x < 0 ? 1 : -1) * 11, h - 6, z); scene.add(cw); const cab = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), toon(0xe8e8e8)); cab.position.set(x, h - 7, z + 1.6); scene.add(cab); }
      }
      { const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3, 150, 8), toon(0xe8e8e8)); tw.position.set(-140, 250, 640); tw.userData.flat = true; scene.add(tw); const ch = boxAt(26, 22, 18, -40, 196, 640, toon(0xd8c8a8)); ch.userData.flat = true; const sp = mesh(CG.cone, toon(0xd8c8a8), scene, -40, 222, 640); sp.scale.set(5, 30, 5); sp.userData.flat = true; }
      [[-420, 520, 160, 260], [-60, 640, 190, 300], [320, 600, 140, 240], [-520, -60, 120, 210], [-300, -300, 110, 170]].forEach(([x, z, h, r]) => lathe([[r, 0], [r * 0.8, h * 0.4], [r * 0.4, h * 0.85], [0, h]], 0, x, z, 1, 0.8, -1, surf('canopy', 16, 5, {color:0x55803a, roughness:0.95})));
      const tw = mesh(CG.cyl, toon(0xd8d8d8), scene, -70, 215, 640); tw.scale.set(1.2, 50, 1.2); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const k in I) { const p = I[k], im = new THREE.InstancedMesh(p.geo, p.mat, p.a.length); im.userData.still = 1; p.a.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m4.compose(v.set(it[0], it[1], it[2]), q, sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
    G.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); scene.add(G); bake(G);
    // slope: pavements and batched props are sheared along the street, buildings and single props step down with it
    flushBake(); const SH = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, SLOPE, -SLOPE * ZS, 0, 0, 1, 0, 0, 0, 0, 1), bb = new THREE.Box3();
    scene.children.slice(first).forEach(o => { if (!(o.isMesh || o.isGroup) || o.userData.flat) return; if (o.userData.shear) { o.updateMatrix(); o.matrix.premultiply(SH); o.matrixAutoUpdate = false; return; } bb.setFromObject(o); const zs = bb.max.z - bb.min.z, ys = bb.max.y - bb.min.y; if (zs > 600 || bb.max.z < ZS - 4) return;
      if (o.isInstancedMesh || (ys < 1.2 && zs > 6)) { o.updateMatrix(); o.matrix.premultiply(SH); o.matrixAutoUpdate = false; if (o.isInstancedMesh) o.frustumCulled = false; }
      else o.position.y += Hgt(Math.max(ZS, bb.min.z)); });
    E.boxes.slice(b0).forEach(b => { b.h += Hgt(b.z0); }); E.colliders.slice(c0).forEach(c => { if (c.h !== undefined) c.h += Hgt(c.z); });
    E.box(-60, 60, ZN + 1, ZN + 3, 60); E.box(-13, 13, ZS - 3, ZS - 1, 30);
  }

  // ------------------------------------------------------------------ people
  const LANE = () => pick([rand(-1.1, 1.1), rand(-1.1, 1.1), rand(8, 11), rand(-11, -8)]); // free corridors: the middle of the promenade and the two side lanes
  const TOUR = () => ({npc:'npc_bcn_tourist', female:Math.random() < 0.5, skin:pick([0xf3d3b8, 0xe9c09c, 0xf0c8a8]), hair:pick([0xd9b26a, 0x8a5a2a, 0xc8c8c8]), style:'short', top:{tex:'plaid', a:pick(['#ff5a8a', '#2ad0c0', '#ffb020', '#7a5aff']), b:'#ffffff', c:pick(['#2a8a4a', '#ff7a10'])}, legs:pick([0xe8dcc0, 0xd8c8a0]), hat:'cowboy', hatColor:0xe8d8a8, shoes:0xc8a060, extras:['phone']});
  const FOEC = () => ({npc:'enemy_bcn_extremist', skin:pick(SKINS), hair:0x111111, style:'buzz', top:pick([0x1b1b1b, 0x2b2b33, 0x3a2a2a]), longSleeve:true, legs:0x2b2b33, extras:['shades'], angry:true, shoes:'boots', bootColor:0x111111});
  function addTarget(owner, kind, text) { const t = {kind, owner, alive:true, pos:new THREE.Vector3(), g:kind === 'sign' ? signOn(owner.c, text, true) : null}; targets.push(t); owner.target = t; return t; }
  P.build = () => { P._ctrees = [];
    targets = []; hits = 0; joined = 0; shotCD = 0; jets = []; crowd = []; tourists = []; done = false;
    world();
    E.bounds = [-48, 48, ZS, ZN];
    // marchers: they walk down the Rambla with placards and flags
    for (let i = 0; i < 20; i++) { const c = makeChar(outfit(pick(['student', 'worker', 'grandma', 'uni', 'crowd', 'retiree', 'teacher', 'business']))); if (i % 3 !== 2) signOn(c, FRIEND[i % FRIEND.length], false); scene.add(c.root);
      const lx = LANE(); crowd.push({c, x:lx, lane:lx, z:rand(ZS + 6, ZN - 6), sp:rand(0.7, 1.1), ph:rand(0, 6), stop:i % 5 === 0 ? rand(3, 9) : 0, dodge:0}); }
    // friends and tourists on the balconies (decor) and infiltrators with placards up there (targets)
    const spots = shuffle(balc.slice()); let bi = 0;
    for (let i = 0; i < 9; i++) { const [x, z, s] = spots[bi++], c = makeChar(FOEC()); c.root.position.set(x, 4.63 + Hgt(z), z); c.root.rotation.y = -s * Math.PI / 2; scene.add(c.root); const o = {c, balcony:true, pos:c.root.position}; crowd.push({c, fixed:true, foe:o}); addTarget(o, 'sign', FOE[i % FOE.length]); }
    for (let i = 0; i < 9; i++) { const [x, z, s] = spots[bi++], tr = i % 3 === 0, c = makeChar(tr ? TOUR() : outfit(pick(['grandma', 'student', 'retiree', 'worker']))); if (!tr && i % 2) signOn(c, FRIEND[(i + 3) % FRIEND.length], false); c.root.position.set(x, 4.63 + Hgt(z), z); c.root.rotation.y = -s * Math.PI / 2; scene.add(c.root); crowd.push({c, fixed:true, cheer:!tr}); }
    // living statues: street artists painted in gold, silver and bronze, standing still on their plinths
    [[-1.9, 34, 0xd8b040], [1.9, -4, 0xc8ccd0], [-1.9, -60, 0xb87a4a]].forEach(([x, z, col], i) => { const c = makeChar({skin:col, hair:col, style:'short', top:col, longSleeve:true, legs:col, shoes:col, hat:i === 1 ? 'cowboy' : undefined, hatColor:col}); c.root.position.set(x, 0.5 + H(z), z); c.root.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(c.root); animChar(c, 0.1, 0, i ? 'idle' : 'cheer'); crowd.push({c, fixed:true, statue:true}); });
    // infiltrators in the street
    const PATHS = [[[-9.5, 80], [-9.5, 52]], [[9.5, 66], [9.5, 34]], [[0, 40], [0, 12]], [[-17, 10], [-17, 0], [-13.5, 5]], [[9.5, 8], [9.5, -4]], [[0, -8], [0, -30]], [[20, -34], [40, -40], [24, -50]], [[-9.5, -30], [-9.5, -62]], [[0, -44], [0, -70]], [[9.5, -66], [9.5, -90]], [[-9, -84], [9, -88]], [[0, 56], [0, 74]], [[42, -48], [24, -40]]];
    E.enemyPaths(PATHS).forEach((path, i) => { const e = E.addEnemy(makeChar(FOEC()), path, {lines:'barcelona.fake', patrol:1.5, chase:3.8, rangeMul:0.8}); addTarget(e, 'sign', FOE[(i + 3) % FOE.length]); });
    // tourists strolling (neutral): a friendly chat about decent housing, and they join the march
    for (let i = 0; i < 8; i++) { const v = E.addVoter(makeChar(TOUR()), LANE(), ZN - 20 - i * 21, {type:'tourist'}); v.wander = true; v.home = v.pos.clone(); v.noFlag = true; v.joined = false; tourists.push(v); } // neutral tourists: talk to them (E / talk button) and answer well to win them over
    WJ = null;
    E.setHero(P.hero, 0, 82, Math.PI); E.player.mode = 'hold';
  };
  const eye = () => tmpV2.set(E.player.pos.x, E.player.pos.y + 1.5, E.player.pos.z);
  function finish() { if (!done && hits >= NEED && joined >= NEED2 && E.state === 'play') { done = true; E.later(() => E.complete(), 1600); } }
  function hit(t) {
    if (!t.alive) return; const o = t.owner;
    burst(E.confetti, t.pos.x, t.pos.y, t.pos.z, 40, 4, [new THREE.Color(0x6ac8ff), new THREE.Color(0xffffff), new THREE.Color(0x9ae0ff)]); S('tool_water_hit', {pos:t.pos, dur:1.6}) || sfx(900, 0.12, 'sine', 0.05, 300);
    if (t.kind === 'sign') { t.alive = false; t.fall = 0; t.vy = 0; t.landed = false; if (t.g.parent !== scene) { t.home = t.g.parent; t.p0 = t.g.position.clone(); t.q0 = t.g.quaternion.clone(); scene.attach(t.g); } o.c.signArm = false; hits++; toast('💦 ' + fmt(T('barcelona.signDown'), {n:Math.min(hits, NEED), need:NEED}), 1.4); jingle();
      { const HF = T('barcelona.housing'); if (Array.isArray(HF) && HF.length) factCard(null, '', HF[(hits - 1) % HF.length], '🏠 ' + T('barcelona.housingTag'), 7); }   // every placard knocked down: a fact about access to housing in Spain and Europe
      if (!o.balcony) { o.stun = 7; o.state = 'patrol'; o.bubbleShow = 2.4; o.el.innerHTML = '<div class="bubble">😟 ' + esc(T('barcelona.soaked')) + '</div>'; o.reT = 26; } else o.hideT = 1.2;
      crowd.forEach(c => { if (!c.foe && c.c.root.position.distanceTo(t.pos) < 16) c.hop = 1.4; }); }
    updHUD(); finish();
  }
  P.onConvert = (v) => { // the tourist is convinced: takes a placard and joins the march
    v.joined = true; joined++; signOn(v.c, pick(['TOURISTS ♥ NEIGHBOURS', 'HOMES, NOT HOTELS', 'VIVIENDA SÍ']), false); v.mode = 'idle'; toast('💡 ' + pick(T('barcelona.tourist')), 2.6);
    burst(E.confetti, v.pos.x, 1.6 + Hgt(v.pos.z), v.pos.z, 30, 3, [new THREE.Color(0xf2b632), new THREE.Color(0xffffff), new THREE.Color(0xe0453a)]);
    for (const e of E.enemies) if (!e.converted && e.pos.distanceTo(v.pos) < 9) { e.stun = Math.max(e.stun || 0, 4); e.state = 'patrol'; } // the new ally stands up to the infiltrators nearby
    updHUD(); finish();
  };
  P.qKey = 'barcelona.q';
  P.question = (v) => { const q = T('barcelona.q')[v.data.qi]; return q ? {who:T('barcelona.types.tourist'), say:q[0], options:[q[1], q[2], q[3]], correct:0} : null; };
  // ---- water pistol jet: a pressurised stream (scrolling streak cone) over a spray of droplets that arc, break into mist and splash where they land
  let WJ = null;
  function makeJet() {
    const N = 520, pos = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N), tint = new Float32Array(N * 3), rot = new Float32Array(N);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 3)); geo.setAttribute('aRot', new THREE.BufferAttribute(rot, 1));
    const puff = canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      const im = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 64, y - 64) / 64, k = Math.max(0, 1 - d * d), i = (y * w + x) * 4; im.data[i + 3] = Math.min(255, im.data[i + 3] * k * 1.6); } g.putImageData(im, 0, 0); });
    const mat = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{map:{value:puff}, uScale:{value:400}},
      vertexShader:'attribute float aSize; attribute float aAlpha; attribute vec3 aTint; attribute float aRot; varying float vA; varying vec3 vT; varying float vR; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(0.1, -mv.z); vA = aAlpha; vT = aTint; vR = aRot; }',
      fragmentShader:'uniform sampler2D map; varying float vA; varying vec3 vT; varying float vR; void main(){ vec2 c = gl_PointCoord - 0.5; float s = sin(vR), co = cos(vR); c = vec2(c.x * co - c.y * s, c.x * s + c.y * co) + 0.5; vec4 t = texture2D(map, c); gl_FragColor = vec4(vT, t.a * vA); if (gl_FragColor.a < 0.004) discard; }'});
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    const streak = canvasTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const x = Math.random() * w, y = Math.random() * h, l = 18 + Math.random() * 60, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + (0.3 + Math.random() * 0.5) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + Math.random() * 3, l); } });
    streak.wrapS = streak.wrapT = THREE.RepeatWrapping;
    const jg = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true); jg.translate(0, 0.5, 0); jg.rotateX(Math.PI / 2);
    { const q = jg.attributes.position; for (let i = 0; i < q.count; i++) { const z = q.getZ(i), r = 0.02 + z * 0.05; q.setX(i, q.getX(i) * r); q.setY(i, q.getY(i) * r); } }
    const jm = new THREE.MeshBasicMaterial({map:streak, color:0xbfe8ff, transparent:true, opacity:0, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, fog:false});
    const jet = new THREE.Mesh(jg, jm); jet.frustumCulled = false; jet.renderOrder = 4; jet.visible = false; scene.add(jet);
    const core = new THREE.Mesh(jg, new THREE.MeshBasicMaterial({map:streak, color:0xffffff, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})); core.scale.set(0.4, 0.4, 1); jet.add(core);
    return {N, pos, size, alpha, tint, rot, geo, mat, vel:new Float32Array(N * 3), age:new Float32Array(N).fill(9), life:new Float32Array(N).fill(1), s0:new Float32Array(N), s1:new Float32Array(N), a0:new Float32Array(N), kind:new Uint8Array(N), spin:new Float32Array(N), i:0, jet, core, fade:0, emit:0, nz:new THREE.Vector3(), tg:new THREE.Vector3()};
  }
  function jetP(S, x, y, z, vx, vy, vz, life, s0, s1, a0, w, kind) { const i = S.i = (S.i + 1) % S.N; S.pos[i * 3] = x; S.pos[i * 3 + 1] = y; S.pos[i * 3 + 2] = z; S.vel[i * 3] = vx; S.vel[i * 3 + 1] = vy; S.vel[i * 3 + 2] = vz;
    S.age[i] = 0; S.life[i] = life; S.s0[i] = s0; S.s1[i] = s1; S.a0[i] = a0; S.tint[i * 3] = w * 0.86; S.tint[i * 3 + 1] = w * 0.95; S.tint[i * 3 + 2] = w; S.kind[i] = kind; S.rot[i] = Math.random() * 6.28; S.spin[i] = (Math.random() - 0.5) * 2; }
  function jetSplash(S, x, y, z, n) { for (let i = 0; i < n; i++) { const a = rand(0, 6.28), sp = rand(1.2, 4); jetP(S, x, y, z, Math.cos(a) * sp, rand(1.5, 4.5), Math.sin(a) * sp, rand(0.35, 0.8), rand(0.04, 0.09), rand(0.05, 0.1), rand(0.7, 0.95), rand(0.9, 1), 1); }
    for (let i = 0; i < 6; i++) jetP(S, x, y, z, rand(-0.6, 0.6), rand(0.4, 1.2), rand(-0.6, 0.6), rand(0.5, 0.9), rand(0.3, 0.45), rand(0.9, 1.4), rand(0.25, 0.4), 1, 2); }
  const _wp = new THREE.Vector3(), FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
  function nozzle(out) { // the water pistol's muzzle in world space (falls back to the hero's right hand while the tool is still being pulled out)
    const c = E.player.c, tl = c.tools && c.tools.pistol;
    if (tl && tl.visible) { tl.updateWorldMatrix(true, false); return tl.localToWorld(out.set(0, -0.07, 0.29)); }
    const w = c.wrists && c.wrists[1]; if (w) { w.updateWorldMatrix(true, false); w.getWorldPosition(out); out.x += Math.sin(E.player.h) * 0.25; out.z += Math.cos(E.player.h) * 0.25; return out; }
    return out.set(E.player.pos.x + Math.sin(E.player.h) * 0.6, E.player.pos.y + 1.1, E.player.pos.z + Math.cos(E.player.h) * 0.6);
  }
  function updJet(dt) {
    const S = WJ; if (!S) return;
    if (jets.from) nozzle(S.nz);
    if (jets.from) { // the stream grows from the nozzle to the target while droplets are thrown along it
      const k = Math.min(1, jets.T), L = S.nz.distanceTo(S.tg), dir = tmpV2.copy(S.tg).sub(S.nz).normalize(), v = Math.max(14, L / Math.max(0.16, jets.dur * 0.9)), up = 0.5 * 9 * (L / v) * 0.9 / v;
      S.emit += dt * 330; while (S.emit > 1) { S.emit--; const sp = v * rand(0.92, 1.05), c = 0.035, o = Math.random() * L * k;
        jetP(S, S.nz.x + dir.x * o, S.nz.y + dir.y * o, S.nz.z + dir.z * o, (dir.x + rand(-c, c)) * sp, (dir.y + up + rand(-c, c)) * sp, (dir.z + rand(-c, c)) * sp, Math.min(1.2, L / sp * rand(0.85, 1.3)), rand(0.035, 0.07), rand(0.08, 0.18), rand(0.55, 0.85), rand(0.9, 1), 0); }
      S.fade = Math.min(1, S.fade + dt * 10); S.jet.position.copy(S.nz); S.jet.lookAt(S.tg); S.jet.scale.set(1, 1, Math.max(0.1, L * Math.min(1, k * 1.6))); S.jet.visible = true; }
    else S.fade = Math.max(0, S.fade - dt * 7);
    S.jet.material.opacity = 0.55 * S.fade; S.core.material.opacity = 0.9 * S.fade; S.jet.visible = S.fade > 0.01; S.jet.material.map.offset.y -= dt * 9; S.jet.material.map.offset.x += dt * 0.4;
    for (let i = 0; i < S.N; i++) { const t = S.age[i]; if (t >= S.life[i]) { if (S.alpha[i] !== 0) { S.alpha[i] = 0; S.size[i] = 0; } continue; }
      const nt = (S.age[i] = t + dt) / S.life[i], k = S.kind[i], j = i * 3, drag = k === 0 ? 0.25 : k === 1 ? 0.8 : 2;
      S.vel[j] *= Math.exp(-drag * dt); S.vel[j + 2] *= Math.exp(-drag * dt); S.vel[j + 1] = S.vel[j + 1] * Math.exp(-drag * dt) + (k === 2 ? 0.5 : -9) * dt;
      S.pos[j] += S.vel[j] * dt; S.pos[j + 1] += S.vel[j + 1] * dt; S.pos[j + 2] += S.vel[j + 2] * dt;
      if (k !== 2 && S.pos[j + 1] < Hgt(S.pos[j + 2]) + 0.03) { S.life[i] = 0; S.alpha[i] = 0; S.size[i] = 0; continue; }
      S.size[i] = S.s0[i] + (S.s1[i] - S.s0[i]) * Math.sqrt(Math.min(1, nt)); S.rot[i] += S.spin[i] * dt;
      S.alpha[i] = S.a0[i] * Math.min(1, nt * 10) * (k === 0 ? (1 - nt * 0.5) : (1 - nt) * (1 - nt)); }
    S.geo.attributes.position.needsUpdate = S.geo.attributes.aSize.needsUpdate = S.geo.attributes.aAlpha.needsUpdate = S.geo.attributes.aTint.needsUpdate = S.geo.attributes.aRot.needsUpdate = true;
    S.mat.uniforms.uScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  }
  const ray = new THREE.Raycaster();
  const bodyV = new THREE.Vector3();
  function shoot(nx, ny) { // the jet goes where the crosshair points (no auto-aim) and only reaches RANGE metres
    if (shotCD > 0) return; shotCD = 0.3; const p = E.player; p.megaT = Math.max(p.megaT || 0, 0.6); E.useTool('pistol', 'aim', 3);
    ray.setFromCamera({x:nx, y:ny}, camera); const o = ray.ray.origin, d = ray.ray.direction, from = eye().clone();
    let best = null, bt = 1e9, far = false;
    for (const t of targets) { if (!t.alive) continue; const k = tmpV.copy(t.pos).sub(o).dot(d); if (k < 0) continue; let miss2 = tmpV.copy(d).multiplyScalar(k).add(o).distanceTo(t.pos); if (t.kind === 'sign') { const r = t.owner.c.root.position; for (const yy of [1.9, 1.1]) { bodyV.set(r.x, r.y + yy, r.z); const k2 = Math.max(0, tmpV.copy(bodyV).sub(o).dot(d)); miss2 = Math.min(miss2 - 0.3, tmpV.copy(d).multiplyScalar(k2).add(o).distanceTo(bodyV)); } } const up = t.owner.balcony; if (miss2 > (up ? 1.5 : 0.65)) { if (!up || miss2 > k * 0.12) continue; } // placards up on the balconies are big, high targets: a wider margin and a little help from the aim
      if (t.pos.distanceTo(from) > RNG() + (t.owner.balcony ? 7 : 0)) { far = true; continue; } if (k < bt) { bt = k; best = t; } }
    const aimPt = tmpV.copy(d).multiplyScalar(o.distanceTo(from) + RNG()).add(o).clone(), dir = aimPt.sub(from).normalize();
    const to = best ? best.pos.clone() : from.clone().add(dir.multiplyScalar(RNG())); if (!best) to.y = Math.max(to.y - 1.5, H(to.z) + 0.1);
    p.h = Math.atan2(to.x - p.pos.x, to.z - p.pos.z);
    const S = WJ || (WJ = makeJet()), dn = tmpV2.copy(to).sub(from).normalize(); nozzle(S.nz); S.tg.copy(to); jets.dur = clamp(from.distanceTo(to) / 48, 0.14, 0.5);
    jets.T = 0; jets.from = from; jets.to = to; jets.t = best; SFX.has('tool_water_jet_loop') || sfx(1400, 0.22, 'sawtooth', 0.025, 500); if (!best && far) toast(T('barcelona.tooFar'), 1.2);
  }
  P.click = (x, y) => shoot(isTouch ? x / innerWidth * 2 - 1 : 0, isTouch ? -(y / innerHeight * 2 - 1) : 0);
  P.action = (a) => { if (a !== 'fire') return false; shoot(0, 0); return true; };
  P.update = (dt) => {
    if (shotCD > 0) shotCD -= dt;
    // water jet: droplets fly in an arc from the pistol to the target
    if (jets.from) { jets.T += dt / (jets.dur || 0.3); SFX.loop('jet', 'tool_water_jet_loop', {fade:0.03});
      if (jets.T >= 1) { const S = WJ; if (S) jetSplash(S, jets.to.x, jets.to.y, jets.to.z, jets.t ? 46 : 26); if (jets.t) hit(jets.t); else burst(E.confetti, jets.to.x, jets.to.y, jets.to.z, 8, 2, [new THREE.Color(0x9ae0ff)]); jets.from = null; } }
    updJet(dt);
    for (const t of targets) { const o = t.owner, r = o.c.root;
      if (t.kind === 'sign') { t.pos.set(r.position.x + Math.sin(r.rotation.y) * 0.12 + Math.cos(r.rotation.y) * 0.28, r.position.y + 2.9, r.position.z + Math.cos(r.rotation.y) * 0.12 - Math.sin(r.rotation.y) * 0.28);
        if (!t.alive && t.g.parent === scene && !t.landed) { t.fall += dt; t.vy -= 14 * dt; t.g.position.y += t.vy * dt; t.g.quaternion.slerp(FLAT, Math.min(1, dt * 7)); const gy = Hgt(t.g.position.z) + 0.06; if (t.g.position.y <= gy) { t.g.position.y = gy; t.landed = true; S('tool_sign_fall', {pos:t.g.position}); t.g.quaternion.copy(FLAT); sfx(180, 0.08, 'square', 0.02, 90); } }   // the placard falls and lies on the pavement
        if (!t.alive && !o.balcony && !done) { o.reT -= dt; if (o.reT <= 0 && !o.converted && t.home) { t.home.add(t.g); t.g.position.copy(t.p0); t.g.quaternion.copy(t.q0); t.g.visible = true; t.alive = true; o.c.signArm = true; } } // a street infiltrator picks up a new placard after a while
        if (o.balcony && o.hideT > 0) { o.hideT -= dt; if (o.hideT <= 0) r.visible = false; } }
      else t.pos.set(o.pos.x, 1.3 + Hgt(o.pos.z), o.pos.z); }
    for (const e of E.enemies) if (e.reT > 0 && e.stun <= 0) e.reT -= 0;
  };
  // pedestrians never walk through solids: they look ahead along their path, sidestep round kiosks, trees, benches and statues, and keep apart from each other
  P._dbg = () => ({crowd, tourists});
  function walkSolid(c, dt) {
    const ah = {x:c.x, y:0, z:c.z - 1.5}, ax = ah.x;
    if (resolve(ah, 0.45)) { if (!c.dodge) c.dodge = ah.x >= ax ? 1 : -1; c.dT = 0.7; } else if ((c.dT = (c.dT || 0) - dt) <= 0) c.dodge = 0;
    const q = {x:c.x + (c.dodge ? c.dodge * 1.1 * dt : (c.lane - c.x) * Math.min(1, dt * 0.4)), y:0, z:c.z - c.sp * (c.dodge ? 0.6 : 1) * dt};
    resolve(q, 0.36); separate(q, c, 0.62); resolve(q, 0.36); c.x = q.x; c.z = q.z;
  }
  function separate(q, self, r) { // soft push away from the other walkers
    for (const o of crowd) { if (o === self || o.fixed || o.statue) continue; const dx = q.x - o.x, dz = q.z - o.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { q.x += dx / d * (r - d) * 0.5; q.z += dz / d * (r - d) * 0.5; } }
    for (const o of tourists) { if (o === self) continue; const dx = q.x - o.pos.x, dz = q.z - o.pos.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { q.x += dx / d * (r - d) * 0.5; q.z += dz / d * (r - d) * 0.5; } }
  }
  P.always = (dt) => {
    if (!crowd) return;
    if (seaM) { seaM.map.offset.x = E.time * 0.006; seaM.map.offset.y = Math.sin(E.time * 0.25) * 0.01; if (foamM) { foamM.position.z = -176.4 + Math.sin(E.time * 0.8) * 0.8; foamM.material.opacity = 0.4 + Math.sin(E.time * 0.8 + 1) * 0.2; } }
    if (gondola) { const u = (Math.sin(E.time * 0.05) + 1) / 2; gondola.position.set(-150 + 300 * u, 66 + 10 * u, -210); boats.forEach(o => { o.b.position.x += o.sp * dt; if (o.b.position.x > 560) o.b.position.x = -220; if (o.b.position.x < -220) o.b.position.x = 560; o.b.rotation.y = o.sp > 0 ? Math.PI / 2 : -Math.PI / 2; o.b.rotation.z = Math.sin(E.time + o.sp) * 0.05; }); }
    for (const c of crowd) { const r = c.c.root;
      if (c.statue) continue;
      if (c.fixed) { animChar(c.c, dt, 0, c.cheer || c.hop > 0 ? 'cheer' : 'idle'); if (c.hop > 0) c.hop -= dt; continue; }
      if (c.stop > 0) { c.stop -= dt; animChar(c.c, dt, 0, c.hop > 0 ? 'cheer' : 'idle'); if (c.hop > 0) c.hop -= dt; r.position.set(c.x, Hgt(c.z), c.z); continue; }
      walkSolid(c, dt); if (c.z < ZS + 5) { c.z = ZN - 6; c.x = c.lane = LANE(); c.dodge = 0; } c.ph += dt; if (Math.random() < dt * 0.02) c.stop = rand(2, 5);
      tmpV.set(c.x, 0, c.z); tmpV.y = Hgt(tmpV.z); r.position.copy(tmpV); r.rotation.y = Math.PI; animChar(c.c, dt, c.sp, c.hop > 0 ? 'cheer' : 'walk'); if (c.hop > 0) c.hop -= dt; }
  };
  P.counters = () => [['🪧 ' + T('barcelona.counter'), hits || 0, NEED], ['🧳 ' + T('barcelona.counterB'), joined || 0, NEED2]];   // no cap: extras score
  P.overtime = true;   // the goal met, the player may keep going for points
  P.goal = () => fmt(T('barcelona.goal'), {n:hits || 0, need:NEED, m:joined || 0, need2:NEED2});
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 6, 24, 110); camera.lookAt(0, 6, 0); };
  P.mini = {x0:-50, x1:50, z0:ZS, z1:ZN,
    bg(g, mx, mz, s) { g.fillStyle = '#8a8880'; g.fillRect(mx(-50), mz(ZS), 100 * s, (ZN - ZS) * s); g.fillStyle = '#c8c2b4'; g.fillRect(mx(-7), mz(ZS), 14 * s, (ZN - ZS) * s); g.fillStyle = '#b08a5a'; for (const b of E.boxes) if (b.h > 8) g.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); },
    marks(g, mx, mz) { for (const t of targets) if (t.alive) { g.fillStyle = t.kind === 'sign' ? '#ff3020' : '#30c0ff'; g.beginPath(); g.arc(mx(t.pos.x), mz(t.pos.z), 2.6, 0, 7); g.fill(); } } };
  P.focus = new THREE.Vector3(0, 0, 60);
  P._kit = {balc:() => balc, ctrees:() => P._ctrees || [], crowd:() => crowd, tourists:() => tourists, H:Hgt};   // for the epilogue (js/mini_gegant.js)
  P.outroDur = 9;
  P.outroStart = () => {
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.el.style.display = 'none'; e.converted = true; }); targets.forEach(t => { if (t.kind === 'sign' && t.owner.balcony) t.owner.c.root.visible = false; });
    crowd.forEach((c, i) => { if (!c.fixed) { c.fixed = true; c.cheer = true; const a = i / 20 * 6.28; { const zz = 80 + Math.sin(a) * (3 + i % 3 * 1.2); c.c.root.position.set(Math.cos(a) * (3 + i % 3 * 1.6), Hgt(zz), zz); } c.c.root.rotation.y = Math.atan2(-Math.cos(a), 6 - Math.sin(a)); } });
    tourists.forEach(t => t.el.style.display = 'none');
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 2) / 5, 0, 0.6)); const a = Math.sin(t * 0.2) * 0.5;
    camera.position.lerp(tmpV.set(Math.sin(a) * 9, 5 + Hgt(66), 66), 1 - Math.exp(-dt * 1.3)); camera.lookAt(0, 2.4 + Hgt(86), 86);
    const pc = E.player.c; pc.root.position.set(0, 1.0 + Hgt(86), 88); pc.root.rotation.y = Math.PI; animChar(pc, dt, 0, 'cheer');
    if (t > 2 && Math.random() < dt * 2) { burst(E.fw, rand(-30, 30), rand(24, 40), rand(30, 70), 120, 13, [pick(CC), new THREE.Color(0xffd400), new THREE.Color(0xd6001c)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  };
  P.news = () => ({kicker:T('barcelona.news.kicker'), title:T('barcelona.news.title'), line:T('barcelona.news.line'), bars:[[T('barcelona.news.a'), 100, 'linear-gradient(90deg,#d6001c,#ffd400)', T('barcelona.news.won')]]});
  return P;
})());
