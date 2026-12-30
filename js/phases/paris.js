'use strict';
/* =====================================================================
   FASE 4 — PARIS · Place de la République · Abril 2027
   Fanfarra pela democracia: manifestantes convencidos tocam e seguem
   Jacques. Policiais são convertidos com o megafone; black blocs são
   afastados. No fim, Jacques sobe no monumento com a bandeira.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -84, X1 = 84, Z0 = -42, Z1 = 42, NEED2 = 4, NEED_BAND = 8, NEED_BLOC = 4;   // 10 activists (1 point each), 8 musicians in the band, 4 police, 4 black blocs
  const INSTR = ['trumpet', 'trombone', 'tuba', 'drum', 'sax', 'clarinet', 'bassdrum', 'cymbals'];
  const BAND_SND = {trumpet:'band_trumpet_loop', trombone:'band_trombone_loop', tuba:'band_tuba_loop', drum:'band_drum_loop', sax:'band_sax_loop', clarinet:'band_clarinet_loop', bassdrum:'band_drum_loop', cymbals:'band_drum_loop'};
  const P = {
    npcRegion:'par', // NPC models: this map's own cast first (npc_par_<kind>_<f|m>), then the shared cast
    id:'paris', cine:true, flag:'fr', music:'violon', callMode:'dm', need:10, touch:['talk', 'crouch', 'sprint', 'mega', 'fire'], touchIcons:{fire:'violin'}, touchLabels:{fire:'violin'},
    sky:{top:0x3a80d4, bot:0xdce8f2, fog:0xd4e2ee, sunPos:[260, 240, -900], clouds:16, hemi:0.56, sun:2.15},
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
    const tex = canvasTex(512, 336, (g, w, h) => { g.scale(2, 2); w = 256; h = 168;
      g.fillStyle = hex; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.08)'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h);
      g.save(); BRAND.draw(g, name, {city:'paris', seed:shopK + 7, bg:hex, noGloss:true}, w, 34); g.restore(); g.textAlign = 'center';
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
  // ------------------------------------------------------------------ the shops in depth: a real opening in the rusticated base, a painted wooden devanture (panelled stallriser, two display windows,
  // the glazed door between them, transom lights, gilt lettering on the fascia), a lit sales room behind with the goods of each trade on shelves, counters and display stands
  const PFT = 0.35, PSD = 2.7, POT = 3.35; // wall thickness, depth of the shops, top of the shop openings
  let PB = null;
  const pB = () => PB || (PB = {
    glass:stdMat({color:0xc0d4e0, roughness:0.04, metalness:0.25, transparent:true, opacity:0.17, depthWrite:false}),
    iron:toon(0x151515, {roughness:0.45, metalness:0.5}), stone:toon(0xe4d8be, {roughness:0.85}), brass:toon(0xc8a040, {metalness:0.8, roughness:0.3}), gold:toon(0xd8b040, {metalness:0.7, roughness:0.3}),
    marble:toon(0xece8e0, {roughness:0.25}), mirror:toon(0x9aa8b0, {metalness:0.9, roughness:0.08}), steel:toon(0xc0c4c8, {metalness:0.8, roughness:0.3}), zinc:toon(0x9aa0a6, {metalness:0.7, roughness:0.35}),
    lamp:toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.8}), paint:stdMat({color:0xffffff, roughness:0.55}), goods:stdMat({color:0xffffff, roughness:0.6}), // these two always tinted
    sph:new THREE.SphereGeometry(1, 7, 5), cyl:new THREE.CylinderGeometry(1, 1, 1, 10), cone:new THREE.ConeGeometry(1, 1, 8), arc:new THREE.TorusGeometry(1, 0.42, 5, 9, Math.PI * 1.15), ring:new THREE.TorusGeometry(1, 0.2, 4, 12), pl:new THREE.PlaneGeometry(1, 1),
  });
  const pbx = (par, m, px, py, pz, sx, sy, sz, tint, geo = CG.box) => { const b = new THREE.Mesh(geo, m); b.position.set(px, py, pz); b.scale.set(sx, sy, sz); b.castShadow = false; b.receiveShadow = true; if (tint !== undefined) b.userData.tint = tint; par.add(b); return b; };
  function parisShop(S, name, fc) { // S: origin at the middle of the opening on the wall's face, x along the street, z outward
    const A = pB(), P = A.paint, T = A.goods, RW = 4.9, zR = -PFT, zB = -PSD, dep = zR - zB, zM = (zR + zB) / 2;
    const K = (x, y, z, sx, sy, sz, c, geo, rx = 0, ry = 0, rz = 0) => { const m = pbx(S, T, x, y, z, sx, sy, sz, c, geo); if (rx || ry || rz) m.rotation.set(rx, ry, rz); return m; };
    const Q = (m, x, y, z, sx, sy, sz, tint, geo) => pbx(S, m, x, y, z, sx, sy, sz, tint, geo);
    const cyl = (x, y, z, r, hg, c) => K(x, y + hg / 2, z, r, hg, r, c, A.cyl), ball = (x, y, z, r, c, k = 1) => K(x, y + r * k, z, r, r * k, r, c, A.sph);
    const bottle = (x, y, z, c, s = 1) => { cyl(x, y, z, 0.034 * s, 0.19 * s, c); K(x, y + 0.205 * s, z, 0.03 * s, 0.03 * s, 0.03 * s, c, A.sph); cyl(x, y + 0.21 * s, z, 0.012 * s, 0.08 * s, c); };
    const pack = (x, y, z, c, c2, sx = 0.085, sy = 0.15, sz = 0.06) => { K(x, y + sy / 2, z, sx, sy, sz, c); K(x, y + sy * 0.6, z + sz / 2 + 0.002, sx + 0.002, sy * 0.25, 0.003, c2); };
    const fill = (x0, x1, y, z, step, fn) => { for (let x = x0 + step / 2; x < x1 - step * 0.3; x += step * rand(0.97, 1.1)) fn(x, y + 0.016, z); };
    const unit = (x0, x1, zc, dd, ys, col) => { const tp = ys[ys.length - 1] + 0.1, n = Math.max(1, Math.round((x1 - x0) / 1.2)); for (let i = 0; i <= n; i++) Q(P, x0 + (x1 - x0) * i / n, tp / 2, zc, 0.04, tp, dd, col);
      for (const y of ys) Q(P, (x0 + x1) / 2, y, zc, x1 - x0 + 0.04, 0.03, dd, col); Q(P, (x0 + x1) / 2, tp + 0.03, zc + 0.02, x1 - x0 + 0.12, 0.06, dd + 0.06, col); };
    const counter = (x0, x1, zc, dd, hg, col, topM = A.marble) => { Q(P, (x0 + x1) / 2, hg / 2, zc, x1 - x0, hg, dd, col); Q(P, (x0 + x1) / 2, hg / 2, zc + dd / 2 + 0.012, x1 - x0 - 0.12, hg - 0.2, 0.02, col); Q(topM, (x0 + x1) / 2, hg + 0.02, zc, x1 - x0 + 0.06, 0.04, dd + 0.06); return hg + 0.04; };
    const vitrine = (x0, x1, zc, dd, y, hg) => { Q(A.glass, (x0 + x1) / 2, y + hg / 2, zc, x1 - x0, hg, dd); for (const s of [-1, 1]) Q(A.brass, (x0 + x1) / 2, y + hg, zc + s * dd / 2, x1 - x0, 0.015, 0.015); };
    const books = (x0, x1, y, z, dd = 0.17) => { for (let x = x0; x < x1 - 0.03;) { const t = rand(0.03, 0.06), hb = rand(0.18, 0.3); K(x + t / 2, y + 0.015 + hb / 2, z, t, hb, dd, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0x5a3a22, 0xe8e0d0, 0x3a3a3a, 0x7a3fa0, 0xc8603a, 0x2a6a8a])); x += t + 0.003; } };
    const table = (x, z, cloth) => { cyl(x, 0, z, 0.12, 0.03, 0x1a1a1a); cyl(x, 0.03, z, 0.025, 0.7, 0x1a1a1a); cyl(x, 0.73, z, 0.3, 0.03, cloth || 0xece8e0); if (cloth) K(x, 0.745, z, 0.42, 0.004, 0.42, cloth, undefined, 0, 0.78); cyl(x + 0.1, 0.76, z, 0.04, 0.05, 0xf2f2f2);
      for (const a of [0.4, 3.0]) { const sx = x + Math.cos(a) * 0.48, sz = z + Math.sin(a) * 0.48; cyl(sx, 0.45, sz, 0.18, 0.03, 0xc8a060); for (let k = 0; k < 4; k++) K(sx + Math.cos(k * 1.57 + 0.78) * 0.12, 0.23, sz + Math.sin(k * 1.57 + 0.78) * 0.12, 0.012, 0.46, 0.012, 0x3a2416, A.cyl); K(sx + Math.cos(a) * 0.16, 0.72, sz + Math.sin(a) * 0.16, 0.16, 0.2, 0.16, 0x3a2416, A.ring, 0, -a + Math.PI / 2); } };
    const PAL = [0xc8203a, 0xf2c400, 0x1d5fb0, 0x2f8a4a, 0xe86a10, 0xf2f2f2, 0x7a3fa0, 0x2aa0c8];
    // the room: floor of cement tiles or parquet, painted walls with a dado, a plaster ceiling with a cornice and pendant lamps
    Q(P, 0, -0.01, zM, RW, 0.03, dep, pick([0xb8a890, 0x8a5a3a, 0xd8d0c0, 0x9a7a5a])); for (let x = -RW / 2 + 0.3; x < RW / 2; x += 0.6) Q(P, x, 0.006, zM, 0.012, 0.006, dep, 0x5a4a3a);
    Q(A.stone, 0, POT + 0.02, zM, RW, 0.04, dep); const wc = pick([0xe8dcc4, 0xf2e8d0, 0xd8c8b0, 0xe0e4d8]); for (const s of [-1, 1]) { Q(P, s * (RW / 2 + 0.02), POT / 2, zM, 0.04, POT, dep, wc); Q(P, s * (RW / 2), 0.45, zM, 0.012, 0.9, dep, fc); }
    Q(P, 0, POT / 2, zB + 0.01, RW, POT, 0.02, wc); Q(P, 0, 0.45, zB + 0.025, RW, 0.9, 0.01, fc); Q(A.stone, 0, POT - 0.05, zB + 0.05, RW, 0.08, 0.08);
    for (const x of [-1.2, 1.2]) { Q(A.gold, x, POT - 0.12, zM, 0.01, 0.24, 0.01); Q(A.lamp, x, POT - 0.32, zM, 0.12, 0.1, 0.12, undefined, A.sph); }
    // the devanture: posts, stallriser panels, two display windows, the door in the middle, transom lights, a brass kick rail
    const zF = -0.16, ty = POT - 0.46, by = 0.62, dw = 1.1;
    for (const x of [-2.41, -dw / 2 - 0.04, dw / 2 + 0.04, 2.41]) Q(P, x, POT / 2, zF, 0.09, POT, 0.13, fc);
    Q(P, 0, ty, zF, RW, 0.09, 0.14, fc); Q(P, 0, POT - 0.03, zF, RW, 0.06, 0.13, fc); Q(A.glass, 0, (ty + POT) / 2, zF, RW - 0.1, POT - ty - 0.06, 0.01);
    for (const x of [-1.6, -0.9, 0, 0.9, 1.6]) Q(P, x, (ty + POT) / 2, zF, 0.03, POT - ty, 0.05, fc);
    for (const s of [-1, 1]) { const cx = s * (dw / 2 + 0.04 + (2.41 - dw / 2 - 0.04) / 2), ww = 2.41 - dw / 2 - 0.08;
      Q(P, cx, by / 2, zF + 0.01, ww, by, 0.13, fc); for (const k of [-1, 1]) Q(P, cx + k * ww / 4, by / 2, zF + 0.08, ww / 2 - 0.14, by * 0.6, 0.025, fc);
      Q(A.marble, cx, by + 0.015, zF + 0.02, ww + 0.04, 0.03, 0.22); Q(A.glass, cx, (by + ty) / 2, zF, ww - 0.02, ty - by - 0.04, 0.012); Q(P, cx, (by + ty) / 2, zF, 0.03, ty - by, 0.045, fc);
      Q(A.gold, cx, by + 0.06, zF + 0.07, ww - 0.1, 0.012, 0.006); }
    { const zd = zF - 0.08; for (const s of [-1, 1]) Q(P, s * (dw / 2 - 0.045), ty / 2, zd, 0.09, ty, 0.06, fc); Q(P, 0, ty - 0.06, zd, dw, 0.09, 0.06, fc); Q(P, 0, 0.25, zd, dw - 0.1, 0.48, 0.06, fc);
      Q(A.glass, 0, (0.49 + ty - 0.1) / 2, zd, dw - 0.16, ty - 0.59, 0.01); Q(A.brass, 0.38, 1.05, zd + 0.05, 0.03, 0.4, 0.03); Q(A.brass, 0, 0.52, zd + 0.04, dw - 0.14, 0.04, 0.01); }
    Q(A.stone, 0, 0.02, -PFT / 2, RW, 0.04, PFT);
    // the goods: shelves at the back, a counter, and two display stands behind the windows
    const zS = zB + 0.22, Y = [0.1, 0.56, 1.0, 1.44, 1.88, 2.32], py = by + 0.02, pz = zF - 0.42, L = [-2.35, -0.65], R = [0.65, 2.35], plat = !['CAFÉ', 'BISTROT'].includes(name);
    if (plat) for (const [a, b] of [L, R]) Q(P, (a + b) / 2, by - 0.005, pz, b - a, 0.05, 0.56, fc);
    const both = (fn) => { fn(L[0], L[1]); fn(R[0], R[1]); };
    const G = {
      'BOULANGERIE'() { unit(-2.3, 2.3, zS, 0.38, [0.1, 0.62, 1.12, 1.62, 2.12], 0xc89a5a); for (const y of [0.62, 1.12]) fill(-2.3, 2.3, y, zS, 0.46, (x, yy, z) => { K(x, yy + 0.05, z, 0.42, 0.1, 0.32, 0xb08040); for (let k = -1; k <= 1; k++) K(x + k * 0.12, yy + 0.12, z, 0.08, 0.06, 0.08, pick([0xc8883a, 0xb8762a]), A.sph); });
        for (const y of [1.62, 2.12]) fill(-2.3, 2.3, y, zS, 0.09, (x, yy, z) => K(x, yy + 0.2, z, 0.03, 0.4, 0.03, 0xd0a050, A.cyl, rand(-0.15, 0.15), 0, rand(-0.12, 0.12))); // baguettes standing in the racks
        const ct = counter(-1.9, 1.0, -1.55, 0.55, 0.9, 0xf2efe6); vitrine(-1.85, 0.95, -1.55, 0.45, ct, 0.3); for (let x = -1.75; x < 0.85; x += 0.1) for (const z of [-1.65, -1.45]) K(x, ct + 0.03, z, 0.045, 0.045, 0.045, 0xd89a40, A.arc, -Math.PI / 2, 0, rand(0, 3));
        if (plat) both((a, b) => { K((a + b) / 2, py + 0.12, pz, 0.5, 0.24, 0.3, 0xa87838); for (let k = 0; k < 6; k++) K(a + 0.35 + k * 0.05, py + 0.4, pz, 0.03, 0.55, 0.03, 0xd0a050, A.cyl, 0.2, 0, -0.35 + k * 0.14); for (let x = a + 0.15; x < a + 0.6; x += 0.15) ball(x, py, pz + 0.18, 0.07, 0xb8762a, 0.6); for (let x = b - 0.6; x < b - 0.1; x += 0.11) K(x, py + 0.03, pz + 0.15, 0.045, 0.045, 0.045, 0xd89a40, A.arc, -Math.PI / 2, 0, rand(0, 3)); }); },
      'PHARMACIE'() { unit(-2.3, 2.3, zS, 0.3, Y.slice(0, 5), 0xf2efe6); for (const y of Y.slice(1, 5)) fill(-2.3, 2.3, y, zS, 0.08, (x, yy, z) => Math.random() < 0.7 ? pack(x, yy, z, 0xf6f6f2, pick([0x1ab060, 0x1d5fb0, 0xc8203a, 0xe86a10]), 0.065, rand(0.1, 0.16), 0.1) : bottle(x, yy, z, 0x8a4a10, 0.7));
        K(0, 2.95, zB + 0.04, 0.44, 0.13, 0.03, 0x1ab060); K(0, 2.95, zB + 0.04, 0.13, 0.44, 0.031, 0x1ab060); const ct = counter(-1.9, 0.9, -1.55, 0.5, 0.95, 0xf2efe6); vitrine(-1.85, 0.85, -1.5, 0.36, ct, 0.24);
        if (plat) both((a, b) => { for (let r = 0; r < 3; r++) fill(a + r * 0.08, b - r * 0.08, py + r * 0.13, pz, 0.12, (x, y) => pack(x, y, pz, 0xf6f6f2, pick([0x1ab060, 0x2aa0c8, 0xf28aa0]), 0.1, 0.13, 0.08)); }); },
      'CAFÉ'() { bx2('mirror'); const ct = counter(-2.3, 0.4, -1.7, 0.6, 1.05, 0x3a2416, A.zinc); K(-0.3, ct + 0.2, -1.8, 0.5, 0.38, 0.3, 0xc0c4c8); K(-0.3, ct + 0.44, -1.8, 0.14, 0.12, 0.14, 0xc8a040, A.sph); for (let k = 0; k < 5; k++) cyl(-2.1 + k * 0.16, ct, -1.55, 0.035, 0.05, 0xf2f2f2);
        unit(-2.3, 2.3, zS, 0.24, [1.25, 1.65, 2.05], 0x3a2416); for (const y of [1.25, 1.65, 2.05]) fill(-2.3, 2.3, y, zS, 0.085, (x, yy, z) => bottle(x, yy, z, pick([0x2a3a1a, 0x3a0a14, 0xc8a040, 0xe8e0d0, 0xc84010])));
        table(1.2, -1.2); table(-1.5, -0.75); table(1.4, -0.65); },
      'LIBRAIRIE'() { unit(-2.3, 2.3, zS, 0.3, Y, 0x4a2a1a); for (const y of Y.slice(0, 5)) books(-2.28, 2.28, y, zS); Q(P, -0.6, 0.4, -1.35, 1.3, 0.04, 0.6, 0x5a3a22); for (const s of [-1, 1]) Q(P, -0.6 + s * 0.6, 0.19, -1.35, 0.05, 0.38, 0.55, 0x5a3a22);
        for (let x = -1.15; x < -0.05; x += 0.22) { let y = 0.42; for (let k = 0, n = 2 + (Math.random() * 4 | 0); k < n; k++) { const hb = rand(0.025, 0.045); K(x, y + hb / 2, -1.35, 0.17, hb, 0.24, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xe8e0d0]), undefined, 0, rand(-0.15, 0.15)); y += hb; } }
        if (plat) both((a, b) => { for (let x = a + 0.15; x < b - 0.1; x += 0.28) { K(x, py + 0.13, pz - 0.08, 0.2, 0.28, 0.03, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xc8603a, 0x2a6a8a]), undefined, -0.25); K(x, py + 0.04, pz, 0.04, 0.08, 0.04, 0x4a2a1a); } }); },
      'FROMAGERIE'() { unit(-2.3, 2.3, zS, 0.38, [0.1, 0.6, 1.1, 1.6, 2.1], 0x8a6a42); for (const y of [0.6, 1.1, 1.6]) fill(-2.3, 2.3, y, zS, 0.34, (x, yy, z) => { const c = pick([0xf2d880, 0xe8c050, 0xf4ecd0, 0xd89a40]); cyl(x, yy, z, 0.15, 0.1, c); if (Math.random() < 0.5) cyl(x, yy + 0.1, z, 0.13, 0.08, pick([0xf2d880, 0xf4f0e0])); });
        fill(-2.3, 2.3, 2.1, zS, 0.22, (x, yy, z) => K(x, yy + 0.08, z, 0.1, 0.16, 0.1, pick([0xf4f0e0, 0xe8d8a0]), undefined, 0, 0.3));
        const ct = counter(-1.9, 1.0, -1.55, 0.6, 0.9, 0xf2efe6); vitrine(-1.85, 0.95, -1.55, 0.5, ct, 0.3); for (let x = -1.7; x < 0.85; x += 0.25) { K(x, ct + 0.04, -1.55, 0.18, 0.08, 0.12, pick([0xf2d880, 0xf4ecd0, 0xe8c050, 0xd8e0c0]), undefined, 0, rand(-0.3, 0.3)); }
        if (plat) both((a, b) => { K((a + b) / 2, py + 0.01, pz, b - a - 0.1, 0.02, 0.45, 0xd8c08a); for (let x = a + 0.22; x < b - 0.1; x += 0.4) { cyl(x, py + 0.02, pz, 0.17, 0.12, pick([0xf2d880, 0xe8c050])); K(x + 0.05, py + 0.14, pz + 0.05, 0.12, 0.03, 0.08, 0xc8203a); } }); },
      'FLEURISTE'() { const bucket = (x, y, z) => { cyl(x, y, z, 0.12, 0.24, pick([0x6a6e72, 0x2a5a3a, 0xc0c4c8])); const c = pick([0xc8203a, 0xf2c400, 0xf28aa0, 0xf4f4f0, 0x7a3fa0, 0xe86a10]); for (let k = 0; k < 8; k++) { const a = k * 0.8, r = k ? 0.07 : 0; K(x + Math.cos(a) * r, y + 0.4, z + Math.sin(a) * r, 0.008, 0.36, 0.008, 0x3a7a2a, A.cyl); ball(x + Math.cos(a) * r * 1.4, y + 0.56, z + Math.sin(a) * r * 1.4, 0.05, c); } };
        for (let t = 0; t < 3; t++) { K(0, 0.25 + t * 0.4, zB + 0.35, 4.6, 0.04, 0.45, 0x5a3a22); for (let x = -2.1; x < 2.2; x += 0.36) bucket(x, 0.27 + t * 0.4, zB + 0.35); }
        for (const x of [-1.5, 0.2, 1.6]) { cyl(x, 0, -1.25, 0.18, 0.3, 0xb8603a); K(x, 0.62, -1.25, 0.32, 0.4, 0.32, 0x3a7a2a, A.sph); } if (plat) both((a, b) => { for (let x = a + 0.2; x < b - 0.1; x += 0.36) bucket(x, py, pz); }); },
      'BISTROT'() { bx2('mirror'); const ct = counter(-2.3, -0.6, -1.7, 0.6, 1.05, 0x5a1c1c, A.zinc); for (let x = -2.1; x < -0.7; x += 0.2) bottle(x, ct, -1.8, pick([0x3a0a14, 0x2a3a1a]));
        K(0.9, 1.9, zB + 0.03, 1.4, 0.8, 0.02, 0x1a2a1a); for (let k = 0; k < 6; k++) K(0.75 + (k % 2) * 0.05, 2.15 - k * 0.1, zB + 0.045, 0.9 - (k % 3) * 0.2, 0.025, 0.004, 0xf2f2f2);
        unit(-2.3, -0.6, zS, 0.24, [1.25, 1.65, 2.05], 0x5a1c1c); for (const y of [1.25, 1.65, 2.05]) fill(-2.3, -0.6, y, zS, 0.085, (x, yy, z) => bottle(x, yy, z, pick([0x2a3a1a, 0x3a0a14, 0xc8a040])));
        table(0.3, -1.4, 0xc8203a); table(1.6, -1.1, 0xc8203a); table(-1.2, -0.75, 0xf2f2f2); table(1.2, -0.62, 0xf2f2f2); },
      'TABAC · PRESSE'() { unit(-2.3, 2.3, zS, 0.26, Y.slice(0, 5), 0x6a3a1a); for (const y of Y.slice(2, 5)) fill(-2.3, 2.3, y, zS, 0.06, (x, yy, z) => pack(x, yy, z, pick([0xf2f2f2, 0xc8203a, 0x1a1a1a, 0xc8a040, 0x1d3f7a]), 0xf2f2f2, 0.05, 0.09, 0.025));
        for (const y of [0.1, 0.56]) fill(-2.3, 2.3, y, zS + 0.06, 0.22, (x, yy, z) => K(x, yy + 0.17, z, 0.2, 0.3, 0.02, pick([0xc8203a, 0x1d5fb0, 0xf2c400, 0xf2f2f2, 0x2f8a4a]), undefined, -0.25)); // magazines
        const ct = counter(-1.9, 0.9, -1.5, 0.55, 0.95, 0x6a3a1a); vitrine(-1.85, 0.85, -1.45, 0.4, ct, 0.22); for (let x = -1.7; x < 0.8; x += 0.13) K(x, ct + 0.03, -1.45, 0.1, 0.02, 0.14, pick([0xf2c400, 0x2a6aa8, 0xf2f2f2]));
        if (plat) both((a, b) => { for (let x = a + 0.15; x < b - 0.1; x += 0.3) for (let k = 0; k < 3; k++) K(x, py + 0.02 + k * 0.012, pz + 0.05 - k * 0.12, 0.26, 0.01, 0.34, pick([0xe8e4d8, 0xf2f2f2]), undefined, 0, rand(-0.1, 0.1)); }); },
      'PÂTISSERIE'() { const mac = (x, y, z) => { const c = pick([0xf2a8c0, 0xa8d880, 0xf2e080, 0xb8a8e0, 0x8a5a3a, 0xf2c8a0, 0x9ad0e8]); K(x, y + 0.012, z, 0.028, 0.012, 0.028, c, A.sph); K(x, y + 0.03, z, 0.026, 0.006, 0.026, 0xf6f0e8, A.cyl); K(x, y + 0.045, z, 0.028, 0.012, 0.028, c, A.sph); };
        unit(-2.3, 2.3, zS, 0.34, [0.1, 0.7, 1.3, 1.9], 0xf2e8d8); for (const y of [0.7, 1.3, 1.9]) fill(-2.3, 2.3, y, zS, 0.44, (x, yy, z) => { cyl(x, yy, z, 0.03, 0.08, 0xf2f2f2); cyl(x, yy + 0.08, z, 0.16, 0.01, 0xf2f2f2); cyl(x, yy + 0.09, z, 0.13, 0.12, pick([0xf2ead8, 0x5a2a1a, 0xf2c4c8, 0xe8d060])); for (let a = 0; a < 6.2; a += 1.2) ball(x + Math.cos(a) * 0.09, yy + 0.21, z + Math.sin(a) * 0.09, 0.015, 0xc8203a); });
        const ct = counter(-1.9, 1.0, -1.55, 0.6, 0.9, 0xf2e8d8); vitrine(-1.85, 0.95, -1.55, 0.5, ct, 0.3); for (let x = -1.75; x < 0.85; x += 0.08) for (const z of [-1.68, -1.58, -1.48]) mac(x, ct, z);
        if (plat) both((a, b) => { for (let r = 0; r < 4; r++) for (let x = a + 0.15 + r * 0.06; x < b - 0.1 - r * 0.06; x += 0.065) mac(x, py + r * 0.05, pz + 0.1 - r * 0.02); for (let x = a + 0.2; x < b - 0.1; x += 0.3) K(x, py + 0.03, pz - 0.15, 0.1, 0.03, 0.025, 0x5a2a1a, A.sph); }); },
      'QUINCAILLERIE'() { const zp = zB + 0.06; for (let i = 0; i < 28; i++) { const x = -2.1 + (i % 14) * 0.32, y = 1.4 + Math.floor(i / 14) * 0.5, k = i % 4;
          if (k === 0) { K(x, y, zp, 0.03, 0.28, 0.03, 0x8a5a2a); K(x, y + 0.13, zp, 0.13, 0.04, 0.04, 0x5a5e62); } else if (k === 1) K(x, y, zp, 0.035, 0.24, 0.012, 0xa0a4a8); else if (k === 2) K(x, y, zp + 0.02, 0.13, 0.13, 0.13, pick([0x2f8a4a, 0xe86a10]), A.ring); else { K(x, y, zp, 0.26, 0.09, 0.006, 0xb8bcc0); K(x + 0.13, y, zp, 0.06, 0.09, 0.02, 0x8a2a1a); } }
        unit(-2.3, 2.3, zS + 0.03, 0.4, [0.1, 0.55], 0x5a5048); fill(-2.3, 2.3, 0.1, zS + 0.03, 0.2, (x, y, z) => { cyl(x, y, z, 0.085, 0.13, 0xe8e8e4); cyl(x, y + 0.13, z, 0.086, 0.012, pick(PAL)); }); fill(-2.3, 2.3, 0.55, zS + 0.03, 0.26, (x, y, z) => cyl(x, y, z, 0.11, 0.2, pick([0x2a6a8a, 0xc8203a, 0x3a3a3a, 0xf2c400])));
        const ct = counter(-1.4, 0.6, -1.6, 0.55, 0.95, 0x5a5048); K(-0.4, ct + 0.12, -1.6, 0.3, 0.22, 0.25, 0x5a6a7a);
        if (plat) both((a, b) => { for (let x = a + 0.15; x < b - 0.1; x += 0.19) { cyl(x, py, pz, 0.085, 0.14, 0xe8e8e4); cyl(x, py + 0.14, pz, 0.087, 0.01, pick(PAL)); } K((a + b) / 2, py + 0.08, pz + 0.2, 0.35, 0.16, 0.12, 0xc8203a); }); },
    };
    function bx2(kind) { if (kind === 'mirror') Q(A.mirror, 0, 1.7, zB + 0.035, RW - 0.4, 1.0, 0.02); }
    (G[name] || G['BOULANGERIE'])();
  }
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
    const stM = texMat(stoneTex(), Math.max(1, Math.round(w / 5)), 5 * (h - 4.5) / h, {roughness:0.88, color:pick([0xffffff, 0xf4ecdc, 0xece0c8, 0xfaf2e2, 0xe6dac2])});   // every building a slightly different limestone
    BOX(w, h - 4.5, d, x, 4.5 + (h - 4.5) / 2, z, stM, {cast:true, collide:true}); BOX(w, 4.5, d - PSD, x, 2.25, z - o * PSD / 2, stM, {cast:true});   // the ground floor's core stands back behind the shops
    BOX(w + 0.6, 0.55, d + 0.6, x, h + 0.28, z, toon(0xd8ccb0)); BOX(w + 0.9, 0.22, d + 0.9, x, h - 0.05, z, toon(0xcfc2a4));   // main cornice in two steps
    mansard(w, d, h, face);
    // ground floor: rusticated base, pilasters and recessed shopfronts with fascia and awning
    const rustT = FM.rustT || (FM.rustT = canvasTex(128, 64, (g, w2, h2) => { g.fillStyle = '#ddd1b6'; g.fillRect(0, 0, w2, h2); g.fillStyle = 'rgba(100,85,60,.45)'; for (let y = 0; y < h2; y += 16) g.fillRect(0, y, w2, 3); noiseOverlay(g, w2, h2, 0.06, 2); }));
    const rust = FM.rust || (FM.rust = texMat(rustT, 1, 3, {roughness:0.9})), rustL = FM.rustL || (FM.rustL = texMat(rustT, 1, 3 * 1.15 / 4.5, {roughness:0.9}));   // the rusticated base: a real wall layer with the shop openings cut through it
    IA('belt', CG.box, toon(0xd8ccb0), x, 4.6, F + o * 0.2, w, 0.3, 0.4, ry);
    const shopCols = [0x7a1020, 0x1d4a3a, 0x1d2a5a, 0x2a2a2a, 0x8a5a20, 0x3a1a3a];
    const SGp = new THREE.Group(); SGp.position.set(BK.cx, 0, BK.cz); SGp.rotation.y = BK.rot + (face < 0 ? Math.PI : 0); scene.add(SGp); const holes = [];
    for (let i = -w / 2 + 0.6; i < w / 2 - 5.4; i += 6) { const c = pick(shopCols), sx = x + i + 2.9, nm = SHOPN[shopK++ % SHOPN.length]; holes.push([sx - 2.45, sx + 2.45]);
      const sub = new THREE.Group(); sub.position.set(face * sx, 0, d / 2); SGp.add(sub); parisShop(sub, nm, c);   // the shop: a devanture and its sales room in the opening
      const nmM = SHOPT['n' + nm + c] || (SHOPT['n' + nm + c] = Object.assign(stdMat({map:BRAND.tex(nm, {city:'paris', seed:shopK, w:880, h:80, bg:'#' + new THREE.Color(c).getHexString()}), roughness:0.35, metalness:0.15}), {polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4}));
      pbx(sub, nmM, 0, 3.62, 0.356, 4.7, 0.42, 1, undefined, pB().pl);
      IA('pil', CG.box, toon(0xe2d6bc), sx - 2.75, 2.2, F + o * 0.28, 0.45, 4.4, 0.4, ry); IA('pil', CG.box, toon(0xe2d6bc), sx + 2.75, 2.2, F + o * 0.28, 0.45, 4.4, 0.4, ry);
      IA('fascia', CG.box, toon(0xffffff, {roughness:0.5}), sx, 3.62, F + o * 0.24, 5.1, 0.5, 0.22, ry, c);
      IA('awn' + c, OBJ.awning(5.2, 1.7, c, i % 12 < 6 ? 0xf0e8d6 : c, 0.55), KIT.mat(), sx, 4.1, F + o * 0.36, 1, 1, 1, ry);
      IA('lantern', CG.box, toon(0x1a1a1a, {metalness:0.5}), sx - 2.75, 3.1, F + o * 0.55, 0.12, 0.3, 0.12); }
    { const xs = [-w / 2, w / 2]; holes.forEach(q => xs.push(q[0], q[1])); xs.sort((a, b) => a - b);   // the wall layer of the base, piers and lintels, and its returns at the ends of the block
      for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], m = (a + b) / 2; if (b - a < 0.005) continue; const q = holes.find(q => m > q[0] && m < q[1]);
        if (!q) IA('base', CG.box, rust, m, 2.25, F - o * PFT / 2, b - a, 4.5, PFT, ry); else IA('baseL', CG.box, rustL, m, POT + (4.5 - POT) / 2, F - o * PFT / 2, b - a, 4.5 - POT, PFT, ry); }
      for (const sgn of [-1, 1]) IA('base', CG.box, rust, sgn * (w / 2 - 0.06), 2.25, F - o * (PSD + PFT) / 2, 0.12, 4.5, PSD - PFT, ry); }
    bake(SGp);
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
  const br = () => toon(0x7d775c, {metalness:0.35, roughness:0.42});
  function bronzeChar(o, s) { const c = makeChar(o); const m = br(); c.root.traverse(x => { if (x.isMesh) x.material = m; }); c.root.scale.setScalar(s); return c; }
  function monument() {   // the Monument à la République: js/monument.js (architecture) and models/monument.bin (sculptures)
    MONUMENT.build(scene); E.circle(0, 0, 8.0); E.circle(-2.2, 7.4, 1.1); E.circle(2.2, 7.4, 1.1);   // the bench steps, and the lion's plinth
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
    const grate = mesh(CG.cyl, surf('dirt', 1, 1, {color:0x9a8260}), g, 0, 0.02, 0); grate.scale.set(1.0, 0.02, 1.0); const kr = mesh(new THREE.TorusGeometry(1.02, 0.03, 6, 28), toon(0x3a4038, {metalness:0.5, roughness:0.5}), g, 0, 0.035, 0); kr.rotation.x = Math.PI / 2;
    g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.45);
  }
  function cafe(x, z, face) {
    const red = toon(0x8a1020, {roughness:0.8});
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
      const tx = x + i * 2.2, tz = z + face * (1.5 + j * 1.8);
      bake(OBJ.put(scene, OBJ.bistroTable(), tx, 0, tz, i + j)); E.circle(tx, tz, 0.35, 0.8); const rc = pick([[0x1d3f7a, 0xf0e8d6], [0x8a1a28, 0xf0e8d6], [0x2a5a3a, 0xf0e8d6]]);
      for (const s of [-1, 1]) bake(OBJ.put(scene, OBJ.rattan(...rc), tx + s * 0.62, 0, tz + rand(-0.06, 0.06), -s * Math.PI / 2 + rand(-0.25, 0.25)));
    }
    bake(OBJ.put(scene, OBJ.awning(10, 4.0, 0x8a1020, 0xf2ead8, 0.62), x + 3.3, 3.42, z + face * 0.3, face > 0 ? 0 : Math.PI));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), stdMat({map:textTex(pick(['CAFÉ DE LA RÉPUBLIQUE', 'LE BISTROT', 'BRASSERIE DU MARCHÉ']), {w:512, h:100, bg:'#1d2a1d', color:'#e8d090', size:40})}));
    sign.position.set(x + 3.3, 3.6, z + face * 0.25); if (face < 0) sign.rotation.y = Math.PI; scene.add(sign);
  }
  function morris(x, z) {
    const posters = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#1d4a3a'; g.fillRect(0, 0, w, h); const P = [['music', 'CONCERT', '#2b4a8a', '#f2d060', 'SAMEDI · 20 H'], ['theatre', 'THÉÂTRE', '#c83030', '#fff3d0', 'LE MISANTHROPE'], ['bulb', 'EXPO', '#f2e6c8', '#1d2a5a', 'SCIENCE & CITOYENS'], ['music', 'OPÉRA', '#3a1a4a', '#e8c070', 'LA TRAVIATA']];
      for (let i = 0; i < 4; i++) { const q = P[(i + Math.floor(Math.random() * 4)) % 4]; SIGNART.miniPoster(g, 24 + i * 250, 50, 216, 400, q[0], q[1], q[2], q[3], q[4]); } for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 1, h); } });
    mesh(CG.cyl, stdMat({map:posters, roughness:0.8}), scene, x, 1.8, z).scale.set(0.65, 2.42, 0.65);
    bake(OBJ.put(scene, OBJ.morris(), x, 0, z));
    E.circle(x, z, 0.75);
  }
  function lamp(x, z) { // classic Paris lantern on a fluted cast-iron post
    const g = new THREE.Group(); OBJ.put(g, OBJ.lampParis());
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
    bake(OBJ.put(g, OBJ.kiosk('press', 0x1f4a38, 0x1f4a38), 0, 0, 0, 0, [0.95, 1, 0.92]));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.3), stdMat({map:textTex('JOURNAUX', {w:256, h:42, bg:'#1d3a2a', color:'#f2c400', size:26}), side:THREE.DoubleSide})); sg.position.set(0, 2.5, 0.98); g.add(sg);
    E.obb(x, z, 2.4, 1.6, 0, 3);
  }
  function bench(x, z, rot) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g);
    const wood = toon(0x6a4a2a, {roughness:0.7}), iron = toon(0x1d2a1d, {metalness:0.6});
    OBJ.put(g, OBJ.bench(1.9, 0x5a7a4a, 0x26382e));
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
    JETS = JetsWater.build(scene, {x:40, z:0, w:22, d:12, cols:isTouch ? 7 : 9, rows:isTouch ? 3 : 4, max:2.7, drops:isTouch ? 36 : 64});   // js/jets.js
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
  // PLACE DE LA RÉPUBLIQUE: the blue enamel plaque of Paris, once on each street that borders the square, hung clear of the façade between the awnings and the balcony so it can be read from the square
  function streetPlaques() {
    const mk = (arr) => canvasTex(1024, 512, (g, w, h) => { const R = (x, y, W, H, r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + W, y, x + W, y + H, r); g.arcTo(x + W, y + H, x, y + H, r); g.arcTo(x, y + H, x, y, r); g.arcTo(x, y, x + W, y, r); g.closePath(); g.fill(); };
      g.clearRect(0, 0, w, h); g.fillStyle = '#0e5a3c'; g.beginPath(); g.moveTo(8, 100); g.lineTo(330, 100); g.quadraticCurveTo(512, -78, 694, 100); g.lineTo(1016, 100); g.lineTo(1016, 504); g.lineTo(8, 504); g.closePath(); g.fill(); g.strokeStyle = '#083524'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#17408f'; g.beginPath(); g.moveTo(34, 126); g.lineTo(346, 126); g.quadraticCurveTo(512, -44, 678, 126); g.lineTo(990, 126); g.lineTo(990, 478); g.lineTo(34, 478); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.stroke(); { const gr = g.createLinearGradient(0, 40, w * 0.6, h); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(0.35, 'rgba(255,255,255,.03)'); gr.addColorStop(1, 'rgba(0,0,30,.18)'); g.fillStyle = gr; g.fillRect(36, 128, 952, 348); }
      g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 48px Oswald, "Arial Narrow", sans-serif'; g.fillText(arr, 512, 108); g.font = '700 104px Oswald, "Arial Narrow", sans-serif'; g.fillText('PLACE DE LA', 512, 230); g.font = '700 150px Oswald, "Arial Narrow", sans-serif'; g.fillText('RÉPUBLIQUE', 512, 378, 900); for (const [x, y] of [[62, 154], [962, 154], [62, 450], [962, 450]]) { g.fillStyle = '#c9ced6'; g.beginPath(); g.arc(x, y, 10, 0, 7); g.fill(); g.fillStyle = '#5a6270'; g.fillRect(x - 7, y - 1.5, 14, 3); } });
    const iron = toon(0x1c1f22, {metalness:0.6, roughness:0.45});
    for (const [x, z, r, arr] of [[4, Z0 - 12.95, 0, '10e Arrt'], [-4, Z1 + 12.95, Math.PI, '3e Arrt'], [X0 - 11.45, 6, Math.PI / 2, '3e Arrt'], [X1 + 11.45, -6, -Math.PI / 2, '11e Arrt']]) { const g = new THREE.Group(); g.position.set(x, 4.78, z); g.rotation.y = r; g.scale.setScalar(1.35); scene.add(g);
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.25), stdMat({map:mk(arr), transparent:true, alphaTest:0.5, roughness:0.22, metalness:0.05, emissive:0xffffff, emissiveIntensity:0.12})); p.material.emissiveMap = p.material.map; p.position.z = 0.03; p.castShadow = true; g.add(p); const b = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.94, 0.035), iron); b.position.set(0, -0.12, 0); g.add(b); for (const s of [-0.9, 0.9]) mesh(CG.box, iron, g, s, -0.1, -0.5).scale.set(0.05, 0.05, 1.0); }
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
    for (const [x, z] of [[-40, -33], [45, 33], [70, -20]]) { bake(OBJ.put(scene, OBJ.bin(0x1f4a38, 0xc8a048), x, 0, z)); E.circle(x, z, 0.4); }
    cafe(-70, Z0 - 2, 1); cafe(40, Z0 - 2, 1); cafe(-20, Z1 + 2, -1); cafe(55, Z1 + 2, -1);
    FI = InstBatch(); for (let x = X0 - 20; x < X1 + 20;) { const w = rand(16, 22); block(x + w / 2, Z0 - 21, w, 14, 1); block(x + w / 2, Z1 + 21, w, 14, -1); x += w + 0.4; } FI.build(true);
    FI = InstBatch(); for (const sg of [-1, 1]) for (let z = Z0 + 5; z < Z1 - 2; z += 17) block(sg > 0 ? X1 + 20 : X0 - 20, z + 7, 16.4, 15, 1, sg > 0 ? -Math.PI / 2 : Math.PI / 2); FI.build(true);   // the short sides of the square get the same façades
    streetPlaques();
    for (let i = 0; i < 10; i++) { const x = 62 + (i % 5) * 1.0, z = -36 + (i / 5 | 0) * 2; const b = makeVehicle('bike', pick([0x6a8a3a, 0x3a6aa0]), {share:true}); b.g.position.set(x, 0, z); b.g.rotation.y = Math.PI / 2; scene.add(b.g); }
    flushBake();
    E.bounds = [X0, X1, Z0 + 1, Z1 - 1];
  }
  const BANNERS = [['LIBERTÉ · ÉGALITÉ · FRATERNITÉ'], ['VIVE LA RÉPUBLIQUE !'], ['DROITS DE L’HOMME', 'POUR TOUTES ET POUR TOUS'], ['LIBRES ET ÉGAUX EN DROITS'], ['LA RÉPUBLIQUE, C’EST NOUS'], ['CLIMAT : 1,5 °C', 'MAINTENANT !'], ['FRATERNITÉ', 'N’EST PAS UN VAIN MOT'], ['NON À LA HAINE'], ['LA CULTURE EST UN DROIT'], ['VOTEZ !']];
  // the people of the square: every model of the shared cast that could live in Paris takes its turn (the least seen first, never one of the last few), each with its own colours and build (chars.js: randomVary)
  const CAST = {f:'artist business crowd geek grandparent lawyer retiree rocker shopkeeper skater student teacher uni worker bcn_tourist chn_business chn_crowd chn_grandparent chn_student chn_uni del_crowd del_uni del_worker engineer'.split(' '),
    m:'artist business crowd geek grandparent lawyer mason retiree rocker shopkeeper skater student teacher uni worker bcn_tourist bcn_crowd hou_crowd ba_crowd chn_business chn_crowd chn_grandparent chn_student chn_uni del_crowd del_uni del_worker engineer'.split(' ')};
  const KIN = {student:['student', 'uni', 'geek', 'skater', 'chn_student', 'chn_uni', 'del_uni'], uni:['uni', 'student', 'geek', 'chn_uni', 'del_uni', 'skater', 'crowd'], worker:['worker', 'mason', 'ba_crowd', 'del_worker', 'shopkeeper'], artist:['artist', 'rocker', 'skater', 'hou_crowd', 'chn_uni'], retiree:['retiree', 'grandparent', 'chn_grandparent'], grandma:['grandparent', 'retiree', 'chn_grandparent'], grandpa:['grandparent', 'retiree', 'chn_grandparent'],
    shopkeeper:['shopkeeper', 'crowd', 'chn_crowd', 'ba_crowd'], lawyer:['lawyer', 'business', 'chn_business', 'teacher'], engineer:['engineer', 'geek', 'teacher', 'worker'], teacher:['teacher', 'geek', 'crowd', 'chn_crowd', 'del_crowd']};
  let castN = {}, castLast = []; const LITE = isTouch ? {bcn_tourist:1, chn_business:1, chn_crowd:1, del_crowd:1, del_worker:1, engineer:1, hou_crowd:1, business:1, chn_student:1, mason:1} : {};   // a phone keeps fewer models in memory; colours and builds still vary
  P.npcCast = (o) => { const g = o.female ? 'f' : 'm', all = CAST[g].filter(k => !LITE[k]), kin = KIN[o.kind], L = (kin ? kin.filter(k => all.includes(k)) : all).map(k => 'npc_' + k + '_' + g); if (!L.length) return null;
    const cost = (id) => (castN[id] || 0) + (castLast.includes(id) ? 3 : 0) + (/tourist|engineer|worker|mason/.test(id) && !kin ? 1.2 : 0) + Math.random() * 0.9; L.sort(); let best = L[0], bc = 1e9; for (const id of L) { const c = cost(id); if (c < bc) { bc = c; best = id; } } castN[best] = (castN[best] || 0) + 1; castLast.push(best); if (castLast.length > 7) castLast.shift(); return best; };
  const SLOGANS = [['LIBERTÉ', 'ÉGALITÉ', 'FRATERNITÉ'], ['VIVE LA', 'RÉPUBLIQUE !'], ['DROITS DE', 'L’HOMME', 'POUR TOUS'], ['LIBERTÉ'], ['ÉGALITÉ'], ['FRATERNITÉ'], ['LIBERTÉ', 'CHÉRIE'], ['VOTEZ !'], ['NÉS LIBRES', 'ET ÉGAUX'], ['PLUS DE', 'MUSIQUE !'], ['CLIMAT', 'JUSTICE'], ['NON À', 'LA HAINE'], ['PAIX'], ['LA RUE', 'CHANTE'], ['VÉRITÉ', 'D\'ABORD'], ['ON EST', 'LÀ !'], ['VIVE LA', 'FANFARE'], ['1789…', 'ON CONTINUE'], ['SOLIDARITÉ']];
  function cardboard(c, i) {   // a home-made sign: painted letters on cardboard or coloured card, held high in the right fist
    const L = SLOGANS[i % SLOGANS.length], bg = pick(['#c9a26b', '#b98f58', '#f5f1e4', '#ffe14d', '#ff9ac2', '#9fe0c0', '#bcd6ff']), ink = bg === '#f5f1e4' || Math.random() < 0.4 ? pick(['#0055a4', '#d3122c', '#111111', '#1d7a3a']) : '#151515', w = rand(0.62, 0.82), h = w * rand(0.62, 0.8);
    const t = REEL.painted(384, Math.round(384 * h / w), (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(0, Math.random() * H, W, 1 + Math.random() * 3); } g.save(); g.translate(W / 2, H / 2); g.rotate(rand(-0.05, 0.05)); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = L.length > 2 ? H * 0.27 : L.length > 1 ? H * 0.38 : H * 0.5; g.font = `400 ${fs}px cMarker, "Permanent Marker", "Comic Sans MS", cursive`; const mw = Math.max(...L.map(l => g.measureText(l).width)); if (mw > W * 0.88) { fs *= W * 0.88 / mw; g.font = `400 ${fs}px cMarker, "Permanent Marker", "Comic Sans MS", cursive`; } L.forEach((l, j) => g.fillText(l, 0, (j - (L.length - 1) / 2) * fs * 1.12)); if (L.length < 2) { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(-W * 0.36, fs * 0.62); g.quadraticCurveTo(0, fs * 0.8, W * 0.38, fs * 0.55); g.stroke(); } g.restore(); });
    const g = new THREE.Group(), hand = c.wrists[1], pole = mesh(CG.cyl, toon(0xb08a58), g, 0, -0.42, 0); pole.scale.set(0.012, 0.95, 0.012); const m = stdMat({map:t, roughness:0.95, side:THREE.DoubleSide}), b = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); b.position.set(0, -0.95, 0.018); b.rotation.set(0, 0, Math.PI); g.add(b); const b2 = b.clone(); b2.position.z = -0.018; b2.rotation.set(Math.PI, 0, 0); g.add(b2); g.rotation.x = rand(-0.12, 0.12); hand.add(g); if (c.glbNpc && c.glb) adoptProp(c, g, 1); c.signArm = true; }
  // a painted sheet between two poles, each pole in both hands of the one who carries it; the cloth hangs in a shallow belly and stirs
  let BPAIR = [];
  function clothBanner(a, b, L, k) { const W = 1024, H = 288, bg = ['#fbfaf5', '#f3ead2', '#f7f7f7'][k % 3], t = REEL.painted(W, H, q => { q.fillStyle = bg; q.fillRect(0, 0, W, H); for (let i = 0; i < 150; i++) { q.fillStyle = `rgba(90,80,60,${Math.random() * 0.045})`; q.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 90, 1 + Math.random() * 2); } const bl = '#0055a4', rd = '#d3122c'; if (k % 2) { q.fillStyle = bl; q.fillRect(0, 0, 26, H); q.fillStyle = rd; q.fillRect(W - 26, 0, 26, H); } else { q.fillStyle = bl; q.fillRect(0, H - 30, W / 3, 14); q.fillStyle = '#d9d5c8'; q.fillRect(W / 3, H - 30, W / 3, 14); q.fillStyle = rd; q.fillRect(W * 2 / 3, H - 30, W / 3, 14); }
      q.textAlign = 'center'; q.textBaseline = 'middle'; const F = z => `400 ${z}px cBungee, Oswald, "Arial Narrow", sans-serif`; let z = L.length > 1 ? 104 : 132; q.font = F(z); const m = Math.max(...L.map(l => q.measureText(l).width)); if (m > W * 0.88) { z *= W * 0.88 / m; q.font = F(z); } L.forEach((l, i) => { q.fillStyle = L.length > 1 && i ? rd : k % 3 === 1 ? '#151a2a' : bl; const y = H * 0.49 + (i - (L.length - 1) / 2) * z * 1.12; q.fillText(l, W / 2, y); q.globalAlpha = 0.16; q.fillStyle = bg; for (let d = 0; d < 26; d++) q.fillRect(W * 0.05 + Math.random() * W * 0.9, y - z / 2 + Math.random() * z, 6 + Math.random() * 40, 1.6); q.globalAlpha = 1; }); });   /* brush strokes let the sheet through */
    const g = new THREE.Group(), geo = new THREE.PlaneGeometry(3.16, 0.88, 18, 4), P0 = geo.attributes.position.array.slice(), wood = KIT.geo('pa_pole', b => { b.mat('wood', 0.7).cyl(0.017, 0.019, 1.95, 10, 0, 0, 0, 0xa87c4c); b.mat('cloth', 0.9); for (const y of [0.88, 0.45, 0.06]) b.cyl(0.021, 0.021, 0.03, 10, 0, y, 0, 0xe8e2d0); return b.mat(); }), mt = stdMat({map:t, roughness:0.92}), mb = stdMat({map:t, color:0xe6e0d0, roughness:0.95, side:THREE.BackSide}), g2 = new THREE.BufferGeometry(); g2.setIndex(geo.index); g2.setAttribute('position', geo.attributes.position); g2.setAttribute('normal', geo.attributes.normal); { const u = geo.attributes.uv.clone(); for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i)); g2.setAttribute('uv', u); }   /* printed on both sides: it reads the right way round from behind too */ const f = new THREE.Mesh(geo, mt), bk = new THREE.Mesh(g2, mb); for (const m of [f, bk]) { m.position.set(0, 2.2, 0.34); m.castShadow = m === f; g.add(m); } for (const s of [-1, 1]) KIT.put(wood, g, s * 1.6, 1.74, 0.335); scene.add(g);
    const Q = {g, a, b, place(x, z, ry) { g.position.set(x, 0, z); g.rotation.y = ry; g.updateMatrixWorld(true); [a, b].forEach((c, i) => { c.root.position.copy(g.localToWorld(new THREE.Vector3(i ? 1.6 : -1.6, 0, 0))); c.root.rotation.y = ry; if (!c.root.parent) scene.add(c.root); }); Q.x = x; Q.z = z; }, tick(T) { if (!g.visible || camera.position.distanceToSquared(g.position) > 2500) return; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = P0[i * 3], y = P0[i * 3 + 1], e = 1 - Math.pow(Math.abs(x) / 1.58, 2); p.setXYZ(i, x, y - 0.045 * e, e * (0.07 + 0.045 * Math.sin(T * 2.1 + x * 2.4 + k) + 0.03 * Math.sin(T * 3.7 - x * 4 + y * 3))); } p.needsUpdate = true; geo.computeVertexNormals(); }};
    for (const c of [a, b]) { freeHands(c); c.hold = cc => { ARSON.grip(cc, 0, -0.012, 1.02, 0.27, 0.95, 0.8, -0.8, -0.2); ARSON.grip(cc, 1, -0.012, 1.3, 0.27, 0.95, 0.9, -0.6, -0.1); }; c.pair = Q; } return Q; }
  P._banner = clothBanner;   // the march in New Delhi carries one too
  function protesters() {
    crowd = [];
    BPAIR = []; const order = BANNERS.map((_, i) => i).sort((a, b) => (a < 3 ? -1 : 0) - (b < 3 ? -1 : 0) || Math.random() - 0.5);
    for (let i = 0; i < 10; i++) { const cx = rand(X0 + 10, X1 - 10), cz = rand(Z0 + 8, Z1 - 8); if (Math.hypot(cx, cz) < 13) continue; const a = makeChar(outfit('crowd')), b = makeChar(outfit('crowd')), Q = clothBanner(a, b, BANNERS[order[BPAIR.length % order.length]], i); a.fixed = b.fixed = 1;   /* the two who carry a banner stay where its poles are */ Q.place(cx, cz, rand(-0.6, 0.6) + (cz > 0 ? Math.PI : 0)); BPAIR.push(Q); crowd.push({c:a, mode:'idle', pair:Q}, {c:b, mode:'idle', pair:Q}); Q.circ = E.circle(cx, cz, 2); }
    for (let i = 0; i < 34; i++) { const x = rand(X0 + 6, X1 - 6), z = rand(Z0 + 6, Z1 - 6); if (Math.hypot(x, z) < 12) continue; const c = makeChar(outfit('crowd')); c.root.position.set(x, 0, z); c.root.rotation.y = rand(0, 6.28); scene.add(c.root); crowd.push({c, mode:Math.random() < 0.3 ? 'talk' : 'idle'}); E.circle(x, z, 0.4); }
  }
  P.build = () => {
    castN = {}; castLast = [];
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
    beacon = E.label('', '<div class="beacon">🇫🇷</div>'); beacon.style.display = 'none'; P.preloadShow();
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
          else { best.cool = 6; best.data.vqi = null; toast(T('ui.bad')); VOICE.say(best, 'n'); (S('ui_quiz_wrong') || sfx(220, 0.25, 'sawtooth', 0.05, 140)); } }})); }, 1300);
      return; }
    // the megaphone (not the violin) talks black blocs out of it: the ones it just pushed back give up and leave the square
    for (const e of E.enemies) if (e.kind === 'blackbloc' && !e.dis && !e.disDone && !e.converted && e.stun > 2.9 && e.pushT > 0.3 && e.pos.distanceTo(E.player.pos) < 18) { e.dis = true; e.leaveT = 0; e.disDur = e.phoneStun ? e.calmT : 5; blocs++; e.bubbleShow = 3; e.el.innerHTML = VOICE.html('x', '🏳️'); toast(T('paris.blocOut') + ' ' + blocs + '/' + NEED_BLOC, 1.8); updHUD(); checkDone(); }
  };
  function calmPolice(e) {   // the violin, played next to an officer, opens the conversation (the officer's question)
    if (e.qi == null) e.qi = E.drawT('paris.eq'); const q = T('paris.eq')[e.qi];
    E.later(() => {
      if (E.state !== 'play') return;
      E.quiz({who:T('paris.etypes.police'), say:q[0], tails:T('voice.tails.police'), options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
        if (ok) { e.converted = true; e.protectFrom = 'blackbloc'; { const a = (calmed * 0.618 + 0.07) * Math.PI * 2, q = {x:clamp(Math.cos(a) * 120, X0 + 6, X1 - 6), y:0, z:clamp(Math.sin(a) * 70, Z0 + 6, Z1 - 6)}; for (let k = 0; k < 4; k++) if (!resolve(q, 0.6)) break; e.post = [q.x, q.z]; } calmed++; E.later(checkDone, 400); e.calmMode = 'cheer'; e.heart = makeHeart(0x1d4f9f, 0xffffff); burst(E.confetti, e.pos.x, 2.1, e.pos.z, 60, 5, [new THREE.Color(0xffffff), new THREE.Color(0x3aa0ff), new THREE.Color(0xef4135)]); toast(T('paris.calm'), 1.8); VOICE.say(e, 'p'); jingle(); updHUD(); E.later(() => e.calmMode = 'idle', 1500); if (E.count >= P.need && calmed >= NEED2) toast(T('paris.goalDone'), 3.5); }
        else { e.qi = null; toast(T('paris.policeNo'), 2); VOICE.say(e, 'r'); e.state = 'chase'; e.last.copy(E.player.pos); }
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
    if (v.viaViolin) { v.custom = true; v.follow = true; freeHands(v.c); makeInstrument(v.data.instr, v.c); band.push(v); S('band_join', {pos:v.pos}); E.later(() => SFX.phrase(BAND_SND[v.data.instr] || 'band_trumpet_loop', v.pos, 4.2), 700); }   // won over by the music: joins the band and plays two bars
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
      if (!v.c.band && v.c.glb && typeof BAND !== 'undefined') BAND.give(v.c, v.data.instr); v.c.bandPlay = 1;   // marching and playing
      v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, sp, v.c.band ? (sp > 0.2 ? 'walk' : 'idle') : 'play');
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
  P.always = (dt) => { if (crowd) crowd.forEach(p => animChar(p.c, dt * 0.8, 0, p.mode)); for (const Q of BPAIR) Q.tick(E.time);
    MONUMENT.update(dt); if (JETS) JETS.update(dt); };
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.07) * 30, 9, 30); camera.lookAt(0, 9, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#d8d0bf'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#4f5a48'; g.beginPath(); g.arc(mx(0), mz(0), 4, 0, 7); g.fill(); },
    marks(g, mx, mz) { g.fillStyle = '#ffd400'; band.forEach(v => g.fillRect(mx(v.pos.x) - 1.5, mz(v.pos.z) - 1.5, 3, 3)); for (const e of E.enemies) if (e.kind === 'police' && !e.converted) { g.strokeStyle = '#3aa0ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), 4, 0, 7); g.stroke(); } }
  };
  P.focus = new THREE.Vector3(0, 0, 0);
  P.outroDur = 1e9;   // set when the live report ends
  // ------------------------------------------------------------------ the finale: the band's show at the centre of the square (concert.js), then WORLD NEWS live
  const JX = 0, JZ = 17, CROWD_C = [0, 27];
  let POOL = [], POOL_IN = 0, POOL_0 = 0, POOL_AT = 0, BASE_N = 0;
  const heads = () => (BASE_N + POOL_IN) * (isTouch ? 15 : 9);   // the placard speaks for the whole square, not only the people we can draw
  function crowdStep(meter) {   // every 15 seconds: the mood decides who comes, or who goes home
    const r = CONCERT.rank(meter), d = Math.round([10, 5, meter < 33 ? -5 : 0, -10][r] * (isTouch ? 0.62 : 1)), n = Math.max(0, Math.min(POOL.length, POOL_IN + d)), dir = Math.sign(n - POOL_IN); POOL_IN = n;
    POOL.forEach((a, i) => { const on = i < POOL_IN; if (on !== a.inside) { a.inside = on; a.wait = Math.random() * 4; } }); CONCERT.setCrowd(heads(), dir); if (dir > 0) S('crowd_cheer'); else if (dir < 0) S('crowd_boo'); }   // Jacques stands in front of the monument, facing the crowd
  const KINDS = ['trumpet', 'trombone', 'tuba', 'sax', 'clarinet', 'drum', 'bassdrum', 'cymbals'];
  const WHO_INSTR = {trumpet:'trumpet', trombone:'trombone', tuba:'tuba', sax:'sax', clarinet:'clarinet', snare:'drum', bd:'bassdrum', cym:'cymbals'};
  let SH = null;   // the show: musicians, audience, spotlight, TV crew
  P.preloadShow = () => { try { CONCERT.preload(); } catch (e) {} try { E.preloadNpc('npc_maestro_m'); } catch (e) {}
    const q = ['npc_anchor_f'].concat(...['f', 'm'].map(g => CAST[g].filter(k => !LITE[k]).map(k => 'npc_' + k + '_' + g))); let i = 0; const next = () => { if (i >= q.length || !E.phase || E.phase !== P) return; E.preloadNpc(q[i++]); setTimeout(next, 350); }; setTimeout(next, 4000); };   // the whole cast arrives quietly during the mission, so nobody pops in when the show starts
  P.callChar = () => null;   // the video call starts from Jacques where he stands
  P.callRy = null;
  function freeHands(c) {   // a musician puts down the leaflets or the book they were carrying: both hands are for the instrument
    c.wrists.forEach((w, i) => w.children.slice().forEach(o => { if (c.handBase && !c.handBase[i].has(o) && !o.userData.instr && !o.userData.merged) w.remove(o); }));
    if (c.glb) for (const n of ['hand_n', 'hand_p']) { const hb = c.glb.B[n]; if (hb) hb.children.forEach(o => { if (o.userData.heldProp && !o.userData.instr) o.visible = false; }); }
  }
  const PLAY_POSE = {drum:'drum', bassdrum:'drum', tuba:'hold'};   // cymbals and the winds use the general playing pose
  function fitInstr(m) {   // the tuba and the sax hang from the procedural chest, which sits higher than a stylised body's: move them down onto the model's chest
    const c = m.c; if (m.fit || !c.glb || !c.instrG || !c.glb.B) return; m.fit = true;
    if (m.instr !== 'tuba' && m.instr !== 'sax') return; const b = c.glb.B.chest || c.glb.B.spine_02 || c.glb.B.spine; if (!b) return;
    c.root.updateMatrixWorld(true); const v = b.getWorldPosition(new THREE.Vector3()); c.body.worldToLocal(v); c.instrG.position.y = Math.min(c.instrG.position.y, v.y + (m.instr === 'tuba' ? -0.04 : -0.12));
  }
  function newMusician(instr) { const c = makeChar(outfit(pick(['student', 'artist', 'worker', 'uni', 'teacher', 'retiree', 'crowd']))); freeHands(c); makeInstrument(instr, c); scene.add(c.root); return c; }
  function spotlight() {   // a warm light cone and a glowing ring on the ground for whoever is in the duet
    const g = new THREE.Group(), tex = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.7, 'rgba(255,236,190,.35)'); gr.addColorStop(1, 'rgba(255,230,170,.6)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.25, 7, 24, 1, true), new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, opacity:0.32})); cone.position.y = 3.5; g.add(cone);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0xffe08a, transparent:true, opacity:0.55, depthWrite:false, blending:THREE.AdditiveBlending})); ring.position.y = 0.03; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0xfff0c0, transparent:true, opacity:0.18, depthWrite:false, blending:THREE.AdditiveBlending})); disc.position.y = 0.025; g.add(disc);
    g.visible = false; scene.add(g); return g;
  }
  P.outroStart = () => { if (P._doneCard) { P._doneCard.remove(); P._doneCard = null; }
    beacon.style.display = 'none'; P.outroDur = 1e9; P._camT = 0; (E.powers || []).forEach(o => { o.sp.visible = o.ring.visible = false; });   /* no bonus tokens on the stage */
    const pl = E.player, J = pl.c; pl.pos.set(JX, 0, JZ); pl.h = 0; J.root.position.set(JX, 0, JZ); J.root.rotation.set(0, 0, 0);
    const TL = giveTools(J); for (const n in TL) { TL[n].visible = n === 'violin'; if (TL[n].userData.mate) TL[n].userData.mate.visible = n === 'violin'; } if (J.bow) J.bow.visible = false;
    // the band: the eight who joined, anyone missing for a part, and six more who came for the show (second trumpet and horn, bass trombone, second snare and tenors, surdo)
    const mus = band.filter(v => v.c).map(v => ({c:v.c, instr:v.data.instr, v}));
    for (const k of KINDS) if (!mus.some(m => m.instr === k)) mus.push({c:newMusician(k), instr:k, extra:true});
    for (const k of ['trumpet', 'trumpet', 'trombone', 'drum', 'drum', 'bassdrum']) mus.push({c:newMusician(k), instr:k, extra:true});
    // places: winds in a front arc behind Jacques, the drum line in a second arc behind them
    const winds = mus.filter(m => !['drum', 'bassdrum', 'cymbals'].includes(m.instr)), drums = mus.filter(m => ['drum', 'bassdrum', 'cymbals'].includes(m.instr));
    const arc = (list, R, span) => list.forEach((m, i) => { const th = (list.length === 1 ? 0 : (i / (list.length - 1) - 0.5) * span); m.home = new THREE.Vector3(JX + Math.sin(th) * R, 0, JZ - Math.cos(th) * R); m.pos = m.home.clone(); m.h = Math.atan2(CROWD_C[0] - m.home.x, CROWD_C[1] - m.home.z); });
    arc(winds, 3.3, 2.7); arc(drums, 5.6, 2.2);   /* the drum line stays outside the bollards around the steps (r 9.6) */
    mus.forEach(m => { if (!m.extra) freeHands(m.c); m.c.root.position.copy(m.pos); m.c.root.rotation.set(0, m.h, 0); m.c.root.visible = true; if (m.v) { m.v.follow = false; m.v.custom = true; if (m.v.heart) m.v.heart.m.visible = false; } });
    // the audience: rows in front of the band and a half-ring behind it, round the monument. The square is already lively when the show starts.
    // "base" people always stay; the "pool" is counted every 15 seconds of the song: more people come, the same stay, or some leave (crowdStep)
    const lite = isTouch ? 0.62 : 1, FB = Math.round(58 * lite), BB = Math.round(26 * lite), FP = Math.round(44 * lite), BP = Math.round(32 * lite), aud = [];
    // places scattered like a real crowd: people keep their distance, stand closer near the band, gather in small groups; the nearest places are the ones that always stay
    const scatter = (n, at, ok) => { const L = []; for (let k = 0, md = 1.45; L.length < n && k < 9000; k++) { if (k % 1500 === 1499) md *= 0.88; let q; if (L.length > 6 && Math.random() < 0.42) { const o = pick(L), a = Math.random() * 6.283, d = rand(0.95, 1.3); q = new THREE.Vector3(o.x + Math.cos(a) * d, 0, o.z + Math.sin(a) * d); if (ok(q) && !L.some(p => Math.hypot(p.x - q.x, p.z - q.z) < 0.92)) L.push(q); continue; } q = at(); if (ok(q) && !L.some(p => Math.hypot(p.x - q.x, p.z - q.z) < md)) L.push(q); } return L; };
    const front = scatter(FB + FP, () => { const a = rand(-1.12, 1.12), r = 7 + 19 * Math.pow(Math.random(), 1.35); return new THREE.Vector3(JX + Math.sin(a) * r * 1.15, 0, JZ + Math.cos(a) * r * 0.95); }, q => q.z > 23.6 + 0.012 * q.x * q.x * 0.4 && q.z < 40.5 && Math.abs(q.x) < 24).sort((a, b) => Math.hypot(a.x, (a.z - JZ) * 1.1) - Math.hypot(b.x, (b.z - JZ) * 1.1));
    const back = scatter(BB + BP, () => { const a = rand(1.7, Math.PI * 2 - 1.7), r = 7.6 + 21 * Math.pow(Math.random(), 1.2); return new THREE.Vector3(JX + Math.sin(a) * r, 0, JZ + Math.cos(a) * r); }, q => Math.hypot(q.x, q.z) > 10.4 && !(Math.abs(Math.abs(q.x) - 11.7) < 2.7 && q.z > 12.3 && q.z < 17.6) && Math.abs(q.x) < 27 && q.z > -22 && Math.hypot(q.x - JX, q.z - JZ) > 7.4).sort((a, b) => Math.hypot(a.x, a.z - JZ) - Math.hypot(b.x, b.z - JZ));   // clear of the band, the steps, the café and the fountain
    const slots = [].concat(front.slice(0, FB).map(p => [p, 'base']), back.slice(0, BB).map(p => [p, 'base'])); { const f = front.slice(FB), b = back.slice(BB); while (f.length || b.length) { if (f.length) slots.push([f.shift(), 'pool']); if (b.length) slots.push([b.shift(), 'pool']); } }
    const inPool = Math.round((slots.length - FB - back.slice(0, BB).length) * 0.42), nIn = FB + Math.min(BB, back.length) + inPool;   // how many of the pool are there at the start
    const core = [].concat(gathered.filter(v => v.c), E.voters.filter(v => v.c && !band.includes(v) && !gathered.includes(v)), (crowd || []).filter(p => !p.pair).map(p => ({c:p.c, crowdRef:p}))).slice(0, nIn), kinds = ['crowd', 'crowd', 'crowd', 'crowd', 'crowd', 'student', 'retiree', 'teacher', 'uni', 'artist'];
    const crowdOutfit = (i) => { const o = outfit(pick(kinds), Math.random() < 0.5); o.extras = [...(o.extras || [])].filter(e => /glasses|shades|scarf|backpack|hat|cap|headphones/.test(e)); if (i % 9 === 4) o.extras.push('phone'); return o; }; let signs = 0;
    slots.forEach(([tgt, role], i) => { const o = core[i], here = i < nIn, c = o ? o.c : makeChar(crowdOutfit(i)); if (o) freeHands(c); if (!o) scene.add(c.root); const side = tgt.x + rand(-8, 8) >= 0 ? 1 : -1, exit = tgt.z > 20 && i % 3 === 0 ? new THREE.Vector3(tgt.x * 1.5, 0, Z1 + 4) : new THREE.Vector3(side * 62, 0, tgt.z + rand(-6, 6));
      const p0 = !here ? exit.clone() : tgt.clone().add(new THREE.Vector3(rand(-0.8, 0.8), 0, rand(-0.6, 1.2))); c.root.position.copy(p0); if (o && o.crowdRef) o.crowdRef.mode = 'skip'; const v = o && o.data ? o : null; if (v) v.follow = false; aud.push({c, v, tgt, pos:p0, exit, h:Math.atan2(JX - p0.x, JZ - p0.z), role, core:!!o, inside:here, wait:0, act:'cheer', actT:Math.random() * 6, tempo:rand(0.82, 1.2), turn:rand(-0.4, 0.4), film:!o && i % 9 === 4, flag:false, sign:false}); c.root.visible = here;
      const A = aud[aud.length - 1]; if (!o && !A.film) { if (i % 11 === 2) { freeHands(c); giveFlag(c, 'fr'); A.flag = true; } else if (i % 8 === 5 && tgt.z < 34) { freeHands(c); cardboard(c, signs++); A.sign = true; } } });
    POOL = aud.filter(a => a.role === 'pool'); POOL_IN = POOL_0 = inPool; POOL_AT = 0; BASE_N = aud.length - POOL.length;
    E.voters.forEach(v => { v.custom = true; v.wander = false; if (v.heart) v.heart.m.visible = false; }); crowd = (crowd || []).filter(p => p.pair);
    // the big banners come along with the people who carry them: a row behind the crowd, two more on the flanks; the others have gone home, banner and all
    { const AT = [[-11.6, 13.4], [11.8, 13.2], [-5.6, 41.2], [5.8, 41.3], [-15.6, 40.2], [16, 40.1], [-26.5, 27], [26.5, 28]]; BPAIR.forEach((Q, i) => { const q = AT[i]; if (q) { Q.place(q[0], q[1], i < 2 ? -Math.sign(q[0]) * 0.3 : Math.atan2(JX - q[0], JZ - q[1]));   /* the first two stand beside the band and face the square */ } Q.g.visible = Q.a.root.visible = Q.b.root.visible = !!q; }); }
    E.enemies.forEach((e, k) => { e.holder.visible = false; e.el.style.display = 'none'; if (e.kind !== 'police' || !e.converted) e.c.root.visible = false; else { const a = (k % 2 ? 1 : -1) * (0.95 + (k % 4) * 0.08); e.pos.set(JX + Math.sin(a) * 15, 0, JZ + 8 + Math.cos(a) * 9); } e.converted = true; });
    // the TV crew waits off to the side until the live report
    const W = REEL.crew({lamp:0, board:true}), rep = W.rep, cam = W.cam; scene.remove(W.lamp);   /* they belong to the film (keepLod): never cleared out of the picture as passers-by */ rep.root.visible = cam.root.visible = false;
    SH = {mus, aud, J, light:spotlight(), duo:null, rep, cam, phase:'show', liveT:0, firstFrame:true, res:null}; SH.maestro = MAESTRO.make(JX - 3.5, JZ + 0.5); P._sh = SH;   /* for tests */
    const show = () => { SH.phase = 'show'; CONCERT.start({onEnd:(res) => { SH.res = res; SH.phase = 'live'; SH.liveT = 0; startLive(); }, onRetry:() => { POOL_IN = POOL_0; POOL_AT = 0; POOL.forEach((a, i) => { a.inside = i < POOL_IN; a.wait = Math.random() * 1.5; }); CONCERT.setCrowd(heads()); }}); CONCERT.setCrowd(heads()); };
    if (window.CONCERT_FROM !== undefined || E.testRun === 'song') return show();   /* tests of the song go straight to it */
    SH.phase = 'film'; try { CONCERT.preload(); } catch (e) {} try { meeting(show); } catch (err) { console.error(err); SH.film = null; E.state = 'outro'; show(); }
  };
  // ---- "One more song": the film that leads from the mission to the show. The conductor thanks Jacques and proposes one last piece, World News goes live, the square fills up
  function arrive(part, near, far) {   // people come in from the streets around: some are already half-way when the picture cuts to them
    SH.aud.forEach((a, i) => { if (!a.late || (part !== 3 && i % 3 !== part)) return; a.late = false; a.inside = true; a.wait = 0; const k = rand(near, far), L = a.tgt.distanceTo(a.exit), d = Math.min(1, k / Math.max(1, L)); a.pos.lerpVectors(a.tgt, a.exit, d); a.h = Math.atan2(a.tgt.x - a.pos.x, a.tgt.z - a.pos.z); a.c.root.position.copy(a.pos); a.c.root.visible = true; }); }
  function filmStep(dt) {   // band and audience while the film runs
    const B = SH.film; SH.mus.forEach(m => { fitInstr(m); if (!m.c.band && m.c.glb && typeof BAND !== 'undefined') BAND.give(m.c, m.instr); m.c.root.position.copy(m.pos); m.h = turnTo(m.h, Math.atan2(B.look.x - m.pos.x, B.look.z - m.pos.z), dt * 3); m.c.root.rotation.set(0, m.h, 0); m.c.bandPlay = B.play > 0; m.c.bandBeat = (m.c.bandBeat || 0) + dt * 1.8; animChar(m.c, dt, 0, m.c.band ? 'idle' : 'idle'); }); if (B.play > 0) B.play -= dt;
    SH.aud.forEach(a => { if (!a.inside) return; const sp = stepTo(a, a.tgt, dt, 2.1 + (a.tempo - 0.8) * 2); if (!sp) a.h = turnTo(a.h, Math.atan2(JX - a.pos.x, JZ - a.pos.z) + a.turn, dt * 4);
      if ((a.actT -= dt) <= 0) { a.actT = rand(3.5, 9); a.act = B.hush ? (a.flag ? 'flag' : 'idle') : crowdAct(a, B.warm, false); a.turn = rand(-0.4, 0.4); } a.c.root.position.copy(a.pos); a.c.root.rotation.set(0, a.h, 0); if (a.c.root.visible) animChar(a.c, dt * (sp ? 1 : a.tempo), sp, sp ? 'walk' : a.act); });
    E.enemies.forEach(e => { if (e.c.root.visible) { e.c.root.position.copy(e.pos); e.c.root.rotation.y = Math.atan2(JX - e.pos.x, JZ - e.pos.z); animChar(e.c, dt, 0, 'idle'); } }); }
  function meeting(go) {
    const R = k => REEL.T(k), J = SH.J, O = SH.maestro, C = O.c, rep = SH.rep, cm = SH.cam, e = REEL.sm, me = T('paris.hero'), ma = R('par_mae'), cr = T('concert.reporter'), pl = E.player, conduct = C.movePool, at = (x, y, z, lx, ly, lz) => { camera.position.set(x, y, z); camera.lookAt(lx, ly, lz); };
    const MP = new THREE.Vector3(JX - 0.98, 0, JZ + 0.98), W0 = new THREE.Vector3(JX - 7.6, 0, JZ + 3.3), mp = W0.clone(), band = {x:JX, z:JZ - 3.6}, B = SH.film = {look:{x:JX - 2, z:JZ + 3}, play:0, warm:false, walk:false, stand:false, jt:null, mt:null};
    let mh = Math.atan2(MP.x - W0.x, MP.z - W0.z), jh = 0; C.movePool = (window.LEADS && LEADS.npc_maestro_m) || null; C.mv = null; O.bat.visible = false; const turnJ = (x, z) => { B.jt = Math.atan2(x - JX, z - JZ); }, turnM = (x, z) => { B.mt = Math.atan2(x - MP.x, z - MP.z); };
    // over the shoulder of a, towards b: side to the left or right, how far behind, how close
    const over = (a, b, sd, bk, y, ty) => { const dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; at(a.x - ux * bk - uz * sd, y, a.z - uz * bk + ux * sd, b.x - uz * 0.06 * Math.sign(sd), ty, b.z + ux * 0.06 * Math.sign(sd)); }, JP = {x:JX, z:JZ};
    const face2 = () => { B.walk = false; mp.copy(MP); turnJ(MP.x, MP.z); turnM(JX, JZ); jh = B.jt; mh = B.mt; }, crew = live => { REEL.put(rep, 12.6, 0, 18.9, live ? 1.65 : -0.35); REEL.put(cm, live ? 16.9 : 12.0, 0, live ? 18.4 : 20.6, live ? -1.45 : 2.55); };
    SH.aud.forEach(a => { if (!a.core && a.inside) { a.late = true; a.inside = false; a.pos.copy(a.exit); a.c.root.visible = false; } }); crew(false);
    const LISTEN = {idle:['still', 'stand', 'clasp', 'crossed', 'watch', 'still']}, mp0 = SH.aud.map(a => a.c.movePool), hush = on => { B.hush = on; B.warm = !on; SH.aud.forEach((a, i) => { a.c.movePool = on ? LISTEN : mp0[i]; a.actT = Math.random() * 0.9; if (on && a.c.mv && !a.flag) a.c.mv.t = 1e9; }); };   /* the square falls silent and listens */
    const clap = v => { const x = M.ctx; if (!x || M.muted || !M.fxOn) return; const n = x.createBufferSource(), b = x.createBuffer(1, x.sampleRate * 0.09, x.sampleRate), d = b.getChannelData(0), f = x.createBiquadFilter(), g = x.createGain(); for (let q = 0; q < d.length; q++) d[q] = (Math.random() * 2 - 1) * Math.exp(-q / (x.sampleRate * 0.011)); n.buffer = b; f.type = 'bandpass'; f.frequency.value = 1250 + Math.random() * 250; f.Q.value = 0.9; g.gain.value = v; n.connect(f); f.connect(g); g.connect((typeof SFX !== 'undefined' && SFX.out) || M.fx); n.start(); };   /* one pair of hands in a silent square */
    const still = () => { B.look = {x:mp.x, z:mp.z}; }, jac = (o) => { B.violin = !!o; };
    const L = [
      // Jacques plays the last phrase of the day by himself
      {d:5.4, f:44, on() { M.level(0.0001, 0.8); jac(1); jh = 0; B.jt = 0; B.look = {x:JX, z:JZ + 1}; B.solo = CONCERT.solo(40, 4.75) || (S('tool_violin'), null); }, cam:u => at(8.8 - 4.6 * e(u), 5.6 - 3.3 * e(u), 31 - 7.0 * e(u), -0.4 + 0.4 * e(u), 2.3 - 0.8 * e(u), 15.5 + 1.2 * e(u))},
      {d:2.7, f:30, on() { jac(1); B.low = 0.5; E.focusC = J; }, cam:u => at(0.75, 1.5, JZ + 1.95 - 0.12 * u, 0.02, 1.46, JZ)},
      // one person claps
      {d:3.0, f:34, on() { jac(0); if (B.solo) B.solo.stop(); mp.copy(W0); mh = Math.atan2(JX - W0.x, JZ - W0.z); turnJ(W0.x, W0.z); E.focusC = C; MOVES.play(C, 'clapSoft', 3.2); B.cl = 0; still(); }, tick(dt, t) { if (t > B.cl * 0.435 + 0.22 && B.cl < 7) { clap(0.5); B.cl++; } }, cam:u => { const dx = Math.sin(mh), dz = Math.cos(mh); at(mp.x + dx * (2.5 - 0.3 * u) + dz * 0.55, 1.52, mp.z + dz * (2.5 - 0.3 * u) - dx * 0.55, mp.x, 1.40, mp.z); }},
      {s:R('par1'), who:ma, c:C, d:3.9, f:42, on() { B.walk = true; C.mvForce = null; mp.copy(W0); mh = Math.atan2(MP.x - W0.x, MP.z - W0.z); turnJ(W0.x, W0.z); jh = B.jt; M.level(0.34, 2.5); }, cam:u => over(JP, mp, 0.78, 1.25 - 0.1 * u, 1.62, 1.34)},
      {s:R('par2'), who:ma, c:C, f:40, on() { face2(); C.mv = null; still(); }, cam:u => at(1.75 - 0.3 * e(u), 1.5, JZ + 2.75 - 0.3 * e(u), -0.52, 1.24, JZ + 0.46)},
      {s:R('par3'), who:me, c:J, f:34, on() { face2(); }, cam:u => over(MP, JP, -0.52, 0.72 - 0.14 * e(u), 1.6, 1.45)},
      {s:R('par4'), who:ma, c:C, f:32, on() { face2(); C.mood = null; }, cam:u => over(JP, MP, 0.56, 0.66 - 0.3 * e(u), 1.57, 1.48)},
      {s:R('par5'), who:ma, c:C, f:40, on() { face2(); B.warm = false; }, cam:u => { const a = 0.35 + 0.75 * u; at(-0.5 + Math.sin(a) * 2.5, 1.45, JZ + 0.5 + Math.cos(a) * 2.5, -0.62, 1.32, JZ + 0.62); }},
      {s:R('par6'), who:ma, c:C, f:44, on() { face2(); turnM(band.x, band.z); turnJ(MP.x - 0.3, MP.z - 0.6); still(); }, cam:u => at(1.9 - 0.7 * e(u), 1.72, 13.3 + 0.2 * e(u), -0.62, 1.32, JZ + 0.6)},
      {s:R('par7'), who:me, c:J, f:32, on() { face2(); }, cam:u => over(MP, JP, -0.6, 0.5 - 0.12 * e(u), 1.57, 1.47)},
      {s:R('par8'), who:ma, c:C, f:34, on() { face2(); M.level(0.5, 2); }, cam:u => over(JP, MP, 0.34, -0.16 - 0.14 * e(u), 1.52, 1.47)},
      {s:R('par9'), who:me, c:J, d:3.0, f:36, on() { turnJ(band.x + 0.4, band.z); B.look = {x:JX, z:JZ}; }, cam:u => at(0.95 - 0.2 * u, 1.55, JZ - 2.0 + 0.15 * u, -0.06, 1.42, JZ)},
      {s:R('par10'), who:R('par_band'), c:SH.mus[0].c, d:3.6, f:60, on() { B.play = 3.4; SH.mus.forEach((m, i) => { if (i) setTimeout(() => E.say(m.c, 2.2), i * 60); }); S('band_join', {vol:0.9}); S('crowd_cheer', {vol:0.7, delay:0.3}); B.warm = true; SH.aud.forEach(a => { a.actT = Math.random() * 0.8; }); }, cam:u => at(-1.9 + 3.0 * u, 1.6, JZ - 0.95, -0.7 + 1.3 * u, 1.35, JZ - 4.2)},
      // from across the square, World News sees it
      {d:2.5, f:30, on() { crew(false); rep.root.rotation.y = -1.45; E.focusC = rep; arrive(0, 14, 34); }, cam:u => at(16.6 - 0.35 * e(u), 1.78, 20.6, 1.5, 1.05, 17.2)},
      {s:R('par11'), who:cr, c:rep, f:34, on() { crew(false); rep.root.rotation.y = -1.25; REEL.put(cm, 13.9, 0, 20.3, -1.9); E.focusC = rep; }, cam:u => at(10.55 + 0.2 * e(u), 1.55, 18.75, 12.72, 1.42, 19.0)},
      {live:1, place:'Place de la République', head:R('par_head'), s:R('par12'), who:cr, c:rep, f:42, on() { crew(true); E.focusC = rep; hush(true); M.level(0.3, 2); }, cam:u => { const t = u * 6, sx = 0.02 * Math.sin(t * 1.7), D = 1.85 + 0.45 * e(u); at(12.6 + D, 1.55 + 0.012 * Math.sin(t * 2.3), 18.75 - 0.1 * D + sx, 8.6, 1.36, 20.0 + sx); }},
      {s:R('par13'), who:cr, c:rep, d:6.8, f:50, on() { E.focusC = null; hush(false); arrive(3, 3, 20); M.level(0.6, 2.5); B.look = {x:JX, z:27}; B.stand = true; C.movePool = conduct; C.mv = null; turnJ(JX, 27); jh = 0; }, cam:u => at(9 - 7.5 * e(u), 3.0 + 6.6 * e(u), 32.5 + 4.5 * e(u), -1 + e(u), 1.8 + 0.4 * e(u), 19 - 2 * e(u))},
      // the last words, then nothing but a breath
      {live:0, s:R('par14'), who:ma, c:C, f:34, on() { E.focusC = C; B.stand = true; O.show = 1; B.fx = -1.1; B.fz = 13.6; B.look = {x:O.x, z:O.z}; turnJ(O.x, O.z); jh = B.jt; hush(true); M.level(0.12, 2.5); }, cam:u => at(-1.5 - 0.25 * e(u), 1.62, 14.7 + 0.45 * e(u), -3.42, 1.74, O.z)},
      {d:2.4, f:34, on() { E.focusC = J; jac(1); E.react(J, 'proud', 0.1); M.level(0.0001, 1.2); }, cam:u => at(-1.05 + 0.1 * u, 1.5, JZ + 1.9 - 0.12 * u, 0.03, 1.40, JZ)},
      {s:R('par15'), who:ma, c:C, d:3.8, f:46, on() { E.focusC = C; O.show = 2; B.fx = undefined; B.look = {x:O.x, z:O.z}; }, cam:u => at(-5.6 + 0.5 * u, 1.1 + 0.25 * e(u), JZ + 3.4 - 0.4 * e(u), -2.0, 1.85, JZ - 1.4)},
      {d:2.3, f:50, on() { E.focusC = null; O.show = 0; B.beat = 0; B.look = {x:JX, z:27}; turnJ(JX, 27); }, cam:u => at(1.5 - 1.5 * u, 3.4 + 0.8 * e(u), JZ + 9.5 + 1.5 * e(u), 0, 1.9, JZ - 2.5)}];
    const jp0 = J.movePool; J.movePool = {lead:1, idle:['still', 'stand'], talk:['explain1', 'heartHand', 'present', 'explain1'], engage:['explain1'], greet:['wave'], proud:['still'], cheer:['fist']};   /* the violin stays in his other hand */
    REEL.play(L, {esc:1, ac:'#8fd0ff', kicker:R('par_k'), title:R('par_t'), tick(dt) {
      filmStep(dt); if (B.jt !== null) jh = turnTo(jh, B.jt, dt * 4); pl.h = jh; pl.pos.set(JX, 0, JZ); J.root.position.set(JX, 0, JZ); J.root.rotation.set(0, jh, 0); if (B.low > 0 && (B.low -= dt) <= 0) B.violin = false; animChar(J, dt, 0, B.violin ? 'violin' : 'idle');
      if (B.stand) { if (B.beat !== undefined) B.beat += dt * CONCERT.BPM / 60; O.step(dt, B.beat, 'intro', B.fx === undefined ? tmpV3.set(JX + 1.6, 0, JZ - 2.4) : tmpV3.set(B.fx, 0, B.fz), 0.6, false); }
      else { let sp = 0; if (B.walk) { const d = mp.distanceTo(MP); if (d > 0.06) { sp = 1.55; mp.addScaledVector(tmpV3.copy(MP).sub(mp).normalize(), Math.min(d, sp * dt)); } } else if (B.mt !== null) mh = turnTo(mh, B.mt, dt * 4); C.root.position.copy(mp); C.root.rotation.set(0, mh, 0); animChar(C, dt, sp, sp ? 'walk' : 'idle'); O.bat.visible = false; }
      animChar(rep, dt, 0, 'idle'); animChar(cm, dt, 0, 'film'); },
      end() { if (B.solo) B.solo.stop(); C.movePool = conduct; C.mv = null; O.show = 0; hush(false); J.movePool = jp0; SH.film = null; E.focusC = null; arrive(3, 4, 30); rep.root.visible = cm.root.visible = false; SH.aud.forEach(a => { if (!a.core && a.role === 'pool' && a.inside && a.pos.distanceTo(a.tgt) > 3) a.wait = 0; }); }}, () => { E.state = 'outro'; E.outroT = 0; go(); }); }
  function crowdAct(a, warm, hot) {   // what someone in the crowd does for the next few seconds
    const r = Math.random(); if (a.flag) return warm ? 'flag' : 'idle'; if (a.film) return r < 0.75 ? 'film' : warm ? 'cheer' : 'phone'; if (a.sign) return warm && r < 0.12 ? 'cheer' : 'idle';
    if (!warm) return r < 0.55 ? 'idle' : r < 0.8 ? 'talk' : 'phone'; return r < (hot ? 0.62 : 0.4) ? 'cheer' : r < (hot ? 0.8 : 0.58) ? 'greet' : r < 0.84 ? 'idle' : 'talk'; }
  const instrOf = (who) => WHO_INSTR[who];
  const tmpV3 = new THREE.Vector3(), cl01 = v => Math.max(0, Math.min(1, v));
  function playing(m, sec) {   // which musicians play in this part of the song
    if (!sec) return false; const drum = ['drum', 'bassdrum', 'cymbals'].includes(m.instr);
    if (['listen', 'tutti', 'build', 'tag'].includes(sec.kind)) return true;
    if (sec.kind === 'intro') return drum;
    if (sec.kind === 'call' || sec.kind === 'answer') { if (drum || m.instr === 'tuba') return true; if (sec.who === 'band') return sec.kind === 'call'; return sec.kind === 'call' && m.instr === instrOf(sec.who); }
    return false;
  }
  function stepTo(o, tgt, dt, v) { const dx = tgt.x - o.pos.x, dz = tgt.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 0.15) return 0; const s = Math.min(d, v * dt); o.pos.x += dx / d * s; o.pos.z += dz / d * s; o.h = turnTo(o.h || 0, Math.atan2(dx, dz), dt * 6); return v; }
  function startLive() {   // WORLD NEWS goes live from the square
    CONCERT.liveCss(); const R = SH.res || {};
    try { CONCERT.encore(86 * CONCERT.BAR, 22); } catch (e) {}
    if (!SH.wild) S('crowd_cheer'); SH.rep.root.visible = SH.cam.root.visible = true; E.focusC = SH.rep;
    SH.rep.root.position.set(12.6, 0, 18.9); SH.rep.root.rotation.set(0, 1.65, 0); SH.cam.root.position.set(16.9, 0, 18.4); SH.cam.root.rotation.set(0, -1.45, 0);   /* the crew stands in the gap between the band and the crowd: both are in the shot */
  }
  function liveOverlay() {
    const o = document.createElement('div'); o.id = 'cLive'; const tick = T('concert.ticker').join('   •   ');
    o.innerHTML = `<div class="bars" style="top:0"></div><div class="bars" style="bottom:0"></div><div class="logo"><b>WORLD</b><span>NEWS</span></div><div class="live"><i></i>${esc(T('concert.live'))}</div><div class="rec">PARIS · <span class="tc">00:00:00</span></div>
      <div class="lt"><div class="nm">${esc(T('concert.reporter'))}<small>${esc(T('concert.reporterRole'))}</small></div><div class="hl">${esc(T('concert.headline'))}</div><div class="say"></div></div>
      <div class="tick"><b>${esc(T('concert.place'))}</b><span>${esc(tick)}</span></div>`;
    document.body.appendChild(o); return o;
  }
  const showClock = () => CONCERT.active || CONCERT.encoreOn() ? CONCERT.songTime() * CONCERT.BPM / 60 : null;
  // ---- the finale of a good show ("great" or "good"): the band goes on with the refrain and the whole square dances, jumps and cheers as at a big concert
  const PCOL = [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135), new THREE.Color(0xffd400)], FWC = [[0xffd27a, 0xffffff], [0x6fb0ff, 0xffffff], [0xff5a6e, 0xffd400], [0x9affc0, 0xffffff]].map(l => l.map(h => new THREE.Color(h)));
  const WILD = {roar:{dance:['jumpV', 'fist', 'yes', 'hinchada2', 'jumpV', 'waveBig', 'clapUp']}, jump:{dance:['hinchada', 'hinchada2', 'hinchada', 'jumpV', 'clapUp']}, dance:{dance:['disco', 'twist', 'groove', 'snapStep', 'cancan', 'spinJoy', 'manif', 'clapUp', 'hinchada']}};
  const partying = () => !!(SH && (SH.wild || CONCERT.party));
  function partyBody(a, i, bars) {   // what this person does now: everybody jumps at first and at the head of each refrain, then half the square dances
    const k = bars < 2 ? 'roar' : ((bars - 2) % 8 < 2 || i % 5 < 2) ? 'jump' : 'dance'; if (a.wk === k) return; a.wk = k; a.c.movePool = WILD[k]; a.c.mvLast = null; if (a.c.mv && !a.flag && !a.film) a.c.mv.dur = Math.min(a.c.mv.dur, a.c.mv.t + Math.random() * 0.7);
    a.act = a.flag ? 'flag' : a.film ? (i % 2 ? 'film' : 'dance') : a.sign ? 'cheer' : 'dance'; a.turn = rand(-0.5, 0.5); a.actT = 1e9; }
  function partyShow(dt) {   // paper cannons on both sides of the band at each pair of bars, fireworks over the monument
    const Q = SH.pq || (SH.pq = {n:-1, fw:0, cn:0}), b = Math.floor((CONCERT.songTime() / CONCERT.BAR - 96.3) / 2);
    if (b !== Q.n) { Q.n = b; Q.cn = 0.7; } if (Q.cn > 0) { Q.cn -= dt; for (const x of [-7.5, 7.5]) if (Math.hypot(camera.position.x - x, camera.position.z - 21.5) > 5) for (let k = 0; k < 2; k++) burst(E.confetti, x + rand(-0.5, 0.5) - x * (0.7 - Q.cn) * 0.35, 1.6 + (0.7 - Q.cn) * 9, 20.6 + (0.7 - Q.cn) * 6 + rand(-0.6, 0.6), 9, 3.4, PCOL); }
    if ((Q.fw -= dt) <= 0) { Q.fw = rand(0.45, 1.05); burst(E.fw, rand(-26, 26), rand(26, 42), rand(-46, -22), 110, 11, pick(FWC)); } }
  const PSHOT = [   // [bars, how the camera moves (u: 0 to 1 over the shot)]
    [2.4, (u, A, L) => { A.set(JX + 2.3 - 0.5 * u, 1.95 + 0.5 * u, JZ - 1.7 + 0.2 * u); L.set(JX - 0.6, 1.35, 27); }],                    // over Jacques' shoulder: the square explodes
    [2, (u, A, L) => { A.set(JX - 5.2 + 2.6 * u, 1.25 + 0.3 * u, JZ + 5.6 - 0.6 * u); L.set(JX + 0.4, 1.75, JZ - 2.6); }],                  // the drums build up, seen from the front row
    [2, (u, A, L) => { A.set(JX - 7.5 + 5 * u, 2.0, 19.0); L.set(JX - 1.5 + 5 * u, 1.45, 27); }],                                              // along the front row, all in the air
    [2, (u, A, L) => { const a = -0.5 + 0.9 * u; A.set(JX + Math.sin(a) * 4.6, 1.5 + 0.5 * u, JZ + Math.cos(a) * 4.2); L.set(JX, 1.4, JZ - 0.6); }],   // round Jacques, the band and the conductor behind him
    [3.2, (u, A, L) => { const e = u * u * (3 - 2 * u); A.set(JX + 8 - 6 * e, 3 + 9.5 * e, 32.5 + 4.5 * e); L.set(JX - 1 + e, 2.2 + 0.8 * e, JZ + 2 - 3 * e); }]];   // up over the heads: the whole square, fireworks over the Republic
  function partyCam(camAt, look) { const x = Math.max(0, CONCERT.songTime() / CONCERT.BAR - 96.2); let a = 0, i = 0; while (i < PSHOT.length - 1 && x >= a + PSHOT[i][0]) a += PSHOT[i++][0]; if (SH.pshot !== i) { SH.pshot = i; SH.camInit = false; } PSHOT[i][1](Math.min(1, (x - a) / PSHOT[i][0]), camAt, look); }
  P.outroUpdate = (dt, t) => {
    MOVES.clock = showClock; if (SH && SH.J && !SH.J.movePool) SH.J.movePool = {idle:['bandGroove', 'bandStep', 'bandLift']};   // the square moves to the music that is playing; Jules keeps the beat while he waits
    if (!SH || SH.phase === 'film') return;
    if (SH.firstFrame) { SH.firstFrame = false; try { M.stop(); } catch (e) {} }
    const st = CONCERT.active ? CONCERT.update(dt) : null; if (st && st.paused) return;   // paused: the square holds still
    const ts = CONCERT.active && st && st.started ? CONCERT.songTime() : -1, sec = ts >= 0 ? CONCERT.section(ts) : null;
    const meter = st ? st.meter : 70, J = SH.J, pl = E.player;
    if (ts > 88.8 * CONCERT.BAR && !SH.shot) { SH.shot = true; E.wantShot = true; }   /* the newspaper photo: the crane shot over the final refrain, Jacques and the whole band */
    // the duet partner steps forward next to Jacques, in the spotlight
    let duo = null; if (sec && (sec.kind === 'call' || sec.kind === 'answer') && sec.who !== 'band') { const ins = sec.who === 'all' ? 'drum' : instrOf(sec.who); duo = SH.mus.find(m => m.instr === ins && !m.extra) || SH.mus.find(m => m.instr === ins); }
    const beat = ts >= 0 ? ts * CONCERT.BPM / 60 : undefined, enc = CONCERT.encoreOn(), party = CONCERT.party, liveB = SH.phase === 'live' || (enc && ts > 97.9 * CONCERT.BAR), ebeat = showClock();   /* liveB: the band plays its encore */
    if (party) { SH.wild = true; duo = null; } if (SH.phase === 'live') CONCERT.encoreTick();
    SH.mus.forEach(m => { fitInstr(m); if (!m.c.band && m.c.glb && typeof BAND !== 'undefined') BAND.give(m.c, m.instr); const tgt = m === duo ? new THREE.Vector3(JX + (m.home.x >= 0 ? 1.7 : -1.7), 0, JZ - 0.5) : m.home; const sp = stepTo(m, tgt, dt, 3.2);
      if (!sp) m.h = turnTo(m.h, m === duo ? Math.atan2(JX - m.pos.x, JZ + 1.2 - m.pos.z) : Math.atan2(CROWD_C[0] - m.pos.x, CROWD_C[1] - m.pos.z), dt * 4);
      m.c.root.position.copy(m.pos); m.c.root.rotation.set(0, m.h, 0); const on = liveB || playing(m, sec); m.c.bandPlay = on; m.c.bandBeat = SH.phase === 'live' && !enc ? (m.c.bandBeat || 0) + dt * CONCERT.BPM / 60 : enc ? ebeat : beat;
      animChar(m.c, dt, sp, sp ? 'walk' : m.c.band ? 'idle' : on ? PLAY_POSE[m.instr] || 'play' : 'idle'); });
    // the young conductor: he faces the band, turns to whoever plays the duet, and beats the score that is heard
    { const mb = enc ? ebeat : SH.phase === 'live' ? (SH.mBeat = (SH.mBeat || 0) + dt * CONCERT.BPM / 60) : st && st.tut ? undefined : beat; SH.maestro.step(dt, mb, liveB && enc ? 'tutti' : sec ? sec.kind : 'intro', duo ? duo.pos : tmpV3.set(JX + 1.6, 0, JZ - 2.4), cl01(meter / 100), SH.phase === 'live'); }
    SH.light.visible = !!duo; if (duo) { SH.light.position.set(duo.pos.x, 0, duo.pos.z); SH.light.children[1].material.opacity = 0.45 + 0.15 * Math.sin(E.outroT * 6); }
    const jPlay = liveB || (sec && (sec.kind === 'answer' || sec.kind === 'tutti' || sec.kind === 'tag'));
    pl.h = turnTo(pl.h || 0, duo ? Math.atan2(duo.pos.x - JX, duo.pos.z - JZ) * 0.35 : 0, dt * 4); J.root.position.set(JX, 0, JZ); J.root.rotation.set(0, pl.h, 0); pl.pos.set(JX, 0, JZ);
    animChar(J, dt, 0, jPlay ? 'violin' : 'idle');
    // the audience: as the square warms up more people come in, as it cools down they leave
    if (ts >= 0 && !st.tut) { const k = Math.floor(ts / 15); if (k > POOL_AT) { POOL_AT = k; crowdStep(meter); } else if (k < POOL_AT) POOL_AT = k; }   // (after a retry the clock goes back)
    if (party && !SH.surge) { SH.surge = true; SH.aud.forEach(a => { if (a.tgt.z > 23 && Math.abs(a.tgt.x) < 25) a.tgt = new THREE.Vector3(a.tgt.x * 0.8, 0, 22.3 + (a.tgt.z - 23.4) * 0.72); }); }   /* they run up to the band and stand closer together */
    if ((SH.phase === 'live' || party) && !SH.full) { SH.full = true; POOL_IN = Math.max(POOL_IN, Math.round(POOL.length * (party ? 1 : 0.85))); POOL.forEach((a, i) => { a.inside = i < POOL_IN; a.wait = a.c.root.visible ? 0 : Math.random() * 2; }); }
    const pbars = SH.wild ? Math.max(0, (enc || CONCERT.active ? CONCERT.songTime() / CONCERT.BAR : 99 + SH.liveT / CONCERT.BAR) - 96) : 0; if (party) partyShow(dt);
    SH.aud.forEach((a, ai) => { if (SH.wild) partyBody(a, ai, pbars); if (a.wait > 0) { a.wait -= dt; if (!a.c.root.visible) return; } const tgt = a.inside === (a.wait > 0) ? a.exit : a.tgt; if (a.inside) a.c.root.visible = true; const sp = stepTo(a, tgt, dt, a.inside ? 3.4 : 2.4);
      if (!a.inside && !sp && !(a.wait > 0)) a.c.root.visible = false;
      if (!sp && a.inside) a.h = turnTo(a.h, Math.atan2(JX - a.pos.x, JZ - a.pos.z) + a.turn, dt * 4);
      if ((a.actT -= dt * (0.6 + a.tempo * 0.4)) <= 0) { a.actT = rand(3.5, 11); a.act = crowdAct(a, meter > 45 || SH.phase === 'live', meter > 72); a.turn = rand(-0.4, 0.4); if (a.act === 'talk') a.turn += pick([-0.9, 0.9]); }
      a.c.root.position.copy(a.pos); a.c.root.rotation.set(0, a.h, 0); if (a.c.root.visible) animChar(a.c, dt * (sp ? 1 : a.tempo), sp, sp ? 'walk' : a.act); });
    E.enemies.forEach(e => { if (e.c.root.visible) { e.c.root.position.copy(e.pos); e.c.root.rotation.y = Math.atan2(JX - e.pos.x, JZ - e.pos.z); animChar(e.c, dt, 0, meter > 45 ? 'cheer' : 'idle'); } });
    if (meter > 70 && Math.random() < dt * 0.8) burst(E.confetti, rand(-10, 10), rand(6, 10), rand(16, 30), 30, 3, [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135)]);
    // the camera: wide while the band plays together, a two-shot for each duet, low on the drum line
    const camAt = tmpV, look = tmpV2; let k = 2.2; if (party) k = 9;
    if (SH.phase === 'live') liveUpdate(dt, camAt, look);
    else if (party) partyCam(camAt, look);
    else if (!sec || sec.kind === 'intro') { const a = 0.25 * Math.sin(E.outroT * 0.12); camAt.set(JX + Math.sin(a) * 11.5, 4.2 + 1.0 * Math.min(1, E.outroT / 8), JZ + Math.cos(a) * 11.5); look.set(JX, 1.9, JZ - 3); k = 1.2; }
    else if (duo) { const mx = (duo.pos.x + JX) / 2, mz = (duo.pos.z + JZ) / 2, side = duo.pos.x >= JX ? -1 : 1; camAt.set(mx + side * 2.6, 1.75, mz + 5.6); look.set(mx, 1.45, mz); k = 3; }
    else if (sec.who === 'band' && sec.kind !== 'tutti') { camAt.set(JX + 7 * Math.sin(E.outroT * 0.2), 3.8, JZ + 9); look.set(JX, 1.8, JZ - 2.5); }
    else if (sec.kind === 'build' || (sec.who === 'final')) { const f = Math.min(1, (ts - sec.t) / 12); camAt.set(JX + 4 - 8 * f, 3 + 9 * f, JZ + 10 + 10 * f); look.set(JX, 1.8 + 1.5 * f, JZ - 2); k = 1.5; }
    else { const a = E.outroT * 0.07; camAt.set(JX + Math.sin(a) * 13, 4.2, JZ + 6 + Math.cos(a) * 7); look.set(JX, 2, JZ - 2); k = 1.6; }
    const cut = SH.lastKey !== (sec ? sec.t : -1) && (duo || (SH.lastDuo && !duo)); SH.lastKey = sec ? sec.t : -1; SH.lastDuo = duo;
    if (cut || !SH.camInit) { camera.position.copy(camAt); SH.camInit = true; P._look = look.clone(); }
    else camera.position.lerp(camAt, 1 - Math.exp(-dt * k));
    P._look = P._look || look.clone(); P._look.lerp(look, 1 - Math.exp(-dt * k * 1.4)); camera.lookAt(P._look);
  };
  const liveEnd = wait => { if (SH.endT) return; SH.endT = true; E.focusC = null; CONCERT.fadeOut(1.6); CONCERT.restoreHud(); const o = SH.ovl; if (o) setTimeout(() => o.remove(), wait * 900); P.outroDur = E.outroT + wait; if (!SH.shot) E.wantShot = true; };
  // js/skip.js: the show itself is played, not watched; the party after it and the live report are films
  P.filmNow = () => !SH ? null : CONCERT.party && CONCERT.partyOn() ? {key:'party', t:CONCERT.partyOn(), go:CONCERT.endParty} : SH.phase === 'live' && !SH.endT ? {key:'live', t:SH.liveT, go() { liveEnd(0.1); }} : null;
  function liveUpdate(dt, camAt, look) {
    SH.liveT += dt; const t = SH.liveT, rep = SH.rep, cam = SH.cam;
    animChar(rep, dt, 0, t > 2.2 && !SH.endT ? 'talk' : 'idle'); animChar(cam, dt, 0, 'film');
    if (t < 2.4) { camAt.set(23, 3.6, 13.5); look.set(8, 1.5, 21); }   // establishing: the cameraman films the reporter, the band and the crowd behind her
    else {   // the broadcast itself: the TV camera's view, handheld
      if (!SH.ovl) { SH.ovl = liveOverlay(); SH.lines = T('concert.report'); SH.li = -1; SH.camInit = false; CONCERT.duck(0.42, 1.2); }   /* the party goes on behind her, softer while she speaks */
      const sx = 0.03 * Math.sin(t * 1.7) + 0.015 * Math.sin(t * 4.3), sy = 0.02 * Math.sin(t * 2.3);
      { const z = 1 - Math.min(1, (t - 2.4) / 14), D = 2.05 + 0.5 * (1 - z); camAt.set(12.6 + D + sx * 0.4, 1.56 + sy, 18.75 - 0.1 * D + sx); look.set(12.6 - 4 + sx * 0.4, 1.4 + sy - 0.12 * z, 20.15 + sx); }   // close enough to see her speak, easing back to let the square in
      const tc = SH.ovl.querySelector('.tc'); const sec = Math.floor(t); tc.textContent = '20:4' + Math.floor(sec / 10) % 10 + ':' + String(sec % 60).padStart(2, '0');
      const li = Math.min(SH.lines.length - 1, Math.floor((t - 2.4) / 4.8));
      if (li !== SH.li) { SH.li = li; SH.typed = 0; E.say(rep, SH.lines[li], 4.5); }
      const txt = SH.lines[li]; SH.typed = Math.min(txt.length, SH.typed + dt * 34); SH.ovl.querySelector('.say').textContent = txt.slice(0, Math.floor(SH.typed));
      if (Math.random() < dt * 2) burst(E.confetti, rand(0, 12), rand(5, 9), rand(14, 22), 26, 3, [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135)]);
      if (t > 2.4 + SH.lines.length * 4.8 + 1.2) liveEnd(1.0);
    }
  }
  P.news = () => ({kicker:T('paris.news.kicker'), title:T('paris.news.title'), line:T('paris.news.line'), photo:E.shot, caption:T('paris.news.photo'),
    bars:[[T('paris.news.a'), 53.9, 'linear-gradient(90deg,#0055a4,#7ab0ff)', T('paris.news.won')], [T('paris.news.b'), 46.1, '#555']]});
  return P;
})());
