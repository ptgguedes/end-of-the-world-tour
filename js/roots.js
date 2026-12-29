'use strict';
/* =====================================================================
   ROOTS — the heroes think aloud while they play: short lines about who they are, tied to what is happening (a voter won over,
   the car they climb into, a fire put out). They sit under the hero's card, never over the action: no pause, no key, one at a time.
   The words are in js/lang/roots.js; WHEN says what brings each one: {t: seconds of play} · {ride: 1} · {c: which counter of the map, n: from what figure}
   ROOTS.tick(dt)             — once per frame of play
   ROOTS.say([[name, text, who]…]) — a short exchange in the same place (name '' = the hero)
   ===================================================================== */
const ROOTS = (() => {
  const WHEN = {
    rio:[['a', {t:16}], ['b', {c:0, n:2}], ['v', {ride:1}], ['c', {c:0, n:6}], ['d', {c:0, n:9}], ['e', {c:0, n:12}]],
    amazon:[['a', {t:16}], ['b', {c:0, n:3}], ['v', {ride:1}], ['c', {c:1, n:2}], ['d', {c:1, n:6}], ['e', {c:0, n:13}]],
    houston:[['v', {ride:1}], ['a', {t:34}], ['b', {c:0, n:3}], ['c', {c:0, n:7}], ['k', {c:2, n:1}], ['d', {c:2, n:3}]],
    paris:[['a', {t:16}], ['b', {c:0, n:2}], ['c', {c:1, n:3}], ['d', {c:2, n:1}], ['e', {c:0, n:6}]],
    ba:[['e', {t:20}], ['a', {c:0, n:1}], ['b', {c:0, n:3}], ['c', {c:0, n:6}], ['d', {c:0, n:9}]],
    delhi:[['a', {c:1, n:1, st:1}], ['c', {t:45, st:1}], ['b', {c:0, n:4, st:1}], ['d', {c:0, n:10, st:1}], ['e', {c:0, n:16, st:1}], ['j1', {c:2, n:1, st:2}], ['j2', {c:1, n:4, st:2}]]
  };
  const GAP = 13, LAG = 1.5;   /* seconds of quiet between two lines; how long after the event the line comes */
  let el = null, run = -1, T0 = 0, quiet = 0, ride = 0, done = {}, queue = [], cur = null, left = 0, polled = 0;
  const box = () => { if (el && el.isConnected) return el; el = document.createElement('div'); el.id = 'rootsLine'; el.setAttribute('aria-live', 'polite');
    el.style.cssText = 'position:absolute;left:18px;top:104px;width:min(336px,40vw);box-sizing:border-box;padding:9px 16px 11px 13px;background:linear-gradient(180deg,rgba(14,18,28,.84),rgba(8,10,18,.9));border-left:3px solid var(--ac);clip-path:polygon(0 0,100% 0,calc(100% - 12px) 100%,0 100%);color:#fff;pointer-events:none;opacity:0;transform:translateX(-14px);transition:opacity .35s,transform .45s cubic-bezier(.2,.8,.2,1);z-index:3';
    el.innerHTML = '<div class="rn" style="font:700 10.5px Inter,system-ui,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:var(--ac);margin-bottom:3px"></div><div class="rt" style="font:600 14px/1.38 Inter,system-ui,sans-serif"></div>'; const h = $('hud'); (h || document.body).appendChild(el); return el; };
  /* under the hero's card; on a phone the current goal and the counters may already be there, so the words go below them */
  const place = e => { const c = document.querySelector('#hud .tl'); if (!c) return; const k = innerHeight < 480 || innerWidth < 700, gap = k ? 6 : 12, r = c.getBoundingClientRect(); if (!r.height) return;
    e.lastChild.style.fontSize = k ? '12px' : '14px'; e.style.width = k ? 'min(250px,62vw)' : 'min(336px,40vw)'; const x = Math.max(8, r.left), w = e.offsetWidth, h = e.offsetHeight; let y = r.bottom + gap;
    const others = [$('goal'), $('counters')].map(q => q && q.getBoundingClientRect()).filter(q => q && q.height && q.top < innerHeight * 0.45 && q.left < x + w && q.right > x).sort((a, b) => a.top - b.top);
    for (const q of others) if (q.top < y + h + gap && q.bottom + gap > y) y = q.bottom + gap;
    e.style.left = Math.round(x) + 'px'; e.style.top = Math.round(y) + 'px'; };
  const hide = () => { if (el) { el.style.opacity = 0; el.style.transform = 'translateX(-14px)'; } cur = null; left = 0; };
  const reading = s => { const n = [...s].length; return Math.max(3.4, Math.min(8.5, 1.6 + n / (lang === 'zh' ? 7 : 17))); };
  function show(L) { cur = L; const [name, text, who] = L[0], e = box(), c = who || (E.player && E.player.c); e.firstChild.textContent = name || ''; e.firstChild.style.display = name ? '' : 'none'; e.lastChild.textContent = text; place(e); e.style.opacity = 1; e.style.transform = 'none'; left = reading(text); if (c) E.say(c, text, left - 1.1); sfx(760, 0.05, 'sine', 0.025); }
  const calm = () => E.state === 'play' && !E.fxFilm && (E.det || 0) < 0.35 && E.timeLeft > 14 && !(E.player && E.player.anim) && !($('fact') && $('fact').classList.contains('show')) && !(E.pBubbleT > 0);
  function reset() { run = E.run; T0 = 0; quiet = 6; ride = 0; done = {}; queue = []; hide(); }
  function met(w, C, st) { if (w.st && w.st !== st) return false; if (w.t) return T0 >= w.t; if (w.ride) return ride > 2.4; return !!(C[w.c] && C[w.c][1] >= w.n); }
  function tick(dt) { const P = E.phase; if (!P) return; if (run !== E.run) reset();
    if (E.state !== 'play') { if (cur) { hide(); quiet = 5; } return; }
    T0 += dt; ride = E.player && E.player.vehicle ? ride + dt : 0;
    if (cur) { left -= dt; if (left <= 0) { const rest = cur.slice(1); if (rest.length) show(rest); else { hide(); quiet = GAP; } } return; }
    if (quiet > 0) quiet -= dt; if ((polled -= dt) > 0) return; polled = 0.4;
    const W = WHEN[P.id], X = T('roots.th.' + P.id); if (W && X && typeof X === 'object') { let C = []; try { C = P.counters() || []; } catch (e) {} const st = C.length > 2 && P.id === 'delhi' ? 2 : 1;
      if (!(P.id === 'ba' && String((C[1] || [''])[0]).startsWith('⚽'))) for (const [k, w] of W) if (!done[k] && X[k] && met(w, C, st)) { done[k] = 1; queue.push({L:[['', X[k]]], at:T0 + LAG, st:w.st}); }
      queue = queue.filter(q => !(q.st && q.st !== st) && T0 - q.at < 45); }   /* a thought that found no quiet moment for too long is let go */
    if (quiet <= 0 && queue.length && T0 >= queue[0].at && calm()) show(queue.shift().L); }
  /* a few words between people of the map: ahead of the thoughts, at the next calm moment */
  const say = (L, lag = 1.2) => { if (run !== E.run) reset(); queue.unshift({L, at:T0 + lag}); quiet = Math.min(quiet, lag); };
  return {tick, say, WHEN, get cur() { return cur; }, get queue() { return queue; }};
})();
window.ROOTS = ROOTS;
