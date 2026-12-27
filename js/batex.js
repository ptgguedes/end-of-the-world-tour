'use strict';
/* =====================================================================
   La Boca: refined surfaces. Each one is a tileable height field turned into
   a colour map and a matching normal map (512 px), so corrugations, setts,
   tile panes and plank gaps catch the light instead of being painted flat.
   BATEX.mat(name, rx, ry, extra) -> MeshStandardMaterial with both maps tiled.
   ===================================================================== */
const BATEX = (() => {
  const S = 512, cache = {};
  // seeded random + tileable value noise (period P lattice cells across the tile)
  const rng = (seed) => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; };
  const NZ = (() => { const N = 256, r = new Float32Array(N * N), R = rng(1234567); for (let i = 0; i < r.length; i++) r[i] = R();
    const vn = (x, y, P) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const X0 = ((xi % P) + P) % P, X1 = (X0 + 1) % P, Y0 = ((yi % P) + P) % P, Y1 = (Y0 + 1) % P, a = r[Y0 * N + X0], b = r[Y0 * N + X1], c = r[Y1 * N + X0], d = r[Y1 * N + X1];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    return {vn, fbm:(u, v, P, o = 4, sx = 0, sy = 0) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < o; i++) { s += vn(u * P * f + sx * f, v * P * f + sy * f, P * f) * a; n += a; f *= 2; a *= 0.5; } return s / n; }}; })();
  const hex = (c) => { const n = typeof c === 'string' ? parseInt(c.slice(1), 16) : c; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const cl = (x) => x < 0 ? 0 : x > 1 ? 1 : x;
  function toTex(fill, linear) { // fill(i) -> [r,g,b] 0..1 into a canvas texture
    const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data;
    for (let i = 0; i < S * S; i++) { const p = fill(i); d[i * 4] = cl(p[0]) * 255; d[i * 4 + 1] = cl(p[1]) * 255; d[i * 4 + 2] = cl(p[2]) * 255; d[i * 4 + 3] = 255; }
    g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.encoding = linear ? THREE.LinearEncoding : THREE.sRGBEncoding;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t;
  }
  function normalTex(H, k) { // height (0..1) -> tangent-space normal map; k = relief strength
    return toTex((i) => { const x = i % S, y = (i / S) | 0, xl = (x + S - 1) % S, xr = (x + 1) % S, yu = (y + S - 1) % S, yd = (y + 1) % S;
      const dx = (H[y * S + xr] - H[y * S + xl]) * k, dy = (H[yd * S + x] - H[yu * S + x]) * k, l = Math.hypot(dx, dy, 1);
      return [-dx / l * 0.5 + 0.5, dy / l * 0.5 + 0.5, 1 / l * 0.5 + 0.5]; }, true);
  }
  const once = (k, f) => cache[k] || (cache[k] = f());

  // ---------------------------------------------------------------- corrugated zinc (3 m tile: 4 sheets, 40 corrugations, a horizontal overlap, nail rows, rust runs, chipped paint)
  const ZW = 12.8, SHEET = 128, JOIN = 300;
  const zincBase = () => once('zincBase', () => {
    const H = new Float32Array(S * S), chip = new Float32Array(S * S), rust = new Float32Array(S * S), sheetOf = new Uint8Array(S), R = rng(77);
    const nails = []; for (let sx = 0; sx < S; sx += SHEET) for (const ny of [JOIN - 10, JOIN + 8, 40, 470]) for (let k = 0; k < 4; k++) nails.push([sx + 6 + k * ZW * 3 + (R() * 2 | 0), ny + (R() * 4 - 2)]);
    for (let x = 0; x < S; x++) sheetOf[x] = (x / SHEET) | 0;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, u = x / S, v = y / S;
      let h = 0.5 + 0.5 * Math.cos(2 * Math.PI * x / ZW);   // the corrugation
      const sx = x % SHEET; if (sx < 7) h += 0.25 * (1 - sx / 7);   // the next sheet laps over at the seam
      const dy = y - JOIN; if (dy >= 0 && dy < 6) h += 0.22 * (1 - dy / 6);   // the upper sheet laps over the lower one
      const dent = NZ.fbm(u, v, 6, 3, 11, 5); h += (dent - 0.5) * 0.18;   // a few dents, sheets never quite flat
      const ch = NZ.fbm(u, v, 24, 4, 3, 9) + (Math.abs(dy) < 14 ? 0.1 : 0) + (sx < 9 ? 0.08 : 0) + (y > S - 30 ? 0.06 : 0); chip[i] = ch;   // paint wears first at the laps
      H[i] = h * 0.55 - (ch > 0.8 ? 0.04 : 0); }
    for (const [nx, ny] of nails) { const len = 30 + R() * 90, w = 3 + R() * 3, a = 0.35 + R() * 0.5; for (let y = 0; y < len; y++) for (let x = -w; x <= w; x++) { const px = ((nx + x + (y * 0.05) | 0) % S + S) % S, py = ((ny + y) | 0) % S, f = (1 - y / len) * (1 - Math.abs(x) / (w + 1)); rust[py * S + px] = Math.max(rust[py * S + px], f * a); }
      for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y <= 4) { const p = ((ny + y + S) % S | 0) * S + ((nx + x + S) % S | 0); H[p] += 0.12; rust[p] = Math.max(rust[p], 0.9); } }
    return {H, chip, rust, sheetOf, normal:normalTex(H, 9)};
  });
  const OLD = ['#d9d2c3', '#cfc8ba', '#b9b4aa'];   // primer and the pale old coat under the colour
  function zincColor(col, rusty = 0) {
    return once('zinc' + col + rusty, () => { const B = zincBase(), base = hex(col), R = rng(col.length * 131 + parseInt(col.slice(1), 16) % 997), sv = [0, 1, 2, 3].map(() => 0.93 + R() * 0.1), old = hex(OLD[(R() * OLD.length) | 0]), rustC = [0.42, 0.22, 0.11], dark = [0.32, 0.17, 0.09];
      return toTex((i) => { const x = i % S, y = (i / S) | 0, u = x / S, v = y / S, ch = B.chip[i];
        let c = base.map(k => k * sv[B.sheetOf[x]]); const brush = NZ.fbm(u, v * 0.25, 8, 3, 1, 7); c = c.map(k => k * (0.94 + brush * 0.12));   // brushed paint, a little uneven
        const val = 0.5 + 0.5 * Math.cos(2 * Math.PI * x / ZW); c = c.map(k => k * (0.9 + 0.1 * val));   // grime collects in the valleys
        if (ch > 0.8 - rusty * 0.06) c = mix(old, rustC, cl((ch - 0.84) * 12 + rusty * 0.5));   // small chips at the laps and the bottom: primer, then bare rusted iron
        else if (ch > 0.785 - rusty * 0.06) c = c.map(k => k * 0.82);                        // the edge of the chip
        const rr = Math.min(1, B.rust[i] * (0.55 + rusty)); if (rr > 0) c = mix(c, rr > 0.85 ? dark : rustC, rr * 0.6);
        const grime = NZ.fbm(u * 3, v * 0.6, 6, 3, 5, 2); c = c.map(k => k * (0.92 + 0.1 * grime));
        if (rusty) { const rs = NZ.fbm(u, v, 5, 4, 9, 9); if (rs > 0.58) c = mix(c, rustC, cl((rs - 0.58) * 3 * rusty)); }
        return c; }); });
  }

  // ---------------------------------------------------------------- granite setts (adoquines), about 3.3 m per tile: pillowed tops, tar and grit in the joints, a few odd stones
  const cobble = () => once('cobble', () => {
    const H = new Float32Array(S * S), C = new Float32Array(S * S * 3), R = rng(4242), ROWS = 22, rh = S / ROWS;
    for (let r = 0; r < ROWS; r++) { const y0 = r * rh; let x = 0; const off = R() * 700, xs = []; while (x < S + 50) { const l = 32 + R() * 14; xs.push([x, l]); x += l; }
      const tot = xs[xs.length - 1][0] + xs[xs.length - 1][1]; const k = S / tot;   // fit the row exactly so it tiles
      xs.forEach(([x0, l]) => { const a = x0 * k + off, b = (x0 + l) * k + off, tone = 0.36 + R() * 0.1, hue = R(), odd = R() < 0.025, tilt = (R() - 0.5) * 0.4;
        const base = odd ? [tone + 0.05, tone, tone - 0.02] : [tone + 0.02 * hue, tone, tone - 0.025 + 0.015 * hue];
        for (let y = Math.floor(y0); y < Math.ceil(y0 + rh); y++) for (let xx = Math.floor(a); xx < Math.ceil(b); xx++) { const px = ((xx % S) + S) % S, py = y % S, i = py * S + px;
          const qx = ((xx + 0.5) - a) / (b - a) * 2 - 1, qy = ((y + 0.5) - y0) / rh * 2 - 1, e = Math.pow(Math.abs(qx), 5) + Math.pow(Math.abs(qy), 5);
          if (e >= 1) continue; const top = Math.pow(1 - e, 0.35) * (0.85 + 0.15 * (1 - qx * qx - qy * qy)) + tilt * qx * 0.15;
          H[i] = top; const n = NZ.fbm(px / S, py / S, 64, 2, 3, 3), sp = R() < 0.03 ? 0.05 : 0, pol = Math.max(0, 1 - e * 1.4) * 0.05;
          C[i * 3] = base[0] * (0.92 + n * 0.16) + sp + pol; C[i * 3 + 1] = base[1] * (0.92 + n * 0.16) + sp + pol; C[i * 3 + 2] = base[2] * (0.92 + n * 0.16) + sp + pol; } }); }
    for (let i = 0; i < S * S; i++) if (H[i] === 0) { const x = i % S, y = (i / S) | 0, g = NZ.fbm(x / S, y / S, 32, 2, 7, 1); H[i] = -0.05; C[i * 3] = 0.12 + g * 0.1; C[i * 3 + 1] = 0.11 + g * 0.09; C[i * 3 + 2] = 0.1 + g * 0.07; }
    for (let i = 0; i < S * S; i++) { const x = i % S, y = (i / S) | 0, st = NZ.fbm(x / S, y / S, 4, 4, 2, 6); if (st > 0.6) { const k = 1 - (st - 0.6) * 1.2; C[i * 3] *= k; C[i * 3 + 1] *= k; C[i * 3 + 2] *= k; } }   // old oil and wet stains
    return {map:toTex(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), normal:normalTex(H, 5)};
  });

  // ---------------------------------------------------------------- Buenos Aires pavement: "baldosa de 9 panes" (20 cm tiles, 3×3 raised panes), worn, a few newer replacement tiles, gum and stains
  const vereda = () => once('vereda', () => {
    const H = new Float32Array(S * S), C = new Float32Array(S * S * 3), R = rng(909), T = 16, tp = S / T, tone = [];
    for (let k = 0; k < T * T; k++) { const nw = R() < 0.06, cr = R() < 0.05; tone.push({k:0.88 + R() * 0.14, nw, cr, ca:R() * 6.28}); }
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, tx = (x / tp) | 0, ty = (y / tp) | 0, t = tone[ty * T + tx], lx = x - tx * tp, ly = y - ty * tp;
      const jt = lx < 1 || ly < 1 || lx > tp - 1 || ly > tp - 1;   // the joint between tiles
      const pw = (tp - 2) / 3, gx = (lx - 1) % pw, gy = (ly - 1) % pw, groove = !jt && (gx < 1.2 || gy < 1.2);
      const qx = (gx - pw / 2) / (pw / 2), qy = (gy - pw / 2) / (pw / 2), pane = 1 - Math.pow(Math.max(Math.abs(qx), Math.abs(qy)), 6);
      H[i] = jt ? 0 : groove ? 0.35 : 0.5 + 0.35 * pane;
      const n = NZ.fbm(x / S, y / S, 32, 3, 1, 1), dirt = NZ.fbm(x / S, y / S, 6, 4, 4, 4);
      let c = t.nw ? [0.78, 0.76, 0.72] : [0.74, 0.7, 0.62]; c = c.map(v => v * t.k * (0.92 + n * 0.14) * (0.9 + dirt * 0.14));
      if (jt) c = c.map(v => v * 0.58); else if (groove) c = c.map(v => v * 0.8);
      if (t.cr) { const cx = Math.cos(t.ca), cy = Math.sin(t.ca), dd = Math.abs((lx - tp / 2) * cy - (ly - tp / 2) * cx); if (dd < 0.7) { c = c.map(v => v * 0.45); H[i] -= 0.2; } }   // a cracked tile
      C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; }
    for (let k = 0; k < 70; k++) { const cx = R() * S, cy = R() * S, r = 1 + R() * 2.2, dk = 0.55 + R() * 0.2; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) if (x * x + y * y <= r * r) { const p = (((cy + y) | 0) % S + S) % S * S + ((((cx + x) | 0) % S) + S) % S; C[p * 3] *= dk; C[p * 3 + 1] *= dk; C[p * 3 + 2] *= dk; } }   // old chewing gum
    return {map:toTex(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), normal:normalTex(H, 3.2)};
  });

  // ---------------------------------------------------------------- quay: big granite slabs, staggered courses, mossy joints
  const quay = () => once('quay', () => {
    const H = new Float32Array(S * S), C = new Float32Array(S * S * 3), R = rng(5151), ROWS = 7, rh = S / ROWS;
    for (let r = 0; r < ROWS; r++) { let x = 0; const off = R() * 900, xs = []; while (x < S + 200) { const l = 100 + R() * 90; xs.push([x, l]); x += l; } const k = S / (xs[xs.length - 1][0] + xs[xs.length - 1][1]);
      xs.forEach(([x0, l]) => { const a = x0 * k + off, b = (x0 + l) * k + off, tone = 0.5 + R() * 0.14, w = R();
        for (let y = Math.floor(r * rh); y < Math.ceil((r + 1) * rh); y++) for (let xx = Math.floor(a); xx < Math.ceil(b); xx++) { const px = ((xx % S) + S) % S, py = y % S, i = py * S + px, ex = Math.min(xx - a, b - xx), ey = Math.min(y - r * rh, (r + 1) * rh - y);
          if (ex < 1.2 || ey < 1.2) continue; const bev = Math.min(1, Math.min(ex, ey) / 4); H[i] = 0.6 * bev + (NZ.fbm(px / S, py / S, 16, 3, w * 9, 3) - 0.5) * 0.1;
          const n = NZ.fbm(px / S, py / S, 96, 2, 1, 2), sp = (Math.max(0, Math.min(1, (n - 0.52) / 0.22)) - Math.max(0, Math.min(1, (0.46 - n) / 0.22))) * 0.055, wt = NZ.fbm(px / S, py / S, 5, 4, w * 3, 1);
          const t2 = tone * (0.9 + wt * 0.18) + sp; C[i * 3] = t2 * 1.02; C[i * 3 + 1] = t2; C[i * 3 + 2] = t2 * 0.96; } }); }
    for (let i = 0; i < S * S; i++) if (H[i] === 0) { const x = i % S, y = (i / S) | 0, m = NZ.fbm(x / S, y / S, 24, 2, 4, 4); C[i * 3] = 0.22 + m * 0.06; C[i * 3 + 1] = 0.24 + m * 0.07; C[i * 3 + 2] = 0.2 + m * 0.04; }   // dark joints, a hint of moss
    return {map:toTex(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), normal:normalTex(H, 4)};
  });

  // ---------------------------------------------------------------- weathered planks (1.2 m tile, 8 boards): grain, gaps, butt joints, nail pairs
  const planks = () => once('planks', () => {
    const H = new Float32Array(S * S), C = new Float32Array(S * S * 3), R = rng(31), N = 8, pw = S / N, boards = [];
    for (let b = 0; b < N; b++) boards.push({cut:R() * S, tone:0.85 + R() * 0.25, gr:R() * 9, grey:R() * 0.5});
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = y * S + x, b = (x / pw) | 0, B = boards[b], lx = x - b * pw, cut = Math.abs(((y - B.cut) % S + S) % S) < 2;
      const gap = lx < 2 || cut, grain = NZ.fbm(x / S * 0.5 + B.gr, y / S * 0.06, 32, 4, 0, 0), ring = 0.5 + 0.5 * Math.sin(grain * 40 + lx * 0.15);
      H[i] = gap ? 0 : 0.6 + (ring - 0.5) * 0.08 - Math.pow(Math.abs(lx / pw - 0.5) * 2, 6) * 0.15;
      let c = mix([0.42, 0.29, 0.18], [0.52, 0.5, 0.46], B.grey); c = c.map(v => v * B.tone * (0.85 + ring * 0.2));
      if (gap) c = [0.08, 0.06, 0.05]; C[i * 3] = c[0]; C[i * 3 + 1] = c[1]; C[i * 3 + 2] = c[2]; }
    for (const B of boards) for (const yy of [B.cut + 10, B.cut - 10]) for (const off of [0.3, 0.7]) { const bx = boards.indexOf(B) * pw + pw * off, by = ((yy % S) + S) % S; for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) if (x * x + y * y < 5) { const p = (((by + y) | 0) % S + S) % S * S + ((bx + x) | 0) % S; C[p * 3] = 0.15; C[p * 3 + 1] = 0.12; C[p * 3 + 2] = 0.1; H[p] += 0.05; } }
    return {map:toTex(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), normal:normalTex(H, 4)};
  });

  // ---------------------------------------------------------------- asphalt: aggregate, patched repairs, tar-sealed cracks, oil drips
  const asphalt = () => once('asphalt', () => {
    const H = new Float32Array(S * S), C = new Float32Array(S * S * 3), R = rng(808);
    for (let i = 0; i < S * S; i++) { const x = i % S, y = (i / S) | 0, u = x / S, v = y / S, ag = NZ.fbm(u, v, 128, 2, 0, 0), big = NZ.fbm(u, v, 4, 4, 3, 3), patch = NZ.fbm(u, v, 3, 3, 8, 1);
      let t = 0.2 + (ag - 0.5) * 0.12 + (big - 0.5) * 0.06; if (patch > 0.62) t *= 0.78; if (R() < 0.012) t += 0.18;   // lighter stones in the mix
      H[i] = ag * 0.5 + (patch > 0.62 ? 0.06 : 0); C[i * 3] = t; C[i * 3 + 1] = t * 0.99; C[i * 3 + 2] = t * 1.02; }
    for (let k = 0; k < 9; k++) { let x = R() * S, y = R() * S, a = R() * 6.28; for (let s = 0; s < 120; s++) { a += (R() - 0.5) * 0.6; x += Math.cos(a); y += Math.sin(a); for (let o = -1; o <= 1; o++) { const p = (((y + o) | 0) % S + S) % S * S + (((x | 0) % S) + S) % S; C[p * 3] = 0.07; C[p * 3 + 1] = 0.07; C[p * 3 + 2] = 0.075; H[p] = 0.55; } } }   // crack sealant
    for (let k = 0; k < 18; k++) { const cx = R() * S, cy = R() * S, r = 4 + R() * 12; for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = Math.hypot(x, y) / r; if (d < 1) { const p = (((cy + y) | 0) % S + S) % S * S + ((((cx + x) | 0) % S) + S) % S, f = 1 - d * d * 0.6; C[p * 3] *= 1 - 0.25 * f; C[p * 3 + 1] *= 1 - 0.25 * f; C[p * 3 + 2] *= 1 - 0.22 * f; } } }   // oil drips
    return {map:toTex(i => [C[i * 3], C[i * 3 + 1], C[i * 3 + 2]]), normal:normalTex(H, 1.6)};
  });

  // ---------------------------------------------------------------- river ripples (normal map only, scrolled in time)
  const ripples = () => once('ripples', () => { const H = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) { const u = (i % S) / S, v = ((i / S) | 0) / S; H[i] = NZ.fbm(u, v, 8, 5, 2, 2) * 0.7 + 0.15 * Math.sin(2 * Math.PI * (u * 6 + v * 3 + NZ.fbm(u, v, 4, 2, 5, 5) * 2)); }
    return normalTex(H, 6); });

  // ---------------------------------------------------------------- materials (both maps cloned with the same repeat)
  const pair = {cobble, vereda, quay, planks, asphalt};
  function mat(name, rx = 1, ry = 1, extra = {}) {
    let map, normal, ns = 1;
    if (name.startsWith('zinc:') || name.startsWith('roof:')) { const col = name.slice(5), roof = name.startsWith('roof:'); map = zincColor(col, roof ? 0.35 : 0); normal = zincBase().normal; ns = roof ? 0.8 : 1; }
    else { const p = pair[name](); map = p.map; normal = p.normal; ns = name === 'asphalt' ? 0.6 : 1; }
    const m = map.clone(), n = normal.clone(); m.needsUpdate = n.needsUpdate = true; m.repeat.set(rx, ry); n.repeat.set(rx, ry);
    return stdMat(Object.assign({map:m, normalMap:n, normalScale:new THREE.Vector2(ns, ns), roughness:0.85}, extra));
  }
  // a small sky cube for the river to reflect (the rest of the scene keeps its own lighting)
  const skyCube = () => once('skyCube', () => { const face = (top, bot) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; };
    const side = face('#5a9ad8', '#d6e4ee'), t = new THREE.CubeTexture([side, side, face('#4f90d6', '#4f90d6'), face('#5a5e56', '#5a5e56'), side, side]); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; });
  function water(rx, ry) { const n = ripples().clone(); n.needsUpdate = true; n.repeat.set(rx, ry);
    return stdMat({color:0x2e4238, roughness:0.07, metalness:0.15, envMap:skyCube(), envMapIntensity:0.9, normalMap:n, normalScale:new THREE.Vector2(0.45, 0.45)}); }
  return {mat, water, zincColor};
})();
