'use strict';
/* =====================================================================
   La Boca street furniture and boats, built from real members with the
   port kit (js/baport.js) and instanced: the cast-iron farola, the plaza
   bench, the mooring bollard, the river lighters, the feria stalls and
   the iron bandstand of the hill park. Each add*() collects positions;
   flush() builds them all.
   ===================================================================== */
const BAP = (() => {
  const B = BAPORT, V = B.V, R = (a, b) => a + Math.random() * (b - a), cache = {}, once = (k, f) => cache[k] || (cache[k] = f());

  // ---------------------------------------------------------------- textures
  const castT = () => once('cast', () => B.tx(B.cv(128, 128, (g, w, h) => { g.fillStyle = '#e8ece8'; g.fillRect(0, 0, w, h); B.speck(g, 0, 0, w, h, 700, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.1)', 'rgba(110,70,40,.12)'], [1, 3]); B.streaks(g, 0, 0, w, h, 10, 'rgba(90,60,40,.2)'); })));
  const slatT = () => once('slat', () => B.tx(B.cv(256, 64, (g, w, h) => { g.fillStyle = '#9a6a3e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '60,35,15' : '230,190,140'},${R(0.03, 0.12).toFixed(3)})`; g.fillRect(0, y, w, 1); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(60,35,15,.25)'; g.lineWidth = 1; g.beginPath(); const y = R(8, 56); g.ellipse(R(20, 236), y, R(8, 20), R(2, 5), 0, 0, 7); g.stroke(); } B.speck(g, 0, 0, w, h, 200, ['rgba(40,25,10,.15)'], [1, 2]); })));
  const cabinT = () => once('cabin', () => B.tx(B.cv(256, 128, (g, w, h) => { g.fillStyle = '#f2f0ea'; g.fillRect(0, 0, w, h); for (let x = 14; x < w - 20; x += 58) { g.fillStyle = '#5a5e62'; g.fillRect(x - 2, 18, 44, 40); g.fillStyle = '#22303a'; g.fillRect(x, 20, 40, 36); g.fillStyle = 'rgba(200,225,245,.3)'; g.fillRect(x + 2, 22, 12, 32); }
    g.fillStyle = '#1d5fb0'; g.fillRect(0, h - 16, w, 6); B.streaks(g, 0, 58, w, 60, 18, 'rgba(110,70,40,.18)'); B.speck(g, 0, 0, w, h, 200, ['rgba(0,0,0,.05)'], [1, 3]); })));
  const awningT = (col) => once('awn' + col, () => B.tx(B.cv(128, 64, (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = col; g.fillRect(x, 0, 16, h); g.fillStyle = '#f6f2e8'; g.fillRect(x + 16, 0, 16, h); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 15, 0, 2, h); } B.speck(g, 0, 0, w, h, 200, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.05)'], [1, 2]); })));
  const valT = (col) => once('val' + col, () => B.tx(B.cv(128, 32, (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#f6f2e8' : col; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 32, 0); g.lineTo(x + 32, 14); g.arc(x + 16, 14, 16, 0, Math.PI); g.closePath(); g.fill(); } })));
  const clothT = () => once('cloth', () => B.tx(B.cv(64, 64, (g, w, h) => { g.fillStyle = '#f4f0e6'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(200,32,58,.75)'; for (let k = 0; k < 4; k++) { g.fillRect(k * 16, 0, 8, h); g.fillRect(0, k * 16, w, 8); } })));
  const crateT = () => once('crate', () => B.tx(B.cv(64, 64, (g, w, h) => { g.fillStyle = '#b8925e'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(60,35,15,.55)'; g.fillRect(0, y + 12, w, 4); g.fillStyle = 'rgba(255,230,180,.15)'; g.fillRect(0, y, w, 2); } g.fillStyle = 'rgba(60,35,15,.4)'; g.fillRect(0, 0, 4, h); g.fillRect(w - 4, 0, 4, h); B.speck(g, 0, 0, w, h, 80, ['rgba(60,35,15,.2)'], [1, 2]); })));
  const grassT = () => once('grass', () => { const c = B.cv(256, 256, (g, w, h) => { g.fillStyle = '#5d8a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h, r = R(18, 60), gr = g.createRadialGradient(x, y, 0, x, y, r); const c = pick(['rgba(140,160,70,.25)', 'rgba(40,80,30,.25)', 'rgba(120,140,60,.2)']); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) g.fillRect(x - r + ox, y - r + oy, r * 2, r * 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = pick(['rgba(30,60,20,.35)', 'rgba(150,190,90,.3)', 'rgba(90,130,50,.3)', 'rgba(200,210,120,.15)']); g.fillRect(Math.random() * w, Math.random() * h, 1, R(2, 4)); } for (let i = 0; i < 60; i++) { g.fillStyle = pick(['#f4f0e0', '#f2d040']); g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }); return {map:B.tx(c), normal:B.nrm(c, 2)}; });
  const graniteT = () => once('gran', () => { const c = B.cv(256, 256, (g, w, h) => { g.fillStyle = '#a6a29a'; g.fillRect(0, 0, w, h); B.speck(g, 0, 0, w, h, 9000, ['rgba(40,40,40,.25)', 'rgba(255,255,255,.25)', 'rgba(150,110,90,.2)'], [1, 2]); for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(50,48,44,.6)'; g.fillRect(0, y, w, 2); for (let x = (y / 64 % 2) * 64; x < w; x += 128) g.fillRect(x, y, 2, 64); } }); return {map:B.tx(c), normal:B.nrm(c, 1.4)}; });
  const pick = (a) => a[Math.random() * a.length | 0];
  const marbT = () => once('marb', () => B.tx(B.cv(128, 128, (g, w, h) => { g.fillStyle = '#eeebe4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.strokeStyle = `rgba(120,115,110,${R(0.06, 0.18).toFixed(2)})`; g.lineWidth = R(0.5, 1.5); g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += R(-10, 10); y += R(6, 14); g.lineTo(x, y); } g.stroke(); } })));
  const drapeT = () => once('drape', () => B.tx(B.cv(128, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const k = 0.65 + 0.35 * Math.cos(x / w * Math.PI * 16); g.fillStyle = `rgb(${130 * k | 0},${22 * k | 0},${30 * k | 0})`; g.fillRect(x, 0, 1, h); } g.fillStyle = '#d8a840'; g.fillRect(0, 0, w, 5); for (let x = 0; x < w; x += 4) g.fillRect(x, h - 8, 2, 8); })));
  const concT = () => once('conc', () => { const c = B.cv(128, 128, (g, w, h) => { g.fillStyle = '#b8b4aa'; g.fillRect(0, 0, w, h); B.speck(g, 0, 0, w, h, 2500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.08)'], [1, 3]); B.streaks(g, 0, 0, w, h, 20, 'rgba(60,55,45,.18)'); }); return {map:B.tx(c), normal:B.nrm(c, 1.2)}; });

  const MAT = {};
  const M = (k) => MAT[k] || (MAT[k] = ({
    iron:() => stdMat({color:0x1f2b24, map:castT(), roughness:0.45, metalness:0.55}), gilt:() => stdMat({color:0xc8a040, roughness:0.35, metalness:0.8}),
    glow:() => stdMat({color:0xfff2c8, emissive:0xffd890, emissiveIntensity:0.7, roughness:0.2, transparent:true, opacity:0.92}),
    slat:() => stdMat({map:slatT(), roughness:0.7}), paint:() => stdMat({color:0xffffff, map:B.paintT(), roughness:0.5, metalness:0.15}),
    hullP:() => stdMat({color:0xffffff, map:B.paintT(), roughness:0.45, metalness:0.1, side:THREE.DoubleSide}), boot:() => stdMat({color:0x6a2a20, map:B.paintT(), roughness:0.6}), white:() => stdMat({color:0xf2f0ea, map:B.paintT(), roughness:0.5}),
    cabin:() => stdMat({map:cabinT(), roughness:0.5}), tar:() => stdMat({color:0x34383a, roughness:0.7}), rope:() => stdMat({color:0x2a2622, roughness:0.8}), hemp:() => stdMat({color:0xc8b48a, roughness:0.9}),
    tyre:() => stdMat({color:0x161616, roughness:0.85}), orange:() => stdMat({color:0xf06a1a, roughness:0.5}), tarp:() => stdMat({color:0x2f6a4a, roughness:0.85}), deck:() => BATEX.mat('planks', 1, 1),
    cloth:() => stdMat({map:clothT(), roughness:0.9}), crate:() => stdMat({map:crateT(), roughness:0.85}), wood:() => stdMat({color:0x6a4a30, map:B.paintT(), roughness:0.8}),
    fR:() => stdMat({color:0xc8201a, roughness:0.4}), fO:() => stdMat({color:0xe8801a, roughness:0.55}), fY:() => stdMat({color:0xf0c820, roughness:0.45}), fG:() => stdMat({color:0x6aa83a, roughness:0.5}), fP:() => stdMat({color:0x5a2a6a, roughness:0.35}),
    copper:() => stdMat({color:0x5a9a82, map:castT(), roughness:0.5, metalness:0.35, side:THREE.DoubleSide}), cream:() => stdMat({color:0xf2ead8, map:B.paintT(), roughness:0.6}),
    marb:() => stdMat({map:marbT(), roughness:0.3}), alu:() => stdMat({color:0xc8ccd0, roughness:0.3, metalness:0.75}), drape:() => stdMat({map:drapeT(), roughness:0.85}), bulb:() => stdMat({color:0xfff6d8, emissive:0xffe0a0, emissiveIntensity:0.9}),
    bent:() => stdMat({color:0x3a2416, map:B.paintT(), roughness:0.45}), conc:() => { const t = concT(); return stdMat({map:t.map, normalMap:t.normal, roughness:0.9}); }, seatG:() => stdMat({color:0x1d7a4a, map:B.paintT(), roughness:0.5}), seatW:() => stdMat({color:0xf2f2ee, map:B.paintT(), roughness:0.5}),
    granite:() => { const t = graniteT(); return stdMat({map:t.map, normalMap:t.normal, roughness:0.75}); }, grass:() => { const t = grassT(); return stdMat({map:t.map, normalMap:t.normal, normalScale:new THREE.Vector2(0.6, 0.6), roughness:0.95}); },
  })[k]());
  const place = (G, items, tinted) => B.place(G, items, tinted, M);
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);

  // ---------------------------------------------------------------- the pieces (built once, at the origin)
  const farolG = () => once('farolG', () => { const K = B.Kit();   // Buenos Aires cast-iron farola: octagonal plinth, fluted base, collars, a lantern of four glass panes under a hood with a finial
    K.geo('iron', lathe([[0, 0], [0.24, 0], [0.24, 0.12], [0.2, 0.16], [0.18, 0.5], [0.15, 0.62], [0.17, 0.72], [0.13, 0.82], [0.1, 0.95], [0.075, 1.1], [0, 1.1]], 8));
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; K.box('iron', Math.cos(a) * 0.185, 0.36, Math.sin(a) * 0.185, 0.03, 0.36, 0.03); }
    K.cyl('iron', 0, 2.5, 0, 0.065, 2.9, 12, 0.85); for (const y of [1.15, 2.2, 3.85]) K.geo('iron', lathe([[0, -0.06], [0.09, -0.06], [0.11, 0], [0.09, 0.06], [0, 0.06]], 12), 0, y, 0); K.geo('gilt', lathe([[0, -0.02], [0.1, -0.02], [0.1, 0.02], [0, 0.02]], 12), 0, 2.2, 0);
    K.geo('iron', lathe([[0, 3.92], [0.06, 3.92], [0.16, 4.02], [0.05, 4.06], [0, 4.06]], 12));
    K.geo('glow', lathe([[0.09, 4.06], [0.2, 4.28], [0.22, 4.56], [0.15, 4.62]], 4), 0, 0, 0, 0, Math.PI / 4);
    for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + Math.PI / 4; K.bar('iron', V(Math.cos(a) * 0.09, 4.06, Math.sin(a) * 0.09), V(Math.cos(a) * 0.2, 4.28, Math.sin(a) * 0.2), 0.025); K.bar('iron', V(Math.cos(a) * 0.2, 4.28, Math.sin(a) * 0.2), V(Math.cos(a) * 0.22, 4.56, Math.sin(a) * 0.22), 0.025); }
    K.geo('iron', lathe([[0, 4.56], [0.3, 4.56], [0.3, 4.6], [0.16, 4.76], [0.06, 4.84], [0, 4.86]], 4), 0, 0, 0, 0, Math.PI / 4); K.geo('gilt', new THREE.SphereGeometry(0.045, 10, 8), 0, 4.92, 0); K.cyl('gilt', 0, 4.86, 0, 0.02, 0.06, 8);
    return K.build(); });
  const benchG = () => once('benchG', () => { const K = B.Kit(), L = 1.7;   // plaza bench: two cast-iron side frames with scrolled arms, five seat slats and three back slats
    for (const x of [-L / 2 + 0.12, L / 2 - 0.12]) { K.bar('iron', V(x, 0, 0.24), V(x, 0.44, 0.2), 0.05, 0.07); K.bar('iron', V(x, 0, -0.26), V(x, 0.44, -0.16), 0.05, 0.07); K.bar('iron', V(x, 0.44, 0.24), V(x, 0.42, -0.2), 0.05, 0.06);
      K.bar('iron', V(x, 0.42, -0.2), V(x, 0.9, -0.32), 0.05, 0.06); K.bar('iron', V(x, 0.44, 0.22), V(x, 0.64, 0.22), 0.04); K.bar('iron', V(x, 0.64, 0.24), V(x, 0.66, -0.2), 0.05, 0.06); K.geo('iron', new THREE.TorusGeometry(0.05, 0.015, 6, 12), x, 0.6, 0.27, 0, Math.PI / 2);
      K.bar('iron', V(x, 0.06, 0.22), V(x, 0.06, -0.22), 0.04); }
    for (let k = 0; k < 5; k++) K.box('slat', 0, 0.465, 0.2 - k * 0.095, L, 0.035, 0.08);
    for (let k = 0; k < 3; k++) { const y = 0.58 + k * 0.11, z = -0.23 - k * 0.026; K.geo('slat', new THREE.BoxGeometry(L, 0.085, 0.03), 0, y, z, -0.24); }
    return K.build(); });
  const bollardG = () => once('bollG', () => { const K = B.Kit();   // cast-iron mooring bollard on its plate: a waisted body under a flared mushroom head
    K.box('iron', 0, 0.03, 0, 0.56, 0.06, 0.56); for (const [x, z] of [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]]) K.cyl('iron', x, 0.07, z, 0.035, 0.03, 8);
    K.geo('iron', lathe([[0, 0.06], [0.24, 0.06], [0.22, 0.12], [0.19, 0.3], [0.17, 0.46], [0.19, 0.52], [0.3, 0.6], [0.31, 0.66], [0.26, 0.7], [0, 0.71]], 18)); return K.build(); });
  const lighterG = () => once('lightG', () => { const K = B.Kit(), N = 18, L = 5.1;   // the river lighter: a lofted hull with sheer and a fine bow, rubbing strake, bulwark rail, planked deck, wheelhouse, mast with rigging, tyre fenders
    const sec = (t) => { const f = t > 0 ? Math.pow(t, 2.3) : Math.pow(-t, 6) * 0.25, w = 1.53 * Math.sqrt(Math.max(0.004, 1 - f)), top = 1.72 + 0.4 * Math.pow(Math.max(0, t), 2) + 0.08 * t * t, keel = t > 0 ? 0.6 * Math.pow(t, 3) : 0.05 * t * t; return {w, top, keel}; };
    const ring = (t) => { const {w, top, keel} = sec(t), x = t * L; return [[x, top, -w], [x, top * 0.55 + keel * 0.4, -w * 0.97], [x, keel + 0.12, -w * 0.72], [x, keel, 0], [x, keel + 0.12, w * 0.72], [x, top * 0.55 + keel * 0.4, w * 0.97], [x, top, w]]; };
    const pos = [], uv = [], idx = [], P = 7; for (let i = 0; i <= N; i++) { const t = -0.98 + 1.96 * i / N; for (const [x, y, z] of ring(t)) { pos.push(x, y, z); uv.push(x / 3, (y + Math.abs(z)) / 3); } }
    for (let i = 0; i < N; i++) for (let q = 0; q < P - 1; q++) { const a = i * P + q, b = a + 1, c = a + P, d = c + 1; idx.push(a, c, b, b, c, d); }
    const t0 = ring(-0.98); const base = pos.length / 3; for (const [x, y, z] of t0) { pos.push(x, y, z); uv.push(z / 3, y / 3); } pos.push(t0[3][0], (t0[0][1] + t0[3][1]) / 2, 0); uv.push(0, 0.3); for (let q = 0; q < P - 1; q++) idx.push(base + P, base + q + 1, base + q);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); K.geo('hullP', g);
    const edge = (i, s, dy, out = 0) => { const t = -0.98 + 1.96 * i / N, {w, top} = sec(t); return V(t * L, top + dy, s * (w + out)); };
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) { K.bar('white', edge(i, s, -0.32, 0.04), edge(i + 1, s, -0.32, 0.04), 0.12, 0.08); K.bar('wood', edge(i, s, 0.32), edge(i + 1, s, 0.32), 0.09, 0.12); K.bar('boot', edge(i, s, -1.15, -0.02), edge(i + 1, s, -1.15, -0.02), 0.12, 0.05); if (i % 2 === 0 && i > 0) K.bar('wood', edge(i, s, 0), edge(i, s, 0.3), 0.05); }
    { const sh = new THREE.Shape(); for (let i = 0; i <= N; i++) { const t = -0.98 + 1.96 * i / N, {w} = sec(t); i ? sh.lineTo(t * L, -w + 0.05) : sh.moveTo(t * L, -w + 0.05); } for (let i = N; i >= 0; i--) { const t = -0.98 + 1.96 * i / N, {w} = sec(t); sh.lineTo(t * L, w - 0.05); }
      const dg = new THREE.ShapeGeometry(sh, 2), uv2 = dg.attributes.uv; for (let i = 0; i < uv2.count; i++) uv2.setXY(i, uv2.getX(i) / 3, uv2.getY(i) / 3); K.geo('deck', dg, 0, 1.66, 0, -Math.PI / 2); }
    K.box('cabin', -2.2, 2.75, 0, 2.6, 1.9, 2.3, 0, [2.6, 1.9]); K.box('tar', -2.2, 3.76, 0, 2.9, 0.12, 2.6); K.box('white', -2.2, 3.84, 0, 2.7, 0.06, 2.4);
    for (const [x, z] of [[-3.5, -1.15], [-0.9, -1.15], [-3.5, 1.15], [-0.9, 1.15]]) K.bar('white', V(x, 3.9, z), V(x, 4.3, z), 0.04); for (const z of [-1.15, 1.15]) K.bar('white', V(-3.5, 4.3, z), V(-0.9, 4.3, z), 0.04); K.bar('white', V(-3.5, 4.3, -1.15), V(-3.5, 4.3, 1.15), 0.04);
    K.box('tar', -0.89, 2.5, 0, 0.04, 1.6, 0.8); K.cyl('tar', -3.1, 4.4, 0.6, 0.09, 1.1, 8); K.cyl('white', -2.6, 4.05, -0.6, 0.12, 0.3, 8); K.geo('orange', new THREE.TorusGeometry(0.28, 0.07, 8, 16), -2.2, 2.6, 1.17);
    K.box('tarp', 1.6, 1.85, 0, 2.2, 0.4, 1.7); K.box('wood', 1.6, 1.7, 0, 2.4, 0.1, 1.9);
    K.cyl('wood', 0.2, 3.9, 0, 0.08, 4.5, 10, 0.6); K.bar('wood', V(0.2, 5.4, -0.7), V(0.2, 5.4, 0.7), 0.05); K.bar('wood', V(0.2, 2.6, 0), V(3.6, 2.4, 0), 0.06); K.box('white', 0.2, 6.18, 0, 0.12, 0.12, 0.12);
    for (const [a, b] of [[V(0.2, 6.1, 0), V(5.0, 2.3, 0)], [V(0.2, 6.1, 0), V(-3.5, 4.3, 0)], [V(0.2, 5.4, -0.7), V(0.1, 2.0, -1.45)], [V(0.2, 5.4, 0.7), V(0.1, 2.0, 1.45)], [V(0.2, 5.6, 0), V(3.4, 2.4, 0)]]) K.bar('rope', a, b, 0.02);
    for (const s of [-1, 1]) for (const x of [-3.2, -1.2, 1.0, 3.0]) { const t = x / L, {w, top} = sec(t); K.geo('tyre', new THREE.TorusGeometry(0.26, 0.1, 8, 14), x, top - 0.75, s * (w + 0.12)); K.bar('hemp', V(x, top + 0.3, s * w), V(x, top - 0.5, s * (w + 0.12)), 0.025); }
    K.geo('hemp', new THREE.TorusGeometry(0.22, 0.06, 6, 14), 3.4, 1.72, 0.4, Math.PI / 2);
    return K.build(); });
  const stallG = () => once('stallG', () => { const K = B.Kit();   // feria stall: trestle table under a checked cloth, crates of fruit and vegetables, poles, a striped canvas with a scalloped valance, a price board
    K.box('cloth', 0, 0.85, 0, 2.6, 0.06, 1.25, 0, [0.6, 0.6]); K.box('cloth', 0, 0.62, 0.63, 2.6, 0.5, 0.02, 0, [0.6, 0.6]); for (const x of [-1.1, 1.1]) { K.bar('wood', V(x, 0, -0.5), V(x, 0.82, 0.3), 0.05); K.bar('wood', V(x, 0, 0.5), V(x, 0.82, -0.3), 0.05); }
    for (const [a, b] of [[-1.3, -0.62], [1.3, -0.62], [-1.3, 0.62], [1.3, 0.62]]) K.cyl('wood', a, 1.25, b, 0.04, 2.5, 8); K.cyl('wood', -1.3, 2.62, 0.95, 0.03, 0.3, 6);
    const aw = B.boxUVk(3.0, 0.03, 2.0, 1.2, 2); K.geo('canvas', aw, 0, 2.58, 0.1, 0.16); K.geo('val', new THREE.PlaneGeometry(3.0, 0.28), 0, 2.31, 1.08); K.geo('val', new THREE.PlaneGeometry(2.0, 0.28), 1.5, 2.31, 0.1, 0, Math.PI / 2); K.geo('val', new THREE.PlaneGeometry(2.0, 0.28), -1.5, 2.31, 0.1, 0, -Math.PI / 2);
    const fk = ['fR', 'fO', 'fY', 'fG', 'fP', 'fR'];
    for (let c = 0; c < 6; c++) { const cx = -1.05 + (c % 3) * 1.05, cz = c < 3 ? -0.3 : 0.28; K.box('crate', cx, 1.0, cz, 0.9, 0.24, 0.5, 0, [0.5, 0.25]); const sz = fk[c] === 'fY' ? [0.07, 0.07, 0.2] : [0.085, 0.085, 0.085];
      for (let k = 0; k < 18; k++) K.geo(fk[c], new THREE.SphereGeometry(1, 8, 6), cx + R(-0.36, 0.36), 1.13 + (k > 11 ? 0.08 : 0), cz + R(-0.17, 0.17), R(0, 3), R(0, 3), 0, ...sz); }
    K.box('tar', 0.9, 1.45, 0.62, 0.5, 0.36, 0.03); K.bar('wood', V(0.9, 0.9, 0.62), V(0.9, 1.3, 0.62), 0.03);
    for (let k = 0; k < 3; k++) K.box('crate', -1.6 + k * 0.05, 0.13 + k * 0.26, -0.9, 0.5, 0.26, 0.4, k * 0.2, [0.5, 0.25]);
    return K.build(); });
  const chair = (K, x, z, ry) => { // bentwood café chair: round seat, four splayed legs, a hoop back
    const c = Math.cos(ry), sn = Math.sin(ry), P = (u, y, v) => V(x + u * c + v * sn, y, z - u * sn + v * c); K.geo('bent', new THREE.CylinderGeometry(0.21, 0.21, 0.04, 16), x, 0.46, z);
    for (const [u, v] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) K.bar('bent', P(u * 0.8, 0.45, v * 0.8), P(u * 1.25, 0, v * 1.25), 0.025); K.geo('bent', new THREE.TorusGeometry(0.15, 0.012, 6, 16), x, 0.22, z, Math.PI / 2);
    let prev = null; for (let k = 0; k <= 10; k++) { const a = Math.PI * k / 10, Q = P(Math.cos(a) * 0.17, 0.47 + Math.sin(a) * 0.42, -0.19 - Math.sin(a) * 0.03); if (prev) K.bar('bent', prev, Q, 0.022); prev = Q; } };
  const cafeG = () => once('cafeG', () => { const K = B.Kit();   // a bistro set under a parasol: marble top on a cast-iron tripod, three bentwood chairs; octagonal canopy with ribs and a scalloped valance
    K.cyl('marb', 0, 0.74, 0, 0.36, 0.03, 20); K.geo('alu', new THREE.TorusGeometry(0.36, 0.012, 6, 24), 0, 0.755, 0, Math.PI / 2); K.cyl('iron', 0, 0.38, 0, 0.035, 0.7, 10); for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2; K.bar('iron', V(0, 0.12, 0), V(Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3), 0.04, 0.02); }
    for (const a of [0.4, 2.5, 4.4]) chair(K, Math.cos(a) * 0.72, Math.sin(a) * 0.72, -a + Math.PI / 2 + Math.PI);
    K.cyl('alu', 0, 1.35, 0, 0.022, 1.9, 8); K.geo('canvas', new THREE.LatheGeometry([[0.02, 0.62], [0.5, 0.52], [1.0, 0.36], [1.35, 0.18], [1.42, 0.12]].map(([r, y]) => new THREE.Vector2(r, y)), 8), 0, 1.84, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; K.bar('alu', V(0, 2.44, 0), V(Math.cos(a) * 1.4, 1.96, Math.sin(a) * 1.4), 0.012); K.geo('val', new THREE.PlaneGeometry(2 * 1.42 * Math.sin(Math.PI / 8), 0.2), Math.cos(a + Math.PI / 8) * 1.31, 1.86, Math.sin(a + Math.PI / 8) * 1.31, 0, -a - Math.PI / 8 + Math.PI / 2); }
    K.geo('alu', new THREE.SphereGeometry(0.05, 8, 6), 0, 2.5, 0); return K.build(); });
  function stage(K, x, z) { // the tango stage: plank floor with a red drape and gold fringe, steps, a framed backdrop on posts, a string of bulbs, two spotlights
    K.box('drape', x, 0.2, z + 2.02, 6.1, 0.42, 0.03, 0, [6.1, 0.5]); for (const s of [-1, 1]) K.box('drape', x + s * 3.02, 0.2, z, 0.03, 0.42, 4.05, 0, [4, 0.5]);
    for (const [y, dz] of [[0.1, 2.35], [0.22, 2.15]]) K.box('slat', x - 2.0, y, z + dz, 1.2, 0.08, 0.3);
    for (const s of [-1, 1]) { K.cyl('iron', x + s * 3.1, 2.1, z - 2.0, 0.07, 4.2, 10); K.box('iron', x + s * 3.1, 4.25, z - 2.0, 0.2, 0.1, 0.2); K.geo('iron', new THREE.CylinderGeometry(0.12, 0.16, 0.3, 10), x + s * 3.1, 3.9, z - 1.82, 0.7); K.geo('bulb', new THREE.CircleGeometry(0.11, 10), x + s * 3.1, 3.82, z - 1.69, 0.7 - Math.PI / 2 + Math.PI); }
    K.box('iron', x, 3.65, z - 2.05, 6.3, 0.1, 0.12); K.box('iron', x, 0.45, z - 2.05, 6.3, 0.1, 0.12);
    let prev = null; for (let k = 0; k <= 16; k++) { const t = k / 16, P = V(x - 3.1 + 6.2 * t, 4.15 - 0.5 * Math.sin(Math.PI * t), z - 1.95); if (prev) K.bar('rope', prev, P, 0.015); if (k % 2) K.geo('bulb', new THREE.SphereGeometry(0.06, 8, 6), P.x, P.y - 0.08, P.z); prev = P; }
  }
  function bleachers(K, sx, z0) { // concrete terraces with green and white plank seats and a rail behind
    for (let r = 0; r < 4; r++) { K.box('conc', sx, 0.4 + r * 0.5 - 0.0, z0 + r * 0.8, 9, 0.8 + r, 0.8, 0, [3, 3]); const y = 0.8 + r * 1.0 - (0.8 + r) / 2 + (0.8 + r) / 2; K.box(r % 2 ? 'seatW' : 'seatG', sx, 0.4 + r * 0.5 + (0.8 + r) / 2 + 0.05, z0 + r * 0.8 - 0.12, 8.8, 0.06, 0.34); for (let u = -4; u <= 4; u += 2) K.box('iron', sx + u, 0.4 + r * 0.5 + (0.8 + r) / 2 + 0.01, z0 + r * 0.8 - 0.12, 0.06, 0.06, 0.3); }
    const zt = z0 + 3 * 0.8 + 0.35, yt = 0.4 + 1.5 + 3.8 / 2; for (let u = -4.4; u <= 4.4; u += 1.1) K.bar('iron', V(sx + u, yt, zt), V(sx + u, yt + 1.0, zt), 0.05); K.bar('iron', V(sx - 4.4, yt + 1.0, zt), V(sx + 4.4, yt + 1.0, zt), 0.06); K.bar('iron', V(sx - 4.4, yt + 0.5, zt), V(sx + 4.4, yt + 0.5, zt), 0.04);
  }
  function bandstand(K, top) { // the iron bandstand: six cast-iron columns with capitals, arched brackets with rings, a railing, a cream frieze and an ogee copper dome with a lantern and finial
    const r = 3.0, n = 6; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r; K.geo('iron', lathe([[0, 0], [0.16, 0], [0.16, 0.08], [0.1, 0.2], [0.08, 0.4], [0.07, 2.8], [0.12, 2.9], [0.16, 3.0], [0, 3.0]], 10), x, top, z);
      const a2 = (i + 1) / n * Math.PI * 2, x2 = Math.cos(a2) * r, z2 = Math.sin(a2) * r; let prev = null; for (let k = 0; k <= 10; k++) { const t = k / 10, P = V(x + (x2 - x) * t, top + 3.0 - 0.45 * Math.sin(Math.PI * t), z + (z2 - z) * t); if (prev) K.bar('iron', prev, P, 0.06); prev = P; }
      K.geo('iron', new THREE.TorusGeometry(0.14, 0.02, 6, 14), (x + x2) / 2 * 0.98 + (x - x2) * 0.3, top + 2.82, (z + z2) / 2 * 0.98 + (z - z2) * 0.3, 0, -Math.atan2(z2 - z, x2 - x)); K.geo('iron', new THREE.TorusGeometry(0.14, 0.02, 6, 14), (x + x2) / 2 * 0.98 - (x - x2) * 0.3, top + 2.82, (z + z2) / 2 * 0.98 - (z - z2) * 0.3, 0, -Math.atan2(z2 - z, x2 - x));
      if (i !== 1) { K.bar('iron', V(x, top + 0.95, z), V(x2, top + 0.95, z2), 0.05); K.bar('iron', V(x, top + 0.12, z), V(x2, top + 0.12, z2), 0.04); for (let k = 1; k < 12; k++) { const t = k / 12; K.bar('iron', V(x + (x2 - x) * t, top + 0.12, z + (z2 - z) * t), V(x + (x2 - x) * t, top + 0.95, z + (z2 - z) * t), 0.025); } } }
    K.geo('cream', lathe([[3.25, -0.18], [3.45, -0.18], [3.45, 0.18], [3.25, 0.18]], 24), 0, top + 3.12, 0); K.geo('copper', lathe([[3.6, 0], [3.3, 0.25], [2.6, 0.55], [1.7, 0.95], [1.1, 1.45], [0.9, 1.9], [0.55, 2.15], [0.3, 2.3]], 24), 0, top + 3.28, 0);
    K.cyl('cream', 0, top + 5.75, 0, 0.32, 0.5, 12); K.geo('copper', lathe([[0.42, 0], [0.3, 0.2], [0.1, 0.45], [0, 0.5]], 12), 0, top + 6.0, 0); K.cyl('gilt', 0, top + 6.7, 0, 0.03, 0.5, 8); K.geo('gilt', new THREE.SphereGeometry(0.07, 10, 8), 0, top + 6.52, 0);
  }

  // ---------------------------------------------------------------- collectors
  const L = {farol:[], bench:[], bollard:[], lighter:[], stall:[], cafe:[]};
  return {M,
    farol:(x, y, z) => L.farol.push([x, y, z, Math.random() * 6]), bench:(x, y, z, ry) => L.bench.push([x, y, z, ry]), bollard:(x, y, z) => L.bollard.push([x, y, z, Math.random() * 6]),
    lighter:(x, y, z, ry, col) => L.lighter.push([x, y, z, ry, 1, 1, 1, col]), stall:(x, z, ry, col) => L.stall.push([x, 0, z, ry, 1, 1, 1, col]),
    cafe:(x, z, ry, col) => L.cafe.push([x, 0, z, ry, 1, 1, 1, col]),
    stage:(x, z) => { const K = B.Kit(); stage(K, x, z); place(K.build(), [[0, 0, 0]]); },
    bleachers:(list) => { const K = B.Kit(); for (const [sx, z0] of list) bleachers(K, sx, z0); place(K.build(), [[0, 0, 0]]); },
    bandstand:(x, y, z) => { const K = B.Kit(); bandstand(K, 0); place(K.build(), [[x, y, z]]); },
    flush() { if (L.farol.length) place(farolG(), L.farol); if (L.bench.length) place(benchG(), L.bench); if (L.bollard.length) place(bollardG(), L.bollard); if (L.lighter.length) place(lighterG(), L.lighter, ['hullP']);
      const byCol = {}; for (const it of L.stall) (byCol[it[7]] = byCol[it[7]] || []).push(it);
      const byCaf = {}; for (const it of L.cafe) (byCaf[it[7]] = byCaf[it[7]] || []).push(it);
      for (const col in byCaf) B.place(cafeG(), byCaf[col], [], (k) => k === 'canvas' ? once('cvM' + col, () => stdMat({map:awningT(col), roughness:0.85, side:THREE.DoubleSide})) : k === 'val' ? once('vlM' + col, () => stdMat({map:valT(col), transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.85})) : M(k));
      for (const col in byCol) B.place(stallG(), byCol[col], [], (k) => k === 'canvas' ? once('cvM' + col, () => stdMat({map:awningT(col), roughness:0.85, side:THREE.DoubleSide})) : k === 'val' ? once('vlM' + col, () => stdMat({map:valT(col), transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.85})) : M(k));
      for (const k in L) L[k] = []; },
  };
})();
