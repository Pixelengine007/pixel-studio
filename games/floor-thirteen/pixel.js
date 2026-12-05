// FLOOR THIRTEEN — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine, palette and font are shared with games/night-ferry/pixel.js and games/night-train/pixel.js.
// Each pixel stores a colour ramp + shade step. The hotel is cut open like a doll's house: twelve corridors and the lobby on the left,
// the shaft up the middle with the cage in it, the brass floor plates and bells on the right. A corridor whose sconce is lit is warm;
// the others are cold and dark, and only the cage's own lamp reaches into them when you stand level. The hotel is built once; the cage,
// the people and the lamps are drawn each frame, and the last pass turns ramp and shade into colour under the light of that moment.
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
    rose: ['#1e0c12', '#36161f', '#52242e', '#70343c', '#8e4a4c', '#ac6660'],
    paper: ['#1a160a', '#2e2812', '#463c1c', '#60542a', '#7c6e3c', '#9a8c54'],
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

  // ---------- Floor Thirteen ----------
  const TAU = Math.PI * 2, W = 360;
  const NF = 12, FH = 40, Y0 = 580, fy = (f) => Y0 - f * FH;      // the same floors as game.js
  const BY = 72;                                                   // the call board along the top
  const CX0 = 18, CX1 = 154, GX = 154, SX0 = 160, SX1 = 232, IX0 = 238, IX1 = 310, WX0 = 316, WX1 = 352;      // corridor, landing gate, shaft, indicator wall, windows
  const CARW = 60, CARX = 166, CABX = 174, LAMPX = 199, GUESTX = 134;                   // the cage and where people stand
  // what your eyes make of the dark: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  let cache = null;
  const DIG = { 0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'], 2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'], 4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'], 6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'], 8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'], L: ['100', '100', '100', '100', '111'] };
  // digits in the picture itself (so they take the light): 3 x 5 glyphs at k pixels, centred on x
  function digits(b, str, x, y, k, ramp, sh, em) { const n = str.length, w = n * 4 * k - k; let px = Math.round(x - w / 2); [...str].forEach((ch) => { const g = DIG[ch]; if (g) g.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row[i] === '1') b.rect(px + i * k, y + j * k, k, k, ramp, sh, 0, em); }); px += 4 * k; }); }
  function ring(b, x, y, r, ramp, sh, gap, t0 = 0) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { if (gap && ((i + t0) % gap) >= gap / 2) continue; const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  // a soft shadow on the floor under whatever stands there: one shade darker, never on other things standing
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id);
    }
  }

  // ---------- people, a hotel's worth: small figures, feet at (x, y), about 26 pixels tall ----------
  const CAST = [
    { coat: ['ink', 2], legs: ['ink', 1], skin: 'cream', hair: ['wood', 1], hat: 'bowler', hc: ['ink', 2], bag: 'case', vee: 1 },
    { coat: ['sp4', 1], long: 1, skin: 'cream', hair: ['straw', 3], hat: 'cloche', hc: ['sp4', 0], bag: 'purse' },
    { coat: ['dust', 2], legs: ['dust', 1], skin: 'rope', hair: ['ink', 1], hat: 'cap', hc: ['dust', 1], bag: null },
    { coat: ['ink', 1], legs: ['ink', 0], skin: 'cream', hair: ['white', 3], hat: 'top', hc: ['ink', 1], bag: 'cane', vee: 1 },
    { coat: ['wine', 2], long: 1, skin: 'cream', hair: ['wood', 2], hat: 'none', bag: 'basket', apron: 1 },
    { coat: ['rope', 2], legs: ['dirt', 1], skin: 'cream', hair: ['wood', 1], hat: 'fedora', hc: ['dirt', 3], bag: 'case' },
    { coat: ['sp2', 1], long: 1, skin: 'rope', hair: ['ink', 0], hat: 'none', bag: 'purse' },
    { coat: ['velvet', 2], legs: ['ink', 1], skin: 'cream', hair: ['straw', 2], hat: 'bowler', hc: ['velvet', 1], bag: null, vee: 1 },
  ];
  function mini(b, x, y, c, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, f = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [2, 0, -2, 0][f], lift = f === 1 || f === 3 ? 1 : 0, br = o.breath ? 1 : 0;
    const cr = c.coat[0], cl = c.coat[1], sk = c.skin, top = y - 18 - lift - br, hem = y - 8 - lift, hy = top - 5;      // hy: the middle of the head
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, ramp, sh, id);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id);
    if (c.long) { for (let r = 0; r < y - hem; r++) { const w = 5 + Math.floor(r * 0.35), py = hem + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / w; b.put(px, py, cr, cl + (u > 0.45 ? 1 : u < -0.6 ? -1 : (((px - x + 9) % 5) === 0 ? -1 : 0)), id); } } R(x - 4, y - 1, 3, 1, 'ink', 1); R(x + 1, y - 1, 3, 1, 'ink', 1); }
    else for (let s = 0; s < 2; s++) { const lx = s ? x + 2 : x - 2, fx = lx + (s ? sw : -sw); T(lx, hem, fx, y - 2, 1.6, 1.4, c.legs[0], Math.max(0, c.legs[1] - (s ? 0 : 1))); R(fx - 1, y - 2, 4, 2, 'ink', (px, py) => (py === y - 2 ? 2 : 0)); }
    for (let r = 0; r < hem - top; r++) { const w = r < 1 ? 3 : r < 2 ? 4 : 5, py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / 5; b.put(px, py, cr, cl + (u > 0.45 ? 1 : u < -0.55 ? -1 : 0) - (r < 1 ? 1 : 0), id); } }
    if (c.vee) { R(x - 1, top + 1, 2, 4, 'white', 4); R(x - 2, top + 1, 1, 2, 'white', 3); R(x + 1, top + 1, 1, 2, 'white', 3); }
    if (c.apron) R(x - 3, top + 5, 6, hem - top - 5 + 4, 'cream', (px) => (px > x ? 4 : 3));
    if (!c.long) R(x - 5, hem - 1, 10, 1, cr, Math.max(0, cl - 1));
    [[-1, 0], [1, 1]].forEach(([sd, li]) => { const ax = x + sd * 6; T(ax, top + 2, ax + sd * 0.5, top + 10, 1.5, 1.3, cr, Math.max(0, cl - 1 + li)); R(ax - 1 + (sd > 0 ? 0 : 0), top + 10, 2, 2, sk, li ? 4 : 3); });
    if (c.bag === 'case') { R(x + 7, y - 9, 9, 7, 'wood', (px, py) => (py === y - 9 ? 4 : px > x + 13 ? 3 : 2)); R(x + 10, y - 10, 3, 1, 'wood', 1); R(x + 9, y - 6, 2, 2, 'gold', 4); }
    else if (c.bag === 'purse') { R(x + 6, y - 11, 5, 4, 'wood', (px, py) => (py === y - 11 ? 3 : 2)); R(x + 7, y - 12, 3, 1, 'gold', 3); }
    else if (c.bag === 'basket') { R(x + 6, y - 9, 8, 5, 'straw', (px, py) => (py === y - 9 ? 4 : (px - x) % 2 ? 2 : 3)); R(x + 8, y - 11, 4, 2, 'straw', 2); }
    else if (c.bag === 'cane') { R(x + 7, y - 9, 1, 8, 'wood', 3); R(x + 6, y - 10, 3, 1, 'gold', 4); }
    // the head: a 7-wide oval, hair or a hat, two eyes and a mouth
    b.ell(x + 0.5, hy, 3.6, 3.9, sk, (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.3 ? 4 : l > -0.45 ? 3 : 2; }, id);
    if (c.hair && c.hat !== 'cloche') { b.ell(x + 0.5, hy - 1.5, 3.8, 2.6, c.hair[0], (px, py) => (px > x + 1 ? c.hair[1] + 1 : c.hair[1]), id); if (c.hat === 'none' && c.long) { R(x - 4, hy - 1, 1, 4, c.hair[0], c.hair[1]); R(x + 4, hy - 1, 1, 4, c.hair[0], c.hair[1] + 1); } }
    const hc = c.hc || ['ink', 1];
    if (c.hat === 'bowler') { b.ell(x + 0.5, hy - 4, 3.4, 2.4, hc[0], (px) => (px > x + 1 ? hc[1] + 1 : hc[1]), id); R(x - 5, hy - 3, 11, 1, hc[0], hc[1] + 1); R(x - 5, hy - 2, 11, 1, hc[0], Math.max(0, hc[1] - 1)); }
    else if (c.hat === 'cloche') { b.ell(x + 0.5, hy - 1.5, 4.4, 3.6, hc[0], (px) => (px > x + 1 ? hc[1] + 2 : hc[1] + 1), id); R(x - 4, hy + 1, 9, 1, hc[0], hc[1]); R(x + 2, hy - 2, 2, 2, 'red', 3); }
    else if (c.hat === 'cap') { R(x - 4, hy - 5, 9, 3, hc[0], (px, py) => (py === hy - 5 ? hc[1] + 1 : hc[1])); R(x - 4, hy - 2, 10, 1, hc[0], Math.max(0, hc[1] - 1)); }
    else if (c.hat === 'top') { R(x - 3, hy - 9, 7, 7, hc[0], (px) => (px > x + 1 ? hc[1] + 1 : px < x - 1 ? Math.max(0, hc[1] - 1) : hc[1])); R(x - 3, hy - 4, 7, 1, 'red', 2); R(x - 5, hy - 2, 11, 1, hc[0], hc[1] + 1); }
    else if (c.hat === 'fedora') { R(x - 3, hy - 7, 7, 5, hc[0], (px, py) => (py === hy - 7 ? hc[1] - 1 : px > x + 1 ? hc[1] + 1 : hc[1])); R(x - 5, hy - 2, 11, 1, hc[0], hc[1] + 1); R(x - 3, hy - 3, 7, 1, 'ink', 1); }
    else if (c.hat === 'bell') { R(x - 3, hy - 6, 7, 4, 'red', (px) => (px > x + 1 ? 4 : 3)); R(x - 3, hy - 3, 7, 1, 'gold', 3); R(x - 2, hy - 7, 2, 1, 'red', 2); }
    if (o.blink) R(x - 2, hy, 5, 1, 'ink', 1); else { b.put(x - 2, hy, 'ink', 0, id); b.put(x + 2, hy, 'ink', 0, id); }
    b.put(x, hy + 2, 'red', 2, id);
    b.outline(id, true);
  }
  // the thing that rings from the dark: tall, thin, no face; only its eyes catch any light
  function shade(b, x, y, id, o) {
    x = Math.round(x); y = Math.round(y);
    const sway = Math.sin(o.t * 1.3) * 0.6, reach = o.reach || 0;
    for (let r = 0; r < 24; r++) { const w = r < 3 ? 2 : r < 5 ? 3 : 4 - Math.floor(r / 12), py = y - 30 + r + 6; for (let px = x - w; px < x + w; px++) b.put(px + Math.round(sway * (1 - r / 24)), py, 'ink', 0, id); }
    for (let r = 0; r < 7; r++) b.rect(x - 3 + Math.round(sway), y - 32 + r, 6, 1, 'ink', 0, id);
    [[-1, -5 - reach * 6], [1, 5 + reach * 6]].forEach(([sd, ax]) => tube(b, x + sd * 4, y - 22, x + ax, y - 6 - reach * 10, 1.4, 1.1, 'ink', 0, id));
    b.rect(x - 2, y - 2, 2, 2, 'ink', 0, id); b.rect(x + 1, y - 2, 2, 2, 'ink', 0, id);
    return { x: x + Math.round(sway), y: y - 29 };
  }
  // you, the night porter: a red jacket with brass buttons, a pillbox cap, a hand on the lever
  function porter(b, x, y, o) {
    x = Math.round(x); y = Math.round(y);
    const id = o.id, br = o.breath ? 1 : 0, top = y - 18 - br, hem = y - 8, hy = top - 5;
    const R = (x0, y0, w, h, ramp, sh) => b.rect(x0, y0, w, h, ramp, sh, id);
    for (let s = 0; s < 2; s++) { const lx = s ? x + 2 : x - 2; tube(b, lx, hem, lx, y - 2, 1.6, 1.4, 'ink', s ? 1 : 0, id); R(lx - 1, y - 2, 4, 2, 'ink', (px, py) => (py === y - 2 ? 2 : 0)); }
    for (let r = 0; r < hem - top; r++) { const w = r < 1 ? 3 : r < 2 ? 4 : 5, py = top + r; for (let px = x - w; px < x + w; px++) { const u = (px - x + 0.5) / 5; b.put(px, py, 'red', 3 + (u > 0.45 ? 1 : u < -0.55 ? -1 : 0) - (r < 1 ? 1 : 0), id); } }
    R(x - 5, hem - 1, 10, 1, 'red', 2); [top + 3, top + 6].forEach((yy) => { R(x - 2, yy, 1, 1, 'gold', 5); R(x + 2, yy, 1, 1, 'gold', 5); }); R(x - 1, top + 1, 2, 2, 'white', 4);
    tube(b, x - 6, top + 2, x - 6, top + 10, 1.5, 1.3, 'red', 2, id); R(x - 7, top + 10, 2, 2, 'cream', 3);      // the left arm hangs; the right one is on the lever
    const lx = o.lever[0], ly = o.lever[1]; tube(b, x + 5, top + 2, lx, ly, 1.5, 1.2, 'red', 3, id); R(lx - 1, ly - 1, 3, 2, 'cream', 4);
    b.ell(x + 0.5, hy, 3.6, 3.9, 'cream', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.3 ? 4 : l > -0.45 ? 3 : 2; }, id);
    b.ell(x + 0.5, hy - 1.5, 3.8, 2.2, 'wood', (px) => (px > x + 1 ? 3 : 2), id);
    R(x - 3, hy - 6, 7, 4, 'red', (px) => (px > x + 1 ? 4 : 3)); R(x - 3, hy - 3, 7, 1, 'gold', 3); R(x - 2, hy - 7, 2, 1, 'red', 2);
    if (o.blink) R(x - 2, hy, 5, 1, 'ink', 1); else { b.put(x - 2, hy, 'ink', 0, id); b.put(x + 2, hy, 'ink', 0, id); }
    b.put(x, hy + 2, 'red', 2, id);
    b.outline(id, true);
    if (o.flash) { const bx = b.box[id]; if (bx) for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }

  // ---------- the hotel, built once ----------
  function build(H, ctx) {
    const OY = Math.round((H - 640) / 2), wb = Buf(W, H), Z = new Uint8Array(W * H), F = new Int8Array(W * H).fill(-1), Lv = new Uint8Array(W * H);
    const put = (x, y, r, s, em) => wb.put(x, y + OY, r, s, 0, em), rect = (x, y, w, h, r, s, em) => wb.rect(x, y + OY, w, h, r, s, 0, em);
    const zone = (x0, y0, x1, y1, z, f) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const i = (y + OY) * W + x; Z[i] = z; if (f !== undefined) F[i] = f; } };
    // the night above the roof and the street below, where a tall phone leaves room
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (y < OY) { const v = y / Math.max(1, OY); wb.put(x, y, 'skyA', v < 0.4 ? 1 : v < 0.7 ? 2 : 3, 0, 1); }
      else if (y >= OY + 640) { const d = y - OY - 640; wb.put(x, y, d < 2 ? 'rock' : d < 14 ? 'stone' : 'deep', d < 2 ? 4 : d < 14 ? 2 : d % 9 === 0 ? 2 : 1, 0, 1); }
    }
    for (let k = 0; k < 40; k++) { const x = Math.round(hash(k, 61) * 359), y = Math.round(hash(k, 62) * Math.max(0, OY - 10)); if (y < OY - 4) wb.put(x, y, 'white', hash(k, 63) > 0.7 ? 5 : 3, 0, 1); }
    if (OY > 30) { const mx = 300, my = Math.round(OY * 0.45); wb.ell(mx, my, 13, 13, 'skyB', 1, 0, 1); wb.ell(mx, my, 9, 9, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); wb.ell(mx - 3, my - 2, 2, 1.6, 'cream', 3, 0, 1); }
    // the call board: a dark panel in a brass frame, twelve little windows (lit each frame), the night's gauges above
    rect(0, 0, W, BY, 'ink', 1, 1); rect(0, BY - 2, W, 2, 'ink', 0, 1);
    rect(6, 2, W - 12, BY - 6, 'wood', (px, py) => (py < OY + 4 || px < 8 ? 3 : py > OY + BY - 7 || px > W - 9 ? 1 : 2), 1);
    rect(10, 6, W - 20, BY - 14, 'ink', 1, 1);
    for (let f = 1; f <= NF; f++) { const x = 18 + (f - 1) * 27; rect(x, 36, 24, 22, 'gold', (px, py) => (py === OY + 36 || px === x ? 3 : py === OY + 57 || px === x + 23 ? 1 : 2), 1); rect(x + 2, 38, 20, 18, 'deep', 1, 1); }
    rect(12, 32, W - 24, 1, 'gold', 1, 1);
    // the roof slab over the top corridor, and the ground under the lobby
    rect(0, BY, W, fy(NF) - 17 - BY, 'stone', (px, py) => ((py - OY) % 4 === 0 ? 1 : 2), 1);
    rect(0, fy(0) + 17, W, 640 - fy(0) - 17, 'stone', (px, py) => (py === OY + fy(0) + 17 ? 3 : (py - OY) % 5 === 0 ? 1 : 2), 1);
    // the outer walls: brick, with a stone string course at every floor
    const brick = (px, py) => { const r = (py - OY) % 6, c = (px + (Math.floor((py - OY) / 6) % 2) * 7) % 14; return r === 5 ? 0 : c === 13 ? 0 : px > 352 ? 2 : 1; };
    rect(0, BY, 12, fy(0) + 17 - BY, 'wood', brick, 1); rect(352, BY, 8, fy(0) + 17 - BY, 'wood', brick, 1);
    for (let f = 0; f <= NF; f++) {
      const y = fy(f), lobby = f === 0, lit = lobby;
      zone(CX0, y - 17, GX, y + 17, lobby ? 4 : 1, f); zone(SX0, y - 17, SX1, y + 17, 2, f); zone(IX0, y - 17, WX1 + 8, y + 17, 3, f);
      // the slab between this floor and the one above: a stone edge, a dark underside
      rect(12, y - 23, 340, 6, 'stone', (px, py) => (py === OY + y - 23 ? 4 : py === OY + y - 18 ? 1 : 2), 1);
      // the corridor: wallpaper with a sparse motif, a dado rail, panelled wainscot, a carpet with a gold border
      const paperR = lobby ? 'rose' : f % 3 === 0 ? 'velvet' : f % 3 === 1 ? 'paper' : 'rose';
      rect(CX0, y - 17, GX - CX0, 21, paperR, (px, py) => { const r = py - OY - y + 17, c = (px - CX0); if (r === 0) return 4; if (r === 1) return 1; const m = ((c + (Math.floor(r / 8) % 2) * 8) % 16), q = r % 8; return (m === 4 && (q === 3 || q === 5)) || ((m === 3 || m === 5) && q === 4) ? 1 : 2; });
      rect(CX0, y + 4, GX - CX0, 2, 'wood', (px, py) => (py === OY + y + 4 ? 4 : 2));
      rect(CX0, y + 6, GX - CX0, 5, 'wood', (px, py) => ((px - CX0) % 12 === 0 ? 1 : (px - CX0) % 12 === 1 ? 3 : py === OY + y + 10 ? 1 : 2));
      rect(CX0, y + 11, GX - CX0, 6, 'wine', (px, py) => { const r = py - OY - y - 11, e = Math.min(px - CX0, GX - 1 - px); return r === 0 ? 0 : e < 3 ? 1 : e === 4 ? 3 : ((px + r * 3) % 9 === 0 && r > 1) ? 2 : 1; });
      rect(CX0 + 4, y + 12, 1, 5, 'gold', 1); rect(GX - 6, y + 12, 1, 5, 'gold', 1);
      if (lobby) {      // the lobby: marble underfoot, the desk, a palm, a chandelier
        rect(CX0, y + 11, GX - CX0, 6, 'rock', (px, py) => { const r = py - OY - y - 11; return r === 0 ? 4 : r === 5 ? 2 : (px + r * 7) % 31 === 0 ? 4 : 3; });
        rect(CX0, y + 11, 44, 6, 'wine', (px, py) => ((py - OY - y - 11) === 0 ? 2 : px < CX0 + 3 || px > CX0 + 40 ? 1 : 2));
        rect(24, y - 2, 40, 13, 'wood', (px, py) => (py === OY + y - 2 ? 4 : px > 58 ? 3 : (px - 24) % 10 === 0 ? 1 : 2)); rect(26, y - 4, 36, 2, 'wood', 5); rect(30, y - 10, 8, 6, 'gold', (px, py) => (py < OY + y - 8 ? 4 : 2)); rect(32, y - 12, 4, 2, 'gold', 3);      // the desk, with a little bell
        rect(70, y - 6, 1, 17, 'wood', 1); [-6, -3, 0, 3, 6].forEach((d, k) => wb.poly([[71 + d * 0.3, OY + y - 6], [71 + d * 2.2, OY + y - 12 - Math.abs(d) * 0.4], [71 + d * 2.6 + (d > 0 ? 2 : -2), OY + y - 9]], 'lily', k % 2 ? 3 : 2));      // the palm
        rect(118, y - 17, 1, 5, 'gold', 2); wb.ell(118.5, OY + y - 10, 6, 3, 'gold', 2); [-4, 0, 4].forEach((d) => wb.rect(117 + d, OY + y - 12, 2, 2, 'gold', 4));      // the chandelier's arms (its light is drawn each frame)
      } else {      // a room door, a framed picture, now and then a plant
        const dx = 40 + Math.round(hash(f, 3) * 30);
        rect(dx, y - 13, 20, 24, 'wood', (px, py) => (px === dx || py === OY + y - 13 ? 4 : px === dx + 19 ? 1 : 2));
        rect(dx + 3, y - 10, 14, 8, 'wood', (px, py) => (px === dx + 3 || py === OY + y - 10 ? 1 : px === dx + 16 || py === OY + y - 3 ? 3 : 2)); rect(dx + 3, y, 14, 9, 'wood', (px, py) => (px === dx + 3 || py === OY + y ? 1 : px === dx + 16 || py === OY + y + 8 ? 3 : 2));
        rect(dx + 15, y - 1, 2, 2, 'gold', 4); digits(wb, String(f), dx + 10, OY + y - 9, 1, 'gold', 4, 0);
        const px0 = dx + 30; rect(px0, y - 12, 16, 11, 'gold', (px, py) => (px === px0 || py === OY + y - 12 ? 3 : 1)); rect(px0 + 2, y - 10, 12, 7, 'skyB', (px, py) => (py > OY + y - 6 ? 1 : 3)); rect(px0 + 2, y - 6, 12, 1, 'hill', 2); wb.ell(px0 + 10, OY + y - 8, 1.5, 1.5, 'cream', 5);
        if (hash(f, 5) > 0.5) { rect(26, y + 4, 8, 7, 'wine', (px, py) => (py === OY + y + 4 ? 3 : 1)); [-3, 0, 3].forEach((d, k) => wb.poly([[30, OY + y + 4], [30 + d * 2.5, OY + y - 6 - (k === 1 ? 3 : 0)], [30 + d * 2.5 + (d >= 0 ? 2 : -2), OY + y - 2]], 'lily', k === 1 ? 3 : 2)); }
      }
      rect(118, y - 15, 4, 2, 'gold', 3); rect(119, y - 13, 2, 3, 'gold', 2);      // the sconce's bracket; its shade is drawn each frame, lit or dark
      // the landing gate: three brass bars in a frame (the bars slide when the gate opens; drawn each frame)
      rect(GX, y - 17, 6, 34, 'stone', 1);
      // the shaft: stone, two guide rails, the counterweight's rail
      rect(SX0, y - 17, SX1 - SX0, 34, 'stone', (px, py) => ((py - OY) % 12 === 0 ? 0 : ((px + ((py - OY) >> 3) * 5) % 17) === 0 ? 0 : 1));
      rect(SX0 + 2, y - 17, 2, 34, 'rock', (px) => (px === SX0 + 3 ? 4 : 2)); rect(SX1 - 4, y - 17, 2, 34, 'rock', (px) => (px === SX1 - 3 ? 4 : 2)); rect(SX1 - 10, y - 17, 1, 34, 'rock', 2);
      rect(SX1, y - 17, IX0 - SX1, 34, 'stone', (px) => (px === SX1 ? 0 : px === IX0 - 1 ? 3 : 2));
      // the indicator wall: wallpaper, a brass plate with the floor's number, the bell, and beyond it a window on the night
      rect(IX0, y - 17, WX1 + 8 - IX0, 34, 'paper', (px, py) => { const r = py - OY - y + 17; return r === 0 ? 3 : r === 1 ? 1 : r > 27 ? (r === 28 ? 3 : 1) : 2; });
      rect(IX0, y + 11, WX1 + 8 - IX0, 6, 'plank', (px, py) => ((py - OY - y - 11) === 0 ? 1 : (px + 3) % 14 === 0 ? 1 : 2));
      rect(246, y - 8, 30, 16, 'gold', (px, py) => (py === OY + y - 8 || px === 246 ? 4 : py === OY + y + 7 || px === 275 ? 1 : 2), 3);
      digits(wb, f === 0 ? 'L' : String(f), 261, OY + y - 5, 2, 'ink', 0, 3);
      wb.ell(292, OY + y - 3, 5, 4.5, 'gold', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.2 ? 4 : nx * 0.5 - ny * 0.6 > -0.4 ? 3 : 1)); rect(290, y + 2, 5, 2, 'gold', 2); rect(291, y + 4, 3, 1, 'ink', 1);
      rect(WX0, y - 14, WX1 - WX0, 24, 'wood', (px, py) => (px === WX0 || py === OY + y - 14 ? 1 : 3));
      rect(WX0 + 2, y - 12, WX1 - WX0 - 4, 20, 'skyA', (px, py) => (hash(px * 7 + py * 13, 9) > 0.985 ? 5 : (py - OY - y) < -4 ? 2 : 1), 1); rect(WX0 + 2, y - 2, WX1 - WX0 - 4, 1, 'wood', 1); rect(WX0 + 17, y - 12, 1, 20, 'wood', 1);
      rect(WX0 - 2, y + 10, WX1 - WX0 + 4, 2, 'cream', (px, py) => (py === OY + y + 10 ? 4 : 2));
      [WX0 - 1, WX1 - 5].forEach((cx) => rect(cx, y - 15, 6, 25, 'wine', (px, py) => ((px - cx) % 3 === 0 ? 1 : py === OY + y - 15 ? 3 : 2)));
      rect(WX0 - 3, y - 16, WX1 - WX0 + 6, 2, 'wood', (px, py) => (py === OY + y - 16 ? 4 : 2));
      if (f === 9) { wb.ell(WX0 + 26, OY + y - 6, 4, 4, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.25 ? 5 : 4), 0, 1); }
      // where the sconce reaches, in three clean rings; the lobby's chandelier likewise
      const lx = lobby ? 118 : 120, ly = lobby ? y - 10 : y - 10;
      for (let py = y - 17; py < y + 17; py++) for (let px = CX0; px < GX; px++) { const d2 = (px - lx) * (px - lx) + (py - ly) * (py - ly) * 1.6; Lv[(py + OY) * W + px] = d2 < 500 ? 3 : d2 < 2400 ? 2 : d2 < 7200 ? 1 : 0; }
    }
    const img = ctx.createImageData(W, H);
    return { H, OY, wb, Z, F, Lv, img, out32: new Uint32Array(img.data.buffer), lastT: 0, walkers: [], seen: {}, prev: {}, flick: 0, boardT: 0 };
  }

  // ---------- the start screen: the hotel from the street, one window too many ----------
  function titleArt(b, C, t, H) {
    const R8 = b.R, S8 = b.S, EM = b.EM, P = (x, y, r, s) => { if (x >= 0 && x < W && y >= 0 && y < H) { const i = y * W + x; R8[i] = RI[r]; S8[i] = s; EM[i] = 1; } };
    const box = (x, y, w, h, r, s) => b.rect(x, y, w, h, r, s, 0, 1);
    const sky = Math.round(H * 0.3), gnd = H - 36;
    for (let y = 0; y < H; y++) { const v = y / (gnd + 30), r = v < 0.75 ? 'skyA' : 'skyB', s = v < 0.15 ? 1 : v < 0.3 ? 2 : v < 0.45 ? 3 : v < 0.6 ? 4 : v < 0.75 ? 5 : v < 0.88 ? 0 : 1; for (let x = 0; x < W; x++) P(x, y, r, s); }
    for (let k = 0; k < 70; k++) { const x = Math.round(hash(k, 91) * 359), y = Math.round(hash(k, 92) * sky); P(x, y, 'white', (Math.floor(t * 2 + k * 1.7) % 9) === 0 ? 5 : hash(k, 93) > 0.6 ? 4 : 2); }
    { const mx = 328, my = Math.round(H * 0.155); b.ell(mx, my, 44, 44, 'skyB', 0, 0, 1); b.ell(mx, my, 35, 35, 'skyB', 2, 0, 1); b.ell(mx, my, 26, 26, 'cream', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > -0.3 ? 5 : 4), 0, 1); [[-10, -6, 5, 4], [7, 9, 4, 3], [10, -11, 3, 2]].forEach(([a, c, rx, ry]) => b.ell(mx + a, my + c, rx, ry, 'cream', 3, 0, 1)); }
    // the facade: brick, thirteen rows of windows where the sign says twelve floors, a canopy over the door
    const x0 = 58, x1 = 302, top = Math.round(H * 0.17), rows = 13, rh = Math.floor((gnd - top - 44) / rows);
    for (let y = top; y < gnd; y++) for (let x = x0; x < x1; x++) { const r = (y - top) % 6, c = (x + (Math.floor((y - top) / 6) % 2) * 7) % 14; P(x, y, 'wood', r === 5 || c === 13 ? 0 : x > x1 - 30 ? 2 : x < x0 + 30 ? 0 : 1); }
    box(x0 - 6, top - 6, x1 - x0 + 12, 6, 'stone', 3); for (let x = x0 - 4; x < x1 + 4; x += 10) box(x, top - 12, 5, 6, 'stone', 2);
    for (let r = 0; r < rows; r++) for (let c = 0; c < 5; c++) {
      const wx = x0 + 22 + c * 46, wy = top + 10 + r * rh, lit = hash(r * 5 + c, 71) > 0.72 && r > 0, eyes = r === 0 && c === 2;
      box(wx - 2, wy - 2, 30, rh - 8 + 4, 'stone', 3); box(wx, wy, 26, rh - 8, lit ? 'fire' : 'skyA', lit ? 4 : 1); if (lit) { box(wx, wy, 26, 2, 'fire', 5); box(wx + 12, wy, 2, rh - 8, 'fire', 3); box(wx, wy + ((rh - 8) >> 1), 26, 1, 'fire', 3); }
      if (lit && hash(r * 7 + c, 73) > 0.5) box(wx + 4 + Math.round(hash(r + c, 75) * 12), wy + 3, 6, rh - 11, 'wine', 1);      // a figure at the window
      if (eyes && (Math.floor(t * 0.7) % 5) !== 0) { box(wx + 8, wy + 5, 4, 4, 'red', 2); box(wx + 14, wy + 5, 4, 4, 'red', 2); box(wx + 9, wy + 6, 2, 2, 'red', 5); box(wx + 15, wy + 6, 2, 2, 'red', 5); }
      box(wx - 2, wy + rh - 10, 30, 2, 'stone', 4);
    }
    { const cy = gnd - 40, cx = 180;      // the entrance: double doors, a canopy, two globe lamps
      box(cx - 34, cy - 34, 68, 74, 'stone', 3); box(cx - 28, cy - 28, 56, 68, 'wood', (px, py) => (px === cx - 1 || px === cx ? 0 : (px - cx + 28) % 14 === 0 ? 1 : 2));
      for (let k = 0; k < 2; k++) box(cx - 22 + k * 28, cy - 22, 16, 22, 'fire', (px, py) => ((py - cy + 22) % 6 === 0 ? 3 : 4));
      box(cx - 44, cy - 44, 88, 6, 'wine', (px, py) => (py === cy - 44 ? 3 : 2)); box(cx - 44, cy - 38, 88, 2, 'gold', 3); for (let x = cx - 42; x < cx + 44; x += 8) box(x, cy - 36, 4, 3, 'wine', 1);
      [cx - 52, cx + 50].forEach((lx) => { box(lx, cy - 24, 2, 30, 'ink', 2); b.ell(lx + 1, cy - 30, 6, 6, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.35 ? 5 : 4), 0, 1); b.light(lx + 1, cy - 30, 60, 2.4); });
      box(cx - 40, gnd, 80, 3, 'stone', 4); box(cx - 44, gnd + 3, 88, 3, 'stone', 2); }
    for (let y = gnd; y < H; y++) for (let x = 0; x < W; x++) P(x, y, 'stone', y === gnd ? 3 : y < gnd + 6 ? 2 : (x * 7 + y * 3) % 23 === 0 ? 2 : 1);
    { const lx = 24, ly = gnd - 60; box(lx, ly, 3, 60, 'ink', 2); box(lx - 4, ly - 2, 11, 2, 'ink', 3); b.ell(lx + 1, ly - 9, 5, 7, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.35 ? 5 : 4), 0, 1); b.light(lx + 1, ly - 9, 56, 2.2); }
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H; if (!cache || cache.H !== H) cache = build(H, ctx);
    const C = cache, OY = C.OY, b = C.wb, t = sc.t, car = sc.car, it = sc.it, playing = sc.state === 'playing', end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won';
    const dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0; if (t < C.lastT) { C.walkers = []; C.seen = {}; C.prev = {}; } C.lastT = t;
    const fb = C.fb || (C.fb = Buf(W, H));
    if (sc.state === 'ready') {
      titleArt(fb, C, t, H);
      const o = C.out32, Rr = fb.R, Ss = fb.S, L = fb.L; for (let i = 0, n = W * H; i < n; i++) { const lv = L[i] | 0; o[i] = Rr[i] < 0 ? 0xff000000 : COL32[Rr[i] * 6 + clamp(Ss[i] + lv, 0, 5)]; }
      fb.L.fill(0); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0); ui(sc, ctx, C); return;
    }
    fb.R.set(b.R); fb.S.set(b.S); fb.EM.set(b.EM); fb.ID.fill(0); fb.L.fill(0); fb.box = {};
    const Y = (ly) => ly + OY, cy = Y(car.y), lv = car.floor;
    const lamps = []; for (let f = 1; f <= NF; f++) lamps[f] = sc.waiting().some((g) => g.floor === f) || C.walkers.some((w) => w.kind === 'board' && w.g.floor === f && t - w.t0 < 0.7);
    const RU = window.FTRules, atGate = playing && it.ringing && lv === it.floor;
    const openK = car.open > 0 ? 1 : atGate ? clamp(it.atT / RU.DOOR, 0, 1) : 0;
    // the lamps: a sconce in every corridor, lit or not; the lobby's chandelier; the bells; the board's windows
    for (let f = 0; f <= NF; f++) {
      const y = Y(fy(f)), on = f === 0 || lamps[f];
      if (f === 0) { for (let k = -1; k <= 1; k++) { fb.ell(118.5 + k * 4, y - 9, 2, 2.6, 'fire', (px, py, nx, ny) => (ny < 0 ? 5 : 4), 0, 1); } ring(fb, 118, y - 9, 9, 'fire', 3, 0); }
      else fb.ell(120.5, y - 10, 4.5, 3, on ? 'fire' : 'cream', on ? (px, py, nx, ny) => (nx * nx + ny * ny < 0.3 ? 5 : 4) : (px, py, nx, ny) => (ny < -0.3 ? 2 : 1), 0, on ? 1 : 0);
      if (f > 0 && on) [[0, -6], [-6, 0], [6, 0]].forEach(([a, c]) => fb.rect(120 + a, y - 10 + c, 1, 1, 'fire', 3, 0, 1));
      const bell = f > 0 && sc.board[f], blink = Math.floor(t * 3) % 2 === 0;
      fb.ell(292, y - 3, 2.5, 2.5, 'red', bell ? (blink ? 5 : 4) : 1, 0, bell ? 1 : 0);
      if (f > 0) { const x = 18 + (f - 1) * 27; if (bell) { fb.rect(x + 2, Y(38), 20, 18, 'fire', blink ? 4 : 3, 0, 1); fb.rect(x + 2, Y(38), 20, 1, 'fire', 5, 0, 1); } }
    }
    // the sky over the roof turns towards dawn as the night runs out
    if (OY > 0) { const k = won ? 1 : clamp(1 - (sc.dawnLeft === undefined ? RU.DAWN : sc.dawnLeft) / RU.DAWN, 0, 1), R8 = fb.R, S8 = fb.S; for (let y = 0; y < OY; y++) { const v = y / OY; let r, sh; if (k < 0.7) { r = RI.skyA; sh = v < 0.4 ? 1 : v < 0.7 ? 2 : 3; } else if (k < 0.9) { r = RI.dawnA; sh = v < 0.3 ? 0 : v < 0.6 ? 1 : v < 0.85 ? 2 : 3; } else { r = v < 0.45 ? RI.dawnA : RI.dawnB; sh = v < 0.2 ? 2 : v < 0.45 ? 4 : v < 0.7 ? 0 : v < 0.9 ? 1 : 2; } for (let x = 0, i = y * W; x < W; x++, i++) { if (R8[i] === RI.skyA || R8[i] === RI.dawnA || R8[i] === RI.dawnB) { R8[i] = r; S8[i] = sh; } else if (k > 0.8 && R8[i] === RI.white) { R8[i] = r; S8[i] = sh; } } } }
    // the pulley over the shaft, the cable, the counterweight sliding the other way, and the cage
    { const py = Y(fy(NF) - 21); fb.rect(LAMPX - 14, py - 6, 28, 7, 'ink', (px, qy) => (qy === py - 6 ? 3 : 2)); fb.ell(LAMPX, py, 6, 6, 'gold', (px, qy, nx, ny) => (nx * nx + ny * ny < 0.2 ? 1 : nx * 0.5 - ny * 0.6 > 0.2 ? 4 : 3)); fb.ell(LAMPX, py, 2, 2, 'ink', 2); }
    const cwY = Y(fy(NF) + fy(0) - car.y);
    fb.rect(SX1 - 9, Y(fy(NF) - 17), 1, cwY - 14 - Y(fy(NF) - 17), 'rock', 3); fb.rect(SX1 - 13, cwY - 14, 8, 28, 'rock', (px, py) => (px === SX1 - 13 ? 1 : px === SX1 - 6 ? 3 : py % 7 === 0 ? 1 : 2), 1);
    fb.rect(LAMPX - 1, Y(fy(NF) - 17), 2, cy - 17 - Y(fy(NF) - 17), 'rock', (px) => (px === LAMPX ? 3 : 2));
    { const x = CARX, y0 = cy - 17;      // the cage: a wooden cabin with a brass top rail and its own lamp; the gate on the corridor side
      fb.rect(x, y0, CARW, 34, 'wood', (px, py) => (py === y0 ? 4 : py === y0 + 33 ? 0 : px === x + CARW - 1 ? 3 : px === x ? 1 : 2), 1);
      fb.rect(x + 8, y0 + 2, CARW - 10, 30, 'plank', (px, py) => { const r = py - y0 - 2, c = (px - x - 8) % 12; return r > 27 ? 1 : c === 0 ? 1 : c === 1 ? 3 : r < 2 ? 3 : 2; }, 1);
      fb.rect(x + 8, y0 + 28, CARW - 10, 4, 'wood', (px, py) => (py === y0 + 28 ? 3 : 1), 1);
      fb.rect(x, y0 - 3, CARW, 3, 'gold', (px, py) => (py === y0 - 3 ? 4 : 2), 1);
      // the floor dial over the door: a brass half-moon housing, a cream face, a red needle that sweeps with the floors
      { const dx = x + CARW / 2, dy = y0 - 4; fb.clip = dy; fb.ell(dx, dy, 9, 7, 'gold', (px, py, nx, ny) => (ny < -0.6 ? 4 : 2), 1); fb.ell(dx, dy, 6.5, 4.8, 'cream', 4, 1); fb.clip = 0; fb.rect(dx - 9, dy - 1, 18, 1, 'gold', 3, 1); const a = Math.PI + clamp((Y0 - car.y) / (FH * NF), 0, 1) * Math.PI; fb.line(dx, dy - 1, dx + Math.cos(a) * 5.5, dy - 1 + Math.sin(a) * 4, 'red', 3, 1, 1); fb.rect(dx - 1, dy - 2, 2, 2, 'ink', 1, 1); }
      fb.ell(LAMPX, y0 + 4, 3, 2.5, 'fire', (px, py, nx, ny) => (nx * nx + ny * ny < 0.3 ? 5 : 4), 0, 1); fb.rect(LAMPX - 1, y0 + 1, 2, 2, 'gold', 3, 0, 1);      // the lamp
      // the lever: a brass quadrant on the right, the handle leaning with the throttle
      { const qx = x + CARW - 9, qy = y0 + 20; fb.ell(qx, qy, 5, 5, 'gold', (px, py, nx, ny) => (ny > 0.2 ? 1 : 2), 1); fb.rect(qx - 5, qy, 10, 1, 'gold', 4, 1); const a = -Math.PI / 2 + car.th * 0.9; const hx = qx + Math.cos(a) * 9, hy = qy + Math.sin(a) * 9; fb.line(qx, qy, hx, hy, 'gold', 3, 2, 1); fb.rect(Math.round(hx) - 1, Math.round(hy) - 1, 3, 3, 'ink', 2, 1); C.lever = [hx, hy]; }
      // the cage's gate: brass bars that slide to the left as it opens
      const gw = Math.round(8 - 6 * openK); for (let k = 0; k < 3; k++) { const gx = x + 1 + Math.round(k * (gw - 1) / 2); fb.rect(gx, y0 + 1, 1, 32, 'gold', k === 2 ? 4 : 2, 1); } fb.rect(x + 1, y0 + 1, gw, 1, 'gold', 3, 1); fb.rect(x + 1, y0 + 32, gw, 1, 'gold', 1, 1);
      if (openK > 0.05 && lv >= 0) { fb.rect(x + 1 + gw, y0 + 2, 7 - gw, 30, 'deep', 1, 0, 3); }      // the opening
      fb.outline(1, false);
    }
    // the landing gates: closed bars on every floor; the one level with an open cage slides with it
    for (let f = 0; f <= NF; f++) { const y = Y(fy(f)), k = f === lv ? openK : 0, gw = Math.round(6 - 4 * k); fb.rect(GX, y - 16, 6, 32, 'deep', 1, 0, 3); for (let j = 0; j < 3; j++) fb.rect(GX + Math.round(j * (gw - 1) / 2), y - 16, 1, 32, 'gold', j === 2 ? 3 : 2, 0, 3); fb.rect(GX, y - 16, gw, 1, 'gold', 3, 0, 3); fb.rect(GX, y + 15, gw, 1, 'gold', 1, 0, 3); }
    // people: guests waiting at their gates, the one riding with you, those walking in or away; and the other caller
    const ids = {};
    sc.guests.forEach((g) => {
      const pv = C.prev[g.id]; C.prev[g.id] = g.state;
      if (pv && pv !== g.state) {
        if (g.state === 'ride') C.walkers.push({ g, kind: 'board', t0: t, x0: GUESTX, x1: CABX + 12, y: cy + 15 });
        if (g.state === 'done') C.walkers.push({ g, kind: 'leave', t0: t, x0: CABX + 12, x1: 28, y: Y(fy(lv >= 0 ? lv : g.dest)) + 16 });
        if (g.state === 'gone') C.walkers.push({ g, kind: 'leave', t0: t, x0: GUESTX, x1: 28, y: Y(fy(g.floor)) + 16 });
      }
    });
    C.walkers = C.walkers.filter((w) => t - w.t0 < (w.kind === 'board' ? 0.7 : 2.6));
    const blinkOf = (k) => ((t * 0.31 + k * 0.173) % 1) < 0.035, breathOf = (k) => ((t * 0.42 + k * 0.29) % 1) < 0.45;
    sc.guests.forEach((g) => {
      const c = CAST[g.id % CAST.length], w = C.walkers.find((q) => q.g === g);
      if (w) { const a = clamp((t - w.t0) / (w.kind === 'board' ? 0.7 : 2.4), 0, 1), x = w.x0 + (w.x1 - w.x0) * a; shadow(fb, x, w.y - 1, 7, 2); mini(fb, x, w.y, c, { id: 20 + g.id, walk: (t - w.t0) * 3, blink: blinkOf(g.id) }); return; }
      if (g.state === 'wait') { const y = Y(fy(g.floor)) + 16, fret = g.wait > g.patience - 7; shadow(fb, GUESTX, y - 1, 7, 2); mini(fb, GUESTX + (fret ? Math.round(Math.sin(t * 9)) : 0), y, c, { id: 20 + g.id, blink: blinkOf(g.id), breath: breathOf(g.id) }); }
      else if (g.state === 'ride' && g === sc.rider) { shadow(fb, CABX + 12, cy + 14, 7, 2); mini(fb, CABX + 12, cy + 15, c, { id: 20 + g.id, blink: blinkOf(g.id), breath: breathOf(g.id) }); }
    });
    let eyes = null;
    if (it.ringing) { const y = Y(fy(it.floor)) + 16; eyes = shade(fb, GUESTX + 2, y, 19, { t, reach: atGate ? clamp(it.atT / RU.DOOR, 0, 1) : 0 }); }
    // you, at the lever
    shadow(fb, CABX + 32, cy + 14, 7, 2);
    porter(fb, CABX + 32, cy + 15, { id: 2, breath: Math.floor(t * 1.3) & 1, blink: ((t * 0.37) % 1) < 0.045, lever: C.lever, flash: sc.state === 'lost' && sc.endT < 1.2 && Math.floor(t * 12) % 2 === 0 });
    // light: the cage's lamp, which flickers while it is at the gate; and its spill through the gate into whatever corridor you stand level with
    const flick = atGate ? (hash(Math.floor(t * 14), 17) > 0.3 ? 1 : 0.4) : 1;
    fb.light(LAMPX, cy - 10, 54, 3.3 * flick); fb.light(CARX + 2, cy, 46 + 20 * openK, 2.6 * flick);
    // its eyes: pale when the cage is near, red when you are level; always at the end of a lost run
    if (eyes) { const d = Math.abs(car.y - fy(it.floor)), show = end ? !won : d < FH * 2.6; if (show) { const red = atGate || end; [-2, 2].forEach((dx) => { fb.rect(eyes.x + dx - 1, eyes.y, 2, 2, red ? 'red' : 'white', red ? 4 : 5, 0, 1); }); if (end) { ring(fb, eyes.x, eyes.y + 14, 22, 'red', 4, 0); } } }
    // light in clean steps
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, ID = fb.ID, L = fb.L, Z = C.Z, F = C.F, Lv = C.Lv, o32 = C.out32;
    const dim = end ? Math.min(2, 1 + Math.floor(sc.endT * 4)) : 0, dawn = won ? 1 : 0;
    for (let i = 0, n = W * H; i < n; i++) {
      const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
      const em = EM[i]; if (em === 1) { o32[i] = COL32[r * 6 + S8[i]]; continue; }
      const z = Z[i], s0 = em === 2 ? 0 : S8[i]; let sh, lut = COL32;
      if (z === 0 || em === 3) sh = s0 - dim;
      else if (z === 1) { const f = F[i]; if (lamps[f]) sh = s0 + Lv[i] - 1 - dim; else { const lc = (L[i] + 0.4) | 0; sh = s0 - 2 + lc - dim; if (lc < 1) lut = COLD32; } }
      else if (z === 4) sh = s0 + Lv[i] - 1 - dim + dawn;
      else { const lc = (L[i] + 0.3) | 0; sh = s0 - (z === 3 ? 1 : 2) + lc - dim; if (lc < 1) lut = COLD32; }
      if (em === 2) sh = 0;
      o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
    }
    // the cage shudders against the buffers, and while it works at the gate
    if (sc.shake > 0.5) { const dx = Math.round(Math.sin(t * 61) * sc.shake * 0.9), dy = Math.round(Math.cos(t * 47) * sc.shake * 0.9); if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = 0; y < H; y++) { const sy = clamp(y - dy, 0, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[sy + clamp(x - dx, 0, W - 1)]; } } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C);
  }

  // ---------- the interface: plain pixels over the picture ----------
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) {      // one or two short lines on a dark plate, the first on row y
    const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6);
    rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1], null));
  }
  function ui(sc, ctx, C) {
    const H = sc.H, OY = C.OY, t = sc.t, playing = sc.state === 'playing', touch = sc.touch, it = sc.it, car = sc.car, lv = car.floor, RU = window.FTRules;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4', GREEN = '#aee6a0';
    if (sc.state === 'ready') {
      text(ctx, 'FLOOR', 14, 14, 3, PALE, '#04030a', 'left'); text(ctx, 'THIRTEEN', 14, 40, 6, GOLD, '#480c1c', 'left');
      text(ctx, 'CHAPTER ONE', 16, 92, 2, DIMC, '#04030a', 'left');
      const y = H - 196; panel(ctx, 8, y, 344, 118);
      text(ctx, 'THERE IS NO FLOOR THIRTEEN', 180, y + 10, 2, '#ec5550', null);
      ['YOU DRIVE THE LIFT TONIGHT.', 'LIT CORRIDOR: A REAL GUEST.', 'ONE RINGS FROM THE DARK.', 'SIX GUESTS, THEN THE LOBBY.'].forEach((s, k) => text(ctx, s, 180, y + 34 + k * 20, 2, PALE, null));
      panel(ctx, 56, H - 66, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, H - 58, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
      return;
    }
    // the board: numbers on the windows, the night's gauges above them
    for (let f = 1; f <= NF; f++) { const x = 18 + (f - 1) * 27; text(ctx, String(f), x + 12, OY + 41, 2, sc.board[f] ? '#2a1a06' : '#3a3250', null); }
    text(ctx, `GUESTS ${sc.served}/${RU.GUESTS}`, 14, OY + 12, 2, PALE, '#04030a', 'left');
    text(ctx, `LOST ${sc.walked}/${RU.WALKOFFS}`, 150, OY + 12, 2, sc.walked ? RED : DIMC, '#04030a', 'left');
    { const k = clamp((sc.dawnLeft === undefined ? RU.DAWN : sc.dawnLeft) / RU.DAWN, 0, 1); text(ctx, 'DAWN', 256, OY + 12, 2, PALE, '#04030a', 'left'); fill(ctx, '#04030a', 304, OY + 11, 46, 14); fill(ctx, '#262038', 306, OY + 13, 42, 10); fill(ctx, sc.dawnLeft < 30 ? '#ec5550' : '#e29a1c', 306, OY + 13, Math.round(42 * k), 10); }
    // the rider's floor, written in gold beside its plate; and your floor's plate when you are level
    if (sc.rider) { const y = OY + fy(sc.rider.dest); for (let k = 0; k < 5; k++) fill(ctx, '#04030a', 229 + k * 2 - 1, y - k - 1, 4, 2 * k + 4); for (let k = 0; k < 5; k++) fill(ctx, GOLD, 230 + k * 2, y - k, 2, 2 * k + 2); }
    // the lever: a line with a knob that follows your thumb
    if (sc.stick && playing && !window.Studio.fixed) { const s = sc.stick, k = sc.knob || s; ctx.globalAlpha = 0.45; fill(ctx, '#ffffff', s.x - 1, s.y - 66, 2, 132); dots(ctx, s.x, s.y - 66, 3, 8, 2, '#ffffff'); dots(ctx, s.x, s.y + 66, 3, 8, 2, '#ffffff'); ctx.globalAlpha = Math.abs(car.th) > 0.05 ? 0.8 : 0.5; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, car.th > 0.05 ? GREEN : car.th < -0.05 ? GOLD : '#ffffff', k.x - w, k.y + j, w * 2 + 1, 1); } ctx.globalAlpha = 1; }
    if (playing) {
      // hints sit under the board while you are low in the building, and over the lobby while you are high: never over where you are
      const w = sc.waiting(), high = car.y < fy(6), rows = [];
      if (lv >= 0 && it.ringing && it.floor === lv) rows.push(['IT IS AT THE GATE. DRIVE ON', RED]);
      else if (sc.msg && sc.msg.str) rows.push([sc.msg.str, sc.msg.col]);
      else if (sc.served === 0 && !sc.rider && !w.length) rows.push(['WAIT FOR A BELL', PALE]);
      else if (sc.served === 0 && !sc.rider) rows.push([`FLOOR ${w[0].floor} RANG. STOP LEVEL`, GOLD], ['THEN TAP TO OPEN THE GATE', PALE], [touch ? 'DRAG DRIVES. LET GO BRAKES' : 'ARROWS DRIVE. SPACE OPENS', PALE]);
      else if (it.ringing && sc.served === 1 && !sc.rider) rows.push(['A BELL FROM A DARK CORRIDOR', RED], ['NO LAMP, NO GUEST: DRIVE ON', PALE]);
      else if (sc.rider) rows.push([`TAKE ${sc.rider.name} TO ${sc.rider.dest === 0 ? 'THE LOBBY' : 'FLOOR ' + sc.rider.dest}`, PALE]);
      else if (sc.served >= RU.GUESTS) rows.push(['LOBBY. OPEN THE GATE THERE', GREEN]);
      else if (lv < 0 && Math.abs(car.v) < 3 && car.th === 0) rows.push(['NOT LEVEL. NUDGE UP OR DOWN', PALE]);
      if (rows.length) lines(ctx, rows, high ? OY + 580 - 18 * (rows.length - 1) : OY + BY + 12);
    } else if (sc.endT > 0.5) {
      const won = sc.state === 'won', y = H - 150;
      panel(ctx, 14, y - 14, 332, 146);
      text(ctx, won ? 'THE LIFT IS DOWN' : 'THE NIGHT IS OVER', 180, y, 3, won ? GREEN : RED, null);
      text(ctx, won ? 'TOMORROW IT RINGS AGAIN' : sc.why, 180, y + 32, 2, '#ffffff', null);
      text(ctx, `GUESTS ${sc.served}/${RU.GUESTS}  LOST ${sc.walked}  TIME ${Math.round(sc.t)}S`, 180, y + 58, 2, PALE, null);
      if (!won && it.ringing) text(ctx, sc.why.indexOf('ITSELF') >= 0 ? 'TIP: NEVER WAIT AT ITS GATE' : 'TIP: NO LAMP, NO GUEST', 180, y + 80, 2, GOLD, null);
      if (sc.endT > 1.2) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 108, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.FTPixel = { frame, cache: () => cache };
})();
