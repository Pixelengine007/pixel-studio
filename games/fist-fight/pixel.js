// Fist Fight — HD pixel art renderer (360 pixels wide, real pixels, no dithering).
// The pixel engine and font are shared with games/night-ferry/pixel.js and games/thin-ice/pixel.js.
// The place is plain on purpose: a wall and a floor. The two fighters are jointed figures: every frame their pose is worked out
// from the state of the fight (game.js) and drawn pixel by pixel in clean shade steps, lit from above.
// This file only reads the fight; it changes nothing in it (except remembering where a spark belongs).
(function () {
  'use strict';
  const RAMP = {
    slate: ['#1c222e', '#2a3242', '#3b4558', '#515e74', '#6a788f', '#8795aa'],     // the wall and the floor: mid tones, so a white shirt and a dark one both stand out
    white: ['#262632', '#545468', '#9494a8', '#c6c6d6', '#e6e6f0', '#ffffff'],
    cream: ['#2e2228', '#5a464a', '#94807a', '#c8b4a0', '#eadcc4', '#fff8ea'],
    red: ['#1e0610', '#480c1c', '#86142a', '#c42636', '#ec5550', '#ff9284'],
    teal: ['#03161a', '#082c32', '#10484e', '#1a686c', '#2a8e8c', '#56bab0'],
    jeans: ['#080c1c', '#101a36', '#1a2c54', '#284474', '#3a6094', '#5a84b4'],
    char: ['#0a0a0e', '#16161c', '#24242c', '#35353f', '#4a4a56', '#62626e'],
    gold: ['#3a1806', '#6e360a', '#aa6010', '#e29a1c', '#ffd23a', '#fff4a8'],
    fire: ['#6a1400', '#ac3200', '#e86200', '#ffa018', '#ffd84a', '#fff8c8'],
    skin: ['#2a1612', '#4e2a20', '#7a4632', '#a8684a', '#cc8c66', '#e8b48e'],
    skinB: ['#2c1414', '#542a26', '#84483c', '#b26c58', '#d6957c', '#f0c2a6'],
    hair: ['#090608', '#150c0c', '#231412', '#33201a', '#473024', '#5e4432'],
    ginger: ['#2a0e06', '#4e1c0a', '#7a3010', '#a84a18', '#d06a26', '#ec9448'],
    shoe: ['#0c0a0a', '#1a1614', '#2c2622', '#403832', '#584e46', '#b4aca0'],      // the last step is the pale sole
    ink: ['#04030a', '#0c0a16', '#181426', '#262038', '#3a3250', '#564c6e'],
    sweat: ['#16324a', '#2a5a7a', '#4a8cae', '#7cbcd8', '#b4e0f2', '#eafaff'],
    bruise: ['#1a0a14', '#2e1222', '#481c32', '#62283e', '#7e3a4c', '#9c5260'],      // a bruise, then a swollen eye
    amber: ['#2a1c12', '#443020', '#6a4a2c', '#94683a', '#be8c48', '#e4b45e'],       // the warm light after you win
    beam: ['#231f1d', '#352e2a', '#4c423b', '#6a5b4e', '#8b7661', '#ad9575'],          // the bulb's warm light in the air and on the floor: as bright as slate, step for step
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

  // ---------- Fist Fight ----------
  const TAU = Math.PI * 2, W = 360, FLOOR = 462, DIST = 84;
  let Z = 1.3;      // Z: the men are drawn this much larger than the rules measure them (it changes with the view)
  const ZC = 2.0;      // the view during the fight: this close, unless it has to pull back to keep both men in
  const sat = (u) => clamp(u, 0, 1), ease = (u) => { u = sat(u); return u * u * (3 - 2 * u); }, out = (u) => { u = sat(u); return 1 - (1 - u) * (1 - u); }, inn = (u) => { u = sat(u); return u * u; };

  // the frame being drawn: one 32-bit word per pixel
  // LIFT: every shade one step lighter, for the instant a man is hit. CLIP: nothing below this line.
  // SIL 1: a shadow, every pixel under it one step darker, once (STAMP remembers which pixels this shadow has darkened already). SIL 2: one colour, SILC.
  // SIL 3: a shadow one part of a man throws on the rest of him (his head on his neck and collar, his near arm on his chest).
  // FIG remembers which man each pixel belongs to (FID: the man being drawn now). Where a part of him is drawn over another part of him,
  // its edge is a dark tone of its own colour instead of black, so only his outline against the room and the other man stays black.
  let F32 = null, FH = 640, LIFT = 0, SIL = 0, SILC = 0, SID = 0, STAMP = null, CLIP = 9999, FIG = null, FID = 0, FIDS = 0, FIG0 = 0;      // FIG0: the last man drawn before this frame
  // LP: the bulb, where it hangs on screen, while the men are drawn (null: the old fixed light, for the pose sheets). Each part takes its light
  // from the bulb's side, the men are brightest near it (LR1) and a step darker far from it (LR2: the shins and shoes), and the edge that faces
  // the bulb catches a warm rim. LDIM: one step darker for the instant the bulb flickers.
  let LP = null, LR1 = 0, LR2 = 0, LDIM = 0;
  let BX0 = 9999, BY0 = 9999, BX1 = -9999, BY1 = -9999;      // a box round everything of the men drawn this frame (for their shadows on the wall)
  const RMIN = new Int16Array(4096), RMAX = new Int16Array(4096);      // and on each row, the stretch the men can cover
  const clearMen = () => { BX0 = BY0 = 9999; BX1 = BY1 = -9999; RMIN.fill(32767); RMAX.fill(-1); };
  const RIM = new Uint32Array(NAMES.length);
  NAMES.forEach((n, i) => { const warm = { white: ['cream', 5], jeans: ['cream', 3], char: ['cream', 3], shoe: ['cream', 3], red: ['red', 5], slate: ['cream', 4] }[n]; RIM[i] = warm ? COL32[RI[warm[0]] * 6 + warm[1]] : COL32[i * 6 + 5]; });
  const lampLight = (mx, my, lx, ly) => { const ax = LP.x - mx, ay = LP.y - my, al = Math.hypot(ax, ay) || 1, bx = ax / al * 0.7 + lx * 0.3, by = ay / al * 0.7 + ly * 0.3, bl = Math.hypot(bx, by) || 1; return [bx / bl, by / bl]; };
  // DARK: every colour one step darker (all colours are different). Looked up per pixel, so as a table: a multiplier that gives each colour
  // its own slot of 1024 is searched once (a Map lookup per pixel was most of the cost of the shadows).
  const DK = new Int32Array(1024), DV = new Int32Array(1024), DV2 = new Int32Array(1024); let DMUL = 0;
  for (let k = 0; k < 4000 && !DMUL; k++) {
    const mul = (0x9e3779b1 + k * 0x6a09e667) | 0; DK.fill(0); let ok = true;
    for (let i = 0; i < COL32.length && ok; i++) { const c = COL32[i] | 0, h = Math.imul(c, mul) >>> 22; if (DK[h] !== 0 && DK[h] !== c) ok = false; DK[h] = c; DV[h] = i % 6 ? COL32[i - 1] | 0 : c; DV2[h] = COL32[i - Math.min(2, i % 6)] | 0; }
    if (ok) DMUL = mul;
  }
  const darker = (c) => { const h = Math.imul(c, DMUL) >>> 22; return DK[h] === (c | 0) ? DV[h] : c; };
  const darker2 = (c) => { const h = Math.imul(c, DMUL) >>> 22; return DK[h] === (c | 0) ? DV2[h] : darker(c); };
  function px(x, y, ri, s) {
    if (x < 0 || y < 0 || x >= W || y >= FH || y >= CLIP) return;
    const i = y * W + x;
    if (SIL) { if (SIL === 2) F32[i] = SILC; else if (STAMP[i] !== SID && (SIL === 1 || FIG[i] === FID)) { STAMP[i] = SID; F32[i] = SIL === 1 ? darker2(F32[i]) : darker(F32[i]); } return; }      // a shadow on the wall is two steps dark      // SIL 3: a shadow that falls on the man himself only
    s += LIFT; F32[i] = COL32[ri * 6 + (s < 0 ? 0 : s > 5 ? 5 : s)]; if (FID) FIG[i] = FID;
  }
  function edge(x, y, ri, base) {
    if (x < 0 || y < 0 || x >= W || y >= FH || y >= CLIP) return;
    if (SIL) { px(x, y, ri, 0); return; }
    const i = y * W + x, s = (FID && FIG[i] === FID ? Math.max(0, base - 2) : 0) + LIFT;
    F32[i] = COL32[ri * 6 + (s > 5 ? 5 : s)];
  }
  function ln(x0, y0, x1, y1, ri, s, th) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0))), h = (th || 1) >> 1;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); for (let a = 0; a < (th || 1); a++) for (let c = 0; c < (th || 1); c++) px(x + a - h, y + c - h, ri, s); }
  }
  // A tapered limb. Pass 0 draws its edge one pixel wider (see edge), pass 1 the lit form in clean steps: highlight, light, middle,
  // core shadow, and along the shadow side one pixel of light thrown back from the floor. bu swells it (a muscle) around bp along its length.
  function cap(pass, x0, y0, r0, x1, y1, r1, ri, base, lx, ly, hi, bu, bp) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, il2 = 1 / l2, g = pass ? 0 : 1, B = bu || 0, m = Math.max(r0, r1) + 1.5 + B, m2 = m * m, P = bp || 0, dr = r1 - r0;
    const lit = LP && !SIL && pass, LX = lit ? LP.x : 0, LY = lit ? LP.y : 0; if (lit) [lx, ly] = lampLight((x0 + x1) / 2, (y0 + y1) / 2, lx, ly);
    const track = FID && !pass && !SIL; if (track) { const a = Math.min(x0, x1) - m, b = Math.max(x0, x1) + m, c = Math.min(y0, y1) - m, e = Math.max(y0, y1) + m; if (a < BX0) BX0 = a; if (b > BX1) BX1 = b; if (c < BY0) BY0 = c; if (e > BY1) BY1 = e; }
    for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - m)), ye = Math.min(FH - 1, CLIP - 1, Math.ceil(Math.max(y0, y1) + m)); y <= ye; y++) {
      // only the stretch of this row the limb can reach: the part of the bone within m of the row, widened by m
      let ta = 0, tb = 1; if (dy !== 0) { ta = (y + 0.5 - m - y0) / dy; tb = (y + 0.5 + m - y0) / dy; if (ta > tb) { const t = ta; ta = tb; tb = t; } ta = ta < 0 ? 0 : ta > 1 ? 1 : ta; tb = tb < 0 ? 0 : tb > 1 ? 1 : tb; }
      const xa = x0 + dx * ta, xb = x0 + dx * tb, xl = Math.max(0, Math.floor(Math.min(xa, xb) - m)), xr = Math.min(W - 1, Math.ceil(Math.max(xa, xb) + m));
      const ry = y + 0.5 - y0, qy = ry * dy * il2, row = y * W, ay2 = (y + 0.5 - LY) * (y + 0.5 - LY), dxl = dx * il2;
      if (track) { if (xl < RMIN[y]) RMIN[y] = xl; if (xr > RMAX[y]) RMAX[y] = xr; }
      for (let x = xl; x <= xr; x++) {
      const rx = x + 0.5 - x0; let q = rx * dxl + qy; q = q < 0 ? 0 : q > 1 ? 1 : q;
      const ex = rx - dx * q, ey = ry - dy * q, d2 = ex * ex + ey * ey; if (d2 > m2) continue;
      const dq = q - P, r = r0 + dr * q + (B && dq * dq < 0.2 ? B * (1 - dq * dq * 5) : 0) + g;
      if (d2 > r * r) continue;
      const i = row + x;
      if (SIL) { if (SIL === 2) F32[i] = SILC; else if (STAMP[i] !== SID && (SIL === 1 || FIG[i] === FID)) { STAMP[i] = SID; F32[i] = SIL === 1 ? darker2(F32[i]) : darker(F32[i]); } continue; }      // a shadow: the shape only (as px())
      if (!pass) { const e = (FID && FIG[i] === FID ? (base > 2 ? base - 2 : 0) : 0) + LIFT; F32[i] = COL32[ri * 6 + (e > 5 ? 5 : e)]; continue; }      // see edge()
      const v = (ex * lx + ey * ly) / r; let sh = base + (hi && v > 0.8 ? 2 : v > 0.36 ? 1 : v > -0.34 ? 0 : v > -0.8 ? -1 : 0) + LIFT;
      if (lit) {
        const ax = x + 0.5 - LX, dd = ax * ax + ay2; sh += (dd < LR1 ? 1 : 0) + LDIM;
        if (!LDIM && v > 0.5 && dd < LR2 && d2 > (r - 1.05) * (r - 1.05)) { F32[i] = RIM[ri]; if (FID) FIG[i] = FID; continue; }      // the edge that faces the bulb, where its light still reaches
      }
      F32[i] = COL32[ri * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)]; if (FID) FIG[i] = FID;      // see px()
      }
    }
  }
  function oval(pass, cx, cy, rx, ry, ang, ri, base, lx, ly, hi) {
    const c = Math.cos(ang), s = Math.sin(ang), g = pass ? 0 : 1, m = Math.max(rx, ry) + 1.5; rx += g; ry += g;
    const lit = LP && !SIL && pass, LX = lit ? LP.x : 0, LY = lit ? LP.y : 0, e1 = 1 - 1.05 / Math.max(1, Math.min(rx, ry)), edge2 = e1 * e1; if (lit) [lx, ly] = lampLight(cx, cy, lx, ly);
    const track = FID && !pass && !SIL; if (track) { if (cx - m < BX0) BX0 = cx - m; if (cx + m > BX1) BX1 = cx + m; if (cy - m < BY0) BY0 = cy - m; if (cy + m > BY1) BY1 = cy + m; }
    const A = c * c / (rx * rx) + s * s / (ry * ry), Bq = 2 * c * s * (1 / (rx * rx) - 1 / (ry * ry)), Cq = s * s / (rx * rx) + c * c / (ry * ry);
    for (let y = Math.max(0, Math.floor(cy - m)), ye = Math.min(FH - 1, CLIP - 1, Math.ceil(cy + m)); y <= ye; y++) {
      const e2 = y + 0.5 - cy, D = Bq * e2 * Bq * e2 - 4 * A * (Cq * e2 * e2 - 1); if (D < 0) continue;
      const sq = Math.sqrt(D), xl = Math.max(0, Math.floor(cx + (-Bq * e2 - sq) / (2 * A) - 1)), xr = Math.min(W - 1, Math.ceil(cx + (-Bq * e2 + sq) / (2 * A) + 1)), row = y * W, ay2 = (y + 0.5 - LY) * (y + 0.5 - LY);
      if (track) { if (xl < RMIN[y]) RMIN[y] = xl; if (xr > RMAX[y]) RMAX[y] = xr; }
      for (let x = xl; x <= xr; x++) {
      const ex = x + 0.5 - cx, ey = e2, u = (ex * c + ey * s) / rx, w = (-ex * s + ey * c) / ry;
      if (u * u + w * w > 1) continue;
      const i = row + x;
      if (SIL) { if (SIL === 2) F32[i] = SILC; else if (STAMP[i] !== SID && (SIL === 1 || FIG[i] === FID)) { STAMP[i] = SID; F32[i] = SIL === 1 ? darker2(F32[i]) : darker(F32[i]); } continue; }
      if (!pass) { const e = (FID && FIG[i] === FID ? (base > 2 ? base - 2 : 0) : 0) + LIFT; F32[i] = COL32[ri * 6 + (e > 5 ? 5 : e)]; continue; }
      const v = (u * c - w * s) * lx + (u * s + w * c) * ly; let sh = base + (hi && v > 0.78 ? 2 : v > 0.34 ? 1 : v > -0.36 ? 0 : v > -0.82 ? -1 : 0) + LIFT;
      if (lit) {
        const ax = x + 0.5 - LX, dd = ax * ax + ay2; sh += (dd < LR1 ? 1 : 0) + LDIM;
        if (!LDIM && v > 0.5 && dd < LR2 && u * u + w * w > edge2) { F32[i] = RIM[ri]; if (FID) FIG[i] = FID; continue; }
      }
      F32[i] = COL32[ri * 6 + (sh < 0 ? 0 : sh > 5 ? 5 : sh)]; if (FID) FIG[i] = FID;
      }
    }
  }
  function grp(list) { for (let pass = 0; pass < (SIL ? 1 : 2); pass++) for (let i = 0; i < list.length; i++) { const a = list[i]; a[0](pass, a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], a[9], a[10], a[11], a[12], a[13]); } }

  // ---------- poses ----------
  // Measured in the fighter's own space: x forward (toward the other man), y up from the floor, in pixels.
  // hx/hy hip, lean of the trunk, tw which shoulder leads (+1 the near one), head nod, ff/nf far and near fist,
  // fa/na far and near foot, fl/nl how far a foot is off the floor, hf/hn how far a heel is up while the toes stay down,
  // rot the whole body tipping over backward, hair how far his hair is thrown forward.
  const G = { hx: 0, hy: 70, lean: 0.1, tw: 0, head: 0.16, ff: [33, 121], nf: [17, 117], fa: 17, na: -15, fl: 0, nl: 0, hf: 0, hn: 0, rot: 0, eye: 0, mouth: 0, fe: -1, ne: -1, air: 0, smN: 0, smF: 0, hair: 0 };
  const P = (o) => Object.assign({}, G, o);
  function mix(a, b, u) { const r = {}; for (const k in a) { const x = a[k], y = b[k]; r[k] = y === undefined || y === null ? x : x === undefined || x === null ? y : typeof x === 'string' || Array.isArray(x[0]) ? (u < 0.5 ? x : y) : Array.isArray(x) ? [x[0] + (y[0] - x[0]) * u, x[1] + (y[1] - x[1]) * u] : x + (y - x) * u; } return r; }
  // Motion curves. spring: struck at t = 0, it is at its peak at once (so a hit freezes on the blow), then swings back past the middle and settles.
  // lag: the same for the parts that follow, arriving r seconds later. over: arrives, goes a little past, and comes back. bez: a curved path.
  const spring = (t, d, w) => (t < 0 ? 0 : Math.exp(-t * d) * Math.cos(t * w));
  const lag = (t, r, d, w) => (t < 0 ? 0 : t < r ? out(t / r) : Math.exp(-(t - r) * d) * Math.cos((t - r) * w));
  const over = (u) => { u = sat(u); const c = 1.25, v = u - 1; return 1 + (c + 1) * v * v * v + c * v * v; };
  const bez = (a, c, b, u) => [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * c[0] + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * c[1] + u * u * b[1]];
  const POSE = {
    guard: G,      // a boxer's stance: upright, knees a little bent, lead foot forward, rear fist at the chin, lead fist at eye level
    block: P({ hx: -1, hy: 68, lean: 0.05, head: 0.3, ff: [24, 129], nf: [19, 126] }),      // both fists up at the temples, chin down, elbows in
    blockHit: P({ hx: -5, hy: 67, lean: -0.05, head: 0.34, ff: [21, 129], nf: [15, 125], eye: 1 }),
    jabCock: P({ hx: -1, lean: 0.08, tw: 0.4, ff: [27, 120], nf: [17, 118] }),
    jab: P({ hx: 6, hy: 69, lean: 0.2, tw: -0.6, head: 0.22, ff: [70, 124], nf: [17, 120], na: -14, hn: 2 }),      // straight out from the face and straight back; the other hand stays home
    crossCock: P({ hx: -2, hy: 69, lean: 0.06, tw: -0.5, nf: [10, 117], ff: [30, 121] }),
    cross: P({ hx: 10, hy: 68, lean: 0.34, tw: 1, head: 0.22, nf: [72, 123], ff: [22, 120], na: -13, hn: 7 }),      // the hips turn, the rear heel comes up, the lead hand covers the chin
    hookCock: P({ hx: -1, hy: 68, lean: 0.1, tw: -0.6, nf: [8, 117], ff: [28, 121] }),
    hook: P({ hx: 10, hy: 67, lean: 0.26, tw: 1, nf: [62, 126], ff: [22, 120], na: -12, hn: 7, head: 0.22 }),      // the shoulder turns over, the fist comes round at head height
    hookThru: P({ hx: 11, hy: 66, lean: 0.34, tw: 1, nf: [46, 127], ff: [22, 119], na: -11, hn: 8, head: 0.26 }),
    wind: P({ hx: -4, hy: 66, lean: -0.02, tw: -1, nf: [-26, 122], ff: [34, 108], head: 0.12, fa: 16, na: -18, hf: 2 }),      // the lead hand low and out, measuring: his face is open while he winds up
    swing: P({ hx: 9, hy: 66, lean: 0.34, tw: 1, nf: [68, 125], ff: [22, 114], fa: 21, na: -13, hn: 8, head: 0.18, mouth: 1 }),
    swingThru: P({ hx: 11, hy: 63, lean: 0.46, tw: 1, nf: [48, 98], ff: [20, 108], fa: 21, na: -11, hn: 8, head: 0.14 }),
    hit: P({ hx: -3, hy: 68, lean: 0.02, head: -0.12, ff: [27, 108], nf: [12, 106], fa: 16, na: -16, eye: 1, mouth: 1 }),      // the guard drops (below the chin, so he reads as open); the snap is added in poseOf
    stunA: P({ hx: -4, hy: 63, lean: 0.02, head: 0.34, ff: [21, 100], nf: [9, 98], fa: 15, na: -15, eye: 1 }),      // rubber legs: the knees go
    stunB: P({ hx: 1, hy: 59, lean: 0.16, head: 0.3, ff: [25, 97], nf: [13, 95], fa: 18, na: -13, eye: 1 }),
    reel: P({ hx: -12, hy: 65, lean: -0.24, head: -0.28, ff: [-11, 124], nf: [-16, 121], fa: 10, fl: 3, na: -20, eye: 1, mouth: 1 }),      // staggered by the hook, his feet stepping back under him, both fists up over his face (the rules count a reeling man as covered: since 11 Dec the picture shows it, and a punch that meets him stops on his fists; before, his arms were flung out and it stopped on his bare face)
    floored: P({ hx: -14, hy: 58, lean: -0.3, head: -0.34, ff: [-17, 115], nf: [-22, 112], fa: 12, fl: 4, na: -22, eye: 1, mouth: 1 }),      // rocked back hard: the knees dip, both fists up over his face (covered, like a reeling man; until 11 Dec the arms went out for balance)
    miss: P({ hx: 3, hy: 64, lean: 0.3, tw: 1, head: 0.3, nf: [46, 98], ff: [24, 106], fa: 21, na: -12, nl: 2, mouth: 1 }),
    missBig: P({ hx: 4, hy: 60, lean: 0.38, tw: 1, head: 0.34, nf: [44, 82], ff: [22, 98], fa: 22, na: -10, nl: 3, mouth: 1 }),
    palmA: P({ hx: 0, hy: 70, lean: 0.1, head: 0.14, ff: [24, 108], nf: [4, 112] }),      // before the bell he pounds a fist into his hand
    palmB: P({ hx: 2, hy: 69, lean: 0.14, head: 0.2, ff: [24, 108], nf: [19, 110] }),
    waveA: P({ hx: -2, hy: 70, lean: 0.04, head: -0.04, ff: [28, 116], nf: [40, 120] }),      // and you wave him on
    waveB: P({ hx: -1, hy: 70, lean: 0.03, head: 0.0, ff: [28, 116], nf: [28, 126] }),
    pumpA: P({ hx: 0, hy: 71, lean: 0.0, head: -0.22, ff: [24, 156], nf: [14, 114], fa: 12, na: -12, mouth: 1 }),
    pumpB: P({ hx: 1, hy: 70, lean: 0.03, head: -0.16, ff: [30, 116], nf: [2, 156], fa: 12, na: -12, mouth: 1 }),
    win: P({ hx: 0, hy: 71, lean: 0.0, head: -0.22, ff: [21, 154], nf: [-5, 152], fa: 12, na: -12, mouth: 1 }),
    // out cold: the head goes back, the arms go slack, the knees give and he folds down onto his back where he stood
    koSlump: P({ hx: 2, hy: 62, lean: -0.08, head: -0.5, ff: [12, 80], nf: [2, 78], fa: 18, na: -12, eye: 1, mouth: 1 }),
    koFall: P({ hx: -2, hy: 46, lean: -0.24, head: -0.3, ff: [6, 76], nf: [-6, 72], fa: 22, na: 6, nl: 2, eye: 1, mouth: 1 }),
    down: P({ hx: 0, hy: 56, lean: -0.04, head: 0.04, ff: [-3, 108], nf: [-5, 76], fa: 10, fl: -1, na: 2, nl: 1, eye: 1, mouth: 1 }),
  };
  // One full step in behind a punch (see strike() in poseOf and posed() in frame()): the front foot forward, the hips over it,
  // the shoulders leaning into it, the rear heel up, the knees a little bent; the hand that is not punching goes along with the shoulders.
  const STEP = { fa: 16, hx: 15, lean: 0.1, hn: 3, hy: -2, fist: [19, -3] };      // fist: how far the other hand moves with the shoulders (else the arm folds back)
  // In test runs the stored poses are locked, so anything that tries to change one fails loudly instead of slowly bending the men.
  if (window.Studio && window.Studio.fixed) Object.values(POSE).forEach((q) => { Object.values(q).forEach((v) => { if (Array.isArray(v)) Object.freeze(v); }); Object.freeze(q); });
  // the moment he lets the big punch go: coiled as far as he goes (q how far, sh the shaking of a man holding it in)
  function coiled(g, c, q, sh) {
    const w = mix(g, POSE.wind, c);
    w.hx += -1.5 * q + sh * 0.7 * q; w.lean -= 0.03 * q; w.hy -= 2.5 * q; w.head += 0.06 * q; w.hn += 3 * q;
    w.nf = [w.nf[0] - 6 * q, w.nf[1] + 6 * q + sh * 0.8];      // the fist goes further back and up
    w.ff = [w.ff[0] + 7 * q, w.ff[1] - 2 * q];      // the lead hand reaches out low, measuring
    return w;
  }
  // the pose of a fighter this instant. rs is what the picture remembers about him (how far his guard is up, how far he is walking).
  function poseOf(f, sc, rs) {
    const t = f.t, T = sc.t, d = f.dur || 1, his = f === sc.e, tell = sc.num.start, SW = sc.num.swing;      // when a punch lands: the same for both men (the rules' numbers)
    const tired = f.hp <= 30 && f.st !== 'ko' && f.st !== 'win', pa = Math.sin(T * 8 + (his ? 1 : 0));
    // In his stance between punches: a light bounce on the balls of the feet, the weight rocking between them, the head never still,
    // and the lead hand pawing out now and then to measure the distance. You are lighter and quicker; he bounces less.
    const ph = T * (his ? 1.25 : 1.6) * Math.PI + (his ? 1.3 : 0), hop = Math.abs(Math.sin(ph)) * (tired ? 0.4 : 1) * (his ? 0.7 : 1);
    const sway = Math.sin(T * (his ? 1.7 : 2.2) + (his ? 0.9 : 0)), roll = Math.sin(T * (his ? 2.6 : 3.4) + (his ? 2 : 0));
    const paw = Math.pow(Math.max(0, Math.sin(T * (his ? 2.1 : 2.7) + (his ? 0.5 : 2.2))), 8);
    const g = P({ hx: sway * 2, hy: G.hy - 1 + hop * 1.4, lean: G.lean + sway * 0.03, head: G.head - sway * 0.04,
      ff: [G.ff[0] + sway * 0.8 + roll * 0.8 + paw * 9, G.ff[1] - hop * 0.8 + roll * 0.5 - paw * 2], nf: [G.nf[0] + sway * 0.5 - roll * 0.5, G.nf[1] - hop * 0.6 - roll * 0.3], hf: hop * 1.6, hn: hop * 1.6 });
    if (tired) { g.hy -= 2 + pa * 1.3; g.head += 0.1; g.lean += 0.04; }      // worn out: lower, head down, chest heaving (the fists stay where they were)
    // a fist stops at the other man's face: closer in, the arm stays bent
    const D = sc.e.pos - sc.p.pos, lim = (q, far, short) => { const k = far ? 'ff' : 'nf', mx = D - (short || D > sc.num.reach ? 46 : 15);      // out of reach it stops well short, so a miss looks like a miss
      if (q[k][0] <= mx) return q; const r = Object.assign({}, q); r[k] = [mx, q[k][1]]; r.hx = q.hx - (q[k][0] - mx) * 0.4; return r; };
    // Where a punch in reach ends, worked out from the other man as he was last drawn (rs.foe): one that lands ends on his face where it
    // is this moment (leaning back, bent, snapped back by the blow), one he blocks ends on the fist in front of that face. If the face is
    // further than the arm reaches, the puncher steps in behind it: the front foot forward, hips and shoulders after it (as far as needed).
    // The rules decide when the fist arrives; until then the picture reads the same signs the rules will (is he open? is your guard up?).
    // Measured with tools/dev/fightcontact.py: before this, a jab that landed on a man thrown back by your guard stopped some 23 units
    // short of his face (at his outstretched fist), while he reacted to a blow in the face.
    const foe = rs.foe, tgt = his ? sc.p : sc.e;
    // once the rules have settled the punch, what they decided; before that, the signs they will read
    const missed = f.done && f.missed;      // it hit air: it stays short even if the two come closer while it comes back
    // and before it arrives: will he still be in reach then? (a man shoved away can be out of it by the time the fist gets there;
    // the rules' shoves die out at 8 a second)
    const due = f.st === 'swing' ? SW : tell, left = Math.max(0, due - t), gapRate = (sc.e.vel - sc.p.vel) * (1 - Math.exp(-8 * left)) / 8 + (sc.e.walk - sc.p.walk) * left;
    const outOfReach = !f.done && (f.st === 'punch' || f.st === 'swing') && D + gapRate > sc.num.reach;
    // (the other man is open, or was when it was thrown and has covered up or begun his big swing in the tenth of a second since: the rules let that one land too)
    const covered = (tgt.st === 'guard' && tgt.block) || tgt.st === 'reel' || tgt.st === 'floored';
    const caught = !!f.saw && (tgt.st === 'guard' || tgt.st === 'swing');
    const lands = f.st === 'swing' || (f.done ? f.landed : !covered || caught);
    const shoulder = (q, far) => { const s = Math.sin(q.lean), c = Math.cos(q.lean), b = far ? 3.5 - q.tw * 5 : -3 + q.tw * 6; return [q.hx + s * 39 + c * b, q.hy + c * 39 - s * b]; };      // as fighter() places it
    const strike = (q, far, onGuard) => {
      // (a punch the rules have settled as landed or blocked stays where it landed while it is held there, even if the blow has since
      // shoved the two just out of reach: before 10 Dec the fist then sprang back 55 units in one frame)
      if (!foe || missed || outOfReach || (D > sc.num.reach && !(f.done && D < sc.num.reach + 14)) || (foe.rot || 0) > 0.05) return lim(q, far, missed || outOfReach);
      const k = far ? 'ff' : 'nf', kS = LOOK[his ? 1 : 0].k, lt = LOOK[his ? 0 : 1], rS = 5.5 * kS, rT = 5.5 * lt.k;
      const L = foe.lean, H = L + foe.head, hx = foe.hx + Math.sin(L) * 46 + Math.sin(H) * 13, hy = foe.hy + Math.cos(L) * 46 + Math.cos(H) * 13;
      let ty = q[k][1] + clamp(hy - 3 - q[k][1], -12, 8), tx = D - (hx + Math.cos(H) * 9.5 * lt.hk) - rS + 5;      // the fist's front 5 units into the face
      if (!(onGuard === undefined ? lands : !onGuard)) {      // on his guard: the first of his fists in the way, met at its front; none in the way: the nearer one
        // (only a fist held near his face guards it: one he is punching with is far out in front, and a blocked fist that took
        // it for the guard was dragged back 50 units in a frame when he threw it)
        const rr = rS + rT - 2.5, held = [foe.ff, foe.nf].filter((g) => g[0] - hx < 34); let bx = null, by = ty;
        held.forEach((g) => { const dy = ty - g[1]; if (Math.abs(dy) < rr) { const x = D - g[0] - Math.sqrt(rr * rr - dy * dy); if (bx === null || x < bx) bx = x; } });
        if (bx === null && held.length) { const g = held.length > 1 && Math.abs(ty - held[1][1]) < Math.abs(ty - held[0][1]) ? held[1] : held[0]; by = g[1] + Math.sign(ty - g[1]) * rr * 0.5; bx = D - g[0] - rr * 0.87; }
        if (bx === null) bx = Math.min(tx, D - 15 - 9);      // no fist at his face: it stops short of it all the same
        if (bx < tx) { tx = bx; ty = by; }
      }
      const r = Object.assign({}, q); r.lw = 0;
      if (tx <= q[k][0]) r.hx = q.hx - (q[k][0] - tx) * 0.4;      // closer in: the arm stays bent, the body leans back a touch
      else {      // r.lw: how far he steps in (see STEP: 1 is the front foot 16 units forward, the hips 15, the shoulders leaning 0.1 more)
        const ok = (w) => { const sh = shoulder({ hx: q.hx + STEP.hx * w, hy: q.hy + STEP.hy * w, lean: q.lean + STEP.lean * w, tw: q.tw }, far); return Math.hypot(tx - sh[0], ty - sh[1]) <= 44.5; };
        let lo = 0, hi = 1.15;      // at most a long step: further than that the fist arrives a little short (still on the face, see the 5 above)
        if (ok(0)) hi = 0; else if (ok(hi)) for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
        r.lw = hi;
      }
      r[k] = [tx, ty]; return r;
    };
    const ext = (kind) => strike(POSE[kind === 'jab' ? 'jab' : kind === 'cross' ? 'cross' : 'hook'], kind === 'jab');
    let p, trail = null, tk = '', lw = 0;
    switch (f.st) {
      case 'punch': {
        // A punch: a short dip back (the fist was drawn back while the thumb was down), then the fist speeds up all the way
        // into the face, the rear heel turning up behind it; it stays there an instant and snaps back, a little past the guard.
        const k = f.kind, E = ext(k), hook = k === 'hook', arm = k === 'jab' ? 'ff' : 'nf';
        const onG = !lands && !missed && !outOfReach, thru = hook && !onG;      // it meets his guard (or will: the same signs the rules read)
        const C0 = hook ? POSE.hookCock : k === 'jab' ? POSE.jabCock : POSE.crossCock, C = hook ? C0 : mix(g, C0, 0.7);
        const a = hook ? 0.045 : 0.03, hold = 0.04;
        const ctl = hook ? [E.nf[0] - 22, E.nf[1] + 9] : null;      // the hook comes round, not straight
        const path = (tt) => { const u = Math.pow(sat((tt - a) / (tell - a)), 1.6); return ctl ? bez(C.nf, ctl, E.nf, u) : [C[arm][0] + (E[arm][0] - C[arm][0]) * u, C[arm][1] + (E[arm][1] - C[arm][1]) * u]; };
        if (t < a) p = mix(g, C, out(t / a));
        else if (t < tell) {
          const u = (t - a) / (tell - a); p = mix(C, E, out(u)); p[arm] = path(t);      // the body leads, the fist follows
          p[arm === 'ff' ? 'smF' : 'smN'] = Math.sin(Math.PI * u);
          trail = [1, 2, 3].map((n) => path(t - n / 60)); tk = arm === 'ff' ? 'trF' : 'trN';
        } else if (t < tell + hold) p = E;      // on the face (the rules settle it in this moment, and a hit holds it there)
        else if (thru && t < tell + hold + 0.09) p = mix(E, POSE.hookThru, out((t - tell - hold) / 0.09));      // then the hook follows through (until version 11 it left the face before the blow was settled)
        else { const st = thru ? tell + hold + 0.09 : tell + hold; p = mix(thru ? POSE.hookThru : E, g, over((t - st) / (d - st))); }
        // Since version 15 a punch on a guard just stops there (the man who threw it is not thrown off balance): the fist bounces a
        // little off the guard and the arm comes back as from any punch, ready for the next. A hook that meets a guard does not follow through.
        if (onG && t >= tell) { const u = sat((t - tell) / 0.12); p = Object.assign({}, p); p[arm] = [p[arm][0] - 5 * Math.sin(Math.PI * u), p[arm][1] + 1.5 * Math.sin(Math.PI * u)]; }
        { const W = E.lw || 0, w0 = rs.lw0 || 0, st = thru ? tell + hold + 0.09 : tell + hold; lw = t < tell ? w0 + (W - w0) * ease(t / tell) : t < st ? W : W * (1 - ease((t - st) / Math.max(0.05, d - st))); }
        break;
      }
      case 'hit': {      // the guard drops; the body comes back at once (the next punch of a combo still finds the face), the hands stay down while the rules keep him open (until version 12 they were back up at half time); the snap itself is added below
        p = mix(g, POSE.hit, Math.exp(-t * 3.2 / d)); const hands = mix(g, POSE.hit, Math.exp(-t * 1.1 / d)); p.ff = hands.ff; p.nf = hands.nf;
        break;
      }
      case 'stun': { const s = mix(POSE.stunA, POSE.stunB, 0.5 + 0.5 * Math.sin(t * 5.5)); p = t < 0.34 ? mix(POSE.hit, s, ease(t / 0.34)) : t / d > 0.9 ? mix(s, g, 0.25 * ease((t / d - 0.9) / 0.1)) : s; break; }      // knocked back first, then swaying (open to the end, as the rules have it)
      case 'reel': { const r = mix(POSE.reel, g, ease((t / d - 0.5) / 0.5)); p = t < 0.18 ? mix(POSE.hit, r, ease(t / 0.18)) : r; break; }      // the blow first (held while the hit holds the fight), then staggered back (the rules shove him; his feet step under him)
      case 'floored': p = t / d < 0.2 ? mix(POSE.hit, POSE.floored, out(t / d / 0.2)) : mix(POSE.floored, g, ease((t / d - 0.55) / 0.45)); p.hy -= 4 * Math.sin(Math.PI * sat(t / 0.4)); break;      // rocked: the knees dip, he stays on the floor
      case 'windup': p = coiled(g, out(t / 0.24), sat(t / d), Math.sin(t * 46)); break;      // he coils tighter the longer he holds it
      case 'swing': {
        // the big punch goes over the top: up past his own head and down onto yours, his whole weight behind it
        const W0 = coiled(g, 1, 1, 0), sw = strike(POSE.swing, false), ctl = [W0.nf[0] + 26, sw.nf[1] + 56];
        const path = (tt) => bez(W0.nf, ctl, sw.nf, Math.pow(sat(tt / SW), 1.5));
        if (t < SW) { const u = t / SW; p = mix(W0, sw, out(u)); p.nf = path(t); p.smN = Math.sin(Math.PI * u); trail = [1, 2, 3, 4].map((n) => path(t - n / 60)); tk = 'trN'; }
        else if (t < SW + 0.03) p = sw;      // on the other man a moment (the rules settle it now, and a hit holds it there), then through
        else { const u = (t - SW - 0.03) / (d - SW - 0.03); p = u < 0.3 ? mix(sw, POSE.swingThru, out(u / 0.3)) : mix(POSE.swingThru, g, over((u - 0.3) / 0.7)); }
        { const W = sw.lw || 0, w0 = rs.lw0 || 0, st = SW + 0.03; lw = t < SW ? w0 + (W - w0) * ease(t / SW) : t < st ? W : W * (1 - ease((t - st) / Math.max(0.05, d - st))); }
        break;
      }
      case 'miss': { const u = t / d, big = f.kind === 'big', m = big ? POSE.missBig : POSE.miss, w = Math.sin(t * 13) * 0.04; p = u < 0.16 ? mix(lim(big ? POSE.swing : POSE[f.kind === 'jab' ? 'jab' : f.kind === 'hook' ? 'hook' : 'cross'], f.kind === 'jab', true), m, out(u / 0.16)) : u < 0.9 ? P(Object.assign({}, m, { lean: m.lean + w, hx: m.hx + w * 30 })) : mix(P(Object.assign({}, m, { lean: m.lean + w, hx: m.hx + w * 30 })), g, 0.25 * ease((u - 0.9) / 0.1)); break; }      // he has hit air and stumbles after his own fist (open to the end, as the rules have it)
      case 'ko': {
        // Out cold: the head goes back, the arms go slack, the knees give and he folds down backward where he stood;
        // his back meets the floor, his head knocks on it once, and his arms drop last.
        p = t < 0.14 ? mix(POSE.hit, POSE.koSlump, out(t / 0.14)) : mix(POSE.koSlump, POSE.koFall, ease((t - 0.14) / 0.3));
        if (t > 0.44) {
          const L = ease((t - 0.44) / 0.14), A = out((t - 0.5) / 0.12), D0 = POSE.down, b2 = Math.max(0, t - 0.62);
          const q = mix(p, D0, L); q.ff = mix({ v: p.ff }, { v: D0.ff }, A).v; q.nf = mix({ v: p.nf }, { v: D0.nf }, A).v; p = q;
          const flop = 1.6 * Math.abs(Math.sin(b2 * 16)) * Math.exp(-b2 * 10); p.ff = [p.ff[0] + flop, p.ff[1]]; p.nf = [p.nf[0] + flop * 0.8, p.nf[1]];
        }
        p.rot = (Math.PI / 2) * inn(sat((t - 0.06) / 0.44)); const b = t - 0.5; p.bounce = b > 0 ? 2.5 * Math.abs(Math.sin(b * 12)) * Math.exp(-b * 7) : 0; p.air = 0;
        if (t > 0.5) p.head += 0.12 * Math.sin(sat((t - 0.5) / 0.12) * Math.PI);
        break;
      }
      case 'win': {      // both arms up, then fist pumps; he laughs with his head back
        const u = ease((t - 0.35) / 0.45), ph2 = Math.max(0, t - 0.8), pump = mix(POSE.pumpA, POSE.pumpB, 0.5 + 0.5 * Math.sin(ph2 * 8));
        p = mix(g, mix(POSE.win, pump, sat(ph2 / 0.3)), u); p.hy += Math.abs(Math.sin(ph2 * 4)) * 3 * u; if (his) p.head -= 0.14 * u; break;
      }
      default: {
        // Since version 14 his guard can be down as well as yours. Down: the hands lower, at the chest, so a lowered guard reads as one.
        // Up: both fists at the temples, sinking toward the chin as the guard tires (half spent and on).
        const low = P(Object.assign({}, g, { ff: [g.ff[0] - 1, g.ff[1] - 24], nf: [g.nf[0] + 4, g.nf[1] - 22], head: g.head - 0.08, lean: g.lean - 0.02 }));
        const sag = f.g === undefined ? 0 : sat((0.5 - f.g) / 0.5), up = sag > 0 ? P(Object.assign({}, POSE.block, { ff: [POSE.block.ff[0] + 3 * sag, POSE.block.ff[1] - 10 * sag], nf: [POSE.block.nf[0] + 2 * sag, POSE.block.nf[1] - 10 * sag], head: POSE.block.head - 0.08 * sag })) : POSE.block;
        p = rs.block > 0.01 ? mix(low, up, ease(rs.block)) : low;
        // the right thumb just pressed: the fist that will go first is drawn back (a quick punch flies when the thumb comes up); since
        // version 15 the guard stays up until it goes, so with the guard up the fist is only cocked a little, still in front of the face
        if (f.down && !f.used && sc.state === 'playing') p = mix(p, f.combo === 0 ? POSE.jabCock : f.combo === 1 ? POSE.crossCock : POSE.hookCock, ease(sat(f.downT / 0.06)) * (1 - 0.6 * rs.block));
        // before the bell (and behind the start screen): the taunt, gone by the time the fight starts
        const intro = sc.state === 'won' || sc.state === 'lost' ? 0 : sat((sc.wait - 0.15) / 0.25);
        if (intro > 0) p = mix(p, his ? mix(POSE.palmA, POSE.palmB, Math.abs(Math.sin(T * 7.5))) : mix(POSE.waveA, POSE.waveB, 0.5 + 0.5 * Math.sin(T * 9)), ease(intro));
        break;
      }
    }
    // From here on the pose is changed in place, so it must be his own copy: some branches above hand back a stored pose itself
    // (a straight punch held out for a moment). Changing that one bent every later jab and cross a little more (fixed 8 Dec 2026).
    p = Object.assign({}, p);
    if (trail) p[tk] = trail;
    p.lw = lw;      // how far he steps in behind his punch this moment (frame() adds the step)
    p.aimed = f.st === 'punch' ? (f.kind === 'jab' ? 'ff' : 'nf') : f.st === 'swing' ? 'nf' : '';      // that fist is placed where the punch ends; the step moves the other
    // a punch on the guard jolts it, and the arms give a little and come back
    const j = sat(1 - (T - f.guardT) / 0.2);
    if (j > 0 && f.st === 'guard') { p = mix(p, POSE.blockHit, j * (2 - j)); const s = spring(T - f.guardT, 14, 30); p.ff = [p.ff[0] - 3 * s, p.ff[1]]; p.nf = [p.nf[0] - 2.5 * s, p.nf[1]]; }
    // A blow lands: the head snaps back at once (that is the picture held during the hit), the body follows a moment later,
    // the arms fly loose after it, and everything swings back past where it was before it settles.
    const th = T - f.hurt;
    if (th < 0.9 && f.st !== 'ko') {
      const A = f.st === 'floored' || f.st === 'reel' ? 0.8 : f.st === 'stun' ? 0.9 : 1, s1 = spring(th, 8, 17), s2 = lag(th, 0.05, 6.5, 13), s3 = lag(th, 0.08, 5.5, 11);
      p.head -= 0.46 * A * s1; p.lean -= 0.15 * A * s2; p.hx -= 5 * A * s2; p.hy -= 2.5 * A * Math.max(0, s2);
      p.ff = [p.ff[0] - 6 * A * s3, p.ff[1] + 5 * A * s3]; p.nf = [p.nf[0] - 8 * A * s3, p.nf[1] + 3 * A * s3];
      p.hair = 3.2 * lag(th, 0.035, 7, 17);
      if (th < 0.14) p.eye = 1;
    }
    // walking, or shoved across the floor: he leans into it and his heels come down (where his feet go is decided in frame(), see feet())
    if (rs.step > 0.01 && f.st !== 'ko') { const a = rs.step; p.hf *= 1 - a; p.hn *= 1 - a; p.lean += clamp(-(f.walk + f.vel) * f.side / 60, -1, 1) * 0.05 * a; }
    if (p.eye < 0.5 && (T * 0.31 + (his ? 0.43 : 0)) % 1 < 0.03) p.eye = 1;      // a blink
    // what his face shows (set last: mix() is for numbers)
    let face = '';
    if (f.st === 'ko') face = t > 0.45 ? 'out' : 'hurt';
    else if (f.st === 'win') face = 'happy';
    else if (f.st === 'stun') face = 'daze';
    else if (f.st === 'hit' || f.st === 'reel' || f.st === 'floored' || T - f.hurt < 0.25) face = 'hurt';
    else if (f.st === 'windup' || f.st === 'swing') face = 'angry';
    else if (f.st === 'punch' || T - f.guardT < 0.25) face = 'effort';
    else if (f.st === 'miss') face = 'shock';
    else if (tired) face = 'tired';
    p.face = face; p.pant = tired && pa > 0 ? 1 : 0;
    // a soft belly shakes after a blow, and a little with every step
    const hs = T - f.hurt; p.sq = f.st !== 'ko' && hs < 0.12 ? 0.03 * (1 - hs / 0.12) : 0;      // the blow goes through him (a trace of a squash, no more)
    p.jig = (hs < 0.6 ? Math.sin(hs * 40) * Math.exp(-hs * 6) * 0.14 : 0) + (rs.step || 0) * Math.sin(-f.pos * f.side / 21 * TAU * 2) * 0.03 + (f.st === 'guard' ? hop * 0.025 : 0);
    return p;
  }

  // ---------- the two men ----------
  // Ordinary clothes, bare fists. top/legs are the colours of shirt and trousers.
  const LOOK = [
    { skin: 'skin', top: 'white', tb: 4, legs: 'jeans', hair: 'hair', k: 1, hk: 1, belly: 0, bald: false },
    { skin: 'skinB', top: 'red', tb: 3, legs: 'char', hair: 'ginger', k: 1.13, hk: 1.07, belly: 1, bald: true },
  ];
  function ik(sx, sy, tx, ty, l1, l2, sign) {
    let dx = tx - sx, dy = ty - sy, d = Math.hypot(dx, dy); const dm = l1 + l2 - 0.4, dn = Math.abs(l1 - l2) + 0.8;
    if (d > dm) { tx = sx + dx / d * dm; ty = sy + dy / d * dm; dx = tx - sx; dy = ty - sy; d = dm; }
    // a hand closer to the shoulder than the arm can fold: keep it just far enough out (without this the elbow flew off, a long pole of an arm)
    if (!(d >= dn)) { const ux = d > 1e-3 ? dx / d : 0, uy = d > 1e-3 ? dy / d : 1; tx = sx + ux * dn; ty = sy + uy * dn; dx = tx - sx; dy = ty - sy; d = dn; }
    const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [sx + dx / d * a - dy / d * h * sign, sy + dy / d * a + dx / d * h * sign, tx, ty];
  }
  // draws one fighter. o: X, Y (the floor under him), f (+1 faces right, -1 faces left), pose, look, T
  function fighter(o) {
    const p = o.pose, f = o.f, lk = o.look, kk = lk.k, k = lk.k * Z, T = o.T;
    const cr = Math.cos(p.rot), sr = Math.sin(p.rot), lift = 11 * k * Math.abs(sr) + (p.bounce || 0) + (p.air || 0) * Z;
    const sqx = 1 + (p.sq || 0), sqy = 1 - (p.sq || 0) * 0.7;
    const S = (x, y) => [o.X + f * (x * cr - y * sr) * Z * sqx, o.Y - (x * sr + y * cr) * Z * sqy - lift];
    const ll = Math.hypot(0.42, 0.9), lx = f * 0.42 / ll, ly = -0.9 / ll;
    const sk = RI[lk.skin], tp = RI[lk.top], lg = RI[lk.legs], sh0 = RI.shoe, tb = lk.tb;
    const dir = [Math.sin(p.lean), Math.cos(p.lean)], fw = [Math.cos(p.lean), -Math.sin(p.lean)];
    const hip = [p.hx, p.hy], at = (a, d1, d2) => [a[0] + dir[0] * d1 + fw[0] * d2, a[1] + dir[1] * d1 + fw[1] * d2];
    const chest = at(hip, 31, 0), neck = at(hip, 46, 0), ha = p.lean + p.head, hu = [Math.sin(ha), Math.cos(ha)], hf = [Math.cos(ha), -Math.sin(ha)];
    const headC = [neck[0] + hu[0] * 13, neck[1] + hu[1] * 13];
    const sN = at(neck, -7, -3 + p.tw * 6), sF = at(neck, -7, 3.5 - p.tw * 5);
    const hipN = [hip[0] - 2.5, hip[1] - 1], hipF = [hip[0] + 3, hip[1] - 1];
    const heel = (a, l, h) => [a + 12 - Math.sqrt(Math.max(0, 144 - h * h)), 6 + l + h], ankN = heel(p.na, p.nl, p.hn || 0), ankF = heel(p.fa, p.fl, p.hf || 0);
    const kN = ik(hipN[0], hipN[1], ankN[0], ankN[1], 34, 34, 1), kF = ik(hipF[0], hipF[1], ankF[0], ankF[1], 34, 34, 1);
    const eN = ik(sN[0], sN[1], p.nf[0], p.nf[1], 24, 22, p.ne), eF = ik(sF[0], sF[1], p.ff[0], p.ff[1], 24, 22, p.fe);
    const ang = (a, b) => { const A = S(a[0], a[1]), B = S(b[0], b[1]); return Math.atan2(B[1] - A[1], B[0] - A[0]); };
    const up = Math.round(ly), sideL = Math.round(lx * 1.2);      // a fold's lit ridge sits one pixel toward the lamp
    // a fold in the cloth: a dark crease with its lit ridge beside it
    const crease = (q, r, ri, s) => { ln(q[0], q[1], r[0], r[1], ri, s - 1, 1); ln(q[0] + sideL, q[1] + up, r[0] + sideL, r[1] + up, ri, s + 1, 1); };
    if (!SIL) FID = ++FIDS;
    // where his feet meet the floor the floor is darker still (drawn first, so only the floor takes it)
    if (!SIL && FIG && Math.abs(p.rot) < 0.15 && (p.air || 0) < 2) {
      SID++;
      [[ankF, p.fl], [ankN, p.nl]].forEach(([a, l]) => { if (l > 5) return; const q = S(a[0] + 5, 0); shadow(q[0], o.Y + 4, 8.5 * Z * (1 - l / 7), 2.4, true); });
    }

    const arm = (sh, e, far) => {
      const b = far ? 2 : 3, sb = far ? tb - 1 : tb, s = S(sh[0], sh[1]), el = S(e[0], e[1]), fi = S(e[2], e[3]), sm = (far ? p.smF : p.smN) || 0;
      const ux = fi[0] - el[0], uy = fi[1] - el[1], ul = Math.hypot(ux, uy) || 1, a = Math.atan2(uy, ux), U = [ux / ul, uy / ul];
      // D: across the fist, the side where the fingers curl in and the thumb lies (down when he punches, toward his own face when his fists are up)
      let D = [-U[1], U[0]]; if (D[0] * -f * 0.6 + D[1] < 0) D = [-D[0], -D[1]];
      const wr = [fi[0] - U[0] * 5 * Z, fi[1] - U[1] * 5 * Z], sl = [s[0] + (el[0] - s[0]) * 0.56, s[1] + (el[1] - s[1]) * 0.56], fc = [fi[0] + U[0] * 1.2, fi[1] + U[1] * 1.2];
      const fk = k * 0.84, F = (A, B) => [fc[0] + U[0] * A * fk + D[0] * B * fk, fc[1] + U[1] * A * fk + D[1] * B * fk];      // a point on the fist, in fist units (a fist the size of a fist)
      grp([
        [cap, s[0], s[1], 6.2 * k, el[0], el[1], 5.0 * k, sk, b, lx, ly, !far, 0.9 * k, 0.52],      // the upper arm, a muscle in it
        [cap, el[0], el[1], 5.3 * k, wr[0], wr[1], 3.9 * k, sk, b, lx, ly, false, 1.15 * k, 0.24],      // the forearm: full below the elbow, narrow at the wrist
        [oval, fc[0] - U[0] * 2.6 * fk * sm, fc[1] - U[1] * 2.6 * fk * sm, 6.5 * fk * (1 + 0.55 * sm), 6 * fk * (1 - 0.12 * sm), a, sk, b, lx, ly, !far],      // the fist (stretched while it flies)
        [oval, s[0], s[1], (far ? 6.4 : 7.4) * k, (far ? 6.4 : 7.4) * k, 0, tp, sb, lx, ly, false],      // the sleeve over the shoulder
        [cap, s[0], s[1], 7 * k, sl[0], sl[1], 6.6 * k, tp, sb, lx, ly, false],
      ]);
      if (SIL) return fi;      // a shadow needs the shape only
      if (sm < 0.6) {      // a bare fist: four fingers rolled in, a knuckle catching the light on each, the thumb laid along them
        const fl2 = (A0, B0, A1, B1, s2) => { const q = F(A0, B0), r = F(A1, B1); ln(q[0] - 0.5, q[1] - 0.5, r[0] - 0.5, r[1] - 0.5, sk, s2, 1); };
        fl2(0.3, -5.2, 0.3, 3.4, b - 1);      // where the back of the hand ends and the fingers begin
        fl2(1.6, -2.6, 5.4, -2.6, b - 1); fl2(1.6, -0.2, 5.6, -0.2, b - 1); fl2(1.6, 2.2, 5.4, 2.2, b - 1);
        [-3.9, -1.4, 1].forEach((B) => { const q = F(4.2, B); px(Math.round(q[0] - 0.5), Math.round(q[1] - 0.5), sk, b + 2); });
        const th = F(1.4, 4.2); oval(0, th[0], th[1], 3.5 * fk, 1.8 * fk, a, sk, b, lx, ly, false); oval(1, th[0], th[1], 3.5 * fk, 1.8 * fk, a, sk, b + 1, lx, ly, false);
        const nl2 = F(3.8, 4.4); px(Math.round(nl2[0] - 0.5), Math.round(nl2[1] - 0.5), sk, b + 2);      // the thumbnail
      }
      // the sleeve: its hem, and a fold where it gathers under the arm
      const su = [el[0] - s[0], el[1] - s[1]], sul = Math.hypot(su[0], su[1]) || 1, SN = [-su[1] / sul, su[0] / sul];
      ln(sl[0] + SN[0] * 6.4 * k, sl[1] + SN[1] * 6.4 * k, sl[0] - SN[0] * 6.4 * k, sl[1] - SN[1] * 6.4 * k, tp, sb - 2, 1);
      if (!far) { const m0 = [s[0] + su[0] * 0.18 + SN[0] * 3 * k, s[1] + su[1] * 0.18 + SN[1] * 3 * k], m1 = [s[0] + su[0] * 0.46 + SN[0] * 1 * k, s[1] + su[1] * 0.46 + SN[1] * 1 * k]; crease(m0, m1, tp, sb); }
      return fi;
    };
    const leg = (hp0, kn, far, ax, lift, tg) => {
      const b = far ? 2 : 3, h = S(hp0[0], hp0[1]), kc = S(kn[0], kn[1]), an = S(kn[2], kn[3]);
      const toe = S(ax + 12 + kn[2] - tg[0], Math.max(3.4, 3.4 + lift * 0.35) + kn[3] - tg[1]);      // a raised heel leaves the toes on the floor
      const cu = [kc[0] + (an[0] - kc[0]) * 0.9, kc[1] + (an[1] - kc[1]) * 0.9];
      grp([
        [cap, h[0], h[1], 9.6 * k, kc[0], kc[1], 7.3 * k, lg, b, lx, ly, false, 0.6 * k, 0.3],
        [cap, kc[0], kc[1], 7.2 * k, cu[0], cu[1], 6.1 * k, lg, b, lx, ly, false, 0.45 * k, 0.32],
        [cap, an[0], an[1] + 1, 4.9 * Z, toe[0], toe[1], 3.9 * Z, sh0, far ? 2 : 3, lx, ly, false],
      ]);
      if (SIL) return;
      // the cloth: it bunches behind the knee and above it in front, piles up over the shoe, and a seam (jeans) or a pressed crease (his trousers) runs down it
      const u1 = [kc[0] - h[0], kc[1] - h[1]], l1 = Math.hypot(u1[0], u1[1]) || 1, u2 = [cu[0] - kc[0], cu[1] - kc[1]], l2 = Math.hypot(u2[0], u2[1]) || 1;
      const m = [an[0] - h[0], an[1] - h[1]]; let nr = [-m[1], m[0]]; if (nr[0] * (kc[0] - h[0]) + nr[1] * (kc[1] - h[1]) < 0) nr = [-nr[0], -nr[1]];
      const nl = Math.hypot(nr[0], nr[1]) || 1; nr = [nr[0] / nl, nr[1] / nl];      // toward the front of the knee
      const bend = 1 - Math.abs((u1[0] * u2[0] + u1[1] * u2[1]) / (l1 * l2));      // 0 straight, more as the knee bends
      const P1 = (t, o2) => [h[0] + u1[0] * t + nr[0] * o2 * k, h[1] + u1[1] * t + nr[1] * o2 * k], P2 = (t, o2) => [kc[0] + u2[0] * t + nr[0] * o2 * k, kc[1] + u2[1] * t + nr[1] * o2 * k];
      ln(cu[0] - u2[1] / l2 * 6 * k, cu[1] + u2[0] / l2 * 6 * k, cu[0] + u2[1] / l2 * 6 * k, cu[1] - u2[0] / l2 * 6 * k, lg, b - 2, 1);      // the turn-up
      if (bend > 0.04) {
        crease(P1(0.86, -6.5), P1(0.98, -2.5), lg, b); crease(P2(0.06, -6.2), P2(0.2, -3), lg, b);      // behind the knee
        if (!far) { crease(P1(0.62, 6.2), P1(0.78, 3.4), lg, b); if (bend > 0.12) crease(P1(0.72, 6.6), P1(0.88, 4.6), lg, b); }      // in front above it
      }
      crease(P2(0.7, -5.4), P2(0.76, 3.6), lg, b); if (!far) crease(P2(0.8, 4.8), P2(0.84, -1.2), lg, b);      // piled over the shoe
      if (!far) {
        if (lk.legs === 'jeans') { const a0 = P1(0.1, -1.2), a1 = P1(1, -1.6), a2 = P2(0.7, -1.4); ln(a0[0], a0[1], a1[0], a1[1], lg, b + 1, 1); ln(a1[0], a1[1], a2[0], a2[1], lg, b + 1, 1); }      // the side seam
        else { const a0 = P1(0.2, 5.6), a1 = P1(0.92, 4.8), a2 = P2(0.12, 4.6), a3 = P2(0.7, 4.2); ln(a0[0], a0[1], a1[0], a1[1], lg, b + 1, 1); ln(a2[0], a2[1], a3[0], a3[1], lg, b + 1, 1); }      // the pressed crease
      }
      ln(an[0] - f * 5, an[1] + 4.9 * Z - 0.5, toe[0] + f * 3, toe[1] + 3.9 * Z - 1.5, sh0, 5, 1);      // a pale sole
      // the shoe: laces on his sneakers, a shine on the toe of the other man's town shoes
      if (Math.abs(p.rot) < 0.3) {
        const sv = [toe[0] - an[0], toe[1] - an[1]];
        if (lk.legs === 'jeans') [0.18, 0.4].forEach((t) => { const x = Math.round(an[0] + sv[0] * t), y = Math.round(an[1] + sv[1] * t - 3.5 * Z); px(x, y, RI.white, far ? 2 : 4); px(x + f, y, RI.white, far ? 2 : 4); });
        else { const x = Math.round(an[0] + sv[0] * 0.8), y = Math.round(an[1] + sv[1] * 0.8 - 2.2 * Z); px(x, y, sh0, far ? 3 : 4); px(x + f, y, sh0, far ? 3 : 4); }
      }
    };

    // a streak behind a fist moving fast: through where it was one, two, three frames ago
    const streak = (tr, e, big) => { if (!tr || SIL) return; let a = S(e[2], e[3]); tr.forEach((q, i) => { const b = S(q[0], q[1]), w = (big ? 4 : 2) - i; if (w > 0 && Math.hypot(b[0] - a[0], b[1] - a[1]) > 2) ln(a[0], a[1], b[0], b[1], RI.white, Math.max(2, 5 - i), w); a = b; }); };
    // far side first, near side last
    streak(p.trF, eF, false);
    const fistF = arm(sF, eF, true);
    leg(hipF, kF, true, p.fa, p.fl, ankF);
    {
      const Cc = S(chest[0], chest[1]), Sh = S(...at(neck, -7, 0)), Pc = S(...at(chest, -2, 5)), Nk = S(...at(neck, -3, 0)), Hd = S(headC[0] - hu[0] * 5, headC[1] - hu[1] * 5), a = ang(hip, neck);
      const Tk = S(...at(hip, 0, 0)), belly = lk.belly ? 4 : 0;
      const list = [
        [oval, Tk[0], Tk[1], 9.4 * k, 11.4 * k, a, lg, 3, lx, ly, false],
        [cap, Nk[0], Nk[1], 5.4 * k, Hd[0], Hd[1], 5 * k, sk, 3, lx, ly, false],
        [cap, S(...at(hip, 7, 0))[0], S(...at(hip, 7, 0))[1], 10.6 * k, Cc[0], Cc[1], 13.3 * k, tp, tb, lx, ly, false],
        [oval, Sh[0], Sh[1], 7.6 * k, 11.2 * k, a, tp, tb, lx, ly, true],
        [oval, Pc[0], Pc[1], 8.6 * k, 7.6 * k, a, tp, tb, lx, ly, false],
      ];
      if (lk.belly) { const B = S(...at(hip, 14, 4)), j = p.jig || 0; list.push([oval, B[0], B[1], 10.5 * Z * (1 + j), 10.5 * Z * (1 - j), a, tp, tb, lx, ly, true]); }
      grp(list);
      const Q = (d1, d2) => S(...at(hip, d1, d2 * kk)), N = (d1, d2) => S(...at(neck, d1, d2 * kk));
      if (!SIL) {      // the details (a shadow needs the shape only)
      // the trousers at the hip: a pocket (his jeans have one behind)
      if (lk.legs === 'jeans') { const p0 = Q(3, -10.2), p1 = Q(-3.6, -9.6), p2 = Q(-4.2, -4.6); ln(p0[0], p0[1], p1[0], p1[1], lg, 1, 1); ln(p1[0], p1[1], p2[0], p2[1], lg, 1, 1); const f0 = Q(4.5, 6.5), f1 = Q(-1.5, 9.8); ln(f0[0], f0[1], f1[0], f1[1], lg, 1, 1); }
      // the shirt: it gathers over the belt, folds run from the armpit, and when he turns his shoulders it pulls across him
      crease(Q(8.6, -7.6), Q(10.2, -2.6), tp, tb); crease(Q(9, 2.4 + belly), Q(11, 7.4 + belly), tp, tb);
      const ap = at(neck, -15, -1 + p.tw * 4); [[20, 6], [27, 9]].forEach(([d1, d2]) => { const tg = at(hip, d1, d2 * kk), q = S(ap[0] + (tg[0] - ap[0]) * 0.15, ap[1] + (tg[1] - ap[1]) * 0.15), r = S(ap[0] + (tg[0] - ap[0]) * 0.55, ap[1] + (tg[1] - ap[1]) * 0.55); crease(q, r, tp, tb); });
      if (p.tw > 0.25) { const n = p.tw > 0.7 ? 2 : 1; for (let i = 0; i < n; i++) crease(N(-11 - i * 6, 5), Q(17 - i * 5, -7.5), tp, tb); }
      else if (p.tw < -0.25) crease(N(-11, -6), Q(16, 7.5), tp, tb);
      if (p.lean > 0.3) crease(Q(11, -10), Q(15.5, -9.6), tp, tb);      // bent forward, it gathers at the back
      if (lk.belly) { const q = Q(6.6, 3), r = Q(7, 13); ln(q[0], q[1], r[0], r[1], tp, tb - 2, 1); }      // the belly hangs over the belt
      // the hem of the shirt over a dark belt, with a buckle in front
      const w0 = Q(5.5, -10.6), w1 = Q(5.5, 10.8 + belly); ln(w0[0], w0[1], w1[0], w1[1], RI.ink, 1, 2);
      if (!lk.belly) { const bk = Q(5.5, 8.8); for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) px(Math.round(bk[0]) + xx, Math.round(bk[1]) + yy, RI.white, xx === 0 && yy === 0 ? 1 : 3); }
      // the collar: a round neck on your T-shirt; on his polo shirt a collar, a placket and two buttons
      if (!lk.belly) { const n0 = N(-1.5, -5.4), n1 = N(-4.5, 6); ln(n0[0], n0[1], n1[0], n1[1], tp, tb - 2, 2); const n2 = N(-3, -4.8), n3 = N(-5.6, 5.4); ln(n2[0], n2[1], n3[0], n3[1], tp, tb + 1, 1); }
      else {
        const c0 = N(-0.5, -6), c1 = N(-4.5, 4.5), c2 = N(-8, 7.5), c3 = N(-2.5, 7); ln(c0[0], c0[1], c1[0], c1[1], tp, tb - 2, 2); ln(c1[0], c1[1], c2[0], c2[1], tp, tb - 2, 1); ln(c2[0], c2[1], c3[0], c3[1], tp, tb + 1, 1);
        const p0 = N(-6, 5.8), p1 = N(-15, 7.8); ln(p0[0], p0[1], p1[0], p1[1], tp, tb - 1, 1); [-9, -13].forEach((d) => { const q = N(d, 7.2); px(Math.round(q[0]), Math.round(q[1]), RI.cream, 4); });
      }
      }
    }
    // head
    const hl = lk.hk, hk = lk.hk * Z, hp = (a, b) => S(headC[0] + hf[0] * a * hl + hu[0] * b * hl, headC[1] + hf[1] * a * hl + hu[1] * b * hl);
    const hang = ang(headC, [headC[0] + hf[0], headC[1] + hf[1]]);
    const cast = Math.abs(p.rot) < 0.5 && !SIL, cx2 = -f * 2 * Z / 1.3, cy2 = 4.5 * Z / 1.3;      // the lamp is above and in front: shadows fall down and back
    if (cast) { SIL = 3; SID++; const a = hp(3.2, -6), b = hp(-1, 1); oval(1, a[0] + cx2, a[1] + cy2, 6.6 * hk, 5.6 * hk, hang, sk, 3, lx, ly, false); oval(1, b[0] + cx2, b[1] + cy2, 9.6 * hk, 10.6 * hk, hang, sk, 3, lx, ly, false); SIL = 0; }
    {
      const sc0 = hp(-1, 1), jw = hp(3.2, -6), hr = p.hair || 0, list = [[oval, sc0[0], sc0[1], 9.6 * hk, 10.6 * hk, hang, sk, 3, lx, ly, lk.bald], [oval, jw[0], jw[1], 6.6 * hk, 5.6 * hk, hang, sk, 3, lx, ly, false]];
      if (!lk.bald) { const h0 = hp(-3.2 + hr * 0.5, 6 - hr * 0.1), h1 = hp(2.8 + hr, 9.6 - hr * 0.35); list.push([oval, h0[0], h0[1], 8.9 * hk, 6.4 * hk, hang, RI[lk.hair], 2, lx, ly, false], [oval, h1[0], h1[1], 5.6 * hk, 2.8 * hk, hang, RI[lk.hair], 2, lx, ly, false]); }
      grp(list);
      if (!SIL) {      // the face and the details (a shadow needs the shape only)
      const dot = (a, b, ri, s) => { const q = hp(a, b); px(Math.floor(q[0]), Math.floor(q[1]), ri, s); };
      const bar = (a0, b0, a1, b1, ri, s, th) => { const q = hp(a0, b0), r = hp(a1, b1); ln(q[0] - 0.5, q[1] - 0.5, r[0] - 0.5, r[1] - 0.5, ri, s, th); };
      if (!lk.bald) {      // the hair in locks: a shine on top where the lamp catches it, dark partings between
        const H = RI[lk.hair]; bar(-7 + hr * 0.4, 9.2, -1.4 + hr * 0.7, 11.6, H, 4, 1); bar(-1 + hr * 0.8, 11.4, 3.6 + hr, 10.2, H, 4, 1); bar(-5 + hr * 0.4, 10.2, -2.4 + hr * 0.6, 11, H, 5, 1);
        bar(-9.4 + hr * 0.3, 5.6, -5.6 + hr * 0.5, 8.8, H, 0, 1); bar(-4.2 + hr * 0.6, 6.4, -0.6 + hr * 0.8, 8.6, H, 1, 1); bar(1.6 + hr * 0.9, 7.8, 5.4 + hr, 8.2, H, 1, 1);
      } else { bar(-4.6, 9.6, -1.2, 10.6, sk, 5, 1); bar(-8.6, -4.6, -6.4, -6.6, sk, 2, 1); bar(-9.4, -6.8, -7.4, -8.6, sk, 2, 1); }      // the shine on his scalp; folds in the back of his neck
      // nose, ear
      { const n = hp(10.3, -1.4); oval(0, n[0], n[1], 1.5 * Z, 1.9 * Z, hang, sk, 3, lx, ly, false); oval(1, n[0], n[1], 1.5 * Z, 1.9 * Z, hang, sk, 4, lx, ly, false); const s0 = hp(8, -0.8); oval(1, s0[0], s0[1], 2.4 * Z, 2.6 * Z, hang, sk, 3, lx, ly, false); dot(9.4, -3, sk, 1); bar(8.4, -3.8, 10.2, -3.8, sk, 2, 1); }
      { const e = hp(-2.6, -0.8); oval(1, e[0], e[1], 2 * Z, 3 * Z, hang, sk, 2, lx, ly, false); bar(-2.6, 0.4, -2.4, -1.6, sk, 1, 1); dot(-1.8, 1.2, sk, 4); }
      if (lk.bald) bar(-9.6, -3.6, -6.6, -7.6, sk, 2, 1); else bar(-6.4, 1.5, -5.4, -2.6, RI[lk.hair], 2, 2);
      dot(5.4, -1.6, sk, 5);      // the cheekbone in the light
      // what the fight has done to him: sweat first, then a bruise on the cheek, then a swollen eye
      const hpv = o.hp == null ? 100 : o.hp, fc = p.face || '', ink = RI.ink, bw = lk.bald ? RI.ginger : RI.hair, swollen = hpv <= 30;
      if (hpv <= 55) { const b0 = hp(4.6, -3.6); oval(1, b0[0], b0[1], 1.9 * Z, 1.3 * Z, hang, RI.bruise, swollen ? 3 : 4, lx, ly, false); }      // low on the cheek, apart from the eye
      if (swollen) { const s0 = hp(6.1, 2.1); oval(1, s0[0], s0[1], 2.5 * Z, 1.5 * Z, hang, RI.bruise, 4, lx, ly, false); }      // a puffy lid over a slit of an eye
      if (hpv <= 75) { if (lk.bald) { dot(1.5, 9.6, RI.sweat, 5); dot(5.5, 7.8, RI.sweat, 5); } else dot(7.4, 5.2, RI.sweat, 5); dot(4.4, -3.6, RI.sweat, hpv <= 45 ? 5 : 4); }
      // eye and brow: the face says what is happening to him; the brow throws a little shadow over the eye
      if (!swollen && fc !== 'out') bar(4.4, 2.5, 7.8, 2.4, sk, 2, 1);
      if (fc === 'out') { bar(4.6, 0.6, 7.6, 1.1, ink, 0, 1); bar(4.8, 1.8, 7.2, 2.2, sk, 1, 1); }      // out cold: eyes shut, the lids heavy
      else if (fc === 'hurt') { bar(4.8, 2.6, 7.4, 1.2, ink, 0, 1); bar(7.4, 1.2, 4.8, -0.2, ink, 0, 1); }      // squeezed shut
      else if (fc === 'happy') { bar(4.6, 0.6, 6.0, 2.2, ink, 0, 1); bar(6.0, 2.2, 7.4, 0.6, ink, 0, 1); }
      else if (p.eye > 0.5 || fc === 'daze' || fc === 'tired' || swollen) bar(4.6, swollen ? 0.6 : 0.8, 7.8, swollen ? 0.6 : 0.4, ink, 1, 1);
      else if (fc === 'shock') { bar(4.8, 1.8, 6.6, 1.8, RI.white, 5, 2); dot(7.2, 1.4, ink, 0); }      // wide open
      else { bar(5, 1.2, 6.4, 1.2, RI.white, 5, 1); dot(7.2, 1.2, ink, 0); dot(4, 1.2, sk, 2); }
      const bs = lk.bald ? 2 : 1;
      if (fc === 'angry' || fc === 'effort') bar(3.6, 3.6, 8.6, 1.6, bw, bs, 2);
      else if (fc === 'shock') bar(3.6, 4.8, 8.4, 4.2, bw, bs, bs);
      else if (fc === 'hurt' || fc === 'daze' || fc === 'tired') bar(3.6, 3.1, 8.4, 3.8, bw, bs, bs);
      else bar(3.6, 3.7, 8.4, 2.5, bw, bs, bs);
      if (lk.bald && (fc === 'angry' || fc === 'effort' || fc === 'hurt')) { bar(2, 6.4, 6.6, 6, sk, 2, 1); bar(2.6, 7.8, 6, 7.5, sk, 2, 1); }      // his forehead creases
      // mouth
      if (fc === 'angry' || fc === 'effort') { bar(5.8, -4.9, 8.8, -4.9, ink, 0, 1); bar(5.8, -6.0, 8.8, -6.0, RI.white, 5, 2); bar(5.8, -7.1, 8.8, -7.1, ink, 0, 1); }      // teeth clenched
      else if (fc === 'happy') { const m = hp(7.0, -6.2); oval(1, m[0], m[1], 2.9 * Z, 2.4 * Z, hang, RI.red, 0, lx, ly, false); bar(5.6, -4.8, 8.6, -4.8, RI.white, 5, 1); }      // laughing
      else if (fc === 'shock') { const m = hp(7.6, -6.2); oval(1, m[0], m[1], 1.3 * Z, 1.5 * Z, hang, RI.red, 0, lx, ly, false); }
      else if (p.mouth > 0.5 || fc === 'hurt' || fc === 'daze' || fc === 'out' || (fc === 'tired' && p.pant)) { const m = hp(7.2, -6.4); oval(1, m[0], m[1], 2.4 * Z, 1.9 * Z, hang, RI.red, 0, lx, ly, false); bar(6.8, -5.4, 8.2, -5.4, RI.white, 5, 1); }
      else { bar(6, -6, 8.6, -5.8, sk, 1, 1); bar(6.4, -7.2, 8.2, -7.1, sk, 4, 1); }      // closed: the line of the lips, the lower lip in the light
      if (lk.bald) { const m0 = hp(8, -3.8); oval(1, m0[0], m0[1], 3.4 * Z, 1.5 * Z, hang, RI.ginger, 3, lx, ly, false); bar(6.4, -4.6, 10, -4.4, RI.ginger, 1, 1); const j0 = hp(1.5, -9.4), j1 = hp(6.6, -10.4); ln(j0[0], j0[1], j1[0], j1[1], sk, 2, 1); }
      else { const j0 = hp(0.5, -8.8), j1 = hp(5.6, -10.2); ln(j0[0], j0[1], j1[0], j1[1], sk, 2, 1); }      // the line of the jaw
      }
    }
    leg(hipN, kN, false, p.na, p.nl, ankN);
    streak(p.trN, eN, p.trN && p.trN.length > 3);
    if (cast) { const X0 = o.X, Y0 = o.Y; o.X += cx2; o.Y += cy2; SIL = 3; SID++; arm(sN, eN, false); SIL = 0; o.X = X0; o.Y = Y0; }      // the near arm's shadow on his chest
    const fistN = arm(sN, eN, false);
    FID = 0;
    return { head: S(headC[0], headC[1]), face: hp(9, -1), top: hp(0, 12), fistN, fistF, aN: S(ankN[0], ankN[1]), aF: S(ankF[0], ankF[1]), hip: S(hip[0], hip[1]), rot: p.rot };
  }

  // ---------- the place: plain. A wall, a floor, nothing else (Thomas, 7 Dec 2026: "no boxing ring or outfit, plain") ----------
  function to32(b, dark) {
    const o = new Uint32Array(b.W * b.H);
    for (let i = 0; i < o.length; i++) if (b.R[i] >= 0) o[i] = COL32[b.R[i] * 6 + clamp(b.S[i] - (dark && b.ID[i] === 9 ? 1 : 0), 0, 5)];
    return o;
  }
  function build(VH, ctx) {
    const oy = Math.round((VH - 640) * 0.5), b = Buf(W, VH), fy = oy + FLOOR - 26;
    b.rect(0, 0, W, fy, 'slate', 3);
    b.rect(0, fy, W, VH - fy, 'slate', 1, 9); b.rect(0, fy, W, 1, 'slate', 2); b.rect(0, fy - 2, W, 2, 'slate', 4);
    const img = ctx.createImageData(W, VH);
    const fl = Buf(W, VH); fl.rect(0, 0, W, fy, 'slate', 5); fl.rect(0, fy, W, VH - fy, 'slate', 2); fl.rect(0, fy - 2, W, 2, 'white', 5);      // the wall in the instant of a hard blow
    return { VH, oy, fy, bg32: to32(b), flash32: to32(fl), img, f32: new Uint32Array(img.data.buffer), stamp: new Uint32Array(W * VH), fig: new Uint32Array(W * VH), rs: null };
  }

  // ---------- sparks and sweat ----------
  function burst(q, T) {
    const [x, y] = q.pos, a = q.a, u = a / q.life, s = q.seed, big = q.big, d = q.side;
    if (q.type === 'hit' || q.type === 'ko') {
      const n = big ? 6 : 0, R0 = (big ? 8 : 5) + u * (big ? 30 : 18), len = (big ? 10 : 6) * (1 - u);
      // the blow itself: a four-pointed star for an instant, and for a hard one a ring that runs outward
      if (a < 0.09) {
        const L = (big ? 14 : 8) * (0.6 + a / 0.09 * 0.4), r = big ? 4 : 3;
        for (let i = -L; i <= L; i++) { const w = Math.round((1 - Math.abs(i) / L) * (big ? 4 : 3)); for (let q = -w; q <= w; q++) { px(Math.round(x + i), Math.round(y + q), RI.white, 5); px(Math.round(x + q), Math.round(y + i * 0.8), RI.white, 5); } }
        for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) px(Math.round(x + xx), Math.round(y + yy), RI.white, 5);
      }
      for (let i = 0; i < n; i++) {
        const an = (i + hash(i, s) * 0.7) / n * TAU, c = Math.cos(an), sn = Math.sin(an), r1 = R0 * (0.7 + hash(i, s + 3) * 0.5);
        ln(x + c * r1, y + sn * r1, x + c * (r1 + len), y + sn * (r1 + len), u < 0.35 ? RI.white : RI.gold, u < 0.35 ? 5 : u < 0.7 ? 4 : 3, big && u < 0.5 ? 2 : 1);
      }
      // sweat flies off the head, away from the fist
      for (let i = 0; i < (big ? 20 : 9); i++) {
        const vx = d * (50 + hash(i, s + 9) * 150), vy = -(30 + hash(i, s + 11) * 150), sx = x + d * 6 + vx * a, sy = y - 4 + vy * a + 420 * a * a;
        px(Math.round(sx), Math.round(sy), RI.sweat, 5); px(Math.round(sx - d), Math.round(sy - 1), RI.sweat, 4); if (big && i % 2) { px(Math.round(sx + 1), Math.round(sy), RI.sweat, 5); px(Math.round(sx), Math.round(sy + 1), RI.sweat, 4); }
      }
    } else if (q.type === 'guard') {
      const R0 = 4 + u * 12;
      for (let i = 0; i < 5; i++) { const an = -1.9 + i * 0.95 + hash(i, s) * 0.3 + (d > 0 ? 0 : Math.PI), c = Math.cos(an) * -d, sn = Math.sin(an); ln(x + c * R0, y + sn * R0, x + c * (R0 + 5 * (1 - u)), y + sn * (R0 + 5 * (1 - u)), RI.cream, u < 0.5 ? 5 : 3, 1); }
      if (a < 0.05) for (let yy = -3; yy <= 3; yy++) for (let xx = -3; xx <= 3; xx++) if (Math.abs(xx) + Math.abs(yy) <= 3) px(Math.round(x + xx), Math.round(y + yy), RI.cream, 5);
    } else if (q.type === 'crack') {
      const R0 = 6 + u * 34;
      if (a < 0.08) for (let yy = -9; yy <= 9; yy++) for (let xx = -9; xx <= 9; xx++) if (Math.abs(xx) + Math.abs(yy) <= 9) px(Math.round(x + xx), Math.round(y + yy), RI.gold, 5);
      for (let i = 0; i < 9; i++) { const an = (i + hash(i, s) * 0.6) / 9 * TAU, c = Math.cos(an), sn = Math.sin(an), r1 = R0 * (0.7 + hash(i, s + 2) * 0.5), kx = -sn * 3, ky = c * 3; ln(x + c * r1, y + sn * r1, x + c * (r1 + 5) + kx, y + sn * (r1 + 5) + ky, RI.gold, u < 0.4 ? 5 : 4, 2); ln(x + c * (r1 + 5) + kx, y + sn * (r1 + 5) + ky, x + c * (r1 + 11 * (1 - u)), y + sn * (r1 + 11 * (1 - u)), RI.fire, u < 0.4 ? 4 : 3, 1); }
    }
  }
  function star(x, y, ri, s) { x = Math.round(x); y = Math.round(y); px(x, y, ri, s); px(x - 1, y, ri, s - 1); px(x + 1, y, ri, s - 1); px(x, y - 1, ri, s - 1); px(x, y + 1, ri, s - 1); }
  function shadow(x, y, rx, ry, floor) {
    for (let yy = Math.round(y - ry); yy <= Math.round(y + ry); yy++) for (let xx = Math.round(x - rx); xx <= Math.round(x + rx); xx++) {
      if (xx < 0 || xx >= W || yy < 0 || yy >= FH) continue; const ex = (xx + 0.5 - x) / rx, ey = (yy + 0.5 - y) / ry; if (ex * ex + ey * ey > 1) continue;
      const i = yy * W + xx; if (STAMP[i] === SID || (floor && FIG[i] > FIG0)) continue; STAMP[i] = SID; F32[i] = darker(F32[i]);
    }
  }

  // ---------- one frame ----------
  // Everything below that makes the fight more fun to watch is picture only: it reads the fight and never changes it.
  let C = null;
  function puff(rs, x, y, n, dir, big) { for (let i = 0; i < n; i++) rs.dust.push({ x: x + (hash(i, rs.clock * 31) - 0.5) * 10, y, vx: dir * (10 + hash(i, rs.clock * 17) * 34) + (hash(i, rs.clock * 7) - 0.5) * 30, vy: -(6 + hash(i, rs.clock * 5) * 22), r: (big ? 3.4 : 2.2) + hash(i, rs.clock * 3) * 2, a: 0, life: 0.3 + hash(i, rs.clock) * 0.25 }); }
  function disc(x, y, r, col) { const r2 = r * r; for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) { if (xx < 0 || yy < 0 || xx >= W || yy >= FH || yy >= CLIP) continue; const ex = xx + 0.5 - x, ey = yy + 0.5 - y; if (ex * ex + ey * ey <= r2) F32[yy * W + xx] = col; } }
  function span(row, cx, w, c) { const a = Math.max(0, Math.round(cx - w)), b = Math.min(W, Math.round(cx + w)); if (b > a) F32.fill(c, row + a, row + b); }
  // The room stays plain, lit by one lamp hanging over the middle of the floor (L, see lamp()): a cone of light under the lamp, rings of light
  // on the wall behind it and on the floor under it, the far corners dark. The rings close in as the fight nears its end and while he winds up;
  // after the knockout they turn warm (you won) or go down (you lost).
  function room(C, L, kt, ramp, dim, clock) {
    const R = RI[ramp], col = (s) => COL32[R * 6 + clamp(s - dim, 0, 5)], fy = C.fy, cy = C.oy + FLOOR - 96, cx = L.wx;
    const ring = [[300, 262], [230, 186], [184, 148], [140, 112]].map(([a, b]) => [a * kt, b * kt]);      // levels 1 to 4 on the wall; outside them 0
    const lv = [0, 1, 2, 3, 4, 5].map(col), y0 = L.y + 8, half0 = 11, half1 = 104 * kt;
    const BR = ramp === 'slate' ? RI.beam : R, wv = [0, 1, 2, 3, 4, 5].map((s) => COL32[BR * 6 + clamp(s - dim, 0, 5)]);      // the bulb's own light is warm against the cool room
    for (let y = 0; y < fy; y++) {
      const row = y * W, dy = y + 0.5 - cy, up = y >= fy - 2 ? 1 : 0;      // the bottom two rows: the skirting catches the light
      const wd = ring.map(([a, b]) => (dy * dy < b * b ? a * Math.sqrt(1 - dy * dy / (b * b)) : -1));
      F32.fill(lv[up], row, row + W);
      for (let i = 0; i < 4; i++) if (wd[i] > 0) span(row, cx, wd[i], lv[i + 1 + up]);
      if (y >= y0) {      // the cone: the air under the lamp lit one step, up to the brightest ring's step
        const t = (y - y0) / Math.max(1, fy - y0), cc = L.x + (cx - L.x) * t, hw = half0 + (half1 - half0) * t, cl = Math.max(0, Math.round(cc - hw)), cr = Math.min(W, Math.round(cc + hw));
        const seg = (w, c) => { const a = Math.max(cl, w < 0 ? 0 : Math.round(cx - w)), b = Math.min(cr, w < 0 ? W : Math.round(cx + w)); if (b > a) F32.fill(c, row + a, row + b); };
        seg(-1, wv[Math.min(4, 1 + up)]); for (let i = 0; i < 4; i++) if (wd[i] > 0) seg(wd[i], wv[Math.min(4, i + 2 + up)]);
      }
    }
    F32.fill(lv[1], fy * W, (fy + 1) * W);
    const fc = C.oy + FLOOR + 4, fl = [[205, 38], [158, 30], [92, 15]].map(([a, b]) => [a * kt, b]);      // the floor: levels 1 to 3 under the lamp, 0 outside
    for (let y = fy + 1; y < C.VH; y++) {
      const row = y * W, dy = y + 0.5 - fc; F32.fill(lv[0], row, row + W);
      for (let i = 0; i < 3; i++) { const [a, b] = fl[i]; if (dy * dy < b * b) span(row, L.fx, a * Math.sqrt(1 - dy * dy / (b * b)), wv[i + 1]); }
    }
    // dust hanging in the air: it shows in the cone of light only
    if (clock !== undefined) for (let i = 0; i < 22; i++) {
      const x = ((hash(i, 3) * 400 + clock * (3 + hash(i, 5) * 5) + Math.sin(clock * 0.7 + i) * 6) % 400 + 400) % 400 - 20, y = ((hash(i, 7) * 380 - clock * (2 + hash(i, 9) * 4)) % 380 + 380) % 380 + L.y + 10;
      if (y >= fy - 4 || x < 0 || x >= W - 1) continue; const t = (y - y0) / Math.max(1, fy - y0), cc = L.x + (cx - L.x) * t, hw = half0 + (half1 - half0) * t;
      if (Math.abs(x - cc) < hw) { const k = Math.round(y) * W + Math.round(x); F32[k] = wv[5]; if (hash(i, 11) > 0.6) F32[k + 1] = wv[5]; }
    }
  }
  // the lamp: it hangs over the middle of the floor (x0: the middle of the floor on screen), high above the men, and swings by sway after a hard blow.
  // wx, fx: where its light lands on the wall and on the floor.
  function lamp(x0, Y, sway, off) { const y = Math.round(Math.max(60, Y - 204 * Z)); return { px: x0, x: x0 + sway * 0.55, y, wx: x0 + sway, fx: x0 + sway * 0.6, tilt: -Math.atan2(sway * 0.55, Math.max(40, y)), off: !!off }; }
  function lampDraw(L) {
    const c = Math.cos(L.tilt), s = Math.sin(L.tilt), Q = (dx, dy) => [L.x + dx * c - dy * s, L.y + dx * s + dy * c];
    { const q = Q(0, -12); ln(L.px, -1, q[0], q[1], RI.ink, 1, 1); }      // the cord
    // a metal shade: dark outside, its rim lit by the bulb; a bright bulb under it
    const pts = [Q(-4, -11), Q(4, -11), Q(15, 4), Q(-15, 4)], inside = (x, y) => { for (let i = 0; i < 4; i++) { const a = pts[i], b = pts[(i + 1) % 4]; if ((b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false; } return true; };
    for (let y = Math.floor(L.y - 14); y <= Math.ceil(L.y + 6); y++) for (let x = Math.floor(L.x - 18); x <= Math.ceil(L.x + 18); x++) {
      const X = x + 0.5, Yp = y + 0.5; if (!inside(X, Yp)) { if (inside(X + 1, Yp) || inside(X - 1, Yp) || inside(X, Yp + 1) || inside(X, Yp - 1)) px(x, y, RI.ink, 0); continue; }
      const u = (X - L.x) * c + (Yp - L.y) * s, v = -(X - L.x) * s + (Yp - L.y) * c;      // in the shade's own frame
      px(x, y, RI.char, v > 2.6 ? 1 : u < -3 - (v + 11) * 0.5 ? 4 : u < 2 ? 3 : 2);
    }
    { const a = Q(-14, 4), b = Q(14, 4); ln(a[0], a[1], b[0], b[1], RI.gold, 4, 1); }      // the rim, lit from inside
    { const q = Q(0, -13); for (let yy = -1; yy <= 1; yy++) for (let xx = -1; xx <= 1; xx++) px(Math.round(q[0]) + xx, Math.round(q[1]) + yy, RI.char, 1); }      // the socket
    const b0 = Q(0, 7); for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) { const d = (x * x) / 23 + (y * y) / 13; if (d <= 1) px(Math.round(b0[0]) + x, Math.round(b0[1]) + y, d > 0.55 ? RI.gold : RI.cream, L.off ? 2 : 5); }
  }
  // where a spark sits: on the guard where the fist met it (the striking fist nearest the blocker's head, at its front),
  // between face and fist for a broken guard, or on the face. (Until version 11 the guard's spark sat halfway between the
  // blocker's fist and the striker's own face: once the view came close, in the air or on the striker's cheek.)
  function place(q, mr, hr) {
    if (q.pos) return; const v = q.side < 0 ? mr : hr, w = q.side < 0 ? hr : mr;      // v: the man struck, w: the man who struck
    if (q.type === 'guard') { const d = (a) => Math.hypot(a[0] - v.head[0], a[1] - v.head[1]), fi = d(w.fistN) < d(w.fistF) ? w.fistN : w.fistF; q.pos = [fi[0] + q.side * 5 * Z, fi[1]]; }
    else q.pos = q.type === 'crack' ? [(v.face[0] + w.fistN[0]) / 2, (v.face[1] + w.fistN[1]) / 2 + 4] : [v.face[0], v.face[1]];
  }
  // The last moments are kept as poses and places, not as pictures, so the knockout can be drawn again from closer.
  function record(rs, s) { if (rs.tape.length > 600) return; rs.tape.push(s); if (!s.ko && rs.tape.length > 90) rs.tape.shift(); }
  function fxCopy(sc) { return sc.fx.map((q) => ({ type: q.type, side: q.side, a: q.a, life: q.life, big: q.big, seed: q.seed, pos: q.pos ? q.pos.slice() : null })); }
  function inkRays(pos, seed) { for (let i = 0; i < 24; i++) { const an = (i + hash(i, seed) * 0.8) / 24 * TAU, c = Math.cos(an), s = Math.sin(an), r0 = 30 + hash(i, seed + 4) * 40, len = 90 + hash(i, seed + 8) * 120; ln(pos[0] + c * r0, pos[1] + s * r0, pos[0] + c * (r0 + len), pos[1] + s * (r0 + len), RI.ink, 0, i % 3 ? 1 : 2); } }
  // the bulb lights the men: brightest within 105 units of it (heads, shoulders, raised fists), a step darker beyond 160 (shins, shoes)
  function lightMen(L, off) { LP = { x: L.x, y: L.y + 7 }; LR1 = (105 * Z) * (105 * Z); LR2 = (160 * Z) * (160 * Z); LDIM = off ? -1 : 0; }
  // The lamp throws the men's shadows on the wall behind them: each 1.3 times larger, lower and further out than the man, away from the lamp,
  // two steps dark. Worked out backward once the men are drawn: a pixel of the wall (not of a man) is in shadow when the line from the bulb
  // through it, brought back to the men (1/1.3 of the way), lands on a pixel of a man drawn this frame. The same shape as drawing both men
  // again 1.3 times larger, at a fraction of the cost. yEnd: the wall ends here (the floor has its own shadows).
  function wallShadows(L, yEnd) {
    if (BX1 < BX0) return;
    const k = 1.3, ik = 1 / k, lx = L.x, ly = L.y, pad = 6;
    const y0 = Math.max(0, Math.floor(ly + (BY0 - pad - ly) * k)), y1 = Math.min(FH - 1, yEnd - 1, Math.ceil(ly + (BY1 + pad - ly) * k));
    const src = (x) => Math.floor(lx + (x + 0.5 - lx) * ik);      // the pixel of the men's row that a pixel of the wall's row looks back to
    for (let y = y0; y <= y1; y++) {
      const sy = Math.floor(ly + (y + 0.5 - ly) * ik); if (sy < 0 || sy >= FH || RMAX[sy] < RMIN[sy]) continue;      // nothing of the men on that row
      const srow = sy * W, row = y * W, e = Math.min(W - 1, RMAX[sy] + pad);
      // each run of the men's pixels on that row throws one run of shadow on the wall's row
      for (let sx = Math.max(0, RMIN[sy] - pad); sx <= e; sx++) {
        if (FIG[srow + sx] <= FIG0) continue;
        let s1 = sx; while (s1 < e && FIG[srow + s1 + 1] > FIG0) s1++;
        let xa = Math.ceil(lx + (sx - lx) * k - 0.5), xb = Math.ceil(lx + (s1 + 1 - lx) * k - 0.5) - 1;
        while (src(xa - 1) >= sx) xa--; while (src(xa) < sx) xa++; while (src(xb + 1) <= s1) xb++; while (src(xb) > s1) xb--;      // exactly the wall pixels that look back into the run
        for (let x = Math.max(0, xa), xe = Math.min(W - 1, xb); x <= xe; x++) { const i = row + x; if (FIG[i] <= FIG0) F32[i] = darker(F32[i]); }
        sx = s1;
      }
    }
  }
  // and on the floor: a pool of shadow under each man, pushed a little away from the lamp; long when he lies down
  function floorShadows(pX, eX, Y, pp, ep, L) {
    const lying = (p) => Math.abs(Math.sin(p.rot)), zz = Z / 1.3, up = (p) => 1 - sat((p.air || 0) / 14) * 0.4;
    SID++; shadow(pX + (pX - L.fx) * 0.1 - lying(pp) * 80 * zz, Y + 6, (36 + lying(pp) * 60) * zz * up(pp), 6); shadow(eX + (eX - L.fx) * 0.1 + lying(ep) * 80 * zz, Y + 6, (40 + lying(ep) * 60) * zz * up(ep), 6);
  }
  // the replay: the stored moments drawn again, slower, closer, centred where the knockout happened, through to his landing on the floor
  function replayFrame(sc, ctx, rs) {
    const rp = rs.rp, seg = rp.seg, s = seg[Math.min(seg.length - 1, Math.floor(rp.u))], Y = s.Y, VH = C.VH;
    const ix = Math.min(seg.length - 1, Math.floor(rp.u)), wc = rp.Cc[ix];      // the replay's view for this frame (worked out when it starts)
    // as he goes over, the replay's camera eases back out to where the live one was, so the man lying on the floor fits in the picture
    const Lo = sc.state === 'won' ? s.ep : s.pp, w = ease((Math.abs(Lo.rot || 0) - 0.12) / 0.75), R0 = rp.Rs[ix], RZ = R0 + (s.Z - R0) * w, r = RZ / s.Z;
    Z = RZ;
    const pX = (180 + (s.P.pos - wc) * R0 + s.qP * r) * (1 - w) + s.pXl * w, eX = (180 + (s.E.pos - wc) * R0 + s.qE * r) * (1 - w) + s.eXl * w;
    const L = lamp((180 - wc * R0) * (1 - w) + s.lx0 * w, Y, s.sway, s.off);
    const me = { X: pX, Y, f: 1, pose: s.pp, look: LOOK[0], T: 0, hp: s.P.hp }, him = { X: eX, Y, f: -1, pose: s.ep, look: LOOK[1], T: 0, hp: s.E.hp };
    const at = (q) => { if (!q.pos) return null; const was = q.side < 0 ? s.pXl : s.eXl, now = q.side < 0 ? pX : eX; return Object.assign({}, q, { pos: [now + (q.pos[0] - was) * r, Y - (Y - q.pos[1]) * r] }); };
    if (s.imp) {
      F32.fill(COL32[RI.white * 6 + 4], 0, C.fy * W); F32.fill(COL32[RI.white * 6 + 2], C.fy * W, VH * W);
      SIL = 2; SILC = COL32[RI.ink * 6]; fighter(him); fighter(me); SIL = 0;
      const q = s.fx.find((e) => e.type === 'ko') || s.fx.find((e) => e.big && e.type === 'hit'), m = q && at(q);
      if (m) inkRays(m.pos, m.seed);
    } else {
      room(C, L, s.kt, s.ramp, s.dim + (s.off ? 1 : 0), s.clock);
      floorShadows(pX, eX, Y, s.pp, s.ep, L);
      lampDraw(L);
      const dr = (o, l) => { LIFT = l ? 1 : 0; const r = fighter(o); LIFT = 0; return r; };
      lightMen(L, s.off); clearMen(); let mr, hr;
      if (s.himFirst) { hr = dr(him, s.lE); mr = dr(me, s.lP); } else { mr = dr(me, s.lP); hr = dr(him, s.lE); }
      if (window.__ffTrack) window.__ffTrack.push({ replay: true, clock: rs.clock, Z: RZ, me: mr, him: hr, u: rp.u, ko: rp.ko, w });      // tests only (tools/dev/fightframe.py)
      LP = null; LDIM = 0;
      wallShadows(L, Y - 28);
      s.fx.forEach((q) => { const m = at(q); if (m) burst(m, 0); });
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0); ui(sc, ctx, C);
  }
  function frame(sc, ctx) {
    const VH = sc.H; if (!C || C.VH !== VH) C = build(VH, ctx);
    const man = () => ({ st: '', t: 0, c0: 0, from: null, pose: null, step: 0, feet: null, still: 0, landed: true, drip: 0.5 });
    // a new fight (PLAY AGAIN restarts the same scene, so its clock going back is the sign) gets a fresh memory: its own replay, view and feet
    if (!C.rs || C.rs.sc !== sc || sc.t < C.rs.T - 0.25) C.rs = { sc, pb: 0, T: sc.t, man: [man(), man()], z: 1.3, kick: 0, flash: 0, imp: 0, rays: [], dust: [], drops: [], clock: 0, last: performance.now(), thud: 0, countWas: 0, countAt: -9, kt: 1, ramp: 'slate', dim: 0, tape: [], rp: null, replayed: false, calls: [], cnt: { cuts: sc.cuts, broken: sc.broken, cutYou: sc.cutYou, breaks: sc.breaks }, eSt: sc.e.st, eSpent: sc.e.spent, pSpent: sc.p.spent, swayA: 0, swayP: 0, camD: 0, cx: (sc.p.pos + sc.e.pos) / 2, eb: 0 };
    const rs = C.rs, T = sc.t, oy = C.oy, P0 = sc.p, E0 = sc.e, dT = clamp(T - rs.T, 0, 0.05); rs.T = T;
    // the picture's own clock runs on while a hit holds the fight still
    const now = performance.now(), dR = window.Studio.fixed ? 1 / 60 : clamp((now - rs.last) / 1000, 0, 0.05); rs.last = now; rs.clock += dR;
    const snap = !!window.__ffSnap;      // staged pictures only: settle the light and the view at once
    F32 = C.f32; FH = VH; STAMP = C.stamp; FIG = C.fig; FIG0 = FIDS;
    // A punch thrown at an open man is on its way as he covers up: the rules let it land, so his hands stay where they were until it
    // is there (catchE: yours on him, catchP: his on you). Otherwise each man's guard is up exactly when the rules have it up.
    const caught = (f, o) => f.st === 'punch' && !f.done && !!f.saw && (o.st === 'guard' || o.st === 'swing'), catchE = caught(P0, E0), catchP = caught(E0, P0);
    const gk = snap ? 1 : Math.min(1, dT * 22);      // (a staged picture settles at once)
    rs.pb += ((P0.st === 'guard' && P0.block && !catchP ? 1 : 0) - rs.pb) * gk;
    rs.eb += ((E0.st === 'guard' && E0.block && !catchE ? 1 : 0) - rs.eb) * gk;
    const Y = oy + FLOOR, wallEnd = Y - 28;

    // a hard hit: the picture jumps in, the wall flashes and lines fly out from the blow.
    // The knockout and his big punch landing on you also get an impact frame (see below).
    sc.fx.forEach((q) => {
      if (q.met) return; q.met = true;
      if (q.big) {
        rs.kick = Math.max(rs.kick, q.type === 'ko' ? 0.2 : 0.11); rs.flick = q.type === 'ko' ? 0.42 : 0.26; rs.swayA = Math.min(26, rs.swayA + (q.type === 'ko' ? 14 : 9));
        if (q.type === 'ko' || (q.type === 'hit' && ((q.side < 0 && E0.st === 'swing') || (q.side > 0 && P0.st === 'swing')))) rs.imp = q.type === 'ko' ? 0.07 : 0.05;      // (a big punch landing, his or yours)
      } else if (q.type === 'hit') { rs.kick = Math.max(rs.kick, 0.035); rs.swayA = Math.min(26, rs.swayA + 3.5); }
      else if (q.type === 'guard') rs.swayA = Math.min(26, rs.swayA + 1.5);
    });
    rs.kick -= rs.kick * Math.min(1, dR * 8); rs.flick = Math.max(0, (rs.flick || 0) - dR);
    // The lamp swings with every blow, a hard one most: its light swings one way, the men's shadows the other, and their lit sides with it.
    // A hard blow also makes the bulb flicker: for two or three short moments the room and the men go a step darker.
    rs.swayA *= Math.exp(-dR * 0.6); rs.swayP += dR * 3.4; const sway = rs.swayA * Math.sin(rs.swayP), off = rs.flick > 0 && Math.floor(rs.flick * 28) % 3 === 0;
    // The view: close on the two men (ZC), pulling back only as far as it must to keep both in with room behind their backs;
    // it creeps closer while he winds up, and after a knockout it steps back so the man on the floor fits.
    const over = sc.state === 'won' || sc.state === 'lost', wf = E0.st === 'windup' ? E0 : P0.st === 'windup' ? P0 : null, wind = wf ? sat(wf.t / 0.8) : 0;      // a big punch drawn back (his or yours)
    // how far each man's head sticks out behind his feet in this frame's pose, plus room for the head itself: 12 units of head and 24 of air
    // (poseOf only reads, so asking it here as well as below is safe)
    const back = (f, n, blk) => { const p = rs.man[n].pose && !snap ? rs.man[n].pose : poseOf(f, sc, { block: blk, step: rs.man[n].step }); return Math.max(0, -(p.hx + Math.sin(p.lean) * 46 + Math.sin(p.lean + p.head) * 13)) + 36; };
    const gap = E0.pos - P0.pos, bL = Math.max(44, back(P0, 0, rs.pb)), bR = Math.max(44, back(E0, 1, rs.eb));
    const fit = 336 / (gap + 88), want = over ? 1.3 + (sc.endT < 1.5 ? 0.1 : 0.03) : Math.min(ZC, fit) + 0.08 * wind;
    rs.z += (want - rs.z) * (snap ? 1 : Math.min(1, dR * (over ? 3 : 6)));
    // never so close that a man thrown back is cut off: at most the view that holds both men and the room behind their backs.
    // That limit holds at once (on a blow that throws him back the view jumps out, part of the hit); after it the view eases in again.
    if (!over) { const cap = (W - 8) / (gap + bL + bR); if (rs.z + rs.kick > cap) rs.z = cap - rs.kick; }
    Z = rs.z + rs.kick;
    // the light closes in as the fight nears its end and while he winds up; after the knockout it turns warm, or goes down
    const end = over, won = sc.state === 'won';      // the light changes on the knockout itself, behind the impact frame
    const ktWant = end ? (won ? 1.1 : 0.72) : (0.74 + 0.26 * Math.min(P0.hp, E0.hp) / 100) * (1 - 0.2 * wind);
    rs.kt += (ktWant - rs.kt) * (snap ? 1 : Math.min(1, dR * 5));
    rs.ramp = end && won ? 'amber' : 'slate'; rs.dim = end && !won ? 1 : 0;
    const WC = (s) => COL32[RI[rs.ramp] * 6 + clamp(s - rs.dim, 0, 5)];
    // once the fallen man is down, the knockout plays again: slower, closer, between black bars
    if (over && !rs.replayed && sc.endT > 1.45) {
      rs.replayed = true; const k = rs.tape.findIndex((q) => q.ko);
      if (k >= 0) {
        const seg = rs.tape.slice(Math.max(0, k - 40), k + 100);
        // the replay's view, worked out once for every frame of it: as close as 2.4 while both men, heads and all, stay in the picture.
        // It pulls back ahead of time (looking 24 frames on) when a man reels or goes over (his head swings back with him, about
        // 140 units out at a quarter turn), eased so it never jumps, and centred between them within the room the frame leaves.
        const behind = (p) => Math.max(44, Math.max(0, -(p.hx + Math.sin(p.lean) * 46 + Math.sin(p.lean + p.head) * 13)) + 36 + Math.sin(Math.min(1.5, Math.abs(p.rot || 0))) * 140);
        const ext = seg.map((q) => [q.P.pos - behind(q.pp), q.E.pos + behind(q.ep)]), n = seg.length, room = W - 12;
        const Rf = ext.map(([a, b]) => Math.min(2.4, room / Math.max(1, b - a)));
        const win = (arr, i0, i1, f) => { let v = f === 'min' ? 1e9 : 0, c = 0; for (let j = Math.max(0, i0); j <= Math.min(n - 1, i1); j++) { v = f === 'min' ? Math.min(v, arr[j]) : v + arr[j]; c++; } return f === 'min' ? v : v / c; };
        const Rq = Rf.map((_, i) => win(Rf, i - 6, i + 24, 'min')), Rs = Rq.map((_, i) => win(Rq, i - 6, i + 6, 'avg'));
        const Cm = ext.map(([a, b]) => (a + b) / 2), Cs = Cm.map((_, i) => win(Cm, i - 12, i + 12, 'avg'));
        const Cc = Cs.map((c, i) => { const half = room / 2 / Rs[i]; return clamp(c, ext[i][1] - half, ext[i][0] + half); });      // never so far off-centre that a man leaves
        rs.rp = { seg, u: 0, ko: Math.min(40, k), Rs, Cc };
      }
    }
    // the blow slower than it happened; the fall (already slow) a little faster, down to the floor
    if (rs.rp) { rs.rp.u += dR * (rs.rp.u < rs.rp.ko + 12 ? 36 : 84); if (rs.rp.u < rs.rp.seg.length) { replayFrame(sc, ctx, rs); return; } rs.rp = null; }

    // where the two stand: the view follows the point between them
    const mid = (P0.pos + E0.pos) / 2; rs.cx += (mid - rs.cx) * (snap ? 1 : Math.min(1, dR * 5));
    let px0 = 180 + (P0.pos - rs.cx) * Z, ex0 = 180 + (E0.pos - rs.cx) * Z;
    {      // the view never pushes a man out of the picture: of the shifts that keep both in with room behind their backs (lo to hi),
      // the one nearest the middle; outside them it moves in at once (on a hard blow the jump is part of the hit), inside them it eases
      const lo = bL * Z - px0, hi = W - bR * Z - ex0, dw = lo > hi ? (lo + hi) / 2 : clamp(0, lo, hi);
      rs.camD = snap ? dw : rs.camD + (dw - rs.camD) * Math.min(1, dR * 6);
      rs.camD = lo > hi ? dw : clamp(rs.camD, lo, hi);
      px0 += rs.camD; ex0 += rs.camD;
    }
    // a man going down has to land inside the picture: both are moved together, like a camera, so he does not slide across the floor
    if (E0.st === 'ko') { const d = (Math.min(ex0, 354 - 132 * Z) - ex0) * inn(E0.t / 0.5); ex0 += d; px0 = clamp(px0 + d, 42, ex0 - 46 * Z); }
    if (P0.st === 'ko') { const d = (Math.max(px0, 6 + 132 * Z) - px0) * inn(P0.t / 0.5); px0 += d; ex0 = clamp(ex0 + d, px0 + 46 * Z, 318); }
    // the man who has just been hit shakes while the picture holds still
    const x0 = (px0 - P0.pos * Z + ex0 - E0.pos * Z) / 2;      // the middle of the floor on screen
    const quiver = (f) => (sc.freeze > 0 && f.hurt === T ? (Math.floor(rs.clock * 40) % 2 ? 1 : -1) * (sc.freeze > 0.07 ? 3 : 2) : 0);
    const SOFT = { punch: 0.06, guard: 0.09, windup: 0.08, swing: 0, win: 0.12, hit: 0.05, stun: 0.07, reel: 0.1, miss: 0.06, floored: 0.06, ko: 0.06 }, AIR = { ko: 0.5 };      // only a man knocked out goes down to the floor
    const posed = (f, n, block, x) => {
      const m = rs.man[n];
      m.step += ((Math.abs(f.walk) > 1 || Math.abs(f.vel) > 14 ? 1 : 0) - m.step) * Math.min(1, dT * 12);
      if (f.st === 'punch') m.kind = f.kind;      // the arm that threw the last punch (a punch thrown back off a guard starts from it)
      if (m.st !== f.st || f.t < m.t - 0.001) m.lw0 = m.lw || 0;      // a new punch steps in from where the last one left him
      let p = poseOf(f, sc, { block, step: m.step, foe: rs.man[1 - n].pose, kind: m.kind, lw0: m.lw0 });
      // the step in behind a punch (how far: poseOf), never more than 0.3 of a full step in a frame
      { const want = p.lw || 0, lim = 0.3 * Math.min(2, dR * 60); m.lw = snap ? want : (m.lw || 0) + clamp(want - (m.lw || 0), -lim, lim); }
      if (m.lw > 0.002) {
        const w = m.lw; p.hx += STEP.hx * w; p.hy += STEP.hy * w; p.lean += STEP.lean * w; p.fa += STEP.fa * w; p.hn = (p.hn || 0) + STEP.hn * w;
        ['ff', 'nf'].forEach((k) => { if (k !== p.aimed) p[k] = [p[k][0] + STEP.fist[0] * w, p[k][1] + STEP.fist[1] * w]; });
      }
      if (m.st !== f.st || f.t < m.t - 0.001) {
        if ((m.st === 'ko' || m.st === 'win') && f.st !== m.st) m.feet = null;      // a new fight: the feet start where the stance puts them
        m.from = m.pose; m.st = f.st; m.c0 = rs.clock; m.landed = !AIR[f.st];
        if (AIR[f.st] || f.st === 'swing') puff(rs, x - f.side * -8 * Z, Y + 3, 3, f.side, false);      // kicked off the floor
      }
      m.t = f.t;
      if (!m.landed && f.t >= AIR[f.st]) { m.landed = true; const lie = f.st === 'ko'; puff(rs, x + (lie ? f.side * 60 * Z : 0), Y + 3, lie ? 12 : 5, f.side, lie); if (lie) rs.thud = 5; }      // and comes down again
      if (sc.freeze > 0 && f.hurt !== T && !snap) m.c0 = Math.min(rs.clock, m.c0 + dR);      // the man who struck holds his blow while the hit holds the fight (on a knockout he turns to cheering at that very moment)
      if ((n === 1 ? catchE : catchP) && !snap) m.c0 = Math.min(rs.clock, m.c0 + dR);      // caught as he covers up: his hands stay where they were until the punch is there
      const d = SOFT[f.st] || 0, u = d ? (rs.clock - m.c0) / d : 1;
      if (d && m.from && u < 1 && !snap) { const q = mix(m.from, p, ease(u)); q.eye = p.eye; q.mouth = p.mouth; q.bounce = 0; q.air = p.air; q.smN = p.smN; q.smF = p.smF; q.face = p.face; q.pant = p.pant; q.jig = p.jig; q.sq = p.sq; q.trN = p.trN; q.trF = p.trF; q.hair = p.hair; p = q; }
      p = feet(f, m, p, x);
      m.pose = p;
      return p;
    };
    // Feet stand where they are put. A foot moves only by stepping (it lifts, swings over and comes down) once the body has moved
    // far enough off it, or the pose asks for another stance; one foot at a time, and a quick shuffle when he is shoved hard.
    // A foot left too far behind by a hard shove is dragged across the floor. Kept in floor units (the rules' units), per man.
    const feet = (f, m, p, x) => {
      const sd = f.side, v = f.walk + f.vel, ks = ['fa', 'na'], ls = ['fl', 'nl'], want = (i) => f.pos - sd * p[ks[i]];
      m.lead = (m.lead || 0) + (clamp(v * 0.12, -9, 9) - (m.lead || 0)) * Math.min(1, dT * 14); const lead = m.lead;
      if (!m.feet || snap) m.feet = [0, 1].map((i) => ({ x: want(i), u: -1, sx: 0, dur: 0.13, lift: 0, rest: 1 }));
      if (f.st === 'ko' || Math.abs(p.rot || 0) > 0.001) {      // out cold: the fold decides where the feet go, starting from where they stood
        const w = ease(sat(f.t / 0.12));      // by the rules' time: still while the knockout holds the fight
        m.feet.forEach((q, i) => { p[ks[i]] += (-(q.x - f.pos) * sd - p[ks[i]]) * (1 - w); });
        return p;
      }
      const still = Math.abs(v) < 4 && f.st === 'guard'; m.still = still ? (m.still || 0) + dT : 0;
      m.feet.forEach((q, i) => {      // a step under way: it aims where the foot should be, a little ahead in the way he is going
        if (q.u < 0) { q.rest += dT; return; }
        q.u = Math.min(1, q.u + dT / q.dur); const tx = want(i) + lead;
        q.x = q.sx + (tx - q.sx) * ease(q.u); q.lift = Math.sqrt(Math.sin(Math.PI * q.u)) * Math.min(5, 1 + Math.abs(tx - q.sx) * 0.3);
        if (q.u >= 1) { q.u = -1; q.lift = 0; q.rest = 0; if (Math.abs(tx - q.sx) > 7) puff(rs, x + (q.x - f.pos) * Z, Y + 4, 1, Math.sign(v) || -sd, false); }      // a little dust where it comes down
      });
      if (m.feet.every((q) => q.u < 0)) {      // a new step: the foot furthest off, if far enough, once both have stood a moment
        let best = -1, be = 0; m.feet.forEach((q, i) => { const e = Math.abs(want(i) + lead - q.x); if (e > be) { be = e; best = i; } });
        const th = m.still > 0.4 ? 2.5 : 7, q = best >= 0 ? m.feet[best] : null, hard = Math.abs(v) > 100;
        if (q && be > th && (hard || m.feet.every((r) => r.rest > 0.05) || be > 14)) { q.u = 0; q.sx = q.x; q.dur = hard ? 0.09 : 0.14; }
      }
      m.feet.forEach((q, i) => { if (q.u < 0) { const e = want(i) - q.x; if (Math.abs(e) > 18) q.x += e - Math.sign(e) * 18; } });      // dragged
      let lift = 0; m.feet.forEach((q, i) => { p[ks[i]] = -(q.x - f.pos) * sd; p[ls[i]] = (p[ls[i]] || 0) + q.lift; lift += q.lift; });
      p.hy -= lift * 0.12;      // the body rises a little over a step
      return p;
    };
    const pp = posed(P0, 0, rs.pb, px0), ep = posed(E0, 1, rs.eb, ex0);
    const qP = quiver(P0), qE = quiver(E0);
    const me = { X: px0 + qP, Y, f: 1, pose: pp, look: LOOK[0], T, hp: P0.hp }, him = { X: ex0 + qE, Y, f: -1, pose: ep, look: LOOK[1], T, hp: E0.hp };
    // the one who is hitting stands in front
    const himFirst = P0.st === 'punch' || P0.st === 'swing' || P0.st === 'win' || E0.st === 'ko' || E0.st === 'hit' || E0.st === 'stun' || E0.st === 'reel' || E0.st === 'miss';
    const lP = T - P0.hurt < 0.05 && P0.st !== 'ko', lE = T - E0.hurt < 0.05 && E0.st !== 'ko';
    const shot = (imp) => ({ pp, ep, pXl: me.X, eXl: him.X, qP, qE, Z, Y, P: { pos: P0.pos, hp: P0.hp }, E: { pos: E0.pos, hp: E0.hp }, fx: fxCopy(sc), imp, flash: false, off, kt: rs.kt, ramp: rs.ramp, dim: rs.dim, sway, clock: rs.clock, lx0: x0, himFirst, lP, lE, ko: over });

    // the impact frame: for the knockout and his big punch landing, a few frames in two tones only, black figures on a white wall
    if (rs.imp > 0) {
      rs.imp -= dR;
      F32.fill(COL32[RI.white * 6 + 4], 0, C.fy * W); F32.fill(COL32[RI.white * 6 + 2], C.fy * W, VH * W);
      SIL = 2; SILC = COL32[RI.ink * 6]; const hr = fighter(him), mr = fighter(me); SIL = 0; rs.me = mr; rs.him = hr;
      sc.fx.forEach((q) => place(q, mr, hr));
      const q = sc.fx.find((e) => e.type === 'ko') || sc.fx.find((e) => e.big && e.type === 'hit');
      if (q) inkRays(q.pos, q.seed);
      record(rs, shot(true));
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(C.img, 0, 0); ui(sc, ctx, C);
      return;
    }

    const L = lamp(x0, Y, sway, off);
    room(C, L, rs.kt, rs.ramp, rs.dim + (off ? 1 : 0), rs.clock);

    // under the men their shadows on the floor; their shadows on the wall come once they are drawn
    floorShadows(me.X, him.X, Y, pp, ep, L);
    lampDraw(L);
    let mr, hr;
    const draw = (o, f) => { LIFT = T - f.hurt < 0.05 && f.st !== 'ko' ? 1 : 0; const r = fighter(o); LIFT = 0; return r; };
    lightMen(L, off); clearMen();
    if (himFirst) { hr = draw(him, E0); mr = draw(me, P0); } else { mr = draw(me, P0); hr = draw(him, E0); }
    LP = null; LDIM = 0;
    wallShadows(L, wallEnd);
    rs.me = mr; rs.him = hr;
    if (window.__ffTrack) window.__ffTrack.push({ T, clock: rs.clock, Z, x0, Y, kick: rs.kick, fz: sc.freeze, P: { st: P0.st, t: P0.t, pos: P0.pos, X: me.X, q: qP, walk: P0.walk, vel: P0.vel, step: rs.man[0].step, r: mr }, E: { st: E0.st, t: E0.t, pos: E0.pos, X: him.X, q: qE, walk: E0.walk, vel: E0.vel, step: rs.man[1].step, r: hr } });      // tests only (tools/dev/fightpop.py)

    // sweat drips from a man who is tiring
    [[P0, mr, 0], [E0, hr, 1]].forEach(([f, r, n]) => {
      const m = rs.man[n]; if (f.hp > 60 || f.st === 'ko' || f.st === 'win') return;
      if ((m.drip -= dR * (f.hp <= 30 ? 2.4 : 1.3)) <= 0) { m.drip = 0.8 + hash(n, Math.floor(rs.clock * 10)) * 0.6; rs.drops.push({ x: r.face[0] + (n ? 3 : -3), y: r.face[1] + 7, vx: (n ? 1 : -1) * 6, a: 0, yy: 0 }); }
    });
    rs.drops.forEach((d) => { d.a += dR; d.yy = d.y + 12 * d.a + 330 * d.a * d.a; const x = Math.round(d.x + d.vx * d.a), y = Math.round(d.yy); px(x, y, RI.sweat, 5); px(x, y - 1, RI.sweat, 4); });
    rs.drops = rs.drops.filter((d) => d.yy < Y + 2 && d.a < 1.5); if (rs.drops.length > 20) rs.drops.splice(0, rs.drops.length - 20);
    // dust
    rs.dust.forEach((d) => { d.a += dR; const u = d.a / d.life; disc(d.x + d.vx * d.a * (1 - u * 0.4), d.y + d.vy * d.a, d.r * (1 - u * 0.6), WC(u < 0.4 ? 5 : u < 0.75 ? 4 : 3)); });
    rs.dust = rs.dust.filter((d) => d.a < d.life); if (rs.dust.length > 60) rs.dust.splice(0, rs.dust.length - 60);
    // sparks
    sc.fx.forEach((q) => { place(q, mr, hr); burst(q, T); });
    // callouts that say what just happened
    const call = (text, col, who) => rs.calls.push({ text, col, who, at: rs.clock });
    if (sc.cuts > rs.cnt.cuts && !sc.msg) call('COUNTER!', '#ffd23a', 1);      // not over a hint line: the line says it to a newcomer
    if (sc.cutYou > rs.cnt.cutYou && !sc.msg) call('COUNTER!', '#ec5550', 0);      // he hit your big punch first (red, over you)
    if (sc.broken > rs.cnt.broken && !sc.msg) call('GUARD BREAK!', '#ec5550', 0);
    if (sc.breaks > rs.cnt.breaks && !sc.msg) call('GUARD BREAK!', '#ffd23a', 1);      // your big punch broke his
    rs.cnt.cuts = sc.cuts; rs.cnt.broken = sc.broken; rs.cnt.cutYou = sc.cutYou; rs.cnt.breaks = sc.breaks;
    const fresh = (who) => rs.calls.some((c) => c.who === who && rs.clock - c.at < 0.5);      // (a guard broken and spent in one blow: GUARD BREAK! says it)
    if (E0.spent && !rs.eSpent && !sc.msg && !fresh(1)) call('NO GUARD!', '#ffd23a', 1);      // a guard gives out
    if (P0.spent && !rs.pSpent && !sc.msg && !fresh(0)) call('NO GUARD!', '#ec5550', 0);
    rs.eSpent = E0.spent; rs.pSpent = P0.spent;
    record(rs, shot(false));

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    rs.thud = Math.max(0, rs.thud - dR * 22);
    const sh = sc.shake + rs.thud;
    let sx = 0, sy = 0; if (sh > 0.5) { sx = Math.round(Math.sin(rs.clock * 173) * sh * 0.5); sy = Math.round(Math.cos(rs.clock * 131) * sh * 0.35); ctx.fillStyle = RAMP[rs.ramp][clamp(2 - rs.dim, 0, 5)]; ctx.fillRect(0, 0, W, VH); ctx.fillStyle = RAMP[rs.ramp][clamp(1 - rs.dim, 0, 5)]; ctx.fillRect(0, oy + FLOOR - 26, W, VH); }
    ctx.putImageData(C.img, sx, sy);
    ui(sc, ctx, C);
  }

  // ---------- bars, buttons and words ----------
  function bar(ctx, x, y, w, f, right, pulse) {
    panel(ctx, x, y, w, 15);
    const iw = w - 6, hp = Math.round(iw * f.hp / 100), lag = Math.round(iw * f.lag / 100), low = f.hp <= 30;
    ctx.fillStyle = '#0a0812'; ctx.fillRect(x + 3, y + 3, iw, 9);
    const put = (n, col) => { if (n > 0) ctx.fillRect(right ? x + 3 + iw - n : x + 3, y + 3, n, 9); };
    ctx.fillStyle = '#fff8ea'; put(lag);
    ctx.fillStyle = low ? (pulse ? '#ec5550' : '#c42636') : '#e29a1c'; put(hp);
    ctx.fillStyle = low ? (pulse ? '#ff9284' : '#ec5550') : '#ffd23a'; if (hp > 0) ctx.fillRect(right ? x + 3 + iw - hp : x + 3, y + 3, hp, 3);
    ctx.fillStyle = low ? '#86142a' : '#aa6010'; if (hp > 0) ctx.fillRect(right ? x + 3 + iw - hp : x + 3, y + 10, hp, 2);
  }
  // The guard, under the health: it drains while the guard is up and fills while it is down (teal, bright while held; gold when it is
  // nearly spent). Spent, it blinks red, with a white mark where it will come up again. Since version 15 every punch a guard stops
  // tires it: the piece of the bar that punch cost flashes white and fades.
  function gbar(ctx, x, y, w, f, right, pulse, gUp, T, gBlock) {
    panel(ctx, x, y, w, 9);
    const iw = w - 6, n = Math.round(iw * f.g), put = (k, col) => { if (k > 0) { ctx.fillStyle = col; ctx.fillRect(right ? x + 3 + iw - k : x + 3, y + 3, k, 3); } };
    ctx.fillStyle = '#0a0812'; ctx.fillRect(x + 3, y + 3, iw, 3);
    if (f.spent) { put(n, pulse ? '#ec5550' : '#86142a'); const m = Math.round(iw * gUp); ctx.fillStyle = '#e6e6f0'; ctx.fillRect(right ? x + 3 + iw - m : x + 2 + m, y + 2, 1, 5); }
    else put(n, f.g < 0.3 ? (pulse ? '#ffd23a' : '#e29a1c') : f.st === 'guard' && f.block ? '#56bab0' : '#2a8e8c');
    const fl = T - f.chipT, k = Math.round(iw * Math.min(1, f.g + gBlock)) - n;
    if (fl >= 0 && fl < 0.35 && !f.spent && k > 0) { ctx.globalAlpha = 1 - fl / 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(right ? x + 3 + iw - n - k : x + 3 + n, y + 3, k, 3); ctx.globalAlpha = 1; }
  }
  function button(ctx, x, y, w, h, on, label, kind, move, charge) {
    ctx.globalAlpha = on ? 0.95 : 0.6;
    ctx.fillStyle = '#04030a'; ctx.fillRect(x + 2, y, w - 4, h); ctx.fillRect(x, y + 2, w, h - 4);
    ctx.fillStyle = on ? (kind ? '#86142a' : '#10484e') : '#181426'; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = on ? (kind ? '#ec5550' : '#2a8e8c') : '#3a3250'; ctx.fillRect(x + 3, y + 2, w - 6, 1);
    ctx.globalAlpha = on ? 1 : 0.85;
    const cx = x + w / 2, cy = y + 20, col = on ? '#ffffff' : '#c6c6d6';
    ctx.fillStyle = col;
    if (kind) { ctx.fillRect(cx - 9, cy - 6, 15, 12); ctx.fillRect(cx - 11, cy - 4, 2, 9); ctx.fillRect(cx + 6, cy - 3, 4, 8); ctx.fillStyle = '#04030a'; for (let q = 0; q < 3; q++) ctx.fillRect(cx - 5 + q * 4, cy - 6, 1, 6); ctx.fillRect(cx - 9, cy + 1, 15, 1); }
    else { ctx.fillRect(cx - 9, cy - 8, 18, 10); ctx.fillRect(cx - 8, cy + 2, 16, 3); ctx.fillRect(cx - 6, cy + 5, 12, 2); ctx.fillRect(cx - 3, cy + 7, 6, 2); ctx.fillStyle = '#04030a'; ctx.fillRect(cx - 1, cy - 6, 2, 11); ctx.fillRect(cx - 6, cy - 3, 12, 2); }
    text(ctx, label, cx, y + h - 17, 2, col);
    if (charge !== undefined) { ctx.fillStyle = '#04030a'; ctx.fillRect(x + 6, y + h - 6, w - 12, 3); ctx.fillStyle = charge >= 1 ? '#ffd23a' : '#e29a1c'; ctx.fillRect(x + 6, y + h - 6, Math.round((w - 12) * Math.min(1, charge)), 3); }      // the big punch being drawn back
    if (!kind) for (let sd = -1; sd <= 1; sd += 2) {      // the two arrows: slide the thumb to step
      const ax = cx + sd * (w / 2 - 12), lit = move === sd; ctx.globalAlpha = lit ? 1 : 0.7; ctx.fillStyle = lit ? '#ffd23a' : '#9494a8';
      for (let q = 0; q < 6; q++) ctx.fillRect(ax + sd * (2 - q), cy - q, 1, q * 2 + 1);
    }
    ctx.globalAlpha = 1;
  }
  function ui(sc, ctx, C) {
    const VH = C.VH, T = sc.t, rs = C.rs, P0 = sc.p, E0 = sc.e;
    if (rs.rp) {      // the replay: black bars, a red light, and how to go on
      ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, 46); ctx.fillRect(0, VH - 64, W, 64);
      if (Math.floor(rs.clock * 3) % 2 === 0) { ctx.fillStyle = '#ec5550'; ctx.fillRect(16, 17, 9, 9); }
      text(ctx, 'REPLAY', 32, 16, 2, '#e6e6f0', null, 'left');
      if (sc.endT > 1.7 && Math.floor(rs.clock * 2.2) % 2 === 0) text(ctx, sc.state === 'won' ? 'TAP FOR FIGHT ' + (sc.level + 1) : 'TAP TO TRY AGAIN', 180, VH - 40, 2, '#ffd23a');
      return;
    }
    const jolt = (f) => (T - f.hurt < 0.16 ? Math.round(Math.sin(rs.clock * 95) * 2) : 0);
    const pulse = Math.floor(rs.clock * 4) % 2 === 0;
    bar(ctx, 8, 10 + jolt(P0), 150, P0, false, pulse); bar(ctx, 202, 10 + jolt(E0), 150, E0, true, pulse);
    gbar(ctx, 8, 26 + jolt(P0), 150, P0, false, pulse, sc.num.gUp, T, sc.num.gBlock); gbar(ctx, 202, 26 + jolt(E0), 150, E0, true, pulse, sc.num.gUp, T, sc.num.gBlock);
    if (sc.count !== rs.countWas) { rs.countWas = sc.count; rs.countAt = rs.clock; }
    panel(ctx, 163, 6, 34, 23); text(ctx, sc.level, 180, 11, 2, '#ffd23a');
    text(ctx, 'YOU', 10, 39, 2, '#e6e6f0', '#04030a', 'left'); text(ctx, 'HIM', 350, 39, 2, '#e6e6f0', '#04030a', 'right');
    const by = VH - 74;
    // the right button: lit while the thumb is down; while the big punch is drawn back a bar fills, and once it may go it says so
    const wu = P0.st === 'windup', ready = wu && P0.t >= sc.num.windMin;
    button(ctx, 18, by, 116, 64, sc.ctl.guard, 'GUARD', 0, sc.ctl.move); button(ctx, 238, by, 104, 64, P0.down || T - sc.touchPunch < 0.12, wu ? (ready ? 'LET GO' : 'HOLD') : 'PUNCH', 1, 0, wu ? P0.t / sc.num.windMin : undefined);
    if (sc.state === 'playing' && sc.wait <= 0) {
      // the big punch is on its way
      if (E0.st === 'windup' && rs.him) { const on = Math.floor(T * 12) % 2; text(ctx, '!', rs.him.top[0], rs.him.top[1] - 44, 5, on ? '#ffd23a' : '#ec5550'); }
      // he is open: a gold arrow over his head (a sign of the game, not stars in the room)
      if (rs.him && (E0.st === 'stun' || (E0.st === 'miss' && E0.t > 0.08) || (E0.st === 'guard' && !E0.block && (E0.spent || E0.downFor > 0.2) && E0.pos - P0.pos <= sc.num.reach))) {      // (and since version 14: his guard down within your reach)
        const x = Math.round(rs.him.top[0]), y = Math.round(rs.him.top[1] - 26 - Math.abs(Math.sin(rs.clock * 7)) * 5);
        ctx.fillStyle = '#04030a'; for (let r = 0; r < 7; r++) ctx.fillRect(x - 8 + r, y + r - 1, 17 - r * 2, 3);
        ctx.fillStyle = Math.floor(rs.clock * 8) % 2 ? '#ffd23a' : '#fff4a8'; for (let r = 0; r < 6; r++) ctx.fillRect(x - 6 + r, y + r, 13 - r * 2, 1);
      }
      if (sc.count >= 2 && T - sc.countT < 0.7) { const pop = rs.clock - rs.countAt < 0.09, k = pop ? 4 : 3, s = sc.count + ' HITS'; text(ctx, s, 8 + s.length * 3 * k, pop ? 58 : 60, k, pop ? '#fff4a8' : '#ffd23a'); }      // your hits in a row: under your bar, on your side, clear of the hint line and the callouts
      if (sc.note && T - sc.note.t < 0.5 && rs.me && rs.him) { const a = (T - sc.note.t) / 0.5; text(ctx, 'MISS', clamp((rs.me.top[0] + rs.him.top[0]) / 2, 30, 330), Math.min(rs.me.top[1], rs.him.top[1]) - 18 - a * 8, 2, '#e6e6f0'); }
      if (sc.msg) { const ls = sc.msg.text.split('|'), w = Math.max(...ls.map((l) => l.length)) * 12 + 14; ctx.globalAlpha = 0.55; ctx.fillStyle = '#04030a'; ctx.fillRect(Math.round(180 - w / 2), C.oy + 130, w, ls.length * 18 + 8); ctx.globalAlpha = 1; ls.forEach((l, i) => text(ctx, l, 180, C.oy + 136 + i * 18, 2, '#fff8ea')); }      // on a quiet dark band, so the lamp behind does not get in the way
      rs.calls = rs.calls.filter((c) => rs.clock - c.at < 0.8);
      // (a hint line that comes up after a callout wins: the callout steps aside)
      if (!sc.msg) rs.calls.forEach((c) => { const r = c.who ? rs.him : rs.me; if (!r) return; const age = rs.clock - c.at, pop = age < 0.08, k = pop && c.text.length <= 8 ? 4 : 3, half = c.text.length * 3 * k; text(ctx, c.text, clamp(r.top[0], half + 4, W - half - 4), r.top[1] - 50 - k * 4 - age * 16, k, pop ? '#ffffff' : c.col); });      // above his head, never off the screen
    }
    if (sc.state === 'playing' && sc.wait > 0) text(ctx, sc.wait > 0.45 ? 'FIGHT ' + sc.level : 'GO!', 180, C.oy + 124, 4, '#ffd23a');
    if (sc.state === 'ready') {
      ctx.globalAlpha = 0.62; ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, VH); ctx.globalAlpha = 1;
      const y = C.oy + 96;
      text(ctx, 'FIST FIGHT', 180, y, 5, '#ffd23a');
      panel(ctx, 22, y + 62, 316, 206);
      text(ctx, 'LEFT THUMB STILL: GUARD', 180, y + 76, 2, '#56bab0'); text(ctx, 'LEFT THUMB SLIDES: STEP', 180, y + 94, 2, '#ffd23a'); text(ctx, 'RIGHT THUMB TAPS: PUNCH', 180, y + 112, 2, '#ec5550');
      text(ctx, 'HOLD, LET GO: BIG PUNCH', 180, y + 130, 2, '#ec5550');
      text(ctx, 'THE SAME RULES FOR BOTH.', 180, y + 160, 2, '#e6e6f0'); text(ctx, 'A GUARD STOPS PUNCHES,', 180, y + 178, 2, '#e6e6f0');
      text(ctx, 'BUT EVERY PUNCH TIRES IT.', 180, y + 196, 2, '#e6e6f0'); text(ctx, 'HIT HIM WHEN HE IS OPEN.', 180, y + 214, 2, '#e6e6f0'); text(ctx, 'KEYS: ARROWS, DOWN, SPACE', 180, y + 244, 2, '#9494a8');
      if (Math.floor(T * 2.2) % 2 === 0) text(ctx, 'TAP TO FIGHT', 180, y + 292, 3, '#fff8ea');
      text(ctx, 'VERSION 16', 180, VH - 96, 1, '#9494a8', null);
    }
    if (sc.state === 'won' || sc.state === 'lost') {
      const a = sc.endT, won = sc.state === 'won';
      if (a > 0.5) { const pop = a < 0.6; text(ctx, won ? 'KNOCKOUT!' : 'YOU ARE OUT', 180, C.oy + (pop ? 106 : 112), (won ? 5 : 4) + (pop ? 1 : 0), pop ? '#ffffff' : won ? '#ffd23a' : '#ec5550'); }
      if (a > 1.3 && rs.replayed && !rs.rp) {
        const lines = won ? ['HEALTH LEFT: ' + Math.round(P0.hp), 'THE NEXT MAN IS QUICKER.'] : sc.why.split('|'), y = C.oy + 168;
        panel(ctx, 24, y - 10, 312, 30 + lines.length * 18);
        lines.forEach((l, i) => text(ctx, l, 180, y + i * 18, 2, '#e6e6f0'));
        if (a > 1.7 && Math.floor(T * 2.2 + a) % 2 === 0) text(ctx, won ? 'TAP FOR FIGHT ' + (sc.level + 1) : 'TAP TO TRY AGAIN', 180, y + lines.length * 18 + 2, 2, '#ffd23a');
      }
    }
  }

  // ---------- for checking the drawings: every pose of both men on one sheet ----------
  function sheet(ctx, page, who) {
    who = who || 0;
    const VH = ctx.canvas.height, img = ctx.createImageData(W, VH); F32 = new Uint32Array(img.data.buffer); FH = VH; Z = 1.3; FIG = new Uint32Array(W * VH); STAMP = new Uint32Array(W * VH); F32.fill(COL32[RI.slate * 6 + 3]);
    const names = Object.keys(POSE), per = 6, list = names.slice(page * per, page * per + per);
    list.forEach((n, i) => {
      const y = 190 + Math.floor(i / 2) * 208, x = 90 + (i % 2) * 180, p = Object.assign({}, POSE[n]);
      if (n === 'down') p.rot = Math.PI / 2;
      fighter({ X: n === 'down' ? x + 70 : x - 14, Y: y, f: 1, pose: p, look: LOOK[who], T: 1 });
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.putImageData(img, 0, 0);
    list.forEach((n, i) => text(ctx, n, 90 + (i % 2) * 180, 198 + Math.floor(i / 2) * 208, 2, '#c6c6d6', null));
  }

  window.FFPixel = { frame, sheet, poses: () => Object.keys(POSE).length, memory: () => C && C.rs };      // memory: for tests only
})();
