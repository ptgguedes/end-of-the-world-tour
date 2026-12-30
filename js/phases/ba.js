'use strict';
/* =====================================================================
   FASE 5 — BUENOS AIRES · La Boca / Caminito · Outubro 2027
   "El Club del Barrio": cortes extremos fecharam o comércio do bairro e
   um fundo quer comprar o clube social. Valentina, técnica do time
   feminino, convence vizinhos e comerciantes (cada comércio reabre) para
   irem à assembleia. Depois joga uma partida de futebol 5 contra o
   "Motosserra FC": cada gol só vale se a arquibancada aprovar a resposta.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -70, X1 = 70, Z0 = -100, Z1 = 76;
  const FC = new THREE.Vector3(0, 0, -72), FW = 15, FD = 9, GH = 2.3; // pitch centre, half sizes, goal half-width
  const NEED2 = 3;
  const P = {
    npcRegion:'ba', // NPC models: this map's own cast first (npc_ba_<kind>_<f|m>), then the shared cast
    id:'ba', cine:true, flag:'ar', music:'tango', callMode:'video', need:12, touch:['talk', 'sprint', 'mega', 'fire'], touchIcons:{fire:'kick'}, touchLabels:{fire:'kick'},
    sky:{top:0x4f97e0, bot:0xe0eef8, fog:0xd8e6f2, sunPos:[-260, 300, -900], clouds:12, hemi:0.55},
    hero:{glb:'models/hero_ba.glb', female:true, skin:0xe2b48e, eye:0x3b2414, hair:0x2a1a12, style:'pony', top:{tex:'stripes', a:'#1d7a4a', b:'#f4f4f4'}, bottom:'shorts', legs:0x1a1a1a, shoes:0xf4f4f4, extras:['megaphone']},
  };
  let tgtCur, mate, mates, ourGK, H, squad, owner, shops, ball, rivals, keeper, goals, match, crowd, clubEl, scoreEl, stand, ctl, cursor, charge = null, hudEl = null, camX = 0;

  let BAWIN = null; const ZINC = {}; const zinc = (col) => ZINC[col] || (ZINC[col] = canvasTex(128, 128, (g, w, h) => { // corrugated zinc sheet painted in bright Caminito colours
    g.fillStyle = col; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x + 3, 0, 2, h); }
    noiseOverlay(g, w, h, 0.08, 2); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,70,30,.12)'; g.fillRect(Math.random() * w, Math.random() * h, rand(6, 20), rand(2, 10)); }
  }));
  const COLS = ['#1d5fb0', '#f2c400', '#c8203a', '#2f8a4a', '#e86a10', '#7a3fa0', '#2aa0c8', '#f28aa0'];
  // ------------------------------------------------------------------ relief: the riverside promenade lies 1.3 m below the barrio (a ramp all along), a hill park with a mirador next to the club
  const sst = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const HILL = {x:48, z:-70, r:15, h:2.4}, QUAY = -1.3;
  const Hgt = (x, z) => { let h = QUAY * sst((z - 57) / 7); const d = Math.hypot(x - HILL.x, z - HILL.z) / HILL.r; if (d < 1) { const k = 1 - d * d; h += HILL.h * k * k; } return h; };
  P.groundAt = Hgt; P.npcGround = true;
  function terr(x0, x1, z0, z1, mat, yo = 0, step = 2, stepX = step) { // ground patch that follows the relief
    const nx = Math.max(1, Math.round((x1 - x0) / stepX)), nz = Math.max(1, Math.round((z1 - z0) / step)), g = new THREE.PlaneGeometry(x1 - x0, z1 - z0, nx, nz); g.rotateX(-Math.PI / 2); g.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Hgt(p.getX(i), p.getZ(i)) + yo); g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); return m;
  }
  // ------------------------------------------------------------------ textures
  const BT = {}, btex = (k, w, h, draw) => BT[k] || (BT[k] = canvasTex(w, h, draw));
  const woodT = () => btex('wood', 128, 128, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = `hsl(${rand(22, 32)},${rand(28, 42)}%,${rand(24, 36)}%)`; g.fillRect(x, 0, 15, h); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x + 15, 0, 1, h); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + rand(1, 13), rand(0, h), 1, rand(10, 50)); } } });
  const crateT = () => btex('crate', 128, 128, (g, w, h) => { g.fillStyle = '#b08850'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 21) { g.fillStyle = `hsl(32,${rand(36, 48)}%,${rand(44, 56)}%)`; g.fillRect(0, y, w, 20); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y + 20, w, 1); }
    g.fillStyle = '#8a6434'; g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); g.fillRect(0, 0, w, 12); g.fillRect(0, h - 12, w, 12); g.save(); g.translate(w / 2, h / 2); g.rotate(Math.atan2(h, w)); g.fillRect(-w, -6, 2 * w, 12); g.restore(); noiseOverlay(g, w, h, 0.08, 1); });
  const mural = (i) => btex('mural' + i % 3, 256, 128, (g, w, h) => { // painted murals: tango, the port, a bandoneón
    const pal = [['#74acdf', '#f6b40e', '#ffffff'], ['#c8203a', '#f2c400', '#1d5fb0'], ['#2f8a4a', '#f28aa0', '#f2f2f2']][i % 3];
    g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); for (let k = 0; k < 7; k++) { g.fillStyle = pal[1 + k % 2]; g.globalAlpha = 0.7; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(20, 60), rand(10, 40), rand(0, 3), 0, 7); g.fill(); } g.globalAlpha = 1; g.fillStyle = '#16161a';
    if (i % 3 === 0) { g.beginPath(); g.arc(110, 34, 9, 0, 7); g.arc(140, 38, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(100, 44); g.lineTo(122, 44); g.lineTo(128, 100); g.lineTo(118, 124); g.lineTo(108, 124); g.lineTo(112, 96); g.closePath(); g.fill(); g.beginPath(); g.moveTo(132, 46); g.lineTo(150, 46); g.lineTo(176, 110); g.lineTo(128, 112); g.closePath(); g.fill(); g.fillRect(96, 50, 44, 5); }
    else if (i % 3 === 1) { g.beginPath(); g.moveTo(40, 86); g.lineTo(200, 86); g.lineTo(180, 110); g.lineTo(60, 110); g.closePath(); g.fill(); g.fillRect(90, 60, 50, 26); g.fillRect(120, 36, 10, 26); g.fillRect(205, 30, 6, 80); g.fillRect(190, 30, 40, 5); }
    else { g.fillRect(70, 44, 36, 56); g.fillRect(150, 44, 36, 56); for (let x = 108; x < 150; x += 7) g.fillRect(x, 48, 4, 48); }
    g.fillStyle = '#fff'; g.font = 'bold 16px Georgia, serif'; g.fillText(['CAMINITO', 'LA BOCA', 'REPÚBLICA DE LA BOCA'][i % 3], 8, 20); noiseOverlay(g, w, h, 0.06, 2); });
  const facadeT = () => btex('facade', 256, 256, (g, w, h) => { // Buenos Aires apartment house: plaster, French windows with shutters, iron balconies (2 bays × 2 floors)
    g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.06, 2);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) { const x = c * 128 + 34, y = r * 128 + 22; g.fillStyle = '#c8c0b0'; g.fillRect(x - 6, y - 6, 72, 92); g.fillStyle = '#26323c'; g.fillRect(x, y, 60, 80); g.fillStyle = 'rgba(160,200,230,.35)'; g.fillRect(x + 3, y + 3, 25, 74); g.fillRect(x + 32, y + 3, 25, 74);
      if ((r + c) % 2) { g.fillStyle = '#5a6a4a'; g.fillRect(x, y, 14, 80); g.fillRect(x + 46, y, 14, 80); for (let k = 0; k < 80; k += 5) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, y + k, 14, 1); g.fillRect(x + 46, y + k, 14, 1); } }
      g.fillStyle = '#3a3a3a'; g.fillRect(x - 14, y + 84, 88, 5); g.fillStyle = '#1a1a1a'; g.fillRect(x - 14, y + 58, 88, 3); for (let k = 0; k <= 88; k += 8) g.fillRect(x - 14 + k, y + 58, 2, 28); }
    for (let r = 0; r <= 2; r++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, r * 128 - 2, w, 4); } });
  const shopsT = () => btex('bgshops', 1024, 128, (g, w, h) => { g.scale(2, 2); w = 512; h = 64; const names = ['KIOSCO', 'PIZZERÍA', 'FARMACIA', 'PANADERÍA', 'CAFÉ', 'ALMACÉN', 'LIBRERÍA', 'HELADOS'];
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = ['#1d7a4a', '#c8203a', '#1d5fb0', '#e8a000', '#5a2a6a'][i % 5]; g.save(); g.translate(x + 2, 3); SIGNART.fasciaDraw(g, names[i], {bg:g.fillStyle, fg:'#ffffff', style:'modern'}, 60, 18); g.restore();
      g.fillStyle = '#1c2a34'; g.fillRect(x + 4, 24, 36, 36); g.fillStyle = 'rgba(255,220,150,.35)'; g.fillRect(x + 6, 26, 32, 32); g.fillStyle = '#4a3020'; g.fillRect(x + 44, 24, 16, 40); } });
  // ------------------------------------------------------------------ building blocks
  let HB, PG, DV, BLK = [], scoreC = null, them = 0;
  const boxUV = (w, h, d, k = 3) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >> 2, su = f < 2 ? d : w, sv = f === 2 || f === 3 ? d : h; uv.setXY(i, uv.getX(i) * su / k, uv.getY(i) * sv / k); } return g; };
  const slab = (key, w, h, d, x, y, z, ry = 0, k = 3) => HB.push({geo:boxUV(w, h, d, k), mat:key, m:new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)}); // textured boxes with real-size UVs, merged per material
  const ROOFC = ['#9a5a3a', '#7a7e82', '#3a6a9a', '#8a3a32', '#4a7a5a', '#b06a3a'];
  const TRIM = [0x2f6a3a, 0x8a2a2a, 0x2a3a6a, 0xf2c400, 0xf2efe6, 0x1d5fb0];
  // ------------------------------------------------------------------ façades in depth: the front wall is a real 0.36 m layer with holes; every opening gets a dark room,
  // curtains or a roller blind, glass with glazing bars, painted joinery, louvred shutters (folded, swung or closed), sills, architraves and cornices
  const FT = 0.36, SD = 2.75; // front wall thickness; how deep a shop's sales room goes
  let BAG = null;
  const bag = () => BAG || (BAG = {
    glass:stdMat({color:0xb4ccd8, roughness:0.04, metalness:0.5, transparent:true, opacity:0.28, depthWrite:false}),
    room:toon(0x18120e, {roughness:1}), iron:toon(0x161616, {roughness:0.45, metalness:0.5}), white:toon(0xf2efe6, {roughness:0.7}), stone:toon(0xb4ada0, {roughness:0.9}),
    brass:toon(0xc8a040, {metalness:0.8, roughness:0.3}), marble:toon(0xece8e0, {roughness:0.25}), mirror:toon(0x9aa8b0, {metalness:0.9, roughness:0.08}),
    lamp:toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.8}),
    paint:stdMat({color:0xffffff, roughness:0.62}),  // always tinted: joinery, shutters, doors, shop fittings
    cloth:stdMat({color:0xffffff, roughness:0.95}),  // always tinted: curtains, blinds
    goods:stdMat({color:0xffffff, roughness:0.6}),   // always tinted: the merchandise
    sph:new THREE.SphereGeometry(1, 8, 6), cyl:new THREE.CylinderGeometry(1, 1, 1, 10), cone:new THREE.ConeGeometry(1, 1, 8),
    arc:new THREE.TorusGeometry(1, 0.42, 5, 9, Math.PI * 1.15), ring:new THREE.TorusGeometry(1, 0.2, 4, 12),
  });
  const CURT = [0xf4ecd8, 0xe8dcb8, 0xc8203a, 0x7ab0d8, 0xf2c4c8, 0xd8e8c8, 0xf2f0ea, 0xe0a040, 0x2a6a4a];
  const JOIN = [0xf2efe6, 0xf2efe6, 0x2f6a3a, 0x3a2416, 0x8a2a2a, 0x1d3f5a, 0x5a3a22];
  const bx = (par, m, px, py, pz, sx, sy, sz, tint, geo = CG.box) => { const b = new THREE.Mesh(geo, m); b.position.set(px, py, pz); b.scale.set(sx, sy, sz); b.castShadow = false; b.receiveShadow = true; if (tint !== undefined) b.userData.tint = tint; par.add(b); return b; };
  let leafLite = false; // far houses: shutters without separate slats
  const leaf = (par, hx, hy, hz, th, lw, lh, col) => { // a louvred shutter leaf hinged at (hx, hz), turned th about y (0 = closed, extending +x)
    const L = new THREE.Group(), P = bag().paint; L.position.set(hx, hy, hz); L.rotation.y = th; par.add(L);
    bx(L, P, 0.025, 0, 0, 0.05, lh, 0.035, col); bx(L, P, lw - 0.025, 0, 0, 0.05, lh, 0.035, col);
    for (const y of [-lh / 2 + 0.035, lh / 2 - 0.035, -lh * 0.12]) bx(L, P, lw / 2, y, 0, lw - 0.06, 0.07, 0.036, col);
    if (leafLite) { bx(L, P, lw / 2, 0, -0.004, lw - 0.06, lh - 0.08, 0.02, col); return L; }
    for (let y = -lh / 2 + 0.1; y < lh / 2 - 0.07; y += 0.072) { if (Math.abs(y + lh * 0.12) < 0.05) continue; bx(L, P, lw / 2, y, 0, lw - 0.08, 0.012, 0.062, col).rotation.x = -0.62; }
    return L;
  };
  const casement = (par, cx, cy, ww, hh, zg, col, bars = 2) => { // two glazed leaves with glazing bars under a transom light
    const P = bag().paint, y0 = cy - hh / 2, ty = cy + hh / 2 - 0.3;
    bx(par, P, cx - ww / 2 + 0.035, cy, zg, 0.07, hh, 0.07, col); bx(par, P, cx + ww / 2 - 0.035, cy, zg, 0.07, hh, 0.07, col);
    bx(par, P, cx, cy + hh / 2 - 0.035, zg, ww, 0.07, 0.07, col); bx(par, P, cx, y0 + 0.04, zg, ww, 0.08, 0.075, col); bx(par, P, cx, ty, zg + 0.005, ww, 0.065, 0.08, col);
    bx(par, P, cx, (y0 + ty) / 2, zg + 0.008, 0.065, ty - y0, 0.075, col);
    for (let i = 1; i <= bars; i++) bx(par, P, cx, y0 + (ty - y0) * i / (bars + 1), zg, ww - 0.1, 0.028, 0.045, col);
    bx(par, P, cx, (ty + cy + hh / 2) / 2, zg, 0.03, 0.24, 0.045, col);
    bx(par, bag().glass, cx, cy, zg - 0.012, ww - 0.06, hh - 0.06, 0.008);
  };
  const roomBack = (par, cx, cy, ww, hh, zb) => { // what lies behind the glass: a dark room, curtains, a roller blind or nothing
    const A = bag(); bx(par, A.room, cx, cy, zb, ww + 0.02, hh + 0.02, 0.02); const r = Math.random();
    if (r < 0.55) { const c = pick(CURT), cw = ww * rand(0.2, 0.34); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) bx(par, A.cloth, cx + s * (ww / 2 - cw / 2) + (k - 1) * cw / 3, cy - 0.02, zb + 0.05 + (k % 2) * 0.025, cw / 3 + 0.01, hh * 0.96, 0.02, c);
      if (Math.random() < 0.5) bx(par, A.cloth, cx, cy + hh / 2 - 0.12, zb + 0.09, ww, 0.2, 0.02, c); }
    else if (r < 0.85) { const k = hh * rand(0.25, 0.75), c = pick([0xf2ead8, 0xe8d8a8, 0xd8d0c0, 0xc8d8e0]); bx(par, A.cloth, cx, cy + hh / 2 - k / 2, zb + 0.07, ww, k, 0.015, c); bx(par, A.cloth, cx, cy + hh / 2 - k, zb + 0.07, ww, 0.03, 0.03, 0x8a7a60); }
  };
  const surround = (par, f, cx, cy, ww, hh, sill) => { // painted architraves, a moulded head with its cornice and a projecting sill on little corbels
    const W = bag().white;
    for (const s of [-1, 1]) bx(par, W, cx + s * (ww / 2 + 0.06), cy + 0.03, f + 0.025, 0.12, hh + 0.12, 0.05);
    bx(par, W, cx, cy + hh / 2 + 0.09, f + 0.035, ww + 0.36, 0.13, 0.07); bx(par, W, cx, cy + hh / 2 + 0.18, f + 0.06, ww + 0.46, 0.05, 0.12);
    if (sill) { bx(par, W, cx, cy - hh / 2 - 0.035, f - FT / 2 + 0.06, ww + 0.3, 0.07, FT + 0.2); for (const s of [-1, 1]) bx(par, W, cx + s * (ww / 2 + 0.05), cy - hh / 2 - 0.12, f + 0.06, 0.1, 0.12, 0.12); }
  };
  const railX = (par, x0, x1, y, z, hg) => { const I = bag().iron, cx = (x0 + x1) / 2, L = x1 - x0; // wrought-iron railing along x
    bx(par, I, cx, y + hg, z, L + 0.04, 0.045, 0.06); bx(par, I, cx, y + 0.06, z, L, 0.03, 0.035); bx(par, I, cx, y + hg - 0.16, z, L, 0.025, 0.03);
    for (let k = x0; k <= x1 + 1e-3; k += L / Math.max(1, Math.round(L / 0.115))) bx(par, I, k, y + hg / 2, z, 0.018, hg - 0.02, 0.018);
    for (let k = x0 + 0.23; k < x1 - 0.1; k += 0.46) bx(par, I, k, y + hg - 0.08, z, 0.06, 0.06, 0.012, undefined, bag().ring).rotation.y = 0; };
  const railZ = (par, x, z0, z1, y, hg) => { const I = bag().iron, cz = (z0 + z1) / 2, L = z1 - z0;
    bx(par, I, x, y + hg, cz, 0.06, 0.045, L + 0.04); bx(par, I, x, y + 0.06, cz, 0.035, 0.03, L); bx(par, I, x, y + hg - 0.16, cz, 0.03, 0.025, L);
    for (let k = z0; k <= z1 + 1e-3; k += L / Math.max(1, Math.round(L / 0.115))) bx(par, I, x, y + hg / 2, k, 0.018, hg - 0.02, 0.018); };
  function conventillo(x, z, w, d, dir, o = {}) { // La Boca tenement: corrugated zinc painted in two colours, wooden balcony, shutters. dir: 0 faces +z, 1 +x, 2 -z, 3 -x
    const ry = dir * Math.PI / 2, h1 = 3.3, h = pick([6.4, 7.2, 8.0]), c1 = pick(COLS); let c2 = pick(COLS); if (Math.random() < 0.35) c2 = c1;
    const cs = Math.cos(ry), sn = Math.sin(ry), f = d / 2, fl = o.fl || 0.012, A = bag(), isShop = !!o.shop; leafLite = !!o.plain;
    const Lw = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    const piece = (key, x0, x1, y0, y1, z0, z1) => { // a box of the wall layer, its UVs continued so the corrugation runs on across pieces
      if (x1 - x0 < 0.005 || y1 - y0 < 0.005) return; const g = boxUV(x1 - x0, y1 - y0, z1 - z0, 3), uv = g.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const fc = i >> 2; uv.setXY(i, uv.getX(i) + (fc < 2 ? 0 : x0 / 3), uv.getY(i) + (fc === 2 || fc === 3 ? 0 : y0 / 3)); }
      const [px, pz] = Lw((x0 + x1) / 2, (z0 + z1) / 2); HB.push({geo:g, mat:key, m:new THREE.Matrix4().makeRotationY(ry).setPosition(px, (y0 + y1) / 2, pz)}); };
    const band = (key, y0, y1, holes) => { const xs = [-w / 2, w / 2]; holes.forEach(q => xs.push(q[0], q[1])); xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 0.005) continue; const m = (a + b) / 2, q = holes.find(q => m > q[0] && m < q[1]);
        if (!q) piece(key, a, b, y0, y1, f - FT, f); else { piece(key, a, b, y0, q[2], f - FT, f); piece(key, a, b, q[3], y1, f - FT, f); } } };
    { const bd = isShop ? SD : FT; let [px, pz] = Lw(0, -bd / 2); slab(c1, w, h1 + 2, d - bd, px, (h1 - 2) / 2, pz, ry); [px, pz] = Lw(0, -FT / 2); slab(c2, w, h - h1, d - FT, px, (h + h1) / 2, pz, ry);
      if (isShop) for (const s of [-1, 1]) piece(c1, s < 0 ? -w / 2 : w / 2 - 0.12, s < 0 ? -w / 2 + 0.12 : w / 2, -2, h1, f - SD, f - FT); } // close the sides of the sales room's void
    const dX = isShop ? Math.min(w / 2 - 0.56, Math.max(w / 2 - 0.85, 2.12)) : w / 2 - 0.85, gx = -w * 0.2, wy = h1 + (h - h1) * 0.55;
    const gHoles = [[dX - 0.5, dX + 0.5, fl, fl + 2.45], isShop ? [-2.7, 1.5, fl, 2.92] : [gx - 0.55, gx + 0.55, 1.05, 2.4]];
    const uHoles = [[-0.48, 0.48, h1 + 0.14, h1 + 2.3]]; for (const s of [-1, 1]) uHoles.push([s * w * 0.27 - 0.46, s * w * 0.27 + 0.46, wy - 0.72, wy + 0.72]);
    band(c1, -2, h1, gHoles); band(c2, h1, h, uHoles);
    slab('roof:' + pick(ROOFC), w + 0.5, 0.24, d + 0.5, x, h + 0.12, z, ry); // corrugated zinc roof, painted or gone to rust
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; const tc = toon(pick(TRIM), {roughness:0.7}), shH = pick(TRIM), jc = pick(JOIN), dc = pick([0x3a2416, 0x1d3f2a, 0x5a1c1c, 0x2a3a6a, 0x4a2a1a]);
    const B = (m, px, py, pz, sx, sy, sz) => bx(G, m, px, py, pz, sx, sy, sz);
    B(toon(0x5a4030, {roughness:0.8}), 0, h1, f + 0.04, w, 0.2, 0.1); // floor beam
    const win = (cx, cy, ww, hh, mode) => { // window: room, casement, surround, shutters
      roomBack(G, cx, cy, ww, hh, f - FT + 0.012); casement(G, cx, cy, ww, hh, f - 0.14, jc); surround(G, f, cx, cy, ww, hh, true);
      const lw = ww / 2 + 0.02, lh = hh + 0.03;
      if (mode === 'grille') { for (let k = cx - ww / 2 + 0.07; k < cx + ww / 2 - 0.03; k += 0.115) B(A.iron, k, cy, f - 0.035, 0.02, hh - 0.02, 0.02); for (const y of [cy - hh / 2 + 0.12, cy + 0.08, cy + hh / 2 - 0.08]) B(A.iron, cx, y, f - 0.035, ww - 0.02, 0.03, 0.025);
        leaf(G, cx - ww / 2 + 0.02, cy, f - 0.26, 0, lw - 0.02, lh - 0.06, shH); return; } // one inner shutter closed behind the glass
      if (mode === 'fold') { leaf(G, cx - ww / 2 - 0.13, cy, f + 0.035, Math.PI, lw, lh, shH); leaf(G, cx + ww / 2 + 0.13, cy, f + 0.035, 0, lw, lh, shH); }
      else { const a = rand(1.0, 1.45), b = rand(1.0, 1.45); leaf(G, cx - ww / 2 + 0.01, cy, f - 0.03, -a, lw, lh, shH); leaf(G, cx + ww / 2 - 0.01, cy, f - 0.03, Math.PI + b, lw, lh, shH); }
      if (Math.random() < 0.18) leaf(G, cx - ww / 2 + 0.01, cy, f - 0.06, 0, lw - 0.01, lh, shH); // a leaf left closed
    };
    // upper floor: two windows and the balcony door, the balcony with its wrought-iron railing
    for (const s of [-1, 1]) win(s * w * 0.27, wy, 0.92, 1.44, w > 6.3 && Math.random() < 0.55 ? 'fold' : 'swing');
    { const ya = h1 + 0.14, hh = 2.16, cy = ya + hh / 2; roomBack(G, 0, cy, 0.96, hh, f - FT + 0.012); casement(G, 0, cy, 0.96, hh, f - 0.14, jc, 3); surround(G, f, 0, cy, 0.96, hh, false);
      for (const s of [-1, 1]) bx(G, A.paint, s * 0.235, ya + 0.36, f - 0.125, 0.38, 0.56, 0.05, jc); B(A.stone, 0, ya - 0.01, f - FT / 2 + 0.03, 0.98, 0.04, FT + 0.06); }
    if (!o.plain && !isShop && Math.random() < 0.75) { const bw = w * 0.8; // (shops keep their sign clear of a balcony)
      B(tc, 0, h1 + 0.12, f + 0.62, bw, 0.12, 1.24); B(tc, 0, h1 + 0.03, f + 1.22, bw, 0.1, 0.05);
      railX(G, -bw / 2 + 0.03, bw / 2 - 0.03, h1 + 0.18, f + 1.18, 0.95); for (const s of [-1, 1]) railZ(G, s * (bw / 2 - 0.03), f + 0.06, f + 1.18, h1 + 0.18, 0.95);
      for (const s of [-1, 1]) { const br = B(tc, s * w * 0.36, h1 - 0.35, f + 0.45, 0.08, 0.08, 1.1); br.rotation.x = -0.7; } }
    // street door: recessed panelled leaf, glazed transom with an iron fan, stone threshold
    { const ww = 1.0, hh = 2.45, ya = fl, dh = hh - 0.4, zd = f - FT + 0.09, P = A.paint;
      B(A.room, dX, ya + hh / 2, f - FT + 0.012, ww, hh, 0.02); surround(G, f, dX, ya + hh / 2, ww, hh, false);
      for (const s of [-1, 1]) bx(G, P, dX + s * (ww / 2 - 0.035), ya + hh / 2, zd, 0.07, hh, 0.1, jc); bx(G, P, dX, ya + dh + 0.03, zd, ww, 0.06, 0.1, jc); bx(G, P, dX, ya + hh - 0.03, zd, ww, 0.06, 0.1, jc);
      bx(G, P, dX, ya + dh / 2, zd + 0.01, ww - 0.12, dh, 0.05, dc);
      for (const [px, py, ph] of [[-1, 0.22, 0.3], [1, 0.22, 0.3], [-1, 0.64, 0.44], [1, 0.64, 0.44]]) bx(G, P, dX + px * 0.2, ya + dh * py, zd + 0.045, 0.3, dh * ph, 0.03, dc);
      bx(G, A.brass, dX + 0.32, ya + 1.02, zd + 0.07, 0.045, 0.045, 0.045, undefined, A.sph); bx(G, A.brass, dX, ya + 1.3, zd + 0.045, 0.2, 0.03, 0.012);
      bx(G, A.glass, dX, ya + dh + 0.2, zd, ww - 0.1, 0.3, 0.008); for (let k = -2; k <= 2; k++) { const r = bx(G, A.iron, dX + k * 0.08, ya + dh + 0.08, zd + 0.02, 0.015, 0.3, 0.015); r.rotation.z = -k * 0.32; r.position.y += 0.1; }
      B(A.stone, dX, ya - 0.02, f - FT / 2 + 0.06, ww + 0.14, 0.06, FT + 0.12); }
    if (!isShop) win(gx, 1.725, 1.1, 1.35, 'grille');
    // eaves: painted fascia with a scalloped valance (cenefa), gutter, downpipe
    if (!o.plain) { bx(G, A.paint, 0, h - 0.24, f + 0.03, w, 0.16, 0.04, shH); for (let k = -w / 2 + 0.14; k < w / 2 - 0.05; k += 0.24) bx(G, A.paint, k, h - 0.36, f + 0.03, 0.12, 0.1, 0.03, shH); }
    B(toon(0x6a6e72, {metalness:0.6, roughness:0.4}), 0, h - 0.1, f + 0.12, w, 0.12, 0.18); const dp = mesh(CG.cyl, toon(0x6a6e72, {metalness:0.6, roughness:0.4}), G, -w / 2 + 0.2, h / 2, f + 0.12); dp.scale.set(0.06, h, 0.06); dp.castShadow = false;
    if (Math.random() < 0.3) { OBJ.put(G, OBJ.cylTank(), rand(-1, 1), h + 0.24, rand(-2, 2), rand(0, 6)); } // roof water tank
    bake(G);
    if (!o.noCollide) E.obb(x, z, w, d, ry, 99);
    const nx = Math.round(Math.sin(ry)), nz = Math.round(Math.cos(ry));
    return {x, z, w, d, dir, h, nx, nz, fl, fx:x + nx * f, fz:z + nz * f};
  }
  // ------------------------------------------------------------------ the shops: a real sales room behind the rolling shutter, a wooden shopfront (bulkhead, display window, glazed door, transom lights) and merchandise in 3D that matches each trade
  const SHOPDEF = {
    'ALMACÉN':{wall:'#e8dcc0', dado:'#6a4a2a', frame:0x2f5a3a, floor:'checker', side:0xe8dcc0},
    'PANADERÍA':{wall:'#f2e6cc', dado:'#c89a5a', frame:0x8a5a2a, floor:'terra', side:0xf2e6cc},
    'FERRETERÍA':{wall:'#c8b89a', dado:'#5a5048', frame:0xc8203a, floor:'cement', side:0xd8d0c0, peg:1},
    'KIOSCO':{wall:'#f0e0a0', dado:'#1d5fb0', frame:0x1d5fb0, floor:'tile', side:0xf0e0a0},
    'CARNICERÍA':{wall:'#f4f4f0', dado:'#c8203a', frame:0x8a1c1c, floor:'tile', side:0xf4f4f0, tiles:1},
    'LIBRERÍA':{wall:'#e0d0b0', dado:'#4a2a1a', frame:0x1d3f2a, floor:'wood', side:0xe0d0b0},
    'VERDULERÍA':{wall:'#e8f0d8', dado:'#2f8a4a', frame:0x2f8a4a, floor:'cement', side:0xe8f0d8},
    'PIZZERÍA':{wall:'#f2e0c8', dado:'#c8203a', frame:0x1a1a1a, floor:'checker', side:0xf2e0c8, tiles:1},
    'FARMACIA':{wall:'#f6f6f2', dado:'#1ab060', frame:0xf2efe6, floor:'tile', side:0xf6f6f2, cross:1},
    'BAR NOTABLE':{wall:'#d8c8a8', dado:'#3a2214', frame:0x3a2214, floor:'checker', side:0xc8b898, wood:1, noPlat:1},
    'TALLER':{wall:'#b8bcc0', dado:'#3a4a5a', frame:0x2a3a6a, floor:'cement', side:0xb8bcc0, peg:1, noPlat:1},
    'MERCERÍA':{wall:'#f2dce0', dado:'#8a4a6a', frame:0x7a3fa0, floor:'wood', side:0xf2dce0},
  };
  const FLOORS = {};
  const floorMat = (k) => FLOORS[k] || (FLOORS[k] = (() => { // floor tiles of the sales rooms: damero (black and white), terracotta, cement, white tiles, planks
    const t = canvasTex(64, 64, (g, w, h) => {
      if (k === 'checker') for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#1c1c1c' : '#ece8de'; g.fillRect(i * 32, j * 32, 32, 32); }
      else if (k === 'terra') { g.fillStyle = '#a8502e'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(240,220,200,.6)'; g.fillRect(0, 31, w, 2); g.fillRect(31, 0, 2, h); }
      else if (k === 'wood') { for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(28,${rand(30, 40)}%,${rand(30, 40)}%)`; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y + 15, w, 1); } }
      else { g.fillStyle = k === 'tile' ? '#e8e8e4' : '#a8a49c'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, 31, w, 1); g.fillRect(31, 0, 1, h); g.fillRect(0, 63, w, 1); g.fillRect(63, 0, 1, h); }
      noiseOverlay(g, w, h, 0.05, 1); });
    t.repeat.set(4.2 / 0.6, (SD - FT) / 0.6); return stdMat({map:t, roughness:k === 'checker' || k === 'tile' ? 0.3 : 0.8}); })());
  const shopWall = (name, D) => canvasTex(256, 192, (g, w, h) => { // the back wall: paint, a dado, tiles, a pegboard or wood panelling
    g.fillStyle = D.wall; g.fillRect(0, 0, w, h);
    if (D.tiles) { g.fillStyle = 'rgba(0,0,0,.12)'; for (let x = 0; x < w; x += 12) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 12) g.fillRect(0, y, w, 1); }
    if (D.peg) { g.fillStyle = '#b89a6a'; g.fillRect(8, 14, w - 16, 112); g.fillStyle = 'rgba(40,24,10,.7)'; for (let x = 14; x < w - 10; x += 8) for (let y = 20; y < 122; y += 8) g.fillRect(x, y, 2, 2); }
    if (D.wood) { for (let x = 0; x < w; x += 32) { g.fillStyle = '#4a2a18'; g.fillRect(x, 0, 32, h); g.fillStyle = '#5a3420'; g.fillRect(x + 4, 10, 24, h - 20); } }
    g.fillStyle = D.dado; g.fillRect(0, h - 36, w, 36); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, h - 38, w, 2);
    if (D.cross) { g.fillStyle = '#1ab060'; g.fillRect(118, 6, 20, 52); g.fillRect(102, 22, 52, 20); }
    noiseOverlay(g, w, h, 0.05, 1); });
  function shop(hs, name, idx) { // the shop: a rolling shutter that opens when the owner is convinced, and a real shop behind it
    const ry = hs.dir * Math.PI / 2, lx = -0.6, cx = hs.fx + Math.cos(ry) * lx, cz = hs.fz - Math.sin(ry) * lx, fl = hs.fl, A = bag(), P = A.paint, D = SHOPDEF[name] || SHOPDEF['ALMACÉN'];
    const g = new THREE.Group(); g.position.set(cx + hs.nx * 0.05, 0, cz + hs.nz * 0.05); g.rotation.y = ry; scene.add(g);
    const SG = new THREE.Group(); SG.position.copy(g.position); SG.rotation.y = ry; scene.add(SG);
    const zW = -0.05, zR = zW - FT, zB = zW - SD, RW = 4.2, RH = 3.3 - fl, zM = (zR + zB) / 2, dep = zR - zB;
    // the sales room; its back wall is `inside`, which lights up as the shop reopens
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(RW, RH), stdMat({color:0xcfc6b6, emissive:0xffd890, emissiveIntensity:0}));
    inside.position.set(0, fl + RH / 2, zB + 0.02); g.add(inside); inside.material.map = inside.material.emissiveMap = shopWall(name, D);
    bx(SG, floorMat(D.floor), 0, fl - 0.05, zM, RW, 0.1, dep + 0.02); bx(SG, A.white, 0, 3.27, zM, RW, 0.05, dep);
    for (const s of [-1, 1]) bx(SG, P, s * (RW / 2 + 0.02), fl + RH / 2, zM, 0.04, RH, dep, D.side), bx(SG, P, s * (RW / 2 - 0.01), fl + 0.12, zM, 0.03, 0.24, dep, 0x3a3028);
    for (const x of [-1.1, 1.1]) { bx(SG, A.iron, x, 3.08, zM - 0.3, 0.012, 0.36, 0.012); bx(SG, A.lamp, x, 2.86, zM - 0.3, 0.13, 0.11, 0.13, undefined, A.sph); }
    // the shopfront in the reveal: posts, transom with lights, bulkhead with a raised panel, display glass, glazed door with kick panel and brass pull
    const fc = D.frame, zF = zW - 0.17, top = 2.92, ty = top - 0.38, by = fl + 0.55, dcx = 1.47, dw = 1.08;
    for (const x of [-2.06, 0.88, 2.06]) bx(SG, P, x, (fl + top) / 2, zF, 0.08, top - fl, 0.12, fc);
    bx(SG, P, 0, ty, zF, RW, 0.08, 0.13, fc); bx(SG, P, 0, top - 0.03, zF, RW, 0.06, 0.12, fc); bx(SG, A.glass, 0, (ty + top) / 2, zF, RW - 0.1, top - ty - 0.06, 0.01);
    for (const x of [-1.33, -0.6, 0.13, 1.47]) bx(SG, P, x, (ty + top) / 2, zF, 0.03, top - ty, 0.05, fc);
    bx(SG, P, -0.59, (fl + by) / 2, zF + 0.01, 2.9, by - fl, 0.12, fc); bx(SG, P, -0.59, (fl + by) / 2, zF + 0.075, 2.5, (by - fl) * 0.55, 0.025, fc);
    bx(SG, A.marble, -0.59, by + 0.015, zF + 0.02, 2.94, 0.03, 0.2); bx(SG, A.glass, -0.59, (by + ty) / 2, zF, 2.86, ty - by - 0.04, 0.012);
    { const zd = zF - 0.05; for (const s of [-1, 1]) bx(SG, P, dcx + s * (dw / 2 - 0.045), (fl + ty) / 2, zd, 0.09, ty - fl, 0.06, fc); bx(SG, P, dcx, ty - 0.06, zd, dw, 0.09, 0.06, fc);
      bx(SG, P, dcx, fl + 0.24, zd, dw - 0.1, 0.46, 0.06, fc); bx(SG, A.glass, dcx, (fl + 0.47 + ty - 0.1) / 2, zd, dw - 0.16, ty - fl - 0.57, 0.01); bx(SG, A.brass, dcx - dw / 2 + 0.17, fl + 1.05, zd + 0.05, 0.03, 0.42, 0.03); }
    bx(SG, A.stone, 0, fl + 0.005, zW - FT / 2, RW, 0.03, FT);
    // merchandise helpers (all in the shop's own frame: x across, y up from the floor, z negative into the room)
    const T = A.goods, Y = [0.1, 0.56, 1.0, 1.44, 1.88, 2.32], zS = zB + 0.22, plat = !D.noPlat, py = by + 0.02, pz = zF - 0.45;
    const K = (x, y, z, sx, sy, sz, c, geo, rx = 0, ryy = 0, rz = 0) => { const m = bx(SG, T, x, y, z, sx, sy, sz, c, geo); if (rx || ryy || rz) m.rotation.set(rx, ryy, rz); return m; };
    const cyl = (x, y, z, r, hg, c) => K(x, y + hg / 2, z, r, hg, r, c, A.cyl), ball = (x, y, z, r, c, k = 1) => K(x, y + r * k, z, r, r * k, r, c, A.sph);
    const can = (x, y, z, c) => { cyl(x, y, z, 0.034, 0.1, c); cyl(x, y + 0.1, z, 0.03, 0.006, 0xc0c0c0); };
    const jar = (x, y, z, c) => { cyl(x, y, z, 0.04, 0.11, c); cyl(x, y + 0.11, z, 0.042, 0.022, pick([0xc8a040, 0xc8203a, 0xf2f2f2])); };
    const bottle = (x, y, z, c, s = 1) => { cyl(x, y, z, 0.034 * s, 0.19 * s, c); K(x, y + 0.205 * s, z, 0.03 * s, 0.03 * s, 0.03 * s, c, A.sph); cyl(x, y + 0.21 * s, z, 0.012 * s, 0.08 * s, c); cyl(x, y + 0.29 * s, z, 0.014 * s, 0.02 * s, 0xc8a040); };
    const pack = (x, y, z, c, c2, sx = 0.085, sy = 0.15, sz = 0.06) => { K(x, y + sy / 2, z, sx, sy, sz, c); K(x, y + sy * 0.6, z + sz / 2 + 0.002, sx + 0.002, sy * 0.25, 0.003, c2); };
    const fill = (x0, x1, y, z, step, fn) => { for (let x = x0 + step / 2; x < x1 - step * 0.3; x += step * rand(0.95, 1.12)) fn(x, fl + y + 0.016, z); };
    const unit = (x0, x1, zc, dd, ys, col) => { const tp = ys[ys.length - 1] + 0.1, n = Math.max(1, Math.round((x1 - x0) / 1.3));
      for (let i = 0; i <= n; i++) bx(SG, P, x0 + (x1 - x0) * i / n, fl + tp / 2, zc, 0.04, tp, dd, col);
      for (const y of ys) bx(SG, P, (x0 + x1) / 2, fl + y, zc, x1 - x0 + 0.04, 0.03, dd, col); bx(SG, P, (x0 + x1) / 2, fl + tp + 0.03, zc + 0.02, x1 - x0 + 0.12, 0.06, dd + 0.06, col); };
    const counter = (x0, x1, zc, dd, hg, col, topM = A.marble) => { bx(SG, P, (x0 + x1) / 2, fl + hg / 2, zc, x1 - x0, hg, dd, col); bx(SG, P, (x0 + x1) / 2, fl + hg / 2, zc + dd / 2 + 0.012, x1 - x0 - 0.12, hg - 0.2, 0.02, col);
      bx(SG, topM, (x0 + x1) / 2, fl + hg + 0.02, zc, x1 - x0 + 0.06, 0.04, dd + 0.06); return fl + hg + 0.04; };
    const vitrine = (x0, x1, zc, dd, y, hg) => { bx(SG, A.glass, (x0 + x1) / 2, y + hg / 2, zc, x1 - x0, hg, dd); for (const s of [-1, 1]) bx(SG, A.brass, (x0 + x1) / 2, y + hg, zc + s * dd / 2, x1 - x0, 0.015, 0.015), bx(SG, A.brass, s < 0 ? x0 : x1, y + hg / 2, zc + dd / 2, 0.015, hg, 0.015); };
    const crate = (x, y, z, c, kind, tilt = 0) => { const Cg = new THREE.Group(); Cg.position.set(x, y, z); Cg.rotation.x = tilt; SG.add(Cg); // wooden crate heaped with produce
      for (const [px, pz, sx, sz] of [[0, -0.15, 0.46, 0.02], [0, 0.15, 0.46, 0.02], [-0.22, 0, 0.02, 0.3], [0.22, 0, 0.02, 0.3]]) bx(Cg, P, px, 0.07, pz, sx, 0.14, sz, 0xb08850); bx(Cg, P, 0, 0.01, 0, 0.44, 0.02, 0.3, 0x9a7444);
      const r = kind === 'big' ? 0.07 : kind === 'leaf' ? 0.085 : 0.042; for (let i = -0.2 + r; i < 0.2; i += r * 1.9) for (let j = -0.14 + r; j < 0.14; j += r * 1.9) bx(Cg, T, i + rand(-0.008, 0.008), 0.1 + r * 0.8 + rand(0, 0.03), j, r, r * (kind === 'leaf' ? 0.75 : 0.95), r, c, A.sph);
      if (kind === 'carrot') for (let i = -0.16; i < 0.18; i += 0.05) bx(Cg, T, i, 0.2, 0, 0.025, 0.2, 0.025, 0xe8701a, A.cone).rotation.x = Math.PI / 2 + rand(-0.3, 0.3); };
    const books = (x0, x1, y, z, dd = 0.17) => { for (let x = x0; x < x1 - 0.03;) { const t = rand(0.025, 0.06), hb = rand(0.18, 0.3), c = pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0x5a3a22, 0xe8e0d0, 0x3a3a3a, 0x7a3fa0, 0xc8603a, 0x2a6a8a]);
      const lean = Math.random() < 0.06 && x > x0 + 0.1 ? 0.25 : 0; K(x + t / 2, fl + y + 0.015 + hb / 2, z, t, hb, dd, c, undefined, 0, 0, lean); K(x + t / 2, fl + y + 0.015 + hb * 0.78, z + dd / 2 + 0.001, t + 0.001, 0.02, 0.002, 0xd8c070); x += t + 0.003 + lean * 0.12; } };
    const PAL = [0xc8203a, 0xf2c400, 0x1d5fb0, 0x2f8a4a, 0xe86a10, 0xf2f2f2, 0x7a3fa0, 0x2aa0c8];
    const GOODS = {
      'ALMACÉN'() { unit(-2.0, 2.0, zS, 0.36, Y, 0x6a4a2a);
        fill(-2, 2, Y[0], zS, 0.2, (x, y, z) => K(x, y + 0.14, z, 0.09, 0.14, 0.12, pick([0xd8c8a0, 0xc8b088, 0xe8e0d0]), A.sph));  // sacks of flour and sugar
        fill(-2, 2, Y[1], zS, 0.075, (x, y, z) => can(x, y, z, pick(PAL))); fill(-2, 2, Y[2], zS, 0.09, (x, y, z) => jar(x, y, z, pick([0xc83a1a, 0xe8a020, 0x6a8a2a, 0x8a3a5a, 0xe8d8a0])));
        fill(-2, 2, Y[3], zS, 0.075, (x, y, z) => bottle(x, y, z, pick([0x2a3a1a, 0x3a0a14, 0x1a3a2a, 0xc8a040]))); fill(-2, 2, Y[4], zS, 0.1, (x, y, z) => pack(x, y, z, pick([0xc8203a, 0xf2c400, 0x2f8a4a]), 0xf2f2f2));
        fill(-2, 2, Y[5], zS, 0.16, (x, y, z) => K(x, y + 0.08, z, 0.14, 0.16, 0.2, pick([0xb08850, 0xe8e0d0, 0xc8203a])));
        const ct = counter(-1.95, 0.45, -1.75, 0.55, 0.95, 0x6a4a2a); cyl(-1.5, ct, -1.75, 0.16, 0.1, 0xe8c040); cyl(-1.5, ct + 0.1, -1.75, 0.14, 0.08, 0xe8c858); cyl(-1.15, ct, -1.7, 0.1, 0.12, 0xd8a830);
        K(-0.3, ct + 0.08, -1.78, 0.22, 0.16, 0.18, 0xf2f2f2); cyl(-0.3, ct + 0.16, -1.78, 0.14, 0.01, 0xc0c0c0); K(-0.3, ct + 0.3, -1.86, 0.2, 0.18, 0.03, 0xc8203a);
        bx(SG, A.iron, -1.0, 2.98, -1.15, 1.6, 0.02, 0.02); for (let x = -1.7; x < -0.3; x += 0.13) { cyl(x, 2.6 - rand(0, 0.1), -1.15, 0.035, 0.36, pick([0x7a2a22, 0x8a3a2a, 0x6a2a1a])); cyl(x, 2.96, -1.15, 0.004, 0.06, 0xd8d0c0); }
        if (plat) { fill(-2.0, -0.95, 0, pz - 0.1, 0.085, (x, y, z) => bottle(x, py, z, pick([0x2a3a1a, 0x3a0a14]))); for (let r = 0; r < 3; r++) fill(-0.9 + r * 0.04, 0.2 - r * 0.04, 0, pz, 0.08, (x) => can(x, py + r * 0.1, pz, pick(PAL)));
          for (let i = 0; i < 4; i++) pack(0.35 + (i % 2) * 0.1, py + Math.floor(i / 2) * 0.15, pz - 0.05, 0xf2c400, 0xc8203a); jar(-0.4, py, pz + 0.18, 0xc83a1a); jar(-0.2, py, pz + 0.18, 0xe8a020); } },
      'PANADERÍA'() { unit(-2.0, 2.0, zS, 0.38, [0.1, 0.62, 1.12, 1.62, 2.1], 0xc89a5a);
        for (const y of [0.62, 1.12, 1.62]) fill(-2, 2, y, zS, 0.44, (x, yy, z) => { K(x, yy + 0.05, z, 0.4, 0.1, 0.32, 0xb08040); for (let k = -1; k <= 1; k++) K(x + k * 0.12, yy + 0.12, z + rand(-0.05, 0.05), 0.07, 0.055, 0.13, pick([0xc8883a, 0xb8762a, 0xd8a050]), A.sph, 0, rand(-0.3, 0.3)); });
        fill(-2, 2, 2.1, zS, 0.12, (x, y, z) => K(x, y + 0.14, z, 0.035, 0.3, 0.035, 0xd0a050, A.cyl, rand(-0.2, 0.2), 0, rand(-0.25, 0.25)));
        const ct = counter(-1.95, 0.45, -1.7, 0.6, 0.85, 0xf2efe6); vitrine(-1.9, 0.4, -1.7, 0.5, ct, 0.32);
        for (let x = -1.8; x < 0.3; x += 0.09) for (const z of [-1.82, -1.6]) Math.random() < 0.5 ? K(x, ct + 0.03, z, 0.04, 0.04, 0.04, 0xd89a40, A.arc, -Math.PI / 2, 0, rand(0, 3)) : (ball(x, ct, z, 0.035, 0xd8a050, 0.6), ball(x, ct + 0.035, z, 0.013, pick([0xc8203a, 0xf2c400, 0x5a2a1a])));
        if (plat) { for (const [x, c] of [[-1.7, 0xf2ead8], [-1.1, 0x5a2a1a], [-0.5, 0xf2c4c8]]) { cyl(x, py, pz, 0.03, 0.18, 0xf2f2f2); cyl(x, py + 0.18, pz, 0.18, 0.012, 0xf2f2f2); cyl(x, py + 0.19, pz, 0.15, 0.13, c); cyl(x, py + 0.32, pz, 0.15, 0.01, 0xf2f2f2); for (let a = 0; a < 6.2; a += 0.9) ball(x + Math.cos(a) * 0.1, py + 0.32, pz + Math.sin(a) * 0.1, 0.016, 0xc8203a); }
          K(0.1, py + 0.01, pz, 0.6, 0.02, 0.4, 0xb0b0b0); for (let x = -0.15; x < 0.38; x += 0.075) for (let z = pz - 0.14; z < pz + 0.16; z += 0.1) K(x, py + 0.04, z, 0.042, 0.042, 0.042, 0xd89a40, A.arc, -Math.PI / 2, 0, rand(0, 3));
          K(0.55, py + 0.14, pz - 0.1, 0.3, 0.14, 0.25, 0xa87838); for (let k = 0; k < 4; k++) K(0.5 + k * 0.03, py + 0.3, pz - 0.1, 0.03, 0.42, 0.03, 0xd0a050, A.cyl, 0.25, 0, -0.3 + k * 0.15); } },
      'FERRETERÍA'() { const zp = zB + 0.06;
        for (let i = 0; i < 26; i++) { const x = -1.8 + (i % 13) * 0.29, y = fl + 1.3 + Math.floor(i / 13) * 0.5, k = i % 5;
          if (k === 0) { K(x, y, zp, 0.03, 0.28, 0.03, 0x8a5a2a); K(x, y + 0.13, zp, 0.13, 0.04, 0.04, 0x5a5e62); }
          else if (k === 1) K(x, y, zp, 0.035, 0.24, 0.012, 0xa0a4a8);
          else if (k === 2) { K(x, y - 0.05, zp, 0.025, 0.12, 0.025, pick([0xc8203a, 0xf2c400, 0x1d5fb0]), A.cyl); K(x, y + 0.08, zp, 0.006, 0.16, 0.006, 0xb0b4b8, A.cyl); }
          else if (k === 3) K(x, y, zp + 0.02, 0.13, 0.13, 0.13, pick([0x2f8a4a, 0xe86a10]), A.ring, 0, 0, 0);
          else { K(x, y, zp, 0.26, 0.09, 0.006, 0xb8bcc0); K(x + 0.13, y, zp, 0.06, 0.09, 0.02, 0x8a2a1a); } }
        unit(-2.0, 2.0, zS + 0.03, 0.4, [0.1, 0.55], 0x5a5048); fill(-2, 2, 0.1, zS + 0.03, 0.2, (x, y, z) => { cyl(x, y, z, 0.085, 0.13, 0xe8e8e4); cyl(x, y + 0.13, z, 0.086, 0.012, pick(PAL)); K(x, y + 0.065, z + 0.086, 0.1, 0.06, 0.002, pick(PAL)); });
        fill(-2, 2, 0.55, zS + 0.03, 0.26, (x, y, z) => { cyl(x, y, z, 0.11, 0.2, pick([0x2a6a8a, 0xc8203a, 0x3a3a3a, 0xf2c400])); });
        for (const s of [-1, 1]) K(-1.7 + s * 0.2, fl + 1.0, -1.4, 0.04, 2.0, 0.05, 0x9a9ea2, undefined, -0.18); for (let y = 0.25; y < 1.9; y += 0.3) K(-1.7, fl + y, -1.4 - (y - 1.0) * 0.18, 0.4, 0.03, 0.04, 0x9a9ea2);
        const ct = counter(-0.9, 0.5, -1.75, 0.55, 0.95, 0x5a5048, toon(0x3a3028, {roughness:0.8})); K(-0.2, ct + 0.12, -1.75, 0.3, 0.22, 0.25, 0x5a6a7a); cyl(0.2, ct, -1.7, 0.09, 0.2, 0x2f8a4a);
        if (plat) { for (let r = 0; r < 3; r++) fill(-2.0 + r * 0.1, -0.9 - r * 0.1, 0, pz, 0.19, (x) => { cyl(x, py + r * 0.14, pz, 0.085, 0.14, 0xe8e8e4); cyl(x, py + r * 0.14 + 0.14, pz, 0.087, 0.01, pick(PAL)); K(x, py + r * 0.14 + 0.07, pz + 0.086, 0.1, 0.07, 0.002, pick(PAL)); });
          K(-0.5, py + 0.1, pz + 0.05, 0.45, 0.2, 0.22, 0xc8203a); K(-0.5, py + 0.21, pz + 0.05, 0.12, 0.03, 0.03, 0x1a1a1a); K(0.25, py + 0.06, pz, 0.24, 0.24, 0.24, 0x2f8a4a, A.ring, Math.PI / 2); K(0.25, py + 0.09, pz, 0.24, 0.24, 0.24, 0x2f8a4a, A.ring, Math.PI / 2); K(0.6, py + 0.04, pz - 0.1, 0.08, 0.08, 0.05, 0xc8a040); } },
      'KIOSCO'() { for (let r = 0; r < 7; r++) { const y = fl + 0.5 + r * 0.26; bx(SG, P, -0.5, y, zS + 0.05, 3.0, 0.02, 0.28, 0x1d5fb0).rotation.x = 0.35; fill(-2, 1.0, 0.5 + r * 0.26, zS + 0.05, 0.075, (x, yy, z) => K(x, y + 0.035, z + 0.02, 0.065, 0.025, 0.14, pick(PAL), undefined, 0.35)); }
        for (const [px, py2, pz2, sx, sy, sz] of [[1.55, 0.95, -0.22, 0.8, 1.9, 0.05], [1.17, 0.95, 0.05, 0.04, 1.9, 0.55], [1.93, 0.95, 0.05, 0.04, 1.9, 0.55], [1.55, 0.04, 0.05, 0.8, 0.08, 0.55]]) K(px, fl + py2, zS + pz2, sx, sy, sz, 0xf2f2f2); for (let r = 0; r < 5; r++) K(1.55, fl + 0.16 + r * 0.34, zS + 0.05, 0.74, 0.02, 0.5, 0xd8dce0); K(1.55, fl + 1.98, zS + 0.05, 0.8, 0.16, 0.56, 0xc8203a); bx(SG, A.glass, 1.55, fl + 0.95, zS + 0.33, 0.7, 1.72, 0.01);
        for (let r = 0; r < 5; r++) for (let x = 1.24; x < 1.86; x += 0.075) bottle(x, fl + 0.18 + r * 0.34, zS + 0.18, pick([0xc8203a, 0x2a1a10, 0xf2a020, 0x2f8a4a, 0x2aa0c8]), 0.95);
        const ct = counter(-1.95, 0.4, -1.65, 0.55, 0.95, 0x1d5fb0); for (let x = -1.8; x < 0.3; x += 0.22) { cyl(x, ct, -1.65, 0.07, 0.18, 0xe8eef2); for (let k = 0; k < 5; k++) ball(x + rand(-0.04, 0.04), ct + 0.02 + k * 0.03, -1.65 + rand(-0.03, 0.03), 0.02, pick(PAL)); }
        if (plat) { for (let i = 0; i < 9; i++) pack(-1.9 + (i % 3) * 0.18, py + Math.floor(i / 3) * 0.07, pz, 0xf2c400, 0x1a1a1a, 0.16, 0.06, 0.12); for (let x = -1.2; x < 0.0; x += 0.2) { cyl(x, py, pz, 0.07, 0.2, 0xe8eef2); for (let k = 0; k < 6; k++) ball(x + rand(-0.04, 0.04), py + 0.02 + k * 0.03, pz + rand(-0.03, 0.03), 0.02, pick(PAL)); }
          cyl(0.3, py, pz, 0.04, 0.3, 0xc8203a); ball(0.3, py + 0.3, pz, 0.13, 0xe8eef2); for (let k = 0; k < 8; k++) ball(0.3 + rand(-0.06, 0.06), py + 0.33 + rand(0, 0.12), pz + rand(-0.06, 0.06), 0.022, pick(PAL));
          for (let i = 0; i < 3; i++) { K(0.65, py + 0.02 + i * 0.012, pz - 0.05, 0.28, 0.01, 0.38, 0xe8e4d8); K(0.65, py + 0.025 + i * 0.012, pz - 0.18, 0.26, 0.002, 0.06, pick([0xc8203a, 0x1d5fb0])); } } },
      'CARNICERÍA'() { bx(SG, A.iron, 0, fl + 2.55, zB + 0.4, 3.8, 0.04, 0.04);
        for (let x = -1.6; x < 1.7; x += 0.55) { cyl(x, fl + 2.38, zB + 0.4, 0.006, 0.17, 0x9a9ea2); K(x, fl + 1.95, zB + 0.4, 0.17, 0.42, 0.1, pick([0x8a2020, 0x9a2a28, 0x7a1a1a]), A.sph); K(x, fl + 2.25, zB + 0.4, 0.13, 0.12, 0.09, 0xf0e0c8, A.sph); K(x + 0.03, fl + 1.75, zB + 0.45, 0.08, 0.16, 0.05, 0xf0e0c8, A.sph); }
        const ct = counter(-1.95, 0.55, -1.7, 0.7, 0.9, 0xf2f2f0); vitrine(-1.9, 0.5, -1.62, 0.5, ct, 0.28);
        for (let x = -1.8; x < 0.4; x += 0.2) { K(x, ct + 0.02, -1.72, 0.17, 0.025, 0.12, pick([0xa83030, 0xb83a38, 0x9a2a2a])); K(x, ct + 0.023, -1.66, 0.17, 0.02, 0.012, 0xf0e0c8); }
        for (let x = -1.8; x < 0.4; x += 0.06) K(x, ct + 0.03, -1.5, 0.024, 0.15, 0.024, x < -0.7 ? 0x9a3a2a : 0x3a1a1a, A.cyl, Math.PI / 2);
        K(1.4, fl + 0.4, -1.5, 0.6, 0.8, 0.6, 0x8a5a2a); K(1.4, fl + 0.84, -1.5, 0.62, 0.08, 0.62, 0xa87848); K(1.35, fl + 0.92, -1.5, 0.2, 0.08, 0.005, 0xb8bcc0);
        if (plat) { bx(SG, A.marble, -0.6, py + 0.02, pz, 2.6, 0.04, 0.5); for (let x = -1.7; x < 0.5; x += 0.32) { K(x, py + 0.06, pz, 0.26, 0.04, 0.18, pick([0xa83030, 0xb83a38])); for (let k = -2; k <= 2; k++) K(x + k * 0.05, py + 0.085, pz, 0.012, 0.012, 0.16, 0xf0e8dc); }
          bx(SG, A.iron, -0.6, ty - 0.1, pz + 0.1, 2.6, 0.02, 0.02); for (let x = -1.7; x < 0.5; x += 0.1) for (let k = 0; k < 3; k++) K(x, ty - 0.2 - k * 0.13, pz + 0.1, 0.025, 0.11, 0.025, 0x9a3a2a, A.cyl); } },
      'LIBRERÍA'() { unit(-2.0, 2.0, zS, 0.3, Y, 0x4a2a1a); for (const y of Y.slice(0, 5)) books(-1.98, 1.98, y, zS);
        K(-0.6, fl + 0.4, -1.35, 1.2, 0.04, 0.6, 0x5a3a22); for (const s of [-1, 1]) K(-0.6 + s * 0.55, fl + 0.19, -1.35, 0.05, 0.38, 0.5, 0x5a3a22);
        for (let x = -1.1; x < -0.1; x += 0.22) { let y = fl + 0.42; for (let k = 0, n = 2 + (Math.random() * 4 | 0); k < n; k++) { const hb = rand(0.025, 0.045); K(x + rand(-0.01, 0.01), y + hb / 2, -1.35, 0.17, hb, 0.24, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xe8e0d0]), undefined, 0, rand(-0.15, 0.15)); y += hb; } }
        if (plat) { for (let x = -1.9; x < 0.6; x += 0.32) { K(x, py + 0.13, pz - 0.1, 0.22, 0.3, 0.03, pick([0x8a2a2a, 0x1d3f5a, 0x2f5a3a, 0xc8a040, 0xc8603a, 0x2a6a8a]), undefined, -0.25); K(x, py + 0.04, pz - 0.02, 0.04, 0.08, 0.04, 0x4a2a1a); }
          for (let x = -1.7; x < 0.6; x += 0.6) { let y = py; for (let k = 0; k < 4; k++) { K(x, y + 0.02, pz + 0.17, 0.2, 0.04, 0.26, pick([0x8a2a2a, 0x1d3f5a, 0xe8e0d0, 0xc8a040]), undefined, 0, rand(-0.2, 0.2)); y += 0.04; } }
          cyl(0.55, py, pz + 0.15, 0.06, 0.02, 0x4a2a1a); cyl(0.55, py + 0.02, pz + 0.15, 0.01, 0.12, 0xc8a040); ball(0.55, py + 0.13, pz + 0.15, 0.12, 0x2a6aa8); K(0.55, py + 0.25, pz + 0.15, 0.13, 0.13, 0.13, 0xc8a040, A.ring, 0, Math.PI / 2); } },
      'VERDULERÍA'() { const PR = [[0xf28a10, 0], [0xc8201a, 0], [0x8ac83a, 0], [0xe8d020, 0], [0x8a6a3a, 0], [0x3a8a2a, 'leaf'], [0x6a2a5a, 0], [0xe8701a, 'carrot'], [0xe88a20, 'big']];
        for (let t = 0; t < 3; t++) { const y = fl + 0.45 + t * 0.42, z = zB + 0.3 + t * 0.0; K(0, y - 0.05, z + 0.1, 4.0, 0.04, 0.6, 0x8a6a42, undefined, 0.3); for (let x = -1.72; x < 1.8; x += 0.48) { const [c, k] = pick(PR); crate(x, y, z + 0.1, c, k, 0.3); } }
        for (let x = -1.72; x < 1.8; x += 0.48) K(x, fl + 0.35, zB + 0.4, 0.05, 0.7, 0.05, 0x8a6a42);
        bx(SG, A.iron, -1.0, 2.9, -1.2, 1.2, 0.02, 0.02); for (let x = -1.5; x < -0.5; x += 0.25) { cyl(x, 2.7, -1.2, 0.006, 0.2, 0xd8d0c0); for (let k = 0; k < 5; k++) K(x + (k - 2) * 0.03, 2.55, -1.2, 0.08, 0.08, 0.08, 0xe8d020, A.arc, 0, 0, Math.PI / 2 + (k - 2) * 0.2); }
        for (let x = -1.6; x < 0.6; x += 0.5) { const [c, k] = pick(PR); crate(x, fl, -1.6, c, k); } const ct = counter(0.75, 1.95, -1.9, 0.5, 0.9, 0x2f8a4a); K(1.3, ct + 0.06, -1.9, 0.25, 0.12, 0.2, 0xf2f2f2); cyl(1.3, ct + 0.12, -1.9, 0.12, 0.01, 0xc0c0c0);
        if (plat) for (let x = -1.8; x < 0.7; x += 0.48) { const [c, k] = pick(PR); crate(x, py, pz, c, k, 0.2); } },
      'PIZZERÍA'() { const pizza = (x, y, z, r, fa) => { cyl(x, y, z, r, 0.025, fa ? 0xe8b040 : 0xd8a050); if (fa) return; cyl(x, y + 0.025, z, r * 0.88, 0.004, 0xc8301a); for (let k = 0; k < 9; k++) { const a = rand(0, 6.3), d = rand(0, r * 0.75); ball(x + Math.cos(a) * d, y + 0.026, z + Math.sin(a) * d, r * 0.16, 0xf2e0a0, 0.25); }
          for (let k = 0; k < 7; k++) { const a = rand(0, 6.3), d = rand(0, r * 0.75); cyl(x + Math.cos(a) * d, y + 0.03, z + Math.sin(a) * d, r * 0.07, 0.006, pick([0x2a5a1a, 0x9a1a1a, 0x1a1a1a])); } };
        K(-1.35, fl + 0.45, zB + 0.62, 1.3, 0.9, 1.0, 0x9a4a2a); K(-1.35, fl + 0.9, zB + 0.62, 0.62, 0.48, 0.5, 0x9a4a2a, A.sph); K(-1.35, fl + 1.1, zB + 1.08, 0.38, 0.26, 0.1, 0x1a0c08); K(-1.35, fl + 1.02, zB + 1.07, 0.3, 0.06, 0.08, 0xf2801a); cyl(-1.6, fl + 1.3, zB + 0.45, 0.08, 1.9, 0x6a3a22);
        K(0.9, fl + 2.1, zB + 0.04, 1.6, 0.8, 0.03, 0x1a1a1a); for (let k = 0; k < 6; k++) K(0.75 + (k % 2) * 0.05, fl + 2.35 - k * 0.1, zB + 0.06, 1.0 - (k % 3) * 0.2, 0.025, 0.005, 0xf2f2f2);
        unit(0.2, 1.95, zS, 0.36, [0.1, 0.55, 1.0, 1.45], 0x5a3a22); fill(0.2, 1.95, 1.0, zS, 0.4, (x, y, z) => { for (let k = 0; k < 4; k++) K(x, y + 0.025 + k * 0.05, z, 0.34, 0.045, 0.34, 0xf2f2f0); });
        fill(0.2, 1.95, 1.45, zS, 0.08, (x, y, z) => bottle(x, y, z, pick([0x2a3a1a, 0x3a0a14, 0xc8203a])));
        const ct = counter(-1.95, 0.5, -1.65, 0.6, 0.95, 0xc8203a); for (const [x, fa] of [[-1.6, 0], [-1.05, 1], [-0.5, 0], [0.1, 0]]) { K(x, ct + 0.01, -1.65, 0.48, 0.02, 0.48, 0xb0b0b0, A.cyl); pizza(x, ct + 0.02, -1.65, 0.22, fa); }
        for (const x of [1.1, 1.6]) { cyl(x, fl, -1.3, 0.02, 0.7, 0x2a2a2a); cyl(x, fl + 0.7, -1.3, 0.17, 0.05, 0xc8203a); }
        if (plat) { cyl(-1.5, py, pz, 0.04, 0.22, 0xb0b0b0); cyl(-1.5, py + 0.22, pz, 0.26, 0.01, 0xb0b0b0); pizza(-1.5, py + 0.23, pz, 0.24); pizza(-0.85, py, pz, 0.2, 1);
          for (let k = 0; k < 5; k++) K(-0.2, py + 0.025 + k * 0.05, pz, 0.36, 0.045, 0.36, 0xf2f2f0, undefined, 0, k * 0.05); K(0.45, py + 0.02, pz, 0.42, 0.02, 0.36, 0xb08850); K(0.45, py + 0.025, pz + 0.3, 0.04, 0.03, 0.3, 0xb08850); pizza(0.45, py + 0.03, pz, 0.16); } },
      'FARMACIA'() { unit(-2.0, 2.0, zS, 0.3, Y.slice(0, 5), 0xf2efe6);
        for (const y of Y.slice(1, 5)) fill(-2, 2, y, zS, 0.07, (x, yy, z) => Math.random() < 0.7 ? pack(x, yy, z, 0xf6f6f2, pick([0x1ab060, 0x1d5fb0, 0xc8203a, 0xe86a10, 0x7a3fa0]), 0.06, rand(0.1, 0.16), 0.1) : bottle(x, yy, z, 0x8a4a10, 0.7));
        fill(-2, 2, Y[0], zS, 0.3, (x, y, z) => K(x, y + 0.12, z, 0.26, 0.24, 0.24, 0xf6f6f2));
        const ct = counter(-1.95, 0.5, -1.65, 0.55, 0.95, 0xf2efe6); vitrine(-1.9, 0.45, -1.6, 0.4, ct, 0.25); fill(-1.9, 0.45, ct - fl, -1.6, 0.12, (x, y, z) => pack(x, y, z, 0xf6f6f2, pick([0x1ab060, 0xe86a10, 0x1d5fb0]), 0.08, 0.1, 0.06));
        K(0.05, ct + 0.1, -1.7, 0.3, 0.2, 0.25, 0x3a3a3a); K(1.55, fl + 0.55, -1.0, 0.35, 1.1, 0.25, 0x1ab060); K(1.55, fl + 1.2, -0.87, 0.12, 0.02, 0.12, 0xf2f2f2, A.cyl, Math.PI / 2);
        if (plat) { for (let r = 0; r < 4; r++) fill(-2.0 + r * 0.08, -0.5 - r * 0.08, 0, pz, 0.12, (x) => pack(x, py + r * 0.13, pz, 0xf6f6f2, pick([0x1ab060, 0x2aa0c8, 0xf28aa0]), 0.1, 0.13, 0.08));
          for (const [x, c] of [[-0.25, 0x8a4a10], [0.15, 0x1d5fb0], [0.5, 0x2f8a4a]]) { cyl(x, py, pz, 0.09, 0.3, c); ball(x, py + 0.3, pz, 0.06, 0xc8a040); }
          K(-0.6, ty - 0.35, pz + 0.2, 0.36, 0.12, 0.03, 0x1ab060); K(-0.6, ty - 0.35, pz + 0.2, 0.12, 0.36, 0.031, 0x1ab060); cyl(-0.6, ty - 0.17, pz + 0.2, 0.004, 0.25, 0x3a3a3a); } },
      'BAR NOTABLE'() { bx(SG, A.mirror, 0, fl + 1.65, zB + 0.04, 3.4, 1.1, 0.02); unit(-1.8, 1.8, zS, 0.3, [1.0, 1.4, 1.8, 2.25], 0x3a2214);
        for (const y of [1.0, 1.4, 1.8]) fill(-1.8, 1.8, y, zS, 0.085, (x, yy, z) => bottle(x, yy, z, pick([0x2a3a1a, 0x3a0a14, 0xc8a040, 0xe8e0d0, 0x1a4a6a, 0xc84010]), rand(0.9, 1.15)));
        const ct = counter(-1.95, 1.0, -1.85, 0.6, 1.05, 0x3a2214); bx(SG, A.brass, -0.45, fl + 0.12, -1.53, 2.9, 0.03, 0.03);
        K(0.5, ct + 0.2, -1.95, 0.5, 0.38, 0.32, 0xc0c4c8); K(0.5, ct + 0.45, -1.95, 0.16, 0.14, 0.16, 0xc8a040, A.sph); for (let k = 0; k < 3; k++) cyl(0.36 + k * 0.14, ct, -1.72, 0.035, 0.05, 0xf2f2f2);
        for (let x = -1.7; x < 0.0; x += 0.38) cyl(x, ct, -1.85, 0.012, 0.32, 0xb0b4b8);
        const table = (x, z) => { cyl(x, fl, z, 0.12, 0.03, 0x1a1a1a); cyl(x, fl + 0.03, z, 0.025, 0.7, 0x1a1a1a); cyl(x, fl + 0.73, z, 0.32, 0.03, 0xece8e0); cyl(x + 0.1, fl + 0.76, z, 0.04, 0.05, 0xf2f2f2); cyl(x - 0.1, fl + 0.76, z + 0.05, 0.03, 0.11, 0xc8a040);
          for (const a of [0.4, 3.0]) { const sx = x + Math.cos(a) * 0.5, sz = z + Math.sin(a) * 0.5; cyl(sx, fl + 0.45, sz, 0.19, 0.03, 0x3a2214); for (let k = 0; k < 4; k++) K(sx + Math.cos(k * 1.57 + 0.78) * 0.13, fl + 0.23, sz + Math.sin(k * 1.57 + 0.78) * 0.13, 0.012, 0.46, 0.012, 0x2a1a10, A.cyl);
            K(sx + Math.cos(a) * 0.17, fl + 0.72, sz + Math.sin(a) * 0.17, 0.17, 0.2, 0.17, 0x2a1a10, A.ring, 0, -a + Math.PI / 2); } };
        table(-1.2, -0.85); table(0.0, -0.95); cyl(1.6, fl, -1.2, 0.03, 1.6, 0x3a2214); K(1.6, fl + 1.7, -1.2, 0.45, 0.1, 0.45, 0x3a2214, A.ring, Math.PI / 2); },
      'TALLER'() { const tire = (x, y, z, r = 0.3, rx = Math.PI / 2, ryy = 0) => K(x, y, z, r, r, r * 2, 0x1a1a1a, A.ring, rx, ryy);
        for (const [x, n] of [[-1.7, 5], [-1.15, 4], [1.7, 6]]) for (let k = 0; k < n; k++) tire(x, fl + 0.06 + k * 0.12, -2.25);
        for (let x = -0.6; x < 1.2; x += 0.62) { tire(x, fl + 1.95, zB + 0.12, 0.28, 0); cyl(x, fl + 2.2, zB + 0.06, 0.012, 0.12, 0x5a5e62); }
        const ct = counter(-0.7, 1.2, -2.25, 0.6, 0.9, 0x3a4a5a, toon(0x6a5a4a, {roughness:0.8})); K(0.9, ct + 0.1, -2.2, 0.12, 0.14, 0.18, 0x2a5a8a); K(0.0, ct + 0.04, -2.25, 0.5, 0.06, 0.15, 0xc8203a);
        K(-1.65, fl + 0.5, -1.6, 0.55, 1.0, 0.45, 0xc8203a); for (let k = 0; k < 6; k++) K(-1.65, fl + 0.13 + k * 0.155, -1.37, 0.5, 0.006, 0.01, 0x1a1a1a), K(-1.65, fl + 0.2 + k * 0.155, -1.37, 0.2, 0.018, 0.02, 0xc0c4c8);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) cyl(0.5 + k * 0.16 + r * 0.08, fl + r * 0.2, -1.45, 0.07, 0.2, pick([0xc8a020, 0x2a6a3a, 0xc8203a]));
        { const bxx = -0.75, bz = -0.75, by2 = fl + 0.34, wr = 0.33; for (const s of [-1, 1]) { K(bxx + s * 0.5, by2, bz, wr, wr, wr * 0.3, 0x1a1a1a, A.ring, 0, 0); K(bxx + s * 0.5, by2, bz, 0.03, 0.03, 0.04, 0xb0b4b8, A.cyl, Math.PI / 2); }
          const bar = (x0, y0, x1, y1, c = 0x1d5fb0) => { const L = Math.hypot(x1 - x0, y1 - y0); K((x0 + x1) / 2, (y0 + y1) / 2, bz, 0.025, L, 0.025, c, A.cyl, 0, 0, Math.atan2(x0 - x1, y1 - y0)); };
          bar(bxx - 0.5, by2, bxx - 0.05, by2 + 0.02); bar(bxx - 0.05, by2 + 0.02, bxx - 0.12, by2 + 0.5); bar(bxx - 0.5, by2, bxx - 0.12, by2 + 0.46); bar(bxx - 0.05, by2 + 0.02, bxx + 0.38, by2 + 0.48); bar(bxx - 0.12, by2 + 0.47, bxx + 0.38, by2 + 0.48); bar(bxx + 0.38, by2 + 0.48, bxx + 0.5, by2);
          K(bxx - 0.13, by2 + 0.57, bz, 0.2, 0.05, 0.09, 0x1a1a1a); bar(bxx + 0.38, by2 + 0.48, bxx + 0.35, by2 + 0.62, 0xb0b4b8); K(bxx + 0.35, by2 + 0.63, bz, 0.02, 0.44, 0.02, 0xb0b4b8, A.cyl, Math.PI / 2); } },
      'MERCERÍA'() { unit(-2.0, 2.0, zS, 0.3, Y, 0xf2efe6);
        for (const y of [Y[3], Y[4], Y[5]]) fill(-2, 2, y, zS, 0.06, (x, yy, z) => { cyl(x, yy, z, 0.022, 0.07, pick([...PAL, 0xf2c4c8, 0x8ad8c8, 0x5a3a22])); cyl(x, yy, z, 0.026, 0.008, 0xd8c8a0); cyl(x, yy + 0.07, z, 0.026, 0.008, 0xd8c8a0); });
        for (const y of [Y[1], Y[2]]) fill(-2, 2, y, zS, 0.09, (x, yy, z) => K(x, yy + 0.2, z, 0.07, 0.4, 0.26, pick([...PAL, 0xf2c4c8, 0x8ad8c8, 0xe8d8a8])));
        fill(-2, 2, Y[0], zS, 0.24, (x, y, z) => K(x, y + 0.1, z, 0.1, 0.1, 0.1, pick([0xd8c8a0, 0xf2c4c8, 0x8ad8c8]), A.sph));
        const ct = counter(-1.95, 0.4, -1.7, 0.55, 0.95, 0x8a4a6a); K(-0.9, ct + 0.003, -1.7, 1.5, 0.004, 0.03, 0xf2c400); for (let x = -1.7; x < 0.2; x += 0.3) { K(x, ct + 0.005, -1.6, 0.16, 0.006, 0.2, 0xf2f2f2); for (let k = 0; k < 4; k++) cyl(x - 0.045 + (k % 2) * 0.09, ct + 0.008, -1.65 + (k >> 1) * 0.09, 0.025, 0.006, pick(PAL)); }
        if (plat) { const mx = -1.5; cyl(mx, py, pz, 0.1, 0.02, 0x3a2a1a); cyl(mx, py, pz, 0.015, 0.8, 0x3a2a1a); K(mx, py + 1.05, pz, 0.17, 0.3, 0.12, pick([0xc8203a, 0x1d5fb0, 0x2f8a4a]), A.sph); cyl(mx, py + 1.32, pz, 0.04, 0.1, 0xe8d8c0); K(mx, py + 1.42, pz, 0.05, 0.04, 0.05, 0x3a2a1a, A.sph);
          for (let k = 0; k < 4; k++) K(-0.9 + k * 0.08, py + 0.25, pz - 0.05 + k * 0.03, 0.05, 0.5, 0.3, pick([...PAL, 0xf2c4c8]), undefined, 0, 0, 0.12);
          for (let r = 0; r < 3; r++) fill(-0.5 + r * 0.04, 0.4 - r * 0.04, 0, pz, 0.07, (x) => cyl(x, py + r * 0.075, pz + 0.1, 0.026, 0.07, pick([...PAL, 0xf2c4c8])));
          for (let k = 0; k < 5; k++) ball(0.5 + rand(-0.1, 0.1), py + (k > 2 ? 0.1 : 0), pz - 0.1 + rand(-0.1, 0.1), 0.06, pick([0xc8203a, 0xf2c4c8, 0x8ad8c8, 0xf2c400])); } },
    };
    if (plat) bx(SG, P, -0.59, by - 0.005, pz, 2.86, 0.05, 0.62, fc); // the display stand behind the glass
    (GOODS[name] || GOODS['ALMACÉN'])();
    for (const s of [-1, 1]) bx(SG, toon(0x6a6e72, {metalness:0.6, roughness:0.4}), s * 2.18, 1.5, 0.05, 0.07, 2.95, 0.1); // rolling-shutter guides
    bake(SG);
    // rolling shutter (closed until the owner is convinced), its box, the awning and the sign
    const shutter = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.9), stdMat({map:btex('shutter', 64, 64, (gg) => { gg.fillStyle = '#8a8e94'; gg.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 4) { gg.fillStyle = 'rgba(0,0,0,.25)'; gg.fillRect(0, y, 64, 1); } gg.fillStyle = 'rgba(30,30,30,.7)'; gg.font = 'bold 9px sans-serif'; gg.fillText('SE VENDE', 8, 35); }), metalness:0.5, roughness:0.4}));
    shutter.position.set(0, 1.5, 0.08); g.add(shutter);
    const box = mesh(CG.box, toon(0x5a5a5a, {metalness:0.5}), g, 0, 3.1, 0.2); box.scale.set(4.5, 0.35, 0.4);
    const aw = mesh(CG.box, stdMat({map:btex('awning' + idx % 4, 64, 16, (gg) => { for (let x = 0; x < 64; x += 8) { gg.fillStyle = (x / 8) % 2 ? '#f4f0e6' : ['#1d7a4a', '#c8203a', '#1d5fb0', '#e8a000'][idx % 4]; gg.fillRect(x, 0, 8, 16); } }), roughness:0.8}), g, 0, 2.95, 0.75); aw.scale.set(4.5, 0.05, 1.2); aw.rotation.x = 0.28;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.7), stdMat({map:BRAND.tex(name, {city:'ba', seed:idx, w:640, h:102, closed:true, brand:OWN[name], sub:OWN[name] ? 'DE ABUELO A NIETA' : SIGNART.SUB[name] || ''}), roughness:0.7})); sign.position.set(0, 3.7, 0.12); g.add(sign);
    return {g, inside, shutter, sign, name, open:0, opening:false, x:cx, z:cz, nx:hs.nx, nz:hs.nz, idx};
  }
  function openShop(s) {
    if (s.opening) return; s.opening = true;
    s.sign.material.map = BRAND.tex(s.name, {city:'ba', seed:s.idx, w:640, h:102, brand:OWN[s.name], sub:OWN[s.name] ? 'DE ABUELO A NIETA' : SIGNART.SUB[s.name] || '¡ABIERTO!'}); s.sign.material.needsUpdate = true;
    burst(E.confetti, s.x + s.nx * 1.5, 3, s.z + s.nz * 1.5, 50, 4, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]);
  }
  function Inst() { // instanced batches for the far city
    const parts = {};
    return {add(key, geo, mat, x, y, z, sx, sy, sz, ry = 0, color) { (parts[key] = parts[key] || {geo, mat, items:[]}).items.push([x, y, z, sx, sy, sz, ry, color]); },
      build() { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
        for (const k in parts) { const p = parts[k], im = Object.assign(new THREE.InstancedMesh(p.geo, p.mat, p.items.length), {userData:{still:1}}), tinted = p.items.some(it => it[7] !== undefined);
          p.items.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m.compose(v.set(it[0], it[1], it[2]), q, s.set(it[3], it[4], it[5])); im.setMatrixAt(i, m); if (tinted) im.setColorAt(i, it[7] !== undefined ? lin(it[7]) : white); });
          im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); } }};
  }
  function updScore() { // the scoreboard over the pitch
    if (!scoreC) return; const g = scoreC.g, w = 512, h = 128;
    g.fillStyle = '#0c0f12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c400'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 22px Oswald, Impact, sans-serif'; g.fillStyle = '#4ad07a'; g.fillText(T('ba.clubUs').toUpperCase(), 124, 34, 226); g.fillStyle = '#ff5a5a'; g.fillText(T('ba.clubThem').toUpperCase(), 388, 34, 226);
    g.font = 'bold 62px Oswald, Impact, sans-serif'; g.fillStyle = '#ffd84a'; g.fillText(String(goals || 0), 124, 86); g.fillText(String(them || 0), 388, 86); g.fillStyle = '#fff'; g.fillText(':', 256, 80);
    scoreC.t.needsUpdate = true;
  }
  // ------------------------------------------------------------------ the world
  const OWN = {'PIZZERÍA':'Don Valentino'};   /* the family pizzeria: opened by Valentina's grandfather, kept by her father Enzo (js/lang/roots.js) */
  const SHOPS = ['ALMACÉN', 'PANADERÍA', 'FERRETERÍA', 'KIOSCO', 'CARNICERÍA', 'LIBRERÍA', 'VERDULERÍA', 'PIZZERÍA', 'FARMACIA', 'BAR NOTABLE', 'TALLER', 'MERCERÍA'];
  const CARC = [0x8a1c1c, 0xdddddd, 0x2b4a8a, 0x6a6a6a, 0x2a6a4a, 0xc8b8a0, 0x1a1a1a, 0x7ab0d8];
  function world() {
    HB = []; PG = new THREE.Group(); scene.add(PG); BLK = []; shops = []; them = 0;
    const dv = {p:[], c:[]}, tri = (a, b, c, col) => { const k = lin(col); dv.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) dv.c.push(k.r, k.g, k.b); };
    const cords = [];
    const bunting = (x0, z0, x1, z1, y, cols) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.7), pts = []; for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * 0.8, z0 + (z1 - z0) * t]); }
      for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1]; tri(a, b, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.55, (a[2] + b[2]) / 2], cols[i % cols.length]); cords.push(...a, ...b); } };
    const laundry = (x0, z0, x1, z1, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 1.1), at = t => [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * 0.5, z0 + (z1 - z0) * t]; for (let i = 0; i < 8; i++) cords.push(...at(i / 8), ...at((i + 1) / 8));
      for (let i = 1; i < n; i++) { if (Math.random() < 0.3) continue; const t = i / n, a = at(t), b = at(t + 0.65 / L), hg = rand(0.5, 0.95), col = pick([0xffffff, 0xf2c400, 0x74acdf, 0xe86a10, 0xc8203a, 0xf28aa0]); tri(a, b, [b[0], b[1] - hg, b[2]], col); tri(a, [b[0], b[1] - hg, b[2]], [a[0], a[1] - hg, a[2]], col); } };
    // ---- ground: paving everywhere, cobbled streets, two avenues with old tram rails, the ramp down to the quay, the hill park
    plane(-900, 900, -900, 57, BATEX.mat('asphalt', 300, 160), -0.06);
    plane(X0 - 6, X1 + 6, Z0 - 2, 57, BATEX.mat('vereda', 44, 50, {color:0xf0ece6}), 0.004);
    terr(-420, 420, 57, 77, BATEX.mat('quay', 240, 6), 0.004, 2, 12);   // the riverside promenade: big granite slabs
    plane(-300, 300, -5.4, 5.4, BATEX.mat('cobble', 180, 3.3), 0.012);                                   // calle Magallanes
    for (const x of [-36, 36]) plane(x - 4.4, x + 4.4, -53, 57, BATEX.mat('cobble', 2.7, 33), 0.011);   // side streets
    plane(-7, 7, -41, 43.6, BATEX.mat('cobble', 4.2, 25.6, {color:0xe8dcc8}), 0.0115);                     // Caminito (pedestrian)
    plane(-300, 300, -53, -43.6, BATEX.mat('asphalt', 100, 1.6), 0.013); plane(-300, 300, 43.6, 53.4, BATEX.mat('asphalt', 100, 1.6), 0.013); // avenues
    { const steel = toon(0x8a8e92, {metalness:0.8, roughness:0.35}); for (const zc of [-48.3, 48.5]) for (const o of [-0.72, 0.72]) { const r = mesh(CG.box, steel, PG, 0, 0.02, zc + o); r.scale.set(600, 0.03, 0.07); r.castShadow = false; }
      for (const zc of [-48.3, 48.5]) for (let x = -296; x < 300; x += 8) { const d = mesh(CG.box, toon(0xe8e4d8), PG, x, 0.016, zc + (zc < 0 ? 3.0 : -3.2)); d.scale.set(3, 0.01, 0.14); d.castShadow = false; } }
    { const g = new THREE.RingGeometry(0.01, HILL.r + 0.5, 48, 12); g.rotateX(-Math.PI / 2); g.translate(HILL.x, 0, HILL.z); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, Hgt(p.getX(i), p.getZ(i)) + 0.02); uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } g.computeVertexNormals(); const m = new THREE.Mesh(g, BAP.M('grass')); m.receiveShadow = true; scene.add(m); } // the hill: a round lawn
    plane(-68, -22, -90, -56, surf('dirt', 10, 8, {color:0xd0b890}), 0.008);                      // the feria ground
    // ---- trees (plane trees and violet jacarandás), street lamps
    const barkM = surf('bark', 1, 1), leafM = [0xb0d090, 0xa0c880, 0xc0dca0].map(c => surf('leaves', 1.5, 1.5, {color:c})), jac = [0xa98bd6, 0x9a78c8, 0xb89ae0].map(c => toon(c, {roughness:0.9}));
    const tree = (x, z, s = 1, violet) => { const g = VEG.tree({h:5.6 * s, r:2.3 * s, tr:0.24 * s, mat:violet ? VEG.bloom(0xb890f0) : null, mat2:violet ? VEG.bloom(0x9a78dc) : null, color:violet ? null : 0xa8cc90, sprigColor:violet ? 0x9ab878 : 0xa8cc90, sprigs:violet ? 8 : 20}); g.rotation.y = Math.random() * 6; g.position.set(x, Hgt(x, z), z); bake(g); E.circle(x, z, 0.3 * s); }; // tipas and blossoming jacarandas
    const farol = (x, z) => { BAP.farol(x, Hgt(x, z), z); E.circle(x, z, 0.2); };   // cast-iron farola (js/baprops.js)
    // ---- the barrio: eight blocks of conventillos with raised pavements ("veredas altas"), shops spread over all of them
    const D = 9;
    const block = (x0, x1, z0, z1, sides, nShops, walks) => {
      const specs = [], run = (a, b, fixed, dir) => { let p = a; while (b - p > 5.5) { let w = rand(6.5, 9.5); if (b - p - w < 5.5) w = b - p; const c = p + w / 2; specs.push(dir % 2 ? [fixed, c, w, dir] : [c, fixed, w, dir]); p += w; } };
      const n = sides.includes('n'), s = sides.includes('s');
      if (n) run(x0, x1, z0 + D / 2, 2); if (s) run(x0, x1, z1 - D / 2, 0);
      const za = z0 + (n ? D : 0), zb = z1 - (s ? D : 0);
      if (sides.includes('w')) run(za, zb, x0 + D / 2, 3); if (sides.includes('e')) run(za, zb, x1 - D / 2, 1);
      const cand = shuffle(specs.map((_, i) => i).filter(i => specs[i][2] <= 11)).slice(0, nShops);
      specs.forEach(([hx, hz, w, dir], i) => { const isShop = cand.includes(i) && shops.length < SHOPS.length, hs = conventillo(hx, hz, w, D, dir, {shop:isShop, fl:walks.includes('senw'[dir]) ? 0.32 : 0.012}); if (isShop) shops.push(shop(hs, SHOPS[shops.length], shops.length)); });
      const W = 2.6, sw = (a, b, c, d) => { slab('walk', b - a, 0.82, d - c, (a + b) / 2, -0.09, (c + d) / 2); E.box(a, b, c, d, 0.32); };
      if (walks.includes('n')) sw(x0 - (walks.includes('w') ? W : 0), x1 + (walks.includes('e') ? W : 0), z0 - W, z0);
      if (walks.includes('s')) sw(x0 - (walks.includes('w') ? W : 0), x1 + (walks.includes('e') ? W : 0), z1, z1 + W);
      if (walks.includes('w')) sw(x0 - W, x0, z0, z1); if (walks.includes('e')) sw(x1, x1 + W, z0, z1);
      BLK.push([x0, x1, z0, z1]);
    };
    for (const [z0, z1] of [[-41, -8], [8, 41]]) {
      block(7, 29, z0, z1, 'nsew', 2, 'nse'); block(-29, -7, z0, z1, 'nsew', 2, 'nsw');
      block(43, 69.5, z0, z1, 'nsw', 1, 'nsw'); block(-69.5, -43, z0, z1, 'nse', 1, 'nse');
    }
    // parked cars, taxis and colectivos by the kerbs
    const park = (x, z, ry, type) => { const t = type || pick(['sedan', 'sedan', 'suv', 'taxiBA', 'pickup', 'sedan']), v = makeVehicle(t, t === 'taxiBA' ? 0x141414 : t === 'colectivo' ? pick([0xc81e2a, 0x1d5fa8, 0x2f8a4a]) : pick(CARC), {lod:1});
      v.g.position.set(x, 0, z); v.g.rotation.y = ry; bake(v.g); E.obb(x, z, t === 'colectivo' ? 2.6 : 1.9, v.dims.L + 0.1, ry, t === 'colectivo' ? 3.3 : 1.7); };
    for (const s of [-1, 1]) { for (let x = 12; x < 66; x += rand(6.5, 11)) { if (Math.abs(x - 36) < 8) continue; if (Math.random() < 0.7) park(s * x, -4.25, Math.PI / 2); if (Math.random() < 0.7) park(-s * x, 4.25, -Math.PI / 2); }
      for (let z = -36; z < 38; z += rand(7, 12)) { if (Math.abs(z) < 9) continue; if (Math.random() < 0.6) park(s * 36 + 3.3, z, 0); if (Math.random() < 0.45) park(s * 36 - 3.3, z, Math.PI); } }
    for (let x = -62; x < 64; x += rand(8, 14)) { if (Math.abs(x) < 10 || Math.abs(Math.abs(x) - 36) < 7) continue; if (Math.random() < 0.6) park(x, 44.7, -Math.PI / 2); if (Math.random() < 0.5) park(x, -44.7, Math.PI / 2); }
    park(-18, -51.2, -Math.PI / 2, 'colectivo'); park(20, 51.4, Math.PI / 2, 'colectivo');
    for (const [x, z] of [[-13, -51.9], [24, 52.2]]) { const g = toon(0x2a3a4a, {metalness:0.5}); mesh(CG.cyl, g, PG, x, 1.3, z).scale.set(0.05, 2.6, 0.05); const sg = mesh(CG.box, stdMat({map:textTex(['COLECTIVO', '29 · 64 · 152'], {w:128, h:96, bg:'#1d5fa8', color:'#fff', size:22})}), PG, x, 2.3, z); sg.scale.set(0.9, 0.7, 0.05); E.circle(x, z, 0.1); }
    // lamps and trees along the streets
    for (const s of [-1, 1]) { for (let x = 12; x < 68; x += 14) { farol(s * x, -6.6); farol(s * x + 7, 6.6); } for (let z = -34; z < 40; z += 17) { farol(s * 31.2, z); farol(s * 40.8, z + 8); }
      for (let x = 10; x < 70; x += 12) { if (Math.abs(x - 36) < 6) continue; tree(s * x + 3, 55, 1, x % 24 === 10); tree(s * x, -54.6, 0.9, x % 24 !== 10); } }
    // ---- Caminito: bunting, laundry between the houses, painters' boards, café tables, a tango stage, crates to climb
    for (let z = -38; z <= 40; z += 7.5) bunting(-7, z, 7, z + rand(-1, 1), 6.6, z % 15 ? [0x74acdf, 0xffffff, 0x74acdf, 0xf6b40e] : [0xc8203a, 0xf2c400, 0x1d5fb0, 0x2f8a4a, 0xffffff]);
    for (const s of [-1, 1]) for (const z of [-30, -18, 16, 30]) laundry(s * 29, z, s * 43, z + rand(-1.5, 1.5), 5.6);
    const board = (x, z, ry, i) => { const g = new THREE.Group(), fr = toon(0x4a3424, {roughness:0.8}); const pn = mesh(CG.box, stdMat({map:mural(i), roughness:0.8}), g, 0, 1.45, 0); pn.scale.set(2.2, 1.3, 0.06); for (const k of [-0.95, 0.95]) mesh(CG.box, fr, g, k, 0.75, 0).scale.set(0.07, 1.5, 0.07); mesh(CG.box, fr, g, 0, 2.13, 0).scale.set(2.3, 0.07, 0.09); g.position.set(x, 0, z); g.rotation.y = ry; bake(g); E.obb(x, z, 2.3, 0.3, ry, 2.2); };
    [[-5.6, -34, 1.57], [5.6, -14, -1.57], [-5.6, 14, 1.57], [5.6, 33, -1.57], [-5.6, 28, 1.57], [5.6, -31, -1.57]].forEach(([x, z, ry], i) => board(x, z, ry, i));
    const cafe = (x, z) => { BAP.cafe(x, z, rand(0, 6), pick(['#c8203a', '#1d5fb0', '#e8a000', '#2f8a4a'])); E.circle(x, z, 0.5, 0.78); };   // bistro set under a parasol (js/baprops.js)
    [[-4.8, -20], [4.6, -6.5], [-4.6, 7.5], [4.8, 20], [-4.8, 36], [4.8, 10.5], [-4.6, -9.5]].forEach(([x, z]) => cafe(x, z));
    slab('wood', 6, 0.9, 4, 0, -0.05, -25, 0, 1.2); E.box(-3, 3, -27, -23, 0.4); BAP.stage(0, -25);                                               // tango stage (0.4 m)
    { const bd = mesh(CG.box, stdMat({map:textTex(['TANGO', 'a la gorra'], {w:512, h:256, bg:'#7a1c22', color:'#f2c400', size:84}), roughness:0.8}), PG, 0, 2.0, -27.05); bd.scale.set(6, 3.2, 0.12); E.box(-3, 3, -27.2, -26.95, 3.6);
      const ch = toon(0x2a1a12); mesh(CG.box, ch, PG, 1.9, 0.85, -26.2).scale.set(0.45, 0.06, 0.45); mesh(CG.box, ch, PG, 1.9, 1.15, -26.42).scale.set(0.45, 0.6, 0.05); mesh(CG.box, toon(0x111111), PG, 1.9, 1.0, -26.15).scale.set(0.34, 0.24, 0.2); } // the bandoneón on its chair
    const crateM = stdMat({map:crateT(), roughness:0.9});
    const stack = (x, z, sz, n, unit = 0.4, base) => { const y0 = base === undefined ? Hgt(x, z) : base; for (let j = 0; j < n; j++) { const m = mesh(CG.box, crateM, PG, x + (j % 2 ? 0.03 : -0.02), y0 + unit * (j + 0.5), z + (j % 2 ? -0.03 : 0.02)); m.scale.set(sz, unit - 0.015, sz); } E.box(x - sz / 2, x + sz / 2, z - sz / 2, z + sz / 2, y0 + unit * n); };
    [[-5.7, 22, 2], [-5.7, 23.3, 4], [-4.5, 23.3, 2], [5.6, -37, 2], [5.6, -38.3, 4], [4.3, -38.4, 6], [5.6, 2.5, 2]].forEach(([x, z, n]) => stack(x, z, 1.2, n)); // walk / jump up the stacks
    // scaffolding against a house being repainted: steps of planks and a deck 2 m above the street
    { const x0 = 29, x1 = 30.7, pole = toon(0x8a8e92, {metalness:0.7, roughness:0.4}); for (let k = 0; k < 5; k++) { slab('wood', 1.7, 0.4 * (k + 1), 0.5, 29.85, 0.2 * (k + 1), 13.25 + k * 0.5, 0, 1.2); E.box(x0, x1, 13 + k * 0.5, 13.5 + k * 0.5, 0.4 * (k + 1)); }
      slab('wood', 1.7, 0.12, 11, 29.85, 2.0 - 0.06, 21, 0, 1.2); E.box(x0, x1, 15.5, 26.5, 2.0);
      for (let z = 15.5; z <= 26.6; z += 2.75) { for (const x of [x0 + 0.05, x1 - 0.05]) mesh(CG.cyl, pole, PG, x, 2.4, z).scale.set(0.03, 4.8, 0.03); { const cb = mesh(CG.cyl, pole, PG, 29.85, 4.3, z); cb.scale.set(0.02, 1.7, 0.02); cb.rotation.z = Math.PI / 2; } }
      const rl = mesh(CG.box, pole, PG, x1 - 0.05, 3.0, 21); rl.scale.set(0.04, 0.04, 11); slab('wood', 1.7, 0.1, 11, 29.85, 4.4, 21, 0, 1.2);
      for (const [px, pz, c] of [[30.2, 18, 0xc8203a], [29.6, 24, 0x1d5fb0], [30.3, 22.5, 0xf2c400]]) { mesh(CG.cyl, toon(c, {roughness:0.5}), PG, px, 2.18, pz).scale.set(0.16, 0.3, 0.16); } }
    // ---- north: the club, its futsal pitch, the feria (market) to the west and the hill park with a mirador to the east
    clubZone(tree, farol, stack);
    // ---- south: avenue, ramp, the quay of the Riachuelo with moored boats, containers and crates to climb
    riverside(tree, farol, stack, crateM);
    // ---- what lies beyond: streets and houses of the barrio, the stadium, the city, the port
    backdrop(tree);
    // merge and bake everything static
    const geos = vxMerge(HB), HM = {walk:() => BATEX.mat('vereda', 1, 1, {color:0xf4f0ea}), wood:() => BATEX.mat('planks', 1, 1, {roughness:0.8}), stone:() => surf('granite', 1, 1), stucco:() => surf('stucco', 1, 1, {color:0xf0f0ea, roughness:0.8})};
    for (const k in geos) { const m = new THREE.Mesh(geos[k], HM[k] ? HM[k]() : k.startsWith('roof:') ? BATEX.mat(k, 1, 1, {roughness:0.6, metalness:0.25}) : BATEX.mat('zinc:' + k, 1, 1, {roughness:0.55, metalness:0.15})); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dv.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(dv.c, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide})));
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color:lin(0x2a2a2a)}))); }
    BAP.flush(); bake(PG); flushBake();
    E.bounds = [X0 + 1, X1 - 1, Z0 + 9.6, 73.6];
  }
  function clubZone(tree, farol, stack) {
    const Zc = Z0 + 4;
    slab('stucco', 34, 8, 8, 0, 4, Zc, 0, 4); E.box(-17, 17, Zc - 4, Zc + 4, 99);
    { const G = new THREE.Group(), gr = toon(0x1d7a4a, {roughness:0.6}), win = BAWIN || (BAWIN = stdMat({map:getTex('window'), roughness:0.15})), wh = toon(0xf2efe6);
      mesh(CG.box, gr, G, 0, 0.6, Zc + 4.03).scale.set(34, 1.2, 0.06); mesh(CG.box, gr, G, 0, 8.15, Zc).scale.set(34.6, 0.3, 8.6);
      for (let x = -14; x <= 14; x += 4) { if (Math.abs(x) < 3) continue; mesh(CG.box, win, G, x, 4.9, Zc + 4.03).scale.set(1.3, 1.7, 0.05); mesh(CG.box, wh, G, x, 3.95, Zc + 4.07).scale.set(1.6, 0.1, 0.16); }
      mesh(CG.box, toon(0x3a2416), G, 0, 1.3, Zc + 4.04).scale.set(2.4, 2.6, 0.08); mesh(CG.box, gr, G, 0, 2.85, Zc + 4.5).scale.set(3.6, 0.1, 1.1);
      G.traverse(m => { if (m.isMesh) m.castShadow = false; }); bake(G); }
    const cs = new THREE.Mesh(new THREE.PlaneGeometry(22, 1.6), stdMat({map:textTex('CLUB SOCIAL Y DEPORTIVO LA ESPERANZA · 1921', {w:1024, h:76, bg:'#1d7a4a', color:'#ffffff', size:40})})); cs.position.set(0, 6.9, Zc + 4.06); scene.add(cs);
    for (const s of [-1, 1]) { mesh(CG.cyl, toon(0xdddddd, {metalness:0.7}), PG, s * 15, 10.2, Zc).scale.set(0.05, 4, 0.05); const fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.1), stdMat({map:flagTex('ar'), side:THREE.DoubleSide})); fl.position.set(s * 15 + 0.95, 11.5, Zc); scene.add(fl); }
    // perimeter wall of the club with murals
    for (const s of [-1, 1]) { slab('stucco', 54, 3.2, 0.5, s * 44, 1.6, Z0 + 8.2, 0, 4); for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 2.4), stdMat({map:mural(i + (s > 0 ? 1 : 0)), roughness:0.85})); m.position.set(s * (24 + i * 12.5), 1.6, Z0 + 8.47); scene.add(m); } }
    // the pitch: striped turf with all the markings
    // the pitch: a real mown lawn: roller stripes with soft edges, blade-level texture, big patches of colour, worn and dusty areas by the goals, the centre and the touchlines, chalk lines that are rough-edged and eaten by the turf
    const TW = 2048, TH = 1280, PXM = TW / (2 * FW + 4), PYM = TH / (2 * FD + 4), TX = v => (v + FW + 2) * PXM, TY = v => (v + FD + 2) * PYM;
    const turf = btex('turf2', TW, TH, (g, w, h) => {
      const rnd = (a, b) => a + Math.random() * (b - a);
      g.fillStyle = '#1f5f2a'; g.fillRect(0, 0, w, h);
      // roller stripes (3 m wide) with a soft gradient across each, as a mower leaves them
      const sw = 3 * PXM; for (let k = 0, x = 0; x < w; x += sw, k++) { const gr = g.createLinearGradient(x, 0, x + sw, 0), lt = k % 2; gr.addColorStop(0, lt ? 'rgba(150,215,90,.035)' : 'rgba(0,40,10,.035)'); gr.addColorStop(0.5, lt ? 'rgba(170,230,100,.05)' : 'rgba(0,50,15,.05)'); gr.addColorStop(1, lt ? 'rgba(150,215,90,.035)' : 'rgba(0,40,10,.035)'); g.fillStyle = gr; g.fillRect(x, 0, sw + 1, h); }
      // large soft patches: yellowish dry grass and darker lush grass
      for (let i = 0; i < 40; i++) { const x = rnd(0, w), y = rnd(0, h), r = rnd(120, 340), gr = g.createRadialGradient(x, y, 0, x, y, r), dry = Math.random() < 0.5; gr.addColorStop(0, dry ? 'rgba(150,160,70,.035)' : 'rgba(10,60,20,.035)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
      // worn, dusty ground: in front of each goal, the penalty spots, the centre circle, along both touchlines
      const wear = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); const gr = g.createRadialGradient(0, 0, 0, 0, 0, rx); gr.addColorStop(0, `rgba(150,118,70,${a})`); gr.addColorStop(0.6, `rgba(120,110,60,${a * 0.45})`); gr.addColorStop(1, 'rgba(120,110,60,0)'); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, rx, 0, 7); g.fill(); g.restore(); };
      for (const sg of [-1, 1]) { wear(TX(sg * (FW - 1.4)), TY(0), 4 * PXM, 3 * PYM, 0.07); }
      
      // a very fine, soft grain only (no individual blades): the lawn reads as smooth and even
      noiseOverlay(g, w, h, 0.035, 2);
      // chalk lines: slightly rough, then worn by the grass growing through them
      const lw = 0.1 * PXM; g.lineCap = 'butt'; g.strokeStyle = 'rgba(245,247,240,.93)'; g.fillStyle = 'rgba(245,247,240,.93)'; g.lineWidth = lw;
      const seg = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
      g.strokeRect(TX(-FW), TY(-FD), TX(FW) - TX(-FW), TY(FD) - TY(-FD)); seg(TX(0), TY(-FD), TX(0), TY(FD));
      g.beginPath(); g.ellipse(TX(0), TY(0), 3 * PXM, 3 * PYM, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(TX(0), TY(0), 0.14 * PXM, 0.14 * PYM, 0, 0, 7); g.fill();
      for (const sg of [-1, 1]) { const x0 = TX(sg * FW), x1 = TX(sg * (FW - 6)), xs = TX(sg * (FW - 3.2));       // penalty area 6 m x 10 m (futsal), second-penalty mark, goal area line
        g.beginPath(); g.moveTo(x0, TY(-5)); g.lineTo(x1, TY(-5)); g.lineTo(x1, TY(5)); g.lineTo(x0, TY(5)); g.stroke();
        for (const zz of [-1, 1]) { const a0 = sg < 0 ? (zz < 0 ? 0 : -0.5 * Math.PI) : (zz < 0 ? 0.5 * Math.PI : Math.PI); g.beginPath(); g.ellipse(x0, TY(zz * FD), 0.9 * PXM, 0.9 * PYM, 0, a0, a0 + 0.5 * Math.PI); g.stroke(); } }
      for (let i = 0; i < 26000; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = Math.random() < 0.5 ? 'rgba(45,120,45,.55)' : 'rgba(40,100,40,.4)'; if (nearLine(x, y)) g.fillRect(x, y, rnd(1, 3), rnd(1, 3)); }
      
      function nearLine(x, y) { const e = lw * 0.75, inX = (v) => Math.abs(x - TX(v)) < e, inY = (v) => Math.abs(y - TY(v)) < e, bx = x > TX(-FW) - e && x < TX(FW) + e, by = y > TY(-FD) - e && y < TY(FD) + e;
        if (inX(-FW) || inX(FW) || inX(0)) return by; if (inY(-FD) || inY(FD)) return bx; for (const sg of [-1, 1]) { if (inX(sg * (FW - 6)) && Math.abs(y - TY(0)) < 5 * PYM + e) return true; if (inY(-5) || inY(5)) { const xa = TX(sg * FW), xb = TX(sg * (FW - 6)); if (x > Math.min(xa, xb) - e && x < Math.max(xa, xb) + e) return true; } }
        const rr = Math.hypot((x - TX(0)) / PXM, (y - TY(0)) / PYM); return Math.abs(rr - 3) < 0.07; } });
    const bumpT = btex('turfBump', 512, 512, (g, w, h) => { g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); for (let k = 0; k < 3; k++) { g.strokeStyle = ['rgba(255,255,255,.28)', 'rgba(0,0,0,.28)', 'rgba(255,255,255,.18)'][k]; g.lineWidth = 1.2; g.beginPath(); for (let i = 0; i < 9000; i++) { const x = Math.random() * w, y = Math.random() * h, a = -1.57 + (Math.random() - 0.5) * 1.2, l = 3 + Math.random() * 6; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); } g.stroke(); } });
    const turfM = stdMat({map:turf, color:0xdcdcdc, roughness:0.98}); turfM.map.anisotropy = 8;
    plane(FC.x - FW - 2, FC.x + FW + 2, FC.z - FD - 2, FC.z + FD + 2, turfM, 0.02);
    // perimeter fence with the gate on the south side — nothing stands inside the playing area
    const fenceT = btex('fence', 32, 32, (g) => { g.clearRect(0, 0, 32, 32); g.strokeStyle = '#9aa0a6'; g.lineWidth = 1; for (let i = -32; i < 64; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.moveTo(i + 32, 0); g.lineTo(i, 32); g.stroke(); } });
    const postM = toon(0x6a7076, {metalness:0.6});
    const fenceSeg = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), f = new THREE.Mesh(new THREE.PlaneGeometry(l, 3.2), texMat(fenceT, l / 1.2, 2.6, {transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.6}));
      f.position.set((x0 + x1) / 2, 1.6, (z0 + z1) / 2); f.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); scene.add(f); const n = Math.max(1, Math.round(l / 4));
      for (let k = 0; k <= n; k++) mesh(CG.cyl, postM, PG, x0 + (x1 - x0) * k / n, 1.65, z0 + (z1 - z0) * k / n).scale.set(0.05, 3.3, 0.05); };
    const fx0 = FC.x - FW - 2, fx1 = FC.x + FW + 2, fz0 = FC.z - FD - 2, fz1 = FC.z + FD + 2;
    fenceSeg(fx0, fz0, fx1, fz0); fenceSeg(fx0, fz0, fx0, fz1); fenceSeg(fx1, fz0, fx1, fz1); fenceSeg(fx0, fz1, -3, fz1); fenceSeg(3, fz1, fx1, fz1);
    E.box(fx0 - 0.2, fx1 + 0.2, fz0 - 0.3, fz0, 99); E.box(fx0 - 0.3, fx0, fz0, fz1, 99); E.box(fx1, fx1 + 0.3, fz0, fz1, 99); E.box(fx0, -3, fz1, fz1 + 0.3, 99); E.box(3, fx1, fz1, fz1 + 0.3, 99);
    // goals: white posts and crossbar, base frame and rear tubes, and a knotted diamond net: back, sloping roof and both sides, each as two layers that sag outward a little so it has depth
    const netTex = btex('net2', 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h);   // diamond lattice: four diamonds across a 0.5 m tile (about 12 cm mesh), knots at the crossings, a soft shadow under the twine
      for (let pass = 0; pass < 2; pass++) { g.strokeStyle = pass ? 'rgba(250,250,245,.95)' : 'rgba(40,40,40,.45)'; g.lineWidth = pass ? 2.2 : 3.2; const o = pass ? 0 : 1.6;
        g.beginPath(); for (let k = -4; k <= 4; k++) { g.moveTo(k * 32 + o, o); g.lineTo(k * 32 + 128 + o, 128 + o); } for (let k = 0; k <= 8; k++) { g.moveTo(k * 32 + o, o); g.lineTo(k * 32 - 128 + o, 128 + o); } g.stroke(); }
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) { if ((i + j) % 2) continue; const x = i * 16, y = j * 16; g.fillStyle = 'rgba(40,40,40,.4)'; g.beginPath(); g.arc(x + 1.2, y + 1.2, 3.1, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,250,.98)'; g.beginPath(); g.arc(x, y, 2.7, 0, 7); g.fill(); } });
    const netMat = (rx, ry, ox) => { const m = texMat(netTex, rx, ry, {transparent:true, alphaTest:0.08, depthWrite:false, side:THREE.DoubleSide, roughness:0.7}); m.map.offset.set(ox, ox); m.map.anisotropy = 8; return m; };
    const netGrid = (w, h, nx, ny, f, mat) => { const gm = new THREE.BufferGeometry(), pos = [], uv = [], idx = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny, q = f(u, v); pos.push(q[0], q[1], q[2]); uv.push(q[3], q[4]); }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      gm.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gm.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gm.setIndex(idx); gm.computeVertexNormals(); const m = new THREE.Mesh(gm, mat); scene.add(m); return m; };
    for (const s of [-1, 1]) { const gx = FC.x + s * FW, wm = toon(0xf4f4f4, {roughness:0.35}), bar = (x, y, z, len, ax, r = 0.03) => { const b = mesh(CG.cyl, wm, PG, x, y, z); b.scale.set(r, len, r); if (ax === 'z') b.rotation.x = Math.PI / 2; else if (ax === 'x') b.rotation.z = Math.PI / 2; return b; };
      for (const z of [-GH, GH]) { bar(gx, 1.0, FC.z + z, 2.0, 'y', 0.06); bar(gx + s * 1.0, 0.5, FC.z + z, 1.0, 'y', 0.035); const tb = bar(gx + s * 0.5, 1.5, FC.z + z, 1.42, 'y', 0.03); tb.rotation.z = s * 0.785; bar(gx + s * 0.5, 0.03, FC.z + z, 1.0, 'x', 0.03); }
      bar(gx, 2.0, FC.z, GH * 2, 'z', 0.06); bar(gx + s * 1.0, 1.0, FC.z, GH * 2, 'z', 0.03); bar(gx + s * 1.0, 0.03, FC.z, GH * 2, 'z', 0.03);
      const sag = (u, v, k) => Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * k;
      for (const [layer, off] of [[0, 0], [1, 0.035]]) { const ox = layer ? 0.5 : 0.0;
        // back net (vertical, 1 m high at the rear tube), sagging backwards
        netGrid(0, 0, 14, 4, (u, v) => [gx + s * (1.0 + sag(u, v, 0.1) + off), 0.03 + v * 0.97, FC.z + (u - 0.5) * GH * 2, u * GH * 2 / 0.5, v * 0.97 / 0.5], netMat(1, 1, ox));
        // roof net (from the crossbar sloping down to the rear tube), sagging upward
        netGrid(0, 0, 14, 5, (u, v) => [gx + s * v * 1.0, 2.0 - v * 1.0 + sag(u, v, 0.1) + off, FC.z + (u - 0.5) * GH * 2, u * GH * 2 / 0.5, v * 1.42 / 0.5], netMat(1, 1, ox));
        // both side nets: trapezoids between the post, the rear tube and the base
        for (const z of [-1, 1]) netGrid(0, 0, 6, 8, (u, v) => [gx + s * u * 1.0, 0.03 + v * (1.97 - u * 0.97), FC.z + z * (GH + sag(u, v, 0.08) + off), u * 1.0 / 0.5, v * (1.97 - u * 0.97) / 0.5], netMat(1, 1, ox)); }
    }
    // scoreboard, advertising boards, dugouts, corner flags, floodlight masts (all outside the lines)
    { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; scoreC = {g:c.getContext('2d'), t}; updScore();
      const sb = new THREE.Mesh(new THREE.PlaneGeometry(9, 2.25), stdMat({map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.5, roughness:0.5})); sb.position.set(0, 5.1, fz0 - 0.5); scene.add(sb);
      mesh(CG.box, toon(0x1a1d20), PG, 0, 5.1, fz0 - 0.62).scale.set(9.4, 2.6, 0.2); for (const s of [-1, 1]) mesh(CG.cyl, postM, PG, s * 3.6, 2.0, fz0 - 0.62).scale.set(0.09, 4, 0.09); }
    { const ad = new THREE.Mesh(new THREE.PlaneGeometry(2 * FW, 0.8), stdMat({map:btex('ads', 1024, 32, (g, w, h) => { const cs2 = ['#1d7a4a', '#f2f2f2', '#c8203a', '#1d5fb0', '#f2c400']; SHOPS.concat(['LA ESPERANZA']).forEach((n, i) => { g.fillStyle = cs2[i % 5]; g.fillRect(i * 79, 0, 79, h); g.fillStyle = i % 5 === 1 || i % 5 === 4 ? '#111' : '#fff'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText(n, i * 79 + 39, 21); }); }), roughness:0.6})); ad.position.set(0, 0.45, fz0 + 0.5); scene.add(ad); }
    for (const s of [-1, 1]) { mesh(CG.box, toon(0x8a5a3a), PG, s * 6.5, 0.42, fz0 + 1.25).scale.set(4, 0.08, 0.45); mesh(CG.box, stdMat({color:0x9ac0e0, transparent:true, opacity:0.5, roughness:0.1}), PG, s * 6.5, 1.25, fz0 + 0.95).scale.set(4.2, 1.6, 0.05); mesh(CG.box, toon(0x1d7a4a), PG, s * 6.5, 2.08, fz0 + 1.3).scale.set(4.3, 0.06, 0.9);
      for (const z of [-FD, FD]) { mesh(CG.cyl, toon(0xf4f4f4), PG, s * FW, 0.75, FC.z + z).scale.set(0.02, 1.5, 0.02); mesh(CG.box, toon(z < 0 ? 0xf2c400 : 0xc8203a), PG, s * FW - s * 0.17, 1.38, FC.z + z).scale.set(0.3, 0.2, 0.01); }
      for (const z of [fz0 - 1.4, fz1 + 5.2]) { const x = s * (FW + 3.4); mesh(CG.cyl, postM, PG, x, 6, z).scale.set(0.14, 12, 0.14); const lp = mesh(CG.box, stdMat({color:0xf8f8f0, emissive:0xfff4d0, emissiveIntensity:0.7}), PG, x - s * 0.3, 11.8, z + (z < FC.z ? 0.3 : -0.3)); lp.scale.set(1.8, 1.0, 0.25); lp.rotation.y = s * (z < FC.z ? -0.6 : 0.6); lp.castShadow = false; E.circle(x, z, 0.25); } }
    // stands with the neighbourhood watching
    stand = new THREE.Group(); scene.add(stand);
    BAP.bleachers([[-8.5, FC.z + FD + 3.2], [8.5, FC.z + FD + 3.2]]);   // concrete terraces with plank seats (js/baprops.js)
    E.box(-13, -4, FC.z + FD + 2.8, FC.z + FD + 6.4, 2.2); E.box(4, 13, FC.z + FD + 2.8, FC.z + FD + 6.4, 2.2);
    // the feria: market stalls with striped awnings, crates of fruit, a parrilla; a bocce court
    const stall = (x, z, i) => { BAP.stall(x, z, i % 2 ? 0 : Math.PI, ['#c8203a', '#1d5fb0', '#2f8a4a', '#e8a000'][i % 4]); E.box(x - 1.3, x + 1.3, z - 0.65, z + 0.65, 0.9); };   // feria stall (js/baprops.js)
    [[-60, -62], [-52, -62], [-44, -62], [-60, -74], [-52, -74], [-44, -74]].forEach(([x, z], i) => stall(x, z, i));
    [[-64.5, -66, 2], [-63.3, -66, 4], [-64.5, -67.3, 2], [-36, -60, 2], [-34.8, -60.2, 4], [-33.6, -60, 6], [-33.6, -61.3, 4], [-40, -79, 2]].forEach(([x, z, n]) => stack(x, z, 1.2, n));
    for (const [x, z] of [[-27, -62], [-27, -74], [-66, -58], [-38, -86], [-56, -86]]) tree(x, z, 1.1, x < -30 && z < -80);
    { const g = new THREE.Group(), ir = toon(0x2a2a2a, {metalness:0.5, roughness:0.6}); mesh(CG.box, ir, g, 0, 0.85, 0).scale.set(1.6, 0.12, 0.8); for (const [a, b] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) mesh(CG.cyl, ir, g, a, 0.42, b).scale.set(0.03, 0.84, 0.03); mesh(CG.box, stdMat({color:0x3a1a0a, emissive:0xff5a10, emissiveIntensity:0.5}), g, 0, 0.8, 0).scale.set(1.4, 0.04, 0.6); g.position.set(-30, 0, -84); bake(g); E.box(-30.8, -29.2, -84.4, -83.6, 0.92); }
    plane(-66, -44, -88.5, -84.5, surf('sand', 6, 1, {color:0xd8c8a0}), 0.012); for (const z of [-88.6, -84.4]) { mesh(CG.box, toon(0x6a4a2a), PG, -55, 0.12, z).scale.set(22.2, 0.24, 0.12); }
    for (const [x, z] of [[-50, -86.3], [-52.2, -87.2], [-58, -85.8]]) mesh(CG.sph, toon(pick([0xc8203a, 0x1d5fb0, 0x2f8a4a]), {metalness:0.3}), PG, x, 0.1, z).scale.setScalar(0.09);
    // the hill park: jacarandás on the slopes, benches, and a bandstand (mirador) on top
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.3, r = rand(8, 13); tree(HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r, rand(0.9, 1.2), i % 2 === 0); }
    { const top = HILL.h, st = BAP.M('granite'); const base = mesh(CG.cyl, st, PG, HILL.x, top - 0.25, HILL.z); base.scale.set(3.4, 1.2, 3.4); E.circle(HILL.x, HILL.z, 3.4, top + 0.35);
      BAP.bandstand(HILL.x, top + 0.35, HILL.z); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; E.circle(HILL.x + Math.cos(a) * 3.0, HILL.z + Math.sin(a) * 3.0, 0.16); }   // the iron bandstand (js/baprops.js)
      for (const a of [0.8, 2.4, 4.0, 5.6]) { const x = HILL.x + Math.cos(a) * 6.2, z = HILL.z + Math.sin(a) * 6.2, y = Hgt(x, z); BAP.bench(x, y, z, 0); E.box(x - 0.8, x + 0.8, z - 0.25, z + 0.25, y + 0.5); } farol(HILL.x + 5, HILL.z + 9); farol(HILL.x - 9, HILL.z - 2); }
  }
  function riverside(tree, farol, stack, crateM) {
    const Q = QUAY, ZR = 76.4;
    BAPORT.nearWall(X0 - 20, X1 + 20, Q, ZR);                                                             // the quay wall, its granite coping, ladders, rings and the iron railing (js/baport.js)
    for (let x = -60; x <= 30; x += 10) { BAP.bench(x, Q, 72.45, Math.PI); E.box(x - 0.95, x + 0.95, 72.1, 72.8, Q + 0.5); BAP.bollard(x + 5, Q, 74.6); E.circle(x + 5, 74.6, 0.3, Q + 0.7); }
    E.box(X0 - 20, X1 + 20, ZR - 1.2, ZR + 2, 99);
    for (let x = -64; x <= 64; x += 16) { farol(x, 70.5); if (Math.abs(x) > 8) tree(x + 8, 60.5, 1, false); }
    // the mast monument of the Vuelta de Rocha and the flag
    { const x = 5, z = 71; BAPORT.mast(x, Q, z); E.circle(x, z, 1.75, Q + 0.6); E.circle(x, z, 0.35); }
    // containers of the old port and stacks of crates: walk up the crates to the roofs of the containers
    const container = (x, z, col, lvl = 0) => { const m = mesh(BAPORT.contGeo(), BAPORT.contMat(col), PG, x, Q + 1.3 + lvl * 2.6, z); m.scale.set(6.1, 2.6, 2.44); E.box(x - 3.05, x + 3.05, z - 1.22, z + 1.22, Q + 2.6 * (lvl + 1)); };
    container(45, 69.6, '#c8203a'); container(51.3, 69.6, '#1d5fb0'); container(57.6, 69.6, '#2f8a4a'); container(54.4, 69.6, '#e86a10', 1); container(48, 66.6, '#f2c400');
    for (let k = 0; k < 6; k++) stack(41.3 - k * 1.2, 69.6, 1.2, 6 - k, 0.4, Q);                             // stairs of crates (0.4 m steps) up to the container roofs
    [[60.5, 66.8, 2], [61.8, 66.9, 4], [43.5, 66.4, 2], [36, 71, 2], [36, 72.3, 4], [-40, 66, 2], [-41.3, 66.2, 4], [-17.4, 72.3, 2]].forEach(([x, z, n]) => stack(x, z, 1.2, n, 0.4, Q));
    // moored boats (painted hulls of the old lighters) and a jetty
    { const B = []; for (let i = 0; i < 6; i++) { const bx = -62 + i * 24 + rand(-3, 3); B.push([bx, ZR + 3.4, 4.7, 1.35]); BAP.lighter(bx, Q - 1.6, ZR + 3.4, i % 2 ? Math.PI : 0, [0xc8203a, 0x1d5fb0, 0xf2c400, 0x2f8a4a, 0xe86a10, 0xc8203a][i]); } BAPORT.boats(B); }   // painted river lighters (js/baprops.js)
    slab('wood', 3, 0.3, 14, -28, Q - 0.15, ZR + 7.6, 0, 1.2);
  }
  function backdrop(tree) {
    const far = Inst();
    // the barrio continues east and west along the same streets: conventillos first, apartment houses beyond
    for (const s of [-1, 1]) for (let x = 74; x < 150;) { const w = rand(7, 10), cx = s * (x + w / 2); conventillo(cx, -12.5, w, D9, 0, {noCollide:true, plain:true}); conventillo(cx, 12.5, w, D9, 2, {noCollide:true, plain:true}); conventillo(cx, -36.5, w, D9, 2, {noCollide:true, plain:true}); conventillo(cx, 36.5, w, D9, 0, {noCollide:true, plain:true}); x += w; }
    const fm = stdMat({map:facadeT(), roughness:0.85}), sm = stdMat({map:shopsT(), roughness:0.7}), roofM = toon(0x6a625a, {roughness:0.9});
    const proto = (w, h, d, ku, kv) => { const g = boxUV(w, h, d, 1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / ku, uv.getY(i) / kv); return g; }; // façade tile: 8 m × 6.4 m (2 bays × 2 floors)
    const P1 = proto(14, 9.6, 12, 8, 6.4), P2 = proto(16, 16, 14, 8, 6.4), P3 = proto(18, 25.6, 16, 8, 6.4), SG = proto(16, 3.4, 14, 16, 3.4);
    for (const s of [-1, 1]) for (let z = -92; z < -56;) { const w = rand(7, 10); conventillo(s * 75.5, z + w / 2, w, D9, s > 0 ? 3 : 1, {noCollide:true, plain:true}); z += w; }
    const TINT = [0xffffff, 0xf4e8d4, 0xe8d8c8, 0xd8e4ec, 0xf2dcc8, 0xe4ecd8, 0xf6e6b8, 0xe0c8b8];
    const apt = (x, z, ry) => { const r = Math.random(), k = r < 0.5 ? 0 : r < 0.85 ? 1 : 2, h = [9.6, 16, 25.6][k], w = [14, 16, 18][k], d = [12, 14, 16][k], sx = rand(0.9, 1.12);
      far.add('apt' + k, [P1, P2, P3][k], fm, x, h / 2 + 3.2, z, sx, 1, 1, ry, pick(TINT)); far.add('shopb', SG, sm, x, 1.7, z, sx * w / 16 + 0.01, 1, d / 14 + 0.02, ry); far.add('roof', CG.box, roofM, x, h + 3.3, z, w * sx + 0.4, 0.3, d + 0.4, ry);
      if (Math.random() < 0.6) far.add('tank', CG.cyl, toon(0x8a8e92, {metalness:0.4}), x + rand(-3, 3), h + 4.6, z + rand(-3, 3), 1.1, 2.4, 1.1); };
    const SX = 62, SZ = -168; // stadium centre
    for (let x = -330; x <= 330; x += 22) for (let z = -400; z <= 34; z += 24) {
      if (Math.abs(x) < 150 && z > -100) continue; if (z > -118 && z < -96) continue;               // the playable barrio and its conventillos, the avenue
      if (Math.abs(x - SX) < 76 && Math.abs(z - SZ) < 62) continue;                                 // the stadium
      if (Math.abs(z + 48) < 12 || Math.abs(z) < 12 || Math.abs(Math.abs(x) - 190) < 9 || Math.abs(x + 20) < 9 && z < -110) continue; // streets stay open
      apt(x + rand(-1, 1), z + rand(-1.5, 1.5), (z / 24 | 0) % 2 ? 0 : Math.PI);
    }
    for (let i = 0; i < 26; i++) { const a = rand(-2.9, -0.25), r = rand(430, 640), h = rand(50, 150); far.add('tower', CG.box, stdMat({map:btex('tower', 64, 256, (g, w, hh) => { g.fillStyle = '#7f95a8'; g.fillRect(0, 0, w, hh); for (let y = 0; y < hh; y += 8) for (let x2 = 0; x2 < w; x2 += 8) { g.fillStyle = `rgba(${200 + Math.random() * 55 | 0},${220 + Math.random() * 35 | 0},255,${0.1 + Math.random() * 0.4})`; g.fillRect(x2 + 1, y + 1, 6, 5); } }), roughness:0.2, metalness:0.5}), Math.cos(a) * r, h / 2, Math.sin(a) * r, rand(20, 34), h, rand(20, 34), rand(0, 1), pick([0xffffff, 0xd8e4f0, 0xf0e4d0])); }
    for (let x = -300; x <= 300; x += 40) { if (Math.abs(x) < 140) continue; tree(x + 8, -54.5, 1, true); tree(x, 6.6, 0.9, false); }
    stadium(SX, SZ, far);
    // the far bank of the Riachuelo: the working port (js/baport.js)
    BAPORT.build();
    far.build();
  }
  const D9 = 9;
  function stadium(cx, cz, far) { // a steep blue-and-yellow ground squeezed between the houses: a flat stand of boxes facing the barrio, a horseshoe of terraces behind it
    const W = 124, Dp = 100, Hh = 33, blue = '#123a8a', yel = '#f2c400', zf = cz + Dp / 2;
    const fac = btex('stadFront', 1024, 256, (g, w, h) => { g.fillStyle = blue; g.fillRect(0, 0, w, h); g.fillStyle = yel; g.fillRect(0, h * 0.4, w, h * 0.18);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 40; c++) { const x = 8 + c * 25.2, y = (r < 2 ? 10 : 68) + r * 44; g.fillStyle = '#0c1c3c'; g.fillRect(x, y, 20, 30); if ((c * 7 + r * 3) % 5 < 2) { g.fillStyle = 'rgba(255,230,160,.55)'; g.fillRect(x + 2, y + 2, 16, 26); } g.fillStyle = yel; g.fillRect(x, y + 31, 20, 3); }
      g.fillStyle = blue; g.font = 'bold 36px Oswald, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ESTADIO DE LA RIBERA  ★  LA BOCA  ★  1940', w / 2, h * 0.495);
      for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 5, h); } noiseOverlay(g, w, h, 0.05, 2); });
    const side = stdMat({color:0x123a8a, roughness:0.8}), front = new THREE.Mesh(new THREE.BoxGeometry(W, Hh, 12), [side, side, toon(0x9a9a96), side, stdMat({map:fac, roughness:0.8}), side]); front.position.set(cx, Hh / 2, zf - 6); scene.add(front);
    boxAt(W + 2, 1.2, 14, cx, Hh + 0.6, zf - 6, toon(0xf2c400, {roughness:0.6}));
    const bowlT = btex('stadBowl', 512, 384, (g, w, h) => { // top third: seats; middle: rim; bottom third: outer wall
      for (let y = 0; y < 128; y += 8) { g.fillStyle = (y / 8 | 0) % 6 < 3 ? blue : '#c8a000'; g.fillRect(0, y, w, 8); } for (let i = 0; i < 9000; i++) { g.fillStyle = pick(['#1d4aa8', '#f2c400', '#ffffff', '#0c1c3c', '#f2d8b8']); g.fillRect(Math.random() * w, Math.random() * 128, 2, 2); } for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x, 0, 3, 128); }
      g.fillStyle = '#b8b4a8'; g.fillRect(0, 128, w, 128);
      g.fillStyle = blue; g.fillRect(0, 256, w, 128); g.fillStyle = yel; g.fillRect(0, 300, w, 22); g.fillRect(0, 360, w, 8); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x, 256, 5, 128); g.fillStyle = '#0c1c3c'; g.fillRect(x + 10, 332, 14, 20); } });
    const R = 50, lg = new THREE.LatheGeometry([[R, 0], [R, 40], [R - 4, 40], [R - 30, 2]].map(p => new THREE.Vector2(p[0], p[1])), 36, Math.PI / 2, Math.PI);
    const bm = stdMat({map:bowlT, roughness:0.85, side:THREE.DoubleSide}); bm.map.wrapS = THREE.RepeatWrapping; bm.map.repeat.set(6, 1);
    const bowl = new THREE.Mesh(lg, bm); bowl.scale.set(W / 2 / R, 1, (Dp - 12) / R); bowl.position.set(cx, 0, zf - 12); scene.add(bowl);
    plane(cx - 34, cx + 34, cz - 22, cz + 30, stdMat({color:0x2f8a3a, roughness:0.9}), 2.05);
    for (const [sx, sz] of [[-1, 1], [1, 1], [-0.8, -0.9], [0.8, -0.9]]) { const x = cx + sx * (W / 2 + 3), z = cz + sz * (Dp / 2 - 4); far.add('mast', CG.cyl, toon(0xb8bcc0, {metalness:0.6}), x, 26, z, 0.7, 52, 0.7); const lp = new THREE.Mesh(new THREE.BoxGeometry(9, 6, 0.6), stdMat({color:0xf4f4ee, emissive:0xfff4d0, emissiveIntensity:0.6})); lp.position.set(x, 53, z); lp.lookAt(cx, 20, cz); scene.add(lp); }
    for (let i = 0; i < 9; i++) { const x = cx - W / 2 + 6 + i * (W - 12) / 8; far.add('fpole', CG.cyl, toon(0xdddddd), x, Hh + 3.5, zf - 2, 0.08, 6, 0.08); far.add('sflag', CG.box, toon(0xffffff), x + 1.1, Hh + 5.7, zf - 2, 2.2, 1.3, 0.04, 0, i % 2 ? 0x123a8a : 0xf2c400); }
    // street level: turnstiles wall with murals, kiosks
    for (let i = 0; i < 8; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 3.6), stdMat({map:mural(i), roughness:0.85})); m.position.set(cx - W / 2 + 12 + i * 14.2, 2.0, zf + 0.06); scene.add(m); }
  }
  const NF = 6; let filmed = 0; const street = () => E.count >= P.need && filmed >= NF;   // the street part is done: neighbours won over, agents filmed
  P.build = () => {
    preT = false; ['anchor_f', 'shopkeeper_m'].forEach(n => E.preloadNpc('npc_' + n));
    goals = 0; match = null; P._cx = P._cz = undefined; crowd = []; filmed = 0; if (fx) fx.gone(); fx = null; E.auraAt = null;
    world();
    // neighbours and shopkeepers: each convinced shopkeeper reopens the shop
    const types = ['shopkeeper', 'grandpa', 'grandma', 'worker', 'uni', 'artist', 'shopkeeper', 'mason', 'lawyer', 'retiree', 'shopkeeper', 'engineer'];
    const nV = E.voterN(16);
    // neighbours are spread over the whole barrio: the promenade, the hill park, the feria, Caminito, the side streets
    const SPOTS = shuffle([[-30, 69], [22, 70], [-52, 66], [48, -58], [40, -72], [-50, -68], [-38, -80], [0, -32], [3, 18], [-36, 22], [36, -24], [58, 48], [-58, -47], [12, 50], [-14, -48], [60, 3], [-62, -3], [-4, 40]]);
    for (let i = 0; i < nV; i++) {
      const s = shops[i % shops.length], keeper2 = i < shops.length, t = keeper2 ? 'shopkeeper' : types[i % types.length];
      const sp = SPOTS[(i - shops.length + SPOTS.length * 4) % SPOTS.length], x = keeper2 ? s.x + s.nx * 1.9 + s.nz * rand(-1, 1) : sp[0] + rand(-1.5, 1.5), z = keeper2 ? s.z + s.nz * 1.9 + s.nx * rand(-1, 1) : sp[1] + rand(-1.5, 1.5);
      const o = outfit(t); const v = E.addVoter(makeChar(o), x, z, {type:t, shop:keeper2 ? s : null});
      if (keeper2 && s.name === 'PIZZERÍA') { v.data.dad = 1; v.data.name = 'roots.dad.name'; }
      v.wander = !keeper2; v.home = new THREE.Vector3(v.pos.x, 0, v.pos.z);
    }
    // agents of the investment fund (want to buy the club and the shops)
    E.enemyPaths([[[-3, -38], [-3, -10]], [[3, 12], [3, 38]], [[-60, 0.5], [-12, 0.5]], [[12, -0.5], [60, -0.5]], [[-36, -38], [-36, 38]], [[36, 38], [36, -38]], [[-58, 49], [58, 49]], [[50, 68], [-50, 68]], [[-60, -48], [58, -48]], [[-40, -58], [-24, -82]]]).forEach((path, i) => {
      const c = makeChar({npc:'enemy_ba_lobbyist', skin:pick(SKINS), hair:pick([0x111111, 0x5a4a3a]), style:'short', top:0xf2f2f2, jacket:0x1a1d24, sleeve:0x1a1d24, longSleeve:true, legs:0x1a1d24, extras:['shades', 'tie', 'briefcase'], tieColor:0x8a1c1c, angry:true, shoes:0x0d0d0d});
      E.addEnemy(c, path, {lines:'ba.fake', patrol:1.7, chase:4.0, kind:'agent'});
    });
    // match: ball, keeper and three rivals of "Motosserra FC"
    const ballTex = btex('ball2', 512, 256, (g, w, h) => { g.fillStyle = '#f6f6f2'; g.fillRect(0, 0, w, h);   // white leather with the twelve black pentagons of a real ball (equirectangular map) and soft seams
      const pent = (lon, lat) => { const cx = (lon / 360 + 0.5) * w, cy = (0.5 - lat / 180) * h, ky = 1, kx = 1 / Math.max(0.25, Math.cos(lat * Math.PI / 180)); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; const X = cx + Math.cos(a) * 27 * kx, Y = cy + Math.sin(a) * 27 * ky; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.closePath(); g.fillStyle = '#16181c'; g.fill(); g.strokeStyle = 'rgba(60,60,60,.55)'; g.lineWidth = 3;
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * 27 * kx, cy + Math.sin(a) * 27); g.lineTo(cx + Math.cos(a) * 62 * kx, cy + Math.sin(a) * 62); g.stroke(); } };
      for (let k = 0; k < 5; k++) { for (const dx of [-w, 0, w]) { g.save(); g.translate(dx, 0); pent(-180 + 36 + k * 72, 26.57); pent(-180 + k * 72, -26.57); g.restore(); } }
      g.fillStyle = '#16181c'; g.fillRect(0, 0, w, 20); g.fillRect(0, h - 20, w, 20);
      noiseOverlay(g, w, h, 0.05, 1); });
    ball = {m:mesh(new THREE.SphereGeometry(0.22, 32, 20), stdMat({map:ballTex, roughness:0.38, metalness:0.02}), scene, FC.x, 0.22, FC.z), pos:new THREE.Vector3(FC.x, 0.22, FC.z), vel:new THREE.Vector3(), kb:null, shot:0}; ball.m.scale.setScalar(0.14 / 0.22); ball.m.position.y = 0.14;
    ball.sh = new THREE.Mesh(new THREE.CircleGeometry(0.19, 20), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.35, depthWrite:false})); ball.sh.rotation.x = -Math.PI / 2; ball.sh.position.set(FC.x, 0.045, FC.z); scene.add(ball.sh);
    // the two teams: Valentina + a teammate + our keeper against two outfield players + keeper of "Motosserra FC"
    const rivKit = {top:{tex:'stripes', a:'#1a1a1a', b:'#c8203a'}, bottom:'shorts', legs:0x1a1a1a, shoes:0x111111, angry:true};
    const ourKit = {top:{tex:'stripes', a:'#1d7a4a', b:'#f4f4f4'}, bottom:'shorts', legs:0x1a1a1a, shoes:0xf4f4f4};
    const mk = (o, team, role, hx, hz) => { const c = makeChar(o); c.root.position.set(hx, 0, hz); scene.add(c.root);
      return {c, pos:c.root.position, vel:new THREE.Vector3(), home:new THREE.Vector3(hx, 0, hz), h:team ? -Math.PI / 2 : Math.PI / 2, team, role, speed:0, noTouch:0, think:0, stun:0, holdT:0, tackleT:0, tgt:new THREE.Vector3(hx, 0, hz)}; };
    mates = [[-9, 0], [-3, -5], [-3, 5]].map(([hx, hz], i) => mk(Object.assign(outfit('crowd', true), ourKit, {npc:'npc_ba_pesp' + (i + 1)}), 0, 'out', FC.x + hx, FC.z + hz)); mate = mates[1];
    ourGK = mk(Object.assign(outfit('crowd', false), ourKit, {top:0xe86a10, gloves:0x111111, npc:'npc_ba_gkesp'}), 0, 'gk', FC.x - FW + 0.7, FC.z);
    rivals = [[9, 0], [3, -5], [3, 5], [3.3, 0]].map(([hx, hz], i) => mk(Object.assign(outfit('crowd', false), rivKit, {npc:i % 2 ? 'npc_ba_pser2' : 'npc_ba_pser'}), 1, 'out', FC.x + hx, FC.z + hz));
    keeper = mk(Object.assign(outfit('crowd', false), rivKit, {top:0xf2c400, gloves:0x111111, npc:'npc_ba_gkser'}), 1, 'gk', FC.x + FW - 0.7, FC.z);
    H = {isHero:true, team:0, role:'out', home:new THREE.Vector3(FC.x - 2.5, 0, FC.z), get pos() { return E.player.pos; }, get h() { return E.player.h; }, set h(v) { E.player.h = v; }, get vel() { return E.player.vel || (E.player.vel = new THREE.Vector3()); }, get c() { return E.player.c; }, speed:0, noTouch:0, stun:0, tackleT:0, think:0, holdT:0};
    squad = [H, ...mates, ourGK, ...rivals, keeper]; owner = null; ctl = H;
    cursor = EFX.cursor('#ffd400'); cursor.visible = false; scene.add(cursor);
    tgtCur = EFX.cursor('#4ad0ff', 2.1, 0.85); tgtCur.visible = false; scene.add(tgtCur);
    { const slots = []; for (const sx of [-1, 1]) for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) slots.push([sx * (5.2 + k * 1.4 + (r % 2) * 0.7), 0.8 + r, FC.z + FD + 3.2 + r * 0.8]); // one fan per slot, standing on the tier top: no two overlap
      shuffle(slots).slice(0, 30).forEach(([x, y, z]) => { const o = outfit(pick(['crowd', 'grandpa', 'grandma', 'uni', 'worker'])); if (Math.random() < 0.35) o.flag = 'ar'; const c = makeChar(o); c.root.position.set(x, y, z); c.root.rotation.y = Math.PI; scene.add(c.root); crowd.push({c, flag:!!o.flag}); }); }
    clubEl = E.label('', '<div class="beacon">⚽</div>'); clubEl.style.display = 'none';
    scoreEl = E.label('', ''); scoreEl.style.display = 'none';
    E.setHero(P.hero, 0, 49.5, Math.PI);
  };
  P.qKey = 'ba.q';
  P.question = (v) => { if (v.data.dad) { const d = T('roots.dad'); return {who:d.name, say:d.say, options:[d.o1, d.o2, d.o3], correct:0, noBalance:1, speaker:v.c}; }
    const q = T('ba.q')[v.data.qi]; return {who:typeName(v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = (v) => { if (v.data.dad) { const h = T('roots.th.ba'), d = T('roots.dad.name'); ROOTS.say([[d, h.p1, v.c], [T('ba.hero'), h.p2, E.player.c]], 2.2); }
    if (v.data.shop) openShop(v.data.shop); else { const s = shops.find(s => !s.opening); if (s) openShop(s); } if (E.count === P.need) E.later(() => toast(street() ? T('ba.toClub') : P.goal(), 3.5), 1200); };
  // the fund's agents: filmed with the phone, on the record, they give up the hard sell. Six of the ten, each counted once
  P.onMegaphone = (kind) => { if (kind !== 'phone' || match) return; const was = street(), n = E.disHit(18); if (!n) return; filmed += n; E.timeLeft += 6 * n; toast('📱 ' + fmt(T('ui.disOk'), {d:Math.min(filmed, NF), nd:NF}) + ' · +' + 6 * n + ' s', 2.4); jingle(); updHUD(); if (!was && street()) E.later(() => toast(T('ba.toClub'), 3.5), 1500); };
  // ---------------- the match: five-a-side, broadcast side camera, controls in the style of the classic football sims
  // pass (Space / A): ground pass towards the stick · shoot (E, R or click / X, RT): hold for power, stick picks the corner · through ball (F / Y) · lob or slide tackle (C / B) · switch player (Q / LB) · sprint (Shift / RB)
  // before the whistle: Valentina walks in from the street, her team is waiting; what they play for
  let preT = false;
  // the referee's announcements, across the middle of the picture: kick-off, extra time. A ribbon in the club's colours runs in, the words land on it, and it runs out again
  function bigCall(kind, sub, hold = 2.25) { let e = document.getElementById('bcall'); if (e) e.remove(); e = document.createElement('div'); e.id = 'bcall'; const et = kind === 'et', goal = kind === 'goal' || kind === 'goalT', end = kind === 'end' || kind === 'lost', [c1, c2, c3] = {et:['#e0a800', '#7a1020', '#ffe08a'], goalT:['#ff7a5a', '#6a0f1c', '#ffd2c4'], lost:['#b9c2d0', '#2a3242', '#dfe6f2'], end:['#f6b40e', '#0b2f6b', '#ffe9a8']}[kind] || ['#5fb6ea', '#0b2f6b', '#cfeaff'], txt = REEL.T({et:'ba_et', goal:'ba_gol', goalT:'ba_gol', ok:'ba_ok', end:'ba_end', lost:'ba_end'}[kind] || 'ba_ko');
    /* the goal call: bigger letters that jump one after the other while light sweeps the ribbon */
    const word = goal ? [...txt].map((q, i) => `<i style="animation-delay:${0.16 + i * 0.05}s,${0.75 + i * 0.05}s">${q === ' ' ? '&nbsp;' : esc(q)}</i>`).join('') : esc(txt);
    e.innerHTML = `<style>#bcall{position:fixed;left:0;right:0;top:${end ? 33 : 40}%;transform:translateY(-50%);z-index:22;pointer-events:none;height:clamp(92px,23vh,190px);font-family:Oswald,"Arial Narrow",sans-serif;color:#fff;animation:bcO .45s ease-in ${hold}s forwards}#bcall .r{position:absolute;inset:0;transform:skewY(-2.2deg) scaleX(0);transform-origin:0 50%;animation:bcR .42s cubic-bezier(.2,.9,.25,1) forwards;background:linear-gradient(90deg,transparent 0,${c2}f2 12%,${c2} 50%,${c2}f2 88%,transparent 100%);box-shadow:0 18px 50px rgba(0,0,0,.35)}#bcall .r:before,#bcall .r:after{content:"";position:absolute;left:0;right:0;height:7px;background:linear-gradient(90deg,transparent,${c1} 16%,#fff 50%,${c1} 84%,transparent)}#bcall .r:before{top:-11px}#bcall .r:after{bottom:-11px}
      #bcall .t{position:absolute;inset:-14px 0 14px;display:flex;align-items:center;justify-content:center;gap:clamp(12px,2.4vw,30px);transform:skewY(-2.2deg)}#bcall b{font-weight:700;font-size:clamp(28px,min(6.6vw,12vh),84px);line-height:1.04;letter-spacing:.02em;text-transform:uppercase;text-shadow:0 5px 0 rgba(0,0,0,.28);opacity:0;animation:bcT .5s cubic-bezier(.2,1.5,.35,1) .2s forwards;white-space:nowrap}#bcall small{display:block;font:600 clamp(11px,1.6vw,18px)/1.2 Oswald,sans-serif;letter-spacing:.2em;color:${c3};text-align:center;margin-top:.55em;text-shadow:none}#bcall svg{width:clamp(38px,7.4vw,84px);height:auto;flex:none;opacity:0;animation:bcB .6s cubic-bezier(.2,.8,.3,1) .16s forwards}
      ${goal ? `#bcall{height:clamp(112px,29vh,236px)}#bcall b{font-size:clamp(46px,min(12vw,20vh),150px);letter-spacing:.05em;animation:none;opacity:1}#bcall b small{font-size:clamp(12px,1.9vw,22px);margin-top:.2em;letter-spacing:.24em;opacity:0;animation:bcT .5s ease .55s forwards}#bcall b i{font-style:normal;display:inline-block;opacity:0;animation:bcG .42s cubic-bezier(.2,1.7,.35,1) forwards,bcJ .52s ease-in-out 3}#bcall svg{width:clamp(48px,10vw,120px)}#bcall .r{overflow:hidden}#bcall .s{position:absolute;inset:0;background:linear-gradient(100deg,transparent 38%,rgba(255,255,255,.42) 50%,transparent 62%);transform:translateX(-100%);animation:bcS 1.1s ease-in-out .35s 2}@keyframes bcG{0%{opacity:0;transform:translateY(-60%) scale(1.9)}100%{opacity:1;transform:none}}@keyframes bcJ{40%{transform:translateY(-9%) scale(1.05)}}@keyframes bcS{to{transform:translateX(100%)}}` : ''}
      @keyframes bcR{to{transform:skewY(-2.2deg) scaleX(1)}}@keyframes bcT{0%{opacity:0;transform:scale(1.7)}100%{opacity:1;transform:scale(1)}}@keyframes bcB{0%{opacity:0;transform:translateX(-34vw) rotate(-620deg)}100%{opacity:1;transform:none}}@keyframes bcO{to{opacity:0;transform:translateY(-50%) scaleY(.1)}}@media (prefers-reduced-motion:reduce){#bcall *{animation-duration:.01s!important}}</style><div class="r">${goal ? '<div class="s"></div>' : ''}</div><div class="t">${end ? '<svg viewBox="0 0 64 64"><path d="M25 25h34v9H47a18 18 0 1 1-22-9z" fill="#fff" stroke="#151a26" stroke-width="3.4" stroke-linejoin="round"/><circle cx="27" cy="42" r="8" fill="#151a26"/><circle cx="27" cy="42" r="3.6" fill="#e0a800"/><path d="M14 27a7 7 0 1 1 9-3" fill="none" stroke="#151a26" stroke-width="3.4"/><g stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M42 16V6M52 17l6-8M33 17l-5-8"/></g></svg>' : et ? '<svg viewBox="0 0 64 64"><circle cx="32" cy="35" r="25" fill="#fff" stroke="#151a26" stroke-width="4"/><path d="M32 35V19" stroke="#c8102e" stroke-width="5" stroke-linecap="round"/><path d="M32 35l11 7" stroke="#151a26" stroke-width="5" stroke-linecap="round"/><path d="M26 4h12v7H26z" fill="#151a26"/><circle cx="32" cy="35" r="3.4" fill="#151a26"/></svg>' : '<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="29" fill="#fff" stroke="#151a26" stroke-width="3"/><path d="M32 20l11 8-4 13H25l-4-13z" fill="#151a26"/><g stroke="#151a26" stroke-width="3" fill="none"><path d="M32 20V6M43 28l14-6M39 41l9 13M25 41l-9 13M21 28L7 22"/></g><path d="M26 3.6h12L32 9zM60 25l-1.5 12-6-7zM4 25l1.500 12 6-7zM45 57l-6 3-1-7zM19 57l6 3 1-7z" fill="#151a26"/></svg>'}<b>${word}<small>${esc(sub)}</small></b></div>`; document.body.appendChild(e); setTimeout(() => e.remove(), hold * 1000 + 550); }
  P._bigCall = bigCall; P._bt = {goalIn:us => goalIn(us), set:(a, b) => { goals = a; them = b; updScore(); }, over:() => match && match.over, start:() => startMatch(), get:() => [goals, them, !!match, match && match.pause]};
  // full time: the referee ends it, the ribbon says who won, the players show it, and only then the map goes on
  function fullTime() { if (!match || match.over) return; const won = goals > them, tl = E.timeLeft; match.over = 1; match.pause = true; match.goal = null; owner = null; charge = null; if (fx) fx.reset(); E.prompt.style.display = 'none'; whistle('end');
    const sub = goals === them ? fmt(REEL.T('ba_draw'), {a:goals, b:them}) : fmt(REEL.T('ba_won'), {t:T(won ? 'ba.clubUs' : 'ba.clubThem'), a:Math.max(goals, them), b:Math.min(goals, them)});
    bigCall(won ? 'end' : 'lost', sub, 3.3); const anim = (c, k) => { if (c) E.react(c, k, 4.2, Math.random() * 0.35); }; anim(E.player.c, won ? 'victory' : 'defeat'); mates.forEach(m => anim(m.c, won ? 'cheer' : 'sad')); if (ourGK) anim(ourGK.c, won ? 'cheer' : 'sad'); rivals.concat([keeper]).forEach(q => anim(q.c, won ? 'sad' : 'cheer'));
    if (won) { S('stadium_goal', {duck:0.45, delay:0.5}) || crowdSound('goal'); crowd.forEach(p => { p.hop = 4; }); fireworks(); jingle(); }
    E.timeLeft = 0; E.later(() => { if (E.state !== 'play') return; E.timeLeft = Math.max(0.01, tl); if (won) E.complete(true); else E.gameOver('time'); }, 3900); }
  // the clock has stopped: the picture closes in on Valentina while both teams react
  function overCam(dt) { const pc = E.player.c, p = E.player.pos, sd = camera.position.z > p.z ? 1 : -1, w = match.ov = match.ov || (squad.forEach(q => { q.side = 0; }), 0) || {t:0, d:camera.getWorldDirection(new THREE.Vector3())}; w.t += dt; const k = 1 - Math.exp(-dt * 1.5);
    pc.root.position.set(p.x, 0, p.z); pc.root.rotation.set(0, sd > 0 ? 0 : Math.PI, 0); squad.forEach(q => { const c = q.isHero ? pc : q.c; if (!q.isHero) { q.c.root.position.set(q.pos.x, 0, q.pos.z); const d = (sd > 0 ? 0.25 : Math.PI + 0.25) - q.h; let sp = 0; { /* nobody vanishes in front of the lens: whoever stands on its way walks a few steps aside */ const tx = p.x + 0.7, tz = p.z + sd * 5.4, ax = tx - p.x, az = tz - p.z, L = Math.hypot(ax, az) + 1.6, ux = ax / (L - 1.6), uz = az / (L - 1.6), rx = q.pos.x - p.x, rz = q.pos.z - p.z, t = rx * ux + rz * uz, lat = rx * uz - rz * ux; if (t > 0.7 && t < L && Math.abs(lat) < 1.5) { const g = q.side = q.side || (lat < 0 ? -1 : 1); sp = 2.1; q.pos.x += uz * g * sp * dt; q.pos.z -= ux * g * sp * dt; q.c.root.position.set(q.pos.x, 0, q.pos.z); const a = Math.atan2(uz * g, -ux * g) - q.h; q.h += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 9); } else q.h += Math.atan2(Math.sin(d), Math.cos(d)) * k; } q.c.root.rotation.set(0, q.h, 0); q.c.root.visible = true; if (sp) { animChar(c, dt, sp, 'walk'); return; } } animChar(c, dt, 0, 'idle'); }); if (cursor) cursor.visible = false;
    camera.position.lerp(tmpV.set(p.x + 0.7, 1.9, p.z + sd * 5.4), k); w.d.lerp(tmpV.set(p.x, 1.6, p.z).sub(camera.position).normalize(), 1 - Math.exp(-dt * 3)); camera.lookAt(camera.position.x + w.d.x, camera.position.y + w.d.y, camera.position.z + w.d.z); }
  // everybody placed for a film stays in the picture, however near the lens passes
  const cast = v => { for (const q of [...squad, ...mates, ...rivals, keeper, ourGK]) if (q && q.c) { if (v && !q.c.staged) q.c.kl0 = q.c.keepLod; q.c.keepLod = v ? true : !!q.c.kl0; q.c.staged = v; if (v) q.c.root.visible = true; } };
  function beforeMatch(go) {
    const R = k => REEL.T(k), V = E.player.c, [m1, m2, m3] = mates.map(m => m.c), Z = FC.z + FD - 3.4, X = FC.x, e = REEL.sm, me = T('ba.hero'), at = (x, y, z, lx, ly, lz) => { camera.position.set(X + x, y, Z + z); camera.lookAt(X + lx, ly, Z + lz); }, pl = E.player, set = o => { for (const [k, c] of [['v', V], ['a', m1], ['b', m2], ['c', m3]]) { const q = o[k]; if (q) { REEL.put(c, X + q[0], 0, Z + q[1], q[2]); const w = k === 'v' ? pl : mates.find(m => m.c === c); w.h = q[2]; } } };
    cast(1); let walk = 0; E.enemies.forEach(q => { q.c.root.visible = false; q.holder.visible = false; q.el.style.display = 'none'; }); E.voters.forEach(v => { v.el.style.display = 'none'; }); clubEl.style.display = 'none'; const RH = rivals.map(r => [r.pos.clone(), r.h]); keeper.c.root.visible = true;
    const circle = () => set({v:[0, 0.75, Math.PI], a:[-0.95, -0.05, 1.0], b:[0.95, -0.05, -1.0], c:[0.1, -0.85, 0.05]});
    const L = [
      {s:R('ba1'), who:R('ba_m1'), c:m1, f:42, on() { set({v:[0, 6.2, Math.PI], a:[-0.75, 0, 0.25], b:[0.55, -0.1, -0.1], c:[1.45, 0.25, -0.3]}); walk = 1; E.react(m1, 'greet', 5); rivals.concat([keeper]).forEach((r, i) => { r.h = -Math.PI / 2; REEL.put(r.c, X + 6.5 + i * 1.3, 0, FC.z - 4.2 - (i % 2) * 1.4, -Math.PI / 2); }); }, cam:u => at(-2.3 + 0.5 * e(u), 1.75, 2.4 - 0.3 * e(u), -0.1, 1.25, -0.2)},
      {s:R('ba2'), who:me, c:V, f:40, on() { walk = 0; circle(); REEL.put(m3, X + 0.62, 0, Z - 0.72, -0.35); E.react(V, 'talk', 9); }, cam:u => at(-0.42 + 0.16 * u, 1.6, -1.95 + 0.2 * u, 0, 1.33, 0.75)},
      {s:R('ba3'), who:R('ba_m2'), c:m2, f:40, on() { circle(); E.react(m2, 'cheer', 5); }, cam:u => at(-0.55 + 0.1 * u, 1.52, 0.2, 0.95, 1.36, -0.05)},
      {s:R('ba4'), who:me, c:V, f:40, on() { circle(); rivals.forEach((r, i) => { r.h = 0; REEL.put(r.c, X - 2.4 + i * 1.5, 0, FC.z - 3.4 + (i % 2) * 0.4, 0); }); keeper.h = 0; REEL.put(keeper.c, X + 3.6, 0, FC.z - 3.6, 0); }, cam:u => { camera.position.set(X - 3.0 + 4.4 * u, 1.15 + 0.2 * u, FC.z - 0.3); camera.lookAt(X - 1.6 + 3.6 * u, 1.25, FC.z - 3.4); }},
      {s:R('ba5'), who:R('ba_m3'), c:m3, f:40, on() { circle(); E.react(m3, 'sad', 5); }, cam:u => at(0.35 - 0.1 * u, 1.5, 0.55, 0.1, 1.36, -0.85)},
      {s:R('ba6'), who:me, c:V, f:38, on() { circle(); E.react(V, 'engage', 10); }, cam:u => at(0.2 - 0.16 * u, 1.46, -0.68 + 0.26 * e(u), 0, 1.37, 0.75)},
      {s:R('ba7'), who:R('rio_all'), c:V, d:4.2, f:48, on() { set({v:[0, 0.62, Math.PI], a:[-0.68, 0, 1.57], b:[0.68, 0, -1.57], c:[0, -0.62, 0]}); for (const c of [V, m1, m2, m3]) { E.say(c, 2.4); E.react(c, 'victory', 5); } crowd.forEach(p => { p.hop = 5; }); S('crowd_cheer', {vol:0.9}); }, cam:u => at(1.25 - 0.55 * u, 2.2 + 0.25 * u, -2.7 + 0.2 * u, 0, 1.2, 0.1)}];
    REEL.play(L, {ac:'#8fd0ff', kicker:R('ba_k'), title:R('ba_t'), tick(dt) { if (walk) { const p = V.root.position; if (p.z > Z + 1.05) { p.z -= dt * 1.55; animChar(V, dt, 1.55, 'walk'); } else animChar(V, dt, 0, 'idle'); } else animChar(V, dt, 0, 'idle'); for (const m of [m1, m2, m3]) animChar(m, dt, 0, 'idle'); rivals.forEach(r => animChar(r.c, dt, 0, 'idle')); animChar(keeper.c, dt, 0, 'idle'); animChar(ourGK.c, dt, 0, 'idle'); crowd.forEach(p => { if (p.hop > 0) p.hop -= dt; animChar(p.c, dt, 0, p.hop > 0 ? 'cheer' : p.flag ? 'flag' : 'idle'); }); },
      end() { cast(0); rivals.forEach((r, i) => { r.pos.copy(RH[i][0]); r.h = RH[i][1]; }); keeper.pos.copy(keeper.home); keeper.h = -Math.PI / 2; mates.forEach(m => { m.pos.copy(m.home); m.h = Math.PI / 2; }); }}, () => { E.state = 'play'; go(); }); }
  // full time: World News on the pitch with Valentina and Osvaldo, the grocer
  P.epilogue = (done) => {
    const R = k => REEL.T(k), V = E.player.c, W = REEL.crew({lamp:1.5}), X = FC.x, Z = FC.z + 3.2, os = makeChar(Object.assign(outfit('shopkeeper', false), {hat:null})), e = REEL.sm, head = fmt(R('ba_head'), {a:goals, b:them}); os.keepLod = true; scene.add(os.root); if (cursor) cursor.visible = false;
    const at = (x, y, z, lx, ly, lz) => { camera.position.set(X + x, y, Z + z); camera.lookAt(X + lx, ly, Z + lz); }, set = o => { for (const [k, c] of [['rep', W.rep], ['v', V], ['os', os]]) { const q = o[k]; if (q) REEL.put(c, X + q[0], 0, Z + (q[2] || 0), Math.PI + q[1]); else c.root.visible = false; } W.cam.root.visible = false; W.lamp.position.set(X, 2.7, Z - 2.2); };   /* the lens looks at the stand (+z): positive x is on the left of the picture */
    cast(1); squad.forEach(q => { if (!q.isHero) q.h = q.team ? -Math.PI / 2 : Math.PI; }); mates.forEach((m, i) => { REEL.put(m.c, X + [2.6, -2.3, 3.6][i], 0, Z + [2.2, 2.0, 3.0][i], Math.PI); }); REEL.put(ourGK.c, X - 3.4, 0, Z + 2.9, Math.PI); rivals.concat([keeper]).forEach((r, i) => { r.pos.set(X + 9 + i * 1.1, 0, FC.z - 4 - (i % 2)); }); ball.m.position.set(X - 1.0, 0.14, Z - 0.35);
    const L = [
      {live:1, place:R('ba_place'), head, s:R('ba8'), who:R('rep'), c:W.rep, f:42, on() { set({rep:[0.1, 0], v:[-1.4, 0.25, 0.5]}); E.react(V, 'victory', 8); S('crowd_cheer', {vol:0.8}); }, cam:u => at(-1.4 + 1.3 * e(u), 2.6 - 1.0 * e(u), -6.0 + 3.2 * e(u), 0.05, 1.5, 0)},
      {s:R('ba9'), who:R('rep'), c:W.rep, f:40, on() { set({rep:[0.5, 0.65], v:[-0.5, -0.6]}); }, cam:u => at(-1.0, 1.6, -1.6 + 0.1 * u, 0.4, 1.36, 0)},
      {s:R('ba10'), who:T('ba.hero'), c:V, f:40, on() { set({rep:[0.75, 0.75], v:[-0.45, -0.25]}); E.react(V, 'proud', 9); }, cam:u => at(0.1 - 0.12 * u, 1.55, -1.75 + 0.18 * u, -0.42, 1.34, 0)},
      {s:R('ba11'), who:R('ba_shop'), c:os, f:40, on() { set({rep:[0.8, 0.8], os:[-0.45, -0.25], v:[-1.45, -0.6, 0.35]}); E.react(os, 'talk', 8); }, cam:u => at(0.1, 1.6, -1.85 + 0.12 * u, -0.45, 1.42, 0)},
      {s:R('ba12'), who:R('rep'), c:W.rep, f:42, on() { set({rep:[0.25, 0], v:[-0.75, -0.2, 0.1], os:[1.3, 0.25, 0.3]}); E.react(V, 'cheer', 9); E.react(os, 'cheer', 9); S('crowd_cheer', {vol:0.7}); }, cam:u => at(0.1, 1.6 + 2.0 * e(u), -2.8 - 4.6 * e(u), 0, 1.4 - 0.75 * e(u), 0)}];
    REEL.play(L, {ac:'#8fd0ff', tick(dt) { W.tick(dt); for (const c of [V, os]) if (c.root.visible) animChar(c, dt, 0, 'idle'); squad.forEach(q => { if (!q.isHero) { q.c.root.rotation.y = q.h; animChar(q.c, dt, 0, q.team ? 'idle' : 'cheer'); } }); crowd.forEach(p => animChar(p.c, dt, 0, p.flag ? 'flag' : 'cheer')); if (Math.random() < dt * 1.0) burst(E.fw, rand(-40, 40), rand(30, 50), FC.z + rand(30, 60), 130, 14, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); }, end() { cast(0); W.remove(); scene.remove(os.root); const k = ALLCHARS.indexOf(os); if (k >= 0) ALLCHARS.splice(k, 1); V.root.visible = true; }}, done); };
  // the power-ups of the match (js/bapower.js): bazooka shot, rehearsed move, curling shot
  let fx = null;
  const makeFx = () => { if (fx) fx.reset(); fx = BAPOWER.make({FC, FW, FD, GH, ball, squad, keeper, ctl:() => ctl, setCtl:e => { ctl = e; }, owner:() => owner, setOwner:e => { owner = e; }, outOf, stick, ev, post, roar, goalIn, gkGain, clearCharge:() => { charge = null; }}); E.auraAt = () => match && ctl ? ctl.pos : null; };
  function startMatch() {
    match = {t:0, hint:9}; them = 0; updScore(); E.timeLeft = Math.max(E.timeLeft, 180); M.play('tangoCancha', 0.8);   /* the city's own tango, at half its volume, under the match */ updHUD(); bigCall('ko', (T('ba.clubUs') + ' × ' + T('ba.clubThem')).toUpperCase()); S('ref_whistle') || sfx(2900, 0.5, 'sine', 0.06);
    E.player.crouch = false; ctl = H; cursor.visible = true; camX = FC.x; makeFx(); resetBall();
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.converted = true; e.el.style.display = 'none'; });
  }
  function resetBall(kick) {   // kick: team that restarts play (the one that conceded); the other team waits in its own half, outside the centre circle
    if (kick === undefined) kick = 0;
    ball.hold = null; if (fx) fx.reset();
    ball.pos.set(FC.x, 0.22, FC.z); ball.vel.set(0, 0, 0); ball.kb = null; owner = null; charge = null; if (match) { match.freeze = 1.5; const mm = match; setTimeout(() => { if (match === mm && !mm.pause) whistle('start'); }, 1000); }   // the referee restarts play
    squad.forEach(e => { if (!e.isHero) { e.pos.copy(e.home); e.h = e.team ? -Math.PI / 2 : Math.PI / 2; } e.vel.set(0, 0, 0); e.holdT = 0; e.stun = 0; e.noTouch = 0; e.slide = 0; e.down = 0; e.pend = null;  e.k = null; e.act = null; e.runT = 0; e.ctrl = 0; });
    if (match) { match.ko = kick;
      const R = 3.8, put = (e, dx, dz) => { e.pos.set(FC.x + dx, 0, FC.z + dz); };
      if (kick === 0) { E.player.pos.set(FC.x - 1.2, 0, FC.z - 0.4); E.player.h = Math.PI / 2; ctl = H;
        const w = [[R, 0], [R + 0.8, -5], [R + 0.8, 5], [R + 3.5, 0]]; rivals.forEach((r, i) => put(r, w[i][0], w[i][1])); }
      else { put(rivals[3], 0.9, 0); put(rivals[0], R + 4, 0); put(rivals[1], R, -5); put(rivals[2], R, 5);
        E.player.pos.set(FC.x - R - 0.4, 0, FC.z - 0.8); E.player.h = Math.PI / 2; ctl = H; put(mates[0], -R - 3.5, 0); put(mates[1], -R - 0.2, -5); put(mates[2], -R - 0.2, 5); }
      rivals.forEach(r => { r.h = -Math.PI / 2; }); mates.forEach(m => { m.h = Math.PI / 2; }); }
  }
  const ev = (k) => { if (match) { match.st = match.st || {}; match.st[k] = (match.st[k] || 0) + 1; } }; // match statistics
  function scored(us) {
    owner = null; charge = null; ev(us ? 'goalUs' : 'goalThem');
    if (!us) { them++; updScore(); updHUD(); E.det = Math.min(0.9, E.det + 0.2); resetBall(0); return; }
    match.pause = true; sfx(1200, 0.3, 'square', 0.05);
    const q = T('ba.q')[E.drawT('ba.q')];
    E.quiz({who:T('ba.standWho'), say:q[0], ask:T('ba.standAsk'), options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
      match.pause = false;
      if (ok) { goals++; updScore(); jingle(); crowd.forEach(p => p.hop = 1.5); burst(E.confetti, FC.x + FW, 3, FC.z, 120, 7, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); updHUD(); if (goals >= NEED2) { fullTime(); return; } bigCall('ok', (T('ba.clubUs') + '  ' + goals + ' × ' + them + '  ' + T('ba.clubThem')).toUpperCase(), 1.7); }
      else toast('📺 ' + T('ba.var'), 2.5);
      resetBall(ok ? 1 : 0);
    }});
  }
  function goalIn(us) { // the ball has crossed the line: it carries on into the net, the stand reacts
    match.goal = {us, t:0, gx:us ? FC.x + FW : FC.x - FW, s:us ? 1 : -1}; owner = null; charge = null;
    S('ball_net', {pos:ball.pos, ref:16});
    bigCall(us ? 'goal' : 'goalT', us ? T('ba.clubUs').toUpperCase() : T('ba.clubThem').toUpperCase() + '  ·  ' + goals + ' × ' + (them + 1), 1.75);
    if (us) { if (!S('stadium_goal', {duck:0.45, delay:0.1})) crowdSound('goal'); crowd.forEach(p => p.hop = 3); burst(E.confetti, FC.x + FW, 3, FC.z, 140, 7, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); fireworks(); fireworks(); }
    else { roar(1.6, 0.45); sfx(180, 0.6, 'sawtooth', 0.03, 90); }
  }
  function netStep(G, dt) { // inside the goal: the back net and the sloping roof net catch the ball and kill its speed, the side nets keep it in
    ball.vel.y -= 14 * dt; ball.pos.addScaledVector(ball.vel, dt);
    const d = (ball.pos.x - G.gx) * G.s;   // depth behind the line (0 .. 1)
    if (d > 0.88) { ball.pos.x = G.gx + G.s * 0.88; ball.vel.x = -G.s * Math.abs(ball.vel.x) * 0.12; ball.vel.z *= 0.5; ball.vel.y *= 0.5; }
    const roof = 2.0 - d - 0.22; if (ball.pos.y > roof) { ball.pos.y = roof; ball.vel.y = -Math.abs(ball.vel.y) * 0.25; ball.vel.x *= 0.6; }
    if (Math.abs(ball.pos.z - FC.z) > GH - 0.25) { ball.pos.z = FC.z + Math.sign(ball.pos.z - FC.z) * (GH - 0.25); ball.vel.z *= -0.25; }
    if (d < 0.05 && ball.vel.x * G.s < 0) { ball.vel.x *= -0.2; }
    if (ball.pos.y < 0.22) { ball.pos.y = 0.22; ball.vel.y = Math.abs(ball.vel.y) > 1.5 ? -ball.vel.y * 0.35 : 0; ball.vel.x *= 1 - dt * 2.5; ball.vel.z *= 1 - dt * 2.5; }
    ball.m.position.set(ball.pos.x, ball.pos.y - 0.22 + BALL_R, ball.pos.z); spinBall(ball.vel.x, ball.vel.z, dt);
  }
  function post() { if (!match.postT || match.t - match.postT > 0.3) { match.postT = match.t; sfx(1650, 0.35, 'triangle', 0.07, 1500); sfx(820, 0.25, 'sine', 0.05); } }
  function fireworks() { burst(E.fw, FC.x + rand(-18, 18), rand(16, 26), FC.z - FD - rand(4, 12), 150, 13, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  function roar(dur, vol) { // the stand: filtered noise swelling and fading (cheers), with a few whistles on top
    const ctx = M.ctx; if (!ctx || M.muted || !M.fxOn) return; const t0 = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (0.75 + 0.25 * Math.sin(i / ctx.sampleRate * 2 * Math.PI * 3.1));
    const src = ctx.createBufferSource(); src.buffer = buf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.5 * vol, t0 + 0.3); g.gain.setValueAtTime(0.5 * vol, t0 + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp).connect(lp).connect(g).connect(M.fx); src.start(t0); src.stop(t0 + dur);
    if (vol > 0.5) for (let i = 0; i < 5; i++) setTimeout(() => sfx(rand(1800, 2600), 0.25, 'sine', 0.025, rand(1500, 3000)), 200 + i * rand(150, 380));
  }
  // ---- stadium sounds: the bombo (drum) and clapping of the Argentine stand, and the referee's whistle ----------------------------------
  function drumHit(t, f, vol) { const ctx = M.ctx, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.16); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28); o.connect(g).connect(M.fx); o.start(t); o.stop(t + 0.3); }
  function clapHit(t, vol) { const ctx = M.ctx, n = Math.floor(ctx.sampleRate * 0.07), buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.5);
    const s = ctx.createBufferSource(); s.buffer = buf; const hp = ctx.createBiquadFilter(); hp.type = 'bandpass'; hp.frequency.value = 1900; hp.Q.value = 0.8; const g = ctx.createGain(); g.gain.value = vol; s.connect(hp).connect(g).connect(M.fx); s.start(t); }
  function crowdSound(kind) { // 'goal': a long roar over a drum pattern with claps; 'power': the stand starts drumming and clapping for you
    const ctx = M.ctx; if (!ctx || M.muted || !M.fxOn) return; const goal = kind === 'goal', dur = goal ? 5.2 : 3.6, vol = goal ? 1 : 0.8, t0 = ctx.currentTime + 0.05, beat = goal ? 0.4 : 0.44;
    roar(dur, vol);
    for (let b = 0; b * beat < dur - 0.5; b++) { const t = t0 + b * beat, acc = b % 4 === 0, fade = Math.min(1, (dur - b * beat) / 1.2); drumHit(t, acc ? 78 : 92, (acc ? 0.5 : 0.36) * vol * fade); if (b % 4 === 2) drumHit(t + beat * 0.5, 100, 0.26 * vol * fade); if (b % 2 === 1) { clapHit(t + beat * 0.5, 0.2 * vol * fade); clapHit(t + beat * 0.5 + 0.03, 0.13 * vol * fade); } }
    for (let i = 0; i < 6; i++) setTimeout(() => { const f = rand(320, 520); sfx(f, 0.55, 'sawtooth', 0.012, f * rand(0.9, 1.25)); }, 150 + i * rand(300, 700));   // voices
  }
  function whistle(kind) { // the referee's pea whistle: a piercing tone (two close frequencies, so it beats) with a fast trill. 'end' = two short blasts and one long one
    if (S(kind === 'end' ? 'ref_whistle_end' : 'ref_whistle', {must:true})) return;
    const ctx = M.ctx; if (!ctx || M.muted || !M.fxOn) return; const blasts = kind === 'end' ? [[0, 0.32], [0.5, 0.32], [1.0, 0.95]] : [[0, 0.75]];
    blasts.forEach(([d, len]) => { const t = ctx.currentTime + 0.02 + d, o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain(), vb = ctx.createGain(), g = ctx.createGain(), env = ctx.createGain();
      o1.type = 'sine'; o2.type = 'sine'; o1.frequency.value = 2860; o2.frequency.value = 3090; lfo.frequency.value = 27; lg.gain.value = 0.5; g.gain.value = 0.5; vb.gain.value = 90; lfo.connect(lg).connect(g.gain); lfo.connect(vb); vb.connect(o1.frequency); vb.connect(o2.frequency);
      env.gain.setValueAtTime(0.0001, t); env.gain.linearRampToValueAtTime(0.2, t + 0.03); env.gain.setValueAtTime(0.2, t + len - 0.06); env.gain.linearRampToValueAtTime(0.0001, t + len);
      o1.connect(g); o2.connect(g); g.connect(env).connect(M.fx); [o1, o2, lfo].forEach(o => { o.start(t); o.stop(t + len + 0.05); }); });
  }
  // ---- football helpers -------------------------------------------------------------------------
  const dirOf = (t) => t === 0 ? 1 : -1;                          // team 0 attacks +x (to the right on screen), team 1 attacks -x
  const oppGoalX = (t) => FC.x + dirOf(t) * FW, ownGoalX = (t) => FC.x - dirOf(t) * FW;
  const fdist = (e) => Math.hypot(ball.pos.x - e.pos.x, ball.pos.z - e.pos.z);
  const outOf = (t) => squad.filter(o => o.team === t && o.role === 'out');
  const BALL_R = 0.14, _ax = new THREE.Vector3();   // visual radius of the ball (0.14 m: in proportion to the players)
  function spinBall(vx, vz, dt) { const sp = Math.hypot(vx, vz); if (sp > 0.05) { _ax.set(vz, 0, -vx).normalize(); ball.m.rotateOnWorldAxis(_ax, sp * dt / BALL_R); } }   // rolls about the axis perpendicular to its travel
  function kickBall(e, dx, dz, sp, lift, now) { // the player plants, turns and strikes: the ball leaves at the moment of contact (about 40% into the swing), not when the button is pressed
    const l = Math.hypot(dx, dz) || 1, big = sp > 13 || lift > 3, d = big ? 0.45 : 0.38; owner = null; e.noTouch = 0.45 + (now ? 0 : d * 0.4); e.holdT = 0; e.act = {m:big ? 'kick' : 'pass', t:0, d};
    ball.kb = e; ball.shot = (ball.shot || 0) + 1; S('ball_kick', {pos:ball.pos, ref:16, vol:sp > 12 ? 1 : 0.7}) || sfx(sp > 12 ? 150 : 210, 0.08, 'triangle', 0.07);
    if (now) { ball.vel.set(dx / l * sp, lift, dz / l * sp); e.h = Math.atan2(dx, dz); return; }
    ball.vel.set(0, 0, 0); e.pend = {t:d * 0.4, vx:dx / l * sp, vy:lift, vz:dz / l * sp, h:Math.atan2(dx, dz)}; ball.hold = e;
  }
  function pendStep(e, dt) { // the plant-and-strike: slows to a stop while turning to the target, then the ball is released
    const q = e.pend; q.t -= dt; e.vel.x *= Math.max(0, 1 - dt * 9); e.vel.z *= Math.max(0, 1 - dt * 9); e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.speed = Math.hypot(e.vel.x, e.vel.z); e.h = turnTo(e.h, q.h, dt * 16);
    if (q.t <= 0) { ball.vel.set(q.vx, q.vy, q.vz); e.pend = null; if (ball.hold === e) ball.hold = null; ball.kb = e; }
  }
  function slideStep(e, dt) { // the sliding tackle runs for every player (also when control moves to a team-mate in mid-slide), so nobody stays stuck on the ground
    if (e.slide > 0) { e.slide -= dt; e.pos.x = clamp(e.pos.x + Math.sin(e.h) * 6.5 * dt, FC.x - FW + 0.4, FC.x + FW - 0.4); e.pos.z = clamp(e.pos.z + Math.cos(e.h) * 6.5 * dt, FC.z - FD + 0.4, FC.z + FD - 0.4); e.speed = 0; e.vel.set(0, 0, 0);
      if (ball.pos.y < 0.8 && !ball.hold && !(fx && fx.ballBusy()) && fdist(e) < 1.15 && (!owner || owner.team !== e.team)) { if (owner) { owner.noTouch = 0.8; owner.stun = 0.5; } owner = null; ball.vel.set(Math.sin(e.h) * 7, 0.6, Math.cos(e.h) * 7); ev('tackle' + e.team); sfx(100, 0.12, 'square', 0.05); }
      if (e.slide <= 0) e.down = 0.55; return true; }
    if (e.down > 0) { e.down -= dt; e.speed = 0; e.vel.set(0, 0, 0); return true; }
    return false;
  }
  function laneClear(a, bx, bz, team) { // no opponent close to the passing line
    const ax = a.pos.x, az = a.pos.z, vx = bx - ax, vz = bz - az, L2 = vx * vx + vz * vz || 1;
    return !squad.some(o => { if (o.team === team) return false; const t = clamp(((o.pos.x - ax) * vx + (o.pos.z - az) * vz) / L2, 0, 1); return Math.hypot(ax + vx * t - o.pos.x, az + vz * t - o.pos.z) < 1.2; });
  }
  function passTo(e, m, kind) { // 'ground' to feet, 'through' into space towards goal, 'lob' over the defenders
    const lead = kind === 'through' ? 1.0 : 0.4, ahead = kind === 'through' ? 3.2 : 0;
    const tx = clamp(m.pos.x + m.vel.x * lead + dirOf(e.team) * ahead, FC.x - FW + 1, FC.x + FW - 1), tz = m.pos.z + m.vel.z * lead, d = Math.hypot(tx - e.pos.x, tz - e.pos.z);
    if (kind === 'lob') kickBall(e, tx - e.pos.x, tz - e.pos.z, clamp(d * 0.82 + 3.5, 7, 15), clamp(4 + d * 0.22, 4.5, 8)); else kickBall(e, tx - e.pos.x, tz - e.pos.z, clamp(d * 1.35 + 5, 7, 16), 0.3);
    m.runT = kind === 'through' ? 1.6 : 0; m.runX = tx; m.runZ = tz; ev('pass' + e.team);
  }
  function shoot(e, power, aimZ) { // AI: the corner the keeper is not covering; player: the corner chosen with the stick, height from the power bar
    const gk = e.team === 0 ? keeper : ourGK, side = aimZ !== undefined ? aimZ : (gk.pos.z > FC.z ? -1 : 1), err = (e === ctl ? 0.35 : (E.diff === 'hard' ? 0.35 : E.diff === 'easy' ? 0.9 : 0.6));
    const tz = FC.z + side * (GH - 0.6) + rand(-err, err), tx = oppGoalX(e.team) + dirOf(e.team) * 0.5;
    const sp = e === ctl ? 12.5 + clamp(power, 0, 1.12) * 8.5 : power, hT = e === ctl ? 0.3 + 1.5 * clamp(power, 0, 1.12) : rand(0.3, 1.7);   // the harder the shot, the higher it crosses the line; past full power it can clear the bar
    const d = Math.hypot(tx - e.pos.x, tz - e.pos.z), t = d / sp, vy = clamp((hT - 0.22 + 7 * t * t) / t, 0.2, 9.5);
    kickBall(e, tx - e.pos.x, tz - e.pos.z, sp, vy); e.act = {m:'kick', t:0, d:0.45}; if (e.pend) e.pend.t = 0.18;
    ev('shot' + e.team);
  }
  const pressure = (e) => Math.min(...squad.filter(o => o.team !== e.team && o.role === 'out').map(o => Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z)));
  const stick = () => { const mv = readMove(); return SCR.por ? {x:mv.iz, z:mv.ix, l:mv.l} : {x:mv.ix, z:-mv.iz, l:mv.l}; }; // the camera looks from the stand: screen right = +x, screen up = -z
  function pickMate(e) { // the nearest team-mate in the direction the stick points (or the player faces); the cone widens if nobody is there
    const st = stick(), dx = st.l > 0.3 ? st.x / st.l : Math.sin(e.h), dz = st.l > 0.3 ? st.z / st.l : Math.cos(e.h);
    for (const cmin of [0.55, 0.2, -0.3]) { let best = null, bs = 1e9;
      (e.team === 0 && e !== ourGK ? outOf(0).concat(Math.hypot(ourGK.pos.x - e.pos.x, ourGK.pos.z - e.pos.z) < 16 ? [ourGK] : []) : outOf(e.team)).forEach(m => { if (m === e) return; const vx = m.pos.x - e.pos.x, vz = m.pos.z - e.pos.z, d = Math.hypot(vx, vz) || 1, c = (vx * dx + vz * dz) / d; if (c < cmin) return; const sc = d * (1.6 - c); if (sc < bs) { bs = sc; best = m; } });
      if (best) return best; }
    return null;
  }
  function switchPlayer() { const c = outOf(0).filter(o => o !== ctl).sort((a, b) => fdist(a) - fdist(b))[0]; if (c) { ctl = c; sfx(900, 0.05, 'sine', 0.04); } }
  function tackle(e, slide) {
    if (e.down > 0 || e.slide > 0 || e.pend) return;
    if (slide) { e.slide = 0.3; const st = stick(); if (st.l > 0.3) e.h = Math.atan2(st.x, st.z); sfx(160, 0.18, 'sawtooth', 0.04); return; }
    if (owner && owner.team !== e.team && owner.role === 'out' && fdist(e) < 1.6) startPoke(e, owner, 0.62);
  }
  // standing tackle (pass key next to the carrier, and the AI defenders): she steps in, plants, and jabs the nearer foot at the ball; whether it comes away is decided at the moment of contact
  const POKE_D = 0.5, POKE_HIT = 0.21;
  function startPoke(e, victim, chance) {
    if (e.poke || e.down > 0 || e.slide > 0 || e.pend) return;
    const fx = Math.sin(e.h), fz = Math.cos(e.h), lat = (ball.pos.x - e.pos.x) * fz - (ball.pos.z - e.pos.z) * fx;   // ball to her right (+) or left (-): that foot goes for it
    e.poke = {t:0, victim, chance, done:false}; e.act = {m:'poke', t:0, d:POKE_D, side:lat >= 0 ? 1 : -1}; e.noTouch = 0;
  }
  function pokeStep(e, dt) {
    const k = e.poke; if (!k) return false; k.t += dt;
    const dx = ball.pos.x - e.pos.x, dz = ball.pos.z - e.pos.z, d = Math.hypot(dx, dz);
    e.h = turnTo(e.h, Math.atan2(dx, dz), dt * 12);
    if (k.t < POKE_HIT && d > 0.75) { const sp = 2.6 * (1 - k.t / POKE_HIT); e.pos.x += dx / d * sp * dt; e.pos.z += dz / d * sp * dt; }   // the lunge in
    e.vel.set(0, 0, 0); e.speed = 0;
    if (!k.done && k.t >= POKE_HIT) { k.done = true; const prev = k.victim;
      if (owner === prev && prev && fdist(e) < 1.3 && Math.random() < k.chance) { owner = null; prev.noTouch = 0.7; prev.stun = 0.3;
        if (k.ai) ball.vel.set(k.ai * rand(3, 5), 0.3, rand(-2, 2)); else ball.vel.set((e.pos.x - prev.pos.x) * 2.5 + Math.sin(e.h) * 1.2, 0.2, (e.pos.z - prev.pos.z) * 2.5 + Math.cos(e.h) * 1.2); ball.kb = e; ev('tackle' + e.team);
        S('ball_kick', {pos:ball.pos, ref:14, vol:0.45, rate:1.15}) || sfx(100, 0.12, 'square', 0.05); if (prev === ctl) toast('🦵', 0.6); }
      else e.noTouch = 0.35; }   // missed: a moment off balance
    if (k.t >= POKE_D) { e.poke = null; return false; }
    return true;
  }
  P.onPower = (k) => { if (k === 'crowd') { crowdSound('power'); if (crowd) crowd.forEach(p => p.hop = 2.5); } };   // the stand answers the power-up with drums, claps and cheering
  P.onDialogClose = () => { if (match && match.pause && !match.over) { match.pause = false; toast('📺 ' + T('ba.var'), 2.5); resetBall(); } };
  P.action = (a) => {
    if (!match) return a === 'fire';
    if (match.pause || match.freeze > 0 || (fx && fx.busy())) return true;
    if (a === 'mega' && fx && fx.held && owner === ctl && ctl.role === 'out') { fx.use(); return true; }   // with the ball and a power in hand, the switch key plays it
    if (owner === ourGK && ourGK.k && (ourGK.k.s === 'hold' || ourGK.k.s === 'foot') && !ourGK.k.give && ourGK.k.t > 0.3 && !ourGK.k.cmd) {   // our keeper has the ball: shoot key = long kick, pass key = pass to the team-mate the stick points at, C = throw
      const sh = a === 'fire' || (a === 'talk' && !isTouch), ps = a === 'jump' || (a === 'talk' && isTouch) || a === 'use' || a === 'crouch';
      if (sh) { ourGK.k.cmd = {m:'kick'}; return true; } if (ps) { ourGK.k.cmd = {m:a === 'crouch' ? 'throw' : 'auto', to:pickMate(ourGK)}; return true; } }
    if (ctl === ourGK) return true;
    const has = owner === ctl, shootKey = a === 'fire' || (a === 'talk' && !isTouch), passKey = a === 'jump' || (a === 'talk' && isTouch);
    if (has) {
      if (shootKey && !charge) charge = {t:0, tap:true};
      else if (passKey || a === 'use' || a === 'crouch') { const m = pickMate(ctl), kind = a === 'use' ? 'through' : a === 'crouch' ? 'lob' : 'ground';
        if (m) { passTo(ctl, m, kind); ctl = m; } else { const st = stick(); kickBall(ctl, st.l > 0.3 ? st.x : Math.sin(ctl.h), st.l > 0.3 ? st.z : Math.cos(ctl.h), 11, kind === 'lob' ? 5 : 0.3); } }
    } else {
      if (passKey) tackle(ctl, false); else if (a === 'crouch') tackle(ctl, true); else if (shootKey && fdist(ctl) < 1.2 && !owner && ball.pos.y < 1.2) { owner = ctl; charge = {t:0, tap:true}; }
    }
    if (a === 'mega') switchPlayer();
    return true;
  };
  P.prompt = () => (!match && street()) ? {text:'⚽ ' + T('ba.enterPitch'), x:0, y:3, z:FC.z + FD + 1} : null;
  P._dbg = () => ({fx, setCtl:e => { ctl = e; }, st:match && match.st, match, ctl, owner, ball, goals, them, squad, startMatch, pre:() => beforeMatch(startMatch), tackle, keeper, ourGK, setOwner:(o) => { owner = o; }, gkGain});
  // on a phone: the buttons change with the ball. Ours: shoot (hold for power), pass, through ball, lob. Theirs: tackle, switch player, slide
  P.mob = m => { if (!match) return null; const L = m.L, gk = owner === ourGK; if (gk) return [m.act(0, 'pass', L('pass'), 'talk'), m.act(1, 'ball', L('kick'), 'fire', {big:1}), m.act(2, 'lob', L('hand'), 'crouch')];
    if (owner && owner.team === 0 || charge) { const o = [m.hold(0, 'ball', L('shoot'), {aim:0}), m.act(1, 'pass', L('pass'), 'talk', {big:1}), m.act(2, 'thru', L('thru'), 'use'), m.act(3, 'lob', L('lob'), 'crouch')]; if (fx && fx.held) o.push(m.act(4, {bazuca:'fire', ensaio:'list', efeito:'again'}[fx.held], L('power'), 'mega', {hot:1})); return o; }
    return [m.act(0, 'steal', L('steal'), 'talk'), m.act(1, 'sw', L('sw'), 'mega', {big:1}), m.act(2, 'slide', L('slide'), 'crouch')]; };
  P.drivePlayer = () => !!match;                                   // during the match the phase moves every player, the hero included
  P.camera = (dt) => { // TV camera high in the stand, panning with the ball
    if (!match || (E.state !== 'play' && E.state !== 'dialog')) return false;
    camX += (clamp(ball.pos.x * 0.85, FC.x - FW + 6.5, FC.x + FW - 6.5) - camX) * Math.min(1, dt * 3);
    if (SCR.por) {   // an upright phone: from behind our goal, attacking up the screen
      const z0 = fx ? fx.zoom * fx.zoom * (3 - 2 * fx.zoom) : 0, bx = clamp(ball.pos.x, FC.x - FW, FC.x + FW), bz = clamp(ball.pos.z - FC.z, -FD, FD); if (P._cz === undefined) P._cz = 0; P._cz += (bz * 0.72 - P._cz) * Math.min(1, dt * 3.2); P._cx = P._cx === undefined ? bx : P._cx + (clamp(bx, FC.x - FW + 3, FC.x + FW - 5) - P._cx) * Math.min(1, dt * 3.2);
      camera.position.lerp(tmpV.set(P._cx - 12.5 + z0 * 3.5, 11.5 - z0 * 3.6, FC.z + P._cz), 1 - Math.exp(-dt * 6)); camera.lookAt(P._cx + 3.2 + z0 * 2, 0, FC.z + P._cz * 1.02); if (camera.fov !== 46) camera.fov = 46; camera.updateProjectionMatrix(); return true; }
    const zm = fx ? fx.zoom * fx.zoom * (3 - 2 * fx.zoom) : 0;   // the special shots are seen from closer
    camera.position.lerp(tmpV.set(camX + zm * 1.5, 12 - zm * 3.5, FC.z + FD + 10.5 - zm * 2.5), 1 - Math.exp(-dt * 6)); const lx = camX + (clamp(ball.pos.x, FC.x - FW, FC.x + FW) - camX) * zm * 0.75; camera.lookAt(lx, zm * 0.7, FC.z - 0.4 + (ball.pos.z - FC.z) * zm * 0.45);
    const fv = 43 - 9 * zm; if (Math.abs(camera.fov - fv) > 0.01) { camera.fov = fv; camera.updateProjectionMatrix(); } return true;
  };
  // ---- movement and AI --------------------------------------------------------------------------
  function moveTo(e, tx, tz, sp, dt) {
    tx = clamp(tx, FC.x - FW + 0.4, FC.x + FW - 0.4); tz = clamp(tz, FC.z - FD + 0.4, FC.z + FD - 0.4);
    const dx = tx - e.pos.x, dz = tz - e.pos.z, d = Math.hypot(dx, dz), want = d > 0.25 ? Math.min(sp, d * 3) : 0;
    const vx = d > 0.01 ? dx / d * want : 0, vz = d > 0.01 ? dz / d * want : 0, k = Math.min(1, dt * 7);
    e.vel.x += (vx - e.vel.x) * k; e.vel.z += (vz - e.vel.z) * k; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt;
    e.speed = Math.hypot(e.vel.x, e.vel.z);
    const face = e.speed > 0.6 ? Math.atan2(e.vel.x, e.vel.z) : Math.atan2(ball.pos.x - e.pos.x, ball.pos.z - e.pos.z);
    e.h = turnTo(e.h, face, dt * 9);
  }
  function human(e, dt) { // the controlled player follows the stick; Shift / RB sprints
    const st = stick(), run = E.stamStep(!!(keys.ShiftLeft || keys.ShiftRight || touchSprint || GP.connected && (navigator.getGamepads()[0] || {buttons:[]}).buttons[5] && navigator.getGamepads()[0].buttons[5].pressed), st.l > 0.08, dt), sp = (run ? 6.6 : 4.9) * (owner === e ? 0.9 : 1) * (charge ? 0.45 : 1) * (E.fx.crowd > 0 ? 1.2 : 1);
    const vx = st.x * sp, vz = st.z * sp, k = Math.min(1, dt * 9); e.vel.x += (vx - e.vel.x) * k; e.vel.z += (vz - e.vel.z) * k; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.speed = Math.hypot(e.vel.x, e.vel.z);
    if (st.l > 0.2) e.h = turnTo(e.h, Math.atan2(st.x, st.z), dt * 12);
    e.pos.x = clamp(e.pos.x, FC.x - FW + 0.4, FC.x + FW - 0.4); e.pos.z = clamp(e.pos.z, FC.z - FD + 0.4, FC.z + FD - 0.4);
  }
  function outfieldAI(e, dt, diff) {
    const sp = (e.team === 1 ? 4.9 * diff : 4.7) * (owner === e ? 0.84 : 1), dir = dirOf(e.team), mine = outOf(e.team);
    if (e.stun > 0) { e.stun -= dt; moveTo(e, e.pos.x, e.pos.z, 0, dt); return; }
    if (owner === e) { // ---- on the ball: shoot, pass or dribble
      e.think -= dt;
      const gx = oppGoalX(e.team), dGoal = Math.hypot(gx - e.pos.x, FC.z - e.pos.z), pr = pressure(e);
      if (e.think <= 0) { e.think = rand(0.2, 0.36);
        if (dGoal < (e.team === 1 ? 12.5 : 10.5) && Math.abs(e.pos.z - FC.z) < (e.team === 1 ? 7 : 6.5) && Math.random() < (e.team === 1 ? 0.85 : 0.7)) { shoot(e, rand(14.5, 18)); return; }
        const opts = mine.filter(m => m !== e && Math.hypot(m.pos.x - e.pos.x, m.pos.z - e.pos.z) > 2.5 && pressure(m) > 1.7 && laneClear(e, m.pos.x, m.pos.z, e.team)).sort((a, b) => (a.pos.x - b.pos.x) * -dir);
        const m = opts[0]; if (m) { const mGoal = Math.hypot(gx - m.pos.x, FC.z - m.pos.z); if ((pr < 2.4 && Math.random() < 0.75) || (mGoal < dGoal - 2 && Math.random() < 0.45) || Math.random() < 0.1) { passTo(e, m, mGoal < dGoal - 4 && Math.random() < 0.4 ? 'through' : 'ground'); return; } }
      }
      let tz = FC.z + (e.pos.z - FC.z) * 0.6; const def = squad.filter(o => o.team !== e.team && o.role === 'out').sort((a, b) => Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z) - Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z))[0];
      if (def && Math.hypot(def.pos.x - e.pos.x, def.pos.z - e.pos.z) < 3 && (def.pos.x - e.pos.x) * dir > 0) tz = e.pos.z + (e.pos.z >= def.pos.z ? 3 : -3);
      moveTo(e, e.pos.x + dir * 4, tz, sp, dt); return;
    }
    if (e.runT > 0) { e.runT -= dt; moveTo(e, e.runX, e.runZ, sp * 1.12, dt); return; } // running on to a through ball
    const ourBall = owner ? owner.team === e.team : false, loose = !owner;
    const rank = mine.filter(o => o !== ctl || e.team === 1).sort((a, b) => fdist(a) - fdist(b)).indexOf(e), presser = rank === 0;
    if (e.slideCd > 0) e.slideCd -= dt;
    if (e.team === 1 && presser && owner && owner.team !== e.team && owner.role === 'out' && !(e.slideCd > 0) && E.diff !== 'easy') { const d = fdist(e);   // close in on the carrier: a sliding tackle from a short distance
      if (d > 1.1 && d < 2.0 && Math.random() < 0.8 * diff * dt) { e.h = Math.atan2(ball.pos.x - e.pos.x, ball.pos.z - e.pos.z); e.slide = 0.3; e.slideCd = 3; sfx(160, 0.18, 'sawtooth', 0.04); return; } }
    if (e.team === 1 && rank === 1 && !ourBall && owner) { const og = ownGoalX(1); moveTo(e, ball.pos.x + (og - ball.pos.x) * 0.18, ball.pos.z + (FC.z - ball.pos.z) * 0.15, sp * 1.02, dt); return; }   // second defender: covers the first, between ball and goal
    if (e.team === 1 && rank === 1 && loose && Math.hypot(ball.vel.x, ball.vel.z) < 5) { moveTo(e, ball.pos.x, ball.pos.z, sp, dt); return; }
    if (presser && (!ourBall)) { moveTo(e, ball.pos.x + ball.vel.x * 0.3, ball.pos.z + ball.vel.z * 0.3, sp * (e.team === 0 ? 0.92 : 1), dt); return; } // press the carrier / chase the loose ball
    // formation: the block slides with the ball, pushes up in possession and drops when defending; defenders pick up the nearest opponent goal-side; everybody keeps their distance from the others
    const hx = (e.home.x - FC.x), shift = (ball.pos.x - FC.x) * 0.55 + (ourBall ? dir * (e.team === 1 ? 4.4 : 3.2) : loose ? 0 : -dir * (e.team === 1 ? 0.6 : 2.2));
    let fx = FC.x + hx + shift, fz = FC.z + (e.home.z - FC.z) * (ourBall ? 1.25 : 0.85) + (ball.pos.z - FC.z) * 0.3;
    if (!ourBall && !loose) { const ops = squad.filter(o => o.team !== e.team && o.role === 'out' && o !== owner).sort((a, b) => Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z) - Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z)), mk = ops[0];
      if (mk) { const og = ownGoalX(e.team), vx = og - mk.pos.x, vz = FC.z - mk.pos.z, vl = Math.hypot(vx, vz) || 1, w = e.team === 1 ? 0.45 * Math.min(1.2, diff) : 0.55; fx += (mk.pos.x + vx / vl * 1.5 - fx) * w; fz += (mk.pos.z + vz / vl * 1.5 - fz) * w; } }
    if (ourBall && owner && owner.role === 'out') { const dz = e.pos.z - owner.pos.z; if (Math.abs(dz) < 3) fz += (dz >= 0 ? 1 : -1) * (3 - Math.abs(dz)); fx += dir * 1.5; }   // offer a passing line: open space, ahead of the ball
    mine.forEach(o => { if (o === e) return; const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, d = Math.hypot(dx, dz); if (d < 2.6 && d > 0.01) { fx += dx / d * (2.6 - d) * 0.6; fz += dz / d * (2.6 - d) * 0.6; } });
    moveTo(e, fx, fz, sp * 0.88, dt);
  }
  // ---- goalkeeper: positions on the line goal-centre → ball (closing the angle), reads the shot (where / when it crosses), reacts after a delay that depends on the level, dives with a real lateral travel or leaps, then catches / parries; loose balls in the area are claimed; a ball kicked back by a team-mate may only be played with the feet (futsal back-pass rule); then he distributes: throw, roll, foot pass or long kick
  const GK_BOX = 5.6;                                                // depth of the keeper's area, from the goal line
  const gkSkill = (g) => g.team === 1 ? (E.diff === 'hard' ? 0.94 : E.diff === 'easy' ? 0.66 : 0.86) : 0.8;
  const handsOK = (g) => !(ball.kb && ball.kb !== g && ball.kb.team === g.team && ball.kb.role === 'out');
  function simBall(px) { // where and when does the ball cross the plane x = px? same physics as the match loop, up to 1.5 s ahead
    let x = ball.pos.x, y = ball.pos.y, z = ball.pos.z, vx = ball.vel.x, vy = ball.vel.y, vz = ball.vel.z; const s0 = Math.sign(x - px) || 1, dt = 1 / 60;
    for (let t = 0; t < 1.5; t += dt) { vy -= 14 * dt; x += vx * dt; y += vy * dt; z += vz * dt;
      if (y < 0.22) { y = 0.22; if (vy < -1.5) vy *= -0.45; else vy = 0; vx *= 1 - dt * 0.9; vz *= 1 - dt * 0.9; }
      if ((x - px) * s0 <= 0) return {t:t + dt, y, z}; }
    return null;
  }
  function gkLie(g, d) { g.down = d; g.downMax = d; g.lie = g.lastSide || 1; }   // after a dive: stays on the ground a moment, then gets up
  function clampGK(g) { const dir = dirOf(g.team), gx = ownGoalX(g.team); g.pos.x = dir > 0 ? clamp(g.pos.x, gx + 0.45, gx + GK_BOX) : clamp(g.pos.x, gx - GK_BOX, gx - 0.45); g.pos.z = clamp(g.pos.z, FC.z - FD + 0.5, FC.z + FD - 0.5); }
  function gkGain(g, foot) { // the ball is under control: in the hands, or at the feet (back-pass)
    owner = g; ball.kb = null; ball.vel.set(0, 0, 0); const diving = g.k && g.k.s === 'dive';   /* a ball taken in a leap is brought down on her feet */
    g.k = {s:foot ? 'foot' : 'hold', t:0, foot, hold:foot ? rand(0.5, 0.9) : rand(0.9, 1.5), cmd:null, give:null};
    if (diving) { const a = g.act, rem = a && (a.m === 'dive' || a.m === 'gkJump') ? Math.max(0, a.d - a.t) : 0; gkLie(g, 1.45); g.down += rem; g.k.hold += 1.45 + rem; } else if (!(g.act && (g.act.m === 'gkSave' || g.act.m === 'gkJump'))) g.act = foot ? {m:'receive', t:0, d:0.34} : {m:'gkCatch', t:0, d:0.62, hi:clamp((ball.pos.y - 0.25) / 1.0, 0, 1)};   /* a dive finishes with the ball in the gloves (she secures it on the ground, draws it in, then gets up with it); a save already under way gathers it into the chest; anything else is picked up here */
    ev('catch' + g.team); if (g.team === 0) { toast('🧤', 0.8); match.hint = Math.max(match.hint, 3.5); } sfx(130, 0.08, 'sine', 0.05);
  }
  // does she hold it? v = speed of the ball, off = how far to the side of her, y = its height. A ball at the body is held unless it is really hit; stretching sideways, reaching over her head or diving makes it harder
  const gkHolds = (v, off, y, sk, dive) => clamp((1.27 - (v - 9) / 17) * (0.72 + 0.32 * sk) - Math.max(0, off - 0.42) * 0.5 - (y > 1.9 ? 0.22 : 0) - (dive ? 0.2 : 0), v < 9 ? 0.96 : 0.03, 0.985);
  function gkTouch(g, k, sk) { // glove / body contact with the ball. returns true when the ball was caught, parried or controlled
    if (g.noTouch > 0 || (owner && owner !== g)) return false;
    const a = g.act, sv = a && a.m === 'gkSave' ? a : null, dir = dirOf(g.team), dv = k.s === 'dive' && a ? clamp(a.t / a.d * 2.0, 0, 1) : 0, ext = dv * dv * (3 - 2 * dv), sideZ = k.sideZ || 0;
    const cz = g.pos.z + sideZ * ext * 0.3, rz = 0.46 + ext * 0.3 + (sv ? 0.4 : 0), up = k.s === 'jump' && a ? 0.7 * Math.sin(clamp(a.t / a.d, 0, 1) * Math.PI) : 0, top = (k.s === 'dive' ? 1.9 : 2.3) + up;
    const dx = Math.abs(ball.pos.x - g.pos.x), dz = Math.abs(ball.pos.z - cz), sp2 = Math.hypot(ball.vel.x, ball.vel.z), closing = (ball.pos.x - g.pos.x) * ball.vel.x <= 0.5 || sp2 < 4;
    if (dx > 0.75 || dz > rz || ball.pos.y > top || !closing) return false;
    const v = ball.vel.length(), hands = handsOK(g), low = ball.pos.y < 0.5;
    let pc = gkHolds(v, dz, ball.pos.y, sk, k.s === 'dive');
    if (!hands) { if (v < 12 && ball.pos.y < 1.3) { gkGain(g, true); return true; } pc = 0; }
    else if (sv ? sv.kind === 'catch' : Math.random() < pc) { gkGain(g, false); return true; }
    // parried (or, with no hands allowed, cleared with the feet): away from the goal and to the side
    const sgn = Math.sign(ball.pos.z - FC.z) || (Math.random() < 0.5 ? 1 : -1);
    ball.vel.set(dir * (hands ? 2.5 + Math.abs(ball.vel.x) * 0.3 : 6 + Math.abs(ball.vel.x) * 0.25), clamp(Math.abs(ball.vel.y) * 0.4 + 1.6 + Math.random() * 1.5, 1.2, 5), sgn * (hands ? 2 + Math.random() * 3.5 : rand(-3, 3)));
    if (sv && hands) { ball.vel.y = 1.0 + (sv.hi || 0) * 3.4 + Math.random() * 1.2; ball.vel.x = dir * (2.8 + v * 0.22); }   // a parry: the keeper's hand flicks it up and away, over the bar when it is high
    ball.kb = null; g.noTouch = 0.45; ev('save' + g.team); if (v > 9) { toast('🧤', 0.6); sfx(120, 0.1, 'sine', 0.06); }
    return true;
  }
  function gkRelease(g, k, cmd) { // choose receiver and way of playing it
    const dir = dirOf(g.team), mates = outOf(g.team), gkPr = pressure(g);
    const cand = mates.map(o => ({o, d:Math.hypot(o.pos.x - g.pos.x, o.pos.z - g.pos.z), pr:pressure(o), lane:laneClear(g, o.pos.x, o.pos.z, g.team)})).filter(c => (c.o.pos.x - g.pos.x) * dir > 0.5);
    let m = cmd && cmd.to, mode = cmd && cmd.m;
    if (!m) { const free = cand.filter(c => c.pr > 2.2 && c.lane).sort((a, b) => a.d - b.d); m = (free[0] || cand.sort((a, b) => b.pr - a.pr)[0] || {o:mates[0]}).o; }
    if (mode === 'kick' && !(cmd && cmd.to)) m = (cand.sort((a, b) => (b.o.pos.x - a.o.pos.x) * dir)[0] || {o:m}).o;   // a long clearance goes to the most advanced team-mate
    const d = Math.hypot(m.pos.x - g.pos.x, m.pos.z - g.pos.z);
    if (!mode || mode === 'auto') mode = k.foot ? (d < 9 ? 'push' : 'kick') : (d < 6 ? 'roll' : d < 17 ? 'throw' : 'kick');
    if (mode === 'roll' && k.foot) mode = 'push';
    if (mode === 'throw' && k.foot) mode = d < 9 ? 'push' : 'kick';
    g.k.give = {to:m, mode, t:0, d:mode === 'throw' ? 0.8 : mode === 'kick' ? 0.55 : 0.5}; g.act = {m:mode === 'throw' ? 'gkThrow' : mode === 'kick' ? 'kick' : 'pass', t:0, d:g.k.give.d};
  }
  function gkGive(g, k, dt) { // the animation runs; the ball is released at the right instant
    const G = k.give, t = G.to; G.t += dt; const p = G.t / G.d; g.speed = 0; g.vel.set(0, 0, 0); g.h = turnTo(g.h, Math.atan2(t.pos.x - g.pos.x, t.pos.z - g.pos.z), dt * 9);
    const hand = G.mode === 'throw'; if (hand ? p < 0.5 : p < 0.42) { if (hand) handBall(g, 1.05 + p * 2.0, 0.3 - p * 0.9, true); else { ball.pos.set(g.pos.x + Math.sin(g.h) * 0.5, G.mode === 'kick' ? 0.55 : 0.22, g.pos.z + Math.cos(g.h) * 0.5); ball.vel.set(0, 0, 0); } return; }
    const tx = t.pos.x + t.vel.x * 0.4, tz = t.pos.z + t.vel.z * 0.4, d = Math.hypot(tx - g.pos.x, tz - g.pos.z), y0 = ball.pos.y;
    const sp = G.mode === 'throw' ? clamp(d * 0.75 + 5, 8, 14) : G.mode === 'kick' ? clamp(d * 0.9 + 6, 11, 19) : clamp(d * 1.2 + 4, 6, 13), tt = d / sp;
    const vy = G.mode === 'throw' ? clamp((0.4 - y0 + 7 * tt * tt) / tt, 0.5, 7) : G.mode === 'kick' ? clamp((0.3 - y0 + 7 * tt * tt) / tt, 2, 9) : 0.2;
    const act = g.act; kickBall(g, tx - g.pos.x, tz - g.pos.z, sp, vy, true); g.act = act; ball.kb = g; k.give = null; k.s = 'guard'; k.t = 0; g.noTouch = 0.6; t.runT = 0; ev('pass' + g.team); (G.mode !== 'throw' && S('ball_kick', {pos:ball.pos, ref:16, vol:0.6})) || sfx(G.mode === 'throw' ? 260 : 190, 0.08, 'triangle', 0.05);
    if (g.team === 0) ctl = t;
  }
  function gkMove(g, tx, tz, sp, dt) { // smooth lateral shuffling: speed-limited, eased, no stop-and-go; the body stays square to the pitch
    const dx = tx - g.pos.x, dz = tz - g.pos.z, d = Math.hypot(dx, dz), want = Math.min(sp, d * 4.5), vx = d > 0.02 ? dx / d * want : 0, vz = d > 0.02 ? dz / d * want : 0, k = Math.min(1, dt * 6);
    g.vel.x += (vx - g.vel.x) * k; g.vel.z += (vz - g.vel.z) * k; g.pos.x += g.vel.x * dt; g.pos.z += g.vel.z * dt; g.speed = Math.hypot(g.vel.x, g.vel.z);
  }
  function keeperAI(g, dt) {
    const dir = dirOf(g.team), goalX = ownGoalX(g.team), sk = gkSkill(g), gsp = 4.6 * (0.9 + 0.2 * sk), fwd = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    const k = g.k || (g.k = {s:'guard', t:0}); k.t += dt;
    // ---- with the ball (hands or feet)
    if (owner === g && (k.s === 'hold' || k.s === 'foot')) {
      if (g.down > 0) { g.down -= dt; g.speed = 0; return; }
      if (k.give) { gkGive(g, k, dt); return; }
      if (g.team === 0 && ctl === g) { const st = stick(), sp = k.foot ? 3.2 : 2.0, tvx = st.l > 0.25 ? st.x / st.l * sp * Math.min(1, st.l) : 0, tvz = st.l > 0.25 ? st.z / st.l * sp * Math.min(1, st.l) : 0, kk = Math.min(1, dt * 8);   // our keeper is played by the player: she walks / dribbles inside her area and turns to where the stick points
        g.vel.x += (tvx - g.vel.x) * kk; g.vel.z += (tvz - g.vel.z) * kk; g.pos.x += g.vel.x * dt; g.pos.z += g.vel.z * dt; g.speed = Math.hypot(g.vel.x, g.vel.z); if (st.l > 0.25) g.h = turnTo(g.h, Math.atan2(st.x, st.z), dt * 9); clampGK(g); }
      else { moveTo(g, goalX + dir * 1.4, g.pos.z + (FC.z - g.pos.z) * 0.25, 1.3, dt); g.h = turnTo(g.h, fwd, dt * 6); clampGK(g); }   // steps up to the edge of the area and looks upfield
      const force = k.t > (g.team === 0 ? 4.5 : 1.8) && k.t >= k.hold;   // our keeper waits for the player's order (pass / shoot key), then plays it himself
      if (k.cmd || force || (g.team === 1 && k.t >= k.hold)) gkRelease(g, k, k.cmd);
      return;
    }
    if (k.s === 'hold' || k.s === 'foot') { k.s = 'guard'; k.t = 0; }   // lost the ball (reset)
    if (g.down > 0) { g.down -= dt; g.speed = 0; g.vel.set(0, 0, 0); return; }   // getting up after a dive
    if (k.s === 'guard' && g.act && (g.act.m === 'gkThrow' || g.act.m === 'kick' || g.act.m === 'pass') && k.t < 0.9) { g.speed = 0; g.vel.set(0, 0, 0); return; }   // follow-through of the throw / kick
    // ---- a dive or a leap in progress
    if (k.s === 'dive' || k.s === 'jump') {
      const a = g.act; g.speed = 0; g.vel.set(0, 0, 0);
      if (!a || (a.m !== 'dive' && a.m !== 'gkJump')) { if (k.s === 'dive') gkLie(g, 0.9); k.s = 'guard'; k.t = 0; }
      else { const p = clamp(a.t / a.d, 0, 1);
        if (k.s === 'dive') { const u = clamp((p - 0.12) / 0.34, 0, 1); g.pos.z = k.z0 + k.sideZ * k.D * (u * u * (3 - 2 * u) * 0.35 + (1 - (1 - u) * (1 - u)) * 0.65); } else g.pos.z += clamp(k.tz - g.pos.z, -2.2 * dt, 2.2 * dt);
        clampGK(g); if (gkTouch(g, k, sk)) return;
        if (p >= 1) { k.s = 'guard'; k.t = 0; if (g.act && g.act.m === 'dive') gkLie(g, 0.9); g.act = null; } return; }
    }
    // ---- reading the play
    const speed = ball.vel.length(), toward = -ball.vel.x * dir;
    let tx, tz, sp = gsp;
    const bx = ball.pos.x - goalX, bz = ball.pos.z - FC.z, bl = Math.hypot(bx, bz) || 1, att = owner && owner.team !== g.team ? owner : null;
    const r = clamp(0.9 + bl * 0.06 + (att && Math.hypot(att.pos.x - goalX, att.pos.z - FC.z) < 7 ? 0.5 : 0), 1.0, 3.0);
    tx = goalX + dir * Math.max(0.7, Math.abs(bx / bl) * r); tz = FC.z + bz / bl * r;     // on the line from the middle of the goal to the ball
    const ownPass = !!(ball.kb && ball.kb !== g && ball.kb.team === g.team && ball.kb.role === 'out');   // a back-pass from a team-mate: no diving, she goes to play it with her feet
    if (!owner && !ownPass && k.s === 'guard' && !g.act && g.noTouch <= 0 && toward > 2.5) { // the shot arrives at the keeper: she gets her hands to it (catch it into her chest, or parry it) instead of standing still
      const ahead = (ball.pos.x - g.pos.x) * dir, dzb = ball.pos.z - g.pos.z;
      if (ahead > 0.25 && ahead < 6 && (ahead - 0.3) / toward < 0.2 && Math.abs(dzb) < 1.5 && ball.pos.y < 2.5) {
        const hi = clamp((ball.pos.y - 0.6) / 1.1, 0, 1), v = ball.vel.length(), pc = gkHolds(v, Math.abs(dzb), ball.pos.y, sk, false);
        g.act = {m:'gkSave', t:0, d:0.62, side:(Math.sign(dzb) || 1) * dir, hi, lat:clamp(dzb * dir / 0.9, -1, 1), kind:Math.random() < pc ? 'catch' : 'parry'}; } }
    if (!owner && !ownPass && toward > 3 && k.s === 'guard') { // a shot or a pass towards the goal
      const px = goalX + dir * clamp(Math.abs(g.pos.x - goalX), 0.6, 2.4);
      if (k.shot !== ball.shot) { k.shot = ball.shot; k.t0 = match.t; k.err = rand(-1, 1) * (1 - sk) * 1.7; k.react = 0.4 - sk * 0.3 + rand(0, 0.07); k.done = false; }
      if (!k.pred || match.t - k.predT > 0.05) { k.pred = simBall(px); k.predT = match.t; }
      const pr = k.pred;
      if (pr && Math.abs(pr.z - FC.z) < GH + 0.9 && pr.y < 2.6) {
        const ez = pr.z + k.err, left = pr.t - (match.t - k.predT), dz = ez - g.pos.z;
        if (match.t - k.t0 >= k.react) { tz = clamp(ez, FC.z - GH - 0.2, FC.z + GH + 0.2); sp = gsp * 1.15; tx = goalX + dir * clamp(Math.abs(g.pos.x - goalX), 0.7, 1.6); }   // nothing happens until the keeper has reacted
        if (match.t - k.t0 >= k.react && !k.done && !g.act && speed > 9) {   // (slow balls are simply walked to)
          if (Math.abs(dz) < 0.5 + Math.min(0.8, left * gsp * 0.8)) { if (pr.y > 1.65 && left < 0.55) { k.done = true; k.s = 'jump'; k.tz = ez; g.act = {m:'gkJump', t:0, d:0.75}; return; } }   // within reach by moving: jump for a high one, else just get across
          else if (left > 0.08 && Math.abs(dz) < 3.4) { k.done = true; k.s = 'dive'; k.D = clamp(Math.abs(dz) - 0.15, 0.7, 2.8); k.z0 = g.pos.z; k.sideZ = Math.sign(dz) || 1; g.lastSide = k.sideZ * dir; const dur = clamp(0.78 + k.D * 0.1, 0.84, 1.1); g.act = {m:'dive', t:0, d:dur, side:k.sideZ * dir, hi:clamp((pr.y - 0.4) / 1.4, 0, 1)}; return; } }
      }
    } else if (!owner && k.s === 'guard') { // loose ball in the area: come out and take it if the keeper gets there first
      const inArea = !(fx && fx.busy()) && (ball.pos.x - goalX) * dir > 0 && (ball.pos.x - goalX) * dir < GK_BOX - 0.3 && Math.abs(ball.pos.z - FC.z) < GH + 3.5;
      if (inArea && (speed < 8 || ownPass) && ball.pos.y < 1.8) { const tk = Math.hypot(ball.pos.x - g.pos.x, ball.pos.z - g.pos.z) / (gsp * 1.2), ta = Math.min(...squad.filter(o => o.team !== g.team && o.role === 'out').map(o => fdist(o) / 5.2));
        if (tk < ta + 0.15) { tx = ball.pos.x + ball.vel.x * 0.2; tz = ball.pos.z + ball.vel.z * 0.2; sp = gsp * 1.25; } }
    } else if (att && k.s === 'guard' && Math.hypot(att.pos.x - g.pos.x, att.pos.z - g.pos.z) < 1.0 && handsOK(g) && Math.random() < 1.4 * sk * dt) { // the attacker runs into him: smothers the ball
      att.noTouch = 0.6; att.stun = 0.3; gkGain(g, false); return; }
    tz = clamp(tz, FC.z - GH - 0.2, FC.z + GH + 0.2);
    if (k.sx === undefined) { k.sx = g.pos.x; k.sz = g.pos.z; }
    const fast = sp > gsp * 1.1, ks = fast ? 1 : Math.min(1, dt * 4); k.sx += (tx - k.sx) * ks; k.sz += (tz - k.sz) * ks;   // the target is low-passed so the keeper does not twitch with every touch of the ball
    gkMove(g, k.sx, k.sz, sp, dt); clampGK(g);
    const face = Math.atan2(ball.pos.x - g.pos.x, ball.pos.z - g.pos.z); g.h = turnTo(g.h, fwd + clamp(angDiff(fwd, face), -0.9, 0.9), dt * 8);
    if (k.s === 'guard') gkTouch(g, k, sk);
  }
  const _hb = new THREE.Vector3(), _hb2 = new THREE.Vector3(), _pf = new THREE.Vector3(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3();
  function palm(c, i, out) { // centre of a glove: the model's hand bone, carried a little past the wrist along the forearm (the procedural wrist where there is no model)
    const B = c.glb && c.glb.B, hb = B && B['hand_' + (i ? 'p' : 'n')], fb = B && B['forearm_' + (i ? 'p' : 'n')];
    if (hb) { hb.getWorldPosition(out); if (fb) { fb.getWorldPosition(_pf); _pf.subVectors(out, _pf); const l = _pf.length(); if (l > 1e-4) out.addScaledVector(_pf, 0.085 / l); } return out; }
    return c.wrists ? c.wrists[i].getWorldPosition(out) : out.copy(c.root.position);
  }
  function gkBallInHands(g) { // once the keeper has been posed this frame: the ball sits between the two gloves (both palms on its surface), so it moves with her hands
    palm(g.c, 0, _pa); palm(g.c, 1, _pb); _pa.add(_pb).multiplyScalar(0.5);
    ball.pos.set(_pa.x, _pa.y + 0.22 - BALL_R, _pa.z); ball.vel.set(0, 0, 0); ball.m.position.copy(_pa);
    const hh = Math.max(0, ball.pos.y - 0.22); ball.sh.position.set(ball.pos.x + hh * 0.18, 0.045, ball.pos.z + hh * 0.1);
  }
  function handBall(g, y, fwd, one) { // the ball sits between the keeper's gloves (from the real hand positions once the rig has been posed)
    if (g.c.wrists) { g.c.wrists[0].getWorldPosition(_hb); if (!one) { g.c.wrists[1].getWorldPosition(_hb2); _hb.add(_hb2).multiplyScalar(0.5); } if (_hb.y > 0.4) { ball.pos.set(_hb.x + Math.sin(g.h) * 0.12, _hb.y, _hb.z + Math.cos(g.h) * 0.12); return; } }
    ball.pos.set(g.pos.x + Math.sin(g.h) * fwd, y, g.pos.z + Math.cos(g.h) * fwd);
  }
  function hud() { // score bar, radar at the bottom, power bar and control hints
    if (!hudEl) { hudEl = document.createElement('div'); hudEl.id = 'pes'; hudEl.innerHTML = '<div id="pesBar"></div><div id="pesPow"><i></i></div><canvas id="pesRadar" width="200" height="124"></canvas><div id="pesHint"></div>'; document.body.appendChild(hudEl);
      const st = document.createElement('style'); st.textContent = '#pes{position:fixed;inset:0;pointer-events:none;z-index:5;font-family:Oswald,Arial,sans-serif;color:#fff}#pesBar{position:absolute;left:12px;top:92px;background:rgba(10,14,20,.78);border-left:4px solid #4ad07a;padding:5px 12px;font-weight:700;font-size:15px;letter-spacing:.5px}#pesBar b{color:#ffd84a;font-size:19px;margin:0 6px}#pesRadar{position:absolute;left:50%;bottom:calc(34px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:200px;height:124px;opacity:.9}#pesPow{position:absolute;left:50%;bottom:calc(166px + env(safe-area-inset-bottom,0px));width:150px;height:9px;margin-left:-75px;background:rgba(10,14,20,.7);border:1px solid rgba(255,255,255,.6);border-radius:5px;display:none}#pesPow i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#3ad1ff,#ffd400 62%,#ff4030)}@media(max-height:480px){#pesBar{top:106px;font-size:12px;padding:3px 10px}#pesBar b{font-size:15px;margin:0 4px}#pesRadar{width:150px;height:93px}#pesPow{bottom:calc(134px + env(safe-area-inset-bottom,0px))}}#pesHint{position:absolute;left:50%;top:112px;transform:translateX(-50%);background:rgba(10,14,20,.72);padding:6px 12px;border-radius:6px;font-size:13px;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}@media(max-width:700px){#pesRadar{width:140px;height:87px;left:12px;transform:none;bottom:auto;top:112px}#pesHint{top:auto;bottom:8px;font-size:11px}}'; document.head.appendChild(st); }
    hudEl.style.display = match && E.state === 'play' ? '' : 'none'; if (!match) return;
    const mm2 = Math.floor(Math.max(0, E.timeLeft) / 60), ss = String(Math.floor(Math.max(0, E.timeLeft) % 60)).padStart(2, '0'), bar = T('ba.clubUs').toUpperCase() + ' <b>' + (goals || 0) + ' – ' + (them || 0) + '</b> ' + T('ba.clubThem').toUpperCase() + ' · ' + mm2 + ':' + ss; const be = hudEl.firstChild; if (be._t !== bar) { be._t = bar; be.innerHTML = bar; }
    const pw = hudEl.children[1]; pw.style.display = charge ? 'block' : 'none'; if (charge) pw.firstChild.style.width = Math.round(clamp(charge.t / 0.85, 0, 1) * 100) + '%';
    const hint = hudEl.children[3]; if (match.hint > 0) { const g0 = owner === ourGK, t = T(GP.connected ? (g0 ? 'ba.gkPad' : 'ba.ctlPad') : isTouch ? (g0 ? 'ba.gkTouch' : 'ba.ctlTouch') : (g0 ? 'ba.gkKb' : 'ba.ctlKb')); if (hint._t !== t) { hint._t = t; hint.textContent = t; } hint.style.display = ''; } else hint.style.display = 'none';
    const g = hudEl.children[2].getContext('2d'), W = 200, Hh = 124, mx = x => 8 + (x - (FC.x - FW)) / (FW * 2) * (W - 16), mz = z => 8 + (z - (FC.z - FD)) / (FD * 2) * (Hh - 16);
    g.clearRect(0, 0, W, Hh); g.fillStyle = 'rgba(20,70,36,.78)'; g.fillRect(4, 4, W - 8, Hh - 8); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.strokeRect(8, 8, W - 16, Hh - 16); g.beginPath(); g.moveTo(W / 2, 8); g.lineTo(W / 2, Hh - 8); g.stroke(); g.beginPath(); g.arc(W / 2, Hh / 2, 13, 0, 7); g.stroke(); for (const s of [0, 1]) g.strokeRect(s ? W - 8 - 22 : 8, Hh / 2 - 24, 22, 48);
    squad.forEach(e => { g.fillStyle = e.team ? '#ff4a4a' : (e.role === 'gk' ? '#ffa040' : '#4ad07a'); g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), e === ctl ? 4.6 : 3.4, 0, 7); g.fill(); if (e === ctl) { g.strokeStyle = '#ffd400'; g.lineWidth = 2; g.stroke(); } });
    if (fx && fx.tok && Math.floor(E.time * 6) % 3) { g.fillStyle = fx.tok.color; g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 3.4 : 7.5; g.lineTo(mx(fx.tok.x) + Math.cos(a) * r, mz(fx.tok.z) + Math.sin(a) * r); } g.closePath(); g.fill(); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(mx(ball.pos.x), mz(ball.pos.z), 2.6, 0, 7); g.fill();
  }
  function matchStep(dt) {
    const diff = E.diff === 'hard' ? 1.15 : E.diff === 'easy' ? 0.78 : 1;
    match.t += dt; if (match.hint > 0) match.hint -= dt; if (fx) fx.always(dt);
    if (E.powers && E.powers.length && ctl) for (const o of E.powers.slice()) if (Math.hypot(o.x - ctl.pos.x, o.z - ctl.pos.z) < 1.7) E.takePower(o); // tokens on the pitch are picked up by whoever you control
    squad.forEach(e => { if (e.noTouch > 0) e.noTouch -= dt; });
    if (match.goal) { const G = match.goal; G.t += dt; owner = null; netStep(G, dt);
      squad.forEach(e => { const a = e.act, r = e.c.root, k = e.k; if (a) { a.t += dt; if (a.t >= a.d) { e.act = null; if (a.m === 'dive') { G.lie = {e, side:a.side || 1, t:0}; } } } e.speed = 0; e.c.ap = a ? Math.min(1, a.t / a.d) : 0; e.c.side = a && a.side || 1; e.c.hi = a && a.hi || 0; e.c.lat2 = a && a.lat || 0; e.c.kind = a && a.kind === 'parry' ? 1 : 0;
        let y = Math.max(0, (e.jy || 0) - dt * 3), mode = a ? a.m : e.team === (G.us ? 0 : 1) ? 'cheer' : 'idle';
        if (a && a.m === 'dive') { const p = e.c.ap; y = Math.sin(clamp((p - 0.1) / 0.75, 0, 1) * Math.PI) * 0.2 * clamp(((k && k.D) || 1.5) / 1.6, 0.5, 1.4); if (k && k.s === 'dive') { const u = clamp((p - 0.12) / 0.34, 0, 1); e.pos.z = k.z0 + k.sideZ * k.D * (u * u * (3 - 2 * u) * 0.35 + (1 - (1 - u) * (1 - u)) * 0.65); } }   // beaten: she still finishes her dive
        else if (G.lie && G.lie.e === e) { const L = G.lie; L.t += dt; const p = (L.t - 0.35) / 0.95; if (p < 1) { mode = 'gkGetup'; e.c.side = L.side; e.c.ap = clamp(p, 0, 1); } else G.lie = null; }
        e.jy = y; r.position.set(e.pos.x, y, e.pos.z); r.rotation.order = 'YXZ'; r.rotation.set(0, e.h, 0); if (a && (mode === 'bike' || mode === 'volley' || mode === 'header')) fx.body(e, a, r);
        animChar(e.c, dt, 0, mode); });
      if (G.us && G.t > 0.4 && Math.random() < dt * 3) fireworks();
      if (G.t > 2.2) { match.goal = null; scored(G.us); } return; }
    const frozen = match.freeze > 0; if (frozen) match.freeze -= dt;
    if (match.ko !== undefined) { if (owner || Math.hypot(ball.pos.x - FC.x, ball.pos.z - FC.z) > 0.3) match.ko = undefined;   // kick-off: the waiting team stays in its own half, out of the centre circle, until the ball is played
      else { const sg = match.ko === 0 ? 1 : -1; squad.forEach(e => { if (e.team === match.ko || e.role === 'gk') return; const dx = (e.pos.x - FC.x) * sg, dz = e.pos.z - FC.z; if (dx < 0.4 || Math.hypot(dx, dz) < 3.6) { const nx = Math.max(dx, 0.4), d = Math.hypot(nx, dz); const k = d < 3.6 ? 3.6 / Math.max(d, 0.01) : 1; e.pos.x = FC.x + sg * Math.max(nx * k, 0.4); if (d < 3.6) e.pos.z = FC.z + dz * k; } }); } }
    if (owner !== match.ow) { match.ow = owner; if (owner) owner.ctrl = 0; }   // a new carrier takes a moment to bring the ball under control
    if (!frozen && !charge && !fx.busy() && (!owner || owner.team !== 0)) { match.swT = (match.swT || 0) - dt;   // the cursor follows the team-mate nearest to the ball (with some hysteresis)
      if (match.swT <= 0) { const c = outOf(0).sort((a, b) => fdist(a) - fdist(b))[0]; if (c && c !== ctl && fdist(c) + 1.6 < fdist(ctl)) { ctl = c; match.swT = 0.5; sfx(900, 0.05, 'sine', 0.03); } } }
    if (!frozen) { fx.step(dt); if (match.goal) return; }
    if (!frozen) { // every player moves: the controlled one by the stick, the others by the AI
      if (owner && owner.team === 0 && owner.role === 'out' && owner !== ctl && !charge) ctl = owner; // the cursor follows the ball inside our team
      const busy = e => fx.drives(e) || slideStep(e, dt) || (e.pend && (pendStep(e, dt), true)) || pokeStep(e, dt);
      if (owner === ourGK && ctl !== ourGK && ourGK.k && (ourGK.k.s === 'hold' || ourGK.k.s === 'foot')) { ctl = ourGK; match.hint = Math.max(match.hint, 4); }   // the keeper has it (save or back-pass): the player plays her
      if (ctl === ourGK && owner !== ourGK) { match.gkWait = (match.gkWait === undefined ? 1.6 : match.gkWait) - dt; if (match.gkWait <= 0) { ctl = outOf(0).sort((a, b) => fdist(a) - fdist(b))[0]; match.gkWait = 1.6; } } else match.gkWait = 1.6;
      outOf(0).forEach(e => { if (busy(e)) return; if (e === ctl) human(e, dt); else outfieldAI(e, dt, diff); }); rivals.forEach(r => { if (!busy(r)) outfieldAI(r, dt, fx.play || fx.wind ? diff * 0.45 : diff); }); keeperAI(ourGK, dt); keeperAI(keeper, dt);
    } else squad.forEach(e => { e.speed = 0; });
    for (let i = 0; i < squad.length; i++) for (let j = i + 1; j < squad.length; j++) { if ((squad[i].role === 'gk' && squad[i].act && squad[i].act.m === 'dive') || (squad[j].role === 'gk' && squad[j].act && squad[j].act.m === 'dive')) continue; const di = fx.drives(squad[i]), dj = fx.drives(squad[j]); if (di && dj) continue; if (dj) pushOut(squad[i].pos, squad[j].pos, 0.65); else pushOut(squad[j].pos, squad[i].pos, 0.65); }
    clampGK(ourGK); clampGK(keeper);
    // power shot: the bar fills while the button is held, the stick chooses the corner
    if (charge) { const held = keys.KeyE || keys.KeyR || GP.x || GP.rt || fireHeldTouch; if (owner !== ctl) charge = null; else { if (held) { charge.tap = false; charge.t += dt; }
        if (!held || charge.t >= 0.95) { const st = stick(), pw = charge.tap ? 0.55 : clamp(charge.t / 0.85, 0.12, 1.12); shoot(ctl, pw, st.l > 0.3 && Math.abs(st.z) > 0.35 ? Math.sign(st.z) : undefined); charge = null; } } }
    // possession
    if (owner && owner.role === 'out' && fdist(owner) > 1.15) owner = null;
    if (!owner && !ball.hold && !fx.ballBusy() && ball.pos.y < 0.7) {
      const v = Math.hypot(ball.vel.x, ball.vel.z); let best = null, bd = 9;
      squad.forEach(e => { if (e.role !== 'out' || e.noTouch > 0 || e.down > 0) return; const d = fdist(e); if (d < (e === ctl ? 0.8 : 0.65) && d < bd) { bd = d; best = e; } });
      if (best) { const cp = Math.min(1, clamp(1.05 - (v - 6) / 14, 0.15, 1) + (best === ctl ? 0.3 : 0)); if (Math.random() < cp) { owner = best; best.runT = 0; ball.kb = null; if (!best.act && v > 5.5) best.act = {m:'receive', t:0, d:0.3}; } else { ball.vel.multiplyScalar(0.55); ball.vel.x += rand(-1, 1); ball.vel.z += rand(-2, 2); best.noTouch = 0.25; } } // too hot to control: it runs off the foot
    }
    // AI tackles: a defender who stays on the carrier pokes the ball away
    if (owner && owner.role === 'out') squad.forEach(e => {
      if (!owner || e.team === owner.team || e.role !== 'out' || e.noTouch > 0 || e === ctl) return;
      if (fdist(e) < (e.team === 1 ? 1.0 : 0.85)) { e.tackleT += dt; const rate = e.team === 1 ? 1.7 * diff : 1.5;
        if (!e.poke && e.tackleT > (e.team === 1 ? 0.12 : 0.25) && Math.random() < rate * dt) { e.tackleT = 0; startPoke(e, owner, 0.88); if (e.poke) e.poke.ai = dirOf(e.team); } }
      else e.tackleT = 0;
    });
    if (owner && owner.role === 'gk' && !(owner.k && owner.k.give)) { if (owner.k && owner.k.foot) ball.pos.set(owner.pos.x + Math.sin(owner.h) * 0.45, 0.22, owner.pos.z + Math.cos(owner.h) * 0.45); else handBall(owner, 1.05, 0.38); }
    // the ball follows its carrier
    if (owner && owner.role === 'out') { const o = owner; o.ctrl = Math.min(1, (o.ctrl || 0) + dt / 0.2);   // dribbling: the ball is touched once per step, in time with the feet (the leg phase drives it), and rolls a little ahead between touches
      const cph = o.c.phase || 0, u = (((cph - Math.PI / 2) / Math.PI) % 1 + 1) % 1, sp2 = Math.min(1, o.speed / 6), act = Math.min(1, o.speed / 1.2), lead = 0.42 + 0.1 * sp2 + (0.1 + 0.2 * sp2) * (1 - u) * (1 - u) * act, lat = (Math.floor((cph - Math.PI / 2) / Math.PI) % 2 ? 1 : -1) * 0.08 * (1 - u) * act;
      const bx = clamp(o.pos.x + Math.sin(o.h) * lead + Math.cos(o.h) * lat, FC.x - FW + 0.25, FC.x + FW - 0.25), bz = clamp(o.pos.z + Math.cos(o.h) * lead - Math.sin(o.h) * lat, FC.z - FD + 0.25, FC.z + FD - 0.25), kk = Math.min(1, dt * (o.ctrl < 1 ? 14 : 22));
      ball.vel.set(o.vel.x, 0, o.vel.z); ball.pos.set(ball.pos.x + (bx - ball.pos.x) * kk, 0.22, ball.pos.z + (bz - ball.pos.z) * kk); }
    if (!owner && ball.hold) { ball.vel.set(0, 0, 0); ball.pos.y = 0.22; }
    else if (!owner && !fx.ballBusy()) { // ball physics
      ball.vel.y -= 14 * dt; ball.pos.addScaledVector(ball.vel, dt);
      if (ball.pos.y < 0.22) { ball.pos.y = 0.22; if (ball.vel.y < -1.5) { S('ball_bounce', {pos:ball.pos, ref:14, vol:Math.min(1, -ball.vel.y / 7), gap:0.12}); ball.vel.y *= -0.45; } else ball.vel.y = 0; ball.vel.x *= 1 - dt * 0.9; ball.vel.z *= 1 - dt * 0.9; }
    }
    const inGoalMouth = Math.abs(ball.pos.z - FC.z) < GH - 0.12 && ball.pos.y < 1.9;
    // posts and crossbar: the ball rings off the woodwork
    if (!fx.ballBusy()) for (const sx of [-1, 1]) { const gx = FC.x + sx * FW; if (Math.abs(ball.pos.x - gx) < 0.3) { for (const pz of [-GH, GH]) { const dz = ball.pos.z - (FC.z + pz); if (Math.abs(dz) < 0.28 && ball.pos.y < 2.05) { ball.vel.z = Math.abs(ball.vel.z) * Math.sign(dz || 1) * 0.6 + Math.sign(dz || 1) * 1.5; ball.vel.x *= -0.5; post(); } }
        if (Math.abs(ball.pos.y - 2.0) < 0.26 && Math.abs(ball.pos.z - FC.z) < GH && ball.vel.x * sx > 0) { ball.vel.y = (ball.pos.y > 2 ? 1 : -1) * Math.abs(ball.vel.y) * 0.5 + (ball.pos.y > 2 ? 2 : -1); ball.vel.x *= -0.4; post(); } } }
    if (!match.goal && !fx.ballBusy()) {
      if (ball.pos.x > FC.x + FW) { if (inGoalMouth) { goalIn(true); } else { ball.pos.x = FC.x + FW; ball.vel.x *= -0.6; } }
      else if (ball.pos.x < FC.x - FW) { if (inGoalMouth) { goalIn(false); } else { ball.pos.x = FC.x - FW; ball.vel.x *= -0.6; } } }
    if (Math.abs(ball.pos.z - FC.z) > FD && !fx.ballBusy()) { ball.pos.z = FC.z + Math.sign(ball.pos.z - FC.z) * FD; ball.vel.z *= -0.6; }
    ball.m.position.set(ball.pos.x, ball.pos.y - 0.22 + BALL_R, ball.pos.z); const bv = owner ? owner.vel : ball.vel; if (!owner || owner.role === 'out') spinBall(bv.x, bv.z, dt);
    { const hh = Math.max(0, ball.pos.y - 0.22); ball.sh.position.set(ball.pos.x + hh * 0.18, 0.045, ball.pos.z + hh * 0.1); ball.sh.scale.setScalar(Math.max(0.5, 1.15 - hh * 0.16)); ball.sh.material.opacity = Math.max(0.12, 0.36 - hh * 0.07); }
    // animation (the hero is animated here too, because the phase drives her during the match)
    squad.forEach(e => { const r = e.c.root, a = e.act; if (a) { a.t += dt; if (a.t >= a.d) e.act = null; }
      let mode = 'walk', off = 0; e.c.ap = a ? a.t / a.d : 0; e.c.side = a && a.side || 1; e.c.hi = a && a.hi || 0; e.c.lat2 = a && a.lat || 0; e.c.kind = a && a.kind === 'parry' ? 1 : 0;
      if (e.down <= 0) e.lie = 0;
      if (e.slide > 0) { mode = 'slide'; e.act = null; } else if (e.down > 0 && !(a && (a.m === 'dive' || a.m === 'gkJump'))) { if (e.lie) { mode = owner === e && e.k && !e.k.foot ? 'gkGetupBall' : 'gkGetup'; e.c.side = e.lie; e.c.ap = 1 - e.down / (e.downMax || 0.9); } else { mode = 'getup'; e.c.ap = 1 - e.down / 0.55; } }
      else if (a) { mode = a.m; }
      else if (e.role === 'gk') mode = owner === e ? (e.k && e.k.foot ? 'walk' : 'gkHold') : (e.vel.x * Math.sin(e.h) + e.vel.z * Math.cos(e.h)) > 3.2 ? 'walk' : 'gkReady';   // rushing out at full speed: she sprints upright; otherwise the ready-stance footwork
      const jy = a && a.m === 'gkJump' ? Math.sin(clamp(e.c.ap, 0, 1) * Math.PI) * 0.6 : a && a.m === 'gkSave' ? Math.sin(clamp(e.c.ap / 0.9, 0, 1) * Math.PI) * 0.22 * (a.hi || 0) * (a.kind === 'parry' ? 1 : 0.5) : a && a.m === 'dive' ? Math.sin(clamp((e.c.ap - 0.1) / 0.75, 0, 1) * Math.PI) * 0.2 * clamp(((e.k && e.k.D) || 1.5) / 1.6, 0.5, 1.4) : 0; e.jy = jy; e.c.lat = e.vel.z * dirOf(e.team);
            r.position.set(e.pos.x - Math.cos(e.h) * off, jy, e.pos.z + Math.sin(e.h) * off); r.rotation.order = 'YXZ'; r.rotation.set(0, e.h, 0); if (a && (a.m === 'bike' || a.m === 'volley' || a.m === 'header')) fx.body(e, a, r);
      animChar(e.c, dt, frozen || mode === 'slide' || mode === 'dive' || mode === 'getup' || mode === 'gkGetup' || mode === 'gkGetupBall' ? 0 : mode === 'gkReady' ? 0 : mode === 'gkSave' ? e.speed * 0.3 : e.speed, mode); });
    if (owner && owner.role === 'gk' && owner.k && !owner.k.foot && (!owner.k.give || (owner.k.give.mode === 'throw' && owner.k.give.t / owner.k.give.d < 0.5))) gkBallInHands(owner);   // in her hands: holding, or winding up a throw
    tgtCur.visible = false; if (owner && owner === ctl && !ctl.pend && (ctl.role !== 'gk' || (ctl.k && ctl.k.t > 0.3 && !ctl.k.give))) { const m = pickMate(ctl); if (m) { tgtCur.visible = true; tgtCur.position.set(m.pos.x, 0, m.pos.z); tgtCur.children[0].position.y = 2.1 + Math.sin(E.time * 7) * 0.07; } }   // who the pass will go to
    cursor.position.set(ctl.pos.x, 0, ctl.pos.z); cursor.children[0].position.y = 2.25 + Math.sin(E.time * 6) * 0.08;
  }
  // retry from the match: after a lost match the game-over card offers to replay it, without doing the street part again
  P.retryCheckpoint = () => (match ? T('ba.retryMatch') : null);
  P.update = (dt) => {
    const pp = E.player.pos;
    if (P._fromCheckpoint) { P._fromCheckpoint = false;   // fresh map: the neighbours already won over, their shops open, then straight to kick-off
      for (const v of E.voters) { if (E.count >= P.need) break; if (v.converted || v.noTalk || v.custom) continue; v.converted = true; E.count++; if (v.el) v.el.style.display = 'none'; openShop(v.data.shop || shops.find(s => !s.opening) || shops[0]); } filmed = NF;
      pp.set(0, pp.y, FC.z + FD + 1); E.checkpoint.copy(pp); E.timeLeft = 180; startMatch(); updHUD(); return; }
    shops.forEach(s => { if (s.opening && s.open < 1) { s.open = Math.min(1, s.open + dt * 0.8); s.shutter.position.y = 1.5 + s.open * 2.6; s.shutter.scale.y = 1 - s.open * 0.9; s.inside.material.emissiveIntensity = s.open * 0.55; } });
    if (!match) {
      if (street()) { E.place(clubEl, 0, 6, FC.z + FD + 1); if (Math.abs(pp.x) < 3 && Math.abs(pp.z - (FC.z + FD + 1)) < 2.5) { if (preT) startMatch(); else { preT = true; try { beforeMatch(startMatch); } catch (err) { console.error(err); CINE.end && CINE.end(); E.state = 'play'; startMatch(); } } return; } }
      M.I = 0.3 + Math.min(1, E.count / P.need) * 0.4;
      return;
    }
    clubEl.style.display = 'none'; M.I = 0.75 + goals * 0.08;
    if (match.pause) return;
    if (!match.goal && !(match.freeze > 0)) fx.look(dt); matchStep(dt * fx.scale(dt));
  };
  P.always = (dt) => { BAPORT.step(dt); if (match || hudEl) hud(); if (fx) fx.chip(!!match && E.state === 'play' && !match.pause && !match.goal); if (tgtCur && (!match || E.state !== 'play')) tgtCur.visible = false; if (cursor && E.state !== 'play') cursor.visible = false; else if (cursor && match) cursor.visible = true; if (match && match.over && E.state === 'play') overCam(dt); if (squad && !match && E.state !== 'outro') squad.forEach(e => { if (!e.isHero) { e.c.root.rotation.y = e.h; animChar(e.c, dt, 0, 'idle'); } }); if (crowd) crowd.forEach(p => { if (p.hop > 0) p.hop -= dt; animChar(p.c, dt, 0, p.hop > 0 ? 'cheer' : p.flag ? 'flag' : 'idle'); }); };
  P.counters = () => match ? [['🤝 ' + T('ba.counter'), E.count, P.need], ['⚽ ' + T('ba.counterB'), goals || 0, NEED2]] : [['🤝 ' + T('ba.counter'), E.count, P.need], ['📱 ' + T('ui.disCounter'), filmed, NF]];   // the 3-goal objective appears once the team is on the pitch
  P.onTimeUp = () => { if (match && match.over) return true; if (match && goals === them && !match.ot) { match.ot = true; E.timeLeft = 60; whistle('start'); bigCall('et', goals + ' × ' + them + '  ·  +1:00'); sfx(900, 0.4, 'sine', 0.05); return true; }   // level at full time: one minute of extra time
    if (match) { fullTime(); return true; } return false; }; // full time with the lead = victory
  P.goal = () => match ? fmt(T('ba.goalMatch'), {n:goals, need:NEED2}) + ' · ' + goals + ' × ' + them + (goals > them ? ' ✔' : '') : street() ? T('ba.toClub') : [E.count < P.need ? fmt(T('ba.goalStreet'), {n:E.count, need:P.need}) : '', filmed < NF ? '📱 ' + fmt(T('ba.goalFilm'), {d:filmed, nd:NF}) : ''].filter(Boolean).join(' · ');
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 30, 12, 30 + Math.cos(t * 0.06) * 10); camera.lookAt(0, 4, 0); };
  P.themeSpots = () => [[-(FW - 1.6), FC.z - (FD - 1.6)], [FW - 1.6, FC.z - (FD - 1.6)], [-(FW - 1.6), FC.z + (FD - 1.6)], [FW - 1.6, FC.z + (FD - 1.6)]]; // the cheering-section tokens sit in the pitch corners
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#b8b0a4'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#7a8a80'; g.fillRect(mx(X0), mz(64), (X1 - X0) * s, (Z1 - 64) * s); g.fillStyle = '#6a9a5a'; g.beginPath(); g.arc(mx(HILL.x), mz(HILL.z), HILL.r * s, 0, 7); g.fill();
      g.fillStyle = '#2f8a3a'; g.fillRect(mx(FC.x - FW), mz(FC.z - FD), FW * 2 * s, FD * 2 * s); COLS.forEach((c, i) => { }); BLK.forEach(([a, b, c, d], i) => { g.fillStyle = ['#c8684a', '#d8a84a', '#5a8ab8', '#6aa86a'][i % 4]; g.fillRect(mx(a), mz(c), (b - a) * s, (d - c) * s); }); },
    marks(g, mx, mz) { shops.forEach(s => { g.fillStyle = s.opening ? '#00c060' : '#777'; g.fillRect(mx(s.x) - 2, mz(s.z) - 2, 4, 4); }); if (match) { squad.forEach(e => { if (e.isHero) return; g.fillStyle = e.team ? '#e01b2a' : '#00c060'; g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), 2.2, 0, 7); g.fill(); }); g.fillStyle = '#fff'; g.beginPath(); g.arc(mx(ball.pos.x), mz(ball.pos.z), 2.5, 0, 7); g.fill(); } }
  };
  P.focus = new THREE.Vector3(0, 0, FC.z + 10);
  P.outroDur = 9;
  P.outroStart = () => {
    clubEl.style.display = 'none'; shops.forEach(openShop); E.cam.distMul = 1; if (cursor) cursor.visible = false; E.player.c.root.rotation.set(0, 0, 0);
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; });
    for (let i = 0; i < 24; i++) { const o = outfit(pick(['crowd', 'shopkeeper', 'grandma', 'uni'])); if (Math.random() < 0.6) o.flag = 'ar'; const c = makeChar(o); c.root.position.set(-12.6 + (i % 8) * 3.6 + ((i / 8 | 0) % 2) * 1.8, 0, FC.z + FD + 8 + (i / 8 | 0) * 2.2); c.root.rotation.y = Math.PI; scene.add(c.root); crowd.push({c, flag:!!o.flag, hop:99}); }
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 0.5) / 4, 0, 1));
    const a = t * 0.12;
    camera.position.lerp(tmpV.set(Math.sin(a) * 16, 6, FC.z + 26), 1 - Math.exp(-dt * 1.2)); camera.lookAt(0, 3, FC.z);
    const pc = E.player.c; pc.root.position.set(0, 0, FC.z + 2); pc.root.rotation.y = 0; animChar(pc, dt, 0, 'cheer');
    squad.forEach(e => { if (!e.isHero) animChar(e.c, dt, 0, e.team ? 'idle' : 'cheer'); });
    if (t > 2.5 && Math.random() < dt * 2.4) { burst(E.fw, rand(-40, 40), rand(30, 50), FC.z - rand(20, 50), 150, 15, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  };
  P.news = () => ({kicker:T('ba.news.kicker'), title:T('ba.news.title'), line:T('ba.news.line'),
    bars:[[T('ba.news.a'), 87, 'linear-gradient(90deg,#74acdf,#ffffff)', T('ba.news.won')], [T('ba.news.b'), 13, '#555']]});
  return P;
})());
