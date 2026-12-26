'use strict';
/* =====================================================================
   FASE 8 — TANGSHAN · cidade velha e distrito industrial · Outubro 2028
   "Fábricas limpas, céu azul": seis fábricas ainda poluem o ar, o canal e
   o solo. Lin Mei, engenheira ambiental, pilota um drone com sensor de
   partículas (R / RT / 🛸) para achar a fumaça, o cano e o lixo escondidos,
   e depois convence cada diretor com argumentos (E). A fábrica se moderniza
   na hora: filtro, painéis solares, tratamento de efluente, lixo separado.
   Com o celular (T) ela fotografa recicláveis misturados nas ruas.
   Empresários da "indústria velha" seguram os diretores: afaste-os primeiro.
   ===================================================================== */
(window.PHASES = window.PHASES || []).push((() => {
  const X0 = -80, X1 = 80, Z0 = -80, Z1 = 80, NEED2 = 6, NEED3 = 8, NEED4 = 6, AQI0 = 320;
  const P = {
    npcRegion:'chn', npcGeneric:false, // NPC models: this map's own cast first (npc_chn_<kind>_<f|m>), then the shared cast
    id:'china', cine:true, flag:'cn', music:'guzheng', callMode:'chat', need:8, time:480, touch:['talk', 'fire', 'sprint', 'use', 'mega'], touchIcons:{fire:'drone'}, touchLabels:{fire:'drone'},
    sky:{top:0x8a94a0, bot:0xd8d0c0, fog:0xc0b8aa, sunPos:[-300, 220, -900], clouds:2, hemi:0.55, sunColor:0xffe8c8},
    hero:{glb:'models/hero_china.glb', female:true, face:'ea', bangs:true, skin:0xf2d4b6, eye:0x2a1608, hair:0x0a0808, style:'bob', top:0x2a5a8a, jacket:0x3a3a42, sleeve:0x3a3a42, longSleeve:true, legs:0x1a1a22, shoes:0xf2f2f2, extras:['megaphone', 'glasses']},
  };
  const SCAN = 3;   // seconds the drone stays over a factory, once every square has been seen
  let stoves, fixed, aqi, smokeTex, aqiEl, crowd, holdT, lanterns, gates, GATE = null;
  let YARDS = [];   // courtyards (houses and works): inside them the camera stays within the walls and rises to look down at the heroine
  let homes, solar, factories, piles, photos, drone, droneHud, waterMats, bgSmoke, turbines;

  let GREY = null, HALL = null; // Beijing hutong grey brick: blue-grey fired bricks, lime mortar, soot near the ground
  const brick = () => texMat(GREY || (GREY = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#c8c4bc'; g.fillRect(0, 0, w, h);
    for (let r = 0; r < 16; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 16; g.fillStyle = `hsl(${rand(200, 230)},${rand(3, 8)}%,${rand(42, 56)}%)`; g.fillRect(x + 2, y + 2, 60, 12); }
    noiseOverlay(g, w, h, 0.12, 1); const gr = g.createLinearGradient(0, h * 0.75, 0, h); gr.addColorStop(0, 'rgba(30,30,30,0)'); gr.addColorStop(1, 'rgba(30,30,30,.3)'); g.fillStyle = gr; g.fillRect(0, h * 0.75, w, h * 0.25); })), 4, 1, {roughness:0.9});
  function tileRoof(x, z, w, d, h, rot = 0) { CNP.hallRoof(x, z, w, d, w < 6 ? 3.4 : h, rot); } // curved tiled roof (js/cnprops.js), instanced by size
  let LM = null;
  function lantern(x, y, z, cord) { // red silk lantern: body, gold caps, cord and tassel (baked)
    LM = LM || {red:stdMat({color:0xd8201a, emissive:0xff3010, emissiveIntensity:0.45, roughness:0.6}), gold:toon(0xc8a040, {metalness:0.6, roughness:0.35}), dark:toon(0x2a2a2a)};
    const g = new THREE.Group(); g.position.set(x, y, z);
    OBJ.put(g, OBJ.lantern(0.35));
    mesh(CG.box, LM.dark, g, 0, 0.3 + cord / 2, 0).scale.set(0.015, cord, 0.015);
    bake(g); lanterns.push(LM.red);
  }
  let SMAT = null;
  function stoveMats() { if (SMAT) return SMAT; // materials of the stoves and heat pumps, made once
    const iron = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2e2c2a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.16, 1); for (let i = 0; i < 26; i++) { g.fillStyle = pick(['rgba(130,62,28,.35)', 'rgba(160,82,36,.28)', 'rgba(90,44,22,.35)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(3, 14), rand(2, 9), rand(0, 3), 0, 7); g.fill(); } g.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); });
    const flue = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#5a5854'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.2, 1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(10,10,10,.75)'); gr.addColorStop(0.5, 'rgba(20,20,20,.2)'); gr.addColorStop(1, 'rgba(40,30,20,.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(140,70,30,.3)'; g.fillRect(rand(0, w), rand(0, h), rand(3, 10), rand(6, 20)); } });
    const brick = canvasTex(64, 64, (g) => { g.fillStyle = '#141414'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.25, 1); g.fillStyle = '#050505'; for (const [x, y] of [[32, 32], [20, 22], [44, 22], [20, 42], [44, 42], [32, 12], [32, 52], [12, 32], [52, 32]]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } });
    const grille = canvasTex(128, 128, (g) => { g.clearRect(0, 0, 128, 128); g.strokeStyle = '#2a2c30'; g.lineWidth = 2.4; for (let r = 10; r < 64; r += 7) { g.beginPath(); g.arc(64, 64, r, 0, 7); g.stroke(); } for (let k = 0; k < 8; k++) { const a = k / 8 * 6.283; g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); g.stroke(); } g.fillStyle = '#2a2c30'; g.beginPath(); g.arc(64, 64, 9, 0, 7); g.fill(); });
    const louver = canvasTex(64, 128, (g) => { g.fillStyle = '#dcdedd'; g.fillRect(0, 0, 64, 128); for (let y = 2; y < 128; y += 7) { g.fillStyle = '#5a5e62'; g.fillRect(3, y, 58, 3); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(3, y + 3, 58, 1); } });
    const casing = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#eef0ee'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.035, 1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(0,0,0,.06)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(80,90,100,.08)'; g.fillRect(0, h - 10, w, 10); });
    const plate = textTex(['LÜSE · 绿色', 'HEAT PUMP  R290', '3.5 kW · COP 4.2'], {w:256, h:110, bg:'#2a3a4a', color:'#e8f0f4', size:22});
    const label = canvasTex(64, 96, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 96); g.fillStyle = '#1d5fb0'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#fff'; g.font = 'bold 10px Arial'; g.fillText('能效 1', 14, 12); ['#00a651', '#50b848', '#bed630', '#fff200', '#fdb913', '#f37021', '#ed1c24'].forEach((c, i) => { g.fillStyle = c; g.fillRect(6, 22 + i * 10, 20 + i * 5, 8); }); g.fillStyle = '#111'; g.beginPath(); g.moveTo(58, 22); g.lineTo(48, 26); g.lineTo(58, 30); g.fill(); });
    const pad = canvasTex(64, 64, (g) => { g.fillStyle = '#a8a69e'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.2, 1); });
    SMAT = {iron:stdMat({map:iron, roughness:0.85, metalness:0.35}), iron2:toon(0x1e1c1a, {roughness:0.6, metalness:0.5}), flue:stdMat({map:flue, roughness:0.75, metalness:0.4}), steel:toon(0xb8bcc0, {metalness:0.8, roughness:0.28}),
      glow:stdMat({color:0x2a1008, emissive:0xff5a14, emissiveIntensity:1.1}), brick:stdMat({map:brick, roughness:1}), coal:toon(0x111111, {roughness:0.9}), bucket:toon(0x3a4a5a, {metalness:0.5, roughness:0.5}),
      soot:new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.32, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-2}),
      pad:stdMat({map:pad, roughness:1}), rubber:toon(0x1a1a1a, {roughness:0.9}), dkgrey:toon(0x3a3e42, {metalness:0.4, roughness:0.5}), casing:stdMat({map:casing, roughness:0.35, metalness:0.15}), casing2:toon(0xd8dcdc, {roughness:0.3, metalness:0.2}),
      dark:toon(0x16181a, {roughness:0.8}), blade:toon(0x2c3034, {roughness:0.4, metalness:0.3}), grille:stdMat({map:grille, transparent:true, alphaTest:0.4, side:THREE.DoubleSide, roughness:0.5, metalness:0.4}),
      louver:stdMat({map:louver, roughness:0.4}), plate:stdMat({map:plate, roughness:0.4, metalness:0.3}), label:stdMat({map:label, roughness:0.6}), foam:toon(0x151515, {roughness:0.95}), copper:toon(0xc87a48, {metalness:0.8, roughness:0.3})};
    return SMAT; }
  function siheyuan(cx, cz, face, withStove) { // courtyard house: grey brick walls, red gate with lanterns, coal stove in the yard
    const W = 18, D = 16, wallH = 3.4;
    const bm = brick();
    for (const [x, z, w, d] of [[0, -D / 2, W, 0.6], [-W / 2, 0, 0.6, D], [W / 2, 0, 0.6, D]]) { boxAt(w, wallH, d, cx + x, wallH / 2, cz + z * face, bm, {collide:true}); CNP.wallCap(cx + x, cz + z * face, w, d, wallH); }
    for (const s of [-1, 1]) { boxAt(W / 2 - 1.6, wallH, 0.6, cx + s * (W / 4 + 0.8), wallH / 2, cz + D / 2 * face, bm, {collide:true}); CNP.wallCap(cx + s * (W / 4 + 0.8), cz + D / 2 * face, W / 2 - 1.6, 0.6, wallH); }
    // red gate + lanterns
    { // gate: a frame of red posts and lintel, a stone threshold and two drum stones, and two lacquered leaves with gold studs and ring knockers hung on hinges — some gates stand open, some ajar, the others open as the heroine walks up to them
      const gz = cz + D / 2 * face, red = toon(0x8a1a14, {roughness:0.55}), gold = toon(0xd8a840, {metalness:0.75, roughness:0.3}), stone = toon(0xa8a49c, {roughness:0.9});
      for (const sx of [-1, 1]) { mesh(CG.box, red, scene, cx + sx * 1.68, 1.6, gz).scale.set(0.22, 3.2, 0.5); const dr = mesh(CG.cyl, stone, scene, cx + sx * 1.95, 0.42, gz + face * 0.45); dr.scale.set(0.34, 0.12, 0.34); dr.rotation.x = Math.PI / 2; mesh(CG.box, stone, scene, cx + sx * 1.95, 0.18, gz + face * 0.4).scale.set(0.5, 0.36, 0.6); }
      mesh(CG.box, red, scene, cx, 3.05, gz).scale.set(3.6, 0.32, 0.5); mesh(CG.box, stone, scene, cx, 0.08, gz).scale.set(3.4, 0.16, 0.55);
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.42), stdMat({map:textTex('福 · 安', {w:192, h:58, bg:'#1a1a1a', color:'#e8c050', size:34})})); pl.position.set(cx, 3.05, gz + face * 0.26); if (face < 0) pl.rotation.y = Math.PI; scene.add(pl);
      const leafT = GATE || (GATE = canvasTex(128, 256, (g) => { g.fillStyle = '#b4241a'; g.fillRect(0, 0, 128, 256); noiseOverlay(g, 128, 256, 0.08, 2); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 6, 256); g.fillRect(122, 0, 6, 256); g.fillRect(0, 0, 128, 6); g.fillRect(0, 250, 128, 6); for (let r = 0; r < 7; r++) for (let c = 0; c < 4; c++) { const x = 20 + c * 29, y = 28 + r * 30; const gr = g.createRadialGradient(x - 2, y - 2, 1, x, y, 7); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#d8a840'); gr.addColorStop(1, '#7a5a18'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 6.5, 0, 7); g.fill(); } }));
      const lm = stdMat({map:leafT, roughness:0.45}), base = 0;   // every gate is shut until the heroine walks up to it
      const leaves = [-1, 1].map(sx => { const hinge = new THREE.Group(); hinge.position.set(cx + sx * 1.56, 0, gz); scene.add(hinge); const lf = mesh(CG.box, lm, hinge, -sx * 0.77, 1.5, 0); lf.scale.set(1.54, 2.86, 0.09);
        const kn = mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 14), gold, hinge, -sx * 1.32, 1.4, face * 0.07); const bs = mesh(CG.cyl, gold, hinge, -sx * 1.32, 1.5, face * 0.05); bs.scale.set(0.06, 0.03, 0.06); bs.rotation.x = Math.PI / 2; return {hinge, sx}; });
      const box = {x0:cx - 1.56, x1:cx + 1.56, z0:gz - 0.12, z1:gz + 0.12, h:3}; E.boxes.push(box); gates.push({x:cx, z:gz, face, leaves, base:[base, base], a:[0, 0], open:0, box, hall:[]}); }
    tileRoof(cx, cz + D / 2 * face, 4.2, 1.6, 3.2);
    { const za = cz - (D / 2 - 5.95) * face, zb = cz + D / 2 * face; YARDS.push({x0:cx - W / 2 + 0.3, x1:cx + W / 2 - 0.3, z0:Math.min(za, zb), z1:Math.max(za, zb), cap:9}); }
    for (const s of [-1, 1]) lantern(cx + s * 1.9, 2.75, cz + (D / 2 + 0.5) * face, 0.55);
    // main hall at the back + side rooms
    boxAt(W - 3, 3.0, 5, cx, 1.5, cz - (D / 2 - 3.4) * face, surf('stucco', 2, 1, {color:0xb8b4ac}), {collide:true});
    tileRoof(cx, cz - (D / 2 - 3.4) * face, W - 3, 5.6, 3.0);
    { const hz = cz - (D / 2 - 5.95) * face, lat = HALL || (HALL = canvasTex(128, 128, (g) => { g.fillStyle = '#efe4c8'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#8a2216'; g.lineWidth = 5; g.strokeRect(3, 3, 122, 122); g.lineWidth = 3; for (let k = 16; k < 128; k += 16) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k, 128); g.stroke(); g.beginPath(); g.moveTo(0, k); g.lineTo(128, k); g.stroke(); } g.strokeStyle = 'rgba(138,34,22,.7)'; g.lineWidth = 2; for (let k = 0; k < 128; k += 32) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 32, 32); g.stroke(); } })), lm = stdMat({map:lat, roughness:0.8, emissive:0x302010, emissiveIntensity:0.25}), fr = toon(0x8a2216, {roughness:0.55});
      for (let k = -2; k <= 2; k++) { const x = cx + k * 3; mesh(CG.box, fr, scene, x, 1.5, hz).scale.set(2.2, 2.4, 0.14);
        if (k) { const w = mesh(CG.box, lm, scene, x, 1.75, hz + face * 0.04); w.scale.set(1.8, 1.5, 0.1); mesh(CG.box, fr, scene, x, 0.55, hz + face * 0.05).scale.set(1.9, 0.7, 0.1); }
        else { mesh(CG.box, toon(0x140c08), scene, x, 1.2, hz + face * 0.02).scale.set(1.7, 2.1, 0.08); for (const sx of [-1, 1]) { const h2 = new THREE.Group(); h2.position.set(x + sx * 0.85, 0, hz + face * 0.06); scene.add(h2); const d2 = mesh(CG.box, lm, h2, -sx * 0.42, 1.2, 0); d2.scale.set(0.84, 2.1, 0.06); h2.rotation.y = 0; gates[gates.length - 1].hall.push({h:h2, sx, x, z:hz}); } } }
      for (let k = -2.5; k <= 2.5; k++) mesh(CG.cyl, fr, scene, cx + k * 3, 1.5, hz + face * 0.35).scale.set(0.14, 3.0, 0.14); }
    { const tg = VEG.tree({h:7.4, r:2.7, tr:0.25, mat:VEG.bloom(0xe8c84a), mat2:VEG.bloom(0xd8b03a), sprigColor:0xd8c860, sprigs:14}); tg.position.set(cx + 4, 0, cz); treePit(tg, 1.8); bake(tg); } E.circle(cx + 4, cz, 0.35);
    if (withStove) {
      const sx = cx - 4.5, sz = cz - (D / 2 - 7.2) * face;
      const g = new THREE.Group(); g.position.set(sx, 0, sz); g.rotation.y = face > 0 ? 0 : Math.PI; scene.add(g);
      const SM = stoveMats(), old = new THREE.Group(); g.add(old);
      // old coal stove: a cast-iron honeycomb-briquette stove on three legs, ash door with a grate, a kettle on the hob, a flue pipe with an elbow and a rain cap, briquettes stacked beside it, a coal bucket and tongs
      const body = mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.95, 22), SM.iron, old, 0, 0.62, 0);
      for (const y of [0.18, 1.08]) mesh(new THREE.TorusGeometry(0.45, 0.035, 6, 22), SM.iron2, old, 0, y, 0).rotation.x = Math.PI / 2;
      for (let k = 0; k < 3; k++) { const a = k / 3 * Math.PI * 2 + 0.5; const l = mesh(CG.box, SM.iron2, old, Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36); l.scale.set(0.07, 0.16, 0.07); }
      mesh(CG.cyl, SM.iron2, old, 0, 1.13, 0).scale.set(0.47, 0.06, 0.47); const hob = mesh(CG.cyl, SM.glow, old, 0, 1.165, 0); hob.scale.set(0.16, 0.012, 0.16);
      const door = mesh(CG.box, SM.iron2, old, 0, 0.36, 0.44); door.scale.set(0.3, 0.22, 0.04); mesh(CG.box, SM.glow, old, 0, 0.36, 0.461).scale.set(0.22, 0.13, 0.01); for (let k = -2; k <= 2; k++) mesh(CG.box, SM.iron, old, k * 0.045, 0.36, 0.468).scale.set(0.012, 0.14, 0.01);
      mesh(CG.cyl, SM.steel, old, 0.05, 1.3, 0).scale.set(0.17, 0.24, 0.17); mesh(CG.sph, SM.steel, old, 0.05, 1.42, 0).scale.set(0.17, 0.08, 0.17); const sp = mesh(CG.cyl, SM.steel, old, 0.24, 1.32, 0); sp.scale.set(0.025, 0.2, 0.025); sp.rotation.z = -0.9; const hd = mesh(new THREE.TorusGeometry(0.11, 0.012, 5, 12, Math.PI), SM.iron, old, 0.05, 1.5, 0); hd.rotation.y = Math.PI / 2;
      const pipe = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.5, 12), SM.flue, old, -0.2, 1.4, -0.22); const elb = mesh(CG.sph, SM.flue, old, -0.2, 1.66, -0.22); elb.scale.setScalar(0.08);
      const up = mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.9, 12), SM.flue, old, -0.2, 2.6, -0.22); for (const y of [2.0, 2.9]) mesh(new THREE.TorusGeometry(0.08, 0.012, 5, 12), SM.iron2, old, -0.2, y, -0.22).rotation.x = Math.PI / 2;
      const cap = mesh(CG.cone, SM.iron2, old, -0.2, 3.66, -0.22); cap.scale.set(0.2, 0.12, 0.2); for (const e of [-1, 1]) mesh(CG.box, SM.iron2, old, -0.2 + e * 0.07, 3.6, -0.22).scale.set(0.01, 0.12, 0.01);
      const coal = [];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) { if (r > 1 && k > 2 - r + 1) continue; const b = mesh(CG.cyl, SM.brick, old, 0.82 + (k % 2) * 0.27, 0.06 + r * 0.115, -0.15 + (k >> 1) * 0.27); b.scale.set(0.12, 0.11, 0.12); coal.push(b); }
      const bk = mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.32, 14, 1, true), SM.bucket, old, -0.75, 0.16, 0.2); bk.material.side = THREE.DoubleSide; mesh(CG.cyl, SM.coal, old, -0.75, 0.27, 0.2).scale.set(0.155, 0.04, 0.155); const bh = mesh(new THREE.TorusGeometry(0.16, 0.008, 4, 12, Math.PI), SM.iron, old, -0.75, 0.32, 0.2); bh.rotation.y = 0.4;
      const tg = mesh(CG.box, SM.iron, old, -0.62, 0.5, 0.36); tg.scale.set(0.02, 0.9, 0.02); tg.rotation.z = 0.2;
      const soot = new THREE.Mesh(new THREE.CircleGeometry(0.8, 18), SM.soot); soot.rotation.x = -Math.PI / 2; soot.position.set(0.1, 0.012, 0); old.add(soot);
      // new air-source heat pump: rounded casing on rubber feet on a concrete pad, a fan behind a round grille, louvred side, insulated copper pipes into the wall, a rating plate and an energy label
      const pump = new THREE.Group(); pump.visible = false; g.add(pump);
      mesh(CG.box, SM.pad, pump, 0, 0.06, 0).scale.set(1.35, 0.12, 0.7);
      for (const e of [-0.42, 0.42]) { mesh(CG.box, SM.rubber, pump, e, 0.15, 0).scale.set(0.12, 0.06, 0.48); mesh(CG.box, SM.dkgrey, pump, e, 0.19, 0).scale.set(0.08, 0.04, 0.5); }
      const W = 1.1, Hh = 0.86, Dd = 0.42, y0 = 0.21;
      mesh(CG.box, SM.casing, pump, 0, y0 + Hh / 2, 0).scale.set(W, Hh, Dd); for (const [yy, ss] of [[y0 + Hh, 1], [y0, 1]]) { const ed = mesh(CG.box, SM.casing2, pump, 0, yy, 0); ed.scale.set(W + 0.02, 0.03, Dd + 0.02); }
      mesh(CG.box, SM.casing2, pump, 0, y0 + Hh + 0.02, 0).scale.set(W - 0.06, 0.02, Dd - 0.06);
      const fx = -0.14, fy = y0 + Hh / 2 + 0.02, fr = 0.31; const ring = mesh(new THREE.TorusGeometry(fr, 0.025, 8, 28), SM.casing2, pump, fx, fy, Dd / 2 + 0.01);
      mesh(new THREE.CircleGeometry(fr, 28), SM.dark, pump, fx, fy, Dd / 2 - 0.08);
      const fan = new THREE.Group(); fan.position.set(fx, fy, Dd / 2 - 0.05); pump.add(fan); mesh(CG.cyl, SM.dkgrey, fan, 0, 0, 0).scale.set(0.07, 0.06, 0.07); fan.children[0].rotation.x = Math.PI / 2;
      for (let k = 0; k < 3; k++) { const bl = new THREE.Group(); bl.rotation.z = k * Math.PI * 2 / 3; fan.add(bl); const b = mesh(CG.box, SM.blade, bl, 0, 0.15, 0); b.scale.set(0.13, 0.22, 0.012); b.rotation.y = 0.35; }
      const gr = new THREE.Mesh(new THREE.CircleGeometry(fr, 28), SM.grille); gr.position.set(fx, fy, Dd / 2 + 0.012); pump.add(gr);
      const lv = new THREE.Mesh(new THREE.PlaneGeometry(0.32, Hh - 0.12), SM.louver); lv.position.set(0.37, y0 + Hh / 2, Dd / 2 + 0.003); pump.add(lv);
      for (const e of [-1, 1]) { const sl = new THREE.Mesh(new THREE.PlaneGeometry(Dd - 0.06, Hh - 0.16), SM.louver); sl.position.set(e * (W / 2 + 0.003), y0 + Hh / 2, 0); sl.rotation.y = e * Math.PI / 2; pump.add(sl); }
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.13), SM.plate); plate.position.set(0.37, y0 + Hh - 0.1, Dd / 2 + 0.006); pump.add(plate);
      const lab = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.18), SM.label); lab.position.set(0.44, y0 + 0.2, Dd / 2 + 0.006); pump.add(lab);
      const bar = mesh(CG.box, SM.casing2, pump, fx, fy, Dd / 2 + 0.02); bar.scale.set(0.02, fr * 2 - 0.04, 0.012);
      for (const [yy, rr, m] of [[0.58, 0.032, SM.foam], [0.42, 0.024, SM.foam]]) { const p1 = mesh(CG.cyl, m, pump, W / 2 + 0.06, yy + 0.2, -0.05); p1.scale.set(rr, 0.42, rr); const p2 = mesh(CG.cyl, m, pump, W / 2 + 0.06, yy + 0.41, -0.32); p2.scale.set(rr, 0.55, rr); p2.rotation.x = Math.PI / 2; mesh(CG.cyl, SM.copper, pump, W / 2 + 0.06, yy + 0.41, -0.6).scale.set(rr * 0.6, 0.06, rr * 0.6); }
      const cond = mesh(CG.cyl, SM.dkgrey, pump, -W / 2 + 0.1, 0.17, Dd / 2 - 0.05); cond.scale.set(0.015, 0.1, 0.015);
      const smokeT = smokeTex; const smoke = []; for (let i = 0; i < 5; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:EFX.smokeTex(i), rotation:rand(-0.6, 0.6), depthWrite:false, transparent:true, color:0x403c38})); g.add(s); smoke.push({s, t:i / 5}); }
      E.circle(sx, sz, 0.75, 1.2);
      stoves.push({x:sx, z:sz, g, old, coal, pump, smoke, fan, done:false, p:0, pipeTop:new THREE.Vector3(-0.2, 3.7, -0.22)});
    }
  }
  // ------------------------------------------------------------------ factories: six works in the old town, each with one problem the drone must find (smoke from a chimney, a pipe into the water, waste hidden in the back yard) and a director to convince
  const FT = [ // slot, kind of problem, sign, smoke colour / stain colour
    {cx:-50, cz:-50, kind:'pipe', sign:'合信化工', stain:0x9aa83a},
    {cx:6, cz:-50, kind:'smoke', sign:'金龙钢铁', smoke:0x3a322c},
    {cx:-22, cz:-18, kind:'smoke', sign:'石林水泥', smoke:0x8a8070},
    {cx:-22, cz:18, kind:'waste', sign:'白云纸业'},
    {cx:-50, cz:50, kind:'waste', sign:'星河电子'},
    {cx:6, cz:50, kind:'pipe', sign:'彩虹印染', stain:0x8a2a9a}];
  const hp = () => E.player.vehicle ? E.player.vehicle.pos : E.player.pos; // where the heroine is, on foot or on the bike
  let FM = null;
  function factoryMats() { if (FM) return FM;
    const T2 = (w, h, f) => { const t = canvasTex(w, h, f); t.anisotropy = 4; return t; };
    // corrugated steel: ribs, panel seams, rust running down from the fixings, grime near the ground
    const sid = (c, rust) => T2(256, 128, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 10) { const gr = g.createLinearGradient(x, 0, x + 10, 0); gr.addColorStop(0, 'rgba(0,0,0,.28)'); gr.addColorStop(0.35, 'rgba(255,255,255,.18)'); gr.addColorStop(0.6, 'rgba(255,255,255,.05)'); gr.addColorStop(1, 'rgba(0,0,0,.3)'); g.fillStyle = gr; g.fillRect(x, 0, 10, h); }
      g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(0, 63, w, 2); for (let x = 5; x < w; x += 20) for (const y of [4, 60, 68, 124]) { g.fillStyle = 'rgba(40,40,40,.6)'; g.fillRect(x, y, 2, 2); if (Math.random() < rust) { const gr = g.createLinearGradient(0, y, 0, y + 40); gr.addColorStop(0, 'rgba(140,70,30,.55)'); gr.addColorStop(1, 'rgba(140,70,30,0)'); g.fillStyle = gr; g.fillRect(x - 1, y, 4, rand(14, 44)); } }
      noiseOverlay(g, w, h, 0.07, 1); const gr = g.createLinearGradient(0, h * 0.7, 0, h); gr.addColorStop(0, 'rgba(60,50,40,0)'); gr.addColorStop(1, 'rgba(60,50,40,.45)'); g.fillStyle = gr; g.fillRect(0, h * 0.7, w, h * 0.3); });
    const roofT = T2(256, 256, (g, w, h) => { g.fillStyle = '#5e646a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,.1)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 12, 0, 2, h); } g.fillStyle = 'rgba(200,220,230,.55)'; for (const x of [40, 120, 200]) g.fillRect(x, 0, 14, h); noiseOverlay(g, w, h, 0.08, 2); for (let i = 0; i < 20; i++) { g.fillStyle = 'rgba(30,25,20,.12)'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(8, 30), rand(4, 14), 0, 0, 7); g.fill(); } });
    const panel = T2(128, 128, (g) => { const gr = g.createLinearGradient(0, 0, 128, 128); gr.addColorStop(0, '#24406e'); gr.addColorStop(1, '#13223e'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(170,190,220,.55)'; g.lineWidth = 1; for (let i = 0; i <= 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 128); g.stroke(); } for (let i = 0; i <= 128; i += 21) { g.beginPath(); g.moveTo(0, i); g.lineTo(128, i); g.stroke(); } g.strokeStyle = '#c8ccd0'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 124); const s = g.createLinearGradient(0, 0, 128, 60); s.addColorStop(0, 'rgba(255,255,255,.28)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 128); });
    // chimney: concrete shaft with formwork lines and rain streaks, red and white bands at the top, soot at the lip
    const chim = T2(64, 512, (g, w, h) => { g.fillStyle = '#b8b2a8'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) { g.fillStyle = 'rgba(0,0,0,.07)'; g.fillRect(0, y, w, 1); } for (let i = 0; i < 26; i++) { const x = rand(0, w), gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(60,55,50,.25)'); gr.addColorStop(1, 'rgba(60,55,50,0)'); g.fillStyle = gr; g.fillRect(x, rand(0, h * 0.4), rand(1, 3), rand(60, 260)); }
      for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#ece8e0' : '#b8302a'; g.fillRect(0, 6 + k * 20, w, 20); } noiseOverlay(g, w, h, 0.1, 1); const s = g.createLinearGradient(0, 0, 0, 40); s.addColorStop(0, 'rgba(20,18,16,.9)'); s.addColorStop(1, 'rgba(20,18,16,0)'); g.fillStyle = s; g.fillRect(0, 0, w, 40); const b = g.createLinearGradient(0, h - 60, 0, h); b.addColorStop(0, 'rgba(70,60,50,0)'); b.addColorStop(1, 'rgba(70,60,50,.35)'); g.fillStyle = b; g.fillRect(0, h - 60, w, 60); });
    chim.wrapS = THREE.RepeatWrapping;
    // rusty steel: flaking orange-brown with darker pits, a flange line every half
    const rustT = T2(128, 64, (g, w, h) => { g.fillStyle = '#7a4a30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 160; i++) { g.fillStyle = pick(['rgba(150,80,35,.5)', 'rgba(90,50,30,.5)', 'rgba(60,40,30,.45)', 'rgba(170,110,60,.35)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(1, 7), rand(1, 4), rand(0, 3), 0, 7); g.fill(); } g.fillStyle = 'rgba(30,20,15,.6)'; g.fillRect(62, 0, 4, h); for (let y = 4; y < h; y += 10) { g.fillStyle = '#3a2a20'; g.fillRect(58, y, 3, 3); g.fillRect(67, y, 3, 3); } noiseOverlay(g, w, h, 0.1, 1); });
    // oil drum: ribbed steel, rust, a hazard label
    const drumT = (c) => T2(128, 64, (g, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); for (const y of [14, 32, 50]) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y + 2, w, 1); } for (let i = 0; i < 30; i++) { g.fillStyle = pick(['rgba(130,70,30,.5)', 'rgba(90,55,35,.45)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(2, 8), rand(1, 5), 0, 0, 7); g.fill(); }
      g.save(); g.translate(40, 30); g.rotate(Math.PI / 4); g.fillStyle = '#f2a020'; g.fillRect(-9, -9, 18, 18); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.strokeRect(-8, -8, 16, 16); g.restore(); g.fillStyle = '#111'; g.fillRect(39, 24, 2, 8); g.fillRect(39, 34, 2, 2); noiseOverlay(g, w, h, 0.08, 1); });
    const rubble = T2(128, 128, (g, w, h) => { g.fillStyle = '#5a524a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = pick(['#6e665c', '#3e3832', '#7a6a58', '#4a5058', '#8a8478', '#2e2a26', '#6a4a3a']); g.beginPath(); g.moveTo(rand(0, w), rand(0, h)); for (let k = 0; k < 4; k++) g.lineTo(rand(0, w), rand(0, h)); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1; } for (let i = 0; i < 40; i++) { g.fillStyle = pick(['#c8c0b0', '#2a5a9a', '#b83a2a', '#d8c070']); g.fillRect(rand(0, w), rand(0, h), rand(2, 6), rand(1, 3)); } noiseOverlay(g, w, h, 0.12, 1); });
    const card = T2(128, 64, (g, w, h) => { g.fillStyle = '#b48a58'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 3) { g.fillStyle = 'rgba(80,50,20,.08)'; g.fillRect(x, 0, 1, h); } g.fillStyle = 'rgba(220,200,160,.75)'; g.fillRect(0, 28, w, 8); g.fillStyle = 'rgba(60,40,20,.5)'; g.fillRect(14, 8, 30, 3); g.fillRect(14, 14, 20, 3); g.strokeStyle = 'rgba(60,40,20,.45)'; g.lineWidth = 2; g.strokeRect(80, 42, 30, 16); noiseOverlay(g, w, h, 0.08, 1); });
    const office = T2(256, 256, (g, w, h) => { g.fillStyle = '#d6d0c2'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { const x = 16 + c * 80, y = 22 + r * 128; g.fillStyle = '#8a8478'; g.fillRect(x - 3, y - 3, 70, 76); g.fillStyle = '#2c3a48'; g.fillRect(x, y, 64, 70); const gr = g.createLinearGradient(x, y, x + 64, y + 70); gr.addColorStop(0, 'rgba(170,200,225,.55)'); gr.addColorStop(1, 'rgba(60,80,100,.2)'); g.fillStyle = gr; g.fillRect(x + 2, y + 2, 60, 66); g.fillStyle = '#d6d0c2'; g.fillRect(x + 31, y, 2, 70); g.fillRect(x, y + 34, 64, 2); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x - 4, y + 72, 72, 4); } g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, 124, w, 4); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0.85, 'rgba(60,50,40,0)'); gr.addColorStop(1, 'rgba(60,50,40,.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    const roller = T2(128, 128, (g, w, h) => { g.fillStyle = '#8a9098'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 1); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y + 1, w, 1); } g.fillStyle = 'rgba(60,50,40,.35)'; g.fillRect(0, h - 14, w, 14); noiseOverlay(g, w, h, 0.06, 1); g.fillStyle = '#e8c020'; g.fillRect(0, h - 6, w, 3); });
    const epoxy = T2(256, 256, (g, w, h) => { g.fillStyle = '#7a9a8a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); g.fillStyle = '#f2c81a'; g.fillRect(0, 40, w, 6); g.fillRect(0, 210, w, 6); for (let x = 0; x < w; x += 24) { g.fillStyle = '#1a1a1a'; g.fillRect(x, 40, 12, 6); } g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, w, 30); });
    const screen = T2(128, 64, (g) => { g.fillStyle = '#06202a'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#30e0a0'; g.lineWidth = 2; g.beginPath(); for (let x = 0; x < 120; x += 6) g.lineTo(4 + x, 40 - Math.sin(x / 12) * 10 - x / 10); g.stroke(); g.fillStyle = '#58c8ff'; for (let i = 0; i < 5; i++) g.fillRect(8 + i * 22, 50, 14, 8 - i); g.fillStyle = '#9affd0'; g.font = 'bold 10px Arial'; g.fillText('CO₂ ↓  kWh ↓', 6, 12); });
    // sticker on the front of a sorting bin: white field, the sign of what goes in, its name and the three chasing arrows
    const binT = (c, ico, nm) => canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.fillStyle = '#f8f8f4'; g.beginPath(); g.moveTo(26, 6); g.arcTo(250, 6, 250, 250, 22); g.arcTo(250, 250, 6, 250, 22); g.arcTo(6, 250, 6, 6, 22); g.arcTo(6, 6, 250, 6, 22); g.fill(); g.lineWidth = 6; g.strokeStyle = c; g.stroke(); g.fillStyle = c; g.beginPath(); g.arc(128, 100, 72, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 7; for (let k = 0; k < 3; k++) { const a = k * 2.094 - 0.5; g.beginPath(); g.arc(128, 100, 58, a, a + 1.55); g.stroke(); const e = a + 1.62, x = 128 + Math.cos(e) * 58, y = 100 + Math.sin(e) * 58; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x - Math.sin(e) * 15, y + Math.cos(e) * 15); g.lineTo(x + Math.cos(e) * 13, y + Math.sin(e) * 13); g.lineTo(x - Math.cos(e) * 13, y - Math.sin(e) * 13); g.fill(); } g.fillStyle = '#fff'; g.font = '900 62px "Noto Sans SC","Noto Sans CJK SC",Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ico, 128, 103); g.fillStyle = c; g.font = '900 44px "Noto Sans SC","Noto Sans CJK SC",Arial'; g.fillText(nm, 128, 212); });
    FM = {sid:[sid('#9aa4ac', 0.3), sid('#5a7a9a', 0.25), sid('#a89a7a', 0.35)].map(t => stdMat({map:t, roughness:0.55, metalness:0.35})), roof:stdMat({map:roofT, roughness:0.5, metalness:0.4}), panel:stdMat({map:panel, roughness:0.18, metalness:0.6}), frame:toon(0xc8ccd0, {metalness:0.7, roughness:0.3}),
      chim:stdMat({map:chim, roughness:0.85}), conc:stdMat({map:T2(64, 64, (g) => { g.fillStyle = '#b4b0a8'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.12, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 31, 64, 1); g.fillRect(31, 0, 1, 64); }), roughness:0.9}), pipe:toon(0x6a6e72, {metalness:0.6, roughness:0.4}), rust:stdMat({map:rustT, roughness:0.8, metalness:0.35}),
      drum:[0x2a5a9a, 0x8a2a1a, 0xc8a020].map(c => stdMat({map:drumT('#' + c.toString(16).padStart(6, '0')), roughness:0.55, metalness:0.4})), debris:stdMat({map:rubble, roughness:1}), tyre:toon(0x1a1a1a, {roughness:0.9}), white:toon(0xeef0f0, {roughness:0.35, metalness:0.2}), green:toon(0x2f8a4a), steel:toon(0xb8bcc0, {metalness:0.8, roughness:0.3}), orange:toon(0xe8782a, {roughness:0.45}),
      office:stdMat({map:office, roughness:0.85}), roller:stdMat({map:roller, roughness:0.5, metalness:0.45}), epoxy:stdMat({map:epoxy, roughness:0.35}), screen:stdMat({map:screen, emissive:0xffffff, emissiveMap:screen, emissiveIntensity:0.9}), led:new THREE.MeshBasicMaterial({color:0xf4fbff}),
      bins:[['#1d5fb0', '纸', '纸类'], ['#e8b020', '塑', '塑料'], ['#7a8088', '金', '金属'], ['#2f8a3a', '厨', '厨余垃圾']].map(([c, i, n]) => Object.assign(stdMat({map:binT(c, i, n), roughness:0.5, alphaTest:0.5}), {userData:{c:parseInt(c.slice(1), 16)}})), box:stdMat({map:card, roughness:0.9}), bag:toon(0x1e1e22, {roughness:0.35, metalness:0.1}), bottle:stdMat({color:0x8ac8e8, roughness:0.1, transparent:true, opacity:0.75}), can:toon(0xc8ccd0, {metalness:0.8, roughness:0.3}), canR:toon(0xc8302a, {metalness:0.6, roughness:0.35})};
    return FM; }
  function factory(F, idx) {
    const {cx, cz} = F, face = cz < 0 ? 1 : -1, W = 18, D = 16, wallH = 3.4, M2 = factoryMats(), bm = brick(), Z = (lz) => cz + lz * face;
    const st = new THREE.Group(); scene.add(st); // static parts, baked
    for (const [x, z, w, d] of [[0, -D / 2, W, 0.6], [-W / 2, 0, 0.6, D], [W / 2, 0, 0.6, D]]) { boxAt(w, wallH, d, cx + x, wallH / 2, cz + z * face, bm, {collide:true, parent:st}); CNP.wallCap(cx + x, cz + z * face, w, d, wallH); }
    for (const s of [-1, 1]) { boxAt(W / 2 - 2, wallH, 0.6, cx + s * (W / 4 + 1), wallH / 2, Z(D / 2), bm, {collide:true, parent:st}); CNP.wallCap(cx + s * (W / 4 + 1), Z(D / 2), W / 2 - 2, 0.6, wallH); }
    for (const s of [-1, 1]) boxAt(0.5, 4.2, 0.7, cx + s * 2.1, 2.1, Z(D / 2), M2.conc, {parent:st});
    { const sg = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), stdMat({map:textTex(F.sign, {w:320, h:80, bg:'#1a2a4a', color:'#f0e0a0', size:46}), roughness:0.5})); sg.position.set(cx - 5.5, 2.6, Z(D / 2 + 0.31)); if (face < 0) sg.rotation.y = Math.PI; st.add(sg); }
    // workshop hall across the middle of the yard: steel walls round a real interior, a roller door towards the gate
    const HW = W - 2.4, HD = 6.5, HH = 6.5, hz = -0.75, fz = hz + HD / 2, bz = hz - HD / 2, dx0 = cx - 0.5, dx1 = cx + 4.5, DH = 4.4, sm = M2.sid[idx % 3];
    boxAt(HW, HH, 0.25, cx, HH / 2, Z(bz), sm, {collide:true, parent:st});
    for (const s of [-1, 1]) boxAt(0.25, HH, HD, cx + s * HW / 2, HH / 2, Z(hz), sm, {collide:true, parent:st});
    boxAt(dx0 - (cx - HW / 2), HH, 0.25, (cx - HW / 2 + dx0) / 2, HH / 2, Z(fz), sm, {collide:true, parent:st});
    boxAt(cx + HW / 2 - dx1, HH, 0.25, (dx1 + cx + HW / 2) / 2, HH / 2, Z(fz), sm, {collide:true, parent:st});
    boxAt(dx1 - dx0, HH - DH, 0.25, (dx0 + dx1) / 2, DH + (HH - DH) / 2, Z(fz), sm, {parent:st});
    boxAt(HW + 0.6, 0.35, HD + 0.6, cx, HH + 0.15, Z(hz), M2.roof, {parent:st});
    { const fl = new THREE.Mesh(new THREE.PlaneGeometry(HW - 0.3, HD - 0.3), M2.epoxy); fl.rotation.x = -Math.PI / 2; fl.position.set(cx, 0.02, Z(hz)); st.add(fl); }
    mesh(CG.box, M2.steel, st, (dx0 + dx1) / 2, DH + 0.35, Z(fz + 0.35)).scale.set(dx1 - dx0 + 0.3, 0.6, 0.45); // roller drum housing
    // two-storey office by the gate; the director waits at its door
    boxAt(5, 6, 3.6, cx - 5.9, 3, Z(5), M2.office, {collide:true, parent:st}); boxAt(5.4, 0.3, 4, cx - 5.9, 6.15, Z(5), M2.roof, {parent:st});
    { const dr = mesh(CG.box, toon(0x3a2a1a), st, cx - 3.38, 1.1, Z(5)); dr.scale.set(0.06, 2.2, 1.1); mesh(CG.box, M2.steel, st, cx - 3.2, 2.4, Z(5)).scale.set(0.5, 0.08, 1.5); }
    bake(st);
    { const za = cz - D / 2 * face, zb = cz + D / 2 * face; YARDS.push({x0:cx - W / 2 + 0.3, x1:cx + W / 2 - 0.3, z0:Math.min(za, zb), z1:Math.max(za, zb), cap:9});
      const ha = Z(bz), hb = Z(fz); YARDS.push({x0:cx - HW / 2 + 0.15, x1:cx + HW / 2 - 0.15, z0:Math.min(ha, hb) + 0.15, z1:Math.max(ha, hb) - 0.15, cap:HH - 0.7, hall:true}); }
    const f = {i:idx, kind:F.kind, x:cx, z:cz, face, detected:false, cover:null, hold:0, done:false, up:-1, cool:0, photo:false, smoke:[], g:{}, doorT:0};
    // the roller door (rises when the factory is upgraded) and its collision box
    { const rd = new THREE.Mesh(new THREE.BoxGeometry(dx1 - dx0, DH, 0.08), M2.roller); rd.position.set((dx0 + dx1) / 2, DH / 2, Z(fz + 0.12)); scene.add(rd); f.door = rd; f.doorH = DH; f.doorBox = {x0:Math.min(dx0, dx1), x1:Math.max(dx0, dx1), z0:Z(fz) - 0.3, z1:Z(fz) + 0.3, h:DH}; if (f.doorBox.z0 > f.doorBox.z1) [f.doorBox.z0, f.doorBox.z1] = [f.doorBox.z1, f.doorBox.z0]; E.boxes.push(f.doorBox); }
    // the new, modern workshop inside (only seen once the door goes up): white machine lines with screens, an orange robot arm, a conveyor with parcels, LED panels under the roof
    { const g = new THREE.Group(); g.visible = false; scene.add(g); f.g.inside = g;
      for (const k of [-1, 1]) { const mx = cx + k * 4.5; mesh(CG.box, M2.white, g, mx, 0.9, Z(hz - 1.2)).scale.set(3.2, 1.8, 1.6); mesh(CG.box, M2.green, g, mx, 1.4, Z(hz - 0.38)).scale.set(3.2, 0.12, 0.05); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), M2.screen); sc.position.set(mx + 0.9, 1.25, Z(hz - 0.38 + 0.03)); if (face < 0) sc.rotation.y = Math.PI; g.add(sc); E.circle(mx - 1, Z(hz - 1.2), 0.9); E.circle(mx + 1, Z(hz - 1.2), 0.9); }
      mesh(CG.box, toon(0x2a2e34), g, cx, 0.55, Z(hz + 0.9)).scale.set(HW - 3, 0.25, 1.0); for (let k = -3; k <= 3; k++) mesh(CG.box, M2.box, g, cx + k * 1.7, 0.85, Z(hz + 0.9)).scale.set(0.6, 0.4, 0.5);
      const arm = new THREE.Group(); arm.position.set(cx - 1.2, 0, Z(hz - 0.2)); g.add(arm); mesh(CG.cyl, M2.orange, arm, 0, 0.35, 0).scale.set(0.45, 0.7, 0.45); const a1 = mesh(CG.box, M2.orange, arm, 0.3, 1.2, 0); a1.scale.set(0.3, 1.4, 0.3); a1.rotation.z = -0.4; const a2 = mesh(CG.box, M2.orange, arm, 0.9, 1.75, 0); a2.scale.set(1.1, 0.25, 0.25); a2.rotation.z = -0.3; mesh(CG.box, toon(0x2a2e34), arm, 1.4, 1.5, 0).scale.set(0.2, 0.3, 0.2); f.arm = arm; E.circle(cx - 1.2, Z(hz - 0.2), 0.5);
      for (let k = -2; k <= 2; k++) mesh(CG.box, M2.led, g, cx + k * 3, HH - 0.25, Z(hz)).scale.set(1.6, 0.06, 0.5);
    }
    // director
    { const o = outfit('business'); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); o.hair = 0x0d0b0a; const c = makeChar(o); c.root.position.set(cx - 2.4, 0, Z(5)); c.root.lookAt(cx, 0, Z(9)); scene.add(c.root); f.dir = {c, x:cx - 2.4, z:Z(5)}; E.circle(cx - 2.4, Z(5), 0.4); f.el = E.label('', ''); }
    // solar panels on the roof (after the upgrade)
    { const g = new THREE.Group(); g.visible = false; scene.add(g); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const p = mesh(CG.box, M2.panel, g, cx - 6 + i * 3, 7.05, Z(-0.75 + (j - 0.5) * 3.2)); p.scale.set(2.8, 0.06, 1.5); p.rotation.x = 0.3 * face; for (const e of [-1, 1]) { const fr = mesh(CG.box, M2.frame, g, cx - 6 + i * 3 + e * 1.2, 6.75, Z(-0.75 + (j - 0.5) * 3.2)); fr.scale.set(0.08, 0.5, 0.08); } } f.g.panels = g; }
    let area;
    if (F.kind === 'smoke') { // a tall concrete chimney with red and white bands, a ladder and a platform in the back yard; dark smoke now, a scrubber tower and white vapour after
      const chx = cx + W / 2 - 2.5, chz = Z(-6), H = 20; const cg = new THREE.Group(); scene.add(cg);
      mesh(new THREE.CylinderGeometry(0.75, 1.05, H, 20), M2.chim, cg, chx, H / 2, chz); mesh(new THREE.TorusGeometry(0.8, 0.09, 6, 20), M2.pipe, cg, chx, H - 0.15, chz).rotation.x = Math.PI / 2;
      mesh(new THREE.TorusGeometry(1.25, 0.06, 4, 24), M2.steel, cg, chx, H * 0.72, chz).rotation.x = Math.PI / 2; mesh(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 24), M2.steel, cg, chx, H * 0.7, chz);
      for (const e of [-0.22, 0.22]) mesh(CG.box, M2.steel, cg, chx + e, H * 0.5, chz + 1.0 * face).scale.set(0.04, H * 0.92, 0.04); for (let y = 1; y < H - 1; y += 0.6) mesh(CG.box, M2.steel, cg, chx, y, chz + 1.0 * face).scale.set(0.44, 0.03, 0.03);
      const duct = mesh(CG.cyl, M2.rust, cg, chx - 2.6, 3.2, chz); duct.scale.set(0.45, 4.6, 0.45); duct.rotation.z = Math.PI / 2; bake(cg); E.circle(chx, chz, 1.15);
      const sc = new THREE.Group(); sc.visible = false; scene.add(sc); mesh(new THREE.CylinderGeometry(1.1, 1.1, 9, 18), M2.white, sc, chx - 3.2, 4.5, chz); for (const y of [3, 6]) mesh(new THREE.TorusGeometry(1.12, 0.06, 4, 18), M2.green, sc, chx - 3.2, y, chz).rotation.x = Math.PI / 2; mesh(CG.box, M2.green, sc, chx - 3.2, 9.2, chz).scale.set(1.6, 0.4, 1.6); const dp = mesh(CG.cyl, M2.steel, sc, chx - 1.6, 7.5, chz); dp.scale.set(0.25, 3.0, 0.25); dp.rotation.z = Math.PI / 2; f.g.scrub = sc;
      for (let i = 0; i < 9; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:EFX.smokeTex(Math.random() * 4 | 0), rotation:rand(-0.6, 0.6), depthWrite:false, transparent:true, color:F.smoke})); scene.add(s); f.smoke.push({s, t:i / 9}); }
      f.top = new THREE.Vector3(chx, H + 0.3, chz); f.col = new THREE.Color(F.smoke); area = {x0:chx - 5, x1:chx + 3, z0:chz - 4, z1:chz + 4, nx:3, nz:3, y:0.15};
    }
    if (F.kind === 'pipe') { // a rusty outfall through a concrete culvert into the lake / canal behind the back wall, a dark trail and a coloured stain; after: a treatment plant with two round tanks
      const wz = face > 0 ? -68 : 66, px = cx + 3, o = face > 0 ? 1 : -1;
      const pg = new THREE.Group(); scene.add(pg);
      const pp = mesh(CG.cyl, M2.rust, pg, px, 0.45, wz + o * 0.3); pp.scale.set(0.38, 1.6, 0.38); pp.rotation.x = Math.PI / 2; mesh(new THREE.TorusGeometry(0.4, 0.07, 6, 16), M2.rust, pg, px, 0.45, wz - o * 0.45);
      mesh(CG.box, M2.conc, pg, px, 0.35, wz + o * 1.0).scale.set(2.2, 0.9, 1.2); const stub = mesh(CG.cyl, M2.rust, pg, px, WD + 0.45, wz - o * 0.15); stub.scale.set(0.34, 0.7, 0.34); stub.rotation.x = Math.PI / 2; const ex = mesh(CG.cyl, M2.rust, pg, px, 1.4, Z(-D / 2) - face * 0.4); ex.scale.set(0.3, 2.8, 0.3); const bend = mesh(CG.cyl, M2.rust, pg, px, 0.35, (Z(-D / 2) - face * 0.4 + wz + o * 0.3) / 2); bend.scale.set(0.3, Math.abs(Z(-D / 2) - face * 0.4 - wz - o * 0.3), 0.3); bend.rotation.x = Math.PI / 2; bake(pg);
      const sT = canvasTex(128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); for (let i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,255,240,.7)'; g.beginPath(); g.arc(64 + rand(-40, 40), 64 + rand(-40, 40), rand(1, 4), 0, 7); g.fill(); } });
      const stain = new THREE.Mesh(new THREE.CircleGeometry(4.2, 28), new THREE.MeshBasicMaterial({map:sT, color:F.stain, transparent:true, opacity:0.85, depthWrite:false})); stain.rotation.x = -Math.PI / 2; stain.position.set(px, WD + 0.05, wz - face * 3.2); stain.scale.set(1, 1.4, 1); scene.add(stain); f.stain = stain;
      const tr = new THREE.Group(); tr.visible = false; scene.add(tr); for (const e of [-1, 1]) { mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 24), M2.white, tr, cx + e * 3.6, 0.8, Z(-6)); mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 24), M2.green, tr, cx + e * 3.6, 1.62, Z(-6)).rotation.x = Math.PI / 2; const wt = mesh(new THREE.CircleGeometry(1.4, 24), new THREE.MeshStandardMaterial({color:0x5a9ab8, roughness:0.1, metalness:0.3}), tr, cx + e * 3.6, 1.55, Z(-6)); wt.rotation.x = -Math.PI / 2; } mesh(CG.box, M2.white, tr, cx, 0.9, Z(-6)).scale.set(2, 1.8, 2); const sc2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.5), M2.screen); sc2.position.set(cx, 1.2, Z(-6) + face * 1.01); if (face < 0) sc2.rotation.y = Math.PI; tr.add(sc2); f.g.treat = tr;
      area = {x0:px - 4, x1:px + 4, z0:stain.position.z - 5, z1:stain.position.z + 5, nx:3, nz:3, y:WD + 0.08};
    }
    if (F.kind === 'waste') { // textured drums, tyres and heaps of rubble in the back yard, behind the hall and the walls: only seen from above
      const wg = new THREE.Group(); scene.add(wg);
      for (let i = 0; i < 16; i++) { const d = mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.9, 14), pick(M2.drum), wg, cx + rand(-7, 7), 0.45, Z(rand(-7.2, -4.8))); d.rotation.y = rand(0, 6); if (Math.random() < 0.3) { d.rotation.z = Math.PI / 2; d.position.y = 0.3; } }
      for (let i = 0; i < 5; i++) { const h = mesh(new THREE.DodecahedronGeometry(1, 0), M2.debris, wg, cx + rand(-6, 6), 0.1, Z(rand(-7, -5))); h.scale.set(rand(1, 1.8), rand(0.45, 0.8), rand(0.8, 1.2)); h.rotation.y = rand(0, 6); }
      for (let i = 0; i < 5; i++) { const t = mesh(new THREE.TorusGeometry(0.35, 0.14, 8, 14), M2.tyre, wg, cx + rand(-6, 6), 0.14 + (i % 2) * 0.28, Z(rand(-7, -5))); t.rotation.x = Math.PI / 2; }
      for (let i = 0; i < 6; i++) { const b = mesh(CG.box, M2.box, wg, cx + rand(-6, 6), 0.3, Z(rand(-7.2, -5))); b.scale.set(rand(0.6, 1), rand(0.4, 0.6), rand(0.5, 0.8)); b.rotation.y = rand(0, 3); }
      f.g.waste = wg;
      const sg = new THREE.Group(); sg.visible = false; scene.add(sg); M2.bins.forEach((m, k) => { mesh(CG.box, m, sg, cx - 5 + k * 3.3, 0.8, Z(-6)).scale.set(2.6, 1.6, 1.6); mesh(CG.box, toon(0x2a2a2a), sg, cx - 5 + k * 3.3, 1.65, Z(-6)).scale.set(2.7, 0.1, 1.7); }); f.g.sorted = sg;
      area = {x0:cx - 7.5, x1:cx + 7.5, z0:Math.min(Z(-7.6), Z(-4.4)), z1:Math.max(Z(-7.6), Z(-4.4)), nx:4, nz:2, y:0.12};
    }
    // the drone's scan grid over the problem: red squares turn green as the drone overflies them
    { f.area = area; f.cells = []; const g = new THREE.Group(); g.visible = false; scene.add(g); const cw = (area.x1 - area.x0) / area.nx, ch = (area.z1 - area.z0) / area.nz;
      for (let i = 0; i < area.nx; i++) for (let j = 0; j < area.nz; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(cw * 0.92, ch * 0.92), new THREE.MeshBasicMaterial({map:gridTex(), color:0xff3a2a, transparent:true, opacity:0.75, depthWrite:false, depthTest:false})); m.rotation.x = -Math.PI / 2; m.position.set(area.x0 + (i + 0.5) * cw, area.y + 0.05, area.z0 + (j + 0.5) * ch); m.renderOrder = 3; g.add(m); f.cells.push({m, x:m.position.x, z:m.position.z, r:Math.max(cw, ch) * 0.5 + 2.6, seen:false}); }
      f.g.grid = g; f.tx = (area.x0 + area.x1) / 2; f.tz = (area.z0 + area.z1) / 2; }
    factories.push(f);
  }
  // ------------------------------------------------------------------ mixed recyclables on the street: photographed with the phone (on foot or from the bike), the city sends a crew and sorted bins appear
  function pile(x, z) {
    const M2 = factoryMats(), g = new THREE.Group(); g.position.set(x, 0, z); scene.add(g);
    for (let i = 0; i < 7; i++) { const b = mesh(CG.box, M2.box, g, rand(-0.8, 0.8), 0.25 + (i > 4 ? 0.45 : 0), rand(-0.5, 0.5)); b.scale.set(rand(0.5, 0.8), rand(0.35, 0.5), rand(0.4, 0.6)); b.rotation.y = rand(0, 3); }
    for (let i = 0; i < 4; i++) { OBJ.put(g, OBJ.sack(i % 4, i % 3 === 2 ? 0x2a4a6a : 0x17181b), rand(-1, 1), i === 3 ? 0.35 : -0.02, rand(-0.6, 0.6), rand(0, 6), rand(0.9, 1.2)); }
    for (let i = 0; i < 8; i++) { for (let q = 0; q < 2; q++) { const b = OBJ.put(g, (i + q) % 2 ? OBJ.bottle(pick([0x9fd0e0, 0x8fc8a0])) : OBJ.can(pick([0xc82a2a, 0x2a6ab8, 0x2f8a4a])), rand(-1.25, 1.25), 0.05, rand(-0.95, 0.95), 0, 1.35); b.rotation.set(Math.PI / 2, 0, rand(0, 6)); } }
    { const st = mesh(new THREE.CircleGeometry(1.4, 16), new THREE.MeshBasicMaterial({color:0x2a2018, transparent:true, opacity:0.3, depthWrite:false}), g, 0, 0.02, 0); st.rotation.x = -Math.PI / 2; }
    const sg = new THREE.Group(); sg.visible = false; sg.position.set(x, 0, z); scene.add(sg); M2.bins.forEach((m, k) => { const c = m.userData.c, X = -1.05 + k * 0.7, wb = new THREE.Mesh(PROP.wheelieBin(c, OBJ.dk(c, 0.82)), PROP.mat()); wb.position.set(X, 0, 0); wb.castShadow = wb.receiveShadow = true; sg.add(wb); const lb = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.33), m); lb.position.set(X, 0.6, 0.334); lb.rotation.x = -0.055; sg.add(lb); });
    E.circle(x, z, 1.0);
    let f = null, bd = 1e9; for (const o of factories) { const d = Math.hypot(o.x - x, o.z - z); if (d < bd) { bd = d; f = o; } }
    piles.push({x, z, g, sg, done:false, f});
  }
  // ------------------------------------------------------------------ the drone: a small white quadcopter with grey shell panels, carbon arms, motors, two-blade propellers, a camera gimbal, landing skids and navigation lights
  function makeDrone() {   // the modelled quadcopter (Tripo mesh, 9k triangles); translucent discs over the four propellers spin to suggest the blur
    const g = new THREE.Group(), inner = new THREE.Group(); inner.rotation.y = Math.PI; inner.scale.setScalar(1.15); g.add(inner);   // the model's nose is +z, the game's is -z
    accLoad('models/drone.glb', sc => { sc.traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (!o.geometry.attributes.normal) o.geometry.computeVertexNormals(); } }); inner.add(sc); });
    const rot = new THREE.MeshBasicMaterial({color:0x303438, transparent:true, opacity:0.2, depthWrite:false, side:THREE.DoubleSide}), rotors = [];
    for (const [x, y, z] of [[-0.372, 0.238, -0.25], [0.364, 0.238, -0.255], [-0.362, 0.23, 0.312], [0.35, 0.23, 0.318]]) { const pr = new THREE.Group(); pr.position.set(x, y, z); inner.add(pr); const disc = mesh(new THREE.CircleGeometry(0.15, 20), rot, pr, 0, 0.004, 0); disc.rotation.x = -Math.PI / 2; const bl = mesh(CG.box, toon(0x1a1c1e, {roughness:0.5}), pr, 0, 0.006, 0); bl.scale.set(0.3, 0.004, 0.025); bl.material.transparent = true; bl.material.opacity = 0.55; rotors.push(pr); }
    g.scale.setScalar(1.7); g.visible = false; scene.add(g);
    return {g, rotors, pos:new THREE.Vector3(), vel:new THREE.Vector3(), state:'off', t:0, bat:1, get on() { return this.state === 'fly'; }};
  }
  function droneHudEl() {
    if (droneHud) return droneHud; const el = document.createElement('div'); el.id = 'droneHud';
    el.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:5;display:none;box-shadow:inset 0 0 0 3px rgba(90,255,170,.55),inset 0 0 120px rgba(40,255,150,.18);font:700 15px/1.2 Oswald,Arial,sans-serif;color:#8affc8;text-shadow:0 1px 3px #000';
    el.innerHTML = '<div style="position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px;border:2px solid rgba(140,255,200,.75);border-radius:50%"></div><div id="dhTxt" style="position:absolute;left:50%;transform:translateX(-50%);bottom:calc(46px + env(safe-area-inset-bottom,0px));text-align:center;background:rgba(0,20,10,.55);padding:5px 12px;border-radius:10px;white-space:nowrap"></div><div id="dhScan" style="position:absolute;left:50%;top:calc(50% + 36px);transform:translateX(-50%);background:rgba(0,20,10,.55);padding:4px 10px;border-radius:8px;white-space:nowrap"></div>';
    document.body.appendChild(el); droneHud = el; return el;
  }
  const packPos = (v) => { const c = E.player.c; if (c && c.pack3d) { c.pack3d.getWorldPosition(v); v.y += 0.1; return v; } const p = E.player; return v.set(p.pos.x - Math.sin(p.h) * 0.3, 1.3, p.pos.z - Math.cos(p.h) * 0.3); };
  function launchDrone() {
    const p = E.player; if (p.vehicle) { toast(T('ui.exitFirst'), 1.4); return; }
    if (drone.state !== 'off') return;
    if (drone.bat < 0.15) { toast('🔋 ' + T('china.droneLow'), 1.8); return; }
    drone.state = 'launch'; drone.t = 0; packPos(drone.pos); drone.from = drone.pos.clone(); drone.vel.set(0, 0, 0); drone.g.visible = true; drone.g.scale.setScalar(0.4);
    SFX.has('veh_drone_loop') || sfx(520, 0.3, 'sawtooth', 0.02, 900); E.pBubble.innerHTML = '<div class="bubble mega">🎒➜🛸</div>'; E.pBubbleT = 1.4;
  }
  function recallDrone(msg) { if (drone.state !== 'fly') return; drone.state = 'return'; drone.t = 0; droneHudEl().style.display = 'none'; smokeView(false); factories.forEach(f => f.g.grid.visible = false); if (msg) toast(msg, 2); toast('🛸 ' + T('china.droneBack'), 1.6); }
  function smokeView(on) { // the particle sensor paints what pollutes: smoke plumes red, stains bright, the hidden waste glowing
    factories.forEach(f => { if (f.done) return; f.smoke.forEach(sm => sm.s.material.color.copy(on ? new THREE.Color(0xff3a1a) : f.col)); if (f.stain) f.stain.material.color.copy(new THREE.Color(on ? 0xff2a2a : FT[f.i].stain)); });
    factoryMats().drum.forEach(m => { m.emissive = m.emissive || new THREE.Color(0); m.emissive.setHex(on ? 0xff2a10 : 0x000000); m.emissiveIntensity = on ? 0.6 : 0; });
  }
  const v3 = new THREE.Vector3();
  function updDrone(dt) {
    const d = drone, p = E.player; if (!d) return;
    d.rotors.forEach((r, i) => r.rotation.y += dt * (d.state === 'off' ? 0 : 38 + i));
    if (d.state === 'launch') { // out of the backpack: grows to full size, rises above her head, then climbs
      d.t += dt; const k = Math.min(1, d.t / 1.6); d.g.scale.setScalar(0.4 + 0.5 * Math.min(1, d.t / 0.5)); packPos(v3); d.pos.set(v3.x, v3.y + k * k * 3.4, v3.z);
      if (d.t >= 1.6) { d.state = 'fly'; toast('🛸 ' + T('china.droneUp'), 2.4); droneHudEl().style.display = ''; smokeView(true); factories.forEach(f => f.g.grid.visible = !f.detected && !f.done); }
    } else if (d.state === 'fly') {
      d.bat = Math.max(0, d.bat - dt / (60 * E.cfg().tool)); if (d.bat <= 0) { recallDrone('🔋 ' + T('china.droneEmpty')); }
      const mv = readMove(), y = E.cam.yaw, fx = -Math.sin(y), fz = -Math.cos(y), rx = Math.cos(y), rz = -Math.sin(y), sp = keys.ShiftLeft || keys.ShiftRight || touchSprint ? 14 : 8;
      const wx = (fx * mv.iz + rx * mv.ix) * sp, wz = (fz * mv.iz + rz * mv.ix) * sp;
      d.vel.x += (wx - d.vel.x) * Math.min(1, dt * 3); d.vel.z += (wz - d.vel.z) * Math.min(1, dt * 3);
      d.pos.x = clamp(d.pos.x + d.vel.x * dt, X0 - 12, 52); d.pos.z = clamp(d.pos.z + d.vel.z * dt, Z0 - 12, Z1 + 12); d.pos.y += (22 - d.pos.y) * Math.min(1, dt * 0.9);
      d.g.rotation.set(d.vel.z * 0.025, y, -d.vel.x * 0.025, 'YXZ');
      // scanning: the drone must overfly every square of the target, then stay over it for SCAN seconds
      let scanning = null; const high = d.pos.y > 12;
      for (const f of factories) { if (f.detected || f.done) continue; const a = f.area, inside = d.pos.x > a.x0 - 2.5 && d.pos.x < a.x1 + 2.5 && d.pos.z > a.z0 - 2.5 && d.pos.z < a.z1 + 2.5;
        if (high) f.cells.forEach(c => { if (!c.seen && Math.hypot(d.pos.x - c.x, d.pos.z - c.z) < c.r) { c.seen = true; c.m.material.color.setHex(0x30ff80); c.m.material.opacity = 0.6; sfx(1100, 0.04, 'triangle', 0.03); } });
        const seen = f.cells.filter(c => c.seen).length, all = seen === f.cells.length;
        if (inside) scanning = f;
        if (all) { if (inside && high) f.hold += dt; else f.hold = Math.max(0, f.hold - dt * 2); }
        if (all && f.hold >= SCAN) { f.detected = true; f.g.grid.visible = false; toast(T('china.found.' + f.kind) + ' · ' + T('china.fnames')[f.i], 3); sfx(880, 0.12, 'triangle', 0.06); setTimeout(() => sfx(1320, 0.15, 'triangle', 0.06), 120); flash('#a0ffd0', 0.35); } }
      const tx = $('dhTxt'), sc = $('dhScan'); if (tx) tx.innerHTML = '🛸 ' + T('china.sensor') + ' · 🔋 ' + Math.round(d.bat * 100) + '% · ' + (GP.connected ? 'RT' : isTouch ? '🛸' : '[R]') + ' ' + T('china.droneLand');
      if (sc) { let h = ''; if (scanning && !scanning.detected) { const seen = scanning.cells.filter(c => c.seen).length, n = scanning.cells.length; h = seen < n ? '📡 ' + fmt(T('china.cover'), {a:seen, b:n}) : '📡 ' + fmt(T('china.hold'), {s:Math.max(0, SCAN - scanning.hold).toFixed(1)}); } if (sc._h !== h) { sc._h = h; sc.innerHTML = h; sc.style.display = h ? '' : 'none'; } }
    } else if (d.state === 'return') { // comes back over her, comes down and slips into the backpack
      d.t += dt; packPos(v3); const above = tmpV.set(v3.x, v3.y + 3.2, v3.z), dist = Math.hypot(d.pos.x - above.x, d.pos.z - above.z);
      if (dist > 0.6 || d.pos.y > above.y + 0.5) { const sp = Math.min(22, 3 + dist * 1.6); const dx = above.x - d.pos.x, dz = above.z - d.pos.z, l = Math.hypot(dx, dz) || 1; d.pos.x += dx / l * Math.min(dist, sp * dt); d.pos.z += dz / l * Math.min(dist, sp * dt); d.pos.y += (above.y - d.pos.y) * Math.min(1, dt * (dist < 6 ? 2.2 : 0.8)); d.land = 0; }
      else { d.land = (d.land || 0) + dt / 1.3; d.pos.set(v3.x, v3.y + 3.2 * (1 - d.land) * (1 - d.land), v3.z); d.g.scale.setScalar(0.9 - 0.55 * Math.max(0, d.land - 0.6) / 0.4); if (d.land >= 1) { d.state = 'off'; d.g.visible = false; sfx(320, 0.2, 'sawtooth', 0.02, 160); } }
      d.g.rotation.set(0, E.player.h, 0);
    } else d.bat = Math.min(1, d.bat + dt / 14);
    if (d.state !== 'off') SFX.loop('drone', 'veh_drone_loop', {vol:d.state === 'fly' ? 0.85 : 0.6, rate:0.92 + Math.min(0.3, Math.hypot(d.vel.x, d.vel.z) * 0.02)});   // rotor hum while it is out of the backpack
    if (d.state === 'fly' || (d.state === 'return' && !d.land)) d.g.scale.setScalar(0.9 + clamp((d.pos.y - 3) / 14, 0, 1) * 0.8);
    d.g.position.copy(d.pos); if (d.state === 'fly') d.g.position.y += Math.sin(E.time * 3) * 0.08;
  }
  P.drivePlayer = (dt) => { // while the drone flies, Lin Mei stands with the remote and the stick moves the drone
    if (!drone || drone.state === 'off') return false;
    const p = E.player; p.vel.set(0, 0, 0); p.speed = 0; p.moving = false; p.megaT = 0.4; E.useTool('phone', 'phone', 0.6); E.grace = Math.max(E.grace, 0.3);
    if (drone.state === 'fly') p.c.root.rotation.y = p.h = turnTo(p.h, Math.atan2(drone.pos.x - p.pos.x, drone.pos.z - p.pos.z), dt * 4);
    animChar(p.c, dt, 0, toolMode(p) || p.mode);
    return true;
  };
  let camT = new THREE.Vector3(), camW = new THREE.Vector3();
  P.camLimit = (t, w) => { // inside a courtyard (or a workshop) the camera stays within its walls; when the walls bring it close, it rises and looks down instead of sitting outside behind them
    let Y = null; for (const y of YARDS) if (t.x > y.x0 && t.x < y.x1 && t.z > y.z0 && t.z < y.z1 && (!Y || y.hall)) Y = y; if (!Y) return;
    const m = 0.45, want = Math.hypot(w.x - t.x, w.y - t.y, w.z - t.z);
    let k = 1; const dx = w.x - t.x, dz = w.z - t.z;   // shorten the horizontal arm until it ends inside the yard, keeping its direction
    if (dx > 0) k = Math.min(k, (Y.x1 - m - t.x) / dx); else if (dx < 0) k = Math.min(k, (Y.x0 + m - t.x) / dx);
    if (dz > 0) k = Math.min(k, (Y.z1 - m - t.z) / dz); else if (dz < 0) k = Math.min(k, (Y.z0 + m - t.z) / dz);
    k = Math.max(0, Math.min(1, k)); w.x = t.x + dx * k; w.z = t.z + dz * k;
    const h = Math.hypot(w.x - t.x, w.z - t.z), up = Math.sqrt(Math.max(0, want * want - h * h)); w.y = Math.min(Y.cap, Math.max(w.y, t.y + Math.min(up, 5.5)));
  };
  P.camera = (dt) => {
    if (!drone || drone.state !== 'fly') return false;
    const y = E.cam.yaw, d = drone.pos;
    camW.set(d.x + Math.sin(y) * 7, d.y + 9, d.z + Math.cos(y) * 7); camT.set(d.x - Math.sin(y) * 1.5, 0, d.z - Math.cos(y) * 1.5);
    camera.position.lerp(camW, 1 - Math.exp(-dt * (d.y < 12 ? 2.5 : 4))); camera.lookAt(camT); camera.fov += (60 - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix();
    return true;
  };
  function upgradeDone(f) {
    f.done = true; f.up = -1; fixed++; f.doorT = 0.0001;
    f.g.panels.visible = true; f.g.inside.visible = true; if (f.g.scrub) f.g.scrub.visible = true; if (f.g.treat) f.g.treat.visible = true; if (f.g.waste) { f.g.waste.visible = false; f.g.sorted.visible = true; }
    f.smoke.forEach(sm => sm.s.material.color.setHex(0xffffff)); sfx(180, 1.2, 'sawtooth', 0.02, 260);
    toast('🏭 ' + T('china.upgraded') + ' · ' + T('china.fnames')[f.i], 2.8); jingle(); lowerAqi(34); E.checkpoint.copy(E.player.pos);
    burst(E.confetti, f.x, 4, f.z, 70, 6, [new THREE.Color(0x00a651), new THREE.Color(0xffffff), new THREE.Color(0x3d8fe0)]);
    if (waterMats) { const pipes = factories.filter(o => o.kind === 'pipe'), k = pipes.filter(o => o.done).length / pipes.length; waterTint(k); }
    check();
  }
  function talkDirector(f) {
    if (f.cool > 0) { toast(T('china.dirWait'), 1.6); return; }
    if (!f.detected) { toast('🛸 ' + T('china.needDrone'), 2.6); return; }
    const boss = E.enemies.find(e => !e.converted && e.stun <= 0 && Math.hypot(e.pos.x - f.dir.x, e.pos.z - f.dir.z) < 9);
    if (boss) { toast('🔒 ' + T('china.blocked'), 2.6); boss.bubbleShow = 2.2; boss.el.innerHTML = '<div class="bubble">💼 ' + esc(pick(T('china.fake'))) + '</div>'; return; }
    const qi = E.drawT('china.qf'), q = T('china.qf')[qi]; if (f.photo) E.fx.check = 1;
    E.quiz({who:'🏭 ' + T('china.fnames')[f.i] + ' · ' + T('china.director'), say:q[0], options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
      if (ok) { f.up = 0; toast('🔧 ' + T('china.upgrading'), 2.2); S('tool_solar_install', {pos:{x:f.x, z:f.z}, ref:14, delay:0.5}) || sfx(660, 0.2, 'triangle', 0.05); }
      else { f.cool = 6; toast(T('ui.bad')); E.det = Math.min(0.95, E.det + 0.2); (S('ui_quiz_wrong') || sfx(220, 0.25, 'sawtooth', 0.05, 140)); }
    }});
  }
  function takePhoto(pl) {
    const p = E.player, onBike = !!p.vehicle;
    if (!onBike) { p.megaT = 1.2 + E.useTool('phone', 'phone', 1.6); p.h = Math.atan2(pl.x - p.pos.x, pl.z - p.pos.z); }
    E.megaCD = 1.2; flash('#ffffff', 0.7); if (!S('tool_phone_photo')) { sfx(2600, 0.04, 'square', 0.05); setTimeout(() => sfx(1800, 0.05, 'square', 0.04), 70); }
    pl.done = true; photos++; if (pl.f) pl.f.photo = true;
    const msgs = T('china.photoMsgs'), name = pl.f ? T('china.fnames')[pl.f.i] : ''; factCard(null, '', fmt(pick(msgs), {f:name}), '📸 ' + T('china.hero'), 5.5, true);
    toast('📸 ' + T('china.photoDone') + ' (' + photos + '/' + NEED3 + ')', 2.2); lowerAqi(3); updHUD();
    E.later(() => { pl.g.visible = false; pl.sg.visible = true; burst(E.confetti, pl.x, 1.2, pl.z, 40, 3, [new THREE.Color(0x1d5fb0), new THREE.Color(0xe8b020), new THREE.Color(0x2f8a3a)]); toast('♻️ ' + T('china.sorted'), 1.8); }, 1800);
    check();
  }
  const nearDir = (r) => { let best = null, bd = r; const h = hp(); for (const f of factories) { if (f.done || f.up >= 0) continue; const d = Math.hypot(f.dir.x - h.x, f.dir.z - h.z); if (d < bd) { bd = d; best = f; } } return best; };
  const nearPile = (r) => { let best = null, bd = r; const h = hp(); for (const pl of piles) { if (pl.done) continue; const d = Math.hypot(pl.x - h.x, pl.z - h.z); if (d < bd) { bd = d; best = pl; } } return best; };
  // ------------------------------------------------------------------ courtyard homes: each family is asked (questions on clean, renewable energy and what it saves over the years) to put solar panels on the main hall's roof
  let SP2 = null;
  function homeSolar(cx, cz, face) {
    const D = 16, hz = cz - (D / 2 - 3.4) * face, roofY = 3.0, th = 0.5 * face;
    if (!SP2) { const t = canvasTex(128, 80, (g) => { const gr = g.createLinearGradient(0, 0, 128, 80); gr.addColorStop(0, '#2a4a80'); gr.addColorStop(1, '#142444'); g.fillStyle = gr; g.fillRect(0, 0, 128, 80); g.strokeStyle = 'rgba(180,200,230,.55)'; g.lineWidth = 1; for (let x = 0; x <= 128; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 80); g.stroke(); } for (let y = 0; y <= 80; y += 13) { g.beginPath(); g.moveTo(0, y); g.lineTo(128, y); g.stroke(); } g.strokeStyle = '#d0d4d8'; g.lineWidth = 4; g.strokeRect(2, 2, 124, 76); const s = g.createLinearGradient(0, 0, 90, 80); s.addColorStop(0, 'rgba(255,255,255,.3)'); s.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = s; g.fillRect(0, 0, 128, 80); }); SP2 = stdMat({map:t, roughness:0.15, metalness:0.6}); }
    // panels on the roof slope that faces the courtyard, raised a little above the tiles on their rails
    const g = new THREE.Group(); g.position.set(cx, roofY, hz); g.visible = false; scene.add(g);
    const n = new THREE.Vector3(0, Math.cos(th), Math.sin(th)), t = new THREE.Vector3(0, -Math.sin(th), Math.cos(th));
    const RY = (zl) => 0.02 + 1.846 * Math.pow(Math.max(0, 1 - Math.abs(zl) / 3.55), 1.35);   // the hall roof's curve (CNP.hallRoof, 5.6 m deep on a 3 m wall)
    for (let i = 0; i < 5; i++) for (const zc of [0.9, 2.3]) { const sl = (RY(zc - 0.05) - RY(zc + 0.05)) / 0.1, p = mesh(CG.box, SP2, g, -5.6 + i * 2.8, RY(zc) + 0.16, face * zc); p.scale.set(2.6, 0.05, 1.4); p.rotation.x = face * Math.atan(sl); }
    { const inv = mesh(CG.box, toon(0xe8ecee), g, 7.2, -1.2, face * 2.65); inv.scale.set(0.5, 0.7, 0.18); mesh(CG.box, new THREE.MeshBasicMaterial({color:0x40ff90}), g, 7.2, -1.05, face * 2.75).scale.setScalar(0.05); }
    // the family's elder or parent waits in the courtyard in front of the hall
    const o = outfit(pick(['retiree', 'grandpa', 'grandma', 'business', 'uni'])); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); if (!/grandpa|grandma|retiree/.test('')) o.hair = Math.random() < 0.6 ? 0x0d0b0a : 0x9a9690;
    const c = makeChar(o), x = cx - 1.6, z = hz + face * 4.6; c.root.position.set(x, 0, z); c.root.lookAt(cx, 0, cz + D / 2 * face); scene.add(c.root); E.circle(x, z, 0.4);
    homes.push({c, x, z, g, done:false, up:-1, cool:0, el:E.label('', ''), cx, cz});
  }
  function talkHome(h) {
    if (h.cool > 0) { toast(T('china.homeWait'), 1.6); return; }
    const qi = E.drawT('china.qs'), q = T('china.qs')[qi];
    E.quiz({who:'🏠 ' + T('china.homeowner'), say:q[0], options:[q[1], q[2], q[3]], correct:0, onResult:ok => {
      if (ok) { h.up = 0; toast('🔧 ' + T('china.installing'), 2.2); S('tool_solar_install', {pos:{x:h.cx, z:h.cz}, ref:14, delay:0.5}) || sfx(660, 0.2, 'triangle', 0.05); }
      else { h.cool = 5; toast(T('ui.bad')); E.det = Math.min(0.95, E.det + 0.12); (S('ui_quiz_wrong') || sfx(220, 0.25, 'sawtooth', 0.05, 140)); }
    }});
  }
  function homeDone(h) { h.done = true; h.up = -1; solar++; h.g.visible = true; toast('☀️ ' + T('china.installed') + ' (' + solar + '/' + NEED4 + ')', 2.6); jingle(); lowerAqi(5); burst(E.confetti, h.cx, 5, h.cz, 50, 5, [new THREE.Color(0xffd040), new THREE.Color(0x3d8fe0), new THREE.Color(0xffffff)]); updHUD(); check(); }
  const nearHome = (r) => { let best = null, bd = r; const p = E.player.pos; for (const h of homes) { if (h.done || h.up >= 0) continue; const d = Math.hypot(h.x - p.x, h.z - p.z); if (d < bd) { bd = d; best = h; } } return best; };
  // ------------------------------------------------------------------ water: a tiling ripple texture that drifts, tinted murky green-brown while the factories pollute and clear blue as they are upgraded
  let GT = null; const gridTex = () => GT || (GT = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.fillStyle = 'rgba(255,255,255,.28)'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(3, 3, 58, 58); g.lineWidth = 2; for (const [x, y] of [[8, 8], [56, 8], [8, 56], [56, 56]]) { g.beginPath(); g.arc(x, y, 3, 0, 7); g.stroke(); } }));
  let WT = null, ENV = null;
  const waterEnv = () => ENV || (ENV = (() => { // a small sky box for the water to reflect: light sky above, a pale horizon band, dark ground below
    const side = (k) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); if (k === 'up') { g.fillStyle = '#a8c0d4'; g.fillRect(0, 0, 64, 64); } else if (k === 'down') { g.fillStyle = '#3a4448'; g.fillRect(0, 0, 64, 64); } else { const gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, '#9ab4c8'); gr.addColorStop(0.48, '#d0dce4'); gr.addColorStop(0.52, '#6a7478'); gr.addColorStop(1, '#3a4448'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(80,90,95,.6)'; g.fillRect(i * 7, 22 + rand(0, 8), 5, 32); } } return c; };
    const t = new THREE.CubeTexture([side('s'), side('s'), side('up'), side('down'), side('s'), side('s')]); t.needsUpdate = true; return t; })());
  function waterMat() { if (!WT) { WT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7e8e96'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(40,60,70,${rand(0.05, 0.2).toFixed(2)})`; g.fillRect(0, y, w, 2); }
      for (let i = 0; i < 260; i++) { const x = rand(0, w), y = rand(0, h), l = rand(10, 40); const gr = g.createLinearGradient(x, y, x + l, y); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, `rgba(255,255,255,${rand(0.3, 0.85).toFixed(2)})`); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, l, rand(0.8, 2), rand(-0.15, 0.15), 0, 7); g.fill();
        for (const [ox, oy] of [[-w, 0], [w, 0], [0, -h], [0, h]]) { g.beginPath(); g.ellipse(x + ox, y + oy, l, 1.5, 0, 0, 7); g.fill(); } }
      for (let i = 0; i < 140; i++) { g.fillStyle = 'rgba(40,60,70,.18)'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(8, 30), rand(2, 5), 0, 0, 7); g.fill(); } }); WT.wrapS = WT.wrapT = THREE.RepeatWrapping; }
    const t = WT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; const m = stdMat({map:t, color:0x8a8a58, roughness:0.15, metalness:0.3, envMap:waterEnv(), envMapIntensity:0.55}); waterMats.push(m); return m; }
  function waterTint(k) { waterMats.forEach(m => { if (m.userData.clean) return; m.color.copy(lin(new THREE.Color(0x8a8a58).lerp(new THREE.Color(0x6aa8c8), k).getHex())); }); }
  // ------------------------------------------------------------------ waterside kit: water sunk below the street between granite embankment walls, a coping stone along the edge, railings, weeping willows, boats and people strolling
  let WK = null;
  function wkMats() { if (WK) return WK;
    const ashlar = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#8e8a82'; g.fillRect(0, 0, w, h); for (let r = 0; r < 2; r++) for (let c = -1; c < 5; c++) { const x = c * 64 + (r % 2) * 32, y = r * 32; g.fillStyle = `hsl(${rand(30, 45) | 0},${rand(3, 7) | 0}%,${rand(44, 56) | 0}%)`; g.fillRect(x + 2, y + 2, 60, 28); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 2, y + 2, 60, 3); }
      noiseOverlay(g, w, h, 0.1, 1); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.7, 'rgba(40,50,40,.15)'); gr.addColorStop(1, 'rgba(40,60,40,.55)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    ashlar.wrapS = ashlar.wrapT = THREE.RepeatWrapping;
    const cope = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#c8c2b6'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 48) { g.fillStyle = 'rgba(60,55,50,.45)'; g.fillRect(x, 0, 2, h); } noiseOverlay(g, w, h, 0.08, 1); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, h - 4, w, 4); });
    cope.wrapS = THREE.RepeatWrapping;
    const leaf = canvasTex(128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let k = 0; k < 18; k++) { let x = rand(6, w - 6); const y0 = rand(0, 30), y1 = rand(h * 0.6, h - 4); g.strokeStyle = 'rgba(90,110,50,.8)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(x, y0); for (let y = y0; y < y1; y += 6) { x += rand(-0.8, 0.8); g.lineTo(x, y); const c = pick(['#7aa83e', '#94c050', '#5e8a32', '#a8c860']); g.save(); g.fillStyle = c; g.translate(x, y); g.rotate(rand(-0.6, 0.6) + (Math.random() < 0.5 ? 0.5 : -0.5)); g.beginPath(); g.ellipse(0, 3, 1.2, 4.2, 0, 0, 7); g.fill(); g.restore(); } g.stroke(); } });
    const barkT = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#4a3c30'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { g.strokeStyle = pick(['#2e241c', '#3a2e24', '#6a5a4a']); g.lineWidth = rand(1, 3); g.beginPath(); let x = rand(0, w); g.moveTo(x, 0); for (let y = 0; y < h; y += 10) { x += rand(-3, 3); g.lineTo(x, y); } g.stroke(); } noiseOverlay(g, w, h, 0.12, 1); });
    const clusterT = canvasTex(128, 104, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const a = rand(0, 6.283), r = Math.sqrt(Math.random()) * 50, x = 64 + Math.cos(a) * r, y = 52 + Math.sin(a) * r * 0.8; g.fillStyle = pick(['#6e9a38', '#86b048', '#5a8430', '#9cc058', '#4e7428']); g.save(); g.translate(x, y); g.rotate(rand(0.9, 2.2)); g.beginPath(); g.ellipse(0, 0, rand(4, 7), rand(0.9, 1.6), 0, 0, 7); g.fill(); g.restore(); } });
    const soilT = canvasTex(64, 64, (g) => { g.fillStyle = '#4a3626'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 140; i++) { g.fillStyle = pick(['#5a4430', '#3a2a1e', '#6a5038', '#2e2218']); g.fillRect(rand(0, 64), rand(0, 64), rand(1, 3), rand(1, 3)); } for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(100,130,55,.8)'; g.fillRect(rand(0, 64), rand(0, 64), 2, 3); } });
    const grateT = canvasTex(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#26282a'; g.lineWidth = 3; g.strokeRect(2, 2, 60, 60); for (let r = 8; r < 32; r += 6) { g.beginPath(); g.arc(32, 32, r, 0, 7); g.stroke(); } for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(32 + Math.cos(a / 16 * 6.283) * 8, 32 + Math.sin(a / 16 * 6.283) * 8); g.lineTo(32 + Math.cos(a / 16 * 6.283) * 31, 32 + Math.sin(a / 16 * 6.283) * 31); g.stroke(); } });
    WK = {wall:stdMat({map:ashlar, roughness:0.9}), soil:stdMat({map:soilT, roughness:1}), grate:new THREE.MeshStandardMaterial({map:grateT, transparent:true, alphaTest:0.4, metalness:0.6, roughness:0.5}),
      cluster:new THREE.MeshStandardMaterial({map:clusterT, transparent:true, alphaTest:0.35, side:THREE.DoubleSide, roughness:0.85}), cope:stdMat({map:cope, roughness:0.75}), rail:toon(0x3a4048, {metalness:0.6, roughness:0.4}), marble:toon(0xe8e6e0, {roughness:0.55}), bark:stdMat({map:barkT, roughness:0.95}),
      leaf:new THREE.MeshStandardMaterial({map:leaf, transparent:true, alphaTest:0.3, side:THREE.DoubleSide, roughness:0.8, color:0xffffff}), crown:toon(0x6a9a3c, {roughness:0.85}),
      hull:toon(0xf2efe6, {roughness:0.5}), hullD:toon(0x6a3a24, {roughness:0.6}), canopy:toon(0xc0281e, {roughness:0.7}), canopyB:toon(0x2a6aa8, {roughness:0.7}), wood:toon(0x8a5a3a, {roughness:0.8})};
    return WK; }
  const WD = -0.8; // water level below the street
  // paving with world-space UVs, so pieces of any size line up
  function pavePiece(m, x0, x1, z0, z1, y = 0.004, k = 8) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0), uv = g.attributes.uv, pos = g.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + (x0 + x1) / 2) / k, (-pos.getY(i) + (z0 + z1) / 2) / k); const me = new THREE.Mesh(g, m); me.rotation.x = -Math.PI / 2; me.position.set((x0 + x1) / 2, y, (z0 + z1) / 2); me.receiveShadow = true; scene.add(me); return me; }
  // an embankment along one edge of a water rectangle: the wall face going down into the water, the coping stone on top; dir is the side the water is on
  function embank(x0, z0, x1, z1, dir, par) { const g = par || scene, M2 = wkMats(), L = Math.hypot(x1 - x0, z1 - z0), alongX = Math.abs(z1 - z0) < 0.01, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const w = new THREE.Mesh(new THREE.BoxGeometry(alongX ? L : 0.4, -WD + 0.05, alongX ? 0.4 : L), M2.wall); w.material = M2.wall; w.position.set(cx - (alongX ? 0 : dir * 0.2), WD / 2, cz - (alongX ? dir * 0.2 : 0)); g.add(w); const uv = w.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * L / 4);
    const c = new THREE.Mesh(new THREE.BoxGeometry(alongX ? L + 0.6 : 0.6, 0.14, alongX ? 0.6 : L + 0.6), M2.cope); c.position.set(cx - (alongX ? 0 : dir * 0.25), 0.07, cz - (alongX ? dir * 0.25 : 0)); g.add(c); const u2 = c.geometry.attributes.uv; for (let i = 0; i < u2.count; i++) u2.setX(i, u2.getX(i) * L / 6); }
  // dark metal railing: posts every 2 m, a top rail and a mid rail
  function railing(x0, z0, x1, z1, par, marble) { const g = par || scene, M2 = wkMats(), m = marble ? M2.marble : M2.rail, L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2)), a = Math.atan2(x1 - x0, z1 - z0);
    for (let i = 0; i <= n; i++) { const t = i / n; mesh(CG.box, m, g, x0 + (x1 - x0) * t, marble ? 0.5 : 0.55, z0 + (z1 - z0) * t).scale.set(marble ? 0.2 : 0.06, marble ? 1.0 : 1.1, marble ? 0.2 : 0.06); }
    for (const y of marble ? [0.95, 0.25] : [1.08, 0.6]) { const r = mesh(CG.box, m, g, (x0 + x1) / 2, y, (z0 + z1) / 2); r.scale.set(marble ? 0.12 : 0.05, marble ? 0.12 : 0.05, L); r.rotation.y = a; } }
  // weeping willow: a textured, leaning trunk with forked limbs, a crown of crossed leaf clusters and long curtains of hanging leafy strands; it grows from a round bed of soil with a granite ring
  function willow(x, z, s = 1) { const M2 = wkMats(), g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); g.rotation.y = rand(0, 6);
    { const vw = typeof VM !== 'undefined' && VM.make('A9', 7.2); if (vw) { g.add(vw); const bed = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), M2.soil, g, 0, 0.04, 0); const ring = mesh(new THREE.TorusGeometry(1.0, 0.1, 6, 24), M2.cope, g, 0, 0.08, 0); ring.rotation.x = Math.PI / 2; scene.add(g); bake(g); return; } }   // the Tripo willow when it loaded, in its round bed
    const lean = rand(-0.08, 0.08), tr = mesh(new THREE.CylinderGeometry(0.2, 0.34, 4.4, 10), M2.bark, g, 0, 2.2, 0); tr.rotation.z = lean;
    const tops = []; for (let i = 0; i < 4; i++) { const a = i * 1.6 + rand(-0.3, 0.3), L = rand(1.8, 2.6), b = mesh(new THREE.CylinderGeometry(0.06, 0.13, L, 6), M2.bark, g, Math.cos(a) * 0.45 - lean * 4, 4.2 + L * 0.35, Math.sin(a) * 0.45); b.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75); tops.push([Math.cos(a) * (0.5 + L * 0.65) - lean * 4, 4.2 + L * 0.75, Math.sin(a) * (0.5 + L * 0.65)]); }
    const cross = (px, py, pz, sz) => { for (let k = 0; k < 3; k++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(sz, sz * 0.8), M2.cluster); p.position.set(px, py, pz); p.rotation.set(rand(-0.3, 0.3), k * Math.PI / 3 + rand(-0.2, 0.2), 0); g.add(p); } };
    for (const [tx, ty, tz] of tops) { cross(tx, ty, tz, 2.4); cross(tx * 0.5, ty + 0.5, tz * 0.5, 2.0); }
    cross(-lean * 4, 6.2, 0, 2.2);
    for (let i = 0; i < 30; i++) { const a = i / 30 * 6.283 + rand(-0.1, 0.1), r = rand(1.3, 2.7), h = rand(3.2, 4.8), top = 5.6 + rand(-0.3, 0.6); const p = new THREE.Mesh(new THREE.PlaneGeometry(rand(0.9, 1.3), h), M2.leaf); p.position.set(Math.cos(a) * r - lean * 3, top - h / 2, Math.sin(a) * r); p.rotation.y = -a + Math.PI / 2 + rand(-0.4, 0.4); g.add(p); }
    const bed = mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.08, 20), M2.soil, g, 0, 0.04, 0); const ring = mesh(new THREE.TorusGeometry(1.0, 0.1, 6, 24), M2.cope, g, 0, 0.08, 0); ring.rotation.x = Math.PI / 2;
    scene.add(g); bake(g); }
  // a square tree pit with soil, an iron grate and granite kerbs, built into a tree's group (keeps it square to the world)
  function treePit(g, s = 1.6) { const M2 = wkMats(), p = new THREE.Group(); p.rotation.y = -g.rotation.y; g.add(p); mesh(CG.box, M2.soil, p, 0, 0.04, 0).scale.set(s - 0.2, 0.06, s - 0.2); const gt = new THREE.Mesh(new THREE.PlaneGeometry(s - 0.25, s - 0.25), M2.grate); gt.rotation.x = -Math.PI / 2; gt.position.y = 0.085; p.add(gt);
    for (const [a, b, w, d] of [[0, s / 2, s, 0.16], [0, -s / 2, s, 0.16], [s / 2, 0, 0.16, s], [-s / 2, 0, 0.16, s]]) mesh(CG.box, M2.cope, p, a, 0.08, b).scale.set(w, 0.16, d); }
  // a small tourist boat: white hull, wooden deck, a red or blue canopy on four posts, a boatman at the back
  function boat(col) { const g = new THREE.Group(); g.add(CNP.boat(col));   // lofted wooden hull, benches, canopy with a tiled roof and lanterns (js/cnprops.js)
    const bm = makeChar({npc:'npc_chn_crowd', skin:0xe8c4a0, hair:0x0d0b0a, style:'short', top:0x2a5a8a, legs:0x2a2a2a, shoes:0x111111, extras:[]}); bm.root.position.set(0, 0.22, 2.6); bm.root.rotation.y = Math.PI; g.add(bm.root);
    scene.add(g); return {g, c:bm}; }
  // ------------------------------------------------------------------ the city beyond the playable area, after the real Beijing: hutongs with tiled roofs round Houhai, the Drum and Bell Towers, Jingshan hill and the Forbidden City to the south, the Temple of Heaven, the Olympic Green with the Bird's Nest and the Water Cube to the north, the 2nd Ring Road all round, residential compounds, a shopping mall, the CBD towers to the east, the Central Radio & TV Tower and the Western Hills
  // the north street's centre line: north-south at x = 17.5 from z = -455, a quarter circle (r = 12) round (29.5, -103.5), then east along z = -91.5 to x = 312
  const NL1 = 351.5, NARC = Math.PI / 2 * 12, NPATH = NL1 + NARC + 282.5;
  const npath = (s) => { if (s < NL1) return {x:17.5, z:-455 + s, tx:0, tz:1}; s -= NL1; if (s < NARC) { const a = s / 12; return {x:29.5 - Math.cos(a) * 12, z:-103.5 + Math.sin(a) * 12, tx:Math.sin(a), tz:Math.cos(a)}; } s -= NARC; return {x:29.5 + s, z:-91.5, tx:1, tz:0}; };
  let ring2, bullet, streetCars, freight, boats, walkers, pals = [], cityTraffic, pitB, fenceB;
  function backdrop() {
    const MG = {};
    const add = (key, mat, geo, x, y, z, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => { const b = MG[key] || (MG[key] = {mat, list:[]}); b.list.push({geo, m:new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(sx, sy, sz))}); };
    const flush = () => { for (const k in MG) { let n = 0; if (MG[k].mat.userData.arch) { const L = MG[k].list, im = new THREE.InstancedMesh(BX, MG[k].mat, L.length), sc = new THREE.Matrix4(); L.forEach(({geo, m}, i) => { const q = geo.parameters || {}; im.setMatrixAt(i, m.multiply(sc.makeScale(q.width || 1, q.height || 1, q.depth || 1))); }); im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; im.userData.still = 1; scene.add(im); continue; } const gs = MG[k].list.map(({geo, m}) => { const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(m); n += g.attributes.position.count; return g; });
      const P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2); let o = 0; for (const g of gs) { P2.set(g.attributes.position.array, o * 3); N2.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U2.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P2, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N2, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U2, 2)); const me = new THREE.Mesh(g, MG[k].mat); me.receiveShadow = true; scene.add(me); } };
    const tbox = (w, h, d, tw, th) => { const g = new THREE.BoxGeometry(w, h, d), uv = g.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; if (f === 2 || f === 3) { uv.setXY(i, 0.02, 0.02); continue; } uv.setXY(i, uv.getX(i) * Math.max(1, Math.round(dims[f][0] / tw)), uv.getY(i) * Math.max(1, Math.round(dims[f][1] / th))); } return g; };
    const BX = new THREE.BoxGeometry(1, 1, 1), CY = new THREE.CylinderGeometry(1, 1, 1, 20), CO = new THREE.ConeGeometry(1, 1, 4, 1), SP = new THREE.SphereGeometry(1, 16, 10);
    const T = (w, h, f) => { const t = canvasTex(w, h, f); t.anisotropy = 4; return t; }, M = (map, o = {}) => stdMat(Object.assign({map, roughness:0.85}, o));
    // ---------- materials
    // residential facade: one bay = 2 flats wide, 3 floors high; enclosed balconies with white frames, windows with curtains, air conditioners, a few lights on
    const aptT = (wall, band) => T(256, 192, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 2); for (let r = 0; r < 3; r++) { const y0 = r * 64; g.fillStyle = band; g.fillRect(0, y0 + 58, w, 6); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y0 + 64 - 1, w, 1);
        for (let c = 0; c < 4; c++) { const x0 = c * 64; if (c % 2 === 0) { g.fillStyle = '#e8ecee'; g.fillRect(x0 + 4, y0 + 10, 56, 44); const gr = g.createLinearGradient(0, y0 + 12, 0, y0 + 52); gr.addColorStop(0, '#7f97ab'); gr.addColorStop(1, '#3c4d5c'); g.fillStyle = gr; g.fillRect(x0 + 7, y0 + 13, 50, 30); g.fillStyle = '#e8ecee'; for (let k = 1; k < 4; k++) g.fillRect(x0 + 7 + k * 12.5, y0 + 13, 2, 30); g.fillStyle = wall; g.fillRect(x0 + 4, y0 + 44, 56, 10); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(x0 + 4, y0 + 44, 56, 2); if (Math.random() < 0.3) { g.fillStyle = pick(['#d8c0a0', '#c8a8a8', '#a8b8a0']); g.fillRect(x0 + 8 + rand(0, 30), y0 + 14, 10, 28); } }
          else { g.fillStyle = '#2e3a46'; g.fillRect(x0 + 14, y0 + 14, 36, 32); g.fillStyle = 'rgba(150,180,205,.4)'; g.fillRect(x0 + 15, y0 + 15, 16, 30); g.fillStyle = '#e4e4e0'; g.fillRect(x0 + 31, y0 + 14, 2, 32); g.fillRect(x0 + 12, y0 + 46, 40, 3); if (Math.random() < 0.6) { g.fillStyle = '#f0f0ec'; g.fillRect(x0 + 50, y0 + 34, 12, 10); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 52, y0 + 36, 8, 6); } }
          if (Math.random() < 0.12) { g.fillStyle = 'rgba(255,214,140,.55)'; g.fillRect(x0 + 8, y0 + 14, 48, 28); } } } });
    const APT = [[0xe2d6c2, 0xf2ead8, 2.9], [0xd8b4a4, 0xf0e6da, 3], [0xd8d4c8, 0xf4f0e8, 3.2], [0xdccfa8, 0xf4eeda, 2.9], [0xc4ced4, 0xeef2f4, 3.1]].map(([w, t, b], i) => ARCH.facade({style:'punched', wall:w, trim:t, frame:i % 2 ? 0x4a5258 : 0xe8ecee, glass:0xbcd0d8, roof:0x9a968c, bay:b, floor:3.05, ground:0.4, margin:0.7, w:i % 2 ? 1.9 : 1.6, h:1.6, sill:0.85, depth:0.26, fw:0.06, nx:i % 2 ? 3 : 2, ny:1, parapet:0.8, bands:1, sills:1, tex:i === 1 ? 'brick' : 'stucco', tile:3}));   // flats: windows set into the walls, rooms and curtains behind the glass
    // curtain walls: mullions, spandrels at every floor, the sky reflected panel by panel, offices lit here and there
    const glassT = (tint, sky) => T(256, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, sky); gr.addColorStop(0.55, tint); gr.addColorStop(1, sky); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) { g.fillStyle = `rgba(${rand(200, 255) | 0},${rand(220, 255) | 0},255,${rand(0, 0.16).toFixed(2)})`; g.fillRect(c * 32, r * 32, 32, 26); if (Math.random() < 0.05) { g.fillStyle = 'rgba(255,240,200,.35)'; g.fillRect(c * 32 + 2, r * 32 + 2, 28, 22); } }
      g.fillStyle = 'rgba(30,40,50,.55)'; for (let r = 0; r < 16; r++) g.fillRect(0, r * 32 + 26, w, 6); g.fillStyle = 'rgba(220,228,236,.75)'; for (let c = 0; c <= 8; c++) g.fillRect(c * 32 - 1, 0, 2, h); });
    const GLO = [{style:'curtain', wall:0xb8c4cc, trim:0xd4dce2, frame:0x2e3a44, glass:0xc4dcea, span:0x6a8ca4, bay:1.55, floor:3.9, fin:0.24, refl:0.82}, {style:'punched', wall:0xd6ccb8, trim:0xe8e0d0, frame:0x33383c, glass:0xc4d6de, span:0x8a8272, bay:3.1, floor:3.9, w:2.2, h:2.75, sill:0.55, depth:0.55, refl:0.55, tex:'stone', tile:4, nx:2, ny:1, bands:1}, {style:'ribbon', wall:0xd2d8dc, trim:0xe6eaec, frame:0x39424a, glass:0xbcd8e2, span:0xa8b4bc, bay:1.55, floor:3.9, h:2.0, sill:0.95, depth:0.35, refl:0.7}, {style:'curtain', wall:0xb49a78, trim:0xd8c4a0, frame:0x4a3826, glass:0xe0d8c4, span:0x8a6a48, bay:1.55, floor:3.9, fin:0.34, refl:0.7}, {style:'punched', wall:0x9aa8ae, trim:0xc4ced2, frame:0x2a3236, glass:0xc8dce2, span:0x5a686e, bay:3.1, floor:3.9, w:2.35, h:3.0, sill:0.4, depth:0.42, refl:0.65, tex:'concrete', tile:5, nx:2, ny:1, bands:0}];
    const glm = (i, o) => ARCH.facade(Object.assign({roof:0x9a9c9a, ground:0, margin:0.55, fw:0.055, parapet:1.1, room:'office'}, GLO[i], o)), GL = GLO.map((o, i) => glm(i, {}));
    const tileT = (base) => T(128, 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { const gr = g.createLinearGradient(x, 0, x + 8, 0); gr.addColorStop(0, 'rgba(0,0,0,.35)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = gr; g.fillRect(x, 0, 8, h); } for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, y, w, 1); } noiseOverlay(g, w, h, 0.08, 1); });
    const tileG = M(tileT('#55585c'), {roughness:0.7}), tileY = M(tileT('#d8a42a'), {roughness:0.45, metalness:0.15}), tileB = M(tileT('#22407a'), {roughness:0.45, metalness:0.1}), tileGn = M(tileT('#2c6a50'), {roughness:0.5});
    const brickG = M(T(128, 64, (g, w, h) => { g.fillStyle = '#7d7f80'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) { g.fillStyle = pick(['#8a8c8d', '#74777a', '#82847f', '#6e7174']); g.fillRect(x, y, 15, 7); } noiseOverlay(g, w, h, 0.1, 1); }));
    const redW = M(T(128, 64, (g, w, h) => { g.fillStyle = '#9c2a1c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 2); for (let i = 0; i < 12; i++) { g.fillStyle = 'rgba(60,20,10,.15)'; g.fillRect(rand(0, w), 0, rand(2, 6), h); } }), {roughness:0.9}), red = toon(0xa8241a, {roughness:0.6}), white = toon(0xece8de, {roughness:0.7}), gold = toon(0xe0b040, {metalness:0.7, roughness:0.3});
    const conc = M(T(64, 64, (g) => { g.fillStyle = '#b0aca4'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.12, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, 30, 64, 2); }), {roughness:0.9}), water = (() => { const m = waterMat(); m.userData.clean = true; m.color.copy(lin(0x6aa0c0)); m.map.repeat.set(8, 6); return m; })();
    const shopT = T(1024, 128, (g, w, h) => { g.scale(2, 2); w = 512; h = 64; g.fillStyle = '#e8e2d6'; g.fillRect(0, 0, w, h); const S = ['超市', '药店', '银行', '面馆', '咖啡', '书店', '花店', '饺子']; for (let i = 0; i < 8; i++) { const x = i * 64; g.save(); g.translate(x + 3, 3); SIGNART.fasciaDraw(g, S[i], {bg:pick(['#c8203a', '#1d5fb0', '#2f8a3a', '#e8a010', '#6a3a8a']), fg:'#ffffff', style:'modern', font:'"Noto Sans SC", sans-serif'}, 58, 19); g.restore(); g.fillStyle = '#2a3440'; g.fillRect(x + 6, 24, 52, 38); g.fillStyle = 'rgba(255,226,160,.6)'; g.fillRect(x + 8, 26, 48, 34); g.fillStyle = '#e8e2d6'; g.fillRect(x + 31, 24, 2, 38); } });
    const shopM = M(shopT, {emissive:0x403020, emissiveIntensity:0.4}), road = M(T(64, 64, (g) => { g.fillStyle = '#4a4a4e'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.15, 1); g.fillStyle = '#e6e4d8'; g.fillRect(31, 0, 2, 30); }), {roughness:0.95});
    const prism = (() => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0, 0.5); s.lineTo(-0.5, 0); const g = new THREE.ExtrudeGeometry(s, {depth:1, bevelEnabled:false}); g.translate(0, 0, -0.5); return g; })();
    // a hip roof with up-turned eaves: a flared, four-sided cone
    const hip = (() => { const g = new THREE.LatheGeometry([new THREE.Vector2(1.0, 0), new THREE.Vector2(0.86, 0.16), new THREE.Vector2(0.6, 0.42), new THREE.Vector2(0.3, 0.78), new THREE.Vector2(0.02, 1)], 4); g.rotateY(Math.PI / 4); return g; })();
    const gr = (x0, x1, z0, z1, m, y) => plane(x0, x1, z0, z1, m, y, false);
    // ---------- hutongs: real courtyard blocks (siheyuan) — a main hall on the north side, wings east and west, a gate wall on the alley with a red door, a tree in the yard — mixed with a few 3–5 storey brick blocks, along a grid of alleys and tree-lined streets with traffic
    const pave = surf('paving', 1, 1, {color:0x7e7c76}), alley = M(T(64, 64, (g) => { g.fillStyle = '#6c6a66'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.16, 1); for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(40,36,30,.12)'; g.beginPath(); g.ellipse(rand(0, 64), rand(0, 64), rand(4, 12), rand(3, 8), 0, 0, 7); g.fill(); } }), {roughness:0.95});
    { const aT = T(256, 256, (g, w, h) => { g.fillStyle = '#6c6a64'; g.fillRect(0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) { const x = c * 32 + (r % 2) * 16, y = r * 16; g.fillStyle = `hsl(35,${rand(2, 6) | 0}%,${rand(38, 50) | 0}%)`; g.fillRect(x + 1, y + 1, 30, 14); } for (let i = 0; i < 10; i++) { g.fillStyle = 'rgba(30,26,22,.15)'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(10, 40), rand(6, 20), 0, 0, 7); g.fill(); } noiseOverlay(g, w, h, 0.1, 1); });
      const AG = (x0, x1, z0, z1) => { const t = aT.clone(); t.needsUpdate = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set((x1 - x0) / 6, (z1 - z0) / 6); gr(x0, x1, z0, z1, M(t, {roughness:0.95}), 0.002); };
      AG(-345, -82, -455, 505); AG(-82, -80, -455, -150); AG(-82, -80, -80, 505); AG(-80, 315, 80, 505); AG(-80, 4, -455, -150); AG(4, 315, -455, -80); }
    for (const m of [alley]) m.map.repeat.set(1, 1);
    const inPlay = (x, z) => x > -86 && x < 52 && z > -86 && z < 86, lakeZ = (x, z) => x > -86 && x < 8 && z < -64 && z > -154, towers = () => false, jing = (x, z) => Math.hypot((x + 10) / 78, (z - 262) / 52) < 1, fc = (x, z) => x > -130 && x < 110 && z > 300 && z < 500, mall = (x, z) => (x > 120 && x < 290 && z > 20 && z < 190) || (z > -372 && z < -288) || (x > 100 && x < 330 && z > 160 && z < 330);
    const rail = (x, z) => (z > 102 && z < 132) || (x > 6 && x < 29 && z < -84) || (x > -142 && x < -80 && z > -168 && z < 168) || (x > -99 && x < -80);
    const blocked = (x, z, r = 14) => [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([a, b]) => rail(x + a, z + b) || inPlay(x + a, z + b) || lakeZ(x + a, z + b) || towers(x + a, z + b) || jing(x + a, z + b) || fc(x + a, z + b) || mall(x + a, z + b));
    const yardTrees = [];
    const court = (cx, cz) => { const W = rand(22, 26), D = rand(22, 26), h = rand(3.2, 3.6), rh = rand(2.2, 2.6), rot = Math.random() < 0.5 ? 0 : Math.PI; // a 2x mirrored layout keeps variety
      const part = (x, z, w, d, along) => { add('wall', brickG, BX, x, h / 2, z, 0, w, h, d); if (along) { add('roof', tileG, prism, x, h - 0.05, z, 0, d + 1.4, rh * 2, w + 0.8); add('ridge', toon(0x3a3c40), BX, x, h - 0.05 + rh, z, 0, w + 1.0, 0.32, 0.36); } else { add('roof', tileG, prism, x, h - 0.05, z, Math.PI / 2, d + 0.8, rh * 2, w + 1.4); add('ridge', toon(0x3a3c40), BX, x, h - 0.05 + rh, z, 0, 0.36, 0.32, d + 1.0); } };
      const s = rot ? -1 : 1; part(cx, cz - s * (D / 2 - 3.5), W - 1, 7, true); part(cx - W / 2 + 3, cz, 5.5, D - 14, false); part(cx + W / 2 - 3, cz, 5.5, D - 14, false);
      add('cwall', brickG, BX, cx, 1.4, cz + s * (D / 2 - 0.3), 0, W - 1, 2.8, 0.6); add('ccap', tileG, BX, cx, 2.9, cz + s * (D / 2 - 0.3), 0, W - 0.6, 0.3, 1.0);
      const gx = cx + rand(-W * 0.3, W * 0.3); add('gate', red, BX, gx, 1.25, cz + s * (D / 2 + 0.02), 0, 1.7, 2.5, 0.1); add('gater', tileG, prism, gx, 2.9, cz + s * (D / 2), Math.PI / 2, 1.6, 1.4, 2.6);
      if (Math.random() < 0.8) yardTrees.push([cx + rand(-3, 3), cz + rand(-2, 3) * s]); };
    const lowrise = (cx, cz) => { const w = rand(18, 30), d = rand(12, 16), fl = 3 + (Math.random() * 3 | 0), h = fl * 3.2, st = pick([0, 1, 3]); add('apt' + st, APT[st], tbox(w, h, d, 16, 12), cx, h / 2, cz); add('lrc', conc, BX, cx, h + 0.25, cz, 0, w + 0.4, 0.5, d + 0.4); add('tank', toon(0x9aa0a6, {metalness:0.4}), CY, cx + w * 0.3, h + 1.4, cz, 0, 1.2, 2.4, 1.2); };
    const STREETX = [-130, -230, -330, 110, 230], STREETZ = [-150, -260, -380, 150, 240, 380];
    const onStreet = (x, z, m = 22) => STREETX.some(sx => Math.abs(x - sx) < m) || STREETZ.some(sz => Math.abs(z - sz) < m);
    for (let x = -330; x < 300; x += 30) for (let z = -440; z < 490; z += 29) { const px = x + rand(-1.5, 1.5), pz = z + rand(-1.5, 1.5); if (blocked(px, pz) || onStreet(px, pz) || Math.random() < 0.06) continue; if ((Math.abs(px) > 120 || Math.abs(pz) > 250 ? Math.random() < 0.22 : Math.random() < 0.08) && !onStreet(px, pz, 26)) lowrise(px, pz); else court(px, pz); }
    // ---------- the city just past the west and north edges: a boundary fence, a pavement, a two-way street with cars, buses, scooters and cyclists, a row of two-storey shophouses with flats behind; tree pits along the kerbs
    { const PLY = new THREE.PlaneGeometry(1, 1); PLY.rotateX(-Math.PI / 2); const curbM = toon(0xb8b2a6, {roughness:0.85}), soilM = M(T(64, 64, (g) => { g.fillStyle = '#4a3626'; g.fillRect(0, 0, 64, 64); for (let i = 0; i < 120; i++) { g.fillStyle = pick(['#5a4430', '#3a2a1e', '#6a5038', '#2e2218']); g.fillRect(rand(0, 64), rand(0, 64), rand(1, 3), rand(1, 3)); } for (let i = 0; i < 14; i++) { g.fillStyle = 'rgba(90,120,50,.7)'; g.fillRect(rand(0, 64), rand(0, 64), 2, 3); } }), {roughness:1});
      const grateM = M(T(64, 64, (g) => { g.clearRect(0, 0, 64, 64); g.strokeStyle = '#26282a'; g.lineWidth = 3; g.strokeRect(2, 2, 60, 60); for (let r = 8; r < 32; r += 6) { g.beginPath(); g.arc(32, 32, r, 0, 7); g.stroke(); } for (let a = 0; a < 16; a++) { g.beginPath(); g.moveTo(32 + Math.cos(a / 16 * 6.283) * 8, 32 + Math.sin(a / 16 * 6.283) * 8); g.lineTo(32 + Math.cos(a / 16 * 6.283) * 31, 32 + Math.sin(a / 16 * 6.283) * 31); g.stroke(); } }), {transparent:true, alphaTest:0.4, metalness:0.6, roughness:0.5});
      pitB = (x, z, s = 1.6) => { add('pits', soilM, BX, x, 0.05, z, 0, s - 0.2, 0.06, s - 0.2); add('pitg', grateM, PLY, x, 0.1, z, 0, s - 0.25, 1, s - 0.25); for (const [a, b, w, d] of [[0, s / 2, s, 0.16], [0, -s / 2, s, 0.16], [s / 2, 0, 0.16, s], [-s / 2, 0, 0.16, s]]) add('pitc', curbM, BX, x + a, 0.08, z + b, 0, w, 0.16, d); };
      const lampM2 = toon(0x3a4048, {metalness:0.6}), lampH2 = toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.6});
      const lamp = (x, z, ox) => { add('lp2', lampM2, CY, x, 3.5, z, 0, 0.09, 7, 0.09); add('la2', lampM2, BX, x + ox * 0.7, 6.9, z, 0, 1.4, 0.08, 0.08); add('lh2', lampH2, BX, x + ox * 1.3, 6.8, z, 0, 0.6, 0.12, 0.3); };
      const kerb = (x0, x1, z0, z1) => add('kerb', curbM, BX, (x0 + x1) / 2, 0.08, (z0 + z1) / 2, 0, Math.max(0.2, x1 - x0), 0.16, Math.max(0.2, z1 - z0));
      const roadT = (along) => { const t = T(128, 128, (g) => { g.fillStyle = '#3c3c40'; g.fillRect(0, 0, 128, 128); noiseOverlay(g, 128, 128, 0.12, 1); g.fillStyle = '#e8e6da'; for (let y = 0; y < 128; y += 32) g.fillRect(62, y, 4, 18); g.fillStyle = '#d8d4c4'; g.fillRect(3, 0, 2, 128); g.fillRect(123, 0, 2, 128); }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
      const strip = (x0, x1, z0, z1, along) => { const t = roadT(); const L = along === 'z' ? z1 - z0 : x1 - x0; t.repeat.set(1, L / 12); const m = new THREE.Mesh(new THREE.PlaneGeometry(along === 'z' ? x1 - x0 : z1 - z0, L), M(t, {roughness:0.95})); m.rotation.x = -Math.PI / 2; if (along === 'x') m.rotation.z = Math.PI / 2; m.position.set((x0 + x1) / 2, 0.035, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };
      // west street (x -97 .. -86) running north-south past the play area and Houhai; north street (z -97 .. -86) running east from the north-east corner
      strip(-97, -86, -455, 505, 'z'); strip(29.5, 315, -97, -86, 'x'); strip(12, 23, -455, -103.5, 'z');
      kerb(-86.1, -85.9, -455, 505); kerb(-97.1, -96.9, -455, 505); kerb(29.5, 315, -86.1, -85.9); kerb(29.5, 315, -97.1, -96.9); kerb(11.9, 12.1, -455, -103.5); kerb(22.9, 23.1, -455, -103.5);
      // the north street bends round the north-east corner and runs on northwards beside Houhai: a quarter-circle of road with kerbs and a dashed centre line
      { const C = [29.5, -103.5], R0 = 6.5, R1 = 17.5, N = 24, pos = [], uv = [], idx = [], rt = roadT(); rt.repeat.set(1, 1);
        for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a);
          for (const [r, u] of [[R1, 0], [R0, 1]]) { pos.push(C[0] - ca * r, 0.036, C[1] + sa * r); uv.push(u, i / N * (Math.PI / 2 * 12) / 12); } }
        for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, M(rt, {roughness:0.95, side:THREE.DoubleSide})); m.receiveShadow = true; scene.add(m);
        for (let i = 0; i < N; i++) { const a = (i + 0.5) / N * Math.PI / 2; for (const r of [R0 - 0.1, R1 + 0.1]) add('kerb', curbM, BX, C[0] - Math.cos(a) * r, 0.08, C[1] + Math.sin(a) * r, a, 0.2, 0.16, r * Math.PI / 2 / N + 0.05); } }
      for (let z = -440; z < 500; z += 11) { if (Math.abs(z - (-90)) < 9) continue; pitB(-100, z + rand(-0.5, 0.5)); if (z < -150 || z > -78) pitB(-83.2, z + 5); }
      for (let x = 36; x < 312; x += 11) { pitB(x, -100); pitB(x + 5, -83.2); }
      for (let z = -440; z < -112; z += 11) { pitB(26.2, z); pitB(9.8, z + 5); }
      for (let z = -440; z < 500; z += 24) { lamp(-97.6, z, 1); lamp(-85.4, z + 12, -1); }
      for (let x = 40; x < 312; x += 24) { lamp(x, -97.6, 0); lamp(x + 12, -85.4, 0); }
      for (let z = -440; z < -110; z += 24) { lamp(23.6, z, -1); lamp(11.4, z + 12, 1); }
      // zebra crossings
      for (const zc of [-30, 40]) for (let k = 0; k < 6; k++) add('zebra', toon(0xf0eee6), BX, -95.5 + k * 1.9, 0.045, zc, 0, 1.0, 0.02, 3.2);
      // boundary fence along the west and north-east edges of the play area: stone pillars with dark iron bars between them
      const pillarM = toon(0xc8c2b6, {roughness:0.8}), ironM = toon(0x2a2e32, {metalness:0.6, roughness:0.4});
      const fence = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 6)), a = Math.atan2(x1 - x0, z1 - z0);
        for (let i = 0; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add('fpil', pillarM, BX, x, 0.9, z, 0, 0.5, 1.8, 0.5); add('fpcap', pillarM, BX, x, 1.86, z, 0, 0.62, 0.12, 0.62); }
        for (const y of [0.3, 1.45]) add('frail', ironM, BX, (x0 + x1) / 2, y, (z0 + z1) / 2, a, 0.05, 0.05, L);
        for (let k = 0; k <= L / 0.18; k++) { const t = k * 0.18 / L, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; add('fbar2', ironM, BX, x, 0.85, z, 0, 0.03, 1.3, 0.03); add('ftip', ironM, CO, x, 1.58, z, 0, 0.035, 0.12, 0.035); } };
      fence(-80.4, -67.6, -80.4, 66); fence(-80.4, 73.6, -80.4, 80); fence(6, -80.4, 46, -80.4); fenceB = fence;
      // shophouses: two storeys of grey brick, a shop with a coloured sign below, windows with red frames above, a grey tiled roof; flats rising behind
      const SIGNS = [['便利店', '#c8302a'], ['面馆', '#2a6a3a'], ['药店', '#2a7a5a'], ['茶馆', '#6a3a1a'], ['水果店', '#d8801a'], ['理发店', '#2a4a8a'], ['书店', '#5a2a6a'], ['五金店', '#3a4a5a'], ['包子铺', '#a8281e'], ['花店', '#c84a7a']];
      const shopF = SIGNS.map(([t, c]) => M(T(512, 448, (g, w, h) => { g.scale(2, 2); w = 256; h = 224; g.fillStyle = '#8a8680'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) for (let x = (y / 8) % 2 * 8; x < w; x += 16) { g.fillStyle = `hsl(30,4%,${rand(46, 58) | 0}%)`; g.fillRect(x + 1, y + 1, 14, 6); }
        for (const x of [36, 150]) { g.fillStyle = '#8a1c14'; g.fillRect(x - 4, 22, 78, 68); g.fillStyle = '#2a3a48'; g.fillRect(x, 26, 70, 60); const gr = g.createLinearGradient(x, 26, x + 70, 86); gr.addColorStop(0, 'rgba(180,205,225,.55)'); gr.addColorStop(1, 'rgba(60,80,100,.1)'); g.fillStyle = gr; g.fillRect(x, 26, 70, 60); g.fillStyle = '#8a1c14'; g.fillRect(x + 33, 26, 4, 60); g.fillStyle = '#d8d8d4'; g.fillRect(x + 6, 90, 28, 14); }
        g.save(); g.translate(8, 108); BRAND.draw(g, t, {city:'china', seed:t.length, bg:c}, w - 16, 32); g.restore(); g.textAlign = 'center';
        g.fillStyle = '#20262c'; g.fillRect(14, 142, w - 28, 82); const gl = g.createLinearGradient(0, 142, 0, 224); gl.addColorStop(0, 'rgba(255,230,170,.75)'); gl.addColorStop(1, 'rgba(200,160,100,.35)'); g.fillStyle = gl; g.fillRect(18, 146, w - 36, 78); g.fillStyle = 'rgba(40,40,40,.6)'; for (let x = 18; x < w - 18; x += 44) g.fillRect(x, 146, 3, 78); g.fillStyle = 'rgba(90,60,40,.8)'; for (let k = 0; k < 6; k++) g.fillRect(30 + k * 34, 186, 22, 30); noiseOverlay(g, w, h, 0.05, 1); }), {roughness:0.85}));
      const brickW = M(T(64, 64, (g) => { g.fillStyle = '#8a8680'; g.fillRect(0, 0, 64, 64); for (let y = 0; y < 64; y += 8) for (let x = (y / 8) % 2 * 8; x < 64; x += 16) { g.fillStyle = `hsl(30,4%,${rand(44, 56) | 0}%)`; g.fillRect(x + 1, y + 1, 14, 6); } }), {roughness:0.9});
      const awn = [0xc8302a, 0x2a6aa8, 0x2f8a4a, 0xe8a020].map(c => toon(c, {roughness:0.7}));
      let k = 0;
      for (let z = -150; z < 150; z += 13) { const w = 12, d = 10, h = 7, x = -109; if (Math.abs(z - -30) < 5 || Math.abs(z - 40) < 5) { add('alley', curbM, BX, x, 0.03, z, 0, 10, 0.04, 3.2); continue; }
        add('shb', brickW, BX, x, h / 2, z, 0, d, h, w); add('shf' + (k % SIGNS.length), shopF[k % SIGNS.length], BX, x + d / 2 + 0.03, h / 2, z, 0, 0.06, h, w - 0.4); add('shr', tileG, hip, x, h + 0.02, z, 0, d * 0.62, 2.6, w * 0.6);
        add('awn' + (k % 4), awn[k % 4], BX, x + d / 2 + 0.9, 3.15, z, 0, 1.8, 0.1, w - 1.2); add('acu', toon(0xe8ecee), BX, x + d / 2 + 0.25, 5.6, z + rand(-3, 3), 0, 0.4, 0.5, 0.8);
        if (k % 2 === 0) { const fl = 7 + (Math.random() * 6 | 0), hh = fl * 3.1, st = k % APT.length; add('apt' + st, APT[st], tbox(14, hh, 18, 16, 12), -128, hh / 2, z + 6, 0); add('aptr', conc, BX, -128, hh + 0.3, z + 6, 0, 14.4, 0.6, 18.4); for (let f = 1; f < fl; f++) add('balc', toon(0xe8e4dc), BX, -120.6, f * 3.1 + 0.5, z + 6, 0, 0.9, 1.0, 16); }
        k++; }
      // dynamic traffic on the two streets: cars, buses and scooters in both lanes; cyclists close to the kerb
      cityTraffic = [];
      for (let i = 0; i < 14; i++) { const westSt = i < 9, dir = i % 2 ? 1 : -1, bus = i % 5 === 3; const v = makeVehicle(bus ? 'bus' : pick(['sedan', 'suv', 'sedan', 'scooter', 'pickup']), bus ? 0x2a7ad0 : pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0x2f8a4a]), {lod:1}); scene.add(v.g);
        cityTraffic.push({g:v.g, westSt, dir, lane:westSt ? -91.5 - dir * 2.7 : 2.7, t:westSt ? rand(-440, 490) : rand(0, NPATH), sp:bus ? 8 : rand(9, 13)}); }
      for (let i = 0; i < 6; i++) { const westSt = i < 4, dir = i % 2 ? 1 : -1, b = makeVehicle('bike', pick([0x2a8a4a, 0xf2c400, 0x1d5fb0, 0xc8302a]), {lod:1}); scene.add(b.g); const o = outfit(pick(['student', 'uni', 'worker', 'business'])); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); o.hair = 0x0d0b0a; const c = makeChar(o); scene.add(c.root);
        cityTraffic.push({g:b.g, c, bike:true, westSt, dir, lane:westSt ? -91.5 - dir * 4.6 : 4.6, t:westSt ? rand(-440, 490) : rand(0, NPATH), sp:rand(4, 5.5)}); }
      for (let i = 0; i < 8; i++) { const o = outfit(pick(['student', 'uni', 'business', 'retiree', 'grandpa', 'grandma', 'worker'])); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); const c = makeChar(o); scene.add(c.root); const x = i % 2 ? -101.8 : -98.6;
        cityTraffic.push({g:null, c, walk:true, westSt:true, dir:Math.random() < 0.5 ? 1 : -1, lane:x, t:rand(-140, 140), sp:rand(1.0, 1.5)}); }
    }
    // streets: asphalt with lane lines and kerbs, double rows of trees, lamp posts, cars and buses moving along them
    const st = M(T(64, 64, (g) => { g.fillStyle = '#3e3e42'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.14, 1); g.fillStyle = '#e8e6da'; g.fillRect(0, 31, 28, 1.5); g.fillRect(0, 15, 64, 0.8); g.fillRect(0, 47, 64, 0.8); g.fillStyle = '#e8c840'; g.fillRect(0, 1, 64, 1.5); g.fillRect(0, 61.5, 64, 1.5); }), {roughness:0.95});
    const street = (x0, x1, z0, z1, alongX) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(alongX ? x1 - x0 : z1 - z0, alongX ? z1 - z0 : x1 - x0), M(st.map.clone(), {roughness:0.95})); m.material.map.needsUpdate = true; m.material.map.repeat.set((alongX ? x1 - x0 : z1 - z0) / 10, 1); m.rotation.x = -Math.PI / 2; if (!alongX) m.rotation.z = Math.PI / 2; m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); };
    for (const sx of STREETX) street(sx - 9, sx + 9, -455, 505, false); for (const sz of STREETZ) street(-345, 315, sz - 9, sz + 9, true);
    const lampM = toon(0x50565c, {metalness:0.5}), lampH = toon(0xfff2d0, {emissive:0xffe0a0, emissiveIntensity:0.6});
    for (const sx of STREETX) for (let z = -440; z < 500; z += 18) { if (blocked(sx, z, 0) || STREETZ.some(sz => Math.abs(z - sz) < 12)) continue; for (const e of [-1, 1]) { yardTrees.push([sx + e * 11, z, 1]); if ((z / 18 | 0) % 2 === 0) { add('lp', lampM, BX, sx + e * 9.6, 4, z + 7, 0, 0.16, 8, 0.16); add('lh', lampH, BX, sx + e * 8.8, 8, z + 7, 0, 1.6, 0.2, 0.4); } } }
    for (const sz of STREETZ) for (let x = -340; x < 310; x += 18) { if (blocked(x, sz, 0) || STREETX.some(sx => Math.abs(x - sx) < 12)) continue; for (const e of [-1, 1]) { yardTrees.push([x, sz + e * 11, 1]); if ((x / 18 | 0) % 2 === 0) { add('lp', lampM, BX, x + 7, 4, sz + e * 9.6, 0, 0.16, 8, 0.16); add('lh', lampH, BX, x + 7, 8, sz + e * 8.8, 0, 0.4, 0.2, 1.6); } } }
    streetCars = []; for (let i = 0; i < 36; i++) { const alongX = i % 2 === 0, line = alongX ? pick(STREETZ) : pick(STREETX), dir = Math.random() < 0.5 ? 1 : -1, bus = Math.random() < 0.12; const v = makeVehicle(bus ? 'bus' : pick(['sedan', 'suv', 'sedan', 'scooter']), bus ? 0x2a7ad0 : pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020]), {lod:1}); scene.add(v.g); streetCars.push({v, alongX, line, dir, t:rand(alongX ? -340 : -450, alongX ? 310 : 500), sp:bus ? 9 : rand(10, 15), off:dir * (bus ? 5.5 : pick([2.2, 5.5]))}); }
    // trees: scholar trees in the yards, double rows along the streets, a few poplars, all with a dark summer green
    yardTrees.forEach(([x, z, street]) => { const pop = !street && Math.random() < 0.15, t = pop ? VEG.tree({h:rand(12, 15), r:rand(1.4, 1.8), kind:'tall', tr:0.22, mat:VEG.bloom(0x6a9446), mat2:VEG.bloom(0x5a8a3c), sprigs:0, limbs:0, lobes:3}) : VEG.tree({h:rand(6.5, 9), r:rand(2.4, 3.2), tr:0.28, mat:VEG.bloom(pick([0x5e8a3c, 0x6e9a44, 0x4e7a32])), mat2:VEG.bloom(0x7aa050), sprigs:0, limbs:0, lobes:4}); t.rotation.y = rand(0, 6); t.position.set(x, 0, z); bake(t); if (pitB) pitB(x, z, pop ? 1.3 : 1.7); });
    // ---------- Houhai to the north, stone embankments, weeping willows; the Drum Tower (red, grey tiles) and the Bell Tower (grey stone, green tiles)
    gr(-82, 4, -150, -80, water, WD); embank(-82, -150, -82, -80, 1); embank(4, -150, 4, -80, -1); embank(-82, -150, 4, -150, 1); embank(-82, -80, -78, -80, -1); embank(-2, -80, 4, -80, -1);
    railing(-82.55, -150.5, -82.55, -80, null, true); railing(4.55, -150.5, 4.55, -80, null, true); railing(-82.5, -150.55, 4.5, -150.55, null, true);
    for (let z = -144; z < -84; z += 11) for (const x of [-84.2, 8.5]) willow(x, z + rand(-1.5, 1.5), rand(0.85, 1.0));
    boats = []; for (let i = 0; i < 3; i++) { const b = boat(i % 2); boats.push({b, a:i * 2.1, cx:-39, cz:-115, rx:rand(24, 32), rz:rand(18, 26), sp:rand(0.035, 0.05) * (i % 2 ? 1 : -1), y:WD + 0.05}); }
    // two circles of friends out of class: on the pavement where the walk begins and in the hutong's main lane
    pals = [[25.4, 54.6, 0.5], [-4.6, -4.7, 2.1]].map(([x, z, a0], n) => { const L = [['student', true], ['uni', false], ['student', false], ['uni', true]].map(([k, f], i) => { const o = outfit(k, f); o.hair = 0x0d0b0a; const c = makeChar(o), a = a0 + i * Math.PI / 2 + (i % 2 ? 0.22 : -0.12), r = 0.86 + 0.08 * (i % 3); c.root.position.set(x + Math.sin(a) * r, 0, z + Math.cos(a) * r); c.root.rotation.y = a + Math.PI + (i % 2 ? 0.16 : -0.14); scene.add(c.root); return c; }); E.circle(x, z, 1.25); return {x, z, L, t:n, sp:n, near:false}; });
    walkers = []; for (let i = 0; i < 8; i++) { const o = outfit(pick(['student', 'uni', 'business', 'retiree', 'grandpa', 'grandma'])); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc, 0xd8b090]); if (o.hair !== undefined && !/retiree|grandpa|grandma/.test('')) o.hair = Math.random() < 0.8 ? 0x0d0b0a : o.hair; const c = makeChar(o); const x = i % 2 ? 6.5 : -83.4; c.root.position.set(x, 0, rand(-145, -86)); scene.add(c.root); walkers.push({c, x, z:c.root.position.z, dir:Math.random() < 0.5 ? 1 : -1, sp:rand(1.0, 1.5)}); }
    const hall = (x, z, w, d, h0, base, roofM, tiers = 2) => { add('hb' + base.uuid, base, BX, x, h0 / 2, z, 0, w, h0, d); add('hbt', white, BX, x, h0 + 0.3, z, 0, w + 1.2, 0.6, d + 1.2);
      for (let k = -3; k <= 3; k++) for (const e of [-1, 1]) add('hcol', red, CY, x + k * w / 7.2, h0 + 3.6, z + e * d * 0.38, 0, 0.4, 6.6, 0.4); add('hcore', red, BX, x, h0 + 3.6, z, 0, w * 0.82, 6.6, d * 0.62);
      for (let t = 0; t < tiers; t++) { const y = h0 + 6.9 + t * 5.2, s = 1 - t * 0.2; add('hroof' + roofM.uuid, roofM, hip, x, y, z, 0, w * 0.86 * s, 5.2 * (t === tiers - 1 ? 1.1 : 0.7), d * 1.15 * s); if (t < tiers - 1) add('hcore', red, BX, x, y + 2.6, z, 0, w * 0.6 * s, 3.4, d * 0.48 * s); }
      add('hgold', gold, SP, x, h0 + 6.9 + (tiers - 1) * 5.2 + 5.6, z, 0, 0.5, 0.7, 0.5); };
    // ---------- Jingshan hill with its pavilion, the Forbidden City (moat, red walls with yellow caps, corner towers, halls on white marble terraces)
    { const hill = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), M(T(128, 128, (g, w, h) => { g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = pick(['#4a6a2e', '#6a8a42', '#3e5a28', '#7a9a50']); g.beginPath(); g.arc(rand(0, w), rand(0, h), rand(2, 6), 0, 7); g.fill(); } }), {roughness:1}));
      { const P3 = hill.geometry.attributes.position; for (let i = 0; i < P3.count; i++) { const px = P3.getX(i), py = P3.getY(i), pz = P3.getZ(i), n = Math.sin(px * 9 + pz * 5) * 0.05 + Math.sin(px * 17 - pz * 13) * 0.03; P3.setXYZ(i, px * (1 + n), py * (1 + n * 1.5), pz * (1 + n)); } hill.geometry.computeVertexNormals(); }
      hill.scale.set(70, 42, 45); hill.position.set(-10, -2, 262); scene.add(hill);
      for (let i = 0; i < 70; i++) { const a = rand(0, 6.283), r = Math.sqrt(rand(0.05, 0.92)), hx = Math.cos(a) * r * 70, hz = Math.sin(a) * r * 45, hy = 42 * Math.sqrt(Math.max(0, 1 - r * r)) - 2.5; if (r < 0.25) continue; const t = VEG.tree({h:rand(6, 9), r:rand(2.6, 3.4), tr:0.3, mat:VEG.bloom(pick([0x4e7a32, 0x5e8a3c, 0x3e6a2a])), mat2:VEG.bloom(0x6a9446), sprigs:0, limbs:0, lobes:4}); t.position.set(-10 + hx, hy, 262 + hz); bake(t); } hall(-10, 262, 12, 12, 40, white, tileY, 3); for (const e of [-1, 1]) hall(-10 + e * 34, 262, 7, 7, 22, white, tileGn, 2); }
    // ---------- Nanhu (South Lake): the park the city made of an old coal-mining area — a wide lake, an island with a pagoda, willows on the shore
    { const lw = waterMat(); lw.userData.clean = true; lw.color.copy(lin(0x6aa8c8)); lw.map.repeat.set(200 / 16, 160 / 16); gr(-110, 90, 320, 480, lw, 0.03); gr(-40, 20, 380, 420, M(T(64, 64, (g) => { g.fillStyle = '#5a7a3a'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.15, 2); }), {roughness:1}), 0.05); hall(-10, 400, 10, 10, 3, white, tileGn, 3); for (let i = 0; i < 3; i++) { const b = boat(i % 2); boats.push({b, a:i * 2.1, cx:-10, cz:400, rx:rand(62, 80), rz:rand(48, 60), sp:rand(0.02, 0.03), y:0.08}); }
      for (let k = 0; k < 40; k++) { const a = k / 40 * 6.283, x = -10 + Math.cos(a) * 106, z = 400 + Math.sin(a) * 86; const t = VEG.tree({h:rand(6, 7.5), r:rand(2.4, 2.9), kind:'wide', tr:0.3, color:0x9cc070, sprigs:10}); t.position.set(x, 0, z); bake(t); } }
    // ---------- the 2nd Ring Road: an elevated expressway on columns all round, lamp posts, green signs, traffic both ways
    const R = {x0:-345, x1:315, z0:-455, z1:505}, RY = 9;
    const deck = (x0, x1, z0, z1) => { add('deck', conc, BX, (x0 + x1) / 2, RY, (z0 + z1) / 2, 0, x1 - x0, 1.1, z1 - z0); const along = x1 - x0 > z1 - z0, L = along ? x1 - x0 : z1 - z0;
      for (const e of [-1, 1]) add('bar', conc, BX, along ? (x0 + x1) / 2 : (e > 0 ? x1 : x0) - e * 0.25, RY + 1.0, along ? (e > 0 ? z1 : z0) - e * 0.25 : (z0 + z1) / 2, 0, along ? L : 0.5, 1.0, along ? 0.5 : L);
      for (let t = 13; t < L; t += 28) { const px = along ? x0 + t : (x0 + x1) / 2, pz = along ? (z0 + z1) / 2 : z0 + t; add('pcap', conc, BX, px, RY - 1.1, pz, 0, along ? 2.4 : 14, 1.2, along ? 14 : 2.4); add('pcol', conc, CY, px, (RY - 1.6) / 2, pz, 0, 1.0, RY - 1.6, 1.0);
        if ((t / 28 | 0) % 2 === 0) { add('lamp', toon(0x8a8e94, {metalness:0.5}), BX, px, RY + 4.5, pz, 0, 0.16, 7.5, 0.16); add('lampa', toon(0xf4f0d8, {emissive:0xfff0c0, emissiveIntensity:0.5}), BX, px, RY + 8.3, pz, 0, along ? 0.4 : 3, 0.18, along ? 3 : 0.4); } }
      const lane = new THREE.Mesh(new THREE.PlaneGeometry(along ? L : 21, along ? 21 : L), new THREE.MeshStandardMaterial({map:road.map.clone(), roughness:0.95})); lane.material.map.needsUpdate = true; lane.material.map.wrapS = lane.material.map.wrapT = THREE.RepeatWrapping; lane.material.map.repeat.set(along ? L / 8 : 3, along ? 3 : L / 8); if (!along) lane.material.map.rotation = Math.PI / 2;
      lane.rotation.x = -Math.PI / 2; lane.position.set((x0 + x1) / 2, RY + 0.56, (z0 + z1) / 2); scene.add(lane); };
    deck(R.x0, R.x1, R.z1 - 11, R.z1 + 11); deck(R.x0, R.x1, R.z0 - 11, R.z0 + 11); deck(R.x0 - 11, R.x0 + 11, R.z0 + 11, R.z1 - 11); deck(R.x1 - 11, R.x1 + 11, R.z0 + 11, R.z1 - 11);
    const sign = (x, z, ry, lines) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(10, 2.6), stdMat({map:textTex(lines, {w:400, h:104, bg:'#0f6a3a', color:'#fff', size:30}), side:THREE.DoubleSide})); s.position.set(x, RY + 7, z); s.rotation.y = ry; scene.add(s); add('sp', toon(0x8a8e94, {metalness:0.5}), BX, x, RY + 3.5, z, 0, 0.3, 7, 0.3); };
    sign(-60, R.z1 - 8, 0, ['唐山 · 新华道', '南湖 Nanhu →']); sign(120, R.z0 + 8, Math.PI, ['唐山 · 建设路', '钢铁园区 Steel Park →']); sign(R.x0 + 8, 60, Math.PI / 2, ['唐山 · 卫国路', '凤凰山 Fenghuang Shan →']); sign(R.x1 - 8, -80, -Math.PI / 2, ['唐山 · 北新道', '港口 Port →']);
    ring2 = []; const per = [R.x1 - R.x0, R.z1 - R.z0]; for (let i = 0; i < 44; i++) { const v = makeVehicle(pick(['sedan', 'suv', 'sedan', 'pickup', 'sedan']), pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a, 0xe8b020, 0x2a6a4a]), {lod:1}); scene.add(v.g); ring2.push({v, side:i % 4, dir:i % 2 ? 1 : -1, t:Math.random(), sp:rand(14, 22) / per[i % 2], lane:(Math.random() < 0.5 ? 2.2 : 6.2)}); }
    ring2.R = R; ring2.RY = RY;
    // ---------- railway viaduct with a bullet train beyond the east side of the ring
    const RW = 345; add('rail', conc, BX, RW, 7, 0, 0, 10, 1.2, 1100); for (let z = -540; z < 540; z += 30) { add('rpier', conc, CY, RW, 3.2, z, 0, 1.4, 6.4, 1.4); add('rcap', conc, BX, RW, 6.1, z, 0, 9, 0.8, 2); }
    for (const e of [-1.6, 1.6]) add('rtrack', toon(0x5a5a5e, {metalness:0.6}), BX, RW + e, 7.7, 0, 0, 0.2, 0.15, 1100); for (let z = -540; z < 540; z += 50) { add('cat', toon(0x8a8e94, {metalness:0.5}), BX, RW + 4.6, 11, z, 0, 0.2, 7, 0.2); add('cat', toon(0x8a8e94, {metalness:0.5}), BX, RW + 2.4, 14.4, z, 0, 4.6, 0.15, 0.15); }
    { bullet = new THREE.Group(); const t = TRAINS.bullet(8); t.rotation.y = -Math.PI / 2; bullet.add(t); bullet.position.set(RW + 1.6, 7.78, -500); scene.add(bullet); }
    // ---------- residential compounds: rows of slab towers on shop podiums, rooftop machine rooms and water tanks, trees between them
    const compound = (cx, cz, nx, nz, rot) => { const w = rand(34, 46), d = rand(13, 15), h = rand(48, 96), st = pick([0, 1, 2, 3, 4]); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = cx + (i - (nx - 1) / 2) * (rot ? d + 26 : w + 18), z = cz + (j - (nz - 1) / 2) * (rot ? w + 18 : d + 26), hh = h + rand(-6, 6), W2 = rot ? d : w, D2 = rot ? w : d;
        add('apt' + st, APT[st], tbox(W2, hh, D2, 16, 12), x, hh / 2 + 6, z); add('pod', shopM, tbox(W2 + 6, 6, D2 + 6, 64, 6), x, 3, z); add('podr', conc, BX, x, 6.1, z, 0, W2 + 6.4, 0.3, D2 + 6.4);
        add('crown', white, BX, x, hh + 6 + 1.6, z, 0, W2 * 0.3, 3.2, D2 * 0.6); add('crownb', toon(0x8a3a2a), BX, x, hh + 6 + 0.25, z, 0, W2 + 0.6, 0.5, D2 + 0.6); add('tank', toon(0x9aa0a6, {metalness:0.4}), CY, x + W2 * 0.3, hh + 6 + 1.5, z, 0, 1.5, 3, 1.5); }
      for (let k = 0; k < nx * nz * 2; k++) { const t = VEG.tree({h:rand(7, 10), r:rand(2.4, 3), tr:0.3, mat:VEG.bloom(0x7aa050), mat2:VEG.bloom(0x6a9446), sprigs:0, limbs:0, lobes:4}); t.position.set(cx + rand(-40, 40), 0, cz + rand(-40, 40)); bake(t); } };
    for (let x = -280; x <= 260; x += 135) compound(x, -560, 3, 1, 0);
    for (let z = -380; z <= 420; z += 115) { compound(-430, z, 1, 2, 1); compound(-540, z + 40, 1, 2, 1); }
    for (let x = -300; x <= 260; x += 120) { if (Math.abs(x - 200) < 60) continue; compound(x, 600, 2, 1, 0); }
    for (let x = -280; x <= 260; x += 140) compound(x, -330, 2, 1, 0);
    for (let x = 140; x <= 280; x += 120) compound(x, 230, 1, 2, 1);
    // ---------- shopping mall: glass box on a stone base, LED wall, roof plant, car park
    { const mx = 200, mz = 110; add('mall', GL[2], tbox(110, 22, 70, 10, 6), mx, 13, mz); add('mallb', M(T(64, 64, (g) => { g.fillStyle = '#d8d2c4'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.06, 2); g.fillStyle = 'rgba(0,0,0,.1)'; for (let y = 0; y < 64; y += 16) g.fillRect(0, y, 64, 1); })), BX, mx, 1.2, mz, 0, 114, 2.4, 74); add('mallc', white, BX, mx, 24.4, mz, 0, 112, 1.2, 72);
      for (let k = 0; k < 6; k++) add('mallr', toon(0x9aa0a6, {metalness:0.4}), BX, mx - 40 + k * 16, 26.5, mz + 10, 0, 8, 3, 6);
      const led = new THREE.Mesh(new THREE.PlaneGeometry(38, 13), stdMat({map:textTex(['购物中心 · MALL', '双十一 · 欢迎光临'], {w:640, h:220, bg:'#0a0e1a', color:'#ffd400', size:60}), emissive:0xffffff, emissiveIntensity:0.55, roughness:0.4})); led.position.set(mx - 20, 15, mz - 35.7); led.rotation.y = Math.PI; scene.add(led);
      gr(mx - 70, mx + 70, mz - 80, mz - 36, surf('asphalt', 20, 10), 0.02); for (let i = 0; i < 40; i++) { const v = makeVehicle(pick(['sedan', 'suv', 'sedan']), pick([0xf2f2f2, 0x1a1a1a, 0x9a9a9a, 0xc8203a, 0x1d3f7a]), {lod:1}); v.g.position.set(mx - 60 + (i % 20) * 6, 0, mz - 70 + (i / 20 | 0) * 14); v.g.rotation.y = Math.PI / 2 * (i / 20 | 0 ? -1 : 1); bake(v.g); } }
    // ---------- CBD: a tower shaped like the ancient zun vessel, the looped CCTV headquarters, a stepped tower with a lit crown, and many glass towers
    const tower = (x, z, w, d, h, gi, crown = 1, pod = 1) => { add('cbd' + gi, GL[gi], tbox(w, h, d, 12, 16), x, h / 2, z); if (crown) { add('cbdc', toon(0xd8dde2, {metalness:0.5, roughness:0.3}), BX, x, h + 2, z, 0, w * 0.86, 4, d * 0.86); add('cbdm', toon(0x9aa0a6, {metalness:0.4}), CY, x, h + 7, z, 0, 0.3, 8, 0.3); } if (pod) add('cbdp', conc, BX, x, 4, z, 0, w + 10, 8, d + 10); };
    // the office towers of the avenue: a double-height lobby of glass between stone piers, a real entrance with sliding doors under a canopy, the company's name on the fascia,
    // a shaft in one of five architectures, set back near the top, with a crown, a plant room and a mast
    { const NM = [['瑞岚科技', 'RUILAN TECH', '#12395c'], ['沐川资本', 'MUCHUAN CAPITAL', '#4a3320'], ['澄野设计', 'CHENGYE DESIGN', '#1f4a44'], ['启禾出行', 'QIHE MOBILITY', '#5a1f24'], ['蓝云无人机', 'LANYUN DRONES', '#1d4f8a'], ['远澜保险', 'YUANLAN INSURANCE', '#2a2f5a'], ['棠影传媒', 'TANGYING MEDIA', '#6a2440'], ['煦能源', 'XUNENG ENERGY', '#6a4a12'], ['竹和医疗', 'ZHUHE HEALTH', '#1f5a3a']];
      const canM = toon(0xd8dde2, {metalness:0.5, roughness:0.3}), stoneM = [0xc8c2b4, 0xb8b2a6, 0xd2d6d8, 0x8a7a66, 0x9aa4aa].map(c => M(getTex('stone'), {color:c, roughness:0.55})), darkM = toon(0x3a4046, {metalness:0.5, roughness:0.4});
      const zs = []; P._doors = []; for (let i = 0; i < 9; i++) { const x = 62 + [0, 1.4, -0.8, 1.8, 0, -1.4, 0.8, 1.6, -0.6][i], z = -72 + i * 18, w = 14, h = [64, 92, 48, 78, 88, 56, 104, 70, 46][i], gi = [0, 1, 2, 3, 0, 4, 1, 2, 3][i], x0 = x - w / 2, st = stoneM[gi], hs = h * 0.72; zs.push(z);
        add('avl' + gi, glm(gi, {ground:6.4, lobby:1, parapet:0.6}), tbox(w, hs, 14, 1, 1), x, hs / 2, z); add('avu' + gi, GL[gi], tbox(w - 2.6, h - hs, 11.4, 1, 1), x + 0.6, hs + (h - hs) / 2, z);
        add('avs' + gi, st, tbox(w + 0.5, 0.7, 14.5, 2.6, 1.3), x, hs + 0.3, z); add('avs' + gi, st, tbox(w - 2.1, 0.7, 11.9, 2.6, 1.3), x + 0.6, h + 0.3, z); add('avp', canM, BX, x + 0.6, h + 2.2, z, 0, w - 5, 3.2, 8); for (let k = 0; k < 6; k++) add('avlv', darkM, BX, x + 0.6 - (w - 5) / 2 - 0.03, h + 1.2 + k * 0.4, z, 0, 0.06, 0.22, 7); add('avm', canM, CY, x + 1.6, h + 8, z + 1.5, 0, 0.09, 9, 0.09); add('avm', canM, CY, x + 1.6, h + 5.4, z + 1.5, 0, 0.18, 3.2, 0.18);
        // stone piers on the corners and between the lobby windows, fascia with the name, base course, lamps
        for (const e of [-1, 1]) for (const f of [-1, 1]) { add('avs' + gi, st, tbox(1.2, 6.8, 1.2, 2.6, 1.3), x + f * (w / 2 - 0.3), 3.4, z + e * 6.7); add('avs' + gi, st, tbox(1.4, 0.6, 1.4, 2.6, 1.3), x + f * (w / 2 - 0.3), 0.3, z + e * 6.7); } for (const e of [-1, 1]) { add('avs' + gi, st, tbox(0.5, 6.6, 0.7, 2.6, 1.3), x0 - 0.05, 3.3, z + e * 3.55); add('avl', darkM, BX, x0 - 0.36, 3.6, z + e * 3.55, 0, 0.1, 0.8, 0.22); add('avg', stdMat({color:0xfff2d8, emissive:0xffe2b0, emissiveIntensity:0.9}), BX, x0 - 0.4, 3.6, z + e * 3.55, 0, 0.09, 0.62, 0.14); }
        add('avs' + gi, st, tbox(w + 0.7, 1.5, 14.7, 2.6, 1.3), x, 6.75, z); add('avs' + gi, st, tbox(w + 1.1, 0.22, 15.1, 2.6, 1.3), x, 7.6, z); add('avs' + gi, st, tbox(w + 0.9, 0.14, 14.9, 2.6, 1.3), x, 5.98, z);
        const sg = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.06), stdMat({map:textTex(NM[i][0] + '  ' + NM[i][1], {w:1024, h:113, bg:NM[i][2], color:'#ffffff', size:72, icon:'mark'}), roughness:0.35, emissive:0x223344, emissiveIntensity:0.35})); sg.position.set(x0 - 0.42, 6.76, z); sg.rotation.y = -Math.PI / 2; scene.add(sg); add('avl', darkM, BX, x0 - 0.38, 6.76, z, 0, 0.06, 1.2, 9.8);
        const en = HOMES.entry({w:4.6, h:3.5, d:1.7, stone:[0xc8c2b4, 0xb8b2a6, 0xd2d6d8, 0x8a7a66, 0x9aa4aa][gi], frame:gi === 3 ? 0x4a3826 : 0x2a3036, canopy:1}); en.position.set(x0 - 0.02, 0.04, z); en.rotation.y = -Math.PI / 2; scene.add(en); P._doors.push(en); E.obb(x0 - 0.85, z, 5.6, 1.8, Math.PI / 2, 5);
        for (const e of [-1, 1]) { add('plb' + gi, st, tbox(2.0, 0.8, 2.0, 1.6, 0.8), x0 - 4.5, 0.4, z + e * 5); add('plb', st, BX, x0 - 4.5, 0.84, z + e * 5, 0, 2.2, 0.1, 2.2); if (!VM.place('A4', x0 - 4.5, 0.82, z + e * 5, 2.8, undefined, 0.9)) add('plsh', toon(0x4a7a32, {roughness:0.9}), SP, x0 - 4.5, 1.1, z + e * 5, 0, 0.85, 0.6, 0.85); }
        for (let b = -2; b <= 2; b++) { add('boll', darkM, CY, 49.5, 0.45, z + b * 1.2, 0, 0.1, 0.9, 0.1); add('bolr', stdMat({color:0xfff2d8, emissive:0xffe2b0, emissiveIntensity:0.6}), CY, 49.5, 0.8, z + b * 1.2, 0, 0.104, 0.05, 0.104); } }
      let z0 = -80; for (const z of zs) { if (z - 2.5 > z0) fenceB(47.4, z0, 47.4, z - 2.5); for (const e of [-1, 1]) add('gpil', conc, BX, 47.4, 1.2, z + e * 2.5, 0, 0.6, 2.4, 0.6); z0 = z + 2.5; } fenceB(47.4, z0, 47.4, 80); }
    for (let i = 0; i < 30; i++) { const x = rand(400, 700), z = rand(-380, 360), w = rand(26, 42); if (Math.hypot(x - 520, z + 40) < 60 || Math.hypot(x - 470, z - 150) < 70 || Math.hypot(x - 580, z - 70) < 40) continue; tower(x, z, w, w * rand(0.7, 1), rand(80, 210), i % 5); }
    // ---------- just past the edge of the play area: walk-up blocks with shops to the west and north-east, a works district with sheds, containers, trucks and a freight railway to the south, mid-rise flats on the far side of the avenue
    { const shedT = T(256, 128, (g, w, h) => { g.fillStyle = '#9aa2a8'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 10) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 4, 0, 2, h); } for (let i = 0; i < 24; i++) { const x = rand(0, w), gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, 'rgba(130,70,30,.45)'); gr.addColorStop(1, 'rgba(130,70,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, 3, rand(20, 60)); } g.fillStyle = '#5a6a7a'; for (let x = 20; x < w; x += 60) g.fillRect(x, 20, 30, 12); g.fillStyle = 'rgba(50,40,30,.4)'; g.fillRect(0, h - 16, w, 16); noiseOverlay(g, w, h, 0.06, 1); });
      const shedM = M(shedT, {roughness:0.55, metalness:0.35}), shedR = toon(0x5e6670, {metalness:0.4, roughness:0.5});
      const cont = [0xb83a2a, 0x2a5a9a, 0x2f7a4a, 0xd8a020, 0x8a8e94, 0xe8e4dc].map(c => M(T(128, 64, (g, w, h) => { g.fillStyle = '#' + c.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(x, 0, 2, h); } g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(0, 0, w, 3); g.fillRect(0, h - 3, w, 3); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(120,60,30,.35)'; g.fillRect(rand(0, w), rand(0, h), rand(2, 8), rand(2, 10)); } }), {roughness:0.6, metalness:0.3}));
      const wb = (cx, cz, w, d, fl, st, rot) => { const h = fl * 3.1, W2 = rot ? d : w, D2 = rot ? w : d; add('apt' + st, APT[st], tbox(W2, h, D2, 16, 12), cx, h / 2 + 4, cz); add('pod', shopM, tbox(W2 + 1, 4, D2 + 1, 64, 4), cx, 2, cz); add('podr', conc, BX, cx, 4.1, cz, 0, W2 + 1.4, 0.3, D2 + 1.4); add('lrc', conc, BX, cx, h + 4.25, cz, 0, W2 + 0.4, 0.5, D2 + 0.4); add('tank', toon(0x9aa0a6, {metalness:0.4}), CY, cx + W2 * 0.3, h + 5.4, cz, 0, 1.2, 2.4, 1.2); };
      // works district south of the canal
      for (let x = -66; x <= 40; x += 26) { const w = rand(20, 23), d = rand(12, 15), h = rand(8, 11); add('shedw', shedM, tbox(w, h, d, 16, 8), x, h / 2, 92 + rand(-2, 2)); add('shedr', shedR, prism, x, h, 92, Math.PI / 2, d + 1.2, 3.2, w + 0.8); }
      for (let i = 0; i < 18; i++) { const x = rand(-74, 40), z = rand(80.5, 84), y = (i % 3 === 2) ? 2.6 : 1.3; add('ct' + (i % 6), cont[i % 6], BX, x, y, z, rand(-0.05, 0.05) + (i % 2) * Math.PI, 6, 2.6, 2.44); }
      for (let i = 0; i < 6; i++) { const v = makeVehicle(i % 2 ? 'truck' : 'pickup', pick([0x2a6ab0, 0xe8e4dc, 0x2f7a4a, 0xc8302a]), {lod:1}); v.g.position.set(-70 + i * 20, 0, 101); v.g.rotation.y = Math.PI / 2; bake(v.g); }
      for (const y of [0.25, 1.1, 2.0]) add('fence', toon(0x3e6a4a, {metalness:0.5}), BX, -17, y, 79.6, 0, 126, 0.07, 0.05); for (let x = -80; x <= 46; x += 0.5) add('fbar', toon(0x3e6a4a, {metalness:0.5}), BX, x, 1.1, 79.6, 0, 0.025, 1.9, 0.025);
      for (let x = -80; x <= 46; x += 3) add('fpost', toon(0x2e5a3a, {metalness:0.5}), BX, x, 1.1, 79.6, 0, 0.09, 2.2, 0.09);
      // freight railway (z = 112) with a slow goods train; electricity pylons with sagging cables beyond it
      add('ballast', M(T(64, 64, (g) => { g.fillStyle = '#7a746a'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.25, 1); for (let x = 0; x < 64; x += 8) { g.fillStyle = '#5a4030'; g.fillRect(x, 0, 4, 64); } }), {roughness:1}), BX, -15, 0.15, 112, 0, 660, 0.3, 7);
      for (const e of [-0.75, 0.75]) add('rails', toon(0x8a8a8a, {metalness:0.8, roughness:0.3}), BX, -15, 0.38, 112 + e, 0, 660, 0.12, 0.08);
      for (let x = -330; x <= 300; x += 70) { add('pyl', toon(0x9aa0a6, {metalness:0.5}), new THREE.CylinderGeometry(0.4, 2.4, 1, 4), x, 16, 126, Math.PI / 4, 1, 32, 1); for (const y of [26, 31]) add('pyla', toon(0x9aa0a6, {metalness:0.5}), BX, x, y, 126, 0, 0.4, 0.4, 12); }
      for (const [y, o] of [[26, -5.5], [26, 5.5], [31, -5.5], [31, 5.5]]) { const pts = []; for (let x = -330; x <= 300; x += 5) { const k = ((x + 330) % 70) / 70; pts.push(new THREE.Vector3(x, y - 0.5 - Math.sin(k * Math.PI) * 3, 126 + o)); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x2a2a2a}))); }
      freight = TRAINS.goods(14); freight.position.set(-300, 0.42, 112); scene.add(freight); }
    // ---------- the steel park to the north: blast furnaces, cooling towers, banded chimneys whose smoke thins as the city cleans up, long sheds and conveyors
    { const rust = M(T(64, 64, (g) => { g.fillStyle = '#6a4a3a'; g.fillRect(0, 0, 64, 64); noiseOverlay(g, 64, 64, 0.2, 2); for (let i = 0; i < 20; i++) { g.fillStyle = pick(['rgba(140,70,30,.4)', 'rgba(60,50,45,.4)']); g.fillRect(rand(0, 64), rand(0, 64), rand(2, 8), rand(4, 16)); } }), {roughness:0.8, metalness:0.4}), band = M(T(32, 128, (g) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#e8e4dc' : '#b8382a'; g.fillRect(0, i * 16, 32, 16); } }), {roughness:0.8});
      const sh = M(T(128, 64, (g, w, h) => { g.fillStyle = '#8a949c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, 0, 2, h); } noiseOverlay(g, w, h, 0.06, 1); }), {roughness:0.6, metalness:0.35});
      const ZS = -760;
      for (const x of [-130, 0, 130]) { add('bf', rust, new THREE.CylinderGeometry(1, 1.2, 1, 20), x, 22, ZS, 0, 11, 44, 11); add('bfc', rust, new THREE.ConeGeometry(1, 1, 20), x, 50, ZS, 0, 11, 12, 11); add('bft', rust, CY, x, 62, ZS, 0, 2.4, 14, 2.4); for (const e of [-1, 1]) add('bfp', rust, CY, x + e * 14, 30, ZS, 0, 1.6, 60, 1.6); add('bfh', rust, BX, x, 58, ZS, 0, 30, 2.4, 2.4); }
      const hyp = new THREE.LatheGeometry([[1, 0], [0.82, 0.3], [0.66, 0.65], [0.7, 0.85], [0.76, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 32);
      for (const [x, z] of [[-280, -800], [260, -800], [330, -720]]) add('ct', conc, hyp, x, 0, z, 0, 34, 80, 34);
      const tops = []; for (let k = 0; k < 7; k++) { const x = -270 + k * 90, z = -680 + (k % 2) * 30, h = rand(80, 110); add('chim', band, new THREE.CylinderGeometry(0.7, 1, 1, 16), x, h / 2, z, 0, 3.4, h, 3.4); tops.push([x, h, z]); }
      for (let k = 0; k < 5; k++) add('shed', sh, tbox(110, 22, 34, 10, 8), -240 + k * 120, 11, -640, 0); for (let k = 0; k < 4; k++) add('conv', rust, BX, -200 + k * 130, 18, -700, 0, 2.4, 1.6, 70, -0.25);
      for (const [x, h, z] of tops) for (let i = 0; i < 4; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:EFX.smokeTex(Math.random() * 4 | 0), rotation:rand(-0.6, 0.6), transparent:true, depthWrite:false, color:0x5a5048, opacity:0.6})); const w = 26 + i * 12; s.scale.set(w, w, 1); s.position.set(x + i * 14, h + 8 + i * 12, z); scene.add(s); bgSmoke.push({s, o:0.62 - i * 0.1, x, y:h, z, i}); }
      for (const [x, z] of [[-130, ZS], [0, ZS], [130, ZS]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:EFX.smokeTex(Math.random() * 4 | 0), rotation:rand(-0.6, 0.6), transparent:true, depthWrite:false, color:0x6a5a48, opacity:0.5})); s.scale.set(60, 40, 1); s.position.set(x, 78, z); scene.add(s); bgSmoke.push({s, o:0.5, x, y:70, z, i:0}); }
      for (const [x, z] of [[-280, -800], [260, -800], [330, -720]]) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:EFX.smokeTex(Math.random() * 4 | 0), rotation:rand(-0.6, 0.6), transparent:true, depthWrite:false, color:0xffffff, opacity:0.55})); s.scale.set(70, 45, 1); s.position.set(x, 96, z); scene.add(s); } }
    // ---------- wind turbines along the western hills, turning
    { const wt = toon(0xf2f4f4, {roughness:0.4}); for (let k = 0; k < 11; k++) { const x = -760 - (k % 2) * 60, z = -520 + k * 100; add('wtt', wt, new THREE.CylinderGeometry(0.6, 1.4, 1, 12), x, 40, z, 0, 1, 80, 1); add('wtn', wt, BX, x + 1, 81, z, 0, 7, 3, 3);
        const r = new THREE.Group(); r.position.set(x + 4.8, 81, z); for (let b = 0; b < 3; b++) { const bl = new THREE.Mesh(CG.box, wt); bl.scale.set(1.6, 38, 0.4); bl.position.y = 19; const arm = new THREE.Group(); arm.rotation.z = b * Math.PI * 2 / 3; arm.add(bl); r.add(arm); } r.rotation.y = Math.PI / 2; scene.add(r); turbines.push(r); } }
    const rock = stdMat({map:T(128, 128, (g, w, h) => { g.fillStyle = '#6e7a64'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = pick(['rgba(70,90,58,.55)', 'rgba(110,116,90,.45)', 'rgba(58,72,52,.5)', 'rgba(140,130,110,.3)']); g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(2, 8), rand(2, 6), 0, 0, 7); g.fill(); } }), roughness:1});
    for (const [x, z, rx, ry, rz] of [[-980, -260, 300, 150, 340], [-1040, 180, 340, 190, 300], [-940, 520, 260, 120, 240], [-880, -620, 280, 130, 240], [-600, -980, 360, 110, 200], [-1100, -20, 260, 220, 260]]) { const g = new THREE.SphereGeometry(1, 40, 16, 0, Math.PI * 2, 0, Math.PI / 2), P3 = g.attributes.position; for (let i = 0; i < P3.count; i++) { const px = P3.getX(i), py = P3.getY(i), pz = P3.getZ(i), n = Math.sin(px * 7.1 + pz * 3.3) * 0.06 + Math.sin(px * 13.7 - pz * 9.1) * 0.035 + Math.sin(Math.atan2(pz, px) * 9) * 0.05 * py; P3.setXYZ(i, px * (1 + n), py * (1 + n * 1.6), pz * (1 + n)); } g.computeVertexNormals(); const m = new THREE.Mesh(g, rock); m.scale.set(rx, ry, rz); m.position.set(x, -4, z); scene.add(m); }
    flush();
  }
  function world() {
    smokeTex = EFX.smokeTex(0);
    { const bm = surf('asphalt', 1, 1); for (const [a0, a1, b0, b1] of [[-900, 900, -900, -150], [-900, -82, -150, -80], [4, 900, -150, -80], [-900, -78, -80, -68], [-2, 900, -80, -68], [-900, 900, -68, 66], [-900, -78, 66, 73], [24, 900, 66, 73], [-900, 900, 73, 900]]) pavePiece(bm, a0, a1, b0, b1, -0.05, 15); }
    { // grey concrete pavers laid in a running bond, each a slightly different shade, worn paths, oil spots, a few cracked and sunken ones
      const pv = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#6e6c66'; g.fillRect(0, 0, w, h); const bw = 32, bh = 16;
        for (let r = 0; r < h / bh; r++) for (let c = -1; c < w / bw + 1; c++) { const x = c * bw + (r % 2) * bw / 2, y = r * bh, l = rand(40, 53) | 0; g.fillStyle = `hsl(${rand(30, 50) | 0},${rand(3, 8) | 0}%,${l}%)`; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x + 1, y + 1, bw - 2, 2); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(x + 1, y + bh - 3, bw - 2, 2); if (Math.random() < 0.03) { g.strokeStyle = 'rgba(30,28,25,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + 3, y + rand(2, bh - 2)); g.lineTo(x + bw - 3, y + rand(2, bh - 2)); g.stroke(); } }
        for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(25,22,20,.13)'; g.beginPath(); g.ellipse(rand(0, w), rand(0, h), rand(6, 22), rand(4, 14), rand(0, 3), 0, 7); g.fill(); }
        noiseOverlay(g, w, h, 0.07, 1); });
      pv.anisotropy = 8; const m = stdMat({map:pv, roughness:0.92}); for (const [a0, a1, b0, b1] of [[X0, X1, -68, 66], [X0, -78, Z0, -68], [-2, X1, Z0, -68], [X0, -78, 66, 73], [24, X1, 66, 73], [X0, X1, 73, Z1]]) pavePiece(m, a0, a1, b0, b1); }
    // grid of hutong alleys between courtyard houses
    FT.forEach((F, i) => factory(F, i));
    for (const cz of [-50, -18, 18, 50]) for (const cx of [-50, -22, 6]) { if (!FT.some(F => F.cx === cx && F.cz === cz)) { siheyuan(cx, cz, cz < 0 ? 1 : -1, false); homeSolar(cx, cz, cz < 0 ? 1 : -1); } }
    // the canal along the south edge (the dye works drains into it), stone embankments
    { const cm = waterMat(); cm.map.repeat.set(102 / 14, 7 / 14); plane(-78, 24, 66, 73, cm, WD); E.box(-78, -33.2, 66, 73, 99); E.box(-26.8, 24, 66, 73, 99);
      embank(-78, 66, 24, 66, 1); embank(-78, 73, 24, 73, -1); embank(-78, 66, -78, 73, 1); embank(24, 66, 24, 73, -1);
      railing(-78, 65.55, -33.2, 65.55); railing(-26.8, 65.55, 24, 65.55); railing(-78, 73.45, -33.2, 73.45); railing(-26.8, 73.45, 24, 73.45);
      // a stone footbridge across the canal (walkable), white balustrades
      { const M2 = wkMats(); boxAt(6, 0.2, 8.4, -30, 0.06, 69.5, M2.cope); const ar = mesh(new THREE.CylinderGeometry(2.6, 2.6, 6, 20, 1, true, Math.PI / 2, Math.PI), M2.wall, scene, -30, WD - 1.9, 69.5); ar.rotation.z = Math.PI / 2; ar.scale.set(1, 1, 0.75);
        for (const x of [-32.9, -27.1]) { railing(x, 65.3, x, 73.7, null, true); E.box(x - 0.15, x + 0.15, 65.3, 73.7, 1.2); } }
      for (const x of [-70, -56, -40, -18, -2, 16]) { willow(x, 63.4, rand(0.85, 1)); E.circle(x, 63.4, 0.4); }
      for (const x of [-66, -50, -12, 6]) { willow(x, 76.2, rand(0.8, 0.95)); E.circle(x, 76.2, 0.4); } }
    for (const [x, z] of [[-45, -40], [11, -40], [-27, -28], [-17, 8], [-45, 40], [11, 40], [-36, 22], [20, -12]]) pile(x, z);
    // wide avenue on the east with e-bikes, modern towers beyond
    plane(28, 44, Z0, Z1, surf('asphalt', 4, 40), 0.012);
    for (let z = Z0; z < Z1; z += 6) plane(35.8, 36.2, z, z + 3, MB(0xf0f0f0), 0.02, false);
    const glass = canvasTex(128, 256, (g) => { g.fillStyle = '#5a6a7a'; g.fillRect(0, 0, 128, 256); for (let y = 0; y < 256; y += 12) for (let x = 0; x < 128; x += 12) { g.fillStyle = `rgba(${rand(150, 210)},${rand(170, 220)},${rand(200, 240)},${rand(0.25, 0.55)})`; g.fillRect(x + 1, y + 1, 10, 10); } });
    // (the office towers beyond the avenue are built with the backdrop)
    // Houhai-style lake + pavilion with red columns (north-west)
    const lm0 = waterMat(); lm0.map.repeat.set(76 / 14, 12 / 14); const lake = plane(-78, -2, -80, -68, lm0, WD); E.box(-78, -2, -80, -68, 99);
    embank(-78, -68, -2, -68, -1); embank(-78, -80, -78, -68, 1); embank(-2, -80, -2, -68, -1); railing(-78, -67.45, -2, -67.45);
    for (const x of [-72, -60, -30, -19, -8]) { willow(x, -64.2, rand(0.85, 1)); E.circle(x, -64.2, 0.4); }
    CNP.pavilion(-40, -64, 0); for (const [x, z] of [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]]) E.circle(-40 + x, -64 + z, 0.3);   // lakeside pavilion (js/cnprops.js)
    // street trees (scholar trees), bike racks, lanterns over the alleys
    for (let z = Z0 + 6; z < Z1; z += 12) for (const x of [29.5, 42.5]) { const g = VEG.tree({h:rand(6, 7), r:rand(2.1, 2.5), tr:0.24, mat:VEG.bloom(0xe8c84a), mat2:VEG.bloom(0xd8a83a), sprigColor:0xd8c860, sprigs:12}); g.rotation.y = Math.random() * 6; g.position.set(x, 0, z); treePit(g, 1.7); bake(g); E.circle(x, z, 0.35); }
    for (let i = 0; i < 12; i++) { const b = makeVehicle('bike', pick([0x2a8a4a, 0xf2c400, 0x1d5fb0]), {share:true}); b.g.position.set(30.5, 0, -60 + i * 1.2); b.g.rotation.y = Math.PI / 2; bake(b.g); }
    // strings of lanterns across the alleys: a sagging cord between poles, lanterns hanging from it
    const sag = (x) => 5 - Math.abs(Math.sin((x - X0 - 2) / 8 * Math.PI)) * 0.45;
    for (const z of [-34, 0, 34]) { const pts = []; for (let x = X0 + 2; x <= 24; x += 1) pts.push(new THREE.Vector3(x, sag(x), z)); scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({color:0x2a2a2a})));
      { const pts = []; for (let x = X0 + 2; x <= 24; x += 8) pts.push([x, z + 2.6]); CNP.lanternPosts(pts); }
      for (let x = X0 + 6; x < 24; x += 8) lantern(x, sag(x) - 0.25, z, 0.25); }
    backdrop(); CNP.flush(brick());
    flushBake();
    E.bounds = [X0 + 1, 46, Z0 + 1, Z1 - 1];
  }
  P.build = () => {
    SMAT = null; FM = null; stoves = []; fixed = 0; aqi = AQI0; crowd = []; holdT = 0; lanterns = []; gates = []; YARDS = []; factories = []; piles = []; photos = 0; homes = []; solar = 0; waterMats = []; bgSmoke = []; turbines = [];
    smokeTex = EFX.smokeTex(0);
    world(); drone = makeDrone(); if (droneHud) droneHud.style.display = 'none';
    // residents: elders playing xiangqi, delivery riders, students, shop owners
    const types = ['grandpa', 'grandma', 'uni', 'worker', 'shopkeeper', 'engineer', 'student', 'artist'];
    const nV = E.voterN(14);
    for (let i = 0; i < nV; i++) { const t = types[i % types.length]; const o = outfit(t); o.skin = pick([0xf0d0b0, 0xe8c4a0, 0xf2d8bc]); o.hair = t === 'grandpa' || t === 'grandma' ? 0xc8c8c8 : 0x0d0b0a;
      const x = pick([-36, -8, 20, rand(-70, 20)]), z = pick([-34, 0, 34, rand(-60, 60)]) + rand(-3, 3);
      const v = E.addVoter(makeChar(o), x + rand(-4, 4), z, {type:t}); v.wander = true; v.home = v.pos.clone(); }
    // businessmen of the "old industry": short-term profit, against every upgrade; they stand by the directors so nobody listens to Lin Mei
    E.enemyPaths([[[-64, -34], [20, -34]], [[20, 34], [-64, 34]], [[-36, -62], [-36, 62]], [[-8, 62], [-8, -62]], [[36, -70], [36, 70]], [[-64, 0], [20, 0]]]).forEach(path => {
      const c = makeChar({npc:'enemy_chn_lobbyist', skin:pick([0xf0d0b0, 0xe8c4a0]), hair:0x0d0b0a, style:'short', top:0xf0f0f0, jacket:pick([0x1f2a3a, 0x2f3238, 0x3a2a24]), sleeve:0x1f2a3a, longSleeve:true, legs:0x1f2a3a, extras:['tie', 'shades', 'briefcase'], tieColor:0x8a1c1c, angry:true, shoes:0x111111});
      E.addEnemy(c, path, {lines:'china.fake', patrol:1.7, chase:4.0, kind:'seller'});
    });
    E.addVehicle(makeVehicle('bike', 0x2a8a4a), 33, 60, Math.PI, 'bike');
    aqiEl = E.label('', ''); aqiEl.style.display = 'none';
    E.setHero(P.hero, 36, 64, Math.PI);
    kAir = 0; kStep = 0; mkS = 0; makeHaze(); applyAir(0, true);
  };
  // the sky follows the air quality, smoothly: brown smog and a dim orange sun at the start; the haze thins, the light warms to white, clouds turn white and the sky goes deep blue as the factories are upgraded
  let kAir = 0, kStep = 0, haze = null;
  function applyAir(dt, now) {
    const target = clamp((AQI0 - aqi) / (AQI0 - 60), 0, 1); kAir = now ? target : kAir + (target - kAir) * Math.min(1, (dt || 0) * 0.7);
    const k = kAir, e = k * k * (3 - 2 * k);
    if (!E.sky || !scene.fog) return;
    E.sky.u.top.value.copy(lin(new THREE.Color(0x8a8270).lerp(new THREE.Color(0x9aa4a8), Math.min(1, k * 2)).lerp(new THREE.Color(0x2f7fd8), Math.max(0, k * 1.6 - 0.6)).getHex()));
    E.sky.u.bot.value.copy(lin(new THREE.Color(0xc8b48e).lerp(new THREE.Color(0xd8dcd8), Math.min(1, k * 2)).lerp(new THREE.Color(0xd4e8f8), Math.max(0, k * 1.6 - 0.6)).getHex()));
    scene.fog.color.copy(lin(new THREE.Color(0xa89878).lerp(new THREE.Color(0xc8ccc8), Math.min(1, k * 2)).lerp(new THREE.Color(0xd8e6f0), Math.max(0, k * 1.6 - 0.6)).getHex())); const dr = drone && drone.on ? 1 : 0; scene.fog.near = 6 + e * 120 + dr * 30; scene.fog.far = 70 + e * 720 + dr * 90;
    if (E.sky.sun) { E.sky.sun.intensity = 0.9 + e * 1.5; E.sky.sun.color.copy(lin(new THREE.Color(0xe8a868).lerp(new THREE.Color(0xfff4e0), e).getHex())); }
    if (E.sky.hemi) E.sky.hemi.intensity = 0.42 + e * 0.32;
    if (E.sky.sunSprite) { E.sky.sunSprite.material.color.copy(new THREE.Color(0xff9a50).lerp(new THREE.Color(0xffffff), e)); E.sky.sunSprite.scale.setScalar(160 + e * 120); }
    if (E.sky.clouds) E.sky.clouds.forEach(g => g.traverse(o => { if (o.material) { o.material.color.copy(new THREE.Color(0x8a8070).lerp(new THREE.Color(0xffffff), e)); } }));
    if (haze) haze.forEach(h => { h.s.material.opacity = (1 - e) * h.o; h.s.visible = e < 0.98; });
    if (bgSmoke) bgSmoke.forEach(b => { b.s.material.opacity = b.o * (1 - e * 0.85); b.s.material.color.copy(new THREE.Color(0x5a5048).lerp(new THREE.Color(0xf4f4f2), e)); });
    const step = k > 0.95 ? 3 : k > 0.62 ? 2 : k > 0.3 ? 1 : 0; if (step > kStep) { kStep = step; toast(['', '🌤 ' + T('china.sky1'), '⛅ ' + T('china.sky2'), '☀️ ' + T('china.sky3')][step], 2.6); }
  }
  function makeHaze() { // low banks of brown smog drifting between the roofs
    const tx = canvasTex(128, 64, (g) => { const gr = g.createRadialGradient(64, 32, 4, 64, 32, 62); gr.addColorStop(0, 'rgba(170,150,115,.9)'); gr.addColorStop(0.6, 'rgba(160,140,110,.45)'); gr.addColorStop(1, 'rgba(150,130,100,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 64); });
    haze = []; for (let i = 0; i < 26; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map:tx, transparent:true, depthWrite:false, opacity:0.5})); const w = rand(40, 90); s.scale.set(w, w * rand(0.25, 0.4), 1); s.position.set(rand(-150, 150), rand(6, 26), rand(-150, 150)); scene.add(s); haze.push({s, o:rand(0.25, 0.5), v:rand(0.4, 1.2)}); }
  }
  const aqiTxt = () => { const a = Math.round(aqi), c = a > 300 ? '#7e0023' : a > 200 ? '#8f3f97' : a > 150 ? '#d6001c' : a > 100 ? '#ff7e00' : a > 50 ? '#e0c000' : '#00a651'; return `<span style="background:${c};color:#fff;padding:2px 8px;border-radius:4px;font-weight:800">IQA ${a}</span>`; };
  function lowerAqi(n) { aqi = Math.max(55, aqi - n); updHUD(); }
  P.qKey = 'china.q';
  P.question = (v) => { const q = T('china.q')[v.data.qi]; return {who:typeName(v.data.type), say:q[0], options:[q[1], q[2], q[3]], correct:0}; };
  P.onConvert = () => { lowerAqi(6); check(); };
  function check() { if (E.count >= P.need && fixed >= NEED2 && photos >= NEED3 && solar >= NEED4) E.later(() => E.complete(), 1500); }
  P.action = (a) => {
    if (a === 'fire') { if (drone.state === 'fly') recallDrone(); else launchDrone(); return true; }
    if (drone && drone.state !== 'off') return true; // while the drone is out, the other buttons wait
    if (a === 'talk' && !E.player.vehicle) { const f = nearDir(3.2); if (f) { talkDirector(f); return true; } const h = nearHome(3.0); if (h) { talkHome(h); return true; } }
    const v = E.player.vehicle; if (a === 'phone' && E.megaCD <= 0 && (!v || v.kind === 'bike')) { const pl = nearPile(v ? 6 : 4.5); if (pl) { if (v && Math.abs(v.vF || 0) > 6) { toast(T('ui.slowDown'), 1.2); return true; } takePhoto(pl); return true; } }
    return false;
  };
  P.mob = m => drone && drone.state !== 'off' ? [m.act(0, 'drone', m.L('recall'), 'fire')] : null;   // on a phone: while the drone flies, the only button brings it back
  P.prompt = () => {
    if (drone && drone.state !== 'off') return null; const v = E.player.vehicle;
    const k = (t, g, kb) => (GP.connected ? g + ' ' : isTouch ? t + ' ' : '[' + kb + '] ');
    if (v) { if (v.kind !== 'bike') return null; const pl = nearPile(6); return pl ? {text:k('📱', 'LB', 'T') + T('china.photo'), x:pl.x, y:2.0, z:pl.z} : null; }
    const f = nearDir(3.2); if (f) return {text:(f.detected ? k('💬', 'Ⓧ', 'E') + T('china.talkDir') : '🛸 ' + T('china.needDrone')) + (f.cool > 0 ? ' ⏳' : ''), x:f.dir.x, y:2.6, z:f.dir.z};
    const hm = nearHome(3.0); if (hm) return {text:k('💬', 'Ⓧ', 'E') + T('china.talkHome') + (hm.cool > 0 ? ' ⏳' : ''), x:hm.x, y:2.4, z:hm.z};
    const pl = nearPile(4.5); if (pl) return {text:k('📱', 'LB', 'T') + T('china.photo'), x:pl.x, y:2.0, z:pl.z};
    return null;
  };
  P.update = (dt) => {
    const p = E.player;
    updDrone(dt);
    homes.forEach(h => { if (h.cool > 0) h.cool -= dt; animChar(h.c, dt, 0, 'idle');
      if (h.up >= 0) { h.up += dt / 4; if (Math.random() < dt * 10) burst(E.confetti, h.cx + rand(-6, 6), rand(3.5, 5), h.z + (h.cz - h.z) * 0.1 + (h.g.position.z - h.z) + rand(-1, 1), 3, 2, [new THREE.Color(0xffd060), new THREE.Color(0xffffff)]); if (h.up >= 1) homeDone(h); }
      const st = h.done ? '☀️✅' : h.up >= 0 ? '🔧 ' + Math.round(h.up * 100) + '%' : '🏠☀️?'; const html = '<div class="tagname">' + st + '</div>'; if (h.el._h !== html) { h.el._h = html; h.el.innerHTML = html; }
      const dd = Math.hypot(p.pos.x - h.x, p.pos.z - h.z); if (dd < 22 && !(drone && drone.state !== 'off')) E.place(h.el, h.x, 2.3, h.z); else h.el.style.display = 'none'; });
    factories.forEach(f => {
      if (f.cool > 0) f.cool -= dt;
      animChar(f.dir.c, dt, 0, 'idle');
      if (f.up >= 0) { f.up += dt / 6; if (Math.random() < dt * 14) burst(E.confetti, f.x + rand(-6, 6), rand(3, 7), f.z + rand(-3, 3), 4, 3, [new THREE.Color(0xffd060), new THREE.Color(0xffffff)]); if (!SFX.has('tool_solar_install') && Math.random() < dt * 10) sfx(rand(300, 800), 0.03, 'square', 0.01); if (f.up >= 1) upgradeDone(f); }
      if (f.top) f.smoke.forEach(sm => { sm.t += dt * (f.done ? 0.2 : 0.11); if (sm.t > 1) sm.t -= 1; sm.s.position.set(f.top.x + Math.sin(sm.t * 4 + f.i) * 1.5 * sm.t + sm.t * 5, f.top.y + sm.t * 14, f.top.z + Math.cos(sm.t * 3) * sm.t); const ss = (f.done ? 1.2 : 2) + sm.t * (f.done ? 4 : 9); sm.s.scale.set(ss, ss, 1); sm.s.material.opacity = (1 - sm.t) * (f.done ? 0.22 : 0.7); });
      if (f.stain && f.done && f.stain.material.opacity > 0) { f.stain.material.opacity = Math.max(0, f.stain.material.opacity - dt * 0.3); if (f.stain.material.opacity <= 0) f.stain.visible = false; }
      if (f.doorT > 0 && f.doorT < 1) { f.doorT = Math.min(1, f.doorT + dt / 2); const k = f.doorT, sc = Math.max(0.04, 1 - k); f.door.scale.y = sc; f.door.position.y = f.doorH - f.doorH * sc / 2; if (k > 0.6) f.doorBox.h = -10; }
      if (f.done && f.arm) f.arm.rotation.y = Math.sin(E.time * 0.9 + f.i) * 1.1;
      if (f.g.waste && !f.done && drone.on) { const k = 0.5 + Math.sin(E.time * 6) * 0.4; factoryMats().drum.forEach(m => m.emissiveIntensity = k); }
      const st = f.done ? '✅' : f.up >= 0 ? '🔧 ' + Math.round(f.up * 100) + '%' : !f.detected ? '❓' : '💬';
      const html = '<div class="tagname">' + st + ' ' + esc(T('china.fnames')[f.i]) + '</div>'; if (f.el._h !== html) { f.el._h = html; f.el.innerHTML = html; }
      const dd = Math.hypot(p.pos.x - f.dir.x, p.pos.z - f.dir.z); if (dd < 26 && !(drone && drone.on)) E.place(f.el, f.dir.x, 2.4, f.dir.z); else f.el.style.display = 'none';
    });
    gates.forEach(gt => { // gates (and the hall doors behind them) swing open as the heroine approaches and close again behind her
      const h0 = hp(), d = Math.hypot(h0.x - gt.x, h0.z - gt.z), near = d < (p.vehicle ? 5.2 : 4.2);
      if (near !== gt.near) sfx(near ? rand(170, 230) : rand(110, 140), near ? 0.35 : 0.25, 'sawtooth', 0.012, near ? 120 : 70); gt.near = near;
      gt.leaves.forEach((lf, i) => { const want = near ? 1.5 : gt.base[i]; gt.a[i] += (want - gt.a[i]) * Math.min(1, dt * (near ? 3.0 : 1.6)); lf.hinge.rotation.y = -lf.sx * gt.face * gt.a[i]; });
      if (gt.box) gt.box.h = gt.a[0] < 0.7 && !(d < 1.6) ? 3 : -10;   // a shut gate is solid; it never closes on her
      gt.hall.forEach(hd => { const n2 = Math.hypot(h0.x - hd.x, h0.z - hd.z) < 3.2; hd.a = (hd.a || 0) + ((n2 ? 1.35 : 0) - (hd.a || 0)) * Math.min(1, dt * (n2 ? 3 : 1.6)); hd.h.rotation.y = -hd.sx * gt.face * hd.a; if (n2 !== hd.n) { hd.n = n2; sfx(n2 ? 200 : 130, 0.25, 'sawtooth', 0.01, 100); } }); });
    E.place(aqiEl, p.pos.x, 3.4, p.pos.z); aqiEl.innerHTML = '<div class="tagname">' + aqiTxt() + '</div>';
    applyAir(dt); if (haze) haze.forEach(h => { h.s.position.x += h.v * dt; if (h.s.position.x > 160) h.s.position.x = -160; });
    M.I = 0.3 + clamp((AQI0 - aqi) / (AQI0 - 60), 0, 1) * 0.7; maskStep(dt);
  };
  // Lin Mei comes out with her respirator on. When the meter falls to a level that can be breathed without it, she takes it off, folds it away in her backpack and says what the air smells of
  const AIR_OK = 100; let mkS = 0, mkT = 0;
  function maskStep(dt) { const p = E.player; if (!mkS) { mkS = 1; mkT = 0; if (typeof MASK !== 'undefined') MASK.on(p.c); return; } if (mkS !== 1 || aqi > AIR_OK || typeof MASK === 'undefined') return; const bk = p.vehicle; if (E.state !== 'play' || (bk && (bk.kind !== 'bike' || p.anim)) || (drone && drone.state !== 'off') || p.pos.y > (P.groundAt ? P.groundAt(p.pos.x, p.pos.z) : 0) + 0.3 || E.quiz) { mkT = 0; return; } if ((mkT += dt) < 1.2) return; mkS = 2; bk ? maskRide() : maskFilm(); }
  function maskFilm() { const p = E.player, c = p.c, r = c.root, R = k => REEL.T(k), x = r.position.x, y = r.position.y, z = r.position.z; const ray = new THREE.Raycaster(), ms = []; scene.traverse(o => { if (o.isMesh && o.visible && !o.isSkinnedMesh && o.material && !o.material.transparent) { if (o.isInstancedMesh) ms.push(o); else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere, q = o.getWorldPosition(new THREE.Vector3()); if (Math.hypot(q.x - x, q.z - z) < b.radius * 3 + 5) ms.push(o); } } });
    // she turns to where there is room for the lens
    let best = r.rotation.y, far0 = -1; for (let i = 0; i < 8; i++) { const a = r.rotation.y + i * Math.PI / 4; let d = 9; for (const h of [0.9, 1.6]) { ray.set(new THREE.Vector3(x, y + h, z), new THREE.Vector3(Math.sin(a), 0, Math.cos(a))); ray.far = 9; const q = ray.intersectObjects(ms, false).find(k => { let o = k.object; while (o) { if (o === r) return false; o = o.parent; } return true; }); if (q) d = Math.min(d, q.distance); } if (d > far0 + 0.5) { far0 = d; best = a; } } const lim = Math.max(1.3, Math.min(3, far0 - 0.4));
    r.rotation.y = best; const S = Math.sin(best), C = Math.cos(best), at = (f, s, h, tf, ts, th) => { const k = Math.min(f, lim); camera.position.set(x + S * k + C * s, y + h, z + C * k - S * s); camera.lookAt(x + S * tf + C * ts, y + th, z + C * tf - S * ts); }; let t0 = 0, mode = 'idle'; const near = E.enemies.filter(e => e.c.root.visible && e.pos.distanceTo(p.pos) < 14); near.forEach(e => { e.c.root.visible = false; });
    REEL.play([
      {s:R('mk1'), who:'Lin Mei', c, f:27, on() { mode = 'phone'; }, cam:u => at(2.3 - 0.25 * u, 0.55 - 0.15 * u, 1.62, 0, 0, 1.36)},
      {d:MASK.DUR + 0.2, f:27, on() { mode = 'idle'; t0 = 0; c.hold = (cc, dt) => { t0 += dt; MASK.pose(cc, t0); }; sfx(520, 0.05, 'sine', 0.02); }, cam:u => at(1.95 - 0.1 * u, -0.5 + 0.65 * u, 1.52, 0, 0, 1.36 - 0.03 * Math.sin(u * 3.1))},
      {s:R('mk2'), who:'Lin Mei', c, f:24, on() { MASK.off(c); E.react(c, 'proud', 5); }, cam:u => at(1.9 - 0.2 * u, 0.28, 1.5 + 0.03 * u, 0, 0, 1.42)},
      {s:R('mk3'), who:'Lin Mei', c, f:40, on() { MASK.off(c); E.react(c, 'heartUp', 4); burst(E.confetti, x, y + 3.2, z, 24, 2.4, [new THREE.Color(0x9fe0b0), new THREE.Color(0xffffff)]); }, cam:u => at(2.4 + 0.5 * u, 0.5 - 0.7 * u, 1.35 + 0.35 * u, 0, 0, 1.28)}],
    {ac:'#7fe0c0', tick(dt) { animChar(c, dt, 0, mode); applyAir(dt); }, end() { MASK.off(c); near.forEach(e => { e.c.root.visible = true; }); }}, () => { E.state = 'play'; }); }
  // the same moment on the bicycle: she keeps riding, one hand on the handlebar; the other takes the mask off and drops it over her shoulder into the backpack; then the arm goes out to feel the wind
  function maskRide() { const p = E.player, v = p.vehicle, c = p.c, R = k => REEL.T(k), ray = new THREE.Raycaster(), ms = [], X = v.pos.x, Zz = v.pos.z, V3 = (a, b, d) => new THREE.Vector3(a, b, d), gy = (x, z) => P.groundAt ? P.groundAt(x, z) : 0, B = E.bounds || [-80, 80, -80, 80];
    scene.traverse(o => { if (o.isMesh && o.visible && !o.isSkinnedMesh && o.material && !o.material.transparent) { let q = o; while (q) { if (q === v.g || q === c.root) return; q = q.parent; } if (o.isInstancedMesh) ms.push(o); else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const b = o.geometry.boundingSphere, w = o.getWorldPosition(V3(0, 0, 0)); if (Math.hypot(w.x - X, w.z - Zz) < b.radius * 3 + 45) ms.push(o); } } });
    const free = (x, z, a, far) => { let d = far; const S = Math.sin(a), C = Math.cos(a); for (const o of [-0.45, 0.45]) { ray.set(V3(x + C * o, gy(x, z) + 0.7, z - S * o), V3(S, 0, C)); ray.far = far; const q = ray.intersectObjects(ms, false)[0]; if (q) d = Math.min(d, q.distance); } if (S > 0.01) d = Math.min(d, (B[1] - 2 - x) / S); else if (S < -0.01) d = Math.min(d, (B[0] + 2 - x) / S); if (C > 0.01) d = Math.min(d, (B[3] - 2 - z) / C); else if (C < -0.01) d = Math.min(d, (B[2] + 2 - z) / C); return Math.max(0, d); };
    let h = v.h, far = free(X, Zz, h, 46); if (far < 34) for (let i = 1; i < 16; i++) { const a = v.h + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, d = free(X, Zz, a, 46); if (d > far + 3) { far = d; h = a; } }
    const S = Math.sin(h), C = Math.cos(h), sp = Math.min(2.9, Math.max(0, (far - 7) / 15)), mid = Math.min(far * 0.5, 14), room = sd => Math.min(...[0, mid, mid * 1.8].map(k => free(X + S * k, Zz + C * k, h + sd * Math.PI / 2, 4))), sd = room(1) >= room(-1) ? 1 : -1, lim = Math.max(1.5, room(sd) - 0.3);
    v.h = h; v.steer = 0; v.bank = 0; v.vF = 0; v.vel && v.vel.set(0, 0, 0); let t0 = 0, st = 0, T = 0; const near = E.enemies.filter(e => e.c.root.visible && e.pos.distanceTo(v.pos) < 40); near.forEach(e => { e.c.root.visible = false; });
    // the lens rides along: f ahead, s to the side, h up; aim at (tf, ts, th) from her
    const at = (f, s, hh, tf, ts, th) => { const k = Math.min(Math.abs(s), lim) * sd, x = v.pos.x, y = v.pos.y, z = v.pos.z; camera.position.set(x + S * f + C * k, y + hh, z + C * f - S * k); camera.lookAt(x + S * tf + C * ts * sd, y + th, z + C * tf - S * ts * sd); };
    const G = c.glb && c.glb.B, side = G ? Math.sign(c.root.worldToLocal(G.upperarm_n.getWorldPosition(V3(0, 0, 0))).x) || 1 : 1, ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
    const hold = (cc, dt) => { t0 += dt; if (st === 1) MASK.pose(cc, t0, true); else if (st >= 2 && G && typeof ARSON !== 'undefined') { const k = ease(t0 / 0.9) * (st === 2 ? 0 : 1), br = Math.sin(Math.min(1, t0 / 2.6) * Math.PI); if (st === 2) { G.head.rotation.x -= 0.24 * br; if (G.chest) G.chest.rotation.x -= 0.1 * br; } else { const w = Math.sin(t0 * 2.3), q = 1 - ease((t0 - 4.4) / 0.8), u = k * q; if (u > 0.02) { const a = cc.root.worldToLocal(G.hand_n.getWorldPosition(V3(0, 0, 0))), e = [0.62, 1.28 + 0.1 * w, 0.12]; ARSON.grip(cc, 0, mix2(Math.abs(a.x), e[0], u), mix2(a.y, e[1], u), mix2(a.z, e[2], u), 0.12, 0.2, -0.75 + 0.35 * w, 0.6); } G.head.rotation.y += side * 0.32 * u; G.head.rotation.x -= 0.1 * u; } } };
    const mix2 = (a, b, t) => a + (b - a) * t;
    REEL.play([
      {s:R('mkb1'), who:'Lin Mei', c, f:34, on() { st = 0; }, cam:u => at(4.6 - 1.0 * u, 2.2, 1.7, 0.2, 0, 1.25)},
      {d:MASK.DUR + 0.2, f:27, on() { st = 1; t0 = 0; sfx(520, 0.05, 'sine', 0.02); }, cam:u => at(2.3 - 0.5 * u, 1.35 + 0.35 * u, 1.62, 0.05, 0, 1.38 - 0.03 * Math.sin(u * 3.1))},
      {s:R('mkb2'), who:'Lin Mei', c, f:26, on() { MASK.off(c); st = 2; t0 = 0; }, cam:u => at(2.15 - 0.15 * u, 0.95, 1.5 + 0.03 * u, 0, 0, 1.45)},
      {s:R('mkb3'), who:'Lin Mei', c, f:42, on() { MASK.off(c); st = 3; t0 = 0; burst(E.confetti, v.pos.x + S * 5, v.pos.y + 3.4, v.pos.z + C * 5, 22, 2.4, [new THREE.Color(0x9fe0b0), new THREE.Color(0xffffff)]); }, cam:u => at(3.0 + 1.6 * u, 2.7, 1.45 + 0.75 * u, 0, 0, 1.3)}],
    {ac:'#7fe0c0', tick(dt) { T += dt; const w = sp * ease(T / 0.8); v.pos.x += S * w * dt; v.pos.z += C * w * dt; v.pos.y = gy(v.pos.x, v.pos.z); v.g.position.copy(v.pos); v.g.rotation.set(0, h, 0); v.wheels.forEach(q => { q.rotation.x += w * dt / (q.userData.r || 0.4); }); v.front.forEach(f => { f.rotation.y = Math.sin(T * 1.7) * 0.03; }); if (v.g.userData.crank) v.g.userData.crank.rotation.x += w * dt * 0.9; v.g.updateMatrixWorld(true); E.seatRider(v, c); c.hold = st ? hold : null; animChar(c, dt, 0, v.mode || 'ride'); p.pos.copy(v.pos); p.h = h; applyAir(dt); },
      end() { MASK.off(c); c.hold = null; v.vF = sp; v.vel && v.vel.set(S * sp, 0, C * sp); near.forEach(e => { e.c.root.visible = true; }); E.cam.snap = true; }}, () => { E.state = 'play'; }); }
  P._mask = {ride:maskRide, film:maskFilm, set:v => { mkS = v; }};
  P.always = (dt) => { // traffic on the ring road and the bullet train on its viaduct
    if (ring2) { const R = ring2.R, Y = ring2.RY + 0.6; for (const c of ring2) { c.t = (c.t + c.dir * c.sp * dt + 1) % 1; const lo = c.lane * c.dir; let x, z, ry;
      if (c.side === 0) { x = R.x0 + (R.x1 - R.x0) * c.t; z = R.z1 + lo; ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else if (c.side === 1) { x = R.x0 - lo; z = R.z0 + (R.z1 - R.z0) * c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      else if (c.side === 2) { x = R.x0 + (R.x1 - R.x0) * c.t; z = R.z0 - lo; ry = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { x = R.x1 + lo; z = R.z0 + (R.z1 - R.z0) * c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      c.v.g.position.set(x, Y, z); c.v.g.rotation.y = ry; } }
    if (cityTraffic) for (const c of cityTraffic) { c.t += c.dir * c.sp * dt; let x, z, ry;
      if (c.walk) { if (c.t > 145) c.dir = -1; if (c.t < -145) c.dir = 1; x = c.lane; z = c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      else if (c.westSt) { if (c.t > 500) c.t = -450; if (c.t < -450) c.t = 500; x = c.lane; z = c.t; ry = c.dir > 0 ? 0 : Math.PI; }
      else { if (c.t > NPATH) c.t -= NPATH; if (c.t < 0) c.t += NPATH; const q = npath(c.t), fx = q.tx * c.dir, fz = q.tz * c.dir; x = q.x - fz * c.lane; z = q.z + fx * c.lane; ry = Math.atan2(fx, fz); }
      if (c.g) { c.g.position.set(x, 0, z); c.g.rotation.y = ry; }
      if (c.c) { c.c.root.position.set(x, c.bike ? 0 : 0, z); c.c.root.rotation.y = ry; animChar(c.c, dt, c.walk ? c.sp : 0, c.bike ? 'ride' : 'walk'); } }
    if (streetCars) for (const c of streetCars) { c.t += c.dir * c.sp * dt; if (c.alongX) { if (c.t > 312) c.t = -340; if (c.t < -340) c.t = 312; c.v.g.position.set(c.t, 0, c.line + c.off); c.v.g.rotation.y = c.dir > 0 ? Math.PI / 2 : -Math.PI / 2; } else { if (c.t > 500) c.t = -450; if (c.t < -450) c.t = 500; c.v.g.position.set(c.line - c.off, 0, c.t); c.v.g.rotation.y = c.dir > 0 ? 0 : Math.PI; } }
    if (boats) boats.forEach(o => { o.a += o.sp * dt; const x = o.cx + Math.cos(o.a) * o.rx, z = o.cz + Math.sin(o.a) * o.rz; o.b.g.position.set(x, o.y + Math.sin(E.time * 1.3 + o.a * 5) * 0.04, z); o.b.g.rotation.y = Math.atan2(-Math.sin(o.a) * o.rx * Math.sign(o.sp), Math.cos(o.a) * o.rz * Math.sign(o.sp)); o.b.g.rotation.z = Math.sin(E.time * 0.9 + o.a) * 0.02; animChar(o.b.c, dt, 0, 'idle'); });
    for (const g of pals) { const d = Math.hypot(camera.position.x - g.x, camera.position.z - g.z); if (d > 60) continue; g.t -= dt; if (g.t < 0) { g.sp = (g.sp + 1 + (Math.random() * 3 | 0)) % 4; g.t = rand(3, 5.5); const c = g.L[g.sp]; c.talkT = g.t - 0.5; const o = g.L[(g.sp + 1 + (Math.random() * 3 | 0)) % 4]; if (Math.random() < 0.5) E.react(o, pick(['laugh', 'engage', 'think']), 2.4); } g.L.forEach((c, i) => animChar(c, dt, 0, i === g.sp && c.talkT > 0 ? 'talk' : 'idle')); }
    if (walkers) walkers.forEach(w => { w.z += w.dir * w.sp * dt; if (w.z > -84) w.dir = -1; if (w.z < -147) w.dir = 1; w.c.root.position.set(w.x, 0, w.z); w.c.root.rotation.y = w.dir > 0 ? 0 : Math.PI; animChar(w.c, dt, w.sp, 'walk'); });
    if (freight) { freight.position.x += 7 * dt; if (freight.position.x > 560) freight.position.x = -360; }
    if (E.state === 'play') { const pp = E.player.pos;   // water and rails: the nearest tourist boat putters along, the goods train rumbles past now and then
      if (boats) { let nb = null, nd = 1e9; boats.forEach(o => { const d = o.b.g.position.distanceTo(pp); if (d < nd) { nd = d; nb = o; } }); if (nb && nd < 32) SFX.loop('boat', 'veh_boat_loop', {pos:nb.b.g.position, ref:6, max:32}); }
      if (freight && Math.abs(freight.position.z - pp.z) < 60 && Math.abs(freight.position.x - 40 - pp.x) < 70 && E.time - (P._trainT || -99) > 30) { P._trainT = E.time; S('veh_train_pass', {pos:{x:clamp(pp.x, freight.position.x - 80, freight.position.x), z:freight.position.z}, ref:25, max:110}); } }
    if (bullet) { bullet.position.z += 42 * dt; if (bullet.position.z > 760) bullet.position.z = -740; }
    if (WT && waterMats) waterMats.forEach((m, i) => { m.map.offset.x = (E.time * 0.012 * (1 + i % 2 * 0.4)) % 1; m.map.offset.y = (E.time * 0.007) % 1; });
    if (turbines) turbines.forEach((r, i) => r.rotation.x += dt * (0.9 + (i % 3) * 0.12));
    if (bgSmoke) bgSmoke.forEach(b => { b.s.position.x = b.x + b.i * 14 + Math.sin(E.time * 0.1 + b.i) * 6; });
  };
  P._dbg = () => ({factories, piles, drone, gates, homes});
  P._air = (v) => { aqi = v; applyAir(0, true); };
  P.counters = () => [['🏭 ' + T('china.counterA'), fixed || 0, NEED2], ['♻️ ' + T('china.counterC'), photos || 0, NEED3], ['☀️ ' + T('china.counterD'), solar || 0, NEED4], ['🤝 ' + T('china.counterB'), E.count, P.need]];   // no cap: extras score
  P.overtime = true;
  P.goal = () => fmt(T('china.goal'), {n:fixed || 0, need:NEED2, p:photos || 0, need3:NEED3, s:solar || 0, need4:NEED4, m:E.count, need2:P.need});
  P.titleCam = (dt, t) => { camera.position.set(Math.sin(t * 0.06) * 50, 25, Math.cos(t * 0.06) * 50); camera.lookAt(0, 3, 0); };
  P.mini = {x0:X0, x1:X1, z0:Z0, z1:Z1,
    bg(g, mx, mz, s) { g.fillStyle = '#8a8880'; g.fillRect(mx(X0), mz(Z0), (X1 - X0) * s, (Z1 - Z0) * s); g.fillStyle = '#5a5a5e'; for (const b of E.boxes) if (b.h > 2 && b.x1 - b.x0 < 40) g.fillRect(mx(b.x0), mz(b.z0), (b.x1 - b.x0) * s, (b.z1 - b.z0) * s); g.fillStyle = '#5a7a8a'; g.fillRect(mx(-78), mz(-79), 76 * s, 11 * s); g.fillRect(mx(-78), mz(66), 102 * s, 7 * s); },
    marks(g, mx, mz) { factories.forEach(f => { g.fillStyle = f.done ? '#00c060' : f.detected ? '#ff8a00' : '#d0d0d0'; g.fillRect(mx(f.x) - 4, mz(f.z) - 4, 8, 8); g.strokeStyle = '#222'; g.strokeRect(mx(f.x) - 4, mz(f.z) - 4, 8, 8); });
      piles.forEach(pl => { g.fillStyle = pl.done ? '#2f8a3a' : '#1d5fb0'; g.beginPath(); g.arc(mx(pl.x), mz(pl.z), 2.4, 0, 7); g.fill(); });
      if (drone && drone.state !== 'off') { g.fillStyle = '#40ff90'; g.beginPath(); g.arc(mx(drone.pos.x), mz(drone.pos.z), 3, 0, 7); g.fill(); } }
  };
  P.focus = new THREE.Vector3(-8, 0, 0);
  // ---------- the meeting that leads into the drone race. The square celebrates; across the street Zhao Feng watches from the glass bay of his office in the
  // Lanyun tower, comes down, crosses the square to Lin Mei, introduces himself and invites her to his drone factory, with a dare: a drone race over the city.
  // Cuts between the square, the tower and the two speakers; subtitles with lip-sync; any key or a tap skips to the fade into the race.
  let meet = null;
  const MWHO = [0, 0, 1, 0, 1, 0, 0, 1, 0], MGEST = ['idle', 'bizTalk', 'talk', 'bizTalk', 'talk', 'bizTalk', 'bizTalk', 'talk', 'bizTalk'], TMA = 4.5, TMB = 8.0, TMC = 14.4, TMD = 18.0, TMF = 23.0;
  function meetSetup() {
    const lines = T('drone.meet'); if (!Array.isArray(lines) || lines.length < 9) return;
    const tw = E.boxes.filter(b => b.z0 <= 0 && b.z1 >= 0 && b.x0 > 40 && b.x0 < 70 && b.h > 25).sort((a, b) => a.x0 - b.x0)[0], X0 = tw ? tw.x0 : 55, y0 = 21;
    const g = new THREE.Group(); scene.add(g);
    const plane = (m, x, y, z, w, h, ry) => { const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z); o.rotation.y = ry; g.add(o); return o; };
    const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; };
    const logo = (g2, x, y, s, light) => { g2.save(); g2.translate(x, y); g2.scale(s, s); g2.fillStyle = light ? '#ffffff' : '#1d6fd8'; g2.beginPath(); g2.arc(-18, 6, 16, Math.PI * 0.5, Math.PI * 1.5); g2.arc(4, -6, 22, Math.PI, 0); g2.arc(26, 6, 16, Math.PI * 1.5, Math.PI * 0.5); g2.closePath(); g2.fill(); g2.restore(); };
    const office = LANYUN.build({x:X0, y:y0, parent:g}), ZX = X0 - office.D + 2.0;   // the glass volume and all that is in it (js/lanyunoffice.js); he stands two metres from the window
    // the company's name on the tower, and over the lobby
    const signT = cv(1024, 256, (q, w, h) => { logo(q, 150, 128, 3.2, true); q.fillStyle = '#ffffff'; q.font = 'bold 150px "Noto Sans SC", sans-serif'; q.textBaseline = 'middle'; q.fillText('蓝云', 280, 128); q.font = 'bold 92px Oswald, Arial'; q.fillText('LANYUN', 600, 134); });
    plane(new THREE.MeshBasicMaterial({map:signT, transparent:true, depthWrite:false}), X0 - 0.06, 36, 0, 13, 3.25, -Math.PI / 2);
    const lobT = cv(512, 64, (q, w, h) => { q.fillStyle = '#1d4f8a'; q.fillRect(0, 0, w, h); logo(q, 40, 34, 0.9, true); q.fillStyle = '#fff'; q.font = 'bold 34px "Noto Sans SC", sans-serif'; q.textBaseline = 'middle'; q.fillText('蓝云无人机', 80, 34); q.font = 'bold 26px Oswald, Arial'; q.fillText('LANYUN DRONES', 290, 35); });
    lobT.dispose();
    // Zhao Feng, the same man who will race her (business suit, glasses), at his window
    const zf = makeChar(Object.assign(outfit('business', false), {extras:[], npc:'npc_zhao'})); zf.keepLod = true; zf.mouthAmp = 0.9; scene.add(zf.root); zf.root.position.set(ZX, y0 + 0.024, 0); zf.root.rotation.y = -Math.PI / 2;
    const lin = E.player.c; lin.root.position.set(-8, 0, 4);
    crowd.forEach(p => { const q = p.c.root.position; if (q.x > -11 && Math.abs(q.z - 4) < 2.4) q.z = Math.min(q.z, 1.5) - (q.z > 1.5 ? 0.6 : 0); });   /* a clear path to Lin across the square */
    const plan = []; let tt = TMF; lines.forEach((s, i) => { if (!i) { plan.push({t0:TMB + 0.3, t1:TMC - 0.3, s, who:0, g:'idle', think:true}); return; } const d = Math.max(3.2, Math.min(8.5, 1.6 + [...s].length / (lang === 'zh' ? 7.5 : 17))); plan.push({t0:tt, t1:tt + d, s, who:MWHO[i], g:MGEST[i]}); tt += d; });
    const end = tt + 3.0; P.outroDur = end;
    const ui = document.createElement('div'); ui.id = 'cnUI'; ui.style.cssText = 'position:fixed;inset:0;z-index:40;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff';
    ui.innerHTML = `<div style="position:absolute;left:0;right:0;bottom:7vh;display:flex;flex-direction:column;align-items:center;gap:6px"><div id="cnName" style="background:#1d63c8;padding:3px 12px;font:700 15px Oswald,sans-serif;letter-spacing:.04em;display:none"></div>
      <div id="cnLine" style="background:rgba(6,14,28,.86);max-width:min(84vw,860px);padding:10px 18px;border-radius:8px;font:600 clamp(14px,2vw,20px)/1.42 Inter,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);display:none"></div></div>
      <div style="position:absolute;right:18px;bottom:16px;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.45);font:600 13px system-ui,sans-serif">⏭ ${esc(T('ui.skipCine'))}</div>
      <div id="cnFade" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity 1.2s"></div>`;
    document.body.appendChild(ui);
    const skip = (e) => { if (!meet || E.state !== 'outro' || E.outroT < 1.2) return; if (e && e.type === 'keydown' && e.repeat) return; meet.skipReq = true; };
    addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
    let was = null; try { was = CINE._k.hideHud(); } catch (err) {}
    meet = {office, ZX, door:(P._doors || [])[4], X0, y0, zf, lin, plan, end, ui, skip, was, shot:'', camP:new THREE.Vector3(), camL:new THREE.Vector3(), sayLi:-1, sayEnd:0};
  }
  function meetDone() { if (!meet) return; removeEventListener('keydown', meet.skip, true); removeEventListener('pointerdown', meet.skip, true); try { if (meet.was) CINE._k.restoreHud(meet.was); } catch (err) {} meet = null; }
  function meetUpdate(dt, t) {
    const M = meet, zf = M.zf, lin = M.lin, X0 = M.X0, y0 = M.y0, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    if (M.skipReq) { M.skipReq = false; if (E.outroT < M.end - 1.4) E.outroT = t = M.end - 1.4; }
    if (t > M.end - 1.35 && !M.faded) { M.faded = true; const f = document.getElementById('cnFade'); if (f) f.style.opacity = 1; S('cine_whoosh'); }
    if (t >= M.end - 0.05) meetDone();
    const li = M.plan.findIndex(o => t >= o.t0 && t < o.t1), L = li >= 0 ? M.plan[li] : null, nmEl = document.getElementById('cnName'), lnEl = document.getElementById('cnLine');
    if (lnEl) { if (!L) { lnEl.style.display = 'none'; nmEl.style.display = 'none'; } else { const nm = L.who ? T('china.hero') : T('drone.owner'), n = Math.min([...L.s].length, Math.floor((t - L.t0) * (lang === 'zh' ? 20 : 46)) + 1);
        nmEl.style.display = ''; nmEl.textContent = L.think ? nm + ' (' + T('drone.thinking') + ')' : nm; nmEl.style.background = L.who ? '#00a651' : '#1d63c8'; lnEl.style.display = ''; lnEl.style.fontStyle = L.think ? 'italic' : 'normal'; lnEl.textContent = [...L.s].slice(0, n).join(''); } }
    if (L && !L.think && M.sayLi !== li) { M.sayLi = li; const c = L.who ? lin : zf, n = [...L.s].length, d = Math.max(1.2, Math.min(n * (lang === 'zh' ? 0.2 : 0.058), L.t1 - L.t0 - 0.5)); c.sayText = L.s; c.sayDur = d; M.sayEnd = L.t0 + d; }
    const speaking = L && !L.think && t < M.sayEnd; if (speaking) (L.who ? lin : zf).talkT = 0.12;
    // where Zhao Feng is: at his window, then out of the lobby, then crossing the square to Lin; the square's people
    const lp = lin.root.position, zp = zf.root.position; let zMode = 'idle', zSpeed = 0;
    if (t < TMC) { M.office.tick(dt); zp.set(M.ZX, y0 + 0.024, 0); zf.root.rotation.y = -Math.PI / 2; zMode = t > 10.9 && t < 12.6 ? 'cheer' : 'idle';
      if (t > 13.0) { const k = Math.min(1, (t - 13.0) / 0.5); zf.root.rotation.y = -Math.PI / 2 + k * Math.PI; zp.x = M.ZX + Math.max(0, t - 13.3) * 1.3; zMode = 'walk'; zSpeed = 1.3; } } else if (!M.dark) { M.dark = true; M.office.light(false); }
    else if (t < TMD) { const k = (t - TMC) / (TMD - TMC); const w = Math.max(0, (t - TMC - 0.75) / (TMD - TMC - 0.75)); zp.set(X0 - 0.5 - w * 7.6, w < 0.3 ? 0.1 : 0, 0); zf.root.rotation.y = -Math.PI / 2; zMode = w > 0 ? 'walk' : 'idle'; zSpeed = w > 0 ? 7.6 / (TMD - TMC - 0.75) : 0; if (M.door) M.door.userData.open(Math.min(1, Math.max(0, (t - TMC - 0.1) / 0.7)) * (1 - Math.min(1, Math.max(0, (t - TMD + 0.55) / 0.5)))); }
    else if (t < TMF - 0.6) { const k = Math.min(1, (t - TMD) / (TMF - 0.6 - TMD)); zp.set(6 - k * 11.9, 0, 4.3 - k * 0.15); zf.root.rotation.y = -Math.PI / 2; zMode = k < 1 ? 'walk' : 'idle'; zSpeed = k < 1 ? 1.7 : 0; }
    else { zp.set(-5.9, 0, 4.15); zf.root.rotation.y = Math.atan2(lp.x - zp.x, lp.z - zp.z) + (L && L.who === 0 ? 0 : 0.35); zMode = t < TMF ? 'greet' : L && L.who === 0 && speaking ? L.g : t > M.end - 2.6 ? 'greet' : 'idle'; }
    lp.set(-8, 0, 4); let lMode = 'cheer';
    if (t > TMD + 1.6) { const want = Math.atan2(zp.x - lp.x, zp.z - lp.z) + (L && L.who === 1 ? 0 : 0.35); lin.root.rotation.y += Math.atan2(Math.sin(want - lin.root.rotation.y), Math.cos(want - lin.root.rotation.y)) * (1 - Math.exp(-dt * 4)); lMode = L && L.who === 1 && speaking ? L.g : t > M.end - 2.6 ? 'greet' : t < TMF ? 'greet' : 'idle'; }
    else lin.root.rotation.y = Math.PI;
    animChar(zf, dt, zSpeed, zMode); animChar(lin, dt, 0, lMode);
    const mid = V3((lp.x + zp.x) / 2, 0, (lp.z + zp.z) / 2);
    crowd.forEach((p, i) => { if (t > TMD + 2) { const want = Math.atan2(mid.x - p.c.root.position.x, mid.z - p.c.root.position.z); p.c.root.rotation.y += Math.atan2(Math.sin(want - p.c.root.rotation.y), Math.cos(want - p.c.root.rotation.y)) * (1 - Math.exp(-dt * 2)); }
      animChar(p.c, dt, 0, t < TMF || t > M.end - 2.6 ? (p.flag ? 'flag' : 'cheer') : (i % 4 === 0 ? 'cheer' : 'idle')); });
    if (t > TMF - 0.6) for (const c of ALLCHARS) if (c !== zf && c !== lin && c.root.parent && Math.hypot(c.root.position.x - camera.position.x, c.root.position.z - camera.position.z) < 3.4) c.wayOff = performance.now() + 900;   /* nobody strolls in front of the lens while the two of them talk */
    // the camera
    const cp = V3(0, 0, 0), cl = V3(0, 0, 0); let shot = '';
    if (t < TMA) { const a = t * 0.1; shot = 'sq'; cp.set(-8 + Math.sin(a) * 16, 8, 16); cl.set(-8, 6, -20); }
    else if (t < TMB) { const k = (t - TMA) / (TMB - TMA), e = k * k * (3 - 2 * k); shot = 'tower'; cp.set(28 + e * 8, 15 + e * 4, -10 + e * 5); cl.set(X0 - 4.2, y0 + 1.7, 0); }
    else if (t < TMB + 2.7) { const k = (t - TMB) / 2.7, e = k * k * (3 - 2 * k), w = X0 - M.office.D; shot = 'bayW'; cp.set(w + 0.5 + 0.25 * e, y0 + 2.25 - 0.25 * e, 4.3 - 0.9 * e); cl.set(X0 - 2.6, y0 + 1.28, -0.9); }   /* the whole room, from the corner of the glass */
    else if (t < TMC) { const k = (t - TMB - 2.7) / (TMC - TMB - 2.7), w = X0 - M.office.D; shot = 'bay'; cp.set(w + 0.22, y0 + 1.7, 1.15 - k * 0.4); cl.set(t > 13 ? zp.x : M.ZX, y0 + 1.6, -0.1); }
    else if (t < TMD) { const k = (t - TMC) / (TMD - TMC); shot = 'door'; cp.set(X0 - 6.5 - k * 0.5, 1.62 + k * 0.12, -2.05 + k * 0.25); cl.set(Math.min(zp.x, X0 - 1.2) + 0.2, 1.5, zp.z); }
    else if (t < TMF) { shot = 'cross'; cp.set(-11.6, 1.8, 6.6); cl.set(zp.x, 1.5, zp.z); }
    else if (L) { const d = V3(zp.x - lp.x, 0, zp.z - lp.z).normalize(), sd = V3(d.z, 0, -d.x), toZ = L.who === 0, sp = toZ ? zp : lp, ls = toZ ? lp : zp, a = (t - L.t0) / (L.t1 - L.t0), close = li % 3 === 0;
      shot = 'dlg' + li; if (close) { const r = 2.3 - a * 0.35; cp.copy(sp).addScaledVector(d, (toZ ? 1 : -1) * -r).addScaledVector(sd, (toZ ? 1 : -1) * 1.05); cp.y = toZ ? 1.7 : 1.62; cl.copy(sp); cl.y = toZ ? 1.62 : 1.5; }
      else { const r = 1.45 - a * 0.2; cp.copy(ls).addScaledVector(d, (toZ ? 1 : -1) * -r).addScaledVector(sd, (toZ ? 1 : -1) * 0.72); cp.y = toZ ? 1.74 : 1.92; cl.copy(sp); cl.y = toZ ? 1.57 : 1.45; } }
    else { shot = 'two'; cp.set(-7, 2.3, 9.5); cl.set(mid.x, 1.4, mid.z); }
    if (shot !== M.shot) { M.shot = shot; M.camP.copy(cp); M.camL.copy(cl); } else { M.camP.lerp(cp, 1 - Math.exp(-dt * 3)); M.camL.lerp(cl, 1 - Math.exp(-dt * 4)); }
    camera.position.copy(M.camP); camera.lookAt(M.camL); const fv = shot === 'bayW' ? 58 : /^dlg|bay/.test(shot) ? 40 : 55; if (camera.fov !== fv) { camera.fov = fv; camera.updateProjectionMatrix(); }
  }
  P.outroDur = 10.5;   // the square celebrates; with the drone race still to come, the meeting with Zhao Feng follows (meetSetup sets the length)
  P.callChar = () => (window.DRONERACE && DRONERACE.lastLin) || null;   // the closing call to Léa is made from the Lanyun roof, after the race
  P.outroStart = () => {
    if (typeof MASK !== 'undefined') MASK.off(E.player.c); mkS = 2; aqiEl.style.display = 'none'; aqi = 45; applyAir(0, true); if (drone) { drone.state = 'off'; drone.g.visible = false; } if (droneHud) droneHud.style.display = 'none'; factories.forEach(f => f.el.style.display = 'none'); homes.forEach(h => h.el.style.display = 'none');
    E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; });
    for (let i = 0; i < 18; i++) { const o = outfit(pick(['crowd', 'grandpa', 'grandma', 'uni'])); o.skin = pick([0xf0d0b0, 0xe8c4a0]); o.hair = 0x0d0b0a; if (Math.random() < 0.4) o.flag = 'cn'; const c = makeChar(o); c.root.position.set(-8 + rand(-8, 8), 0, rand(-4, 4)); c.root.rotation.y = rand(0, 6); scene.add(c.root); crowd.push({c, flag:!!o.flag}); }
    P.outroDur = 10.5; meet = null; if (window.DRONERACE && !E.drPassed) try { meetSetup(); } catch (err) { console.error(err); meet = null; }
  };
  P.outroUpdate = (dt, t) => {
    applyAir(dt);
    if (meet) { meetUpdate(dt, t); if (Math.random() < dt * (t < 21 ? 2 : 0.5)) burst(E.confetti, rand(-20, 4), rand(6, 10), rand(-8, 6), 30, 3, [new THREE.Color(0xde2910), new THREE.Color(0xffde00), new THREE.Color(0x3d8fe0)]); return; }
    if (false) { let el = document.getElementById('cnCall'); if (!el) { el = document.createElement('div'); el.id = 'cnCall'; el.style.cssText = 'position:fixed;left:50%;bottom:12vh;transform:translateX(-50%);z-index:40;background:rgba(6,14,28,.86);color:#fff;max-width:min(84vw,860px);padding:10px 18px;border-radius:8px;font:600 clamp(14px,2vw,20px)/1.42 Inter,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.35);pointer-events:none'; document.body.appendChild(el); }
      const txt = '📱 ' + T('drone.owner') + ': ' + T('drone.call'), ch = [...txt], n = Math.min(ch.length, Math.floor((t - 3.2) * (lang === 'zh' ? 20 : 46)) + 3); el.textContent = ch.slice(0, n).join(''); }
    const a = t * 0.1;
    camera.position.lerp(tmpV.set(-8 + Math.sin(a) * 16, 8, 16), 1 - Math.exp(-dt * 1.2)); camera.lookAt(-8, 6, -20);
    const pc = E.player.c; pc.root.position.set(-8, 0, 4); pc.root.rotation.y = Math.PI; animChar(pc, dt, 0, 'cheer');
    crowd.forEach(p => animChar(p.c, dt, 0, p.flag ? 'flag' : 'cheer'));
    if (Math.random() < dt * 2) burst(E.confetti, rand(-20, 4), rand(6, 10), rand(-8, 6), 30, 3, [new THREE.Color(0xde2910), new THREE.Color(0xffde00), new THREE.Color(0x3d8fe0)]);
  };
  P.news = () => ({kicker:T('china.news.kicker'), title:T('china.news.title'), line:T(E.drWon ? 'china.news.lineDr' : 'china.news.line'),
    bars:[[T('china.news.a'), 74, 'linear-gradient(90deg,#3d8fe0,#9fd8ff)', T('china.news.won')], [T('china.news.b'), 26, '#888']]});
  return P;
})());
