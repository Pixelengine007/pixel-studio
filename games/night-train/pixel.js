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
    wine: ['#14040a', '#280812', '#44101c', '#641826', '#882232', '#ac3842'],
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


  // ---------- The Night Train: one carriage seen from close above, lamp pools inside, the night rushing past outside ----------
  // The rules (game.js) measure the carriage in their own units; here it is drawn two and a half times that size, pixel for pixel,
  // and the screen is a window that follows you through it. Nothing is enlarged: every pixel on screen is one drawn pixel.
  const TAU = Math.PI * 2, W = 360, WL = 58, WR = 302, CX0 = 64, CX1 = 296, YT = 112, ROW0 = 158, PITCH = 50, NB = 8;      // the same carriage as in game.js
  const Z = 2.5, LX0 = 30, LY0 = 56, W2 = 750, H2 = 1450;      // the part of the rules' world that is drawn, and its size in pixels
  const u = (l) => Math.round(l * Z), wx = (lx) => Math.round((lx - LX0) * Z), wy = (ly) => Math.round((ly - LY0) * Z);
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  let cache = null;
  function ring(b, x, y, r, ramp, sh, gap, t0 = 0) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (gap && ((i + t0) % gap) >= gap / 2) continue; const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  // the ground beside the train (or the tunnel wall), smeared by speed; column 0 is next to the carriage
  function streakTile(tunnel, seed) {
    const TW = 70, TH = 512, tl = Buf(TW, TH);
    for (let x = 0; x < TW; x++) {
      const c = fbm(x * 0.35, seed), c2 = fbm(x * 0.9, seed + 7);
      for (let y = 0; y < TH; y++) {
        const dash = hash(x * 7 + Math.floor((y + x * 13) / 46) * 3, seed + 2), rib = y % 256;
        if (tunnel) tl.put(x, y, x < 8 ? 'ink' : 'stone', x < 8 ? 1 : rib < 14 ? 4 : rib < 18 ? 1 : c > 0.56 ? 3 : c < 0.42 ? 1 : 2);
        else if (x < 22) tl.put(x, y, 'rock', dash > 0.92 ? 2 : dash < 0.3 || c2 < 0.45 ? 0 : 1);
        else if (x < 25) tl.put(x, y, 'meadow', 0);
        else tl.put(x, y, 'meadow', dash > 0.94 ? 3 : c > 0.58 ? 2 : c < 0.4 ? 0 : 1);
      }
    }
    if (!tunnel) for (let k = 0; k < 5; k++) { const x = 40 + hash(k, seed + 20) * 24, y = k * 102 + hash(k, seed + 21) * 50, r = 7 + hash(k, seed + 22) * 5; [0, -TH, TH].forEach((d) => { tl.ell(x, y + d, r, r * 3.4, 'leaf', 2); tl.ell(x + 2, y + d - 5, r * 0.5, r * 2.3, 'leaf', 3); }); }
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


  // ---------- everything in the carriage that never moves, drawn once at full size ----------
  function build(H, ctx) {
    const b = Buf(W, H), wb = Buf(W2, H2), inr = new Uint8Array(W2 * H2), Lv = new Int8Array(W2 * H2);
    // the picture of the line along the top: sky, moon and the ground the train runs on (the hills, the train and the tunnels are drawn each frame)
    const D0 = 22, D1 = D0 + 56 + Math.round((H - 640) * 0.27), GY = D1 - 8;
    for (let y = 0; y < D1; y++) for (let x = 0; x < W; x++) {
      if (y < D0 - 1) { b.put(x, y, 'ink', 1, 0, 1); continue; }
      if (y === D0 - 1 || y === D1 - 1) { b.put(x, y, 'ink', 0, 0, 1); continue; }
      if (y >= GY) { b.put(x, y, y === GY ? 'rock' : 'deep', y === GY ? 3 : y === GY + 1 ? 1 : 3, 0, 1); continue; }
      const v = (y - D0) / (GY - D0); b.put(x, y, v < 0.82 ? 'skyA' : 'skyB', v < 0.2 ? 1 : v < 0.4 ? 2 : v < 0.58 ? 3 : v < 0.72 ? 4 : v < 0.82 ? 5 : v < 0.92 ? 0 : 1, 0, 1);
    }
    for (let k = 0; k < 46; k++) { const x = Math.round(hash(k, 61) * 359), y = D0 + 1 + Math.round(hash(k, 62) * (GY - D0) * 0.6); b.put(x, y, 'white', hash(k, 63) > 0.7 ? 5 : hash(k, 63) > 0.35 ? 3 : 2, 0, 1); }
    { const mx = 318, my = D0 + 15; b.ell(mx, my, 14, 14, 'skyB', 0, 0, 1); b.ell(mx, my, 11, 11, 'skyB', 2, 0, 1); b.ell(mx, my, 8, 8, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); b.ell(mx - 3, my - 2, 2, 1.6, 'cream', 3, 0, 1); b.ell(mx + 2, my + 3, 1.6, 1.3, 'cream', 3, 0, 1); }
    const top = { R: b.R.slice(0, D1 * W), S: b.S.slice(0, D1 * W), EM: b.EM.slice(0, D1 * W) };

    const rl = (lx, ly, lw, lh, ramp, sh, id, em) => wb.rect(wx(lx), wy(ly), wx(lx + lw) - wx(lx), wy(ly + lh) - wy(ly), ramp, sh, id, em);
    const flat = (lx, ly, lw, lh, ramp, sh) => rl(lx, ly, lw, lh, ramp, sh, 0, 3);
    // the roofs of the carriage ahead and the carriage behind, and the bellows between
    const roof = (la, lb) => { const xa = wx(WL + 2), xb = wx(WR - 2), ya = wy(la), yb = wy(lb); for (let y = Math.max(0, ya); y < Math.min(H2, yb); y++) for (let x = xa; x < xb; x++) { const rib = (y - ya + 5500) % 55, e = x - xa, f = xb - 1 - x, c = Math.abs(x - 375); let sh = rib < 2 ? 0 : rib < 4 ? 2 : 1; if (y < ya + 4 || y >= yb - 4 || e < 4) sh = 0; else if (f < 4) sh = 5; else if (f < 10) sh = 3; else if (c < 22 && rib >= 4) sh = 2; else if (c >= 30 && c < 33) sh = 0; wb.put(x, y, 'hill', sh, 0, 3); } };
    roof(40, 64); roof(616, 660);
    [[64, 80], [602, 616]].forEach(([a, c]) => { for (let y = wy(a); y < wy(c); y++) wb.rect(wx(152), y, u(56), 1, 'ink', (px) => (px < wx(152) + 4 || px >= wx(208) - 4 ? 0 : y % 6 < 3 ? 2 : 1), 0, 3); });
    // the shell: solid everywhere first, then the floor is laid in it
    for (let y = wy(80); y < wy(602); y++) for (let x = wx(WL); x < wx(WR); x++) inr[y * W2 + x] = 1;
    flat(WL, 80, WR - WL, 522, 'ink', 1);
    const fx0 = wx(CX0), plank = (px, py) => { const c = (px - fx0) % 20, col = Math.floor((px - fx0) / 20), j = (py + col * 83) % 170; if (c === 0 || j === 0) return 1; if (c === 1) return 3; const g = hash(col * 31 + Math.floor((py + col * 40) / 26), 5); return g > 0.8 && c === 4 + (Math.floor(g * 971) % 13) ? 1 : (j === 3 || j === 166) && (c === 5 || c === 15) ? 0 : hash(col * 7 + Math.floor((py + col * 83) / 170) * 13, 9) > 0.74 ? 3 : 2; };      // some boards are a little paler than their neighbours
    rl(CX0, 125, CX1 - CX0, 471, 'plank', plank); rl(157, 112, 46, 13, 'plank', plank);
    { const x0 = wx(164), x1 = wx(196), ya = wy(112), yb = wy(596);      // the runner down the aisle
      wb.rect(x0, ya, x1 - x0, yb - ya, 'wine', (px, py) => { const e = Math.min(px - x0, x1 - 1 - px), dx = Math.abs(px - 375), dy = Math.abs(((py + 40) % 125) - 62), m = dx + dy; return e < 2 ? 0 : e === 9 || e === 10 ? 2 : e < 8 ? (Math.abs(((py + 4) % 14) - 7) + Math.abs(e - 5) < 3 ? 2 : 1) : (m < 21 && m >= 16) || m < 7 || (m < 13 && m >= 11) ? 2 : 1; });      // a border of small diamonds, medallions down the middle
      wb.rect(x0 + 4, ya, 1, yb - ya, 'gold', 0); wb.rect(x1 - 5, ya, 1, yb - ya, 'gold', 0); }
    flat(WL, 80, 6, 522, 'ink', 2); flat(CX1, 80, 6, 522, 'ink', 2);
    { const e = (x, y, w, h) => wb.rect(x, y, w, h, 'ink', 3, 0, 3);
      e(wx(CX0) - 2, wy(125), 2, wy(596) - wy(125)); e(wx(CX1), wy(125), 2, wy(596) - wy(125)); e(wx(WL), wy(80), wx(WR) - wx(WL), 2);
      e(wx(CX0), wy(125) - 2, wx(157) - wx(CX0), 2); e(wx(203), wy(125) - 2, wx(CX1) - wx(203), 2); e(wx(157) - 2, wy(86) - 2, 2, wy(125) - wy(86) + 2); e(wx(203), wy(86) - 2, 2, wy(125) - wy(86) + 2); e(wx(157), wy(86) - 2, wx(203) - wx(157), 2); }
    [[CX0, 157], [203, CX1]].forEach(([la, lb]) => { const xs = wx(la) + (la === 203 ? 2 : 0), x1 = wx(lb) - (lb === 157 ? 2 : 0), y0 = wy(80) + 2, y1 = wy(125) - 2; wb.rect(xs, y0, x1 - xs, y1 - y0, 'wood', (px, py) => { const e = Math.min(px - xs, x1 - 1 - px, py - y0, y1 - 1 - py); return e < 3 ? 2 : e === 5 ? 0 : (px - xs) % 24 === 0 ? 0 : 1; }, 0, 3); });      // the tops of the cupboards either side of the door
    flat(WL, 596, WR - WL, 6, 'ink', 2); wb.rect(wx(CX0), wy(596), wx(CX1) - wx(CX0), 2, 'ink', 3, 0, 3); rl(162, 597, 36, 4, 'plank', (px) => (px % 20 === 0 ? 1 : 3));
    // the panelled end walls, facing us: the door at the end of its little corridor, and the wall behind the first seats
    const wall = (lx, ly, lw) => { const x0 = wx(lx), y0 = wy(ly), w = wx(lx + lw) - x0; wb.rect(x0, y0, w, 65, 'wood', (px, py) => { const r = py - y0, c = (px - x0) % 30; return r < 2 ? 1 : r === 40 || r === 41 ? 4 : r === 42 ? 1 : r < 40 ? (c < 2 ? 2 : r < 7 || r > 34 || c < 5 || c > 26 ? 3 : r === 7 || c === 5 ? 1 : r === 34 || c === 26 ? 4 : 2) : (px - x0) % 15 === 0 || r > 62 ? 1 : 2; }); };
    wall(CX0, 125, 157 - CX0); wall(203, 125, CX1 - 203); wall(157, 86, 46);
    { const x0 = wx(168), y0 = wy(88), h = wy(112) - y0;      // the door
      wb.rect(x0 - 5, y0, 70, h, 'wood', 1); wb.rect(x0, y0 + 5, 60, h - 5, 'plank', (px) => (px < x0 + 4 ? 2 : px > x0 + 54 ? 4 : 3));
      wb.rect(x0 + 8, y0 + 36, 44, 18, 'plank', (px, py) => (py === y0 + 36 || px === x0 + 8 ? 1 : py === y0 + 53 || px === x0 + 51 ? 4 : 2));
      wb.ell(x0 + 30, y0 + 20, 12, 12, 'gold', (px, py, nx, ny) => (nx - ny > 0.5 ? 3 : 2)); wb.ell(x0 + 30, y0 + 20, 9, 9, 'deep', 1); wb.rect(x0 + 32, y0 + 14, 4, 2, 'water', 4); wb.rect(x0 + 35, y0 + 16, 2, 2, 'water', 3);
      wb.rect(x0 + 50, y0 + 27, 5, 8, 'gold', (px, py) => (py < y0 + 29 ? 5 : 3)); }
    { const yF = wy(125);      // on the wall behind the first seats: a timetable, a coat on its hook, the clock, the fire bucket
      wb.rect(185, yF + 7, 50, 31, 'gold', 1); wb.rect(187, yF + 9, 46, 27, 'cream', 3); wb.rect(191, yF + 12, 38, 2, 'cream', 1); for (let k = 0; k < 5; k++) { wb.rect(191, yF + 17 + k * 4, 14, 1, 'cream', 1); wb.rect(209, yF + 17 + k * 4, k === 4 ? 9 : 20, 1, 'cream', 2); }
      wb.rect(110, yF + 5, 4, 4, 'gold', 4); wb.poly([[104, yF + 9], [120, yF + 9], [125, yF + 46], [99, yF + 46]], 'ink', (px) => (px > 115 ? 3 : 2)); wb.rect(111, yF + 9, 1, 37, 'ink', 1); wb.rect(104, yF + 9, 16, 3, 'ink', 4);
      wb.ell(550, yF + 21, 16, 16, 'gold', (px, py, nx, ny) => (nx - ny > 0.4 ? 3 : 2)); wb.ell(550, yF + 21, 13, 13, 'cream', 4); [[0, -11], [10, 0], [0, 10], [-11, 0]].forEach(([a, c]) => wb.rect(549 + a, yF + 20 + c, 2, 2, 'ink', 1)); wb.rect(549, yF + 12, 2, 10, 'ink', 0); wb.rect(549, yF + 20, 8, 2, 'ink', 0);
      wb.rect(634, yF + 27, 16, 2, 'ink', 3); wb.rect(633, yF + 28, 2, 8, 'ink', 3); wb.rect(649, yF + 28, 2, 8, 'ink', 3); wb.rect(630, yF + 35, 22, 21, 'red', (px) => (px < 634 ? 2 : px > 646 ? 4 : 3)); wb.rect(629, yF + 34, 24, 3, 'red', 5); wb.rect(634, yF + 43, 14, 3, 'cream', 4); }
    // benches: a back against each partition, two seats on it; the last bay on the left is the cubicle
    const posts = [], lamps = [];
    for (let i = 0; i <= NB; i++) for (let s = 0; s < 2; s++) {
      const y0 = ROW0 + i * PITCH, bench = i < NB && !(i === NB - 1 && s === 0), cubWall = s === 0 && i >= NB - 1, plx = cubWall ? 157 : s ? 200 : 156;
      posts.push({ lx: plx, y: y0, body: !cubWall, n: i < NB ? i + 1 : 0 });
      lamps.push([wx(plx) + 6, wy(y0) - 41]);
      if (cubWall) continue;
      const x0 = wx(s ? 200 : 66), w = u(94), yT = wy(y0 - 7);
      wb.rect(x0, yT, w, 8, 'wood', (px, py) => (py < yT + 2 ? 4 : py === yT + 7 ? 2 : 3));
      if (!bench) { wb.rect(x0, yT + 8, w, 5, 'wood', 1); continue; }
      wb.rect(x0, yT + 8, w, 18, 'velvet', (px, py) => { const r = py - yT - 8, c = (px - x0 + 11) % 22; return r < 3 ? 3 : r === 3 ? 1 : (r === 10 || r === 11) && c < 2 ? 0 : r === 12 && c < 2 ? 3 : r > 4 && Math.abs(Math.abs(c - 11) - Math.abs(r - 11) * 1.3) < 0.8 ? 1 : 2; });      // buttoned and quilted
      const cw = Math.floor((w - 12) / 2);
      for (let k = 0; k < 2; k++) { const cx = x0 + 5 + k * (cw + 2); wb.rect(cx, yT + 26, cw, 17, 'velvet', (px, py) => { const r = py - yT - 26, e = Math.min(px - cx, cx + cw - 1 - px); return r < 2 ? 4 : e < 1 || r > 14 ? 2 : 3; }); wb.rect(cx, yT + 43, cw, 5, 'velvet', (px, py) => (py === yT + 43 ? 2 : 1)); }
      [x0, x0 + w - 5].forEach((ex) => wb.rect(ex, yT + 8, 5, 42, 'wood', (px) => (px === ex ? 1 : px === ex + 4 ? 3 : 2)));
      wb.rect(x0, yT + 48, w, 2, 'wood', 1); wb.rect(x0, yT + 50, w, 3, 'plank', 1);
    }
    { const prop = (i, s, k, fn) => { const x0 = wx(s ? 200 : 66), cw = Math.floor((u(94) - 12) / 2); fn(x0 + 5 + k * (cw + 2) + Math.floor(cw / 2), wy(ROW0 + i * PITCH - 7) + 34); };      // things left lying on the seats
      prop(1, 0, 1, (x, y) => { wb.rect(x + 16, y - 6, 24, 13, 'cream', (px, py) => (py === y - 6 ? 4 : (py - y) % 3 === 0 && px > x + 18 && px < x + 37 ? 1 : 3), 40); wb.rect(x + 27, y - 6, 1, 13, 'cream', 2, 40); wb.outline(40, false); });
      prop(3, 1, 0, (x, y) => { wb.rect(x - 36, y - 5, 16, 11, 'red', (px, py) => (py === y - 5 ? 4 : 3), 41); wb.rect(x - 36, y + 4, 16, 2, 'cream', 4, 41); wb.rect(x - 32, y - 2, 8, 1, 'gold', 4, 41); wb.outline(41, false); });
      prop(4, 0, 0, (x, y) => { wb.rect(x + 18, y - 6, 28, 13, 'sp1', (px, py) => ((py - y + 6) % 4 === 3 ? 1 : px > x + 38 ? 3 : 2), 42); wb.outline(42, false); });
      prop(6, 1, 1, (x, y) => { wb.ell(x - 28, y - 2, 9, 5.5, 'ink', (px, py, nx, ny) => (ny < -0.2 ? 3 : 2), 43); wb.rect(x - 40, y + 1, 24, 3, 'ink', 3, 43); wb.rect(x - 36, y - 1, 16, 2, 'tent', 3, 43); wb.outline(43, false); }); }
    // windows in the side walls, with a curtain bunched at each end
    for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) {
      const y0 = ROW0 + i * PITCH, wc = i === NB - 1 && s === 0, x = s ? wx(CX1) + 3 : wx(WL) + 3, ya = wy(y0 + 12), yb = wy(y0 + 38);
      wb.rect(x, ya, 9, yb - ya, wc ? 'white' : 'water', (px, py) => (py - ya < 3 || yb - py <= 3 || Math.abs(py - (ya + yb) / 2) < 1.5 ? 5 : wc ? 2 : px === x ? 4 : 3), 0, 3);
      if (!wc) [ya - 2, yb - 16].forEach((cy) => { const cx = s ? wx(CX1) - 9 : wx(CX0); wb.rect(cx, cy, 9, 18, 'red', (px, py) => (py === cy + 8 ? 1 : (px - cx) % 3 === 0 ? 2 : 3)); wb.rect(cx, cy + 8, 9, 2, 'gold', 2); });
    }
    // the cubicle: tiled, with a basin, a mirror and a bolt on the door
    { const y0 = ROW0 + (NB - 1) * PITCH, xa = wx(CX0), xw = wx(157), xe = wx(162), yN = wy(y0 - 7), yS = wy(y0 + 43);
      wb.rect(xa, yN, xe - xa, 10, 'ink', 2, 0, 3); wb.rect(xa, yN, xe - xa, 2, 'ink', 3, 0, 3);
      wb.rect(xa, yN + 10, xw - xa, 28, 'white', (px, py) => { const r = py - yN - 10, c = (px - xa) % 20; return r < 2 ? 1 : c === 0 || r === 14 ? 1 : c === 1 || r === 15 ? 3 : 2; });
      wb.rect(xa, yN + 38, xw - xa, yS - yN - 38, 'rock', (px, py) => { const c = (px - xa) % 22, r = (py - yN - 38) % 22; return c === 0 || r === 0 ? 1 : c === 1 || r === 1 ? 3 : 2; });
      wb.rect(xw, yN + 10, xe - xw, wy(y0 + 9) - yN - 10, 'ink', 2, 0, 3); wb.rect(xw, wy(y0 + 41), xe - xw, yS - wy(y0 + 41), 'ink', 2, 0, 3); wb.rect(xw, wy(y0 + 9), xe - xw, wy(y0 + 41) - wy(y0 + 9), 'wood', 2);
      wb.rect(xa, yS, xe - xa, wy(y0 + 48) - yS, 'ink', 2, 0, 3); wb.rect(xa, yS, xe - xa, 2, 'ink', 3, 0, 3);
      wb.rect(222, yN + 12, 30, 17, 'gold', 1); wb.rect(224, yN + 14, 26, 13, 'water', (px, py) => { const d = px - 224 - (py - yN - 14); return d > 7 && d < 12 ? 5 : 4; });
      wb.rect(214, yN + 34, 46, 11, 'white', (px, py) => (py < yN + 36 ? 5 : py > yN + 42 ? 2 : 3), 5); wb.ell(237, yN + 38, 14, 2.6, 'water', 2, 5); wb.rect(229, yN + 31, 3, 4, 'gold', 4, 5); wb.rect(242, yN + 31, 3, 4, 'gold', 4, 5);
      wb.rect(103, yN + 30, 35, 15, 'white', (px, py) => (py < yN + 32 ? 5 : px > 131 ? 4 : 3), 6); wb.ell(120.5, yN + 60, 15, 14, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.2 ? 5 : nx * 0.5 - ny * 0.7 > -0.5 ? 4 : 3), 6); wb.ell(120.5, yN + 60, 9, 8, 'water', (px, py, nx, ny) => (ny < -0.3 ? 1 : 2), 6);
      wb.outline(5, false); wb.outline(6, false); }
    // the far end: crates and a mail sack on one side, the stove on the other
    { [[68, 574], [98, 574], [128, 572], [84, 592], [114, 592]].forEach(([lx, ly], k) => { const x = wx(lx), y = wy(ly), id = 7 + k; wb.rect(x, y - 45, 70, 45, 'plank', (px, py) => { const r = (py - y + 45) % 15; return r === 14 ? 1 : r === 0 ? 3 : px > x + 56 ? 3 : 2; }, id); wb.rect(x, y - 45, 70, 2, 'plank', 4, id); [x + 6, x + 59].forEach((bx) => { wb.rect(bx, y - 45, 6, 45, 'plank', (px) => (px === bx ? 3 : 1), id); wb.rect(bx + 2, y - 40, 2, 2, 'ink', 1, id); wb.rect(bx + 2, y - 8, 2, 2, 'ink', 1, id); }); wb.outline(id, false); });
      { const x = wx(140), y = wy(585); wb.ell(x, y, 24, 20, 'rope', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.7; return l > 0.35 ? 4 : l > -0.3 ? 3 : 2; }, 13); wb.rect(x - 5, y - 26, 10, 8, 'rope', 2, 13); wb.rect(x - 7, y - 20, 14, 2, 'dirt', 2, 13); wb.outline(13, false); }
      { const x = wx(237), y = wy(568), yb = wy(593); wb.rect(x + 20, wy(556), 12, y - wy(556), 'ink', (px) => (px > x + 28 ? 4 : px < x + 23 ? 2 : 3), 14); wb.rect(x, y, 55, yb - y, 'ink', (px) => (px < x + 8 ? 2 : px > x + 44 ? 4 : 3), 14); wb.rect(x - 5, y - 5, 65, 7, 'ink', (px, py) => (py < y - 3 ? 5 : 4), 14); wb.rect(x + 12, y + 20, 31, 28, 'ink', 1, 14); wb.rect(x + 2, yb, 7, 4, 'ink', 1, 14); wb.rect(x + 46, yb, 7, 4, 'ink', 1, 14); wb.outline(14, false);
        for (let k = 0; k < 4; k++) wb.rect(x + 16, y + 24 + k * 6, 23, 3, 'fire', k === 1 ? 5 : k === 3 ? 3 : 4, 0, 1); }
      { const x = wx(208), y = wy(580), yb = wy(593); wb.rect(x, y, 60, yb - y, 'wood', (px, py) => ((py - y) % 11 === 10 ? 1 : px > x + 48 ? 3 : 2), 15); wb.rect(x, y, 60, 2, 'wood', 4, 15); [4, 17, 31, 45].forEach((dx, k) => wb.ell(x + dx + 6, y - 2 - (k % 2) * 3, 8, 6, 'ink', (px, py, nx, ny) => (ny < -0.2 && nx > 0 ? 3 : 1), 15)); wb.outline(15, false); }
      [[268, 589], [276, 589], [284, 589], [272, 582], [280, 582], [276, 575]].forEach(([lx, ly], k) => { wb.ell(wx(lx), wy(ly), 10, 9, 'plank', (px, py, nx, ny) => { const d = nx * nx + ny * ny; return d < 0.12 ? 4 : d > 0.4 && d < 0.55 ? 2 : 3; }, 16 + k); wb.outline(16 + k, false); }); }
    wb.ID.fill(0); wb.box = {};
    // where the lamps reach: three clean rings round every lamp; and the window light lying on the ground outside
    { const n = lamps.length, dxp = wx(180), dyp = wy(96);
      for (let y = wy(80); y < wy(602); y++) for (let x = wx(WL); x < wx(WR); x++) { let m = 0; for (let k = 0; k < n; k++) { const dx = x - lamps[k][0], dy = y - lamps[k][1], d2 = dx * dx + dy * dy; if (d2 < 9604) { const v = d2 < 400 ? 3 : d2 < 2809 ? 2 : 1; if (v > m) m = v; } } const ex = x - dxp, ey = y - dyp, e2 = ex * ex + ey * ey; if (m < 2 && e2 < 1225) m = 2; else if (m < 1 && e2 < 7225) m = 1; Lv[y * W2 + x] = m; }
      for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) { const yc = wy(ROW0 + i * PITCH + 25), wc = i === NB - 1 && s === 0; for (let d = 1; d <= 70; d++) { const hh = 46 - (d > 40 ? (d - 40) * 0.8 : 0), x = s ? wx(WR) - 1 + d : wx(WL) - d; if (x < 0 || x >= W2) continue; for (let y = Math.ceil(yc - hh); y <= yc + hh; y++) Lv[y * W2 + x] = !wc && d < 22 ? 1 : 0; } } }
    // moonlight through the windows on the moon's side: slanted panes of cold light across the seats and the floor
    const moon = new Uint8Array(W2 * H2);
    for (let i = 0; i < NB; i++) { const ya = wy(ROW0 + i * PITCH + 12), yb = wy(ROW0 + i * PITCH + 38), mid = (ya + yb) / 2; for (let dx = 1; dx <= 128; dx++) { const x = wx(CX1) - dx, drop = Math.round(dx * 0.42); for (let y = ya + 3; y < yb - 3; y++) { if (Math.abs(y - mid) < 4) continue; const yy = y + drop; if (yy < H2 && inr[yy * W2 + x]) moon[yy * W2 + x] = 1; } } }
    const vig = new Uint8Array(W * H), motes = [];      // the corners of the picture a step darker; and dust to drift in the light
    for (let y = D1; y < H; y++) for (let x = 0; x < W; x++) { const nx = (x - 180) / 222, ny = (y - (D1 + H) / 2) / ((H - D1) * 0.6); if (nx * nx + ny * ny > 1) vig[y * W + x] = 1; }
    for (let k = 0; k < 120; k++) motes.push([wx(66) + hash(k, 81) * (wx(294) - wx(66)), wy(140) + hash(k, 82) * (wy(585) - wy(140)), hash(k, 83) * 6.28]);
    const img = ctx.createImageData(W, H);
    return { H, D0, D1, GY, top, moon, vig, motes, lamps, farT: rangeTile(31, 26, 9, 'hill', 2, false), nearT: rangeTile(47, 13, 4, 'pine', 1, true), mistT: mistBand(5), cloudT: cloudTile(9), b, wb, inr, Lv, posts, img, out32: new Uint32Array(img.data.buffer), gnd: streakTile(false, 11), tun: streakTile(true, 3), dir: 0, ph: 0, lastT: 0, bx: 0, prev: {}, cx: 0, cy: 0, camOK: false, snap: false, wasOpen: {}, pops: [], dust: [], dustT: 0, hadKey: false };
  }

  // ---------- people ----------
  // Eleven passengers. In the light the false ones look like everybody else; that is the point.
  const CAST = [
    { coat: ['ink', 2], legs: ['ink', 1], skin: 'cream', hair: ['wood', 1], hat: 'bowler', hc: ['ink', 2], moust: 1, vee: 'white', tie: 'red' },
    { coat: ['sp4', 1], long: 1, skin: 'cream', hair: ['straw', 3], hat: 'cloche', hc: ['sp4', 0], necklace: 1 },
    { coat: ['dust', 2], legs: ['dust', 1], skin: 'cream', hair: ['white', 3], hat: 'bald', beard: 1, glasses: 1, vee: 'white', tie: 'tent' },
    { coat: ['ink', 1], long: 1, skin: 'cream', hat: 'wimple', cross: 1 },
    { coat: ['rock', 2], legs: ['rock', 1], skin: 'rope', hair: ['ink', 1], hat: 'peak', hc: ['rock', 2], buttons: 1, belt: 1, epaul: 1 },
    { coat: ['sp1', 1], legs: ['sp1', 0], skin: 'cream', hair: ['straw', 2], hat: 'flat', hc: ['white', 3], small: 1, sailor: 1 },
    { coat: ['ink', 1], long: 1, skin: 'white', hair: ['ink', 0], hat: 'wide', hc: ['ink', 1], veil: 1, necklace: 1 },
    { coat: ['straw', 2], legs: ['dirt', 2], skin: 'cream', hair: ['wood', 2], hat: 'boater', hc: ['straw', 4], bow: 1, vee: 'white' },
    { coat: ['dirt', 3], long: 1, skin: 'rope', hair: ['wood', 1], hat: 'scarf', hc: ['cream', 3], apron: 1 },
    { coat: ['rope', 2], legs: ['dirt', 1], skin: 'cream', hair: ['wood', 1], hat: 'fedora', hc: ['dirt', 3], wide: 1, vee: 'cream', buttons: 1, sash: 'dirt' },
    { coat: ['sp2', 1], long: 1, skin: 'rope', hair: ['wood', 0], hat: 'bob', necklace: 1, sash: 'cream' },
  ];
  const SKIN = (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.7; return l > 0.35 ? 4 : l > -0.45 ? 3 : 2; };
  const SHOE = (y0) => (px, py) => (py === y0 ? 3 : 1);
  const DIG = { 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'] };
  // a soft shadow on the floor under whatever stands there: one shade darker, never on other things standing
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  // ---------- drawing a figure: rounded limbs, a shaped head, a real face ----------
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id);
    }
  }
  const HEADW = [6, 8, 10, 11, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 12, 11, 11, 10, 9, 8, 6, 4];      // half the width of a head, row by row from crown to chin
  function head(b, x, hy, sk, id, dark) { for (let r = 0; r < 23; r++) { const w = HEADW[r], py = hy - 11 + r; for (let px = x - w; px < x + w; px++) { const l = (px - x + 0.5) / 12 * 0.55 - (r - 11) / 11.5 * 0.5; b.put(px, py, sk, (l > 0.3 ? 4 : l > -0.3 ? 3 : 2) - dark - (r > 19 && px < x ? 1 : 0), id); } } }
  // the face: eyes with whites and a lid, brows, a nose, a mouth. fy is the row of the upper lid
  function face(b, x, fy, sk, id, o) {
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, ramp, sh, id), lk = o.lk | 0;
    if (o.up) {      // risen: hollow sockets, sunken cheeks, the mouth hanging open on its teeth
      R(x - 9, fy - 1, 6, 6, 'ink', 0); R(x + 3, fy - 1, 6, 6, 'ink', 0); R(x - 8, fy + 5, 4, 1, sk, 1); R(x + 4, fy + 5, 4, 1, sk, 1); R(x - 1, fy + 4, 2, 2, sk, 1);
      R(x - 4, fy + 7, 8, 5, 'ink', 0); R(x - 3, fy + 7, 6, 1, 'white', 4); R(x - 2, fy + 11, 4, 1, 'white', 3); return;
    }
    if (o.glasses) { [x - 9, x + 2].forEach((gx) => { R(gx, fy - 1, 7, 7, 'gold', 3); R(gx + 1, fy, 5, 5, 'water', 4); R(gx + 2, fy + 1, 2, 1, 'white', 5); R(gx + 1, fy + 4, 5, 1, 'water', 3); }); R(x - 2, fy + 1, 4, 1, 'gold', 3); }
    else if (o.blink) { R(x - 8, fy + 3, 5, 1, 'ink', 1); R(x + 3, fy + 3, 5, 1, 'ink', 1); }
    else [x - 8, x + 3].forEach((ex) => { R(ex, fy + 1, 5, 4, 'white', 4); R(ex + 1 + lk, fy + 1, 3, 4, 'ink', 1); R(ex + 1 + lk, fy + 1, 1, 1, 'white', 5); R(ex, fy, 5, 1, 'ink', 1); });
    if (o.brow) { R(x - 9, fy - 3, 5, 1, o.brow[0], o.brow[1]); R(x + 4, fy - 3, 5, 1, o.brow[0], o.brow[1]); }
    R(x - 1, fy + 5, 2, 2, sk, 2); R(x, fy + 4, 1, 1, sk, 5);
    if (o.blush) { R(x - 10, fy + 6, 2, 1, 'red', 5); R(x + 7, fy + 6, 2, 1, 'red', 5); }
    if (o.moust) { R(x - 5, fy + 7, 10, 2, o.moust[0], o.moust[1]); R(x - 6, fy + 8, 2, 2, o.moust[0], o.moust[1]); R(x + 4, fy + 8, 2, 2, o.moust[0], o.moust[1]); }
    else if (o.beard) R(x - 3, fy + 8, 6, 1, sk, 1);
    else { R(x - 3, fy + 8, 6, 1, 'red', 2); R(x - 2, fy + 9, 4, 1, sk, 2); }
  }
  // (x, y) is the middle of the feet, in screen pixels. Returns the row of the eyes.
  function person(b, x, y, c, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, sit = o.sit ? 1 : 0, sm = c.small ? 7 : 0, wd = c.wide ? 2 : 0, leg = sit ? 7 : 14, cr = c.coat[0], cl = c.coat[1], sk = c.skin;
    const f = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, upL = f < 0 ? 0 : [0, 0, 4, 2][f], upR = f < 0 ? 0 : [4, 2, 0, 0][f], swL = f < 0 ? 0 : [-2, 0, 2, 0][f];      // four frames: contact, passing, contact, passing; the arms swing against the legs
    const hem = y - 4 - leg, top = hem - (sit ? 24 : 27) + sm - (f === 1 || f === 3 ? 2 : 0) - (o.breath ? 1 : 0), hy = top - 10 + (o.nod | 0), lk = o.look | 0;
    const R = (x0, y0, w, h, ramp, sh, em) => b.rect(x0, y0, w, h, ramp, sh, id, em);
    const cs = (px) => cl + (px < x - 7 ? 0 : px > x + 5 ? 2 : 1), dk = Math.max(0, cl - 1), hw = 12 + wd;
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id), tb = hem - top;
    if (c.long) {      // a skirt or a habit: a bell with folds, and the folds swing with the step
      const sway = f < 0 ? 0 : [-1, 0, 1, 0][f];
      for (let r = 0; r < leg + 3; r++) { const w = 12 + Math.round(r * 0.3), py = hem - 3 + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w, fold = Math.sin(u * 7.5 + 0.6 + sway * r * 0.12); b.put(px, py, cr, cl + (u > 0.5 ? 2 : u < -0.62 ? 0 : fold > 0.55 ? 2 : fold < -0.55 ? 0 : 1), id); } }
      [x - 8, x + 2].forEach((sx) => { R(sx, y - 4, 7, 4, 'ink', (px, py) => (py === y - 4 ? 3 : 1)); R(sx + 4, y - 4, 2, 1, 'ink', 5); });
    } else for (let s = 0; s < 2; s++) { const up = (s ? upR : upL) + (sit && o.swing === s ? 2 : 0), lx = s ? x + 5.5 : x - 5.5, fy0 = y - 4 - up; T(lx, hem + 1, lx, fy0 - 1, 4.2, 3.5, c.legs[0], Math.max(0, c.legs[1] - (s ? 0 : 1))); R(Math.round(lx) - 4, fy0, 9, 4, 'ink', (px, py) => (py === fy0 ? 3 : py === fy0 + 3 ? 0 : 1)); R(Math.round(lx) + (s ? 2 : -3), fy0, 2, 1, 'ink', 5); }
    for (let r = 0; r < tb; r++) { const w = r < 1 ? hw - 5 : r < 2 ? hw - 3 : r < 4 ? hw - 1 : hw - (c.long && r > tb * 0.5 && r < tb * 0.8 ? 1 : 0), py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / hw; b.put(px, py, cr, cl + (u > 0.42 ? 2 : u > -0.5 ? 1 : 0) - (r < 2 ? 1 : 0), id); } }
    if (!c.long) { R(x, top + 4, 1, tb - 4, cr, dk); R(x - hw + 3, top + 17, 6, 1, cr, dk); R(x + hw - 9, top + 17, 6, 1, cr, dk); R(x - hw, hem - 1, hw * 2, 1, cr, dk); }      // the closing of the coat, pocket flaps, the hem
    if (c.vee) for (let k = 0; k < 11; k++) { const h2 = k >> 1; if (9 - 2 * h2 > 0) R(x - 4 + h2, top + k, 9 - 2 * h2, 1, c.vee, k < 2 ? 4 : 3); b.put(x - 5 + h2, top + k, cr, cl + 2, id); b.put(x - 6 + h2, top + k, cr, dk, id); b.put(x + 5 - h2, top + k, cr, cl + 2, id); b.put(x + 6 - h2, top + k, cr, dk, id); }      // lapels over a shirt front
    if (c.buttons) for (let k = 0; k < 3; k++) { R(x + (c.vee ? 2 : -1), top + 13 + k * 5 - (c.vee ? 0 : 8), 2, 2, 'gold', 4); }
    if (c.belt) { R(x - hw, top + 17, hw * 2, 2, 'ink', 1); R(x - 2, top + 16, 4, 4, 'gold', 3); }
    if (c.collar) { R(x - 6, top, 12, 2, 'white', 4); R(x - 1, top + 2, 2, 3, 'white', 4); }
    if (c.bow) { R(x - 6, top + 1, 5, 4, 'red', 3); R(x + 1, top + 1, 5, 4, 'red', 3); R(x - 1, top + 2, 2, 2, 'red', 1); }
    if (c.necklace) for (let k = -4; k <= 4; k += 2) R(x + k, top + 3 - Math.abs(k) / 2, 1, 1, 'white', 5);
    if (c.cross) { R(x - 1, top + 6, 2, 9, 'gold', 4); R(x - 3, top + 8, 6, 2, 'gold', 4); }
    if (c.epaul) { R(x - hw, top + 3, 5, 2, 'gold', 3); R(x + hw - 5, top + 3, 5, 2, 'gold', 4); }
    if (c.tie) { R(x - 2, top + 1, 4, 2, c.tie, 2); R(x - 1, top + 3, 2, 8, c.tie, 3); }
    if (c.sailor) { R(x - 8, top, 16, 4, 'white', (px, py) => (py === top + 3 ? 3 : 4)); R(x - 2, top + 4, 4, 5, 'red', 3); }
    if (c.sash) R(x - hw, top + 15, hw * 2, 3, c.sash, (px, py) => (py === top + 15 ? 4 : 3));
    if (c.apron) { R(x - 7, top + 10, 14, tb - 10 + (sit ? 0 : leg - 3), 'cream', (px) => (px > x + 3 ? 4 : 3)); R(x - 7, top + 10, 14, 1, 'cream', 2); }
    if (sit) { b.ell(x, hem - 3, hw + 1, 4.5, c.long ? cr : c.legs[0], (px, py, nx, ny) => (c.long ? cl : c.legs[1]) + (ny < -0.15 ? 2 : 1), id); R(x - hw - 1, hem + 1, hw * 2 + 2, 1, 'ink', 1); }      // the lap, and the edge of the seat under the knees
    { const al = (sit ? 14 : 19) - (sm ? 4 : 0);      // arms: shoulder to elbow to wrist, a cuff, a hand with its thumb
      [[-1, al + swL, 0], [1, al - swL, 1]].forEach(([sd, a, li]) => {
        const sx0 = x + sd * (hw + 1), ex = x + sd * (hw + 3), base = Math.max(0, cl - 1 + li);
        if (o.reach) { T(sx0, top + 4, x + sd * (hw + 2), top + 9, 3.2, 3, cr, base); b.ell(x + sd * (hw - 1), top + 14, 4.4, 4.8, sk, (px, py, nx, ny) => (ny > 0.3 && px % 2 === 0 ? 1 : li ? 4 : 3), id); return; }
        const wxp = sit ? x + sd * (hw - 3) : ex - sd * 0.5, wyp = top + 4 + a - (sit ? 2 : 0);
        T(sx0, top + 4, ex, top + 12, 3.2, 3, cr, base); T(ex, top + 12, wxp, wyp, 2.9, 2.5, cr, base); R(Math.round(wxp) - 3, Math.round(wyp) - 1, 6, 1, cr, dk);
        b.ell(wxp, wyp + 2.5, 2.9, 3, sk, li ? 4 : 3, id); b.put(Math.round(wxp - sd * 3), Math.round(wyp + 2), sk, li ? 3 : 2, id);
      }); }
    // the head, then whatever is worn on it
    const cap = (cyo, rx, ry, r1, ramp, sh, r0) => { for (let py = r0 !== undefined ? hy + r0 : Math.floor(hy + cyo - ry); py <= hy + r1; py++) for (let px = x - 22; px <= x + 22; px++) { const nx = (px - x) / rx, ny = (py - hy - cyo) / ry; if (nx * nx + ny * ny <= 1) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id); } };
    const hl = (s) => (px) => s + (px > x + 3 ? 1 : 0);
    const hr = c.hair, hc = c.hc, hat = c.hat, fy = hat === 'wimple' ? hy + 2 : hy + 1;
    if (hat === 'wimple') { cap(0, 16, 15, 13, 'ink', hl(1)); cap(0, 13, 12.4, 11, 'white', hl(3)); R(x - 8, hy + 10, 17, 6, 'white', (px, py) => (py > hy + 13 ? 3 : 4)); b.ell(x + 0.5, hy + 1.5, 9.6, 9, sk, (px, py, nx, ny) => SKIN(px, py, nx, ny) - (ny < -0.55 ? 1 : 0), id); }
    else {
      head(b, x, hy, sk, id, (c.veil ? 1 : 0) + (o.up ? 1 : 0));
      R(x - 13, hy, 2, 5, sk, 2); R(x + 12, hy, 2, 5, sk, 3);      // ears
      if (hr && hat !== 'bald') cap(0, 12.4, 11.4, -6, hr[0], hl(hr[1]));
    }
    if (hat === 'bald') { R(x - 13, hy - 4, 3, 8, hr[0], hr[1]); R(x + 11, hy - 4, 3, 8, hr[0], hr[1] + 1); R(x + 3, hy - 9, 4, 2, sk, 5); }
    else if (hat === 'bowler') { cap(-9, 12.6, 9.6, -9, hc[0], hl(hc[1])); R(x - 12, hy - 10, 25, 2, 'ink', 0); R(x - 16, hy - 8, 33, 3, hc[0], (px, py) => (py === hy - 8 ? hc[1] + 2 : hc[1] + 1)); R(x + 4, hy - 16, 3, 2, hc[0], hc[1] + 2); }
    else if (hat === 'cloche') { cap(-2, 14, 12.6, -3, hc[0], hl(hc[1] + 1)); R(x - 13, hy - 6, 27, 3, 'gold', 2); R(x + 7, hy - 9, 5, 5, 'red', 3); R(x + 9, hy - 7, 1, 1, 'gold', 5); R(x - 13, hy - 2, 3, 9, hr[0], hr[1]); R(x + 11, hy - 2, 3, 9, hr[0], hr[1] + 1); }
    else if (hat === 'peak') { R(x - 11, hy - 21, 23, 2, hc[0], hc[1] + 2); R(x - 13, hy - 19, 27, 8, hc[0], hl(hc[1] + 1)); R(x - 12, hy - 11, 25, 3, 'ink', 1); R(x - 11, hy - 8, 23, 3, 'ink', (px, py) => (py === hy - 8 ? 4 : 2)); R(x - 2, hy - 18, 5, 5, 'gold', (px, py) => (py < hy - 16 ? 5 : 3)); }
    else if (hat === 'flat') { cap(-8, 14.5, 7.4, -8, hc[0], hl(hc[1])); R(x - 9, hy - 7, 19, 2, hc[0], hc[1] - 1); R(x - 2, hy - 15, 4, 1, hc[0], hc[1] + 2); }
    else if (hat === 'wide') { R(x - 20, hy - 9, 41, 4, hc[0], (px, py) => (py < hy - 7 ? hc[1] + 2 : hc[1])); R(x - 9, hy - 19, 19, 10, hc[0], hl(hc[1] + 1)); R(x - 9, hy - 12, 19, 3, 'tent', 3); R(x - 10, hy + 7, 21, 1, 'ink', 2); }
    else if (hat === 'boater') { R(x - 11, hy - 17, 23, 7, hc[0], hl(hc[1] - 1)); R(x - 11, hy - 13, 23, 3, 'red', 3); R(x - 18, hy - 10, 37, 2, hc[0], hc[1]); R(x - 18, hy - 8, 37, 1, hc[0], hc[1] - 2); }
    else if (hat === 'scarf') { cap(0, 14, 13, -4, hc[0], hl(hc[1])); R(x - 14, hy - 4, 4, 14, hc[0], hc[1] - 1); R(x + 11, hy - 4, 4, 14, hc[0], hc[1]); R(x - 9, hy - 5, 19, 1, hc[0], hc[1] - 1); R(x - 3, hy + 11, 7, 4, hc[0], hc[1]); }
    else if (hat === 'fedora') { R(x - 10, hy - 19, 21, 9, hc[0], hl(hc[1])); R(x - 1, hy - 19, 3, 4, hc[0], hc[1] - 1); R(x - 10, hy - 12, 21, 3, 'ink', 1); R(x - 18, hy - 9, 37, 3, hc[0], (px, py) => (py === hy - 9 ? hc[1] + 1 : hc[1] - 1)); }
    else if (hat === 'bob') { cap(0, 13.6, 12.6, -5, hr[0], hl(hr[1])); R(x - 13, hy - 5, 4, 14, hr[0], hr[1]); R(x + 10, hy - 5, 4, 14, hr[0], hr[1] + 1); R(x - 9, hy - 5, 19, 2, hr[0], hr[1]); R(x + 3, hy - 10, 5, 1, hr[0], hr[1] + 2); }
    if (c.beard) cap(0, 12.4, 11.4, 11, hr[0], hl(hr[1]), 5);
    face(b, x, fy, sk, id, { lk, blink: o.blink, up: o.up, glasses: c.glasses, beard: c.beard, moust: c.moust ? hr : null, blush: (c.long && !c.veil && hat !== 'wimple') || c.small, brow: c.veil || hat === 'peak' || hat === 'fedora' || hat === 'wide' || hat === 'cloche' ? null : hr ? [hr[0], Math.max(0, hr[1] - 1)] : ['ink', 1] });
    b.outline(id, true);
    return fy;
  }
  // you: a cap, a red scarf, a shirt with rolled sleeves and braces. dir 0 towards us, 1 away, 2 left, 3 right
  function hero(b, x, y, dir, ph, o) {
    x = Math.round(x); y = Math.round(y);
    const id = 2, mv = o.moving, f4 = mv ? Math.floor(ph * 2) & 3 : -1, bob = mv ? (f4 & 1 ? 2 : 0) : o.breath ? 1 : 0, side = dir >= 2, f = dir === 2 ? -1 : 1, leg = o.sit ? 7 : 14, hem = y - 4 - leg, top = hem - (o.sit ? 24 : 27) - bob, hy = top - 10, tb = hem - top;
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, ramp, sh, id), T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id);
    const boot = (bx, by, d) => { bx = Math.round(bx); R(bx - 4 + d, by, 9, 4, 'wood', (px, py) => (py === by ? 3 : py === by + 3 ? 0 : 2)); R(bx - 4 + d + (d >= 0 ? 6 : 1), by, 2, 1, 'wood', 4); };
    if (side) {
      const sw = mv ? [6, 0, -6, 0][f4] : 0, lift = mv && (f4 & 1) ? 3 : 0, lean = o.run && mv ? 2 : 0;
      T(x - 1, hem + 1, x - 1 - sw * f, y - 5 - lift, 4, 3.3, 'water', 2); boot(x - 1 - sw * f, y - 4 - lift, f);      // the far leg, a shade darker
      T(x, hem + 1, x + sw * f, y - 5, 4.2, 3.4, 'water', 3); boot(x + sw * f, y - 4, f);
      for (let r = 0; r < tb; r++) { const w = r < 2 ? 5 : 7, py = top + r, ln = Math.round(f * lean * (1 - r / tb)); for (let px = x - w + ln; px < x + w + ln; px++) { const u = (px - x - ln + 0.5) / 7 * f; b.put(px, py, 'belly', u > 0.3 ? 4 : u > -0.5 ? 3 : 2, id); } }
      R(x - 7, hem - 3, 14, 3, 'wood', 1); R(x - 2 + f, top + 4, 2, tb - 7, 'dirt', 2);      // belt, and a brace over the shoulder
      if (o.search) { T(x + f * 2, top + 6, x + f * 13, top + 9 + o.search, 3, 2.6, 'belly', 2); b.ell(x + f * 15, top + 10 + o.search, 3, 3, 'cream', 4, id); }
      else { const as = -sw * f * 0.9; T(x, top + 5, x + as * 0.4, top + 13, 3.1, 2.8, 'belly', 2); T(x + as * 0.4, top + 13, x + as, top + 21, 2.6, 2.3, 'cream', 2); b.ell(x + as, top + 23, 2.8, 2.8, 'cream', 3, id); }
      R(x - 7, top, 14, 5, 'red', (px, py) => (py > top + 3 ? 2 : 3)); T(x - f * 6, top + 3, x - f * (12 + (mv ? 5 : 0)), top + 13 - (mv ? 4 : 0) + (f4 < 0 ? 3 : [0, 2, 3, 1][f4]), 2.8, 2.2, 'red', 1);      // the scarf, and its tail streaming behind
    } else {
      for (let s = 0; s < 2; s++) { const up = f4 < 0 ? 0 : (s ? [4, 2, 0, 0] : [0, 0, 4, 2])[f4], lx = s ? x + 5.5 : x - 5.5; T(lx, hem + 1, lx, y - 5 - up, 4.2, 3.5, 'water', 2 + s); boot(lx, y - 4 - up, s ? 1 : -1); }
      for (let r = 0; r < tb; r++) { const w = r < 1 ? 7 : r < 2 ? 9 : r < 4 ? 11 : 12, py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / 12; b.put(px, py, 'belly', (u > 0.42 ? 4 : u > -0.5 ? 3 : 2) - (r < 2 ? 1 : 0), id); } }
      R(x - 12, hem - 3, 24, 3, 'wood', 1); R(x - 2, hem - 3, 4, 3, 'gold', 3);
      if (dir === 0) { R(x - 8, top + 4, 2, tb - 7, 'dirt', 2); R(x + 6, top + 4, 2, tb - 7, 'dirt', 2); R(x - 1, top + 6, 1, tb - 10, 'belly', 2); [10, 16].forEach((d) => R(x - 2, top + d, 2, 2, 'white', 5)); }
      else { T(x - 8, top + 3, x + 6, hem - 4, 1, 1, 'dirt', 1); T(x + 7, top + 3, x - 7, hem - 4, 1, 1, 'dirt', 1); }
      if (o.sit) { b.ell(x, hem - 3, 13, 4.5, 'water', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); R(x - 13, hem + 1, 26, 1, 'ink', 1); }
      const a0 = f4 < 0 ? 0 : [3, 1, 0, 1][f4], a1 = f4 < 0 ? 0 : [0, 1, 3, 1][f4], tw = f4 < 0 ? 0 : [0, 1, 0, -1][f4];
      [[-1, a0, 2], [1, a1, 3]].forEach(([sd, a, sh]) => { const wxp = o.sit ? x + sd * 9 : x + sd * 15; T(x + sd * 13, top + 4, x + sd * 15, top + 12, 3.2, 2.9, 'belly', sh - 1); T(x + sd * 15, top + 12, wxp, top + 20 - a, 2.6, 2.3, 'cream', sh - 1); b.ell(wxp, top + 22.5 - a, 2.9, 2.9, 'cream', sh + 1, id); });      // sleeves rolled to the elbow
      R(x - 11, top, 22, 5, 'red', (px, py) => (py > top + 3 ? 2 : 3));
      if (dir === 0) { b.ell(x + 4, top + 5, 3.2, 3, 'red', 4, id); T(x + 4, top + 7, x + 5 + tw, top + 17, 2.6, 2.2, 'red', 1); R(x + 3 + tw, top + 18, 1, 2, 'red', 1); R(x + 6 + tw, top + 18, 1, 2, 'red', 1); }
      else { T(x - 4, top + 4, x - 5 - tw, top + 16, 2.5, 2, 'red', 1); T(x + 3, top + 4, x + 4 + tw, top + 13, 2.5, 2, 'red', 2); }
    }
    head(b, x, hy, 'cream', id, side && f < 0 ? -1 : 0);      // walking left the face is turned from the light: lift it a step so it does not go grey
    const hair = (test) => { for (let r = 0; r < 19; r++) { const w = HEADW[r], py = hy - 11 + r; for (let px = x - w; px < x + w; px++) if (test(px, py)) b.put(px, py, 'wood', (px > x + 3 ? 3 : 2) + ((px - x + 20) % 5 === 0 && py > hy - 6 ? 1 : 0), id); } };
    if (dir === 1) hair(() => true); else if (side) { hair((px, py) => (f > 0 ? px < x - 4 + (py < hy - 3 ? 7 : 0) : px > x + 3 - (py < hy - 3 ? 7 : 0))); R(f > 0 ? x - 5 : x + 2, hy, 3, 5, 'cream', 2); } else { hair((px, py) => py < hy - 4 || ((px < x - 9 || px > x + 8) && py < hy + 2)); R(x - 13, hy, 2, 5, 'cream', 2); R(x + 12, hy, 2, 5, 'cream', 3); }
    for (let py = hy - 16; py <= hy - 7; py++) for (let px = x - 14; px <= x + 13; px++) { const nx = (px - x + 0.5) / 14, ny = (py - hy + 7) / 9.2; if (nx * nx + ny * ny <= 1) b.put(px, py, 'dirt', (px - x) % 9 === 0 ? 3 : px > x + 4 || py < hy - 13 ? 5 : 4, id); }      // the cap, with its seams
    R(x - 13, hy - 7, 26, 1, 'dirt', 2); R(x - 1, hy - 17, 2, 1, 'dirt', 5);
    if (dir === 0) { R(x - 11, hy - 6, 22, 2, 'dirt', 3); R(x - 11, hy - 4, 22, 1, 'cream', 2); face(b, x, hy + 1, 'cream', id, { blink: o.blink, brow: ['wood', 1] }); R(x - 6, hy + 7, 1, 1, 'cream', 2); R(x + 5, hy + 7, 1, 1, 'cream', 2); }
    else if (side) { R(f > 0 ? x + 6 : x - 17, hy - 6, 11, 2, 'dirt', 3); const ex = f > 0 ? x + 4 : x - 8; R(ex, hy + 2, 4, 4, 'white', 4); R(ex + (f > 0 ? 2 : 0), hy + 2, 2, 4, 'ink', 1); R(ex, hy + 1, 4, 1, 'ink', 1); R(ex, hy - 2, 5, 1, 'wood', 1); R(f > 0 ? x + 12 : x - 14, hy + 4, 2, 3, 'cream', 4); R(f > 0 ? x + 7 : x - 10, hy + 9, 3, 1, 'red', 2); }
    b.outline(id, true);
    if (o.flash) { const bx = b.box[id]; if (bx) for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }
  // seven pieces of luggage, each its own shape; (x, y) is the middle of the bottom edge
  function luggage(b, x, y, k, quiet, id, t, open) {
    x = Math.round(x); y = Math.round(y);
    const r = (x0, y0, w, h, ramp, sh, em) => b.rect(x + x0, y + y0, w, h, ramp, sh, id, em), col = (px) => (px < x - 11 ? 2 : px > x + 9 ? 4 : 3), T = k % 7;
    if (open) { r(-15, -43, 30, 15, 'dirt', 2); r(-15, -43, 30, 2, 'dirt', 4); r(-12, -40, 24, 10, 'dirt', 1); }      // the lid thrown back
    if (T === 0) { r(-17, -27, 35, 27, 'wood', (px, py) => ((py - y + 27) % 9 === 8 ? 1 : col(px))); r(-17, -27, 35, 4, 'wood', 5); [-11, 6].forEach((d) => r(d, -27, 5, 27, 'gold', (px) => (px === x + d ? 3 : 2))); r(-3, -19, 7, 8, 'gold', 4); r(0, -16, 2, 3, 'ink', 0); [[-17, -27], [14, -27], [-17, -4], [14, -4]].forEach(([a, c]) => r(a, c, 4, 4, 'gold', 3)); }
    else if (T === 1) { r(-5, -28, 10, 2, 'ink', 3); r(-6, -27, 2, 4, 'ink', 3); r(4, -27, 2, 4, 'ink', 3); r(-17, -23, 35, 23, 'rope', col); r(-17, -23, 35, 2, 'rope', 5); [-12, 8].forEach((d) => { r(d, -23, 4, 23, 'wood', 2); r(d, -14, 4, 4, 'gold', 4); }); r(-4, -12, 9, 7, 'cream', 4); r(-2, -10, 5, 1, 'cream', 1); [[-17, -5], [13, -5]].forEach(([a, c]) => r(a, c, 5, 5, 'dirt', 2)); }
    else if (T === 2) { b.ell(x + 0.5, y - 6, 17.5, 6, 'sp2', 1, id); r(-17, -21, 35, 15, 'sp2', (px) => (px < x - 11 ? 1 : px > x + 9 ? 3 : 2)); b.ell(x + 0.5, y - 21, 17.5, 7, 'sp2', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id); r(-17, -14, 35, 3, 'cream', 4); r(-2, -27, 4, 20, 'cream', 4); r(-8, -30, 6, 4, 'cream', 5); r(3, -30, 6, 4, 'cream', 5); }
    else if (T === 3) { r(-6, -30, 12, 2, 'wood', 2); r(-7, -29, 2, 4, 'wood', 2); r(5, -29, 2, 4, 'wood', 2); b.poly([[x - 17, y], [x - 13, y - 23], [x + 14, y - 23], [x + 18, y]], 'tent', col, id); r(-10, -26, 20, 4, 'gold', 2); r(-2, -25, 4, 6, 'gold', 4); [-9, -2, 5].forEach((d) => { r(d, -13, 5, 5, 'gold', 1); r(d + 1, -12, 3, 3, 'tent', 5); }); }
    else if (T === 4) { r(-17, -30, 35, 30, 'plank', (px, py) => { const q = (py - y + 30) % 10; return q === 9 ? 1 : q === 0 ? 4 : px > x + 9 ? 4 : 3; }); [-17, 13].forEach((d) => { r(d, -30, 5, 30, 'plank', 2); r(d + 2, -26, 1, 1, 'ink', 1); r(d + 2, -5, 1, 1, 'ink', 1); }); r(-4, -19, 9, 7, 'ink', 1); r(-2, -17, 5, 3, 'plank', 3); }
    else if (T === 5) { r(-6, -32, 12, 2, 'ink', 4); r(-7, -31, 2, 5, 'ink', 4); r(5, -31, 2, 5, 'ink', 4); b.ell(x + 0.5, y - 15, 17.5, 13, 'ink', (px, py, nx, ny) => (nx > 0.2 && ny < -0.1 ? 4 : 3), id); r(-17, -13, 35, 13, 'ink', col); r(-15, -22, 30, 2, 'gold', 2); r(-2, -23, 5, 6, 'gold', 4); }
    else { r(-10, -32, 20, 2, 'straw', 2); r(-11, -31, 2, 9, 'straw', 2); r(9, -31, 2, 9, 'straw', 2); r(-17, -20, 35, 20, 'straw', (px, py) => ((py - y + 20) % 5 === 4 ? 1 : col(px))); r(-18, -22, 37, 3, 'straw', 4); r(-13, -27, 26, 5, 'cream', 4); r(-13, -25, 26, 1, 'red', 3); }
    if (open) { r(-12, -33, 24, 7, 'cream', 4); r(-12, -33, 24, 1, 'cream', 5); r(5, -27, 9, 17, 'cream', (px) => (px === x + 9 ? 2 : 3)); r(-14, -29, 8, 10, 'red', (px, py) => (py === y - 29 ? 4 : 3)); }
    b.outline(id, true);
    if (!quiet && ((t * 0.9 + k * 0.37) % 1) < 0.14) { const gx = x + 9, gy = y - 22; b.rect(gx, gy, 2, 2, 'white', 5, 0, 1); [[-3, 0], [3, 0], [0, -3], [0, 3]].forEach(([a, c]) => b.rect(gx + a, gy + c, 2, 2, 'gold', 5, 0, 1)); }      // a glint: not searched yet
  }
  // a turned bench-end post with its lamp; (x, y) is the left edge and the row of the partition
  function post(b, x, y, body, on, n) {
    if (body) { b.rect(x, y - 25, 12, 57, 'wood', (px) => (px < x + 2 ? 1 : px < x + 4 ? 2 : px > x + 9 ? 4 : 3)); [y - 20, y + 25].forEach((ry) => b.rect(x - 1, ry, 14, 3, 'wood', (px, py) => (py === ry ? 4 : py === ry + 2 ? 1 : 3))); b.rect(x - 1, y - 28, 14, 3, 'gold', (px, py) => (py === y - 28 ? 3 : 2)); }
    b.rect(x + 4, y - 34, 4, 6, 'gold', 3);
    if (body && n) { b.rect(x + 1, y - 15, 10, 14, 'gold', (px, py) => (py === y - 15 ? 4 : 3)); DIG[n].forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') b.rect(x + 3 + i * 2, y - 13 + j * 2, 2, 2, 'ink', 0); }); }      // the number of the bay, on a brass plate
    if (on) { b.ell(x + 6, y - 41, 8.5, 8.5, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.35 ? 5 : 4), 0, 1); [[0, -13], [-13, 0], [12, 0], [-9, -9], [8, -9]].forEach(([a, c]) => b.rect(x + 6 + a, y - 41 + c, 2, 2, 'fire', 3, 0, 1)); }
    else b.ell(x + 6, y - 41, 8.5, 8.5, 'ink', (px, py, nx, ny) => (nx > 0.1 && ny < -0.1 && nx * nx + ny * ny < 0.6 ? 5 : 3), 0, 3);
  }

  // a shadow thrown along the floor from (x0, y0) to (x1, y1): one shade darker, once, and never on things that stand
  function capsule(b, x0, y0, x1, y1, r) {
    const k = 2.2, ax = x1 - x0, ay = (y1 - y0) * k, aa = ax * ax + ay * ay || 1;
    for (let py = Math.floor(Math.min(y0, y1) - r / k); py <= Math.max(y0, y1) + r / k; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.floor(Math.min(x0, x1) - r); px <= Math.max(x0, x1) + r; px++) { if (px < 0 || px >= b.W) continue; const bx = px - x0, by = (py - y0) * k, uu = clamp((bx * ax + by * ay) / aa, 0, 1), ex = bx - ax * uu, ey = by - ay * uu, rr = r * (1 - 0.35 * uu), i = py * b.W + px; if (ex * ex + ey * ey <= rr * rr && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } }
  }
  // ---------- the start screen: the train crossing a viaduct under a great moon ----------
  function titleArt(b, C, t, H) {
    const D1 = C.D1, VH = H - D1, deck = D1 + Math.round(VH * 0.42), wY = deck + Math.round(VH * 0.14), R8 = b.R, S8 = b.S, EM = b.EM;
    const P = (x, y, r, s) => { if (x >= 0 && x < W && y >= D1 && y < H) { const i = y * W + x; R8[i] = RI[r]; S8[i] = s; EM[i] = 1; } };
    const box = (x, y, w, h, r, s) => b.rect(x, y, w, h, r, s, 0, 1);
    // the sky in clean bands, stars that wink, the moon with two rings round it
    for (let y = D1; y < H; y++) { const v = (y - D1) / (deck - D1 + 20), r = v < 0.72 ? RI.skyA : RI.skyB, s = v < 0.14 ? 1 : v < 0.3 ? 2 : v < 0.46 ? 3 : v < 0.6 ? 4 : v < 0.72 ? 5 : v < 0.84 ? 0 : v < 0.96 ? 1 : 2; for (let x = 0; x < W; x++) { const i = y * W + x; R8[i] = r; S8[i] = s; EM[i] = 1; } }
    for (let k = 0; k < 80; k++) { const x = Math.round(hash(k, 91) * 359), y = D1 + 2 + Math.round(hash(k, 92) * (deck - D1) * 0.72); P(x, y, 'white', (Math.floor(t * 2 + k * 1.7) % 9) === 0 ? 5 : hash(k, 93) > 0.6 ? 4 : 2); }
    const mx = 268, my = D1 + Math.round(VH * 0.17);
    b.ell(mx, my, 60, 60, 'skyB', 0, 0, 1); b.ell(mx, my, 49, 49, 'skyB', 2, 0, 1); b.ell(mx, my, 37, 37, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.3 ? 5 : 4), 0, 1);
    [[-14, -8, 7, 5], [9, 12, 6, 4.5], [14, -15, 4, 3], [-7, 16, 4, 3], [-20, 6, 3, 2.4]].forEach(([a, c, rx, ry]) => b.ell(mx + a, my + c, rx, ry, 'cream', 3, 0, 1));
    blit(b, C.cloudT, Math.floor(t * 4), my - 64); blit(b, C.cloudT, Math.floor(t * 2.5) + 300, my + 50);
    // three ranges of hills, mist lying between them, all sliding by at their own speed
    const layer = (ramp, sh, base, amp, f, sp, seed, rim) => { for (let x = 0; x < W; x++) { const h = Math.round(base + amp * fbm((x + t * sp) * f, seed)), hn = Math.round(base + amp * fbm((x + 1 + t * sp) * f, seed)); for (let y = deck - h; y < wY; y++) { const topPx = y === deck - h; P(x, y, topPx && rim && hn < h ? 'fog' : ramp, topPx ? (rim && hn < h ? 3 : sh + 2) : y < deck - h + 3 && hn < h ? sh + 1 : sh); } } };
    const mist = (y0, th, sp, seed, sh) => { for (let x = 0; x < W; x++) { const o = Math.round(5 * fbm((x + t * sp) * 0.03, seed)); for (let y = y0 - o; y < y0 + th; y++) P(x, y, 'fog', sh); } };
    layer('hill', 2, VH * 0.1, VH * 0.2, 0.011, 3, 5, true); mist(deck - Math.round(VH * 0.09), 9, 5, 21, 1);
    layer('hill', 1, VH * 0.03, VH * 0.13, 0.019, 8, 9, true); mist(deck - Math.round(VH * 0.025), 7, 11, 23, 2);
    layer('pine', 1, -VH * 0.03, VH * 0.07, 0.03, 16, 13, false);
    // the river below, with the moon lying broken on it
    for (let y = wY; y < H; y++) for (let x = 0; x < W; x++) { const d = y - wY, glint = (y % 4 === 1) && hash((x >> 3) + y * 7 + Math.floor(t * 1.5 + y * 0.3), 31) > 0.86; P(x, y, d < 2 ? 'reed' : 'water', d < 2 ? 2 : glint ? 3 : d < 18 ? 2 : 1); }
    for (let y = wY + 3; y < H; y += 2) { const w = 10 + Math.round(hash(y + Math.floor(t * 4), 33) * 16), o = Math.round((hash(y * 3 + Math.floor(t * 4), 35) - 0.5) * 8); if (hash(y + Math.floor(t * 3), 37) > 0.25) box(mx - (w >> 1) + o, y, w, 1, 'cream', y < wY + 30 ? 4 : 3); }
    // the viaduct: a deck on piers, an arch between each pair
    for (let x = 0; x < W; x++) { const u = ((x + 16) % 72 - 36) / 30, pier = Math.abs(u) > 1, drop = pier ? wY - deck : 8 + Math.round(30 * (1 - Math.sqrt(1 - u * u))); for (let y = deck; y < deck + drop && y < wY + 2; y++) { const r = y - deck; P(x, y, 'stone', r === 0 ? 5 : r < 7 ? 3 : r === 7 ? 1 : pier ? (((x + 16) % 72) < 4 ? 1 : ((x + 16) % 72) > 68 ? 4 : (y - deck) % 14 === 0 ? 1 : 3) : 2); } }
    box(0, deck - 3, W, 1, 'stone', 4); for (let x = 4; x < W; x += 12) box(x, deck - 3, 2, 3, 'stone', 3);
    // the train: three carriages with every window lit, the tender, the engine and its lamp
    const car = (x) => { box(x, deck - 22, 62, 2, 'ink', 4); box(x + 1, deck - 20, 60, 1, 'ink', 2); box(x, deck - 19, 62, 15, 'red', 1); box(x, deck - 19, 62, 1, 'red', 2); box(x, deck - 8, 62, 1, 'gold', 2); for (let k = 0; k < 6; k++) { box(x + 5 + k * 9, deck - 17, 6, 7, 'fire', 4); box(x + 5 + k * 9, deck - 17, 6, 1, 'fire', 5); } box(x + 6, deck - 4, 14, 4, 'ink', 0); box(x + 42, deck - 4, 14, 4, 'ink', 0); box(x + 62, deck - 12, 4, 3, 'ink', 1); };
    [-50, 16, 82].forEach(car);
    { const e = 148; box(e, deck - 17, 17, 13, 'ink', 2); box(e, deck - 19, 17, 2, 'ink', 0); box(e + 2, deck - 4, 12, 4, 'ink', 0);
      box(e + 19, deck - 25, 13, 21, 'ink', 2); box(e + 17, deck - 27, 17, 2, 'ink', 4); box(e + 22, deck - 22, 7, 7, 'fire', 3); box(e + 22, deck - 22, 7, 1, 'fire', 5);
      box(e + 32, deck - 19, 28, 15, 'ink', 2); box(e + 32, deck - 19, 28, 2, 'ink', 4); box(e + 38, deck - 23, 6, 4, 'ink', 3); box(e + 51, deck - 28, 5, 9, 'ink', 3); box(e + 50, deck - 29, 7, 2, 'ink', 4);
      [e + 24, e + 38, e + 50].forEach((x) => { b.ell(x, deck - 5, 5, 5, 'ink', 0, 0, 1); b.ell(x, deck - 5, 2, 2, 'ink', 3, 0, 1); }); box(e + 60, deck - 8, 6, 8, 'ink', 1); box(e + 20, deck - 8, 38, 1, 'ink', 4);
      box(e + 60, deck - 17, 4, 4, 'fire', 5); box(e + 64, deck - 17, 10, 4, 'fire', 4); box(e + 74, deck - 19, 16, 8, 'gold', 3); box(e + 90, deck - 21, 26, 12, 'gold', 2);
      for (let k = 0; k < 10; k++) { const a = (t * 0.3 + k / 10) % 1, r = 4 + a * 15, y = deck - 34 - a * 52 + Math.sin(k * 2.1 + t) * 3; b.ell(e + 53 - a * 190, y, r * 1.4, r, 'cloud', a < 0.2 ? 5 : a < 0.55 ? 4 : 3, 0, 1); } }
    // the lit windows, too, lie on the water
    for (let y = wY + 4; y < Math.min(H, wY + 46); y += 3) for (let x = 21; x < 142; x += 9) if (hash(x + y * 5 + Math.floor(t * 2), 39) > 0.74) box(x, y, 5, 1, 'gold', y < wY + 16 ? 3 : 2);
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H; if (!cache || cache.H !== H) cache = build(H, ctx);
    const C = cache, b = C.b, wbR = C.wb.R, wbS = C.wb.S, wbE = C.wb.EM, D1 = C.D1, VH = H - D1, t = sc.t, P = sc.p, cub = sc.cub;
    const playing = sc.state === 'playing', dark = sc.dark && playing, end = sc.state === 'won' || sc.state === 'lost';
    const strobe = dark && sc.darkT >= 0.6 && (sc.darkT % 0.95) < 0.1, flicker = false, lit = !dark;
    // the dark comes down the carriage from the front as you enter a tunnel, lamp after lamp, and the light comes back the same way
    const waveY = dark && sc.darkT < 0.5 ? wy(80) + (sc.darkT / 0.5) * 1320 : !sc.dark && playing && sc.tunnels > 0 && sc.lightT < 0.4 ? wy(80) + (sc.lightT / 0.4) * 1320 : -1;
    const litAt = (wyp) => (waveY < 0 ? lit : dark ? wyp > waveY : wyp < waveY);
    const warn = !sc.dark && playing && sc.left < 1.3 && Math.floor(sc.left * 10) % 4 === 0 ? 1 : 0;      // the lamps falter just before a tunnel
    // you: where you are drawn (never standing on a bench; and one step back from the cubicle door once it is bolted)
    if (t < C.lastT) { C.wasOpen = {}; C.pops = []; C.dust = []; C.hadKey = false; C.prev = {}; C.sitK = 0; C.lastSeat = null; }      // a new run
    const mag = Math.hypot(P.wx, P.wy), walking = playing && mag > 0.05, winWalk = sc.state === 'won' && sc.endT < 0.7, moving = walking || winWalk, dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0; C.lastT = t;
    if (winWalk) { C.dir = 1; C.ph += dt * 6; } else if (walking) { C.dir = Math.abs(P.wx) > Math.abs(P.wy) ? (P.wx < 0 ? 2 : 3) : P.wy < 0 ? 1 : 0; C.ph += dt * (P.run ? 7 : 3.6); } else if (playing && sc.searching) C.dir = sc.searching.x < P.x ? 2 : 3;
    let hx = P.x, hyy = P.y; const inBay = hx < 164 || hx > 196, bi = Math.floor((hyy - ROW0) / PITCH);
    if (inBay && bi >= 0 && bi < NB) hyy = Math.max(hyy, ROW0 + bi * PITCH + 14);
    const back = cub.bolted && !cub.broken ? Math.max(0, hx - 148) : 0; C.bx += clamp(back - C.bx, -dt * 60, dt * 60); if (t < 0.05) C.bx = 0; hx -= C.bx;
    if (sc.state === 'won') hyy -= Math.min(1, sc.endT / 0.7) * 12;      // through the door
    const sitting = playing && sc.seated && !walking && !sc.searching; if (sitting) { C.lastSeat = sc.seated; C.dir = 0; }
    C.sitK = clamp((C.sitK || 0) + (sitting ? dt * 9 : -dt * 9), 0, 1); if (C.sitK > 0 && C.lastSeat) { hx += (C.lastSeat.x - hx) * C.sitK; hyy += (C.lastSeat.y - 12 - hyy) * C.sitK; }      // you ease onto the seat and off it; no jump      // on a seat you sit down like everybody else
    if (walking && P.run) { C.dustT -= dt; if (C.dustT <= 0) { C.dustT = 0.12; C.dust.push({ x: hx - P.wx * 3, y: hyy, t0: t }); } }
    sc.cases.forEach((c, k) => { if (c.open && !C.wasOpen[k]) C.pops.push({ x: c.x, y: c.y, t0: t, key: sc.hasKey && !C.hadKey }); C.wasOpen[k] = c.open; }); C.hadKey = sc.hasKey;
    // the window on the carriage follows you, a little behind
    const la = walking ? 1 : 0, tx = clamp(wx(hx) - W / 2 + Math.round(P.wx * 22 * la), 0, W2 - W), ty = clamp(wy(hyy) - 30 - Math.round(VH * 0.5) + Math.round(P.wy * 36 * la), 0, H2 - VH);      // it looks a little ahead of where you are going
    if (!C.camOK || C.snap || t < 0.05) { C.cx = tx; C.cy = ty; C.camOK = true; C.snap = false; } else { const k = 1 - Math.exp(-dt * 7); C.cx += (tx - C.cx) * k; C.cy += (ty - C.cy) * k; }
    const camX = Math.round(C.cx), camY = Math.round(C.cy), SX = (lx) => wx(lx) - camX, SY = (ly) => wy(ly) - camY + D1, seen = (sy) => sy > D1 - 20 && sy < H + 90; C.camX = camX; C.camY = camY;
    if (sc.state === 'ready') {      // the start screen is a painting of the train on its viaduct, not the carriage
      titleArt(b, C, t, H); b.R.set(C.top.R, 0); b.S.set(C.top.S, 0); b.EM.set(C.top.EM, 0); diorama(b, C, sc, t);
      const o = C.out32, Rr = b.R, Ss = b.S; for (let i = 0, n = W * H; i < n; i++) o[i] = Rr[i] < 0 ? 0xff000000 : COL32[Rr[i] * 6 + Ss[i]];
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0); ui(sc, ctx, C, { SX, SY, moving: false }); return;
    }
    // a standing figure throws its shadow away from the nearest lamp; with the lamps out it is only a patch under the feet
    const ground = (sx, sy, wxp, wyp) => { let best = null, bd = 78400; if (litAt(wyp)) C.lamps.forEach((q) => { const d = (q[0] - wxp) * (q[0] - wxp) + (q[1] + 70 - wyp) * (q[1] + 70 - wyp); if (d < bd) { bd = d; best = q; } }); if (!best) { shadow(b, sx, sy - 1, 14, 4); return; } const d = Math.sqrt(bd) || 1, len = clamp(12 + d * 0.17, 12, 48); capsule(b, sx, sy - 1, sx + (wxp - best[0]) / d * len, sy - 1 + (wyp - best[1] - 70) / d * len * 0.6, 11); };
    for (let y = D1; y < H; y++) { const s = (camY + y - D1) * W2 + camX, d = y * W; b.R.set(wbR.subarray(s, s + W), d); b.S.set(wbS.subarray(s, s + W), d); b.EM.set(wbE.subarray(s, s + W), d); }
    b.ID.fill(0); b.L.fill(0); b.box = {};
    // outside: the ground, or the tunnel wall, going by; and the track between the carriages
    { const off = Math.floor(t * (dark ? 1300 : 650)), tile = dark ? C.tun : C.gnd, R8 = b.R, S8 = b.S, EM = b.EM, xl = clamp(70 - camX, 0, W), xr = clamp(680 - camX, 0, W), yA = wy(80), yB = wy(602);
      for (let y = D1; y < H; y++) { const wyp = camY + y - D1, d0 = y * W, row = ((((wyp - off) % 512) + 512) % 512) * 70, sl = (((wyp - off) % 65) + 65) % 65 < 16, gr = Math.floor((wyp - off) / 9);
        for (let x = 0; x < W; x++) { if (x === xl && xr > xl && wyp >= yA && wyp < yB) { x = xr - 1; continue; } if (R8[d0 + x] >= 0) continue; const wxp = camX + x;      // beside the carriage only the two strips outside its walls can show the ground
          if (wxp < 70 || wxp >= 680) { const si = row + (wxp < 70 ? 69 - wxp : wxp - 680); R8[d0 + x] = tile.R[si]; S8[d0 + x] = tile.S[si]; }
          else { const rail = (wxp >= 216 && wxp < 221) || (wxp >= 529 && wxp < 534), sleeper = sl && wxp > 165 && wxp < 585; R8[d0 + x] = rail || !sleeper ? RI.rock : RI.wood; S8[d0 + x] = rail ? (wxp === 218 || wxp === 531 ? 5 : 3) : sleeper ? 2 : hash(wxp * 13 + gr * 7, 3) > 0.8 ? 2 : 1; }
          EM[d0 + x] = 0; } } }
    if (strobe) for (let i = 0; i < NB; i++) for (let s = 0; s < 2; s++) { const sy = SY(ROW0 + i * PITCH + 12); if (seen(sy + 60)) b.rect((s ? wx(CX1) + 3 : wx(WL) + 3) - camX, sy, 9, 65, 'fire', 5, 0, 1); }      // a tunnel lamp flares in every window
    if (lit) [120, 228].forEach((lx) => b.rect(SX(lx), SY(622), 30, 12, 'fire', (px, py) => (py < SY(622) + 2 ? 2 : 3), 0, 1));      // skylights of the carriage you came from
    // everything that stands on the floor, back to front
    const items = [], eyes = [];
    C.posts.forEach((q) => { const sy = SY(q.y); if (seen(sy)) items.push({ y: q.y + 12.6, f: () => post(b, SX(q.lx), sy, q.body, litAt(wy(q.y)) && !(warn && hash(q.lx + q.y, 4) > 0.4), q.n) }); });
    sc.cases.forEach((c, k) => { const sy = SY(c.y + 9); if (seen(sy)) items.push({ y: c.y + 9, f: () => { shadow(b, SX(c.x) + 2, sy - 1, 21, 4); luggage(b, SX(c.x), sy, k, c.open || !litAt(wy(c.y)), 30 + k, t, c.open); } }); });
    // the tell: a real passenger breathes and blinks (and may doze or fidget); the others sit perfectly still
    sc.pass.forEach((q) => {
      const up = q.wrong && q.state !== 'sit', o = { id: 10 + q.id }; let x = q.x, y = q.y;
      if (!up) { x = q.seat.x; y = q.seat.y - 12; o.sit = 1; o.blink = !q.wrong && ((t * 0.31 + q.id * 0.173) % 1) < 0.035; o.breath = !q.wrong && ((t * 0.42 + q.id * 0.29) % 1) < 0.45; const ddx = P.x - x; o.look = Math.hypot(ddx, P.y - q.seat.y) < 110 ? (ddx < -10 ? -1 : ddx > 10 ? 1 : 0) : ((t * 0.07 + q.id * 0.37) % 1) < 0.16 ? (q.id & 1 ? 1 : -1) : 0; if (!q.wrong && (q.cast === 2 || q.cast === 9)) o.nod = Math.round(1 + Math.sin(t * 0.9 + q.id)); if (!q.wrong && q.cast === 5) o.swing = Math.floor(t * 2.5) & 1; }      // they breathe, and their eyes follow you when you are near: all of them, false or not
      else if (q.state === 'rise') { const k = clamp(1.1 - q.wait, 0, 1); y = q.y - 12 + 12 * k; o.sit = k < 0.4; o.up = k > 0.4; }
      else { o.up = 1; const pv = C.prev[q.id], went = pv && (Math.abs(pv[0] - q.x) + Math.abs(pv[1] - q.y) > 0.01); if (went) { q._ph = (q._ph || 0) + dt * 3; o.walk = q._ph; x += Math.sin(q._ph * Math.PI) * 0.8; } o.reach = q.holding || Math.hypot(q.x - P.x, q.y - P.y) < 46; if (q._fw !== undefined) o.walk = q._fw; }
      C.prev[q.id] = [q.x, q.y];
      const sx = SX(x) + (up && q.stun > 0 ? Math.round(Math.sin(t * 22) * 3) : 0), sy = SY(y);
      if (seen(sy)) items.push({ y: up ? y : q.seat.y - 12.5, f: () => { if (!dark || strobe) { if (o.sit) { shadow(b, sx, sy - 1, 14, 4); shadow(b, sx + 3, sy - 28, 18, 14); } else ground(sx, sy, wx(x), wy(y)); } const ey = person(b, sx, sy, CAST[q.cast], o); if (up || (end && q.wrong)) eyes.push({ q, x: sx, y: ey, fy: sy }); } });
    });
    items.push({ y: P.y, f: () => { if (sitting) shadow(b, SX(hx), SY(hyy) - 1, 14, 4); else ground(SX(hx), SY(hyy), wx(hx), wy(hyy)); hero(b, SX(hx) + (playing && P.held > 0 ? (Math.floor(t * 20) & 1) * 2 - 1 : 0), SY(hyy), C.dir, C.ph, { moving, run: P.run, sit: sitting && C.sitK > 0.6, blink: ((t * 0.37) % 1) < 0.045, search: playing && sc.searching && !walking ? 1 + (Math.floor(t * 7) & 1) * 2 : 0, breath: Math.floor(t * 1.3) & 1, flash: sc.state === 'lost' || (playing && P.held > 0 && Math.floor(t * 16) % 2 === 1) }); } });
    // the cubicle door: open it lies back against the wall; bolted it stands across the gap; broken it lies on the tiles
    { const y0 = cub.y0, dx = SX(157), dy = SY(y0 + 9), dh = wy(y0 + 41) - wy(y0 + 9);
      if (!seen(dy + 40)) { /* off screen */ }
      else if (cub.broken) items.push({ y: y0 + 9.5, f: () => { b.rect(dx - 70, dy + 34, 54, 10, 'plank', (px, py) => (py === dy + 34 ? 4 : px % 17 === 0 ? 1 : 3)); b.rect(dx - 52, dy + 56, 34, 8, 'plank', (px, py) => (py === dy + 56 ? 3 : 2)); b.rect(dx - 12, dy + 70, 14, 7, 'plank', 3); b.rect(dx - 86, dy + 62, 9, 4, 'plank', 2); } });
      else if (cub.bolted) items.push({ y: y0 + 41, f: () => { const sx = dx + (sc.shake > 1 ? Math.round(Math.sin(t * 60) * 2) : 0); b.rect(sx, dy, 13, dh, 'plank', (px, py) => (py < dy + 2 ? 5 : (py - dy) % 20 === 19 ? 1 : px === sx ? 2 : 3)); b.rect(sx + 3, dy + 34, 7, 12, 'gold', (px, py) => (py < dy + 37 ? 5 : 3), 0, 1); if (cub.hp < 70) { b.line(sx + 2, dy + 6, sx + 9, dy + 26, 'ink', 0, 2); b.line(sx + 9, dy + 26, sx + 5, dy + 31, 'ink', 0, 2); } if (cub.hp < 40) { b.line(sx + 10, dy + 50, sx + 3, dy + 72, 'ink', 0, 2); b.line(sx + 3, dy + 72, sx + 8, dy + 78, 'ink', 0, 2); } } });
      else items.push({ y: y0 + 9.5, f: () => { b.rect(dx - 56, dy, 60, 7, 'plank', (px, py) => (py < dy + 2 ? 5 : py === dy + 6 ? 1 : 3)); b.rect(dx - 50, dy + 2, 4, 3, 'gold', 4); } }); }
    C.dust = C.dust.filter((d) => t - d.t0 < 0.45); C.dust.forEach((d) => { const a = (t - d.t0) / 0.45, r = 3 + a * 5; b.ell(SX(d.x), SY(d.y) - 3 - a * 7, r, r * 0.6, 'dust', a < 0.5 ? 3 : 2, 0, 3); });      // dust kicked up by running
    items.sort((a, c) => a.y - c.y).forEach((q) => q.f());
    // the door at the front: a red lamp while it is locked, green once you hold the key; it stands open when you are through
    { const lx = SX(180), ly = SY(86); if (seen(ly + 60)) { b.rect(lx - 6, ly, 12, 5, 'ink', 1, 0, 3); b.rect(lx - 4, ly + 1, 8, 4, sc.hasKey ? 'sp3' : 'red', (px, py) => (py === ly + 1 ? 5 : 4), 0, 1);
      if (sc.state === 'won') { const x0 = SX(168), y0 = SY(88) + 5, h = wy(112) - wy(88) - 5; b.rect(x0, y0, 60, h, 'deep', 0, 0, 1); b.rect(x0, y0, 9, h, 'plank', (px) => (px === x0 + 8 ? 1 : 2), 0, 3); } } }
    sc.rings.forEach((r) => { const rr = (8 + r.r * r.a / 0.6) * Z, sx = SX(r.x), sy = SY(r.y) - 5; ring(b, sx, sy, rr, 'white', r.a < 0.3 ? 4 : 2, 6); ring(b, sx, sy, rr + 1, 'white', r.a < 0.3 ? 4 : 2, 6); });
    // their eyes: pale when they are near, red when they are very near; a lamp passing shows them all
    eyes.forEach((e) => { const d = Math.hypot(e.q.x - P.x, e.q.y - P.y), show = end ? e.q.wrong : dark && (d <= 130 || strobe); if (!show) return; const red = end || d < 60, rp = red ? 'red' : 'white', sh = (px, py) => (red ? (py === e.y + 1 ? 5 : 4) : 5); b.rect(e.x - 8, e.y, 5, 5, red ? 'red' : 'fog', 2, 0, 1); b.rect(e.x + 3, e.y, 5, 5, red ? 'red' : 'fog', 2, 0, 1); b.rect(e.x - 7, e.y + 1, 3, 3, rp, sh, 0, 1); b.rect(e.x + 4, e.y + 1, 3, 3, rp, sh, 0, 1); if (end) { ring(b, e.x, e.fy - 33, 40, 'red', 4, 0); ring(b, e.x, e.fy - 33, 41, 'red', 4, 0); } });
    // in the dark you see a few steps around you and no further
    if (dark) { const vx = SX(hx), vy = SY(hyy) - 20, L = b.L; for (let y = Math.max(D1, vy - 112); y <= Math.min(H - 1, vy + 112); y++) for (let x = Math.max(0, vx - 112); x <= Math.min(W - 1, vx + 112); x++) { const d2 = (x - vx) * (x - vx) + (y - vy) * (y - vy); if (d2 < 12544) L[y * W + x] = d2 < 4624 ? 3 : d2 < 8464 ? 2 : 1; } }
    // dust in the air: it shows where a lamp is near, and in the moonlight
    C.motes.forEach((m, k) => { const mx = Math.round(m[0] + Math.sin(t * 0.5 + m[2]) * 9), my = Math.round(m[1] + Math.cos(t * 0.37 + m[2] * 1.7) * 7 - ((t * 5 + m[2] * 20) % 40)), sx = mx - camX, sy = my - camY + D1; if (sx < 0 || sx >= W || sy < D1 || sy >= H || !litAt(my)) return; const wi = my * W2 + mx; if (C.Lv[wi] >= 2) { if ((k + Math.floor(t * 3)) % 3) b.put(sx, sy, 'fire', 3, 0, 1); } else if (C.moon[wi]) b.put(sx, sy, 'fog', 4, 0, 1); });
    // the strip along the top goes back over anything that reached into it, then gets its hills, train and tunnels
    b.R.set(C.top.R, 0); b.S.set(C.top.S, 0); b.EM.set(C.top.EM, 0);
    diorama(b, C, sc, t);
    // light in clean steps
    const R8 = b.R, S8 = b.S, EM = b.EM, ID = b.ID, L = b.L, inr = C.inr, Lv = C.Lv, moon = C.moon, vig = C.vig, o32 = C.out32;
    const dim = sc.state === 'ready' ? 1 : end ? Math.min(2, 1 + Math.floor(sc.endT * 4)) : 0, g = strobe ? 2 : flicker ? 1 : 0, cold = dark && !strobe ? COLD32 : COL32, outAdd = dark ? (strobe ? 1 : -1) : 0;
    for (let i = 0, n = D1 * W; i < n; i++) { const r = R8[i]; o32[i] = r < 0 ? 0xff000000 : COL32[r * 6 + S8[i]]; }
    for (let y = D1; y < H; y++) { let i = y * W, wi = (camY + y - D1) * W2 + camX;
      const wyp = camY + y - D1, lr = litAt(wyp), gr = lr ? 0 : Math.max(g, waveY >= 0 && Math.abs(wyp - waveY) < 26 ? 1 : 0), coldR = !lr && !strobe ? COLD32 : COL32, outR = lr ? 0 : strobe ? 1 : -1, mrow = lr && fbm((wyp + t * 240) * 0.0035, 7) > 0.42;      // this row: lit or not yet; and whether a tree is between it and the moon just now
      for (let x = 0; x < W; x++, i++, wi++) {
        let r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
        const em = EM[i]; let sh, lut = COL32;
        if (em === 1) sh = S8[i];
        else if (!inr[wi]) { sh = em === 2 ? 0 : S8[i] + (lr ? Lv[wi] - vig[i] : outR) - dim; lut = coldR; }
        else if (lr) {      // lamp pools in a dim carriage; where the moon falls and no lamp reaches, the same colours cold (people keep their own colours, one step brighter, so nobody looks dead who is not)
          if (em === 2) sh = 0; else if (em === 3) sh = S8[i] - dim;
          else { const lv = Lv[wi]; if (mrow && moon[wi] && lv < 2) { sh = S8[i] + lv - warn - dim; if (!ID[i]) lut = COLD32; } else sh = S8[i] + (ID[i] && lv > 2 ? 2 : lv) - 1 - warn - dim - (ID[i] ? 0 : vig[i]); }
        }
        else {
          let lv = L[i] | 0; if (lv < gr) lv = gr; lut = coldR;
          if (lv === 0) { let s0 = S8[i]; if (ID[i] >= 10 && ID[i] < 30) { r = wbR[wi]; s0 = wbS[wi]; } else if (em === 2) s0 = 0; sh = s0 >= 4 ? 2 : s0 >= 3 ? 1 : 0; }
          else sh = em === 2 ? 0 : S8[i] + lv - 2;
        }
        o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
      } }
    // the carriage rocks on the rail joints, and shudders when one of them has you or pounds on the door
    let dx = 0, dy = playing && sc.clackT > 0.56 ? 1 : 0;
    if (sc.shake > 0.5) { dx = Math.round(Math.sin(t * 61) * sc.shake * 0.9); dy = Math.round(Math.cos(t * 47) * sc.shake * 0.9); }
    if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = D1; y < H; y++) { const sy = clamp(y - dy, D1, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[sy + clamp(x - dx, 0, W - 1)]; } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C, { SX, SY, moving });
  }

  // ---------- the interface: plain pixels over the picture ----------
  const HEART = ['01100110', '11111111', '11111111', '11111111', '01111110', '00111100', '00011000'];
  const CASEI = ['000011110000', '000100001000', '111111111111', '111111111111', '110011110011', '111111111111', '111111111111', '111111111111'];
  const KEYI = ['0111000000000', '1101100000000', '1000111111111', '1101100001010', '0111000001010'];
  function icon(ctx, rows, x, y, col, k = 2) { const cells = []; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') cells.push([x + i * k, y + j * k]); }); ctx.fillStyle = '#04030a'; cells.forEach(([a, c]) => ctx.fillRect(a - 1, c - 1, k + 2, k + 2)); ctx.fillStyle = col; cells.forEach(([a, c]) => ctx.fillRect(a, c, k, k)); }
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function bar(ctx, x, y, w, k, col) { fill(ctx, '#04030a', x - 2, y - 2, w + 4, 10); fill(ctx, '#262038', x, y, w, 6); fill(ctx, col, x, y, Math.round(w * clamp(k, 0, 1)), 6); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) {      // one or two short lines on a dark plate, the first on row y
    const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6);
    rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1], null));
  }
  function ui(sc, ctx, C, st) {
    const H = sc.H, D1 = C.D1, SX = st.SX, SY = st.SY, t = sc.t, P = sc.p, cfg = sc.cfg, playing = sc.state === 'playing', touch = sc.touch;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4';
    // work in progress, shown where it happens
    if (sc.searching) bar(ctx, SX(sc.searching.x) - 22, SY(sc.searching.y) - 52, 44, sc.searching.prog / cfg.SEARCH, GOLD);
    if (sc.unlock > 0 && playing) bar(ctx, SX(180) - 28, Math.max(D1 + 6, SY(86) - 14), 56, sc.unlock / cfg.UNLOCK, '#aee6a0');
    if (sc.cub.hp < 100 && !sc.cub.broken && SY(sc.cub.y0) > D1 + 30) bar(ctx, SX(159) - 36, SY(sc.cub.y0) - 4, 72, sc.cub.hp / 100, sc.cub.hp > 40 ? GOLD : RED);
    // what came out of a case: the key rises from it; anything else is a puff of cloth
    C.pops = C.pops.filter((p) => t - p.t0 < 1.3); C.pops.forEach((p) => { const a = (t - p.t0) / 1.3, x = SX(p.x), y = SY(p.y) - 56 - Math.round(a * 30); if (p.key) { icon(ctx, KEYI, x - 13, y, GOLD); [[-18, -4], [16, 12], [18, -6], [-14, 12]].forEach(([dx, dy], k) => { if ((Math.floor(t * 10) + k) % 3 === 0) fill(ctx, '#ffffff', x + dx, y + dy, 2, 2); }); } else if (a < 0.6) [[-1, -1], [1, -0.6], [0.2, -1.4]].forEach(([dx, dy]) => fill(ctx, PALE, x + dx * a * 26, y + 26 + dy * a * 22, 3, 3)); });
    // your own marks: a red cross over anyone you tapped
    if (playing && !sc.dark) sc.pass.forEach((q) => { if (!q.mark || q.state !== 'sit') return; const x = SX(q.seat.x), y = SY(q.seat.y - 12) - 84; if (y < D1 + 2 || y > H) return; for (let k = 0; k < 9; k++) { fill(ctx, '#04030a', x - 5 + k, y + k - 1, 4, 4); fill(ctx, '#04030a', x + 3 - k, y + k - 1, 4, 4); } for (let k = 0; k < 9; k++) { fill(ctx, RED, x - 4 + k, y + k, 2, 2); fill(ctx, RED, x + 4 - k, y + k, 2, 2); } });
    // the edges of the picture redden while one of them holds you, and pulse faintly when your nerve is nearly gone
    if (playing && (P.held > 0 || sc.nerve < 35)) { ctx.globalAlpha = P.held > 0 ? 0.42 : 0.14 + 0.12 * Math.sin(t * 7); const e = P.held > 0 ? 10 : 6; fill(ctx, '#c42636', 0, D1, W, e); fill(ctx, '#c42636', 0, H - e, W, e); fill(ctx, '#c42636', 0, D1 + e, e, H - D1 - 2 * e); fill(ctx, '#c42636', W - e, D1 + e, e, H - D1 - 2 * e); ctx.globalAlpha = 1; }
    // with the key in your pocket and the door out of sight, an arrow points the way
    if (playing && sc.hasKey && SY(112) < D1 - 8) { const ax = clamp(SX(180), 26, 334), ay = D1 + 54 + (Math.floor(t * 3) % 2) * 2; for (let k = 0; k < 6; k++) fill(ctx, '#04030a', ax - 3 - 2 * k, ay + 2 * k - 2, 6 + 4 * k, 4); for (let k = 0; k < 6; k++) fill(ctx, GOLD, ax - 1 - 2 * k, ay + 2 * k, 2 + 4 * k, 2); text(ctx, 'DOOR', ax, ay + 16, 2, GOLD); }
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
      const hy = D1 + 9, T = sc.tunnels, D = sc.dark;
      if (sc.msg && sc.msg.str) lines(ctx, [[sc.msg.str, sc.msg.col]], hy);
      else if (D && sc.stared > 0) lines(ctx, [['IT LOOKS AT YOU. DO NOT MOVE', RED]], hy);
      else if (D && sc.hidden) lines(ctx, [['HIDDEN. KEEP STILL', '#aee6a0']], hy);
      else if (D && sc.seenHere) lines(ctx, [['THEY SAW YOU SIT HERE', RED]], hy);
      else if (D && sc.alone) lines(ctx, [['ALONE ON A BENCH: NOT HIDDEN', PALE]], hy);
      else if (T === 0 && sc.left > 5 && sc.searched === 0) lines(ctx, [['FIND THE KEY IN THE LUGGAGE', GOLD], [touch ? 'DRAG. STAND STILL BY A CASE' : 'ARROW KEYS. STAND BY A CASE', PALE]], hy);
      else if (T === 0 && !D && sc.left <= 5) lines(ctx, [['A TUNNEL IS COMING', RED]], hy);
      else if (D && T === 1) lines(ctx, [['THEY GO WHERE THEY SAW YOU', RED], [touch ? 'A LIGHT PUSH WALKS SILENTLY' : 'HOLD SHIFT TO WALK SILENTLY', PALE]], hy);
      else if (!D && T >= 1 && sc.lightT < (T <= 2 ? 6 : 4)) lines(ctx, [[sc.movedN === 0 ? 'ALL BACK IN THE SAME SEATS' : sc.movedN === 1 ? 'ONE OF THEM CHANGED SEATS' : `${sc.movedN} OF THEM CHANGED SEATS`, GOLD]].concat(T === 1 ? [[touch ? 'TAP A PASSENGER TO MARK THEM' : 'CLICK A PASSENGER TO MARK', PALE]] : T === 2 ? [['TO HIDE, SIT BY A REAL ONE', PALE]] : []), hy);
      else if (D && sc.cub.bolted) lines(ctx, [['BOLTED IN. IT WILL NOT HOLD', GOLD]], hy);
      else if (sc.tooDark && T > 1) lines(ctx, [['TOO DARK TO SEARCH', PALE]], hy);
      else if (D && T === 2) lines(ctx, [['TWO OF THEM THIS TIME', RED], ['TO HIDE, SIT BY A REAL ONE', PALE]], hy);
      else if (D && T === 3 && sc.darkT < 4) lines(ctx, [['AISLE BLOCKED? USE THE SEATS', PALE]], hy);
    } else if (sc.state === 'ready') {
      const y = H - 348;
      text(ctx, 'THE NIGHT', 14, D1 + 12, 3, PALE, '#04030a', 'left'); text(ctx, 'TRAIN', 14, D1 + 38, 6, GOLD, '#480c1c', 'left');
      text(ctx, 'CHAPTER ONE', 16, D1 + 90, 2, DIMC, '#04030a', 'left');
      panel(ctx, 8, y + 116, 344, 146);
      text(ctx, 'SHE NEVER GOT OFF THIS TRAIN', 180, y + 126, 2, '#ec5550', null);
      ['FIND THE KEY IN THE LUGGAGE.', 'UNLOCK THE DOOR UP FRONT.', 'IN THE TUNNELS, SOME GET UP', 'AND GO WHERE THEY SAW YOU.', 'TO HIDE, SIT BY A REAL ONE.'].forEach((s, k) => text(ctx, s, 180, y + 152 + k * 20, 2, PALE, null));
      panel(ctx, 56, y + 276, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 284, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
    } else if (sc.endT > 0.5) {
      const won = sc.state === 'won', y = H - 146;
      panel(ctx, 14, y - 14, 332, 142);
      text(ctx, won ? 'THROUGH THE DOOR' : 'THEY HAVE YOU', 180, y, 3, won ? '#aee6a0' : RED, null);
      text(ctx, won ? 'THE NEXT CARRIAGE IS DARKER' : 'YOU NEVER LEFT THE TRAIN', 180, y + 32, 2, '#ffffff', null);
      text(ctx, won ? `TUNNELS ${sc.tunnels}   TIME ${Math.round(sc.t)}` : 'TIP: REAL PASSENGERS BREATHE', 180, y + 58, 2, PALE, null);
      text(ctx, 'IN RED: NEVER PASSENGERS', 180, y + 80, 2, RED, null);
      if (sc.endT > 1.2) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 106, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.NTPixel = { fig: { Buf, tube, head, face, person, hero, shadow, CAST, RAMP, RI, NAMES, COL32, COLD32, lit3, HEADW, SKIN }, frame, cache: () => cache, toLogic: (sx, sy) => (cache && cache.camOK ? { x: (sx + cache.camX) / Z + LX0, y: (sy - cache.D1 + cache.camY) / Z + LY0 } : null) };
})();
