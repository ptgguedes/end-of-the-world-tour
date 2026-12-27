/* =====================================================================
   One way to skip any film of the game, on every device:
     gamepad  B / ○            keyboard  Enter            touch  two quick taps (a double click with the mouse)
   The films of the end of the game (CINE.finale, CINE.wrap) are watched whole: there, holding A / ✕, Space or a finger on the screen plays them twice as fast.
   SKIP.film() says which film is on and how to leave it; SKIP.tick(dt) runs once a frame, before the game's own update. Works without network, stores nothing.
   ===================================================================== */
const SKIP = (() => {
  const TX = {
    pad:   ['Pular', 'Skip', 'Saltar', 'Passer', 'Salta', '跳过'],
    touch: ['Toque duas vezes para pular', 'Double tap to skip', 'Toca dos veces para saltar', 'Touchez deux fois pour passer', 'Tocca due volte per saltare', '双击屏幕跳过'],
    again: ['Toque mais uma vez', 'Tap once more', 'Toca una vez más', 'Touchez encore une fois', 'Tocca ancora una volta', '再点一下'],
    fastP: ['Segure para acelerar', 'Hold to speed up', 'Mantén pulsado para acelerar', 'Maintenir pour accélérer', 'Tieni premuto per accelerare', '按住加速'],
    fastT: ['Segure o dedo na tela para acelerar', 'Press and hold to speed up', 'Mantén el dedo en la pantalla para acelerar', 'Gardez le doigt sur l’écran pour accélérer', 'Tieni il dito sullo schermo per accelerare', '长按屏幕加速'],
    space: ['Espaço', 'Space', 'Espacio', 'Espace', 'Spazio', '空格']};
  const L = ['pt', 'en', 'es', 'fr', 'it', 'zh'], tx = k => TX[k][Math.max(0, L.indexOf(lang))];
  const PAD_SKIP = 1, PAD_FAST = 0, GUARD = 0.5, FADE = 0.2;

  // ---------------------------------------------------------------- the pad in use comes first: a phantom device (a headset, a wheel, a keyboard that calls itself a joystick) in slot 0 no longer hides the real one
  let used = -1; const seen = {};
  if (navigator.getGamepads) { const G0 = navigator.getGamepads.bind(navigator);
    try { navigator.getGamepads = () => { let l; try { l = [...G0()].filter(p => p && p.connected); } catch (e) { return []; } if (l.length < 2) return l;
      for (const p of l) { const now = p.buttons.map(b => b.pressed), was = seen[p.index]; if (was && now.some((v, i) => v && !was[i])) used = p.index; seen[p.index] = now; }
      const rank = p => (p.index === used ? 4 : 0) + (p.mapping === 'standard' ? 2 : 0) + (p.buttons.length > 9 ? 1 : 0); return l.sort((a, b) => rank(b) - rank(a) || a.index - b.index); }; } catch (e) {} }
  const pad = () => { const l = navigator.getGamepads ? navigator.getGamepads() : []; for (const p of l) if (p && p.connected) return p; return null; };

  // ---------------------------------------------------------------- which film is on: {key, t: seconds since it began, go(): leave it, fast: only faster}
  function film() {
    const s = E.state, P = E.phase;
    if (s === 'cine') { const r = CINE.film(); return r ? {key:r, t:r.t, go:() => CINE.skip(), fast:!!r.final} : null; }
    if (s === 'opening') return {key:'opening', t:E.openT, go:() => endOpening(P)};
    if (s === 'mini') return window.MINI && MINI.filmNow ? MINI.filmNow() : null;
    if (s === 'downhill') return DOWNHILL.filmNow();
    if (s === 'dronerace') return DRONERACE.filmNow();
    if (s === 'outro' && !E.newsShown) return P.filmNow ? P.filmNow() : {key:'outro', t:E.outroT, go() { E.outroT = Math.max(E.outroT, P.outroDur || 7); }};
    return null; }

  // ---------------------------------------------------------------- input: the presses that belong to a film stop here
  const now = () => performance.now() / 1000; let want = false, tap = null, down = 0, held = false, key = false, prev = [], dev = null;
  const isBtn = e => e.target && e.target.closest && e.target.closest('button,a,input,select');
  addEventListener('keydown', e => { const f = film(); if (!f) return; dev = 'keys';
    if (f.fast) { if (e.code === 'Space') { key = true; e.preventDefault(); e.stopImmediatePropagation(); } return; }
    if (e.code === 'Enter' || e.code === 'NumpadEnter') { if (!e.repeat) want = true; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  addEventListener('keyup', e => { if (e.code === 'Space') key = false; }, true);
  addEventListener('pointerdown', e => { const f = film(); if (!f || isBtn(e)) return; dev = e.pointerType === 'mouse' ? 'keys' : 'touch';
    if (f.fast) { held = true; down = now(); return; }
    const t = now(), near = tap && t - tap.t < 0.45 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 110; if (near) { want = true; tap = null; } else { tap = {t, x:e.clientX, y:e.clientY}; bump = 1; } }, true);
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { held = false; if (ev === 'blur') key = false; }, true);
  addEventListener('contextmenu', e => { if (held) e.preventDefault(); });
  addEventListener('dblclick', e => { if (film()) e.preventDefault(); });

  // ---------------------------------------------------------------- the small sign at the bottom right: one for all the films
  let age = 0, el = null, veil = null, bump = 0, shown = '';
  const css = `#skChip{position:fixed;right:calc(16px + env(safe-area-inset-right,0px));bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:62;display:flex;align-items:center;gap:9px;padding:7px 15px 7px 9px;border-radius:99px;background:rgba(10,14,24,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16),0 4px 16px rgba(0,0,0,.25);color:#fff;font:600 12.5px/1 Inter,"PingFang SC","Microsoft YaHei",system-ui,sans-serif;letter-spacing:.01em;pointer-events:none;opacity:0;transform:translateY(6px);transition:opacity .35s,transform .35s,background .2s}
#skChip.on{opacity:.92;transform:none}#skChip.calm{opacity:.5}#skChip.hot{opacity:1;background:rgba(214,0,28,.86)}
#skChip kbd{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 7px;box-sizing:border-box;border-radius:6px;background:rgba(255,255,255,.94);color:#10161f;font:700 11.5px Inter,sans-serif}#skChip kbd.p{border-radius:50%;padding:0;width:22px}#skChip kbd.b{background:#d8433b;color:#fff}#skChip kbd.a{background:#3f9e4d;color:#fff}#skChip svg{width:20px;height:20px;display:block}#skChip b{font-weight:800}
#skVeil{position:fixed;inset:0;z-index:61;background:#000;opacity:0;pointer-events:none;transition:opacity .2s linear}
body.filming #touch{opacity:0!important;pointer-events:none!important}
@media(max-height:460px){#skChip{font-size:11.5px;padding:5px 12px 5px 7px;bottom:calc(8px + env(safe-area-inset-bottom,0px))}}`;
  const HAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M9.5 13V7.200a1.500 1.500 0 0 1 3 0V12l4.700.9a2 2 0 0 1 1.600 2.200l-.5 3.400a3 3 0 0 1-3 2.500h-3.200a3 3 0 0 1-2.400-1.200L6.300 16a1.400 1.400 0 0 1 2.100-1.800z"/><path d="M6.500 7.500a4.500 4.500 0 0 1 9 0" opacity=".6"/></svg>', FF = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3.500 6.200v11.600L11.500 12zM12 6.200v11.600L20 12z"/></svg>';
  const mk = () => { if (el) return; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s); veil = document.createElement('div'); veil.id = 'skVeil'; el = document.createElement('div'); el.id = 'skChip'; document.body.append(veil, el); };
  function chip(f, fast) { if (!f) { if (shown) { shown = ''; el.className = ''; } return; } mk();
    const d = dev === 'touch' || (!dev && isTouch && !GP.connected) ? 'touch' : GP.connected && dev !== 'keys' ? 'pad' : 'keys', again = !f.fast && tap && now() - tap.t < 0.45, k = [lang, d, f.fast, fast, again].join();
    if (k !== shown) { shown = k; const K = f.fast ? (d === 'pad' ? '<kbd class="p a">A</kbd>' : d === 'touch' ? HAND : `<kbd>${tx('space')}</kbd>`) : d === 'pad' ? '<kbd class="p b">B</kbd>' : d === 'touch' ? HAND : '<kbd>Enter</kbd>';
      el.innerHTML = fast ? `${FF}<b>2×</b>` : again ? `${HAND}<span>${tx('again')}</span>` : `${K}<span>${f.fast ? tx(d === 'touch' ? 'fastT' : 'fastP') + ' 2×' : tx(d === 'touch' ? 'touch' : 'pad')}</span>`; }
    el.className = fast || again ? 'on hot' : age > 7 && !(bump > 0) ? 'on calm' : 'on'; }

  // ---------------------------------------------------------------- once a frame, after the pad has been read
  let filming = false, cur = null, leaving = 0, A = {rate:1};
  function tick(dt) {
    const f = film(); if (!!f !== filming) { filming = !!f; mk(); document.body.classList.toggle('filming', filming); }   /* no joystick and buttons over a film */
    const p = pad(), b = i => !!(p && p.buttons[i] && (p.buttons[i].pressed || p.buttons[i].value > 0.5)); if (bump > 0) bump -= dt / 3;
    if (p && p.buttons.some((q, i) => q.pressed && !prev[i])) dev = 'pad'; if (b(PAD_SKIP) && !prev[PAD_SKIP] && f && !f.fast) want = true;
    const fast = !!(f && f.fast && (key || (held && now() - down > 0.18) || b(PAD_FAST) || b(7))); prev = p ? p.buttons.map(q => q.pressed) : [];
    if (!f) { cur = null; want = false; tap = null; leaving = 0; A.rate = 1; chip(null); if (veil) veil.style.opacity = 0; return; }
    if (cur !== f.key) { cur = f.key; age = 0; want = false; tap = null; key = false; if (leaving) { leaving = 0; veil.style.opacity = 0; } } age += dt; A.rate = fast ? 2 : 1;
    if (want && !f.fast && age > GUARD && f.t > 0.3 && !leaving) { leaving = 1e-4; mk(); veil.style.opacity = 1; } want = false;   /* a press in the first instants belongs to what came before */
    if (leaving) { leaving += dt; if (leaving > FADE) { leaving = 0; try { f.go(); } catch (e) { console.error(e); } cur = null; tap = null; setTimeout(() => { if (veil && !leaving) veil.style.opacity = 0; }, 60); chip(film() && age > GUARD ? film() : null); return; } }
    chip(age > GUARD * 0.6 ? f : null, fast); }
  // a film is wound forward to its end: what it changes in the world happens, without its sounds
  const wind = fn => { E.ffwd = true; try { return fn(); } finally { E.ffwd = false; } };
  return Object.assign(A, {tick, film, wind, TX});
})();
window.SKIP = SKIP;
