// Top Heavy, chapter one: the picture, look 2 (27 Dec 2026). A close-up that follows the thief: two pixels to one unit of the rules, so he is
// 32 x 52 pixels with a face, the six things are twice as large, and the sleeping giant's face fills half the screen when you creep past it.
// HD pixel art on the 360-wide grid (docs/visual-standard.md), every pixel drawn at its own size with shared/hd.js: nothing is an enlarged
// smaller picture. It reads the night (the rules' Sim in game.js and the page's marks) and never writes to them.
// The world (the room and what is under its floor, 360 x 700 units) is drawn once at 720 x 1400; the view is a window on it that follows him.
// Back to front: through the window (sky, moon, clouds, hills: a far layer that moves slower) | the room (built once) | the clock, the
// giant's head | the lamp, the clothesline, things lying about | the thief and his tower | the hand | breath, dust, shards, rings |
// his eye in a frame when he is out of view | strip, words, cards.
(function () {
  'use strict';
  const HD = window.HD, TAU = Math.PI * 2, hyp = Math.hypot, W = 360, Z = 2, HF = 700, BW = W * Z, BH = HF * Z, RI = HD.RI, hash = HD.hash;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- colours of our own ----------
  HD.addRamp('tealw', ['#1a2832', '#283a48', '#3a4e5c', '#646e78', '#948e78', '#d0c4a0']);      // the wall: old blue-grey plaster, steel blue in the dark; its light end leans to straw, so the lamp turns it sand and gold
  HD.addRamp('porcel', ['#0c1638', '#15255c', '#1f3b86', '#2d57b0', '#5687d8', '#a8c9f4']);      // the vase
  HD.addRamp('enamel', ['#0a1a12', '#12301e', '#1c482c', '#28623c', '#3a7e50', '#5a9e6a']);      // the lamp's shade
  HD.addRamp('navy', ['#0a1024', '#121c3a', '#1c2a52', '#28396a', '#384c84', '#4e64a0']);         // his pyjamas
  HD.addRamp('brick', ['#1c0e10', '#34181a', '#522624', '#743830', '#964e3e', '#b86a52']);        // bricks where the plaster has come off
  HD.addRamp('leather', ['#0e0808', '#1e1210', '#32201a', '#4a3024', '#664632', '#866044']);      // his boots

  let U = null, K = null, IT = null, R = null, LG = null, rk = null;      // the rules' numbers, read from game.js on the first frame
  let NB = null, img = null, o32 = null, VH = 0, BG = null, LT = null, HEADS = null, HS = null, FAR = null, FX = null, OC = null, OX = null;
  const cam = { x: 0, y: 0 };      // the view's upper left corner in world pixels
  const LAMP = { x: 184, y: 372 };      // the bulb
  const HO = { x: 240, y: 344, w: 124, h: 142 };      // the piece of the world the giant's head is drawn in (units)
  const WIN = { x0: 12, x1: 86, y0: 116, y1: 286 }, FOX = 72, FOY = 146;      // the window's panes (units); how far the far layer can slide behind them (pixels)
  const CLK = { x: 236, y: 131 };      // the middle of the clock's face
  const DEN = { x: 77, y: 675 };      // the candle in your den under the floor
  const SCN = { x: 300, y: 250 };      // the candle in the sconce over the high shelf (the foot of its flame)
  const SIL = { x: 72, y: 281 };      // the candle on the window sill
  const r = (n) => RI[n];
  const P8 = (ri, s) => ri * 8 + (s < 0 ? 0 : s > 5 ? 5 : s);      // a pixel of a shape: ramp and shade in one number (-1: nothing)

  // ---------- a pen: draws in the rules' units, two pixels to the unit, onto buffer b whose upper left is world pixel (ox, oy) ----------
  function pen(b, ox, oy) {
    const sf = (f) => (typeof f === 'function' ? (px, py, nx, ny) => f(px + ox, py + oy, nx, ny) : f);      // shade functions get world pixels
    return {
      b, ox, oy,
      rect(x, y, w, h, rm, s, id, em) { const xa = Math.round(x * Z), ya = Math.round(y * Z); b.rect(xa - ox, ya - oy, Math.round((x + w) * Z) - xa, Math.round((y + h) * Z) - ya, rm, sf(s), id || 0, em || 0); },
      ell(cx, cy, rx, ry, rm, s, id, em) { b.ell(cx * Z - ox, cy * Z - oy, rx * Z, ry * Z, rm, sf(s), id || 0, em || 0); },
      poly(pts, rm, s, id, em) { b.poly(pts.map((q) => [q[0] * Z - ox, q[1] * Z - oy]), rm, sf(s), id || 0, em || 0); },
      line(x0, y0, x1, y1, rm, s, t, id, em) { b.line(x0 * Z - ox, y0 * Z - oy, x1 * Z - ox, y1 * Z - oy, rm, s, t || 2, id || 0, em || 0); },
      tube(x0, y0, x1, y1, w0, w1, rm, base, id, rim, minL) { tube(b, x0 * Z - ox, y0 * Z - oy, x1 * Z - ox, y1 * Z - oy, w0 * Z, w1 * Z, rm, base, id || 0, rim, minL); },
      X: (v) => Math.round(v * Z) - ox, Y: (v) => Math.round(v * Z) - oy,
      // only the rows between two heights (units) are drawn by fn
      rows(y0, y1, fn) { const a = Math.max(0, Math.round(y0 * Z) - oy), c = Math.min(b.H, Math.round(y1 * Z) - oy); if (c <= a) return; b.top = a; b.clip = c; fn(); b.top = 0; b.clip = 0; },
    };
  }

  // the kit's tube (a limb: a line with a round thickness that may taper), but it walks only the pixels that are in the picture; with
  // rim it draws its own dark edge, with minL its pixels get at least that much light (so a big arm needs no second pass)
  function tube(b, x0, y0, x1, y1, w0, w1, ramp, base, id, rim, minL) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, m = Math.max(w0, w1), W0 = b.W, ri = RI[ramp], iv = id || 0, Rr = b.R, Ss = b.S, E = b.EM, D = b.ID, L = b.L, INK = RI.ink;
    const ya = Math.max(b.top || 0, Math.floor(Math.min(y0, y1) - m)), yb = Math.min((b.clip ? Math.min(b.H, b.clip) : b.H) - 1, Math.ceil(Math.max(y0, y1) + m)), xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)), xb = Math.min(W0 - 1, Math.ceil(Math.max(x0, x1) + m));
    let qx0 = 1e9, qy0 = 1e9, qx1 = -1, qy1 = -1;
    for (let py = ya; py <= yb; py++) for (let px = xa; px <= xb; px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = w0 + (w1 - w0) * q, d2 = ex * ex + ey * ey;
      if (d2 > h * h) continue; const k = py * W0 + px;
      if (rim && d2 > (h - 1.3) * (h - 1.3)) { Rr[k] = INK; Ss[k] = 0; E[k] = 2; D[k] = 0; continue; }
      const s = (ex * 0.8 - ey * 0.6) / h; Rr[k] = ri; Ss[k] = clamp(base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0), 0, 5); E[k] = 0; D[k] = iv; if (minL && L[k] < minL) L[k] = minL;
      if (px < qx0) qx0 = px; if (px > qx1) qx1 = px; if (py < qy0) qy0 = py; if (py > qy1) qy1 = py;
    }
    if (iv && qx1 >= 0) { const bb = b.box[iv] || (b.box[iv] = [qx0, qy0, qx1, qy1]); if (qx0 < bb[0]) bb[0] = qx0; if (qy0 < bb[1]) bb[1] = qy0; if (qx1 > bb[2]) bb[2] = qx1; if (qy1 > bb[3]) bb[3] = qy1; }
  }

  // ---------- small tools (all in the buffer's own pixels) ----------
  // a dark line round a figure, outside it: its own pixels keep their colours
  function ring1(b, id, ramp, sh) {
    const bx = b.box[id]; if (!bx) return; const W0 = b.W, D = b.ID, ri = r(ramp || 'ink'), s = sh === undefined ? 0 : sh, em = ramp && ramp !== 'ink' ? 1 : 2;
    const x0 = Math.max(1, bx[0] - 1), x1 = Math.min(W0 - 2, bx[2] + 1), y0 = Math.max(1, bx[1] - 1), y1 = Math.min(b.H - 2, bx[3] + 1);
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * W0 + x0; x <= x1; x++, i++) {
      if (D[i] === id) continue;
      if (D[i - 1] === id || D[i + 1] === id || D[i - W0] === id || D[i + W0] === id) { b.R[i] = ri; b.S[i] = s; b.EM[i] = em; D[i] = 0; }
    }
  }
  // n more rings round the first (the warning frame is three pixels wide at this scale)
  function ringMore(b, id, ramp, sh, n) {
    const bx = b.box[id]; if (!bx) return; const W0 = b.W, ri = r(ramp), R0 = b.R, D = b.ID, E = b.EM;
    for (let k = 1; k <= n; k++) { const mark = [];
      for (let y = Math.max(1, bx[1] - 1 - k); y <= Math.min(b.H - 2, bx[3] + 1 + k); y++) for (let x = Math.max(1, bx[0] - 1 - k); x <= Math.min(W0 - 2, bx[2] + 1 + k); x++) {
        const i = y * W0 + x; if (D[i] === id || (R0[i] === ri && E[i] === 1)) continue;
        const q = (j) => R0[j] === ri && E[j] === 1 && D[j] === 0; if (q(i - 1) || q(i + 1) || q(i - W0) || q(i + W0)) mark.push(i); }
      for (const i of mark) { R0[i] = ri; b.S[i] = sh; E[i] = 1; D[i] = 0; } }
  }
  // part of one picture laid on another, where it has anything
  function stamp(dst, src, dx, dy) {
    const DW = dst.W, SW = src.W, y0 = Math.max(0, -dy), y1 = Math.min(src.H, dst.H - dy), x0 = Math.max(0, -dx), x1 = Math.min(SW, DW - dx);
    for (let y = y0; y < y1; y++) { let si = y * SW + x0, di = (y + dy) * DW + x0 + dx;
      for (let x = x0; x < x1; x++, si++, di++) { const rr = src.R[si]; if (rr < 0) continue; dst.R[di] = rr; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = 0; } }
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
  // darker or lighter by n steps where something is drawn and gives no light (a shadow, a beam of moonlight); test(x, y) in the buffer's pixels
  function shadeBy(b, x0, y0, x1, y1, n, test) {
    const W0 = b.W;
    for (let y = Math.max(0, y0); y <= Math.min(b.H - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(W0 - 1, x1); x++) {
      const i = y * W0 + x; if (b.R[i] < 0 || b.EM[i] === 1) continue; if (test && !test(x, y)) continue; const s = b.S[i] + n; b.S[i] = s < 0 ? 0 : s > 5 ? 5 : s; }
  }
  // light on the pixels of some figures only (ids lo..hi): never less than s, never more than cap, so they read in their own colours wherever they are
  function heroLight(b, lo, hi, s, cap) {
    let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; for (let id = lo; id <= hi; id++) { const bx = b.box[id]; if (!bx) continue; if (bx[0] < x0) x0 = bx[0]; if (bx[1] < y0) y0 = bx[1]; if (bx[2] > x1) x1 = bx[2]; if (bx[3] > y1) y1 = bx[3]; }
    if (x1 < 0) return; const D = b.ID, L = b.L, W0 = b.W;
    for (let y = Math.max(0, y0); y <= Math.min(b.H - 1, y1); y++) for (let x = Math.max(0, x0), i = y * W0 + x; x <= Math.min(W0 - 1, x1); x++, i++) { const d = D[i]; if (d >= lo && d <= hi) L[i] = L[i] < s ? s : L[i] > cap ? cap : L[i]; }
  }
  // a Z of its own size in true pixels
  function zed(b, x, y, s, sh) { const th = s > 14 ? 4 : s > 10 ? 3 : 2, n = s - 2 * th; b.rect(x, y, s, th, 'cream', sh, 0, 1); b.rect(x, y + s - th, s, th, 'cream', sh, 0, 1); for (let k = 0; k < n; k++) b.rect(Math.round(x + (s - th - 2) * (1 - (k + 0.5) / n)), y + th + k, th + 2, 1, 'cream', sh, 0, 1); }
  function wokeLine(sim) { const w = sim.wokeBy; return w === 'DAWN' ? 'DAWN WOKE HIM' : w === 'IT HIT HIM' ? 'A THING HIT HIM' : w === 'HIS FACE' ? 'YOU BUMPED HIS FACE' : `${w} WOKE HIM`; }
  // a ring two pixels wide
  function ring2(b, x, y, rr, ramp, sh) { HD.ring(b, x, y, rr, ramp, sh); HD.ring(b, x, y, rr - 1, ramp, sh); }
  // smooth noise from a small table (no sines per pixel when the room is built)
  const LAT = new Float32Array(64 * 64); for (let i = 0; i < LAT.length; i++) LAT[i] = hash(i, 17);
  function nz(x, y, s) { x += s * 13.7; y += s * 7.3; const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), q = (a, c) => LAT[((c & 63) << 6) | (a & 63)];
    return (q(xi, yi) * (1 - u) + q(xi + 1, yi) * u) * (1 - v) + (q(xi, yi + 1) * (1 - u) + q(xi + 1, yi + 1) * u) * v; }

  // ---------- light, worked out once for the whole room (world pixels) ----------
  function coneL(L, x, y, rad, s, spread) {
    const x0 = Math.max(0, Math.floor(x - rad)), x1 = Math.min(BW - 1, Math.ceil(x + rad)), y0 = Math.max(0, Math.floor(y)), y1 = Math.min(BH - 1, Math.ceil(y + rad)), c0 = Math.cos(spread);
    for (let py = y0; py <= y1; py++) { const dy = py - y + 0.5; for (let px = x0; px <= x1; px++) { const dx = px - x + 0.5, d = Math.sqrt(dx * dx + dy * dy); if (d >= rad) continue; const ca = dy / d; if (ca <= c0) continue;
      L[py * BW + px] += s * Math.pow(1 - d / rad, 1.15) * Math.min(1, (ca - c0) / (1 - c0) * 2.4); } }
  }
  function glowL(L, x, y, rx, ry, s) {
    const x0 = Math.max(0, Math.floor(x - rx)), x1 = Math.min(BW - 1, Math.ceil(x + rx)), y0 = Math.max(0, Math.floor(y - ry)), y1 = Math.min(BH - 1, Math.ceil(y + ry));
    for (let py = y0; py <= y1; py++) { const ny = (py + 0.5 - y) / ry, ny2 = ny * ny; if (ny2 >= 1) continue; for (let px = x0; px <= x1; px++) { const nx = (px + 0.5 - x) / rx, d2 = nx * nx + ny2; if (d2 >= 1) continue; L[py * BW + px] += s * Math.pow(1 - Math.sqrt(d2), 1.3); } }
  }
  function lampLight() {
    const L = new Float32Array(BW * BH);
    coneL(L, LAMP.x * Z, (LAMP.y - 1) * Z, 200 * Z, 5.0, 1.0);      // the cone under the shade: a pool on the table, his face in its edge
    for (let y = (LG.table.y + 11) * Z; y < BH; y++) L.fill(0, y * BW + LG.table.x0 * Z, (y + 1) * BW);      // the table's shadow: nothing under it is lit by the lamp
    glowL(L, LAMP.x * Z, (LAMP.y + 2) * Z, 40 * Z, 40 * Z, 1.4);      // a little glow round the bulb
    glowL(L, 272 * Z, 430 * Z, 100 * Z, 90 * Z, 2.0);      // the lit table throws the warmth up onto his face: his eye, nose and mouth are in it, his cap and the back of his head are not
    glowL(L, 9 * Z, 586 * Z, 48 * Z, 44 * Z, 3.0);      // the lantern in the hole: home is warm
    glowL(L, DEN.x * Z, (DEN.y - 4) * Z, 80 * Z, 46 * Z, 3.4);      // the candle in the den
    glowL(L, SCN.x * Z, (SCN.y - 2) * Z, 62 * Z, 52 * Z, 3.0);      // the candle in the sconce: a pool of gold where a tower stands tallest
    glowL(L, SIL.x * Z, (SIL.y - 2) * Z, 64 * Z, 54 * Z, 3.0);      // the candle on the window sill: the curtain, the pans and the top shelf catch it
    return L;
  }
  // wood, cloth and earth the lamp does not reach are a step lighter than they are drawn, so the night stays readable on a phone
  // (research, 8 Dec 2026: players of dark games on phones report they cannot see); never the wall, the window or what gives light
  function liftCold(b, L) {
    const keep = new Set(['wood', 'plank', 'navy', 'leather', 'brick', 'dirt', 'stone'].map(r));
    for (let i = 0; i < b.R.length; i++) { if (L[i] >= 1.7 || b.EM[i] === 1 || !keep.has(b.R[i])) continue; if (b.S[i] < 5) b.S[i] += 1; }      // also where the light is faint: the rim of a pool of light is never darker than the dark beside it
  }

  // ======================================================================================================
  // the room, drawn once at two pixels to the unit
  // ======================================================================================================
  function buildBG() {
    const b = HD.Buf(BW, BH, true), P = pen(b, 0, 0), F = R.floor;
    // ---- the wall: flat teal plaster, a few worn patches, soot under the ceiling, bricks where it has come off
    P.rect(0, 0, 360, 527, 'tealw', (wx, wy) => { const n = nz(wx / 150, wy / 120, 1) * 0.7 + nz(wx / 47, wy / 41, 2) * 0.3; let s = n > 0.69 ? 4 : n < 0.2 ? 2 : 3;
      if (wy < (62 + nz(wx / 70, 0.5, 3) * 30) * Z) s -= 1; if (wx < 12 || wx > BW - 12) s -= 1; return s; });
    const bricks = (x, y, cols, rows, seed) => { for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { if (hash(i + j * 9, seed) < 0.24 && (i === 0 || i === cols - 1 || j === 0 || j === rows - 1)) continue;
      const bx = x + i * 13 + (j & 1 ? 6.5 : 0), by = y + j * 6, sh = 2 + Math.floor(hash(i * 3 + j, seed + 1) * 2); P.rect(bx, by, 12, 5, 'brick', (wx, wy) => (wy < by * Z + 2 ? sh + 1 : sh)); P.rect(bx, by + 5, 12, 1, 'tealw', 1); P.rect(bx + 12, by, 1, 5, 'tealw', 1); } };
    bricks(318, 92, 3, 4, 9); bricks(8, 60, 3, 3, 21);      // high on the wall only: nothing busy behind where a tower stands
    // cracks: thin dark lines
    [[[200, 60], [206, 78], [203, 92], [210, 108]], [[96, 300], [104, 312], [102, 330]], [[330, 262], [338, 280], [334, 296]]].forEach((pts) => { for (let k = 0; k + 1 < pts.length; k++) P.line(pts[k][0], pts[k][1], pts[k + 1][0], pts[k + 1][1], 'tealw', 1, 1); });
    // ---- the ceiling: boards, and one heavy beam along the front
    P.rect(0, 0, 360, 24, 'wood', (wx, wy) => { const fx = wx / Z; return (fx + 11) % 58 < 1.5 ? 0 : (wy & 31) === 31 ? 1 : nz(wx / 90, wy / 6, 4) > 0.62 ? 1 : 2; });
    P.rect(0, 24, 360, 9, 'wood', (wx, wy) => { const d = wy - 24 * Z; return d < 2 ? 4 : d > 15 ? 1 : nz(wx / 60, wy / 5, 6) > 0.6 ? 2 : 3; });
    // ---- the dado rail and the boards under it
    P.rect(0, 522, 360, 6, 'wood', (wx, wy) => { const d = wy - 522 * Z; return d < 2 ? 4 : d < 7 ? 3 : 1; });
    P.rect(0, 528, 360, F - 528, 'wood', (wx, wy) => { const c = wx % 56, bd = Math.floor(wx / 56), base = 3 + (hash(bd, 41) > 0.55 ? 1 : 0); if (c < 3) return 2; if (c < 6) return 5; if (wy < 532 * Z || wy > (F - 4) * Z) return 2;
      return (c === 20 || c === 21 || c === 38 || c === 39) && hash(bd * 7 + (c > 30 ? 1 : 0) + Math.floor(wy / 46) * 3, 43) > 0.45 ? base - 1 : base; });      // upright boards, each its own tone, a few straight lines of grain
    // ---- the floor: boards with their front edge to us
    P.rect(0, F, 360, 9, 'plank', (wx, wy) => { const d = wy - F * Z; return d < 3 ? 5 : d > 14 ? 1 : (wx + 37) % 148 < 3 ? 1 : nz(wx / 40, wy / 4, 10) > 0.62 ? 3 : 4; });
    // a rug under the table: it lies in the floor's top edge, its fringe hangs over the boards' front
    P.rect(122, F, 112, 3, 'wine', (wx, wy) => (wy < F * Z + 2 ? 5 : Math.floor(wx / 12) % 3 === 0 ? 5 : 4)); for (let x = 123; x < 233; x += 2.5) P.rect(x, F + 3, 1, 3, 'cream', 3);
    // ---- under the boards: earth and stones, the joists
    P.rect(0, F + 9, 360, HF - F - 9, 'dirt', (wx, wy) => { const n = nz(wx / 44, wy / 30, 12) * 0.6 + nz(wx / 13, wy / 11, 13) * 0.4; return wy < (F + 12) * Z ? 1 : n > 0.7 ? 4 : n < 0.34 ? 2 : 3; });
    for (let k = 0; k < 30; k++) { const x = 116 + hash(k, 31) * 240, y = F + 20 + hash(k, 32) * (HF - F - 26), rr = 2.5 + hash(k, 33) * 5; P.ell(x, y, rr * 1.4, rr, 'stone', (wx, wy, nx, ny) => (-nx - ny > 0.5 ? 5 : -nx - ny > -0.3 ? 4 : 3)); }
    for (let x = 122; x < 360; x += 82) P.rect(x, F + 9, 12, 22, 'wood', (wx, wy) => (wx < (x + 1.5) * Z ? 3 : wx > (x + 10) * Z ? 0 : wy > (F + 28) * Z ? 0 : 1));      // joist ends
    // ---- your own home: a den under the floor, at the foot of a ladder from the hole. A bed, a candle on a crate, a spare shirt
    P.ell(57, 668, 52, 42, 'dirt', (wx, wy, nx, ny) => (wy > 692 * Z ? -9 : nx * nx + ny * ny > 0.84 ? 3 : nz(wx / 20, wy / 16, 15) > 0.6 ? 4 : 5));
    P.rect(2, F, 15, 30, 'dirt', (wx) => (wx < 4 * Z || wx > 15 * Z ? 2 : 3));      // the shaft down from the hole
    P.rect(8, 692, 98, 3, 'plank', (wx, wy) => (wy < 693 * Z ? 4 : 2));      // its floor: a board
    [3.5, 13].forEach((x) => P.rect(x, F - 3, 1.5, 695 - F, 'wood', 4)); for (let y = F + 2; y < 690; y += 6) P.rect(4, y, 10, 1.5, 'wood', 3);      // the ladder
    P.rect(20, 681, 38, 3, 'wood', 3); P.rect(20, 684, 2.5, 8, 'wood', 2); P.rect(55.5, 684, 2.5, 8, 'wood', 2); P.rect(18, 670, 3, 14, 'wood', 3);      // the bed
    for (let k = 0; k < 7; k++) P.rect(27 + k * 4.5, 676, 4.5, 5, ['sp2', 'sp4', 'sp5', 'sp1', 'sp2', 'sp3', 'sp4'][k], (wx, wy) => (wy < 677 * Z ? 4 : 3)); P.ell(24, 677.5, 3.6, 2.6, 'white', (wx, wy, nx, ny) => (ny < 0 ? 5 : 4));      // a quilt of scraps, a pillow
    P.rect(70, 681, 14, 11, 'plank', (wx, wy) => (wy < 682 * Z ? 4 : (wx >> 1) % 9 === 0 ? 1 : wx > 82 * Z ? 1 : 2)); P.rect(76, 676, 2, 5, 'cream', 4);      // the crate, the candle (its flame is drawn each frame)
    P.rect(88, 646, 1.5, 3, 'ink', 3); P.rect(84, 649, 11, 13, 'cream', (wx, wy) => (Math.floor((wy - 649 * Z) / 3) & 1 ? 1 : 4)); P.rect(81.5, 650, 2.5, 7, 'cream', 3); P.rect(95, 650, 2.5, 7, 'cream', 3);      // a spare shirt on a peg
    P.rect(40, 646, 13, 11, 'gold', (wx, wy) => (wx < 41 * Z || wy < 647 * Z ? 4 : 2)); P.rect(41.5, 647.5, 10, 8, 'sp1', 2); P.ell(46.5, 651.5, 2.5, 2.5, 'cream', 4);      // a picture: the moon
    // ---- the window: a heavy frame, four panes left open to the night (the far layer shows through), a deep sill, a curtain drawn aside
    const WX0 = WIN.x0, WX1 = WIN.x1, WY0 = WIN.y0, WY1 = WIN.y1;
    P.rect(WX0 - 6, WY0 - 7, WX1 - WX0 + 12, WY1 - WY0 + 13, 'wood', (wx, wy) => (wx < (WX0 - 4) * Z || wy < (WY0 - 5) * Z ? 4 : wx > (WX1 + 4) * Z ? 1 : 2));
    for (let y = WY0 * Z; y < WY1 * Z; y++) b.R.fill(-1, y * BW + WX0 * Z, y * BW + WX1 * Z);
    P.rect(47.5, WY0, 3, WY1 - WY0, 'wood', (wx) => (wx < 48.5 * Z ? 4 : 2)); P.rect(WX0, 199, WX1 - WX0, 3, 'wood', (wx, wy) => (wy < 200 * Z ? 4 : 2));
    P.rect(WX0 - 10, WY1 + 4, WX1 - WX0 + 22, 8, 'wood', (wx, wy) => { const d = wy - (WY1 + 4) * Z; return d < 2 ? 4 : d > 12 ? 1 : 3; });
    P.rect(WX0 - 6, WY1 + 12, WX1 - WX0 + 14, 3, 'wood', 1);
    // the curtain: gathered cloth with deep folds, tied back
    for (let y = WY0 - 8; y < WY1 - 20; y += 0.5) { const t = (y - WY0 + 8) / (WY1 - WY0 - 12), w = 10 + 14 * Math.pow(1 - Math.min(1, t * 1.25), 1.6) + (t > 0.8 ? (t - 0.8) * 40 : 0), x1 = WX1 + 9;
      P.rect(x1 - w, y, w, 0.5, 'red', (wx) => { const fx = (x1 * Z - wx) / (w * Z), fold = Math.sin(fx * 9 + t * 2); return fold > 0.5 ? 4 : fold < -0.5 ? 2 : 3; }); }
    P.rect(WX1 - 9, WY1 - 62, 19, 4, 'gold', (wx, wy) => (wy < (WY1 - 61) * Z ? 5 : 3));      // the tie
    P.rect(WX0 - 8, WY0 - 13, WX1 - WX0 + 22, 3, 'gold', (wx, wy) => (wy < (WY0 - 12) * Z ? 5 : 3)); for (const x of [WX0 - 9, WX1 + 13]) P.ell(x, WY0 - 11.5, 3, 3, 'gold', (wx, wy, nx, ny) => (nx - ny > 0.3 ? 5 : 3));      // its rod
    P.rect(SIL.x - 1.5, SIL.y, 3, 9, 'cream', (wx) => (wx < SIL.x * Z ? 5 : 4)); P.rect(SIL.x - 5, SIL.y + 8, 10, 1.5, 'gold', (wx, wy) => (wy < (SIL.y + 8.5) * Z ? 5 : 3));      // a candle on the sill (its flame is drawn each frame)
    // ---- the clock: a tall case, a round face (the hands and the pendulum move, drawn each frame)
    const CX = CLK.x, CY = CLK.y + 5;
    P.rect(CX - 25, CY + 20, 50, 100, 'wood', (wx, wy) => (wx < (CX - 22.5) * Z ? 4 : wx > (CX + 22) * Z ? 1 : nz(wx / 5, wy / 80, 14) > 0.64 ? 2 : 3));
    P.rect(CX - 29, CY + 118, 58, 8, 'wood', (wx, wy) => (wy < (CY + 119) * Z ? 4 : wy > (CY + 124) * Z ? 1 : 3));
    P.rect(CX - 14, CY + 34, 28, 70, 'navy', (wx, wy) => (wx < (CX - 12.5) * Z || wy < (CY + 35.5) * Z ? 1 : 2));      // the pendulum's window
    P.rect(CX - 14, CY + 34, 28, 1.5, 'gold', 3); P.rect(CX - 14, CY + 102.5, 28, 1.5, 'gold', 2);
    P.rect(CX - 30, CY - 32, 60, 54, 'wood', (wx, wy) => (wy < (CY - 30) * Z ? 4 : wx < (CX - 28) * Z ? 4 : wx > (CX + 28) * Z ? 1 : 3));
    P.poly([[CX - 34, CY - 32], [CX, CY - 50], [CX + 34, CY - 32]], 'wood', (wx, wy) => (wy > (CY - 34.5) * Z ? 1 : wx < CX * Z ? 4 : 2));
    P.ell(CX, CY - 5, 25, 25, 'gold', (wx, wy, nx, ny) => (nx * nx + ny * ny < 0.78 ? -9 : -nx * 0.6 - ny * 0.7 > 0.25 ? 5 : nx * 0.6 + ny * 0.7 > 0.4 ? 2 : 3));
    P.ell(CX, CY - 5, 22, 22, 'cream', (wx, wy, nx, ny) => (nx * nx + ny * ny > 0.86 ? 3 : 4));
    for (let k = 0; k < 60; k++) { const a = k / 60 * TAU, big = k % 5 === 0, r0 = big ? 16.5 : 18.6; P.line(CX + Math.sin(a) * r0, CY - 5 - Math.cos(a) * r0, CX + Math.sin(a) * 20, CY - 5 - Math.cos(a) * 20, 'ink', big ? 0 : 2, big ? 2 : 1); }
    // ---- copper pans on a rail; and on a second rail over his head: garlic, herbs, a string of sausages, a ladle
    const rail = (x0, x1, y) => { P.rect(x0, y, x1 - x0, 2.5, 'ink', (wx, wy) => (wy < (y + 1) * Z ? 4 : 2)); for (const x of [x0 + 2, x1 - 2]) P.rect(x - 1, y - 4, 3, 6, 'ink', 3); };
    rail(100, 182, 220);
    [[116, 11], [143, 14], [168, 9]].forEach(([x, rr], k) => { P.rect(x - 0.5, 222, 1.5, 6 + k, 'ink', 3); P.rect(x - 1.5, 228 + k, 3.5, rr + 2, 'ink', (wx) => (wx < x * Z ? 3 : 1));
      P.ell(x, 238 + k + rr, rr, rr * 0.92, 'gold', (wx, wy, nx, ny) => { const d = nx * nx + ny * ny, l = -nx * 0.55 - ny * 0.75; return d > 0.8 ? (l > 0.2 ? 5 : 2) : l > 0.45 ? 4 : l > -0.3 ? 3 : 2; }); });
    rail(276, 358, 150);
    const hang = (x, len, draw) => { P.rect(x - 0.5, 152, 1, len, 'rope', 2); draw(x, 152 + len); };
    hang(286, 4, (x, y) => { for (let k = 0; k < 6; k++) P.ell(x + (k & 1 ? 3.5 : -3.5), y + 5 + k * 6.5, 5, 4.4, 'cream', (wx, wy, nx, ny) => (-nx - ny > 0.4 ? 5 : nx + ny > 0.6 ? 3 : 4)); P.rect(x - 0.5, y, 1, 44, 'rope', 3); });      // garlic
    [[304, 18, 3], [320, 24, 5]].forEach(([x, len, sd]) => hang(x, 5, (x0, y) => { for (let k = 0; k < 16; k++) { const a = (hash(k, sd) - 0.5) * 1.5, l = len + hash(k, sd + 1) * 14; P.line(x0, y, x0 + Math.sin(a) * l * 0.7, y + Math.cos(a) * l, 'leaf', 3 + (k % 3 === 0 ? 1 : 0), 2); } P.rect(x0 - 2, y - 1, 4, 3, 'rope', 4); }));      // herbs
    hang(337, 3, (x, y) => { for (let k = 0; k < 4; k++) { const sx = x + (k & 1 ? 3 : -3), sy = y + 6 + k * 10; P.ell(sx, sy, 4.6, 6, 'wine', (wx, wy, nx, ny) => (-nx - ny * 0.4 > 0.45 ? 5 : nx > 0.4 ? 3 : 4)); P.rect(x - 1, sy + 5, 2, 1.5, 'rope', 4); } });      // sausages
    hang(352, 6, (x, y) => { P.rect(x - 1.5, y, 3, 26, 'rock', (wx) => (wx < x * Z ? 4 : 2)); P.ell(x, y + 33, 8, 8, 'rock', (wx, wy, nx, ny) => (nx * nx + ny * ny < 0.5 ? 1 : -nx - ny > 0.3 ? 4 : 2)); });      // a ladle
    // ---- a candle in a sconce on the wall over the high shelf (its flame is drawn each frame)
    P.ell(SCN.x, SCN.y + 2, 5, 9, 'gold', (wx, wy, nx, ny) => (nx * nx + ny * ny > 0.6 ? 2 : -nx - ny > 0.2 ? 5 : 4)); P.rect(SCN.x - 1.5, SCN.y, 3, 9, 'cream', (wx) => (wx < SCN.x * Z ? 5 : 4));
    P.rect(SCN.x - 6, SCN.y + 9, 12, 2, 'gold', (wx, wy) => (wy < (SCN.y + 10) * Z ? 5 : 2)); P.rect(SCN.x - 1, SCN.y + 11, 2, 5, 'gold', 3);
    // ---- the shelves: thick boards on carved brackets; cups on hooks under the top one
    const board = (l) => { P.rect(l.x0, l.y, l.x1 - l.x0, 7, 'plank', (wx, wy) => { const d = wy - l.y * Z; return d < 2 ? 5 : d < 4 ? 4 : d > 11 ? 1 : nz(wx / 34, wy / 3, 16) > 0.6 ? 2 : 3; }); if (l.x0 > 0) P.rect(l.x0, l.y, 1.5, 7, 'plank', 4); else P.rect(l.x1 - 1.5, l.y, 1.5, 7, 'plank', 2); };
    const bracket = (x, y, dir) => { P.poly([[x, y + 7], [x + dir * 13, y + 7], [x + dir * 2, y + 30], [x, y + 30]], 'wood', (wx, wy) => (wy < (y + 9) * Z ? 1 : (wx - x * Z) * dir < 3 ? 3 : 2)); P.ell(x + dir * 6.5, y + 14, 3, 3, 'wood', 1); };
    ['shelfA', 'shelfB', 'shelfC'].forEach((id) => { const l = LG[id]; shadeBy(b, 0, (l.y + 7) * Z, l.x1 * Z, (l.y + 12) * Z, -1); board(l); bracket(14, l.y, 1); bracket(l.x1 - 16, l.y, -1); });
    { const l = LG.high; shadeBy(b, l.x0 * Z, (l.y + 7) * Z, BW - 1, (l.y + 12) * Z, -1); board(l); bracket(l.x0 + 12, l.y, 1); bracket(346, l.y, -1); }
    [[18, 'sp2'], [42, 'sp5'], [66, 'sp1']].forEach(([x, ramp]) => { P.rect(x - 0.5, 331, 1.5, 4, 'ink', 3); P.rect(x - 6, 335, 12, 13, ramp, (wx, wy) => (wy < 336.5 * Z ? 4 : wx < (x - 3) * Z ? 3 : wx > (x + 3.5) * Z ? 1 : 2)); P.ell(x + 7, 341, 3.5, 4.5, ramp, (wx, wy, nx, ny) => (nx * nx + ny * ny < 0.4 ? -9 : 2)); });
    // ---- home: a hole in the wall with a doorframe your size, a lantern inside, a mat
    P.ell(13, F, 17, 34, 'wood', (wx, wy, nx, ny) => (wy > F * Z ? -9 : -nx - ny > 0.5 ? 4 : 2));
    P.ell(13, F, 13.5, 30, 'ink', (wx, wy, nx, ny) => (wy > F * Z ? -9 : nx * nx + ny * ny > 0.8 ? 2 : 0));
    P.rect(3, F - 20, 5, 7, 'fire', (wx, wy) => (wy < (F - 18.5) * Z ? 3 : 5), 0, 1); P.rect(4.5, F - 23, 2, 3, 'ink', 2); P.rect(2.5, F - 13, 6, 1.5, 'ink', 2);
    [3.5, 13].forEach((x) => P.rect(x, F - 4, 1.5, 4, 'wood', 4));      // the top of the ladder
    P.rect(17, F, 12, 2, 'straw', (wx) => ((wx >> 2) & 1 ? 5 : 4));      // the mat: it lies in the floor's top edge, so nobody stands in it
    // ---- the chair: a giant's chair with a ladder back
    const ch = LG.chair;
    P.rect(ch.x0, ch.y - 88, 9, 88, 'wood', (wx, wy) => (wx < (ch.x0 + 2) * Z ? 4 : wx > (ch.x0 + 7) * Z ? 1 : nz(wx / 4, wy / 70, 18) > 0.62 ? 2 : 3));
    [[ch.y - 86, 8], [ch.y - 52, 6], [ch.y - 24, 6]].forEach(([y, h]) => P.rect(ch.x0 + 9, y, 25, h, 'wood', (wx, wy) => (wy < (y + 1) * Z ? 3 : wy > (y + h - 1.5) * Z ? 1 : 2)));
    P.ell(ch.x0 + 4.5, ch.y - 89, 6, 4, 'wood', (wx, wy, nx, ny) => (-nx - ny > 0.2 ? 4 : 3));
    for (let k = 0; k < 6; k++) P.rect(ch.x0 + 12 + k * 3, ch.y - 88, 3, 28, k & 1 ? 'cream' : 'red', (wx, wy) => (wy > (ch.y - 62) * Z ? 2 : wy < (ch.y - 85.5) * Z ? 5 : 4));      // a striped cloth hung over its back
    [ch.x0 + 3, ch.x1 - 11].forEach((x) => P.rect(x, ch.y + 8, 8, F - ch.y - 8, 'wood', (wx, wy) => (wx < (x + 1.5) * Z ? 4 : wx > (x + 6) * Z ? 1 : 2)));
    P.rect(ch.x0 + 8, ch.y + 32, ch.x1 - ch.x0 - 16, 5, 'wood', (wx, wy) => (wy < (ch.y + 33) * Z ? 3 : 1));
    P.rect(ch.x0, ch.y, ch.x1 - ch.x0, 9, 'wood', (wx, wy) => { const d = wy - ch.y * Z; return d < 2 ? 5 : d < 5 ? 4 : d > 14 ? 1 : 3; }); P.rect(ch.x1 - 1.5, ch.y, 1.5, 9, 'wood', 2);
    // ---- the table: a thick top with its end grain to us, an apron with a drawer, a turned leg; the dark under it
    const tb = LG.table;
    shadeBy(b, tb.x0 * Z, (tb.y + 11) * Z, BW - 1, F * Z - 1, -1);
    P.rect(tb.x0, tb.y, 360 - tb.x0, 11, 'plank', (wx, wy) => { const d = wy - tb.y * Z; return d < 2 ? 5 : d < 4 ? 4 : d > 18 ? 1 : nz(wx / 50, wy / 3, 20) > 0.6 ? 2 : 3; });
    P.rect(tb.x0, tb.y, 2, 11, 'plank', 4); for (let k = 0; k < 3; k++) P.ell(tb.x0 + 5 + k * 0.5, tb.y + 5.5, 3.6 - k * 1.2, 4.4 - k * 1.5, 'plank', (wx, wy, nx, ny) => (nx * nx + ny * ny > 0.5 ? 2 : -9));      // end grain
    P.rect(tb.x0 + 5, tb.y + 11, 360 - tb.x0 - 5, 9, 'wood', (wx, wy) => (wy < (tb.y + 12.5) * Z ? 1 : wy > (tb.y + 18.5) * Z ? 1 : 2));
    P.rect(150, tb.y + 12.5, 64, 6, 'wood', (wx, wy) => (wx < 151 * Z || wy < (tb.y + 13.5) * Z ? 4 : wx > 213 * Z ? 1 : 3)); P.ell(182, tb.y + 15.5, 2.5, 2.5, 'gold', (wx, wy, nx, ny) => (-nx - ny > 0.2 ? 5 : 3));
    for (let y = tb.y + 20; y < F; y += 0.5) { const t = (y - tb.y - 20) / (F - tb.y - 20), w = 5.5 + (t < 0.16 ? 2 : t < 0.22 ? 3.5 * Math.sin((t - 0.16) / 0.06 * Math.PI) + 0.5 : t > 0.9 ? 2 : 0); P.rect(tb.x0 + 13.5 - w, y, w * 2, 0.5, 'wood', (wx) => { const u = (wx - (tb.x0 + 13.5) * Z) / (w * Z); return u < -0.55 ? 4 : u > 0.5 ? 1 : 2; }); }
    [[148, 1.5], [171, 1], [199, 1.5], [236, 1], [241, 2]].forEach(([x, s]) => P.rect(x, tb.y - s, s * 1.5, s, 'straw', 4));      // crumbs
    // ---- the giant, the parts of him that never move: his back in pyjamas, his knees and boots under the table, his arm on it
    P.poly([[322, F], [322, 506], [328, 396], [346, 352], [372, 334], [372, F]], 'navy', (wx, wy) => (wx < 330 * Z ? 4 : (wx + wy * 0.3) % 44 < 3 ? 2 : 3));
    P.rect(262, tb.y + 20, 98, R.boots.y0 - tb.y - 14, 'navy', (wx, wy) => (wy < (tb.y + 23) * Z ? 1 : wx < 270 * Z ? 4 : (wx + wy * 0.4) % 60 < 3 ? 2 : nz(wx / 30, wy / 9, 22) > 0.62 ? 2 : 3));
    const boot = (x, w) => { P.rect(x + 8, R.boots.y0 - 2, w - 16, 30, 'leather', (wx, wy) => (wx < (x + 11) * Z ? 4 : wx > (x + w - 12) * Z ? 1 : 3)); P.ell(x + w / 2 - 3, F - 14, w / 2, 15, 'leather', (wx, wy, nx, ny) => (wy > (F - 4) * Z ? -9 : -nx * 0.5 - ny * 0.8 > 0.4 ? 5 : -nx * 0.5 - ny * 0.8 > 0 ? 4 : nx > 0.6 ? 2 : 3));
      for (let k = 0; k < 4; k++) { P.rect(x + 14, R.boots.y0 + 3 + k * 5, w - 30, 1.5, 'cream', 3); P.rect(x + 13, R.boots.y0 + 2.5 + k * 5, 2.5, 2.5, 'gold', 4); P.rect(x + w - 17, R.boots.y0 + 2.5 + k * 5, 2.5, 2.5, 'gold', 4); }
      P.rect(x - 2, F - 5, w + 2, 5, 'ink', (wx, wy) => (wy < (F - 4) * Z ? 3 : 1)); };
    boot(R.boots.x0 + 2, 58); boot(R.boots.x0 + 66, 54);
    const A = R.arm;
    P.rect(A.x0 + 16, A.y0, 360 - A.x0 - 16, A.y1 - A.y0, 'navy', (wx, wy) => { const d = wy - A.y0 * Z; return d < 3 ? 4 : d > 27 ? 1 : (wx - A.x0 * Z) % 38 < 3 && wx > (A.x0 + 44) * Z ? 2 : 3; });
    P.rect(A.x0 + 30, A.y0 - 1.5, 11, A.y1 - A.y0 + 1.5, 'cream', (wx, wy) => (wy < A.y0 * Z ? 5 : wx > (A.x0 + 39) * Z ? 3 : 4)); P.ell(A.x0 + 35.5, A.y0 + 8, 1.6, 1.6, 'gold', 4);
    // his fist under his chin: the back of the hand, four knuckles to the front, the thumb along the top
    P.ell(A.x0 + 16, A.y0 + 6.5, 17, 10.5, 'skin', (wx, wy, nx, ny) => { const l = -nx * 0.6 - ny * 0.7; return l > 0.5 ? 5 : l > 0.05 ? 4 : l > -0.5 ? 3 : 2; });
    for (let k = 0; k < 4; k++) { P.ell(A.x0 + 4.5 + k * 0.9, A.y0 + 1.5 + k * 3.9, 5.2, 2.3, 'skin', (wx, wy, nx, ny) => (ny < -0.2 ? 5 : nx < -0.5 ? 4 : 3)); if (k < 3) P.rect(A.x0 + 1.5 + k * 0.9, A.y0 + 3.6 + k * 3.9, 7, 0.5, 'skin', 1); }
    P.tube(A.x0 + 10, A.y0 - 1, A.x0 + 24, A.y0 - 2.5, 3.4, 3, 'skin', 3); P.rect(A.x0 + 6.5, A.y0 - 3.5, 4, 3, 'cream', 4);
    // ---- moonlight: a beam from the window slanting down across the shelves to the floor, one step lighter, with clean edges
    { const TW = r('tealw'), inBeam = (x, y) => { const fy = y / Z, u = x / Z - 14 - (fy - WY1) * 0.42; return u > 0 && u < 78; };
      shadeBy(b, 0, (WY1 + 4) * Z, BW - 1, (F + 9) * Z, 1, inBeam); shadeBy(b, 0, (WY1 + 4) * Z, BW - 1, (F + 9) * Z, 1, (x, y) => b.R[y * BW + x] === TW && inBeam(x, y)); }
    return b;
  }

  // through the window, built once: the night sky in bands, far hills, a village asleep with one window lit. It lies behind the panes and
  // slides slower than the room; the stars, the moon and the clouds are drawn on its sky each frame
  function buildFar() {
    const fw = (WIN.x1 - WIN.x0) * Z + FOX + 4, fh = (WIN.y1 - WIN.y0) * Z + FOY + 4, f = HD.Buf(fw, fh, true);
    f.rect(0, 0, fw, fh, 'sky', (px, py) => { const q = py / fh; return q < 0.26 ? 1 : q < 0.44 ? 2 : q < 0.6 ? 3 : 4; });
    const hill = (base, amp, seed, sh) => { for (let px = 0; px < fw; px++) { const hy = Math.round(base - amp * HD.fbm(px * 0.012, seed)); f.rect(px, hy, 1, fh - hy, 'hill', sh); } };
    hill(fh * 0.7, 54, 3, 5); hill(fh * 0.8, 40, 8, 4);
    [[60, 0], [92, 5], [124, -2], [150, 4]].forEach(([hx, dy], k) => { const hy = Math.round(fh * 0.8 - 40 * HD.fbm(hx * 0.012, 8)) - 8 + dy * 0; f.rect(hx, hy, 12, 10, 'hill', 3); f.poly([[hx - 2, hy], [hx + 6, hy - 7], [hx + 14, hy]], 'hill', 2); if (k === 1) f.rect(hx + 4, hy + 4, 3, 3, 'fire', 4, 0, 1); });
    hill(fh * 0.93, 30, 15, 3);
    return f;
  }

  // ======================================================================================================
  // the six things: each a shape in its own units (u right, v down, from its middle), worked out for every pixel, so it can lean at any
  // angle and stay clean pixel art. ls: which side the lamp is on (1 right, -1 left). Returns P8(ramp, shade), or -1 for nothing.
  // ======================================================================================================
  const SHAPE = {
    anvil(u, v, ls) {
      if (v < -8.5 || v > 8.5) return -1;
      if (v < -3.5) {      // the top slab and the horn
        if (u > 16) return -1;
        if (u < -9) { const tt = (u + 16) / 7; if (tt < 0) return -1; const under = -8.5 + 5 * Math.sqrt(tt); if (v > under) return -1; return P8(rk.rock, v < -7.5 ? 5 : v > under - 1 ? 2 : 3); }
        if (v < -7.5) return P8(rk.rock, 5); if (v < -6.8) return P8(rk.rock, 4);
        if (u > 15) return P8(rk.rock, 2); if (v > -4.4) return P8(rk.rock, 1);
        return P8(rk.rock, u * ls > 5 ? 4 : 3);
      }
      if (v < 3) { const w0 = 7.2 - Math.abs(v + 0.25) * 0.55; if (u < 2 - w0 || u > 2 + w0) return -1; const q = (u - 2) * ls; return P8(rk.rock, q > 2.6 ? 3 : q < -3 ? 1 : 2); }      // the waist, pinched
      if (u < -10 || u > 13) return -1;
      if (v > 6.5 && u > -3 && u < 5) return -1;      // the gap between its feet
      if (v < 4) return P8(rk.rock, 4); if (v > 7.6) return P8(rk.rock, 1);
      if ((u + 7) * (u + 7) + (v - 5.7) * (v - 5.7) < 1.1 || (u - 10) * (u - 10) + (v - 5.7) * (v - 5.7) < 1.1) return P8(rk.rock, 5);      // bolts
      return P8(rk.rock, 2);
    },
    vase(u, v, ls) {
      const au = Math.abs(u), lu = u * ls;
      if (v < -14.5 || v > 14.5) return -1;
      if (v < -12.5) { if (au > (v < -13.8 ? 4.6 : 5.2)) return -1; return P8(rk.porcel, v < -13.5 ? 5 : 3); }      // the lip
      if (v < -6.2) { const w = 2.6 + (v + 12.5) * 0.08 + (v > -8 ? (v + 8) * 1.1 : 0); if (au > w) return -1; return P8(rk.porcel, lu > 0.8 ? 4 : lu < -1.4 ? 2 : 3); }      // the neck, flaring into the shoulder
      if (v > 12.2) { if (au > 5.6) return -1; return P8(rk.porcel, v < 12.9 ? 4 : 2); }      // the foot
      const ny = (v - 3.2) / 11.2, nx = u / 9; if (nx * nx + ny * ny > 1) return -1;
      if (v > -1 && v < 3.8) { if (v < -0.4 || v > 3.2) return P8(rk.porcel, 1); const zz = 0.5 + Math.abs(((u + 40) % 3.4) - 1.7) * 1.3; if (Math.abs(v - zz) < 0.5) return P8(rk.porcel, 2); return P8(rk.white, lu > 3 ? 5 : lu < -5 ? 3 : 4); }      // a white band, a blue zigzag
      if (v > 8.2 && v < 9.2) return P8(rk.white, 4);
      if (lu > 3.6 && lu < 5.4 && v > -4.6 && v < 8) return P8(rk.porcel, 5);      // the shine, on the side of the lamp
      return P8(rk.porcel, lu > 1.5 ? 4 : lu < -5.5 ? 2 : v > 10 ? 2 : 3);
    },
    // face: which way it looks; o: { tell, flap, walk, blink }
    chicken(u, v, ls, face, o) {
      const su = u * face, puff = o && o.tell ? 1.22 : 1, lu = u * ls;
      if (su > 10 && su < 14 && v > -5.6 && v < -2.4 && Math.abs(v + 4) < (14 - su) * 0.5) return P8(rk.gold, v < -4 ? 5 : 3);      // the beak
      if ((su - 5.4) * (su - 5.4) + (v + 8.6) * (v + 8.6) < 2.2 || (su - 7.2) * (su - 7.2) + (v + 9.3) * (v + 9.3) < 2.9 || (su - 9) * (su - 9) + (v + 8.5) * (v + 8.5) < 2) return P8(rk.red, v < -9.2 ? 5 : 4);      // the comb
      if ((su - 9.4) * (su - 9.4) / 1.5 + (v + 1.4) * (v + 1.4) / 2.6 < 1) return P8(rk.red, 3);      // the wattle
      const hx = su - 6.6, hy = v + 4.6;
      if (hx * hx + hy * hy < 17) {
        if (o && o.blink) { if (Math.abs(su - 8.2) < 1.2 && Math.abs(v + 5) < 0.3) return P8(rk.ink, 1); }
        else if ((su - 8.2) * (su - 8.2) + (v + 5.2) * (v + 5.2) < 1.3) return su > 8.2 && su < 8.8 && v < -5.3 ? P8(rk.white, 5) : P8(rk.ink, 0);
        return P8(rk.white, hy < -1.4 || lu > 2 ? 5 : 4);
      }
      if (o && o.walk !== undefined && v > 6.4 && v <= 9) { const st = o.walk & 1, a = st ? -1.2 : 0.8, c = st ? 3 : 2.2; if (Math.abs(su - a) < 0.6 || Math.abs(su - c) < 0.6 || (v > 8.3 && (Math.abs(su - a - 0.8) < 1.3 || Math.abs(su - c - 0.8) < 1.3))) return P8(rk.gold, 3); return -1; }      // legs, when it walks about
      if (o && o.flap) { const wx = su + 1.5, wy = v + 6.5; if (wx * wx / 34 + wy * wy / 16 < 1) return P8(rk.white, wy < -1 ? 5 : Math.abs(((wx + 9) % 2.6) - 1.3) < 0.35 ? 2 : 3); }      // the wing, up
      if (su < -6.5 && su > -12 && v > -8 && v < 0.5) { const dx = su + 6, dy = v + 0.5, rr = Math.hypot(dx, dy), a = Math.atan2(-dy, -dx); if (rr < 8 && a > 0.1 && a < 1.25) return P8(rk.white, Math.floor(a * 6) % 2 ? 5 : 3); }      // the tail, a fan
      const bx = (su + 1) / (9 * puff), by = (v - 2) / (6.6 * puff); if (bx * bx + by * by > 1) return -1;
      { const wx = (su + 2.5) / 5.8, wy = (v - 2.4) / 3.7, d = wx * wx + wy * wy; if (d < 1) { if (d > 0.7 && wy > -0.3) return P8(rk.white, 3); return P8(rk.white, wy < -0.3 ? 5 : 4); } }      // the folded wing
      return P8(rk.white, by > 0.55 ? 3 : (lu > 2 || by < -0.45) ? 5 : 4);
    },
    pillow(u, v, ls) {
      const nx = u / 17, ny = v / 6.5, d = nx * nx * nx * nx + ny * ny * ny * ny;
      if (d > 1) { const cx = Math.abs(u) - 16.4, cy = Math.abs(v) - 5.9; if (cx * cx + cy * cy < 2.6) return P8(rk.sp4, 2); return -1; }      // tassels at the corners
      if (d > 0.84) return P8(rk.sp4, v > 0 ? 2 : 4);      // the piped edge
      if (Math.abs(((u + 40) % 5) - 2.5) < 0.5) return P8(rk.white, v < -3.2 ? 5 : v > 2.6 ? 3 : 4);      // ticking stripes
      return P8(rk.sp4, v < -4 ? 5 : v < -0.5 ? 4 : v > 3.2 ? 2 : 3);
    },
    honey(u, v, ls) {
      const au = Math.abs(u), lu = u * ls;
      if (v < -10 || v > 10) return -1;
      if (v < -5.2) {      // a red cloth with cream stripes over the lid, a frill under the string
        if (au > 9.6) return -1; if (v > -6 && (Math.floor((u + 40) / 1.5) & 1)) return -1;
        if (v > -7 && v < -6) return P8(rk.rope, lu > 5 && lu < 7 ? 5 : 3);
        return Math.abs(((u + 40) % 4) - 2) < 0.6 ? P8(rk.cream, v < -9 ? 5 : 4) : P8(rk.red, v < -9 ? 5 : v > -8 ? 3 : 4);
      }
      if (au > 8.6) { if (lu < -8.6 && lu > -9.8 && v < 1.5) return P8(rk.gold, 5); return -1; }      // a drip down the dark side
      if (v > 8 && au > 6.6) { const dx = au - 6.6, dy = v - 8; if (dx * dx + dy * dy > 4.2) return -1; }
      if (v < -3.4) return P8(rk.sp1, lu > 4 ? 4 : 2);      // air under the lid: glass
      if (v > 0 && v < 6.4 && au < 6) {      // the label, a bee on it
        if (au > 5.3 || v < 0.6 || v > 5.8) return P8(rk.cream, 3);
        const bxx = u / 2.4, byy = (v - 3.4) / 1.5; if (bxx * bxx + byy * byy < 1) return (Math.floor((u + 10) / 0.9) & 1) ? P8(rk.ink, 1) : P8(rk.gold, 4);
        if ((u + 0.4) * (u + 0.4) / 2.6 + (v - 1.7) * (v - 1.7) / 0.7 < 1) return P8(rk.white, 5);
        return P8(rk.cream, 5);
      }
      if (lu > 4.6 && lu < 6.2 && v > -2.6 && v < 8.4) return P8(rk.gold, 5);      // light on the glass
      return P8(rk.gold, v < -2.4 ? 5 : lu < -5 ? 2 : v > 8 ? 2 : 3);
    },
    ball(u, v, ls) {
      const d2 = u * u + v * v; if (d2 > 90.25) return -1;
      const nx = u / 9.5, ny = v / 9.5, l = nx * ls * 0.6 - ny * 0.8, st = v - 2.4 * Math.sin(u * 0.34) + 1;
      if (Math.abs(st) < 1.8) return P8(rk.cream, l > 0.2 ? 5 : l > -0.4 ? 4 : 3);
      if (Math.abs(st) < 2.4) return P8(rk.red, 2);      // a dark edge to the stripe
      if ((u - ls * 3.8) * (u - ls * 3.8) + (v + 4.4) * (v + 4.4) < 3.2) return P8(rk.red, 5);
      if (d2 > 74) return P8(rk.red, l > 0 ? 3 : 1);
      return P8(rk.red, l > 0.3 ? 4 : l > -0.45 ? 3 : 2);
    },
  };
  // one of the six, its middle at (cx, cy) in units (or at screen pixel o.at), turned by th; iid for its outline
  function drawItem(b, id, cx, cy, th, iid, o) {
    const I = IT[id], c = Math.cos(th), s = Math.sin(th), hx = (Math.abs(c) * I.w / 2 + Math.abs(s) * I.h / 2 + 3) * Z, hy = (Math.abs(s) * I.w / 2 + Math.abs(c) * I.h / 2 + 3) * Z;
    const sx = o && o.at ? o.at[0] : cx * Z - cam.x, sy = o && o.at ? o.at[1] : cy * Z - cam.y, ls = o && o.ls ? o.ls : o && o.at ? 1 : cx < LAMP.x ? 1 : -1, face = (o && o.face) || 1, fn = SHAPE[id], W0 = b.W, Rr = b.R, Ss = b.S, E = b.EM, D = b.ID;
    const x0 = Math.max(0, Math.floor(sx - hx)), x1 = Math.min(W0 - 1, Math.ceil(sx + hx)), y0 = Math.max(0, Math.floor(sy - hy)), y1 = Math.min(b.H - 1, Math.ceil(sy + hy));
    let bx0 = 1e9, by0 = 1e9, bx1 = -1, by1 = -1;
    for (let py = y0; py <= y1; py++) for (let px = x0; px <= x1; px++) {
      const dx = (px + 0.5 - sx) / Z, dy = (py + 0.5 - sy) / Z, q = fn(dx * c + dy * s, -dx * s + dy * c, ls, face, o);
      if (q < 0) continue; const i = py * W0 + px; Rr[i] = q >> 3; Ss[i] = q & 7; E[i] = 0; D[i] = iid;
      if (px < bx0) bx0 = px; if (px > bx1) bx1 = px; if (py < by0) by0 = py; if (py > by1) by1 = py; }
    if (bx1 >= 0) b.box[iid] = [bx0, by0, bx1, by1]; else delete b.box[iid];
  }

  // a thing that lies still is drawn once, with its outline, and laid down from then on (a chicken: once for each way it can look)
  const SPR = new Map();
  function sprite(id, ls, o) {
    const key = id + (ls > 0 ? 'R' : 'L') + (o.face < 0 ? 'f' : '') + (o.walk !== undefined ? 'w' + (o.walk & 1) : '') + (o.blink ? 'b' : '');
    let sp = SPR.get(key); if (sp) return sp;
    const I = IT[id], w = I.w * Z + 8, h = I.h * Z + 8, sb = HD.Buf(w, h, true);
    drawItem(sb, id, 0, 0, 0, 1, { face: o.face, walk: o.walk, blink: o.blink, at: [w / 2, h / 2], ls }); ring1(sb, 1);
    sp = { b: sb, w, h }; SPR.set(key, sp); return sp;
  }
  // laid down with light of its own: never less than minL, never more than cap (its outline takes the room's light)
  function stampLit(dst, src, dx, dy, minL, cap) {
    const DW = dst.W, SW = src.W, y0 = Math.max(0, -dy), y1 = Math.min(src.H, dst.H - dy), x0 = Math.max(0, -dx), x1 = Math.min(SW, DW - dx), L = dst.L;
    for (let y = y0; y < y1; y++) { let si = y * SW + x0, di = (y + dy) * DW + x0 + dx;
      for (let x = x0; x < x1; x++, si++, di++) { const rr = src.R[si]; if (rr < 0) continue; const em = src.EM[si]; dst.R[di] = rr; dst.S[di] = src.S[si]; dst.EM[di] = em; dst.ID[di] = 0; if (em !== 2) { const l = L[di]; L[di] = l < minL ? minL : l > cap ? cap : l; } } }
  }
  // the view: a window of the room and of its light. A clean copy of it is kept from frame to frame: when the view moves a little, the
  // copy is shifted in one go and only the rows and columns that came into view are fetched from the room; then the frame starts as
  // that copy. (Fetching every row afresh made some 2,500 small objects a frame; on a slow phone that cost a quarter of the frame.)
  let CL = null, clx = 0, cly = 0;
  function winRows(y0, y1) { const sR = BG.R, sS = BG.S, sE = BG.EM; for (let y = y0, o = y0 * W, so = (cam.y + y0) * BW + cam.x; y < y1; y++, o += W, so += BW) { CL.R.set(sR.subarray(so, so + W), o); CL.S.set(sS.subarray(so, so + W), o); CL.E.set(sE.subarray(so, so + W), o); CL.L.set(LT.subarray(so, so + W), o); } }
  function winCols(x0, x1, y0, y1) { const sR = BG.R, sS = BG.S, sE = BG.EM; for (let y = y0; y < y1; y++) { const o = y * W, so = (cam.y + y) * BW + cam.x; for (let x = x0; x < x1; x++) { CL.R[o + x] = sR[so + x]; CL.S[o + x] = sS[so + x]; CL.E[o + x] = sE[so + x]; CL.L[o + x] = LT[so + x]; } } }
  function winClean() {
    const n = W * VH;
    if (!CL || CL.n !== n) { CL = { n, R: new Int16Array(n), S: new Uint8Array(n), E: new Uint8Array(n), L: new Float32Array(n) }; clx = cam.x; cly = cam.y; winRows(0, VH); return; }
    const dx = cam.x - clx, dy = cam.y - cly; if (!dx && !dy) return; clx = cam.x; cly = cam.y;
    if (Math.abs(dx) > 64 || Math.abs(dy) > 64) { winRows(0, VH); return; }
    const off = dy * W + dx;      // the pixel that was at index i + off is now at i
    if (off > 0) { CL.R.copyWithin(0, off, n); CL.S.copyWithin(0, off, n); CL.E.copyWithin(0, off, n); CL.L.copyWithin(0, off, n); }
    else { CL.R.copyWithin(-off, 0, n + off); CL.S.copyWithin(-off, 0, n + off); CL.E.copyWithin(-off, 0, n + off); CL.L.copyWithin(-off, 0, n + off); }
    const ya = dy < 0 ? -dy : 0, yb = dy > 0 ? VH - dy : VH;      // the rows that were already in view
    if (dy > 0) winRows(yb, VH); else if (dy < 0) winRows(0, ya);
    if (dx > 0) winCols(W - dx, W, ya, yb); else if (dx < 0) winCols(0, -dx, ya, yb);
  }
  function winCopy(b) { winClean(); b.R.set(CL.R); b.S.set(CL.S); b.EM.set(CL.E); b.L.set(CL.L); b.ID.fill(0); b.box = {}; }
  // for tools/dev: move the view about at random and compare the kept copy with one fetched afresh; returns how many pixels differ
  function winCheck(n) {
    let bad = 0, sx = cam.x, sy = cam.y; const rnd = HD.hash;
    for (let k = 0; k < n; k++) { const far = rnd(k, 5) > 0.9; cam.x = clamp(cam.x + Math.round((rnd(k, 1) - 0.5) * (far ? 300 : 14)), 0, BW - W); cam.y = clamp(cam.y + Math.round((rnd(k, 2) - 0.5) * (far ? 400 : 18)), 0, BH - VH); winClean();
      for (let y = 0; y < VH; y++) { const o = y * W, so = (cam.y + y) * BW + cam.x; for (let x = 0; x < W; x++) if (CL.R[o + x] !== BG.R[so + x] || CL.S[o + x] !== BG.S[so + x] || CL.E[o + x] !== BG.EM[so + x] || CL.L[o + x] !== LT[so + x]) bad++; } }
    cam.x = sx; cam.y = sy; winClean(); return bad;
  }

  // ======================================================================================================
  // the thief: 32 x 52 pixels, his feet at pixel (X, F) of the buffer. o: { face, walkA (the angle of his stride, null when he stands), air,
  // carry, squash, brace, expr ('', 'strain', 'alarm', 'happy'), blink, lookUp, t }
  // ======================================================================================================
  function drawThief(b, X, F, o, id) {
    const f = o.face || 1, sq = (o.squash ? 3 : 0) + (o.brace ? 1 : 0), a = o.walkA, walking = a !== null && !o.air;
    const T = (x0, y0, x1, y1, w0, w1, ramp, base) => tube(b, X + x0, F + y0, X + x1, F + y1, w0, w1, ramp, base, id);
    // legs and shoes, the far leg first
    let ax = 0, bx = 0, al = 0, bl = 0;
    if (o.air) { ax = 5 * f; bx = -4 * f; al = 8; bl = 4; }
    else if (walking) { ax = Math.sin(a) * 6; bx = -ax; al = Math.max(0, Math.cos(a)) * 4; bl = Math.max(0, -Math.cos(a)) * 4; }
    const hip = -17 + sq, bob = walking ? -Math.round(Math.abs(Math.sin(a)) * 1.6) : 0;
    const leg = (hx, fx, lift, base) => { const fy = Math.round(F - 4 - lift); T(hx, hip, fx, -4 - lift, 3.6, 3, 'ink', base); b.rect(Math.round(X + fx - 4 + (f > 0 ? 0 : -2)), fy, 10, 4, 'ink', (px, py) => (py < fy + 1 ? 3 : 1), id); b.rect(Math.round(X + fx + (f > 0 ? 3 : -6)), fy, 3, 2, 'ink', 4, id); };
    leg(-4, -4 + bx, bl, 2); leg(4, 4 + ax, al, 3);
    // the striped shirt: a barrel of cream, black bands round it
    const ty = F - 37 + sq + bob, th = 21 - sq, cyT = ty + th / 2, rows = (y0, y1, fn) => { const q0 = Math.max(0, y0), q1 = Math.min(b.H, y1); if (q1 <= q0) return; b.top = q0; b.clip = q1; fn(); b.top = 0; b.clip = 0; };
    rows(ty, ty + th, () => b.ell(X, cyT, 11.5, th / 2 + 3, 'cream', (px, py, nx) => (nx * f > 0.5 ? 5 : nx * f < -0.55 ? 3 : 4), id));
    for (let yy = ty + 4; yy < ty + th; yy += 6) rows(yy, Math.min(yy + 3, ty + th), () => b.ell(X, cyT, 11.5, th / 2 + 3, 'ink', (px, py, nx) => (nx * f > 0.5 ? 3 : 2), id));
    // arms: up under the stack, flung out in the air, or swinging
    const sh = ty - F + 4;
    if (o.carry) { const w = o.brace ? 3 : 0; T(-10, sh, -13 - w, -49, 3, 2.6, 'cream', 3); T(10, sh, 13 + w, -49, 3, 2.6, 'cream', 3); b.rect(X - 17 - w, F - 53, 7, 5, 'skinB', 4, id); b.rect(X + 10 + w, F - 53, 7, 5, 'skinB', 4, id); }
    else if (o.air) { T(-10, sh, -18, sh - 11, 3, 2.6, 'cream', 3); T(10, sh, 18, sh - 11, 3, 2.6, 'cream', 3); b.rect(X - 21, F + sh - 15, 6, 5, 'skinB', 4, id); b.rect(X + 15, F + sh - 15, 6, 5, 'skinB', 4, id); }
    else { const sw = walking ? Math.sin(a) * 5 : 0; T(-10, sh, -12 - sw, sh + 13, 3, 2.6, 'cream', 3); T(10, sh, 12 + sw, sh + 13, 3, 2.6, 'cream', 3); b.rect(Math.round(X - 15 - sw), F + sh + 12, 6, 5, 'skinB', 4, id); b.rect(Math.round(X + 9 + sw), F + sh + 12, 6, 5, 'skinB', 4, id); }
    // a red neckerchief, its ends flying behind him
    const fl = walking || o.air ? (Math.floor(o.t * 10) & 1) : 0;
    b.rect(X - 7, ty - 2, 14, 4, 'red', (px, py) => (py < ty ? 5 : 4), id); b.rect(X - f * 9 - 2, ty - 1 + fl, 5, 3, 'red', 3, id); b.rect(X - f * 12 - 2, ty + 1 - fl, 4, 3, 'red', 3, id);
    thiefHead(b, X + f, ty - 8, o, id, fl);
  }
  // his head, its middle at pixel (hx, hy): a face, a black mask over the eyes with its knot behind, a beanie with a headlamp
  function thiefHead(b, hx, hy, o, id, fl) {
    const f = o.face || 1, rows = (y0, y1, fn) => { const q0 = Math.max(0, y0), q1 = Math.min(b.H, y1); if (q1 <= q0) return; b.top = q0; b.clip = q1; fn(); b.top = 0; b.clip = 0; };
    b.ell(hx, hy, 10, 9.4, 'skinB', (px, py, nx, ny) => (nx * f > 0.3 ? 5 : ny > 0.55 ? 3 : 4), id);
    rows(hy - 5, hy + 1, () => b.ell(hx, hy, 10, 9.4, 'ink', (px, py, nx) => (nx * f > 0.2 ? 2 : 1), id));
    b.rect(hx - f * 11 - 2, hy - 4, 4, 2, 'ink', 2, id); b.rect(hx - f * 13 - 2, hy - 2 + fl, 4, 2, 'ink', 2, id);
    rows(hy - 12, hy - 5, () => b.ell(hx, hy - 0.5, 10.6, 10.2, 'navy', (px, py, nx) => (py >= hy - 7 ? 4 : nx * f > 0.25 ? 3 : 2), id));
    b.rect(hx + f * 6 - 2, hy - 10, 5, 4, 'fire', (px, py) => (py < hy - 8 ? 5 : 4), id, 1);
    // his eyes, white in the mask: they say how it is going
    const ex1 = hx + f * 5 - 2, ex0 = hx - f - 2, ey = hy - 4, pdx = f > 0 ? 2 : 0, look = o.lookUp ? -1 : 0;
    const eye = (x) => {
      if (o.blink) { b.rect(x, ey + 2, 4, 1, 'ink', 4, id); return; }
      if (o.expr === 'happy') { b.rect(x, ey + 2, 1, 1, 'white', 5, id); b.rect(x + 1, ey + 1, 2, 1, 'white', 5, id); b.rect(x + 3, ey + 2, 1, 1, 'white', 5, id); return; }
      if (o.expr === 'strain') { b.rect(x, ey + 1, 4, 2, 'white', 5, id); b.rect(x + pdx, ey + 1, 2, 2, 'ink', 0, id); return; }
      if (o.expr === 'alarm') { b.rect(x - (f > 0 ? 0 : 1), ey - 1, 5, 5, 'white', 5, id); b.rect(x + 1 + (f > 0 ? 1 : 0), ey + 1, 2, 2, 'ink', 0, id); return; }
      b.rect(x, ey, 4, 4, 'white', 5, id); b.rect(x + pdx, ey + 1 + look, 2, 2, 'ink', 0, id);
    };
    eye(ex0); eye(ex1);
    b.rect(hx + f * 9 - (f > 0 ? 0 : 1), hy + 1, 2, 3, 'skinB', 5, id);      // his nose
    const mx = hx + f * 4 - 2, my = hy + 5;
    if (o.expr === 'alarm') b.rect(mx + 1, my - 1, 3, 3, 'ink', 0, id);
    else if (o.expr === 'strain') { b.rect(mx, my - 1, 5, 2, 'white', 4, id); b.rect(mx, my + 1, 5, 1, 'ink', 1, id); }
    else if (o.expr === 'happy') { b.rect(mx, my - 1, 1, 1, 'ink', 1, id); b.rect(mx + 1, my, 3, 1, 'ink', 1, id); b.rect(mx + 4, my - 1, 1, 1, 'ink', 1, id); }
    else b.rect(mx + 1, my, 3, 1, 'ink', 1, id);
  }

  // ======================================================================================================
  // the giant's head. What never moves is drawn once (at three sizes: he swells as he breathes in); his nostril, mouth, brow, eye and the
  // tip of his cap are drawn on a copy each frame. sw: 0, 1 or 2 units larger all round
  // ======================================================================================================
  function buildHead(sw) {
    const hb = HD.Buf(HO.w * Z, HO.h * Z, true), Q = pen(hb, HO.x * Z, HO.y * Z), H0 = R.head, cx = H0.cx, cy = H0.cy, rx = H0.rx + sw, ry = H0.ry + sw, lx = -0.62, ly = -0.55;      // the lamp is up and to his left
    const sk = (nx, ny) => { const z = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)), l = nx * lx + ny * ly + 0.45 * z; return l > 0.62 ? 5 : l > 0.3 ? 4 : l > -0.05 ? 3 : l > -0.4 ? 2 : 1; };
    // the jaw and chin (set back behind the nose, where the rules have his face), then the skull
    Q.ell(cx - 38, cy + 34, 28, 20, 'skin', (wx, wy, nx, ny) => sk(nx * 0.7 - 0.3, ny * 0.6 + 0.3));
    Q.ell(cx, cy, rx, ry, 'skin', (wx, wy, nx, ny) => sk(nx, ny));
    // stubble: the jaw a step darker, a clean edge
    { const ri = r('skin'); for (let y = 0; y < hb.H; y++) for (let x = 0; x < hb.W; x++) { const i = y * hb.W + x; if (hb.R[i] !== ri) continue; const ux = (x + 0.5) / Z + HO.x - cx, uy = (y + 0.5) / Z + HO.y - cy; if (uy > 30 - (ux + 60) * 0.12 && ux < 4 && hb.S[i] > 1) hb.S[i] -= 1; } }
    Q.ell(cx - 36, cy + 18, 10, 6, 'blush', (wx, wy, nx, ny) => (nx * nx + ny * ny > 0.55 ? -9 : 3));      // the cheek
    // the nose: a big soft one, a wart on it; the wing of the nostril
    Q.ell(cx - 58, cy - 1, 8, 13, 'skin', (wx, wy, nx, ny) => sk(nx * 0.6 - 0.3, ny * 0.5 - 0.3));
    Q.ell(cx - 65, cy + 14, 12.5, 12, 'skin', (wx, wy, nx, ny) => sk(nx * 0.85 - 0.1, ny * 0.85));
    Q.ell(cx - 57, cy + 21, 6, 4, 'skin', (wx, wy, nx, ny) => (ny < 0 ? -9 : 2));
    Q.ell(cx - 61, cy + 6, 2.2, 2, 'skin', (wx, wy, nx, ny) => (-nx - ny > 0.3 ? 5 : 2));
    // the folds of an old face: from his nose to his mouth, at the corner of his eye
    Q.line(cx - 50, cy + 24, cx - 43, cy + 35, 'skin', 2, 2);
    [[-33, -14, -25, -18], [-33, -10, -24, -10], [-33, -6, -25, -2]].forEach(([x0, y0, x1, y1]) => Q.line(cx + x0, cy + y0, cx + x1, cy + y1, 'skin', 2, 1));
    // the ear, with its fold
    Q.ell(cx + 14, cy + 4, 9, 14, 'skin', (wx, wy, nx, ny) => (nx * nx + ny * ny > 0.62 ? (nx < 0 ? 4 : 3) : ny < 0 ? 4 : 3));
    Q.ell(cx + 15.5, cy + 5, 4.6, 8.5, 'skin', (wx, wy, nx, ny) => { const d = nx * nx + ny * ny; return d > 0.62 ? (nx < 0.2 ? 2 : -9) : d < 0.2 ? 2 : -9; });      // the fold: a curved line and a small hollow
    // hair at the back and a sideburn
    Q.ell(cx + 32, cy - 10, 26, 30, 'wood', (wx, wy, nx, ny) => (wx < (cx + 22) * Z || ny > 0.6 ? -9 : nx * nx + ny * ny > 0.75 ? 3 : (wx + wy) % 9 < 2 ? 5 : 4));
    Q.ell(cx + 4, cy - 2, 3.5, 10, 'wood', (wx, wy, nx, ny) => (ny > 0.5 ? -9 : 3));
    // the nightcap: stripes round his head, a rolled brim
    const capTop = (ux) => cy - ry * Math.sqrt(Math.max(0, 1 - ((ux - cx) / rx) * ((ux - cx) / rx))), RED = r('red'), CRM = r('cream');
    for (let x = Math.max(0, (cx - 58 - HO.x) * Z); x < hb.W; x++) {
      const ux = (x + 0.5) / Z + HO.x, yt = capTop(ux), yb = cy - 22 + (ux - cx) * 0.22; if (yb <= yt) continue;
      for (let y = Math.max(0, Math.floor((yt - HO.y) * Z)); y <= Math.min(hb.H - 1, Math.ceil((yb - HO.y) * Z)); y++) {
        const uy = (y + 0.5) / Z + HO.y, i = y * hb.W + x, s0 = sk((ux - cx) / rx, (uy - cy) / ry);
        if (uy > yb - 4) { hb.R[i] = CRM; hb.S[i] = uy > yb - 0.6 ? 2 : uy < yb - 3.2 ? Math.max(3, s0) : Math.max(2, s0 - 1); }
        else { const st2 = Math.floor((ux * 0.55 + uy * 0.85) / 7) & 1; hb.R[i] = st2 ? RED : CRM; hb.S[i] = st2 ? Math.max(2, s0 - 1) : Math.max(3, s0 - 1); }
        hb.EM[i] = 0; } }
    // a dark line round him, as round every figure
    { const W0 = hb.W, mark = [], INK = r('ink'); for (let y = 1; y < hb.H - 1; y++) for (let x = 1; x < W0 - 1; x++) { const i = y * W0 + x; if (hb.R[i] < 0 && (hb.R[i - 1] >= 0 || hb.R[i + 1] >= 0 || hb.R[i - W0] >= 0 || hb.R[i + W0] >= 0)) mark.push(i); } for (const i of mark) { hb.R[i] = INK; hb.S[i] = 1; hb.EM[i] = 2; } }
    // for laying it down fast: where each row begins and ends (a row with a gap in it: -1, and it is laid pixel by pixel)
    const sp = new Int16Array(hb.H * 2);
    for (let y = 0; y < hb.H; y++) { let a = -1, c = -1; for (let x = 0; x < hb.W; x++) if (hb.R[y * hb.W + x] >= 0) { if (a < 0) a = x; c = x; } let solid = true; for (let x = a; a >= 0 && x <= c; x++) if (hb.R[y * hb.W + x] < 0) { solid = false; break; } sp[y * 2] = a < 0 ? 0 : solid ? a : -1; sp[y * 2 + 1] = c + 1; }
    return { b: hb, sp };
  }
  function stampRows(dst, src, sp, dx, dy) {
    const DW = dst.W, SW = src.W;
    for (let y = Math.max(0, -dy); y < Math.min(src.H, dst.H - dy); y++) { let a = sp[y * 2]; const c = Math.min(sp[y * 2 + 1], DW - dx);
      if (a < 0) { for (let x = Math.max(0, -dx); x < c; x++) { const si = y * SW + x, rr = src.R[si]; if (rr < 0) continue; const di = (y + dy) * DW + x + dx; dst.R[di] = rr; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; } continue; }
      a = Math.max(a, -dx); if (c <= a) continue; const so = y * SW, o = (y + dy) * DW + dx;
      dst.R.set(src.R.subarray(so + a, so + c), o + a); dst.S.set(src.S.subarray(so + a, so + c), o + a); dst.EM.set(src.EM.subarray(so + a, so + c), o + a); }
  }
  // st: { nostril, out, bob, awake, twitch, slit, open (0..1), lookX, lookY }
  function headFace(Q, st) {
    const H0 = R.head, cx = H0.cx, cy = H0.cy, b = Q.b, lx = -0.62, ly = -0.55;
    // the nostril, wider as he breathes in; the mouth, open while he breathes out
    Q.ell(cx - 70, cy + 21, 3 + st.nostril, 1.6 + st.nostril * 0.4, 'skin', 0);
    Q.line(cx - 58, cy + 39, cx - 38, cy + 38, 'skin', 1, 2); Q.line(cx - 57, cy + 41, cx - 42, cy + 41, 'blush', 2, 2);
    if (st.out) { Q.ell(cx - 54, cy + 39.5, 5.5, 2.6, 'ink', (wx, wy, nx, ny) => (ny > 0.3 ? 2 : 0)); Q.rect(cx - 57, cy + 37.5, 6, 1, 'white', 3); }
    // the tip of his cap down his back, its bobble
    const tipY = cy - 30 + st.bob;
    Q.tube(cx + 40, cy - 44, 366, tipY, 10, 5, 'red', 2); Q.ell(cx + 30, tipY + 2, 5.5, 5.5, 'cream', (wx, wy, nx, ny) => (nx * lx + ny * ly > 0.2 ? 5 : 3));
    // the brow: bushy, up when he stirs
    const ex = cx - 48, ey = cy - 12, browUp = st.awake ? 4 : st.twitch, browA = st.awake ? 0.25 : 0;
    for (let k = 0; k < 60; k++) { const x = Q.X(ex - 13) + k, y = Q.Y(ey - 13 - browUp) - Math.round(Math.sin(k / 59 * Math.PI) * 6) + Math.round((k - 30) * browA * 0.3), tuft = k % 5 === 2 ? 2 : 0; b.rect(x, y - tuft, 1, 8 + tuft, 'wood', k > 6 && k < 52 ? (tuft ? 4 : 3) : 2); }
    if (st.open > 0) {
      // the eye, open: dark round it, the white, veins, a green iris that finds you, the lid pulled right up
      const oh = Math.max(1, Math.round(12 * st.open)), ew = 16;
      Q.ell(ex, ey - 1, ew + 2, oh + 2, 'skin', 1);
      Q.ell(ex, ey - 1, ew, oh, 'white', (wx, wy, nx, ny) => (ny < -0.45 ? 3 : nx > 0.6 ? 3 : 5), 0, 1);
      if (st.open > 0.6) [[9, -3, 15, -1], [8, 4, 14, 3], [-11, 3, -15, 1], [-10, -5, -14, -4]].forEach(([a0, b0, a1, b1]) => Q.line(ex + a0, ey + b0, ex + a1, ey + b1, 'red', 3, 1, 0, 1));
      const ix = ex - 3 + st.lookX * 5, iy = ey - 1 + st.lookY * 3;
      Q.rows(ey - 1 - oh, ey - 1 + oh, () => {
        Q.ell(ix, iy, 7.5, 7.5, 'velvet', (wx, wy, nx, ny) => { const d = nx * nx + ny * ny; return d > 0.74 ? 1 : d < 0.34 ? 3 : ny < -0.2 ? 5 : 4; }, 0, 1);
        Q.ell(ix, iy, 3.3, 3.7, 'ink', 0, 0, 1); Q.rect(ix + 1.5, iy - 4.5, 3, 3, 'white', 5, 0, 1); Q.rect(ix - 3.5, iy + 2.5, 1.5, 1.5, 'white', 4, 0, 1); });
      Q.line(ex - ew, ey - 1 - oh, ex + ew, ey - 1 - oh, 'skin', 1, 3);
    } else {
      // shut: the lid, the line of the lashes curving down, lashes; a slit of white when he is close to waking
      Q.ell(ex, ey - 2, 12, 7, 'skin', (wx, wy, nx, ny) => (ny > 0.5 ? 2 : nx < -0.2 ? 4 : 3));
      for (let k = 0; k <= 48; k++) { const x = Q.X(ex - 12) + k, y = Q.Y(ey + 3) + Math.round(Math.sin(k / 48 * Math.PI) * 5); b.rect(x, y, 1, 2, 'ink', 1); if (k % 6 === 2) b.rect(x - 1, y + 2, 2, 3, 'ink', 1); }
      if (st.slit) { Q.rect(ex - 7, ey + 3, 14, 1, 'white', 4); Q.rect(ex - 3, ey + 3, 3, 1, 'ink', 0); }
    }
  }

  // ======================================================================================================
  // the view. Sideways he can move a little without it moving, and it leads the way he has been walking; up and down it follows the ledge
  // he stands on (not each jump), and keeps the top of his tower in. On a first visit it starts on the giant's face and slides to him
  // ======================================================================================================
  function camera(sc, fx, dt) {
    const sim = sc.sim, p = sim.p, VU = VH / Z, rp = R.rope;
    if (fx.cxw === null) { fx.cxw = p.x; fx.gy = p.y; }
    if (p.x > fx.cxw + 9) fx.cxw = p.x - 9; else if (p.x < fx.cxw - 9) fx.cxw = p.x + 9;
    // it leads the way he walks, also at the slow walk of a tall tower, once he has kept one way for a third of a second (a step
    // back to catch a leaning tower does not swing the view); on the table it leans towards his face, less so when he heads home
    const dir = Math.abs(p.vx) > 20 ? Math.sign(p.vx) : 0; if (dir && dir === fx.dir) fx.dirT += dt; else { fx.dir = dir; fx.dirT = 0; }
    if (dir && fx.dirT > 0.33 && (p.x - fx.cxw) * dir > 8.99) fx.lead += (dir * 26 - fx.lead) * Math.min(1, dt / 0.9);      // only while he pushes the view along: then he and the view move as one, and he does not stutter on the screen
    const lean = clamp((fx.cxw - 100) / 120, 0, 1) * 34 * (0.65 + 0.35 * fx.lead / 26);
    const tx = clamp(Math.round(fx.cxw * Z) + Math.round((fx.lead + lean) * Z) - W / 2, 0, BW - W);
    if (p.on) fx.gy = p.on === 'rope' ? rp.y0 + (rp.y1 - rp.y0) * clamp((p.x - rp.x0) / (rp.x1 - rp.x0), 0, 1) : p.y; else if (p.y > fx.gy) fx.gy = p.y;
    const ty = clamp(Math.min(fx.gy - VU * 0.66, p.y - K.PH - sim.height() - 34) * Z, 0, BH - VH);      // he stands two thirds of the way down: the shelf above and a tall tower are in view
    if (fx.cy === null) { fx.cy = ty; fx.vy = 0; }
    else if (dt > 0) {
      // a damped spring: it starts gently and comes to rest without creeping (the first version lurched off and then crawled for 0.7 s)
      const w = 10; fx.vy += (w * w * (ty - fx.cy) - 2 * w * fx.vy) * dt; let ny = fx.cy + fx.vy * dt;
      if (Math.abs(ty - ny) < 0.5 && Math.abs(fx.vy) < 8) ny = ty;
      // he never leaves the picture: his feet stay above its lower edge (a long fall), the top of his tower under the strip (a jump)
      const lo = p.y * Z - (VH - 64), hi = (p.y - K.PH - sim.height()) * Z - 30;
      if (ny > hi) ny = hi; if (ny < lo) ny = lo;
      ny = clamp(ny, 0, BH - VH); fx.vy = (ny - fx.cy) / dt; fx.cy = ny;
    }
    let x = tx, y = Math.round(fx.cy);
    const u = sc.pan === undefined ? 1 : sc.pan;
    if (u < 1) { const s = u * u * (3 - 2 * u), ix = 158 * Z, iy = clamp(Math.round((R.head.cy - VU * 0.37) * Z), 0, BH - VH); x = Math.round(ix + (x - ix) * s); y = Math.round(iy + (y - iy) * s); }
    cam.x = x; cam.y = y;
  }

  // ---------- through the window: the far layer behind the panes, and on its sky the stars, the moon going down, clouds drifting ----------
  function farFill(b, t, dawnU) {
    const x0 = WIN.x0 * Z - cam.x, x1 = WIN.x1 * Z - cam.x, y0 = WIN.y0 * Z - cam.y, y1 = WIN.y1 * Z - cam.y; if (x1 <= 0 || x0 >= W || y1 <= 0 || y0 >= VH) return;
    const ox = FOX - Math.round(cam.x * 0.4), oy = FOY - Math.round(cam.y * 0.25), SKY = rk.sky, FW = FAR.W, xa = Math.max(0, x0), xb = Math.min(W, x1), ya = Math.max(0, y0), yb = Math.min(VH, y1);
    for (let py = ya; py < yb; py++) { const fy = clamp(py - y0 + oy, 0, FAR.H - 1);
      for (let px = xa, i = py * W + xa; px < xb; px++, i++) { if (b.R[i] >= 0) continue; const j = fy * FW + clamp(px - x0 + ox, 0, FW - 1), rr = FAR.R[j]; b.R[i] = rr; b.S[i] = FAR.S[j]; b.EM[i] = FAR.EM[j]; b.ID[i] = rr === SKY ? 200 : 201; } }
    // drawn only where the sky shows: (fx, fy) is a place in the far layer
    const ell = (fx, fy, rx, ry, ramp, sh, em) => { const cx = fx + x0 - ox, cy = fy + y0 - oy, ri = r(ramp), fn = typeof sh === 'function';
      for (let py = Math.max(ya, Math.floor(cy - ry)); py <= Math.min(yb - 1, Math.ceil(cy + ry)); py++) { const ny = (py + 0.5 - cy) / ry; for (let px = Math.max(xa, Math.floor(cx - rx)); px <= Math.min(xb - 1, Math.ceil(cx + rx)); px++) { const nx = (px + 0.5 - cx) / rx; if (nx * nx + ny * ny > 1) continue; const i = py * W + px; if (b.ID[i] !== 200) continue; b.R[i] = ri; b.S[i] = fn ? sh(nx, ny) : sh; b.EM[i] = em; } } };
    for (let k = 0; k < 44; k++) { const bri = hash(k, 6); if (bri < dawnU * 1.3 || Math.sin(t * (1.3 + bri * 2) + k) < -0.85) continue; const s = bri > 0.78 ? 1.4 : 0.8; ell(4 + hash(k, 4) * (FW - 8), 4 + hash(k, 5) * FAR.H * 0.62, s, s, 'white', bri > 0.5 ? 5 : 4, 1); }
    { const mx = 172 - dawnU * 50, my = 196 + dawnU * 250;
      ell(mx, my, 22, 22, 'cream', (nx, ny) => (nx * 0.6 - ny * 0.7 < -0.5 ? 3 : nx * 0.6 - ny * 0.7 > 0.55 ? 5 : 4), 1);
      [[-7, -5, 5.5], [6, 7, 7], [9, -9, 3.6], [-4, 10, 2.8]].forEach(([dx, dy, rr]) => ell(mx + dx, my + dy, rr, rr * 0.85, 'cream', 3, 1)); }
    for (let k = 0; k < 3; k++) { const cx = ((t * (5 + k * 2) + k * 130) % (FW + 140)) - 70, cy = 150 + k * 62 + (k & 1 ? 20 : 0);
      [[0, 3, 32, 6], [-15, -2, 11, 8], [1, -6, 14, 11], [17, -1, 10, 7], [-27, 2, 8, 5]].forEach(([dx, dy, rx, ry]) => ell(cx + dx, cy + dy, rx, ry, 'cloud', (nx, ny) => (ny < -0.3 ? 5 : ny > 0.4 ? 3 : 4), 0)); }      // a flat base, a heaped top
  }

  // his eye in a frame at the edge of the screen, while his face is out of view: the same eye, at its own size. It grows when he wakes
  function eyePanel(b, fx, sim, t, meter) {
    const big = sim.awake ? clamp(sim.wt / 0.15, 0, 1) * (sim.wt < 1.7 ? 1 : clamp(1 - (sim.wt - 1.7) / 0.2, 0, 1)) : 0, w = 76 + Math.round(38 * big) * 2, h = 56 + Math.round(22 * big) * 2;
    const x0 = W - 6 - w + Math.round((1 - fx.inset) * (w + 10)), y0 = 58, hot = sim.awake || meter > 80, on = Math.sin(t * 9) > 0, cxs = (R.head.cx - 48 - HO.x) * Z, cys = (R.head.cy - 13 - HO.y) * Z, TW = r('tealw'), L = b.L;
    b.rect(x0 - 3, y0 - 3, w + 6, h + 6, 'ink', 0, 0, 1); b.rect(x0 - 2, y0 - 2, w + 4, h + 4, hot ? 'red' : 'gold', hot ? (on ? 5 : 4) : 4, 0, 1);
    for (let y = 0; y < h; y++) { const py = y0 + y; if (py < 0 || py >= b.H) continue; const sy = cys + y - (h >> 1);
      for (let x = 0; x < w; x++) { const px = x0 + x; if (px < 0 || px >= W) continue; const sx = cxs + x - (w >> 1), i = py * W + px, j = sy * HS.W + sx, rr = sx < 0 || sx >= HS.W || sy < 0 || sy >= HS.H ? -1 : HS.R[j];
        if (rr < 0) { b.R[i] = TW; b.S[i] = 2; b.EM[i] = 0; } else { b.R[i] = rr; b.S[i] = HS.S[j]; b.EM[i] = HS.EM[j]; } b.ID[i] = 0; L[i] = 1.8; } }
  }

  // ======================================================================================================
  // the frame
  // ======================================================================================================
  function newFx(sim) { return { sim, scatter: null, t: -1, landT: -9, lampRattle: 0, moth: 0, cxw: null, lead: 0, dir: 0, dirT: 0, gy: 0, cy: null, vy: 0, takeT: -9, nItems: 0, inset: 0 }; }

  const PROF = /[?&]prof=1/.test(location.search) ? (window.THProf = {}) : null;
  function frame(sc, ctx) {
    let tm = PROF ? performance.now() : 0; const mark = (k) => { if (PROF) { const n = performance.now(); PROF[k] = (PROF[k] || 0) + n - tm; tm = n; } };
    if (!U) { U = window.THRules; K = U.K; IT = U.ITEMS; R = U.ROOM; LG = U.LEDGE; rk = {}; ['rock', 'porcel', 'white', 'gold', 'red', 'ink', 'sp4', 'sp1', 'cream', 'rope', 'wood', 'skin', 'sky'].forEach((n) => { rk[n] = r(n); }); }
    const sim = sc.sim, p = sim.p, t = sc.clock, over = sc.state !== 'playing', e = sc.endT, fixed = window.Studio.fixed, pan = sc.pan === undefined ? 1 : sc.pan;
    if (!NB || VH !== sc.H) { VH = sc.H; NB = HD.Buf(W, VH); img = ctx.createImageData(W, VH); o32 = new Uint32Array(img.data.buffer); }
    if (!BG) { const t0 = performance.now(); BG = buildBG(); LT = lampLight(); liftCold(BG, LT); HEADS = [0, 1, 2].map(buildHead); HS = HD.Buf(HO.w * Z, HO.h * Z, true); FAR = buildFar(); window.THPixel.built = performance.now() - t0; }      // built: how long the room took to draw, for tools/dev
    if (!FX || FX.sim !== sim) FX = newFx(sim);
    const fx = FX, dt = fx.t < 0 ? 0 : clamp(t - fx.t, 0, 0.05); fx.t = t;
    camera(sc, fx, dt);
    const b = NB, P = pen(b, cam.x, cam.y), SX = P.X, SY = P.Y, dawnU = Math.min(1, sim.t / K.NIGHT), meter = sim.meter(), br = sim.breath(), F = R.floor;
    const seen = (x0, y0, x1, y1) => x1 * Z > cam.x && x0 * Z < cam.x + W && y1 * Z > cam.y && y0 * Z < cam.y + VH;      // is any of this piece of the room (units) in view?
    winCopy(b);      // the room and its light (the lamp, the lantern, the candles: worked out once)
    const dimBulb = hash(Math.floor(t * 7), 3) > 0.86;      // now and then the bulb flickers (the bulb itself: dimming the whole room's light for it cost a pass over every pixel)
    mark('copy'); farFill(b, t, dawnU); mark('far');

    // ---- the clock: three o'clock at the start, six at dawn; its pendulum behind the glass
    if (seen(CLK.x - 30, CLK.y - 30, CLK.x + 30, CLK.y + 112)) { const hr = (3 + 3 * dawnU) / 12 * TAU, mn = (dawnU * 3 % 1) * TAU, CX = CLK.x, CY = CLK.y;
      P.line(CX, CY, CX + Math.sin(hr) * 11, CY - Math.cos(hr) * 11, 'ink', 0, 3); P.line(CX, CY, CX + Math.sin(mn) * 17, CY - Math.cos(mn) * 17, 'ink', 1, 2); P.ell(CX, CY, 1.8, 1.8, 'gold', 4);
      const pa = Math.sin(t * Math.PI) * 0.16, px = CX + Math.sin(pa) * 50, py = CY + 28 + Math.cos(pa) * 50;
      P.rows(CY + 41, CY + 107, () => { P.line(CX, CY + 28, px, py, 'gold', 3, 2); P.ell(px, py, 5.5, 5.5, 'gold', (wx, wy, nx, ny) => (-nx - ny > 0.3 ? 5 : nx + ny > 0.5 ? 2 : 3)); }); }

    // ---- the giant's head: breathing, stirring, waking
    const swell = br.k === 'in' ? br.u * 2.2 : br.k === 'out' ? (1 - br.u) * 2.2 : 0, aw = sim.awake ? clamp(sim.wt / 0.9, 0, 1) : 0, lift = sim.awake ? Math.round(clamp((sim.wt - 0.5) / 0.8, 0, 1) * 24) : 0;
    const hs = { nostril: br.k === 'in' ? br.u * 1.5 : 0, out: br.k === 'out', bob: swell * 0.8 + Math.sin(t * 1.3) * 0.8, awake: sim.awake, twitch: !sim.awake && meter > 60 && Math.sin(t * (meter > 80 ? 19 : 8)) > 0.4 ? 1 : 0,
      slit: !sim.awake && meter > 88 && Math.sin(t * 4.2) > 0.55, open: aw, lookX: clamp((p.x - 276) / 120, -1, 0.3), lookY: clamp((p.y - 420) / 160, -0.6, 1) };
    const ex0 = (R.head.cx - 64) * Z, ey0 = (R.head.cy - 30 - lift) * Z, eyeIn = ex0 >= cam.x && ex0 + 64 <= cam.x + W && ey0 >= cam.y + 30 && ey0 + 60 <= cam.y + VH;      // his eye is wholly in view
    const headIn = seen(HO.x, HO.y - 26, HO.x + HO.w, HO.y + HO.h), inset = !eyeIn && pan >= 1 && !over;
    fx.inset += ((inset ? 1 : 0) - fx.inset) * Math.min(1, dt * 9); if (dt === 0) fx.inset = inset ? 1 : 0;      // it slides in and out; on the first frame of a night it is simply there
    { const Hd = HEADS[clamp(Math.round(swell), 0, 2)], hx0 = HO.x * Z - cam.x, hy0 = (HO.y - lift) * Z - cam.y;
      if (fx.inset > 0.02) { HS.R.set(Hd.b.R); HS.S.set(Hd.b.S); HS.EM.set(Hd.b.EM); headFace(pen(HS, HO.x * Z, HO.y * Z), hs); if (headIn) stamp(b, HS, hx0, hy0); }      // a copy with today's face on it, for the frame at the edge
      else if (headIn) { stampRows(b, Hd.b, Hd.sp, hx0, hy0); headFace(pen(b, cam.x, cam.y + lift * Z), hs); } }

    mark('head');
    // ---- the lamp: its cord, its shade, a rattle when the tower hits it; dust in its light, a moth
    if (sc.lampKick) { fx.lampRattle = 0.3; sc.lampKick = 0; } fx.lampRattle -= dt; fx.moth += dt * 3.1;
    if (seen(R.lamp.x0 - 40, 30, R.lamp.x1 + 40, R.lamp.y1 + 124)) { const L = R.lamp, rat = fx.lampRattle > 0 ? Math.sin(t * 60) * 1.4 : 0;
      P.rect(L.cx - 0.5 + rat * 0.5, 33, 1, L.y0 - 39, 'ink', 2);
      P.rect(L.cx - 4 + rat, L.y0 - 6, 8, 6, 'gold', (wx) => (wx < (L.cx + rat - 1) * Z ? 5 : wx > (L.cx + rat + 2) * Z ? 2 : 4));
      P.poly([[L.x0 + 11 + rat, L.y0], [L.x1 - 11 + rat, L.y0], [L.x1 + rat, L.y1], [L.x0 + rat, L.y1]], 'enamel', (wx, wy) => { const u = (wx / Z - L.cx - rat) / 22; return wy > (L.y1 - 1.5) * Z ? 1 : u < -0.45 ? 5 : u < -0.1 ? 4 : u > 0.5 ? 2 : 3; });
      P.rect(L.x0 + rat, L.y1 - 1, L.x1 - L.x0, 1, 'enamel', 5);
      P.ell(L.cx + rat, L.y1 + 1.5, 6, 3.2, 'fire', (wx, wy, nx, ny) => (nx * nx + ny * ny < 0.4 ? (dimBulb ? 4 : 5) : (dimBulb ? 3 : 4)), 0, 1);      // the bulb: it hangs no lower than the rules' lamp does, give or take a hair
      for (let i = 0; i < 22; i++) { const u = (t * (0.05 + hash(i, 9) * 0.06) + hash(i, 8)) % 1; P.rect(L.cx - 34 + hash(i, 7) * 68 + Math.sin(t * 0.7 + i) * 6 + (u - 0.5) * (u * 40), L.y1 + 8 + u * 110, i % 3 ? 0.5 : 1, i % 3 ? 0.5 : 1, 'cream', 3, 0, 1); }
      const ma = fx.moth, mx = L.cx + Math.cos(ma) * 16 + Math.sin(ma * 2.3) * 5, my = L.y1 + 4 + Math.sin(ma * 1.7) * 7, wing = Math.floor(t * 20) & 1; P.rect(mx, my, 1.5, 1, 'cream', 4, 0, 1); P.rect(mx - 1, my - 1 + wing * 0.5, 1, 1, 'cream', 3, 0, 1); P.rect(mx + 1.5, my - 1 + wing * 0.5, 1, 1, 'cream', 3, 0, 1); }
    // ---- home: its name over the hole (gold once you carry something), an arrow to it on the floor; the candle in the den
    if (seen(0, F - 60, 60, F + 2)) { const has = (sim.st.items.length > 0 || sim.awake) && !over; HD.btext(b, 'HOME', Math.max(26, SX(15)), SY(F - 46), has ? 'gold' : 'cream', has ? 5 : 3, 'c', 2);
      if (has && p.on === 'floor' && p.x < 90 && Math.sin(t * 6) > -0.3) { const ax = 36 + Math.sin(t * 6) * 2; P.poly([[ax, F - 19], [ax + 7, F - 25], [ax + 7, F - 13]], 'gold', 5, 0, 1); P.rect(ax + 7, F - 21, 6, 4, 'gold', 5, 0, 1); } }
    [[SCN, 8, 0.5], [SIL, 7, 0.2], [DEN, 9, 0]].forEach(([c, hz, ph]) => { if (!seen(c.x - 4, c.y - 8, c.x + 4, c.y + 4)) return; const q = Math.floor(t * hz + ph) & 1; P.rect(c.x - 1 + q * 0.5, c.y - 4.5 - q * 0.5, 2, 4.5 + q * 0.5, 'fire', 3, 0, 1); P.rect(c.x - 0.5 + q * 0.5, c.y - 3, 1, 3, 'fire', 5, 0, 1); });      // three candle flames, each flickering at its own pace

    // ---- the clothesline: it sags under you and bounces; the washing on it swings
    if (seen(R.rope.x0 - 4, R.rope.y0 - 10, R.rope.x1 + 4, R.rope.y1 + 60)) { const rp = R.rope; let qx = rp.x0, qy = sim.top('rope', rp.x0);
      for (let x = rp.x0 + 2; x <= rp.x1; x += 2) { const y = sim.top('rope', x); if (x * Z >= cam.x - 8 && (x - 2) * Z <= cam.x + W + 8) { b.line(SX(qx), SY(qy) + 2, SX(x), SY(y) + 2, 'rope', 2, 1); P.line(qx, qy, x, y, 'rope', 4, 2); } qx = x; qy = y; }
      const sway = clamp(sim.rope.v * 0.04, -3, 3), peg = (x, y) => P.rect(x - 1, y - 3, 2, 6, 'wood', 4);
      [[0.2, 'sp1', 0], [0.38, 'sp2', 1], [0.7, 'cream', 2]].forEach(([u, ramp, kind]) => { const x = rp.x0 + (rp.x1 - rp.x0) * u, y = sim.top('rope', x), sx = sway * (kind & 1 ? -1 : 1), y2 = Math.round(y * Z);
        if (kind < 2) { P.rect(x - 4 + sx * 0.5, y + 2, 8, 16, ramp, (wx, wy) => (Math.floor((wy - y2) / 6) % 3 === 2 ? 2 : wx < (x + sx * 0.5 - 1) * Z ? 4 : 3)); P.rect(x - 4 + sx + (kind ? -6 : 0), y + 17, 14, 7, ramp, (wx, wy) => (wy > (y + 22.5) * Z ? 2 : 3)); P.rect(x - 4 + sx * 0.5, y + 2, 8, 2, 'white', 4); peg(x, y); }
        else { P.poly([[x - 10, y + 2], [x + 10, y + 2], [x + 10 + sx, y + 22], [x - 10 + sx, y + 22]], ramp, (wx, wy) => (wy > (y + 20.5) * Z ? 2 : 3)); P.rect(x + 1 + sx * 0.6, y + 10, 6, 6, 'sp2', 3); peg(x - 8, y); peg(x + 8, y); } });
      P.rect(rp.x0 - 1.5, rp.y0 - 2.5, 3, 4, 'gold', 4); P.rect(rp.x1 - 1.5, rp.y1 - 2.5, 3, 4, 'gold', 4); }

    mark('props');
    // ---- things lying about, falling, or broken: they catch a little light wherever they lie, so loot reads as loot
    let iid = 40; const labels = [];
    for (const Lo of sim.loose) {
      if (sim.inStack(Lo.id) || !seen(Lo.x - 30, Lo.y - 70, Lo.x + 30, Lo.y + 6)) continue;
      const I = IT[Lo.id];
      if (Lo.broken) { [[-8, 3, 1], [-4, 2.5, 2], [1, 4, 1.5], [6, 2.5, 2], [-6.5, 2, 1], [3.5, 2, 1.5]].forEach(([dx, w, h], k) => P.rect(Lo.x + dx, Lo.y - h, w, h, k % 2 ? 'porcel' : 'white', k % 2 ? 3 : 4)); continue; }
      const chk = Lo.id === 'chicken', walk = chk && Lo.rest && !sim.over ? Math.floor(Lo.x / 3) & 3 : undefined, face = chk ? (Lo.rest ? Lo.wdir : (Lo.vx < 0 ? -1 : 1)) : 1, cyI = Lo.y - I.h / 2 - (walk !== undefined ? 1 : 0);
      if (Lo.rest) { const sp = sprite(Lo.id, Lo.x < LAMP.x ? 1 : -1, { face, walk, blink: chk && (t * 0.7 + 0.3) % 1 < 0.06 }); stampLit(b, sp.b, Math.round(Lo.x * Z - cam.x - sp.w / 2), Math.round(cyI * Z - cam.y - sp.h / 2), 0.8, 2.4); }
      else { const id = iid++; drawItem(b, Lo.id, Lo.x, cyI, Lo.rot || 0, id, { face, flap: chk && Math.floor(t * 14) & 1 }); ring1(b, id); }
      if (Lo.rest && !over && !(Math.abs(Lo.x - p.x) < 26 && Math.abs(Lo.y - p.y) < 40)) { const lx = SX(Lo.x); let ly = SY(Lo.y - I.h) - 20; for (const q of labels) if (Math.abs(q[0] - lx) < 30 && Math.abs(q[1] - ly) < 15) ly -= 17;      // two things side by side: the second number goes above the first
        labels.push([lx, ly]); HD.btext(b, String(I.val), lx, ly, 'gold', 4, 'c', 2); }
      // loot glints: a little star on what shines, now and then
      if (Lo.rest && !over && !chk && Lo.id !== 'pillow') { const gl = (t * 0.5 + hash(I.val, I.w)) % 1; if (gl < 0.15) { const big = gl > 0.04 && gl < 0.11, gx = SX(Lo.x + I.w * 0.24), gy = SY(Lo.y - I.h * 0.78), q = big ? 5 : 3; b.rect(gx - q, gy - 1, q * 2 + 1, 2, 'white', 5, 0, 1); b.rect(gx - 1, gy - q, 2, q * 2 + 1, 'white', 5, 0, 1); } }
    }
    heroLight(b, 40, 49, 0.8, 2.4);

    mark('loose');
    // ---- the thief and his tower
    const g = sim.geom(), st = sim.st, carry = st.items.length > 0, sliding = st.slideOn.some(Boolean);
    if (sc.landed.length) fx.landT = t;
    if (st.items.length > fx.nItems) fx.takeT = t; fx.nItems = st.items.length;
    const showThief = !sim.caught && !(sim.escaped && e > 0.35);
    if (showThief) {
      const expr = sim.awake || sliding ? 'alarm' : p.leaveT > 0 || t - fx.takeT < 0.7 || sim.escaped ? 'happy' : st.items.length >= 4 ? 'strain' : '';
      drawThief(b, SX(p.x), SY(p.y), { face: p.face, walkA: p.on && Math.abs(p.vx) > 5 ? p.phase * Math.PI : null, air: !p.on, carry, squash: t - fx.landT < 0.12, brace: sliding, expr, blink: !expr && (t * 0.31 + 0.1) % 1 < 0.035, lookUp: carry && Math.abs(st.th) > 0.12, t }, 20);
      ring1(b, 20);
      const flapping = sim.chick && t - (sc.flapT || -9) < 0.3;
      g.forEach((q, k) => { const id = 30 + k;
        drawItem(b, q.id, q.cx, q.cy, st.th, id, { face: sim.chick.face, tell: q.id === 'chicken' && sim.chick.tell, flap: q.id === 'chicken' && flapping, blink: (t * 0.7 + 0.3) % 1 < 0.06 });
        if (st.slideOn[q.j]) { const on = Math.floor(t * 12) & 1; ring1(b, id, on ? 'red' : 'gold', 5); ringMore(b, id, on ? 'red' : 'gold', on ? 4 : 5, 2); }      // a thing that slides: a blinking frame three pixels wide
        else ring1(b, id, 'ink', 0); });
      heroLight(b, 20, 35, 1.45, 2.2);      // his headlamp lights him and his tower, and only them
    }
    mark('thief');
    const dots = (cx, cy, rr, n, k1) => { for (let k = 0; k < k1; k++) { const a = -Math.PI / 2 + k / n * TAU; b.rect(Math.round(cx + Math.cos(a) * rr) - 1, Math.round(cy + Math.sin(a) * rr) - 1, 3, 3, 'gold', 5, 0, 1); } };
    // standing on a thing to take it: a ring fills round it; pushing into the hole: the same
    if (p.takeId && p.takeT > 0 && !over) { const Lo = sim.loose.find((o) => o.id === p.takeId); if (Lo) dots(SX(Lo.x), SY(Lo.y - IT[Lo.id].h / 2), (IT[Lo.id].w / 2 + 5) * Z, 40, Math.ceil(40 * p.takeT / K.TAKE)); }
    if (p.leaveT > 0 && !over) dots(SX(13), SY(F - 20), 30, 36, Math.ceil(36 * p.leaveT / R.leave));
    // the lesson "stand still on it to take it": an arrow bobs over the nearest thing
    if (sc.lesson() === 'take' && !over && pan >= 1) { let near = null, nd = 1e9; for (const Lo of sim.loose) { if (Lo.broken || !Lo.rest || sim.inStack(Lo.id)) continue; const d = Math.abs(Lo.x - p.x) + (Lo.on === (p.on || 'floor') ? 0 : 400); if (d < nd) { nd = d; near = Lo; } }
      if (near) { const ax = near.x, ay = near.y - IT[near.id].h - 27 - Math.abs(Math.sin(t * 5)) * 4; P.rect(ax - 1.5, ay, 3, 7, 'gold', 5, 0, 1); P.poly([[ax - 5.5, ay + 7], [ax + 5.5, ay + 7], [ax, ay + 13]], 'gold', 5, 0, 1); } }
    // before the first move: who you are
    if (!sc.armed && !over && pan >= 1 && Math.sin(t * 6) > -0.5) { HD.btext(b, 'YOU', SX(p.x), SY(p.y - K.PH) - 36, 'gold', 5, 'c', 2); P.poly([[p.x - 4, p.y - K.PH - 9], [p.x + 4, p.y - K.PH - 9], [p.x, p.y - K.PH - 4]], 'gold', 5, 0, 1); }
    // the lamp's line: how tall can pass under it, shown while you walk the table with a tall tower
    if (p.on === 'table' && !over && sim.height() > 30) { const L = R.lamp, clear = LG.table.y - L.y1, tall = K.PH + sim.height(), x0 = L.x0 - 18, x1 = L.x1 + 18, yy = L.y1 + 1;
      if (tall >= clear) { P.rect(x0, yy, x1 - x0, 1.5, 'red', Math.sin(t * 10) > 0 ? 5 : 4, 0, 1); [x0 - 5, x1 + 5].forEach((cx2) => { for (let k = -6; k <= 6; k++) { b.rect(SX(cx2) + k - 1, SY(yy) + 1 + k, 3, 2, 'red', 5, 0, 1); b.rect(SX(cx2) + k - 1, SY(yy) + 1 - k, 3, 2, 'red', 5, 0, 1); } }); }      // too tall: a solid bar with a cross at each end (so not by colour alone)
      else for (let x = x0; x < x1; x += 4) P.rect(x, yy, 2, 1, 'cream', 3, 0, 1); }

    // ---- his breath across the table: streaks of mist; Zzz while he sleeps deeply, fewer the nearer he is to waking
    if (!sim.awake && seen(R.nose.x - K.WREACH, R.nose.y - 100, R.nose.x + 40, R.nose.y + 70)) {
      if (br.k === 'out') { for (let i = 0; i < 12; i++) { const u = ((t * 1.6 + i * 0.29) % 1), len = 6 + 9 * (1 - u); if (u > br.w + 0.25) continue; P.rect(R.nose.x - 4 - u * (K.WREACH - 30) - len, R.nose.y + 6 + Math.sin(i * 2.1) * 22 * u + u * 34, len, 1, 'white', u < 0.4 ? 4 : 3, 0, 1); } }
      else if (br.k === 'in' && br.u > 0.2) for (let i = 0; i < 7; i++) { const u = 1 - ((t * 1.2 + i * 0.21) % 1); P.rect(R.nose.x - 6 - u * 60, R.nose.y + 8 + Math.sin(i * 1.7) * 16 * u + u * 18, 1.5, 1, 'white', 3, 0, 1); }
      const zN = meter < 40 ? 3 : meter < 70 ? 2 : meter < 88 ? 1 : 0; for (let i = 0; i < zN; i++) { const u = (t * 0.35 + i / 3) % 1; zed(b, SX(R.head.cx - 56 - u * 30 + i * 4), SY(R.head.cy - 52 - u * 22), 10 + 4 * Math.floor(u * 3), u < 0.6 ? 5 : u < 0.85 ? 4 : 3); } }

    mark('marks');
    // ---- awake: his hand, its shadow where it will come down
    const hd = sim.hand;
    if (hd) {
      if (hd.st === 'wind') { const u = clamp(hd.t / K.WIND_UP, 0, 1), sx = SX(hd.sx), sy = SY(hd.sy), RR = K.REACH * Z;
        shadeBy(b, Math.round(sx - RR), sy - 8, Math.round(sx + RR), sy + 2, u > 0.5 ? -2 : -1, (x, y) => { const nx = (x - sx) / RR, ny = (y - sy + 3) / 8; return nx * nx + ny * ny < 1; });
        const n = 40; for (let k = 0; k < n; k++) { if ((k + Math.floor(t * 18)) % 3 === 0) continue; const a = k / n * TAU; b.rect(Math.round(sx + Math.cos(a) * RR) - 1, Math.round(sy - 2 + Math.sin(a) * 8), 3, 2, 'red', 5, 0, 1); } }
      const grab = sim.caught, liftU = grab ? clamp((e - 0.18) / 0.45, 0, 1) : 0, up = liftU * liftU * (3 - 2 * liftU) * 30;
      const shk = grab && e > 0.75 && e < 1.6 ? Math.sin(t * 34) * 2 : 0;
      const hy = (hd.st === 'wind' ? hd.y - 16 * clamp(hd.t / K.WIND_UP, 0, 1) : hd.y) - up, hx = hd.x + shk, slam = hd.st === 'slam' && !grab, wind = hd.st === 'wind';
      // caught: what was on your back flies off (a picture only: the night is over)
      if (grab) {
        if (!fx.scatter) fx.scatter = sim.geom().map((q, k) => ({ id: q.id, x: q.cx, y: q.cy, vx: (k % 2 ? 1 : -1) * (50 + hash(k, 21) * 90), vy: -150 - hash(k, 22) * 110, rot: sim.st.th, spin: (k % 2 ? 1 : -1) * (4 + hash(k, 23) * 5), rest: false }));
        fx.scatter.forEach((q, k) => {
          if (!q.rest) { const hh = IT[q.id].h / 2, y0 = q.y + hh; q.vy += (q.id === 'chicken' ? 300 : 800) * dt; q.x = clamp(q.x + q.vx * dt, 14, 232); q.y += q.vy * dt; q.rot += q.spin * dt;
            if (q.vy > 0) for (const l of R.ledges) { if (q.x < l.x0 || q.x > l.x1 || y0 > l.y + 0.5 || q.y + hh < l.y) continue;      // it comes down on whatever is under it
              q.y = l.y - hh; if (q.vy > 120 && q.id !== 'vase') { q.vy *= -0.35; q.vx *= 0.5; q.spin *= 0.4; } else { q.rest = true; q.rot = 0; } break; } }
          if (q.id === 'vase' && q.rest) { [[-8, 3, 1], [-4, 2.5, 2], [1, 4, 1.5], [6, 2.5, 2]].forEach(([dx, w, h], j) => P.rect(q.x + dx, q.y + IT.vase.h / 2 - h, w, h, j % 2 ? 'porcel' : 'white', j % 2 ? 3 : 4)); return; }
          drawItem(b, q.id, q.x, q.y, q.rot, 70 + k, { face: q.vx < 0 ? -1 : 1, flap: q.id === 'chicken' && !q.rest && Math.floor(t * 14) & 1 }); ring1(b, 70 + k);
        });
        heroLight(b, 70, 76, 0.8, 2.4);
      }
      // the arm: his shoulder is off the right edge; an elbow; the wrist, in a cream cuff
      const wrx = hx + 19, wry = hy - 11, sx2 = 376, sy2 = 456 - lift, ex2 = (wrx + sx2) / 2 + 8, ey2 = Math.min(wry, sy2) - 30, al = hyp(ex2 - wrx, ey2 - wry) || 1, ax = (ex2 - wrx) / al, ay = (ey2 - wry) / al;
      P.tube(ex2, ey2, sx2, sy2, 17, 21, 'navy', 2, 0, true, 1.25);
      P.tube(wrx + ax * 8, wry + ay * 8, ex2, ey2, 14, 17, 'navy', 2, 0, true, 1.25);
      { const qx = -ay, qy = ax, c0x = wrx + ax * 3, c0y = wry + ay * 3, c1x = wrx + ax * 11, c1y = wry + ay * 11;      // the cuff: a band across the wrist
        P.poly([[c0x + qx * 15.5, c0y + qy * 15.5], [c1x + qx * 16, c1y + qy * 16], [c1x - qx * 16, c1y - qy * 16], [c0x - qx * 15.5, c0y - qy * 15.5]], 'cream', (px, py) => { const d = ((px / Z - c0x) * qx + (py / Z - c0y) * qy) / 15.5; return d < -0.5 ? 5 : d > 0.55 ? 2 : d > 0.1 ? 3 : 4; }, 9); }
      if (grab) {
        // your legs kick out of the bottom of his fist, your head looks out of the top
        const kick = Math.sin(t * 17) * 3, ly = hy + 15;
        P.tube(hx - 3, ly, hx - 4 + kick, ly + 11, 1.8, 1.6, 'ink', 3, 21); P.tube(hx + 3, ly, hx + 4 - kick, ly + 11, 1.8, 1.6, 'ink', 3, 21);
        P.rect(hx - 7 + kick, ly + 11, 5, 2, 'ink', 2, 21); P.rect(hx + 2 - kick, ly + 11, 5, 2, 'ink', 2, 21);
        thiefHead(b, SX(hx - 2), SY(hy - 17), { face: -1, expr: 'alarm' }, 21, Math.floor(t * 10) & 1); ring1(b, 21); heroLight(b, 21, 21, 1.45, 2.2);
        // the fist: the back of the hand, four curled fingers, the thumb across them
        P.ell(hx, hy + 1, 22, 16, 'skin', (wx, wy, nx, ny) => (ny < -0.35 ? 4 : ny > 0.55 ? 2 : 3), 9);
        for (let k = 0; k < 4; k++) { const kx = hx - 15 + k * 10; P.ell(kx, hy + 11, 5.6, 6, 'skin', (wx, wy, nx, ny) => (ny < -0.2 ? 5 : nx > 0.55 ? 2 : 3), 9); P.rect(kx + 5, hy + 8, 0.5, 7, 'skin', 1, 9); }
        P.tube(hx - 21, hy + 3, hx - 4, hy + 12, 5.2, 4.6, 'skin', 3, 9); P.rect(hx - 6, hy + 10, 4, 3, 'cream', 4, 9);
      } else {
        // the open hand, palm down: knuckles, four fingers with a joint and a nail each, the thumb
        const len = slam ? 8 : wind ? 16 : 13, spread = wind ? 2.2 : slam ? 1.2 : 0.4;
        P.ell(hx, hy, 25, 15, 'skin', (wx, wy, nx, ny) => (ny < -0.35 ? 4 : ny > 0.6 ? 2 : 3), 9);
        for (let k = 0; k < 4; k++) {
          const kx = hx - 17 + k * 11.5, tx = kx + (k - 1.5) * spread, ty = hy + 7 + len;
          P.tube(kx, hy + 7, tx, ty, 4.6, 4, 'skin', k === 3 ? 2 : 3, 9);
          P.ell(kx, hy + 7, 4.8, 3.6, 'skin', (wx, wy, nx, ny) => (ny < 0 ? 5 : 4), 9);      // the knuckle
          P.rect((kx + tx) / 2 - 3, hy + 7 + len * 0.52, 6, 0.5, 'skin', 1, 9);      // the joint
          P.rect(tx - 2, ty + 1, 4, 3, 'cream', (wx, wy) => (wy < (ty + 2) * Z ? 5 : 4), 9);      // the nail
        }
        P.tube(hx - 21, hy - 1, hx - 31, hy + 9, 5.4, 4.6, 'skin', 3, 9); P.rect(hx - 34, hy + 9, 4, 3, 'cream', 4, 9);
      }
      ring1(b, 9);
      heroLight(b, 9, 9, 1.25, 2.4);      // his hand reads wherever it comes down, also in the dark under the table
    }

    mark('hand');
    // ---- dust where things land, shards of the vase, rings of noise, the worth of what you take
    sc.bits.forEach((q) => {
      if (q.kind === 'shard') { P.rect(q.x, q.y, 1.5, 1.5, q.c === 0 ? 'white' : 'porcel', q.c === 2 ? 2 : 4); return; }
      const u = q.t / 0.5; for (let k = 0; k < q.n; k++) { const a = Math.PI + (k / (q.n - 1)) * Math.PI, d = 3 + u * 16; P.rect(q.x + Math.cos(a) * d * 1.5, q.y - 2 + Math.sin(a) * d * 0.5, u < 0.5 ? 2 : 1.5, u < 0.5 ? 1.5 : 1, 'dust', u < 0.5 ? 4 : 3, 0, 1); }
    });
    sc.rings.forEach((q) => { const u = q.t / 0.8, rr = (6 + u * (16 + q.n * 1.2)) * Z, ramp = q.n > 30 ? 'red' : q.n > 12 ? 'gold' : 'cream', sh = u < 0.4 ? 5 : u < 0.7 ? 4 : 3; ring2(b, SX(q.x), SY(q.y), rr, ramp, sh); if (q.n > 30) ring2(b, SX(q.x), SY(q.y), rr - 5, ramp, sh - 1); });
    sc.pops.forEach((q) => HD.btext(b, q.s, clamp(SX(q.x), 26, 334), SY(q.y - 8 - q.t * 22), q.col === 'gold' ? 'gold' : 'cream', q.t < 0.6 ? 5 : 4, 'c', 2));

    // ---- his eye, in a frame, while his face is out of view
    if (fx.inset > 0.02) eyePanel(b, fx, sim, t, meter);
    // ---- he is awake and the hole is out of view: which way home is, at the screen's edge
    if (sim.awake && !over && !seen(0, F - 60, 60, F + 2) && Math.sin(t * 8) > -0.4) { const hy = clamp(SY(F - 46), 62, VH - 34);
      b.rect(0, hy - 5, 72, 24, 'ink', 1, 0, 1); b.rect(0, hy - 5, 72, 1, 'gold', 3, 0, 1); b.rect(0, hy + 18, 72, 1, 'gold', 3, 0, 1); b.poly([[4, hy + 7], [13, hy], [13, hy + 14]], 'gold', 5, 0, 1); HD.btext(b, 'HOME', 44, hy, 'gold', 5, 'c', 2); }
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

    // ---- a line of words, under the strip
    { const line = sc.line(); if (line && !over) { b.rect(0, 28, W, 24, 'ink', 1, 0, 1); b.rect(0, 52, W, 1, 'gold', 1, 0, 1); HD.btext(b, line, 180, 33, 'cream', 5, 'c', 2); } }
    // the thumb: where it went down, and how far it slid
    const sk = sc.stick;
    if (sk && !over && pan >= 1) { HD.ring(b, sk.ax, sk.y, 26, 'cream', 2); b.ell(sk.x, sk.y, 7, 7, 'cream', 3, 0, 1); }
    // the start: the name under his sleeping face, until the first tap
    if (pan <= 0 && !over && !fixed) { const ty = VH - 218;
      b.rect(26, ty, 308, 106, 'ink', 1, 0, 1); b.rect(26, ty, 308, 2, 'gold', 4, 0, 1); b.rect(26, ty + 104, 308, 2, 'gold', 3, 0, 1);
      HD.btext(b, 'CHAPTER ONE: THE KITCHEN', 180, ty + 8, 'cream', 3, 'c'); bigSay('TOP HEAVY', 180, ty + 19, 34, 'gold');
      HD.btext(b, 'GRAB LOOT. CARRY IT HOME', 180, ty + 64, 'cream', 5, 'c', 2); HD.btext(b, 'DO NOT WAKE THE GIANT', 180, ty + 84, 'cream', 5, 'c', 2);
      if (Math.sin(t * 5) > -0.4) { b.rect(86, ty + 116, 188, 24, 'ink', 1, 0, 1); HD.btext(b, sc.desk() ? 'PRESS ANY KEY' : 'TAP TO START', 180, ty + 121, 'gold', 5, 'c', 2); } }
    // the end card
    if (over) endCard(sc, sim, t, e, best);

    mark('ui');
    HD.resolve(b, null, o32, { night: 1, hour: HD.hourKeys(0.08 + 0.92 * dawnU, 'night'), vig: false }); mark('resolve');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const shx = sc.shake > 0 ? Math.round(Math.sin(t * 95) * sc.shake * 5) : 0;
    const RS = Math.round(ctx.canvas.width / W);
    if (RS <= 1) { if (shx) { ctx.fillStyle = '#141c2a'; ctx.fillRect(0, 0, W, VH); } ctx.putImageData(img, shx, 0); }
    else {
      // a computer window, where a game pixel is not a whole number of screen pixels: every game pixel is drawn as a block of RS x RS
      // (sharp), and the browser scales that down a little, smoothly. Letters stay crisp; drawn 1:1 and enlarged they blur
      if (!OC || OC.height !== VH) { OC = document.createElement('canvas'); OC.width = W; OC.height = VH; OX = OC.getContext('2d'); }
      OX.putImageData(img, 0, 0); ctx.imageSmoothingEnabled = false;
      if (shx) { ctx.fillStyle = '#141c2a'; ctx.fillRect(0, 0, W * RS, VH * RS); }
      ctx.drawImage(OC, shx * RS, 0, W * RS, VH * RS);
    }
    mark('blit');
  }

  function endCard(sc, sim, t, e, best) {
    const b = NB, u = clamp(e / 0.4, 0, 1); if (u < 0.3) return;
    const gold = sim.escaped, py = 60, ph = gold ? 196 : 156;      // high on the screen: what happened to you stays in view under it
    b.rect(10, py, 340, ph, 'ink', 1, 0, 1); b.rect(10, py, 340, 2, gold ? 'gold' : 'red', 4, 0, 1); b.rect(10, py + ph - 2, 340, 2, gold ? 'gold' : 'red', 3, 0, 1);
    if (gold) {
      bigSay('HOME!', 180, py + 10, 30, 'gold');
      const ids = sim.st.items.map((it) => it.id), shown = Math.min(ids.length, Math.max(0, Math.floor((e - 0.5) / 0.22) + 1)), done = e > 0.5 + ids.length * 0.22 + 0.15;
      let sum = 0; for (let k = 0; k < shown; k++) sum += IT[ids[k]].val;
      HD.btext(b, 'YOU CARRIED OUT ' + sum, 180, py + 48, done ? 'gold' : 'cream', 5, 'c', 2);
      const gap = ids.length > 5 ? 4 : 8, w = ids.reduce((a, id) => a + IT[id].w * Z + gap, -gap); let x = 180 - w / 2;
      ids.forEach((id, k) => { if (k < shown) { const pop = k === shown - 1 && !done ? -4 : 0; drawItem(b, id, 0, 0, 0, 60 + k, { face: 1, at: [x + IT[id].w, py + 132 - IT[id].h + pop] }); ring1(b, 60 + k); } x += IT[id].w * Z + gap; });
      heroLight(b, 60, 60 + ids.length, 1.7, 2.2);      // the haul on the card is lit as on your back, wherever the card hangs
      if (done) HD.btext(b, sim.haul >= 100 ? 'ALL SIX. A PERFECT NIGHT' : `BEST ${best} OF 100`, 180, py + 144, 'cream', 4, 'c');
    } else {
      bigSay('CAUGHT!', 180, py + 10, 30, 'red');
      HD.btext(b, wokeLine(sim), 180, py + 48, 'cream', 5, 'c', 2);
      HD.btext(b, sim.wokeBy === 'DAWN' ? 'GO HOME BEFORE THE SKY TURNS PINK' : 'WHAT FALLS MAKES NOISE. NEAR HIS EAR, MORE', 180, py + 74, 'cream', 4, 'c');
      HD.btext(b, `${sim.took} TAKEN  ${sim.fell} DROPPED${sim.smashed ? '  VASE SMASHED' : ''}`, 180, py + 94, 'cream', 3, 'c');
    }
    if (e > 1.2 && Math.sin(t * 5) > -0.4) HD.btext(b, sc.desk() ? 'SPACE OR CLICK TO RETRY' : 'TAP TO TRY AGAIN', 180, py + ph - 26, 'cream', 5, 'c', 2);
  }

  window.THPixel = { frame, cam, winCheck };      // cam: the view's corner in world pixels, for tools/dev/th_cam.py
})();
