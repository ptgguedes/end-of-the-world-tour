// Monument à la République: the sculptures, modelled as distance fields and meshed offline into cache/, then simplified and packed by pack.py -> models/monument.bin
// node tools/monument/sculpt.js [names...]   (all when none given; pieces are cached in tools/monument/cache)
// Each piece is in its own metres (figures at human size); js/monument.js scales and places them.
const fs = require('fs'), path = require('path');
const sph = (p, c, r) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) - r;
const ell = (p, c, r) => { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2], k0 = Math.hypot(x, y, z), k1 = Math.hypot(x / r[0], y / r[1], z / r[2]); return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r); };
const cap = (p, a, b, ra, rb = ra) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], h = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))); return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h); };
const box = (p, c, h, r = 0) => { const x = Math.abs(p[0] - c[0]) - h[0] + r, y = Math.abs(p[1] - c[1]) - h[1] + r, z = Math.abs(p[2] - c[2]) - h[2] + r; return Math.hypot(Math.max(x, 0), Math.max(y, 0), Math.max(z, 0)) + Math.min(Math.max(x, y, z), 0) - r; };
const u = (a, b, k) => { if (!k) return Math.min(a, b); const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
const sub = (a, b, k) => -u(-a, b, k), int = (a, b, k) => -u(-a, -b, k), cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const rot = (p, c, ax, a) => { const s = Math.sin(a), k = Math.cos(a), x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2]; return ax === 0 ? [x, y * k + z * s, -y * s + z * k] : ax === 1 ? [x * k - z * s, y, x * s + z * k] : [x * k + y * s, -x * s + y * k, z]; };   // p seen from a frame at c turned by a
const tube = (t) => Math.abs(Math.sin(t)) * 2 - 1;   // cloth: round ridges, sharp valleys
const H = (x, y, z) => { let n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return n - Math.floor(n); };
const vn = (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), f = (t) => t * t * (3 - 2 * t), a = f(x - i), b = f(y - j), c = f(z - k), L = (p, q, t) => p + (q - p) * t;
  return L(L(L(H(i, j, k), H(i + 1, j, k), a), L(H(i, j + 1, k), H(i + 1, j + 1, k), a), b), L(L(H(i, j, k + 1), H(i + 1, j, k + 1), a), L(H(i, j + 1, k + 1), H(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; };
const poly = (p, P, r0, r1 = r0) => { let d = 9; for (let i = 0; i < P.length - 1; i++) d = Math.min(d, cap(p, P[i], P[i + 1], r0 + (r1 - r0) * i / (P.length - 1), r0 + (r1 - r0) * (i + 1) / (P.length - 1))); return d; };
const leaf = (p, c, dir, len, w, t = 0.006) => { // a pointed leaf from c along dir (unit), flat side roughly to +z
  const x = p[0] - c[0], y = p[1] - c[1], z = p[2] - c[2], s = x * dir[0] + y * dir[1] + z * dir[2]; let nx = -dir[1], ny = dir[0]; const nl = Math.hypot(nx, ny) || 1; nx /= nl; ny /= nl; const v = x * nx + y * ny, q = Math.hypot(x - s * dir[0] - v * nx, y - s * dir[1] - v * ny, z - s * dir[2]);
  const k = cl(s / len), W = w * Math.pow(Math.sin(Math.PI * Math.pow(k, 0.75)), 0.8) + 0.002; return Math.max(Math.hypot(Math.max(0, Math.abs(v) - W), Math.max(0, q - t), Math.max(0, -s, s - len)), 0) - 0.003 + 0.002 * (Math.abs(v) < 0.004 ? 1 : 0); };

// ------------------------------------------------------------------ mesher (surface nets, coarse cull)
function mesh(f, mn, mx, step, ao = [0.02, 0.06, 0.16]) {
  const n = [0, 1, 2].map(i => Math.ceil((mx[i] - mn[i]) / step) + 1), [nx, ny, nz] = n, N = nx * ny * nz, V = new Float32Array(N), id = (i, j, k) => i + nx * (j + ny * k), S = 4, lim = step * S * 1.7;
  for (let k = 0; k < nz; k += S) for (let j = 0; j < ny; j += S) for (let i = 0; i < nx; i += S) { const c = f([mn[0] + (i + 1.5) * step, mn[1] + (j + 1.5) * step, mn[2] + (k + 1.5) * step]);
    for (let c3 = k; c3 < Math.min(nz, k + S); c3++) for (let b = j; b < Math.min(ny, j + S); b++) for (let a = i; a < Math.min(nx, i + S); a++) V[id(a, b, c3)] = Math.abs(c) > lim ? c : f([mn[0] + a * step, mn[1] + b * step, mn[2] + c3 * step]); }
  const cell = new Int32Array(N).fill(-1), pos = [], C8 = [[0,0,0],[1,0,0],[0,1,0],[1,1,0],[0,0,1],[1,0,1],[0,1,1],[1,1,1]], E12 = [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]], v8 = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { let neg = 0; for (let c = 0; c < 8; c++) { v8[c] = V[id(i + C8[c][0], j + C8[c][1], k + C8[c][2])]; if (v8[c] < 0) neg++; } if (!neg || neg === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0; for (const [a, b] of E12) { const va = v8[a], vb = v8[b]; if ((va < 0) === (vb < 0)) continue; const t = va / (va - vb); sx += C8[a][0] + (C8[b][0] - C8[a][0]) * t; sy += C8[a][1] + (C8[b][1] - C8[a][1]) * t; sz += C8[a][2] + (C8[b][2] - C8[a][2]) * t; m++; }
    cell[id(i, j, k)] = pos.length / 3; pos.push(mn[0] + (i + sx / m) * step, mn[1] + (j + sy / m) * step, mn[2] + (k + sz / m) * step); }
  let idx = []; const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, b, c, a, c, d); else idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s0 = V[id(i, j, k)] < 0;
    if (s0 !== (V[id(i + 1, j, k)] < 0)) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], s0);
    if (s0 !== (V[id(i, j + 1, k)] < 0)) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], s0);
    if (s0 !== (V[id(i, j, k + 1)] < 0)) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], s0); }
  // keep the big connected parts only (no floating crumbs)
  let nv = pos.length / 3; { const par = Int32Array.from({length:nv}, (_, i) => i), find = (a) => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; }; for (let i = 0; i < idx.length; i += 3) { par[find(idx[i])] = find(idx[i + 1]); par[find(idx[i + 1])] = find(idx[i + 2]); } const cnt = new Int32Array(nv); for (let i = 0; i < nv; i++) cnt[find(i)]++;
    const map = new Int32Array(nv).fill(-1), P2 = []; for (let i = 0; i < nv; i++) if (cnt[find(i)] > 60) { map[i] = P2.length / 3; P2.push(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); } idx = idx.filter((_, i) => map[idx[i - i % 3]] >= 0).map(i => map[i]); pos.length = 0; for (const v of P2) pos.push(v); nv = pos.length / 3; }
  const nor = new Float32Array(nv * 3), col = new Float32Array(nv), e = step * 0.6;
  for (let v = 0; v < nv; v++) { const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], q = (o, d) => { const r = p.slice(); r[o] += d; return f(r); }; let g = [q(0, e) - q(0, -e), q(1, e) - q(1, -e), q(2, e) - q(2, -e)]; const l = Math.hypot(...g) || 1; g = g.map(x => x / l); nor.set(g, v * 3);
    let o = 1; ao.forEach((h, i) => { o *= 1 - [0.45, 0.4, 0.35][i] * (1 - cl(f([p[0] + g[0] * h, p[1] + g[1] * h, p[2] + g[2] * h]) / h)); }); col[v] = o; }

  return {pos, nor, col, idx};
}

