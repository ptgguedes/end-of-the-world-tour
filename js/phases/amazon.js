'use strict';
/* =====================================================================
   FASE 7 — AMAZONAS · Sul do Amazonas, beira do rio · Agosto 2028
   Temporada de queimadas: focos de incêndio criminoso se espalham pela
   floresta. Iara, brigadista, apaga os focos com a bomba costal (segurar
   R / clique / RT), convence ribeirinhos e agricultores com fatos e
   enfrenta os caminhões de madeira ilegal (o megafone os faz parar).
   O céu clareia conforme o fogo é controlado.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -95, X1 = 95, Z0 = -95, Z1 = 95, RX = 62, NEED2 = 20, NEED3 = 8, AX = -8, AZ = 66; // aldeia (indigenous village) centre
  const P = {
    npcRegion:'amz', // NPC models: this map's own cast first (npc_amz_<kind>_<f|m>), then the shared cast
    id:'amazon', cine:true, npcGround:true, flag:'br', music:'boi', callMode:'video', need:10, touch:['talk', 'fire', 'sprint', 'use', 'mega'], touchIcons:{fire:'extinguish'}, touchLabels:{fire:'extinguish'},
    sky:{top:0x9a8a78, bot:0xe8b878, fog:0xc8a078, sunPos:[-300, 200, -900], clouds:3, hemi:0.5, sunColor:0xffc890},
    hero:{glb:'models/hero_amazon.glb', female:true, skin:0x9a6a44, eye:0x1a1008, hair:0x0d0a08, style:'long', top:0xe86a10, longSleeve:true, legs:0x3a4a2a, shoes:'boots', bootColor:0x2a2a2a, hat:'helmet', hatColor:0xe8e8e0, extras:['backpack', 'megaphone'], packColor:0xc8a020},
  };
  let dis, done, aldeiaEl, natives, glowMat, emberMat;
  const allDone = () => E.count >= P.need && put >= NEED2 && dis >= NEED3;
  function finish() { if (done || !allDone()) return; done = true; toast(T('amazon.goVillage'), 5); jingle(); updHUD(); }
  let SPR = null;
  let fires, put, trucks, sprayT, fireTex, smokeTex, burnMat, crowd, skyK, villagers;
  const FCOL = [new THREE.Color(0xffd040), new THREE.Color(0xff8020), new THREE.Color(0xff3010)];

  function textures() {
    glowMat = glowMat || new THREE.MeshBasicMaterial({map:canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(255,170,60,.8)'); gr.addColorStop(0.5, 'rgba(255,90,20,.3)'); gr.addColorStop(1, 'rgba(255,60,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }), transparent:true, depthWrite:false, blending:THREE.AdditiveBlending});
    emberMat = emberMat || new THREE.SpriteMaterial({color:0xffb040, blending:THREE.AdditiveBlending, depthWrite:false, transparent:true});
    fireTex = fireTex || canvasTex(128, 256, (g, w, h) => { // layered tongues of flame: red outer body, orange mid, white-yellow core
      const tongue = (cx, top, wd, col0, col1) => { const gr = g.createLinearGradient(0, h, 0, top); gr.addColorStop(0, col0); gr.addColorStop(1, col1); g.fillStyle = gr; g.beginPath(); g.moveTo(cx - wd, h - 4); g.bezierCurveTo(cx - wd * 1.3, h * 0.6, cx - wd * 0.2, top + (h - top) * 0.45, cx + wd * 0.15, top); g.bezierCurveTo(cx + wd * 0.5, top + (h - top) * 0.5, cx + wd * 1.3, h * 0.65, cx + wd, h - 4); g.fill(); };
      g.globalCompositeOperation = 'lighter';
      tongue(64, 6, 46, 'rgba(255,60,0,.9)', 'rgba(140,10,0,0)'); tongue(40, 70, 26, 'rgba(255,80,0,.8)', 'rgba(160,20,0,0)'); tongue(92, 50, 24, 'rgba(255,80,0,.8)', 'rgba(160,20,0,0)');
      tongue(60, 50, 30, 'rgba(255,170,30,.95)', 'rgba(255,90,0,0)'); tongue(78, 96, 18, 'rgba(255,190,40,.9)', 'rgba(255,100,0,0)');
      tongue(64, 120, 17, 'rgba(255,255,220,1)', 'rgba(255,220,80,0)'); const b = g.createRadialGradient(64, 238, 2, 64, 238, 50); b.addColorStop(0, 'rgba(255,250,200,.9)'); b.addColorStop(1, 'rgba(255,120,0,0)'); g.fillStyle = b; g.fillRect(0, 180, w, 76); });
    const _old = null && canvasTex(64, 128, (g, w, h) => { const gr = g.createRadialGradient(32, 96, 2, 32, 80, 60); gr.addColorStop(0, 'rgba(255,255,200,1)'); gr.addColorStop(0.25, 'rgba(255,200,60,.95)'); gr.addColorStop(0.55, 'rgba(255,90,10,.7)'); gr.addColorStop(1, 'rgba(120,20,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(60, 50, 64, 100, 32, 126); g.bezierCurveTo(0, 100, 4, 50, 32, 2); g.fill(); });
    smokeTex = smokeTex || canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(90,85,80,.55)'); gr.addColorStop(1, 'rgba(90,85,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  }
  function spawnFire(x, z) {
    if (fires.length >= 40 || x < X0 + 4 || x > RX - 8 || z < Z0 + 4 || z > Z1 - 4) return null;
    if (fires.some(f => Math.hypot(f.x - x, f.z - z) < 5)) return null;
    if ((x > 24 && z > -40 && z < 49) || Math.abs(z) < 7.5 || (x > 6 && x < 27 && z > 5 && z < 32) || Math.abs(z + 52) < 5 || (Math.abs(x + 17) < 5 && z < 0) || Math.hypot(x - AX, z - AZ) < 21) return null; // never on the road, in the village, the camp or the stream
    if (E.boxes.some(b => x > b.x0 - 1.6 && x < b.x1 + 1.6 && z > b.z0 - 1.6 && z < b.z1 + 1.6)) return null;
    const g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    const flames = [];
    for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:fireTex, color:FCOL[i % 3], blending:THREE.AdditiveBlending, depthWrite:false, transparent:true, rotation:rand(-0.12, 0.12)})); s.center.set(0.5, 0.08); const a = i / 9 * 6.28, r = i < 3 ? 0.2 : rand(0.6, 1.3); s.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); g.add(s); flames.push({s, ph:rand(0, 6), k:i < 3 ? 1.25 : rand(0.55, 0.95)}); }
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1, 20), glowMat); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.06; g.add(glow);
    const emb = []; for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(emberMat); s.scale.set(0.12, 0.12, 1); g.add(s); emb.push({s, t:rand(0, 1), a:rand(0, 6.28), r:rand(0.2, 1.2)}); }
    const smoke = []; for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex, depthWrite:false, transparent:true})); g.add(s); smoke.push({s, t:i / 4}); }
    const burn = new THREE.Mesh(new THREE.CircleGeometry(1, 20), burnMat); burn.rotation.x = -Math.PI / 2; burn.position.set(x, 0.03, z); scene.add(burn);
    const f = {x, z, g, flames, smoke, burn, glow, emb, k:0.35, spread:rand(6, 10), alive:true, el:null};
    fires.push(f); return f;
  }
  function tree(x, z, big) { // emergent tree (samaúma) or understory tree: trunk + layered crowns, baked
    { const th = big ? rand(17, 24) : rand(7.5, 12); (P._trees || (P._trees = [])).push([x, z, th]); const vg = typeof VM !== 'undefined' && VM.make(big ? 'A15' : 'A16', th); if (vg) { vg.position.set(x, 0, z); bake(vg); E.circle(x, z, big ? 0.9 : 0.4); return; } }   // the Tripo model when it loaded
    const g = new THREE.Group(); const h = big ? rand(16, 24) : rand(7, 12);
    mesh(CG.trunk, barkM, g, 0, h / 2, 0).scale.set(big ? 0.62 : 0.26, h, big ? 0.62 : 0.26);
    if (big) for (let i = 0; i < 4; i++) { const b = mesh(CG.box, barkM, g, 0, 0.9, 0); b.scale.set(0.12, 1.8, 1.6); b.rotation.y = i * Math.PI / 4; } // buttress roots
    // irregular layered crown: clumps at different heights and distances, a few limbs reaching out to them
    const n = big ? 9 : 5; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rand(-0.4, 0.4), r = (big ? rand(1.5, 4.5) : rand(0.4, 1.8)), y = h + rand(-1.6, 1.2) - (i % 3 === 0 ? (big ? 2.5 : 1.2) : 0);
      const c = mesh(CG.blob, pick(leafMs), g, Math.cos(a) * r, y, Math.sin(a) * r); const s = big ? rand(2.8, 5) : rand(1.5, 2.8); c.scale.set(s, s * rand(0.45, 0.7), s * rand(0.85, 1.15));
      if (big && i % 2 === 0) { const l = mesh(CG.cyl, barkM, g, Math.cos(a) * r * 0.5, y - 1.2, Math.sin(a) * r * 0.5); l.scale.set(0.18, r * 1.2 + 1, 0.18); l.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9); } }
    VEG.sprigs(g, 0, h - 0.3, 0, big ? 6 : 2.6, big ? 3 : 1.6, big ? 6 : 2.6, big ? 12 : 5, VEG.cut('sprig', VEG.tex('sprig'), 0x8ab070), big ? 1.5 : 0.9);
    g.rotation.y = Math.random() * 6; g.position.set(x, 0, z); bake(g); E.circle(x, z, big ? 0.9 : 0.4);
  }
  let barkM, leafMs, waterM, birds;
  const AT = {}, atex = (k, w, h, d) => AT[k] || (AT[k] = canvasTex(w, h, d));
  const plankT = () => atex('plank', 256, 256, (g, w, h) => { // weathered painted boards
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(0,0%,${rand(82, 98)}%)`; g.fillRect(x, 0, 31, h); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x + 31, 0, 1, h);
      for (let k = 0; k < 6; k++) { g.fillStyle = 'rgba(60,40,20,.12)'; g.fillRect(x + rand(2, 28), rand(0, h), 1, rand(20, 90)); } if (Math.random() < 0.5) { g.fillStyle = 'rgba(70,50,30,.35)'; g.beginPath(); g.ellipse(x + rand(8, 24), rand(0, h), 3, 5, 0, 0, 7); g.fill(); } }
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(60,40,20,.28)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const thatchT = () => atex('thatch', 256, 256, (g, w, h) => { g.fillStyle = '#a88a50'; g.fillRect(0, 0, w, h); for (let y = -8; y < h; y += 26) { for (let i = 0; i < 240; i++) { g.strokeStyle = `hsl(${rand(34, 46)},${rand(30, 50)}%,${rand(32, 62)}%)`; g.lineWidth = 1; const x = Math.random() * w; g.beginPath(); g.moveTo(x, y + rand(-4, 4)); g.lineTo(x + rand(-3, 3), y + 30); g.stroke(); } g.fillStyle = 'rgba(40,25,10,.35)'; g.fillRect(0, y + 24, w, 3); } });
  const deckT = () => atex('deck', 128, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = `hsl(${rand(26, 34)},${rand(26, 38)}%,${rand(34, 48)}%)`; g.fillRect(0, y, w, 15); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, y + 15, w, 1); for (let k = 0; k < 5; k++) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(rand(0, w), y + rand(1, 13), rand(10, 50), 1); } g.fillStyle = 'rgba(20,20,20,.5)'; g.fillRect(6, y + 6, 2, 2); g.fillRect(w - 10, y + 6, 2, 2); } });
  const zincT = () => atex('zinc', 128, 128, (g, w, h) => { g.fillStyle = '#a8aeb4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + 4, 0, 3, h); } for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(150,80,30,${rand(0.1, 0.3)})`; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(4, 16), rand(8, 30), 0, 0, 7); g.fill(); } });
  const rutsT = () => atex('ruts', 256, 256, (g, w, h) => { g.fillStyle = '#c47a42'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 2); for (const y of [78, 178]) { const gr = g.createLinearGradient(0, y - 22, 0, y + 22); gr.addColorStop(0, 'rgba(90,50,24,0)'); gr.addColorStop(0.5, 'rgba(90,50,24,.6)'); gr.addColorStop(1, 'rgba(90,50,24,0)'); g.fillStyle = gr; g.fillRect(0, y - 22, w, 44); for (let x = 0; x < w; x += 9) { g.fillStyle = 'rgba(60,30,14,.35)'; g.fillRect(x, y - 9, 4, 18); } }
    for (let i = 0; i < 5; i++) { const x = rand(0, w), y = pick([78, 178]) + rand(-6, 6); g.fillStyle = 'rgba(70,60,50,.7)'; g.beginPath(); g.ellipse(x, y, rand(10, 24), rand(4, 8), 0, 0, 7); g.fill(); g.fillStyle = 'rgba(160,190,210,.35)'; g.beginPath(); g.ellipse(x - 2, y - 1, 7, 2.5, 0, 0, 7); g.fill(); }
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(120,150,70,.5)'; g.fillRect(rand(0, w), pick([rand(0, 26), rand(230, 256), rand(118, 138)]), rand(2, 5), rand(2, 5)); } });
  const rippleT = () => atex('ripple', 256, 256, (g, w, h) => { g.fillStyle = '#6a7850'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(${Math.random() < 0.5 ? '210,220,190' : '40,52,34'},${rand(0.06, 0.2)})`; g.lineWidth = rand(1, 2.5); const x = rand(0, w), y = rand(0, h), l = rand(14, 50); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + l / 2, y + rand(-3, 3), x + l, y); g.stroke(); } });
  const ashT = () => atex('ash', 256, 256, (g, w, h) => { g.fillStyle = '#5a5046'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.25, 2); for (let i = 0; i < 60; i++) { g.fillStyle = pick(['rgba(20,16,12,.5)', 'rgba(170,165,155,.3)', 'rgba(120,90,50,.3)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(6, 30), rand(4, 16), rand(0, 3), 0, 7); g.fill(); } });
  // ---- refined surfaces (colour + relief): painted plank walls, palm thatch, decks, beach sand, short grass, burnt ground
  const XT = {}, xt = (k, w, h, draw, nk = 2) => XT[k] || (XT[k] = (() => { const c = BAPORT.cv(w, h, draw); return {map:BAPORT.tx(c), normal:BAPORT.nrm(c, nk)}; })());
  const xmat = (t, rx, ry, o = {}) => { const m = stdMat(Object.assign({map:t.map.clone(), normalMap:t.normal.clone(), roughness:0.85}, o)); for (const k of ['map', 'normalMap']) { m[k].repeat.set(rx, ry); m[k].wrapS = m[k].wrapT = THREE.RepeatWrapping; m[k].needsUpdate = true; } return m; };
  const R = (a, b) => a + Math.random() * (b - a);
  const plank2 = () => xt('plank2', 256, 256, (g, w, h) => { g.fillStyle = '#f2f2f0'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 32) { g.fillStyle = `hsl(0,0%,${R(86, 98)}%)`; g.fillRect(x + 1, 0, 30, h); for (let k = 0; k < 18; k++) { g.fillStyle = `rgba(90,70,50,${R(0.04, 0.12).toFixed(2)})`; g.fillRect(x + R(2, 29), R(0, h), 1, R(30, 140)); }
      if (Math.random() < 0.6) { g.fillStyle = 'rgba(120,96,70,.55)'; g.beginPath(); g.ellipse(x + R(6, 26), R(10, h - 10), R(3, 9), R(10, 40), 0, 0, 7); g.fill(); }   // paint peeled off down to the grey wood
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, 0, 1.5, h); g.fillStyle = '#ffffff'; g.fillRect(x - 4, 0, 8, h); g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x + 4, 0, 1.5, h); g.fillStyle = 'rgba(255,255,255,.6)'; g.fillRect(x - 4, 0, 1, h);   // a batten over each seam
      for (const y of [18, 128, 238]) { g.fillStyle = 'rgba(40,30,20,.7)'; g.fillRect(x - 1, y, 2, 2); } }
    const gr = g.createLinearGradient(0, h * 0.62, 0, h); gr.addColorStop(0, 'rgba(70,60,40,0)'); gr.addColorStop(1, 'rgba(70,72,40,.42)'); g.fillStyle = gr; g.fillRect(0, h * 0.62, w, h * 0.38);   // damp and mildew at the foot of the wall
    BAPORT.streaks(g, 0, 0, w, h, 26, 'rgba(70,55,35,.18)'); }, 2.4);
  const thatch2 = () => xt('thatch2', 512, 512, (g, w, h) => { g.fillStyle = '#8a6c38'; g.fillRect(0, 0, w, h);
    for (let y = -20; y < h + 20; y += 32) { for (let i = 0; i < 520; i++) { const x = Math.random() * w, l = R(30, 46); g.strokeStyle = `hsl(${R(32, 44)},${R(28, 48)}%,${R(30, 66)}%)`; g.lineWidth = R(0.8, 2); g.beginPath(); g.moveTo(x, y + R(-4, 4)); g.quadraticCurveTo(x + R(-3, 3), y + l * 0.5, x + R(-4, 4), y + l); g.stroke(); }
      const sh = g.createLinearGradient(0, y + 24, 0, y + 34); sh.addColorStop(0, 'rgba(30,18,6,0)'); sh.addColorStop(1, 'rgba(30,18,6,.55)'); g.fillStyle = sh; g.fillRect(0, y + 24, w, 10); g.fillStyle = 'rgba(255,240,190,.12)'; g.fillRect(0, y + 1, w, 3); }
    BAPORT.speck(g, 0, 0, w, h, 400, ['rgba(30,20,8,.25)', 'rgba(60,70,30,.18)'], [2, 5]); }, 3.2);
  const deck2 = () => xt('deck2', 256, 256, (g, w, h) => { for (let y = 0; y < h; y += 21) { g.fillStyle = `hsl(${R(24, 32)},${R(24, 36)}%,${R(30, 44)}%)`; g.fillRect(0, y, w, 20); for (let k = 0; k < 14; k++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,230,190'},.12)`; g.fillRect(R(0, w), y + R(1, 18), R(20, 90), 1); }
      g.fillStyle = 'rgba(0,0,0,.65)'; g.fillRect(0, y + 20, w, 1.5); for (const x of [10, 128, 246]) { g.fillStyle = 'rgba(30,25,20,.8)'; g.fillRect(x, y + 5, 2, 2); g.fillRect(x, y + 14, 2, 2); } const jx = R(30, 220); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(jx, y, 1.5, 20); }
    BAPORT.speck(g, 0, 0, w, h, 300, ['rgba(20,15,10,.15)', 'rgba(90,110,60,.12)'], [1, 4]); }, 2.2);
  const sand2 = () => xt('sand2', 256, 256, (g, w, h) => { g.fillStyle = '#d8bc8a'; g.fillRect(0, 0, w, h); BAPORT.speck(g, 0, 0, w, h, 9000, ['rgba(255,245,220,.18)', 'rgba(120,90,50,.16)', 'rgba(90,70,40,.12)'], [1, 2]);
    for (let y = 0; y < h; y += R(7, 12)) { g.strokeStyle = 'rgba(120,90,50,.16)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); }   // wind ripples
    for (let i = 0; i < 14; i++) { const x = R(0, w), y = R(0, h), a = R(0, 6.28); for (let k = 0; k < 4; k++) { const fx = x + Math.cos(a) * k * 18 + Math.sin(a) * (k % 2 ? 5 : -5), fy = y + Math.sin(a) * k * 18 - Math.cos(a) * (k % 2 ? 5 : -5); g.fillStyle = 'rgba(110,80,45,.22)'; g.beginPath(); g.ellipse(fx, fy, 3, 6, a + Math.PI / 2, 0, 7); g.fill(); } }   // footprints
    BAPORT.speck(g, 0, 0, w, h, 60, ['rgba(90,70,50,.5)', 'rgba(240,230,210,.6)'], [2, 4]); }, 1.6);
  const grass2 = () => xt('grass2', 256, 256, (g, w, h) => { g.fillStyle = '#6a8a3a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = R(0, w), y = R(0, h), r = R(18, 60), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, pick(['rgba(150,160,70,.3)', 'rgba(40,80,30,.3)', 'rgba(140,120,60,.25)'])); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; for (const ox of [-w, 0, w]) for (const oy of [-h, 0, h]) g.fillRect(x - r + ox, y - r + oy, r * 2, r * 2); }
    for (let i = 0; i < 9000; i++) { g.fillStyle = pick(['rgba(30,60,20,.35)', 'rgba(160,190,90,.3)', 'rgba(100,130,50,.3)', 'rgba(190,170,100,.18)']); g.fillRect(Math.random() * w, Math.random() * h, 1, R(2, 5)); } }, 2);
  const ash2 = () => xt('ash2', 256, 256, (g, w, h) => { g.fillStyle = '#4a4038'; g.fillRect(0, 0, w, h); BAPORT.speck(g, 0, 0, w, h, 7000, ['rgba(20,16,12,.35)', 'rgba(180,175,165,.22)', 'rgba(110,80,45,.2)'], [1, 3]);
    for (let i = 0; i < 30; i++) { const x = R(0, w), y = R(0, h), r = R(10, 34), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, pick(['rgba(15,12,10,.5)', 'rgba(150,145,135,.35)', 'rgba(120,80,40,.3)'])); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(15,10,8,.75)'; g.lineWidth = R(1.5, 3.5); const x = R(0, w), y = R(0, h), a = R(0, 3.14), l = R(8, 28); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }   // charred twigs
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,120,30,.55)'; g.fillRect(R(0, w), R(0, h), 1.5, 1.5); } }, 2);
  const ROOF = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 1); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, {depth:1, bevelEnabled:false}); g.translate(0, 0, -0.5); return g; })(); // gable prism, ridge along z
  const LOWB = new THREE.IcosahedronGeometry(1, 1), CYL6 = new THREE.CylinderGeometry(1, 1, 1, 6);
  const MM = {};
  const mm = (k, f) => MM[k] || (MM[k] = f());
  const tankG = () => mm('tankG', () => new THREE.LatheGeometry([[0, 0], [0.9, 0], [0.97, 0.06], [1.0, 0.2], [1.06, 1.7], [1.12, 1.9], [1.14, 2.0], [0.98, 2.06], [0.55, 2.22], [0.5, 2.36], [0, 2.4]].map(([r, y]) => new THREE.Vector2(r, y)), 28));
  const tankM = (col) => mm('tank' + col, () => stdMat({color:col, map:BAPORT.tx(BAPORT.cv(256, 128, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 10; y < h * 0.8; y += 14) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, y, w, 3); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(0, y + 3, w, 2); } BAPORT.streaks(g, 0, 0, w, h, 20, 'rgba(60,70,50,.2)'); })), roughness:0.45}));
  const waterTank = (parent, x, y, z, col, sc = 1) => { const t = mesh(tankG(), tankM(col), parent, x, y, z); t.scale.setScalar(sc); t.castShadow = true; const pipe = mesh(CG.cyl, toon(0xe8e8e2), parent, x + sc * 1.02, y + 0.25 * sc, z); pipe.scale.set(0.05, 0.4 * sc, 0.05); pipe.rotation.z = Math.PI / 2; const tap = mesh(CG.cyl, toon(0x2a5a9a), parent, x + sc * 1.2, y + 0.2 * sc, z); tap.scale.set(0.06, 0.12, 0.06); return t; };
  const zincM = () => mm('zinc2', () => BATEX.mat('roof:#a8aeb4', 3, 2, {side:THREE.DoubleSide}));
  const thatchM = () => mm('thatch2', () => xmat(thatch2(), 2, 1.5, {roughness:1, side:THREE.DoubleSide}));
  const fringeM = () => mm('fringe', () => stdMat({map:BAPORT.tx(BAPORT.cv(256, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 520; i++) { const x = Math.random() * w, l = R(26, 62); g.strokeStyle = `hsl(${R(32, 44)},${R(30, 48)}%,${R(28, 58)}%)`; g.lineWidth = R(1, 2.4); g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R(-4, 4), l); g.stroke(); } })), transparent:true, alphaTest:0.35, side:THREE.DoubleSide, roughness:1}));
  const l2w = (x, z, ry, lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
  // open areas where the forest does not grow (and where fires do not start)
  const openGround = (x, z) => Math.abs(z) < 9 || (x > 24 && z > -40 && z < 49) || (x > -86 && x < -26 && z > 14 && z < 76) || (Math.abs(x + 17) < 5 && z < 0) || (x > 6 && x < 27 && z > 5 && z < 32) || Math.abs(z + 52) < 4.5 || Math.hypot(x - AX, z - AZ) < 17;
  // stringers under both ends of a flight of 4 treads (rise 0.356) and a handrail on each side: newel posts top and bottom, a middle post, sloped top rail and mid rail.
  // frame: origin (px, pz) turned by ry; the flight runs down along +z from the deck edge zt, first tread at z0, tread run 'run', deck top Ht, rails at cx ± half
  function stairDress(px, pz, ry, cx, zt, z0, run, Ht, half, woodM) {
    const sg = new THREE.Group(); sg.position.set(px, 0, pz); sg.rotation.y = ry; PGA.add(sg);
    const rise = 0.356, y0 = Ht - rise, sl = rise / run, rail = mm('rail', () => surf('bark', 2, 1, {color:0x9a7448, roughness:0.8})), hr = 0.92;
    const beam = (m, xx, za, ya, zb, yb, w, h) => { const L = Math.hypot(zb - za, yb - ya), b = mesh(CG.box, m, sg, xx, (ya + yb) / 2, (za + zb) / 2); b.rotation.x = Math.atan2(ya - yb, zb - za); b.scale.set(w, h, L); b.castShadow = true; return b; };
    const zS0 = zt + 0.06, yS0 = y0 - 0.13 + (z0 - zS0) * sl, zS1 = z0 + (y0 - 0.13) / sl;
    for (const k of [-half + 0.08, half - 0.08]) beam(woodM, cx + k, zS0, yS0, zS1, 0, 0.06, 0.2);
    const zb = z0 + 3 * run, yb = y0 - 3 * rise;
    for (const k of [-half, half]) { const xx = cx + k;
      const pb = mesh(CG.box, rail, sg, xx, (yb + hr + 0.04) / 2, zb); pb.scale.set(0.09, yb + hr + 0.04, 0.09); pb.castShadow = true;   // bottom newel post, from the ground
      const pt = mesh(CG.box, rail, sg, xx, Ht + hr / 2, zt); pt.scale.set(0.08, hr, 0.08);                                              // top post on the deck edge
      const zm = (zb + zt) / 2, ym = y0 - (zm - z0) * sl; const pm = mesh(CG.box, rail, sg, xx, (ym + hr) / 2, zm); pm.scale.set(0.06, ym + hr, 0.06);
      beam(rail, xx, zt, Ht + hr, zb, yb + hr, 0.07, 0.06); beam(rail, xx, zt, Ht + hr * 0.5, zb, yb + hr * 0.5, 0.045, 0.045);
      const cap = mesh(CG.box, rail, sg, xx, yb + hr + 0.06, zb); cap.scale.set(0.12, 0.04, 0.12);
      const [wx, wz] = l2w(px, pz, ry, xx, (zt + zb) / 2); E.obb(wx, wz, 0.1, zb - zt + 0.1, ry, 99); }
  }
  function palafita(x, z, ry, o = {}) { // stilt house of the riverside people: plank walls, veranda with railing, steps you can climb, thatched or zinc gable roof
    const W = o.w || 6, Dp = o.d || 4.6, V = 1.6, H0 = 1.7, wh = o.wh || 2.5, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry;
    const col = o.col || pick([0x3a8ac8, 0xe8c040, 0x2f8a4a, 0xd85a3a, 0xf2f2ea, 0x7ab8a0, 0xe89ab0]), wallM = mm('wall' + col, () => xmat(plank2(), 2, 1, {color:col, roughness:0.8}));
    const wood = mm('wood', () => surf('bark', 2, 1, {color:0xc8a070, roughness:0.85})), deck = mm('deck', () => xmat(deck2(), 1, 2, {roughness:0.85})), trim = toon(pick([0xf2f2ea, 0x1d5fb0, 0x2a5a3a, 0x7a2a1a]), {roughness:0.7});
    const B = (m, px, py, pz, sx, sy, sz) => { const b = mesh(CG.box, m, g, px, py, pz); b.scale.set(sx, sy, sz); return b; };
    for (const sx of [-W / 2 + 0.3, 0, W / 2 - 0.3]) for (const sz of [-Dp / 2 + 0.3, Dp / 2 - 0.2, Dp / 2 + V - 0.2]) mesh(CG.cyl, barkM, g, sx, H0 / 2, sz).scale.set(0.11, H0, 0.11);
    for (const sx of [-W / 2 + 0.3, W / 2 - 0.3]) { const br = B(wood, sx, H0 * 0.5, 0.05, 0.06, 0.06, Dp * 1.05); br.rotation.x = 0.36; }
    B(deck, 0, H0, V / 2, W + 0.3, 0.16, Dp + V + 0.3);
    B(wallM, 0, H0 + 0.08 + wh / 2, 0, W, wh, Dp);
    const rf = mesh(ROOF, o.zinc ? zincM() : thatchM(), g, 0, H0 + wh + 0.05, V * 0.4); rf.scale.set(W + 1.3, o.zinc ? 1.3 : 1.9, Dp + V + 1.0);
    { const rh = o.zinc ? 1.3 : 1.9, rl = Dp + V + 1.0, rz = V * 0.4, ry0 = H0 + wh + 0.05;   // ridge cap along the top, and a ragged fringe of thatch (or a fascia board under the zinc) along both eaves
      B(o.zinc ? zincM() : thatchM(), 0, ry0 + rh + 0.02, rz, 0.34, 0.14, rl + 0.1).rotation.z = Math.PI / 4;
      for (const sx of [-1, 1]) { if (o.zinc) B(trim, sx * (W + 1.3) / 2, ry0 - 0.04, rz, 0.05, 0.16, rl); else { const fr = new THREE.Mesh(new THREE.PlaneGeometry(rl, 0.42), fringeM()); fr.position.set(sx * ((W + 1.3) / 2 - 0.02), ry0 - 0.12, rz); fr.rotation.set(0, sx * Math.PI / 2, 0); fr.rotateX(sx * 0.0); g.add(fr); } } }
    for (const sx of [-W / 2 + 0.15, W / 2 - 0.15]) B(wood, sx, H0 + 1.3, Dp / 2 + V - 0.15, 0.1, 2.5, 0.1);
    // railing: front (gap for the steps on the right) and both sides
    const gap = o.noStairs ? 0 : 1.5, fl = W - gap; if (!o.open) { B(wood, -gap / 2, H0 + 1.0, Dp / 2 + V - 0.12, fl, 0.07, 0.07); for (let k = -W / 2 + 0.2; k <= W / 2 - gap - 0.05; k += 0.45) B(wood, k, H0 + 0.55, Dp / 2 + V - 0.12, 0.05, 0.9, 0.05); }
    for (const sx of [-1, 1]) { B(wood, sx * (W / 2 - 0.1), H0 + 1.0, Dp / 2 + V / 2, 0.07, 0.07, V); for (let k = 0.3; k < V; k += 0.45) B(wood, sx * (W / 2 - 0.1), H0 + 0.55, Dp / 2 + k, 0.05, 0.9, 0.05); }
    { const dM = mm('door' + (col & 0xff), () => xmat(plank2(), 0.5, 1, {color:pick([0x6a4a2a, 0x2a5a8a, 0x8a2a1a, 0x2f6a3a]), roughness:0.8})); B(toon(0x120c08, {roughness:1}), -0.3, H0 + 1.1, Dp / 2 + 0.01, 0.9, 2.0, 0.04); const dr = B(dM, -0.75 + 0.02, H0 + 1.1, Dp / 2 + 0.36, 0.05, 1.96, 0.7); dr.rotation.y = 0.15;   // the door stands half open
      for (const sx of [-0.78, 0.18]) B(trim, sx, H0 + 1.12, Dp / 2 + 0.05, 0.1, 2.12, 0.06); B(trim, -0.3, H0 + 2.2, Dp / 2 + 0.05, 1.14, 0.1, 0.06); }
    const win = mm('win', () => stdMat({color:0x6a8490, roughness:0.12, metalness:0.35, emissive:0x1a2226}));
    const curt = toon(pick([0xd84a3a, 0xf2c400, 0x3a8ac8, 0xe89ab0]), {roughness:0.9});
    for (const sx of [-W / 2 + 1.0, W / 2 - 1.0]) { B(win, sx, H0 + 1.5, Dp / 2 + 0.01, 0.9, 0.9, 0.04); B(curt, sx - 0.28, H0 + 1.52, Dp / 2 + 0.035, 0.3, 0.84, 0.02); for (const [dx, dy, ww, hh] of [[0, 0.48, 1.04, 0.08], [0, -0.48, 1.1, 0.1], [-0.5, 0, 0.07, 0.96], [0.5, 0, 0.07, 0.96]]) B(trim, sx + dx, H0 + 1.5 + dy, Dp / 2 + 0.05, ww, hh, 0.06);
      for (const k of [-1, 1]) { const sh = B(trim, sx + k * 0.66, H0 + 1.5, Dp / 2 + 0.2, 0.44, 0.9, 0.04); sh.rotation.y = -k * 1.0; for (let j = -3; j <= 3; j++) B(toon(0x000000, {roughness:1, transparent:true, opacity:0.25}), sx + k * 0.66, H0 + 1.5 + j * 0.11, Dp / 2 + 0.2, 0.4, 0.012, 0.045).rotation.y = -k * 1.0; } }   // louvred shutters swung open
    for (const sx of [-1, 1]) { B(win, sx * (W / 2 + 0.01), H0 + 1.5, -0.3, 0.05, 0.9, 1.0); B(curt, sx * (W / 2 + 0.035), H0 + 1.52, -0.08, 0.02, 0.84, 0.34); for (const [dy, dz, hh, dd] of [[0.48, 0, 0.08, 1.14], [-0.48, 0, 0.1, 1.2], [0, -0.54, 0.96, 0.07], [0, 0.54, 0.96, 0.07], [0, 0, 0.9, 0.04]]) B(trim, sx * (W / 2 + 0.05), H0 + 1.5 + dy, -0.3 + dz, 0.06, hh, dd); }
    if (o.sign) { const sg = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.7, 0.6), stdMat({map:textTex(o.sign, {w:384, h:56, bg:o.signBg || '#1d6fb0', color:'#fff', size:o.sign.length > 18 ? 22 : 28})})), [sx, sz] = l2w(x, z, ry, 0, Dp / 2 + V + 0.2); sg.position.set(sx, H0 + wh - 0.1, sz); sg.rotation.y = ry; scene.add(sg); }
    if (o.cross) { B(toon(0xf2f2ea), 0, H0 + wh + 2.9, Dp / 2 + V * 0.4 + 0.3, 0.12, 1.5, 0.12); B(toon(0xf2f2ea), 0, H0 + wh + 3.2, Dp / 2 + V * 0.4 + 0.3, 0.8, 0.12, 0.12); }
    const sb = scene; g.traverse(m => { if (m.isMesh && m.geometry === CG.box && m.scale.y < 0.1) m.castShadow = false; });
    bake(g);
    // colliders: the house, the veranda (a platform 1.78 m up), its railing, the steps
    const ob = (lx, lz, w, d, h) => { const [cx, cz] = l2w(x, z, ry, lx, lz); E.obb(cx, cz, w, d, ry, h); };
    ob(0, 0, W, Dp, 99); ob(0, Dp / 2 + V / 2 + 0.08, W + 0.3, V + 0.15, H0 + 0.08);
    for (const sx of [-1, 1]) ob(sx * (W / 2 + 0.02), Dp / 2 + V / 2, 0.14, V, H0 + 1.05);
    if (!o.open) ob(-gap / 2, Dp / 2 + V + 0.02, fl, 0.14, H0 + 1.05);
    if (!o.noStairs) { const sxl = W / 2 - 0.75; for (let k = 0; k < 4; k++) { const top = H0 + 0.08 - 0.356 * (k + 1), lz = Dp / 2 + V + 0.35 + k * 0.42; const st = mesh(CG.box, deck, sb, 0, 0, 0); const [wx, wz] = l2w(x, z, ry, sxl, lz); st.position.set(wx, top - 0.04, wz); st.rotation.y = ry; st.scale.set(1.3, 0.08, 0.44); PGA.add(st); ob(sxl, lz, 1.3, 0.42, top); }
      stairDress(x, z, ry, sxl, Dp / 2 + V + 0.04, Dp / 2 + V + 0.35, 0.42, H0 + 0.08, 0.68, wood); }
    return {x, z, ry, W, Dp, V, H0};
  }
  let PGA; // props group (baked)
  function world() {
    textures(); PGA = new THREE.Group(); scene.add(PGA);
    barkM = surf('bark', 1, 2); leafMs = [0x88b070, 0x70a060, 0x98c080, 0x608850].map(c => surf('leaves', 1.5, 1.5, {color:c, roughness:0.9}));
    burnMat = stdMat({color:0x1a1410, roughness:1, transparent:true, opacity:0.85, depthWrite:false});
    const wood = mm('wood', () => surf('bark', 2, 1, {color:0xc8a070, roughness:0.85})), deck = mm('deck', () => xmat(deck2(), 1, 2, {roughness:0.85}));
    const PB = (m, x, y, z, sx, sy, sz, ry = 0) => { const b = mesh(CG.box, m, PGA, x, y, z); b.scale.set(sx, sy, sz); b.rotation.y = ry; return b; };
    plane(-1400, RX - 4.4, -1400, 1400, surf('forest', 95, 180), -0.05); plane(428, 1400, -1400, 1400, surf('forest', 62, 180), -0.05); // forest floor on both banks (not under the river)
    plane(RX - 4.6, 432, -1400, 1400, stdMat({color:0x3a3222, roughness:1}), -1.6);                                           // river bed
    // forest floor: leaf litter, roots and moss; sand and short grass in the village clearing
    const litter = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#4a4a26'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.2, 2);
      for (let i = 0; i < 900; i++) { g.fillStyle = pick(['#6a5a2a', '#7a6a32', '#5a6a2a', '#3a5a22', '#8a6a3a', '#4a3a1e']); g.save(); g.translate(Math.random() * w, Math.random() * h); g.rotate(Math.random() * 6.3); g.beginPath(); g.ellipse(0, 0, rand(2, 5), rand(1, 2), 0, 0, 7); g.fill(); g.restore(); }
      for (let i = 0; i < 12; i++) { g.strokeStyle = 'rgba(60,40,20,.5)'; g.lineWidth = rand(1.5, 3); g.beginPath(); let x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += rand(-16, 16); y += rand(-16, 16); g.lineTo(x, y); } g.stroke(); } });
    plane(X0 - 30, RX - 4, Z0 - 30, Z1 + 30, texMat(litter, 44, 44, {roughness:1}), 0.004);
    plane(25, RX - 4, -39, 48, xmat(grass2(), 10, 22, {roughness:0.95, color:0xd8e8c0}), 0.006);
    plane(37, 47.5, -34, 44, xmat(sand2(), 3, 24, {roughness:0.95, color:0xf0e0c8}), 0.009);                                         // the sandy village street
    // the river: wide brown-green water with slow ripples, a beach sloping into it, giant water lilies by the bank
    waterM = makeRiver();
    plane(RX - 3, 432, -1400, 1400, waterM, -0.22, false);
    { const g = new THREE.PlaneGeometry(10, 2800, 1, 1); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getX(i) > 0) p.setY(i, -0.75); const sm = xmat(sand2(), 3, 700, {roughness:0.9}); const m = new THREE.Mesh(g, sm); m.position.set(RX + 0.5, 0.012, 0); m.receiveShadow = true; scene.add(m); }
    E.box(RX + 2, 900, -1500, 1.8, 99); E.box(RX + 2, 900, 6.2, 1500, 99); E.box(77, 900, 1.8, 6.2, 99);
    { const I = InstBatch(), padM = toon(0x4f8a3a, {roughness:0.7}), rimM = toon(0x3a6a2a, {roughness:0.8}), flM = toon(0xf6e8f0, {roughness:0.6});
      for (let i = 0; i < 70; i++) { const x = RX + rand(5, 22), z = rand(-90, 90); if (z > -2 && z < 10) continue; const r = rand(0.5, 1.1); I.add('pad', CG.cyl, padM, x, -0.19, z, r, 0.03, r); I.add('rim', CG.cyl, rimM, x, -0.2, z, r * 1.07, 0.035, r * 1.07); if (i % 5 === 0) I.add('lily', CG.sph, flM, x + r * 1.3, -0.1, z, 0.22, 0.14, 0.22, 0, i % 2 ? 0xf6e8f0 : 0xf0a8c8); }
      I.build(false); }
    // dirt road with wheel ruts and puddles, the ramal to the north, the burnt pasture
    plane(X0 - 200, RX - 4, -5, 5, texMat(rutsT(), 60, 1, {roughness:0.95}), 0.012);
    { const m = texMat(rutsT(), 1, 16, {roughness:0.95}); m.map.center.set(0.5, 0.5); m.map.rotation = Math.PI / 2; m.map.repeat.set(16, 0.6); plane(-20, -14, Z0 - 120, -5, m, 0.011); }
    plane(-82, -28, 18, 72, xmat(ash2(), 9, 9, {roughness:1}), 0.008);
    // the igarapé: a shallow stream running to the river, with a plank bridge on the ramal
    plane(X0 - 200, RX - 3, -54.5, -49.5, mm('creek', () => { const m = stdMat({map:rippleT(), color:0x9ab8a8, roughness:0.08, metalness:0.3, transparent:true, opacity:0.85}); return m; }), 0.016);
    for (const z of [-55.4, -48.6]) plane(X0 - 200, RX - 3, z - 0.9, z + 0.9, surf('sand', 80, 1, {color:0xc8b088}), 0.013);
    PB(deck, -17, 0.22, -52, 6.6, 0.16, 8.6); E.box(-20.3, -13.7, -56.3, -47.7, 0.3); for (const s of [-1, 1]) { PB(wood, -17 + s * 3.2, 0.75, -52, 0.1, 0.1, 8.6); for (let z = -56; z <= -48; z += 2) PB(wood, -17 + s * 3.2, 0.5, z, 0.1, 0.9, 0.1); E.box(-17 + s * 3.2 - 0.08, -17 + s * 3.2 + 0.08, -56.3, -47.7, 1.1); }
    for (let i = 0; i < 26; i++) { const x = rand(X0, RX - 8), z = -52 + pick([-1, 1]) * rand(2.6, 3.6); if (Math.abs(x + 17) < 5) continue; const r = rand(0.35, 0.9); const st = mesh(LOWB, mm('rock', () => surf('granite', 1, 1, {color:0x9a9a90})), PGA, x, r * 0.25, z); st.scale.set(r, r * 0.6, r * rand(0.8, 1.2)); st.rotation.y = rand(0, 6); E.circle(x, z, r * 0.8, r * 0.75); }
    // burnt stumps, charred trunks and fences in the cleared pasture; the loggers' yard: log piles to climb, a sawmill shed, a skidder
    const charM = toon(0x2a2018, {roughness:1});
    for (let i = 0; i < 30; i++) { const x = rand(-80, -30), z = rand(20, 70); if (x > -62 && x < -40 && z > 38 && z < 58) continue; mesh(CG.cyl, charM, PGA, x, 0.4, z).scale.set(0.35, 0.8, 0.35); E.circle(x, z, 0.4, 0.8); }
    for (let i = 0; i < 8; i++) { const x = rand(-78, -34), z = rand(22, 68), a = rand(0, 3.1); if (x > -64 && x < -38 && z > 36 && z < 60) continue; const lg = mesh(CG.cyl, charM, PGA, x, 0.3, z); lg.scale.set(0.3, rand(4, 7), 0.3); lg.rotation.set(Math.PI / 2, 0, a); }
    for (let i = 0; i < 6; i++) { const x = rand(-75, -40), z = pick([rand(20, 30), rand(62, 70)]); const g = new THREE.Group(); const w = toon(0x8a5a30); mesh(CG.box, w, g, 0, 0.6, 0).scale.set(7, 0.15, 0.1); mesh(CG.box, w, g, 0, 1.1, 0).scale.set(7, 0.15, 0.1); for (const k of [-3.4, 0, 3.4]) mesh(CG.box, w, g, k, 0.7, 0).scale.set(0.15, 1.4, 0.15); g.position.set(x, 0, z); g.rotation.y = pick([0, Math.PI / 2]) ; bake(g); }
    const endM = mm('endg', () => stdMat({map:atex('endg', 128, 128, (g, w, h) => { g.fillStyle = '#c8a070'; g.fillRect(0, 0, w, h); for (let r = 4; r < 64; r += rand(3, 6)) { g.strokeStyle = `rgba(120,80,40,${rand(0.25, 0.55)})`; g.lineWidth = rand(1, 2); g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } g.fillStyle = '#5a3a1e'; g.beginPath(); g.arc(64, 64, 63, 0, 7); g.arc(64, 64, 57, 0, 7, true); g.fill(); }), roughness:0.9}));
    const logPile = (x, z, rows, len) => { // stacked trunks; the pile is a stepped platform
      for (let r = 0; r < rows; r++) for (let k = 0; k < rows - r; k++) { const zz = z + (k - (rows - r - 1) / 2) * 0.92, y = 0.46 + r * 0.8; const lg = mesh(CG.cyl, barkM, PGA, x, y, zz); lg.scale.set(0.46, len, 0.46); lg.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const e = mesh(CG.cyl, endM, PGA, x + s * (len / 2 + 0.01), y, zz); e.scale.set(0.45, 0.02, 0.45); e.rotation.z = Math.PI / 2; e.castShadow = false; } }
      for (let r = 0; r < rows; r++) { const hw = (rows - r) * 0.46; E.box(x - len / 2, x + len / 2, z - hw, z + hw, 0.9 + r * 0.8); } };
    logPile(-70, 44, 3, 7); logPile(-70, 52, 2, 7); logPile(-36, 50, 3, 6);
    { const g = new THREE.Group(), zn = zincM(); for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) mesh(CG.cyl, barkM, g, a, 1.7, b).scale.set(0.14, 3.4, 0.14);
      const rf = mesh(ROOF, zn, g, 0, 3.4, 0); rf.scale.set(9.4, 1.2, 7.2); mesh(CG.box, wood, g, 0, 0.85, 0).scale.set(4.4, 0.14, 1.3); for (const a of [-1.9, 1.9]) mesh(CG.box, wood, g, a, 0.42, 0).scale.set(0.14, 0.84, 1.1);
      const blade = mesh(CG.cyl, toon(0xc8ccd0, {metalness:0.9, roughness:0.25}), g, 0.4, 1.15, 0); blade.scale.set(0.55, 0.02, 0.55); blade.rotation.z = Math.PI / 2; const lg = mesh(CG.cyl, barkM, g, -0.9, 1.25, 0); lg.scale.set(0.32, 3, 0.32); lg.rotation.x = Math.PI / 2; lg.rotation.z = Math.PI / 2;
      for (let k = 0; k < 5; k++) mesh(CG.box, mm('board', () => toon(0xd8b880, {roughness:0.9})), g, 2.6, 0.06 + k * 0.1, 2.2).scale.set(3, 0.08, 0.9);
      g.position.set(-51, 0, 48); bake(g); E.box(-53.2, -48.8, 47.3, 48.7, 0.95); for (const [a, b] of [[-4, -3], [4, -3], [-4, 3], [4, 3]]) E.circle(-51 + a, 48 + b, 0.2); E.box(-49.9, -46.9, 49.7, 50.7, 0.55); }
    { // forest skidder (articulated logging tractor): worn yellow paint with mud, perforated grille, louvred hood, ROPS cab with glass and guard mesh,
      // curved dozer blade with a steel cutting edge, rear arch with grapple tongs and winch, big lugged tyres with yellow rims, exhaust, lights and steps
      const T = (k, w, h, d) => canvasTex(w, h, d);
      const wear = (c, w, h, mud) => { noiseOverlay(c, w, h, 0.07, 2);
        for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(40,30,10,${rand(0.15, 0.4)})`; c.lineWidth = rand(0.6, 1.6); c.beginPath(); const x = rand(0, w), y = rand(0, h); c.moveTo(x, y); c.lineTo(x + rand(-30, 30), y + rand(-6, 6)); c.stroke(); }   // scratches
        for (let i = 0; i < 18; i++) { c.fillStyle = `rgba(${pick(['120,70,30', '90,90,90', '150,90,40'])},${rand(0.25, 0.55)})`; c.beginPath(); c.ellipse(rand(0, w), rand(0, h), rand(1.5, 6), rand(1, 4), rand(0, 3), 0, 7); c.fill(); }   // chips and rust
        if (mud) { const gr = c.createLinearGradient(0, h * (1 - mud), 0, h); gr.addColorStop(0, 'rgba(110,70,35,0)'); gr.addColorStop(0.55, 'rgba(110,70,35,.55)'); gr.addColorStop(1, 'rgba(80,50,25,.85)'); c.fillStyle = gr; c.fillRect(0, h * (1 - mud), w, h * mud);
          for (let i = 0; i < 70; i++) { c.fillStyle = `rgba(95,60,30,${rand(0.3, 0.8)})`; c.beginPath(); c.arc(rand(0, w), h * (1 - mud * rand(0.2, 1.4)), rand(0.8, 4), 0, 7); c.fill(); } } };   // mud splashes
      const paintTex = T('skPaint', 256, 256, (c, w, h) => { c.fillStyle = '#e3ac1c'; c.fillRect(0, 0, w, h); const gr = c.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,240,180,.18)'); gr.addColorStop(1, 'rgba(0,0,0,.12)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); wear(c, w, h, 0.32); });
      const cleanTex = T('skPaint2', 128, 128, (c, w, h) => { c.fillStyle = '#e8b222'; c.fillRect(0, 0, w, h); wear(c, w, h, 0); });
      const paint = stdMat({map:paintTex, roughness:0.55, metalness:0.15}), paint2 = stdMat({map:cleanTex, roughness:0.5, metalness:0.15});
      const steelT = T('skSteel', 128, 128, (c, w, h) => { c.fillStyle = '#7d8084'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, 0.12, 1); for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(220,225,230,${rand(0.15, 0.45)})`; c.lineWidth = rand(0.5, 1.2); c.beginPath(); const y = rand(0, h); c.moveTo(rand(0, w), y); c.lineTo(rand(0, w), y + rand(-3, 3)); c.stroke(); } for (let i = 0; i < 12; i++) { c.fillStyle = `rgba(130,70,30,${rand(0.2, 0.5)})`; c.beginPath(); c.arc(rand(0, w), rand(0, h), rand(2, 7), 0, 7); c.fill(); } });
      const steel = stdMat({map:steelT, roughness:0.35, metalness:0.75}), chrome = toon(0xc8ccd0, {roughness:0.2, metalness:0.9}), dark = toon(0x1d1d1f, {roughness:0.75}), rub = toon(0x161616, {roughness:0.95});
      const grille = stdMat({map:T('skGrille', 128, 128, (c, w, h) => { c.fillStyle = '#0e0e0f'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 8) for (let x = (y / 8 % 2) * 4 + 4; x < w; x += 8) { c.fillStyle = '#3a3a3c'; c.beginPath(); c.arc(x, y, 2.4, 0, 7); c.fill(); } c.strokeStyle = '#d9a41a'; c.lineWidth = 8; c.strokeRect(0, 0, w, h); }), roughness:0.7, metalness:0.3});
      const louver = stdMat({map:T('skLouver', 128, 128, (c, w, h) => { c.fillStyle = '#e3ac1c'; c.fillRect(0, 0, w, h); for (let y = 14; y < h - 10; y += 12) { c.fillStyle = '#141414'; c.fillRect(12, y, w - 24, 5); c.fillStyle = 'rgba(255,240,180,.5)'; c.fillRect(12, y + 5, w - 24, 1.5); } wear(c, w, h, 0.2); }), roughness:0.55, metalness:0.15});
      const stripes = stdMat({map:T('skStripe', 128, 32, (c, w, h) => { c.fillStyle = '#f2c400'; c.fillRect(0, 0, w, h); c.fillStyle = '#121212'; for (let x = -h; x < w + h; x += 24) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + 12, h); c.lineTo(x + 12 + h, 0); c.lineTo(x + h, 0); c.fill(); } noiseOverlay(c, w, h, 0.12, 1); }), roughness:0.6});
      const glass = stdMat({color:0x23323c, roughness:0.05, metalness:0.4, transparent:true, opacity:0.5});
      const guard = stdMat({map:T('skGuard', 128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#1a1a1a'; c.lineWidth = 2.2; for (let i = -h; i < w + h; i += 14) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } }), transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.6, metalness:0.5});
      const tread = stdMat({map:T('skTread', 256, 64, (c, w, h) => { c.fillStyle = '#121212'; c.fillRect(0, 0, w, h); c.fillStyle = '#2c2c2c'; for (let x = 0; x < w; x += 32) { for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x, h / 2); c.lineTo(x + 18, h / 2 + s * h * 0.48); c.lineTo(x + 30, h / 2 + s * h * 0.48); c.lineTo(x + 12, h / 2); c.fill(); } } noiseOverlay(c, w, h, 0.12, 1); c.fillStyle = 'rgba(100,65,30,.35)'; for (let i = 0; i < 40; i++) c.fillRect(rand(0, w), rand(0, h), rand(2, 8), rand(2, 6)); }), roughness:0.95});
      const sidewall = stdMat({map:T('skSide', 128, 128, (c, w, h) => { c.fillStyle = '#161616'; c.fillRect(0, 0, w, h); c.strokeStyle = '#262626'; c.lineWidth = 3; for (const r of [56, 48, 40]) { c.beginPath(); c.arc(64, 64, r, 0, 7); c.stroke(); } c.fillStyle = '#2a2a2a'; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283; c.fillRect(64 + Math.cos(a) * 52 - 2, 64 + Math.sin(a) * 52 - 2, 4, 4); } const gr = c.createRadialGradient(64, 64, 30, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(100,65,30,.35)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), roughness:0.95});
      const rimM = stdMat({map:T('skRim', 128, 128, (c, w, h) => { c.fillStyle = '#e0a81a'; c.fillRect(0, 0, w, h); c.fillStyle = '#b8860f'; c.beginPath(); c.arc(64, 64, 34, 0, 7); c.fill(); c.fillStyle = '#e8b222'; c.beginPath(); c.arc(64, 64, 26, 0, 7); c.fill(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283; c.fillStyle = '#3a3a3a'; c.beginPath(); c.arc(64 + Math.cos(a) * 18, 64 + Math.sin(a) * 18, 3.4, 0, 7); c.fill(); c.fillStyle = '#9a9a9a'; c.beginPath(); c.arc(64 + Math.cos(a) * 18 - 0.8, 64 + Math.sin(a) * 18 - 0.8, 1.4, 0, 7); c.fill(); } c.fillStyle = '#222'; c.beginPath(); c.arc(64, 64, 8, 0, 7); c.fill(); wear(c, w, h, 0); const gr = c.createRadialGradient(64, 64, 40, 64, 64, 64); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(100,65,30,.6)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); }), roughness:0.5, metalness:0.2});
      const g = new THREE.Group(), B = (m, sx, sy, sz, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = mesh(CG.box, m, g, x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(rx, ry, rz); return o; };
      const C = (m, r, len, x, y, z, rx = 0, ry = 0, rz = 0, geo = CG.cyl) => { const o = mesh(geo, m, g, x, y, z); o.scale.set(r, len, r); o.rotation.set(rx, ry, rz); return o; };
      const openCyl = new THREE.CylinderGeometry(1, 1, 1, 28, 1, true), disc = new THREE.CircleGeometry(1, 28);
      // front frame + engine hood
      B(paint, 1.55, 0.95, 2.3, 0, 1.5, 1.45); B(paint2, 1.5, 0.12, 2.25, 0, 2.03, 1.45, -0.05);                      // hood body, top slightly sloping
      B(grille, 1.35, 0.8, 0.04, 0, 1.52, 2.62); B(dark, 1.6, 0.14, 0.18, 0, 1.0, 2.55);                               // grille, bumper
      for (const s of [-1, 1]) { const lv = B(louver, 0.04, 0.7, 1.4, s * 0.785, 1.55, 1.5); lv.rotation.y = s > 0 ? 0 : Math.PI;
        B(toon(0xfff2c0, {emissive:0xffe9a0, emissiveIntensity:0.4}), 0.22, 0.16, 0.05, s * 0.55, 1.85, 2.64); B(dark, 0.3, 0.24, 0.06, s * 0.55, 1.85, 2.61); }   // headlights
      B(dark, 1.4, 0.45, 2.4, 0, 0.92, 1.4);                                                                           // front frame under the hood
      // articulation joint with steering cylinders
      B(dark, 0.8, 0.55, 0.7, 0, 1.0, -0.05); C(chrome, 0.09, 0.62, 0, 1.0, -0.05);
      for (const s of [-1, 1]) { C(steel, 0.07, 1.1, s * 0.42, 1.05, -0.05, Math.PI / 2, 0, s * 0.12); C(chrome, 0.035, 0.5, s * 0.42, 1.05, 0.45, Math.PI / 2, 0, s * 0.12); }
      // rear frame, fuel tank, winch
      B(paint, 1.6, 0.8, 2.5, 0, 1.25, -1.6); B(dark, 0.55, 0.5, 1.1, -0.98, 1.25, -1.2); B(paint2, 0.4, 0.06, 0.4, -0.98, 1.53, -1.0);
      C(steel, 0.32, 1.1, 0, 1.15, -2.95, 0, 0, Math.PI / 2); C(dark, 0.36, 0.08, -0.58, 1.15, -2.95, 0, 0, Math.PI / 2); C(dark, 0.36, 0.08, 0.58, 1.15, -2.95, 0, 0, Math.PI / 2);   // winch drum
      B(stripes, 1.6, 0.18, 0.04, 0, 0.98, -2.87);
      // ROPS cab
      B(dark, 1.55, 0.1, 1.6, 0, 1.68, -1.25);                                                                          // floor
      for (const [px, pz] of [[-0.72, -0.5], [0.72, -0.5], [-0.72, -2.0], [0.72, -2.0]]) B(paint2, 0.1, 1.68, 0.1, px, 2.55, pz);
      B(paint2, 1.75, 0.12, 1.85, 0, 3.44, -1.25); B(dark, 1.62, 0.05, 1.72, 0, 3.37, -1.25);                          // roof
      B(glass, 1.36, 1.2, 0.03, 0, 2.5, -0.47); B(glass, 1.36, 1.2, 0.03, 0, 2.5, -2.03);                               // front / rear glass
      for (const s of [-1, 1]) B(glass, 0.03, 1.2, 1.42, s * 0.74, 2.5, -1.25);
      const gd = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.2), guard); gd.position.set(0, 2.5, -2.07); gd.rotation.y = Math.PI; g.add(gd);   // rear guard mesh (cable side)
      B(dark, 0.55, 0.12, 0.5, 0, 2.05, -1.45); B(dark, 0.5, 0.55, 0.1, 0, 2.35, -1.7);                                // seat
      C(dark, 0.16, 0.03, 0, 2.35, -0.85, -0.9); B(dark, 1.2, 0.32, 0.25, 0, 1.92, -0.65);                             // steering wheel, dash
      for (const s of [-1, 1]) { B(dark, 0.06, 0.06, 0.4, s * 0.9, 3.05, -0.4); B(dark, 0.04, 0.26, 0.18, s * 1.02, 2.95, -0.25); }   // mirrors
      for (const s of [-1, 1]) { B(dark, 0.22, 0.14, 0.12, s * 0.55, 3.55, -0.36); B(toon(0xfff6d0, {emissive:0xfff0b0, emissiveIntensity:0.5}), 0.16, 0.1, 0.02, s * 0.55, 3.55, -0.29); }   // roof work lights
      C(toon(0xff8a10, {emissive:0xff6a00, emissiveIntensity:0.6, transparent:true, opacity:0.9}), 0.09, 0.16, 0.5, 3.58, -1.9); C(dark, 0.11, 0.05, 0.5, 3.49, -1.9);   // beacon
      // steps and handrail (left side)
      for (const y of [0.75, 1.2]) B(steel, 0.32, 0.04, 0.4, -0.96, y, -0.6); B(dark, 0.04, 0.9, 0.04, -1.1, 0.98, -0.42); B(dark, 0.04, 0.9, 0.04, -1.1, 0.98, -0.78);
      C(chrome, 0.025, 1.3, -0.82, 2.6, -0.42); 
      // exhaust stack + air precleaner on the hood
      C(steel, 0.08, 1.35, 0.42, 2.7, 1.25); C(dark, 0.11, 0.08, 0.42, 3.4, 1.25); B(dark, 0.22, 0.03, 0.18, 0.42, 3.47, 1.2, 0.5);
      C(dark, 0.13, 0.5, -0.42, 2.3, 1.05); C(steel, 0.16, 0.18, -0.42, 2.62, 1.05);
      // front dozer blade: curved mouldboard in three bands, steel cutting edge, end bits, push arms and lift cylinders
      for (const [y, rx, dz] of [[0.62, -0.35, 0.05], [1.02, 0, 0], [1.4, 0.38, 0.06]]) B(steel, 2.9, 0.42, 0.08, 0, y, 3.12 + dz, rx);
      B(dark, 2.95, 0.1, 0.14, 0, 0.38, 3.2); for (const s of [-1, 1]) B(dark, 0.08, 1.2, 0.5, s * 1.46, 0.95, 3.05);
      B(stripes, 2.8, 0.16, 0.03, 0, 1.6, 3.03);
      for (const s of [-1, 1]) { B(paint, 0.16, 0.18, 1.3, s * 0.72, 0.75, 2.45, 0.12); C(steel, 0.06, 0.8, s * 0.35, 1.35, 2.75, 1.0); C(chrome, 0.03, 0.4, s * 0.35, 1.13, 3.0, 1.0); }
      // rear arch, boom and grapple tongs
      for (const s of [-1, 1]) B(paint, 0.16, 1.7, 0.18, s * 0.62, 2.1, -2.75, -0.2);
      const seg = (m, w, d, z0, y0, z1, y1) => { const dz = z1 - z0, dy = y1 - y0, L = Math.hypot(dz, dy); return B(m, w, L + d * 0.6, d, 0, (y0 + y1) / 2, (z0 + z1) / 2, Math.atan2(dz, dy)); };   // a beam between two points of the side profile
      B(paint, 1.4, 0.18, 0.2, 0, 2.95, -2.95); seg(paint, 0.22, 0.2, -2.95, 2.95, -4.1, 2.72);          // arch crossbar, boom going back
      C(steel, 0.07, 1.0, 0, 2.4, -3.35, 1.25); C(chrome, 0.035, 0.45, 0, 2.62, -3.8, 1.25);             // boom cylinder
      B(dark, 0.3, 0.3, 0.3, 0, 2.66, -4.12); C(chrome, 0.06, 0.3, 0, 2.42, -4.12);                     // rotator
      for (const sd of [-1, 1]) { const P = [[-4.12 + sd * 0.08, 2.32], [-4.12 + sd * 0.48, 1.95], [-4.12 + sd * 0.56, 1.45], [-4.12 + sd * 0.3, 1.05], [-4.12 + sd * 0.08, 0.98]];   // a grapple tong, curved inward
        for (let i = 0; i < P.length - 1; i++) seg(dark, 0.16, 0.13, P[i][0], P[i][1], P[i + 1][0], P[i + 1][1]); }
      // wheels: lugged tread, sidewalls, yellow rim with lug nuts, mud flaps / fenders
      for (const [wx, wz] of [[-1.3, 1.45], [1.3, 1.45], [-1.3, -1.75], [1.3, -1.75]]) { const sg = wx < 0 ? -1 : 1, R = 0.88, W = 0.66;
        const tr = new THREE.Mesh(openCyl, tread); tr.position.set(wx, R, wz); tr.scale.set(R, W, R); tr.rotation.z = Math.PI / 2; g.add(tr);
        for (const f of [-1, 1]) { const sw = new THREE.Mesh(disc, f === sg ? sidewall : rub); sw.position.set(wx + f * W / 2, R, wz); sw.scale.set(R, R, 1); sw.rotation.y = f * Math.PI / 2; g.add(sw); }
        const rm = new THREE.Mesh(disc, rimM); rm.position.set(wx + sg * (W / 2 + 0.01), R, wz); rm.scale.set(0.5, 0.5, 1); rm.rotation.y = sg * Math.PI / 2; g.add(rm);
        C(dark, 0.12, 0.12, wx + sg * (W / 2 + 0.05), R, wz, 0, 0, Math.PI / 2);
        B(paint2, 0.78, 0.06, 1.5, wx, 1.86, wz, 0, 0, sg * -0.08); B(paint, 0.74, 0.32, 0.06, wx, 1.68, wz + (wz > 0 ? 0.74 : -0.74)); }
      // decals
      for (const s of [-1, 1]) { const d = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.3), stdMat({map:textTex(['FLORESTAL 640'], {w:256, h:62, bg:'rgba(0,0,0,0)', color:'#141414', size:34}), transparent:true})); d.position.set(s * 0.79, 1.95, 1.45); d.rotation.y = s * Math.PI / 2; g.add(d); }
      g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
      g.position.set(-44, 0, 40); g.rotation.y = 0.6; bake(g); for (const o of [-3.0, -1.2, 0.6, 2.4]) E.circle(-44 + Math.sin(0.6) * o, 40 + Math.cos(0.6) * o, 1.5); }
    // signs on the road
    const sign = (x, z, lines, bg, ry = 0) => { PB(wood, x, 1.2, z, 0.12, 2.4, 0.12); const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1), stdMat({map:textTex(lines, {w:256, h:108, bg, color:'#fff', size:30}), side:THREE.DoubleSide})); sg.position.set(x, 2.3, z); sg.rotation.y = ry; scene.add(sg); E.circle(x, z, 0.15); };
    sign(-60, 6.6, ['BR-319', 'KM 248'], '#1d6a3a'); sign(8, -6.6, ['RESERVA', 'EXTRATIVISTA'], '#7a4a1a'); sign(-26, 12, ['PROIBIDO', 'DESMATAR'], '#b81e1e', 0.5);
    // forest: emergent trees, understory trees, palms (açaí), fallen logs and boulders to climb, heliconias
    for (let i = 0; i < 230; i++) { const x = rand(X0 + 2, RX - 6), z = rand(Z0 + 2, Z1 - 2); if (openGround(x, z)) continue; tree(x, z, Math.random() < 0.2); }
    for (let i = 0; i < 60; i++) { const x = rand(X0 + 2, RX - 6), z = rand(Z0 + 2, Z1 - 2); if (openGround(x, z) && !(x > 26 && Math.random() < 0.25 && Math.abs(z) > 9 && (x < 30 || x > 56))) continue;
      const g = VEG.palm({kind:Math.random() < 0.6 ? 'acai' : 'coco', h:rand(6, 9.5), nuts:0, len:2.7}); g.rotation.y = Math.random() * 6; g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.2); }
    for (let i = 0; i < 16; i++) { const x = rand(X0 + 6, RX - 12), z = rand(Z0 + 6, Z1 - 6); if (openGround(x, z)) continue; const a = rand(0, 3.1), len = rand(5, 9), r = rand(0.38, 0.55), lg = mesh(CG.cyl, barkM, PGA, x, r * 0.9, z); lg.scale.set(r, len, r); lg.rotation.set(Math.PI / 2, 0, -a);
      const mo = mesh(LOWB, leafMs[3], PGA, x + rand(-1, 1), r * 1.7, z + rand(-0.4, 0.4)); mo.scale.set(0.9, 0.25, 0.6); for (let k = -1; k <= 1; k++) E.circle(x + Math.sin(a) * k * len * 0.33, z + Math.cos(a) * k * len * 0.33, Math.max(r, len * 0.17), r * 1.8); }
    for (let i = 0; i < 14; i++) { const x = rand(X0 + 6, RX - 12), z = rand(Z0 + 6, Z1 - 6); if (openGround(x, z)) continue; const r = rand(1.0, 2.2), st = mesh(LOWB, mm('rock', () => surf('granite', 1, 1, {color:0x9a9a90})), PGA, x, r * 0.3, z); st.scale.set(r, r * 0.7, r * rand(0.8, 1.2)); st.rotation.y = rand(0, 6); E.circle(x, z, r * 0.82, r * 0.95); const ms = mesh(LOWB, leafMs[3], PGA, x, r * 0.9, z); ms.scale.set(r * 0.7, 0.14, r * 0.6); ms.castShadow = false; }
    // understory: shrubs, ferns, heliconias (baked into a few instanced batches)
    const helM = [toon(0xd8301a, {roughness:0.6}), toon(0xf2a010, {roughness:0.6})];
    for (let i = 0; i < 300; i++) { const x = rand(X0 + 2, RX - 6), z = rand(Z0 + 2, Z1 - 2); if (openGround(x, z)) continue;
      const g = new THREE.Group();
      if (i % 3 === 1) { const sc = rand(0.7, 1.5), vb = typeof VM !== 'undefined' && VM.make('B2', sc * 1.4); if (vb) g.add(vb); else VEG.crown(g, 0, sc * 0.45, 0, sc, {flat:true, lobes:3, sprigs:5, mat:pick(leafMs), sprigColor:0x8ab070}); }
      else if (i % 3 === 2) VEG.rosette({into:g, n:7, len:rand(0.8, 1.3), y:0.08});
      else VEG.rosette({into:g, kind:'broad', up:true, n:4, len:rand(1.1, 1.6), y:0.05, flower:true});
      g.position.set(x, 0, z); g.rotation.y = rand(0, 6.28); bake(g); }
    village(PB, wood, deck);
    surroundings();
    bake(PGA); flushBake();
    E.bounds = [X0 + 1, 76.4, Z0 + 1, Z1 - 1];
  }
  function village(PB, wood, deck) {
    villagers = [];
    // river row: houses on stilts facing the water, joined by a raised boardwalk (stairs at both ends)
    const R1 = [-29, -19, 15, 25, 35]; R1.forEach((z, i) => palafita(50, z, Math.PI / 2, {noStairs:true, open:true, zinc:i % 2 === 1}));
    const walk = (z0, z1) => { PB(deck, 54.85, 1.7, (z0 + z1) / 2, 1.7, 0.16, z1 - z0); E.box(54, 55.7, z0, z1, 1.78); for (let z = z0 + 0.3; z <= z1; z += 2.2) for (const x of [54.15, 55.55]) mesh(CG.cyl, barkM, PGA, x, 0.85, z).scale.set(0.09, 1.7, 0.09);
      PB(wood, 55.62, 2.72, (z0 + z1) / 2, 0.07, 0.07, z1 - z0); for (let z = z0; z <= z1 + 0.01; z += 1.1) PB(wood, 55.62, 2.25, z, 0.05, 0.95, 0.05); E.box(55.56, 55.7, z0, z1, 2.8);
      for (const [zs, dir] of [[z0, -1], [z1, 1]]) for (let k = 0; k < 4; k++) { const top = 1.78 - 0.356 * (k + 1), zz = zs + dir * (0.22 + k * 0.44); PB(deck, 54.85, top - 0.04, zz, 1.5, 0.08, 0.46); E.box(54.1, 55.6, zz - 0.22, zz + 0.22, top); }
      for (const [zs, dir] of [[z0, -1], [z1, 1]]) stairDress(54.85, zs, dir > 0 ? 0 : Math.PI, 0, 0, 0.22, 0.44, 1.78, 0.75, wood); };
    walk(-32.6, -15.4); walk(11.4, 38.6);
    // inner row: houses with their own steps, the school, the chapel; hammocks, kitchen gardens
    palafita(33, -27, Math.PI / 2, {}); palafita(32.5, -15, Math.PI / 2, {w:9, d:5.2, wh:2.8, col:0xf2f2ea, zinc:true, sign:'ESCOLA RIBEIRINHA'}); palafita(33, 24.5, Math.PI / 2, {zinc:true}); palafita(33, 35, Math.PI / 2, {});
    palafita(42, -35.5, 0, {w:5.4, d:6, wh:3.0, col:0xf2f2ea, cross:true, sign:'CAPELA N. S. DE NAZARÉ', signBg:'#5a3a8a'});
    { const fp = mesh(CG.cyl, toon(0xdddddd, {metalness:0.7}), PGA, 39.2, 3.2, -9.5); fp.scale.set(0.05, 6.4, 0.05); const fl = flagMesh('br', 1.5, 1.0); fl.position.set(40.0, 5.8, -9.5); scene.add(fl); E.circle(39.2, -9.5, 0.12); }
    // the maloca: round communal hut with a conical thatched roof
    { const cx = 42, cz = 15, th = thatchM(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28, x = cx + Math.cos(a) * 3.8, z = cz + Math.sin(a) * 3.8; mesh(CG.cyl, barkM, PGA, x, 1.35, z).scale.set(0.13, 2.7, 0.13); E.circle(x, z, 0.18); }
      const rf = mesh(CG.cone, th, PGA, cx, 4.3, cz); rf.scale.set(5.2, 3.4, 5.2); mesh(CG.cyl, barkM, PGA, cx, 2.4, cz).scale.set(0.16, 4.8, 0.16); E.circle(cx, cz, 0.22);
      for (const a of [0.6, 2.2, 3.8, 5.4]) { const x = cx + Math.cos(a) * 2.6, z = cz + Math.sin(a) * 2.6; const b = PB(wood, x, 0.4, z, 1.5, 0.1, 0.4, -a + Math.PI / 2); E.circle(x, z, 0.5, 0.45); } }
    // water tower, solar panels, radio mast
    { const x = 29.5, z = -8.2; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) mesh(CG.cyl, barkM, PGA, x + a, 2.4, z + b).scale.set(0.12, 4.8, 0.12); PB(deck, x, 4.85, z, 2.8, 0.14, 2.8); waterTank(PGA, x, 4.92, z, 0x1d6fb0, 1.0); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const br = mesh(CG.box, mm('wood', () => surf('bark', 2, 1, {color:0xc8a070, roughness:0.85})), PGA, x + a, 2.4, z); br.scale.set(0.06, 0.06, 2.6); br.rotation.x = b * 0.95; } E.box(x - 1.2, x + 1.2, z - 1.2, z + 1.2, 99); }
    for (let k = 0; k < 3; k++) { const x = 49 + k * 2.4, z = 46; mesh(CG.cyl, toon(0x6a6e72, {metalness:0.6}), PGA, x, 0.9, z).scale.set(0.06, 1.8, 0.06); const pn = PB(stdMat({color:0x1a2a4a, roughness:0.15, metalness:0.6}), x, 1.9, z, 2.1, 0.06, 1.3); pn.rotation.x = -0.45; E.circle(x, z, 0.5, 2.2); }
    { const x = 27.5, z = 40; mesh(CG.cyl, toon(0xc8ccd0, {metalness:0.7}), PGA, x, 7, z).scale.set(0.07, 14, 0.07); for (let k = 0; k < 3; k++) PB(toon(0xc81e1e), x, 6 + k * 3.5, z, 0.5, 0.08, 0.08); E.circle(x, z, 0.15); }
    // kitchen gardens (raised beds), banana plants, drying fish nets, canoes pulled up on the beach
    for (const [x, z] of [[27.5, -22], [27.5, -18.5], [28, 24], [28, 27.5], [31, 41.5]]) { PB(wood, x, 0.2, z, 3.4, 0.4, 1.3); PB(mm('soil', () => toon(0x3a2616, {roughness:1})), x, 0.42, z, 3.2, 0.04, 1.1); for (let k = -1.3; k <= 1.3; k += 0.52) { const lf = mesh(LOWB, leafMs[(k * 10 | 0) & 1 ? 0 : 2], PGA, x + k, 0.62, z + rand(-0.2, 0.2)); lf.scale.set(0.24, 0.26, 0.24); lf.castShadow = false; } E.box(x - 1.7, x + 1.7, z - 0.65, z + 0.65, 0.45); }
    for (const [x, z] of [[26.5, -30], [57.5, -34], [57, 44], [27, 16], [45.5, 46]]) { const vb = typeof VM !== 'undefined' && VM.make('C6', rand(3, 3.5)), g = vb || new THREE.Group(); if (!vb) { mesh(CG.cyl, toon(0x8a9a52, {roughness:0.8}), g, 0, 1.2, 0).scale.set(0.15, 2.4, 0.15); VEG.rosette({into:g, kind:'broad', n:7, len:1.9, y:2.3, cast:true}); const bn = mesh(CG.sph, toon(0xd8c030), g, 0.2, 1.9, 0.1); bn.scale.set(0.16, 0.34, 0.16); } g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.25); }
    { const x = 58.2, z = -7.5, net = mm('net2', () => { const t = BAPORT.tx(BAPORT.cv(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.strokeStyle = 'rgba(70,96,80,.95)'; g.lineWidth = 1.2; for (let i = -128; i < 256; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); } g.fillStyle = 'rgba(50,70,60,1)'; for (let i = 0; i < 128; i += 16) for (let j = 0; j < 128; j += 16) g.fillRect(i - 1, j - 1, 2, 2); })); t.repeat.set(6, 2.4); return stdMat({map:t, transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.9}); });
      for (const zz of [z - 2.2, z + 2.2]) { mesh(CG.cyl, barkM, PGA, x, 1.1, zz).scale.set(0.07, 2.2, 0.07); E.circle(x, zz, 0.12); }
      const ng = new THREE.PlaneGeometry(4.4, 1.7, 16, 6), np = ng.attributes.position; for (let i = 0; i < np.count; i++) { const u = np.getX(i) / 2.2, v = (np.getY(i) + 0.85) / 1.7; np.setY(i, np.getY(i) - (1 - u * u) * 0.22 * (0.4 + v)); np.setZ(i, Math.sin(u * 3 + v * 2) * 0.05); } ng.computeVertexNormals();
      const nm = new THREE.Mesh(ng, net); nm.position.set(x, 1.25, z); nm.rotation.y = Math.PI / 2; scene.add(nm);
      const cork = toon(0xe8a000, {roughness:0.7}), rope = toon(0x3a3020, {roughness:0.9}); for (let k = 0; k <= 10; k++) { const u = -1 + k / 5, zz = z + u * 2.1, yy = 2.1 - (1 - u * u) * 0.22 * 1.4; mesh(CG.sph, cork, PGA, x, yy, zz).scale.set(0.07, 0.05, 0.09); }
      for (const [y0, sag] of [[2.1, 0.31], [0.4, 0.09]]) { let prev = null; for (let k = 0; k <= 10; k++) { const u = -1 + k / 5, P = new THREE.Vector3(x, y0 - (1 - u * u) * sag, z + u * 2.2); if (prev) { const m = mesh(CG.cyl, rope, PGA, (prev.x + P.x) / 2, (prev.y + P.y) / 2, (prev.z + P.z) / 2); m.scale.set(0.012, prev.distanceTo(P), 0.012); m.rotation.x = Math.PI / 2 - Math.atan2(P.y - prev.y, P.z - prev.z); } prev = P; } } }
    const canoeG = (() => { // lofted dugout: fine upturned ends, a rounded belly with a little rocker; the same surface painted outside, bare wood inside
      const N = 26, M = 12, pos = [], uv = [], idx = [];
      for (let i = 0; i <= N; i++) { const t = -1 + 2 * i / N, w = 0.56 * Math.pow(Math.max(0, 1 - t * t), 0.62) + 0.015, top = 0.44 + 0.3 * Math.pow(Math.abs(t), 4), keel = 0.02 + 0.16 * Math.pow(Math.abs(t), 3);
        for (let j = 0; j <= M; j++) { const ph = j / M * Math.PI, y = top - (top - keel) * Math.pow(Math.sin(ph), 0.7); pos.push(t * 2.6, y, -w * Math.cos(ph)); uv.push(t * 2.6, j / M); } }
      for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = i * (M + 1) + j, b = a + 1, c = a + M + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g; })();
    const canoeIn = mm('canoeIn', () => stdMat({map:surf('bark', 2, 1).map, color:0x6a4a2a, roughness:0.9, side:THREE.BackSide}));
    const canoe = (x, y, z, ry, col) => { const g = new THREE.Group(), outM = stdMat({color:col, map:BAPORT.paintT(), roughness:0.55, side:THREE.FrontSide});
      mesh(canoeG, outM, g, 0, 0, 0); mesh(canoeG, canoeIn, g, 0, 0, 0);
      for (const s of [-1, 1]) { const N = 10; for (let k = 0; k < N; k++) { const t0 = -0.92 + 1.84 * k / N, t1 = -0.92 + 1.84 * (k + 1) / N, P = (t) => new THREE.Vector3(t * 2.6, 0.44 + 0.3 * Math.pow(Math.abs(t), 4) - 0.02, s * (0.56 * Math.pow(Math.max(0, 1 - t * t), 0.62) + 0.03)), a = P(t0), b = P(t1), m = mesh(CG.box, toon(0xf2efe6, {roughness:0.6}), g, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.scale.set(a.distanceTo(b) + 0.02, 0.05, 0.035); m.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x); m.rotation.z = Math.atan2(b.y - a.y, Math.hypot(b.x - a.x, b.z - a.z)); } }
      for (const k of [-1.25, 0.1, 1.2]) { const w = 0.56 * Math.pow(Math.max(0, 1 - (k / 2.6) ** 2), 0.62); mesh(CG.box, toon(0xb89060, {roughness:0.85}), g, k, 0.34, 0).scale.set(0.24, 0.04, w * 1.9); }
      const pd = mesh(CG.cyl, toon(0x8a6038, {roughness:0.8}), g, -0.2, 0.3, 0.18); pd.scale.set(0.025, 1.3, 0.025); pd.rotation.z = Math.PI / 2; const bl = mesh(CG.sph, toon(0x8a6038, {roughness:0.8}), g, -1.05, 0.3, 0.18); bl.scale.set(0.3, 0.02, 0.1);
      g.position.set(x, y, z); g.rotation.y = ry; g.rotation.z = rand(-0.04, 0.04); g.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); bake(g); };
    canoe(59.6, 0.02, -13, 0.3, 0x6a3a1a); canoe(60, 0.02, -17, -0.2, 0x1d6fb0); canoe(59.8, 0.02, 11, 0.15, 0x2f8a4a); canoe(60.4, 0.02, 41, -0.3, 0x6a3a1a); canoe(66, -0.34, 30, 1.2, 0xc8203a); canoe(68, -0.34, -24, 1.9, 0x6a3a1a); canoe(79.5, -0.34, 8.6, 0.1, 0xe8a000);
    // the pier you can walk out on, and the two-deck river boat moored at its end
    PB(deck, 69.5, 0.32, 4, 15.4, 0.16, 4.2); E.box(61.6, 77.2, 1.9, 6.1, 0.4); for (let x = 63; x <= 77; x += 3.5) for (const z of [2.1, 5.9]) { mesh(CG.cyl, barkM, PGA, x, 0.1, z).scale.set(0.14, 1.9, 0.14); }
    for (const z of [1.95, 6.05]) { PB(wood, 71, 1.25, z, 12, 0.07, 0.07); for (let x = 65; x <= 77; x += 1.5) PB(wood, x, 0.8, z, 0.06, 0.95, 0.06); E.box(65, 77.2, z - 0.07, z + 0.07, 1.4); }
    riverboat(90.5, 4);
    // floating house downstream
    { const g = new THREE.Group(); for (let k = -2; k <= 2; k++) { const lg = mesh(CG.cyl, barkM, g, 0, 0.0, k * 1.5); lg.scale.set(0.42, 9, 0.42); lg.rotation.z = Math.PI / 2; } mesh(CG.box, deck, g, 0, 0.45, 0).scale.set(8.6, 0.12, 7); mesh(CG.box, mm('wall' + 0x7ab8a0, () => texMat(plankT(), 2, 1, {color:0x7ab8a0, roughness:0.85})), g, -0.6, 1.7, 0).scale.set(5.4, 2.4, 4.6);
      const rf = mesh(ROOF, zincM(), g, -0.6, 2.9, 0); rf.scale.set(6.4, 1.2, 5.6); g.position.set(84, -0.3, -40); g.rotation.y = 0.25; bake(g); }
    // brigade camp: canvas tent, water tank on a stand, hose reel, the lookout tower
    { const canvasT = xt('canvas', 256, 256, (g, w, h) => { g.fillStyle = '#e06a1c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(0,0,0,${R(0.02, 0.07)})`; g.fillRect(0, y, w, 1); } for (let x = 0; x < w; x += 2) { g.fillStyle = `rgba(255,255,255,${R(0.02, 0.06)})`; g.fillRect(x, 0, 1, h); }
        for (const x of [0, 128]) { g.fillStyle = 'rgba(90,30,0,.45)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,220,180,.25)'; g.fillRect(x + 3, 0, 1, h); }
        for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(70,40,20,${R(0.06, 0.16)})`; g.beginPath(); g.ellipse(R(0, w), R(h * 0.6, h), R(10, 40), R(4, 14), 0, 0, 7); g.fill(); } });
      const canvasM = xmat(canvasT, 2, 1, {roughness:0.92, side:THREE.DoubleSide}), poleM = toon(0x6a6e72, {metalness:0.6, roughness:0.4}), ropeM = toon(0xd8d0b8);
      const tg = new THREE.Group(); tg.position.set(20, 0, 12); PGA.add(tg);
      // ridge tent body + fly sheet with eaves, end poles, ridge pole, guy ropes and pegs, rolled-up door flap
      const body = mesh(ROOF, canvasM, tg, 0, 0, 0); body.scale.set(4.0, 2.45, 3.3);
      const flyM = xmat(canvasT, 2, 1, {roughness:0.9, color:0xe4e4e4, side:THREE.DoubleSide}), slope = Math.atan2(2.45, 2.0); // fly sheet: two panels just off the body, longer than it (open ends), down to 0.5 m
      for (const sx of [-1, 1]) { const pl = new THREE.Mesh(new THREE.PlaneGeometry(3.95, 2.62), flyM); pl.position.set(sx * (0.755 + 0.07), 1.56, 0); pl.rotation.set(0, sx * Math.PI / 2, 0); pl.rotateX(-sx * 0 - (Math.PI / 2 - slope)); pl.castShadow = true; tg.add(pl); }
      for (const z of [-1.6, 1.6]) { const p = mesh(CG.cyl, poleM, tg, 0, 1.28, z); p.scale.set(0.05, 2.56, 0.05); }
      const rp = mesh(CG.cyl, poleM, tg, 0, 2.5, 0); rp.scale.set(0.045, 3.5, 0.045); rp.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) for (const z of [-1.5, 0, 1.5]) { const a = new THREE.Vector3(sx * 2.45, 0.75, z), b = new THREE.Vector3(sx * 3.35, 0.02, z); const d = b.clone().sub(a), L = d.length(); const r = mesh(CG.cyl, ropeM, tg, (a.x + b.x) / 2, (a.y + b.y) / 2, z); r.scale.set(0.012, L, 0.012); r.rotation.z = Math.atan2(-d.x, d.y); const pg = mesh(CG.cyl, toon(0x9aa0a6, {metalness:0.6}), tg, b.x, 0.08, z); pg.scale.set(0.03, 0.18, 0.03); }
      for (const z of [-1.86, 1.86]) { const r = mesh(CG.cyl, ropeM, tg, 0, 1.3, z + Math.sign(z) * 0.55); r.scale.set(0.012, 2.9, 0.012); r.rotation.x = Math.sign(z) * 0.43; }
      PB(toon(0x4a3020, {roughness:1}), 20, 0.85, 13.66, 1.1, 1.7, 0.03);
      const flap = mesh(CG.cyl, canvasM, tg, -0.55, 1.95, 1.68); flap.scale.set(0.12, 0.62, 0.12); flap.rotation.z = Math.PI / 2;
      const fl = mesh(CG.box, xmat(deck2(), 1, 1, {roughness:0.85}), tg, 0, 0.04, 0); fl.scale.set(3.8, 0.08, 3.2);
      E.box(18, 22, 10.3, 13.7, 99);
      // elevated water tank on a steel stand (shared tank model), with a hose run down to the reel
      for (const [a, b] of [[-0.9, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) mesh(CG.cyl, poleM, PGA, 24 + a, 0.7, 12 + b).scale.set(0.07, 1.4, 0.07);
      PB(toon(0x5a5e62, {metalness:0.5, roughness:0.5}), 24, 1.43, 12, 2.1, 0.08, 2.1);
      for (const b of [-0.9, 0.9]) { const x1 = mesh(CG.box, poleM, PGA, 24, 0.7, 12 + b); x1.scale.set(1.9, 0.04, 0.04); x1.rotation.z = 0.62; const x2 = mesh(CG.box, poleM, PGA, 24, 0.7, 12 + b); x2.scale.set(1.9, 0.04, 0.04); x2.rotation.z = -0.62; }
      waterTank(PGA, 24, 1.47, 12, 0x1d5fb0, 1.0); E.circle(24, 12, 1.35);
      const reel = mesh(CG.cyl, toon(0xc81e1e), PGA, 22.2, 0.5, 14.6); reel.scale.set(0.5, 0.3, 0.5); reel.rotation.z = Math.PI / 2; E.circle(22.2, 14.6, 0.5, 1.0);
      const bs = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.6), stdMat({map:textTex('BRIGADA DE INCÊNDIO', {w:384, h:56, bg:'#e86a10', color:'#fff', size:28}), side:THREE.DoubleSide})); bs.position.set(20, 2.9, 13.9); scene.add(bs); }
    tower(13, 23, PB, wood, deck);
  }
  function tower(cx, cz, PB, wood, deck) { // lookout tower: four flights of plank steps around a timber frame, a deck 7 m up
    const S = 5.2, hs = S / 2, lane = 1.2, rise = 0.36, n = 5, flH = rise * n; let y = 0;
    for (let f = 0; f < 4; f++) { // flight f runs along side f (S→E→N→W), each step is a solid block so you can also walk under nothing
      for (let k = 0; k < n; k++) { const t = -hs + lane + (k + 0.5) * (S - 2 * lane) / n, top = y + rise * (k + 1), w = (S - 2 * lane) / n; let x0, x1, z0, z1;
        if (f === 0) { x0 = cx + t - w / 2; x1 = cx + t + w / 2; z0 = cz + hs - lane; z1 = cz + hs; } else if (f === 1) { x0 = cx + hs - lane; x1 = cx + hs; z0 = cz - t - w / 2; z1 = cz - t + w / 2; }
        else if (f === 2) { x0 = cx - t - w / 2; x1 = cx - t + w / 2; z0 = cz - hs; z1 = cz - hs + lane; } else { x0 = cx - hs; x1 = cx - hs + lane; z0 = cz + t - w / 2; z1 = cz + t + w / 2; }
        PB(deck, (x0 + x1) / 2, top - 0.04, (z0 + z1) / 2, x1 - x0 + 0.02, 0.08, z1 - z0 + 0.02); E.box(x0, x1, z0, z1, top); }
      y += flH; // corner landing at the end of the flight
      const lx = cx + [hs - lane / 2, hs - lane / 2, -hs + lane / 2, -hs + lane / 2][f], lz = cz + [hs - lane / 2, -hs + lane / 2, -hs + lane / 2, hs - lane / 2][f];
      if (f < 3) { PB(deck, lx, y - 0.04, lz, lane, 0.08, lane); E.box(lx - lane / 2, lx + lane / 2, lz - lane / 2, lz + lane / 2, y); }
    }
    const top = y; // 7.2 m: the deck covers the core and the last corner
    PB(deck, cx, top - 0.06, cz, S - 2 * lane + 0.1, 0.12, S - 2 * lane + 0.1); E.box(cx - hs + lane, cx + hs - lane, cz - hs + lane, cz + hs - lane, top);
    PB(deck, cx - hs + lane / 2, top - 0.06, cz + hs - lane / 2, lane, 0.12, lane); E.box(cx - hs, cx - hs + lane, cz + hs - lane, cz + hs, top);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { mesh(CG.cyl, barkM, PGA, cx + a * (hs - lane - 0.05), (top + 2.6) / 2, cz + b * (hs - lane - 0.05)).scale.set(0.12, top + 2.6, 0.12); const br = PB(wood, cx + a * (hs - lane - 0.05), top / 2, cz, 0.07, 0.07, S * 1.5); br.rotation.x = a * 0.95; }
    for (const [a, b, hh] of [[1, 1, 1.8], [1, -1, 3.6], [-1, -1, 5.4], [-1, 1, 7.2]]) mesh(CG.cyl, barkM, PGA, cx + a * (hs - 0.08), hh / 2, cz + b * (hs - 0.08)).scale.set(0.09, hh, 0.09);
    const rf = mesh(ROOF, zincM(), PGA, cx, top + 2.5, cz); rf.scale.set(S - 1.6, 0.9, S - 1.6);
    for (const s of [-1, 1]) { PB(wood, cx + s * (hs - lane), top + 1.0, cz, 0.07, 0.07, S - 2 * lane); PB(wood, cx, top + 1.0, cz - (hs - lane), S - 2 * lane, 0.07, 0.07); }
    E.box(cx + hs - lane - 0.07, cx + hs - lane + 0.07, cz - hs + lane, cz + hs - lane, top + 1.05); E.box(cx - hs + lane, cx + hs - lane, cz - hs + lane - 0.07, cz - hs + lane + 0.07, top + 1.05);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.5), stdMat({map:textTex('TORRE DE VIGIA', {w:256, h:54, bg:'#e86a10', color:'#fff', size:28}), side:THREE.DoubleSide})); sg.position.set(cx, top + 2.2, cz + hs - lane + 0.02); scene.add(sg);
  }
  // ---- the river: a polished, tea-coloured Amazon water: shallow and turbid near the bank, deep and dark in the middle, reflecting the hazy sky, with a slow current, soft swells, fine ripples and the sun's glitter path
  function makeRiver() {
    const U = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime:{value:0}, uShallow:{value:lin(0x8a7640)}, uMid:{value:lin(0x4e4426)}, uDeep:{value:lin(0x1d1a10)}, uSed:{value:lin(0xb59a60)},
      uHor:{value:lin(0xe8c08a)}, uZen:{value:lin(0x8a8aa0)}, uSun:{value:new THREE.Vector3(-300, 200, -900).normalize()}, uSunC:{value:lin(0xffd49a)}, uShore:{value:RX + 3.4}
    }]);
    return new THREE.ShaderMaterial({uniforms:U, fog:true, transparent:true, depthWrite:false,
      vertexShader:`varying vec3 vW;
        #include <fog_pars_vertex>
        void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader:`uniform float uTime; uniform vec3 uShallow; uniform vec3 uMid; uniform vec3 uDeep; uniform vec3 uSed; uniform vec3 uHor; uniform vec3 uZen; uniform vec3 uSun; uniform vec3 uSunC; uniform float uShore;
        varying vec3 vW;
        #include <common>
        #include <fog_pars_fragment>
        float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hsh(i), hsh(i + vec2(1, 0)), f.x), mix(hsh(i + vec2(0, 1)), hsh(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * nz(p); p = p * 2.03 + 7.1; a *= .5; } return v; }
        float hgt(vec2 p, float t){   // surface height: long slow swells carried downstream (+z), with finer chop on top
          vec2 fl = vec2(0.0, t * 0.55);
          return fbm(p * vec2(0.05, 0.035) - fl * 0.25) * 1.6 + fbm(p * 0.16 - fl * 0.6 + vec2(t * 0.05, 0.)) * 0.6 + fbm(p * 0.55 - fl * 1.4) * 0.16;
        }
        void main(){
          vec3 toC = cameraPosition - vW; float dist = length(toC); vec3 v = toC / dist;
          float e = 0.35 + dist * 0.004;
          float h0 = hgt(vW.xz, uTime), hx = hgt(vW.xz + vec2(e, 0.), uTime), hz = hgt(vW.xz + vec2(0., e), uTime);
          float amp = 0.55 / (1.0 + dist * 0.012);                 // ripples calm down with distance (no shimmering): polished far water
          vec3 n = normalize(vec3(-(hx - h0) / e * amp, 1.0, -(hz - h0) / e * amp));
          float sh = vW.x - uShore - sin(vW.z * 0.21 + uTime * 0.5) * 0.35;        // metres of water measured out from the waterline
          float d = clamp(sh / 70., 0., 1.);
          vec3 water = mix(uShallow, uMid, smoothstep(0.0, 0.22, d)); water = mix(water, uDeep, smoothstep(0.12, 0.8, d));
          water = mix(water, uSed, (1.0 - smoothstep(0.0, 14., sh)) * 0.55);            // sediment-laden shallows by the beach
          float sw = fbm(vW.xz * 0.045 + vec2(0., -uTime * 0.03)); water *= 0.82 + 0.36 * sw;   // slow swirls of darker and lighter water
          float fres = 0.03 + 0.97 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
          vec3 r = reflect(-v, n);
          vec3 sky = mix(uHor, uZen, smoothstep(0.0, 0.7, r.y)); sky = mix(sky, uHor * 0.55, smoothstep(0.0, -0.3, r.y) * 0.0);
          vec3 col = mix(water, sky, clamp(fres * 0.9 + 0.06, 0., 1.));
          vec3 rs = reflect(-uSun, n); float sp = max(dot(rs, v), 0.);
          col += uSunC * (pow(sp, 140.) * 2.6 + pow(sp, 22.) * 0.3);              // sun glitter and a soft sheen: the polished look
          float foam = (1.0 - smoothstep(0.0, 0.7, sh)) * (0.5 + 0.5 * nz(vW.zz * 1.4 + uTime * 0.6));
          col = mix(col, vec3(0.82, 0.76, 0.6), clamp(foam, 0., 1.) * 0.5);
          float a = mix(0.38, 1.0, smoothstep(0.0, 7.0, sh));                        // clear and see-through at the edge, opaque with depth
          gl_FragColor = vec4(col, a);
          #include <fog_fragment>
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`});
  }
  function riverboat(x, z) { // "recreio": the two-deck boat of the Amazon rivers, hammocks on the decks
    const g = new THREE.Group(), white = toon(0xf4f2ea, {roughness:0.6}), blue = toon(0x1d5fa8, {roughness:0.6}), dk = mm('deck', () => texMat(deckT(), 1, 2, {roughness:0.9}));
    const hs = new THREE.Shape(); hs.moveTo(-11, -2.7); hs.lineTo(6, -2.7); hs.quadraticCurveTo(10.5, -1.8, 12, 0); hs.quadraticCurveTo(10.5, 1.8, 6, 2.7); hs.lineTo(-11, 2.7); hs.lineTo(-11, -2.7);
    const hull = new THREE.ExtrudeGeometry(hs, {depth:1.9, bevelEnabled:false}); hull.rotateX(-Math.PI / 2); mesh(hull, white, g, 0, -0.9, 0); const band = mesh(new THREE.ExtrudeGeometry(hs, {depth:0.3, bevelEnabled:false}).rotateX(-Math.PI / 2), blue, g, 0, 0.72, 0); band.scale.set(1.006, 1, 1.02);
    for (const [y, x0, x1] of [[1.0, -10.8, 8.5], [3.5, -10.8, 6.5]]) { const fl = mesh(CG.box, dk, g, (x0 + x1) / 2, y, 0); fl.scale.set(x1 - x0, 0.12, 5.4); for (let px = x0 + 0.3; px <= x1; px += 2.4) for (const s of [-1, 1]) mesh(CG.cyl, white, g, px, y + 1.25, s * 2.55).scale.set(0.05, 2.5, 0.05);
      for (const s of [-1, 1]) { mesh(CG.box, white, g, (x0 + x1) / 2, y + 0.95, s * 2.6).scale.set(x1 - x0, 0.06, 0.06); mesh(CG.box, blue, g, (x0 + x1) / 2, y + 0.45, s * 2.6).scale.set(x1 - x0, 0.5, 0.04); }
      for (let px = x0 + 1.5; px < x1 - 3; px += 1.5) { const hm = mesh(CG.sph, toon(pick([0xc8203a, 0xf2c400, 0x1d5fb0, 0x2f8a4a, 0xf2f2ea, 0xe86a10]), {roughness:0.9}), g, px, y + 1.25, rand(-0.3, 0.3)); hm.scale.set(0.34, 0.2, 1.9); hm.castShadow = false; } }
    mesh(CG.box, white, g, -0.5, 6.05, 0).scale.set(21.4, 0.14, 5.8); mesh(CG.box, white, g, 5.6, 4.75, 0).scale.set(2.6, 2.4, 3.6); mesh(CG.box, stdMat({color:0x1b2a36, roughness:0.1}), g, 6.92, 5.0, 0).scale.set(0.05, 1.0, 3.2);
    mesh(CG.cyl, toon(0x2a2a2a), g, -6, 7.0, 0).scale.set(0.3, 1.9, 0.3); mesh(CG.cyl, white, g, 4, 7.4, 0).scale.set(0.04, 2.6, 0.04);
    const nm = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.8), stdMat({map:textTex('ESPERANÇA DA FLORESTA', {w:512, h:58, bg:'#f4f2ea', color:'#1d5fa8', size:34}), side:THREE.DoubleSide})); nm.position.set(-2, 6.6, 2.92); g.add(nm);
    const fl = flagMesh('br', 1.2, 0.8); fl.position.set(4.65, 8.3, 0); g.add(fl);
    g.position.set(x, 0, z); bake(g);
  }
  function surroundings() { // what lies beyond the playable area: the forest wall, the canopy to the horizon, hills, islands and the far bank of the river
    const I = InstBatch(), crown = [0x88b070, 0x70a060, 0x98c080, 0x608850, 0x5a8048].map(c => 0 + c), leafFar = surf('leaves', 2, 2, {roughness:0.95}), trunkFar = surf('bark', 1, 3);
    const IMPF = typeof VM !== 'undefined' && VM.hasImp('A16');   // the Tripo trees as impostors (and models if the player ever comes close)
    const farTree = (x, z, s) => { if (IMPF) { const big = Math.random() < 0.22, h = rand(12, 22) * s; VM.place(big ? 'A15' : 'A16', x, 0, z, h * (big ? 1.45 : 1.15)); return; } const h = rand(12, 22) * s; I.add('ft', CYL6, trunkFar, x, h / 2, z, 0.45 * s, h, 0.45 * s); const r = rand(4, 6.5) * s, c = pick(crown); I.add('fc', LOWB, leafFar, x, h + r * 0.2, z, r, r * 0.62, r, rand(0, 6), c); I.add('fc', LOWB, leafFar, x + rand(-2, 2), h - r * 0.35, z + rand(-2, 2), r * 0.8, r * 0.5, r * 0.8, rand(0, 6), pick(crown)); };
    for (let i = 0; i < 950; i++) { const x = rand(-340, RX - 5), z = rand(-340, 340); if (x > X0 - 2 && Math.abs(z) < Z1 + 2) continue; if (Math.abs(z) < 7 && x < X0 || (Math.abs(x + 17) < 5 && z < Z0) || (Math.abs(z + 52) < 5 && x < X0)) continue; farTree(x, z, rand(0.85, 1.3)); }
    if (IMPF && VM.hasImp('M2')) for (let i = 0; i < 1100; i++) { const a = rand(0, 6.28), r = rand(330, 1100), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > RX - 10 && x < 430) continue; VM.place('M2', x, 0, z, rand(14, 26) * 1.3); }   // the canopy to the horizon: groups of Amazon crowns
    else for (let i = 0; i < 520; i++) { const a = rand(0, 6.28), r = rand(330, 1100), x = Math.cos(a) * r, z = Math.sin(a) * r; if (x > RX - 10 && x < 430) continue; const s = rand(14, 26); I.add('canopy', LOWB, leafFar, x, rand(14, 22), z, s, s * 0.45, s, rand(0, 6), pick(crown)); }
    // islands and sandbanks in the river, the forest wall of the far bank
    const sandM = surf('sand', 4, 4, {color:0xe0c898});
    for (const [x, z, sx, sz] of [[190, -150, 60, 110], [260, 120, 44, 90], [150, 300, 36, 70], [320, -420, 50, 120]]) { I.add('isle', LOWB, sandM, x, -0.9, z, sx, 1.6, sz); for (let k = 0; k < 16; k++) farTree(x + rand(-sx * 0.55, sx * 0.55), z + rand(-sz * 0.55, sz * 0.55), rand(0.7, 1.0)); }
    for (let i = 0; i < 300; i++) { const x = rand(440, 640), z = rand(-900, 900); farTree(x, z, rand(1, 1.5)); }
    I.add('bank', CG.box, sandM, 432, -0.4, 0, 16, 0.8, 2400);
    I.build(false);
    // blue hills (serras) in the haze
    for (let i = 0; i < 14; i++) { const a = rand(0, 6.28), r = rand(900, 1300), h = rand(60, 170); lathe([[rand(160, 300), 0], [rand(110, 160), h * 0.55], [rand(40, 80), h * 0.92], [0, h]], 0, Math.cos(a) * r, Math.sin(a) * r, 1, rand(0.6, 1), -2, toon(pick([0x4a6a58, 0x587868, 0x40604e]), {roughness:1})); }
    // macaws circling over the canopy
    // flocks of scarlet macaws (Tripo3D model): wings flap in the vertex shader, phase taken from each bird's world position so no two beat together
    birds = []; const birdU = {value:0}; birds.U = birdU; const flock = [];
    for (let f = 0; f < 3; f++) { const g = new THREE.Group(), n = [5, 4, 6][f]; for (let k = 0; k < n; k++) { const b = new THREE.Group(); b.position.set((k - (n - 1) / 2) * 1.9, rand(-0.6, 0.6), -Math.abs(k - (n - 1) / 2) * 1.5); b.scale.setScalar(rand(1.2, 1.45)); g.add(b); flock.push(b); }
      scene.add(g); birds.push({g, r:rand(50, 110), sp:rand(0.08, 0.14) * (f % 2 ? 1 : -1), y:rand(26, 38), a:rand(0, 6), cx:rand(-40, 30), cz:rand(-30, 30)}); }
    loadGlb('models/bird_macaw.glb', gl => { let src = null; gl.scene.traverse(m => { if (m.isMesh) src = m; }); if (!src) return;
      const map = src.material.map; if (map) { map.encoding = THREE.sRGBEncoding; map.anisotropy = 4; }
      const flap = `float bAx = abs(position.x), bS = sign(position.x), bPh = uBirdT * 8.5 + dot(modelMatrix[3].xyz, vec3(0.37, 0.11, 0.53)), bAmp = 0.62 * sin(bPh) + 0.12;
        float bAng = bAmp * (smoothstep(0.05, 0.12, bAx) + 0.55 * smoothstep(0.2, 0.46, bAx)); float bC = cos(bAng), bSn = sin(bAng);`;
      const mat = new THREE.MeshToonMaterial({map, gradientMap:celGrad2(), toneMapped:false, side:THREE.DoubleSide});
      mat.onBeforeCompile = sh => { sh.uniforms.uBirdT = birdU; sh.vertexShader = 'uniform float uBirdT;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + flap + '\n if (bAx > 0.05) objectNormal = vec3(bS * (objectNormal.x * bC - objectNormal.y * bSn * bS) * bS, objectNormal.x * bS * bSn + objectNormal.y * bC, objectNormal.z);')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n if (bAx > 0.05) { vec2 bp = vec2(bAx - 0.05, transformed.y); transformed.x = bS * (0.05 + bp.x * bC - bp.y * bSn); transformed.y = bp.x * bSn + bp.y * bC; }\n transformed.y -= 0.035 * sin(bPh + 1.2);'); };
      for (const b of flock) { const m = new THREE.Mesh(src.geometry, mat); m.castShadow = false; m.frustumCulled = false; b.add(m); } });
    // distant smoke columns (regional fires) — fade as the sky clears
    for (let i = 0; i < 8; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:smokeTex, depthWrite:false, transparent:true, opacity:0.8})); const a = rand(1.7, 4.6), r = rand(250, 450); s.position.set(Math.cos(a) * r, 60, Math.sin(a) * r); s.scale.set(120, 160, 1); scene.add(s); far.push(s); }
  }
  // log-truck loop: east on z = -2.2, U-turn, west on z = +2.2, U-turn  ->  [x, z, heading, turning?, metres left on the straight]
  const TA = X0 + 8, TB = RX - 12, TR = 2.2, TL = TB - TA, TLOOP = 2 * TL + 2 * Math.PI * TR;
  function truckPos(s) { s = ((s % TLOOP) + TLOOP) % TLOOP;
    if (s < TL) return [TA + s, -TR, Math.PI / 2, 0, TL - s];
    s -= TL; if (s < Math.PI * TR) { const a = s / TR; return [TB + TR * Math.sin(a), -TR * Math.cos(a), Math.PI / 2 - a, 1, 0]; }
    s -= Math.PI * TR; if (s < TL) return [TB - s, TR, -Math.PI / 2, 0, TL - s];
    s -= TL; const a = s / TR; return [TA - TR * Math.sin(a), TR * Math.cos(a), -Math.PI / 2 - a, 1, 0]; }
  P.always = (dt) => {
    if (waterM) waterM.uniforms.uTime.value += dt;
    if (birds) { if (birds.U) birds.U.value += dt; } if (birds) for (const b of birds) { if (b.g) { b.a += b.sp * dt; b.g.position.set(b.cx + Math.cos(b.a) * b.r, b.y + Math.sin(b.a * 3) * 2, b.cz + Math.sin(b.a) * b.r); b.g.rotation.y = -b.a + (b.sp > 0 ? 0 : Math.PI); } else { b.ph += dt * 9; const w = Math.sin(b.ph) * 0.7; b.wl.rotation.z = -w; b.wr.rotation.z = w; } }
  };
  const far = [];
  P.build = () => { P._trees = [];
    rain = null; quenchT = -1; SPR = null; fires = []; put = 0; trucks = []; sprayT = 0; crowd = []; skyK = 0; far.length = 0;
    dis = 0; done = false; natives = [];
    world(); aldeia();
    const start = E.diff === 'hard' ? 20 : E.diff === 'easy' ? 14 : 17;
    for (let i = 0; i < start * 12 && fires.length < start; i++) spawnFire(rand(X0 + 8, RX - 12), rand(Z0 + 8, Z1 - 8));
    const types = [['riverside', 'worker'], ['farmer', 'cowboy'], ['fisher', 'worker'], ['teacher', 'lawyer'], ['riverside', 'grandma'], ['farmer', 'grandpa'], ['student', 'student']];
    const nV = E.voterN(14);
    for (let i = 0; i < nV; i++) { const [t, of] = types[i % types.length]; const o = outfit(of); if (t === 'farmer') o.hat = 'cowboy', o.hatColor = 0xd8c080; if (t === 'fisher') o.hat = 'cap', o.hatColor = 0x1d5fb0;
      const x = i < 6 ? 38 + rand(-4, 14) : rand(-80, 20), z = i < 6 ? rand(-26, 34) : pick([rand(-4, 4), rand(20, 70)]);
      const v = E.addVoter(makeChar(o), x, z, {type:t}); v.wander = true; v.home = new THREE.Vector3(x, 0, z); }
    // illegal loggers on foot (chainsaws) + log trucks on the dirt road
    E.enemyPaths([[[-60, -30], [-30, -30], [-30, -60]], [[-70, 80], [-70, 10]], [[20, 52], [20, 87], [45, 87]], [[-88, -20], [-50, -20]], [[-60, 84], [-30, 84]], [[30, -60], [50, -60], [50, -88]], [[-88, -70], [-88, -40]], [[-22, 40], [-40, 12]], [[-40, -80], [10, -80]], [[10, -40], [10, -15]], [[-80, 3], [-34, 3]], [[-12, -4], [22, -4]], [[-50, -52], [-8, -52]], [[30, -34], [30, 30]], [[-17, -62], [-17, -14]], [[42, 8], [56, 42]], [[-84, 30], [-60, 56]], [[8, 10], [24, 28]]]).forEach(path => {
      const c = makeChar({npc:'enemy_amz_grileiro', skin:pick(SKINS), hair:0x2a2a2a, style:'short', top:pick([0x5a5a3a, 0x3a3a3a, 0x7a2a2a]), longSleeve:true, legs:0x3a3a3a, hat:'cap', hatColor:0x2a2a2a, extras:['shades', 'bat'], angry:true, shoes:'boots'});
      E.addEnemy(c, path, {lines:'amazon.fake', patrol:1.7, chase:4.0, kind:'logger'});
    });
    for (let i = 0; i < (E.diff === 'hard' ? 3 : 2); i++) {
      const v = makeVehicle('truck', pick([0x5a4a3a, 0x6a3a2a, 0x3a4a5a]), {logs:true}); scene.add(v.g);
      { const x = -85 + i * 60; trucks.push({v, s:i % 2 ? TL + Math.PI * TR + (TB - x) : x - TA, spd:0, stop:0, cd:0}); }
    }
    E.addVehicle(makeVehicle('pickup', 0xe86a10), 26, 4, -Math.PI / 2, 'pickup');
    E.setHero(P.hero, 30, 8, -Math.PI / 2);
    applySky(0);
  };
  function applySky(k) { // k = fraction of the fire controlled: haze clears, blue returns
    if (!E.sky || !scene.fog) return;
    const top = new THREE.Color(0x9a8a78).lerp(new THREE.Color(0x3d8fe0), k), bot = new THREE.Color(0xe8b878).lerp(new THREE.Color(0xd8ecf8), k);
    E.sky.u.top.value.copy(lin(top.getHex())); E.sky.u.bot.value.copy(lin(bot.getHex()));
    scene.fog.color.copy(lin(new THREE.Color(0xc8a078).lerp(new THREE.Color(0xd8e8f0), k).getHex())); scene.fog.near = 20 + k * 60; scene.fog.far = 160 + k * 500;
    if (rain && rain.k > 0.001) { const r = rain.k; scene.fog.near *= 1 - 0.6 * r; scene.fog.far *= 1 - 0.55 * r; E.sky.u.top.value.lerp(lin(0x5e666e), 0.65 * r); E.sky.u.bot.value.lerp(lin(0x9aa2a8), 0.55 * r); scene.fog.color.lerp(lin(0x8a9098), 0.55 * r); } // rain clouds
    far.forEach(s => s.material.opacity = 0.8 * (1 - k));
  }
  P.qKey = 'amazon.q';
  P.question = (v) => { const q = T('amazon.q')[v.data.qi]; return {who:T('amazon.types.' + v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = () => finish();
  P.action = (a) => a === 'fire';
  P.onMegaphone = () => { for (const e of E.enemies) if (!e.dis && e.stun > 2.9 && e.pushT > 0.3 && e.pos.distanceTo(E.player.pos) < 18) { e.dis = true; dis++; } updHUD(); finish(); trucks.forEach(t => { if (Math.abs(t.v.g.position.x - E.player.pos.x) < 16 && Math.abs(E.player.pos.z) < 14) { t.stop = 6; toast(T('amazon.truckStop'), 2); } }); };
  function nearestFire(r) { let best = null, bd = r; for (const f of fires) { if (!f.alive) continue; const d = Math.hypot(f.x - E.player.pos.x, f.z - E.player.pos.z); if (d < bd) { bd = d; best = f; } } return best; }
  P.prompt = () => { if (E.player.vehicle) return null; const f = nearestFire(6); if (!f) return null; return {text:(GP.connected ? 'RT ' : isTouch ? '💧 ' : '[R] ') + T('amazon.spray'), x:f.x, y:3.2, z:f.z}; };
  // ---- the aldeia: ocas (round thatched houses) around a swept yard, a fire pit, canoe, açaí palms; indigenous families live here
  function acai(x, z) { const g = VEG.palm({kind:'acai', h:rand(7, 10)}); // slender açaí palm with bunches of dark berries
    g.position.set(x, 0, z); bake(g); E.circle(x, z, 0.2); }
  function aldeia() {
    const th = thatchM(), wood = toon(0x6a4a2a, {roughness:0.9});
    const yard = new THREE.Mesh(new THREE.CircleGeometry(15, 40), surf('sand', 5, 5, {color:0xc8a070, roughness:1})); yard.rotation.x = -Math.PI / 2; yard.position.set(AX, 0.02, AZ); yard.receiveShadow = true; scene.add(yard);
    const G = new THREE.Group();
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.5, x = AX + Math.cos(a) * 10.5, z = AZ + Math.sin(a) * 10.5, r = i === 0 ? 3.6 : 2.8;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), th); dome.position.set(x, 0, z); dome.scale.set(r, r * 1.25, r); dome.castShadow = true; G.add(dome);
      const top = mesh(CG.cone, th, G, x, r * 1.32, z); top.scale.set(r * 0.35, r * 0.5, r * 0.35);
      { const ux = -Math.cos(a), uz = -Math.sin(a), ry = Math.atan2(ux, uz), dx = x + ux * (r - 0.18), dz = z + uz * (r - 0.18), mat = mm('ocamat', () => texMat(atex('ocamat', 64, 64, (g) => { g.fillStyle = '#c8a868'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { g.fillStyle = (i + j) % 2 ? 'rgba(90,60,25,.35)' : 'rgba(255,240,200,.25)'; g.fillRect(i * 4, j * 4, 4, 4); } g.fillStyle = '#8a3a1e'; g.fillRect(0, 20, 64, 3); g.fillRect(0, 42, 64, 3); }), 1, 1, {roughness:1, side:THREE.DoubleSide}));
        const hole = mesh(CG.sph, toon(0x120c07, {roughness:1}), G, dx, 0.05, dz); hole.scale.set(0.62, 1.75, 0.3); hole.rotation.y = ry; hole.castShadow = false;
        const porch = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), th); porch.position.set(x + ux * (r + 0.2), 1.62, z + uz * (r + 0.2)); porch.scale.set(0.95, 0.5, 0.8); porch.rotation.y = ry; porch.castShadow = true; G.add(porch);
        for (const sd of [-1, 1]) { const pl = mesh(CG.cyl, wood, G, dx + Math.cos(ry) * sd * 0.68 + ux * 0.55, 0.85, dz - Math.sin(ry) * sd * 0.68 + uz * 0.55); pl.scale.set(0.055, 1.75, 0.055); pl.rotation.set(0, ry, -sd * 0.06); }
        const lin = mesh(CG.cyl, wood, G, dx + ux * 0.55, 1.66, dz + uz * 0.55); lin.scale.set(0.05, 1.55, 0.05); lin.rotation.set(0, ry, Math.PI / 2);
        const roll = mesh(CG.cyl, mat, G, dx + ux * 0.36, 1.5, dz + uz * 0.36); roll.scale.set(0.11, 1.15, 0.11); roll.rotation.set(0, ry, Math.PI / 2);
        const flap = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.5), mat); flap.position.set(dx + ux * 0.36, 1.22, dz + uz * 0.36); flap.rotation.y = ry; G.add(flap);
        for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9 * Math.PI * 2, rb = mesh(CG.cyl, wood, G, x + Math.cos(t) * (r + 0.02), 0.2, z + Math.sin(t) * (r + 0.02)); rb.scale.set(0.05, 0.4, 0.05); } }
      E.circle(x, z, r - 0.15); }
    { const clay = toon(0xb8643a, {roughness:0.9}), straw = toon(0xd8b870, {roughness:1}); const rug = new THREE.Mesh(new THREE.CircleGeometry(1.7, 24), mm('ocamat', () => toon(0xc8a868))); rug.rotation.x = -Math.PI / 2; rug.position.set(AX, 0.04, AZ); rug.receiveShadow = true; G.add(rug);
      for (const [dx, dz, sc] of [[-0.5, 0.2, 0.9], [0.5, -0.3, 0.7], [0.1, 0.7, 0.55]]) mesh(CG.pot, clay, G, AX + dx, 0.04, AZ + dz).scale.setScalar(sc);
      for (const [dx, dz] of [[-0.9, -0.8], [1.0, 0.6]]) { const bk = mesh(CG.cyl, straw, G, AX + dx, 0.2, AZ + dz); bk.scale.set(0.34, 0.32, 0.34); for (let k = 0; k < 6; k++) mesh(CG.sphLo, toon(k % 2 ? 0x3a1a4a : 0xd8a020), G, AX + dx + rand(-0.2, 0.2), 0.4, AZ + dz + rand(-0.2, 0.2)).scale.setScalar(0.07); } }
    for (const [dx, dz] of [[-3.5, 2], [3, -3.5]]) { const b = mesh(CG.cyl, wood, G, AX + dx, 0.28, AZ + dz); b.scale.set(0.22, 2.4, 0.22); b.rotation.z = Math.PI / 2; b.rotation.y = Math.atan2(dx, dz); }
    { const c = mesh(CG.sph, wood, G, AX + 6, 0.3, AZ - 2); c.scale.set(0.45, 0.28, 2.6); c.rotation.y = 0.7; }
    for (const [dx, dz] of [[-5.5, -3], [5, 4.5]]) { for (const s of [-1, 1]) mesh(CG.cyl, wood, G, AX + dx + s * 1.2, 0.9, AZ + dz).scale.set(0.05, 1.8, 0.05); const r = mesh(CG.box, toon(0xd8c8a0), G, AX + dx, 1.5, AZ + dz); r.scale.set(2.4, 0.9, 0.03); } // drying racks with woven mats
    bake(G); E.circle(AX, AZ, 1.2, 0.5);
    for (let i = 0; i < 12; i++) { const a = rand(0, 6.28), r = rand(15.5, 18.5); acai(AX + Math.cos(a) * r, AZ + Math.sin(a) * r); }
    for (let i = 0; i < 10; i++) acai(pick([rand(27, 34), rand(52, 57)]), rand(-36, 44));
    // people of the aldeia: some are voters you can talk to, the others take part in the celebration
    const native = (i) => { const f = i % 2 === 0, o = {npc:'npc_amz_indigenous', female:f, skin:pick([0xa86a42, 0xb47a50, 0x9a5e3a]), hair:0x0c0a09, style:f ? 'long' : 'short', top:f ? pick([0xc8501e, 0xd8a020, 0x1d7a5a]) : pick([0xc8a060, 0x8a3a1e]), bottom:f ? 'dress' : undefined, legs:0x6a4a2a, shoes:0x8a6a4a};
      const c = makeChar(o); // feather headdress (cocar) and necklace
      for (let k = -2; k <= 2; k++) { const ft = mesh(CG.box, toon(pick([0xd6001c, 0xf2c400, 0x1d6fb0, 0xffffff])), c.head, k * 0.07, 0.3 + (2 - Math.abs(k)) * 0.03, -0.02); ft.scale.set(0.05, 0.2, 0.012); ft.rotation.z = -k * 0.2; }
      const band = mesh(CG.cyl, toon(0xc8501e), c.head, 0, 0.17, 0); band.scale.set(0.235, 0.035, 0.24); return c; };
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28 + 0.2, x = AX + Math.cos(a) * rand(3.5, 7), z = AZ + Math.sin(a) * rand(3.5, 7), c = native(i);
      if (i < 4) { const v = E.addVoter(c, x, z, {type:'indigenous'}); v.wander = true; v.home = new THREE.Vector3(x, 0, z); natives.push({c, voter:v}); }
      else { c.root.position.set(x, 0, z); c.root.rotation.y = Math.atan2(AX - x, AZ - z); scene.add(c.root); E.circle(x, z, 0.35); natives.push({c, sit:i % 3 === 0}); } }
    aldeiaEl = E.label('', '<div class="beacon home">🛖 <span>' + esc(T('amazon.village')) + '</span></div>');
  }
  // ---- extinguisher spray: a pressurised jet (scrolling streak cone) that breaks into a widening mist of droplets, splashes where it lands and lifts steam off the fire
  P._dbg = () => ({fires, spray:() => SPR});
  function putOut(f) { f.alive = false; f.flames.forEach(fl => fl.s.visible = false); f.glow.visible = false; f.emb.forEach(e => e.s.visible = false); }
  // people on the dirt road step aside for the log trucks (and the truck slows and honks if someone is right in front)
  function clearRoad(t, dt) {
    const tp = t.v.g.position, h = t.v.g.rotation.y, fx = Math.sin(h), fz = Math.cos(h), ahead = 3 + t.spd * 1.6;
    let block = 0;
    for (const o of E.voters.concat(E.enemies)) { if (!o.c || !o.c.root.visible) continue;
      const dx = o.pos.x - tp.x, dz = o.pos.z - tp.z, lon = dx * fx + dz * fz, lat = dx * fz - dz * fx;
      if (lon > -5 && lon < 4.8 + ahead && Math.abs(lat) < 2.6) { const side = lat >= 0 ? 1 : -1, need = 2.7 - Math.abs(lat), k = lon < 4.8 ? 1 : 0.55;
        const step = Math.min(need, (lon < 4.8 ? 8 : 3.4) * dt * k); o.pos.x += fz * side * step; o.pos.z -= fx * side * step;   // walk off the road, sideways from the truck
        o.c.root.rotation.y = Math.atan2(fz * side, -fx * side); o.dodgeT = 0.6; if (o.speed !== undefined && lon > 4.8) o.speed = Math.max(o.speed || 0, 2.2);
        if (lon > 3 && lon < 3 + ahead * 0.6 && Math.abs(lat) < 1.6) block = 1; } }
    { const pq = E.player.pos; if (t.spd > 4 && Math.hypot(tp.x - pq.x, tp.z - pq.z) < 24 && (!t.passT || E.time - t.passT > 9)) { t.passT = E.time; S('veh_truck_pass', {pos:tp, ref:12, max:60}); } }   // a log truck roaring past
    if (block && t.spd > 2) { t.spd = Math.max(2, t.spd - 10 * dt); if (!t.hornT || E.time - t.hornT > 2.5) { t.hornT = E.time; if (!S('veh_bus_horn', {pos:tp, ref:14, dur:1.2})) { sfx(330, 0.35, 'square', 0.03); setTimeout(() => sfx(392, 0.3, 'square', 0.03), 120); } } }
  }
  function makeSpray() {
    const N = 700, pos = new Float32Array(N * 3), size = new Float32Array(N), alpha = new Float32Array(N), tint = new Float32Array(N * 3), rot = new Float32Array(N);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1)); geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1)); geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 3)); geo.setAttribute('aRot', new THREE.BufferAttribute(rot, 1));
    const puff = canvasTex(128, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 64 + (Math.random() - 0.5) * 50, y = 64 + (Math.random() - 0.5) * 50, r = 14 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,0.32)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
      const im = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 64, y - 64) / 64, k = Math.max(0, 1 - d * d), i = (y * w + x) * 4; im.data[i + 3] = Math.min(255, im.data[i + 3] * k * 1.6); } g.putImageData(im, 0, 0); });
    const mat = new THREE.ShaderMaterial({transparent:true, depthWrite:false, uniforms:{map:{value:puff}, uScale:{value:400}},
      vertexShader:'attribute float aSize; attribute float aAlpha; attribute vec3 aTint; attribute float aRot; varying float vA; varying vec3 vT; varying float vR; uniform float uScale; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = aSize * uScale / max(0.1, -mv.z); vA = aAlpha; vT = aTint; vR = aRot; }',
      fragmentShader:'uniform sampler2D map; varying float vA; varying vec3 vT; varying float vR; void main(){ vec2 c = gl_PointCoord - 0.5; float s = sin(vR), co = cos(vR); c = vec2(c.x * co - c.y * s, c.x * s + c.y * co) + 0.5; vec4 t = texture2D(map, c); gl_FragColor = vec4(vT, t.a * vA); if (gl_FragColor.a < 0.004) discard; }'});
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts);
    // the jet: a cone from the nozzle with a scrolling streak texture, plus a bright core
    const streak = canvasTex(64, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const x = Math.random() * w, y = Math.random() * h, l = 20 + Math.random() * 60, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,' + (0.25 + Math.random() * 0.5).toFixed(2) + ')'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x, y, 1.5 + Math.random() * 2.5, l); g.fillRect(x, y - h, 2, l); } });
    streak.wrapS = streak.wrapT = THREE.RepeatWrapping; streak.repeat.set(2, 2);
    const jg = new THREE.CylinderGeometry(1, 1, 1, 14, 1, true); jg.translate(0, 0.5, 0); jg.rotateX(Math.PI / 2);   // unit cone along +z, radius scaled per end below
    { const p = jg.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = 0.03 + z * 0.27; p.setX(i, p.getX(i) * r); p.setY(i, p.getY(i) * r); } }
    const jm = new THREE.MeshBasicMaterial({map:streak, color:0xe6f6ff, transparent:true, opacity:0.0, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, fog:false});
    const jet = new THREE.Mesh(jg, jm); jet.frustumCulled = false; jet.renderOrder = 4; scene.add(jet);
    const core = new THREE.Mesh(jg, new THREE.MeshBasicMaterial({map:streak, color:0xffffff, transparent:true, opacity:0, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})); core.scale.set(0.35, 0.35, 1); jet.add(core);
    return {N, pos, size, alpha, tint, rot, geo, mat, vel:new Float32Array(N * 3), age:new Float32Array(N).fill(9), life:new Float32Array(N).fill(1), s0:new Float32Array(N), s1:new Float32Array(N), a0:new Float32Array(N), kind:new Uint8Array(N), spin:new Float32Array(N), i:0, jet, core, on:0, emit:0, steam:0, nz:new THREE.Vector3(), dir:new THREE.Vector3(), tgt:new THREE.Vector3()};
  }
  function sprayP(S, x, y, z, vx, vy, vz, life, s0, s1, a0, r, g, b, kind) { const i = S.i = (S.i + 1) % S.N; S.pos[i * 3] = x; S.pos[i * 3 + 1] = y; S.pos[i * 3 + 2] = z; S.vel[i * 3] = vx; S.vel[i * 3 + 1] = vy; S.vel[i * 3 + 2] = vz;
    S.age[i] = 0; S.life[i] = life; S.s0[i] = s0; S.s1[i] = s1; S.a0[i] = a0; S.tint[i * 3] = r; S.tint[i * 3 + 1] = g; S.tint[i * 3 + 2] = b; S.kind[i] = kind; S.rot[i] = Math.random() * 6.28; S.spin[i] = (Math.random() - 0.5) * 2; }
  const _nz = new THREE.Vector3();
  function sprayAt(f, dt) { // called every frame while the hero sprays fire f
    const S = SPR || (SPR = makeSpray()), c = E.player.c, tl = c.tools && c.tools.ext, pp = E.player.pos;
    if (tl && tl.visible) { tl.updateWorldMatrix(true, false); tl.localToWorld(_nz.set(0.05, -0.02, 0.31)); } else _nz.set(pp.x + Math.sin(E.player.h) * 0.6, pp.y + 1.15, pp.z + Math.cos(E.player.h) * 0.6);
    S.nz.copy(_nz); S.tgt.set(f.x, 0 + 0.35, f.z); S.dir.subVectors(S.tgt, S.nz); const L = S.dir.length(); S.dir.normalize(); S.L = L; S.on = Math.min(1, S.on + dt * 6); S.fire = f;
    // mist leaving the nozzle: fast, then slowed by the air, widening into a cone and falling a little
    S.emit += dt * 160; while (S.emit > 1) { S.emit--; const sp = rand(9, 13), cone = 0.11, ux = S.dir.x + rand(-cone, cone), uy = S.dir.y + rand(-cone, cone) + 0.05, uz = S.dir.z + rand(-cone, cone), o = Math.random() * 0.25;
      const w = rand(0.85, 1); sprayP(S, S.nz.x + S.dir.x * o, S.nz.y + S.dir.y * o, S.nz.z + S.dir.z * o, ux * sp, uy * sp, uz * sp, L / sp * rand(1.1, 1.6), rand(0.05, 0.09), rand(0.55, 0.95), rand(0.5, 0.75), w * 0.88, w * 0.95, w, 0); }
    // where it lands: a splash of droplets and steam rolling up from the flames
    S.steam += dt * (22 + f.k * 18); while (S.steam > 1) { S.steam--; const a = rand(0, 6.28), r = rand(0, 0.9) * (0.6 + f.k), g = rand(0.72, 0.9);
      sprayP(S, f.x + Math.cos(a) * r, 0 + rand(0.2, 0.7), f.z + Math.sin(a) * r, rand(-0.4, 0.4), rand(1.2, 2.6), rand(-0.4, 0.4), rand(1.4, 2.2), rand(0.5, 0.8), rand(1.8, 3.0), rand(0.32, 0.5), g, g, g * 1.02, 1); }
    if (Math.random() < dt * 30) { const a = rand(0, 6.28); sprayP(S, S.tgt.x, S.tgt.y - 0.2, S.tgt.z, Math.cos(a) * rand(1, 2.5) - S.dir.x * 1.5, rand(1.5, 3), Math.sin(a) * rand(1, 2.5) - S.dir.z * 1.5, rand(0.35, 0.6), 0.06, 0.12, 0.85, 0.85, 0.95, 1, 2); }
    if (!SFX.has('tool_extinguisher_loop') && Math.random() < dt * 4) sfx(rand(140, 220), 0.25, 'sawtooth', 0.008, rand(90, 120));   // hiss of the flames going out
  }
  function updSpray(dt, active) {
    const S = SPR; if (!S) return; if (!active) S.on = Math.max(0, S.on - dt * 5);
    // the jet cone: from the nozzle towards the fire, flickering, the streaks running forward
    const J = S.jet; J.visible = S.on > 0.01; if (J.visible) { J.position.copy(S.nz); J.lookAt(S.tgt); const L = Math.min(S.L || 3, 3.6) * (0.9 + Math.random() * 0.1); J.scale.set(1, 1, L); J.material.opacity = 0.5 * S.on; S.core.material.opacity = 0.85 * S.on;
      J.material.map.offset.y -= dt * 7; J.material.map.offset.x += dt * 0.3; }
    for (let i = 0; i < S.N; i++) { const t = S.age[i]; if (t >= S.life[i]) { if (S.alpha[i] !== 0) { S.alpha[i] = 0; S.size[i] = 0; } continue; }
      const nt = (S.age[i] = t + dt) / S.life[i], k = S.kind[i], j = i * 3, drag = k === 0 ? 2.6 : k === 1 ? 1.2 : 0.6;
      S.vel[j] *= Math.exp(-drag * dt); S.vel[j + 2] *= Math.exp(-drag * dt); S.vel[j + 1] = S.vel[j + 1] * Math.exp(-drag * dt) + (k === 1 ? 0.6 : -4.5) * dt;
      S.pos[j] += S.vel[j] * dt; S.pos[j + 1] += S.vel[j + 1] * dt; S.pos[j + 2] += S.vel[j + 2] * dt;
      S.size[i] = S.s0[i] + (S.s1[i] - S.s0[i]) * Math.sqrt(Math.min(1, nt)); S.rot[i] += S.spin[i] * dt;
      S.alpha[i] = S.a0[i] * Math.min(1, nt * 8) * (1 - nt) * (1 - nt * 0.3); }
    S.geo.attributes.position.needsUpdate = S.geo.attributes.aSize.needsUpdate = S.geo.attributes.aAlpha.needsUpdate = S.geo.attributes.aTint.needsUpdate = S.geo.attributes.aRot.needsUpdate = true;
    S.mat.uniforms.uScale.value = renderer.domElement.height * 0.5 * camera.projectionMatrix.elements[5];
  }
  P.update = (dt) => {
    natives.forEach(n => { if (!n.voter) animChar(n.c, dt, 0, done ? 'cheer' : 'idle'); });
    E.place(aldeiaEl, AX, 7.5, AZ); aldeiaEl.classList.toggle('pulse', done);
    if (done && Math.hypot(E.player.pos.x - AX, E.player.pos.z - AZ) < 9 && E.state === 'play') E.complete();
    if (!done && put < NEED2 && fires.filter(f => f.alive).length + put < NEED2 + 3 && Math.random() < dt * 0.5) spawnFire(rand(X0 + 8, RX - 12), rand(Z0 + 8, Z1 - 8)); // there is always enough left to put out
    const p = E.player, pp = p.pos;
    // spraying water from the backpack pump
    const f = !p.vehicle && E.holding() ? nearestFire(5.5) : null;
    if (f) {
      p.h = turnTo(p.h, Math.atan2(f.x - pp.x, f.z - pp.z), dt * 10); p.megaT = 0.15; E.useTool('ext', 'aim', 1.5);
      const ready = p.tool === 'ext' && !(p.toolSw > 0);   // the jet only starts once the extinguisher is out of the backpack and in her hands
      if (ready) { f.k -= dt * 0.38; sprayT -= dt; sprayAt(f, dt); if (!SFX.loop('spray', 'tool_extinguisher_loop') && Math.random() < dt * 6) sfx(rand(2500, 4000), 0.05, 'sine', 0.006); }
      if (f.k <= 0) { putOut(f); S('tool_fire_out', {pos:{x:f.x, z:f.z}}); put++; toast(T('amazon.out'), 1.6); jingle(); E.checkpoint.copy(pp); updHUD();
        if (put >= NEED2) startQuench();   // goal reached: a 3 s downpour puts out every remaining fire in the forest
        finish(); }
    }
    const spraying = !!f && p.tool === 'ext' && !(p.toolSw > 0);
    // the loggers keep out of the flames: anyone inside a fire is pushed back to its edge
    for (const e of E.enemies) { if (!e.c.root.visible) continue; for (const f of fires) { if (!f.alive) continue; const R = 1.3 + f.k * 1.7, dx = e.pos.x - f.x, dz = e.pos.z - f.z, d = Math.hypot(dx, dz); if (d < R) { const k = (R - d) / (d || 1); e.pos.x += dx * k + (d < 0.01 ? R : 0); e.pos.z += dz * k; } } }
    updSpray(dt, spraying); updRain(dt);
    // the downpour that ends the fires: 3 s of rain, the flames shrink and die together, the smoke thins out
    if (quenchT >= 0) {
      quenchT -= dt; const q = Math.max(0, quenchT / 3);
      fires.forEach(f => { if (f.alive) f.k = Math.max(0.02, (f.q0 || f.k) * q * q); });
      if (quenchT <= 0) { fires.forEach(o => { if (o.alive) putOut(o); }); quenchT = -1; jingle(); updHUD(); finish(); }
    }
    // fires grow and spread; standing in the flames hurts
    { let nf = null, nd = 1e9; for (const o of fires) if (o.alive) { const d = Math.hypot(o.x - pp.x, o.z - pp.z); if (d < nd) { nd = d; nf = o; } }   // crackle of the nearest fire
      if (nf && nd < 45) SFX.loop('fire', 'amb_fire_loop', {pos:{x:nf.x, z:nf.z}, ref:6, max:45, vol:0.6 + Math.min(1, nf.k) * 0.5});
      let nl = null, ld = 1e9; for (const e of E.enemies) if (e.kind === 'logger' && e.c.root.visible && !e.converted) { const d = Math.hypot(e.pos.x - pp.x, e.pos.z - pp.z); if (d < ld) { ld = d; nl = e; } }   // the nearest logger's chainsaw
      if (nl && ld < 32 && E.state === 'play') SFX.loop('saw', 'veh_chainsaw_loop', {pos:nl.pos, ref:5, max:32, vol:nl.state === 'chase' ? 0.7 : 0.4}); }
    let alive = 0;
    fires.slice().forEach(fr => {
      if (!fr.alive) { fr.smoke.forEach(sm => { sm.s.material.opacity = Math.max(0, sm.s.material.opacity - dt * 0.2); }); return; }
      alive++; if (quenchT < 0) fr.k = Math.min(1.4, fr.k + dt * 0.022 * (E.diff === 'hard' ? 1.4 : 1));
      fr.spread -= dt * fr.k; if (fr.spread <= 0 && fr.k > 0.7 && quenchT < 0) { fr.spread = rand(9, 14); const a = rand(0, 6.28); spawnFire(fr.x + Math.cos(a) * rand(6, 9), fr.z + Math.sin(a) * rand(6, 9)); }
      const s = 0.6 + fr.k * 1.6;
      fr.flames.forEach((fl, i) => { fl.ph += dt * (7 + i * 0.8); const fl1 = 1 + Math.sin(fl.ph) * 0.2 + Math.sin(fl.ph * 2.7) * 0.1, k = fl.k || 1; fl.s.scale.set(s * 1.05 * k * (1 + Math.sin(fl.ph * 1.9) * 0.1), s * 2.3 * k * fl1, 1); fl.s.material.rotation = Math.sin(fl.ph * 0.9) * 0.14; });
      if (fr.glow) { fr.glow.scale.setScalar(s * 2.6); fr.emb.forEach(e => { e.t += dt * 0.5; if (e.t > 1) { e.t = 0; e.a = rand(0, 6.28); } e.s.position.set(Math.cos(e.a) * e.r + Math.sin(e.t * 9 + e.a) * 0.3, 0.4 + e.t * s * 5, Math.sin(e.a) * e.r); e.s.visible = fr.alive; }); }
      fr.smoke.forEach(sm => { sm.t += dt * 0.12; if (sm.t > 1) sm.t -= 1; sm.s.position.set(Math.sin(sm.t * 6) * 1.5, 2 + sm.t * 14, Math.cos(sm.t * 5) * 1.5); const ss = 2 + sm.t * 8 * (0.5 + fr.k); sm.s.scale.set(ss, ss, 1); sm.s.material.opacity = (1 - sm.t) * 0.6 * Math.min(1, fr.k + 0.3); });
      fr.burn.scale.setScalar(Math.max(fr.burn.scale.x, 1 + fr.k * 2.4));
      { const v = p.vehicle, q = v ? v.pos : pp; if (Math.hypot(fr.x - q.x, fr.z - q.z) < s * 0.8 + (v ? v.radius * 0.55 : 0)) { E.hit(null); if (v && E.grace > 1.7) { v.vel.multiplyScalar(0.6); smokePuff && smokePuff(q.x, 1.2, q.z, 0.5); } } }   // driving through the flames burns too
    });
    if (alive === 0 && put < NEED2) for (let i = 0; i < 3; i++) spawnFire(rand(X0 + 8, RX - 12), rand(Z0 + 8, Z1 - 8));
    // log trucks drive back and forth on the dirt road
    trucks.forEach(t => {
      // the trucks drive a loop on the ramal: right-hand lane, a slow U-turn at each end, they keep their distance from the truck ahead
      if (t.stop > 0) t.stop -= dt;
      const q0 = truckPos(t.s); let want = q0[3] ? 2.6 : Math.min(9, 2.6 + q0[4] * 0.6);
      for (const o of trucks) if (o !== t) { const ds = ((o.s - t.s) % TLOOP + TLOOP) % TLOOP; if (ds < 14) want = Math.min(want, Math.max(0, (ds - 11) * 2)); }
      if (t.stop > 0) want = 0;
      t.spd = want < t.spd ? Math.max(want, t.spd - 9 * dt) : Math.min(want, t.spd + 2.2 * dt); t.s += t.spd * dt;
      const q1 = truckPos(t.s); t.v.g.position.set(q1[0], 0, q1[1]); t.v.g.rotation.y = q1[2]; clearRoad(t, dt); t.v.wheels.forEach(w => w.rotation.x += Math.min(0.5, t.spd * dt / 0.52)); t.v.front.forEach(f => f.rotation.y = q1[3] ? 0.5 : 0);
      const br = t.stop > 0 || want < t.spd - 0.3; if (br !== t.br) { t.br = br; t.v.brake(br); } const hz = t.stop > 0 ? 'H' : q1[3] || q1[4] < 12 ? 'L' : null; if (hz !== t.hz) { t.hz = hz; t.v.indicate(hz); } t.v.tick(dt);
      if (t.cd > 0) t.cd -= dt;
      const tp = t.v.g.position, q = p.vehicle ? p.vehicle.pos : pp, hw = p.vehicle ? 2.7 : 1.75, near = Math.abs(q.x - tp.x) < 4.7 && Math.abs(q.z - tp.z) < hw && pp.y < 2; // the truck is a long body: test along its axis
      if (near && t.stop <= 0 && t.cd <= 0) { t.cd = 1.5; if (p.vehicle) { p.vehicle.vel.multiplyScalar(-0.3); E.cam.shake = 0.3; } E.hit({pos:tp}); }
      if (near) { q.z = tp.z + (q.z >= tp.z ? 1 : -1) * hw; if (!p.vehicle) pp.z = q.z; }
    });
    skyK += ((put / NEED2) * 0.7 + (E.count / P.need) * 0.3 - skyK) * Math.min(1, dt * 0.5); applySky(Math.min(1, skyK));
    M.I = 0.3 + Math.min(1, (put + E.count) / (NEED2 + P.need)) * 0.7;
  };
  // the rain also stops the loggers and the log trucks while it falls: everyone runs for cover, nobody sees the heroine
  const RAIN_OFF = 8.5;
  function rainShelter() {
    for (const e of E.enemies) { if (e.converted || e.dis || !e.c.root.visible) continue;
      e.stun = Math.max(e.stun || 0, RAIN_OFF); e.state = 'patrol'; e.lostT = 0; e.pushT = 0; e.calmT = 0; e.bubbleShow = 2.6; e.el.innerHTML = '<div class="bubble">🌧️ ☂️</div>'; }
    trucks.forEach(t => { t.stop = Math.max(t.stop || 0, RAIN_OFF); });
    E.det = 0;
  }
  P.onPower = (k) => { if (k !== 'rain') return; startRain(); rainShelter(); const pp = E.player.pos, near = fires.filter(f => f.alive).map(f => [Math.hypot(f.x - pp.x, f.z - pp.z), f]).sort((u, v) => u[0] - v[0]); let n = 0; near.forEach(([d, f], i) => { if (i >= 3 && d > 14) return; f.k = 0; f.alive = false; put++; n++; f.flames.forEach(fl => fl.s.visible = false); if (f.glow) f.glow.visible = false; if (f.emb) f.emb.forEach(e => e.s.visible = false); }); if (n) { jingle(); E.checkpoint.copy(pp); updHUD(); finish(); } };
  // rain: thousands of streaks falling round the camera, ripples on the ground, darker sky and fog, the hiss of the shower and a roll of thunder
  let rain = null, quenchT = -1;
  function startQuench() {
    if (quenchT >= 0) return; quenchT = 3; fires.forEach(o => { if (o.alive) o.q0 = o.k; });
    startRain(); rain.T = 3.8;   // full rain for 3 s, then it fades out
    toast('🌧 ' + T('amazon.out'), 2.6);
  }
  function startRain() {
    if (!rain) { const N = 2600, pos = new Float32Array(N * 6), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const m = new THREE.LineBasicMaterial({color:0xc8d8e8, transparent:true, opacity:0, depthWrite:false, fog:false}), lines = new THREE.LineSegments(g, m); lines.frustumCulled = false; scene.add(lines);
      const rt = canvasTex(64, 64, (c) => { c.strokeStyle = 'rgba(220,235,245,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(32, 32, 26, 0, 7); c.stroke(); }), rings = [];
      for (let i = 0; i < 70; i++) { const r = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:rt, transparent:true, opacity:0, depthWrite:false})); r.rotation.x = -Math.PI / 2; scene.add(r); rings.push({m:r, t:Math.random()}); }
      rain = {lines, pos, N, m, rings, drops:Array.from({length:N}, () => [rand(-28, 28), rand(0, 24), rand(-28, 28), rand(22, 30)]), T:0, k:0}; }
    rain.T = 9;
    sfx(55, 2.2, 'sawtooth', 0.05, 30); setTimeout(() => sfx(48, 1.6, 'sawtooth', 0.035, 28), 700); flash('#ffffff', 0.35);
    if (M.ctx && M.noise && !M.muted && M.fxOn !== false) { const ctx = M.ctx, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime; src.buffer = M.noise; src.loop = true; f.type = 'highpass'; f.frequency.value = 1800; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.06, t + 1); g.gain.setValueAtTime(0.06, t + 7.5); g.gain.linearRampToValueAtTime(0.0001, t + 9.5); src.connect(f); f.connect(g); g.connect(M.fx); src.start(t); src.stop(t + 9.6); }
  }
  function updRain(dt) {
    if (!rain) return; if (rain.T > 0) rain.T -= dt; const want = rain.T > 0.8 ? 1 : 0; rain.k += (want - rain.k) * Math.min(1, dt * (want ? 1.6 : 0.9));
    rain.lines.visible = rain.k > 0.01; rain.m.opacity = 0.8 * rain.k;
    if (!rain.lines.visible) { rain.rings.forEach(r => r.m.material.opacity = 0); return; }
    const c = camera.position, P2 = rain.pos, gx = E.player.pos.x, gz = E.player.pos.z;
    rain.drops.forEach((d, i) => { d[1] -= d[3] * dt; if (d[1] < -1) { d[1] = rand(18, 26); d[0] = rand(-28, 28); d[2] = rand(-28, 28); } const x = c.x + d[0], y = c.y - 6 + d[1], z = c.z + d[2]; P2.set([x, y, z, x + 0.06, y + 0.9, z + 0.02], i * 6); });
    rain.lines.geometry.attributes.position.needsUpdate = true;
    rain.rings.forEach(r => { r.t += dt * 1.8; if (r.t > 1) { r.t = 0; r.m.position.set(gx + rand(-14, 14), 0.06, gz + rand(-14, 14)); } r.m.scale.setScalar(0.2 + r.t * 0.9); r.m.material.opacity = (1 - r.t) * 0.55 * rain.k; });
  }
  P.counters = () => [['🔥 ' + T('amazon.counterA'), put || 0, NEED2], ['🏡 ' + T('amazon.counterB'), E.count, P.need], ['📢 ' + T('amazon.counterC'), dis || 0, NEED3]];   // no cap: extras score
  P.goalMet = () => done;
  P.goal = () => done ? T('amazon.goVillage') : fmt(T('amazon.goal'), {n:put || 0, need:NEED2, m:E.count, need2:P.need}) + ' · ' + T('amazon.counterC') + ': ' + (dis || 0) + '/' + NEED3;
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 60, 30, Math.cos(t * 0.06) * 60); camera.lookAt(0, 6, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#4f7a3a'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#5a6a48'; g.fillRect(mx(RX + 3), mz(Z0), (X1 - RX) * s, (Z1 - Z0) * s); g.fillStyle = '#c87a40'; g.fillRect(mx(X0), mz(-5), (RX - X0) * s, 10 * s); },
    marks(g, mx, mz) { fires.forEach(f => { if (f.alive) { g.fillStyle = '#ff5010'; g.beginPath(); g.arc(mx(f.x), mz(f.z), 2.5 + f.k * 1.5, 0, 7); g.fill(); } }); trucks.forEach(t => { g.fillStyle = '#ff3b5c'; g.fillRect(mx(t.v.g.position.x) - 2, mz(t.v.g.position.z) - 2, 4, 4); }); }
  };
  P.focus = new THREE.Vector3(AX, 0, AZ);
  // what the epilogue (js/mini_fire.js) needs from this map
  P._kit = {wave:dt => { if (waterM) waterM.uniforms.uTime.value += dt; }, trees:() => P._trees || [], AX, AZ, RX, haze:applySky, people:() => crowd, natives:() => natives, far, tex:() => { textures(); return {fireTex, smokeTex}; }, clear() { fires.forEach(f => { f.g.visible = false; }); trucks.forEach(t => t.v.g.visible = false); }};
  P.outroDur = 9;
  P.outroStart = () => {
    fires.forEach(f => { f.alive = false; f.flames.forEach(fl => fl.s.visible = false); if (f.glow) f.glow.visible = false; if (f.emb) f.emb.forEach(e => e.s.visible = false); });
    trucks.forEach(t => t.v.g.visible = false); E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; });
    for (let i = 0; i < 18; i++) { const o = outfit(pick(['worker', 'grandma', 'student', 'grandpa'])); if (Math.random() < 0.5) o.flag = 'br'; const c = makeChar(o); const a = rand(0, 6.28), r = rand(4.5, 8); c.root.position.set(AX + Math.cos(a) * r, 0, AZ + Math.sin(a) * r); c.root.rotation.y = Math.atan2(-Math.cos(a), -Math.sin(a)); scene.add(c.root); crowd.push({c, flag:!!o.flag}); }
    crowd.length = Math.min(crowd.length, 10); natives.forEach(n => { if (n.voter) { n.voter.custom = true; } crowd.push({c:n.c, flag:false}); }); aldeiaEl.style.display = 'none';
  };
  P.outroUpdate = (dt, t) => {
    applySky(1); E.sky.setNight(clamp((t - 2) / 5, 0, 0.8));
    const a = t * 0.1;
    camera.position.lerp(tmpV.set(AX + Math.sin(a) * 13, 6, AZ + Math.cos(a) * 13), 1 - Math.exp(-dt * 1.2)); camera.lookAt(AX, 1.6, AZ);
    const pc = E.player.c; pc.root.position.set(AX + 2.2, 0, AZ + 0.5); pc.root.rotation.y = a; animChar(pc, dt, 0, 'cheer');
    crowd.forEach(p => animChar(p.c, dt, 0, p.flag ? 'flag' : 'cheer'));
    if (Math.random() < dt * 3) burst(E.confetti, rand(30, 50), rand(4, 8), rand(-8, 10), 30, 3, [new THREE.Color(0x009c3b), new THREE.Color(0xffdf00), new THREE.Color(0x002776)]);
  };
  P.news = () => ({kicker:T('amazon.news.kicker'), title:T('amazon.news.title'), line:T('amazon.news.line'),
    bars:[[T('amazon.news.a'), 78, 'linear-gradient(90deg,#009c3b,#ffdf00)', T('amazon.news.won')], [T('amazon.news.b'), 22, '#555']]});
  return P;
})());
