// Thin Ice — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine, palette and font are shared with games/night-ferry/pixel.js and games/night-train/pixel.js.
// Each pixel stores a colour ramp + shade step. The lake is built once per crossing; the walker, the thing, holes, cracks and
// light are drawn each frame. Light comes in clean rings from the lantern you carry; beyond it everything is cold moonlight.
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
    ice: ['#07111c', '#0c1a28', '#132536', '#1c3246', '#284358', '#38586e'],      // bare lake ice at night
    frost: ['#141d2c', '#232f44', '#3a4a62', '#5a6c86', '#8a9cb4', '#c6d4e2'],    // snow, and the white of cracked ice
    coat: ['#260c06', '#4e1c0c', '#802e12', '#b4481a', '#dc6c2c', '#f69c58'],     // the walker's parka
    glow: ['#2a0308', '#5c0612', '#98101e', '#d42430', '#ff5a4e', '#ffb09a'],     // what shines up through the ice before it comes
    skin: ['#2a1612', '#4e2a20', '#7a4632', '#a8684a', '#cc8c66', '#e8b48e'],
    gum: ['#12060a', '#260a12', '#40101c', '#5e1a28', '#822a38', '#a8444e'],      // the inside of its mouth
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
    const b = { W, H, R: new Int8Array(N).fill(-1), S: new Int8Array(N), EM: new Uint8Array(N), ID: new Uint8Array(N), L: null, box: {} };      // light is worked out per frame here, so no light plane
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


  // ---------- Thin Ice: a frozen lake at night, seen from close above ----------
  // The rules (game.js) measure the lake in their own units; here it is drawn twice that size, pixel for pixel,
  // and the screen is a window that follows you across it. Nothing is enlarged: every pixel on screen is one drawn pixel.
  const TAU = Math.PI * 2, W = 360, Z = 2;
  const LK = { L: 1800, X0: 20, X1: 340, FAR: 76, NEAR: 1740, HOLE: 22, CRACK: 46, SEE: 150, DEAF: 2.2, STAMP_CD: 6, COLD: 55, SPREAD: 1.0 };      // the same numbers as in game.js
  const LX0 = -20, LY0 = -70, W2 = 800, H2 = 3880;      // the part of the rules' world that is drawn (x -20..380, y -70..1870), and its size in pixels
  const wx = (lx) => (lx - LX0) * Z, wy = (ly) => (ly - LY0) * Z;
  const ICE = 0, THIN = 1, SNOW = 2, SOLID = 3;      // what the ground is, kept in the lake buffer's ID plane: the shadow under the ice shows through the first two only
  const D0 = 22, D1 = 54;      // the strip along the top: a row of figures, then the crossing in small
  const R3 = 64, R2 = 150, R1 = LK.SEE * Z;      // the lantern's three rings of light; the outer one is exactly how far you see under the ice
  // moonlight: every colour again, drained and blue
  const COLD32 = new Uint32Array(NAMES.length * 6);
  NAMES.forEach((k, i) => RAMP[k].forEach((h, s) => {
    const r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), bl = parseInt(h.slice(5, 7), 16), l = 0.3 * r + 0.59 * g + 0.11 * bl, m = 0.62;
    const R = Math.round(r * (1 - m) + l * 0.5 * m), G = Math.round(g * (1 - m) + l * 0.66 * m), B = Math.round(bl * (1 - m) + Math.min(255, l * 1.0 + 6) * m);
    COLD32[i * 6 + s] = ((255 << 24) | (B << 16) | (G << 8) | R) >>> 0;
  }));
  let cache = null;

  // ---------- pieces of the lake that never move ----------
  // a slanted lens of clearer or frostier ice: big clean shapes, never speckle
  function lens(wb, cx, cy, rx, ry, rot, sh) {
    const c = Math.cos(rot), s = Math.sin(rot), m = Math.max(rx, ry);
    for (let py = Math.max(0, Math.floor(cy - m)); py <= Math.min(wb.H - 1, cy + m); py++) for (let px = Math.max(0, Math.floor(cx - m)); px <= Math.min(wb.W - 1, cx + m); px++) {
      const dx = px - cx, dy = py - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry; if (u * u + v * v > 1) continue;
      const i = py * wb.W + px; if (wb.ID[i] === ICE && wb.R[i] === RI.ice) wb.S[i] = sh;
    }
  }
  // one step darker where something stands on snow or ice
  function shade(b, x, y, rx, ry) { for (let py = Math.max(0, Math.ceil(y - ry)); py <= Math.min(b.H - 1, y + ry); py++) for (let px = Math.max(0, Math.ceil(x - rx)); px <= Math.min(b.W - 1, x + rx); px++) { const nx = (px - x) / rx, ny = (py - y) / ry, i = py * b.W + px; if (nx * nx + ny * ny <= 1 && b.EM[i] === 0 && b.S[i] > 0 && (b.R[i] === RI.frost || b.R[i] === RI.ice)) b.S[i] -= 1; } }
  // a pine seen from a little above: four skirts, snow on the side the moon is on. (x, y) is the foot of the trunk
  function pine(b, x, y, h, seed) {
    x = Math.round(x); y = Math.round(y);
    shade(b, x - 6, y + 1, 10, 3);
    b.rect(x - 1, y - 5, 3, 6, 'wood', 1, SOLID);
    const tiers = 4, th = Math.round((h - 4) / 2.5), step = (h - 4 - th) / (tiers - 1);
    for (let k = tiers - 1; k >= 0; k--) {
      const ay = Math.round(y - h + k * step), wk = 4.5 + k * 3.1 + hash(seed, k) * 1.5;
      for (let r = 0; r <= th; r++) {
        const hw = Math.max(0.6, wk * Math.pow(r / th, 0.85)), py = ay + r;
        for (let px = Math.ceil(x - hw); px <= Math.floor(x + hw); px++) {
          const dx = px - x, snowy = r < th - 1 && (dx > hw - 2.4 || (r < 3 && dx >= 0));
          if (snowy) b.put(px, py, 'frost', dx > hw - 1.2 || r < 2 ? 5 : 4, SOLID);
          else b.put(px, py, 'pine', r >= th - 1 ? 1 : dx < -hw + 1.3 ? 1 : dx < 0 ? 2 : 3, SOLID);
        }
      }
    }
  }
  // a low skerry: bare rock round the edge, snow lying on top, a cairn so each one is a landmark. Its footprint is the rule's circle
  function skerry(b, cx, cy, R, seed) {
    shade(b, cx - 5, cy + 5, R + 2, R + 1);
    const rim = (a) => R * (0.955 + 0.045 * Math.sin(a * 3 + seed) * Math.sin(a * 5 + seed * 2));
    for (let py = Math.floor(cy - R); py <= cy + R; py++) for (let px = Math.floor(cx - R); px <= cx + R; px++) {
      const dx = px + 0.5 - cx, dy = py + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), rr = rim(a); if (d > rr) continue;
      const nx = dx / R, ny = dy / R, l = nx * 0.5 - ny * 0.75, edge = rr - d;
      // the snow cap sits a little up and back from the southern edge, where the rock face shows
      const cap = Math.hypot(dx + 1, dy + R * 0.13) < R * (0.8 + 0.05 * Math.sin(a * 4 + seed * 3));
      if (cap) { const ce = R * 0.8 - Math.hypot(dx + 1, dy + R * 0.13); b.put(px, py, 'frost', ce < 2 && l < 0 ? 3 : l > 0.32 ? 5 : 4, SOLID); }
      else b.put(px, py, 'rock', edge < 1.5 ? 1 : ny > 0.45 ? ((px + Math.floor(seed)) % 11 === 0 ? 1 : 2) : l > 0.2 ? 4 : 3, SOLID);
    }
    // loose stones and a cairn
    [[-0.45, 0.2, 5], [0.38, 0.42, 4], [0.5, -0.2, 3.5]].forEach(([ox, oy, r], k) => { const sx = cx + ox * R, sy = cy + oy * R; shade(b, sx - 2, sy + 2, r + 1, r * 0.6); b.ell(sx, sy, r, r * 0.8, 'rock', (px, py, nx, ny) => (ny < -0.2 ? 5 : nx * 0.5 - ny * 0.7 > 0 ? 4 : 2), SOLID); b.ell(sx + 0.5, sy - r * 0.45, r * 0.75, r * 0.4, 'frost', 5, SOLID); });
    const kx = Math.round(cx + Math.sin(seed) * R * 0.15), ky = Math.round(cy - R * 0.18);
    shade(b, kx - 5, ky + 2, 9, 3);
    [[0, 0, 7, 4], [0.5, -5, 5.5, 3.2], [-0.5, -9.5, 4, 2.6], [0, -13, 2.5, 2]].forEach(([ox, oy, rx, ry]) => b.ell(kx + ox, ky + oy, rx, ry, 'rock', (px, py, nx, ny) => (ny < -0.35 ? 5 : nx > 0.1 ? 4 : nx > -0.5 ? 3 : 2), SOLID));
    b.ell(kx, ky - 15, 2.4, 1.3, 'frost', 5, SOLID);
    // dry grass standing out of the snow
    [[-0.2, -0.5], [0.25, 0.1], [-0.55, -0.15]].forEach(([ox, oy], k) => { const gx = Math.round(cx + ox * R), gy = Math.round(cy + oy * R); for (let j = -2; j <= 2; j++) b.line(gx + j, gy, gx + j * 2 + (k - 1), gy - 6 - (j & 1) * 2, 'straw', j > 0 ? 4 : 3, 1, SOLID); });
  }
  // the hut on the far shore: log walls, a door, one lit window, snow on the roof, a chimney. (cx, by) is the middle of the front wall's foot
  function hut(b, cx, by) {
    const x0 = cx - 38, x1 = cx + 38, wt = by - 40;
    shade(b, cx - 8, by + 3, 48, 6);
    b.rect(x0, wt, 76, 40, 'plank', (px, py) => ((py - wt) % 6 === 5 ? 1 : px > cx + 14 ? 3 : px < x0 + 6 ? 1 : 2), SOLID);
    for (let r = 0; r < 7; r++) { b.rect(x0 - 2, wt + r * 6, 3, 5, 'plank', 1, SOLID); b.rect(x1 - 1, wt + r * 6, 3, 5, 'plank', 3, SOLID); }      // the log ends at the corners
    b.rect(cx - 13, by - 25, 15, 25, 'wood', 3, SOLID); b.rect(cx - 11, by - 23, 11, 23, 'wood', (px, py) => ((px - cx) % 4 === 0 ? 0 : 1), SOLID); b.rect(cx - 3, by - 12, 2, 2, 'gold', 4, SOLID);      // the door
    b.rect(cx + 9, by - 28, 19, 16, 'wood', 3, SOLID); b.rect(cx + 11, by - 26, 15, 12, 'fire', (px, py) => (py < by - 21 ? 5 : 4), SOLID, 1);      // the window, lit
    b.rect(cx + 18, by - 26, 1, 12, 'wood', 1, SOLID); b.rect(cx + 11, by - 20, 15, 1, 'wood', 1, SOLID); b.rect(cx + 8, by - 12, 21, 2, 'frost', 5, SOLID);
    // the roof slopes towards you, deep in snow; icicles along the eave
    b.poly([[x0 - 8, wt + 3], [x1 + 8, wt + 3], [x1 + 1, wt - 30], [x0 - 1, wt - 30]], 'frost', (px, py) => (py < wt - 26 ? 5 : py > wt - 1 ? 3 : px > cx + 20 ? 5 : 4), SOLID);
    b.rect(x0 - 8, wt + 3, 92, 2, 'frost', 2, SOLID);
    for (let x = x0 - 6; x < x1 + 8; x += 3 + Math.floor(hash(x, 5) * 4)) { const n = 2 + Math.floor(hash(x, 9) * 4); for (let j = 0; j < n; j++) b.put(x, wt + 5 + j, 'sp1', j === 0 ? 5 : 4, SOLID); }
    b.rect(cx + 20, wt - 40, 10, 16, 'rock', (px, py) => (px > cx + 26 ? 4 : (py + px) % 5 === 0 ? 2 : 3), SOLID); b.rect(cx + 19, wt - 42, 12, 3, 'frost', 5, SOLID);      // the chimney
    // split logs stacked under the eave, and the trodden way down to the ice
    for (let j = 0; j < 3; j++) for (let k = 0; k < 5 - j; k++) { const lx = x1 + 10 + k * 6 + j * 3, ly = by - 4 - j * 5; b.ell(lx, ly, 3, 3, 'wood', (px, py, nx, ny) => (nx * nx + ny * ny < 0.2 ? 4 : ny < -0.3 ? 3 : 2), SOLID); }
    b.rect(x1 + 6, by - 19, 30, 3, 'frost', 5, SOLID);
  }
  function lamppost(b, x, y) {      // a pole with a lantern hung from its arm; (x, y) is its foot
    shade(b, x - 5, y + 1, 8, 2.5);
    b.rect(x - 1, y - 40, 3, 41, 'wood', (px) => (px > x ? 3 : 1), SOLID); b.rect(x - 1, y - 40, 12, 2, 'wood', 2, SOLID); b.rect(x - 2, y - 43, 5, 3, 'frost', 5, SOLID);
    b.rect(x + 9, y - 38, 1, 4, 'ink', 1, SOLID); b.rect(x + 6, y - 34, 7, 2, 'ink', 2, SOLID); b.rect(x + 7, y - 32, 5, 7, 'fire', (px, py) => (py < y - 29 ? 5 : 4), SOLID, 1); b.rect(x + 6, y - 25, 7, 2, 'ink', 2, SOLID);
  }
  function boat(b, cx, cy) {      // a rowing boat turned keel-up for the winter
    shade(b, cx - 6, cy + 5, 30, 8);
    b.ell(cx, cy, 30, 10, 'plank', (px, py, nx, ny) => (ny > 0.55 ? 1 : (px - cx) % 9 === 0 ? 1 : nx * 0.4 - ny * 0.8 > 0.2 ? 3 : 2), SOLID);
    b.ell(cx + 1, cy - 4, 25, 5, 'frost', (px, py, nx, ny) => (ny < -0.2 ? 5 : 4), SOLID); b.rect(cx - 27, cy - 1, 54, 1, 'wood', 1, SOLID);
  }

  // ---------- the strip along the top: the crossing in small, seen from the side ----------
  const TX0 = 26, TXW = 308, TICE = D0 + 22;      // where the lake lies in the strip, and the row of its ice
  function buildTop(sd) {
    const tp = Buf(W, D1);
    tp.rect(0, 0, W, D0, 'ink', 0, 0, 3);
    for (let y = D0; y < TICE; y++) tp.rect(0, y, W, 1, 'skyA', y < D0 + 7 ? 2 : y < D0 + 14 ? 3 : 4, 0, 3);
    for (let i = 0; i < 26; i++) tp.put(hash(i, sd + 81) * W, D0 + 1 + hash(i, sd + 82) * 13, 'white', hash(i, sd + 83) < 0.3 ? 4 : 2, 0, 3);
    tp.ell(306, D0 + 8, 5, 5, 'cream', (px, py, nx, ny) => (nx < -0.3 && ny > -0.2 ? 4 : 5), 0, 3); tp.put(304, D0 + 7, 'cream', 4, 0, 3); tp.put(308, D0 + 10, 'cream', 4, 0, 3);
    for (let x = 0; x < W; x++) { const top = Math.round(TICE - 5 - fbm(x * 0.03, sd + 84) * 7); tp.rect(x, top, 1, TICE - top, 'hill', 1, 0, 3); }      // the far woods
    for (let x = 3, k = 0; x < W; x += 5 + Math.floor(hash(k, sd + 85) * 6), k++) { const top = Math.round(TICE - 5 - fbm(x * 0.03, sd + 84) * 7), ph = 4 + Math.floor(hash(k, sd + 86) * 5); for (let r = 0; r < ph; r++) tp.rect(x - Math.floor(r / 2), top - ph + r, 1 + 2 * Math.floor(r / 2), 1, 'hill', 1, 0, 3); }
    tp.rect(0, TICE, W, 1, 'ice', 5, 0, 3); tp.rect(0, TICE + 1, W, 1, 'ice', 4, 0, 3); tp.rect(0, TICE + 2, W, 1, 'ice', 2, 0, 3);
    tp.rect(0, TICE + 3, W, D1 - TICE - 3, 'water', (px, py) => (py < TICE + 6 ? 1 : 0), 0, 3);
    // the shore you leave, with its lamp; the shore you are making for, with the hut
    tp.poly([[0, TICE + 3], [0, TICE - 5], [10, TICE - 7], [18, TICE - 4], [TX0 - 1, TICE], [TX0 - 1, TICE + 3]], 'frost', (px, py) => (py < TICE - 4 ? 5 : 4), 0, 3);
    tp.rect(13, TICE - 13, 1, 8, 'wood', 2, 0, 3); tp.rect(13, TICE - 13, 3, 1, 'wood', 2, 0, 3); tp.put(15, TICE - 11, 'fire', 5, 0, 3); tp.put(15, TICE - 12, 'fire', 4, 0, 3);
    const hx = TX0 + TXW + 6;
    tp.poly([[TX0 + TXW, TICE + 3], [TX0 + TXW, TICE], [hx - 2, TICE - 4], [W - 8, TICE - 6], [W, TICE - 5], [W, TICE + 3]], 'frost', (px, py) => (py < TICE - 3 ? 5 : 4), 0, 3);
    tp.rect(hx, TICE - 11, 13, 7, 'plank', (px, py) => (px > hx + 8 ? 3 : 2), 0, 3); tp.poly([[hx - 2, TICE - 11], [hx + 6, TICE - 16], [hx + 15, TICE - 11]], 'frost', 5, 0, 3);
    tp.rect(hx + 8, TICE - 9, 3, 3, 'fire', 5, 0, 3); tp.rect(hx + 3, TICE - 8, 2, 4, 'wood', 1, 0, 3); tp.rect(hx + 10, TICE - 18, 2, 4, 'rock', 3, 0, 3);
    return tp;
  }

  // ---------- the whole lake, drawn once for each crossing ----------
  function build(sc, H, ctx) {
    const wb = Buf(W2, H2), R = wb.R, Sx = wb.S, ID = wb.ID, sd = (window.Studio.seed % 9973) + 1;
    const x0 = wx(LK.X0), x1 = wx(LK.X1), yF = wy(LK.FAR), yN = wy(LK.NEAR);
    const rnd = (k, j) => hash(k, sd + j);
    R.fill(RI.frost); Sx.fill(2); ID.fill(SOLID);
    // the snow on the land lies in long soft drifts
    for (let k = 0; k < 150; k++) {
      const cx = rnd(k, 61) * W2, cy = rnd(k, 62) * H2, rx = 20 + rnd(k, 63) * 50, ry = 5 + rnd(k, 64) * 9, c = Math.cos(-0.25), s = Math.sin(-0.25);
      for (let py = Math.max(0, Math.floor(cy - rx)); py <= Math.min(H2 - 1, cy + rx); py++) for (let px = Math.max(0, Math.floor(cx - rx)); px <= Math.min(W2 - 1, cx + rx); px++) { const dx = px - cx, dy = py - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry; if (u * u + v * v <= 1) Sx[py * W2 + px] = v < -0.2 ? 3 : 2 + (k & 1); }
    }
    // the ice, with an edge the snow has drifted over a little
    for (let y = yF; y < yN; y++) { const o = y * W2, a = x0 + 1 + Math.floor(fbm(y * 0.021, sd) * 5), c = x1 - 1 - Math.floor(fbm(y * 0.019, sd + 3) * 5); R.fill(RI.ice, o + a, o + c); Sx.fill(3, o + a, o + c); ID.fill(ICE, o + a, o + c); Sx[o + a - 1] = 3; Sx[o + a] = 1; Sx[o + a + 1] = 2; Sx[o + c] = 4; Sx[o + c + 1] = 3; Sx[o + c - 1] = 2; }
    for (let x = x0; x < x1; x++) {
      const tf = Math.floor(fbm(x * 0.023, sd + 5) * 5), tn = Math.floor(fbm(x * 0.02, sd + 7) * 5);
      for (let j = 0; j < tf; j++) { const i = (yF + j) * W2 + x; R[i] = RI.frost; Sx[i] = 3; ID[i] = SOLID; }
      for (let j = 0; j < tn; j++) { const i = (yN - 1 - j) * W2 + x; R[i] = RI.frost; Sx[i] = 4; ID[i] = SOLID; }
      const f = (yF + tf) * W2 + x, n = (yN - 1 - tn) * W2 + x;
      if (ID[f] === ICE) { Sx[f] = 1; Sx[f + W2] = 2; } if (ID[n] === ICE) Sx[n] = 2; Sx[n + W2] = 4; if (tn & 1) Sx[n + 2 * W2] = 3;
    }
    // clearer lanes and frostier ones, laid down by the wind; then the long cracks every frozen lake has
    for (let k = 0; k < 190; k++) lens(wb, x0 + rnd(k, 1) * (x1 - x0), yF + rnd(k, 2) * (yN - yF), 24 + rnd(k, 3) * 70, 4 + rnd(k, 4) * 11, -0.32 + (rnd(k, 5) - 0.5) * 0.22, rnd(k, 6) < 0.56 ? 2 : 4);
    const iceLine = (xa, ya, xb, yb, sh) => { const n = Math.max(1, Math.ceil(Math.hypot(xb - xa, yb - ya))); for (let i = 0; i <= n; i++) { const px = Math.round(xa + (xb - xa) * i / n), py = Math.round(ya + (yb - ya) * i / n); if (px < 0 || py < 0 || px >= W2 || py >= H2) continue; const q = py * W2 + px; if (ID[q] === ICE && R[q] === RI.ice) Sx[q] = sh; } };
    for (let k = 0; k < 46; k++) {
      let x = x0 + rnd(k, 11) * (x1 - x0), y = yF + rnd(k, 12) * (yN - yF), a = rnd(k, 13) * TAU; const n = 4 + Math.floor(rnd(k, 14) * 6);
      for (let j = 0; j < n; j++) { const len = 14 + rnd(k * 31 + j, 15) * 28, nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len; iceLine(x, y, nx, ny, 5); if (rnd(k * 17 + j, 16) < 0.35) { const ba = a + (rnd(k + j, 18) < 0.5 ? 0.9 : -0.9), bl = 8 + rnd(k * 7 + j, 19) * 14; iceLine(nx, ny, nx + Math.cos(ba) * bl, ny + Math.sin(ba) * bl, 4); } x = nx; y = ny; a += (rnd(k * 13 + j, 17) - 0.5) * 1.1; }
    }
    // snow lying on the ice: quiet to walk on, and nothing under it can be seen. Each drift is the rule's circle
    sc.snow.forEach((q, k) => {
      const cx = wx(q.x), cy = wy(q.y), r = q.r * Z;
      for (let py = Math.floor(cy - r); py <= cy + r; py++) for (let px = Math.floor(cx - r); px <= cx + r; px++) {
        if (px < 0 || py < 0 || px >= W2 || py >= H2) continue; const dx = px + 0.5 - cx, dy = py + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx), rr = r - 2.5 + 2.5 * Math.sin(a * 5 + k) * Math.sin(a * 3 + k * 2); if (d > rr) continue;
        const i = py * W2 + px; if (ID[i] !== ICE) continue;
        const l = (dx * 0.5 - dy * 0.75) / r, e = rr - d, lobe = Math.hypot(dx - r * 0.22, dy + r * 0.3) < r * (0.56 + 0.05 * Math.sin(a * 4 + k)); R[i] = RI.frost; ID[i] = SNOW; Sx[i] = e < 2 ? (l > 0.1 ? 5 : 2) : e < 6 && l < -0.15 ? 3 : lobe ? 5 : 4;
      }
      // the wind has combed it
      for (let j = 0; j < 4; j++) { const ar = r * (0.3 + j * 0.16), a0 = -2.4 + rnd(k * 9 + j, 31) * 0.5, a1 = a0 + 1.1 + rnd(k * 9 + j, 32) * 0.7; for (let a = a0; a < a1; a += 1 / ar) { const px = Math.round(cx + Math.cos(a) * ar * 1.25 - 4), py = Math.round(cy + Math.sin(a) * ar * 0.7 + r * 0.25); if (px < 0 || py < 0 || px >= W2 || py >= H2) continue; const i = py * W2 + px; if (ID[i] === SNOW && Sx[i] >= 4) Sx[i] = 3; } }
    });
    // thin ice: dark, glassy, cracked, with a pale edge. It carries a walk and nothing more
    sc.thin.forEach((q, k) => {
      const cx = wx(q.x), cy = wy(q.y), r = q.r * Z;
      for (let py = Math.floor(cy - r); py <= cy + r; py++) for (let px = Math.floor(cx - r); px <= cx + r; px++) {
        if (px < 0 || py < 0 || px >= W2 || py >= H2) continue; const dx = px + 0.5 - cx, dy = py + 0.5 - cy, d = Math.hypot(dx, dy); if (d > r) continue;
        const i = py * W2 + px, e = r - d;
        if (ID[i] === ICE) { ID[i] = THIN; if (e < 1.3) { R[i] = RI.frost; Sx[i] = 4; } else { R[i] = RI.deep; const g = dx + dy * 0.8; Sx[i] = e < 4.5 ? 1 : Math.abs(g - r * 0.25) < 2.2 || Math.abs(g + r * 0.4) < 1.1 ? 4 : 3; } }
        else if (ID[i] === SNOW) { R[i] = RI.frost; Sx[i] = e < 1.3 ? 5 : e < 4 ? 0 : 1; }      // thin ice under snow: the snow lies grey and sunken
      }
      const crack = (xa, ya, xb, yb, sh) => { const n = Math.max(1, Math.ceil(Math.hypot(xb - xa, yb - ya))); for (let i = 0; i <= n; i++) { const px = Math.round(xa + (xb - xa) * i / n), py = Math.round(ya + (yb - ya) * i / n); if (Math.hypot(px - cx, py - cy) > r - 2 || px < 0 || py < 0 || px >= W2 || py >= H2) continue; const j = py * W2 + px; if (ID[j] === THIN || ID[j] === SNOW) { R[j] = RI.frost; Sx[j] = sh; } } };
      q.lines.forEach(([a, kk, b2]) => { const sx = cx + Math.cos(a) * r * 0.2, sy = cy + Math.sin(a) * r * 0.2, ex = sx + Math.cos(b2) * r * 0.7 * kk, ey = sy + Math.sin(b2) * r * 0.7 * kk, fx = sx + Math.cos(b2 + 0.9) * r * 0.75 * kk, fy = sy + Math.sin(b2 + 0.9) * r * 0.75 * kk; crack(sx, sy, ex, ey, 5); crack(ex, ey, fx, fy, 5); crack((sx + ex) / 2, (sy + ey) / 2, (sx + ex) / 2 + Math.cos(b2 - 1.1) * r * 0.3, (sy + ey) / 2 + Math.sin(b2 - 1.1) * r * 0.3, 4); });
    });
    // rock: solid ground
    sc.islands.forEach((q, k) => skerry(wb, Math.round(wx(q.x)), Math.round(wy(q.y)), q.r * Z, sd + k * 3.7));
    // the banks: reeds through the ice at the edge, stones, and the pines behind
    for (let y = yF + 30, k = 0; y < yN - 20; y += 46 + rnd(k, 41) * 70, k++) {
      const left = k & 1, ex = left ? x0 + 3 + rnd(k, 42) * 8 : x1 - 4 - rnd(k, 42) * 8;
      if (rnd(k, 43) < 0.6) for (let j = 0; j < 7; j++) { const bx = Math.round(ex + (j - 3) * 2 + rnd(k * 7 + j, 44) * 2), hh = 7 + rnd(k * 7 + j, 45) * 9; wb.line(bx, y, bx + (rnd(k + j, 46) - 0.5) * 5, y - hh, 'reed', 4, 1, SOLID); wb.put(bx + (rnd(k + j, 46) - 0.5) * 5, y - hh, 'straw', 4, SOLID); }
      else { const bx = left ? x0 - 6 - rnd(k, 47) * 6 : x1 + 6 + rnd(k, 47) * 6, r = 5 + rnd(k, 48) * 5; shade(wb, bx - 3, y + 2, r + 2, r * 0.6); wb.ell(bx, y, r, r * 0.75, 'rock', (px, py, nx, ny) => (ny < -0.25 ? 5 : nx * 0.5 - ny * 0.7 > 0 ? 3 : 2), SOLID); wb.ell(bx + 1, y - r * 0.4, r * 0.8, r * 0.38, 'frost', 5, SOLID); }
    }
    for (let x = x0 + 20, k = 0; x < x1 - 20; x += 38 + rnd(k, 71) * 64, k++) {
      const far = k & 1, y = far ? yF - 3 - rnd(k, 72) * 8 : yN + 5 + rnd(k, 72) * 8; if (Math.abs(x - wx(180)) < 60) continue;
      if (rnd(k, 73) < 0.55) for (let j = 0; j < 6; j++) { const bx = Math.round(x + (j - 3) * 2 + rnd(k * 7 + j, 74) * 2), hh = 6 + rnd(k * 7 + j, 75) * 8; wb.line(bx, y, bx + (rnd(k + j, 76) - 0.5) * 5, y - hh, 'reed', 4, 1, SOLID); wb.put(bx + (rnd(k + j, 76) - 0.5) * 5, y - hh, 'straw', 4, SOLID); }
      else { const r = 4 + rnd(k, 78) * 5; shade(wb, x - 3, y + 2, r + 2, r * 0.6); wb.ell(x, y, r, r * 0.75, 'rock', (px, py, nx, ny) => (ny < -0.25 ? 5 : nx * 0.5 - ny * 0.7 > 0 ? 3 : 2), SOLID); wb.ell(x + 1, y - r * 0.4, r * 0.8, r * 0.38, 'frost', 5, SOLID); }
    }
    const trees = [];
    for (let y = 170, k = 0; y < H2 - 90; y += 20 + rnd(k, 51) * 22, k++) { trees.push([8 + rnd(k, 52) * 40, y, 36 + rnd(k, 53) * 20, k]); trees.push([W2 - 8 - rnd(k, 54) * 40, y + 9, 36 + rnd(k, 55) * 20, k + 500]); }
    for (let row = 0; row < 5; row++) for (let x = -6 + (row & 1) * 11, k = 0; x < W2 + 10; x += 17 + rnd(row * 97 + k, 56) * 12, k++) trees.push([x, 34 + row * 28 + rnd(row * 97 + k, 57) * 10, 38 + rnd(row * 97 + k, 58) * 22, 1000 + row * 97 + k]);
    [[250, 236, 44], [296, 262, 38], [520, 240, 46], [566, 266, 40], [222, 270, 36], [604, 244, 42]].forEach(([x, y, h], k) => trees.push([x, y, h, 3000 + k]));
    for (let row = 0; row < 3; row++) for (let x = -4 + (row & 1) * 13, k = 0; x < W2 + 10; x += 19 + rnd(row * 53 + k, 59) * 14, k++) trees.push([x, H2 - 62 + row * 26 + rnd(row * 53 + k, 60) * 8, 40 + rnd(row * 53 + k, 65) * 20, 2000 + row * 53 + k]);
    trees.sort((a, c) => a[1] - c[1]);
    const hx = Math.round(wx(180)), hy = yF - 30, ly = yN + 46;
    let hutDone = false;
    trees.forEach(([x, y, h, k]) => { if (!hutDone && y > hy) { hut(wb, hx, hy); hutDone = true; } pine(wb, x, y, h, k); });
    // the trodden way from the door to the ice, and your own tracks down to the lake
    for (let j = 0; j < 7; j++) { const py = hy + 4 + j * 4, px = hx - 6 + (j & 1) * 5; if (py < yF - 1) wb.rect(px, py, 2, 3, 'frost', 1, SOLID); }
    boat(wb, hx - 74, ly + 18); lamppost(wb, hx + 34, ly + 6);
    wb.rect(hx - 13, yN + 4, 26, 34, 'plank', (px, py) => ((py - yN) % 6 === 3 ? 1 : px > hx + 4 ? 3 : 2), SOLID); wb.rect(hx - 15, yN + 4, 2, 34, 'wood', 1, SOLID); wb.rect(hx + 13, yN + 4, 2, 34, 'wood', 3, SOLID);      // a short board walk down the bank
    for (let j = 0; j < 9; j++) wb.rect(hx - 4 + (j & 1) * 6, yN + 44 + j * 9, 3, 4, 'frost', 1, SOLID);
    const b = Buf(W, H), img = ctx.createImageData(W, H);
    return { H, sc, snow: sc.snow, thin: sc.thin, islands: sc.islands, wb, b, img, out32: new Uint32Array(img.data.buffer), cx: 0, cy: 0, camOK: false, snap: false, dir: 1, ph: 0, lastT: 0,
      lights: [[hx + 19, hy - 6, 44, 84, 132], [hx + 43, ly - 22, 40, 76, 122]], hut: [hx, hy], parts: [], puffs: [], lastStrikes: 0, top: buildTop(sd) };
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    const H = window.Studio.view.height;
    if (!cache || cache.H !== H || cache.sc !== sc || cache.snow !== sc.snow || cache.thin !== sc.thin || cache.islands !== sc.islands) cache = build(sc, H, ctx);
    const C = cache, b = C.b, wb = C.wb, t = sc.t, P = sc.p, it = sc.it, VH = H - D1, playing = sc.state === 'playing';
    const dt = clamp(t - C.lastT, 0, 0.05); C.lastT = t;
    // the window follows you, looking a little ahead
    const px = wx(P.x), py = wy(P.y), tx = clamp(px - W / 2 + P.fx * 24, 0, W2 - W), ty = clamp(py - VH * 0.6 + P.fy * 36, 0, H2 - VH);
    if (!C.camOK || C.snap || t < 0.05) { C.cx = tx; C.cy = ty; C.camOK = true; C.snap = false; } else { const k = 1 - Math.exp(-dt * 5); C.cx += (tx - C.cx) * k; C.cy += (ty - C.cy) * k; }
    const camX = Math.round(C.cx), camY = Math.round(C.cy), SX = (lx) => Math.round(wx(lx)) - camX, SY = (ly) => Math.round(wy(ly)) - camY + D1;
    for (let y = 0; y < VH; y++) { const s = (camY + y) * W2 + camX, d = (y + D1) * W; b.R.set(wb.R.subarray(s, s + W), d); b.S.set(wb.S.subarray(s, s + W), d); b.EM.set(wb.EM.subarray(s, s + W), d); b.ID.set(wb.ID.subarray(s, s + W), d); }
    b.box = {};
    const st = { SX, SY, camX, camY, dt, playing };
    scene(sc, C, st);
    // the strip along the top
    b.R.set(C.top.R, 0); b.S.set(C.top.S, 0); b.EM.set(C.top.EM, 0); b.ID.fill(0, 0, D1 * W);
    const tpx = (ly) => Math.round(TX0 + clamp((LK.NEAR - ly) / (LK.NEAR - LK.FAR), 0, 1) * TXW);
    sc.holes.forEach((h) => { if (!h.own) b.rect(tpx(h.y) - 1, TICE, 3, 3, 'water', 0, 0, 3); });
    if ((it.state === 'prowl' || it.state === 'hunt') && Math.hypot(it.x - P.x, it.y - P.y) < LK.SEE && playing) { const ix = tpx(it.y); b.rect(ix - 5, TICE + 4, 9, 2, 'ink', 0, 0, 3); b.rect(ix - 9, TICE + 5, 5, 1, 'ink', 0, 0, 3); }
    if (it.state === 'tele') b.rect(tpx(it.sy) - 2, TICE + 3, 5, 2, 'glow', Math.floor(t * 6) & 1 ? 5 : 4, 0, 3);
    if (!(sc.state === 'lost' && sc.why !== 'THE COLD TOOK YOU')) { const mx = tpx(P.y); b.rect(mx - 1, TICE - 5, 3, 5, 'coat', 4, 0, 3); b.rect(mx - 1, TICE - 7, 3, 2, 'coat', 5, 0, 3); b.put(mx + 2, TICE - 3, 'fire', 5, 0, 3); b.rect(mx - 4, TICE, 9, 1, 'sp5', 4, 0, 3); }
    // light, in clean steps: three rings round the lantern, lamps where there are any, cold moonlight everywhere else
    const fl = [0, 1, 0, -1, 0, 2][Math.floor(t * 8) % 6], lit = [[st.lx, st.ly, (R3 + fl) * (R3 + fl), (R2 + fl) * (R2 + fl), R1 * R1]];
    C.lights.forEach(([lx0, ly0, r3, r2, r1]) => { const sx = lx0 - camX, sy = ly0 - camY + D1; if (sx > -r1 && sx < W + r1 && sy > D1 - r1 && sy < H + r1) lit.push([sx, sy, r3 * r3, r2 * r2, r1 * r1]); });
    const R8 = b.R, S8 = b.S, EM = b.EM, ID8 = b.ID, o32 = C.out32, nl = lit.length, dim = sc.state === 'ready' ? 1 : !playing && sc.endT > 0.45 ? 1 : 0;
    for (let i = 0, n = D1 * W; i < n; i++) o32[i] = COL32[R8[i] * 6 + S8[i]];
    const L0 = lit[0], llx = L0[0], lly = L0[1];
    for (let y = D1; y < H; y++) {
      let i = y * W; const ddy = y - lly, dy2 = ddy * ddy;      // the lantern's three rings cut this row in three spans; a lamp is only looked at on the rows it reaches
      const w1 = dy2 < L0[4] ? Math.sqrt(L0[4] - dy2) : -1, w2 = dy2 < L0[3] ? Math.sqrt(L0[3] - dy2) : -1, w3 = dy2 < L0[2] ? Math.sqrt(L0[2] - dy2) : -1;
      let oth = null; for (let k = 1; k < nl; k++) { const q = lit[k], d = y - q[1]; if (d * d < q[4]) (oth || (oth = [])).push(q); }
      for (let x = 0; x < W; x++, i++) {
        const r = R8[i], em = EM[i];
        if (em === 1 || em === 3) { o32[i] = COL32[r * 6 + S8[i]]; continue; }
        const ax = x < llx ? llx - x : x - llx; let lv = ax < w3 ? 3 : ax < w2 ? 2 : ax < w1 ? 1 : 0;
        if (oth !== null && lv < 3) for (let k = 0; k < oth.length; k++) { const q = oth[k], ex = x - q[0], ey = y - q[1], d2 = ex * ex + ey * ey; if (d2 < q[4]) { const v = d2 < q[2] ? 3 : d2 < q[3] ? 2 : 1; if (v > lv) lv = v; } }
        let sh = em === 2 ? 0 : (ID8[i] >= 10 ? S8[i] + (lv >= 2 ? 0 : lv - 2) : S8[i] + lv - 2) - dim;
        o32[i] = (lv ? COL32 : COLD32)[r * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)];
      }
    }
    let dx = 0, dy = 0;
    if (sc.shake > 0.5) { dx = Math.round(Math.sin(t * 61) * sc.shake * 0.7); dy = Math.round(Math.cos(t * 47) * sc.shake * 0.7); }
    if (dx || dy) { const tmp = C.tmp || (C.tmp = new Uint32Array(o32.length)); tmp.set(o32); for (let y = D1; y < H; y++) { const sy = clamp(y - dy, D1, H - 1) * W; for (let x = 0; x < W; x++) o32[y * W + x] = tmp[sy + clamp(x - dx, 0, W - 1)]; } }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.putImageData(C.img, 0, 0);
    ui(sc, ctx, C, st);
  }

  // ---------- the walker: parka, pack, scarf, a lantern in the right hand. (x, y) is the ground between the feet ----------
  // a limb: a tapering tube, shaded across its width like a cylinder lit from the upper right
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1);
    for (let py = Math.floor(Math.min(y0, y1) - m); py <= Math.ceil(Math.max(y0, y1) + m); py++) for (let px = Math.floor(Math.min(x0, x1) - m); px <= Math.ceil(Math.max(x0, x1) + m); px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q;
      if (ex * ex + ey * ey > h * h) continue; const sv = (ex * 0.8 - ey * 0.6) / h;
      b.put(px, py, ramp, base + (sv > 0.35 ? 2 : sv > -0.4 ? 1 : 0), id);
    }
  }
  function lamp(b, x, y, id, lit) {      // the lantern itself: (x, y) is the top of its handle
    x = Math.round(x); y = Math.round(y);
    b.rect(x, y, 1, 2, 'ink', 2, id); b.rect(x - 2, y + 2, 5, 1, 'ink', 2, id); b.rect(x - 2, y + 8, 5, 1, 'ink', 1, id);
    b.rect(x - 2, y + 3, 5, 5, 'fire', (px, py) => (lit ? (px === x && py < y + 7 ? 5 : py > y + 5 ? 3 : 4) : 1), id, 1);
    b.put(x - 2, y + 3, 'ink', 2, id); b.put(x + 2, y + 3, 'ink', 2, id);
  }
  function walker(b, x, y, dir, ph, o) {
    x = Math.round(x); y = Math.round(y);
    const id = 12, mv = o.moving, f4 = mv ? Math.floor(ph * 2) & 3 : -1, side = dir >= 2, f = dir === 2 ? -1 : 1;
    const bob = o.slide ? 0 : mv ? (f4 & 1 ? 1 : 0) : o.breath ? 1 : 0, dip = o.stamp > 0 ? 2 : 0, sh = y - 28 - bob + dip, hem = y - 12 + dip, hy = sh - 5;
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id), Rc = (x0, y0, w, h, ramp, s2) => b.rect(x0, y0, w, h, ramp, s2, id);
    const boot = (bx, by) => { bx = Math.round(bx); by = Math.round(by); Rc(bx - 2, by - 3, 5, 3, 'wood', (px, py) => (py === by - 3 ? 3 : py === by - 1 ? 1 : 2)); };
    shade(b, x - 4, y + 1, 10, 3);
    if (o.down) {      // the cold has you: on your knees in the snow, the lantern set down
      b.ell(x, y - 6, 9, 6, 'coat', (px, py, nx, ny) => (ny < -0.3 ? 3 : nx > 0.2 ? 3 : 2), id); Rc(x - 6, y - 15, 11, 9, 'plank', (px, py) => (px > x + 1 ? 3 : 2));
      b.ell(x + 3, y - 14, 6.5, 6, 'coat', (px, py, nx, ny) => (nx * 0.5 - ny * 0.75 > 0.3 ? 4 : nx * 0.5 - ny * 0.75 > -0.3 ? 3 : 2), id); b.ell(x - 1, y - 20, 5, 2, 'frost', 5, id); b.ell(x + 3, y - 19, 5, 1.6, 'frost', 5, id);
      b.outline(id, true); lamp(b, x + 13, y - 10, 13, o.lit); b.outline(13, false); return [x + 13, y - 5];
    }
    let lxp, lyp;      // where the lantern hangs
    if (side) {
      const sw = o.slide ? 4 : mv ? [5, 0, -5, 0][f4] * (o.run ? 1.3 : 1) : 0, lift = mv && !o.slide && (f4 & 1) ? 2 : 0, lean = o.run && mv ? 2 : 0;
      T(x - 1, hem + 1, x - 1 - sw * f, y - 4 - lift, 2.7, 2.3, 'water', 1); boot(x - 1 - sw * f + f, y - lift);      // the far leg, a shade darker
      T(x, hem + 1, x + sw * f, y - 4, 2.9, 2.5, 'water', 2); boot(x + sw * f + f, y);
      Rc(f > 0 ? x - 10 : x + 5, sh + 2, 6, 11, 'plank', (px, py) => (py < sh + 5 ? 3 : py === sh + 5 ? 1 : 2));      // the pack on the back
      b.ell(x - f * 7, sh + 1, 3.5, 2.2, 'belly', (px, py, nx, ny) => (ny < 0 ? 4 : 3), id);
      for (let r = 0; r < hem - sh; r++) { const w = r < 2 ? 4.5 : r > hem - sh - 3 ? 6.2 : 5.6, py = sh + r, ln = Math.round(f * lean * (1 - r / (hem - sh))); for (let px = Math.ceil(x - w + ln); px <= Math.floor(x + w + ln); px++) { const u = (px - x - ln) / 6 * f; b.put(px, py, 'coat', r === hem - sh - 1 ? 1 : u > 0.25 ? 4 : u > -0.5 ? 3 : 2, id); } }
      T(x - f, sh + 3, x - f - sw * f * 0.8, sh + 11, 2.5, 2.1, 'coat', 2); b.ell(x - f - sw * f * 0.8, sh + 12.5, 2.1, 2.1, 'wood', 3, id);
      const hx2 = x + f * (8 + lean), hy2 = sh + 9; T(x + f * 2 + lean * f, sh + 3, hx2, hy2, 2.5, 2.1, 'coat', 3); b.ell(hx2, hy2 + 1, 2.1, 2.1, 'wood', 4, id); lxp = hx2 + f; lyp = hy2 + 2;
      const tw = mv ? [0, 1, 2, 1][f4] : 0; T(x - f * 3 + lean * f, sh + 1, x - f * (9 + (mv ? 4 : 0)) + lean * f, sh + 3 + (mv ? tw - 1 : 4), 1.9, 1.3, 'red', 2); Rc(x - 4 + lean * f, sh - 1, 9, 3, 'red', (px, py) => (py === sh + 1 ? 2 : 3));
      const hx3 = x + lean * f; b.ell(hx3, hy, 6.4, 6.8, 'coat', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.75; return l > 0.38 ? 5 : l > -0.05 ? 4 : l > -0.55 ? 3 : 2; }, id);
      b.ell(hx3 + f * 4.6, hy + 0.5, 2.7, 5, 'white', (px, py, nx, ny) => (ny < -0.2 ? 5 : 4), id); b.ell(hx3 + f * 4.4, hy + 1, 1.7, 3.3, 'skin', 4, id); b.put(hx3 + f * 5, hy, 'ink', 1, id); b.put(hx3 + f * 5, hy + 1, 'ink', 1, id);
    } else {
      const back = dir === 1, wide = o.slide ? 2 : 0;
      for (let k = 0; k < 2; k++) {
        const up = o.slide ? 0 : o.stamp > 0 && k === 1 ? Math.round(o.stamp * 5) : f4 < 0 ? 0 : (k ? [2, 1, 0, 1] : [0, 1, 2, 1])[f4] * (o.run ? 1.5 : 1), lx = k ? x + 3.5 + wide : x - 3.5 - wide, fy = y - (back ? up : -Math.min(1, up) + 1) + (back ? 0 : 1) - 1;
        T(lx, hem + 1, lx, fy - 3, 2.9, 2.5, 'water', 1 + k); boot(lx, fy + (back ? 0 : 0));
      }
      for (let r = 0; r < hem - sh; r++) { const n = hem - sh, w = r < 1 ? 5 : r < 2 ? 6.5 : r > n - 3 ? 8.5 : 7.4, py = sh + r; for (let px = Math.ceil(x - w); px <= Math.floor(x + w); px++) { const u = (px - x) / 8; b.put(px, py, 'coat', r === n - 1 ? 1 : u > 0.4 ? 4 : u > -0.45 ? 3 : 2, id); } }
      const a0 = o.slide ? -3 : f4 < 0 ? 0 : [2, 1, -1, 1][f4], hs = back ? 1 : -1;      // the lantern is in the right hand: on the right from behind, on the left from the front
      const fx2 = x - hs * (9 + (o.slide ? 3 : 0)), fy2 = sh + 11 - a0 - (o.slide ? 4 : 0); T(x - hs * 7.5, sh + 2, fx2, fy2, 2.6, 2.2, 'coat', back ? 2 : 3); b.ell(fx2, fy2 + 1.5, 2.2, 2.2, 'wood', 3, id);
      const lx2 = x + hs * (10 + (o.slide ? 2 : 0)), ly2 = sh + 9 - (o.slide ? 3 : 0); T(x + hs * 7.5, sh + 2, lx2, ly2, 2.6, 2.2, 'coat', back ? 3 : 2); b.ell(lx2, ly2 + 1, 2.2, 2.2, 'wood', 4, id); lxp = lx2 + hs; lyp = ly2 + 2;
      if (back) {
        Rc(x - 5, sh + 2, 10, 11, 'plank', (px, py) => (py < sh + 5 ? (px > x + 2 ? 4 : 3) : py === sh + 5 ? 1 : px > x + 2 ? 3 : 2)); Rc(x - 1, sh + 6, 2, 3, 'gold', 3); b.ell(x, sh + 1, 6, 2.4, 'belly', (px, py, nx, ny) => (ny < 0 ? 4 : nx > 0.3 ? 4 : 3), id);
        const tw = mv ? [0, 1, 0, -1][f4] : 0; T(x - 5, sh + 1, x - 8 - tw, sh + 9, 1.9, 1.4, 'red', 2);
        b.ell(x, hy, 6.8, 6.8, 'coat', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.75; return px === x && py > hy - 5 ? 2 : l > 0.38 ? 5 : l > -0.05 ? 4 : l > -0.55 ? 3 : 2; }, id); Rc(x - 1, hy - 8, 2, 2, 'coat', 4);
      } else {
        Rc(x, sh + 3, 1, hem - sh - 5, 'coat', 1); Rc(x - 6, hem - 6, 4, 1, 'coat', 1); Rc(x + 3, hem - 6, 4, 1, 'coat', 1);      // the zip and two pockets
        Rc(x - 5, sh - 1, 11, 4, 'red', (px, py) => (py === sh + 2 ? 2 : px > x + 1 ? 4 : 3)); const tw = mv ? [0, 1, 0, -1][f4] : 0; T(x + 3, sh + 2, x + 4 + tw, sh + 9, 1.9, 1.4, 'red', 2);
        b.ell(x, hy, 6.8, 6.8, 'coat', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.75; return l > 0.38 ? 5 : l > -0.05 ? 4 : l > -0.55 ? 3 : 2; }, id);
        b.ell(x, hy + 0.5, 5.2, 5.2, 'white', (px, py, nx, ny) => (nx * 0.5 - ny * 0.75 > 0 ? 5 : 4), id); b.ell(x, hy + 0.8, 4.2, 4.1, 'skin', (px, py, nx, ny) => (nx * 0.5 - ny * 0.7 > 0.15 ? 5 : ny > 0.45 ? 3 : 4), id);
        if (!o.blink) { Rc(x - 2, hy, 1, 2, 'ink', 1); Rc(x + 2, hy, 1, 2, 'ink', 1); } else { Rc(x - 3, hy + 1, 2, 1, 'skin', 2); Rc(x + 2, hy + 1, 2, 1, 'skin', 2); }
      }
    }
    b.outline(id, true);
    lamp(b, lxp, lyp, 13, o.lit); b.outline(13, false);
    return [Math.round(lxp), Math.round(lyp) + 5];
  }

  // ---------- holes, cracks, the thing ----------
  function inPoly(h, R, dx, dy) { const d = Math.hypot(dx, dy); if (d > R * 1.2) return false; let a = Math.atan2(dy, dx); if (a < 0) a += TAU; const k = a / TAU * 12, i = Math.floor(k) % 12, j = (i + 1) % 12, fr = k - Math.floor(k), r = R * (h.jag[i] * (1 - fr) + h.jag[j] * fr); return d <= r; }
  function holeDraw(b, sx, sy, h, t) {
    const R = h.r * Z, CR = LK.CRACK * Z, g = h.own ? -1 : clamp((t - h.born) / LK.SPREAD, 0, 1), Wd = b.W, Hd = b.H;
    if (g >= 1) {      // the cracked ring round it: thin ice now, a shade darker, with a pale edge
      for (let py = Math.max(D1, sy - CR); py <= Math.min(Hd - 1, sy + CR); py++) for (let px = Math.max(0, sx - CR); px <= Math.min(Wd - 1, sx + CR); px++) {
        const d = Math.hypot(px - sx, py - sy); if (d > CR) continue; const i = py * Wd + px; if (b.ID[i] > SNOW || b.EM[i]) continue;
        if (d > CR - 1.3) { if (b.ID[i] !== SNOW) { b.R[i] = RI.frost; b.S[i] = 4; } } else if (b.S[i] > 0) b.S[i] -= 1;
      }
    }
    if (g >= 0) for (let k = 0; k < 9; k++) {      // cracks running out from the hole; they take a second to get there
      const a = k * TAU / 9 + h.jag[k] * 2, far = R + (CR - 5 - R) * g, mid = Math.min(far, R + 20);
      const seg = (r0, a0, r1, a1) => { const n = Math.ceil(Math.abs(r1 - r0) + 6); for (let q = 0; q <= n; q++) { const rr = r0 + (r1 - r0) * q / n, aa = a0 + (a1 - a0) * q / n, px = Math.round(sx + Math.cos(aa) * rr), py = Math.round(sy + Math.sin(aa) * rr); if (px < 0 || py < D1 || px >= Wd || py >= Hd) continue; const i = py * Wd + px; if (b.ID[i] <= SNOW && !b.EM[i]) { b.R[i] = RI.frost; b.S[i] = g >= 1 ? 4 : 5; } } };
      seg(R - 2, a, mid, a + 0.2); seg(mid, a + 0.2, far, a - 0.1); if (g > 0.6 && (k & 1)) seg(mid, a + 0.2, mid + 16, a + 0.55);
    }
    // open water, the far wall of the ice showing its thickness, the near edge catching the light
    for (let py = Math.max(D1, Math.floor(sy - R * 1.2)); py <= Math.min(Hd - 1, sy + R * 1.2); py++) for (let px = Math.max(0, Math.floor(sx - R * 1.2)); px <= Math.min(Wd - 1, sx + R * 1.2); px++) {
      const dx = px - sx, dy = py - sy; if (!inPoly(h, R, dx, dy)) continue;
      const i = py * Wd + px, wall = !inPoly(h, R, dx, dy - 5), lip = !inPoly(h, R, dx, dy - 1), d = Math.hypot(dx, dy);
      b.ID[i] = SOLID; b.EM[i] = 0;
      if (lip) { b.R[i] = RI.frost; b.S[i] = 5; } else if (wall) { b.R[i] = RI.sp1; b.S[i] = !inPoly(h, R, dx, dy - 3) ? 2 : 1; } else { b.R[i] = RI.deep; b.S[i] = d < R * 0.5 ? 0 : !inPoly(h, R, dx, dy + 2) ? 3 : 1; }
    }
    // loose plates of ice turning in the hole
    for (let k = 0; k < (h.own ? 2 : 4); k++) { const a = h.jag[k + 3] * 9 + k * 1.7, rr = R * (0.45 + 0.22 * ((k * 7) % 3) / 2), px = sx + Math.cos(a) * rr, py = sy + Math.sin(a) * rr * 0.9 + Math.round(Math.sin(t * 1.7 + k * 2)), w = 3 + (k % 3); b.poly([[px - w, py], [px - 1, py - w * 0.6], [px + w, py - 1], [px + 1, py + w * 0.6]], 'frost', (qx, qy) => (qy < py ? 5 : 4), SOLID); }
  }
  // its shadow: only where the ice is clear, only in your light. A long body and two arms trailing back
  const BODY = [[0, 10], [0.06, 12], [0.13, 8.5], [0.2, 15], [0.3, 13], [0.45, 9.5], [0.62, 6.5], [0.8, 4], [1, 1.6]];
  function thingShadow(b, sx, sy, ang, t, level) {
    const c = Math.cos(ang), s = Math.sin(ang), chains = [], P2 = (along, side) => [sx + c * along - s * side, sy + s * along + c * side];
    const spine = BODY.map(([u, r]) => { const q = P2(46 - 160 * u, Math.sin(t * 6 - u * 5.5) * (10 * u * u + 1) * (u > 0.1 ? 1 : 0)); return [q[0], q[1], r]; }); chains.push(spine);
    [1, -1].forEach((sd) => { const arm = []; for (let k = 0; k <= 4; k++) { const u = k / 4, back = 14 - 52 * u, out = sd * (12 + 26 * Math.sin(u * 1.9) + Math.sin(t * 5 + sd + u * 3) * 5 * u), q = P2(back, out); arm.push([q[0], q[1], k === 4 ? 3.4 : 4.6 - 2.6 * u]); } chains.push(arm); });
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; chains.forEach((ch) => ch.forEach((q) => { x0 = Math.min(x0, q[0] - q[2]); x1 = Math.max(x1, q[0] + q[2]); y0 = Math.min(y0, q[1] - q[2]); y1 = Math.max(y1, q[1] + q[2]); }));
    x0 = Math.max(0, Math.floor(x0)); x1 = Math.min(b.W - 1, Math.ceil(x1)); y0 = Math.max(D1, Math.floor(y0)); y1 = Math.min(b.H - 1, Math.ceil(y1));
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const i = py * b.W + px; if (b.ID[i] > THIN || b.EM[i]) continue;
      let m = 9;
      for (const ch of chains) for (let k = 0; k + 1 < ch.length; k++) { const A = ch[k], B = ch[k + 1], ux = B[0] - A[0], uy = B[1] - A[1], q = clamp(((px - A[0]) * ux + (py - A[1]) * uy) / (ux * ux + uy * uy || 1), 0, 1), d = Math.hypot(px - A[0] - ux * q, py - A[1] - uy * q) - (A[2] + (B[2] - A[2]) * q); if (d < m) m = d; }
      if (m < 0) { const drop = level >= 2 ? (m < -3 ? 3 : 2) : 1; b.S[i] = Math.max(0, b.S[i] - drop); if (b.R[i] === RI.frost) b.R[i] = RI.ice; }
    }
  }
  // the red that shines up through the ice where it is about to come
  function glow(b, sx, sy, k, t) {
    const R = LK.HOLE * Z, pulse = Math.floor(t * 6) & 1;
    for (let py = Math.max(D1, sy - R); py <= Math.min(b.H - 1, sy + R); py++) for (let px = Math.max(0, sx - R); px <= Math.min(b.W - 1, sx + R); px++) {
      const d = Math.hypot(px - sx, py - sy); if (d > R) continue; const i = py * b.W + px; if (b.ID[i] >= 10) continue;
      b.R[i] = RI.glow; b.EM[i] = 1; b.S[i] = d > R - 2.2 ? (k > 0.7 ? 5 : 4) : d > R * 0.72 ? 2 + (k > 0.5 ? 1 : 0) : d > R * 0.4 ? 1 + (k > 0.3 ? 1 : 0) + pulse * (k > 0.6 ? 1 : 0) : 1 + pulse;
    }
    for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + 0.4, len = R * (0.25 + 0.75 * k) * (j & 1 ? 0.8 : 1); for (let q = 0; q <= len; q++) { const bend = Math.sin(q * 0.22 + j) * 2, px = Math.round(sx + Math.cos(a) * q - Math.sin(a) * bend), py = Math.round(sy + Math.sin(a) * q + Math.cos(a) * bend); if (px < 0 || py < D1 || px >= b.W || py >= b.H) continue; const i = py * b.W + px; if (b.ID[i] < 10) { b.R[i] = RI.white; b.S[i] = 5; b.EM[i] = 1; } } }
  }
  // what comes up: a ring of teeth closing on the hole it has made
  function maw(b, sx, sy, k, t) {
    const R0 = LK.HOLE * Z * 0.9, len = 30 * Math.sin(Math.min(1, (1 - k) * 3.2) * 1.57) * (0.3 + 0.7 * k), id = 20;
    for (let py = Math.max(D1, Math.floor(sy - R0)); py <= Math.min(b.H - 1, sy + R0); py++) for (let px = Math.max(0, Math.floor(sx - R0)); px <= Math.min(b.W - 1, sx + R0); px++) { const d = Math.hypot(px - sx, py - sy); if (d > R0 || d < R0 - 7 - len * 0.25) continue; b.put(px, py, 'gum', d > R0 - 2 ? 1 : (py < sy ? 3 : 2), id); }
    for (let j = 0; j < 11; j++) { const a = j * TAU / 11 + 0.3 + Math.sin(t * 9 + j) * 0.02, hw = 0.2, l2 = len * (j % 3 === 1 ? 0.72 : 1), bx0 = sx + Math.cos(a - hw) * R0, by0 = sy + Math.sin(a - hw) * R0, bx1 = sx + Math.cos(a + hw) * R0, by1 = sy + Math.sin(a + hw) * R0, tx = sx + Math.cos(a) * (R0 - l2), ty = sy + Math.sin(a) * (R0 - l2);
      b.poly([[bx0, by0], [bx1, by1], [tx, ty]], 'white', (px, py) => { const along = Math.hypot(px - tx, py - ty) / (l2 || 1), sidev = (px - sx) * Math.cos(a + 1.57) + (py - sy) * Math.sin(a + 1.57); return along < 0.35 ? 5 : sidev > 0.6 ? 3 : 4; }, id); }
    b.outline(id, false);
  }

  // ---------- everything that moves, back to front ----------
  function scene(sc, C, st) {
    const b = C.b, P = sc.p, it = sc.it, t = sc.t, x = st.SX(P.x), y = st.SY(P.y), H = b.H, dt = st.dt;
    const on = (sx, sy, m) => sx > -m && sx < W + m && sy > D1 - m && sy < H + m;
    sc.holes.forEach((h) => { const sx = st.SX(h.x), sy = st.SY(h.y); if (on(sx, sy, 100)) holeDraw(b, sx, sy, h, t); });
    // the thing under the ice
    const isx = st.SX(it.x), isy = st.SY(it.y), far = Math.hypot(it.x - P.x, it.y - P.y);
    if ((it.state === 'prowl' || it.state === 'hunt' || it.state === 'tele') && (far < LK.SEE || !st.playing) && on(isx, isy, 130)) thingShadow(b, isx, isy, it.ang, t, far < LK.SEE - 22 || !st.playing ? 2 : 1);
    // sounds: rings running out over the ice
    sc.rings.forEach((r) => {
      const k = r.a / r.life, rad = (4 + r.max * k) * Z, cx = st.SX(r.x), cy = st.SY(r.y); if (!on(cx, cy, rad)) return; const n = Math.max(16, Math.round(rad * 5));
      for (let q = 0; q < n; q++) { const a = q / n * TAU, px = Math.round(cx + Math.cos(a) * rad), py = Math.round(cy + Math.sin(a) * rad); if (px < 0 || py < D1 || px >= W || py >= H) continue; const i = py * W + px; if (b.ID[i] > SNOW || b.EM[i]) continue;
        if (r.kind === 'stamp') { b.R[i] = RI.gold; b.S[i] = k < 0.5 ? 4 : 3; b.EM[i] = 3; if (k < 0.7 && i + 1 < b.R.length && b.ID[i + 1] <= SNOW) { b.R[i + 1] = RI.gold; b.S[i + 1] = 3; b.EM[i + 1] = 3; } }
        else b.S[i] = Math.min(5, b.S[i] + (r.kind === 'walk' ? (k < 0.6 ? 1 : 0) : k < 0.5 ? 2 : 1)); }
    });
    if (it.state === 'tele') { const sx = st.SX(it.sx), sy = st.SY(it.sy); if (on(sx, sy, 60)) glow(b, sx, sy, 1 - it.t / it.tele, t); }
    if (it.state === 'up' && it.t > LK.DEAF - 0.9) { const sx = st.SX(it.sx), sy = st.SY(it.sy); if (on(sx, sy, 60)) maw(b, sx, sy, (it.t - (LK.DEAF - 0.9)) / 0.9, t); }
    // signs on the ice round your feet and round the hole: your stamp (gold), the ice giving (red), how long it is deaf (green)
    const arc = (cx, cy, rad, frac, ramp, sv, th) => { const n = Math.round(rad * 7); for (let q = 0; q < n * frac; q++) { const a = -1.5708 + q / n * TAU; for (let w = 0; w < th; w++) { const px = Math.round(cx + Math.cos(a) * (rad + w)), py = Math.round(cy + Math.sin(a) * (rad + w)); if (px < 0 || py < D1 || px >= W || py >= H) continue; const i = py * W + px; if (b.ID[i] > SNOW) continue; b.R[i] = RI[ramp]; b.S[i] = sv; b.EM[i] = 3; } } };      // these signs lie on the ice only, never on a wall or a rock
    const gone = sc.state === 'lost' && sc.why !== 'THE COLD TOOK YOU';
    if (it.state === 'up' && st.playing) { const sx = st.SX(it.sx), sy = st.SY(it.sy), fr = clamp(it.t / LK.DEAF, 0, 1); if (on(sx, sy, 80)) arc(sx, sy, (LK.HOLE + 9) * Z, fr, 'sp3', 3, 2); arc(x, y - 2, 25, fr, 'sp3', 3, 2); }
    if (!gone) { const sk = 1 - clamp(sc.stampCd / LK.STAMP_CD, 0, 1); arc(x, y - 2, 17, Math.max(0.03, sk), 'gold', sk >= 1 ? 2 : 4, sk >= 1 ? 1 : 2); if (P.crack > 0) arc(x, y - 2, 21, Math.min(1, P.crack), 'glow', 4, 2); }
    // you
    const sp = Math.hypot(P.vx, P.vy), moving = st.playing && sp > 8;
    if (moving) { C.ph += dt * (sp > 60 ? 4.6 : 2.7); C.dir = Math.abs(P.fy) >= Math.abs(P.fx) * 0.9 ? (P.fy < 0 ? 1 : 0) : P.fx < 0 ? 2 : 3; }
    if (gone) { const ox = x + 34, oy = y + 6; shade(b, ox - 2, oy + 3, 7, 2.5); lamp(b, ox, oy - 8, 13, true); b.outline(13, false); st.lx = ox; st.ly = oy - 3; }
    else { const l = walker(b, x, y, C.dir, C.ph, { moving, run: sp > 60, slide: P.slide, lit: true, breath: Math.sin(t * 2.6) > 0.55, blink: (t % 3.7) < 0.12, stamp: clamp(1 - (t - sc.stampAt) / 0.22, 0, 1), down: sc.state === 'lost' }); st.lx = l[0]; st.ly = l[1]; }
    // things thrown up when it breaks through
    if (sc.strikes > C.lastStrikes) { const h = sc.holes[sc.holes.length - 1]; if (h) for (let k = 0; k < 22; k++) { const a = hash(k, sc.strikes) * TAU, v = 50 + hash(k, sc.strikes + 5) * 130; C.parts.push({ x: wx(h.x) + Math.cos(a) * 30, y: wy(h.y) + Math.sin(a) * 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 60, z: 0, vz: 90 + hash(k, sc.strikes + 9) * 120, a: 0, life: 0.5 + hash(k, sc.strikes + 3) * 0.45, ice: k % 3 !== 0, w: 2 + (k % 3) }); } }
    C.lastStrikes = sc.strikes;
    C.parts.forEach((q) => { q.a += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 420 * dt; if (q.z < 0) { q.z = 0; q.vx *= 0.3; q.vy *= 0.3; q.vz = 0; } const px = Math.round(q.x - st.camX), py = Math.round(q.y - st.camY + D1 - q.z); if (py > D1 && on(px, py, 0)) b.rect(px, py, q.ice ? q.w : 1, q.ice ? q.w - 1 || 1 : 2, q.ice ? 'frost' : 'sp1', q.ice ? 5 : 4, 21); });
    C.parts = C.parts.filter((q) => q.a < q.life);
    const cx0 = C.hut[0] + 25 - st.camX, cy0 = C.hut[1] - 84 - st.camY + D1;      // the chimney
    if (on(cx0, cy0, 60)) for (let k = 0; k < 5; k++) { const a = (t * 0.3 + k / 5) % 1; b.ell(cx0 + a * 16 + Math.sin(a * 6 + k) * 2, cy0 - a * 36, 2.5 + a * 5, 2 + a * 3.5, 'cloud', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3) - (a > 0.7 ? 1 : 0), 21); }
    if (!gone && sc.state !== 'lost') { const a = (t % 2.4) / 1.0; if (a < 1) b.ell(x + (C.dir === 2 ? -7 : C.dir === 3 ? 7 : 3), y - 33 - a * 7, 1.5 + a * 2.2, 1.2 + a * 1.6, 'frost', a < 0.5 ? 5 : 4, 21); }
    for (let k = 0; k < 44; k++) { const v = 16 + hash(k, 3) * 26, VH = H - D1, fx = ((hash(k, 1) * 400 - t * v * 0.45 - st.camX * 0.7) % 400 + 400) % 400 - 20, fy = D1 + ((hash(k, 2) * VH + t * v - st.camY * 0.7) % VH + VH) % VH; b.put(fx, fy, 'white', k % 4 === 0 ? 5 : 3, 22, 3); if (k % 7 === 0) b.put(fx + 1, fy, 'white', 4, 22, 3); }
  }
  // ---------- the interface: plain pixels over the picture ----------
  const FLAME = ['0001000', '0001100', '0011100', '0111110', '0110110', '1110111', '1100011', '1110111', '0111110'];
  function icon(ctx, rows, x, y, col, k = 1) { const cells = []; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '1') cells.push([x + i * k, y + j * k]); }); ctx.fillStyle = '#04030a'; cells.forEach(([a, c]) => ctx.fillRect(a - 1, c - 1, k + 2, k + 2)); ctx.fillStyle = col; cells.forEach(([a, c]) => ctx.fillRect(a, c, k, k)); }
  function fill(ctx, col, x, y, w, h) { if (w <= 0 || h <= 0) return; ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }
  function dots(ctx, x, y, r, n, sz, col) { ctx.fillStyle = col; for (let i = 0; i < n; i++) { const a = i / n * TAU; ctx.fillRect(Math.round(x + Math.cos(a) * r - sz / 2), Math.round(y + Math.sin(a) * r - sz / 2), sz, sz); } }
  function lines(ctx, rows, y) {      // one or two short lines on a dark plate, the first on row y
    const w = Math.max(...rows.map((q) => q[0].length)) * 12 - 2; panel(ctx, Math.round(180 - w / 2) - 7, y - 5, w + 14, 18 * rows.length + 6);
    rows.forEach((q, k) => text(ctx, q[0], 180, y + 18 * k, 2, q[1], null));
  }
  function ui(sc, ctx, C, st) {
    const H = C.H, P = sc.p, it = sc.it, t = sc.t, playing = sc.state === 'playing', x = st.SX(P.x), y = st.SY(P.y);
    // warmth, and how far it still is
    const wk = clamp(sc.warm / LK.COLD, 0, 1), low = sc.warm < 15, blink = Math.sin(t * 10) > 0;
    icon(ctx, FLAME, 8, 6, low && blink ? '#ff5a4e' : '#ffb23a');
    fill(ctx, '#04030a', 20, 6, 124, 10); fill(ctx, '#262038', 22, 8, 120, 6); fill(ctx, low ? (blink ? '#ff5a4e' : '#98101e') : '#ffb23a', 22, 8, 120 * wk, 6);
    text(ctx, 'HUT ' + Math.max(0, Math.round((P.y - LK.FAR) / 10)) + ' M', 352, 5, 2, '#c6d4e2', '#04030a', 'right');
    // what it is doing, where the eye catches it without reading: green and running out = deaf, red = coming up
    if (playing && it.state === 'up') { const k = clamp(it.t / LK.DEAF, 0, 1); fill(ctx, '#04030a', 0, D1, 360, 5); fill(ctx, '#6ec06a', 180 - 180 * k, D1, 360 * k, 4); }
    else if (playing && it.state === 'tele') { fill(ctx, '#04030a', 0, D1, 360, 5); fill(ctx, '#ff5a4e', 0, D1, 360, 4); }
    if (playing) {
      // the first times: words on the lake itself
      if (it.state === 'tele' && sc.strikes < 2) text(ctx, 'IT COMES UP HERE', clamp(st.SX(it.sx), 100, 260), Math.max(D1 + 30, st.SY(it.sy) - 66), 2, '#ff9284');
      if (it.state === 'up' && sc.strikes <= 2 && it.t > 0.7) text(ctx, 'NOW RUN', clamp(x, 50, 310), y + 12, 2, '#aee6a0');
      sc.pops.forEach((q) => text(ctx, q.str, clamp(st.SX(q.x), 44, 316), st.SY(q.y) - 44 - Math.round(q.a * 26), 2, '#ffffff'));
      // one or two lines of help under the strip
      const ice = sc.onIce(P.x, P.y), thin = sc.isThin(P.x, P.y), HY = D1 + 14; let rows = null;
      if (sc.msg) rows = [[sc.msg.str, '#c6d4e2']];
      else if (it.state === 'tele') rows = [['THE RED GLOW: IT COMES UP', '#ff9284'], ['GET OUT OF IT', '#ff9284']];
      else if (it.state === 'up') rows = [['IT IS UP. IT HEARS NOTHING', '#aee6a0'], ['RUN WHILE THE GREEN LASTS', '#aee6a0']];
      else if (thin) rows = [['THIN ICE: WALK ONLY', '#ffd23a'], ['NEVER RUN OR STAMP HERE', '#ffd23a']];
      else if (it.commit) rows = [['IT GOES TO YOUR STAMP', '#ffd23a'], ['WALK AWAY QUIETLY', '#ffd23a']];
      else if (ice && t - sc.ranT < 0.5) rows = [['IT HEARS A RUN FROM ANYWHERE', '#ff9284'], ['RUN ONLY WHILE IT IS UP', '#ff9284']];
      else if (!ice && P.y > LK.NEAR) rows = sc.touch ? [['LIGHT PUSH: WALK QUIETLY', '#ffffff'], ['FULL PUSH: RUN', '#ffffff']] : [['ARROWS: WALK QUIETLY', '#ffffff'], ['HOLD SHIFT: RUN', '#ffffff']];
      else if (sc.strikes === 0) rows = [['IT HEARS YOUR STEPS', '#ffffff'], ['IT COMES UP AHEAD OF YOU', '#ffffff']];
      else if (sc.stamps === 0) rows = [[sc.touch ? 'TAP TO STAMP' : 'SPACE TO STAMP', '#ffffff'], ['IT GOES TO THAT SOUND', '#ffffff']];
      else if (sc.strikes < 6) rows = sc.stampCd > 0 ? [['STAMP AGAIN WHEN THE GOLD', '#8a9cb4'], ['RING ROUND YOU IS WHOLE', '#8a9cb4']] : [['NEVER WALK A STRAIGHT LINE', '#8a9cb4'], ['SNOW IS QUIET. ROCK IS SAFE', '#8a9cb4']];
      if (rows) lines(ctx, rows, HY);
      // the thumb stick: inside the inner ring you walk, outside it you run
      if (sc.stick && !window.Studio.fixed) {
        const sx = Math.round(sc.stick.x), sy = Math.round(sc.stick.y), run = P.run;
        dots(ctx, sx, sy, 56, 40, 2, run ? '#ffffff' : '#8a9cb4'); dots(ctx, sx, sy, 35, 26, 2, run ? '#5a6c86' : '#c6d4e2');
        if (sc.knob) { const kx = Math.round(sc.knob.x), ky = Math.round(sc.knob.y); fill(ctx, '#04030a', kx - 7, ky - 7, 14, 14); fill(ctx, run ? '#ffd23a' : '#c6d4e2', kx - 5, ky - 5, 10, 10); const word = run ? 'RUN' : 'QUIET'; text(ctx, word, sx - 56 - 8, sy - 3, 1, run ? '#ffd23a' : '#c6d4e2', '#04030a', 'right'); text(ctx, word, sx + 56 + 8, sy - 3, 1, run ? '#ffd23a' : '#c6d4e2', '#04030a', 'left'); }
      }
      return;
    }
    if (sc.state === 'ready') {
      const TY = D1 + 26;
      text(ctx, 'THIN ICE', 180, TY, 6, '#e8fcff'); text(ctx, 'CHAPTER ONE: THE CROSSING', 180, TY + 52, 2, '#8a9cb4');
      const rows = ['CROSS THE LAKE TO THE HUT.', 'SOMETHING UNDER THE ICE', 'HEARS YOUR STEPS.', '', sc.touch ? 'LIGHT PUSH: WALK QUIETLY' : 'ARROWS: WALK QUIETLY', sc.touch ? 'FULL PUSH: RUN' : 'HOLD SHIFT: RUN', sc.touch ? 'TAP: STAMP. IT GOES TO' : 'SPACE: STAMP. IT GOES TO', 'THAT SOUND.'];
      const PY = TY + 80; panel(ctx, 14, PY - 8, 332, rows.length * 18 + 84);
      rows.forEach((q, k) => text(ctx, q, 180, PY + k * 18, 2, k < 3 ? '#ffffff' : '#c6d4e2', null));
      const LY = PY + rows.length * 18 + 8;
      fill(ctx, '#03070b', 40, LY, 12, 12); fill(ctx, '#5a6c86', 40, LY, 12, 1); fill(ctx, '#5a6c86', 44, LY + 3, 1, 6); fill(ctx, '#5a6c86', 44, LY + 6, 5, 1); text(ctx, 'THIN ICE: WALK ONLY', 62, LY - 1, 2, '#ffd23a', null, 'left');
      fill(ctx, '#8a9cb4', 40, LY + 20, 12, 12); fill(ctx, '#c6d4e2', 44, LY + 20, 8, 5); text(ctx, 'SNOW: QUIET', 62, LY + 19, 2, '#c6d4e2', null, 'left');
      fill(ctx, '#53566c', 40, LY + 40, 12, 12); fill(ctx, '#c6d4e2', 41, LY + 40, 9, 4); text(ctx, 'ROCK: SAFE GROUND', 62, LY + 39, 2, '#c6d4e2', null, 'left');
      if (Math.sin(t * 4) > -0.3) text(ctx, sc.touch ? 'TAP TO START' : 'CLICK OR PRESS ENTER', 180, Math.min(H - 30, Math.max(LY + 74, y + 16)), sc.touch ? 3 : 2, '#ffd23a');
      return;
    }
    // the end of a crossing
    if (sc.endT < 0.6) return;
    const won = sc.state === 'won', tip = won ? [] : String(sc.tip || '').split('|');
    const body = won ? ['IN ' + (sc.secs || 0).toFixed(1) + ' SECONDS', 'WARMTH LEFT: ' + Math.round(sc.warm), sc.newBest ? 'YOUR FASTEST CROSSING' : 'FASTEST SO FAR: ' + (sc.best || 0).toFixed(1)]
      : tip.concat(['', Math.max(0, Math.round((P.y - LK.FAR) / 10)) + ' M FROM THE HUT']).concat(sc.best ? ['FASTEST SO FAR: ' + sc.best.toFixed(1)] : []);
    body.push('IT CAME UP ' + sc.strikes + ' TIMES', 'CLOSE CALLS: ' + sc.near);
    const EY = won ? clamp(y + 40, D1 + 44, H - (84 + body.length * 18) - 8) : D1 + 44;
    panel(ctx, 14, EY - 12, 332, 44 + body.length * 18 + 40);
    text(ctx, won ? 'YOU REACHED THE HUT' : sc.why, 180, EY, 3, won ? '#aee6a0' : '#ff9284');
    body.forEach((q, k) => text(ctx, q, 180, EY + 36 + k * 18, 2, !won && k < tip.length ? '#ffffff' : won && k === 2 && sc.newBest ? '#ffd23a' : '#8a9cb4', null));
    if (sc.endT > 1.2 && Math.sin(t * 4) > -0.3) text(ctx, sc.touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER', 180, EY + 44 + body.length * 18 + 4, 2, '#ffffff', null);
  }


  // every pose of the walker on one sheet, lit flat: for checking the drawing enlarged
  function poses(ctx) {
    const C = cache; if (!C) return; const b = C.b; b.R.fill(RI.ice); b.S.fill(3); b.EM.fill(0); b.ID.fill(0); b.box = {};
    for (let d = 0; d < 4; d++) for (let f = 0; f < 4; f++) { b.box = {}; walker(b, 40 + f * 44, 110 + d * 62, d, f / 2 + 0.01, { moving: true, lit: true }); }
    for (let d = 0; d < 4; d++) { b.box = {}; walker(b, 230, 110 + d * 62, d, 0.01, { moving: true, run: true, lit: true }); b.box = {}; walker(b, 280, 110 + d * 62, d, 0, { moving: false, slide: true, lit: true }); b.box = {}; walker(b, 330, 110 + d * 62, d, 0, { moving: false, lit: true, blink: d === 0 }); }
    b.box = {}; walker(b, 60, 400, 1, 0, { stamp: 1, lit: true }); b.box = {}; walker(b, 110, 400, 1, 0, { stamp: 0.4, lit: true }); b.box = {}; walker(b, 170, 400, 0, 0, { down: true, lit: true });
    thingShadow(b, 215, 500, -0.6, 1.3, 2); glow(b, 80, 520, 0.8, 0.1); maw(b, 300, 430, 0.6, 0);
    for (let i = 0; i < b.R.length; i++) C.out32[i] = COL32[b.R[i] * 6 + (b.EM[i] === 2 ? 0 : b.S[i])];
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0);
  }
  window.TIPixel = { frame, poses, cache: () => cache, snap: () => { if (cache) cache.snap = true; } };
})();