// ------------------------------------------------------------------ anatomy
function face(q, o = {}) {   // q in head space: origin between the ears, +z the face; adult head 0.24 high
  const s = [Math.abs(q[0]), q[1], q[2]];
  let d = ell(q, [0, 0.032, -0.012], [0.074, 0.092, 0.092]); d = u(d, ell(q, [0, -0.036, 0.024], [0.049, 0.08, 0.068]), 0.03);
  d = u(d, ell(q, [0, -0.1, 0.058], [0.021, 0.018, 0.02]), 0.02);                                   // chin
  d = u(d, ell(s, [0.031, -0.02, 0.068], [0.02, 0.022, 0.016]), 0.02);                             // cheeks
  d = u(d, cap(s, [0.008, 0.03, 0.084], [0.046, 0.034, 0.066], 0.0075), 0.012);                       // brow
  d = sub(d, ell(s, [0.029, 0.013, 0.094], [0.019, 0.011, 0.016]), 0.01);                            // sockets
  d = u(d, sph(s, [0.029, 0.011, 0.07], 0.0145), 0.004);                                            // eyes
  d = u(d, cap(s, [0.016, 0.017, 0.083], [0.042, 0.016, 0.075], 0.003), 0.003);                       // upper lids
  d = u(d, cap(q, [0, 0.03, 0.087], [0, -0.026, 0.104], 0.007, 0.0095), 0.01); d = u(d, ell(s, [0.0095, -0.029, 0.095], [0.0075, 0.006, 0.008]), 0.006);   // a straight Greek nose
  d = u(d, ell(q, [0, -0.0555, 0.0885], [0.021, 0.0052, 0.009]), 0.005); d = u(d, ell(q, [0, -0.068, 0.0865], [0.0165, 0.0065, 0.0095]), 0.005); d = sub(d, cap(q, [-0.02, -0.0612, 0.0965], [0.02, -0.0612, 0.0965], 0.0022), 0.003);   // lips
  if (o.child) d = u(d, ell(s, [0.034, -0.04, 0.055], [0.027, 0.028, 0.026]), 0.02);
  return d;
}
function hair(q, o = {}) {   // waved, parted in the middle, drawn back to a chignon
  const a = Math.atan2(q[0], q[1] - 0.02), w = 0.0035 * tube(Math.abs(a) * 9 - q[2] * 55 + Math.sin(q[1] * 60 + q[2] * 40) * 0.5) + 0.0025 * Math.sin(q[2] * 130 + a * 8);
  let d = ell(q, [0, 0.042, -0.022], [0.089, 0.095, 0.098]) - w; d = sub(d, ell(q, [0, -0.03, 0.09], [0.062, 0.094, 0.075]), 0.012);
  if (o.curls) return ell(q, [0, 0.04, -0.018], [0.092, 0.094, 0.096]) - 0.013 * Math.abs(Math.sin(q[0] * 62 + 1) * Math.sin(q[1] * 58) * Math.sin(q[2] * 60 + 2)) * 2.2 + Math.max(0, q[2] - 0.045 + (q[1] < 0.055 ? 0.03 : 0)) * 1.2;
  d = u(d, ell(q, [0, 0.0, -0.118], [0.048, 0.045, 0.04]) - 0.003 * tube(Math.atan2(q[1], q[0]) * 4 + q[2] * 60), 0.015); return d; }
const toHead = (p, c, yaw, pitch, roll = 0) => { let q = rot(p, c, 1, yaw); q = rot(q, [0, 0, 0], 0, pitch); return roll ? rot(q, [0, 0, 0], 2, roll) : q; };
function hand(p, w, f, side, k = 1, curl = 0.6) {   // from the wrist w, fingers along f (unit); side: a unit vector across the palm; k size
  const at = (a, b, c = 0) => [w[0] + f[0] * a * k + side[0] * b * k + n[0] * c * k, w[1] + f[1] * a * k + side[1] * b * k + n[1] * c * k, w[2] + f[2] * a * k + side[2] * b * k + n[2] * c * k];
  const n = [f[1] * side[2] - f[2] * side[1], f[2] * side[0] - f[0] * side[2], f[0] * side[1] - f[1] * side[0]];
  let d = cap(p, at(0.02, -0.018), at(0.07, -0.024), 0.017 * k); d = u(d, cap(p, at(0.02, 0.018), at(0.07, 0.024), 0.017 * k), 0.02 * k);
  for (let i = 0; i < 4; i++) { const b = -0.03 + i * 0.02, L = [0.05, 0.058, 0.055, 0.042][i]; const a = at(0.082, b), m = at(0.082 + L * 0.55, b, -L * 0.45 * curl), e = at(0.082 + L * (0.95 - 0.7 * curl), b, -L * (0.4 + 0.75 * curl)); d = u(d, Math.min(cap(p, a, m, 0.0095 * k, 0.0085 * k), cap(p, m, e, 0.0085 * k, 0.007 * k)), 0.006 * k); }
  return u(d, poly(p, [at(0.025, -0.03), at(0.055, -0.055, -0.015), at(0.082, -0.056, -0.035)], 0.011 * k, 0.008 * k), 0.01 * k); }
const arm = (p, S, E, W, r = 1) => u(cap(p, S, E, 0.05 * r, 0.038 * r), cap(p, E, W, 0.037 * r, 0.025 * r), 0.02);
const norm = (a) => { const l = Math.hypot(...a); return a.map(x => x / l); };

