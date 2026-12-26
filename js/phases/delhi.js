'use strict';
/* =====================================================================
   FASE 6 — DÉLHI · Connaught Place → Jantar Mantar · Dezembro 2027
   O movimento jovem das "baratas" (nascido como piada nas redes) marcou
   um protesto pacífico em Jantar Mantar por provas limpas, educação e
   emprego. Rachana dirige o ônibus fretado pelos estudantes pelo trânsito
   caótico: pega estudantes nos pontos e os leva ao protesto antes que as
   barreiras e as estações de metrô fechadas impeçam a chegada.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const PI2 = Math.PI / 2, LX = 150, LZ = 160, CAP = 8;
  const DEST = new THREE.Vector3(0, 0, -136);
  const CP = new THREE.Vector3(0, 0, 60), RING = 26; // Connaught Place roundabout (ring road from r=20 to r=32)
  // bus stops: pick-up point on the lane [px, pz] and shelter on the pavement [sx, sz]
  const STOPS = [[4, 140, 10.6, 140], [-4, -70, -10.6, -70], [128, 4, 128, 10.6], [-128, -4, -128, -10.6], [30, -4, 30, -10.6], [-30, 4, -30, 10.6], [128, 114, 128, 118.6], [-128, 114, -128, 118.6], [130, -114, 130, -118.6], [-99, -76, -103.6, -76], [99, 56, 103.6, 56], [-91, 140, -86.4, 140], [91, -140, 86.4, -140], [-60, 64, -60, 68.6]];
  // police barricades: chokepoints across the roads [x, z, axis the bar runs along, length]
  const BARS = [[0, -50, 'x', 16], [0, 100, 'x', 16], [50, 0, 'z', 16], [-50, 0, 'z', 16], [95, -60, 'x', 12], [-95, 60, 'x', 12], [50, 110, 'z', 12], [-50, -110, 'z', 12]];
  const P = {
    npcRegion:'del', npcGeneric:false, // NPC models: this map's own cast first (npc_del_<kind>_<f|m>), then the shared cast
    id:'delhi', cine:true, flag:'in', music:'hindustani', callMode:'video', need:20, stealth:false, keepVehicle:true, touch:['mega'],
    sky:{top:0x2f7fd6, bot:0xbfe0f6, fog:0xcfe4f2, sunPos:[-260, 420, -900], clouds:5, hemi:0.62, sun:2.3, sunColor:0xfff4dc},
    hero:{glb:'models/hero_delhi.glb', noPack:true, female:true, skin:0xb27a52, eye:0x2a1a10, hair:0x0d0b0a, style:'pony', top:0xe8b84a, longSleeve:true, legs:0x2a3a5a, shoes:0x6a4a2a, extras:['scarf'], scarfColor:0xc8203a},
  };
  // second act: once Rachana has brought 20 students, the police seal the city; her friend Jaspal and his auto-rickshaw slip through the gaps with 3 students at a time
  const JASPAL = {glb:'models/hero_jaspal.glb', female:false, skin:0xa06a44, eye:0x2a1a10, hair:0x8c8a86, style:'short', top:0xeee6d2, longSleeve:true, legs:0xe2dccb, shoes:0x6a4428, noPack:true};
  const JN = 10, TCAP = 3, TUK0 = [-3.5, 128, Math.PI];   // his stand on the southern avenue, facing north
  let stage = 1, tuk = null, jCount = 0, rach = null, jas = null, seats = [], callEl = null, bars2 = [];
  let msgQ = [], msgT = 0, bus, stops, aboard, spawnT, traffic, barricades, crowd, destEl, destRing, boardT, barT, diners, metros, flyCars, train, quizT = 6;

  // ------------------------------------------------------------------ relief
  // Delhi is not flat here: the avenue climbs 5.5 m to the Jantar Mantar plateau, the west side sits on a rise (the Ridge), the east falls towards the river, and the bus starts on a small hill
  const ss = (a, b, t) => { const k = clamp((t - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const H0 = (x, z) => 5.5 * ss(-18, -96, z) + 4 * ss(-58, -128, x) - 2.6 * ss(62, 132, x) + 2.4 * ss(118, 152, z);
  // street grid: bands of road; the blocks between them stand on pavements raised by a kerb. The grid goes on far beyond the limits of the playable area
  const EX = 300, EZ = 300, ZN = -195, KERB = 0.15;
  const XB = [[-EX, -202], [-190, -101], [-89, -8], [8, 89], [101, 190], [202, EX]], ZB = [[-104, -8], [8, 104], [116, 204], [216, EZ]];
  const lift = (x, z) => { // height of the pavement above the road (0 on the roads and on the Jantar Mantar ground)
    const ax = Math.abs(x); let dx, dz;
    if (ax < 8) return 0; else if (ax < 89) dx = Math.min(ax - 8, 89 - ax); else if (ax < 101) return 0; else if (ax < 190) dx = Math.min(ax - 101, 190 - ax); else if (ax < 202) return 0; else dx = ax - 202;
    if (z < -116) { if (ax < 89 || z < ZN) return 0; dz = Math.min(-116 - z, z - ZN); } else if (z < -104) return 0; else if (z < -8) dz = Math.min(z + 104, -8 - z); else if (z < 8) return 0; else if (z < 104) dz = Math.min(z - 8, 104 - z); else if (z < 116) return 0; else if (z < 204) dz = Math.min(z - 116, 204 - z); else if (z < 216) return 0; else dz = z - 216;
    let d = Math.min(dx, dz);
    if (ax < 89 && z > 8 && z < 104) { d = Math.min(d, Math.hypot(x, z - 60) - 32.5); if (ax > 30) d = Math.min(d, Math.abs(z - 60) - 6); }
    return d <= 0 ? 0 : KERB * Math.min(1, d / 0.35);
  };
  const H = (x, z) => H0(x, z) + lift(x, z);
  P.groundAt = H; P.npcGround = true; P.time = 360;
  function gridGeo(x0, x1, z0, z1, step, yo, wuv) { // ground patch that follows the relief (same lattice everywhere, so patches lie exactly on top of each other)
    const ax = (a, b) => { const r = [a]; for (let v = Math.ceil((a + 1e-6) / step) * step; v < b - 1e-6; v += step) r.push(v); r.push(b); return r; };
    const xs = ax(x0, x1), zs = ax(z0, z1), nx = xs.length, nz = zs.length, pos = new Float32Array(nx * nz * 3), uv = new Float32Array(nx * nz * 2), idx = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i; pos[k * 3] = xs[i]; pos[k * 3 + 1] = H0(xs[i], zs[j]) + yo; pos[k * 3 + 2] = zs[j]; uv[k * 2] = wuv ? xs[i] / wuv : (xs[i] - x0) / (x1 - x0); uv[k * 2 + 1] = wuv ? zs[j] / wuv : (z1 - zs[j]) / (z1 - z0); }
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function ground(x0, x1, z0, z1, mat, yo = 0, step = 2, layer = 0) { if (layer) { mat.polygonOffset = true; mat.polygonOffsetFactor = -layer; mat.polygonOffsetUnits = -layer * 2; } const m = new THREE.Mesh(gridGeo(x0, x1, z0, z1, step, yo), mat); m.receiveShadow = true; scene.add(m); return m; }
  const put = (g, x, z, yo = 0) => { g.position.set(x, H(x, z) + yo, z); return g; };
  // ------------------------------------------------------------------ textures
  let TXC = {}, MC = {}, SHOPROWS = [];
  const tex = (k, w, h, fn) => TXC[k] || (TXC[k] = canvasTex(w, h, fn));
  const fmat = (k, t, rx, ry, o) => MC[k + rx + '_' + ry] || (MC[k + rx + '_' + ry] = texMat(t, rx, ry, o));
  const win = (g, x, y, w, h) => { g.fillStyle = '#e4ddd0'; g.fillRect(x - 3, y - 3, w + 6, h + 6); g.fillStyle = '#4a3a2a'; g.fillRect(x - 1, y - 1, w + 2, h + 2); const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#1c242c'); gr.addColorStop(1, '#2e3a44'); g.fillStyle = gr; g.fillRect(x + 1, y + 1, w - 2, h - 2);
    if (Math.random() < 0.75) { g.fillStyle = pick(['rgba(214,196,160,.85)', 'rgba(190,120,110,.8)', 'rgba(130,160,150,.8)', 'rgba(230,225,210,.85)', 'rgba(170,140,190,.75)']); const cw = w * rand(0.18, 0.36); g.fillRect(x + 1, y + 1, cw, h - 2); if (Math.random() < 0.6) g.fillRect(x + w - 1 - cw * 0.8, y + 1, cw * 0.8, h - 2); g.fillStyle = 'rgba(0,0,0,.14)'; for (let k = 0; k < 4; k++) g.fillRect(x + 2 + k * cw / 4, y + 1, 1, h - 2); }
    if (Math.random() < 0.18) { g.fillStyle = 'rgba(255,222,150,.5)'; g.fillRect(x + 1, y + 1, w - 2, h - 2); }
    g.fillStyle = 'rgba(190,215,235,.16)'; g.beginPath(); g.moveTo(x + 1, y + h * 0.7); g.lineTo(x + w * 0.6, y + 1); g.lineTo(x + w * 0.85, y + 1); g.lineTo(x + 1, y + h - 1); g.fill(); g.fillStyle = '#5a4632'; g.fillRect(x + w / 2 - 1, y, 2, h); g.fillRect(x, y + h * 0.3, w, 2); };
  const stains = (g, w, h, n) => { for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h * 0.6, l = rand(20, 70); const gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(60,50,40,.22)'); gr.addColorStop(1, 'rgba(60,50,40,0)'); g.fillStyle = gr; g.fillRect(x, y, rand(3, 9), l); } };
  const T_RESI = (base) => tex('resi' + base, 256, 384, (g, w, h) => { // 2 bays (6 m) × 3 floors (9 m): windows with sunshades, balconies with railings, AC units, drying clothes
    g.fillStyle = base; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.09, 2); stains(g, w, h, 7);
    for (let r = 0; r < 3; r++) { const y = r * 128; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, y + 122, w, 6); g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(0, y, w, 3);
      for (let c = 0; c < 2; c++) { const x = c * 128;
        if ((r + c) % 2 === 0) { g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x + 12, y + 26, 104, 76); win(g, x + 20, y + 30, 38, 70); g.fillStyle = '#5a4a3a'; g.fillRect(x + 66, y + 30, 30, 70); // balcony recess with a door
          g.fillStyle = 'rgba(235,230,220,.95)'; g.fillRect(x + 8, y + 100, 112, 8); g.strokeStyle = 'rgba(40,40,40,.85)'; g.lineWidth = 2; for (let k = 0; k <= 12; k++) { g.beginPath(); g.moveTo(x + 10 + k * 9, y + 74); g.lineTo(x + 10 + k * 9, y + 100); g.stroke(); } g.beginPath(); g.moveTo(x + 8, y + 74); g.lineTo(x + 120, y + 74); g.stroke();
          if (Math.random() < 0.7) for (let k = 0; k < 4; k++) { g.fillStyle = pick(['#d6304a', '#f2c400', '#2a7ad0', '#f4f0e6', '#2a9a5a', '#e86a10']); g.fillRect(x + 16 + k * 24, y + 78, 18, rand(14, 22)); } }
        else { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 22, y + 22, 84, 7); win(g, x + 28, y + 30, 72, 58); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x + 63, y + 30, 2, 58);
          if (Math.random() < 0.6) { g.fillStyle = '#e4e4e0'; g.fillRect(x + 76, y + 92, 28, 16); g.fillStyle = '#9a9a96'; g.fillRect(x + 80, y + 96, 20, 8); } } } }
  });
  const T_BAZ = (base) => tex('baz' + base, 256, 256, (g, w, h) => { // old-city house: 2 bays (6 m) × 2 floors (6.4 m), arched windows, a projecting jharokha, painted adverts, cables
    g.fillStyle = base; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 2); stains(g, w, h, 9);
    for (let r = 0; r < 2; r++) { const y = r * 128; g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(0, y + 118, w, 5); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y + 123, w, 5);
      for (let c = 0; c < 2; c++) { const x = c * 128 + 64;
        if ((r + c) % 2) { g.fillStyle = '#6a4a2a'; g.fillRect(x - 34, y + 28, 68, 78); g.fillStyle = '#8a6a3a'; g.fillRect(x - 38, y + 22, 76, 8); g.fillRect(x - 38, y + 104, 76, 6); for (let k = 0; k < 3; k++) { g.fillStyle = '#2a2a2a'; g.beginPath(); g.arc(x - 22 + k * 22, y + 52, 8, Math.PI, 0); g.fill(); g.fillRect(x - 30 + k * 22, y + 52, 16, 40); g.fillStyle = 'rgba(160,190,200,.35)'; g.fillRect(x - 28 + k * 22, y + 54, 6, 36); } }
        else { g.fillStyle = 'rgba(255,255,255,.3)'; g.beginPath(); g.arc(x, y + 50, 26, Math.PI, 0); g.fill(); g.fillRect(x - 26, y + 50, 52, 52); g.fillStyle = '#26303a'; g.beginPath(); g.arc(x, y + 52, 20, Math.PI, 0); g.fill(); g.fillRect(x - 20, y + 52, 40, 46); g.fillStyle = '#2f6a5a'; g.fillRect(x - 20, y + 52, 18, 46); g.fillStyle = 'rgba(0,0,0,.3)'; for (let k = 0; k < 6; k++) g.fillRect(x - 19, y + 56 + k * 7, 16, 2); } } }
    g.fillStyle = 'rgba(200,32,58,.75)'; g.fillRect(6, 4, 70, 16); g.fillStyle = '#fff'; g.font = 'bold 11px Arial'; g.fillText(pick(['STD · ISD', 'TUITION', 'PG ROOMS']), 10, 16);
    g.strokeStyle = 'rgba(20,20,20,.7)'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(0, 8 + k * 5); g.bezierCurveTo(80, 22 + k * 6, 170, 2 + k * 4, 256, 8 + k * 5); g.stroke(); }
  });
  const T_GLASS = (tint) => tex('glass' + tint, 256, 256, (g, w, h) => { // curtain wall: 4 × 4 panes with sky reflections and floor bands
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, tint); gr.addColorStop(0.5, '#cfe6f4'); gr.addColorStop(1, tint); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = 'rgba(' + (Math.random() < 0.2 ? '255,255,255,.22' : '10,30,60,' + rand(0.05, 0.3).toFixed(2)) + ')'; g.fillRect(c * 64, r * 64, 64, 64); }
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(0, 200); g.lineTo(120, 0); g.lineTo(170, 0); g.lineTo(0, 256); g.fill();
    g.fillStyle = 'rgba(20,40,60,.75)'; for (let r = 0; r <= 4; r++) g.fillRect(0, r * 64 - 5, w, 10); g.fillStyle = 'rgba(230,238,244,.8)'; for (let c = 0; c <= 4; c++) g.fillRect(c * 64 - 1.5, 0, 3, h);
  });
  const T_OFFICE = (base) => tex('off' + base, 256, 256, (g, w, h) => { // concrete office: ribbon windows, vertical fins
    g.fillStyle = base; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.08, 2); stains(g, w, h, 5);
    for (let r = 0; r < 4; r++) { g.fillStyle = '#1f2a36'; g.fillRect(0, r * 64 + 14, w, 32); g.fillStyle = 'rgba(140,190,220,.35)'; for (let c = 0; c < 8; c++) if (Math.random() < 0.7) g.fillRect(c * 32 + 3, r * 64 + 16, 26, 28); g.fillStyle = 'rgba(255,240,190,.5)'; for (let c = 0; c < 8; c++) if (Math.random() < 0.12) g.fillRect(c * 32 + 3, r * 64 + 16, 26, 28); }
    g.fillStyle = 'rgba(255,255,255,.35)'; for (let c = 0; c < 8; c++) g.fillRect(c * 32, 0, 4, h);
  });
  const T_SAND = () => tex('sand', 256, 256, (g, w, h) => { // red sandstone with cream bands and arched openings (government quarter)
    g.fillStyle = '#b8583a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 2); g.strokeStyle = 'rgba(60,20,10,.25)'; g.lineWidth = 1; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } }
    for (let r = 0; r < 2; r++) { const y = r * 128; g.fillStyle = '#ead9b8'; g.fillRect(0, y, w, 12); g.fillRect(0, y + 112, w, 6);
      for (let c = 0; c < 3; c++) { const x = c * 85 + 42; g.fillStyle = '#ead9b8'; g.beginPath(); g.arc(x, y + 56, 27, Math.PI, 0); g.fill(); g.fillRect(x - 27, y + 56, 54, 50); g.fillStyle = '#231a16'; g.beginPath(); g.arc(x, y + 58, 21, Math.PI, 0); g.fill(); g.fillRect(x - 21, y + 58, 42, 46); g.fillStyle = 'rgba(150,180,200,.3)'; g.fillRect(x - 17, y + 62, 14, 40); } }
  });
  const T_ROOF = () => tex('roof', 128, 128, (g, w, h) => { g.fillStyle = '#8f8a80'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.2, 2); g.strokeStyle = 'rgba(40,40,40,.3)'; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(rand(0, w), 0); g.lineTo(rand(0, w), h); g.stroke(); } });
  const SHOPS = [['SAREE PALACE', 'साड़ी', '#b0204a'], ['MOBILE REPAIR', 'मोबाइल', '#1d5fb0'], ['MITHAI SWEETS', 'मिठाई', '#e86a10'], ['CHEMIST', 'दवाई', '#1f8a4a'], ['MASTER TAILOR', 'दर्ज़ी', '#6a3a9a'], ['BOOK DEPOT', 'किताबें', '#8a5a1a'], ['CYBER CAFE', 'इंटरनेट', '#0f7a8a'], ['PHOTO STUDIO', 'फ़ोटो', '#c8203a'],
    ['MASALA STORE', 'मसाले', '#a8400a'], ['CHAI POINT', 'चाय', '#2a6a3a'], ['JEWELLERS', 'गहने', '#9a7a10'], ['COACHING CENTRE', 'कोचिंग', '#1d3f7a'], ['XEROX · PRINT', 'फ़ोटोकॉपी', '#444444'], ['LASSI WALA', 'लस्सी', '#d8a020'], ['KIRANA STORE', 'किराना', '#7a2a1a'], ['CYCLE WORKS', 'साइकिल', '#2a2a6a']];
  const T_SHOPS = () => tex('shops', 4096, 1024, (g, w, h) => { // atlas of 16 shopfronts (8 × 2): signboard, awning, open counter or rolling shutter (painted at twice the size for crisp boards)
    g.scale(2, 2); SHOPS.forEach(([name, hi, col], i) => { const x = (i % 8) * 256, y = (i / 8 | 0) * 256;
      g.fillStyle = '#cfc6b4'; g.fillRect(x, y, 256, 256); g.save(); g.translate(x + 4, y + 6); g.beginPath(); g.rect(0, 0, 248, 66); g.clip(); BRAND.draw(g, name, {city:'delhi', seed:i, sub:hi, bg:col}, 248, 66); g.restore();
      if (i % 4 === 3) { g.fillStyle = '#8a8f96'; g.fillRect(x + 14, y + 84, 228, 168); g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 14; k++) g.fillRect(x + 14, y + 86 + k * 12, 228, 3); g.save(); g.translate(x + 92, y + 132); g.rotate(-0.04); g.fillStyle = '#ffcc33'; g.fillRect(0, 0, 72, 54); SIGNART.icon(g, 'house', 36, 16, 13); SIGNART.text(g, 'TO LET', 36, 37, 64, 15, {color:'#1a1a1a', shadow:false}); g.font = '9px sans-serif'; g.textAlign = 'center'; g.fillText('किराये के लिए', 36, 49); g.restore(); }
      else { g.fillStyle = '#1c1612'; g.fillRect(x + 14, y + 84, 228, 168); const gl = g.createLinearGradient(0, y + 84, 0, y + 252); gl.addColorStop(0, 'rgba(255,220,150,.55)'); gl.addColorStop(1, 'rgba(255,220,150,.08)'); g.fillStyle = gl; g.fillRect(x + 14, y + 84, 228, 168);
        for (let r = 0; r < 3; r++) { g.fillStyle = '#5a4630'; g.fillRect(x + 20, y + 124 + r * 34, 216, 4); for (let k = 0; k < 12; k++) { g.fillStyle = pick(['#d6304a', '#f2c400', '#2a7ad0', '#2a9a5a', '#f4f0e6', '#e86a10', '#b060c0', col]); const bw = rand(10, 17), bh = rand(14, 26); g.fillRect(x + 22 + k * 18, y + 124 + r * 34 - bh, bw, bh); } }
        g.fillStyle = '#7a5a36'; g.fillRect(x + 14, y + 218, 228, 34); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 14, y + 218, 228, 4); }
      for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? col : '#f4f0e6'; g.beginPath(); g.moveTo(x + 6 + k * 30.5, y + 76); g.lineTo(x + 36.5 + k * 30.5, y + 76); g.lineTo(x + 34 + k * 30.5, y + 96); g.lineTo(x + 9 + k * 30.5, y + 96); g.fill(); }
      g.fillStyle = '#6a6258'; g.fillRect(x, y, 5, 256); g.fillRect(x + 251, y, 5, 256); });
  });
  let shopGeo = null, shopN = 0;
  const TECH = ['INDUS AI', 'NAMASTECH', 'GANGA CLOUD', 'SAFFRON LABS', 'BHARAT SOFT', 'LOTUS DATA', 'YAMUNA SYSTEMS', 'CHAKRA ROBOTICS', 'MONSOON GAMES', 'PEACOCK PAY']; let techN = 0;
  const ADS = [['COACHING · EXAM 2027', '#1d3f7a', '#ffd400'], ['CHAI TIME ☕', '#7a2a1a', '#fff'], ['METRO · NEW LINE', '#c8203a', '#fff'], ['INDUS AI — HIRING', '#0f2a3a', '#3ad1ff'], ['CRICKET LIVE 🏏', '#1f6a2a', '#fff'], ['SAREE SALE −40%', '#b0204a', '#ffe08a'], ['FAIR EXAMS NOW', '#f4f0e6', '#c8203a']]; let adN = 0;
  // ------------------------------------------------------------------ buildings
  const roofM = () => MC.roof || (MC.roof = texMat(T_ROOF(), 1, 1));
  // the façades (js/arch.js): windows cut into the walls with rooms behind them; the storeys start at the pavement
  const FAC = {
    glass:t => ARCH.facade({fa:1, style:'curtain', wall:0xc8ccd0, trim:0xdfe6ea, frame:0x39434b, glass:new THREE.Color(t).lerp(new THREE.Color(0xffffff), 0.6).getHex(), span:new THREE.Color(t).lerp(new THREE.Color(0xc8d8e0), 0.25).getHex(), roof:0x9a9a96, bay:1.5, floor:3.9, ground:5.2, margin:0.5, depth:0.1, fw:0.05, parapet:0.9, refl:0.85, lobby:1, room:'office', fin:0.2}),
    office:b => ARCH.facade({fa:1, style:'ribbon', wall:hexN(b), trim:0xeee8da, frame:0x3a3e42, glass:0xc8d8de, span:hexN(b), bay:1.5, floor:3.3, ground:4.3, margin:0.7, h:1.7, sill:1.0, depth:0.4, fw:0.05, parapet:0.8, refl:0.45, room:'office', bands:1, sills:1, tex:'concrete', tile:4}),
    sand:() => ARCH.facade({fa:1, style:'punched', wall:0xb8583a, trim:0xead9b8, frame:0x4a2e1a, glass:0xc8d0d0, bay:3, floor:4, ground:0.7, margin:0.8, w:1.5, h:2.4, sill:0.8, depth:0.45, fw:0.07, nx:2, ny:3, parapet:0.8, bands:1, sills:1, tex:'stone', tile:3}),
    bazaar:b => ARCH.facade({fa:1, style:'punched', wall:hexN(b), trim:0xf4efe2, frame:0x2f6a4a, glass:0xc8d4d8, bay:3, floor:3.2, ground:4.2, margin:0.7, w:1.2, h:1.75, sill:0.75, depth:0.28, fw:0.08, nx:2, ny:3, parapet:0.9, bands:1, sills:1, tex:'stucco', tile:3}),
    resi:b => ARCH.facade({fa:1, style:'punched', wall:hexN(b), trim:0xf0ead9, frame:0xf0ece2, glass:0xccd8dc, bay:3, floor:3, ground:4.2, margin:0.7, w:1.5, h:1.45, sill:0.9, depth:0.26, fw:0.06, nx:2, ny:2, parapet:0.9, bands:1, sills:1, tex:'stucco', tile:3})};
  // all the buildings are merged into one mesh per facade texture (UVs scaled per wall), roofs into another
  let BM = {};
  function bbox(mat, w, h, d, cx, cy, cz, tw, th, cut, by) {   // by: the street level, from which the storeys of an ARCH façade are counted
    const b = BM[mat.uuid] || (BM[mat.uuid] = {mat, p:[], n:[], u:[], f:mat.userData.arch ? [] : null}), r = BM.roof || (BM.roof = {mat:roofM(), p:[], n:[], u:[]});
    const x0 = cx - w / 2, x1 = cx + w / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = cz - d / 2, z1 = cz + d / 2, vt = Math.max(1, Math.round(h / th)), vb = vt - h / th, bs = by === undefined ? y0 : by;
    const quad = (B, A, Bq, C, D, nx, ny, nz, u1, v0, v1) => { for (const [q, u, v] of [[A, 0, v0], [Bq, u1, v0], [C, u1, v1], [A, 0, v0], [C, u1, v1], [D, 0, v1]]) { B.p.push(q[0], q[1], q[2]); B.n.push(nx, ny, nz); B.u.push(u, v); if (B.f) { const L = nx ? d : w; B.f.push((nx ? (q[2] - cz) * -nx : (q[0] - cx) * nz), q[1] - bs, L, y1 - bs); } } };
    const uw = Math.max(1, Math.round(w / tw)), ud = Math.max(1, Math.round(d / tw));
    const ya = cut && cut.zp || y0, yb = cut && cut.zm || y0, yc = cut && cut.xp || y0, yd = cut && cut.xm || y0, vv = (y) => vt - (y1 - y) / th;
    quad(b, [x0, ya, z1], [x1, ya, z1], [x1, y1, z1], [x0, y1, z1], 0, 0, 1, uw, vv(ya), vt); quad(b, [x1, yb, z0], [x0, yb, z0], [x0, y1, z0], [x1, y1, z0], 0, 0, -1, uw, vv(yb), vt);
    quad(b, [x1, yc, z1], [x1, yc, z0], [x1, y1, z0], [x1, y1, z1], 1, 0, 0, ud, vv(yc), vt); quad(b, [x0, yd, z0], [x0, yd, z1], [x0, y1, z1], [x0, y1, z0], -1, 0, 0, ud, vv(yd), vt);
    quad(r, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 0, 1, 0, w / 9, 0, d / 9);
  }
  function flushBM(cast) { for (const k in BM) { const b = BM[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (b.f) g.setAttribute('fa', new THREE.Float32BufferAttribute(b.f, 4)); const m = new THREE.Mesh(g, b.mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); } BM = {}; }
  const fcC = () => MC.fcC || (MC.fcC = toon(0xffffff, {roughness:0.85})), fcN = () => MC.fcN || (MC.fcN = toon(0xfefefe, {roughness:0.85}));
  const hexN = (c) => parseInt(c.slice(1), 16);
  // wall skins: a layer of plaster 20 cm in front of the painted wall, with real openings — windows, doors and arches sit recessed behind it, with reveals and glass
  let SK = null, GLS = null;
  function skq(S, A, B, C, D, n, col, u) { const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2], fx = C[0] - A[0], fy = C[1] - A[1], fz = C[2] - A[2];
    const flip = (ey * fz - ez * fy) * n[0] + (ez * fx - ex * fz) * n[1] + (ex * fy - ey * fx) * n[2] < 0, V = flip ? [[A, 0], [D, 3], [C, 2], [A, 0], [C, 2], [B, 1]] : [[A, 0], [B, 1], [C, 2], [A, 0], [C, 2], [D, 3]];
    for (const [P, k] of V) { S.p.push(P[0], P[1], P[2]); S.n.push(n[0], n[1], n[2]); S.c.push(col.r, col.g, col.b); S.u.push(u[k][0], u[k][1]); } }
  function skin(ox, oz, dx, dz, nx, nz, len, y0, y1, fh, bay, hole, col, glass) { // hole(r, c) → [s0, s1, top, bottom] as fractions of the bay and metres below the floor top, or null
    SK = SK || {p:[], n:[], c:[], u:[]}; GLS = GLS || {p:[], n:[], c:[], u:[]};
    const O = 0.2, c0 = lin(col), c1 = c0.clone().multiplyScalar(0.62), c2 = c0.clone().multiplyScalar(0.86), W = new THREE.Color(1, 1, 1), N = [nx, 0, nz], T = [dx, 0, dz], UP = [0, 1, 0], DN = [0, -1, 0];
    const Pt = (s, y, o) => [ox + dx * s + nx * o, y, oz + dz * s + nz * o];
    const face = (s0, s1, a, b) => { if (s1 - s0 > 0.01 && b - a > 0.01) skq(SK, Pt(s0, a, O), Pt(s1, a, O), Pt(s1, b, O), Pt(s0, b, O), N, c0, [[s0 / 3, a / 3], [s1 / 3, a / 3], [s1 / 3, b / 3], [s0 / 3, b / 3]]); };
    const nb = Math.max(1, Math.round(len / bay));
    for (let r = 0; ; r++) { const fb = y1 - r * fh; if (fb <= y0 + 0.01) break; const fa = fb - fh;
      if (fa < y0 - 0.01) { face(0, len, y0, fb); break; }
      let cur = 0, band = null; const hs = [];
      for (let c = 0; c < nb; c++) { const h = hole(r, c); if (h) hs.push([c * bay + h[0] * bay, c * bay + h[1] * bay, fb - h[3], fb - h[2]]); }
      if (!hs.length) { face(0, len, fa, fb); continue; }
      const ya = Math.min(...hs.map(h => h[2])), yb = Math.max(...hs.map(h => h[3])); face(0, len, fa, ya); face(0, len, yb, fb);
      for (const [s0, s1, a, b] of hs) { face(cur, s0, ya, yb); face(s0, s1, ya, a); face(s0, s1, b, yb); cur = s1;
        const uv = [[0, 0], [0.3, 0], [0.3, 0.3], [0, 0.3]];
        skq(SK, Pt(s0, a, O), Pt(s0, a, 0), Pt(s0, b, 0), Pt(s0, b, O), T, c1, uv); skq(SK, Pt(s1, a, O), Pt(s1, a, 0), Pt(s1, b, 0), Pt(s1, b, O), [-dx, 0, -dz], c1, uv);
        skq(SK, Pt(s0, b, O), Pt(s1, b, O), Pt(s1, b, 0), Pt(s0, b, 0), DN, c1, uv); skq(SK, Pt(s0, a, O), Pt(s1, a, O), Pt(s1, a, 0), Pt(s0, a, 0), UP, c2, uv);
        if (glass) skq(GLS, Pt(s0, a, 0.035), Pt(s1, a, 0.035), Pt(s1, b, 0.035), Pt(s0, b, 0.035), N, W, [[0, 0], [1, 0], [1, 1], [0, 1]]); }
      face(cur, len, ya, yb); }
    const uv = [[0, 0], [0.1, 0], [0.1, 1], [0, 1]];
    skq(SK, Pt(0, y0, O), Pt(0, y0, 0), Pt(0, y1, 0), Pt(0, y1, O), [-dx, 0, -dz], c2, uv); skq(SK, Pt(len, y0, O), Pt(len, y0, 0), Pt(len, y1, 0), Pt(len, y1, O), T, c2, uv);
    skq(SK, Pt(0, y0, O), Pt(len, y0, O), Pt(len, y0, 0), Pt(0, y0, 0), DN, c1, uv); skq(SK, Pt(0, y1, O), Pt(len, y1, O), Pt(len, y1, 0), Pt(0, y1, 0), UP, c2, uv);
  }
  function flushSkin() { const mk = (S, mat, cast) => { if (!S || !S.p.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(S.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(S.u, 2)); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); };
    mk(SK, texMat(tex('plaster', 256, 256, (g, w, h) => { g.fillStyle = '#f1ede6'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.07, 1); noiseOverlay(g, w, h, 0.06, 3); for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,105,85,' + rand(0.02, 0.06).toFixed(3) + ')'; g.fillRect(rand(0, w), 0, rand(2, 10), h); } for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(90,80,70,.10)'; g.beginPath(); const x = rand(0, w), y = rand(0, h); g.moveTo(x, y); g.lineTo(x + rand(-14, 14), y + rand(10, 40)); g.stroke(); } }), 1, 1, {vertexColors:true, roughness:0.92}), false);
    mk(GLS, texMat(tex('glassp', 64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(120,165,200,.30)'; g.fillRect(0, 0, 64, 64); const gr = g.createLinearGradient(0, 64, 64, 0); gr.addColorStop(0.25, 'rgba(255,255,255,0)'); gr.addColorStop(0.45, 'rgba(255,255,255,.45)'); gr.addColorStop(0.55, 'rgba(255,255,255,.1)'); gr.addColorStop(0.7, 'rgba(255,255,255,.3)'); gr.addColorStop(0.85, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), 1, 1, {transparent:true, depthWrite:false, roughness:0.1, metalness:0.2}), false);
    SK = GLS = null; }
  let signGeo = null, inGeo = null;
  // ------------------------------------------------------------------ shop interiors, built in 3D: shelves of goods, hanging saris, glass counters of sweets, sacks of spices, glass shopfronts with a door, rolling shutters
  const SHOPKIND = ['cloth', 'glass', 'counter', 'shelf', 'cloth', 'books', 'cyber', 'photo', 'sacks', 'chai', 'jewel', 'coach', 'xerox', 'lassi', 'shelf', 'cycle'];
  const glassM = () => MC.vglass || (MC.vglass = texMat(tex('vglass', 128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(150,190,215,.22)'; g.fillRect(0, 0, 128, 128); const gr = g.createLinearGradient(0, 128, 128, 0); gr.addColorStop(0.18, 'rgba(255,255,255,0)'); gr.addColorStop(0.3, 'rgba(255,255,255,.42)'); gr.addColorStop(0.36, 'rgba(255,255,255,.08)'); gr.addColorStop(0.52, 'rgba(255,255,255,.26)'); gr.addColorStop(0.6, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); }), 1, 1, {transparent:true, depthWrite:false, roughness:0.05, metalness:0.35, side:THREE.DoubleSide}));
  const alu = () => MC.alu || (MC.alu = toon(0xb8bec4, {metalness:0.6, roughness:0.35})), gold = () => MC.gold || (MC.gold = toon(0xf0c040, {metalness:0.85, roughness:0.25})), glowM = () => MC.shopGlow || (MC.shopGlow = stdMat({color:0xfff2c0, emissive:0xffe0a0, emissiveIntensity:1.2})), scrM = () => MC.scr || (MC.scr = stdMat({color:0x6ac0ff, emissive:0x4aa8f0, emissiveIntensity:0.9, roughness:0.3}));
  const PCOL = [0xd6304a, 0xf2c400, 0x2a7ad0, 0x2a9a5a, 0xf4f0e6, 0xe86a10, 0xb060c0, 0x7a2a1a, 0x1d3f7a];
  function shutter(P3, t, w, id) { // closed shop: a corrugated steel shutter in its guides, a bottom rail with padlocks, posters pasted on it
    const sm = MC.shut || (MC.shut = texMat(tex('shutter', 64, 128, (g) => { g.fillStyle = '#8f949a'; g.fillRect(0, 0, 64, 128); for (let y = 0; y < 128; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, '#b4b9be'); gr.addColorStop(0.45, '#8a8f95'); gr.addColorStop(0.55, '#6f7479'); gr.addColorStop(1, '#a2a7ac'); g.fillStyle = gr; g.fillRect(0, y, 64, 8); } noiseOverlay(g, 64, 128, 0.12, 1); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,70,30,' + rand(0.08, 0.2).toFixed(2) + ')'; g.fillRect(rand(0, 60), rand(0, 124), rand(2, 10), rand(4, 30)); } }), 1, 1, {metalness:0.45, roughness:0.55}));
    const N = fcN(), sw = w - 0.34; if (!sm.userData.rep) { sm.map.repeat.set(4, 2.2); sm.userData.rep = 1; } P3(sm, t, 1.42, -0.1, sw, 2.66, 0.08);
    P3(N, t, 0.12, -0.04, sw, 0.12, 0.1, 0x5a5e64); for (const e of [-1, 1]) P3(N, t + e * (sw / 2 - 0.04), 1.42, -0.06, 0.08, 2.7, 0.14, 0x6a6e74); P3(N, t, 2.8, -0.05, sw + 0.1, 0.22, 0.24, 0x6a6e74);
    for (const e of [-0.3, 0.3]) P3(N, t + e * sw, 0.22, 0.0, 0.08, 0.1, 0.05, 0x2a2a2a);
    if (id % 3 === 0) { const ps = MC.post || (MC.post = stdMat({map:textTex(['TO LET', 'किराये के लिए', '98•••••210'], {w:192, h:256, bg:'#f4f0e6', color:'#1d3f7a', size:30}), roughness:0.9})); const p = P3(ps, t + sw * 0.2, 1.5, -0.05, 0.7, 0.9, 0.012); p.castShadow = false; } }
  const dG = () => GC.dg || (GC.dg = {sph:new THREE.SphereGeometry(1, 6, 4), cyl:new THREE.CylinderGeometry(1, 1, 1, 7), cone:new THREE.ConeGeometry(1, 1, 7), frus:new THREE.CylinderGeometry(1, 0.68, 1, 7), arc:new THREE.TorusGeometry(1, 0.34, 4, 8, Math.PI * 1.7), ring:new THREE.TorusGeometry(1, 0.22, 4, 10), dome:new THREE.SphereGeometry(1, 7, 3, 0, Math.PI * 2, 0, Math.PI / 2)});
  function shopBody(P3, t, w, id, kind, col) {
    const N = fcN(), C = fcC(), iw = w - 0.5, back = -1.36, PC = PCOL.concat([col]), D = dG();
    const S = (geo, m, x, y, o, a, b, c, tint, rx = 0, rz = 0) => { const q = P3(m, x, y, o, a, b, c, tint); q.geometry = geo; if (rx) q.rotation.x = rx; if (rz) q.rotation.z = rz; return q; };   // P3 with another shape
    const shelves = (ys, fill) => { for (const sy of ys) { P3(N, t, sy, back, iw, 0.045, 0.34, 0x6a4c2c); P3(N, t, sy - 0.03, back + 0.17, iw, 0.06, 0.02, 0x4a3420); fill(sy); } for (const e of [-1, 1]) P3(N, t + e * (iw / 2 - 0.03), (ys[0] + ys[ys.length - 1]) / 2 + 0.2, back, 0.05, ys[ys.length - 1] - ys[0] + 0.7, 0.36, 0x5a3e24); };
    const row = (sy, step, fn) => { const n = Math.max(3, Math.round(iw / step)); for (let k = 0; k < n; k++) fn(t - iw / 2 + (k + 0.5) * iw / n, sy + 0.025, iw / n); };
    const pkt = (x, y, o, wd, h, c) => { P3(N, x, y + h / 2, o, wd, h, 0.12, c); P3(N, x, y + h * 0.62, o + 0.061, wd + 0.002, h * 0.28, 0.004, 0xf4f0e6); P3(N, x, y + h - 0.02, o + 0.062, wd * 0.6, 0.025, 0.003, pick([0xc8203a, 0x1d3f7a, 0x2a9a5a])); };
    const bottle = (x, y, o, c, s = 1) => { S(D.cyl, N, x, y + 0.1 * s, o, 0.04 * s, 0.2 * s, 0.04 * s, c); S(D.cone, N, x, y + 0.23 * s, o, 0.04 * s, 0.06 * s, 0.04 * s, c); S(D.cyl, N, x, y + 0.28 * s, o, 0.016 * s, 0.05 * s, 0.016 * s, 0xf2c400); };
    const jar = (x, y, o, c, s = 1) => { S(D.cyl, glassM(), x, y + 0.08 * s, o, 0.06 * s, 0.16 * s, 0.06 * s); S(D.cyl, N, x, y + 0.065 * s, o, 0.052 * s, 0.12 * s, 0.052 * s, c); S(D.cyl, N, x, y + 0.17 * s, o, 0.062 * s, 0.025 * s, 0.062 * s, pick([0xc8203a, 0xf2c400, 0x2a7ad0, 0xe8e8e8])); };
    const tray = (x, y, o, a, d) => { P3(alu(), x, y + 0.012, o, a, 0.024, d); for (const e of [-1, 1]) P3(alu(), x, y + 0.03, o + e * d / 2, a, 0.035, 0.01), P3(alu(), x + e * a / 2, y + 0.03, o, 0.01, 0.035, d); };
    const front = (withDoor) => { // glazed shopfront: stall riser, glass, aluminium frame and mullions, a glass door
      const G2 = glassM(), A = alu(); P3(N, t, 0.26, -0.12, iw, 0.5, 0.16, 0x4a4440); P3(A, t, 0.53, -0.12, iw, 0.05, 0.18); P3(A, t, 2.74, -0.12, iw, 0.08, 0.14); P3(A, t, 2.12, -0.12, iw, 0.05, 0.1);
      const dw = withDoor ? 1.0 : 0, gx = t - (withDoor ? 0.5 : 0), gw = iw - dw;
      P3(G2, gx, 1.62, -0.12, gw, 2.1, 0.02).castShadow = false; for (const e of [-0.5, 0, 0.5]) P3(A, gx + e * gw, 1.62, -0.12, 0.06, 2.2, 0.1);
      if (withDoor) { const dx = t + iw / 2 - 0.5; P3(G2, dx, 1.36, -0.12, 0.86, 2.48, 0.02).castShadow = false; for (const e of [-0.45, 0.45]) P3(A, dx + e, 1.36, -0.12, 0.06, 2.56, 0.08); P3(A, dx - 0.3, 1.2, -0.06, 0.03, 0.6, 0.03); P3(N, dx, 0.06, 0.0, 0.9, 0.06, 0.2, 0x8a8478); } };
    const sackM = () => MC.sack || (MC.sack = texMat(tex('sack', 64, 64, (g) => { g.fillStyle = '#c8b088'; g.fillRect(0, 0, 64, 64); g.strokeStyle = 'rgba(90,70,40,.35)'; for (let k = 0; k < 64; k += 3) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 64); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(64, k); g.stroke(); } }), 1, 1, {roughness:1}));
    const sack = (x, o, h, c, scoop) => { const s = S(D.cyl, sackM(), x, h / 2, o, 0.24, h, 0.24); S(D.ring, sackM(), x, h, o, 0.24, 0.24, 0.3, undefined, Math.PI / 2); S(D.cone, N, x, h + 0.08, o, 0.21, 0.18, 0.21, c); if (scoop) { S(D.dome, alu(), x + 0.08, h + 0.13, o + 0.04, 0.06, 0.05, 0.06, undefined, Math.PI); S(D.cyl, alu(), x + 0.16, h + 0.16, o + 0.04, 0.008, 0.14, 0.008, undefined, 0, 1.1); } return s; };
    if (kind === 'shelf' && id === 3) { // chemist: white shelves of cartons and bottles, a green cross, a glass counter with blister packs
      shelves([0.55, 1.2, 1.85, 2.45], (sy) => row(sy, 0.1, (x, y, pw) => Math.random() < 0.72 ? pkt(x, y, back, pw * 0.82, rand(0.12, 0.2), pick([0xf4f4f0, 0xf4f4f0, 0xe8f0f4, 0xf2e8d8])) : bottle(x, y, back, pick([0x8a4a10, 0x7a3a10, 0xf4f4f0]), 0.75)));
      P3(N, t, 2.72, back + 0.02, 0.34, 0.1, 0.02, 0x1ab060); P3(N, t, 2.72, back + 0.021, 0.1, 0.34, 0.02, 0x1ab060);
      const cw = iw * 0.8; P3(N, t, 0.45, -0.5, cw, 0.9, 0.5, 0xf2efe6); P3(glassM(), t, 1.1, -0.5, cw, 0.36, 0.48).castShadow = false; P3(alu(), t, 1.29, -0.5, cw + 0.03, 0.03, 0.5); row(0.9, 0.16, (x, y) => P3(N, x, y + 0.01, -0.5, 0.12, 0.012, 0.18, pick([0xe8f0f4, 0xf4e0e0, 0xe0f4e8])));
      S(D.cyl, N, t + cw / 2 - 0.15, 1.0, -0.5, 0.09, 0.2, 0.09, 0x2a2a2a); }
    else if (kind === 'shelf') { // kirana: packets, bottles of oil, jars of pickle, tins, strips of sachets hanging at the front, a counter with sweet jars and the scale, sacks of rice and dal
      shelves([0.55, 1.2, 1.85, 2.45], (sy) => row(sy, 0.19, (x, y, pw) => { const r = Math.random();
        if (r < 0.38) pkt(x, y, back, pw * 0.82, rand(0.16, 0.26), pick(PC)); else if (r < 0.6) bottle(x, y, back, pick([0xe8c040, 0xd8a020, 0x2a7a3a, 0xc8203a, 0xf4f0e6]));
        else if (r < 0.85) jar(x, y, back, pick([0xc83a1a, 0xe8a020, 0x6a8a2a, 0x8a3a1a, 0xf2e6c0])); else for (let j = 0; j < 3; j++) S(D.cyl, N, x, y + 0.045 + j * 0.088, back, 0.045, 0.085, 0.045, pick(PC)); }));
      const ns = Math.round(iw / 0.21); for (let k = 0; k < ns; k++) { const x = t - iw / 2 + 0.12 + k * (iw - 0.24) / Math.max(1, ns - 1), c = pick(PC); P3(N, x, 2.72, -0.16, 0.004, 0.08, 0.004, 0x3a3a3a); for (let j = 0; j < 7; j++) P3(N, x, 2.62 - j * 0.085, -0.16, 0.11, 0.075, 0.012, j % 2 ? c : 0xf4f0e6); }
      const cx = t + (id % 2 ? 1 : -1) * iw * 0.25; P3(N, cx, 0.5, -0.45, iw * 0.42, 1.0, 0.5, 0x7a5a36); P3(N, cx, 1.02, -0.45, iw * 0.45, 0.04, 0.56, 0xd8d0c0);
      for (let k = 0; k < 4; k++) { const jx = cx - iw * 0.17 + k * iw * 0.1; S(D.cyl, glassM(), jx, 1.16, -0.4, 0.07, 0.22, 0.07); for (let j = 0; j < 5; j++) S(D.sph, N, jx + rand(-0.03, 0.03), 1.08 + j * 0.03, -0.4 + rand(-0.03, 0.03), 0.022, 0.022, 0.022, pick(PC)); S(D.cyl, N, jx, 1.28, -0.4, 0.075, 0.025, 0.075, 0xc8203a); }
      S(D.cyl, alu(), cx + iw * 0.17, 1.1, -0.55, 0.11, 0.012, 0.11); P3(N, cx + iw * 0.17, 1.07, -0.55, 0.16, 0.06, 0.14, 0x2a2a2a);
      for (let k = 0; k < 3; k++) sack(t - (id % 2 ? 1 : -1) * iw * 0.3 + k * 0.32, 0.55, 0.38, pick([0xf4f0e6, 0xe8c060, 0xc8a040, 0x8a5a2a]), k === 1); }
    else if (kind === 'books') { shelves([0.55, 1.2, 1.85, 2.45], (sy) => { const n = Math.min(26, Math.round(iw / 0.11)); for (let k = 0; k < n; k++) { const bh = rand(0.24, 0.4); P3(N, t - iw / 2 + (k + 0.5) * iw / n, sy + 0.025 + bh / 2, back, iw / n * 0.82, bh, 0.24, pick([0x7a2a1a, 0x1d3f7a, 0x2a6a3a, 0xe8d8b0, 0x8a5a1a, 0xc8203a, 0x3a3a3a, 0xf2c400])); } });
      const tb = t - iw * 0.18; P3(N, tb, 0.42, 0.2, iw * 0.6, 0.84, 0.8, 0x6a4c2c); for (let k = 0; k < 8; k++) { const h2 = rand(0.04, 0.14); P3(N, tb - iw * 0.25 + (k % 4) * iw * 0.16, 0.86 + h2 / 2, 0.0 + (k / 4 | 0) * 0.36, iw * 0.13, h2, 0.26, pick([0x1d3f7a, 0xc8203a, 0xf2c400, 0x2a6a3a, 0xe8e0c8])); }
      for (let k = 0; k < 3; k++) { const q = P3(N, tb - iw * 0.2 + k * iw * 0.2, 1.1, 0.05, iw * 0.12, 0.28, 0.03, pick([0x1d3f7a, 0xc8203a, 0x2a6a3a])); q.rotation.x = -0.3; } }   // new titles standing up on the table
    else if (kind === 'cloth') { const tailor = id === 4;
      shelves([1.7, 2.2], (sy) => { const n = Math.round(iw / 0.3); for (let k = 0; k < n; k++) { const x = t - iw / 2 + (k + 0.5) * iw / n, c = pick([0xb0204a, 0xe8b020, 0x1d5fb0, 0x2f8a3a, 0x8a2a9a, 0xe86a10, 0xd6608a, 0x0f7a8a]);
        if (tailor) S(D.cyl, N, x, sy + 0.12, back, 0.09, iw / n * 0.0 + 0.32, 0.09, pick([0x2a2a3a, 0x5a4a3a, 0x3a4a6a, 0xd8d0c0, 0x8a7a6a]), Math.PI / 2); // bolts of suiting
        else for (let j = 0; j < 4; j++) { P3(N, x, sy + 0.04 + j * 0.06, back, iw / n * 0.86, 0.055, 0.28, c); P3(gold(), x, sy + 0.04 + j * 0.06, back + 0.141, iw / n * 0.86, 0.012, 0.002); } } });   // folded saris with their gold borders
      if (!tailor) { P3(alu(), t, 2.35, -0.9, iw, 0.035, 0.035); const n = Math.round(iw / 0.2); for (let k = 0; k < n; k++) { const x = t - iw / 2 + (k + 0.5) * iw / n, c = pick([0xb0204a, 0xe8b020, 0x1d5fb0, 0x2f8a3a, 0x8a2a9a, 0xe86a10, 0xd6608a, 0xc8a020, 0x0f7a8a]), s = P3(N, x, 1.62, -0.9 + rand(-0.06, 0.06), 0.16, 1.42, 0.035, c); s.rotation.y += rand(-0.5, 0.5); P3(gold(), x, 0.95, -0.9, 0.165, 0.05, 0.036); P3(N, x, 2.36, -0.9, 0.17, 0.02, 0.02, 0xc8c8c8); } }
      else { P3(N, t - iw * 0.15, 0.72, -0.75, iw * 0.5, 0.05, 0.6, 0x8a6a42); for (const e of [-1, 1]) P3(N, t - iw * 0.15 + e * iw * 0.22, 0.36, -0.75, 0.05, 0.7, 0.55, 0x3a3a3a); // tailor's table with the sewing machine and a tape
        P3(N, t - iw * 0.22, 0.86, -0.8, 0.34, 0.12, 0.16, 0x1a1a1a); P3(N, t - iw * 0.26, 1.0, -0.8, 0.08, 0.2, 0.14, 0x1a1a1a); P3(N, t - iw * 0.14, 1.08, -0.8, 0.24, 0.07, 0.12, 0x1a1a1a); S(D.cyl, N, t - iw * 0.06, 0.94, -0.8, 0.07, 0.03, 0.07, 0xd8c8a0, Math.PI / 2);
        P3(N, t, 0.75, -0.6, iw * 0.35, 0.004, 0.02, 0xf2c400); for (let k = 0; k < 4; k++) P3(N, t + iw * 0.1 + k * 0.08, 0.76 + k * 0.012, -0.7, 0.3, 0.012, 0.4, pick([0x3a4a6a, 0xd8d0c0, 0x8a2a2a])); }
      for (const e of [-1, 1]) { const mx = t + e * (iw / 2 - 0.35), c = tailor ? pick([0x2a2a3a, 0x3a4a6a]) : pick([0xb0204a, 0xe8b020, 0x2f8a3a, 0xd6608a]); // mannequins: stand, hips, waist, shoulders, neck, head; a sari draped over the shoulder, or a suit
        S(D.cyl, N, mx, 0.03, -0.25, 0.2, 0.05, 0.2, 0x2a2a2a); S(D.cyl, N, mx, 0.45, -0.25, 0.02, 0.85, 0.02, 0x2a2a2a); S(D.sph, N, mx, 0.95, -0.25, 0.19, 0.24, 0.14, c); S(D.sph, N, mx, 1.28, -0.25, 0.16, 0.2, 0.12, c); S(D.sph, N, mx, 1.5, -0.25, 0.2, 0.09, 0.12, c);
        S(D.cyl, N, mx, 1.62, -0.25, 0.04, 0.1, 0.04, 0xd8b090); S(D.sph, N, mx, 1.76, -0.25, 0.08, 0.1, 0.085, 0xd8b090); if (!tailor) { const dr = P3(N, mx + e * 0.04, 1.08, -0.18, 0.1, 0.9, 0.03, c); dr.rotation.z = 0.5 * e; P3(gold(), mx + e * 0.04, 1.08, -0.165, 0.025, 0.9, 0.031).rotation.z = 0.5 * e; S(D.frus, N, mx, 0.7, -0.25, 0.25, 0.55, 0.2, c, Math.PI); }
        else { P3(N, mx, 1.35, -0.18, 0.05, 0.3, 0.01, 0xf4f0e6); P3(N, mx, 1.42, -0.17, 0.035, 0.16, 0.012, 0x8a1c2a); } } }
    else if (kind === 'counter') { // mithai: steel trays in the glass counter heaped with laddoos, jalebis, barfi under silver leaf, gulab jamun and rasgulla in their bowls; boxes and tins behind
      const cw = iw * 0.86; P3(N, t, 0.42, -0.42, cw, 0.84, 0.58, 0x7a5a36); P3(N, t, 0.86, -0.42, cw + 0.04, 0.04, 0.62, 0xd8d0c0); P3(glassM(), t, 1.12, -0.42, cw, 0.5, 0.56).castShadow = false; P3(alu(), t, 1.38, -0.42, cw + 0.04, 0.03, 0.6); P3(gold(), t, 0.82, -0.12, cw, 0.03, 0.01);
      const nt = Math.max(3, Math.round(cw / 0.42)), tw = cw / nt;
      for (let r = 0; r < 2; r++) for (let k = 0; k < nt; k++) { const x = t - cw / 2 + (k + 0.5) * tw, o = -0.56 + r * 0.27, sw = (k + r * 2 + id) % 5; tray(x, 0.88, o, tw - 0.04, 0.24);
        if (sw === 0) { for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) S(D.sph, N, x - 0.1 + a * 0.1, 0.94, o - 0.05 + b * 0.1, 0.045, 0.045, 0.045, 0xf29a20); for (let a = 0; a < 2; a++) S(D.sph, N, x - 0.05 + a * 0.1, 1.01, o, 0.045, 0.045, 0.045, 0xf2a820); }
        else if (sw === 1) { for (let a = 0; a < 6; a++) S(D.arc, N, x - 0.11 + (a % 3) * 0.11, 0.925 + (a / 3 | 0) * 0.02, o - 0.04 + (a / 3 | 0) * 0.08, 0.045, 0.045, 0.045, 0xe8781a, Math.PI / 2, a); }
        else if (sw === 2) { for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) { const q = P3(N, x - 0.1 + a * 0.1, 0.92, o - 0.05 + b * 0.1, 0.075, 0.03, 0.075, pick([0xf4ecd8, 0xd8e8c0, 0xf0d0a8])); q.rotation.y += Math.PI / 4; const s2 = P3(alu(), x - 0.1 + a * 0.1, 0.937, o - 0.05 + b * 0.1, 0.07, 0.004, 0.07); s2.rotation.y += Math.PI / 4; } }
        else { const c = sw === 3 ? 0x5a1c0a : 0xf6f2e6; S(D.cyl, alu(), x, 0.94, o, 0.11, 0.08, 0.09); S(D.cyl, N, x, 0.975, o, 0.1, 0.01, 0.08, sw === 3 ? 0xa8601a : 0xf0ecd8); for (let a = 0; a < 5; a++) S(D.sph, N, x - 0.06 + (a % 3) * 0.06, 0.985, o - 0.03 + (a / 3 | 0) * 0.06, 0.032, 0.032, 0.032, c); } }
      shelves([1.3, 1.85, 2.35], (sy) => row(sy, 0.3, (x, y) => { if (Math.random() < 0.6) { P3(N, x, y + 0.06, back, 0.24, 0.12, 0.2, pick([0xe86a10, 0xc8203a, 0xf2c400, 0x1d5fb0])); P3(gold(), x, y + 0.06, back + 0.101, 0.244, 0.025, 0.002); } else S(D.cyl, alu(), x, y + 0.11, back, 0.09, 0.22, 0.09); })); }
    else if (kind === 'chai' || kind === 'lassi' || kind === 'xerox') {
      const cw = iw * 0.86; P3(N, t, 0.42, -0.42, cw, 0.84, 0.58, kind === 'xerox' ? 0x3a4a5a : 0x7a5a36); P3(N, t, 0.86, -0.42, cw + 0.04, 0.04, 0.62, 0xd8d0c0);
      if (kind === 'chai') { // the brass stove with its blue flame, a dented kettle steaming, a pan of milk, glasses and clay kulhads, jars of rusks
        const sx = t - cw * 0.3; P3(N, sx, 0.98, -0.42, 0.42, 0.2, 0.4, 0x2a2a2a); S(D.ring, MC.flame || (MC.flame = stdMat({color:0x6aa0ff, emissive:0x3a70ff, emissiveIntensity:1.4})), sx, 1.09, -0.42, 0.08, 0.08, 0.08, undefined, Math.PI / 2);
        S(D.cyl, alu(), sx, 1.24, -0.42, 0.15, 0.24, 0.15); S(D.dome, alu(), sx, 1.36, -0.42, 0.15, 0.07, 0.15); S(D.cyl, alu(), sx + 0.17, 1.3, -0.42, 0.02, 0.18, 0.02, undefined, 0, -0.9); S(D.ring, alu(), sx - 0.12, 1.32, -0.42, 0.09, 0.09, 0.09);
        S(D.cyl, alu(), sx + 0.36, 0.96, -0.32, 0.12, 0.12, 0.12); S(D.cyl, N, sx + 0.36, 1.015, -0.32, 0.11, 0.01, 0.11, 0xf2e8d0); P3(alu(), sx + 0.36 + 0.2, 1.0, -0.32, 0.22, 0.02, 0.02);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) S(D.frus, N, t + 0.05 + k * 0.1 + r * 0.05, 0.93 + r * 0.075, -0.5, 0.035, 0.07, 0.035, 0xa85a2a);   // a pyramid of kulhads
        for (let k = 0; k < 5; k++) S(D.cyl, glassM(), t + 0.15 + k * 0.08, 0.93, -0.28, 0.03, 0.08, 0.03); for (let k = 0; k < 3; k++) jar(t + cw * 0.3 + k * 0.14 - 0.14, 0.88, -0.56, 0xd8a050, 1.1); }
      else if (kind === 'lassi') { for (let k = 0; k < 3; k++) { const x = t - cw * 0.35 + k * 0.3; S(D.cyl, alu(), x, 1.06, -0.42, 0.13, 0.36, 0.13); S(D.ring, alu(), x, 1.24, -0.42, 0.13, 0.13, 0.13, undefined, Math.PI / 2); S(D.cyl, N, x, 1.22, -0.42, 0.12, 0.01, 0.12, 0xf4f0e0); }   // steel vessels of lassi and the wooden churner
        S(D.cyl, N, t - cw * 0.35 + 0.3, 1.45, -0.42, 0.012, 0.6, 0.012, 0x8a5a2a); for (let r = 0; r < 3; r++) for (let k = 0; k < 5 - r; k++) S(D.frus, N, t + 0.2 + k * 0.1 + r * 0.05, 0.93 + r * 0.085, -0.52, 0.04, 0.08, 0.04, 0xb8643a);
        for (let k = 0; k < 4; k++) { S(D.frus, N, t + 0.25 + k * 0.12, 0.93, -0.3, 0.045, 0.09, 0.045, 0xb8643a); S(D.sph, N, t + 0.25 + k * 0.12, 0.98, -0.3, 0.04, 0.02, 0.04, 0xfcf4e0); } }   // kulhads of lassi topped with malai
      else { P3(N, t - cw * 0.22, 1.25, -0.9, 0.9, 1.0, 0.7, 0xd8dce0); P3(N, t - cw * 0.22, 1.76, -0.9, 0.86, 0.04, 0.66, 0x3a3e44); P3(N, t + cw * 0.25, 1.0, -0.9, 0.8, 0.5, 0.6, 0x5a5e64); for (let k = 0; k < 5; k++) P3(N, t + cw * 0.25, 1.3 + k * 0.05, -0.9, 0.3, 0.04, 0.42, 0xf8f8f4); }
      shelves([1.3, 1.85, 2.35], (sy) => row(sy, 0.22, (x, y) => kind === 'xerox' ? (Math.random() < 0.5 ? [0, 1, 2].forEach(j => { P3(N, x, y + 0.03 + j * 0.06, back, 0.2, 0.055, 0.28, 0xf8f8f4); P3(N, x, y + 0.03 + j * 0.06, back + 0.141, 0.2, 0.02, 0.002, pick([0x1d5fb0, 0xc8203a, 0x2a9a5a])); }) : [0, 1, 2, 3].forEach(j => P3(N, x - 0.07 + j * 0.045, y + 0.15, back, 0.04, 0.3, 0.26, pick([0x1d3f7a, 0xc8203a, 0x2a2a2a, 0x2a9a5a, 0xf2c400])))) : jar(x, y, back, pick([0xf2c400, 0xd86a20, 0x7a2a1a, 0xc8203a, 0x2a9a5a, 0xe8d8b0]), 1.2))); }
    else if (kind === 'sacks') { // spices: open sacks with their mounds of chilli, turmeric, coriander, cumin; brass scoops; jars of whole spices behind
      shelves([1.2, 1.75, 2.3], (sy) => row(sy, 0.2, (x, y) => jar(x, y, back, pick([0x8a3a1a, 0x5a3a1a, 0x6a7a2a, 0xa8481a, 0x3a2a1a, 0xc8a040]), 1.15)));
      const n = Math.max(3, Math.round(iw / 0.58)), SP = [0xd8301a, 0xe8a020, 0xf2d040, 0x7a3a1a, 0x5a7a2a, 0xa83a1a, 0xc87a3a, 0x3a2a1a];
      for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) sack(t - iw / 2 + (k + 0.5) * iw / n, r ? 0.55 : -0.5, r ? 0.42 : 0.6, pick(SP), (k + r) % 2 === 0); }
    else if (kind === 'glass' || kind === 'cyber' || kind === 'photo' || kind === 'coach' || kind === 'jewel') { front(true); const dx = t - 0.5;
      if (kind === 'glass') { for (const e of [-0.28, 0.12]) { P3(N, dx + e * iw, 0.5, -0.7, iw * 0.3, 1.0, 0.5, 0xe8e8e8); for (let k = 0; k < 4; k++) { const x = dx + e * iw - iw * 0.11 + k * iw * 0.075; P3(N, x, 1.02, -0.66, 0.05, 0.04, 0.05, 0xd8dce0); const ph = P3(N, x, 1.1, -0.7, 0.07, 0.14, 0.012, 0x14181c); ph.rotation.x = -0.35; const sc = P3(scrM(), x, 1.1, -0.693, 0.06, 0.12, 0.002); sc.rotation.x = -0.35; } }
        P3(N, t, 1.8, back + 0.08, iw * 0.6, 1.0, 0.02, col); for (let k = 0; k < 18; k++) P3(N, t - iw * 0.27 + (k % 6) * iw * 0.108, 1.45 + (k / 6 | 0) * 0.3, back + 0.1, 0.08, 0.15, 0.02, pick([0xc8203a, 0x1d5fb0, 0x2a2a2a, 0xf2c400, 0xd6608a, 0x2a9a5a])); }   // a wall of phone cases and chargers
      else if (kind === 'cyber') { for (let k = 0; k < 2; k++) { const kx = dx - iw * 0.22 + k * iw * 0.3; P3(N, kx, 0.72, -1.0, iw * 0.26, 0.04, 0.6, 0x9a7a5a); P3(N, kx, 0.36, -1.0, 0.05, 0.7, 0.05, 0x3a3a3a); P3(N, kx, 1.0, -1.15, 0.5, 0.36, 0.04, 0x1a1a1a); P3(scrM(), kx, 1.0, -1.125, 0.44, 0.3, 0.01); P3(N, kx, 0.45, -0.6, 0.4, 0.06, 0.4, 0x2a3a6a); P3(N, kx, 0.75, -0.85, 0.36, 0.015, 0.12, 0x2a2a2a); } }
      else if (kind === 'photo') { for (let k = 0; k < 6; k++) { const fx = t - iw * 0.35 + (k % 3) * iw * 0.3, fy = 1.4 + (k / 3 | 0) * 0.7; P3(N, fx, fy, back + 0.06, 0.5, 0.6, 0.04, 0x3a2a1a); P3(gold(), fx, fy, back + 0.085, 0.46, 0.56, 0.005); P3(N, fx, fy, back + 0.09, 0.4, 0.5, 0.01, pick([0xd8b090, 0x8ab0d0, 0xe8d0c0, 0x9ac8a0])); }
        S(D.cyl, N, dx, 0.65, -0.6, 0.012, 1.1, 0.012, 0x2a2a2a); for (const e of [-1, 0, 1]) { const lg = S(D.cyl, N, dx + e * 0.1, 0.25, -0.6 + (e ? 0 : 0.1), 0.01, 0.55, 0.01, 0x2a2a2a); lg.rotation.z = e * 0.3; } P3(N, dx, 1.25, -0.6, 0.14, 0.11, 0.09, 0x1a1a1a); S(D.cyl, N, dx, 1.25, -0.53, 0.04, 0.07, 0.04, 0x2a2a2a, Math.PI / 2); S(D.dome, N, dx + 0.6, 1.6, -0.9, 0.3, 0.3, 0.3, 0xf4f4f0, -Math.PI / 2); }   // camera on its tripod, a studio umbrella
      else if (kind === 'coach') { P3(N, t, 1.7, back + 0.06, iw * 0.7, 1.0, 0.04, 0xf4f4f0); for (let k = 0; k < 6; k++) P3(N, t - iw * 0.28 + (k % 3) * iw * 0.2, 1.85 - (k / 3 | 0) * 0.25, back + 0.085, iw * 0.15, 0.02, 0.004, 0x1d3f7a); for (let k = 0; k < 3; k++) { P3(N, t - iw * 0.3 + k * iw * 0.3, 0.72, -0.85, iw * 0.24, 0.04, 0.42, 0xb08a5a); P3(N, t - iw * 0.3 + k * iw * 0.3, 0.42, -0.5, 0.36, 0.04, 0.36, 0x1d3f7a); P3(N, t - iw * 0.3 + k * iw * 0.3, 0.76, -0.85, 0.2, 0.02, 0.28, 0xf4f0e6); } }
      else { for (const e of [-0.25, 0.2]) { const jx = dx + e * iw; P3(N, jx, 0.45, -0.8, iw * 0.34, 0.9, 0.5, 0x5a1a2a); P3(glassM(), jx, 1.08, -0.8, iw * 0.34, 0.36, 0.5).castShadow = false; P3(N, jx, 0.92, -0.8, iw * 0.32, 0.03, 0.46, 0x8a1a2a);
        for (let k = 0; k < 2; k++) { const bx = jx - iw * 0.08 + k * iw * 0.16; S(D.cone, N, bx, 1.07, -0.82, 0.08, 0.26, 0.06, 0x3a0a14); S(D.sph, N, bx, 1.22, -0.82, 0.05, 0.06, 0.04, 0x3a0a14); S(D.ring, gold(), bx, 1.1, -0.79, 0.07, 0.09, 0.07, undefined, 0.35); S(D.sph, gold(), bx, 1.02, -0.76, 0.018, 0.022, 0.012); }   // velvet busts wearing necklaces with a pendant
        for (let k = 0; k < 6; k++) S(D.ring, gold(), jx + iw * 0.13, 0.96 + k * 0.022, -0.7, 0.045, 0.045, 0.045, undefined, Math.PI / 2); } } }   // a stack of bangles
    else if (kind === 'cycle') { const tg = GC.tyre || (GC.tyre = new THREE.TorusGeometry(0.32, 0.035, 6, 18)); for (let k = 0; k < Math.max(3, Math.round(iw / 0.5)); k++) { const ty = P3(N, t - iw / 2 + 0.3 + k * 0.5, 2.1, back + 0.08, 1, 1, 1, 0x1a1a1a); ty.geometry = tg; }
      shelves([0.8, 1.4], (sy) => row(sy, 0.22, (x, y) => Math.random() < 0.5 ? pkt(x, y, back, 0.16, 0.12, pick([0x2a2a2a, 0xc8203a, 0x1d5fb0])) : S(D.ring, N, x, y + 0.1, back, 0.1, 0.1, 0.1, 0x1a1a1a)));
      for (const e of [-1, 1]) { const bx = t + e * iw * 0.22, c = pick([0xc8203a, 0x1d3f7a, 0x2a2a2a, 0x2f8a3a]), oo = -0.75 + e * 0.15; // a bicycle on its stand: wheels with hubs, frame, saddle, handlebar
        for (const s of [-1, 1]) { S(D.ring, N, bx + s * 0.42, 0.34, oo, 0.33, 0.33, 0.12, 0x1a1a1a); S(D.cyl, alu(), bx + s * 0.42, 0.34, oo, 0.03, 0.05, 0.03, undefined, Math.PI / 2); }
        const bar = (x0, y0, x1, y1, cc = c) => { const L = Math.hypot(x1 - x0, y1 - y0), q = S(D.cyl, N, (x0 + x1) / 2, (y0 + y1) / 2, oo, 0.018, L, 0.018, cc); q.rotation.z = Math.atan2(x0 - x1, y1 - y0); };
        bar(bx - 0.42, 0.34, bx - 0.02, 0.36); bar(bx - 0.02, 0.36, bx - 0.1, 0.78); bar(bx - 0.42, 0.34, bx - 0.1, 0.74); bar(bx - 0.02, 0.36, bx + 0.32, 0.76); bar(bx - 0.1, 0.75, bx + 0.32, 0.76); bar(bx + 0.32, 0.76, bx + 0.42, 0.34); bar(bx + 0.32, 0.76, bx + 0.3, 0.92, 0x8a8e94);
        P3(N, bx - 0.11, 0.84, oo, 0.2, 0.05, 0.08, 0x1a1a1a); S(D.cyl, alu(), bx + 0.3, 0.93, oo, 0.015, 0.46, 0.015, undefined, Math.PI / 2); } }
    // ceiling lights
    for (const e of [-0.25, 0.25]) { const lp = P3(glowM(), t + e * iw, 2.74, -0.75, 0.3, 0.05, 0.3); lp.castShadow = false; }
  }
  function shopFront(G, x, z, len, axis, out, lvl = 2) { // row of shops along one wall (axis 'x': the wall runs along x and faces z = out). On the streets the bus uses, the ground floor is really open: each shop is a room 1.5 m deep with lit shelves at the back, a counter, goods, a shop window or a shutter, under a signboard and a sloping awning
    if (lvl >= 2) SHOPROWS.push([x, z, len, axis, out]);
    if (!shopGeo) { shopGeo = []; signGeo = []; inGeo = []; const sub = (i, xa, xb, ya, yb) => { const sg = new THREE.PlaneGeometry(1, 1), su = sg.attributes.uv; for (let k = 0; k < 4; k++) { su.setX(k, ((i % 8) + (xa + su.getX(k) * (xb - xa)) / 256) / 8); su.setY(k, 1 - ((i / 8 | 0) + (yb - su.getY(k) * (yb - ya)) / 256) / 2); } return sg; };
      for (let i = 0; i < 16; i++) { shopGeo.push(sub(i, 0, 256, 0, 256)); signGeo.push(sub(i, 4, 252, 6, 72)); inGeo.push(sub(i, 14, 242, 84, 252)); } }
    const m = MC.shop || (MC.shop = stdMat({map:T_SHOPS(), roughness:0.75})), mi = MC.shopIn || (MC.shopIn = stdMat({map:T_SHOPS(), emissive:0xffffff, emissiveMap:T_SHOPS(), emissiveIntensity:0.42, roughness:0.8})), n = Math.max(1, Math.round(len / 5.6)), w = len / n, ry = axis === 'x' ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2);
    const awn = MC.awn || (MC.awn = texMat(tex('awn', 64, 8, (g) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#ffffff' : '#9a9a9a'; g.fillRect(k * 8, 0, 8, 8); } }), 1, 1, {roughness:0.9, side:THREE.DoubleSide}));
    const vit = MC.vit || (MC.vit = stdMat({color:0xa8cfe0, transparent:true, opacity:0.28, roughness:0.08, metalness:0.3, depthWrite:false}));
    const at = (t, o) => axis === 'x' ? [x + t, z + out * o] : [x + out * o, z + t];
    const P3 = (mt, t, y, o, a, b, c, tint, cast) => { const [px, pz] = at(t, o), q = mesh(CG.box, mt, G, px, H(px, pz) + y, pz); q.scale.set(a, b, c); q.rotation.order = 'YXZ'; q.rotation.y = ry; q.castShadow = !!cast; if (tint !== undefined) q.userData.tint = tint; return q; };
    const PL = (geo, mt, t, y, o, a, b) => { const [px, pz] = at(t, o), s = new THREE.Mesh(geo, mt); s.scale.set(a, b, 1); s.position.set(px, H(px, pz) + y, pz); s.rotation.y = ry; s.receiveShadow = true; G.add(s); return s; };
    const N = fcN(), C = fcC();
    for (let i = 0; i < n; i++) { const t = -len / 2 + w * (i + 0.5), id = shopN++ % 16;
      if (lvl < 2) { PL(shopGeo[id], m, t, 1.9, 0.07, w, 3.9); continue; }
      if (n > 1 && i === ((Math.round(x * 3 + z * 7) % n) + n) % n) { const [px, pz] = at(t, 0); { const v = ((Math.round(x + z) % 3) + 3) % 3, near = HOMES.delhiDoor(v), far = HOMES.delhiDoorFar(v); near.userData.far = 44; far.userData.from = 44; for (const q of [near, far]) OBJ.put(G, q, px, H(px, pz), pz, ry, [w / 5.62, 1, 1]).castShadow = false; } P3(C, t, 2.0, -1.62, w - 0.1, 4, 0.12, 0xd8ccb4); continue; }
      const col = hexN(SHOPS[id][2]);
      P3(N, t, 3.32, 0.13, w - 0.3, 1.08, 0.24, 0x2c2824); PL(signGeo[id], m, t, 3.32, 0.26, w - 0.42, 0.96);
      P3(awn, t, 2.56, 0.74, w - 0.5, 0.05, 1.34, col, true).rotation.x = 0.36;
      P3(N, t, -0.18, 0.32, w - 0.1, 0.8, 0.62, 0xa8a094);
      const kind = SHOPKIND[id], closed = kind === 'shut' || (i * 5 + shopN * 3) % 13 === 0;
      if (closed) { shutter(P3, t, w, id); continue; }
      { const lit = MC.shopLit || (MC.shopLit = stdMat({color:0xffffff, emissive:0xffe2b0, emissiveIntensity:0.38, roughness:0.9})); P3(lit, t, 1.5, -1.52, w - 0.2, 2.9, 0.1, pick([0xf2e6cc, 0xe6eed8, 0xf0dcd0, 0xdce6ee])); }
      P3(N, t, 2.87, -0.72, w - 0.1, 0.14, 1.6, 0x4a4238); P3(N, t, 0.17, -0.72, w - 0.1, 0.1, 1.6, 0x8f887a);
      shopBody(P3, t, w, id, kind, col);
    }
    if (lvl >= 2) for (let i = 0; i <= n; i++) { P3(N, -len / 2 + w * i, 1.8, 0.16, 0.34, 4.3, 0.32, 0xc4bcac); P3(N, -len / 2 + w * i, 1.45, -0.74, 0.18, 2.9, 1.58, 0xb8ae9c); }
  }
  // windows in depth (the openings cut through the plaster skin): a dark room behind, curtains in Indian colours or a half-drawn blind, the glass,
  // painted frames with a fanlight bar, an iron grille in front (sometimes), on the bazaar's arched windows a pair of louvred wooden shutters folded open
  const holesOf = (len, base, top, fh, bay, hole, fn) => { const nb = Math.max(1, Math.round(len / bay));
    for (let r = 0; ; r++) { const fb = top - r * fh; if (fb <= base + 0.01 || fb - fh < base - 0.01) break;
      for (let c = 0; c < nb; c++) { const h = hole(r, c); if (h) fn(c * bay + h[0] * bay, c * bay + h[1] * bay, fb - h[3], fb - h[2], r, c); } } };
  const CURC = [0xd8602a, 0x8a1c3a, 0x1d7a8a, 0xf2e2b8, 0xe8b830, 0x6a3a8a, 0xf4f0e6, 0x2a7a4a];
  function winFill(B, s0, s1, ya, yb, seed, style) {   // style: 'door' (balcony door), 'win', 'arch' (bazaar), 'tall' (sandstone)
    const w = s1 - s0, h = yb - ya, sc = (s0 + s1) / 2, N = fcN(), r1 = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, r2 = Math.abs(Math.sin(seed * 78.233) * 9631.7) % 1;
    const fc = style === 'arch' ? [0x2f6a4a, 0x1d4f7a, 0x6a3a1a, 0x8a2a2a][r2 * 4 | 0] : style === 'tall' ? 0x5a3a1a : [0xf4f2ec, 0xe8e4d8, 0x3a6a8a][r2 * 3 | 0], ft = 0.06, fo = 0.07;
    B(ARCH.glass({frame:fc, fw:0.055, nx:2, ny:style === 'tall' ? 3 : style === 'door' ? 1 : 2, depth:0.08, refl:0.18}), sc, ya + h / 2, 0.02, w, h, 0.02, 0);   // the casements, the glass, the curtains and the room behind
    if (style === 'door') B(N, sc, ya + 0.2, 0.045, w - 0.1, 0.36, 0.03, 0, fc);
    if ((style === 'win' && r2 < 0.55) || style === 'tall') { const gc = style === 'tall' ? 0x2a2a26 : 0x26302a, n = Math.max(3, Math.round(w / 0.14));   // iron grille in front of the glass
      for (let k = 1; k < n; k++) B(N, s0 + k * w / n, ya + h / 2, 0.15, 0.018, h - 0.04, 0.018, 0, gc); for (const f of [0.08, 0.5, 0.92]) B(N, sc, ya + h * f, 0.15, w - 0.03, 0.025, 0.02, 0, gc); }
    if (style === 'arch') { const lv = MC.louv || (MC.louv = texMat(tex('louv', 32, 128, (g) => { for (let y = 0; y < 128; y += 8) { g.fillStyle = '#ffffff'; g.fillRect(0, y, 32, 6); g.fillStyle = '#8a8a8a'; g.fillRect(0, y + 6, 32, 2); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 3, 128); g.fillRect(29, 0, 3, 128); }), 1, 1, {roughness:0.7}));
      for (const e of [-1, 1]) { const q = B(lv, sc + e * (w / 2 + 0.26), ya + h * 0.47, 0.24 + 0.16, w / 2, h * 0.9, 0.03, 1, fc); q.rotation.y += e * 0.0; } }
  }
  // facades in depth: recessed windows behind the plaster skin, balconies, sunshades, sills, air conditioners, projecting bay windows (jharokhas), cornices, fins, pilasters and entrance canopies
  function facade(type, G, ox, oz, dx, dz, nx, nz, len, tw, th, top, base, hi, col) {
    const uw = Math.max(1, Math.round(len / tw)), tl = len / uw, C = fcC(), N = fcN();
    const B = (mt, s, y, o, a, b, c, cast, tint) => { const q = mesh(CG.box, mt, G, ox + dx * s + nx * o, y, oz + dz * s + nz * o); q.scale.set(dx ? a : c, b, dx ? c : a); q.castShadow = !!cast; if (tint !== undefined) q.userData.tint = tint; return q; };
    if (type === 'resi') { const bay = tl / 2;
      skin(ox, oz, dx, dz, nx, nz, len, base, top, 3, bay, (r, c) => r < 7 ? (((r % 3) + (c % 2)) % 2 === 0 ? [12 / 128, 116 / 128, 0.61, 2.39] : [28 / 128, 100 / 128, 0.7, 2.06]) : null, col, false);
      holesOf(len, base, top, 3, bay, (r, c) => r < 7 ? (((r % 3) + (c % 2)) % 2 === 0 ? [12 / 128, 116 / 128, 0.61, 2.39] : [28 / 128, 100 / 128, 0.7, 2.06]) : null, (s0, s1, ya, yb, r, c) => winFill(B, s0, s1, ya, yb, ox * 0.31 + oz * 0.17 + c * 3.7 + r * 1.3, ((r % 3) + (c % 2)) % 2 === 0 ? 'door' : 'win'));
      for (let r = 0, y = top; y - 3 > base && r < 7; r++, y -= 3) { B(N, len / 2, y - 2.93, 0.26, len, 0.14, 0.12, 0, 0xd8d0c0);
        for (let c = 0; c < uw * 2; c++) { const s = (c + 0.5) * bay;
          if (((r % 3) + (c % 2)) % 2 === 0) { OBJ.put(G, OBJ.balcony(((Math.round(ox * 3 + oz * 5) + c * 5 + r * 7) % 12 + 12) % 12), ox + dx * s + nx * 0.02, y - 2.44, oz + dz * s + nz * 0.02, Math.atan2(nx, nz), [bay * 0.875 / 2.6, 1, 1]); }
          else { B(C, s, y - 0.6, 0.42, bay * 0.66, 0.08, 0.52, 1, 0xd0c8b8); B(N, s, y - 2.1, 0.28, bay * 0.6, 0.08, 0.2, 0, 0xd8d0c0); B(N, s, y - 1.38, 0.06, 0.06, 1.36, 0.08, 0, 0xe6e0d2); if ((c * 7 + r * 13) % 5 < 2) OBJ.put(G, OBJ.wallAC(), ox + dx * (s + bay * 0.2) + nx * 0.1, y - 2.46, oz + dz * (s + bay * 0.2) + nz * 0.1, Math.atan2(nx, nz)); } } } }
    else if (type === 'bazaar') { const bay = tl / 2, jh = MC.jh || (MC.jh = texMat(tex('jharokha', 128, 128, (g) => { g.fillStyle = '#6e4c2a'; g.fillRect(0, 0, 128, 128); noiseOverlay(g, 128, 128, 0.14, 2); g.fillStyle = '#8a6a3a'; g.fillRect(0, 0, 128, 12); g.fillRect(0, 112, 128, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 12, 128, 3); for (let k = 0; k < 3; k++) { const x = 22 + k * 42; g.fillStyle = '#3a2814'; g.beginPath(); g.arc(x, 48, 16, Math.PI, 0); g.fill(); g.fillRect(x - 16, 48, 32, 56); g.fillStyle = '#20262c'; g.beginPath(); g.arc(x, 50, 12, Math.PI, 0); g.fill(); g.fillRect(x - 12, 50, 24, 50); g.fillStyle = 'rgba(160,190,200,.35)'; g.fillRect(x - 10, 54, 8, 44); g.fillStyle = 'rgba(0,0,0,.4)'; for (let j = 0; j < 5; j++) g.fillRect(x - 12, 86 + j * 3, 24, 1); } }), 1, 1, {roughness:0.8}));
      skin(ox, oz, dx, dz, nx, nz, len, base, top, 3.2, bay, (r, c) => r < 5 && !(((r % 2) + (c % 2)) % 2) ? [36 / 128, 92 / 128, 0.55, 2.6] : null, col, false);
      holesOf(len, base, top, 3.2, bay, (r, c) => r < 5 && !(((r % 2) + (c % 2)) % 2) ? [36 / 128, 92 / 128, 0.55, 2.6] : null, (s0, s1, ya, yb, r, c) => winFill(B, s0, s1, ya, yb, ox * 0.29 + oz * 0.13 + c * 2.9 + r * 1.7, 'arch'));
      for (let r = 0, y = top; y - 3.2 > base && r < 5; r++, y -= 3.2) { B(N, len / 2, y - 3.07, 0.29, len, 0.2, 0.18, 0, 0xf2eee2);
        for (let c = 0; c < uw * 2; c++) { const s = (c + 0.5) * bay;
          if (((r % 2) + (c % 2)) % 2) { B(jh, s, y - 1.65, 0.45, bay * 0.56, 2.25, 0.6, 1); B(C, s, y - 0.47, 0.5, bay * 0.62, 0.1, 0.74, 1, 0x8a6a3a); B(N, s, y - 2.85, 0.45, bay * 0.56, 0.16, 0.6, 0, 0x7a5a30); }
          else { B(C, s, y - 0.48, 0.4, bay * 0.52, 0.08, 0.42, 1, 0xf0ece0); B(N, s, y - 2.64, 0.3, bay * 0.5, 0.08, 0.22, 0, 0xf0ece0); } } } }
    else if (type === 'office') { const n = Math.max(2, Math.round(len / 6)), tc = hexN(col); for (let i = 0; i <= n; i++) B(C, clamp(i * len / n, 0.3, len - 0.3), (top + base) / 2, 0.24, 0.6, top - base, 0.48, 1, tc); B(C, len / 2, top - 0.3, 0.3, len + 0.4, 0.6, 0.6, 1, 0xeee8da); B(N, len / 2, top + 0.06, 0.34, len + 0.6, 0.12, 0.72, 0, 0xd8d2c4); }
    else if (type === 'glass') { const b0 = hi + 4.65; for (let i = 0; i <= uw * 4; i++) B(N, clamp(i * tl / 4, 0.06, len - 0.06), (top + b0) / 2, 0.1, 0.1, top - b0, 0.2, 0, 0xdfe8ee);
      { const cw = Math.min(5, len * 0.4), en = HOMES.entry({w:cw, h:3.1, d:1.4, stone:0xd8d4cc, frame:0x2a3036, canopy:1}), ex = ox + dx * len / 2, ez = oz + dz * len / 2; en.position.set(ex, H(ex + nx * 1.6, ez + nz * 1.6) + 0.02, ez); en.rotation.y = Math.atan2(nx, nz); scene.add(en); E.obb(ex + nx * 0.8, ez + nz * 0.8, cw + 0.8, 1.6, Math.atan2(nx, nz), 4); } }
    else if (type === 'sand') { const bay = tl / 3; skin(ox, oz, dx, dz, nx, nz, len, hi + 0.7, top, 4, bay, (r, c) => r < 4 ? [0.23, 0.77, 0.9, 3.3] : null, '#b8583a', false);
      holesOf(len, hi + 0.7, top, 4, bay, (r, c) => r < 4 ? [0.23, 0.77, 0.9, 3.3] : null, (s0, s1, ya, yb, r, c) => winFill(B, s0, s1, ya, yb, ox * 0.23 + c * 2.3 + r, 'tall'));
      for (let i = 0; i <= uw * 3; i++) B(N, clamp(i * tl / 3, 0.25, len - 0.25), (top + hi) / 2 - 0.3, 0.26, 0.5, top - hi + 0.6, 0.24, 0, 0xc86a48);
      for (let r = 0, y = top; y - 3 > hi && r < 4; r++, y -= 4) B(C, len / 2, y - 0.19, 0.22, len + 0.3, 0.4, 0.44, 1, 0xead9b8); B(N, len / 2, hi + 0.2, 0.2, len + 0.2, 1.0, 0.4, 0, 0xa85036); }
  }
  function chhatri(G, x, y, z, s = 1) { const st = toon(0xead9b8, {roughness:0.8}), rd = toon(0xb8583a, {roughness:0.8}); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(CG.cyl, st, G, x + a * 0.9 * s, y + 1.1 * s, z + b * 0.9 * s).scale.set(0.16 * s, 2.2 * s, 0.16 * s); mesh(CG.box, rd, G, x, y + 2.3 * s, z).scale.set(2.6 * s, 0.2 * s, 2.6 * s); const d = mesh(CG.sph, st, G, x, y + 2.4 * s, z); d.scale.set(1.15 * s, 1.0 * s, 1.15 * s); mesh(CG.cone, rd, G, x, y + 3.6 * s, z).scale.set(0.12 * s, 0.6 * s, 0.12 * s); }
  function billboard(x, y, z, ry, wide = 8) { const [txt, bg, fg] = ADS[adN++ % ADS.length]; const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
    for (const s of [-1, 1]) mesh(CG.box, toon(0x3a3a3a, {metalness:0.5}), g, s * wide * 0.35, 1.1, -0.1).scale.set(0.16, 2.2, 0.16);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(wide, 3.2), stdMat({map:textTex(txt.replace(/\s*[☕🏏]$/u, ''), {w:1024, h:410, bg, color:fg, art:true, side:adN % 2 ? 'left' : 'right'}), roughness:0.6, side:THREE.DoubleSide})); pl.position.y = 3.6; g.add(pl); mesh(CG.box, toon(0x2a2a2a), g, 0, 3.6, -0.08).scale.set(wide + 0.3, 3.5, 0.1); }
  function building(type, x0, x1, z0, z1, sides) {
    const w = x1 - x0 - 0.6, d = z1 - z0 - 0.6, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hs = [H(x0, z0), H(x1, z0), H(x0, z1), H(x1, z1)], lo = Math.min(...hs) - 0.8, hi = Math.max(...hs), G = new THREE.Group(), near = x1 > -LX - 30 && x0 < LX + 30 && z1 > -LZ - 30 && z0 < LZ + 30, lvl = near ? 2 : x1 > -LX - 100 && x0 < LX + 100 && z1 > -LZ - 100 && z0 < LZ + 100 ? 1 : 0;
    let h, m, tw, th, bc = '#b8583a';
    if (type === 'glass') { h = rand(30, 62); const tint = pick(['#5a9ac8', '#4a8a9a', '#6a8ab8', '#3a7a8a', '#7aa6c0']); m = FAC.glass(tint); tw = 12; th = 13; }
    else if (type === 'office') { h = rand(17, 32); const b = pick(['#d8d4c8', '#c8c0b0', '#e2dccc', '#b8b4a8']); m = FAC.office(b); tw = 12; th = 13; bc = b; }
    else if (type === 'sand') { h = rand(10, 15); m = FAC.sand(); tw = 9; th = 8; }
    else if (type === 'bazaar') { h = rand(8, 14); const b = pick(['#e8a0a8', '#8ac0d8', '#f2c860', '#9ad0a0', '#f0e2c8', '#d89a70', '#b8a0d8', '#e6d2a0']); m = FAC.bazaar(b); tw = 6; th = 6.4; bc = b; }
    else { h = rand(11, 24); const b = pick(['#e9d8b8', '#d8c09a', '#f0e2c8', '#c9a87a', '#e6c9c0', '#cfd8c8', '#e8d0a0']); m = FAC.resi(b); tw = 6; th = 9; bc = b; }
    const top = hi + h, hh = top - lo;
    const X0 = cx - w / 2, X1 = cx + w / 2, Z0 = cz - d / 2, Z1 = cz + d / 2, shops = near && type !== 'glass' && type !== 'sand', cy = (xa, za, xb, zb) => Math.min(H(xa, za), H(xb, zb)) + 3.85;
    bbox(m, w, hh, d, cx, lo + hh / 2, cz, tw, th, shops ? {zp:sides.zp && cy(X0, Z1, X1, Z1), zm:sides.zm && cy(X0, Z0, X1, Z0), xp:sides.xp && cy(X1, Z0, X1, Z1), xm:sides.xm && cy(X0, Z0, X0, Z1)} : null, hi); if (near) E.box(x0 + 0.3, x1 - 0.3, z0 + 0.3, z1 - 0.3, 99);
    if (near) { const base = hi + (type === 'glass' || type === 'sand' ? 0.4 : 4.1);
      if (sides.zp) facade(type, G, X0, Z1, 1, 0, 0, 1, w, tw, th, top, base, hi, bc); if (sides.zm) facade(type, G, X1, Z0, -1, 0, 0, -1, w, tw, th, top, base, hi, bc);
      if (sides.xp) facade(type, G, X1, Z1, 0, -1, 1, 0, d, tw, th, top, base, hi, bc); if (sides.xm) facade(type, G, X0, Z0, 0, 1, -1, 0, d, tw, th, top, base, hi, bc); }
    if (type === 'glass') { // podium lip, roof plant and the company name on the two street sides
      mesh(CG.box, toon(0xe8ecf0, {roughness:0.4}), G, cx, hi + 4.4, cz).scale.set(w + 0.5, 0.5, d + 0.5); mesh(CG.box, toon(0x9aa0a6, {metalness:0.4}), G, cx, top + 1.2, cz).scale.set(w * 0.5, 2.4, d * 0.5); mesh(CG.cyl, toon(0xd8d8d8, {metalness:0.6}), G, cx + w * 0.2, top + 5, cz).scale.set(0.08, 6, 0.08);
      if (near) { const nm = TECH[techN++ % TECH.length], st = stdMat({map:textTex(nm, {w:512, h:110, bg:'#0d1620', color:pick(['#3ad1ff', '#ffd400', '#ff7a3c', '#8affc0']), size:nm.length > 12 ? 50 : 62, icon:'mark'}), emissive:0x223344, emissiveIntensity:0.5, roughness:0.5});
      const sw = Math.min(w - 1, 11); for (const [ax, out, on] of [['x', 1, sides.zp], ['x', -1, sides.zm], ['z', 1, sides.xp], ['z', -1, sides.xm]]) { if (!on) continue; const s = new THREE.Mesh(new THREE.PlaneGeometry(ax === 'x' ? sw : Math.min(d - 1, 11), 2.4), st); s.position.set(ax === 'x' ? cx : cx + out * (w / 2 + 0.08), top - 2.2, ax === 'x' ? cz + out * (d / 2 + 0.08) : cz); s.rotation.y = ax === 'x' ? (out > 0 ? 0 : Math.PI) : (out > 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(s); } }
    } else if (type === 'sand') { if (lvl) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) chhatri(G, cx + a * (w / 2 - 1.6), top, cz + b * (d / 2 - 1.6)); mesh(CG.box, toon(0xead9b8), G, cx, top + 0.25, cz).scale.set(w + 0.4, 0.5, d + 0.4); }
    else { // rooftops: black water tanks, a stair head, sometimes a satellite dish; shops on the street sides
      for (let i = 0, n = lvl ? 1 + (Math.random() * 3 | 0) : 1; i < n; i++) { const tx = cx + rand(-w / 2 + 1.5, w / 2 - 1.5), tz = cz + rand(-d / 2 + 1.5, d / 2 - 1.5); OBJ.put(G, OBJ.sintex(i % 3), tx, top, tz, rand(0, 6), rand(0.9, 1.1)); }
      OBJ.put(G, OBJ.stairHead(Math.random() * 4 | 0), cx - w / 4, top + 1.25, cz + d / 4, pick([0, Math.PI, Math.PI / 2, -Math.PI / 2])); for (const s of [-1, 1]) { mesh(CG.box, toon(0xcfc8b8), G, cx, top + 0.45, cz + s * d / 2).scale.set(w, 0.9, 0.2); mesh(CG.box, toon(0xcfc8b8), G, cx + s * w / 2, top + 0.45, cz).scale.set(0.2, 0.9, d); }
      if (lvl) { if (sides.zp) shopFront(G, cx, cz + d / 2, w, 'x', 1, lvl); if (sides.zm) shopFront(G, cx, cz - d / 2, w, 'x', -1, lvl); if (sides.xp) shopFront(G, cx + w / 2, cz, d, 'z', 1, lvl); if (sides.xm) shopFront(G, cx - w / 2, cz, d, 'z', -1, lvl); }
      if (near && Math.random() < 0.16 && (sides.zp || sides.zm || sides.xp || sides.xm)) billboard(cx, top + 0.9, cz, sides.xp ? Math.PI / 2 : sides.xm ? -Math.PI / 2 : sides.zp ? 0 : Math.PI, Math.min(8, w - 2));
    }
    bake(G);
  }
  function block(x0, x1, z0, z1, typeOf) { // one city block cut into lots; lots on the edge of the block get street fronts
    for (let x = x0; x < x1 - 4;) { let w = Math.min(rand(12, 18), x1 - x); if (x1 - x - w < 7) w = x1 - x;
      for (let z = z0; z < z1 - 4;) { let d = Math.min(rand(14, 22), z1 - z); if (z1 - z - d < 7) d = z1 - z;
        building(typeOf(x + w / 2, z + d / 2), x, x + w, z, z + d, {xm:x === x0, xp:x + w >= x1 - 0.01, zm:z === z0, zp:z + d >= z1 - 0.01}); z += d; }
      x += w; }
  }
  function road(x0, x1, z0, z1, horiz, ea = true, eb = true) { // one stretch of road between two crossings. The lane markings stop 6 m before each crossing: there the asphalt is plain, with a stop line and a zebra crossing of its own, so no marking ever runs under another
    const a0 = horiz ? x0 : z0, a1 = horiz ? x1 : z1, wd = horiz ? z1 - z0 : x1 - x0, n = wd >= 14 ? 2 : 1, c0 = horiz ? z0 : x0, inPlay = (v) => Math.abs(v) < 176;
    const za = ea && inPlay(a0) && a1 - a0 > 16, zb2 = eb && inPlay(a1) && a1 - a0 > 16, m0 = a0 + (za ? 6.2 : 0), m1 = a1 - (zb2 ? 6.2 : 0);
    const strip = (s0, s1, yo, mat, uvf) => { const g = horiz ? gridGeo(s0, s1, z0, z1, 2, yo) : gridGeo(x0, x1, s0, s1, 2, yo), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), ac = (horiz ? z : x) - c0, al = horiz ? x : z, q = uvf(ac, al); uv.setXY(i, q[0], q[1]); } const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); };
    const mt = MC.road || (MC.road = texMat(tex('road', 64, 128, (c) => { c.fillStyle = '#48464a'; c.fillRect(0, 0, 64, 128); noiseOverlay(c, 64, 128, 0.2, 1); noiseOverlay(c, 64, 128, 0.1, 3); c.fillStyle = 'rgba(232,230,214,.8)'; c.fillRect(31, 0, 2, 54); c.fillStyle = 'rgba(232,210,90,.5)'; c.fillRect(2, 0, 1.5, 128); c.fillRect(60.5, 0, 1.5, 128); }), 1, 1, {polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-2}));
    strip(m0, m1, 0.02, mt, (ac, al) => [ac / wd * n, al / 12]);
    const zm = MC.zeb || (MC.zeb = texMat(tex('zebra', 32, 8, (c) => { c.fillStyle = '#48464a'; c.fillRect(0, 0, 32, 8); noiseOverlay(c, 32, 8, 0.14, 1); c.fillStyle = '#e6e4d8'; c.fillRect(6, 0, 19, 8); noiseOverlay(c, 32, 8, 0.07, 1); }), 1, 1, {polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4}));
    const sl = MC.stopL || (MC.stopL = stdMat({color:0xe6e4d8, roughness:0.9, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4}));
    const nst = Math.round((wd - 1) / 1.2), zuv = (ac) => [(ac - 0.5) / (wd - 1) * nst + 0.19, 0.5];
    const cut = (s0, s1, yo, mat, uvf) => { const g = horiz ? gridGeo(s0, s1, z0 + 0.5, z1 - 0.5, 2, yo) : gridGeo(x0 + 0.5, x1 - 0.5, s0, s1, 2, yo), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const q = uvf((horiz ? p.getZ(i) : p.getX(i)) - c0); uv.setXY(i, q[0], q[1]); } const m = new THREE.Mesh(g, mat); m.receiveShadow = true; scene.add(m); };
    if (za) { cut(a0 + 1.3, a0 + 4.3, 0.03, zm, zuv); cut(a0 + 5.2, a0 + 5.55, 0.03, sl, () => [0, 0]); }
    if (zb2) { cut(a1 - 4.3, a1 - 1.3, 0.03, zm, zuv); cut(a1 - 5.55, a1 - 5.2, 0.03, sl, () => [0, 0]); }
  }
  // pavements: slabs raised by a kerb (painted yellow and black, as in Delhi), with the kerb stones merged into one mesh
  let KB = null;
  const paveM = () => MC.pave || (MC.pave = texMat(tex('pave', 256, 256, (g, w, h) => { g.fillStyle = '#a89a80'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const o = y % 2 ? 16 : 0; g.fillStyle = pick(['#b0a288', '#a2947a', '#aa9c82', '#9c8e76', '#b6a88c', '#a09480']); g.fillRect(x * 32 + o - 32, y * 32, 31, 31); g.fillRect(x * 32 + o + 224, y * 32, 31, 31); g.fillRect(x * 32 + o, y * 32, 31, 31); } g.fillStyle = 'rgba(70,60,48,.5)'; for (let y = 0; y < 8; y++) g.fillRect(0, y * 32 + 31, w, 1); noiseOverlay(g, w, h, 0.1, 2); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(60,50,40,' + rand(0.05, 0.14).toFixed(2) + ')'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(8, 30), rand(6, 18), rand(0, 3), 0, 7); g.fill(); } }), 1, 1, {roughness:0.95}));
  const kerbT = () => tex('kerb', 64, 32, (g) => { g.fillStyle = '#b4aea2'; g.fillRect(0, 0, 64, 16); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 1, 16); g.fillRect(32, 0, 1, 16); g.fillStyle = '#d2b22e'; g.fillRect(0, 16, 32, 16); g.fillStyle = '#2c2a28'; g.fillRect(32, 16, 32, 16); noiseOverlay(g, 64, 32, 0.16, 2); });
  function kerbRun(xa, za, xb, zb, nx, nz) { // kerb stones along one edge of a pavement; (nx, nz) points to the road
    KB = KB || {p:[], n:[], u:[]};
    const L = Math.hypot(xb - xa, zb - za), n = Math.max(1, Math.ceil(L / 2)), tx = (xb - xa) / L, tz = (zb - za) / L, ix = -nx * 0.32, iz = -nz * 0.32;
    const q = (A, B, C, D, a, b, c, u0, u1, v0, v1) => { for (const [P, u, v] of [[A, u0, v0], [B, u1, v0], [C, u1, v1], [A, u0, v0], [C, u1, v1], [D, u0, v1]]) { KB.p.push(P[0], P[1], P[2]); KB.n.push(a, b, c); KB.u.push(u, v); } };
    for (let i = 0; i < n; i++) { const s0 = L * i / n, s1 = L * (i + 1) / n, ax = xa + tx * s0, az = za + tz * s0, bx = xa + tx * s1, bz = za + tz * s1, ha = H0(ax, az), hb = H0(bx, bz);
      q([ax, ha - 0.05, az], [bx, hb - 0.05, bz], [bx, hb + KERB + 0.006, bz], [ax, ha + KERB + 0.006, az], nx, 0, nz, s0 / 2, s1 / 2, 0, 0.5);
      q([ax, ha + KERB + 0.006, az], [bx, hb + KERB + 0.006, bz], [bx + ix, hb + KERB + 0.006, bz + iz], [ax + ix, ha + KERB + 0.006, az + iz], 0, 1, 0, s0 / 2, s1 / 2, 0.5, 1); }
  }
  function flushKerbs() { if (!KB) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(KB.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(KB.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(KB.u, 2)); const m = new THREE.Mesh(g, texMat(kerbT(), 1, 1, {side:THREE.DoubleSide, roughness:0.9})); m.receiveShadow = true; scene.add(m); KB = null; }
  function slab(x0, x1, z0, z1, step = 2, sides = 'nsew') { // raised pavement under one block
    const m = new THREE.Mesh(gridGeo(x0, x1, z0, z1, step, KERB, 4), paveM()); m.receiveShadow = true; scene.add(m);
    if (sides.includes('n')) kerbRun(x0, z0, x1, z0, 0, -1); if (sides.includes('s')) kerbRun(x0, z1, x1, z1, 0, 1); if (sides.includes('w')) kerbRun(x0, z0, x0, z1, -1, 0); if (sides.includes('e')) kerbRun(x1, z0, x1, z1, 1, 0);
  }
  function cpPavement(sx) { // the two blocks beside Connaught Place: pavement cut round the circus and along the radial road
    const R = 32.5, a0 = Math.asin(6 / R), a1 = Math.acos(8 / R), xr = R * Math.cos(a0), zr = R * Math.sin(a1);
    for (const sz of [-1, 1]) { const sh = new THREE.Shape(), ze = sz > 0 ? 104 : 8, zi = 60 + sz * 6, pts = [[8, ze], [56, ze], [56, zi], [xr, zi]];
      for (let i = 0; i <= 14; i++) { const a = a0 + (a1 - a0) * i / 14; pts.push([R * Math.cos(a), 60 + sz * R * Math.sin(a)]); }
      pts.forEach(([x, z], i) => i ? sh.lineTo(sx * x, -z) : sh.moveTo(sx * x, -z));
      const g = new THREE.ShapeGeometry(sh); g.rotateX(-Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { p.setY(i, KERB); uv.setXY(i, p.getX(i) / 4, p.getZ(i) / 4); } g.computeVertexNormals();
      const m = new THREE.Mesh(g, paveM()); m.receiveShadow = true; scene.add(m);
      slab(sx > 0 ? 56 : -89, sx > 0 ? 89 : -56, sz > 0 ? 66 : 8, sz > 0 ? 104 : 54, 2, '');
      kerbRun(sx * 8, ze, sx * 89, ze, 0, sz); kerbRun(sx * 89, ze, sx * 89, zi, sx, 0); kerbRun(sx * xr, zi, sx * 89, zi, 0, -sz); kerbRun(sx * 8, ze, sx * 8, 60 + sz * zr, -sx, 0);
      // kerb round the circus
      const f0 = Math.atan2(sz * Math.sin(a0), sx * Math.cos(a0)), f1 = Math.atan2(sz * Math.sin(a1), sx * Math.cos(a1)), lo = Math.min(f0, f1), len = Math.abs(f1 - f0);
      const km = MC.kerbArc || (MC.kerbArc = texMat(kerbT(), R * (a1 - a0) / 2, 0.5, {side:THREE.DoubleSide, roughness:0.9}));
      const cy = new THREE.Mesh(new THREE.CylinderGeometry(R, R, KERB + 0.05, 20, 1, true, Math.PI / 2 - lo - len, len), km); cy.position.set(CP.x, (KERB - 0.05) / 2 + 0.003, CP.z); scene.add(cy);
      const tp = new THREE.Mesh(new THREE.RingGeometry(R, R + 0.32, 20, 1, -lo - len, len), MC.kerbTop || (MC.kerbTop = toon(0xb4aea2, {roughness:0.9}))); tp.rotation.x = -Math.PI / 2; tp.position.set(CP.x, KERB + 0.006, CP.z); scene.add(tp); }
  }
  // ------------------------------------------------------------------ street life
  const barkM = () => MC.bark || (MC.bark = surf('bark', 1, 1)), leafA = () => MC.leafA || (MC.leafA = surf('leaves', 1.5, 1.5, {color:0xa0c080})), leafB = () => MC.leafB || (MC.leafB = surf('leaves', 1.5, 1.5, {color:0x86a868}));
  let TREES = [];
  const tree = (x, z, big) => { TREES.push([x, z, big]); const g = big ? VEG.tree({h:10, r:5, kind:'wide', tr:0.5, color:0x8fb070, lobes:8, sprigs:30}) : VEG.tree({h:rand(6.4, 7.6), r:rand(2.4, 2.9), tr:0.26, color:0xa8c888});
    if (big && !g.userData.vm) for (let i = 0; i < 7; i++) mesh(CG.cyl, toon(0x6a5a44), g, rand(-2.6, 2.6), 2.6, rand(-2.6, 2.6)).scale.set(0.045, 5.2, 0.045); // aerial roots of a banyan
    g.rotation.y = Math.random() * 6; put(g, x, z); bake(g); E.circle(x, z, big ? 0.7 : 0.5); };
  let GC = {};
  const lawnTex = () => tex('lawn', 256, 256, (g, w, h) => { g.fillStyle = '#6a8a44'; g.fillRect(0, 0, w, h); for (let k = 0; k < 8; k += 2) { g.fillStyle = 'rgba(150,200,110,.16)'; g.fillRect(k * 32, 0, 32, h); } for (let i = 0; i < 5200; i++) { g.strokeStyle = pick(['rgba(40,90,30,.35)', 'rgba(120,180,80,.35)', 'rgba(80,140,50,.3)', 'rgba(170,200,100,.22)']); const x = rand(0, w), y = rand(0, h); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rand(-2, 2), y - rand(2, 5)); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(40,80,30,' + rand(0.05, 0.12).toFixed(2) + ')'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(10, 30), rand(8, 20), 0, 0, 7); g.fill(); } for (let i = 0; i < 40; i++) { g.fillStyle = pick(['#f4f0e6', '#f2e060']); g.fillRect(rand(0, w), rand(0, h), 1.5, 1.5); } });
  const umbrella = (g, x, z, col, r = 1.2, y = 2.3) => { // market parasol: eight panels in two tones, a valance, ribs and a finial
    const um = MC.umb || (MC.umb = texMat(tex('umb', 64, 8, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#ffffff' : '#c4c4c4'; c.fillRect(k * 8, 0, 8, 8); } c.fillStyle = 'rgba(0,0,0,.12)'; for (let k = 0; k < 8; k++) c.fillRect(k * 8, 0, 1, 8); }), 1, 1, {roughness:0.85, side:THREE.DoubleSide, flatShading:true}));
    const cg = GC.umbC || (GC.umbC = new THREE.ConeGeometry(1, 0.42, 8, 1, true)), vg = GC.umbV || (GC.umbV = new THREE.CylinderGeometry(1, 1, 0.14, 8, 1, true)), st = toon(0x8a8a8a, {metalness:0.5});
    mesh(CG.cyl, st, g, x, y / 2, z).scale.set(0.022, y, 0.022); const c = mesh(cg, um, g, x, y + 0.14, z); c.scale.set(r, 1, r); c.userData.tint = col; const v = mesh(vg, um, g, x, y - 0.14, z); v.scale.set(r, 1, r); v.userData.tint = col; v.castShadow = false;
    mesh(CG.sph, st, g, x, y + 0.38, z).scale.setScalar(0.05); for (let k = 0; k < 4; k++) { const rb = mesh(CG.box, st, g, x, y - 0.06, z); rb.scale.set(r * 1.9, 0.015, 0.015); rb.rotation.y = k * Math.PI / 4; rb.castShadow = false; } };
  const wheel = (g, x, y, z, r) => { // cart wheel: tyre, rim and spokes drawn on both faces
    const wt = MC.whl || (MC.whl = stdMat({map:tex('whl', 64, 64, (c) => { c.clearRect(0, 0, 64, 64); c.fillStyle = '#1a1a1a'; c.beginPath(); c.arc(32, 32, 31, 0, 7); c.fill(); c.fillStyle = '#8a8f96'; c.beginPath(); c.arc(32, 32, 24, 0, 7); c.fill(); c.fillStyle = '#2a2a2a'; c.beginPath(); c.arc(32, 32, 21, 0, 7); c.fill(); c.strokeStyle = '#b8bcc2'; c.lineWidth = 2; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; c.beginPath(); c.moveTo(32, 32); c.lineTo(32 + Math.cos(a) * 22, 32 + Math.sin(a) * 22); c.stroke(); } c.fillStyle = '#6a6e74'; c.beginPath(); c.arc(32, 32, 5, 0, 7); c.fill(); }), transparent:true, alphaTest:0.5, side:THREE.DoubleSide, roughness:0.7})), dg = GC.disc || (GC.disc = new THREE.CircleGeometry(1, 18));
    const t = mesh(CG.cyl, toon(0x1a1a1a), g, x, y, z); t.scale.set(r, 0.07, r); t.rotation.x = Math.PI / 2; for (const s of [-1, 1]) { const d = mesh(dg, wt, g, x, y, z + s * 0.04); d.scale.setScalar(r); if (s < 0) d.rotation.y = Math.PI; d.castShadow = false; } };
  const plankM = () => MC.plank || (MC.plank = texMat(tex('plank', 128, 64, (c) => { c.fillStyle = '#9a6a3a'; c.fillRect(0, 0, 128, 64); for (let k = 0; k < 4; k++) { c.fillStyle = pick(['#a87644', '#8e6032', '#9c6c3c', '#b07e4a']); c.fillRect(0, k * 16, 128, 15); c.strokeStyle = 'rgba(60,36,14,.35)'; for (let i = 0; i < 5; i++) { c.beginPath(); const y = k * 16 + rand(2, 13); c.moveTo(0, y); c.bezierCurveTo(40, y + rand(-3, 3), 90, y + rand(-3, 3), 128, y); c.stroke(); } } noiseOverlay(c, 128, 64, 0.1, 1); }), 1, 1, {roughness:0.9}));
  function cart(x, z, ry, kind) { // hand carts and stalls: chai, chaat, ganna juice, momos, fruit
    const g = new THREE.Group(), wood = plankM(), steel = toon(0xc8ccd0, {metalness:0.7, roughness:0.35}), D = dG(), dark = toon(0x1a1a1a, {roughness:0.6}), clay = toon(0xa85a2a, {roughness:0.95}), glass = MC.cgl || (MC.cgl = stdMat({color:0xdfeef4, transparent:true, opacity:0.35, roughness:0.05, depthWrite:false}));
    const M = (geo, mat, px, py, pz, sx, sy, sz, rx = 0, ryy = 0, rz = 0) => { const m = mesh(geo, mat, g, px, py, pz); m.scale.set(sx, sy, sz); m.rotation.set(rx, ryy, rz); m.castShadow = false; return m; };
    const T = (c, o) => toon(c, Object.assign({roughness:0.6}, o || {}));
    const garland = (y, z0, x0, x1) => { for (let k = 0; ; k++) { const px = x0 + k * 0.07; if (px > x1) break; M(D.sph, T(k % 6 === 5 ? 0xf2e8d0 : k % 2 ? 0xf28a10 : 0xf2b020), px, y - Math.sin((px - x0) / (x1 - x0) * Math.PI) * 0.12, z0, 0.035, 0.035, 0.035); } };   // marigolds along the canopy
    if (kind === 'fruit') { M(CG.box, wood, 0, 0.78, 0, 2.3, 0.1, 1.25); for (const s of [-1, 1]) { M(CG.box, wood, 0, 0.88, s * 0.6, 2.3, 0.14, 0.05); M(CG.box, wood, s * 1.13, 0.88, 0, 0.05, 0.14, 1.25); wheel(g, s * 0.75, 0.42, 0.68, 0.42); wheel(g, s * 0.75, 0.42, -0.68, 0.42); }
      M(CG.box, T(0x3a3a3a), 0, 0.42, 0, 1.5, 0.05, 1.36); for (const s of [-1, 1]) M(CG.box, wood, 1.45, 0.86, s * 0.5, 0.7, 0.05, 0.05);
      // fruit heaped on red cloth in woven baskets: oranges, apples, guavas, pomegranates with their crowns, mangoes, papayas; bananas hang from the pole
      M(CG.box, T(0xa8141e, {roughness:0.95}), 0, 0.84, 0, 2.2, 0.01, 1.15);
      const heaps = [[-0.82, -0.3, 0xff8c00, 0.075, 'o'], [-0.28, -0.3, 0xc8203a, 0.07, 'o'], [0.26, -0.3, 0x8ac04a, 0.07, 'o'], [0.8, -0.3, 0xa8141e, 0.08, 'p'], [-0.82, 0.3, 0xf2c030, 0.075, 'm'], [-0.28, 0.3, 0x6ab04a, 0.07, 'o'], [0.26, 0.3, 0xf29a20, 0.1, 'y'], [0.8, 0.3, 0xe8d040, 0.07, 'o']];
      for (const [hx, hz, col, s, k] of heaps) { const m = T(col); M(D.cyl, wood, hx, 0.88, hz, 0.24, 0.06, 0.24); M(D.ring, wood, hx, 0.91, hz, 0.24, 0.24, 0.3, Math.PI / 2);
        const pts = k === 'y' ? [[0, 0, 0], [-0.09, 0, 0.06], [0.09, 0, -0.06], [0, 1, 0]] : [[-1, 0, -1], [1, 0, -1], [-1, 0, 1], [1, 0, 1], [0, 0, 0], [-0.5, 1, -0.5], [0.5, 1, -0.5], [-0.5, 1, 0.5], [0.5, 1, 0.5], [0, 2, 0]];
        for (const [a, b, c] of pts) { const px = hx + a * s * 1.15, pz = hz + c * s * 1.15, py = 0.94 + s + b * s * 1.5; if (k === 'y') M(D.sph, m, hx + a, 0.95 + s * 0.8 + b * 0.1, hz + c, s * 0.75, s * 0.75, s * 1.5, 0, 0.6 + a);
          else if (k === 'm') M(D.sph, m, px, py, pz, s, s * 0.85, s * 1.2, 0, b); else M(D.sph, m, px, py, pz, s, s, s); if (k === 'p') M(D.cone, T(0x6a0a10), px, py + s * 0.95, pz, s * 0.3, s * 0.4, s * 0.3); }
        const tag = M(CG.box, T(0xf2e8c8), hx, 1.25, hz + (hz > 0 ? 0.14 : -0.14), 0.16, 0.1, 0.005); M(CG.box, dark, hx, 1.12, hz + (hz > 0 ? 0.14 : -0.14), 0.006, 0.16, 0.006); M(CG.box, T(0xc8203a), hx, 1.25, hz + (hz > 0 ? 0.143 : -0.143), 0.1, 0.02, 0.002); }
      for (let k = 0; k < 6; k++) M(D.arc, T(0xe8d020), 0.1 + (k % 3) * 0.04, 2.0 - (k / 3 | 0) * 0.1, 0.05, 0.09, 0.09, 0.09, Math.PI / 2, (k % 3 - 1) * 0.5, Math.PI * 0.95);   // a hand of bananas on the pole
      M(D.cyl, dark, 0, 2.14, 0.05, 0.005, 0.1, 0.005);
      M(CG.box, steel, -0.2, 0.9, 0.32, 0.34, 0.1, 0.26); M(D.cyl, steel, -0.2, 1.02, 0.32, 0.16, 0.02, 0.16); for (let k = 0; k < 3; k++) M(D.cyl, dark, 0.2 + k * 0.07, 0.9 + k * 0.004, 0.36, 0.03 - k * 0.006, 0.05 - k * 0.01, 0.03 - k * 0.006); // scale and weights
      umbrella(g, 0, 0, pick([0xc8203a, 0x1d6fb0, 0xf2a020, 0x2f8a3a]), 1.55, 2.55); }
    else { const bc = kind === 'chai' ? 0x2a6a3a : kind === 'juice' ? 0x2a7a8a : kind === 'momo' ? 0xc8203a : 0x1d5fb0, bm = T(bc), cream = T(0xf2e9d0), brass = toon(0xd8a830, {metalness:0.75, roughness:0.3});
      // the cart: a painted body with raised panels and brass corners, a steel top, a shelf below, wheels, the push handle
      M(CG.box, bm, 0, 0.62, 0, 1.8, 0.96, 0.95); M(CG.box, cream, 0, 0.98, 0.48, 1.8, 0.1, 0.02); M(CG.box, cream, 0, 0.3, 0.48, 1.8, 0.1, 0.02);
      for (const s of [-1, 0, 1]) for (const f of [-1, 1]) { M(CG.box, bm, s * 0.58, 0.64, f * 0.49, 0.5, 0.48, 0.03); M(CG.box, cream, s * 0.58, 0.64, f * 0.506, 0.4, 0.38, 0.004); M(CG.box, bm, s * 0.58, 0.64, f * 0.51, 0.34, 0.32, 0.006); }
      for (const [a, b] of [[-0.9, 0.48], [0.9, 0.48], [-0.9, -0.48], [0.9, -0.48]]) M(CG.box, brass, a, 0.62, b, 0.04, 0.96, 0.04);
      M(CG.box, steel, 0, 1.13, 0, 1.9, 0.06, 1.05); M(CG.box, steel, 0, 1.17, -0.51, 1.9, 0.06, 0.02);
      for (const a of [-0.7, 0.7]) { wheel(g, a, 0.32, 0.53, 0.32); wheel(g, a, 0.32, -0.53, 0.32); } M(D.cyl, steel, -1.12, 1.0, 0, 0.02, 0.9, 0.02, Math.PI / 2); for (const s of [-0.42, 0.42]) M(CG.box, steel, -1.02, 1.0, s, 0.22, 0.03, 0.03);
      // canopy: steel posts, a striped roof with a fringed valance, marigolds, a bulb
      for (const [a, b] of [[-0.85, -0.45], [0.85, -0.45], [-0.85, 0.45], [0.85, 0.45]]) M(D.cyl, steel, a, 1.75, b, 0.016, 1.2, 0.016);
      const rc = kind === 'chai' ? 0xf4f0e6 : kind === 'juice' ? 0x2f8a3a : kind === 'momo' ? 0xf2c400 : 0xc8203a, roof = M(CG.box, MC.awn || toon(0xffffff), 0, 2.4, 0, 2.1, 0.06, 1.3); roof.userData.tint = rc;
      for (const s of [-1, 1]) { const vl = M(CG.box, MC.awn || toon(0xffffff), 0, 2.3, s * 0.65, 2.1, 0.16, 0.02); vl.userData.tint = rc; for (let k = -1.0; k <= 1.0; k += 0.1) M(D.cone, T(rc === 0xf4f0e6 ? 0x2a6a3a : 0xf4f0e6), k, 2.19, s * 0.66, 0.025, 0.07, 0.01, Math.PI); }
      garland(2.16, 0.62, -0.9, 0.9); M(D.cyl, dark, 0.5, 2.27, 0, 0.004, 0.2, 0.004); M(D.sph, MC.bulb || (MC.bulb = stdMat({color:0xfff2c0, emissive:0xffd070, emissiveIntensity:1.2})), 0.5, 2.14, 0, 0.04, 0.05, 0.04);
      if (kind === 'chai') { // the gas burner and its blue flame, a tall kettle with spout and handle, the pan of boiling milk, kulhads, glasses on a tray, jars of rusks, the cylinder below
        M(D.cyl, dark, -0.5, 1.19, 0, 0.16, 0.06, 0.16); M(D.ring, MC.flame || (MC.flame = stdMat({color:0x6aa0ff, emissive:0x3a70ff, emissiveIntensity:1.4})), -0.5, 1.23, 0, 0.08, 0.08, 0.08, Math.PI / 2);
        M(D.cyl, steel, -0.5, 1.4, 0, 0.13, 0.32, 0.13); M(D.dome, steel, -0.5, 1.56, 0, 0.13, 0.06, 0.13); M(D.sph, dark, -0.5, 1.63, 0, 0.02, 0.02, 0.02); M(D.cyl, steel, -0.35, 1.44, 0, 0.018, 0.22, 0.018, 0, 0, -0.9); M(D.ring, dark, -0.5, 1.68, 0, 0.1, 0.12, 0.1);
        M(D.cyl, steel, -0.12, 1.22, -0.24, 0.11, 0.1, 0.11); M(D.cyl, cream, -0.12, 1.27, -0.24, 0.1, 0.005, 0.1); M(CG.box, steel, -0.12, 1.24, -0.06, 0.02, 0.02, 0.24);
        for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) M(D.frus, clay, 0.12 + k * 0.09 + r * 0.045, 1.2 + r * 0.075, 0.25, 0.034, 0.07, 0.034);
        M(CG.box, steel, 0.25, 1.17, -0.2, 0.42, 0.012, 0.26); for (let k = 0; k < 8; k++) { M(D.cyl, glass, 0.1 + (k % 4) * 0.1, 1.215, -0.26 + (k / 4 | 0) * 0.12, 0.028, 0.08, 0.028); M(D.cyl, T(0xb87840), 0.1 + (k % 4) * 0.1, 1.2, -0.26 + (k / 4 | 0) * 0.12, 0.025, 0.05, 0.025); }
        for (let k = 0; k < 3; k++) { const jx = 0.62 + (k % 2) * 0.18, jz = -0.25 + k * 0.22; M(D.cyl, glass, jx, 1.3, jz, 0.08, 0.28, 0.08); for (let q = 0; q < 6; q++) M(CG.box, T(k === 1 ? 0xe8c070 : 0xc88a40), jx + rand(-0.03, 0.03), 1.2 + q * 0.035, jz, 0.08, 0.025, 0.05, 0, rand(0, 3)); M(D.cyl, T(0xc8203a), jx, 1.45, jz, 0.085, 0.025, 0.085); }
        M(D.cyl, T(0xc8203a, {roughness:0.4}), 0.3, 0.38, -0.1, 0.13, 0.42, 0.13); M(D.dome, T(0xc8203a, {roughness:0.4}), 0.3, 0.59, -0.1, 0.13, 0.08, 0.13); M(D.cyl, steel, 0.3, 0.68, -0.1, 0.03, 0.06, 0.03); }
      else if (kind === 'juice') { // the sugarcane press: a green machine with two spoked flywheels and the rollers, canes stood up ready, glasses of juice with lemon, an ice block, the bucket
        M(CG.box, T(0x2f8a3a, {metalness:0.3}), -0.3, 1.4, 0, 0.5, 0.48, 0.42); M(CG.box, T(0x1f6a2a, {metalness:0.3}), -0.3, 1.66, 0, 0.52, 0.06, 0.44);
        for (const s of [-1, 1]) { M(D.cyl, steel, -0.3, 1.46, s * 0.06, 0.07, 0.46, 0.07, 0, 0, Math.PI / 2); } for (const s of [-1, 1]) { const fx = -0.3, fz = s * 0.3; M(D.ring, T(0x1a4a2a, {metalness:0.4}), fx, 1.5, fz, 0.28, 0.28, 0.4); M(D.cyl, steel, fx, 1.5, fz, 0.04, 0.06, 0.04, Math.PI / 2); for (let k = 0; k < 6; k++) M(CG.box, T(0x1a4a2a, {metalness:0.4}), fx, 1.5, fz, 0.025, 0.54, 0.02, 0, 0, k * Math.PI / 6); }
        M(CG.box, steel, 0.0, 1.22, 0.18, 0.14, 0.06, 0.18, 0, 0, -0.3); M(D.cyl, glass, 0.12, 1.24, 0.2, 0.06, 0.16, 0.06); M(D.cyl, T(0x9ac850), 0.12, 1.22, 0.2, 0.055, 0.12, 0.055);
        for (let k = 0; k < 8; k++) { const c = M(D.cyl, T(k % 2 ? 0x7aa040 : 0x8ab050), 0.95, 1.6, -0.4 + k * 0.11, 0.022, 1.7, 0.022, 0, 0, 0.12); for (let q = 1; q < 6; q++) M(D.cyl, T(0x5a7a2a), 0.95 - 0.12 * (q * 0.28 - 0.84), 0.79 + q * 0.28, -0.4 + k * 0.11, 0.024, 0.015, 0.024, 0, 0, 0.12); }
        for (let k = 0; k < 5; k++) { M(D.cyl, glass, 0.25 + k * 0.12, 1.24, 0.28, 0.04, 0.14, 0.04); M(D.cyl, T(0xb8d060), 0.25 + k * 0.12, 1.21, 0.28, 0.037, 0.09, 0.037); M(CG.box, T(0xf2e040), 0.28 + k * 0.12, 1.31, 0.28, 0.03, 0.03, 0.005, 0, 0, 0.6); }
        M(CG.box, MC.ice || (MC.ice = stdMat({color:0xe8f4fa, transparent:true, opacity:0.75, roughness:0.1})), 0.45, 1.24, -0.2, 0.3, 0.14, 0.24); for (let k = 0; k < 6; k++) M(D.sph, T(pick([0xf2e040, 0x8ac040])), 0.15 + (k % 3) * 0.09, 1.2, -0.3 + (k / 3 | 0) * 0.08, 0.035, 0.03, 0.035);
        M(D.frus, T(0x2a6ad0), 0.5, 0.25, 0.8, 0.18, 0.32, 0.18, Math.PI); }
      else if (kind === 'momo') { // a three-tier steamer with its domed lid, plates of momos with pleated tops, chutney in squeeze bottles, paper plates, the gas cylinder below
        M(D.cyl, dark, -0.4, 1.19, 0, 0.2, 0.06, 0.2); for (let k = 0; k < 3; k++) { M(D.cyl, steel, -0.4, 1.3 + k * 0.17, 0, 0.23, 0.15, 0.23); M(D.ring, steel, -0.4, 1.375 + k * 0.17, 0, 0.235, 0.235, 0.1, Math.PI / 2); } M(D.dome, steel, -0.4, 1.73, 0, 0.23, 0.12, 0.23); M(D.sph, dark, -0.4, 1.86, 0, 0.03, 0.02, 0.03);
        for (const [px, pz] of [[0.25, -0.22], [0.6, -0.22], [0.25, 0.2], [0.6, 0.2]]) { M(D.cyl, T(0xf4f0e6), px, 1.17, pz, 0.15, 0.012, 0.15); for (let k = 0; k < 6; k++) { const a = k * 1.05, mx = px + Math.cos(a) * 0.08, mz = pz + Math.sin(a) * 0.08; M(D.sph, T(0xf4ecd8), mx, 1.2, mz, 0.04, 0.03, 0.04); M(D.cone, T(0xf4ecd8), mx, 1.24, mz, 0.018, 0.03, 0.018); } M(D.cyl, T(0xc8301a), px, 1.19, pz, 0.025, 0.015, 0.025); }
        for (const [c, px] of [[0xc8203a, 0.0], [0x2f8a3a, 0.08], [0xf2c400, 0.16]]) { M(D.cyl, T(c), px, 1.27, 0.38, 0.035, 0.16, 0.035); M(D.cone, T(0xf4f4f0), px, 1.38, 0.38, 0.02, 0.06, 0.02); }
        for (let k = 0; k < 8; k++) M(D.cyl, T(0xf4f0e6), 0.78, 1.17 + k * 0.012, 0.0, 0.11, 0.01, 0.11);
        M(D.cyl, T(0xc8203a, {roughness:0.4}), 0.3, 0.38, -0.1, 0.13, 0.42, 0.13); M(D.dome, T(0xc8203a, {roughness:0.4}), 0.3, 0.59, -0.1, 0.13, 0.08, 0.13); }
      else { // chaat: a glass box with tiers of golgappa puris, the matka of spiced water with a ladle, chutneys in steel bowls, a tawa of aloo tikki, leaf bowls
        M(CG.box, glass, 0.2, 1.42, -0.12, 1.0, 0.5, 0.6); M(CG.box, steel, 0.2, 1.68, -0.12, 1.02, 0.02, 0.62);
        for (let t2 = 0; t2 < 3; t2++) { const y = 1.2 + t2 * 0.14, n = 7 - t2 * 2; for (let a = 0; a < n; a++) for (let b = 0; b < 3; b++) M(D.sph, T(0xe8b860), -0.18 + t2 * 0.08 + a * 0.08, y, -0.3 + b * 0.12 + t2 * 0.02, 0.04, 0.035, 0.04); }
        M(D.sph, clay, -0.55, 1.33, 0.05, 0.2, 0.2, 0.2); M(D.cyl, clay, -0.55, 1.52, 0.05, 0.09, 0.06, 0.09); M(D.cyl, T(0xc8203a, {roughness:0.95}), -0.55, 1.49, 0.05, 0.11, 0.04, 0.11); M(D.cyl, steel, -0.45, 1.6, 0.1, 0.01, 0.3, 0.01, 0, 0, -0.4);
        for (const [c, px] of [[0x3a8a2a, 0.0], [0x6a2a0a, 0.18], [0xe8c030, 0.36], [0xf4f0e0, 0.54]]) { M(D.cyl, steel, px, 1.2, 0.33, 0.075, 0.06, 0.075); M(D.cyl, T(c), px, 1.225, 0.33, 0.068, 0.01, 0.068); }
        M(D.cyl, dark, -0.55, 1.18, -0.3, 0.2, 0.025, 0.2); for (let k = 0; k < 5; k++) M(D.sph, T(0xb8702a), -0.62 + (k % 3) * 0.08, 1.2, -0.34 + (k / 3 | 0) * 0.09, 0.035, 0.015, 0.035);
        for (let k = 0; k < 6; k++) M(D.frus, T(0x5a8a2a), 0.75, 1.18 + k * 0.012, -0.3, 0.06, 0.02, 0.06, Math.PI); }
      const lbl = {chai:['CHAI · चाय', '#2a6a3a'], juice:['GANNA JUICE', '#2a7a8a'], momo:['MOMOS', '#c8203a'], chaat:['CHAAT · GOLGAPPA', '#1d5fb0']}[kind], sg = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.42), MC['c' + kind] || (MC['c' + kind] = stdMat({map:textTex(lbl[0], {w:256, h:56, bg:lbl[1], color:'#fff', size:lbl[0].length > 12 ? 24 : 30}), side:THREE.DoubleSide}))); sg.position.set(0, 2.06, 0.685); g.add(sg); }
    put(g, x, z); g.rotation.y = ry; bake(g); E.circle(x, z, 1.0);
  }
  function tableSet(x, z, col) { const g = new THREE.Group(), pl = toon(col, {roughness:0.45}), steel = toon(0xd8dce0, {metalness:0.7, roughness:0.3}); // plastic café table (checked cloth on some) and four moulded chairs with arms
    mesh(CG.cyl, pl, g, 0, 0.72, 0).scale.set(0.5, 0.04, 0.5); mesh(CG.cyl, pl, g, 0, 0.36, 0).scale.set(0.045, 0.72, 0.045); mesh(CG.cyl, pl, g, 0, 0.02, 0).scale.set(0.26, 0.04, 0.26);
    if (Math.random() < 0.5) mesh(CG.cyl, MC.cloth2 || (MC.cloth2 = texMat(tex('check', 64, 64, (c) => { c.fillStyle = '#f4f0e6'; c.fillRect(0, 0, 64, 64); c.fillStyle = 'rgba(200,32,58,.55)'; for (let k = 0; k < 8; k += 2) { c.fillRect(k * 8, 0, 8, 64); c.fillRect(0, k * 8, 64, 8); } }), 1, 1, {roughness:0.9})), g, 0, 0.745, 0).scale.set(0.52, 0.012, 0.52);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6, cx = Math.cos(a) * 0.8, cz = Math.sin(a) * 0.8, ch = new THREE.Group(); mesh(CG.box, pl, ch, 0, 0.43, 0).scale.set(0.42, 0.04, 0.42); const bk = mesh(CG.box, pl, ch, 0, 0.72, -0.21); bk.scale.set(0.42, 0.5, 0.035); bk.rotation.x = -0.12; for (const s of [-1, 1]) { mesh(CG.box, pl, ch, s * 0.21, 0.62, 0).scale.set(0.035, 0.035, 0.4); mesh(CG.box, pl, ch, s * 0.21, 0.53, 0.18).scale.set(0.035, 0.2, 0.035); } for (const [u, w] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) mesh(CG.cyl, pl, ch, u, 0.21, w).scale.set(0.02, 0.42, 0.02); ch.position.set(cx, 0, cz); ch.rotation.y = -a + Math.PI / 2; g.add(ch); }
    for (let k = 0; k < 3; k++) { const a = rand(0, 6.28); mesh(CG.cyl, steel, g, Math.cos(a) * 0.26, 0.76, Math.sin(a) * 0.26).scale.set(0.11, 0.012, 0.11); mesh(CG.cyl, steel, g, Math.cos(a + 0.9) * 0.3, 0.8, Math.sin(a + 0.9) * 0.3).scale.set(0.03, 0.09, 0.03); }
    put(g, x, z); g.rotation.y = rand(0, 6); bake(g); E.circle(x, z, 0.75); }
  // things that stand on the pavements: litter bins, pillar boxes, electricity cabinets, planters, benches, street signs, parked bicycles, water coolers
  function prop(kind, x, z, ry) { const g = new THREE.Group(), iron = toon(0x26302a, {metalness:0.5, roughness:0.5}); let r = 0.4;
    if (kind === 'bin') { KIT.put(HOMES.streetBin(), g); }
    else if (kind === 'post') { KIT.put(HOMES.postBox(), g); }
    else if (kind === 'cab') { KIT.put(HOMES.cabinet(), g); r = 0.55; }
    else if (kind === 'plant') { const p = VEG.pot({kind:pick(['ball', 'flowers', 'fern', 'palm']), s:rand(0.9, 1.2), pot:pick([0xb8643a, 0xd8d2c4, 0x8a5a3a])}); g.add(p); }
    else if (kind === 'bench') { KIT.put(HOMES.gardenBench(), g); r = 0.75; }
    else if (kind === 'sign') { mesh(CG.cyl, iron, g, 0, 1.5, 0).scale.set(0.035, 3, 0.035); const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), MC['sg' + ry] || (MC['sg' + ry] = stdMat({map:textTex(pick(['JANPATH · जनपथ', 'SANSAD MARG', 'BARAKHAMBA RD', 'KASTURBA GANDHI MARG', 'CONNAUGHT PLACE →']), {w:256, h:60, bg:'#0f6a3a', color:'#fff', size:24}), side:THREE.DoubleSide}))); pl.position.set(0.6, 2.8, 0); g.add(pl); r = 0.2; }
    else if (kind === 'cooler') { KIT.put(HOMES.waterCooler(), g); }
    else { const v = makeVehicle('bike', pick([0xc8203a, 0x1d3f7a, 0x2a2a2a, 0x2f8a3a]), {lod:1, region:'delhi'}); v.g.rotation.z = 0.12; g.add(v.g); r = 0.5; }
    put(g, x, z); g.rotation.y = ry; bake(g); E.circle(x, z, r); }
  function dhaba(x0, x1, z0, z1, side, name, col) { // open-air street restaurant in an empty lot: tin-roof kitchen at the back, plastic tables, strings of bulbs, carts on the pavement
    ground(Math.min(x0, x1), Math.max(x0, x1), z0, z1, surf('dirt', 6, 6, {color:0xcbb694}), KERB + 0.02, 2, 1);
    const kx = side > 0 ? x1 - 5 : x0 + 5, kz = (z0 + z1) / 2 - 6, g = new THREE.Group(), tin = texMat(tex('tin', 64, 64, (c) => { c.fillStyle = '#9aa2a8'; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? 'rgba(0,0,0,.18)' : 'rgba(255,255,255,.15)'; c.fillRect(i * 8, 0, 4, 64); } c.fillStyle = 'rgba(140,70,30,.25)'; for (let i = 0; i < 6; i++) c.fillRect(rand(0, 60), rand(0, 60), rand(4, 14), rand(4, 10)); }), 4, 2, {metalness:0.5, roughness:0.5});
    for (const [a, b] of [[-3.6, -5.5], [3.6, -5.5], [-3.6, 5.5], [3.6, 5.5], [-3.6, 0], [3.6, 0]]) mesh(CG.cyl, toon(0x5a4a3a), g, a, 1.6, b).scale.set(0.1, 3.2, 0.1);
    const rf = mesh(CG.box, tin, g, 0, 3.3, 0); rf.scale.set(8.2, 0.08, 12.2); rf.rotation.z = -side * 0.12;
    mesh(CG.box, toon(0xd8d0c0, {roughness:0.9}), g, side * 3.3, 1.5, 0).scale.set(0.3, 3, 11.5); // back wall
    mesh(CG.box, toon(0x2f6a8a), g, -side * 2.2, 0.55, 0).scale.set(0.9, 1.1, 9); mesh(CG.box, toon(0xc8ccd0, {metalness:0.6, roughness:0.4}), g, -side * 2.2, 1.12, 0).scale.set(1.0, 0.05, 9.1); // serving counter
    const clay = toon(0xb86a3a, {roughness:0.95}); mesh(CG.cyl, clay, g, side * 1.6, 0.6, -3.6).scale.set(0.6, 1.2, 0.6); mesh(CG.cyl, stdMat({color:0x2a1408, emissive:0xff5a10, emissiveIntensity:0.9}), g, side * 1.6, 1.21, -3.6).scale.set(0.36, 0.03, 0.36); // tandoor
    for (const kz2 of [-0.6, 1.6]) { mesh(CG.box, toon(0x3a3a3a), g, side * 1.4, 0.45, kz2).scale.set(1.0, 0.9, 1.0); const kd = mesh(CG.sph, toon(0x1a1a1a, {metalness:0.5}), g, side * 1.4, 0.98, kz2); kd.scale.set(0.4, 0.16, 0.4); mesh(CG.cyl, toon(kz2 < 0 ? 0xe8b020 : 0xb85a1a), g, side * 1.4, 1.04, kz2).scale.set(0.3, 0.03, 0.3); }
    for (let k = 0; k < 3; k++) { mesh(CG.cyl, toon(0xc8203a, {metalness:0.3, roughness:0.5}), g, side * 2.4, 0.45, 3.6 + k * 0.6).scale.set(0.17, 0.9, 0.17); mesh(CG.cyl, toon(0x8a8a8a), g, side * 2.4, 0.97, 3.6 + k * 0.6).scale.set(0.06, 0.14, 0.06); }
    for (let k = 0; k < 5; k++) mesh(CG.cyl, toon(0xc8ccd0, {metalness:0.7, roughness:0.3}), g, -side * 2.2, 1.27, -3.5 + k * 1.7).scale.set(0.22, 0.26, 0.22); // dal, sabzi, rice
    { const st = toon(0xc8ccd0, {metalness:0.7, roughness:0.3}), D = dG(); [0xe8b020, 0x6a8a2a, 0xf4f0e6, 0xc8501a, 0x8a3a1a].forEach((c, k) => { const z2 = -3.5 + k * 1.7; mesh(D.cyl, toon(c, {roughness:0.7}), g, -side * 2.2, 1.395, z2).scale.set(0.2, 0.01, 0.2); mesh(D.ring, st, g, -side * 2.2, 1.4, z2).scale.set(0.22, 0.22, 0.25); const l = mesh(D.cyl, st, g, -side * 2.1, 1.5, z2 + 0.08); l.scale.set(0.012, 0.36, 0.012); l.rotation.z = side * 0.5; mesh(D.dome, st, g, -side * 2.0, 1.33, z2 + 0.08).scale.set(0.05, 0.03, 0.05); });   // what is in the pots, each with its ladle
      for (let k = 0; k < 10; k++) mesh(D.cyl, st, g, -side * 2.2, 1.17 + k * 0.012, 4.2).scale.set(0.2, 0.01, 0.2); mesh(D.cyl, toon(0x8a6a3a, {roughness:0.95}), g, -side * 2.2, 1.2, -4.6).scale.set(0.2, 0.12, 0.2); for (let k = 0; k < 6; k++) mesh(D.cyl, toon(0xd8a860, {roughness:0.9}), g, -side * 2.2 + rand(-0.05, 0.05), 1.27 + k * 0.008, -4.6 + rand(-0.05, 0.05)).scale.set(0.12, 0.005, 0.12);   // a stack of steel thalis, a basket of rotis
      mesh(D.dome, toon(0x1a1a1a, {metalness:0.5}), g, side * 1.6, 1.25, -3.6).scale.set(0.3, 0.06, 0.3); for (let k = 0; k < 4; k++) { const sk = mesh(D.cyl, st, g, side * 1.6 + (k - 1.5) * 0.12, 1.5, -3.6); sk.scale.set(0.008, 0.7, 0.008); sk.rotation.x = 0.2; } }   // naan on the tandoor's skewers
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 1.3), stdMat({map:textTex(name, {w:512, h:90, bg:col, color:'#fff8d0', size:58}), side:THREE.DoubleSide})); sg.position.set(-side * 4.15, 3.5, 0); sg.rotation.y = -side * Math.PI / 2; g.add(sg);
    const mn = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2), stdMat({map:textTex(['THALI ₹80', 'ROTI · DAL', 'PANEER', 'CHAI ₹10'], {w:192, h:256, bg:'#1a1a1a', color:'#f4f0e6', size:30})})); mn.position.set(side * 3.12, 1.9, 4.6); mn.rotation.y = -side * Math.PI / 2; g.add(mn);
    put(g, kx, kz); scene.add(g); g.updateMatrixWorld(true); for (const o of [sg, mn]) { scene.attach(o); } bake(g); E.obb(kx + side * 1.2, kz, 5.6, 12, 0, 99);
    // tables, bulbs strung between poles, customers and the cook
    const cols = [0xc8203a, 0x1d5fb0, 0xf4f0e6, 0x2f8a3a]; let n = 0;
    for (let tx = Math.min(x0, x1) + 5; tx < Math.max(x0, x1) - 11; tx += 4.6) for (let tz = z0 + 5; tz < z1 - 4; tz += 4.8) { const px = side > 0 ? tx : tx + 6; if (Math.hypot(px - kx, tz - kz) < 8.5 && Math.abs(px - kx) < 5.5) continue; tableSet(px + rand(-0.4, 0.4), tz + rand(-0.4, 0.4), cols[n++ % 4]); }
    const B = new THREE.Group(), bm = stdMat({color:0xfff2c0, emissive:0xffd070, emissiveIntensity:1.2}); const ps = [[x0 + 2, z0 + 2], [x1 - 2, z0 + 2], [x1 - 2, z1 - 2], [x0 + 2, z1 - 2]];
    ps.forEach(([a, b], i) => { mesh(CG.cyl, toon(0x4a4a4a), B, a, H(a, b) + 2.3, b).scale.set(0.07, 4.6, 0.07); const [c, d] = ps[(i + 1) % 4]; for (let k = 1; k < 12; k++) { const t = k / 12, bx = a + (c - a) * t, bz = b + (d - b) * t; mesh(CG.sph, bm, B, bx, H(bx, bz) + 4.5 - Math.sin(t * Math.PI) * 0.7, bz).scale.setScalar(0.09); } }); bake(B);
    for (let i = 0; i < 3; i++) { const o = outfit(pick(['worker', 'student', 'uni', 'retiree', 'crowd'])), c = makeChar(o), px = i ? rand(Math.min(x0, x1) + 4, Math.max(x0, x1) - 10) + (side > 0 ? 0 : 6) : kx - side * 3.2, pz = i ? rand(z0 + 4, z1 - 4) : kz + 1; const q = {x:px, y:H(px, pz), z:pz}; resolve(q, 0.45); c.root.position.set(q.x, H(q.x, q.z), q.z); c.root.rotation.y = i ? rand(0, 6) : -side * Math.PI / 2 + Math.PI; scene.add(c.root); animChar(c, 0.05, 0, 'idle'); diners.push(c); }
  }
  function pole(x, z, nx, nz, G) { if (lift(x, z) === 0) return; if (Math.abs(x) < LX && Math.abs(z) < LZ) E.circle(x, z, 0.2); const dk = toon(0x4a4640, {roughness:0.9}); mesh(CG.cyl, dk, G, x, H(x, z) + 4, z).scale.set(0.13, 8, 0.13); const arm = mesh(CG.box, dk, G, x, H(x, z) + 7.4, z); arm.scale.set(nx ? 0.1 : 1.8, 0.1, nx ? 1.8 : 0.1);
    if (Math.random() < 0.3) mesh(CG.box, toon(0x6a7078, {metalness:0.5}), G, x, H(x, z) + 5.6, z).scale.set(0.8, 1.1, 0.7); // transformer
    if (nx !== undefined && (nx || nz)) for (const o of [-0.7, 0, 0.7]) { const ax = x + (nz ? o : 0), az = z + (nx ? o : 0), bx = ax + nx, bz = az + nz, L = Math.hypot(nx, nz), w = mesh(CG.box, toon(0x161616), G, (ax + bx) / 2, (H(ax, az) + H(bx, bz)) / 2 + 7.25 - Math.abs(o) * 0.2, (az + bz) / 2); w.scale.set(0.025, 0.025, L); w.rotation.y = Math.atan2(nx, nz); w.rotation.x = -Math.atan2(H(bx, bz) - H(ax, az), L); w.castShadow = false; } }
  // ------------------------------------------------------------------ world
  function world() {
    diners = []; TREES = []; SHOPROWS = P._rows = []; TXC = {}; MC = {}; GC = {}; BM = {}; shopGeo = null; shopN = 0; techN = 0; adN = 0;
    // ground: asphalt under the whole street grid (fine lattice in the playable area, coarser beyond), dry land far away
    const GX = EX + 12, GZ = EZ + 12, plainT = tex('roadPlain', 128, 128, (c) => { c.fillStyle = '#48464a'; c.fillRect(0, 0, 128, 128); noiseOverlay(c, 128, 128, 0.2, 1); noiseOverlay(c, 128, 128, 0.1, 3); }), asph = (rx, rz) => texMat(plainT, rx * 1.6, rz * 1.6);
    ground(-162, 162, -162, 162, asph(40, 40), 0, 2);
    ground(-GX, -162, -GZ, GZ, asph(18, 78), 0, 4); ground(162, GX, -GZ, GZ, asph(18, 78), 0, 4); ground(-162, 162, -GZ, -162, asph(40, 18), 0, 4); ground(-162, 162, 162, GZ, asph(40, 18), 0, 4);
    const dry = (rx, rz) => surf('drygrass', rx, rz, {color:0xd8cba8});
    ground(-900, -GX, -900, 900, dry(50, 140), -0.1, 12); ground(GX, 900, -900, 900, dry(50, 140), -0.1, 12); ground(-GX, GX, -900, -GZ, dry(50, 50), -0.1, 12); ground(-GX, GX, GZ, 900, dry(50, 50), -0.1, 12);
    // roads: every stretch runs from one crossing to the next (the crossings themselves are plain asphalt with zebra crossings)
    { const XR = [[-202, -190], [-101, -89], [-8, 8], [89, 101], [190, 202]], ZR = [[-116, -104], [-8, 8], [104, 116], [204, 216]];
      const zs = [[ZN, -116], [-104, -8], [8, 104], [116, 204], [216, GZ]], xs = [[-GX, -202], [-190, -101], [-89, -8], [8, 89], [101, 190], [202, GX]];
      for (const [x0, x1] of XR) for (const [z0, z1] of zs) { if (x0 === -8) { if (z0 === ZN) continue; if (z0 === 8) { road(x0, x1, 8, 28, false, true, false); road(x0, x1, 92, 104, false, false, false); continue; } } road(x0, x1, z0, z1, false); }
      for (const [z0, z1] of ZR) for (const [x0, x1] of xs) road(x0, x1, z0, z1, true);
      road(32, 89, 54, 66, true, false, true); road(-89, -32, 54, 66, true, true, false); }
    // pavements under every block; the ground of Jantar Mantar is paved in red sandstone at street level, with lawns under the palms
    for (const [x0, x1] of XB) for (const [z0, z1] of ZB) { if (Math.abs(x0 + x1) < 100 && z0 === 8) continue; slab(x0, x1, z0, z1, Math.abs(x0 + x1) < 300 && z0 < 200 ? 2 : 4); }
    for (const [x0, x1] of XB) if (Math.abs(x0 + x1) > 100) slab(x0, x1, ZN, -116, 2, 'swe');
    cpPavement(1); cpPavement(-1); flushKerbs();
    ground(-89, 89, ZN, -116, texMat(tex('pave'), 44, 20, {color:0xe6b49c, roughness:0.95}), 0.02, 2, 1);
    for (const s of [-1, 1]) ground(s > 0 ? 34 : -58, s > 0 ? 58 : -34, -143.6, -121, texMat(lawnTex(), 4, 4, {roughness:1}), 0.04, 2, 2);
    // Connaught Place (flat ground): ring road, central park with the giant national flag, white colonnaded blocks around it
    const ringM = texMat(getTex('asphalt'), 8, 8); ringM.polygonOffset = true; ringM.polygonOffsetFactor = -2; ringM.polygonOffsetUnits = -4; const ring = new THREE.Mesh(new THREE.RingGeometry(19.5, 32.5, 72), ringM); ring.rotation.x = -Math.PI / 2; ring.position.set(CP.x, 0.04, CP.z); ring.receiveShadow = true; scene.add(ring);
    const lane = new THREE.Mesh(new THREE.RingGeometry(25.85, 26.15, 72), new THREE.MeshBasicMaterial({color:0xe6e6dc, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6})); lane.rotation.x = -Math.PI / 2; lane.position.set(CP.x, 0.055, CP.z); scene.add(lane);
    const pkM = texMat(lawnTex(), 6, 6, {roughness:1}); pkM.polygonOffset = true; pkM.polygonOffsetFactor = -3; pkM.polygonOffsetUnits = -6; const park = new THREE.Mesh(new THREE.CircleGeometry(19.5, 64), pkM); park.rotation.x = -Math.PI / 2; park.position.set(CP.x, 0.06, CP.z); park.receiveShadow = true; scene.add(park);
    const kerb = new THREE.Mesh(new THREE.TorusGeometry(19.6, 0.25, 6, 72), toon(0xd8d4c8)); kerb.rotation.x = Math.PI / 2; kerb.position.set(CP.x, 0.2, CP.z); scene.add(kerb);
    { const G = new THREE.Group(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2; mesh(CG.cyl, toon(0x2a3a2a, {metalness:0.5}), G, CP.x + Math.cos(a) * 19.2, 0.5, CP.z + Math.sin(a) * 19.2).scale.set(0.05, 1, 0.05); }
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.4, bx = CP.x + Math.cos(a) * 9.9, bz = CP.z + Math.sin(a) * 9.9, b = new THREE.Group(); mesh(CG.box, toon(0x8a5a2a), b, 0, 0.45, 0).scale.set(1.8, 0.08, 0.5); mesh(CG.box, toon(0x8a5a2a), b, 0, 0.8, -0.22).scale.set(1.8, 0.4, 0.06); for (const s of [-0.75, 0.75]) mesh(CG.box, toon(0x2a2a2a), b, s, 0.22, 0).scale.set(0.08, 0.44, 0.45); b.position.set(bx, 0, bz); b.rotation.y = -a - Math.PI / 2; G.add(b); }
      for (const fx of [-15.6, 15.6]) { mesh(CG.cyl, toon(0xe8e4d8), G, CP.x + fx, 0.3, CP.z).scale.set(1.9, 0.6, 1.9); { const wm = MC.water || (MC.water = texMat(tex('water', 128, 128, (c) => { const gr = c.createRadialGradient(64, 64, 4, 64, 64, 64); gr.addColorStop(0, '#9ad8ec'); gr.addColorStop(1, '#3a8ab4'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128); c.strokeStyle = 'rgba(255,255,255,.35)'; for (let k = 0; k < 9; k++) { c.lineWidth = rand(0.6, 1.8); c.beginPath(); c.arc(64 + rand(-6, 6), 64 + rand(-6, 6), 8 + k * 6.5, rand(0, 6), rand(0, 6) + 4); c.stroke(); } c.fillStyle = 'rgba(255,255,255,.5)'; for (let k = 0; k < 40; k++) c.fillRect(rand(0, 128), rand(0, 128), rand(1, 4), 1); }), 1, 1, {roughness:0.08, metalness:0.25, transparent:true, opacity:0.9})); const wd = mesh(GC.wdisc || (GC.wdisc = new THREE.CircleGeometry(1, 28)), wm, G, CP.x + fx, 0.585, CP.z); wd.rotation.x = -Math.PI / 2; wd.scale.setScalar(1.72); wd.castShadow = false; const jm = MC.jet || (MC.jet = stdMat({color:0xffffff, transparent:true, opacity:0.55, roughness:0.2, depthWrite:false})); const j = mesh(CG.cyl, jm, G, CP.x + fx, 2.1, CP.z); j.scale.set(0.05, 1.5, 0.05); j.castShadow = false; const cr = mesh(CG.sph, jm, G, CP.x + fx, 2.85, CP.z); cr.scale.set(0.3, 0.16, 0.3); cr.castShadow = false; for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283, dq = mesh(CG.sph, jm, G, CP.x + fx + Math.cos(a) * 0.55, 2.2, CP.z + Math.sin(a) * 0.55); dq.scale.set(0.06, 0.5, 0.06); dq.castShadow = false; const d2 = mesh(CG.sph, jm, G, CP.x + fx + Math.cos(a) * 0.95, 1.2, CP.z + Math.sin(a) * 0.95); d2.scale.set(0.05, 0.42, 0.05); d2.castShadow = false; } } mesh(CG.cyl, toon(0xe8e4d8), G, CP.x + fx, 0.8, CP.z).scale.set(0.18, 1.2, 0.18); mesh(CG.cyl, toon(0xe8e4d8), G, CP.x + fx, 1.4, CP.z).scale.set(0.7, 0.1, 0.7); } bake(G); }
    E.circle(CP.x, CP.z, 19.6, 1.2);
    mesh(CG.cyl, toon(0xcfcfcf, {metalness:0.6, roughness:0.3}), scene, CP.x, 15, CP.z).scale.set(0.3, 30, 0.3);
    const fl = flagMesh('in', 9, 6); fl.position.set(CP.x + 4.6, 26, CP.z); scene.add(fl);
    for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + 0.3 + (i % 2 ? 0.12 : -0.12), r = rand(14.6, 16.6); const g = VEG.tree({h:rand(5.6, 6.8), r:rand(2.2, 2.7), color:0xa0c480}); g.position.set(CP.x + Math.cos(a) * r, 0, CP.z + Math.sin(a) * r); if (i % 2) TREES.push([g.position.x, g.position.z, false]); bake(g); }
    // Connaught Place: four curved Georgian blocks round the circus — a real arcade of columns on the ground floor with lit shop windows behind it, pilasters and recessed windows above, cornice and balustrade
    { const G = new THREE.Group(), wh = toon(0xf4f1ea, {roughness:0.75}), wh2 = toon(0xe4e0d4, {roughness:0.8}), dk = toon(0x1c2630, {roughness:0.25, metalness:0.3}), cpShops = ['EMPORIUM', 'BOOKS', 'COFFEE HOUSE', 'TEXTILES', 'CINEMA', 'BAKERY', 'OPTICIANS', 'MUSIC'];
      const arcT = texMat(tex('cparc', 256, 128, (g, w, h) => { g.fillStyle = '#e9e5da'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); for (let k = 0; k < 2; k++) { const x = k * 128; g.fillStyle = '#3a2c20'; g.fillRect(x + 10, 16, 108, 112); const gl = g.createLinearGradient(0, 16, 0, 128); gl.addColorStop(0, 'rgba(255,214,140,.75)'); gl.addColorStop(1, 'rgba(255,214,140,.2)'); g.fillStyle = gl; g.fillRect(x + 14, 20, 100, 104); g.fillStyle = '#3a2c20'; g.fillRect(x + 62, 20, 4, 108); g.fillRect(x + 14, 44, 100, 3); for (let i = 0; i < 6; i++) { g.fillStyle = pick(['#b0204a', '#1d5fb0', '#e8b020', '#2f8a3a', '#f4f0e6', '#8a5a2a']); g.fillRect(x + 18 + i * 16, 124 - rand(26, 60), 11, 60); } g.fillStyle = '#5a4630'; g.fillRect(x + 10, 116, 108, 12); } }), 2, 1, {roughness:0.7, emissive:0xffffff, emissiveIntensity:0.0});
      arcT.emissiveMap = arcT.map; arcT.emissiveIntensity = 0.35;
      const R0 = 40, R1 = 49, RM = 44.5, vit = stdMat({color:0xa8cfe0, transparent:true, opacity:0.26, roughness:0.08, metalness:0.3, depthWrite:false}), lit = stdMat({color:0xf2e2c0, emissive:0xffd9a0, emissiveIntensity:0.45, roughness:0.9}), wood = toon(0x3a2a1c, {roughness:0.6}), glow = stdMat({color:0xfff2c0, emissive:0xffe0a0, emissiveIntensity:1.1}), pc = toon(0xfdfdfd, {roughness:0.7}); let n = 0;
      for (let q = 0; q < 4; q++) { const gs = q === 1 ? 0.62 : 0.33, ge = q === 0 ? 0.62 : 0.33, sp = Math.PI / 2 - gs - ge, NS = q < 2 ? 4 : 5; for (let k = 0; k < NS; k++) { const a = q * Math.PI / 2 + gs + (k + 0.5) * sp / NS, ca = Math.cos(a), sa = Math.sin(a), rot = -a + Math.PI / 2, wI = 2 * R0 * Math.tan(sp / NS / 2) + 0.05, wO = wI * R1 / R0 + 0.1;
        const at = (r, t) => [CP.x + ca * r - sa * t, CP.z + sa * r + ca * t];
        const B = (mt, r, t, y, a2, b, c, cast) => { const [px, pz] = at(r, t), m = mesh(CG.box, mt, G, px, y, pz); m.scale.set(a2, b, c); m.rotation.y = rot; m.castShadow = !!cast; return m; };
        const cpW = ARCH.glass({frame:0xfbfaf6, fw:0.05, nx:3, ny:4, depth:0.08, refl:0.22}), cpD = ARCH.glass({frame:0x2a4a3c, fw:0.07, nx:2, ny:3, depth:0.08, refl:0.2});
        const casing = (r, t, y, w, h, ry) => { const [px, pz] = at(r, t); OBJ.put(G, HOMES.casing(w, h, 2), px, y, pz, ry); };
        for (const e of [k === 0 ? -1 : 0, k === NS - 1 ? 1 : 0]) if (e) { const tt = e * (wO / 2 + 0.03), re = rot - e * Math.PI / 2;   // the end walls of each block: windows, corner piers, string courses
          for (const rr of [41.7, 44.5, 47.3]) for (const [y, h, m] of [[7.7, 2.2, cpW], [2.7, 2.6, cpD]]) { const [px, pz] = at(rr, tt), q = mesh(CG.box, m, G, px, y, pz); q.scale.set(1.25, h, 0.1); q.rotation.y = re; casing(rr, tt + e * 0.03, y, 1.25, h, re); }
          for (const rr of [40.3, 43.1, 45.9, 48.7]) B(wh, rr, tt, 5.2, 0.16, 10.2, 0.44, true); for (const [y, h, d] of [[5.1, 0.34, 0.3], [0.5, 0.7, 0.24], [10.1, 0.3, 0.5]]) B(wh2, RM, tt, y, d, h, R1 - R0 + 0.3, false); }
        B(wh, RM, 0, 7.75, wO, 4.9, R1 - R0, true); B(lit, 46.6, 0, 2.75, wO, 5.2, 4.8, true); B(wood, 44.0, 0, 0.3, wI * 1.08, 0.12, 0.5); B(wood, 42.6, 0, 4.25, wI * 1.07, 0.7, 0.18); B(wh2, 43.4, 0, 4.9, wI * 1.08, 0.2, 1.8); // upper floor over the arcade, shops set back behind it
        B(wh2, 41.4, 0, 0.22, wI + 0.3, 0.16, 3.0); B(wh, 40.35, 0, 5.0, wI + 0.25, 0.75, 0.9, true); B(wh2, 40.2, 0, 5.45, wI + 0.4, 0.18, 1.3);
        B(wh2, RM, 0, 10.32, wO + 0.2, 0.3, R1 - R0 + 0.7, true); B(wh, 40.0, 0, 10.85, wI + 0.2, 0.14, 0.3); B(wh, 40.0, 0, 11.3, wI + 0.2, 0.12, 0.34); for (let i = -4; i <= 4; i++) B(wh, 40.0, i * wI / 9, 11.05, 0.16, 0.4, 0.16);
        for (const t of [-wI / 3, 0, wI / 3]) { const [px, pz] = at(40.45, t + wI / 6); const c = mesh(CG.cyl, wh, G, px, 2.55, pz); c.scale.set(0.27, 4.2, 0.27); for (const y of [0.42, 4.55]) { const m = mesh(CG.box, wh2, G, px, y, pz); m.scale.set(0.74, 0.24, 0.74); m.rotation.y = rot; }
          { const bw = wI / 3 - 0.5, door = (k + Math.round(t)) % 3 === 0; B(wood, 42.6, t + wI / 6, 2.1, 0.3, 4.2, 0.3); if (t < -0.1) B(wood, 42.6, t - wI / 6, 2.1, 0.3, 4.2, 0.3);
            if (door) { B(wood, 42.6, t - bw * 0.27, 1.5, 0.12, 3.0, 0.12); B(wood, 42.6, t + bw * 0.27, 1.5, 0.12, 3.0, 0.12); B(wood, 42.6, t, 3.05, bw * 0.6, 0.12, 0.12); B(vit, 42.6, t, 3.5, bw, 0.8, 0.05); const gl = mesh(CG.sph, glow, G, ...at(43.3, t).slice(0, 1), 3.6, at(43.3, t)[1]); gl.scale.setScalar(0.16); gl.castShadow = false; }
            else { B(vit, 42.6, t, 2.35, bw, 3.1, 0.05); B(wood, 42.6, t, 0.55, bw, 0.5, 0.2); B(wood, 42.6, t, 3.0, bw, 0.07, 0.1); B(wood, 42.6, t, 2.35, 0.07, 3.1, 0.1); B(pc, 43.3, t, 0.95, bw - 0.3, 0.3, 0.9, false).userData.tint = 0xe8e0d0;
              for (const e of [-0.3, 0, 0.3]) { const m = B(pc, 43.3, t + e * bw, 1.75, 0.36, 1.3, 0.26); m.userData.tint = pick([0xb0204a, 0xe8b020, 0x1d5fb0, 0x2f8a3a, 0x8a2a9a, 0xe86a10, 0xf4f0e6]); B(pc, 43.3, t + e * bw, 2.52, 0.2, 0.24, 0.2).userData.tint = 0xd8b090; }
              const gl = mesh(CG.sph, glow, G, at(43.2, t)[0], 3.75, at(43.2, t)[1]); gl.scale.setScalar(0.14); gl.castShadow = false; } }
          B(cpW, R0 - 0.03, t, 7.7, 1.25, 2.3, 0.1); B(wh, R0 - 0.12, t, 9.02, 1.75, 0.2, 0.34); B(wh2, R0 - 0.1, t, 6.42, 1.6, 0.14, 0.3);  B(wh, R0 - 0.1, t + wI / 6, 7.75, 0.42, 4.6, 0.26);
          B(cpW, R1 + 0.03, t * R1 / R0, 7.7, 1.3, 2.2, 0.1); casing(R1 + 0.06, t * R1 / R0, 7.7, 1.3, 2.2, rot); B(wh2, R1 + 0.1, t * R1 / R0, 6.45, 1.7, 0.14, 0.3); B(cpD, R1 + 0.03, t * R1 / R0, 2.6, 1.3, 2.6, 0.1); casing(R1 + 0.06, t * R1 / R0, 2.6, 1.3, 2.6, rot); B(wh2, R1 + 0.1, t * R1 / R0, 4.05, 1.8, 0.16, 0.34); }
        B(wh, R0 - 0.1, -wI / 2 + 0.2, 7.75, 0.42, 4.6, 0.26);
        if (k % 2 === 0) { const [sx, sz] = at(39.86, 0), sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.62), stdMat({map:textTex(cpShops[n++ % 8], {w:320, h:46, bg:'#16241c', color:'#f2e2b0', size:32})})); sg.position.set(sx, 5.0, sz); sg.rotation.y = rot + Math.PI; scene.add(sg); }
        E.circle(CP.x + ca * RM, CP.z + sa * RM, 4.9); for (const t of [-wI / 3, 0, wI / 3]) { const [px, pz] = at(40.45, t + wI / 6); E.circle(px, pz, 0.3); } } }
      // pavement round the circus: lamp posts, planters and benches
      const lampM = stdMat({color:0xfff4d0, emissive:0xffe0a0, emissiveIntensity:0.9}), iron = toon(0x26302a, {metalness:0.5, roughness:0.5});
      const lamp = (x, z) => { mesh(CG.cyl, iron, G, x, 2.2 + KERB, z).scale.set(0.07, 4.4, 0.07); mesh(CG.cyl, iron, G, x, 0.3 + KERB, z).scale.set(0.16, 0.6, 0.16); const b = mesh(CG.box, iron, G, x, 4.45 + KERB, z); b.scale.set(0.9, 0.06, 0.06); b.rotation.y = Math.atan2(x - CP.x, z - CP.z) + Math.PI / 2; for (const e of [-0.42, 0.42]) { const l = mesh(CG.sph, lampM, G, x + Math.cos(b.rotation.y) * e, 4.7 + KERB, z - Math.sin(b.rotation.y) * e); l.scale.setScalar(0.2); l.castShadow = false; } };
      for (let i = 0; i < 16; i++) { const a = (i + 0.5) / 16 * Math.PI * 2; if (Math.abs(Math.sin(a)) < 0.33 || Math.abs(Math.cos(a)) < 0.33) continue; lamp(CP.x + Math.cos(a) * 33.5, CP.z + Math.sin(a) * 33.5); E.circle(CP.x + Math.cos(a) * 33.5, CP.z + Math.sin(a) * 33.5, 0.2);
        const a2 = a + 0.13, px = CP.x + Math.cos(a2) * 37.6, pz = CP.z + Math.sin(a2) * 37.6, p = VEG.pot({kind:i % 2 ? 'ball' : 'flowers', s:1.25, pot:0xd8d2c4}); p.position.set(px, KERB, pz); G.add(p); E.circle(px, pz, 0.5);
        const a3 = a - 0.13, bx = CP.x + Math.cos(a3) * 37.4, bz = CP.z + Math.sin(a3) * 37.4, b = new THREE.Group(); KIT.put(HOMES.gardenBench(), b); b.position.set(bx, KERB, bz); b.rotation.y = -a3 - Math.PI / 2; G.add(b); E.circle(bx, bz, 0.7); }
      // the central park: a ring path and four radial paths, a stepped plinth with flower beds under the flag, lamps along the path, a clipped hedge inside the railing
      const pathM = texMat(tex('pave'), 6, 6, {color:0xe8dcc4, roughness:0.95, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-8});
      const ringP = new THREE.Mesh(new THREE.RingGeometry(10.6, 12.8, 56), pathM); ringP.rotation.x = -Math.PI / 2; ringP.position.set(CP.x, 0.075, CP.z); ringP.receiveShadow = true; scene.add(ringP);
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; for (const [r, l] of [[15.9, 6.6], [7.4, 6.6]]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, l), pathM); pl.rotation.order = 'YXZ'; pl.rotation.y = Math.PI / 2 - a + Math.PI / 2; pl.rotation.x = -Math.PI / 2; pl.position.set(CP.x + Math.cos(a) * r, 0.075, CP.z + Math.sin(a) * r); pl.receiveShadow = true; scene.add(pl); }
        lamp(CP.x + Math.cos(a + 0.2) * 13.4, CP.z + Math.sin(a + 0.2) * 13.4); lamp(CP.x + Math.cos(a + Math.PI / 4) * 13.4, CP.z + Math.sin(a + Math.PI / 4) * 13.4); }
      for (const [r, y, hh] of [[4.2, 0.2, 0.4], [3.2, 0.55, 0.3], [1.0, 1.0, 0.6]]) mesh(CG.cyl, wh2, G, CP.x, y, CP.z).scale.set(r, hh, r);
      VEG.flowers(G, CP.x, 0.72, CP.z, 2.9, 90, [0xff9933, 0xffffff, 0xf2c400, 0xd6304a], 0.14);
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.39; VEG.flowers(G, CP.x + Math.cos(a) * 8.6, 0.1, CP.z + Math.sin(a) * 8.6, 1.3, 26, [0xd6304a, 0xf2c400, 0xffffff, 0xe86a10, 0xb060c0], 0.12); }
      const hedge = new THREE.Mesh(new THREE.TorusGeometry(18.4, 0.55, 6, 72), surf('leaves', 40, 1, {color:0x7a9a5a})); hedge.rotation.x = Math.PI / 2; hedge.position.set(CP.x, 0.45, CP.z); hedge.scale.z = 1.5; hedge.castShadow = true; scene.add(hedge);
      const rail = new THREE.Mesh(new THREE.TorusGeometry(19.2, 0.035, 5, 72), iron); rail.rotation.x = Math.PI / 2; rail.position.set(CP.x, 1.0, CP.z); scene.add(rail);
      for (const r of [20.3, 31.7]) { const l = new THREE.Mesh(new THREE.RingGeometry(r - 0.07, r + 0.07, 72), new THREE.MeshBasicMaterial({color:0xd8c060, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6})); l.rotation.x = -Math.PI / 2; l.position.set(CP.x, 0.055, CP.z); scene.add(l); }
      bake(G); }
    // Jantar Mantar (pink-red masonry observatory) on its plateau: Samrat Yantra + Ram Yantra, the protest site in front
    const jx = DEST.x, jz = DEST.z - 14, JY = H0(DEST.x, DEST.z), JG = new THREE.Group(); JG.position.y = JY; scene.add(JG);
    const redT = tex('jmred', 256, 256, (g, w, h) => { g.fillStyle = '#c4533c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = pick(['rgba(226,120,92,.16)', 'rgba(150,52,40,.16)', 'rgba(236,160,130,.10)', 'rgba(120,44,36,.12)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(14, 60), rand(8, 30), rand(0, 3), 0, 7); g.fill(); } noiseOverlay(g, w, h, 0.1, 1); noiseOverlay(g, w, h, 0.07, 3); for (let i = 0; i < 26; i++) { const x = rand(0, w), l = rand(30, 120), gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, 'rgba(70,30,24,.26)'); gr.addColorStop(1, 'rgba(70,30,24,0)'); g.fillStyle = gr; g.fillRect(x, 0, rand(2, 7), l); } g.fillStyle = 'rgba(255,225,205,.18)'; g.fillRect(0, 0, w, 5); g.strokeStyle = 'rgba(80,30,24,.10)'; for (let y = 32; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } });
    const red = texMat(redT, 2, 1, {roughness:0.9, side:THREE.DoubleSide}), redX = texMat(redT, 0.11, 0.11, {roughness:0.9}), white = toon(0xf4efe4, {roughness:0.6}), dark = toon(0x2a1612, {roughness:1});
    // the instruments of the observatory (js/jantar.js), laid out as on the site: the great gnomon on the axis, the two hollow hemispheres beside it, the pair of open drums to the east, the composite instrument to the west
    { const J = JANTAR, pt = (geo, x, z, ry = 0) => KIT.put(geo, JG, x, 0, z, ry), sz = jz + 3;
      pt(J.samrat(), jx, sz); E.box(jx - 1.7, jx + 1.7, sz - J.S.B - 0.5, sz + 0.4, 99); { const zq = sz - J.C.dC; for (const s of [-1, 1]) E.box(Math.min(jx + s * 1.4, jx + s * 11.4), Math.max(jx + s * 1.4, jx + s * 11.4), zq - 6.2, zq + 2.4, 99); }
      pt(J.jai(0), jx - 19.5, jz - 1); pt(J.jai(1), jx + 19.5, jz - 1); for (const s of [-1, 1]) { E.circle(jx + s * 19.5, jz - 1, 5.3); E.box(jx + s * 19.5 - 1, jx + s * 19.5 + 1, jz + 3, jz + 7.2, 99); }
      pt(J.ram(0), jx + 32, jz - 1); pt(J.ram(1), jx + 32, jz - 13.4); E.circle(jx + 32, jz - 1, 5.6); E.circle(jx + 32, jz - 13.4, 5.6);
      pt(J.misra(), jx - 36, jz - 10); E.box(jx - 44.8, jx - 27.2, jz - 13.8, jz - 6.2, 99); for (const [px, pz] of [[-46.5, 0.5], [-42.6, 1.6]]) { pt(J.pillar(), jx + px, jz + pz); E.circle(jx + px, jz + pz, 0.7); }
      const lw = texMat(lawnTex(), 18, 6, {roughness:1}); ground(-60, 60, -172, -144.4, lw, 0.035, 2, 2);   // the garden and its red gravel walks
      const gv = texMat(tex('jmpath', 128, 128, (g, w, h) => { g.fillStyle = '#b8644a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); for (let i = 0; i < 500; i++) { g.fillStyle = pick(['rgba(230,170,140,.35)', 'rgba(110,50,36,.3)', 'rgba(200,120,90,.4)']); g.fillRect(rand(0, w), rand(0, h), rand(1, 3), rand(1, 3)); } }), 1, 1, {roughness:1});
      const path = (x0, x1, z0, z1) => { ground(x0, x1, z0, z1, texMat(TX.jmpath || tex('jmpath'), Math.max(1, (x1 - x0) / 4), Math.max(1, (z1 - z0) / 4), {roughness:1}), 0.045, 2, 3); for (const [cx, cz, w, d] of x1 - x0 > z1 - z0 ? [[(x0 + x1) / 2, z0, x1 - x0, 0.16], [(x0 + x1) / 2, z1, x1 - x0, 0.16]] : [[x0, (z0 + z1) / 2, 0.16, z1 - z0], [x1, (z0 + z1) / 2, 0.16, z1 - z0]]) mesh(CG.box, white, JG, cx, 0.06, cz).scale.set(w, 0.12, d); };
      path(-58, 58, -146.6, -143.8); for (const s of [-1, 1]) { path(s * 13.4 - 1.1, s * 13.4 + 1.1, -171, -146.6); path(Math.min(s * 25.4, s * 25.4) - 0.9, s * 25.4 + 0.9, -171, -146.6); }
      const ringG = new THREE.RingGeometry(5.3, 6.7, 48); for (const [x, z] of [[-19.5, -1], [19.5, -1], [32, -1], [32, -13.4]]) { const q = new THREE.Mesh(ringG, gv); q.rotation.x = -PI2; q.position.set(jx + x, 0.055, jz + z); q.receiveShadow = true; JG.add(q); } }
    // the gardens: lawns edged in stone with clipped hedges and flower beds, date palms, benches, lamps, low boundary walls with gate pillars and the plaques of the observatory
    { const G = new THREE.Group(), iron = toon(0x26302a, {metalness:0.5, roughness:0.5}), lampM = stdMat({color:0xfff4d0, emissive:0xffe0a0, emissiveIntensity:0.9}), hedgeM = surf('leaves', 6, 1, {color:0x7a9a5a}), wallM = texMat(redT, 3, 0.25, {roughness:0.9});
      const lampP = (x, z) => { const y = H0(x, z); mesh(CG.cyl, iron, G, x, y + 2, z).scale.set(0.06, 4, 0.06); mesh(CG.cyl, iron, G, x, y + 0.25, z).scale.set(0.15, 0.5, 0.15); const l = mesh(CG.sph, lampM, G, x, y + 4.15, z); l.scale.setScalar(0.26); l.castShadow = false; mesh(CG.cone, iron, G, x, y + 4.5, z).scale.set(0.3, 0.2, 0.3); E.circle(x, z, 0.2); };
      const bench = (x, z, ry) => { const b = new THREE.Group(); KIT.put(HOMES.gardenBench(), b); b.position.set(x, H0(x, z), z); b.rotation.y = ry; G.add(b); E.circle(x, z, 0.7); };
      for (const s of [-1, 1]) { const x0 = s > 0 ? 34 : -58, x1 = s > 0 ? 58 : -34, xm = (x0 + x1) / 2, yv = (x, z) => H0(x, z);
        for (const [cx, cz, w, d] of [[xm, -143.6, 24.4, 0.3], [xm, -121, 24.4, 0.3], [x0, -132.3, 0.3, 22.6], [x1, -132.3, 0.3, 22.6]]) mesh(CG.box, white, G, cx, yv(cx, cz) + 0.1, cz).scale.set(w, 0.24, d);
        for (const [cx, cz, w, d] of [[xm, -142.8, 22.6, 0.9], [s > 0 ? x1 - 0.8 : x0 + 0.8, -132.3, 0.9, 20]]) { const hd = mesh(CG.box, hedgeM, G, cx, yv(cx, cz) + 0.5, cz); hd.scale.set(w, 0.9, d); }
        VEG.flowers(G, xm, yv(xm, -123.2) + 0.08, -123.2, 1.1, 30, [0xff9933, 0xffffff, 0xf2c400], 0.13); for (const e of [-7, 7]) VEG.flowers(G, xm + e, yv(xm, -123.2) + 0.08, -123.2, 1.1, 30, [0xd6304a, 0xf2c400, 0xffffff, 0xe86a10], 0.13);
        for (const [px, pz] of [[38, -128], [52, -152], [54, -134], [40, -139], [48, -168], [56, -161]]) { const p = VEG.palm({kind:'date', h:rand(6.8, 8.6)}); p.rotation.y = Math.random() * 6; p.position.set(s * px, H0(s * px, pz), pz); G.add(p); E.circle(s * px, pz, 0.3); }
        for (const z of [-127, -139]) { lampP(s * 32.6, z); if (z > -145) bench(s * 31.4, z + 6, -s * Math.PI / 2); }
        // boundary wall on the street side, with gate pillars at the entrance
        const wz = -118.2; for (let k = 0; k < 15; k++) { const x = s * (21.8 + k * 3.2); KIT.put(JANTAR.bay(), G, x, yv(x, wz), wz); } E.box(Math.min(s * 20, s * 70), Math.max(s * 20, s * 70), wz - 0.3, wz + 0.3, 99);
        for (const px of [20, 32.8, 45.6, 58.4, 69.6]) { const x = s * px; KIT.put(JANTAR.post(0), G, x, yv(x, wz), wz); }
        const gx = s * 18.6; KIT.put(JANTAR.post(1), G, gx, yv(gx, wz), wz); E.circle(gx, wz, 0.9);
        const pq = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.5), MC.jmPlq || (MC.jmPlq = stdMat({map:textTex(['JANTAR MANTAR', 'जंतर मंतर · 1724'], {w:384, h:180, bg:'#1d3f7a', color:'#fff', size:44}), side:THREE.FrontSide}))); pq.position.set(s * 26, yv(s * 26, -119.4) + 1.6, -119.4 + 0.03); scene.add(pq); { const q2 = pq.clone(); q2.position.z -= 0.06; q2.rotation.y = Math.PI; scene.add(q2); } for (const e of [-1.4, 1.4]) mesh(CG.cyl, iron, G, s * 26 + e, yv(s * 26, -119.4) + 1.2, -119.4).scale.set(0.05, 2.4, 0.05); }
      // a band of lighter stone leads from the street to the instruments
      bake(G); ground(-17, 17, -127, -118, texMat(tex('pave'), 8.5, 2.2, {color:0xf2dcc4, roughness:0.95}), 0.035, 2, 2); }
    destRing = new THREE.Mesh(EFX.fxGeo(true), EFX.fxMat('#ffd400', 0)); destRing.material.uniforms.uO.value = 0.45; destRing.renderOrder = 3;
    destRing.scale.setScalar(8.6); destRing.position.set(DEST.x, JY + 0.12, DEST.z); scene.add(destRing);
    destEl = E.label('', '<div class="beacon">🪳✊</div>');
    // India Gate at the end of the avenue (background)
    const ig = surf('stucco', 2, 4, {color:0xd8a878, roughness:0.85}), IY = 5.5;
    for (const s of [-1, 1]) boxAt(7, 30, 9, s * 9, IY + 15, -330, ig, {cast:true});
    boxAt(25, 9, 9, 0, IY + 34.5, -330, ig, {cast:true}); boxAt(16, 3, 7, 0, IY + 40.5, -330, ig); mesh(CG.cyl, ig, scene, 0, IY + 43, -330).scale.set(3, 3, 3);
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 9, 24, 1, true, Math.PI / 2, Math.PI), ig); arch.rotation.x = Math.PI / 2; arch.rotation.z = Math.PI / 2; arch.position.set(0, IY + 30, -330); arch.material.side = THREE.DoubleSide; scene.add(arch);
    // closed metro station entrances on the pavements (shutters down), facing the road
    for (const [x, z, rot] of [[-10.9, -82, Math.PI / 2], [10.9, 128, -Math.PI / 2], [46, 71.5, Math.PI]]) { const g = new THREE.Group(); put(g, x, z, -0.3); g.rotation.y = rot; g.scale.set(0.72, 0.85, 0.72); scene.add(g);
      mesh(CG.box, toon(0xd8d4c8), g, 0, 2.15, 0).scale.set(6, 4.3, 3); mesh(CG.box, toon(0x8a8a8a, {metalness:0.5}), g, 0, 1.8, 1.52).scale.set(5, 3, 0.05);
      for (let k = 0; k < 10; k++) mesh(CG.box, toon(0x5a5a5a), g, 0, 0.5 + k * 0.3, 1.56).scale.set(5, 0.03, 0.02);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.8), stdMat({map:textTex('METRO ✕', {w:256, h:52, bg:'#c8203a', color:'#fff', size:32})})); sg.position.set(0, 3.9, 1.54); g.add(sg); E.obb(x, z, 4.4, 2.2, rot, 99); }
    // neem trees, carts and stalls along the avenue pavements (kept clear of crossings, stops and Connaught Place)
    const busy = (z) => Math.abs(z) < 16 || Math.abs(z - 110) < 14 || Math.abs(z + 110) < 14 || (z > 20 && z < 100) || z < -118 || STOPS.some(st => Math.abs(st[0]) < 12 && Math.abs(st[1] - z) < 6) || Math.abs(z + 82) < 6 || Math.abs(z - 128) < 6;
    for (const s of [-1, 1]) for (let z = -116; z < LZ - 4; z += 13) { if (busy(z) || Math.abs(((z + 100) % 25 + 25) % 25 - 12.5) > 10) continue; tree(s * 9.3, z, false); }
    for (const [x, z] of [[50, -139], [-50, -139], [112, -121.5], [-112, -121.5], [-146, -121.5], [146, -121.5]]) tree(x, z, true);
    const kinds = ['chai', 'chaat', 'juice', 'momo', 'fruit'];
    for (let i = 0, n = 0; i < 60 && n < 14; i++) { const s = pick([-1, 1]), x = s * 10.6, z = rand(-112, 156); if (busy(z) || Math.abs(((z + 116) % 13 + 13) % 13) < 2.6 || Math.abs(((z + 116) % 13 + 13) % 13 - 13) < 2.6) continue; cart(x, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, kinds[n++ % 5]); }
    for (const [x, z, ry, k] of [[-40, 10.6, Math.PI, 'chai'], [62, -10.6, 0, 'chaat'], [70, 10.6, Math.PI, 'juice'], [-74, 118, Math.PI, 'momo'], [24, 118.4, Math.PI, 'fruit'], [-103, -30, Math.PI / 2, 'chai'], [103, 34, -Math.PI / 2, 'chaat'], [-20, -118.6, Math.PI, 'fruit'], [86.6, -70, -Math.PI / 2, 'juice'], [-86.6, 20, Math.PI / 2, 'momo']]) cart(x, z, ry, k);
    // electricity poles with bundles of wires along the avenue and the main cross street
    { const G = new THREE.Group(); for (const s of [-1, 1]) { { const zs = [-100, -75, -50, -25, -10.5, 25, 50, 75, 100, 125]; zs.forEach((z, i) => pole(s * 9.0, z, 0, i < zs.length - 1 ? zs[i + 1] - z : 0, G)); } for (let x = -140; x < 140; x += 26) { if (Math.abs(x) < 16 || Math.abs(Math.abs(x) - 95) < 10) continue; pole(x, s * 8.7, Math.abs(x + 26) < 16 || Math.abs(Math.abs(x + 26) - 95) < 10 || x + 26 >= 140 ? 0 : 26, 0, G); } } bake(G); }
    // parked scooters and auto-rickshaws on the pavements
    for (const [x, z, ry, k] of [[9.4, -52, 0.2, 'scooter'], [9.6, -54.2, 0.1, 'scooter'], [-9.5, -56, 3.0, 'scooter'], [-9.4, 124, 3.2, 'scooter'], [9.5, 150, 0, 'scooter'], [40, 9.6, 1.4, 'scooter'], [42, 9.5, 1.7, 'scooter'], [-34, -9.5, -1.5, 'scooter'], [80, 102.4, 1.5, 'scooter'], [-30, 117.6, -1.6, 'scooter'], [103, -80, 0, 'auto'], [-103, 84, Math.PI, 'auto'], [70, -118.5, Math.PI / 2, 'auto'], [-66, 118.6, Math.PI / 2, 'auto']]) {
      const v = makeVehicle(k, k === 'auto' ? 0x2f8a3a : pick([0xc8203a, 0x1d3f7a, 0x2a2a2a, 0xe8e8e8, 0xe8b020]), {lod:1, region:'delhi'}); put(v.g, x, z); v.g.rotation.y = ry; bake(v.g); E.circle(x, z, k === 'auto' ? 1.1 : 0.5); }
    { const free = (x, z, r) => !E.colliders.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r), kinds = ['bin', 'plant', 'post', 'bench', 'cab', 'bike', 'sign', 'cooler', 'plant', 'bin']; let n = 0;
      for (const s of [-1, 1]) for (let z = -98; z < 154; z += 8.5) { if (busy(z)) continue; const k = kinds[n++ % 10], x = s * (k === 'plant' || k === 'bench' || k === 'cooler' ? 11.3 : 8.8); if (free(x, z, 1.3)) prop(k, x, z, s > 0 ? -Math.PI / 2 : Math.PI / 2); }
      for (const s of [-1, 1]) for (let x = -138; x < 140; x += 9.5) { if (Math.abs(x) < 15 || Math.abs(Math.abs(x) - 95) < 11 || STOPS.some(st => Math.abs(st[1]) < 12 && Math.abs(st[0] - x) < 7)) continue; const k = kinds[n++ % 10], z = s * (k === 'plant' || k === 'bench' || k === 'cooler' ? 11.3 : 8.8); if (free(x, z, 1.3)) prop(k, x, z, s > 0 ? Math.PI : 0); } }
    // city blocks between the roads (4 m pavements kept free): old bazaar and flats in the west, mixed centre, glass offices of the tech firms in the east, red-sandstone ministries in the north
    const cpR = (x0, x1, z0, z1) => Math.hypot(clamp(CP.x, x0, x1) - CP.x, clamp(CP.z, z0, z1) - CP.z) < 53 || (z0 < 70 && z1 > 50);
    const mix = (a, pa, b) => () => (Math.random() < pa ? a : b);
    const zone = (x, z) => x > 104 ? (Math.random() < 0.72 ? 'glass' : 'office') : x < -104 ? (Math.random() < 0.55 ? 'resi' : 'bazaar') : x > 52 ? (Math.random() < 0.5 ? 'glass' : Math.random() < 0.5 ? 'office' : 'resi') : x > 0 ? (Math.random() < 0.45 ? 'bazaar' : Math.random() < 0.7 ? 'resi' : 'office') : (Math.random() < 0.6 ? 'bazaar' : 'resi');
    const blockCP = (x0, x1, z0, z1) => { // blocks next to Connaught Place: only the lots outside the circus are built
      for (let x = x0; x < x1 - 4;) { let w = Math.min(rand(12, 18), x1 - x); if (x1 - x - w < 7) w = x1 - x;
        for (let z = z0; z < z1 - 4;) { let d = Math.min(rand(14, 22), z1 - z); if (z1 - z - d < 7) d = z1 - z; const cx = x + w / 2, cz = z + d / 2;
          if (!cpR(x, x + w, z, z + d)) building(zone(cx, cz), x, x + w, z, z + d, {xm:x === x0 || cpR(x - w, x, z, z + d), xp:x + w >= x1 - 0.01 || cpR(x + w, x + 2 * w, z, z + d), zm:z === z0 || cpR(x, x + w, z - d, z), zp:z + d >= z1 - 0.01 || cpR(x, x + w, z + d, z + 2 * d)}); z += d; }
        x += w; } };
    // the two inner northern blocks: two open lots on the avenue are street restaurants
    block(12, 86, -101, -44, zone); block(44, 86, -44, -12, zone); block(-86, -12, -101, -44, zone); block(-86, -44, -44, -12, zone);
    dhaba(12, 44, -44, -12, 1, 'SHARMA DHABA', '#a8300a'); dhaba(-12, -44, -44, -12, -1, 'CHAI ADDA · SNACKS', '#1f6a3a');
    blockCP(12, 86, 12, 101); blockCP(-86, -12, 12, 101);
    // every other block of the grid, inside and beyond the playable area (the far ones are simpler)
    for (const [x0, x1] of XB) for (const [z0, z1] of ZB) { if (Math.abs(x0 + x1) < 100 && z0 < 100) continue; block(x0 + (x0 === -89 ? 3 : 4), x1 - (x1 === 89 ? 3 : 4), z0 + 4, z1 - 4, zone); }
    for (const [x0, x1] of [[60, 86], [-86, -60], [105, 186], [-186, -105], [206, EX - 4], [-EX + 4, -206]]) { block(x0, x1, -LZ + 2, -127, () => 'sand'); if (Math.abs(x0) > 100) block(x0, x1, -191, -172, () => 'sand'); }
    // trees along the streets beyond the limits
    for (const s of [-1, 1]) { for (let z = 172; z < EZ - 8; z += 16) if (Math.abs(z - 210) > 12) tree(s * 9.3, z, false); for (const t of [-1, 1]) for (let x = 166; x < EX - 8; x += 17) if (Math.abs(x - 196) > 12) tree(t * x, s * 9.3, false); }
    // where a street leaves the playable area: a police barrier, cones, a sign and a patrol car — the map ends here
    for (const [x, z, ax, len] of [[153.6, 0, 'z', 16], [-153.6, 0, 'z', 16], [153.6, 110, 'z', 12], [-153.6, 110, 'z', 12], [153.6, -110, 'z', 12], [-153.6, -110, 'z', 12], [0, 163.6, 'x', 16], [95, 163.6, 'x', 12], [-95, 163.6, 'x', 12], [95, -163.6, 'x', 12], [-95, -163.6, 'x', 12]]) {
      const g = new THREE.Group(), out = ax === 'z' ? Math.sign(x) : Math.sign(z), st = MC.barS || (MC.barS = stdMat({map:canvasTex(64, 16, (c) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#c8203a' : '#f4f4f4'; c.fillRect(k * 8, 0, 8, 16); } })}));
      g.add(HOMES.barrier(len, {cones:0})); for (let k = -len / 2 + 1.4; k < len / 2; k += 2.2) KIT.put(HOMES.cone(), g, k, 0, -1.3, k, 1.15);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.5), MC.barT || (MC.barT = stdMat({map:textTex(['DELHI POLICE', 'ROAD CLOSED · मार्ग बंद'], {w:384, h:130, bg:'#1d2f6a', color:'#fff', size:34}), side:THREE.DoubleSide}))); sg.position.set(0, 2.1, -0.05); sg.rotation.y = Math.PI; g.add(sg); for (const e of [-2, 2]) mesh(CG.cyl, toon(0x8a8e94, {metalness:0.5}), g, e, 1.3, 0.05).scale.set(0.08, 2.6, 0.08);
      put(g, x, z); g.rotation.y = ax === 'z' ? out * Math.PI / 2 : (out > 0 ? 0 : Math.PI); bake(g);
      const jx = ax === 'z' ? x + out * 5 : x + len * 0.22, jz = ax === 'z' ? z + len * 0.22 : z + out * 5, v = makeVehicle('suv', 0xf2f2f2, {lod:1, region:'delhi'}); put(v.g, jx, jz); v.g.rotation.y = ax === 'z' ? 0.25 : Math.PI / 2 + 0.25; bake(v.g);
    }
    flushBM(true); flushSkin(); viaducts(); railway(); backdrop(); flushBM(false);
    flushBake();
  }
  // ------------------------------------------------------------------ viaducts: elevated metro along the southern cross street, expressway flyover along the eastern road
  function viaducts() {
    const conc = texMat(tex('conc', 128, 128, (g, w, h) => { g.fillStyle = '#b4b0a6'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.14, 2); stains(g, w, h, 6); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 62, w, 2); }), 1, 1, {roughness:0.9}), G = new THREE.Group();
    const MY = 13.8, FY = 10.2, MZ = 110, FX = 95;
    const pier = (x, z, top, alongX) => { const y0 = H(x, z) - 0.5, hh = top - 1.5 - y0; mesh(CG.cyl, conc, G, x, y0 + hh / 2, z).scale.set(0.6, hh, 0.6);
      const hd = mesh(CG.box, conc, G, x, top - 1.05, z); hd.scale.set(alongX ? 1.5 : 3.6, 0.9, alongX ? 3.6 : 1.5); const cap = mesh(CG.box, conc, G, x, top - 0.3, z); cap.scale.set(alongX ? 1.7 : 7.4, 0.6, alongX ? 7.4 : 1.7);
      const isl = mesh(CG.cyl, MC.isl || (MC.isl = texMat(kerbT(), 4, 0.5, {roughness:0.9})), G, x, H(x, z) + 0.14, z); isl.scale.set(0.85, 0.3, 0.85); const ad = mesh(CG.cyl, toon(pick([0xc8203a, 0x1d5fb0, 0xf2c400, 0x2f8a3a]), {roughness:0.8}), G, x, H(x, z) + 1.5, z); ad.scale.set(0.62, 1.5, 0.62); // a painted band on every column
      if (Math.abs(x) < LX && Math.abs(z) < LZ) E.circle(x, z, 0.72); };
    // metro
    boxAt(760, 1.0, 8.2, 0, MY, MZ, conc, {cast:true}); for (const s of [-1, 1]) boxAt(760, 1.1, 0.25, 0, MY + 1.0, MZ + s * 4, conc);
    for (const tz of [-2.6, -1.2, 1.2, 2.6]) { const r = mesh(CG.box, toon(0x6a6460, {metalness:0.6}), G, 0, MY + 0.56, MZ + tz); r.scale.set(760, 0.12, 0.1); r.castShadow = false; }
    pier(42, MZ, MY - 0.5, true); for (let x = -378; x <= 378; x += 36) { if (Math.abs(x) < 13 || Math.abs(Math.abs(x) - 95) < 9 || Math.abs(Math.abs(x) - 50) < 4) continue; pier(x, MZ, MY - 0.5, true); }
    for (let x = -360; x <= 360; x += 40) { const m = mesh(CG.cyl, toon(0x8a8e94, {metalness:0.5}), G, x, MY + 3.6, MZ); m.scale.set(0.09, 6.2, 0.09); m.castShadow = false; const a = mesh(CG.box, toon(0x8a8e94, {metalness:0.5}), G, x, MY + 6.3, MZ); a.scale.set(0.08, 0.08, 6.4); a.castShadow = false; } // catenary masts
    // elevated station over the street, with stair towers on both pavements
    { const sx = 30, glass = stdMat({color:0x9ac8dc, transparent:true, opacity:0.45, roughness:0.2, metalness:0.3}), bl = toon(0x1d5fb0, {roughness:0.5});
      boxAt(30, 0.5, 13, sx, MY + 0.75, MZ, conc); boxAt(31, 0.3, 14.4, sx, MY + 4.5, MZ, toon(0xd8dde2, {metalness:0.5, roughness:0.4}), {cast:true}); boxAt(31, 0.5, 3, sx, MY + 4.9, MZ, toon(0x1d5fb0, {roughness:0.5}));
      for (const s of [-1, 1]) { boxAt(30, 3.2, 0.12, sx, MY + 2.6, MZ + s * 6.4, glass); boxAt(30, 0.9, 0.2, sx, MY + 1.35, MZ + s * 6.45, bl); const sg = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.3), stdMat({map:textTex('METRO · CONNAUGHT', {w:512, h:74, bg:'#1d3f7a', color:'#fff', size:44}), side:THREE.DoubleSide})); sg.position.set(sx, MY + 1.4, MZ + s * 6.62); if (s < 0) sg.rotation.y = Math.PI; scene.add(sg);
 } }
    // two metro trains (four cars each) running in opposite directions
    const carT = tex('metro', 256, 64, (g) => { g.fillStyle = '#d8dce0'; g.fillRect(0, 0, 256, 64); g.fillStyle = '#f2c400'; g.fillRect(0, 44, 256, 7); g.fillStyle = '#1d3f7a'; g.fillRect(0, 51, 256, 4); g.fillStyle = '#1a2a36'; for (let i = 0; i < 6; i++) g.fillRect(8 + i * 42, 12, 30, 22); g.fillStyle = '#9aa0a6'; for (const x of [44, 128, 212]) { g.fillRect(x - 9, 10, 18, 44); g.fillStyle = '#1a2a36'; g.fillRect(x - 7, 13, 6, 20); g.fillRect(x + 1, 13, 6, 20); g.fillStyle = '#9aa0a6'; } });
    metros = [];
    for (const dir of [-1, 1]) { const tg = new THREE.Group(), cm = texMat(carT, 1, 1, {roughness:0.35, metalness:0.4}), rm = toon(0xc8ccd0, {metalness:0.5}); for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(21, 3.1, 2.9), [rm, rm, rm, rm, cm, cm]); b.position.set((k - 1.5) * 21.8, 2.1, 0); tg.add(b); const ac = mesh(CG.box, toon(0x9aa0a6), tg, (k - 1.5) * 21.8, 3.8, 0); ac.scale.set(8, 0.35, 1.8); ac.castShadow = false; }
      for (const e of [-1, 1]) { const f = mesh(CG.box, toon(0x1a2a36, {roughness:0.2}), tg, e * 43.75, 2.5, 0); f.scale.set(0.12, 1.4, 2.5); f.castShadow = false; }
      tg.position.set(dir * rand(60, 300), MY + 0.6, MZ + dir * 1.9); scene.add(tg); metros.push({g:tg, dir, sp:rand(15, 18), wait:0}); }
    // expressway flyover
    boxAt(9.6, 0.9, 780, FX, FY, 0, conc, {cast:true}); for (const s of [-1, 1]) boxAt(0.3, 1.0, 780, FX + s * 4.65, FY + 0.9, 0, conc);
    { const m = mesh(CG.box, toon(0x3e3e42, {roughness:0.95}), G, FX, FY + 0.47, 0); m.scale.set(8.8, 0.04, 780); m.castShadow = false; const l = mesh(CG.box, toon(0xe8e6da), G, FX, FY + 0.5, 0); l.scale.set(0.14, 0.02, 780); l.castShadow = false; }
    for (let z = -363; z <= 363; z += 33) { if (Math.abs(z) < 12 || Math.abs(Math.abs(z) - 110) < 12 || Math.abs(Math.abs(z) - 60) < 7) continue; pier(FX, z, FY - 0.45, false); }
    for (let z = -370; z <= 370; z += 37) { const lp = mesh(CG.cyl, toon(0x8a8e94, {metalness:0.5}), G, FX, FY + 4.4, z); lp.scale.set(0.1, 8, 0.1); lp.castShadow = false; const ar = mesh(CG.box, toon(0x8a8e94, {metalness:0.5}), G, FX, FY + 8.3, z); ar.scale.set(5, 0.08, 0.1); ar.castShadow = false; }
    const gs = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.2), stdMat({map:textTex(['INDIA GATE ↑   AIRPORT →'], {w:512, h:130, bg:'#0f6a3a', color:'#fff', size:40}), side:THREE.DoubleSide})); gs.position.set(FX, FY + 6.2, 40); scene.add(gs); for (const s of [-1, 1]) mesh(CG.cyl, toon(0x8a8e94, {metalness:0.5}), G, FX + s * 4.5, FY + 3.6, 40).scale.set(0.14, 7, 0.14);
    flyCars = []; for (let i = 0; i < 9; i++) { const dir = i % 2 ? 1 : -1, v = makeVehicle(pick(['sedan', 'suv', 'auto', 'sedan', 'pickup']), pick([0xf2f2f2, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0x2a2a2a, 0xe8b020]), {lod:1, region:'delhi'}); v.g.position.set(FX - dir * 2.2, FY + 0.5, rand(-360, 360)); v.g.rotation.y = dir > 0 ? 0 : Math.PI; scene.add(v.g); flyCars.push({v, dir, sp:rand(13, 18)}); }
    bake(G);
  }
  // ------------------------------------------------------------------ the railway behind Jantar Mantar: brick viaduct, station, a train passing and one waiting at the platform
  function railway() {
    const RZ = -202, RY = 12, G = new THREE.Group();
    const brick = texMat(tex('arches', 256, 128, (g, w, h) => { g.fillStyle = '#9a5a40'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.15, 2); g.strokeStyle = 'rgba(40,20,10,.3)'; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#e2d2b0'; g.fillRect(0, 0, w, 10); g.fillStyle = '#1a1410'; g.beginPath(); g.arc(128, 78, 46, Math.PI, 0); g.fill(); g.fillRect(82, 78, 92, 50); g.strokeStyle = '#e2d2b0'; g.lineWidth = 5; g.beginPath(); g.arc(128, 78, 49, Math.PI, 0); g.stroke(); }), 46, 1, {roughness:0.9});
    boxAt(820, RY + 6, 13, 0, (RY - 6) / 2, RZ, brick, {cast:true});
    const bal = mesh(CG.box, toon(0x6a625a, {roughness:1}), G, 0, RY + 0.12, RZ); bal.scale.set(820, 0.24, 11); bal.castShadow = false;
    for (const tz of [-3.2, -1.8, 1.8, 3.2]) { const r = mesh(CG.box, toon(0x4a4642, {metalness:0.6}), G, 0, RY + 0.32, RZ + tz); r.scale.set(820, 0.14, 0.1); r.castShadow = false; }
    for (let x = -400; x <= 400; x += 45) { const m = mesh(CG.box, toon(0x5a5e64, {metalness:0.4}), G, x, RY + 4, RZ + 5.8); m.scale.set(0.22, 8, 0.22); const a = mesh(CG.box, toon(0x5a5e64, {metalness:0.4}), G, x, RY + 7.6, RZ); a.scale.set(0.14, 0.14, 11.6); a.castShadow = false; }
    // station: platforms with long canopies, footbridge, red-and-cream station building with a clock tower in front
    const cream = toon(0xead9b8, {roughness:0.85}), rd = toon(0xb8583a, {roughness:0.85});
    boxAt(150, 1.0, 5, 0, RY + 0.5, RZ + 9, toon(0xb8b0a0), {cast:true}); boxAt(150, RY + 6, 5, 0, (RY - 6) / 2 - 0.1, RZ + 9, brick);
    for (let x = -70; x <= 70; x += 10) mesh(CG.cyl, toon(0x3a5a4a, {metalness:0.4}), G, x, RY + 2.9, RZ + 9).scale.set(0.16, 3.8, 0.16);
    const cn = mesh(CG.box, toon(0x4a6a5a, {roughness:0.6}), G, 0, RY + 4.9, RZ + 9); cn.scale.set(150, 0.16, 6.4); cn.rotation.x = 0.08;
    for (const bx of [-30, 34]) { mesh(CG.box, toon(0x5a6a7a, {metalness:0.4}), G, bx, RY + 8.2, RZ + 3).scale.set(3, 2.6, 19); for (const s of [-1, 1]) mesh(CG.box, toon(0x5a6a7a, {metalness:0.4}), G, bx, RY + 3.5, RZ + 3 + s * 9).scale.set(2.6, 7, 0.5); }
    { const sm = ARCH.facade({fa:1, style:'punched', wall:0xe2cda4, trim:0xa84a34, frame:0x3a4a3c, glass:0xc8d0d0, bay:3, floor:4, ground:0.7, margin:0.8, w:1.5, h:2.4, sill:0.8, depth:0.45, fw:0.07, nx:2, ny:3, parapet:0.8, bands:1, sills:1, tex:'stucco', tile:3}), bz = RZ + 22, y0 = 5.5 - 1; bbox(sm, 76, 16, 14, 0, y0 + 8, bz, 9, 8); bbox(sm, 9, 27, 9, 0, y0 + 13.5, bz - 2, 9, 8); chhatri(G, 0, y0 + 27, bz - 2, 2.2); for (const s of [-1, 1]) { chhatri(G, s * 33, y0 + 16, bz + 3, 1.5); chhatri(G, s * 18, y0 + 16, bz + 3, 1.2); }
      const ck = new THREE.Mesh(new THREE.CircleGeometry(2.4, 24), stdMat({map:tex('clock', 128, 128, (g) => { g.fillStyle = '#f4f0e6'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; g.stroke(); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283; g.fillStyle = '#1a1a1a'; g.fillRect(64 + Math.cos(a) * 50 - 2, 64 + Math.sin(a) * 50 - 2, 5, 5); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 24); g.moveTo(64, 64); g.lineTo(92, 74); g.stroke(); })})); ck.position.set(0, y0 + 22, bz + 2.56); scene.add(ck);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(26, 2.6), stdMat({map:textTex('DELHI JUNCTION · दिल्ली', {w:1024, h:104, bg:'#f2c400', color:'#141414', size:66})})); sg.position.set(0, y0 + 12.4, bz + 7.06); scene.add(sg);
      mesh(CG.cyl, toon(0x8a8e94, {metalness:0.5}), G, 56, 5.5 + 9, RZ + 26).scale.set(0.5, 18, 0.5); mesh(CG.cyl, toon(0xcfd4d8, {metalness:0.5}), G, 56, 5.5 + 20, RZ + 26).scale.set(7, 5, 7); mesh(CG.cone, toon(0xcfd4d8, {metalness:0.5}), G, 56, 5.5 + 23.6, RZ + 26).scale.set(7.2, 2.2, 7.2); }
    // wall and trees between the protest ground and the station forecourt
    for (let x = -150; x <= 150; x += 9) { if (Math.abs(x) < 20 || (x > -50 && x < -22) || (x > 20 && x < 42)) continue; const t = VEG.tree({h:rand(7, 8.5), r:rand(2.8, 3.4), color:0x94b674, sprigs:8, limbs:0}); t.position.set(x + rand(-1.5, 1.5), H(x, -166), -166 + rand(-2, 2)); G.add(t); }
    bake(G);
    const coachT = (base, band) => tex('coach' + base, 256, 64, (g) => { g.fillStyle = base; g.fillRect(0, 0, 256, 64); noiseOverlay(g, 256, 64, 0.08, 1); g.fillStyle = band; g.fillRect(0, 8, 256, 5); g.fillRect(0, 40, 256, 4); g.fillStyle = '#16202a'; for (let i = 0; i < 9; i++) { g.fillRect(14 + i * 26, 17, 17, 16); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(14 + i * 26, 17, 17, 2); g.fillStyle = '#16202a'; } g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(2, 14, 8, 46); g.fillRect(246, 14, 8, 46); g.fillStyle = 'rgba(40,30,20,.4)'; g.fillRect(0, 56, 256, 8); });
    const mkTrain = (base, band, locoCol, n) => { const tg = new THREE.Group(), cm = texMat(coachT(base, band), 1, 1, {roughness:0.6}), rm = toon(0x8a8a86, {roughness:0.8}), dk = toon(0x1c1c1c);
      const lm = toon(locoCol, {roughness:0.5}), loco = new THREE.Mesh(new THREE.BoxGeometry(18, 3.6, 3.1), lm); loco.position.set(0, 2.5, 0); tg.add(loco); const cab = mesh(CG.box, toon(0xf2e9d0), tg, 0, 2.3, 0); cab.scale.set(18.1, 0.5, 3.15); cab.castShadow = false; for (const e of [-1, 1]) { const w = mesh(CG.box, toon(0x16202a, {roughness:0.2}), tg, e * 9.02, 3.3, 0); w.scale.set(0.08, 1.0, 2.4); w.castShadow = false; const hl = mesh(CG.sph, stdMat({color:0xfff2c0, emissive:0xffe090, emissiveIntensity:1}), tg, e * 9.05, 1.6, 0); hl.scale.setScalar(0.3); hl.castShadow = false; }
      const pg = mesh(CG.box, toon(0x3a3a3a), tg, 2, 4.8, 0); pg.scale.set(3, 0.9, 0.1); pg.castShadow = false;
      for (let k = 0; k < n; k++) { const b = new THREE.Mesh(new THREE.BoxGeometry(22, 3.5, 3.05), [rm, rm, rm, dk, cm, cm]); b.position.set(-21.4 - k * 23, 2.45, 0); tg.add(b); }
      const bg = mesh(CG.box, dk, tg, -(n * 23) / 2, 0.45, 0); bg.scale.set(n * 23 + 20, 0.5, 2.4); bg.castShadow = false; return tg; };
    const parked = mkTrain('#8a2a2a', '#ead9b8', '#c86a1a', 6); parked.position.set(60, RY + 0.3, RZ + 2.5); scene.add(parked);
    train = mkTrain('#2a5a9a', '#b8d8f0', '#c8203a', 9); train.position.set(-500, RY + 0.3, RZ - 2.5); scene.add(train);
  }
  // ------------------------------------------------------------------ far background: the wider city, the towers of the tech district, the rocky hills of the Ridge
  function backdrop() {
    const FT = [FAC.office('#d8d4c8'), FAC.resi('#e9d8b8'), FAC.glass('#5a9ac8'), FAC.resi('#d8c09a'), FAC.office('#c8c0b0')];
    for (let i = 0; i < 110; i++) { const a = rand(0, 6.283), r = rand(330, 640), x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) < EX + 26 && z < EZ + 26 && z > -176) continue; if (z < -175 && z > -235 && Math.abs(x) < 430) continue; if (Math.abs(x - 95) < 14 || (Math.abs(z - 110) < 14)) continue; if (Math.abs(x) < 40 && z < -230) continue;
      const k = i % 5, h = k === 2 ? rand(40, 95) : rand(10, 42), w = rand(14, 28), d = rand(14, 28), m = FT[k], y0 = H(x, z) - 1;
      bbox(m, w, h + 1, d, x, y0 + (h + 1) / 2, z, k === 2 ? 14 : 9, k === 1 || k === 3 ? 9 : 13); }
    // the cluster of glass towers of the tech district on the eastern horizon
    for (let i = 0; i < 16; i++) { const x = rand(330, 620), z = rand(-260, 240), h = rand(70, 150), w = rand(22, 34), tint = pick(['#5a9ac8', '#4a8a9a', '#6a8ab8', '#7aa6c0']), m = FAC.glass(tint), k2 = rand(0.6, 0.85); bbox(m, w, h * k2, w, x, h * k2 / 2 - 4, z, 11, 14); bbox(m, w * 0.78, h * (1 - k2), w * 0.78, x, h * k2 - 4 + h * (1 - k2) / 2, z, 11, 14); if (i % 3 === 0) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 26, 6), toon(0xc8ccd0, {metalness:0.6})); c.position.set(x, h + 9, z); scene.add(c); } }
    // hills: long rocky ridges with scrub, hazy in the distance (north and west), a ruined fort on one of them
    const rock = texMat(tex('ridge', 256, 256, (g, w, h) => { g.fillStyle = '#9a8e6a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = pick(['rgba(90,110,60,.5)', 'rgba(110,125,70,.45)', 'rgba(150,130,95,.5)', 'rgba(70,90,50,.5)', 'rgba(170,150,110,.4)']); const s = rand(3, 13); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), s, s * rand(0.5, 1), 0, 0, 7); g.fill(); } noiseOverlay(g, w, h, 0.12, 2); }), 10, 4, {roughness:1});
    const hill = (x, z, rx, ry, rz, rot) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), rock); m.scale.set(rx, ry, rz); m.position.set(x, -3, z); m.rotation.y = rot; scene.add(m); return m; };
    hill(-620, -260, 300, 62, 170, 0.5); hill(-700, 120, 260, 78, 200, -0.2); hill(-520, 420, 240, 48, 150, 0.9); hill(-260, -640, 330, 70, 150, 0.1); hill(240, -700, 300, 54, 160, -0.15); hill(-760, -560, 360, 96, 220, 0.6); hill(620, -620, 280, 44, 160, 0.3); hill(120, 760, 340, 50, 160, 0); hill(-380, 700, 260, 60, 150, 0.4); hill(700, 520, 260, 40, 150, -0.5);
    { const fx = -640, fz = -250, st = toon(0xa88a6a, {roughness:1}); boxAt(120, 9, 4, fx, 60, fz + 40, st); boxAt(4, 9, 80, fx - 58, 60, fz, st); boxAt(4, 9, 80, fx + 58, 60, fz, st); for (const [a, b] of [[-58, 40], [58, 40], [0, 40], [-58, -38], [58, -38]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(7, 8.5, 16, 12), st); t.position.set(fx + a, 63, fz + b); scene.add(t); } }
  }
  // traffic: four loops around the blocks (each lane used in one direction only, Connaught Place driven round the ring)
  const arc = (from, to, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = (from + (to - from) * i / n) * Math.PI / 180; pts.push([CP.x + Math.cos(t) * RING, CP.z + Math.sin(t) * RING]); } return pts; };
  const LOOPS = (() => {
    const L1 = [[3.5, -106.5], [3.5, -3.5], [91.5, -3.5], [91.5, -106.5]];
    const L3 = [[3.5, 3.5], [91.5, 3.5], [91.5, 106.5], [3.5, 106.5], ...arc(82, -82, 7)];
    const mirror = (L) => L.map(([x, z]) => [-x, z]).reverse();
    return [L1, mirror(L1), L3, mirror(L3)];
  })();
  function npc(kind, route, speed, fake, frac) {
    /* what drives in Delhi: autos, silver, blue and red saloons, white and black SUVs, black-and-yellow taxis, goods trucks, pickups; the size of each comes from its model */
    const K = {auto:['auto', 0x2f8a3a], taxi:['sedan', 0x1a1a1a, 'taxi_blackyellow'], silver:['sedan', 0xb8bcc0, 'sedan_silver'], blue:['sedan', 0x1d3f7a, 'sedan_blue'], red:['sedan', 0xc8203a, 'sedan_red'], suvw:['suv', 0xf2f2f2, 'suv_white'], suvb:['suv', 0x1c1e22, 'suv_black'], truck:['truck', pick([0xd8732a, 0x2a6ab0, 0xb8322a])], pickup:['pickup', 0x2a2a2a, 'pickup_grey'], pickupr:['pickup', 0xb5161e, 'pickup_red']}[kind];
    const v = makeVehicle(K[0], K[1], K[2] ? {region:'delhi', variant:K[2]} : {region:'delhi'}); v.g.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(v.meshes && v.meshes.paint || v.g), LN = clamp(bx.max.z - bx.min.z, 2.4, 8.5), WD = kind === 'auto' ? 1.36 : clamp(bx.max.x - bx.min.x - 0.3, 1.5, 2.4), top = bx.max.y;
    scene.add(v.g);
    let sign = null; if (fake) { sign = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.6), new THREE.MeshBasicMaterial({map:textTex('FAKE NEWS', {w:192, h:52, bg:'#111', color:'#ff3b5c'}), side:THREE.DoubleSide})); sign.position.set(0, top + 0.42, -0.4); v.g.add(sign); for (const x of [-0.9, 0.9]) mesh(CG.box, toon(0x2a2a2a), v.g, x, top + 0.06, -0.4).scale.set(0.04, 0.3, 0.04); }
    // start somewhere along the loop
    const segs = route.map((p, i) => { const q = route[(i + 1) % route.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), tot = segs.reduce((a, b) => a + b, 0);
    let d = frac * tot, i = 0; while (d > segs[i]) { d -= segs[i]; i++; }
    const p0 = route[i], p1 = route[(i + 1) % route.length], k = d / segs[i];
    const c = {v, route, wp:(i + 1) % route.length, pos:new THREE.Vector3(p0[0] + (p1[0] - p0[0]) * k, 0, p0[1] + (p1[1] - p0[1]) * k), h:Math.atan2(p1[0] - p0[0], p1[1] - p0[1]), speed, cur:0, fake, sign, cd:0, stopT:0, waitT:0, dodge:0, ghost:0, honk:rand(2, 8), half:LN / 2 + 0.1, len:LN, wid:WD, back:0, chain:0, kind};
    traffic.push(c); return c;
  }
  // every vehicle is an oriented box of its real size; mtv: the shortest push that separates two of them (null when they are apart)
  let heroStuck = 0;
  const box = (x, z, h, L, W) => ({x, z, fx:Math.sin(h), fz:Math.cos(h), l:L / 2, w:W / 2});
  const mtv = (A, B) => { let best = 1e9, bx = 0, bz = 0; const dx = B.x - A.x, dz = B.z - A.z;
    for (const [nx, nz] of [[A.fx, A.fz], [A.fz, -A.fx], [B.fx, B.fz], [B.fz, -B.fx]]) { const rA = A.l * Math.abs(A.fx * nx + A.fz * nz) + A.w * Math.abs(A.fz * nx - A.fx * nz), rB = B.l * Math.abs(B.fx * nx + B.fz * nz) + B.w * Math.abs(B.fz * nx - B.fx * nz), d = dx * nx + dz * nz, o = rA + rB + 0.06 - Math.abs(d); if (o <= 0) return null; if (o < best) { best = o; const sg = d < 0 ? -1 : 1; bx = nx * sg; bz = nz * sg; } }
    return [bx * best, bz * best]; };
  const bodyOf = (c) => box(c.pos.x, c.pos.z, c.h, c.len, c.wid), place = (c) => { c.v.g.position.x = c.pos.x; c.v.g.position.z = c.pos.z; }, busBox = (e = 0) => box(bus.pos.x, bus.pos.z, bus.h, 11.2 + e, 2.6 + e), tukBox = (e = 0) => box(tuk.pos.x, tuk.pos.z, tuk.h, 2.7 + e, 1.4 + e), heroBox = (e) => stage === 2 && tuk ? tukBox(e) : busBox(e);
  // the hero must always be able to get out: when she pushes the pedal and does not move, whoever is close gives way — those facing her reverse, those past her drive on, and the queue behind them makes room too;
  // a car that still cannot get out of the way after five seconds is taken off to another part of its loop
  function giveWay(dt, drv) {
    const push = Math.abs(readMove().iz) > 0.25 && E.state === 'play', sp = Math.hypot(drv.vel.x, drv.vel.z); heroStuck = push && sp < 1.3 ? heroStuck + dt : Math.max(0, heroStuck - dt * 2.5);
    if (heroStuck > 0.55) { const A = heroBox(9), HB = heroBox(4.5); let honk = false; for (const c of traffic) if (mtv(A, bodyOf(c))) { const f = (drv.pos.x - c.pos.x) * Math.sin(c.h) + (drv.pos.z - c.pos.z) * Math.cos(c.h); c.back = f > -0.5 ? -1 : 1; c.backT = 1.3; honk = true;
        if (heroStuck > 5 && mtv(HB, bodyOf(c))) { let bd = 0, bi = -1; c.route.forEach((q, i) => { const d = Math.hypot(q[0] - drv.pos.x, q[1] - drv.pos.z); if (d > bd && !traffic.some(o => o !== c && Math.hypot(o.pos.x - q[0], o.pos.z - q[1]) < 14) && !barricades.some(b => b.on && Math.hypot(b.x - q[0], b.z - q[1]) < 14)) { bd = d; bi = i; } }); if (bi >= 0 && bd > 60) { const q = c.route[bi], r = c.route[(bi + 1) % c.route.length]; for (let k = 0; k < 8; k++) burst(E.smoke, c.pos.x + rand(-1, 1), c.pos.y + 0.8, c.pos.z + rand(-1, 1), 1, 0.8, [new THREE.Color(0xd8d4cc)]); c.pos.x = q[0]; c.pos.z = q[1]; c.h = Math.atan2(r[0] - q[0], r[1] - q[1]); c.wp = (bi + 1) % c.route.length; c.cur = 0; c.backT = 0; c.dodge = 0; place(c); } } }
      if (honk && heroStuck - dt <= 0.55) S('veh_car_horn', {vol:0.5}); if (heroStuck > 5.2) heroStuck = 0; }
    /* the wave travels back along the queue: the car behind one that reverses reverses too */
    for (const c of traffic) if (c.backT > 0 && c.back < 0) for (const o of traffic) if (o !== c && !(o.backT > 0.3)) { const rx = o.pos.x - c.pos.x, rz = o.pos.z - c.pos.z, al = rx * Math.sin(c.h) + rz * Math.cos(c.h), la = Math.abs(rx * Math.cos(c.h) - rz * Math.sin(c.h)); if (al < 0 && al > -(c.half + o.half + 3) && la < 2.2) { o.back = (c.pos.x - o.pos.x) * Math.sin(o.h) + (c.pos.z - o.pos.z) * Math.cos(o.h) > 0 ? -1 : 1; o.backT = c.backT; } }
  }
  const busDist = (x, z) => { // distance from a point to the bus's long axis
    const fx = Math.sin(bus.h), fz = Math.cos(bus.h), t = clamp((x - bus.pos.x) * fx + (z - bus.pos.z) * fz, -4.6, 4.6);
    return Math.hypot(bus.pos.x + fx * t - x, bus.pos.z + fz * t - z);
  };
  // the roof is what the player looks at all the way: pressed ribs, the air-conditioning unit with its fans, two hatches, the fleet number painted large, tricolour edge lines
  function busRoof(g) { if (!g) return; g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), b = new THREE.Box3(), t = new THREE.Box3(); g.traverse(o => { if (o.isMesh && o.visible) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); t.copy(o.geometry.boundingBox).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)); if (t.max.y - t.min.y > 1.2) b.union(t); } }); if (b.isEmpty()) return; const G = new THREE.Group(), W = b.max.x - b.min.x, L = b.max.z - b.min.z; let H = b.max.y; { const R = new THREE.Raycaster(g.localToWorld(new THREE.Vector3(W * 0.28, H + 2, -L * 0.2)), new THREE.Vector3(0, -1, 0)), h = R.intersectObject(g, true); if (h.length) H = Math.max(H - 0.5, g.worldToLocal(h[0].point.clone()).y); }
    const wm = toon(0xe6e6e0, {roughness:0.45}), gm = toon(0xc4c8ca, {metalness:0.5, roughness:0.4}), dk = toon(0x2a2e32, {roughness:0.6}), box = (m, x, y, z, a, c, d) => mesh(CG.box, m, G, x, H + y, z).scale.set(a, c, d);
    for (let z = -L * 0.42; z <= L * 0.42; z += L * 0.06) box(wm, 0, 0.012, z, W * 0.74, 0.024, 0.05);
    for (const s of [-1, 1]) { box(toon(0xff9a2a, {roughness:0.5}), s * W * 0.385, 0.012, 0, 0.07, 0.02, L * 0.86); box(toon(0x1f8a4a, {roughness:0.5}), s * W * 0.35, 0.012, 0, 0.05, 0.02, L * 0.86); }
    box(gm, 0, 0.14, -L * 0.1, W * 0.56, 0.26, L * 0.24); box(wm, 0, 0.285, -L * 0.1, W * 0.52, 0.03, L * 0.225);
    for (const z of [-0.165, -0.1, -0.035]) { const f = mesh(CG.cyl, dk, G, 0, H + 0.305, L * z); f.scale.set(0.27, 0.02, 0.27); const r = mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 20), gm, G, 0, H + 0.315, L * z); r.rotation.x = Math.PI / 2; for (let k = 0; k < 3; k++) { const q = mesh(CG.box, gm, G, 0, H + 0.322, L * z); q.scale.set(0.54, 0.012, 0.02); q.rotation.y = k * Math.PI / 3; } }
    for (const z of [0.12, -0.32]) { box(gm, 0, 0.035, L * z, 0.78, 0.07, 0.78); box(wm, 0, 0.08, L * z, 0.66, 0.04, 0.66); }
    const n = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.6, W * 0.3), stdMat({map:textTex(['620'], {w:256, h:128, bg:'rgba(0,0,0,0)', color:'#1f5f3a', size:104}), transparent:true, roughness:0.6, polygonOffset:true, polygonOffsetFactor:-2})); n.rotation.set(-Math.PI / 2, 0, Math.PI); n.position.set(0, H + 0.03, L * 0.27); G.add(n); G.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } }); g.add(G); }
  P.build = () => {
    ['journalist_f', 'del_student_f'].forEach(n => E.preloadNpc('npc_' + n)); glbTemplate(JASPAL.glb, () => {});   // parse Jaspal's model now, so he is ready the moment the call comes
    if (P._open0) Object.assign(P, P._open0); else P._open0 = {openStart:P.openStart, openUpdate:P.openUpdate, openEnd:P.openEnd, openDur:P.openDur};   // the second act borrows the opening hooks for its phone call
    stage = 1; tuk = null; jCount = 0; rach = null; jas = null; seats = []; bars2 = []; if (callEl) { callEl.remove(); callEl = null; } P.scoreSkip = [1];
    aboard = []; stops = []; traffic = []; crowd = []; barricades = []; spawnT = 1; boardT = 0; barT = 25;
    world();
    E.bounds = [-LX + 2, LX - 2, -LZ + 2, LZ - 2]; streetLife();
    STOPS.forEach(([x, z, sx, sz]) => {
      const rot = Math.atan2(x - sx, z - sz); // the shelter opens towards the road
      const g = new THREE.Group(); mesh(CG.box, toon(0x2f6a3a), g, 0, 2.6, 0).scale.set(3, 0.1, 1.6);
      for (const s of [-1, 1]) mesh(CG.cyl, toon(0x777777, {metalness:0.5}), g, s * 1.3, 1.3, -0.6).scale.set(0.06, 2.6, 0.06);
      mesh(CG.box, toon(0x8a8a8a), g, 0, 0.45, -0.5).scale.set(2.6, 0.08, 0.5); mesh(CG.box, stdMat({color:0xc8dce8, transparent:true, opacity:0.45}), g, 0, 1.4, -0.75).scale.set(2.8, 2.2, 0.04);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.5), stdMat({map:textTex('DTC 🚌', {w:128, h:52, bg:'#2f6a3a', color:'#fff', size:28})})); sg.position.set(1.6, 2.2, 0); sg.rotation.y = Math.PI / 2; g.add(sg);
      put(g, sx, sz); g.rotation.y = rot; scene.add(g); E.obb(sx, sz, 3, 1.4, rot, 99);
      const nx = (sx - x), nz = (sz - z), nl = Math.hypot(nx, nz); stops.push({x, z, sx, sz, nx:nx / nl, nz:nz / nl, rot, q:[], cap:clamp(Math.round((Math.hypot(x - DEST.x, z - DEST.z) - 40) / 32), 1, 8)});   // the farther from Jantar Mantar, the more students wait at the stop
    });
    // traffic: autos and cars (bump), fake-news pickups (hit) spread along the four loops
    { const mix = ['taxi', 'silver', 'auto', 'suvw', 'auto', 'truck', 'blue', 'auto', 'red', 'auto', 'taxi', 'silver', 'suvb']; for (let i = 0; i < 12; i++) npc(mix[i], LOOPS[i % 4], mix[i] === 'truck' ? rand(6.5, 7.5) : rand(7.5, 10.5), false, (i >> 2) / 3 + rand(0, 0.12)); } heroStuck = 0;
    const fakes = E.diff === 'hard' ? 6 : E.diff === 'easy' ? 3 : 4;
    for (let i = 0; i < fakes; i++) npc(['pickup', 'suvb', 'truck', 'pickupr', 'pickup', 'suvb'][i], LOOPS[(i + 1) % 4], rand(9, 11.5), true, 0.17 + (i >> 2) * 0.5 + rand(0, 0.1));
    // police barricades across the roads (striped bar on trestles + cones); two or three stand at a time
    BARS.forEach(([x, z, ax, len]) => {
      const g = HOMES.barrier(len);
      put(g, x, z); if (ax === 'z') g.rotation.y = Math.PI / 2; scene.add(g);
      const box = ax === 'x' ? {x0:x - len / 2, x1:x + len / 2, z0:z - 0.6, z1:z + 0.6, h:-20} : {x0:x - 0.6, x1:x + 0.6, z0:z - len / 2, z1:z + len / 2, h:-20};
      E.boxes.push(box); g.visible = false; barricades.push({g, box, on:false, x, z});
    });
    // the bus chartered by the students
    bus = E.addVehicle(makeVehicle('bus', 0x2f8a3a, {variant:'bus_white'}), -3.5, 145, Math.PI, 'bus'); bus.max *= 1.1; busDoors(bus); busRoof(bus.g || bus.v && bus.v.g);
    E.setHero(P.hero, -3.5, 145, Math.PI); E.player.vehicle = bus; E.player.c.root.visible = false;
    E.checkpoint.set(-3.5, 0, 145);
    setBarricades(true); msgQ = []; msgT = 0; for (let i = 0; i < 26; i++) spawnStudent();
  };
  function setBarricades(first) { // a few random barricades stand at a time, never right on top of the bus
    const n = E.diff === 'hard' ? 3 : E.diff === 'easy' ? 1 : 2, ok = barricades.map((b, i) => i).filter(i => !bus || Math.hypot(bus.pos.x - barricades[i].x, bus.pos.z - barricades[i].z) > 18);
    const on = shuffle(ok).slice(0, n);
    barricades.forEach((b, i) => { b.on = on.includes(i); b.g.visible = b.on; b.box.h = b.on ? 99 : -20; });
    if (!first) toast(T('delhi.barrier'), 2.5);
  }
  function spawnStudent() {
    const free = stops.filter(s => s.q.length < s.cap); if (!free.length) return;
    let r = Math.random() * free.reduce((n, s) => n + s.cap - s.q.length, 0), st = free[0]; for (const s of free) { r -= s.cap - s.q.length; if (r <= 0) { st = s; break; } }   // distant stops fill up first and stay fuller
    const ti = E.drawT('delhi.trips');
    const o = outfit(pick(['uni', 'student', 'uni', 'worker'])); o.extras = (o.extras || []).concat(['books']);
    const spot = (k) => { const off = (k - 1) * 1.1; return [st.sx - st.nx * 1.4 + st.nz * (off + 2.2), st.sz - st.nz * 1.4 - st.nx * (off + 2.2)]; }, clear = (k) => { const [x, z] = spot(k), q = {x, y:0, z}; resolve(q, 0.3); return Math.hypot(q.x - x, q.z - z) < 0.05; };
    let slot = 0; while (slot < 8 && (st.q.some(p => p.slot === slot) || !clear(slot))) slot++; if (slot >= 8) return; const c = makeChar(o), off = (slot - 1) * 1.1; // queue along the kerb, next to the shelter, in the first free place
    { const qx = st.sx - st.nx * 1.4 + st.nz * (off + 2.2), qz = st.sz - st.nz * 1.4 - st.nx * (off + 2.2); c.root.position.set(qx, H(qx, qz), qz); } c.root.rotation.y = st.rot; scene.add(c.root);
    const el = E.label('', '<div class="tagname">🪳📚</div>');
    st.q.push({c, ti, el, slot});
  }
  function bars2On(on) { bars2.forEach(b => { b.on = on; b.g.visible = on; b.box.h = on ? 99 : -20; }); }
  function lockdown() { // every barricade goes up, but each leaves a 2.8 m gap: too narrow for the bus, wide enough for an auto-rickshaw
    barricades.forEach(b => { b.on = false; b.g.visible = false; b.box.h = -20; });
    if (!bars2.length) BARS.forEach(([x, z, ax, len]) => { const G = 2.8, half = (len - G) / 2;
      for (const s of [-1, 1]) { const g = HOMES.barrier(half, {cones:1}), off = s * (G / 2 + half / 2);
        const gx = ax === 'x' ? x + off : x, gz = ax === 'x' ? z : z + off; put(g, gx, gz); if (ax === 'z') g.rotation.y = Math.PI / 2; scene.add(g);
        const box = ax === 'x' ? {x0:gx - half / 2, x1:gx + half / 2, z0:gz - 0.6, z1:gz + 0.6, h:99} : {x0:gx - 0.6, x1:gx + 0.6, z0:gz - half / 2, z1:gz + half / 2, h:99};
        E.boxes.push(box); bars2.push({g, box, on:true, x:gx, z:gz}); } });
    bars2On(true); barT = 30;
  }
  function startHandover() { // the 20th student is at the square: the police seal the city and Rachana calls Jaspal
    if (stage !== 1) return; if (E.state !== 'play') { E.later(startHandover, 700); return; }
    stage = 1.5; aboard.length = 0; bus.vel.set(0, 0, 0); bus.vF = 0; lockdown();
    tuk = E.addVehicle(makeVehicle('auto', 0x2f8a3a, {region:'delhi'}), TUK0[0], TUK0[1], TUK0[2], 'tuktuk'); tuk.g.scale.setScalar(1.12);   // Jaspal's own auto: a touch roomier than the parked ones, so a tall driver in a turban clears the canopy
    Object.assign(P, {openStart:hoStart, openUpdate:hoUpdate, openEnd:hoEnd, openRender:hoRender, openDur:30}); startOpening(P);
  }
  let hoLines = [], hoK = -1;
  function hoStart() {
    rach = E.player.c; E.player.vehicle = null; rach.root.visible = true; const [dx, dz] = L2W(0.6, DOORF); rach.root.position.set(dx, H(dx, dz) + 0.3, dz); rach.root.rotation.y = bus.h + Math.PI / 2; setBusDoor('front', 0.01);   // she steps down out of the front door, which closes behind her
    try { const T2 = giveTools(rach); Object.keys(T2).forEach(n => T2[n].visible = false); if (T2.phone) T2.phone.visible = true; } catch (e) {}
    jas = makeChar(JASPAL); jas.keepLod = true; scene.add(jas.root); const sx = tuk.pos.x + Math.cos(tuk.h) * 1.6, sz = tuk.pos.z - Math.sin(tuk.h) * 1.6; jas.root.position.set(sx, H(sx, sz), sz); jas.root.rotation.y = tuk.h + Math.PI;
    hoLines = (T('delhi.call') || []).slice(); hoK = -1; hoAt = []; let t0 = 3.0; for (const l of hoLines) { hoAt.push(t0); t0 += REEL.durOf(l[1]) - 0.8; } hoT = t0; P.openDur = hoT + 1.5; hoFov = camera.fov;
    const holdPhone = (c) => { try { const T2 = giveTools(c); Object.keys(T2).forEach(n => T2[n].visible = false); if (T2.phone) { T2.phone.visible = true; T2.phone.rotation.set(1.57, 0, 3.14); T2.phone.position.set(0, 0, 0); } } catch (e) {} }; holdPhone(rach); holdPhone(jas);
    for (const n of ['labels', 'touch']) if ($(n)) $(n).style.visibility = 'hidden'; callEl = REEL.phone({name:T('delhi.jaspal'), label:REEL.T('phone')}); const el = document.getElementById('rpF'); if (el) el.style.visibility = 'hidden';
    toast('🚧 ' + T('delhi.lockdown'), 3); S('ui_phone_ring') || [880, 0, 880].forEach((f, i) => f && setTimeout(() => sfx(f, 0.25, 'sine', 0.05), i * 300));
  }
  // the call: one steady picture, Rachana on the left in the street, Jaspal live on the screen of the phone beside her, her own small picture in its corner
  let hoAt = [], hoT = 13.6, hoFov = 55; const _hp = new THREE.Vector3();
  const headOf = (c) => { const B = c.glb && c.glb.B; c.root.updateMatrixWorld(true); if (B && B.head) return B.head.getWorldPosition(_hp); return c.root.localToWorld(_hp.set(0, 1.55, 0)); };
  function hoRender() {
    if (!callEl || !rach || !jas || E.openT < 2.4) return; const lens = (cam, c, D) => { cam.far = camera.far; const h = headOf(c), a = c.root.rotation.y - 0.12; cam.fov = 40; cam.position.set(h.x + Math.sin(a) * D, h.y + 0.1, h.z + Math.cos(a) * D); cam.lookAt(h.x, h.y - 0.02, h.z); };
    lens(callEl.PC, jas, 1.18); lens(callEl.MC, rach, 1.0); const off = [rach, jas].map(c => c.tools && c.tools.phone).filter(Boolean); off.forEach(o => { o.visible = false; }); callEl.render(); off.forEach(o => { o.visible = true; }); }
  function hoUpdate(dt, t) {
    const rp = rach.root.position, jp = jas.root.position; let k = -1; for (let i = 0; i < hoAt.length; i++) if (t >= hoAt[i]) k = i; const on = t >= 2.4 && t < hoT, L = callEl && callEl.line, sp = k >= 0 && t < hoT ? hoLines[k][0] : '';
    if (k !== hoK && k >= 0 && t < hoT) { hoK = k; const [who, txt] = hoLines[k], c = who === 'a' ? rach : jas; c.sayText = null; E.say(c, txt, REEL.durOf(txt) - 1.2); callEl.speak(who); L.style.display = 'block'; L.firstElementChild.textContent = who === 'a' ? T('delhi.hero') : T('delhi.jaspal'); L.lastElementChild.textContent = ''; sfx(who === 'a' ? 880 : 660, 0.06, 'sine', 0.04); }
    if (k >= 0 && t < hoT) { const txt = [...hoLines[k][1]], n = Math.min(txt.length, Math.floor((t - hoAt[k]) * (lang === 'zh' ? 18 : 46))), q = txt.slice(0, n).join(''); if (L.lastElementChild.textContent !== q) L.lastElementChild.textContent = q; }
    if (on) { const el = document.getElementById('rpF'); if (el && el.style.visibility === 'hidden') { el.style.visibility = ''; S('cine_call_connect'); } callEl.time(t - 2.0); } if (t >= hoT) callEl.hang();
    const talk = (w) => sp === w && t < hoAt[k] + REEL.durOf(hoLines[k][1]) - 1.0;
    if (t < 2.2) {   // the front door folds open, Rachana steps down to the pavement, the door closes
      setBusDoor('front', t < 0.5 ? t / 0.5 : t < 1.6 ? 1 : 1 - (t - 1.6) / 0.6);
      const u = clamp((t - 0.35) / 1.2, 0, 1), [ax, az] = L2W(0.6, DOORF), [bx, bz] = L2W(DX + 1.5, DOORF + 0.6); rp.set(ax + (bx - ax) * u, 0, az + (bz - az) * u); rp.y = H(rp.x, rp.z) + 0.3 * (1 - Math.min(1, u * 2));
      animChar(rach, dt, u > 0 && u < 1 ? 2.2 : 0, u > 0 && u < 1 ? 'walk' : 'idle'); }
    else { setBusDoor('front', 0); const want = bus.h + (P._w || 0.5) + 0.42; rach.root.rotation.y += Math.atan2(Math.sin(want - rach.root.rotation.y), Math.cos(want - rach.root.rotation.y)) * Math.min(1, dt * 5); animChar(rach, dt, 0, t < hoT ? (talk('a') ? 'selfieTalk' : 'selfie') : 'idle'); }
    if (t > hoT) {   // Jaspal walks round to the open side of his auto, grabs the roof bar and climbs in behind the handlebar (an auto has no doors)
      if (jas.tools && jas.tools.phone) jas.tools.phone.visible = false; const w = clamp((t - hoT - 0.95) / 0.45, 0, 1), [sx, sz] = localToWorld(tuk, 0.95, 0.3), [ex, ez] = localToWorld(tuk, 0, 0.3);
      if (w <= 0) { jp.x += (sx - jp.x) * Math.min(1, dt * 5); jp.z += (sz - jp.z) * Math.min(1, dt * 5); jp.y = H(jp.x, jp.z); jas.root.rotation.y = Math.atan2(sx - jp.x, sz - jp.z) || jas.root.rotation.y; animChar(jas, dt, 2.4, 'walk'); }
      else { jp.set(sx + (ex - sx) * w, 0, sz + (ez - sz) * w); jp.y = H(jp.x, jp.z) + 0.47 * 1.12 * Math.sin(w * Math.PI / 2); jas.root.rotation.y = tuk.h - Math.PI / 2 * (1 - w); animChar(jas, dt, 0, w < 1 ? 'walk' : 'drive'); } }
    else animChar(jas, dt, 0, talk('b') ? 'selfieTalk' : 'selfie');
    const setF = f => { if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } };
    if (t < 2.2) { setF(46); const [ex, ez] = L2W(DX + 1.5, DOORF + 0.6), a = bus.h + 0.75; camLook(dt, ex + Math.sin(a) * 5.2, H(ex, ez) + 1.8, ez + Math.cos(a) * 5.2, ex, H(ex, ez) + 1.2, ez, t < 0.1 ? 60 : 3); }
    else if (t < hoT) { setF(40); const a = bus.h + 0.95 + Math.sin(t * 0.25) * 0.03, D = 2.75, cx = rp.x + Math.sin(a) * D, cz = rp.z + Math.cos(a) * D, rx = Math.cos(a), rz = -Math.sin(a);   /* she stays in the left third: the phone fills the right */
      const px = cx + rx * 0.75, pz = cz + rz * 0.75; camera.position.lerp(tmpV.set(px, rp.y + 1.62, pz), t < 2.3 ? 1 : Math.min(1, dt * 4)); camera.lookAt(camera.position.x - Math.sin(a) * D, rp.y + 1.38, camera.position.z - Math.cos(a) * D); }
    else { setF(hoFov); camLook(dt, tuk.pos.x - Math.sin(tuk.h) * 6.5, tuk.pos.y + 2.6, tuk.pos.z - Math.cos(tuk.h) * 6.5, tuk.pos.x, tuk.pos.y + 1.2, tuk.pos.z, t < hoT + 0.1 ? 60 : 2.2); }
  }
  function hoEnd() {
    for (const n of ['labels', 'touch']) if ($(n)) $(n).style.visibility = ''; camera.fov = hoFov; camera.updateProjectionMatrix(); if (callEl) { callEl.remove(); callEl = null; } if (jas) { scene.remove(jas.root); const k = ALLCHARS.indexOf(jas); if (k >= 0) ALLCHARS.splice(k, 1); jas = null; }
    if (rach) { const [dx, dz] = L2W(DX + 1.3, DOORF + 0.6); rach.root.position.set(dx, H(dx, dz), dz); rach.root.rotation.y = bus.h + Math.PI / 2; try { const T2 = rach.tools || {}; Object.keys(T2).forEach(n => T2[n].visible = false); if (T2.phone) { T2.phone.rotation.set(0, 0, 0); T2.phone.position.set(0, 0, 0); } } catch (e) {} }
    E.setHero(JASPAL, tuk.pos.x, tuk.pos.z, tuk.h); E.player.vehicle = tuk; E.player.c.root.visible = true; E.checkpoint.copy(tuk.pos); E.cam.yaw = tuk.h + Math.PI; E.cam.snap = true;
    seats = [-0.38, 0, 0.38].map((x) => { const o = outfit(pick(['uni', 'student'])); o.extras = ['books']; const c = makeChar(o); c.root.scale.setScalar(0.86); c.root.position.set(x, 0.12, -0.95); c.root.visible = false; tuk.g.add(c.root); return c; });
    stage = 2; aboard.length = 0; P.scoreSkip = [2]; E.timeLeft += 90; updHUD(); E.later(() => toast('🛺 ' + T('delhi.tukGo'), 3.2), 400);
  }
  P._dbg = () => ({traffic, bus, stops, lift, stage:() => stage, tuk:() => tuk, jCount:() => jCount, handover:() => startHandover(), hoEnd:() => hoEnd(), shopRows:() => SHOPROWS, cast:() => cast, quizIn:(v) => { quizT = v; }});
  P.heartAt = [0, 8];
  P.camLimit = (t, w) => { // under the metro viaduct, its station and the flyover the camera stays below the deck instead of rising through it
    for (let k = 0; k < 16; k++) { let bad = false;
      for (let i = 1; i <= 10 && !bad; i++) { const f = i / 10, x = t.x + (w.x - t.x) * f, y = t.y + (w.y - t.y) * f, z = t.z + (w.z - t.z) * f;
        if (t.y < 12.4 && y > 12.4 && (Math.abs(z - 110) < 5.4 || (x > 13 && x < 47 && Math.abs(z - 110) < 10.6))) bad = true;
        else if (t.y < 8.9 && y > 8.9 && Math.abs(x - 95) < 6) bad = true; }
      if (!bad) break; w.y = t.y + (w.y - t.y) * 0.82; }
  };
  // power-ups lie on the streets the bus and the tuk-tuk drive: trails of clock tokens down the traffic lanes (+5 s, +5 s, +5 s, then +10 s) and the police pass (barricades lifted) mid-street
  P.noPowers = true;
  P.roadPowers = () => {
    // street centre lines in the playable area, kept clear of crossings, Connaught Place's ring and the bus's start; lane: offset of the lanes from the centre line
    const V = (x, z0, z1, lane) => ({h:false, c:x, a:z0, b:z1, lane}), Hh = (z, x0, x1, lane) => ({h:true, c:z, a:x0, b:x1, lane});
    const segs = [V(0, -100, -16, 4), V(0, 122, 152, 4), V(95, -100, -16, 3), V(95, 16, 100, 3), V(95, 122, 152, 3), V(95, -152, -122, 3), V(-95, -100, -16, 3), V(-95, 16, 100, 3), V(-95, 122, 152, 3), V(-95, -152, -122, 3),
      Hh(0, -85, -16, 3), Hh(0, 16, 85, 3), Hh(0, 107, 146, 3), Hh(0, -146, -107, 3), Hh(110, -85, -16, 3), Hh(110, 16, 85, 3), Hh(110, 107, 146, 3), Hh(110, -146, -107, 3), Hh(-110, -85, -16, 3), Hh(-110, 16, 85, 3), Hh(-110, 107, 146, 3), Hh(-110, -146, -107, 3)];
    const start = {x:-3.5, z:145}, n = E.diff === 'hard' ? 6 : E.diff === 'easy' ? 10 : 8, used = [], out = [];
    const at = (g, u, side) => g.h ? [u, g.c + side * g.lane] : [g.c + side * g.lane, u];
    for (const g of shuffle(segs.slice())) { if (used.length >= n) break; const len = g.b - g.a; if (len < 30) continue;
      const u0 = g.a + rand(3, len - 27), m = at(g, u0 + 12, 0); if (used.some(([x, z]) => Math.hypot(x - m[0], z - m[1]) < 55) || Math.hypot(m[0] - start.x, m[1] - start.z) < 30) continue;
      used.push(m); const side = Math.random() < 0.5 ? 1 : -1, dir = Math.random() < 0.5;
      for (let k = 0; k < 4; k++) { const [x, z] = at(g, u0 + (dir ? k : 3 - k) * 8, side); out.push([k === 3 ? 't10' : 't5', x, z]); } }
    let nc = 0; for (const g of shuffle(segs.slice())) { if (nc >= 2) break; const m = at(g, (g.a + g.b) / 2, Math.random() < 0.5 ? 1 : -1);   // two police passes, away from the trails
      if (used.some(([x, z]) => Math.hypot(x - m[0], z - m[1]) < 30)) continue; out.push(['clear', m[0], m[1]]); used.push(m); nc++; }
    return out;
  };
  P.onPower = (k) => { if (k === 'clear') { barricades.forEach(b => { b.on = false; b.g.visible = false; b.box.h = -20; }); bars2On(false); barT = 20; } }; // the police lift every barricade for a while
  P.action = (a) => a !== 'mega';
  P.onMegaphone = () => { const dp = stage === 2 && tuk ? tuk.pos : bus.pos; LIFE.shout(dp.x, dp.z, 30); traffic.forEach(c => { if (c.fake && c.pos.distanceTo(dp) < 24) { c.cd = 5; c.stopT = 4; c.oilT = rand(12, 20); if (c.sign) c.sign.material.color.setHex(0x777777); } }); }; // the fake-news trucks pull over and stop
  P.prompt = () => null;
  P.question = () => null;
  P.update = (dt) => {
    spawnT -= dt; const waiting = stops.reduce((n, s) => n + s.q.length, 0);
    if (spawnT <= 0 && waiting < 40) { spawnStudent(); spawnT = waiting < 16 ? 0.7 : 2.0; }
    msgT -= dt; if (msgT <= 0 && msgQ.length && E.state === 'play') { const tr = msgQ.shift(); factCard(tr[0], T('delhi.worry'), tr[1], T('delhi.fact'), 3.6, true); msgT = 3.3; } // every passenger's message stays on screen for more than 3 s; the others wait their turn
    barT -= dt; if (barT <= 0) { barT = 30; if (stage === 2) bars2On(true); else setBarricades(); }
    const drv = stage === 2 && tuk ? tuk : bus, cap = stage === 2 ? TCAP : CAP, bp = drv.pos, slow = Math.abs(drv.vF) < 2.4;
    if (stage === 2) { if (rach) animChar(rach, dt, 0, 'cheer'); seats.forEach((c, i) => { c.root.visible = i < aboard.length; if (c.root.visible) animChar(c, dt, 0, 'drive'); }); }
    boardT -= dt; quizT -= dt;
    stops.forEach(st => {
      st.q.forEach(p => { E.place(p.el, p.c.root.position.x, p.c.root.position.y + 2.5, p.c.root.position.z); animChar(p.c, dt, 0, 'idle'); });
      if (slow && st.q.length && Math.hypot(bp.x - st.x, bp.z - st.z) < (stage === 2 ? 6 : 8) && boardT <= 0) {
        if (aboard.length >= cap) { if (boardT < -2) { toast(T('delhi.full'), 1.5); boardT = 1; } return; }
        const p = st.q.shift(); scene.remove(p.c.root); p.el.remove(); aboard.push(p); boardT = 0.45;
        if (msgQ.length < 8) msgQ.push(T('delhi.trips')[p.ti]);
        if (quizT <= 0 && E.state === 'play' && Array.isArray(T('delhi.q'))) { quizT = 15; // a student who just boarded asks the driver a question about schools and exams; a right answer convinces a classmate too
          const q = T('delhi.q')[E.drawT('delhi.q')];
          E.later(() => { if (E.state !== 'play') { quizT = 3; return; }
            const fc = document.getElementById('fact'); if (fc) fc.classList.remove('show'); msgT = Math.max(msgT, 1.5); // the passengers' message card waits until the question is answered
            E.quiz({who:'🎒 ' + T('delhi.quizWho'), say:q[0], options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
              if (ok && aboard.length < (stage === 2 ? TCAP : CAP)) { aboard.push({ti:p.ti, bonus:true}); toast(T('delhi.quizOk'), 2.2); jingle(); updHUD(); }
              else if (!ok) toast(T('ui.bad'), 1.8); } }); }, 500); }
        sfx(880, 0.06, 'square', 0.04); updHUD();
      }
    });
    // delivering at Jantar Mantar: the peaceful protest grows
    destRing.material.uniforms.uC.value.setHex(aboard.length ? 0x00ff88 : 0xffd400).convertSRGBToLinear();
    E.place(destEl, DEST.x, H(DEST.x, DEST.z) + 8, DEST.z);
    if (aboard.length && slow && Math.hypot(bp.x - DEST.x, bp.z - DEST.z) < 9) {
      const n = aboard.length; aboard.length = 0; if (stage === 2) jCount += n; else E.count += n;
      for (let i = 0; i < n; i++) { const o = outfit(pick(['uni', 'student', 'uni'])); o.extras = ['books']; if (Math.random() < 0.4) o.flag = 'in'; const c = makeChar(o); const a = rand(0, 6.28), r = rand(3, 11); c.root.position.set(DEST.x + Math.cos(a) * r, H(DEST.x, DEST.z), DEST.z + 4 + Math.sin(a) * r * 0.6); c.root.rotation.y = Math.PI; scene.add(c.root); crowd.push({c, flag:!!o.flag}); }
      burst(E.confetti, DEST.x, H(DEST.x, DEST.z) + 4, DEST.z, 90, 6, [new THREE.Color(0xff9933), new THREE.Color(0xffffff), new THREE.Color(0x138808)]);
      E.timeLeft += 30;   // every drop-off at the square buys half a minute
      E.checkpoint.copy(drv.pos); jingle(); toast(fmt(T(stage === 2 ? 'delhi.jDropped' : 'delhi.dropped'), {n, j:jCount, jn:JN}) + '  ⏱️ +30 s', 2.6); updHUD();
      if (stage === 2 ? jCount >= JN : E.count >= P.need && stage === 1) E.later(() => stage === 2 ? E.complete() : startHandover(), 1400);
    }
    crowd.forEach((p, i) => animChar(p.c, dt, 0, i % 3 ? 'cheer' : 'hold')); LIFE.step(dt, bp, drv);
    // traffic: follow the loop, keep distance from whatever is ahead (cars, the bus, barricades)
    giveWay(dt, drv);
    traffic.forEach(c => {
      const w = c.route[c.wp]; let dx = w[0] - c.pos.x, dz = w[1] - c.pos.z, d = Math.hypot(dx, dz);
      if (d < 3) { c.wp = (c.wp + 1) % c.route.length; }
      const fx = Math.sin(c.h), fz = Math.cos(c.h); let gap = 99, what = '';
      const sees = (a, x, z, r) => { const rx = x - a.pos.x, rz = z - a.pos.z, ax = Math.sin(a.h), az = Math.cos(a.h), along = rx * ax + rz * az; return along > 0 && along < 14 && Math.abs(rx * az - rz * ax) < r + (along < 6 ? 1.6 : 0) ? along : 99; }; // wider when close: catches cars in the middle of a turn
      const ahead = (x, z, r, kind) => { const g = sees(c, x, z, r); if (g < gap) { gap = g; what = kind; } };
      if (c.ghost <= 0) traffic.forEach((o, j) => { if (o === c) return; const g = sees(c, o.pos.x, o.pos.z, 1.8); if (g === 99) return;
        if (sees(o, c.pos.x, c.pos.z, 1.8) < 99 && traffic.indexOf(c) < j) return; // crossing: both see each other, the lower index goes first
        const g2 = Math.max(0, g - o.half); if (g2 < gap) { gap = g2; what = o.cur < 0.5 ? 'queue' : 'car'; } });
      const headOn = Math.sin(c.h) * Math.sin(drv.h) + Math.cos(c.h) * Math.cos(drv.h) < 0.3; if (stage === 1 || Math.hypot(bus.pos.x - c.pos.x, bus.pos.z - c.pos.z) < 24) for (let t = -5.4; t <= 5.4; t += 1.8) ahead(bus.pos.x + Math.sin(bus.h) * t, bus.pos.z + Math.cos(bus.h) * t, 2.3, 'bus');
      for (const b of barricades.concat(bars2)) if (b.on) ahead(clamp(c.pos.x + fx * 6, b.box.x0, b.box.x1), clamp(c.pos.z + fz * 6, b.box.z0, b.box.z1), 2.0, 'bar');
      if (stage === 2 && tuk) ahead(tuk.pos.x, tuk.pos.z, 1.3, 'bus');
      const need = c.half + (what === 'bus' ? (headOn ? 6.5 : 4.5) : 1.7); let target = c.stopT > 0 ? 0 : c.speed * clamp((gap - need) / 6, 0, 1);
      c.waitT = target < 0.5 && c.stopT <= 0 ? c.waitT + dt : 0;
      if (c.ghost > 0) c.ghost -= dt; else if (c.waitT > 7 && (what === 'car' || what === 'queue') && !barricades.some(b => b.on && Math.hypot(b.x - c.pos.x, b.z - c.pos.z) < 40)) { c.ghost = 1.5; c.waitT = 0; } // rare gridlock in a crossing: let one car through
      if (c.waitT > 4 && what === 'bus' && !headOn && drv.vel.lengthSq() < 1 && heroStuck <= 0 && !traffic.some(o => o !== c && Math.hypot(o.pos.x - (c.pos.x + fx * 11 + fz * 3), o.pos.z - (c.pos.z + fz * 11 - fx * 3)) < 9)) { c.dodge = 6; c.waitT = 0; if (Math.hypot(bp.x - c.pos.x, bp.z - c.pos.z) < 40) S('veh_car_horn', {pos:c.pos, ref:10}) || sfx(rand(380, 520), 0.25, 'square', 0.02); } // stuck behind something: squeeze past it
      if (c.dodge > 0) { c.dodge -= dt; const ex = bus.pos.x - c.pos.x, ez = bus.pos.z - c.pos.z, past = (stage === 1 ? ex * fx + ez * fz : -9) < -7; if (past) c.dodge = 0; else { target = Math.max(target, 4); const off = d > 0.1 ? 6 / d : 0; dx = dx * off + fz * 4.4; dz = dz * off - fx * 4.4; } }
      if (c.backT > 0) { c.backT -= dt; c.dodge = 0; target = c.back * 3.4; }
      if (c.stopT > 0) c.stopT -= dt; else if (c.sign) c.sign.material.color.setHex(0xffffff);
      c.cur += (target - c.cur) * Math.min(1, dt * (target < c.cur ? 4 : 1.6)); // brake hard, accelerate gently; in reverse only to give way
      const h0 = c.h; if (c.cur > 0.05 && !(c.backT > 0)) c.h = turnTo(c.h, Math.atan2(dx, dz), dt * (0.5 + c.cur * 0.3));
      c.pos.x += Math.sin(c.h) * c.cur * dt; c.pos.z += Math.cos(c.h) * c.cur * dt;
      resolve(c.pos, 1.0);
      { const fx2 = Math.sin(c.h), fz2 = Math.cos(c.h), hf = H(c.pos.x + fx2 * 1.3, c.pos.z + fz2 * 1.3), hr = H(c.pos.x - fx2 * 1.3, c.pos.z - fz2 * 1.3); c.pos.y = (hf + hr) / 2; c.v.g.rotation.order = 'YXZ'; c.v.g.rotation.x = -Math.atan2(hf - hr, 2.6); }
      c.v.g.position.copy(c.pos); c.v.g.rotation.y = c.h; vxRoll(c.v, c.cur * dt, dt, Math.atan2(Math.sin(c.h - h0), Math.cos(c.h - h0))); if (c.v.tick) c.v.tick(dt);
      if (c.cd > 0) c.cd -= dt;
      const near = Math.hypot(bp.x - c.pos.x, bp.z - c.pos.z); oilTruck(c, dt, near);
      c.honk -= dt; if (c.honk <= 0) { c.honk = rand(3, 9); if (near < 40) S('veh_car_horn', {pos:c.pos, ref:8, vol:0.6}) || sfx(rand(380, 520), 0.12, 'square', 0.015); }
      // contact with the bus: both bounce, fake-news trucks cost a heart
      const hit = near < 11 && c.cd <= 0 ? mtv(heroBox(0.16), bodyOf(c)) : null;
      if (hit) { const hl = Math.hypot(hit[0], hit[1]) || 1, nx = hit[0] / hl, nz = hit[1] / hl, vn = drv.vel.x * nx + drv.vel.z * nz - (Math.sin(c.h) * nx + Math.cos(c.h) * nz) * c.cur, head = Math.abs(drv.vel.x * nx + drv.vel.z * nz);
        if (vn > 1.8) { c.cd = 1.4; const rel = drv.vel.length(); if (head > 1.5) { drv.vel.multiplyScalar(-0.22); drv.vF *= -0.22; } E.cam.shake = Math.min(0.5, 0.15 + rel * 0.03); sfx(90, 0.25, 'square', 0.06); c.cur = 0; c.back = (drv.pos.x - c.pos.x) * Math.sin(c.h) + (drv.pos.z - c.pos.z) * Math.cos(c.h) > 0 ? -1 : 1; c.backT = 1.1;
          if (c.fake && c.stopT <= 0) E.hit(c); else toast('💥 !', 0.8); }
        else { drv.vF *= 1 - Math.min(0.5, dt * 0.6); } }   /* a scrape along the side only rubs: it never stops her */
    });
    // vehicles are solid for one another: every body is an oriented box (its real length and width); overlapping boxes are pushed apart along the axis of least penetration, and nothing drives through the bus
    {
      if (stage === 2 && tuk) for (const a of traffic) { if (Math.abs(a.pos.x - tuk.pos.x) > 7 || Math.abs(a.pos.z - tuk.pos.z) > 7) continue; const m = mtv(tukBox(), bodyOf(a)); if (m) { a.pos.x += m[0]; a.pos.z += m[1]; resolve(a.pos, 0.9); place(a); a.cur = Math.min(a.cur, 1); } }   // the rickshaw shoulders its way through
      for (let pass = 0; pass < 4; pass++) {
        for (const a of traffic) { if (Math.abs(a.pos.x - bus.pos.x) > 10 || Math.abs(a.pos.z - bus.pos.z) > 10) continue; const m = mtv(busBox(), bodyOf(a)); if (!m) continue; a.pos.x += m[0]; a.pos.z += m[1]; resolve(a.pos, 0.9); place(a); a.cur = Math.min(a.cur, 2); }
        for (let i = 0; i < traffic.length; i++) { const a = traffic[i];
          for (let j = i + 1; j < traffic.length; j++) { const b = traffic[j]; if (Math.abs(a.pos.x - b.pos.x) > 7 || Math.abs(a.pos.z - b.pos.z) > 7) continue; const m = mtv(bodyOf(a), bodyOf(b)); if (!m) continue;
            a.pos.x -= m[0] / 2; a.pos.z -= m[1] / 2; b.pos.x += m[0] / 2; b.pos.z += m[1] / 2; resolve(a.pos, 0.9); resolve(b.pos, 0.9); const m2 = mtv(bodyOf(a), bodyOf(b)); if (m2) { const w2 = a.cur > b.cur ? a : b, sg = w2 === a ? -1 : 1; w2.pos.x += sg * m2[0]; w2.pos.z += sg * m2[1]; } place(a); place(b); if (!pass) { a.cur *= 0.85; b.cur *= 0.85; } } } }
      for (const a of traffic) { if (Math.abs(a.pos.x - bus.pos.x) > 10 || Math.abs(a.pos.z - bus.pos.z) > 10) continue; const m = mtv(busBox(), bodyOf(a)); if (m) { bus.pos.x -= m[0]; bus.pos.z -= m[1]; if (bus.vel.x * m[0] + bus.vel.z * m[1] > 0) { const k = Math.exp(-dt * 7); bus.vF *= k; bus.vel.multiplyScalar(k); a.backT = Math.max(a.backT || 0, 0.8); a.back = a.back || ((bus.pos.x - a.pos.x) * Math.sin(a.h) + (bus.pos.z - a.pos.z) * Math.cos(a.h) > 0 ? -1 : 1); } bus.g.position.x = bus.pos.x; bus.g.position.z = bus.pos.z; } } } // a vehicle pinned against a wall stops the bus instead of being run through
    M.I = 0.3 + Math.min(1, E.count / P.need) * 0.7;
  };
  // the pavements are lived in, and the enemies fight dirty: oil on the asphalt (js/streetlife.js)
  function streetLife() {
    LIFE.reset(); { const sp = []; TREES.filter(([x, z]) => Math.abs(x) < 60 && z > -145 && z < 156).sort((a, b) => a[1] - b[1]).forEach(([x, z, big], i) => { const park = Math.hypot(x - CP.x, z - CP.z) < 30, a = park ? Math.atan2(x - CP.x, z - CP.z) + 0.2 : big ? (x > 0 ? -0.5 : 0.5) : x > 0 ? -PI2 + 0.45 : PI2 - 0.45, o = big ? 0.8 : park ? 0.2 : 0.14; sp.push([x + Math.sin(a) * o, H(x, z) + (big ? 2.5 : park ? 1.75 : 2.0), z + Math.cos(a) * o, a]); }); LIFE.monkeys(sp.slice(0, 16)); }
    const Ls = [], e = 2.3, rect = (x0, x1, z0, z1) => Ls.push([[x0 + e, z0 + e], [x1 - e, z0 + e], [x1 - e, z1 - e], [x0 + e, z1 - e]]);
    for (const [x0, x1] of [[-190, -101], [-89, -8], [8, 89], [101, 190]]) for (const [z0, z1] of [[-104, -8], [8, 104], [116, 204]]) { if (Math.abs(x0 + x1) < 100 && z0 === 8) { const s = x0 > 0 ? 1 : -1; for (const [za, zb, k] of [[8, 54, -1], [66, 104, 1]]) { const r = 35.6, zi = k < 0 ? zb - e : za + e, zo = k < 0 ? za + e : zb - e, a0 = Math.asin(Math.abs(zi - CP.z) / r), a1 = Math.acos((8 + e) / r), p = [[s * (8 + e), zo], [s * (89 - e), zo], [s * (89 - e), zi]]; for (let i = 0; i <= 7; i++) { const a = a0 + (a1 - a0) * i / 7; p.push([s * Math.cos(a) * r, CP.z + k * Math.sin(a) * r]); } Ls.push(p); } } else rect(x0, x1, z0, z1); }
    Ls.push([[-26, -145.2], [26, -145.2], [26, -121], [-26, -121]]);
    LIFE.walkers({loops:Ls, n:20, far:74, pairs:0.25, kinds:['uni', 'student', 'worker', 'business', 'shopkeeper', 'retiree', 'crowd', 'crowd', 'grandma', 'grandpa'], ground:H, look:(x, z, dx, dz) => { const i = [-dz, dx], o = Math.abs(x) < 8 || lift(x + i[0] * 4, z + i[1] * 4) > lift(x - i[0] * 4, z - i[1] * 4) ? 1 : -1; return Math.atan2(i[0] * o, i[1] * o); }});
    LIFE.oil({ground:H, life:32, onSlip:() => { toast('🛢️ ' + T('delhi.oilSlip'), 1.8); S('veh_skid') || sfx(240, 0.5, 'sawtooth', 0.03, 120); }});
    const road = (x, z) => lift(x, z) === 0 && z > -116 && Math.hypot(x - CP.x, z - CP.z) > 33;
    LIFE.saboteurs({ground:H, road, every:E.diff === 'hard' ? [11, 18] : E.diff === 'easy' ? [30, 46] : [17, 27], first:14, clear:(x, z) => Math.hypot(x - DEST.x, z - DEST.z) > 26 && !STOPS.some(q => Math.hypot(q[0] - x, q[1] - z) < 11) && !barricades.some(b => b.on && Math.hypot(b.x - x, b.z - z) < 12), label:'<div class="tagname bad">🛢️</div>',
      look:() => ({kind:'enemy', npc:'enemy_par_blackbloc', skin:0x9a6a44, female:false, hair:0x111111, style:'short', eye:0x2a1a10, top:0x2a2d33, longSleeve:true, legs:0x2c3038, shoes:'boots', hat:'cap', hatColor:0x141414, extras:['shades']}),
      onSeen:() => toast('🛢️ ' + T('delhi.oilSeen'), 2.4), onFlee:(x, z) => { E.timeLeft += 3; toast('📢 ' + T('delhi.oilOff'), 2); jingle(); updHUD(); burst(E.confetti, x, H(x, z) + 1.6, z, 18, 3, [new THREE.Color(0xf2c400), new THREE.Color(0xffffff)]); }});
  }
  const oilTruck = (c, dt, near) => { if (!c.fake) return; c.oilT = (c.oilT === undefined ? rand(6, 14) : c.oilT) - dt; if (c.oilT > 0 || c.stopT > 0 || c.cur < 4 || near > 70 || near < 9) return; c.oilT = rand(11, 19); const x = c.pos.x - Math.sin(c.h) * 3.3, z = c.pos.z - Math.cos(c.h) * 3.3; if (STOPS.some(q => Math.hypot(q[0] - x, q[1] - z) < 9)) { c.oilT = 2; return; } LIFE.spill(x, z, 1.7, 1.1); for (let k = 0; k < 10; k++) burst(E.smoke, x, H(x, z) + 0.3, z, 1, 0.6, [new THREE.Color(0x14120f)]); if (near < 45 && !c.oilSaid) { c.oilSaid = 1; toast('🛢️ ' + T('delhi.oilTruck'), 2.2); } };
  P.always = (dt) => { if (MC.water) { MC.water.map.rotation += dt * 0.25; MC.water.map.center.set(0.5, 0.5); } // background life: metro trains stopping at the elevated station, cars on the flyover, the long-distance train on the brick viaduct
    if (!metros) return;
    for (const m of metros) { if (m.wait > 0) { m.wait -= dt; continue; } const x0 = m.g.position.x; m.g.position.x += m.dir * m.sp * dt; if ((x0 - 30) * (m.g.position.x - 30) <= 0 && Math.random() < 0.8) m.wait = 6; if (m.g.position.x * m.dir > 430) m.g.position.x = -m.dir * 430; }
    for (const c of flyCars) { let sp = c.sp; for (const o of flyCars) if (o !== c && o.dir === c.dir) { let gap = (o.v.g.position.z - c.v.g.position.z) * c.dir; if (gap < 0) gap += 770; if (gap < 10) sp = Math.min(sp, o.sp * (gap < 6.5 ? 0.6 : 1)); } c.v.g.position.z += c.dir * sp * dt; if (c.v.g.position.z * c.dir > 385) c.v.g.position.z = -c.dir * 385; vxRoll(c.v, c.sp * dt, dt); }
    train.position.x += 11 * dt; if (train.position.x > 760) train.position.x = -560;
  };
  P.counters = () => stage === 2 ? [['🎓 ' + T('delhi.counter'), E.count, P.need], ['🛺 ' + T('delhi.jCounter'), jCount, JN], ['👥 ' + T('delhi.tukL'), aboard ? aboard.length : 0, TCAP]] : [['🎓 ' + T('delhi.counter'), E.count, P.need], ['🚌 ' + T('delhi.aboardL'), aboard ? aboard.length : 0, CAP]];
  P.goalMet = () => stage === 2 && jCount >= JN;   // no cap on students: extras score
  P.scoreSkip = [1]; P.overtime = true;   // the bus load is not an objective
  P.goal = () => stage === 2 ? (aboard && aboard.length ? T('delhi.goalTukAboard') : fmt(T('delhi.goalTuk'), {j:jCount, jn:JN})) : (aboard && aboard.length ? T('delhi.goalAboard') : T('delhi.goal'));
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 70, 40, 60 + Math.cos(t * 0.06) * 70); camera.lookAt(0, 6, 60); };
  P.mini = {x0:-LX, x1:LX, z0:-LZ, z1:LZ,
    bg(g, mx, mz, s) {
      g.fillStyle = '#c9b89a'; g.fillRect(mx(-LX), mz(-LZ), 2 * LX * s, 2 * LZ * s);
      g.fillStyle = '#4a4744'; g.fillRect(mx(-8), mz(-122), 16 * s, (LZ + 122) * s); g.fillRect(mx(-LX), mz(-8), 2 * LX * s, 16 * s); g.fillStyle = '#c89a84'; g.fillRect(mx(-89), mz(-LZ), 178 * s, (LZ - 116) * s); g.fillStyle = '#4a4744'; g.fillRect(mx(32), mz(54), 57 * s, 12 * s); g.fillRect(mx(-89), mz(54), 57 * s, 12 * s);
      g.strokeStyle = '#4a4744'; g.lineWidth = 12 * s; g.beginPath(); g.arc(mx(CP.x), mz(CP.z), RING * s, 0, 7); g.stroke(); g.fillStyle = '#5a8a4a'; g.beginPath(); g.arc(mx(CP.x), mz(CP.z), 19.5 * s, 0, 7); g.fill(); g.fillStyle = '#4a4744';
      g.fillRect(mx(-LX), mz(-116), 2 * LX * s, 12 * s); g.fillRect(mx(-LX), mz(104), 2 * LX * s, 12 * s); g.fillRect(mx(-101), mz(-LZ), 12 * s, 2 * LZ * s); g.fillRect(mx(89), mz(-LZ), 12 * s, 2 * LZ * s);
    },
    marks(g, mx, mz) {
      g.font = '12px sans-serif'; g.fillText('🪳', mx(DEST.x) - 7, mz(DEST.z) + 4);
      g.fillStyle = '#ffd400'; stops.forEach(st => { if (st.q.length) { g.beginPath(); g.arc(mx(st.sx), mz(st.sz), 3, 0, 7); g.fill(); } });
      traffic.forEach(c => { if (c.fake) { g.fillStyle = '#ff3b5c'; g.fillRect(mx(c.pos.x) - 1.5, mz(c.pos.z) - 1.5, 3, 3); } });
      if (tuk && stage === 2) { g.fillStyle = '#2f8a3a'; g.beginPath(); g.arc(mx(tuk.pos.x), mz(tuk.pos.z), 4, 0, 7); g.fill(); g.strokeStyle = '#f2c400'; g.lineWidth = 1.5; g.stroke(); }
      g.fillStyle = '#f2c400'; barricades.concat(bars2).forEach(b => { if (b.on) g.fillRect(mx(b.box.x0), mz(b.box.z0), Math.max(2, (b.box.x1 - b.box.x0) * 0.4), Math.max(2, (b.box.z1 - b.box.z0) * 0.4)); });
    }
  };
  P.focus = DEST; P._traffic = () => traffic; P._stuck = () => heroStuck;
  // folding doors on the kerb side of the bus (front and middle): two glazed leaves each, hinged at the outer edges, swinging out when open
  function busDoors(v) {
    const TD = v.g && v.g.userData.tdoors;
    if (TD) {   // the Tripo bus: its own door leaves swing out; behind each opening a dark stairwell with a lit step, so the doorway reads as the way in
      const par = v.body || v.g, dark = stdMat({color:0x15171a, roughness:0.9, side:THREE.BackSide}), stepM = toon(0x2e3034), edge = toon(0xf2c400);
      for (const key in TD) { const L = TD[key], zs = L.map(d => d.h.position.z), z0 = Math.min(...zs), z1 = Math.max(...zs), X = Math.max(...L.map(d => d.h.position.x));
        const box = mesh(CG.box, dark, par, X - 0.3, 1.45, (z0 + z1) / 2); box.scale.set(0.5, 2.1, z1 - z0 - 0.04);
        mesh(CG.box, stepM, par, X - 0.22, 0.4, (z0 + z1) / 2).scale.set(0.42, 0.06, z1 - z0 - 0.06); mesh(CG.box, edge, par, X - 0.02, 0.432, (z0 + z1) / 2).scale.set(0.035, 0.012, z1 - z0 - 0.06); }
      v.doors = TD; v.doorK = {front:0, mid:0}; return;
    }
    const frame = toon(0x2f8a3a, {roughness:0.45}), glass = stdMat({color:0x1c2a30, roughness:0.08, metalness:0.5, transparent:true, opacity:0.8}), rub = toon(0x111111), steel = toon(0xb8bcc0, {metalness:0.8, roughness:0.3});
    const par = v.body || v.g, X = 1.262, D = {front:[], mid:[]};
    for (const [key, z0, z1] of [['front', 4.6, 5.55], ['mid', -0.2, 1.0]]) { const lw = (z1 - z0) / 2 - 0.01;
      for (const [hz, dir] of [[z0, 1], [z1, -1]]) { const h = new THREE.Group(); h.position.set(X, 0, hz); par.add(h);
        const leaf = new THREE.Group(); h.add(leaf); const c = dir * lw / 2;
        mesh(CG.box, frame, leaf, 0, 1.58, c).scale.set(0.04, 2.36, lw); mesh(CG.box, glass, leaf, 0.022, 1.95, c).scale.set(0.012, 1.15, lw - 0.1); mesh(CG.box, glass, leaf, 0.022, 0.92, c).scale.set(0.012, 0.62, lw - 0.1);
        mesh(CG.box, rub, leaf, 0.01, 1.58, dir * (lw - 0.012)).scale.set(0.05, 2.36, 0.025); mesh(CG.box, steel, leaf, 0.04, 1.35, dir * (lw - 0.08)).scale.set(0.02, 0.5, 0.02);   // rubber edge, grab rail
        D[key].push({h, dir}); }
      const step = mesh(CG.box, toon(0x3a3a3a), par, X - 0.18, 0.32, (z0 + z1) / 2); step.scale.set(0.4, 0.06, z1 - z0); mesh(CG.box, toon(0xf2c400), par, X - 0.02, 0.355, (z0 + z1) / 2).scale.set(0.04, 0.012, z1 - z0); }
    v.doors = D; v.doorK = {front:0, mid:0};
  }
  function setBusDoor(key, k) { if (!bus.doors) return; k = clamp(k, 0, 1); if (bus.doorK[key] !== k) { if ((bus.doorK[key] === 0 && k > 0) || (bus.doorK[key] === 1 && k < 1)) S('veh_bus_door', {pos:bus.pos, ref:10, dur:2.2}) || sfx(k > 0 ? 260 : 180, 0.35, 'sawtooth', 0.025, k > 0 ? 140 : 90); bus.doorK[key] = k; }
    const e = k * k * (3 - 2 * k); bus.doors[key].forEach(d => { d.h.rotation.y = d.dir * 1.45 * e; }); }
  // ---------------------------------------------------------------- cutscenes: the walkers below move a character from a to b with the right gait, then do something else
  let cast = [];
  const L2W = (lx, lz) => localToWorld(bus, lx, lz), DOORF = 4.59, DOORM = -0.28, DX = 1.62;   // door side is the kerb side (+x of the bus, India drives on the left): front and middle doors
  function actor(c, x, z, h) { c.root.position.set(x, H(x, z), z); c.root.rotation.y = h; return {c, x, z, h, path:[], mode:'idle', hide:-1}; }
  // a path is a list of steps: [t0, t1, x0, z0, x1, z1, mode]; outside any step the actor plays a.mode on the spot
  function stepActor(a, dt, t) {
    let mv = 0, mode = a.mode;
    for (const s of a.path) { if (t < s[0] || t > s[1] + 0.05) continue; const k = clamp((t - s[0]) / (s[1] - s[0]), 0, 1), e = k * k * (3 - 2 * k);
      const x = s[2] + (s[4] - s[2]) * (s[6] === 'walk' ? k : e), z = s[3] + (s[5] - s[3]) * (s[6] === 'walk' ? k : e);
      if (s[6] === 'walk' && k < 1) { mv = Math.hypot(s[4] - s[2], s[5] - s[3]) / (s[1] - s[0]); a.h = turnTo(a.h, Math.atan2(s[4] - s[2], s[5] - s[3]), dt * 8); }
      a.x = x; a.z = z; mode = s[6] === 'walk' ? (k < 1 ? 'walk' : a.mode) : s[6]; if (s[7] !== undefined) a.h = turnTo(a.h, s[7], dt * 6); }
    if (a.face !== undefined && !mv) a.h = turnTo(a.h, a.face, dt * 5);
    a.c.root.visible = (a.show === undefined || t >= a.show) && !(a.hide >= 0 && t > a.hide);
    a.c.root.position.set(a.x, H(a.x, a.z) + (mode === 'enter' ? 0.12 : 0), a.z); a.c.root.rotation.y = a.h; animChar(a.c, dt, mv, mode);
  }
  function camLook(dt, px, py, pz, tx, ty, tz, rate) { camera.position.lerp(tmpV.set(px, py, pz), window.CINE_SNAP ? 1 : 1 - Math.exp(-dt * rate)); camera.lookAt(tx, ty, tz); }
  // opening: Rachana crosses the pavement on the hill, greets the students queuing at the bus, climbs aboard at the front door; the bus pulls away
  P.openDur = 9.5;
  P.openStart = () => {
    cast = []; E.player.vehicle = null;
    const into = bus.h - Math.PI / 2;   // facing the door from the pavement
    const [fx, fz] = L2W(DX + 0.9, DOORF), [ix, iz] = L2W(0.2, DOORF - 0.4), [mx, mz] = L2W(DX + 0.9, DOORM), [mi, mj] = L2W(0.2, DOORM);
    // the hero: from the corner of the pavement, ahead of the bus, to the front door
    const [hx, hz] = L2W(DX + 3.6, DOORF + 9), hero = actor(E.player.c, hx, hz, bus.h + Math.PI);
    hero.path = [[0.6, 4.6, hx, hz, fx, fz, 'walk'], [4.6, 5.9, fx, fz, fx, fz, 'cheer', into + Math.PI], [5.9, 6.3, fx, fz, fx, fz, 'idle', into], [6.3, 7.1, fx, fz, ix, iz, 'enter', into]];
    hero.mode = 'idle'; hero.hide = 7.0; cast.push(hero);
    // students already at the stop: two board at the middle door, three wait by the front door, cheer when she arrives, then follow her in
    for (let i = 0; i < 7; i++) { const o = outfit(pick(['uni', 'student', 'uni'])); o.extras = (o.extras || []).concat(['books']); if (i < 2) o.flag = 'in';
      const c = makeChar(o); scene.add(c.root); const front = i < 4;
      const [sx, sz] = L2W(DX + 1.4 + (i % 2) * 0.8, (front ? DOORF - 1.4 : DOORM - 1.6) - (i >> 1) * 0.9), a = actor(c, sx, sz, into); a.face = into; a.mode = front ? 'idle' : 'talk';
      const [ax, az] = front ? [fx, fz] : [mx, mz], [bx, bz] = front ? [ix, iz] : [mi, mj], tb = front ? 6.6 + i * 0.42 : 0.9 + (i - 4) * 0.9;
      if (front) a.path.push([4.4, 5.8, sx, sz, sx, sz, 'cheer']);
      a.path.push([tb, tb + 0.9, sx, sz, ax, az, 'walk'], [tb + 0.9, tb + 1.5, ax, az, bx, bz, 'enter', into]); a.hide = tb + 1.4; cast.push(a); }
  };
  P.openUpdate = (dt, t) => {
    cast.forEach(a => stepActor(a, dt, t));
    setBusDoor('mid', t < 0.6 ? (t - 0.2) / 0.4 : t < 3.4 ? 1 : 1 - (t - 3.4) / 0.5); setBusDoor('front', t < 4.0 ? 0 : t < 4.6 ? (t - 4.0) / 0.6 : t < 9.0 ? 1 : 1 - (t - 9.0) / 0.5);
    const fh = bus.h, [dx, dz] = L2W(DX, DOORF);
    if (t < 3.2) { const a = 0.36 - t * 0.1; const [cx, cz] = L2W(19 * Math.sin(a), DOORF + 19 * Math.cos(a)); camLook(dt, cx, bus.pos.y + 10 - t * 1.2, cz, bus.pos.x, bus.pos.y + 1.5, bus.pos.z, t < 0.1 ? 60 : 2); }   // establishing shot round the bus on the hill
    else if (t < 7.6) { const [cx, cz] = L2W(5.6, DOORF + 3.4), [lx, lz] = L2W(DX + 0.6, DOORF - 0.6); camLook(dt, cx, H(dx, dz) + 1.75, cz, lx, H(dx, dz) + 1.15, lz, 2.4); }   // close on the front door
    else { const [cx, cz] = L2W(-1.5, -15); camLook(dt, cx, bus.pos.y + 5.5, cz, bus.pos.x - Math.sin(fh) * 6, bus.pos.y + 1.6, bus.pos.z - Math.cos(fh) * 6, 2.2);   // behind the bus: the trip begins
      if (!P._rev) { P._rev = 1; S('veh_bus_horn', {dur:1.4}) || sfx(70, 0.6, 'sawtooth', 0.05, 110); } }
  };
  P.openEnd = () => {
    cast.forEach(a => { if (a.c !== E.player.c) scene.remove(a.c.root); }); cast = []; P._rev = 0; setBusDoor('front', 0); setBusDoor('mid', 0);
    E.player.vehicle = bus; E.player.c.root.visible = false; E.player.pos.copy(bus.pos);
  };
  // closing: the bus pulls up at Jantar Mantar, the last students jump out of both doors and run to the crowd; Rachana steps down last and the protest celebrates around her at dusk
  P.outroDur = 12;
  P.callChar = () => (rach && rach.root.parent ? rach : null);   // after the handover the player drives Jaspal, but it is Rachana who calls Lin Mei
  P.keepVehicle = false;
  P.outroStart = () => {
    destEl.style.display = 'none'; stops.forEach(st => st.q.forEach(p => p.el.remove()));
    traffic.forEach(c => { c.v.g.visible = !c.fake; c.stopT = 99; }); barricades.forEach(b => b.g.visible = false);
    bus.pos.set(DEST.x - 14, H(DEST.x, DEST.z), DEST.z + 12); bus.h = Math.PI / 2; bus.vel.set(0, 0, 0); bus.vF = 0; bus.g.position.copy(bus.pos); bus.g.rotation.set(0, bus.h, 0); E.player.vehicle = null;
    cast = []; const C = {x:DEST.x + 1, z:DEST.z + 4};   // where Rachana ends up, in the middle of the protest
    for (let i = 0; i < 24; i++) { const kd = pick(['uni', 'student', 'crowd']), o = outfit(kd); if (Math.random() < 0.5) o.flag = 'in'; const c = makeChar(o); c.pupil = kd !== 'crowd'; scene.add(c.root);
      const a = rand(0, 6.28), r = rand(3.2, 12), x = C.x + Math.cos(a) * r, z = C.z + Math.sin(a) * r * 0.7, ac = actor(c, x, z, Math.atan2(C.x - x, C.z - z));
      ac.mode = o.flag ? 'flag' : 'cheer'; ac.face = Math.atan2(C.x - x, C.z - z); ac.path.push([0, 4.2, x, z, x, z, i % 3 ? 'idle' : 'talk']); crowd.push({c, flag:!!o.flag}); cast.push(ac); }
    const out = bus.h + Math.PI / 2;   // stepping out of the kerb-side doors
    for (let i = 0; i < 6; i++) { const o = outfit(pick(['uni', 'student'])); o.extras = (o.extras || []).concat(['books']); const c = makeChar(o); scene.add(c.root);
      const fz = i % 2 ? DOORF : DOORM, [ix, iz] = L2W(0.2, fz), [dx, dz] = L2W(DX + 1.0, fz), a = rand(0, 6.28), tx = C.x + Math.cos(a) * rand(2.2, 4), tz = C.z + Math.sin(a) * rand(1.6, 3), t0 = 0.4 + (i >> 1) * 0.6;
      const ac = actor(c, ix, iz, out); ac.mode = 'cheer'; ac.face = Math.atan2(C.x - tx, C.z - tz);
      ac.path.push([0, t0, ix, iz, ix, iz, 'idle'], [t0, t0 + 0.55, ix, iz, dx, dz, 'enter', out], [t0 + 0.55, t0 + 2.6, dx, dz, tx, tz, 'walk']); ac.show = t0; cast.push(ac); }
    const [ix, iz] = L2W(0.2, DOORF), [dx, dz] = L2W(DX + 1.0, DOORF), [wx, wz] = L2W(DX + 2.6, DOORF + 1.2);
    if (stage === 2 && tuk && E.player.c !== rach) { const jc = E.player.c; jc.root.visible = true; tuk.pos.set(C.x + 9, H(C.x + 9, C.z + 7), C.z + 7); tuk.h = -Math.PI / 2; tuk.vel.set(0, 0, 0); tuk.vF = 0; tuk.g.position.copy(tuk.pos); tuk.g.rotation.set(0, tuk.h, 0);
      const ja = actor(jc, C.x + 2.6, C.z + 1.2, Math.PI); ja.mode = 'cheer'; ja.face = Math.PI; ja.path.push([0, 99, C.x + 2.6, C.z + 1.2, C.x + 2.6, C.z + 1.2, 'cheer']); cast.push(ja); seats.forEach(c => c.root.visible = false); }
    const hero = actor(rach || E.player.c, ix, iz, out); hero.show = 2.6; hero.mode = 'cheer'; hero.face = Math.PI;
    hero.path = [[0, 2.6, ix, iz, ix, iz, 'idle'], [2.6, 3.3, ix, iz, dx, dz, 'enter', out], [3.3, 4.1, dx, dz, wx, wz, 'walk'], [4.1, 5.0, wx, wz, wx, wz, 'cheer', out], [5.0, 7.4, wx, wz, C.x, C.z, 'walk']]; cast.push(hero);
    P._C = C;
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 2) / 6, 0, 1)); setBusDoor('front', (t - 0.05) / 0.45); setBusDoor('mid', (t - 0.05) / 0.45);
    cast.forEach(a => stepActor(a, dt, t)); LIFE.step(dt, DEST, null);
    const C = P._C, [dx, dz] = L2W(DX, DOORF);
    if (t < 4.6) camLook(dt, dx + 4.2, H(dx, dz) + 1.9, dz - 5.2, dx + 0.6, H(dx, dz) + 1.2, dz - 0.8, t < 0.1 ? 60 : 2.2);   // the doors open on the square
    else if (t < 7.6) camLook(dt, C.x - 4, H(C.x, C.z) + 3.2, C.z - 9, (cast[cast.length - 1].x + C.x) / 2, H(C.x, C.z) + 1.4, (cast[cast.length - 1].z + C.z) / 2, 1.6);   // she walks into the crowd
    else { const a = (t - 7.6) * 0.18; camLook(dt, C.x + Math.sin(a) * 13, H(C.x, C.z) + 4.5 + (t - 7.6) * 0.6, C.z - 10 + Math.cos(a) * 3, C.x, H(C.x, C.z) + 2.2 + (t - 7.6) * 0.8, C.z - 2, 1.4); }   // and the square celebrates
    if (t > 7.4 && Math.random() < dt * 2.4) { burst(E.fw, DEST.x + rand(-50, 50), rand(40, 70), DEST.z - rand(20, 60), 150, 15, [new THREE.Color(0xff9933), new THREE.Color(0xffffff), new THREE.Color(0x138808)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  };
  // World News in the square: Rachana, a schoolgirl, Jaspal, and why a good school for everyone is where fairness starts
  // a hand-made sign on a stick, held up in the right fist
  function placard(c, L, bg, ink) { const t = REEL.painted(384, 288, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); for (let k = 0; k < 50; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},.05)`; g.fillRect(0, Math.random() * H, W, 1 + Math.random() * 3); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 5; g.strokeRect(4, 4, W - 8, H - 8); if (!L.length) return; g.save(); g.translate(W / 2, H / 2); g.rotate((Math.random() - 0.5) * 0.08); g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = L.length > 2 ? H * 0.25 : L.length > 1 ? H * 0.33 : H * 0.42; const F = z => `400 ${z}px cMarker, "Permanent Marker", "Noto Sans Devanagari", "Comic Sans MS", cursive`; g.font = F(fs); const m = Math.max(...L.map(l => g.measureText(l).width)); if (m > W * 0.88) { fs *= W * 0.88 / m; g.font = F(fs); } L.forEach((l, j) => g.fillText(l, 0, (j - (L.length - 1) / 2) * fs * 1.16)); g.restore(); });
    const g = new THREE.Group(), pole = mesh(CG.cyl, toon(0xb08a58), g, 0, -0.42, 0); pole.scale.set(0.012, 0.95, 0.012); const m = stdMat({map:t, roughness:0.95}), b = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.54), m); b.position.set(0, -0.93, 0.018); b.rotation.set(0, 0, Math.PI); g.add(b); const b2 = b.clone(); b2.position.z = -0.018; b2.rotation.set(Math.PI, 0, 0); g.add(b2); c.wrists[1].add(g); if (c.glbNpc && c.glb) adoptProp(c, g, 1); c.signArm = true; return () => { if (g.parent) g.parent.remove(g); c.signArm = false; }; }
  // ------------------------------------------------------------------ the march: World News walks with the students across the square before the interviews
  function march(W, own, gyOf) { const R = k => REEL.T(k), X0 = -12.5, ZM = -122.6, SP = 1.12, Y = (x, z) => H(x, z), free = [], col = cast.filter(a => !own.includes(a.c) && a.c.glb).slice(0, 23); if (col.length < 8) return null; const keep = col.map(a => [a, a.c.root.visible, a.c.root.scale.x]); let s0 = 0, on = false, chant = 0; const lampI = W.lamp.intensity, near = cast.filter(a => !own.includes(a.c) && !col.includes(a) && a.c.root.position.z > ZM - 4.5).map(a => [a, a.c.root.visible]), tukV = tuk && tuk.g.visible;   /* the bus and whoever stands in the way leave the picture while the march goes by */
    const TXT = [[['शिक्षा', 'सबका अधिकार'], '#fff4d6', '#b3340a'], [['EDUCATION', 'IS A RIGHT'], '#f5f1e4', '#12355b'], [['BOOKS,', 'NOT BRIBES'], '#ffe14d', '#151515'], [['CLEAN', 'EXAMS!'], '#9fe0c0', '#123c2a'], [['हम पढ़ेंगे'], '#bcd6ff', '#101a3a'], [['MY FUTURE', 'IS NOT', 'FOR SALE'], '#ff9ac2', '#2a0a1a'], [['EVERY GIRL', 'IN SCHOOL'], '#f5f1e4', '#a01050'], [['छात्र एकता'], '#ffc27a', '#3a1a08']];
    let ban = null; try { const pb = PHASES.find(p => p.id === 'paris')._banner; if (pb) { ban = pb(col[0].c, col[1].c, ['शिक्षा सबके लिए', 'EDUCATION FOR ALL'], 1); ban.g.visible = false; } } catch (e) { ban = null; }
    const slot = i => { if (i < 2) return [0, i ? 1.6 : -1.6]; const k = i - 2, row = k / 5 | 0; return [-1.7 - row * 1.55 - (k % 2) * 0.35 + Math.sin(i * 5.1) * 0.18, (k % 5 - 2) * 1.35 + Math.sin(i * 3.3) * 0.22]; }; let blank = null;
    const bi = Math.max(0, col.slice(2).findIndex(a => a.c.pupil)); col.slice(2).forEach((a, i) => { if (i === bi) { blank = a; free.push(placard(a.c, [], '#fbfaf4', '#000')); } else if (i % 5 < 3) { const q = TXT[i % TXT.length]; free.push(placard(a.c, q[0], q[1], q[2])); } });
    const at = (x, y, z, lx, ly, lz) => { camera.position.set(s0 + x, Y(s0 + x, ZM + z) + y, ZM + z); camera.lookAt(s0 + lx, Y(s0, ZM) + ly, ZM + lz); };
    const step = dt => { if (!on) return; s0 += SP * dt; chant += dt; col.forEach((a, i) => { const [f, o] = slot(i), x = s0 + f, z = ZM + o, c = a.c; c.root.visible = true; if (ban && i < 2) return; c.root.position.set(x, Y(x, z), z); c.root.rotation.y = Math.PI / 2 + Math.sin(E.time * 0.4 + i) * 0.05; }); if (ban) { ban.g.visible = true; ban.place(s0, ZM, Math.PI / 2); ban.g.position.y = Y(s0, ZM); [col[0].c, col[1].c].forEach(c => { c.root.position.y = Y(s0, ZM); }); ban.tick(E.time); } col.forEach(a => animChar(a.c, dt, SP, 'walk')); W.lamp.position.set(s0 + 5.2, Y(s0, ZM) + 3.9, ZM - 0.8); if (W.rep.root.visible && walkRep) { const [f, o, r] = walkRep; W.rep.root.position.set(s0 + f, Y(s0 + f, ZM + o), ZM + o); W.rep.root.rotation.y = Math.PI / 2 + r; } };
    let walkRep = null; const go = (s, r) => { on = true; s0 = s; walkRep = r; W.sp = r ? SP : 0; W.rep.root.visible = !!r; W.cam.root.visible = false; W.lamp.intensity = lampI * 2.8; if (bus) bus.g.visible = false; if (tuk) tuk.g.visible = false; near.forEach(([a]) => { a.c.root.visible = false; }); W.lamp.position.set(s0 + 3.4, Y(s0, ZM) + 2.6, ZM - 0.5); };
    const L = [
      {live:1, place:R('del_place'), head:R('del_mh'), s:R('dm1'), who:R('rep'), c:W.rep, f:40, on() { go(X0, [2.1, 0.35, 0]); own.forEach(c => { if (c) c.root.visible = false; }); S('crowd_cheer', {vol:0.45}); }, cam:u => { const k = REEL.sm(u); W.lamp.position.x = s0 + 4.6; at(8.6 - 3.7 * k, 2.6 - 0.95 * k, 1.9 - 1.2 * k, 1.8, 1.42, 0.25 - 0.1 * k); }},
      {d:4.6, s:R('dm2'), who:R('del_stus'), f:44, on() { go(X0 + 7, null); chant = 0; S('crowd_cheer', {vol:0.7}); col.forEach((a, i) => { if (!a.c.signArm && i > 1) E.react(a.c, 'cheer', 5); }); }, cam:u => at(4.4 - 0.4 * u, 0.62 + 0.1 * u, -2.5 + 0.8 * u, -0.6, 1.72, 0.1)},
      {s:R('dm3'), who:R('rep'), c:W.rep, f:36, on() { go(X0 + 12, [-0.35, -2.75, 0.5]); if (blank) { const k = col.indexOf(blank), j = 2; if (k !== j) { [col[k], col[j]] = [col[j], col[k]]; } } }, cam:u => at(2.9 - 0.2 * u, 1.7, -4.3 + 0.1 * u, -1.0, 1.62, -2.7)},
      {s:R('dm4'), who:R('del_one'), get c() { return blank && blank.c; }, f:34, on() { W.rep.root.visible = false; walkRep = null; }, cam:u => at(1.3 - 0.15 * u, 1.62, -3.9 + 0.15 * u, -1.75, 1.72, -2.68)},
      {s:R('dm5'), who:R('rep'), f:46, on() { go(X0 + 17, [2.4, 0.2, 0]); S('crowd_cheer', {vol:0.6}); }, cam:u => { const k = REEL.sm(u); at(6 + 5 * k, 3.4 + 9.5 * k, 4.6 + 6.5 * k, -1.5, 1.0, -0.6 - 1.5 * k); }}];
    const stop = () => { if (!on) return; on = false; walkRep = null; W.sp = 0; free.forEach(f => f()); if (ban) { ban.g.visible = false; scene.remove(ban.g); [col[0].c, col[1].c].forEach(c => { c.hold = null; }); [ban.a, ban.b].forEach(c => { c.hold = null; }); } keep.concat(near).forEach(([a, v]) => { a.c.root.visible = v; }); W.lamp.intensity = lampI; if (bus) bus.g.visible = true; if (tuk) tuk.g.visible = tukV; };
    return {L, step, stop, get on() { return on; }, col}; }
  P.epilogue = (done) => {
    const C = P._C || {x:DEST.x + 1, z:DEST.z + 4}, X = C.x, Z = C.z - 1.6, gy = H(X, Z), R = k => REEL.T(k), W = REEL.crew({lamp:1.5}), ra = rach || E.player.c, ja = ra !== E.player.c ? E.player.c : null, own = [ra, ja], st = makeChar(Object.assign(outfit('student', true), {npc:'npc_del_student', hat:null})); st.keepLod = true; scene.add(st.root); st.root.scale.setScalar(0.92);
    const hid = cast.filter(a => !own.includes(a.c) && a.c.root.position.z < Z + 1.7 && Math.abs(a.c.root.position.x - X) < 4.5); hid.forEach(a => { a.c.root.visible = false; }); const e = REEL.sm, at = (x, y, z, lx, ly, lz) => { camera.position.set(X + x, gy + y, Z + z); camera.lookAt(X + lx, gy + ly, Z + lz); };
    const set = (o) => { for (const [k, c] of [['rep', W.rep], ['ra', ra], ['st', st], ['ja', ja]]) { if (!c) continue; const q = o[k]; if (q) { REEL.put(c, X + q[0], H(X + q[0], Z + (q[2] || 0)), Z + (q[2] || 0), Math.PI + q[1]); } else c.root.visible = false; } W.cam.root.visible = false; W.lamp.position.set(X, gy + 2.7, Z - 2.2); };   /* the lens looks towards +z: x to the left of the picture is positive */
    if (destRing) destRing.visible = false;
    const mar = march(W, own); if (mar) hid.forEach(a => { a.c.root.visible = true; });
    const L = [...(mar ? mar.L : []),
      {live:1, place:R('del_place'), head:R('del_head'), s:R('del1'), who:R('rep'), c:W.rep, f:42, on() { if (mar) mar.stop(); hid.forEach(a => { a.c.root.visible = false; }); set({rep:[0.1, 0], ra:[-1.35, 0.3, 0.6], ja:[1.6, -0.3, 0.7]}); }, cam:u => at(-1.0 + 0.9 * e(u), 2.3 - 0.7 * e(u), -5.4 + 2.5 * e(u), 0.05, 1.45, 0)},
      {s:R('del2'), who:R('rep'), c:W.rep, f:40, on() { set({rep:[0.5, 0.65], ra:[-0.5, -0.6]}); }, cam:u => at(-1.0 + 0.1 * u, 1.6, -1.6, 0.4, 1.38, 0)},
      {s:R('del3'), who:T('delhi.hero'), c:ra, f:40, on() { set({rep:[0.75, 0.75], ra:[-0.45, -0.25]}); E.react(ra, 'proud', 8); }, cam:u => at(0.1 - 0.1 * u, 1.56, -1.75 + 0.15 * u, -0.42, 1.36, 0)},
      {s:R('del4'), who:R('del_stu'), c:st, f:40, on() { set({rep:[0.7, 0.75], st:[-0.42, -0.2], ra:[-1.35, -0.55, 0.35]}); E.react(st, 'engage', 6); }, cam:u => at(-0.05, 1.45, -1.75 + 0.15 * u, -0.5, 1.24, 0)},
      ...(ja ? [{s:R('del5'), who:T('delhi.jaspal'), c:ja, f:40, on() { set({rep:[0.8, 0.8], ja:[-0.45, -0.25], st:[-1.4, -0.6, 0.35]}); E.react(ja, 'talk', 8); }, cam:u => at(0.1, 1.62, -1.85 + 0.12 * u, -0.45, 1.46, 0)}] : []),
      {s:R('del6'), who:R('rep'), c:W.rep, f:42, on() { set({rep:[0.25, 0], ra:[-0.75, -0.2, 0.1], st:[1.25, 0.25, 0.35], ja:[-1.8, -0.35, 0.5]}); hid.forEach(a => { a.c.root.visible = a.c.root.position.z > Z + 0.9; }); for (const c of [ra, st, ja]) if (c) E.react(c, 'cheer', 9); S('crowd_cheer', {vol:0.6}); }, cam:u => at(0.1, 1.6 + 1.6 * e(u), -2.8 - 3.8 * e(u), 0, 1.45 + 0.7 * e(u), 0)}];
    REEL.play(L, {ac:'#ffb45a', tick(dt, t) { W.tick(dt); if (mar && mar.on) mar.step(dt); for (const a of cast) if (!own.includes(a.c) && !(mar && mar.on && mar.col.includes(a)) && a.c.root.visible) stepActor(a, dt, 30 + t); for (const c of [ra, ja, st]) if (c && c.root.visible) animChar(c, dt, 0, 'idle'); LIFE.step(dt, DEST, null); if (Math.random() < dt * 0.8) burst(E.fw, DEST.x + rand(-50, 50), rand(44, 70), DEST.z + rand(30, 70), 130, 14, [new THREE.Color(0xff9933), new THREE.Color(0xffffff), new THREE.Color(0x138808)]); }, end() { if (mar) mar.stop(); W.remove(); scene.remove(st.root); const k = ALLCHARS.indexOf(st); if (k >= 0) ALLCHARS.splice(k, 1); hid.forEach(a => { a.c.root.visible = true; }); if (ra) ra.root.visible = true; if (ja) ja.root.visible = true; }}, done); };
  P.news = () => ({kicker:T('delhi.news.kicker'), title:T('delhi.news.title'), line:T('delhi.news.line'),
    bars:[[T('delhi.news.a'), 71, 'linear-gradient(90deg,#ff9933,#138808)', T('delhi.news.won')], [T('delhi.news.b'), 29, '#555']]});
  P.sidekick = JASPAL;   // Jaspal, for the closing broadcast (CINE.wrap)
  return P;
})());
