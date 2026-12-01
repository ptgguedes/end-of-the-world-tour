'use strict';
/* =====================================================================
   Tangshan / Beijing hutong pieces built from real members: curved tiled
   roofs (hip, pyramid or gable) with eave tiles, fascia, ridges and painted
   rafters under them; tiled wall copings; a lakeside pavilion (ting) with
   painted beams, brackets, fretwork and benches; lacquered lantern posts;
   the canopied pleasure boats of the lake. Uses BAPORT's kit.
   ===================================================================== */
const CNP = (() => {
  const B = BAPORT, V = B.V, R = (a, b) => a + Math.random() * (b - a), cache = {}, once = (k, f) => cache[k] || (cache[k] = f());

  // ---------------------------------------------------------------- textures
  // glazed or fired tiles: pan tiles (concave) between rolls (convex), courses overlapping down the slope; v runs down the slope
  const tileT = (base, glaze) => once('tile' + base, () => { const c = B.cv(256, 256, (g, w, h) => {
    const [r0, g0, b0] = [1, 3, 5].map(i => parseInt(base.slice(i, i + 2), 16));
    for (let col = 0; col < 8; col++) for (let x = 0; x < 32; x++) { const roll = col % 2, k = roll ? 0.62 + 0.55 * Math.sin(Math.PI * (x + 0.5) / 32) : 0.5 + 0.22 * Math.cos(Math.PI * ((x + 0.5) / 32 - 0.5)) - (x < 2 || x > 29 ? 0.18 : 0);
      g.fillStyle = `rgb(${Math.min(255, r0 * k) | 0},${Math.min(255, g0 * k) | 0},${Math.min(255, b0 * k) | 0})`; g.fillRect(col * 32 + x, 0, 1, h); }
    for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) { const y = row * 32; g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${R(0, glaze ? 0.08 : 0.1).toFixed(3)})`; g.fillRect(col * 32, y, 32, 32);
      const gr = g.createLinearGradient(0, y, 0, y + 9); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(col * 32, y, 32, 9);
      g.fillStyle = glaze ? 'rgba(255,255,255,.25)' : 'rgba(255,255,255,.1)'; g.fillRect(col * 32 + (col % 2 ? 9 : 2), y + 30, col % 2 ? 14 : 28, 2); }
    if (!glaze) B.speck(g, 0, 0, w, h, 900, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.06)', 'rgba(90,110,60,.12)'], [1, 3]); else for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect((Math.random() * 4 | 0) * 64 + 44, Math.random() * h, 3, R(4, 14)); }
  }); return {map:B.tx(c), normal:B.nrm(c, 3)}; });
  // underside of the eaves: painted round rafters (green, blue ends) over red boards
  const rafterT = () => once('raf', () => B.tx(B.cv(128, 128, (g, w, h) => { g.fillStyle = '#7a2418'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 10, 0); gr.addColorStop(0, '#1d4a3a'); gr.addColorStop(0.5, '#3a8a6a'); gr.addColorStop(1, '#1d4a3a'); g.fillStyle = gr; g.fillRect(x + 3, 0, 10, h); g.fillStyle = '#2a4e9a'; g.fillRect(x + 3, h - 14, 10, 14); g.fillStyle = '#e8d8a0'; g.fillRect(x + 6, h - 10, 4, 4); }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); })));
  // the painted beams (caihua): blue and green fields, a gold-edged medallion in the middle, chevrons at the ends
  const beamT = () => once('beam', () => B.tx(B.cv(512, 64, (g, w, h) => { g.fillStyle = '#245a48'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f3f7a'; g.fillRect(96, 0, w - 192, h);
    g.strokeStyle = '#e0b850'; g.lineWidth = 3; g.beginPath(); g.ellipse(w / 2, h / 2, 120, 24, 0, 0, 7); g.stroke(); g.fillStyle = '#2e6a8a'; g.beginPath(); g.ellipse(w / 2, h / 2, 116, 20, 0, 0, 7); g.fill(); g.fillStyle = '#e8d8a8'; g.beginPath(); g.ellipse(w / 2, h / 2, 60, 10, 0, 0, 7); g.fill(); g.fillStyle = '#c8402a'; g.beginPath(); g.ellipse(w / 2, h / 2, 26, 6, 0, 0, 7); g.fill();
    for (const s of [0, 1]) { const x0 = s ? w - 96 : 0; for (let k = 0; k < 4; k++) { g.strokeStyle = k % 2 ? '#f0f0e8' : '#e0b850'; g.lineWidth = 3; g.beginPath(); const x = x0 + 20 + k * 18; g.moveTo(s ? x + 12 : x, 4); g.lineTo(s ? x : x + 12, h / 2); g.lineTo(s ? x + 12 : x, h - 4); g.stroke(); } }
    g.fillStyle = '#e0b850'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); g.fillRect(94, 0, 3, h); g.fillRect(w - 97, 0, 3, h); B.speck(g, 0, 0, w, h, 300, ['rgba(0,0,0,.1)', 'rgba(255,255,255,.06)'], [1, 2]); })));
  // fretwork frieze hung under the beams
  const fretT = () => once('fret', () => B.tx(B.cv(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#9a2a1a'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 6);
    for (let x = 10; x < w - 20; x += 24) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 18, 10); g.lineTo(x + 18, 30); g.lineTo(x + 6, 30); g.lineTo(x + 6, 20); g.lineTo(x + 12, 20); g.stroke(); g.beginPath(); g.moveTo(x, 54); g.lineTo(x + 18, 54); g.lineTo(x + 18, 40); g.stroke(); } })));
  const stoneT = () => once('stone', () => { const c = B.cv(256, 256, (g, w, h) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = R(-10, 8); g.fillStyle = `rgb(${200 + v | 0},${198 + v | 0},${190 + v | 0})`; g.fillRect(x * 64, y * 64, 64, 64); }
    B.speck(g, 0, 0, w, h, 4000, ['rgba(0,0,0,.06)', 'rgba(255,255,255,.08)'], [1, 2]); for (let k = 0; k <= 4; k++) { g.fillStyle = 'rgba(70,66,60,.6)'; g.fillRect(k * 64 - 1, 0, 2, h); g.fillRect(0, k * 64 - 1, w, 2); } }); return {map:B.tx(c), normal:B.nrm(c, 1.5)}; });
  const marbleT = () => once('marble', () => B.tx(B.cv(256, 256, (g, w, h) => { g.fillStyle = '#ecebe4'; g.fillRect(0, 0, w, h); for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(120,120,125,${R(0.05, 0.16).toFixed(2)})`; g.lineWidth = R(0.5, 2); g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += R(-14, 14); y += R(8, 20); g.lineTo(x, y); } g.stroke(); } B.speck(g, 0, 0, w, h, 1500, ['rgba(0,0,0,.04)', 'rgba(255,255,255,.1)'], [1, 2]); })));
  const lacqT = () => once('lacq', () => B.tx(B.cv(64, 256, (g, w, h) => { g.fillStyle = '#a01e16'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x++) { g.fillStyle = `rgba(${x > 20 && x < 30 ? '255,220,200,.16' : '0,0,0,' + (0.02 + Math.random() * 0.04).toFixed(3)})`; g.fillRect(x, 0, 1, h); } B.streaks(g, 0, 0, w, h, 6, 'rgba(40,10,5,.25)'); for (let i = 0; i < 25; i++) { g.fillStyle = 'rgba(60,20,10,.3)'; g.fillRect(Math.random() * w, h - Math.random() * 40, R(1, 4), R(1, 3)); } })));
  const woodT = () => once('woodc', () => B.tx(B.cv(128, 128, (g, w, h) => { g.fillStyle = '#6a4228'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,220,180'},${R(0.02, 0.1).toFixed(3)})`; g.fillRect(0, y, w, 1); } for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 1); } })));
  const plaqueT = (txt) => once('plq' + txt, () => B.tx(B.cv(256, 80, (g, w, h) => { g.fillStyle = '#e0b850'; g.fillRect(0, 0, w, h); g.fillStyle = '#1d3a72'; g.fillRect(6, 6, w - 12, h - 12); g.strokeStyle = '#e0b850'; g.lineWidth = 2; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = '#f0d070'; g.font = 'bold 44px "Noto Serif SC", "Songti SC", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2); })));

  const MAT = {}, PAL = {grey:'#5e6064', green:'#3c8a5c', yellow:'#d8a83a'};
  const M = (k) => MAT[k] || (MAT[k] = (() => {
    if (k.startsWith('tile:')) { const nm = k.slice(5), t = tileT(PAL[nm], nm !== 'grey'); return stdMat({color:0xffffff, map:t.map, normalMap:t.normal, normalScale:new THREE.Vector2(1.2, 1.2), roughness:nm === 'grey' ? 0.8 : 0.32, metalness:nm === 'grey' ? 0 : 0.1}); }
    if (k.startsWith('ridge:')) return stdMat({color:{grey:0x45474b, green:0x2e6a48, yellow:0xb88a28}[k.slice(6)], map:B.paintT(), roughness:0.6});
    return ({under:() => stdMat({map:rafterT(), roughness:0.8, side:THREE.BackSide}), eave:() => stdMat({color:0x2e3034, roughness:0.7}), eaveR:() => stdMat({color:0x8a2216, map:lacqT(), roughness:0.45}),
      cap:() => stdMat({color:0x3a3c40, roughness:0.7}), beam:() => stdMat({map:beamT(), roughness:0.55}), fret:() => stdMat({map:fretT(), transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.5}),
      lacq:() => stdMat({map:lacqT(), roughness:0.35, metalness:0.05}), gold:() => stdMat({color:0xd8a840, roughness:0.3, metalness:0.8}), green:() => stdMat({color:0x2a6a4a, roughness:0.5}),
      floor:() => { const t = stoneT(); return stdMat({map:t.map, normalMap:t.normal, roughness:0.85}); }, marble:() => stdMat({map:marbleT(), roughness:0.55}), wood:() => stdMat({map:woodT(), roughness:0.75}),
      gable:() => brickMat(), stone:() => stdMat({color:0x9a968c, map:B.paintT(), roughness:0.9}), dark:() => stdMat({color:0x1e1c1a, roughness:0.7}),
      hull:() => stdMat({map:woodT(), color:0xb07a50, roughness:0.6}), lantern:() => stdMat({color:0xd8201a, emissive:0xff3010, emissiveIntensity:0.45, roughness:0.6}), canopyB:() => stdMat({color:0x2a4e8a, roughness:0.6}),
      plaque:() => stdMat({map:plaqueT('望湖亭'), roughness:0.5}), rope:() => stdMat({color:0x2a2a2a, roughness:0.8})})[k](); })());
  let brickMat = () => stdMat({color:0x8a8c90});   // the phase hands in its own grey brick
  const place = (G, items, tinted) => B.place(G, items, tinted, M);

  // ---------------------------------------------------------------- the curved roof
  // hip (rl = ax - az), pyramid (ax = az) or gable (o.gable): concave slope, eaves lifting at the corners; faces built one by one so tiles run straight down each slope
  function roof(K, ax, az, H, y0, o = {}) {
    const tile = 'tile:' + (o.tile || 'grey'), gable = !!o.gable, rl = gable ? ax : Math.max(0, ax - az), lift = o.lift || 0, p = o.p || 1.6, tw = o.tw || 2, tl = o.tl || 1.2;
    const Y = (x, z) => { const s = gable ? Math.abs(z) / az : Math.min(1, Math.max((Math.abs(x) - rl) / az, Math.abs(z) / az)); return y0 + H * Math.pow(Math.max(0, 1 - s), p) + lift * Math.pow((Math.abs(x) / ax) * (Math.abs(z) / az), 5) * (gable ? 0.4 : 1); };
    const faces = [[V(-ax, 0, az), V(ax, 0, az), V(-rl, 0, 0), V(rl, 0, 0), 'x'], [V(ax, 0, -az), V(-ax, 0, -az), V(rl, 0, 0), V(-rl, 0, 0), 'x']];
    if (!gable) faces.push([V(ax, 0, az), V(ax, 0, -az), V(rl, 0, 0), V(rl, 0, 0), 'z'], [V(-ax, 0, -az), V(-ax, 0, az), V(-rl, 0, 0), V(-rl, 0, 0), 'z']);
    const sl = Math.hypot(az, H), n = 12, m = Math.max(4, Math.round(2 * ax / 0.8));
    for (const [A, Bp, A0, B0, ax2] of faces) { const pos = [], uv = [], idx = [], mm = ax2 === 'x' ? m : Math.max(4, Math.round(2 * az / 0.8));
      for (let i = 0; i <= n; i++) for (let j = 0; j <= mm; j++) { const s = i / n, t = j / mm, top = A0.clone().lerp(B0, t), bot = A.clone().lerp(Bp, t), P = top.lerp(bot, s); pos.push(P.x, Y(P.x, P.z), P.z); uv.push((ax2 === 'x' ? P.x : P.z) / tw, s * sl / tl); }
      for (let i = 0; i < n; i++) for (let j = 0; j < mm; j++) { const a = i * (mm + 1) + j, b = a + 1, c = a + mm + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
      if (g.attributes.normal.getY(n * (mm + 1) + (mm >> 1)) < 0) { g.setIndex(idx.map((v, k) => k % 3 === 1 ? idx[k + 1] : k % 3 === 2 ? idx[k - 1] : v)); g.computeVertexNormals(); }
      K.geo(tile, g); if (o.under !== false) K.geo('under', g, 0, -0.12, 0);
      // fascia and the row of eave tiles along this face
      const eave = (t) => { const P = A.clone().lerp(Bp, t); return V(P.x, Y(P.x, P.z) - 0.1, P.z); }, ne = Math.max(6, Math.round(A.distanceTo(Bp) / 0.5));
      for (let j = 0; j < ne; j++) K.bar(o.fascia || 'eave', eave(j / ne), eave((j + 1) / ne), 0.2, 0.32);
      const out = V(Math.sign(A.x + Bp.x) * (ax2 === 'z'), 0, Math.sign(A.z + Bp.z) * (ax2 === 'x'));
      for (let j = 1; j < ne * 2; j++) { const P = eave(j / (ne * 2)); K.geo(o.capK || 'cap', capG(), P.x + out.x * 0.1, P.y + 0.1, P.z + out.z * 0.1, ax2 === 'x' ? Math.PI / 2 : 0, 0, ax2 === 'x' ? 0 : Math.PI / 2, 0.07, 0.06, 0.07); }
    }
    // ridges: the main ridge with raised ends, hips running to the lifted corners
    const rk = 'ridge:' + (o.tile || 'grey');
    if (rl > 0) { K.bar(rk, V(-rl - (gable ? 0.2 : 0), y0 + H + 0.1, 0), V(rl + (gable ? 0.2 : 0), y0 + H + 0.1, 0), 0.3, 0.36); for (const s of [-1, 1]) { const e = V(s * (rl + (gable ? 0.2 : 0)), y0 + H + 0.1, 0); K.bar(rk, e, e.clone().add(V(s * 0.25, 0.45, 0)), 0.26); } }
    if (!gable) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let prev = null; for (let k = 0; k <= 10; k++) { const t = k / 10, x = sx * (rl + (ax - rl) * t), z = sz * az * t, P = V(x, Y(x, z) + 0.12, z); if (prev) K.bar(rk, prev, P, 0.2, 0.24); prev = P; } K.bar(rk, prev, prev.clone().add(V(sx * 0.35, 0.42, sz * 0.35)), 0.16); }
    if (gable) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { let prev = null; for (let k = 0; k <= 8; k++) { const z = sz * az * k / 8, P = V(sx * (ax + 0.02), Y(sx * ax, z) + 0.1, z); if (prev) K.bar(rk, prev, P, 0.18, 0.22); prev = P; } }
    return Y;
  }
  const capG = () => once('capG', () => new THREE.CylinderGeometry(1, 1, 1, 8));

  // ---------------------------------------------------------------- pieces
  const roofs = {};   // the hutong roofs, instanced by size
  function hallRoof(x, z, w, d, h, rot = 0) { const key = [w, d, h].join('|'); if (!roofs[key]) { const K = B.Kit(), ax = w / 2 + 0.45, az = d / 2 + 0.75, H = az * 0.52, y0 = h + 0.02;
      const Y = roof(K, ax, az, H, y0, {gable:true, tile:'grey', lift:0.25, p:1.35, tw:2, tl:1.1});
      for (const sx of [-1, 1]) { const sh = new THREE.Shape(); sh.moveTo(-d / 2, h); for (let k = 0; k <= 12; k++) { const zz = -d / 2 + d * k / 12; sh.lineTo(zz, Y(w / 2, zz) - 0.02); } sh.lineTo(d / 2, h); const g = new THREE.ShapeGeometry(sh), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 4, uv.getY(i) / 4); K.geo('gable', g, sx * w / 2, 0, 0, 0, sx * Math.PI / 2); }
      roofs[key] = {G:K.build(), items:[]}; } roofs[key].items.push([x, 0, z, rot]); }
  const caps = [];
  function wallCap(x, z, w, d, h) { caps.push([x, z, w, d, h]); }   // a tiled coping on a courtyard wall
  function flush(bm) { if (bm) brickMat = () => bm;
    for (const k in roofs) if (roofs[k].items.length) { place(roofs[k].G, roofs[k].items); roofs[k].items = []; }
    if (caps.length) { const K = B.Kit(); for (const [x, z, w, d, h] of caps) { const along = w >= d, L = (along ? w : d) + 0.2, t = along ? d : w, sw = t / 2 + 0.32, a = 0.42;
        for (const s of [-1, 1]) { const g = B.boxUVk(L, 0.07, sw, 2, 1.1); g.rotateX(s * a); g.translate(0, h + 0.3 - Math.sin(a) * sw / 2, s * Math.cos(a) * sw / 2); K.geo('tile:grey', g, x, 0, z, 0, along ? 0 : Math.PI / 2);
          const f = new THREE.BoxGeometry(L, 0.12, 0.14); f.translate(0, h + 0.22 - Math.sin(a) * sw, s * Math.cos(a) * sw); K.geo('eave', f, x, 0, z, 0, along ? 0 : Math.PI / 2); }
        const rg = new THREE.BoxGeometry(L + 0.1, 0.2, 0.24); rg.translate(0, h + 0.36, 0); K.geo('ridge:grey', rg, x, 0, z, 0, along ? 0 : Math.PI / 2);
        const band = new THREE.BoxGeometry(L - 0.2, 0.18, t + 0.12); band.translate(0, h + 0.05, 0); K.geo('cap', band, x, 0, z, 0, along ? 0 : Math.PI / 2); }
      place(K.build(), [[0, 0, 0]]); caps.length = 0; }
  }
  function pavilion(x, z, ry = 0) { // square lakeside ting: marble plinth and steps, lacquered columns on stone drums, benches, painted beams, fretwork, brackets, a green glazed pyramid roof with a gold finial
    const K = B.Kit(), c = 2.4, top = 3.3;
    K.box('marble', 0, 0.2, 0, 6.9, 0.4, 6.9, 0, [3, 3]); K.box('marble', 0, 0.43, 0, 6.6, 0.06, 6.6, 0, [3, 3]); K.box('floor', 0, 0.465, 0, 6.3, 0.02, 6.3, 0, [4, 4]);
    for (const [y, zz, dd] of [[0.13, 3.75, 0.6], [0.07, 4.25, 0.45]]) K.box('marble', 0, y, zz, 2.6, y * 2, dd, 0, [3, 3]);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const px = sx * c, pz = sz * c; K.cyl('marble', px, 0.58, pz, 0.3, 0.22, 16); K.cyl('lacq', px, 0.69 + (top - 0.69) / 2, pz, 0.17, top - 0.69, 16, 0.9); K.cyl('gold', px, top - 0.05, pz, 0.18, 0.08, 16); }
    // benches with leaning back rails (meirenkao) on three sides
    for (const [ax, sgn] of [['x', -1], ['z', -1], ['z', 1]]) { const P = (u, off, y) => ax === 'x' ? V(u, y, sgn * (c + off)) : V(sgn * (c + off), y, u);
      const seat = ax === 'x' ? [0, 0.98, sgn * (c - 0.05), 2 * c - 0.3, 0.08, 0.42] : [sgn * (c - 0.05), 0.98, 0, 0.42, 0.08, 2 * c - 0.3]; K.box('wood', ...seat);
      for (let u = -c + 0.3; u <= c - 0.3; u += 0.6) K.bar('lacq', P(u, -0.05, 0.47), P(u, -0.05, 0.94), 0.09);
      for (let u = -c + 0.25; u <= c - 0.25; u += 0.22) K.bar('lacq', P(u, 0.12, 1.02), P(u, 0.34, 1.5), 0.04);
      K.bar('lacq', P(-c + 0.15, 0.34, 1.52), P(c - 0.15, 0.34, 1.52), 0.07); K.bar('lacq', P(-c + 0.15, 0.13, 1.04), P(c - 0.15, 0.13, 1.04), 0.06); }
    // beams, frieze and brackets on all four sides
    for (const [ry2, sx, sz] of [[0, 0, 1], [0, 0, -1], [Math.PI / 2, 1, 0], [Math.PI / 2, -1, 0]]) { const bx = sx * c, bz = sz * c;
      K.box('beam', bx, top + 0.16, bz, 2 * c + 0.3, 0.32, 0.24, ry2); K.box('beam', bx, top - 0.32, bz, 2 * c - 0.3, 0.16, 0.16, ry2);
      const fr = new THREE.PlaneGeometry(2 * c - 0.36, 0.34); K.geo('fret', fr, bx, top - 0.57, bz, 0, ry2);
      for (let u = -c + 0.25; u <= c - 0.2; u += 0.5) { const ox = ry2 ? 0 : u, oz = ry2 ? u : 0; K.box(Math.round(u * 2) % 2 ? 'green' : 'lacq', bx + ox, top + 0.42, bz + oz, 0.2, 0.2, 0.2); K.box('gold', bx + ox, top + 0.56, bz + oz, 0.3, 0.08, 0.3); } }
    K.box('lacq', 0, top + 0.68, 0, 2 * c + 0.7, 0.14, 2 * c + 0.7);
    const Y = roof(K, 3.6, 3.6, 2.5, top + 0.72, {tile:'green', lift:0.55, p:1.75, tw:2, tl:1.2, fascia:'eaveR', capK:'ridge:green'});
    const tp = top + 0.72 + 2.5; K.cyl('gold', 0, tp + 0.2, 0, 0.26, 0.4, 14, 0.6); K.geo('gold', new THREE.SphereGeometry(0.24, 14, 10), 0, tp + 0.55, 0); K.cyl('gold', 0, tp + 0.95, 0, 0.08, 0.6, 10, 0.2);
    K.geo('plaque', new THREE.PlaneGeometry(1.5, 0.46), 0, top - 0.02, c + 0.17);
    place(K.build(), [[x, 0, z, ry]]);
  }
  function lanternPosts(pts) { // lacquered posts on stone bases, a gold cap and a bracket for the lantern cord
    const K = B.Kit(); K.box('stone', 0, 0.16, 0, 0.42, 0.32, 0.42); K.box('stone', 0, 0.36, 0, 0.3, 0.1, 0.3); K.cyl('lacq', 0, 2.75, 0, 0.085, 4.8, 12, 0.85); K.cyl('gold', 0, 5.2, 0, 0.1, 0.12, 12); K.cyl('gold', 0, 5.36, 0, 0.12, 0.22, 12, 0.2);
    K.bar('dark', V(0, 4.98, 0), V(0, 4.98, -2.65), 0.05); K.bar('dark', V(0, 4.45, 0), V(0, 4.95, -0.9), 0.04); K.cyl('gold', 0, 4.98, -2.65, 0.05, 0.12, 8);
    place(K.build(), pts.map(([x, z]) => [x, 0, z, 0]));
  }
  const BOAT = {};
  function boat(blue) { // Houhai pleasure boat: lofted wooden hull with a raised bow and stern, a lacquered gunwale, benches, a canopy on red posts with a tiled roof, red lanterns
    const k = blue ? 'b' : 'r'; if (!BOAT[k]) { const K = B.Kit(), L = 3.4, pos = [], uv = [], idx = [], N = 16;
      const sec = (t) => { const a = Math.abs(t), w = 1.15 * Math.sqrt(Math.max(0.02, 1 - Math.pow(a, 2.4))) + 0.12, top = 0.55 + 0.45 * Math.pow(a, 3), bot = -0.3 + 0.35 * Math.pow(a, 2); return [w, top, bot]; };
      for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, x = t * L, [w, top, bot] = sec(t); for (const [zz, yy] of [[-w, top], [-w * 0.75, bot], [w * 0.75, bot], [w, top]]) { pos.push(x, yy, zz); uv.push(x / 2, yy + zz); } }
      for (let i = 0; i < N; i++) for (let q = 0; q < 3; q++) { const a = i * 4 + q, b = a + 1, c2 = a + 4, d = c2 + 1; idx.push(a, b, c2, b, d, c2); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); K.geo('hull', g);
      const gun = (i) => { const t = -1 + 2 * i / N, [w, top] = sec(t); return [V(t * L, top + 0.04, -w), V(t * L, top + 0.04, w)]; }; for (let i = 0; i < N; i++) { const [a1, b1] = gun(i), [a2, b2] = gun(i + 1); K.bar('lacq', a1, a2, 0.1, 0.14); K.bar('lacq', b1, b2, 0.1, 0.14); }
      K.box('wood', 0, 0.12, 0, 2 * L - 1.4, 0.06, 1.9, 0, [1, 1]); for (const s of [-1, 1]) K.box('wood', 0.2, 0.5, s * 0.8, 3.6, 0.06, 0.36); K.box('wood', 0.2, 0.32, 0, 3.6, 0.06, 0.4);
      for (const px of [-1.6, 1.9]) for (const s of [-1, 1]) K.cyl('lacq', px, 1.25, s * 0.95, 0.06, 2.2, 10);
      roof(K, 2.25, 1.35, 0.6, 2.32, {gable:true, tile:blue ? 'green' : 'grey', lift:0.3, p:1.3, tw:1.5, tl:0.8, under:true});
      for (const px of [-1.6, 1.9]) for (const s of [-1, 1]) { K.bar('rope', V(px, 2.3, s * 1.2), V(px, 2.0, s * 1.2), 0.02); K.geo('lantern', new THREE.SphereGeometry(0.16, 10, 8), px, 1.88, s * 1.2, 0, 0, 0, 1, 0.9, 1); }
      BOAT[k] = K.build(); }
    const grp = new THREE.Group(); for (const key in BOAT[k]) { const m = new THREE.Mesh(BOAT[k][key], M(key)); m.castShadow = true; m.receiveShadow = true; grp.add(m); } grp.rotation.y = Math.PI / 2; const o = new THREE.Group(); o.add(grp); return o;
  }
  return {pavilion, hallRoof, wallCap, flush, lanternPosts, boat, M};
})();
