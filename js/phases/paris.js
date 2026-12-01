'use strict';
/* =====================================================================
   FASE 4 — PARIS · Place de la République · Abril 2027
   Fanfarra pela democracia: manifestantes convencidos tocam e seguem
   Jacques. Policiais são convertidos com o megafone; black blocs são
   afastados. No fim, Jacques sobe no monumento com a bandeira.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -84, X1 = 84, Z0 = -42, Z1 = 42, NEED2 = 5, NEED_BAND = 8, NEED_BLOC = 5;   // 12 activists (1 point each), 8 musicians in the band, 5 police, 5 black blocs
  const INSTR = ['trumpet', 'trombone', 'tuba', 'drum', 'sax', 'clarinet', 'bassdrum', 'cymbals'];
  const BAND_SND = {trumpet:'band_trumpet_loop', trombone:'band_trombone_loop', tuba:'band_tuba_loop', drum:'band_drum_loop', sax:'band_sax_loop', clarinet:'band_clarinet_loop', bassdrum:'band_drum_loop', cymbals:'band_drum_loop'};
  const P = {
    npcRegion:'par', // NPC models: this map's own cast first (npc_par_<kind>_<f|m>), then the shared cast
    id:'paris', cine:true, flag:'fr', music:'violon', callMode:'dm', need:12, touch:['talk', 'crouch', 'sprint', 'mega', 'fire'], touchIcons:{fire:'violin'}, touchLabels:{fire:'violin'},
    sky:{top:0x4f8ac8, bot:0xe8e6e0, fog:0xe2e0d8, sunPos:[260, 240, -900], clouds:16, hemi:0.56, sun:2.15},
    hero:{glb:'models/hero_paris.glb', skin:0xeec4a8, eye:0x3a2a1a, hair:0x0c0a09, style:'short', top:0xf7f7f3, longSleeve:true, legs:{tex:'denim', a:'#33507f'}, shoes:0x3a2414, extras:['scarf', 'megaphone'], megaHide:true, scarfColor:0xc8102e},
  };
  let gathered = [];
  let band, trail, calmed, blocs, beacon, crowd, heroFlag, shotDone, statue;

  function haussmann() {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(140,120,90,.35)'; g.lineWidth = 1.2; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
      noiseOverlay(g, w, h, 0.06, 2);
      for (const x of [34, 150]) {
        g.fillStyle = '#d9cdb2'; g.fillRect(x - 8, 20, 74, 190);
        g.fillStyle = '#3a4656'; g.fillRect(x, 30, 58, 150); g.fillStyle = 'rgba(200,220,240,.3)'; g.fillRect(x + 4, 34, 22, 142); g.fillRect(x + 32, 34, 22, 142);
        g.fillStyle = '#e9dfc8'; g.fillRect(x + 27, 30, 4, 150); g.fillRect(x, 100, 58, 4);
        g.fillStyle = '#6a7a5a'; g.fillRect(x - 20, 30, 16, 150); g.fillRect(x + 62, 30, 16, 150);
        g.fillStyle = '#1a1a1a'; g.fillRect(x - 10, 172, 78, 4); for (let k = x - 8; k < x + 68; k += 6) g.fillRect(k, 150, 2, 24);
      }
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 240, w, 16);
    });
  }
  // Parisian shopfronts: painted wooden frame, lettering, lit window with goods, glazed door (cached per name/colour)
  const SHOPN = ['BOULANGERIE', 'PHARMACIE', 'CAFÉ', 'LIBRAIRIE', 'FROMAGERIE', 'FLEURISTE', 'BISTROT', 'TABAC · PRESSE', 'PÂTISSERIE', 'QUINCAILLERIE'];
  const SHOPT = {}; let shopK = 0;
  function shopMat(col) {
    const name = SHOPN[shopK++ % SHOPN.length], key = name + col;
    if (SHOPT[key]) return SHOPT[key];
    const hex = '#' + new THREE.Color(col).getHexString();
    const tex = canvasTex(256, 168, (g, w, h) => {
      g.fillStyle = hex; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
      g.fillStyle = '#e8d8a8'; g.font = 'bold 19px Georgia, serif'; g.textAlign = 'center'; g.fillText(name, w / 2, 24);
      const win = (x0, x1) => { const gr = g.createLinearGradient(0, 36, 0, 150); gr.addColorStop(0, '#f6e2b0'); gr.addColorStop(1, '#a8834e'); g.fillStyle = gr; g.fillRect(x0, 38, x1 - x0, 112);
        for (let r = 0; r < 3; r++) { g.fillStyle = '#6a4a2a'; g.fillRect(x0, 70 + r * 28, x1 - x0, 3); for (let k = x0 + 4; k < x1 - 8; k += 11) { g.fillStyle = pick(['#c8203a', '#f2c400', '#2a7a4a', '#f4f0e6', '#7a3a1a', '#d88a3a']); g.fillRect(k, 52 + r * 28, 8, 17); } }
        g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(x0 + 10, 150); g.lineTo(x0 + 34, 38); g.lineTo(x0 + 46, 38); g.lineTo(x0 + 22, 150); g.fill();
        g.strokeStyle = hex; g.lineWidth = 3; g.strokeRect(x0, 38, x1 - x0, 112); g.beginPath(); g.moveTo((x0 + x1) / 2, 38); g.lineTo((x0 + x1) / 2, 150); g.stroke(); };
      win(10, 150); win(198, 246);
      g.fillStyle = '#2a3440'; g.fillRect(160, 38, 30, 126); g.fillStyle = 'rgba(200,220,235,.55)'; g.fillRect(164, 44, 22, 70); g.fillStyle = '#c8a040'; g.fillRect(182, 112, 4, 8);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, 150, 160, 18); g.fillRect(190, 150, 66, 18);
    });
    return (SHOPT[key] = stdMat({map:tex, roughness:0.55, emissive:0xffe0a0, emissiveMap:tex, emissiveIntensity:0.12}));
  }
  // Haussmann façades in relief: the stone wall carries real window surrounds, glass set back in the openings, mullions, sills and lintels,
  // pediments on the étage noble, continuous wrought-iron balconies on the 2nd and 5th floors and balconnets elsewhere, belt courses and a deep cornice;
  // at street level a rusticated base with recessed shopfronts between stone pilasters, painted fascias and awnings
  let FI = null; const FM = {};
  function stoneTex() { return FM.stone || (FM.stone = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8cbb0'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(140,120,90,.32)'; g.fillRect(0, y, w, 1.2); for (let x = (y / 16 % 2) * 32; x < w; x += 64) g.fillRect(x, y, 1.2, 16); }
    noiseOverlay(g, w, h, 0.07, 2); g.fillStyle = 'rgba(90,80,60,.06)'; for (let i = 0; i < 40; i++) g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 20, 1 + Math.random() * 4); })); }
  function ironMat(rep = 1) { const k = 'iron' + rep; if (FM[k]) return FM[k]; const m = FM[k] = stdMat({map:canvasTex(256, 96, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#141414'; g.fillStyle = '#141414'; g.lineWidth = 3; g.strokeRect(2, 4, w - 4, h - 8); g.lineWidth = 2;
      for (let x = 8; x < w; x += 16) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x, h - 6); g.stroke(); }
      for (let x = 0; x < w; x += 32) { g.beginPath(); g.arc(x + 16, h / 2, 9, 0, 7); g.stroke(); g.beginPath(); g.arc(x + 16, h / 2 - 22, 5, 0, Math.PI); g.stroke(); g.beginPath(); g.arc(x + 16, h / 2 + 22, 5, Math.PI, 0); g.stroke(); }
      g.fillRect(0, 14, w, 2); g.fillRect(0, h - 16, w, 2); }), transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.5, metalness:0.4}); m.map.wrapS = THREE.RepeatWrapping; m.map.repeat.set(rep, 1); return m; }
  // block(): built in a local frame (façade along local x, facing local ±z) and placed with a rotation, so the same Haussmann front lines the square on all four sides
  let BK = {cx:0, cz:0, c:1, s:0, rot:0};
  const tr = (lx, lz) => [BK.cx + lx * BK.c + lz * BK.s, BK.cz - lx * BK.s + lz * BK.c];
  function BOX(w, h, d, lx, y, lz, mat, opts = {}) { const [wx, wz] = tr(lx, lz), m = mesh(CG.box, mat, scene, wx, y, wz); m.scale.set(w, h, d); m.rotation.order = 'YXZ'; m.rotation.y = BK.rot; m.castShadow = !!opts.cast; m.receiveShadow = true;
    if (opts.collide) { const sw = Math.abs(BK.s) > 0.5; const hw = (sw ? d : w) / 2, hd = (sw ? w : d) / 2; E.box(wx - hw, wx + hw, wz - hd, wz + hd, y + h / 2); } return m; }
  const IA = (key, geo, mat, lx, y, lz, sx, sy, sz, ry = 0, col) => { const [wx, wz] = tr(lx, lz); FI.add(key, geo, mat, wx, y, wz, sx, sy, sz, ry + BK.rot, col); };
  const ADD = (m) => { const [wx, wz] = tr(m.position.x, m.position.z); m.position.x = wx; m.position.z = wz; m.rotation.y += BK.rot; scene.add(m); return m; };
  // ---- mansard roofs: a steep, slightly bowed lower slope (brisis) in standing-seam zinc and a shallow upper slope (terrasson), the lead-grey hip lines,
  // stone dormers (lucarnes) with alternating triangular and segmental pediments, œil-de-bœuf windows above, a cast-iron crest on the ridge,
  // tall party-wall chimney stacks with rows of terracotta pots, and a zinc gutter at the cornice
  function zincTex() { return FM.zinc || (FM.zinc = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#7e8894'); gr.addColorStop(1, '#5c6672'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 2, 0, 1.5, h); }
      for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '20,24,30'},${0.03 + Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 3 + Math.random() * 10, 20 + Math.random() * 80); } })); }
  function ringRoof(w, d, rings) { // rings: [inset, y] from the eaves up; quads between consecutive rings, a flat cap on top; u runs round the perimeter (seams), v up the slope
    const P = [], U = [], I = []; let base = 0; const corners = (ins) => [[-w / 2 + ins, -d / 2 + ins], [w / 2 - ins, -d / 2 + ins], [w / 2 - ins, d / 2 - ins], [-w / 2 + ins, d / 2 - ins]];
    for (let r = 0; r < rings.length - 1; r++) { const a = corners(rings[r][0]), b = corners(rings[r + 1][0]), ya = rings[r][1], yb = rings[r + 1][1];
      for (let k = 0; k < 4; k++) { const n = (k + 1) % 4, len = Math.hypot(a[n][0] - a[k][0], a[n][1] - a[k][1]);
        P.push(a[k][0], ya, a[k][1], a[n][0], ya, a[n][1], b[n][0], yb, b[n][1], b[k][0], yb, b[k][1]); U.push(0, ya / 3, len / 3, ya / 3, len / 3, yb / 3, 0, yb / 3); I.push(base, base + 2, base + 1, base, base + 3, base + 2); base += 4; } }
    const t = corners(rings[rings.length - 1][0]), yt = rings[rings.length - 1][1]; P.push(...t.flatMap(c => [c[0], yt, c[1]])); U.push(0, 0, 1, 0, 1, 1, 0, 1); I.push(base, base + 2, base + 1, base, base + 3, base + 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; }
  function mansard(w, d, h, face) {
    const zm = FM.zincM || (FM.zincM = stdMat({map:zincTex(), roughness:0.5, metalness:0.35})), zm2 = FM.zincM2 || (FM.zincM2 = stdMat({color:0x6a737e, roughness:0.55, metalness:0.3}));
    const W = w + 0.3, D = d + 0.3, y0 = h + 0.55;
    const lower = new THREE.Mesh(ringRoof(W, D, [[0, 0], [0.32, 1.2], [0.72, 2.3], [1.15, 3.3]]), zm); lower.position.set(0, y0, 0); lower.castShadow = true; lower.receiveShadow = true; ADD(lower);   // bowed brisis
    const top = new THREE.Mesh(ringRoof(W - 2.3, D - 2.3, [[0, 0], [Math.min(W, D) * 0.28, 1.25]]), zm2); top.position.set(0, y0 + 3.3, 0); top.castShadow = true; ADD(top);   // terrasson
    BOX(W + 0.1, 0.2, 0.22, 0, y0 + 0.1, face * (D / 2 + 0.05), toon(0x4e5660, {metalness:0.4, roughness:0.5}));   // zinc gutter
    BOX(W - 2.2, 0.12, 0.14, 0, y0 + 3.33, face * (D / 2 - 1.15), toon(0x9aa2aa, {metalness:0.5, roughness:0.4}));   // lead flashing between the two slopes
    const ridgeY = y0 + 3.3 + 1.25, rw = Math.max(0.5, W - 2.3 - Math.min(W, D) * 0.56);
    BOX(rw, 0.08, 0.08, 0, ridgeY + 0.04, 0, toon(0x22262a, {metalness:0.5})); for (let k = -rw / 2; k <= rw / 2; k += 0.5) IA('crest', CG.cone, toon(0x22262a, {metalness:0.5}), k, ridgeY + 0.22, 0, 0.05, 0.3, 0.05);   // cast-iron cresting
    // lucarnes on the street side, on the axis of every other window bay
    const stone = toon(0xe9dfc8, {roughness:0.85}), shade = toon(0xd2c5a6), glass = FM.glass || (FM.glass = stdMat({color:0x26323e, roughness:0.08, metalness:0.6})), n = Math.max(2, Math.round(w / 3.1)), step = w / n;
    for (let k = 0; k < n; k++) { const lx = -w / 2 + step * (k + 0.5), zf = face * (D / 2 - 0.42), lz = zf, oo = face;
      BOX(1.5, 2.0, 1.0, lx, y0 + 1.25, lz - oo * 0.35, stone, {cast:true});   // stone body of the dormer
      IA('lucG', CG.box, glass, lx, y0 + 1.15, lz + oo * 0.17, 0.82, 1.35, 0.05, 0); IA('lucM', CG.box, toon(0xf2eee4), lx, y0 + 1.15, lz + oo * 0.2, 0.05, 1.35, 0.06, 0); IA('lucM', CG.box, toon(0xf2eee4), lx, y0 + 1.5, lz + oo * 0.2, 0.82, 0.05, 0.06, 0);
      IA('lucJ', CG.box, shade, lx - 0.52, y0 + 1.2, lz + oo * 0.17, 0.2, 1.6, 0.14, 0); IA('lucJ', CG.box, shade, lx + 0.52, y0 + 1.2, lz + oo * 0.17, 0.2, 1.6, 0.14, 0); IA('lucS', CG.box, shade, lx, y0 + 0.38, lz + oo * 0.2, 1.3, 0.12, 0.26, 0);
      if (k % 2) { const pd = new THREE.Mesh(FM.pedG || (FM.pedG = (() => { const sh = new THREE.Shape(); sh.moveTo(-0.85, 0); sh.lineTo(0.85, 0); sh.lineTo(0, 0.55); sh.lineTo(-0.85, 0); const g = new THREE.ExtrudeGeometry(sh, {depth:1.15, bevelEnabled:false}); g.translate(0, 0, -0.575); return g; })()), stone); pd.position.set(lx, y0 + 2.25, lz - oo * 0.35); pd.castShadow = true; ADD(pd); }   // triangular pediment
      else { const gp = new THREE.Group(); gp.position.set(lx, y0 + 2.25, lz - oo * 0.35); const ar = mesh(new THREE.CylinderGeometry(0.82, 0.82, 1.15, 16, 1, false, -Math.PI / 2, Math.PI), stone, gp); ar.rotation.x = -Math.PI / 2; ar.scale.set(1, 1, 0.55); ADD(gp); }   // segmental pediment
      IA('lucCap', CG.box, toon(0x5d6773, {metalness:0.3}), lx, y0 + 2.3, lz - oo * 0.85, 1.5, 0.1, 0.9, 0);
      if (k < n - 1) { const ox = lx + step / 2; const gp = new THREE.Group(); gp.position.set(ox, y0 + 3.85, face * (D / 2 - 1.55)); const ring = mesh(new THREE.TorusGeometry(0.28, 0.06, 6, 16), stone, gp); ring.rotation.x = -face * 0.35; ADD(gp); IA('oeil', CG.cyl, glass, ox, y0 + 3.85, face * (D / 2 - 1.53), 0.22, 0.04, 0.22, 0); } }   // œil-de-bœuf
    // party-wall chimney stacks at both ends: rendered brick, stone caps, a row of terracotta pots
    const ch = toon(pick([0xc8b8a0, 0xb06040, 0xd0c4ae]), {roughness:0.9});
    for (const sx of [-1, 1]) { const cx = sx * (W / 2 - 0.6), cz2 = 0, hh = ridgeY - y0 + 1.8;
      BOX(1.1, hh, Math.min(D - 3, 5), cx, y0 + hh / 2, cz2, ch, {cast:true}); BOX(1.3, 0.18, Math.min(D - 3, 5) + 0.2, cx, y0 + hh + 0.09, cz2, toon(0xd8ccb0));
      for (let k = -Math.min(D - 3, 5) / 2 + 0.35; k < Math.min(D - 3, 5) / 2 - 0.2; k += 0.45) IA('pot', CG.cyl, toon(0xb05a36, {roughness:0.85}), cx, y0 + hh + 0.38, cz2 + k, 0.11, 0.42, 0.11); }
  }
  function block(X, Z, w, d, face, rot = 0) {
    BK = {cx:X, cz:Z, c:Math.cos(rot), s:Math.sin(rot), rot}; const x = 0, z = 0;
    const h = 20 + rand(-1, 2), F = z + face * d / 2, o = face, ry = face > 0 ? 0 : Math.PI;
    BOX(w, h, d, x, h / 2, z, texMat(stoneTex(), Math.max(1, Math.round(w / 5)), 5, {roughness:0.88, color:pick([0xffffff, 0xf4ecdc, 0xece0c8, 0xfaf2e2, 0xe6dac2])}), {cast:true, collide:true});   // every building a slightly different limestone
    BOX(w + 0.6, 0.55, d + 0.6, x, h + 0.28, z, toon(0xd8ccb0)); BOX(w + 0.9, 0.22, d + 0.9, x, h - 0.05, z, toon(0xcfc2a4));   // main cornice in two steps
    mansard(w, d, h, face);
    // ground floor: rusticated base, pilasters and recessed shopfronts with fascia and awning
    IA('base', CG.box, FM.rust || (FM.rust = texMat(canvasTex(128, 64, (g, w2, h2) => { g.fillStyle = '#ddd1b6'; g.fillRect(0, 0, w2, h2); g.fillStyle = 'rgba(100,85,60,.45)'; for (let y = 0; y < h2; y += 16) g.fillRect(0, y, w2, 3); noiseOverlay(g, w2, h2, 0.06, 2); }), 1, 3, {roughness:0.9})), x, 2.25, F - o * 0.04, w, 4.5, 0.16, ry);   // rusticated base sits behind the shop windows, showing between the shops
    IA('belt', CG.box, toon(0xd8ccb0), x, 4.6, F + o * 0.2, w, 0.3, 0.4, ry);
    const shopCols = [0x7a1020, 0x1d4a3a, 0x1d2a5a, 0x2a2a2a, 0x8a5a20, 0x3a1a3a];
    for (let i = -w / 2 + 0.6; i < w / 2 - 5.4; i += 6) { const c = pick(shopCols), sx = x + i + 2.9;
      const sp = BOX(5.0, 3.3, 0.1, sx, 1.75, F + o * 0.02, shopMat(c), {}); sp.rotation.y += ry;   // shop window and door, set back behind the pilasters
      IA('pil', CG.box, toon(0xe2d6bc), sx - 2.75, 2.2, F + o * 0.28, 0.45, 4.4, 0.4, ry); IA('pil', CG.box, toon(0xe2d6bc), sx + 2.75, 2.2, F + o * 0.28, 0.45, 4.4, 0.4, ry);
      IA('fascia', CG.box, toon(0xffffff, {roughness:0.5}), sx, 3.62, F + o * 0.24, 5.1, 0.5, 0.22, ry, c);
      IA('frame', CG.box, toon(0xffffff, {roughness:0.5}), sx, 0.15, F + o * 0.14, 5.1, 0.3, 0.16, ry, c);
      const aw = BOX(5.2, 0.08, 1.7, sx, 3.9, F + o * 1.05, toon(c, {roughness:0.85})); aw.rotation.x = o * 0.32;
      for (let k = -2.4; k <= 2.4; k += 0.4) IA('scallop', CG.cyl, toon(0xffffff, {roughness:0.85}), sx + k, 3.6, F + o * 1.85, 0.2, 0.04, 0.2, 0, c);
      IA('lantern', CG.box, toon(0x1a1a1a, {metalness:0.5}), sx - 2.75, 3.1, F + o * 0.55, 0.12, 0.3, 0.12); }
    // the blue enamel street plaque at the corner, and the building number over the door
    { const pm = FM.plaque || (FM.plaque = stdMat({map:textTex(['PLACE DE LA', 'RÉPUBLIQUE'], {w:256, h:110, bg:'#1d3f8a', color:'#ffffff', size:30}), roughness:0.3, metalness:0.1}));
      const pq = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.5), pm); pq.position.set(x - w / 2 + 1.0, 5.0, F + o * 0.17); pq.rotation.y = ry; ADD(pq);
      const fr = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.6), toon(0x1d6a3a)); fr.position.set(x - w / 2 + 1.0, 5.0, F + o * 0.165); fr.rotation.y = ry; ADD(fr); }
    // upper floors
    const LV = [[5.4, 2.7, 'noble'], [8.5, 2.5, ''], [11.3, 2.4, ''], [14.0, 2.3, 'balc'], [16.6, 2.0, '']].filter(l => l[0] + l[1] < h - 0.6);
    const step = w / Math.max(3, Math.round(w / 3.1)), glass = FM.glass || (FM.glass = stdMat({color:0x26323e, roughness:0.08, metalness:0.6})), cream = toon(0xe8dcc2), shade = toon(0xd2c5a6);
    for (const [y0, wh, kind] of LV) { const yc = y0 + wh / 2;
      if (kind === 'noble' || kind === 'balc') { IA('slab', CG.box, cream, x, y0 - 0.06, F + o * 0.45, w - 0.8, 0.14, 0.9, ry); for (let k = -w / 2 + 0.6; k < w / 2 - 0.4; k += 1.6) IA('corbel', CG.box, shade, x + k, y0 - 0.25, F + o * 0.3, 0.16, 0.28, 0.6, ry);
        const rl = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.8, 0.95), ironMat(Math.round((w - 0.8) / 2.6))); rl.position.set(x, y0 + 0.5, F + o * 0.88); rl.rotation.y = ry; ADD(rl); IA('rail', CG.box, toon(0x141414, {metalness:0.5}), x, y0 + 0.98, F + o * 0.88, w - 0.8, 0.05, 0.06, ry); }
      IA('band', CG.box, shade, x, y0 - 0.32, F + o * 0.1, w, 0.18, 0.2, ry);
      for (let i = -w / 2 + step / 2; i < w / 2; i += step) { const wx = x + i;
        IA('glass', CG.box, glass, wx, yc, F + o * 0.01, 1.2, wh - 0.1, 0.04, ry);
        IA('jamb', CG.box, cream, wx - 0.72, yc, F + o * 0.09, 0.22, wh + 0.1, 0.18, ry); IA('jamb', CG.box, cream, wx + 0.72, yc, F + o * 0.09, 0.22, wh + 0.1, 0.18, ry);
        IA('lintel', CG.box, cream, wx, y0 + wh + 0.14, F + o * 0.1, 1.7, 0.26, 0.2, ry); IA('sill', CG.box, shade, wx, y0 - 0.05, F + o * 0.14, 1.6, 0.1, 0.28, ry);
        IA('mull', CG.box, toon(0xf2eee4), wx, yc, F + o * 0.04, 0.06, wh - 0.1, 0.06, ry); IA('mull', CG.box, toon(0xf2eee4), wx, y0 + wh * 0.72, F + o * 0.04, 1.2, 0.05, 0.06, ry);
        if (kind === 'noble') { IA('pedi', CG.box, cream, wx, y0 + wh + 0.42, F + o * 0.16, 1.95, 0.14, 0.32, ry); IA('keystone', CG.box, shade, wx, y0 + wh + 0.18, F + o * 0.17, 0.26, 0.34, 0.24, ry); }
        else if (!kind) { const bn = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.7), ironMat()); bn.position.set(wx, y0 + 0.36, F + o * 0.2); bn.rotation.y = ry; ADD(bn); } } }
  }
  const br = () => toon(0x4f5a48, {metalness:0.55, roughness:0.45});
  function bronzeChar(o, s) { const c = makeChar(o); const m = br(); c.root.traverse(x => { if (x.isMesh) x.material = m; }); c.root.scale.setScalar(s); return c; }
  function monument() { // Monument à la République: granite steps, a stone pedestal with a bronze relief frieze and the dedication, a fluted column with a capital, Marianne on top
    const st = surf('stone', 2, 2, {roughness:0.75}), gran = toon(0x7a7670, {roughness:0.6}), granD = toon(0x5e5a55, {roughness:0.5}), bronze = toon(0x4a5a3a, {metalness:0.55, roughness:0.45}), gold = toon(0xc8a040, {metalness:0.8, roughness:0.3});
    for (const [r, y, hgt, m] of [[9.2, 0.18, 0.36, gran], [8.4, 0.54, 0.36, granD], [7.6, 0.9, 0.36, gran], [6.8, 1.26, 0.36, granD]]) { const c = mesh(new THREE.CylinderGeometry(1, 1, 1, 48), m, scene, 0, y, 0); c.scale.set(r, hgt, r); c.receiveShadow = true; }
    mesh(new THREE.CylinderGeometry(1, 1.04, 1, 48), st, scene, 0, 2.2, 0).scale.set(5.4, 1.5, 5.4);   // drum
    mesh(new THREE.CylinderGeometry(1, 1, 1, 48), granD, scene, 0, 3.0, 0).scale.set(5.6, 0.16, 5.6);
    // pedestal: stone block with a bronze relief frieze all round (scenes from the history of the Republic, as low relief) and the dedication in gilt letters
    mesh(CG.box, st, scene, 0, 5.4, 0).scale.set(4.6, 4.6, 4.6);
    const frieze = canvasTex(512, 96, (g, w, h) => { g.fillStyle = '#3e4c30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = 10 + i * 19.5 + Math.random() * 6, hh = 52 + Math.random() * 18; g.fillStyle = 'rgba(160,190,120,.35)'; g.beginPath(); g.ellipse(x, h - hh, 5, 6, 0, 0, 7); g.fill(); g.fillRect(x - 5, h - hh + 5, 10, hh - 14); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + 4, h - hh + 6, 3, hh - 14); }
      g.strokeStyle = 'rgba(200,220,160,.4)'; g.lineWidth = 3; g.strokeRect(2, 2, w - 4, h - 4); });
    const fm = stdMat({map:frieze, metalness:0.5, roughness:0.45});
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, f = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 0.8), fm); f.position.set(Math.sin(a) * 2.32, 6.9, Math.cos(a) * 2.32); f.rotation.y = a; scene.add(f);
      const ins = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), stdMat({map:textTex(k % 2 ? ['LIBERTÉ', 'ÉGALITÉ · FRATERNITÉ'] : ['À LA GLOIRE DE LA', 'RÉPUBLIQUE FRANÇAISE'], {w:384, h:96, bg:'rgba(0,0,0,0)', color:'#c8a040', size:28}), transparent:true, metalness:0.6, roughness:0.35}));
      ins.position.set(Math.sin(a) * 2.31, 4.6, Math.cos(a) * 2.31); ins.rotation.y = a; scene.add(ins);
      const wr = mesh(new THREE.TorusGeometry(0.42, 0.08, 6, 18), bronze, scene, Math.sin(a) * 2.35, 5.6, Math.cos(a) * 2.35); wr.rotation.y = a; }   // bronze wreaths
    mesh(CG.box, st, scene, 0, 7.85, 0).scale.set(5.2, 0.35, 5.2); mesh(CG.box, st, scene, 0, 8.25, 0).scale.set(4.4, 0.45, 4.4); mesh(CG.box, st, scene, 0, 8.75, 0).scale.set(3.6, 0.55, 3.6);
    // fluted column, torus at the base, a capital
    { const g = new THREE.CylinderGeometry(1, 1, 1, 48, 1, false), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 - 0.035 * Math.max(0, Math.cos(a * 24)); p.setX(i, x * k); p.setZ(i, z * k); } g.computeVertexNormals();
      const col = mesh(g, st, scene, 0, 12.4, 0); col.scale.set(1.25, 6.4, 1.25); col.castShadow = true; }
    mesh(new THREE.TorusGeometry(1.3, 0.16, 8, 32), st, scene, 0, 9.2, 0).rotation.x = Math.PI / 2;
    mesh(new THREE.CylinderGeometry(1, 0.8, 1, 32), st, scene, 0, 15.8, 0).scale.set(1.6, 0.6, 1.6); mesh(CG.box, st, scene, 0, 16.2, 0).scale.set(2.5, 0.3, 2.5);
    mesh(new THREE.TorusGeometry(1.22, 0.07, 6, 32), gold, scene, 0, 15.45, 0).rotation.x = Math.PI / 2;
    // a ring of bronze bollards with chains around the steps
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, x = Math.cos(a) * 9.6, z = Math.sin(a) * 9.6; mesh(CG.cyl, bronze, scene, x, 0.4, z).scale.set(0.12, 0.8, 0.12); mesh(CG.sph, bronze, scene, x, 0.82, z).scale.setScalar(0.14);
      const a2 = (k + 0.5) / 16 * Math.PI * 2, c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, 0.72, z), new THREE.Vector3(Math.cos(a2) * 9.55, 0.45, Math.sin(a2) * 9.55), new THREE.Vector3(Math.cos(a + Math.PI / 8) * 9.6, 0.72, Math.sin(a + Math.PI / 8) * 9.6)), 8, 0.025, 4), bronze); scene.add(c); }
    E.circle(0, 0, 4.4);
    statue = bronzeChar({female:true, style:'bun', bottom:'dress', longDress:true, top:0, legs:0, hair:0}, 2.6);
    statue.root.position.set(0, 16.1, 0); scene.add(statue.root);
    for (let i = 0; i < 20; i++) animChar(statue, 0.05, 0, 'statue');
    const branch = mesh(CG.sph, toon(0x3f5a2a), statue.wrists[1], 0, -0.25, 0); branch.scale.set(0.05, 0.18, 0.03);
    [[3.4, 0, Math.PI / 2], [-3.4, 0, -Math.PI / 2], [0, -3.4, Math.PI]].forEach(([x, z, r]) => {
      const c = bronzeChar({female:true, style:'long', bottom:'dress', longDress:true, top:0, legs:0, hair:0}, 1.55);
      c.root.position.set(x, 3.0, z); c.root.rotation.y = r; scene.add(c.root); for (let i = 0; i < 20; i++) animChar(c, 0.05, 0, 'drive');
    });
    const lion = new THREE.Group(); mesh(CG.box, st, lion, 0, 0.7, 0).scale.set(2.4, 1.4, 3.6);
    const m = br(); mesh(CG.sph, m, lion, 0, 2.0, -0.2).scale.set(0.85, 0.65, 1.5); mesh(CG.sph, m, lion, 0, 2.5, 1.1).scale.set(0.75, 0.75, 0.7); mesh(CG.sph, m, lion, 0, 2.4, 1.6).scale.set(0.4, 0.4, 0.4);
    for (const s of [-1, 1]) mesh(CG.cyl, m, lion, s * 0.5, 1.6, 1.0).scale.set(0.18, 0.5, 0.18);
    mesh(CG.cyl, m, lion, 0, 1.75, -1.4).scale.set(0.55, 0.7, 0.55);
    lion.position.set(0, 0, 7.4); scene.add(lion); E.circle(0, 7.4, 1.9);
  }
  function planeTree(x, z) {
    const g = new THREE.Group();
    const bark = planeTree.bark || (planeTree.bark = canvasTex(256, 512, (gg, w, h) => { // London-plane camouflage bark: crisp flaking plates
      gg.fillStyle = '#a69c7e'; gg.fillRect(0, 0, w, h); noiseOverlay(gg, w, h, 0.08, 1);
      for (let i = 0; i < 170; i++) { const x = Math.random() * w, y = Math.random() * h, rx = rand(8, 26), ry = rand(10, 34); gg.fillStyle = pick(['#d2caa8', '#c4bc98', '#7c7458', '#8e866a', '#b8b090', '#e0d8bc']);
        gg.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, rr = rand(0.7, 1.1); gg.lineTo(x + Math.cos(a) * rx * rr, y + Math.sin(a) * ry * rr); } gg.closePath(); gg.fill();
        gg.strokeStyle = 'rgba(60,55,40,.25)'; gg.lineWidth = 1; gg.stroke(); }
      for (let i = 0; i < 40; i++) { gg.strokeStyle = 'rgba(50,45,30,.18)'; gg.beginPath(); const x = Math.random() * w; gg.moveTo(x, Math.random() * h); gg.lineTo(x + rand(-4, 4), Math.random() * h); gg.stroke(); } }));
    const barkM = planeTree.barkM || (planeTree.barkM = stdMat({map:bark, roughness:0.95}));
    { const tg = VEG.tree({h:rand(10, 11.5), kind:'tall', r:rand(3, 3.5), tr:0.34, color:pick([0xc0e0a8, 0xb4d49c, 0xcce8b4]), bark:barkM}); tg.rotation.y = Math.random() * 6; g.add(tg); }
    const grate = mesh(CG.cyl, toon(0x2a2a2a, {metalness:0.6, roughness:0.5}), g, 0, 0.02, 0); grate.scale.set(1.0, 0.02, 1.0);
    g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.45);
  }
  function cafe(x, z, face) {
    const red = toon(0x8a1020, {roughness:0.8});
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const tx = x + i * 2.2, tz = z + face * (1.5 + j * 1.8);
      mesh(CG.cyl, toon(0x333333, {metalness:0.6}), scene, tx, 0.37, tz).scale.set(0.04, 0.74, 0.04);
      mesh(CG.cyl, toon(0xe8e2d0, {roughness:0.4}), scene, tx, 0.75, tz).scale.set(0.35, 0.03, 0.35); E.circle(tx, tz, 0.35, 0.8);
      for (const s of [-1, 1]) { const ch = new THREE.Group(); mesh(CG.box, toon(0xa07040, {roughness:0.6}), ch, 0, 0.45, 0).scale.set(0.42, 0.04, 0.42); mesh(CG.box, toon(0xa07040, {roughness:0.6}), ch, 0, 0.75, -0.2).scale.set(0.42, 0.55, 0.04); ch.position.set(tx + s * 0.6, 0, tz); ch.rotation.y = s * Math.PI / 2; scene.add(ch); }
    }
    const aw = boxAt(10, 0.12, 4.2, x + 3.3, 3.2, z + face * 2.4, red); aw.rotation.x = face * 0.12;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), stdMat({map:textTex(pick(['CAFÉ DE LA RÉPUBLIQUE', 'LE BISTROT', 'BRASSERIE DU MARCHÉ']), {w:512, h:100, bg:'#1d2a1d', color:'#e8d090', size:40})}));
    sign.position.set(x + 3.3, 3.6, z + face * 0.25); if (face < 0) sign.rotation.y = Math.PI; scene.add(sign);
  }
  function morris(x, z) {
    const posters = canvasTex(256, 128, (g, w, h) => { g.fillStyle = '#1d4a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = pick(['#f2e6c8', '#d9b040', '#c83030', '#2b4a8a', '#f4f4f4']); g.fillRect(8 + i * 62, 14, 54, 100); g.fillStyle = '#111'; g.font = 'bold 14px sans-serif'; g.fillText(pick(['CONCERT', 'THÉÂTRE', 'EXPO', 'OPÉRA']), 12 + i * 62, 40); } });
    mesh(CG.cyl, stdMat({map:posters, roughness:0.8}), scene, x, 1.6, z).scale.set(0.65, 3.2, 0.65);
    mesh(CG.cone, toon(0x1d4a3a, {metalness:0.4}), scene, x, 3.6, z).scale.set(0.8, 0.8, 0.8);
    E.circle(x, z, 0.75);
  }
  function lamp(x, z) { // classic Paris lantern on a fluted cast-iron post
    const g = new THREE.Group(); const m = toon(0x1d2a1d, {metalness:0.6, roughness:0.4});
    mesh(CG.cyl, m, g, 0, 0.35, 0).scale.set(0.2, 0.7, 0.2); mesh(CG.cyl, m, g, 0, 2.3, 0).scale.set(0.07, 3.6, 0.07);
    for (let k = 0; k < 3; k++) { const r = mesh(CG.torus, m, g, 0, 0.9 + k * 1.2, 0); r.scale.set(0.1, 0.1, 0.1); r.rotation.x = Math.PI / 2; }
    mesh(CG.cyl, m, g, 0, 4.15, 0).scale.set(0.12, 0.1, 0.12);
    const gl = mesh(CG.cone, lamp.gm || (lamp.gm = stdMat({color:0xfff2c8, emissive:0xffe0a0, emissiveIntensity:0.35, roughness:0.2, transparent:true, opacity:0.92})), g, 0, 4.45, 0); gl.scale.set(0.3, 0.55, 0.3); gl.rotation.x = Math.PI;
    mesh(CG.cone, m, g, 0, 4.85, 0).scale.set(0.34, 0.28, 0.34); mesh(CG.sph, m, g, 0, 5.0, 0).scale.setScalar(0.06);
    g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.22);
  }
  // Métro République entrances: opening in the pavement, stairs going down, tiled walls, iron balustrade, totem
  const PITS = [{x:-40, z:27, len:5.4, w:1.9, dir:-1}, {x:52, z:-27, len:5.4, w:1.9, dir:1}];
  P.groundAt = (x, z) => {
    for (const p of PITS) { const s = (z - p.z) * p.dir; if (Math.abs(x - p.x) < p.w / 2 && s > 0 && s < p.len + 1.6) return -Math.min(1, s / p.len) * 3.1; }
    return 0;
  };
  function holed(x0, x1, z0, z1, mat, y) { // a ground plane with rectangular holes for the stairwells
    const hs = PITS.map(p => [p.x - p.w / 2 - 0.12, p.x + p.w / 2 + 0.12, Math.min(p.z, p.z + p.dir * (p.len + 1.6)), Math.max(p.z, p.z + p.dir * (p.len + 1.6))]).sort((a, b) => a[0] - b[0]);
    let cx = x0;
    for (const h of hs) { plane(cx, h[0], z0, z1, mat, y); plane(h[0], h[1], z0, h[2], mat, y); plane(h[0], h[1], h[3], z1, mat, y); cx = h[1]; }
    plane(cx, x1, z0, z1, mat, y);
  }
  function metro(p) {
    const tile = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d8d2'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 16; x < w; x += 32) { const gr = g.createLinearGradient(x, y, x + 30, y + 14); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#e2e2dc'); g.fillStyle = gr; g.fillRect(x + 1, y + 1, 30, 14); } });
    const tm = texMat(tile, 2, 2, {roughness:0.25}), stone = surf('stone', 1, 4, {roughness:0.8});
    const L = p.len, D = 3.1, n = 16, stp = L / n, cx = p.x;
    for (let i = 0; i < n; i++) { const s = (i + 0.5) * stp, y = -(i + 1) * D / n; const st = mesh(CG.box, stone, scene, cx, y + D / n / 2 - 0.02, p.z + p.dir * s); st.scale.set(p.w, D / n + 0.02, stp + 0.02); }
    plane(cx - p.w / 2, cx + p.w / 2, Math.min(p.z + p.dir * L, p.z + p.dir * (L + 1.6)), Math.max(p.z + p.dir * L, p.z + p.dir * (L + 1.6)), stone, -D);
    for (const sd of [-1, 1]) { const wl = mesh(CG.box, tm, scene, cx + sd * (p.w / 2 + 0.06), -D / 2 - 0.01, p.z + p.dir * (L + 1.6) / 2); wl.scale.set(0.1, D, L + 1.6); }
    const endZ = p.z + p.dir * (L + 1.65);
    const wall = mesh(CG.box, tm, scene, cx, -D / 2 - 0.01, endZ); wall.scale.set(p.w + 0.2, D, 0.1);
    const door = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 2.2), stdMat({color:0x0a0a0a, emissive:0xffe0a0, emissiveIntensity:0.08})); door.position.set(cx, -D + 1.1, endZ - p.dir * 0.06); if (p.dir > 0) door.rotation.y = Math.PI; scene.add(door);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.32), stdMat({map:textTex('République', {w:256, h:56, bg:'#1d2a5a', color:'#ffffff', size:30})})); sign.position.set(cx, -D + 2.45, endZ - p.dir * 0.07); if (p.dir > 0) sign.rotation.y = Math.PI; scene.add(sign);
    // pit walls (solid when underground) + wrought-iron balustrade on 3 sides
    const z0 = Math.min(p.z, endZ), z1 = Math.max(p.z, endZ);
    E.box(cx - p.w / 2 - 0.3, cx - p.w / 2, z0, z1, 0); E.box(cx + p.w / 2, cx + p.w / 2 + 0.3, z0, z1, 0); E.box(cx - p.w / 2, cx + p.w / 2, p.dir > 0 ? z1 : z0 - 0.3, p.dir > 0 ? z1 + 0.3 : z0, 0);
    const iron = toon(0x2a3328, {metalness:0.6, roughness:0.45});
    const rail = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az), mx = (ax + bx) / 2, mz = (az + bz) / 2, rot = Math.atan2(bx - ax, bz - az);
      const g = new THREE.Group(); g.position.set(mx, 0, mz); g.rotation.y = rot; scene.add(g);
      mesh(CG.box, stone, g, 0, 0.12, 0).scale.set(0.3, 0.24, l + 0.3);
      mesh(CG.box, iron, g, 0, 1.0, 0).scale.set(0.07, 0.06, l + 0.2);
      { const pts = []; for (let k = -l / 2; k <= l / 2 + 0.01; k += 0.16) pts.push([0, 0.62, k]); instRow(CG.box, iron, g, pts, 0.025, 0.76, 0.025); }
      for (let k = -l / 2 + 0.4; k < l / 2; k += 0.8) { const o = mesh(CG.torus, iron, g, 0, 0.62, k); o.scale.set(0.12, 0.12, 0.12); o.rotation.y = Math.PI / 2; }
      const c = Math.abs(Math.cos(rot)), sn = Math.abs(Math.sin(rot)); E.box(mx - (0.2 * c + l / 2 * sn), mx + (0.2 * c + l / 2 * sn), mz - (0.2 * sn + l / 2 * c), mz + (0.2 * sn + l / 2 * c), 1.15);
    };
    const xa = cx - p.w / 2 - 0.15, xb = cx + p.w / 2 + 0.15;
    rail(xa, p.z + p.dir * 0.4, xa, endZ); rail(xb, p.z + p.dir * 0.4, xb, endZ); rail(xa, endZ, xb, endZ);
    // Métro totem: yellow "M" disc + station plate with its lines (3, 5, 8, 9, 11)
    const tg = new THREE.Group(); tg.position.set(xb + 0.5, 0, p.z + p.dir * 0.3); scene.add(tg); E.circle(tg.position.x, tg.position.z, 0.15);
    mesh(CG.cyl, iron, tg, 0, 1.9, 0).scale.set(0.06, 3.8, 0.06);
    const mt = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#f2c400'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1d2a1d'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.stroke(); g.fillStyle = '#1d2a1d'; g.font = 'bold 84px Arial'; g.textAlign = 'center'; g.fillText('M', 64, 94); });
    for (const r of [0, Math.PI]) { const d = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), stdMat({map:mt, emissive:0xffe080, emissiveMap:mt, emissiveIntensity:0.25})); d.position.set(0, 4.05, r ? -0.02 : 0.02); d.rotation.y = r + (p.dir > 0 ? Math.PI : 0); tg.add(d); }
    const lines = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#1d2a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.fillText('République', 8, 26); [['3', '#9f9825'], ['5', '#f28e42'], ['8', '#ceadd2'], ['9', '#d5c900'], ['11', '#8d5e2a']].forEach(([n, c], i) => { g.fillStyle = c; g.beginPath(); g.arc(20 + i * 30, 47, 12, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 13px Arial'; g.textAlign = 'center'; g.fillText(n, 20 + i * 30, 52); g.textAlign = 'left'; }); });
    for (const r of [0, Math.PI]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.28), stdMat({map:lines})); pl.position.set(0, 3.45, r ? -0.01 : 0.01); pl.rotation.y = r; tg.add(pl); }
  }
  function kiosque(x, z) { // Parisian newspaper kiosk
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g); const gr = toon(0x1d3a2a, {metalness:0.35, roughness:0.5});
    mesh(CG.box, gr, g, 0, 1.2, 0).scale.set(2.4, 2.4, 1.6);
    const mags = canvasTex(256, 128, (gg, w, h) => { gg.fillStyle = '#20302a'; gg.fillRect(0, 0, w, h); for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { gg.fillStyle = pick(['#c83030', '#f2e6c8', '#2b4a8a', '#f4f4f4', '#e0a800', '#2a8a4a']); gg.fillRect(6 + k * 35, 8 + r * 40, 30, 34); gg.fillStyle = '#111'; gg.fillRect(9 + k * 35, 12 + r * 40, 24, 5); } });
    for (const s2 of [-1, 1]) { const f = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), stdMat({map:mags, roughness:0.8})); f.position.set(0, 1.2, s2 * 0.81); if (s2 < 0) f.rotation.y = Math.PI; g.add(f); }
    const roof = mesh(CG.cone, gr, g, 0, 2.9, 0); roof.scale.set(1.8, 0.9, 1.4); roof.rotation.y = Math.PI / 4;
    mesh(CG.sph, gr, g, 0, 3.4, 0).scale.setScalar(0.15);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.3), stdMat({map:textTex('JOURNAUX', {w:256, h:42, bg:'#1d3a2a', color:'#f2c400', size:26}), side:THREE.DoubleSide})); sg.position.set(0, 2.55, 0.82); g.add(sg);
    E.obb(x, z, 2.4, 1.6, 0, 3);
  }
  function bench(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const wood = toon(0x6a4a2a, {roughness:0.7}), iron = toon(0x1d2a1d, {metalness:0.6});
    for (let k = 0; k < 3; k++) mesh(CG.box, wood, g, 0, 0.45, -0.18 + k * 0.17).scale.set(1.8, 0.04, 0.12);
    for (let k = 0; k < 2; k++) { const b2 = mesh(CG.box, wood, g, 0, 0.7 + k * 0.17, -0.3); b2.scale.set(1.8, 0.1, 0.03); }
    for (const sx of [-0.8, 0.8]) mesh(CG.box, iron, g, sx, 0.35, -0.05).scale.set(0.05, 0.7, 0.55);
    bake(g); E.obb(x, z, 1.9, 0.7, rot, 0.75);
  }
  let JETS = null;
  function squareDetail() {
    // granite bands: a frame around the square and a grid every 16 m, darker than the pale paving, plus a disc of radial setts round the monument
    const band = toon(0x8a8478, {roughness:0.8}), border = toon(0x6e6a62, {roughness:0.75});
    for (let x = X0 + 8; x < X1; x += 16) { if (Math.abs(x) < 12) continue; plane(x - 0.35, x + 0.35, Z0 + 4.5, Z1 - 4.5, band, 0.018); }
    for (const z of [-16, 0, 16]) { plane(X0 + 4.5, -12, z - 0.35, z + 0.35, band, 0.018); plane(12, X1 - 4.5, z - 0.35, z + 0.35, band, 0.018); }
    for (const [x0, x1, z0, z1] of [[X0 + 4, X1 - 4, Z0 + 4, Z0 + 4.8], [X0 + 4, X1 - 4, Z1 - 4.8, Z1 - 4], [X0 + 4, X0 + 4.8, Z0 + 4, Z1 - 4], [X1 - 4.8, X1 - 4, Z0 + 4, Z1 - 4]]) plane(x0, x1, z0, z1, border, 0.02);
    const setts = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#9a948a'; g.fillRect(0, 0, w, h); for (let r = 20; r < 256; r += 14) { const n = Math.round(2 * Math.PI * r / 14); for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2 + r * 0.1; g.save(); g.translate(256 + Math.cos(a) * r, 256 + Math.sin(a) * r); g.rotate(a); g.fillStyle = `rgb(${130 + Math.random() * 40 | 0},${125 + Math.random() * 36 | 0},${115 + Math.random() * 30 | 0})`; g.fillRect(-6, -6, 12, 12); g.restore(); } } });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(12.5, 64), stdMat({map:setts, roughness:0.85})); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.019; disc.receiveShadow = true; scene.add(disc);
    // water mirror on the east side: a thin sheet of water on dark granite, with low jets that rise and fall
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(22, 12), stdMat({color:0x9ab6c8, roughness:0.02, metalness:0.35, transparent:true, opacity:0.85, emissive:0x2a4050, emissiveIntensity:0.35})); wm.rotation.x = -Math.PI / 2; wm.position.set(40, 0.03, 0); wm.receiveShadow = true; scene.add(wm);
    plane(28.6, 51.4, -6.4, 6.4, toon(0x4a4640, {roughness:0.6}), 0.022);
    { const geo = new THREE.BufferGeometry(), N = 36 * 14, pos = new Float32Array(N * 3); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({color:0xf2f8ff, size:0.22, transparent:true, opacity:0.85, depthWrite:false})); pts.frustumCulled = false; scene.add(pts);
      JETS = {pos, geo, src:Array.from({length:36}, (_, i) => [31 + (i % 9) * 2.25, -4.5 + (i / 9 | 0) * 3]), t:0}; }
    // tree grates around the plane trees
    const grate = canvasTex(128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#2a2a2a'; g.lineWidth = 5; for (let r = 18; r < 64; r += 10) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; g.beginPath(); g.moveTo(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18); g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); } });
    const gm = stdMat({map:grate, transparent:true, alphaTest:0.4, roughness:0.5, metalness:0.5});
    for (let x = X0 + 4; x <= X1 - 4; x += 8) for (const z of [Z0 + 3, Z1 - 3]) { const gr = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24), gm); gr.rotation.x = -Math.PI / 2; gr.position.set(x, 0.024, z); scene.add(gr); }
    // café pavilion on the west side: glass walls on slim iron frames under a zinc roof, a terrace with parasols
    { const cx = -38, cz = 0, iron = toon(0x2a3a2e, {metalness:0.5, roughness:0.4}), glassM = stdMat({color:0x9ab8c0, roughness:0.05, metalness:0.3, transparent:true, opacity:0.45});
      boxAt(10, 0.15, 6, cx, 0.08, cz, toon(0xb8ae9c)); boxAt(10.6, 0.3, 6.6, cx, 3.35, cz, toon(0x5d6773, {metalness:0.3, roughness:0.6}), {cast:true});
      for (const [w, d, x, z] of [[10, 0.06, cx, cz - 3], [10, 0.06, cx, cz + 3], [0.06, 6, cx - 5, cz], [0.06, 6, cx + 5, cz]]) boxAt(w, 3.1, d, x, 1.7, z, glassM);
      for (let k = 0; k <= 10; k += 2) for (const z of [cz - 3, cz + 3]) boxAt(0.1, 3.2, 0.1, cx - 5 + k, 1.7, z, iron);
      boxAt(4, 1.0, 1.2, cx - 2, 0.6, cz - 1.5, toon(0x6a3a22, {roughness:0.6})); boxAt(10.2, 0.5, 0.1, cx, 3.05, cz + 3.05, toon(0x1d3a2a));
      { const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.5, 0.42), stdMat({map:textTex('CAFÉ DE LA RÉPUBLIQUE', {w:512, h:48, bg:'#1d3a2a', color:'#e8c050', size:30})})); sg.position.set(cx, 3.05, cz + 3.11); scene.add(sg); }
      E.box(cx - 5, cx + 5, cz - 3, cz + 3, 3.5);
      for (const [x, z] of [[cx - 3, cz + 6], [cx + 2.5, cz + 6.3], [cx - 3, cz - 6], [cx + 2.5, cz - 6.3]]) { const pt = new THREE.Mesh(PROP.patio(pick([0xc8102e, 0x1d3a5a, 0xe8dcc0])), PROP.mat()); pt.position.set(x, 0, z); pt.rotation.y = rand(0, 1.5); pt.scale.setScalar(0.85); pt.castShadow = true; scene.add(pt); E.circle(x, z, 1.0, 0.75); } }
  }
  function world() {
    holed(-900, 900, -900, 900, surf('asphalt', 120, 120), -0.05);
    holed(X0 - 10, X1 + 10, Z0 - 10, Z1 + 10, surf('paving', 60, 30, {color:0x9c9890, roughness:0.85}), 0.01);
    PITS.forEach(metro);
    squareDetail();
    kiosque(-62, 18); kiosque(66, -8);
    [[-30, 10, 0], [30, -10, Math.PI], [-12, -20, 0.3], [14, 22, Math.PI + 0.3], [-58, -8, Math.PI / 2], [60, 14, -Math.PI / 2], [-48, 34, Math.PI], [42, -36, 0]].forEach(([x, z, r]) => bench(x, z, r));
    plane(X0 - 40, X1 + 40, Z0 - 13, Z0 - 2, surf('asphalt', 30, 2), 0.015); plane(X0 - 40, X1 + 40, Z1 + 2, Z1 + 13, surf('asphalt', 30, 2), 0.015);
    for (let x = X0 - 30; x < X1 + 30; x += 8) { plane(x, x + 4, Z0 - 8, Z0 - 7.7, MB(0xeeeeee), 0.02, false); plane(x, x + 4, Z1 + 7.7, Z1 + 8, MB(0xeeeeee), 0.02, false); }
    monument();
    { const G = InstBatch(), gr = toon(0x1d3a2a, {metalness:0.4, roughness:0.5}), ring = toon(0xc8a040, {metalness:0.8, roughness:0.3}), kerb = toon(0xb8b2a6, {roughness:0.85});
      for (const z of [Z0 + 1.2, Z1 - 1.2]) { for (let x = X0 + 2; x <= X1 - 2; x += 2.2) { if (Math.abs(x) < 3) continue; G.add('pot', CG.cyl, gr, x, 0.5, z, 0.07, 1.0, 0.07); G.add('potT', CG.sph, gr, x, 1.0, z, 0.08, 0.08, 0.08); G.add('potR', CG.cyl, ring, x, 0.82, z, 0.085, 0.03, 0.085); }
        G.add('kerb', CG.box, kerb, 0, 0.06, z + (z < 0 ? -1.0 : 1.0), X1 - X0, 0.14, 0.45); }
      for (const x of [X0 + 1.2, X1 - 1.2]) G.add('kerb', CG.box, kerb, x + (x < 0 ? -1.0 : 1.0), 0.06, 0, 0.45, 0.14, Z1 - Z0);
      G.build(true); }
    for (let x = X0 + 4; x <= X1 - 4; x += 8) for (const z of [Z0 + 3, Z1 - 3]) planeTree(x, z);
    for (let x = X0 + 8; x <= X1 - 8; x += 16) { lamp(x, Z0 + 6); lamp(x, Z1 - 6); }
    for (const [x, z] of [[-60, -30], [55, 30], [-25, 32], [30, -32]]) morris(x, z);
    for (const [x, z] of [[-40, -33], [45, 33], [70, -20]]) { const g = new THREE.Group(); const m = toon(0x1d3a2a, {metalness:0.5}); mesh(CG.cyl, m, g, 0, 1.2, 0).scale.set(0.25, 2.4, 0.25); mesh(CG.cone, m, g, 0, 2.7, 0).scale.set(0.45, 0.6, 0.45); g.position.set(x, 0, z); scene.add(g); E.circle(x, z, 0.4); }
    cafe(-70, Z0 - 2, 1); cafe(40, Z0 - 2, 1); cafe(-20, Z1 + 2, -1); cafe(55, Z1 + 2, -1);
    FI = InstBatch(); for (let x = X0 - 20; x < X1 + 20;) { const w = rand(16, 22); block(x + w / 2, Z0 - 21, w, 14, 1); block(x + w / 2, Z1 + 21, w, 14, -1); x += w + 0.4; } FI.build(true);
    FI = InstBatch(); for (const sg of [-1, 1]) for (let z = Z0 + 5; z < Z1 - 2; z += 17) block(sg > 0 ? X1 + 20 : X0 - 20, z + 7, 16.4, 15, 1, sg > 0 ? -Math.PI / 2 : Math.PI / 2); FI.build(true);   // the short sides of the square get the same façades
    for (let i = 0; i < 10; i++) { const x = 62 + (i % 5) * 1.0, z = -36 + (i / 5 | 0) * 2; const b = makeVehicle('bike', pick([0x6a8a3a, 0x3a6aa0]), {share:true}); b.g.position.set(x, 0, z); b.g.rotation.y = Math.PI / 2; scene.add(b.g); }
    flushBake();
    E.bounds = [X0, X1, Z0 + 1, Z1 - 1];
  }
  const BANNERS = ['DÉMOCRATIE', 'LIBERTÉ · ÉGALITÉ · FRATERNITÉ', 'CLIMAT : 1,5 °C', 'LA RÉPUBLIQUE EST À NOUS', 'NON À LA HAINE', 'ACCORD CLIMAT MAINTENANT', 'VOTEZ !'];
  function protesters() {
    crowd = [];
    for (let i = 0; i < 10; i++) {
      const cx = rand(X0 + 10, X1 - 10), cz = rand(Z0 + 8, Z1 - 8); if (Math.hypot(cx, cz) < 13) continue;
      const a = makeChar(outfit('crowd')), b = makeChar(outfit('crowd'));
      a.root.position.set(cx - 1.6, 0, cz); b.root.position.set(cx + 1.6, 0, cz); a.root.rotation.y = b.root.rotation.y = rand(-0.6, 0.6) + (cz > 0 ? Math.PI : 0); scene.add(a.root, b.root);
      const bm = stdMat({map:textTex(pick(BANNERS), {w:512, h:128, bg:pick(['#ffffff', '#f2e6c8', '#1d2a5a', '#e8e8e8']), color:'#111', size:44}), roughness:0.9});
      const g = new THREE.Group(); g.position.set(cx, 2.3, cz); g.rotation.y = a.root.rotation.y; scene.add(g);
      const f1 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), bm); f1.position.z = 0.31; g.add(f1);
      const f2 = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.9), bm); f2.position.z = 0.29; f2.rotation.y = Math.PI; g.add(f2);
      crowd.push({c:a, mode:'hold'}, {c:b, mode:'hold'}); E.circle(cx, cz, 2);
    }
    for (let i = 0; i < 34; i++) { const x = rand(X0 + 6, X1 - 6), z = rand(Z0 + 6, Z1 - 6); if (Math.hypot(x, z) < 12) continue; const c = makeChar(outfit('crowd')); c.root.position.set(x, 0, z); c.root.rotation.y = rand(0, 6.28); scene.add(c.root); crowd.push({c, mode:Math.random() < 0.3 ? 'talk' : 'idle'}); E.circle(x, z, 0.4); }
  }
  P.build = () => {
    doneShown = false; if (P._doneCard) { P._doneCard.remove(); P._doneCard = null; } band = []; gathered = []; trail = []; calmed = 0; blocs = 0; heroFlag = null; shotDone = false;
    world(); protesters();
    const types = ['student', 'retiree', 'worker', 'uni', 'artist', 'grandma', 'shopkeeper', 'lawyer', 'engineer', 'grandpa'];
    const nV = E.voterN(30);
    for (let i = 0; i < nV; i++) {
      let x, z; do { x = rand(X0 + 5, X1 - 5); z = rand(Z0 + 5, Z1 - 5); } while (Math.hypot(x, z) < 12);
      const t = types[i % types.length]; const v = E.addVoter(makeChar(outfit(t)), x, z, {type:t, instr:INSTR[i % INSTR.length]}); v.wander = true; v.home = new THREE.Vector3(x, 0, z);
    }
    const POL = E.enemyPaths([[[-60, -25], [-30, -25]], [[30, 25], [60, 25]], [[-50, 20], [-50, -10]], [[50, -20], [50, 10]], [[-20, 28], [20, 28]], [[-15, -28], [15, -28]], [[-70, 0], [-38, 0]], [[38, 0], [70, 0]], [[-30, -15], [-15, 15]], [[30, 15], [15, -15]], [[-75, 30], [-75, -30]], [[75, -30], [75, 30]], [[-8, 18], [8, 18]], [[8, -18], [-8, -18]]]);
    POL.forEach((path, i) => {
      const c = makeChar({npc:'enemy_par_riot', skin:pick(SKINS), top:0x1d2740, longSleeve:true, legs:0x1d2740, hat:'riot', extras:['baton', 'shield'], angry:true, shoes:'boots', bootColor:0x111111, style:'buzz', vest:0x101626});
      const e = E.addEnemy(c, path, {lines:'paris.fakePolice', patrol:1.7, chase:3.8, kind:'police', rangeMul:0.85, noStun:true}); e.qi = null;
    });
    E.enemyPaths([[[-65, -32], [-40, 32]], [[65, 32], [40, -32]], [[-20, -35], [20, -35]], [[-20, 36], [20, 36]], [[-80, -10], [-55, 10]], [[80, 10], [55, -10]], [[0, -20], [-25, 0]], [[0, 22], [25, 0]]]).forEach((path, i) => {
      const c = makeChar({npc:'enemy_par_blackbloc', skin:pick(SKINS), top:0x0d0d0d, longSleeve:true, legs:0x141414, extras:['mask', 'hood', i % 2 ? 'bat' : 'spray'], hoodColor:0x0d0d0d, angry:true, style:'short', shoes:0x111111});
      E.addEnemy(c, path, {lines:'paris.fake', patrol:2.2, chase:4.4, kind:'blackbloc'});
    });
    beacon = E.label('', '<div class="beacon">🇫🇷</div>'); beacon.style.display = 'none';
    E.setHero(P.hero, 0, 34, Math.PI);
  };
  function nearestPolice(r) { let best = null, bd = r; for (const e of E.enemies) { if (e.converted || e.kind !== 'police') continue; const d = e.pos.distanceTo(E.player.pos); if (d < bd) { bd = d; best = e; } } return best; }
  P.action = (a) => { if (a !== 'fire') return false; E.megaphone('violin'); return true; }; // R / RT: Jacques plays the violin
  const done = () => E.count >= P.need && band.length >= NEED_BAND && calmed >= NEED2 && blocs >= NEED_BLOC;
  let doneShown = false;
  function checkDone() { // all four objectives met: a card tells Jacques to take the band to the centre of the square
    if (doneShown || !done()) return; doneShown = true;
    E.later(() => { if (E.state !== 'play') return; jingle('ui_goal_met');
      const c = document.createElement('div'); c.className = 'doneCard'; c.innerHTML = '<div class="dcT">' + esc(T('paris.doneT')) + '</div><div class="dcB">' + esc(T('paris.doneB')) + '</div><button class="btn">OK</button>';
      c.style.cssText = 'position:fixed;left:50%;top:22%;transform:translateX(-50%);max-width:min(440px,86vw);background:#fff;color:#111;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.45);border-top:6px solid #0055a4;padding:16px 18px;z-index:40;font:15px/1.4 system-ui,sans-serif;text-align:center';
      c.querySelector('.dcT').style.cssText = 'font-weight:800;font-size:19px;margin-bottom:6px'; c.querySelector('button').style.cssText = 'margin-top:12px';
      document.body.appendChild(c); const close = () => c.remove(); c.querySelector('button').onclick = close; E.later(close, 9000); P._doneCard = c; }, 900);
  }
  P.onMegaphone = (kind) => {
    if (kind === 'violin') { // music calms the street: the police nearby stop chasing and listen
      const cop = nearestPolice(9); if (cop) { for (const e of E.enemies) if (!e.converted && e.kind === 'police' && e.pos.distanceTo(E.player.pos) < (E.fx.bis > 0 ? 34 : 16)) { e.state = 'patrol'; e.lostT = 0; e.alert = 0; } E.det = 0; cop.bubbleShow = 2.2; cop.el.innerHTML = '<div class="bubble">🎻 …</div>'; calmPolice(cop); return; }   // next to an officer: the music opens the conversation
      for (const e of E.enemies) if (!e.converted && e.kind === 'police' && e.pos.distanceTo(E.player.pos) < (E.fx.bis > 0 ? 34 : 16)) { e.state = 'patrol'; e.lostT = 0; e.alert = 0; e.bubbleShow = 2.2; e.el.innerHTML = '<div class="bubble">🎻 …</div>'; }
      E.det = 0;
      // the violin draws the nearest militant over: he still has to be convinced (the same question as in a conversation); if he is, he takes out an instrument and joins the band
      let best = null, bd = 7.5; for (const v of E.voters) { if (v.converted || v.noTalk || v.custom || v.cool > 0) continue; const d = v.pos.distanceTo(E.player.pos); if (d < bd) { bd = d; best = v; } }
      if (best) E.later(() => { if (best.converted || E.state !== 'play') return;
        if (best.data.vqi == null) best.data.vqi = E.drawT('paris.qv'); const qv = T('paris.qv')[best.data.vqi], q = {who:T('paris.types.' + best.data.type), say:qv[0], options:[qv[1], qv[2], qv[3]], correct:0};   // with the violin, the talk is about French music, art and museums
        E.quiz(Object.assign(q, {who:'🎻 ' + q.who, onResult:ok => {
          if (ok) { best.viaViolin = true; E.convert(best); toast(T('paris.violinJoin'), 2.2); }
          else { best.cool = 6; best.data.vqi = null; toast(T('ui.bad')); (S('ui_quiz_wrong') || sfx(220, 0.25, 'sawtooth', 0.05, 140)); } }})); }, 1300);
      return; }
    // the megaphone (not the violin) talks black blocs out of it: the ones it just pushed back give up and leave the square
    for (const e of E.enemies) if (e.kind === 'blackbloc' && !e.dis && !e.disDone && !e.converted && e.stun > 2.9 && e.pushT > 0.3 && e.pos.distanceTo(E.player.pos) < 18) { e.dis = true; e.leaveT = 0; e.disDur = e.phoneStun ? e.calmT : 5; blocs++; e.bubbleShow = 2; e.el.innerHTML = '<div class="bubble">🏳️ …</div>'; toast(T('paris.blocOut') + ' ' + blocs + '/' + NEED_BLOC, 1.8); updHUD(); checkDone(); }
  };
  function calmPolice(e) {   // the violin, played next to an officer, opens the conversation (the officer's question)
    if (e.qi == null) e.qi = E.drawT('paris.eq'); const q = T('paris.eq')[e.qi];
    E.later(() => {
      if (E.state !== 'play') return;
      E.quiz({who:T('paris.etypes.police'), say:q[0], options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
        if (ok) { e.converted = true; e.protectFrom = 'blackbloc'; { const a = (calmed * 0.618 + 0.07) * Math.PI * 2, q = {x:clamp(Math.cos(a) * 120, X0 + 6, X1 - 6), y:0, z:clamp(Math.sin(a) * 70, Z0 + 6, Z1 - 6)}; for (let k = 0; k < 4; k++) if (!resolve(q, 0.6)) break; e.post = [q.x, q.z]; } calmed++; E.later(checkDone, 400); e.calmMode = 'cheer'; e.heart = makeHeart(0x1d4f9f, 0xffffff); burst(E.confetti, e.pos.x, 2.1, e.pos.z, 60, 5, [new THREE.Color(0xffffff), new THREE.Color(0x3aa0ff), new THREE.Color(0xef4135)]); toast(T('paris.calm'), 1.8); jingle(); updHUD(); E.later(() => e.calmMode = 'idle', 1500); if (E.count >= P.need && calmed >= NEED2) toast(T('paris.goalDone'), 3.5); }
        else { e.qi = null; toast(T('paris.policeNo'), 2); e.state = 'chase'; e.last.copy(E.player.pos); }
      }});
    }, 650);
  }
  P.prompt = () => {
    const e = nearestPolice(9); if (!e) return null;
    return {text:(GP.connected ? 'RT ' : isTouch ? '🎻 ' : '[R] ') + T('paris.calmBtn'), x:e.pos.x, y:2.6, z:e.pos.z};
  };
  P.qKey = 'paris.q';
  P.question = (v) => { const q = T('paris.q')[v.data.qi]; return {who:T('paris.types.' + v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = (v) => {
    if (v.viaViolin) { v.custom = true; v.follow = true; makeInstrument(v.data.instr, v.c); band.push(v); S('band_join', {pos:v.pos}); E.later(() => SFX.phrase(BAND_SND[v.data.instr] || 'band_trumpet_loop', v.pos, 4.2), 700); }   // won over by the music: joins the band and plays two bars
    else { v.custom = true; const a = rand(0, Math.PI * 2), r = rand(10.8, 13.5); v.gather = {x:Math.cos(a) * r, z:Math.sin(a) * r}; gathered.push(v); E.later(() => toast(T('paris.talkOne'), 1.6), 300); }   // won over in conversation: walks to the monument and joins the gathering there
    M.I = 0.25 + Math.min(1, band.length / NEED_BAND) * 0.75;
    checkDone();
  };
  P.heartAt = [1, 2];
  P.counters = () => [['✊ ' + T('paris.counterA'), E.count, P.need], ['🎺 ' + T('paris.counterC'), band ? band.length : 0, NEED_BAND], ['👮 ' + T('paris.counterB'), calmed || 0, NEED2], ['📢 ' + T('paris.counterD'), blocs || 0, NEED_BLOC]];   // no cap: extras score
  P.goalMet = done;
  P.goal = () => done() ? T('paris.goalDone') : fmt(T('paris.goal'), {n:E.count, need:P.need, b:band.length, nb:NEED_BAND, m:calmed, need2:NEED2, d:blocs, nd:NEED_BLOC});
  P.update = (dt) => {
    const pp = E.player.pos;
    E.cam.distMul = 1 + 0.2 * Math.min(1, band.length / P.need);
    const last = trail[trail.length - 1];
    if (!last || last.distanceTo(pp) > 0.5) { trail.push(pp.clone()); if (trail.length > 260) trail.shift(); }
    band.forEach((v, k) => {
      const idx = trail.length - 1 - (k + 1) * 3; const tgt = trail[Math.max(0, idx)];
      const d = v.pos.distanceTo(tgt); let sp = 0;
      if (d > 0.3) { sp = Math.min(7, d * 2.5); v.pos.x += (tgt.x - v.pos.x) / d * sp * dt; v.pos.z += (tgt.z - v.pos.z) / d * sp * dt; v.h = turnTo(v.h, Math.atan2(tgt.x - v.pos.x, tgt.z - v.pos.z), dt * 6); }
      v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, sp, 'play');
    });
    gathered.forEach(v => { const g = v.gather, dx = g.x - v.pos.x, dz = g.z - v.pos.z, d = Math.hypot(dx, dz); let sp = 0;   // converted by talking: walk to the monument, then cheer facing it
      if (d > 0.25) { sp = Math.min(2.4, d * 1.5); const q = {x:v.pos.x + dx / d * sp * dt, y:0, z:v.pos.z + dz / d * sp * dt}; resolve(q, 0.35); v.pos.x = q.x; v.pos.z = q.z; v.h = turnTo(v.h, Math.atan2(dx, dz), dt * 6); }
      else v.h = turnTo(v.h, Math.atan2(-v.pos.x, -v.pos.z), dt * 3);
      v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, sp, sp > 0.1 ? 'walk' : ((v.data.qi || 0) % 2 ? 'cheer' : 'idle')); });
    E.enemies.forEach(e => { if (e.heart) { e.heart.position.set(e.pos.x, 2.4 + Math.sin(E.time * 3) * 0.06, e.pos.z); e.heart.rotation.y += dt * 2; e.heart.scale.setScalar(0.35); } });
    // dissuaded black blocs walk off the square and disappear
    E.enemies.forEach(e => { if (e.dis && !e.converted) E.disStep(e, dt); });
    if (done()) {
      E.place(beacon, 0, 21, 0);
      if (Math.hypot(pp.x, pp.z) < 9.5) E.complete();
    }
  };
  P.always = (dt) => { if (crowd) crowd.forEach(p => animChar(p.c, dt * 0.8, 0, p.mode));
    if (JETS) { JETS.t += dt; const P2 = JETS.pos; JETS.src.forEach(([x, z], i) => { const hgt = 0.6 + 0.9 * (0.5 + 0.5 * Math.sin(JETS.t * 0.9 + i * 0.7)); for (let k = 0; k < 14; k++) { const f = ((JETS.t * 1.6 + k / 14 + i * 0.13) % 1), j = (i * 14 + k) * 3; P2[j] = x + Math.sin(i + k) * 0.04; P2[j + 1] = 0.04 + hgt * 4 * f * (1 - f); P2[j + 2] = z + Math.cos(i * 3 + k) * 0.04; } }); JETS.geo.attributes.position.needsUpdate = true; } };
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.07) * 30, 9, 30); camera.lookAt(0, 9, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#d8d0bf'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#4f5a48'; g.beginPath(); g.arc(mx(0), mz(0), 4, 0, 7); g.fill(); },
    marks(g, mx, mz) { g.fillStyle = '#ffd400'; band.forEach(v => g.fillRect(mx(v.pos.x) - 1.5, mz(v.pos.z) - 1.5, 3, 3)); for (const e of E.enemies) if (e.kind === 'police' && !e.converted) { g.strokeStyle = '#3aa0ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), 4, 0, 7); g.stroke(); } }
  };
  P.focus = new THREE.Vector3(0, 0, 0);
  P.outroDur = 13.5;
  // final scene: a wide ceremonial staircase (scaffold stage steps) leans on the pedestal; Jacques climbs it first, then the band and the activists follow and take their places on the ledges round the column
  const ST = {z0:11.0, z1:2.6, y0:0.3, y1:8.03, hw:1.35}, stairY = (z) => ST.y0 + (ST.z0 - clamp(z, ST.z1, ST.z0)) / (ST.z0 - ST.z1) * (ST.y1 - ST.y0);
  const topY = (x, z) => { const m = Math.max(Math.abs(x), Math.abs(z)); return m < 1.8 ? 9.025 : m < 2.2 ? 8.475 : m < 2.65 ? 8.025 : 0; };   // the stacked plinth tiers under the column
  let actors = [];
  function buildStairs() {
    const g = new THREE.Group(), wood = toon(0x9a7a4a, {roughness:0.85}), steel = toon(0x707478, {metalness:0.6, roughness:0.45}), n = 36, dz = (ST.z0 - ST.z1) / n, dy = (ST.y1 - ST.y0) / n;
    for (let i = 0; i < n; i++) { const z = ST.z0 - (i + 0.5) * dz, y = ST.y0 + (i + 1) * dy; const t = mesh(CG.box, wood, g, 0, y - 0.04, z); t.scale.set(ST.hw * 2, 0.08, dz * 1.05); t.castShadow = true; }
    const ang = Math.atan2(ST.y1 - ST.y0, ST.z0 - ST.z1), L = Math.hypot(ST.z0 - ST.z1, ST.y1 - ST.y0);
    for (const sx of [-1, 1]) { const rail = mesh(CG.box, steel, g, sx * (ST.hw + 0.04), (ST.y0 + ST.y1) / 2 + 0.55, (ST.z0 + ST.z1) / 2); rail.scale.set(0.06, 0.06, L); rail.rotation.x = ang;   // handrails
      const strut = mesh(CG.box, steel, g, sx * (ST.hw + 0.04), (ST.y0 + ST.y1) / 2 - 0.1, (ST.z0 + ST.z1) / 2); strut.scale.set(0.08, 0.14, L); strut.rotation.x = ang;   // stringers
      for (let k = 0; k <= 8; k++) { const f = k / 8, z = ST.z0 - f * (ST.z0 - ST.z1), y = stairY(z); const post = mesh(CG.cyl, steel, g, sx * (ST.hw + 0.04), y / 2 + 0.3, z); post.scale.set(0.07, y + 0.6, 0.07); const bal = mesh(CG.cyl, steel, g, sx * (ST.hw + 0.04), y + 0.3, z); bal.scale.set(0.04, 0.6, 0.04); } }   // legs down to the ground, balusters
    scene.add(g); return g;
  }
  P.outroStart = () => { if (P._doneCard) { P._doneCard.remove(); P._doneCard = null; }
    beacon.style.display = 'none';
    const old = E.player.c; scene.remove(old.root);
    heroFlag = makeChar(Object.assign({}, P.hero, {instrument:null, flag:'fr', extras:['scarf']})); scene.add(heroFlag.root);
    buildStairs();
    // the climbers: the hero leads, then the musicians and a few activists; each starts on an arc in front of the stair and has a place on the ledge
    const slots = [[-2.2, 2.35], [-1.5, 2.35], [1.5, 2.35], [2.2, 2.35], [2.35, 1.2], [2.35, 0.4], [2.35, -0.4], [2.35, -1.2], [-2.35, 1.2], [-2.35, 0.4], [-2.35, -0.4], [-2.35, -1.2], [-1.2, -2.35], [0, -2.35], [1.2, -2.35]];
    const crew = band.map(v => ({v, c:v.c, play:true})).concat(gathered.filter(v => v.c && v.c.root.visible !== false).slice(0, 6).map(v => ({v, c:v.c, play:false})));
    actors = [{c:heroFlag, hero:true, x:0, y:0, z:13.8, h:Math.PI, delay:0, sx:0, slot:[0, 1.62], top:9.025, play:false}];
    crew.slice(0, slots.length).forEach((o, i) => { const th = ((i % 2 ? 1 : -1) * (0.15 + Math.floor(i / 2) * 0.17)), r = 12.6 + (i % 3) * 0.7;
      actors.push({c:o.c, v:o.v, x:Math.sin(th) * r, y:0, z:Math.cos(th) * r, h:Math.PI, delay:0.9 + i * 0.42, sx:((i % 3) - 1) * 0.8, slot:slots[i], top:topY(slots[i][0], slots[i][1]), play:o.play, gone:false}); });
    E.enemies.forEach((e, k) => { e.holder.visible = false; e.el.style.display = 'none'; if (!e.converted) { e.c.root.visible = false; } else { const a = k / 12 * Math.PI * 2 + 0.2; e.pos.set(Math.cos(a) * 15, 0, Math.sin(a) * 15); } e.converted = true; });
    crew.forEach(o => { if (o.v) o.v.heart && (o.v.heart.m.visible = false); });
  };
  P.outroUpdate = (dt, t) => {
    let heroY = 0, arrived = 0;
    for (const a of actors) {
      const tt = t - a.delay; let sp = 0, mode = 'idle';
      if (tt > 0 && !a.done) {
        // route: front arc -> foot of the stair -> up the stair -> across the ledge to the place
        let tx, tz;
        if (!a.onStair && !a.up) { tx = a.sx; tz = ST.z0 + 0.6; if (Math.hypot(tx - a.x, tz - a.z) < 0.35) a.onStair = true; }
        if (a.onStair) { tx = a.sx; tz = ST.z1 + 0.1; if (a.z <= ST.z1 + 0.25) { a.up = true; a.onStair = false; } }
        if (a.up) { tx = a.slot[0]; tz = a.slot[1]; }
        const dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), v = a.hero ? 2.9 : 3.1;
        if (d > 0.12) { sp = v; const st = Math.min(d, v * dt); a.x += dx / d * st; a.z += dz / d * st; a.h = turnTo(a.h, Math.atan2(dx, dz), dt * 7); mode = 'walk'; }
        else if (a.up) { a.done = true; }
      }
      if (a.done) { a.h = turnTo(a.h, 0, dt * 4); mode = a.hero ? 'flag' : a.play ? 'play' : 'cheer'; sp = 0; arrived++; }
      const onS = Math.abs(a.x) <= ST.hw + 0.05 && a.z >= ST.z1 && a.z <= ST.z0 + 0.4;
      const want = onS ? stairY(a.z) : (a.up || a.done ? Math.max(topY(a.x, a.z), ST.y1) : 0);
      a.y += (want - a.y) * Math.min(1, dt * (onS ? 20 : 8)); if (a.hero) heroY = a.y;
      a.c.root.position.set(a.x, a.y, a.z); a.c.root.rotation.set(0, a.h, 0);
      animChar(a.c, dt, sp * (mode === 'walk' ? (onS ? 0.8 : 1) : 0), mode);
    }
    E.enemies.forEach(e => { if (e.c.root.visible) { e.c.root.position.copy(e.pos); e.c.root.rotation.y = Math.atan2(-e.pos.x, -e.pos.z); animChar(e.c, dt, 0, 'cheer'); } });
    if (crowd) crowd.forEach(p => p.mode = 'cheer');
    const hero = actors[0], high = hero && hero.done, a = 0.3 * Math.sin(t * 0.25);
    const tgt = high ? tmpV.set(Math.sin(a) * 14, 7.2, 16 + Math.cos(a) * 2) : tmpV.set(7 + Math.sin(t * 0.3) * 1.5, 2.5 + heroY * 0.55, 19 - heroY * 0.25);
    camera.position.lerp(tgt, 1 - Math.exp(-dt * 1.5)); camera.lookAt(0, high ? 10 : 1.5 + heroY * 0.8, high ? 2 : 4);
    if (arrived >= actors.length && t > 1 && !shotDone) { if (!P._arrT) P._arrT = t; if (t - P._arrT > 1.6) { shotDone = true; P._arrT = 0; E.wantShot = true; const w = $('white'); w.style.transition = 'none'; w.style.opacity = 0.95; setTimeout(() => { w.style.transition = 'opacity .6s'; w.style.opacity = 0; }, 60); sfx(2000, 0.05, 'square', 0.08); sfx(600, 0.12, 'triangle', 0.05); } }
    if (t > 11.5 && !shotDone) { shotDone = true; E.wantShot = true; }
    if (high && Math.random() < dt * 3) burst(E.confetti, rand(-8, 8), rand(9, 15), rand(-3, 10), 40, 4, [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135)]);
  };
  P.news = () => ({kicker:T('paris.news.kicker'), title:T('paris.news.title'), line:T('paris.news.line'), photo:E.shot, caption:T('paris.news.photo'),
    bars:[[T('paris.news.a'), 53.9, 'linear-gradient(90deg,#0055a4,#7ab0ff)', T('paris.news.won')], [T('paris.news.b'), 46.1, '#555']]});
  return P;
})());
