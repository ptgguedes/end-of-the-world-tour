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
    id:'ba', flag:'ar', music:'tango', callMode:'video', need:12, touch:['talk', 'sprint', 'mega', 'fire'], touchIcons:{fire:'kick'}, touchLabels:{fire:'kick'},
    sky:{top:0x4f97e0, bot:0xe0eef8, fog:0xd8e6f2, sunPos:[-260, 300, -900], clouds:12, hemi:0.55},
    hero:{glb:'models/hero_ba.glb', female:true, skin:0xe2b48e, eye:0x3b2414, hair:0x2a1a12, style:'pony', top:{tex:'stripes', a:'#1d7a4a', b:'#f4f4f4'}, bottom:'shorts', legs:0x1a1a1a, shoes:0xf4f4f4, extras:['megaphone']},
  };
  let mate, mates, ourGK, H, squad, owner, shops, ball, rivals, keeper, goals, match, crowd, clubEl, scoreEl, stand, ctl, cursor, charge = null, hudEl = null, camX = 0;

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
  const shopsT = () => btex('bgshops', 512, 64, (g, w, h) => { const names = ['KIOSCO', 'PIZZERÍA', 'FARMACIA', 'PANADERÍA', 'CAFÉ', 'ALMACÉN', 'LIBRERÍA', 'HELADOS'];
    g.fillStyle = '#3a3630'; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { const x = i * 64; g.fillStyle = ['#1d7a4a', '#c8203a', '#1d5fb0', '#e8a000', '#5a2a6a'][i % 5]; g.fillRect(x + 2, 4, 60, 16); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText(names[i], x + 32, 16);
      g.fillStyle = '#1c2a34'; g.fillRect(x + 4, 24, 36, 36); g.fillStyle = 'rgba(255,220,150,.35)'; g.fillRect(x + 6, 26, 32, 32); g.fillStyle = '#4a3020'; g.fillRect(x + 44, 24, 16, 40); } });
  // ------------------------------------------------------------------ building blocks
  let HB, PG, DV, BLK = [], scoreC = null, them = 0;
  const boxUV = (w, h, d, k = 3) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >> 2, su = f < 2 ? d : w, sv = f === 2 || f === 3 ? d : h; uv.setXY(i, uv.getX(i) * su / k, uv.getY(i) * sv / k); } return g; };
  const slab = (key, w, h, d, x, y, z, ry = 0, k = 3) => HB.push({geo:boxUV(w, h, d, k), mat:key, m:new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)}); // textured boxes with real-size UVs, merged per material
  const TRIM = [0x2f6a3a, 0x8a2a2a, 0x2a3a6a, 0xf2c400, 0xf2efe6, 0x1d5fb0];
  function conventillo(x, z, w, d, dir, o = {}) { // La Boca tenement: corrugated zinc painted in two colours, wooden balcony, shutters. dir: 0 faces +z, 1 +x, 2 -z, 3 -x
    const ry = dir * Math.PI / 2, h1 = 3.3, h = pick([6.4, 7.2, 8.0]), c1 = pick(COLS); let c2 = pick(COLS); if (Math.random() < 0.35) c2 = c1;
    slab(c1, w, h1 + 2, d, x, (h1 - 2) / 2, z, ry); slab(c2, w, h - h1, d, x, (h + h1) / 2, z, ry);
    const G = new THREE.Group(); G.position.set(x, 0, z); G.rotation.y = ry; const f = d / 2, tc = toon(pick(TRIM), {roughness:0.7}), dk = toon(0x1a1a1a), wh = toon(0xf2efe6, {roughness:0.7});
    const B = (m, px, py, pz, sx, sy, sz) => { const b = mesh(CG.box, m, G, px, py, pz); b.scale.set(sx, sy, sz); b.castShadow = false; return b; };
    B(toon(pick([0x8a4a2a, 0x5a5a5a, 0x2a5a8a, 0x7a2a2a]), {metalness:0.3, roughness:0.5}), 0, h + 0.12, 0, w + 0.5, 0.24, d + 0.5); // zinc roof edge
    B(toon(0x5a4030, {roughness:0.8}), 0, h1, f + 0.04, w, 0.2, 0.1); // floor beam
    if (!o.plain && Math.random() < 0.75) { // balcony: deck, brackets, handrail, balusters
      B(tc, 0, h1 + 0.12, f + 0.6, w * 0.8, 0.12, 1.2); B(dk, 0, h1 + 1.1, f + 1.16, w * 0.8, 0.05, 0.06);
      for (let k = -w * 0.38; k <= w * 0.38 + 0.01; k += 0.38) B(dk, k, h1 + 0.62, f + 1.16, 0.04, 0.94, 0.04);
      for (const s of [-1, 1]) { const br = B(tc, s * w * 0.36, h1 - 0.35, f + 0.45, 0.08, 0.08, 1.1); br.rotation.x = -0.7; }
    }
    const win = BAWIN || (BAWIN = stdMat({map:getTex('window'), roughness:0.15})), sc = toon(pick(TRIM), {roughness:0.6}), wy = h1 + (h - h1) * 0.55;
    for (const s of [-1, 1]) { const wx = s * w * 0.27; B(win, wx, wy, f + 0.03, 0.9, 1.4, 0.04); B(wh, wx, wy - 0.78, f + 0.07, 1.2, 0.1, 0.16); B(wh, wx, wy + 0.76, f + 0.05, 1.1, 0.08, 0.08); for (const k of [-1, 1]) B(sc, wx + k * 0.68, wy, f + 0.05, 0.46, 1.5, 0.05); }
    B(toon(0x3a2416, {roughness:0.7}), 0, h1 + 1.15, f + 0.03, 0.9, 2.1, 0.05); // balcony door
    B(toon(pick([0x3a2416, 0x1d3f2a, 0x5a1c1c]), {roughness:0.7}), w * 0.5 - 0.85, 1.1, f + 0.03, 0.95, 2.2, 0.06); B(wh, w * 0.5 - 0.85, 2.28, f + 0.04, 1.15, 0.1, 0.08); // street door
    if (!o.shop) { B(win, -w * 0.2, 1.7, f + 0.03, 1.1, 1.3, 0.04); B(wh, -w * 0.2, 1.0, f + 0.07, 1.4, 0.1, 0.16); for (let k = -0.45; k <= 0.46; k += 0.18) B(dk, -w * 0.2 + k, 1.7, f + 0.09, 0.025, 1.3, 0.025); }
    B(toon(0x6a6e72, {metalness:0.6, roughness:0.4}), 0, h - 0.1, f + 0.12, w, 0.12, 0.18); const dp = mesh(CG.cyl, toon(0x6a6e72, {metalness:0.6, roughness:0.4}), G, -w / 2 + 0.2, h / 2, f + 0.12); dp.scale.set(0.06, h, 0.06); dp.castShadow = false;
    if (Math.random() < 0.3) { const t = mesh(CG.cyl, toon(0x8a8e92, {metalness:0.5}), G, rand(-1, 1), h + 0.9, rand(-2, 2)); t.scale.set(0.7, 1.3, 0.7); } // roof water tank
    bake(G);
    if (!o.noCollide) E.obb(x, z, w, d, ry, 99);
    const nx = Math.round(Math.sin(ry)), nz = Math.round(Math.cos(ry));
    return {x, z, w, d, dir, h, nx, nz, fx:x + nx * f, fz:z + nz * f};
  }
  function shop(hs, name, idx) { // shopfront with a rolling shutter that opens when the owner is convinced
    const ry = hs.dir * Math.PI / 2, lx = -0.6, cx = hs.fx + Math.cos(ry) * lx, cz = hs.fz - Math.sin(ry) * lx;
    const g = new THREE.Group(); g.position.set(cx + hs.nx * 0.05, 0, cz + hs.nz * 0.05); g.rotation.y = ry; scene.add(g);
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 2.8), stdMat({color:0x1a1410, emissive:0xffd890, emissiveIntensity:0}));
    inside.position.set(0, 1.5, 0.02); g.add(inside);
    const shelves = canvasTex(128, 96, (gg) => { gg.fillStyle = '#3a2a1a'; gg.fillRect(0, 0, 128, 96); for (let r = 0; r < 3; r++) { gg.fillStyle = '#5a4030'; gg.fillRect(0, 28 + r * 30, 128, 4); for (let k = 0; k < 10; k++) { gg.fillStyle = pick(['#c8203a', '#f2c400', '#2a8a4a', '#f2f2f2', '#1d6fb0', '#e06010']); gg.fillRect(4 + k * 12, 10 + r * 30, 9, 16); } } });
    inside.material.map = shelves; inside.material.emissiveMap = shelves;
    const shutter = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 2.9), stdMat({map:btex('shutter', 64, 64, (gg) => { gg.fillStyle = '#8a8e94'; gg.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 4) { gg.fillStyle = 'rgba(0,0,0,.25)'; gg.fillRect(0, y, 64, 1); } gg.fillStyle = 'rgba(30,30,30,.7)'; gg.font = 'bold 9px sans-serif'; gg.fillText('SE VENDE', 8, 30); gg.fillText('CERRADO', 10, 44); }), metalness:0.5, roughness:0.4}));
    shutter.position.set(0, 1.5, 0.08); g.add(shutter);
    const box = mesh(CG.box, toon(0x5a5a5a, {metalness:0.5}), g, 0, 3.1, 0.2); box.scale.set(4.5, 0.35, 0.4);
    const aw = mesh(CG.box, stdMat({map:btex('awning' + idx % 4, 64, 16, (gg) => { for (let x = 0; x < 64; x += 8) { gg.fillStyle = (x / 8) % 2 ? '#f4f0e6' : ['#1d7a4a', '#c8203a', '#1d5fb0', '#e8a000'][idx % 4]; gg.fillRect(x, 0, 8, 16); } }), roughness:0.8}), g, 0, 2.95, 0.75); aw.scale.set(4.5, 0.05, 1.2); aw.rotation.x = 0.28;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.7), stdMat({map:textTex(name, {w:384, h:62, bg:'#3a3a3a', color:'#bbbbbb', size:36})})); sign.position.set(0, 3.7, 0.12); g.add(sign);
    return {g, inside, shutter, sign, name, open:0, opening:false, x:cx, z:cz, nx:hs.nx, nz:hs.nz, idx};
  }
  function openShop(s) {
    if (s.opening) return; s.opening = true;
    s.sign.material.map = textTex(s.name, {w:384, h:62, bg:pick(['#1d7a4a', '#c8203a', '#1d5fb0', '#e8a000']), color:'#ffffff', size:36}); s.sign.material.needsUpdate = true;
    burst(E.confetti, s.x + s.nx * 1.5, 3, s.z + s.nz * 1.5, 50, 4, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]);
  }
  function Inst() { // instanced batches for the far city
    const parts = {};
    return {add(key, geo, mat, x, y, z, sx, sy, sz, ry = 0, color) { (parts[key] = parts[key] || {geo, mat, items:[]}).items.push([x, y, z, sx, sy, sz, ry, color]); },
      build() { const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
        for (const k in parts) { const p = parts[k], im = new THREE.InstancedMesh(p.geo, p.mat, p.items.length), tinted = p.items.some(it => it[7] !== undefined);
          p.items.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m.compose(v.set(it[0], it[1], it[2]), q, s.set(it[3], it[4], it[5])); im.setMatrixAt(i, m); if (tinted) im.setColorAt(i, it[7] !== undefined ? lin(it[7]) : white); });
          im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); } }};
  }
  function updScore() { // the scoreboard over the pitch
    if (!scoreC) return; const g = scoreC.g, w = 512, h = 128;
    g.fillStyle = '#0c0f12'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2c400'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 22px Oswald, Impact, sans-serif'; g.fillStyle = '#4ad07a'; g.fillText('LA ESPERANZA', 124, 34); g.fillStyle = '#ff5a5a'; g.fillText('MOTOSSERRA FC', 388, 34);
    g.font = 'bold 62px Oswald, Impact, sans-serif'; g.fillStyle = '#ffd84a'; g.fillText(String(goals || 0), 124, 86); g.fillText(String(them || 0), 388, 86); g.fillStyle = '#fff'; g.fillText(':', 256, 80);
    scoreC.t.needsUpdate = true;
  }
  // ------------------------------------------------------------------ the world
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
    plane(-900, 900, -900, 57, surf('asphalt', 120, 64), -0.06);
    plane(X0 - 6, X1 + 6, Z0 - 2, 57, surf('paving', 44, 50, {color:0xb8b0a4}), 0.004);
    terr(-420, 420, 57, 77, surf('paving', 240, 6, {color:0xa8a49c}), 0.004, 2, 12);
    plane(-300, 300, -5.4, 5.4, surf('cobble', 150, 3), 0.012);                                   // calle Magallanes
    for (const x of [-36, 36]) plane(x - 4.4, x + 4.4, -53, 57, surf('cobble', 3, 36), 0.011);   // side streets
    plane(-7, 7, -41, 43.6, surf('cobble', 4, 28, {color:0xd8c8b0}), 0.0115);                     // Caminito (pedestrian)
    plane(-300, 300, -53, -43.6, surf('asphalt', 100, 2), 0.013); plane(-300, 300, 43.6, 53.4, surf('asphalt', 100, 2), 0.013); // avenues
    { const steel = toon(0x8a8e92, {metalness:0.8, roughness:0.35}); for (const zc of [-48.3, 48.5]) for (const o of [-0.72, 0.72]) { const r = mesh(CG.box, steel, PG, 0, 0.02, zc + o); r.scale.set(600, 0.03, 0.07); r.castShadow = false; }
      for (const zc of [-48.3, 48.5]) for (let x = -296; x < 300; x += 8) { const d = mesh(CG.box, toon(0xe8e4d8), PG, x, 0.016, zc + (zc < 0 ? 3.0 : -3.2)); d.scale.set(3, 0.01, 0.14); d.castShadow = false; } }
    { const g = new THREE.RingGeometry(0.01, HILL.r + 0.5, 48, 12); g.rotateX(-Math.PI / 2); g.translate(HILL.x, 0, HILL.z); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, Hgt(p.getX(i), p.getZ(i)) + 0.02); uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } g.computeVertexNormals(); const m = new THREE.Mesh(g, surf('grass', 1, 1)); m.receiveShadow = true; scene.add(m); } // the hill: a round lawn
    plane(-68, -22, -90, -56, surf('dirt', 10, 8, {color:0xd0b890}), 0.008);                      // the feria ground
    // ---- trees (plane trees and violet jacarandás), street lamps
    const barkM = surf('bark', 1, 1), leafM = [0xb0d090, 0xa0c880, 0xc0dca0].map(c => surf('leaves', 1.5, 1.5, {color:c})), jac = [0xa98bd6, 0x9a78c8, 0xb89ae0].map(c => toon(c, {roughness:0.9}));
    const tree = (x, z, s = 1, violet) => { const g = VEG.tree({h:5.6 * s, r:2.3 * s, tr:0.24 * s, mat:violet ? VEG.bloom(0xb890f0) : null, mat2:violet ? VEG.bloom(0x9a78dc) : null, color:violet ? null : 0xa8cc90, sprigColor:violet ? 0x9ab878 : 0xa8cc90, sprigs:violet ? 8 : 20}); g.rotation.y = Math.random() * 6; g.position.set(x, Hgt(x, z), z); bake(g); E.circle(x, z, 0.3 * s); }; // tipas and blossoming jacarandas
    const lampM = toon(0x1d2a1d, {metalness:0.6}), bulbM = stdMat({color:0xfff2c8, emissive:0xffe0a0, emissiveIntensity:0.45});
    const farol = (x, z) => { const y = Hgt(x, z); mesh(CG.cyl, lampM, PG, x, y + 2.1, z).scale.set(0.06, 4.2, 0.06); mesh(CG.cyl, lampM, PG, x, y + 0.25, z).scale.set(0.14, 0.5, 0.14); mesh(CG.box, lampM, PG, x, y + 4.5, z).scale.set(0.34, 0.06, 0.34); const b = mesh(CG.sph, bulbM, PG, x, y + 4.25, z); b.scale.set(0.17, 0.24, 0.17); b.castShadow = false; E.circle(x, z, 0.14); };
    // ---- the barrio: eight blocks of conventillos with raised pavements ("veredas altas"), shops spread over all of them
    const D = 9;
    const block = (x0, x1, z0, z1, sides, nShops, walks) => {
      const specs = [], run = (a, b, fixed, dir) => { let p = a; while (b - p > 5.5) { let w = rand(6.5, 9.5); if (b - p - w < 5.5) w = b - p; const c = p + w / 2; specs.push(dir % 2 ? [fixed, c, w, dir] : [c, fixed, w, dir]); p += w; } };
      const n = sides.includes('n'), s = sides.includes('s');
      if (n) run(x0, x1, z0 + D / 2, 2); if (s) run(x0, x1, z1 - D / 2, 0);
      const za = z0 + (n ? D : 0), zb = z1 - (s ? D : 0);
      if (sides.includes('w')) run(za, zb, x0 + D / 2, 3); if (sides.includes('e')) run(za, zb, x1 - D / 2, 1);
      const cand = shuffle(specs.map((_, i) => i).filter(i => specs[i][2] <= 11)).slice(0, nShops);
      specs.forEach(([hx, hz, w, dir], i) => { const isShop = cand.includes(i) && shops.length < SHOPS.length, hs = conventillo(hx, hz, w, D, dir, {shop:isShop}); if (isShop) shops.push(shop(hs, SHOPS[shops.length], shops.length)); });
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
    const cafe = (x, z) => { const g = new THREE.Group(), al = toon(0xc8ccd0, {metalness:0.7, roughness:0.3}), col = pick([0xc8203a, 0x1d5fb0, 0xf2c400, 0x2f8a4a]);
      mesh(CG.cyl, al, g, 0, 0.37, 0).scale.set(0.04, 0.74, 0.04); mesh(CG.cyl, toon(0xf2efe6), g, 0, 0.75, 0).scale.set(0.45, 0.04, 0.45); mesh(CG.cyl, al, g, 0, 1.3, 0).scale.set(0.025, 1.9, 0.025); const um = mesh(CG.cone, toon(col, {roughness:0.8}), g, 0, 2.35, 0); um.scale.set(1.25, 0.45, 1.25);
      for (const a of [0.4, 2.5, 4.4]) { const cx = Math.cos(a) * 0.85, cz = Math.sin(a) * 0.85; mesh(CG.box, toon(col), g, cx, 0.45, cz).scale.set(0.4, 0.05, 0.4); mesh(CG.box, toon(col), g, cx * 1.22, 0.72, cz * 1.22).scale.set(0.4, 0.5, 0.05); for (const [u, w] of [[-0.16, -0.16], [0.16, -0.16], [-0.16, 0.16], [0.16, 0.16]]) mesh(CG.cyl, al, g, cx + u, 0.22, cz + w).scale.set(0.015, 0.44, 0.015); }
      g.position.set(x, 0, z); g.rotation.y = rand(0, 6); bake(g); E.circle(x, z, 0.5, 0.78); };
    [[-4.8, -20], [4.6, -6.5], [-4.6, 7.5], [4.8, 20], [-4.8, 36], [4.8, 10.5], [-4.6, -9.5]].forEach(([x, z]) => cafe(x, z));
    slab('wood', 6, 0.9, 4, 0, -0.05, -25, 0, 1.2); E.box(-3, 3, -27, -23, 0.4);                                               // tango stage (0.4 m)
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
    const geos = vxMerge(HB), HM = {walk:() => surf('paving', 1, 1, {color:0xd6cec0}), wood:() => stdMat({map:woodT(), roughness:0.85}), stone:() => surf('granite', 1, 1), stucco:() => surf('stucco', 1, 1, {color:0xf0f0ea, roughness:0.8})};
    for (const k in geos) { const m = new THREE.Mesh(geos[k], HM[k] ? HM[k]() : stdMat({map:zinc(k), roughness:0.6, metalness:0.15})); m.castShadow = true; m.receiveShadow = true; scene.add(m); }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(dv.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(dv.c, 3)); scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({vertexColors:true, side:THREE.DoubleSide})));
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(cords, 3)); scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({color:lin(0x2a2a2a)}))); }
    bake(PG); flushBake();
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
    const turf = btex('turf', 512, 320, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#2f8a3a' : '#2a7a34'; g.fillRect(x, 0, 32, h); } noiseOverlay(g, w, h, 0.08, 1);
      const X = v => (v + FW + 2) / (2 * FW + 4) * w, Y = v => (v + FD + 2) / (2 * FD + 4) * h; g.strokeStyle = '#f4f4f4'; g.lineWidth = 3; g.strokeRect(X(-FW), Y(-FD), X(FW) - X(-FW), Y(FD) - Y(-FD));
      g.beginPath(); g.moveTo(X(0), Y(-FD)); g.lineTo(X(0), Y(FD)); g.stroke(); g.beginPath(); g.arc(X(0), Y(0), X(3) - X(0), 0, 7); g.stroke(); g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(X(0), Y(0), 3, 0, 7); g.fill();
      for (const s of [-1, 1]) { g.strokeRect(Math.min(X(s * FW), X(s * (FW - 4.5))), Y(-5), X(4.5) - X(0), Y(5) - Y(-5)); g.strokeRect(Math.min(X(s * FW), X(s * (FW - 1.6))), Y(-GH - 0.6), X(1.6) - X(0), Y(GH + 0.6) - Y(-GH - 0.6)); g.beginPath(); g.arc(X(s * (FW - 3.2)), Y(0), 2.5, 0, 7); g.fill(); } });
    plane(FC.x - FW - 2, FC.x + FW + 2, FC.z - FD - 2, FC.z + FD + 2, stdMat({map:turf, roughness:0.95}), 0.02);
    // perimeter fence with the gate on the south side — nothing stands inside the playing area
    const fenceT = btex('fence', 32, 32, (g) => { g.clearRect(0, 0, 32, 32); g.strokeStyle = '#9aa0a6'; g.lineWidth = 1; for (let i = -32; i < 64; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 32, 32); g.moveTo(i + 32, 0); g.lineTo(i, 32); g.stroke(); } });
    const postM = toon(0x6a7076, {metalness:0.6});
    const fenceSeg = (x0, z0, x1, z1) => { const l = Math.hypot(x1 - x0, z1 - z0), f = new THREE.Mesh(new THREE.PlaneGeometry(l, 3.2), texMat(fenceT, l / 1.2, 2.6, {transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.6}));
      f.position.set((x0 + x1) / 2, 1.6, (z0 + z1) / 2); f.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); scene.add(f); const n = Math.max(1, Math.round(l / 4));
      for (let k = 0; k <= n; k++) mesh(CG.cyl, postM, PG, x0 + (x1 - x0) * k / n, 1.65, z0 + (z1 - z0) * k / n).scale.set(0.05, 3.3, 0.05); };
    const fx0 = FC.x - FW - 2, fx1 = FC.x + FW + 2, fz0 = FC.z - FD - 2, fz1 = FC.z + FD + 2;
    fenceSeg(fx0, fz0, fx1, fz0); fenceSeg(fx0, fz0, fx0, fz1); fenceSeg(fx1, fz0, fx1, fz1); fenceSeg(fx0, fz1, -3, fz1); fenceSeg(3, fz1, fx1, fz1);
    E.box(fx0 - 0.2, fx1 + 0.2, fz0 - 0.3, fz0, 99); E.box(fx0 - 0.3, fx0, fz0, fz1, 99); E.box(fx1, fx1 + 0.3, fz0, fz1, 99); E.box(fx0, -3, fz1, fz1 + 0.3, 99); E.box(3, fx1, fz1, fz1 + 0.3, 99);
    // goals: posts, crossbar, back frame and a net
    const netM = texMat(btex('net', 32, 32, (g) => { g.clearRect(0, 0, 32, 32); g.strokeStyle = '#f4f4f4'; g.lineWidth = 1.5; for (let i = 0; i <= 32; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 32); g.moveTo(0, i); g.lineTo(32, i); g.stroke(); } }), 6, 3, {transparent:true, alphaTest:0.3, side:THREE.DoubleSide});
    for (const s of [-1, 1]) { const gx = FC.x + s * FW, wm = toon(0xf4f4f4, {roughness:0.4});
      for (const z of [-GH, GH]) { mesh(CG.cyl, wm, PG, gx, 1.0, FC.z + z).scale.set(0.06, 2.0, 0.06); mesh(CG.cyl, wm, PG, gx + s * 1.0, 0.5, FC.z + z).scale.set(0.035, 1.0, 0.035); const tb = mesh(CG.cyl, wm, PG, gx + s * 0.5, 1.5, FC.z + z); tb.scale.set(0.03, 1.42, 0.03); tb.rotation.z = s * 0.785; }
      const bar = mesh(CG.cyl, wm, PG, gx, 2.0, FC.z); bar.scale.set(0.06, GH * 2, 0.06); bar.rotation.x = Math.PI / 2;
      const nb = new THREE.Mesh(new THREE.PlaneGeometry(GH * 2, 1.0), netM); nb.position.set(gx + s * 1.0, 0.5, FC.z); nb.rotation.y = Math.PI / 2; scene.add(nb);
      const nt = new THREE.Mesh(new THREE.PlaneGeometry(GH * 2, 1.42), netM); nt.position.set(gx + s * 0.5, 1.5, FC.z); nt.rotation.order = 'YXZ'; nt.rotation.y = Math.PI / 2; nt.rotation.x = -s * 0.785; scene.add(nt); }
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
    for (const sx of [-8.5, 8.5]) for (let r = 0; r < 4; r++) { const st = mesh(CG.box, toon(r % 2 ? 0xf2f2f2 : 0x1d7a4a, {roughness:0.7}), stand, sx, 0.4 + r * 0.5, FC.z + FD + 3.2 + r * 0.8); st.scale.set(9, 0.8 + r, 0.8); }
    E.box(-13, -4, FC.z + FD + 2.8, FC.z + FD + 6.4, 2.2); E.box(4, 13, FC.z + FD + 2.8, FC.z + FD + 6.4, 2.2);
    // the feria: market stalls with striped awnings, crates of fruit, a parrilla; a bocce court
    const stall = (x, z, i) => { const g = new THREE.Group(), pole = toon(0x5a4030), cols = [0xc8203a, 0x1d5fb0, 0x2f8a4a, 0xf2c400][i % 4];
      mesh(CG.box, toon(0x8a6a48, {roughness:0.9}), g, 0, 0.45, 0).scale.set(2.6, 0.9, 1.3); for (const [a, b] of [[-1.25, -0.6], [1.25, -0.6], [-1.25, 0.6], [1.25, 0.6]]) mesh(CG.cyl, pole, g, a, 1.25, b).scale.set(0.04, 2.5, 0.04);
      const aw = mesh(CG.box, toon(cols, {roughness:0.85}), g, 0, 2.55, 0.1); aw.scale.set(2.9, 0.06, 1.9); aw.rotation.x = 0.16; const aw2 = mesh(CG.box, toon(0xf2efe6, {roughness:0.85}), g, 0, 2.52, 1.02); aw2.scale.set(2.9, 0.3, 0.04);
      for (let k = 0; k < 12; k++) { const f = mesh(CG.sph, toon(pick([0xe86a10, 0xc8203a, 0xf2c400, 0x6aa84a, 0x7a3fa0]), {roughness:0.6}), g, -1.05 + (k % 6) * 0.42, 0.98, -0.3 + (k / 6 | 0) * 0.5); f.scale.setScalar(0.13); f.castShadow = false; }
      g.position.set(x, 0, z); g.rotation.y = i % 2 ? 0 : Math.PI; bake(g); E.box(x - 1.3, x + 1.3, z - 0.65, z + 0.65, 0.9); };
    [[-60, -62], [-52, -62], [-44, -62], [-60, -74], [-52, -74], [-44, -74]].forEach(([x, z], i) => stall(x, z, i));
    [[-64.5, -66, 2], [-63.3, -66, 4], [-64.5, -67.3, 2], [-36, -60, 2], [-34.8, -60.2, 4], [-33.6, -60, 6], [-33.6, -61.3, 4], [-40, -79, 2]].forEach(([x, z, n]) => stack(x, z, 1.2, n));
    for (const [x, z] of [[-27, -62], [-27, -74], [-66, -58], [-38, -86], [-56, -86]]) tree(x, z, 1.1, x < -30 && z < -80);
    { const g = new THREE.Group(), ir = toon(0x2a2a2a, {metalness:0.5, roughness:0.6}); mesh(CG.box, ir, g, 0, 0.85, 0).scale.set(1.6, 0.12, 0.8); for (const [a, b] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) mesh(CG.cyl, ir, g, a, 0.42, b).scale.set(0.03, 0.84, 0.03); mesh(CG.box, stdMat({color:0x3a1a0a, emissive:0xff5a10, emissiveIntensity:0.5}), g, 0, 0.8, 0).scale.set(1.4, 0.04, 0.6); g.position.set(-30, 0, -84); bake(g); E.box(-30.8, -29.2, -84.4, -83.6, 0.92); }
    plane(-66, -44, -88.5, -84.5, surf('sand', 6, 1, {color:0xd8c8a0}), 0.012); for (const z of [-88.6, -84.4]) { mesh(CG.box, toon(0x6a4a2a), PG, -55, 0.12, z).scale.set(22.2, 0.24, 0.12); }
    for (const [x, z] of [[-50, -86.3], [-52.2, -87.2], [-58, -85.8]]) mesh(CG.sph, toon(pick([0xc8203a, 0x1d5fb0, 0x2f8a4a]), {metalness:0.3}), PG, x, 0.1, z).scale.setScalar(0.09);
    // the hill park: jacarandás on the slopes, benches, and a bandstand (mirador) on top
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + 0.3, r = rand(8, 13); tree(HILL.x + Math.cos(a) * r, HILL.z + Math.sin(a) * r, rand(0.9, 1.2), i % 2 === 0); }
    { const top = HILL.h, st = surf('granite', 2, 2); const base = mesh(CG.cyl, st, PG, HILL.x, top - 0.25, HILL.z); base.scale.set(3.4, 1.2, 3.4); E.circle(HILL.x, HILL.z, 3.4, top + 0.35);
      for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28, x = HILL.x + Math.cos(a) * 3.0, z = HILL.z + Math.sin(a) * 3.0; mesh(CG.cyl, toon(0xf2efe6), PG, x, top + 1.85, z).scale.set(0.1, 3.0, 0.1); E.circle(x, z, 0.14); }
      const rf = mesh(CG.cone, toon(0x2f6a3a, {metalness:0.3, roughness:0.5}), PG, HILL.x, top + 3.95, HILL.z); rf.scale.set(3.9, 1.3, 3.9); mesh(CG.cyl, toon(0xf2efe6), PG, HILL.x, top + 3.3, HILL.z).scale.set(3.5, 0.12, 3.5);
      for (const a of [0.8, 2.4, 4.0, 5.6]) { const x = HILL.x + Math.cos(a) * 6.2, z = HILL.z + Math.sin(a) * 6.2, y = Hgt(x, z); mesh(CG.box, toon(0x6a4a2a, {roughness:0.8}), PG, x, y + 0.45, z).scale.set(1.6, 0.08, 0.5); E.box(x - 0.8, x + 0.8, z - 0.25, z + 0.25, y + 0.5); } farol(HILL.x + 5, HILL.z + 9); farol(HILL.x - 9, HILL.z - 2); }
  }
  function riverside(tree, farol, stack, crateM) {
    const Q = QUAY, ZR = 76.4;
    boxAt(1800, 1, 80, 0, Q - 1.9, ZR + 40, stdMat({color:0x4a5c4e, roughness:0.08, metalness:0.35}));                 // the Riachuelo
    slab('stone', 840, 2.4, 1.4, 0, Q - 1.15, ZR, 0, 2);                                                 // quay wall
    { const G = new THREE.Group(), rail = toon(0x1a2a1a, {metalness:0.6, roughness:0.4}), wd = toon(0x6a4a2a, {roughness:0.8});
      for (let x = X0 - 20; x <= X1 + 20; x += 2) mesh(CG.box, rail, G, x, Q + 0.5, ZR - 1).scale.set(0.06, 1, 0.06);
      mesh(CG.box, rail, G, 0, Q + 1.0, ZR - 1).scale.set(X1 - X0 + 40, 0.07, 0.08); mesh(CG.box, rail, G, 0, Q + 0.55, ZR - 1).scale.set(X1 - X0 + 40, 0.04, 0.05);
      for (let x = -60; x <= 30; x += 10) { mesh(CG.box, wd, G, x, Q + 0.45, 72.4).scale.set(1.8, 0.08, 0.5); mesh(CG.box, wd, G, x, Q + 0.75, 72.65).scale.set(1.8, 0.45, 0.06); for (const s of [-0.8, 0.8]) mesh(CG.box, rail, G, x + s, Q + 0.22, 72.5).scale.set(0.06, 0.44, 0.5); E.box(x - 0.95, x + 0.95, 72.1, 72.8, Q + 0.5);
        const bo = mesh(CG.cyl, toon(0x1a1a1a, {metalness:0.4}), G, x + 5, Q + 0.3, 74.6); bo.scale.set(0.22, 0.6, 0.22); mesh(CG.cyl, toon(0x1a1a1a, {metalness:0.4}), G, x + 5, Q + 0.62, 74.6).scale.set(0.3, 0.08, 0.3); E.circle(x + 5, 74.6, 0.3, Q + 0.66); }
      G.traverse(m => { if (m.isMesh) m.castShadow = false; }); bake(G); E.box(X0 - 20, X1 + 20, ZR - 1.2, ZR + 2, 99); }
    for (let x = -64; x <= 64; x += 16) { farol(x, 70.5); if (Math.abs(x) > 8) tree(x + 8, 60.5, 1, false); }
    // the mast monument of the Vuelta de Rocha and the flag
    { const x = 5, z = 71, y = Q, wm = toon(0xf2efe6, {roughness:0.6}); mesh(CG.cyl, surf('granite', 1, 1), PG, x, y + 0.3, z).scale.set(1.5, 0.6, 1.5); E.circle(x, z, 1.5, y + 0.6); mesh(CG.cyl, wm, PG, x, y + 5.6, z).scale.set(0.11, 10, 0.11); const ya = mesh(CG.cyl, wm, PG, x, y + 7.6, z); ya.scale.set(0.06, 4.4, 0.06); ya.rotation.z = Math.PI / 2; E.circle(x, z, 0.2);
      const fl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.5), stdMat({map:flagTex('ar'), side:THREE.DoubleSide})); fl.position.set(x + 1.3, y + 9.6, z); scene.add(fl); }
    // containers of the old port and stacks of crates: walk up the crates to the roofs of the containers
    const contM = {}; const container = (x, z, col, lvl = 0) => { const m = mesh(CG.box, contM[col] || (contM[col] = texMat(zinc(col), 3, 1, {roughness:0.55, metalness:0.3})), PG, x, Q + 1.3 + lvl * 2.6, z); m.scale.set(6.1, 2.6, 2.44); const d = mesh(CG.box, toon(0x2a2a2a, {metalness:0.5}), PG, x + 3.06, Q + 1.3 + lvl * 2.6, z); d.scale.set(0.03, 2.3, 2.1); d.castShadow = false; E.box(x - 3.05, x + 3.05, z - 1.22, z + 1.22, Q + 2.6 * (lvl + 1)); };
    container(45, 69.6, '#c8203a'); container(51.3, 69.6, '#1d5fb0'); container(57.6, 69.6, '#2f8a4a'); container(54.4, 69.6, '#e86a10', 1); container(48, 66.6, '#f2c400');
    for (let k = 0; k < 6; k++) stack(41.3 - k * 1.2, 69.6, 1.2, 6 - k, 0.4, Q);                             // stairs of crates (0.4 m steps) up to the container roofs
    [[60.5, 66.8, 2], [61.8, 66.9, 4], [43.5, 66.4, 2], [36, 71, 2], [36, 72.3, 4], [-40, 66, 2], [-41.3, 66.2, 4], [-20, 72.2, 2]].forEach(([x, z, n]) => stack(x, z, 1.2, n, 0.4, Q));
    // moored boats (painted hulls of the old lighters) and a jetty
    const hull = (() => { const s = new THREE.Shape(); s.moveTo(-4.5, -1.5); s.lineTo(2.5, -1.5); s.quadraticCurveTo(5.2, -0.9, 5.6, 0); s.quadraticCurveTo(5.2, 0.9, 2.5, 1.5); s.lineTo(-4.5, 1.5); s.lineTo(-4.5, -1.5); const g = new THREE.ExtrudeGeometry(s, {depth:1.7, bevelEnabled:false}); g.rotateX(-Math.PI / 2); return g; })();
    for (let i = 0; i < 6; i++) { const x = -62 + i * 24 + rand(-3, 3), col = pick([0xc8203a, 0x1d5fb0, 0xf2c400, 0x2f8a4a, 0xe86a10]), z = ZR + 3.4, y = Q - 1.6; const g = new THREE.Group();
      mesh(hull, toon(col, {roughness:0.6}), g, 0, 0, 0); const dk = mesh(CG.box, toon(0x8a6a48, {roughness:0.9}), g, 0, 1.72, 0); dk.scale.set(8.4, 0.05, 2.6); mesh(CG.box, toon(0xf2f2f2), g, -2.2, 2.5, 0).scale.set(2.6, 1.5, 2.2); mesh(CG.box, toon(0x26323c, {roughness:0.2}), g, -2.2, 2.75, 0).scale.set(2.65, 0.5, 2.0);
      mesh(CG.cyl, toon(0x3a2a1a), g, 1.5, 3.4, 0).scale.set(0.07, 3.4, 0.07); mesh(CG.box, toon(0xf2efe6), g, 0, 0.9, 0).scale.set(10.2, 0.14, 3.06); g.position.set(x, y, z); g.rotation.y = i % 2 ? Math.PI : 0; g.rotation.z = rand(-0.03, 0.03); bake(g); }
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
    // the far bank of the Riachuelo: sheds, silos, gantry cranes, chimneys; the transporter bridge
    plane(-900, 900, 150, 900, surf('dirt', 120, 60, {color:0x9a8a70}), -1.2);
    for (let i = 0; i < 46; i++) { const x = rand(-420, 420), z = rand(158, 330), w = rand(18, 40), h = rand(7, 13), d = rand(14, 26); far.add('shed', CG.box, stdMat({map:zinc('#9aa0a6'), roughness:0.6, metalness:0.3}), x, h / 2 - 1.2, z, w, h, d, 0, pick([0xffffff, 0xc8a890, 0xa8c0d0, 0xd0c8a0, 0xb0b8a8])); }
    for (let i = 0; i < 8; i++) { const x = -260 + i * 70 + rand(-10, 10), z = 162; far.add('crleg', CG.box, toon(0xd8a020, {roughness:0.6}), x - 6, 14, z, 1.2, 30, 1.2); far.add('crleg', CG.box, toon(0xd8a020, {roughness:0.6}), x + 6, 14, z, 1.2, 30, 1.2); far.add('crleg', CG.box, toon(0xd8a020, {roughness:0.6}), x, 29, z - 8, 14, 1.6, 34); far.add('crleg', CG.box, toon(0x2a2a2a), x, 26, z - 20, 2.4, 3, 3); }
    for (let i = 0; i < 6; i++) { const x = rand(-380, 380), z = rand(200, 320); far.add('chim', CG.cyl, surf('brick', 1, 6), x, 22, z, 2.2, 46, 2.2); }
    for (let i = 0; i < 10; i++) far.add('silo', CG.cyl, toon(0xd8d4c8, {roughness:0.7}), 180 + (i % 5) * 9, 12, 190 + (i / 5 | 0) * 9, 4.2, 26, 4.2);
    const steel = toon(0x2e3236, {metalness:0.6}), ZB = 118;
    for (const s of [-1, 1]) { boxAt(3, 46, 3, s * 34, 21, ZB, steel); boxAt(1, 44, 1, s * 34 + s * 2.2, 20, ZB, steel); }
    boxAt(76, 3, 3, 0, 43, ZB, steel); for (let x = -32; x <= 32; x += 4) { const d = mesh(CG.box, steel, PG, x, 41.4, ZB); d.scale.set(0.25, 3, 0.25); d.rotation.z = 0.7 * (x % 8 ? 1 : -1); }
    const gond = mesh(CG.box, toon(0x2e3236, {metalness:0.5}), PG, 12, 1.5, ZB); gond.scale.set(10, 2.2, 6); const cab2 = mesh(CG.cyl, steel, PG, 12, 22, ZB); cab2.scale.set(0.05, 40, 0.05);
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
  P.build = () => {
    goals = 0; match = null; crowd = [];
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
      v.wander = !keeper2; v.home = new THREE.Vector3(v.pos.x, 0, v.pos.z);
    }
    // agents of the investment fund (want to buy the club and the shops)
    E.enemyPaths([[[-3, -38], [-3, -10]], [[3, 12], [3, 38]], [[-60, 0.5], [-12, 0.5]], [[12, -0.5], [60, -0.5]], [[-36, -38], [-36, 38]], [[36, 38], [36, -38]], [[-58, 49], [58, 49]], [[50, 68], [-50, 68]], [[-60, -48], [58, -48]], [[-40, -58], [-24, -82]]]).forEach((path, i) => {
      const c = makeChar({skin:pick(SKINS), hair:pick([0x111111, 0x5a4a3a]), style:'short', top:0xf2f2f2, jacket:0x1a1d24, sleeve:0x1a1d24, longSleeve:true, legs:0x1a1d24, extras:['shades', 'tie', 'briefcase'], tieColor:0x8a1c1c, angry:true, shoes:0x0d0d0d});
      E.addEnemy(c, path, {lines:'ba.fake', patrol:1.7, chase:4.0, kind:'agent'});
    });
    // match: ball, keeper and three rivals of "Motosserra FC"
    ball = {m:mesh(new THREE.SphereGeometry(0.22, 16, 12), stdMat({map:canvasTex(64, 32, (g) => { g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 32); g.fillStyle = '#111'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(6 + i * 11, 10 + (i % 2) * 12, 4, 0, 7); g.fill(); } }), roughness:0.4}), scene, FC.x, 0.22, FC.z), pos:new THREE.Vector3(FC.x, 0.22, FC.z), vel:new THREE.Vector3()};
    // the two teams: Valentina + a teammate + our keeper against two outfield players + keeper of "Motosserra FC"
    const rivKit = {top:{tex:'stripes', a:'#1a1a1a', b:'#c8203a'}, bottom:'shorts', legs:0x1a1a1a, shoes:0x111111, angry:true};
    const ourKit = {top:{tex:'stripes', a:'#1d7a4a', b:'#f4f4f4'}, bottom:'shorts', legs:0x1a1a1a, shoes:0xf4f4f4};
    const mk = (o, team, role, hx, hz) => { const c = makeChar(o); c.root.position.set(hx, 0, hz); scene.add(c.root);
      return {c, pos:c.root.position, vel:new THREE.Vector3(), home:new THREE.Vector3(hx, 0, hz), h:team ? -Math.PI / 2 : Math.PI / 2, team, role, speed:0, noTouch:0, think:0, stun:0, holdT:0, tackleT:0, tgt:new THREE.Vector3(hx, 0, hz)}; };
    mates = [[-9, 0], [-3, -5], [-3, 5]].map(([hx, hz], i) => mk(Object.assign(outfit('crowd', i !== 1), ourKit), 0, 'out', FC.x + hx, FC.z + hz)); mate = mates[1];
    ourGK = mk(Object.assign(outfit('crowd', true), ourKit, {top:0xe86a10, gloves:0x111111}), 0, 'gk', FC.x - FW + 0.7, FC.z);
    rivals = [[9, 0], [3, -5], [3, 5], [-2.5, 0]].map(([hx, hz]) => mk(Object.assign(outfit('crowd', false), rivKit), 1, 'out', FC.x + hx, FC.z + hz));
    keeper = mk(Object.assign(outfit('crowd', false), rivKit, {top:0xf2c400, gloves:0x111111}), 1, 'gk', FC.x + FW - 0.7, FC.z);
    H = {isHero:true, team:0, role:'out', home:new THREE.Vector3(FC.x + 2.5, 0, FC.z), get pos() { return E.player.pos; }, get h() { return E.player.h; }, set h(v) { E.player.h = v; }, get vel() { return E.player.vel || (E.player.vel = new THREE.Vector3()); }, get c() { return E.player.c; }, speed:0, noTouch:0, stun:0, tackleT:0, think:0, holdT:0};
    squad = [H, ...mates, ourGK, ...rivals, keeper]; owner = null; ctl = H;
    cursor = new THREE.Group(); { const cm = new THREE.MeshBasicMaterial({color:0xffd400}); const cn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.4, 4), cm); cn.rotation.x = Math.PI; cn.position.y = 2.25; cursor.add(cn); const rg = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.68, 24), new THREE.MeshBasicMaterial({color:0xffd400, transparent:true, opacity:0.8, side:THREE.DoubleSide, depthWrite:false})); rg.rotation.x = -Math.PI / 2; rg.position.y = 0.04; cursor.add(rg); } cursor.visible = false; scene.add(cursor);
    for (let i = 0; i < 26; i++) { const o = outfit(pick(['crowd', 'grandpa', 'grandma', 'uni', 'worker'])); if (Math.random() < 0.35) o.flag = 'ar'; const c = makeChar(o); const r = i % 4; c.root.position.set(pick([-1, 1]) * rand(5, 12.5), 0.8 + r * 0.5, FC.z + FD + 3.2 + r * 0.8); c.root.rotation.y = Math.PI; scene.add(c.root); crowd.push({c, flag:!!o.flag}); }
    clubEl = E.label('', '<div class="beacon">⚽</div>'); clubEl.style.display = 'none';
    scoreEl = E.label('', ''); scoreEl.style.display = 'none';
    E.setHero(P.hero, 0, 49.5, Math.PI);
  };
  P.qKey = 'ba.q';
  P.question = (v) => { const q = T('ba.q')[v.data.qi]; return {who:typeName(v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = (v) => { if (v.data.shop) openShop(v.data.shop); else { const s = shops.find(s => !s.opening); if (s) openShop(s); } if (E.count === P.need) E.later(() => toast(T('ba.toClub'), 3.5), 1200); };
  // ---------------- the match: five-a-side, broadcast side camera, controls in the style of the classic football sims
  // pass (Space / A): ground pass towards the stick · shoot (E, R or click / X, RT): hold for power, stick picks the corner · through ball (F / Y) · lob or slide tackle (C / B) · switch player (Q / LB) · sprint (Shift / RB)
  function startMatch() {
    match = {t:0, hint:9}; them = 0; updScore(); E.timeLeft = Math.max(E.timeLeft, 180); M.play('cancha', 0.8); updHUD(); toast(T('ba.kickoff'), 2.5); sfx(2900, 0.5, 'sine', 0.06);
    E.player.crouch = false; ctl = H; cursor.visible = true; camX = FC.x; resetBall();
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.converted = true; e.el.style.display = 'none'; });
  }
  function resetBall() {
    ball.pos.set(FC.x, 0.22, FC.z); ball.vel.set(0, 0, 0); owner = null; charge = null; if (match) match.freeze = 1.5;
    squad.forEach(e => { if (!e.isHero) { e.pos.copy(e.home); e.h = e.team ? -Math.PI / 2 : Math.PI / 2; } e.vel.set(0, 0, 0); e.holdT = 0; e.stun = 0; e.noTouch = 0; e.slide = 0; e.down = 0; });
    if (match) { E.player.pos.set(FC.x - 1.2, 0, FC.z - 0.4); E.player.h = Math.PI / 2; ctl = H; }
  }
  const ev = (k) => { if (match) { match.st = match.st || {}; match.st[k] = (match.st[k] || 0) + 1; } }; // match statistics
  function scored(us) {
    owner = null; charge = null; ev(us ? 'goalUs' : 'goalThem');
    if (!us) { them++; updScore(); updHUD(); toast(T('ba.against'), 2); E.det = Math.min(0.9, E.det + 0.2); resetBall(); return; }
    match.pause = true; sfx(1200, 0.3, 'square', 0.05);
    const q = T('ba.q')[E.drawT('ba.q')];
    E.quiz({who:T('ba.standWho'), say:q[0], ask:T('ba.standAsk'), options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
      match.pause = false;
      if (ok) { goals++; updScore(); toast('⚽ ' + T('ba.goal'), 2.5); jingle(); crowd.forEach(p => p.hop = 1.5); burst(E.confetti, FC.x + FW, 3, FC.z, 120, 7, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); updHUD(); if (goals >= NEED2) E.later(() => E.complete(), 1500); }
      else toast('📺 ' + T('ba.var'), 2.5);
      resetBall();
    }});
  }
  function goalIn(us) { // the ball has crossed the line: it carries on into the net, the stand reacts
    match.goal = {us, t:0, gx:us ? FC.x + FW : FC.x - FW, s:us ? 1 : -1}; owner = null; charge = null;
    if (us) { roar(2.8, 1); crowd.forEach(p => p.hop = 3); burst(E.confetti, FC.x + FW, 3, FC.z, 140, 7, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); fireworks(); fireworks(); }
    else { roar(1.2, 0.35); sfx(180, 0.6, 'sawtooth', 0.03, 90); }
    sfx(2900, 0.35, 'sine', 0.05); setTimeout(() => sfx(2900, 0.9, 'sine', 0.05), 380);   // referee's whistle
  }
  function netStep(G, dt) { // inside the goal: the back net and the sloping roof net catch the ball and kill its speed, the side nets keep it in
    ball.vel.y -= 14 * dt; ball.pos.addScaledVector(ball.vel, dt);
    const d = (ball.pos.x - G.gx) * G.s;   // depth behind the line (0 .. 1)
    if (d > 0.88) { ball.pos.x = G.gx + G.s * 0.88; ball.vel.x = -G.s * Math.abs(ball.vel.x) * 0.12; ball.vel.z *= 0.5; ball.vel.y *= 0.5; }
    const roof = 2.0 - d - 0.22; if (ball.pos.y > roof) { ball.pos.y = roof; ball.vel.y = -Math.abs(ball.vel.y) * 0.25; ball.vel.x *= 0.6; }
    if (Math.abs(ball.pos.z - FC.z) > GH - 0.25) { ball.pos.z = FC.z + Math.sign(ball.pos.z - FC.z) * (GH - 0.25); ball.vel.z *= -0.25; }
    if (d < 0.05 && ball.vel.x * G.s < 0) { ball.vel.x *= -0.2; }
    if (ball.pos.y < 0.22) { ball.pos.y = 0.22; ball.vel.y = Math.abs(ball.vel.y) > 1.5 ? -ball.vel.y * 0.35 : 0; ball.vel.x *= 1 - dt * 2.5; ball.vel.z *= 1 - dt * 2.5; }
    ball.m.position.copy(ball.pos); ball.m.rotation.x += ball.vel.z * dt * 4; ball.m.rotation.z -= ball.vel.x * dt * 4;
  }
  function post() { if (!match.postT || match.t - match.postT > 0.3) { match.postT = match.t; sfx(1650, 0.35, 'triangle', 0.07, 1500); sfx(820, 0.25, 'sine', 0.05); } }
  function fireworks() { burst(E.fw, FC.x + rand(-18, 18), rand(16, 26), FC.z - FD - rand(4, 12), 150, 13, [new THREE.Color(0x74acdf), new THREE.Color(0xffffff), new THREE.Color(0xf6b40e)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  function roar(dur, vol) { // the stand: filtered noise swelling and fading (cheers), with a few whistles on top
    const ctx = M.ctx; if (!ctx || M.muted || !M.fxOn) return; const t0 = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), ch = buf.getChannelData(0);
    for (let i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (0.75 + 0.25 * Math.sin(i / ctx.sampleRate * 2 * Math.PI * 3.1));
    const src = ctx.createBufferSource(); src.buffer = buf; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.32 * vol, t0 + 0.25); g.gain.setValueAtTime(0.32 * vol, t0 + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(bp).connect(lp).connect(g).connect(M.fx); src.start(t0); src.stop(t0 + dur);
    if (vol > 0.5) for (let i = 0; i < 5; i++) setTimeout(() => sfx(rand(1800, 2600), 0.25, 'sine', 0.025, rand(1500, 3000)), 200 + i * rand(150, 380));
  }
  // ---- football helpers -------------------------------------------------------------------------
  const dirOf = (t) => t === 0 ? 1 : -1;                          // team 0 attacks +x (to the right on screen), team 1 attacks -x
  const oppGoalX = (t) => FC.x + dirOf(t) * FW, ownGoalX = (t) => FC.x - dirOf(t) * FW;
  const fdist = (e) => Math.hypot(ball.pos.x - e.pos.x, ball.pos.z - e.pos.z);
  const outOf = (t) => squad.filter(o => o.team === t && o.role === 'out');
  function kickBall(e, dx, dz, sp, lift) {
    const l = Math.hypot(dx, dz) || 1; ball.vel.set(dx / l * sp, lift, dz / l * sp); owner = null; e.noTouch = 0.45; e.holdT = 0; e.act = {m:sp > 13 || lift > 3 ? 'kick' : 'pass', t:0, d:sp > 13 || lift > 3 ? 0.5 : 0.4};
    e.h = Math.atan2(dx, dz); sfx(sp > 12 ? 150 : 210, 0.08, 'triangle', 0.07);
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
    kickBall(e, tx - e.pos.x, tz - e.pos.z, sp, vy); e.act = {m:'kick', t:0, d:0.5};
    ev('shot' + e.team);
  }
  const pressure = (e) => Math.min(...squad.filter(o => o.team !== e.team && o.role === 'out').map(o => Math.hypot(o.pos.x - e.pos.x, o.pos.z - e.pos.z)));
  const stick = () => { const mv = readMove(); return {x:mv.ix, z:-mv.iz, l:mv.l}; }; // the camera looks from the stand: screen right = +x, screen up = -z
  function pickMate(e) { // the nearest team-mate in the direction the stick points (or the player faces); the cone widens if nobody is there
    const st = stick(), dx = st.l > 0.3 ? st.x / st.l : Math.sin(e.h), dz = st.l > 0.3 ? st.z / st.l : Math.cos(e.h);
    for (const cmin of [0.55, 0.2, -0.3]) { let best = null, bs = 1e9;
      outOf(e.team).forEach(m => { if (m === e) return; const vx = m.pos.x - e.pos.x, vz = m.pos.z - e.pos.z, d = Math.hypot(vx, vz) || 1, c = (vx * dx + vz * dz) / d; if (c < cmin) return; const sc = d * (1.6 - c); if (sc < bs) { bs = sc; best = m; } });
      if (best) return best; }
    return null;
  }
  function switchPlayer() { const c = outOf(0).filter(o => o !== ctl).sort((a, b) => fdist(a) - fdist(b))[0]; if (c) { ctl = c; sfx(900, 0.05, 'sine', 0.04); } }
  function tackle(e, slide) {
    if (e.down > 0 || e.slide > 0) return;
    if (slide) { e.slide = 0.42; const st = stick(); if (st.l > 0.3) e.h = Math.atan2(st.x, st.z); sfx(160, 0.18, 'sawtooth', 0.04); return; }
    if (owner && owner.team !== e.team && owner.role === 'out' && fdist(e) < 1.45) { e.noTouch = 0; if (Math.random() < 0.62) { const prev = owner; owner = null; prev.noTouch = 0.7; prev.stun = 0.25; ball.vel.set((e.pos.x - prev.pos.x) * 2.5, 0.2, (e.pos.z - prev.pos.z) * 2.5); ev('tackle0'); sfx(100, 0.12, 'square', 0.05); } else e.noTouch = 0.35; }
  }
  P.onDialogClose = () => { if (match && match.pause) { match.pause = false; toast('📺 ' + T('ba.var'), 2.5); resetBall(); } };
  P.action = (a) => {
    if (!match) return a === 'fire';
    if (match.pause || match.freeze > 0) return true;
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
  P.prompt = () => (!match && E.count >= P.need) ? {text:'⚽ ' + T('ba.enterPitch'), x:0, y:3, z:FC.z + FD + 1} : null;
  P._dbg = () => ({st:match && match.st, match, ctl, owner, ball, goals, them, squad, startMatch, tackle, keeper, ourGK, setOwner:(o) => { owner = o; }});
  P.drivePlayer = () => !!match;                                   // during the match the phase moves every player, the hero included
  P.camera = (dt) => { // TV camera high in the stand, panning with the ball
    if (!match || (E.state !== 'play' && E.state !== 'dialog')) return false;
    camX += (clamp(ball.pos.x * 0.85, FC.x - FW + 6.5, FC.x + FW - 6.5) - camX) * Math.min(1, dt * 3);
    camera.position.lerp(tmpV.set(camX, 12, FC.z + FD + 10.5), 1 - Math.exp(-dt * 6)); camera.lookAt(camX, 0, FC.z - 0.4);
    if (camera.fov !== 43) { camera.fov = 43; camera.updateProjectionMatrix(); } return true;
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
    const st = stick(), run = keys.ShiftLeft || keys.ShiftRight || GP.connected && (navigator.getGamepads()[0] || {buttons:[]}).buttons[5] && navigator.getGamepads()[0].buttons[5].pressed, sp = (run ? 6.6 : 4.9) * (owner === e ? 0.9 : 1) * (charge ? 0.45 : 1);
    if (e.slide > 0) { e.slide -= dt; e.pos.x += Math.sin(e.h) * 9.5 * dt; e.pos.z += Math.cos(e.h) * 9.5 * dt; e.speed = 0; e.vel.set(0, 0, 0);
      if (ball.pos.y < 0.8 && fdist(e) < 1.15 && (!owner || owner.team !== e.team)) { if (owner) { owner.noTouch = 0.8; owner.stun = 0.5; } owner = null; ball.vel.set(Math.sin(e.h) * 7, 0.6, Math.cos(e.h) * 7); ev('tackle0'); sfx(100, 0.12, 'square', 0.05); }
      if (e.slide <= 0) e.down = 0.55; return; }
    if (e.down > 0) { e.down -= dt; e.speed = 0; e.vel.set(0, 0, 0); return; }
    const vx = st.x * sp, vz = st.z * sp, k = Math.min(1, dt * 9); e.vel.x += (vx - e.vel.x) * k; e.vel.z += (vz - e.vel.z) * k; e.pos.x += e.vel.x * dt; e.pos.z += e.vel.z * dt; e.speed = Math.hypot(e.vel.x, e.vel.z);
    if (st.l > 0.2) e.h = turnTo(e.h, Math.atan2(st.x, st.z), dt * 12);
    e.pos.x = clamp(e.pos.x, FC.x - FW + 0.4, FC.x + FW - 0.4); e.pos.z = clamp(e.pos.z, FC.z - FD + 0.4, FC.z + FD - 0.4);
  }
  function outfieldAI(e, dt, diff) {
    const sp = (e.team === 1 ? 4.5 * diff : 4.7) * (owner === e ? 0.84 : 1), dir = dirOf(e.team), mine = outOf(e.team);
    if (e.stun > 0) { e.stun -= dt; moveTo(e, e.pos.x, e.pos.z, 0, dt); return; }
    if (owner === e) { // ---- on the ball: shoot, pass or dribble
      e.think -= dt;
      const gx = oppGoalX(e.team), dGoal = Math.hypot(gx - e.pos.x, FC.z - e.pos.z), pr = pressure(e);
      if (e.think <= 0) { e.think = rand(0.2, 0.36);
        if (dGoal < 10.5 && Math.abs(e.pos.z - FC.z) < 6.5 && Math.random() < 0.7) { shoot(e, rand(14.5, 18)); return; }
        const opts = mine.filter(m => m !== e && Math.hypot(m.pos.x - e.pos.x, m.pos.z - e.pos.z) > 2.5 && pressure(m) > 1.7 && laneClear(e, m.pos.x, m.pos.z, e.team)).sort((a, b) => (a.pos.x - b.pos.x) * -dir);
        const m = opts[0]; if (m) { const mGoal = Math.hypot(gx - m.pos.x, FC.z - m.pos.z); if ((pr < 2.4 && Math.random() < 0.75) || (mGoal < dGoal - 2 && Math.random() < 0.45) || Math.random() < 0.1) { passTo(e, m, mGoal < dGoal - 4 && Math.random() < 0.4 ? 'through' : 'ground'); return; } }
      }
      let tz = FC.z + (e.pos.z - FC.z) * 0.6; const def = squad.filter(o => o.team !== e.team && o.role === 'out').sort((a, b) => Math.hypot(a.pos.x - e.pos.x, a.pos.z - e.pos.z) - Math.hypot(b.pos.x - e.pos.x, b.pos.z - e.pos.z))[0];
      if (def && Math.hypot(def.pos.x - e.pos.x, def.pos.z - e.pos.z) < 3 && (def.pos.x - e.pos.x) * dir > 0) tz = e.pos.z + (e.pos.z >= def.pos.z ? 3 : -3);
      moveTo(e, e.pos.x + dir * 4, tz, sp, dt); return;
    }
    if (e.runT > 0) { e.runT -= dt; moveTo(e, e.runX, e.runZ, sp * 1.12, dt); return; } // running on to a through ball
    const ourBall = owner ? owner.team === e.team : false, loose = !owner;
    const presser = mine.filter(o => o !== ctl || e.team === 1).sort((a, b) => fdist(a) - fdist(b))[0] === e;
    if (presser && (!ourBall)) { moveTo(e, ball.pos.x + ball.vel.x * 0.3, ball.pos.z + ball.vel.z * 0.3, sp * (e.team === 0 ? 0.92 : 1), dt); return; } // press the carrier / chase the loose ball
    // formation: the block slides with the ball, pushes up in possession and drops when defending
    const hx = (e.home.x - FC.x) * (e.team ? 1 : 1), shift = (ball.pos.x - FC.x) * 0.55 + (ourBall ? dir * 3.2 : loose ? 0 : -dir * 2.2);
    moveTo(e, FC.x + hx + shift, FC.z + (e.home.z - FC.z) * (ourBall ? 1.25 : 0.85) + (ball.pos.z - FC.z) * 0.3, sp * 0.88, dt);
  }
  function keeperAI(g, dt, diff) {
    const dir = dirOf(g.team), lineX = ownGoalX(g.team) + dir * 0.7;
    const gsp = g.team === 1 ? (E.diff === 'hard' ? 5 : E.diff === 'easy' ? 3.4 : 4.2) : 4.4;
    if (owner === g) { // holding the ball in both hands, steps out, then throws it overarm (or rolls it) to the nearest free team-mate
      g.holdT -= dt; ball.vel.set(0, 0, 0);
      const a = g.act && g.act.m === 'gkThrow' ? g.act : null;
      if (!a) { moveTo(g, lineX + dir * 1.6, g.pos.z + (FC.z - g.pos.z) * 0.3, 1.4, dt); handBall(g, 1.05, 0.38); }
      if (!a && g.holdT <= 0) { // choose the receiver: free, nearest, ahead of the keeper
        const cand = outOf(g.team).map(m => ({m, d:Math.hypot(m.pos.x - g.pos.x, m.pos.z - g.pos.z), pr:pressure(m)})).filter(o => (o.m.pos.x - g.pos.x) * dir > 1.5);
        const t = (cand.filter(o => o.pr > 2.2).sort((a, b) => a.d - b.d)[0] || cand.sort((a, b) => b.pr - a.pr)[0] || {m:outOf(g.team)[0]}).m;
        g.throwTo = t; g.act = {m:'gkThrow', t:0, d:0.8}; g.h = Math.atan2(t.pos.x - g.pos.x, t.pos.z - g.pos.z); }
      if (a) { const t = g.throwTo, p = a.t / a.d; g.h = turnTo(g.h, Math.atan2(t.pos.x - g.pos.x, t.pos.z - g.pos.z), dt * 8); g.speed = 0; g.vel.set(0, 0, 0);
        if (p < 0.5) handBall(g, 1.05 + p * 2.0, 0.3 - p * 0.9, true); else { // release: aimed at the receiver's feet with a little lead
          const tx = t.pos.x + t.vel.x * 0.5, tz = t.pos.z + t.vel.z * 0.5, d = Math.hypot(tx - g.pos.x, tz - g.pos.z), roll = d < 7;
          const sp = roll ? clamp(d * 1.1 + 4, 7, 11) : clamp(d * 0.75 + 5, 8, 14), tt = d / sp, y0 = ball.pos.y, vy = roll ? 0.5 : clamp((0.4 - y0 + 7 * tt * tt) / tt, 0.5, 7);
          const act = g.act; kickBall(g, tx - g.pos.x, tz - g.pos.z, sp, vy); g.act = act; t.runT = 0; ev('pass' + g.team); sfx(260, 0.08, 'triangle', 0.05); } }
      return;
    }
    if (g.act && g.act.m === 'gkThrow') { g.speed = 0; return; }   // follow-through of the throw
    const toward = -ball.vel.x * dir; // >0 when the ball travels towards this goal
    let tz = clamp(ball.pos.z, FC.z - GH + 0.3, FC.z + GH - 0.3), tx = lineX, sp = gsp;
    if (toward > 4 && (ball.pos.x - lineX) * dir > 0) { const t = (lineX - ball.pos.x) / ball.vel.x; tz = clamp(ball.pos.z + ball.vel.z * t, FC.z - GH - 0.4, FC.z + GH + 0.4); sp = gsp * 1.45;
      const tc = t, yc = ball.pos.y + ball.vel.y * tc - 7 * tc * tc;   // height when it reaches the keeper's line
      if (!g.act && tc < 0.5 && yc > 1.35 && yc < 2.7 && Math.abs(tz - g.pos.z) < 1.3) g.act = {m:'gkJump', t:0, d:0.75};   // high shot: leap and take it above the head
      else if (!g.act && Math.abs(tz - g.pos.z) > 0.9 && Math.abs(ball.pos.x - lineX) < 5.5) { const lx = -(tz - g.pos.z) * Math.sin(g.h); g.act = {m:'dive', t:0, d:1.0, side:lx < 0 ? 1 : -1}; } } // shot incoming: go where it will cross the line
    else if (!owner && Math.abs(ball.pos.x - lineX) < 4.5 && Math.abs(ball.pos.z - FC.z) < GH + 1.5 && ball.vel.length() < 7) { tx = ball.pos.x; tz = ball.pos.z; } // come out and claim it
    tx = dir > 0 ? clamp(tx, lineX - 0.3, lineX + 4.5) : clamp(tx, lineX - 4.5, lineX + 0.3);
    moveTo(g, tx, tz, sp, dt); g.h = turnTo(g.h, dir > 0 ? Math.PI / 2 : -Math.PI / 2, dt * 6);
    const jumping = g.act && g.act.m === 'gkJump', reachY = 2.25 + (jumping ? 0.65 * Math.sin(clamp(g.act.t / g.act.d, 0, 1) * Math.PI) : 0);
    if (g.noTouch <= 0 && (!owner || owner.role !== 'gk') && Math.hypot(ball.pos.x - g.pos.x, ball.pos.z - g.pos.z) < (sp > gsp ? 1.05 : 0.85) && ball.pos.y < reachY) { // save: catch slow shots, parry hard ones
      const v = ball.vel.length();
      if (!jumping) { const lx = (ball.pos.x - g.pos.x) * Math.cos(g.h) - (ball.pos.z - g.pos.z) * Math.sin(g.h); g.act = Math.abs(lx) > 0.45 ? {m:'dive', t:0, d:1.0, side:lx < 0 ? 1 : -1} : {m:'gkCatch', t:0, d:0.5}; }
      ev('save' + g.team); if (v < 13 || Math.random() < 0.35) { owner = g; g.holdT = 1.1; } else { ball.vel.set(dir * Math.abs(ball.vel.x) * 0.45, 2.5, ball.vel.z * 0.3 + rand(-5, 5)); g.noTouch = 0.4; }
      if (v > 9) { toast('🧤', 0.6); sfx(120, 0.1, 'sine', 0.06); }
    }
  }
  const _hb = new THREE.Vector3(), _hb2 = new THREE.Vector3();
  function handBall(g, y, fwd, one) { // the ball sits between the keeper's gloves (from the real hand positions once the rig has been posed)
    if (g.c.wrists) { g.c.wrists[0].getWorldPosition(_hb); if (!one) { g.c.wrists[1].getWorldPosition(_hb2); _hb.add(_hb2).multiplyScalar(0.5); } if (_hb.y > 0.4) { ball.pos.set(_hb.x + Math.sin(g.h) * 0.12, _hb.y, _hb.z + Math.cos(g.h) * 0.12); return; } }
    ball.pos.set(g.pos.x + Math.sin(g.h) * fwd, y, g.pos.z + Math.cos(g.h) * fwd);
  }
  function hud() { // score bar, radar at the bottom, power bar and control hints
    if (!hudEl) { hudEl = document.createElement('div'); hudEl.id = 'pes'; hudEl.innerHTML = '<div id="pesBar"></div><div id="pesPow"><i></i></div><canvas id="pesRadar" width="200" height="124"></canvas><div id="pesHint"></div>'; document.body.appendChild(hudEl);
      const st = document.createElement('style'); st.textContent = '#pes{position:fixed;inset:0;pointer-events:none;z-index:5;font-family:Oswald,Arial,sans-serif;color:#fff}#pesBar{position:absolute;left:12px;top:78px;background:rgba(10,14,20,.78);border-left:4px solid #4ad07a;padding:5px 12px;font-weight:700;font-size:15px;letter-spacing:.5px}#pesBar b{color:#ffd84a;font-size:19px;margin:0 6px}#pesRadar{position:absolute;left:50%;bottom:calc(34px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:200px;height:124px;opacity:.9}#pesPow{position:absolute;left:50%;bottom:calc(166px + env(safe-area-inset-bottom,0px));width:150px;height:9px;margin-left:-75px;background:rgba(10,14,20,.7);border:1px solid rgba(255,255,255,.6);border-radius:5px;display:none}#pesPow i{display:block;height:100%;width:0;border-radius:4px;background:linear-gradient(90deg,#3ad1ff,#ffd400 62%,#ff4030)}#pesHint{position:absolute;left:50%;top:112px;transform:translateX(-50%);background:rgba(10,14,20,.72);padding:6px 12px;border-radius:6px;font-size:13px;white-space:nowrap;max-width:94vw;overflow:hidden;text-overflow:ellipsis}@media(max-width:700px){#pesRadar{width:140px;height:87px;left:12px;transform:none;bottom:auto;top:112px}#pesHint{top:auto;bottom:8px;font-size:11px}}'; document.head.appendChild(st); }
    hudEl.style.display = match && E.state === 'play' ? '' : 'none'; if (!match) return;
    const mm2 = Math.floor(Math.max(0, E.timeLeft) / 60), ss = String(Math.floor(Math.max(0, E.timeLeft) % 60)).padStart(2, '0'), bar = 'LA ESPERANZA <b>' + (goals || 0) + ' – ' + (them || 0) + '</b> MOTOSSERRA FC · ' + mm2 + ':' + ss; const be = hudEl.firstChild; if (be._t !== bar) { be._t = bar; be.innerHTML = bar; }
    const pw = hudEl.children[1]; pw.style.display = charge ? 'block' : 'none'; if (charge) pw.firstChild.style.width = Math.round(clamp(charge.t / 0.85, 0, 1) * 100) + '%';
    const hint = hudEl.children[3]; if (match.hint > 0) { const t = T(GP.connected ? 'ba.ctlPad' : isTouch ? 'ba.ctlTouch' : 'ba.ctlKb'); if (hint._t !== t) { hint._t = t; hint.textContent = t; } hint.style.display = ''; } else hint.style.display = 'none';
    const g = hudEl.children[2].getContext('2d'), W = 200, Hh = 124, mx = x => 8 + (x - (FC.x - FW)) / (FW * 2) * (W - 16), mz = z => 8 + (z - (FC.z - FD)) / (FD * 2) * (Hh - 16);
    g.clearRect(0, 0, W, Hh); g.fillStyle = 'rgba(20,70,36,.78)'; g.fillRect(4, 4, W - 8, Hh - 8); g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 1.2; g.strokeRect(8, 8, W - 16, Hh - 16); g.beginPath(); g.moveTo(W / 2, 8); g.lineTo(W / 2, Hh - 8); g.stroke(); g.beginPath(); g.arc(W / 2, Hh / 2, 13, 0, 7); g.stroke(); for (const s of [0, 1]) g.strokeRect(s ? W - 8 - 22 : 8, Hh / 2 - 24, 22, 48);
    squad.forEach(e => { g.fillStyle = e.team ? '#ff4a4a' : (e.role === 'gk' ? '#ffa040' : '#4ad07a'); g.beginPath(); g.arc(mx(e.pos.x), mz(e.pos.z), e === ctl ? 4.6 : 3.4, 0, 7); g.fill(); if (e === ctl) { g.strokeStyle = '#ffd400'; g.lineWidth = 2; g.stroke(); } });
    g.fillStyle = '#fff'; g.beginPath(); g.arc(mx(ball.pos.x), mz(ball.pos.z), 2.6, 0, 7); g.fill();
  }
  function matchStep(dt) {
    const diff = E.diff === 'hard' ? 1.15 : E.diff === 'easy' ? 0.78 : 1;
    match.t += dt; if (match.hint > 0) match.hint -= dt;
    squad.forEach(e => { if (e.noTouch > 0) e.noTouch -= dt; });
    if (match.goal) { const G = match.goal; G.t += dt; owner = null; netStep(G, dt);
      squad.forEach(e => { const a = e.act; if (a) { a.t += dt; if (a.t >= a.d) e.act = null; } e.speed = 0; e.c.ap = a ? a.t / a.d : 0; const r = e.c.root; r.position.set(e.pos.x, e.jy || 0, e.pos.z); e.jy = Math.max(0, (e.jy || 0) - dt * 3); r.rotation.set(0, e.h, 0);
        animChar(e.c, dt, 0, a ? a.m : (e.team === (G.us ? 0 : 1) ? 'cheer' : e.role === 'gk' ? 'idle' : 'idle')); });
      if (G.us && G.t > 0.4 && Math.random() < dt * 3) fireworks();
      if (G.t > 2.2) { match.goal = null; scored(G.us); } return; }
    const frozen = match.freeze > 0; if (frozen) match.freeze -= dt;
    if (!frozen) { // every player moves: the controlled one by the stick, the others by the AI
      if (owner && owner.team === 0 && owner.role === 'out' && owner !== ctl && !charge) ctl = owner; // the cursor follows the ball inside our team
      outOf(0).forEach(e => { if (e === ctl) human(e, dt); else outfieldAI(e, dt, diff); }); rivals.forEach(r => outfieldAI(r, dt, diff)); keeperAI(ourGK, dt, diff); keeperAI(keeper, dt, diff);
    } else squad.forEach(e => { e.speed = 0; });
    for (let i = 0; i < squad.length; i++) for (let j = i + 1; j < squad.length; j++) pushOut(squad[j].pos, squad[i].pos, 0.65);
    // power shot: the bar fills while the button is held, the stick chooses the corner
    if (charge) { const held = keys.KeyE || keys.KeyR || GP.x || GP.rt; if (owner !== ctl) charge = null; else { if (held) { charge.tap = false; charge.t += dt; }
        if (!held || charge.t >= 0.95) { const st = stick(), pw = charge.tap ? 0.55 : clamp(charge.t / 0.85, 0.12, 1.12); shoot(ctl, pw, st.l > 0.3 && Math.abs(st.z) > 0.35 ? Math.sign(st.z) : undefined); charge = null; } } }
    // possession
    if (owner && owner.role === 'out' && fdist(owner) > 1.15) owner = null;
    if (!owner && ball.pos.y < 0.7) {
      const v = Math.hypot(ball.vel.x, ball.vel.z); let best = null, bd = 9;
      squad.forEach(e => { if (e.role !== 'out' || e.noTouch > 0 || e.down > 0) return; const d = fdist(e); if (d < (e === ctl ? 0.8 : 0.65) && d < bd) { bd = d; best = e; } });
      if (best) { if (v < 12 || best === ctl || Math.random() < 0.25) { owner = best; best.runT = 0; if (!best.act) best.act = {m:'receive', t:0, d:0.34}; } else { ball.vel.x *= -0.35; ball.vel.z = ball.vel.z * 0.4 + rand(-3, 3); best.noTouch = 0.25; } } // too hot to control: it bounces off
    }
    // AI tackles: a defender who stays on the carrier pokes the ball away
    if (owner && owner.role === 'out') squad.forEach(e => {
      if (!owner || e.team === owner.team || e.role !== 'out' || e.noTouch > 0 || e === ctl) return;
      if (fdist(e) < 0.85) { e.tackleT += dt; const rate = e.team === 1 ? 1.25 * diff : 1.5;
        if (e.tackleT > 0.25 && Math.random() < rate * dt) { const d = dirOf(e.team), prev = owner; owner = null; prev.noTouch = 0.6; e.tackleT = 0; ev('tackle' + e.team); ball.vel.set(d * rand(3, 5), 0.3, rand(-2, 2)); sfx(100, 0.12, 'square', 0.05); if (prev === ctl) toast('🦵', 0.6); } }
      else e.tackleT = 0;
    });
    if (owner && owner.role === 'gk' && !(owner.act && owner.act.m === 'gkThrow')) handBall(owner, 1.05, 0.38);
    // the ball follows its carrier
    if (owner && owner.role === 'out') { ball.vel.set(owner.vel.x, 0, owner.vel.z); ball.pos.set(clamp(owner.pos.x + Math.sin(owner.h) * 0.58, FC.x - FW + 0.25, FC.x + FW - 0.25), 0.22, clamp(owner.pos.z + Math.cos(owner.h) * 0.58, FC.z - FD + 0.25, FC.z + FD - 0.25)); }
    if (!owner) { // ball physics
      ball.vel.y -= 14 * dt; ball.pos.addScaledVector(ball.vel, dt);
      if (ball.pos.y < 0.22) { ball.pos.y = 0.22; if (ball.vel.y < -1.5) ball.vel.y *= -0.45; else ball.vel.y = 0; ball.vel.x *= 1 - dt * 0.9; ball.vel.z *= 1 - dt * 0.9; }
    }
    const inGoalMouth = Math.abs(ball.pos.z - FC.z) < GH - 0.12 && ball.pos.y < 1.9;
    // posts and crossbar: the ball rings off the woodwork
    for (const sx of [-1, 1]) { const gx = FC.x + sx * FW; if (Math.abs(ball.pos.x - gx) < 0.3) { for (const pz of [-GH, GH]) { const dz = ball.pos.z - (FC.z + pz); if (Math.abs(dz) < 0.28 && ball.pos.y < 2.05) { ball.vel.z = Math.abs(ball.vel.z) * Math.sign(dz || 1) * 0.6 + Math.sign(dz || 1) * 1.5; ball.vel.x *= -0.5; post(); } }
        if (Math.abs(ball.pos.y - 2.0) < 0.26 && Math.abs(ball.pos.z - FC.z) < GH && ball.vel.x * sx > 0) { ball.vel.y = (ball.pos.y > 2 ? 1 : -1) * Math.abs(ball.vel.y) * 0.5 + (ball.pos.y > 2 ? 2 : -1); ball.vel.x *= -0.4; post(); } } }
    if (!match.goal) {
      if (ball.pos.x > FC.x + FW) { if (inGoalMouth) { goalIn(true); } else { ball.pos.x = FC.x + FW; ball.vel.x *= -0.6; } }
      else if (ball.pos.x < FC.x - FW) { if (inGoalMouth) { goalIn(false); } else { ball.pos.x = FC.x - FW; ball.vel.x *= -0.6; } } }
    if (Math.abs(ball.pos.z - FC.z) > FD) { ball.pos.z = FC.z + Math.sign(ball.pos.z - FC.z) * FD; ball.vel.z *= -0.6; }
    ball.m.position.copy(ball.pos); const bv = owner ? owner.vel : ball.vel; ball.m.rotation.x += bv.z * dt * 4; ball.m.rotation.z -= bv.x * dt * 4;
    // animation (the hero is animated here too, because the phase drives her during the match)
    squad.forEach(e => { const r = e.c.root, a = e.act; if (a) { a.t += dt; if (a.t >= a.d) e.act = null; }
      let mode = 'walk', off = 0; e.c.ap = a ? a.t / a.d : 0; e.c.side = a && a.side || 1;
      if (e.slide > 0) { mode = 'slide'; e.act = null; } else if (e.down > 0) { mode = 'getup'; e.c.ap = 1 - e.down / 0.55; }
      else if (a) { mode = a.m; if (a.m === 'dive') off = a.side * 1.05 * Math.min(1, e.c.ap * 2.2); }
      else if (e.role === 'gk') mode = owner === e ? 'gkHold' : Math.abs(ball.pos.x - e.pos.x) < FW ? 'gkReady' : 'walk';
      const jy = a && a.m === 'gkJump' ? Math.sin(clamp(e.c.ap, 0, 1) * Math.PI) * 0.6 : 0; e.jy = jy;
      r.position.set(e.pos.x - Math.cos(e.h) * off, jy, e.pos.z + Math.sin(e.h) * off); r.rotation.order = 'YXZ'; r.rotation.set(0, e.h, 0);
      animChar(e.c, dt, frozen || mode === 'slide' || mode === 'dive' || mode === 'getup' ? 0 : e.speed, mode); });
    cursor.position.set(ctl.pos.x, 0, ctl.pos.z); cursor.children[0].position.y = 2.25 + Math.sin(E.time * 6) * 0.08;
  }
  P.update = (dt) => {
    const pp = E.player.pos;
    shops.forEach(s => { if (s.opening && s.open < 1) { s.open = Math.min(1, s.open + dt * 0.8); s.shutter.position.y = 1.5 + s.open * 2.6; s.shutter.scale.y = 1 - s.open * 0.9; s.inside.material.emissiveIntensity = s.open * 0.55; } });
    if (!match) {
      if (E.count >= P.need) { E.place(clubEl, 0, 6, FC.z + FD + 1); if (Math.abs(pp.x) < 3 && Math.abs(pp.z - (FC.z + FD + 1)) < 2.5) startMatch(); }
      M.I = 0.3 + Math.min(1, E.count / P.need) * 0.4;
      return;
    }
    clubEl.style.display = 'none'; M.I = 0.75 + goals * 0.08;
    if (match.pause) return;
    matchStep(dt);
  };
  P.always = (dt) => { if (match || hudEl) hud(); if (cursor && E.state !== 'play') cursor.visible = false; else if (cursor && match) cursor.visible = true; if (squad && !match && E.state !== 'outro') squad.forEach(e => { if (!e.isHero) { e.c.root.rotation.y = e.h; animChar(e.c, dt, 0, 'idle'); } }); if (crowd) crowd.forEach(p => { if (p.hop > 0) p.hop -= dt; animChar(p.c, dt, 0, p.hop > 0 ? 'cheer' : p.flag ? 'flag' : 'idle'); }); };
  P.counters = () => match ? [['🤝 ' + T('ba.counter'), Math.min(E.count, P.need), P.need], ['⚽ ' + T('ba.counterB'), goals || 0, NEED2]] : [['🤝 ' + T('ba.counter'), Math.min(E.count, P.need), P.need]];   // the 3-goal objective appears once the team is on the pitch
  P.onTimeUp = () => { if (match && goals > them) { toast('⏱ ' + goals + ' × ' + them, 2.5); jingle(); E.timeLeft = 0.01; E.complete(); return true; } return false; }; // full time with the lead = victory
  P.goal = () => match ? fmt(T('ba.goalMatch'), {n:goals, need:NEED2}) + ' · ' + goals + ' × ' + them + (goals > them ? ' ✔' : '') : (E.count >= P.need ? T('ba.toClub') : fmt(T('ba.goalStreet'), {n:E.count, need:P.need}));
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 30, 12, 30 + Math.cos(t * 0.06) * 10); camera.lookAt(0, 4, 0); };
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
    for (let i = 0; i < 24; i++) { const o = outfit(pick(['crowd', 'shopkeeper', 'grandma', 'uni'])); if (Math.random() < 0.6) o.flag = 'ar'; const c = makeChar(o); c.root.position.set(rand(-14, 14), 0, FC.z + FD + 8 + rand(0, 6)); c.root.rotation.y = Math.PI; scene.add(c.root); crowd.push({c, flag:!!o.flag, hop:99}); }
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
