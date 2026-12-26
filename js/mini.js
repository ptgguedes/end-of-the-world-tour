'use strict';
const SFX_PLAY = (n, o) => S(n, o);   // the shared sound player, reachable where a local S (the session) hides it
/* =====================================================================
   MINI — the common frame of the three epilogues played inside their own maps:
   the last fire front (Amazon), the vote from orbit (Houston), the giantess of the Rambla (Barcelona).
   A game is a definition: build(S) dresses the map, story/after are short films, run(S, dt, I) is the play,
   reset(S) puts everything back for a new try. The frame gives them the films, the rules card, the countdown,
   the HUD, keyboard / gamepad / touch input, pause, win and lose, and hands the map back to the news.
   ===================================================================== */
const MINI = (() => {
  const defs = {}, OF = {amazon:'front', houston:'orbit', barcelona:'castell'}, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = x => { x = cl(x, 0, 1); return x * x * (3 - 2 * x); };
  let S = null, onDone = null; const PV = {prev:[]}, AD = {};
  const TX = (k, o) => { const v = T('mini.' + (S ? S.id : '') + '.' + k); return o ? fmt(v, o) : v; }, TC = (k) => T('mini.' + k), $m = (i) => S && S.ui && S.ui.querySelector('#' + i);
  const HINT = () => isTouch ? 'touch' : GP.connected ? 'pad' : 'keys';
  // ---------------------------------------------------------------- the HUD: a broadcast look in the map's own colour
  function hud() {
    const A = S.def.accent, el = document.createElement('div'); el.id = 'mgUI'; el.style.setProperty('--ac', A[0]); el.style.setProperty('--ac2', A[1]);
    el.innerHTML = `<style>
      #mgUI{position:fixed;inset:0;z-index:24;pointer-events:none;color:#fff;font-family:Inter,system-ui,sans-serif;overflow:hidden;--pad:max(14px,env(safe-area-inset-left,0px))}
      #mgUI .gl{background:linear-gradient(180deg,rgba(14,18,28,.78),rgba(8,10,18,.86));border-radius:12px;box-shadow:0 8px 26px rgba(0,0,0,.35),inset 0 1px 0 rgba(255,255,255,.12),inset 0 0 0 1px rgba(255,255,255,.07)}
      #mgUI .os{font-family:Oswald,'Arial Narrow',sans-serif;font-weight:700;letter-spacing:.03em}
      #mgUI .bar{height:9px;border-radius:6px;background:rgba(255,255,255,.16);overflow:hidden;position:relative}#mgUI .bar>i{position:absolute;inset:0 auto 0 0;border-radius:6px;background:linear-gradient(90deg,var(--ac),var(--ac2));transition:width .15s linear}
      #mgTop{position:absolute;left:var(--pad);top:14px;display:flex;flex-direction:column;gap:8px;align-items:flex-start;max-width:min(38vw,360px);transition:opacity .4s}
      #mgAct{padding:8px 14px 9px;border-left:4px solid var(--ac)}#mgAct small{display:block;font:700 10px Inter;letter-spacing:.2em;color:var(--ac2);text-transform:uppercase;margin-bottom:2px}#mgAct b{font:600 clamp(12px,1.35vw,15px)/1.3 Inter}
      #mgLives{font-size:18px;letter-spacing:3px;padding:5px 11px}#mgLives span{transition:opacity .3s,filter .3s}
      #mgRight{position:absolute;right:max(14px,env(safe-area-inset-right,0px));top:14px;display:flex;flex-direction:column;gap:8px;align-items:flex-end;transition:opacity .4s}
      #mgMid{position:absolute;left:50%;top:14px;transform:translateX(-50%);transition:opacity .4s}
      #mgLine{position:absolute;left:50%;bottom:calc(11vh + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:none;max-width:min(80vw,760px);padding:10px 18px 11px;text-align:center;font:600 clamp(13px,1.75vw,18px)/1.42 Inter}#mgLine b{display:block;font:700 11px Inter;letter-spacing:.16em;color:var(--ac2);text-transform:uppercase;margin-bottom:2px}
      #mgMsg{position:absolute;left:50%;top:23%;transform:translateX(-50%);opacity:0;text-align:center;font-size:clamp(19px,3vw,34px);text-shadow:0 3px 16px rgba(0,0,0,.7),0 0 2px rgba(0,0,0,.6);transition:opacity .25s,transform .25s;max-width:86vw}
      #mgCount{position:absolute;left:50%;top:42%;transform:translate(-50%,-50%);font-size:clamp(80px,15vw,180px);text-shadow:0 8px 34px rgba(0,0,0,.6);opacity:0}
      #mgUI .lb{position:absolute;left:0;right:0;height:0;background:#000;transition:height .7s cubic-bezier(.3,.8,.3,1)}#mgUI.film .lb{height:9vh}#mgUI.film #mgTop,#mgUI.film #mgRight,#mgUI.film #mgMid,#mgUI.film #mgBtns,#mgUI.film #mgPause,#mgUI.film .own{opacity:0!important}#mgUI.mgcd #mgTop,#mgUI.mgcd #mgRight,#mgUI.mgcd #mgMid,#mgUI.mgcd #mgBtns,#mgUI.mgcd .own{opacity:0!important}
      #mgTitle{position:absolute;left:0;right:0;top:24%;text-align:center;opacity:0;transition:opacity .9s}#mgTitle .k{font:700 clamp(11px,1.5vw,15px) Inter;letter-spacing:.36em;color:var(--ac2)}#mgTitle .t{font-size:clamp(34px,6.6vw,80px);line-height:1.05;margin-top:8px;text-shadow:0 6px 28px rgba(0,0,0,.65)}
      #mgFade{position:absolute;inset:0;background:#000;opacity:1;transition:opacity .6s}#mgSkip{position:absolute;right:18px;bottom:14px;padding:7px 20px 7px 16px;background:var(--pan,rgba(10,14,24,.86));clip-path:polygon(9px 0,100% 0,calc(100% - 9px) 100%,0 100%);font:600 12.5px Inter,sans-serif;display:none}
      #mgCard{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.97);width:min(92vw,680px);max-height:92vh;overflow:auto;opacity:0;transition:opacity .4s,transform .4s;padding:0 0 18px;pointer-events:none}#mgCard.on{opacity:1;transform:translate(-50%,-50%);pointer-events:auto}
      #mgCard .hd{display:flex;justify-content:space-between;padding:9px 18px;border-radius:12px 12px 0 0;background:linear-gradient(90deg,var(--ac),var(--ac2));font:700 11px Inter;letter-spacing:.18em;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.35)}
      #mgCard h2{margin:14px 22px 2px;font-size:clamp(24px,4vw,38px);line-height:1.1}#mgCard p{margin:4px 22px 12px;font:500 clamp(13px,1.6vw,16px)/1.45 Inter;color:#dfe6f2}
      #mgCard .st{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:0 22px}#mgCard .st div{background:rgba(255,255,255,.06);border-radius:10px;padding:10px 10px 11px;text-align:center;font:600 clamp(11px,1.3vw,13px)/1.35 Inter}#mgCard .st i{display:block;font:normal 28px/1.2 system-ui;margin-bottom:4px}
      #mgCard .ks{display:flex;flex-wrap:wrap;gap:8px 16px;justify-content:center;margin:14px 22px 0;font:600 clamp(11px,1.35vw,13px) Inter}#mgUI kbd{display:inline-block;min-width:20px;padding:3px 7px;margin-right:5px;border-radius:6px;background:#f3f5f9;color:#141822;font:700 12px Inter;text-align:center;box-shadow:0 2px 0 #aab2c2}
      #mgUI kbd.pa{background:#2f9e44;color:#fff;border-radius:50%;box-shadow:none}#mgUI kbd.pb{background:#e03131;color:#fff;border-radius:50%;box-shadow:none}#mgUI kbd.px{background:#1c7ed6;color:#fff;border-radius:50%;box-shadow:none}
      #mgCard button{pointer-events:auto}#mgGo{display:block;margin:16px auto 0;padding:11px 30px;border:0;border-radius:10px;background:linear-gradient(90deg,var(--ac),var(--ac2));color:#fff;font:700 17px Oswald,sans-serif;letter-spacing:.06em;cursor:pointer;box-shadow:0 6px 18px rgba(0,0,0,.35)}
      #mgBtns{position:absolute;right:max(16px,env(safe-area-inset-right,0px));bottom:calc(16px + env(safe-area-inset-bottom,0px));display:flex;gap:12px;align-items:flex-end;transition:opacity .4s}
      #mgBtns .hk{padding:7px 13px 7px 9px;font:600 13px Inter;display:flex;align-items:center;gap:4px}#mgBtns .hk.on{box-shadow:inset 0 0 0 2px var(--ac2)}
      #mgBtns .tb{pointer-events:auto;width:clamp(62px,16vh,84px);height:clamp(62px,16vh,84px);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;font:700 10px Inter;text-align:center;border:3px solid rgba(255,255,255,.75);background:rgba(20,24,34,.55);user-select:none;-webkit-user-select:none;touch-action:none}#mgBtns .tb i{font:normal 26px/1.1 system-ui}#mgBtns .tb.on{background:var(--ac);transform:scale(.94)}
      #mgPause{pointer-events:auto;position:absolute;right:max(22px,env(safe-area-inset-right,0px));bottom:calc(clamp(62px,16vh,84px) + 34px + env(safe-area-inset-bottom,0px));width:36px;height:36px;border-radius:50%;display:${isTouch ? 'flex' : 'none'};align-items:center;justify-content:center;background:rgba(10,14,24,.6);font-size:15px}
      @keyframes mgPop{0%{transform:scale(.1) rotate(-30deg);opacity:0}100%{transform:none;opacity:1}}
      #mgVig{position:absolute;inset:0;opacity:0;transition:opacity .2s;background:radial-gradient(ellipse at center,transparent 52%,var(--vg,rgba(200,20,20,.6)))}
      @media (max-height:460px){#mgAct b{font-size:12px}#mgTop{max-width:32vw}#mgLine{bottom:7vh;max-width:56vw;padding:7px 14px}#mgCard h2{margin-top:8px;font-size:22px}#mgCard p{margin-bottom:8px;font-size:12px}#mgCard .st div{padding:6px}#mgCard .st i{font-size:20px}#mgGo{margin-top:10px;padding:8px 24px}}
      </style>
      <div id="mgVig"></div><div id="mgOwn"></div>
      <div id="mgTop"><div id="mgAct" class="gl"><small></small><b></b></div><div id="mgLives" class="gl" style="display:none"></div></div><div id="mgMid"></div><div id="mgRight"></div>
      <div id="mgMsg" class="os"></div><div id="mgCount" class="os"></div><div id="mgBtns"></div><div id="mgPause">${UI.icon('pause')}</div>
      <div class="lb" style="top:0"></div><div class="lb" style="bottom:0"></div>
      <div id="mgTitle"><div class="k">${esc(TX('kicker'))}</div><div class="t os">${esc(TX('title'))}</div></div>
      <div id="mgLine" class="gl"></div>
      <div id="mgCard" class="gl"></div><div id="mgFade"></div><div id="mgSkip">${UI.icon('play')} ${esc(T('ui.skipCine'))}</div>`;
    document.body.appendChild(el); S.ui = el; buttons();
    $m('mgPause').addEventListener('pointerdown', e => { e.stopPropagation(); if (S.mode === 'run') pause(); });
  }
  const KEY = {keys:{a:'<kbd>␣</kbd>', b:'<kbd>E</kbd>', l:'<kbd>Q</kbd>', r:'<kbd>E</kbd>', move:'<kbd>W A S D</kbd>'}, pad:{a:'<kbd class="pa">A</kbd>', b:'<kbd class="px">X</kbd>', l:'<kbd>LB</kbd>', r:'<kbd>RB</kbd>', move:'<kbd>🕹 L</kbd>'}, touch:{a:'', b:'', l:'', r:'', move:'👆 '}};
  function buttons() { const box = $m('mgBtns'), h = HINT(); S.hint = h; box.innerHTML = ''; S.touch = {a:0, b:0, l:0, r:0}; S.btn = {};
    for (const [k, ic] of S.def.buttons) { const d = document.createElement('div'); S.btn[k] = d; if (h === 'touch') { d.className = 'tb'; d.dataset.k = k; { const mk = S.def.icons && S.def.icons[k], g = window.MOBI && mk && MOBI.svg(mk); d.innerHTML = (g || '<i>' + ic + '</i>') + '<span>' + esc(TX('btn_' + k)) + '</span>'; d.dataset.g = g ? MOBI.group(mk) : 'g'; } const set = v => e => { e.preventDefault(); e.stopPropagation(); if (v && !S.touch[k]) S.tap[k] = 1; S.touch[k] = v; d.classList.toggle('on', !!v); }; d.addEventListener('pointerdown', set(1)); for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) d.addEventListener(ev, set(0)); }
      else { d.className = 'hk gl'; d.innerHTML = KEY[h][k] + ic + ' ' + esc(TX('btn_' + k)); } box.appendChild(d); } }
  // ---------------------------------------------------------------- input
  const KM = {Space:'a', KeyE:'b', ShiftLeft:'b', ShiftRight:'b', KeyQ:'l'};
  const onKey = e => { if (!S || E.state !== 'mini') return; const c = e.code;
    if (S.mode === 'film' || S.mode === 'after') { if (!e.repeat) S.skipReq = true; e.preventDefault(); e.stopPropagation(); return; }
    if (S.mode === 'result') { if (!e.repeat && S.rt0 > 0.5 && (c === 'Enter' || c === 'Space' || c === 'NumpadEnter')) leave2(); e.preventDefault(); e.stopPropagation(); return; }
    if (S.mode === 'card') { if (!e.repeat && (c === 'Enter' || c === 'Space' || c === 'NumpadEnter')) go(); e.preventDefault(); e.stopPropagation(); return; }
    if (S.mode === 'run' || S.mode === 'count') { if (c === 'Escape' || c === 'KeyP' || c === 'Enter' || c === 'NumpadEnter') { if (!S.paused) pause(); e.preventDefault(); e.stopPropagation(); return; } if (!S.paused) { if (KM[c] && !e.repeat) S.tap[KM[c]] = 1; if (c === 'KeyE' && !e.repeat) S.tap.r = 1; if (c === 'Space') e.preventDefault(); } } };
  const onTap = () => { if (S && (S.mode === 'film' || S.mode === 'after')) S.skipReq = true; };
  const onVis = () => { if (document.hidden && S && S.mode === 'run' && !S.paused) pause(); };
  function input() { const m = readMove(), I = {x:cl(m.ix, -1, 1), y:cl(m.iz, -1, 1), a:!!keys.Space || !!S.touch.a, b:!!(keys.KeyE || keys.ShiftLeft || keys.ShiftRight) || !!S.touch.b, l:!!keys.KeyQ || !!S.touch.l, r:!!keys.KeyE || !!S.touch.r, aP:!!S.tap.a, bP:!!S.tap.b, lP:!!S.tap.l, rP:!!S.tap.r}; S.tap = {};
    const pads = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of pads) if (p && p.connected) { const b = i => !!(p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.4)), pr = i => b(i) && !PV.prev[i];
      if (b(0) || b(7)) I.a = true; if (pr(0) || pr(7)) I.aP = true; if (b(2) || b(1)) I.b = true; if (pr(2) || pr(1)) I.bP = true; if (b(4)) I.l = true; if (pr(4)) I.lP = true; if (b(5)) I.r = true; if (pr(5)) I.rP = true; if (pr(9)) I.pause = true; if (b(14)) I.x = -1; if (b(15)) I.x = 1; if (b(12)) I.y = 1; if (b(13)) I.y = -1; I.any = p.buttons.some((q, i) => q.pressed && !PV.prev[i]); PV.prev = p.buttons.map(q => q.pressed || q.value > 0.4); break; }
    if (window.MINI_AUTO && S.def.auto && S.mode === 'run') S.def.auto(S, I); return I; }
  // ---------------------------------------------------------------- text on screen
  function msg(t, sec = 1.8, col) { const m = $m('mgMsg'); if (!m) return; m.textContent = t; m.style.color = col || '#fff'; m.style.opacity = 1; m.style.transform = 'translateX(-50%) scale(1.1)'; setTimeout(() => m && (m.style.transform = 'translateX(-50%) scale(1)'), 130); S.msgT = sec; }
  function radio(who, text, sec) { const l = $m('mgLine'); if (!l) return; l.innerHTML = '<b>' + esc(who) + '</b><span></span>'; l.style.display = 'block'; S.rad = {t:0, n:0, s:[...text], d:sec || Math.max(2.6, [...text].length / (lang === 'zh' ? 6 : 15) + 1.2), el:l.lastChild}; }
  function act(n, total, text) { S.actN = [n, total, text]; const a = $m('mgAct'); a.firstElementChild.textContent = TC('act') + ' ' + n + '/' + total; a.lastElementChild.textContent = text; }
  function lives(n, max, on, off) { S.lvN = [n, max]; const l = $m('mgLives'); l.style.display = ''; l.innerHTML = Array.from({length:max}, (_, i) => '<span style="' + (i < n ? '' : 'opacity:.28;filter:grayscale(1)') + '">' + (i < n ? on : off || on) + '</span>').join(''); }
  function vig(k, col) { const v = $m('mgVig'); if (!v) return; if (col) v.style.setProperty('--vg', col); v.style.opacity = k; }
  function clock(t) { t = Math.max(0, t); return Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0'); }
  function tickText(dt) { if (S.msgT > 0) { S.msgT -= dt; if (S.msgT <= 0) $m('mgMsg').style.opacity = 0; } const r = S.rad; if (r) { r.t += dt; const n = Math.min(r.s.length, Math.floor(r.t * (lang === 'zh' ? 18 : 44))); if (n !== r.n) { r.n = n; r.el.textContent = r.s.slice(0, n).join(''); } if (r.t > r.d) { $m('mgLine').style.display = 'none'; S.rad = null; } } }
  // ---------------------------------------------------------------- films: a list of shots {who, s, d, cam(u, t, dt), on(), c: the speaking character}
  function film(list, mode, then) { { const q = document.getElementById('toast'); if (q) q.classList.remove('show'); } S.mode = mode; S.shots = list.map(o => Object.assign({d:o.s ? Math.max(3.2, [...o.s].length / (lang === 'zh' ? 6.5 : 15.5) + 1.5) : 3}, o)); S.si = -1; S.st = 0; S.then = then; S.skipReq = false; S.ui.classList.add('film'); if (S.acted) S.acted(); S.acted = window.REEL ? REEL.calm([E.player && E.player.c, ...(S.def.cast ? S.def.cast(S) : [])]) : null; if (isTouch) $('touch').style.opacity = 0; $m('mgMsg').style.opacity = 0; S.msgT = 0; $m('mgSkip').style.display = ''; nextShot(); }
  function nextShot(jump) { S.si++; if (jump && S.shots.some(q => q.sc)) while (S.shots[S.si] && !S.shots[S.si].sc) { const q = S.shots[S.si]; try { if (q.on) q.on(); if (q.cam) q.cam(1, q.d, 0.02); } catch (e) {} S.si++; } S.st = 0; const o = S.shots[S.si];   /* a press moves on by one shot, or by one scene where the film marks its scenes (sc) */ if (!o) { if (S.mode === 'film') S.ui.classList.remove('film'); $m('mgSkip').style.display = 'none'; $m('mgLine').style.display = 'none'; S.rad = null; $m('mgTitle').style.opacity = 0; if (S.acted) { S.acted(); S.acted = null; } const t = S.then; S.then = null; if (t) t(); return; } $m('mgTitle').style.opacity = o.title ? 1 : 0; if (o.on) o.on(); if (o.c && !o.c.movePool && S.acted) { const f0 = S.acted, f1 = REEL.calm([o.c]); S.acted = () => { f1(); f0(); }; } if (o.s) { radio(o.who || '', o.s, o.d); if (o.c) E.say(o.c, o.s, Math.max(1.2, o.d - 1.3)); } else { $m('mgLine').style.display = 'none'; S.rad = null; } if (o.cam) o.cam(0, 0, 1); shadowTick = 0; }   /* a cut: people and trees of the new place are checked at once */
  // ---------------------------------------------------------------- rules card, start, win, lose, pause
  function card() { S.mode = 'card'; const c = $m('mgCard'), h = HINT(), K = KEY[h], st = TX('steps'), ic = S.def.stepIcons; if (S.hint !== h) buttons();
    c.innerHTML = `<div class="hd"><span>${esc(TX('kicker'))}</span><span>WORLD NEWS</span></div><h2 class="os">${esc(TX('title'))}</h2><p>${esc(TX('goal'))}</p><div class="st">${st.map((s, i) => `<div><i>${ic[i]}</i>${esc(s)}</div>`).join('')}</div>
      <div class="ks"><span>${K.move}${esc(TX('ctl_move'))}</span>${S.def.buttons.map(([k, i]) => `<span>${K[k] || i + ' '}${esc(TX('ctl_' + k))}</span>`).join('')}</div><button id="mgGo">${esc(TC('go'))}</button>`; c.classList.add('on'); S.ui.classList.add('mgcd'); $m('mgGo').onclick = go; }
  function go() { if (!S || S.mode !== 'card') return; if (isTouch) $('touch').style.opacity = 1; $m('mgCard').classList.remove('on'); S.ui.classList.remove('mgcd'); S.def.reset(S, 0); S.mode = 'count'; S.ct = 0; S.cn = 4; S.t = 0; }
  function lose(text) { if (S.mode !== 'run') return; S.mode = 'lose'; vig(0); AD[S.id] = Math.max(0.66, (AD[S.id] || 1) * 0.87);   /* each defeat makes the next try a little gentler */ playS('ui_game_over', {duck:0.6}); ovl(`<div class="card" style="max-width:520px"><div class="hd"><span>${esc(TX('title'))}</span><span>WORLD NEWS</span></div><div class="bd"><h2 class="osw" style="margin:0 0 8px">${esc(TX('loseTitle'))}</h2><p>${esc(text || TX('loseText'))}</p></div><div class="ft"><button class="btn alt" id="mgSk">${esc(TC('skip'))}</button><button class="btn" id="mgRe">${esc(TC('retry'))}</button></div></div>`);
    $('mgRe').onclick = () => { closeOvl(); again(); }; $('mgSk').onclick = () => { closeOvl(); end(); }; }
  // the closing card: a medal and the figures of the round; the best medal is kept on this device
  function leave() { $m('mgFade').style.opacity = 1; S.mode = 'load'; setTimeout(end, 650); }
  function result(r) { S.mode = 'result'; S.rt0 = 0; const c = $m('mgCard'), md = r.k >= 0.84 ? 2 : r.k >= 0.62 ? 1 : 0; try { const b = JSON.parse(localStorage.getItem('eowtMini') || '{}'); if (b[S.id] === undefined || md > b[S.id]) { b[S.id] = md; localStorage.setItem('eowtMini', JSON.stringify(b)); } } catch (e) {}
    c.innerHTML = `<div class="hd"><span>${esc(TX('title'))}</span><span>WORLD NEWS</span></div><div style="display:flex;gap:22px;align-items:center;margin:16px 24px 4px"><div style="font-size:clamp(54px,11vw,92px);line-height:1;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45));animation:mgPop .7s cubic-bezier(.2,1.6,.4,1)">${['🥉', '🥈', '🥇'][md]}</div><div style="flex:1"><h2 class="os" style="margin:0 0 6px">${esc(TC('medal' + md))}</h2>${r.rows.map(([i, l, v]) => `<div style="display:flex;justify-content:space-between;gap:14px;font:600 clamp(12px,1.6vw,15px)/1.9 Inter;border-bottom:1px solid rgba(255,255,255,.1)"><span>${i} ${esc(l)}</span><b style="color:var(--ac2)">${esc(String(v))}</b></div>`).join('')}</div></div><button id="mgGo">${esc(TC('resume'))}</button>`; c.classList.add('on'); S.ui.classList.add('mgcd'); $m('mgGo').onclick = leave2; playS(md ? 'ui_star' : 'ui_goal_met', {must:true}); }
  const leave2 = () => { if (S && S.mode === 'result') { $m('mgCard').classList.remove('on'); leave(); } };
  function again() { S.ad = AD[S.id] || 1; S.def.reset(S, 0); S.rad = null; $m('mgLine').style.display = 'none'; S.mode = 'count'; S.ct = 0; S.cn = 4; S.t = 0; }
  function pause() { if (!S || S.paused) return; S.paused = true; try { M.track && M.track.pause && M.track.pause(); } catch (e) {} if (S.def.pause) S.def.pause(S, true);
    const off = () => { S.paused = false; S.tap = {}; PV.prev = Array(20).fill(true); try { M.track && M.track.play && M.track.play().catch(() => {}); } catch (e) {} if (S.def.pause) S.def.pause(S, false); };   /* the button that closed the menu is not a move */
    E.pauseChallenge({state:'mini', status, cmds, name:TX('title'), touch:isTouch && touchHelp(), resume:off, restart() { off(); again(); }, skip() { off(); end(); }}); }
  // what the pause menu tells about the challenge: time, lives, act, the goal and its three steps; and its commands
  function status() { const id = S.phase.id, A = S.actN, L = S.lvN; return {id, kicker:TX('kicker'), title:TX('title'), hero:T(id + '.hero'), t:S.t, tiles:[L ? ['heart', L[0] + '/' + L[1], T('ui.lives')] : ['flag', A ? A[0] + '/' + A[1] : '1', TC('act')]], goal:TX('goal'), rows:[...(A ? [{k:'flag', t:TC('act') + ' ' + A[0] + ' · ' + A[2], v:A[0], m:A[1], p:A[0] / A[1]}] : []), ...TX('steps').map((t, i) => ({k:i + 1, t}))]}; }
  const PK = {move:['WASD · ↑↓←→', '🕹 L'], a:[null, 'A · RT'], b:['E · Shift', 'X · B'], l:['Q', 'LB'], r:['E', 'RB']};
  const touchHelp = () => [['🕹', TX('ctl_move'), MOB.L('moveD')], ...S.def.buttons.map(([k, ic]) => [ic, TX('ctl_' + k), ''])];
  function cmds() { const row = (k, t) => [PK[k][0] || TC('space'), PK[k][1], t]; return E.cmdTable(TX('title'), [row('move', TX('ctl_move')), ...S.def.buttons.map(([k]) => row(k, TX('ctl_' + k))), ['Enter · Esc', 'Start', T('concert.pauseT')]]); }
  const playS = (n, o) => { try { return SFX_PLAY(n, o); } catch (e) { return false; } };
  // ---------------------------------------------------------------- entry and exit
  function start(id, done) {
    const def = defs[id]; if (!def) { done && done(); return; } closeOvl(); try { closeDialog(true); } catch (e) {} $('title').classList.add('hidden'); if (E.player.vehicle) { E.player.vehicle = null; } E.player.anim = null;
    onDone = done; S = {id, def, t:0, T:0, mode:'load', tap:{}, touch:{}, ad:AD[id] || 1, phase:E.phase, fov:camera.fov, near:camera.near}; E.state = 'mini'; S.was = CINE._k.hideHud(); E.prompt.style.display = 'none'; $('labels').style.display = 'none';
    if (isTouch) { const tch = $('touch'); tch.classList.remove('hidden'); S.tHid = [...tch.querySelectorAll('button,[id^=t]')].filter(b => /^t[A-Z]/.test(b.id) && !b.classList.contains('hidden')); S.tHid.forEach(b => b.classList.add('hidden')); }
    hud(); addEventListener('keydown', onKey, true); canvas.addEventListener('pointerdown', onTap); S.ui.addEventListener('pointerdown', onTap); document.addEventListener('visibilitychange', onVis);
    (E.powers || []).forEach(o => { o.sp.visible = o.ring.visible = false; }); E.enemies.forEach(e => { e.c.root.visible = false; e.holder.visible = false; });   // tokens and opponents of the map are out of the picture
    try { def.build(S); } catch (e) { console.error(e); }
    if (window.MPOST) MPOST.reset(); M.play(def.music, 1); const w = () => { if (!S) return; if ((def.ready && !def.ready(S)) && (S.lw = (S.lw || 0) + 1) < 120) { setTimeout(w, 100); return; } film(def.story(S), 'film', card); $m('mgFade').style.opacity = 0; }; setTimeout(w, 350);
  }
  function end() { if (!S) return; const d = onDone, s = S; onDone = null; removeEventListener('keydown', onKey, true); canvas.removeEventListener('pointerdown', onTap); document.removeEventListener('visibilitychange', onVis); closeOvl();
    try { s.def.end && s.def.end(s); } catch (e) { console.error(e); } s.ui.remove(); if (window.MPOST) MPOST.free(); $('labels').style.display = ''; try { CINE._k.restoreHud(s.was); } catch (e) {} if (s.tHid) { s.tHid.forEach(b => b.classList.remove('hidden')); $('touch').classList.add('hidden'); $('touch').style.opacity = ''; }
    camera.fov = s.fov; camera.near = s.near; camera.up.set(0, 1, 0); camera.updateProjectionMatrix(); S = null; if (d) d(s.won); }
  // ---------------------------------------------------------------- one frame
  function update(dt) { if (!S || S.paused) return; S.T += dt; const D = S.def;
    if (S.mode === 'load') return;
    const I = input(); if (S.hint !== HINT() && S.mode !== 'film') buttons(); tickText(dt);
    if (S.mode === 'film' || S.mode === 'after') { if (I.any) S.skipReq = true; S.st += dt; const o = S.shots[S.si]; if (S.skipReq) { S.skipReq = false; if (S.st > 0.35) { S.st = 1e9; if (S.mode === 'film' && S.shots.length > 1 && S.T > 1) { /* one press moves on by one shot */ } } } if (S.st >= o.d) { nextShot(S.st > 1e8); if (!S || (S.mode !== 'film' && S.mode !== 'after')) return; } const q = S.shots[S.si]; if (q && q.cam) q.cam(cl(S.st / q.d, 0, 1), S.st, dt); D.ambient(S, dt, S.mode); return; }
    if (S.mode === 'result') { S.rt0 += dt; if (S.rt0 > 0.5 && I.any && I.a) { leave2(); return; } D.ambient(S, dt, 'after'); return; }
    if (S.mode === 'card') { if (I.aP || (I.any && I.a)) { go(); return; } D.ambient(S, dt, 'card'); return; }
    if (I.pause && (S.mode === 'run' || S.mode === 'count')) { pause(); return; }
    if (S.mode === 'count') { S.ct += dt; const n = 3 - Math.floor(S.ct / 0.75), c = $m('mgCount'); if (n !== S.cn) { S.cn = n; if (n > 0) { c.textContent = n; sfx(520, 0.12, 'triangle', 0.06); } else { c.textContent = TC('start'); sfx(880, 0.3, 'triangle', 0.07); } c.style.opacity = 1; } const f = (S.ct % 0.75) / 0.75; c.style.transform = 'translate(-50%,-50%) scale(' + (1.25 - 0.25 * sm(f * 2)) + ')'; if (n > 0) c.style.opacity = 1 - Math.max(0, f - 0.7) * 2; D.ambient(S, dt, 'count'); if (S.ct > 2.25 + 0.6) { c.style.opacity = 0; } if (S.ct > 2.25) { S.mode = 'run'; setTimeout(() => S && $m('mgCount') && ($m('mgCount').style.opacity = 0), 500); if (D.begin) D.begin(S); } return; }
    if (S.mode === 'run') { S.t += dt; D.run(S, dt, I); return; }
    if (S.mode === 'wait') { S.waitT += dt; D.ambient(S, dt, 'won'); if (S.waitT > (D.winHold || 1.2)) film(D.after(S), 'after', () => { if (D.result) result(D.result(S)); else leave(); }); return; }
    D.ambient(S, dt, S.mode); }
  const M_ = {defs, OF, start, update, end, pause, get S() { return S; }, get active() { return !!S; }, TX, TC, $m, msg, radio, act, lives, vig, clock, lose, cl, sm, snd:playS,
    win:(hold) => { if (!S || S.mode !== 'run') return; S.won = true; S.mode = 'wait'; S.waitT = 0; vig(0); if (S.def.calm) M.play(S.def.calm, 1); playS('ui_mission_complete', {duck:0.5, must:true}); },
    render:() => !!(S && S.def.render && S.def.render(S)),
    // the test entries of the chapter menu: the map loads, its mission counts as done, the epilogue starts; after the news the game returns to the title screen
    test(id) { const map = Object.keys(OF).find(k => OF[k] === id); E.testRun = 'mini'; E.quickStart = true; begin(PHASES.findIndex(p => p.id === map)); const w = setInterval(() => { if (E.state === 'play' && E.phase && E.phase.id === map) { clearInterval(w); setTimeout(() => E.complete(true), 700); } }, 150); }};
  return M_;
})();
window.MINI = MINI;
