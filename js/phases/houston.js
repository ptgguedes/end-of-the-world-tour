'use strict';
/* =====================================================================
   FASE 2 — HOUSTON, TEXAS · Novembro 2026
   Bairro grande com casas (térreas e sobrados, tijolo ou siding), quintais
   cercados, comércio, posto, escola, shopping, caixa-d'água, highway elevada;
   a cidade continua além da área jogável até o horizonte (pradaria, poços de
   petróleo, skyline). O trânsito circula em mão única por faixa (direita),
   para nas placas de PARE, respeita pedestres e o carro da frente.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const S = [-144, -96, -48, 0, 48, 96, 144], BC = [-120, -72, -24, 24, 72, 120], LIM = 160;
  const SX = [-240, -192, ...S, 192, 240];                 // the street grid continues outside the playable area
  const HOME = new THREE.Vector3(-80, 0, -11.5);
  const BT = [['H', 'H', 'C', 'H', 'H', 'A'], ['H', 'A', 'H', 'K', 'C', 'H'], ['C', 'H', 'H', 'P', 'H', 'H'], ['H', 'H', 'M', 'M', 'H', 'C'], ['H', 'C', 'H', 'H', 'A', 'H'], ['S', 'H', 'H', 'C', 'H', 'H']];
  const MALLZ = [6, 42];                                   // the street x = 0 is interrupted by the shopping centre between these z
  const P = {
    npcRegion:'hou', // NPC models: this map's own cast first (npc_hou_<kind>_<f|m>), then the shared cast
    id:'houston', cine:true, flag:'us', music:'country', callMode:'email', need:12, touch:['talk', 'crouch', 'sprint', 'use', 'mega'], touchIcons:{use:'car'}, touchLabels:{use:'drive'},
    sky:{top:0x2a78d6, bot:0xd6e8f4, fog:0xd0e2f0, sunPos:[300, 360, -900], clouds:9, fogNear:220, fogFar:1800, hemi:0.6, sun:2.3},
    hero:{glb:'models/hero_houston.glb', female:true, skin:0xf0cdb4, eye:0x4a2e18, hair:0x2a1a10, style:'longer', top:0x121212, bottom:'dress', dressLen:0.74, shoes:0x111111, extras:['megaphone']},
  };
  const _lv = new THREE.Vector3();
  let pumps, homeEl, crowd, traffic, eCars, walkers, hwCars;

  // ------------------------------------------------------------------ instanced batches
  // small joinery: dropped beyond this distance, 1 = throws no shadow of its own
  const FINE = [['case', 95, 1], ['shut', 120, 1], ['leaf', 110, 1], ['dcase', 95, 1], ['gvent', 90, 1], ['dpipe', 80, 1], ['cboard', 90, 1], ['quoin', 90, 1], ['stack', 70, 1], ['whirly', 90], ['dish', 80], ['gdoor', 120, 1], ['plinth', 110, 1], ['ridge', 110, 1], ['hipcap', 90, 1], ['hflag', 110], ['porch', 140], ['arch', 200], ['eaves', 130, 1], ['rake', 130, 1], ['wrake', 120, 1], ['grake', 120, 1], ['pane', 260, 1]];
  function Inst() {
    const parts = {};
    return {
      add(key, geo, mat, x, y, z, sx, sy, sz, ry = 0, color) { (parts[key] = parts[key] || {geo, mat, items:[]}).items.push([x, y, z, sx, sy, sz, ry, color]); },
      build(cast = true) {
        const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), white = new THREE.Color(1, 1, 1);
        for (const k in parts) { const p = parts[k]; const tinted = p.items.some(it => it[7] !== undefined); const im = new THREE.InstancedMesh(p.geo, tinted && p.mat.userData.kit ? KIT.tint() : p.mat, p.items.length); im.userData.still = 1;
          p.items.forEach((it, i) => { e.set(0, it[6], 0); q.setFromEuler(e); m.compose(v.set(it[0], it[1], it[2]), q, s.set(it[3], it[4], it[5])); im.setMatrixAt(i, m); if (tinted) im.setColorAt(i, it[7] !== undefined ? lin(it[7]) : white); });
          const fd = FINE.find(q => k.startsWith(q[0])); if (fd) im.userData.far = fd[1]; im.frustumCulled = false; im.castShadow = cast && !(fd && fd[2]); im.receiveShadow = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; scene.add(im); }
      }
    };
  }
  // hand-made roof geometries with UVs that keep the shingle courses parallel to the eaves
  function triGeo(tris) {
    const p = [], uv = [];
    for (const t of tris) { const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...t[1]).sub(new THREE.Vector3(...t[0])), new THREE.Vector3(...t[2]).sub(new THREE.Vector3(...t[0])));
      for (const v of t) { p.push(...v); uv.push(Math.abs(n.z) >= Math.abs(n.x) ? v[0] + 0.5 : v[2] + 0.5, v[1]); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
  }
  const HIP = (() => { const r = 0.14, A = [-0.5, 0, -0.5], B = [0.5, 0, -0.5], C = [0.5, 0, 0.5], D = [-0.5, 0, 0.5], R1 = [-r, 1, 0], R2 = [r, 1, 0]; return triGeo([[D, C, R2], [D, R2, R1], [B, A, R1], [B, R1, R2], [C, B, R2], [A, D, R1]]); })();
  const GABLE = (() => { const F = [-0.5, 0, 0.5], G = [0.5, 0, 0.5], H = [0.5, 1, 0], I = [-0.5, 1, 0], J = [0.5, 0, -0.5], K = [-0.5, 0, -0.5]; return triGeo([[F, G, H], [F, H, I], [J, K, I], [J, I, H]]); })();
  const GEND = triGeo([[[0.5, 0, 0.5], [0.5, 0, -0.5], [0.5, 1, 0]], [[-0.5, 0, -0.5], [-0.5, 0, 0.5], [-0.5, 1, 0]]]);
  // boards along the sloping edges of the roofs and caps along the hips (cached; q = side)
  const slope = (key, L, a, ax, c, deep) => KIT.geo('slp' + key, b => { b.mat('paint', 0.5, 0); if (ax === 'x') b.rbox(L, deep, 0.05, 0.008, 0, 0, 0, c, 0, 0, a); else b.rbox(0.05, deep, L, 0.008, 0, 0, 0, c, a, 0, 0); return b; });
  const RAKE = q => slope('r' + q, Math.hypot(4.5, 2.3) + 0.05, q * Math.atan2(2.3, 4.5), 'z', 0xf6f4ee, 0.2), WRAKE = q => slope('w' + q, Math.hypot(2.05, 1.55), -q * Math.atan2(1.55, 2.05), 'x', 0xf6f4ee, 0.17), GRAKE = q => slope('g' + q, Math.hypot(2.25, 1.15), -q * Math.atan2(1.15, 2.25), 'x', 0xf6f4ee, 0.16);
  const HIPCAP = (a, c) => KIT.geo('hpc' + a + c, b => { const A = [a * 1.89, -1.0, c * 2.225], B = [-a * 1.89, 1.0, -c * 2.225], n = 16; b.mat('stone', 0.95, 0); KIT.seed(4); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, q = new THREE.Color(0xffffff).multiplyScalar(0.76 + KIT.rnd() * 0.16).getHex(), m = new THREE.Matrix4().lookAt(new THREE.Vector3(...A), new THREE.Vector3(...B), new THREE.Vector3(0, 1, 0)).setPosition(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t + 0.035, A[2] + (B[2] - A[2]) * t); b.raw(KIT.chamfer(0.24, 0.022, Math.hypot(3.78, 2, 4.45) / n + 0.03, 0.004), q, m); } return b; });
  const CHIMTOP = b => { b.mat('stone', 0.9, 0); b.rbox(1.02, 0.1, 1.02, 0.02, 0, 0, 0, 0x8a4a38); b.rbox(1.12, 0.12, 1.12, 0.025, 0, 0.11, 0, 0xa8a296); b.turn([[0.17, 0.16], [0.18, 0.2], [0.15, 0.24], [0.14, 0.52], [0.17, 0.55], [0.17, 0.59], [0.13, 0.59], [0.12, 0.3]], 20, 0xa85a3a); b.mat('metal', 0.45, 0.7); for (let k = 0; k < 4; k++) b.line([Math.cos(k * 1.57) * 0.13, 0.58, Math.sin(k * 1.57) * 0.13], [Math.cos(k * 1.57) * 0.13, 0.72, Math.sin(k * 1.57) * 0.13], 0.01, 0x3a3c3e, 5); b.rbox(0.4, 0.025, 0.4, 0.008, 0, 0.73, 0, 0x3a3c3e); return b; };
  const GLP = (nx, ny) => ARCH.glass({nx, ny, fw:0.03, depth:0.05, frame:0xf4f2ea});
  const LOW = (() => { const g = new THREE.SphereGeometry(1, 14, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * (KIT.noise(x * 2.4 + 9, y * 2.4, z * 2.4) - 0.5) + 0.1 * (KIT.noise(x * 6, y * 6, z * 6 + 5) - 0.5); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; })();
  // a living plant when its model is there, else the plain clump: width w, height h
  const green = (I, code, x, y, z, w, h, R = 0, col) => { const A = typeof VM !== 'undefined' && VM.get(code); if (A) { const s = w / (A.w || 1); I.add('vm' + code, A.geo, A.mat, x, y, z, s, h, s, R); return true; } return false; };
  const OCT = new THREE.CircleGeometry(0.42, 8, Math.PI / 8);

  // ------------------------------------------------------------------ high-resolution procedural materials
  const TX = {};
  const tex = (k, w, h, draw) => TX[k] || (TX[k] = canvasTex(w, h, draw));
  const brickHQ = () => tex('brick', 512, 512, (g, w, h) => { // running-bond face brick: mottled clay, recessed mortar, sand-faced speckle
    g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.14, 1);
    for (let r = 0; r < 21; r++) for (let c = -1; c < 9; c++) { const x = c * 64 + (r % 2) * 32, y = r * 24.4;
      g.fillStyle = `hsl(${rand(6, 22)},${rand(32, 58)}%,${rand(30, 47)}%)`; g.fillRect(x + 2, y + 2, 60, 20.4);
      const gr = g.createLinearGradient(0, y, 0, y + 24); gr.addColorStop(0, 'rgba(255,255,255,.14)'); gr.addColorStop(0.25, 'rgba(255,255,255,0)'); gr.addColorStop(0.8, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.25)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, 60, 20.4);
      for (let k = 0; k < 16; k++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,.16)' : 'rgba(255,230,200,.12)'; g.fillRect(x + 2 + rand(0, 58), y + 2 + rand(0, 18), rand(1, 3), rand(1, 2)); }
      if (Math.random() < 0.08) { g.fillStyle = 'rgba(40,20,10,.25)'; g.fillRect(x + 2, y + 2, 60, 20.4); } }
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 10; i++) g.fillRect(rand(0, w), 0, rand(2, 8), h); });
  const sidingHQ = () => tex('siding', 256, 256, (g, w, h) => { // painted lap siding: board highlight, drip shadow, faint grain and butt joints
    for (let y = 0; y < h; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.85, '#e4e4e0'); gr.addColorStop(1, '#bdbdb8'); g.fillStyle = gr; g.fillRect(0, y, w, 16);
      g.fillStyle = 'rgba(0,0,0,.30)'; g.fillRect(0, y + 14, w, 2); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(120,110,90,.06)'; g.fillRect(rand(0, w), y + rand(2, 12), rand(30, 120), 1); }
      g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(rand(0, w), y, 1, 14); } });
  const shingleHQ = () => tex('shingle', 512, 512, (g, w, h) => { // architectural asphalt shingles: staggered tabs, granules, shadow lines
    g.fillStyle = '#c4c4c4'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) for (let x = -((y / 32) % 2) * 22; x < w; x += rand(36, 58)) { const tw = rand(30, 56);
      g.fillStyle = `hsl(30,${rand(0, 6)}%,${rand(62, 86)}%)`; g.fillRect(x + 1, y, tw - 2, 30);
      for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${rand(0.05, 0.18)})`; g.fillRect(x + rand(1, tw - 2), y + rand(0, 28), 1.5, 1.5); }
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - 1, y, 2, 30); }
    for (let y = 28; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,.38)'; g.fillRect(0, y, w, 4); } });
  const fenceHQ = () => tex('fence', 256, 128, (g, w, h) => { // cedar privacy fence: vertical pickets with dog-ear tops and two rails
    g.fillStyle = '#7a5a3a'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = `hsl(28,${rand(30, 42)}%,${rand(36, 48)}%)`; g.fillRect(x + 1, 6, 14, h - 6); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 14, 6, 2, h - 6);
      for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(60,40,20,.25)'; g.fillRect(x + rand(2, 13), 6 + rand(0, h), 1, rand(10, 40)); } g.clearRect(x, 0, 2, 4); }
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 26, w, 6); g.fillRect(0, 96, w, 6); });
  const doorHQ = () => tex('door', 64, 128, (g, w, h) => { // six-panel entry door with brass knob and kick plate
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
    for (const [x, y, pw, ph] of [[8, 8, 20, 26], [36, 8, 20, 26], [8, 42, 20, 34], [36, 42, 20, 34], [8, 84, 20, 32], [36, 84, 20, 32]]) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y, pw, ph); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(x + 2, y + 2, pw - 4, ph - 4); g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(x + 4, y + 4, pw - 8, ph - 8); }
    g.fillStyle = '#c8a040'; g.beginPath(); g.arc(52, 70, 3, 0, 7); g.fill(); g.fillStyle = 'rgba(200,160,64,.6)'; g.fillRect(4, 118, 56, 8); });
  const storeHQ = (name) => tex('store' + name, 256, 128, (g, w, h) => { // storefront: aluminium frame, display window with goods, glass door, OPEN sign
    g.fillStyle = '#3a3e44'; g.fillRect(0, 0, w, h);
    const gl = g.createLinearGradient(0, 0, 0, h); gl.addColorStop(0, '#a8bccb'); gl.addColorStop(0.5, '#5d7180'); gl.addColorStop(1, '#2c3640'); g.fillStyle = gl; g.fillRect(6, 6, 170, 116); g.fillRect(186, 6, 64, 116);
    for (let r = 0; r < 3; r++) { g.fillStyle = 'rgba(255,240,210,.35)'; g.fillRect(12, 40 + r * 26, 158, 3); for (let k = 0; k < 14; k++) { g.fillStyle = pick(['#c8203a', '#f2c400', '#2a7a4a', '#f4f0e6', '#1d5fb0', '#e06010']); g.fillRect(14 + k * 11, 26 + r * 26, 8, 13); } }
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(20, 122); g.lineTo(70, 6); g.lineTo(92, 6); g.lineTo(42, 122); g.fill();
    g.fillStyle = '#9aa0a8'; g.fillRect(176, 0, 10, h); g.fillRect(215, 6, 3, 116); g.fillStyle = '#c8a040'; g.fillRect(208, 64, 4, 12);
    g.fillStyle = '#d6001c'; g.fillRect(120, 12, 44, 14); g.fillStyle = '#fff'; g.font = 'bold 11px sans-serif'; g.fillText('OPEN', 128, 23); });
  const aptHQ = () => tex('apt', 512, 512, (g, w, h) => { // garden apartments: tan brick, white-framed windows, balcony doors with railings
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.drawImage(brickHQ().image, x * 128, y * 128, 128, 128);
    g.fillStyle = 'rgba(230,200,160,.35)'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { const x = 22 + c * 128, y = 24 + r * 128, bal = c === 1 || c === 2;
      g.fillStyle = '#f2efe6'; g.fillRect(x - 5, y - 5, 86, bal ? 104 : 82); g.drawImage(getTex('window').image, x, y, 76, bal ? 94 : 72);
      if (bal) { g.fillStyle = '#2a2a2a'; g.fillRect(x - 12, y + 62, 100, 4); for (let k = 0; k < 100; k += 8) g.fillRect(x - 12 + k, y + 62, 2, 36); g.fillRect(x - 12, y + 96, 100, 4); }
      else { g.fillStyle = '#e8e2d4'; g.fillRect(x - 8, y + 74, 92, 7); } }
    for (let r = 1; r < 4; r++) { g.fillStyle = 'rgba(240,235,225,.9)'; g.fillRect(0, r * 128 - 6, w, 6); } });
  const officeHQ = () => tex('office', 256, 512, (g, w, h) => { // curtain wall: sky reflection, mullions, spandrels, some lit offices
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9fc0d8'); gr.addColorStop(0.6, '#4f6f88'); gr.addColorStop(1, '#2a3a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) { for (let x = 0; x < w; x += 32) { g.fillStyle = Math.random() < 0.18 ? 'rgba(255,236,190,.45)' : `rgba(255,255,255,${rand(0, 0.12)})`; g.fillRect(x + 2, y + 2, 28, 20); }
      g.fillStyle = '#2b3138'; g.fillRect(0, y + 22, w, 10); }
    g.fillStyle = '#1e2328'; for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h); });
  const edgeHouseHQ = () => tex('edge', 512, 256, (g, w, h) => { // simplified house front for the far blocks: siding, shuttered windows, door, garage
    g.drawImage(sidingHQ().image, 0, 0, 256, 256); g.drawImage(sidingHQ().image, 256, 0, 256, 256);
    for (const x of [40, 170]) { g.fillStyle = '#ffffff'; g.fillRect(x - 6, 86, 82, 86); g.drawImage(getTex('window').image, x, 92, 70, 74); g.fillStyle = '#2a3a2a'; g.fillRect(x - 26, 88, 18, 82); g.fillRect(x + 78, 88, 18, 82); }
    g.drawImage(doorHQ().image, 290, 96, 48, 104); g.fillStyle = '#e8e8e2'; g.fillRect(360, 96, 140, 112); for (let r = 0; r < 4; r++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(360, 96 + r * 28, 140, 2); }
    g.fillStyle = '#8a8a86'; g.fillRect(0, 238, w, 18); });
  const glassTex = () => tex('glass', 128, 256, (g, w, h) => { g.fillStyle = '#4d6f8f'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = 0; x < w; x += 16) { g.fillStyle = `rgba(${rand(150, 220)},${rand(190, 230)},255,${rand(0.15, 0.5)})`; g.fillRect(x + 1, y + 1, 14, 14); } });
  const roadTex = (k) => TX['road' + k] || (TX['road' + k] = SURFX.road({kind:'concrete', horiz:k === 'h', lanes:k === 'x' ? [] : [0.25, 0.75], edge:k !== 'x', lines:k === 'x' ? [] : [0.488, 0.512].map(c => ({c, w:0.009, col:[226, 178, 52]}))}));   // concrete paving panels (Houston streets) + double yellow centre line

  let inst, far, flat, M;
  // ------------------------------------------------------------------ Houston houses: ranch or two-storey, brick or siding, hip or gable roof
  function house(cx, cz, face, col, roofCol, I = inst, collide = true) {
    const lite = I === far; // houses outside the playable area: same look, lighter foliage
    if (!lite) (P._homes = P._homes || []).push([cx, cz, face > 0 ? 1 : -1]);
    const R = face > 0 ? 0 : Math.PI, f = face > 0 ? 1 : -1;
    const at = (lx, lz) => [cx + lx * f, cz + lz * f];
    let [x, z] = at(0, 0);
    const brick = col !== 0xffffff && Math.random() < 0.5, two = Math.random() < 0.3, H = two ? 5.8 : 3.2, gable = Math.random() < 0.45;
    const wall = brick ? (two ? M.brick2 : M.brick) : (two ? M.siding2 : M.siding), wk = (brick ? 'B' : 'S') + (two ? 2 : 1), wcol = brick ? pick([0xffffff, 0xf4e8dc, 0xe8dcd4, 0xfff4e8]) : col;
    const K = KIT.mat(), HM = HOMES, k2 = (key, geo, lx, y, lz, ry = 0, sx = 1, sy = 1, sz = 1, c) => { const [px, pz] = at(lx, lz); I.add(key, geo, K, px, y, pz, sx, sy, sz, R + ry, c); };
    const frost = brick ? 0 : 1, stucco = !brick && Math.random() < 0.3 && !lite, wst = stucco ? 2 : frost, tile = stucco && Math.random() < 0.7, wmat = stucco ? M.stuccoW : wall, wkk = stucco ? 'T' + (two ? 2 : 1) : wk, wc2 = stucco ? pick([0xf0e4cc, 0xe8d4b4, 0xf4ece0, 0xe6dcc8]) : wcol, rc = tile ? 0xb8704e : roofCol;
    const pv = lite ? pick([0, 0, 1]) : stucco ? 3 : brick ? pick([0, 1, 1]) : pick([0, 2, 2]), wing = !lite && pv !== 2 && Math.random() < 0.62, WZ = wing ? 1.35 : 0;
    I.add('body' + wkk, CG.box, wmat, x, H / 2, z, 9.5, H, 8, R, wc2); k2('plinth', HM.plinth(), 0, 0, 0); k2('eaves', HM.eaves(), 0, H + 0.1, 0);
    if (gable) { I.add('gable', GABLE, M.roof, x, H + 0.12, z, 10.7, 2.3, 9.0, R, rc); I.add('gend' + wkk, GEND, wmat, x, H + 0.12, z, 9.5, 2.3, 9.0, R, wc2); k2('ridgeG', HM.ridge(10.7), 0, H + 2.43, 0, 0, 1, 1, 1, rc); for (const s of [-1, 1]) { k2('gvent', HM.gableVent(), s * 4.77, H + 1.15, 0, s * Math.PI / 2, 0.8, 0.8, 1); for (const q of [-1, 1]) { const [px, pz] = at(s * 5.36, q * 2.25); I.add('rake' + q, RAKE(q), K, px, H + 1.24, pz, 1, 1, 1, R); } } }
    else { I.add('hip', HIP, M.roof, x, H + 0.12, z, 10.5, 2.0, 8.9, R, rc); k2('ridgeH', HM.ridge(3), 0, H + 2.13, 0, 0, 1, 1, 1, rc); for (const a of [-1, 1]) for (const b of [-1, 1]) { const [px, pz] = at(a * 3.36, b * 2.225); I.add('hipcap' + a + '_' + b, HIPCAP(a, b), K, px, H + 1.14, pz, 1, 1, 1, R, rc); } }
    for (const s of [-1, 1]) for (const q of [-1, 1]) if (!lite || s * q > 0) k2('dpipe' + (two ? 2 : 1), HM.downpipe(two ? 5.8 : 3.2), s * 4.5, 0, q * 4.0, q > 0 ? 0 : Math.PI);
    if (!lite) { if (wst === 1) for (const s of [-1, 1]) { k2('cboard' + H, HM.cornerBoard(H - 0.3), s * 4.75, 0.3, s > 0 ? 4.0 : 4.0, s > 0 ? 0 : -Math.PI / 2); } else if (brick && two) for (const s of [-1, 1]) k2('quoin' + H, HM.quoins(5.4), s * 4.75, 0.32, 4.0, s > 0 ? 0 : -Math.PI / 2); if (two) { const [px, pz] = at(0, 0); I.add('belt', CG.box, M.white, px, 3.02, pz, 9.66, 0.2, 8.16, R); }
      k2('whirly', HM.whirly(), pick([-2, 2]), H + (gable ? 1.65 : 1.35), -1.6); k2('stack', HM.stack(), rand(-1, 1), H + (gable ? 1.35 : 1.1), -2.2); k2('stack', HM.stack(), 2.6, H + (gable ? 1.1 : 0.75), -2.8); if (Math.random() < 0.35) k2('dish', HM.dish(), 3.4, H + (gable ? 0.95 : 0.65), 2.9); }
    if (Math.random() < 0.4) { [x, z] = at(-3.2, -1.5); I.add('chim', CG.box, M.brick, x, H + 1.3, z, 0.9, 2.8, 0.9, R, 0xf0e8e0); I.add('chimt', KIT.geo('chimtop', CHIMTOP), K, x, H + 2.72, z, 1, 1, 1, R); }
    // the entrance: porch, case, leaf in the owner's colour, panes beside and over it
    const dv = pv === 2 || pv === 3 ? 0 : two || Math.random() < 0.5 ? 1 : 0, dcol = pick([0x7a2c1c, 0x1d2f4a, 0x2a4a2a, 0x8a1c1c, 0xe8e6dc, 0x2a2c2e, 0x4a6a78, 0xc8982a]), GL1 = GLP(1, 1), GL2 = GLP(2, 2), GL3 = GLP(1, 3);
    const pane = (key, m, lx, y, lz, w, h, ry = 0) => { const [px, pz] = at(lx, lz); I.add('pane' + key, CG.box, m, px, y, pz, w, h, 0.02, R + ry); };
    k2('leaf' + dv, HM.leaf(dv), 0, 0.27, 4.03, 0, 1, 1, 1, dcol); k2('dcase' + dv, HM.doorcase(dv), 0, 0.24, 4.0); pane('t', GLP(3, 1), 0, 0.24 + 2.34, 4.025, dv ? 1.86 : 1.02, 0.34); if (dv) for (const s of [-1, 1]) pane('s', GL3, s * 0.73, 0.24 + 1.26, 4.025, 0.32, 1.66);
    if (pv === 0 || pv === 2) { k2('porch' + pv, HM.porch(pv), 0, 0, 4.0, 0, 1, 1, 1); if (pv === 2) k2('porchroof', HM.porchRoof(), 0, 0, 4.0, 0, 1, 1, 1, rc); } else { k2('porch' + pv, HM.porch(pv), 0, 0, 4.0); const [px, pz] = at(0, 4.0); I.add('arch' + pv + wkk[0], pv === 1 ? HM.arch(0) : HM.arch(1), K, px, 0, pz, 1, two ? 1 : pv === 3 ? 0.9 : 0.86, 1, R, brick ? 0xf2e6d4 : wc2); k2('archr' + pv, pv === 1 ? HM.archRoof(0) : HM.archRoof(1), 0, 0, 4.0, 0, 1, two ? 1 : pv === 3 ? 0.9 : 0.86, 1, pv === 1 ? rc : undefined); }
    if (!lite && Math.random() < 0.16) k2('hflag', HM.flagHouse(), pv === 2 ? 3.0 : -1.42, 2.0, pv === 2 ? 6.0 : 5.7);
    [x, z] = at(0, 7.2); I.add('walk', CG.box, M.walk, x, 0.03, z, 1.4, 0.02, 1.8, R);
    // a gabled wing in front of the left half breaks the box
    if (wing) { const wH = two ? 5.8 : 3.2; [x, z] = at(-2.95, 4 + WZ / 2); I.add('wing' + wkk, CG.box, stucco ? M.stuccoW : brick ? M.brickW : M.sidingW, x, wH / 2, z, 3.5, wH, WZ, R, wc2); [x, z] = at(-2.95, 4 + WZ / 2 - 1.1); I.add('wgable', GABLE, M.roof, x, wH + 0.12, z, 4.3 - 0.0, 1.55, 4.1, R + Math.PI / 2, rc); [x, z] = at(-2.95, 4 + WZ / 2 - 0.02); I.add('wgend' + wkk[0], GEND, stucco ? M.stuccoW : brick ? M.brickW : M.sidingW, x, wH + 0.12, z, WZ + 0.02, 1.4, 3.6, R + Math.PI / 2, wc2); k2('ridgeW', HM.ridge(3.4), -2.95, wH + 1.68, 3.2, Math.PI / 2, 1, 1, 1, rc); k2('gvent', HM.gableVent(), -2.95, wH + 0.72, 4 + WZ + 0.02, 0, 0.72, 0.72, 1); for (const q of [-1, 1]) { const [px, pz] = at(-2.95 + q * 1.03, 4 + WZ + 0.32); I.add('wrake' + q, WRAKE(q), K, px, wH + 0.86, pz, 1, 1, 1, R); } { const [px, pz] = at(-2.95, 4 + WZ / 2); I.add('wplinth', CG.box, M.conc, px, 0.16, pz, 3.6, 0.32, WZ + 0.1, R); } if (wst === 1) for (const s of [-1, 1]) k2('cboard' + H, HM.cornerBoard(H - 0.3), -2.95 + s * 1.75, 0.3, 4 + WZ, s > 0 ? 0 : -Math.PI / 2); }
    const scol = pick([0x1d2a1d, 0x1d2a3a, 0x2a2a2a, 0x5a1c1c, 0x3a5a6a, 0xe8e6de]), shut = Math.random() < 0.75;
    const window_ = (lx, wy, lz, w, h, ry = 0, sh = shut) => { k2('case' + [w, h, wst], HM.casing(w, h, wst), lx, wy, lz, ry); pane('w', GL2, lx + Math.sin(ry) * 0.012, wy, lz + Math.cos(ry) * 0.012, w, h, ry); if (sh) for (const s of [-1, 1]) k2('shut' + h, HM.shutter(+(h + 0.12).toFixed(2)), lx + s * (w / 2 + 0.31) * Math.cos(ry), wy, lz - s * (w / 2 + 0.31) * Math.sin(ry), ry, 1, 1, 1, scol); };
    for (const wy of two ? [1.78, 4.4] : [1.78]) { if (wy > 3) window_(0, wy + (pv === 0 ? 0.42 : 0.1), 4.0, 1.0, pv === 0 ? 0.95 : 1.2, 0, false); for (const s of [-1, 1]) { if (s < 0 && wing) { for (const e of [-1, 0, 1]) window_(-2.95 + e * 0.98, wy, 4 + WZ, 0.76, 1.45, 0, false); continue; } if (pv === 2 && wy < 3) { window_(s * 2.35, wy, 4.0, 1.5, 1.35, 0, shut); continue; } window_(s * 2.95, wy, 4.0, 1.5, 1.35); } }
    for (const s of [-1, 1]) for (const wy of two ? [1.78, 4.4] : [1.78]) for (const lz of lite ? [-2] : [-2.2, 1.6]) if (!(s > 0 && lz > 0 && wy < 3)) window_(s * 4.75, wy, lz, 1.2, 1.2, s * Math.PI / 2, false);
    if (!lite) { for (const lx of [-3, 0.2, 3]) window_(lx, 1.78, -4.0, 1.2, 1.2, Math.PI, false); if (two) for (const lx of [-3, 0, 3]) window_(lx, 4.4, -4.0, 1.2, 1.2, Math.PI, false); }
    // attached garage, driveway down to the kerb, mailbox, wheelie bins, AC unit
    [x, z] = at(5.6, 2); I.add('gar' + wkk[0], CG.box, stucco ? M.stuccoW : brick ? M.brick : M.siding, x, 1.3, z, 3.9, 2.6, 4, R, wc2);
    k2('gdoor', HM.garage(), 5.75, 0.02, 4.0, 0, 0.98, 0.98, 1);
    [x, z] = at(5.7, 1.9); I.add('ggable', GABLE, M.roof, x, 2.68, z, 4.9, 1.15, 4.5, R + Math.PI / 2, rc); I.add('ggend' + wkk[0], GEND, stucco ? M.stuccoW : brick ? M.brickW : M.sidingW, x, 2.62, z + 0.1 * f, 4.02, 1.02, 3.9, R + Math.PI / 2, wc2); k2('ridgeGa', HM.ridge(4.7), 5.7, 3.84, 1.9, Math.PI / 2, 1, 1, 1, rc); k2('gvent', HM.gableVent(), 5.7, 3.12, 4.02, 0, 0.55, 0.55, 1); for (const q of [-1, 1]) { const [px, pz] = at(5.7 + q * 1.13, 4.36); I.add('grake' + q, GRAKE(q), K, px, 3.2, pz, 1, 1, 1, R); }
    
    [x, z] = at(5.6, 7.1); I.add('drive', CG.box, M.drive, x, 0.03, z, 3.2, 0.02, 6.2, R);
    const [mbx, mbz] = at(3.6, 7.4), mbc = pick([0x1e1e1e, 0x1e1e1e, 0x2a3a5a, 0x5a1e1e]); I.add('mbox' + mbc, PROP.mailbox(mbc), PROP.mat(), mbx, 0, mbz, 1, 1, 1, R);
    const [bnx, bnz] = at(7.7, 6.6); for (const k of [-0.35, 0.35]) { const [ox, oz] = [Math.cos(R) * k * 1.9, -Math.sin(R) * k * 1.9]; I.add(k < 0 ? 'binG' : 'binB', k < 0 ? PROP.wheelieBin(0x2a5a2a, 0x24502a) : PROP.wheelieBin(0x22406e, 0x1d3a66), PROP.mat(), bnx + ox, 0, bnz + oz, 1, 1, 1, R + rand(-0.15, 0.15)); }
    const [acx, acz] = at(-5.25, -1); I.add('ac', PROP.acUnit(), PROP.mat(), acx, 0, acz, 1, 1, 1, R - Math.PI / 2);
    [x, z] = at(0, 1); I.add('lawn', CG.box, M.lawn, x, 0.015, z, 16, 0.02, 14, R);
    for (const s of [-2.9, 2.9]) { const bz = s < 0 ? WZ : 0; if (pv === 2) continue; [x, z] = at(s, 4.6 + bz); if (lite) I.add('mulch', CG.box, M.mulch, x, 0.06, z, 2.4, 0.12, 0.8, R); else { I.add('bedk', OBJ.bed(2.4, 0.8, brick ? 0x9a5a42 : 0xb0a898), KIT.mat(), x, 0, z, 1, 1, 1, R); for (let k = -1; k <= 1; k++) { [x, z] = at(s + k * 0.72, 4.52 + bz); if (!green(I, 'B5', x, 0.1, z, rand(0.72, 0.86), rand(0.55, 0.75), rand(0, 6))) I.add('hedge', LOW, M.leaf, x, 0.2, z, 0.34, 0.2, 0.3, R, 0x88a878); }
        for (let k = 0; k < 4; k++) { [x, z] = at(s - 0.9 + k * 0.6, 4.86 + bz); const fc = pick([0xe84a7a, 0xf2c400, 0xffffff, 0xc84ae8, 0xff7a2a]); I.add('fl' + fc, OBJ.flowerClump(fc, k % 3), KIT.mat(), x, 0.1, z, 1, 1, 1, rand(0, 6)); } } }
    // live oak (or a pink crape myrtle): short trunk, wide low crown
    const [tx, tz] = at(-5.5, 5.5), myrtle = Math.random() < 0.3;
    const vk = myrtle ? 'A14' : 'A13', VA = typeof VM !== 'undefined' && VM.get(vk);   // the Tripo live oak / crape myrtle when they loaded
    if (VA) { const H = myrtle ? rand(4, 5) : rand(5, 6), sw = H * rand(0.92, 1.08); I.add('vm' + vk, VA.geo, VA.mat, tx, 0, tz, sw, H, sw, Math.random() * 6.283); } else {
    I.add('trunk', CG.trunk, M.bark, tx, 1.3, tz, myrtle ? 0.2 : 0.38, 2.6, myrtle ? 0.2 : 0.38);
    (myrtle ? [[0, 3.2, 0, 1.6], [0.8, 2.9, 0.4, 1.1], [-0.7, 3.0, -0.4, 1.2]] : [[0, 3.6, 0, 2.6], [1.8, 3.2, 0.8, 1.9], [-1.7, 3.3, -0.6, 2.0], [0.6, 3.1, -1.8, 1.7], [-0.8, 3.0, 1.7, 1.7], [0.2, 4.4, 0.2, 1.8]])
      .forEach(([a, b, c, s]) => I.add('crown', lite ? LOW : CG.blob, M.leaf, tx + a, b, tz + c, s * 1.15, s * 0.7, s * 1.15, 0, myrtle ? pick([0xf0a0c0, 0xe890b8, 0xf8b8d0]) : pick([0xa8c890, 0x98b880, 0xb8d8a0]))); }
    for (let k = -7.5; k <= -3; k += 1.5) { [x, z] = at(k, 7.6); if (lite || !green(I, k % 3 ? 'B5' : 'B3', x, 0, z, rand(1.25, 1.45), rand(0.9, 1.05), rand(0, 6))) I.add('hedge', LOW, M.leaf, x, 0.45, z, 0.8, 0.5, 0.45, R, 0x88a878); }
    if (collide) {
      E.box(cx - 4.8, cx + 4.8, cz - 4.1, cz + 4.1, 7); E.circle(tx, tz, myrtle ? 0.3 : 0.5); E.circle(mbx, mbz, 0.2, 1.3); E.circle(bnx, bnz, 0.75, 1.0); E.circle(acx, acz, 0.6, 0.9);
      { const [px2, pz2] = at(0, 4.95), pw = pv === 2 ? 3.15 : 1.6; E.box(px2 - pw, px2 + pw, pz2 - 0.95, pz2 + 0.95, 0.24); if (wing) { const [wx, wz] = at(-2.95, 4 + WZ / 2); E.box(wx - 1.8, wx + 1.8, wz - WZ / 2, wz + WZ / 2, 7); } }
      { const [gx, gz] = at(5.6, 2); E.box(gx - 1.7, gx + 1.7, gz - 2.1, gz + 2.1, 2.7); }
    }
    return {carSpot:at(5.6, 6.4), R};
  }
  // backyard privacy fences of a block of four houses + trampolines, grills, sheds
  function backyards(cx, cz, I = inst, collide = true) {
    I.add('fenceL', CG.box, M.fence, cx, 0.9, cz, 31.6, 1.8, 0.1, 0);
    for (const s of [-1, 1]) I.add('fenceS', CG.box, M.fenceS, cx, 0.9, cz + s * 2.05, 0.1, 1.8, 4.1, 0);
    if (collide) { E.box(cx - 15.8, cx + 15.8, cz - 0.1, cz + 0.1, 1.8); E.box(cx - 0.1, cx + 0.1, cz - 4.1, cz + 4.1, 1.8); }
    for (const [ox, oz] of [[-8, -2], [8, -2], [-8, 2], [8, 2]]) { const r = Math.random(), x = cx + ox + rand(-3, 3), z = cz + oz;
      if (r < 0.3) { I.add('tramp', OBJ.trampoline(), KIT.mat(), x, 0, z, 1, 1, 1, rand(0, 1)); if (collide) E.circle(x, z, 1.6, 0.85); }
      else if (r < 0.55) { const uc = pick([0x1d5fb0, 0xc81e2a, 0x2a7a4a, 0xe8dcc0]); I.add('grill', PROP.grill(), PROP.mat(), x, 0, z, 1, 1, 1, rand(-0.4, 0.4) + (oz < 0 ? Math.PI : 0)); I.add('patio' + uc, PROP.patio(uc), PROP.mat(), x + 2.2, 0, z, 1, 1, 1, rand(0, 1.5)); if (collide) { E.circle(x, z, 0.45, 1); E.circle(x + 2.2, z, 1.15, 0.75); } }
      else if (r < 0.7) { const sc = pick([0xd8d0b8, 0xa8b8a0, 0xc8b0a0]); I.add('shed' + sc, OBJ.shed(sc), KIT.mat(), x, 0, z, 1, 1, 1, oz < 0 ? Math.PI : 0); if (collide) E.box(x - 1.1, x + 1.1, z - 0.9, z + 0.9, 2.2); }
    }
  }

  // ------------------------------------------------------------------ commercial strip + gas station, shopping centre, apartments, park, school
  // static props go into one group that is baked into instanced batches (shared unit geometries + cached materials = few draw calls)
  let SB;
  const UPLANE = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), SIGNG = new THREE.PlaneGeometry(5.6, 1.1);
  function bx(w, h, d, x, y, z, mat, o = {}) { const m = mesh(CG.box, mat, SB, x, y, z); m.scale.set(w, h, d); m.castShadow = !!o.cast; if (o.collide) E.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, y + h / 2); return m; }
  function pl(x0, x1, z0, z1, mat, y = 0) { const m = mesh(UPLANE, mat, SB, (x0 + x1) / 2, y, (z0 + z1) / 2); m.scale.set(x1 - x0, 1, z1 - z0); m.castShadow = false; return m; }
  const SM = {}, storeMat = (n) => SM['s' + n] || (SM['s' + n] = stdMat({map:storeHQ(n), roughness:0.15, metalness:0.2}));
  let signN = 0; const shopSign = (n) => { const v = signN++ % 2; return SM['g' + n + v] || (SM['g' + n + v] = (() => { const bg = ['#a8131f', '#1d4f9f', '#e0a800', '#1d6f3a', '#5a2a8a'][[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % 5];
    const t = BRAND.tex(n, {city:'houston', seed:v, w:640, h:116, bg}); return stdMat({map:t, emissive:0xffffff, emissiveIntensity:0.22, emissiveMap:t, roughness:0.45}); })()); };
  // the gas station's price pylon: brand band with the pump pictogram, then LED prices
  const priceSign = () => canvasTex(256, 140, (g, w, h) => { SIGNART.panel(g, w, h, '#c81e2a'); SIGNART.badge(g, 'fuel', 30, 26, 19, '#ffffff'); SIGNART.text(g, 'GAS · FOOD', w / 2 + 22, 27, w - 80, 28, {color:'#fff'});
    for (const [k, [lb, pr]] of [['REGULAR', '3.19'], ['PREMIUM', '3.79']].entries()) { const y = 56 + k * 40; SIGNART.rr(g, 8, y, w - 16, 34, 4); g.fillStyle = '#0c0c0e'; g.fill(); g.fillStyle = '#f4f4f0'; g.font = '700 13px Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(lb, 16, y + 17);
      SIGNART.text(g, '$' + pr, w - 66, y + 18, 100, 30, {color:'#ff4a2a', glow:'#ff3a1a', font:'"Courier New", monospace', weight:700}); g.fillStyle = '#ff4a2a'; g.font = '700 11px Arial'; g.fillText('9', w - 16, y + 10); g.fillText('⁄10', w - 18, y + 22); } });
  // the interstate guide sign: green, white border, the I-610 shield, the destination and its arrow
  const guideSign = () => canvasTex(640, 192, (g, w, h) => { SIGNART.panel(g, w, h, '#14653a', {grain:true}); SIGNART.rr(g, 7, 7, w - 14, h - 14, 14); g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.stroke();
    const sx = 92, sy = h / 2, sr = 60; g.beginPath(); g.moveTo(sx - sr, sy - sr * 0.75); g.quadraticCurveTo(sx - sr * 0.5, sy - sr * 1.05, sx, sy - sr * 0.8); g.quadraticCurveTo(sx + sr * 0.5, sy - sr * 1.05, sx + sr, sy - sr * 0.75); g.quadraticCurveTo(sx + sr * 1.05, sy + sr * 0.4, sx, sy + sr); g.quadraticCurveTo(sx - sr * 1.05, sy + sr * 0.4, sx - sr, sy - sr * 0.75); g.closePath(); g.fillStyle = '#ffffff'; g.fill();
    g.save(); g.clip(); g.fillStyle = '#c8102e'; g.fillRect(sx - sr, sy - sr, sr * 2, sr * 0.48); g.fillStyle = '#1d3f8a'; g.fillRect(sx - sr, sy - sr * 0.46, sr * 2, sr * 2); g.restore(); g.fillStyle = '#fff'; g.font = '700 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('INTERSTATE', sx, sy - sr * 0.68);
    SIGNART.text(g, '610', sx, sy + 8, sr * 1.5, 52, {color:'#ffffff', font:'Arial, sans-serif', weight:700, shadow:false}); SIGNART.text(g, 'LOOP', 380, 62, 360, 52, {color:'#ffffff', font:'Arial, sans-serif', weight:700, shadow:false}); SIGNART.text(g, 'Downtown', 360, 132, 300, 50, {color:'#ffffff', font:'Arial, sans-serif', weight:600, shadow:false});
    g.save(); g.translate(568, 132); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-34, -8); g.lineTo(6, -8); g.lineTo(6, -24); g.lineTo(34, 0); g.lineTo(6, 24); g.lineTo(6, 8); g.lineTo(-34, 8); g.fill(); g.restore(); });
  const SHOPS = ['DONUTS', 'TACOS', 'BBQ', 'COMICS', 'GUITARS', 'HARDWARE', 'PHARMACY', 'LAUNDRY', 'SKATE SHOP', 'DINER', 'BOOTS', 'COFFEE', 'NAILS', 'PIZZA', 'GROCERY', 'PHO', 'KOLACHES', 'BOOKS'];
  const CARCOL = [0x8a1c1c, 0xeeeeee, 0x222222, 0x2b4a8a, 0x8a8a8a, 0x3a5a3a, 0xc8b8a0, 0x6a2a6a];
  function mall(cx, cz) {
    bx(32, 6, 8.2, cx, 3, cz - 10.9, M.stucco, {cast:true}); E.box(cx - 16, cx + 16, cz - 15, cz - 5, 6);   // the shops' back rooms; their fronts are set back under the fascia
    bx(32, 2.4, 1.85, cx, 4.8, cz - 5.875, M.stucco, {cast:true});
    for (let k = 0; k <= 5; k++) { const px = k === 0 ? cx - 15.6 : k === 5 ? cx + 15.6 : cx - 16 + k * 6.4; bx(0.8, 3.6, 1.9, px, 1.8, cz - 5.85, M.stucco, {cast:true}); bx(0.86, 0.45, 0.06, px, 0.225, cz - 4.88, fzM().tile); bx(0.86, 0.08, 0.06, px, 3.55, cz - 4.88, fzM().stone); }
    bx(33, 0.6, 11, cx, 6.3, cz - 10, M.stucco); roofKit(cx, 6.6, cz - 10.2, 33, 10.6, cx > 0 ? 1 : -1, {par:M.stucco}); bx(33, 1.4, 0.4, cx, 6.2, cz - 4.8, toon(0xc8a878));
    for (let i = 0; i < 5; i++) {
      const x = cx - 12.8 + i * 6.4, name = SHOPS[((Math.abs(cx * 3 + cz) / 8 | 0) + i) % SHOPS.length];
      shopFront(x, cz, name, i);
    }
    pl(cx - 16, cx + 16, cz - 5, cz + 16, M.lot, 0.03);
    for (let i = 0; i < 8; i++) pl(cx - 15 + i * 4, cx - 14.8 + i * 4, cz + 2, cz + 8, MB(0xeeeeee), 0.04, false);
    for (let i = 0; i < 5; i++) if (Math.random() < 0.8) { const v = makeVehicle(pick(['sedan', 'suv', 'pickup']), pick(CARCOL), {lod:1}); const x = cx - 13 + i * 6.4; v.g.position.set(x, 0, cz + 5); v.g.rotation.y = Math.PI * (i % 2); bake(v.g); E.box(x - 1.2, x + 1.2, cz + 2.4, cz + 7.6, 2); }
    // gas station: canopy with lights, two pump islands, price sign
    const can = toon(0xf2f2f2), red = toon(0xc81e2a), gx = cx + 10.5, gz = cz + 12.5;
    bx(9, 0.5, 6.4, gx, 4.7, gz, can, {cast:true}); bx(9.1, 0.35, 6.5, gx, 4.45, gz, red);
    for (const [px, pz] of [[-3.8, -2.6], [3.8, -2.6], [-3.8, 2.6], [3.8, 2.6]]) { mesh(CG.cyl, can, SB, gx + px, 2.2, gz + pz).scale.set(0.18, 4.4, 0.18); E.circle(gx + px, gz + pz, 0.25); }
    for (const px of [-1.8, 1.8]) { bx(1.2, 0.2, 3.4, gx + px, 0.1, gz, M.conc, {collide:false}); const pm = new THREE.Mesh(PROP.pump(0xc81e2a), PROP.mat()); pm.position.set(gx + px, 0.2, gz); pm.castShadow = true; SB.add(pm); E.box(gx + px - 0.6, gx + px + 0.6, gz - 1.7, gz + 1.7, 2); }
    const pole = mesh(CG.cyl, toon(0x777777, {metalness:0.6}), SB, cx + 15.4, 4, cz + 15.4); pole.scale.set(0.15, 8, 0.15); E.circle(cx + 15.4, cz + 15.4, 0.2);
    const big = new THREE.Mesh(new THREE.PlaneGeometry(4, 2.2), (() => { const t = priceSign(); return stdMat({map:t, side:THREE.DoubleSide, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.25}); })()); big.position.set(cx + 15.4, 8.5, cz + 15.4); scene.add(big);
    for (const lx of [-14, -1]) { inst.add('lpole', CG.cyl, toon(0x6a6a6a, {metalness:0.6}), cx + lx, 3.5, cz + 14, 0.08, 7, 0.08); inst.add('lhead', CG.box, toon(0x3a3a3a), cx + lx, 7, cz + 14, 0.5, 0.15, 1.2); E.circle(cx + lx, cz + 14, 0.15); }
  }
  function foodTruck(x, z, rot) {   // box-body taco truck: painted panels, cab with glass and mirrors, grille and lights, serving hatch with counter and striped awning, roof gear, wheels with hubs
    const g = new THREE.Group();
    const paint = texMat(tex('ftBody', 256, 256, (c, w, h) => { c.fillStyle = '#f2f1ea'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, 0.05, 2);
      c.fillStyle = '#2a8a3a'; c.fillRect(0, h * 0.72, w, h * 0.2); c.fillStyle = '#c81e2a'; c.fillRect(0, h * 0.7, w, h * 0.022); c.fillStyle = '#f2c400'; c.fillRect(0, h * 0.92, w, h * 0.022);
      c.fillStyle = 'rgba(0,0,0,.16)'; for (const sx of [0.34, 0.68]) c.fillRect(w * sx, 0, 2, h * 0.7);
      const gr = c.createLinearGradient(0, h * 0.85, 0, h); gr.addColorStop(0, 'rgba(60,45,30,0)'); gr.addColorStop(1, 'rgba(60,45,30,.35)'); c.fillStyle = gr; c.fillRect(0, h * 0.85, w, h * 0.15); }), 1, 1, {roughness:0.45, metalness:0.15});
    const cab = toon(0xf2f1ea, {roughness:0.4, metalness:0.15}), glass = toon(0x16222c, {roughness:0.08, metalness:0.5}), dark = toon(0x1c1c1e, {roughness:0.8}), steel = toon(0xb9bcc0, {roughness:0.3, metalness:0.7}), rub = toon(0x151515, {roughness:0.95});
    const bxm = (m, sx, sy, sz, px, py, pz) => { const o = mesh(CG.box, m, g, px, py, pz); o.scale.set(sx, sy, sz); return o; };
    bxm(dark, 2.0, 0.3, 6.9, 0, 0.55, 0.45);                                   // chassis
    bxm(paint, 2.3, 2.3, 4.2, 0, 1.9, -0.5);                                   // cargo box
    bxm(cab, 2.25, 1.55, 1.5, 0, 1.52, 2.25);                                  // cab
    bxm(cab, 2.15, 0.85, 0.85, 0, 1.18, 3.4);                                  // hood
    bxm(cab, 2.1, 0.08, 1.2, 0, 2.33, 2.2); bxm(cab, 2.32, 0.05, 4.22, 0, 3.05, -0.5);   // white roof caps                                    // cab roof lip
    const ws = bxm(glass, 1.95, 0.75, 0.05, 0, 1.95, 3.02); ws.rotation.x = -0.22; // windscreen
    for (const s of [-1, 1]) {
      bxm(glass, 0.04, 0.62, 1.0, s * 1.13, 1.95, 2.25); bxm(dark, 0.05, 0.05, 1.1, s * 1.14, 1.6, 2.25);   // side windows
      bxm(dark, 0.18, 0.28, 0.05, s * 1.35, 1.9, 2.95); bxm(dark, 0.06, 0.06, 0.28, s * 1.25, 1.85, 2.9);    // mirrors
      bxm(toon(0xfff2c0, {emissive:0xffe9a0, emissiveIntensity:0.5}), 0.38, 0.2, 0.06, s * 0.78, 1.3, 3.84);  // headlights
      bxm(toon(0xc01818, {emissive:0x801010, emissiveIntensity:0.5}), 0.3, 0.22, 0.05, s * 1.0, 1.2, -2.62);  // tail lights
      bxm(toon(0xf0a020), 0.12, 0.1, 0.05, s * 0.55, 0.95, 3.84);                                              // indicators
    }
    bxm(dark, 1.3, 0.42, 0.06, 0, 1.05, 3.84); for (let i = 0; i < 3; i++) bxm(steel, 1.2, 0.04, 0.05, 0, 0.93 + i * 0.12, 3.88); // grille
    bxm(steel, 2.35, 0.22, 0.22, 0, 0.55, 3.92); bxm(steel, 2.35, 0.22, 0.2, 0, 0.55, -2.68);                        // bumpers
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.25), stdMat({map:textTex(['TXA 4821'], {w:128, h:64, bg:'#f4f4f0', color:'#1a3a8a'})})); plate.position.set(0, 0.95, -2.72); plate.rotation.y = Math.PI; g.add(plate);
    bxm(dark, 0.04, 2.1, 0.03, 0, 1.9, -2.62); bxm(steel, 0.08, 0.3, 0.06, 0.25, 1.9, -2.64);                       // rear door seam + handle
    // serving side (+x): hatch, counter, awning, signs
    bxm(glass, 0.05, 0.95, 2.0, 1.16, 2.0, -0.5); bxm(steel, 0.06, 0.06, 2.1, 1.17, 1.5, -0.5); bxm(steel, 0.06, 1.05, 0.06, 1.17, 2.0, -1.55); bxm(steel, 0.06, 1.05, 0.06, 1.17, 2.0, 0.55);
    bxm(steel, 0.45, 0.06, 2.2, 1.38, 1.45, -0.5); for (const pz of [-1.4, 0.4]) bxm(steel, 0.05, 0.3, 0.05, 1.58, 1.28, pz);   // counter shelf
    const awn = new THREE.Mesh(CG.box, texMat(tex('ftAwn', 128, 128, (c, w, h) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#f4f4f0' : '#c81e2a'; c.fillRect(i * w / 8, 0, w / 8, h); } noiseOverlay(c, w, h, 0.05, 2); }), 1, 1, {roughness:0.8}));
    awn.position.set(1.7, 2.9, -0.5); awn.scale.set(1.0, 0.05, 2.7); awn.rotation.z = -0.3; awn.rotation.order = 'ZYX'; awn.castShadow = true; g.add(awn);
    for (const pz of [-1.8, 0.8]) bxm(steel, 0.04, 0.04, 0.04, 2.1, 2.7, pz);
    for (const sd of [1, -1]) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(sd > 0 ? 3.2 : 3.8, sd > 0 ? 0.55 : 1.4), stdMat({map:textTex(sd > 0 ? ['TACOS · TEX-MEX 24/7'] : ['TACOS', 'TEX-MEX · 24/7'], {w:512, h:sd > 0 ? 70 : 150, bg:'#2a8a3a', color:'#fff'})})); sg.position.set(sd * 1.17, sd > 0 ? 2.72 : 2.1, -0.5); sg.rotation.y = sd * Math.PI / 2; g.add(sg); }
    const menu = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), stdMat({map:textTex(['MENU', 'Tacos', 'Burrito', 'Nachos'], {w:140, h:180, bg:'#1a1a1a', color:'#ffd27a'})})); menu.position.set(1.17, 1.9, 1.1); menu.rotation.y = Math.PI / 2; g.add(menu);
    // roof gear
    bxm(steel, 0.9, 0.28, 1.3, 0, 3.17, 0.5); bxm(steel, 0.5, 0.18, 0.6, 0.3, 3.12, -1.7); bxm(dark, 0.14, 0.4, 0.14, -0.6, 3.2, -1.9);
    // wheels: tyre, steel rim, hub cap, plus a dark arch above each
    for (const [wx, wz] of [[-1.05, 2.7], [1.05, 2.7], [-1.05, -1.55], [1.05, -1.55]]) { const sg = wx < 0 ? -1 : 1;
      const w = mesh(CG.cyl, rub, g, wx, 0.48, wz); w.scale.set(0.48, 0.32, 0.48); w.rotation.z = Math.PI / 2;
      const r = mesh(CG.cyl, steel, g, wx + sg * 0.1, 0.48, wz); r.scale.set(0.3, 0.2, 0.3); r.rotation.z = Math.PI / 2;
      const hb = mesh(CG.cyl, dark, g, wx + sg * 0.2, 0.48, wz); hb.scale.set(0.12, 0.06, 0.12); hb.rotation.z = Math.PI / 2;
      bxm(dark, 0.3, 0.12, 1.15, wx + sg * 0.06, 0.98, wz); }
    g.position.set(x, 0, z); g.rotation.y = rot; bake(g); E.obb(x, z, 2.4, 6.2, rot, 3);
  }
  // ------------------------------------------------------------------ the Sunbelt Mall's entrance: a glazed atrium (curtain wall, skylight, a mezzanine with a glass balustrade,
  // an escalator, lit shop fronts inside, hanging banners), a stone portal with a cantilevered glass canopy on tie rods, a revolving door between two sliding doors,
  // and on top the sign: a navy panel with gold trim, the sun-and-belt logo rising over its edge, halo-lit channel letters
  const FZA = [];   // things that move (the revolving door)
  function mallEntrance(cx, cz) {
    const Mz = fzM(), zf = cz + 11.2, zb = cz + 8.2, alu = Mz.alu, A = (k, mat, x, y, z, sx, sy, sz, I = inst, ry = 0, c) => I.add('me' + k, CG.box, mat, x, y, z, sx, sy, sz, ry, c);
    const navy = stdMat({color:0x163a66, roughness:0.4, metalness:0.2}), gold = stdMat({color:0xe6bc50, roughness:0.3, metalness:0.4, emissive:0x5a400c}), stone = toon(0xe2dccf, {roughness:0.6});
    // atrium inside: polished floor, lit shop fronts on two levels, the mezzanine with its glass balustrade, an escalator, pendant banners
    pl(cx - 9, cx + 9, zb, zf, texMat(tex('atriumFloor', 128, 128, (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#c8c0b0'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 32, w, 2); for (let k = 0; k < 4; k++) g.fillRect(k * 32, 0, 2, h); g.fillStyle = 'rgba(160,130,80,.5)'; g.beginPath(); g.arc(64, 64, 22, 0, 7); g.fill(); }), 6, 1.5, {roughness:0.15, metalness:0.1}), 0.025);
    A('back', toon(0xe8e2d6, {roughness:0.7}), cx, 7.5, zb + 0.02, 18, 15, 0.04);
    const glow = (x, y, w, h, c) => { A('shopGlow' + c, toon(c, {emissive:c, emissiveIntensity:0.55}), x, y, zb + 0.06, w, h, 0.02, flat); A('shopFr', alu, x, y + h / 2 + 0.05, zb + 0.08, w + 0.1, 0.1, 0.06); };
    [[-6, 0xf4e0c0], [-1.5, 0xd8e8f4], [3.5, 0xf4d0d8], [7, 0xe0f0d8]].forEach(([x, c], k) => { glow(cx + x, 1.6, 3.2, 3.0, c); glow(cx + x - 0.4, 7.2, 3.0, 2.6, [0xd8e8f4, 0xf4e0c0, 0xe0f0d8, 0xf4d0d8][k]); });
    A('mezz', toon(0xf2f0ea, {roughness:0.5}), cx, 5.6, (zb + zb + 1.9) / 2, 18, 0.3, 1.9); A('mezzEdge', alu, cx, 5.6, zb + 1.92, 18, 0.32, 0.04);
    A('bal', Mz.glass, cx, 6.3, zb + 1.88, 18, 1.0, 0.02, flat); A('balRail', Mz.steel, cx, 6.83, zb + 1.88, 18, 0.05, 0.06);
    for (let x = -8; x <= 8; x += 2) A('downL', Mz.lampOn, cx + x, 5.44, zb + 1.2, 0.25, 0.01, 0.25, flat);
    { const L = 10.4, ang = Math.atan2(5.6, 9.2), ex = mesh(CG.box, toon(0xb8bcc2, {metalness:0.6, roughness:0.35}), SB, cx - 3.9, 2.8, zb + 0.8); ex.scale.set(L, 0.5, 1.0); ex.rotation.z = ang;   // escalator truss, steps, glass sides, black handrails
      const st = mesh(CG.box, stdMat({map:tex('escSteps', 32, 64, (g, w, h) => { for (let y = 0; y < h; y += 8) { g.fillStyle = '#3a3c40'; g.fillRect(0, y, w, 6); g.fillStyle = '#f2c400'; g.fillRect(0, y + 6, w, 2); } }), roughness:0.5}), SB, cx - 3.9 - 0.13 * Math.sin(ang), 2.8 + 0.27 * Math.cos(ang), zb + 0.8); st.scale.set(L, 0.03, 0.8); st.rotation.z = ang;
      for (const sd of [-1, 1]) { const g2 = mesh(CG.box, Mz.glass, SB, cx - 3.9, 3.35, zb + 0.8 + sd * 0.45); g2.scale.set(L, 0.9, 0.02); g2.rotation.z = ang; const hr = mesh(CG.box, toon(0x111214), SB, cx - 3.9 - 0.45 * Math.sin(ang), 3.8 + 0.0, zb + 0.8 + sd * 0.45); hr.scale.set(L, 0.06, 0.08); hr.rotation.z = ang; } }
    const banner = stdMat({map:tex('mallBanner', 64, 192, (g, w, h) => { g.fillStyle = '#0f2a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2b830'; g.beginPath(); g.arc(32, 52, 18, 0, 7); g.fill(); for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillRect(32 + Math.cos(a) * 24 - 2, 52 + Math.sin(a) * 24 - 2, 4, 4); }
      g.strokeStyle = '#f4ead0'; g.lineWidth = 3; g.beginPath(); g.ellipse(32, 54, 28, 8, -0.3, 0, 7); g.stroke(); g.fillStyle = '#f4ead0'; g.font = 'bold 14px Oswald, Impact, sans-serif'; g.textAlign = 'center'; g.fillText('SUMMER', 32, 120); g.fillText('SALE', 32, 138); g.font = '9px Arial'; g.fillText('UP TO 50%', 32, 160); }), roughness:0.8, side:THREE.DoubleSide});
    for (const x of [-6.5, 6.5]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 4.2), banner); b.position.set(cx + x, 11.4, zf - 0.6); SB.add(b); A('banRod', Mz.steel, cx + x, 13.55, zf - 0.6, 1.5, 0.04, 0.04); }
    for (let k = 0; k < 3; k++) { const p = mesh(CG.cyl, Mz.lampOn, SB, cx - 4 + k * 4, 13.6, zf - 1.5); p.scale.set(0.35, 0.05, 0.35); A('pendC', Mz.steel, cx - 4 + k * 4, 14.3, zf - 1.5, 0.01, 1.4, 0.01); }
    // curtain wall: front, sides and skylight, with the mullion grid
    A('cw', Mz.glass, cx, 9.5, zf, 18, 11, 0.02, flat); A('cw', Mz.glass, cx - 9, 7.5, (zb + zf) / 2 + 0.9, 0.02, 15, 1.2, flat); A('cw', Mz.glass, cx + 9, 7.5, (zb + zf) / 2 + 0.9, 0.02, 15, 1.2, flat); A('cw', Mz.glass, cx, 15, (zb + zf) / 2, 18, 0.02, 3.0, flat);
    for (let x = -9; x <= 9.01; x += 1.5) A('mull', alu, cx + x, x > -4.6 && x < 4.6 ? 9.5 : 7.5, zf + 0.04, Math.abs(x) > 8.9 ? 0.16 : 0.08, x > -4.6 && x < 4.6 ? 11 : 15, 0.16);
    for (let y = 5.5; y <= 15.01; y += 1.5) A('mull', alu, cx, y, zf + 0.05, 18, 0.07, 0.14);
    for (const y of [1.5, 3, 4.5]) for (const s of [-1, 1]) A('mull', alu, cx + s * 6.75, y, zf + 0.05, 4.5, 0.07, 0.14);
    for (const [x0g, x1g, y0g, y1g] of [[-9, -4.55, 0, 4], [4.55, 9, 0, 4], [-4.55, -3.8, 0, 2.4], [3.8, 4.55, 0, 2.4], [-2.2, -1.35, 0, 2.4], [1.35, 2.2, 0, 2.4], [-4.55, 4.55, 2.9, 4.0]]) A('cw', Mz.glass, cx + (x0g + x1g) / 2, (y0g + y1g) / 2, zf, x1g - x0g, y1g - y0g, 0.02, flat);
    for (let x = -9; x <= 9.01; x += 1.5) A('mull', alu, cx + x, 7.5, (zb + zf) / 2, 0.06, 0.06, 3.0, inst);
    for (const s of [-1, 1]) for (let y = 1.5; y <= 15; y += 1.5) A('mull', alu, cx + s * 9, y, zf - 0.6, 0.12, 0.07, 1.2);
    A('mull', alu, cx, 15.08, (zb + zf) / 2, 18.3, 0.16, 3.2);
    // stone portal, cantilevered glass canopy on tie rods, lights underneath
    for (const s of [-1, 1]) { A('portal', stone, cx + s * 5.0, 2.6, zf + 0.5, 0.9, 5.2, 1.0); A('portalB', toon(0x6a645a), cx + s * 5.0, 0.2, zf + 0.5, 0.96, 0.4, 1.06); }
    A('portal', stone, cx, 4.85, zf + 0.5, 10.9, 0.7, 1.0); A('portalG', gold, cx, 4.55, zf + 1.01, 10.9, 0.05, 0.02);
    A('canopy', Mz.glass, cx, 5.28, zf + 2.0, 12, 0.06, 3.0, flat); A('canopyE', navy, cx, 5.24, zf + 3.5, 12.2, 0.32, 0.12); for (const s of [-1, 1]) A('canopyE', navy, cx + s * 6.05, 5.24, zf + 2.0, 0.12, 0.32, 3.0);
    for (let k = 0; k < 5; k++) A('canopyB', navy, cx - 4.8 + k * 2.4, 5.2, zf + 2.0, 0.1, 0.2, 3.0);
    for (const s of [-1, 1]) for (const xo of [1.5, 4.5]) { const p0 = new THREE.Vector3(cx + s * xo, 5.35, zf + 3.4), p1 = new THREE.Vector3(cx + s * xo, 9.0, zf + 0.05), r = mesh(CG.cyl, Mz.steel, SB, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); r.scale.set(0.03, p0.distanceTo(p1), 0.03); r.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()); }
    for (let k = 0; k < 6; k++) A('canopyL', Mz.lampOn, cx - 5 + k * 2, 5.07, zf + 2.2, 0.3, 0.01, 0.3, flat);
    // revolving door (turns slowly) between two pairs of sliding doors with their sensors; transoms above
    { const g = new THREE.Group(), R = 1.25, H = 2.4; g.position.set(cx, 0, zf);
      const ring = (y, h) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.06, R + 0.06, h, 32), alu); m.position.y = y; g.add(m); }; ring(H + 0.15, 0.3); ring(0.02, 0.04);
      for (const s of [0, Math.PI]) { const cw = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 24, 1, true, s + Math.PI * 0.2, Math.PI * 0.6), Mz.glass); cw.position.y = H / 2; g.add(cw); }
      const wings = new THREE.Group(); wings.position.y = H / 2; g.add(wings); mesh(CG.cyl, Mz.steel, wings, 0, 0, 0).scale.set(0.05, H, 0.05);
      for (let k = 0; k < 4; k++) { const wg = new THREE.Group(); wg.rotation.y = k * Math.PI / 2 + Math.PI / 4; wings.add(wg); const gl = new THREE.Mesh(CG.box, Mz.glass); gl.scale.set(R - 0.08, H - 0.1, 0.012); gl.position.x = R / 2; wg.add(gl);
        for (const [px, py, sx, sy] of [[R - 0.06, 0, 0.05, H - 0.04], [R / 2, H / 2 - 0.04, R, 0.05], [R / 2, -H / 2 + 0.06, R, 0.1], [R / 2, 0, R - 0.1, 0.03]]) { const fr = mesh(CG.box, alu, wg, px, py, 0); fr.scale.set(sx, sy, 0.04); } }
      scene.add(g); FZA.push({o:wings, spin:0.45}); E.circle(cx, zf, 1.3); }
    for (const s of [-1, 1]) { const dx = cx + s * 3.0;   // sliding doors: two leaves each, frames, sensor, a sticker
      for (const sd of [-1, 1]) { A('slideG', Mz.glass, dx + sd * 0.42, 1.2, zf + 0.04, 0.8, 2.3, 0.012, flat); for (const [px, py, w, h] of [[dx + sd * 0.42 - 0.38, 1.2, 0.05, 2.3], [dx + sd * 0.42 + 0.38, 1.2, 0.05, 2.3], [dx + sd * 0.42, 0.08, 0.8, 0.12], [dx + sd * 0.42, 2.33, 0.8, 0.05]]) A('slideF', alu, px, py, zf + 0.05, w, h, 0.05); }
      A('slideHead', alu, dx, 2.5, zf + 0.06, 1.9, 0.2, 0.18); A('sensor', toon(0x1a1a1a), dx, 2.66, zf + 0.12, 0.3, 0.08, 0.08); A('sensorL', Mz.lampOn, dx + 0.1, 2.66, zf + 0.165, 0.03, 0.03, 0.005, flat);
      const st = new THREE.Mesh(FZ.autoG || (FZ.autoG = new THREE.PlaneGeometry(0.5, 0.12)), FZ.autoM || (FZ.autoM = stdMat({map:textTex('AUTOMATIC DOOR', {w:200, h:48, bg:'#ffffff', color:'#1a1a1a'}), transparent:true, opacity:0.9}))); st.position.set(dx, 1.45, zf + 0.055); SB.add(st);
      for (const xo of [-1.6, 1.6]) A('mull', alu, cx + s * 3.0 + xo * (s > 0 ? 1 : 1), 2.4, zf + 0.05, 0.1, 4.8, 0.16); }
    A('mull', alu, cx, 4.2, zf + 0.05, 9.2, 0.12, 0.16);
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.4).rotateX(-Math.PI / 2), stdMat({map:textTex('SUNBELT MALL', {w:512, h:84, bg:'#22262c', color:'#8a8f96'}), roughness:0.95})); mat.position.set(cx, 0.035, zf + 0.75); SB.add(mat);
    for (const s of [-1, 1]) { bx(1.6, 0.7, 1.6, cx + s * 7.4, 0.35, zf + 1.2, stone, {cast:true, collide:true}); bx(1.4, 0.05, 1.4, cx + s * 7.4, 0.71, zf + 1.2, toon(0x3a2a1a)); palm(cx + s * 7.4, zf + 1.2, 4.2); }
    // ---- the sign: navy panel with gold trim and uplights, the sun-and-belt logo rising over its edge, halo-lit channel letters
    const sy0 = 15.25, SW = 22, SHH = 3.8, sz = zf - 0.15, syc = sy0 + SHH / 2;
    A('signP', navy, cx, syc, sz, SW, SHH, 0.5); for (const [y, h] of [[sy0 + 0.04, 0.08], [sy0 + SHH - 0.04, 0.08]]) A('signT', gold, cx, y, sz + 0.26, SW + 0.1, h, 0.04); for (const s of [-1, 1]) A('signT', gold, cx + s * (SW / 2 + 0.03), syc, sz + 0.26, 0.08, SHH, 0.04);
    for (let k = 0; k < 7; k++) { const x = cx - 9 + k * 3; A('upl', toon(0x1a1a1a), x, sy0 - 0.12, sz + 0.55, 0.16, 0.12, 0.2); A('uplL', Mz.lampOn, x, sy0 - 0.05, sz + 0.55, 0.1, 0.01, 0.12, flat); }
    const word = (txt, font, w, h, x, y, faceC, sideC, layers, step, PW) => {   // letters cut out of a texture, stacked in layers: the front glows, the returns behind it are dark bronze; a soft halo on the panel
      const mk = (blur) => tex('word' + txt + blur, w, h, (g) => { g.clearRect(0, 0, w, h); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; if (blur) { g.filter = 'blur(10px)'; g.fillStyle = '#ffd890'; } else g.fillStyle = '#fff'; g.fillText(txt, w / 2, h / 2 + 4); });
      const pw = w / h * (h / 100) * 0.01 * 100, geo = new THREE.PlaneGeometry(PW, PW * h / w);
      const face = new THREE.MeshStandardMaterial({map:mk(0), color:lin(faceC), emissive:lin(faceC), emissiveIntensity:0.55, alphaTest:0.5, transparent:false, roughness:0.35, metalness:0.3}), side = new THREE.MeshStandardMaterial({map:mk(0), color:lin(sideC), alphaTest:0.5, roughness:0.5, metalness:0.6});
      const halo = new THREE.MeshBasicMaterial({map:mk(1), transparent:true, opacity:0.75, depthWrite:false, blending:THREE.AdditiveBlending});
      const hm = new THREE.Mesh(geo, halo); hm.scale.setScalar(1.08); hm.position.set(x, y, sz + 0.255); scene.add(hm);
      for (let k = 0; k < layers; k++) { const m = new THREE.Mesh(geo, k === layers - 1 ? face : side); m.position.set(x, y, sz + 0.27 + k * step); SB.add(m); } };
    word('SUNBELT', 'bold 172px Oswald, Impact, "Arial Black", sans-serif', 1024, 200, cx + 2.6, syc + 0.42, 0xffe2a0, 0x5a4020, 14, 0.014, 15.5);
    word('MALL  ·  HOUSTON', 'bold 70px Georgia, serif', 1024, 100, cx + 2.6, syc - 1.28, 0xf4ead0, 0x5a4020, 8, 0.01, 9.5);
    for (const s of [-1, 1]) A('rule', gold, cx + 2.6 + s * 5.4, syc - 1.28, sz + 0.3, 2.6, 0.05, 0.04);
    { const lx = cx - 7.6, ly = sy0 + SHH - 0.35, lz = sz + 0.45;   // logo: a gilt sun with rays, rising over the panel, girdled by a navy-and-gold belt with its buckle
      const sunM = stdMat({map:tex('sunFace', 128, 128, (g, w, h) => { const gr = g.createRadialGradient(54, 50, 6, 64, 64, 64); gr.addColorStop(0, '#fff2c0'); gr.addColorStop(0.5, '#f6c040'); gr.addColorStop(1, '#d88a10'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), emissive:0xf0a020, emissiveIntensity:0.45, roughness:0.3, metalness:0.4});
      const disc = mesh(gd('cylZ', () => new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2)), sunM, SB, lx, ly, lz); disc.scale.set(1.25, 1.25, 0.22);
      const ray = gd('ray', () => { const s = new THREE.Shape(); s.moveTo(-0.16, 0); s.lineTo(0.16, 0); s.lineTo(0, 0.75); s.lineTo(-0.16, 0); const g = new THREE.ExtrudeGeometry(s, {depth:0.1, bevelEnabled:false}); g.translate(0, 1.38, -0.05); return g; });
      for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2, r = mesh(ray, gold, SB, lx, ly, lz - 0.05); r.rotation.z = a; r.scale.setScalar(k % 2 ? 0.75 : 1); }
      const belt = mesh(new THREE.TorusGeometry(1.75, 0.14, 10, 48), navy, SB, lx, ly - 0.15, lz + 0.05); belt.scale.set(1, 0.32, 1); belt.rotation.z = -0.22;
      const rim = mesh(new THREE.TorusGeometry(1.75, 0.05, 6, 48), gold, SB, lx, ly - 0.15, lz + 0.05); rim.scale.set(1.02, 0.33, 1.02); rim.rotation.z = -0.22;
      A('buckle', gold, lx + 0.25, ly - 0.72, lz + 0.42, 0.5, 0.38, 0.08, inst, -0.22); A('buckleH', navy, lx + 0.25, ly - 0.72, lz + 0.47, 0.3, 0.2, 0.04, inst, -0.22); }
    E.box(cx - 9, cx + 9, zb, zf + 0.1, 15);
  }
  // ------------------------------------------------------------------ front-load dumpsters behind the mall's sides: a sloped steel body (painted, scuffed, rusty at the seams,
  // grimy at the bottom), channel ribs, a rolled top rim, fork pockets, two black plastic lids on hinges (one ajar, bags showing), casters, the hauler's label
  function dumpster(x, z, ry, col, recycle) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const body = gd('dumpBody', () => { const s = new THREE.Shape(); s.moveTo(0, 0.18); s.lineTo(1.04, 0.18); s.lineTo(1.36, 0.62); s.lineTo(1.36, 1.32); s.lineTo(0, 1.32); s.lineTo(0, 0.18);
      const ge = new THREE.ExtrudeGeometry(s, {depth:2.2, bevelEnabled:true, bevelThickness:0.015, bevelSize:0.015, bevelSegments:1}); ge.translate(0, 0, -1.1); ge.rotateY(-Math.PI / 2);
      const uv = ge.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6); return ge; });
    const tx = tex('dumpPaint', 256, 256, (c, w, h) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, 0.06, 2);
      const gr = c.createLinearGradient(0, h, 0, h * 0.55); gr.addColorStop(0, 'rgba(60,48,32,.55)'); gr.addColorStop(1, 'rgba(60,48,32,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 26; i++) { c.fillStyle = `rgba(${rand(110, 150)},${rand(55, 75)},${rand(20, 35)},${rand(0.25, 0.6)})`; const xx = rand(0, w), yy = rand(0, h * 0.4); c.fillRect(xx, yy, rand(1, 3), rand(10, 60)); }   // rust streaks
      for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(230,230,225,${rand(0.2, 0.5)})`; c.lineWidth = 1; c.beginPath(); const xx = rand(0, w), yy = rand(0, h); c.moveTo(xx, yy); c.lineTo(xx + rand(-20, 20), yy + rand(-4, 4)); c.stroke(); }   // scratches
      for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(rand(0, w), rand(0, h), rand(8, 22), rand(5, 12), rand(0, 3), 0, 7); c.fill(); } });   // dents
    const paint = FZ['dump' + col] || (FZ['dump' + col] = stdMat({map:tx, color:col, roughness:0.55, metalness:0.35})), steel = FZ.dumpSteel || (FZ.dumpSteel = toon(0x3a3c40, {metalness:0.6, roughness:0.5}));
    const plastic = FZ.dumpLid || (FZ.dumpLid = toon(0x1c1d20, {roughness:0.65})), rub = toon(0x151515, {roughness:0.9});
    const add = (geo, m, px, py, pz, sx, sy, sz, rx = 0, parent = g) => { const o = mesh(geo, m, parent, px, py, pz); o.scale.set(sx, sy, sz); o.rotation.x = rx; return o; };
    add(body, paint, 0, 0, 0, 1, 1, 1);
    for (const a of [-0.82, -0.28, 0.28, 0.82]) { add(CG.box, paint, a, 0.98, 1.395, 0.07, 0.7, 0.05); add(CG.box, paint, a, 0.41, 1.215, 0.07, 0.56, 0.05, Math.atan2(0.32, 0.44)); }   // channel ribs, upright and on the slope
    add(CG.box, paint, 0, 1.31, 1.39, 2.26, 0.07, 0.09); add(CG.box, paint, 0, 1.31, 0.0, 2.26, 0.07, 0.07);   // rolled rim
    for (const s of [-1, 1]) { add(CG.box, paint, s * 1.12, 0.98, 0.7, 0.06, 0.07, 1.36); add(CG.box, paint, s * 1.12, 0.55, 0.6, 0.06, 0.07, 1.1);   // end stiffeners
      add(CG.box, steel, s * 1.15, 0.9, 0.7, 0.1, 0.22, 1.05); add(CG.box, rub, s * 1.201, 0.9, 0.7, 0.004, 0.15, 0.98); }   // fork pockets
    for (const [sa, open] of [[-0.56, false], [0.56, true]]) {   // lids on hinge pins at the back; one ajar
      const hp = new THREE.Group(); hp.position.set(sa, 1.36, 0.0); hp.rotation.x = open ? -0.32 : 0; g.add(hp);
      add(CG.box, plastic, 0, 0.03, 0.72, 1.08, 0.06, 1.46, 0, hp); add(CG.box, plastic, 0, 0.07, 0.72, 0.9, 0.04, 1.2, 0, hp); for (const r of [-0.3, 0.3]) add(CG.box, plastic, r, 0.1, 0.72, 0.06, 0.03, 1.1, 0, hp);
      add(CG.box, plastic, 0, 0.0, 1.47, 0.5, 0.05, 0.05, 0, hp);   // grab handle on the front lip
      for (const e of [-0.4, 0.4]) add(CG.cyl, steel, sa + e, 1.36, -0.02, 0.03, 0.12, 0.03).rotation.z = Math.PI / 2;
      if (open) { add(CG.box, toon(0x111214, {roughness:0.9}), sa, 1.336, 0.7, 1.06, 0.01, 1.3); for (const [bx2, bz2, c] of [[sa - 0.2, 0.55, 0x161616], [sa + 0.22, 0.85, 0x1e2a1e]]) { add(CG.sph, toon(c, {roughness:0.35}), bx2, 1.36, bz2, 0.3, 0.16, 0.28); add(CG.cone, toon(c, {roughness:0.35}), bx2 + 0.05, 1.5, bz2, 0.06, 0.12, 0.06); } } }
    for (const a of [-0.95, 0.95]) for (const d of [0.12, 0.98]) { add(CG.box, steel, a, 0.15, d, 0.12, 0.06, 0.12); const wh = add(CG.cyl, rub, a, 0.08, d, 0.07, 0.06, 0.07); wh.rotation.z = Math.PI / 2; }   // casters
    const lab = new THREE.Mesh(FZ.dumpLabG || (FZ.dumpLabG = new THREE.PlaneGeometry(0.48, 0.42)), stdMat({map:textTex(recycle ? ['RECYCLE', 'CARDBOARD', 'ONLY'] : ['SPACE CITY', 'WASTE', 'TRASH ONLY'], {w:144, h:126, bg:recycle ? '#f4f4ee' : '#f2c400', color:recycle ? '#1d6a3a' : '#1a1a1a', size:22}), roughness:0.6}));
    lab.position.set(0, 1.0, 1.425); g.add(lab);
    const ph = new THREE.Mesh(FZ.dumpPhG || (FZ.dumpPhG = new THREE.PlaneGeometry(0.46, 0.09)), FZ.dumpPhM || (FZ.dumpPhM = stdMat({map:textTex('713-555-0142', {w:160, h:32, bg:'#ffffff', color:'#1a1a1a'}), roughness:0.6}))); ph.position.set(-0.55, 1.18, 1.425); g.add(ph);
    bake(g);
    const st = new THREE.Mesh(FZ.stainG || (FZ.stainG = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2)), FZ.stainM || (FZ.stainM = new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.22, depthWrite:false})));
    st.position.set(x + Math.sin(ry) * 0.9, 0.035, z + Math.cos(ry) * 0.9); st.scale.set(1.3, 1, 0.8); st.rotation.y = ry; scene.add(st);
    const c0 = Math.cos(ry), s0 = Math.sin(ry), pts = [[-1.15, -0.02], [1.15, -0.02], [-1.15, 1.42], [1.15, 1.42]].map(([a, d]) => [x + a * c0 + d * s0, z - a * s0 + d * c0]);
    E.box(Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1])), 1.5);
  }
  function shoppingCenter(cx, cz) {
    const wallM = texMat(tex('mallwall', 256, 256, (g, w, h) => { g.fillStyle = '#d8ccb8'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.08, 1); for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x, 0, 2, h); } for (let y = 0; y < h; y += 64) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, w, 2); } }), 12, 2, {roughness:0.7});
    bx(76, 12, 24.2, cx, 6, cz - 3.9, wallM, {cast:true}); E.box(cx - 38, cx + 38, cz - 16, cz + 10, 12);   // the mall's body; its front is a 1.8 m skin with the shop windows cut through it
    { const SH = Shell(stdMat({map:TX.mallwall, roughness:0.7}), 6.3), F = Face(cx, cz + 10, 0, 3.1), ops = [];
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const a = s * (16 + i * 8); ops.push({a0:a - 2.8, a1:a + 2.8, y0:0, y1:3.6}); } ops.push({a0:-9, a1:9, y0:0, y1:12});
      skin(SH, F, -38, 38, 12, 1.8, ops, true); SH.build(SB, true); }
    bx(78, 1, 28, cx, 12.4, cz - 3, toon(0x7a6a5a)); roofKit(cx, 12.86, cz - 3, 78, 28, 1, {par:toon(0xc4b69e, {roughness:0.9}), bare:true});
    { const pl = toon(0xc4b69e, {roughness:0.9}), bd = toon(0x8a7a66, {roughness:0.85}), ds = toon(0x9aa0a4, {metalness:0.5, roughness:0.5});   // the sides and the back: pilasters, courses, a plinth, downpipes and wall lights
      for (const s of [-1, 1]) { for (let i = 0; i <= 4; i++) bx(0.36, 11.6, 0.9, cx + s * 38.15, 5.9, cz - 15.6 + i * 6.2, pl, {cast:true}); for (const [y, h, c] of [[0.45, 0.9, bd], [4.4, 0.24, pl], [8.2, 0.24, pl], [11.3, 0.5, bd]]) bx(0.26, h, 25.8, cx + s * 38.12, y, cz - 3.1, c); for (const z of [-12.6, 0]) { bx(0.16, 11.4, 0.16, cx + s * 38.3, 5.9, cz + z, ds); bx(0.34, 0.4, 0.34, cx + s * 38.3, 11.5, cz + z, ds); } for (const z of [-9.5, 3]) { bx(0.3, 0.36, 0.55, cx + s * 38.3, 5.4, cz + z, toon(0x2a2c30)); bx(0.06, 0.2, 0.42, cx + s * 38.46, 5.32, cz + z, stdMat({color:0xfff0cc, emissive:0xffd890, emissiveIntensity:0.6})); } }
      for (let i = 0; i <= 9; i++) bx(0.9, 11.6, 0.36, cx - 37.6 + i * 8.36, 5.9, cz - 16.1, pl, {cast:true}); for (const [y, h, c] of [[0.45, 0.9, bd], [4.7, 0.24, pl], [8.2, 0.24, pl], [11.3, 0.5, bd]]) bx(76.2, h, 0.22, cx, y, cz - 16.06, c); }
    const roll = stdMat({map:tex('rollup', 64, 64, (g, w, h) => { g.fillStyle = '#b8bcc0'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 4) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(0, y + 1, w, 1); } }), roughness:0.5, metalness:0.4});
    for (const x of [-26, -14, 14, 26]) { bx(4, 4, 0.1, cx + x, 2, cz - 16.04, roll); bx(4.6, 0.25, 0.5, cx + x, 4.2, cz - 16.3, toon(0x5a5a5a)); }
    for (const s of [-1, 1]) for (const z of [-8, 2]) dumpster(cx + s * 38.35, cz + z, s * Math.PI / 2, s < 0 ? 0x2f6a44 : 0x2a4f86, s < 0);
    { const cb = toon(0xb8925a, {roughness:0.9}); for (let k = 0; k < 3; k++) { const m = mesh(CG.box, cb, SB, cx + 38.08 + k * 0.05, 0.55, cz - 5.6 + k * 0.35); m.scale.set(0.03, 1.1 - k * 0.15, 0.8); m.rotation.z = -0.12 - k * 0.04; }   // flattened boxes against the wall, a bag on the ground
      bake(OBJ.put(SB, OBJ.sack(1), cx - 39.6, 0, cz - 5.2, 0.4)); }
    for (const x of [-7, 7]) bx(1.0, 2.1, 0.1, cx + x, 1.05, cz - 16.04, toon(0x6a6a6a));
    for (let i = 0; i < 8; i++) bake(OBJ.put(scene, OBJ.condenser(), cx - 30 + i * 8.5, 12.9, cz - 6 + (i % 2) * 8));
    mallEntrance(cx, cz);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const x = cx + s * (16 + i * 8); const nm = ['SHOES', 'CINEMA', 'FOOD COURT', 'BOOKS', 'SPORTS', 'TECH', 'FASHION'][(i + (s > 0 ? 3 : 0)) % 7]; const b = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.2), (() => { const t = BRAND.tex(nm, {city:'houston', seed:i + s, w:640, h:128, layout:nm === 'CINEMA' ? 'marquee' : nm === 'FOOD COURT' ? 'neon' : undefined, icon:{SPORTS:'football', FASHION:'clothes', 'FOOD COURT':'restaurant'}[nm]}); return stdMat({map:t, emissive:0xffffff, emissiveMap:t, emissiveIntensity:0.3}); })()); b.position.set(x, 9, cz + 10.05); scene.add(b); shopFront(x, cz + 15, nm, i + (s > 0 ? 3 : 0), {noSign:true}); }
    pl(cx - 40, cx + 40, cz + 10, cz + 16, surf('asphalt', 12, 2), 0.03);
    for (let i = 0; i < 12; i++) {
      const x = cx - 33 + i * 6, z = cz + 13.5; if (Math.random() < 0.3 || Math.abs(x - cx) < 8 || Math.abs(x + 30) < 5) continue;
      const v = makeVehicle(pick(['sedan', 'suv', 'pickup', 'sedan']), pick(CARCOL), {lod:1}); v.g.position.set(x, 0, z); v.g.rotation.y = Math.random() < 0.5 ? 0 : Math.PI; bake(v.g);
      E.box(x - 1.1, x + 1.1, z - 2.3, z + 2.3, 1.8);
    }
    for (const x of [-36, -20, 20, 36]) palm(cx + x, cz + 11.6, 7);   // between the shop awnings
  }
  // ------------------------------------------------------------------ façades in depth (apartments, school, shop fronts)
  // the wall is a skin over a dark core with real openings cut through it: each opening shows its reveals, a stone sill and lintel, the frame, the glass,
  // and behind the glass blinds or curtains; balcony doors open onto a slab with a steel railing; entrance doors sit under a canopy above a step
  const FZ = {};
  function fzM() {
    if (FZ.m) return FZ.m; const env = vxEnv();
    const bt = tex('aptBrick', 512, 512, (g, w, h) => { g.drawImage(brickHQ().image, 0, 0); g.fillStyle = 'rgba(230,200,160,.3)'; g.fillRect(0, 0, w, h); });
    const blindT = tex('blinds', 64, 128, (g, w, h) => { for (let y = 0; y < h; y += 8) { const gr = g.createLinearGradient(0, y, 0, y + 8); gr.addColorStop(0, '#fbfaf5'); gr.addColorStop(0.65, '#e9e5dc'); gr.addColorStop(1, '#aaa49a'); g.fillStyle = gr; g.fillRect(0, y, w, 7); g.fillStyle = 'rgba(45,40,34,.6)'; g.fillRect(0, y + 7, w, 1); }
      g.fillStyle = 'rgba(0,0,0,.14)'; g.fillRect(13, 0, 1, h); g.fillRect(50, 0, 1, h); });
    const curT = tex('curtain', 128, 64, (g, w, h) => { for (let x = 0; x < w; x++) { const s = Math.sin(x / w * Math.PI * 12), v = 214 + s * 38 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); } noiseOverlay(g, w, h, 0.035, 1); });
    const glass = stdMat({color:0xa9bccb, roughness:0.05, metalness:0.7, transparent:true, opacity:0.2, depthWrite:false}); if (env) { glass.envMap = env; glass.envMapIntensity = 0.65; }
    const metal = (c, r = 0.35, m = 0.7) => { const q = stdMat({color:c, roughness:r, metalness:m}); if (env) { q.envMap = env; q.envMapIntensity = 0.8; } return q; };
    return (FZ.m = {brick:stdMat({map:bt, roughness:0.88}), core:toon(0x262a30, {roughness:0.95}), frame:toon(0xf6f4ee, {roughness:0.45}), stone:toon(0xe4dccb, {roughness:0.8}),
      glass, blindT, curT, curtain:stdMat({map:curT, roughness:0.9}), rail:metal(0x1b1c1e, 0.45, 0.6), slab:toon(0xcfcbc3, {roughness:0.85}), bronze:metal(0x3a322a, 0.4, 0.6), steel:metal(0xc9ccd0, 0.25, 0.9),
      alu:metal(0xa4a9b0, 0.3, 0.85), lampOn:new THREE.MeshBasicMaterial({color:lin(0xfff0c8)}), tile:toon(0x8a8682, {roughness:0.6}), floorT:toon(0xd8d2c6, {roughness:0.5})});
  }
  const blindMat = (k, h) => { const key = 'bl' + k + '_' + h; return FZ[key] || (FZ[key] = (() => { const t = fzM().blindT.clone(); t.needsUpdate = true; t.repeat.set(1, k * h / 0.3); return stdMat({map:t, roughness:0.6}); })()); };
  // a face of a building: origin on the wall line at ground, ry = which way it faces (0 = +z); local a runs along the wall to the right seen from outside, d outwards
  const Face = (ox, oz, ry, uo = 0) => { const c = Math.cos(ry), s = Math.sin(ry); return {ox, oz, ry, c, s, uo, w:(a, y, d) => [ox + a * c + d * s, y, oz - a * s + d * c], n:[s, 0, c], t:[c, 0, -s]}; };
  function Shell(mat, TU = 2.4) {   // world-mapped boxes (so the brick courses run on across pieces), one mesh
    const P = [], N = [], U = [], I = []; const sub = (p, q) => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const quad = (v, n, uv) => { const b = P.length / 3, e1 = sub(v[1], v[0]), e2 = sub(v[2], v[0]), cr = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      for (let i = 0; i < 4; i++) { P.push(...v[i]); N.push(...n); U.push(uv[i][0] / TU, uv[i][1] / TU); }
      if (cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0) I.push(b, b + 1, b + 2, b, b + 2, b + 3); else I.push(b, b + 2, b + 1, b, b + 3, b + 2); };
    return {
      piece(F, a0, a1, y0, y1, d0, d1, S) { const w = F.w, ua = a => a + F.uo, neg = v => [-v[0], -v[1], -v[2]];
        if (S.f) quad([w(a0, y0, d1), w(a1, y0, d1), w(a1, y1, d1), w(a0, y1, d1)], F.n, [[ua(a0), y0], [ua(a1), y0], [ua(a1), y1], [ua(a0), y1]]);
        for (const [on, a, n] of [[S.l, a0, neg(F.t)], [S.r, a1, F.t]]) if (on) for (const [ya, yb] of on) quad([w(a, ya, d0), w(a, ya, d1), w(a, yb, d1), w(a, yb, d0)], n, [[d0, ya], [d1, ya], [d1, yb], [d0, yb]]);
        if (S.t) quad([w(a0, y1, d0), w(a1, y1, d0), w(a1, y1, d1), w(a0, y1, d1)], [0, 1, 0], [[ua(a0), d0], [ua(a1), d0], [ua(a1), d1], [ua(a0), d1]]);
        if (S.b) quad([w(a0, y0, d0), w(a1, y0, d0), w(a1, y0, d1), w(a0, y0, d1)], [0, -1, 0], [[ua(a0), d0], [ua(a1), d0], [ua(a1), d1], [ua(a0), d1]]); },
      build(parent, cast = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; (parent || scene).add(m); return m; }};
  }
  // the skin of one face with its openings: vertical strips between opening edges, solid where no opening is; reveals where an opening is beside, above or below
  function skin(SH, F, A0, A1, H, T, ops, ends) {
    const xs = [...new Set([A0, A1, ...ops.flatMap(o => [o.a0, o.a1])])].filter(x => x >= A0 && x <= A1).sort((p, q) => p - q);
    for (let i = 0; i < xs.length - 1; i++) { const xa = xs[i], xb = xs[i + 1]; if (xb - xa < 1e-4) continue;
      const here = ops.filter(o => o.a0 < xb - 1e-4 && o.a1 > xa + 1e-4).sort((p, q) => p.y0 - q.y0);
      const side = (ya, yb, edge) => ops.filter(o => Math.abs((edge === 'l' ? o.a1 : o.a0) - (edge === 'l' ? xa : xb)) < 1e-4 && o.y0 < yb && o.y1 > ya).map(o => [Math.max(ya, o.y0), Math.min(yb, o.y1)]);
      let y = 0, prevOpen = false;
      const put = (ya, yb, top, bot) => { if (yb - ya < 1e-4) return; const l = side(ya, yb, 'l'), r = side(ya, yb, 'r');
        if (ends && i === 0) l.push([ya, yb]); if (ends && i === xs.length - 2) r.push([ya, yb]);
        SH.piece(F, xa, xb, ya, yb, -T, 0, {f:1, l:l.length && l, r:r.length && r, t:top, b:bot}); };
      for (const o of here) { put(y, o.y0, true, prevOpen); y = o.y1; prevOpen = true; }
      put(y, H, false, prevOpen); }
  }
  // what fills an opening (local a0..a1, y0..y1 on face F, skin depth T): kinds W window (double-hung), w narrow window, S school ribbon window, B balcony door, D entrance
  function fillOpening(F, o, T, look) {
    const Mz = fzM(), w = o.a1 - o.a0, h = o.y1 - o.y0, ac = (o.a0 + o.a1) / 2, ry = F.ry, dg = -T + 0.075, ft = 0.055, fd = 0.075;
    const put = (I, key, mat, a, y, d, sa, sy, sd, col) => { const p = F.w(a, y, d); I.add(key, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, ry, col); };
    const frame = o.k === 'D' ? Mz.bronze : Mz.frame, fk = o.k === 'D' ? 'fzBronze' : 'fzFrame';
    put(inst, fk, frame, o.a0 + ft / 2, o.y0 + h / 2, dg, ft, h, fd); put(inst, fk, frame, o.a1 - ft / 2, o.y0 + h / 2, dg, ft, h, fd);
    put(inst, fk, frame, ac, o.y1 - ft / 2, dg, w, ft, fd); put(inst, fk, frame, ac, o.y0 + ft / 2, dg, w, ft, fd);
    put(flat, 'fzGlass', Mz.glass, ac, o.y0 + h / 2, dg, w - 0.03, h - 0.03, 0.006);
    if (o.k === 'W' || o.k === 'w') put(inst, fk, frame, ac, o.y0 + h * 0.52, dg + 0.012, w, ft * 1.1, fd * 0.8);   // meeting rail of the two sashes
    if (o.k === 'S') { for (const f of [1 / 3, 2 / 3]) put(inst, fk, frame, o.a0 + w * f, o.y0 + h / 2, dg, ft * 1.2, h, fd); put(inst, fk, frame, ac, o.y0 + h * 0.7, dg, w, ft, fd); }
    if (o.k === 'B') { put(inst, fk, frame, ac, o.y0 + h / 2, dg + 0.01, ft * 1.6, h, fd); for (const sd of [-1, 1]) { put(inst, fk, frame, ac + sd * (w / 4), o.y0 + 0.12, dg, w / 2 - ft * 1.5, 0.2, fd * 0.9); put(inst, 'fzSteel', Mz.steel, ac + sd * 0.07, o.y0 + 1.05, dg + 0.05, 0.022, 0.16, 0.03); } }
    if (o.k === 'D') {   // glazed entrance door with transom, kick plate and a push bar
      const yt = o.y0 + 2.2; put(inst, fk, frame, ac, yt, dg, w, ft * 1.4, fd); put(inst, fk, frame, ac, o.y0 + 0.13, dg + 0.005, w - ft * 2, 0.22, fd * 0.9);
      put(inst, 'fzSteel', Mz.steel, ac, o.y0 + 0.13, dg + 0.045, w - ft * 2.4, 0.18, 0.006); put(inst, 'fzSteel', Mz.steel, ac, o.y0 + 1.02, dg + 0.08, w * 0.7, 0.035, 0.035);
      for (const sd of [-1, 1]) put(inst, 'fzSteel', Mz.steel, ac + sd * w * 0.33, o.y0 + 1.02, dg + 0.06, 0.03, 0.03, 0.05);
      const lp = F.w(ac, o.y1 - 0.06, -T + 0.4); mesh(CG.box, Mz.lampOn, SB, lp[0], lp[1] - 0.25, lp[2]).scale.set(0.3, 0.02, 0.3); return; }
    // behind the glass: venetian blinds let down to some height, or a pair of curtains drawn aside (the same in every window of one flat)
    const dbk = -T + 0.035;
    if (look.blind) { const k = look.k, bh = Math.max(0.12, (h - 0.08) * k), bm = blindMat(k, Math.round((h - 0.08) * 10) / 10);
      put(flat, 'fzBl' + k + '_' + Math.round((h - 0.08) * 10), bm, ac, o.y1 - 0.04 - bh / 2, dbk, w - 0.1, bh, 0.008);
      put(inst, fk, frame, ac, o.y1 - 0.04 - bh, dbk + 0.004, w - 0.1, 0.018, 0.03); }   // bottom rail
    else { const pw = Math.min(0.48, w * 0.3); for (const sd of [-1, 1]) put(flat, 'fzCur', Mz.curtain, ac + sd * (w / 2 - 0.05 - pw / 2), o.y0 + h / 2 + 0.02, dbk, pw, h - 0.06, 0.03, look.col);
      put(inst, 'fzSteel', Mz.steel, ac, o.y1 - 0.06, dbk, w - 0.06, 0.02, 0.02); }
  }
  // stone sill and lintel around a window, balcony with its railing, entrance canopy and step
  function dressOpening(F, o, T, lvl) {
    const Mz = fzM(), w = o.a1 - o.a0, ac = (o.a0 + o.a1) / 2, ry = F.ry;
    const put = (key, mat, a, y, d, sa, sy, sd, I = inst) => { const p = F.w(a, y, d); I.add(key, CG.box, mat, p[0], p[1], p[2], sa, sy, sd, ry); };
    if (o.k !== 'B' && o.k !== 'D') put('fzStone', Mz.stone, ac, o.y0 - 0.035, (-T + 0.1) / 2 + 0.02, w + 0.16, 0.07, T + 0.06);
    put('fzStone', Mz.stone, ac, o.y1 + 0.1, 0.012, w + 0.26, 0.2, 0.05);
    if (o.k === 'B') {   // balcony: concrete slab and a steel railing (top and bottom rails, square balusters, corner posts)
      const bw = w + 0.5, dd = 0.8, y0 = lvl === 0 ? 0.16 : o.y0 - 0.02, R = Mz.rail;
      put('fzSlab', Mz.slab, ac, y0 - 0.07, dd / 2, bw, 0.14, dd);
      for (const [y, s] of [[y0 + 1.0, 0.05], [y0 + 0.12, 0.03]]) { put('fzRail', R, ac, y, dd - 0.04, bw, s, 0.05); for (const sd of [-1, 1]) put('fzRail', R, ac + sd * (bw / 2 - 0.025), y, dd / 2, 0.05, s, dd - 0.02); }
      for (let x = -bw / 2 + 0.11; x < bw / 2 - 0.05; x += 0.11) put('fzBal', R, ac + x, y0 + 0.56, dd - 0.04, 0.018, 0.88, 0.018);
      for (const sd of [-1, 1]) { for (let z = 0.12; z < dd - 0.08; z += 0.11) put('fzBal', R, ac + sd * (bw / 2 - 0.025), y0 + 0.56, z, 0.018, 0.88, 0.018); put('fzRail', R, ac + sd * (bw / 2 - 0.025), y0 + 0.5, dd - 0.04, 0.045, 1.0, 0.045); }
      if (lvl === 0) { const p0 = F.w(ac - bw / 2, 0, 0), p1 = F.w(ac + bw / 2, 0, dd); E.box(Math.min(p0[0], p1[0]), Math.max(p0[0], p1[0]), Math.min(p0[2], p1[2]), Math.max(p0[2], p1[2]), 1.1); } }
    if (o.k === 'D') {   // entrance: step, canopy on two tie rods, wall lights either side, the street number
      put('fzSlab', Mz.slab, ac, 0.075, (1.0 - T) / 2, w + 1.0, 0.15, 1.0 + T);
      const cw = w + 1.3; put('fzBronze', Mz.bronze, ac, 3.08, 0.62, cw, 0.08, 1.24); put('fzBronze', Mz.bronze, ac, 3.02, 1.23, cw, 0.2, 0.04);
      for (const sd of [-1, 1]) { const a = ac + sd * (cw / 2 - 0.15), p0 = new THREE.Vector3(...F.w(a, 3.1, 1.18)), p1 = new THREE.Vector3(...F.w(a, 3.95, 0.02)), L = p0.distanceTo(p1);
        const rod = mesh(CG.cyl, Mz.steel, SB, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); rod.scale.set(0.012, L, 0.012); rod.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
        put('fzBronze', Mz.bronze, ac + sd * (w / 2 + 0.42), 2.15, 0.05, 0.13, 0.26, 0.1); put('fzLamp', Mz.lampOn, ac + sd * (w / 2 + 0.42), 2.15, 0.105, 0.08, 0.17, 0.012); }
      const pl = new THREE.Mesh(FZ.plG || (FZ.plG = new THREE.PlaneGeometry(0.44, 0.17)), stdMat({map:textTex([o.num], {w:128, h:48, bg:'#22303e', color:'#f4efe4'}), roughness:0.5}));
      const pp = F.w(ac + w / 2 + 0.42, 2.55, 0.008); pl.position.set(...pp); pl.rotation.y = ry; SB.add(pl); }
  }
  // a box building with façades on the listed faces. B = {x, z, W, D, H, fh, T, mat, faces:{'+z':[floor0 bays, upper bays] ...}, hide:[[x0, x1, z0, z1]] (other volumes)}
  const LOOKS = [0xf3ede2, 0xe8e2d4, 0xdcd6ca, 0xd4dbd2, 0xe9dfcf, 0xdfe2e6];
  function fzBuilding(B) {
    const T = B.T || 0.2, SH = Shell(B.mat || fzM().brick, B.TU || 2.4), H = B.H, hw = B.W / 2, hd = B.D / 2;
    mesh(CG.box, fzM().core, SB, B.x, H / 2, B.z).scale.set(B.W - 2 * T, H, B.D - 2 * T);
    const FD = {'+z':[Face(B.x, B.z + hd, 0, B.x), B.W, true], '-z':[Face(B.x, B.z - hd, Math.PI, -B.x), B.W, true], '+x':[Face(B.x + hw, B.z, Math.PI / 2, -B.z), B.D - 2 * T, false], '-x':[Face(B.x - hw, B.z, -Math.PI / 2, B.z), B.D - 2 * T, false]};
    for (const k in FD) { const [F, L, ends] = FD[k], spec = B.faces[k], ops = [];
      if (spec) { const nf = Math.round(H / B.fh);
        for (let f = 0; f < nf; f++) { const bays = f === 0 ? spec[0] : spec[1], bw = L / bays.length, fy = f * B.fh;
          bays.forEach((t, i) => { if (t === '-') return; const ac = -L / 2 + (i + 0.5) * bw, p = F.w(ac, 0, 0.5);
            if ((B.hide || []).some(([x0, x1, z0, z1]) => p[0] > x0 && p[0] < x1 && p[2] > z0 && p[2] < z1)) return;
            const S = {W:[1.4, 0.9, 1.45], w:[0.72, 0.9, 1.45], S:[Math.min(2.3, bw - 0.7), 0.85, 1.55], B:[1.7, f === 0 ? 0.16 : 0.02, 2.2], D:[1.3, 0.15, 2.6]}[t], ow = S[0];
            ops.push({k:t, a0:ac - ow / 2, a1:ac + ow / 2, y0:fy + S[1], y1:fy + S[1] + (t === 'B' && f === 0 ? 2.06 : S[2]), f, i, num:String(B.num || 2400) + (k === '+z' ? '' : '')}); }); } }
      skin(SH, F, -L / 2, L / 2, H, T, ops, ends);
      const nf = Math.round(H / B.fh);   // stone bands at the floor lines and under the roof
      for (let f = 1; f <= nf; f++) { const y = f === nf ? H - 0.16 : f * B.fh - 0.08, p = F.w(0, y, 0.022); inst.add('fzStone', CG.box, fzM().stone, p[0], p[1], p[2], L + (ends ? 0.06 : 0.02), f === nf ? 0.32 : 0.1, 0.045, F.ry); }
      for (const o of ops) { const look = B.look(o); fillOpening(F, o, T, look); dressOpening(F, o, T, o.f); } }
    SH.build(SB, true);
    E.box(B.x - hw, B.x + hw, B.z - hd, B.z + hd, H);
  }
  function lookFor(seed) {   // one flat (bay column x floor) keeps one window treatment
    const r = Math.abs(Math.sin(seed * 12.9898) * 43758.5453) % 1, r2 = Math.abs(Math.sin(seed * 78.233) * 12345.678) % 1;
    return r < 0.58 ? {blind:true, k:[0.25, 0.4, 0.6, 0.85, 1][Math.floor(r2 * 5)]} : {blind:false, col:LOOKS[Math.floor(r2 * LOOKS.length)]};
  }
  // shop fronts in depth: each shop sits back between stucco pilasters under the sign fascia, behind a display window (tiled bulkhead, aluminium frame, transom lights);
  // inside, lit: tiled floor, painted back wall with shelves of goods, a display table; the glass door is set back in its own vestibule; a striped awning on its frame;
  // the sign is a raised panel lit by gooseneck lamps
  const GOODS = {DONUTS:[0xf4a6c0, 0xc8844a, 0xf6e0b0, 0x8a4a2a], TACOS:[0xf2c400, 0x2a8a3a, 0xc81e2a, 0xf4e6c0], BBQ:[0x7a2a18, 0xc8601a, 0x3a2a1a, 0xe8c070], COFFEE:[0x4a2e1e, 0xe8dcc8, 0x2a6a4a, 0xb8865a],
    PIZZA:[0xc81e2a, 0xf2c400, 0x2a7a3a, 0xf4ece0], PHARMACY:[0xffffff, 0x1d6fb0, 0x2aa87a, 0xe8604a], BOOKS:[0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060, 0xe8e0d0], GROCERY:[0xe8501a, 0x4a9a2a, 0xf2c400, 0xc81e2a, 0xf4f0e6]};
  const GOODS0 = [0xc81e2a, 0x1d5fb0, 0xf2c400, 0x2a8a4a, 0xf4f0e6, 0xe06010, 0x6a3a8a, 0x1a1a1a];
  const SHOPWALL = [0xf4e2c8, 0xdce8ee, 0xe8f0dc, 0xf6dcd6, 0xeae2f2, 0xf2ecd8];
  // ------------------------------------------------------------------ what each shop sells, modelled: the back wall, the floor in the middle, and the window display
  const GD = {};   // shared unit geometries (already turned the way they stand)
  const gd = (k, f) => GD[k] || (GD[k] = f());
  const goodsMat = {w:() => toon(0xffffff, {roughness:0.55}), g:() => toon(0xffffff, {roughness:0.22}), wood:() => toon(0x8a6a4a, {roughness:0.6}), dark:() => toon(0x1c1d20, {roughness:0.5}), white:() => toon(0xf4f3ef, {roughness:0.45})};
  const GM = k => FZ['gm' + k] || (FZ['gm' + k] = goodsMat[k]());
  const lathe = (pts, seg = 14) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  const CYLX = () => gd('cylX', () => new THREE.CylinderGeometry(1, 1, 1, 12).rotateZ(Math.PI / 2).rotateY(Math.PI / 2));   // axis along z
  const BOTTLE = () => gd('bottle', () => lathe([[0, 0], [0.5, 0], [0.5, 0.62], [0.42, 0.72], [0.2, 0.8], [0.18, 1], [0, 1]]));   // unit: radius 0.5 x height 1
  const extr = (k, shape, depth) => gd(k, () => { const g = new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled:true, bevelThickness:depth * 0.25, bevelSize:depth * 0.3, bevelSegments:2, curveSegments:10}); g.translate(0, 0, -depth / 2); const bb = new THREE.Box2(); shape.getPoints(24).forEach(q => bb.expandByPoint(q)); const uv = g.attributes.uv;   // the faces' UVs span the outline, 0..1
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - bb.min.x) / (bb.max.x - bb.min.x), (uv.getY(i) - bb.min.y) / (bb.max.y - bb.min.y)); return g; });
  const texM = (k, w, h, draw, o = {}) => FZ['tm' + k] || (FZ['tm' + k] = stdMat(Object.assign({map:tex('g_' + k, w, h, draw), roughness:0.5}, o)));
  const comicTex = n => texM('comic' + n, 64, 96, (g, w, h) => { const C = [['#d8201c', '#f2c400'], ['#1d4fb0', '#f4f0e6'], ['#2a8a3a', '#f2c400'], ['#5a2a8a', '#f4a020'], ['#111', '#e83030'], ['#f2c400', '#1d4fb0']][n];
    g.fillStyle = C[0]; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 9; i++) { g.beginPath(); g.moveTo(w / 2, h * 0.6); g.lineTo(i * 8, h * 0.18); g.lineTo(i * 8 + 4, h * 0.18); g.fill(); }
    g.fillStyle = C[1]; g.fillRect(0, 0, w, 18); g.fillStyle = C[0]; g.font = 'bold 13px Impact, sans-serif'; g.textAlign = 'center'; g.fillText(['POW!', 'HERO', 'COSMO', 'X-MEN', 'NOIR', 'ROBO'][n], w / 2, 14);
    g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(w / 2, 44, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(w / 2 - 16, 90); g.lineTo(w / 2 - 9, 54); g.lineTo(w / 2 + 9, 54); g.lineTo(w / 2 + 16, 90); g.fill();
    g.fillStyle = C[1]; g.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, r = i % 2 ? 6 : 12; g.lineTo(50 + Math.cos(a) * r, 30 + Math.sin(a) * r); } g.fill(); g.fillStyle = '#fff'; g.fillRect(4, h - 10, 14, 7); });
  const newsTex = () => texM('news', 96, 128, (g, w, h) => { g.fillStyle = '#efece4'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center'; g.fillText('HOUSTON DAILY', w / 2, 14); g.fillRect(4, 18, w - 8, 1);
    g.font = 'bold 9px Arial'; g.fillText('STORM HITS COAST', w / 2, 30); g.fillStyle = '#6a7680'; g.fillRect(6, 36, 46, 34); g.fillStyle = 'rgba(0,0,0,.45)'; for (let y = 38; y < h - 4; y += 4) { if (y < 72) g.fillRect(56, y, 34, 1.5); else { g.fillRect(6, y, 40, 1.5); g.fillRect(50, y, 40, 1.5); } } }, {roughness:0.85});
  const menuBoard = (x, y, z, w, h, title, lines, bg = '#1d1f22', fg = '#f4e6c0') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stdMat({map:textTex([title, ...lines], {w:Math.round(256 * w / h), h:256, bg, color:fg}), emissive:0xffffff, emissiveIntensity:0.12, emissiveMap:textTex([title, ...lines], {w:Math.round(256 * w / h), h:256, bg:'#000', color:'#fff'})}));
    m.position.set(x, y, z); SB.add(m); A0('mbFrame', CG.box, GM('dark'), x, y, z - 0.012, w + 0.06, h + 0.06, 0.02); };
  let A0 = null;
  function shopGoods(name, x, cz, zb) {
    const Mz = fzM(), zW = zb + 0.02, A = (k, geo, mat, px, py, pz, sx, sy, sz, ry = 0, c, I = inst) => I.add('sg' + k, geo, mat, px, py, pz, sx, sy, sz, ry, c); A0 = A;
    const X0 = x - 2.6, X1 = x + 1.25, zw = cz - 5.55, yw = 0.6, zm = cz - 5.98;   // wall span, window riser (z, top), middle line
    const shelves = (ys, d = 0.42, col = 0xf2f2ee, x0 = X0, x1 = X1) => { for (const y of ys) A('shelf', CG.box, GM('white'), (x0 + x1) / 2, y, zW + d / 2, x1 - x0, 0.03, d, 0, col); for (const px of [x0, (x0 + x1) / 2, x1]) A('shelf', CG.box, GM('white'), px, (ys[ys.length - 1] + 0.05) / 2 + 0.02, zW + d / 2, 0.03, ys[ys.length - 1] + 0.05, d + 0.02, 0, col); };
    const riser = (col = 0x3a3d42, x0 = X0 + 0.1, x1 = X1 - 0.15) => A('riser', CG.box, GM('w'), (x0 + x1) / 2, yw - 0.06, zw, x1 - x0, 0.12, 0.3, 0, col);
    const table = (cx2 = x - 0.9, w = 1.3, d = 0.5, h = 0.84, col = 0x8a6a4a) => { A('table', CG.box, GM('w'), cx2, h - 0.03, zm, w, 0.06, d, 0, col); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) A('table', CG.box, GM('w'), cx2 + a * (w / 2 - 0.04), (h - 0.06) / 2, zm + b * (d / 2 - 0.04), 0.05, h - 0.06, 0.05, 0, col); return h; };
    const counter = (x0, x1, col = 0x6a4a32, top = 0xe8e4dc) => { A('counter', CG.box, GM('w'), (x0 + x1) / 2, 0.47, zm, x1 - x0, 0.94, 0.55, 0, col); A('counterTop', CG.box, GM('g'), (x0 + x1) / 2, 0.96, zm, x1 - x0 + 0.04, 0.04, 0.6, 0, top); return 0.98; };
    const glassCase = (x0, x1, y0, h, tiers) => { const cxx = (x0 + x1) / 2, w = x1 - x0; A('caseBase', CG.box, GM('w'), cxx, y0 / 2, zm, w, y0, 0.55, 0, 0xf2f0ea);
      A('caseGl', CG.box, Mz.glass, cxx, y0 + h / 2, zm + 0.27, w, h, 0.006, 0, undefined, flat); A('caseGl', CG.box, Mz.glass, cxx, y0 + h, zm, w, 0.006, 0.55, 0, undefined, flat);
      for (const sd of [-1, 1]) A('caseGl', CG.box, Mz.glass, cxx + sd * w / 2, y0 + h / 2, zm, 0.006, h, 0.55, 0, undefined, flat);
      for (const t of tiers) A('caseTray', CG.box, Mz.steel, cxx, t, zm, w - 0.06, 0.012, 0.48); A('caseLight', CG.box, Mz.lampOn, cxx, y0 + h - 0.01, zm + 0.2, w - 0.1, 0.01, 0.03, 0, undefined, flat); };
    const R = rand, P = pick;
    const donut = (px, py, pz, icing) => { A('donut', gd('donut', () => new THREE.TorusGeometry(0.045, 0.02, 8, 16).rotateX(Math.PI / 2)), GM('w'), px, py + 0.02, pz, 1, 1, 1, R(0, 3), 0xc8884a);
      if (icing) A('icing', gd('donut', () => 0), GM('g'), px, py + 0.03, pz, 1.03, 0.62, 1.03, 0, icing); };
    const bottle = (px, py, pz, r, h, col, cap = 0x1a1a1a) => { A('bottle', BOTTLE(), GM('g'), px, py, pz, r * 2, h, r * 2, 0, col); A('cap', CG.cyl, GM('w'), px, py + h + 0.012, pz, r * 0.38, 0.024, r * 0.38, 0, cap); };
    const box = (k, px, py, pz, w, h, d, col, ry = 0) => A(k, CG.box, GM('w'), px, py + h / 2, pz, w, h, d, ry, col);
    const figure = (px, py, pz, s, c1, c2, ry = 0) => {   // a little action figure: legs, torso, arms, head, cape or helmet colour
      for (const sd of [-1, 1]) { A('fig', CG.box, GM('g'), px + sd * 0.025 * s, py + 0.075 * s, pz, 0.035 * s, 0.15 * s, 0.04 * s, ry, c2); A('fig', CG.box, GM('g'), px + sd * 0.065 * s, py + 0.2 * s, pz, 0.028 * s, 0.11 * s, 0.03 * s, ry, c1); }
      A('fig', CG.box, GM('g'), px, py + 0.2 * s, pz, 0.09 * s, 0.11 * s, 0.05 * s, ry, c1); A('figH', CG.sph, GM('g'), px, py + 0.29 * s, pz, 0.032 * s, 0.036 * s, 0.032 * s, ry, P([0xe8b890, 0xb07850, 0x6a4028, c2])); A('fig', CG.box, GM('g'), px, py + 0.003 * s, pz, 0.12 * s, 0.006 * s, 0.07 * s, ry, 0x1a1a1a); };
    const guitar = (px, py, pz, col, s = 1, ry = 0) => {   // solid-body electric: sunburst-shaded body, maple neck, headstock, pickguard, pickups
      const body = extr('gtrBody', (() => { const sh = new THREE.Shape(); sh.moveTo(0, -0.24); sh.bezierCurveTo(0.2, -0.24, 0.2, -0.02, 0.12, 0.02); sh.bezierCurveTo(0.16, 0.1, 0.16, 0.2, 0.07, 0.2); sh.bezierCurveTo(0.03, 0.2, 0.03, 0.12, 0, 0.12);
        sh.bezierCurveTo(-0.03, 0.12, -0.05, 0.24, -0.1, 0.24); sh.bezierCurveTo(-0.17, 0.22, -0.16, 0.08, -0.12, 0.02); sh.bezierCurveTo(-0.2, -0.02, -0.2, -0.24, 0, -0.24); return sh; })(), 0.035);
      const bm = FZ.gtrM || (FZ.gtrM = stdMat({map:tex('sunburst', 64, 64, (g, w, h) => { const gr = g.createRadialGradient(w / 2, h * 0.6, 4, w / 2, h / 2, w * 0.55); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.55, '#e8e0d0'); gr.addColorStop(1, '#3a2a1a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }), roughness:0.18, metalness:0.1}));
      A('gtrBody', body, bm, px, py, pz, s, s, s, ry, col); A('gtrNeck', CG.box, GM('w'), px, py + 0.4 * s, pz + 0.005 * s, 0.05 * s, 0.5 * s, 0.025 * s, ry, 0xd8b078);
      A('gtrNeck', CG.box, GM('w'), px, py + 0.68 * s, pz + 0.004 * s, 0.07 * s, 0.13 * s, 0.018 * s, ry, 0x2a1a10); A('gtrPg', CG.box, GM('g'), px - 0.03 * s, py - 0.06 * s, pz + 0.024 * s, 0.13 * s, 0.16 * s, 0.004, ry, 0xf4f2ea);
      for (const yy of [-0.02, -0.12]) A('gtrPu', CG.box, Mz.steel, px, py + yy * s, pz + 0.027 * s, 0.07 * s, 0.022 * s, 0.006, ry); };
    const deck = (px, py, pz, col, flatK) => { const sh = new THREE.Shape(), w = 0.105, l = 0.4; sh.moveTo(-w, -l + w); sh.absarc(0, -l + w, w, Math.PI, 0, false); sh.lineTo(w, l - w); sh.absarc(0, l - w, w, 0, Math.PI, false); sh.lineTo(-w, -l + w);
      const g = extr('deck', sh, 0.012); if (!flatK) { A('deck', g, FZ.deckM || (FZ.deckM = stdMat({map:tex('deckArt', 32, 128, (c, w2, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w2, h); c.fillStyle = 'rgba(0,0,0,.55)'; for (let i = 0; i < 5; i++) c.fillRect(0, 20 + i * 18, w2, 6); c.beginPath(); c.arc(16, 64, 9, 0, 7); c.fill(); }), roughness:0.4})), px, py, pz, 1, 1, 1, 0, col); }
      else { const gf = gd('deckFlat', () => g.clone().rotateX(-Math.PI / 2).rotateY(Math.PI / 2)); A('deckF', gf, FZ.deckM, px, py + 0.06, pz, 1, 1, 1, 0, col); for (const sd of [-1, 1]) { A('truck', CG.box, Mz.steel, px + sd * 0.27, py + 0.04, pz, 0.04, 0.025, 0.16); for (const s2 of [-1, 1]) A('wheel', CYLX(), GM('g'), px + sd * 0.27, py + 0.027, pz + s2 * 0.09, 0.027, 0.027, 0.03, 0, 0xf4e8c0); } } };
    const boot = (px, py, pz, col, ry = 0, s = 1) => { A('boot', CG.box, GM('g'), px, py + 0.17 * s, pz, 0.075 * s, 0.25 * s, 0.1 * s, ry, col); A('boot', CG.box, GM('g'), px, py + 0.04 * s, pz + 0.07 * s, 0.07 * s, 0.07 * s, 0.24 * s, ry, col);
      A('bootH', CG.box, GM('w'), px, py + 0.02 * s, pz - 0.03 * s, 0.065 * s, 0.04 * s, 0.05 * s, ry, 0x2a1a10); A('bootT', CG.box, GM('w'), px, py + 0.27 * s, pz, 0.08 * s, 0.03 * s, 0.105 * s, ry, 0x6a3a1a); };
    const hat = (px, py, pz, col) => { A('hatB', CG.cyl, GM('w'), px, py, pz, 0.17, 0.012, 0.15, 0, col); A('hatC', CG.cyl, GM('w'), px, py + 0.06, pz, 0.085, 0.11, 0.075, 0, col); A('hatBand', CG.cyl, GM('w'), px, py + 0.025, pz, 0.088, 0.025, 0.078, 0, 0x2a1a10); };
    const bowl = (px, py, pz, s, col, broth) => { A('bowl', gd('bowl', () => lathe([[0, 0], [0.3, 0], [0.42, 0.06], [0.5, 0.45], [0.47, 0.46], [0.38, 0.1], [0, 0.08]], 18)), GM('g'), px, py, pz, s, s, s, 0, col);
      if (broth) { A('broth', CG.cyl, GM('w'), px, py + 0.38 * s, pz, 0.45 * s, 0.01, 0.45 * s, 0, broth); for (let k = 0; k < 3; k++) A('herb', CG.sph, GM('w'), px + R(-0.2, 0.2) * s, py + 0.4 * s, pz + R(-0.2, 0.2) * s, 0.05 * s, 0.015, 0.05 * s, 0, P([0x3a8a2a, 0xe8e0c8, 0xb8483a])); } };
    const pizza = (px, py, pz, r) => { const pm = FZ.pizzaM || (FZ.pizzaM = stdMat({map:tex('pizzaTop', 128, 128, (g, w, h) => { g.fillStyle = '#c8883a'; g.beginPath(); g.arc(64, 64, 64, 0, 7); g.fill(); g.fillStyle = '#c8381a'; g.beginPath(); g.arc(64, 64, 54, 0, 7); g.fill();
        g.fillStyle = '#f2d070'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(64 + R(-44, 44), 64 + R(-44, 44), R(4, 9), 0, 7); g.fill(); } g.fillStyle = '#9a2a1a'; for (let i = 0; i < 12; i++) { const a = R(0, 6.3), d = R(8, 40); g.beginPath(); g.arc(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 6, 0, 7); g.fill(); }
        g.fillStyle = '#3a7a2a'; for (let i = 0; i < 10; i++) g.fillRect(64 + R(-40, 40), 64 + R(-40, 40), 4, 2); }), roughness:0.7}));
      A('pizza', gd('pizzaT', () => new THREE.CylinderGeometry(1, 1, 1, 24)), pm, px, py + 0.01, pz, r, 0.02, r); A('pizzaPan', CG.cyl, Mz.steel, px, py, pz, r + 0.015, 0.008, r + 0.015); };
    const washer = (px, py, pz, top) => { box('washer', px, py, pz, 0.6, 0.85, 0.55, 0xf4f4f2); A('washerDoor', gd('cylZ', () => new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2)), Mz.glass, px, py + 0.42, pz + 0.28, 0.2, 0.2, 0.02, 0, undefined, flat);
      A('washerDk', gd('cylZ', () => 0), GM('w'), px, py + 0.42, pz + 0.27, 0.19, 0.19, 0.01, 0, 0x2a3038); A('washerRing', gd('ringZ', () => new THREE.TorusGeometry(1, 0.1, 6, 24)), Mz.steel, px, py + 0.42, pz + 0.285, 0.2, 0.2, 0.2);
      A('washerPanel', CG.box, GM('w'), px, py + 0.79, pz + 0.276, 0.56, 0.08, 0.005, 0, top || 0x2a2d32); A('washerLed', CG.box, Mz.lampOn, px + 0.18, py + 0.79, pz + 0.279, 0.06, 0.02, 0.004, 0, undefined, flat); };
    const crate = (px, py, pz, fruit, n = 10) => { box('crate', px, py, pz, 0.36, 0.14, 0.28, 0xa8804a); for (let k = 0; k < n; k++) A('fruit', CG.sph, GM('g'), px + R(-0.14, 0.14), py + 0.15 + R(0, 0.04), pz + R(-0.1, 0.1), 0.04, 0.04, 0.04, 0, fruit); };
    const cartBox = (px, py, pz, w, h, d, col) => box('pack', px, py, pz, w, h, d, col);
    const N = name;
    if (N === 'COMICS' || N === 'BOOKS') {
      if (N === 'COMICS') { for (let r = 0; r < 4; r++) { A('rack', CG.box, GM('w'), x - 1.4, 0.55 + r * 0.42, zW + 0.06, 2.3, 0.02, 0.1, 0, 0x2a2a2a);
          for (let k = 0; k < 11; k++) { const m = comicTex((k + r * 3) % 6); A('comic' + ((k + r * 3) % 6), CG.box, m, x - 2.45 + k * 0.205, 0.7 + r * 0.42, zW + 0.07, 0.17, 0.26, 0.006); } }
        // action figures in blister packs on pegs, right side
        for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { const px = x + 0.1 + k * 0.28, py = 0.65 + r * 0.42, c = P([0xd8201c, 0x1d4fb0, 0x2a8a3a, 0xf2c400, 0x5a2a8a]);
          A('card', CG.box, GM('g'), px, py, zW + 0.07, 0.2, 0.3, 0.008, 0, c); A('bubble', CG.box, Mz.glass, px, py - 0.02, zW + 0.1, 0.13, 0.22, 0.05, 0, undefined, flat); figure(px, py - 0.12, zW + 0.1, 0.65, P([0xd8201c, 0x1d4fb0, 0x2a2a2a, 0x2a8a3a]), P([0x1d4fb0, 0x2a2a2a, 0xd8201c])); }
        // a newspaper and magazine stand on the table
        const ty = table(); A('news', CG.box, newsTex(), x - 1.3, ty + 0.15, zm + 0.08, 0.24, 0.3, 0.01); A('news', CG.box, newsTex(), x - 1.3, ty + 0.12, zm - 0.04, 0.24, 0.3, 0.01);
        for (let k = 0; k < 4; k++) A('mag', CG.box, GM('g'), x - 0.95 + k * 0.2, ty + 0.008 + (k % 2) * 0.01, zm, 0.18, 0.01, 0.24, R(-0.2, 0.2), P([0xe83060, 0x1d9fb0, 0xf2c400, 0xf4f0e6]));
        for (let k = 0; k < 3; k++) A('comicS' + (k + 2), CG.box, comicTex(k + 2), x - 0.4, ty + 0.01 + k * 0.006, zm, 0.17, 0.004, 0.26, k * 0.15);
        // window: three hero statues and a stack of comics on the riser
        riser(0x1a1d24); for (const [k, c1, c2] of [[0, 0xd8201c, 0x1d4fb0], [1, 0x2a2a2a, 0x3a3a3a], [2, 0x2a8a3a, 0x5a2a8a]]) figure(x - 2.0 + k * 1.1, yw, zw, 1.6, c1, c2, R(-0.4, 0.4));
        for (let k = 0; k < 2; k++) A('comic' + (k + 3), CG.box, comicTex(k + 3), x - 1.45 + k * 1.1, yw + 0.14, zw + 0.03, 0.17, 0.26, 0.006); }
      else { shelves([0.3, 0.7, 1.1, 1.5, 1.9], 0.3, 0x6a4a32); for (const y of [0.3, 0.7, 1.1, 1.5, 1.9]) for (let px = X0 + 0.04; px < X1 - 0.05;) { const t = R(0.025, 0.05), h = R(0.2, 0.3); A('spine', CG.box, GM('w'), px + t / 2, y + 0.015 + h / 2, zW + 0.15, t, h, R(0.15, 0.2), 0, P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060, 0xe8e0d0, 0x3a3a3a, 0xa8502a])); px += t + 0.003; }
        const ty = table(); for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) A('bookF', CG.box, GM('w'), x - 1.4 + k * 0.25, ty + 0.02 + j * 0.03, zm, 0.17, 0.028, 0.24, R(-0.1, 0.1), P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060]));
        riser(0x4a3424); for (let k = 0; k < 6; k++) A('bookS', CG.box, GM('w'), x - 2.2 + k * 0.6, yw + 0.13, zw, 0.18, 0.26, 0.04, R(-0.3, 0.3), P([0x7a1c2a, 0x1d3f7a, 0x2a5a3a, 0xd8b060, 0xe8e0d0])); } }
    else if (N === 'GUITARS') {
      for (let k = 0; k < 5; k++) { guitar(x - 2.3 + k * 0.62, 1.35, zW + 0.05, [0xffffff, 0xe0302a, 0x2a2a2a, 0xf2c890, 0x2a6ac8][k]); A('hook', CG.box, Mz.steel, x - 2.3 + k * 0.62, 2.15, zW + 0.03, 0.03, 0.03, 0.06); }
      for (const [px, w, h] of [[x + 0.55, 0.6, 0.5], [x - 0.2, 0.5, 0.42]]) { box('amp', px, 0, zW + 0.2, w, h, 0.28, 0x1a1a1a); A('ampG', CG.box, texM('ampGrille', 64, 48, (g, w2, h2) => { g.fillStyle = '#2a2622'; g.fillRect(0, 0, w2, h2); g.fillStyle = 'rgba(200,190,170,.25)'; for (let i = 0; i < w2; i += 3) g.fillRect(i, 0, 1, h2); for (let j = 0; j < h2; j += 3) g.fillRect(0, j, w2, 1); g.fillStyle = '#d8c8a0'; g.fillRect(4, 4, 18, 5); }, {roughness:0.9}), px, h * 0.42, zW + 0.345, w - 0.06, h * 0.7, 0.005);
        A('ampTop', CG.box, GM('w'), px, h - 0.03, zW + 0.345, w - 0.04, 0.05, 0.006, 0, 0xd8c8a0); }
      const ty = table(); for (let k = 0; k < 6; k++) { const px = x - 1.42 + k * 0.2; box('pedal', px, ty, zm, 0.1, 0.05, 0.14, P([0xd8201c, 0x2a8a3a, 0xf2c400, 0x1d4fb0, 0xf4f4f0])); A('knob', CG.cyl, GM('w'), px, ty + 0.06, zm - 0.03, 0.012, 0.02, 0.012, 0, 0x1a1a1a); }
      riser(0x2a1d18); for (const [k, c] of [[0, 0x2a6ac8], [1, 0xe0302a]]) { const px = x - 1.8 + k * 1.6; guitar(px, yw + 0.32, zw - 0.02, c); for (const sd of [-1, 1]) A('stand', CG.box, GM('w'), px + sd * 0.12, yw + 0.12, zw + 0.02, 0.02, 0.24, 0.02, 0, 0x1a1a1a); }
      box('amp', x - 0.55, yw, zw, 0.42, 0.34, 0.24, 0x1a1a1a); }
    else if (['DONUTS', 'KOLACHES', 'COFFEE'].includes(N)) {
      menuBoard(x - 0.7, 2.05, zW + 0.03, 2.6, 0.7, N === 'COFFEE' ? 'COFFEE' : N, N === 'DONUTS' ? ['Glazed 1.29  Choc 1.49', 'Dozen 12.99  Coffee 1.99'] : N === 'KOLACHES' ? ['Fruit 1.49  Sausage 1.99', 'Half dozen 8.49'] : ['Espresso 2.75  Latte 4.25', 'Cold brew 3.95'], '#2a1a14', '#ffd9a0');
      A('backBench', CG.box, GM('w'), x - 0.7, 0.45, zW + 0.3, 3.6, 0.9, 0.55, 0, 0xe8e2d8);
      for (let k = 0; k < 2; k++) { box('pot', x - 2.2 + k * 0.3, 0.9, zW + 0.3, 0.14, 0.2, 0.14, 0x1a1a1a); A('potG', CG.cyl, Mz.glass, x - 2.2 + k * 0.3, 1.04, zW + 0.36, 0.06, 0.12, 0.06, 0, undefined, flat); }
      for (let k = 0; k < 4; k++) box('boxPink', x + 0.4, 0.9 + k * 0.08, zW + 0.3, 0.32, 0.075, 0.3, N === 'DONUTS' ? 0xf4a6c0 : 0xf2ead8);
      glassCase(x - 2.3, x + 0.6, 0.55, 0.5, [0.7, 0.88]);
      const ICE = [0xf4a6c0, 0x5a3420, 0xf4f0e6, undefined, 0xf2c400, 0x7a4ab0];
      for (const ty of [0.7, 0.88]) for (let k = 0; k < 18; k++) { const px = x - 2.2 + k * 0.155, pz = zm + (k % 2 ? -0.1 : 0.08);
        if (N === 'DONUTS') donut(px, ty + 0.006, pz, ICE[(k + (ty > 0.8 ? 2 : 0)) % ICE.length]);
        else { A('pastry', CG.sph, GM('w'), px, ty + 0.02, pz, 0.055, 0.025, 0.055, 0, 0xd8a050); A('jam', CG.sph, GM('g'), px, ty + 0.035, pz, 0.025, 0.012, 0.025, 0, P([0xb8202a, 0x5a2a6a, 0xf2c400, 0xf4f0e6])); } }
      if (N === 'COFFEE') { box('espresso', x - 1.2, 0.9, zW + 0.3, 0.7, 0.42, 0.45, 0xc9ccd0); for (const sd of [-0.2, 0.2]) A('grp', CG.cyl, GM('w'), x - 1.2 + sd, 1.0, zW + 0.55, 0.04, 0.05, 0.04, 0, 0x1a1a1a); for (let k = 0; k < 5; k++) A('cup', gd('cup', () => lathe([[0, 0], [0.3, 0], [0.38, 1], [0.36, 1], [0.28, 0.08], [0, 0.08]])), GM('g'), x - 0.6 + k * 0.08, 1.32 + 0, zW + 0.3, 0.12, 0.1, 0.12, 0, 0xffffff); }
      riser(0xf2ead8); if (N === 'DONUTS') { for (let k = 0; k < 3; k++) box('boxPink', x - 0.4, yw + k * 0.09, zw, 0.34, 0.085, 0.28, 0xf4a6c0); A('tray', CG.cyl, Mz.steel, x - 1.6, yw + 0.12, zw, 0.2, 0.01, 0.13); A('stand', CG.cyl, GM('w'), x - 1.6, yw + 0.06, zw, 0.03, 0.12, 0.03, 0, 0xc9ccd0);
          for (let k = 0; k < 6; k++) donut(x - 1.72 + (k % 3) * 0.11, yw + 0.125, zw + (k < 3 ? -0.05 : 0.06), ICE[k % 6]); }
      else for (let k = 0; k < 7; k++) { A('pastry', CG.sph, GM('w'), x - 2.1 + k * 0.45, yw + 0.025, zw, 0.06, 0.03, 0.06, 0, 0xd8a050); A('jam', CG.sph, GM('g'), x - 2.1 + k * 0.45, yw + 0.04, zw, 0.028, 0.014, 0.028, 0, P([0xb8202a, 0x5a2a6a, 0xf2c400])); } }
    else if (['TACOS', 'BBQ', 'PIZZA', 'DINER', 'PHO'].includes(N)) {
      const MENU = {TACOS:['Al pastor 2.75  Carnitas 2.75', 'Barbacoa 3.25  Burrito 8.99'], BBQ:['Brisket /lb 24  Ribs 19', 'Sausage 6  Sides 4'], PIZZA:['Slice 3.50  Pie 16', 'Pepperoni  Margherita'], DINER:['Burger 9.50  Pancakes 7', 'Pie 4.50  Shake 5.50'], PHO:['Pho tai 12  Pho ga 11', 'Spring rolls 6  Boba 5']}[N];
      menuBoard(x - 0.7, 2.05, zW + 0.03, 2.6, 0.7, N === 'TACOS' ? 'TAQUERIA' : N === 'PHO' ? 'PHO 88' : N, MENU, N === 'TACOS' ? '#1d4a2a' : N === 'BBQ' ? '#2a1a12' : N === 'PHO' ? '#7a1418' : '#1d1f22', '#fff2c8');
      const ct = counter(x - 2.45, x + 0.3, N === 'DINER' ? 0xc8201c : N === 'BBQ' ? 0x5a3a24 : 0x6a4a32, N === 'DINER' ? 0xe8e8e8 : 0xd8d2c6);
      A('backBench', CG.box, GM('w'), x - 0.7, 0.45, zW + 0.3, 3.6, 0.9, 0.55, 0, 0xc9ccd0);   // stainless back line
      if (N === 'PIZZA') { box('oven', x - 1.6, 0.9, zW + 0.3, 1.1, 0.7, 0.55, 0x8a3a2a); A('ovenMouth', CG.box, Mz.lampOn, x - 1.6, 1.18, zW + 0.58, 0.5, 0.22, 0.01, 0, undefined, flat); A('ovenFire', CG.box, toon(0xff7a20, {emissive:0xff5a10, emissiveIntensity:0.8}), x - 1.6, 1.12, zW + 0.585, 0.4, 0.08, 0.008);
        for (let k = 0; k < 3; k++) pizza(x - 2.1 + k * 0.6, ct, zm, 0.2); for (let k = 0; k < 5; k++) box('pizzaBox', x + 0.5, 0.9 + k * 0.05, zW + 0.3, 0.42, 0.045, 0.42, 0xf4f0e6);
        riser(0x8a3a2a); for (let k = 0; k < 2; k++) { pizza(x - 1.9 + k * 1.4, yw + 0.12, zw, 0.16); A('stand', CG.cyl, GM('w'), x - 1.9 + k * 1.4, yw + 0.06, zw, 0.02, 0.12, 0.02, 0, 0xc9ccd0); } box('pizzaBox', x - 0.5, yw, zw, 0.42, 0.045, 0.28, 0xf4f0e6); }
      if (N === 'TACOS') { const sh = gd('taco', () => new THREE.CylinderGeometry(0.075, 0.075, 0.03, 14, 1, false, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(-Math.PI / 2));
        const taco = (px, py, pz, ry = 0) => { A('tacoS', sh, GM('w'), px, py + 0.075, pz, 1, 1, 1, ry, 0xf2c860); A('tacoF', CG.box, GM('w'), px, py + 0.078, pz, 0.12, 0.012, 0.022, ry, 0x5a3018); for (let k = 0; k < 3; k++) A('tacoT', CG.box, GM('w'), px + (k - 1) * 0.035, py + 0.086, pz, 0.025, 0.01, 0.018, ry, P([0x4a9a2a, 0xe8e0c8, 0xc8281c])); };
        for (let k = 0; k < 6; k++) { box('plate', x - 2.25 + k * 0.4, ct, zm, 0.26, 0.012, 0.2, 0xf4f4f0); for (let j = 0; j < 3; j++) taco(x - 2.33 + k * 0.4 + j * 0.08, ct + 0.01, zm, Math.PI / 2); }
        for (let k = 0; k < 4; k++) A('salsa', CG.cyl, GM('g'), x - 0.2 + (k % 2) * 0.08, ct + 0.03, zm + (k < 2 ? -0.1 : 0.1), 0.03, 0.05, 0.03, 0, [0xc8281c, 0x4a8a2a][k % 2]);
        for (let k = 0; k < 3; k++) box('meat', x - 1.6 + k * 0.5, 0.9, zW + 0.3, 0.4, 0.06, 0.25, [0xa8502a, 0x8a3a1a, 0x6a3a24][k]);
        A('trompo', CG.cyl, GM('w'), x + 0.2, 1.2, zW + 0.32, 0.12, 0.42, 0.12, 0, 0xb8582a); A('pine', CG.sph, GM('w'), x + 0.2, 1.46, zW + 0.32, 0.07, 0.09, 0.07, 0, 0xf2c400);
        riser(0x2a6a3a); for (let k = 0; k < 4; k++) { box('plate', x - 2.1 + k * 0.85, yw, zw, 0.3, 0.012, 0.22, 0xf4f4f0); for (let j = 0; j < 3; j++) taco(x - 2.19 + k * 0.85 + j * 0.09, yw + 0.01, zw, Math.PI / 2); }
        for (let k = 0; k < 3; k++) bottle(x - 2.4 + k * 1.2, yw, zw + 0.08, 0.025, 0.14, 0xd8201c, 0xf4f4f0); }
      if (N === 'BBQ') { box('smoker', x - 1.6, 0.9, zW + 0.3, 1.0, 0.5, 0.45, 0x1a1a1a); A('chimney', CG.cyl, GM('w'), x - 1.15, 1.7, zW + 0.25, 0.05, 0.6, 0.05, 0, 0x1a1a1a);
        const brisket = (px, py, pz) => { box('brisket', px, py, pz, 0.32, 0.08, 0.16, 0x2a1810); for (let k = 0; k < 4; k++) box('slice', px + 0.2 + k * 0.025, py, pz, 0.018, 0.07, 0.15, k % 2 ? 0xc87a6a : 0xb86a5a); };
        const ribs = (px, py, pz) => { box('ribs', px, py, pz, 0.36, 0.05, 0.13, 0x5a1e10); for (let k = 0; k < 6; k++) A('bone', CYLX(), GM('w'), px - 0.15 + k * 0.06, py + 0.03, pz + 0.075, 0.008, 0.008, 0.03, 0, 0xf2ead8); };
        for (let k = 0; k < 3; k++) { box('paper', x - 2.2 + k * 0.85, ct, zm, 0.6, 0.004, 0.4, 0xd8c8a0); if (k % 2) ribs(x - 2.2 + k * 0.85, ct + 0.004, zm); else brisket(x - 2.3 + k * 0.85, ct + 0.004, zm); }
        for (let k = 0; k < 5; k++) A('sausage', CYLX(), GM('g'), x - 0.05, ct + 0.025, zm - 0.12 + k * 0.06, 0.022, 0.022, 0.24, Math.PI / 2, 0x7a2a18);
        for (let k = 0; k < 6; k++) bottle(x - 0.4 + k * 0.1, 0.9, zW + 0.3, 0.03, 0.17, k % 2 ? 0x8a1a10 : 0xc8601a, 0xf4f4f0);
        riser(0x3a2418); box('paper', x - 1.2, yw, zw, 1.6, 0.004, 0.26, 0xd8c8a0); brisket(x - 1.8, yw + 0.004, zw); ribs(x - 0.8, yw + 0.004, zw); for (let k = 0; k < 4; k++) bottle(x + 0.2 + k * 0.12, yw, zw, 0.03, 0.17, 0x8a1a10, 0xf4f4f0); }
      if (N === 'DINER') { for (let k = 0; k < 4; k++) { A('stool', CG.cyl, Mz.steel, x - 2.2 + k * 0.6, 0.35, zm + 0.42, 0.03, 0.7, 0.03); A('stoolS', CG.cyl, GM('g'), x - 2.2 + k * 0.6, 0.72, zm + 0.42, 0.17, 0.07, 0.17, 0, 0xc8201c); }
        glassCase(x - 0.6, x + 0.25, 0.98, 0.4, [1.1, 1.24]); for (const ty of [1.1, 1.24]) for (let k = 0; k < 2; k++) { A('pie', CG.cyl, GM('w'), x - 0.45 + k * 0.4, ty + 0.025, zm, 0.13, 0.04, 0.13, 0, 0xd8a050); A('pieF', CG.cyl, GM('g'), x - 0.45 + k * 0.4, ty + 0.047, zm, 0.11, 0.006, 0.11, 0, P([0xb8202a, 0xf2e8c8, 0x5a2a6a])); }
        for (let k = 0; k < 3; k++) { const px = x - 2.1 + k * 0.6; A('shake', gd('shake', () => lathe([[0, 0], [0.25, 0], [0.12, 0.25], [0.2, 0.6], [0.4, 1], [0, 1]])), GM('g'), px, ct, zm, 0.16, 0.22, 0.16, 0, 0xf4f0f0); A('cream', CG.sph, GM('w'), px, ct + 0.225, zm, 0.035, 0.03, 0.035, 0, 0xffffff); A('cherry', CG.sph, GM('g'), px, ct + 0.26, zm, 0.012, 0.012, 0.012, 0, 0xc8101a); }
        for (const [k, c] of [[0, 0xc8281c], [1, 0xf2c400]]) bottle(x - 1.35 + k * 0.07, ct, zm - 0.1, 0.022, 0.15, c, c);
        riser(0xc8201c); for (let k = 0; k < 3; k++) { A('pie', CG.cyl, GM('w'), x - 2.0 + k * 0.9, yw + 0.025, zw, 0.14, 0.045, 0.14, 0, 0xd8a050); A('pieF', CG.cyl, GM('g'), x - 2.0 + k * 0.9, yw + 0.049, zw, 0.12, 0.006, 0.12, 0, [0xb8202a, 0xf2e8c8, 0x5a2a6a][k]); }
        A('shake', GD.shake, GM('g'), x + 0.6, yw, zw, 0.2, 0.28, 0.2, 0, 0xf4c0d0); }
      if (N === 'PHO') { for (let k = 0; k < 4; k++) bowl(x - 2.2 + k * 0.6, ct, zm, 0.3, 0xf4f4f0, 0xc8904a); for (let k = 0; k < 4; k++) { A('chop', CG.box, GM('w'), x - 2.0 + k * 0.6, ct + 0.006, zm + 0.12, 0.22, 0.008, 0.008, 0.2, 0x2a1a10); }
        for (let k = 0; k < 2; k++) { bottle(x - 0.3 + k * 0.08, ct, zm - 0.12, 0.025, 0.15, [0xd8201c, 0x3a1a10][k], 0x2a8a3a); }
        for (let k = 0; k < 3; k++) { A('lantern', CG.sph, toon(0xd8201c, {emissive:0x801010, emissiveIntensity:0.4}), x - 2.0 + k * 1.0, 2.95, zm, 0.16, 0.2, 0.16); A('lanternC', CG.cyl, GM('w'), x - 2.0 + k * 1.0, 3.3, zm, 0.006, 0.5, 0.006, 0, 0x1a1a1a); }
        for (let k = 0; k < 3; k++) A('pot', CG.cyl, Mz.steel, x - 1.8 + k * 0.6, 1.08, zW + 0.3, 0.17, 0.36, 0.17);
        riser(0x7a1418); bowl(x - 1.4, yw, zw, 0.42, 0xf4f4f0, 0xc8904a); bowl(x - 0.3, yw, zw, 0.34, 0x2a3a6a, 0xc8904a); for (let k = 0; k < 3; k++) A('boba', CG.cyl, Mz.glass, x + 0.5 + k * 0.15, yw + 0.08, zw, 0.04, 0.16, 0.04, 0, undefined, flat); } }
    else if (N === 'PHARMACY' || N === 'GROCERY' || N === 'HARDWARE') {
      shelves([0.3, 0.75, 1.2, 1.65, 2.1], 0.4);
      for (const y of [0.3, 0.75, 1.2, 1.65, 2.1]) for (let px = X0 + 0.08; px < X1 - 0.07; px += R(0.11, 0.15)) {
        if (N === 'PHARMACY') { if (Math.random() < 0.6) cartBox(px, y + 0.015, zW + 0.2, R(0.08, 0.12), R(0.1, 0.18), 0.12, P([0xffffff, 0xffffff, 0x1d6fb0, 0x2aa87a, 0xe8604a, 0xf2c400])); else bottle(px, y + 0.015, zW + 0.2, R(0.025, 0.04), R(0.1, 0.16), P([0xffffff, 0xd88a2a, 0x2a6ab0]), 0xf4f4f0); }
        else if (N === 'GROCERY') { if (y < 1.3) A('can', CG.cyl, GM('g'), px, y + 0.075, zW + 0.2, 0.04, 0.12, 0.04, 0, P([0xc8281c, 0x1d4fb0, 0xf2c400, 0x2a8a3a])); else cartBox(px, y + 0.015, zW + 0.2, 0.1, R(0.24, 0.3), 0.07, P([0xe8501a, 0xf2c400, 0x2a8a3a, 0xc8281c, 0x1d6fb0])); }
        else { if (y < 0.9) { A('paint', CG.cyl, GM('w'), px, y + 0.1, zW + 0.2, 0.08, 0.19, 0.08, 0, 0xc9ccd0); A('paintL', CG.cyl, GM('g'), px, y + 0.2, zW + 0.2, 0.08, 0.008, 0.08, 0, P([0xc8281c, 0x1d4fb0, 0xf2f2ee, 0x2a8a3a, 0xf2c400])); px += 0.06; } else cartBox(px, y + 0.015, zW + 0.2, 0.12, R(0.08, 0.16), 0.2, P([0xc8281c, 0xf2c400, 0x2a2a2a, 0x1d6fb0])); } }
      if (N === 'PHARMACY') { counter(x - 1.2, x + 0.3, 0xf2f2ee, 0xd8e4ea); const rx = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), stdMat({map:textTex('+', {w:64, h:64, bg:'#1d9a4a', color:'#fff'}), emissive:0x1d9a4a, emissiveIntensity:0.6})); rx.position.set(x - 2.3, 2.3, cz - 5.34); SB.add(rx);
        riser(0xf4f4f0); for (let k = 0; k < 4; k++) for (let j = 0; j < 4 - k; j++) cartBox(x - 2.0 + j * 0.16 + k * 0.08, yw + k * 0.13, zw, 0.14, 0.12, 0.1, P([0xffffff, 0x1d6fb0, 0x2aa87a])); for (let k = 0; k < 5; k++) bottle(x - 0.6 + k * 0.2, yw, zw, 0.04, 0.16, P([0xffffff, 0xd88a2a, 0x2a6ab0]), 0xf4f4f0); }
      else if (N === 'GROCERY') { box('fridge', x + 0.75, 0, zW + 0.3, 0.9, 2.1, 0.55, 0xe8e8e8); A('fridgeG', CG.box, Mz.glass, x + 0.75, 1.1, zW + 0.58, 0.82, 1.9, 0.006, 0, undefined, flat); A('fridgeL', CG.box, Mz.lampOn, x + 0.75, 1.1, zW + 0.31, 0.8, 1.88, 0.005, 0, undefined, flat);
        for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) bottle(x + 0.42 + k * 0.13, 0.35 + r * 0.45, zW + 0.4, 0.035, 0.2, P([0x2a8a3a, 0xc8281c, 0xf2c400, 0x1d6fb0, 0xf4f4f0]), 0xf4f4f0);
        riser(0x6a4a2a); const FR = [0xd8201c, 0xf28a1a, 0xf2d020, 0x6aa82a, 0x8a2a6a, 0xe8c840]; for (let k = 0; k < 6; k++) crate(x - 2.25 + k * 0.6, yw, zw, FR[k], 12);
        A('produceStand', CG.box, GM('w'), x - 0.7, 0.3, zm, 2.6, 0.6, 0.5, 0, 0x8a6a4a); for (let k = 0; k < 6; k++) crate(x - 1.8 + k * 0.44, 0.6, zm, FR[(k + 3) % 6], 8); }
      else { for (let k = 0; k < 9; k++) { const px = x - 2.4 + k * 0.27; A('tool', CG.box, GM('w'), px, 1.0, zW + 0.06, 0.03, 0.3, 0.03, 0, 0x8a5a2a); A('toolH', CG.box, Mz.steel, px, 1.17, zW + 0.06, 0.12, 0.04, 0.04); }
        riser(0x3a3d42); for (const sd of [-1, 1]) A('ladder', CG.box, GM('w'), x - 1.5 + sd * 0.2, yw + 0.8, zw, 0.04, 1.6, 0.06, 0, 0xc9ccd0); for (let k = 0; k < 6; k++) A('ladder', CG.box, GM('w'), x - 1.5, yw + 0.2 + k * 0.26, zw, 0.4, 0.03, 0.05, 0, 0xc9ccd0);
        for (let k = 0; k < 2; k++) cartBox(x - 0.3 + k * 0.7, yw, zw, 0.5, 0.22, 0.24, 0xc8201c); } }
    else if (N === 'LAUNDRY') {
      for (let k = 0; k < 6; k++) { washer(x - 2.25 + k * 0.62, 0, zW + 0.3); washer(x - 2.25 + k * 0.62, 0.9, zW + 0.3, 0x3a3d42); }
      const ty = table(x - 0.9, 1.6, 0.55, 0.85, 0xe8e8e2); for (let k = 0; k < 8; k++) cartBox(x - 1.55 + (k % 4) * 0.3, ty + Math.floor(k / 4) * 0.05, zm, 0.26, 0.045, 0.3, P([0x2a5aa8, 0xf4f4f0, 0xd8604a, 0x6a8a6a, 0xe8d8b0]));
      riser(0xd8e0e8); for (let k = 0; k < 2; k++) { A('basket', CG.cyl, GM('w'), x - 1.8 + k * 1.2, yw + 0.13, zw, 0.2, 0.26, 0.15, 0, [0x2a8ac8, 0xf2f2ee][k]); for (let j = 0; j < 3; j++) A('cloth', CG.sph, GM('w'), x - 1.8 + k * 1.2 + (j - 1) * 0.1, yw + 0.26, zw, 0.08, 0.05, 0.08, 0, P([0xd8604a, 0x2a5aa8, 0xf4f4f0])); }
      for (let k = 0; k < 3; k++) bottle(x + 0.1 + k * 0.22, yw, zw, 0.06, 0.26, [0xf28a1a, 0x2a8ac8, 0x8a2aa8][k], 0xf4f4f0); }
    else if (N === 'SKATE SHOP') {
      const DC = [0xd8201c, 0x1d4fb0, 0xf2c400, 0x2a8a3a, 0xf28a1a, 0x8a2aa8, 0x1a1a1a, 0xf4f4f0];
      for (let r = 0; r < 2; r++) for (let k = 0; k < 9; k++) { deck(x - 2.45 + k * 0.29, 0.95 + r * 0.9, zW + 0.04, DC[(k + r * 3) % 8]); A('hook', CG.box, Mz.steel, x - 2.45 + k * 0.29, 1.37 + r * 0.9, zW + 0.03, 0.02, 0.02, 0.05); }
      A('rail', CG.cyl, Mz.steel, x + 0.6, 1.6, zW + 0.3, 0.012, 1.2, 0.012); for (let k = 0; k < 5; k++) { const hz = extr('hoodie', (() => { const s = new THREE.Shape(); s.moveTo(-0.16, -0.3); s.lineTo(0.16, -0.3); s.lineTo(0.16, 0.12); s.lineTo(0.28, 0.02); s.lineTo(0.32, 0.08); s.lineTo(0.18, 0.24); s.lineTo(0.06, 0.28); s.lineTo(-0.06, 0.28); s.lineTo(-0.18, 0.24); s.lineTo(-0.32, 0.08); s.lineTo(-0.28, 0.02); s.lineTo(-0.16, 0.12); s.lineTo(-0.16, -0.3); return s; })(), 0.03);
        A('hoodie', hz, GM('w'), x + 0.6, 1.28, zW + 0.12 + k * 0.08, 0.9, 0.9, 0.9, Math.PI / 2, P([0x1a1a1a, 0x7a8a9a, 0xd8201c, 0x2a5a3a, 0xf2e8d0])); }
      const ty = table(); for (let k = 0; k < 4; k++) { cartBox(x - 1.4 + k * 0.33, ty, zm, 0.28, 0.1, 0.18, [0xf28a1a, 0x1a1a1a, 0xf4f4f0, 0xd8201c][k]); A('helmet', CG.hem, GM('g'), x - 1.3 + k * 0.33, ty + 0.1, zm, 0.1, 0.09, 0.12, 0, P([0x1a1a1a, 0xd8201c, 0xf4f4f0])); }
      riser(0x1a1a1a); for (let k = 0; k < 3; k++) deck(x - 2.0 + k * 1.05, yw, zw, DC[k * 2], true);
      for (let k = 0; k < 2; k++) { cartBox(x + 0.6 + k * 0.08, yw, zw - 0.06 + k * 0.1, 0.11, 0.1, 0.26, 0xf4f4f0); } }
    else if (N === 'BOOTS') {
      shelves([0.3, 0.8, 1.3, 1.8], 0.38, 0x6a4a32); const BC2 = [0x6a3a1a, 0x3a2414, 0x8a5a2a, 0x1a1210, 0xa8703a];
      for (const y of [0.3, 0.8, 1.3]) for (let k = 0; k < 7; k++) boot(X0 + 0.25 + k * 0.53, y + 0.015, zW + 0.15, BC2[(k + Math.round(y * 3)) % 5], Math.PI / 2 * 0 + 0.3, 1);
      for (let k = 0; k < 6; k++) hat(X0 + 0.35 + k * 0.62, 2.12, zW + 0.2, P([0xd8c8a0, 0x3a2a1a, 0xf2ead8, 0x6a4a2a]));
      const ty = table(); for (let k = 0; k < 4; k++) cartBox(x - 1.4 + k * 0.33, ty + (k % 2) * 0.13, zm, 0.3, 0.13, 0.2, 0xc8883a);
      riser(0x4a2e1a); for (let k = 0; k < 3; k++) { boot(x - 2.1 + k * 0.95, yw, zw, BC2[k], 0.5, 1.2); boot(x - 1.95 + k * 0.95, yw, zw, BC2[k], 0.3, 1.2); } hat(x + 0.85, yw + 0.012, zw, 0xd8c8a0); }
    else if (N === 'NAILS') {
      for (let r = 0; r < 7; r++) { A('rack', CG.box, GM('w'), x - 1.4, 1.0 + r * 0.17, zW + 0.04, 2.3, 0.012, 0.07, 0, 0xf4f4f0); for (let k = 0; k < 24; k++) bottle(x - 2.5 + k * 0.095, 1.006 + r * 0.17, zW + 0.04, 0.016, 0.075, new THREE.Color().setHSL(((k * 7 + r * 13) % 24) / 24, 0.75, r % 3 ? 0.5 : 0.35).getHex(), 0x1a1a1a); }
      for (let k = 0; k < 2; k++) { const px = x - 2.0 + k * 1.4; A('mani', CG.box, GM('g'), px, 0.74, zm, 1.0, 0.04, 0.45, 0, 0xf4f4f0); A('mani', CG.box, GM('g'), px, 0.36, zm, 0.9, 0.72, 0.4, 0, 0xe8d8e8);
        A('lampArm', CG.cyl, GM('w'), px + 0.4, 0.95, zm - 0.1, 0.01, 0.4, 0.01, 0, 0x1a1a1a); A('lampHead', CG.cone, GM('w'), px + 0.4, 1.17, zm - 0.1, 0.07, 0.08, 0.07, 0, 0xf4f4f0); for (let j = 0; j < 4; j++) bottle(px - 0.3 + j * 0.06, 0.76, zm + 0.1, 0.016, 0.075, P([0xd8205a, 0xf28aa8, 0xb8102a, 0x8a2aa8]), 0x1a1a1a); }
      riser(0xf4d8e4); for (let k = 0; k < 12; k++) bottle(x - 2.3 + k * 0.12, yw, zw, 0.02, 0.09, new THREE.Color().setHSL(k / 12, 0.7, 0.5).getHex(), 0x1a1a1a);
      A('vase', CG.cyl, Mz.glass, x + 0.4, yw + 0.12, zw, 0.06, 0.24, 0.06, 0, undefined, flat); for (let k = 0; k < 5; k++) A('flower', CG.sph, GM('g'), x + 0.4 + R(-0.08, 0.08), yw + 0.3 + R(0, 0.08), zw + R(-0.05, 0.05), 0.045, 0.045, 0.045, 0, P([0xf28aa8, 0xffffff, 0xd8205a])); }
    else if (N === 'SHOES' || N === 'SPORTS') {
      const shoe = (px, py, pz, col, ry = 0, s = 1) => { A('sole', CG.box, GM('w'), px, py + 0.012 * s, pz, 0.09 * s, 0.025 * s, 0.26 * s, ry, 0xf4f4f0); A('upper', CG.sph, GM('g'), px, py + 0.04 * s, pz - 0.015 * s, 0.045 * s, 0.045 * s, 0.12 * s, ry, col);
        A('collar', CG.box, GM('g'), px, py + 0.07 * s, pz - 0.07 * s, 0.08 * s, 0.05 * s, 0.07 * s, ry, col); A('swoosh', CG.box, GM('w'), px + 0.046 * s, py + 0.045 * s, pz - 0.01 * s, 0.002, 0.012 * s, 0.1 * s, ry, 0xf4f4f0); };
      const SC = [0xd8201c, 0x1a1a1a, 0xf4f4f0, 0x1d4fb0, 0xf28a1a, 0x2a8a3a, 0x8a8a8a];
      if (N === 'SHOES') { for (let r = 0; r < 5; r++) { A('ledge', CG.box, GM('g'), x - 1.4, 0.4 + r * 0.38, zW + 0.12, 2.4, 0.02, 0.24, 0, 0xf4f4f0); for (let k = 0; k < 7; k++) shoe(x - 2.42 + k * 0.34, 0.41 + r * 0.38, zW + 0.12, SC[(k + r * 2) % 7], 0.5, 0.8); }
        for (let k = 0; k < 9; k++) box('shoeBox', x + 0.3 + (k % 3) * 0.32, Math.floor(k / 3) * 0.13, zW + 0.25, 0.3, 0.12, 0.2, [0xf28a1a, 0x1a1a1a, 0xf4f4f0][k % 3]);
        const ty = table(x - 0.9, 1.4, 0.5, 0.5, 0xf4f4f0); for (let k = 0; k < 5; k++) shoe(x - 1.45 + k * 0.27, ty, zm, SC[k], 0.6 - k * 0.3);
        riser(0xf4f4f0); for (let k = 0; k < 4; k++) { const px = x - 2.1 + k * 0.95; A('plinth', CG.cyl, GM('g'), px, yw + 0.09, zw, 0.13, 0.18, 0.13, 0, 0x1a1a1a); shoe(px, yw + 0.18, zw, SC[k * 2 % 7], 0.5, 1.4); } }
      else { const ball = (px, py, pz, k, s = 1) => { const c = [0xe8701a, 0xf4f4f0, 0x8a4a2a, 0xf2e040][k]; A('ball', CG.sph, GM('g'), px, py + 0.11 * s * (k === 2 ? 0.7 : 1), pz, 0.11 * s, 0.11 * s * (k === 2 ? 0.65 : 1), 0.11 * s * (k === 2 ? 1 : 1), k === 2 ? 0 : R(0, 3), c);
          if (k === 0) A('seam', CG.box, GM('w'), px, py + 0.11 * s, pz, 0.222 * s, 0.006, 0.006, R(0, 3), 0x1a1a1a); if (k === 1) for (let j = 0; j < 3; j++) A('patch', CG.sph, GM('w'), px + R(-0.06, 0.06) * s, py + 0.11 * s + R(-0.06, 0.06) * s, pz + 0.095 * s, 0.035 * s, 0.035 * s, 0.02 * s, 0, 0x1a1a1a); };
        const jersey = extr('jersey', (() => { const s = new THREE.Shape(); s.moveTo(-0.2, -0.32); s.lineTo(0.2, -0.32); s.lineTo(0.2, 0.12); s.lineTo(0.3, 0.06); s.lineTo(0.34, 0.16); s.lineTo(0.2, 0.3); s.lineTo(0.07, 0.3); s.lineTo(0, 0.24); s.lineTo(-0.07, 0.3); s.lineTo(-0.2, 0.3); s.lineTo(-0.34, 0.16); s.lineTo(-0.3, 0.06); s.lineTo(-0.2, 0.12); s.lineTo(-0.2, -0.32); return s; })(), 0.02);
        for (let k = 0; k < 5; k++) { const px = x - 2.3 + k * 0.62, c = [0x1d3f7a, 0xc8201c, 0x1a1a1a, 0xf4f4f0, 0x2a8a3a][k]; A('jersey', jersey, GM('w'), px, 1.75, zW + 0.04, 1, 1, 1, 0, c); A('jerseyN', CG.box, GM('w'), px, 1.72, zW + 0.06, 0.12, 0.14, 0.004, 0, c === 0xf4f4f0 ? 0x1d3f7a : 0xf4f4f0); }
        for (let r = 0; r < 2; r++) { A('ledge', CG.box, GM('g'), x - 1.4, 0.35 + r * 0.45, zW + 0.15, 2.4, 0.03, 0.3, 0, 0x3a3d42); for (let k = 0; k < 9; k++) ball(x - 2.45 + k * 0.26, 0.365 + r * 0.45, zW + 0.15, (k + r) % 4, 0.9); }
        for (let k = 0; k < 3; k++) { A('dumb', CG.cyl, Mz.steel, x + 0.6, 0.1 + k * 0.25, zW + 0.25, 0.015, 0.3, 0.015); for (const sd of [-1, 1]) A('dumbW', CYLX(), GM('w'), x + 0.6 + sd * 0.12, 0.1 + k * 0.25, zW + 0.25, 0.06, 0.06, 0.05, Math.PI / 2, 0x1a1a1a); }
        const ty = table(); for (let k = 0; k < 4; k++) shoe(x - 1.4 + k * 0.3, ty, zm, SC[k + 1], 0.4);
        riser(0x1d3f7a); for (let k = 0; k < 4; k++) { const px = x - 2.1 + k * 0.95; A('plinth', CG.cyl, GM('g'), px, yw + 0.06, zw, 0.1, 0.12, 0.1, 0, 0xf4f4f0); ball(px, yw + 0.12, zw, k, 1.1); } } }
    else if (N === 'CINEMA') {
      const posters = [['STAR DRIFT', '#0a1a3a', '#7ad8ff'], ['THE LAST TIDE', '#3a1a0a', '#ffb060'], ['NIGHT CITY', '#1a0a2a', '#ff5ad8'], ['WILD SUN', '#2a2a0a', '#ffe060']];
      posters.forEach(([t, bg, fg], k) => { const pm = FZ['poster' + k] || (FZ['poster' + k] = stdMat({map:SIGNART.moviePoster(['space', 'tide', 'city', 'sun'][k], t, fg, {glow:k === 2}), emissive:0xffffff, emissiveIntensity:0.22}));
        const p = new THREE.Mesh(FZ.posterG || (FZ.posterG = new THREE.PlaneGeometry(0.62, 0.93)), pm); p.position.set(x - 2.25 + k * 0.78, 1.95, zW + 0.03); SB.add(p); A('posterFr', CG.box, Mz.alu, x - 2.25 + k * 0.78, 1.95, zW + 0.02, 0.68, 0.99, 0.02);
        for (let j = 0; j < 10; j++) A('bulb', CG.sph, Mz.lampOn, x - 2.25 + k * 0.78 + (j < 5 ? -0.34 : 0.34), 1.55 + (j % 5) * 0.2, zW + 0.05, 0.012, 0.012, 0.012, 0, undefined, flat); });
      counter(x - 2.4, x + 0.1, 0x7a1418, 0x1a1a1a);
      { const px = x - 1.9, py = 0.98; box('popBase', px, py, zm, 0.5, 0.12, 0.4, 0xc8201c); A('popGl', CG.box, Mz.glass, px, py + 0.33, zm, 0.48, 0.42, 0.38, 0, undefined, flat); box('popTop', px, py + 0.54, zm, 0.52, 0.1, 0.42, 0xc8201c);
        for (let k = 0; k < 40; k++) A('popcorn', CG.sph, GM('w'), px + R(-0.21, 0.21), py + 0.14 + R(0, 0.16), zm + R(-0.17, 0.17), 0.022, 0.02, 0.022, 0, P([0xfff2b8, 0xf8e8a0, 0xffffff])); A('popLight', CG.box, Mz.lampOn, px, py + 0.53, zm, 0.4, 0.01, 0.3, 0, undefined, flat); }
      const tub = (px, py, pz, s = 1) => { A('tub', gd('tub', () => lathe([[0, 0], [0.38, 0], [0.5, 1], [0, 1]], 16)), FZ.tubM || (FZ.tubM = stdMat({map:tex('tubStripes', 64, 16, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f4f4f0' : '#c8201c'; g.fillRect(k * 8, 0, 8, h); } }), roughness:0.6})), px, py, pz, 0.12 * s, 0.18 * s, 0.12 * s);
        for (let k = 0; k < 6; k++) A('popcorn', CG.sph, GM('w'), px + R(-0.04, 0.04) * s, py + 0.18 * s + R(0, 0.03) * s, pz + R(-0.04, 0.04) * s, 0.022 * s, 0.02 * s, 0.022 * s, 0, 0xfff2b8); };
      for (let k = 0; k < 4; k++) tub(x - 1.3 + k * 0.2, 0.98, zm);
      for (let k = 0; k < 4; k++) { A('cupD', gd('cup', () => lathe([[0, 0], [0.3, 0], [0.38, 1], [0.36, 1], [0.28, 0.08], [0, 0.08]])), GM('g'), x - 0.45 + k * 0.13, 0.98, zm + 0.1, 0.1, 0.2, 0.1, 0, [0xc8201c, 0x1d4fb0][k % 2]); A('lid', CG.cyl, GM('w'), x - 0.45 + k * 0.13, 1.19, zm + 0.1, 0.04, 0.01, 0.04, 0, 0xf4f4f0); }
      riser(0x4a0a10); for (let k = 0; k < 3; k++) tub(x - 2.0 + k * 0.35, yw, zw, 1.4);
      for (const px of [x - 0.3, x + 0.5]) { A('reel', gd('cylZ', () => new THREE.CylinderGeometry(1, 1, 1, 20).rotateX(Math.PI / 2)), Mz.steel, px, yw + 0.24, zw, 0.22, 0.22, 0.02); for (let k = 0; k < 5; k++) A('reelH', gd('cylZ', () => 0), GM('w'), px + Math.cos(k * 1.256) * 0.12, yw + 0.24 + Math.sin(k * 1.256) * 0.12, zw + 0.012, 0.04, 0.04, 0.01, 0, 0x1a1a1a); }
      box('ticket', x + 0.95, yw, zw, 0.08, 0.004, 0.18, 0xf2c400); }
    else if (N === 'FOOD COURT') {
      menuBoard(x - 0.7, 2.05, zW + 0.03, 2.6, 0.7, 'BURGERS & FRIES', ['Burger 6.99  Fries 2.99', 'Combo 9.49  Soda 1.99'], '#c8201c', '#fff4d0');
      const ct = counter(x - 2.45, x + 0.3, 0xf2c400, 0xe8e4dc);
      A('backBench', CG.box, GM('w'), x - 0.7, 0.45, zW + 0.3, 3.6, 0.9, 0.55, 0, 0xc9ccd0);
      for (let k = 0; k < 2; k++) { box('fryer', x - 2.1 + k * 0.5, 0.9, zW + 0.3, 0.42, 0.3, 0.45, 0xc9ccd0); A('oil', CG.box, GM('g'), x - 2.1 + k * 0.5, 1.21, zW + 0.3, 0.34, 0.01, 0.34, 0, 0xc8902a); }
      for (let k = 0; k < 4; k++) A('soda', CG.box, GM('g'), x + 0.2 + (k % 2) * 0.3, 1.15 + Math.floor(k / 2) * 0.01, zW + 0.3, 0.26, 0.5, 0.35, 0, [0x1a1a1a, 0xc8201c][k % 2]);
      const burger = (px, py, pz, s = 1) => { for (const [h, r, c, y] of [[0.022, 0.07, 0xd8a050, 0.011], [0.02, 0.072, 0x5a2a18, 0.033], [0.008, 0.075, 0xf2c400, 0.047], [0.008, 0.074, 0x4a9a2a, 0.054], [0.008, 0.07, 0xc8281c, 0.061]]) A('bgr', CG.cyl, GM('w'), px, py + y * s, pz, r * s, h * s, r * s, 0, c);
        A('bun', CG.hem, GM('g'), px, py + 0.066 * s, pz, 0.072 * s, 0.045 * s, 0.072 * s, 0, 0xd8a050); };
      const fries = (px, py, pz, s = 1) => { box('friesBox', px, py, pz, 0.08 * s, 0.1 * s, 0.05 * s, 0xc8201c); for (let k = 0; k < 9; k++) A('fry', CG.box, GM('w'), px + R(-0.03, 0.03) * s, py + (0.12 + R(0, 0.03)) * s, pz + R(-0.015, 0.015) * s, 0.008 * s, 0.07 * s, 0.008 * s, R(0, 1), 0xf2c84a); };
      for (let k = 0; k < 3; k++) { const px = x - 2.0 + k * 0.75; box('trayR', px, ct, zm, 0.45, 0.015, 0.32, 0xc8201c); burger(px - 0.1, ct + 0.015, zm); fries(px + 0.1, ct + 0.015, zm - 0.05); A('cupD', GD.cup || gd('cup', () => lathe([[0, 0], [0.3, 0], [0.38, 1], [0.36, 1], [0.28, 0.08], [0, 0.08]])), GM('g'), px + 0.12, ct + 0.015, zm + 0.08, 0.08, 0.16, 0.08, 0, 0xf4f4f0); }
      riser(0xf2c400); burger(x - 1.8, yw, zw, 2.4); fries(x - 0.9, yw, zw, 2.2); A('cupD', GD.cup, GM('g'), x - 0.2, yw, zw, 0.16, 0.34, 0.16, 0, 0xc8201c); A('straw', CG.cyl, GM('w'), x - 0.18, yw + 0.4, zw, 0.008, 0.16, 0.008, 0, 0xf4f4f0); }
    else if (N === 'TECH') {
      const scr = FZ.scrM || (FZ.scrM = new THREE.MeshBasicMaterial({map:tex('screen', 64, 96, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#3a6ad8'); gr.addColorStop(1, '#a83ad8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) { g.fillStyle = `hsl(${(r * 4 + c) * 37 % 360},70%,60%)`; g.fillRect(6 + c * 14, 18 + r * 15, 10, 10); } g.fillStyle = 'rgba(255,255,255,.8)'; g.font = 'bold 11px Arial'; g.textAlign = 'center'; g.fillText('9:41', w / 2, 12); })}));
      const tv = FZ.tvM || (FZ.tvM = new THREE.MeshBasicMaterial({map:tex('tvScreen', 160, 90, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a8ad8'); gr.addColorStop(0.6, '#f2a060'); gr.addColorStop(1, '#3a2a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.fillStyle = '#1a2a3a'; g.beginPath(); g.moveTo(0, h); g.lineTo(40, 50); g.lineTo(70, 62); g.lineTo(110, 40); g.lineTo(w, 66); g.lineTo(w, h); g.fill(); g.fillStyle = '#ffe8a0'; g.beginPath(); g.arc(120, 30, 10, 0, 7); g.fill(); })}));
      for (let k = 0; k < 3; k++) { const px = x - 2.1 + k * 0.95, w = [0.85, 1.0, 0.85][k], h = w * 0.56; A('tvBody', CG.box, GM('g'), px, 1.85, zW + 0.04, w, h, 0.04, 0, 0x111214); A('tvScr', CG.box, tv, px, 1.85, zW + 0.062, w - 0.03, h - 0.03, 0.002, 0, undefined, flat); }
      for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) { const px = x - 2.35 + k * 0.4, py = 0.75 + r * 0.42; A('phStand', CG.box, GM('w'), px, py - 0.12, zW + 0.15, 0.08, 0.02, 0.08, 0, 0xf4f4f0); A('phone', CG.box, GM('g'), px, py, zW + 0.15, 0.075, 0.155, 0.009, 0, [0x1a1a1a, 0xd8d8dc, 0x2a4a7a][k % 3]); A('phScr', CG.box, scr, px, py, zW + 0.155, 0.067, 0.142, 0.002, 0, undefined, flat); }
      A('ledgeT', CG.box, GM('g'), x - 1.3, 0.6, zW + 0.15, 2.4, 0.03, 0.3, 0, 0xf4f4f0); A('ledgeT', CG.box, GM('g'), x - 1.3, 1.02, zW + 0.15, 2.4, 0.03, 0.3, 0, 0xf4f4f0);
      const ty = table(x - 0.9, 1.6, 0.6, 0.84, 0xf4f4f0);
      const lapS = gd('lapScr', () => new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).rotateX(-0.25));
      for (let k = 0; k < 3; k++) { const px = x - 1.4 + k * 0.5; A('lapBase', CG.box, Mz.alu, px, ty + 0.008, zm + 0.05, 0.34, 0.016, 0.23); A('lapLid', lapS, Mz.alu, px, ty + 0.016, zm - 0.065, 0.34, 0.22, 0.008); A('lapScr', lapS, tv, px, ty + 0.017, zm - 0.06, 0.32, 0.2, 0.003, 0, undefined, flat); }
      riser(0xf4f4f0); for (let k = 0; k < 5; k++) { const px = x - 2.2 + k * 0.55; A('phStand', CG.box, GM('w'), px, yw + 0.01, zw, 0.1, 0.02, 0.1, 0, 0x1a1a1a); A('phone', CG.box, GM('g'), px, yw + 0.12, zw, 0.08, 0.17, 0.01, 0.0, [0x1a1a1a, 0xd8d8dc, 0x2a4a7a][k % 3]); A('phScr', CG.box, scr, px, yw + 0.12, zw + 0.006, 0.072, 0.155, 0.002, 0, undefined, flat); }
      for (let k = 0; k < 2; k++) { A('headB', CG.torus, GM('g'), x + 0.65 + k * 0.35, yw + 0.17, zw, 0.08, 0.08, 0.08, 0, 0x1a1a1a); for (const sd of [-1, 1]) A('headC', CG.sph, GM('g'), x + 0.65 + k * 0.35 + sd * 0.08, yw + 0.12, zw, 0.03, 0.045, 0.03, 0, [0x1a1a1a, 0xd8201c][k]); } }
    else { shelves([0.3, 0.8, 1.3, 1.8]); for (const y of [0.3, 0.8, 1.3, 1.8]) for (let px = X0 + 0.1; px < X1 - 0.08; px += R(0.14, 0.2)) { const hh = R(0.12, 0.3); cartBox(px, y + 0.015, zW + 0.22, R(0.1, 0.15), hh, R(0.14, 0.24), P(GOODS0)); } table(); riser(); }
  }
  function shopFront(x, cz, name, i, opt = {}) {
    const Mz = fzM(), zg = cz - 5.3, zb = cz - 6.78, zd = cz - 5.62, al = Mz.alu, col = [0xa8131f, 0x1d4f9f, 0x1d6f3a, 0x2a2a2a, 0x7a3a1a][i % 5];
    const A = (key, mat, px, py, pz, sx, sy, sz, c, I = inst) => I.add(key, CG.box, mat, px, py, pz, sx, sy, sz, 0, c);
    // inside: floor, back wall, ceiling lights, shelving with goods, a display table
    const flr = FZ.shopFloor || (FZ.shopFloor = texMat(tex('shopFloor', 128, 128, (g, w, h) => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#e8e4dc' : '#c8c2b6'; g.fillRect(c * 32, r * 32, 32, 32); } g.fillStyle = 'rgba(0,0,0,.18)'; for (let k = 0; k <= 128; k += 32) { g.fillRect(k, 0, 1, h); g.fillRect(0, k, w, 1); } }), 5, 2, {roughness:0.35}));
    pl(x - 2.8, x + 2.8, zb, cz - 4.96, flr, 0.022);
    const wc = SHOPWALL[(i + name.length) % SHOPWALL.length]; bx(5.6, 3.6, 0.04, x, 1.8, zb + 0.02, toon(wc, {emissive:wc, emissiveIntensity:0.06, roughness:0.9}));
    for (const lx of [-1.4, 1.0]) A('sfLight', Mz.lampOn, x + lx, 3.575, cz - 6.05, 1.5, 0.025, 0.28, undefined, flat);
    shopGoods(name, x, cz, zb);
    // the display window: bulkhead, glass, aluminium frame and transom; the door's vestibule to the right
    A('sfTile', Mz.tile, x - 0.7, 0.24, zg + 0.08, 4.2, 0.48, 0.22);
    A('fzGlass', Mz.glass, x - 0.7, 1.6, zg, 4.14, 2.24, 0.006, undefined, flat); A('fzGlass', Mz.glass, x, 3.15, zg, 5.54, 0.74, 0.006, undefined, flat);
    for (const [px, w] of [[x - 2.77, 0.06], [x - 0.7, 0.05], [x + 1.4, 0.07], [x + 2.77, 0.06]]) A('sfAlu', al, px, 1.79, zg, w, 3.58, 0.09);
    for (const [py, h, cx2, w] of [[0.5, 0.05, x - 0.7, 4.2], [2.75, 0.09, x, 5.6], [3.56, 0.06, x, 5.6]]) A('sfAlu', al, cx2, py, zg, w, h, 0.09);
    A('fzGlass', Mz.glass, x + 1.4, 1.6, (zg + zd) / 2, 0.006, 2.24, zd - zg < 0 ? zg - zd : zd - zg, undefined, flat);   // side light of the vestibule
    A('sfTile', Mz.tile, x + 1.4, 0.24, (zg + zd) / 2, 0.1, 0.48, zg - zd);
    A('sfAlu', al, x + 2.1, 2.735, (zg + zd) / 2, 1.4, 0.04, zg - zd);   // vestibule soffit
    A('sfTile', Mz.tile, x + 2.1, 0.012, (zg + zd) / 2 + 0.05, 1.4, 0.024, zg - zd + 0.1);
    // the door: stiles and rails, glass, kick plate, a pull bar; a small opening-hours decal
    const dx = x + 2.1; A('fzGlass', Mz.glass, dx, 1.36, zd, 1.16, 2.62, 0.006, undefined, flat);
    for (const [px, py, w, h] of [[dx - 0.6, 1.36, 0.09, 2.72], [dx + 0.6, 1.36, 0.09, 2.72], [dx, 2.67, 1.3, 0.1], [dx, 0.14, 1.3, 0.28]]) A('sfAlu', al, px, py, zd, w, h, 0.07);
    A('fzSteel', Mz.steel, dx, 0.14, zd + 0.04, 1.1, 0.22, 0.006); A('fzSteel', Mz.steel, dx - 0.42, 1.1, zd + 0.09, 0.03, 0.75, 0.03);
    for (const py of [0.78, 1.42]) A('fzSteel', Mz.steel, dx - 0.42, py, zd + 0.05, 0.025, 0.025, 0.08);
    const open = new THREE.Mesh(FZ.openG || (FZ.openG = new THREE.PlaneGeometry(0.62, 0.24)), FZ.openM || (FZ.openM = new THREE.MeshBasicMaterial({map:textTex('OPEN', {w:128, h:48, bg:'#14060a', color:'#ff3a4a'}), toneMapped:false})));
    open.position.set(x - 2.0, 2.35, zg - 0.04); SB.add(open);
    const hrs = new THREE.Mesh(FZ.hrsG || (FZ.hrsG = new THREE.PlaneGeometry(0.3, 0.2)), FZ.hrsM || (FZ.hrsM = stdMat({map:textTex(['OPEN', '7am-9pm'], {w:96, h:64, bg:'#ffffff', color:'#222'}), transparent:true, opacity:0.85})));
    hrs.position.set(dx + 0.2, 1.55, zd + 0.006); SB.add(hrs);
    // awning: striped canvas on a sloping frame with a valance
    const aw = FZ['awn' + col] || (FZ['awn' + col] = texMat(tex('awnS' + col, 128, 32, (g, w, h) => { for (let k = 0; k < 8; k++) { g.fillStyle = k % 2 ? '#f4f2ea' : '#' + col.toString(16).padStart(6, '0'); g.fillRect(k * 16, 0, 16, h); } noiseOverlay(g, w, h, 0.05, 1); }), 3, 1, {roughness:0.85}));
    const ang = Math.atan2(0.55, 1.25), L = Math.hypot(0.55, 1.25), cv = mesh(CG.box, aw, SB, x, 3.3, cz - 4.95 + 0.625); cv.scale.set(5.6, 0.025, L); cv.rotation.x = ang;
    const vl = mesh(CG.box, aw, SB, x, 2.9, cz - 3.7); vl.scale.set(5.6, 0.24, 0.02);
    for (const sd of [-1, 1]) { const arm = mesh(CG.box, al, SB, x + sd * 2.78, 3.3, cz - 4.95 + 0.625); arm.scale.set(0.035, 0.035, L); arm.rotation.x = ang; }
    A('sfAlu', al, x, 3.02, cz - 3.71, 5.6, 0.035, 0.035);
    // raised sign panel and three gooseneck lamps over it
    if (opt.noSign) return;
    A('sfSignBk', toon(0x1e2023, {roughness:0.5}), x, 4.75, cz - 4.9, 5.0, 1.0, 0.1);
    const sg = new THREE.Mesh(FZ.sgG || (FZ.sgG = new THREE.PlaneGeometry(4.8, 0.86)), shopSign(name)); sg.position.set(x, 4.75, cz - 4.845); SB.add(sg);
    for (const lx of [-1.7, 0, 1.7]) { A('sfLampArm', Mz.rail, x + lx, 5.62, cz - 4.72, 0.035, 0.035, 0.5); A('sfLampArm', Mz.rail, x + lx, 5.55, cz - 4.47, 0.035, 0.15, 0.035);
      const sh = mesh(CG.cyl, Mz.rail, SB, x + lx, 5.45, cz - 4.47); sh.scale.set(0.11, 0.08, 0.11); A('sfLight', Mz.lampOn, x + lx, 5.405, cz - 4.47, 0.15, 0.01, 0.15, undefined, flat); }
  }
  function palm(x, z, h) { const g = VEG.palm({kind:'fan', h}); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; bake(g); E.circle(x, z, 0.35); } // fan palms
  // flat roof of a mid-rise: membrane with seams and drains, brick parapet with metal coping, two packaged A/C units on curbs (louvred casing, fan grilles, duct drop),
  // mushroom exhaust fans, vent stacks and an access hatch
  function roofKit(x, y, z, W, D, s, o = {}) {
    const R = M.roofKit || (M.roofKit = (() => {
      const mem = texMat(tex('roofMem', 256, 256, (g, w, h) => { g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.08, 2);
        for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(90,85,78,.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x + 2, 0, 1, h); }
        for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(80,74,64,${rand(0.05, 0.14)})`; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(10, 40), rand(6, 22), rand(0, 3), 0, 7); g.fill(); } }), 3, 3, {roughness:0.95});
      const casing = texMat(tex('hvacSide', 256, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#d9dcdf'); gr.addColorStop(1, '#b4b8bc'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (let x = 0; x < w; x += 128) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x, 0, 2, h); }
        for (let y = 26; y < h - 14; y += 6) { g.fillStyle = '#7a7e84'; g.fillRect(12, y, 104, 3); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(12, y + 3, 104, 1); g.fillStyle = '#7a7e84'; g.fillRect(140, y, 104, 3); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(140, y + 3, 104, 1); }
        g.fillStyle = '#eef0f2'; g.fillRect(150, 8, 40, 12); g.fillStyle = '#1d5fb0'; g.fillRect(152, 10, 14, 8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, h - 4, w, 4);
        for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(120,80,40,.18)'; g.fillRect(rand(0, w), rand(h * 0.5, h), 2, rand(8, 30)); } }), 1, 1, {roughness:0.45, metalness:0.35});
      const fan = texMat(tex('hvacTop', 256, 128, (g, w, h) => { g.fillStyle = '#c4c8cc'; g.fillRect(0, 0, w, h);
        for (const cxx of [w * 0.27, w * 0.73]) { g.fillStyle = '#2a2d31'; g.beginPath(); g.arc(cxx, h / 2, 50, 0, 7); g.fill();
          for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28; g.fillStyle = '#5a5e64'; g.beginPath(); g.ellipse(cxx + Math.cos(a) * 22, h / 2 + Math.sin(a) * 22, 20, 8, a, 0, 7); g.fill(); }
          g.strokeStyle = '#9aa0a6'; g.lineWidth = 1.2; for (let r = 12; r <= 50; r += 9.5) { g.beginPath(); g.arc(cxx, h / 2, r, 0, 7); g.stroke(); } g.beginPath(); g.moveTo(cxx - 50, h / 2); g.lineTo(cxx + 50, h / 2); g.moveTo(cxx, h / 2 - 50); g.lineTo(cxx, h / 2 + 50); g.stroke();
          g.fillStyle = '#7a7e84'; g.beginPath(); g.arc(cxx, h / 2, 7, 0, 7); g.fill(); } }), 1, 1, {roughness:0.5, metalness:0.4});
      return {mem, casing, fan, curb:toon(0x4a4c50, {roughness:0.8}), alu:toon(0xc8ccd0, {metalness:0.75, roughness:0.3}), cope:toon(0xb0b4b8, {metalness:0.6, roughness:0.35}), duct:toon(0xa8acb0, {metalness:0.7, roughness:0.35}), pipe:toon(0x2a2c30, {roughness:0.6}),
        brick:M.brickPar || (M.brickPar = texMat(brickHQ(), 4, 0.25, {roughness:0.9}))};
    })());
    const yt = y + 0.02, hw = W / 2, hd = D / 2;
    bx(W, 0.12, D, x, y + 0.06, z, R.curb); pl(x - hw + 0.25, x + hw - 0.25, z - hd + 0.25, z + hd - 0.25, R.mem, y + 0.15);
    for (const [px, pz, w, d] of [[x, z - hd + 0.125, W, 0.25], [x, z + hd - 0.125, W, 0.25], [x - hw + 0.125, z, 0.25, D - 0.5], [x + hw - 0.125, z, 0.25, D - 0.5]]) { bx(w, 0.75, d, px, yt + 0.375, pz, o.par || R.brick, {cast:true}); bx(w + 0.08, 0.06, d + 0.08, px, yt + 0.78, pz, R.cope); }
    if (o.bare) return;
    for (const [ux, uz] of [[x + s * 2.6, z - 1.8], [x - s * 1.6, z + 2.0], ...(W > 20 ? [[x + s * W * 0.34, z + 1], [x - s * W * 0.33, z - 1]] : [])]) { const yb = y + 0.15;
      bx(2.5, 0.2, 1.6, ux, yb + 0.1, uz, R.curb); bx(2.3, 1.15, 1.4, ux, yb + 0.2 + 0.575, uz, R.casing, {cast:true});
      const top = pl(ux - 1.15, ux + 1.15, uz - 0.7, uz + 0.7, R.fan, yb + 1.355); top.castShadow = false;
      bx(0.7, 0.5, 0.5, ux - 1.5, yb + 0.25 + 0.2, uz, R.duct); bx(0.12, 0.12, 0.9, ux + 1.0, yb + 0.15, uz + 1.1, R.pipe); }
    for (const [fx, fz] of [[x - s * 4.6, z - 3.6], [x + s * 4.8, z + 3.4]]) { const yb = y + 0.15; mesh(CG.cyl, R.curb, SB, fx, yb + 0.12, fz).scale.set(0.42, 0.24, 0.42); mesh(CG.cyl, R.alu, SB, fx, yb + 0.42, fz).scale.set(0.2, 0.4, 0.2);
      const cap = mesh(CG.sph, R.alu, SB, fx, yb + 0.66, fz); cap.scale.set(0.5, 0.22, 0.5); cap.castShadow = true; }
    for (const [vx, vz] of [[x + s * 0.8, z + 4.4], [x - s * 3.8, z - 0.4], [x + s * 4.4, z + 0.6]]) mesh(CG.cyl, R.pipe, SB, vx, y + 0.15 + 0.3, vz).scale.set(0.06, 0.6, 0.06);
    { const hx = x - s * 4.2, hz = z + 3.6; bx(1.0, 0.36, 1.0, hx, y + 0.15 + 0.18, hz, R.curb); bx(1.05, 0.06, 1.05, hx, y + 0.15 + 0.39, hz, R.cope); }
  }
  function apartments(cx, cz) {
    for (const s of [-1, 1]) { const x = cx + s * 8, z = cz - 2, seed = cx * 0.7 + cz * 1.3 + s * 5.1, out = s > 0 ? '+x' : '-x', inn = s > 0 ? '-x' : '+x';
      fzBuilding({x, z, W:13, D:11, H:12, fh:3, num:2400 + (Math.abs(cx + cz) % 60) * 2 + (s > 0 ? 1 : 0), look:o => lookFor(seed + o.i * 3.1 + o.f * 17.7),
        faces:{'+z':[['W', 'B', 'D', 'B', 'W'], ['W', 'B', 'w', 'B', 'W']], '-z':[['W', 'B', 'W', 'B', 'W'], ['W', 'B', 'W', 'B', 'W']], [out]:[['W', 'B', 'B', 'W'], ['W', 'B', 'B', 'W']], [inn]:[['w', 'W', 'W', 'w'], ['w', 'W', 'W', 'w']]}});
      roofKit(x, 12, z, 13, 11, s); pl(x - 0.75, x + 0.75, z + 6.5, cz + 16, M.walk, 0.026); }
    pl(cx - 16, cx + 16, cz - 16, cz + 16, M.lawnBig, 0.02);
    for (const [lx, lz] of [[-5.5, 7.2], [5.5, 7.2], [0, 13.6]]) { const lb = new THREE.Mesh(PROP.litter(0x2a4a3a), PROP.mat()); lb.position.set(cx + lx, 0, cz + lz); lb.castShadow = true; SB.add(lb); E.circle(cx + lx, cz + lz, 0.3); }   // just the lawn, with litter baskets
    for (const px of [-5.2, 5.2]) palm(cx + px, cz + 15, 6);
  }
  // a park bench in the city's style: two powder-coated steel end frames (legs with foot pads, a seat rail, a raked back post, an armrest on its support),
  // a centre support under long seats, hardwood slats with a visible grain, the seat dipping slightly toward the back
  function parkBench(x, z, ry, o = {}) {
    const L = o.L || 1.8, back = o.back !== false, key = L + (back ? 'b' : 'n'), BG = M.benchG || (M.benchG = {});
    const G = BG[key] || (BG[key] = (() => { const K = BAPORT.Kit(), V = (a, b, c) => new THREE.Vector3(a, b, c), ends = [-L / 2 + 0.1, L / 2 - 0.1];
      const fr = (fx, arm) => { K.bar('iron', V(fx, 0.02, 0.23), V(fx, 0.42, 0.21), 0.045, 0.06); K.bar('iron', V(fx, 0.02, -0.23), V(fx, 0.42, -0.17), 0.045, 0.06);
        K.box('iron', fx, 0.012, 0.23, 0.07, 0.024, 0.1); K.box('iron', fx, 0.012, -0.23, 0.07, 0.024, 0.1); K.bar('iron', V(fx, 0.42, 0.25), V(fx, 0.4, -0.21), 0.045, 0.05); K.bar('iron', V(fx, 0.12, 0.225), V(fx, 0.12, -0.215), 0.03, 0.03);
        if (back) K.bar('iron', V(fx, 0.4, -0.2), V(fx, 0.88, -0.33), 0.045, 0.05);
        if (arm) { K.bar('iron', V(fx, 0.42, 0.22), V(fx, 0.64, 0.24), 0.035, 0.04); K.box('iron', fx, 0.655, 0.0, 0.065, 0.03, 0.52); K.geo('iron', new THREE.SphereGeometry(0.035, 10, 6), fx, 0.655, 0.26, 0, 0, 0, 1, 0.45, 1); } };
      ends.forEach(fx => fr(fx, back)); if (L > 1.6) fr(0, false);
      for (let k = 0; k < 5; k++) { const zz = 0.21 - k * 0.095, y = 0.455 - k * 0.006; K.box('wood', 0, y, zz, L, 0.035, 0.078, 0, [0.9, 0.12]); }
      if (back) for (const t of [0.34, 0.6, 0.86]) { const sl = new THREE.BoxGeometry(L, 0.095, 0.03); K.geo('wood', sl, 0, 0.4 + 0.48 * t, -0.2 - 0.13 * t + 0.035, -0.265); }   // along the raked back posts, just in front of them
      return K.build(); })());
    const wood = M.benchWood || (M.benchWood = (() => { const t = tex('benchWood', 256, 64, (g, w, h) => {   // oiled hardwood: warm ground, long grain lines, a few knots
        g.fillStyle = '#8a5530'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const y = Math.random() * h; g.strokeStyle = `rgba(${Math.random() < 0.5 ? '60,32,16' : '180,120,70'},${0.12 + Math.random() * 0.18})`; g.lineWidth = 0.6 + Math.random() * 1.4; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 1.5); g.stroke(); }
        for (let i = 0; i < 3; i++) { const x = Math.random() * w, y = Math.random() * h; g.fillStyle = 'rgba(50,26,12,.45)'; g.beginPath(); g.ellipse(x, y, 5, 2.2, 0, 0, 7); g.fill(); }
        noiseOverlay(g, w, h, 0.06, 1); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return stdMat({map:t, roughness:0.62}); })());
    const MB = {wood, iron:M.benchIron || (M.benchIron = toon(0x1f2326, {metalness:0.55, roughness:0.42}))};
    const g = new THREE.Group(); for (const k in G) { const m = new THREE.Mesh(G[k], MB[k]); m.castShadow = true; m.receiveShadow = true; g.add(m); }
    g.position.set(x, 0, z); g.rotation.y = ry; SB.add(g); return g;
  }
  function park(cx, cz) {
    pl(cx - 16, cx + 16, cz - 16, cz + 16, M.lawnBig, 0.02);
    const path = new THREE.Mesh(new THREE.RingGeometry(8.6, 9.9, 56), surf('concrete', 4, 4)); path.rotation.x = -Math.PI / 2; path.position.set(cx, 0.03, cz); scene.add(path);
    // outdoor basketball court: an asphalt apron, an acrylic playing surface with the regulation markings, two hoops on padded poles with an offset arm,
    // a glass backboard with the shooter's square, an orange rim and a white net, a low chain-link fence on the ends, benches and a ball on the court
    pl(cx - 8.2, cx + 8.2, cz - 5.4, cz + 5.4, surf('asphalt', 4, 3), 0.045);
    const ct = tex('courtHQ', 1024, 600, (g, w, h) => { const k = w / 30;   // 30 x 17.5 m texture units -> 1 px ~ 3 cm
      g.fillStyle = '#2f6a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b8603a'; g.fillRect(0.75 * k, 0.75 * k, w - 1.5 * k, h - 1.5 * k);
      noiseOverlay(g, w, h, 0.05, 2);
      const L = (f) => { g.strokeStyle = '#f4f4f0'; g.lineWidth = 0.08 * k; g.beginPath(); f(); g.stroke(); };
      const x0 = 0.75 * k, x1 = w - 0.75 * k, y0 = 0.75 * k, y1 = h - 0.75 * k, cy = h / 2;
      L(() => g.rect(x0, y0, x1 - x0, y1 - y0)); L(() => { g.moveTo(w / 2, y0); g.lineTo(w / 2, y1); }); L(() => g.arc(w / 2, cy, 1.8 * k, 0, 7));
      for (const sd of [-1, 1]) { const bxp = sd < 0 ? x0 : x1, dir = -sd, rx = bxp + dir * 1.575 * k;
        g.fillStyle = '#2a5a8a'; g.fillRect(Math.min(bxp, bxp + dir * 5.8 * k), cy - 2.45 * k, 5.8 * k, 4.9 * k);   // the key (paint)
        L(() => g.rect(Math.min(bxp, bxp + dir * 5.8 * k), cy - 2.45 * k, 5.8 * k, 4.9 * k)); L(() => g.arc(bxp + dir * 5.8 * k, cy, 1.8 * k, 0, 7));
        L(() => { g.moveTo(bxp, cy - 6.6 * k); g.lineTo(bxp + dir * 3 * k, cy - 6.6 * k); g.arc(rx, cy, 6.75 * k, dir > 0 ? -1.17 : Math.PI + 1.17, dir > 0 ? 1.17 : Math.PI - 1.17, dir < 0); g.lineTo(bxp, cy + 6.6 * k); });   // three-point line
        L(() => g.arc(rx, cy, 1.25 * k, dir > 0 ? -Math.PI / 2 : Math.PI / 2, dir > 0 ? Math.PI / 2 : Math.PI * 1.5)); }   // no-charge semicircle
      g.fillStyle = 'rgba(255,255,255,.85)'; g.font = `bold ${1.1 * k}px Arial`; g.textAlign = 'center'; g.fillText('HOUSTON PARKS', w / 2, cy - 2.6 * k); });
    pl(cx - 7.5, cx + 7.5, cz - 4.4, cz + 4.4, stdMat({map:ct, roughness:0.7}), 0.058);
    const poleM = toon(0x2a3a4a, {metalness:0.5, roughness:0.4}), padM = toon(0x1d3a6a, {roughness:0.8}), rimM = toon(0xe8601a, {metalness:0.5, roughness:0.35});
    const boardM = stdMat({color:0xeaf2f4, roughness:0.08, metalness:0.1, transparent:true, opacity:0.55}), netM = new THREE.MeshBasicMaterial({map:tex('net', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 2; for (let x = -64; x < 128; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, h); g.stroke(); g.beginPath(); g.moveTo(x + 64, 0); g.lineTo(x, h); g.stroke(); } }), transparent:true, side:THREE.DoubleSide, depthWrite:false});
    for (const s2 of [-1, 1]) { const px = cx + s2 * 8.0, bxp = cx + s2 * 6.4;
      mesh(CG.cyl, poleM, SB, px, 1.9, cz).scale.set(0.12, 3.8, 0.12); mesh(CG.box, padM, SB, px, 1.0, cz).scale.set(0.34, 1.8, 0.34); E.circle(px, cz, 0.25);
      mesh(CG.box, poleM, SB, (px + bxp) / 2, 3.55, cz).scale.set(Math.abs(px - bxp), 0.1, 0.12); mesh(CG.box, poleM, SB, (px + bxp) / 2 + s2 * 0.2, 3.2, cz).scale.set(Math.abs(px - bxp) * 0.7, 0.06, 0.08);   // offset arm with a brace
      const bd = new THREE.Mesh(CG.box, boardM); bd.scale.set(0.04, 1.05, 1.8); bd.position.set(bxp, 3.45, cz); SB.add(bd);
      for (const [w2, h2, y2, z2] of [[0.05, 1.08, 3.45, -0.9], [0.05, 1.08, 3.45, 0.9], [0.05, 0.05, 3.98, 0], [0.05, 0.05, 2.92, 0]]) mesh(CG.box, toon(0x111111), SB, bxp - s2 * 0.01, y2, cz + z2).scale.set(w2, h2, z2 ? 0.05 : 1.85);   // board frame
      for (const [y2, z2, ww, hh] of [[3.37, 0, 0.6, 0.04], [3.1, -0.29, 0.04, 0.55], [3.1, 0.29, 0.04, 0.55], [2.83, 0, 0.6, 0.04]]) mesh(CG.box, toon(0xe8601a), SB, bxp - s2 * 0.025, y2, cz + z2).scale.set(0.01, hh, ww);   // shooter's square
      const rx = bxp - s2 * 0.38; const rim = mesh(new THREE.TorusGeometry(0.225, 0.018, 6, 24), rimM, SB, rx, 3.05, cz); rim.rotation.x = Math.PI / 2; mesh(CG.box, rimM, SB, bxp - s2 * 0.08, 3.05, cz).scale.set(0.16, 0.03, 0.08);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.15, 0.42, 16, 1, true), netM); net.position.set(rx, 2.83, cz); SB.add(net); }
    // chain-link fence on the two ends, benches on the side, a ball
    const fenceM = stdMat({map:tex('chain', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#b8bcc0'; g.lineWidth = 2; for (let x = -64; x < 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 64, h); g.stroke(); g.beginPath(); g.moveTo(x + 64, 0); g.lineTo(x, h); g.stroke(); } }), transparent:true, alphaTest:0.3, side:THREE.DoubleSide, metalness:0.5, roughness:0.4});
    for (const s2 of [-1, 1]) { const fx = cx + s2 * 8.2, fm = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.4), fenceM); fm.material.map.repeat.set(10, 2.4); fm.material.map.wrapS = fm.material.map.wrapT = THREE.RepeatWrapping; fm.position.set(fx, 1.2, cz); fm.rotation.y = Math.PI / 2; SB.add(fm);
      for (let z2 = -5.4; z2 <= 5.4; z2 += 2.7) mesh(CG.cyl, toon(0x9aa0a4, {metalness:0.6}), SB, fx, 1.25, cz + z2).scale.set(0.04, 2.5, 0.04); { const rl = mesh(CG.cyl, toon(0x9aa0a4, {metalness:0.6}), SB, fx, 2.42, cz); rl.scale.set(0.03, 10.8, 0.03); rl.rotation.x = Math.PI / 2; } }
    for (const s2 of [-1, 1]) { parkBench(cx + s2 * 3.5, cz - 5.0, 0, {L:2.2, back:false}); E.box(cx + s2 * 3.5 - 1.1, cx + s2 * 3.5 + 1.1, cz - 5.2, cz - 4.8, 0.5); }
    { const ball = mesh(CG.sph, toon(0xd8601e, {roughness:0.7}), SB, cx + 2.2, 0.12, cz + 1.4); ball.scale.setScalar(0.12); }
    for (let i = 0; i < 4; i++) { const x = cx - 12 + i * 3; parkBench(x, cz + 13.5, Math.PI); E.box(x - 0.9, x + 0.9, cz + 13.25, cz + 13.8, 0.5); }
    // playground in a corner: rubber-mulch safety surface inside a timber edging, a play tower (green steel posts, plank deck, striped canopy, rails, a ladder, a panel game),
    // a yellow wave slide with side walls, an A-frame swing set with two belt seats and a toddler bucket on chains, a spring rider
    const px = cx + 12.6, pz = cz - 12.6, PGx = M.play || (M.play = (() => {
      const mulch = texMat(tex('mulch', 256, 256, (g, w, h) => { g.fillStyle = '#8a4a30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = pick(['#6a3420', '#a85a38', '#7a3e28', '#b8683e', '#5a2c1a']); g.save(); g.translate(rand(0, w), rand(0, h)); g.rotate(rand(0, 3)); g.fillRect(-3, -1, rand(4, 8), rand(1.5, 3)); g.restore(); } }), 3, 3, {roughness:1});
      const plank = texMat(tex('playPlank', 128, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(${rand(24, 32)},${rand(35, 45)}%,${rand(38, 46)}%)`; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, y + 15, w, 1); for (let k = 0; k < 4; k++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(rand(0, w), y + rand(2, 12), rand(16, 50), 1); } } }), 1, 1, {roughness:0.85});
      const canopy = texMat(tex('playCanopy', 128, 64, (g, w, h) => { for (let x = 0; x < w; x += 16) { g.fillStyle = (x / 16) % 2 ? '#f2c400' : '#d8301c'; g.fillRect(x, 0, 16, h); } g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 6); }), 2, 1, {roughness:0.55, side:THREE.DoubleSide});
      const panel = texMat(tex('playPanel', 128, 128, (g, w, h) => { g.fillStyle = '#1d6fb0'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f2f2ea'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g.fillStyle = (r + c) % 2 ? '#f2c400' : '#d8301c'; g.beginPath(); g.arc(28 + c * 36, 28 + r * 36, 13, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(14 + c * 36, 26 + r * 36, 28, 4); } }), 1, 1, {roughness:0.5});
      return {mulch, plank, canopy, panel, green:toon(0x2f8a4a, {metalness:0.35, roughness:0.45}), yellow:toon(0xf2c400, {roughness:0.35}), red:toon(0xd8301c, {roughness:0.4}), blue:toon(0x1d6fb0, {metalness:0.35, roughness:0.4}),
        steel:toon(0xa8acb0, {metalness:0.8, roughness:0.3}), rubber:toon(0x1c1d1f, {roughness:0.8}), edge:toon(0x8a6a48, {roughness:0.9})};
    })());
    pl(px - 3.3, px + 3.3, pz - 3.3, pz + 3.3, PGx.mulch, 0.05);
    for (const [ex, ez, ew, ed] of [[px, pz - 3.35, 6.8, 0.14], [px, pz + 3.35, 6.8, 0.14], [px - 3.35, pz, 0.14, 6.6], [px + 3.35, pz, 0.14, 6.6]]) bx(ew, 0.16, ed, ex, 0.08, ez, PGx.edge);
    { const tx = px - 1.3, tz = pz - 1.3, dy = 1.35, hs = 0.75;   // play tower
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { mesh(CG.cyl, PGx.green, SB, tx + a * hs, 1.45, tz + b * hs).scale.set(0.055, 2.9, 0.055); mesh(CG.sph, PGx.yellow, SB, tx + a * hs, 2.92, tz + b * hs).scale.setScalar(0.07); }
      bx(1.6, 0.08, 1.6, tx, dy, tz, PGx.plank, {cast:true}); E.box(tx - 0.85, tx + 0.85, tz - 0.85, tz + 0.85, dy + 0.05);
      const cp = mesh(PGx.cone || (PGx.cone = new THREE.ConeGeometry(1, 1, 4)), PGx.canopy, SB, tx, 3.25, tz); cp.scale.set(1.25, 0.65, 1.25); cp.rotation.y = Math.PI / 4; cp.castShadow = true;
      for (const [a, b, rot] of [[0, -1, 0], [-1, 0, 1]]) { const r1 = bx(rot ? 0.04 : 1.5, 0.04, rot ? 1.5 : 0.04, tx + a * hs, dy + 0.85, tz + b * hs, PGx.green); for (let k = -0.6; k <= 0.61; k += 0.2) mesh(CG.cyl, PGx.green, SB, tx + a * hs + (rot ? 0 : k), dy + 0.43, tz + b * hs + (rot ? k : 0)).scale.set(0.02, 0.82, 0.02); }
      const pn = bx(1.4, 0.75, 0.05, tx, dy + 0.48, tz + hs, PGx.panel); pn.castShadow = true;   // panel game on the front
      for (const s2 of [-0.3, 0.3]) { const st = bx(0.05, 1.5, 0.05, tx + hs + 0.2, 0.7, tz + s2, PGx.green); st.rotation.z = 0.27; }
      for (let k = 0; k < 5; k++) { const ry = 0.25 + k * 0.27, r = mesh(CG.cyl, PGx.steel, SB, tx + hs + 0.2 + (0.7 - ry) * 0.277, ry, tz); r.scale.set(0.022, 0.6, 0.022); r.rotation.x = Math.PI / 2; }
      // wave slide running south from the deck edge: bed + two side walls in segments, a flat run-out at the bottom
      const seg = [[0, dy], [0.7, dy - 0.45], [1.3, dy - 0.7], [1.9, dy - 1.05], [2.5, dy - 1.2], [2.95, 0.22], [3.25, 0.2]];
      for (let i = 0; i < seg.length - 1; i++) { const [z0, y0] = seg[i], [z1, y1] = seg[i + 1], L = Math.hypot(z1 - z0, y1 - y0), mz = tz + hs + (z0 + z1) / 2, my = (y0 + y1) / 2, ang = Math.atan2(y0 - y1, z1 - z0);
        const bed = mesh(CG.box, PGx.yellow, SB, tx, my, mz); bed.scale.set(0.62, 0.05, L + 0.02); bed.rotation.x = ang; bed.castShadow = true;
        for (const sx of [-0.33, 0.33]) { const wl = mesh(CG.box, PGx.yellow, SB, tx + sx, my + 0.12, mz); wl.scale.set(0.05, 0.26, L + 0.02); wl.rotation.x = ang; } }
      for (const sx of [-0.25, 0.25]) mesh(CG.cyl, PGx.green, SB, tx + sx, 0.3, tz + hs + 3.1).scale.set(0.04, 0.6, 0.04);
      E.box(tx - 0.4, tx + 0.4, tz + hs, tz + hs + 3.3, 0.6); }
    { const sx = px + 1.9, sz = pz - 0.2, beamY = 2.35, half = 1.45;   // A-frame swing set along z
      for (const e of [-1, 1]) { for (const lean of [-1, 1]) { const lg = mesh(CG.cyl, PGx.blue, SB, sx + lean * 0.42, beamY / 2, sz + e * half); lg.scale.set(0.055, beamY / Math.cos(0.36), 0.055); lg.rotation.z = -lean * 0.36; lg.castShadow = true; } E.circle(sx - 0.85, sz + e * half, 0.12); E.circle(sx + 0.85, sz + e * half, 0.12); }
      const bm = mesh(CG.cyl, PGx.blue, SB, sx, beamY, sz); bm.scale.set(0.065, half * 2 + 0.2, 0.065); bm.rotation.x = Math.PI / 2; bm.castShadow = true;
      for (const [oz, bucket] of [[-0.85, false], [0, false], [0.85, true]]) { const seatY = 0.5;
        for (const cz2 of [-0.22, 0.22]) mesh(CG.cyl, PGx.steel, SB, sx, (beamY + seatY) / 2, sz + oz + cz2).scale.set(0.012, beamY - seatY, 0.012);
        if (bucket) { const bk = mesh(CG.sph, PGx.red, SB, sx, seatY - 0.02, sz + oz); bk.scale.set(0.24, 0.17, 0.26); bk.castShadow = true; mesh(CG.box, PGx.rubber, SB, sx, seatY + 0.06, sz + oz).scale.set(0.34, 0.04, 0.4); }
        else { const st = mesh(CG.box, PGx.rubber, SB, sx, seatY, sz + oz); st.scale.set(0.2, 0.035, 0.5); st.castShadow = true; for (const e2 of [-0.22, 0.22]) mesh(CG.box, PGx.steel, SB, sx, seatY + 0.02, sz + oz + e2).scale.set(0.06, 0.05, 0.04); } } }
    { const rx = px + 0.2, rz = pz + 2.4;   // spring rider: coil + a little rocking horse
      for (let k = 0; k < 6; k++) { const ring = mesh(PGx.coil || (PGx.coil = new THREE.TorusGeometry(0.1, 0.018, 6, 12)), PGx.steel, SB, rx, 0.08 + k * 0.07, rz); ring.rotation.x = Math.PI / 2; }
      const body = mesh(CG.sph, PGx.red, SB, rx, 0.62, rz); body.scale.set(0.16, 0.16, 0.36); body.castShadow = true; const head = mesh(CG.sph, PGx.red, SB, rx, 0.86, rz + 0.3); head.scale.set(0.11, 0.14, 0.13);
      const sd = mesh(CG.box, PGx.yellow, SB, rx, 0.78, rz - 0.04); sd.scale.set(0.2, 0.04, 0.24); for (const e2 of [-1, 1]) mesh(CG.cyl, PGx.yellow, SB, rx + e2 * 0.09, 0.84, rz + 0.22).scale.set(0.015, 0.08, 0.015); E.circle(rx, rz, 0.3); }
    { const ball = mesh(CG.sph, toon(0xd8601e, {roughness:0.7}), SB, px - 2.6, 0.17, pz + 0.9); ball.scale.setScalar(0.12); }
    // water tower with the city name — landmark seen from far away
    const wx = cx - 11.5, wz = cz - 11.5, steel = toon(0xd8dce0, {metalness:0.5, roughness:0.4});
    for (const [a, b] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) { mesh(CG.cyl, steel, SB, wx + a, 9, wz + b).scale.set(0.2, 18, 0.2); E.circle(wx + a, wz + b, 0.3); }
    for (const y of [6, 12]) for (const s of [-1, 1]) { bx(4, 0.12, 0.12, wx, y, wz + s * 2, steel); bx(0.12, 0.12, 4, wx + s * 2, y, wz, steel); }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.2, 5, 32), stdMat({map:tex('wtower', 512, 128, (g, w, h) => { g.fillStyle = '#e8ecef'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); g.fillStyle = '#1d3f7a'; g.font = 'bold 54px Oswald, Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('HOUSTON', w / 4, h / 2); g.fillText('HOUSTON', 3 * w / 4, h / 2); g.fillStyle = 'rgba(90,70,50,.15)'; for (let i = 0; i < 30; i++) g.fillRect(rand(0, w), rand(h * 0.6, h), 1, rand(6, 30)); }), roughness:0.4, metalness:0.3}));
    tank.position.set(wx, 20.5, wz); tank.castShadow = true; scene.add(tank);
    mesh(CG.cone, steel, SB, wx, 24.2, wz).scale.set(4.4, 2.4, 4.4); mesh(CG.cyl, steel, SB, wx, 17.8, wz).scale.set(4.3, 0.4, 4.3);
    for (let i = 0; i < 26; i++) { const x = cx + rand(-15, 15), z = cz + rand(-15, 15), r = Math.hypot(x - cx, z - cz);
      if (r < 11.5 || Math.abs(x - cx) < 2 || Math.abs(z - cz) < 2 || Math.hypot(x - wx, z - wz) < 5.5 || Math.hypot(x - px, z - pz) < 5 || (z > cz + 12 && x < cx - 1)) continue;
      if (!VM.place(Math.random() < 0.6 ? 'A13' : 'A4', x, 0, z, rand(5.5, 7))) { inst.add('trunk', CG.trunk, M.bark, x, 1.6, z, 0.26, 3.2, 0.26); inst.add('crown', CG.blob, M.leaf, x, 4.2, z, 2.4, 2.1, 2.4, 0, pick([0x7db06a, 0x8aba70, 0x98c47c])); } E.circle(x, z, 0.5); E.bushes.push({x, z, r:1.6}); }
  }
  function school(cx, cz) { P._school = [cx, cz];
    pl(cx - 16, cx + 16, cz - 16, cz + 16, M.lawnBig, 0.02);
    const sl = o => ({blind:true, k:[0.3, 0.45, 0.6, 0.85][(((o.i * 7 + o.f * 3 + (cx | 0)) % 4) + 4) % 4]}), S3 = ['S', 'S', 'S'], S10 = Array(10).fill('S');   // classrooms: white venetian blinds at different heights
    fzBuilding({x:cx, z:cz - 6, W:30, D:9, H:6.4, fh:3.2, look:sl, hide:[[cx - 15, cx - 6, cz - 2, cz + 8]],
      faces:{'+z':[['S', 'S', 'S', 'S', 'S', '-', '-', 'S', 'S', 'S'], ['S', 'S', 'S', '-', '-', '-', '-', '-', 'S', 'S']], '-z':[S10, S10], '+x':[S3, S3], '-x':[S3, S3]}});
    fzBuilding({x:cx - 10.5, z:cz + 3, W:9, D:10, H:6.4, fh:3.2, look:sl, faces:{'+z':[S3, S3], '+x':[S3, S3], '-x':[S3, S3]}});
    { const co = toon(0xd8d2c4, {roughness:0.8}); bx(30.6, 0.42, 9.6, cx, 6.6, cz - 6, co, {cast:true}); bx(9.6, 0.42, 10.6, cx - 10.5, 6.6, cz + 3, co, {cast:true}); roofKit(cx - 8.6, 6.8, cz - 6, 12.6, 9.4, 1); /* the east half stays clear: the radio club's antenna stands there */ roofKit(cx - 10.5, 6.8, cz + 3.5, 9.4, 9.4, -1, {bare:true}); }
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.4), stdMat({map:textTex('SPACE CITY ELEMENTARY', {w:768, h:76, bg:'#7a1c1c', color:'#fff'})})); sg.position.set(cx + 2, 5.4, cz - 1.45); scene.add(sg);
    { const en = HOMES.entry({w:4.6, h:2.86, d:1.25, stone:0xd8d0c0, frame:0x5a1a1c, canopy:0}); en.position.set(cx + 2, 0.18, cz - 1.5); scene.add(en); P._schoolDoor = en; }
    bx(5, 0.2, 2.4, cx + 2, 0.1, cz - 0.3, M.conc, {collide:true});
    const fx = cx + 12, fz = cz + 0.4;
    const fp = mesh(CG.cyl, toon(0xdddddd, {metalness:0.7}), SB, fx, 4, fz); fp.scale.set(0.07, 8, 0.07); E.circle(fx, fz, 0.15);
    for (const [c, y] of [['us', 7.3], ['tx', 6.2]]) { const fl = flagMesh(c, 1.6, 1); fl.position.set(fx + 0.85, y, fz); scene.add(fl); }
    // the yellow school bus by the kerb and a small sports field
    { const bg = new THREE.Group(), bm = KIT.put(HOMES.schoolBus(), bg); bm.userData.keep = 1; const tx = (t, w, h, x, y, z, ry, o) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), stdMat({map:textTex(t, Object.assign({w:512, h:Math.round(512 * h / w), bg:'#f5a800', color:'#141414'}, o)), roughness:0.4})); q.position.set(x, y, z); q.rotation.y = ry; bg.add(q); }; tx('SCHOOL BUS', 1.0, 0.22, 0, 2.66, 3.142, 0); tx('SCHOOL BUS', 1.0, 0.22, 0, 2.66, -5.345, Math.PI); for (const s of [-1, 1]) tx('SPACE CITY I.S.D.', 3.2, 0.2, s * 1.245, 1.04, -0.9, s * Math.PI / 2); tx('STOP', 0.34, 0.14, 1.305, 1.38, 2.3, Math.PI / 2, {bg:'#c81818', color:'#ffffff'}); bg.position.set(cx + 6, 0, cz + 14.6); bg.rotation.y = Math.PI / 2; scene.add(bg); E.obb(cx + 6, cz + 14.6, 2.6, 10.4, Math.PI / 2, 3.0); pl(cx - 1.5, cx + 13.5, cz + 12.9, cz + 16.2, M.walk, 0.035); }
    // the entrance yard: paved forecourt with a central walk to the doors, a covered entry, a brick monument sign, planters with trees, benches, bike rack, bollards along the drop-off kerb
    const paveM = stdMat({map:tex('schoolPave', 256, 256, (g, w, h) => { g.fillStyle = '#c9c2b4'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 32; x < w + 64; x += 64) { g.fillStyle = `rgb(${190 + Math.random() * 22 | 0},${182 + Math.random() * 20 | 0},${168 + Math.random() * 18 | 0})`; g.fillRect(x - 64 + 1, y + 1, 62, 30); }
      g.fillStyle = 'rgba(0,0,0,.05)'; for (let i = 0; i < 300; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }), roughness:0.9});
    paveM.map.wrapS = paveM.map.wrapT = THREE.RepeatWrapping; paveM.map.repeat.set(6, 2.2);
    pl(cx - 4.5, cx + 15.5, cz + 0.9, cz + 10.6, paveM, 0.04);
    const walkM = stdMat({map:tex('schoolWalk', 128, 128, (g, w, h) => { g.fillStyle = '#b8aa96'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 2; for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.stroke(); }), roughness:0.85});
    walkM.map.wrapS = walkM.map.wrapT = THREE.RepeatWrapping; walkM.map.repeat.set(1, 4);
    pl(cx + 0.6, cx + 3.4, cz + 0.9, cz + 10.6, walkM, 0.05);
    // covered entry: a flat canopy on four columns over the doors
    const colM = toon(0xe8e4dc, {roughness:0.6}); bx(6.9, 0.3, 3.4, cx + 2, 3.78, cz + 0.6, toon(0x7a1c1c, {roughness:0.6}), {cast:true}); bx(7.1, 0.08, 3.6, cx + 2, 3.96, cz + 0.6, toon(0xe8e4dc)); { const wd = toon(0x9a6a3c, {roughness:0.6}); for (let k = 0; k < 12; k++) bx(6.7, 0.03, 0.2, cx + 2, 3.61, cz - 0.95 + k * 0.28, wd); }
    for (const ox of [-2.9, 2.9]) { const m = mesh(CG.cyl, colM, SB, cx + 2 + ox, 1.82, cz + 2.0); m.scale.set(0.16, 3.64, 0.16); bx(0.5, 0.5, 0.5, cx + 2 + ox, 0.25, cz + 2.0, toon(0x9a4a32, {roughness:0.85}), {cast:true}); bx(0.4, 0.1, 0.4, cx + 2 + ox, 3.6, cz + 2.0, colM); E.circle(cx + 2 + ox, cz + 2.0, 0.18); }
    // low brick monument sign at the walk
    const brickS = toon(0x9a4a32, {roughness:0.85}); bx(4.2, 1.1, 0.6, cx + 9, 0.55, cz + 9.4, brickS, {cast:true, collide:true}); bx(4.4, 0.12, 0.7, cx + 9, 1.16, cz + 9.4, toon(0xd8d0c0));
    { const ms = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.7), stdMat({map:textTex(['SPACE CITY', 'ELEMENTARY'], {w:256, h:56, bg:'#f2ece0', color:'#7a1c1c'}), roughness:0.6})); ms.position.set(cx + 9, 0.6, cz + 9.71); SB.add(ms); }
    // planters with young trees and shrubs, benches between them
    const planter = (x, z) => { const q = OBJ.put(scene, KIT.geo('brplanter', b => { KIT.seed(3); b.mat('stone', 0.88, 0); for (let r = 0; r < 5; r++) for (let sd = 0; sd < 4; sd++) for (let i = 0; i < 8; i++) { const a = sd * Math.PI / 2, t = -0.79 + (i + (r % 2) * 0.5) * 0.222; if (t > 0.9) continue; b.box(0.212, 0.075, 0.1, Math.cos(a) * t + Math.sin(a) * 0.85, 0.045 + r * 0.085, -Math.sin(a) * t + Math.cos(a) * 0.85, OBJ.dk(0x9a5038, KIT.rr(0.8, 1.15)), 0, a, 0, 0.005); } b.rbox(1.72, 0.4, 1.72, 0.01, 0, 0.21, 0, 0xa89c8e); for (let sd = 0; sd < 4; sd++) { const a = sd * Math.PI / 2; b.rbox(1.94, 0.07, 0.24, 0.018, Math.sin(a) * 0.86, 0.465, Math.cos(a) * 0.86, 0xc8c0b0, 0, a); } b.mat('stone', 1, 0).sheet((u, v) => { const X = (u - 0.5) * 1.5, Z = (v - 0.5) * 1.5; return [X, 0.44 + 0.05 * KIT.noise(X * 6, 1, Z * 6), Z]; }, 12, 12, 0x3c281a); return b; }), x, 0, z); bake(q); E.box(x - 0.95, x + 0.95, z - 0.95, z + 0.95, 0.5);
      VM.place('A4', x, 0.42, z, 3.4) || 0; for (let k = 0; k < 6; k++) { const a = k * 1.05 + 0.4; bake(OBJ.put(scene, k % 2 ? OBJ.flowerClump(pick([0xf2c400, 0xffffff, 0xe84a7a]), k % 3) : OBJ.cover(k % 4), x + Math.cos(a) * 0.52, 0.45, z + Math.sin(a) * 0.52, a, k % 2 ? 1 : 1.4)); } };
    for (const [x, z] of [[cx - 2.2, cz + 4.2], [cx + 6.2, cz + 4.2], [cx - 2.2, cz + 8.4], [cx + 6.2, cz + 8.4]]) planter(x, z);
    const bench = (x, z, ry) => { parkBench(x, z, ry); E.obb(x, z, 1.9, 0.6, ry, 0.5); };
    bench(cx - 2.2, cz + 6.3, Math.PI / 2); bench(cx + 6.2, cz + 6.3, -Math.PI / 2);
    // bike rack (hoops) and a litter basket by the doors, bollards along the drop-off kerb
    for (let k = 0; k < 5; k++) { const h = mesh(new THREE.TorusGeometry(0.38, 0.03, 6, 12, Math.PI), toon(0x9aa0a4, {metalness:0.7}), SB, cx + 10.5 + k * 0.7, 0, cz + 3.2); h.rotation.y = Math.PI / 2; } E.box(cx + 10.2, cx + 13.6, cz + 3.0, cz + 3.4, 0.8);
    { const lb = new THREE.Mesh(PROP.litter(0x7a1c1c), PROP.mat()); lb.position.set(cx + 5.3, 0, cz + 2.4); lb.castShadow = true; SB.add(lb); E.circle(cx + 5.3, cz + 2.4, 0.3); }
    for (let x = cx - 4; x <= cx + 15; x += 2.4) { if (Math.abs(x - (cx + 2)) < 2) continue; const b = mesh(CG.cyl, toon(0x6a6a6a, {metalness:0.5}), SB, x, 0.45, cz + 10.9); b.scale.set(0.12, 0.9, 0.12); mesh(CG.box, toon(0xf2c400), SB, x, 0.78, cz + 10.9).scale.set(0.25, 0.06, 0.25); E.circle(x, cz + 10.9, 0.14); }
  }

  // ------------------------------------------------------------------ a white clapboard church with its steeple and car park (the fourth charging site)
  // lap siding over a dark core with real pointed-arch openings (reveals, white casings, leaded stained glass set back in them), corner boards, frieze and rake trim,
  // a stone plinth, a shingled roof with overhangs and a ridge cap; the tower: arched double doors up three granite steps, a lancet window, clock faces,
  // a belfry with louvred openings, a cornice with dentils and corner pinnacles, an octagonal shingled spire with a gilt ball and cross; a chancel at the back
  function church(cx, cz) { P._church = [cx, cz];
    pl(cx - 17, cx + 17, cz - 17, cz + 17, M.lawnBig, 0.02);
    const T = 0.15, TU = 1.2, x0 = cx - 5, z0 = cz - 3, tz = z0 + 9.6;
    const sidT = tex('churchLap', 128, 128, (g, w, h) => { g.fillStyle = '#f6f4ee'; g.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, 'rgba(60,55,45,.34)'); gr.addColorStop(0.12, 'rgba(60,55,45,.08)'); gr.addColorStop(0.3, 'rgba(255,255,255,.08)'); gr.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gr; g.fillRect(0, y, w, 16);
        for (let k = 0; k < 3; k++) { g.fillStyle = 'rgba(120,110,90,.05)'; g.fillRect(Math.random() * w, y + 3 + Math.random() * 11, 20 + Math.random() * 60, 1); } g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect((y * 37) % w, y + 1, 1, 15); }
      noiseOverlay(g, w, h, 0.03, 1); });
    const sid = stdMat({map:sidT, roughness:0.72}), trim = toon(0xfbfaf6, {roughness:0.55}), core = toon(0x1c1d22, {roughness:0.95});
    const roofT = (() => { const t = shingleHQ().clone(); t.needsUpdate = true; t.center.set(0.5, 0.5); t.rotation = Math.PI / 2; return t; })();
    const roofMat = (L, S) => { const t = roofT.clone(); t.needsUpdate = true; t.repeat.set(S / 2.2, L / 2.2); return stdMat({map:t, color:0x6a6c72, roughness:0.9}); };
    const stoneM = texMat(tex('ashlar', 256, 128, (g, w, h) => { g.fillStyle = '#9a9488'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = -1; c < 6; c++) { const x = c * 52 + (r % 2) * 26, y = r * 32;
      g.fillStyle = `hsl(${rand(30, 45)},${rand(6, 14)}%,${rand(58, 70)}%)`; g.fillRect(x + 2, y + 2, 48, 28); g.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 12; k++) g.fillRect(x + 2 + rand(0, 46), y + 2 + rand(0, 26), 2, 2); } }), 6, 1, {roughness:0.95});
    const stepM = toon(0xb8b4ac, {roughness:0.85});   // (its own material: one shared with tinted instances would break the shader in three r128)
    const glassT = (k, w, h, spring) => tex(k, w, h, (g) => {   // leaded stained glass: diamond quarries in pale tints, a deep border, a gold-and-blue medallion with a cross; cut to a pointed arch
      g.fillStyle = '#e8d8a8'; g.fillRect(0, 0, w, h); const q = 12;
      for (let y = -q; y < h + q; y += q / 2) for (let x = ((y / (q / 2)) % 2 ? q / 2 : 0) - q; x < w + q; x += q) { g.fillStyle = ['#efe2b8', '#cfe0e8', '#f0d0c8', '#dfe8c8'][((x + y * 3) / q | 0) & 3]; g.beginPath(); g.moveTo(x, y - q / 2); g.lineTo(x + q / 2, y); g.lineTo(x, y + q / 2); g.lineTo(x - q / 2, y); g.fill();
        g.strokeStyle = '#3a3530'; g.lineWidth = 1; g.stroke(); }
      g.strokeStyle = '#1d3a8a'; g.lineWidth = 7; g.strokeRect(4, 4, w - 8, h - 8); g.strokeStyle = '#a8202a'; g.lineWidth = 2; g.strokeRect(8, 8, w - 16, h - 16);
      const my = h * 0.56, r = w * 0.3; g.fillStyle = '#1d3a8a'; g.beginPath(); g.arc(w / 2, my, r, 0, 7); g.fill(); g.strokeStyle = '#e8b830'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#f2c43a'; g.fillRect(w / 2 - 2.5, my - r * 0.7, 5, r * 1.4); g.fillRect(w / 2 - r * 0.45, my - r * 0.3, r * 0.9, 5);
      for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2; g.fillStyle = k % 2 ? '#a8202a' : '#2a8a4a'; g.beginPath(); g.arc(w / 2 + Math.cos(a) * r * 1.25, my + Math.sin(a) * r * 1.25, 3, 0, 7); g.fill(); }
      g.globalCompositeOperation = 'destination-in'; const s = spring, R = w; g.beginPath(); g.moveTo(0, h); g.lineTo(0, s); g.arc(w, s, R, Math.PI, Math.PI * 4 / 3); g.arc(0, s, R, -Math.PI / 3, 0); g.lineTo(w, h); g.fill(); });
    const glassM = (k, w, h, spring) => stdMat({map:glassT(k, w, h, spring), transparent:true, alphaTest:0.5, emissive:0xffe8c0, emissiveIntensity:0.35, emissiveMap:glassT(k, w, h, spring), roughness:0.15, metalness:0.1, side:THREE.DoubleSide});
    const lancetM = glassM('lancet', 64, 160, 55.4), smallM = glassM('lancetS', 48, 120, 41.6), transomM = glassM('transom', 64, 56, 55.4);
    const SH = Shell(sid, TU);
    // pointed (equilateral) arch helpers in a face's local plane (a along the wall, y up): spandrels to fill the top of a rectangular opening, and the white casing ring
    const toFace = (geo, F, d0 = 0) => { const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...F.t), new THREE.Vector3(0, 1, 0), new THREE.Vector3(...F.n)).setPosition(F.ox, F.y0 || 0, F.oz); geo.translate(0, 0, d0); geo.applyMatrix4(m); return geo; };
    const extrude = (shapes, depth) => { const g = new THREE.ExtrudeGeometry(shapes, {depth, bevelEnabled:false, curveSegments:14}); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TU, uv.getY(i) / TU); return g; };
    const spandrels = (a0, a1, ys) => { const w = a1 - a0, ac = (a0 + a1) / 2, yt = ys + w * Math.sqrt(3) / 2, L = new THREE.Shape(), Rr = new THREE.Shape();
      L.moveTo(a0, ys); L.lineTo(a0, yt); L.lineTo(ac, yt); L.absarc(a1, ys, w, Math.PI * 2 / 3, Math.PI, false);
      Rr.moveTo(a1, ys); Rr.lineTo(a1, yt); Rr.lineTo(ac, yt); Rr.absarc(a0, ys, w, Math.PI / 3, 0, true); return [L, Rr]; };
    const casing = (a0, a1, ys, t) => { const w = a1 - a0, ac = (a0 + a1) / 2, R2 = w + t, yo = ys + Math.sqrt(R2 * R2 - (w / 2 + 0) ** 2 + 0) , th = Math.acos((w / 2) / R2), out = [];
      for (const sd of [-1, 1]) { const S = new THREE.Shape(), cxA = sd < 0 ? a1 : a0;
        if (sd < 0) { S.moveTo(a0 - t, ys); S.absarc(a1, ys, R2, Math.PI, Math.PI - th, true); S.lineTo(ac, ys + w * Math.sqrt(3) / 2); S.absarc(a1, ys, w, Math.PI * 2 / 3, Math.PI, false); }
        else { S.moveTo(a1 + t, ys); S.absarc(a0, ys, R2, 0, th, false); S.lineTo(ac, ys + w * Math.sqrt(3) / 2); S.absarc(a0, ys, w, Math.PI / 3, 0, true); }
        out.push(S); } return out; };
    // one pointed opening: the rectangle goes into the skin's cut-outs; here its arch head, casing, sill and the glass set back in it
    const lancet = (F, ac, w, y0, y1, glass, opt = {}) => { const a0 = ac - w / 2, a1 = ac + w / 2, ys = y1 - w * Math.sqrt(3) / 2;
      SB.add(new THREE.Mesh(toFace(extrude(spandrels(a0, a1, ys), T), F, -T), sid));
      SB.add(new THREE.Mesh(toFace(extrude(casing(a0, a1, ys, 0.1), 0.045), F, 0), trim));
      for (const a of [a0 - 0.05, a1 + 0.05]) { const p = F.w(a, (y0 + ys) / 2, 0.022); inst.add('chCase', CG.box, trim, p[0], p[1], p[2], 0.1, ys - y0, 0.045, F.ry); }
      if (!opt.door) { const p = F.w(ac, y0 - 0.04, 0.02); inst.add('chSill', CG.box, trim, p[0], p[1], p[2], w + 0.34, 0.08, T + 0.12, F.ry); }
      if (glass) { const gm = new THREE.Mesh(new THREE.PlaneGeometry(w, opt.door ? y1 - ys : y1 - y0), glass), p = F.w(ac, opt.door ? (ys + y1) / 2 : (y0 + y1) / 2, -T + 0.05); gm.position.set(...p); gm.rotation.y = F.ry; SB.add(gm); }
      return {a0, a1, y0, y1}; };
    const Fy = (F, y0) => Object.assign(F, {y0, w:((w0) => (a, y, d) => { const p = w0(a, y, d); p[1] += y0; return p; })(F.w)});
    // ---- the nave: core, plinth, walls with four lancets a side and two on the front, corner boards, frieze
    mesh(CG.box, core, SB, x0, 3, z0).scale.set(10 - 2 * T, 6, 16 - 2 * T);
    const NF = {sx:Face(x0 + 5, z0, Math.PI / 2, 0.3), nx:Face(x0 - 5, z0, -Math.PI / 2, 0.7), fz:Face(x0, z0 + 8, 0, 0.1), bz:Face(x0, z0 - 8, Math.PI, 0.5)};
    for (const k of ['sx', 'nx']) { const F = NF[k], ops = []; for (let i = 0; i < 4; i++) { const ac = (k === 'sx' ? 1 : -1) * (-5.5 + i * 3.6) * (k === 'sx' ? -1 : 1); ops.push(lancet(F, ac, 1.2, 1.7, 4.7, lancetM)); }
      skin(SH, F, -(8 - T), 8 - T, 6, T, ops, false); }
    { const ops = [-3.5, 3.5].map(ac => lancet(NF.fz, ac, 1.0, 1.9, 4.6, smallM)); skin(SH, NF.fz, -5, 5, 6, T, ops, true); }
    skin(SH, NF.bz, -5, 5, 6, T, [], true);
    for (const [px, pz] of [[x0 - 5, z0 - 8], [x0 + 5, z0 - 8], [x0 - 5, z0 + 8], [x0 + 5, z0 + 8]]) for (const ax of [0, 1]) { const ox = ax ? 0 : Math.sign(px - x0) * 0.03, oz = ax ? Math.sign(pz - z0) * 0.03 : 0;
      inst.add('chCorner', CG.box, trim, px + ox - (ax ? Math.sign(px - x0) * 0.09 : 0), 3.3, pz + oz - (ax ? 0 : Math.sign(pz - z0) * 0.09), ax ? 0.18 : 0.06, 5.4, ax ? 0.06 : 0.18); }
    for (const s of [-1, 1]) { inst.add('chTrim', CG.box, trim, x0 + s * 5.03, 5.78, z0, 0.06, 0.4, 16.06); inst.add('chTrim', CG.box, trim, x0 + s * 5.06, 5.55, z0, 0.04, 0.06, 16.1); }
    bx(10.24, 0.6, 16.24, x0, 0.3, z0, stoneM, {cast:true}); bx(10.36, 0.06, 16.36, x0, 0.62, z0, toon(0xd8d2c4));
    // gables (lap siding, world-mapped), rake boards, a rose window in the back gable
    const gab = new THREE.Shape(); gab.moveTo(-5, 0); gab.lineTo(5, 0); gab.lineTo(0, 3.5);
    for (const F of [NF.fz, NF.bz]) { const g = new THREE.ShapeGeometry(gab); const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + F.uo) / TU, (uv.getY(i) + 6) / TU); const m = new THREE.Mesh(toFace(g, Fy(Face(F.ox, F.oz, F.ry), 6), 0), sid); m.castShadow = true; SB.add(m);
      for (const sd of [-1, 1]) { const p = Fy(Face(F.ox, F.oz, F.ry), 6).w(sd * 2.6, 1.82, 0.08), rb = mesh(CG.box, trim, SB, p[0], p[1], p[2]); rb.scale.set(6.6, 0.26, 0.08); rb.rotation.order = 'YXZ'; rb.rotation.set(0, F.ry, -sd * Math.atan2(3.5, 5)); } }
    { const F = Fy(Face(x0, z0 - 8, Math.PI), 6), p = F.w(0, 1.35, 0.03); const rose = new THREE.Mesh(new THREE.CircleGeometry(0.62, 32), stdMat({map:tex('rose', 128, 128, (g, w, h) => { g.fillStyle = '#1d3a8a'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; g.fillStyle = ['#a8202a', '#f2c43a', '#2a8a4a'][k % 3]; g.beginPath(); g.ellipse(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34, 20, 9, a, 0, 7); g.fill(); g.strokeStyle = '#2a2520'; g.lineWidth = 2; g.stroke(); }
        g.fillStyle = '#f2e8c8'; g.beginPath(); g.arc(64, 64, 14, 0, 7); g.fill(); g.stroke(); }), emissive:0xffe8c0, emissiveIntensity:0.35, roughness:0.2}));
      rose.position.set(...p); rose.rotation.y = F.ry; SB.add(rose); const ring = mesh(new THREE.TorusGeometry(0.66, 0.07, 8, 32), trim, SB, ...p); ring.rotation.y = F.ry; }
    // the roof: two shingled slopes with eave and rake overhangs, fascia, ridge cap
    const A = Math.atan2(3.5, 5), Ls = Math.hypot(5, 3.5) + 0.5, rm = roofMat(16.9, Ls);
    for (const s of [-1, 1]) { const ex = x0 + s * (5 + 0.5 * Math.cos(A)), ey = 6 - 0.5 * Math.sin(A), mx = (x0 + ex) / 2 + s * Math.sin(A) * 0.08, my = (9.5 + ey) / 2 + Math.cos(A) * 0.08;
      const r = mesh(CG.box, rm, SB, mx, my, z0); r.scale.set(Ls, 0.14, 16.9); r.rotation.z = -s * A; r.castShadow = true;
      const fa = mesh(CG.box, trim, SB, ex + s * 0.02, ey - 0.02, z0); fa.scale.set(0.05, 0.24, 16.9); }
    mesh(CG.box, toon(0x45474c, {roughness:0.8}), SB, x0, 9.62, z0).scale.set(0.34, 0.12, 16.95);
    // ---- the chancel behind
    { const W = 6, D = 3.2, H = 4.6, zc = z0 - 8 - D / 2 + 0.1; mesh(CG.box, core, SB, x0, H / 2, zc).scale.set(W - 2 * T, H, D - 2 * T);
      const Fb = Face(x0, zc - D / 2, Math.PI, 0.2), Fs = Face(x0 + W / 2, zc, Math.PI / 2, 0.4), Fn = Face(x0 - W / 2, zc, -Math.PI / 2, 0.6);
      skin(SH, Fb, -W / 2, W / 2, H, T, [lancet(Fb, 0, 1.0, 1.6, 4.0, smallM)], true); skin(SH, Fs, -(D / 2 - T), D / 2 - T, H, T, [], false); skin(SH, Fn, -(D / 2 - T), D / 2 - T, H, T, [], false);
      bx(W + 0.24, 0.6, D + 0.12, x0, 0.3, zc - 0.06, stoneM); const a2 = Math.atan2(2.0, 3), L2 = Math.hypot(3, 2) + 0.4, rm2 = roofMat(D + 0.5, L2);
      for (const s of [-1, 1]) { const r = mesh(CG.box, rm2, SB, x0 + s * 1.6, H + 1.0 + 0.06, zc - 0.25); r.scale.set(L2, 0.12, D + 0.5); r.rotation.z = -s * a2; r.castShadow = true; }
      const g2 = new THREE.Shape(); g2.moveTo(-3, 0); g2.lineTo(3, 0); g2.lineTo(0, 2); const gg = new THREE.ShapeGeometry(g2); const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / TU, (uv.getY(i) + H) / TU);
      SB.add(new THREE.Mesh(toFace(gg, Fy(Face(x0, zc - D / 2, Math.PI), H), 0), sid)); mesh(CG.box, toon(0x45474c), SB, x0, H + 2.1, zc - 0.25).scale.set(0.26, 0.1, D + 0.55);
      E.box(x0 - W / 2, x0 + W / 2, zc - D / 2, zc + D / 2, H); }
    // ---- the tower: base with the doors, a lancet and clock faces; cornice with dentils
    const TW = 4, TD = 3.6, TH = 8.5; mesh(CG.box, core, SB, x0, TH / 2, tz).scale.set(TW - 2 * T, TH, TD - 2 * T);
    const TF = {f:Face(x0, tz + TD / 2, 0, 0.15), e:Face(x0 + TW / 2, tz, Math.PI / 2, 0.35), w:Face(x0 - TW / 2, tz, -Math.PI / 2, 0.55)};
    const door = lancet(TF.f, 0, 1.7, 0.6, 4.1, transomM, {door:true}), ys = 4.1 - 1.7 * Math.sqrt(3) / 2;
    skin(SH, TF.f, -TW / 2, TW / 2, TH, T, [door, lancet(TF.f, 0, 0.7, 5.0, 6.6, smallM)], true);
    for (const k of ['e', 'w']) skin(SH, TF[k], -(TD / 2 - T), TD / 2 - T, TH, T, [lancet(TF[k], 0, 0.7, 5.0, 6.6, smallM)], false);
    { const F = TF.f, red = toon(0x8a1a1a, {roughness:0.45}), redD = toon(0x6a1212, {roughness:0.5}), brass = toon(0xd8b050, {metalness:0.8, roughness:0.3});   // double doors with raised panels, brass pulls
      for (const sd of [-1, 1]) { const ac = sd * 0.425, h = ys - 0.6; let p = F.w(ac, 0.6 + h / 2, -T + 0.04); inst.add('chDoor', CG.box, red, p[0], p[1], p[2], 0.82, h, 0.05, F.ry);
        for (const [py, ph] of [[0.6 + h * 0.27, h * 0.38], [0.6 + h * 0.72, h * 0.38]]) { p = F.w(ac, py, -T + 0.07); inst.add('chPanel', CG.box, redD, p[0], p[1], p[2], 0.56, ph, 0.02, F.ry); }
        p = F.w(sd * 0.1, 0.6 + h * 0.5, -T + 0.1); inst.add('chPull', CG.box, brass, p[0], p[1], p[2], 0.03, 0.32, 0.03, F.ry); }
      let p = F.w(0, ys, -T + 0.04); inst.add('chCase', CG.box, trim, p[0], p[1], p[2], 1.7, 0.08, 0.08, F.ry);
      for (let k = 0; k < 3; k++) bx(2.8 + (2 - k) * 0.5, 0.2, 0.36 + (2 - k) * 0.36, x0, 0.1 + k * 0.2, tz + TD / 2 + (3 - k) * 0.18 - 0.05, stepM, {cast:true});
      const iron = toon(0x1c1c1e, {metalness:0.5, roughness:0.4});
      for (const sd of [-1, 1]) { const hx = x0 + sd * 1.5, za = tz + TD / 2 + 0.12, zb2 = tz + TD / 2 + 1.0;   // iron handrails down the steps
        mesh(CG.cyl, iron, SB, hx, 0.8, za).scale.set(0.025, 1.0, 0.025); mesh(CG.cyl, iron, SB, hx, 0.45, zb2).scale.set(0.025, 0.9, 0.025);
        const p0 = new THREE.Vector3(hx, 1.3, za), p1 = new THREE.Vector3(hx, 0.9, zb2 + 0.1), rl = mesh(CG.cyl, iron, SB, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2, (p0.z + p1.z) / 2); rl.scale.set(0.022, p0.distanceTo(p1), 0.022); rl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize());
        const lp = F.w(sd * 1.25, 2.7, 0.12); inst.add('chLamp', CG.box, iron, lp[0], lp[1], lp[2], 0.2, 0.36, 0.2); inst.add('chLampG', CG.box, fzM().lampOn, lp[0], lp[1], lp[2], 0.15, 0.26, 0.21, 0, undefined); } }
    { const clockM = stdMat({map:tex('clock', 128, 128, (g, w, h) => { g.fillStyle = '#f8f6ee'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.fill(); g.strokeStyle = '#1a1a1a'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1a1a1a'; g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((n, k) => { const a = k / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(n, 64 + Math.cos(a) * 48, 64 + Math.sin(a) * 48); });
        g.lineCap = 'round'; g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(-2.6) * 26, 64 + Math.sin(-2.6) * 26); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(-0.52) * 38, 64 + Math.sin(-0.52) * 38); g.stroke(); g.beginPath(); g.arc(64, 64, 4, 0, 7); g.fill(); }), roughness:0.4});
      for (const F of [TF.f, TF.e, TF.w]) { const p = F.w(0, 7.65, 0.03), c = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), clockM); c.position.set(...p); c.rotation.y = F.ry; SB.add(c); const r = mesh(new THREE.TorusGeometry(0.57, 0.05, 6, 32), toon(0x1c1c1e, {metalness:0.5}), SB, ...p); r.rotation.y = F.ry; } }
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) inst.add('chCorner', CG.box, trim, x0 + sx * (TW / 2 - 0.06), TH / 2 + 0.3, tz + sz * (TD / 2 - 0.06), 0.2, TH - 0.6, 0.2);
    bx(TW + 0.24, 0.6, TD + 0.24, x0, 0.3, tz, stoneM, {cast:true});
    bx(TW + 0.4, 0.3, TD + 0.4, x0, TH + 0.12, tz, trim, {cast:true}); bx(TW + 0.2, 0.12, TD + 0.2, x0, TH - 0.08, tz, trim);
    for (let k = 0; k < 18; k++) { const a = -TW / 2 + 0.12 + k * (TW - 0.24) / 17; for (const sd of [-1, 1]) inst.add('chDentil', CG.box, trim, x0 + a, TH - 0.2, tz + sd * (TD / 2 + 0.04), 0.07, 0.1, 0.08); }
    for (let k = 0; k < 16; k++) { const a = -TD / 2 + 0.12 + k * (TD - 0.24) / 15; for (const sd of [-1, 1]) inst.add('chDentil', CG.box, trim, x0 + sd * (TW / 2 + 0.04), TH - 0.2, tz + a, 0.08, 0.1, 0.07); }
    // ---- the belfry: four arched openings with louvres, pilasters, a cornice, corner pinnacles; the spire with a gilt ball and cross
    { const BW = 3.2, BD = 3.0, BH = 3.0, by = TH + 0.27; mesh(CG.box, core, SB, x0, by + BH / 2, tz).scale.set(BW - 2 * T, BH, BD - 2 * T);
      const louv = gd('louvre', () => new THREE.BoxGeometry(1, 1, 1).rotateX(-0.75));
      for (const [F, L, ends] of [[Fy(Face(x0, tz + BD / 2, 0, 0.2), by), BW, true], [Fy(Face(x0, tz - BD / 2, Math.PI, 0.4), by), BW, true], [Fy(Face(x0 + BW / 2, tz, Math.PI / 2, 0.6), by), BD - 2 * T, false], [Fy(Face(x0 - BW / 2, tz, -Math.PI / 2, 0.8), by), BD - 2 * T, false]]) {
        const o = lancet(F, 0, 1.3, 0.35, 2.75, null); skin(SH, F, -L / 2, L / 2, BH, T, [o], ends); const ysb = 2.75 - 1.3 * Math.sqrt(3) / 2;
        for (let y = 0.45; y < ysb + 0.5; y += 0.17) { const p = F.w(0, y, -T * 0.5); inst.add('chLouv', louv, toon(0xe8e6de, {roughness:0.6}), p[0], p[1], p[2], 1.26, 0.15, 0.015, F.ry); } }
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) inst.add('chCorner', CG.box, trim, x0 + sx * (BW / 2 - 0.05), by + BH / 2, tz + sz * (BD / 2 - 0.05), 0.2, BH, 0.2);
      const ct = by + BH; bx(BW + 0.45, 0.3, BD + 0.45, x0, ct + 0.12, tz, trim, {cast:true}); bx(BW + 0.25, 0.1, BD + 0.25, x0, ct - 0.06, tz, trim);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const px = x0 + sx * (BW / 2 + 0.05), pz = tz + sz * (BD / 2 + 0.05); bx(0.3, 0.35, 0.3, px, ct + 0.45, pz, trim); const pn = mesh(gd('pinn', () => new THREE.ConeGeometry(1, 1, 4)), toon(0x45474c), SB, px, ct + 1.0, pz); pn.scale.set(0.19, 0.8, 0.19); pn.rotation.y = Math.PI / 4; pn.castShadow = true; }
      const spM = (() => { const t = shingleHQ().clone(); t.needsUpdate = true; t.repeat.set(6, 3); return stdMat({map:t, color:0x5a5c62, roughness:0.85}); })();
      const sp = mesh(gd('spire', () => new THREE.ConeGeometry(1, 1, 8, 1, true)), spM, SB, x0, ct + 0.27 + 2.6, tz); sp.scale.set(1.62, 5.2, 1.62); sp.rotation.y = Math.PI / 8; sp.castShadow = true;
      const gold = toon(0xd8b040, {metalness:0.8, roughness:0.25}), top = ct + 0.27 + 5.2; mesh(CG.sph, gold, SB, x0, top + 0.05, tz).scale.setScalar(0.13);
      bx(0.1, 1.1, 0.1, x0, top + 0.7, tz, gold); bx(0.55, 0.1, 0.1, x0, top + 0.9, tz, gold); }
    E.box(x0 - 5, x0 + 5, z0 - 8, z0 + 8, 6); E.box(x0 - TW / 2, x0 + TW / 2, tz - TD / 2, tz + TD / 2, TH);
    SH.build(SB, true);
    // walk to the street, foundation shrubs, and a proper sign: brick base and piers, a white board with changeable letters, a little gable cap
    pl(x0 - 1.1, x0 + 1.1, tz + TD / 2 + 1.0, cz + 17, M.walk, 0.026);
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) green(inst, pick(['B3', 'B5']), x0 + s * 5.75, 0, z0 - 6.6 + k * 2.2, 1.35, 1.0, rand(0, 6)) || inst.add('chShrub', CG.blob, M.leaf, x0 + s * 5.75, 0.45, z0 - 6.6 + k * 2.2, 0.62, 0.5, 0.75, 0, 0x4a7a3a);
    for (const s of [-1, 1]) green(inst, 'B3', x0 + s * 3.5, 0, z0 + 8.6, 1.5, 1.0, s) || inst.add('chShrub', CG.blob, M.leaf, x0 + s * 3.5, 0.45, z0 + 8.6, 0.8, 0.5, 0.5, 0, 0x4a7a3a);
    { const sx = x0 + 7, sz = cz + 15, brick = texMat(brickHQ(), 1, 0.6, {roughness:0.9});
      bx(4.2, 0.45, 0.5, sx, 0.225, sz, brick, {cast:true, collide:true}); for (const s of [-1, 1]) bx(0.5, 1.9, 0.5, sx + s * 2.1, 0.95, sz, brick, {cast:true}); for (const s of [-1, 1]) bx(0.6, 0.1, 0.6, sx + s * 2.1, 1.95, sz, toon(0xd8d2c4));
      const bd = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 1.3), stdMat({map:textTex(['COMMUNITY CHURCH', 'SUNDAY 10 AM', 'ALL ARE WELCOME'], {w:384, h:140, bg:'#f8f6ee', color:'#1d3f7a', size:26}), side:THREE.DoubleSide})); bd.position.set(sx, 1.15, sz + 0.04); SB.add(bd); const bd2 = bd.clone(); bd2.position.z = sz - 0.04; bd2.rotation.y = Math.PI; SB.add(bd2);
      bx(3.7, 1.4, 0.06, sx, 1.15, sz, toon(0x2a2a2a)); const cap = mesh(CG.box, toon(0x45474c), SB, sx, 2.05, sz); cap.scale.set(4.8, 0.12, 0.7);
      const cr = toon(0xd8b040, {metalness:0.7}); bx(0.08, 0.5, 0.06, sx, 2.4, sz, cr); bx(0.3, 0.07, 0.06, sx, 2.5, sz, cr); }
    // its car park, on the east side
    pl(cx + 4, cx + 17, cz - 8, cz + 17, M.lot, 0.03); for (let i = 0; i < 4; i++) pl(cx + 4.5, cx + 9, cz - 6 + i * 3, cz - 5.88 + i * 3, MB(0xeeeeee), 0.04, false);
    for (const z of [cz - 4.5, cz + 1.5]) { const v = makeVehicle(pick(['sedan', 'suv']), pick(CARCOL), {lod:1}); v.g.position.set(cx + 6.8, 0, z); v.g.rotation.y = Math.PI / 2; bake(v.g); E.box(cx + 4.4, cx + 9.2, z - 1.1, z + 1.1, 1.8); }
  }
  // ------------------------------------------------------------------ EV chargers: a painted bay to stop on, then a charging post with its cable and a lit ring
  const bayTex = () => tex('evBay', 128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(40,170,90,.78)'; g.fillRect(6, 6, w - 12, h - 12); g.strokeStyle = '#f4f4f0'; g.lineWidth = 7; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#f4f4f0'; g.beginPath(); g.moveTo(72, 70); g.lineTo(44, 132); g.lineTo(64, 132); g.lineTo(54, 186); g.lineTo(88, 116); g.lineTo(66, 116); g.closePath(); g.fill(); g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillText('EV', w / 2, 226); });
  function chargerPost(x, z, ry) { const g = new THREE.Group(), wM = stdMat({color:0xf2f4f6, roughness:0.35, metalness:0.1}), dk = stdMat({color:0x23272b, roughness:0.5});
    const base = mesh(CG.box, M.conc, g, 0, 0.08, 0); base.scale.set(0.9, 0.16, 0.7);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 1.7, 20), wM); body.scale.set(1.35, 1, 0.85); body.position.y = 1.01; body.castShadow = true; g.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), dk); cap.scale.set(1.3, 0.45, 0.82); cap.position.y = 1.86; g.add(cap);
    const scr = mesh(CG.box, stdMat({color:0x0a2a30, emissive:0x30d0a0, emissiveIntensity:0.7, roughness:0.2}), g, 0, 1.38, 0.19); scr.scale.set(0.3, 0.38, 0.02);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 24), stdMat({color:0x30ff90, emissive:0x30ff90, emissiveIntensity:1.6})); ring.position.set(0, 0.96, 0.2); g.add(ring);
    const hol = mesh(CG.box, dk, g, 0.25, 0.9, 0.05); hol.scale.set(0.08, 0.22, 0.12); const plug = mesh(CG.box, dk, g, 0.29, 1.0, 0.12); plug.scale.set(0.09, 0.16, 0.1);
    const pts = [[0.29, 0.92, 0.12], [0.36, 0.5, 0.2], [0.3, 0.12, 0.3], [0.1, 0.1, 0.25], [0.0, 0.35, 0.18]].map(([a, b, c]) => new THREE.Vector3(a, b, c));
    const cab = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.025, 6), dk); cab.castShadow = true; g.add(cab);
    const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.22), stdMat({map:tex('evLogo', 64, 64, (gg, w, h) => { gg.fillStyle = '#1aa860'; gg.beginPath(); gg.arc(32, 32, 30, 0, 7); gg.fill(); gg.fillStyle = '#fff'; gg.beginPath(); gg.moveTo(36, 10); gg.lineTo(20, 36); gg.lineTo(31, 36); gg.lineTo(26, 54); gg.lineTo(44, 28); gg.lineTo(33, 28); gg.closePath(); gg.fill(); }), transparent:true})); logo.position.set(0, 1.66, 0.205); g.add(logo);
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g); E.circle(x, z, 0.36); return {g, ring};
  }
  // ------------------------------------------------------------------ oil field props
  function pumpjack(x, z, rot) {
    const g = new THREE.Group(); const steel = toon(0x3a3a3a, {metalness:0.6, roughness:0.5});
    mesh(CG.box, toon(0x6a6a6a), g, 0, 0.3, 0).scale.set(2, 0.6, 7);
    for (const s of [-1, 1]) { const l = mesh(CG.box, steel, g, s * 0.6, 2.3, 0.2); l.scale.set(0.2, 4.6, 0.2); }
    const beam = new THREE.Group(); beam.position.set(0, 4.6, 0); g.add(beam);
    mesh(CG.box, toon(0x1d4f8a, {metalness:0.4, roughness:0.5}), beam, 0, 0, 0).scale.set(0.45, 0.45, 7);
    mesh(CG.box, toon(0x1d4f8a, {metalness:0.4, roughness:0.5}), beam, 0, -0.5, 3.6).scale.set(0.6, 1.6, 0.8);
    mesh(CG.box, steel, beam, 0, -0.7, -3.2).scale.set(1.2, 1.2, 0.8);
    g.position.set(x, 0, z); g.rotation.y = rot; scene.add(g); pumps.push({beam, ph:Math.random() * 6});
  }
  function derrick(x, z) {
    const pts = []; const H = 32, B = 4;
    for (let i = 0; i <= 8; i++) { const y = i / 8 * H, w = B * (1 - i / 8 * 0.8); const c = [[-w, -w], [w, -w], [w, w], [-w, w]];
      for (let k = 0; k < 4; k++) { const a = c[k], b = c[(k + 1) % 4]; pts.push(a[0], y, a[1], b[0], y, b[1]); if (i < 8) { const y2 = (i + 1) / 8 * H, w2 = B * (1 - (i + 1) / 8 * 0.8); pts.push(a[0], y, a[1], Math.sign(a[0]) * w2, y2, Math.sign(a[1]) * w2, a[0], y, a[1], Math.sign(b[0]) * w2, y2, Math.sign(b[1]) * w2); } } }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color:lin(0x5a3a2a)})); l.position.set(x, 0, z); scene.add(l);
  }

  // ------------------------------------------------------------------ the world
  function world() {
    inst = Inst(); far = Inst(); flat = Inst(); SB = new THREE.Group(); scene.add(SB);
    M = {
      siding:texMat(sidingHQ(), 2.5, 1, {roughness:0.75}), siding2:texMat(sidingHQ(), 2.5, 1.8, {roughness:0.75}),
      brick:texMat(brickHQ(), 5, 2.2, {roughness:0.9}), brick2:texMat(brickHQ(), 5, 4, {roughness:0.9}),
      roof:texMat(shingleHQ(), 2, 2, {roughness:0.92, side:THREE.DoubleSide}), stone:surf('granite', 1, 2, {roughness:0.9}),
      win:stdMat({map:getTex('window'), roughness:0.12, metalness:0.05}), door:stdMat({map:doorHQ(), roughness:0.5}),
      brickW:texMat(brickHQ(), 1.9, 2.2, {roughness:0.9}), sidingW:texMat(sidingHQ(), 1, 1, {roughness:0.75}), stuccoW:texMat(getTex('stucco'), 3, 1.4, {roughness:0.92}), archB:texMat(brickHQ(), 0.52, 0.55, {roughness:0.9}),
      garage:stdMat({map:tex('garage', 128, 96, (g, w, h) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, w, h); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(4 + c * 31, 4 + r * 23, 28, 19); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(4 + c * 31, 4 + r * 23, 28, 2); } g.fillStyle = 'rgba(0,0,0,.25)'; for (let r = 1; r < 4; r++) g.fillRect(0, r * 24 - 1, w, 2); for (let c = 0; c < 4; c++) { g.fillStyle = 'rgba(90,120,140,.6)'; g.fillRect(6 + c * 31, 6, 24, 12); } }), roughness:0.55}),
      fence:texMat(fenceHQ(), 8, 1, {roughness:0.9}), fenceS:texMat(fenceHQ(), 1, 1, {roughness:0.9}),
      bark:surf('bark', 1, 1), leaf:surf('leaves', 2, 2, {roughness:0.9}),
      lawn:surf('grass', 3, 3), lawnBig:surf('grass', 6, 6), conc:surf('concrete', 1, 1), walk:surf('concrete', 0.5, 1), drive:surf('concrete', 1, 2),
      lot:surf('asphalt', 6, 4), stucco:texMat(tex('stucco2', 256, 256, (g, w, h) => { g.fillStyle = '#e6d6bc'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 1); noiseOverlay(g, w, h, 0.05, 4); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 128, w, 2); }), 6, 1.5, {roughness:0.85}),
      white:toon(0xf4f4f0), column:toon(0xf4f4f0, {roughness:0.6}), shutter:toon(0xffffff, {roughness:0.6}), flower:stdMat({color:0xffffff, roughness:0.8, side:THREE.DoubleSide}), mulch:toon(0x4a2e1e, {roughness:1}),
      solar:stdMat({color:0x1a2a4a, roughness:0.15, metalness:0.6}), ac:toon(0xb8bcc0, {metalness:0.4, roughness:0.4}), bin:toon(0xffffff, {roughness:0.6}),
      edge:ARCH.facade({style:'punched', wall:0xffffff, trim:0xf4f2ea, frame:0xf4f2ea, roof:0x8a8680, bay:3, floor:2.85, ground:0, margin:0.6, w:1.3, h:1.35, sill:0.95, depth:0.12, fw:0.05, nx:2, ny:2, parapet:0.3, sills:1, tex:'stucco', tile:3}),
      office:ARCH.facade({style:'curtain', wall:0xc8ccd0, trim:0xd8dce0, frame:0x3a4248, glass:0xd8eaf2, span:0x7a92a4, roof:0x9a9a96, bay:1.5, floor:3.9, ground:5, margin:0.4, depth:0.1, fw:0.05, parapet:0.8, refl:0.62, lobby:1, room:'office', fin:0.18}),
      swV:surf('concrete', 0.5, 9), swH:surf('concrete', 9, 0.5), zebra:toon(0xf0f0ea, {roughness:0.7}),
      patch:texMat(roadTex('x'), 1, 1, {roughness:0.92}), roadV:texMat(roadTex('v'), 1, 41, {roughness:0.92}), roadH:texMat(roadTex('h'), 41, 1, {roughness:0.92}),
    };
    plane(-1800, 1800, -1800, 1800, surf('drygrass', 260, 260, {roughness:1}), -0.06);
    plane(-430, 430, -430, 430, surf('grass', 80, 80), -0.04);
    // utility poles with sagging wires along the inner streets
    const wires = [];
    for (const s of S) for (const hz of [false, true]) {
      let prev = null;
      for (let k = -LIM; k <= LIM; k += 32) {
        const px = hz ? k : s + 7.8, pz = hz ? s - 7.8 : k;
        if (S.some(q => Math.abs((hz ? px : pz) - q) < 9) || (Math.abs(px) < 42 && pz > 0 && pz < 48)) { prev = null; continue; }
        inst.add('upole', OBJ.utilityPole(), KIT.mat(), px, 0, pz, 1, 1, 1, hz ? Math.PI / 2 : 0);
        inst.add('xfmr', OBJ.transformer(), KIT.mat(), px + (hz ? 0 : 0.52), 9.1, pz + (hz ? 0.52 : 0), 1, 1, 1, hz ? 0 : Math.PI / 2);
        E.circle(px, pz, 0.2);
        if (prev) for (const o of [-1.1, 0, 1.1]) { const a = [prev[0] + (hz ? 0 : o), 10.5, prev[1] + (hz ? o : 0)], b = [px + (hz ? 0 : o), 10.5, pz + (hz ? o : 0)]; let last = a; for (let j = 1; j <= 4; j++) { const t = j / 4, y = 10.5 - Math.sin(t * Math.PI) * 0.6; const pt = [a[0] + (b[0] - a[0]) * t, y, a[2] + (b[2] - a[2]) * t]; wires.push(...last, ...pt); last = pt; } }
        prev = [px, pz];
      }
    }
    { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)); scene.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({color:lin(0x1a1a1a)}))); }
    // roads: the inner grid plus the streets that continue to the highway frame (x = 0 stops at the shopping centre)
    const L = 246;
    for (const s of SX) {
      if (s === 0) { pl(-6, 6, -L, MALLZ[0] - 2, texMat(roadTex('v'), 1, (L + 4) / 12, {roughness:0.92}), 0.01); pl(-6, 6, MALLZ[1], L, texMat(roadTex('v'), 1, (L - 42) / 12, {roughness:0.92}), 0.01); }
      else pl(s - 6, s + 6, -L, L, M.roadV, 0.01);
      pl(-L, L, s - 6, s + 6, M.roadH, 0.014);
    }
    // sidewalks (one slab strip per block side), intersections, crosswalks, stop lines. Where they overlap, the layers stand 4-6 mm apart (roads 10 and 14 mm,
    // pavements 20 and 26 mm, the crossing patch 24 mm, the paint 30 mm) and the upper ones are also pushed forward in depth: from the aerial shots, millimetres alone flickered
    for (const [k, f] of [['swH', -1], ['patch', -1], ['zebra', -2]]) if (!M[k].polygonOffset) { M[k] = M[k].clone(); Object.assign(M[k], {polygonOffset:true, polygonOffsetFactor:f, polygonOffsetUnits:f * 2}); }
    for (const s of SX) for (let k = 0; k + 1 < SX.length; k++) { const p = SX[k], q = SX[k + 1], mid = (p + q) / 2;
      for (const o of [-7, 7]) {
        if (!(s === 0 && p === 0)) flat.add('swV', CG.box, M.swV, s + o, 0.015, mid, 2, 0.01, 36);
        flat.add('swH', CG.box, M.swH, mid, 0.021, s + o, 36, 0.01, 2);
      } }
    for (const a of SX) for (const b of SX) flat.add('patch', CG.box, M.patch, a, 0.02, b, 12, 0.008, 12);
    S.forEach(a => S.forEach(b => {
      const arms = [[0, 1], [0, -1], [1, 0], [-1, 0]].filter(([dx, dz]) => !(a === 0 && ((b === 0 && dz > 0) || (b === 48 && dz < 0))));
      for (const [dx, dz] of arms) {
        for (let k = -5; k <= 5; k++) flat.add('zebra', CG.box, M.zebra, a + (dz ? k : dx * 7), 0.026, b + (dx ? k : dz * 7), dz ? 0.5 : 2.0, 0.008, dz ? 2.0 : 0.5);
        // stop line across the incoming lane (right-hand traffic arrives on the lane to its right)
        const lx = dz ? a + dz * 3 : a + dx * 8.6, lz = dx ? b - dx * 3 : b + dz * 8.6;
        flat.add('sline', CG.box, M.zebra, lx, 0.026, lz, dz ? 5.4 : 0.45, 0.008, dz ? 0.45 : 5.4);
      }
    }));
    // stop signs at every corner (they face the incoming lane), street-name blades, hydrants
    const NS = ['SHEPHERD DR', 'KIRBY DR', 'MONTROSE BLVD', 'MAIN ST', 'FANNIN ST', 'SAN FELIPE ST', 'HEIGHTS BLVD'], EW = ['MEMORIAL DR', 'GRAY ST', 'WESTHEIMER RD', 'RICHMOND AVE', 'ALABAMA ST', 'BELLAIRE BLVD', 'HOLMAN ST'];
    const nameMat = {}, nm = (n) => nameMat[n] || (nameMat[n] = stdMat({map:textTex(n, {w:256, h:38, bg:'#1d6a3a', color:'#ffffff', size:22, icon:false}), roughness:0.5}));
    const stopM = stdMat({map:tex('stop', 128, 128, (g, w, h) => { g.fillStyle = '#c8102e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; g.lineTo(64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); } g.closePath(); g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 36px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 64, 66); }), roughness:0.4});
    const blade = new THREE.PlaneGeometry(2.2, 0.32), bladeG = new THREE.Group();
    S.forEach((a, i) => S.forEach((b, j) => {
      for (const [sx, sz, ry] of [[7.6, 7.6, 0], [-7.6, -7.6, Math.PI], [-7.6, 7.6, -Math.PI / 2], [7.6, -7.6, Math.PI / 2]]) {
        if (a === 0 && ((b === 0 && sz > 0 && sx > 0) || (b === 48 && sz < 0 && sx < 0))) continue; // no traffic comes out of the mall
        const x = a + sx, z = b + sz, tall = sx > 0 && sz > 0 && !((i + j) % 2);
        inst.add('spost', CG.cyl, M.ac, x, tall ? 1.7 : 1.1, z, 0.04, tall ? 3.4 : 2.2, 0.04); E.circle(x, z, 0.08);
        inst.add('stop', OCT, stopM, x + Math.sin(ry) * 0.05, 2.35, z + Math.cos(ry) * 0.05, 1, 1, 1, ry); inst.add('stopB', OCT, toon(0x9a9a9a, {metalness:0.5}), x + Math.sin(ry) * 0.03, 2.35, z + Math.cos(ry) * 0.03, 1, 1, 1, ry + Math.PI);
        if (tall) for (const [n, by, rr] of [[EW[j], 3.25, 0], [NS[i], 3.6, Math.PI / 2]]) for (const flip of [0, Math.PI]) { const m = new THREE.Mesh(blade, nm(n)); m.position.set(x, by, z); m.rotation.y = rr + flip; m.castShadow = false; bladeG.add(m); }
      }
      if ((i * 3 + j) % 2 && !(a === 0 && b === 48)) { inst.add('hyd', PROP.hydrant(), PROP.mat(), a + 6.5, 0, b - 11, 1.15, 1.15, 1.15, -Math.PI / 2); E.circle(a + 6.5, b - 11, 0.25, 1); }
    }));
    bake(bladeG);
    // inner blocks
    const HC = [0xa9c4dd, 0xf0dfb4, 0xe6b8a2, 0xd6e4cc, 0xf6f4ef, 0xd6cdee, 0xf2c9c0, 0xcfd8dc, 0xe8e0c8, 0xbcd0c0], RC = [0x8a6a58, 0x6a707a, 0x9a6a5a, 0x5e5e5e, 0x7a8a9a, 0x6a5040];
    const flags = new THREE.Group();
    const parked = (h) => { if (Math.random() > 0.45) return; const v = makeVehicle(pick(['sedan', 'suv', 'sedan']), pick(CARCOL), {lod:1}); v.g.position.set(h.carSpot[0], 0, h.carSpot[1]); v.g.rotation.y = h.R + Math.PI; bake(v.g); E.obb(h.carSpot[0], h.carSpot[1], 2.0, 4.7, h.R, 1.8); };
    BT.forEach((row, bz) => row.forEach((t, bx) => {
      const cx = BC[bx], cz = BC[bz];
      if (t === 'H') { for (const ox of [-8, 8]) for (const oz of [-1, 1]) {
          const isHome = cx === -72 && cz === -24 && ox === -8 && oz === 1;
          const h = house(cx + ox, cz + oz * 8, oz, isHome ? 0xffffff : pick(HC), isHome ? 0x1d3f7a : pick(RC));
          if (!isHome) parked(h);
          if (!isHome && Math.random() < 0.1) { const fx = cx + ox - 2 * oz, fz = cz + oz * 14.2; inst.add('fpole', CG.cyl, M.ac, fx, 2.6, fz, 0.04, 5.2, 0.04); const fl = flagMesh(pick(['us', 'us', 'tx']), 1.2, 0.75); fl.position.set(fx + 0.62, 4.6, fz); flags.add(fl); E.circle(fx, fz, 0.1); }
        }
        backyards(cx, cz); }
      else if (t === 'C') mall(cx, cz); else if (t === 'A') apartments(cx, cz); else if (t === 'P') park(cx, cz); else if (t === 'S') school(cx, cz); else if (t === 'K') church(cx, cz);
    }));
    scene.add(flags);
    shoppingCenter(0, 24);
    foodTruck(-30, 38.2, Math.PI / 2);
    // the city beyond the playable area: real houses (no shadows) on the first ring of blocks, simplified textured houses on the second
    const RB = [-216, -168, ...BC, 168, 216];
    RB.forEach(cx => RB.forEach(cz => {
      const ring = Math.max(Math.abs(cx), Math.abs(cz)); if (ring < 150) return;
      if (ring < 200) {
        if (Math.random() < 0.12 && Math.abs(cx) > 150 !== Math.abs(cz) > 150) { mall(cx, cz); return; }
        for (const ox of [-8, 8]) for (const oz of [-1, 1]) { const x = cx + ox, z = cz + oz * 8; const h = house(x, z, oz, pick(HC), pick(RC), far, Math.abs(x) - 13 < LIM && Math.abs(z) - 13 < LIM); if (Math.random() < 0.3) { const v = makeVehicle(pick(['sedan', 'suv']), pick(CARCOL), {lod:1}); v.g.position.set(h.carSpot[0], 0, h.carSpot[1]); v.g.rotation.y = h.R + Math.PI; bake(v.g); if (Math.abs(h.carSpot[0]) < LIM + 3 && Math.abs(h.carSpot[1]) < LIM + 3) E.obb(h.carSpot[0], h.carSpot[1], 2.0, 4.7, h.R, 1.8); } }
        backyards(cx, cz, far, Math.abs(cx) - 16 < LIM && Math.abs(cz) - 4.2 < LIM); return;
      }
      far.add('eLawn', CG.box, M.lawnBig, cx, 0.012, cz, 32, 0.02, 32);
      for (const ox of [-9, 9]) for (const oz of [-1, 1]) { const x = cx + ox, z = cz + oz * 9.5, R = oz > 0 ? 0 : Math.PI, H = Math.random() < 0.3 ? 5.8 : 3.4;
        far.add('eHouse', CG.box, M.edge, x, H / 2, z, 12, H, 9, R, pick(HC));
        far.add('eRoof', HIP, M.roof, x, H + 0.05, z, 13, 2.2, 10, R, pick(RC));
        const tx = x + rand(-5, 5), tz = z + oz * 6.2; if (!VM.place('A13', tx, 0, tz, rand(5, 6.4))) { far.add('eTrunk', CG.cyl, M.bark, tx, 1.4, tz, 0.35, 2.8, 0.35); far.add('eCrown', LOW, M.leaf, tx, 3.8, tz, 2.6, 1.9, 2.6, 0, pick([0xa8c890, 0x98b880, 0xb8d8a0])); } }
    }));
    // beyond the highway: textured low-rise houses and some office towers
    for (let i = 0; i < 420; i++) {
      const a = rand(0, Math.PI * 2), r = rand(275, 450); const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.max(Math.abs(x), Math.abs(z)) < 268) continue;
      const tall = Math.random() < 0.12, h = tall ? rand(14, 34) : rand(3.4, 6), ry = rand(-0.2, 0.2), w = tall ? rand(12, 20) : rand(10, 14), d = tall ? rand(12, 18) : rand(8, 11);
      if (tall) far.add('bgT', CG.box, M.office, x, h / 2, z, w, h, d, ry, pick([0xffffff, 0xe8f0ff, 0xf0e8e0]));
      else { far.add('bgH', CG.box, M.edge, x, h / 2, z, w, h, d, ry, pick(HC)); far.add('bgR', HIP, M.roof, x, h + 0.05, z, w + 0.8, 2.4, d + 0.8, ry, pick(RC)); }
    }
    // elevated highway loop (I-610 style) with billboards
    const hwZ = surf('concrete', 2, 65, {roughness:0.8}), hwX = surf('concrete', 65, 2, {roughness:0.8});
    for (const s of [-1, 1]) {
      bx(16, 1.2, 520, s * 250, 9, 0, hwZ, {cast:true}); bx(520, 1.2, 16, 0, 9, s * 250, hwX, {cast:true});
      for (let k = -250; k <= 250; k += 25) { inst.add('pil', CG.cyl, toon(0xb8b4aa), s * 250, 4.5, k, 1.2, 9, 1.2); inst.add('pil', CG.cyl, toon(0xb8b4aa), k, 4.5, s * 250, 1.2, 9, 1.2); }
      for (const o of [-8, 8]) { const Lr = o * s > 0 ? 516.4 : 483.6; bx(0.4, 1, Lr, s * 250 + o, 10, 0, toon(0xd0ccc2)); bx(Lr, 1, 0.4, 0, 10, s * 250 + o, toon(0xd0ccc2)); }
      { const G = new THREE.Group(); for (let k = -240; k < 240; k += 8) { mesh(CG.box, toon(0xf2f2ea), G, s * 250, 9.62, k).scale.set(0.15, 0.02, 3.5); mesh(CG.box, toon(0xf2f2ea), G, k, 9.62, s * 250).scale.set(3.5, 0.02, 0.15); } bake(G); }
    }
    const hs = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), stdMat({map:guideSign(), side:THREE.DoubleSide})); hs.position.set(-250, 15, -100); hs.rotation.y = Math.PI / 2; scene.add(hs);
    const BB = [['SPACE CITY', 'HOUSTON ★ TEXAS', '#1d3f7a', 'space'], ['MIDTERMS · NOV 3', 'YOUR VOTE COUNTS', '#c8102e', 'vote'], ['BBQ · NEXT EXIT', 'BRISKET · RIBS · PECAN PIE', '#5a2a1a', 'bbq'], ['BE HURRICANE READY', 'WATER · RADIO · PLAN', '#0f5a7a', 'hurricane']];
    [[0, -266, 0], [266, 40, -Math.PI / 2], [-40, 266, Math.PI], [-266, -60, Math.PI / 2]].forEach(([x, z, ry], i) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      for (const s of [-3, 3]) mesh(CG.cyl, toon(0x6a6a6a, {metalness:0.6}), g, s, 8, -0.3).scale.set(0.3, 16, 0.3);
      mesh(CG.box, toon(0x3a3a3a), g, 0, 17, -0.15).scale.set(14.4, 5.4, 0.2);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), stdMat({map:textTex([BB[i][0], BB[i][1]], {w:1024, h:366, bg:BB[i][2], color:'#fff', art:BB[i][3], side:i % 2 ? 'right' : 'left'}), roughness:0.7})); b.position.set(0, 17, 0); g.add(b); });
    hwCars = [];
    for (let i = 0; i < 18; i++) { const v = makeVehicle(pick(['sedan', 'suv', 'pickup']), pick(CARCOL), {lod:1, solo:true}); scene.add(v.g); hwCars.push({v, t:Math.random(), sp:rand(0.02, 0.035) * (i % 2 ? 1 : -1)}); }
    // downtown skyline
    { const SK = [{wall:0xb8c0c8, trim:0xc8d0d8, glass:0xb8d4e4, span:0x5a7890, style:'curtain', bay:6, floor:9, refl:0.7, fin:0.8}, {wall:0xd8c8b0, trim:0xe8dcc8, glass:0xc8d4d8, span:0x8a7a66, style:'punched', bay:6, floor:8, w:3.8, h:5, sill:1.6, depth:1.2, refl:0.5, bands:1}, {wall:0xc4c8cc, trim:0xd8dce0, glass:0xa8c4d0, span:0x3a4a58, style:'ribbon', bay:8, floor:9, refl:0.65}, {wall:0x9a5a48, trim:0xc8a890, glass:0xc0ccd0, span:0x6a4034, style:'punched', bay:6, floor:9, w:3.4, h:5.6, sill:1.6, depth:1, refl:0.5}].map(o => ARCH.facade(Object.assign({frame:0x3a4248, roof:0x9a9a96, ground:8, margin:0.8, fw:0.08, parapet:1.6, lobby:1, room:'office'}, o)));
      for (let i = 0; i < 16; i++) { const h = rand(60, 200), w = rand(20, 34), d = rand(20, 34), x = 420 + rand(-90, 90), z = 520 + rand(-70, 70), m = SK[i % 4], k = rand(0.55, 0.8); boxAt(w, h * k, d, x, h * k / 2, z, m); boxAt(w * 0.8, h * (1 - k) * 0.75, d * 0.8, x, h * k + h * (1 - k) * 0.375, z, m); boxAt(w * 0.55, h * (1 - k) * 0.25, d * 0.55, x, h - h * (1 - k) * 0.125, z, m); if (h > 130) { const sp = mesh(CG.cyl, toon(0xc8ccd0, {metalness:0.6}), scene, x, h + 9, z); sp.scale.set(0.5, 18, 0.5); } } }
    // prairie, oil field, mesas on the horizon
    pumps = [];
    for (let i = 0; i < 400; i++) { const a = rand(0, 6.28), r = rand(460, 900); const x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.random() < 0.4) { far.add('cac', CG.cyl, toon(0x4f7a3a), x, 2, z, 0.35, 4, 0.35); far.add('cac', CG.cyl, toon(0x4f7a3a), x + 0.7, 2.4, z, 0.22, 1.6, 0.22); }
      else far.add('shrub', LOW, toon(0xffffff, {roughness:1}), x, 0.6, z, rand(1, 2.4), rand(0.6, 1.2), rand(1, 2.4), 0, pick([0x8a8a4a, 0x6b7a3a, 0x9a8a5a])); }
    for (let i = 0; i < 16; i++) { const a = rand(0, Math.PI * 2), r = rand(700, 1100); const h = rand(40, 110); lathe([[rand(60, 120), 0], [rand(45, 80), h * 0.9], [0, h]], 0, Math.cos(a) * r, Math.sin(a) * r, 1, rand(0.5, 1), -1, toon(pick([0xb8743f, 0xc98a4f, 0xa8603a]), {roughness:1})); }
    for (let i = 0; i < 18; i++) { const a = rand(-3, 0), r = rand(470, 620); pumpjack(Math.cos(a) * r, Math.sin(a) * r, rand(0, 6)); }
    for (let i = 0; i < 8; i++) { const a = rand(-3, 0), r = rand(500, 700); derrick(Math.cos(a) * r, Math.sin(a) * r); }
    inst.build(true); far.build(false); flat.build(false); bake(SB); flushBake();
  }

  // ------------------------------------------------------------------ traffic
  // Clockwise loops around blocks with right-hand lanes 3 m from the centre line: every loop keeps its blocks on the
  // right, so each lane is only ever used in one direction (no head-on meetings, no reversing). All-way STOP at every crossing.
  const LOOPRECTS = [[0, 6, 0, 6], [1, 5, 1, 5], [0, 2, 1, 5], [4, 6, 0, 4], [0, 3, 0, 2], [3, 6, 4, 6], [1, 3, 4, 6], [4, 6, 2, 6], [0, 1, 0, 1], [5, 6, 5, 6], [2, 3, 1, 2], [3, 4, 1, 2], [1, 2, 2, 3], [4, 5, 3, 4]];
  const rectLoop = ([a, b, c, d]) => { const x0 = S[a], x1 = S[b], z0 = S[c], z1 = S[d], o = 3; return [[x0 + o, z0 + o], [x1 - o, z0 + o], [x1 - o, z1 - o], [x0 + o, z1 - o]]; };
  function placeOnLoop(route, frac) {
    const segs = route.map((p, i) => { const q = route[(i + 1) % route.length]; return Math.hypot(q[0] - p[0], q[1] - p[1]); }), tot = segs.reduce((a, b) => a + b, 0);
    let d = ((frac % 1) + 1) % 1 * tot, i = 0; while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const p0 = route[i], p1 = route[(i + 1) % route.length], k = Math.min(1, d / segs[i]);
    return {wp:(i + 1) % route.length, x:p0[0] + (p1[0] - p0[0]) * k, z:p0[1] + (p1[1] - p0[1]) * k, h:Math.atan2(p1[0] - p0[0], p1[1] - p0[1])};
  }
  function carAgent(type, color, route, speed, enemy, all) {
    let pl;
    for (let tries = 0; tries < 40; tries++) { pl = placeOnLoop(route, Math.random()); // spawn away from other cars and from the hero
      if (all.every(o => Math.hypot(o.pos.x - pl.x, o.pos.z - pl.z) > 12) && Math.hypot(pl.x + 80, pl.z + 7.6) > 22) break; }
    const v = makeVehicle(type, color); scene.add(v.g);
    let el = null;
    if (enemy) { const sp = mesh(CG.cone, toon(0xeeeeee, {roughness:0.4}), v.body, 0, 2.22, -0.2); sp.scale.set(0.3, 0.55, 0.3); sp.rotation.x = -Math.PI / 2; mesh(CG.box, toon(0x333333), v.body, 0, 2.0, -0.2).scale.set(0.5, 0.1, 0.3);
      mesh(CG.cyl, toon(0xcccccc, {metalness:0.7}), v.body, 0.9, 1.9, -2.7).scale.set(0.02, 1.4, 0.02); const fl = flagMesh('tx', 0.75, 0.5); fl.position.set(0.9, 2.35, -3.08); fl.rotation.y = Math.PI / 2; v.body.add(fl); el = E.label(''); el.style.display = 'none'; }
    const c = {v, route, wp:pl.wp, pos:new THREE.Vector3(pl.x, 0, pl.z), h:pl.h, speed, cur:speed * 0.6, enemy, el, bub:rand(2, 6), bubT:0, flee:0, cd:0, waitT:0, ghost:0, len:type === 'pickup' ? 5.6 : 4.5, braking:false, stopAt:'', stopT:0, blk:null};
    v.g.position.copy(c.pos); v.g.rotation.y = c.h; all.push(c); return c;
  }
  const axisDist = (v, x, z, half) => { const fx = Math.sin(v.h), fz = Math.cos(v.h), t = clamp((x - v.pos.x) * fx + (z - v.pos.z) * fz, -half, half); return Math.hypot(v.pos.x + fx * t - x, v.pos.z + fz * t - z); };
  const sees = (a, x, z, r) => { const rx = x - a.pos.x, rz = z - a.pos.z, ax = Math.sin(a.h), az = Math.cos(a.h), along = rx * ax + rz * az; return along > 0 && along < 16 && Math.abs(rx * az - rz * ax) < r + (along < 6 ? 1.4 : 0) ? along : 99; };
  const angd = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
  function driveAgent(c, dt, all) {
    const pv = E.player.vehicle, pp = pv ? pv.pos : E.player.pos;
    const w = c.route[c.wp]; const dx = w[0] - c.pos.x, dz = w[1] - c.pos.z, d = Math.hypot(dx, dz);
    if (d < 2.5) c.wp = (c.wp + 1) % c.route.length;
    let gap = 99, what = ''; c.blk = null;
    const ahead = (x, z, r, kind) => { const g = sees(c, x, z, r); if (g < gap) { gap = g; what = kind; c.blk = null; } };
    if (c.ghost <= 0) all.forEach((o, j) => { if (o === c) return; const g = sees(c, o.pos.x, o.pos.z, 1.7); if (g === 99) return;
      if (sees(o, c.pos.x, c.pos.z, 1.7) < 99 && all.indexOf(c) < j) return; // both see each other in a crossing: the lower index goes first
      if (g < gap) { gap = g; what = o.cur < 0.5 ? 'queue' : 'car'; c.blk = o; } });
    // pedestrians (the player, voters, enemies, people on the pavement) and parked or driven vehicles
    if (!pv && !(c.enemy && c.flee <= 0)) ahead(pp.x, pp.z, 1.4, 'ped');
    for (const v of E.voters) if (!v.custom) ahead(v.pos.x, v.pos.z, 1.3, 'ped');
    for (const e of E.enemies) ahead(e.pos.x, e.pos.z, 1.3, 'ped');
    for (const v of E.vehicles) for (let t = -2; t <= 2; t += 2) ahead(v.pos.x + Math.sin(v.h) * t, v.pos.z + Math.cos(v.h) * t, 1.9, 'veh');
    const need = c.len / 2 + (what === 'ped' ? 2.0 : 3.4); let target = Math.min(c.speed * (c.flee > 0 ? 1.6 : 1), Math.sqrt(Math.max(0, gap - need) * 12)); // speed you can still stop from (≈6 m/s²)
    // slow down before turning
    const nx = c.route[(c.wp + 1) % c.route.length], turn = Math.abs(angd(Math.atan2(nx[0] - w[0], nx[1] - w[1]), Math.atan2(dx, dz)));
    if (d < 14 && turn > 0.6) target = Math.min(target, 3.2 + d * 0.4);
    // all-way STOP: halt at the line for a moment, then go (the crossing rule above decides who passes first)
    if (c.flee <= 0) { const ax = Math.abs(Math.sin(c.h)) > Math.abs(Math.cos(c.h)), sg = ax ? Math.sign(Math.sin(c.h)) : Math.sign(Math.cos(c.h)), p = ax ? c.pos.x : c.pos.z;
      let best = 99, key = '';
      for (const q of S) { const dl = (q - sg * 8.6 - p) * sg; if (dl > -0.6 && dl < best) { best = dl; key = (ax ? 'x' : 'z') + sg + q; } }
      if (best < 14 && key !== c.stopAt) { target = Math.min(target, Math.sqrt(Math.max(0, best - 0.4) * 7));
        if (best < 1.8 && c.cur < 0.25) { c.stopT += dt; if (c.stopT > 0.8) { c.stopAt = key; c.stopT = 0; } } } }
    if (c.enemy && !pv && c.flee <= 0 && Math.hypot(pp.x - c.pos.x, pp.z - c.pos.z) < 12) target = Math.min(target, c.speed * 0.5); // prowling next to you
    c.waitT = target < 0.5 && gap < 99 ? c.waitT + dt : 0;
    if (c.ghost > 0) c.ghost -= dt;
    else if (c.waitT > 5 && c.blk) { let o = c.blk, n = 0; while (o && o !== c && n < 8) { o = o.blk; n++; } if (o === c) { c.ghost = 1.5; c.waitT = 0; } } // only a true gridlock cycle lets a car pass through
    if (c.waitT > 1.5 && what === 'ped' && (!c.honkT || E.time - c.honkT > 4) && Math.hypot(pp.x - c.pos.x, pp.z - c.pos.z) < 30) { c.honkT = E.time; window.S('veh_car_horn', {pos:c.pos, ref:10}) || sfx(c.enemy ? 330 : 440, 0.22, 'square', 0.025, c.enemy ? 300 : 420); }
    const braking = target < c.cur - 0.3 || (c.cur < 0.3 && target < 0.3); if (braking !== c.braking) { c.braking = braking; c.v.brake(braking); }
    c.cur = target < c.cur ? Math.max(target, c.cur - 9 * dt) : Math.min(target, c.cur + 2.6 * dt); // brake firmly, accelerate gently — never in reverse
    const want = Math.atan2(dx, dz), h0 = c.h; c.h = turnTo(c.h, want, dt * (1.2 + c.cur * 0.24));
    c.pos.x += Math.sin(c.h) * c.cur * dt; c.pos.z += Math.cos(c.h) * c.cur * dt;
    c.v.g.position.copy(c.pos); c.v.g.rotation.y = c.h; vxRoll(c.v, c.cur * dt, dt, angd(c.h, h0)); c.v.tick(dt);
    c.v.indicate(d < 16 && turn > 0.6 ? (angd(Math.atan2(nx[0] - w[0], nx[1] - w[1]), c.h) > 0 ? 'L' : 'R') : null);
    for (const f of c.v.front) f.rotation.y = clamp(angd(want, c.h) * 1.5, -0.5, 0.5);
    if (c.cd > 0) c.cd -= dt; if (c.flee > 0) c.flee -= dt;
    // contact with the player or the player's vehicle
    if (c.cd <= 0) {
      if (pv && axisDist(c, pv.pos.x, pv.pos.z, c.len / 2) < 2.4) { c.cd = 1.6; c.cur = 0; pv.vel.multiplyScalar(-0.3); pushOut(pv.pos, c.pos, 3.4); E.cam.shake = 0.3; sfx(90, 0.2, 'square', 0.05); if (c.enemy) E.hit(c); }
      else if (!pv && E.player.pos.y < 1 && axisDist(c, pp.x, pp.z, c.len / 2) < 1.5) { c.cd = 1.6; pushOut(E.player.pos, c.pos, 2.6); if (c.enemy) E.hit(c); else window.S('veh_car_horn', {pos:c.pos}) || sfx(400, 0.3, 'square', 0.04, 380); }
    }
    for (const a of E.voters) if (!a.custom && axisDist(c, a.pos.x, a.pos.z, c.len / 2) < 1.3) pushOut(a.pos, c.pos, 2.6, a.c);
  }

  // ------------------------------------------------------------------ pedestrian network: pavements round every block, the zebra crossings, and walks into the public places
  // (car parks and gas stations, apartment lawns, the park, the school yard). Voters walk it node to node, pausing now and then and lingering in the squares.
  const PED = {nodes:[], adj:[], key:{}};
  function pedNode(x, z, kind = 'walk') { const k = Math.round(x * 2) + ',' + Math.round(z * 2); if (PED.key[k] !== undefined) { if (kind !== 'walk') PED.nodes[PED.key[k]].kind = kind; return PED.key[k]; }
    PED.nodes.push({x, z, kind}); PED.adj.push([]); return (PED.key[k] = PED.nodes.length - 1); }
  function pedEdge(a, b, cross) { if (a === b || PED.adj[a].some(e => e.to === b)) return; PED.adj[a].push({to:b, cross}); PED.adj[b].push({to:a, cross}); }
  function pedChain(from, pts, stays) { let a = from; for (const [x, z] of pts) { const b = pedNode(x, z, 'poi'); pedEdge(a, b, false); a = b; } for (const [x, z] of stays) pedEdge(a, pedNode(x, z, 'stay'), false); }
  function pedGraph() {
    PED.nodes = []; PED.adj = []; PED.key = {};
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) {
      const x0 = S[i] + 7, x1 = S[i + 1] - 7, z0 = S[j] + 7, z1 = S[j + 1] - 7, cx = BC[i], cz = BC[j], t = BT[j][i];
      const ring = [[x0, z0], [cx, z0], [x1, z0], [x1, cz], [x1, z1], [cx, z1], [x0, z1], [x0, cz]].map(([x, z]) => pedNode(x, z));
      for (let k = 0; k < 8; k++) { const A = PED.nodes[ring[k]], B = PED.nodes[ring[(k + 1) % 8]]; if (t === 'M' && A.x === B.x && Math.abs(A.x) < 8) continue; pedEdge(ring[k], ring[(k + 1) % 8], false); }   // no pavement along x = ±7 inside the shopping centre
      const mid = pedNode(cx, z1);
      if (t === 'C') { pedChain(mid, [[cx - 3.4, cz + 15], [cx - 3.4, cz + 10], [cx - 3.4, cz - 3]], [[cx - 9, cz - 3.2], [cx + 3, cz - 3.2]]);   // through a gap in the parked cars to the shop fronts
        pedChain(mid, [[cx + 6, cz + 15]], [[cx + 10.5, cz + 8.8]]); }                                                                         // the gas station forecourt
      else if (t === 'A') pedChain(mid, [[cx + 2, cz + 15.6], [cx + 2, cz + 10.5]], [[cx - 9, cz + 9.5], [cx + 9, cz + 9.5], [cx + 2, cz + 5.2]]);   // the apartments' lawn
      else if (t === 'P') { const R = 9.25, rn = []; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; rn.push(pedNode(cx + Math.sin(a) * R, cz + Math.cos(a) * R, 'stay')); }   // the ring walk round the park
        for (let k = 0; k < 8; k++) pedEdge(rn[k], rn[(k + 1) % 8], false);
        pedEdge(mid, rn[0], false); pedEdge(pedNode(cx, z0), rn[4], false); pedEdge(pedNode(x1, cz), rn[2], false); pedEdge(pedNode(x0, cz), rn[6], false);
        pedEdge(rn[3], pedNode(cx + 9.6, cz - 9.6, 'stay'), false); }   // the playground
      else if (t === 'S') pedChain(mid, [[cx - 3.5, cz + 16], [cx - 3.5, cz + 10], [cx + 2, cz + 9.5]], [[cx + 2, cz + 2.8], [cx + 2, cz + 6.3]]);   // the school yard
    }
    pedEdge(pedNode(-7, 7), pedNode(7, 7), false); pedEdge(pedNode(-7, 41), pedNode(7, 41), false);   // in front of the shopping centre, where the street x = 0 stops
    // zebra crossings, exactly where they are painted (none at the edge of the map, none where x = 0 meets the shopping centre)
    const IN = 138;
    for (const a of S) for (const b of S) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      if (a === 0 && ((b === 0 && dz > 0) || (b === 48 && dz < 0))) continue;
      const p = dz ? [a - 7, b + dz * 7, a + 7, b + dz * 7] : [a + dx * 7, b - 7, a + dx * 7, b + 7];
      if (p.some(v => Math.abs(v) > IN)) continue; pedEdge(pedNode(p[0], p[1]), pedNode(p[2], p[3]), true);
    }
  }
  // pavement edges are checked against the scenery once: where a pole, a hydrant, a mailbox or a parked car stands on the line, the walk bends round it
  const onRoad = (x, z) => S.some(s => Math.abs(x - s) < 5.5 && !(s === 0 && z > 4 && z < 42)) || S.some(s => Math.abs(z - s) < 5.5);   // the carriageway, give or take a step off the kerb
  function pedClear() {
    const free = (x, z) => !resolve({x, y:0, z}, 0.4), ok = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.4); for (let k = 0; k <= n; k++) if (!free(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false; return true; };
    const N = PED.nodes, todo = [];
    PED.adj.forEach((L, a) => L.forEach(e => { if (a < e.to) todo.push([a, e.to, e.cross]); }));
    let bent = 0, cut = 0;
    for (const [a, b, cross] of todo) { const A = N[a], B = N[b]; if (ok(A.x, A.z, B.x, B.z)) continue;
      const L = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / L, uz = (B.z - A.z) / L; let s0 = null, s1 = null;
      for (let t = 0; t <= L; t += 0.25) if (!free(A.x + ux * t, A.z + uz * t)) { if (s0 === null) s0 = t; s1 = t; }
      let done = false;
      for (const [d0, d1] of [[1.2, 1.2], [0.7, 0.7], [2, 1.2], [1.2, 2], [2.8, 2], [0.5, 2.8]]) { if (done) break; const t0 = Math.max(0.3, s0 - d0), t1 = Math.min(L - 0.3, s1 + d1);
      for (const o of [0.8, -0.8, 1.4, -1.4, 2.0, -2.0, 2.8, -2.8, 3.6, -3.6, 4.5, -4.5]) {
        const p1 = [A.x + ux * t0 - uz * o, A.z + uz * t0 + ux * o], p2 = [A.x + ux * t1 - uz * o, A.z + uz * t1 + ux * o];
        if (!cross && (onRoad(p1[0], p1[1]) || onRoad(p2[0], p2[1]))) continue;   // bend into the verge, never into the traffic lane
        if (!ok(A.x, A.z, p1[0], p1[1]) || !ok(p1[0], p1[1], p2[0], p2[1]) || !ok(p2[0], p2[1], B.x, B.z)) continue;
        const n1 = pedNode(p1[0], p1[1], N[a].kind === 'walk' && N[b].kind === 'walk' ? 'walk' : 'poi'), n2 = pedNode(p2[0], p2[1], N[n1].kind);
        PED.adj[a] = PED.adj[a].filter(e => e.to !== b); PED.adj[b] = PED.adj[b].filter(e => e.to !== a);
        pedEdge(a, n1, cross); pedEdge(n1, n2, cross); pedEdge(n2, b, cross); done = true; bent++; break; }
      }
      if (!done) cut++; }
    P._ped = {bent, cut, nodes:N.length};
  }
  function pedNearest(x, z) { let bi = 0, bd = 1e9; PED.nodes.forEach((n, i) => { if (!PED.adj[i].length) return; const d = (n.x - x) ** 2 + (n.z - z) ** 2; if (d < bd) { bd = d; bi = i; } }); return bi; }
  P.wanderNext = (v) => {
    const N = PED.nodes; if (!N.length) return null;
    if (v.jx === undefined) { v.jx = rand(-0.5, 0.5); v.jz = rand(-0.5, 0.5); v.wsp = rand(1.1, 1.5); }
    if (v.node == null || v.lost) { v.lost = false; v.node = pedNearest(v.pos.x, v.pos.z); v.prev = -1; v.keepWalking = false; const n = N[v.node]; return {x:n.x + v.jx, z:n.z + v.jz, wait:0}; }
    let opts = PED.adj[v.node].filter(e => e.to !== v.prev); if (!opts.length) opts = PED.adj[v.node];
    const w = opts.map(e => { const n = N[e.to], far = Math.hypot(n.x - v.home.x, n.z - v.home.z) > 60; return (far ? 0.04 : 1) * (e.cross ? 0.6 : 1) * (n.kind !== 'walk' && N[v.node].kind === 'walk' ? 0.8 : 1); });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), e = opts[0]; for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) { e = opts[i]; break; } }
    v.prev = v.node; v.node = e.to; v.keepWalking = !!e.cross; const t = N[e.to];
    return {x:t.x + v.jx, z:t.z + v.jz, wait:t.kind === 'stay' ? rand(5, 12) : Math.random() < 0.12 ? rand(1.5, 4) : 0};
  };
  // time attack: trails of clock tokens down the middle of the traffic lanes (+5 s, +5 s, +5 s, then +10 s), to be picked up at speed on the scooter or in the pickup
  P.roadPowers = () => {
    const segs = [];
    for (let i = 0; i + 1 < S.length; i++) for (const b of S) { segs.push({h:true, a:S[i], b}); if (!(b === 0 && S[i] === 0)) segs.push({h:false, a:S[i], b}); }   // h: along the street z = b; v: along the street x = b
    const vseg = segs.filter(g => !(!g.h && g.b === 0 && g.a === 0));   // x = 0 between z 0 and 48 is the shopping centre
    const n = E.diff === 'hard' ? 6 : E.diff === 'easy' ? 10 : 8, used = [], out = [];
    for (const g of shuffle(vseg)) { if (used.length >= n) break;
      const mx = g.h ? g.a + 24 : g.b, mz = g.h ? g.b : g.a + 24; if (used.some(([x, z]) => Math.hypot(x - mx, z - mz) < 60) || Math.hypot(mx - HOME.x, mz - HOME.z) < 30) continue;
      used.push([mx, mz]); const lane = Math.random() < 0.5 ? 3 : -3, dir = Math.random() < 0.5;
      for (let k = 0; k < 4; k++) { const u = g.a + 12 + (dir ? k : 3 - k) * 8, x = g.h ? u : g.b + lane, z = g.h ? g.b + lane : u; out.push([k === 3 ? 't10' : 't5', x, z]); }
      if (used.length % 2) { const u = g.a + (dir ? 5 : 43), x = g.h ? u : g.b + lane, z = g.h ? g.b + lane : u; out.push(['boost', x, z]); } }   // an electric boost before every other trail
    return out;
  };
  let dissuaded = 0; const ND = 5;
  // third mission: a network of EV chargers (gas station, school, mall, church); each one installed clears the smog a little
  let sites = [], chargers = 0, smog = 1, FOG0 = null; const NCH = 4, SMOG = {c:new THREE.Color(0xb3a383), n:60, f:520};
  function freeNear(x, z, r = 3) { // the closest spot to (x, z) with r metres of clear ground around it
    const ok = (px, pz) => !E.boxes.some(b => px > b.x0 - r && px < b.x1 + r && pz > b.z0 - r && pz < b.z1 + r) && !E.colliders.some(c => Math.hypot(px - c.x, pz - c.z) < c.r + r);
    for (let d = 0; d <= 14; d += 1) for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 6.283) * d, pz = z + Math.sin(a / 16 * 6.283) * d; if (ok(px, pz)) return [px, pz]; if (!d) break; }
    return [x, z]; }
  function setupChargers() {
    sites = []; chargers = 0; smog = 1;
    const C = BT.flatMap((row, bz) => row.map((t, bx) => [t, BC[bx], BC[bz]])), gas = C.filter(([t]) => t === 'C').sort((a, b) => Math.hypot(a[1] - HOME.x, a[2] - HOME.z) - Math.hypot(b[1] - HOME.x, b[2] - HOME.z))[0];
    const want = [['gas', gas[1] + 2.5, gas[2] + 12], ['school', P._school[0] + 12, P._school[1] + 8], ['mall', 0, 38], ['church', P._church[0] + 12.5, P._church[1] + 10]];
    for (const [key, x0, z0] of want) { const [x, z] = key === 'mall' ? [x0, z0] : freeNear(x0, z0, 2.6);
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 5.4).rotateX(-Math.PI / 2), stdMat({map:bayTex(), transparent:true, depthWrite:false, roughness:0.6, polygonOffset:true, polygonOffsetFactor:-3})); bay.position.set(x, 0.05, z); scene.add(bay);
      const el = E.label('', ''); sites.push({key, x, z, bay, el, prog:0, done:false, post:null}); }
    sites.forEach(siteLabel);
  }
  function siteLabel(o) { o.el.innerHTML = o.done ? '<div class="beacon" style="font-size:22px">✅</div>' : '<div class="beacon" style="font-size:24px">⚡ <span style="font-size:13px;font-weight:700;background:#1aa860;color:#fff;padding:2px 7px;border-radius:9px">' + esc(T('houston.sites.' + o.key)) + '</span>'
    + (!o.done && !o.tech ? '<div style="font-size:11px;font-weight:600;margin-top:3px;text-shadow:0 1px 2px #000">🔧 ' + esc(T('houston.siteNeeds')) + '</div>' : '') + (o.prog > 0 ? '<div style="height:6px;width:96px;margin:4px auto 0;background:rgba(0,0,0,.45);border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:' + Math.round(o.prog * 100) + '%;background:#3aff9a"></i></div>' : '') + '</div>'; }
  // the technicians who install them: two engineers and two geeks, each convinced with a question about electric cars; they ride along, step out at the bay and work 7 s with a drill
  let techs = [];
  const CAR_SEAT = -0.14;   // seated height in the EV: the top of his head (0.26 m above the head bone) stays under the 1.42 m roof
  function setupTechs() {
    techs = [];
    const want = [[-30, -6.7, 'engineer'], [20, -41.3, 'geek'], [-115, 54.7, 'geek'], [76, 89.3, 'engineer'], [-62, 104, 'geek'], [112, -74, 'engineer']];
    want.forEach(([x0, z0, type], i) => { const [x, z] = freeNear(x0, z0, 0.9), o = outfit(type); if (type === 'engineer') { o.hat = 'helmet'; o.hatColor = 0xf2b705; }
      const v = E.addVoter(makeChar(o), x, z, {type, tech:true, qi:-1}); v.custom = true; v.h = rand(0, 6); v.state = 'wait'; v.mode = 'idle';
      v.tag = E.label('', ''); v.drill = (() => { const g = new THREE.Group(), y = toon(0xf2b705, {roughness:0.4}), dk = toon(0x22252a, {roughness:0.5}), st = toon(0xc8ccd0, {metalness:0.8, roughness:0.3});
        const a = mesh(CG.box, y, g, 0, -0.12, 0.06); a.scale.set(0.07, 0.09, 0.2); const b = mesh(CG.box, dk, g, 0, -0.2, 0.0); b.scale.set(0.05, 0.14, 0.05); const c = mesh(CG.cyl, dk, g, 0, -0.12, 0.18); c.scale.set(0.03, 0.05, 0.03); c.rotation.x = Math.PI / 2; const d = mesh(CG.cyl, st, g, 0, -0.12, 0.25); d.scale.set(0.008, 0.09, 0.008); d.rotation.x = Math.PI / 2;
        g.visible = false; (v.c.handR || v.c.root).add(g); return g; })();
      const kind = i % 2 ? 'scooter' : 'bike', ov = makeVehicle(kind, [0x1d5fb0, 0x2f8a3c, 0xc8203a, 0xf2b705, 0x5a3a8a, 0x1a1a1a][i]); scene.add(ov.g);   // his own ride, parked beside him
      v.own = {kind, g:ov.g, wheels:ov.wheels, h:v.h + Math.PI / 2, x:0, z:0, spd:0}; const [px, pz] = [x + Math.cos(v.h) * 0.9, z - Math.sin(v.h) * 0.9]; v.own.x = px; v.own.z = pz; ownPlace(v, 0);
      techs.push(v); techLabel(v); });
  }
  function techLabel(v) { const nm = esc(T('houston.types.' + v.data.type)), st = v.state;
    v.tag.innerHTML = st === 'wait' ? '<div class="tagname" style="background:#1d5fb0;color:#fff;padding:2px 8px;border-radius:9px;font-weight:700">🔧 ' + nm + '</div>' : st === 'work' ? '<div class="tagname" style="background:#1aa860;color:#fff;padding:2px 8px;border-radius:9px;font-weight:700">🛠️ ' + nm + '</div>' : st === 'done' ? '' : '<div class="tagname" style="background:#1aa860;color:#fff;padding:2px 8px;border-radius:9px">⚡ ' + nm + '</div>'; }
  const activeTech = () => techs.find(t => ['follow', 'board', 'ride', 'alight', 'walkIn', 'cycle', 'mount'].includes(t.state));
  function ownPlace(v, dist) { const o = v.own; o.g.position.set(o.x, 0, o.z); o.g.rotation.set(0, o.h, 0); if (dist) vxRoll(o, dist, 1 / 60); }
  const twoWheels = (w) => w && (w.kind === 'scooter' || w.mode === 'ride' || w.mode === 'scooter');
  P.customConvert = (v) => { if (!v.data.tech) return false;   // a technician agrees to help: no vote counted, he comes along
    v.converted = true; v.noTalk = true; v.state = 'follow'; techLabel(v); const who = T('houston.types.' + v.data.type);
    toast('🔧 ' + who + ': “' + pick(T('houston.techCheer')) + '”', 4.6); jingle(); updHUD(); E.later(() => toast('🔧 ' + fmt(T('houston.techJoin'), {who}), 4), 4700); return true; };
  function updTechs(dt) {
    const pl = E.player, veh = pl.vehicle, H0 = (x, z) => 0;
    for (const v of techs) {
      if (v.state === 'wait') { const d = v.pos.distanceTo(pl.pos); if (d < 7) v.h = turnTo(v.h, Math.atan2(pl.pos.x - v.pos.x, pl.pos.z - v.pos.z), dt * 3); v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, 0, d < 4 ? 'talk' : 'idle'); }
      else if (v.state === 'follow') {   // on foot behind her pushing his bike, climbing into her car, or getting on his own bike/scooter when she rides one
        const tgt = veh ? veh.pos : pl.pos, dx = tgt.x - v.pos.x, dz = tgt.z - v.pos.z, d = Math.hypot(dx, dz), o = v.own;
        if (twoWheels(veh) && o && !o.parked) { v.state = 'mount'; v.mt = 0; toast('🚲 ' + fmt(T('houston.techRide'), {who:T('houston.types.' + v.data.type), what:T('houston.techVeh')[o.kind]}), 3); continue; }
        if (veh && !twoWheels(veh) && o && !o.parked) o.parked = true;   // she took the car: his bike stays here
        if (o && !o.parked) { const sx = Math.cos(v.h), sz = -Math.sin(v.h), nx = v.pos.x - sx * 0.62, nz = v.pos.z - sz * 0.62, md = Math.hypot(nx - o.x, nz - o.z); o.x = nx; o.z = nz; o.h = turnTo(o.h, v.h, dt * 8); ownPlace(v, md); }   // walking it by the handlebar
        if (veh && !twoWheels(veh) && d < (veh.radius || 1) + 2.2 && Math.abs(veh.vF || 0) < 2) { v.veh = veh; techLabel(v);
          if (veh.kind !== 'scooter' && E.hasDoors(veh)) { v.state = 'board'; v.bd = {t:0, from:v.pos.clone(), path:E.doorPath(veh, v.pos, -1)}; v.bd.len = E.pathLen(v.bd.from, v.bd.path); }   // round the car to the passenger door
          else { v.state = 'ride'; sfx(520, 0.06, 'triangle', 0.03); } }
        else { const sp = d > 2.2 ? Math.min(veh ? 6 : 5.2, d * 1.4) : 0; if (sp) { v.pos.x += dx / d * sp * dt; v.pos.z += dz / d * sp * dt; resolve(v.pos, 0.35); v.h = turnTo(v.h, Math.atan2(dx, dz), dt * 6); }
          v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, sp, sp > 4.5 ? 'run' : 'walk'); }
      } else if (v.state === 'mount') {   // swing a leg over his own bike / step onto his scooter
        const o = v.own; v.mt += dt; if (o.parked) { o.parked = false; }
        const dd = Math.hypot(o.x - v.pos.x, o.z - v.pos.z); if (dd > 0.3) { const sp = Math.min(4, dd * 4); v.pos.x += (o.x - v.pos.x) / dd * sp * dt; v.pos.z += (o.z - v.pos.z) / dd * sp * dt; v.h = turnTo(v.h, Math.atan2(o.x - v.pos.x, o.z - v.pos.z), dt * 8); v.c.root.position.copy(v.pos); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, sp, 'walk'); if (v.mt < 6) continue; }
        v.pos.set(o.x, 0, o.z); v.h = o.h; v.state = 'cycle'; sfx(o.kind === 'bike' ? 900 : 300, 0.12, o.kind === 'bike' ? 'sine' : 'sawtooth', 0.03, o.kind === 'bike' ? 1200 : 500); techLabel(v); continue;
      } else if (v.state === 'cycle') {   // riding his own bike/scooter a few metres behind her
        const o = v.own, w = pl.vehicle;
        const site = sites.find(q => !q.done && !q.tech && Math.hypot(v.pos.x - q.x, v.pos.z - q.z) < 6 && Math.hypot(pl.pos.x - q.x, pl.pos.z - q.z) < 9);
        if (site || !twoWheels(w)) { // get off: park beside him, then on foot (to the post, or after her)
          o.parked = !!site; o.spd = 0; const sx = Math.cos(o.h), sz = -Math.sin(o.h); v.pos.set(o.x + sx * 0.7, 0, o.z + sz * 0.7); resolve(v.pos, 0.35);
          if (site) { site.tech = v; v.site = site; v.state = 'walkIn'; toast('🔧 ' + T('houston.techOut'), 2.4); } else v.state = 'follow';
          v.c.root.rotation.set(0, v.h, 0); techLabel(v); continue; }
        const back = 3.2 + (techs.indexOf(v) % 2) * 0.8, tx = pl.pos.x - Math.sin(w.h) * back + Math.cos(w.h) * 0.9, tz = pl.pos.z - Math.cos(w.h) * back - Math.sin(w.h) * 0.9;
        const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz), want = d > 0.6 ? Math.min(o.kind === 'bike' ? 11 : 10, d * 1.6 + Math.abs(w.vF || 0) * 0.6) : 0;
        o.spd += clamp(want - o.spd, -12 * dt, 6 * dt); const st = o.spd * dt;
        if (d > 0.05) o.h = turnTo(o.h, Math.atan2(dx, dz), dt * (2 + o.spd * 0.4));
        if (d > 45) { o.x = tx; o.z = tz; o.h = w.h; }   // fell far behind (a jump, a teleport): catch up
        o.x += Math.sin(o.h) * st; o.z += Math.cos(o.h) * st; const P2 = new THREE.Vector3(o.x, 0, o.z); resolve(P2, 0.4); o.x = P2.x; o.z = P2.z; ownPlace(v, st);
        v.pos.set(o.x, 0, o.z); v.h = o.h; v.c.root.position.set(o.x, o.kind === 'scooter' ? 0.17 : 0.05, o.z); v.c.root.rotation.set(0, o.h, 0); animChar(v.c, dt, 0, o.kind === 'scooter' ? 'scooter' : 'ride');
        continue;
      } else if (v.state === 'board') {   // walk to the passenger door, open it, sit down, pull it shut
        const w = v.veh, b = v.bd, OPEN = 0.4, IN = 0.6, CLOSE = 0.35; b.t += dt;
        if (pl.vehicle !== w || Math.abs(w.vF || 0) > 2.5) { E.carDoor(w, -1, 0); v.state = 'follow'; v.c.root.visible = true; continue; }
        const walkT = b.len / 3.4, t = b.t - walkT, [sx, sz] = localToWorld(w, -0.38, -0.15), door = b.path[b.path.length - 1];
        if (b.t < walkT) { const q = E.pathAt(b.from, b.path, b.t * 3.4); v.pos.set(q.x, 0, q.z); v.h = turnTo(v.h, q.h, dt * 10); v.c.root.position.copy(v.pos); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, 3.4, 'walk'); }
        else if (t < OPEN) { E.carDoor(w, -1, t / OPEN); v.h = turnTo(v.h, w.h + Math.PI / 2, dt * 12); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, 0, 'talk'); if (!b.click) { b.click = 1; sfx(420, 0.06, 'square', 0.03, 300); } }
        else if (t < OPEN + IN) { const k = (t - OPEN) / IN; E.carDoor(w, -1, 1); v.pos.set(door.x + (sx - door.x) * k, 0, door.z + (sz - door.z) * k); v.h = turnTo(v.h, w.h, dt * 9); v.c.root.position.set(v.pos.x, w.pos.y + CAR_SEAT * k, v.pos.z); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, 0, k < 0.5 ? 'enter' : 'drive'); }
        else { const k = Math.min(1, (t - OPEN - IN) / CLOSE); E.carDoor(w, -1, 1 - k); v.pos.set(sx, 0, sz); v.h = w.h; v.c.root.position.set(sx, w.pos.y + CAR_SEAT, sz); v.c.root.rotation.set(0, w.h, 0); animChar(v.c, dt, 0, 'drive'); if (k >= 1) { v.state = 'ride'; sfx(110, 0.18, 'square', 0.05, 70); } }
        continue;
      } else if (v.state === 'alight') {   // open the passenger door, step out beside the car, swing it shut; then on to the post (or back to following her)
        const w = v.veh, b = v.bd, OPEN = 0.38, OUT = 0.6, CLOSE = 0.34; b.t += dt; const [sx, sz] = localToWorld(w, -0.38, -0.15), [dx2, dz2] = localToWorld(w, ...E.doorSpot(w, -1));
        if (b.t < OPEN) { E.carDoor(w, -1, b.t / OPEN); v.c.root.position.set(sx, w.pos.y + CAR_SEAT, sz); v.c.root.rotation.set(0, w.h, 0); animChar(v.c, dt, 0, 'drive'); if (!b.click) { b.click = 1; sfx(420, 0.06, 'square', 0.03, 300); } }
        else if (b.t < OPEN + OUT) { const k = (b.t - OPEN) / OUT; E.carDoor(w, -1, 1); v.pos.set(sx + (dx2 - sx) * k, 0, sz + (dz2 - sz) * k); v.h = turnTo(v.h, w.h - Math.PI / 2, dt * 8); v.c.root.position.set(v.pos.x, w.pos.y + CAR_SEAT * (1 - k), v.pos.z); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, k < 0.5 ? 0 : 1.5, k < 0.5 ? 'enter' : 'walk'); }
        else { const k = Math.min(1, (b.t - OPEN - OUT) / CLOSE); E.carDoor(w, -1, 1 - k); v.h = turnTo(v.h, w.h + Math.PI / 2, dt * 10); v.c.root.rotation.set(0, v.h, 0); animChar(v.c, dt, 0, 'idle');
          if (k >= 1) { sfx(110, 0.18, 'square', 0.05, 70); if (b.site) { v.site = b.site; v.state = 'walkIn'; toast('🔧 ' + T('houston.techOut'), 2.4); } else v.state = 'follow'; techLabel(v); } }
        continue;
      } else if (v.state === 'ride') {   // seated beside her in the car, standing behind her on the scooter
        const w = v.veh; if (pl.vehicle !== w || (pl.anim && pl.anim.type === 'exit' && pl.anim.v === w && w.kind !== 'scooter')) { if (w.kind !== 'scooter' && E.hasDoors(w)) { v.state = 'alight'; v.bd = {t:0}; techLabel(v); continue; } v.state = 'follow'; v.pos.set(w.pos.x + Math.cos(w.h) * 1.6, 0, w.pos.z - Math.sin(w.h) * 1.6); techLabel(v); continue; }
        const scoot = w.kind === 'scooter', [x, z] = localToWorld(w, scoot ? 0 : -0.38, scoot ? -0.22 : -0.15);
        v.pos.set(x, 0, z); v.c.root.position.set(x, w.pos.y + (scoot ? 0.2 : CAR_SEAT), z); v.c.root.rotation.set(0, w.h, scoot ? (w.bank || 0) : 0); animChar(v.c, dt, 0, scoot ? 'scooter' : 'drive');
        const site = sites.find(o => !o.done && !o.tech && Math.hypot(w.pos.x - o.x, w.pos.z - o.z) < 4.5);
        if (site && Math.abs(w.vF || 0) < 1.5) { site.tech = v; v.site = site;
          if (!scoot && E.hasDoors(w)) { v.state = 'alight'; v.bd = {t:0, site}; techLabel(v); }
          else { v.state = 'walkIn'; v.c.root.rotation.set(0, 0, 0); techLabel(v); toast('🔧 ' + T('houston.techOut'), 2.4); } }
      }
      if (v.state === 'follow' && !veh) { const site = sites.find(o => !o.done && !o.tech && Math.hypot(v.pos.x - o.x, v.pos.z - o.z) < 3.5); if (site) { site.tech = v; v.site = site; v.state = 'walkIn'; techLabel(v); } }
      if (v.state === 'walkIn') {   // to the spot in front of the post
        const o = v.site, px = o.x + 1.9, pz = o.z - 0.75, dx = px - v.pos.x, dz = pz - v.pos.z, d = Math.hypot(dx, dz);
        if (d > 0.15) { const sp = Math.min(2.4, d * 3); v.pos.x += dx / d * sp * dt; v.pos.z += dz / d * sp * dt; v.h = turnTo(v.h, Math.atan2(dx, dz), dt * 8); v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, sp, 'walk'); }
        else { v.state = 'work'; v.workT = 0; v.h = Math.PI; o.post = chargerPost(o.x + 1.9, o.z - 1.6, Math.PI); o.post.g.scale.set(1, 0.05, 1); v.drill.visible = true; techLabel(v); }
      } else if (v.state === 'work') {   // 7 seconds with the drill: the post rises, sparks fly
        const o = v.site; v.workT += dt; o.prog = Math.min(1, v.workT / 7); o.post.g.scale.set(1, 0.05 + 0.95 * o.prog, 1); v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, 0, 'aim');
        v.sparkT = (v.sparkT || 0) - dt; if (v.sparkT <= 0) { v.sparkT = 0.3; try { burst(E.confetti, o.x + 1.9, 0.6 + o.prog * 1.1, o.z - 1.35, 8, 1.2, [new THREE.Color(0xffe080), new THREE.Color(0xffb020)]); } catch (e) {} if (Math.hypot(pl.pos.x - o.x, pl.pos.z - o.z) < 30) sfx(1400 + Math.random() * 600, 0.05, 'square', 0.012, 900); }
        if (Math.round((o.prog - dt / 7) * 20) !== Math.round(o.prog * 20)) siteLabel(o);
        if (v.workT >= 7) { v.state = 'done'; v.drill.visible = false; o.done = true; chargers++; techLabel(v); siteLabel(o);
          toast(fmt(T('houston.chDone'), {n:chargers, need:NCH}), 3); jingle(); updHUD(); try { burst(E.confetti, o.x, 1.5, o.z, 50, 4, [new THREE.Color(0x3aff9a), new THREE.Color(0xffffff), new THREE.Color(0x3ad1ff)]); } catch (e) {}
          if (houDone()) E.later(() => toast(T('houston.goalDone'), 3.5), 1600); }
      } else if (v.state === 'done') { v.c.root.position.copy(v.pos); v.c.root.rotation.y = v.h; animChar(v.c, dt, 0, v.workT < 9.5 ? 'cheer' : 'idle'); v.workT += dt; }
      const show = v.state !== 'done' && v.state !== 'ride' && v.state !== 'board' && v.state !== 'alight' && Math.hypot(v.pos.x - pl.pos.x, v.pos.z - pl.pos.z) < 60; v.tag.style.display = show ? '' : 'none'; if (show) E.place(v.tag, v.pos.x, 2.75, v.pos.z);
    }
  }
  function updChargers(dt) {
    const pl = E.player, v = pl.vehicle, pos = v ? v.pos : pl.pos;
    for (const o of sites) { if (!o.done && !o.tech && !activeTech() && Math.hypot(pos.x - o.x, pos.z - o.z) < 3.5 && (o.hintT || 0) <= 0) { o.hintT = 8; toast('🔧 ' + T('houston.needTech'), 3); } if (o.hintT > 0) o.hintT -= dt;
      E.place(o.el, o.x, 3.2, o.z); o.el.style.opacity = o.done ? 0.7 : 1; }
    updTechs(dt);
    // the smog thins with every charger in service
    const want = 1 - chargers / NCH; smog += (want - smog) * Math.min(1, dt * 0.6);
    if (scene.fog && FOG0) { scene.fog.color.copy(FOG0.c).lerp(SMOG.c, smog * 0.75); scene.fog.near = FOG0.n + (SMOG.n - FOG0.n) * smog; scene.fog.far = FOG0.f + (SMOG.f - FOG0.f) * smog; }
    for (const o of sites) if (o.post && o.done) o.post.ring.material.emissiveIntensity = 1.2 + Math.sin(performance.now() / 300) * 0.5;
  }
  const houDone = () => E.count >= P.need && dissuaded >= ND && chargers >= NCH;
  P.extraPowers = ['t5', 't5', 't5', 't5', 't10', 't10', 'mega', 'boca', 'check', 'heart', 'fuel', 't5'];   // more bonus tokens spread over the map
  P.build = () => {
    dissuaded = 0; crowd = []; traffic = []; eCars = []; walkers = [];
    world();
    E.bounds = [-LIM, LIM, -LIM, LIM];
    // the 'rocker' type is left out for now (its model is being reworked)
    const types = ['skater', 'cowboy', 'geek', 'owner', 'grandpa', 'lawyer', 'engineer', 'mason', 'uni', 'grandma', 'business'];
    const spots = [];
    BT.forEach((row, bz) => row.forEach((t, bx) => { if (!(bx === 1 && bz === 2) && t !== 'M') { spots.push([BC[bx] + rand(-12, 12), BC[bz] + (Math.random() < 0.5 ? 17.3 : -17.3)]); if (Math.random() < 0.4) spots.push([BC[bx] + (Math.random() < 0.5 ? 17.3 : -17.3), BC[bz] + rand(-12, 12)]); } }));
    for (let i = 0; i < 6; i++) spots.push([pick([rand(-38, -10), rand(10, 38)]), 41]);
    const nV = E.voterN(46);   // plenty of friendly voters on the streets
    pedGraph(); pedClear();
    shuffle(spots).slice(0, nV).forEach(([x, z], i) => { const t = types[i % types.length]; const v = E.addVoter(makeChar(outfit(t)), x, z, {type:t}); v.wander = true; v.home = v.pos.clone(); v.wt = rand(0, 4); });
    const PATHS = E.enemyPaths([[[-144, -150], [-144, 60]], [[-48, 150], [-48, 20]], [[0, -150], [0, -48], [40, -48]], [[150, 48], [-30, 48]], [[-150, -48], [20, -48]], [[48, 48], [96, 48], [96, 96], [48, 96]], [[48, -150], [48, 0], [96, 0]], [[-96, 96], [-10, 96]], [[48, 20], [48, 100]], [[20, -96], [150, -96]], [[-96, -150], [-96, -60]], [[144, -40], [144, 140]], [[96, -150], [96, -60]], [[-48, -96], [-150, -96]]]);   // 15 % more Trumpists on patrol
    PATHS.forEach((path, i) => {
      const f = i % 3 === 2;
      const c = f ? makeChar({npc:'enemy_hou_maga', female:true, skin:0xf3d3b8, hair:0xd9b26a, style:'long', top:0xb0122a, bottom:'dress', hat:'redcap', angry:true, shoes:0xf0f0f0, extras:['phone']})
                  : makeChar({npc:'enemy_hou_maga', skin:pick([0xf3d3b8, 0xe9c09c]), hair:0x5a3e2b, style:'short', beard:pick([0x5a3e2b, 0x8a6a3a, 0x3b2a1e]), top:{tex:'plaid', a:'#8a2020', b:'#3a0d0d', c:'#000'}, longSleeve:true, legs:{tex:'denim', a:'#34507a'}, hat:'redcap', angry:true, shoes:'boots'});
      E.addEnemy(c, path.map(([x, z]) => [x + (Math.abs(x) % 48 === 0 ? 7 : 0), z + (Math.abs(z) % 48 === 0 ? 7 : 0)]), {lines:'houston.fake', patrol:2.1, chase:4.4, mode:f ? 'phone' : 'walk'});
    });
    const all = [];
    for (let i = 0; i < 16; i++) traffic.push(carAgent(pick(['sedan', 'suv', 'pickup', 'sedan']), pick(CARCOL), rectLoop(LOOPRECTS[i % LOOPRECTS.length]), rand(8.5, 12), false, all));
    const nE = E.diff === 'hard' ? 6 : E.diff === 'easy' ? 3 : 4;
    for (let i = 0; i < nE; i++) eCars.push(carAgent('pickup', 0xa8101f, rectLoop(LOOPRECTS[[0, 1, 3, 2, 4, 5][i]]), rand(7.5, 9.5), true, all));
    // people on the pavements: they walk around their block (some with a dog), a few joggers
    for (let i = 0; i < 18; i++) { const bx = i % 6, bz = (i * 5 + 2) % 6; if (BT[bz][bx] === 'M') continue; const x0 = S[bx], x1 = S[bx + 1], z0 = S[bz], z1 = S[bz + 1], o = 7;
      const route = [[x0 + o, z0 + o], [x1 - o, z0 + o], [x1 - o, z1 - o], [x0 + o, z1 - o]]; if (i % 2) route.reverse();
      const jog = i % 6 === 3, c = makeChar(outfit(jog ? 'student' : pick(['crowd', 'worker', 'business', 'grandpa', 'grandma', 'uni', 'retiree']))); scene.add(c.root);
      const k = rand(0, 4) | 0, t = rand(0, 1), a = route[k], b = route[(k + 1) % 4];
      const w = {c, route, wp:(k + 1) % 4, pos:new THREE.Vector3(a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t), h:Math.atan2(b[0] - a[0], b[1] - a[1]), sp:jog ? 3.2 : rand(1.1, 1.5), jog, dog:null, pause:0};
      if (!jog && Math.random() < 0.4) { const dg = PROP.dogGLB(1 + (rand(0, 3) | 0), rand(0.62, 0.78)); scene.add(dg.g);
        const leash = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:12}, () => new THREE.Vector3())), new THREE.LineBasicMaterial({color:lin(pick([0xc81e2a, 0x1d5fb0, 0x2a2a2a]))})); leash.frustumCulled = false; scene.add(leash);
        dg.leash = leash; dg.side = Math.random() < 0.5 ? -1 : 1; dg.g.position.set(w.pos.x + Math.sin(w.h), 0, w.pos.z + Math.cos(w.h)); dg.g.rotation.y = w.h; w.dog = dg; }
      walkers.push(w); }
    E.addVehicle(makeVehicle('ev', 0xe9ecef), -74.4, -5.4, 0, 'ev');   // her electric car on the driveway, clear of the bins and the mailbox, nose to the street
    E.addVehicle(makeVehicle('scooter', 0x1d7a4a), -77.6, -9.4, 0, 'scooter');
    { const pole = mesh(CG.cyl, toon(0xdddddd, {metalness:0.7}), scene, -82.8, 3, -9.9); pole.scale.set(0.06, 6, 0.06); const fl = flagMesh('us', 1.6, 1); fl.position.set(-81.95, 5.4, -9.9); scene.add(fl); E.circle(-82.8, -9.9, 0.12); }
    homeEl = E.label('', '<div class="beacon home">🏠 <span>' + esc(T('houston.home')) + '</span></div>');
    setupChargers(); setupTechs(); FOG0 = scene.fog ? {c:scene.fog.color.clone(), n:scene.fog.near, f:scene.fog.far} : null;
    E.setHero(P.hero, -80, -2.8, 0); E.cam.pitch = 0.32; E.cam.snap = true; // in front of her porch, so the camera behind her is not under the porch roof
  };
  P.qKey = 'houston.q';
  P.question = (v) => { if (v.data.tech) { if (activeTech()) { toast('🔧 ' + T('houston.techBusy'), 2.6); return null; } const q = T('houston.evq')[E.drawT('houston.evq')]; return {who:'🔧 ' + T('houston.types.' + v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; }
    const q = T('houston.q')[v.data.qi]; return {who:T('houston.types.' + v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.counters = () => [['🗳️ ' + T('houston.counter'), E.count, P.need], ['📢 ' + T('ui.disCounter'), dissuaded, ND], ['⚡ ' + T('houston.chargers'), chargers, NCH]];   // no cap: extras score
  P.goalMet = houDone;
  P._sites = () => sites; P._techs = () => techs;   // debug / tests
  P.goal = () => { if (houDone()) return T('houston.goalDone'); const g = []; if (E.count < P.need) g.push(fmt(T('houston.goal'), {n:E.count, need:P.need})); if (dissuaded < ND) g.push(fmt(T('ui.disGoal'), {d:dissuaded, nd:ND})); if (chargers < NCH) g.push(fmt(T('houston.chGoal'), {n:chargers, need:NCH})); return g.join(' · '); };
  P.onConvert = () => { if (E.count === P.need) E.later(() => toast(P.goal(), 3.5), 1500); };
  P.onMegaphone = (kind) => {
    const pp = E.player.pos, ph = E.player.h, fx = Math.sin(ph), fz = Math.cos(ph), was = houDone(); let nc = 0;
    for (const c of eCars) { const dx = c.pos.x - pp.x, dz = c.pos.z - pp.z, l = Math.hypot(dx, dz) || 1;
      if (kind === 'phone' ? (l > 16 || (l > 1.1 && (dx * fx + dz * fz) / l < Math.cos(0.4))) : c.pos.distanceTo(pp) >= 14) continue;   // megaphone: all around; phone: only what the beam is aimed at
      c.flee = 6; c.cd = 6; c.bubT = 2;   // they speed off and leave you alone for a while
      if (!c.dis) { c.dis = true; nc++; c.el.innerHTML = '<div class="bubble">🏳️ ' + esc(T('ui.disBubble')) + '</div>'; } else c.el.innerHTML = '<div class="bubble">😣 ' + esc(T('ui.repelled')) + '</div>'; }   // a car talked out of it counts as a dissuasion (once per car)
    dissuaded += nc;
    nc += (() => { const n = E.disHit(18); dissuaded += n; return n; })();
    if (nc) { toast('🏳️ ' + fmt(T('ui.disOk'), {d:dissuaded, nd:ND}), 2.2); jingle(); updHUD(); if (!was && houDone()) E.later(() => toast(T('houston.goalDone'), 3.5), 1600); }
  };
  function loopPos(t, o) { // rounded square of half-size 250 (corner radius 8 on the centreline), o = lane offset outwards
    const A = 250, R = 8, r = R + o, Sg = 2 * (A - R), seg = Sg + r * Math.PI / 2, d = t * seg * 4, k = Math.floor(d / seg) % 4, u = d - k * seg;
    let x, z, ry; if (u < Sg) { x = -(A - R) + u; z = -(A + o); ry = Math.PI / 2; } else { const a = (u - Sg) / r; x = A - R + r * Math.sin(a); z = -(A - R) - r * Math.cos(a); ry = Math.PI / 2 - a; }
    for (let i = 0; i < k; i++) { const nx = -z; z = x; x = nx; ry -= Math.PI / 2; }
    return [x, z, ry];
  }
  P.update = (dt) => {
    for (const f of FZA) f.o.rotation.y += f.spin * dt;   // the mall's revolving door
    E.disUpdate(dt); updChargers(dt);
    const all = traffic.concat(eCars);
    traffic.forEach(c => driveAgent(c, dt, all));
    eCars.forEach(c => {
      driveAgent(c, dt, all);
      c.bub -= dt;
      if (c.bub <= 0 && c.pos.distanceTo(E.player.pos) < 45) { c.bub = rand(5, 9); c.bubT = 3; c.el.innerHTML = '<div class="bubble bad">📢 ' + esc(pick(T('houston.carFake'))) + '</div>'; if (c.pos.distanceTo(E.player.pos) < 25) window.S('veh_car_horn', {pos:c.pos, ref:10}) || sfx(330, 0.25, 'square', 0.03, 300); }
      if (c.bubT > 0) { c.bubT -= dt; E.place(c.el, c.pos.x, 3.4, c.pos.z); } else c.el.style.display = 'none';
    });
    E.place(homeEl, HOME.x, 8.5, HOME.z); homeEl.classList.toggle('pulse', houDone());
    if (houDone()) { const pp = E.player.vehicle ? E.player.vehicle.pos : E.player.pos; if (Math.hypot(pp.x - HOME.x, pp.z - HOME.z) < 7) E.complete(); }
  };
  P.always = (dt) => {
    if (pumps) pumps.forEach(p => { p.ph += dt * 1.5; p.beam.rotation.x = Math.sin(p.ph) * 0.28; });
    if (hwCars) hwCars.forEach(h => { // highway cars follow the loop along rounded corners, each in its own lane, always facing where they drive
      h.t = (h.t + h.sp * dt * 0.55 + 1) % 1; const o = h.sp > 0 ? -3.6 : 3.6, p = loopPos(h.t, o);
      h.v.g.position.set(p[0], 9.6, p[1]); h.v.g.rotation.y = p[2] + (h.sp < 0 ? Math.PI : 0); vxRoll(h.v, Math.abs(h.sp) * 1100 * 0.55 * dt, dt); });
    if (walkers) walkers.forEach(w => { // pavement walkers: follow their block facing where they go, pause now and then, step around obstacles
      const t = w.route[w.wp], dx = t[0] - w.pos.x, dz = t[1] - w.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.6) w.wp = (w.wp + 1) % w.route.length;
      if (w.pause > 0) w.pause -= dt; else if (!w.jog && Math.random() < dt * 0.02) w.pause = rand(2, 5);
      const pl = E.player.vehicle ? E.player.vehicle.pos : E.player.pos, near = Math.hypot(pl.x - w.pos.x, pl.z - w.pos.z) < (E.player.vehicle ? 3.2 : 0.9);
      const sp = w.pause > 0 || near ? 0 : w.sp; w.h = turnTo(w.h, Math.atan2(dx, dz), dt * 6);
      if (sp > 0) { w.pos.x += Math.sin(w.h) * sp * dt; w.pos.z += Math.cos(w.h) * sp * dt; resolve(w.pos, 0.3); for (const v of E.vehicles) if (v !== E.player.vehicle) pushOut(w.pos, v.pos, v.radius * 0.8 + 0.4); }
      w.c.root.position.copy(w.pos); w.c.root.rotation.y = w.h; animChar(w.c, dt, sp, w.jog ? 'run' : 'walk');
      if (w.dog) { const dg = w.dog, lead = 1.05 + Math.sin(dg.t * 0.3) * 0.25, side = dg.side * (0.55 + Math.sin(dg.t * 0.21) * 0.2);   // the dog walks a little ahead and to one side, drifting on the lead
        const tx = w.pos.x + Math.sin(w.h) * lead - Math.cos(w.h) * side, tz = w.pos.z + Math.cos(w.h) * lead + Math.sin(w.h) * side, g = dg.g;
        const dx = tx - g.position.x, dz = tz - g.position.z, dd = Math.hypot(dx, dz), v = Math.min(dd * 4, sp > 0 ? sp * 1.6 : 1.5);
        if (dd > 0.02) { g.position.x += dx / dd * Math.min(dd, v * dt); g.position.z += dz / dd * Math.min(dd, v * dt); }
        const want = dd > 0.15 ? Math.atan2(dx, dz) : w.h; g.rotation.y += Math.atan2(Math.sin(want - g.rotation.y), Math.cos(want - g.rotation.y)) * Math.min(1, dt * 6);
        dg.anim(dt, dd > 0.06 ? Math.max(sp, v * 0.8) : 0);
        const hand = (w.c.wrists ? w.c.wrists[1] : w.c.root).getWorldPosition(_lv), p = dg.leash.geometry.attributes.position, sag = Math.max(0.05, 0.35 - hand.distanceTo(dg.collar) * 0.18);
        for (let i = 0; i < 12; i++) { const k = i / 11; p.setXYZ(i, hand.x + (dg.collar.x - hand.x) * k, hand.y + (dg.collar.y - hand.y) * k - Math.sin(k * Math.PI) * sag, hand.z + (dg.collar.z - hand.z) * k); }
        p.needsUpdate = true; }
    });
  };
  P.onLang = () => { if (homeEl) homeEl.innerHTML = '<div class="beacon home">🏠 <span>' + esc(T('houston.home')) + '</span></div>'; sites.forEach(siteLabel); techs.forEach(techLabel); };
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.05) * 80, 35, Math.cos(t * 0.05) * 80); camera.lookAt(0, 0, 0); };
  P.mini = {x0:-LIM, x1:LIM, z0:-LIM, z1:LIM,
    bg(g, mx, mz, s) {
      g.fillStyle = '#7aa85a'; g.fillRect(mx(-LIM), mz(-LIM), 2 * LIM * s, 2 * LIM * s);
      g.fillStyle = '#44464d'; for (const v of S) { if (v === 0) { g.fillRect(mx(-6), mz(-LIM), 12 * s, (LIM + MALLZ[0]) * s); g.fillRect(mx(-6), mz(MALLZ[1]), 12 * s, (LIM - MALLZ[1]) * s); } else g.fillRect(mx(v - 6), mz(-LIM), 12 * s, 2 * LIM * s); g.fillRect(mx(-LIM), mz(v - 6), 2 * LIM * s, 12 * s); }
      g.fillStyle = '#d9cbb0'; for (const b of E.boxes) if (b.h > 2.5 && b.h < 40 && Math.abs(b.x0) < LIM + 10 && Math.abs(b.z0) < LIM + 10) g.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s);
    },
    marks(g, mx, mz) {
      g.fillStyle = '#1d3f7a'; g.beginPath(); g.arc(mx(HOME.x), mz(HOME.z), 7, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
      g.font = 'bold 10px sans-serif'; g.fillStyle = '#fff'; g.fillText('⌂', mx(HOME.x) - 4, mz(HOME.z) + 4);
      for (const v of techs) if (v.state === 'wait') { g.fillStyle = '#1d5fb0'; g.beginPath(); g.arc(mx(v.pos.x), mz(v.pos.z), 5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 'bold 8px sans-serif'; g.fillText('🔧', mx(v.pos.x) - 5, mz(v.pos.z) + 3); }
      for (const o of sites) { g.fillStyle = o.done ? '#8a8f96' : '#1aa860'; g.beginPath(); g.arc(mx(o.x), mz(o.z), 6, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = '#fff'; g.font = 'bold 9px sans-serif'; g.fillText('⚡', mx(o.x) - 4, mz(o.z) + 3); }
      for (const c of eCars) { g.fillStyle = '#ff2030'; g.fillRect(mx(c.pos.x) - 3, mz(c.pos.z) - 3, 6, 6); }
      for (const v of E.vehicles) { g.fillStyle = '#ff9a00'; g.fillRect(mx(v.pos.x) - 2, mz(v.pos.z) - 2, 4, 4); }
    }
  };
  P.focus = HOME;
  P._kit = {people:() => crowd.concat(E.voters.filter(v => v.converted).map(v => v.c)), traffic:() => traffic, walkers:() => walkers, voters:() => E.voters.filter(v => v.converted).map(v => v.c)};   // for the epilogue (js/mini_orbit.js)
  P.outroDur = 9;
  P.outroStart = () => {
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; e.el.style.display = 'none'; e.converted = true; });
    eCars.forEach(c => { c.v.g.visible = false; c.el.style.display = 'none'; });
    traffic.forEach(c => { if (Math.hypot(c.pos.x - HOME.x, c.pos.z - HOME.z) < 45) c.v.g.visible = false; });
    walkers.forEach(w => { if (Math.hypot(w.pos.x - HOME.x, w.pos.z - HOME.z) < 30) { w.c.root.visible = false; if (w.dog) { w.dog.g.visible = false; w.dog.leash.visible = false; } } });
    homeEl.style.display = 'none'; sites.forEach(o => o.el.style.display = 'none'); techs.forEach(v => { v.tag.style.display = 'none'; v.drill.visible = false; });
    E.player.c.root.visible = true;
    // the voters you convinced gather on the lawn and the pavement on both sides of the hero; neighbours with flags further out
    E.voters.filter(v => v.converted).forEach((v, i) => { const side = i % 2 ? 1 : -1, k = i >> 1; v.custom = true; v.pos.set(HOME.x + side * (2.6 + (k % 5) * 2.1), 0, HOME.z + 3 + (k / 5 | 0) * 2.2); v.c.root.position.copy(v.pos); v.c.root.rotation.y = -side * 0.35; });
    for (let i = 0; i < 12; i++) { const o = outfit('crowd'); o.flag = i % 3 ? 'us' : 'tx'; const c = makeChar(o); const side = i % 2 ? 1 : -1; c.root.position.set(HOME.x + side * rand(13.5, 19), 0, HOME.z + rand(1.5, 6.5)); c.root.rotation.y = -side * 0.6; c.root.traverse(m => m.castShadow = false); scene.add(c.root); crowd.push(c); }
  };
  P.outroUpdate = (dt, t) => {
    E.sky.setNight(clamp((t - 0.5) / 4, 0, 0.75));
    const a = Math.sin(t * 0.15) * 0.5;
    camera.position.lerp(tmpV.set(HOME.x + Math.sin(a) * 9, 5, HOME.z + 16.5 + Math.cos(a) * 1.5), 1 - Math.exp(-dt * 1.4)); // from the street, in front of the house
    camera.lookAt(HOME.x, 2.6, HOME.z);
    const pc = E.player.c; pc.root.position.set(HOME.x, 0, HOME.z + 4); pc.root.rotation.set(0, 0, 0); animChar(pc, dt, 0, 'cheer');
    E.voters.forEach(v => { if (v.converted) animChar(v.c, dt, 0, 'cheer'); }); crowd.forEach(c => animChar(c, dt, 0, 'flag'));
    if (t > 2.5 && Math.random() < dt * 2) { burst(E.fw, HOME.x + rand(-40, 40), rand(25, 45), HOME.z - rand(30, 60), 140, 14, [pick(CC), new THREE.Color(0xff3b5c), new THREE.Color(0x3aa0ff)]); sfx(rand(90, 150), 0.4, 'triangle', 0.04, 40); }
  };
  P.news = () => ({kicker:T('houston.news.kicker'), title:T('houston.news.title'), line:T('houston.news.line'),
    bars:[[T('houston.news.a'), 53.3, 'linear-gradient(90deg,#1d6fd0,#3aa0ff)', T('houston.news.won')], [T('houston.news.b'), 46.7, '#c8102e']]});
  return P;
})());