const PIECES = {};
// ------------------------------------------------------------------ Marianne (bronze, 9.5 m with the branch): right arm raised with the olive branch, left hand on the tablet, toga over the tunic, baldric and sword
{
  const HC = [0.0, 1.605, 0.03], HY = -0.12, HP = 0.05;
  const body = (p) => {
    const x = p[0], y = p[1], z = p[2], w = 0.35 * vn(x * 5, y * 4, z * 5);
    let d = 9;
    if (y < 1.25) {   // the long tunic, trailing to her right, the left knee pressing through
      const t = cl(1 - y / 1.12), cx = -0.05 * t * t, cz = -0.02 * t, rx = 0.185 + 0.15 * t + 0.05 * t * t, rz = 0.15 + 0.12 * t + 0.05 * t * t, a = Math.atan2(z - cz, x - cx), ph = a * 7.5 + 1.1 * Math.sin(a * 2 + 0.7) + 0.9 * Math.sin(y * 3.2 + a) + w;
      let r = (Math.hypot((x - cx) / rx, (z - cz) / rz) - 1) * Math.min(rx, rz); r -= (0.006 + 0.03 * t) * tube(ph) + 0.006 * t * tube(ph * 2.3 + 1); d = Math.max(r, y - 1.2, -y - 0.0);
      d = u(d, cap(p, [0.085, 0.98, 0.03], [0.1, 0.55, 0.17], 0.095, 0.075) - 0.003 * tube(y * 11 + x * 14 + w * 2), 0.09); d = u(d, cap(p, [0.1, 0.55, 0.17], [0.11, 0.1, 0.12], 0.07, 0.055), 0.1);
      d = u(d, ell(p, [0.11, 0.028, 0.32], [0.04, 0.03, 0.085]), 0.015); d = u(d, ell(p, [-0.1, 0.026, 0.33], [0.042, 0.028, 0.07]), 0.015);   // sandalled feet at the hem
    }
    if (y > 0.85 && y < 1.62) {   // torso under the crossed folds
      let c = ell(p, [0, 1.27, -0.005], [0.165, 0.19, 0.115]); c = u(c, ell(p, [0, 1.04, -0.005], [0.19, 0.15, 0.145]), 0.09); c = u(c, sph([Math.abs(x), y, z], [0.077, 1.29, 0.088], 0.062), 0.045); c = u(c, cap([Math.abs(x), y, z], [0.03, 1.44, -0.02], [0.165, 1.42, -0.02], 0.052, 0.058), 0.05);
      const cross = x * 0.72 + y; c -= 0.012 * tube((cross) * 30 + 1.5 * Math.sin(x * 9) + w * 2) * sm(0.95, 1.05, y) * (1 - sm(1.4, 1.47, y)); d = u(d, c, 0.05);
      d = u(d, cap(p, [0, 1.42, -0.01], [0.0, 1.55, 0.012], 0.055, 0.048), 0.03);   // neck
    }
    // the toga: from the left shoulder across the breast to the right hip, a thick rolled edge, then swags over the hips and a long fall at the front
    { const R = poly(p, [[0.19, 1.45, 0.03], [0.09, 1.36, 0.135], [-0.02, 1.24, 0.155], [-0.13, 1.12, 0.14], [-0.2, 1.05, 0.03], [-0.17, 1.05, -0.12]], 0.036, 0.046); d = u(d, R - 0.008 * tube((x - y) * 26 + z * 14 + w), 0.02); }
    for (const [A, B, C, r] of [[[0.2, 1.1, 0.03], [0.02, 0.93, 0.21], [-0.21, 1.03, 0.03], 0.03], [[0.22, 1.02, 0.02], [0.03, 0.82, 0.235], [-0.23, 0.97, 0.02], 0.032], [[0.23, 0.92, 0.0], [0.03, 0.7, 0.25], [-0.25, 0.9, 0.0], 0.03], [[0.24, 0.8, -0.02], [0.02, 0.58, 0.25], [-0.27, 0.82, -0.02], 0.026]]) {
      if (Math.abs(p[1] - 0.86) > 0.45) break; const P = []; for (let i = 0; i <= 6; i++) { const t = i / 6, q = 1 - t; P.push([0, 1, 2].map(k => q * q * A[k] + 2 * q * t * (B[k] + (k === 2 ? 0.05 : -0.03)) + t * t * C[k])); } d = u(d, poly(p, P, r * 0.72), 0.075); }
    if (y < 1.12 && y > 0.12) { const t = cl((1.1 - y) / 0.95), hx = 0.045 + 0.055 * t, cx = 0.035 + 0.02 * Math.sin(y * 7), fz = 0.175 + 0.11 * t, hem = 0.17 + 0.09 * Math.abs(Math.sin(x * 26)); d = u(d, Math.max(box(p, [cx, 0.65, fz], [hx, 0.55, 0.03], 0.02) - 0.02 * tube((x - cx) * 48 / (0.6 + t) + w), hem - y), 0.03); }   // the front fall, zigzag hem
    { let c = Math.max(Math.hypot(x / (0.15 + 0.26 * cl(1.38 - y)), (z + 0.1) / 0.13) - 1, 0) ? (Math.hypot(x / (0.15 + 0.26 * cl(1.38 - y)), (z + 0.1) / 0.13) - 1) * 0.13 : (Math.hypot(x / (0.15 + 0.26 * cl(1.38 - y)), (z + 0.1) / 0.13) - 1) * 0.13; c -= 0.022 * tube(x * 24 + 0.8 * Math.sin(y * 4) + w); d = u(d, Math.max(c, y - 1.42, 0.03 - y, z - 0.02), 0.05); }   // the cloak down her back
    { const c = ell(p, [0.215, 1.39, -0.01], [0.085, 0.11, 0.1]) - 0.01 * tube(y * 40 + x * 25 + w); d = u(d, c, 0.03); const c2 = ell(p, [-0.2, 1.42, -0.01], [0.075, 0.075, 0.08]) - 0.008 * tube(x * 46 + y * 20); d = u(d, c2, 0.03);
      d = u(d, cap(p, [0.27, 1.33, -0.03], [0.31, 0.62, -0.06], 0.045, 0.075) - 0.014 * tube(x * 38 + z * 30 + w), 0.04); }   // sleeves and the end of the toga over the left arm
    // arms
    d = u(d, arm(p, [-0.2, 1.43, 0], [-0.345, 1.52, 0.05], [-0.385, 1.77, 0.075], 1.05), 0.02); d = u(d, hand(p, [-0.385, 1.77, 0.075], norm([-0.05, 1, 0.1]), norm([0.3, 0, 1]), 1.15, 0.95), 0.012);
    d = u(d, arm(p, [0.21, 1.41, 0], [0.315, 1.18, 0.0], [0.335, 0.985, 0.1], 1.05), 0.02); d = u(d, hand(p, [0.335, 0.985, 0.1], norm([0.1, -0.5, 1]), norm([1, 0.05, -0.1]), 1.15, 0.5), 0.012);
    // the tablet: DROITS DE L'HOMME, standing on the ground against her left side
    { const q = rot(p, [0.37, 0.47, 0.09], 1, 0.5), r = rot(q, [0, 0, 0], 0, -0.03); let t = box(r, [0, 0, 0], [0.165, 0.475, 0.028], 0.012); t = sub(t, box(r, [0, 0, 0.034], [0.145, 0.452, 0.012], 0.004), 0.004); d = Math.min(d, t); }
    // baldric, and the sword at her left hip
    d = u(d, poly(p, [[-0.15, 1.42, 0.07], [-0.03, 1.33, 0.165], [0.1, 1.17, 0.15], [0.19, 1.02, 0.06]], 0.013), 0.006); d = Math.min(d, cap(p, [0.2, 1.0, 0.1], [0.25, 0.42, -0.1], 0.022, 0.014)); d = Math.min(d, cap(p, [0.2, 1.02, 0.11], [0.187, 1.14, 0.155], 0.012), cap(p, [0.14, 1.02, 0.12], [0.25, 1.01, 0.09], 0.011), sph(p, [0.185, 1.155, 0.16], 0.02));
    // a low mound under her
    return u(d, Math.max(Math.hypot(x / 0.47, z / 0.43) - 1, 0) * 0.4 + Math.max(y - 0.012, -y - 0.05), 0.02);
  };
  PIECES.marianne = {f:body, mn:[-0.52, -0.05, -0.5], mx:[0.62, 1.96, 0.5], step:0.0095};
  PIECES.marianneHead = {f:(p) => { const q = toHead(p, HC, HY, HP); let d = u(face(q), cap(p, [0, 1.46, 0.0], [0, 1.56, 0.015], 0.05, 0.047), 0.025); d = u(d, hair(q), 0.004);
      { let c = ell(q, [0, 0.082, -0.035], [0.078, 0.07, 0.085]); c = u(c, ell(q, [0, 0.138, -0.012], [0.045, 0.036, 0.042]), 0.04); d = u(d, c - 0.002 * Math.sin(q[0] * 60), 0.01); }   // the Phrygian cap, its tip forward
      for (let i = -6; i <= 6; i++) { const a = i / 6 * 2.1, c = [Math.sin(a) * 0.088, 0.07 - 0.014 * Math.abs(i) / 6, Math.cos(a) * 0.09 - 0.018], b = sph(q, c, 0.095); if (b > 0.03) { d = Math.min(d, b); continue; } for (const s of [-1, 1]) d = Math.min(d, leaf(q, c, norm([Math.sin(a) * 0.62 + s * 0.5 * Math.cos(a), 0.72 + 0.2 * (s > 0), Math.cos(a) * 0.62 - s * 0.5 * Math.sin(a)]), 0.074, 0.0125, 0.005)); d = Math.min(d, sph(q, [c[0] * 1.03, c[1] - 0.004, c[2] + 0.004], 0.0095)); }   // the crown of leaves, standing out like rays
      return d; }, mn:[-0.17, 1.44, -0.17], mx:[0.17, 1.85, 0.2], step:0.0048};
  const tw = []; { const R = (i) => H(i, 3, 7); const stem = [[0, 0, 0], [-0.01, 0.12, 0.01], [0.012, 0.25, 0.0], [0, 0.38, 0.015]]; tw.push(stem); for (let k = 0; k < 5; k++) { const y = 0.09 + k * 0.055, s = k % 2 ? 1 : -1; tw.push([[0, y, 0.005], [s * 0.06, y + 0.05, 0.02 * (k % 3 - 1)], [s * 0.105, y + 0.12, 0.03 * (k % 3 - 1)]]); } }
  PIECES.branch = {f:(p) => { let d = 9; tw.forEach((P, b) => { d = Math.min(d, poly(p, P, b ? 0.0055 : 0.008, 0.004)); for (let i = 1; i < P.length; i++) for (let k = 0; k < 3; k++) { const t = (k + 0.5) / 3, c = [0, 1, 2].map(a => P[i - 1][a] + (P[i][a] - P[i - 1][a]) * t); if (sph(p, c, 0.09) > 0.02) continue; for (const s of [-1, 1]) d = Math.min(d, leaf(p, c, norm([s * 0.8, 0.75, 0.45 * Math.sin(b * 2 + k * 3 + s)]), 0.075, 0.012, 0.004)); } }); { const e = P => P[P.length - 1]; tw.forEach(P => { d = Math.min(d, leaf(p, e(P), [0, 1, 0], 0.07, 0.012, 0.004)); }); } return d; }, mn:[-0.22, -0.03, -0.12], mx:[0.22, 0.48, 0.12], step:0.0058};
}
// ------------------------------------------------------------------ the three seated allegories (stone). Seat top at y 0.5; they face +z
function seated(p, o) {
  const x = p[0], y = p[1], z = p[2], w = 0.4 * vn(x * 5, y * 5, z * 5), s = [Math.abs(x), y, z], kl = o.kl || [0.16, 0.6, 0.42], kr = o.kr || [-0.15, 0.57, 0.45];
  // the draped mass: seat, thighs, shins and the curtain of cloth between them, creased by folds that fan out from the lap to the hem
  let d = box(p, [0, 0.24, -0.08], [0.3, 0.26, 0.24], 0.09);
  d = u(d, u(cap(p, [0.1, 0.58, -0.05], kl, 0.115, 0.088), cap(p, [-0.1, 0.58, -0.05], kr, 0.115, 0.088), 0.06), 0.07);
  d = u(d, u(cap(p, kl, [kl[0] + 0.005, 0.07, kl[2] - 0.02 + (o.fl || 0)], 0.085, 0.068), cap(p, kr, [kr[0] - 0.01, 0.07, kr[2] + (o.fr || 0)], 0.085, 0.068), 0.06), 0.06);
  { const t = cl(1 - y / 0.62); d = u(d, box(p, [0, 0.28, 0.22 + 0.05 * t], [0.23 + 0.12 * t, 0.29, 0.15 + 0.06 * t], 0.09), 0.08); }
  if (d < 0.2) { const a = Math.atan2(z - 0.02, x), t = cl(1 - y / 0.66), ph = a * 10.5 + 1.3 * Math.sin(y * 5.2 + a * 3) + 1.1 * Math.sin(a * 4.3 + 1) + w * 2; d -= (0.004 + 0.034 * Math.pow(t, 0.75)) * tube(ph) * (y < 0.64 ? 1 : 0.4) + 0.006 * tube(ph * 2.7 + 1) * t; d -= 0.0085 * tube(z * 24 + Math.abs(x) * 9 + w * 3) * sm(0.5, 0.62, y) * (1 - sm(0.72, 0.8, y)) * sm(-0.05, 0.1, z); d = Math.max(d, -y); }
  if (!o.noSwag) for (const [yy, dep] of [[0.52, 0.2], [0.42, 0.24], [0.3, 0.26]]) { const P = []; for (let i = 0; i <= 8; i++) { const t = i / 8; P.push([kr[0] + (kl[0] - kr[0]) * t, yy + 0.05 - dep * 4 * t * (1 - t) * 0.28, 0.43 + 0.05 * Math.sin(Math.PI * t)]); } d = u(d, poly(p, P, 0.018), 0.075); }
  d = u(d, ell(p, [kl[0], 0.03, kl[2] + 0.09 + (o.fl || 0)], [0.042, 0.032, 0.09]), 0.012); d = u(d, ell(p, [kr[0], 0.03, kr[2] + 0.09 + (o.fr || 0)], [0.042, 0.032, 0.09]), 0.012);   // feet
  for (const q of [kl, kr]) for (let i = 0; i < 5; i++) d = u(d, sph(p, [q[0] - 0.03 + i * 0.015, 0.018, q[2] + 0.17 + (q === kl ? o.fl || 0 : o.fr || 0) - Math.abs(i - 1) * 0.006], 0.011), 0.004);
  d = u(d, Math.max(box(p, [0, 0.46, -0.19], [0.27, 0.42, 0.1], 0.08) - 0.024 * tube(x * 22 + Math.sin(y * 6) + w), 0.02 - y), 0.07);   // the mantle behind her
  // torso, girdle, breasts, crossed folds
  const lean = o.lean || 0, tx = x - lean * (y - 0.6); let T = ell([tx, y, z], [0, 0.93, -0.06], [0.155, 0.2, 0.115]); T = u(T, ell(p, [0, 0.64, -0.06], [0.185, 0.13, 0.15]), 0.09); T = u(T, sph([Math.abs(tx), y, z], [0.074, 0.96, 0.035], 0.063), 0.04); T = u(T, cap([Math.abs(tx), y, z], [0.03, 1.1, -0.07], [0.165, 1.07, -0.07], 0.05, 0.056), 0.05);
  T -= 0.0105 * tube((y + Math.abs(tx) * 0.9) * 33 + w * 2.5) * (1 - sm(1.02, 1.1, y)); d = u(d, T, 0.05); d = u(d, Math.hypot(Math.hypot(tx / 1.3, z + 0.055) - 0.115, y - 0.8) - 0.017 + 0.003 * Math.sin(Math.atan2(z, tx) * 40), 0.01);
  d = u(d, cap(p, [lean * 0.5, 1.09, -0.06], [lean * 0.55, 1.2, -0.04], 0.052, 0.046), 0.03);
  d = u(d, poly(p, [[0.17, 1.1, -0.04], [0.22, 0.9, -0.1], [0.25, 0.65, -0.08], [0.29, 0.4, 0.0], [0.31, 0.12, 0.04]], 0.05, 0.08) - 0.016 * tube(x * 36 + z * 26 + w), 0.06); if (!o.bareR) d = u(d, poly(p, [[-0.17, 1.09, -0.05], [-0.23, 0.88, -0.1], [-0.27, 0.62, -0.05], [-0.31, 0.2, 0.02]], 0.05, 0.075) - 0.016 * tube(x * 36 - z * 26 + w), 0.06);   // the mantle's edges
  for (const sg of [1, -1]) d = u(d, ell(p, [sg * 0.185 + lean * 0.45, 1.06, -0.06], [0.07, 0.08, 0.075]) - 0.007 * tube(y * 50 + x * 30), 0.025);
  for (const A of o.arms) { d = u(d, arm(p, A[0], A[1], A[2]), 0.02); d = u(d, hand(p, A[2], norm(A[3]), norm(A[4]), 1.1, A[5]), 0.012); }
  return d; }
