// Cutscene toolkit (no network, no tracking): a TV-news intro for a map and a hero-to-hero scene between maps.
//  CINE.news(P, onDone)  — the map itself is the "footage": the camera flies over it while a news anchor, in a studio window, reads the context and the missions
//  CINE.call(i, onDone)  — hero of map i, in the local scenery, talks with the hero of the next map (shown in a video window); subtitles, camera cuts
// Anything can be skipped (key / click / tap). If something fails the old screens are used instead.
const CINE = (() => {
  const clampc = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => x * x * (3 - 2 * x);
  let run = null, studio = null, pip = null;

  // ---------------- the studio window (a second, tiny scene drawn in a corner of the screen)
  function makeBackdrop(label, hue) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 288; const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 512, 288); gr.addColorStop(0, `hsl(${hue},62%,26%)`); gr.addColorStop(1, `hsl(${hue + 28},70%,14%)`); g.fillStyle = gr; g.fillRect(0, 0, 512, 288);
    g.strokeStyle = 'rgba(255,255,255,.10)'; g.lineWidth = 2; for (let i = -2; i < 9; i++) { g.beginPath(); g.moveTo(i * 70, 288); g.lineTo(i * 70 + 150, 0); g.stroke(); }
    g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(380, 120, 92, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 3; g.beginPath(); g.arc(380, 120, 92, 0, 7); g.stroke();
    g.beginPath(); g.ellipse(380, 120, 40, 92, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(288, 120); g.lineTo(472, 120); g.stroke();
    if (label) { g.fillStyle = 'rgba(255,255,255,.9)'; g.font = '700 30px Oswald, sans-serif'; g.fillText(label, 22, 262); }
    const t = new THREE.CanvasTexture(c); return t;
  }
  function buildStudio(label, hue, withDesk) {
    const s = new THREE.Scene();
    s.add(new THREE.HemisphereLight(0xffffff, 0x445566, 0.9)); const d = new THREE.DirectionalLight(0xffffff, 0.9); d.position.set(2, 4, 5); s.add(d);
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(9, 5), new THREE.MeshBasicMaterial({map:makeBackdrop(label, hue)})); wall.position.set(0, 1.6, -2.2); s.add(wall);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), new THREE.MeshStandardMaterial({color:0x1b2330, roughness:0.4, metalness:0.3})); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, 0.5); s.add(floor);
    if (withDesk) {
      const desk = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.9, 0.75), new THREE.MeshStandardMaterial({color:0xe9edf2, roughness:0.35})); desk.position.set(0, 0.45, 0.62); s.add(desk);
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 0.82), new THREE.MeshStandardMaterial({color:0x1d63c8, roughness:0.3})); top.position.set(0, 0.93, 0.62); s.add(top);
    }
    const cam = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 60);
    return {scene:s, cam, chars:[]};
  }
  function addActor(st, spec, x, z, rotY, scale) {
    const c = makeChar(spec); c.keepLod = true; st.scene.add(c.root); c.root.position.set(x, 0, z); c.root.rotation.y = rotY; if (scale) c.root.scale.setScalar(scale); st.chars.push(c);
    c.detail && c.detail.forEach(m => m.visible = true); c.mid && c.mid.forEach(m => m.visible = true); c.lodNear = true; c.lodMid = true; return c;
  }
  function frameRect() { // the studio window, in CSS pixels from the bottom-left corner of the canvas
    const w = window.innerWidth, h = window.innerHeight, ww = clampc(w * 0.3, 190, 440), hh = ww * 9 / 16, x = w - ww - 18, y = h * 0.2;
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
    studio = buildStudio('WORLD NEWS', hue, true);
    const anchor = addActor(studio, outfit('business', true), 0, 0.05, 0, 1);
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
        animChar(anchor, dt, 0, tt * 42 < ln.length ? 'talk' : 'idle'); anchor.root.rotation.y = Math.sin(t * 0.6) * 0.08;
        // b-roll: the real map, three shots round the hero
        const s = Math.min(2, Math.floor(t / shotLen)), u = (t - s * shotLen) / shotLen, bx = base.x, by = base.y, bz = base.z, fx = Math.sin(ry), fz = Math.cos(ry);
        if (s === 0) { const a = ry + 0.9 + u * 0.9, R = 22 - u * 6; camLook(dt, bx + Math.sin(a) * R, by + 9 - u * 3, bz + Math.cos(a) * R, bx, by + 1.4, bz, t < 0.2 ? 80 : 3); }
        else if (s === 1) { const a = ry - 1.1 + u * 0.7, R = 11; camLook(dt, bx + Math.sin(a) * R, by + 2.1, bz + Math.cos(a) * R, bx + fx * 4, by + 1.5, bz + fz * 4, 2.2); }
        else { camLook(dt, bx + fx * (5.2 - u * 1.3), by + 1.7, bz + fz * (5.2 - u * 1.3), bx, by + 1.55, bz, 2.4); if (pl.c) pl.c.root.rotation.y = ry; }
        rect();
      },
      render() { if (!studio) return; const r = rect(), W = innerWidth, H = innerHeight; studio.cam.position.set(0, 1.5, 2.35); studio.cam.lookAt(0, 1.38, 0); studio.cam.aspect = r.w / r.h; studio.cam.updateProjectionMatrix(); drawWindow(r, studio); } });
  }
  function drawWindow(r, st) {
    renderer.setScissorTest(true); renderer.setViewport(r.x, r.y, r.w, r.h); renderer.setScissor(r.x, r.y, r.w, r.h); renderer.clearDepth(); renderer.render(st.scene, st.cam);
    renderer.setScissorTest(false); renderer.setViewport(0, 0, innerWidth, innerHeight);
  }

  // ---------------- 2) hero-to-hero scene between maps
  function call(i, onDone) {
    const P = PHASES[i], N = PHASES[i + 1]; if (!P || !N) { onDone && onDone(); return; }
    const lines = T('calls.' + P.id); if (!lines || !lines.length) { onDone && onDone(); return; }
    const A = { name:T(P.id + '.hero') }, B = { name:T(N.id + '.hero') }, was = hideHud(), pl = E.player, base = pl.pos.clone(), ry0 = pl.c ? pl.c.root.rotation.y : 0;
    pip = buildStudio(T(N.id + '.city'), (i * 47 + 20) % 360, false);
    const hb = addActor(pip, N.hero, 0, 0.15, 0, 1);
    pl.vehicle = null; if (pl.c) pl.c.root.visible = true;
    const ui = mountUI(`<div id="ccWin" style="position:absolute;border:3px solid #fff;box-shadow:0 6px 24px rgba(0,0,0,.55);border-radius:10px;overflow:hidden"><span style="position:absolute;left:8px;top:6px;background:#d6001c;font:800 12px Oswald,sans-serif;padding:2px 7px;border-radius:3px">● ${esc(T('ui.video'))}</span><span id="ccWho" style="position:absolute;left:8px;bottom:6px;background:rgba(0,0,0,.6);font:600 12px Inter,sans-serif;padding:2px 8px;border-radius:3px">${esc(B.name)}</span></div>
      <div style="position:absolute;left:0;right:0;bottom:0;padding:0 18px 24px 18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px"><div id="ccName" style="background:#1d63c8;padding:4px 12px;font:700 15px Oswald,sans-serif;letter-spacing:.04em"></div>
      <div id="ccLine" style="background:rgba(10,14,24,.88);max-width:min(72vw,820px);padding:12px 18px;font:600 clamp(14px,2.1vw,20px)/1.4 Inter,sans-serif;min-height:2.8em;border-left:6px solid #00a651"></div>
      <button id="ccNext" class="btn" style="pointer-events:auto;display:none">${esc(T('ui.cont'))}</button></div>${skipHint()}`);
    const rectW = () => { const r = frameRect(), w = $('ccWin'); if (w) { w.style.left = r.x + 'px'; w.style.top = r.top + 'px'; w.style.width = r.w + 'px'; w.style.height = r.h + 'px'; } return r; };
    let k = -1, tt = 0, finished = false; const durs = lines.map(l => 2.2 + l[1].length * 0.06);
    const showLine = (n) => { const [who, txt] = lines[n]; $('ccName').style.display = ''; $('ccName').textContent = who === 'a' ? A.name : B.name; $('ccLine').style.borderLeftColor = who === 'a' ? '#00a651' : '#1d63c8'; $('ccLine').textContent = ''; sfx(who === 'a' ? 880 : 660, 0.08, 'sine', 0.05); };
    const finish = () => { finished = true; const b = $('ccNext'); if (b) { b.style.display = ''; b.onclick = () => end(); } $('ccName').style.display = 'none'; };
    rectW();
    begin({skipTo() { if (finished) return end(); k = lines.length - 1; tt = 99; }, cleanup() { restoreHud(was); if (pl.c) pl.c.root.rotation.y = ry0; E.cam.snap = true; },
      done() { onDone && onDone(); },
      update(dt) {
        run.t += dt; updVoters(dt); const ph = pl.c; if (!ph) return;
        if (!finished) {
          tt += dt; if (k < 0 || tt > durs[k]) { if (k + 1 >= lines.length) return finish(); k++; tt = 0; showLine(k); }
        }
        const who = finished ? 'b' : lines[k][0], txt = finished ? '' : lines[k][1];
        if (!finished) { const el = $('ccLine'), sh = Math.min(txt.length, Math.floor(tt * 40)); if (el && el.textContent.length !== sh) el.textContent = txt.slice(0, sh); }
        const talking = !finished && tt * 40 < txt.length;
        animChar(ph, dt, 0, who === 'a' && talking ? 'talk' : 'phone'); animChar(hb, dt, 0, who === 'b' && talking ? 'talk' : 'idle');
        const who2 = $('ccWho'); if (who2) who2.style.outline = who === 'b' ? '2px solid #fff' : 'none';
        // camera: hero in the local scenery, slow cuts between a medium shot and a wider one
        const cut = (k < 0 ? 0 : k) % 3, a0 = ry0 + (cut === 1 ? -0.6 : cut === 2 ? 0.7 : 0.2), D = cut === 2 ? 7.5 : cut === 1 ? 3.4 : 4.6, hh = cut === 2 ? 2.6 : 1.55;
        camLook(dt, base.x + Math.sin(a0) * D, base.y + hh, base.z + Math.cos(a0) * D, base.x, base.y + (cut === 2 ? 1.0 : 1.5), base.z, 1.7); ph.root.rotation.y = lerpAngle(ph.root.rotation.y, a0 + 0.4, 1 - Math.exp(-dt * 3));
        rectW();
      },
      render() { if (!pip) return; const r = rectW(); pip.cam.position.set(0, 1.45, 3.0); pip.cam.lookAt(0, 1.35, 0); pip.cam.aspect = r.w / r.h; pip.cam.updateProjectionMatrix(); drawWindow(r, pip); } });
  }
  function lerpAngle(a, b, t) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * t; }

  return {
    news, call,
    active: () => !!run,
    update: (dt) => { if (run) run.update(dt); },
    render: () => { if (run && run.render) run.render(); },
    end
  };
})();
window.CINE = CINE;
