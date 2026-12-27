'use strict';
/* =====================================================================
   Game flow: title (news channel) → intro → play ⇄ pause → outro →
   news → save/password → call → next phase
   ===================================================================== */
const PHASES = window.PHASES;
// one password per phase (it opens that phase and the ones before it); AMZ28 is the Amazon code printed before the tour order changed
const PW_ID = {AMZ26:'amazon', AMZ28:'amazon', USA26:'houston', SPA26:'barcelona', BCN26:'barcelona', FRA27:'paris', ARG27:'ba', IND27:'delhi', CHN28:'china', ONU27:'geneva'};
const PASSWORDS = {}; for (const k in PW_ID) { const i = PHASES.findIndex(P => P.id === PW_ID[k]); if (i > 0) PASSWORDS[k] = i; }
const PW_OF = {}; for (const k in PASSWORDS) if (PW_OF[PASSWORDS[k]] === undefined) PW_OF[PASSWORDS[k]] = k;
let selected = 0;
const unlocked = new Set([0]);
const FREE_MAPS = true; /* temporary: every map is open without save or password */
if (FREE_MAPS) PHASES.forEach((_, i) => unlocked.add(i));
const OLD_ORDER = ['rio', 'houston', 'seville', 'paris', 'ba', 'delhi', 'amazon', 'china', 'geneva']; // saves made before the tour order changed stored only a number
function readSave() { try { const s = JSON.parse(localStorage.getItem('eowt_save') || 'null'); if (s && s.phase >= 0 && s.phase < PHASES.length) { const sid = s.id || OLD_ORDER[s.phase], k = PHASES.findIndex(P => P.id === (sid === 'seville' ? 'barcelona' : sid)); if (k >= 0) s.phase = k; return s; } } catch (e) {} return null; }
function writeSave(phase) { try { localStorage.setItem('eowt_save', JSON.stringify({phase, id:PHASES[phase].id, diff:E.diff, t:Date.now()})); return true; } catch (e) { return false; } }

