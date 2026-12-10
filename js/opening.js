// =====================================================================
// Opening film (New Game): Cape Town. Nine backpackers met by chance at a sea-front hostel. Last evening, on the bar terrace at sunset:
// banter, each one's story, a toast in nine languages, a group selfie. Next morning at the airport: the departures board, goodbyes, a plane takes off,
// and the game starts in Rio. Own scenes and camera, drawn full-screen through the CINE loop (CINE._k gives the shared cut-scene helpers).
// The dialogue lives in the language files: opening.script = [[who, text, flags], …] with '-' for a caption, 'all' for everyone, '@…' for a staged beat.
// =====================================================================
const OPENING = (() => {
  const ease = (x) => x * x * (3 - 2 * x), clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ORDER = ['rio', 'amazon', 'houston', 'barcelona', 'paris', 'ba', 'delhi', 'china', 'geneva'];
  // seats around the long table: one row has its back to the sea, the other faces it
  const SEAT = {rio:[-2.4, -1], amazon:[-1.8, 1], houston:[-1.2, -1], barcelona:[-0.6, 1], paris:[0, -1], ba:[0.6, 1], delhi:[1.2, -1], china:[1.8, 1], geneva:[2.4, -1]};
  const TZ = 0.98;
  let op = null;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const MT = (c, o) => stdMat(Object.assign({color:c, roughness:0.8}, o || {}));

  // ================================================================ shared pieces
  function lathe(pts, seg, mat, parent) { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 24); const m = new THREE.Mesh(g, mat); m.castShadow = m.receiveShadow = true; if (parent) parent.add(m); return m; }
  function glowS(color, size, parent, x, y, z) { const s = glowSprite(color, color.replace(/[\d.]+\)$/, '0)'), size); s.position.set(x, y, z); s.material.depthWrite = false; if (parent) parent.add(s); return s; }
  function woodTex(base, dark, planks, w = 512) { return canvasTex(w, w, (g, W, H) => { g.fillStyle = base; g.fillRect(0, 0, W, H); const n = planks || 8, ph = H / n;
    for (let i = 0; i < n; i++) { const y = i * ph; g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,240,220'},${0.03 + Math.random() * 0.07})`; g.fillRect(0, y, W, ph);
      for (let k = 0; k < 18; k++) { g.strokeStyle = `rgba(70,35,12,${0.05 + Math.random() * 0.1})`; g.lineWidth = 1 + Math.random(); g.beginPath(); const yy = y + Math.random() * ph; g.moveTo(0, yy); g.bezierCurveTo(W * 0.3, yy + (Math.random() - 0.5) * 7, W * 0.6, yy + (Math.random() - 0.5) * 7, W, yy + (Math.random() - 0.5) * 4); g.stroke(); }
      if (Math.random() < 0.5) { g.fillStyle = 'rgba(60,30,10,.25)'; g.beginPath(); g.ellipse(Math.random() * W, y + ph / 2, 7, 3, 0, 0, 7); g.fill(); }
      g.fillStyle = dark; g.fillRect(0, y, W, 2); g.fillRect(Math.random() * W, y, 2, ph); }
    noiseOverlay(g, W, H, 0.05, 2); }); }
  function plaster(col, a = 0.05) { return canvasTex(256, 256, (g, w, h) => { g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.03})`; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 8 + Math.random() * 30, 0, 7); g.fill(); } noiseOverlay(g, w, h, a, 2); }); }
  function cloudTex() { return VEG.t.opCloud || (VEG.t.opCloud = canvasTex(256, 128, (g, w, h) => { g.clearRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) { const x = w * (0.12 + Math.random() * 0.76), y = h * (0.42 + Math.random() * 0.3), r = 18 + Math.random() * 34, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } })); }
  function clouds(s, list, tint, under) { list.forEach(([x, y, z, sx, sy, o]) => { const m = new THREE.SpriteMaterial({map:cloudTex(), color:lin(tint), transparent:true, opacity:o || 0.85, depthWrite:false, fog:false}); const sp = new THREE.Sprite(m); sp.position.set(x, y, z); sp.scale.set(sx, sy, 1); s.add(sp);
    if (under) { const m2 = m.clone(); m2.color = lin(under); m2.opacity = (o || 0.85) * 0.7; const sp2 = new THREE.Sprite(m2); sp2.position.set(x, y - sy * 0.12, z + 1); sp2.scale.set(sx * 0.9, sy * 0.55, 1); s.add(sp2); } }); }
  function skyDome(s, top, bot, sunDir) { const u = {top:{value:lin(top)}, bot:{value:lin(bot)}, sunDir:{value:sunDir}, night:{value:0}};
    s.add(new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), new THREE.ShaderMaterial({uniforms:u, side:THREE.BackSide, depthWrite:false, fog:false, vertexShader:SKY_V, fragmentShader:SKY_F}))); }
  // a mountain range from a silhouette: a height grid that rises as a cliff at the front, rock coloured by height (fynbos green at the foot)
  function range(s, sil, x0, x1, z0, depth, o = {}) {
    const nx = 150, nz = 26, g = new THREE.PlaneGeometry(x1 - x0, depth, nx, nz); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = [];
    const sh = (x) => { for (let i = 1; i < sil.length; i++) if (x <= sil[i][0]) { const a = sil[i - 1], b = sil[i], f = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * ease(clampc(f, 0, 1)); } return sil[sil.length - 1][1]; };
    const lo = lin(o.lo || 0x5e5a44), mid = lin(o.mid || 0x8f7a78), hi = lin(o.hi || 0xc99a8a), c = new THREE.Color(); let maxH = 1; sil.forEach(q => maxH = Math.max(maxH, q[1]));
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) + (x0 + x1) / 2, zz = (p.getZ(i) + depth / 2) / depth, front = clampc(zz / (o.cliff || 0.14), 0, 1);
      const n = Math.sin(x * 0.045 + zz * 9) * 0.55 + Math.sin(x * 0.11 + zz * 17) * 0.3 + Math.sin(x * 0.23 - zz * 23) * 0.15, H = sh(x);
      const y = Math.max(0, H * Math.pow(front, 0.55) * (1 - zz * (o.back || 0.25)) + n * H * 0.05 * front - (front < 1 ? (1 - front) * 8 : 0));
      p.setXYZ(i, x, y + (o.y || 0), z0 + zz * depth); const t = y / maxH; c.copy(lo).lerp(mid, clampc(t * 2.2, 0, 1)).lerp(hi, clampc((t - 0.55) * 2.2, 0, 1)); col.push(c.r, c.g, c.b); }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({vertexColors:true, roughness:1, flatShading:!!o.flat})); s.add(m); return m; }
  // the ocean: waves summed in the shader, sky reflected at grazing angles, the sun's glitter path
  function seaMat(sunDir, cfg) {
    return new THREE.ShaderMaterial({uniforms:{t:{value:0}, sunDir:{value:sunDir}, deep:{value:lin(cfg.deep)}, shallow:{value:lin(cfg.shallow)}, sky:{value:lin(cfg.sky)}, hor:{value:lin(cfg.hor)}, sunC:{value:lin(cfg.sun)}, glit:{value:cfg.glit || 1}},
      vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:`uniform float t,glit;uniform vec3 sunDir,deep,shallow,sky,hor,sunC;varying vec3 vW;
        void main(){vec2 p=vW.xz;float d=length(cameraPosition.xz-p);float fade=clamp(1.-d/900.,0.,1.);
          vec2 g=vec2(0.);
          g+=vec2(0.8,0.6)*0.06*cos(dot(vec2(0.8,0.6),p)*0.06+t*0.95);
          g+=vec2(-0.5,0.86)*0.06*cos(dot(vec2(-0.5,0.86),p)*0.09+t*1.0);
          g+=vec2(0.98,-0.2)*0.06*cos(dot(vec2(0.98,-0.2),p)*0.21+t*1.1);
          g+=vec2(-0.3,-0.95)*0.06*cos(dot(vec2(-0.3,-0.95),p)*0.37+t*1.25);
          g+=vec2(0.6,-0.8)*0.06*fade*cos(dot(vec2(0.6,-0.8),p)*0.8+t*1.6);
          g+=vec2(-0.9,0.4)*0.06*fade*cos(dot(vec2(-0.9,0.4),p)*1.6+t*2.2);
          vec3 n=normalize(vec3(-g.x,1.,-g.y));vec3 v=normalize(cameraPosition-vW);float fr=pow(1.-max(dot(n,v),0.),5.);
          vec3 r=reflect(-v,n);float sd=max(dot(r,normalize(sunDir)),0.);float sp=pow(sd,180.)*6.*glit+pow(sd,16.)*0.35;
          vec3 c=mix(shallow,deep,clamp(d/220.,0.,1.));c=mix(c,sky,clamp(fr*1.2,0.,0.6))+sunC*sp;c=mix(c,hor,clamp((d-500.)/1100.,0.,0.92));
          gl_FragColor=vec4(c,1.);
          #include <tonemapping_fragment>
          #include <encodings_fragment>
        }`});
  }
  // ---------------------------------------------------------------- the airliner: a lathed fuselage with a painted livery, swept wings with winglets,
  // engines on pylons, a fin with the company globe, landing gear, navigation lights
  function liveryTex(col, name) { return canvasTex(2048, 512, (g, W, H) => {   // x = along the body (tail → nose), y = around it (bottom, side, top, side, bottom)
    g.fillStyle = '#f5f7f9'; g.fillRect(0, 0, W, H); const U = (u) => u * H;
    g.fillStyle = '#c9ced4'; g.fillRect(0, 0, W, U(0.17)); g.fillRect(0, U(0.83), W, U(0.17));
    g.fillStyle = col; g.fillRect(0, U(0.205), W, U(0.03)); g.fillRect(0, U(0.765), W, U(0.03)); g.fillStyle = '#1d2a3a'; g.fillRect(0, U(0.24), W, U(0.008)); g.fillRect(0, U(0.752), W, U(0.008));
    for (const u of [0.305, 0.695]) for (let x = W * 0.16; x < W * 0.86; x += W * 0.0135) { if (Math.abs(x - W * 0.52) < W * 0.012) continue; g.fillStyle = '#1b2733'; g.beginPath(); g.ellipse(x, U(u), W * 0.0036, U(0.016), 0, 0, 7); g.fill(); }
    for (const [x, u] of [[0.86, 0.3], [0.86, 0.7], [0.19, 0.3], [0.19, 0.7], [0.52, 0.29], [0.52, 0.71]]) { g.strokeStyle = '#9aa3ad'; g.lineWidth = 3; const ww = x === 0.52 ? 0.012 : 0.018; g.strokeRect(W * (x - ww / 2), U(u - 0.045), W * ww, U(0.09)); }
    g.fillStyle = '#16202b'; for (const uc of [0.64, 0.36]) for (let k = 0; k < 3; k++) { const x0 = W * (0.948 + k * 0.011); g.beginPath(); g.moveTo(x0, U(uc - 0.028)); g.lineTo(x0 + W * 0.009, U(uc - 0.02)); g.lineTo(x0 + W * 0.009, U(uc + 0.02)); g.lineTo(x0, U(uc + 0.028)); g.fill(); }
    g.font = `800 ${U(0.075)}px Oswald, Arial Narrow, sans-serif`; g.textBaseline = 'middle'; g.fillStyle = col; g.textAlign = 'center';
    g.save(); g.translate(W * 0.5, U(0.62)); g.fillText(name, 0, 0); g.restore();
    g.save(); g.translate(W * 0.5, U(0.38)); g.rotate(Math.PI); g.fillText(name, 0, 0); g.restore();
    g.beginPath(); g.moveTo(0, U(0.5)); g.lineTo(W * 0.16, U(0.5)); g.lineTo(0, U(0.25)); g.fill(); g.beginPath(); g.moveTo(0, U(0.5)); g.lineTo(W * 0.16, U(0.5)); g.lineTo(0, U(0.75)); g.fill(); }); }
  function logoTex(col) { return canvasTex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill(); g.strokeStyle = col; g.lineWidth = 12; g.beginPath(); g.arc(128, 128, 88, 0, 7); g.stroke();
    g.lineWidth = 8; g.beginPath(); g.ellipse(128, 128, 40, 88, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(40, 128); g.lineTo(216, 128); g.stroke(); g.beginPath(); g.moveTo(58, 82); g.quadraticCurveTo(128, 100, 198, 82); g.stroke(); g.beginPath(); g.moveTo(58, 174); g.quadraticCurveTo(128, 156, 198, 174); g.stroke(); }); }
  function wingGeo(pts, thick) { const sh = new THREE.Shape(); pts.forEach((q, i) => i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])); const g = new THREE.ExtrudeGeometry(sh, {depth:thick, bevelEnabled:true, bevelThickness:thick * 0.4, bevelSize:thick * 0.35, bevelSegments:2}); g.translate(0, 0, -thick / 2); return g; }
  function airliner(col, name) {
    const P = new THREE.Group(), L = 34, white = MT(0xf2f4f6, {roughness:0.32, metalness:0.12}), grey = MT(0xb4bac2, {roughness:0.35, metalness:0.35}), dark = MT(0x1a2028, {roughness:0.3}), tint = MT(col, {roughness:0.35, metalness:0.1}), hex = '#' + lin(col).clone().convertLinearToSRGB().getHexString();
    const prof = [[0.0, 0], [0.42, 0.1], [0.9, 1.6], [1.4, 4], [1.86, 8], [2.0, 11], [2.0, 27.5], [1.92, 29.8], [1.66, 31.7], [1.22, 33.0], [0.62, 33.8], [0.0, 34.1]];
    const fg = new THREE.LatheGeometry(prof.map(q => new THREE.Vector2(q[0], q[1])), 40); fg.rotateZ(-Math.PI / 2);   // axis along +x, nose at x = 34
    { const p = fg.attributes.position, uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); let y = p.getY(i); const ang = Math.atan2(z, y); uv.setXY(i, x / 34.1, (ang + Math.PI) / (Math.PI * 2));
      if (x < 9) y += (9 - x) * (9 - x) * 0.026; if (x > 31) y -= (x - 31) * (x - 31) * 0.05; p.setXYZ(i, x - L / 2, y, z); } fg.computeVertexNormals(); }
    const body = new THREE.Mesh(fg, stdMat({map:liveryTex(hex, name), roughness:0.3, metalness:0.1})); body.castShadow = body.receiveShadow = true; P.add(body);
    for (const sd of [1, -1]) {
      const w = new THREE.Mesh(wingGeo([[4.2, 0], [-3.6, 0], [-8.3, 16.2], [-6.2, 16.6]], 0.32), white); w.rotation.set(sd * Math.PI / 2 - sd * 0.08, 0, 0); w.position.set(0.5, -1.1, 0); w.castShadow = true; P.add(w);
      const wl = new THREE.Mesh(wingGeo([[0, 0], [-1.5, 0], [-2.3, 2.2], [-1.6, 2.2]], 0.12), tint); wl.position.set(-6.3, -1.1 + 1.25, sd * 16.4); wl.castShadow = true; P.add(wl);
      const hs = new THREE.Mesh(wingGeo([[0, 0], [-2.6, 0], [-4.3, 5.6], [-3.3, 5.8]], 0.2), white); hs.rotation.set(sd * Math.PI / 2 - sd * 0.1, 0, 0); hs.position.set(-13.2, 1.15, 0); hs.castShadow = true; P.add(hs);
      const eg = new THREE.Group(); eg.position.set(2.1, -2.35, sd * 6.1); P.add(eg);
      const nac = lathe([[0.95, 0], [1.08, 0.12], [1.16, 0.6], [1.12, 2.4], [0.96, 3.6], [0.66, 4.2]], 28, grey, eg); nac.rotation.z = Math.PI / 2; nac.position.x = 2.1;
      const lip = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.09, 8, 28), MT(0xd8dde2, {roughness:0.25, metalness:0.6})); lip.rotation.y = Math.PI / 2; lip.position.x = 2.08; eg.add(lip);
      const fan = new THREE.Mesh(new THREE.CircleGeometry(0.96, 28), new THREE.MeshStandardMaterial({map:VEG.t.opFan || (VEG.t.opFan = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#16191e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#5b636d'; g.lineWidth = 5; for (let k = 0; k < 22; k++) { const a = k / 22 * 6.283; g.beginPath(); g.moveTo(64, 64); g.quadraticCurveTo(64 + Math.cos(a + 0.4) * 40, 64 + Math.sin(a + 0.4) * 40, 64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); } g.fillStyle = '#c0c6cc'; g.beginPath(); g.arc(64, 64, 12, 0, 7); g.fill(); })), roughness:0.4, metalness:0.6}));
      fan.rotation.y = Math.PI / 2; fan.position.x = 1.95; eg.add(fan);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.0, 20), dark); cone.rotation.z = Math.PI / 2; cone.position.x = -2.55; eg.add(cone);
      mesh(CG.box, white, eg, 0.2, 0.95, 0).scale.set(3.6, 0.9, 0.32);
      glowS(sd > 0 ? 'rgba(80,255,120,1)' : 'rgba(255,60,60,1)', 1.4, P, -7.0, -0.2, sd * 16.4);
    }
    const fin = new THREE.Mesh(wingGeo([[-10.6, 1.4], [-16.6, 1.4], [-18.6, 9.4], [-16.0, 9.4]], 0.3), tint); fin.castShadow = true; P.add(fin);
    for (const sd of [1, -1]) { const lg = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), new THREE.MeshStandardMaterial({map:logoTex(hex), transparent:true, roughness:0.4})); lg.position.set(-15.4, 5.5, sd * 0.3); if (sd < 0) lg.rotation.y = Math.PI; P.add(lg); }
    const fair = mesh(CG.sph, white, P, -0.5, -1.55, 0); fair.scale.set(7.5, 0.9, 1.9);
    const gear = new THREE.Group(); P.add(gear); const tyre = MT(0x16161a, {roughness:0.8}), strut = MT(0xb0b6bc, {roughness:0.3, metalness:0.7});
    for (const [x, z, n] of [[12.2, 0, 2], [-1.2, 2.6, 4], [-1.2, -2.6, 4]]) { mesh(CG.cyl, strut, gear, x, -2.7, z).scale.set(0.12, 1.6, 0.12); for (let k = 0; k < n; k++) { const wz = z + (k % 2 ? 0.32 : -0.32), wx = x + (n > 2 ? (k < 2 ? 0.55 : -0.55) : 0); const w = mesh(CG.cyl, tyre, gear, wx, -3.27, wz); w.scale.set(0.48, 0.3, 0.48); w.rotation.x = Math.PI / 2; } }
    P.userData.gear = gear; P.userData.beacon = glowS('rgba(255,50,40,1)', 1.6, P, 1, 2.15, 0);
    return P;
  }

  // ================================================================ the terrace
  function rattanTex() { return VEG.t.opRattan || (VEG.t.opRattan = canvasTex(128, 128, (c, w, h) => { c.fillStyle = '#c89a5a'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,55,20,.55)'; c.lineWidth = 3; for (let i = -h; i < w; i += 10) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + h, h); c.stroke(); c.beginPath(); c.moveTo(i + h, 0); c.lineTo(i, h); c.stroke(); } })); }
  function bistroChair(p, x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g);
    const metal = MT(0x23262b, {roughness:0.45, metalness:0.6}), rattan = stdMat({map:rattanTex(), roughness:0.85});
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.21, 0.04, 24), rattan); seat.position.y = 0.46; seat.castShadow = seat.receiveShadow = true; g.add(seat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 6, 28), metal); ring.rotation.x = Math.PI / 2; ring.position.y = 0.44; g.add(ring);
    for (const [a, b] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) { const l = mesh(CG.cyl, metal, g, a * 1.12, 0.22, b * 1.12); l.scale.set(0.012, 0.46, 0.012); l.rotation.set(b * 0.35, 0, -a * 0.35); }
    const back = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.014, 6, 24, Math.PI), metal); back.position.set(0, 0.62, -0.19); g.add(back);
    for (const a of [-0.2, 0.2]) mesh(CG.cyl, metal, g, a, 0.54, -0.19).scale.set(0.012, 0.18, 0.012);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.16), stdMat({map:rattanTex(), roughness:0.85, side:THREE.DoubleSide})); bp.position.set(0, 0.7, -0.19); g.add(bp); return g; }
  const GLASSM = () => VEG.m.opGlass || (VEG.m.opGlass = stdMat({color:0xe8f4f8, transparent:true, opacity:0.32, roughness:0.04, metalness:0.2, side:THREE.DoubleSide, depthWrite:false}));
  function wineGlass(color, fill = 0.55) { const g = new THREE.Group(); lathe([[0.03, 0], [0.032, 0.004], [0.004, 0.01], [0.004, 0.09], [0.012, 0.1], [0.036, 0.13], [0.042, 0.17], [0.038, 0.2]], 18, GLASSM(), g).castShadow = false;
    if (fill > 0) { const lq = lathe([[0, 0.1], [0.012, 0.102], [0.034, 0.13], [0.04, 0.1 + 0.08 * fill + 0.02], [0, 0.1 + 0.08 * fill + 0.02]], 18, stdMat({color, transparent:true, opacity:0.88, roughness:0.08, emissive:color, emissiveIntensity:0.18}), g); lq.castShadow = false; } return g; }
  function tumbler(color) { const g = new THREE.Group(); lathe([[0.03, 0], [0.034, 0.002], [0.038, 0.12], [0.0375, 0.122]], 18, GLASSM(), g).castShadow = false;
    lathe([[0, 0.006], [0.031, 0.006], [0.035, 0.085], [0, 0.085]], 18, stdMat({color, transparent:true, opacity:0.85, roughness:0.08, emissive:color, emissiveIntensity:0.2}), g).castShadow = false;
    const ice = mesh(CG.box, stdMat({color:0xffffff, transparent:true, opacity:0.5, roughness:0.05}), g, 0.008, 0.08, 0.004); ice.scale.setScalar(0.026); ice.rotation.set(0.4, 0.5, 0.2); const lime = mesh(CG.cyl, MT(0x8ac03a), g, 0.028, 0.115, 0); lime.scale.set(0.022, 0.004, 0.022); lime.rotation.z = 1.2; return g; }
  function bottle(glassCol, label) { const g = new THREE.Group(); lathe([[0, 0], [0.036, 0], [0.038, 0.02], [0.038, 0.2], [0.03, 0.235], [0.013, 0.27], [0.013, 0.32], [0.015, 0.325], [0, 0.33]], 18, stdMat({color:glassCol, roughness:0.08, metalness:0.2, transparent:true, opacity:0.9}), g);
    const lb = new THREE.Mesh(new THREE.CylinderGeometry(0.0385, 0.0385, 0.08, 18, 1, true), stdMat({color:label, roughness:0.7})); lb.position.y = 0.1; g.add(lb); return g; }
  function plateFood(p, x, z, kind) { const g = new THREE.Group(); g.position.set(x, 0.795, z); p.add(g); lathe([[0, 0], [0.11, 0], [0.15, 0.012], [0.165, 0.016], [0.16, 0.018], [0, 0.006]], 28, MT(0xf7f4ee, {roughness:0.25}), g);
    if (kind === 0) { const bw = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 22, Math.PI * 3.4), MT(0x7a3a1a, {roughness:0.6})); bw.rotation.x = -Math.PI / 2; bw.position.y = 0.024; bw.scale.set(1, 1, 0.6); g.add(bw); }   // a boerewors coil
    else if (kind === 1) for (let i = 0; i < 6; i++) mesh(CG.sph, MT([0x4f9a3a, 0xe8452a, 0xf2d24a][i % 3], {roughness:0.6}), g, Math.cos(i) * 0.05, 0.025, Math.sin(i) * 0.05).scale.set(0.03, 0.014, 0.03);
    else { mesh(CG.cyl, MT(0xe7c27a, {roughness:0.7}), g, 0, 0.025, 0).scale.set(0.07, 0.02, 0.07); mesh(CG.cyl, MT(0xc8402a), g, 0, 0.037, 0).scale.set(0.06, 0.004, 0.06); }
    for (const sx of [-1, 1]) mesh(CG.box, MT(0xc8ccd2, {roughness:0.2, metalness:0.9}), p, x + sx * 0.2, 0.797, z).scale.set(0.014, 0.004, 0.16); return g; }
  function lantern(p, x, y, z, light) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); const m = MT(0x2a2620, {roughness:0.4, metalness:0.6});
    lathe([[0.05, 0], [0.055, 0.005], [0.055, 0.14], [0.05, 0.145]], 16, GLASSM(), g); mesh(CG.cyl, m, g, 0, 0.005, 0).scale.set(0.058, 0.01, 0.058); mesh(CG.cyl, m, g, 0, 0.15, 0).scale.set(0.058, 0.012, 0.058);
    mesh(CG.cyl, MT(0xfff4dc, {roughness:0.9}), g, 0, 0.04, 0).scale.set(0.022, 0.06, 0.022); const fl = [glowS('rgba(255,190,90,1)', 0.16, g, 0, 0.095, 0), glowS('rgba(255,140,40,0.7)', 0.42, g, 0, 0.09, 0)];
    if (light) { const L = new THREE.PointLight(lin(0xffa04a), 0.55, 3.2, 2); L.position.set(0, 0.12, 0); g.add(L); g.userData.L = L; } g.userData.fl = fl; return g; }
  function protea(p, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); lathe([[0.03, 0], [0.04, 0.02], [0.045, 0.1], [0.035, 0.14], [0.03, 0.15]], 16, stdMat({color:0xbfe0e6, transparent:true, opacity:0.5, roughness:0.05}), g);   // the national flower in a jar
    for (const [dx, dz, s] of [[0, 0, 1], [0.04, 0.02, 0.8], [-0.035, 0.03, 0.75]]) { mesh(CG.cyl, MT(0x5a7a3a), g, dx * 0.5, 0.2, dz * 0.5).scale.set(0.005, 0.14, 0.005);
      const head = new THREE.Group(); head.position.set(dx, 0.27 + s * 0.02, dz); g.add(head); for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, b = mesh(CG.sph, MT(k % 2 ? 0xe86a8a : 0xf2a0b4, {roughness:0.6}), head, Math.cos(a) * 0.022 * s, 0.005, Math.sin(a) * 0.022 * s); b.scale.set(0.012 * s, 0.04 * s, 0.012 * s); b.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
      mesh(CG.sph, MT(0xf6e6c8), head, 0, 0.02, 0).scale.setScalar(0.018 * s); } return g; }
  function surfboard(p, x, z, ry, col, stripe) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const b = mesh(CG.sph, stdMat({map:canvasTex(64, 256, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = stripe; c.fillRect(w * 0.44, 0, w * 0.12, h); c.fillRect(0, h * 0.4, w, h * 0.05); }), roughness:0.3}), g, 0, 1.05, 0); b.scale.set(0.28, 1.05, 0.04); b.rotation.x = -0.16; return g; }
  function stool(p, x, z) { const g = new THREE.Group(); g.position.set(x, 0, z); p.add(g); const m = MT(0x23262b, {roughness:0.45, metalness:0.6}); mesh(CG.cyl, MT(0x6b4426, {roughness:0.55}), g, 0, 0.76, 0).scale.set(0.19, 0.05, 0.19);
    for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.78, l = mesh(CG.cyl, m, g, Math.cos(a) * 0.12, 0.37, Math.sin(a) * 0.12); l.scale.set(0.013, 0.76, 0.013); l.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12); } const r = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 6, 20), m); r.rotation.x = Math.PI / 2; r.position.y = 0.28; g.add(r); return g; }
  function chalkboard(p, x, z, ry, lines) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; p.add(g); const fr = MT(0x6b4426, {roughness:0.6});
    const tx = canvasTex(256, 384, (c, w, h) => { c.fillStyle = '#20262a'; c.fillRect(0, 0, w, h); noiseOverlay(c, w, h, 0.08, 2); c.textAlign = 'center'; c.fillStyle = '#f2efe6'; c.font = '700 34px "Comic Sans MS", cursive'; c.fillText(lines[0], w / 2, 60); c.font = '600 24px "Comic Sans MS", cursive';
      lines.slice(1).forEach((l, i) => { c.fillStyle = i % 2 ? '#ffd27a' : '#f2efe6'; c.fillText(l, w / 2, 125 + i * 50); }); c.strokeStyle = '#f2efe6'; c.lineWidth = 2; c.beginPath(); c.moveTo(40, 82); c.lineTo(216, 82); c.stroke(); });
    const b = mesh(CG.box, stdMat({map:tx, roughness:0.95}), g, 0, 0.78, 0); b.scale.set(0.62, 0.92, 0.03); mesh(CG.box, fr, g, 0, 0.78, 0.02).scale.set(0.68, 0.98, 0.025);
    for (const a of [-0.28, 0.28]) { const l = mesh(CG.box, fr, g, a, 0.6, 0.16); l.scale.set(0.04, 1.25, 0.04); l.rotation.x = 0.25; } g.rotation.x = -0.1; return g; }
  function buildingRow(s, x0, dir, z, minF, maxF, n) {   // sea-front blocks: plastered, a window grid, balconies on every other floor, awnings and lit shops at street level, a cornice
    const cols = ['#f4e3c8', '#d9ecf2', '#f2d2d0', '#f6efc8', '#e2f0dc', '#efe9e1', '#cfe0ee', '#f7d9b0'], rail = MT(0xe8eef2, {roughness:0.3, metalness:0.4}); let x = x0;
    for (let i = 0; i < n; i++) { const w = 7 + Math.random() * 6, floors = Math.floor(minF + Math.random() * (maxF - minF + 1)), h = floors * 3.1 + 1.2, d = 12, cx = x + dir * w / 2, col = cols[(Math.random() * cols.length) | 0];
      const wt = canvasTex(128, 128, (g, W, H) => { g.fillStyle = col; g.fillRect(0, 0, W, H); noiseOverlay(g, W, H, 0.04, 2); const lit = Math.random() < 0.55;
        g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(24, 22, 80, 86); g.fillStyle = lit ? '#ffd394' : '#4e5d6c'; g.fillRect(28, 26, 72, 78); if (lit) { g.fillStyle = 'rgba(255,240,210,.6)'; g.fillRect(28, 26, 30, 78); } g.fillStyle = 'rgba(40,40,40,.5)'; g.fillRect(62, 26, 4, 78); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(20, 104, 88, 6); });
      wt.repeat.set(Math.max(1, Math.round(w / 3.2)), floors); const fac = stdMat({map:wt, roughness:0.9, emissive:0xffffff, emissiveMap:wt, emissiveIntensity:0.1}), side = stdMat({map:plaster(col), roughness:0.92});
      const m = new THREE.Mesh(CG.box, [side, side, side, side, side, side]); m.scale.set(w - 0.5, h, d); m.position.set(cx, -4.1 + h / 2, z + d / 2); m.castShadow = m.receiveShadow = true; s.add(m);
      const fm = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.5, h - 4.2), fac); fm.position.set(cx, -4.1 + 4.2 + (h - 4.2) / 2, z - 0.02); fm.rotation.y = Math.PI; s.add(fm);
      mesh(CG.box, MT(0xf4f1ea), s, cx, -4.1 + h + 0.25, z + d / 2).scale.set(w - 0.3, 0.5, d + 0.2);
      for (let f = 1; f < floors; f += 2) { const y = -4.1 + 4.2 + f * 3.1 + 0.05, bz = z - 0.75; mesh(CG.box, MT(0xf2efe8), s, cx, y, bz).scale.set(w - 1.6, 0.16, 1.5); mesh(CG.box, rail, s, cx, y + 0.95, bz - 0.72).scale.set(w - 1.6, 0.05, 0.05); mesh(CG.box, GLASSM(), s, cx, y + 0.5, bz - 0.72).scale.set(w - 1.6, 0.85, 0.02); }
      const aw = mesh(CG.box, MT([0xc8402a, 0x1d6a8a, 0x2a7a4a, 0xd8902a][i % 4]), s, cx, -4.1 + 3.2, z - 0.9); aw.scale.set(w - 1.2, 0.08, 1.8); aw.rotation.x = 0.18;
      const shop = mesh(CG.box, stdMat({color:0xffd9a0, emissive:0xffb060, emissiveIntensity:0.8}), s, cx, -4.1 + 1.5, z - 0.03); shop.scale.set(w - 1.6, 2.4, 0.05);
      x += dir * w; } }
  function lampPost(s, x, y, z) { const m = MT(0x2b3036, {roughness:0.4, metalness:0.6}); mesh(CG.cyl, m, s, x, y + 2.1, z).scale.set(0.07, 4.2, 0.07); mesh(CG.cyl, m, s, x, y + 0.15, z).scale.set(0.16, 0.3, 0.16);
    mesh(CG.box, m, s, x + 0.3, y + 4.15, z).scale.set(0.65, 0.05, 0.05); mesh(CG.sph, stdMat({color:0xfff2d0, emissive:0xffc070, emissiveIntensity:1.5}), s, x + 0.6, y + 4.05, z).scale.set(0.16, 0.1, 0.16);
    glowS('rgba(255,200,120,.9)', 1.6, s, x + 0.6, y + 4.0, z); }
  function npcWalker(s, kind, female, x, y, z, dir, v) { const base = ['geek', 'engineer', 'lawyer', 'teacher'].includes(kind) ? 'business' : kind === 'grandparent' ? (female ? 'grandma' : 'grandpa') : kind;
    const c = makeChar(Object.assign(outfit(base, female), {npc:'npc_' + kind})); c.keepLod = true; s.add(c.root); c.root.position.set(x, y, z); c.root.rotation.y = dir * Math.PI / 2; return {c, dir, v}; }

  function buildTerrace() {
    const s = new THREE.Scene(); const st = {scene:s, chars:{}, upd:[], walkers:[]};
    const sunDir = V(0.36, 0.05, -1).normalize();
    skyDome(s, 0x24386e, 0xee9550, sunDir); s.fog = new THREE.Fog(lin(0xd8946e), 380, 1600);
    const sunG = glowS('rgba(255,240,200,1)', 120, s, 0, 0, 0); sunG.position.copy(sunDir).multiplyScalar(1300); sunG.material.fog = false;
    const halo = glowS('rgba(255,160,80,.4)', 520, s, 0, 0, 0); halo.position.copy(sunDir).multiplyScalar(1320); halo.material.fog = false;
    clouds(s, [[420, 120, -1250, 380, 70, 0.75], [-200, 170, -1250, 520, 90, 0.7], [60, 260, -1200, 640, 110, 0.55], [700, 90, -1100, 300, 50, 0.8], [-650, 110, -1150, 420, 70, 0.75], [-900, 230, -900, 500, 100, 0.55], [900, 200, -800, 420, 80, 0.5], [-300, 320, 900, 500, 120, 0.5], [500, 300, 1000, 600, 120, 0.45]], 0xffc9a0, 0xff8a6a);
    s.add(new THREE.HemisphereLight(lin(0xffcfae), lin(0x4a3a5e), 0.55));
    const sun = new THREE.DirectionalLight(lin(0xffa462), 2.0); sun.position.copy(sunDir).multiplyScalar(70); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-11, right:11, top:11, bottom:-11, near:1, far:160}); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    const fill = new THREE.DirectionalLight(lin(0xffdcc0), 0.42); fill.position.set(-2, 4, 9); s.add(fill);
    const rim = new THREE.DirectionalLight(lin(0xff8a5a), 0.6); rim.position.set(6, 2, -8); s.add(rim);
    // ocean, beach, promenade
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(5000, 2600), seaMat(sunDir, {deep:0x123452, shallow:0x24607c, sky:0xc8866a, hor:0xd49a7e, sun:0xffd2a0})); sea.rotation.x = -Math.PI / 2; sea.position.set(0, -4.25, -1340); s.add(sea);
    st.upd.push((dt, t) => sea.material.uniforms.t.value = t);
    const sandT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e6c69c'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.1, 2); for (let i = 0; i < 30; i++) { g.strokeStyle = 'rgba(160,120,80,.12)'; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w / 3, y + 6, w * 2 / 3, y - 6, w, y); g.stroke(); } }); sandT.repeat.set(60, 6);
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(500, 36), stdMat({map:sandT, roughness:1})); sand.rotation.x = -Math.PI / 2; sand.position.set(0, -4.15, -28); sand.receiveShadow = true; s.add(sand);
    const wet = new THREE.Mesh(new THREE.PlaneGeometry(500, 4), stdMat({color:0xa88a66, roughness:0.25, metalness:0.1})); wet.rotation.x = -Math.PI / 2; wet.position.set(0, -4.14, -44.5); s.add(wet);
    const foamT = canvasTex(512, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${0.2 + Math.random() * 0.5})`; g.beginPath(); g.ellipse(Math.random() * w, h / 2 + (Math.random() - 0.5) * h * 0.6, 4 + Math.random() * 18, 2 + Math.random() * 3, 0, 0, 7); g.fill(); } }); foamT.repeat.set(30, 1);
    const foams = [0, 1, 2].map(k => { const f = new THREE.Mesh(new THREE.PlaneGeometry(500, 1.6), new THREE.MeshBasicMaterial({map:foamT, transparent:true, opacity:0.6, depthWrite:false})); f.rotation.x = -Math.PI / 2; f.position.set(0, -4.13 + k * 0.004, -46 - k * 4); s.add(f); return f; });
    st.upd.push((dt, t) => foams.forEach((f, k) => { const ph = (t * 0.22 + k / 3) % 1; f.position.z = -58 + ph * 13; f.material.opacity = Math.sin(ph * Math.PI) * 0.7; }));
    const promT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#a8a196'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } noiseOverlay(g, w, h, 0.06, 2); }); promT.repeat.set(80, 1.2);
    const prom = new THREE.Mesh(new THREE.PlaneGeometry(500, 7), stdMat({map:promT, roughness:0.95})); prom.rotation.x = -Math.PI / 2; prom.position.set(0, -4.08, -7.5); prom.receiveShadow = true; s.add(prom);
    mesh(CG.box, MT(0xd8d2c4), s, 0, -3.85, -11.05).scale.set(500, 0.5, 0.35);
    for (let x = -90; x <= 90; x += 11) { if (Math.abs(x) < 9) continue; const pm = VEG.palm({h:7 + Math.abs(Math.sin(x * 1.7)) * 2.5}); pm.position.set(x + Math.sin(x) * 1.2, -4.08, -9.6); pm.rotation.y = x; s.add(pm); }
    for (let x = -85; x <= 85; x += 14) lampPost(s, x, -4.08, -5.0);
    // behind the city: Table Mountain's flat top with its cloud "tablecloth", Devil's Peak, Lion's Head, the Twelve Apostles
    range(s, [[-1300, 0], [-900, 40], [-700, 120], [-560, 170], [-470, 120], [-400, 60], [-300, 150], [-240, 260], [-200, 318], [-160, 330], [250, 336], [320, 330], [370, 360], [420, 420], [470, 330], [560, 250], [700, 300], [800, 260], [900, 320], [1000, 280], [1100, 300], [1300, 160]], -1300, 1300, 760, 500, {lo:0x4f5a3e, mid:0x8c7477, hi:0xd29c8c, cliff:0.1});
    range(s, [[-900, 0], [-760, 60], [-690, 150], [-655, 240], [-630, 262], [-600, 240], [-560, 140], [-480, 40], [-400, 0]], -900, -400, 560, 220, {lo:0x50603f, mid:0x8a7272, hi:0xcf9686, cliff:0.35, back:0.7});
    clouds(s, [[-80, 345, 770, 220, 28, 0.9], [120, 350, 780, 260, 26, 0.9], [300, 345, 790, 160, 24, 0.85], [20, 335, 820, 300, 22, 0.8]], 0xffe8dc, 0xffb6a0);
    buildingRow(s, -12.5, -1, 0.5, 3, 7, 12); buildingRow(s, 9.2, 1, 2.5, 2, 6, 12);
    // the hostel: a deck one floor up, glass balustrade, the bar pavilion behind, the main building on the left
    const deckT = woodTex('#a7764a', '#4a2c16', 10); deckT.repeat.set(4, 3);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(16, 9.6), stdMat({map:deckT, roughness:0.75})); deck.rotation.x = -Math.PI / 2; deck.rotation.z = Math.PI / 2; deck.position.set(0, 0, 0.6); deck.receiveShadow = true; s.add(deck);
    const podT = plaster('#ece4d6'); podT.repeat.set(4, 1); mesh(CG.box, stdMat({map:podT, roughness:0.9}), s, 0, -2.14, 0.6).scale.set(16, 4.22, 9.6);
    for (let x = -7; x <= 7; x += 3.5) { mesh(CG.box, MT(0x3b4652, {roughness:0.3}), s, x, -2.6, -4.12).scale.set(2.4, 2.4, 0.05); mesh(CG.box, stdMat({color:0xffcf90, emissive:0xffa050, emissiveIntensity:0.7}), s, x, -2.6, -4.15).scale.set(2.2, 2.2, 0.02); }
    const steel = MT(0x33373c, {roughness:0.35, metalness:0.7});
    for (let x = -7.5; x < 7.6; x += 1.5) { mesh(CG.box, GLASSM(), s, x + 0.75, 0.55, -4.1).scale.set(1.46, 1.0, 0.02); mesh(CG.box, steel, s, x, 0.55, -4.1).scale.set(0.05, 1.1, 0.05); }
    mesh(CG.box, stdMat({map:woodTex('#7a4e2c', '#3a2414', 3), roughness:0.5}), s, 0, 1.1, -4.1).scale.set(15.3, 0.06, 0.16);
    const trim = MT(0x2c5f8a, {roughness:0.5});
    const bar = new THREE.Group(); s.add(bar); bar.position.set(1, 0, 5.3);
    const wallT = plaster('#f3ede2'); wallT.repeat.set(3, 1); mesh(CG.box, stdMat({map:wallT, roughness:0.9}), bar, 0, 1.75, 0.25).scale.set(9.2, 3.5, 0.5);
    for (const x of [-3.2, -1.1, 1.1, 3.2]) { mesh(CG.box, stdMat({color:0xffc78a, emissive:0xffa050, emissiveIntensity:0.85}), bar, x, 1.8, -0.02).scale.set(1.45, 1.55, 0.04);
      mesh(CG.box, trim, bar, x, 2.62, -0.06).scale.set(1.62, 0.08, 0.1); mesh(CG.box, trim, bar, x, 0.98, -0.06).scale.set(1.62, 0.08, 0.1); for (const sx of [-0.76, 0.76]) mesh(CG.box, trim, bar, x + sx, 1.8, -0.06).scale.set(0.08, 1.72, 0.1); mesh(CG.box, trim, bar, x, 1.8, -0.06).scale.set(0.04, 1.55, 0.06); }
    mesh(CG.box, MT(0xe7dccb), bar, 0, 3.55, -0.2).scale.set(9.6, 0.16, 1.1);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.66), new THREE.MeshBasicMaterial({map:canvasTex(720, 132, (g, w, h) => { g.fillStyle = '#183f5e'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd88a'; g.lineWidth = 4; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffe6b0'; g.font = '700 58px Oswald, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SEA VIEW HOSTEL · BAR', w / 2, h / 2 + 2); })}));
    sign.position.set(0, 3.05, -0.08); sign.rotation.y = Math.PI; bar.add(sign); glowS('rgba(255,210,140,.35)', 5, bar, 0, 3.05, -0.4);
    const ctr = new THREE.Group(); ctr.position.set(-3.1, 0, -1.05); bar.add(ctr); mesh(CG.box, stdMat({map:woodTex('#6e4426', '#2e1a0c', 6), roughness:0.55}), ctr, 0, 0.55, 0).scale.set(2.8, 1.1, 0.62); mesh(CG.box, MT(0x1d1f22, {roughness:0.25, metalness:0.3}), ctr, 0, 1.13, 0).scale.set(2.95, 0.06, 0.74);
    mesh(CG.box, stdMat({color:0xffe0b0, emissive:0xffb060, emissiveIntensity:0.9}), ctr, 0, 1.75, 0.6).scale.set(2.6, 0.7, 0.04);
    for (let i = 0; i < 11; i++) { const b = bottle([0x2f6a3a, 0x7a3a1a, 0xd8c070, 0x3a5a8a, 0xb8d8c8][i % 5], [0xf2efe6, 0xc8402a, 0x1d3a5a][i % 3]); b.position.set(-1.15 + i * 0.23, 1.45, 0.5); b.scale.setScalar(1.1); ctr.add(b); }
    for (const x of [-0.9, 0, 0.9]) stool(ctr, x, -0.7);
    mesh(CG.cyl, MT(0xd8dde2, {roughness:0.2, metalness:0.9}), ctr, 0.7, 1.32, 0.1).scale.set(0.03, 0.34, 0.03);
    chalkboard(s, 4.7, 4.65, Math.PI + 0.12, ['BRAAI NIGHT', 'Boerewors', 'Chakalaka', 'Bobotie · Malva', 'Rooibos iced tea']);
    surfboard(s, 6.5, 4.85, 0.25, '#f6efe2', '#1d6a8a'); surfboard(s, 7.0, 4.75, -0.1, '#f2b632', '#c8402a');
    const left = new THREE.Group(); s.add(left); left.position.set(-9.8, 0, 1); { const wt = canvasTex(128, 128, (g, W, H) => { g.fillStyle = '#f3ede2'; g.fillRect(0, 0, W, H); noiseOverlay(g, W, H, 0.04, 2); g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(24, 22, 80, 86); g.fillStyle = '#ffd394'; g.fillRect(28, 26, 72, 78); g.fillStyle = 'rgba(29,90,140,.9)'; g.fillRect(20, 104, 88, 8); });
      wt.repeat.set(4, 6); const lb = new THREE.Mesh(CG.box, stdMat({map:wt, roughness:0.9, emissive:0xffffff, emissiveMap:wt, emissiveIntensity:0.12})); lb.scale.set(3.4, 18.6, 12); lb.position.set(0, 5.2, 0); lb.castShadow = lb.receiveShadow = true; left.add(lb);
      mesh(CG.box, MT(0xe7dccb), left, 0, 14.6, 0).scale.set(3.8, 0.35, 12.4); const vs = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 6.8), new THREE.MeshBasicMaterial({map:canvasTex(64, 360, (g, w, h) => { g.fillStyle = '#183f5e'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe6b0'; g.font = '700 40px Oswald, sans-serif'; g.textAlign = 'center'; 'HOSTEL'.split('').forEach((ch, i) => g.fillText(ch, w / 2, 52 + i * 56)); })}));
      vs.position.set(1.75, 8.5, -4.5); vs.rotation.y = Math.PI / 2; left.add(vs); }
    // festoon lights over the terrace
    const bulbM = new THREE.MeshBasicMaterial({color:lin(0xffe2a8)}), wire = new THREE.LineBasicMaterial({color:0x1a1a1a});
    const poles = [[-7.6, -3.95], [7.6, -3.95], [-7.6, 4.95], [7.6, 4.95]]; poles.forEach(([x, z]) => mesh(CG.cyl, steel, s, x, 1.65, z).scale.set(0.05, 3.3, 0.05));
    const strand = (a, b, sag) => { const pts = []; for (let i = 0; i <= 28; i++) { const f = i / 28; const p = V(a[0] + (b[0] - a[0]) * f, 3.2 - Math.sin(f * Math.PI) * sag, a[1] + (b[1] - a[1]) * f); pts.push(p);
      if (i % 2 === 0 && i > 0 && i < 28) { const bb = mesh(CG.sph, bulbM, s, p.x, p.y - 0.1, p.z); bb.scale.set(0.045, 0.06, 0.045); bb.castShadow = false; glowS('rgba(255,200,120,.75)', 0.42, s, p.x, p.y - 0.1, p.z); } }
      s.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), wire)); };
    strand(poles[0], poles[3], 0.75); strand(poles[1], poles[2], 0.75); strand(poles[0], poles[1], 0.45); strand([-7.6, 0.5], [7.6, 0.5], 0.6);
    [[-3, 1.2], [3, 1.2], [0, -2.5]].forEach(([x, z]) => { const pl = new THREE.PointLight(lin(0xffb46a), 0.7, 8, 2); pl.position.set(x, 2.7, z); s.add(pl); });
    // the long table, laid for a braai
    const tab = new THREE.Group(); s.add(tab); const topT = woodTex('#8a5a34', '#3e2412', 5); topT.repeat.set(3, 1);
    mesh(CG.box, stdMat({map:topT, roughness:0.45}), tab, 0, 0.755, 0).scale.set(6.4, 0.07, 1.32);
    for (const x of [-2.9, 2.9]) { mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, x, 0.4, 0).scale.set(0.09, 0.72, 1.1); mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, x, 0.06, 0).scale.set(0.12, 0.08, 1.2); }
    mesh(CG.box, MT(0x4a2c16, {roughness:0.6}), tab, 0, 0.35, 0).scale.set(5.8, 0.07, 0.07);
    const linT = canvasTex(512, 128, (g, w, h) => { g.fillStyle = '#ece3d2'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 3) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(0, y, w, 1); } g.fillStyle = '#c8402a'; g.fillRect(0, 10, w, 5); g.fillRect(0, h - 15, w, 5); }); linT.repeat.set(4, 1);
    mesh(CG.box, stdMat({map:linT, roughness:1}), tab, 0, 0.792, 0).scale.set(6.2, 0.004, 0.42);
    st.glasses = {}; const drinks = {rio:[0xf2b632, 't'], amazon:[0xd84a3a, 't'], houston:[0xf6d98a, 'w'], barcelona:[0x9a1a2a, 'w'], paris:[0x7a1020, 'w'], ba:[0x6a1020, 'w'], delhi:[0xf4a020, 't'], china:[0xc8e0a0, 't'], geneva:[0xf0e2b0, 'w']};
    ORDER.forEach((id, i) => { const [x, side] = SEAT[id]; bistroChair(s, x, side * TZ, side < 0 ? 0 : Math.PI); plateFood(tab, x, side * 0.38, i % 3);
      const [c, k] = drinks[id], g = k === 'w' ? wineGlass(c) : tumbler(c); g.position.set(x + 0.24, 0.79, side * 0.32); tab.add(g); st.glasses[id] = g; st.drinkCol = st.drinkCol || {}; st.drinkCol[id] = drinks[id]; });
    for (const x of [-2.1, 0, 2.1]) lantern(tab, x + 0.3, 0.79, 0, x === 0);
    lantern(tab, -1.2, 0.79, 0.05, false); lantern(tab, 1.2, 0.79, -0.05, true);
    protea(tab, -0.7, 0.79, 0.02); protea(tab, 1.6, 0.79, -0.02);
    for (const [x, c] of [[-1.55, 0x2a4a2a], [0.65, 0x4a1a20], [2.05, 0x2a4a2a]]) { const b = bottle(c, 0xf2efe6); b.position.set(x, 0.79, 0.08); tab.add(b); }
    lathe([[0, 0], [0.06, 0], [0.065, 0.04], [0.05, 0.2], [0.035, 0.24], [0.04, 0.26], [0, 0.26]], 18, GLASSM(), tab).position.set(-0.2, 0.79, -0.06);
    st.lanterns = []; tab.traverse(o => { if (o.userData.fl) st.lanterns.push(o); });
    st.upd.push((dt, t) => st.lanterns.forEach((l, i) => { const f = 0.85 + Math.sin(t * 13 + i * 3) * 0.08 + Math.sin(t * 29 + i) * 0.05; l.userData.fl.forEach(sp => { sp.userData.s0 = sp.userData.s0 || sp.scale.x; sp.scale.setScalar(sp.userData.s0 * f); }); if (l.userData.L) l.userData.L.intensity = 0.55 * f; }));
    // plants: strelitzia (bird-of-paradise) in pots, a bougainvillea over the bar
    for (const [x, z, s2] of [[-7.1, -3.4, 1.3], [7.1, -3.4, 1.2], [-7.1, 4.4, 1.4], [6.0, 4.2, 1.0], [-5.0, 4.6, 0.9]]) { const g = VEG.pot({s:s2 * 0.9, kind:'shrub'}); g.position.set(x, 0, z); s.add(g); VEG.rosette({into:g, n:7, len:0.9 * s2, y:0.66 * s2, up:true, flower:true, kind:'broad', color:0x4a8a4a}); }
    // people strolling on the promenade below, seagulls over the beach
    [['bather', true, -40, -7.0, 1, 1.1], ['crowd', false, 22, -7.8, -1, 1.2], ['retiree', true, -10, -6.4, 1, 0.8], ['skater', false, 60, -8.2, -1, 2.4], ['bather', false, -70, -7.6, 1, 1.0]].forEach(([k, f, x, z, d, v]) => { try { st.walkers.push(npcWalker(s, k, f, x, -4.08, z, d, v)); } catch (e) {} });
    st.upd.push((dt) => st.walkers.forEach(w => { const p = w.c.root.position; p.x += w.dir * w.v * dt; if (p.x > 95) p.x = -95; if (p.x < -95) p.x = 95; animChar(w.c, dt, w.v, w.v > 2 ? 'run' : 'walk'); }));
    st.gulls = []; for (let i = 0; i < 6; i++) { const g = new THREE.Group(); const wm = MT(0xf2f2f2, {side:THREE.DoubleSide}); mesh(CG.sph, wm, g, 0, 0, 0).scale.set(0.35, 0.12, 0.12);
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.9), wm), wr = wl.clone(); wl.position.set(0, 0, 0.45); wr.position.set(0, 0, -0.45); wl.rotation.x = -Math.PI / 2; wr.rotation.x = -Math.PI / 2; g.add(wl, wr); g.userData = {wl, wr, r:20 + Math.random() * 30, h:10 + Math.random() * 12, c:V(-20 + Math.random() * 40, 0, -40 - Math.random() * 40), ph:Math.random() * 6, v:0.15 + Math.random() * 0.1}; s.add(g); st.gulls.push(g); }
    st.upd.push((dt, t) => st.gulls.forEach(g => { const u = g.userData, a = t * u.v + u.ph; g.position.set(u.c.x + Math.cos(a) * u.r, u.h + Math.sin(t * 0.7 + u.ph) * 1.5, u.c.z + Math.sin(a) * u.r * 0.5); g.rotation.y = -a; const fl = Math.sin(t * 7 + u.ph) * 0.5; u.wl.rotation.x = -Math.PI / 2 + fl; u.wr.rotation.x = -Math.PI / 2 - fl; }));
    // the heroes, seated
    for (const id of ORDER) { const P = PHASES.find(p => p.id === id); if (!P) continue; const c = makeChar(Object.assign({}, P.hero, {extras:(P.hero.extras || []).filter(e => e === 'scarf'), instrument:null, guitar:false}));
      c.keepLod = true; s.add(c.root); const [x, side] = SEAT[id]; c.root.position.set(x, -0.36, side * TZ); c.root.rotation.y = side < 0 ? 0 : Math.PI; c.id = id; c.side = side; c.x0 = x;
      c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = c.lodMid = true; st.chars[id] = c; }
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 5000);
    return st;
  }

  // ================================================================ the airport, next morning
  function suitcase(p, col) { const g = new THREE.Group(); p.add(g); mesh(CG.box, MT(col, {roughness:0.45}), g, 0, 0.36, 0).scale.set(0.42, 0.6, 0.25); for (const y of [0.2, 0.36, 0.52]) mesh(CG.box, MT(col, {roughness:0.3}), g, 0, y, 0.13).scale.set(0.43, 0.02, 0.01);
    const h = MT(0x2a2a2e, {roughness:0.4, metalness:0.5}); for (const x of [-0.1, 0.1]) mesh(CG.cyl, h, g, x, 0.8, -0.08).scale.set(0.012, 0.42, 0.012); mesh(CG.box, h, g, 0, 1.0, -0.08).scale.set(0.24, 0.03, 0.03);
    for (const x of [-0.16, 0.16]) { const w = mesh(CG.cyl, MT(0x111111), g, x, 0.04, -0.08); w.scale.set(0.035, 0.03, 0.035); w.rotation.z = Math.PI / 2; } return g; }
  function boardTex(rows, title, sub, hiRow, blink) { return canvasTex(1024, 560, (g, w, h) => {
    g.fillStyle = '#080b10'; g.fillRect(0, 0, w, h); g.fillStyle = '#10161f'; g.fillRect(0, 0, w, 70);
    g.fillStyle = '#ffcc33'; g.font = '700 36px Oswald, Arial Narrow, sans-serif'; g.textBaseline = 'middle'; g.fillText('✈  ' + title, 22, 36); g.fillStyle = '#8fa3c0'; g.font = '600 20px Inter, sans-serif'; g.textAlign = 'right'; g.fillText(sub, w - 22, 36); g.textAlign = 'left';
    const top = 84, rh = (h - top - 10) / rows.length;
    const flap = (txt, x, y, cw, n, col) => { for (let i = 0; i < n; i++) { const cx = x + i * cw; g.fillStyle = '#1a2029'; g.fillRect(cx, y - rh * 0.36, cw - 3, rh * 0.72); g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(cx, y - 1, cw - 3, 2); g.fillStyle = col; g.textAlign = 'center'; g.fillText(txt[i] || ' ', cx + (cw - 3) / 2, y + 1); } g.textAlign = 'left'; };
    rows.forEach((r, i) => { const y = top + i * rh + rh / 2; g.font = '700 22px "Courier New", monospace';
      flap(r[0], 16, y, 18, 5, '#f2f2f2'); flap(r[1], 118, y, 18, 5, '#f2f2f2'); flap([...r[2]].slice(0, 15), 222, y, 23, 15, '#ffd34d'); flap(r[3], 582, y, 18, 2, '#f2f2f2');
      const hi = i === hiRow; g.fillStyle = hi ? (blink ? '#35d07f' : '#1b7a48') : '#8fd0ff'; g.font = '700 21px Inter, sans-serif'; g.fillText(r[4], 646, y); if (hi && blink) { g.fillStyle = '#35d07f'; g.beginPath(); g.arc(1000, y, 6, 0, 7); g.fill(); } }); }); }
  function buildAirport() {
    const s = new THREE.Scene(); const st = {scene:s, upd:[]};
    const sunDir = V(0.75, 0.4, -0.5).normalize();
    skyDome(s, 0x2f78d0, 0xd6e8f4, sunDir); s.fog = new THREE.Fog(lin(0xd6e6f2), 900, 3200);
    clouds(s, [[-600, 260, -1300, 500, 90, 0.8], [300, 300, -1300, 600, 100, 0.7], [900, 220, -1000, 400, 70, 0.8], [-1100, 200, -900, 400, 80, 0.7], [0, 400, -1200, 700, 120, 0.5]], 0xffffff, 0xdfe6ee);
    s.add(new THREE.HemisphereLight(lin(0xeaf3ff), lin(0x8a8278), 0.95));
    const sun = new THREE.DirectionalLight(lin(0xfff2dc), 2.0); sun.position.copy(sunDir).multiplyScalar(90); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, {left:-30, right:30, top:30, bottom:-30, near:1, far:240}); sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
    // outside: apron with markings, runway with lights, grass, the control tower, hangars, the mountain
    const apT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7d8086'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.07, 2); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }); apT.repeat.set(160, 160);
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), stdMat({map:apT, roughness:0.9})); apron.rotation.x = -Math.PI / 2; apron.position.set(0, -0.02, -2000); apron.receiveShadow = true; s.add(apron);
    const line = (x0, z0, x1, z1, col, w) => { const d = Math.hypot(x1 - x0, z1 - z0), m = mesh(CG.box, MB(col), s, (x0 + x1) / 2, 0.012, (z0 + z1) / 2); m.scale.set(d, 0.01, w || 0.25); m.rotation.y = -Math.atan2(z1 - z0, x1 - x0); m.castShadow = false; return m; };
    for (const x of [-60, -30, 0, 30, 60]) line(x, -14, x, -70, 0xf2c230, 0.22); line(-120, -72, 120, -72, 0xf2c230, 0.25); line(-120, -96, 120, -96, 0xf2c230, 0.25);
    const rw = new THREE.Mesh(new THREE.PlaneGeometry(4000, 46), stdMat({color:0x3a3d42, roughness:0.85})); rw.rotation.x = -Math.PI / 2; rw.position.set(0, 0.0, -170); rw.receiveShadow = true; s.add(rw);
    for (let x = -1500; x < 1500; x += 36) line(x, -170, x + 18, -170, 0xf4f4f4, 0.9);
    for (const z of [-148, -192]) line(-1500, z, 1500, z, 0xf4f4f4, 0.5);
    for (let x = -600; x < 600; x += 30) for (const z of [-147, -193]) glowS('rgba(255,240,200,.9)', 0.8, s, x, 0.3, z);
    const grT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#8a9a5a'; g.fillRect(0, 0, w, h); noiseOverlay(g, w, h, 0.12, 3); }); grT.repeat.set(120, 6);
    for (const [z, d] of [[-125, 46], [-250, 110]]) { const gr = new THREE.Mesh(new THREE.PlaneGeometry(4000, d), stdMat({map:grT, roughness:1})); gr.rotation.x = -Math.PI / 2; gr.position.set(0, 0.005, z); s.add(gr); }
    { const t = new THREE.Group(); t.position.set(140, 0, -110); s.add(t); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 18, 0).scale.set(2.2, 36, 2.2); mesh(CG.cyl, stdMat({color:0x6a8aa8, roughness:0.1, metalness:0.4}), t, 0, 38, 0).scale.set(4.4, 4, 4.4); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 40.4, 0).scale.set(5, 0.8, 5); mesh(CG.cyl, MT(0xe8e4dc), t, 0, 36, 0).scale.set(4.8, 0.6, 4.8); }
    for (const [x, z] of [[-260, -112], [-200, -112], [260, -114]]) { const hg = new THREE.Group(); hg.position.set(x, 0, z); s.add(hg); mesh(CG.box, MT(0xd8dce0, {roughness:0.6, metalness:0.2}), hg, 0, 9, 0).scale.set(50, 18, 36); const r = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 50, 24, 1, false, 0, Math.PI), MT(0xc8ccd2, {roughness:0.5, metalness:0.3})); r.rotation.z = Math.PI / 2; r.position.y = 18; hg.add(r); }
    range(s, [[-1600, 0], [-1100, 60], [-800, 150], [-640, 230], [-560, 262], [-200, 268], [-140, 262], [-90, 300], [-40, 340], [10, 280], [200, 200], [500, 240], [800, 140], [1300, 60], [1700, 0]], -1600, 1700, -1250, 300, {lo:0x5a6a4a, mid:0x7a8296, hi:0x98a2b8, cliff:0.15, back:0.6});
    clouds(s, [[-400, 280, -1230, 260, 30, 0.85], [-250, 285, -1220, 200, 26, 0.85]], 0xffffff, 0xe0e6ee);
    // planes: one at the gate with its jet bridge, one taxiing out, the one that takes off
    const parked = airliner(0x00a651, 'WORLD AIR'); parked.position.set(-34, 3.6, -50); parked.rotation.y = -Math.PI / 2; s.add(parked); st.parked = parked; parked.updateMatrixWorld(true);
    const fly = airliner(0xd6001c, 'WORLD AIR'); fly.position.set(-240, 3.6, -170); s.add(fly); st.fly = fly;
    const other = airliner(0x1d63c8, 'WORLD AIR'); other.position.set(150, 3.6, -84); other.rotation.y = Math.PI; s.add(other); st.other = other;
    { const door = parked.localToWorld(V(9.5, 0.6, -2.05)); const bm = MT(0xc8ccd2, {roughness:0.4, metalness:0.4}), gm = stdMat({color:0x6a8aa8, roughness:0.15, metalness:0.4});
      const a = V(-28, 4.3, -13.5), b = V(door.x + 1.8, 4.3, door.z), d = b.distanceTo(a), ry = -Math.atan2(b.z - a.z, b.x - a.x);
      const tube = mesh(CG.box, bm, s, (a.x + b.x) / 2, 4.3, (a.z + b.z) / 2); tube.scale.set(d, 2.8, 2.6); tube.rotation.y = ry;
      const win = mesh(CG.box, gm, s, (a.x + b.x) / 2, 4.6, (a.z + b.z) / 2); win.scale.set(d * 0.96, 1.0, 2.64); win.rotation.y = ry; mesh(CG.box, bm, s, b.x - 0.6, 4.3, b.z).scale.set(2.4, 3.0, 3.0);
      mesh(CG.cyl, MT(0x5a5e64, {metalness:0.6, roughness:0.4}), s, b.x - 2, 1.4, b.z).scale.set(0.25, 2.8, 0.25); for (const sx of [-0.6, 0.6]) { const w = mesh(CG.cyl, MT(0x111111), s, b.x - 2, 0.35, b.z + sx); w.scale.set(0.35, 0.3, 0.35); w.rotation.x = Math.PI / 2; } }
    { const tug = new THREE.Group(); tug.position.set(-20, 0, -42); s.add(tug); mesh(CG.box, MT(0xf2c230, {roughness:0.5}), tug, 0, 0.8, 0).scale.set(3, 1.2, 1.8); mesh(CG.box, stdMat({color:0x3a5a7a, roughness:0.1, metalness:0.4}), tug, -0.6, 1.7, 0).scale.set(1.2, 0.8, 1.6);
      for (let i = 0; i < 3; i++) { mesh(CG.box, MT(0x7a8088, {roughness:0.5, metalness:0.3}), tug, 3.4 + i * 2.6, 0.9, 0).scale.set(2.2, 0.9, 1.4); for (let k = 0; k < 3; k++) mesh(CG.box, MT([0x1d1d22, 0xa0202a, 0x2a4a7a][(i + k) % 3], {roughness:0.6}), tug, 3.0 + i * 2.6 + k * 0.6, 1.55, (k - 1) * 0.3).scale.set(0.5, 0.4, 0.35); }
      for (const z of [-1, 1]) for (const x of [-1, 1]) { const w = mesh(CG.cyl, MT(0x111111), tug, x, 0.35, z * 0.9); w.scale.set(0.35, 0.3, 0.35); w.rotation.x = Math.PI / 2; } }
    for (const [x, z] of [[-26, -36], [-29, -36], [-40, -36], [-43, -36]]) mesh(CG.cone, MT(0xff6a1a, {roughness:0.6}), s, x, 0.35, z).scale.set(0.22, 0.7, 0.22);
    // the terminal: stone floor, roof arches with skylights, the glass front, tree columns, shops, the gate
    const tiles = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8dadd'; g.fillRect(0, 0, w, h); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#cfd2d6' : '#dcdfe2'; g.fillRect(x * 128, y * 128, 128, 128); for (let i = 0; i < 18; i++) { g.strokeStyle = `rgba(120,120,130,${Math.random() * 0.12})`; g.beginPath(); g.moveTo(x * 128 + Math.random() * 128, y * 128); g.bezierCurveTo(x * 128 + Math.random() * 128, y * 128 + 40, x * 128 + Math.random() * 128, y * 128 + 90, x * 128 + Math.random() * 128, y * 128 + 128); g.stroke(); } }
      g.strokeStyle = 'rgba(0,0,0,.1)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke(); } }); tiles.repeat.set(11, 6.5);
    const floorM = stdMat({map:tiles, roughness:0.16, metalness:0.05}); const floor = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), floorM); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.01, 0); floor.receiveShadow = true; s.add(floor);
    { const band = new THREE.Mesh(new THREE.PlaneGeometry(44, 1.2), stdMat({color:0x2a3440, roughness:0.3})); band.rotation.x = -Math.PI / 2; band.position.set(0, 0.015, -4.6); s.add(band); }
    const ceilT = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d9c3a0'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = 'rgba(80,50,20,.35)'; g.fillRect(x, 0, 2, h); } }); ceilT.repeat.set(30, 1);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), stdMat({map:ceilT, roughness:0.8})); ceil.rotation.x = Math.PI / 2; ceil.position.y = 12.5; s.add(ceil);
    const trussM = MT(0xeef0f2, {roughness:0.4, metalness:0.5});
    for (let x = -21; x <= 21; x += 6) { s.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(x, 9.2, -13), V(x, 13.6, 0), V(x, 9.2, 13)), 24, 0.18, 8, false), trussM));
      const sk = mesh(CG.box, new THREE.MeshBasicMaterial({color:lin(0xeaf4ff)}), s, x + 3, 12.45, 0); sk.scale.set(1.2, 0.04, 24); sk.castShadow = false; }
    const frame = MT(0x3c434c, {roughness:0.35, metalness:0.7}), glassF = stdMat({color:0xbcd6e6, transparent:true, opacity:0.1, roughness:0.04, metalness:0.3, depthWrite:false});
    mesh(CG.box, glassF, s, 0, 6.25, -13).scale.set(44, 12.5, 0.05);
    for (let x = -22; x <= 22; x += 2.75) mesh(CG.box, frame, s, x, 6.25, -13).scale.set(0.07, 12.5, 0.12);
    for (const y of [0.15, 4.2, 8.4, 12.4]) mesh(CG.box, frame, s, 0, y, -13).scale.set(44, 0.08, 0.14);
    const backT = plaster('#ecebe6'); backT.repeat.set(6, 2); mesh(CG.box, stdMat({map:backT, roughness:0.9}), s, 0, 6.25, 13).scale.set(44, 12.5, 0.3);
    for (const x of [-22, 22]) mesh(CG.box, stdMat({map:backT, roughness:0.9}), s, x, 6.25, 0).scale.set(0.3, 12.5, 26);
    for (const x of [-12, 12]) for (const z of [-5.5, 5.5]) { const c = new THREE.Group(); c.position.set(x, 0, z); s.add(c); mesh(CG.cyl, MT(0xf4f4f2, {roughness:0.4}), c, 0, 3.5, 0).scale.set(0.42, 7, 0.42);
      for (let k = 0; k < 4; k++) { const a = k / 4 * 6.283 + 0.78, br = mesh(CG.cyl, trussM, c, Math.cos(a) * 1.0, 8.6, Math.sin(a) * 1.0); br.scale.set(0.14, 3.6, 0.14); br.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55); }
      mesh(CG.box, stdMat({color:0x0d1622, emissive:0x2a6ab0, emissiveIntensity:0.5}), c, 0, 2.6, -0.44).scale.set(0.7, 1.2, 0.05); }
    [['CAFÉ', '#6a3a1e', -16], ['DUTY FREE', '#1d2a44', -6], ['BOOKS', '#2a5a3a', 6], ['CURIO · ART', '#8a3a1a', 16]].forEach(([nm, col, x]) => { const g = new THREE.Group(); g.position.set(x, 0, 12.7); s.add(g);
      mesh(CG.box, stdMat({color:0xffe6c0, emissive:0xffc080, emissiveIntensity:0.55}), g, 0, 2, 0.1).scale.set(7.4, 4, 0.1);
      for (let i = 0; i < 4; i++) mesh(CG.box, MT([0xc8402a, 0x1d63c8, 0xf2b632, 0x2a7a4a][i], {roughness:0.6}), g, -2.6 + i * 1.7, 1.2, -0.5).scale.set(1.2, 1.4, 0.6);
      mesh(CG.box, glassF, g, 0, 2, -0.9).scale.set(7.4, 4, 0.04); for (const sx of [-3.7, 3.7]) mesh(CG.box, frame, g, sx, 2.2, -0.9).scale.set(0.12, 4.4, 0.16);
      const sg = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 0.8), new THREE.MeshBasicMaterial({map:canvasTex(460, 80, (c, w, h) => { c.fillStyle = col; c.fillRect(0, 0, w, h); c.fillStyle = '#fff3dc'; c.font = '700 46px Oswald, Arial Narrow, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(nm, w / 2, h / 2 + 2); })}));
      sg.position.set(0, 4.7, -0.95); sg.rotation.y = Math.PI; g.add(sg); });
    { const gd = new THREE.Group(); gd.position.set(9, 0, -9.6); s.add(gd); mesh(CG.box, MT(0xf2f2f2, {roughness:0.3}), gd, 0, 0.55, 0).scale.set(3.2, 1.1, 0.8); mesh(CG.box, MT(0x1d63c8, {roughness:0.4}), gd, 0, 0.35, 0.41).scale.set(3.2, 0.5, 0.02);
      const gs = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), new THREE.MeshBasicMaterial({map:canvasTex(440, 180, (c, w, h) => { c.fillStyle = '#0b1220'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffcc33'; c.font = '800 70px Oswald, sans-serif'; c.fillText('A1', 20, 75); c.fillStyle = '#fff'; c.font = '700 40px Inter, sans-serif'; c.fillText('WA801 · RIO', 140, 72); c.fillStyle = '#8fd0ff'; c.font = '600 30px Inter, sans-serif'; c.fillText('09:55', 140, 135); })}));
      gs.position.set(0, 2.6, 0.45); gd.add(gs); mesh(CG.cyl, frame, gd, 0, 1.6, 0.42).scale.set(0.05, 1.6, 0.05); }
    const seatM = MT(0x22262c, {roughness:0.5}), chrome = MT(0xb8bec6, {roughness:0.25, metalness:0.8}); st.seats = [];
    for (const [x0, z0] of [[-19.5, -5.8], [-19.5, -3.2], [13.5, -5.8], [13.5, -3.2]]) { mesh(CG.box, chrome, s, x0 + 2.8, 0.2, z0).scale.set(5.8, 0.06, 0.1); for (let i = 0; i < 9; i++) { const x = x0 + i * 0.66; mesh(CG.box, seatM, s, x, 0.45, z0).scale.set(0.58, 0.08, 0.52); const bk = mesh(CG.box, seatM, s, x, 0.78, z0 + 0.25); bk.scale.set(0.58, 0.6, 0.07); bk.rotation.x = -0.12; st.seats.push(V(x, 0, z0)); } }
    for (const [x, z] of [[-18, -11.4], [18.5, -11.6], [-20, 11], [20, 11], [-12, 0], [12, 0]]) { const g = VEG.pot({s:1.6, kind:'shrub', pot:0x3a3d42}); g.position.set(x, 0, z); s.add(g); VEG.rosette({into:g, n:9, len:1.5, y:1.1, up:true, kind:'broad', color:0x3f7a3f}); }
    const bd = new THREE.Group(); bd.position.set(0, 5.4, 7); s.add(bd); mesh(CG.box, MT(0x15181e, {roughness:0.4, metalness:0.4}), bd, 0, 0, 0.12).scale.set(8.8, 4.9, 0.28);
    const bp = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 4.5), new THREE.MeshBasicMaterial({color:0xffffff})); bp.rotation.y = Math.PI; bp.position.z = -0.03; bd.add(bp); st.boardPlane = bp; st.board = bd;
    mesh(CG.cyl, frame, bd, 0, -3.8, 0.12).scale.set(0.22, 3.4, 0.22); mesh(CG.box, frame, bd, 0, -5.4, 0.12).scale.set(1.4, 0.1, 1.4);
    const sg = new THREE.Mesh(new THREE.PlaneGeometry(5, 0.7), new THREE.MeshBasicMaterial({map:textTex(['✈  GATES A1 – A9  →'], {w:512, h:72, bg:'#ffcc33', color:'#111', size:44})})); sg.position.set(-12, 7.2, 5.8); sg.rotation.y = Math.PI; s.add(sg);
    // travellers from the game's own cast: walking with their bags, sitting at the gate, watching the planes
    st.trav = []; st.npcs = [];
    [['geek', false, -11.9, 1, 1.15], ['lawyer', true, -12.3, -1, 1.25], ['engineer', false, 2.6, -1, 1.2], ['business', true, 4.2, 1, 1.3], ['student', false, 3.4, -1, 1.1], ['teacher', true, -11.6, 1, 1.05], ['artist', false, 2.0, 1, 1.0], ['rocker', true, -12.0, -1, 1.15]].forEach(([k, f, z, d, v], i) => {
      try { const w = npcWalker(s, k, f, -20 + i * 5.3, 0, z, d, v); w.bag = suitcase(s, [0x1d1d22, 0xa0202a, 0x2a4a7a, 0x3a3a3a, 0xc89a3a][i % 5]); st.trav.push(w); } catch (e) {} });
    [['retiree', true, 2], ['geek', true, 5], ['lawyer', false, 11], ['uni', false, 21], ['student', true, 24], ['engineer', false, 30]].forEach(([k, f, si]) => { try { const p = st.seats[si]; const base = ['geek', 'engineer', 'lawyer'].includes(k) ? 'business' : k; const c = makeChar(Object.assign(outfit(base, f), {npc:'npc_' + k})); c.keepLod = true; s.add(c.root); c.root.position.set(p.x, -0.38, p.z - 0.05); c.root.rotation.y = Math.PI;
      c.pose = {hip:[-1.5, -1.45], knee:[1.5, 1.45], sh:[-0.3, -0.9], el:[-0.5, -1.4], shz:[0.1, -0.1], headX:0.25}; st.npcs.push(c); } catch (e) {} });
    [['skater', false, -6.5, -11.9], ['grandparent', true, -5.6, -12.0]].forEach(([k, f, x, z]) => { try { const c = makeChar(Object.assign(outfit(k === 'grandparent' ? 'grandma' : k, f), {npc:'npc_' + k})); c.keepLod = true; s.add(c.root); c.root.position.set(x, 0, z); c.root.rotation.y = Math.PI; c.stand = true; st.npcs.push(c); } catch (e) {} });
    st.upd.push((dt) => { st.trav.forEach(o => { const p = o.c.root.position; p.x += o.dir * o.v * dt; if (p.x > 21) p.x = -21; if (p.x < -21) p.x = 21; animChar(o.c, dt, o.v, 'walk'); o.bag.position.set(p.x - o.dir * 0.5, 0, p.z + 0.25); o.bag.rotation.z = o.dir * 0.35; });
      st.npcs.forEach(c => animChar(c, dt, 0, c.stand ? 'idle' : 'pose')); });
    st.cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 5000);
    try { const rt = new THREE.WebGLCubeRenderTarget(256, {format:THREE.RGBFormat, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter}); const cc = new THREE.CubeCamera(0.5, 3000, rt); cc.position.set(0, 2.5, -3); s.add(cc); st.cube = {cc, rt, mats:[floorM]}; } catch (e) {}
    return st;
  }

  // ================================================================ the film
  const TXT = (k) => { const v = T('opening.' + k); return typeof v === 'string' && v !== 'opening.' + k ? v : ''; };
  const TOAST = {rio:'Saúde!', amazon:'Tim-tim!', houston:'Cheers!', barcelona:'Bsaha! Salut!', paris:'À la vôtre !', ba:'¡Salud!', delhi:'जय हो! Jai ho!', china:'干杯! Gānbēi!', geneva:'Santé, Prost, Salute!'};
  const FLIGHTS = [['07:40', 'WA212', 'houston', 'A3'], ['08:05', 'WA330', 'barcelona', 'A5'], ['08:20', 'WA118', 'paris', 'A6'], ['08:35', 'WA471', 'delhi', 'A2'], ['08:50', 'WA590', 'china', 'A8'],
    ['09:10', 'WA264', 'geneva', 'A7'], ['09:25', 'WA905', 'ba', 'A4'], ['09:40', 'WA802', 'amazon', 'A9'], ['09:55', 'WA801', 'rio', 'A1']];
  function seatPose(c) { if (c.pose) return c.pose; const j = (ORDER.indexOf(c.id) * 0.37) % 1; return (c.pose = {hip:[-1.5, -1.5], knee:[1.55 + j * 0.1, 1.5], sh:[-0.5 - j * 0.15, -0.45], el:[-1.2 - j * 0.15, -1.25], shz:[0.12, -0.12], lean:0.06, headX:0, headY:0, by:0, twist:0}); }
  const _p = V(0, 0, 0), _q = new THREE.Quaternion(), _s = V(1, 1, 1);
  function upright(g) {   // a held glass stays upright and life-size whatever the hand bone does
    const par = g.parent; if (!par) return; par.updateWorldMatrix(true, false); par.matrixWorld.decompose(_p, _q, _s); const want = _p.clone();
    g.quaternion.copy(_q).invert(); g.scale.set(1 / _s.x, 1 / _s.y, 1 / _s.z); g.position.copy(par.worldToLocal(want)); }
  function headOf(c, out) { if (c.headAnchor) { c.headAnchor.getWorldPosition(out); return out; } return out.copy(c.root.position).add(V(0, 1.2, 0)); }
  function lerpAngleO(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }
  function play(onDone) {
    const K = CINE._k, was = K.hideHud(); E.state = 'cine';
    K.mountUI(`<div style="position:absolute;inset:0;background:radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.42) 100%)"></div>
      <div id="opFade" style="position:absolute;inset:0;background:#000;opacity:1;transition:opacity .4s"></div>
      <div style="position:absolute;left:0;right:0;top:0;height:8.5vh;background:#000"></div><div style="position:absolute;left:0;right:0;bottom:0;height:8.5vh;background:#000"></div>
      <div id="opTitle" style="position:absolute;left:0;right:0;top:22%;text-align:center;opacity:0;transition:opacity 1.2s;text-shadow:0 2px 22px rgba(0,0,0,.6)"><div id="opTitleA" style="font:700 clamp(32px,6.6vw,80px)/1 Oswald,'Arial Narrow',sans-serif;letter-spacing:.14em"></div>
        <div style="width:min(40vw,380px);height:3px;margin:14px auto 10px;background:linear-gradient(90deg,transparent,#ffb24a,transparent)"></div><div id="opTitleB" style="font:600 clamp(13px,1.8vw,19px) Inter,sans-serif;letter-spacing:.28em;opacity:.92"></div></div>
      <div id="opWho" style="position:absolute;left:24px;top:calc(8.5vh + 18px);opacity:0;transform:translateX(-20px);transition:opacity .45s,transform .45s"><div id="opWhoA" style="display:inline-block;background:#00a651;padding:5px 14px 6px;font:700 clamp(16px,2.2vw,24px) Oswald,sans-serif;letter-spacing:.05em;box-shadow:0 4px 16px rgba(0,0,0,.35)"></div><br>
        <div id="opWhoB" style="margin-top:4px;display:inline-block;background:rgba(10,14,24,.78);padding:3px 12px;font:600 clamp(12px,1.4vw,15px) Inter,sans-serif"></div></div>
      <div style="position:absolute;left:0;right:0;bottom:calc(8.5vh + 14px);display:flex;justify-content:center"><div id="opLine" style="display:none;background:rgba(10,14,24,.8);max-width:min(80vw,880px);padding:10px 18px;border-radius:6px;font:600 clamp(14px,2vw,20px)/1.42 Inter,sans-serif;text-align:center;box-shadow:0 6px 24px rgba(0,0,0,.3)"></div></div>
      <div id="opPhoto" style="position:absolute;left:50%;top:46%;width:min(46vw,560px);padding:12px 12px 46px;background:#fbfaf6;box-shadow:0 18px 50px rgba(0,0,0,.55);transform:translate(-50%,-50%) rotate(-4deg) scale(.6);opacity:0;transition:opacity .5s,transform .7s cubic-bezier(.2,.9,.25,1.2);color:#222">
        <img id="opPhotoImg" style="width:100%;display:block;aspect-ratio:16/9;object-fit:cover;background:#ccc"><div id="opPhotoCap" style="position:absolute;left:0;right:0;bottom:10px;text-align:center;font:600 22px 'Segoe Print','Comic Sans MS',cursive"></div></div>
      <div id="opFlash" style="position:absolute;inset:0;background:#fff;opacity:0;transition:opacity .5s"></div>${K.skipHint()}`);
    const urls = ORDER.map(id => { const P = PHASES.find(p => p.id === id); return P && P.hero.glb; }).filter(Boolean);
    op = {t:0, ready:false, beats:null, k:-1, bt:0, cam:null, scene:null, seen:{}};
    let waiting = urls.length; const go = () => { if (!op || op.ready) return; try { start(); } catch (e) { console.error(e); K.end(); } };
    urls.forEach(u => glbTemplate(u, () => { if (--waiting <= 0) setTimeout(go, 60); })); setTimeout(go, 12000);   // the nine models first (a black screen meanwhile), never more than 12 s
    if (!urls.length) setTimeout(go, 60);
    const tmp = V(0, 0, 0), tmp2 = V(0, 0, 0), look = V(0, 0, 0);
    function start() {
      const A = op.A = buildTerrace(), B = op.B = buildAirport(); op.ready = true; op.scene = A.scene; op.cam = A.cam;
      Object.values(A.chars).forEach(c => { seatPose(c);
        try { const T2 = giveTools(c); Object.keys(T2).forEach(n => T2[n].visible = false); const dc = A.drinkCol[c.id]; const g = dc[1] === 'w' ? wineGlass(dc[0]) : tumbler(dc[0]); g.visible = false; c.handR.add(g); T2.glass = g; c.hGlass = g; if (c.glb) glbAdoptTools(c); } catch (e) { console.warn(e); } });
      if (B.cube) { try { B.cube.cc.update(renderer, B.scene); B.cube.mats.forEach(m => { m.envMap = B.cube.rt.texture; m.envMapIntensity = 0.55; m.needsUpdate = true; }); } catch (e) {} }
      // the beats, from the script: [who, text, flags]
      const S = T('opening.script'), L = [{kind:'est', d:7.5}]; let place = 'terrace', capN = 0;
      (Array.isArray(S) ? S : []).forEach(row => { const [who, text, fl] = row, last = L[L.length - 1];
        if (who === '@toast') L.push({kind:'toast', d:ORDER.length * 0.62 + 2.0});
        else if (who === '@selfie') L.push({kind:'selfie', d:5.4});
        else if (who === '@airport') { place = 'airport'; L.push({kind:'cut', d:1.0}); }
        else if (who === '@leave') L.push({kind:'leave', d:5.0});
        else if (who === '@plane') L.push({kind:'plane', d:3.6});
        else if (who === '-') { if (place === 'airport') { if (last.kind === 'plane') { last.text = text; last.d = Math.max(last.d, 7.2); } else L.push({kind:'board', text}); } else L.push({kind:capN++ === 0 ? 'est2' : 'wide', text}); }
        else if (who === 'all') L.push({kind:'toastAll', text, x:{all:true}});
        else L.push({kind:place === 'airport' ? (last.kind === 'leave' || last.kind === 'farewell' ? 'farewell' : 'group') : 'cu', who, text, laugh:fl === 'laugh'}); });
      L.push({kind:'black', d:2.4});
      L.forEach(b => { if (!b.d) b.d = b.text ? 1.25 + b.text.length * (/[　-鿿]/.test(b.text) ? 0.12 : 0.036) : 3; if (b.laugh) b.d += 0.6; });   // reading time (Chinese: per character); a joke leaves room for the laugh
      op.total = L.reduce((a, b) => a + b.d, 0); op.beats = L; op.k = -1;
      M.play('news', 0.26); try { SFX.pack('amb_rio_beach'); SFX.pack('amb_geneva_hall'); SFX.ambOverride = {name:'amb_rio_beach', v:0.32}; } catch (e) {}
      setTimeout(() => { try { if (typeof VXG !== 'undefined' && !VXG.ready) VXG.load(() => {}); } catch (e) {} }, 1500);   // the vehicle models load meanwhile, so Rio starts at once after the film
    }
    const showTitle = (a, b) => { $('opTitleA').textContent = a || ''; $('opTitleB').textContent = b || ''; $('opTitle').style.opacity = a ? 1 : 0; };
    const showWho = (id) => { const w = $('opWho'); if (!id) { w.style.opacity = 0; w.style.transform = 'translateX(-20px)'; return; } $('opWhoA').textContent = T(id + '.hero'); $('opWhoB').textContent = TXT('from_' + id) || T(id + '.city'); w.style.opacity = 1; w.style.transform = 'none'; };
    const enter = (b) => {
      const el = $('opLine'); if (b.text && b.kind !== 'toast') { el.style.display = ''; el.textContent = ''; el.style.borderLeft = b.who ? '6px solid #00a651' : 'none'; el.style.fontStyle = b.who || (b.x && b.x.all) ? 'normal' : 'italic'; } else el.style.display = 'none';
      showTitle(b.kind === 'est' ? TXT('place') : '', b.kind === 'est' ? TXT('placeSub') : '');
      const first = b.who && !op.seen[b.who]; if (b.who) op.seen[b.who] = true; const keep = b.kind === 'cu' && (first || op.whoUp === b.who) ? b.who : null; showWho(keep); op.whoUp = keep;
      if (!(b.kind === 'cu' && op.cuWho === b.who)) { op.cuT = 0; op.cuSide = (op.cuSide || 1) * -1; } op.cuWho = b.kind === 'cu' ? b.who : null;
      if (b.kind === 'cut') $('opFade').style.opacity = 1;
      if (['board', 'cut', 'est', 'est2', 'wide', 'plane', 'toast', 'selfie', 'leave'].includes(b.kind)) op.shotT = 0;
      if (b.kind === 'board' && op.scene !== op.B.scene) { op.scene = op.B.scene; op.cam = op.B.cam; standAt(); $('opFade').style.opacity = 0; try { SFX.ambOverride = {name:'amb_geneva_hall', v:0.42}; } catch (e) {} }
      if (b.kind === 'toast') Object.values(op.A.chars).forEach(c => { c.toastAt = 0.35 + ORDER.indexOf(c.id) * 0.55; c.said = false; });
      if (b.kind === 'black') { $('opFade').style.opacity = 1; showTitle(''); }
      if (b.laugh) op.laughAt = b.d - 1.25;
      { const sc = b.who && op.A.chars[b.who]; if (sc) { sc.sayText = b.text; sc.sayDur = b.d - (b.laugh ? 1.3 : 0.45); } if (b.kind === 'toastAll') Object.values(op.A.chars).forEach(c => { c.sayText = b.text; c.sayDur = 1.6; }); }   // the mouth follows the words of the line
      sfx(b.who ? 700 : 520, 0.05, 'sine', 0.025);
    };
    function standAt() {   // at the airport: a loose huddle by the glass front, backpacks on
      const C = op.A.chars; ORDER.forEach((id, i) => { const c = C[id]; if (!c) return; op.B.scene.add(c.root); c.pose = null; if (c.tools) Object.values(c.tools).forEach(t => t.visible = false);
        const a = -1.25 + i / (ORDER.length - 1) * 2.5, jit = [0.1, -0.15, 0.05, -0.1, 0.12, -0.05, 0.08, -0.12, 0][i]; c.home = V(Math.sin(a) * 2.9 + jit, 0, -9.3 + 2.1 * (1 - Math.cos(a)) + jit); c.root.position.copy(c.home); c.root.rotation.y = Math.atan2(-c.home.x, -6.0 - c.home.z); c.walkTo = null; c.root.visible = true; }); }
    const camSet = (p, a, f) => { const cam = op.cam; cam.position.copy(p); cam.lookAt(a); if (Math.abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } };
    const shake = (t, k) => tmp2.set(Math.sin(t * 1.3) * 0.6 + Math.sin(t * 2.9) * 0.25, Math.sin(t * 1.7 + 1) * 0.5, Math.sin(t * 1.1 + 2) * 0.5).multiplyScalar(k);
    K.begin({
      skipTo() { K.end(); },
      cleanup() { K.restoreHud(was); try { SFX.ambOverride = null; } catch (e) {} if (op) { [op.A, op.B].forEach(st => st && st.scene && st.scene.traverse(o => { if (o.isMesh && o.geometry && !Object.values(CG).includes(o.geometry)) o.geometry.dispose(); }));
        if (op.B && op.B.cube) try { op.B.cube.rt.dispose(); } catch (e) {} if (op.A) Object.values(op.A.chars).forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); }); } op = null; },
      done() { onDone && onDone(); },
      update(dt) {
        this.t += dt; if (!op || !op.ready || !op.beats) return; const t = (op.t += dt); op.shotT = (op.shotT || 0) + dt; op.cuT = (op.cuT || 0) + dt;
        if (op.k < 0 || op.bt >= op.beats[op.k].d) { if (op.k + 1 >= op.beats.length) return K.end(); op.k++; op.bt = 0; enter(op.beats[op.k]); }
        const b = op.beats[op.k], u = clampc(op.bt / b.d, 0, 1); op.bt += dt;
        if (op.k === 0) $('opFade').style.opacity = Math.max(0, 1 - Math.max(0, t - 0.3) / 1.8).toFixed(3);
        else if (b.kind !== 'cut' && b.kind !== 'black' && $('opFade').style.opacity !== '0') $('opFade').style.opacity = 0;
        if (b.text && b.kind !== 'toast') { const el = $('opLine'), sh = Math.min(b.text.length, Math.floor(op.bt * 46)), who = b.who ? T(b.who + '.hero') + ': ' : (b.x && b.x.all ? TXT('all') + ': ' : ''); const full = who + b.text.slice(0, sh); if (el.textContent !== full) el.textContent = full; }
        const talking = b.who && op.bt < b.d - (b.laugh ? 1.3 : 0.45);
        (op.A.upd || []).forEach(f => f(dt, t)); (op.B.upd || []).forEach(f => f(dt, t));
        const C = op.A.chars, list = Object.values(C), terrace = op.scene === op.A.scene, spk = b.who ? C[b.who] : null;
        const laughing = b.laugh && op.bt > op.laughAt && op.bt < op.laughAt + 1.5, lq = laughing ? Math.sin((op.bt - op.laughAt) / 1.5 * Math.PI) : 0;
        if (terrace) list.forEach(c => { const P = seatPose(c), me = c === spk, k = Math.min(1, dt * 5);
          P.lean = 0.06 + Math.sin(t * 0.9 + c.x0) * 0.012; P.by = 0;
          if (me && talking) { c.talkT = 0.15; const g1 = Math.abs(Math.sin(t * 2.6 + c.x0)), g2 = Math.sin(t * 1.7 + c.x0); P.sh[1] += (-0.8 - 0.35 * g1 - P.sh[1]) * k; P.el[1] += (-1.3 + 0.25 * g2 - P.el[1]) * k; P.shz[1] += (-0.22 - 0.1 * g1 - P.shz[1]) * k; P.sh[0] += (-0.55 - 0.15 * Math.abs(g2) - P.sh[0]) * k; P.headX = 0.04 * Math.sin(t * 3.1); P.twist = 0.05 * Math.sin(t * 0.8); }
          else { P.sh[1] += (-0.45 - P.sh[1]) * k; P.el[1] += (-1.25 - P.el[1]) * k; P.shz[1] += (-0.12 - P.shz[1]) * k; P.sh[0] += (-0.5 - P.sh[0]) * k; P.twist *= 0.95; P.headX *= 0.9; }
          if (laughing && !me) { P.lean -= 0.14 * lq; P.by = Math.abs(Math.sin(t * 15 + c.x0)) * 0.018 * lq; P.headX = -0.22 * lq; c.talkT = 0.12; if (c.sayText !== 'ha ha ha ha') { c.sayText = 'ha ha ha ha'; c.sayDur = 1.4; } }
          let want = 0; if (spk && !me) want = clampc(Math.atan2(spk.root.position.x - c.root.position.x, Math.abs(spk.root.position.z - c.root.position.z) + 0.6) * (c.side < 0 ? 1 : -1), -0.9, 0.9);
          if (b.kind === 'selfie') want = clampc(Math.atan2(-3.0 - c.root.position.x, 1.0) * (c.side < 0 ? 1 : -1), -0.95, 0.95) * 0.75;
          P.headY += (want - P.headY) * Math.min(1, dt * 3);
          const raise = b.kind === 'toast' ? clampc((op.bt - (c.toastAt || 0)) / 0.45, 0, 1) : b.kind === 'toastAll' ? 1 : 0; c.raise = (c.raise || 0) + (raise - (c.raise || 0)) * Math.min(1, dt * 6);
          if (c.raise > 0.01) { const r = ease(c.raise), clink = b.kind === 'toastAll' ? Math.sin(op.bt * 6) * 0.06 : 0; P.sh[1] += (-1.6 + clink - P.sh[1]) * r; P.el[1] += (-0.55 - P.el[1]) * r; P.shz[1] += (-0.05 - P.shz[1]) * r; }
          const showG = c.raise > 0.3; if (c.hGlass && c.hGlass.visible !== showG) { c.hGlass.visible = showG; const tg = op.A.glasses[c.id]; if (tg) tg.visible = !showG; }
          if (b.kind === 'toast' && c.toastAt && op.bt > c.toastAt + 0.1 && !c.said) { c.said = true; c.talkT = 0.8; c.sayText = TOAST[c.id]; c.sayDur = 0.8; if (c.id === ORDER[ORDER.length - 1]) { sfx(2400, 0.06, 'sine', 0.05); setTimeout(() => sfx(2900, 0.06, 'sine', 0.05), 90); setTimeout(() => sfx(2650, 0.05, 'sine', 0.04), 170); } }
          if (b.kind === 'toastAll') c.talkT = op.bt < 1.6 ? 0.2 : 0;
          // the selfie: Thiago holds the phone up at arm's length, everyone leans towards it
          const nx = op.beats[op.k + 1], sf = b.kind === 'selfie' || (b.kind === 'cu' && c.id === 'rio' && nx && nx.kind === 'selfie' && op.bt > b.d * 0.55);
          if (c.id === 'rio') { const ph = c.tools && c.tools.phone; c.sf = (c.sf || 0) + ((sf ? 1 : 0) - (c.sf || 0)) * Math.min(1, dt * 5); if (c.sf > 0.02) { const r = ease(c.sf); P.sh[1] += (-2.35 - P.sh[1]) * r; P.el[1] += (-0.25 - P.el[1]) * r; P.shz[1] += (0.35 - P.shz[1]) * r; }
            if (ph) { const on = c.sf > 0.4; if (ph.visible !== on) { ph.visible = on; const S2 = CINE.SELFIE.phone; ph.rotation.set(S2[0], S2[1], S2[2]); } } }
          else if (b.kind === 'selfie') { P.lean += 0.06; P.twist = clampc((-2.6 - c.root.position.x) * 0.03, -0.18, 0.18) * (c.side < 0 ? 1 : -1); }
          animChar(c, dt, 0, 'pose'); if (c.hGlass && c.hGlass.visible) upright(c.hGlass); });
        else list.forEach(c => { const me = c === spk;
          if (c.walkTo) { tmp.copy(c.walkTo).sub(c.root.position); tmp.y = 0; const d = tmp.length(); if (d > 0.2) { c.root.position.addScaledVector(tmp.normalize(), Math.min(d, dt * 1.35)); c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.atan2(tmp.x, tmp.z), 1 - Math.exp(-dt * 6)); animChar(c, dt, 1.35, 'walk'); }
            else if (c.id === 'rio') { c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.PI, 1 - Math.exp(-dt * 4)); animChar(c, dt, 0, 'idle'); } else c.root.visible = false; return; }
          if (me && talking) c.talkT = 0.15; if (laughing && !me) { c.talkT = 0.1; if (c.sayText !== 'ha ha ha ha') { c.sayText = 'ha ha ha ha'; c.sayDur = 1.4; } }
          if (spk && !me && c.home) c.root.rotation.y = lerpAngleO(c.root.rotation.y, Math.atan2(spk.root.position.x - c.root.position.x, spk.root.position.z - c.root.position.z), 1 - Math.exp(-dt * 2));
          animChar(c, dt, 0, b.kind === 'leave' && op.bt < 1.8 ? 'greet' : laughing && !me && lq > 0.4 ? 'cheer' : me && talking ? 'talk' : 'idle'); });
        if (b.kind === 'toast') { const el = $('opLine'); const said = ORDER.filter(id => C[id] && C[id].said).map(id => TOAST[id]); el.style.display = said.length ? '' : 'none'; el.style.borderLeft = 'none'; el.style.fontStyle = 'normal'; el.textContent = said.join('  ·  '); }
        if (b.kind === 'leave') ORDER.forEach((id, i) => { const c = C[id]; if (!c || c.walkTo || id === 'rio') return; if (op.bt > 1.4 + (ORDER.length - 1 - i) * 0.36) { const left = c.home.x < 0; c.walkTo = V(left ? -16 - i : 16 + i, 0, 1 + (i % 3) * 2); } });
        if (b.kind === 'plane' && C.rio && !C.rio.walkTo) { C.rio.walkTo = V(0.5, 0, -12.2); op.B.trav.forEach(o => { if (o.c.root.position.z < -11) { o.c.root.visible = false; o.bag.visible = false; } }); }
        { const f = op.B.fly; if (b.kind === 'plane' || b.kind === 'black') { const q = clampc(op.shotT / 7.2, 0, 1); f.position.x = -240 + q * q * 420; const air = Math.max(0, f.position.x + 20); f.position.y = 3.6 + air * air * 0.0016 + air * 0.06; f.rotation.z = Math.min(0.17, air * 0.004); f.userData.gear.visible = f.position.y < 20; }
          [op.B.parked, f, op.B.other].forEach(P => { if (P.userData.beacon) P.userData.beacon.material.opacity = Math.sin(t * 6) > 0.6 ? 1 : 0.05; }); }
        // the camera
        const sp = spk ? headOf(spk, V()) : null; const hand = shake(t, 0.04);
        switch (b.kind) {
          case 'est': { const e = ease(clampc((u - 0.2) / 0.8, 0, 1)); camSet(tmp.set(-4.6 - e * 1.8, 1.7 + e * 0.9, -3.2 + e * 1.8).add(hand), look.set(150 * (1 - e) - 0.5 * e, 9 * (1 - e) + 0.9 * e, -460 * (1 - e) + 0.2 * e), 44); break; }
          case 'est2': { const e = ease(clampc(op.shotT / 9, 0, 1)); camSet(tmp.set(-22 + e * 9, 9 - e * 2.5, -40 + e * 12), look.set(-1, 2.5 - e, 6), 38); break; }
          case 'wide': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(5.9 - e * 1.4, 2.4 - e * 0.35, 3.3 - e * 0.5).add(hand), look.set(-0.6, 0.95, 0), 44); break; }
          case 'cu': { const sd = spk.side, x = spk.x0, push = ease(clampc(op.cuT / 11, 0, 1)), off = op.cuSide * 0.07; camSet(tmp.set(x + off, 1.44 - push * 0.03, -sd * (1.78 - push * 0.22)).add(hand), look.set(x + off * 0.3, sp.y - 0.1, sd * TZ), 31 - push * 4); break; }
          case 'toast': case 'toastAll': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(-5.0 + e * 0.5, 1.9 + e * 0.1, 0.6 + e * 0.2).add(hand), look.set(0.4, 1.0, 0), 44 - e * 4); break; }
          case 'selfie': { const hp = headOf(C.rio, V()); camSet(tmp.set(hp.x - 0.5, hp.y + 0.5, hp.z + 0.3), look.set(0.8, 0.98, 0.0), 62); break; }
          case 'cut': break;
          case 'board': { const e = ease(clampc(op.shotT / 8, 0, 1)); camSet(tmp.set(1.4 - e * 1.4, 1.65 + e * 0.35, 1.0 - e * 0.8).add(hand), look.set(0, 5.1, 7), 46 - e * 8); break; }
          case 'group': case 'farewell': { const h = headOf(spk || C.rio, V()); camSet(tmp.set(h.x * 0.6 + Math.sin(t * 0.25) * 0.25, 1.62, -3.6 + Math.sin(t * 0.2) * 0.2).add(hand), look.set(h.x * 0.9, h.y - 0.12, h.z), 27); break; }
          case 'leave': { const e = ease(u); camSet(tmp.set(0.4, 1.7, -1.4 + e * 0.8).add(hand), look.set(0, 1.1, -8), 50); break; }
          case 'plane': case 'black': { const f = op.B.fly.position, w = ease(clampc((f.x + 160) / 140, 0, 1)) * 0.3; look.set(-30 * (1 - w) + f.x * w, 9 * (1 - w) + f.y * w, -170); camSet(tmp.set(2.6, 1.6, -7.8).add(hand), look, 46); break; }
        }
        if (b.kind === 'board' || b.kind === 'group' || b.kind === 'farewell') { const blink = Math.floor(t * 1.6) % 2 === 0; if (op.blink !== blink || !op.B.boardPlane.material.map) { op.blink = blink; const old = op.B.boardPlane.material.map;
          op.B.boardPlane.material.map = boardTex(FLIGHTS.map(f => [f[0], f[1], (TXT('to_' + f[2]) || T(f[2] + '.city')).toUpperCase(), f[3], f[2] === 'houston' ? TXT('boarding') : TXT('onTime')]), TXT('departures'), 'CPT · ' + TXT('cpt'), 0, blink); op.B.boardPlane.material.needsUpdate = true; old && old.dispose(); } }
        if (b.kind === 'selfie') { if (op.bt > 2.0 && !op.flashed) { op.flashed = true; op.wantShot = true; sfx(1800, 0.05, 'square', 0.05); sfx(900, 0.1, 'triangle', 0.04); }
          if (op.bt > 2.3 && !op.shown && op.shot) { op.shown = true; const ph = $('opPhoto'); $('opPhotoImg').src = op.shot; $('opPhotoCap').textContent = TXT('photoCap'); ph.style.opacity = 1; ph.style.transform = 'translate(-50%,-50%) rotate(-4deg) scale(1)'; } }
        else if (op.shown && !op.hid && b.kind !== 'cu') { op.hid = true; $('opPhoto').style.opacity = 0; }
        else if (op.shown && !op.hid && op.bt > b.d - 0.4) { op.hid = true; $('opPhoto').style.opacity = 0; }
      },
      render() { if (!op || !op.ready || !op.scene) { renderer.setClearColor(0x000000, 1); renderer.clear(); return; }
        const W = innerWidth, H = innerHeight; op.cam.aspect = W / H; op.cam.updateProjectionMatrix(); renderer.setViewport(0, 0, W, H); renderer.render(op.scene, op.cam);
        if (op.wantShot) { op.wantShot = false; try { const c = renderer.domElement, w = 640, h = 360, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); const sw = c.width, sh = sw * 9 / 16; g.drawImage(c, 0, (c.height - sh) / 2, sw, sh, 0, 0, w, h);
          op.shot = cv.toDataURL('image/jpeg', 0.86); window.EOWT_SELFIE = op.shot; try { localStorage.setItem('eowt_selfie', op.shot); } catch (e) {} } catch (e) { console.error(e); }
          const fl = $('opFlash'); fl.style.transition = 'none'; fl.style.opacity = 1; setTimeout(() => { fl.style.transition = 'opacity .6s'; fl.style.opacity = 0; }, 60); } }
    });
  }
  return {play, buildTerrace, buildAirport, ORDER, SEAT, active:() => !!op, _op:() => op, photo:() => window.EOWT_SELFIE || (() => { try { return localStorage.getItem('eowt_selfie'); } catch (e) { return null; } })()};
})();
window.OPENING = OPENING;
