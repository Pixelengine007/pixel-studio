// Top Heavy, chapter one: the picture. HD pixel art on the 360-wide grid (docs/visual-standard.md), drawn pixel by pixel with shared/hd.js.
// It reads the night (the rules' Sim in game.js and the page's marks) and never writes to them: the rules do not know it exists.
// One field unit is one pixel, so every ledge, the lamp, his face and the hole are drawn where the rules have them.
// Back to front: the room (built once) | the window's sky, the clock, the giant's head | the clothesline, things lying about |
// the thief and his tower | the hand | breath, dust, shards, rings | the top strip, words, the start and end cards.
(function () {
  'use strict';
  const HD = window.HD, TAU = Math.PI * 2, hyp = Math.hypot, W = 360, RI = HD.RI, hash = HD.hash, fbm = HD.fbm;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- colours of our own ----------
  HD.addRamp('plaster', ['#1a1520', '#271f2e', '#372c3e', '#483a50', '#5c4b63', '#746078']);      // the wall: dusty mauve, blue in the dark, gold in the lamp
  HD.addRamp('flannel', ['#0b181d', '#12262d', '#1a383f', '#244d54', '#30656a', '#437f80']);      // his sleeve
  HD.addRamp('porcel', ['#0c1638', '#15255c', '#1f3b86', '#2d57b0', '#5687d8', '#a8c9f4']);       // the vase
  HD.addRamp('enamel', ['#0a1a12', '#12301e', '#1c482c', '#28623c', '#3a7e50', '#5a9e6a']);       // the lamp's shade
  HD.addRamp('navy', ['#0a1024', '#121c3a', '#1c2a52', '#28396a', '#384c84', '#4e64a0']);          // his trousers

  let U = null, K = null, IT = null, R = null, LG = null;      // the rules' numbers, read from game.js on the first frame
  let NB = null, img = null, o32 = null, VH = 0, oy = 0, BG = null, bgKey = '', FX = null, LT = null, OC = null, OX = null;      // LT: the lamp's light, worked out once (steady, and flickering)
  const LAMP = { x: 184, y: 368 };      // the bulb, under the shade the rules call the lamp
  const r = (n) => RI[n];
  let rk = null;      // ramp indices, filled on the first frame
  const P = (ri, s) => ri * 8 + (s < 0 ? 0 : s > 5 ? 5 : s);      // a pixel of a shape: ramp and shade in one number (-1: nothing)

  // ---------- small tools ----------
  // a dark line round a figure, outside it: its own pixels keep their colours. ramp: 'ink', or 'red' for a thing that slides
  function ring1(b, id, ramp, sh) {
    const bx = b.box[id]; if (!bx) return; const BW = b.W, D = b.ID, ri = r(ramp || 'ink'), s = sh === undefined ? 0 : sh, em = ramp && ramp !== 'ink' ? 1 : 2;
    const x0 = Math.max(1, bx[0] - 1), x1 = Math.min(BW - 2, bx[2] + 1), y0 = Math.max(1, bx[1] - 1), y1 = Math.min(b.H - 2, bx[3] + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * BW + x0; x <= x1; x++, i++) {
      if (D[i] === id) continue;
      if (D[i - 1] === id || D[i + 1] === id || D[i - BW] === id || D[i + BW] === id) { b.R[i] = ri; b.S[i] = s; b.EM[i] = em; D[i] = 0; }
    }
  }
  // a second ring round the first (for the warning frame): pixels next to the ring1 ring that are not the figure
  function ringAround(b, id, ramp, sh) {
    const bx = b.box[id]; if (!bx) return; const BW = b.W, ri = r(ramp), R0 = b.R, D = b.ID, E = b.EM, mark = [];
    for (let y = Math.max(1, bx[1] - 1); y <= Math.min(b.H - 2, bx[3] + 1); y++) for (let x = Math.max(1, bx[0] - 1); x <= Math.min(BW - 2, bx[2] + 1); x++) {
      const i = y * BW + x; if (D[i] === id || (R0[i] === ri && E[i] === 1)) continue;
      const n = (k) => R0[k] === ri && E[k] === 1 && D[k] === 0; if (n(i - 1) || n(i + 1) || n(i - BW) || n(i + BW)) mark.push(i); }
    for (const i of mark) { R0[i] = ri; b.S[i] = sh; E[i] = 1; D[i] = 0; }
  }
  // a Z of its own size in true pixels (a letter of the 5 x 7 font drawn double would be made of blocks of four: a second pixel size)
  function zed(b, x, y, s, sh) { const th = s > 7 ? 2 : 1, n = s - 2 * th; b.rect(x, y, s, th, 'cream', sh, 0, 1); b.rect(x, y + s - th, s, th, 'cream', sh, 0, 1); for (let k = 0; k < n; k++) b.rect(Math.round(x + (s - th - 1) * (1 - (k + 0.5) / n)), y + th + k, th + 1, 1, 'cream', sh, 0, 1); }
  function wokeLine(sim) { const w = sim.wokeBy; return w === 'DAWN' ? 'DAWN WOKE HIM' : w === 'IT HIT HIM' ? 'A THING HIT HIM' : w === 'HIS FACE' ? 'YOU BUMPED HIS FACE' : `${w} WOKE HIM`; }
  // part of one picture laid on another, where it has anything
  function stamp(dst, src, dx, dy) {
    const DW = dst.W, SW = src.W;
    for (let y = 0; y < src.H; y++) { const ty = y + dy; if (ty < 0 || ty >= dst.H) continue;
      for (let x = 0; x < SW; x++) { const si = y * SW + x, rr = src.R[si]; if (rr < 0) continue; const tx = x + dx; if (tx < 0 || tx >= DW) continue; const di = ty * DW + tx; dst.R[di] = rr; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = 0; } }
  }
  // big letters, cut once at their size and laid down from then on
  const WORDS = new Map();
  function word(str, size, ramp) {
    const key = size + '|' + ramp + '|' + str; let w = WORDS.get(key); if (w) return w;
    if (WORDS.size > 60) WORDS.clear();
    const m = HD.bigMask(str, size), b = HD.Buf(m.w + 4, m.bot - m.top + 6, true); HD.big(b, str, 2, 1, size, ramp, 'l');
    w = { b, w: m.w + 4, h: b.H }; WORDS.set(key, w); return w;
  }
  function bigSay(str, x, y, size, ramp) { const w = word(str, size, ramp); stamp(NB, w.b, Math.round(x - w.w / 2), Math.round(y)); return w; }
  // darker by n steps where something is already drawn (a shadow, the dark under the table)
  function darken(b, x0, y0, x1, y1, n, test) {
    for (let y = Math.max(0, y0); y <= Math.min(b.H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const i = y * W + x; if (b.R[i] < 0 || b.EM[i] === 1) continue; if (test && !test(x, y)) continue; b.S[i] = Math.max(0, b.S[i] - n); }
  }
  // light from a shaded lamp: down and out in a cone, falling off with distance; spread is the half-angle from straight down
  function cone(b, x, y, rad, s, spread) {
    const x0 = Math.max(0, Math.floor(x - rad)), x1 = Math.min(W - 1, Math.ceil(x + rad)), y0 = Math.max(0, Math.floor(y)), y1 = Math.min(b.H - 1, Math.ceil(y + rad)), L = b.L, c0 = Math.cos(spread);
    for (let py = y0; py <= y1; py++) { const dy = py - y + 0.5; for (let px = x0; px <= x1; px++) { const dx = px - x + 0.5, d = Math.sqrt(dx * dx + dy * dy); if (d >= rad) continue; const ca = dy / d; if (ca <= c0) continue;
      L[py * W + px] += s * Math.pow(1 - d / rad, 1.15) * Math.min(1, (ca - c0) / (1 - c0) * 2.4); } }
  }
  // light on the pixels of some figures only (ids lo..hi): never less than lo light, never more than hi light, so they read in their own
  // colours wherever they are (in the dark corner and under the lamp alike) and there is no halo on the wall
  function heroLight(b, lo, hi, s, cap) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let id = lo; id <= hi; id++) { const bx = b.box[id]; if (!bx) continue; if (bx[0] < x0) x0 = bx[0]; if (bx[1] < y0) y0 = bx[1]; if (bx[2] > x1) x1 = bx[2]; if (bx[3] > y1) y1 = bx[3]; }
    if (x1 < 0) return; const D = b.ID, L = b.L;
    for (let y = Math.max(0, y0); y <= Math.min(b.H - 1, y1); y++) for (let x = Math.max(0, x0), i = y * W + x; x <= Math.min(W - 1, x1); x++, i++) { const d = D[i]; if (d >= lo && d <= hi) L[i] = L[i] < s ? s : L[i] > cap ? cap : L[i]; }
  }
  // a glow wider than it is tall (light on a wall from a lamp hung low)
  function glow(b, x, y, rx, ry, s) {
    const x0 = Math.max(0, Math.floor(x - rx)), x1 = Math.min(W - 1, Math.ceil(x + rx)), y0 = Math.max(0, Math.floor(y - ry)), y1 = Math.min(b.H - 1, Math.ceil(y + ry)), L = b.L;
    for (let py = y0; py <= y1; py++) { const ny = (py + 0.5 - y) / ry, ny2 = ny * ny; if (ny2 >= 1) continue; for (let px = x0; px <= x1; px++) { const nx = (px + 0.5 - x) / rx, d2 = nx * nx + ny2; if (d2 >= 1) continue; L[py * W + px] += s * Math.pow(1 - Math.sqrt(d2), 1.3); } }
  }
  function lighten(b, x0, y0, x1, y1, n, test) {
    for (let y = Math.max(0, y0); y <= Math.min(b.H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) {
      const i = y * W + x; if (b.R[i] < 0 || b.EM[i] === 1) continue; if (test && !test(x, y)) continue; b.S[i] = Math.min(5, b.S[i] + n); }
  }

  // ======================================================================================================
  // the room, drawn once
  // ======================================================================================================
  function buildBG() {
    const b = HD.Buf(W, VH, true), Y = (y) => y + oy, F = R.floor, top = -oy;
    const rect = (x, y, w, h, ramp, s, id, em) => b.rect(x, Y(y), w, h, ramp, typeof s === 'function' ? (px, py) => s(px, py - oy) : s, id || 0, em || 0);
    const ell = (x, y, rx, ry, ramp, s, id, em) => b.ell(x, Y(y), rx, ry, ramp, typeof s === 'function' ? (px, py, nx, ny) => s(px, py - oy, nx, ny) : s, id || 0, em || 0);
    const line = (x0, y0, x1, y1, ramp, s, t) => b.line(x0, Y(y0), x1, Y(y1), ramp, s, t || 1);
    // the ceiling: two dark beams and the boards between them
    rect(0, top, W, R.ceil - top, 'wood', (px, py) => (py > R.ceil - 9 ? (py > R.ceil - 3 ? 2 : 3) : ((px + 7) % 46 < 3 ? 1 : (py - top) % 23 === 0 ? 1 : 2)));
    // the wall: plaster in large soft patches (whole steps, no speckle), a dado rail, panels below it
    const DADO = 522;
    rect(0, R.ceil, W, DADO - R.ceil, 'plaster', (px, py) => { const n = fbm(px * 0.018 + py * 0.007, 3) + 0.35 * fbm(py * 0.03 + px * 0.004, 9); return n > 0.86 ? 4 : n > 0.5 ? 3 : 2; });
    rect(0, DADO, W, 5, 'wood', (px, py) => (py === DADO ? 4 : py < DADO + 3 ? 3 : 1));
    rect(0, DADO + 5, W, F - DADO - 5, 'wood', (px, py) => { const c = px % 52; return c < 2 ? 2 : c < 4 ? 4 : py < DADO + 9 ? 4 : (py > F - 6 ? 2 : 3); });
    // the floor: boards, the joins between them
    rect(0, F, W, VH - oy - F, 'plank', (px, py) => { const d = py - F; if (d < 2) return 5; const row = Math.floor((d - 2) / 9), off = (row * 37) % 64; if ((d - 2) % 9 === 8) return 2; return (px + off) % 64 < 2 ? 2 : d > 60 ? 3 : 4; });
    // the window: night sky in its panes (the sky turns with the hour in the last pass), a frame, a sill
    const WX0 = 10, WX1 = 88, WY0 = 116, WY1 = 286;
    rect(WX0 - 3, WY0 - 4, WX1 - WX0 + 6, WY1 - WY0 + 8, 'wood', (px, py) => (px < WX0 - 1 || py < WY0 - 2 ? 4 : 2));
    rect(WX0, WY0, WX1 - WX0, WY1 - WY0, 'sky', (px, py) => { const f = (py - WY0) / (WY1 - WY0); return f < 0.22 ? 1 : f < 0.45 ? 2 : f < 0.7 ? 3 : 4; });
    rect(48, WY0, 3, WY1 - WY0, 'wood', (px) => (px === 48 ? 3 : 2)); rect(WX0, 196, WX1 - WX0, 3, 'wood', (px, py) => (py === 196 ? 3 : 2));
    rect(WX0 - 6, WY1 + 2, WX1 - WX0 + 12, 5, 'wood', (px, py) => (py === WY1 + 2 ? 5 : py === WY1 + 6 ? 1 : 3));
    // moonlight through it: a slanting patch, one step brighter, on the wall and the shelves below
    lighten(b, 0, Y(WY1 + 7), W - 1, Y(F + 30), 1, (x, y) => { const fy = y - oy, u = x - 8 - (fy - WY1) * 0.34; return u > 0 && u < 74 && fy < F + 30 - (u > 60 ? 10 : 0); });
    // copper pans on a rail, in the lamp's outer light
    line(104, 222, 176, 222, 'wood', 3, 2);
    [[116, 10, 'gold'], [142, 13, 'gold'], [166, 8, 'gold']].forEach(([x, rr, ramp], k) => {
      line(x, 223, x, 228 + k, 'ink', 2); ell(x, 236 + k + rr, rr, rr * 0.9, ramp, (px, py, nx, ny) => { const l = nx * 0.6 - ny * 0.7; return l > 0.6 ? 5 : l > 0.1 ? 4 : l > -0.4 ? 3 : 2; });
      rect(x - 1, 228 + k, 3, rr + 6, 'wood', 1); });
    // the clock: its case, its face and its pendulum's window (the hands and the pendulum are drawn each frame)
    const CX = 236, CY = 140;
    rect(CX - 24, CY - 4, 48, 104, 'wood', (px, py) => (px < CX - 22 ? 4 : px > CX + 21 ? 1 : py > CY + 96 ? 1 : 3));
    rect(CX - 28, CY - 34, 56, 34, 'wood', (px, py) => (py < CY - 30 ? 4 : 3));
    ell(CX, CY - 4, 24, 24, 'wood', (px, py, nx, ny) => (nx * 0.6 - ny * 0.7 > 0.3 ? 4 : 2));
    ell(CX, CY - 4, 20, 20, 'cream', (px, py, nx, ny) => (nx * nx + ny * ny > 0.82 ? 3 : 4));
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; const x = Math.round(CX + Math.sin(a) * 16), y = Math.round(CY - 4 - Math.cos(a) * 16); rect(x, y, k % 3 ? 1 : 2, k % 3 ? 1 : 2, 'ink', 1); }
    rect(CX - 12, CY + 28, 24, 62, 'ink', (px, py) => (py < CY + 30 ? 3 : 1));
    // the shelves and their brackets
    const shelf = (l) => { rect(l.x0, l.y, l.x1 - l.x0, 7, 'plank', (px, py) => (py === l.y ? 5 : py === l.y + 1 ? 4 : py > l.y + 5 ? 1 : 3)); };
    ['shelfA', 'shelfB', 'shelfC', 'high'].forEach((id) => shelf(LG[id]));
    [[LG.shelfA.x1 - 18, LG.shelfA.y], [LG.shelfA.x0 + 14, LG.shelfA.y], [LG.shelfB.x1 - 18, LG.shelfB.y], [LG.shelfB.x0 + 14, LG.shelfB.y], [LG.shelfC.x1 - 18, LG.shelfC.y], [LG.shelfC.x0 + 14, LG.shelfC.y], [LG.high.x0 + 10, LG.high.y], [LG.high.x0 + 66, LG.high.y]]
      .forEach(([x, y]) => b.poly([[x, Y(y + 7)], [x + 9, Y(y + 7)], [x + 1, Y(y + 24)], [x, Y(y + 24)]], 'wood', 2));
    // the hole in the wall: home. Dark inside, a little lantern deep in
    ell(13, F - 2, 15, 30, 'ink', (px, py, nx, ny) => (py > F - 1 ? -9 : nx * nx + ny * ny > 0.78 ? 2 : 0));
    rect(4, F - 15, 4, 5, 'fire', (px, py) => (py === F - 15 ? 3 : 5), 0, 1); rect(5, F - 17, 2, 2, 'ink', 2);
    rect(0, F - 7, 18, 3, 'plank', 2);
    // the chair: seat, legs, its back
    const ch = LG.chair; rect(ch.x0, ch.y, ch.x1 - ch.x0, 8, 'wood', (px, py) => (py === ch.y ? 5 : py < ch.y + 3 ? 4 : py > ch.y + 6 ? 1 : 3));
    [ch.x0 + 3, ch.x1 - 10].forEach((x) => rect(x, ch.y + 8, 7, F - ch.y - 8, 'wood', (px) => (px === x ? 3 : px === x + 6 ? 1 : 2)));
    rect(ch.x0, ch.y - 86, 8, 86, 'wood', (px) => (px === ch.x0 ? 4 : px > ch.x0 + 5 ? 1 : 3)); rect(ch.x0, ch.y - 88, 34, 8, 'wood', (px, py) => (py === ch.y - 88 ? 5 : py > ch.y - 82 ? 1 : 3)); rect(ch.x0, ch.y - 50, 26, 5, 'wood', (px, py) => (py === ch.y - 50 ? 4 : 2));
    // the table: a thick top, an apron, the near leg; the dark under it
    const tb = LG.table;
    darken(b, tb.x0, Y(tb.y + 11), W - 1, Y(F - 1), 1);
    rect(tb.x0, tb.y, W - tb.x0, 11, 'plank', (px, py) => { const d = py - tb.y; if (d === 0) return 5; if (d === 1) return 4; if (d > 8) return 1; return (px * 3 + d * 11) % 53 < 2 ? 2 : 3; });
    rect(tb.x0 + 4, tb.y + 11, W - tb.x0 - 4, 7, 'wood', (px, py) => (py === tb.y + 11 ? 1 : 2));
    rect(tb.x0 + 8, tb.y + 18, 11, F - tb.y - 18, 'wood', (px) => (px === tb.x0 + 8 ? 3 : px > tb.x0 + 16 ? 1 : 2));
    // the giant below the table: his trousers and his boots
    rect(262, tb.y + 18, 98, R.boots.y0 - tb.y - 12, 'navy', (px, py) => ((px + Math.round(py * 0.2)) % 40 < 2 ? 1 : px < 272 ? 3 : 2));
    const boot = (x, w) => { ell(x + w / 2, F - 13, w / 2, 14, 'wood', (px, py, nx, ny) => (py > F - 3 ? 1 : nx * 0.5 - ny * 0.8 > 0.35 ? 3 : 2)); rect(x + 8, R.boots.y0, w - 14, 26, 'wood', (px) => (px < x + 11 ? 3 : 2)); rect(x + 10, R.boots.y0 + 8, w - 18, 2, 'ink', 1); rect(x, F - 3, w, 3, 'ink', 1); };
    boot(R.boots.x0, 58); boot(R.boots.x0 + 66, 50);
    // his forearm on the table, the sleeve's folds, a cuff, and his big hand under his chin
    const A = R.arm;
    rect(A.x0 + 14, A.y0, W - A.x0 - 14, A.y1 - A.y0, 'flannel', (px, py) => { const d = py - A.y0; return ((px - A.x0) % 9 === 0 || d === 6) && px > A.x0 + 30 ? 2 : d < 2 ? 4 : d > 13 ? 1 : 3; });
    rect(A.x0 + 30, A.y0 - 1, 9, A.y1 - A.y0 + 1, 'cream', (px, py) => (py === A.y0 - 1 ? 4 : 3));
    // the hand: a loose fist, knuckles to the front, the thumb along the top
    ell(A.x0 + 16, A.y0 + 6, 17, 11, 'skin', (px, py, nx, ny) => { const l = -nx * 0.6 - ny * 0.7; return l > 0.45 ? 4 : l > -0.1 ? 3 : 2; });
    for (let k = 0; k < 4; k++) ell(A.x0 + 5 + k * 1.2, A.y0 + 2 + k * 3.6, 5, 2.4, 'skin', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3));
    for (let k = 0; k < 3; k++) rect(A.x0 + 3, Y(A.y0 + 4 + k * 3.6) - oy, 6, 1, 'skin', 1);
    return b;
  }

  // ======================================================================================================
  // the six things: each a shape in its own coordinates (u right, v down, from its middle), so it can lean at any angle
  // and stay clean pixel art. ls: which side the lamp is on (1 right, -1 left). Returns P(ramp, shade), or -1 for nothing.
  // ======================================================================================================
  const SHAPE = {
    anvil(u, v, ls) {
      if (v < -8.5 || v > 8.5) return -1;
      if (v < -3.5) {      // the top: a flat face and the horn to the left
        if (u > 16) return -1;
        if (u < -9) { if (u < -16 || v > -8.5 + (u + 16) * 0.72) return -1; return P(rk.rock, v < -7.5 ? 5 : 3); }
        if (v < -7.5) return P(rk.rock, 5);
        if (u > 14.5) return P(rk.rock, 2);
        return P(rk.rock, v > -4.6 ? 2 : (u * ls > 6 ? 4 : 3));
      }
      if (v < 3) { if (u < -5 || u > 9) return -1; return P(rk.rock, u * ls > 4 ? 3 : 2); }      // the waist
      if (u < -10 || u > 13) return -1;
      if (v > 6.5 && u > -2 && u < 4) return -1;      // the gap between its feet
      return P(rk.rock, v < 4 ? 3 : v > 7.5 ? 1 : 2);
    },
    vase(u, v, ls) {
      const au = Math.abs(u), lu = u * ls;
      if (v < -14.5 || v > 14.5) return -1;
      if (v < -12.5) { if (au > 5) return -1; return P(rk.porcel, v < -13.5 ? 5 : 3); }      // the lip
      if (v < -6) { if (au > 2.8 + (v + 12.5) * 0.06) return -1; return P(rk.porcel, lu > 1 ? 4 : 2); }      // the neck
      if (v > 12) { if (au > 5.5) return -1; return P(rk.porcel, 2); }      // the foot
      const ny = (v - 3.5) / 11, nx = u / 9; if (nx * nx + ny * ny > 1) return -1;
      if (v > 0 && v < 3) return (Math.round(u + 9) % 4 === 0) ? P(rk.porcel, 2) : P(rk.white, lu > 3 ? 5 : 4);      // a white band with blue dots
      if (v > 8.6 && v < 9.6) return P(rk.white, 4);
      if (lu > 4 && lu < 6.2 && v > -4 && v < 9) return P(rk.porcel, 5);      // the shine, on the side of the lamp
      return P(rk.porcel, lu > 2 ? 4 : lu < -5 ? 2 : v > 10 ? 2 : 3);
    },
    // face: which way it looks; o: { tell, flap, walk }
    chicken(u, v, ls, face, o) {
      const su = u * face, puff = o && o.tell ? 1.25 : 1, lu = u * ls;
      // head, comb, beak, wattle, eye
      const hx = su - 6.5, hy = v + 4.5;
      if (su > 10 && su < 13.5 && v > -5.4 && v < -2.6 && Math.abs(v + 4) < (13.5 - su) * 0.55) return P(rk.gold, v < -4 ? 5 : 4);
      if (su > 4.5 && su < 9.5 && v > -9.5 && v < -7.4) { const bump = Math.floor(su) % 2 === 0; if (v < -8.6 && !bump) return -1; return P(rk.red, v < -8.4 ? 5 : 4); }
      if (su > 8 && su < 10.5 && v > -3.2 && v < -0.4) return P(rk.red, 3);
      if (hx * hx + hy * hy < 16.5) { if (Math.abs(su - 8) < 0.8 && Math.abs(v + 5.2) < 0.8) return P(rk.ink, 0); return P(rk.white, hy < -1.5 || lu > 2 ? 5 : 4); }
      // legs, when it walks about
      if (o && o.walk !== undefined && v > 6 && v <= 9) { const step = o.walk & 1; if (Math.abs(su - (step ? -1 : 1)) < 0.8 || Math.abs(su - (step ? 3 : 2)) < 0.8) return P(rk.gold, 3); return -1; }
      // the wing, raised when it flaps
      if (o && (o.flap || o.tell)) { const wy = o.flap ? v + 6 : v - 0.5, wx = su + 1; if (wx * wx / (o.flap ? 30 : 42) + wy * wy / (o.flap ? 14 : 8) < 1) return P(rk.white, wy < -1 ? 5 : 3); }
      // the tail, a fan of feathers
      if (su < -6.5 && su > -11.5 && v > -7 && v < 0.5 && Math.abs(v + 3.2) < (su + 12) * 0.75 + 0.6) return P(rk.white, Math.round(su) % 2 ? 4 : 3);
      // the body
      const bx = (su + 1) / (9 * puff), by = (v - 2) / (6.5 * puff); if (bx * bx + by * by > 1) return -1;
      if (Math.abs(by - 0.05 - bx * 0.35) < 0.09 && bx < 0.2) return P(rk.white, 3);      // the line of the folded wing
      return P(rk.white, by > 0.55 ? 3 : (lu > 2 || by < -0.45) ? 5 : 4);
    },
    pillow(u, v, ls) {
      const nx = u / 17, ny = v / 6.5; if (nx * nx * nx * nx + ny * ny * ny * ny > 1) {
        if (Math.abs(Math.abs(u) - 16.6) < 1.4 && Math.abs(Math.abs(v) - 6.1) < 1.2) return P(rk.sp4, 2);      // tassels at the corners
        return -1; }
      if (Math.abs(v) < 0.5 && Math.abs(u) < 15) return P(rk.sp4, 2);
      return P(rk.sp4, v < -4.4 ? 5 : v < -1 ? 4 : v > 3.5 ? 2 : 3);
    },
    honey(u, v, ls) {
      const au = Math.abs(u), lu = u * ls;
      if (v < -10 || v > 10) return -1;
      if (v < -6) { const frill = (Math.floor(u + 20) % 3) === 0 ? 0.8 : 0; if (au > 9.5 || v > -6 - frill + 0.6) return -1; return ((Math.floor((u + 20) / 3) + Math.floor((v + 20) / 3)) & 1) ? P(rk.red, v < -8.5 ? 5 : 4) : P(rk.cream, v < -8.5 ? 5 : 4); }
      if (v < -5) { if (au > 8) return -1; return P(rk.ink, 2); }      // the string round the lid
      if (au > 8.5) { if (lu < -8.5 && lu > -9.6 && v < 1) return P(rk.gold, 4); return -1; }      // a drip down the dark side
      if (v > 8 && au > 6.5) { const dx = au - 6.5, dy = v - 8; if (dx * dx + dy * dy > 4.6) return -1; }
      if (v > 0 && v < 5 && au < 5.6) return (v > 2 && v < 3 && au < 3.5) ? P(rk.wood, 2) : P(rk.cream, 4);      // the label
      if (lu > 4.4 && lu < 6.4 && v > -4 && v < 8) return P(rk.gold, 5);      // light on the glass
      return P(rk.gold, v < -3 ? 4 : lu < -5 ? 2 : 3);
    },
    ball(u, v, ls) {
      const d2 = u * u + v * v; if (d2 > 90) return -1;
      const nx = u / 9.5, ny = v / 9.5, l = nx * ls * 0.6 - ny * 0.8;
      if (Math.abs(v - 2.2 * Math.sin(u * 0.34) + 1) < 1.7) return P(rk.cream, l > 0.2 ? 5 : l > -0.4 ? 4 : 3);
      if ((u - ls * 3.6) * (u - ls * 3.6) + (v + 4) * (v + 4) < 4.5) return P(rk.red, 5);
      return P(rk.red, l > 0.3 ? 4 : l > -0.45 ? 3 : 2);
    },
  };
  // one of the six, centred on (cx, cy) in field units, turned by th; id for its outline
  function drawItem(b, id, cx, cy, th, iid, o) {
    const I = IT[id], c = Math.cos(th), s = Math.sin(th), hx = Math.abs(c) * I.w / 2 + Math.abs(s) * I.h / 2 + 3, hy = Math.abs(s) * I.w / 2 + Math.abs(c) * I.h / 2 + 3;
    const ls = cx < LAMP.x ? 1 : -1, face = (o && o.face) || 1, fn = SHAPE[id], BW = b.W, Rr = b.R, Ss = b.S, E = b.EM, D = b.ID;
    const x0 = Math.max(0, Math.floor(cx - hx)), x1 = Math.min(BW - 1, Math.ceil(cx + hx)), ya = Math.floor(cy - hy), yb = Math.ceil(cy + hy);
    let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
    for (let fy = ya; fy <= yb; fy++) { const py = fy + oy; if (py < 0 || py >= b.H) continue;
      for (let px = x0; px <= x1; px++) {
        const dx = px + 0.5 - cx, dy = fy + 0.5 - cy, u = dx * c + dy * s, v = -dx * s + dy * c, q = fn(u, v, ls, face, o);
        if (q < 0) continue; const i = py * BW + px; Rr[i] = q >> 3; Ss[i] = q & 7; E[i] = 0; D[i] = iid;
        if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py;
      } }
    if (bx1 >= 0) b.box[iid] = [bx0, by0, bx1, by1]; else delete b.box[iid];
  }

  // ======================================================================================================
  // the thief: 16 x 26, feet at (x, y). pose: { face, walk (0..3), air, carry, squash, brace, look }
  // ======================================================================================================
  function drawThief(b, x, y, o, id) {
    const X = Math.round(x), F = Math.round(y) + oy, f = o.face || 1, sq = (o.squash ? 2 : 0) + (o.brace ? 1 : 0);
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => HD.tube(b, X + x0, F + y0, X + x1, F + y1, w0, w1, ramp, base, id);
    // legs
    let lA = 0, lB = 0, liftA = 0, liftB = 0;
    if (o.air) { liftA = 4; liftB = 3; lA = -2 * f; lB = 2 * f; }
    else if (o.walk >= 0) { lA = [3, 0, -3, 0][o.walk]; lB = -lA; liftA = o.walk === 3 ? 1 : 0; liftB = o.walk === 1 ? 1 : 0; }
    const hip = -9 + sq;
    T(-2, hip, -2 + lA, -1 - liftA, 1.7, 1.5, 'ink', 2); T(2, hip, 2 + lB, -1 - liftB, 1.7, 1.5, 'ink', 2);
    b.rect(X - 4 + lA, F - 2 - liftA, 5, 2, 'ink', 1, id); b.rect(X + 1 + lB, F - 2 - liftB, 5, 2, 'ink', 1, id);
    // the striped shirt
    const by = F - 19 + sq, bob = o.walk === 1 || o.walk === 3 ? -1 : 0;
    b.rect(X - 6, by + bob, 13, 11 - sq, 'cream', (px, py) => ((py - by - bob) % 3 === 2 ? -1 : (px === X - 6 ? 3 : px >= X + 5 ? 3 : 4)), id);
    for (let yy = by + bob + 2; yy < by + bob + 11 - sq; yy += 3) b.rect(X - 6, yy, 13, 1, 'ink', 1, id);
    // arms: up under the stack, or swinging
    const sh = by + bob + 2;
    if (o.carry) { const wide = o.brace ? 2 : 0; T(-5, sh - F, -6 - wide, sh - F - 9, 1.5, 1.3, 'cream', 3); T(5, sh - F, 6 + wide, sh - F - 9, 1.5, 1.3, 'cream', 3); b.rect(X - 8 - wide, sh - 11, 3, 3, 'skinB', 4, id); b.rect(X + 5 + wide, sh - 11, 3, 3, 'skinB', 4, id); }
    else if (o.air) { T(-5, sh - F, -9, sh - F - 6, 1.5, 1.3, 'cream', 3); T(5, sh - F, 9, sh - F - 6, 1.5, 1.3, 'cream', 3); }
    else { const sw = o.walk >= 0 ? [-2, 0, 2, 0][o.walk] : 0; T(-5, sh - F, -6 - sw, sh - F + 7, 1.5, 1.3, 'cream', 3); T(5, sh - F, 6 + sw, sh - F + 7, 1.5, 1.3, 'cream', 3); b.rect(X - 7 - sw, sh + 6, 3, 3, 'skinB', 4, id); b.rect(X + 5 + sw, sh + 6, 3, 3, 'skinB', 4, id); }
    // the head: skin, a black mask over the eyes, a beanie
    const hy = by + bob - 4;
    b.ell(X + 0.5, hy, 5, 4.6, 'skinB', (px, py, nx, ny) => (nx * f > 0.2 ? 4 : 3), id);
    b.rect(X - 4, hy - 1, 10, 3, 'ink', 0, id);
    b.rect(X + (f > 0 ? 1 : -3), hy, 2, 1, 'white', 5, id); b.rect(X + (f > 0 ? 4 : 0), hy, 1, 1, 'white', 5, id);
    b.ell(X + 0.5, hy - 3, 5.2, 3.2, 'ink', (px, py, nx, ny) => (py > hy - 2 ? 2 : nx * f > 0.3 ? 3 : 1), id);
    b.rect(X - 4, hy - 2, 10, 1, 'ink', 3, id);
    b.rect(X + (f > 0 ? 3 : -3), hy - 4, 2, 2, 'fire', 5, id, 1);      // his headlamp
  }

  // ======================================================================================================
  // the giant's head, each frame: breathing, his face, his cap, his eye when he wakes
  // ======================================================================================================
  function drawHead(b, sim, t, sw, lift, st) {
    const H0 = R.head, cx = H0.cx, cy = H0.cy - lift, rx = H0.rx + sw, ry = H0.ry + sw, Y = (yy) => yy + oy;
    const lx = -0.62, ly = -0.55;      // the lamp is up and to his left
    const skinShade = (nx, ny) => { const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = nx * lx + ny * ly + 0.45 * z; return l > 0.62 ? 5 : l > 0.3 ? 4 : l > -0.05 ? 3 : l > -0.4 ? 2 : 1; };
    // the jaw and chin, then the skull, so the face has a front
    b.ell(cx - 38, Y(cy + 34), 28, 20, 'skin', (px, py, nx, ny) => skinShade(nx * 0.7 - 0.3, ny * 0.6 + 0.3));      // the chin sits back behind the nose, where the rules have it
    b.ell(cx, Y(cy), rx, ry, 'skin', (px, py, nx, ny) => skinShade(nx, ny));
    // stubble: the jaw a step darker, a clean edge
    darken(b, cx - 82, Y(cy + 36 - lift * 0) - 0, cx + 10, Y(cy + 56), 1, (x, y) => { const fy = y - oy - cy, fx = x - cx; return b.R[y * W + x] === rk.skin && fy > 30 - (fx + 60) * 0.12 && fx < 4; });
    // the cheek
    b.ell(cx - 36, Y(cy + 18), 10, 6, 'blush', (px, py, nx, ny) => (nx * nx + ny * ny > 0.55 ? -9 : 3));
    // the nose: a big soft one, and its nostril (wider as he breathes in)
    b.ell(cx - 58, Y(cy - 1), 8, 13, 'skin', (px, py, nx, ny) => skinShade(nx * 0.6 - 0.3, ny * 0.5 - 0.3));
    b.ell(cx - 65, Y(cy + 14), 12.5, 12, 'skin', (px, py, nx, ny) => skinShade(nx * 0.85 - 0.1, ny * 0.85));
    b.ell(cx - 57, Y(cy + 21), 6, 4, 'skin', (px, py, nx, ny) => (ny < 0 ? -9 : 2));
    b.ell(cx - 70, Y(cy + 21), 3 + st.nostril, 1.6 + st.nostril * 0.4, 'skin', 0);
    // the mouth, a little open while he breathes out
    b.line(cx - 58, Y(cy + 39), cx - 38, Y(cy + 38), 'skin', 1, 1); b.line(cx - 57, Y(cy + 40), cx - 42, Y(cy + 40), 'blush', 2, 1);
    if (st.out) b.rect(cx - 57, Y(cy + 38), 9, 2, 'ink', 1);
    // the ear, with its fold
    b.ell(cx + 14, Y(cy + 4), 9, 14, 'skin', (px, py, nx, ny) => (nx * nx + ny * ny > 0.62 ? (nx < 0 ? 4 : 3) : ny < 0 ? 4 : 3));
    b.ell(cx + 16, Y(cy + 6), 4, 8, 'skin', (px, py, nx, ny) => (nx < -0.3 ? 1 : 2));
    // hair at the back and a sideburn
    b.ell(cx + 32, Y(cy - 10), 26, 30, 'wood', (px, py, nx, ny) => (px < cx + 22 || ny > 0.6 ? -9 : nx * nx + ny * ny > 0.75 ? 2 : 3));
    b.ell(cx + 4, Y(cy - 2), 3.5, 10, 'wood', (px, py, nx, ny) => (ny > 0.5 ? -9 : 3));
    // the nightcap: stripes round his head, a rolled brim, the tip down his back with a bobble
    const capTop = (px) => cy - ry * Math.sqrt(Math.max(0, 1 - ((px - cx) / rx) * ((px - cx) / rx)));
    for (let px = Math.max(0, cx - 58); px < W; px++) {
      const yt = capTop(px), yb = cy - 22 + (px - cx) * 0.22; if (yb <= yt) continue;
      for (let py = Math.floor(yt); py <= Math.ceil(yb); py++) { const fy = Y(py); if (fy < 0 || fy >= b.H) continue;
        const i = fy * W + px, band = py > yb - 3; const nx = (px - cx) / rx, ny = (py - cy) / ry, sh = skinShade(nx, ny);
        if (band) { b.R[i] = rk.cream; b.S[i] = py > yb - 1 ? 2 : Math.max(2, sh - 1); }
        else { const st2 = Math.floor((px * 0.55 + py * 0.85) / 6) & 1; b.R[i] = st2 ? rk.red : rk.cream; b.S[i] = st2 ? Math.max(1, sh - 1) : Math.max(2, sh - 1); }
        b.EM[i] = 0; b.ID[i] = 0; } }
    const tipY = cy - 30 + Math.round(st.bob);
    HD.tube(b, cx + 40, Y(cy - 44), W + 6, Y(tipY), 10, 5, 'red', 2, 0);
    b.ell(cx + 30, tipY + 2 + oy - 0, 5.5, 5.5, 'cream', (px, py, nx, ny) => (nx * lx + ny * ly > 0.2 ? 5 : 3));
    // the brow and the eye: shut, twitching when he stirs, a slit near waking, wide open awake
    const ex = cx - 48, ey = cy - 12;
    const browUp = st.awake ? 4 : st.twitch, browA = st.awake ? 0.25 : 0;
    for (let k = 0; k < 30; k++) { const xx = ex - 13 + k, yy = ey - 13 - browUp - Math.round(Math.sin(k / 29 * Math.PI) * 3) + Math.round((k - 15) * browA * 0.3); b.rect(xx, Y(yy), 1, 4, 'wood', k > 3 && k < 26 ? 3 : 2); }
    if (st.open > 0) {
      const oh = Math.max(1, Math.round(12 * st.open)), ew = 16;
      b.ell(ex, Y(ey - 1), ew + 2, oh + 2, 'skin', 1);      // the socket, dark round the eye
      b.ell(ex, Y(ey - 1), ew, oh, 'white', (px, py, nx, ny) => (ny < -0.45 ? 3 : nx > 0.6 ? 3 : 5), 0, 1);
      if (st.open > 0.6) { [[ex + 9, ey - 3, ex + 15, ey - 1], [ex + 8, ey + 4, ex + 14, ey + 3], [ex - 11, ey + 3, ex - 15, ey + 1], [ex - 10, ey - 5, ex - 14, ey - 4]].forEach(([a0, b0, a1, b1]) => b.line(a0, Y(b0), a1, Y(b1), 'red', 3, 1, 0, 1)); }
      const ix = ex - 3 + Math.round(st.lookX * 5), iy = ey - 1 + Math.round(st.lookY * 3), ir = 7.5;
      b.top = Y(ey - 1 - oh); b.clip = Y(ey - 1 + oh) + 1;
      b.ell(ix, Y(iy), ir, ir, 'velvet', (px, py, nx, ny) => (nx * nx + ny * ny > 0.72 ? 1 : ny < -0.2 ? 4 : 3), 0, 1);
      b.ell(ix, Y(iy), 3.2, 3.6, 'ink', 0, 0, 1); b.rect(ix + 2, Y(iy - 4), 3, 3, 'white', 5, 0, 1); b.put(ix - 3, Y(iy + 3), 'white', 4, 0, 1);
      b.top = 0; b.clip = 0;
      b.line(ex - ew, Y(ey - 1 - oh), ex + ew, Y(ey - 1 - oh), 'skin', 1, 2);      // the lid, pulled right up
    } else {
      // the lid, and its lashes curving down
      b.ell(ex, Y(ey - 2), 12, 7, 'skin', (px, py, nx, ny) => (ny > 0.5 ? 2 : nx < -0.2 ? 4 : 3));
      for (let k = 0; k <= 24; k++) { const xx = ex - 12 + k, yy = ey + 3 + Math.round(Math.sin(k / 24 * Math.PI) * 2.5); b.put(xx, Y(yy), 'ink', 1); if (k % 4 === 1) b.put(xx - 1, Y(yy + 1), 'ink', 1); }
      if (st.slit) { b.rect(ex - 7, Y(ey + 3), 14, 1, 'white', 4); b.rect(ex - 3, Y(ey + 3), 3, 1, 'ink', 0); }
    }
  }

  // the lamp never moves, so its light (the cone onto the table, the glow round the bulb, the warm room) is worked out once per screen size
  function lampLight(fl) {
    const L = R.lamp, b = { W, H: VH, L: new Float32Array(W * VH), top: 0, light: null };
    const tmp = HD.Buf(W, VH); tmp.L.fill(0);
    cone(tmp, L.cx, L.y1 - 2 + oy, 196, 3.3 - fl, 1.02); tmp.light(L.cx, L.y1 + oy, 60, 1.2); glow(tmp, L.cx, L.y1 + 10 + oy, 330, 262, 2.6 - fl * 0.4);
    b.L.set(tmp.L); return b.L;
  }

  // the room the lamp does not reach is a step lighter than it is drawn, so the night stays readable on a phone (research, 8 Dec 2026: players of
  // dark games on phones report they cannot see); only walls, wood and floor, never the window or what gives light
  function liftCold(b, L) {
    const keep = new Set([r('plaster'), r('wood'), r('plank'), r('navy')]);
    for (let i = 0; i < b.R.length; i++) { if (L[i] >= 0.7 || b.EM[i] === 1 || !keep.has(b.R[i])) continue; if (b.S[i] < 5) b.S[i] += 1; }
  }

  // ======================================================================================================
  // the frame
  // ======================================================================================================
  function newFx(sim) { return { sim, scatter: null, t: -1, landT: -9, dust: [], motes: [], prevLand: 0, flapUntil: -9, lampRattle: 0, clothes: 0, moth: { x: 200, y: 330, a: 0 }, wakeT: -1 }; }

  function frame(sc, ctx) {
    if (!U) { U = window.THRules; K = U.K; IT = U.ITEMS; R = U.ROOM; LG = U.LEDGE; rk = {}; ['rock', 'porcel', 'white', 'gold', 'red', 'ink', 'sp4', 'cream', 'wood', 'skin', 'skinB', 'velvet', 'plank', 'dust', 'fire'].forEach((n) => { rk[n] = r(n); }); }
    const sim = sc.sim, p = sim.p, t = sc.clock, over = sc.state !== 'playing', e = sc.endT, fixed = window.Studio.fixed;
    if (!NB || VH !== sc.H) { VH = sc.H; NB = HD.Buf(W, VH); img = ctx.createImageData(W, VH); o32 = new Uint32Array(img.data.buffer); bgKey = ''; }
    oy = sc.OY;
    const key = VH + '|' + oy; if (key !== bgKey) { bgKey = key; BG = buildBG(); LT = [lampLight(0), lampLight(0.25)]; liftCold(BG, LT[0]); }
    if (!FX || FX.sim !== sim) FX = newFx(sim);
    const fx = FX, dt = fx.t < 0 ? 0 : clamp(t - fx.t, 0, 0.05); fx.t = t;
    const b = NB, Y = (y) => Math.round(y) + oy, dawnU = Math.min(1, sim.t / K.NIGHT), meter = sim.meter(), br = sim.breath();
    HD.copyWin(b, BG, 0, 0);
    const fl = hash(Math.floor(t * 7), 3) > 0.86 ? 1 : 0; b.L.set(LT[fl]);      // the lamp's light, now and then a flicker

    // ---- the window: stars that fade toward dawn, the moon going down
    const WX0 = 10, WX1 = 88, WY0 = 116, WY1 = 286;
    for (let i = 0; i < 26; i++) { const sx = WX0 + 2 + Math.floor(hash(i, 4) * (WX1 - WX0 - 4)), sy = WY0 + 2 + Math.floor(hash(i, 5) * 120), bri = hash(i, 6); if (bri < dawnU * 1.3 || (sx >= 47 && sx <= 51) || (sy >= 195 && sy <= 199)) continue; if (Math.sin(t * (1.3 + bri * 2) + i) < -0.85) continue; b.put(sx, Y(sy), 'white', bri > 0.7 ? 5 : 4, 0, 1); }
    { const mx = 66 - dawnU * 30, my = 150 + dawnU * 120; if (my < WY1 - 4) { b.top = Y(WY0); b.clip = Y(WY1);
      b.ell(mx, Y(my), 10, 10, 'cream', (px, py, nx, ny) => (nx * 0.6 - ny * 0.7 < -0.45 ? 3 : 4), 0, 1);
      [[-3, -2, 2.4], [2, 3, 3], [4, -4, 1.6]].forEach(([dx, dy, rr]) => b.ell(mx + dx, Y(my + dy), rr, rr, 'cream', 3, 0, 1));
      b.rect(48, Y(WY0), 3, WY1 - WY0, 'wood', 2); b.rect(WX0, Y(196), WX1 - WX0, 3, 'wood', 2); b.top = 0; b.clip = 0; } }

    // ---- the clock: three o'clock at the start, six at dawn; its pendulum
    { const CX = 236, CY = 136, hr = (3 + 3 * dawnU) / 12 * TAU, mn = (dawnU * 3 % 1) * TAU;
      b.line(CX, Y(CY), CX + Math.sin(hr) * 10, Y(CY - Math.cos(hr) * 10), 'ink', 0, 2); b.line(CX, Y(CY), CX + Math.sin(mn) * 15, Y(CY - Math.cos(mn) * 15), 'ink', 1, 1); b.rect(CX - 1, Y(CY - 1), 2, 2, 'gold', 4);
      const pa = Math.sin(t * Math.PI) * 0.32, px = CX + Math.sin(pa) * 44, py = CY + 24 + Math.cos(pa) * 44;
      b.top = Y(CY + 32); b.clip = Y(CY + 94); b.line(CX, Y(CY + 24), px, Y(py), 'gold', 3, 1); b.ell(px, Y(py), 5, 5, 'gold', (qx, qy, nx, ny) => (nx * 0.6 - ny * 0.7 > 0.2 ? 5 : 3)); b.top = 0; b.clip = 0; }

    // ---- the giant's head: breathing, stirring, waking
    const swell = br.k === 'in' ? br.u * 2.2 : br.k === 'out' ? (1 - br.u) * 2.2 : 0, aw = sim.awake ? clamp(sim.wt / 0.9, 0, 1) : 0, lift = sim.awake ? Math.round(clamp((sim.wt - 0.5) / 0.8, 0, 1) * 24) : 0;
    const hs = { nostril: br.k === 'in' ? Math.round(br.u * 1.5) : 0, out: br.k === 'out', bob: swell * 0.8 + Math.sin(t * 1.3) * 0.8, awake: sim.awake, twitch: !sim.awake && meter > 60 && Math.sin(t * (meter > 80 ? 19 : 8)) > 0.4 ? 1 : 0,
      slit: !sim.awake && meter > 88 && Math.sin(t * 4.2) > 0.55, open: aw, lookX: clamp((p.x - 276) / 120, -1, 0.3), lookY: clamp((p.y - 420) / 160, -0.6, 1) };
    drawHead(b, sim, t, Math.round(swell), lift, hs);

    // ---- the lamp: its cord, its shade, a rattle when the tower hits it; its light
    { const L = R.lamp, rat = fx.lampRattle > 0 ? Math.round(Math.sin(t * 60) * 1.4) : 0; if (sc.lampKick) { fx.lampRattle = 0.3; sc.lampKick = 0; } fx.lampRattle -= dt;
      b.line(L.cx, Y(R.ceil), L.cx + rat, Y(L.y0 - 4), 'ink', 1, 1);
      b.rect(L.cx - 4 + rat, Y(L.y0 - 5), 9, 5, 'gold', (px, py) => (px < L.cx + rat ? 4 : 2));
      b.poly([[L.x0 + 11 + rat, Y(L.y0)], [L.x1 - 11 + rat, Y(L.y0)], [L.x1 + rat, Y(L.y1)], [L.x0 + rat, Y(L.y1)]], 'enamel', (px, py) => (py > Y(L.y1) - 2 ? 1 : px < L.cx + rat - 6 ? 4 : px > L.cx + rat + 9 ? 2 : 3));
      b.rect(L.x0 + rat, Y(L.y1) - 1, L.x1 - L.x0, 1, 'enamel', 5);
      b.ell(L.cx + rat, Y(L.y1 + 2), 6, 4, 'fire', (px, py, nx, ny) => (ny < 0 ? 5 : 4), 0, 1);
      b.light(R.nose.x + 22, Y(R.nose.y + 8 - lift), 112, 1.35 - fl * 0.1);      // the lit table throws the lamp's warmth up onto his face (the cone, the bulb's glow and the warm room are in LT)
      // dust in its light
      for (let i = 0; i < 14; i++) { const u = (t * (0.05 + hash(i, 9) * 0.06) + hash(i, 8)) % 1, x = Math.round(L.cx - 34 + hash(i, 7) * 68 + Math.sin(t * 0.7 + i) * 6 + (u - 0.5) * (u * 40)), y = Math.round(L.y1 + 8 + u * 110); if (b.R[Y(y) * W + x] !== undefined) b.put(x, Y(y), 'cream', 3, 0, 1); }
      // a moth round the bulb
      const mth = fx.moth; mth.a += dt * 3.1; const mx = L.cx + Math.cos(mth.a) * 16 + Math.sin(mth.a * 2.3) * 5, my = L.y1 + 4 + Math.sin(mth.a * 1.7) * 7; b.put(mx, Y(my), 'cream', 4, 0, 1); b.put(mx + (Math.floor(t * 20) & 1 ? 1 : -1), Y(my - 1), 'cream', 3, 0, 1);
    }
    // the little lantern in the hole: home, with its name over it (gold once you carry something) and an arrow to it on the floor
    b.light(8, Y(R.floor - 13), 22, 2.2);
    { const has = sim.st.items.length > 0 && !over; HD.btext(b, 'HOME', 15, Y(R.floor - 46), has ? 'gold' : 'cream', has ? 5 : 3, 'c');
      if (has && p.on === 'floor' && p.x < 90 && Math.sin(t * 6) > -0.3) { const ax = 36 + Math.round(Math.sin(t * 6) * 2); b.poly([[ax, Y(R.floor - 19)], [ax + 7, Y(R.floor - 25)], [ax + 7, Y(R.floor - 13)]], 'gold', 5, 0, 1); b.rect(ax + 7, Y(R.floor - 21), 6, 4, 'gold', 5, 0, 1); } }

    // ---- the clothesline: it sags under you and bounces; two socks on pegs swing with it
    { const rp = R.rope; let px0 = rp.x0, py0 = sim.top('rope', rp.x0);
      for (let x = rp.x0 + 1; x <= rp.x1; x++) { const y = sim.top('rope', x); b.line(px0, Y(py0), x, Y(y), 'rope', 4, 1); px0 = x; py0 = y; }
      const sway = clamp(sim.rope.v * 0.04, -3, 3);
      [[0.3, 'sp1'], [0.66, 'sp2']].forEach(([u, ramp], k) => { const x = Math.round(rp.x0 + (rp.x1 - rp.x0) * u), y = Math.round(sim.top('rope', x)), sx = Math.round(sway * (k ? -1 : 1));
        b.rect(x - 1, Y(y - 2), 3, 4, 'wood', 4);
        b.rect(x - 3 + sx, Y(y + 2), 6, 9, ramp, (px, py) => ((py - Y(y + 2)) % 4 === 3 ? 2 : px < x ? 4 : 3)); b.rect(x - 3 + sx + (k ? -3 : 0), Y(y + 10), 9, 4, ramp, (px, py) => (py === Y(y + 13) ? 2 : 3)); });
      b.rect(rp.x0 - 1, Y(rp.y0 - 2), 3, 3, 'gold', 3); b.rect(rp.x1 - 1, Y(rp.y1 - 2), 3, 3, 'gold', 3); }

    // ---- things lying about, falling, or broken
    let iid = 40;
    for (const Lo of sim.loose) {
      if (sim.inStack(Lo.id)) continue;
      const I = IT[Lo.id];
      if (Lo.broken) { const x = Math.round(Lo.x), y = Math.round(Lo.y); [[-8, 0, 3], [-3, -1, 2], [2, 0, 4], [6, -1, 2], [-5, 0, 2]].forEach(([dx, dy, w], k) => b.rect(x + dx, Y(y - 1 + dy), w, 1 + (k & 1), k % 2 ? 'porcel' : 'white', k % 2 ? 3 : 4)); continue; }
      const id = iid++, walk = Lo.id === 'chicken' && Lo.rest && !sim.over ? Math.floor(Lo.x / 3) & 3 : undefined;
      drawItem(b, Lo.id, Lo.x, Lo.y - I.h / 2 - (walk !== undefined ? 1 : 0), Lo.rest ? 0 : (Lo.rot || 0), id, { face: Lo.id === 'chicken' ? (Lo.rest ? Lo.wdir : (Lo.vx < 0 ? -1 : 1)) : 1, walk, flap: Lo.id === 'chicken' && !Lo.rest && Math.floor(t * 14) & 1 });
      ring1(b, id);
      if (Lo.rest && !over) { const w = String(I.val), x = Math.round(Lo.x), y = Math.round(Lo.y - I.h - 10); HD.btext(b, w, x, Y(y), 'gold', 4, 'c'); }
      // loot glints: a little star on what shines, now and then
      if (Lo.rest && !over && Lo.id !== 'chicken' && Lo.id !== 'pillow') { const gl = (t * 0.5 + hash(I.val, I.w)) % 1; if (gl < 0.15) { const big = gl > 0.04 && gl < 0.11, gx = Math.round(Lo.x + I.w * 0.24), gy = Y(Lo.y - I.h * 0.78); b.rect(gx - (big ? 2 : 1), gy, big ? 5 : 3, 1, 'white', 5, 0, 1); b.rect(gx, gy - (big ? 2 : 1), 1, big ? 5 : 3, 'white', 5, 0, 1); } }
    }

    // ---- the thief and his tower
    const g = sim.geom(), st = sim.st, carry = st.items.length > 0, sliding = st.slideOn.some(Boolean);
    if (sc.landed.length) fx.landT = t;
    const showThief = !sim.caught && !(sim.escaped && e > 0.35);
    if (showThief) {
      const walk = p.on && Math.abs(p.vx) > 5 ? Math.floor(p.phase * 2) & 3 : -1;
      drawThief(b, p.x, p.y, { face: p.face, walk, air: !p.on, carry, squash: t - fx.landT < 0.12, brace: sliding }, 20);

      ring1(b, 20);
      const flapping = sim.chick && t - (sc.flapT || -9) < 0.3;
      g.forEach((q, k) => {
        const id = 30 + k;
        drawItem(b, q.id, q.cx, q.cy, st.th, id, { face: sim.chick.face, tell: q.id === 'chicken' && sim.chick.tell, flap: q.id === 'chicken' && flapping });
        if (st.slideOn[q.j]) { const on = Math.floor(t * 12) & 1; ring1(b, id, on ? 'red' : 'gold', 5); if (b.box[id]) b.box[id] = [b.box[id][0] - 1, b.box[id][1] - 1, b.box[id][2] + 1, b.box[id][3] + 1]; ringAround(b, id, on ? 'red' : 'gold', on ? 4 : 5); }      // a thing that slides: a blinking frame two pixels wide
        else ring1(b, id, 'ink', 0);
      });
      heroLight(b, 20, 35, 1.45, 2.2);      // his headlamp lights him and his tower, and only them
    }
    // standing on a thing to take it: a ring fills round it; pushing into the hole: the same
    if (p.takeId && p.takeT > 0 && !over) { const Lo = sim.loose.find((o) => o.id === p.takeId); if (Lo) { const cyy = Lo.y - IT[Lo.id].h / 2, rr = IT[Lo.id].w / 2 + 5, n = 28, k1 = Math.ceil(n * p.takeT / K.TAKE); for (let k = 0; k < k1; k++) { const a = -Math.PI / 2 + k / n * TAU; b.rect(Math.round(Lo.x + Math.cos(a) * rr), Y(cyy + Math.sin(a) * rr), 2, 2, 'gold', 5, 0, 1); } } }
    if (p.leaveT > 0 && !over) { const n = 24, k1 = Math.ceil(n * p.leaveT / R.leave); for (let k = 0; k < k1; k++) { const a = -Math.PI / 2 + k / n * TAU; b.rect(Math.round(13 + Math.cos(a) * 15), Y(R.floor - 20 + Math.sin(a) * 15), 2, 2, 'gold', 5, 0, 1); } }
    // the lesson "stand still on it to take it": an arrow bobs over the nearest thing
    if (sc.lesson() === 'take' && !over) { let near = null, nd = 1e9; for (const Lo of sim.loose) { if (Lo.broken || !Lo.rest || sim.inStack(Lo.id)) continue; const d = Math.abs(Lo.x - p.x) + (Lo.on === (p.on || 'floor') ? 0 : 400); if (d < nd) { nd = d; near = Lo; } }
      if (near) { const ax = Math.round(near.x), ay = near.y - IT[near.id].h - 25 - Math.round(Math.abs(Math.sin(t * 5)) * 4); b.rect(ax - 1, Y(ay), 3, 7, 'gold', 5, 0, 1); b.poly([[ax - 5, Y(ay + 7)], [ax + 6, Y(ay + 7)], [ax + 0.5, Y(ay + 13)]], 'gold', 5, 0, 1); } }
    // before the first move: who you are
    if (!sc.armed && !over && Math.sin(t * 6) > -0.5) { HD.btext(b, 'YOU', Math.round(p.x), Y(p.y - K.PH - 16), 'gold', 5, 'c'); b.poly([[p.x - 4, Y(p.y - K.PH - 7)], [p.x + 5, Y(p.y - K.PH - 7)], [p.x + 0.5, Y(p.y - K.PH - 3)]], 'gold', 5, 0, 1); }
    // the lamp's line: how tall can pass under it, shown while you walk the table with a tall tower
    if (p.on === 'table' && !over && sim.height() > 30) { const L = R.lamp, clear = LG.table.y - L.y1, tall = K.PH + sim.height(), x0 = L.x0 - 18, x1 = L.x1 + 18, yy = Y(L.y1 + 1);
      if (tall >= clear) { b.rect(x0, yy, x1 - x0, 2, 'red', Math.sin(t * 10) > 0 ? 5 : 4, 0, 1); [x0 - 5, x1 + 4].forEach((cx2) => { for (let k = -3; k <= 3; k++) { b.rect(cx2 + k, yy + k, 2, 1, 'red', 5, 0, 1); b.rect(cx2 + k, yy - k, 2, 1, 'red', 5, 0, 1); } }); }      // too tall: a solid bar with a cross at each end (so not by colour alone)
      else for (let x = x0; x < x1; x += 4) b.rect(x, yy, 2, 1, 'cream', 3, 0, 1); }

    // ---- his breath across the table: streaks of mist
    if (br.k === 'out' && !sim.awake) { const nx = R.nose.x - 4, ny = R.nose.y + 6; for (let i = 0; i < 9; i++) { const u = ((t * 1.6 + i * 0.29) % 1), x = Math.round(nx - u * (K.WREACH - 30)), y = Math.round(ny + Math.sin(i * 2.1) * 22 * u + u * 34), len = Math.round(5 + 8 * (1 - u)); if (u > br.w + 0.25) continue; b.rect(x - len, Y(y), len, 1, 'white', u < 0.4 ? 4 : 3, 0, 1); } }
    else if (br.k === 'in' && br.u > 0.2 && !sim.awake) { for (let i = 0; i < 5; i++) { const u = 1 - ((t * 1.2 + i * 0.21) % 1); b.put(R.nose.x - 6 - u * 60, Y(R.nose.y + 8 + Math.sin(i * 1.7) * 16 * u + u * 18), 'white', 3, 0, 1); } }
    // Zzz while he sleeps deeply: fewer the nearer he is to waking
    if (!sim.awake) { const zN = meter < 40 ? 3 : meter < 70 ? 2 : meter < 88 ? 1 : 0; for (let i = 0; i < zN; i++) { const u = (t * 0.35 + i / 3) % 1; zed(b, Math.round(R.head.cx + u * 18 + i * 3), Y(R.head.cy - R.head.ry - 2 - u * 26), 5 + 2 * Math.floor(u * 3), u < 0.6 ? 5 : u < 0.85 ? 4 : 3); } }

    // ---- awake: his hand, its shadow where it will come down
    const hd = sim.hand;
    if (hd) {
      if (hd.st === 'wind') { const u = clamp(hd.t / K.WIND_UP, 0, 1), sy = Y(hd.sy); darken(b, Math.round(hd.sx - K.REACH), sy - 4, Math.round(hd.sx + K.REACH), sy + 1, u > 0.5 ? 2 : 1, (x, y) => { const nx = (x - hd.sx) / K.REACH, ny = (y - sy + 1.5) / 4; return nx * nx + ny * ny < 1; });
        const n = 26; for (let k = 0; k < n; k++) { if ((k + Math.floor(t * 18)) % 3 === 0) continue; const a = k / n * TAU; b.rect(Math.round(hd.sx + Math.cos(a) * K.REACH), Math.round(sy - 1 + Math.sin(a) * 4), 2, 1, 'red', 5, 0, 1); } }
      const grab = sim.caught, liftU = grab ? clamp((e - 0.18) / 0.45, 0, 1) : 0, up = liftU * liftU * (3 - 2 * liftU) * clamp(hd.sy - 14 - 271, 0, 46);      // lifted, but never up behind the end card
      const shk = grab && e > 0.75 && e < 1.6 ? Math.round(Math.sin(t * 34) * 2) : 0;
      const hy = (hd.st === 'wind' ? hd.y - 16 * clamp(hd.t / K.WIND_UP, 0, 1) : hd.y) - up, hx = hd.x + shk, slam = hd.st === 'slam' && !grab, wind = hd.st === 'wind';
      // caught: what was on your back flies off (a picture only: the night is over)
      if (grab) {
        if (!fx.scatter) fx.scatter = sim.geom().map((q, k) => ({ id: q.id, x: q.cx, y: q.cy, vx: (k % 2 ? 1 : -1) * (50 + hash(k, 21) * 90), vy: -150 - hash(k, 22) * 110, rot: sim.st.th, spin: (k % 2 ? 1 : -1) * (4 + hash(k, 23) * 5), rest: false }));
        fx.scatter.forEach((q, k) => {
          if (!q.rest) { const hh = IT[q.id].h / 2, y0 = q.y + hh; q.vy += (q.id === 'chicken' ? 300 : 800) * dt; q.x = clamp(q.x + q.vx * dt, 14, 232); q.y += q.vy * dt; q.rot += q.spin * dt;
            if (q.vy > 0) for (const l of R.ledges) { if (q.x < l.x0 || q.x > l.x1 || y0 > l.y + 0.5 || q.y + hh < l.y) continue;      // it comes down on whatever is under it
              q.y = l.y - hh; if (q.vy > 120 && q.id !== 'vase') { q.vy *= -0.35; q.vx *= 0.5; q.spin *= 0.4; } else { q.rest = true; q.rot = 0; } break; } }
          if (q.id === 'vase' && q.rest) { [[-8, 0, 3], [-3, -1, 2], [2, 0, 4], [6, -1, 2]].forEach(([dx, dy, w], j) => b.rect(Math.round(q.x) + dx, Y(q.y + IT.vase.h / 2 - 1 + dy), w, 1 + (j & 1), j % 2 ? 'porcel' : 'white', j % 2 ? 3 : 4)); return; }
          drawItem(b, q.id, q.x, q.y, q.rot, 70 + k, { face: q.vx < 0 ? -1 : 1, flap: q.id === 'chicken' && !q.rest && Math.floor(t * 14) & 1 }); ring1(b, 70 + k);
        });
      }
      // the arm: his shoulder is off the right edge; an elbow; the wrist, in a cream cuff
      const wx = hx + 19, wy = hy - 11, sx2 = W + 16, sy2 = 456 - lift, ex2 = (wx + sx2) / 2 + 8, ey2 = Math.min(wy, sy2) - 30, al = hyp(ex2 - wx, ey2 - wy) || 1, ax = (ex2 - wx) / al, ay = (ey2 - wy) / al;
      HD.tube(b, ex2, Y(ey2), sx2, Y(sy2), 17, 21, 'flannel', 2, 9);
      HD.tube(b, wx + ax * 8, Y(wy + ay * 8), ex2, Y(ey2), 14, 17, 'flannel', 2, 9);
      HD.tube(b, wx + ax * 2, Y(wy + ay * 2), wx + ax * 7, Y(wy + ay * 7), 15, 15, 'cream', 1, 9);
      if (grab) {
        // your legs, kicking, out of the bottom of his fist
        const kick = Math.round(Math.sin(t * 17) * 3), ly = hy + 15;
        HD.tube(b, hx - 3, Y(ly), hx - 4 + kick, Y(ly + 11), 1.8, 1.6, 'ink', 2, 21); HD.tube(b, hx + 3, Y(ly), hx + 4 - kick, Y(ly + 11), 1.8, 1.6, 'ink', 2, 21);
        b.rect(Math.round(hx - 7 + kick), Y(ly + 11), 5, 2, 'ink', 1, 21); b.rect(Math.round(hx + 2 - kick), Y(ly + 11), 5, 2, 'ink', 1, 21); ring1(b, 21, 'cream', 3);
        // the fist: the back of the hand, four curled fingers, the thumb across them
        b.ell(hx, Y(hy + 1), 22, 16, 'skin', (px, py, nx, ny) => (ny < -0.35 ? 4 : ny > 0.55 ? 2 : 3), 9);
        for (let k = 0; k < 4; k++) { const kx = hx - 15 + k * 10; b.ell(kx, Y(hy + 11), 5.6, 6, 'skin', (px, py, nx, ny) => (ny < -0.2 ? 4 : nx > 0.55 ? 2 : 3), 9); b.rect(Math.round(kx + 5), Y(hy + 8), 1, 7, 'skin', 1, 9); }
        HD.tube(b, hx - 21, Y(hy + 3), hx - 4, Y(hy + 12), 5.2, 4.6, 'skin', 3, 9); b.rect(Math.round(hx - 6), Y(hy + 10), 4, 3, 'cream', 4, 9);
      } else {
        // the open hand, palm down: knuckles, four fingers with a joint and a nail each, the thumb
        const len = slam ? 8 : wind ? 16 : 13, spread = wind ? 2.2 : slam ? 1.2 : 0.4;
        b.ell(hx, Y(hy), 25, 15, 'skin', (px, py, nx, ny) => (ny < -0.35 ? 4 : ny > 0.6 ? 2 : 3), 9);
        for (let k = 0; k < 4; k++) {
          const kx = hx - 17 + k * 11.5, tx = kx + (k - 1.5) * spread, ty = hy + 7 + len;
          HD.tube(b, kx, Y(hy + 7), tx, Y(ty), 4.6, 4, 'skin', k === 3 ? 2 : 3, 9);
          b.ell(kx, Y(hy + 7), 4.8, 3.6, 'skin', (px, py, nx, ny) => (ny < 0 ? 5 : 4), 9);      // the knuckle
          b.rect(Math.round((kx + tx) / 2 - 3), Y(hy + 7 + len * 0.52), 6, 1, 'skin', 1, 9);      // the joint
          b.rect(Math.round(tx - 2), Y(ty + 1), 4, 3, 'cream', 4, 9);      // the nail
        }
        HD.tube(b, hx - 21, Y(hy - 1), hx - 31, Y(hy + 9), 5.4, 4.6, 'skin', 3, 9); b.rect(Math.round(hx - 34), Y(hy + 9), 4, 3, 'cream', 4, 9);
      }
      ring1(b, 9);
      heroLight(b, 9, 9, 1.25, 2.4);      // his hand reads wherever it comes down, also in the dark under the table
    }

    // ---- dust where things land, shards of the vase, rings of noise, the worth of what you take
    sc.bits.forEach((q) => {
      if (q.kind === 'shard') { b.rect(Math.round(q.x), Y(q.y), 2, 2, q.c === 0 ? 'white' : 'porcel', q.c === 2 ? 2 : 4, 0, 0); return; }
      const u = q.t / 0.5; for (let k = 0; k < q.n; k++) { const a = Math.PI + (k / (q.n - 1)) * Math.PI, d = 3 + u * 16; b.rect(Math.round(q.x + Math.cos(a) * d * 1.5), Y(q.y - 2 + Math.sin(a) * d * 0.5), u < 0.5 ? 2 : 1, 1, 'dust', u < 0.5 ? 4 : 3, 0, 1); }
    });
    sc.rings.forEach((q) => { const u = q.t / 0.8, rr = 6 + u * (16 + q.n * 1.2), ramp = q.n > 30 ? 'red' : q.n > 12 ? 'gold' : 'cream', sh = u < 0.4 ? 5 : u < 0.7 ? 4 : 3; HD.ring(b, q.x, Y(q.y), rr, ramp, sh); if (q.n > 30) HD.ring(b, q.x, Y(q.y), rr - 2, ramp, sh - 1); });
    sc.pops.forEach((q) => HD.btext(b, q.s, clamp(Math.round(q.x), 22, 338), Y(q.y - 8 - q.t * 22), q.col === 'gold' ? 'gold' : 'cream', q.t < 0.6 ? 5 : 4, 'c', 2));

    // ---- awake: a red pulse round the edge of the screen
    if (sim.awake && !over) { const k = Math.sin(t * 9) > 0 ? 5 : 4, w2 = Math.sin(t * 9) > 0 ? 3 : 2; b.rect(0, 28, w2, VH - 28, 'red', k, 0, 1); b.rect(W - w2, 28, w2, VH - 28, 'red', k, 0, 1); b.rect(0, VH - w2, W, w2, 'red', k, 0, 1); }
    // ---- the top strip: what is on your back, how near he is to waking, best, retry
    const best = sc.best();
    b.rect(0, 0, W, 27, 'ink', 1, 0, 1); b.rect(0, 27, W, 1, 'gold', 1, 0, 1);
    { const has = carry && !sim.caught; HD.btext(b, 'ON YOUR BACK', 7, 3, 'cream', 3, 'l'); const w = HD.btext(b, String(sim.caught ? 0 : sim.worth()), 7, 12, has ? 'gold' : 'cream', has ? 5 : 3, 'l', 2); if (best >= 0) HD.btext(b, 'BEST ' + best, 7 + w + 9, 19, 'cream', 3, 'l'); }
    { const mx = 150, mw = 104, my = 9, dw = Math.round(mw * Math.min(1, sim.dawn() / 100)), nw = sim.awake ? mw : Math.round(mw * Math.min(1, (sim.dawn() + sim.z) / 100));
      b.rect(mx - 1, my - 1, mw + 2, 10, 'ink', 3, 0, 1); b.rect(mx, my, mw, 8, 'ink', 0, 0, 1);
      b.rect(mx, my, nw, 8, sim.awake || meter > 80 ? 'red' : 'gold', sim.awake || meter > 80 ? 4 : 3, 0, 1); b.rect(mx, my, dw, 8, 'sky', 3, 0, 1);
      // a sleeping face at the left end, an open eye at the right
      b.ell(mx - 11, my + 4, 6, 6, 'skin', 4, 0, 1); b.line(mx - 14, my + 4, mx - 9, my + 4, 'ink', 1, 1, 0, 1);
      b.ell(mx + mw + 11, my + 4, 6, sim.awake ? 4 : 1.5, 'white', 5, 0, 1); if (sim.awake) b.ell(mx + mw + 10, my + 4, 2, 2, 'ink', 0, 0, 1);
      HD.btext(b, sim.awake ? 'AWAKE' : meter > 80 ? 'WAKING' : 'ASLEEP', mx + mw / 2, 19, sim.awake || meter > 80 ? 'red' : 'cream', sim.awake || meter > 80 ? 5 : 2, 'c'); }
    if (!fixed) { b.rect(305, 5, 49, 17, 'cream', 2, 0, 1); b.rect(306, 6, 47, 15, 'ink', 1, 0, 1); HD.btext(b, 'RETRY', 330, 10, 'cream', 4, 'c'); }

    // ---- a line of words, on the floor strip
    { const line = sc.line(); if (line && !over) { b.rect(0, 28, W, 24, 'ink', 1, 0, 1); b.rect(0, 52, W, 1, 'gold', 1, 0, 1); HD.btext(b, line, 180, 33, 'cream', 5, 'c', 2); } }
    // the thumb: where it went down, and how far it slid
    const sk = sc.stick;
    if (sk && !over) { HD.ring(b, sk.ax, sk.y + oy, 26, 'cream', 2); b.ell(sk.x, sk.y + oy, 7, 7, 'cream', 3, 0, 1); }
    // the start: the name over the room, until the first move
    if (!sc.armed && !over && !fixed && sc.plays === 1) { const ty = Y(60);
      b.rect(26, ty, 308, 106, 'ink', 1, 0, 1); b.rect(26, ty, 308, 2, 'gold', 4, 0, 1); b.rect(26, ty + 104, 308, 2, 'gold', 3, 0, 1);
      HD.btext(b, 'CHAPTER ONE: THE KITCHEN', 180, ty + 8, 'cream', 3, 'c'); bigSay('TOP HEAVY', 180, ty + 19, 34, 'gold');
      HD.btext(b, 'GRAB LOOT. CARRY IT HOME', 180, ty + 64, 'cream', 5, 'c', 2); HD.btext(b, 'DO NOT WAKE THE GIANT', 180, ty + 84, 'cream', 5, 'c', 2); }
    // the end card
    if (over) endCard(sc, sim, t, e, best);

    HD.resolve(b, null, o32, { night: 1, hour: HD.hourKeys(0.08 + 0.92 * dawnU, 'night'), vig: false });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const shx = sc.shake > 0 ? Math.round(Math.sin(t * 95) * sc.shake * 5) : 0;
    const RS = Math.round(ctx.canvas.width / W);
    if (RS <= 1) { if (shx) { ctx.fillStyle = '#140f1a'; ctx.fillRect(0, 0, W, VH); } ctx.putImageData(img, shx, 0); }
    else {
      // a computer window, where a game pixel is not a whole number of screen pixels: every game pixel is drawn as a block of RS x RS
      // (sharp), and the browser scales that down a little, smoothly. Letters stay crisp; drawn 1:1 and enlarged they blur
      if (!OC || OC.height !== VH) { OC = document.createElement('canvas'); OC.width = W; OC.height = VH; OX = OC.getContext('2d'); }
      OX.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false;
      if (shx) { ctx.fillStyle = '#140f1a'; ctx.fillRect(0, 0, W * RS, VH * RS); }
      ctx.drawImage(OC, shx * RS, 0, W * RS, VH * RS);
    }
  }

  function endCard(sc, sim, t, e, best) {
    const b = NB, u = clamp(e / 0.4, 0, 1); if (u < 0.3) return;
    const py = 92 + oy, ph = 156, gold = sim.escaped;      // high on the wall, so his face (and his open eye) stay in view under it
    b.rect(20, py, 320, ph, 'ink', 1, 0, 1); b.rect(20, py, 320, 2, gold ? 'gold' : 'red', 4, 0, 1); b.rect(20, py + ph - 2, 320, 2, gold ? 'gold' : 'red', 3, 0, 1);
    if (gold) {
      bigSay('HOME!', 180, py + 10, 30, 'gold');
      const ids = sim.st.items.map((it) => it.id), shown = Math.min(ids.length, Math.max(0, Math.floor((e - 0.5) / 0.22) + 1)), done = e > 0.5 + ids.length * 0.22 + 0.15;
      let sum = 0; for (let k = 0; k < shown; k++) sum += IT[ids[k]].val;
      HD.btext(b, 'YOU CARRIED OUT ' + sum, 180, py + 48, done ? 'gold' : 'cream', 5, 'c', 2);
      const w = ids.reduce((a, id) => a + IT[id].w + 6, -6); let x = 180 - w / 2;
      ids.forEach((id, k) => { if (k < shown) { const pop = k === shown - 1 && !done ? -3 : 0; drawItem(b, id, x + IT[id].w / 2, py - oy + 86 + pop, 0, 60 + k, { face: 1 }); ring1(b, 60 + k); } x += IT[id].w + 6; });
      heroLight(b, 60, 60 + ids.length, 1.7, 2.2);      // the haul on the card is lit as on your back, wherever the card hangs
      if (done) HD.btext(b, sim.haul >= 100 ? 'ALL SIX. A PERFECT NIGHT' : `BEST ${best} OF 100`, 180, py + 110, 'cream', 4, 'c');
    } else {
      bigSay('CAUGHT!', 180, py + 10, 30, 'red');
      HD.btext(b, wokeLine(sim), 180, py + 48, 'cream', 5, 'c', 2);
      HD.btext(b, sim.wokeBy === 'DAWN' ? 'GO HOME BEFORE THE SKY TURNS PINK' : 'WHAT FALLS MAKES NOISE. NEAR HIS EAR, MORE', 180, py + 74, 'cream', 4, 'c');
      HD.btext(b, `${sim.took} TAKEN  ${sim.fell} DROPPED${sim.smashed ? '  VASE SMASHED' : ''}`, 180, py + 94, 'cream', 3, 'c');
    }
    if (e > 1.2 && Math.sin(t * 5) > -0.4) HD.btext(b, sc.desk() ? 'SPACE OR CLICK TO RETRY' : 'TAP TO TRY AGAIN', 180, py + ph - 26, 'cream', 5, 'c', 2);
  }

  window.THPixel = { frame };
})();