const headAt = (c, yaw, pitch, o) => (p) => { const q = toHead(p, c, yaw, pitch).map(v => v / 1.09); let d = u(face(q), cap(p, [c[0] * 0.8, 1.12, -0.055], [c[0], c[1] - 0.05, c[2] - 0.015], 0.05, 0.046), 0.025); d = u(d, hair(q), 0.004); return o ? o(q, d, p) : d; };
const SB = {mn:[-0.62, -0.02, -0.4], mx:[0.62, 1.32, 0.72], step:0.0098};
{ // Liberté: the torch high in her left hand, her right on her knee with the broken chain, an oak behind
  const HC = [0.01, 1.285, -0.02];
  PIECES.liberte = Object.assign({}, SB, {mx:[0.66, 1.9, 0.72], f:(p) => { let d = seated(p, {arms:[[[0.18, 1.07, -0.06], [0.36, 1.24, 0.0], [0.45, 1.49, 0.03], [0.1, 1, 0.1], [-0.3, 0, 1], 0.95], [[-0.18, 1.06, -0.06], [-0.26, 0.82, 0.06], [-0.15, 0.7, 0.3], [0.1, -0.35, 1], [1, 0.1, 0], 0.5]], kl:[0.17, 0.56, 0.44], kr:[-0.14, 0.62, 0.4], sw:0.05});
    d = Math.min(d, cap(p, [0.44, 1.46, 0.045], [0.48, 1.68, 0.05], 0.018, 0.026)); d = u(d, ell(p, [0.482, 1.69, 0.05], [0.048, 0.02, 0.048]), 0.01); d = u(d, ell(p, [0.487, 1.765, 0.05], [0.042, 0.075, 0.042]) - 0.012 * tube(Math.atan2(p[2] - 0.05, p[0] - 0.487) * 2.5 + p[1] * 40), 0.01);   // torch
    for (let i = 0; i < 5; i++) { const c = [-0.12 + 0.02 * i, 0.64 - i * 0.052, 0.47 + 0.012 * i], q = rot(p, c, 1, i % 2 ? 1.5 : 0), a = Math.hypot(q[0] / 1, q[1] / 1.4), r = Math.hypot(a - 0.022, q[2]) - 0.008; d = Math.min(d, r); }   // chain
    return d; }});
  PIECES.liberteHead = {f:headAt(HC, 0.55, 0.02), mn:[-0.16, 1.1, -0.2], mx:[0.18, 1.45, 0.17], step:0.0052};
}
{ // Égalité: the flag of the Republic in her right hand, the level on her lap under her left
  const HC = [0.02, 1.28, -0.02];
  PIECES.egalite = Object.assign({}, SB, {mx:[0.62, 1.95, 0.72], f:(p) => { let d = seated(p, {arms:[[[-0.18, 1.07, -0.06], [-0.32, 0.99, 0.03], [-0.36, 1.18, 0.12], [0.1, 1, 0.2], [0.5, 0, 1], 0.95], [[0.18, 1.06, -0.06], [0.26, 0.83, 0.05], [0.07, 0.72, 0.27], [-0.8, -0.15, 0.5], [0.3, 0.1, 1], 0.4]], kl:[0.17, 0.6, 0.42], kr:[-0.15, 0.58, 0.43]});
    d = Math.min(d, cap(p, [-0.31, 0.02, 0.17], [-0.385, 1.72, 0.12], 0.014)); d = Math.min(d, sph(p, [-0.387, 1.72, 0.12], 0.026)); d = u(d, Math.max(Math.abs(p[0] + 0.39) * 0.8 + Math.abs(p[1] - 1.81) * 0.42 - 0.04, Math.abs(p[2] - 0.12) - 0.01), 0.01);   // staff and spearhead
    { const t = cl((1.62 - p[1]) / 1.15), cx = -0.4 - 0.03 * t, hx = 0.035 + 0.1 * t; d = u(d, Math.max(box(p, [cx, 1.02, 0.07 - 0.05 * t], [hx, 0.6, 0.035 + 0.03 * t], 0.03) - 0.02 * tube((p[0] - cx) * 42 / (0.7 + t) + 1.5 * Math.sin(p[1] * 4)), 0.42 + 0.06 * Math.sin(p[0] * 40) - p[1]), 0.012); }   // the furled flag
    { const q = rot(rot(p, [0.0, 0.7, 0.36], 0, -1.05), [0, 0, 0], 1, 0), T = [[0, 0.17, 0], [-0.19, -0.1, 0], [0.19, -0.1, 0]]; for (let k = 0; k < 3; k++) d = Math.min(d, cap(q, T[k], T[(k + 1) % 3], 0.019)); d = Math.min(d, cap(q, [0, 0.16, 0.01], [0, -0.08, 0.01], 0.006), sph(q, [0, -0.07, 0.012], 0.02)); }   // the level and its plumb bob
    return d; }});
  PIECES.egaliteHead = {f:headAt(HC, 0.75, 0.0, (q, d) => u(d, Math.hypot(Math.hypot(q[0], q[2] + 0.02) - 0.098, q[1] - 0.075) - 0.012, 0.006)), mn:[-0.15, 1.1, -0.2], mx:[0.2, 1.45, 0.17], step:0.0052};
}
{ // Fraternité: looking down on two children who read a book between her knees; a bouquet in her arm, a sheaf of wheat at her side
  const HC = [-0.01, 1.27, 0.0];
  const child = (p, o, m, lean, tx) => { const X = (a) => [o[0] + m * a[0], o[1] + a[1], o[2] + a[2]]; let d = cap(p, X([0, 0.09, 0]), X([lean, 0.26, 0.02]), 0.066, 0.056); for (const s of [-1, 1]) { d = u(d, cap(p, X([s * 0.045, 0.06, 0.02]), X([s * 0.075, 0.12, 0.17]), 0.045, 0.036), 0.03); d = u(d, cap(p, X([s * 0.075, 0.12, 0.17]), X([s * 0.055, 0.0, 0.23]), 0.034, 0.024), 0.015); d = u(d, ell(p, X([s * 0.055, -0.01, 0.265]), [0.022, 0.018, 0.042]), 0.012);
      d = u(d, cap(p, X([lean + s * 0.06, 0.255, 0.02]), X([s * 0.085 + tx * 0.3, 0.17, 0.09]), 0.027, 0.022), 0.015); d = u(d, cap(p, X([s * 0.085 + tx * 0.3, 0.17, 0.09]), X([tx + s * 0.035, 0.19, 0.165]), 0.022, 0.018), 0.01); } return d; };
  const A = [-0.115, 0.13, 0.4], B = [0.105, 0.12, 0.42];
  PIECES.fraternite = Object.assign({}, SB, {f:(p) => { let d = seated(p, {arms:[[[-0.18, 1.06, -0.06], [-0.29, 0.86, 0.06], [-0.14, 0.83, 0.23], [0.8, 0.1, 0.5], [0.1, 1, 0.1], 0.5], [[0.18, 1.06, -0.06], [0.3, 0.82, 0.04], [0.24, 0.66, 0.26], [0, -0.4, 1], [1, 0, 0], 0.4]], kl:[0.24, 0.59, 0.36], kr:[-0.25, 0.59, 0.36], noSwag:1});
    d = u(d, box(p, [0, 0.06, 0.45], [0.27, 0.075, 0.17], 0.03), 0.02); d = u(d, child(p, A, 1, 0.02, 0.1), 0.01); d = u(d, child(p, B, -1, 0.02, 0.1), 0.01);
    { const q = rot(p, [0, 0.33, 0.585], 0, 0.7), s = [Math.abs(q[0]), q[1], q[2]]; d = Math.min(d, box(s, [0.05, -0.012 + s[0] * 0.25, 0], [0.052, 0.009, 0.05], 0.004)); }   // the open book
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.028 * Math.sqrt(i), c = [-0.2 + Math.cos(a) * r, 0.8 + Math.sin(a) * r * 0.9, 0.3 - r * 0.35]; const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; if (Math.hypot(...q) < 0.08) d = u(d, Math.hypot(...q) - 0.03 - 0.006 * Math.sin(Math.atan2(q[1], q[0]) * 5 + Math.hypot(q[0], q[1]) * 160), 0.004); }   // bouquet
    for (let i = 0; i < 17; i++) { const a = (i - 8) * 0.033, b = [0.4 + a * 0.5, 0.02, 0.05 + (i % 4) * 0.03], e = [0.42 + a * 1.1, 0.66 + 0.05 * (i % 3) - a * a, 0.02 + (i % 4) * 0.06]; d = Math.min(d, cap(p, b, e, 0.013, 0.009)); d = Math.min(d, ell(p, [e[0] + a * 0.1, e[1] + 0.06, e[2]], [0.02, 0.07, 0.02]) - 0.004 * Math.sin(p[1] * 220)); }
    d = Math.min(d, Math.hypot(Math.hypot((p[0] - 0.42) * 0.9, p[2] - 0.11) - 0.07, p[1] - 0.36) - 0.016);   // wheat, bound
    return d; }});
  PIECES.fraterniteHead = {f:headAt(HC, 0.1, 0.38), mn:[-0.17, 1.08, -0.2], mx:[0.17, 1.42, 0.18], step:0.0052};
  const kh = (c, yaw, pitch) => (p) => { const k = 0.82, q = toHead(p, c, yaw, pitch).map(v => v / k); return u(u(face(q, {child:1}), cap(q, [0, -0.06, -0.01], [0, -0.16, -0.02], 0.036), 0.02), hair(q, {curls:1}), 0.006) * k; };
  const f1 = kh([-0.085, 0.485, 0.435], 0.6, 0.5), f2 = kh([0.082, 0.465, 0.455], -0.35, 0.45);
  PIECES.children = {f:(p) => Math.min(f1(p), f2(p)), mn:[-0.2, 0.33, 0.3], mx:[0.2, 0.62, 0.6], step:0.0052};
}
// ------------------------------------------------------------------ the lion of universal suffrage: standing, 3 m high; his body runs along x (tail at +x), his head turned to the square (+z)
{
  const HD = [-0.98, 2.2, 0.34], yaw = -0.35;
  const f = (p) => { const x = p[0], y = p[1], z = p[2]; let d = 9;
    if (y > 0.9) { d = cap(p, [-0.62, 1.55, 0], [0.55, 1.62, 0], 0.5, 0.4); d = u(d, ell(p, [-0.68, 1.6, 0.0], [0.46, 0.6, 0.46]), 0.15); d = u(d, ell(p, [0.78, 1.55, 0], [0.42, 0.46, 0.38]), 0.16); d = u(d, ell(p, [0.1, 1.3, 0], [0.6, 0.25, 0.3]), 0.2);
      d = u(d, ell([x, y, Math.abs(z)], [-0.62, 1.5, 0.36], [0.24, 0.36, 0.12]), 0.07); d = u(d, ell([x, y, Math.abs(z)], [0.72, 1.4, 0.3], [0.3, 0.38, 0.12]), 0.08); d = u(d, cap(p, [-0.4, 2.0, 0], [0.9, 1.93, 0], 0.07), 0.12);   // shoulder, thigh, the line of the back
      d -= 0.007 * tube(x * 21 + y * 13 + 3 * vn(x * 4, y * 4, z * 4)) * sm(0.95, 1.1, y);
      if (x > -0.3 && x < 0.5) d -= 0.012 * Math.sin(x * 24 + y * 4) * sm(1.1, 1.4, y) * (1 - sm(1.7, 1.9, y)); }
    // legs: [hip, knee, hock, paw] with muscles
    const leg = (h, k, a, q, rs) => { let l = u(cap(p, h, k, rs[0], rs[1]), cap(p, k, a, rs[1], rs[2]), 0.08); l = u(l, cap(p, a, [q[0], 0.12, q[2]], rs[2], rs[2] * 0.95), 0.05); let pw = ell(p, [q[0] - 0.09, 0.09, q[2]], [0.22, 0.11, 0.15]); for (let t = -1.5; t <= 1.5; t++) { const c = [q[0] - 0.24, 0.075, q[2] + t * 0.075]; pw = u(pw, ell(p, c, [0.085, 0.07, 0.042]), 0.02); pw = Math.min(pw, cap(p, [c[0] - 0.07, 0.07, c[2]], [c[0] - 0.115, 0.03, c[2]], 0.016, 0.004)); } return u(l, pw, 0.05); };
    if (y < 1.75) { d = u(d, leg([-0.78, 1.42, 0.24], [-0.86, 0.95, 0.29], [-0.8, 0.45, 0.29], [-0.84, 0, 0.29], [0.26, 0.185, 0.14]), 0.12); d = u(d, leg([-0.62, 1.42, -0.24], [-0.56, 0.95, -0.27], [-0.42, 0.48, -0.27], [-0.4, 0, -0.27], [0.26, 0.185, 0.14]), 0.12);
      d = u(d, leg([0.78, 1.45, 0.2], [0.6, 0.92, 0.26], [0.92, 0.52, 0.27], [0.8, 0, 0.27], [0.32, 0.2, 0.125]), 0.12); d = u(d, leg([0.88, 1.45, -0.2], [0.88, 0.92, -0.25], [1.26, 0.56, -0.26], [1.18, 0, -0.26], [0.32, 0.2, 0.125]), 0.12); }
    if (x > 1.0) { const P = [[1.12, 1.62, 0], [1.42, 1.5, 0.04], [1.6, 1.15, 0.1], [1.62, 0.8, 0.14], [1.76, 0.6, 0.17], [1.93, 0.66, 0.17], [1.99, 0.84, 0.15]]; d = u(d, poly(p, P, 0.075, 0.05), 0.06); d = u(d, ell(p, [1.99, 0.96, 0.14], [0.12, 0.23, 0.11]) - 0.03 * tube(Math.atan2(z - 0.14, x - 1.99) * 3 + y * 9), 0.06); }
    // the mane: thick locks from the brow down the chest and back over the shoulders
    { const c = [-0.86, 1.92, 0.14], q = [x - c[0], y - c[1], z - c[2]], a = Math.atan2(q[1], q[0] * 0.8 + q[2] * 0.6), e = Math.atan2(q[2], q[0]), n = vn(x * 3.2, y * 3.2, z * 3.2); let m = ell(p, c, [0.56, 0.74, 0.55]); m = u(m, ell(p, [-0.95, 1.4, 0.12], [0.34, 0.5, 0.36]), 0.15); if (m < 0.25) m -= 0.05 * tube(a * 6 + y * 5 + n * 2.2 + e * 2) + 0.026 * tube(y * 17 + a * 5 + e * 7 + n * 3) + 0.012 * Math.sin(y * 38 + e * 14 + n * 5); d = u(d, m, 0.06); }
    return d; };
  const head = (p) => { let q = rot(p, HD, 1, yaw); q = rot(q, [0, 0, 0], 0, 0.1); const s = [Math.abs(q[0]), q[1], q[2]];
    let d = ell(q, [0, 0.05, 0.02], [0.3, 0.33, 0.3]); d = u(d, cap(q, [0, 0.16, 0.24], [0, -0.01, 0.5], 0.1, 0.088), 0.08); d = u(d, box(q, [0, -0.13, 0.4], [0.14, 0.115, 0.165], 0.08), 0.08); d = u(d, ell(q, [0, -0.01, 0.59], [0.1, 0.055, 0.05]), 0.025);
    d = u(d, ell(s, [0.085, -0.125, 0.52], [0.095, 0.088, 0.085]), 0.04); d = u(d, ell(q, [0, -0.265, 0.37], [0.115, 0.075, 0.12]), 0.05); d = u(d, cap(s, [0.05, 0.165, 0.33], [0.21, 0.165, 0.24], 0.056), 0.05); d = sub(d, ell(s, [0.135, 0.065, 0.335], [0.07, 0.045, 0.06]), 0.02); d = u(d, sph(s, [0.13, 0.062, 0.262], 0.048), 0.008); d = u(d, cap(s, [0.085, 0.095, 0.3], [0.185, 0.085, 0.265], 0.014), 0.012);
    d = sub(d, cap(q, [-0.13, -0.215, 0.53], [0.13, -0.215, 0.53], 0.018), 0.025); d = sub(d, cap(q, [0, -0.06, 0.625], [0, -0.18, 0.62], 0.011), 0.018); for (const k of [0, 1, 2]) d = sub(d, sph(s, [0.07 + k * 0.035, -0.11 - (k % 2) * 0.03, 0.6 - k * 0.022], 0.007), 0.008); d = sub(d, sph(s, [0.052, -0.025, 0.632], 0.02), 0.015); d = u(d, ell(s, [0.2, -0.05, 0.2], [0.1, 0.13, 0.1]), 0.05);
    { const a = Math.atan2(q[1], q[0]), r = Math.hypot(q[0], q[1] - 0.02), n = vn(q[0] * 7, q[1] * 7, q[2] * 7); let m = Math.hypot(r - 0.43, (q[2] - 0.02) * 0.9) - 0.17; m -= 0.045 * tube(a * 8 + r * 7 + n * 1.5) + 0.016 * tube(a * 19 + r * 22 + n * 3); d = u(d, m, 0.05); }   // the ruff round the face
    d = u(d, ell(s, [0.27, 0.33, 0.08], [0.1, 0.1, 0.055]), 0.03); return sub(d, ell(s, [0.275, 0.33, 0.14], [0.06, 0.06, 0.045]), 0.02); };
  PIECES.lion = {f, mn:[-1.62, -0.03, -0.72], mx:[2.2, 2.75, 0.85], step:0.03, ao:[0.05, 0.15, 0.4]};
  PIECES.lionHead = {f:head, mn:[-1.7, 1.5, -0.2], mx:[-0.3, 2.95, 1.02], step:0.0175, ao:[0.04, 0.1, 0.25]};
}
// the urn of universal suffrage: a square bronze casket with a flared lid and lion-paw feet; palms behind the lion
PIECES.urn = {f:(p) => { const y = p[1], P = [[0, 0.5], [0.14, 0.52], [0.2, 0.4], [0.5, 0.36], [0.62, 0.46], [0.72, 0.5], [1.95, 0.58], [2.05, 0.7], [2.2, 0.72], [2.28, 0.6], [2.5, 0.42], [2.62, 0.44], [2.7, 0.3], [2.75, 0.1]]; let w = 0.1; for (let i = 0; i < P.length - 1; i++) if (y >= P[i][0] && y <= P[i + 1][0]) w = P[i][1] + (P[i + 1][1] - P[i][1]) * sm(P[i][0], P[i + 1][0], y);
    const m = [Math.abs(p[0]), Math.abs(p[2])]; let d = Math.max(m[0] - w, m[1] - w * 0.8, -y, y - 2.75) * 0.8; if (y > 0.85 && y < 1.85) { const q = Math.max(Math.abs(p[0]) - 0.4, Math.abs(y - 1.35) - 0.38), r = Math.abs(q) - 0.03; d = Math.max(d, -Math.max(q + 0.03, 0.03 - (m[1] - w * 0.8 + 0.06))); d = Math.min(d, Math.max(r, Math.abs(m[1] - w * 0.8) - 0.03)); d = Math.min(d, Math.max(Math.hypot(p[0], y - 1.35) - 0.2 - 0.03 * Math.cos(Math.atan2(y - 1.35, p[0]) * 8), m[1] - w * 0.8 - 0.015)); }
    if (y > 2.0 && y < 2.25) d -= 0.018 * tube(p[0] * 26) * (m[1] > w * 0.7 ? 1 : 0); return d; }, mn:[-0.8, -0.03, -0.66], mx:[0.8, 2.8, 0.66], step:0.026, ao:[0.04, 0.1, 0.25]};