let tickerId = null;
function setTicker() { const ph = tickerId ? T(tickerId + '.ticker') : null, list = Array.isArray(ph) ? ph : T('ui.ticker'); document.querySelectorAll('[data-ticker]').forEach(e => { e.innerHTML = list.map(s => '<span>' + esc(s) + '</span>').join(''); }); }
function applyLang() {
  document.documentElement.lang = HTML_LANG[lang];
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = T(e.dataset.t); });
  if (typeof E !== 'undefined' && E.phase && $('tTalk')) try { applyControls(E.phase); } catch (e) {}
  document.querySelectorAll('[data-th]').forEach(e => { e.innerHTML = T(e.dataset.th); });
  setTicker();
  document.querySelectorAll('#langs button').forEach(b => b.classList.toggle('on', b.dataset.l === lang));
  $('langSel').value = lang;
  renderTitle();
  updHUD();
  if (E.phase && E.phase.onLang) E.phase.onLang();
  try { localStorage.setItem('eowt_lang', lang); } catch (e) {}
}
function setLang(l) { lang = l; applyLang(); }
LANGS.forEach(l => { const o = document.createElement('option'); o.value = l; o.textContent = LANG_NAMES[l]; $('langSel').appendChild(o); });
$('langSel').onchange = e => setLang(e.target.value);
$('muteBtn').onclick = () => M.toggle();
function renderTitle() {
  $('vLang').textContent = LANG_NAMES[lang]; $('vDiff').textContent = T('ui.' + E.diff);
  $('vChap').textContent = (selected + 1) + '. ' + T(PHASES[selected].id + '.city');
  if (isTouch) SCR.cls(); $('vOpt').textContent = Math.round(M.vol * 100) + '%'; $('pwLbl').textContent = UI.split(T('ui.password'))[1];
  document.querySelectorAll('.mrow[data-ic]').forEach(b => { if (!b.querySelector('.ic')) b.insertAdjacentHTML('afterbegin', UI.icon(b.dataset.ic)); });
  $('startBtn').innerHTML = UI.icon('play') + ' ' + esc((selected === 0 ? T('ui.newGame') : fmt(T('ui.playPhase'), {n:selected + 1})).replace(/^[▶\s]+/, ''));
  const sv = readSave(); const lb = $('loadBtn');
  lb.disabled = !sv; lb.innerHTML = UI.icon('save') + '<b>' + esc(sv ? fmt(T('ui.loadGameN'), {n:sv.phase + 1, city:T(PHASES[sv.phase].id + '.city')}) : T('ui.noSave')) + '</b><i></i>'; UI.route();
}
// every section of the main menu opens as a pop-up; a click outside the card (or Back / Esc) closes it
function menuPop(title, body, maxW = 460) {
  const o = ovl(`<div class="card" style="max-width:${maxW}px"><div class="hd"><span>${title}</span><span>WORLD NEWS</span></div><div class="bd">${body}</div>
    <div class="ft"><button class="btn alt" id="mBack">${esc(T('ui.back'))}</button></div></div>`);
  const done = () => { o.onclick = null; closeOvl(); renderTitle(); };
  $('mBack').onclick = done; o.onclick = e => { if (e.target === o) done(); };
  return done;
}
$('mLang').onclick = () => {
  const done = menuPop('🌐 ' + esc(T('ui.chooseLang')), '<div class="langs">' + LANGS.map(l => `<button data-l="${l}" class="${l === lang ? 'on' : ''}">${esc(LANG_NAMES[l])}</button>`).join('') + '</div>');
  $('ovl').querySelectorAll('[data-l]').forEach(b => b.onclick = () => { done(); setLang(b.dataset.l); });
  setMenuFocus(menuButtons(), Math.max(0, LANGS.indexOf(lang)));
};
$('mDiff').onclick = () => {
  const D = ['easy', 'normal', 'hard'];
  const done = menuPop('🎚 ' + esc(T('ui.difficulty')), '<div class="langs dif">' + D.map(d => `<button data-d="${d}" class="${d === E.diff ? 'on' : ''}"><b>${esc(T('ui.' + d))}</b><small>${esc(REEL.T('df_' + d))}</small></button>`).join('') + '</div><style>.langs.dif{display:grid;grid-template-columns:1fr;gap:9px;max-width:560px;margin:0 auto}.langs.dif button{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:left;padding:11px 16px 12px;height:auto;width:100%}.langs.dif b{font-size:1.12em}.langs.dif small{font:500 12.5px/1.4 Inter,sans-serif;opacity:.86;text-transform:none;letter-spacing:0;white-space:normal}@media (max-height:420px){.langs.dif{grid-template-columns:repeat(3,1fr);max-width:720px}.langs.dif small{font-size:11px}.langs.dif button{padding:9px 11px}}</style>');
  $('ovl').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { E.diff = b.dataset.d; try { localStorage.setItem('eowt_diff', E.diff); } catch (e) {} done(); });
  setMenuFocus(menuButtons(), Math.max(0, D.indexOf(E.diff)));
};
$('mChap').onclick = () => {
  const done = menuPop('🗺 ' + esc(T('ui.chapters')), `<div class="chaps cities">` + PHASES.map((P, i) => { const ok = unlocked.has(i), a = UI.AC[P.id] || UI.AC.rio; return `<button data-i="${i}" class="${i === selected ? 'on' : ''}" style="--c1:${a[0]};--c2:${a[1]}" ${ok ? '' : 'disabled'}><img src="portraits/${P.id}.png" alt=""><em>${i + 1}</em><b>${ok ? '' : UI.icon('lock')}${esc(T(P.id + '.city').split(' · ')[0])}</b></button>`; }).join('') + `</div><h5 class="sec">${esc(UI.w('epi'))}</h5><div class="chaps tests">` + (window.DRONERACE ? `<button data-dr="1"><b>${UI.icon('drone')} ${esc(T('drone.testEntry'))}</b></button>` : '') + (typeof CONCERT !== 'undefined' ? `<button data-ct="1"><b>${UI.icon('violin')} ${esc(T('concert.testEntry'))}</b></button>` : '') + (window.MINI ? [['front', 'heli'], ['orbit', 'sat'], ['castell', 'tower']].filter(([k]) => MINI.defs[k]).map(([k, i]) => `<button data-mg="${k}"><b>${UI.icon(i)} ${esc(T('mini.' + k + '.testEntry'))}</b></button>`).join('') : '') + (window.BAPOWER ? `<button data-fb="1"><b>${UI.icon('ball')} ${esc(T('ba.testEntry'))}</b></button>` : '') + '</div>', 820);
  $('ovl').querySelectorAll('[data-i]').forEach(b => b.onclick = () => { const i = +b.dataset.i; if (!unlocked.has(i)) return; selected = i; done(); });
  { const b = $('ovl').querySelector('[data-dr]'); if (b) b.onclick = () => { done(); M.init(); if (M.ctx && M.ctx.state === 'suspended') M.ctx.resume(); E.phaseIdx = PHASES.findIndex(p => p.id === 'china'); E.drPassed = true; DRONERACE.play(() => location.reload()); }; }   // testing: straight into the Tangshan drone race; at its end the game returns to the title screen
  $('ovl').querySelectorAll('[data-mg]').forEach(b => b.onclick = () => { done(); MINI.test(b.dataset.mg); });   // testing: the map loads, its mission counts as done and the epilogue starts at once
  { const b = $('ovl').querySelector('[data-ct]'); if (b) b.onclick = () => { done(); const pi = PHASES.findIndex(p => p.id === 'paris'); E.testRun = 'concert'; E.quickStart = true; begin(pi);   // testing: Paris loads, the mission counts as done and the show starts at once; after the newspaper the game returns to the title screen
      const w = setInterval(() => { if (E.state === 'play' && E.phase && E.phase.id === 'paris') { clearInterval(w); setTimeout(() => E.complete(true), 800); } }, 200); }; }
  { const b = $('ovl').querySelector('[data-fb]'); if (b) b.onclick = () => { done(); const pi = PHASES.findIndex(p => p.id === 'ba'); E.testRun = 'match'; E.quickStart = true; PHASES[pi]._fromCheckpoint = true; begin(pi); }; }   // testing: Buenos Aires loads already at the kick-off; after the news the game returns to the title screen
  setMenuFocus(menuButtons(), selected);
};
$('mCtrl').onclick = () => { menuPop('🎮 ' + esc(T('ui.controlsTitle')), `<div class="cmds"><h4>🌐 ${esc(T('ui.cmdGeneral'))}</h4><div class="cmdHint">${esc(T('ui.cmdHint'))}</div><h4>⌨️ ${esc(T('ui.keyboardTitle'))}</h4><div class="ctrl2">${T('ui.controls')}</div><h4>🎮 ${esc(T('ui.gamepadTitle'))}</h4><div class="ctrl2">${T('ui.gpControls')}</div></div>`, 760); setMenuFocus(menuButtons(), 0); };
$('loadBtn').onclick = () => { const sv = readSave(); if (!sv) return; for (let i = 0; i <= sv.phase; i++) unlocked.add(i); selected = sv.phase; if (DIFF[sv.diff]) E.diff = sv.diff; begin(sv.phase); };
$('pwBtn').onclick = () => {
  ovl(`<div class="card" style="max-width:440px"><div class="hd"><span>${esc(T('ui.password'))}</span><span>WORLD NEWS</span></div>
    <div class="bd"><p style="margin-bottom:10px">${esc(T('ui.pwTitle'))}</p><input id="pwIn" class="pwin" maxlength="8" autocomplete="off" spellcheck="false"><div class="pwmsg" id="pwMsg"></div></div>
    <div class="ft"><button class="btn alt" id="pwCancel">${esc(T('ui.back'))}</button><button class="btn" id="pwOk">OK</button></div></div>`);
  const inp = $('pwIn'); setTimeout(() => inp.focus(), 50);
  const ok = () => {
    const v = inp.value.trim().toUpperCase(); const ph = PASSWORDS[v];
    if (ph === undefined) { $('pwMsg').style.color = '#d6001c'; $('pwMsg').textContent = T('ui.pwBad'); sfx(200, 0.25, 'sawtooth', 0.05); return; }
    for (let i = 0; i <= ph; i++) unlocked.add(i); selected = ph;
    $('pwMsg').style.color = '#00a651'; $('pwMsg').textContent = fmt(T('ui.pwOk'), {n:ph + 1}); jingle(); renderTitle();
    setTimeout(closeOvl, 900);
  };
  $('pwOk').onclick = ok; inp.onkeydown = e => { if (e.key === 'Enter') ok(); e.stopPropagation(); };
  $('pwCancel').onclick = closeOvl;
};
function tickClock() { try { $('clock').textContent = 'RIO ' + new Date().toLocaleTimeString('pt-BR', {timeZone:'America/Sao_Paulo', hour:'2-digit', minute:'2-digit'}) + ' · 31°C ☀'; } catch (e) {} }
tickClock(); setInterval(tickClock, 15000);

