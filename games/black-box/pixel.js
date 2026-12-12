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
    b.rect = (x, y, w, h, ramp, sh, id, em) => { for (let py = Math.max(b.band ? b.band[0] : 0, Math.round(y)); py < Math.min(b.band ? b.band[1] : H, Math.round(y + h)); py++) for (let px = Math.max(0, Math.round(x)); px < Math.min(W, Math.round(x + w)); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em); };
    // ellipse; sh(px, py, nx, ny) gets the normalised position inside the shape
    b.ell = (cx, cy, rx, ry, ramp, sh, id, em) => {
      for (let py = Math.max(0, Math.floor(cy - ry)); py <= Math.min(H - 1, Math.ceil(cy + ry)); py++) for (let px = Math.max(0, Math.floor(cx - rx)); px <= Math.min(W - 1, Math.ceil(cx + rx)); px++) {
        const nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry; if (nx * nx + ny * ny > 1) continue;
        b.put(px, py, ramp, sh === undefined ? lit3(nx, ny) : typeof sh === 'function' ? sh(px, py, nx, ny) : sh, id, em);
      }
    };
    b.poly = (pts, ramp, sh, id, em) => {
      const ys = pts.map((p) => p[1]);
      for (let py = Math.max(0, Math.floor(Math.min(...ys))); py <= Math.min(H - 1, Math.ceil(Math.max(...ys))); py++) {
        const Y = py + 0.5, hits = [];
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if ((yi > Y) !== (yj > Y)) hits.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
        hits.sort((a, c) => a - c);
        for (let k = 0; k + 1 < hits.length; k += 2) for (let px = Math.max(0, Math.ceil(hits[k] - 0.5)); px <= Math.min(W - 1, Math.floor(hits[k + 1] - 0.5)); px++) b.put(px, py, ramp, typeof sh === 'function' ? sh(px, py) : sh, id, em);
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
  // The cabin of a crashed airliner, roof torn off, seen from straight above. Sixteen rows of three-and-three seats facing the cockpit,
  // the aisle up the middle, the cockpit door at the top, the torn tail burning below. The world is drawn once at each of five scales
  // (1x to 2.5x; no pixel is ever stretched). The run opens on the whole cabin; when you first move, the view steps in to a close-up
  // that follows you; when the run ends it holds the moment close, then steps back out. A column of the sixteen signs on the right edge
  // keeps every row readable in the close-up. The last pass lights every pixel by the row it lies in: a lit row is warm, brightest at
  // its two signs on the aisle; a dark row is what your eyes make of the dark, drained and blue.
  Object.assign(RAMP, {
    seat: ['#0a1428', '#102446', '#183868', '#22508e', '#3070b4', '#4c94d4'],       // the seat fabric, a deep airline blue
    hull: ['#141418', '#222228', '#34343c', '#4a4a54', '#66666e', '#8a8a92'],       // the fuselage skin, armrests, brackets
    carpet: ['#180c10', '#2a141a', '#3e1e26', '#542a34', '#6a3a44', '#845058'],     // the aisle carpet
    ash: ['#0a0a0c', '#141416', '#202024', '#2e2e34', '#404048', '#56565e'],        // the cabin floor under the seats, char, burnt ground
    field: ['#060a06', '#0c140a', '#121e10', '#1a2a16', '#243820', '#30482a'],      // the field outside at night
    smoke: ['#18120f', '#261d18', '#382b23', '#4c3c30', '#66523f', '#846c52'],      // the smoke: warm grey-brown, a burning plane's (the cold 'fog' read as water)
  });
  NAMES.length = 0; Object.keys(RAMP).forEach((k, i) => { NAMES.push(k); RI[k] = i; });
  const COL32B = new Uint32Array(NAMES.length * 6), COLD32 = new Uint32Array(NAMES.length * 6), WARM32 = new Uint32Array(NAMES.length * 6);      // warm: the same colours under the amber of the signs
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16);
    COL32B[i * 6 + s] = ((255 << 24) | (bl << 16) | (g << 8) | r) >>> 0;
    const l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.74;      // what your eyes make of the dark: every colour again, drained and blue
    const R = Math.round(r * (1 - m) + l * 0.46 * m) + 7, G = Math.round(g * (1 - m) + l * 0.62 * m) + 10, B = Math.min(255, Math.round(bl * (1 - m) + Math.min(255, l * 0.98 + 8) * m) + 22);      // + a floor of deep navy: no pure black in the night
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
    const wr = Math.round(r + (255 - r) * 0.16), wg = Math.round(g + (196 - g) * 0.1), wb2 = Math.round(bl * 0.84);
    WARM32[i * 6 + s] = ((255 << 24) | (wb2 << 16) | (wg << 8) | wr) >>> 0;
  }));
  const TAU = Math.PI * 2, W = 360, WH = 820;
  // shade tables made once: for each cast (0 plain, 1 warm, 2 cold) and each shift of -6..+6 steps, the colour of every ramp and shade;
  // the lighting pass then colours a pixel with a single read
  const SHT = [COL32B, WARM32, COLD32].map((lut) => { const out = []; for (let off = -6; off <= 6; off++) { const T = new Uint32Array(NAMES.length * 6); for (let r = 0; r < NAMES.length; r++) for (let q = 0; q < 6; q++) { const v = q + off; T[r * 6 + q] = lut[r * 6 + (v < 0 ? 0 : v > 5 ? 5 : v)]; } out.push(T); } return out; });
  const sht = (cast, off) => SHT[cast][(off < -6 ? -6 : off > 6 ? 6 : off) + 6];
  const DARK = -1;      // how many shade steps a dark row sits below its colours (was -2: on a phone half the screen read as black)
  const ROWS = 16, ROWH = 30, Y0 = 76, YB = Y0 + ROWS * ROWH, AX = 180, CX0 = 70, CX1 = 290, AX0 = 164, AX1 = 196;      // the same cabin as game.js
  const HX0 = 52, HX1 = 308, WY = 8;      // the hull's outer skin, and the thickness of the wall band with the windows
  const SEATX = [[76, 104, 132], [204, 232, 260]], SEATW = 24, SIGNX = [160, 200];      // two blocks of three, 8 units from the aisle each side; a sign at each end of a row, on the aisle
  const ITX = [SEATX[0][2] + 12, SEATX[1][0] + 12];                                     // where it sits: the aisle seat of its side
  const SCALES = [1, 1.375, 1.75, 2.125, 2.5], STEP = 0.11, LOOK = 0.66, HUD = 50;     // the zoom's steps and pace; where you stand on the screen in the close-up
  const rowY = (r) => Y0 + r * ROWH, rowOf = (y) => clamp(Math.floor((y - Y0) / ROWH), 0, ROWS - 1);
  const table = (seed, lo, hi) => { const n = Math.ceil((hi - lo) * 1000) + 2, T = new Float32Array(n); for (let i = 0; i < n; i++) T[i] = fbm(lo + i / 1000, seed); return (v) => T[clamp(Math.round((v - lo) * 1000), 0, n - 1)]; };
  const FBM3 = table(3, -1, 12), FBM5 = table(5, -9, 6), FBM7 = table(7, -1, 12);      // the field's two noises and the burnt ground's edge
  let cache = null;
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id, em) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.max(0, Math.floor(Math.min(y0, y1) - m)); py <= Math.min(b.H - 1, Math.ceil(Math.max(y0, y1) + m)); py++) for (let px = Math.max(0, Math.floor(Math.min(x0, x1) - m)); px <= Math.min(b.W - 1, Math.ceil(Math.max(x0, x1) + m)); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const s = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), id, em);
    }
  }
  function ring(b, x, y, r, ramp, sh) { const n = Math.max(12, Math.ceil(r * TAU * 1.5));      // enough points for an unbroken line (r * 3.2 left a gap every 2 px: a dotted ring)
    for (let i = 0; i < n; i++) { const a = i / n * TAU; b.put(x + Math.cos(a) * r, y + Math.sin(a) * r, ramp, sh, 0, 1); } }
  function shadow(b, x, y, rx, ry) { for (let py = Math.ceil(y - ry); py <= y + ry; py++) { if (py < 0 || py >= b.H) continue; for (let px = Math.ceil(x - rx); px <= x + rx; px++) { if (px < 0 || px >= b.W) continue; const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.ID[i] === 0 && b.EM[i] === 0 && b.S[i] > 0) b.S[i] -= 1; } } }
  // a drawing kit for one scale: world units in, pixels out. (ox, oy) is the pixel of world (0, 0); K pixels to a world unit
  function kit(b, ox, oy, K) {
    const X = (x) => ox + x * K, Y = (y) => oy + y * K, rx = Math.round;
    const rect = (x, y, w, h, ramp, sh, id, em) => { const x0 = rx(X(x)), y0 = rx(Y(y)); b.rect(x0, y0, Math.max(1, rx(X(x + w)) - x0), Math.max(1, rx(Y(y + h)) - y0), ramp, sh, id, em); };
    const wx = (px) => (px + 0.5 - ox) / K, wy = (py) => (py + 0.5 - oy) / K;
    return {
      b, K, X, Y, rect, wx, wy,
      ell: (x, y, erx, ery, ramp, sh, id, em) => b.ell(X(x), Y(y), erx * K, ery * K, ramp, sh, id, em),
      line: (x0, y0, x1, y1, ramp, sh, t, id, em) => b.line(X(x0), Y(y0), X(x1), Y(y1), ramp, sh, Math.max(1, Math.round(t * K)), id, em),
      tube: (x0, y0, x1, y1, w0, w1, ramp, base, id, em) => tube(b, X(x0), Y(y0), X(x1), Y(y1), w0 * K, w1 * K, ramp, base, id, em),
      poly: (pts, ramp, sh, id, em) => b.poly(pts.map(([x, y]) => [X(x), Y(y)]), ramp, sh, id, em),
      light: (x, y, r, s) => b.light(X(x), Y(y), r * K, s),
      ring: (x, y, r, ramp, sh) => ring(b, X(x), Y(y), r * K, ramp, sh),
      shadow: (x, y, srx, sry) => shadow(b, X(x), Y(y), srx * K, sry * K),
      // one-pixel lines at every multiple of p world units, whatever the scale
      seamX: (px, p) => Math.floor(wx(px) / p) !== Math.floor(wx(px + 1) / p), seamY: (py, p) => Math.floor(wy(py) / p) !== Math.floor(wy(py + 1) / p),
      // the first or last pixel of a rect drawn from world (x, y, w, h)
      top: (py, y) => py === rx(Y(y)), bot: (py, y, h) => py === rx(Y(y + h)) - 1, left: (px, x) => px === rx(X(x)), right: (px, x, w) => px === rx(X(x + w)) - 1,
    };
  }

  // ---------- the world, drawn once at scale K ----------
  function buildWorld(K) { const it = buildSteps(K); for (;;) { const r = it.next(); if (r.done) return r.value; } }
  function* buildSteps(K) {      // the world at scale K, drawn in steps: the frame can draw a few steps at a time, so the start screen never freezes
    // one screen wide, centred on the aisle: the camera never moves sideways, so nothing outside this band is ever seen at this scale
    const ox = Math.round(AX * K - W / 2), BW = W, BH = Math.ceil(WH * K), b = Buf(BW, BH), g = kit(b, -ox, 0, K), fl = Math.floor, big = K >= 1.75;
    const { rect: R, wx, wy } = g;
    // the field: dark grass, burnt black where the wreck ploughed in, the wings lying across it
    for (let y0 = 0; y0 < BH; y0 += 96) { b.band = [y0, y0 + 96];
      R(0, 0, W, WH, 'field', (px, py) => { const x = wx(px), y = wy(py); return FBM3(x * 0.021 + y * 0.004) > 0.62 ? 2 : FBM5(x * 0.013 - y * 0.009) > 0.58 ? 0 : 1; });
      yield; } b.band = null;
    for (let k = 0; k < 140; k++) { const x = hash(k, 71) * W, y = hash(k, 72) * WH; if (x > HX0 - 20 && x < HX1 + 20) continue; g.line(x, y, x + 1 + hash(k, 73) * 2, y - 2 - hash(k, 74) * 2, 'field', 3, 1 / K); }      // blades catching what light there is
    { const y = 300, x = 120 + 0; g.poly([[HX0, y + 30], [HX0, y + 6], [x - 60, y + 2], [x - 40, y + 40]], 'ash', 1); g.poly([[HX1, y + 30], [HX1, y + 6], [W - x + 60, y + 2], [W - x + 40, y + 40]], 'ash', 1); }      // the burnt ground where the wings broke off
    [[0, 330, HX0 + 6, 70, 1], [HX1 - 6, 330, W - HX1 + 6, 70, -1]].forEach(([x0, y, w, h, d]) => {      // the wings, broken, their tips dug into the ground
      g.poly([[x0, y], [x0 + w, y - 8 * (d > 0 ? 0 : 1)], [x0 + w, y + h - 6], [x0, y + h + 6 * d]], 'hull', (px, py) => (wy(py) < y + 6 ? 3 : g.seamX(px, 14) || g.seamY(py, 9) ? 1 : 2));
      const ex = d > 0 ? 18 : W - 18; R(ex - 8, y + 12, 16, 38, 'ash', 1); R(ex - 4, y + 6, 8, 48, 'hull', (px, py) => (g.left(px, ex - 4) ? 3 : g.seamY(py, 6) ? 0 : 1));      // the engine, torn open
    });
    for (let k = 0; k < 26; k++) { const x = hash(k, 81) * W, y = 300 + hash(k, 82) * 500, w = 3 + fl(hash(k, 83) * 9); if (x > HX0 - 12 && x < HX1 + 12) continue; R(x, y, w, 2 + fl(hash(k, 84) * 3), 'hull', (px, py) => (g.top(py, y) ? 3 : hash(k, 85) > 0.5 ? 2 : 1)); }      // debris
    yield;
    // the fuselage: skin with a seam every row, a wall band with a window every row, and the cabin floor
    for (let y0 = 0; y0 < BH; y0 += 96) { b.band = [y0, y0 + 96];
      R(HX0, 20, HX1 - HX0, YB + 44 - 20, 'hull', (px, py) => { const x = wx(px); return x < HX0 + 2 || x >= HX1 - 2 ? 1 : x < HX0 + 5 ? 3 : x >= HX1 - 5 ? 2 : g.seamY(py, 30) ? 1 : 2; });
      yield; } b.band = null;
    for (let y0 = 0; y0 < BH; y0 += 96) { b.band = [y0, y0 + 96];
      R(HX0 + WY, 24, HX1 - HX0 - 2 * WY, YB + 36 - 24, 'ash', (px, py) => (wy(py) < Y0 - 20 ? 1 : big && (g.seamX(px, 12) || g.seamY(py, 15)) ? 1 : 2));      // floor panels
      yield; } b.band = null;
    for (let r = 0; r < ROWS; r++) { const y = rowY(r) + 15; [HX0 + 2, HX1 - 9].forEach((x) => { g.ell(x + 3.5, y, 2.8, 4.2, 'skyA', (px, py, nx, ny) => (ny < -0.4 ? 2 : 1)); R(x + 1, y - 5, 5, 1, 'hull', 4); R(x + 1, y + 5, 5, 1, 'hull', 1); }); }
    yield;
    // the cockpit end: a bulkhead, the door into the dark nose
    R(HX0 + WY, 20, HX1 - HX0 - 2 * WY, Y0 - 38, 'deep', 1);
    R(CX0 - 6, Y0 - 18, CX1 - CX0 + 12, 14, 'hull', (px, py) => (g.top(py, Y0 - 18) ? 4 : wy(py) >= Y0 - 6 ? 1 : g.seamX(px, 12) ? 1 : fl(wx(px) / 12) % 2 ? 2 : 3));
    yield;
    // the rows: the aisle carpet, three seats a side facing the cockpit, armrests between them, the sign mounts on the aisle
    R(AX0, Y0 - 4, AX1 - AX0, YB - Y0 + 8, 'carpet', (px, py) => { const x = wx(px); return x < AX0 + 2 || x >= AX1 - 2 ? 1 : Math.abs(x - AX) < 2 ? 3 : 2; });
    for (let r = 0; r < ROWS; r++) {
      if (r % 3 === 2) yield;
      const y = rowY(r), burnt = r >= 12;
      SEATX.forEach((side, sd) => {
        side.forEach((sx, k) => {
          const h = hash(r * 3 + k + sd * 11, 91);
          R(sx + 1, y + 5, SEATW - 2, 14, 'seat', (px, py) => (g.top(py, y + 5) ? 3 : wy(py) > y + 17.5 ? 1 : big && g.seamY(py, 6) && wy(py) > y + 8 ? 1 : 2));      // the cushion, its front edge catching light
          R(sx, y + 19, SEATW, 7, 'seat', (px, py) => (g.top(py, y + 19) ? 4 : g.bot(py, y + 19, 7) ? 0 : g.left(px, sx) || g.right(px, sx, SEATW) ? 2 : 3));      // the seat back, behind the cushion
          R(sx + 6, y + 20, 12, 5, 'cream', (px, py) => (g.top(py, y + 20) ? 5 : 4));                                                                   // the headrest cover
          if (K >= 1.3 && h < 0.72) { R(sx + 3, y + 12.5, 7.5, 1.1, 'dust', 3); R(sx + 13.5, y + 12.5, 7.5, 1.1, 'dust', 3); R(sx + 10, y + 12, 4, 2.2, 'white', 4); }      // the seatbelt, buckled across an empty seat
          if (h > 0.72) { g.line(sx + 12, y + 2, sx + 9 + hash(r + k, 92) * 6, y + 9, 'cream', 3, 0.6); g.ell(sx + 9 + hash(r + k, 92) * 6, y + 10.5, 3, 2.2, 'gold', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3)); }      // an oxygen mask, fallen onto the seat on its tube
          if (hash(r * 7 + k + sd * 5, 93) > 0.86) R(sx + 4, y + 7, 14, 9, 'rope', (px, py) => (g.top(py, y + 7) ? 4 : g.left(px, sx + 4) ? 1 : 2));         // a bag left on the seat
          if (hash(r * 5 + k + sd * 13, 94) > 0.9) R(sx + 2, y + 6, 18, 11, 'dust', (px, py) => (g.top(py, y + 6) ? 4 : big && g.seamX(px, 4.5) ? 3 : 4));       // a blanket
          if (burnt && hash(r * 11 + k + sd * 3, 96) > 0.45) g.ell(sx + 6 + hash(r, k + 97) * 12, y + 11 + hash(k, r + 98) * 8, 4 + hash(r, k) * 4, 3 + hash(k, r) * 3, 'ash', (px, py, nx, ny) => (nx * nx + ny * ny > 0.55 ? 2 : 1));      // char, near the fire
        });
        const bx0 = side[0];
        for (let i = 0; i <= 3; i++) R(bx0 + 24 * i - 1.5, y + 7, 3, 14, 'hull', (px, py) => (g.top(py, y + 7) ? 4 : g.right(px, bx0 + 24 * i - 1.5, 3) ? 2 : 3));      // armrests
      });
      SIGNX.forEach((x) => R(x - 4, y + 9, 8, 12, 'hull', (px, py) => (g.top(py, y + 9) ? 3 : 1)));      // the mount a sign sits on
      if (!burnt) for (let j = 0; j < 3; j++) [AX0 + 1.2, AX1 - 2.4].forEach((x) => R(x, y + 4 + j * 10, 1.2, 1.2, 'sp3', 3, 0, 1));      // the floor path lights, on their batteries: a pale green line up the aisle to the door
      if (hash(r, 95) > 0.6) { const px0 = AX0 + 4 + fl(hash(r, 96) * 20), py0 = y + 6 + fl(hash(r, 97) * 16); R(px0, py0, 4, 3, 'white', (px, py) => (g.top(py, py0) ? 5 : 4)); }      // papers in the aisle
    }
    yield;
    // the tail: the galley bulkhead, then the hull torn open, burning
    R(CX0 - 6, YB + 4, CX1 - CX0 + 12, 14, 'hull', (px, py) => (g.top(py, YB + 4) ? 4 : wy(py) >= YB + 16 ? 1 : g.seamX(px, 12) ? 1 : fl(wx(px) / 12) % 2 ? 2 : 3));
    R(AX0 - 2, YB + 5, AX1 - AX0 + 4, 12, 'ash', 1);
    { const pts = []; for (let x = HX0 - 6; x <= HX1 + 6; x += 6) pts.push([x, YB + 30 + hash(x, 98) * 22]); g.poly([[HX0 - 6, YB + 22], ...pts, [HX1 + 6, YB + 22]], 'hull', (px, py) => (g.seamX(px, 6) ? 0 : 1)); }      // the torn edge
    R(HX0 - 30, YB + 44, HX1 - HX0 + 60, WH - YB - 44, 'ash', (px, py) => (FBM7(wx(px) * 0.03) * 60 + YB + 90 > wy(py) ? 1 : 0));
    for (let k = 0; k < 40; k++) { const x = HX0 - 10 + hash(k, 101) * (HX1 - HX0 + 20), y = YB + 40 + hash(k, 102) * 120, w = 2 + fl(hash(k, 103) * 6); R(x, y, w, 1 + fl(hash(k, 104) * 2), 'ash', hash(k, 105) > 0.5 ? 3 : 2); }
    b.L = null; b.ID = null;      // the world keeps only colour, shade and glow; light and ids live in the frame
    return { wb: b, BW, BH, ox };
  }

  // ---------- figures, seen from above (world units; g carries the scale) ----------
  // you: a white shirt, dark hair, arms that swing as you walk, facing up the aisle; feet at (x, y)
  function you(g, x, y, o) {
    // a person, not a token: the stride is a smooth cycle (feet and arms against each other, the shoulders swaying with each step), the back rises with each breath
    // (faster and deeper when afraid or in smoke), a cough doubles you forward, in smoke one arm holds a sleeve over the mouth, the head turns to look at it, the hull's lurch moves you
    const id = o.id, big = g.K >= 1.75, walking = o.walk !== undefined, ph = walking ? o.walk * Math.PI : 0, sw = walking ? 3 * Math.sin(ph) : 0, br = o.br || 0, cg = o.cough || 0;
    // turned the way you walk (o.face, 0 = up the aisle, clockwise): every part is placed in your own frame (x right, y back) and turned with you
    const fa = o.face || 0, ca = Math.cos(fa), sa = Math.sin(fa), cx = x + (o.lurch || 0), cy = y;
    const P = (lx, ly) => [cx + lx * ca - ly * sa, cy + lx * sa + ly * ca];
    const E = (lx, ly, rx, ry, ramp, sh) => { const [qx, qy] = P(lx, ly); g.ell(qx, qy, Math.sqrt((rx * ca) ** 2 + (ry * sa) ** 2), Math.sqrt((rx * sa) ** 2 + (ry * ca) ** 2), ramp, sh, id); };
    const T = (ax, ay, bx, by, w0, w1, ramp, sh) => { const [p0, q0] = P(ax, ay), [p1, q1] = P(bx, by); g.tube(p0, q0, p1, q1, w0, w1, ramp, sh, id); };
    const Ln = (ax, ay, bx, by, ramp, sh, w) => { const [p0, q0] = P(ax, ay), [p1, q1] = P(bx, by); g.line(p0, q0, p1, q1, ramp, sh, w, id); };
    const sway = walking ? 0.35 * Math.sin(ph) : 0, yb = -0.9 * cg;      // the shoulders sway with each step; a cough doubles you forward
    [[-1, -sw], [1, sw]].forEach(([sd, st]) => E(sd * 3, 5 + st, 1.6, 2.2, 'ink', 1));                                                                // shoes, stepping
    [[-1, sw], [1, -sw]].forEach(([sd, st]) => { if (sd > 0 && o.mouth) return; T(sway + sd * 7, yb + 1, sway + sd * 8.6, yb + 6 + st, 2, 1.6, 'white', 3); E(sway + sd * 8.8, yb + 6.6 + st, 1.4, 1.4, 'cream', 4); });      // arms, swinging against the step
    E(sway, yb, 8, 6 + br, 'white', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.35 ? 5 : l > -0.45 ? 4 : 3; });              // shoulders and back
    if (big) { Ln(sway, yb + 1, sway, yb + 5.5, 'white', 2, 0.5); Ln(sway - 3, yb - 4.5, sway, yb - 3, 'white', 2, 0.5); Ln(sway + 3, yb - 4.5, sway, yb - 3, 'white', 2, 0.5); }      // the back seam and the collar
    E(sway, yb - 2, 4.4, 4.2, 'wood', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.3 ? 3 : l > -0.4 ? 2 : 1; });                // the top of the head
    if (big) { Ln(sway - 1.5, yb - 5, sway - 2.5, yb + 0.5, 'wood', 3, 0.4); Ln(sway + 1, yb - 5.5, sway + 2, yb, 'wood', 1, 0.4); }                 // hair, combed back
    const la = o.look || 0, [bx, by] = P(sway + Math.sin(la) * 3.9, yb - 2 - Math.cos(la) * 3.9); g.rect(bx - 1, by - 0.5, 2, 1, 'cream', 4, id);      // the brow: the way you walk, or turned to where it is
    if (o.mouth) { T(sway + 7, yb + 0.5, sway + 2.4, yb - 5.6, 2, 1.6, 'white', 3); E(sway + 1.8, yb - 6.2, 1.5, 1.4, 'cream', 4); }               // a sleeve held over the mouth against the smoke
    g.b.outline(id, true);
    if (o.flash) { const b = g.b, bx = b.box[id]; if (bx) for (let py = bx[1]; py <= bx[3]; py++) for (let px = bx[0]; px <= bx[2]; px++) { const i = py * b.W + px; if (b.ID[i] === id && b.EM[i] !== 2) { b.R[i] = RI.red; b.S[i] = Math.max(2, b.S[i]); b.EM[i] = 1; } } }
  }
  // it, in a seat: a hunched dark mass sunk into the aisle seat, long arms along the armrests, its head tipped back on the headrest,
  // looking straight up at you. The light of the row does not touch it (drawn as its own dark, em 1): a hole in the warm band, two pale eyes.
  function thingSeated(g, x, y, o) {
    const id = o.id, big = g.K >= 1.75, sway = Math.sin(o.t * 1.1) * 0.4, er = o.red ? 'red' : 'white', es = o.red ? 4 : 5, E = 1;
    [-1, 1].forEach((sd) => g.ell(x + sd * 4, y - 6, 3.6, 4.2, 'ink', (px, py, nx, ny) => (ny < -0.4 ? 2 : 1), id, E));                                  // knees, forward
    [-1, 1].forEach((sd) => { g.tube(x + sd * 8, y + 1, x + sd * 11.5, y - 9 + sway * sd, 1.9, 1.3, 'ink', 0, id, E); if (big) for (let k = -1; k <= 1; k++) g.tube(x + sd * 11.5, y - 9 + sway * sd, x + sd * (11 + k * 1.2), y - 12.5 + sway * sd, 0.5, 0.35, 'ink', 0, id, E); });      // arms along the armrests, long fingers curled over their ends
    g.ell(x, y + 1, 10, 6.5, 'ink', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.5 ? 2 : l > -0.3 ? 1 : 0; }, id, E);             // the body, sunk into the seat
    if (big) for (let k = -2; k <= 2; k++) g.ell(x + k * 2.2, y + 1 - Math.abs(k) * 0.4, 0.9, 0.7, 'ink', 2, id, E);                                       // the spine standing out under the skin
    g.ell(x + sway, y + 6, 5, 4.4, 'ink', (px, py, nx, ny) => (nx * 0.5 - ny * 0.6 > 0.4 ? 2 : 1), id, E);                                               // the head, tipped back
    g.b.outline(id, false);
    if (big) g.ell(x + sway, y + 6.2, 3.4, 2.4, 'ink', 3, 0, E);                                                                                         // the face, a shade too pale
    g.rect(x - 2.6 + sway, y + 5.2, 1.6, 1, er, es, 0, 1); g.rect(x + 1 + sway, y + 5.2, 1.6, 1, er, es, 0, 1);                                         // the eyes, looking up
    if (big) g.rect(x - 1.2 + sway, y + 7.8, 2.4, 0.5, 'ink', 0, 0, E);
  }
  // it, risen: in the aisle, over you, arms round you, its face bent down to yours. Drawn a few shades lighter than in its seat,
  // so the dark of the row leaves it a shape (shoulders, spine, a face too pale) and not a hole
  function thingRisen(g, x, y, o) {
    const id = o.id, big = g.K >= 1.75;
    [-1, 1].forEach((sd) => { g.tube(x + sd * 9, y - 10, x + sd * 10.5, y + 1, 2.2, 1.7, 'ink', 2, id); g.tube(x + sd * 10.5, y + 1, x + sd * 5.5, y + 7, 1.7, 1.1, 'ink', 2, id); if (big) for (let k = -1; k <= 1; k++) g.tube(x + sd * 5.5, y + 7, x + sd * (3.4 - k * 0.9), y + 8.6 + k * 0.7, 0.55, 0.35, 'ink', 3, id); });      // arms down round you, fingers closing on you
    g.ell(x, y - 11, 11.5, 7, 'ink', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.45 ? 4 : l > -0.35 ? 3 : 2; }, id);             // the back, bent over you
    [-1, 1].forEach((sd) => g.ell(x + sd * 6.5, y - 12.5, 3.4, 2.6, 'ink', (px, py, nx, ny) => (nx * sd > 0.2 || ny < -0.3 ? 4 : 3), id));           // shoulder blades
    if (big) for (let k = 0; k < 5; k++) g.ell(x, y - 16 + k * 2.2, 0.9, 0.8, 'ink', 4, id);                                                            // the spine
    g.ell(x, y - 4.2, 5, 4.4, 'ink', (px, py, nx, ny) => (ny > 0.25 ? 4 : 3), id);                                                                       // the head, bowed to yours
    g.b.outline(id, false);
    g.ell(x, y - 2.6, 3.4, 2.2, 'cream', 1, 0, 0);                                                                                                        // the face, too pale, lit by nothing
    g.rect(x - 2.8, y - 3, 1.7, 1.1, 'red', 4, 0, 1); g.rect(x + 1.1, y - 3, 1.7, 1.1, 'red', 4, 0, 1);
    if (big) g.rect(x - 1.6, y - 1.1, 3.2, 0.6, 'ink', 0, 0, 0);
  }
  // a seatbelt sign: a lamp box on the aisle end of a row with a belt in it, dead, amber, or white when you called it
  function sign(g, x, y, state) {
    const on = state > 0, ramp = state === 2 ? 'white' : 'gold', R = g.rect;
    R(x - 3.5, y - 5, 7, 10, 'hull', (px, py) => (g.top(py, y - 5) || g.left(px, x - 3.5) ? 4 : g.bot(py, y - 5, 10) || g.right(px, x - 3.5, 7) ? 1 : 2));
    R(x - 2.5, y - 4, 5, 8, on ? ramp : 'ash', on ? 4 : 2, 0, on ? 1 : 0);
    R(x - 1.5, y - 0.5, 3, 1.2, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0);                                                         // the belt
    R(x - 0.5, y - 2.8, 1, 1, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0); R(x - 0.5, y + 1.6, 1, 1, on ? ramp : 'ash', on ? 5 : 3, 0, on ? 1 : 0);
  }

  // the two signs of row r in state s at scale K, as the list of pixels they put down (drawn at their true place, so every pixel matches)
  function signPatch(K, ox, r, s) {
    const key = K + ':' + r + ':' + s; let p = cache.patches[key]; if (p) return p;
    const top = Math.floor((rowY(r) + 15 - 6) * K), h = Math.ceil(12 * K) + 2, b = Buf(W, h); b.R.fill(-2);
    const g = kit(b, -ox, -top, K); SIGNX.forEach((x) => sign(g, x, rowY(r) + 15, s));
    const idx = [], R = [], S = [], E = []; for (let i = 0; i < W * h; i++) if (b.R[i] !== -2) { idx.push(i); R.push(b.R[i]); S.push(b.S[i]); E.push(b.EM[i]); }
    p = { top, h, idx: Int32Array.from(idx), R: Int8Array.from(R), S: Int8Array.from(S), EM: Uint8Array.from(E) }; cache.patches[key] = p; return p;
  }
  // one row of the world (pixel row wr at scale K) with its signs, coloured for the light state st and nothing moving through it; kept once made
  // the light, in clean steps: a code per row and, near a row's edges, per line of pixels. 0 dark (cold), 1-3 the warm steps a light fades through and spills
  // over a row's edge with, 4 a lit row, 5 a called row (white). Far and near are the two tables of a row: away from the aisle's signs, and near them.
  const CODE_F = [[2, DARK], [1, -2], [1, -1], [1, 0], [1, 1], [0, 2]], CODE_N = [[2, DARK], [1, -2], [1, -1], [1, 1], [1, 2], [0, 3]];
  const codeT = (c, dim) => { const f = CODE_F[c], n = CODE_N[c]; return [sht(f[0], f[1] - dim), sht(n[0], n[1] - dim), sht(f[0], -6), f[0]]; };
  function keptRow(kept, Wd, K, wr, st, zone, colIn, colNear) {      // st: the light code of this line of pixels (-1 outside the cabin)
    const key = wr * 8 + st + 1; let row = kept.get(key); if (row) return row;
    cache.misses = (cache.misses || 0) + 1;      // rows coloured afresh (the tools count them)
    row = new Uint32Array(W); const R = new Int8Array(W), S = new Int8Array(W), E = new Uint8Array(W);
    if (wr < Wd.BH) { const o = wr * Wd.BW; R.set(Wd.wb.R.subarray(o, o + W)); S.set(Wd.wb.S.subarray(o, o + W)); E.set(Wd.wb.EM.subarray(o, o + W)); } else { R.fill(RI.ash); }
    const w = (wr + 0.5) / K;
    if (w >= Y0 && w < YB) { const r = rowOf(w), pt = signPatch(K, Wd.ox, r, cache.lastState[r]); const ly = wr - pt.top; if (ly >= 0 && ly < pt.h) for (let j = 0; j < pt.idx.length; j++) { const pi = pt.idx[j]; if (((pi / W) | 0) !== ly) continue; const x = pi % W; R[x] = pt.R[j]; S[x] = pt.S[j]; E[x] = pt.EM[j]; } }
    const CT = zone ? codeT(Math.max(0, st), 0) : null, Tfar = zone ? CT[0] : null, Tnear = zone ? CT[1] : null, Tline = zone ? CT[2] : null;
    for (let x = 0; x < W; x++) {
      const r = R[x]; if (r < 0) { row[x] = 0xff000000; continue; }
      const em = E[x]; if (em === 1) { row[x] = COL32B[r * 6 + S[x]]; continue; }
      const k = r * 6 + S[x];
      if (zone && colIn[x]) { row[x] = em === 2 ? Tline[k] : colNear[x] ? Tnear[k] : Tfar[k]; continue; }
      const sh = em === 2 ? 0 : S[x] + DARK; row[x] = COLD32[r * 6 + (sh < 0 ? 0 : sh)];      // the night outside the hull: as far below its colours as a dark row (it was a step darker: a quarter of the start screen read as black)
    }
    if (kept.size > 6000) { let n = 0; for (const k of kept.keys()) { kept.delete(k); if (++n >= 1500) break; } }      // fading lights pass through more codes than before: keep the memory bounded (6000 rows of 360 px is about 9 MB) by forgetting the oldest rows, never all at once (that froze a frame)
    kept.set(key, row); return row;
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = sc.H;
    if (!cache || cache.H !== H) { const img = ctx.createImageData(W, H); cache = { H, face: 0, fear: 0, hb: 0.85, brP: 0, coughNext: null, coughT: -9, hbT: -9, lookA: 0, gT: 99, gS: 0, worlds: {}, built: 0, fb: Buf(W, H), img, dirty: new Uint8Array(H), rowCache: {}, patches: {}, out32: new Uint32Array(img.data.buffer), rowS: new Int8Array(H), rowC: new Uint8Array(H), colIn: new Uint8Array(W), colNear: new Uint8Array(W), walk: 0, lastT: 0, level: 0, zoom: null, zoomed: false, prevState: '', cam: null }; }
    STRIP.h = clamp(Math.floor((H - 170) / ROWS), 20, 30);      // the column's lamps: as tall as this screen allows
    const C = cache, fb = C.fb, t = sc.t, P = sc.p, it = sc.it, end = sc.state === 'won' || sc.state === 'lost', won = sc.state === 'won', playing = sc.state === 'playing';
    const caught = sc.state === 'lost' && sc.why && sc.why.startsWith('IT');
    if (t < C.lastT) { C.level = 0; C.zoom = null; C.zoomed = false; C.prevState = ''; C.cam = null; C.goT = null; C.hintKey = null; C.fear = 0; C.hb = 0.85; C.brP = 0; C.coughNext = null; C.coughT = -9; C.hbT = -9; C.lookA = 0; C.gT = 99; C.gS = 0; C.face = 0; C.vis = null; }
    const dt = t >= C.lastT ? Math.min(0.05, t - C.lastT) : 0; C.lastT = t;
    // the worlds: the 1x one first; the others one per frame, so the zoom never waits on a drawing
    const world = (K) => C.worlds[K] || (C.worlds[K] = buildWorld(K));
    world(1);
    // the close-up scales: a slice at a time (40 ms a frame on the start screen, 8 ms once you play, a fixed number of steps in the test tools), so the screen never stands still;
    // the zoom waits until all are drawn (once a whole world was drawn in one frame: 0.7 to 1.2 s frozen on a slow phone, four times)
    while (C.built < SCALES.length && C.worlds[SCALES[C.built]]) C.built += 1;
    if (C.built < SCALES.length) { const K2 = SCALES[C.built]; if (!C.gen || C.genK !== K2) { C.gen = buildSteps(K2); C.genK = K2; }
      const t0 = performance.now(), fixed = window.Studio && window.Studio.fixed; let r, n = 0; do { r = C.gen.next(); n++; } while (!r.done && (fixed ? n < 6 : performance.now() - t0 < (sc.state === 'ready' ? 40 : 8)));      // more while the start screen stands (nothing moves there but a pulse), little once you play
      if (r.done) { C.worlds[K2] = r.value; C.gen = null; C.built += 1; } }
    // the zoom: in on you when you first move, out to the whole cabin a moment after the run ends
    if (playing && sc.firstMove && C.goT == null) C.goT = t;      // when you first walked: the teaching lines count from here
    if (playing && !C.zoomed && sc.firstMove && C.built >= SCALES.length) { C.zoom = { dir: 1, t0: t }; C.zoomed = true; }
    if (C.prevState === 'playing' && end) { C.zoom = C.zoomed ? { dir: -1, t0: t + (won ? 1.55 : 0.75) } : null; }      // a win is held until the door has shut
    C.prevState = sc.state;
    if (C.zoom) { const z = C.zoom, top = SCALES.length - 1, n = Math.floor((t - z.t0) / STEP); if (t >= z.t0) { C.level = clamp(z.dir > 0 ? n + 1 : top - n - 1, 0, top); if ((z.dir > 0 && C.level === top) || (z.dir < 0 && C.level === 0)) C.zoom = null; } }
    const K = SCALES[C.level], Wd = world(K), wb = Wd.wb, u = (K - 1) / (SCALES[SCALES.length - 1] - 1);
    // the camera: the whole cabin at 1x; in the close-up you stand two thirds down the screen, the aisle in the middle
    const yOn = P.y + (LOOK * H - P.y) * u, ty = clamp(P.y * K - yOn, 0, Math.max(0, Wd.BH - H));      // where you stand on the screen slides from your place in the whole cabin to two thirds down, so you never leave the screen
    if (!C.cam || C.zoom || K === 1 || C.cam.K !== K) C.cam = { y: ty, K }; else C.cam.y += (ty - C.cam.y) * Math.min(1, 9 * dt);      // a new scale always sets the camera afresh (the last zoom step once eased from the previous scale's position: a 180 px jump)
    const by0 = clamp(Math.round(C.cam.y), 0, Math.max(0, Wd.BH - H)), bx0 = Wd.ox;
    C.view = { K, bx0, by0 };
    const g = kit(fb, -bx0, -by0, K);
    // the signs' state this instant: a flickering sign blinks, a called sign burns white; when the run is over the clock stops and a sign stays as it was
    const blink = playing && Math.floor(t * 14) % 2 === 0, state = [];
    for (let r = 0; r < ROWS; r++) { const lit = sc.lit(r), fl = sc.flicker(r), called = sc.lights[r].call > 0; state[r] = lit && !(fl && blink) ? (called ? 2 : 1) : 0; }
    // smooth light (Thomas, 12 Dec, "make the lights more smooth with each other"): a light fades on in about 0.2 s and out in about 0.3 s, in clean steps,
    // while a flickering sign's blink stays sharp (it is the warning); the rules decide light the instant it changes, the picture only eases it
    const vis = C.vis || (C.vis = new Float32Array(ROWS).fill(-1)), code = C.code || (C.code = new Int8Array(ROWS));
    for (let r = 0; r < ROWS; r++) {
      const lit = sc.lit(r), tgt = lit ? (sc.lights[r].call > 0 ? 5 : 4) : 0;
      if (vis[r] < 0 || !playing) vis[r] = tgt; else if (vis[r] < tgt) vis[r] = Math.min(tgt, vis[r] + dt * 18); else if (vis[r] > tgt) vis[r] = Math.max(tgt, Math.min(tgt === 0 ? 2.4 : 9, vis[r]) - dt * 14);      // going out it drops two steps at once (the rules call it dark that instant), then a short glow
      code[r] = lit && state[r] === 0 ? 0 : Math.round(vis[r]);
    }
    const ir = rowOf(it.y), itLit = sc.lit(ir), near = Math.abs(ir - rowOf(P.y)) <= 1, side = it.seat ? 1 : 0;
    const atDoorOut = won && sc.endT > 0.25, shut = won && sc.endT > 1.3, py = atDoorOut ? Math.max(Y0 - 14, P.y - (sc.endT - 0.25) * 30) : P.y;      // having won, you step through the door, and it shuts behind you
    const dim = end && !(won && sc.endT < 0.6) ? Math.min(2, Math.floor(Math.max(0, sc.endT - 0.9) * 4)) : 0;      // the end darkens the cabin under the panel, after the moment has been seen
    const tailOn = (YB + 18) * K - by0 < H;      // the tail and its fire are drawn, and light the night, only when they are on the screen
    const seatedIt = !caught && ((end || itLit) && !won || itLit), eyes = !caught && !seatedIt && !it.frozen && Math.abs(it.y - P.y) < 46 && playing;
    // the rows something moves through this frame are drawn and lit afresh; every other row is the cabin and its signs, kept coloured from before
    const dirty = C.dirty; dirty.fill(dim ? 1 : 0);
    const mark = (a, b) => { const y0 = Math.max(0, Math.floor(a * K - by0)), y1 = Math.min(H - 1, Math.ceil(b * K - by0)); for (let y = y0; y <= y1; y++) dirty[y] = 1; };
    mark(Y0 - 19, Y0 - 3);                                                   // the door
    if (sc.open > 0 && !won) mark(Y0 - 9, Y0 + 25);                          // the ring at the door
    if (won && !shut) mark(Y0 - 18, Y0 + 92);                                // the cockpit's light
    if (!shut) mark(py - 12, py + 13);                                       // you and your shadow
    if (caught) mark(P.y - 26, P.y + 24);                                    // it, risen over you, and the ring
    if (seatedIt) mark(rowY(ir) - 1, rowY(ir) + 27);                         // it, in its seat
    if (eyes) mark(it.y - 5, it.y + 2);                                      // its eyes in the dark
    if (sc.smokeY * K - by0 < H + 10 * K) mark(sc.smokeY - 9, WH + 99);      // the smoke
    if (tailOn) mark(YB - 132, WH + 99);                                     // the fire and the reach of its light
    // the window on the world, for those rows; then the signs, put down as the pixels they were drawn as for this row and state
    for (let sy = 0; sy < H; sy++) { if (!dirty[sy]) continue; const wyp = by0 + sy, d = sy * W; if (wyp < Wd.BH) { const o = wyp * Wd.BW; fb.R.set(wb.R.subarray(o, o + W), d); fb.S.set(wb.S.subarray(o, o + W), d); fb.EM.set(wb.EM.subarray(o, o + W), d); } else { fb.R.fill(RI.ash, d, d + W); fb.S.fill(0, d, d + W); fb.EM.fill(0, d, d + W); } fb.ID.fill(0, d, d + W); }
    if (C.lit) { fb.L.fill(0); C.lit = false; } fb.box = {};
    for (let r = 0; r < ROWS; r++) { const pt = signPatch(K, bx0, r, state[r]); for (let j = 0; j < pt.idx.length; j++) { const sy = pt.top + ((pt.idx[j] / W) | 0) - by0; if (sy < 0 || sy >= H || !dirty[sy]) continue; const i = sy * W + pt.idx[j] % W; fb.R[i] = pt.R[j]; fb.S[i] = pt.S[j]; fb.EM[i] = pt.EM[j]; fb.ID[i] = 0; } }
    // the fire in the tail, breathing, and embers that rise from it
    const fireK = 0.8 + 0.25 * Math.sin(t * 7.3) + 0.15 * Math.sin(t * 11.1); if (tailOn) { C.lit = true; g.light(AX, YB + 100, 230, 2.2 * fireK); g.light(AX - 70, YB + 90, 120, 1.2 * fireK); g.light(AX + 60, YB + 95, 120, 1.2 * fireK); }
    // the fire in the torn tail: a bed of embers, then tongues of flame, each drawn in layers (a wide dark-red base, orange, a narrow yellow core), swaying and flickering
    // (it was 90 loose discs, which read as confetti); the sparks rise from it below
    if (tailOn) { for (let k = 0; k < 16; k++) g.ell(HX0 + 4 + k * 16 + hash(k, 117) * 6, YB + 104 + hash(k, 118) * 22, 14 + hash(k, 119) * 6, 7 + hash(k, 120) * 4, 'fire', 0, 0, 1);
      for (let j = 0; j < 20; j++) { const bx = HX0 + 3 + j * 13 + hash(j, 131) * 7, by = YB + 78 + hash(j, 133) * 44, fl = 0.78 + 0.22 * Math.sin(t * (5 + hash(j, 132) * 4) + j * 1.7), h = (16 + 20 * hash(j, 134)) * fl;
        for (let L = 0; L < 3; L++) { const w = 7 - 2 * L, hl = h * (1 - 0.25 * L), sh = [1, 2, 4][L];      // three layers, two shapes each (was 312 shapes a frame)
          for (let q = 0; q < 2; q++) { const sway = Math.sin(t * 3.1 + j * 0.9 + q * 1.6) * 2 * q; g.ell(bx + sway, by - hl * (0.2 + 0.42 * q), w * (1 - 0.35 * q), hl * 0.3, 'fire', sh, 0, 1); } } } }
    if (tailOn) for (let k = 0; k < 24; k++) { const life = (t * (0.35 + hash(k, 121) * 0.3) + hash(k, 122)) % 1, x = HX0 + hash(k, 123) * (HX1 - HX0) + Math.sin(t * 2 + k) * 4, y = YB + 80 - life * 70; g.rect(x, y, 1 / K + 0.5, 1 / K + 0.5, 'fire', life < 0.5 ? 5 : 4, 0, 1); }
    // it: seated in a lit row, in plain view; in the dark only its eyes, only when it is loose and almost on you; risen over you when it has you
    // the door: a ring of light grows as you hold still at it; when you win it swings open and the cockpit's instruments light the aisle
    if (sc.open > 0 && !won) {      // the door's progress: a dim green track, filled clockwise from the top in pale green as you hold still (it was 28 loose dots that read as a pattern, not a timer)
      const N = 240, f = Math.min(1, sc.open / sc.C.DOOR); for (let i = 0; i < N; i++) { const a = -TAU / 4 + i / N * TAU, on = i < f * N; g.rect(AX + Math.cos(a) * 13 - 0.55, Y0 + 10 + Math.sin(a) * 13 - 0.55, 1.1, 1.1, 'sp3', on ? 4 : 0, 0, on ? 1 : 0); } }      // r 13 about the door spot, so its top (where the fill starts) clears the bulkhead
    if (won && !shut) {
      g.rect(AX0 - 6, Y0 - 17, AX1 - AX0 + 12, 12, 'deep', 0, 0, 0);
      for (let k = 0; k < 14; k++) g.rect(AX0 - 4 + hash(k, 131) * (AX1 - AX0 + 6), Y0 - 16 + hash(k, 132) * 9, 1.2, 1, hash(k, 133) > 0.5 ? 'sp3' : 'gold', 4 + (Math.sin(t * 3 + k) > 0.6 ? 1 : 0), 0, 1);      // the instruments, still lit
      g.rect(AX0 - 7, Y0 - 17, 2, 12, 'plank', 3, 0, 0);                                                                                                // the door, swung back against the frame
    } else {
      g.rect(AX0 - 6, Y0 - 17, AX1 - AX0 + 12, 12, 'plank', (px, py) => (g.left(px, AX0 - 6) || g.top(py, Y0 - 17) ? 4 : g.right(px, AX0 - 6, AX1 - AX0 + 12) || g.bot(py, Y0 - 17, 12) ? 1 : 2));
      g.ell(AX, Y0 - 12, 5, 2.5, 'skyA', 1); g.rect(AX + 9, Y0 - 12, 3, 2, 'gold', 4);      // its window and handle
    }
    // ---- the body and the wreck: what you would feel, from what you can see and hear (picture and sound only; the rules never read any of this) ----
    const SEED = (window.__studio && window.__studio.seed) || 1, ST = window.Studio, buzz = (ms) => { if (ST && !ST.fixed && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) { /* not on this phone */ } };
    // the hull groans now and then, on a clock of its own from the cabin's seed (5-11 s in, then every 11 s or so): the view jolts, dust sifts through the light, the masks swing
    let gT = 99; if (playing) { const k = Math.floor((t - 5) / 11); for (let j = k; j >= Math.max(0, k - 1); j--) { const T = 5 + 11 * j + hash(SEED % 9973 + j, 777) * 6; if (t >= T) { gT = t - T; if (C.gKey !== SEED + ':' + j && gT < 0.4) { C.gKey = SEED + ':' + j; if (ST) ST.sfx('groan'); buzz(70); } break; } } }
    C.gT = gT; C.gS = gT < 1.2 ? Math.exp(-gT * 3.2) : 0;
    // fear, from what you know: its eyes in the dark near you, it loose near where you last saw it, it lit right beside you, or the smoke at your back
    const eyesOn = playing && !itLit && !it.frozen && Math.abs(it.y - P.y) < 46, ds = sc.smokeY - P.y;
    let fearT = 0; if (playing) { if (eyesOn) fearT = 1; else if (it.moves > 0 && !sc.itVisible() && Math.abs(it.seenRow - rowOf(P.y)) <= 3) fearT = 0.6; else if (itLit && Math.abs(ir - rowOf(P.y)) <= 1) fearT = 0.5; if (ds < 40) fearT = Math.max(fearT, 0.5); }
    C.fear = (C.fear || 0) + (fearT - (C.fear || 0)) * Math.min(1, dt * (fearT > (C.fear || 0) ? 3 : 0.8));      // it rises fast and calms slowly
    if (playing && C.fear > 0.25) { const n0 = Math.floor(C.hb); C.hb += dt * (0.9 + 1.4 * C.fear); if (Math.floor(C.hb) !== n0) { C.hbT = t; if (ST) ST.sfx('heart'); if (C.fear > 0.6) buzz(18); } } else C.hb = 0.85;      // the heart: 0.9 to 2.3 beats a second
    C.brP += dt * (2.1 + 5 * Math.max(C.fear, ds < 70 ? 0.6 : 0)); const br = (0.22 + 0.4 * C.fear) * (0.5 + 0.5 * Math.sin(C.brP));
    if (playing && ds < 45) { if (C.coughNext == null) C.coughNext = t + 0.4; if (t >= C.coughNext) { C.coughT = t; if (ST) ST.sfx('cough'); C.coughNext = t + 1.5 + hash(Math.floor(t * 10), 31) * 1.5; } } else C.coughNext = null;
    const cg = t - C.coughT < 0.45 ? Math.sin((t - C.coughT) / 0.45 * Math.PI) : 0;
    let la = 0; if (playing) { let tx = null, tyy = 0; if (eyesOn) { tx = it.x; tyy = it.y; } else if (itLit && Math.abs(ir - rowOf(P.y)) <= 2) { tx = it.x; tyy = rowY(ir) + 14; } if (tx !== null && Math.abs(tx - P.x) + Math.abs(tyy - P.y) > 4) { let d = Math.atan2(tx - P.x, -(tyy - P.y)) - C.face; d = Math.atan2(Math.sin(d), Math.cos(d)); la = clamp(d, -2.4, 2.4); } }      // the head turns to it, from the way the body faces
    C.lookA += (la - C.lookA) * Math.min(1, dt * 6);
    if ((P.th || 0) > 0.15) { const want = Math.atan2(P.vx || 0, -(P.vy || 0)); let d = want - C.face; d = Math.atan2(Math.sin(d), Math.cos(d)); C.face += d * Math.min(1, dt * 9); }      // you turn the way you walk (eased, the short way round)
    else if (!playing) C.face += (0 - C.face) * Math.min(1, dt * 4);
    // you, walking the aisle
    if (Math.abs(P.th) > 0.05) C.walk += dt * 2.94 * Math.abs(P.th);      // a foot lands with each step sound (one every 0.34 s at full stride; 4.5 stepped half again too fast)
    if (!shut) g.shadow(P.x, py + 4, 9, 4);
    if (!caught && !((end || itLit) && !won) && !itLit && !it.frozen && Math.abs(it.y - P.y) < 46 && playing) { const ph = (t * 0.7 + it.moves * 0.37) % 1, shut = ph < 0.06, half = ph < 0.1;      // its eyes in the dark, blinking now and then: a blink is what tells you they are eyes
      // drawn before you, so when it is right behind you they peek past your shoulders instead of sitting on your back like marks on the jacket
      [-3.4, 1.6].forEach((dx) => { if (shut) g.rect(it.x + dx, it.y - 1.4, 1.8, 0.4, 'red', 3, 0, 1); else { g.rect(it.x + dx, it.y - 2.2, 1.8, half ? 0.6 : 1.2, 'red', 4, 0, 1); if (!half) g.rect(it.x + dx + 0.4, it.y - 2.2, 0.6, 0.5, 'red', 5, 0, 1); } }); }
    if (!shut) you(g, P.x, py, { id: 2, face: C.face, walk: Math.abs(P.th) > 0.05 || atDoorOut ? C.walk + (atDoorOut ? sc.endT * 4 : 0) : undefined, br: playing ? br : 0.15, cough: playing ? cg : 0, mouth: playing && ds < 70, look: playing ? C.lookA : 0, lurch: C.gS * Math.sin(C.gT * 16) * 0.9, flash: caught && sc.endT < 1.2 && Math.floor(t * 12) % 2 === 0 });
    if (caught) { const k = Math.min(1, sc.endT / 0.7), e = 1 - (1 - k) * (1 - k); thingRisen(g, P.x, P.y + 1.6 * e, { id: 3 }); g.ring(P.x, P.y - 2, 22 - 6 * e, 'red', 4); g.ring(P.x, P.y - 2, 22 - 6 * e - 0.45, 'red', 2); }      // it leans down onto you and the ring closes in, so the held moment still moves
    else if ((end || itLit) && !won) { const x = it.x, y = rowY(ir) + 14; g.shadow(x, y + 3, 11, 5); thingSeated(g, x, y, { id: 3, t, red: near && playing }); }
    else if (itLit) { const x = it.x, y = rowY(ir) + 14; g.shadow(x, y + 3, 11, 5); thingSeated(g, x, y, { id: 3, t, red: false }); }

    // the smoke from the tail: a grey tide with a ragged top, always seen
    { const syW = sc.smokeY * K - by0; if (syW < H + 10 * K) {
      for (let x = 0; x < W; x++) { const wxp = (x + bx0) / K, top = syW + (Math.sin(wxp * 0.07 + t * 2.2) * 5 + Math.sin(wxp * 0.19 - t * 1.4) * 2) * K; for (let y = Math.max(0, Math.floor(top)); y < H; y++) { const d = (y - top) / K, i = y * W + x; if (fb.ID[i] === 2 && d < 14) continue; fb.R[i] = RI.smoke; fb.S[i] = d < 2 ? 4 : d < 8 ? 3 : d < 24 ? 2 : 1; fb.EM[i] = 1; fb.ID[i] = 0; } }
      // deep in the smoke the fire shows through: a few embers' glows, scattered (no lattice), drifting and breathing, each a dark red disc with a hot core
      for (let j = 0; j < 70; j++) { const wx0 = HX0 + 6 + hash(j, 141) * (HX1 - HX0 - 12), wy0 = Y0 + hash(j, 142) * (WH - Y0); if (wy0 < sc.smokeY + 30) continue;
        const gx = wx0 + Math.sin(t * 0.5 + j * 1.7) * 3, gy = wy0 + Math.cos(t * 0.4 + j * 2.3) * 2, rr = (2.4 + 1.6 * (0.5 + 0.5 * Math.sin(t * 1.3 + j * 2.9))) * K;
        const cx = gx * K - bx0, cy = gy * K - by0; if (cy + rr < 0 || cy - rr > H || cx + rr < 0 || cx - rr > W) continue;
        for (let y = Math.max(0, Math.floor(cy - rr)); y <= Math.min(H - 1, Math.ceil(cy + rr)); y++) for (let x = Math.max(0, Math.floor(cx - rr)); x <= Math.min(W - 1, Math.ceil(cx + rr)); x++) {
          const dd = ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2) / (rr * rr), i = y * W + x; if (dd > 1 || fb.R[i] !== RI.smoke) continue; fb.R[i] = RI.fire; fb.S[i] = dd < 0.2 ? 1 : 0; } } } }
    // light in clean steps: the row a pixel lies in decides what the dark does to it, except near its edges, where light spills over (in steps)
    // toward a darker neighbour a row's own light drops a step in its last 3 units; a brighter neighbour's light reaches 6 units into it, two steps down, then three
    const lightAt = (w) => {
      if (w < Y0 || w >= YB) return code[rowOf(w)];
      const r = rowOf(w), oy = w - rowY(r), c = code[r], up = r > 0 ? code[r - 1] : 0, dn = r < ROWS - 1 ? code[r + 1] : 0;
      let v = c; if ((oy < 3 && up < c) || (ROWH - oy < 3 && dn < c)) v = c - 1;
      const s1 = oy < 3 ? up - 2 : oy < 6 ? up - 3 : -9, s2 = ROWH - oy < 3 ? dn - 2 : ROWH - oy < 6 ? dn - 3 : -9;
      return Math.max(0, Math.min(4, Math.max(v, s1, s2)), c === 5 && v === 5 ? 5 : 0);
    };
    const R8 = fb.R, S8 = fb.S, EM = fb.EM, ID = fb.ID, L = fb.L, o32 = C.out32, rowS = C.rowS, rowC = C.rowC, colIn = C.colIn, colNear = C.colNear;
    for (let x = 0; x < W; x++) { const w = (x + bx0 + 0.5) / K; colIn[x] = w >= CX0 - 8 && w < CX1 + 8 ? 1 : 0; colNear[x] = Math.abs(w - AX) < 48 ? 1 : 0; }
    for (let sy = 0; sy < H; sy++) { const w = (sy + by0 + 0.5) / K, inCab = w >= Y0 - 18 && w < YB + 18; rowS[sy] = inCab ? lightAt(w) : -1; rowC[sy] = inCab ? (w >= Y0 && w < YB ? 1 : 2) : 0; }
    // the cockpit's light down the aisle when you win: on each screen row, the columns of the widening wedge
    const dl0 = C.dl0 || (C.dl0 = new Int16Array(H)), dl1 = C.dl1 || (C.dl1 = new Int16Array(H));
    for (let sy = 0; sy < H; sy++) { dl0[sy] = 0; dl1[sy] = 0; if (!(won && !shut)) continue; const w = (sy + by0 + 0.5) / K; if (w > Y0 - 17 && w < Y0 + 90) { const half = 8 + (w - Y0 + 17) * 0.5; let x0 = -1, x1 = -1; for (let x = 0; x < W; x++) if (Math.abs((x + bx0 + 0.5) / K - AX) < half) { if (x0 < 0) x0 = x; x1 = x + 1; } if (x0 >= 0) { dl0[sy] = x0; dl1[sy] = x1; } } }
    const DOOR = sht(1, 1), DOOR0 = sht(1, -6);
    C.lastState = state; const kept = C.rowCache[K] || (C.rowCache[K] = new Map());
    for (let sy = 0; sy < H; sy++) {
      const st = rowS[sy], zone = rowC[sy], a = dl0[sy], z = dl1[sy];
      if (!dirty[sy]) { o32.set(keptRow(kept, Wd, K, by0 + sy, st, zone, colIn, colNear), sy * W); continue; }
      // this row's tables: a lit row warm (white when called), brightest at its signs on the aisle; a dark row cold, you a step less dark
      const CT = zone ? codeT(Math.max(0, st), dim) : null, Tfar = zone ? CT[0] : null, Tnear = zone ? CT[1] : null, Tline = zone ? CT[2] : null;
      const Tyou = zone && st <= 1 ? sht(2, DARK + 2 - dim) : Tfar;      // you: two steps above a dark row, so you always find yourself
      for (let x = 0, i = sy * W; x < W; x++, i++) {
        const r = R8[i]; if (r < 0) { o32[i] = 0xff000000; continue; }
        const em = EM[i]; if (em === 1) { o32[i] = COL32B[r * 6 + S8[i]]; continue; }
        const k = r * 6 + S8[i];
        if (x >= a && x < z) { o32[i] = em === 2 ? DOOR0[k] : DOOR[k]; continue; }      // the cockpit's light down the aisle
        if (zone && colIn[x]) { o32[i] = em === 2 ? Tline[k] : st <= 1 && ID[i] === 2 ? Tyou[k] : colNear[x] ? Tnear[k] : Tfar[k]; continue; }
        const lc = (L[i] + 0.3) | 0, sh = em === 2 ? 0 : S8[i] + DARK + lc - dim, lut = lc < 1 ? COLD32 : COL32B;      // the night outside, and the fire's reach
        o32[i] = lut[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
      }
    }
    masks(o32, W, H, K, bx0, by0, t, state, dim, sc, seatedIt, ir, side, dl0, dl1, DOOR);
    if (C.gT < 1.8) dust(o32, W, H, K, bx0, by0, state, C.gT, P.y);
    // the smoke's haze, rolling ahead of its front: grey veils that drift and thicken towards the edge (smooth, no pattern); a wave per column and per row
    { const top = sc.smokeY * K - by0, h0 = Math.floor(top - 48 * K), h1 = Math.floor(top + 4 * K);
      if (h1 > HUD && h0 < H) { const cw = C.hzC || (C.hzC = new Float32Array(W)); for (let x = 0; x < W; x++) { const wxp = (x + bx0) / K; cw[x] = 0.62 + 0.38 * Math.sin(wxp * 0.071 - t * 0.9) * Math.sin(wxp * 0.023 + t * 0.4); }
        for (let y = Math.max(HUD, h0); y < Math.min(H, h1); y++) { const f = (y - h0) / (h1 - h0), wyp = (y + by0) / K, ra = f * f * 0.6 * (0.72 + 0.28 * Math.sin(wyp * 0.19 + t * 1.5)); if (ra < 0.015) continue;
          for (let x = 0, i = y * W; x < W; x++, i++) { const al = ra * cw[x], c = o32[i], r = c & 255, g = (c >> 8) & 255, bb = (c >> 16) & 255; o32[i] = (0xff000000 | (Math.round(bb + (64 - bb) * al) << 16) | (Math.round(g + (76 - g) * al) << 8) | Math.round(r + (96 - r) * al)) >>> 0; } } } }
    if (FOREGROUND && K >= 1.75) foreground(o32, W, H, K, by0, t, state);
    { const g0 = C.gS || 0, gdx = Math.round(Math.sin(C.gT * 19) * 1.2 * g0 * K / 2.5), gdy = Math.round(Math.sin(C.gT * 27 + 1) * 1.8 * g0 * K / 2.5);      // the hull's jolt, added to the rules' shake
      const dx = (sc.shake > 0.3 ? Math.round(Math.sin(t * 70) * sc.shake * 0.6) : 0) + gdx, dy = (sc.shake > 0.3 ? Math.round(Math.cos(t * 53) * sc.shake * 0.6) : 0) + gdy; if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = 0; y < H; y++) { const syy = clamp(y - dy, 0, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[syy + clamp(x - dx, 0, W - 1)]; } } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    if (playing && C.fear > 0.25) { const a = 0.26 * C.fear * Math.exp(-(t - C.hbT) * 8); if (a > 0.015) {      // each heartbeat darkens the edges a moment (plain alpha; the vignette is drawn once and only blitted)
      if (!C.vig) { const cv = document.createElement('canvas'); cv.width = W; cv.height = H - HUD; const x2 = cv.getContext('2d'), gr = x2.createRadialGradient(W / 2, H * 0.62 - HUD, H * 0.26, W / 2, H * 0.62 - HUD, H * 0.78); gr.addColorStop(0, 'rgba(24,0,8,0)'); gr.addColorStop(1, 'rgba(24,0,8,1)'); x2.fillStyle = gr; x2.fillRect(0, 0, W, H - HUD); C.vig = cv; }
      ctx.globalAlpha = a; ctx.drawImage(C.vig, 0, HUD); ctx.globalAlpha = 1; } }
    ui(sc, ctx, state);
  }

  // the hull has shifted: dust sifts down through the lit rows and hangs a moment (never in the dark ones: it would show light where there is none)
  function dust(o32, W, H, K, bx0, by0, state, s, py) {
    const fade = Math.min(1, s * 5) * Math.max(0, 1 - s / 1.8), big = K >= 1.75;
    for (let j = 0; j < 30; j++) {
      const s0 = hash(j, 303) * 0.45; if (s < s0) continue;
      const wx = CX0 + 4 + hash(j, 301) * (CX1 - CX0 - 8) + Math.sin(s * 1.7 + j) * 1.2, wy = py - 80 + hash(j, 302) * 130 + (s - s0) * (2 + hash(j, 304) * 3);
      const r = rowOf(wy); if (r < 0 || r >= ROWS || !(state[r] > 0)) continue;
      const px = Math.round(wx * K - bx0), pyy = Math.round(wy * K - by0); if (px < 1 || px >= W - 1 || pyy < HUD + 1 || pyy >= H - 1) continue;
      const a = 0.6 * fade * Math.min(1, (s - s0) * 6), dot = (i, aa) => { const c = o32[i], R = c & 255, G = (c >> 8) & 255, B = (c >> 16) & 255; o32[i] = 0xff000000 | (Math.round(B + (180 - B) * aa) << 16) | (Math.round(G + (216 - G) * aa) << 8) | Math.round(R + (238 - R) * aa); };
      const i = pyy * W + px; dot(i, a); if (big) { dot(i + 1, a * 0.4); dot(i - 1, a * 0.4); dot(i + W, a * 0.4); dot(i - W, a * 0.4); }
    }
  }

  // ---------- the foreground: what is left of the overhead bins, nearer the camera ----------
  // Along both side edges, only in the close view: the torn housings of the overhead bins (seams, rivets, a lit lip on the inner edge),
  // some hanging open, some torn away to a jagged stub, fuselage ribs at the joints, cables swaying from them. Nearer than the floor, so
  // it slides 1.3 times as fast around your line on the screen, and it darkens the seats beside its inner edge. It never reaches the
  // aisle seats (where it sits) or the aisle. Its own colours: cool dark greys, never near-black.
  const FGC = ['#171b29', '#1f2436', '#2a3147', '#38415c', '#4a5676', '#66749a', '#8a7a5a', '#c2a868', '#a8623a', '#e8a85a', '#d8dce8', '#7a5a46'].map((h) => (0xff000000 | (parseInt(h.slice(5, 7), 16) << 16) | (parseInt(h.slice(3, 5), 16) << 8) | parseInt(h.slice(1, 3), 16)) >>> 0);
  // The still part is drawn once per scale into a strip per side (what each pixel is: housing colour, lip, open lid, shadow); each frame copies the
  // rows in view, colours lips and lids by the row below, darkens the shadow, and draws the cables. (Drawn whole every frame it cost a slow phone 50%.)
  // OFF (9 Dec): tried as look 3's frame and measured against look 2: colourfulness 1–3 points lower on nine of twelve moments, about 0.5 ms a frame,
  // a narrower view, the depth only visible in motion; by the stop rule not worth it. Kept for a later camera that shows the cabin's sides.
  const FOREGROUND = false, FG_P = 1.3, FG_SEG = 58;
  function fgBuild(K, side) {
    const kk = K / 2.5, IN = Math.round(42 * kk), SH = Math.round(7 * kk), LID = Math.round(11 * kk), FW = IN + LID + 2;
    const u0 = Y0 - 30 - 3 * FG_SEG, u1 = WH + 3 * FG_SEG, ys0 = Math.floor(u0 * K * FG_P), HS = Math.ceil(u1 * K * FG_P) - ys0;
    const kind = new Uint8Array(FW * HS), col = new Uint8Array(FW * HS), segs = [];
    for (let sg = -3; Y0 - 30 + sg * FG_SEG < u1; sg++) {
      const hs = hash(sg * 2 + side, 151), ya = Math.round((Y0 - 30 + sg * FG_SEG) * K * FG_P) - ys0, yb = Math.round((Y0 - 30 + (sg + 1) * FG_SEG) * K * FG_P) - ys0;
      const torn = hs < 0.22, open = hs > 0.74; segs.push({ sg, ya });
      for (let y = Math.max(0, ya); y < Math.min(HS, yb); y++) {
        const f = (y - ya) / Math.max(1, yb - ya), st = Math.max(3, Math.round(5 * kk)), q = (y - ya) / st, i0 = Math.floor(q), fr = q - i0;
        const nz = hash(sg * 97 + i0 + side * 31, 159) * (1 - fr) + hash(sg * 97 + i0 + 1 + side * 31, 159) * fr;
        const jag = torn ? Math.min(IN, Math.round(IN * (0.28 + 0.34 * nz + 0.45 * Math.max(0, 1 - Math.min(f, 1 - f) * 5)))) : IN;      // an irregular torn edge, deeper near the joints
        const row = y * FW, lipW = Math.max(2, Math.round(2.5 * kk));
        for (let d = 0; d < jag; d++) { const u = d / IN, i = row + d;      // a rounded housing: dark outside, lighter towards the lip, one seam along it
          if (d >= jag - lipW) { kind[i] = torn ? 6 : d === jag - 1 ? 2 : 3; col[i] = 3; }
          else { kind[i] = 1; col[i] = (!torn && (y === ya || y === ya + 1 || d === Math.round(IN * 0.42))) ? 0 : u < 0.18 ? 1 : u < 0.62 ? 2 : 3; } }
        for (let d = jag; d < jag + SH && d < FW; d++) { kind[row + d] = 5; col[row + d] = Math.round(255 * (0.62 + 0.38 * (d - jag) / SH)); }      // its shadow on the seats
        if (open && f > 0.15 && f < 0.85) for (let d = jag; d < jag + LID && d < FW; d++) { const i = row + d; if (d === jag + LID - 1) { kind[i] = 3; } else if ((y - ya) % Math.max(4, Math.round(10 * kk)) === 0) { kind[i] = 1; col[i] = 2; } else kind[i] = 4; }
      }
      for (let y = Math.max(0, ya - Math.round(2 * kk)); y < Math.min(HS, ya + Math.round(2 * kk)); y++) for (let d = 0; d < IN + 2; d++) { kind[y * FW + d] = 1; col[y * FW + d] = d >= IN ? 4 : 1; }      // the rib at the joint
      if (hash(sg, 157) > 0.6) for (let k = 0; k < 4; k++) { const y = ya + Math.round((k - 1.5) * kk * 2); if (y >= 0 && y < HS) { kind[y * FW + IN + 1 + k] = 1; col[y * FW + IN + 1 + k] = 6 + (k & 1); } }      // insulation torn out
    }
    // the plain housing colours ready to copy (mirrored for the right side, so a row is one block), and where each row's plain part ends
    const px = new Uint32Array(FW * HS), n1 = new Uint16Array(HS);
    for (let y = 0; y < HS; y++) { let n = 0; while (n < FW && kind[y * FW + n] === 1) n++; n1[y] = n; for (let d = 0; d < n; d++) px[y * FW + (side === 0 ? d : n - 1 - d)] = FGC[col[y * FW + d]]; }
    return { kind, col, segs, FW, HS, ys0, IN, kk, px, n1 };
  }
  function foreground(o32, W, H, K, by0, t, state) {      // state: each row's light, which the lips and open lids catch from below
    const C = cache; C.fg = C.fg || {}; const key = K + ''; const S2 = C.fg[key] || (C.fg[key] = [fgBuild(K, 0), fgBuild(K, 1)]);
    const pivot = Math.round(LOOK * H), off = Math.round((by0 + pivot) * FG_P - pivot);      // screen y + off = the strip's y (+ ys0)
    for (let side = 0; side < 2; side++) {
      const B = S2[side], { kind, col, FW, HS, ys0, IN, kk, px, n1 } = B;
      for (let y = HUD; y < H; y++) {
        const sr = y + off - ys0; if (sr < 0 || sr >= HS) continue;
        const rs = state[Math.max(0, Math.min(ROWS - 1, Math.floor(((y + by0) / K - Y0) / ROWH)))] || 0;
        const lipA = FGC[rs === 1 ? 8 : rs === 2 ? 10 : 4], lipB = FGC[rs === 1 ? 9 : rs === 2 ? 10 : 5], lidC = FGC[rs === 1 ? 11 : 3], torn = rs ? lipA : FGC[3];
        const row = sr * FW, o = y * W, n = n1[sr];
        { const o0 = side === 0 ? o : o + W - n; for (let j = 0; j < n; j++) o32[o0 + j] = px[row + j]; }      // the plain part, a straight copy (no subarray: 1,280 new objects a frame)
        for (let d = n; d < FW; d++) { const k = kind[row + d]; if (!k) continue; const x = side === 0 ? d : W - 1 - d, i = o + x;
          if (k === 1) o32[i] = FGC[col[row + d]]; else if (k === 2) o32[i] = lipA; else if (k === 3) o32[i] = lipB; else if (k === 4) o32[i] = lidC; else if (k === 6) o32[i] = torn;
          else { const c = o32[i], f = col[row + d]; o32[i] = (0xff000000 | ((((c >> 16) & 255) * f >> 8) << 16) | ((((c >> 8) & 255) * f >> 8) << 8) | ((c & 255) * f >> 8)) >>> 0; } }
      }
      // cables hanging from the joints, swaying (drawn each frame: a few pixels)
      for (const sgi of B.segs) { const sg = sgi.sg; if (hash(sg * 2 + side, 153) <= 0.45) continue; const ya = sgi.ya + ys0 - off; if (ya < HUD - 80 || ya > H) continue;
        const len = (14 + 16 * hash(sg, 154)) * kk, ph = hash(sg, 155) * TAU; let px0 = null, py0 = null;
        for (let q = 0; q <= len * 2; q++) { const f = q / (len * 2), dx = Math.round(IN - 2 + f * len * 0.55 + Math.sin(t * 1.3 + ph + f * 2) * 3 * kk * f), dy = Math.round(ya + f * len * 0.8 + f * f * len * 0.5);
          if (dx === px0 && dy === py0) continue; px0 = dx; py0 = dy;
          const xa = side === 0 ? dx : W - 1 - dx, xb = side === 0 ? dx + 1 : W - 2 - dx, c0 = FGC[0];      // two dark pixels and a light one above (written straight: no arrays a step)
          if (dy >= HUD && dy < H) { if (xa >= 0 && xa < W) o32[dy * W + xa] = c0; if (xb >= 0 && xb < W) o32[dy * W + xb] = c0; }
          if (dy - 1 >= HUD && dy - 1 < H && xa >= 0 && xa < W) o32[(dy - 1) * W + xa] = FGC[3]; } }
    }
  }

  // ---------- the oxygen masks ----------
  // One over every seat that still has it (on some it already fell onto the cushion; the burnt rows at the tail have none), a yellow cup
  // on a clear tube, each swaying on its own; drawn after the lighting, every pixel taking the light of its row, hidden in the smoke and
  // over the seat where it sits.
  function masks(o32, W, H, K, bx0, by0, t, state, dim, sc, seatedIt, ir, side, dl0, dl1, DOOR) {      // dl0/dl1: the cockpit's light down the aisle when you win, per screen row
    const G = RI.gold, WT = RI.white;
    for (let r = 0; r < 12; r++) {
      const y = rowY(r) + 15; if ((y + 4) * K - by0 < HUD || (y - 6) * K - by0 > H || y > sc.smokeY - 8) continue;
      const st = state[r], CT = codeT(cache.code ? cache.code[r] : (st === 2 ? 5 : st === 1 ? 4 : 0), dim), Tn = CT[1], Tf = CT[0];      // lit by the row's light code, so they fade with it
      for (let sd = 0; sd < 2; sd++) for (let k = 0; k < 3; k++) {
        if (hash(r * 3 + k + sd * 11, 91) > 0.72) continue;                                   // it fell onto the seat
        if (seatedIt && ir === r && Math.abs(SEATX[sd][k] + 12 - sc.it.x) < 4) continue;        // it sits there
        const ax = SEATX[sd][k] + 12, ph = hash(r * 7 + k + sd * 3, 97) * TAU, T = Math.abs(ax - AX) < 48 ? Tn : Tf;
        // the aisle seats' masks swing when you brush past them (you only: it never moves them, so they tell nothing about where it is)
        const brush = Math.max(0, 1 - Math.hypot((SEATX[sd][k] + 12 - sc.p.x) / 16, (sc.p.y - y) / 14)) * Math.min(1, Math.abs(sc.p.th || 0) * 2);      // any mask you walk under
        const gS = cache.gS || 0, cx = ax + 2 * Math.sin(t * 1.7 + ph) + 2.5 * brush * Math.sin(t * 4.3 + ph) + 3.5 * gS * Math.sin(t * 5.1 + ph), cy = y + 1.1 * Math.sin(t * 1.15 + ph * 1.3) + 1.4 * gS * Math.sin(t * 4.4 + ph);      // fixed speeds: only the size of a swing follows the brush, so nothing jumps
        const put = (x, yy, ramp, sh) => { const px = Math.round(x * K - bx0), py = Math.round(yy * K - by0); if (px < 0 || px >= W || py < HUD || py >= H) return; o32[py * W + px] = (px >= dl0[py] && px < dl1[py] ? DOOR : T)[ramp * 6 + sh]; };
        // the tube, from above the seat back down to the cup
        const n = Math.max(2, Math.round(5 * K)); for (let j = 0; j <= n; j++) { const f = j / n; put(ax + (cx - ax) * f, y - 5 + (cy - 2 - (y - 5)) * f, WT, 2); }
        // the cup, lit from the upper right
        const rx = 2.7 * K, ry = 2.2 * K, X0 = cx * K - bx0, Y0s = cy * K - by0;
        for (let py = Math.floor(Y0s - ry); py <= Math.ceil(Y0s + ry); py++) for (let px = Math.floor(X0 - rx); px <= Math.ceil(X0 + rx); px++) {
          const nx = (px + 0.5 - X0) / rx, ny = (py + 0.5 - Y0s) / ry, d = nx * nx + ny * ny; if (d > 1 || px < 0 || px >= W || py < HUD || py >= H) continue;
          const sh = d > 0.62 ? (nx + ny > 0.3 ? 1 : 2) : nx - ny > 0.35 ? 4 : d < 0.18 ? 2 : 3;
          o32[py * W + px] = (px >= dl0[py] && px < dl1[py] ? DOOR : T)[G * 6 + sh];      // in the cockpit's light when you win, else the light of the row
        }
      }
    }
  }

  // ---------- where rows are on the screen, for taps ----------
  const STRIP = { x: 338, y: 58, w: 18, h: 20, tap: 335, dead: 329 };      // the column of signs on the right edge, one lamp per row, row 1 at the top; lamps as tall as the screen allows (20 to 30 px, set each frame);
  // taps from x 335 call its lamps; between 329 and 335, beside the column, a tap calls nothing: a thumb aimed at a lamp that lands there costs no call (measured with tools/dev/bbfinger.py: wider bands only cost taps aimed at the seats beside it)
  const stripShown = () => cache && cache.view && cache.view.K > 1;
  function rowAt(x, y) {
    const v = cache && cache.view; if (!v) return y >= Y0 && y < YB && x > CX0 - 12 && x < CX1 + 12 ? rowOf(y) : -1;
    if (stripShown() && y >= STRIP.y - 2 && y < STRIP.y + ROWS * STRIP.h + 2) { if (x >= STRIP.tap) return clamp(Math.floor((y - STRIP.y) / STRIP.h), 0, ROWS - 1); if (x >= STRIP.dead) return -1; }
    if (y < HUD) return -1;
    const wxp = (x + v.bx0) / v.K, wyp = (y + v.by0) / v.K;
    return wyp >= Y0 && wyp < YB && wxp > CX0 - 12 && wxp < CX1 + 12 ? rowOf(wyp) : -1;
  }
  function rowPoint(r) {
    const v = cache && cache.view; if (!v) return null;
    const sy = (rowY(r) + ROWH / 2) * v.K - v.by0;
    if (sy > HUD + 4 && sy < cache.H - 4 && !(stripShown() && sy < STRIP.y + ROWS * STRIP.h + 2 && (AX + 40) * v.K - v.bx0 >= STRIP.dead)) return [Math.round((AX + 40) * v.K - v.bx0), Math.round(sy)];
    if (stripShown()) return [STRIP.x + STRIP.w / 2, STRIP.y + r * STRIP.h + STRIP.h / 2];
    return null;
  }

  // ---------- the interface: plain pixels over the picture ----------
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) { const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6); rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1], null)); }
  function ui(sc, ctx, state) {
    const H = sc.H, t = sc.t, playing = sc.state === 'playing', touch = sc.touch, it = sc.it, P = sc.p, my = rowOf(P.y), ir = rowOf(it.y), C = sc.C;
    const GOLD = '#ffd23a', RED = '#ff7a6a', PALE = '#eadcc4', DIMC = '#8a92b4', GREEN = '#aee6a0', ORANGE = '#ffb347';
    // the top strip: rows to go, the smoke, the calls, where it is or was
    if (sc.state !== 'ready') {      // the top bar once you play (on the start screen it showed play numbers over the plane's nose)
    fill(ctx, '#04030a', 0, 0, W, HUD); fill(ctx, '#26305a', 0, HUD, W, 1);
    text(ctx, `ROWS TO GO ${my}`, 10, 8, 2, PALE, null, 'left');
    text(ctx, 'SMOKE', 206, 8, 2, PALE, null, 'left'); fill(ctx, '#262038', 268, 7, 82, 12); fill(ctx, sc.smokeY - P.y < 90 ? '#ec5550' : '#8a92b4', 268, 7, Math.round(82 * clamp(1 - (sc.smokeY - Y0) / (YB + C.SMOKE0 - Y0), 0, 1)), 12);
    text(ctx, 'CALLS', 250, 28, 2, PALE, null, 'left'); for (let k = 0; k < C.CALLS; k++) fill(ctx, k < sc.calls ? '#ffffff' : '#262038', 316 + k * 12, 27, 8, 10);
    text(ctx, sc.itVisible() ? `IT SITS IN ROW ${ir + 1}` : `LAST SEEN IN ROW ${it.seenRow + 1}`, 10, 28, 2, sc.itVisible() ? RED : DIMC, null, 'left');
    }
    // the column of signs on the right edge, while the view is close: every row at a glance, you in white, it in red where it was last seen sitting
    if (stripShown() && sc.state !== 'ready') {
      const S = STRIP; ctx.globalAlpha = 0.86; fill(ctx, '#04030a', S.x - 3, S.y - 3, S.w + 6, ROWS * S.h + 4); ctx.globalAlpha = 1;
      for (let r = 0; r < ROWS; r++) { const y = S.y + r * S.h, s = state[r]; fill(ctx, s === 2 ? '#ffffff' : s === 1 ? '#e29a1c' : '#1c1a2a', S.x, y + 2, S.w - 2, S.h - 4); if (s === 1) fill(ctx, '#ffd23a', S.x + 1, y + 3, S.w - 4, 3); fill(ctx, s ? '#04030a' : '#2a2838', S.x + 3, y + S.h / 2 - 1, S.w - 8, 2); }      // each lamp with its belt
      fill(ctx, '#ffffff', S.x - 8, S.y + my * S.h + 4, 5, S.h - 8);                                                                                         // you: a white bar beside your row
      // it: a black square with two pale eyes on its row (a shape, not only a colour, so red-green colour-blind sight reads it too); hollow where it was only last seen
      const seen = sc.itVisible() ? ir : it.seenRow, ty = S.y + seen * S.h + 4; fill(ctx, '#04030a', S.x + 2, ty, S.w - 6, S.h - 8);
      if (sc.itVisible()) { const ey = ty + Math.round((S.h - 8) / 2) - 2; fill(ctx, '#ffffff', S.x + 5, ey, 2, 2); fill(ctx, '#ffffff', S.x + 10, ey, 2, 2); } else { fill(ctx, '#6a6a80', S.x + 3, ty + 1, S.w - 8, S.h - 10); fill(ctx, '#04030a', S.x + 4, ty + 2, S.w - 10, S.h - 12); }
    }
    // the lever, a line with a knob that follows your thumb
    if (sc.stick && playing && !window.Studio.fixed) {      // the thumb stick: a ring as far as a full push reaches, and the knob where your thumb is (any way now, not only up and down)
      const s = sc.stick, k = sc.knob || s; ctx.globalAlpha = 0.4; for (let i = 0; i < 200; i++) { const a = i / 200 * TAU; fill(ctx, '#ffffff', Math.round(s.x + Math.cos(a) * 45), Math.round(s.y + Math.sin(a) * 45), 2, 2); }      // an unbroken ring, not a dotted one
      ctx.globalAlpha = (P.th || 0) > 0.05 ? 0.8 : 0.5; for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); fill(ctx, (P.th || 0) > 0.05 ? GREEN : '#ffffff', Math.round(k.x) - w, Math.round(k.y) + j, w * 2 + 1, 1); } ctx.globalAlpha = 1; }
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
      let rows = []; const hy = Math.min(H, 640) - 44;
      if (sc.msg && sc.msg.str) rows.push([sc.msg.str, sc.msg.col]);
      else if (t < 5.5 && sc.itVisible() && it.moves === 0 && !(cache && cache.zoomed)) rows.push([`THAT IS IT, IN ROW ${ir + 1}`, RED], ['IT ONLY MOVES IN THE DARK', PALE], [touch ? 'DRAG TO WALK, ANY WAY' : 'ARROWS WALK, ANY WAY', PALE]);      // free movement: the aisle, and the gaps between the seat rows
      else if (!sc.firstMove) rows.push([touch ? 'DRAG UP TO WALK. SMOKE COMES' : 'PRESS UP. THE SMOKE COMES', PALE]);
      else if (sc.itVisible() && ir === my) rows.push(['IT IS IN YOUR ROW. GO', RED], ['THE LIGHT HOLDS IT', PALE]);
      else if (P.y < Y0 + 14 && sc.open < C.DOOR && (sc.flicker(my) || sc.smokeY - P.y < 70)) rows.push(['HOLD STILL AT THE DOOR', GREEN], sc.flicker(my) ? [sc.calls > 0 ? (touch ? 'LIGHT GOING: TAP YOUR ROW' : 'LIGHT GOING: CLICK YOUR ROW') : 'YOUR LIGHT IS GOING', ORANGE] : ['THE SMOKE IS ON YOU', RED]);      // at the door MOVE or UP was wrong: stepping off drains the door
      else if (sc.flicker(my)) rows.push(['YOUR LIGHT IS GOING', ORANGE], [sc.calls > 0 ? (touch ? 'FIND LIGHT, OR TAP A ROW' : 'FIND LIGHT, OR CLICK A ROW') : 'FIND LIGHT', PALE]);      // MOVE alone sent a first-timer up into the dark row it had crept into
      else if (sc.smokeY - P.y < 70) rows.push(['THE SMOKE IS ON YOU. UP', RED]);
      else if (P.y < Y0 + 14 && sc.open < C.DOOR) rows.push(['HOLD STILL AT THE DOOR', GREEN]);
      else if (!sc.itVisible() && !sc.passed && it.moves > 0 && !sc.lit(my) && t < 40) rows.push(['IN THE DARK, AND IT IS LOOSE', RED], [sc.calls > 0 ? 'FIND LIGHT, OR TAP A ROW' : 'FIND LIGHT', PALE]);
      else if (cache && cache.goT != null && t - cache.goT < 3.5) rows.push(['IT CANNOT CROSS A LIT ROW', PALE], ['UNSEEN. A LIT ROW IS SAFE', PALE]);      // the rule for your first steps
      else if (sc.called === 0 && t < 24) rows.push([touch ? 'TAP ANY ROW TO LIGHT IT 2 S' : 'CLICK A ROW TO LIGHT IT 2 S', PALE], [touch ? 'OR ITS LAMP ON THE RIGHT' : 'SPACE LIGHTS THE ROW AHEAD', PALE]);
      else if (!sc.itVisible() && !sc.passed && it.moves > 0 && t < 30) rows.push(['IT IS LOOSE IN THE DARK', PALE], ['WAIT IN LIGHT', PALE]);
      // a line stays at least 0.8 s, so none flashes by unread; an event (a message) or a red warning replacing a calm line comes at once
      if (cache) { const key = rows.map((r) => r[0]).join(' / '), urgent = !!(sc.msg && sc.msg.str) || rows.some((r) => r[1] === RED);
        if (key !== cache.hintKey) { if (cache.hintKey == null || t - cache.hintT >= 0.8 || t < cache.hintT || (urgent && !cache.hintUrgent)) { cache.hintKey = key; cache.hintRows = rows; cache.hintT = t; cache.hintUrgent = urgent; } else rows = cache.hintRows; }
        cache.hint = rows.length ? rows.map((r) => r[0]).join(' / ') : ''; }      // the line on screen, for the test tools
      if (rows.length) lines(ctx, rows, hy - 18 * (rows.length - 1));
    } else if (sc.endT > (sc.state === 'won' ? 2.15 : 1.35)) {
      // the end panel, where it does not hide how the run ended: at the top if you lie in the lower half of the cabin
      const won = sc.state === 'won', y = !won && P.y > H * 0.52 ? 74 : H - 150;
      panel(ctx, 14, y - 14, 332, 146);
      text(ctx, won ? 'INTO THE COCKPIT' : 'THE CABIN KEEPS YOU', 180, y, 3, won ? GREEN : RED, null);
      text(ctx, won ? 'THE DOOR SHUTS BEHIND YOU' : sc.why, 180, y + 32, 2, '#ffffff', null);
      text(ctx, `ROWS ${won ? ROWS : ROWS - 1 - my}/${ROWS}   TIME ${Math.round(t - sc.endT)}S`, 180, y + 58, 2, PALE, null);      // a win has crossed all sixteen (it said 15/16); MOVES was its moves, which read as yours
      if (won) text(ctx, it.moves ? `IT MOVED ${it.moves}X IN THE DARK` : 'IT NEVER MOVED', 180, y + 80, 2, GOLD, null);
      if (!won) text(ctx, sc.why.startsWith('IT') ? `IT ROSE FROM ROW ${ir + 1}` : 'TIP: THE SMOKE NEVER WAITS', 180, y + 80, 2, GOLD, null);
      if (sc.endT > (won ? 2.2 : 1.5)) text(ctx, touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, y + 108, 2, Math.sin(t * 4) > -0.3 ? '#ffffff' : DIMC, null);
    }
  }

  window.BBPixel = { frame, cache: () => cache, rowAt, rowPoint, strip: STRIP, steps: buildSteps, sht, ri: () => RI, names: NAMES };
})();