PIECES.palm = {f:(p) => { let d = 9; for (let b = 0; b < 3; b++) { const A = [0, 0, 0], a0 = 0.5 + b * 0.42, P = []; for (let i = 0; i <= 6; i++) { const t = i / 6, a = a0 + t * 0.35; P.push([Math.cos(a) * 1.5 * t, Math.sin(a) * 1.5 * t - 0.2 * t * t, 0.05 * b - 0.1]); } d = Math.min(d, poly(p, P, 0.03, 0.015)); for (let i = 1; i <= 6; i++) for (const s of [-1, 1]) { const c = P[i], q = P[i - 1], t = norm([c[0] - q[0], c[1] - q[1], 0]); if (sph(p, c, 0.5) > 0.1) continue; d = Math.min(d, leaf(p, c, norm([t[0] * 0.75 - s * t[1] * 0.65, t[1] * 0.75 + s * t[0] * 0.65, 0.12]), 0.46 - i * 0.03, 0.045, 0.014)); const m = [0, 1, 2].map(k => (c[k] + q[k]) / 2); d = Math.min(d, leaf(p, m, norm([t[0] * 0.75 - s * t[1] * 0.65, t[1] * 0.75 + s * t[0] * 0.65, 0.05]), 0.44 - i * 0.03, 0.045, 0.014)); } } return d; }, mn:[-0.5, -0.4, -0.3], mx:[1.9, 1.9, 0.3], step:0.02, ao:[0.04, 0.1, 0.2]};
// ------------------------------------------------------------------ architectural sculpture on the shaft, bent to its radius
const bent = (f, R) => (p) => { const a = Math.atan2(p[0], p[2] + R); return f([a * R, p[1], Math.hypot(p[0], p[2] + R) - R]); };
{ // the arms of Paris: the ship under its mural crown, oak and laurel, on a scrolled cartouche (2.4 x 3.4 m)
  const f = (p) => { const [x, y, z] = p, X = Math.abs(x), s = [X, y, z]; let d = Math.max(z + 0.0, -z - 0.12, Math.hypot(x / 1.05, y / 1.4) - 1.0) + 0.02;
    const sh = (g) => { const w = y > -0.1 ? 0.62 : 0.62 * Math.sqrt(Math.max(0, 1 - Math.pow((-0.1 - y) / 0.68, 2))); return Math.max(X - w - g, y - 0.55 - g, -0.78 - g - y); };
    d = u(d, Math.max(sh(0.09), z - 0.2), 0.05) ; d = Math.max(d, -Math.max(sh(0), 0.1 - z)); d = Math.min(d, Math.max(sh(0), z - 0.11));
    { // ship: hull, mast, bellied sail, waves; three fleurs-de-lis above
      const q = [x, y + 0.18, z - 0.11]; d = u(d, Math.max(ell(q, [0, 0, 0], [0.42, 0.24, 0.09]), q[1] - 0.02 - 0.35 * q[0] * q[0]), 0.01); d = Math.min(d, cap(q, [0, 0, 0.03], [0, 0.42, 0.03], 0.018)); for (const [sx, sy, sw, sh] of [[0, 0.24, 0.2, 0.13], [-0.27, 0.17, 0.09, 0.085], [0.27, 0.17, 0.09, 0.085]]) { const tx = (q[0] - sx) / sw, ty = (q[1] - sy) / sh; d = u(d, Math.max(Math.abs(tx) * sw - sw * (1 - 0.14 * ty), Math.abs(ty) * sh - sh, Math.abs(q[2] - 0.07 * Math.sqrt(cl(1 - tx * tx)) * Math.sqrt(cl(1.05 - ty * ty))) - 0.014 - 0.004 * tube(ty * 6)), 0.006); d = Math.min(d, cap(q, [sx - sw * 0.95, sy + sh, 0.03], [sx + sw * 0.95, sy + sh, 0.03], 0.012), cap(q, [sx, 0, 0.02], [sx, sy + sh + 0.06, 0.02], 0.012)); } for (const k of [-0.12, 0.0, 0.12]) d = Math.min(d, cap(q, [k - 0.1, 0.02, 0.07], [k + 0.05, -0.12, 0.05], 0.01));
      d = u(d, Math.max(Math.abs(q[1] + 0.27 + 0.025 * Math.sin(x * 26)) - 0.05, Math.abs(q[2]) - 0.05, X - 0.45), 0.01); for (const k of [-0.36, 0, 0.36]) { d = Math.min(d, leaf(p, [k, 0.31, 0.12], [0, 1, 0], 0.2, 0.042, 0.03), box(p, [k, 0.36, 0.12], [0.05, 0.012, 0.03])); for (const g of [-1, 1]) d = Math.min(d, leaf(p, [k + g * 0.015, 0.35, 0.12], norm([g * 0.9, 0.75, 0]), 0.12, 0.032, 0.03)); } }
    // scrolls at the corners
    for (const [cx, cy, r, sg] of [[0.72, 0.66, 0.2, 1], [0.74, -0.45, 0.17, -1], [0.34, -1.0, 0.17, 1]]) { const a = Math.atan2(y - cy, X - cx), rr = Math.hypot(X - cx, y - cy), sp = Math.abs(((rr / r * 2 + sg * a / (2 * Math.PI)) % 1 + 1) % 1 - 0.5) * r / 2; if (rr < r * 1.05) d = u(d, Math.hypot(Math.max(0, 0.02 - sp + 0.02), Math.max(0, z - 0.2)) + Math.max(0, rr - r) - 0.03 + (sp < 0.03 ? 0.04 : 0), 0.02); }
    // the mural crown: five towers
    { const q = [x, y - 0.95, z]; d = u(d, Math.max(Math.abs(q[0]) - 0.5, Math.abs(q[1]) - 0.13, z - 0.24 + q[0] * q[0] * 0.3), 0.015); for (let k = -2; k <= 2; k++) { const c = k * 0.22; d = Math.min(d, Math.max(Math.abs(q[0] - c) - 0.075, Math.abs(q[1] - 0.2) - 0.13, z - 0.27 + c * c * 0.35)); for (const g of [-1, 0, 1]) d = Math.min(d, Math.max(Math.abs(q[0] - c - g * 0.055) - 0.018, Math.abs(q[1] - 0.36) - 0.04, z - 0.27 + c * c * 0.35)); d = Math.max(d, -Math.max(Math.abs(q[0] - c) - 0.02, Math.abs(q[1] - 0.17) - 0.05, 0.2 - z - c * c * 0.35 + 0.0)); } }
    // branches of oak and laurel up both sides, crossed under the shield
    for (let i = 0; i < 13; i++) { const t = i / 12, a = -1.35 + t * 2.35, c = [Math.cos(a) * 0.98, Math.sin(a) * 1.22 - 0.05, 0.09]; if (sph(s, c, 0.3) > 0.12) continue; const tg = norm([-Math.sin(a) * 0.98, Math.cos(a) * 1.22, 0.12]); for (const g of [-1, 0, 1]) d = Math.min(d, leaf(s, [c[0], c[1], 0.1 + 0.03 * (g === 0)], norm([tg[0] - g * tg[1] * 0.75, tg[1] + g * tg[0] * 0.75, 0.28]), 0.25, 0.062, 0.018)); if (i % 2) d = Math.min(d, sph(s, [c[0], c[1], 0.17], 0.042)); }
    return d; };
  PIECES.arms = {f:bent(f, 2.62), mn:[-1.35, -1.45, -0.5], mx:[1.35, 1.5, 0.35], step:0.018, ao:[0.03, 0.08, 0.2]};
}
// the shell-and-scroll crest over the lion
PIECES.crest = {f:(p) => { const [x, y, z] = p, X = Math.abs(x), a = Math.atan2(y, X), r = Math.hypot(x, y); let d = Math.max(r - 0.62 - 0.04 * Math.cos(a * 14), -y, Math.abs(z) - 0.1 - 0.05 * tube(a * 7) * sm(0.15, 0.5, r)) * 0.8; d = u(d, ell(p, [0, 0.12, 0.05], [0.2, 0.16, 0.14]), 0.04); for (const [cx, cy, R] of [[0.78, 0.2, 0.2], [1.2, 0.1, 0.11]]) { const q = Math.hypot(X - cx, y - cy); d = u(d, Math.max(q - R, Math.abs(z) - 0.13), 0.05); d = sub(d, Math.max(Math.abs(q - R * 0.55) - 0.018, 0.08 - z), 0.01); } return u(d, Math.max(X - 1.3, Math.abs(y - 0.03) - 0.05, Math.abs(z) - 0.14), 0.03); }, mn:[-1.4, -0.06, -0.24], mx:[1.4, 0.76, 0.26], step:0.017, ao:[0.03, 0.08, 0.2]};
// one swag of the bronze garland under Marianne's feet: leaves and fruit, hung between two ribbons (bent, radius 2.18, 45 degrees)
PIECES.swag = {f:bent((p) => { const [x, y, z] = p, L = 0.856, t = x / L; const cy = -0.3 * (1 - t * t), dx = 0.7 * t; const R = 0.1 + 0.05 * (1 - t * t), q = [x, y - cy, z - 0.06], r = Math.hypot(q[1] * Math.cos(dx), q[2]), a = Math.atan2(q[2], q[1]); let d = Math.max(r - R - 0.045 * Math.abs(Math.sin(x * 19 + a * 1.5) * Math.sin(a * 2.5 + x * 7)), Math.abs(x) - L) * 0.75; for (let i = -4; i <= 4; i++) { const u0 = i / 4.5, c = [u0 * L, -0.3 * (1 - u0 * u0) + 0.03 * (i % 2), 0.06 + R + 0.01]; d = Math.min(d, sph(p, c, 0.05)); }
    const s = [Math.abs(x), y, z]; d = u(d, ell(s, [L - 0.02, 0.05, 0.08], [0.09, 0.1, 0.07]), 0.02); d = Math.min(d, leaf(s, [L - 0.05, 0.02, 0.09], norm([-0.25, -1, 0]), 0.42, 0.05, 0.015)); return d; }, 2.18), mn:[-0.92, -0.6, -0.3], mx:[0.92, 0.25, 0.32], step:0.0165, ao:[0.03, 0.08, 0.18]};
