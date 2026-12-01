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
  const ZN = 96, ZS = -96, NEED = 20, NEED2 = 5;
  const P = {
    npcRegion:'bcn', // NPC models: this map's own cast first (npc_bcn_<kind>_<f|m>), then the shared cast
    id:'barcelona', cine:true, flag:'es', music:'sevillanas', callMode:'chat', need:NEED, touch:['talk', 'fire', 'sprint', 'mega', 'jump'], touchIcons:{fire:'squirt'}, touchLabels:{fire:'squirt'}, crosshair:true,
    sky:{top:0x2f86e0, bot:0xcfe6f8, fog:0xd8e8f4, sunPos:[-420, 300, -700], clouds:3, hemi:0.66, sun:2.4, sunColor:0xfff0d0, nightTop:0x0b0f2e, nightBot:0x3a2550},
    hero:{glb:'models/hero_barcelona.glb', female:true, skin:0xa8714a, eye:0x2a1a10, hair:0x161012, style:'curly', top:0xf2b632, longSleeve:true, legs:{tex:'denim', a:'#2d3f66'}, shoes:0xf4f4f4, extras:['megaphone']},
  };
  // the Rambla runs downhill from the fountain (north) to the port (south): about 8.5 m over 190 m
  const SLOPE = 0.045, Hgt = (z) => SLOPE * (clamp(z, ZS, 500) - ZS);
  P.groundAt = (x, z) => Hgt(z); P.npcGround = true;
  const RNG = () => (E.fx.range > 0 ? 26 : 13), H = Hgt, SEA = -1.3, BY = (z) => (z < -124 ? (-124 - z) * (SEA - 0.25) / 62 : 0); let gondola, boats, seaM, foamM;
  let targets, hits, joined, shotCD, jets, crowd, tourists, balc, done, TX;
  const tex = (k, w, h, d) => TX[k] || (TX[k] = canvasTex(w, h, d));
  const FRIEND = ['LA VIVIENDA ES UN DERECHO', "L'HABITATGE ÉS UN DRET", 'BAJEMOS LOS ALQUILERES', 'CASAS PARA VIVIR', 'VAGA GENERAL 11-N', 'BARRIOS VIVOS', 'SALARIOS DIGNOS', 'DERECHOS HUMANOS'];
  const FOE = ['ALQUILERES SIN LÍMITE', 'NO AL ALQUILER SOCIAL', 'CIERREN LAS FRONTERAS', 'DERECHOS SOLO PARA ALGUNOS', 'MÁS PISOS TURÍSTICOS', 'FUERA VECINOS', 'NO A LA VIVIENDA PÚBLICA', 'ELLOS NO SON DE AQUÍ'];
  const signMat = {};
  function signOn(c, text, foe, y = 0) { // placard on a pole, held up in the right fist (arm raised: c.signArm)
    const k = text + foe, m = signMat[k] || (signMat[k] = stdMat({map:textTex(text.length > 14 ? text.split(' ').reduce((a, w) => { if ((a[a.length - 1] + ' ' + w).length > 12 && a[a.length - 1]) a.push(w); else a[a.length - 1] = (a[a.length - 1] + ' ' + w).trim(); return a; }, ['']) : text, {w:256, h:160, bg:foe ? '#141414' : '#fffdf2', color:foe ? '#ff4030' : '#b8141e', size:34}), roughness:0.8, side:THREE.DoubleSide}));
    const g = new THREE.Group(); mesh(CG.cyl, toon(0x9a7a4a), g, 0, -0.45, 0).scale.set(0.024, 1.6, 0.024);   // pole: from just below the fist up past the board (the raised hand's -y points up)
    const b = mesh(CG.box, m, g, 0, -0.95, 0); b.scale.set(1.0, 0.64, 0.03); g.userData.y0 = 0;
    const hand = c.wrists && c.wrists[1]; if (!hand) { g.position.set(0.28, 2.55, 0.12); c.root.add(g); return g; }
    hand.add(g); if (c.glbNpc && c.glb) adoptProp(c, g, 1); c.signArm = true; return g;
  }

  // ------------------------------------------------------------------ textures
  function facade(i) { // Eixample / Ciutat Vella fronts: stucco colours, tall shuttered windows, wrought-iron balconies, shop floor
    const pal = [['#e8d2a8', '#b8905a'], ['#e2b89a', '#a8684a'], ['#d8d4c4', '#8a8676'], ['#e8c880', '#b08a3a'], ['#c8d4c8', '#7a9080'], ['#e4b0a0', '#a05a4a']][i % 6];
    return tex('fac' + i, 512, 512, (g, w, h) => { g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.07, 1);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 30 + c * 128, y = 22 + r * 100;
        g.fillStyle = pal[1]; g.fillRect(x - 8, y - 8, 84, 84); g.fillStyle = '#f4efe2'; g.fillRect(x - 4, y - 4, 76, 78);
        g.drawImage(getTex('window').image, x, y, 68, 72);
        if ((r * 3 + c + i) % 4 !== 0) { g.fillStyle = ['#3a5a4a', '#5a3a2a', '#2a3a5a'][i % 3]; g.fillRect(x, y, 16, 72); g.fillRect(x + 52, y, 16, 72); for (let k = 4; k < 72; k += 6) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + k, 16, 1.5); g.fillRect(x + 52, y + k, 16, 1.5); } }
        g.fillStyle = '#1c1c1c'; g.fillRect(x - 16, y + 50, 100, 3); g.fillRect(x - 16, y + 76, 100, 4); for (let k = 0; k <= 100; k += 7) g.fillRect(x - 16 + k, y + 50, 1.6, 28);
        if ((r + c + i) % 5 === 0) { g.fillStyle = '#fffdf2'; g.fillRect(x - 6, y + 56, 80, 18); g.fillStyle = '#b8141e'; g.font = 'bold 9px Arial'; g.fillText('VIVIENDA DIGNA', x - 2, y + 69); } }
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
    const gr = mesh(CG.cyl, toon(0x2a2a2a, {metalness:0.5}), G, x, 0.03, z); gr.scale.set(0.9, 0.04, 0.9); E.circle(x, z, 0.35); }
  function orangeTree(x, z, G) { const g = VEG.tree({h:3.9, r:1.35, tr:0.12, limbs:2, sprigs:12, color:0x8fbf7a, fruit:[0xff8a10, 0xff9a20], dotN:16}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; G.add(g);
    const p = mesh(CG.pot, toon(0xb8643a, {roughness:0.8}), G, x, 0, z); p.scale.set(1.25, 0.85, 1.25); E.circle(x, z, 0.6, 0.6); }
  function kiosk(x, z, G, flowers) { // flower stall / newspaper kiosk: you can jump on the crates beside it and then on the roof
    const b = mesh(CG.box, toon(flowers ? 0x1d4a3a : 0x3a3a3a, {roughness:0.6}), G, x, 1.3, z); b.scale.set(2.6, 2.6, 2.0); const r = mesh(CG.box, toon(0x2a2a2a), G, x, 2.7, z); r.scale.set(3.2, 0.14, 2.6);
    const aw = mesh(CG.box, toon(flowers ? 0xd6304a : 0xf2c400), G, x, 2.35, z + 1.5); aw.scale.set(2.8, 0.06, 1.0); aw.rotation.x = 0.3;
    for (let k = 0; k < 6; k++) { const px = x - 1.1 + (k % 3) * 1.1, pz = z + 1.3 + (k / 3 | 0) * 0.5; if (flowers) { const pt = VEG.pot({kind:k % 3 === 1 ? 'fern' : 'flowers', s:0.62, pot:k % 2 ? 0x4a4a4a : 0xb8643a, colors:[pick([0xe84a7a, 0xf2c400, 0xffffff, 0xc84ae8, 0xff7a2a]), 0xffffff]}); pt.position.set(px, 0, pz); G.add(pt); } else { mesh(CG.cyl, toon(0x4a4a4a), G, px, 0.3, pz).scale.set(0.2, 0.6, 0.2); mesh(CG.box, toon(0xd8d8d0), G, px, 0.68, pz).scale.set(0.34, 0.16, 0.26); } }
    E.box(x - 1.3, x + 1.3, z - 1.0, z + 1.0, 2.77); for (const [dz, hh] of [[-1.5, 0.9], [-2.4, 0.45]]) { const c = mesh(CG.box, toon(0xa8793f, {roughness:0.8}), G, x, hh / 2, z + dz); c.scale.set(0.9, hh, 0.9); E.box(x - 0.45, x + 0.45, z + dz - 0.45, z + dz + 0.45, hh); } }
  function lamp(x, z, G) { mesh(CG.cyl, toon(0x1c1c1c, {metalness:0.6}), G, x, 2.4, z).scale.set(0.07, 4.8, 0.07); for (const s of [-1, 1]) { mesh(CG.box, toon(0x1c1c1c), G, x + s * 0.35, 4.6, z).scale.set(0.7, 0.05, 0.05); mesh(CG.sph, stdMat({color:0xfff2c8, emissive:0xffe0a0, emissiveIntensity:0.5}), G, x + s * 0.7, 4.45, z).scale.set(0.16, 0.2, 0.16); } E.circle(x, z, 0.12); }

  function world() {
    const first = scene.children.length, b0 = E.boxes.length, c0 = E.colliders.length;
    TX = {}; const G = new THREE.Group(), I = {};
    const inst = (k, geo, mat, x, y, z, sx, sy, sz, ry = 0) => (I[k] = I[k] || {geo, mat, a:[]}).a.push([x, y, z, sx, sy, sz, ry]);
    plane(-900, 900, -124, ZS, surf('concrete', 220, 4, {color:0xa8a49a}), -0.05); { const gp = plane(-900, 900, ZS, 900, surf('paving', 300, 166, {color:0x9a968c}), -0.05); gp.userData.shear = true; } // the city floor climbs with the street; the port stays level
    plane(-7, 7, ZS - 4, ZN + 4, texMat(paveT(), 2, 28, {roughness:0.85}), 0.02);                       // the promenade with its wave pavement
    for (const s of [-1, 1]) { plane(s > 0 ? 7 : -12, s > 0 ? 12 : -7, ZS - 4, ZN + 4, surf('asphalt', 1, 30), 0.01); plane(s > 0 ? 12 : -15.2, s > 0 ? 15.2 : -12, ZS - 4, ZN + 4, texMat(tileT(), 2, 100, {roughness:0.9}), 0.04);
      boxAt(0.25, 0.14, ZN - ZS, s * 7.1, 0.07, 0, toon(0xb8b4aa)); boxAt(0.25, 0.14, ZN - ZS, s * 12, 0.07, 0, toon(0xb8b4aa)); }
    // Miró-style mosaic circle in the pavement and the Canaletes fountain
    { const m = new THREE.Mesh(new THREE.CircleGeometry(3.4, 40), stdMat({map:tex('mosaic', 256, 256, (g, w, h) => { g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h); const c = ['#d6001c', '#f2c400', '#1d4f9f', '#141414']; for (let i = 0; i < 9; i++) { g.fillStyle = c[i % 4]; g.beginPath(); g.arc(rand(40, 216), rand(40, 216), rand(14, 44), rand(0, 6), rand(0, 6) + rand(2, 5)); g.fill(); } g.strokeStyle = '#141414'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.stroke(); for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 1, h); g.fillRect(0, x, w, 1); } }), roughness:0.6})); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.035, -18); scene.add(m); }
    { const z = 78, iron = toon(0x1c1c1c, {metalness:0.6, roughness:0.4}); mesh(CG.cyl, iron, G, 0, 0.5, z).scale.set(0.7, 1.0, 0.7); mesh(CG.cyl, iron, G, 0, 1.6, z).scale.set(0.3, 1.4, 0.3); mesh(CG.sph, iron, G, 0, 2.4, z).scale.set(0.42, 0.3, 0.42); mesh(CG.cyl, iron, G, 0, 3.2, z).scale.set(0.06, 1.6, 0.06);
      for (let k = 0; k < 4; k++) { const a = k * 1.57; mesh(CG.sph, stdMat({color:0xfff2c8, emissive:0xffe0a0, emissiveIntensity:0.5}), G, Math.cos(a) * 0.5, 3.7, z + Math.sin(a) * 0.5).scale.set(0.16, 0.2, 0.16); } E.circle(0, z, 0.8); }
    // rows of plane trees, lamps, benches, stalls
    for (let z = ZS + 6; z < ZN; z += 9) for (const s of [-1, 1]) { if (Math.abs(z + 18) < 5) continue; plane_tree(s * 5.6, z + (s > 0 ? 3 : 0), G); if ((z + 96) % 18 < 9) lamp(s * 6.6, z + 4.5, G); }
    [[-3.3, 62, 1], [3.3, 44, 0], [-3.3, 22, 1], [3.3, 2, 1], [-3.3, -38, 0], [3.3, -56, 1], [-3.3, -74, 1]].forEach(([x, z, f]) => kiosk(x, z, G, f));
    for (let z = ZS + 12; z < ZN; z += 21) for (const s of [-1, 1]) { const bx = s * 4.4; mesh(CG.box, toon(0xa8793f, {roughness:0.8}), G, bx, 0.45, z).scale.set(0.5, 0.08, 1.8); mesh(CG.box, toon(0x2a2a2a), G, bx, 0.22, z).scale.set(0.4, 0.44, 0.1); E.box(bx - 0.25, bx + 0.25, z - 0.9, z + 0.9, 0.5); }
    // the two walls of the Rambla: houses of different heights; openings for the market (west) and the palm-tree square (east)
    balc = [];
    for (const s of [-1, 1]) { let z = ZS; let n = s > 0 ? 3 : 0;
      while (z < ZN) { const w = rand(11, 17), z1 = Math.min(ZN, z + w), gap = s < 0 ? (z < 14 && z1 > -4) : (z < -30 && z1 > -58);
        if (gap) { z = s < 0 ? 14 : -30; continue; }
        const h = rand(15, 21), fm = texMat(facade(n), Math.max(1, Math.round((z1 - z) / 9)), 1, {roughness:0.85}), cx = s * 21.2, cz = (z + z1) / 2;
        boxAt(12, h, z1 - z, cx, h / 2, cz, fm, {cast:true, collide:true}); boxAt(12.6, 0.5, z1 - z + 0.3, cx, h + 0.25, cz, toon(0x9a8a7a));
        for (let k = z + 2.2; k < z1 - 1.5; k += 4.4) { const nm = SHOPN[(TX.sn = (TX.sn || 0) + 1) % SHOPN.length]; const sh = new THREE.Mesh(TX.pg || (TX.pg = new THREE.PlaneGeometry(4, 3.4)), TX['sm' + nm] || (TX['sm' + nm] = stdMat({map:shopTex(nm), roughness:0.3}))); sh.position.set(s * 15.17, 1.7, k); sh.rotation.y = -s * Math.PI / 2; G.add(sh); }
        for (let k = z + 2.6; k < z1 - 2; k += 4.6) { inst('slab', CG.box, toon(0xd8d2c4), s * 14.5, 4.55, k, 1.4, 0.16, 3.0); inst('rail', CG.box, stdMat({map:tex('rail', 64, 32, (g, w2, h2) => { g.clearRect(0, 0, w2, h2); g.fillStyle = '#161616'; g.fillRect(0, 0, w2, 3); g.fillRect(0, h2 - 3, w2, 3); for (let x = 0; x < w2; x += 6) g.fillRect(x, 0, 2, h2); }), transparent:true, alphaTest:0.4, side:THREE.DoubleSide}), s * 13.83, 5.15, k, 0.04, 1.0, 3.0);
          E.box(s > 0 ? 13.8 : -15.2, s > 0 ? 15.2 : -13.8, k - 1.5, k + 1.5, 4.63); balc.push([s * 14.45, k, s]); }
        z = z1 + 0.02; n++; } }
    // west opening: the iron-and-glass market gate
    { const iron = toon(0x2a3a34, {metalness:0.5, roughness:0.5}); plane(-40, -15.2, -4, 14, texMat(tileT(), 12, 9, {roughness:0.9}), 0.04);
      for (const z of [-3, 13]) boxAt(1, 8, 1, -22, 4, z, iron, {cast:true, collide:true});
      const arch = new THREE.Mesh(new THREE.TorusGeometry(8, 0.4, 8, 24, Math.PI), iron); arch.position.set(-22, 8, 5); arch.rotation.y = Math.PI / 2; G.add(arch);
      const gl = new THREE.Mesh(new THREE.CircleGeometry(7.6, 24, 0, Math.PI), stdMat({map:tex('vitral', 256, 128, (g, w, h) => { for (let i = 0; i < 60; i++) { g.fillStyle = pick(['#d6304a', '#f2c400', '#2a7ad0', '#2a9a5a', '#f4f0e6']); g.fillRect((i % 12) * 22, (i / 12 | 0) * 26, 20, 24); } g.fillStyle = '#141414'; g.font = 'bold 26px Georgia'; g.textAlign = 'center'; g.fillText('MERCAT', w / 2, 118); }), transparent:true, opacity:0.85, side:THREE.DoubleSide})); gl.position.set(-22, 8, 5); gl.rotation.y = Math.PI / 2; G.add(gl);
      boxAt(16, 9, 24, -34, 4.5, 5, texMat(facade(1), 2, 1, {roughness:0.85}), {cast:true, collide:true});
      for (let i = 0; i < 4; i++) { const z = -1 + i * 4; mesh(CG.box, toon(0xa8793f, {roughness:0.8}), G, -18.5, 0.5, z).scale.set(2.2, 1.0, 1.4); for (let k = 0; k < 6; k++) mesh(CG.sph, toon(pick([0xff8a10, 0xd6001c, 0xf2c400, 0x4a8a2a])), G, -19.2 + (k % 3) * 0.7, 1.12, z - 0.3 + (k / 3 | 0) * 0.6).scale.set(0.2, 0.18, 0.2); E.box(-19.6, -17.4, z - 0.7, z + 0.7, 1.0); } }
    // east opening: arcaded square with palms, fountain and orange trees
    { plane(15.2, 46, -58, -30, texMat(tileT(), 14, 13, {roughness:0.9}), 0.04); const arc = texMat(facade(3), 3, 1, {roughness:0.85});
      boxAt(4, 16, 30, 48, 8, -44, arc, {cast:true, collide:true}); boxAt(30, 16, 4, 31, 8, -60, arc, {cast:true, collide:true}); boxAt(30, 16, 4, 31, 8, -28, arc, {cast:true, collide:true}); E.box(15.2, 16, -30, -26, 16);
      const f = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.2, 0.7, 24), surf('granite', 3, 1)); f.position.set(31, 0.35, -44); G.add(f); mesh(CG.cyl, stdMat({color:0x4aa0c8, roughness:0.1}), G, 31, 0.72, -44).scale.set(2.8, 0.04, 2.8); mesh(CG.cyl, surf('granite', 1, 2), G, 31, 1.4, -44).scale.set(0.3, 2.2, 0.3); mesh(CG.cyl, surf('granite', 2, 1), G, 31, 2.5, -44).scale.set(1.1, 0.14, 1.1); E.circle(31, -44, 3.2, 0.72);
      for (const [x, z] of [[22, -52], [40, -52], [22, -36], [40, -36]]) { const pg = VEG.palm({kind:'date', h:rand(8.5, 9.5)}); pg.rotation.y = Math.random() * 6; pg.position.set(x, 0, z); G.add(pg); E.circle(x, z, 0.35); }
      for (const [x, z] of [[18, -56], [26, -56], [36, -56], [44, -56], [18, -32], [26, -32], [36, -32], [44, -32], [44, -44]]) orangeTree(x, z, G); }
    for (const [x, z] of [[-9.5, 70], [9.5, 52], [-9.5, 30], [9.5, 12], [-9.5, -24], [9.5, -8], [-9.5, -66], [9.5, -72]]) orangeTree(x, z, G);
    for (const [x, z] of [[4.2, 68], [-4.2, 50], [4.2, 30], [-4.2, 8], [4.2, -24], [-4.2, -48], [4.2, -64]]) for (const dz of [-1.5, 1.5]) { // café terraces under parasols
      mesh(CG.cyl, toon(0xf4f4f0), G, x, 0.72, z + dz).scale.set(0.45, 0.04, 0.45); mesh(CG.cyl, toon(0x3a3a3a), G, x, 0.36, z + dz).scale.set(0.04, 0.72, 0.04);
      for (const a of [0.8, 3.9]) { mesh(CG.box, toon(0x8a5a2a), G, x + Math.cos(a) * 0.7, 0.45, z + dz + Math.sin(a) * 0.7).scale.set(0.4, 0.05, 0.4); mesh(CG.box, toon(0x8a5a2a), G, x + Math.cos(a) * 0.88, 0.7, z + dz + Math.sin(a) * 0.88).scale.set(0.05, 0.5, 0.4); }
      mesh(CG.cyl, toon(0xd8d8d8), G, x, 1.2, z + dz).scale.set(0.025, 2.4, 0.025); const pr = mesh(CG.cone, toon(dz < 0 ? 0xf4e8c8 : 0xc8392a, {roughness:0.8}), G, x, 2.45, z + dz); pr.scale.set(1.35, 0.4, 1.35); E.circle(x, z + dz, 0.95, 0.76); }
    for (const [x, z] of [[-1.9, 34], [1.9, -4], [-1.9, -60]]) { mesh(CG.box, toon(0x8a8a86), G, x, 0.25, z).scale.set(0.9, 0.5, 0.9); E.box(x - 0.45, x + 0.45, z - 0.45, z + 0.45, 0.5); } // plinths of the living statues
    for (let k = 0; k < 6; k++) { const b = makeVehicle('bike', 0xd6001c, {share:true, lod:true}); b.g.position.set(-11.3, 0, 46 + k * 0.8); b.g.rotation.y = Math.PI / 2 - 0.3; G.add(b.g); } mesh(CG.box, toon(0x3a3a3a), G, -11.75, 0.45, 48).scale.set(0.12, 0.9, 5.4); E.box(-12, -10.4, 45.4, 50.6, 1.0);
    for (const [x, z, ry] of [[10.7, 24, 0], [10.7, 18.4, 0], [-10.7, -44, Math.PI], [10.7, -76, 0]]) { const t = makeVehicle('taxiBA', 0x141414, {lod:true, region:'paris'}); t.g.position.set(x, 0, z); t.g.rotation.y = ry; G.add(t.g); E.box(x - 1, x + 1, z - 2.3, z + 2.3, 1.5); }
    { const x = 13.4, z = -8, red = toon(0xd6001c); for (const s of [-1, 1]) { mesh(CG.box, toon(0x2a2a2a), G, x + s * 0.9, 0.5, z).scale.set(0.08, 1.0, 4.2); } mesh(CG.box, toon(0x2a2a2a), G, x, 0.5, z - 2.1).scale.set(1.8, 1.0, 0.08); E.box(x - 0.95, x + 0.95, z - 2.15, z + 2.15, 1.0);
      mesh(CG.cyl, toon(0x2a2a2a), G, x, 1.6, z + 2.4).scale.set(0.05, 3.2, 0.05); E.circle(x, z + 2.4, 0.12); const d = mesh(CG.box, red, G, x, 3.3, z + 2.4); d.scale.set(0.7, 0.7, 0.06); d.rotation.z = Math.PI / 4; }
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('GRAN TEATRE', {w:512, h:74, bg:'#3a2a1a', color:'#f2d27a', size:48}), roughness:0.6})); sg.position.set(-15.12, 5.6, -22); sg.rotation.y = Math.PI / 2; G.add(sg); }
    // a small stage for the assembly (steps you can climb) and banners across the street
    { boxAt(7, 1.0, 4, 0, 0.5, 88, toon(0xa8793f, {roughness:0.8}), {collide:true}); for (let k = 0; k < 2; k++) boxAt(2.4, 0.33 * (k + 1), 0.6, 0, 0.165 * (k + 1), 85.4 + k * 0.6 - 0.3, toon(0xa8793f, {roughness:0.8}), {collide:true});
      for (const [z, t] of [[58, 'LA VIVIENDA ES UN DERECHO'], [10, "L'HABITATGE ÉS UN DRET · VAGA GENERAL"], [-46, 'BAJEMOS LOS ALQUILERES']]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.5), stdMat({map:textTex(t, {w:1024, h:70, bg:'#fffdf2', color:'#b8141e', size:44}), side:THREE.DoubleSide, roughness:0.9})); b.position.set(0, 8.2, z); G.add(b); for (const s of [-1, 1]) mesh(CG.cyl, toon(0x2a2a2a), G, s * 13.2, 8.6, z).scale.set(0.01, 0.01, 0.01); } }
    // south end: the port monument (column with a statue), then the harbour, the beach and the sail-shaped hotel
    { const gr = surf('granite', 3, 1), bz0 = toon(0x3e4a44, {metalness:0.55, roughness:0.45}), MG = new THREE.Group();
      boxAt(13, 0.6, 13, 0, 0.3, -104, gr, {collide:true}); boxAt(10.5, 0.6, 10.5, 0, 0.9, -104, gr, {collide:true}); boxAt(8, 3.2, 8, 0, 2.8, -104, gr, {cast:true, collide:true}); E.box(-4, 4, -108, -100, 99);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4, lx = Math.cos(a) * 6.2, lz = -104 + Math.sin(a) * 6.2, L = new THREE.Group(); mesh(CG.sph, bz0, L, 0, 0.55, 0).scale.set(0.55, 0.5, 1.2); mesh(CG.sph, bz0, L, 0, 1.0, 1.0).scale.set(0.5, 0.5, 0.5); mesh(CG.sph, bz0, L, 0, 0.95, 0.8).scale.set(0.7, 0.7, 0.55); for (const s of [-1, 1]) mesh(CG.box, bz0, L, s * 0.3, 0.2, 1.1).scale.set(0.25, 0.3, 1.0); L.position.set(lx, 1.2, lz); L.rotation.y = Math.atan2(lx, lz + 104); MG.add(L); } // bronze lions on the steps
      const col = new THREE.Mesh(new THREE.LatheGeometry([[2.4, 0], [2.4, 0.8], [1.9, 1.2], [1.7, 2.2], [1.45, 36], [1.5, 37.4], [2.3, 38.2], [2.5, 39.2], [2.5, 39.8], [0, 39.8]].map(p => new THREE.Vector2(p[0], p[1])), 20), texMat(tex('flute', 64, 64, (g) => { g.fillStyle = '#4c5650'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(i * 8, 0, 3, 64); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(i * 8 + 4, 0, 2, 64); } }), 3, 1, {metalness:0.5, roughness:0.5})); col.position.set(0, 4.4, -104); col.castShadow = true; scene.add(col);
      mesh(CG.sph, bz0, MG, 0, 45.6, -104).scale.set(1.9, 1.5, 1.9); for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; mesh(CG.box, bz0, MG, Math.cos(a) * 2.2, 43.4, -104 + Math.sin(a) * 2.2).scale.set(0.5, 1.6, 0.5); }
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
      for (let i = 0; i < 90; i++) { const x = rand(75, 425), z = rand(-168, -130), c = pick([0xd6304a, 0xf2c400, 0x2a7ad0, 0xffffff, 0xff7a10, 0x2a9a8a]); umb.push([x, 2.1 + BY(z), z, 1.5, 0.45, 1.5, 0, 0, rand(-0.12, 0.12), c]); pole.push([x, 1.05 + BY(z), z, 0.03, 2.1, 0.03]); for (const s of [-1, 1]) bed.push([x + s * 0.9, 0.24 + BY(z + 0.6), z + 0.6, 0.6, 0.08, 1.8, rand(-0.3, 0.3), -0.12, 0, pick([0xffffff, 0x2a7ad0, 0xf2c400])]); }
      BI(CG.cyl, toon(0x8b6e4e), trunk); BI(CG.sph, toon(0x3f8a3a), frond); BI(CG.cone, toon(0xffffff, {roughness:0.8}), umb); BI(CG.cyl, toon(0xd8d8d8), pole); BI(CG.box, toon(0xffffff, {roughness:0.9}), bed);
      for (const x of [120, 210, 300, 390]) { boxAt(9, 3, 5, x, 1.5, -128, toon(0xf4efe2)); boxAt(10, 0.25, 6.4, x, 3.1, -128, toon(pick([0x2a7ad0, 0xd6304a, 0x1d7a5a]))); const s2 = new THREE.Mesh(new THREE.PlaneGeometry(6, 1), stdMat({map:textTex('XIRINGUITO', {w:256, h:44, bg:'#141414', color:'#ffd27a', size:30})})); s2.position.set(x, 2.3, -125.4); scene.add(s2); }
      for (const x of [165, 255, 345]) { for (const s of [-1, 1]) mesh(CG.cyl, toon(0xf2c400), scene, x + s * 4.5, 1.2 + BY(-150), -150).scale.set(0.06, 2.4, 0.06); const net = mesh(CG.box, stdMat({color:0xffffff, transparent:true, opacity:0.5}), scene, x, 1.9 + BY(-150), -150); net.scale.set(9, 0.9, 0.02); }
      { const gold = stdMat({color:0xd8a030, metalness:0.9, roughness:0.3}); const f = mesh(CG.sph, gold, scene, 470, 20, -135); f.scale.set(26, 9, 5); f.rotation.z = 0.12; const tl = mesh(CG.cone, gold, scene, 446, 19, -135); tl.scale.set(7, 12, 3); tl.rotation.z = -Math.PI / 2; for (const k of [-1, 1]) mesh(CG.box, toon(0x8a8a86), scene, 470 + k * 10, 6, -135).scale.set(1.5, 12, 1.5);
        boxAt(26, 140, 26, 500, 70, -100, toon(0x6f8fa8, {metalness:0.5, roughness:0.2})); boxAt(26, 140, 26, 540, 70, -100.5, toon(0xd8d4c8)); }
      { const iron = toon(0x6a6e72, {metalness:0.6}); for (const [x, hh] of [[-150, 70], [150, 80]]) { const t = mesh(CG.box, iron, scene, x, hh / 2, -210); t.scale.set(5, hh, 5); mesh(CG.box, iron, scene, x, hh, -210).scale.set(10, 4, 10); }
        const cab = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-150, 68, -210), new THREE.Vector3(150, 78, -210), new THREE.Vector3(-150, 68, -210), new THREE.Vector3(-420, 110, -160)]), new THREE.LineBasicMaterial({color:lin(0x2a2a2a)})); cab.position.z = 0; cab.userData.flat = true; scene.add(cab);
        gondola = mesh(CG.box, toon(0xd6001c), scene, 0, 70, -210); gondola.scale.set(3.2, 2.6, 2.2); }
      boats = []; for (let i = 0; i < 7; i++) { const b = new THREE.Group(); mesh(CG.sph, toon(0xf4f4f0), b, 0, 0.3, 0).scale.set(1.2, 0.6, 4); mesh(CG.cyl, toon(0xc8ccd0), b, 0, 5, 0).scale.set(0.07, 10, 0.07); const sl = mesh(CG.cone, toon(pick([0xffffff, 0xf4e8c8, 0xd6304a]), {side:THREE.DoubleSide}), b, 0, 5.2, -1.2); sl.scale.set(0.1, 8.5, 2.6); b.position.set(rand(-200, 520), SEA + 0.25, rand(-420, -200)); b.rotation.y = Math.PI / 2; scene.add(b); boats.push({b, sp:rand(1.5, 4) * (i % 2 ? 1 : -1)}); }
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
        const fm5 = [0, 1, 2, 3, 4, 5].map(i => texMat(facade(i), 5, 1, {roughness:0.9})), lists = [[], [], [], [], [], []], trees = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(); let n = 0;
        for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) for (let j = 0; j < 11; j++) { const x = sd * (64 + i * 54), z = -72 + j * 54; if (Math.abs(x) < 100 && z > ZN - 12 && z < 300) continue; const h = rand(17, 24); lists[n++ % 6].push([x, h / 2 - 2, z, 40, h + 4, 40]);
          for (const [a, b] of [[-24, -24], [24, -24], [-24, 24], [24, 24], [0, -25], [0, 25], [-25, 0], [25, 0]]) trees.push([x + a, 4.5, z + b, 2.6, 3.4, 2.6]); }
        lists.forEach((L, k) => { if (!L.length) return; const im = new THREE.InstancedMesh(CG.box, [fm5[k], fm5[k], roofM, roofM, fm5[k], fm5[k]], L.length); L.forEach((it, i) => { m4.compose(v3.set(it[0], it[1], it[2]), q.identity(), sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); });
        { const im = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), surf('leaves', 2, 2, {color:0x8eb070}), trees.length); trees.forEach((it, i) => { m4.compose(v3.set(it[0], it[1], it[2]), q.identity(), sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.frustumCulled = false; scene.add(im); } }
      const st = surf('stone', 2, 6, {color:0xd8c09a, roughness:0.9}), spire = (x, z, h, r) => { lathe([[r, 0], [r * 0.92, h * 0.45], [r * 0.6, h * 0.8], [r * 0.22, h * 0.95], [0, h]], 0, x, z, 1, 1, 0, st); mesh(CG.sph, toon(0xf2c400), scene, x, h + 0.6, z).scale.set(r * 0.3, r * 0.3, r * 0.3); };
      const bx = 0, bz = 232; { const gw = (rep, portal) => texMat(tex('bas' + portal, 256, 256, (g, w, h) => { g.fillStyle = '#cdb48c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.14, 2); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,70,40,.18)'; g.fillRect(rand(0, w), rand(0, h), rand(2, 5), rand(10, 40)); }
        const arch = (x, y, ww, hh, fill) => { g.fillStyle = fill; g.beginPath(); g.moveTo(x - ww / 2, y); g.lineTo(x - ww / 2, y - hh * 0.6); g.quadraticCurveTo(x - ww / 2, y - hh * 0.92, x, y - hh); g.quadraticCurveTo(x + ww / 2, y - hh * 0.92, x + ww / 2, y - hh * 0.6); g.lineTo(x + ww / 2, y); g.fill(); };
        if (portal) { for (const [x, ww, hh] of [[64, 44, 110], [128, 60, 150], [192, 44, 110]]) { arch(x, 256, ww + 14, hh + 12, '#a88c62'); arch(x, 256, ww, hh, '#2a2018'); arch(x, 256 - hh * 0.55, ww * 0.8, hh * 0.4, '#5a7ab0'); } g.fillStyle = '#e8d8b0'; g.beginPath(); g.arc(128, 66, 26, 0, 7); g.fill(); for (let k = 0; k < 12; k++) { g.fillStyle = pick(['#c8203a', '#2a7ad0', '#f2c400', '#2a9a5a']); g.beginPath(); g.moveTo(128, 66); g.arc(128, 66, 22, k / 12 * 6.283, (k + 1) / 12 * 6.283); g.fill(); } }
        else for (const x of [64, 192]) { arch(x, 236, 60, 190, '#a88c62'); arch(x, 232, 46, 176, '#2a2a3a'); for (let k = 0; k < 14; k++) { g.fillStyle = pick(['rgba(200,32,58,.7)', 'rgba(42,122,208,.7)', 'rgba(242,196,0,.7)', 'rgba(42,154,90,.7)', 'rgba(240,120,30,.7)']); g.fillRect(x - 20 + (k % 2) * 21, 70 + (k / 2 | 0) * 22, 19, 20); } } }), rep, 1, {roughness:0.9});
      const sideM = gw(4, 0), frontM = gw(1, 1), bb2 = new THREE.Mesh(new THREE.BoxGeometry(46, 40, 80), [sideM, sideM, st, st, frontM, frontM]); bb2.position.set(bx, 20, bz); scene.add(bb2); }
      plane(-70, 70, ZN + 3, 190, surf('grass', 14, 9), 0.0); plane(-5, 5, ZN + 3, 190, texMat(tileT(), 5, 45, {roughness:0.9}), 0.03); // the square in front of the basilica: lawn, pond, trees
      { const pond = new THREE.Mesh(new THREE.CircleGeometry(16, 40), stdMat({color:0x3a8ab0, roughness:0.08, metalness:0.3})); pond.rotation.x = -Math.PI / 2; pond.position.set(-30, 0.05, 150); pond.scale.set(1.5, 1, 1); scene.add(pond);
        for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * rand(9, 64), z = rand(ZN + 8, 186); if (Math.hypot((x + 30) / 1.5, z - 150) < 18) continue; const tg = VEG.tree({h:rand(7.5, 9.5), r:rand(2.8, 3.4), kind:i % 3 ? 'round' : 'wide', color:0xa8cc90}); tg.position.set(x, 0, z); tg.rotation.y = Math.random() * 6; bake(tg); } } spire(bx, bz, 150, 9); for (const [dx, dz] of [[-9, -9], [9, -9], [-9, 9], [9, 9]]) spire(bx + dx, bz + dz, 118, 5.5); spire(bx, bz - 22, 126, 6.5);
      for (const zz of [-36, 36]) for (const dx of [-15, -5, 5, 15]) spire(bx + dx, bz + zz, dx * dx > 100 ? 92 : 104, 4);
      { // life in the square: gravel paths, a fountain with flower beds, the pond's stone rim and reeds, benches, lamps, hedges, a kiosk, parked tour coaches, visitors, cranes over the basilica
        const Q = new THREE.Group(), gravel = surf('sand', 3, 14, {color:0xd8c8a8}), stone = surf('granite', 2, 1), iron = toon(0x1c1c1c, {metalness:0.6}), wd = toon(0x8a5a2a, {roughness:0.8});
        plane(-64, 64, 138, 142, surf('sand', 30, 1, {color:0xd8c8a8}), 0.02); for (const sx of [-1, 1]) { const pth = plane(sx * 30 - 2, sx * 30 + 2, ZN + 6, 186, gravel, 0.02); }
        { const fz = 140, rim = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.4, 8, 36), stone); rim.rotation.x = Math.PI / 2; rim.position.set(0, 0.35, fz); Q.add(rim); const wt = new THREE.Mesh(new THREE.CircleGeometry(5.1, 36), stdMat({color:0x5ab0d0, roughness:0.08, metalness:0.3, transparent:true, opacity:0.9})); wt.rotation.x = -Math.PI / 2; wt.position.set(0, 0.42, fz); wt.userData.flat = false; Q.add(wt);
          mesh(CG.cyl, stone, Q, 0, 0.9, fz).scale.set(0.9, 1.8, 0.9); const bowl = mesh(CG.sph, stone, Q, 0, 1.9, fz); bowl.scale.set(2.0, 0.35, 2.0); mesh(CG.cyl, stone, Q, 0, 2.6, fz).scale.set(0.35, 1.2, 0.35);
          const jet = stdMat({color:0xdff4ff, transparent:true, opacity:0.7, roughness:0.1}); for (let k = 0; k < 10; k++) { const a2 = k / 10 * 6.283; for (let j = 0; j < 5; j++) { const t = j / 4, d = mesh(CG.sphLo, jet, Q, Math.cos(a2) * (0.4 + t * 1.5), 3.2 + Math.sin(t * Math.PI) * 0.9 - t * 1.3, fz + Math.sin(a2) * (0.4 + t * 1.5)); d.scale.setScalar(0.09 - t * 0.04); d.castShadow = false; } }
          for (let k = 0; k < 8; k++) { const a2 = k / 8 * 6.283 + 0.39, fxp = Math.cos(a2) * 9, fzp = fz + Math.sin(a2) * 9; const bed = mesh(CG.cyl, toon(0x3a2616, {roughness:1}), Q, fxp, 0.1, fzp); bed.scale.set(2.2, 0.2, 2.2); VEG.flowers(Q, fxp, 0.2, fzp, 1.9, 14, k % 2 ? [0xe84a7a, 0xffffff, 0xf2c400] : [0xc84ae8, 0xff7a2a, 0xffffff], 0.16); const hb = VEG.bush({r:0.9, lobes:3, sprigs:6, color:0x8ab878}); hb.position.set(fxp, 0.1, fzp); Q.add(hb); } }
        { const rim = new THREE.Mesh(new THREE.TorusGeometry(16, 0.35, 6, 48), stone); rim.rotation.x = Math.PI / 2; rim.scale.set(1.5, 1, 1); rim.position.set(-30, 0.15, 150); Q.add(rim);
          for (let k = 0; k < 14; k++) { const a2 = rand(0, 6.283); VEG.rosette({into:Q, x:-30 + Math.cos(a2) * 22.5, z:150 + Math.sin(a2) * 15, y:0.05, kind:'broad', up:true, n:5, len:rand(1.2, 1.8), color:0xb8d8a0}); }
          for (let k = 0; k < 9; k++) { const pad = new THREE.Mesh(new THREE.CircleGeometry(rand(0.5, 0.9), 12), stdMat({color:0x4a8a3a, roughness:0.8})); pad.rotation.x = -Math.PI / 2; pad.position.set(-30 + rand(-18, 18), 0.08, 150 + rand(-11, 11)); Q.add(pad); if (k % 3 === 0) { const fl = mesh(CG.petals, stdMat({color:0xf8c8e0, side:THREE.DoubleSide}), Q, pad.position.x, 0.14, pad.position.z); fl.scale.setScalar(0.32); } }
          for (let k = 0; k < 5; k++) { const dk = new THREE.Group(), dx = -30 + rand(-16, 16), dz = 150 + rand(-10, 10); mesh(CG.sphLo, toon(k % 2 ? 0xf4f4f0 : 0x6a5a3a), dk, 0, 0.16, 0).scale.set(0.2, 0.14, 0.32); mesh(CG.sphLo, toon(k % 2 ? 0xf4f4f0 : 0x2a6a4a), dk, 0, 0.36, 0.22).scale.setScalar(0.1); mesh(CG.cone, toon(0xf2a010), dk, 0, 0.35, 0.34).scale.set(0.04, 0.1, 0.04); dk.position.set(dx, 0.05, dz); dk.rotation.y = rand(0, 6); Q.add(dk); } }
        const bench = (x, z, ry) => { const b = new THREE.Group(); for (let k = 0; k < 4; k++) mesh(CG.box, wd, b, 0, 0.46, -0.18 + k * 0.12).scale.set(1.9, 0.04, 0.1); for (let k = 0; k < 3; k++) mesh(CG.box, wd, b, 0, 0.62 + k * 0.14, -0.3).scale.set(1.9, 0.1, 0.04); for (const sx of [-0.8, 0.8]) { mesh(CG.box, iron, b, sx, 0.23, 0).scale.set(0.06, 0.46, 0.5); mesh(CG.box, iron, b, sx, 0.7, -0.3).scale.set(0.06, 0.6, 0.06); } b.position.set(x, 0, z); b.rotation.y = ry; Q.add(b); };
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
      for (const k of [0, 1]) { const cr = mesh(CG.box, toon(0xf2c400), scene, bx + 24 + k * 14, 150, bz - 20 + k * 30); cr.scale.set(0.8, 60, 0.8); const jb = mesh(CG.box, toon(0xf2c400), scene, bx + 24 + k * 14, 178, bz - 8 + k * 30); jb.scale.set(0.6, 0.6, 44); } // construction cranes
      { const tw = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3, 150, 8), toon(0xe8e8e8)); tw.position.set(-140, 250, 640); tw.userData.flat = true; scene.add(tw); const ch = boxAt(26, 22, 18, -40, 196, 640, toon(0xd8c8a8)); ch.userData.flat = true; const sp = mesh(CG.cone, toon(0xd8c8a8), scene, -40, 222, 640); sp.scale.set(5, 30, 5); sp.userData.flat = true; }
      [[-420, 520, 160, 260], [-60, 640, 190, 300], [320, 600, 140, 240], [-520, -60, 120, 210], [-300, -300, 110, 170]].forEach(([x, z, h, r]) => lathe([[r, 0], [r * 0.8, h * 0.4], [r * 0.4, h * 0.85], [0, h]], 0, x, z, 1, 0.8, -1, surf('forest', 5, 2)));
      const tw = mesh(CG.cyl, toon(0xd8d8d8), scene, -70, 215, 640); tw.scale.set(1.2, 50, 1.2); }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    for (const k in I) { const p = I[k], im = new THREE.InstancedMesh(p.geo, p.mat, p.a.length); p.a.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m4.compose(v.set(it[0], it[1], it[2]), q, sc.set(it[3], it[4], it[5])); im.setMatrixAt(i, m4); }); im.castShadow = true; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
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
  P.build = () => {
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
