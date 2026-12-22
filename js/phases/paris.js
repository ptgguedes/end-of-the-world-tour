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
      const aw = BOX(5.2, 0.08, 1.7, sx, 3.9, F + o * 1.05, toon(c, {roughness:0.85})); aw.rotation.x = o * 0.32;
      for (let k = -2.4; k <= 2.4; k += 0.4) IA('scallop', CG.cyl, toon(0xffffff, {roughness:0.85}), sx + k, 3.6, F + o * 1.85, 0.2, 0.04, 0.2, 0, c);
      IA('lantern', CG.box, toon(0x1a1a1a, {metalness:0.5}), sx - 2.75, 3.1, F + o * 0.55, 0.12, 0.3, 0.12); }
    { const xs = [-w / 2, w / 2]; holes.forEach(q => xs.push(q[0], q[1])); xs.sort((a, b) => a - b);   // the wall layer of the base, piers and lintels, and its returns at the ends of the block
      for (let k = 0; k < xs.length - 1; k++) { const a = xs[k], b = xs[k + 1], m = (a + b) / 2; if (b - a < 0.005) continue; const q = holes.find(q => m > q[0] && m < q[1]);
        if (!q) IA('base', CG.box, rust, m, 2.25, F - o * PFT / 2, b - a, 4.5, PFT, ry); else IA('baseL', CG.box, rustL, m, POT + (4.5 - POT) / 2, F - o * PFT / 2, b - a, 4.5 - POT, PFT, ry); }
      for (const sgn of [-1, 1]) IA('base', CG.box, rust, sgn * (w / 2 - 0.06), 2.25, F - o * (PSD + PFT) / 2, 0.12, 4.5, PSD - PFT, ry); }
    bake(SGp);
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
  const br = () => toon(0x7d775c, {metalness:0.35, roughness:0.42});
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
    // ---- the bronzes. Figures are posed characters cast in bronze; their drapery, attributes and the lion are sculpted as distance fields (sdfMesh) with patina in the hollows
    const bz = stdMat({color:0xffffff, vertexColors:true, metalness:0.35, roughness:0.42}), gild = toon(0xc8a040, {metalness:0.85, roughness:0.28});
    const cast = (key, f, mn, mx, step, parent, x = 0, y = 0, z = 0, ry = 0) => { const m = new THREE.Mesh(sdfCached('paris.' + key, f, mn, mx, step, bronzeTone), bz); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };
    const { sph, ell, cap, box, u, sub } = SDF;
    const fold = (x, y, z, a, f2) => a * Math.sin(x * f2 + Math.sin(y * 3.1 + z * 2) * 1.4);   // hanging folds: mostly vertical ridges, wandering a little
    const sculpt = (c, P) => { c.pose = P; for (let i = 0; i < 40; i++) animChar(c, 0.05, 0, 'pose'); };
    // Marianne, 2.6x: standing, the olive branch raised in her right hand, the tablet of the Rights of Man against her left hip, a long peplos to her feet
    statue = bronzeChar({female:true, style:'bun', bottom:'dress', longDress:true, top:0, legs:0, hair:0}, 2.6);
    statue.root.position.set(0, 16.1, 0); scene.add(statue.root);
    sculpt(statue, {sh:[-0.12, -2.85], el:[-0.3, -0.12], shz:[0.14, -0.08], headX:-0.12, headY:0.15});
    { const g = new THREE.Group(); g.position.set(0, 16.35, 0); scene.add(g);   // her robe: from the waist to the capital, flaring, deep vertical folds, a hem on the stone
      cast('robe', p => { const y = p[1], t = Math.max(0, Math.min(1, 1 - y / 2.25)), rx = 0.34 + 0.2 * t, rz = 0.27 + 0.16 * t, a = Math.atan2(p[2], p[0]);
        let d = Math.hypot(p[0] / rx, p[2] / rz) - 1; d *= Math.min(rx, rz); d = Math.max(d, y - 2.3, -y);
        d += (0.012 + 0.03 * t) * Math.sin(a * 11 + Math.sin(y * 2.2) * 0.8) + 0.01 * Math.sin(a * 23 + y * 4); return u(d, ell(p, [0, 2.2, 0.02], [0.36, 0.22, 0.29]), 0.12); },
        [-0.8, -0.05, -0.7], [0.8, 2.5, 0.75], 0.04, g);
      const tab = new THREE.Mesh(sdfCached('paris.tablet', p => { let g2 = 9; for (const yy of [0.1, 0.04, -0.02, -0.08, -0.14]) g2 = Math.min(g2, box(p, [-0.04, yy, 0], [0.01, 0.005, 0.11])); return sub(box(p, [0, 0, 0], [0.035, 0.22, 0.16], 0.022), g2, 0.004); }, [-0.08, -0.27, -0.21], [0.08, 0.27, 0.21], 0.012, bronzeTone), bz);
      tab.position.set(0.02, -0.2, 0.03); statue.wrists[0].add(tab); }   // held at its top edge, flat against her side
    { const br2 = new THREE.Group(); br2.position.set(0, -0.12, 0); statue.wrists[1].add(br2);   // the olive branch: a forked stem and pairs of narrow leaves
      const lm = toon(0x3e4a30, {metalness:0.55, roughness:0.4}); mesh(CG.cyl, lm, br2, 0, -0.32, 0).scale.set(0.012, 0.7, 0.012);
      for (let k = 0; k < 9; k++) { const y = -0.1 - k * 0.075, sd = k % 2 ? 1 : -1, lf = mesh(CG.sph, lm, br2, sd * 0.05, y, 0.01); lf.scale.set(0.022, 0.075, 0.008); lf.rotation.z = sd * 0.75; } }
    // the three seated allegories at the foot of the pedestal: Liberty with her torch and a broken chain, Equality with the level, Fraternity with a sheaf of wheat
    const seatM = surf('stone', 1, 1, {roughness:0.7}), drape = (p) => {   // the robe: over the thighs, then falling from the knees to the stone in a flared, folded curtain with an uneven hem
      const y = p[1], t = Math.max(0, Math.min(1, 1 - y / 0.8)), w = 0.27 + 0.17 * t, zc = 0.72 + 0.1 * t, th = 0.11 + 0.07 * t;
      let fall = Math.hypot(p[0] / w, (p[2] - zc) / th) - 1; fall = Math.max(fall * Math.min(w, th), y - 0.84, 0.015 + 0.025 * (0.5 + 0.5 * Math.sin(p[0] * 19 + 1.3)) - y); fall += fold(p[0], y, p[2], 0.01 + 0.024 * t, 18);
      const lap = u(cap(p, [-0.11, 0.8, -0.08], [-0.09, 0.79, 0.72], 0.15, 0.14), cap(p, [0.11, 0.8, -0.08], [0.09, 0.79, 0.72], 0.15, 0.14), 0.12) + fold(p[0] * 0.7 + p[2] * 0.7, p[2], y, 0.008, 16);
      const hip = ell(p, [0, 0.96, -0.04], [0.32, 0.22, 0.27]), spill = box(p, [0, 0.62, -0.02], [0.44, 0.05, 0.3], 0.05) + fold(p[0], p[2], y, 0.01, 13);   // where the robe spreads on the seat
      return u(u(u(fall, lap, 0.16), hip, 0.12), spill, 0.08); };
    const DRB = [[-0.75, -0.05, -0.5], [0.75, 1.25, 1.05]];
    const ALG = [
      {x:3.4, z:0, r:Math.PI / 2, P:{seat:true, by:-0.4, hip:[-1.5, -1.45], knee:[1.5, 1.6], hipz:[0.06, -0.08], sh:[-0.3, -2.7], el:[-1.05, -0.2], shz:[0.08, -0.12], headX:-0.12, headY:-0.1}, k:'lib'},
      {x:-3.4, z:0, r:-Math.PI / 2, P:{seat:true, by:-0.4, hip:[-1.5, -1.5], knee:[1.55, 1.5], hipz:[0.08, -0.06], sh:[-0.7, -1.35], el:[-0.7, -0.75], shz:[0.12, -0.22], headX:0.05, headY:0.12}, k:'ega'},
      {x:0, z:-3.4, r:Math.PI, P:{seat:true, by:-0.4, hip:[-1.45, -1.5], knee:[1.55, 1.55], hipz:[0.08, -0.08], sh:[-0.85, -0.85], el:[-0.5, -0.5], shz:[0.42, -0.42], headX:0.22}, k:'fra'}];
    for (const A of ALG) {
      const g = new THREE.Group(); g.position.set(A.x, 3.08, A.z); g.rotation.y = A.r; scene.add(g);
      mesh(CG.box, seatM, g, 0, 0.27, -0.12).scale.set(1.05, 0.54, 0.86); mesh(CG.box, seatM, g, 0, 0.56, -0.12).scale.set(1.12, 0.06, 0.92);   // the stone seat with a moulded top
      const c = bronzeChar({female:true, style:'long', bottom:'dress', longDress:true, top:0, legs:0, hair:0}, 1.55); c.root.position.set(0, -0.08, 0); g.add(c.root); sculpt(c, A.P);
      { const m = new THREE.Mesh(sdfCached('paris.drape', drape, DRB[0], DRB[1], 0.033, bronzeTone), bz); m.castShadow = m.receiveShadow = true; g.add(m); }   // one casting serves all three
      if (A.k === 'lib') {   // torch: a fluted grip, a cup, a gilded flame; a broken chain on the step
        const tc = new THREE.Group(); tc.position.set(0, -0.08, 0); c.wrists[1].add(tc); mesh(CG.cyl, toon(0x4a4636, {metalness:0.6, roughness:0.4}), tc, 0, -0.18, 0).scale.set(0.028, 0.42, 0.028);
        mesh(new THREE.CylinderGeometry(1, 0.45, 1, 12), toon(0x4a4636, {metalness:0.6, roughness:0.4}), tc, 0, -0.42, 0).scale.set(0.08, 0.1, 0.08);
        const fl = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.07, 0.02], [0.08, 0.08], [0.05, 0.16], [0.025, 0.24], [0, 0.3]].map(([a, b]) => new THREE.Vector2(a, b)), 10), gild); fl.position.set(0, -0.47, 0); fl.rotation.x = Math.PI; tc.add(fl);
        for (let k = 0; k < 4; k++) { const l = mesh(new THREE.TorusGeometry(0.07, 0.022, 6, 12), toon(0x3e4434, {metalness:0.55, roughness:0.45}), g, -0.25 + k * 0.11, 0.03 + (k % 2) * 0.01, 1.0 + (k % 2) * 0.04); l.rotation.set(k % 2 ? 0 : Math.PI / 2, k * 0.4, 0.3); l.scale.set(1, 1.4, 1); }
      } else if (A.k === 'ega') {   // the level: a triangle of flat bars with a plumb line and bob; a tablet against her left knee
        cast('level', p => { const T = [[0, 0.3, 0], [-0.26, -0.15, 0], [0.26, -0.15, 0]]; let d = 9; for (let k = 0; k < 3; k++) d = Math.min(d, cap(p, T[k], T[(k + 1) % 3], 0.022)); d = Math.min(d, cap(p, [0, 0.3, 0], [0, -0.05, 0], 0.006), sph(p, [0, -0.08, 0], 0.035)); return d; }, [-0.32, -0.2, -0.05], [0.32, 0.36, 0.05], 0.012, c.wrists[1], 0, -0.1, 0.04).scale.setScalar(0.55);
        cast('law', p => { let g2 = 9; for (const yy of [0.11, 0.04, -0.03, -0.1]) g2 = Math.min(g2, box(p, [0, yy, 0.035], [0.1, 0.007, 0.01])); return sub(box(p, [0, 0, 0], [0.15, 0.21, 0.03], 0.02), g2, 0.004); }, [-0.2, -0.26, -0.05], [0.2, 0.26, 0.07], 0.012, g, -0.42, 0.24, 0.95, 0.35).rotation.x = -0.25;   // the tablet of the law, leaning on the step
      } else {   // a sheaf of wheat across her lap, bound in the middle
        cast('sheaf', p => { let d = 9; for (let k = 0; k < 9; k++) { const a = k * 2.4, o = 0.035 * Math.sqrt(k), sx = Math.cos(a) * o, sy = Math.sin(a) * o, sp = 0.05 * (k % 3 - 1);
            d = Math.min(d, cap(p, [-0.38, sy - sp, sx], [0.3, sy + sp * 0.4, sx], 0.008)); d = Math.min(d, ell(p, [0.36 + 0.03 * (k % 2), sy + sp * 0.6, sx], [0.08, 0.022, 0.022])); }
          return u(d, ell(p, [-0.02, 0, 0], [0.03, 0.075, 0.075]), 0.01); }, [-0.45, -0.18, -0.18], [0.5, 0.18, 0.18], 0.015, g, 0.05, 0.98, 0.42, 0.25);
      }
    }
    // the lion of universal suffrage: couchant on a granite plinth, head raised, a paw beside the ballot urn
    const lion = new THREE.Group(); lion.position.set(0, 0, 7.4); scene.add(lion); E.circle(0, 7.4, 1.9);
    mesh(CG.box, granD, lion, 0, 0.14, 0).scale.set(2.7, 0.28, 3.95); mesh(CG.box, st, lion, 0, 0.78, 0).scale.set(2.4, 1.0, 3.7); mesh(CG.box, st, lion, 0, 1.36, 0).scale.set(2.6, 0.16, 3.9); mesh(CG.box, gran, lion, 0, 1.3, 0).scale.set(2.5, 0.05, 3.8);
    { const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.5), stdMat({map:textTex(['SUFFRAGE', 'UNIVERSEL'], {w:300, h:100, bg:'#3a4630', color:'#c8a040', size:30}), metalness:0.5, roughness:0.4})); pl.position.set(0, 0.8, 1.852); lion.add(pl); }
    const L = new THREE.Group(); L.position.set(0, 1.44, -0.1); lion.add(L);
    const mane = (p) => { const q = [p[0], p[1] - 1.3, p[2] - 1.12], a = Math.atan2(q[1], q[0]), rr = Math.hypot(q[0], q[1]);   // locks fan out round the face
      let d = ell(p, [0, 1.22, 0.98], [0.56, 0.62, 0.5]) - 0.045 * Math.sin(a * 13 + rr * 6) * Math.min(1, rr * 2) + 0.018 * Math.sin(a * 29 + q[2] * 12);
      return Math.max(d, p[2] - 1.36 - 0.18 * (p[1] - 1.3)); };   // the face stays clear of the mane
    const lionF = (p) => { const X = Math.abs(p[0]), s = [X, p[1], p[2]];   // parts are gated by region, so each sample only weighs what is near it
      let d = cap(p, [0, 0.6, -0.95], [0, 0.76, 0.5], 0.45, 0.5);                           // body
      d = u(d, ell(p, [0, 0.88, 0.72], [0.46, 0.55, 0.46]), 0.2);                             // chest, upright
      if (p[2] < 0.35) { d = u(d, ell(s, [0.35, 0.5, -0.82], [0.28, 0.4, 0.5]), 0.16);       // haunches
        if (p[1] < 0.45) { d = u(d, cap(s, [0.42, 0.15, -0.6], [0.43, 0.12, -0.08], 0.14, 0.11), 0.12); d = u(d, ell(s, [0.44, 0.09, 0.0], [0.14, 0.09, 0.19]), 0.06); }   // hind legs and paws
        if (p[1] < 0.4 && p[0] > 0.1) { d = u(d, cap(p, [0.3, 0.22, -1.32], [0.62, 0.14, -0.85], 0.07, 0.06), 0.08); d = u(d, cap(p, [0.62, 0.14, -0.85], [0.66, 0.1, -0.35], 0.06, 0.05), 0.04);   // tail round the haunch...
          d = u(d, ell(p, [0.66, 0.11, -0.28], [0.09, 0.08, 0.12]) + 0.012 * Math.sin(p[2] * 60 + p[0] * 40), 0.04); } }   // ...and its tuft
      if (p[2] > 0.35 && p[1] < 1.15) { d = u(d, cap(s, [0.29, 0.72, 0.86], [0.3, 0.2, 0.78], 0.2, 0.15), 0.14);   // upper forelegs
        d = u(d, cap(s, [0.3, 0.17, 0.78], [0.3, 0.12, 1.52], 0.14, 0.115), 0.08); d = u(d, ell(s, [0.3, 0.1, 1.64], [0.15, 0.1, 0.18]), 0.06);   // forearms on the stone, paws
        if (p[2] > 1.6) for (const tz of [-0.09, -0.03, 0.03, 0.09]) d = sub(d, cap(s, [0.3 + tz, 0.16, 1.7], [0.3 + tz, 0.05, 1.83], 0.011), 0.01); }   // toes
      if (p[1] > 0.35 && p[2] > 0.2) { d = u(d, mane(p), 0.14);
        if (p[2] > 0.85 && p[1] > 0.95) { d = u(d, ell(p, [0, 1.43, 1.27], [0.25, 0.24, 0.27]), 0.08);   // skull
          d = u(d, ell(s, [0.19, 1.3, 1.36], [0.1, 0.15, 0.12]) + 0.012 * Math.sin(p[1] * 50 + p[2] * 20), 0.06);   // cheek ruff
          d = u(d, cap(p, [0, 1.56, 1.36], [0, 1.43, 1.62], 0.07, 0.065), 0.08);                  // the long bridge of the nose
          d = u(d, box(p, [0, 1.3, 1.53], [0.13, 0.1, 0.12], 0.07), 0.07);                          // muzzle
          d = u(d, ell(p, [0, 1.39, 1.68], [0.075, 0.05, 0.045]), 0.03);                          // nose
          d = u(d, ell(s, [0.075, 1.27, 1.62], [0.085, 0.075, 0.075]), 0.04);                     // whisker pads
          d = u(d, ell(p, [0, 1.15, 1.5], [0.1, 0.06, 0.1]), 0.05);                               // chin
          d = u(d, cap(s, [0.03, 1.57, 1.47], [0.17, 1.54, 1.42], 0.055), 0.05);                  // heavy brow
          d = sub(d, sph(s, [0.125, 1.475, 1.535], 0.055), 0.02); d = u(d, sph(s, [0.12, 1.47, 1.5], 0.04), 0.01);   // deep-set eyes
          d = sub(d, cap(p, [-0.11, 1.22, 1.6], [0.11, 1.22, 1.6], 0.01), 0.015);                // mouth
          d = u(d, ell(s, [0.21, 1.66, 1.2], [0.08, 0.08, 0.04]), 0.05); } }                      // ears in the mane
      return Math.max(d, -p[1]); };
    cast('lion', lionF, [-0.85, -0.05, -1.55], [0.85, 1.95, 1.95], 0.024, L);
    cast('urn', p => { const r = Math.hypot(p[0], p[2]), y = p[1], prof = y < 0.14 ? 0.17 - 0.07 * Math.min(1, Math.max(0, (y - 0.04) / 0.1)) : 0.1 + 0.19 * Math.sin(Math.min(1, (y - 0.14) / 0.62) * Math.PI) - 0.05 * Math.min(1, Math.max(0, (y - 0.7) / 0.04));   // the urn: a footed vase with a lid and two loop handles
        let d = Math.max(r - prof, y - 0.86, -y); d = u(d, sph(p, [0, 0.9, 0], 0.07), 0.03);
        for (const sx of [-1, 1]) d = Math.min(d, Math.hypot(Math.hypot(p[0] - sx * 0.3, p[1] - 0.55) - 0.1, p[2]) - 0.025); return d; },
      [-0.48, -0.02, -0.32], [0.48, 1.0, 0.32], 0.02, L, 0.92, 0, 1.15);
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
    const posters = canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#1d4a3a'; g.fillRect(0, 0, w, h); const P = [['music', 'CONCERT', '#2b4a8a', '#f2d060', 'SAMEDI · 20 H'], ['theatre', 'THÉÂTRE', '#c83030', '#fff3d0', 'LE MISANTHROPE'], ['bulb', 'EXPO', '#f2e6c8', '#1d2a5a', 'SCIENCE & CITOYENS'], ['music', 'OPÉRA', '#3a1a4a', '#e8c070', 'LA TRAVIATA']];
      for (let i = 0; i < 4; i++) { const q = P[(i + Math.floor(Math.random() * 4)) % 4]; SIGNART.miniPoster(g, 24 + i * 250, 50, 216, 400, q[0], q[1], q[2], q[3], q[4]); } for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x, 0, 1, h); } });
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
      const bbg = pick(['#ffffff', '#f2e6c8', '#1d2a5a', '#e8e8e8']), bm = stdMat({map:textTex(pick(BANNERS), {w:768, h:192, bg:bbg, color:bbg === '#1d2a5a' ? '#ffffff' : '#1d2a5a', size:66}), roughness:0.9});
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
  P.always = (dt) => { if (crowd) crowd.forEach(p => animChar(p.c, dt * 0.8, 0, p.mode));
    if (JETS) { JETS.t += dt; const P2 = JETS.pos; JETS.src.forEach(([x, z], i) => { const hgt = 0.6 + 0.9 * (0.5 + 0.5 * Math.sin(JETS.t * 0.9 + i * 0.7)); for (let k = 0; k < 14; k++) { const f = ((JETS.t * 1.6 + k / 14 + i * 0.13) % 1), j = (i * 14 + k) * 3; P2[j] = x + Math.sin(i + k) * 0.04; P2[j + 1] = 0.04 + hgt * 4 * f * (1 - f); P2[j + 2] = z + Math.cos(i * 3 + k) * 0.04; } }); JETS.geo.attributes.position.needsUpdate = true; } };
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.07) * 30, 9, 30); camera.lookAt(0, 9, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#d8d0bf'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#4f5a48'; g.beginPath(); g.arc(mx(0), mz(0), 4, 0, 7); g.fill(); },
    marks(g, mx, mz) { g.fillStyle = '#ffd400'; band.forEach(v => g.fillRect(mx(v.pos.x) - 1.5, mz(v.pos.z) - 1.5, 3, 3)); for (const e of E.enemies) if (e.kind === 'police' && !e.converted) { g.strokeStyle = '#3aa0ff'; g.lineWidth = 1.5; g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), 4, 0, 7); g.stroke(); } }
  };
  P.focus = new THREE.Vector3(0, 0, 0);
  P.outroDur = 1e9;   // set when the live report ends
  // ------------------------------------------------------------------ the finale: the band's show at the centre of the square (concert.js), then WORLD NEWS live
  const JX = 0, JZ = 17, CROWD_C = [0, 27];
  let SH_AUD_COUNTS = {mid:[], bonus:[]};   // Jacques stands in front of the monument, facing the crowd
  const KINDS = ['trumpet', 'trombone', 'tuba', 'sax', 'clarinet', 'drum', 'bassdrum', 'cymbals'];
  const WHO_INSTR = {trumpet:'trumpet', trombone:'trombone', tuba:'tuba', sax:'sax', clarinet:'clarinet', snare:'drum', bd:'bassdrum', cym:'cymbals'};
  let SH = null;   // the show: musicians, audience, spotlight, TV crew
  P.preloadShow = () => { try { CONCERT.preload(); } catch (e) {} };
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
  function newMusician(instr) { const c = makeChar(outfit(pick(['student', 'artist', 'worker', 'uni']))); freeHands(c); makeInstrument(instr, c); scene.add(c.root); return c; }
  function spotlight() {   // a warm light cone and a glowing ring on the ground for whoever is in the duet
    const g = new THREE.Group(), tex = canvasTex(64, 256, (c, w, h) => { const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,200,0)'); gr.addColorStop(0.7, 'rgba(255,236,190,.35)'); gr.addColorStop(1, 'rgba(255,230,170,.6)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 1.25, 7, 24, 1, true), new THREE.MeshBasicMaterial({map:tex, transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide, opacity:0.32})); cone.position.y = 3.5; g.add(cone);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.15, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0xffe08a, transparent:true, opacity:0.55, depthWrite:false, blending:THREE.AdditiveBlending})); ring.position.y = 0.03; g.add(ring);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color:0xfff0c0, transparent:true, opacity:0.18, depthWrite:false, blending:THREE.AdditiveBlending})); disc.position.y = 0.025; g.add(disc);
    g.visible = false; scene.add(g); return g;
  }
  function micProp(c) {   // a handheld microphone with a WORLD NEWS flag, held at the mouth like the brass instruments are
    const g = new THREE.Group(), dark = toon(0x1a1a1a, {roughness:0.4}), red = toon(0xd6001c, {roughness:0.5});
    const h = mesh(CG.cyl, dark, g, 0, -0.12, 0); h.scale.set(0.018, 0.2, 0.018); const hd = mesh(CG.sph, toon(0x555a60, {metalness:0.6, roughness:0.4}), g, 0, 0.0, 0); hd.scale.setScalar(0.035);
    const f = mesh(CG.box, red, g, 0, -0.06, 0); f.scale.set(0.06, 0.05, 0.06); g.position.set(0.1, -0.1, 0.17); g.rotation.x = -0.5; c.headAnchor.add(g); return g;
  }
  function tvCamProp(c) {   // a shoulder TV camera
    const g = new THREE.Group(), dark = toon(0x202226, {roughness:0.5}), gl = stdMat({color:0x0a1420, roughness:0.05, metalness:0.6});
    const b = mesh(CG.box, dark, g, 0, 0, 0); b.scale.set(0.16, 0.2, 0.46); const l = mesh(CG.cyl, dark, g, 0, 0.01, 0.3); l.scale.set(0.06, 0.16, 0.06); l.rotation.x = Math.PI / 2;
    const lens = mesh(CG.cyl, gl, g, 0, 0.01, 0.385); lens.scale.set(0.05, 0.01, 0.05); lens.rotation.x = Math.PI / 2; const hdl = mesh(CG.box, dark, g, 0, 0.13, 0.05); hdl.scale.set(0.03, 0.05, 0.22);
    const red = mesh(CG.sph, new THREE.MeshBasicMaterial({color:0xff2020}), g, 0.05, 0.08, 0.2); red.scale.setScalar(0.012);
    const logo = mesh(CG.box, toon(0xd6001c), g, 0.081, 0, -0.05); logo.scale.set(0.005, 0.07, 0.14);
    g.position.set(-0.17, 0.0, 0.08); c.headAnchor.add(g); return g;
  }
  P.outroStart = () => { if (P._doneCard) { P._doneCard.remove(); P._doneCard = null; }
    beacon.style.display = 'none'; P.outroDur = 1e9; P._camT = 0;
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
    // the audience, in a fan of rows in front of the band. The square is already full when the show starts:
    // the front rows (base) always stay; the middle rows (mid) leave if the show goes badly and come back when it picks up; more people (bonus) come in from the streets around when it goes well
    const aud = [], NB = 76, NM = 34, NN = 44, TOTAL = NB + NM + NN;
    const spots = []; for (let row = 0; spots.length < TOTAL; row++) { const n = 14 + row * 2; for (let k = 0; k < n && spots.length < TOTAL; k++) spots.push(new THREE.Vector3((k - (n - 1) / 2) * 2.05 + (row % 2) * 0.9 + rand(-0.35, 0.35), 0, 24.5 + row * 2.2 + rand(-0.35, 0.35))); }
    const role = (i) => i < NB ? 'base' : i < NB + NM ? 'mid' : 'bonus';
    const core = [].concat(gathered.filter(v => v.c), E.voters.filter(v => v.c && !band.includes(v) && !gathered.includes(v)).map(v => v), (crowd || []).map(p => ({c:p.c, crowdRef:p}))).slice(0, NB + NM);
    core.forEach((o, i) => { const tgt = spots[i], p0 = o.c.root.position.clone(); if (p0.distanceTo(tgt) > 7) p0.copy(tgt).add(new THREE.Vector3(rand(-3, 3), 0, rand(2, 5)));   /* the square has already gathered: everyone starts a few steps from their place */
      const a = {c:o.c, v:o.v || (o.data ? o : null), tgt, pos:p0, h:0, role:role(i)}; if (o.crowdRef) o.crowdRef.mode = 'skip'; aud.push(a); });
    const kinds = ['crowd', 'crowd', 'student', 'worker', 'teacher', 'uni', 'artist'];
    for (let i = core.length; i < TOTAL; i++) { const c = makeChar(outfit(kinds[i % kinds.length], Math.random() < 0.5)); scene.add(c.root); const r = role(i), tgt = spots[i];
      if (r === 'bonus') { const side = i % 3, from = side === 0 ? new THREE.Vector3(rand(-30, 30), 0, Z1 + 4) : new THREE.Vector3(side === 1 ? X0 - 4 : X1 + 4, 0, rand(12, 38)); c.root.position.copy(from); aud.push({c, tgt, pos:from.clone(), exit:from.clone(), h:0, role:r, fresh:true}); }
      else { const p0 = tgt.clone().add(new THREE.Vector3(rand(-0.6, 0.6), 0, rand(-0.6, 0.6))); c.root.position.copy(p0); aud.push({c, tgt, pos:p0, h:Math.atan2(JX - p0.x, JZ - p0.z), role:r}); } }
    aud.forEach(a => { if (!a.exit) { const a2 = Math.atan2(a.pos.z - 22, a.pos.x); a.exit = new THREE.Vector3(Math.cos(a2) * 90, 0, 22 + Math.sin(a2) * 40); } a.inside = !a.fresh; a.c.root.visible = !a.fresh; if (a.v) { a.v.custom = true; a.v.follow = false; } });
    SH_AUD_COUNTS = {mid:aud.filter(a => a.role === 'mid'), bonus:aud.filter(a => a.role === 'bonus')};
    E.voters.forEach(v => { v.custom = true; v.wander = false; if (v.heart) v.heart.m.visible = false; }); crowd = [];
    E.enemies.forEach((e, k) => { e.holder.visible = false; e.el.style.display = 'none'; if (e.kind !== 'police' || !e.converted) e.c.root.visible = false; else { const a = (k % 2 ? 1 : -1) * (0.95 + (k % 4) * 0.08); e.pos.set(JX + Math.sin(a) * 15, 0, JZ + 8 + Math.cos(a) * 9); } e.converted = true; });
    // the TV crew waits off to the side until the live report
    const rep = makeChar(outfit('lawyer', true)), cam = makeChar(outfit('worker', false)); micProp(rep); tvCamProp(cam); rep.root.visible = cam.root.visible = false; scene.add(rep.root, cam.root);
    SH = {mus, aud, J, light:spotlight(), duo:null, rep, cam, phase:'show', liveT:0, firstFrame:true, res:null}; P._sh = SH;   /* for tests */
    CONCERT.start({onEnd:(res) => { SH.res = res; SH.phase = 'live'; SH.liveT = 0; startLive(); }, onRetry:() => {}});
  };
  const instrOf = (who) => WHO_INSTR[who];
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
    try { CONCERT.encore(161.25, 18); } catch (e) {}
    S('crowd_cheer'); SH.rep.root.visible = SH.cam.root.visible = true;
    SH.rep.root.position.set(12.6, 0, 18.9); SH.rep.root.rotation.set(0, 1.65, 0); SH.cam.root.position.set(16.9, 0, 18.4); SH.cam.root.rotation.set(0, -1.45, 0);   /* the crew stands in the gap between the band and the crowd: both are in the shot */
  }
  function liveOverlay() {
    const o = document.createElement('div'); o.id = 'cLive'; const tick = T('concert.ticker').join('   •   ');
    o.innerHTML = `<div class="bars" style="top:0"></div><div class="bars" style="bottom:0"></div><div class="logo"><b>WORLD</b><span>NEWS</span></div><div class="live"><i></i>${esc(T('concert.live'))}</div><div class="rec">PARIS · <span class="tc">00:00:00</span></div>
      <div class="lt"><div class="nm">${esc(T('concert.reporter'))}<small>${esc(T('concert.reporterRole'))}</small></div><div class="hl">${esc(T('concert.headline'))}</div><div class="say"></div></div>
      <div class="tick"><b>${esc(T('concert.place'))}</b><span>${esc(tick)}</span></div>`;
    document.body.appendChild(o); return o;
  }
  P.outroUpdate = (dt, t) => {
    if (!SH) return;
    if (SH.firstFrame) { SH.firstFrame = false; try { M.stop(); } catch (e) {} }
    const st = CONCERT.active ? CONCERT.update(dt) : null; if (st && st.paused) return;   // paused: the square holds still
    const ts = CONCERT.active && st && st.started ? CONCERT.songTime() : -1, sec = ts >= 0 ? CONCERT.section(ts) : null;
    const meter = st ? st.meter : 70, J = SH.J, pl = E.player;
    if (ts > 166.5 && !SH.shot) { SH.shot = true; E.wantShot = true; }   /* the newspaper photo: the crane shot over the final refrain, Jacques and the whole band */
    // the duet partner steps forward next to Jacques, in the spotlight
    let duo = null; if (sec && (sec.kind === 'call' || sec.kind === 'answer') && sec.who !== 'band') { const ins = sec.who === 'all' ? 'drum' : instrOf(sec.who); duo = SH.mus.find(m => m.instr === ins && !m.extra) || SH.mus.find(m => m.instr === ins); }
    const beat = ts >= 0 ? ts * 128 / 60 : undefined;
    SH.mus.forEach(m => { fitInstr(m); if (!m.c.band && m.c.glb && typeof BAND !== 'undefined') BAND.give(m.c, m.instr); const tgt = m === duo ? new THREE.Vector3(JX + (m.home.x >= 0 ? 1.7 : -1.7), 0, JZ - 0.5) : m.home; const sp = stepTo(m, tgt, dt, 3.2);
      if (!sp) m.h = turnTo(m.h, m === duo ? Math.atan2(JX - m.pos.x, JZ + 1.2 - m.pos.z) : Math.atan2(CROWD_C[0] - m.pos.x, CROWD_C[1] - m.pos.z), dt * 4);
      m.c.root.position.copy(m.pos); m.c.root.rotation.set(0, m.h, 0); const on = SH.phase === 'live' || playing(m, sec); m.c.bandPlay = on; m.c.bandBeat = SH.phase === 'live' ? (m.c.bandBeat || 0) + dt * 128 / 60 : beat;
      animChar(m.c, dt, sp, sp ? 'walk' : m.c.band ? 'idle' : on ? PLAY_POSE[m.instr] || 'play' : 'idle'); });
    SH.light.visible = !!duo; if (duo) { SH.light.position.set(duo.pos.x, 0, duo.pos.z); SH.light.children[1].material.opacity = 0.45 + 0.15 * Math.sin(E.outroT * 6); }
    const jPlay = SH.phase === 'live' || (sec && (sec.kind === 'answer' || sec.kind === 'tutti' || sec.kind === 'tag'));
    pl.h = turnTo(pl.h || 0, duo ? Math.atan2(duo.pos.x - JX, duo.pos.z - JZ) * 0.35 : 0, dt * 4); J.root.position.set(JX, 0, JZ); J.root.rotation.set(0, pl.h, 0); pl.pos.set(JX, 0, JZ);
    animChar(J, dt, 0, jPlay ? 'violin' : 'idle');
    // the audience: as the square warms up more people come in, as it cools down they leave
    { const G = SH_AUD_COUNTS, cl = (x) => Math.max(0, Math.min(1, x)), wm = Math.round(G.mid.length * cl((meter - 8) / 52)), wb = Math.round(G.bonus.length * (SH.phase === 'live' ? 1 : cl((meter - 66) / 28)));
      G.mid.forEach((a, i) => { a.inside = i < wm; }); G.bonus.forEach((a, i) => { a.inside = i < wb; }); }   // the back of each group leaves first
    SH.aud.forEach(a => { const tgt = a.inside ? a.tgt : a.exit; if (a.inside) a.c.root.visible = true; const sp = stepTo(a, tgt, dt, a.inside ? 2.6 : 2.2);
      if (!a.inside && !sp) a.c.root.visible = false;
      if (!sp && a.inside) a.h = turnTo(a.h, Math.atan2(JX - a.pos.x, JZ - a.pos.z), dt * 4);
      a.c.root.position.copy(a.pos); a.c.root.rotation.set(0, a.h, 0); if (a.c.root.visible) animChar(a.c, dt, sp, sp ? 'walk' : meter > 45 || SH.phase === 'live' ? 'cheer' : 'idle'); });
    E.enemies.forEach(e => { if (e.c.root.visible) { e.c.root.position.copy(e.pos); e.c.root.rotation.y = Math.atan2(JX - e.pos.x, JZ - e.pos.z); animChar(e.c, dt, 0, meter > 45 ? 'cheer' : 'idle'); } });
    if (meter > 70 && Math.random() < dt * 0.8) burst(E.confetti, rand(-10, 10), rand(6, 10), rand(16, 30), 30, 3, [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135)]);
    // the camera: wide while the band plays together, a two-shot for each duet, low on the drum line
    const camAt = tmpV, look = tmpV2; let k = 2.2;
    if (SH.phase === 'live') liveUpdate(dt, camAt, look);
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
  function liveUpdate(dt, camAt, look) {
    SH.liveT += dt; const t = SH.liveT, rep = SH.rep, cam = SH.cam;
    animChar(rep, dt, 0, t > 2.2 ? 'talk' : 'idle'); animChar(cam, dt, 0, 'idle');
    if (t < 2.4) { camAt.set(23, 3.6, 13.5); look.set(8, 1.5, 21); }   // establishing: the cameraman films the reporter, the band and the crowd behind her
    else {   // the broadcast itself: the TV camera's view, handheld
      if (!SH.ovl) { SH.ovl = liveOverlay(); SH.lines = T('concert.report'); SH.li = -1; SH.camInit = false; }
      const sx = 0.03 * Math.sin(t * 1.7) + 0.015 * Math.sin(t * 4.3), sy = 0.02 * Math.sin(t * 2.3);
      camAt.set(16.5 + sx * 0.4, 1.64 + sy, 18.6 + sx); look.set(6 + sx * 0.4, 1.45 + sy, 21.2 + sx);
      const tc = SH.ovl.querySelector('.tc'); const sec = Math.floor(t); tc.textContent = '20:4' + Math.floor(sec / 10) % 10 + ':' + String(sec % 60).padStart(2, '0');
      const li = Math.min(SH.lines.length - 1, Math.floor((t - 2.4) / 3.9));
      if (li !== SH.li) { SH.li = li; SH.typed = 0; }
      const txt = SH.lines[li]; SH.typed = Math.min(txt.length, SH.typed + dt * 42); SH.ovl.querySelector('.say').textContent = txt.slice(0, Math.floor(SH.typed));
      if (Math.random() < dt * 2) burst(E.confetti, rand(0, 12), rand(5, 9), rand(14, 22), 26, 3, [new THREE.Color(0x0055a4), new THREE.Color(0xffffff), new THREE.Color(0xef4135)]);
      if (t > 2.4 + SH.lines.length * 3.9 + 1.2 && !SH.endT) { SH.endT = true; CONCERT.fadeOut(1.6); CONCERT.restoreHud(); const o = SH.ovl; setTimeout(() => o.remove(), 900); P.outroDur = E.outroT + 1.0; if (!SH.shot) E.wantShot = true; }
    }
  }
  P.news = () => ({kicker:T('paris.news.kicker'), title:T('paris.news.title'), line:T('paris.news.line'), photo:E.shot, caption:T('paris.news.photo'),
    bars:[[T('paris.news.a'), 53.9, 'linear-gradient(90deg,#0055a4,#7ab0ff)', T('paris.news.won')], [T('paris.news.b'), 46.1, '#555']]});
  return P;
})());