PIECES.rosette = {f:(p) => { const r = Math.hypot(p[0], p[1]), a = Math.atan2(p[1], p[0]), z = p[2]; let d = Math.max(r - 0.27, Math.abs(z) - 0.035); d = u(d, Math.hypot(r - 0.245, z - 0.04) - 0.028, 0.01); d = u(d, Math.max(r - 0.21 - 0.02 * Math.cos(a * 10), Math.abs(z - 0.045) - 0.03 - 0.018 * tube(a * 5)), 0.01); d = u(d, ell(p, [0, 0, 0.09], [0.085, 0.085, 0.09]), 0.02); for (let k = 0; k < 4; k++) { const b = Math.PI / 4 + k * Math.PI / 2; d = u(d, sph(p, [Math.cos(b) * 0.29, Math.sin(b) * 0.29, 0.03], 0.055), 0.015); } return d; }, mn:[-0.4, -0.4, -0.06], mx:[0.4, 0.4, 0.22], step:0.014, ao:[0.02, 0.05, 0.12]};

// ------------------------------------------------------------------ run
const want = process.argv.slice(2), dir = path.join(__dirname, 'cache'); fs.mkdirSync(dir, {recursive:true});
for (const k in PIECES) { const file = path.join(dir, k + '.json'); const P = PIECES[k]; let m;
  if (fs.existsSync(file) && !(want.length === 0 || want.includes(k) || want[0] === 'force')) m = JSON.parse(fs.readFileSync(file)); else { const t = Date.now(); const r = mesh(P.f, P.mn, P.mx, P.step, P.ao); m = {pos:Array.from(r.pos, v => +v.toFixed(5)), nor:Array.from(r.nor, v => +v.toFixed(3)), col:Array.from(r.col, v => +v.toFixed(3)), idx:Array.from(r.idx)}; fs.writeFileSync(file, JSON.stringify(m)); console.log(k, m.pos.length / 3, 'v', m.idx.length / 3, 't', Date.now() - t, 'ms'); }
}
console.log("now run pack.py");
