// The Night Train — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine, palette and font are shared with games/night-ferry/pixel.js.
// Each pixel stores a colour ramp + shade step; the carriage lamps add clean rings of light, and in the tunnels only what is near you shows.
// The carriage is built once; the night outside is made of tall tiles that scroll past; people, luggage and lamps are drawn each frame.
(function () {
  'use strict';
  const RAMP = {
    skyA: ['#04061a', '#070a22', '#0a0e2a', '#0d1332', '#11183a', '#151e44'],
    skyB: ['#1a244d', '#202b56', '#28335e', '#323b66', '#3e436c', '#4c4b70'],
    cloud: ['#141a36', '#1e2646', '#2a3458', '#3a466a', '#56628a', '#8a92b4'],
    hill: ['#0a0c1c', '#121628', '#1a2034', '#242a42', '#303652', '#404662'],
    pine: ['#03080a', '#07100f', '#0c1a17', '#132620', '#1c352b', '#28483a'],
    fog: ['#18223a', '#232f4a', '#30405a', '#41546c', '#56697e', '#70839a'],
    water: ['#050d18', '#081526', '#0c1f36', '#122c48', '#1b3d5e', '#2c5678'],
    deep: ['#010305', '#03070b', '#060d12', '#0a141a', '#101e26', '#182a34'],
    wood: ['#120808', '#26120f', '#3e1f18', '#5c3022', '#82472e', '#a8653e'],
    plank: ['#1a0c0a', '#341a12', '#52291a', '#743a24', '#9a5230', '#c0703e'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    toad: ['#0f1a0c', '#1e3016', '#30481e', '#466428', '#628434', '#8aa848'],
    belly: ['#36301e', '#5e5434', '#8c8050', '#b8ac72', '#dcd29a', '#f6f0c8'],
    straw: ['#2a1a08', '#523610', '#7e561a', '#ac7c2a', '#d4a444', '#f0cc74'],
    rope: ['#2a2014', '#4a3a24', '#6e5836', '#94784a', '#b89a62', '#dcc088'],
    reed: ['#040806', '#08120c', '#0e1c12', '#16281a', '#203622', '#2c462c'],
    lily: ['#061208', '#0c2210', '#163618', '#204c22', '#2e6630', '#448044'],
    stone: ['#0c0a12', '#16141e', '#22202c', '#302c3a', '#423c4c', '#58506a'],
    sp1: ['#0c3a4a', '#16627a', '#2a94b0', '#5ac8e0', '#a2ecf8', '#e8fcff'],
    sp2: ['#4a1a32', '#7a2a52', '#b84a80', '#e87aa8', '#ffb4d0', '#fff0f6'],
    sp3: ['#14321a', '#245a2c', '#3e8a44', '#6ec06a', '#aee6a0', '#effff0'],
    sp4: ['#26204a', '#3e3478', '#5e50aa', '#8a7ad8', '#beb2f4', '#f2eeff'],
    sp5: ['#4a300a', '#7a5212', '#b07c1e', '#e8b040', '#ffdc7a', '#fff8d8'],
    tent: ['#14081e', '#261034', '#3e1a50', '#5e2a6c', '#88428a', '#b46aa8'],
    grass: ['#060c0a', '#0a1610', '#102016', '#182c1c', '#223a24', '#2e4a2c'],
    dawnA: ['#10143a', '#181a44', '#24204e', '#342858', '#48305e', '#603a62'],
    dawnB: ['#7c4664', '#9a5466', '#b86866', '#d48262', '#eaa262', '#f8c878'],
    dust: ['#1a181c', '#2a272c', '#3e3a40', '#57525a', '#766f76', '#9a9296'],
    meadow: ['#0a1526', '#0e2030', '#142e3a', '#1c4040', '#2a5a40', '#447844'],
    leaf: ['#040c12', '#08181c', '#0e2826', '#163a30', '#22503a', '#34704a'],
    rock: ['#12121e', '#232434', '#383a4e', '#53566c', '#767a90', '#a4a8ba'],
    dirt: ['#0e0c12', '#1a1618', '#282022', '#382c2a', '#4c3c34', '#645040'],
    velvet: ['#04100c', '#0a2018', '#123326', '#1c4a36', '#2a6448', '#40825e'],
  };
  const NAMES = Object.keys(RAMP), RI = {};
  NAMES.forEach((k, i) => { RI[k] = i; });
  const COL32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => { const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); COL32[i * 6 + s] = (255 << 24) | (b << 16) | (g << 8) | r; }));
  const SPR = ['sp1', 'sp2', 'sp3', 'sp4', 'sp5'];
  function hash(x, s) { const v = Math.sin(x * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); }
  function noise1(x, s) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return hash(i, s) * (1 - u) + hash(i + 1, s) * u; }
  function fbm(x, s) { return noise1(x, s) * 0.6 + noise1(x * 2.3, s + 7) * 0.28 + noise1(x * 5.1, s + 13) * 0.12; }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);     // how light falls off from a lamp
  // ---------- pixel buffer ----------
  function Buf(W, H) {
    const N = W * H;
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: new Float32Array(N), box: {} };
    b.put = (x, y, ramp, sh, id = 0, em = 0) => {
      x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || (b.clip && y >= b.clip)) return;
      const i = y * W + x; b.R[i] = typeof ramp === 'number' ? ramp : RI[ramp]; b.S[i] = clamp(sh, 0, 5); b.EM[i] = em; b.ID[i] = id;
      if (id) { const bx = b.box[id] || (b.box[id] = [x, y, x, y]); if (x < bx[0]) bx[0] = x; if (y < bx[1]) bx[1] = y; if (x > bx[2]) bx[2] = x; if (y > bx[3]) bx[3] = y; }
    };
    b.rect = (x, y, w, h, ramp, sh, id, em) => { for (let py = Math.round(y); py < Math.round(y + h); py++) for (let px = Math.round(x); px < Math.round(x + w); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em); };
    // ellipse; sh(px, py, nx, ny) gets the normalised position inside the shape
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
    // edges: a dark selective outline, and a moonlit rim one pixel inside the upper-right edge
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
      rimPx.forEach((i) => { if (b.EM[i] === 0) b.S[i] = Math.min(5, b.S[i] + 1); });
    };
    b.light = (x, y, r, s) => {
      const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(H - 1, Math.ceil(y + r));
      const r2 = r * r; for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + (py - y) * (py - y); if (d2 < r2) b.L[py * W + px] += s * FALL[(Math.sqrt(d2 / r2) * 256) | 0]; }
    };
    return b;
  }
  // 4-tone ball shading, light from the upper right (the moon)
  function lit3(nx, ny) { const l = nx * 0.5 - ny * 0.75 + 0.15 * (1 - nx * nx - ny * ny); return l > 0.55 ? 4 : l > 0.05 ? 3 : l > -0.45 ? 2 : 1; }
  function blit(dst, tile, off, y0) {
    const W = dst.W, tw = tile.W;
    for (let y = 0; y < tile.H; y++) {
      const dy = y + y0; if (dy < 0 || dy >= dst.H) continue;
      for (let x = 0; x < W; x++) { const sx = ((x + off) % tw + tw) % tw, si = y * tw + sx; if (tile.R[si] < 0) continue; const di = dy * W + x; dst.R[di] = tile.R[si]; dst.S[di] = tile.S[si]; dst.EM[di] = tile.EM[si]; dst.ID[di] = 0; }
    }
  }

  function lantern(b, x, y, id, power = 1) {
    b.line(x, y - 5, x, y, 'ink', 1, 1, id);
    b.rect(x - 6, y, 13, 3, 'ink', (px) => (px > x ? 3 : 2), id);
    b.rect(x - 5, y + 3, 11, 12, 'fire', (px, py) => (Math.abs(px - x) < 2 && py > y + 6 ? 5 : px < x - 2 ? 3 : 4), id, 1);
    b.rect(x - 5, y + 3, 1, 12, 'ink', 2, id); b.rect(x + 5, y + 3, 1, 12, 'ink', 3, id); b.rect(x - 1, y + 3, 1, 12, 'ink', 2, id);
    b.rect(x - 6, y + 15, 13, 3, 'ink', 2, id);
    b.light(x, y + 9, 56 + power * 16, 2.3 + power * 0.5);
  }
  // a little light spirit: a squashy glowing body, big eyes, rosy cheeks, a wisp of a tail
  function spirit(b, x, y, rad, ramp, mood, id, t, seed) {
    const sq = 1 + Math.sin(t * 5 + seed) * 0.05, rx = rad * sq, ry = rad * (2 - sq) * 0.9;
    for (let k = 0; k < 6; k++) { const a = Math.PI * 0.9 + Math.sin(t * 4 + seed + k) * 0.15; b.put(x + Math.cos(a) * (rx + k * 1.6), y + ry * 0.5 + Math.sin(a) * 2 + k * 0.6, ramp, 4 - Math.floor(k / 2), 0, 1); }
    b.ell(x, y, rx, ry, ramp, (px, py, nx, ny) => { const l = nx * 0.35 - ny * 0.8; return l > 0.6 ? 5 : l > 0.05 ? 4 : l > -0.5 ? 3 : 2; }, id, 1);
    b.outline(id, false);
    const ex = Math.round(rad * 0.36), ey = Math.round(y - ry * 0.05), mx = Math.round(x);
    if (mood === 'scared') {
      [-1, 1].forEach((s) => { b.rect(mx + s * ex - 2, ey - 3, 4, 5, 'white', 5, 0, 1); b.rect(mx + s * ex - 1, ey - 1, 2, 2, 'ink', 0, 0, 1); });
      b.rect(mx - 1, ey + 4, 3, 3, 'ink', 1, 0, 1);
      b.put(mx + ex + 4, ey - 5, 'sp1', 5, 0, 1); b.put(mx + ex + 4, ey - 4, 'sp1', 4, 0, 1);
    } else if (mood === 'happy') {
      [-1, 1].forEach((s) => { b.put(mx + s * ex - 2, ey, 'ink', 1, 0, 1); b.put(mx + s * ex - 1, ey - 1, 'ink', 1, 0, 1); b.put(mx + s * ex, ey - 1, 'ink', 1, 0, 1); b.put(mx + s * ex + 1, ey, 'ink', 1, 0, 1); });
      b.put(mx - 1, ey + 3, 'ink', 1, 0, 1); b.put(mx, ey + 4, 'ink', 1, 0, 1); b.put(mx + 1, ey + 3, 'ink', 1, 0, 1);
    } else {
      const big = mood === 'curious' ? 1 : 0, blink = Math.sin(t * 0.9 + seed * 3) > 0.985;
      [-1, 1].forEach((s) => { if (blink) b.rect(mx + s * ex - 2, ey, 4, 1, 'ink', 1, 0, 1); else { b.rect(mx + s * ex - 1 - big, ey - 2 - big, 3 + big, 4 + big, 'ink', 0, 0, 1); b.put(mx + s * ex, ey - 2 - big, 'white', 5, 0, 1); } });
      if (mood === 'curious') b.rect(mx - 1, ey + 4, 2, 2, 'ink', 1, 0, 1);
    }
    b.put(mx - ex - 3, ey + 3, 'red', 4, 0, 1); b.put(mx + ex + 3, ey + 3, 'red', 4, 0, 1);
    b.light(x, y, rad * 3, 1.4);
  }

  // ---------- the 5x7 font, with an outline and a drop shadow ----------
  const F5 = { '+': '00000001000010011111001000010000000', A: '01110100011000111111100011000110001', B: '11110100011000111110100011000111110', C: '01110100011000010000100001000101110', D: '11110100011000110001100011000111110', E: '11111100001000011110100001000011111', F: '11111100001000011110100001000010000', G: '01110100011000010111100011000101111', H: '10001100011000111111100011000110001', I: '01110001000010000100001000010001110', J: '00111000100001000010000101001001100', K: '10001100101010011000101001001010001', L: '10000100001000010000100001000011111', M: '10001110111010110101100011000110001', N: '10001100011100110101100111000110001', O: '01110100011000110001100011000101110', P: '11110100011000111110100001000010000', Q: '01110100011000110001101011001001101', R: '11110100011000111110101001001010001', S: '01111100001000001110000010000111110', T: '11111001000010000100001000010000100', U: '10001100011000110001100011000101110', V: '10001100011000110001100010101000100', W: '10001100011000110101101011010101010', X: '10001100010101000100010101000110001', Y: '10001100010101000100001000010000100', Z: '11111000010001000100010001000011111', '0': '01110100011001110101110011000101110', '1': '00100011000010000100001000010001110', '2': '01110100010000100010001000100011111', '3': '11111000100010000010000011000101110', '4': '00010001100101010010111110001000010', '5': '11111100001111000001000011000101110', '6': '00110010001000011110100011000101110', '7': '11111000010001000100010000100001000', '8': '01110100011000101110100011000101110', '9': '01110100011000101111000010001001100', '!': '00100001000010000100001000000000100', '.': '00000000000000000000000000110001100', ',': '00000000000000000000011000010001000', "'": '00100001000100000000000000000000000', '-': '00000000000000011111000000000000000', '/': '00001000010001000100010001000010000', ':': '00000011000110000000011000110000000', '?': '01110100010000100010001000000000100', ' ': '00000000000000000000000000000000000' };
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


  // ---------- The Night Train: one carriage seen from above, lamp pools inside, the night rushing past outside ----------
  const TAU = Math.PI * 2, W = 360, WL = 58, WR = 302, CX0 = 64, CX1 = 296, YT = 112, ROW0 = 158, PITCH = 50, NB = 8;      // the same carriage as in game.js
  const AL = 157, AR = 203;      // the aisle as it is drawn, between the bench ends
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  let cache = null;
  function noise2(x, y, s) { const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy), h = (a, c) => hash(a * 57 + c * 131, s); return (h(ix, iy) * (1 - ux) + h(ix + 1, iy) * ux) * (1 - uy) + (h(ix, iy + 1) * (1 - ux) + h(ix + 1, iy + 1) * ux) * uy; }
  function ring(b, x, y, r, ramp, sh, gap, t0 = 0) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (gap && ((i + t0) % gap) >= gap / 2) continue; const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  function scroll(b, tile, x0, off, ya) { const TW = tile.W, TH = tile.H; for (let y = ya; y < b.H; y++) { const s = ((((y - off) % TH) + TH) % TH) * TW, d = y * b.W + x0; b.R.set(tile.R.subarray(s, s + TW), d); b.S.set(tile.S.subarray(s, s + TW), d); b.EM.set(tile.EM.subarray(s, s + TW), d); } }
  function over(b, tile, x0, off, ya) { const TW = tile.W, TH = tile.H; for (let y = ya; y < b.H; y++) { const s = ((((y - off) % TH) + TH) % TH) * TW, d = y * b.W + x0; for (let x = 0; x < TW; x++) if (tile.R[s + x] >= 0) { b.R[d + x] = tile.R[s + x]; b.S[d + x] = tile.S[s + x]; b.EM[d + x] = 3; } } }
  function puff(b, inr, x, y, r, ya) { for (let py = Math.max(ya, Math.floor(y - r)); py <= Math.min(b.H - 1, Math.ceil(y + r)); py++) for (let px = Math.max(0, Math.floor(x - r * 1.3)); px <= Math.min(b.W - 1, Math.ceil(x + r * 1.3)); px++) { const i = py * b.W + px; if (inr[i]) continue; const nx = (px - x) / (r * 1.3), ny = (py - y) / r; if (nx * nx + ny * ny > 1) continue; const e = (nx - 0.25) * (nx - 0.25) + (ny + 0.3) * (ny + 0.3); b.R[i] = RI.cloud; b.S[i] = e < 0.28 ? 4 : 3; b.EM[i] = 3; } }

  // ---------- the night outside: one tall strip of country for each side of the train ----------
  function groundTile(side, seed) {
    const TW = 58, TH = 780, tl = Buf(TW, TH), far = (x) => (side ? x : TW - 1 - x);      // how far from the train
    const nz = (x, y, f, s) => { const a = noise2(x * f, y * f * 0.6, s); if (y < TH - 80) return a; const k = (y - (TH - 80)) / 80; return a * (1 - k) + noise2(x * f, (y - TH) * f * 0.6, s) * k; };
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
      const d = far(x), v = nz(x, y, 0.11, seed), edge = 7 + Math.round(nz(x, y, 0.3, seed + 5) * 2);
      if (y >= 150 && y < 166) { tl.put(x, y, 'dirt', y === 150 || y === 165 ? 1 : y === 154 || y === 161 ? 2 : 3); continue; }      // a lane across the line
      if (d < edge) { const h = hash(x * 31 + y * 17, seed); tl.put(x, y, 'rock', h > 0.88 ? 2 : h < 0.08 ? 0 : 1); continue; }           // ballast
      if (d === edge) { tl.put(x, y, 'meadow', 0); continue; }
      if (y >= 420 && y < 452) { const bank = y < 423 || y >= 449; tl.put(x, y, bank ? 'reed' : 'water', bank ? 3 : (y % 5 === 2 && hash(Math.floor(x / 4) + y * 7, seed) > 0.55) ? 4 : y < 428 ? 1 : 2); continue; }      // a stream under the line
      tl.put(x, y, 'meadow', v > 0.6 ? 2 : v < 0.34 ? 0 : 1);
    }
    const rnd = (k) => hash(k, seed + 40), clear = (y, r) => (y + r < 146 || y - r > 170) && (y + r < 416 || y - r > 456) && (side || y + r < 600 || y - r > 680);
    const thrice = (y, fn) => { fn(y); fn(y - TH); fn(y + TH); };
    for (let k = 0; k < 18; k++) {
      const tree = k % 3 === 0, r = 5 + Math.round(rnd(k) * 4), d = 16 + rnd(k + 50) * 34, x = Math.round(side ? d : TW - 1 - d), y0 = Math.round(rnd(k + 90) * TH);
      if (!clear(y0, r + 8)) continue;
      thrice(y0, (y) => {
        if (tree) {
          const star = (rad, in_, ph) => { const p = []; for (let j = 0; j < 16; j++) { const a = j / 16 * TAU + ph, q = j % 2 ? in_ : rad; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } return p; };
          tl.poly(star(r + 6, r + 2, 0).map(([a, c]) => [a - 3, c + 3]), 'meadow', 0);
          tl.poly(star(r + 6, r + 2, 0), 'pine', 2); tl.poly(star(r + 2, r - 2, 0.3).map(([a, c]) => [a + 1, c - 1]), 'pine', 3); tl.ell(x + 2, y - 2, r * 0.42, r * 0.42, 'pine', 5);
        } else { tl.ell(x - 2, y + 3, r, r * 0.8, 'meadow', 0); tl.ell(x, y, r, r * 0.85, 'leaf', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.75; return l > 0.4 ? 4 : l > -0.2 ? 3 : 2; }); }
      });
    }
    if (side) for (let k = 0; k < 3; k++) { const y = 60 + k * 260; tl.line(32, y, 20, y + 11, 'meadow', 0, 2); tl.rect(27, y - 1, 11, 2, 'wood', 3); tl.rect(31, y - 2, 3, 4, 'wood', 5); }      // telegraph poles
    else [[14, 628], [30, 640], [18, 656]].forEach(([x, y]) => { tl.ell(x - 2, y + 3, 8, 6, 'meadow', 0); tl.ell(x, y, 7, 6, 'straw', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.75; return l > 0.45 ? 4 : l > -0.1 ? 3 : 2; }); tl.put(x + 1, y - 1, 'straw', 5); });      // haystacks left out in a field
    return tl;
  }
  function mistTile(side, seed) {      // solid banks of mist lying over the fields, drifting more slowly than the ground
    const TW = 58, TH = 520, tl = Buf(TW, TH);
    for (let k = 0; k < 4; k++) { const len = 30 + hash(k, seed) * 22, y0 = k * 130 + hash(k, seed + 3) * 50, e = side ? TW : 0, sg = side ? -1 : 1; [0, -TH, TH].forEach((dy) => { for (let j = 0; j < 4; j++) { const x = e + sg * len * (j / 3.4), r = 9 - j * 1.6; tl.ell(x, y0 + dy + (j % 2) * 3, r * 1.9, r, 'fog', 1); } for (let j = 0; j < 3; j++) { const x = e + sg * len * (j / 4.2), r = 5 - j; tl.ell(x, y0 + dy - 2 + (j % 2) * 2, r * 2, r, 'fog', 2); } }); }
    return tl;
  }
  function tunnelTile(side, seed) {      // the tunnel wall, close enough to touch, smeared by speed
    const TW = 58, TH = 256, tl = Buf(TW, TH);
    for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) { const d = side ? x : TW - 1 - x, c = fbm(x * 0.42, seed), rib = y % 128; let sh = c > 0.56 ? 3 : c < 0.4 ? 1 : 2; if (rib < 6) sh = 4; else if (rib < 8) sh = 1; if (d < 4) sh = 1; if (d === 18 || d === 19) sh = 1; tl.put(x, y, d < 4 ? 'ink' : 'stone', sh); }
    return tl;
  }

  // ---------- the line ahead, as a little painted night along the top: this is the countdown to the next tunnel ----------
  function rangeTile(seed, hmax, hmin, ramp, sh, pines) {
    const TW = 720, TH = hmax + 8, tl = Buf(TW, TH), per = (x) => { const a = fbm(x * 0.022, seed); if (x < TW - 90) return a; const k = (x - (TW - 90)) / 90; return a * (1 - k) + fbm((x - TW) * 0.022, seed) * k; };
    const top = []; for (let x = 0; x < TW; x++) top.push(Math.round(hmin + (hmax - hmin) * per(x)));
    for (let x = 0; x < TW; x++) {
      const h = top[x], hn = top[(x + 1) % TW];
      for (let y = TH - h; y < TH; y++) tl.put(x, y, ramp, y === TH - h ? (hn < h ? sh + 2 : sh + 1) : y < TH - h + 3 && hn < h ? sh + 1 : sh, 0, 1);
      if (pines && x % 5 === 2 && hash(x, seed + 3) > 0.3) { const ph = 4 + Math.round(hash(x, seed + 4) * 3); for (let j = 0; j < ph; j++) for (let dx = -Math.floor(j / 2); dx <= Math.floor(j / 2); dx++) tl.put(x + dx, TH - h - ph + j, ramp, sh, 0, 1); }
    }
    return tl;
  }
  function mistBand(seed) { const tl = Buf(720, 9); for (let k = 0; k < 26; k++) { const x = hash(k, seed) * 720, rx = 12 + hash(k, seed + 1) * 22; [0, -720, 720].forEach((d) => tl.ell(x + d, 6, rx, 2 + hash(k, seed + 2) * 3, 'fog', 1, 0, 1)); } for (let k = 0; k < 14; k++) { const x = hash(k, seed + 7) * 720, rx = 10 + hash(k, seed + 8) * 16; [0, -720, 720].forEach((d) => tl.ell(x + d, 7.5, rx, 1.5, 'fog', 2, 0, 1)); } return tl; }
  function cloudTile(seed) { const tl = Buf(720, 16); for (let k = 0; k < 5; k++) { const x = k * 144 + hash(k, seed) * 60, w = 22 + hash(k, seed + 1) * 26, y = 8 + Math.round(hash(k, seed + 2) * 5); [0, -720, 720].forEach((d) => { tl.clip = y + 1; tl.ell(x + d, y, w, 3.2, 'cloud', 1, 0, 1); tl.ell(x + d - w * 0.3, y - 1, w * 0.4, 4.6, 'cloud', 1, 0, 1); tl.ell(x + d + w * 0.25, y - 1, w * 0.45, 5.6, 'cloud', 1, 0, 1); tl.ell(x + d + w * 0.3, y - 3, w * 0.3, 2.4, 'cloud', 2, 0, 1); tl.clip = 0; }); } return tl; }
  function diorama(b, C, sc, t) {
    const D0 = C.D0, GY = C.GY, PX = 11, XC = 84, R8 = b.R, S8 = b.S, EM = b.EM, live = sc.dark && sc.state === 'playing';
    blit(b, C.cloudT, Math.floor(t * 1.5), D0 + 3); blit(b, C.farT, Math.floor(t * 2), GY - C.farT.H); blit(b, C.nearT, Math.floor(t * 5), GY - C.nearT.H); blit(b, C.mistT, Math.floor(t * 3), GY - 9);
    // every tunnel ahead is a hill with a bore through it; they come to meet the train at the speed of the clock
    const segs = []; { let x = XC, i = sc.pi, dk = sc.dark, left = Math.max(0, sc.left); if (dk) segs.push([XC - (sc.dur(i, true) - left) * PX, XC + left * PX, i]); for (let k = 0; k < 6 && x < 400; k++) { const w = left * PX; if (dk && k > 0) segs.push([x, x + w, i]); x += w; if (dk) { dk = false; i += 1; } else dk = true; left = sc.dur(i, dk); } }
    const HM = GY - D0 - 19, inBore = (x) => segs.some((q) => x >= q[0] && x <= q[1]);
    segs.forEach(([xa, xb, i]) => {
      const x0 = Math.round(xa) - 22, x1 = Math.round(xb) + 22, tops = [];
      for (let px = x0; px <= x1 + 1; px++) tops.push(Math.round(HM * Math.pow(Math.sin(Math.PI * clamp((px - x0) / (x1 - x0), 0, 1)), 0.5) * (0.72 + 0.28 * fbm((px - x0) * 0.06, i * 3 + 1))));
      for (let px = Math.max(0, x0); px <= Math.min(W - 1, x1); px++) { const h = tops[px - x0], hn = tops[px - x0 + 1]; for (let py = GY - h; py < GY; py++) { const ii = py * W + px; const topPx = py === GY - h, moon = hn < h; R8[ii] = topPx && moon ? RI.fog : RI.hill; S8[ii] = topPx ? (moon ? 3 : 4) : py < GY - h + 3 && moon ? 3 : py > GY - h * 0.42 + Math.sin(px * 0.7) ? 0 : py < GY - h * 0.75 ? 2 : 1; EM[ii] = 1; } }
      for (let px = Math.max(0, Math.round(xa)); px <= Math.min(W - 1, Math.round(xb)); px++) for (let py = GY - 13; py < GY; py++) { const ii = py * W + px; R8[ii] = RI.deep; S8[ii] = 0; EM[ii] = 1; }
    });
    // the train: two carriages behind, yours with the marker over it, the tender and the engine
    const car = (cx, ours) => { b.rect(cx - 15, GY - 10, 31, 1, 'ink', 3, 0, 1); b.rect(cx - 15, GY - 9, 31, 7, 'red', 1, 0, 1); b.rect(cx - 15, GY - 4, 31, 1, 'gold', 1, 0, 1); b.rect(cx - 12, GY - 2, 6, 2, 'ink', 0, 0, 1); b.rect(cx + 7, GY - 2, 6, 2, 'ink', 0, 0, 1); for (let k = 0; k < 5; k++) { const wx = cx - 14 + k * 6, on = ours ? !live : !inBore(wx + 2); b.rect(wx, GY - 8, 4, 3, on ? 'fire' : 'deep', on ? 4 : 1, 0, 1); } };
    car(XC - 64, false); car(XC - 32, false); car(XC, true);
    { const ex = XC + 18;
      b.rect(ex, GY - 8, 8, 6, 'ink', 2, 0, 1); b.rect(ex, GY - 9, 8, 1, 'ink', 0, 0, 1);
      b.rect(ex + 10, GY - 12, 6, 10, 'ink', 2, 0, 1); b.rect(ex + 9, GY - 13, 8, 1, 'ink', 4, 0, 1); b.rect(ex + 11, GY - 10, 3, 3, 'fire', 3, 0, 1);
      b.rect(ex + 16, GY - 9, 13, 7, 'ink', 2, 0, 1); b.rect(ex + 16, GY - 9, 13, 1, 'ink', 4, 0, 1); b.rect(ex + 19, GY - 11, 3, 2, 'ink', 3, 0, 1); b.rect(ex + 25, GY - 13, 2, 4, 'ink', 3, 0, 1);
      b.rect(ex + 1, GY - 2, 5, 2, 'ink', 0, 0, 1); b.rect(ex + 11, GY - 2, 4, 2, 'ink', 0, 0, 1); b.rect(ex + 17, GY - 3, 4, 3, 'ink', 0, 0, 1); b.rect(ex + 23, GY - 3, 4, 3, 'ink', 0, 0, 1); b.rect(ex + 29, GY - 3, 3, 3, 'ink', 1, 0, 1);
      b.rect(ex + 29, GY - 8, 2, 2, 'fire', 5, 0, 1); b.rect(ex + 31, GY - 8, 4, 2, 'fire', 4, 0, 1); b.rect(ex + 35, GY - 9, 6, 4, 'gold', 3, 0, 1); b.rect(ex + 41, GY - 10, 8, 6, 'gold', 2, 0, 1);
      if (!inBore(ex + 26)) for (let k = 0; k < 6; k++) { const a = (t * 0.7 + k / 6) % 1, r = 2 + a * 4.5, y = GY - 15 - a * 15 + Math.sin(k * 2.1) * 1.5; if (y - r > D0) b.ell(ex + 26 - a * 58, y, r * 1.4, r, 'cloud', a < 0.25 ? 5 : a < 0.6 ? 4 : 3, 0, 1); } }
    segs.forEach(([xa, xb]) => [Math.round(xa), Math.round(xb)].forEach((px) => { if (px < -3 || px > W + 3) return; b.rect(px - 1, GY - 16, 3, 16, 'rock', (qx) => (qx === px + 1 ? 4 : qx === px ? 3 : 2), 0, 1); b.rect(px - 2, GY - 17, 5, 2, 'rock', 4, 0, 1); b.rect(px - 2, GY - 1, 5, 1, 'rock', 2, 0, 1); }));
    { const ay = GY - 15 - (Math.floor(t * 3) % 2); b.rect(XC - 2, ay - 2, 5, 1, 'gold', 5, 0, 1); b.rect(XC - 1, ay - 1, 3, 1, 'gold', 5, 0, 1); b.rect(XC, ay, 1, 1, 'gold', 5, 0, 1); }
  }

  // ---------- everything in the carriage that never moves ----------
  function build(H, ctx) {
    const OFF = 34 + Math.round((H - 640) * 0.45), Y = (y) => y + OFF, b = Buf(W, H), inr = new Uint8Array(W * H), Lv = new Int8Array(W * H);
    const flat = (x, y, w, h, ramp, sh) => b.rect(x, y, w, h, ramp, sh, 0, 3);
    // the roofs of the carriage ahead and the carriage behind, and the bellows between
    const roof = (ya, yb) => {
      for (let y = Math.max(0, ya); y < Math.min(H, yb); y++) for (let x = WL + 2; x < WR - 2; x++) { const rib = (((y - ya) % 22) + 22) % 22, e = x - (WL + 2), f = WR - 3 - x; let sh = rib === 0 ? 0 : rib === 1 ? 2 : 1; if (y < ya + 2 || y >= yb - 2 || e < 2) sh = 0; else if (f < 2) sh = 3; else if (f < 5) sh = 2; else if (Math.abs(x - 180) < 8 && rib > 1) sh = 2; if (sh === 1 && Math.abs(x - 180) === 13) sh = 0; if (sh > 0 && f < 2) sh = 5; else if (sh > 0 && f < 5) sh = 3; b.put(x, y, 'hill', sh, 0, 3); }
      for (let y = yb - 40; y > ya + 8; y -= 66) { if (y < 0 || y > H - 12) continue; flat(173, y, 14, 9, 'ink', 2); flat(173, y, 14, 2, 'ink', 4); flat(173, y + 9, 14, 2, 'hill', 0); }
    };
    roof(Y(64) - 330, Y(64)); roof(Y(616), Y(616) + 330);
    // the picture of the line along the top: sky, moon and the ground the train runs on (the hills, the train and the tunnels are drawn each frame)
    const D0 = 22, D1 = D0 + 56 + Math.round((OFF - 34) * 0.6), GY = D1 - 8;
    for (let y = 0; y < D1; y++) for (let x = 0; x < W; x++) {
      if (y < D0 - 1) { b.put(x, y, 'ink', 1, 0, 1); continue; }
      if (y === D0 - 1 || y === D1 - 1) { b.put(x, y, 'ink', 0, 0, 1); continue; }
      if (y >= GY) { b.put(x, y, y === GY ? 'rock' : 'deep', y === GY ? 3 : y === GY + 1 ? 1 : 3, 0, 1); continue; }
      const v = (y - D0) / (GY - D0); b.put(x, y, v < 0.82 ? 'skyA' : 'skyB', v < 0.2 ? 1 : v < 0.4 ? 2 : v < 0.58 ? 3 : v < 0.72 ? 4 : v < 0.82 ? 5 : v < 0.92 ? 0 : 1, 0, 1);
    }
    for (let k = 0; k < 46; k++) { const x = Math.round(hash(k, 61) * 359), y = D0 + 1 + Math.round(hash(k, 62) * (GY - D0) * 0.6); b.put(x, y, 'white', hash(k, 63) > 0.7 ? 5 : hash(k, 63) > 0.35 ? 3 : 2, 0, 1); }
    { const mx = 318, my = D0 + 15; b.ell(mx, my, 14, 14, 'skyB', 0, 0, 1); b.ell(mx, my, 11, 11, 'skyB', 2, 0, 1); b.ell(mx, my, 8, 8, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); b.ell(mx - 3, my - 2, 2, 1.6, 'cream', 3, 0, 1); b.ell(mx + 2, my + 3, 1.6, 1.3, 'cream', 3, 0, 1); }
    [[64, 80], [602, 616]].forEach(([a, c]) => { for (let y = Y(a); y < Y(c); y++) flat(152, y, 56, 1, 'ink', (px) => (px < 154 || px > 205 ? 0 : (y & 3) < 2 ? 2 : 1)); });
    // the shell: solid everywhere first, then the floor is laid in it
    for (let y = Y(80); y < Y(602); y++) for (let x = WL; x < WR; x++) inr[y * W + x] = 1;
    flat(WL, Y(80), WR - WL, 522, 'ink', 1);
    const plank = (px, py) => ((px - CX0) % 8 === 0 || (py - OFF + Math.floor((px - CX0) / 8) * 37) % 61 === 0 ? 1 : 2);
    b.rect(CX0, Y(125), CX1 - CX0, 471, 'plank', plank); b.rect(AL, Y(112), AR - AL, 13, 'plank', plank);
    b.rect(164, Y(112), 32, 484, 'red', (px, py) => { const m = Math.abs(px - 180) + Math.abs(((py - OFF) % 50) - 8); return px === 164 || px === 195 ? 0 : m < 6 && m > 2 ? 1 : 0; }); b.rect(166, Y(112), 1, 484, 'gold', 0); b.rect(193, Y(112), 1, 484, 'gold', 0);
    flat(WL, Y(80), 6, 522, 'ink', 2); flat(CX1, Y(80), 6, 522, 'ink', 2); flat(CX0 - 1, Y(125), 1, 471, 'ink', 3); flat(CX1, Y(125), 1, 471, 'ink', 3);
    flat(WL, Y(80), WR - WL, 1, 'ink', 3); flat(CX0, Y(124), AL - CX0, 1, 'ink', 3); flat(AR, Y(124), CX1 - AR, 1, 'ink', 3); flat(AL - 1, Y(85), 1, 40, 'ink', 3); flat(AR, Y(85), 1, 40, 'ink', 3); flat(AL, Y(85), AR - AL, 1, 'ink', 3);
    flat(WL, Y(596), WR - WL, 6, 'ink', 2); flat(CX0, Y(596), CX1 - CX0, 1, 'ink', 3); b.rect(AL + 4, Y(597), AR - AL - 8, 4, 'plank', (px) => (px % 8 === 0 ? 2 : 3));
    // the panelled end walls, facing us: the door at the end of its little corridor, and the wall behind the first seats
    const wall = (x0, y0, w) => b.rect(x0, Y(y0), w, 26, 'wood', (px, py) => { const r = py - Y(y0); return r === 0 ? 1 : r === 16 ? 4 : r < 16 ? ((px - x0) % 12 === 0 ? 2 : 3) : ((px - x0) % 6 === 0 ? 1 : 2); });
    wall(CX0, 125, AL - CX0); wall(AR, 125, CX1 - AR); wall(AL, 86, AR - AL);
    b.rect(166, Y(88), 28, 24, 'wood', 1); b.rect(168, Y(90), 24, 22, 'plank', (px) => (px < 170 ? 2 : px > 189 ? 4 : 3)); b.rect(171, Y(104), 18, 6, 'plank', 2); b.rect(171, Y(104), 18, 1, 'plank', 1);
    b.ell(180, Y(97), 5, 5, 'gold', 2); b.ell(180, Y(97), 3.6, 3.6, 'deep', 1); b.put(181, Y(95), 'water', 4); b.rect(188, Y(101), 2, 3, 'gold', 4);
    b.rect(104, Y(129), 20, 13, 'gold', 1); b.rect(105, Y(130), 18, 11, 'cream', 3); for (let k = 0; k < 4; k++) b.rect(107, Y(132 + k * 2), k === 3 ? 8 : 14, 1, 'cream', 1);      // a timetable
    b.rect(74, Y(128), 2, 2, 'gold', 4); b.rect(71, Y(130), 8, 15, 'ink', (px) => (px > 76 ? 3 : 2)); b.rect(70, Y(131), 1, 9, 'ink', 2); b.rect(79, Y(131), 1, 9, 'ink', 3);      // a coat on its hook
    b.ell(250, Y(134), 7, 7, 'gold', 2); b.ell(250, Y(134), 5.2, 5.2, 'cream', 4); b.rect(250, Y(130), 1, 5, 'ink', 0); b.rect(250, Y(134), 4, 1, 'ink', 0);      // the clock
    b.rect(282, Y(138), 9, 9, 'red', (px) => (px > 287 ? 3 : 2)); b.rect(282, Y(138), 9, 1, 'red', 4); b.rect(284, Y(135), 5, 1, 'ink', 3); b.rect(283, Y(136), 1, 2, 'ink', 3); b.rect(289, Y(136), 1, 2, 'ink', 3);      // the fire bucket
    // benches: a back against each partition, two seats on it; the last bay on the left is the cubicle
    const posts = [], lamps = [];
    for (let i = 0; i <= NB; i++) for (let s = 0; s < 2; s++) {
      const y0 = ROW0 + i * PITCH, x0 = s ? 200 : 66, bench = i < NB && !(i === NB - 1 && s === 0), cubWall = s === 0 && i >= NB - 1;
      posts.push({ x: cubWall ? 157 : s ? 200 : 156, y: y0, body: !cubWall && (bench || i === NB) });
      lamps.push([(cubWall ? 157 : s ? 200 : 156) + 2, Y(y0 - 16)]);
      if (cubWall) continue;
      b.rect(x0, Y(y0 - 7), 94, 3, 'wood', (px, py) => (py === Y(y0 - 7) ? 4 : 3));
      if (!bench) { b.rect(x0, Y(y0 - 4), 94, 2, 'wood', 1); continue; }
      b.rect(x0, Y(y0 - 4), 94, 7, 'velvet', (px, py) => (py === Y(y0 - 4) ? 3 : py === Y(y0) && (px - x0) % 10 === 7 ? 0 : 2)); b.rect(x0, Y(y0 - 4), 2, 16, 'wood', 2); b.rect(x0 + 92, Y(y0 - 4), 2, 16, 'wood', 2);
      for (let k = 0; k < 2; k++) { const cx = (s ? 205 : 68) + k * 44; b.rect(cx, Y(y0 + 3), 43, 7, 'velvet', (px, py) => (py === Y(y0 + 3) ? 4 : 3)); b.rect(cx, Y(y0 + 10), 43, 2, 'velvet', 1); }
      b.rect(x0, Y(y0 + 12), 94, 1, 'wood', 1); b.rect(x0, Y(y0 + 13), 94, 1, 'plank', 1);
    }
    // windows in the side walls, with a curtain bunched at each end
    for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) { const y0 = ROW0 + i * PITCH, wc = i === NB - 1 && s === 0; flat(s ? CX1 + 1 : WL + 1, Y(y0 + 12), 4, 26, wc ? 'white' : 'water', (px, py) => (py === Y(y0 + 12) || py === Y(y0 + 37) ? 5 : wc ? 2 : 3)); if (!wc) [14, 33].forEach((dy) => b.rect(s ? CX1 - 3 : CX0, Y(y0 + dy), 3, 5, 'red', (px, py) => (py % 2 ? 3 : 2))); }
    // the cubicle: tiled, with a basin, a mirror and a bolt on the door
    { const y0 = ROW0 + (NB - 1) * PITCH;
      flat(CX0, Y(y0 - 7), 98, 4, 'ink', 2); flat(CX0, Y(y0 + 43), 98, 5, 'ink', 2); flat(157, Y(y0 - 7), 5, 16, 'ink', 2); flat(157, Y(y0 + 41), 5, 7, 'ink', 2); flat(CX0, Y(y0 - 7), 98, 1, 'ink', 3);
      b.rect(CX0, Y(y0 - 3), 93, 11, 'white', (px, py) => (py === Y(y0 - 3) ? 1 : (px - CX0) % 8 === 0 || py === Y(y0 + 3) ? 1 : 2));
      b.rect(CX0, Y(y0 + 8), 93, 35, 'rock', (px, py) => ((px - CX0) % 9 === 0 || (py - Y(y0 + 8)) % 9 === 0 ? 1 : 2)); b.rect(157, Y(y0 + 9), 5, 32, 'wood', 2);
      b.rect(119, Y(y0 - 2), 12, 6, 'gold', 1); b.rect(120, Y(y0 - 1), 10, 4, 'water', (px) => (px > 125 ? 5 : 4)); b.rect(117, Y(y0 + 5), 16, 5, 'white', (px, py) => (py === Y(y0 + 5) ? 5 : 3), 5); b.rect(124, Y(y0 + 4), 2, 2, 'gold', 4, 5);
      b.rect(71, Y(y0 + 5), 14, 6, 'white', (px, py) => (py === Y(y0 + 5) ? 5 : 3), 6); b.ell(78, Y(y0 + 16), 6, 5.5, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.2 ? 5 : 4), 6); b.ell(78, Y(y0 + 16), 3.4, 3, 'water', 2, 6);
      b.outline(5, false); b.outline(6, false); }
    // the far end: crates and mail sacks on one side, the stove on the other
    { const yb = 594;
      [[68, 574], [98, 574], [84, 592], [114, 592], [128, 572]].forEach(([x, y], k) => { b.rect(x, Y(y - 18), 28, 18, 'plank', (px, py) => ((py - Y(y - 18)) % 6 === 5 ? 1 : px > x + 22 ? 3 : 2), 7 + k); b.rect(x, Y(y - 18), 28, 1, 'plank', 4, 7 + k); b.rect(x + 3, Y(y - 18), 2, 18, 'plank', 1, 7 + k); b.rect(x + 23, Y(y - 18), 2, 18, 'plank', 1, 7 + k); b.outline(7 + k, false); });
      b.ell(140, Y(584), 10, 8, 'rope', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.3 ? 4 : nx * 0.5 - ny * 0.7 > -0.3 ? 3 : 2), 13); b.rect(138, Y(574), 5, 3, 'rope', 2, 13); b.outline(13, false);
      b.rect(246, Y(558), 4, 10, 'ink', 4, 14); b.rect(237, Y(568), 22, 25, 'ink', (px) => (px < 241 ? 2 : px > 254 ? 4 : 3), 14); b.rect(235, Y(566), 26, 3, 'ink', 4, 14); b.rect(242, Y(576), 12, 10, 'ink', 1, 14);
      b.outline(14, false); b.rect(244, Y(578), 8, 2, 'fire', 4, 0, 1); b.rect(244, Y(581), 8, 2, 'fire', 3, 0, 1); b.rect(246, Y(583), 4, 1, 'fire', 5, 0, 1);
      b.rect(208, Y(580), 24, 13, 'wood', (px) => (px > 226 ? 3 : 2), 15); b.rect(208, Y(580), 24, 1, 'wood', 4, 15); [211, 216, 222, 227].forEach((x, k) => b.ell(x + 1.5, Y(579 - (k % 2)), 3, 2.5, 'ink', (px, py, nx, ny) => (ny < -0.2 && nx > 0 ? 3 : 1), 15)); b.outline(15, false);
      [[268, 589], [276, 589], [284, 589], [272, 583], [280, 583], [276, 577]].forEach(([x, y], k) => { b.ell(x, Y(y), 4, 3.6, 'plank', (px, py, nx, ny) => (nx * nx + ny * ny < 0.25 ? 4 : nx - ny > 0.5 ? 3 : 2), 16 + k); b.outline(16 + k, false); }); }
    b.ID.fill(0); b.box = {};
    // where the lamps reach: three clean rings round every lamp; and the window light lying on the ground outside
    const pts = lamps.concat([[180, Y(96)]]);
    for (let y = Y(80); y < Y(602); y++) for (let x = WL; x < WR; x++) { let m = 0; for (let k = 0; k < pts.length; k++) { const dx = x - pts[k][0], dy = y - pts[k][1], d2 = dx * dx + dy * dy, door = k === pts.length - 1, v = door ? (d2 < 196 ? 2 : d2 < 1156 ? 1 : 0) : d2 < 81 ? 3 : d2 < 676 ? 2 : d2 < 3364 ? 1 : 0; if (v > m) m = v; } Lv[y * W + x] = m; }
    for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) { const yc = Y(ROW0 + i * PITCH + 25), wc = i === NB - 1 && s === 0; for (let d = 1; d <= (wc ? 16 : 36); d++) { const hh = 19 - (d > 18 ? (d - 18) * 0.7 : 0), x = s ? WR - 1 + d : WL - d; for (let y = Math.ceil(yc - hh); y <= yc + hh; y++) if (y >= 0 && y < H) Lv[y * W + x] = d < 11 && !wc ? 2 : 1; } }
    const base = { R: b.R.slice(), S: b.S.slice(), EM: b.EM.slice() }, img = ctx.createImageData(W, H);
    return { H, OFF, D0, D1, GY, farT: rangeTile(31, 26, 9, 'hill', 2, false), nearT: rangeTile(47, 13, 4, 'pine', 1, true), mistT: mistBand(5), cloudT: cloudTile(9), b, base, inr, Lv, posts, img, out32: new Uint32Array(img.data.buffer), gndL: groundTile(0, 11), gndR: groundTile(1, 23), mistL: mistTile(0, 5), mistR: mistTile(1, 9), tunL: tunnelTile(0, 3), tunR: tunnelTile(1, 8), dir: 0, ph: 0, lastT: 0, bx: 0, prev: {} };
  }

  // ---------- people ----------
  // Eleven passengers. In the light the false ones look like everybody else; that is the point.
  const CAST = [
    { coat: ['ink', 2], legs: ['ink', 1], skin: 'cream', hair: ['wood', 1], hat: 'bowler', hc: ['ink', 2], moust: 1, collar: 1 },
    { coat: ['sp4', 1], long: 1, skin: 'cream', hair: ['straw', 3], hat: 'cloche', hc: ['sp4', 0] },
    { coat: ['dust', 2], legs: ['dust', 1], skin: 'cream', hair: ['white', 3], hat: 'bald', beard: 1, glasses: 1 },
    { coat: ['ink', 1], long: 1, skin: 'cream', hat: 'wimple' },
    { coat: ['rock', 2], legs: ['rock', 1], skin: 'rope', hair: ['ink', 1], hat: 'peak', hc: ['rock', 2], buttons: 1 },
    { coat: ['sp1', 1], legs: ['sp1', 0], skin: 'cream', hair: ['straw', 2], hat: 'flat', hc: ['white', 3], small: 1, collar: 1 },
    { coat: ['ink', 1], long: 1, skin: 'white', hair: ['ink', 0], hat: 'wide', hc: ['ink', 1], veil: 1, necklace: 1 },
    { coat: ['straw', 2], legs: ['dirt', 2], skin: 'cream', hair: ['wood', 2], hat: 'boater', hc: ['straw', 4], bow: 1 },
    { coat: ['dirt', 3], long: 1, skin: 'rope', hair: ['wood', 1], hat: 'scarf', hc: ['cream', 3] },
    { coat: ['rope', 2], legs: ['dirt', 1], skin: 'cream', hair: ['wood', 1], hat: 'fedora', hc: ['dirt', 3], wide: 1 },
    { coat: ['sp2', 1], long: 1, skin: 'rope', hair: ['wood', 0], hat: 'bob', necklace: 1 },
  ];
  const SKIN = (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.7; return l > 0.35 ? 4 : l > -0.45 ? 3 : 2; };
  // (x, y) is the middle of the feet. Returns the row of the eyes.
  function person(b, x, y, c, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, sit = o.sit ? 1 : 0, leg = sit ? 3 : 6, sm = c.small ? 3 : 0, wd = c.wide ? 1 : 0, cr = c.coat[0], cl = c.coat[1], sk = c.skin;
    const step = o.walk !== undefined ? Math.floor(o.walk) & 1 : -1, hem = y - 2 - leg, top = hem - (sit ? 10 : 11) + sm - (step === 1 ? 1 : 0), hy = top - 5;
    const R = (x0, y0, w, h, ramp, sh, em) => b.rect(x0, y0, w, h, ramp, sh, id, em);
    const cs = (px) => cl + (px < x - 3 ? 0 : px > x + 2 ? 2 : 1);
    if (c.long) { R(x - 6, hem, 12, leg, cr, cs); R(x - 4, y - 2, 3, 2, 'ink', 1); R(x + 1, y - 2, 3, 2, 'ink', 1); }
    else for (let s = 0; s < 2; s++) { const lx = s ? x + 1 : x - 4, up = step === s ? 2 : 0; R(lx, hem, 3, leg - up, c.legs[0], c.legs[1] + s); R(lx, y - 2 - up, 3, 2, 'ink', 1); }
    R(x - 6 - wd, top, 12 + wd * 2, hem - top, cr, cs);
    if (sit) R(x - 6 - wd, hem - 3, 12 + wd * 2, 3, c.long ? cr : c.legs[0], (c.long ? cl : c.legs[1]) + 2);      // the lap
    const ay = top + 1, al = 7 - (sit ? 1 : 0) - (sm ? 2 : 0);
    if (o.reach) { R(x - 8 - wd, ay, 2, 3, cr, cl); R(x + 6 + wd, ay, 2, 3, cr, cl + 2); R(x - 7 - wd, ay + 3, 3, 4, sk, 3); R(x + 4 + wd, ay + 3, 3, 4, sk, 4); }
    else { R(x - 8 - wd, ay, 2, al, cr, cl); R(x + 6 + wd, ay, 2, al, cr, cl + 2); R(x - 8 - wd, ay + al, 2, 2, sk, 3); R(x + 6 + wd, ay + al, 2, 2, sk, 4); }
    if (c.buttons) for (let k = 0; k < 3; k++) R(x, top + 2 + k * 3, 1, 1, 'gold', 4);
    if (c.collar) R(x - 2, top, 5, 1, 'white', 4);
    if (c.bow) { R(x - 2, top, 5, 2, 'red', 3); R(x, top, 1, 2, 'red', 1); }
    if (c.necklace) R(x - 2, top + 1, 5, 1, 'white', 4);
    // the head, then whatever is worn on it
    const cap = (cyo, rx, ry, r1, ramp, sh) => { for (let py = Math.floor(hy + cyo - ry); py <= hy + r1; py++) for (let px = x - 10; px <= x + 10; px++) { const nx = (px - x) / rx, ny = (py - hy - cyo) / ry; if (nx * nx + ny * ny <= 1) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id); } };
    const hl = (s) => (px) => s + (px > x + 1 ? 1 : 0);
    const hr = c.hair, hc = c.hc, hat = c.hat;
    if (hat === 'wimple') { cap(0, 7.1, 6.4, 6, 'ink', hl(1)); cap(0, 5.9, 5.2, 5, 'white', hl(4)); b.ell(x + 0.5, hy + 1.5, 4.4, 3.9, sk, (px, py, nx, ny) => SKIN(px, py, nx, ny) - 1, id); }
    else { b.ell(x + 0.5, hy + 0.5, 5.5, 4.8, sk, c.veil ? (px, py, nx, ny) => SKIN(px, py, nx, ny) - 1 : SKIN, id); if (hr && hat !== 'bald') cap(0, 5.5, 4.8, -3, hr[0], hl(hr[1])); }
    if (hat === 'bald') { R(x - 5, hy - 1, 1, 3, hr[0], hr[1]); R(x + 5, hy - 1, 1, 3, hr[0], hr[1] + 1); }
    else if (hat === 'bowler') { cap(-4, 5.5, 4.5, -4, hc[0], hl(hc[1])); R(x - 7, hy - 3, 15, 1, hc[0], hc[1] + 1); }
    else if (hat === 'cloche') { cap(-1, 6.2, 5.6, -1, hc[0], hl(hc[1] + 1)); R(x - 6, hy - 2, 13, 1, 'gold', 2); R(x - 5, hy, 1, 3, hr[0], hr[1]); R(x + 5, hy, 1, 3, hr[0], hr[1] + 1); }
    else if (hat === 'peak') { R(x - 6, hy - 8, 13, 4, hc[0], hl(hc[1] + 1)); R(x - 5, hy - 4, 11, 1, 'ink', 1); R(x - 5, hy - 3, 11, 1, 'ink', 3); R(x, hy - 7, 1, 2, 'gold', 4); }
    else if (hat === 'flat') { cap(-3, 6.5, 4, -4, hc[0], hl(hc[1])); R(x - 4, hy - 3, 9, 1, hc[0], hc[1] - 1); }
    else if (hat === 'wide') { R(x - 9, hy - 4, 19, 2, hc[0], hl(hc[1])); R(x - 4, hy - 8, 9, 4, hc[0], hl(hc[1] + 1)); R(x - 4, hy - 5, 9, 1, 'tent', 3); R(x - 4, hy + 3, 9, 1, 'ink', 2); }
    else if (hat === 'boater') { R(x - 5, hy - 7, 11, 3, hc[0], hl(hc[1] - 1)); R(x - 5, hy - 5, 11, 1, 'red', 3); R(x - 8, hy - 4, 17, 1, hc[0], hc[1]); R(x - 8, hy - 3, 17, 1, hc[0], hc[1] - 2); }
    else if (hat === 'scarf') { cap(0, 6.4, 5.8, -2, hc[0], hl(hc[1])); R(x - 6, hy - 2, 2, 6, hc[0], hc[1] - 1); R(x + 5, hy - 2, 2, 6, hc[0], hc[1]); R(x - 1, hy + 5, 3, 2, hc[0], hc[1]); }
    else if (hat === 'fedora') { R(x - 4, hy - 8, 9, 4, hc[0], hl(hc[1])); R(x, hy - 8, 1, 2, hc[0], hc[1] - 1); R(x - 4, hy - 5, 9, 1, 'ink', 1); R(x - 8, hy - 4, 17, 2, hc[0], hl(hc[1] - 1)); }
    else if (hat === 'bob') { cap(0, 6, 5.2, -2, hr[0], hl(hr[1])); R(x - 6, hy - 2, 2, 5, hr[0], hr[1]); R(x + 5, hy - 2, 2, 5, hr[0], hr[1] + 1); }
    const fy = hat === 'wimple' ? hy + 1 : hy;
    if (c.beard) for (let py = hy + 2; py <= hy + 4; py++) for (let px = x - 5; px <= x + 5; px++) { const nx = (px - x) / 5.5, ny = (py - hy) / 4.8; if (nx * nx + ny * ny <= 1) b.put(px, py, hr[0], hr[1] + (px > x + 1 ? 1 : 0), id); }
    if (o.up) { R(x - 3, fy, 2, 2, 'ink', 0); R(x + 2, fy, 2, 2, 'ink', 0); R(x - 1, fy + 3, 3, 2, 'ink', 0); }      // risen: hollow eyes, an open mouth
    else if (c.glasses) { R(x - 4, fy - 1, 3, 3, 'gold', 3); R(x + 2, fy - 1, 3, 3, 'gold', 3); R(x - 3, fy, 1, 1, 'white', 5); R(x + 3, fy, 1, 1, 'white', 5); R(x - 1, fy, 3, 1, 'gold', 3); }
    else { if (o.blink) { R(x - 3, fy + 1, 1, 1, sk, 1); R(x + 3, fy + 1, 1, 1, sk, 1); } else { R(x - 3, fy, 1, 2, 'ink', 1); R(x + 3, fy, 1, 2, 'ink', 1); } if (!c.beard && !c.moust) R(x - 1, fy + 3, 3, 1, sk, 1); }
    if (c.moust) R(x - 2, fy + 2, 5, 1, hr[0], 1);
    b.outline(id, true);
    return fy;
  }
  // you: a cap, a red scarf, a pale shirt. dir 0 towards us, 1 away, 2 left, 3 right
  function hero(b, x, y, dir, ph, o) {
    x = Math.round(x); y = Math.round(y);
    const id = 2, mv = o.moving, step = mv ? Math.floor(ph) & 1 : -1, bob = mv && (Math.floor(ph * 2) & 1) ? 1 : 0, side = dir >= 2, f = dir === 2 ? -1 : 1, top = y - 18 - bob, hy = top - 5;
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, ramp, sh, id);
    if (side) {
      const sw = mv ? (step ? 2 : -2) : 0;
      R(x - 2 - sw * f, y - 8, 3, 6, 'water', 3); R(x - 2 - sw * f, y - 2, 4, 2, 'ink', 1);
      R(x - 1 + sw * f, y - 8, 3, 6, 'water', 4); R(x - 1 + sw * f, y - 2, 4, 2, 'ink', 1);
      R(x - 4, top, 8, y - 8 - top, 'belly', (px) => ((f > 0 ? px > x + 1 : px < x - 2) ? 4 : 3));
      R(x - 1 - Math.sign(sw) * f, top + 2, 2, 7, 'belly', 2); R(x - 1 - Math.sign(sw) * f, top + 9, 2, 2, 'cream', 3);
      R(x - 4, top, 8, 2, 'red', 3); R(f > 0 ? x - 6 : x + 4, top + 1, 2, 6, 'red', 2);
    } else {
      for (let s = 0; s < 2; s++) { const lx = s ? x + 1 : x - 4, up = step === s ? 2 : 0; R(lx, y - 8, 3, 6 - up, 'water', 3 + s); R(lx, y - 2 - up, 3, 2, 'ink', 1); }
      R(x - 6, top, 12, y - 8 - top, 'belly', (px) => (px < x - 3 ? 2 : px > x + 2 ? 4 : 3));
      const a0 = step === 0 ? 1 : 0, a1 = step === 1 ? 1 : 0;
      R(x - 8, top + 1, 2, 7 - a0, 'belly', 2); R(x - 8, top + 8 - a0, 2, 2, 'cream', 3); R(x + 6, top + 1, 2, 7 - a1, 'belly', 4); R(x + 6, top + 8 - a1, 2, 2, 'cream', 4);
      R(x - 5, top, 10, 2, 'red', 3); if (dir === 0) R(x + 1, top + 2, 2, 5, 'red', 2); else { R(x - 3, top + 2, 2, 5, 'red', 2); R(x + 1, top + 2, 2, 4, 'red', 3); }
    }
    b.ell(x + 0.5, hy + 0.5, 5.5, 4.8, 'cream', SKIN, id);
    const hair = (test) => { for (let py = hy - 4; py <= hy + 2; py++) for (let px = x - 5; px <= x + 5; px++) { const nx = (px - x) / 5.5, ny = (py - hy) / 4.8; if (nx * nx + ny * ny <= 1 && test(px, py)) b.put(px, py, 'wood', px > x + 1 ? 3 : 2, id); } };
    if (dir === 1) hair(() => true); else if (side) hair((px) => (f > 0 ? px < x - 1 : px > x + 1)); else hair((px, py) => py < hy - 2 || ((px === x - 5 || px === x + 5) && py < hy));
    R(x - 5, hy - 6, 11, 3, 'dirt', (px) => (px > x + 1 ? 5 : 4)); R(x - 3, hy - 7, 7, 1, 'dirt', 5);
    if (dir === 0) { R(x - 5, hy - 3, 11, 1, 'dirt', 2); R(x - 3, hy, 1, 2, 'ink', 0); R(x + 3, hy, 1, 2, 'ink', 0); }
    else if (side) { R(f > 0 ? x + 3 : x - 7, hy - 3, 5, 1, 'dirt', 2); R(x + f * 3, hy, 1, 2, 'ink', 0); }
    b.outline(id, true);
    if (o.flash) { const bx = b.box[id]; for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }
  // seven pieces of luggage, each its own shape; (x, y) is the middle of the bottom edge
  function luggage(b, x, y, k, quiet, id, t, open) {
    const r = (x0, y0, w, h, ramp, sh, em) => b.rect(x + x0, y + y0, w, h, ramp, sh, id, em), col = (px) => (px < x - 4 ? 2 : px > x + 3 ? 4 : 3), T = k % 7;
    if (open) { r(-6, -17, 12, 6, 'dirt', 2); r(-6, -17, 12, 1, 'dirt', 4); }      // the lid thrown back
    if (T === 0) { r(-7, -11, 14, 11, 'wood', col); r(-7, -12, 14, 2, 'wood', 5); r(-4, -12, 2, 12, 'gold', 2); r(2, -12, 2, 12, 'gold', 2); r(-1, -8, 2, 2, 'gold', 4); }
    else if (T === 1) { r(-2, -11, 4, 2, 'ink', 3); r(-7, -9, 14, 9, 'rope', col); r(-7, -9, 14, 1, 'rope', 5); r(-5, -9, 1, 9, 'wood', 2); r(4, -9, 1, 9, 'wood', 2); }
    else if (T === 2) { b.ell(x, y - 5, 7, 5.4, 'sp2', 2, id); b.ell(x, y - 8, 7, 3.4, 'sp2', 3, id); r(-7, -6, 14, 1, 'cream', 4); r(-1, -7, 2, 3, 'cream', 5); }
    else if (T === 3) { b.poly([[x - 7, y], [x - 5, y - 9], [x + 5, y - 9], [x + 7, y]], 'tent', col, id); r(-3, -11, 6, 2, 'gold', 2); r(-1, -8, 2, 2, 'gold', 4); }
    else if (T === 4) { r(-7, -12, 14, 12, 'plank', (px, py) => ((py - y + 12) % 4 === 3 ? 1 : px > x + 3 ? 4 : 3)); r(-7, -12, 2, 12, 'plank', 2); r(5, -12, 2, 12, 'plank', 2); }
    else if (T === 5) { r(-3, -13, 6, 2, 'ink', 4); b.ell(x, y - 6, 7, 6, 'ink', (px, py, nx, ny) => (nx > 0.2 && ny < 0 ? 4 : 3), id); r(-7, -4, 14, 4, 'ink', 3); r(-1, -9, 2, 2, 'gold', 4); }
    else { r(-4, -12, 8, 1, 'straw', 2); r(-5, -11, 1, 3, 'straw', 2); r(4, -11, 1, 3, 'straw', 2); r(-7, -8, 14, 8, 'straw', (px, py) => ((py - y + 8) % 3 === 2 ? 1 : px > x + 3 ? 4 : 3)); r(-7, -9, 14, 2, 'cream', 4); }
    if (open) { r(-5, -13, 10, 3, 'cream', 4); r(2, -10, 4, 7, 'cream', 3); r(-6, -11, 3, 4, 'red', 3); }
    b.outline(id, true);
    if (!quiet && ((t * 0.9 + k * 0.37) % 1) < 0.14) { b.put(x + 4, y - 10, 'white', 5, 0, 1); b.put(x + 3, y - 10, 'gold', 5, 0, 1); b.put(x + 5, y - 10, 'gold', 5, 0, 1); b.put(x + 4, y - 11, 'gold', 5, 0, 1); b.put(x + 4, y - 9, 'gold', 5, 0, 1); }      // a glint: not searched yet
  }
  function post(b, q, OFF, on) {
    const x = q.x, y = q.y + OFF;
    if (q.body) { b.rect(x, y - 10, 5, 23, 'wood', (px) => (px === x ? 1 : px === x + 4 ? 4 : 3)); b.rect(x, y - 11, 5, 1, 'gold', 2); }
    b.rect(x + 1, y - 13, 3, 2, 'gold', 3);
    if (on) { b.ell(x + 2.5, y - 16.5, 3.5, 3.5, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.3 ? 5 : 4), 0, 1); b.put(x + 2, y - 21, 'fire', 3, 0, 1); b.put(x - 2, y - 17, 'fire', 3, 0, 1); b.put(x + 6, y - 17, 'fire', 3, 0, 1); }
    else b.ell(x + 2.5, y - 16.5, 3.5, 3.5, 'ink', (px, py, nx, ny) => (nx > 0.1 && ny < -0.1 ? 5 : 3), 0, 3);
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H; if (!cache || cache.H !== H) cache = build(H, ctx);
    const C = cache, b = C.b, base = C.base, OFF = C.OFF, Y = (y) => y + OFF, t = sc.t, P = sc.p, cub = sc.cub;
    const playing = sc.state === 'playing', dark = sc.dark && playing, end = sc.state === 'won' || sc.state === 'lost';
    const dying = dark && sc.darkT < 0.45, strobe = dark && (dying ? Math.floor(sc.darkT * 18) % 2 === 0 : (sc.darkT % 0.95) < 0.1);
    const flicker = !sc.dark && playing && sc.lightT < 0.35 && Math.floor(sc.lightT * 22) % 2 === 0, lit = !dark && !flicker;
    const warn = !sc.dark && playing && sc.left < 1.3 && Math.floor(sc.left * 10) % 4 === 0 ? 1 : 0;      // the lamps falter just before a tunnel
    b.R.set(base.R); b.S.set(base.S); b.EM.set(base.EM); b.ID.fill(0); b.L.fill(0); b.box = {};
    // outside: the country, or the tunnel wall, going by
    const off = Math.floor(t * (dark ? 520 : 260));
    scroll(b, dark ? C.tunL : C.gndL, 0, off, C.D1); scroll(b, dark ? C.tunR : C.gndR, WR, off, C.D1);
    [[64, 80], [602, 616]].forEach(([a, c]) => { for (let y = Math.max(0, Y(a)); y < Math.min(H, Y(c)); y++) { const sl = (((y - off) % 26) + 26) % 26 < 7; for (let x = WL; x < WR; x++) { const i = y * W + x; if (base.R[i] >= 0) continue; const rail = x === 117 || x === 118 || x === 241 || x === 242; b.R[i] = rail ? RI.rock : sl && x > 96 && x < 264 ? RI.wood : RI.rock; b.S[i] = rail ? (x === 118 || x === 242 ? 5 : 3) : sl && x > 96 && x < 264 ? 2 : hash(x * 13 + (y - off) * 7, 3) > 0.85 ? 2 : 1; b.EM[i] = 0; } } });
    if (!dark) {
      over(b, C.mistL, 0, Math.floor(t * 70), C.D1); over(b, C.mistR, WR, Math.floor(t * 70) + 210, C.D1);
      for (let y = C.D1; y < H; y++) { b.put(WR + 31, y, 'ink', 0); b.put(WR + 36, y, 'ink', 0); }      // the telegraph wires keep pace with us
      for (let k = 0; k < 7; k++) { const sd = k & 1 ? 1 : -1, yy = ((t * 95 + k * 137) % (H + 120)) - 60; puff(b, C.inr, 180 + sd * (16 + yy * 0.9) + Math.sin(t * 0.8 + k) * 6, yy, 9 + (k % 3) * 3 + Math.max(0, yy) * 0.02, C.D1); }      // steam from the engine
    } else if (strobe && !dying) { const ly = Math.max(C.D1 + 22, ((sc.darkT % 0.95) / 0.1) * (H + 60) - 30); [22, WR + 36].forEach((x) => { b.ell(x, ly, 10, 20, 'fire', 3, 0, 1); b.ell(x, ly, 5, 10, 'fire', 5, 0, 1); }); }
    diorama(b, C, sc, t);
    if (lit) for (let y = Y(616) + 14; y < H - 8; y += 22) { b.rect(120, y, 12, 5, 'fire', (px, py) => (py === y ? 2 : 3), 0, 1); b.rect(228, y, 12, 5, 'fire', (px, py) => (py === y ? 2 : 3), 0, 1); }      // skylights of the carriage you came from
    if (strobe) for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) b.rect(s ? CX1 + 1 : WL + 1, Y(ROW0 + i * PITCH + 12), 4, 26, 'fire', 5, 0, 1);      // a tunnel lamp flares in every window
    // you: where you are drawn (never standing on a bench; and one step back from the cubicle door once it is bolted)
    const mag = Math.hypot(P.wx, P.wy), moving = playing && mag > 0.05, dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0; C.lastT = t;
    if (moving) { C.dir = Math.abs(P.wx) > Math.abs(P.wy) ? (P.wx < 0 ? 2 : 3) : P.wy < 0 ? 1 : 0; C.ph += dt * (P.run ? 13 : 6); }
    let hx = P.x, hyy = P.y; const inBay = hx < 164 || hx > 196, bi = Math.floor((hyy - ROW0) / PITCH);
    if (inBay && bi >= 0 && bi < NB) hyy = Math.max(hyy, ROW0 + bi * PITCH + 14);
    const back = cub.bolted && !cub.broken ? Math.max(0, hx - 148) : 0; C.bx += clamp(back - C.bx, -dt * 60, dt * 60); if (sc.t < 0.05) C.bx = 0; hx -= C.bx;
    // everything that stands on the floor, back to front
    const items = [], eyes = [];
    C.posts.forEach((q) => items.push({ y: q.y + 12.6, f: () => post(b, q, OFF, lit && !(warn && hash(q.x + q.y, 4) > 0.4)) }));
    sc.cases.forEach((c, k) => items.push({ y: c.y + 9, f: () => luggage(b, c.x, Y(c.y) + 9, k, c.open || !lit, 30 + k, t, c.open) }));
    sc.pass.forEach((q) => {
      const up = q.wrong && q.state !== 'sit', o = { id: 10 + q.id }; let x = q.x, y = q.y;
      if (!up) { x = q.seat.x; y = q.seat.y - 12; o.sit = 1; o.blink = ((t * 0.31 + q.id * 0.173) % 1) < 0.035; }
      else if (q.state === 'rise') { const k = clamp(1.1 - q.wait, 0, 1); y = q.y - 12 + 12 * k; o.sit = k < 0.4; o.up = k > 0.4; }
      else { o.up = 1; const pv = C.prev[q.id], went = pv && (Math.abs(pv[0] - q.x) + Math.abs(pv[1] - q.y) > 0.01); if (went) q._ph = (q._ph || 0) + dt * 5; if (went) o.walk = q._ph; o.reach = q.holding; if (q.stun > 0) x += Math.round(Math.sin(t * 22) * 1.5); }
      C.prev[q.id] = [q.x, q.y];
      items.push({ y: up ? y : q.seat.y - 12.5, f: () => { const ey = person(b, x, Y(y), CAST[q.cast], o); if (up || (end && q.wrong)) eyes.push({ q, x: Math.round(x), y: ey, fy: Y(y) }); } });
    });
    items.push({ y: P.y, f: () => hero(b, hx, Y(hyy), C.dir, C.ph, { moving, flash: sc.state === 'lost' || (playing && P.held > 0 && Math.floor(t * 16) % 2 === 1) }) });
    // the cubicle door: open it swings inwards; bolted it stands across the gap; broken it lies on the tiles
    { const y0 = cub.y0;
      if (cub.broken) items.push({ y: y0 + 9.5, f: () => { b.rect(128, Y(y0 + 22), 22, 4, 'plank', (px) => (px % 7 === 0 ? 1 : 3)); b.rect(136, Y(y0 + 31), 14, 3, 'plank', 2); b.rect(152, Y(y0 + 38), 5, 3, 'plank', 3); } });
      else if (cub.bolted) items.push({ y: y0 + 41, f: () => { const sx = sc.shake > 1 ? Math.round(Math.sin(t * 60)) : 0; b.rect(157 + sx, Y(y0 + 9), 5, 32, 'plank', (px, py) => (py === Y(y0 + 9) ? 5 : (py - OFF) % 8 === 0 ? 2 : 3)); b.rect(158 + sx, Y(y0 + 23), 3, 3, 'gold', 4, 0, 1); if (cub.hp < 70) b.line(158 + sx, Y(y0 + 12), 161 + sx, Y(y0 + 21), 'ink', 0); if (cub.hp < 40) b.line(160 + sx, Y(y0 + 27), 157 + sx, Y(y0 + 38), 'ink', 0); } });
      else items.push({ y: y0 + 9.5, f: () => { b.rect(136, Y(y0 + 9), 23, 3, 'plank', (px, py) => (py === Y(y0 + 9) ? 5 : 3)); b.rect(136, Y(y0 + 12), 23, 1, 'plank', 1); } }); }
    items.sort((a, c) => a.y - c.y).forEach((q) => q.f());
    // the door at the front: a red lamp while it is locked, green once you hold the key; it stands open when you are through
    b.rect(178, Y(86), 5, 1, 'ink', 1); b.rect(179, Y(87), 3, 2, sc.hasKey ? 'sp3' : 'red', 4, 0, 1);
    if (sc.state === 'won') { b.rect(168, Y(90), 24, 22, 'deep', 0, 0, 1); b.rect(168, Y(90), 3, 22, 'plank', 2, 0, 3); }
    sc.rings.forEach((r) => ring(b, r.x, Y(r.y) - 2, 8 + r.r * r.a / 0.6, 'white', r.a < 0.3 ? 4 : 2, 4));
    // their eyes: pale when they are near, red when they are very near; a lamp passing shows them all
    eyes.forEach((e) => { const d = Math.hypot(e.q.x - P.x, e.q.y - P.y), show = end ? e.q.wrong : dark && (d <= 130 || strobe); if (!show) return; const red = end || d < 60; b.rect(e.x - 3, e.y, 2, 2, red ? 'red' : 'white', red ? 4 : 5, 0, 1); b.rect(e.x + 2, e.y, 2, 2, red ? 'red' : 'white', red ? 4 : 5, 0, 1); if (end) ring(b, e.x, e.fy - 13, 17, 'red', 4, 0); });
    // in the dark you see a few steps around you and no further
    if (dark) { const vx = Math.round(hx), vy = Math.round(Y(hyy)) - 8, L = b.L; for (let y = Math.max(0, vy - 45); y <= Math.min(H - 1, vy + 45); y++) for (let x = Math.max(0, vx - 45); x <= Math.min(W - 1, vx + 45); x++) { const d2 = (x - vx) * (x - vx) + (y - vy) * (y - vy); if (d2 < 2025) L[y * W + x] = d2 < 729 ? 3 : d2 < 1369 ? 2 : 1; } }
    // light in clean steps
    const R8 = b.R, S8 = b.S, EM = b.EM, ID = b.ID, L = b.L, inr = C.inr, Lv = C.Lv, bR = base.R, bS = base.S, o32 = C.out32;
    const dim = sc.state === 'ready' ? 2 : end ? Math.min(2, 1 + Math.floor(sc.endT * 4)) : 0, g = strobe ? 2 : flicker ? 1 : 0, cold = dark && !strobe ? COLD32 : COL32, outAdd = dark ? (strobe ? 1 : -1) : 0;
    for (let i = 0, n = W * H; i < n; i++) {
      let r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
      const em = EM[i]; let sh, lut = COL32;
      if (em === 1) sh = S8[i];
      else if (!inr[i]) { sh = em === 2 ? 0 : S8[i] + (lit ? Lv[i] : outAdd) - dim; lut = cold; }
      else if (lit) sh = em === 2 ? 0 : (em === 3 ? S8[i] : S8[i] + (ID[i] && Lv[i] > 1 ? 1 : Lv[i]) - warn) - dim;
      else {
        let lv = L[i] | 0; if (lv < g) lv = g; lut = cold;
        if (lv === 0) { let s0 = S8[i]; if (ID[i] >= 10 && ID[i] < 30) { r = bR[i]; s0 = bS[i]; } else if (em === 2) s0 = 0; sh = s0 >= 4 ? 2 : s0 >= 3 ? 1 : 0; }
        else sh = em === 2 ? 0 : S8[i] + lv - 2;
      }
      o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
    }
    // the carriage rocks on the rail joints, and shudders when one of them has you or pounds on the door
    let dx = 0, dy = playing && sc.clackT > 0.56 ? 1 : 0;
    if (sc.shake > 0.5) { dx = Math.round(Math.sin(t * 61) * sc.shake * 0.7); dy = Math.round(Math.cos(t * 47) * sc.shake * 0.7); }
    if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = 0; y < H; y++) { const sy = clamp(y - dy, 0, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[sy + clamp(x - dx, 0, W - 1)]; } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C, { dark, hx, hy: Y(hyy), moving });
  }

  // ---------- the interface: plain pixels over the picture ----------
  const HEART = ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'];
  const CASEI = ['000011110000', '000100001000', '111111111111', '111111111111', '110011110011', '111111111111', '111111111111', '111111111111'];
  const KEYI = ['0111000000000', '1101100000000', '1000111111111', '1101100001010', '0111000001010'];
  function icon(ctx, rows, x, y, col, k = 2) { const cells = []; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') cells.push([x + i * k, y + j * k]); }); ctx.fillStyle = '#04030a'; cells.forEach(([a, c]) => ctx.fillRect(a - 1, c - 1, k + 2, k + 2)); ctx.fillStyle = col; cells.forEach(([a, c]) => ctx.fillRect(a, c, k, k)); }
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function bar(ctx, x, y, w, k, col) { fill(ctx, '#04030a', x - 1, y - 1, w + 2, 6); fill(ctx, '#262038', x, y, w, 4); fill(ctx, col, x, y, Math.round(w * clamp(k, 0, 1)), 4); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) {      // one or two short lines on a dark plate, the last on row y
    const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 18 * (rows.length - 1) - 5, w + 14, 18 * rows.length + 6);
    rows.forEach((q, k) => text(ctx, q[0], 180, y - 18 * (rows.length - 1 - k), 2, q[1], null));
  }
  function ui(sc, ctx, C, st) {
    const H = sc.H, OFF = C.OFF, t = sc.t, P = sc.p, cfg = sc.cfg, playing = sc.state === 'playing', touch = sc.touch;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4';
    // work in progress, shown where it happens
    if (sc.searching) bar(ctx, sc.searching.x - 11, OFF + sc.searching.y - 16, 22, sc.searching.prog / cfg.SEARCH, GOLD);
    if (sc.unlock > 0 && playing) bar(ctx, 166, OFF + 80, 28, sc.unlock / cfg.UNLOCK, '#aee6a0');
    if (sc.cub.hp < 100 && !sc.cub.broken) bar(ctx, 100, OFF + sc.cub.y0 - 13, 40, sc.cub.hp / 100, sc.cub.hp > 40 ? GOLD : RED);
    // top: nerve, luggage, key
    const beat = sc.fear > 0 || sc.nerve < 40 ? (sc.beatT > 0.6 ? 1 : 0) : 0;
    icon(ctx, HEART, 8, 3 - beat, sc.nerve > 35 ? '#ec5550' : RED);
    fill(ctx, '#04030a', 31, 4, 84, 12); for (let k = 0; k < 10; k++) fill(ctx, sc.nerve > k * 10 ? (sc.nerve > 35 ? PALE : RED) : '#262038', 33 + k * 8, 6, 7, 8);
    icon(ctx, CASEI, 138, 2, '#c0703e'); text(ctx, `${sc.searched}/${cfg.CASES}`, 170, 3, 2, PALE, '#04030a', 'left');
    icon(ctx, KEYI, 322, 5, sc.hasKey ? GOLD : '#3a3250');
    // the countdown, written in the sky over the line ahead
    const secs = Math.ceil(sc.left);
    if (playing || sc.state === 'ready') { if (sc.dark) text(ctx, `LIGHT IN ${secs}`, 180, C.D0 + 3, 2, '#e6e6f0'); else text(ctx, `TUNNEL IN ${secs}`, 180, C.D0 + 3, 2, secs <= 4 ? RED : PALE); }
    // the thumb stick: inside the inner ring you walk silently, outside it you run
    if (sc.stick && playing && !window.Studio.fixed) { const s = sc.stick, k = sc.knob || s; ctx.globalAlpha = 0.5; dots(ctx, s.x, s.y, 40, 36, 2, '#ffffff'); ctx.globalAlpha = 0.3; dots(ctx, s.x, s.y, 24, 20, 2, '#ffffff'); ctx.globalAlpha = P.run ? 0.75 : 0.45; for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(20.25 - j * j)); fill(ctx, P.run ? RED : '#ffffff', k.x - w, k.y + j, w * 2 + 1, 1); } ctx.globalAlpha = 1; if (st.moving) text(ctx, P.run ? 'RUNNING: HEARD' : 'SILENT', clamp(s.x, 90, 270), s.y - 62, 2, P.run ? RED : '#a2ecf8'); }
    if (playing) {
      // hints: only what applies right now
      const hy = OFF + 62, T = sc.tunnels, D = sc.dark;
      if (sc.msg && sc.msg.str) lines(ctx, [[sc.msg.str, sc.msg.col]], hy);
      else if (T === 0 && sc.left > 5 && sc.searched === 0) lines(ctx, [['FIND THE KEY IN THE LUGGAGE', GOLD], [touch ? 'DRAG. STAND STILL BY A CASE' : 'ARROW KEYS. STAND BY A CASE', PALE]], hy);
      else if (T === 0 && !D && sc.left <= 5) lines(ctx, [['A TUNNEL IS COMING', RED]], hy);
      else if (D && T === 1) lines(ctx, [['THEY GO WHERE THEY SAW YOU', RED], [touch ? 'A LIGHT PUSH WALKS SILENTLY' : 'HOLD SHIFT TO WALK SILENTLY', PALE]], hy);
      else if (!D && T >= 1 && sc.lightT < 4) lines(ctx, [[sc.movedN === 0 ? 'ALL BACK IN THE SAME SEATS' : sc.movedN === 1 ? 'ONE OF THEM CHANGED SEATS' : `${sc.movedN} OF THEM CHANGED SEATS`, GOLD]], hy);
      else if (D && sc.cub.bolted) lines(ctx, [['BOLTED IN. IT WILL NOT HOLD', GOLD]], hy);
      else if (sc.tooDark && T > 1) lines(ctx, [['TOO DARK TO SEARCH', PALE]], hy);
      else if (D && T === 2) lines(ctx, [['TWO OF THEM THIS TIME', RED], [touch ? 'THEY HEAR YOU RUN. GO SOFTLY' : 'THEY HEAR YOU RUN. USE SHIFT', PALE]], hy);
      else if (D && T === 3 && sc.darkT < 4) lines(ctx, [['AISLE BLOCKED? USE THE SEATS', PALE]], hy);
    } else if (sc.state === 'ready') {
      const y = Math.round(H * 0.16);
      text(ctx, 'THE NIGHT', 180, y, 3, PALE); text(ctx, 'TRAIN', 180, y + 28, 7, GOLD, '#480c1c');
      text(ctx, 'CHAPTER ONE', 180, y + 88, 2, DIMC);
      panel(ctx, 8, y + 116, 344, 126);
      text(ctx, 'SHE NEVER GOT OFF THIS TRAIN', 180, y + 126, 2, '#ec5550', null);
      ['FIND THE KEY IN THE LUGGAGE.', 'UNLOCK THE DOOR UP FRONT.', 'IN THE TUNNELS, SOME GET UP', 'AND GO WHERE THEY SAW YOU.'].forEach((s, k) => text(ctx, s, 180, y + 152 + k * 20, 2, PALE, null));
      panel(ctx, 56, y + 256, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 264, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
    } else if (sc.endT > 0.5) {
      const won = sc.state === 'won', y = OFF + 84;
      panel(ctx, 14, y - 14, 332, 142);
      text(ctx, won ? 'THROUGH THE DOOR' : 'THEY HAVE YOU', 180, y, 3, won ? '#aee6a0' : RED, null);
      text(ctx, won ? 'THE NEXT CARRIAGE IS DARKER' : 'YOU NEVER LEFT THE TRAIN', 180, y + 32, 2, '#ffffff', null);
      text(ctx, `TUNNELS ${sc.tunnels}   TIME ${Math.round(sc.t)}`, 180, y + 58, 2, PALE, null);
      text(ctx, 'IN RED: NEVER PASSENGERS', 180, y + 80, 2, RED, null);
      if (sc.endT > 1.2) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 106, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.NTPixel = { frame, cache: () => cache };
})();
