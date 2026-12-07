// BLACK BOX — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine, palette and font are shared with games/night-ferry/pixel.js, games/night-train/pixel.js and games/floor-thirteen/pixel.js.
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

  // ---------- Black Box ----------
  // The cabin of a crashed airliner, roof torn off, seen from straight above. Sixteen rows of three-and-three seats, the aisle up the
  // middle, the cockpit door at the top, the torn tail burning below. The hull, the seats and the field outside are drawn once into a
  // world buffer; you, it, the smoke and the signs' light are drawn each frame; the last pass lights every pixel by the row it lies in:
  // a lit row is warm under its two seatbelt signs, a dark row is what your eyes make of the dark, drained and blue.
  Object.assign(RAMP, {
    seat: ['#0a1220', '#122036', '#1c3250', '#2a486c', '#3c6288', '#5884a8'],       // the seat fabric, a tired airline blue
    hull: ['#141418', '#222228', '#34343c', '#4a4a54', '#66666e', '#8a8a92'],       // the fuselage skin
    carpet: ['#180c10', '#2a141a', '#3e1e26', '#542a34', '#6a3a44', '#845058'],     // the aisle carpet
    ash: ['#0a0a0c', '#141416', '#202024', '#2e2e34', '#404048', '#56565e'],        // the cabin floor under the seats, and burnt ground
    field: ['#060a06', '#0c140a', '#121e10', '#1a2a16', '#243820', '#30482a'],      // the field outside at night
  });
  NAMES.length = 0; Object.keys(RAMP).forEach((k, i) => { NAMES.push(k); RI[k] = i; });
  const COL32B = new Uint32Array(NAMES.length * 6), COLD32 = new Uint32Array(NAMES.length * 6), WARM32 = new Uint32Array(NAMES.length * 6);      // warm: the same colours under the amber of the signs
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16);
    COL32B[i * 6 + s] = ((255 << 24) | (bl << 16) | (g << 8) | r) >>> 0;
    const l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;      // what your eyes make of the dark: every colour again, drained and blue
    const R = Math.round(r * (1 - m) + l * 0.46 * m), G = Math.round(g * (1 - m) + l * 0.62 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
    const wr = Math.round(r + (255 - r) * 0.16), wg = Math.round(g + (196 - g) * 0.1), wb2 = Math.round(bl * 0.84);
    WARM32[i * 6 + s] = ((255 << 24) | (wb2 << 16) | (wg << 8) | wr) >>> 0;
  }));
  const TAU = Math.PI * 2, W = 360, WH = 820;
  const ROWS = 16, ROWH = 30, Y0 = 76, YB = Y0 + ROWS * ROWH, AX = 180, CX0 = 70, CX1 = 290, AX0 = 164, AX1 = 196;      // the same cabin as game.js
  const HX0 = 52, HX1 = 308, WY = 8;      // the hull's outer skin, and the thickness of the wall band with the windows
  const SEATX = [[76, 104, 132], [200, 228, 256]], SEATW = 24, SIGNX = [63, 296];
  const rowY = (r) => Y0 + r * ROWH, rowOf = (y) => clamp(Math.floor((y - Y0) / ROWH), 0, ROWS - 1);
  let cache = null;
  function ring(b, x, y, r, ramp, sh) { const n = Math.max(12, Math.round(r * 3.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id);
    }
  }
  // a seatbelt sign: a small lamp box on the wall, lit or dead; the picture of a belt in it
  function sign(b, x, y, state) {      // state: 0 dark, 1 lit, 2 called
    const on = state > 0, ramp = state === 2 ? 'white' : 'gold';
    b.rect(x - 4, y - 5, 9, 11, 'hull', (px, py) => (py === y - 5 || px === x - 4 ? 4 : py === y + 5 || px === x + 4 ? 1 : 2), 0, 0);
    b.rect(x - 3, y - 4, 7, 9, on ? ramp : 'ash', on ? 4 : 2, 0, on ? 1 : 0);
    b.rect(x - 2, y - 1, 5, 2, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0);
    b.rect(x - 1, y - 3, 3, 1, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0); b.rect(x - 1, y + 1, 3, 1, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0);
  }
  // the world: the cabin and the night around it, drawn once
  function buildWorld() {
    const b = Buf(W, WH), R = (x, y, w, h, ramp, sh, em) => b.rect(x, y, w, h, ramp, sh, 0, em), fl = Math.floor;
    // the field: dark grass, burnt black where the wreck ploughed in, the wings lying across it
    R(0, 0, W, WH, 'field', (px, py) => (fbm(px * 0.021 + py * 0.004, 3) > 0.62 ? 2 : fbm(px * 0.013 - py * 0.009, 5) > 0.58 ? 0 : 1), 0);
    for (let k = 0; k < 90; k++) { const x = hash(k, 71) * W, y = hash(k, 72) * WH; if (x > HX0 - 20 && x < HX1 + 20) continue; R(x, y, 1 + fl(hash(k, 73) * 2), 1, 'field', 3, 0); }      // blades catching what light there is
    [[0, 330, HX0 + 6, 70, 1], [HX1 - 6, 330, W - HX1 + 6, 70, -1]].forEach(([x0, y, w, h, d]) => {      // the wings, broken, their tips dug into the ground
      b.poly([[x0, y], [x0 + w, y - 8 * (d > 0 ? 0 : 1)], [x0 + w, y + h - 6], [x0, y + h + 6 * d]], 'hull', (px, py) => (py < y + 6 ? 3 : (fl(px / 14) + fl(py / 9)) % 7 === 0 ? 1 : 2), 0, 0);
      const ex = d > 0 ? 18 : W - 18; R(ex - 8, y + 12, 16, 38, 'ash', 1, 0); R(ex - 4, y + 6, 8, 48, 'hull', 1, 0);      // the engine, torn open
    });
    for (let k = 0; k < 26; k++) { const x = hash(k, 81) * W, y = 300 + hash(k, 82) * 500, w = 3 + fl(hash(k, 83) * 9); if (x > HX0 - 12 && x < HX1 + 12) continue; R(x, y, w, 2 + fl(hash(k, 84) * 3), 'hull', hash(k, 85) > 0.5 ? 2 : 1, 0); }      // debris
    // the fuselage: skin, a wall band with a window every row, and the cabin floor
    const hull = (px, py) => (px < HX0 + 2 || px >= HX1 - 2 ? 1 : px < HX0 + 5 ? 3 : px >= HX1 - 5 ? 2 : py % 30 === 0 ? 1 : 2);
    R(HX0, 20, HX1 - HX0, YB + 44 - 20, 'hull', hull, 0);
    R(HX0 + WY, 24, HX1 - HX0 - 2 * WY, YB + 36 - 24, 'ash', (px, py) => (py < Y0 - 20 ? 1 : 2), 0);
    for (let r = 0; r < ROWS; r++) { const y = rowY(r) + 15; [HX0 + 2, HX1 - 9].forEach((x) => { b.ell(x + 3.5, y, 2.8, 4.2, 'skyA', (px, py, nx, ny) => (ny < -0.4 ? 2 : 1), 0, 0); b.rect(x + 1, y - 5, 5, 1, 'hull', 4, 0, 0); b.rect(x + 1, y + 5, 5, 1, 'hull', 1, 0, 0); }); }
    // the cockpit end: a bulkhead, the door into the dark nose
    R(HX0 + WY, 20, HX1 - HX0 - 2 * WY, Y0 - 38, 'deep', 1, 0);
    R(CX0 - 6, Y0 - 18, CX1 - CX0 + 12, 14, 'hull', (px, py) => (py === Y0 - 18 ? 4 : py >= Y0 - 6 ? 1 : fl(px / 12) % 2 ? 2 : 3), 0);
    R(AX0 - 6, Y0 - 17, AX1 - AX0 + 12, 12, 'plank', (px, py) => (px === AX0 - 6 || py === Y0 - 17 ? 4 : px === AX1 + 5 || py === Y0 - 6 ? 1 : 2), 0);
    b.ell(AX, Y0 - 12, 5, 2.5, 'skyA', 1, 0, 0); R(AX + 9, Y0 - 12, 3, 2, 'gold', 4, 0);      // its window and handle
    // the rows: the aisle carpet, three seats a side with a headrest cover and armrests, and the signs' bracket on the wall
    R(AX0, Y0 - 4, AX1 - AX0, YB - Y0 + 8, 'carpet', (px, py) => (px < AX0 + 2 ? 1 : px >= AX1 - 2 ? 1 : Math.abs(px - AX) < 2 ? 3 : 2), 0);
    for (let r = 0; r < ROWS; r++) {
      const y = rowY(r);
      SEATX.forEach((side, sd) => side.forEach((sx, k) => {
        R(sx, y + 4, SEATW, 6, 'seat', (px, py) => (py === y + 4 ? 3 : py === y + 9 ? 1 : px === sx + SEATW - 1 ? 3 : 2), 0);      // the top of the seat back
        R(sx + 7, y + 4, 10, 5, 'cream', (px, py) => (py === y + 4 ? 5 : 4), 0);                                                   // the headrest cover
        R(sx, y + 10, SEATW, 14, 'seat', (px, py) => (px === sx || px === sx + SEATW - 1 ? 0 : px === sx + 1 || px === sx + SEATW - 2 ? 3 : py === y + 10 ? 1 : py >= y + 22 ? 2 : (py - y) % 7 === 0 ? 2 : 3), 0);      // the seat pan between the armrests
        R(sx + 3, y + 20, SEATW - 6, 2, 'seat', 1, 0);
        if (hash(r * 3 + k + sd * 11, 91) > 0.72) { const mx = sx + 4 + fl(hash(r + k, 92) * 14); b.line(mx, y + 2, mx + 2, y + 14, 'cream', 3, 1, 0); b.ell(mx + 2.5, y + 15, 3, 2, 'gold', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), 0, 0); }      // an oxygen mask on its cord
        if (hash(r * 7 + k + sd * 5, 93) > 0.86) R(sx + 4, y + 12, 14, 9, 'rope', (px, py) => (py === y + 12 ? 4 : px === sx + 4 ? 1 : 2), 0);      // a bag left on the seat
        if (hash(r * 5 + k + sd * 13, 94) > 0.9) R(sx + 2, y + 11, 18, 11, 'dust', (px, py) => ((px + py) % 9 === 0 ? 3 : 4), 0);      // a blanket
      }));
      if (hash(r, 95) > 0.6) { const px0 = AX0 + 4 + fl(hash(r, 96) * 20); R(px0, y + 6 + fl(hash(r, 97) * 16), 4, 3, 'white', 4, 0); }      // papers in the aisle
      SIGNX.forEach((x) => R(x - 5, y + 9, 11, 13, 'hull', (px, py) => (py === y + 9 ? 3 : 1), 0));      // the bracket the sign sits on
    }
    // the tail: the galley bulkhead, then the hull torn open and burning
    R(CX0 - 6, YB + 4, CX1 - CX0 + 12, 14, 'hull', (px, py) => (py === YB + 4 ? 4 : py >= YB + 16 ? 1 : fl(px / 12) % 2 ? 2 : 3), 0);
    R(AX0 - 2, YB + 5, AX1 - AX0 + 4, 12, 'ash', 1, 0);
    { const pts = []; for (let x = HX0 - 6; x <= HX1 + 6; x += 6) pts.push([x, YB + 30 + hash(x, 98) * 22]); b.poly([[HX0 - 6, YB + 22], ...pts, [HX1 + 6, YB + 22]], 'hull', 1, 0, 0); }
    R(HX0 - 30, YB + 44, HX1 - HX0 + 60, WH - YB - 44, 'ash', (px, py) => (fbm(px * 0.03, 7) * 60 + YB + 90 > py ? 1 : 0), 0);
    for (let k = 0; k < 40; k++) { const x = HX0 - 10 + hash(k, 101) * (HX1 - HX0 + 20), y = YB + 40 + hash(k, 102) * 120, w = 2 + fl(hash(k, 103) * 6); R(x, y, w, 1 + fl(hash(k, 104) * 2), 'ash', hash(k, 105) > 0.5 ? 3 : 2, 0); }
    for (let k = 0; k < 90; k++) { const x = HX0 - 4 + hash(k, 111) * (HX1 - HX0 + 8), y = YB + 58 + hash(k, 112) * 70; b.ell(x, y, 3 + hash(k, 113) * 7, 2 + hash(k, 114) * 5, 'fire', hash(k, 115) > 0.6 ? 4 : hash(k, 115) > 0.3 ? 3 : 2, 0, 1); }      // embers and flame, where the tail was
    return b;
  }

  // ---------- figures, seen from above ----------
  // you: a white shirt, dark hair, arms that swing as you walk; feet at (x, y)
  function you(b, x, y, o) {
    const id = o.id, f = o.walk !== undefined ? Math.floor(o.walk * 2) & 3 : -1, sw = f < 0 ? 0 : [3, 0, -3, 0][f], br = o.breath ? 1 : 0;
    [[-1, -sw], [1, sw]].forEach(([sd, st]) => b.rect(x + sd * 3 - 1, y + 6 + st - 2, 3, 4, 'ink', 1, id));                                       // feet
    [[-1, sw], [1, -sw]].forEach(([sd, st]) => { tube(b, x + sd * 7, y + 1, x + sd * 9, y + 6 + st, 2, 1.6, 'white', 3, id); b.rect(x + sd * 9 - 1, y + 5 + st, 3, 3, 'cream', 4, id); });      // arms
    b.ell(x, y, 8, 6 + br * 0.3, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.35 ? 5 : nx * 0.5 - ny * 0.6 > -0.45 ? 4 : 3), id);      // shoulders
    b.ell(x, y - 2, 4.4, 4.2, 'wood', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.3 ? 3 : nx * 0.5 - ny * 0.6 > -0.4 ? 2 : 1), id);              // the top of the head
    b.rect(x - 1, y - 6, 2, 1, 'cream', 4, id);                                                                                                  // the forehead, facing up the aisle
    b.outline(id, true);
    if (o.flash) { const bx = b.box[id]; if (bx) for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }
  // it: a hunched dark mass folded into a seat, long arms over the armrests, a head too low; only its eyes catch the light
  function thing(b, x, y, o) {
    const id = o.id, sway = Math.sin(o.t * 1.1) * 0.5;
    [[-1, 0], [1, 1]].forEach(([sd]) => tube(b, x + sd * 5, y - 2, x + sd * 12 + sway * sd, y + 9, 1.8, 1.2, 'ink', 0, id));
    b.ell(x, y + 2, 10, 8, 'ink', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.5 ? 2 : nx * 0.5 - ny * 0.6 > -0.3 ? 1 : 0), id);
    b.ell(x + sway, y - 3, 5, 4.5, 'ink', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.4 ? 2 : 1), id);
    b.outline(id, false);
    const er = o.red ? 'red' : 'white', es = o.red ? 4 : 5;
    b.rect(x - 3 + Math.round(sway), y - 3, 2, 1, er, es, 0, 1); b.rect(x + 2 + Math.round(sway), y - 3, 2, 1, er, es, 0, 1);
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H;
    if (!cache || cache.H !== H) { const img = ctx.createImageData(W, H); cache = { H, wb: buildWorld(), fb: Buf(W, H), img, out32: new Uint32Array(img.data.buffer), rowS: new Int8Array(H), rowC: new Uint8Array(H), walk: 0, lastY: 0, lastT: 0 }; }
    const C = cache, fb = C.fb, wb = C.wb, t = sc.t, P = sc.p, it = sc.it, end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won', playing = sc.state === 'playing';
    const dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0; C.lastT = t;
    // the window on the world: the cabin fills a 640 screen; a taller screen shows more of the burning tail
    const oy = 0, rows = Math.min(H, WH);
    fb.R.set(wb.R.subarray(oy * W, (oy + rows) * W), 0); fb.S.set(wb.S.subarray(oy * W, (oy + rows) * W), 0); fb.EM.set(wb.EM.subarray(oy * W, (oy + rows) * W), 0);
    if (rows < H) { fb.R.fill(RI.ash, rows * W); fb.S.fill(0, rows * W); fb.EM.fill(0, rows * W); }
    fb.ID.fill(0); fb.L.fill(0); fb.box = {};
    // the signs, in the state of this instant: a flickering sign blinks, a called sign burns white
    const blink = Math.floor(t * 14) % 2 === 0, state = [];
    for (let r = 0; r < ROWS; r++) { const lit = sc.lit(r), fl = sc.flicker(r), called = sc.lights[r].call > 0; state[r] = lit && !(fl && blink) ? (called ? 2 : 1) : 0; SIGNX.forEach((x) => sign(fb, x, rowY(r) + 15, state[r])); }
    // the fire in the tail, breathing
    const fireK = 0.8 + 0.25 * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 11.1); fb.light(AX, YB + 100, 230, 2.2 * fireK); fb.light(AX - 70, YB + 90, 120, 1.2 * fireK); fb.light(AX + 60, YB + 95, 120, 1.2 * fireK);
    // it: in a lit row it sits in the aisle seat of its side, in plain view; in the dark only its eyes, and only when it is almost on you
    const ir = rowOf(it.y), itLit = sc.lit(ir), near = Math.abs(ir - rowOf(P.y)) <= 1;
    if (end || itLit) { const x = it.seat ? SEATX[1][0] + 12 : SEATX[0][2] + 12, y = rowY(ir) + 14; shadow(fb, x, y + 6, 11, 5); thing(fb, x, y, { id: 3, t, red: near || (end && !won) }); if (end && !won) ring(fb, x, y + 2, 20, 'red', 4); }
    else if (!it.frozen && Math.abs(it.y - P.y) < 46) { [-3, 2].forEach((dx) => fb.rect(AX + dx, Math.round(it.y) - 2, 2, 1, 'red', 4, 0, 1)); }
    // you, walking the aisle
    if (Math.abs(P.th) > 0.05) C.walk += dt * 4.5 * Math.abs(P.th);
    shadow(fb, AX, P.y + 4, 9, 4);
    you(fb, AX, Math.round(P.y), { id: 2, walk: Math.abs(P.th) > 0.05 ? C.walk : undefined, breath: Math.floor(t * 1.3) & 1, flash: sc.state === 'lost' && sc.why && sc.why.startsWith('IT') && sc.endT < 1.2 && Math.floor(t * 12) % 2 === 0 });
    // the door opening: a ring of light growing at the door
    if (sc.open > 0) { const n = Math.max(3, Math.round(sc.open / 2 * 28)); for (let i = 0; i < n; i++) { const a = -TAU / 4 + i / 28 * TAU; fb.put(AX + Math.cos(a) * 15, Y0 + 8 + Math.sin(a) * 15, 'sp3', 4, 0, 1); } }
    // the smoke from the tail: a grey tide with a ragged top, always seen
    { const sy = sc.smokeY; if (sy < H + 10) { for (let x = 0; x < W; x++) { const top = sy + Math.sin(x * 0.07 + t * 2.2) * 5 + Math.sin(x * 0.19 - t * 1.4) * 2; for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const d = y - top, i = y * W + x; if (fb.ID[i] === 2 && d < 14) continue; fb.R[i] = RI.fog; fb.S[i] = d < 2 ? 3 : d < 8 ? 2 : d < 24 ? 1 : 0; fb.EM[i] = 1; fb.ID[i] = 0; } } } }
    // light in clean steps: the row a pixel lies in decides what the dark does to it
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, ID = fb.ID, L = fb.L, o32 = C.out32, rowS = C.rowS, rowC = C.rowC;
    const dim = end ? Math.min(2, 1 + Math.floor(sc.endT * 4)) : 0;
    for (let sy = 0; sy < H; sy++) { const inCab = sy >= Y0 - 18 && sy < YB + 18; rowS[sy] = inCab ? state[rowOf(sy)] : -1; rowC[sy] = inCab ? (sy >= Y0 && sy < YB ? 1 : 2) : 0; }
    for (let sy = 0; sy < H; sy++) {
      const st = rowS[sy], zone = rowC[sy];
      for (let x = 0, i = sy * W; x < W; x++, i++) {
        const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
        const em = EM[i]; if (em === 1) { o32[i] = COL32B[r * 6 + S8[i]]; continue; }
        const s0 = em === 2 ? 0 : S8[i], inside = x >= CX0 - 8 && x < CX1 + 8; let sh, lut = COL32B;
        if (zone && inside && st > 0) { sh = s0 + (x < CX0 + 40 || x >= CX1 - 40 ? 2 : 1) + (st === 2 ? 1 : 0) - dim; if (st === 1) lut = WARM32; }      // a lit row: warm, brightest under the signs; a called row white
        else if (zone && inside && ID[i] === 2) { sh = s0 - 1 - dim; lut = COLD32; }      // you in the dark: still there, but drained
        else if (zone && inside) { sh = s0 - 2 - dim; lut = COLD32; }      // a dark row
        else { const lc = (L[i] + 0.3) | 0; sh = s0 - 2 + lc - dim; if (lc < 1) lut = COLD32; }      // the night outside, and the fire's reach
        if (em === 2) sh = 0;
        o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
      }
    }
    if (sc.shake > 0.3) { const dx = Math.round(Math.sin(t * 70) * sc.shake * 0.6), dy = Math.round(Math.cos(t * 53) * sc.shake * 0.6); if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = 0; y < H; y++) { const syy = clamp(y - dy, 0, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[syy + clamp(x - dx, 0, W - 1)]; } } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx);
  }

  // ---------- the interface: plain pixels over the picture ----------
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) { const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6); rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1], null)); }
  function ui(sc, ctx) {
    const H = sc.H, t = sc.t, playing = sc.state === 'playing', touch = sc.touch, it = sc.it, P = sc.p, my = rowOf(P.y), ir = rowOf(it.y), C = sc.C;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4', GREEN = '#aee6a0', ORANGE = '#ffb347';
    // the top strip: rows to go, the smoke, the calls, where it is or was
    fill(ctx, '#04030a', 0, 0, W, 50); fill(ctx, '#26305a', 0, 50, W, 1);
    text(ctx, `ROWS TO GO ${my}`, 10, 8, 2, PALE, null, 'left');
    text(ctx, 'SMOKE', 206, 8, 2, PALE, null, 'left'); fill(ctx, '#262038', 268, 7, 82, 12); fill(ctx, sc.smokeY - P.y < 90 ? '#ec5550' : '#8a92b4', 268, 7, Math.round(82 * clamp(1 - (sc.smokeY - Y0) / (YB + C.SMOKE0 - Y0), 0, 1)), 12);
    text(ctx, 'CALLS', 250, 28, 2, PALE, null, 'left'); for (let k = 0; k < C.CALLS; k++) fill(ctx, k < sc.calls ? '#ffffff' : '#262038', 316 + k * 12, 27, 8, 10);
    text(ctx, sc.itVisible() ? `IT SITS IN ROW ${ir + 1}` : `LAST SEEN IN ROW ${it.seenRow + 1}`, 10, 28, 2, sc.itVisible() ? RED : DIMC, null, 'left');
    // the lever, a line with a knob that follows your thumb
    if (sc.stick && playing && !window.Studio.fixed) { const s = sc.stick, k = sc.knob || s; ctx.globalAlpha = 0.45; fill(ctx, '#ffffff', s.x - 1, s.y - 46, 2, 92); dots(ctx, s.x, s.y - 46, 3, 8, 2, '#ffffff'); dots(ctx, s.x, s.y + 46, 3, 8, 2, '#ffffff'); ctx.globalAlpha = Math.abs(P.th) > 0.05 ? 0.8 : 0.5; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, P.th > 0.05 ? GREEN : P.th < -0.05 ? GOLD : '#ffffff', k.x - w, k.y + j, w * 2 + 1, 1); } ctx.globalAlpha = 1; }
    if (sc.state === 'ready') {
      panel(ctx, 40, 150, 280, 92);
      text(ctx, 'BLACK BOX', 180, 166, 5, GOLD, '#480c1c'); text(ctx, 'CHAPTER ONE', 180, 214, 2, DIMC, null);
      const y = H - 232; panel(ctx, 8, y, 344, 154);
      text(ctx, 'THE PLANE IS DOWN.', 180, y + 10, 2, RED, null); text(ctx, 'THE CABIN IS DARK.', 180, y + 28, 2, RED, null);
      ['ONLY THE SIGNS GIVE LIGHT.', 'IT MOVES IN THE DARK. FAST.', 'IN A LIT ROW IT SITS STILL.', 'TAP A ROW TO LIGHT IT. 3X.', 'SMOKE RISES. REACH THE DOOR.'].forEach((s, k) => text(ctx, s, 180, y + 52 + k * 19, 2, PALE, null));
      panel(ctx, 56, H - 66, 248, 37); text(ctx, touch ? 'TAP TO START' : 'CLICK TO START', 180, H - 58, 3, Math.sin(t * 4) > -0.3 ? GOLD : '#aa6010', null);
      return;
    }
    if (playing) {
      const rows = [], hy = Math.min(H, 640) - 44;
      if (sc.msg && sc.msg.str) rows.push([sc.msg.str, sc.msg.col]);
      else if (t < 5.5 && sc.itVisible() && it.moves === 0) rows.push([`THAT IS IT, IN ROW ${ir + 1}`, RED], ['IT ONLY MOVES IN THE DARK', PALE], [touch ? 'DRAG UP TO WALK FORWARD' : 'ARROW KEYS WALK. UP IS ON', PALE]);
      else if (!sc.firstMove) rows.push([touch ? 'DRAG UP TO WALK. SMOKE COMES' : 'PRESS UP TO WALK. SMOKE COMES', PALE]);
      else if (sc.itVisible() && ir === my) rows.push(['IT IS IN YOUR ROW. GO', RED], ['THE LIGHT HOLDS IT', PALE]);
      else if (sc.flicker(my)) rows.push(['YOUR LIGHT IS GOING. MOVE', ORANGE]);
      else if (sc.smokeY - P.y < 70) rows.push(['THE SMOKE IS ON YOU. UP', RED]);
      else if (P.y < Y0 + 14 && sc.open < C.DOOR) rows.push(['HOLD STILL AT THE DOOR', GREEN]);
      else if (!sc.itVisible() && !sc.passed && it.moves > 0 && !sc.lit(my) && t < 40) rows.push(['IN THE DARK, AND IT IS LOOSE', RED], [sc.calls > 0 ? 'FIND LIGHT, OR TAP A ROW' : 'FIND LIGHT', PALE]);
      else if (t < 12) rows.push(['IT CANNOT CROSS A LIT ROW', PALE], ['UNSEEN. A LIT ROW IS SAFE', PALE]);
      else if (sc.called === 0 && t < 24) rows.push([touch ? 'TAP ANY ROW TO LIGHT IT 2 S' : 'CLICK A ROW TO LIGHT IT 2 S', PALE], [touch ? 'YOU HAVE 3 CALLS' : 'SPACE: THE ROW AHEAD. 3 CALLS', PALE]);
      else if (!sc.itVisible() && !sc.passed && it.moves > 0 && t < 30) rows.push(['IT IS LOOSE IN THE DARK', PALE], ['WAIT IN LIGHT', PALE]);
      if (rows.length) lines(ctx, rows, hy - 18 * (rows.length - 1));
    } else if (sc.endT > 0.5) {
      const won = sc.state === 'won', y = H - 150;
      panel(ctx, 14, y - 14, 332, 146);
      text(ctx, won ? 'INTO THE COCKPIT' : 'THE CABIN KEEPS YOU', 180, y, 3, won ? GREEN : RED, null);
      text(ctx, won ? 'THE DOOR SHUTS BEHIND YOU' : sc.why, 180, y + 32, 2, '#ffffff', null);
      text(ctx, `ROWS ${ROWS - 1 - my}/${ROWS} MOVES ${it.moves} TIME ${Math.round(t)}S`, 180, y + 58, 2, PALE, null);
      if (!won) text(ctx, sc.why.startsWith('IT') ? `IT WAS IN ROW ${ir + 1}, RINGED RED` : 'TIP: THE SMOKE NEVER WAITS', 180, y + 80, 2, GOLD, null);
      if (sc.endT > 1.2) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 108, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.BBPixel = { frame, cache: () => cache };
})();
