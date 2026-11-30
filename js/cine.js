// Cutscene toolkit (no network, no tracking): a TV-news intro for a map and a hero-to-hero scene between maps.
//  CINE.news(P, onDone)  — the map itself is the "footage": the camera flies over it while a news anchor, in a studio window, reads the context and the missions
//  CINE.call(i, onDone)  — hero of map i, in the local scenery, talks with the hero of the next map (shown in a video window); subtitles, camera cuts
// Anything can be skipped (key / click / tap). If something fails the old screens are used instead.
const CINE = (() => {
  const clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => x * x * (3 - 2 * x);
  let run = null, studio = null, pip = null;

  // ---------------- the studio window (a second, tiny scene drawn in a corner of the screen)
  function rnd(seed) { let x = seed | 0 || 1; return () => (x = (x * 1664525 + 1013904223) | 0, ((x >>> 0) % 10000) / 10000); }
  function canv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function makeNewsWall(label) {   // the news-room back wall: a night skyline window, a video wall with a globe and the city name, light strips
    const c = canv(1024, 576), g = c.getContext('2d'), R = rnd(7);
    const bg = g.createLinearGradient(0, 0, 0, 576); bg.addColorStop(0, '#0b1f40'); bg.addColorStop(1, '#050d1c'); g.fillStyle = bg; g.fillRect(0, 0, 1024, 576);
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(80,160,255,${0.03 + R() * 0.07})`; g.beginPath(); g.arc(R() * 1024, R() * 576, 8 + R() * 36, 0, 7); g.fill(); }   // soft out-of-focus lights
    // window with a night skyline
    const wx = 36, wy = 96, ww = 470, wh = 300, sky = g.createLinearGradient(0, wy, 0, wy + wh); sky.addColorStop(0, '#15305e'); sky.addColorStop(0.65, '#a65a52'); sky.addColorStop(1, '#f0a35a'); g.fillStyle = sky; g.fillRect(wx, wy, ww, wh);
    for (let L = 0; L < 2; L++) for (let x = wx; x < wx + ww;) { const bw = 22 + R() * 38, bh = (L ? 70 : 40) + R() * (L ? 130 : 90); g.fillStyle = L ? '#0a1426' : '#16284a'; g.fillRect(x, wy + wh - bh, bw - 2, bh);
      if (L) for (let yy = wy + wh - bh + 8; yy < wy + wh - 6; yy += 11) for (let xx = x + 4; xx < x + bw - 8; xx += 9) if (R() < 0.45) { g.fillStyle = R() < 0.8 ? '#ffd27a' : '#9fd0ff'; g.fillRect(xx, yy, 4, 6); } x += bw; }
    g.strokeStyle = '#1b2a44'; g.lineWidth = 8; g.strokeRect(wx, wy, ww, wh); g.lineWidth = 4; g.beginPath(); g.moveTo(wx + ww / 3, wy); g.lineTo(wx + ww / 3, wy + wh); g.moveTo(wx + 2 * ww / 3, wy); g.lineTo(wx + 2 * ww / 3, wy + wh); g.stroke();
    // video wall
    const vx = 548, vy = 96, vw = 440, vh = 300, vg = g.createLinearGradient(vx, vy, vx + vw, vy + vh); vg.addColorStop(0, '#0f4aa8'); vg.addColorStop(1, '#0a1f55'); g.fillStyle = vg; g.fillRect(vx, vy, vw, vh);
    g.save(); g.beginPath(); g.rect(vx, vy, vw, vh); g.clip(); g.strokeStyle = 'rgba(160,210,255,.30)'; g.lineWidth = 2; const cx = vx + vw * 0.7, cy = vy + vh * 0.5, rr = 140;
    g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.stroke(); for (let k = 1; k < 4; k++) { g.beginPath(); g.ellipse(cx, cy, rr * k / 4, rr, 0, 0, 7); g.stroke(); g.beginPath(); g.ellipse(cx, cy, rr, rr * k / 4, 0, 0, 7); g.stroke(); }
    g.fillStyle = 'rgba(190,230,255,.55)'; for (let k = 0; k < 120; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * rr; g.fillRect(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 3, 3); }
    g.restore();
    g.fillStyle = '#d6001c'; g.fillRect(vx + 22, vy + 22, 118, 30); g.fillStyle = '#fff'; g.font = '800 22px Oswald, Arial Narrow, sans-serif'; g.fillText('WORLD NEWS', vx + 30, vy + 45);
    g.font = '700 46px Oswald, Arial Narrow, sans-serif'; g.fillStyle = '#fff'; let lb = String(label || '').toUpperCase(); while (g.measureText(lb).width > 385 && lb.length > 4) lb = lb.slice(0, -1); lb = lb.replace(/[\s·.\-]+$/, ''); g.fillText(lb, vx + 24, vy + vh - 30);
    g.strokeStyle = '#d7e3f5'; g.lineWidth = 6; g.strokeRect(vx, vy, vw, vh);
    // light strips + floor glow line
    for (let k = 0; k < 3; k++) { const lg = g.createLinearGradient(0, 0, 1024, 0); lg.addColorStop(0, 'rgba(60,150,255,0)'); lg.addColorStop(0.5, 'rgba(90,180,255,.85)'); lg.addColorStop(1, 'rgba(60,150,255,0)'); g.fillStyle = lg; g.fillRect(0, 430 + k * 22, 1024, 4); }
    g.fillStyle = '#d6001c'; g.fillRect(0, 70, 1024, 4); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function makeDeskFront() {
    const c = canv(512, 128), g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 512, 0); gr.addColorStop(0, '#0d2a5c'); gr.addColorStop(0.5, '#1d63c8'); gr.addColorStop(1, '#0d2a5c'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#d6001c'; g.fillRect(190, 30, 132, 68); g.fillStyle = '#fff'; g.font = '800 30px Oswald, Arial Narrow, sans-serif'; g.textAlign = 'center'; g.fillText('WORLD', 256, 62); g.fillText('NEWS', 256, 92);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function buildNewsStudio(label) {
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xcfe3ff, 0x1a2540, 0.95)); const k = new THREE.DirectionalLight(0xfff1e0, 0.85); k.position.set(2.5, 4, 5); s.add(k);
    const rim = new THREE.PointLight(0x4aa0ff, 0.9, 8); rim.position.set(-2, 2.2, -0.4); s.add(rim);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 3.6), new THREE.MeshBasicMaterial({map:makeNewsWall(label)})); wall.position.set(0, 1.5, -2.2); s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshStandardMaterial({color:0x0c1424, roughness:0.22, metalness:0.55})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.5); s.add(floor);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({color:0x2a7bff, transparent:true, opacity:0.28})); glow.rotation.x = -Math.PI / 2; glow.position.set(0, 0.01, 0.55); glow.scale.set(1, 0.55, 1); s.add(glow);
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 0.75), new THREE.MeshStandardMaterial({color:0xeef2f7, roughness:0.35})); body.position.set(0, 0.45, 0.62); s.add(body);
    const front = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.55), new THREE.MeshBasicMaterial({map:makeDeskFront()})); front.position.set(0, 0.48, 1.0); s.add(front);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.82), new THREE.MeshStandardMaterial({color:0x14213a, roughness:0.15, metalness:0.5})); top.position.set(0, 0.93, 0.62); s.add(top);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.02, 0.02), new THREE.MeshBasicMaterial({color:0x6fb6ff})); edge.position.set(0, 0.965, 1.03); s.add(edge);
    const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 60);
    return {scene:s, cam, chars:[]};
  }
  function buildBackdropScene(id) {   // the next hero, standing in front of a picture of his/her own map
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xffffff, 0x8a8f99, 1.0)); const d = new THREE.DirectionalLight(0xffffff, 0.8); d.position.set(2, 4, 5); s.add(d);
    const mat = new THREE.MeshBasicMaterial({color:0x6b7a90}); const wall = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 3.375), mat); wall.position.set(0, 1.35, -2.4); s.add(wall);
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({color:0x000000, transparent:true, opacity:0.28})); sh.rotation.x = -Math.PI / 2; sh.position.set(0, 0.01, 0.15); sh.scale.set(1, 0.6, 1); s.add(sh);
    const apply = () => { const src = window.CINE_BG && CINE_BG[id]; if (!src) return; new THREE.TextureLoader().load(src, (tx) => { tx.encoding = THREE.sRGBEncoding; mat.map = tx; mat.color.set(0xffffff); mat.needsUpdate = true; }); };
    if (window.CINE_BG && CINE_BG[id]) apply(); else { const sc = document.createElement('script'); sc.src = 'js/cinebg/' + id + '.js'; sc.onload = apply; sc.onerror = () => {}; document.head.appendChild(sc); }
    return {scene:s, cam:new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 60), chars:[]};
  }
  function addActor(st, spec, x, z, rotY, scale) {
    const c = makeChar(spec); c.keepLod = true; st.scene.add(c.root); c.root.position.set(x, 0, z); c.root.rotation.y = rotY; if (scale) c.root.scale.setScalar(scale); st.chars.push(c);
    c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = true; c.lodMid = true; return c;
  }
  function frameRect() { // the studio window, in CSS pixels from the bottom-left corner of the canvas
    const w = window.innerWidth, h = window.innerHeight, ww = clampc(w * 0.34, 200, 480), hh = ww * 9 / 16, x = w - ww - 18, y = h * 0.2;
    return {x, y, w:ww, h:hh, top:h - y - hh};
  }

  // ---------------- common overlay + loop hooks
  const HUD_IDS = ['hud', 'mini', 'goal', 'timer', 'touch', 'cross', 'detBox'];
  function hideHud() { const was = {}; HUD_IDS.forEach(i => { const e = $(i); if (e) { was[i] = e.classList.contains('hidden'); e.classList.add('hidden'); } }); E.prompt.style.display = 'none'; return was; }
  function restoreHud(was) { HUD_IDS.forEach(i => { const e = $(i); if (e && was && was[i] === false && i !== 'touch') e.classList.remove('hidden'); }); }
  function mountUI(html) {
    let el = $('cineUI'); if (!el) { el = document.createElement('div'); el.id = 'cineUI'; document.body.appendChild(el); }
    el.style.cssText = 'position:fixed;inset:0;z-index:25;pointer-events:none;font-family:Inter,system-ui,sans-serif;color:#fff;overflow:hidden';
    el.innerHTML = html; el.style.display = ''; return el;
  }
  function unmountUI() { const el = $('cineUI'); if (el) { el.style.display = 'none'; el.innerHTML = ''; } }
  function skipHint() { return `<div style="position:absolute;right:18px;bottom:16px;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.45);font:600 13px system-ui,sans-serif">⏭ ${esc(T('ui.skipCine'))}</div>`; }
  function end(kind) {
    if (!run) return; const r = run; run = null;
    ['keydown', 'pointerdown'].forEach(ev => removeEventListener(ev, r.skip, true));
    if (studio) { studio.chars.forEach(c => { const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }); studio = null; }
    if (pip) { pip.chars.forEach(c => { const k = ALLCHARS.indexOf(c); if (k >= 0) ALLCHARS.splice(k, 1); }); pip = null; }
    unmountUI(); r.cleanup && r.cleanup(); r.done && r.done();
  }
  function begin(r) {
    if (run) end(); run = r; r.t = 0; E.state = 'cine';
    r.skip = (e) => { if (run === r && r.t > 0.7 && (e.type === 'pointerdown' || e.key === 'Escape' || e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E')) { e.stopPropagation && e.stopPropagation(); r.skipTo ? r.skipTo() : end(); } };
    ['keydown', 'pointerdown'].forEach(ev => addEventListener(ev, r.skip, true));
  }
  function camLook(dt, px, py, pz, tx, ty, tz, rate) { camera.position.lerp(tmpV.set(px, py, pz), 1 - Math.exp(-dt * rate)); camera.lookAt(tx, ty, tz); }

  // ---------------- 1) TV-news intro for a map
  function news(P, onDone) {
    const heroName = T(P.id + '.hero'), lead = T(P.id + '.cineLead'), lines = [];
    if (typeof lead === 'string' && lead && lead !== P.id + '.cineLead') lines.push(fmt(lead, {hero:heroName}));
    (T(P.id + '.intro') || []).forEach(s => lines.push(s));
    if (!lines.length) { onDone && onDone(); return; }
    const was = hideHud(), pl = E.player, base = pl.pos.clone(), ry = pl.c ? pl.c.root.rotation.y : 0, hue = 205;
    studio = buildNewsStudio(T(P.id + '.city'));
    const anchor = addActor(studio, Object.assign(outfit('business', true), {extras:[], style:'bob'}), -0.5, 0.05, 0, 1);
    const dur = lines.map(s => 2.6 + s.length * 0.055); const total = dur.reduce((a, b) => a + b, 0) + 1.2;
    const ui = mountUI(`<div id="cnTop" style="position:absolute;left:18px;top:16px;display:flex;gap:10px;align-items:center"><b style="background:#d6001c;padding:4px 10px;border-radius:4px;font:800 14px Oswald,sans-serif;letter-spacing:.06em">● ${esc(T('ui.live'))}</b><b style="font:700 18px Oswald,sans-serif;text-shadow:0 1px 4px #000">WORLD NEWS</b></div>
      <div id="cnWin" style="position:absolute;border:3px solid #fff;box-shadow:0 6px 24px rgba(0,0,0,.55);border-radius:6px"></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 0 26px 18px"><div style="display:inline-block;background:#1d63c8;padding:5px 14px;font:700 15px Oswald,sans-serif;letter-spacing:.05em">${esc(T(P.id + '.city'))} · ${esc(T(P.id + '.date'))}</div>
      <div id="cnLine" style="background:rgba(10,14,24,.88);max-width:min(66vw,760px);padding:12px 18px;font:600 clamp(14px,2.1vw,20px)/1.35 Inter,sans-serif;min-height:2.7em;border-left:6px solid #d6001c"></div></div>${skipHint()}`);
    const rect = () => { const r = frameRect(), w = $('cnWin'); if (w) { w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    rect();
    let idx = -1, tt = 0; const shotLen = total / 3;
    begin({cleanup() { restoreHud(was); if (pl.c) { pl.c.root.position.set(base.x, base.y, base.z); } E.cam.snap = true; }, done() { onDone && onDone(); },
      update(dt) {
        const t = (run.t += dt); updVoters(dt); if (pl.c && !pl.vehicle) animChar(pl.c, dt, 0, 'idle');
        // line being read
        let acc = 0, k = 0; for (; k < dur.length; k++) { if (t < acc + dur[k]) break; acc += dur[k]; }
        if (k >= dur.length) { if (t > total) return end(); k = dur.length - 1; }
        if (k !== idx) { idx = k; tt = 0; $('cnLine') && ($('cnLine').textContent = ''); sfx(660, 0.07, 'sine', 0.04); }
        tt += dt; const ln = lines[idx], shown = Math.min(ln.length, Math.floor(tt * 42)); const el = $('cnLine'); if (el && el.textContent.length !== shown) el.textContent = ln.slice(0, shown);
        animChar(anchor, dt, 0, tt * 42 < ln.length ? 'anchorTalk' : 'anchor'); anchor.root.rotation.y = Math.sin(t * 0.6) * 0.06;
        // b-roll: the real map, three shots round the hero
        const s = Math.min(2, Math.floor(t / shotLen)), u = (t - s * shotLen) / shotLen, bx = base.x, by = base.y, bz = base.z, fx = Math.sin(ry), fz = Math.cos(ry);
        if (s === 0) { const a = ry + 0.9 + u * 0.9, R = 22 - u * 6; camLook(dt, bx + Math.sin(a) * R, by + 9 - u * 3, bz + Math.cos(a) * R, bx, by + 1.4, bz, t < 0.2 ? 80 : 3); }
        else if (s === 1) { const a = ry - 1.1 + u * 0.7, R = 11; camLook(dt, bx + Math.sin(a) * R, by + 2.1, bz + Math.cos(a) * R, bx + fx * 4, by + 1.5, bz + fz * 4, 2.2); }
        else { camLook(dt, bx + fx * (5.2 - u * 1.3), by + 1.7, bz + fz * (5.2 - u * 1.3), bx, by + 1.55, bz, 2.4); if (pl.c) pl.c.root.rotation.y = ry; }
        rect();
      },
      render() { if (!studio) return; const r = rect(), W = innerWidth, H = innerHeight; studio.cam.position.set(-0.1, 1.5, 2.35); studio.cam.lookAt(-0.1, 1.38, 0); studio.cam.aspect = r.w / r.h; studio.cam.updateProjectionMatrix(); drawWindow(r, studio); } });
  }
  function drawWindow(r, st) {
    renderer.setScissorTest(true); renderer.setViewport(r.x, r.y, r.w, r.h); renderer.setScissor(r.x, r.y, r.w, r.h); renderer.clearDepth(); renderer.render(st.scene, st.cam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }

  // ---------------- 2) hero-to-hero scene between maps
  const SELFIE = {turn:Math.PI, phone:[1.57, 0, 3.14, 0, 0, 0], D:2.1, cy:1.78, ly:1.58};
  function call(i, onDone) {
    const P = PHASES[i], N = PHASES[i + 1]; if (!P || !N) { onDone && onDone(); return; }
    const lines = T('calls.' + P.id); if (!lines || !lines.length) { onDone && onDone(); return; }
    const A = { name:T(P.id + '.hero') }, B = { name:T(N.id + '.hero') }, was = hideHud(), pl = E.player, base = pl.pos.clone(), ry0 = pl.c ? pl.c.root.rotation.y : 0;
    pip = buildBackdropScene(N.id);
    const hb = addActor(pip, N.hero, 0, 0.15, 0, 1);
    pl.vehicle = null; if (pl.c) { pl.c.root.visible = true; try { const T2 = giveTools(pl.c); Object.keys(T2).forEach(n => T2[n].visible = false); if (T2.phone) { T2.phone.visible = true; T2.phone.rotation.set(SELFIE.phone[0], SELFIE.phone[1], SELFIE.phone[2]); T2.phone.position.set(SELFIE.phone[3], SELFIE.phone[4], SELFIE.phone[5]); } } catch (err) {} }
    const ui = mountUI(`<div id="ccWin" style="position:absolute;border:3px solid #fff;box-shadow:0 6px 24px rgba(0,0,0,.55);border-radius:10px;overflow:hidden"><span style="position:absolute;left:8px;top:6px;background:#d6001c;font:800 12px Oswald,sans-serif;padding:2px 7px;border-radius:3px">● ${esc(T('ui.video'))}</span><span id="ccWho" style="position:absolute;left:8px;bottom:6px;background:rgba(0,0,0,.6);font:600 12px Inter,sans-serif;padding:2px 8px;border-radius:3px">${esc(B.name)}</span></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 18px 24px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px"><div id="ccName" style="background:#1d63c8;padding:4px 12px;font:700 15px Oswald,sans-serif;letter-spacing:.04em"></div>
      <div id="ccLine" style="background:rgba(10,14,24,.88);max-width:min(72vw,820px);padding:12px 18px;font:600 clamp(14px,2.1vw,20px)/1.4 Inter,sans-serif;min-height:2.8em;border-left:6px solid #00a651"></div>
      <button id="ccNext" class="btn" style="pointer-events:auto;display:none">${esc(T('ui.cont'))}</button></div>${skipHint()}`);
    const rectW = () => { const r = frameRect(), w = $('ccWin'); if (w) { w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    const cam0 = camera, f0 = cam0.fov; let k = -1, tt = 0, finished = false; const durs = lines.map(l => 2.2 + l[1].length * 0.06);
    const showLine = (n) => { const [who, txt] = lines[n]; $('ccName').style.display = ''; $('ccName').textContent = who === 'a' ? A.name : B.name; $('ccLine').style.borderLeftColor = who === 'a' ? '#00a651' : '#1d63c8'; $('ccLine').textContent = ''; sfx(who === 'a' ? 880 : 660, 0.08, 'sine', 0.05); };
    const finish = () => { finished = true; const b = $('ccNext'); if (b) { b.style.display = ''; b.onclick = () => end(); } $('ccName').style.display = 'none'; };
    rectW();
    begin({skipTo() { if (finished) return end(); k = lines.length - 1; tt = 99; }, cleanup() { restoreHud(was); cam0.fov = f0; cam0.updateProjectionMatrix(); if (pl.c) { pl.c.root.rotation.y = ry0; pl.c.root.position.copy(base); if (pl.c.tools && pl.c.tools.phone) { pl.c.tools.phone.visible = false; pl.c.tools.phone.rotation.set(0, 0, 0); pl.c.tools.phone.position.set(0, 0, 0); } } E.cam.snap = true; },
      done() { onDone && onDone(); },
      update(dt) {
        run.t += dt; updVoters(dt); const ph = pl.c; if (!ph) return;
        if (!finished) {
          tt += dt; if (k < 0 || tt > durs[k]) { if (k + 1 >= lines.length) return finish(); k++; tt = 0; showLine(k); }
        }
        const who = finished ? 'b' : lines[k][0], txt = finished ? '' : lines[k][1];
        if (!finished) { const el = $('ccLine'), sh = Math.min(txt.length, Math.floor(tt * 40)); if (el && el.textContent.length !== sh) el.textContent = txt.slice(0, sh); }
        const talking = !finished && tt * 40 < txt.length;
        animChar(ph, dt, 0, who === 'a' && talking ? 'selfieTalk' : 'selfie'); animChar(hb, dt, 0, who === 'b' && talking ? 'talk' : 'idle');
        const who2 = $('ccWho'); if (who2) who2.style.outline = who === 'b' ? '2px solid #fff' : 'none';
        // selfie framing: the camera is the phone. The hero faces it, right arm stretched out with the phone, the local scenery behind
        const ang = ry0 + SELFIE.turn + Math.sin(run.t * 0.35) * 0.22, D = SELFIE.D + Math.sin(run.t * 0.5) * 0.12;
        if (cam0.fov !== 58) { cam0.fov = 58; cam0.updateProjectionMatrix(); }
        camLook(dt, base.x + Math.sin(ang) * D, base.y + SELFIE.cy, base.z + Math.cos(ang) * D, base.x - Math.sin(ang) * 0.05, base.y + SELFIE.ly, base.z - Math.cos(ang) * 0.05, run.t < 0.3 ? 60 : 4);
        ph.root.rotation.y = lerpAngle(ph.root.rotation.y, ang + 0.12, 1 - Math.exp(-dt * 5)); ph.root.position.set(base.x, base.y, base.z);
        rectW();
      },
      render() { if (!pip) return; const r = rectW(); pip.cam.position.set(0, 1.45, 3.0); pip.cam.lookAt(0, 1.35, 0); pip.cam.aspect = r.w / r.h; pip.cam.updateProjectionMatrix(); drawWindow(r, pip); } });
  }
  // ---------------- 3) the finale: all the heroes together in front of the planet, each one says what his/her part changed
  function makeEarthTex() {
    const c = canv(1024, 512), g = c.getContext('2d'), R = rnd(42);
    const oc = g.createLinearGradient(0, 0, 0, 512); oc.addColorStop(0, '#1b4f9c'); oc.addColorStop(0.5, '#2a78cf'); oc.addColorStop(1, '#1b4f9c'); g.fillStyle = oc; g.fillRect(0, 0, 1024, 512);
    const land = [[180, 150, 90], [250, 330, 70], [520, 140, 95], [560, 300, 75], [760, 170, 115], [850, 370, 50]];
    land.forEach(([x, y, r]) => { for (let i = 0; i < 55; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * r * 0.8, rr = 6 + R() * r * 0.22; g.fillStyle = `hsl(${95 + R() * 40},${45 + R() * 20}%,${30 + R() * 14}%)`; g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, rr, rr * 0.7, 0, 0, 7); g.fill(); } });
    g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, 0, 1024, 18); g.fillRect(0, 494, 1024, 18);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(255,255,255,${0.15 + R() * 0.3})`; g.beginPath(); g.ellipse(R() * 1024, 40 + R() * 430, 20 + R() * 70, 6 + R() * 12, 0, 0, 7); g.fill(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t;
  }
  function makeSkyTex() {
    const c = canv(16, 512), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, '#070b22'); gr.addColorStop(0.45, '#1d2a66'); gr.addColorStop(0.72, '#7a4c8a'); gr.addColorStop(0.88, '#f08a5a'); gr.addColorStop(1, '#ffd08a'); g.fillStyle = gr; g.fillRect(0, 0, 16, 512);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  function buildFinale() {
    const s = new THREE.Scene(); s.background = makeSkyTex();
    s.add(new THREE.HemisphereLight(0xffe6cc, 0x2a3a2a, 0.95)); const sun = new THREE.DirectionalLight(0xffd2a0, 1.0); sun.position.set(-4, 6, 8); s.add(sun);
    const fill = new THREE.DirectionalLight(0x8fb0ff, 0.35); fill.position.set(5, 3, -4); s.add(fill);
    const R = rnd(9), sp = new Float32Array(900 * 3); for (let i = 0; i < 900; i++) { const a = R() * 6.283, h = 8 + R() * 60; sp[i * 3] = Math.cos(a) * 90; sp[i * 3 + 1] = h; sp[i * 3 + 2] = -Math.abs(Math.sin(a)) * 90 - 10; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); s.add(new THREE.Points(sg, new THREE.PointsMaterial({color:0xffffff, size:0.35, sizeAttenuation:true, transparent:true, opacity:0.8})));
    const earth = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 32), new THREE.MeshStandardMaterial({map:makeEarthTex(), roughness:0.8})); earth.position.set(0, 9, -42); earth.rotation.z = 0.3; s.add(earth);
    const atm = new THREE.Mesh(new THREE.SphereGeometry(17.2, 48, 32), new THREE.MeshBasicMaterial({color:0x6fb6ff, transparent:true, opacity:0.18, side:THREE.BackSide})); atm.position.copy(earth.position); s.add(atm);
    const el = new THREE.PointLight(0x9fd0ff, 0.6, 80); el.position.set(0, 9, -24); s.add(el);
    const hill = new THREE.Mesh(new THREE.CylinderGeometry(9, 11, 0.6, 48), new THREE.MeshStandardMaterial({color:new THREE.Color(0x3f7a2c).convertSRGBToLinear(), roughness:0.95})); hill.position.y = -0.3; s.add(hill);
    const path = new THREE.Mesh(new THREE.CircleGeometry(5.6, 40), new THREE.MeshStandardMaterial({color:new THREE.Color(0xc9b088).convertSRGBToLinear(), roughness:0.9})); path.rotation.x = -Math.PI / 2; path.position.y = 0.01; path.scale.set(1, 0.42, 1); s.add(path);
    const fl = [0xff5a7a, 0xffd23a, 0xffffff, 0x9a7aff, 0xff8a3a]; for (let i = 0; i < 70; i++) { const a = R() * 6.283, d = 6 + R() * 2.8, m = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshStandardMaterial({color:fl[i % fl.length]})); m.position.set(Math.cos(a) * d, 0.06, Math.sin(a) * d * 0.9); s.add(m); }
    for (let i = 0; i < 7; i++) { const a = Math.PI * (0.95 + i * 0.18), d = 7.6 + R() * 1.0, t = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 1.2, 8), new THREE.MeshStandardMaterial({color:new THREE.Color(0x6a4a2a).convertSRGBToLinear()})); tr.position.y = 0.6; t.add(tr);
      const cr = new THREE.Mesh(new THREE.SphereGeometry(0.8 + R() * 0.3, 12, 10), new THREE.MeshStandardMaterial({color:new THREE.Color().setHSL(0.28 + R() * 0.06, 0.55, 0.32).convertSRGBToLinear(), roughness:0.9})); cr.position.y = 1.65; t.add(cr); t.position.set(Math.cos(a) * d, 0, Math.sin(a) * d - 1.5); s.add(t); }
    return {scene:s, cam:new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.1, 200), chars:[], earth, atm};
  }
  let fin = null;
  function finale(onDone) {
    const ids = PHASES.map(P => P.id), heroes = [], was = hideHud();
    const lines = []; ids.forEach((id, k) => { const tx = T('finale.' + id); if (typeof tx === 'string' && tx && tx !== 'finale.' + id) lines.push({k, name:T(id + '.hero'), text:tx}); });
    if (!lines.length) { onDone && onDone(); return; }
    lines.push({k:-1, name:T('finale.all'), text:T('finale.end')});
    fin = buildFinale();
    const n = PHASES.length, mid = (n - 1) / 2;
    PHASES.forEach((P, k) => { const x = (k - mid) * 1.05, z = -Math.pow(k - mid, 2) * 0.055; const c = addActor(fin, P.hero, x, z, -x * 0.035, 1); heroes.push({c, x, z, flag:P.flag}); });
    const ui = mountUI(`<div style="position:absolute;left:18px;top:16px;display:flex;gap:10px;align-items:center"><b style="background:#d6001c;padding:4px 10px;border-radius:4px;font:800 14px Oswald,sans-serif;letter-spacing:.06em">WORLD NEWS</b><b style="font:700 18px Oswald,sans-serif;letter-spacing:.05em;text-shadow:0 2px 6px rgba(0,0,0,.6)">${esc(T('finale.title'))}</b></div>
      <div id="fnTitle" style="position:absolute;left:0;right:0;top:30%;text-align:center;font:700 clamp(28px,6vw,64px) Oswald,sans-serif;letter-spacing:.06em;text-shadow:0 4px 18px rgba(0,0,0,.6);opacity:0;transition:opacity .8s">THE END OF THE WORLD TOUR</div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 18px 24px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px"><div id="fnName" style="background:#1d63c8;padding:4px 12px;font:700 15px Oswald,sans-serif;letter-spacing:.04em;display:none"></div>
      <div id="fnLine" style="background:rgba(10,14,24,.88);max-width:min(76vw,880px);padding:12px 18px;font:600 clamp(14px,2.1vw,20px)/1.4 Inter,sans-serif;min-height:2.8em;border-left:6px solid #00a651;display:none"></div>
      <button id="fnNext" class="btn" style="pointer-events:auto;display:none">${esc(T('ui.cont'))}</button></div>${skipHint()}`);
    const INTRO = 3.2, durs = lines.map(l => 2.6 + l.text.length * 0.055); let k = -1, tt = 0, finished = false;
    const finish = () => { finished = true; const b = $('fnNext'); if (b) { b.style.display = ''; b.onclick = () => end(); } };
    const show = (i) => { const L = lines[i]; $('fnName').style.display = ''; $('fnLine').style.display = ''; $('fnName').textContent = L.name; $('fnLine').textContent = '';
      $('fnLine').style.borderLeftColor = L.k < 0 ? '#ffd23a' : '#00a651'; sfx(L.k < 0 ? 990 : 720 + (L.k % 3) * 60, 0.08, 'sine', 0.05);
      if (L.k < 0) { heroes.forEach(h => { try { if (h.flag) giveFlag(h.c, h.flag); } catch (e) {} }); try { M.play(PHASES[PHASES.length - 1].music, 1); } catch (e) {} } };
    const cam = fin.cam; cam.position.set(0, 3.2, 14); cam.lookAt(0, 1.4, 0);
    const look = new THREE.Vector3(0, 1.4, 0), want = new THREE.Vector3(), wl = new THREE.Vector3();
    begin({skipTo() { if (finished) return end(); k = lines.length - 1; tt = 99; show(k); }, cleanup() { restoreHud(was); if (fin) { fin.chars.forEach(c => { const j = ALLCHARS.indexOf(c); if (j >= 0) ALLCHARS.splice(j, 1); }); fin = null; } },
      done() { onDone && onDone(); },
      update(dt) {
        const t = (run.t += dt); if (!fin) return; fin.earth.rotation.y += dt * 0.05;
        if (t < INTRO) { const u = t / INTRO; want.set(Math.sin(u * 0.6 - 0.3) * 4, 3.2 - u * 1.0, 14 - u * 4.5); wl.set(0, 1.5 + (1 - u) * 1.5, 0); $('fnTitle') && ($('fnTitle').style.opacity = u < 0.8 ? 1 : 0); heroes.forEach(h => animChar(h.c, dt, 0, 'idle')); }
        else {
          if (!finished) { tt += dt; if (k < 0 || tt > durs[k]) { if (k + 1 >= lines.length) finish(); else { k++; tt = 0; show(k); } } }
          const L = lines[Math.max(0, k)], sh = Math.min(L.text.length, Math.floor(tt * 40)), el = $('fnLine'); if (el && el.textContent.length !== sh) el.textContent = L.text.slice(0, sh);
          const talking = tt * 40 < L.text.length + 10;
          if (L.k >= 0) { const h = heroes[L.k]; want.set(h.x * 0.8, 1.62, h.z + 2.7); wl.set(h.x, 1.42, h.z);
            heroes.forEach((o, j) => { animChar(o.c, dt, 0, j === L.k ? (talking ? 'talk' : 'idle') : 'idle'); o.c.root.rotation.y = lerpAngle(o.c.root.rotation.y, j === L.k ? -o.x * 0.035 : Math.atan2(h.x - o.x, 1.2) * 0.6, 1 - Math.exp(-dt * 3)); }); }
          else { const u = Math.min(1, tt / 8); want.set(Math.sin(t * 0.15) * 1.5, 2.0 + u * 2.6, 9.5 + u * 6); wl.set(0, 1.5 + u * 3.5, -u * 6);
            heroes.forEach(o => { animChar(o.c, dt, 0, o.flag ? 'flag' : 'cheer'); o.c.root.rotation.y = lerpAngle(o.c.root.rotation.y, -o.x * 0.035, 1 - Math.exp(-dt * 3)); }); }
        }
        const r = 1 - Math.exp(-dt * (t < 0.1 ? 60 : 2.2)); cam.position.lerp(want, r); look.lerp(wl, r); cam.lookAt(look);
      },
      render() { if (!fin) return; fin.cam.aspect = innerWidth / innerHeight; fin.cam.updateProjectionMatrix(); renderer.setViewport(0, 0, innerWidth, innerHeight); renderer.render(fin.scene, fin.cam); } });
  }
  function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

  return {
    news, call, finale, SELFIE, fullscreen: () => !!fin,
    active: () => !!run,
    update: (dt) => { if (run) run.update(dt); },
    render: () => { if (run && run.render) run.render(); },
    end
  };
})();
window.CINE = CINE;
