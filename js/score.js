// ------------------------------------------------ score: every mission is worth points, so finishing it well (fast, unhurt, beyond the goal) matters
// Objectives: each counter of the HUD gives up to 500 points for reaching its goal and +100 for every unit beyond it (22/20 = 500 + 200).
// Time left 5/s, hearts 50 each, lives 250 each, power-ups 75 each, no damage +500, a 1000-point base, and the difficulty multiplies the total.
const SCORE = (() => {
  const MULT = {easy:0.8, normal:1, hard:1.3};
  const LS = (k, v) => { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } };
  function calc() {
    const P = E.phase, rows = [], skip = P.scoreSkip || [];
    rows.push(['base', '', 1000]);
    let extras = 0;
    (P.counters ? P.counters() : []).forEach(([label, v, m], i) => { if (skip.includes(i) || !m) return; v = Math.max(0, +v || 0);
      const got = Math.round(500 * Math.min(v, m) / m), ex = Math.max(0, v - m); extras += ex;
      rows.push(['obj', label + ' ' + v + '/' + m, got]); if (ex) rows.push(['extra', label + ' +' + ex, ex * 100]); });
    const tl = Math.max(0, Math.floor(E.timeLeft)); rows.push(['time', tl + ' s', tl * 5]);
    rows.push(['hearts', '❤️ × ' + Math.max(0, E.hearts), Math.max(0, E.hearts) * 50]);
    rows.push(['lives', '× ' + Math.max(0, E.lives), Math.max(0, E.lives) * 250]);
    rows.push(['pw', '× ' + (E.pwTaken || 0), (E.pwTaken || 0) * 75]);
    if (E.hits === 0) rows.push(['flawless', '', 500]);
    const sub = rows.reduce((s, r) => s + r[2], 0), mult = MULT[E.diff] || 1, total = Math.round(sub * mult);
    const t0 = E.time0 || P.time || 300, stars = 1 + (extras > 0 ? 1 : 0) + (tl >= t0 * 0.25 && E.hearts >= 2 ? 1 : 0);
    return {rows, sub, mult, total, stars, extras};
  }
  // run: the points of each mission of the current tour (cleared when the tour starts again from the first city)
  function record(i, res) {
    const run = LS('eowt_run') || {}; run[i] = {total:res.total, stars:res.stars}; LS('eowt_run', run);
    const best = LS('eowt_best') || {}, id = PHASES[i].id, isBest = !best[id] || res.total > best[id]; if (isBest) { best[id] = res.total; LS('eowt_best', best); }
    return {isBest, best:best[id], run};
  }
  const runTotal = () => { const run = LS('eowt_run') || {}; return Object.values(run).reduce((s, r) => s + (r.total || 0), 0); };
  const resetRun = () => LS('eowt_run', {});
  const LOC = {pt:'pt-BR', en:'en-US', es:'es-ES', fr:'fr-FR', it:'it-IT', zh:'zh-CN'}, num = n => { try { return Math.round(n).toLocaleString(LOC[lang] || 'pt-BR'); } catch (e) { return String(Math.round(n)); } };
  const label = (k) => T('ui.score.' + k);
  const stars = n => '★'.repeat(n) + '<span style="opacity:.25">' + '★'.repeat(3 - n) + '</span>';
  function panel(res, rec) {   // the mission's score card (HTML)
    const tr = res.rows.map(([k, d, p]) => `<tr><td>${esc(label(k))}${d ? ` <small>${esc(d)}</small>` : ''}</td><td style="text-align:right;font-weight:700">${p ? '+' + num(p) : '0'}</td></tr>`).join('');
    return `<div class="scorebox"><div class="sbHead"><span>${esc(label('title'))}</span><span class="sbStars">${stars(res.stars)}</span></div>
      <table class="sbTab">${tr}${res.mult !== 1 ? `<tr><td>${esc(label('diff'))} <small>${esc(T('ui.' + E.diff))}</small></td><td style="text-align:right;font-weight:700">× ${res.mult}</td></tr>` : ''}
      <tr class="sbTot"><td>${esc(label('total'))}</td><td style="text-align:right">${num(res.total)}</td></tr>
      <tr><td>${esc(label('tour'))}</td><td style="text-align:right;font-weight:700">${num(runTotal())}</td></tr>
      <tr><td>${esc(label('best'))}</td><td style="text-align:right">${rec.isBest ? '<b style="color:#00a651">' + esc(label('newBest')) + '</b> ' : ''}${num(rec.best || 0)}</td></tr></table></div>`;
  }
  function tourTable() {   // final screen: every city's points and the tour total
    const run = LS('eowt_run') || {}; let tot = 0;
    const tr = PHASES.map((P, i) => { const r = run[i]; tot += r ? r.total : 0; return `<tr><td>${esc(T(P.id + '.city'))}</td><td style="color:#e0a800;letter-spacing:2px">${r ? stars(r.stars) : '—'}</td><td style="text-align:right;font-weight:700">${r ? num(r.total) : '—'}</td></tr>`; }).join('');
    return `<div class="scorebox"><div class="sbHead"><span>${esc(label('tourTitle'))}</span></div><table class="sbTab">${tr}<tr class="sbTot"><td>${esc(label('tour'))}</td><td></td><td style="text-align:right">${num(tot)}</td></tr></table></div>`;
  }
  const best = id => { const b = LS('eowt_best') || {}; return b[id] || 0; };
  return {calc, record, runTotal, resetRun, panel, tourTable, best, num};
})();
window.SCORE = SCORE;
