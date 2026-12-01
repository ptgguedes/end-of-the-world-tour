'use strict';
/* =====================================================================
   La Boca: the far bank of the Riachuelo, the working port seen from the
   Vuelta de Rocha. Every structure is assembled from real members (legs,
   chords, lacing, stays) into one merged geometry per material, then
   instanced, so the whole bank costs a few dozen draw calls.
   BAPORT.build() builds the bank; BAPORT.contGeo()/contMat(col) give the
   textured shipping container used on both banks.
   ===================================================================== */
const BAPORT = (() => {
  const R = (a, b) => a + Math.random() * (b - a), pk = (a) => a[Math.random() * a.length | 0], V = (x, y, z) => new THREE.Vector3(x, y, z);
  const UP = new THREE.Vector3(0, 1, 0), UNIT = new THREE.BoxGeometry(1, 1, 1), cache = {}, once = (k, f) => cache[k] || (cache[k] = f());
  const GY = -1.2, FZ = 152;   // ground level of the far bank, its quay edge

  // ---------------------------------------------------------------- textures
  const cv = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c; };
  const tx = (c, linear) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding; t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  function nrm(c, k) { // luminance -> tangent-space normal map
    const w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) / 255;
    return tx(cv(w, h, (g) => { const im = g.createImageData(w, h), q = im.data;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dx = (L[y * w + (x + 1) % w] - L[y * w + (x + w - 1) % w]) * k, dy = (L[((y + 1) % h) * w + x] - L[((y + h - 1) % h) * w + x]) * k, l = Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
        q[i] = (-dx / l * 0.5 + 0.5) * 255; q[i + 1] = (dy / l * 0.5 + 0.5) * 255; q[i + 2] = (1 / l * 0.5 + 0.5) * 255; q[i + 3] = 255; }
      g.putImageData(im, 0, 0); }), true);
  }
  const speck = (g, x0, y0, w, h, n, cols, s = [1, 3]) => { for (let i = 0; i < n; i++) { g.fillStyle = pk(cols); const r = R(s[0], s[1]); g.fillRect(x0 + Math.random() * w, y0 + Math.random() * h, r, r); } };
  const streaks = (g, x0, y0, w, h, n, col, len = [0.2, 0.9]) => { for (let i = 0; i < n; i++) { const x = x0 + Math.random() * w, l = h * R(len[0], len[1]), gr = g.createLinearGradient(0, y0, 0, y0 + l); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, y0, R(1, 4), l); } };

  // painted steel: faint mottling and a few runs, multiplied by each member's colour
  const paintT = () => once('paint', () => tx(cv(128, 128, (g, w, h) => { g.fillStyle = '#f4f4f2'; g.fillRect(0, 0, w, h); speck(g, 0, 0, w, h, 900, ['rgba(0,0,0,.05)', 'rgba(255,255,255,.08)', 'rgba(90,60,40,.07)'], [2, 6]); streaks(g, 0, 0, w, h, 14, 'rgba(80,55,35,.18)'); })));

  // the shipping container: one atlas (top half the long side, bottom left the doors, bottom right the blind end and roof)
  const contTex = () => once('cont', () => { const c = cv(512, 512, (g) => {
    // long side, 12.2 m x 2.6 m
    g.fillStyle = '#e4e4e2'; g.fillRect(0, 0, 512, 256);
    for (let x = 14; x < 496; x += 10) { g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x, 10, 4, 232); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 4, 10, 1, 232); g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(x + 5, 10, 4, 232); g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(x + 9, 10, 1, 232); }
    g.fillStyle = '#c6c6c4'; g.fillRect(0, 0, 512, 10); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, 1, 512, 2); g.fillStyle = '#a2a2a0'; g.fillRect(0, 242, 512, 14); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 242, 512, 2);
    for (const x of [0, 498]) { g.fillStyle = '#c2c2c0'; g.fillRect(x, 0, 14, 256); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x + (x ? 0 : 12), 0, 2, 256); }
    for (const [x, y] of [[0, 0], [498, 0], [0, 240], [498, 240]]) { g.fillStyle = '#6c6c6a'; g.fillRect(x, y, 14, 16); g.fillStyle = '#2a2a2a'; g.fillRect(x + 4, y + 5, 6, 6); }
    const gr = g.createLinearGradient(0, 190, 0, 242); gr.addColorStop(0, 'rgba(70,55,40,0)'); gr.addColorStop(1, 'rgba(70,55,40,.28)'); g.fillStyle = gr; g.fillRect(0, 190, 512, 52);
    streaks(g, 14, 10, 484, 230, 40, 'rgba(70,55,40,.14)'); speck(g, 0, 225, 512, 30, 70, ['rgba(120,60,30,.4)', 'rgba(90,45,25,.35)'], [1, 4]); speck(g, 0, 0, 512, 14, 40, ['rgba(120,60,30,.35)'], [1, 3]);
    g.fillStyle = 'rgba(255,255,255,.95)'; g.font = 'bold 15px Arial, sans-serif'; g.textAlign = 'right'; g.fillText('EOWU 271043 5', 484, 34); g.font = 'bold 11px Arial, sans-serif'; g.fillText('45G1', 484, 50);
    // doors, 2.44 m x 2.6 m
    g.fillStyle = '#d6d6d4'; g.fillRect(0, 256, 256, 256);
    for (let d = 0; d < 2; d++) { const x0 = 12 + d * 118; for (let k = 0; k < 5; k++) { const y = 282 + k * 44; g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(x0 + 4, y, 108, 3); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(x0 + 4, y + 30, 108, 3); } }
    g.fillStyle = '#b8b8b6'; g.fillRect(0, 256, 256, 14); g.fillRect(0, 498, 256, 14); g.fillRect(0, 256, 12, 256); g.fillRect(244, 256, 12, 256); g.fillStyle = '#3a3a3a'; g.fillRect(127, 270, 2, 228);
    for (const x of [34, 92, 160, 218]) { g.fillStyle = '#4e4e4c'; g.fillRect(x, 268, 5, 232); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, 268, 1, 232); g.fillStyle = '#3c3c3a'; g.fillRect(x - 2, 270, 9, 9); g.fillRect(x - 2, 489, 9, 9); g.fillRect(x - 3, 400, 14, 6); }
    for (const x of [12, 238]) for (const y of [286, 360, 430, 480]) { g.fillStyle = '#5a5a58'; g.fillRect(x, y, 6, 12); }
    g.fillStyle = '#9ea4a4'; g.fillRect(48, 300, 32, 20); g.fillStyle = 'rgba(255,255,255,.9)'; g.font = 'bold 12px Arial, sans-serif'; g.textAlign = 'left'; g.fillText('EOWU 271043 5', 140, 290);
    for (const [x, y] of [[0, 256], [242, 256], [0, 496], [242, 496]]) { g.fillStyle = '#6c6c6a'; g.fillRect(x, y, 14, 16); }
    streaks(g, 12, 270, 232, 228, 16, 'rgba(70,55,40,.14)'); speck(g, 0, 480, 256, 30, 40, ['rgba(120,60,30,.4)'], [1, 4]);
    // blind end and roof
    g.fillStyle = '#dcdcda'; g.fillRect(256, 256, 256, 256); for (let y = 268; y < 500; y += 12) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(268, y, 232, 4); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(268, y + 8, 232, 3); }
    g.fillStyle = '#bcbcba'; g.fillRect(256, 256, 256, 12); g.fillRect(256, 500, 256, 12); g.fillRect(256, 256, 12, 256); g.fillRect(500, 256, 12, 256); speck(g, 256, 256, 256, 256, 60, ['rgba(70,55,40,.2)'], [2, 5]);
  }); return {map:tx(c), normal:nrm(c, 2.2)}; });
  const contGeo = () => once('cgeo', () => { const g = new THREE.BoxGeometry(1, 1, 1), uv = g.attributes.uv, RECT = [[0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5], [0.5, 0, 1, 0.5], [0.5, 0, 1, 0.5], [0, 0.5, 1, 1], [0, 0.5, 1, 1]];
    for (let i = 0; i < uv.count; i++) { const r = RECT[i >> 2]; uv.setXY(i, r[0] + uv.getX(i) * (r[2] - r[0]), r[1] + uv.getY(i) * (r[3] - r[1])); } return g; });
  const contMat = (col = 0xffffff) => once('cm' + col, () => { const t = contTex(); return stdMat({color:col, map:t.map, normalMap:t.normal, normalScale:new THREE.Vector2(0.7, 0.7), roughness:0.55, metalness:0.25}); });
  const CONT = [0xb3342a, 0x2c5c9a, 0x3a7a4a, 0xc87a2a, 0x8a8e92, 0xe8e6e0, 0x6a3a2a, 0xd0a832, 0x1d4a6a, 0x2a7a7a, 0x9a2a3a, 0xe8e6e0, 0x2c5c9a, 0xb3342a];

  // corrugated shed wall, 16 m x 10 m: roller door, clerestory windows, concrete plinth
  const shedT = () => once('shed', () => { const c = cv(512, 320, (g, w, h) => {
    g.fillStyle = '#e6e6e2'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(x + 4, 0, 3, h); }
    g.fillStyle = '#3a3c3e'; g.fillRect(0, 0, w, 6); for (let x = 16; x < w - 16; x += 40) { g.fillStyle = '#d8d8d4'; g.fillRect(x, 26, 36, 34); g.fillStyle = '#34444e'; g.fillRect(x + 3, 29, 14, 28); g.fillRect(x + 19, 29, 14, 28); g.fillStyle = 'rgba(200,220,235,.35)'; g.fillRect(x + 4, 30, 5, 26); if (Math.random() < 0.2) { g.fillStyle = '#1a2026'; g.fillRect(x + 19, 29, 14, 14); } }
    streaks(g, 0, 60, w, 120, 40, 'rgba(60,50,40,.18)'); g.fillStyle = '#5a5c5e'; g.fillRect(156, 136, 200, 184); g.fillStyle = '#8a8c8a'; g.fillRect(164, 144, 184, 176); for (let y = 146; y < h; y += 5) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(164, y, 184, 1); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(164, y + 2, 184, 1); }
    g.fillStyle = '#4a4c4e'; g.fillRect(150, 128, 212, 10); g.fillStyle = '#a8a49c'; g.fillRect(0, 290, 156, 30); g.fillRect(356, 290, 156, 30); speck(g, 0, 290, w, 30, 200, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)'], [1, 3]);
    g.fillStyle = 'rgba(60,50,40,.3)'; g.fillRect(0, 286, w, 4); speck(g, 0, 0, w, h, 260, ['rgba(110,60,30,.18)', 'rgba(0,0,0,.06)'], [1, 4]);
  }); return {map:tx(c), normal:nrm(c, 1.6)}; });
  // red brick warehouse of the old docks, 8 m x 8 m: two arched windows, a stone string course, pilasters
  const brickT = () => once('brick', () => { const c = cv(256, 256, (g, w, h) => {
    for (let y = 0; y < h; y += 4) for (let x = -((y / 4) % 2) * 5; x < w; x += 10) { const v = R(-18, 14); g.fillStyle = `rgb(${150 + v | 0},${66 + v * 0.5 | 0},${48 + v * 0.4 | 0})`; g.fillRect(x, y, 9, 3); }
    g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, 18, h); g.fillRect(w - 18, 0, 18, h); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(2, 0, 4, h);
    g.fillStyle = '#d8ccb4'; g.fillRect(0, 122, w, 8); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 130, w, 2);
    for (const y0 of [18, 146]) for (const x0 of [52, 152]) { g.fillStyle = '#d8ccb4'; g.beginPath(); g.arc(x0 + 26, y0 + 26, 30, Math.PI, 0); g.lineTo(x0 + 56, y0 + 98); g.lineTo(x0 - 4, y0 + 98); g.fill();
      g.fillStyle = '#263038'; g.beginPath(); g.arc(x0 + 26, y0 + 26, 26, Math.PI, 0); g.lineTo(x0 + 52, y0 + 94); g.lineTo(x0, y0 + 94); g.fill();
      g.fillStyle = '#c8c4b8'; for (const x of [x0 + 12, x0 + 25, x0 + 38]) g.fillRect(x, y0 + 4, 2, 90); for (const y of [y0 + 30, y0 + 52, y0 + 74]) g.fillRect(x0, y, 52, 2);
      g.fillStyle = 'rgba(190,215,235,.22)'; g.fillRect(x0 + 2, y0 + 30, 9, 62); if (Math.random() < 0.3) { g.fillStyle = '#12181c'; g.fillRect(x0 + 27, y0 + 54, 11, 19); } g.fillStyle = '#c8bca4'; g.fillRect(x0 - 6, y0 + 96, 64, 6); }
    streaks(g, 0, 0, w, h, 30, 'rgba(40,30,25,.2)'); speck(g, 0, 0, w, h, 400, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.05)'], [1, 3]);
  }); return {map:tx(c), normal:nrm(c, 1.8)}; });
  // weathered concrete (silos, quay wall): formwork lifts and rain streaks
  const concT = () => once('conc', () => { const c = cv(256, 256, (g, w, h) => { g.fillStyle = '#cdc8bd'; g.fillRect(0, 0, w, h); speck(g, 0, 0, w, h, 1600, ['rgba(0,0,0,.07)', 'rgba(255,255,255,.08)', 'rgba(110,100,80,.08)'], [1, 4]);
    for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, y + 1, w, 1); } streaks(g, 0, 0, w, h, 50, 'rgba(60,55,45,.2)', [0.3, 1]); }); return {map:tx(c), normal:nrm(c, 1.2)}; });
  // the yard: 6 m concrete panels with sawn joints, oil stains, patched slabs
  const yardT = () => once('yard', () => { const c = cv(512, 512, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = R(-12, 10); g.fillStyle = `rgb(${172 + v | 0},${168 + v | 0},${158 + v | 0})`; g.fillRect(x * 128, y * 128, 128, 128); }
    speck(g, 0, 0, w, h, 5000, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.07)', 'rgba(90,80,60,.06)'], [1, 3]);
    for (let i = 0; i < 26; i++) { const x = Math.random() * w, y = Math.random() * h, r = R(4, 22), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(30,28,24,.32)'); gr.addColorStop(1, 'rgba(30,28,24,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 6; i++) { g.strokeStyle = 'rgba(40,36,30,.08)'; g.lineWidth = R(6, 10); g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(170, y + R(-40, 40), 340, y + R(-40, 40), w, y); g.stroke(); }
    for (let k = 0; k <= 4; k++) { g.fillStyle = 'rgba(40,38,34,.55)'; g.fillRect(k * 128 - 1, 0, 2, h); g.fillRect(0, k * 128 - 1, w, 2); }
  }); return {map:tx(c), normal:nrm(c, 1.4)}; });
  // storage tank: white plates, welded seams, a faint rust run
  const tankT = () => once('tank', () => tx(cv(256, 128, (g, w, h) => { g.fillStyle = '#eeeeea'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 21) { g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(0, y, w, 1); for (let x = (y / 21 % 2) * 16; x < w; x += 32) g.fillRect(x, y, 1, 21); }
    streaks(g, 0, 0, w, h, 30, 'rgba(120,80,50,.16)'); g.fillStyle = 'rgba(60,60,60,.12)'; g.fillRect(0, h - 10, w, 10); })));
  // ship accommodation block: decks of windows, the bridge on top
  const superT = () => once('super', () => tx(cv(256, 256, (g, w, h) => { g.fillStyle = '#f0eee8'; g.fillRect(0, 0, w, h); for (let f = 0; f < 6; f++) { const y = 14 + f * 42; g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y + 32, w, 2); for (let x = 10; x < w - 10; x += 26) { g.fillStyle = '#2a3540'; g.fillRect(x, y + 8, 16, 14); g.fillStyle = 'rgba(200,220,240,.3)'; g.fillRect(x + 1, y + 9, 5, 12); } } streaks(g, 0, 0, w, h, 20, 'rgba(110,80,50,.12)'); })));
  const nameT = () => once('name', () => tx(cv(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f2f2ee'; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RIACHUELO STAR', w / 2, h / 2 + 2); })));

  // ---------------------------------------------------------------- materials (per-instance tint where marked)
  const MAT = {};
  const M = (k) => MAT[k] || (MAT[k] = ({
    paint:() => stdMat({color:0xffffff, map:paintT(), roughness:0.5, metalness:0.3}),
    steel:() => stdMat({color:0x2e3a36, map:paintT(), roughness:0.45, metalness:0.55}),
    white:() => stdMat({color:0xeceae4, map:paintT(), roughness:0.55, metalness:0.1}),
    dark:() => stdMat({color:0x2a2c2e, roughness:0.6, metalness:0.4}),
    rope:() => stdMat({color:0x18191a, roughness:0.5, metalness:0.5}),
    glass:() => stdMat({color:0x1e2a34, roughness:0.12, metalness:0.7}),
    yellow:() => stdMat({color:0xe8b020, roughness:0.5, metalness:0.2}),
    lamp:() => stdMat({color:0xfff4d8, emissive:0xfff0c0, emissiveIntensity:0.8}),
    conc:() => { const t = concT(); return stdMat({color:0xffffff, map:t.map, normalMap:t.normal, roughness:0.9}); },
    stone:() => stdMat({color:0xd8ccb4, map:paintT(), roughness:0.85}),
    tar:() => stdMat({color:0x3a3634, roughness:0.95}),
    brick:() => { const t = brickT(); return stdMat({color:0xffffff, map:t.map, normalMap:t.normal, normalScale:new THREE.Vector2(0.8, 0.8), roughness:0.9}); },
    shed:() => { const t = shedT(); return stdMat({color:0xffffff, map:t.map, normalMap:t.normal, roughness:0.6, metalness:0.25}); },
    roof:() => BATEX.mat('roof:#8a8e92', 1 / 3, 1 / 3, {color:0xffffff}),
    tank:() => stdMat({color:0xffffff, map:tankT(), roughness:0.5, metalness:0.2}),
    hull:() => stdMat({color:0x1c2b44, map:paintT(), roughness:0.45, metalness:0.3}),
    boot:() => stdMat({color:0x8e2b22, map:paintT(), roughness:0.6, metalness:0.2}),
    deck:() => stdMat({color:0x56645c, roughness:0.8}),
    super:() => stdMat({color:0xffffff, map:superT(), roughness:0.6}),
    rust:() => stdMat({color:0x6a3a26, map:paintT(), roughness:0.8, metalness:0.3}),
    sand:() => stdMat({color:0xc8b48a, roughness:1}),
    scrap:() => stdMat({color:0x5a4a3e, roughness:0.9, metalness:0.4}),
    wood:() => BATEX.mat('planks', 1, 1),
    brickc:() => surf('brick', 2, 8),
    name:() => new THREE.MeshStandardMaterial({map:nameT(), transparent:true, roughness:0.6}),
    cont:() => contMat(0xffffff),
  })[k]());

  // ---------------------------------------------------------------- the kit: members in, one merged geometry per material out
  const cyl = (rt, seg, open) => once('cy' + rt + seg + !!open, () => new THREE.CylinderGeometry(rt, 1, 1, seg, 1, !!open));
  function boxUVk(w, h, d, ku, kv = ku) { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) { const f = i >> 2, su = f < 2 ? d : w, sv = f === 2 || f === 3 ? d : h; uv.setXY(i, uv.getX(i) * su / ku, uv.getY(i) * sv / kv); } return g; }
  function merge(list) { let n = 0; for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    for (const g of list) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; g.dispose(); }
    const m = new THREE.BufferGeometry(); m.setAttribute('position', new THREE.BufferAttribute(pos, 3)); m.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); m.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); m.computeBoundingSphere(); return m; }
  function Kit() {
    const P = {}, Mx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3();
    const put = (k, g, m) => { const n = g.index ? g.toNonIndexed() : g.clone(); n.applyMatrix4(m); (P[k] = P[k] || []).push(n); };
    const K = {
      geo(k, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) { e.set(rx, ry, rz); q.setFromEuler(e); Mx.compose(v.set(x, y, z), q, s.set(sx, sy, sz)); put(k, g, Mx); return K; },
      box(k, x, y, z, w, h, d, ry = 0, uv) { return uv ? K.geo(k, boxUVk(w, h, d, uv[0], uv[1]), x, y, z, 0, ry) : K.geo(k, UNIT, x, y, z, 0, ry, 0, w, h, d); },
      bar(k, A, B, t, t2 = t) { dir.subVectors(B, A); const L = dir.length(); if (L < 1e-4) return K; q.setFromUnitVectors(UP, dir.multiplyScalar(1 / L)); mid.addVectors(A, B).multiplyScalar(0.5); Mx.compose(mid, q, s.set(t, L, t2)); put(k, UNIT, Mx); return K; },
      cyl(k, x, y, z, r, h, seg = 12, taper = 1, open) { return K.geo(k, cyl(taper, seg, open), x, y, z, 0, 0, 0, r, h, r); },
      // a flat Warren truss between two chords A0->A1 (bottom) and B0->B1 (top), n panels
      truss(k, A0, A1, B0, B1, n, tc, tl) { K.bar(k, A0, A1, tc); K.bar(k, B0, B1, tc); for (let i = 0; i <= n; i++) { const a = A0.clone().lerp(A1, i / n), b = B0.clone().lerp(B1, i / n); K.bar(k, a, b, tl); if (i < n) { const b2 = B0.clone().lerp(B1, (i + 1) / n); K.bar(k, i % 2 ? b : a, i % 2 ? A0.clone().lerp(A1, (i + 1) / n) : b2, tl * 0.8); } } return K; },
      build() { const out = {}; for (const k in P) out[k] = merge(P[k]); return out; },
    };
    return K;
  }
  // items: [x, y, z, ry, sx, sy, sz, tint]; tint applies to the keys listed in `tinted`
  function place(G, items, tinted = [], mat = M) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const k in G) { const im = new THREE.InstancedMesh(G[k], mat(k), items.length);
      items.forEach((it, i) => { e.set(0, it[3] || 0, 0); q.setFromEuler(e); const sx = it[4] || 1; m.compose(v.set(it[0], it[1], it[2]), q, s.set(sx, it[5] || sx, it[6] || sx)); im.setMatrixAt(i, m); if (tinted.includes(k)) im.setColorAt(i, lin(it[7] !== undefined ? it[7] : 0xffffff)); });
      if (im.instanceColor) im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  }

  // ---------------------------------------------------------------- the structures
  function stsCrane(raised) { // ship-to-shore container crane; rails at z 0 (water side) and z 20, boom out over the river (-z)
    const K = Kit(), a = raised ? 1.36 : 0, u = [-Math.cos(a), Math.sin(a)], n = [Math.sin(a), Math.cos(a)], B = (x, s, h) => V(x, 36 + s * u[1] + h * n[1], s * u[0] + h * n[0]);
    for (const x of [-8, 8]) for (const z of [0, 20]) { K.bar('paint', V(x, 2.2, z), V(x, 34, z), 1.5); K.box('dark', x, 1.0, z, 6.5, 1.5, 1.9); for (const dx of [-2.2, 0, 2.2]) K.cyl('rope', x + dx, 0.5, z - 0.95, 0.45, 0.2); }
    for (const z of [0, 20]) { K.box('paint', 0, 3.2, z, 17, 1.1, 1.1); K.box('paint', 0, 34.6, z, 18, 2.2, 1.8); }
    for (const x of [-8, 8]) { K.box('paint', x, 34.6, 10, 1.8, 2.2, 21.6); K.bar('paint', V(x, 22, 0.6), V(x, 33.4, 9), 0.7); K.bar('paint', V(x, 22, 19.4), V(x, 33.4, 11), 0.7); }
    for (const x of [-5, 5]) { K.truss('paint', B(x, 0, 0), B(x, 40, 0), B(x, 0, 3.6), B(x, 38, 3.6), 10, 1.0, 0.4); K.bar('paint', B(x, 38, 3.6), B(x, 40, 0.2), 0.8);
      K.box('paint', x, 37.8, 17, 1.2, 3.6, 34); for (let z = -0.5; z <= 34; z += 4) K.bar('rope', V(x + 0.7 * Math.sign(x), 39.6, z), V(x + 0.7 * Math.sign(x), 40.7, z), 0.07);
      K.bar('rope', V(x + 0.7 * Math.sign(x), 40.7, 0), V(x + 0.7 * Math.sign(x), 40.7, 34), 0.07); for (let s = 0; s < 40; s += 4) K.bar('rope', B(x + 0.7 * Math.sign(x), s, 3.6), B(x + 0.7 * Math.sign(x), s, 4.7), 0.07); K.bar('rope', B(x + 0.7 * Math.sign(x), 0, 4.7), B(x + 0.7 * Math.sign(x), 38, 4.7), 0.07);
      K.bar('paint', V(x, 39.6, -1.5), V(x, 58, 6), 1.1); K.bar('paint', V(x, 39.6, 15), V(x, 58, 6), 1.1); K.bar('paint', V(x, 49, 1.7), V(x, 49, 10.6), 0.5);
      K.bar('rope', V(x, 58, 6), B(x, 16, 3.6), 0.3); K.bar('rope', V(x, 58, 6), B(x, 34, 3.6), 0.26); K.bar('rope', V(x, 58, 6), V(x, 39.6, 32), 0.32); }
    for (let s = 0; s <= 40; s += 8) K.bar('paint', B(-5, s, 0.2), B(5, s, 0.2), 0.45); for (let z = 4; z <= 32; z += 8) K.box('paint', 0, 36.3, z, 10, 0.5, 0.5);
    K.box('paint', 0, 58.5, 6, 11.2, 1.3, 1.3); K.box('paint', 0, 49, 6, 10.4, 0.6, 0.6); K.box('lamp', 0, 59.4, 6, 0.6, 0.5, 0.6);
    K.box('white', 0, 42.5, 30, 11, 5.6, 9); K.box('paint', 0, 45.45, 30, 11.4, 0.3, 9.4); for (let z = 27; z <= 33; z += 1.2) for (const x of [-5.52, 5.52]) K.box('dark', x, 42.5, z, 0.05, 2.6, 0.7);
    const tz = raised ? 8 : -14; K.box('white', 0, 40.6, tz, 8, 1.8, 5); K.box('white', 0, 34.2, tz + 2.5, 3, 2.6, 3.2); K.box('glass', 0, 34.3, tz + 0.88, 2.6, 1.6, 0.06);
    for (const x of [-1.6, 1.6]) K.bar('rope', V(x, 39.7, tz), V(x, raised ? 31 : 21.4, tz), 0.08); K.box('yellow', 0, raised ? 30.6 : 21, tz, 12.2, 0.7, 2.5);
    K.box('lamp', 0, 35.6, -1, 0.8, 0.3, 0.8); if (!raised) K.box('lamp', 0, 35.6, -36, 0.8, 0.3, 0.8);
    K.box('white', 9.4, 4.5, 20, 2.4, 3.2, 3); K.bar('paint', V(8.6, 6, 20.9), V(8.6, 34, 20.9), 0.18); // e-room and access ladder
    return K.build();
  }
  function luffCrane() { // old level-luffing portal crane: braced portal on rails, slewing house, lattice jib with a beak
    const K = Kit();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { K.bar('paint', V(sx * 4, 0.6, sz * 4), V(sx * 3, 9, sz * 3), 0.8); K.box('dark', sx * 4, 0.45, sz * 4, 1.0, 0.9, 2.4); }
    for (const sx of [-1, 1]) { K.bar('paint', V(sx * 4, 1.2, -4), V(sx * 3.1, 8.6, 3), 0.28); K.bar('paint', V(sx * 4, 1.2, 4), V(sx * 3.1, 8.6, -3), 0.28); K.bar('paint', V(sx * 3.8, 3.5, -3.8), V(sx * 3.8, 3.5, 3.8), 0.3); }
    for (const sz of [-1, 1]) { K.bar('paint', V(-3.2, 7, sz * 3.2), V(-1.2, 9, sz * 3), 0.35); K.bar('paint', V(3.2, 7, sz * 3.2), V(1.2, 9, sz * 3), 0.35); }
    for (const [x, z, w, d] of [[0, -3, 6.8, 0.8], [0, 3, 6.8, 0.8], [-3, 0, 0.8, 6.8], [3, 0, 0.8, 6.8]]) K.box('paint', x, 9.2, z, w, 0.9, d);
    K.cyl('dark', 0, 10, 0, 2.6, 0.8, 16);
    K.box('paint', 0, 12.7, 1.4, 5.6, 4.6, 7.4); K.box('dark', 0, 15.1, 1.4, 6.1, 0.3, 7.9); K.box('paint', 0, 12.6, 5.9, 4.8, 3.4, 1.6);
    K.box('white', 0, 12.2, -2.9, 2.6, 2.8, 1.4); K.box('glass', 0, 12.6, -3.62, 2.2, 1.5, 0.06); for (const x of [-2.82, 2.82]) K.box('glass', x, 13.6, 1, 0.06, 0.9, 4.6);
    for (const sx of [-1, 1]) { K.bar('paint', V(sx * 2.2, 15.2, -0.2), V(0, 24.5, 1.6), 0.45); K.bar('paint', V(sx * 2.2, 15.2, 3.6), V(0, 24.5, 1.6), 0.45); } K.box('dark', 0, 24.8, 1.6, 0.9, 0.9, 1.4);
    const a = 1.02, piv = V(0, 14, -2.6), ax = V(0, Math.sin(a), -Math.cos(a)), nx = V(0, Math.cos(a), Math.sin(a)), L = 25, P = (s, lx, ln) => piv.clone().addScaledVector(ax, s).add(V(lx, 0, 0)).addScaledVector(nx, ln);
    const hw = (s) => 0.8 - 0.45 * s / L, corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (const [cx, cn] of corners) K.bar('paint', P(0, cx * hw(0), cn * hw(0)), P(L, cx * hw(L), cn * hw(L)), 0.22);
    for (let s = 0; s < L; s += 1.8) { const s2 = Math.min(L, s + 1.8); for (let f = 0; f < 4; f++) { const [x1, n1] = corners[f], [x2, n2] = corners[(f + 1) % 4]; K.bar('paint', P(s, x1 * hw(s), n1 * hw(s)), P(s2, x2 * hw(s2), n2 * hw(s2)), 0.09); } }
    const tip = P(L, 0, 0), beak = tip.clone().add(V(0, -2.2, -6)); K.bar('paint', tip, beak, 0.55); K.bar('paint', P(L - 3, 0, -0.4), beak, 0.3); K.box('dark', beak.x, beak.y, beak.z, 0.6, 0.7, 0.7);
    K.bar('rope', V(0, 24.5, 1.6), P(L * 0.62, 0, 0.4), 0.14); K.bar('rope', V(0, 24.5, 1.6), V(0, 15.2, 6.4), 0.14);
    for (const x of [-0.15, 0.15]) K.bar('rope', beak.clone().add(V(x, 0, 0)), V(beak.x + x, 4.5, beak.z), 0.05); K.box('yellow', 0, 4.2, beak.z, 0.6, 0.8, 0.5); K.box('dark', 0, 3.6, beak.z, 0.2, 0.5, 0.2);
    return K.build();
  }
  function rtg() { // rubber-tyred gantry over a block of stacks, spanning z
    const K = Kit();
    for (const z of [-12, 12]) { for (const x of [-4, 4]) { K.bar('paint', V(x, 1.4, z), V(x, 19, z), 0.9); K.box('dark', x, 0.7, z, 1.6, 1.4, 0.9); K.bar('paint', V(x, 15, z), V(0, 18.6, z), 0.4); } K.box('paint', 0, 1.8, z, 9.2, 0.9, 0.9); K.box('paint', 0, 19.1, z, 9.4, 1.2, 1.2); }
    for (const x of [-4, 4]) K.box('paint', x, 20.1, 0, 1, 1.6, 25.6); K.box('white', 0, 21.7, 3, 9.2, 1.8, 5); K.box('white', 2.6, 18.2, 3, 2, 2.2, 2); K.box('glass', 2.6, 18.2, 1.98, 1.6, 1.2, 0.06);
    for (const x of [-1.4, 1.4]) K.bar('rope', V(x, 20.8, 3), V(x, 10.8, 3), 0.07); K.box('yellow', 0, 10.4, 3, 12.2, 0.6, 2.4); K.box('white', 0, 4.4, 12.9, 6, 3, 2.4);
    return K.build();
  }
  function transporter(K) { // the transporter bridge over the Riachuelo: two braced towers, a truss girder, suspension cables and the hanging gondola. Local z along the span (0 = near tower)
    const S = 82, top = 40, gt = 46, py = 57;
    for (const zc of [0, S]) { const yb = zc ? GY : -1.3, at = (f, cx, cz) => V(cx * (5.5 - 2.9 * f), yb + (top - yb) * f, zc + cz * (4.5 - 1.9 * f));
      for (const cx of [-1, 1]) for (const cz of [-1, 1]) { K.bar('steel', at(0, cx, cz), at(1, cx, cz), 0.6); K.box('conc', at(0, cx, cz).x, yb + 0.5, zc + cz * 4.5, 1.8, 1.6, 1.8); K.bar('steel', at(1, cx, cz), V(cx * 1.2, py, zc + cz * 1.2), 0.5); }
      const nP = 9; for (let i = 0; i <= nP; i++) { const f = i / nP, f2 = (i + 1) / nP; const faces = [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]];
        for (const [[x1, z1], [x2, z2]] of faces) { K.bar('steel', at(f, x1, z1), at(f, x2, z2), 0.3); if (i < nP) { K.bar('steel', at(f, x1, z1), at(f2, x2, z2), 0.18); K.bar('steel', at(f, x2, z2), at(f2, x1, z1), 0.18); } } }
      K.box('steel', 0, py + 0.4, zc, 3.2, 1, 3.2); K.box('lamp', 0, py + 1.1, zc, 0.4, 0.4, 0.4); }
    for (const x of [-2.6, 2.6]) { K.truss('steel', V(x, top, -6), V(x, top, S + 6), V(x, gt, -6), V(x, gt, S + 6), 24, 0.55, 0.26);
      const cab = (t) => V(x * 0.46, py - 10 * Math.sin(Math.PI * t), S * t); let prev = cab(0); for (let i = 1; i <= 14; i++) { const p = cab(i / 14); K.bar('rope', prev, p, 0.2); if (i < 14) K.bar('rope', p, V(x, gt, p.z), 0.06); prev = p; }
      K.bar('rope', V(x * 0.46, py, 0), V(x * 1.6, -1.3, -26), 0.22); K.bar('rope', V(x * 0.46, py, S), V(x * 1.6, GY, S + 26), 0.22); K.box('conc', x * 1.6, -0.6, -26, 2.4, 1.6, 2.4); K.box('conc', x * 1.6, GY + 0.6, S + 26, 2.4, 1.6, 2.4); }
    for (let z = -6; z <= S + 6; z += 3.4) { K.bar('steel', V(-2.6, gt, z), V(2.6, gt, z), 0.2); K.bar('steel', V(-2.6, top, z), V(2.6, top, z), 0.2); }
    const gz = 36; K.box('steel', 0, top - 0.9, gz, 6.4, 1.6, 8); for (const x of [-2.2, 2.2]) for (const z of [-3, 3]) K.bar('rope', V(x, top - 1.6, gz + z), V(x * 1.9, 8, gz + z * 1.4), 0.08);
    for (const x of [-5, 5]) for (const z of [-5.5, 5.5]) K.bar('steel', V(x * 1.3, -1.6, gz + z), V(x * 0.85, 8.2, gz + z * 0.76), 0.32); K.box('steel', 0, 8.3, gz, 9.2, 0.5, 9); K.box('steel', 0, -1.9, gz, 14, 0.7, 12);
    K.box('wood', 0, -1.5, gz, 13.4, 0.1, 11.4, 0, [3, 3]); for (const x of [-6.6, 6.6]) { K.box('steel', x, -0.9, gz, 0.08, 0.08, 11.4); for (let z = -5.4; z <= 5.4; z += 1.8) K.box('steel', x, -1.2, gz + z, 0.06, 0.7, 0.06); }
    K.box('white', 0, -0.2, gz + 4, 3.4, 2.4, 2.6); K.box('rust', 0, 1.05, gz + 4, 3.8, 0.15, 3); K.box('glass', 0, -0.1, gz + 2.68, 2.6, 1, 0.05);
  }
  function ship(K, cont) { // a feeder container ship moored alongside: hull, boot-top, accommodation, deck cargo
    const sh = new THREE.Shape(); sh.moveTo(-75, -12); sh.lineTo(48, -12); sh.quadraticCurveTo(70, -11, 76, 0); sh.quadraticCurveTo(70, 11, 48, 12); sh.lineTo(-75, 12); sh.lineTo(-75, -12);
    const ext = (d) => { const g = new THREE.ExtrudeGeometry(sh, {depth:d, bevelEnabled:false, curveSegments:10}); g.rotateX(-Math.PI / 2); return g; };
    K.geo('hull', ext(10.5), 0, -3.4, 0); K.geo('boot', ext(2.2), 0, -3.6, 0, 0, 0, 0, 1.004, 1, 1.004); K.geo('white', ext(0.35), 0, 6.75, 0, 0, 0, 0, 1.003, 1, 1.003); K.geo('deck', new THREE.ShapeGeometry(sh, 10).rotateX(-Math.PI / 2), 0, 7.12, 0);
    for (let x = -50; x <= 58; x += 13.4) { K.box('deck', x, 7.5, 0, 12.8, 0.8, 21.6); for (const z of [-10.6, -5.3, 0, 5.3, 10.6]) K.box('white', x + 6.7, 10.2, z, 0.18, 4.6, 0.18); K.box('white', x + 6.7, 12.4, 0, 0.3, 0.2, 21.6); K.box('white', x + 6.7, 9.6, 0, 0.12, 0.12, 21.6); }
    for (let x = -50; x <= 58; x += 13.4) { const tiers = (x > 40 ? 2 : 3) + (Math.random() * 3 | 0); for (let r = 0; r < 8; r++) { if (x > 50 && (r < 2 || r > 5)) continue; const h = tiers - (r === 0 || r === 7 ? 1 : 0) - (Math.random() < 0.15 ? 1 : 0); for (let t = 0; t < h; t++) cont.push([x, 9.2 + t * 2.6, -8.75 + r * 2.5, 0, 12.2, 2.6, 2.44, pk(CONT)]); } }
    K.box('super', -66, 16, 0, 12, 18, 20, 0, [16, 16]); K.box('super', -66, 26.6, 0, 10, 3.2, 26, 0, [16, 16]); K.box('glass', -60.9, 26.8, 0, 0.1, 1.4, 25.4); K.box('white', -66, 28.4, 0, 10.6, 0.4, 26.6);
    K.bar('white', V(-66, 28.4, 0), V(-66, 36, 0), 0.35); K.bar('white', V(-66, 34, -2.5), V(-66, 34, 2.5), 0.15); K.box('lamp', -66, 36.2, 0, 0.3, 0.3, 0.3);
    K.cyl('white', -72.5, 25, 0, 2.6, 12, 16); K.cyl('dark', -72.5, 31.2, 0, 2.7, 0.8, 16); K.cyl('boot', -72.5, 28, 0, 2.65, 1.8, 16);
    for (const z of [-10.5, 10.5]) K.box('yellow', -62, 12, z * 1.03, 6, 1.8, 1.6); K.bar('white', V(70, 9, 0), V(70, 20, 0), 0.4); K.box('white', 66, 8.6, 0, 6, 3, 14);
  }
  function brickWarehouse(K) { // local: front (-z) faces the river; 48 x 16 x 20
    K.box('brick', 0, 8, 0, 48, 16, 20, 0, [8, 8]); K.box('stone', 0, 16.4, 0, 48.8, 0.8, 20.8); K.box('brick', 0, 17.4, 0, 48.2, 1.2, 20.2, 0, [8, 8]); K.box('tar', 0, 17.9, 0, 47.6, 0.2, 19.6);
    for (const x of [-16, 0, 16]) { K.box('dark', x, 2.4, -10.05, 4.4, 4.8, 0.1); K.box('stone', x, 4.95, -10.1, 5, 0.4, 0.2); }
    K.box('stone', 0, 0.3, 0, 48.4, 0.6, 20.4);
  }
  function shed(K, w, d) { // gabled corrugated shed, walls 10 m, ridge along x
    const rise = d * 0.18; K.box('shed', 0, 5, 0, w, 10, d, 0, [16, 10]);
    const sl = Math.atan2(rise, d / 2), L = Math.hypot(d / 2 + 0.8, rise + 0.8 * Math.tan(sl)); for (const s of [-1, 1]) K.geo('roof', boxUVk(w + 1.2, 0.2, L, 3, 3), 0, 10 + rise / 2 - 0.1, s * d / 4, s * sl, 0, 0);
    const tri = new THREE.Shape(); tri.moveTo(-d / 2, 0); tri.lineTo(d / 2, 0); tri.lineTo(0, rise); const tg = new THREE.ShapeGeometry(tri), uv = tg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 16, uv.getY(i) / 10 + 0.3);
    K.geo('shed', tg, w / 2, 10, 0, 0, Math.PI / 2); K.geo('shed', tg, -w / 2, 10, 0, 0, -Math.PI / 2); K.box('dark', 0, 10 + rise + 0.15, 0, w + 1.2, 0.3, 0.5);
    for (let x = -w / 2 + 6; x < w / 2 - 3; x += 12) K.cyl('dark', x, 10 + rise + 0.7, 0, 0.5, 1, 10);
  }

  // ---------------------------------------------------------------- the bank
  function build() {
    const cont = [];
    // ground: concrete apron and yards, the quay wall with fenders and bollards, crane rails
    { const t = yardT(), m = stdMat({color:0xffffff, map:t.map.clone(), normalMap:t.normal.clone(), roughness:0.92}); m.map.repeat.set(1800 / 24, 750 / 24); m.normalMap.repeat.copy(m.map.repeat); m.map.needsUpdate = m.normalMap.needsUpdate = true; plane(-900, 900, FZ, 900, m, GY); }
    { const K = Kit(); K.box('conc', 0, -2.5, FZ - 0.6, 1800, 2.6, 1.2, 0, [16, 6]); K.box('stone', 0, GY + 0.08, FZ - 0.4, 1800, 0.35, 1.6, 0, [8, 8]);
      for (let x = -420; x <= 420; x += 9) { K.box('dark', x, -2.2, FZ - 1.45, 0.7, 2.2, 0.5); if ((x / 9 | 0) % 2 === 0) { K.cyl('dark', x + 4.5, GY + 0.55, FZ + 0.6, 0.26, 0.7, 10); K.cyl('dark', x + 4.5, GY + 0.95, FZ + 0.6, 0.36, 0.14, 10); } }
      for (const [x0, x1, za, zb] of [[-330, -60, 156, 176], [-90, 260, 154, 162]]) for (const z of [za, zb]) K.box('rope', (x0 + x1) / 2, GY + 0.06, z, x1 - x0, 0.14, 0.24);
      for (const [x0, x1, z] of [[-330, -60, 182.5], [-330, -60, 228], [-330, -60, 272], [-60, 300, 168]]) K.box('yellow', (x0 + x1) / 2, GY + 0.02, z, x1 - x0, 0.03, 0.22);
      place(K.build(), [[0, 0, 0]]); }
    // ship-to-shore cranes over the ship, one with its boom raised
    place(stsCrane(false), [[-225, GY, 156, 0, 1, 1, 1, 0x2a62b0], [-172, GY, 156, 0, 1, 1, 1, 0x2a62b0]], ['paint']);
    place(stsCrane(true), [[-118, GY, 156, 0, 1, 1, 1, 0x2a62b0]], ['paint']);
    { const K = Kit(); ship(K, cont); const G = K.build(); place(G, [[-180, 0, 138.5]]); for (const c of cont) { c[0] += -180; c[2] += 138.5; }
      const nm = new THREE.Mesh(new THREE.PlaneGeometry(26, 3.2), M('name')); nm.position.set(-128, 4.4, 138.5 - 12.05); nm.rotation.y = Math.PI; scene.add(nm); }
    // the old portal cranes along the quay, jibs slewed at rest
    place(luffCrane(), [[-74, GY, 158, -0.5], [-36, GY, 158, 0.35], [8, GY, 158, -0.15], [48, GY, 158, 2.7], [150, GY, 158, 0.6], [196, GY, 158, -0.3], [238, GY, 158, 0.1]].map((it, i) => [it[0], it[1], it[2], it[3], 1, 1, 1, [0xd9a43c, 0xc98f34, 0xb5472e, 0xd9a43c, 0xc98f34, 0xd9a43c, 0xb5472e][i]]), ['paint']);
    // lighters moored under them: one with sand, one with scrap
    { const K = Kit(); K.box('rust', 0, -2.4, 0, 30, 2.6, 9); K.box('dark', 0, -1.0, 0, 30.2, 0.3, 9.2); K.box('rust', 0, -0.5, 0, 26, 0.9, 7.2); K.box('white', -13, 0.6, 0, 3, 2.6, 4.5); K.box('glass', -11.48, 1.1, 0, 0.06, 0.9, 3.6); const G = K.build(); place(G, [[-40, 0, 145], [20, 0, 145.6, 0.02]]);
      const L = Kit(); for (let i = 0; i < 4; i++) L.cyl('sand', -6 + i * 6, 0.8, 0, 3.4, 2.6, 12, 0.15); const S = Kit(); for (let i = 0; i < 26; i++) S.box('scrap', R(-11, 11), R(0, 1.6), R(-2.8, 2.8), R(0.6, 3), R(0.3, 1.2), R(0.4, 2.4), R(0, 3));
      place(L.build(), [[-40, 0, 145]]); place(S.build(), [[20, 0, 145.6]]); }
    // the container yard: blocks of stacks with gantries over them, trailers waiting
    for (const bx of [-318, -250, -182, -114]) for (const bz of [188, 234]) for (let b = 0; b < 4; b++) for (let r = 0; r < 6; r++) { const h = Math.random() < 0.12 ? 0 : 1 + (Math.random() * 4 | 0); for (let t = 0; t < h; t++) cont.push([bx + b * 13 + 6.1, GY + 1.3 + t * 2.6, bz + r * 2.9, 0, 12.2, 2.6, 2.44, pk(CONT)]); }
    place(rtg(), [[-286, GY, 197, 0, 1, 1, 1, 0x2a62b0], [-160, GY, 243, 0, 1, 1, 1, 0x2a62b0], [-224, GY, 243, 0, 1, 1, 1, 0xd8dce0]], ['paint']);
    { const K = Kit(); K.box('dark', 0, 0.6, 0, 13, 0.4, 2.3); for (const x of [-5, -3.8, 4.8]) for (const z of [-1, 1]) K.cyl('rope', x, 0.5, z, 0.5, 0.35, 10); K.box('paint', 7.9, 1.9, 0, 2.4, 2.8, 2.5); K.box('glass', 9.12, 2.4, 0, 0.06, 1.1, 2.1); K.box('dark', 7.9, 0.5, 0, 2.4, 0.8, 2.3);
      const tr = [[-300, 182.6, 0], [-205, 182.6, Math.PI], [-120, 179, 0], [-40, 168, 0], [120, 190, 1.4], [-260, 228.5, 0]]; place(K.build(), tr.map(([x, z, r], i) => [x, GY, z, r, 1, 1, 1, [0xc8372d, 0xe8e6e0, 0x2a62b0, 0xc8372d, 0xe8b020, 0xe8e6e0][i]]), ['paint']);
      tr.forEach(([x, z, r]) => cont.push([x + Math.cos(r) * -0.4, GY + 2.15, z, r, 12.2, 2.6, 2.44, pk(CONT)])); }
    { const k = Kit(); k.cyl('white', 0, 15, 0, 0.35, 30, 10, 0.6); k.box('dark', 0, 30.2, 0, 3.4, 0.5, 3.4); for (const [dx, dz] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) k.box('lamp', dx, 29.8, dz, 0.8, 0.3, 0.8);
      place(k.build(), [[-300, 280], [-200, 280], [-100, 280], [-280, 214], [-140, 214]].map(([x, z]) => [x, GY, z])); }
    // the transporter bridge, crossing the river on the east side
    { const K = Kit(); transporter(K); place(K.build(), [[100, 0, 73]]); }
    // brick warehouses of the old docks facing the river, corrugated sheds behind
    { const K = Kit(); brickWarehouse(K); place(K.build(), [[-20, GY, 184, 0, 1, 1, 1, 0xffffff], [40, GY, 184, 0, 1, 1, 1, 0xf0e4dc], [250, GY, 186, 0, 1, 1, 1, 0xe8dcd0]], ['brick']); }
    { const SH = [[40, 24], [30, 20], [56, 30]].map(([w, d]) => { const K = Kit(); shed(K, w, d); return {G:K.build(), w, d, items:[]}; }), TINT = [0xffffff, 0xd8e4ec, 0xe4ecd8, 0xece0d0, 0xf0d8c8, 0xd8d8d0, 0xc8d8e8];
      const free = (x, z, w, d) => !(x + w / 2 > -340 && x - w / 2 < -40 && z - d / 2 < 280) && !(x + w / 2 > 135 && x - w / 2 < 210 && z - d / 2 < 222) && !(x + w / 2 > 82 && x - w / 2 < 118 && z - d / 2 < 200) && !(x > 300 && z < 340) && !(x < -340 && z < 340);
      for (let z = 214; z < 520; z += 38) for (let x = -430; x < 430;) { const s = SH[Math.random() * 3 | 0], cx = x + s.w / 2 + R(0, 4), cz = z + R(-3, 3); if (free(cx, cz, s.w, s.d) && Math.random() < 0.85) s.items.push([cx, GY, cz, Math.random() < 0.2 ? Math.PI / 2 : 0, 1, 1, 1, pk(TINT)]); x += s.w + R(4, 12); }
      for (const [x, z] of [[-60, 178], [110, 214], [300, 182]]) SH[1].items.push([x, GY, z, 0, 1, 1, 1, pk(TINT)]);
      for (const s of SH) if (s.items.length) place(s.G, s.items, ['shed']); }
    // the grain silos with their head house and the conveyor down to the quay
    { const K = Kit(); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const x = i * 8.8, z = j * 8.8; K.geo('conc', cyl(1, 24, false), x, 14 - 1.2, z, 0, 0, 0, 4.3, 28, 4.3); K.cyl('conc', x, 28.2, z, 4.4, 1.6, 24, 0.25); }
      K.box('conc', 17.6, 30.5, 4.4, 40, 3.2, 3.4, 0, [6, 6]); for (let x = 0; x < 36; x += 3) K.box('glass', x, 30.6, 2.68, 1.4, 1, 0.06);
      K.box('conc', 44, 21, 4.4, 9, 44, 10, 0, [6, 6]); for (let y = 6; y < 42; y += 4.4) K.box('glass', 44, y, -0.62, 3.6, 1.6, 0.06); K.box('tar', 44, 43.2, 4.4, 9.6, 0.4, 10.6);
      K.bar('steel', V(44, 34, -0.6), V(44, 9, -30), 2.2, 2.6); K.bar('steel', V(44, 9, -30), V(44, 0, -30), 0.8); K.box('white', 44, 34.6, -1.6, 3, 3, 2.4); place(K.build(), [[150, GY, 196]]); }
    // oil tanks of the Dock Sud side, both ends of the bank
    { const K = Kit(); K.cyl('tank', 0, 0.5, 0, 1, 1, 32); K.cyl('tank', 0, 1.04, 0, 1.01, 0.08, 32, 0.08); K.cyl('dark', 0, 0.98, 0, 1.02, 0.02, 32, 1, true); const items = [];
      for (const [x, z, r, h] of [[322, 200, 14, 14], [358, 200, 12, 15], [394, 202, 14, 13], [322, 244, 12, 16], [360, 248, 15, 14], [400, 246, 11, 12], [330, 290, 14, 13], [372, 296, 13, 15], [-360, 190, 13, 14], [-396, 190, 11, 12], [-372, 234, 14, 15], [-404, 272, 12, 13]]) items.push([x, GY, z, R(0, 6), r, h, r]);
      place(K.build(), items); }
    // brick chimneys
    { const K = Kit(); K.geo('brickc', cyl(0.62, 16, false), 0, 0.5, 0); K.cyl('dark', 0, 0.86, 0, 0.72, 0.012, 16, 1, true); K.cyl('dark', 0, 0.995, 0, 0.66, 0.012, 16, 1, true); K.cyl('dark', 0, 0.995, 0, 0.6, 0.01, 16);
      place(K.build(), [[-8, GY, 238, 0, 2.6, 46, 2.6], [70, GY, 262, 0, 2.2, 38, 2.2], [146, GY, 296, 0, 2.8, 52, 2.8], [236, GY, 232, 0, 2.2, 40, 2.2], [-210, GY, 306, 0, 2.6, 44, 2.6], [20, GY, 330, 0, 2.4, 42, 2.4]]); }
    // every container on this bank in one draw call
    { const im = new THREE.InstancedMesh(contGeo(), M('cont'), cont.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
      cont.forEach((c, i) => { e.set(0, c[3], 0); q.setFromEuler(e); m.compose(v.set(c[0], c[1], c[2]), q, s.set(c[4], c[5], c[6])); im.setMatrixAt(i, m); im.setColorAt(i, lin(c[7])); });
      im.instanceColor.needsUpdate = true; im.castShadow = false; im.receiveShadow = true; im.frustumCulled = false; scene.add(im); }
  }
  return {build, contGeo, contMat, Kit, place, boxUVk, cv, tx, nrm, speck, streaks, paintT, V};
})();