// ------------------------------------------------ phases
function begin(i, fresh) { E.dhPassed = false; E.drPassed = false; E.mgPassed = false; E.drWon = false; ['cnCall', 'cnUI'].forEach(id => { const cc = document.getElementById(id); if (cc) cc.remove(); }); M.init(); if (M.ctx && M.ctx.state === 'suspended') M.ctx.resume(); if (M.muted) $('muteBtn').textContent = '🔇';
  if (fresh && i === 0 && window.OPENING) {   // New Game: the Cape Town opening first, then Rio
    try { $('title').classList.add('hidden'); closeOvl(); OPENING.play(() => startPhase(0)); return; } catch (err) { console.error(err); CINE.end && CINE.end(); } }
  startPhase(i); }
function startPhase(i) {
  if (typeof VXG !== 'undefined' && !VXG.ready) {   // the vehicle models first (once), with a small spinner over the title
    let sp = document.getElementById('vxLoad'); if (!sp) { sp = document.createElement('div'); sp.id = 'vxLoad'; sp.style.cssText = 'position:fixed;left:50%;bottom:9%;transform:translateX(-50%);z-index:99;padding:10px 18px;border-radius:999px;background:rgba(0,0,0,.6);color:#fff;font:600 15px system-ui,sans-serif'; sp.textContent = '⏳ 🚗 🚌 🛺 🚲 …'; document.body.appendChild(sp); }
    VXG.load(() => { sp.remove(); startPhase(i); }); return; }
  { const dh = PHASES[i] && PHASES[i].id === 'rio' && window.DOWNHILL && !E.quickStart && !E.dhPassed && !PHASES[i]._fromCheckpoint, vc = !dh && PHASES[i] && PHASES[i].id;   // the map's vegetation models first (the downhill loads its own)
    if (vc && typeof VM !== 'undefined' && !VM.ready(vc)) { VM.use(vc, () => startPhase(i)); return; } }
  if (PHASES[i] && PHASES[i].id === 'rio' && window.DOWNHILL && !E.quickStart && !E.dhPassed && !PHASES[i]._fromCheckpoint) {   // the Rio prologue: the downhill from the Pão de Açúcar to Copacabana, then the map
    E.dhPassed = true; try { E.run++; closeOvl(); closeDialog(true); DOWNHILL.play(() => startPhase(i)); return; } catch (err) { console.error(err); } }
  E.run++; closeOvl(); closeDialog(true);
  E.phaseIdx = i; const P = E.phase = PHASES[i]; UI.accent(P.id); SFX.phaseStart(P.id);
  E.bounds = null; E.count = 0; E.hearts = 3; E.lives = E.carryLives || 3; E.timeLeft = E.time0 = Math.round((P.time || 300) * E.cfg().time / 5) * 5; E.ot = false; E.lastScore = null; otBar(false); if (i === 0) SCORE.resetRun(); E.det = 0; E.grace = 2.5; E.hits = 0; E.newsShown = false; E.shot = null; E.megaCD = 0;
  E.cam.base = P.camBase || 6.2; E.cam.dist = E.cam.base; E.cam.pitch = 0.3; E.cam.distMul = 1;
  P.sky.look = P.id; newScene(P.sky); VX.live.length = 0;
  P.build(); flushBake(); KIT.even(scene); FXP.enrich(); try { DRESS.start(P.id); } catch (err) { console.error(err); } AQUA.after(); KIT.scan(scene); // any prop still queued for baking
  { const pl = E.player; if (P.groundAt && pl && pl.c) { pl.pos.y = P.groundAt(pl.pos.x, pl.pos.z); pl.c.root.position.y = pl.pos.y; E.cam.y = pl.pos.y; } E.cam.snap = true; }
  try { scatterPowers(); E.settle(); } catch (e) { console.error(e); }
  tickerId = P.id; setTicker();
  $('title').classList.add('hidden'); $('hud').classList.remove('hidden');
  $('detBox').classList.toggle('hidden', P.stealth === false);
  $('cross').classList.toggle('hidden', !P.crosshair);
  $('goal').classList.remove('hidden'); $('timer').classList.remove('hidden'); $('mini').classList.toggle('hidden', !P.mini);
  applyControls(P);
  updHUD(); updTimerHUD();
  M.play(P.music, 0.35);
  showIntro(P);
}
// ---- controls per map: which actions exist here, the icon that says what each one does on this map, its label and keys
const SVG = (d) => '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>';
const EMO = (e) => '<span class="emo" aria-hidden="true">' + e + '</span>';
const TICON = {}; for (const k of ['talk', 'crouch', 'car', 'bike', 'violin', 'drone', 'mega', 'phone', 'jump', 'pause', 'cam']) TICON[k] = UI.icon(k); Object.assign(TICON, {sprint:UI.icon('run'), extinguish:UI.icon('ext'), squirt:UI.icon('drop'), kick:UI.icon('ball'), stove:UI.icon('pan')});
const KEYS = {talk:'E', crouch:'C', sprint:'Shift', use:'F', fire:'R', mega:'Q', jump:'␣', phone:'T'};
const PAD = {talk:'Ⓧ', crouch:'Ⓑ', sprint:'RB', use:'Ⓨ', fire:'RT', mega:'LB', jump:'Ⓐ', phone:'—'};
function controlsOf(P) { // the actions this map uses, each with the icon and label for what it does here
  const list = (P.touch || ['talk', 'crouch', 'sprint', 'mega']).slice(), ic = P.touchIcons || {}, lab = P.touchLabels || {};
  if (P.touchJump !== false && !list.includes('jump') && !['delhi', 'geneva', 'ba'].includes(P.id)) list.push('jump');
  if (P.id !== 'delhi' && !list.includes('phone')) list.push('phone');
  const act = T('ui.act') || {}, label = (k) => lab[k] ? (act[lab[k]] || lab[k]) : k === 'mega' ? act.mega : k === 'jump' ? act.jump : k === 'phone' ? act.phone : T('ui.' + k);
  return list.map(k => ({k, ik:ic[k] || (k === 'use' ? 'car' : k === 'fire' ? 'kick' : k), icon:TICON[ic[k] || (k === 'use' ? 'car' : k === 'fire' ? 'kick' : k)] || TICON.talk, label:label(k)}));
}
function applyControls(P) {
  const C = controlsOf(P), on = new Set(C.map(c => c.k));
  ['talk', 'crouch', 'sprint', 'use', 'fire', 'mega', 'jump', 'phone'].forEach(k => { const b = $('t' + k[0].toUpperCase() + k.slice(1)); if (!b) return; b.classList.toggle('hidden', !on.has(k)); const c = C.find(x => x.k === k); if (c) { b.innerHTML = c.icon; b.setAttribute('aria-label', c.label); b.title = c.label; } });
  $('tPause').innerHTML = TICON.pause; $('tCam').innerHTML = TICON.cam;
}
function controlsLine(P) { // intro card: the same list, with the keys (or the icons on a phone)
  return controlsOf(P).map(c => '<span class="ck">' + c.icon + '<b>' + esc(c.label) + '</b>' + (isTouch ? '' : ' <kbd>' + (GP.connected ? PAD[c.k] : KEYS[c.k]) + '</kbd>') + '</span>').join('');
}
function showIntro(P) {   // maps with P.cine: a TV-news intro first (skippable), then the briefing card
  if (!E.quickStart && P.cine && window.CINE) { try { CINE.news(P, () => showIntroCard(P)); return; } catch (err) { console.error(err); CINE.end && CINE.end(); } }
  showIntroCard(P);
}
function showIntroCard(P) {
  if (E.quickStart) { E.quickStart = false; closeOvl(); E.state = 'play'; if (isTouch) $('touch').classList.remove('hidden'); jingle('cine_whoosh'); return; }
  E.state = 'intro';
  const img = portrait(P.id, P.hero);
  ovl(`<div class="card"><div class="hd"><span>${esc(fmt(T('ui.phase'), {n:E.phaseIdx + 1}))} · ${esc(T('ui.mission'))} · ${esc(T('ui.' + E.diff))}</span><span>WORLD NEWS</span></div>
    <div class="bd"><div class="intro"><img src="${img}" alt=""><div>
      <h2>${esc(T(P.id + '.city'))}</h2>
      <div class="hn">${esc(T('ui.hero'))}: <b>${esc(T(P.id + '.hero'))}</b> — ${esc(T(P.id + '.heroDesc'))}</div>
      <ul>${T(P.id + '.intro').map(s => '<li>' + esc(s) + '</li>').join('')}</ul>
      <div class="ctl">⏱ ${(t => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'))(Math.round((P.time || 300) * E.cfg().time / 5) * 5)} · ❤️❤️❤️ · ${esc(T('ui.lives'))} ×${E.lives}${isTouch ? '' : ' · ⏸ Enter / Start'}</div><div class="ctl">🏆 ${esc(T('ui.score.hint'))}${SCORE.best(P.id) ? ' · ' + esc(T('ui.score.best')) + ': <b>' + SCORE.num(SCORE.best(P.id)) + '</b>' : ''}</div><div class="ctls">${controlsLine(P)}</div>
    </div></div></div>
    <div class="ft"><button class="btn" id="goBtn">${esc(T('ui.play'))}</button></div></div>`);
  $('goBtn').onclick = () => { closeOvl(); if (P.openUpdate) return startOpening(P); E.state = 'play'; if (isTouch) $('touch').classList.remove('hidden'); jingle('cine_whoosh'); };
}
// opening cutscene of a phase (P.openStart / P.openUpdate / P.openEnd, P.openDur s): HUD hidden, any key, click or tap skips it
function startOpening(P) {
  E.state = 'opening'; E.openT = 0; ['hud', 'mini', 'goal', 'timer'].forEach(i => $(i) && $(i).classList.add('hidden')); E.prompt.style.display = 'none';
  const sk = $('skipCine') || document.body.appendChild(Object.assign(document.createElement('div'), {id:'skipCine'}));
  sk.style.cssText = 'position:fixed;right:18px;bottom:16px;padding:6px 12px;border-radius:14px;background:rgba(0,0,0,.45);color:#fff;font:600 13px system-ui,sans-serif;z-index:30;pointer-events:none';
  sk.textContent = '⏭ ' + T('ui.skipCine'); sk.style.display = '';
  const skip = e => { if (E.state === 'opening' && E.openT > 0.6) endOpening(P); };
  E._skipCine = skip; ['keydown', 'pointerdown'].forEach(ev => addEventListener(ev, skip, true));
  P.openStart && P.openStart();
}
function endOpening(P) {
  if (E.state !== 'opening') return; ['keydown', 'pointerdown'].forEach(ev => removeEventListener(ev, E._skipCine, true));
  $('skipCine').style.display = 'none'; P.openEnd && P.openEnd();
  $('hud').classList.remove('hidden'); $('goal').classList.remove('hidden'); $('timer').classList.remove('hidden'); $('mini').classList.toggle('hidden', !P.mini);
  E.cam.snap = true; E.state = 'play'; if (isTouch) $('touch').classList.remove('hidden'); jingle('cine_whoosh');
}
// overtime: in the phases that end the moment the goal is met, the player may keep going (22/20, 23/20...) and end it with the button, X, the pause menu or when the clock runs out
const PADDN = '<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" opacity=".75"/><path d="M9.8 15.4h4.4V20.600H9.8z" fill="currentColor"/></svg>';
function otBar(on) {
  let b = $('otBar'); if (!b) { if (!on) return; b = document.createElement('div'); b.id = 'otBar'; document.body.appendChild(b); }
  if (on) { const pad = GP.connected, key = pad ? `<kbd class="pd">${PADDN}</kbd><em>${esc(T('ui.otHold'))}</em>` : isTouch ? '' : '<kbd>X</kbd>'; b.dataset.pad = pad ? 1 : 0;
    b.innerHTML = `<span>${UI.icon('cup')}${esc(T('ui.score.otMsg'))}</span><button class="btn" id="otEnd"><i></i><b>${esc(T('ui.score.otEnd'))}</b>${key}</button>`; $('otEnd').onclick = () => E.endMission(); }
  b.style.display = on ? 'flex' : 'none'; E._otHold = 0;
}
// on a gamepad: hold D-pad down (or View / Share) for half a second; the button fills up while it is held. The hint follows the device in use
E.otPad = (held, dt) => { const b = $('otBar'); if (!E.ot || !b) return; if ((b.dataset.pad === '1') !== GP.connected) otBar(true);
  const was = E._otHold || 0; E._otHold = held ? was + dt : 0; if (was !== E._otHold) { const i = b.querySelector('#otEnd i'); if (i) i.style.transform = 'scaleX(' + Math.min(1, E._otHold / 0.55) + ')'; } if (E._otHold >= 0.55) { E._otHold = 0; E.endMission(); } };
