// =====================================================================
// Opening cut-scene (New Game): Cape Town. The nine heroes met by chance at a sea-front hostel; on the last evening, on the bar terrace at sunset,
// each one tells where they come from, they toast in their own languages and take a group selfie. Next morning, at the airport, the departures
// board shows the nine flights home; they say goodbye and the game starts (Rio first).
// Own scenes, own camera, drawn full-screen through the CINE loop (CINE._k gives the shared cut-scene helpers).
// =====================================================================
const OPENING = (() => {
  const ease = (x) => x * x * (3 - 2 * x), clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ORDER = ['rio', 'amazon', 'houston', 'barcelona', 'paris', 'ba', 'delhi', 'china', 'geneva'];
  // seats around the long table: the even speakers sit with their back to the sea (facing the bar), the odd ones face the sea
  const SEAT = {rio:[-2.4, -1], amazon:[-1.8, 1], houston:[-1.2, -1], barcelona:[-0.6, 1], paris:[0, -1], ba:[0.6, 1], delhi:[1.2, -1], china:[1.8, 1], geneva:[2.4, -1]};
  const TZ = 0.98, SEAT_Y = 0.47;   // chair rows at z = ±TZ
  let op = null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const MT = (c, o) => stdMat(Object.assign({color:c, roughness:0.8}, o || {}));

  // ---------------------------------------------------------------- textures
  function woodTex(base, dark, planks) { return canvasTex(512, 512, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const n = planks || 8, ph = h / n;
    for (let i = 0; i < n; i++) { const y = i * ph; g.fillStyle = `rgba(0,0,0,${0.04 + Math.random() * 0.08})`; g.fillRect(0, y, w, ph); g.fillStyle = dark; g.fillRect(0, y, w, 2);
      for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,30,10,${0.05 + Math.random() * 0.08})`; g.lineWidth = 1; g.beginPath(); const yy = y + Math.random() * ph; g.moveTo(0, yy); g.bezierCurveTo(w * 0.3, yy + (Math.random() - 0.5) * 6, w * 0.6, yy + (Math.random() - 0.5) * 6, w, yy); g.stroke(); }
      g.fillStyle = dark; g.fillRect(Math.random() * w, y, 2, ph); }
    noiseOverlay(g, w, h, 0.05, 2); }); }
  function wallTex(col) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.05, 3); }); }
  function winTex(wall, lit) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.04, 3);
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { const on = Math.random() < lit; g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x * 128 + 30, y * 128 + 26, 68, 84); g.fillStyle = on ? '#ffcf8a' : '#5d6a78'; g.fillRect(x * 128 + 34, y * 128 + 30, 60, 76); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x * 128 + 26, y * 128 + 108, 76, 6); } }); }
  function glitterTex() { return canvasTex(256, 1024, (g, w, h) => { g.clearRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) { const y = Math.random() * h, f = y / h, x = w / 2 + (Math.random() - 0.5) * w * (0.25 + f * 0.75) * 0.95, a = (0.25 + Math.random() * 0.75) * (0.35 + f * 0.65);
      g.fillStyle = `rgba(255,${200 + Math.random() * 55 | 0},${120 + Math.random() * 90 | 0},${a})`; g.fillRect(x, y, 2 + Math.random() * 10 * (0.3 + f), 1 + f * 2); } }); }
  function boardTex(rows, title, sub, hiRow, blink) { return canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#0b0f17'; g.fillRect(0, 0, w, h); g.fillStyle = '#141b28'; g.fillRect(0, 0, w, 66);
    g.fillStyle = '#ffcc33'; g.font = '700 34px Oswald, Arial Narrow, sans-serif'; g.textBaseline = 'middle'; g.fillText('✈ ' + title, 22, 34); g.fillStyle = '#8fa3c0'; g.font = '600 20px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(sub, w - 22, 34); g.textAlign = 'left';
    const top = 78, rh = (h - top - 8) / rows.length;
    rows.forEach((r, i) => { const y = top + i * rh + rh / 2; if (i % 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(0, y - rh / 2, w, rh); }
      g.font = '600 25px "Courier New", monospace'; g.fillStyle = '#f2f2f2'; g.fillText(r[0], 22, y); g.fillText(r[1], 140, y);
      g.fillStyle = '#ffd34d'; g.font = '700 26px Inter, sans-serif'; g.fillText(r[2], 245, y);
      g.font = '600 25px "Courier New", monospace'; g.fillStyle = '#f2f2f2'; g.fillText(r[3], 690, y);
      const st = r[4], hi = i === hiRow; g.fillStyle = hi ? (blink ? '#35d07f' : '#1d7a4a') : '#8fd0ff'; g.font = '700 22px Inter, sans-serif'; g.fillText(st, 790, y); }); }); }

  // ---------------------------------------------------------------- small props
  function palm(p, x, y, z, hgt, lean) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const bark = MT(0x7a5a3a, {roughness:1}), leaf = MT(0x2f6a2a, {roughness:0.9, side:THREE.DoubleSide});
    let px = 0, py = 0; const n = 7; for (let i = 0; i < n; i++) { const s = mesh(CG.cyl, bark, g, px, py + hgt / n / 2, 0); s.scale.set(0.2 - i * 0.012, hgt / n, 0.2 - i * 0.012); s.rotation.z = -lean * 0.6; px += Math.sin(lean) * hgt / n * 0.6; py += hgt / n; }
    for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2, f = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.5, 6, 1), leaf); const pos = f.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const u = (pos.getX(i) + 1.3) / 2.6; pos.setY(i, pos.getY(i) * (1 - u * 0.7) - u * u * 0.9); } f.geometry.computeVertexNormals();
      f.position.set(px + Math.cos(a) * 1.25, py, Math.sin(a) * 1.25); f.rotation.set(-0.15, -a, 0, 'YXZ'); f.castShadow = true; g.add(f); }
    return g; }
  function pot(p, x, z, s) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); mesh(CG.cyl, MT(0xb5653a), g, 0, 0.3 * s, 0).scale.set(0.32 * s, 0.6 * s, 0.32 * s);
    for (let i = 0; i < 6; i++) mesh(CG.blob, MT([0x3f7a34, 0x4f8a3a, 0x356a2c][i % 3]), g, (Math.random() - 0.5) * 0.4 * s, (0.8 + Math.random() * 0.5) * s, (Math.random() - 0.5) * 0.4 * s).scale.setScalar((0.25 + Math.random() * 0.15) * s); return g; }
  function chair(p, x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const w = MT(0x6b4426, {roughness:0.7}), mt = MT(0x2a2a2a, {roughness:0.5, metalness:0.5});
    mesh(CG.box, w, g, 0, 0.45, 0).scale.set(0.46, 0.04, 0.44); mesh(CG.box, w, g, 0, 0.86, -0.21).scale.set(0.46, 0.3, 0.03);
    [[-0.2, -0.19], [0.2, -0.19], [-0.2, 0.19], [0.2, 0.19]].forEach(([a, b]) => mesh(CG.cyl, mt, g, a, 0.22, b).scale.set(0.018, 0.45, 0.018)); [-0.2, 0.2].forEach(a => mesh(CG.cyl, mt, g, a, 0.66, -0.21).scale.set(0.018, 0.42, 0.018)); return g; }
  function glass(color, h = 0.13) { const g = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, h, 14, 1, true), stdMat({color:0xdfeff5, transparent:true, opacity:0.35, roughness:0.05, metalness:0.1, side:THREE.DoubleSide}));
    gl.position.y = h / 2; g.add(gl); const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.027, h * 0.72, 14), stdMat({color, transparent:true, opacity:0.85, roughness:0.15, emissive:color, emissiveIntensity:0.12})); liq.position.y = h * 0.36 + 0.004; g.add(liq);
    const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.008, 14), gl.material); bot.position.y = 0.004; g.add(bot); return g; }

  // ---------------------------------------------------------------- the terrace
  function buildTerrace() {
    const s = new THREE.Scene(); const st = {scene:s, chars:{}, upd:[]};
    const sunDir = V(0.34, 0.045, -1).normalize();
    const u = {top:{value:lin(0x34508f)}, bot:{value:lin(0xf3a160)}, sunDir:{value:sunDir}, night:{value:0}};
    s.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({uniforms:u, side:THREE.BackSide, depthWrite:false, fog:false, vertexShader:SKY_V, fragmentShader:SKY_F})));
    s.fog = new THREE.Fog(lin(0xe9a77a), 260, 1400);
    const sunG = glowSprite('rgba(255,236,190,1)', 'rgba(255,150,70,0)', 150); sunG.position.copy(sunDir).multiplyScalar(1300); s.add(sunG);
    const halo = glowSprite('rgba(255,170,90,.55)', 'rgba(255,120,60,0)', 520); halo.position.copy(sunDir).multiplyScalar(1310); s.add(halo);
    s.add(new THREE.HemisphereLight(lin(0xffd2b0), lin(0x5a4a6a), 0.75));
    const sun = new THREE.DirectionalLight(lin(0xffb070), 2.3); sun.position.copy(sunDir).multiplyScalar(60); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-12, right:12, top:12, bottom:-12, near:1, far:140}); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(lin(0xffe2c0), 0.55); fill.position.set(-2, 4, 9); s.add(fill);   // soft bounce from the bar side, so the faces against the sun keep their colours
    // sea, beach, promenade below the terrace (the terrace sits one floor up)
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 2000), stdMat({color:0x1c4a6e, roughness:0.32, metalness:0.15})); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -4.2, -1020); s.add(sea);
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({map:glitterTex(), transparent:true, blending:THREE.AdditiveBlending, depthWrite:false, fog:false}));
    gl.rotation.x = -Math.PI / 2; gl.rotation.z = Math.atan2(sunDir.x, -sunDir.z); gl.scale.set(180, 1300, 1); gl.position.set(sunDir.x / -sunDir.z * 680, -4.15, -680); s.add(gl);
    st.upd.push((dt, t) => { gl.material.map.offset.y = (t * 0.012) % 1; gl.material.opacity = 0.75 + Math.sin(t * 1.7) * 0.08; });
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(400, 34), stdMat({color:0xe8c9a0, roughness:1})); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -4.1, -26); sand.receiveShadow = true; s.add(sand);
    const foam = new THREE.Mesh(new THREE.PlaneGeometry(400, 1.4), new THREE.MeshBasicMaterial({color:0xffffff, transparent:true, opacity:0.55})); foam.rotation.x = -Math.PI / 2; foam.position.set(0, -4.12, -42.5); s.add(foam);
    st.upd.push((dt, t) => { foam.position.z = -42.5 + Math.sin(t * 0.5) * 0.9; foam.material.opacity = 0.35 + Math.sin(t * 0.5 + 1) * 0.2; });
    const prom = new THREE.Mesh(new THREE.PlaneGeometry(400, 6), stdMat({color:0x9a958c, roughness:0.95})); prom.rotation.x = -Math.PI / 2; prom.position.set(0, -4.05, -7); prom.receiveShadow = true; s.add(prom);
    for (let x = -60; x <= 60; x += 9) palm(s, x + (x % 2) * 1.5, -4, -9.5, 6.5 + Math.abs(Math.sin(x)) * 1.5, 0.15 + Math.sin(x * 1.3) * 0.12);
    // Table Mountain, Lion's Head and the Twelve Apostles ridge behind the hostel, lit pink by the setting sun
    const rock = stdMat({color:0x9c7a80, roughness:1, flatShading:true}), rockFar = stdMat({color:0x8b7f9c, roughness:1, flatShading:true});
    const mesa = (pts, z, depth, mat) => { const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => sh.lineTo(p[0], p[1])); const g = new THREE.ExtrudeGeometry(sh, {depth, bevelEnabled:false}); const m = new THREE.Mesh(g, mat); m.position.z = z; s.add(m); return m; };
    mesa([[-420, -5], [-330, 120], [-300, 210], [-260, 236], [60, 240], [140, 232], [175, 205], [230, 150], [300, 175], [330, 160], [420, 60], [520, -5]], 1050, 120, rock);
    mesa([[-900, -5], [-640, 70], [-560, 112], [-500, 96], [-430, 130], [-380, 60], [-300, -5]], 980, 80, rockFar);
    const lion = new THREE.Mesh(new THREE.ConeGeometry(120, 260, 7), rock); lion.position.set(-640, 120, 820); lion.scale.set(1, 1, 0.8); s.add(lion);
    const sig = new THREE.Mesh(new THREE.SphereGeometry(200, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), rock); sig.position.set(-860, -5, 760); sig.scale.set(1.3, 0.45, 0.8); s.add(sig);
    // the hostel: deck, glass balustrade on the sea side, the bar pavilion behind, the main building on the left
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(16, 9.5), stdMat({map:woodTex('#a77a50', '#5a3a22', 12), roughness:0.8})); deck.material.map.repeat.set(3, 2); deck.rotation.x = -Math.PI / 2; deck.rotation.z = Math.PI / 2; deck.position.set(0, 0, 0.6); deck.receiveShadow = true; s.add(deck);
    const slab = mesh(CG.box, MT(0xeee6da), s, 0, -2.13, 0.6); slab.scale.set(16, 4.2, 9.5);
    const steel = MT(0x3a3d42, {roughness:0.4, metalness:0.7}), glassM = stdMat({color:0xcfe6ee, transparent:true, opacity:0.16, roughness:0.05, metalness:0.2, depthWrite:false});
    for (let x = -7.5; x < 7.6; x += 1.5) { mesh(CG.box, glassM, s, x + 0.75, 0.55, -4.1).scale.set(1.46, 1.0, 0.02); mesh(CG.cyl, steel, s, x, 0.55, -4.1).scale.set(0.025, 1.1, 0.025); }
    mesh(CG.box, MT(0x7a5232, {roughness:0.6}), s, 0, 1.08, -4.1).scale.set(15.2, 0.06, 0.12);
    const bw = wallTex('#f3ede2'), trim = MT(0x2c5f8a);
    const bar = new THREE.Group(); s.add(bar); bar.position.set(1, 0, 5.3);
    mesh(CG.box, stdMat({map:bw, roughness:0.9}), bar, 0, 1.7, 0.2).scale.set(9, 3.4, 0.4);
    for (const x of [-3.2, -1.1, 1.1, 3.2]) { const w = mesh(CG.box, stdMat({color:0xffc27a, emissive:0xffa64a, emissiveIntensity:0.9}), bar, x, 1.75, -0.02); w.scale.set(1.5, 1.5, 0.05); mesh(CG.box, trim, bar, x, 2.55, -0.05).scale.set(1.62, 0.08, 0.08); mesh(CG.box, trim, bar, x, 0.96, -0.05).scale.set(1.62, 0.08, 0.08); }
    mesh(CG.box, MT(0xe2d6c4), bar, 0, 3.45, -0.15).scale.set(9.4, 0.14, 1.0);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.62), new THREE.MeshBasicMaterial({map:textTex(['SEA VIEW HOSTEL · BAR'], {w:640, h:116, bg:'#1d4a6e', color:'#ffe3a6', size:52})})); sign.position.set(0, 3.0, -0.07); bar.add(sign); sign.rotation.y = Math.PI;
    const counter = mesh(CG.box, stdMat({map:woodTex('#7a4e2c', '#3a2414', 5), roughness:0.6}), bar, -3.2, 0.55, -1.0); counter.scale.set(2.6, 1.1, 0.6); mesh(CG.box, MT(0x2a2a2a, {roughness:0.3}), bar, -3.2, 1.12, -1.0).scale.set(2.7, 0.05, 0.7);
    for (let i = 0; i < 9; i++) { const b = mesh(CG.cyl, stdMat({color:[0x2f6a3a, 0x7a3a1a, 0xd8c070, 0x3a5a8a][i % 4], roughness:0.2, transparent:true, opacity:0.9}), bar, -4.2 + i * 0.25, 1.28, -0.85); b.scale.set(0.04, 0.26, 0.04); }
    const left = new THREE.Group(); s.add(left); left.position.set(-9.6, 0, 1); { const wt = winTex('#f3ede2', 0.55); wt.repeat.set(1.6, 7); const lb = mesh(CG.box, stdMat({map:wt, roughness:0.9, emissive:0xffffff, emissiveMap:wt, emissiveIntensity:0.12}), left, 0, 3, 0); lb.scale.set(3.2, 14, 12); }
    // the sea-front: a row of pastel buildings either side, their windows lighting up
    { let x = -14; const cols = ['#f4e3c8', '#d9ecf2', '#f2d2d0', '#f6efc8', '#e2f0dc', '#efe9e1', '#cfe0ee']; while (x > -90) { const w = 6 + Math.random() * 5, hh = 6 + Math.random() * 12, d = 10; const wt = winTex(cols[Math.floor(Math.random() * cols.length)], 0.5); wt.repeat.set(w / 3, hh / 3);
        const m = new THREE.Mesh(CG.box, stdMat({map:wt, roughness:0.9, emissive:0xffffff, emissiveMap:wt, emissiveIntensity:0.15})); m.scale.set(w - 0.4, hh, d); m.position.set(x - w / 2, -4.1 + hh / 2, 4); m.castShadow = m.receiveShadow = true; s.add(m); x -= w; }
      x = 10; while (x < 90) { const w = 6 + Math.random() * 5, hh = 5 + Math.random() * 11, d = 10; const wt = winTex(cols[Math.floor(Math.random() * cols.length)], 0.5); wt.repeat.set(w / 3, hh / 3);
        const m = new THREE.Mesh(CG.box, stdMat({map:wt, roughness:0.9, emissive:0xffffff, emissiveMap:wt, emissiveIntensity:0.15})); m.scale.set(w - 0.4, hh, d); m.position.set(x + w / 2, -4.1 + hh / 2, 6); m.castShadow = m.receiveShadow = true; s.add(m); x += w; } }
    for (let fy = -1; fy < 3; fy++) for (let z = -4.5; z <= 4.5; z += 1.8) { const w = mesh(CG.box, stdMat({color:fy < 0 ? 0x6a7a8a : 0xffc98a, emissive:fy < 0 ? 0x000000 : 0xff9a3a, emissiveIntensity:Math.random() < 0.6 ? 0.7 : 0.05}), left, 1.62, fy * 3 + 2.1, z); w.scale.set(0.05, 1.3, 0.9); mesh(CG.box, trim, left, 1.66, fy * 3 + 1.35, z).scale.set(0.12, 0.08, 1.1); }
    mesh(CG.box, MT(0xe2d6c4), left, 0, 10.1, 0).scale.set(3.5, 0.3, 12.3);
    // festoon lights over the terrace
    const bulbM = new THREE.MeshBasicMaterial({color:lin(0xffd59a)}), wire = new THREE.LineBasicMaterial({color:0x222222});
    const poles = [[-7.6, -3.9], [7.6, -3.9], [-7.6, 4.9], [7.6, 4.9]]; poles.forEach(([x, z]) => mesh(CG.cyl, steel, s, x, 1.6, z).scale.set(0.05, 3.2, 0.05));
    const strand = (a, b, sag) => { const pts = []; for (let i = 0; i <= 24; i++) { const f = i / 24; const p = V(a[0] + (b[0] - a[0]) * f, 3.15 - Math.sin(f * Math.PI) * sag, a[1] + (b[1] - a[1]) * f); pts.push(p); if (i % 2 === 0 && i > 0 && i < 24) { const bb = mesh(CG.sph, bulbM, s, p.x, p.y - 0.09, p.z); bb.scale.setScalar(0.05); bb.castShadow = false; } }
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); };
    strand(poles[0], poles[3], 0.7); strand(poles[1], poles[2], 0.7); strand(poles[0], poles[1], 0.45); strand([-7.6, 0.5], [7.6, 0.5], 0.6);
    [[-3, 1.2], [3, 1.2]].forEach(([x, z]) => { const pl = new THREE.PointLight(lin(0xffb46a), 0.9, 9, 2); pl.position.set(x, 2.6, z); s.add(pl); });
    // the long table, chairs, plates, glasses, a few candle jars
    const tab = new THREE.Group(); s.add(tab); const tw = stdMat({map:woodTex('#8a5a34', '#4a2c16', 6), roughness:0.55});
    mesh(CG.box, tw, tab, 0, 0.76, 0).scale.set(6.4, 0.06, 1.3); [[-3, -0.55], [3, -0.55], [-3, 0.55], [3, 0.55], [0, -0.55], [0, 0.55]].forEach(([x, z]) => mesh(CG.box, MT(0x3a2414), tab, x, 0.37, z).scale.set(0.07, 0.74, 0.07));
    const runner = mesh(CG.box, MT(0xe7dccb, {roughness:1}), tab, 0, 0.792, 0); runner.scale.set(6.2, 0.004, 0.38);
    st.glasses = {};
    for (const id of ORDER) { const [x, side] = SEAT[id]; chair(s, x, side * TZ, side < 0 ? 0 : Math.PI);
      const pl = mesh(CG.cyl, MT(0xf6f3ee, {roughness:0.4}), tab, x, 0.795, side * 0.4); pl.scale.set(0.17, 0.012, 0.17);
      const g = glass([0xf2b632, 0xd23a3a, 0xf6d98a, 0x9a1a2a, 0xf2e6c0, 0x7a2030, 0xf4a020, 0xc8e0a0, 0xe8c058][ORDER.indexOf(id)]); g.position.set(x + 0.22, 0.79, side * 0.36); tab.add(g); st.glasses[id] = g; }
    for (const x of [-1.5, 1.5]) { const c = mesh(CG.cyl, stdMat({color:0xfff2d0, emissive:0xffb050, emissiveIntensity:1.2, transparent:true, opacity:0.9}), tab, x, 0.84, 0); c.scale.set(0.05, 0.09, 0.05); }
    for (const [x, kind] of [[-0.3, 0], [0.9, 1], [-2.1, 1], [2.7, 0]]) { const b = mesh(CG.hem, MT(kind ? 0xd8a050 : 0xf4f0e6), tab, x, 0.79, 0); b.scale.set(0.16, 0.07, 0.16); b.rotation.x = Math.PI;
      for (let i = 0; i < 5; i++) mesh(CG.sph, MT(kind ? 0xc8862a : [0xe84a2a, 0xf2c030, 0x6aa83a][i % 3]), tab, x + (Math.random() - 0.5) * 0.14, 0.81, (Math.random() - 0.5) * 0.14).scale.setScalar(0.035); }
    pot(s, -7, -3.3, 1.2); pot(s, 7, -3.3, 1.1); pot(s, -7, 4.2, 1.3); pot(s, 6.2, 4.3, 1.0); pot(s, -4.6, 4.6, 0.9);
    // the heroes, seated
    for (const id of ORDER) { const P = PHASES.find(p => p.id === id); if (!P) continue; const c = makeChar(Object.assign({}, P.hero, {extras:(P.hero.extras || []).filter(e => e === 'scarf'), instrument:null, guitar:false}));
      c.keepLod = true; s.add(c.root); const [x, side] = SEAT[id]; c.root.position.set(x, 0, side * TZ); c.root.rotation.y = side < 0 ? 0 : Math.PI; c.id = id; c.side = side; c.x0 = x;
      c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = c.lodMid = true; st.chars[id] = c; }
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 4000);
    return st;
  }

  // ---------------------------------------------------------------- the airport, next morning
  function plane(p, livery) { const g = new THREE.Group(); p.add(g); const white = MT(0xf4f6f8, {roughness:0.35, metalness:0.15}), grey = MT(0xa8b0b8, {roughness:0.4, metalness:0.4}), dark = MT(0x1a2430, {roughness:0.2});
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 30, 24), white); body.rotation.z = Math.PI / 2; body.castShadow = true; g.add(body);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), white); nose.rotation.z = -Math.PI / 2; nose.position.x = 15; nose.scale.set(1, 1.6, 1); g.add(nose);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(1.9, 7, 24), white); tail.rotation.z = Math.PI / 2; tail.position.set(-18.5, 0.5, 0); tail.scale.set(1, 1, 0.8); g.add(tail);
    const fin = mesh(CG.box, MT(livery), g, -18, 4.2, 0); fin.scale.set(4.2, 6, 0.3); fin.rotation.z = -0.45;
    const wing = mesh(CG.box, grey, g, -1, -0.6, 0); wing.scale.set(5, 0.3, 30); wing.rotation.y = 0.35; const st2 = mesh(CG.box, grey, g, -18.5, 0.8, 0); st2.scale.set(2.6, 0.2, 10); st2.rotation.y = 0.3;
    [-6.5, 6.5].forEach(z => { const e = mesh(CG.cyl, grey, g, 1.2, -1.8, z); e.scale.set(0.9, 3.2, 0.9); e.rotation.z = Math.PI / 2; const ein = mesh(CG.cyl, dark, g, 2.85, -1.8, z); ein.scale.set(0.75, 0.05, 0.75); ein.rotation.z = Math.PI / 2; });
    const stripe = mesh(CG.box, MT(livery), g, 0, -0.4, 0); stripe.scale.set(30.5, 0.35, 3.85);
    for (let i = 0; i < 26; i++) { const w = mesh(CG.box, dark, g, -12 + i * 1.0, 0.55, 0); w.scale.set(0.35, 0.45, 3.82); }
    const name = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.2), new THREE.MeshBasicMaterial({map:textTex(['WORLD AIR'], {w:512, h:68, bg:'#f4f6f8', color:'#1d4a6e', size:52}), transparent:false}));
    [1, -1].forEach(sd => { const n2 = name.clone(); n2.position.set(4, 1.25, 1.93 * sd); n2.rotation.y = sd > 0 ? 0 : Math.PI; g.add(n2); });
    const gear = [[9, 0], [-2, 2.2], [-2, -2.2]]; g.userData.gear = gear.map(([x, z]) => { const w = mesh(CG.cyl, dark, g, x, -3.1, z); w.scale.set(0.55, 0.4, 0.55); w.rotation.x = Math.PI / 2; mesh(CG.cyl, grey, g, x, -2.4, z).scale.set(0.1, 1.3, 0.1); return w; });
    return g; }
  function buildAirport() {
    const s = new THREE.Scene(); const st = {scene:s, upd:[]};
    const sunDir = V(0.75, 0.35, -0.55).normalize();
    const u = {top:{value:lin(0x3f86d8)}, bot:{value:lin(0xd8e8f2)}, sunDir:{value:sunDir}, night:{value:0}};
    s.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({uniforms:u, side:THREE.BackSide, depthWrite:false, fog:false, vertexShader:SKY_V, fragmentShader:SKY_F})));
    s.fog = new THREE.Fog(lin(0xd8e6f0), 400, 2600);
    s.add(new THREE.HemisphereLight(lin(0xe8f2ff), lin(0x8a8278), 0.9));
    const sun = new THREE.DirectionalLight(lin(0xfff2dc), 1.9); sun.position.copy(sunDir).multiplyScalar(80); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-24, right:24, top:24, bottom:-24, near:1, far:220}); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    // outside: apron, runway, Table Mountain on the horizon
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), stdMat({color:0x75787e, roughness:0.95})); apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.02, -1500); apron.receiveShadow = true; s.add(apron);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(3000, 46), stdMat({color:0x3c3f44, roughness:0.9})); rw.rotation.x = -Math.PI / 2; rw.position.set(0, 0.0, -150); s.add(rw);
    for (let x = -1400; x < 1400; x += 40) { const d = mesh(CG.box, MB(0xf4f4f4), s, x, 0.02, -150); d.scale.set(20, 0.01, 0.9); d.castShadow = false; }
    const grass = new THREE.Mesh(new THREE.PlaneGeometry(3000, 120), stdMat({color:0x8a9a5a, roughness:1})); grass.rotation.x = -Math.PI / 2; grass.position.set(0, 0.0, -240); s.add(grass);
    const rock = stdMat({color:0x93a0bc, roughness:1, flatShading:true});
    const sh = new THREE.Shape(); [[-520, -5], [-420, 130], [-380, 215], [-330, 236], [40, 240], [120, 228], [160, 200], [210, 150], [280, 172], [320, 150], [430, 40], [540, -5]].forEach((p, i) => i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1]));
    const mt = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, {depth:120, bevelEnabled:false}), rock); mt.position.set(-60, 0, -1000); mt.scale.set(1.15, 0.72, 1); s.add(mt);
    const parked = plane(s, 0x00a651); parked.position.set(-46, 4.1, -44); parked.rotation.y = -0.5;
    const fly = plane(s, 0xd6001c); fly.position.set(-420, 4.1, -150); st.fly = fly;
    // the terminal: floor, glass front, columns, the departures board, rows of seats
    const tiles = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d6d8dc'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4c7cc'; g.fillRect(0, 0, w / 2, h / 2); g.fillRect(w / 2, h / 2, w / 2, h / 2); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2); noiseOverlay(g, w, h, 0.03, 2); }); tiles.repeat.set(22, 13);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), stdMat({map:tiles, roughness:0.22, metalness:0.05})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.01, 0); floor.receiveShadow = true; s.add(floor);
    const ceil = mesh(CG.box, MT(0xe8eaee), s, 0, 9.2, 0); ceil.scale.set(44, 0.4, 26); ceil.castShadow = false;
    const frame = MT(0x4a5058, {roughness:0.4, metalness:0.6}), glassF = stdMat({color:0xbfd8e6, transparent:true, opacity:0.12, roughness:0.05, metalness:0.3, depthWrite:false});
    mesh(CG.box, glassF, s, 0, 4.6, -13).scale.set(44, 9.2, 0.05);
    for (let x = -22; x <= 22; x += 4) mesh(CG.box, frame, s, x, 4.6, -13).scale.set(0.16, 9.2, 0.2);
    for (const y of [3.1, 6.2]) mesh(CG.box, frame, s, 0, y, -13).scale.set(44, 0.1, 0.16);
    const back = mesh(CG.box, stdMat({map:wallTex('#eceae4'), roughness:0.9}), s, 0, 4.6, 13); back.scale.set(44, 9.2, 0.3);
    for (const x of [-22, 22]) mesh(CG.box, MT(0xe4e2dc), s, x, 4.6, 0).scale.set(0.3, 9.2, 26);
    for (const x of [-12, 12]) for (const z of [-6, 6]) mesh(CG.cyl, MT(0xf2f2f2, {roughness:0.5}), s, x, 4.6, z).scale.set(0.45, 9.2, 0.45);
    const seatM = MT(0x1d4a6e, {roughness:0.5}), metal = MT(0x9aa0a8, {roughness:0.3, metalness:0.7});
    for (const [x0, z0] of [[-15, 3], [-15, -3], [12, 3], [12, -3]]) { mesh(CG.box, metal, s, x0 + 2.4, 0.22, z0).scale.set(5, 0.06, 0.08); for (let i = 0; i < 8; i++) { const x = x0 + i * 0.62; mesh(CG.box, seatM, s, x, 0.45, z0).scale.set(0.52, 0.07, 0.5); mesh(CG.box, seatM, s, x, 0.75, z0 + 0.24).scale.set(0.52, 0.55, 0.06); } }
    // departures board, hung above the hall, facing the glass front
    const bd = new THREE.Group(); bd.position.set(0, 5.2, 7); s.add(bd); mesh(CG.box, MT(0x15181e), bd, 0, 0, 0.12).scale.set(8.6, 4.5, 0.25);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 4.1), new THREE.MeshBasicMaterial({color:0xffffff})); bp.rotation.y = Math.PI; bp.position.z = -0.02; bd.add(bp); st.boardPlane = bp; st.board = bd;
    [-3, 3].forEach(x => mesh(CG.cyl, metal, bd, x, 3.2, 0.1).scale.set(0.03, 2.2, 0.03));
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.7), new THREE.MeshBasicMaterial({map:textTex(['✈  GATES A1 – A9  →'], {w:512, h:72, bg:'#ffcc33', color:'#111', size:44})})); sg.position.set(-12, 6.4, 5.7); sg.rotation.y = Math.PI; s.add(sg);
    // other travellers crossing the hall, pulling their bags
    st.trav = []; const kinds = ['business', 'student', 'crowd', 'retiree', 'business', 'uni', 'crowd'];
    kinds.forEach((k, i) => { try { const c = makeChar(Object.assign(outfit(k), {npc:false})); c.keepLod = true; s.add(c.root); const z = [-11.8, 2.6, -11.2, 4.2, 3.4, -12.3, 1.8][i], dir = i % 2 ? 1 : -1; c.root.position.set(-20 + Math.random() * 40, 0, z); c.root.rotation.y = dir * Math.PI / 2;
      const bag = mesh(CG.box, MT([0x1d1d22, 0xa0202a, 0x2a4a7a, 0x3a3a3a][i % 4], {roughness:0.5}), s, 0, 0.32, 0); bag.scale.set(0.4, 0.6, 0.24); st.trav.push({c, dir, v:1.1 + Math.random() * 0.4, bag}); } catch (e) {} });
    st.upd.push((dt) => st.trav.forEach(o => { const p = o.c.root.position; p.x += o.dir * o.v * dt; if (p.x > 21) p.x = -21; if (p.x < -21) p.x = 21; animChar(o.c, dt, o.v, 'walk'); o.bag.position.set(p.x - o.dir * 0.55, 0.32, p.z + 0.18); }));
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 4000);
    return st;
  }

  // ---------------------------------------------------------------- the film
  const TXT = (k) => { const v = T('opening.' + k); return typeof v === 'string' && v !== 'opening.' + k ? v : ''; };
  const TOAST = {rio:'Saúde!', amazon:'Tim-tim!', houston:'Cheers!', barcelona:'Bsaha! Salut!', paris:'À la vôtre !', ba:'¡Salud!', delhi:'जय हो! Jai ho!', china:'干杯! Gānbēi!', geneva:'Santé, Prost, Salute!'};
  const FLIGHTS = [['07:40', 'WA 212', 'houston', 'A3'], ['08:05', 'WA 330', 'barcelona', 'A5'], ['08:20', 'WA 118', 'paris', 'A6'], ['08:35', 'WA 471', 'delhi', 'A2'], ['08:50', 'WA 590', 'china', 'A8'],
    ['09:10', 'WA 264', 'geneva', 'A7'], ['09:25', 'WA 905', 'ba', 'A4'], ['09:40', 'WA 802', 'amazon', 'A9'], ['09:55', 'WA 801', 'rio', 'A1']];
  const _p = V(0, 0, 0), _q = new THREE.Quaternion(), _s = V(1, 1, 1);
  function upright(g) {   // a held glass stays upright and life-size whatever the hand bone does
    const par = g.parent; if (!par) return; par.updateWorldMatrix(true, false); par.matrixWorld.decompose(_p, _q, _s); const want = _p.clone().add(V(0, 0.005, 0));
    g.quaternion.copy(_q).invert(); g.scale.set(1 / _s.x, 1 / _s.y, 1 / _s.z); g.position.copy(par.worldToLocal(want)); }
  function seatPose(c) { return c.pose || (c.pose = {hip:[-1.5, -1.5], knee:[1.55, 1.55], sh:[-0.45, -0.45], el:[-1.25, -1.25], shz:[0.12, -0.12], lean:0.05, headX:0, headY:0}); }
  function headOf(c, out) { if (c.headAnchor) { c.headAnchor.getWorldPosition(out); return out; } return out.copy(c.root.position).add(V(0, 1.2, 0)); }
  function play(onDone) {
    const K = CINE._k, was = K.hideHud(); E.state = 'cine';
    const ui = K.mountUI(`<div id="opFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .35s"></div>
      <div id="opLbT" style="position:absolute;left:0;right:0;top:0;height:9vh;background:#000"></div><div id="opLbB" style="position:absolute;left:0;right:0;bottom:0;height:9vh;background:#000"></div>
      <div id="opTitle" style="position:absolute;left:0;right:0;top:24%;text-align:center;opacity:0;transition:opacity 1.1s;text-shadow:0 2px 18px rgba(0,0,0,.7)"><div id="opTitleA" style="font:700 clamp(30px,6vw,72px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.12em"></div>
        <div style="width:min(38vw,360px);height:3px;margin:14px auto 10px;background:linear-gradient(90deg,transparent,#ffb24a,transparent)"></div><div id="opTitleB" style="font:600 clamp(13px,1.8vw,19px) Inter,sans-serif;letter-spacing:.2em;opacity:.9"></div></div>
      <div id="opWho" style="position:absolute;left:22px;top:calc(9vh + 18px);opacity:0;transform:translateX(-20px);transition:opacity .45s,transform .45s"><div id="opWhoA" style="display:inline-block;background:#00a651;padding:5px 14px 6px;font:700 clamp(16px,2.2vw,24px) Oswald,sans-serif;letter-spacing:.05em;box-shadow:0 4px 16px rgba(0,0,0,.35)"></div>
        <div id="opWhoB" style="margin-top:4px;display:inline-block;background:rgba(10,14,24,.78);padding:3px 12px;font:600 clamp(12px,1.4vw,15px) Inter,sans-serif"></div></div>
      <div style="position:absolute;left:0;right:0;bottom:calc(9vh + 14px);display:flex;justify-content:center"><div id="opLine" style="display:none;background:rgba(10,14,24,.82);max-width:min(80vw,880px);padding:10px 18px;border-radius:6px;font:600 clamp(14px,2vw,20px)/1.4 Inter,sans-serif;text-align:center"></div></div>
      <div id="opPhoto" style="position:absolute;left:50%;top:46%;width:min(46vw,560px);padding:12px 12px 46px;background:#fbfaf6;box-shadow:0 18px 50px rgba(0,0,0,.55);transform:translate(-50%,-50%) rotate(-4deg) scale(.6);opacity:0;transition:opacity .5s,transform .7s cubic-bezier(.2,.9,.25,1.2);color:#222">
        <img id="opPhotoImg" style="width:100%;display:block;aspect-ratio:16/9;object-fit:cover;background:#ccc"><div id="opPhotoCap" style="position:absolute;left:0;right:0;bottom:10px;text-align:center;font:600 22px 'Segoe Print','Comic Sans MS',cursive"></div></div>
      <div id="opFlash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s"></div>${K.skipHint()}`);
    const urls = ORDER.map(id => { const P = PHASES.find(p => p.id === id); return P && P.hero.glb; }).filter(Boolean);
    op = {t:0, ready:false, beats:null, k:-1, bt:0, cam:null, scene:null};
    let waiting = urls.length; const go = () => { if (!op || op.ready) return; try { start(); } catch (e) { console.error(e); K.end(); } };
    urls.forEach(u => glbTemplate(u, () => { if (--waiting <= 0) setTimeout(go, 60); })); setTimeout(go, 12000);   // the nine models first (a black screen meanwhile), never more than 12 s
    if (!urls.length) setTimeout(go, 60);
    const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), look = V(0, 0, 0);
    function start() {
      const A = op.A = buildTerrace(), B = op.B = buildAirport(); op.ready = true; op.scene = A.scene; op.cam = A.cam;
      const C = A.chars; Object.values(C).forEach(c => { seatPose(c); c.root.position.y = -0.36;
        try { const g = glass(c.id === 'rio' ? 0xf2b632 : 0xf4c862, 0.12); g.visible = false; g.position.set(0, -0.06, 0.04); c.handR.add(g); c.tools = c.tools || {}; c.tools.glass = g; c.hGlass = g; if (c.glb) glbAdoptTools(c); } catch (e) {} });
      // the beats: [kind, who, text, extra]; a line lasts as long as it takes to read
      const L = []; const line = (who, text, kind, x) => { if (text) L.push({kind:kind || 'cu', who, text, x}); };
      L.push({kind:'est', d:7.5}); line(null, TXT('cap1'), 'est2'); line(null, TXT('cap2'), 'wide');
      line('geneva', TXT('lead'), 'cu');
      ORDER.forEach(id => { const a = T('opening.' + id); if (Array.isArray(a)) a.forEach((s, j) => line(id, s, 'cu', {first:j === 0})); });
      line('rio', TXT('values'), 'cu'); line('geneva', TXT('promise'), 'wide2');
      L.push({kind:'toast', d:ORDER.length * 0.75 + 2.2}); line(null, TXT('toastAll'), 'toastAll', {all:true});
      line('rio', TXT('selfie'), 'cu'); L.push({kind:'selfie', d:6.5});
      L.push({kind:'cut', d:1.1}); line(null, TXT('airport'), 'board'); L.push({kind:'board2', d:2.6});
      (T('opening.bye') || []).forEach(([who, s]) => line(who, s, 'group'));
      L.push({kind:'leave', d:5}); line(null, TXT('end'), 'plane'); L[L.length - 1].d = 6.2; L.push({kind:'black', d:2.2});
      L.forEach(b => { if (!b.d) b.d = b.text ? 1.4 + b.text.length * (/[\u3000-\u9fff]/.test(b.text) ? 0.13 : 0.038) : 3; }); op.total = L.reduce((a, b) => a + b.d, 0); op.beats = L; op.k = -1;   // reading time (Chinese: per character)
      M.play('news', 0.28);
      setTimeout(() => { try { if (typeof VXG !== 'undefined' && !VXG.ready) VXG.load(() => {}); } catch (e) {} }, 1500);   // the vehicle models load meanwhile, so Rio starts at once after the film
    }
    const showTitle = (a, b) => { $('opTitleA').textContent = a || ''; $('opTitleB').textContent = b || ''; $('opTitle').style.opacity = a ? 1 : 0; };
    const showWho = (id) => { const w = $('opWho'); if (!id) { w.style.opacity = 0; w.style.transform = 'translateX(-20px)'; return; } $('opWhoA').textContent = T(id + '.hero'); $('opWhoB').textContent = TXT('from_' + id) || T(id + '.city'); w.style.opacity = 1; w.style.transform = 'none'; };
    const enter = (b) => {   // a new beat begins
      const el = $('opLine'); if (b.text) { el.style.display = ''; el.textContent = ''; el.style.borderLeft = b.who ? '6px solid #00a651' : 'none'; } else el.style.display = 'none';
      if (b.kind === 'est') showTitle(TXT('place'), TXT('placeSub')); else showTitle('');
      showWho(b.kind === 'cu' && b.x && b.x.first ? b.who : (b.kind === 'cu' && op.lastWho === b.who ? b.who : null)); if (b.kind === 'cu') op.lastWho = b.who; else op.lastWho = null;
      if (!(b.kind === 'cu' && op.cuWho === b.who)) op.cuT = 0; op.cuWho = b.kind === 'cu' ? b.who : null;
      if (b.kind === 'cut') { $('opFade').style.opacity = 1; }
      if (b.kind === 'board' || b.kind === 'cut' || b.kind === 'est' || b.kind === 'plane' || b.kind === 'toast') op.shotT = 0;
      if (b.kind === 'board') { op.scene = op.B.scene; op.cam = op.B.cam; standAt(); $('opFade').style.opacity = 0; }
      if (b.kind === 'toast') { Object.values(op.A.chars).forEach((c, i) => { c.toastAt = 0.4 + i * 0.12; }); }
      if (b.kind === 'black') { $('opFade').style.opacity = 1; showTitle(''); }
      sfx(b.who ? 700 : 520, 0.06, 'sine', 0.03);
    };
    function standAt() {   // the nine move to the airport: standing in a loose half-circle under the board, backpacks on
      const C = op.A.chars; ORDER.forEach((id, i) => { const c = C[id]; if (!c) return; op.B.scene.add(c.root); c.pose = null; c.hGlass && (c.hGlass.visible = false);
        const a = -1.25 + i / (ORDER.length - 1) * 2.5, jit = [0.1, -0.15, 0.05, -0.1, 0.12, -0.05, 0.08, -0.12, 0][i]; c.home = V(Math.sin(a) * 2.9 + jit, 0, -9.3 + 2.1 * (1 - Math.cos(a)) + jit); c.root.position.copy(c.home); c.root.rotation.y = Math.atan2(-c.home.x, -6.0 - c.home.z); c.walkTo = null; c.root.visible = true; }); }
    const camSet = (p, a, f) => { const cam = op.cam; cam.position.copy(p); cam.lookAt(a); if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } };
    K.begin({
      skipTo() { K.end(); },
      cleanup() { K.restoreHud(was); if (op) { [op.A, op.B].forEach(st => st && st.scene && st.scene.traverse(o => { if (o.isMesh && o.geometry && !Object.values(CG).includes(o.geometry)) o.geometry.dispose(); }));
        if (op.A) Object.values(op.A.chars).forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); }); } op = null; },
      done() { onDone && onDone(); },
      update(dt) {
        this.t += dt; if (!op || !op.ready || !op.beats) return; const t = (op.t += dt); op.shotT = (op.shotT || 0) + dt;
        // the beat being played
        if (op.k < 0 || op.bt >= op.beats[op.k].d) { if (op.k + 1 >= op.beats.length) return K.end(); op.k++; op.bt = 0; enter(op.beats[op.k]); }
        const b = op.beats[op.k], u = clampc(op.bt / b.d, 0, 1); op.bt += dt;
        if (t > 0.3 && op.k === 0) $('opFade').style.opacity = Math.max(0, 1 - (t - 0.3) / 1.6).toFixed(3);
        if (b.kind !== 'cut' && b.kind !== 'black' && op.k > 0 && $('opFade').style.opacity !== '0' && b.kind !== 'board') $('opFade').style.opacity = 0;
        if (b.text) { const el = $('opLine'), sh = Math.min(b.text.length, Math.floor(op.bt * 42)), who = b.who ? T(b.who + '.hero') + ': ' : (b.x && b.x.all ? TXT('all') + ': ' : ''); const full = who + b.text.slice(0, sh); if (el.textContent !== full) el.textContent = full; }
        const talking = b.who && op.bt < b.d - 0.45;
        (op.A.upd || []).forEach(f => f(dt, t)); (op.B.upd || []).forEach(f => f(dt, t));
        const C = op.A.chars, list = Object.values(C), terrace = op.scene === op.A.scene;
        // the people
        const spk = b.who ? C[b.who] : null;
        if (terrace) list.forEach(c => { const P = seatPose(c), me = c === spk;
          if (me && talking) { c.talkT = 0.15; const g1 = Math.abs(Math.sin(t * 2.6 + c.x0)), g2 = Math.sin(t * 1.7); P.sh[1] = -0.75 - 0.35 * g1; P.el[1] = -1.35 + 0.2 * g2; P.shz[1] = -0.2 - 0.1 * g1; P.headX = 0.04 * Math.sin(t * 3.1); }
          else { P.sh[1] += (-0.45 - P.sh[1]) * Math.min(1, dt * 4); P.el[1] += (-1.25 - P.el[1]) * Math.min(1, dt * 4); P.shz[1] += (-0.12 - P.shz[1]) * Math.min(1, dt * 4); }
          // listeners look at the speaker (or at the phone during the selfie)
          let want = 0; if (spk && !me) { want = clampc(Math.atan2(spk.root.position.x - c.root.position.x, Math.abs(spk.root.position.z - c.root.position.z) + 0.6) * (c.side < 0 ? 1 : -1), -0.9, 0.9); }
          if (b.kind === 'selfie') want = clampc(Math.atan2(-3.6 - c.root.position.x, 1.2) * (c.side < 0 ? 1 : -1), -0.9, 0.9) * 0.6;
          P.headY += (want - P.headY) * Math.min(1, dt * 3);
          // toast: the right arm comes up with the glass, towards the middle of the table
          const raise = b.kind === 'toast' || b.kind === 'toastAll' ? clampc(((b.kind === 'toast' ? op.bt : 9) - (c.toastAt || 0)) / 0.5, 0, 1) : 0; c.raise = (c.raise || 0) + (raise - (c.raise || 0)) * Math.min(1, dt * 6);
          if (c.raise > 0.01) { const r = ease(c.raise); P.sh[1] += (-1.65 + Math.sin(t * 5 + c.x0) * 0.05 - P.sh[1]) * r; P.el[1] += (-0.55 - P.el[1]) * r; P.shz[1] += (-0.02 - P.shz[1]) * r; }
          const showG = c.raise > 0.3; if (c.hGlass && c.hGlass.visible !== showG) { c.hGlass.visible = showG; const tg = op.A.glasses[c.id]; if (tg) tg.visible = !showG; }
          if (b.kind === 'toast' && c.toastAt && op.bt > c.toastAt + 0.1 && !c.said) { c.said = true; c.talkT = 0.8; K.bubble && 0; if (c.id === ORDER[ORDER.length - 1]) { sfx(2400, 0.06, 'sine', 0.05); setTimeout(() => sfx(2900, 0.06, 'sine', 0.05), 90); } }
          if (b.kind === 'toastAll') c.talkT = op.bt < 1.2 ? 0.2 : 0;
          animChar(c, dt, 0, 'pose'); if (c.hGlass && c.hGlass.visible) upright(c.hGlass); });
        else list.forEach(c => { const me = c === spk;
          if (c.walkTo) { tmp.copy(c.walkTo).sub(c.root.position); tmp.y = 0; const d = tmp.length(); if (d > 0.2) { c.root.position.addScaledVector(tmp.normalize(), Math.min(d, dt * 1.35)); c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.atan2(tmp.x, tmp.z), 1 - Math.exp(-dt * 6)); animChar(c, dt, 1.35, 'walk'); } else if (c.id === 'rio') { c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.PI, 1 - Math.exp(-dt * 4)); animChar(c, dt, 0, 'idle'); } else { c.root.visible = false; } return; }
          if (me && talking) c.talkT = 0.15;
          animChar(c, dt, 0, b.kind === 'leave' && op.bt < 1.6 ? 'greet' : me && talking ? 'talk' : 'idle'); });
        // the toast words: one speech bubble per hero, rippling down the table
        if (b.kind === 'toast') { const el = $('opLine'); const said = list.filter(c => c.said).map(c => TOAST[c.id]); el.style.display = said.length ? '' : 'none'; el.style.borderLeft = 'none'; el.textContent = said.join('  ·  '); }
        // leaving: one after the other they walk off to their gates, Thiago last
        if (b.kind === 'leave') ORDER.forEach((id, i) => { const c = C[id]; if (!c || c.walkTo || id === 'rio') return; if (op.bt > 0.6 + (ORDER.length - 1 - i) * 0.38) { const left = c.home.x < 0; c.walkTo = V(left ? -16 - i : 16 + i, 0, 1 + (i % 3) * 2); } });
        if (b.kind === 'plane' && C.rio && !C.rio.walkTo) C.rio.walkTo = V(-0.6, 0, -12.2);
        if (b.kind === 'plane' || b.kind === 'black') { const f = op.B.fly, q = clampc(op.shotT / 6.5, 0, 1); f.position.x = -220 + q * q * 380; const air = Math.max(0, f.position.x + 30); f.position.y = 4.1 + air * air * 0.0018 + air * 0.05; f.rotation.z = Math.min(0.18, air * 0.004); }
        // the camera
        const sp = spk ? headOf(spk, tmp2) : null;
        switch (b.kind) {
          case 'est': { const e = ease(clampc((u - 0.25) / 0.75, 0, 1)); camSet(tmp.set(-4.6 - e * 1.6, 1.75 + e * 0.7, -3.1 + e * 1.6), look.set(150 * (1 - e) - 0.5 * e, 9 * (1 - e) + 0.9 * e, -460 * (1 - e) + 0.2 * e), 44); break; }
          case 'est2': { const e = ease(u); camSet(tmp.set(-16 + e * 6, 7 - e * 1.5, -34 + e * 8), look.set(-1, 1.5 + e * 0.3, 2), 40); break; }
          case 'wide': case 'wide2': { const e = ease(u), s = b.kind === 'wide' ? 1 : -1; camSet(tmp.set(s * (5.8 - e * 1.4), 2.3 - e * 0.3, 3.4 - e * 0.6), look.set(s * -0.6, 0.95, 0), 44); break; }
          case 'cu': { const sd = spk.side, x = spk.x0, push = ease(clampc(op.cuT / 12, 0, 1)); camSet(tmp.set(x + 0.18 * sd + Math.sin(t * 0.3) * 0.05, 1.3, -sd * (2.05 - push * 0.25)), look.set(x, sp.y - 0.06, sd * TZ), 30 - push * 3); break; }
          case 'toast': case 'toastAll': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(-4.9 + e * 0.5, 1.85 + e * 0.1, 0.55), look.set(0.4, 1.0, 0), 44 - e * 4); break; }
          case 'selfie': { camSet(tmp.set(-3.55, 1.55, 0.05), look.set(-0.2, 1.05, 0), 52); break; }
          case 'cut': break;
          case 'board': case 'board2': { const e = ease(clampc(op.shotT / 9, 0, 1)); camSet(tmp.set(1.2 - e * 1.2, 1.7 + e * 0.3, 1.2 - e * 0.8), look.set(0, 4.9, 7), 44 - e * 6); break; }
          case 'group': { const c0 = spk || C.rio; const h = headOf(c0, tmp2); camSet(tmp.set(h.x * 0.6 + Math.sin(t * 0.25) * 0.25, 1.62, -3.4 + Math.sin(t * 0.2) * 0.2), look.set(h.x * 0.9, h.y - 0.12, h.z), 26); break; }
          case 'leave': { const e = ease(u); camSet(tmp.set(0.4, 1.7, -1.6 + e * 0.8), look.set(0, 1.1, -8), 50); break; }
          case 'plane': case 'black': { const f = op.B.fly.position, w = clampc((f.x + 200) / 120, 0, 1) * 0.85; look.set(-2 * (1 - w) + f.x * w, 2.6 * (1 - w) + f.y * w, -60 * (1 - w) + f.z * w); camSet(tmp.set(2.2, 1.75, -7.4), look, 40); break; }
        }
        op.cuT = (op.cuT || 0) + dt;
        // the board: rows of the nine flights, the boarding one blinking
        if (b.kind === 'board' || b.kind === 'board2' || b.kind === 'group') { const blink = Math.floor(t * 1.6) % 2 === 0; if (op.blink !== blink || !op.B.boardPlane.material.map) { op.blink = blink; const old = op.B.boardPlane.material.map;
          op.B.boardPlane.material.map = boardTex(FLIGHTS.map(f => [f[0], f[1], (TXT('to_' + f[2]) || T(f[2] + '.city')).toUpperCase(), f[3], f[2] === 'houston' ? TXT('boarding') : TXT('onTime')]), TXT('departures'), 'CPT · ' + TXT('cpt'), 0, blink); op.B.boardPlane.material.needsUpdate = true; old && old.dispose(); } }
        // the selfie: Thiago's phone flashes, the photo lands as a polaroid
        if (b.kind === 'selfie') { if (op.bt > 2.2 && !op.flashed) { op.flashed = true; op.wantShot = true; sfx(1800, 0.05, 'square', 0.05); sfx(900, 0.1, 'triangle', 0.04); }
          if (op.bt > 2.5 && !op.shown && op.shot) { op.shown = true; const ph = $('opPhoto'); $('opPhotoImg').src = op.shot; $('opPhotoCap').textContent = TXT('photoCap'); ph.style.opacity = 1; ph.style.transform = 'translate(-50%,-50%) rotate(-4deg) scale(1)'; }
          if (op.bt > b.d - 0.6) { const ph = $('opPhoto'); ph.style.opacity = 0; } }
      },
      render() { if (!op || !op.ready || !op.scene) { renderer.setClearColor(0x000000, 1); renderer.clear(); return; }
        const W = innerWidth, H = innerHeight; op.cam.aspect = W / H; op.cam.updateProjectionMatrix(); renderer.setViewport(0, 0, W, H); renderer.render(op.scene, op.cam);
        if (op.wantShot) { op.wantShot = false; try { const c = renderer.domElement, w = 640, h = 360, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const sw = c.width, sh = sw * 9 / 16; g.drawImage(c, 0, (c.height - sh) / 2, sw, sh, 0, 0, w, h);
          op.shot = cv.toDataURL('image/jpeg', 0.86); window.EOWT_SELFIE = op.shot; try { localStorage.setItem('eowt_selfie', op.shot); } catch (e) {} } catch (e) { console.error(e); }
          const fl = $('opFlash'); fl.style.transition = 'none'; fl.style.opacity = 1; setTimeout(() => { fl.style.transition = 'opacity .6s'; fl.style.opacity = 0; }, 60); } }
    });
  }
  function lerpAngleO(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
  return {play, buildTerrace, buildAirport, ORDER, SEAT, active:() => !!op, _op:() => op, photo:() => window.EOWT_SELFIE || (() => { try { return localStorage.getItem('eowt_selfie'); } catch (e) { return null; } })()};
})();
window.OPENING = OPENING;
