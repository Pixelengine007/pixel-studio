// HEARSAY, chapter one: the picture. HD pixel art on a 360-wide screen (taller on tall phones), drawn with the studio's pixel engine:
// every pixel stores a colour ramp and a shade step; light lifts shades in clean rings; the dark is a cold twin of every colour.
// A village of ten houses in the snow at the edge of a pine forest, seen from above and a little in front, so that you look into each room.
// The forest is along the top; the path it comes down is the gap in the trees. Nothing that comes out of the trees is ever drawn: only its footprints.
(function () {
  'use strict';
  const RAMP = {
    skyA: ['#04061a', '#070a22', '#0a0e2a', '#0d1332', '#11183a', '#151e44'],
    pine: ['#03080a', '#07100f', '#0c1a17', '#132620', '#1c352b', '#28483a'],
    leaf: ['#040c12', '#08181c', '#0e2826', '#163a30', '#22503a', '#34704a'],
    fog: ['#18223a', '#232f4a', '#30405a', '#41546c', '#56697e', '#70839a'],
    snow: ['#3a4660', '#56668a', '#7c8fb0', '#a6b8d4', '#cfdcee', '#eef4ff'],
    ice: ['#1e2a44', '#2c3c5c', '#3e5278', '#5a7298', '#7e96b8', '#a8bedc'],
    slate: ['#0e1016', '#1a1d26', '#272c38', '#363c4a', '#4a5262', '#606a7c'],
    bark: ['#0c0806', '#1a110c', '#2a1b12', '#3c2a1c', '#4e3a28', '#625038'],
    wood: ['#120808', '#26120f', '#3e1f18', '#5c3022', '#82472e', '#a8653e'],
    plank: ['#1a0c0a', '#341a12', '#52291a', '#743a24', '#9a5230', '#c0703e'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    straw: ['#2a1a08', '#523610', '#7e561a', '#ac7c2a', '#d4a444', '#f0cc74'],
    rope: ['#2a2014', '#4a3a24', '#6e5836', '#94784a', '#b89a62', '#dcc088'],
    stone: ['#0c0a12', '#16141e', '#22202c', '#302c3a', '#423c4c', '#58506a'],
    sp1: ['#0c3a4a', '#16627a', '#2a94b0', '#5ac8e0', '#a2ecf8', '#e8fcff'],
    sp2: ['#4a1a32', '#7a2a52', '#b84a80', '#e87aa8', '#ffb4d0', '#fff0f6'],
    sp3: ['#14321a', '#245a2c', '#3e8a44', '#6ec06a', '#aee6a0', '#effff0'],
    sp4: ['#26204a', '#3e3478', '#5e50aa', '#8a7ad8', '#beb2f4', '#f2eeff'],
    sp5: ['#4a300a', '#7a5212', '#b07c1e', '#e8b040', '#ffdc7a', '#fff8d8'],
    toad: ['#0f1a0c', '#1e3016', '#30481e', '#466428', '#628434', '#8aa848'],
    tent: ['#14081e', '#261034', '#3e1a50', '#5e2a6c', '#88428a', '#b46aa8'],
    dawnB: ['#7c4664', '#9a5466', '#b86866', '#d48262', '#eaa262', '#f8c878'],
    dust: ['#1a181c', '#2a272c', '#3e3a40', '#57525a', '#766f76', '#9a9296'],
    rock: ['#12121e', '#232434', '#383a4e', '#53566c', '#767a90', '#a4a8ba'],
    velvet: ['#04100c', '#0a2018', '#123326', '#1c4a36', '#2a6448', '#40825e'],
    wine: ['#14040a', '#280812', '#44101c', '#641826', '#882232', '#ac3842'],
    rose: ['#1e0c12', '#36161f', '#52242e', '#70343c', '#8e4a4c', '#ac6660'],
    paper: ['#1a160a', '#2e2812', '#463c1c', '#60542a', '#7c6e3c', '#9a8c54'],
  };
  const NAMES = Object.keys(RAMP), RI = {};
  NAMES.forEach((k, i) => { RI[k] = i; });
  const COL32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); COL32[i * 6 + s] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; }));
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  function hash(x, s) { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function hash2(x, y, s) { const v = Math.sin(x * 127.1 + y * 269.5 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise2(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy); const a = hash2(i, j, s), b = hash2(i + 1, j, s), c = hash2(i, j + 1, s), d = hash2(i + 1, j + 1, s); return (a * (1 - ux) + b * ux) * (1 - uy) + (c * (1 - ux) + d * ux) * uy; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);

  // ---------- pixel buffer ----------
  function Buf(W, H) {
    const N = W * H;
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: new Float32Array(N), box: {} };
    b.put = (x, y, ramp, sh, id = 0, em = 0) => {
      x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return;
      const i = y * W + x; b.R[i] = typeof ramp === 'number' ? ramp : RI[ramp]; b.S[i] = clamp(sh, 0, 5); b.EM[i] = em; b.ID[i] = id;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    b.rect = (x, y, w, h, ramp, sh, id, em) => { for (let py = Math.round(y); py < Math.round(y + h); py++) for (let px = Math.round(x); px < Math.round(x + w); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em); };
    b.ell = (cx, cy, rx, ry, ramp, sh, id, em) => {
      for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) for (let px = Math.floor(cx - rx); px <= Math.ceil(cx + rx); px++) {
        const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry; if (nx * nx + ny * ny > 1) continue;
        b.put(px, py, ramp, sh === undefined ? lit3(nx, ny) : typeof sh === 'function' ? sh(px, py, nx, ny) : sh, id, em);
      }
    };
    b.poly = (pts, ramp, sh, id, em) => {
      const ys = pts.map((p) => p[1]);
      for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
        const Y = py + 0.5, hits = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y)) hits.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
        hits.sort((a, c) => a - c);
        for (let k = 0; k + 1 < hits.length; k += 2) for (let px = Math.ceil(hits[k] - 0.5); px <= Math.floor(hits[k + 1] - 0.5); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em);
      }
    };
    b.line = (x0, y0, x1, y1, ramp, sh, t = 1, id, em) => { const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; for (let a = 0; a < t; a++) for (let c = 0; c < t; c++) b.put(x + a - (t >> 1), y + c - (t >> 1), ramp, typeof sh === 'function' ? sh(i / n) : sh, id, em); } };
    b.outline = (id, rim = true) => {
      const bx = b.box[id]; if (!bx) return;
      const inside = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && b.ID[yy * W + xx] === id;
      const edge = [], rimPx = [];
      for (let y = bx[1]; y <= bx[3]; y++) for (let x = bx[0]; x <= bx[2]; x++) {
        if (!inside(x, y)) continue;
        if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)) edge.push([x, y]);
        else if (rim && (!inside(x + 2, y - 1) || !inside(x + 1, y - 2))) rimPx.push(y * W + x);
      }
      edge.forEach(([x, y]) => { const i = y * W + x; b.S[i] = 0; b.EM[i] = 2; });
      rimPx.forEach((i) => { if (b.EM[i] === 0 || b.EM[i] === 3) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      const r2 = r * r; for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + (py - y) * (py - y); if (d2 < r2) b.L[py * W + px] += s * FALL[(Math.sqrt(d2 / r2) * 256) | 0]; }
    };
    return b;
  }
  // 4-tone ball shading, light from the upper right
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id, em) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id, em);
    }
  }
  // a soft shadow on whatever lies under it: one shade down, never on figures or lit things
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  function ring(b, x, y, r, ramp, sh, gap, t0 = 0) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (gap && ((i + t0) % gap) >= gap / 2) continue; const a = i / n * Math.PI * 2; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  function roomLight(b, h, k) {
    const x = h.x, y0 = h.y - 27, W = b.W;
    for (let py = y0 + 8; py < y0 + 54; py++) for (let px = x - 36; px < x + 36; px++) b.L[py * W + px] += 1.6 * k;
    for (let py = y0 + 54; py < y0 + 54 + 34; py++) { const d = (py - y0 - 54) / 34, hw = 6 + d * 20; for (let px = Math.ceil(x - hw); px <= x + hw; px++) { if (px < 0 || px >= W || py >= b.H) continue; const u = Math.abs(px - x) / hw; b.L[py * W + px] += 2.3 * k * (1 - d) * (u < 0.7 ? 1 : (1 - u) / 0.3); } }
    b.light(x, y0 + 28, 50, 0.9 * k);
  }
  function dashBox(b, x0, y0, w, h, ramp, sh, t0) { let k = Math.floor(t0 || 0); const dot = (x, y) => { if ((k++ % 7) < 4) b.put(x, y, ramp, sh, 0, 1); }; for (let x = x0; x < x0 + w; x++) dot(x, y0); for (let y = y0; y < y0 + h; y++) dot(x0 + w - 1, y); for (let x = x0 + w - 1; x >= x0; x--) dot(x, y0 + h - 1); for (let y = y0 + h - 1; y >= y0; y--) dot(x0, y); }

  // ---------- the 5x7 font, with an outline and a drop shadow ----------
  const F5 = { '+': '00000001000010011111001000010000000', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', '!': '00100001000010000100001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', "'": '00100001000100000000000000000000000', '-': '00000000000000011111000000000000000', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000', '?': '01110100010000100010001000000000100', '(': '00010001000100001000010000010000010', ')': '01000001000001000010000100010001000', ' ': '00000000000000000000000000000000000' };
  function text(ctx, str, x, y, k, col, outline = '#04030a', align = 'center') {
    str = String(str).toUpperCase(); const w = str.length * 6 * k - k; if (align === 'center') x -= w / 2; if (align === 'right') x -= w; x = Math.round(x); y = Math.round(y);
    const cells = [];
    [...str].forEach((ch, n) => { const g = F5[ch] || F5[' ']; for (let r = 0; r < 7; r++) for (let q = 0; q < 5; q++) if (g[r * 5 + q] === '1') cells.push([x + (n * 6 + q) * k, y + r * k]); });
    if (outline) { ctx.fillStyle = outline; cells.forEach(([cx, cy]) => ctx.fillRect(cx - 1, cy - 1, k + 2, k + 2)); cells.forEach(([cx, cy]) => ctx.fillRect(cx + 1, cy + 1, k + 1, k + 1)); }
    ctx.fillStyle = col; cells.forEach(([cx, cy]) => ctx.fillRect(cx, cy, k, k));
  }
  function panel(ctx, x, y, w, h) {
    ctx.fillStyle = '#04030a'; ctx.fillRect(x + 1, y, w - 2, h); ctx.fillRect(x, y + 1, w, h - 2);
    ctx.fillStyle = '#141a33'; ctx.fillRect(x + 2, y + 1, w - 4, h - 2); ctx.fillRect(x + 1, y + 2, w - 2, h - 4);
    ctx.fillStyle = '#26305a'; ctx.fillRect(x + 2, y + 2, w - 4, 1);
  }
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  const wrap = (str, max) => { const out = []; let line = ''; String(str).split(' ').forEach((w) => { if (line && (line + ' ' + w).length > max) { out.push(line); line = w; } else line = line ? line + ' ' + w : w; }); if (line) out.push(line); return out; };

  // ---------- Hearsay ----------
  const TAU = Math.PI * 2, W = 360, STRIP = 64;
  let cache = null;
  const RU = () => window.HSRules;

  // the twelve: coats, scarves, hats; each a face you can tell from the others at a glance
  const CAST = [
    { coat: ['wine', 3], scarf: ['cream', 4], hat: 'cap', hc: ['ink', 2], skin: 'cream', hair: ['wood', 2] },          // Anna
    { coat: ['ink', 2], scarf: ['red', 3], hat: 'cap', hc: ['rope', 3], skin: 'cream', hair: ['straw', 3] },           // Bram
    { coat: ['rope', 2], scarf: ['sp3', 3], hat: 'none', skin: 'cream', hair: ['white', 4], beard: 1 },                // Cor
    { coat: ['velvet', 2], scarf: ['gold', 3], hat: 'hood', skin: 'rope', hair: ['ink', 1] },                          // Dirk
    { coat: ['sp4', 2], scarf: ['white', 4], hat: 'none', skin: 'cream', hair: ['wood', 1], long: 1 },                 // Els
    { coat: ['sp2', 2], scarf: ['sp1', 3], hat: 'cap', hc: ['sp2', 1], skin: 'cream', hair: ['straw', 4], long: 1 },   // Fenna
    { coat: ['dust', 2], scarf: ['wine', 3], hat: 'cap', hc: ['dust', 1], skin: 'cream', hair: ['dust', 4], beard: 1 },// Gerrit
    { coat: ['plank', 2], scarf: ['velvet', 3], hat: 'hood', skin: 'cream', hair: ['ink', 2] },                        // Hendrik
    { coat: ['sp1', 1], scarf: ['straw', 4], hat: 'cap', hc: ['sp1', 0], skin: 'rope', hair: ['ink', 0] },             // Jan
    { coat: ['stone', 3], scarf: ['red', 4], hat: 'none', skin: 'cream', hair: ['white', 3], beard: 1 },               // Klaas
    { coat: ['rose', 3], scarf: ['sp3', 4], hat: 'hood', skin: 'cream', hair: ['straw', 2], long: 1 },                 // Lotte
    { coat: ['tent', 2], scarf: ['gold', 4], hat: 'cap', hc: ['tent', 1], skin: 'rope', hair: ['ink', 1], long: 1 },   // Marta
  ];
  // a villager in winter clothes, feet at (x, y), about 20 pixels tall; o: id, walk (phase), breath, blink, dark (a silhouette while being taken)
  function person(b, x, y, c, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, em = 3, f = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [2, 0, -2, 0][f], lift = f === 1 || f === 3 ? 1 : 0, br = o.breath ? 1 : 0;
    const dark = o.dark, Rm = (r) => (dark ? 'ink' : r), Sh = (s) => (dark ? 0 : s);
    const cr = c.coat[0], cl = c.coat[1], top = y - 17 - lift - br, hem = y - 7 - lift, hy = top - 4.5;
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, Rm(ramp), typeof sh === 'function' ? (px, py) => Sh(sh(px, py)) : Sh(sh), id, em);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, Rm(ramp), Sh(base), id, em);
    // legs and boots, or a long coat
    if (c.long) { for (let r = 0; r < y - hem; r++) { const w = 4 + Math.floor(r * 0.4), py = hem + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w; b.put(px, py, Rm(cr), Sh(cl + (u > 0.45 ? 1 : u < -0.6 ? -1 : 0)), id, em); } } R(x - 4, y - 1, 3, 1, 'ink', 1); R(x + 1, y - 1, 3, 1, 'ink', 1); }
    else for (let s = 0; s < 2; s++) { const lx = s ? x + 2 : x - 2, fx = lx + (s ? sw : -sw); T(lx, hem, fx, y - 2, 1.6, 1.4, 'ink', s ? 2 : 1); R(fx - 1, y - 2, 4, 2, 'ink', (px, py) => (py === y - 2 ? 2 : 0)); }
    // the coat: narrow at the shoulders, a belt, the right side lit
    for (let r = 0; r < hem - top; r++) { const w = r < 1 ? 3 : r < 2 ? 4 : 5, py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / 5; b.put(px, py, Rm(cr), Sh(cl + (u > 0.45 ? 1 : u < -0.55 ? -1 : 0) - (r === 6 ? 1 : 0)), id, em); } }
    if (!c.long) R(x - 5, hem - 1, 10, 1, cr, Math.max(0, cl - 1));
    // arms with mittens
    [[-1, 0], [1, 1]].forEach(([sd, li]) => { const ax = x + sd * 6; T(ax, top + 2, ax + sd * 0.5, top + 9, 1.5, 1.3, cr, Math.max(0, cl - 1 + li)); R(ax - 1, top + 9, 2, 2, c.scarf[0], c.scarf[1]); });
    // the scarf
    R(x - 4, top, 8, 2, c.scarf[0], (px) => (px > x ? c.scarf[1] + 1 : c.scarf[1])); R(x - 5, top + 2, 2, 3, c.scarf[0], c.scarf[1]);
    // the head
    b.ell(x + 0.5, hy, 3.6, 3.9, Rm(c.skin), (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return Sh(l > 0.3 ? 4 : l > -0.45 ? 3 : 2); }, id, em);
    if (c.beard) R(x - 3, hy + 1, 7, 3, c.hair[0], (px, py) => (py === hy + 3 ? c.hair[1] - 1 : c.hair[1]));
    if (c.hat === 'cap') { b.ell(x + 0.5, hy - 2, 4, 2.8, Rm(c.hc[0]), (px) => Sh(px > x + 1 ? c.hc[1] + 1 : c.hc[1]), id, em); R(x - 4, hy - 1, 9, 1, c.hc[0], Math.max(0, c.hc[1] - 1)); b.put(x + 1, hy - 5, Rm(c.scarf[0]), Sh(c.scarf[1] + 1), id, em); }
    else if (c.hat === 'hood') { b.ell(x + 0.5, hy - 1, 4.8, 4.6, Rm(cr), (px, py, nx, ny) => Sh(nx * nx + ny * ny < 0.55 && ny > -0.5 ? -1 : px > x + 1 ? cl + 1 : cl), id, em); b.ell(x + 0.5, hy + 0.2, 3.2, 3.4, Rm(c.skin), (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return Sh(l > 0.3 ? 4 : l > -0.45 ? 3 : 2); }, id, em); if (c.beard) R(x - 2, hy + 2, 5, 2, c.hair[0], c.hair[1]); }
    else { b.ell(x + 0.5, hy - 1.5, 3.9, 2.7, Rm(c.hair[0]), (px) => Sh(px > x + 1 ? c.hair[1] + 1 : c.hair[1]), id, em); if (c.long) { R(x - 4, hy - 1, 1, 4, c.hair[0], c.hair[1]); R(x + 4, hy - 1, 1, 4, c.hair[0], c.hair[1] + 1); } }
    if (!dark) { if (o.blink) R(x - 2, hy, 5, 1, 'ink', 1); else { b.put(x - 2, hy, 'ink', 0, id, em); b.put(x + 2, hy, 'ink', 0, id, em); } b.put(x, hy + 2, 'red', 2, id, em); }
    b.outline(id, !dark);
  }

  // ---------- the village, built once ----------
  function treeLine(sc) { return RU().TOP + sc.OY + RU().FOREST - 10; }
  function pineTree(b, x, base, h, sh, snowy) {
    const trunk = Math.max(2, Math.round(h * 0.18));
    b.rect(x - 1, base - trunk, 2, trunk, 'bark', 2);
    for (let k = 0; k < h - trunk; k++) { const q = k / (h - trunk), w = Math.floor(q * h * 0.36 + (k % 5 === 4 ? 1 : 0)), py = base - h + k; for (let dx = -w; dx <= w; dx++) b.put(x + dx, py, 'pine', dx > w * 0.3 ? sh + 1 : dx < -w * 0.5 ? sh - 1 : sh); if (snowy && k % 5 === 4 && w > 1) for (let dx = Math.max(-w + 1, 0); dx <= w; dx++) b.put(x + dx, py, 'snow', dx > w * 0.4 ? 5 : 4); }
    b.put(x, base - h, 'pine', sh + 1);
  }
  function build(sc, ctx) {
    const H = sc.H, OY = sc.OY, R = RU(), wb = Buf(W, H), TL = treeLine(sc), LY = sc.laneY;
    // snow everywhere, in soft patches of two shades, bluer in the hollows
    for (let y = STRIP - 8; y < H; y++) for (let x = 0; x < W; x++) { const v = noise2(x * 0.045, y * 0.045, 3) * 0.7 + noise2(x * 0.11, y * 0.11, 9) * 0.3; wb.put(x, y, 'snow', v > 0.56 ? 5 : v > 0.3 ? 4 : 3); }
    // the forest along the top: rows of pines, the back rows darker, a gap in the middle where the path comes out
    const rows = []; for (let base = TL + 2, k = 0; base - 22 > STRIP - 14; base -= 9 + (k % 3), k++) rows.push({ base, k });
    rows.reverse().forEach(({ base, k }) => {
      const front = k === 0, sh = front ? 2 : k === 1 ? 2 : k < 4 ? 1 : 1;
      if (k >= 2 && k % 2 === 0) for (let x = 0; x < W; x++) { const h = 2 + Math.round(noise2(x * 0.06, k, 21) * 3); for (let y = base - 10; y < base - 10 + h; y++) { const i = y * W + x; if (y >= STRIP && wb.R[i] === RI.pine) wb.put(x, y, 'fog', 2); } }
      for (let x = -6 + ((k * 7) % 11); x < W + 8; x += 11 + Math.floor(hash(x + k * 97, 5) * 8)) { if (front && x > 158 && x < 202) continue; if (!front && x > 166 && x < 194) continue; pineTree(wb, x, base + Math.floor(hash(x, k) * 3), 18 + Math.floor(hash(x, 6 + k) * 16), sh, k < 2); }
    });
    // the floor of the forest, and the path: trodden snow with old prints leading into the dark
    for (let y = STRIP - 8; y < TL; y++) for (let x = 162; x < 198; x++) { const v = noise2(x * 0.2, y * 0.2, 4); const i = y * W + x; if (wb.R[i] === RI.snow) wb.S[i] = v > 0.5 ? 4 : 3; }
    for (let y = TL - 4; y > STRIP + 2; y -= 7) { const x = 177 + Math.round(Math.sin(y * 0.3) * 4); wb.rect(x, y, 2, 3, 'ice', 2); wb.rect(x + 5, y - 3, 2, 3, 'ice', 2); }
    // a band of mist where the trees meet the snow
    for (let x = 0; x < W; x++) { const h = 3 + Math.round(noise2(x * 0.05, 0, 11) * 4); for (let y = TL - h; y < TL + 2; y++) { const i = y * W + x; if (y >= 0 && (wb.R[i] === RI.pine || wb.R[i] === RI.bark || wb.R[i] === RI.snow)) wb.put(x, y, 'fog', y < TL - h + 1 ? 4 : 3); } }
    // the lanes: trodden snow, a little lower, with footprints
    const lane = (x0, y0, w, h) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) { const e = Math.min(y - y0, y0 + h - 1 - y, x - x0, x0 + w - 1 - x); const v = noise2(x * 0.15, y * 0.15, 7); wb.put(x, y, 'snow', e < 1 ? 4 : v > 0.55 ? 3 : 2); } };
    for (let r = 0; r < 3; r++) lane(16, LY[r] - 7, 328, 14);
    lane(R.LANES_X[0] - 7, LY[3] - 7, R.LANES_X[1] - R.LANES_X[0] + 14, 14);
    R.LANES_X.forEach((lx) => lane(lx - 7, TL - 2, 14, LY[3] - TL + 9));
    const print = (x, y) => { wb.rect(x, y, 2, 3, 'ice', 2); wb.rect(x + 1, y + 1, 1, 1, 'ice', 3); };
    for (let r = 0; r < 3; r++) for (let x = 24; x < 340; x += 13) print(x + Math.floor(hash(x, r) * 4), LY[r] - 4 + Math.floor(hash(x, r + 5) * 7));
    R.LANES_X.forEach((lx, j) => { for (let y = TL + 4; y < LY[3]; y += 12) print(lx - 4 + Math.floor(hash(y, j) * 6), y); });
    // the houses, back row first so that nothing of a front house sits under a back one
    sc.houses.forEach((h, k) => house(wb, h, k));
    // drifts of deeper snow against the sides of the village, a fence post or two, a woodpile
    [[22, LY[0] + 24], [334, LY[1] + 20], [26, LY[2] + 22]].forEach(([x, y], k) => { wb.rect(x - 1, y - 9, 3, 11, 'bark', (px, py) => (py === y - 9 ? 3 : px === x + 1 ? 2 : 1)); wb.rect(x - 2, y - 10, 5, 2, 'snow', 5); });
    const bush = (x, y, r) => { wb.ell(x, y, r, r * 0.7, 'pine', (px, py, nx, ny) => (ny < -0.2 ? 3 : nx > 0.3 ? 2 : 1)); wb.ell(x + 0.5, y - r * 0.45, r * 0.8, r * 0.35, 'snow', (px, py, nx, ny) => (nx > 0.2 ? 5 : 4)); };
    bush(R.LANES_X[0] - 30, LY[3] - 10, 7); bush(R.LANES_X[1] + 30, LY[3] - 12, 6); bush(338, LY[2] - 50, 6); bush(22, LY[1] - 48, 5);
    if (H > LY[3] + 70) {
      const fy = LY[3] + 44;
      for (let x = 14; x < W - 10; x += 14) { if (x > 150 && x < 210) continue; wb.rect(x, fy - 10, 2, 12, 'bark', (px, py) => (px === x ? 1 : 2)); wb.rect(x - 1, fy - 11, 4, 1, 'snow', 5); }
      for (let x = 14; x < W - 10; x++) { if (x > 150 && x < 210) continue; wb.put(x, fy - 7, 'bark', 2); wb.put(x, fy - 3, 'bark', 2); if (x % 2) wb.put(x, fy - 8, 'snow', 5); }
      [[70, fy + 38, 24, 14], [296, fy + 44, 28, 16]].forEach(([x, y, rx, ry]) => { wb.ell(x, y, rx, ry, 'straw', (px, py, nx, ny) => (ny < -0.3 && nx > -0.3 ? 3 : nx > 0.2 ? 2 : 1)); wb.ell(x + 1, y - ry * 0.55, rx * 0.85, ry * 0.4, 'snow', (px, py, nx, ny) => (nx > 0.1 ? 5 : 4)); wb.rect(x - 1, y - ry - 6, 2, 8, 'bark', 2); });
      const wx = 180, wy = fy + 30; wb.ell(wx, wy + 4, 9, 4, 'stone', 1); wb.rect(wx - 9, wy - 6, 18, 10, 'stone', (px, py) => (py === wy - 6 ? 4 : px < wx - 6 ? 2 : px > wx + 5 ? 2 : 3)); wb.rect(wx - 6, wy - 4, 12, 6, 'ink', 1); wb.rect(wx - 8, wy - 20, 2, 14, 'bark', 2); wb.rect(wx + 6, wy - 20, 2, 14, 'bark', 2); wb.poly([[wx - 12, wy - 19], [wx, wy - 26], [wx + 12, wy - 19]], 'slate', 2); wb.poly([[wx - 12, wy - 21], [wx, wy - 28], [wx + 12, wy - 21]], 'snow', 5); wb.rect(wx - 1, wy - 18, 2, 10, 'rope', 3);
      bush(40, fy + 12, 6); bush(330, fy + 8, 7);
    }
    const wp = [R.LANES_X[1] + 54, LY[3] - 26]; for (let row = 0; row < 3; row++) for (let i = 0; i < 5 - row; i++) { const cx = wp[0] + i * 6 + row * 3, cy = wp[1] + 14 - row * 5; wb.ell(cx, cy, 3, 2.6, 'wood', (px, py, nx, ny) => (nx * nx + ny * ny < 0.45 ? 4 : nx > 0.3 ? 3 : 2)); } wb.rect(wp[0] - 2, wp[1] - 2, 28, 2, 'snow', 5);
    // the strip along the top: a dark plate in a wooden frame, where the day, the clock and the living are written
    wb.rect(0, 0, W, STRIP, 'ink', 1, 0, 1); wb.rect(0, STRIP - 3, W, 3, 'ink', 0, 0, 1);
    wb.rect(4, 3, W - 8, STRIP - 9, 'wood', (px, py) => (py < 5 || px < 6 ? 3 : py > STRIP - 8 || px > W - 7 ? 1 : 2), 0, 1);
    wb.rect(8, 7, W - 16, STRIP - 17, 'ink', 1, 0, 1);
    const img = ctx.createImageData(W, H);
    return { H, OY, wb, img, out32: new Uint32Array(img.data.buffer), lastT: 0, prints: [], seen: {} };
  }
  // one house: a snowy roof, two side walls, and the room seen from above, open at the front where the door is
  function house(b, h, k) {
    const x = h.x, y = h.y, x0 = x - 38, y0 = y - 27, wall = k % 2 ? 'plank' : 'wood';
    shadow(b, x0 + 2, y0 + 46, 44, 12);
    // the room: a plank floor, a rag rug, the back wall with its window, a stove, a bench
    b.rect(x0 + 4, y0 + 8, 68, 46, wall, (px, py) => (((py - y0) % 6) === 0 ? 1 : px > x + 20 ? 3 : 2));
    b.rect(x0 + 4, y0 + 8, 68, 8, wall, (px, py) => (py === y0 + 15 ? 0 : px > x + 24 ? 2 : 1));      // the back wall
    b.rect(x - 7, y0 + 9, 14, 7, 'ink', 1); b.rect(x - 7, y0 + 9, 14, 1, 'snow', 3); b.rect(x - 7, y0 + 9, 1, 7, 'snow', 2); b.rect(x + 6, y0 + 9, 1, 7, 'snow', 3);      // the window frame; the glass is lit each frame
    b.rect(x0 + 8, y0 + 9, 7, 7, 'ink', (px, py) => (py === y0 + 9 ? 3 : px === x0 + 8 ? 1 : 2)); b.rect(x0 + 10, y0 + 5, 3, 4, 'ink', 2); b.rect(x0 + 9, y0 + 12, 5, 2, 'ink', 0);      // the stove and its pipe; the fire is lit each frame
    b.rect(x - 14, y + 14, 28, 7, k % 3 === 0 ? 'wine' : k % 3 === 1 ? 'velvet' : 'rope', (px, py) => (((px - x + 14) >> 2) % 2 ? 3 : 2));      // the rug
    b.rect(x0 + 58, y0 + 18, 10, 4, 'wood', (px, py) => (py === y0 + 18 ? 4 : 3)); b.rect(x0 + 59, y0 + 22, 1, 3, 'wood', 2); b.rect(x0 + 66, y0 + 22, 1, 3, 'wood', 2);      // a bench
    // the side walls and the low front wall with the doorway
    b.rect(x0, y0 + 8, 4, 46, wall, (px, py) => (px === x0 ? 1 : px === x0 + 3 ? 3 : 2)); b.rect(x0 + 72, y0 + 8, 4, 46, wall, (px, py) => (px === x0 + 75 ? 1 : px === x0 + 72 ? 4 : 3));
    b.rect(x0, y0 + 50, 76, 4, wall, (px, py) => (py === y0 + 50 ? 4 : py === y0 + 53 ? 1 : 3));
    b.rect(x - 6, y0 + 50, 12, 4, 'ink', 1); b.rect(x - 6, y0 + 53, 12, 1, 'wood', 2); b.rect(x - 7, y0 + 49, 1, 5, 'wood', 1); b.rect(x + 6, y0 + 49, 1, 5, 'wood', 4);      // the doorway and its posts
    // the roof: a slab of snow with the eaves' shadow, icicles, and a chimney
    b.rect(x0 - 2, y0 - 14, 80, 22, 'snow', (px, py) => (py < y0 - 12 ? 5 : py > y0 + 5 ? 3 : px > x + 10 ? 5 : 4));
    b.rect(x0 - 2, y0 + 8, 80, 1, 'slate', 1); b.rect(x0 - 2, y0 - 14, 80, 1, 'snow', 5);
    for (let px = x0 + 2 + (k % 5); px < x0 + 76; px += 9) { b.rect(px, y0 + 9, 1, 2 + (px % 3), 'ice', 4); }
    const cx = k % 2 ? x + 18 : x - 20; b.rect(cx - 3, y0 - 20, 6, 8, 'wood', (px, py) => (py === y0 - 20 ? 1 : px > cx ? 3 : 2)); b.rect(cx - 4, y0 - 21, 8, 1, 'stone', 2); b.rect(cx - 3, y0 - 22, 6, 1, 'snow', 5);
    h.chimney = [cx, y0 - 23];
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H; if (!cache || cache.H !== H || cache.OY !== sc.OY) cache = build(sc, ctx);
    const C = cache, b = C.wb, t = sc.t, R = RU(), playing = sc.state === 'playing', end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won';
    if (t < C.lastT) { C.prints = []; C.seen = {}; } C.lastT = t;
    const fb = C.fb || (C.fb = Buf(W, H));
    fb.R.set(b.R); fb.S.set(b.S); fb.EM.set(b.EM); fb.ID.fill(0); fb.L.fill(0); fb.box = {};
    const ready = sc.state === 'ready';
    const night = sc.phase === 'night' && !end, morning = sc.phase === 'morning', day = sc.phase === 'day' && !end;
    const frac = day ? clamp(sc.left / R.DAY_LEN(sc.night + 1), 0, 1) : 1, evening = day && frac < 0.2, glow = night || evening || ready || end;
    const TL = treeLine(sc), target = day ? sc.knockTarget() : null;
    const nobodyAlone = day && !ready && !sc.alive().some((p) => p.state !== 'home' || !sc.houses[p.house] || sc.houses[p.house].occ.length < 2);
    // the knock's footprints come out of the trees, straight over the snow, in the second before it is heard; they stay until morning
    if (night && sc.knock) {
      const h = sc.houses[sc.knock.house], k = clamp((sc.knock.at + 1.4 - sc.left) / 1.4, 0, 1);
      trail(fb, sc, h, k);
      if (sc.knock.heard) { const d = Math.round(h.y - 27 + 50); const k2 = clamp((sc.knock.at - sc.left) / 0.9, 0, 1); fb.rect(h.x - 6, d, 12, 4, 'fire', k2 < 0.5 ? 4 : 3, 0, 1); fb.light(h.x, d, 34, 2.4 * (1 - k2 * 0.5)); if (sc.knock.victim && !sc.knock.victim.alive) fb.rect(h.x - 6, d, 12, 4, 'ink', 0); }
    }
    // every house: the window glass, the stove, smoke from the chimney where two sleep; and its light at night
    sc.houses.forEach((h) => {
      const x = h.x, y0 = h.y - 27, two = h.occ.length === 2, old = two && sc.settled(h);
      fb.rect(x - 6, y0 + 10, 12, 6, two ? 'fire' : 'ice', two ? (px, py) => (old ? (py < y0 + 12 ? 5 : 4) : px > x ? 4 : 3) : (px, py) => (px > x + 2 && py < y0 + 12 ? 2 : 1), 0, two ? 1 : 0);
      fb.rect(x - 1, y0 + 10, 1, 6, 'ink', 1); fb.rect(x - 6, y0 + 13, 12, 1, 'ink', 1);
      if (old) { fb.rect(x + 2, y0 + 11, 1, 3, 'fire', 2, 0, 1); fb.put(x + 2, y0 + 10 + ((t * 6) | 0) % 2, 'fire', 5, 0, 1); fb.put(x + 2, y0 + 9, 'fire', 4, 0, 1); }      // the candle on the sill
      if (two) { fb.rect(x - 34 + 1, y0 + 12, 3, 2, 'fire', (px) => (px === x - 32 ? 5 : 3), 0, 1); }
      if (two) { const [cx, cy] = h.chimney; for (let k = 0; k < 4; k++) { const q = ((t * 0.6 + k * 0.25 + h.id * 0.1) % 1); fb.put(cx + Math.round(Math.sin(q * 6 + h.id) * 2.5) + (q > 0.5 ? 1 : 0), cy - 2 - q * 14, 'fog', q < 0.5 ? 4 : 3); } }
      if (glow && two) roomLight(fb, h, old ? 1.25 : 1);
    });
    // the day's reading: where the knock would go; where the chosen one may go; the feud lines
    if (nobodyAlone && target) { const old = sc.settled(target); dashBox(fb, target.x - 42, target.y - 44, 84, 74, old ? 'white' : 'red', old ? 3 : 4, t * 10); }
    if (sc.sel !== null && day) {
      const s = sc.v[sc.sel];
      sc.houses.forEach((h) => { const foe = h.occ.find((q) => sc.hasFeud(s.id, q.id)); if (foe) dashBox(fb, h.x - 40, h.y - 42, 80, 70, 'red', 4, 0); else if (h.occ.length < 2 && s.house !== h.id) dashBox(fb, h.x - 40, h.y - 42, 80, 70, 'sp3', 3, 0); });
    }
    const loose = sc.alive().filter((p) => p.state !== 'home' || !sc.houses[p.house] || sc.houses[p.house].occ.length < 2);
    if (day && !ready && sc.sel === null) loose.forEach((s) => sc.v.forEach((q) => { if (q.alive && q !== s && sc.hasFeud(s.id, q.id)) fb.line(s.x, s.y - 8, q.x, q.y - 8, 'red', 1, 1, 0, 1); }));
    if (day && sc.sel !== null) { const s = sc.v[sc.sel]; sc.v.forEach((q) => { if (q.alive && q !== s && sc.hasFeud(s.id, q.id)) fb.line(s.x, s.y - 8, q.x, q.y - 8, 'red', 4, 1, 0, 1); }); }
    // the people, back to front; those being taken sink into the dark
    const order = sc.v.filter((p) => p.alive || p.fade > 0).sort((a, c) => a.y - c.y);
    order.forEach((p) => {
      const feet = p.y + 9, c = CAST[p.id], id = 10 + p.id;
      if (p.alive) shadow(fb, p.x, feet, 7, 2);
      const walking = p.state === 'walk';
      person(fb, p.x, feet, c, { id, walk: walking ? t * 7 : undefined, breath: !walking && (Math.floor(t * 1.2 + p.id) & 1), blink: ((t * 0.37 + p.id * 0.13) % 1) < 0.045, dark: !p.alive });
      if (sc.sel === p.id && day) ring(fb, p.x, feet - 9, 13 + Math.round(Math.sin(t * 8)), 'gold', 4, 0);
    });
    if (!playing && !ready) {
      // the end: the dead are a row of dark shapes at the tree line
    }
    if (ready) titleArt(fb, sc, C, t);
    // light in clean steps
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, L = fb.L, o32 = C.out32;
    const dim = end ? Math.min(2, Math.floor(sc.endT * 3)) : 0;
    for (let i = 0, n = W * H; i < n; i++) {
      const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
      const em = EM[i]; if (em === 1) { o32[i] = COL32[r * 6 + S8[i]]; continue; }
      if (em === 2) { o32[i] = COL32[r * 6]; continue; }
      const s0 = S8[i]; let sh, lut = COL32;
      if (night || ready) { const lc = (L[i] + 0.3) | 0; if (em === 3) sh = s0 - (lc < 1 ? 1 : 0); else { sh = s0 - 2 + lc; if (lc < 1) lut = COLD32; } }
      else if (evening) { const lc = Math.min(1, (L[i] + 0.3) | 0); sh = s0 - 1 + lc; }
      else if (end) { const lc = (L[i] + 0.3) | 0; sh = s0 - dim + (won ? 0 : (em === 3 ? 0 : lc)); if (!won && dim > 1 && lc < 1 && em !== 3) lut = COLD32; }
      else sh = s0;
      o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C);
  }

  // its footprints: out of the gap in the trees, down the nearer corridor, along the lane to the door; k is how far along they have come
  function trail(fb, sc, h, k) {
    const R = RU(), TL = treeLine(sc), ly = sc.laneY[h.row], cx = R.LANES_X.reduce((a, c) => (Math.abs(c - h.x) < Math.abs(a - h.x) ? c : a));
    const pts = [[180, TL - 6], [180, TL + 4], [cx + 3, TL + 4], [cx + 3, ly - 2], [h.x, ly - 2], [h.x, h.y + 27 + 4]];
    let len = 0; const segs = []; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push([pts[i - 1], pts[i], d]); len += d; }
    const n = Math.round(len / 8), upto = n * k; let step = 0;
    for (let i = 0; i <= n; i++) {
      if (i > upto) break;
      let d = i * 8, px = pts[0][0], py = pts[0][1];
      for (const [a, c, sd] of segs) { if (d <= sd) { const q = d / sd; px = a[0] + (c[0] - a[0]) * q; py = a[1] + (c[1] - a[1]) * q; break; } d -= sd; }
      const side = (step++ % 2) ? 3 : -3, vertical = Math.abs(py - (pts[0][1])) > 0 && Math.abs(px - 180) < 1 || Math.abs(px - cx - 3) < 1;
      if (vertical) { fb.rect(px + side - 2, py, 4, 5, 'ice', 0); fb.rect(px + side - 1, py + 1, 2, 3, 'ink', 1); } else { fb.rect(px, py + side - 2, 5, 4, 'ice', 0); fb.rect(px + 1, py + side - 1, 3, 2, 'ink', 1); }
    }
  }
  // ---------- the start screen: the village at night, one door open, prints leading to it ----------
  function titleArt(fb, sc, C, t) {
    const h = sc.houses[4];
    trail(fb, sc, h, 1);
    fb.rect(h.x - 6, h.y + 23, 12, 4, 'ink', 0);
    sc.houses.forEach((hh) => { if (hh !== h) roomLight(fb, hh, 1); });
  }

  // ---------- the interface: words in the pixel font over the picture ----------
  function ui(sc, ctx, C) {
    const H = sc.H, t = sc.t, R = RU(), playing = sc.state === 'playing', touch = sc.touch, OY = sc.OY;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4', GREEN = '#aee6a0', ORANGE = '#ffb347', SNOW = '#cfdcee';
    const letters = () => sc.v.forEach((p) => { if (!p.alive) return; text(ctx, p.letter, p.x, p.y + 12, 1, p.state === 'home' ? PALE : '#ffffff', '#04030a'); });
    if (sc.state === 'ready') {
      text(ctx, 'HEARSAY', 14, 8, 6, SNOW, '#0a0e1a', 'left'); text(ctx, 'CHAPTER ONE', 346, 46, 2, DIMC, '#04030a', 'right');
      const y = H - 212; panel(ctx, 8, y, 344, 134);
      text(ctx, 'IT TAKES WHO SLEEPS ALONE', 180, y + 10, 2, '#ec5550', null);
      ['TAP A VILLAGER, TAP A HOUSE.', 'TWO TO A HOUSE. SOME REFUSE.', 'ALL PAIRED? IT KNOCKS AT THE', 'FOREST EDGE. OLD PAIRS HOLD.', 'SEVEN NIGHTS. KEEP 6 OF 12.'].forEach((s, k) => text(ctx, s, 180, y + 34 + k * 19, 2, PALE, null));
      panel(ctx, 56, H - 66, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, H - 58, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
      return;
    }
    letters();
    // the strip: the day, the living, the clock, a line of help
    const when = sc.phase === 'night' ? `NIGHT ${sc.night} OF ${R.NIGHTS}` : sc.phase === 'morning' ? `DAWN ${sc.night}` : `DAY ${Math.min(R.NIGHTS, sc.night + 1)} OF ${R.NIGHTS}`;
    text(ctx, when, 14, 8, 2, PALE, '#04030a', 'left');
    text(ctx, `ALIVE ${sc.alive().length} NEED ${R.NEED}`, 346, 8, 2, sc.alive().length < R.NEED + 2 ? RED : PALE, '#04030a', 'right');
    const total = sc.phase === 'day' ? R.DAY_LEN(sc.night + 1) : sc.phase === 'night' ? R.NIGHT_LEN : R.MORNING_LEN, frac = clamp(sc.left / total, 0, 1);
    fill(ctx, '#04030a', 13, 25, 334, 8); fill(ctx, '#262038', 14, 26, 332, 6);
    fill(ctx, sc.phase === 'day' ? (frac < 0.2 ? '#ec5550' : '#cfdcee') : sc.phase === 'night' ? '#3e3478' : '#aee6a0', 14, 26, 332 * frac, 6);
    const outside = sc.alive().filter((p) => p.state !== 'home').length, alone = sc.alive().filter((p) => p.state === 'home' && sc.houses[p.house].occ.length < 2).length;
    if (sc.phase === 'day' && playing) {
      const target = sc.knockTarget(), edgeOld = target && sc.settled(target);
      if (outside + alone) text(ctx, frac < 0.2 ? 'DUSK SOON' : `${alone} ALONE, ${outside} OUT`, 14, 36, 2, RED, '#04030a', 'left');
      else { text(ctx, frac < 0.2 ? 'DUSK SOON' : 'ALL PAIRED', 14, 36, 2, frac < 0.2 ? RED : GREEN, '#04030a', 'left'); text(ctx, edgeOld ? 'EDGE: OLD PAIR' : 'EDGE: NEW PAIR!', 346, 36, 2, edgeOld ? GREEN : ORANGE, '#04030a', 'right'); }
      text(ctx, 'TAP A VILLAGER, THEN A HOUSE', 14, 53, 1, DIMC, '#04030a', 'left');
    } else if (sc.phase === 'night') { text(ctx, 'NIGHT. THE DOORS ARE SHUT.', 14, 36, 2, DIMC, '#04030a', 'left'); if (sc.knock && sc.knock.heard) { const h = sc.houses[sc.knock.house]; text(ctx, 'KNOCK KNOCK', h.x, h.y + 33, 2, '#ffffff', '#04030a'); } }
    else if (sc.phase === 'morning') text(ctx, 'MORNING. THE HEARSAY.', 14, 36, 2, DIMC, '#04030a', 'left');
    // a word at the bottom when a door is shut in someone's face
    const BY = sc.laneY[3] + 24;
    if (sc.msg && playing) { const w = sc.msg.str.length * 12 + 16; panel(ctx, 180 - w / 2, BY - 6, w, 20); text(ctx, sc.msg.str, 180, BY, 2, sc.msg.col === '#ff7a6a' ? RED : PALE, null); }
    // the hearsay: what the village says in the morning, and the first day's warning
    if ((sc.phase === 'morning' || (sc.phase === 'day' && sc.night === 0 && sc.intro && sc.t < 14)) && playing) {
      const rows = [];
      sc.news.forEach((s) => { const col = s.startsWith('TAKEN') ? RED : s.startsWith('STORMED') || s.includes('STORMED OUT') ? ORANGE : s.startsWith('IT KNOCKED') ? SNOW : PALE; wrap(s, 27).forEach((l) => rows.push([l, col])); });
      if (sc.phase === 'morning' && sc.left < R.MORNING_LEN - 0.6) rows.push(['', PALE], ['TAP TO GO ON', Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010']);
      const ph = rows.length * 18 + 16, py = Math.min(BY + 2, H - 10 - ph);
      panel(ctx, 8, py, 344, ph);
      rows.forEach(([s, col], k) => text(ctx, s, 180, py + 10 + k * 18, 2, col, null));
    }
    if (!playing) {
      const won = sc.state === 'won', y = Math.round(Math.min(H, 640) * 0.3) + OY;
      panel(ctx, 8, y - 14, 344, 150);
      text(ctx, won ? 'THE SEVENTH DAWN' : 'TOO FEW TO BURY THE REST', 180, y, 2, won ? GREEN : RED, null);
      text(ctx, won ? `${sc.alive().length} OF ${R.N} SAW THE THAW` : `${sc.alive().length} LEFT AFTER NIGHT ${sc.night}`, 180, y + 24, 2, '#ffffff', null);
      const taken = sc.dead.length ? wrap(`TAKEN: ${sc.dead.join(', ')}`, 27) : ['NOBODY WAS TAKEN. NOT ONE.'];
      taken.forEach((s, k) => text(ctx, s, 180, y + 50 + k * 18, 2, PALE, null));
      text(ctx, `FEUDS AT THE END: ${Object.keys(sc.feuds).length}`, 180, y + 50 + taken.length * 18 + 6, 2, DIMC, null);
      if (sc.endT > 1.2) { panel(ctx, 56, y + 150, 248, 37); text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK TO PLAY AGAIN', 180, y + 158, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null); }
    }
  }

  window.HSPixel = { frame, cache: () => cache };
})();