E.endMission = () => { if (E.state === 'play' && E.ot) E.complete(true); };
E.goalMet = () => { const P = E.phase; return P.goalMet ? !!P.goalMet() : false; };
E.complete = (force) => {
  if (E.state !== 'play') return;
  if (!force && E.ot) return;   // goal already met: the player decides when to stop
  if (!force && E.phase.overtime && E.timeLeft > 15) { E.ot = true; otBar(true); toast('🏆 ' + T('ui.score.otToast'), 3.5); jingle('ui_goal_met'); updHUD(); return; }
  otBar(false);
  try { E.lastScore = SCORE.calc(); E.lastRec = E.testRun ? null : SCORE.record(E.phaseIdx, E.lastScore); }   /* a test run keeps no record */ catch (err) { console.error(err); E.lastScore = null; }
  { let L = E.lives, msg = ''; if (E.hits === 0) { L++; msg = T('ui.pw.flawless'); } if ((E.phaseIdx + 1) % 3 === 0) { L++; msg = msg || T('ui.pw.third'); } E.carryLives = clamp(L, 3, 5); if (msg && E.carryLives > E.lives) E.later(() => { toast('💚 ' + msg, 3.2); S('ui_life_up'); }, 1500); }
  E.state = 'outro'; E.outroT = 0; E.prompt.style.display = 'none'; S('ui_mission_complete', {duck:0.6, must:true}); S('crowd_cheer', {delay:0.7});
  $('detBox').classList.add('hidden'); $('timer').classList.add('hidden'); $('goal').classList.add('hidden'); $('mini').classList.add('hidden'); $('touch').classList.add('hidden'); $('cross').classList.add('hidden');
  E.voters.forEach(v => v.el.style.display = 'none');
  if (E.player.vehicle && !E.phase.keepVehicle) { E.player.vehicle = null; E.player.c.root.visible = true; }
  E.player.anim = null;
  E.phase.outroStart && E.phase.outroStart();
  // every convinced citizen celebrates waving the national flag
  if (E.phase.flag) E.voters.forEach(v => { if (v.converted && v.c && !v.c.instr && !v.noFlag) { giveFlag(v.c, E.phase.flag); if (!v.custom) v.mode = 'flag'; } });
  M.play(E.phase.music, 1);
};
function afterNews() {
  if (E.testRun) { location.reload(); return; }   // a test entry from the chapter menu ends here
  const i = E.phaseIdx;
  if (i >= PHASES.length - 1) { if (window.CINE && CINE.finale) { try { const o = $('ovl'); o.classList.add('hidden'); o.innerHTML = ''; CINE.finale(() => { try { if (CINE.wrap) return CINE.wrap(showFinal); } catch (err) { console.error(err); CINE.end && CINE.end(); } showFinal(); }); return; }   /* the video call, then the closing broadcast, then the score card */ catch (err) { console.error(err); CINE.end && CINE.end(); } } showFinal(); return; }
  unlocked.add(i + 1);
  const pw = PW_OF[i + 1];
  ovl(`<div class="card" style="max-width:520px"><div class="hd"><span>${esc(T('ui.saveTitle'))}</span><span>WORLD NEWS</span></div>
    <div class="bd">${E.lastScore ? SCORE.panel(E.lastScore, E.lastRec) : ''}<p>${esc(T('ui.saveText'))}</p><div class="savebox">${esc(T('ui.nextPw'))}<br><b>${pw}</b></div><div class="pwmsg" id="svMsg"></div></div>
    <div class="ft"><button class="btn alt" id="svNo">${esc(T('ui.noSaveBtn'))}</button><button class="btn" id="svYes">${esc(T('ui.saveBtn'))}</button></div></div>`);
  if (E.lastScore) { for (let k = 0; k < E.lastScore.stars; k++) S('ui_star', {delay:0.35 + k * 0.32}); if (E.lastRec && E.lastRec.isBest) S('ui_new_record', {delay:0.5 + E.lastScore.stars * 0.32}); }   // the score card's stars ring in one by one
  const go = () => callNext(i);
  $('svYes').onclick = () => { $('svYes').disabled = $('svNo').disabled = true; const ok = writeSave(i + 1); $('svMsg').style.color = ok ? '#00a651' : '#d6001c'; $('svMsg').textContent = ok ? T('ui.saved') : T('ui.saveFail'); jingle(); setTimeout(go, 900); };
  $('svNo').onclick = () => { $('svYes').disabled = $('svNo').disabled = true; go(); };
}
function callNext(i) {
  const P = PHASES[i], N = PHASES[i + 1];
  if (P.cine && window.CINE) { try { const o = $('ovl'); o.classList.add('hidden'); o.innerHTML = ''; CINE.call(i, () => startPhase(i + 1)); return; } catch (err) { console.error(err); CINE.end && CINE.end(); } }
  E.showCall({mode:P.callMode, subject:T('calls.' + P.id + 'Subject'),
    a:{name:T(P.id + '.hero'), img:portrait(P.id, P.hero)}, b:{name:T(N.id + '.hero'), img:portrait(N.id, N.hero)},
    lines:T('calls.' + P.id)}, () => startPhase(i + 1));
}
function showFinal() {
  E.state = 'final';
  const heroes = PHASES.map((P, k) => (k === Math.ceil(PHASES.length / 2) ? '<span style="flex-basis:100%;height:0"></span>' : '') + `<div><img src="${portrait(P.id, P.hero)}" alt="">${esc(T(P.id + '.hero'))}<br><small>${esc(T(P.id + '.city'))}</small></div>`).join('');   // two rows: 5 above, 4 below
  ovl(`<div class="card news"><div class="hd"><span>WORLD NEWS</span><span>THE END OF THE WORLD TOUR</span></div><div class="bd"><div class="tv">
    <div class="por">${heroes}</div><div class="kick">${esc(T('ui.finalKicker'))}</div>
    <div class="big"><h2>${esc(T('ui.finalTitle'))}</h2><p>${esc(T('ui.finalLine'))}</p></div></div>
    ${SCORE.tourTable()}<p style="margin-top:12px;font-weight:600">${esc(T('ui.thanks'))}</p><div class="fic">${esc(T('ui.fiction'))}</div></div>
    <div class="ft"><button class="btn alt" id="fMenu">${esc(T('ui.menu'))}</button><button class="btn" id="fAgain">${esc(T('ui.replay'))}</button></div></div>`);
  S('cine_finale_applause', {duck:0.3});
  $('fMenu').onclick = () => location.reload();
  $('fAgain').onclick = () => startPhase(0);
}
E.gameOver = (reason) => {
  if (E.state === 'over') return;
  if (E.state === 'play' && (E.ot || E.goalMet())) { E.complete(true); return; }   // the goal was already met: the mission is won, the losses only cost points
  otBar(false);
  E.state = 'over'; if (E.player.c) E.react(E.player.c, 'defeat', 600); for (const v of E.voters || []) if (v.c) E.react(v.c, 'sad', 600, Math.random()); closeDialog(true); $('touch').classList.add('hidden'); E.prompt.style.display = 'none';
  S('ui_game_over', {duck:0.7, must:true}) || sfx(300, 0.6, 'sawtooth', 0.06, 80);
  const P = E.phase, ck = E.testRun !== 'match' && P && P.retryCheckpoint && P.retryCheckpoint();   // a map can offer to start again from a checkpoint
  ovl(`<div class="card"><div class="hd"><span>${esc(T('ui.overTitle'))}</span><span>WORLD NEWS</span></div>
    <div class="bd"><h2 class="osw" style="font-size:30px">${esc(T('ui.overTitle'))}</h2><p style="margin-top:6px">${esc(T(reason === 'time' ? 'ui.overTime' : 'ui.overLives'))}</p></div>
    <div class="ft"><button class="btn alt" id="oMenu">${esc(T('ui.menu'))}</button>${ck ? `<button class="btn alt" id="oRetry">${esc(T('ui.restart'))}</button><button class="btn" id="oCk">${esc(ck)}</button>` : `<button class="btn" id="oRetry">${esc(T('ui.retry'))}</button>`}</div></div>`);
  $('oRetry').onclick = () => E.testRun === 'match' ? E.restart() : startPhase(E.phaseIdx);
  if (ck) $('oCk').onclick = () => { P._fromCheckpoint = true; E.quickStart = true; startPhase(E.phaseIdx); };   // the map starts over already at its checkpoint (e.g. the football match), no intro
  $('oMenu').onclick = () => location.reload();
};

// ------------------------------------------------ main loop
const clock = new THREE.Clock();
function update(dt) { if (E.curtain()) return; update2(dt); if (isTouch) MOB.tick(dt); }
function update2(dt) {
  const P = E.phase; E.time += dt;
  pollGamepad(dt);
  SFX.update(dt);
  if (E.state === 'pause') { engineSound(null, 0); return; }
  if (P && P.always) P.always(dt); DRESS.step(dt);
  updPools(dt); updMegaFx(dt); updVehFx(dt); updPowers(dt);
  if (E.sky) { E.sky.sky.position.copy(camera.position); E.sky.clouds.forEach((c, i) => { c.position.x += dt * (1.5 + i % 3); if (c.position.x > 700) c.position.x = -700; }); }
  if (E.grace > 0) E.grace -= dt;
  if (E.state === 'title') {
    E.grace = 99; P.titleCam(dt, E.time); updEnemies(dt); updVoters(dt); if (E.player.c) animChar(E.player.c, dt, 0, 'idle');
  } else if (E.state === 'play') {
    E.timeLeft -= dt; updTimerHUD();
    if (E.timeLeft <= 0) { E.timeLeft = 0; if (E.ot || E.goalMet()) { E.complete(true); return; } if (!(P.onTimeUp && P.onTimeUp())) E.gameOver('time'); return; } // goal met and the clock runs out: the mission is still won (no time bonus) // a phase may turn time-up into a win (a match won on the clock)
    updPlayer(dt); if (E.state !== 'play') return;
    updEnemies(dt); if (E.state !== 'play') return;
    updVoters(dt);
    P.update && P.update(dt);
    const pr = E.prompt; pr.style.display = 'none';
    let custom = P.prompt ? P.prompt() : null;
    if (E.player.anim) custom = null;
    else if (custom) { { if (pr._t !== custom.text) { pr._t = custom.text; pr.innerHTML = UI.prompt(custom.text); } } E.place(pr, custom.x, custom.y, custom.z); }
    else {
      const pv = E.player.vehicle, v = E.nearestVoter(pv ? pv.radius + 3.4 : 2.9);
      if (v && v.cool <= 0) { const tx = (GP.connected ? 'Ⓧ ' : isTouch ? '💬 ' : '[E] ') + T('ui.talk') + (v.data.type ? ' · ' + typeName(v.data.type) : ''); if (pr._t !== tx) { pr._t = tx; pr.innerHTML = UI.prompt(tx); } E.place(pr, v.pos.x, v.c.root.position.y + 2.6, v.pos.z); }
      else if (!pv && E.vehicles.length) {
        for (const veh of E.vehicles) if (!veh.noEnter && veh.pos.distanceTo(E.player.pos) < 4.2) { const tx = (GP.connected ? 'Ⓨ ' : isTouch ? '🚲 ' : '[F] ') + T(veh.rider ? 'ui.ride' : 'ui.enter'); if (pr._t !== tx) { pr._t = tx; pr.innerHTML = UI.prompt(tx); } E.place(pr, veh.pos.x, (veh.g ? veh.g.position.y : 0) + 2.4, veh.pos.z); break; }
      }
    }
    if (!E.player.anim) placeCamera(dt);
    UI.detect(E.det, E.player.hidden);
    drawMini();
  } else if (E.state === 'downhill') {
    DOWNHILL.update(dt);
  } else if (E.state === 'dronerace') {
    DRONERACE.update(dt);
  } else if (E.state === 'mini') {
    MINI.update(dt);
  } else if (E.state === 'opening') {
    E.openT += dt; updVoters(dt); P.openUpdate(dt, E.openT); if (E.openT > (P.openDur || 8)) endOpening(P);
  } else if (E.state === 'cine') {
    CINE.update(dt);
  } else if (E.state === 'over') {   // behind the card: the hero takes the defeat, the people around too
    updVoters(dt); if (E.player.c && !E.player.vehicle) { E.player.c.root.position.copy(E.player.pos); animChar(E.player.c, dt, 0, 'idle'); }
  } else if (E.state === 'dialog' || E.state === 'intro') {
    if (E.state === 'dialog') E.updDlgLock(dt);
    updVoters(dt); for (const e of E.enemies) animChar(e.c, dt, 0, e.converted ? 'idle' : e.mode);
    if (E.player.c && !E.player.vehicle) animChar(E.player.c, dt, 0, E.player.mode);
    placeCamera(dt);
  } else if (E.state === 'outro' || E.state === 'news' || E.state === 'call' || E.state === 'final') {
    E.outroT += dt; updVoters(dt);
    P.outroUpdate && P.outroUpdate(dt, E.outroT);
    if (E.state === 'outro' && E.outroT > (E.testRun === 'mini' ? 1.2 : P.outroDur || 7) && !E.newsShown) { E.newsShown = true;
      const mg = window.MINI && MINI.OF[P.id], toNews = () => { E.state = 'outro'; E.showNews(P.news(), afterNews); };
      if (mg && MINI.defs[mg] && !E.mgPassed) { E.mgPassed = true; try { MINI.start(mg, toNews); } catch (err) { console.error(err); toNews(); } }   // the epilogue played inside the map (js/mini.js), then the news
      else
      if (P.id === 'china' && window.DRONERACE && !E.drPassed) {   // the Tangshan epilogue: Zhao Feng's drone race, then the news
        E.drPassed = true; const CP = P; try { DRONERACE.play(() => { const ll = DRONERACE.lastLin; E.phase = Object.assign({}, CP, {outroUpdate:null}, ll ? {focus:ll.root.position.clone()} : {}); E.state = 'outro'; E.showNews(CP.news(), afterNews); }); } catch (err) { console.error(err); ['cnCall', 'cnUI'].forEach(id => { const cc = document.getElementById(id); if (cc) cc.remove(); }); E.showNews(CP.news(), afterNews); } }
      else { ['cnCall', 'cnUI'].forEach(id => { const cc = document.getElementById(id); if (cc) cc.remove(); }); const news = () => { E.state = 'outro'; E.showNews(P.news(), afterNews); }; if (P.epilogue) { try { P.epilogue(news); } catch (err) { console.error(err); CINE.end && CINE.end(); if (E.state !== 'news') news(); } } else news(); } }
  }
  const f = E.state === 'mini' && MINI.S && MINI.S.focus ? MINI.S.focus : ['outro', 'news', 'call', 'final'].includes(E.state) ? (P.focus || E.player.pos) : (E.player.vehicle ? E.player.vehicle.pos : E.player.pos);
  if (E.sky) {   // the shadow camera follows the player in whole shadow-map texels (84 m / 2048 px), so the shadows of the still world don't swim as she moves
    const L = E._sunL || (E._sunL = (() => { const m = new THREE.Matrix4().lookAt(new THREE.Vector3(40, 80, -50), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)); return {X:new THREE.Vector3().setFromMatrixColumn(m, 0), Y:new THREE.Vector3().setFromMatrixColumn(m, 1), p:new THREE.Vector3()}; })());
    const tx = 84 / SHPX, p = L.p.set(f.x, 0, f.z), a = p.dot(L.X), b = p.dot(L.Y); p.addScaledVector(L.X, Math.round(a / tx) * tx - a).addScaledVector(L.Y, Math.round(b / tx) * tx - b);
    E.sky.sun.position.set(p.x + 40, p.y + 80, p.z - 50); E.sky.sun.target.position.copy(p); }
  if (E.cam.shake > 0) { E.cam.shake -= dt; camera.position.x += (Math.random() - 0.5) * E.cam.shake; camera.position.y += (Math.random() - 0.5) * E.cam.shake; }
  if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) $('toast').classList.remove('show'); }
  if (factTimer > 0) { factTimer -= dt; if (factTimer <= 0) $('fact').classList.remove('show'); }
  // waving flags
  scene.traverse && 0;
}
function loop() {
  const dt = Math.min(clock.getDelta(), 0.05);
  try { update(dt); } catch (err) { console.error(err); if (!loop.warned) { loop.warned = true; try { toast('⚠ ' + String(err && err.message || err).slice(0, 90), 6); } catch (e2) {} } }
  requestAnimationFrame(loop);
  try {
  if ((shadowTick & 7) === 0) { // character LOD: drop facial details far away, cull distant crowds
    let nAct = 0; for (const c of ALLCHARS) if (c.root.parent) nAct++;
    const k = clamp(70 / Math.max(1, nAct), 0.6, 1); // big crowds (Paris) get tighter LOD distances
    for (const c of ALLCHARS) { if (!c.root.parent || c.keepLod) continue;
      c.root.getWorldPosition(tmpV); const d = tmpV.distanceTo(camera.position), near = d < 20 * k, mid = d < 38 * k, sh = d < 34 * k || c === E.player.c;
      if (near !== c.lodNear) { c.lodNear = near; c.detail.forEach(m => m.visible = near); }
      if (mid !== c.lodMid) { c.lodMid = mid; c.mid.forEach(m => m.visible = mid); }
      if (sh !== c.lodShadow) { c.lodShadow = sh; c.casters.forEach(m => m.castShadow = sh); }
      if (c !== E.player.c) { c.body.visible = d < 125; if (c.glbScene) c.glbScene.visible = c.body.visible; } }
    vxLOD(camera.position, tmpV);
  }
  { const pv = E.player && E.player.vehicle, fast = pv && Math.abs(pv.vF || 0) > 0.4;   // shadows refresh every other frame; every frame while she drives, or the car's own shadow lags a frame behind it and shudders
    if ((shadowTick++ & 1) === 0 || fast) renderer.shadowMap.needsUpdate = true; }
  if (!(window.CINE && CINE.fullscreen && CINE.fullscreen()) && !((E.state === 'mini' || (E.state === 'pause' && E._pz && E._pz.state === 'mini')) && MINI.render())) FXP.render();
  if (window.CINE && CINE.active()) CINE.render();
  if (E.state === 'opening' && E.phase && E.phase.openRender) E.phase.openRender();   /* a second picture over the first: the video call on the phone */
  if (E.wantShot) { try { E.shot = canvas.toDataURL('image/jpeg', 0.85); } catch (e) { E.shot = null; } E.wantShot = false; }
  } catch (err) { console.error(err); }
}

// ------------------------------------------------ boot: title shows Copacabana live
(function boot() {
  E.phase = PHASES[0]; E.phaseIdx = 0;
  if (typeof VM !== 'undefined') VM.ctx = null; PHASES[0].sky.look = 'rio'; newScene(PHASES[0].sky); PHASES[0].build(); flushBake(); FXP.enrich(); try { DRESS.start('rio'); } catch (err) { console.error(err); } E.state = 'title';   // the title backdrop keeps the light procedural plants
  applyLang();
  $('startBtn').onclick = () => begin(selected, true);
  // opening theme: loaded at once, started straight away when the browser allows it, otherwise at the first click, tap or key press
  M.preload('news');
  const unlock = () => { M.init(); if (!M.ctx) return; const go = () => { if (E.state === 'title') M.play('news', 0.4); if (M.ctx.state === 'running' && (M.playing() || E.state !== 'title')) ['pointerdown', 'keydown', 'touchend'].forEach(ev => document.removeEventListener(ev, unlock, true)); };
    if (M.ctx.state === 'suspended') M.ctx.resume().then(go, () => {}); else go(); };
  ['pointerdown', 'keydown', 'touchend'].forEach(ev => document.addEventListener(ev, unlock, true));
  unlock(); setTimeout(() => { if (E.state === 'title' && !M.playing()) toast('🔊 ' + T('ui.tapSound'), 4); }, 1500);
  window.addEventListener('gamepadconnected', () => { M.init(); if (E.state === 'title' && M.ctx) M.play('news', 0.4); });
  loop();
})();
E.restart = () => { E.quickStart = true; if (E.testRun === 'match') E.phase._fromCheckpoint = true;   /* the football test always starts at the kick-off */ startPhase(E.phaseIdx); };   // restart from the pause menu: straight back into play, no intro card and no opening cutscene
$('optBtn').onclick = () => E.showOptions(() => { closeOvl(); E.state = 'title'; renderTitle(); });
window.EOWT = {E, startPhase, PHASES, setLang, unlocked, renderTitle, afterNews, showFinal};
