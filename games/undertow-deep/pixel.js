// Undertow, chapter one: the picture. HD pixel art on the 360-wide grid (docs/visual-standard.md), drawn pixel by pixel with shared/hd.js.
// It reads the hunt (the rules' Sim in game.js and the page's marks) and never writes to them: the rules do not know it exists.
// Back to front: sky, stars, moon, clouds, the far port, mist, the far sea | the ship, her lamps and her crew | the cut sea, the deep,
// the kraken and its arm | harpoons, spray, the top strip, words.
(function () {
  'use strict';
  const HD = window.HD, TAU = Math.PI * 2, hyp = Math.hypot, W = 360;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hash = HD.hash, fbm = HD.fbm, RI = HD.RI;

  // ---------- colours of our own. The sea and all that lives in it gives its own light (drawn emissive), so its tones are chosen here ----------
  HD.addRamp('sea', ['#0b1c38', '#0f294b', '#14395f', '#194a72', '#205c85', '#2b7298']);      // the cut sea, deep to shallow
  HD.addRamp('seaG', ['#0d2942', '#113a56', '#174c6a', '#1d5e7c', '#25708e', '#31869e']);     // the same water in the arm's light, outer ring
  HD.addRamp('seaH', ['#103a4c', '#154c60', '#1b6074', '#227486', '#2b8896', '#389ea6']);     // inner ring
  HD.addRamp('bed', ['#091322', '#0e1b2f', '#15273f', '#1d3550', '#284662', '#375a76']);      // rock of the sea bed
  HD.addRamp('bedG', ['#0c2a34', '#123a44', '#1a4e58', '#24646c', '#307c80', '#409494']);     // rock in the arm's light
  HD.addRamp('arm', ['#073634', '#0d5650', '#16806e', '#27aa8c', '#5ed6ac', '#b8f6d8']);      // the kraken
  HD.addRamp('hurt', ['#3a0e1e', '#641830', '#962844', '#c44a5a', '#ea8078', '#ffc0b0']);     // the arm for the moment after a cut
  HD.addRamp('kelp', ['#061a1c', '#0a2a28', '#103e36', '#185444', '#226c52', '#308662']);
  HD.addRamp('navy', ['#0a1024', '#121c3a', '#1c2a52', '#28396a', '#384c84', '#4e64a0']);     // sailors' trousers, a painted hull
  HD.addRamp('blue', ['#0e1e3e', '#162f5e', '#204684', '#2e62aa', '#4884cc', '#78aee8']);
  HD.addRamp('coral', ['#3a1426', '#5c1e32', '#862c3e', '#b44648', '#de6c58', '#ffa078']);

  let U = null, SEA = 268, HZ = 256, MX = 180, BX = 180, BY = 606, RING = 9;      // the rules' numbers, read from game.js on the first frame
  let NB = null, img = null, o32 = null, GL = null, VH = 0, oy = 0, bot = 640;    // the frame, its pixels, the glow marks; the view's height; world y to row; the world y of the picture's foot
  let BG = null, BGS = null, MASK = null, STARS = null, FG = null, SHIP = null, SBOX = null, bgKey = '', TILES = null, FX = null;      // BGS: the still picture with the ship in it; MASK: where she is, above the water
  const MOON = { x: 300, y: 138, r: 15 };
  const TEST = { words: () => WORDS.size };      // for the tools: how many words have been cut (tools/dev/ud_spikes.py)

  // ---------- small tools ----------
  // a limb: a tapering tube with round ends, shaded across its width like a cylinder lit from the upper right (as HD.tube, but it may give light);
  // flat: one shade for all of it (the dark line round a limb is the same limb drawn a pixel wider first)
  function tube(b, x0, y0, x1, y1, r0, r1, ramp, base, id, em, flat) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, l1 = Math.sqrt(l2), m = Math.max(r0, r1), BW = b.W, ri = typeof ramp === 'number' ? ramp : RI[ramp], R = b.R, S = b.S, E = b.EM, D = b.ID;
    const ya = Math.max(b.top || 0, Math.floor(Math.min(y0, y1) - m)), yb = Math.min((b.clip || b.H) - 1, Math.ceil(Math.max(y0, y1) + m)), xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)), xb = Math.min(BW - 1, Math.ceil(Math.max(x0, x1) + m));
    for (let py = ya; py <= yb; py++) for (let px = xa; px <= xb; px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = r0 + (r1 - r0) * q;
      if (ex * ex + ey * ey > h * h) continue;
      const k = py * BW + px; R[k] = ri; E[k] = em; D[k] = id;
      if (flat) S[k] = base; else { const pd = ((px + 0.5 - x0) * -dy + (py + 0.5 - y0) * dx) / l1, s = (-dy / l1 * pd * 0.8 - dx / l1 * pd * 0.6) / h, v = base + (s > 0.35 ? 2 : s > -0.4 ? 1 : 0); S[k] = v < 0 ? 0 : v > 5 ? 5 : v; }
    }
  }
  // a dark line round a small figure, outside it: its own pixels keep their colours (the kit's outline darkens the figure's own edge, which eats a figure this small)
  function ring1(b, id) {
    const bx = b.box[id]; if (!bx) return; const BW = b.W, D = b.ID, x0 = Math.max(1, bx[0] - 1), x1 = Math.min(BW - 2, bx[2] + 1), y0 = Math.max(Math.max(1, b.top || 0), bx[1] - 1), y1 = Math.min((b.clip || b.H) - 2, bx[3] + 1), INK = RI.ink;
    for (let y = y0; y <= y1; y++) for (let x = x0, i = y * BW + x0; x <= x1; x++, i++) {
      if (D[i] === id) continue;
      if (D[i - 1] === id || D[i + 1] === id || D[i - BW] === id || D[i + BW] === id) { b.R[i] = INK; b.S[i] = 0; b.EM[i] = 2; D[i] = 0; }
    }
  }
  // part of one picture laid on another, where it has anything
  function stamp(dst, src, dx, dy, x0, y0, x1, y1, mk) {      // mk: pixels to keep off (the ship, when she is part of the still picture)
    const DW = dst.W, SW = src.W;
    for (let y = y0; y <= y1; y++) { const ty = y + dy; if (ty < 0 || ty >= dst.H) continue;
      for (let x = x0; x <= x1; x++) { const si = y * SW + x, r = src.R[si]; if (r < 0) continue; const tx = x + dx; if (tx < 0 || tx >= DW) continue; const di = ty * DW + tx; if (mk && mk[di]) continue; dst.R[di] = r; dst.S[di] = src.S[si]; dst.EM[di] = src.EM[si]; dst.ID[di] = 0; } }
  }
  // a patch of one colour that gives its own light (the same pixels as the kit's rect), kept off a mask
  function patch(x, y, w, h, ri, sh, mk) {
    const b = NB, ya = Math.max(Math.round(y), 0), yb = Math.min(Math.round(y + h), b.H), xa = Math.max(Math.round(x), 0), xb = Math.min(Math.round(x + w), W);
    for (let py = ya; py < yb; py++) for (let px = xa, i = py * W + xa; px < xb; px++, i++) { if (mk && mk[i]) continue; b.R[i] = ri; b.S[i] = sh; b.EM[i] = 1; b.ID[i] = 0; }
  }
  // a picture that slides over the sky and comes round again (the same pixels as the kit's blit), kept off a mask
  function drift(tile, off, y0, mk) {
    const b = NB, tw = tile.W, s0 = ((off % tw) + tw) % tw;
    for (let y = 0; y < tile.H; y++) { const dy = y + y0; if (dy < 0 || dy >= b.H) continue;
      for (let x = 0, sx = s0, di = dy * W, si = y * tw + s0; x < W; x++, di++) { const r = tile.R[si]; if (r >= 0 && !(mk && mk[di])) { b.R[di] = r; b.S[di] = tile.S[si]; b.EM[di] = tile.EM[si]; b.ID[di] = 0; } if (++sx === tw) { sx = 0; si = y * tw; } else si++; } }
  }
  // the kit's light of a lamp that does not move, worked out once: the pixels it reaches and what it adds to each. Added in the same order
  // with the same numbers as the kit adds them, so the light is the same to the last bit (the kit's falloff table is made again here)
  const FALL = new Float32Array(257); for (let i = 0; i < 257; i++) FALL[i] = Math.pow(Math.max(0, 1 - i / 256), 1.3);
  const FALLSQ = new Float32Array(1025); for (let i = 0; i <= 1024; i++) FALLSQ[i] = FALL[Math.min(255, (Math.sqrt(i / 1024) * 256) | 0)];
  function lightMap(x, y, r, s) {
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(VH - 1, Math.ceil(y + r)), r2 = r * r, inv = 1024 / r2, idx = [], val = [];
    for (let py = y0; py <= y1; py++) { const dy2 = (py - y) * (py - y); if (dy2 >= r2) continue; for (let px = x0; px <= x1; px++) { const d2 = (px - x) * (px - x) + dy2; if (d2 < r2) { idx.push(py * W + px); val.push(s * FALLSQ[(d2 * inv) | 0]); } } }
    return { idx: Int32Array.from(idx), val: Float64Array.from(val) };
  }
  // the arm's light in the water. glowMark: every pixel within rout of one part of the arm gets a 1 in the marks, within the inner radius a 2
  // (rin2 is that radius squared); glowApply: marked water, rock and shafts of light take the lit ramps. (Small functions of their own, for speed.)
  const GBOX = new Int32Array(4);
  function glowMark(x0, y0, x1, y1, rout, rin2, top) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, r2 = rout * rout, G = GL;
    const ya = Math.max(top, Math.floor(Math.min(y0, y1) - rout)), yb = Math.min(VH - 1, Math.ceil(Math.max(y0, y1) + rout)), xa = Math.max(0, Math.floor(Math.min(x0, x1) - rout)), xb = Math.min(W - 1, Math.ceil(Math.max(x0, x1) + rout));
    for (let py = ya; py <= yb; py++) for (let px = xa; px <= xb; px++) { const q = clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1), ux = px - x0 - dx * q, uy = py - y0 - dy * q, d2 = ux * ux + uy * uy; if (d2 > r2) continue; const k = py * W + px, v = d2 <= rin2 ? 2 : 1; if (G[k] < v) G[k] = v; }
    if (xa < GBOX[0]) GBOX[0] = xa; if (ya < GBOX[1]) GBOX[1] = ya; if (xb > GBOX[2]) GBOX[2] = xb; if (yb > GBOX[3]) GBOX[3] = yb;
  }
  function glowApply(b) {
    const SEAr = RI.sea, BEDr = RI.bed, G1 = RI.seaG, G2 = RI.seaH, BG1 = RI.bedG, SKYr = RI.sky, R = b.R, S = b.S, G = GL, gx0 = GBOX[0], gy0 = GBOX[1], gx1 = GBOX[2], gy1 = GBOX[3];
    for (let py = gy0; py <= gy1; py++) for (let px = gx0, k = py * W + gx0; px <= gx1; px++, k++) { const g = G[k]; if (!g) continue; G[k] = 0; const r = R[k]; if (r === SEAr) R[k] = g === 2 ? G2 : G1; else if (r === BEDr) R[k] = BG1; else if (r === SKYr) { R[k] = g === 2 ? G2 : G1; S[k] = Math.min(5, S[k] + 2); } }
  }
  // a straight line of one even width (the kit's line stamps squares, which swell at every step), in a colour that gives its own light
  function beam(b, x0, y0, x1, y1, t, ri, sh) {
    const dx = x1 - x0, dy = y1 - y0, steep = Math.abs(dy) >= Math.abs(dx), n = Math.max(1, Math.round(steep ? Math.abs(dy) : Math.abs(dx))), h = (t - 1) >> 1, R = b.R, S = b.S, E = b.EM, D = b.ID, BW = b.W, BH = b.H;
    for (let i = 0; i <= n; i++) { const x = Math.round(x0 + dx * i / n), y = Math.round(y0 + dy * i / n);
      for (let j = -h; j < t - h; j++) { const px = steep ? x + j : x, py = steep ? y : y + j; if (px < 0 || px >= BW || py < 0 || py >= BH) continue; const k = py * BW + px; R[k] = ri; S[k] = sh; E[k] = 1; D[k] = 0; } }
  }
  function addLight(LL, m) { const idx = m.idx, val = m.val; for (let j = 0, n = idx.length; j < n; j++) LL[idx[j]] += val[j]; }      // (a function of its own: the browser makes fast code of a short loop, not of one inside a very long function)
  // the arm: its body and the dark line round it in one go. A pixel within the limb's radius is body (shaded across its width, as tube does);
  // one within `edge` px more is line, unless a part drawn before has it as body. The same pixels as all the lines first and then all the bodies.
  function limb(b, x0, y0, x1, y1, r0, r1, ramp, base, edge) {
    const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, l1 = Math.sqrt(l2), m = Math.max(r0, r1) + edge, BW = b.W, ri = typeof ramp === 'number' ? ramp : RI[ramp], R = b.R, S = b.S, E = b.EM, D = b.ID;
    const ya = Math.max(b.top || 0, Math.floor(Math.min(y0, y1) - m)), yb = Math.min((b.clip || b.H) - 1, Math.ceil(Math.max(y0, y1) + m)), xa = Math.max(0, Math.floor(Math.min(x0, x1) - m)), xb = Math.min(BW - 1, Math.ceil(Math.max(x0, x1) + m));
    for (let py = ya; py <= yb; py++) for (let px = xa; px <= xb; px++) {
      const q = clamp(((px + 0.5 - x0) * dx + (py + 0.5 - y0) * dy) / l2, 0, 1), ex = px + 0.5 - x0 - dx * q, ey = py + 0.5 - y0 - dy * q, h = r0 + (r1 - r0) * q, d2 = ex * ex + ey * ey;
      if (d2 > (h + edge) * (h + edge)) continue;
      const k = py * BW + px;
      if (d2 > h * h) { if (D[k] === 2) continue; R[k] = ri; S[k] = 0; E[k] = 1; D[k] = 3; continue; }
      const pd = ((px + 0.5 - x0) * -dy + (py + 0.5 - y0) * dx) / l1, sd = (-dy / l1 * pd * 0.8 - dx / l1 * pd * 0.6) / h, v = base + (sd > 0.35 ? 2 : sd > -0.4 ? 1 : 0);
      R[k] = ri; S[k] = v < 0 ? 0 : v > 5 ? 5 : v; E[k] = 1; D[k] = 2;
    }
  }
  // words: a heavy face cut at its own size (HD.big), drawn once into a small picture and laid down from then on
  const WORDS = new Map();
  function word(str, size, ramp) {
    const key = size + '|' + ramp + '|' + str; let w = WORDS.get(key); if (w) return w;
    if (WORDS.size > 420) WORDS.clear();
    const m = HD.bigMask(str, size), b = HD.Buf(m.w + 4, m.bot - m.top + 6, true), d = HD.big(b, str, 2, 1, size, ramp, 'l');
    w = { b, w: m.w + 4, h: b.H, tw: d.w }; WORDS.set(key, w); return w;
  }
  // the largest of these sizes at which the words fit in maxW; x is the middle (or the left edge with align 'l'), y the top of the letters, in rows
  const fits = (str, sizes, maxW) => { for (const s of sizes) if (HD.bigMask(str, s).w + 4 <= maxW) return s; return sizes[sizes.length - 1]; };
  function say(str, x, y, sizes, ramp, maxW, align) {
    const w = word(str, fits(str, sizes, maxW), ramp);
    const x0 = Math.round(align === 'l' ? x : align === 'r' ? x - w.w : x - w.w / 2);
    stamp(NB, w.b, x0, Math.round(y) - 1, 0, 0, w.w - 1, w.h - 1); return w;
  }

  // ---------- the still parts ----------
  // the sky lightens toward the horizon in bands whose edges roll a little
  function skyShade(x, y) { const f = clamp((y + oy + 5 * Math.sin(x * 0.021 + 1) + 3 * Math.sin(x * 0.047)) / (HZ + oy), 0, 1); return f < 0.26 ? 0 : f < 0.48 ? 1 : f < 0.67 ? 2 : f < 0.83 ? 3 : f < 0.945 ? 4 : 5; }
  // shafts of light in the water: they come from the upper right, as all light here does, and take the colour of the sky of the hour
  const SHAFT = [[58, 22, 150], [128, 12, 96], [176, 30, 236], [262, 14, 124], [322, 26, 190], [398, 16, 150]];
  function seaShade(x, y) {
    const d = y - SEA + 5 * Math.sin(x * 0.031 + y * 0.004) + 3 * Math.sin(x * 0.012 + 2);
    return d < 44 ? 4 : d < 112 ? 3 : d < 196 ? 2 : d < 284 ? 1 : 0;
  }
  function inShaft(x, y) { const u = x + (y - SEA) * 0.42; for (const f of SHAFT) if (u >= f[0] && u < f[0] + f[1] && y - SEA < f[2] - (u - f[0] < f[1] * 0.5 ? 0 : 26)) return true; return false; }
  const bedTop = (x) => 630 - 46 * Math.pow(Math.abs(x - 180) / 180, 1.6) + 9 * (fbm(x * 0.06, 11) - 0.5) * 2 - 5 * (fbm(x * 0.17, 5) - 0.5);
  const fgTop = (x) => bot - 7 - 27 * Math.pow(Math.abs(x - 180) / 180, 1.7) - 7 * fbm(x * 0.08, 21);

  function buildBG(li) {
    const b = HD.Buf(W, VH, true);
    const rect = (x, y, w, h, r, s, em) => b.rect(x, y + oy, w, h, r, typeof s === 'function' ? (px, py) => s(px, py - oy) : s, 0, em || 0);
    const ell = (x, y, rx, ry, r, s, em) => b.ell(x, y + oy, rx, ry, r, typeof s === 'function' ? (px, py, nx, ny) => s(px, py - oy, nx, ny) : s, 0, em || 0);
    rect(0, -oy, W, HZ + oy, 'sky', skyShade);
    // the moon, with two clean rings of light round it
    ell(MOON.x, MOON.y, 32, 32, 'sky', (px, py) => Math.min(5, skyShade(px, py) + 1));
    ell(MOON.x, MOON.y, 23, 23, 'sky', (px, py) => Math.min(5, skyShade(px, py) + 2));
    ell(MOON.x, MOON.y, MOON.r, MOON.r, 'cream', (px, py, nx, ny) => (nx * 0.6 - ny * 0.7 < -0.5 ? 3 : 4), 1);
    [[-6, -4, 3.2], [3, 4, 4], [-3, 7, 2.2], [7, -5, 2.2], [-9, 4, 1.8]].forEach(([dx, dy, r]) => ell(MOON.x + dx, MOON.y + dy, r, r, 'cream', (px, py, nx, ny) => (nx - ny > 0.9 ? 2 : 3), 1));
    // the far sea, darker than the sky it mirrors
    rect(0, HZ, W, SEA - HZ, 'sky', (px, py) => (py < HZ + 2 ? 3 : py < HZ + 6 ? 2 : 1));
    // the sea, cut open
    rect(0, SEA, W, bot - SEA, 'sea', seaShade, 1);
    for (let y = SEA + 3; y < Math.min(bot, SEA + 240); y++) for (let x = 0; x < W; x++) if (inShaft(x, y)) { const sh = seaShade(x, y) - 1; if (sh >= 0) b.put(x, y + oy, 'sky', sh, 0, 1); }      // light from the sky, in the sky's colour of the hour
    // rock walls of the hollow the kraken lies in, with ledges
    for (let x = 0; x < W; x++) { const top = Math.round(bedTop(x)); if (top >= bot) continue;
      rect(x, top, 1, bot - top, 'bed', (px, py) => { const d = py - top, led = (py + Math.round(6 * fbm(px * 0.035, 31))) % 19; return d < 2 ? 4 : d < 5 ? 3 : led === 0 ? 3 : led < 3 ? 1 : 2; }, 1); }
    // what is left of earlier ships
    const wood = (x0, y0, x1, y1, r) => tube(b, x0, y0 + oy, x1, y1 + oy, r, r * 0.8, 'bed', 3, 0, 1);
    wood(34, bedTop(34) + 6, 55, 541, 3); wood(40, 560, 64, 553, 1.6); b.line(55, 541 + oy, 50, 532 + oy, 'bed', 5, 1, 0, 1);      // a broken mast with its yard
    const rib = (x, d, hgt) => { const y0 = bedTop(x) + 3; let px = x, py = y0; for (let k = 1; k <= 8; k++) { const q = k / 8, nx = x + d * 10 * q * q, ny = y0 - hgt * q; b.line(px, py + oy, nx, ny + oy, 'bed', q > 0.6 ? 5 : 4, 2, 0, 1); px = nx; py = ny; } };
    for (let i = 0; i < 4; i++) rib(298 + i * 12, 1, 34 - i * 6);      // the ribs of a hull
    if (li > 0) { wood(318, bedTop(318) + 4, 334, 566, 2.4); wood(322, 584, 344, 579, 1.3); }      // the skiff's mast, since the last hunt
    if (li > 1) { for (let i = 0; i < 3; i++) rib(72 + i * 13, -1, 30 - i * 5); }      // and the sloop's ribs
    // a chest it took from some ship, coral and a star on the rock
    { const cx = 66, cy = Math.round(bedTop(70)) + 1; b.rect(cx, cy - 8 + oy, 13, 8, 'wood', (px, py) => (py === cy - 8 + oy ? 5 : px === cx || px === cx + 12 || px === cx + 6 ? 2 : 4), 0, 1); b.rect(cx + 1, cy - 11 + oy, 11, 3, 'gold', (px, py) => (py === cy - 11 + oy ? 5 : 4), 0, 1); b.rect(cx + 5, cy - 6 + oy, 3, 2, 'gold', 5, 0, 1);
      [[-3, -1], [-5, 0], [14, -1], [16, 0], [18, -1], [-1, 0]].forEach(([dx, dy]) => b.rect(cx + dx, cy + dy + oy, 2, 1, 'gold', 4, 0, 1)); }
    const coral = (x, h, ramp) => { const y0 = Math.round(bedTop(x)) + 2; for (let k = -1; k <= 1; k++) { let px = x + k * 2, py = y0; for (let j = 1; j <= h - Math.abs(k) * 2; j++) { const nx = px + (j % 3 === 0 ? k : 0), ny = y0 - j; b.rect(Math.round(nx), ny + oy, 2, 1, ramp, j > h - 3 ? 4 : j > h * 0.4 ? 3 : 2, 0, 1); px = nx; py = ny; } } };
    coral(18, 12, 'coral'); coral(92, 9, 'sp2'); coral(276, 10, 'coral'); coral(346, 13, 'sp2'); coral(250, 7, 'gold');
    { const sx = 104, sy = Math.round(bedTop(104)) + 1 + oy; b.rect(sx - 3, sy, 7, 1, 'coral', 4, 0, 1); b.rect(sx - 1, sy - 2, 3, 5, 'coral', 4, 0, 1); b.rect(sx - 2, sy + 2, 1, 1, 'coral', 3, 0, 1); b.rect(sx + 2, sy + 2, 1, 1, 'coral', 3, 0, 1); b.put(sx, sy, 'coral', 5, 0, 1); }
    // the kraken: arms at rest along the bed, and over their roots its head, which looks up at the ship
    const rest = (pts, r0) => { const m = pts.length - 1; for (let pass = 0; pass < 2; pass++) for (let i = 1; i <= m; i++) { const k0 = (i - 1) / m, k1 = i / m, ra = r0 - (r0 - 2.4) * k0, rb = r0 - (r0 - 2.4) * k1; tube(b, pts[i - 1][0], pts[i - 1][1] + oy, pts[i][0], pts[i][1] + oy, ra + (pass ? 0 : 1.2), rb + (pass ? 0 : 1.2), 'arm', 0, 0, 1, !pass); } };
    const curl = (x, y, d, n, r0) => { const pts = []; for (let i = 0; i <= n; i++) { const k = i / n, a = k * k * 5.2; pts.push([x + d * (k * 96 - Math.sin(a) * 13 * k), y + 10 * Math.sin(k * 3.4) - (1 - Math.cos(a)) * 9 * k]); } rest(pts, r0); };
    curl(124, 648, -1, 13, 11); curl(236, 648, 1, 13, 11); curl(132, 682, -1, 12, 12); curl(228, 684, 1, 12, 12); curl(150, 716, -1, 10, 12); curl(210, 718, 1, 10, 12);
    ell(180, 619, 88, 82, 'arm', 0, 1);      // a dark line round the head
    ell(180, 619, 86.6, 80.6, 'arm', (px, py, nx, ny) => { const e = nx * nx + ny * ny, l = nx * 0.5 - ny * 0.75 + 0.55 * Math.sqrt(Math.max(0, 1 - e)); return e > 0.86 && nx * 0.5 - ny * 0.8 > 0.2 ? 2 : l > 0.86 ? 1 : 0; }, 1);
    [[-60, 28, 6, 3.6], [-30, 52, 5, 3], [56, 40, 6, 3.6], [-70, 62, 4, 2.4], [22, 62, 5, 3], [-14, 86, 6, 3.4], [58, 80, 5, 3], [-48, 104, 6, 3.4], [30, 112, 6, 3.4], [78, 58, 3.4, 2.2], [0, 128, 5, 3]]
      .forEach(([dx, dy, rx, ry]) => ell(180 + dx, 560 + dy, rx, ry, 'arm', (px, py, nx, ny) => (nx - ny > 0.6 ? 2 : 1), 1));      // spots, each drawn
    [[30, -6, 4, 2.4], [52, 8, 3, 2], [8, -14, 3, 1.8]].forEach(([dx, dy, rx, ry]) => ell(180 + dx, 560 + dy, rx, ry, 'arm', 2, 1));
    return b;
  }
  // rock in front of everything, at the foot of the picture
  function buildFG() {
    const b = HD.Buf(W, VH, true);
    for (let x = 0; x < W; x++) { const top = Math.round(fgTop(x)); if (top >= bot) continue;
      b.rect(x, top + oy, 1, bot - top, 'bed', (px, py) => { const d = py - oy - top, led = (py - oy + Math.round(5 * fbm(px * 0.05, 41))) % 13; return d < 1 ? 3 : d < 4 ? 2 : led === 0 ? 2 : led < 2 ? 0 : 1; }, 0, 1); }
    return b;
  }

  // clouds, mist and the far port are pictures of their own that slide over the sky
  function buildTiles() {
    const far = HD.Buf(520, 34, true), near = HD.Buf(640, 40, true), mist = HD.Buf(480, 9, true), port = HD.Buf(170, 70, true);
    const cloud = (b, cx, cy, w, rows) => rows.forEach((f, j) => { const ww = Math.round(w * f); b.rect(cx - (ww >> 1) + ((j * 5) % 7) - 3, cy + j * 2, ww, 2, 'cloud', j === 0 ? 5 : j < rows.length - 1 ? 4 : 3); });
    [[60, 4, 70], [190, 16, 96], [330, 6, 60], [440, 20, 84]].forEach(([x, y, w]) => cloud(far, x, y, w, [0.5, 0.86, 1, 0.74, 0.4]));
    [[80, 6, 120], [300, 18, 150], [520, 4, 104]].forEach(([x, y, w]) => cloud(near, x, y, w, [0.34, 0.62, 0.9, 1, 0.82, 0.5, 0.28]));
    for (let x = 0; x < 480; x++) { const h = clamp(Math.round(4 + 2.2 * Math.sin(x * TAU / 160) + 1.6 * Math.sin(x * TAU / 96 + 1) + 1.2 * Math.sin(x * TAU / 60 + 2)), 1, 9); mist.rect(x, 9 - h, 1, h, 'fog', (px, py) => (py === 9 - h ? 4 : 3)); }
    // the port: a headland with a lighthouse and a few lit windows
    for (let x = 0; x < 170; x++) { const h = Math.round(6 + 16 * Math.pow(Math.sin(Math.min(1, x / 150) * Math.PI * 0.62), 1.4) + 3 * fbm(x * 0.08, 3)); port.rect(x, 70 - h, 1, h, 'hill', (px, py) => (py === 70 - h ? 5 : 4)); }
    port.rect(36, 22, 7, 34, 'white', (px) => (px > 40 ? 4 : px > 37 ? 3 : 2)); port.rect(36, 34, 7, 5, 'red', (px) => (px > 40 ? 4 : 3)); port.rect(36, 47, 7, 4, 'red', (px) => (px > 40 ? 4 : 3));
    port.rect(34, 19, 11, 3, 'ink', 3); port.rect(36, 13, 7, 6, 'fire', 4, 0, 1); port.rect(35, 10, 9, 3, 'ink', 3); port.rect(39, 6, 1, 4, 'ink', 3);
    [[62, 52], [70, 49], [82, 51], [96, 47], [104, 50], [118, 48], [127, 51], [140, 53]].forEach(([x, y], i) => { port.rect(x - 3, y - 1, 8, 9, 'hill', 5); port.rect(x - 4, y - 3, 10, 2, 'hill', 3); port.rect(x, y + 2, 2, 2, 'fire', i % 3 ? 4 : 3, 0, 1); });
    return { far, near, mist, port };
  }

  // the ship, drawn once from the rules' own numbers (deck, mast, yard, band, where the harpooners stand); world x and y, no shift
  const LAMPS = [];      // where her lamps hang (for the light of each frame)
  function buildShip(lv, li) {
    const b = HD.Buf(W, 300, true), D = lv.deck, T = lv.top, Y = lv.yard, B0 = lv.band[0], B1 = lv.band[1], dl = lv.dl, dr = lv.dr;
    const paint = ['plank', 'navy', 'ink'][li], trim = ['cream', 'cream', 'red'][li], nest = lv.guards.some((g) => g.at === 'nest'), PR = RI[paint];
    LAMPS.length = 0;
    // stays and shrouds first: the sail hangs in front of them
    b.line(MX + 2, T + 3, dr + 35, D - 13, 'ink', 3); b.line(MX - 2, T + 3, dl - 13, D - 7, 'ink', 3);
    b.line(MX - 2, T + 9, dl - 4, D - 1, 'ink', 4); b.line(MX + 2, T + 9, dr + 4, D - 1, 'ink', 4);
    if (li > 0) { b.line(MX - 2, T + 9, dl + 6, D - 1, 'ink', 4); b.line(MX + 2, T + 9, dr - 6, D - 1, 'ink', 4);      // the bigger ships have ratlines to climb by
      for (let y = T + 30; y < D - 4; y += 7) { const k = (y - T - 9) / (D - 1 - T - 9); b.line(Math.round(MX - 2 + (dl - 4 - MX + 2) * k), y, Math.round(MX - 2 + (dl + 6 - MX + 2) * k), y, 'ink', 3); b.line(Math.round(MX + 2 + (dr - 6 - MX - 2) * k), y, Math.round(MX + 2 + (dr + 4 - MX - 2) * k), y, 'ink', 3); } }
    b.line(MX - 30, Y + 1, MX - 2, T + 5, 'ink', 3); b.line(MX + 30, Y + 1, MX + 2, T + 5, 'ink', 3);      // the yard's lifts
    // the hull: stern post, a dark seam under the deck, a painted stripe, planks, wet wood at the water, the keel below it
    const hull = [[dl - 15, D - 7], [dl - 11, D - 7], [dl - 10, D], [dr + 10, D], [dr + 13, D - 8], [dr + 19, D - 8], [dr + 15, D + 6], [dr + 7, SEA], [dr - 4, SEA + 14], [dl + 10, SEA + 14], [dl - 6, SEA], [dl - 14, D + 8]];
    b.poly(hull, paint, (px, py) => { const d = py - D; return d < 0 ? 3 : d < 4 ? 1 : py >= SEA - 3 ? 1 : (d - 7) % 5 === 4 ? 2 : d > 13 ? 3 : 4; });
    const over = (x0, x1, y, r, sh, em) => { for (let x = x0; x <= x1; x++) if (b.R[y * W + x] === PR) b.put(x, y, r, typeof sh === 'function' ? sh(x) : sh, 0, em || 0); };      // paint on the hull, only where the hull is
    over(dl - 16, dr + 20, D + 4, trim, 4); over(dl - 16, dr + 20, D + 5, trim, 3);
    if (li === 2) { for (let y = D + 8; y <= D + 13; y++) over(dl - 16, dr + 20, y, 'white', (x) => (y === D + 8 ? 4 : (x - dl + 200) % 13 < 5 && y > D + 8 && y < D + 13 ? 0 : 3)); }      // the whaler's white band and its painted ports
    if (li > 0) for (let x = dl + 14; x < dr - 6; x += 26) { const y = D + (li === 2 ? 16 : 10); b.rect(x - 1, y, 4, 4, 'wood', 1); b.rect(x, y + 1, 2, 2, 'fire', 4, 0, 1); }      // lit portholes
    b.rect(dl - 10, D, dr - dl + 20, 3, 'plank', (px, py) => (py === D ? 5 : 4));      // the deck's edge, pale
    b.rect(dl - 16, D - 9, 6, 2, 'wood', 4); b.rect(dr + 13, D - 10, 7, 2, 'wood', 4);
    tube(b, dr + 12, D - 5, dr + 36, D - 13, 1.6, 1.1, 'wood', 2, 0, 0);      // the bowsprit
    b.rect(dr + 8, D + 7, 1, 6, 'rope', 4); b.rect(dr + 6, D + 12, 5, 1, 'rope', 4); b.put(dr + 6, D + 11, 'rope', 4); b.put(dr + 10, D + 11, 'rope', 4);      // her anchor
    b.rect(dl - 8, SEA + 2, 3, 11, paint, 2);      // the rudder
    // the mast, its head, and the band of rope where it can be coiled (the band keeps its colour in any light: it is what the arm must find)
    b.rect(MX - 3, T, 6, D - T, 'wood', (px) => (px < MX - 1 ? 2 : px < MX + 2 ? 3 : 4));
    b.rect(MX - 4, T - 2, 8, 3, 'wood', 4);
    for (let y = T + 12; y < B0 - 6; y += 16) b.rect(MX - 3, y, 6, 1, 'ink', 3);
    b.rect(MX - 4, B0, 8, B1 - B0 + 1, 'rope', (px, py) => ((py - B0) % 3 === 2 ? 1 : px < MX - 1 ? 2 : px < MX + 2 ? 3 : 4), 0, 1);
    b.rect(MX - 5, B0 - 1, 10, 1, 'ink', 3); b.rect(MX - 5, B1 + 1, 10, 1, 'ink', 3);
    // the yard and her sail (the skiff's is furled)
    const foot = B0 - 7;
    if (foot - Y > 16) {
      for (let x = MX - 28; x <= MX + 28; x++) { const u = (x - MX) / 28, y1 = foot - Math.round(5 * (1 - u * u)) + (Math.abs(u) > 0.93 ? -1 : 0), seam = (x - MX + 28) % 9 === 0;
        b.rect(x, Y + 3, 1, y1 - Y - 3, 'cream', (px, py) => (py < Y + 5 ? 1 : py >= y1 - 1 ? 1 : seam ? 2 : u < -0.42 ? 2 : u > 0.5 ? 4 : 3)); }
      const ry = Y + 3 + Math.round((foot - Y) * 0.36); for (let x = MX - 24; x <= MX + 24; x += 6) b.rect(x, ry, 1, 3, 'ink', 4);      // reef points
    } else for (let x = MX - 29; x <= MX + 29; x++) { const h = 5 + Math.round(1.6 * Math.sin((x - MX) * 0.62)), tie = (x - MX + 29) % 10 === 4; b.rect(x, Y + 2, 1, h, tie ? 'rope' : 'cream', (px, py) => (tie ? 2 : py === Y + 2 ? 4 : py >= Y + h ? 2 : 3)); }
    b.rect(MX - 31, Y, 62, 3, 'wood', (px, py) => (py === Y ? 4 : py === Y + 1 ? 3 : 2)); b.rect(MX - 32, Y, 1, 3, 'ink', 3); b.rect(MX + 31, Y, 1, 3, 'ink', 3);
    if (nest) { b.rect(MX - 12, T + 20, 24, 3, 'wood', (px, py) => (py === T + 20 ? 4 : 2)); b.line(MX - 11, T + 23, MX - 4, T + 30, 'wood', 2); b.line(MX + 10, T + 23, MX + 3, T + 30, 'wood', 2); }
    // her lamps. A lamp lights what is within about two thirds of its reach, so they stand close enough that the whole deck is warm
    const lamp = (x, y, r, s) => { b.rect(x - 2, y - 4, 5, 1, 'ink', 3); b.rect(x - 2, y - 3, 5, 6, 'fire', (px, py) => (px === x && py > y - 2 ? 5 : 4), 0, 1); b.rect(x - 2, y + 3, 5, 1, 'ink', 3); b.put(x, y - 5, 'ink', 3); LAMPS.push({ x, y, r, s }); };
    const post = (x) => { b.rect(x, D - 14, 1, 14, 'ink', 3); b.rect(x - 1, D - 1, 3, 1, 'ink', 3); lamp(x, D - 18, 66, 3.1); };
    b.rect(dl - 13, D - 15, 1, 8, 'ink', 3); lamp(dl - 13, D - 19, 66, 3.1);
    b.rect(MX + 3, D - 19, 4, 1, 'ink', 3); lamp(MX + 7, D - 15, 66, 3.1);
    b.rect(dr + 24, D - 9, 1, 3, 'ink', 3); lamp(dr + 24, D - 3, 60, 3);
    if (li === 1) { post(dl + 48); post(dr - 42); }
    if (li === 2) { post(dl + 56); }
    if (foot - Y > 16) { b.rect(MX + 8, Y + 3, 1, 4, 'ink', 3); lamp(MX + 8, Y + 11, foot - Y > 40 ? 62 : 50, 2.6); }
    if (nest) { b.rect(MX + 12, T + 12, 1, 8, 'ink', 3); lamp(MX + 12, T + 9, 46, 2.6); }
    // on deck: the hatches new hands come up by, a deckhouse with a lit window, a barrel, a crate, the whaler's try-works, harpoons in their racks
    hatch(b, MX - 38, D, 0); hatch(b, MX + 22, D, 0);
    if (li > 0) { const hx = dl + (li === 1 ? 20 : 26), hw = 24; b.rect(hx, D - 12, hw, 12, 'plank', (px, py) => (px === hx || px === hx + hw - 1 ? 2 : (px - hx) % 6 === 0 ? 2 : 3)); b.rect(hx - 1, D - 14, hw + 2, 2, 'wood', (px, py) => (py === D - 14 ? 4 : 2));
      b.rect(hx + 4, D - 9, 5, 5, 'wood', 1); b.rect(hx + 5, D - 8, 3, 3, 'fire', 4, 0, 1); b.rect(hx + 14, D - 9, 5, 9, 'wood', 1); b.put(hx + 17, D - 5, 'gold', 4); }
    else { const bx = dl + 24; b.rect(bx, D - 9, 7, 9, 'wood', (px, py) => (py === D - 7 || py === D - 3 ? 1 : px > bx + 4 ? 4 : 3)); b.rect(bx + 1, D - 10, 5, 1, 'wood', 4); }
    { const cx = dr - (li ? 36 : 30); b.rect(cx, D - 7, 9, 7, 'plank', (px, py) => (py === D - 7 ? 4 : px === cx || px === cx + 8 ? 2 : 3)); b.line(cx, D - 6, cx + 8, D - 1, 'plank', 2); }
    if (li === 2) { const fx = MX + 46; b.rect(fx, D - 10, 20, 10, 'red', (px, py) => ((py - D + 10) % 3 === 2 || (px - fx + ((py - D + 10) / 3 | 0) * 3) % 6 === 0 ? 1 : 2)); b.rect(fx - 1, D - 11, 22, 1, 'ink', 3);
      b.rect(fx + 3, D - 6, 5, 5, 'fire', (px, py) => (py > D - 4 ? 4 : 3), 0, 1); b.rect(fx + 12, D - 6, 5, 5, 'fire', (px, py) => (py > D - 4 ? 4 : 3), 0, 1); b.rect(fx + 8, D - 17, 3, 6, 'ink', 3); LAMPS.push({ x: fx + 10, y: D - 4, r: 62, s: 3.2 }); }
    lv.guards.forEach((g) => { if (g.at === 'nest') return; const x = g.at === 'r' ? dr - 3 : dl + 2; for (let i = 0; i < 3; i++) { b.rect(x + i * 2 - 2, D - 13 + i, 1, 13 - i, 'cream', 3); b.put(x + i * 2 - 2, D - 14 + i, 'white', 5); } b.rect(x - 3, D - 5, 7, 1, 'wood', 2); });
    let x0 = W, y0 = 300, x1 = 0, y1 = 0; for (let i = 0; i < W * 300; i++) if (b.R[i] >= 0) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    SBOX = [x0, y0, x1, y1];
    return b;
  }
  function hatch(b, x, D, dy) { b.rect(x, D - 4 + dy, 17, 4, 'wood', (px, py) => (py === D - 4 + dy ? 4 : px === x || px === x + 16 ? 1 : (px - x) % 4 === 0 ? 2 : 3)); }

  // While she lies still (all of a hunt but its end) the ship is part of the still picture, her lamps' light is worked out once, and what
  // moves in the sky keeps off her by a mask: the same pixels as laying her in every frame, for less work.
  function still(lv) {
    TR = { sx: 0, sy: 0, c: 1, s: 0, D: lv.deck };
    BGS = HD.Buf(W, VH, true); BGS.R.set(BG.R); BGS.S.set(BG.S); BGS.EM.set(BG.EM); BGS.ID.set(BG.ID);
    MASK = new Uint8Array(W * VH); shipDraw(BGS, MASK);
    for (const L of LAMPS) L.maps = [0, 1].map((fl) => lightMap(L.x, L.y + oy, L.r - fl * 2, L.s - fl * 0.2));
    STARS = []; const top = -oy + 2, span = HZ - 30 - top;
    for (let i = 0; i < 90; i++) { const sx = Math.floor(hash(i, 1) * W), sy = Math.round(top + hash(i, 2) * span), br = hash(i, 3), dx = sx - MOON.x, dy = sy - MOON.y; if (dx * dx + dy * dy >= 35 * 35) STARS.push({ x: sx, y: sy + oy, br, i }); }
  }

  // ---------- the ship laid into the frame: where she is, how she heels; what is under the surface is seen through the water ----------
  let TR = { sx: 0, sy: 0, c: 1, s: 0, D: 246 };
  const tp = (x, y) => [MX + TR.c * (x - MX) - TR.s * (y - TR.D) + TR.sx, TR.D + TR.s * (x - MX) + TR.c * (y - TR.D) + TR.sy];      // a point of the ship, where it is now
  function shipDraw(b, mark) {      // mark: an array that gets a 1 wherever she is drawn above the water
    const t = SHIP, R = b.R, S = b.S, E = b.EM, D = b.ID, seaRow = SEA + oy, SEAr = RI.sea, SKYr = RI.sky, c = TR.c, s = TR.s, H = b.H;
    const sea = (di, si) => { let base = S[di]; if (R[di] === SKYr) base += 1; else if (R[di] !== SEAr) return; const d = t.S[si] >= 4 || t.EM[si] === 1 ? 1 : t.S[si] >= 3 ? 0 : -1, v = base + d; R[di] = d ? SEAr : RI.seaG; S[di] = v < 0 ? 0 : v > 5 ? 5 : v; };      // what is under the surface: a lighter or darker shape in the water
    if (s === 0) {      // upright: row for row
      for (let y = SBOX[1]; y <= SBOX[3]; y++) { const py = y + TR.sy + oy; if (py < 0 || py >= H) continue; const under = py >= seaRow, x0 = Math.max(SBOX[0], -TR.sx), x1 = Math.min(SBOX[2], W - 1 - TR.sx);
        for (let x = x0, si = y * W + x0, di = py * W + x0 + TR.sx; x <= x1; x++, si++, di++) { const r = t.R[si]; if (r < 0) continue; if (under) { sea(di, si); continue; } R[di] = r; S[di] = t.S[si]; E[di] = t.EM[si]; D[di] = 0; if (mark) mark[di] = 1; } }
      return;
    }
    const cs = [tp(SBOX[0], SBOX[1]), tp(SBOX[2], SBOX[1]), tp(SBOX[0], SBOX[3]), tp(SBOX[2], SBOX[3])];
    const xa = Math.max(0, Math.floor(Math.min(cs[0][0], cs[1][0], cs[2][0], cs[3][0]))), xb = Math.min(W - 1, Math.ceil(Math.max(cs[0][0], cs[1][0], cs[2][0], cs[3][0])));
    const ya = Math.max(0, Math.floor(Math.min(cs[0][1], cs[1][1], cs[2][1], cs[3][1])) + oy), yb = Math.min(H - 1, Math.ceil(Math.max(cs[0][1], cs[1][1], cs[2][1], cs[3][1])) + oy);
    for (let py = ya; py <= yb; py++) { const vy = py - oy - TR.sy - TR.D, under = py >= seaRow;
      for (let px = xa; px <= xb; px++) { const ux = px - TR.sx - MX, sx = Math.round(c * ux + s * vy) + MX, sy = Math.round(-s * ux + c * vy) + TR.D;
        if (sx < 0 || sx >= W || sy < 0 || sy >= 300) continue; const si = sy * W + sx, r = t.R[si]; if (r < 0) continue; const di = py * W + px;
        if (under) { sea(di, si); continue; }
        R[di] = r; S[di] = t.S[si]; E[di] = t.EM[si]; D[di] = 0; } }
  }

  // ---------- people ----------
  const LOOKS = [
    { cap: 'red', shirt: 'white', stripe: 'navy', skin: 'skin', hair: 'wood' }, { cap: 'blue', shirt: 'cream', stripe: null, skin: 'skinB', hair: 'ink' },
    { cap: 'white', shirt: 'red', stripe: null, skin: 'skin', hair: 'straw' }, { cap: 'gold', shirt: 'white', stripe: 'red', skin: 'skinB', hair: 'ink' },
    { cap: 'toad', shirt: 'cream', stripe: 'blue', skin: 'skin', hair: 'wood' }, { cap: 'red', shirt: 'blue', stripe: null, skin: 'skin', hair: 'ink' },
  ];
  const OIL = { guard: true, cap: 'gold', shirt: 'gold', stripe: null, skin: 'skin', hair: 'white' };
  // a man of the crew, 21 px tall with a head larger than life (faces read first), standing on (x, fy).
  // pose: stand, walk, run, fear, held, cheer, cower, perch, aim, stoop; d: the way he faces; ph: where he is in his step (0..3)
  function man(x, fy, pose, d, L, id, ph, t) {
    const b = NB; x = Math.round(x); fy = Math.round(fy) + oy; d = d < 0 ? -1 : 1; ph &= 3;
    const bar = (dx, dy, w, h, r, s) => b.rect(d > 0 ? x + dx : x - dx - w + 1, fy + dy, w, h, r, s, id);
    const g = !!L.guard, run = pose === 'run', up = pose === 'fear' || pose === 'held' || pose === 'cheer', stoop = pose === 'stoop';
    const bob = (run && (ph & 1)) || (pose === 'walk' && (ph & 1)) ? -1 : 0, lean = run ? 1 : 0, kick = pose === 'held' ? (ph & 1 ? 1 : -1) : 0;
    // legs and boots
    const LEG = [[-3, 1], [-4, 2], [-3, 1], [-2, 0]], lg = pose === 'walk' || run ? LEG[ph] : pose === 'held' ? [-3 - kick, 1 + kick] : [-3, 1], tr = g ? 'gold' : 'navy';
    const legH = g ? 3 : 6;
    if (stoop) { bar(-3, -3, 2, 3, 'ink', 2); bar(1, -3, 2, 3, 'ink', 3); bar(-3, -1, 3, 1, 'ink', 2); bar(1, -1, 3, 1, 'ink', 3); }
    else {
      bar(lg[0], -legH, 2, legH - 1, g ? 'ink' : tr, g ? 2 : 2); bar(lg[1], -legH, 2, legH - 1, g ? 'ink' : tr, 3);
      bar(lg[0], -1, 3, 1, 'ink', 2); bar(lg[1], -1, 3, 1, 'ink', 3);
    }
    if (stoop) {      // bent over the rack: the coat's skirt, a back, a head that hangs, an arm reaching down
      bar(-4, -9, 7, 6, L.shirt, 3); bar(-1, -13, 8, 5, L.shirt, (px, py) => (py === fy - 13 ? 4 : 3)); bar(-4, -4, 7, 1, L.shirt, 1);
      bar(4, -15, 9, 2, L.cap, 4); bar(3, -13, 3, 1, L.cap, 3); bar(6, -13, 6, 4, L.skin, 4); bar(8, -11, 1, 1, 'ink', 0); bar(10, -11, 1, 1, 'ink', 0); bar(7, -9, 5, 1, L.hair, 4);
      bar(7, -8, 2, 5, L.shirt, 2); bar(7, -3, 2, 1, L.skin, 4);
      return;
    }
    // body: a jersey with stripes, or an oilskin coat to the knee
    const ty = fy - 13 + bob, TX = lean;
    if (g) { bar(-4 + TX, -13 + bob, 8, 10, 'gold', (px, py) => (py === ty + 5 ? 1 : (d > 0 ? px >= x + 2 : px <= x - 2) ? 4 : 3)); bar(-1 + TX, -12 + bob, 1, 4, 'gold', 2); }
    else { bar(-3 + TX, -13 + bob, 6, 7, L.shirt, (px, py) => (L.stripe && ((py - ty) & 1) ? 1 : (d > 0 ? px >= x + 1 : px <= x - 1) ? 4 : 3));
      if (L.stripe) for (let j = 1; j < 7; j += 2) bar(-3 + TX, -13 + bob + j, 6, 1, L.stripe, 3); }
    // arms and hands
    const sl = g ? 'gold' : L.shirt;
    if (up) { const wv = pose === 'held' ? kick : pose === 'cheer' ? (ph & 1) : 0; bar(-5 + TX, -19 + bob + wv, 2, 7, sl, 2); bar(3 + TX, -19 + bob - wv, 2, 7, sl, 3); bar(-5 + TX, -21 + bob + wv, 2, 2, L.skin, 3); bar(3 + TX, -21 + bob - wv, 2, 2, L.skin, 4); }
    else if (pose === 'cower') { bar(-5, -18, 2, 6, sl, 2); bar(3, -18, 2, 6, sl, 3); bar(-4, -23, 8, 2, L.skin, 4); }
    else if (run) { bar(3 + TX, -12 + bob, 4, 2, sl, 3); bar(7 + TX, -12 + bob, 2, 2, L.skin, 4); bar(-6 + TX, -11 + bob, 3, 2, sl, 2); }
    else if (pose === 'aim') { bar(-5, -17, 2, 5, sl, 2); bar(3, -17, 2, 5, sl, 4); bar(-5, -18, 2, 1, L.skin, 3); bar(3, -18, 2, 1, L.skin, 4); }
    else if (pose === 'perch') { bar(-5, -13, 2, 5, sl, 2); bar(-5, -8, 2, 1, L.skin, 3); bar(3, -15, 4, 2, sl, 3); bar(7, -15, 1, 2, L.skin, 4); }
    else { const sw = pose === 'walk' ? (ph === 1 ? 1 : ph === 3 ? -1 : 0) : 0; bar(-5 + TX - sw, -13 + bob, 2, 5, sl, 2); bar(3 + TX + sw, -13 + bob, 2, 5, sl, 3); bar(-5 + TX - sw, -8 + bob, 2, 1, L.skin, 3); bar(3 + TX + sw, -8 + bob, 2, 1, L.skin, 4); }
    // head: hair at the back, two eyes, a mouth when he shouts; a knitted cap, or a sou'wester with its long brim
    const HX = TX + (run ? 1 : 0), hy = -18 + bob;
    bar(-4 + HX, hy, 8, 5, L.skin, (px, py) => ((d > 0 ? px >= x + 2 + HX : px <= x - 2 - HX) ? 5 : 4));
    bar(-4 + HX, hy, 2, 4, L.hair, 2);
    const blink = pose !== 'fear' && pose !== 'held' && ((t * 0.7 + id * 0.37) % 3.1) < 0.12;
    if (!blink) { bar(0 + HX, hy + 1, 1, up || pose === 'cower' ? 2 : 1, 'ink', 0); bar(2 + HX, hy + 1, 1, up || pose === 'cower' ? 2 : 1, 'ink', 0); }
    if (up || run || pose === 'cower') bar(1 + HX, hy + 3, 2, pose === 'cheer' ? 1 : 2, 'ink', 1);
    else if (g) bar(-1 + HX, hy + 3, 5, 2, 'white', 4);      // the harpooner's white beard
    if (g) { bar(-2 + HX, hy - 3, 5, 1, 'gold', 4); bar(-3 + HX, hy - 2, 7, 1, 'gold', 4); bar(-6 + HX, hy - 1, 11, 1, 'gold', 3); }
    else { bar(-1 + HX, hy - 3, 4, 1, L.cap, 4); bar(-4 + HX, hy - 2, 8, 2, L.cap, (px, py) => (py === fy + hy - 2 ? 4 : 3)); bar(-1 + HX, hy - 4, 2, 1, L.cap, 5); }
  }
  // flat on the deck after a fall, seeing stars
  function lying(x, fy, d, L, id, t) {
    const b = NB; x = Math.round(x); fy = Math.round(fy) + oy; const bar = (dx, dy, w, h, r, s) => b.rect(d > 0 ? x + dx : x - dx - w + 1, fy + dy, w, h, r, s, id);
    bar(-10, -7, 7, 6, L.skin, 4); bar(-10, -7, 2, 6, L.cap, 3); bar(-6, -5, 1, 1, 'ink', 0); bar(-5, -3, 2, 1, 'ink', 1);
    bar(-3, -6, 7, 5, L.guard ? 'gold' : L.shirt, 3); if (L.stripe) { bar(-2, -6, 1, 5, L.stripe, 3); bar(0, -6, 1, 5, L.stripe, 3); bar(2, -6, 1, 5, L.stripe, 3); }
    bar(4, -5, 6, 2, L.guard ? 'gold' : 'navy', 2); bar(4, -3, 6, 2, L.guard ? 'gold' : 'navy', 3); bar(10, -5, 1, 4, 'ink', 2);
    for (let i = 0; i < 2; i++) { const a = t * 5 + i * Math.PI, sx = x - 7 * d + Math.round(Math.cos(a) * 6), sy = fy - 12 + Math.round(Math.sin(a) * 2); b.put(sx, sy, 'gold', 5, 0, 1); b.put(sx - 1, sy, 'gold', 4, 0, 1); b.put(sx + 1, sy, 'gold', 4, 0, 1); b.put(sx, sy - 1, 'gold', 4, 0, 1); b.put(sx, sy + 1, 'gold', 4, 0, 1); }
  }

  // ---------- the picture's own small things, which the rules know nothing of: bubbles, spray, ink, caps afloat, fish ----------
  function newFx(sim) {
    const rr = (i) => hash(i, 91 + sim.li);
    const fx = { sim, t: -1, n: 0, bub: [], drops: [], ink: [], caps: [], fish: [], snow: [], prev: new WeakMap(), kind: new WeakMap(), held: [], blink: 2, len: sim.arm.len, grow: 0, lose: 0, lenAt: 0, eyeShut: 0, yum: 0, warm: null, glints: [] };
    for (let i = 0; i < 8; i++) fx.fish.push({ x: rr(i) * W, y: i < 5 ? 318 + rr(i + 20) * 70 : 430 + rr(i + 20) * 80, v: (i < 5 ? 1 : -1) * (13 + rr(i + 40) * 9), sc: 0, big: i % 3 === 0 });
    for (let i = 0; i < 40; i++) fx.snow.push({ x: rr(i + 60) * W, y: SEA + 14 + rr(i + 100) * (bot - SEA - 40), ph: rr(i + 140) * TAU, k: rr(i + 180) });
    return fx;
  }
  function stepFx(sc, fx, dt) {
    const sim = sc.sim, a = sim.arm, t = sc.clock;
    // what the page marked since the last frame
    for (const m of sc.marks) { if (m.n <= fx.n) continue; fx.n = m.n;
      if (m.k === 'rise' || m.k === 'dive') for (let i = 0; i < (m.k === 'rise' ? 7 : 4); i++) fx.drops.push({ x: m.x + (hash(i, m.n) - 0.5) * 10, y: SEA - 1, vx: (hash(i, m.n + 3) - 0.5) * 90, vy: -50 - hash(i, m.n + 7) * 110 });
      else if (m.k === 'miss' || m.k === 'splash') for (let i = 0; i < 6; i++) fx.drops.push({ x: m.x + (hash(i, m.n) - 0.5) * 8, y: SEA - 1, vx: (hash(i, m.n + 3) - 0.5) * 70, vy: -70 - hash(i, m.n + 7) * 90 });
      else if (m.k === 'eat') { for (let i = 0; i < 5; i++) fx.bub.push({ x: m.x + (hash(i, m.n) - 0.5) * 16, y: SEA + 8 + hash(i, m.n + 2) * 26, v: 26 + hash(i, m.n + 5) * 30, big: i % 2 === 0 }); const L = fx.held[m.i]; if (L) fx.caps.push({ x: m.x + (m.i - 1) * 7, cap: L.cap, t: 0 }); fx.yum = 0.7; }
      else if (m.k === 'ready') fx.glints.push({ x: m.x, y: m.y, t: 0 });
      else if (m.k === 'cut') { for (let i = 0; i < 6; i++) fx.ink.push({ x: m.x + (hash(i, m.n) - 0.5) * 22, y: SEA + 6 + hash(i, m.n + 2) * 20, r: 2 + hash(i, m.n + 4) * 2, t: -i * 0.05 }); for (let i = 0; i < 8; i++) fx.drops.push({ x: m.x + (hash(i, m.n) - 0.5) * 12, y: SEA - 2, vx: (hash(i, m.n + 3) - 0.5) * 150, vy: -80 - hash(i, m.n + 7) * 140 }); fx.eyeShut = 0.5; }
    }
    // the arm grew, or lost a length: the bar shows which part for a moment
    if (a.len > fx.len + 20) { fx.grow = a.len - fx.len; fx.lenAt = t; fx.lose = 0; } else if (a.len < fx.len - 20) { fx.lose = fx.len - a.len; fx.lenAt = t; fx.grow = 0; }
    fx.len = a.len;
    fx.held = a.held.map((c) => lookOf(sim, c));
    if (dt <= 0) return;
    if (fx.eyeShut > 0) fx.eyeShut -= dt;
    if (fx.yum > 0) fx.yum -= dt;
    for (const g of fx.glints) g.t += dt; fx.glints = fx.glints.filter((g) => g.t < 0.32);
    if ((fx.blink -= dt) < -0.14) fx.blink = 2.5 + hash(Math.floor(t * 3), 5) * 3.5;
    for (const d of fx.drops) { d.vy += 520 * dt; d.x += d.vx * dt; d.y += d.vy * dt; } fx.drops = fx.drops.filter((d) => d.y < SEA);
    for (const q of fx.bub) { q.y -= q.v * dt; q.x += Math.sin(t * 5 + q.v) * 8 * dt; } fx.bub = fx.bub.filter((q) => q.y > SEA + 2);
    for (const k of fx.ink) { k.t += dt; if (k.t > 0) { k.r += (k.t < 0.5 ? 14 : 3) * dt; k.y += 9 * dt; } } fx.ink = fx.ink.filter((k) => k.t < 1.5);
    for (const c of fx.caps) { c.t += dt; c.x -= 5 * dt; } fx.caps = fx.caps.filter((c) => c.t < 14 && c.x > -6);
    if (hash(Math.floor(t * 60), 3) < 0.012 * 60 * dt) fx.bub.push({ x: BX + (hash(Math.floor(t * 60), 9) - 0.5) * 90, y: BY - 20, v: 18 + hash(Math.floor(t * 60), 4) * 14, big: false });      // the kraken breathes
    if (sc.state === 'won' && sc.endT < 2.6) for (let i = 0; i < 2; i++) { const h = hash(Math.floor(t * 60), 20 + i); fx.bub.push({ x: sim.lv.dl + h * (sim.lv.dr - sim.lv.dl), y: Math.min(bot - 30, SEA + 10 + TR.sy * 0.8 * hash(Math.floor(t * 60), 30 + i)), v: 40 + h * 40, big: i === 0 }); }
    // fish go about their business, and dart away from the arm
    const tipUnder = a.trail.length ? null : [a.x, a.y];
    for (const f of fx.fish) { if (tipUnder && hyp(tipUnder[0] - f.x, tipUnder[1] - f.y) < 44 && f.sc <= 0) { f.sc = 0.7; f.v = Math.abs(f.v) * (f.x > tipUnder[0] ? 1 : -1); }
      if (f.sc > 0) f.sc -= dt; f.x += f.v * (f.sc > 0 ? 5 : 1) * dt; if (f.x < -10) f.x = W + 8; else if (f.x > W + 10) f.x = -8; }
    for (const s of fx.snow) { s.x -= (3 + s.k * 4) * dt; s.y += Math.sin(t * 0.6 + s.ph) * 3 * dt; if (s.x < -2) s.x = W + 2; }
  }
  const lookOf = (sim, c) => (c.kind === 'guard' ? OIL : LOOKS[sim.crew.indexOf(c) % LOOKS.length]);

  function starsDraw(b, t, k, mk) {
    const R = b.R, S = b.S, E = b.EM, D = b.ID, WH = RI.white, dot = (x, y, sh) => { if (x < 0 || x >= W || y < 0 || y >= VH) return; const i = y * W + x; if (mk && mk[i]) return; R[i] = WH; S[i] = sh; E[i] = 1; D[i] = 0; };
    for (const st of STARS) { const br = st.br; if (br < k * 1.2) continue; const tw = Math.sin(t * (1 + br * 2) + st.i); if (br > 0.55 && tw < -0.86) continue;
      dot(st.x, st.y, br > 0.78 ? 5 : br > 0.4 ? 4 : 3); if (br > 0.93 && tw > 0.2) { dot(st.x - 1, st.y, 3); dot(st.x + 1, st.y, 3); dot(st.x, st.y - 1, 3); dot(st.x, st.y + 1, 3); } }
  }
  // the surface: a line that rolls, and the water just under it lighter
  function surfaceDraw(b, t, seaRow) {
    const R = b.R, S = b.S, E = b.EM, D = b.ID, SP = RI.sp1, SEAr = RI.sea;
    for (let x = 0; x < W; x++) {
      const wv = Math.round(1.1 * Math.sin(x * 0.09 + t * 1.9) + 0.7 * Math.sin(x * 0.23 - t * 2.6)), i0 = (seaRow + wv) * W + x;
      R[i0] = SP; S[i0] = wv < 0 ? 5 : 4; E[i0] = 1; D[i0] = 0; for (let j = 1; j <= 2 - wv; j++) { const i = i0 + j * W; if (R[i] === SEAr) S[i] = 5; }
    }
  }

  // ---------- one frame ----------
  function frame(sc, ctx) {
    if (!U) { U = window.UDRules; SEA = U.K.SEA; HZ = SEA - 12; MX = U.K.MX; BX = U.K.BX; BY = U.K.BY; RING = U.K.RING; }
    const sim = sc.sim, lv = sim.lv, a = sim.arm, t = sc.clock, won = sc.state === 'won', lost = sc.state === 'lost', e = sc.endT, fixed = window.Studio.fixed;
    if (!NB || VH !== sc.H) { VH = sc.H; NB = HD.Buf(W, VH); img = ctx.createImageData(W, VH); o32 = new Uint32Array(img.data.buffer); GL = new Uint8Array(W * VH); bgKey = ''; }
    oy = sc.OY; bot = VH - oy;
    const key = sc.li + '|' + VH + '|' + oy; if (key !== bgKey) { bgKey = key; BG = buildBG(sc.li); FG = buildFG(); SHIP = buildShip(lv, sc.li); if (!TILES) TILES = buildTiles(); still(lv); }
    if (!FX || FX.sim !== sim) FX = newFx(sim);
    const fx = FX, dt = fx.t < 0 ? 0 : clamp(t - fx.t, 0, 0.05); fx.t = t;
    // where the ship is: she goes under when pulled, and sails off when she makes port (the toy's own numbers)
    const sink = won ? Math.min(1, e / 2.2) : 0, th = won ? Math.round((sc.pull ? sc.pull.side : -1) * 0.1 * sink * 80) / 80 : 0;
    TR = { sx: lost ? Math.round(e * e * 150) : 0, sy: Math.round(sink * sink * (SEA - lv.top + 70)), c: Math.cos(th), s: Math.sin(th), D: lv.deck };
    stepFx(sc, fx, dt);
    // the words this ship can show are cut ahead of time, one a frame, so none of them costs a frame at the moment it is first needed
    if (!fx.warm) { const n = lv.coils, H5 = [15, 14, 13, 12, 11];
      fx.warm = (sc.lines || []).map(([str, gold]) => [str, H5, gold ? 'gold' : 'cream', 348]).concat([['!', [18], 'red', 40], ['+6 FATHOMS', [13], 'sp1', 200], ['CLOSE!', [16], 'gold', 200], ['TWO AT ONCE +13', [16], 'gold', 200], ['THREE AT ONCE +21', [16], 'gold', 200]]);
      for (let k = 0; k <= n; k++) fx.warm.push([`${k}/${n}`, [15], k === n ? 'gold' : 'cream', 60], [`${k}/${n}`, [20], 'gold', 60]);
      for (let k = 1; k <= 30; k++) fx.warm.push([`CUT -${k}`, [16], 'red', 200]); }
    if (fx.warm.length && t > 0.15) { const q = fx.warm.shift(); word(q[0], fits(q[0], q[1], q[3]), q[2]); }
    const hour = HD.hourKeys(0.45 + 0.55 * sim.port, 'night'), ready = !sim.over && a.len >= sim.need, seaRow = SEA + oy, b = NB;

    const lies = TR.sx === 0 && TR.sy === 0 && TR.s === 0, mk = lies ? MASK : null;      // she lies still: she is in the still picture already
    HD.copyWin(b, lies ? BGS : BG, 0, 0);
    // ---- the sky's moving things
    starsDraw(b, t, hour.k, mk);
    drift(TILES.far, Math.round(t * 2.2 + sim.port * 60), 172 + oy, mk); drift(TILES.near, Math.round(t * 4.5 + sim.port * 130), 52 + oy, mk);
    // the port comes nearer along the horizon; its lamp turns
    const px0 = Math.round(366 - sim.port * 172), lampOn = (t % 2.6) < 0.5, FIRE = RI.fire;
    stamp(b, TILES.port, px0, HZ - 68 + oy, 0, 0, 169, 69, mk);
    { const lx = Math.min(W - 4, px0 + 39), ly = HZ - 52 + oy; if (lampOn) { patch(lx - 6, ly, 13, 1, FIRE, 5, mk); patch(lx - 1, ly - 3, 3, 7, FIRE, 5, mk); patch(lx - 3, ly - 1, 7, 3, FIRE, 5, mk); } else if (px0 + 39 > W - 4) patch(lx, ly, 2, 2, FIRE, 3, mk); }
    drift(TILES.mist, Math.round(t * 5 + sim.port * 200), HZ - 7 + oy, mk);
    // the moon's road on the far sea
    for (let j = 1; j < SEA - HZ - 1; j += 2) { const wdt = 6 + j * 2.2; for (let k = 0; k < 4; k++) { const hx = hash(j * 7 + k, Math.floor(t * 3 + k * 0.4)); if (hx < 0.3) continue; const x = Math.round(MOON.x + (hash(j * 13 + k, Math.floor(t * 1.5)) - 0.5) * 2 * wdt); patch(x, HZ + j + oy, 2 + Math.round(hx * 3), 1, RI.cream, hx > 0.7 ? 5 : 4, mk); } }

    // ---- the ship (when she moves), her lamps, her flag
    if (!lies) shipDraw(b);
    const shipUp = (y) => y + oy < seaRow;
    if (lies) for (const L of LAMPS) addLight(b.L, L.maps[hash(Math.floor(t * 9), L.x) > 0.7 ? 1 : 0]);
    else for (const L of LAMPS) { const q = tp(L.x, L.y); if (!shipUp(q[1] + 4)) continue; const fl = hash(Math.floor(t * 9), L.x) > 0.7 ? 1 : 0; b.light(q[0], q[1] + oy, L.r - fl * 2, L.s - fl * 0.2); }
    { const q = tp(MX + 4, lv.top - 2), fy = Math.round(q[1]) + oy; if (fy < seaRow - 8) for (let i = 0; i < 15; i++) { const wv = Math.round(Math.sin(t * 7 - i * 0.6) * (i / 14) * 2.6), h = i < 10 ? 7 - (i >> 2) : 15 - i; b.rect(Math.round(q[0]) + i, fy + wv, 1, h, 'red', (i + Math.floor(t * 7)) % 6 < 3 ? 4 : 3, 0, 1); } }
    // the band on the mast turns gold when the arm is long enough to coil it, and a light runs up it
    if (ready && !a.wrap) { const B0 = lv.band[0], B1 = lv.band[1], run = B1 - Math.floor((t * 46) % (B1 - B0 + 14));
      b.rect(MX - 4, B0 + oy, 8, B1 - B0 + 1, 'gold', (px, py) => { const y = py - oy; return (y - B0) % 3 === 2 ? 2 : Math.abs(y - run) < 3 ? 5 : px < MX - 1 ? 3 : 4; }, 0, 1);
      b.light(MX, (B0 + B1) / 2 + oy, 30, 1.6); }

    // ---- her crew (those the arm holds are drawn with the arm)
    b.clip = seaRow;
    let cid = 10;
    sim.crew.forEach((c, i) => {
      const id = 10 + (cid++ - 10) % 64; if (c.state === 'gone' || c.state === 'held') { fx.prev.set(c, c.state); return; }
      const was = fx.prev.get(c); if (was !== c.state) { if (c.state === 'stun') fx.kind.set(c, was === undefined ? 'hatch' : was === 'swim' ? 'aboard' : 'thud'); fx.prev.set(c, c.state); }
      const L = lookOf(sim, c), g = c.kind === 'guard' ? c.g : null, q = tp(c.x, c.y + 8), x = q[0], fy = q[1];
      if (c.state === 'swim') { swimmer(c.x, L, id, t); return; }
      if (c.state === 'fall') { const ph = Math.floor(t * 12) & 3; if (ph & 1) lying(x, fy - 6, ph === 1 ? 1 : -1, L, id, -99); else man(x, fy, 'fear', ph ? -1 : 1, L, id, ph, t); ring1(b, id); return; }
      if (c.state === 'stun') {
        const kind = fx.kind.get(c) || 'thud';
        if (kind === 'thud') { lying(x, fy, i & 1 ? 1 : -1, L, id, t); ring1(b, id); return; }
        const rise = Math.round(clamp(c.t / (kind === 'hatch' ? 0.5 : 0.6), 0, 1) * 15), clipWas = b.clip; b.clip = Math.min(clipWas, Math.round(fy) + oy + (kind === 'hatch' ? 0 : 3));
        man(x, fy + rise, 'stand', x < MX ? 1 : -1, L, id, 0, t); ring1(b, id); b.clip = clipWas;
        if (kind === 'hatch') hatch(b, x < MX ? MX - 38 : MX + 22, lv.deck, oy);
        return;
      }
      if (g) {
        const an = g.state === 'lock' ? Math.atan2(g.ty - g.y, g.tx - g.x) : g.ang, d = g.state === 'reload' ? (g.at === 'l' ? -1 : 1) : Math.cos(an) < 0 ? -1 : 1;
        if (won || lost) { man(x, fy, won ? 'fear' : 'cheer', d, L, id, Math.floor(t * 8), t); ring1(b, id); return; }
        const thrown = g.state === 'reload' && g.t > g.reloadT - 0.22;      // the moment after the throw: he leans after his harpoon, then stoops for the next
        man(x, fy, thrown ? 'run' : g.state === 'reload' ? 'stoop' : 'aim', thrown ? (g.tx < g.x ? -1 : 1) : d, L, id, 0, t);
        if (g.state !== 'reload') {      // the harpoon lies along his line of sight, drawn back further as he is about to throw
          const back = g.state === 'lock' ? 11 + Math.round(4 * (1 - g.t / g.lockT)) : 9, ca = Math.cos(an), sa = Math.sin(an), hx = g.x, hy = g.y + oy;
          b.line(hx - ca * back, hy - sa * back, hx + ca * (22 - back), hy + sa * (22 - back), 'cream', 3, 1, id);
          b.line(hx + ca * (22 - back), hy + sa * (22 - back), hx + ca * (26 - back), hy + sa * (26 - back), 'white', 5, 2, id); b.put(hx + ca * (21 - back) - sa * 2, hy + sa * (21 - back) + ca * 2, 'white', 5, id); b.put(hx + ca * (21 - back) + sa * 2, hy + sa * (21 - back) - ca * 2, 'white', 5, id);
        }
        ring1(b, id);
        if (g.state === 'reload') {      // a ring that empties: so long his hands are empty
          const n = 12, left = Math.ceil(n * clamp(g.t / g.reloadT, 0, 1)), cx = Math.round(x), cy = Math.round(fy) - 30 + oy;
          for (let k = 0; k < left; k++) { const aa = -Math.PI / 2 - k / n * TAU, rx = Math.round(cx + Math.cos(aa) * 6), ry = Math.round(cy + Math.sin(aa) * 6); b.rect(rx - 1, ry - 1, 4, 4, 'ink', 0, 0, 1); }
          for (let k = 0; k < n; k++) { const aa = -Math.PI / 2 - k / n * TAU, rx = Math.round(cx + Math.cos(aa) * 6), ry = Math.round(cy + Math.sin(aa) * 6); if (k < left) b.rect(rx, ry, 2, 2, 'cream', 5, 0, 1); }
        }
        return;
      }
      if (won || lost) { man(x, fy, won ? 'fear' : 'cheer', i & 1 ? 1 : -1, L, id, Math.floor(t * 8) + i, t); ring1(b, id); return; }
      if (c.state === 'perch') { let near = false; for (let k = 0; k < sim.expo.length; k += 2) if (hyp(sim.expo[k] - c.x, sim.expo[k + 1] - c.y) < 52) { near = true; break; }
        man(x, fy, near ? 'cower' : 'perch', c.x < MX ? 1 : -1, L, id, 0, t); ring1(b, id); return; }
      const pose = c.start > 0 ? 'fear' : c.run > 0 ? 'run' : c.w > 0 || Math.abs(c.goal - c.x) < 1 ? 'stand' : 'walk';
      const d = pose === 'run' || pose === 'fear' ? c.dir : c.goal >= c.x ? 1 : -1;
      man(x, fy, pose, d, L, id, pose === 'run' ? Math.floor(c.x / 4) : Math.floor(c.x / 2.5), t); ring1(b, id);
      if (pose === 'fear') { b.rect(Math.round(x) - 1, Math.round(fy) - 33 + oy, 3, 5, 'gold', 5, 0, 1); b.rect(Math.round(x) - 1, Math.round(fy) - 27 + oy, 3, 2, 'gold', 5, 0, 1); }
    });
    if (lv.guards.some((g) => g.at === 'nest') && !won) { b.rect(MX - 12, lv.top + 14 + oy, 24, 1, 'wood', 4); b.rect(MX - 12, lv.top + 14 + oy, 1, 6, 'wood', 3); b.rect(MX + 11, lv.top + 14 + oy, 1, 6, 'wood', 3); }      // the nest's rail, before the man in it
    b.clip = 0;

    // ---- the surface: a line that rolls, foam where the hull cuts it, lamplight on it
    surfaceDraw(b, t, seaRow);
    if (!won) { const bw = Math.floor(t * 8) % 3; b.rect(lv.dr + 5 + TR.sx, seaRow - 2, 4 + bw, 2, 'white', 5, 0, 1); b.rect(lv.dr + 10 + TR.sx + bw, seaRow - 1, 4, 1, 'white', 4, 0, 1); b.rect(lv.dl - 12 + TR.sx - bw * 2, seaRow - 1, 6 + bw, 1, 'white', 4, 0, 1); b.rect(lv.dl - 24 + TR.sx - bw * 3, seaRow, 5, 1, 'white', 3, 0, 1); }
    for (const L of LAMPS) { const q = tp(L.x, L.y); if (!shipUp(q[1] + 4) || q[1] < SEA - 60) continue; for (let k = 0; k < 7; k++) { const h = hash(k, Math.floor(t * 5) + L.x), x = Math.round(q[0] + (h - 0.5) * 34); b.rect(x, seaRow + (k % 3) - 1, 2 + (k & 1), 1, 'fire', Math.abs(h - 0.5) < 0.2 ? 5 : 4, 0, 1); } }
    for (const c of fx.caps) { const x = Math.round(c.x), y = seaRow - 2 + Math.round(Math.sin(x * 0.09 + t * 1.9)); b.rect(x - 2, y, 5, 2, c.cap, 3, 0, 1); b.rect(x - 1, y - 1, 3, 1, c.cap, 4, 0, 1); }

    // ---- the deep: drifting specks, fish, weed, the kraken's eyes
    for (const s of fx.snow) { const x = Math.round(s.x), y = Math.round(s.y) + oy; if (x < 0 || x >= W || y <= seaRow + 3 || y >= VH) continue; const i = y * W + x; if (b.R[i] === RI.sea) b.S[i] = Math.min(5, b.S[i] + (s.k > 0.7 ? 2 : 1)); }
    for (const f of fx.fish) { const x = Math.round(f.x), y = Math.round(f.y + Math.sin(t * 1.4 + f.x * 0.05) * 3) + oy, d = f.v > 0 ? 1 : -1, sh = f.big ? 4 : 3, tail = Math.floor(t * (f.sc > 0 ? 14 : 5) + f.x) & 1;
      b.rect(x - 2, y - 1, f.big ? 5 : 4, 1, 'seaH', sh, 0, 1); b.rect(x - 3, y, f.big ? 7 : 6, 1, 'seaH', sh + 1, 0, 1); b.rect(x - 2, y + 1, f.big ? 5 : 4, 1, 'seaH', sh - 1, 0, 1);
      b.put(x + (d > 0 ? -4 : 4 + (f.big ? 0 : -1)), y + (tail ? -1 : 1), 'seaH', sh, 0, 1); b.put(x + (d > 0 ? -4 : 4 + (f.big ? 0 : -1)), y, 'seaH', sh, 0, 1); b.put(x + (d > 0 ? 2 : -2), y, 'bed', 0, 0, 1); }
    [[10, 60, 0], [26, 44, 1.3], [44, 30, 2.4], [318, 34, 0.7], [336, 52, 1.9], [352, 40, 3.1]].forEach(([x, h, ph]) => {
      let px = x, py = bedTop(x) + 4; for (let k = 0; k < h; k += 5) { const nx = x + Math.sin(t * 0.9 + ph + k * 0.09) * (k / h) * 9, ny = py - 5; b.line(px, py + oy, nx, ny + oy, 'kelp', k % 10 ? 4 : 5, 2, 0, 1); if (k % 10 === 5) b.rect(Math.round(nx) + (k % 20 ? 2 : -3), Math.round(ny) + oy, 2, 2, 'kelp', 3, 0, 1); px = nx; py = ny; } });
    eyes(sc, fx, t, ready);
    for (const k of fx.ink) if (k.t > 0) b.ell(k.x, k.y + oy, k.r, k.r * 0.8, 'sea', k.t < 0.9 ? 0 : 1, 0, 1);
    b.top = seaRow + 3; for (const q of fx.bub) { const x = Math.round(q.x), y = Math.round(q.y) + oy; if (q.big) { b.rect(x - 1, y - 1, 3, 3, 'sp1', 3, 0, 1); b.put(x, y, 'sea', 3, 0, 1); b.put(x + 1, y - 1, 'sp1', 5, 0, 1); } else b.put(x, y, 'sp1', 4, 0, 1); } b.top = 0;

    // ---- the arm
    arm(sc, fx, t);
    // rock in front, at the picture's foot
    { const y0 = Math.max(0, Math.floor(bot - 48) + oy); stamp(b, FG, 0, 0, 0, y0, W - 1, VH - 1); }

    // ---- sight lines: a line of dashes that swings; red, and thicker by the moment, once it has seen the arm
    if (!sim.over) sim.guards.forEach((g) => {
      if (g.gone) return;
      if (g.state === 'scan') { const s = U.sight(g, g.ang), n = Math.ceil(hyp(s[0] - g.x, s[1] - g.y)), ph = Math.floor(t * 14), steep = Math.abs(s[1] - g.y) > Math.abs(s[0] - g.x);
        for (let i = 9; i <= n; i++) { if (((i - ph) % 9 + 9) % 9 > 4) continue; const x = Math.round(g.x + (s[0] - g.x) * i / n), y = Math.round(g.y + (s[1] - g.y) * i / n) + oy; b.put(x, y, 'cream', 5, 0, 1); if (steep) b.put(x + 1, y, 'cream', 4, 0, 1); else b.put(x, y + 1, 'cream', 4, 0, 1); }
        const ex = Math.round(s[0]), ey = Math.round(s[1]) + oy; b.rect(ex - 2, ey - 1, 5, 3, 'cream', 5, 0, 1); b.rect(ex - 1, ey - 2, 3, 5, 'cream', 5, 0, 1); b.put(ex, ey, 'ink', 0, 0, 1);
      } else if (g.state === 'lock') { const k = 1 - g.t / g.lockT, th2 = k > 0.5 ? 3 : 2;
        beam(b, g.x, g.y + oy, g.tx, g.ty + oy, th2 + 2, RI.ink, 0); beam(b, g.x, g.y + oy, g.tx, g.ty + oy, th2, RI.red, 4); if (th2 > 2) beam(b, g.x, g.y + oy, g.tx, g.ty + oy, 1, RI.red, 5);
        const r = 12 - k * 6, n = 28; for (let i = 0; i < n; i++) { const aa = i / n * TAU; b.rect(Math.round(g.tx + Math.cos(aa) * r), Math.round(g.ty + Math.sin(aa) * r * 0.8) + oy, 2, 2, 'red', 5, 0, 1); }
        if (Math.floor(t * 12) & 1 || k > 0.6) say('!', g.x, g.y - 36 + oy, [18], 'red', 40);
      }
    });
    // harpoons in the air, each with its line
    sim.harps.forEach((h) => { const k = h.t / h.dur, hx = h.x0 + (h.x1 - h.x0) * k, hy = h.y0 + (h.y1 - h.y0) * k + oy, l = hyp(h.x1 - h.x0, h.y1 - h.y0) || 1, ux = (h.x1 - h.x0) / l, uy = (h.y1 - h.y0) / l;
      b.line(h.x0, h.y0 + oy, hx - ux * 14, hy - uy * 14, 'rope', 3, 1, 0, 1); b.line(hx - ux * 15, hy - uy * 15, hx, hy, 'cream', 5, 2, 0, 1); b.line(hx - ux * 4, hy - uy * 4, hx, hy, 'white', 5, 3, 0, 1); });
    // what a harpoon cut off: it falls back into the sea
    b.clip = seaRow; sc.bits.forEach((q) => { const fall = 150 * q.t * q.t, dx = q.t * 14, white = q.t < 0.07, n = q.pts.length;
      for (let i = 2; i < n; i += 2) { const k = i / n; tube(b, q.pts[i - 2] + dx, q.pts[i - 1] + fall + oy, q.pts[i] + dx, q.pts[i + 1] + fall + oy, 4.6 - k * 1.6, 4.4 - k * 1.6, white ? 'white' : 'hurt', white ? 5 : 0, 0, 1, true); }
      if (!white) for (let i = 2; i < n; i += 2) { const k = i / n; tube(b, q.pts[i - 2] + dx, q.pts[i - 1] + fall + oy, q.pts[i] + dx, q.pts[i + 1] + fall + oy, 3.6 - k * 1.6, 3.4 - k * 1.6, 'hurt', 2, 0, 1); } }); b.clip = 0;
    // rings on the water, spray
    sc.rings.forEach((r) => { const k = r.t / 0.5, d = Math.round(5 + 26 * k), sh = k < 0.35 ? 5 : k < 0.7 ? 4 : 3; b.rect(Math.round(r.x) - d - 3, seaRow - 1, 4, 1, 'white', sh, 0, 1); b.rect(Math.round(r.x) + d, seaRow - 1, 4, 1, 'white', sh, 0, 1); if (k < 0.5) { b.rect(Math.round(r.x) - d + 2, seaRow - 2, 2, 1, 'white', 5, 0, 1); b.rect(Math.round(r.x) + d - 3, seaRow - 2, 2, 1, 'white', 5, 0, 1); } });
    for (const d of fx.drops) { b.put(d.x, d.y + oy, 'white', 5, 0, 1); b.put(d.x, d.y + 1 + oy, 'sp1', 4, 0, 1); }
    for (const g of fx.glints) { const k = g.t / 0.32, r = k < 0.5 ? 2 + Math.round(k * 12) : Math.round((1 - k) * 12), x = Math.round(g.x), y = Math.round(g.y) - 9 + oy;      // armed again: a star over his harpoon
      b.rect(x - r, y, 2 * r + 1, 1, 'white', 5, 0, 1); b.rect(x, y - r, 1, 2 * r + 1, 'white', 5, 0, 1); b.rect(x - 1, y - 1, 3, 3, 'white', 5, 0, 1); }

    const hint = sc.hint();
    hud(sc, fx, t, ready, fixed, hint);
    words(sc, fx, t, ready, hint);

    HD.resolve(b, null, o32, { night: 1, hour, vig: true, flash: sc.flash > 0 ? 1 : 0 });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const shx = sc.shake > 0 ? Math.round(Math.sin(t * 95) * sc.shake * 5) : 0;
    if (shx) { ctx.fillStyle = '#0b1c38'; ctx.fillRect(0, 0, W, VH); }
    ctx.putImageData(img, shx, 0);
  }

  // a man in the water: a head, two arms that beat
  function swimmer(x, L, id, t) {
    const b = NB, y = SEA + oy, ph = Math.floor(t * 7 + x) & 1; x = Math.round(x); b.clip = 0;
    b.rect(x - 4, y - 7, 8, 6, L.skin, 4, id); b.rect(x - 4, y - 9, 8, 2, L.cap, 3, id); b.rect(x - 1, y - 6, 1, 2, 'ink', 0, id); b.rect(x + 2, y - 6, 1, 2, 'ink', 0, id); b.rect(x, y - 3, 2, 2, 'ink', 1, id);
    b.rect(x - 7, y - (ph ? 9 : 4), 2, 5, L.guard ? 'gold' : L.shirt, 3, id); b.rect(x + 5, y - (ph ? 4 : 9), 2, 5, L.guard ? 'gold' : L.shirt, 3, id);
    ring1(b, id); b.rect(x - 9, y - 1, 4, 1, 'white', 5, 0, 1); b.rect(x + 6, y - 1, 4, 1, 'white', 5, 0, 1); b.clip = y;
  }

  // the kraken's eyes: they follow the tip of the arm, blink, widen at a red line, shut at a cut
  function eyes(sc, fx, t, ready) {
    const b = NB, a = sc.sim.arm, shut = fx.eyeShut > 0 || fx.blink < 0, wide = sc.sim.guards.some((g) => !g.gone && g.state === 'lock'), glad = fx.yum > 0;
    [-41, 41].forEach((ex) => {
      const cx = 180 + ex, cy = 585, dx = a.x - cx, dy = a.y - cy, l = hyp(dx, dy) || 1, lx = Math.round(dx / l * 3.4), ly = glad ? 0 : Math.round(dy / l * 2), ry = wide ? 9 : glad ? 4.4 : 7.4;
      b.ell(cx, cy + oy, 13.4, ry + 2.4, 'arm', 0, 0, 1);
      if (shut) { b.ell(cx, cy + oy, 12, ry, 'arm', 1, 0, 1); b.rect(cx - 9, cy + 1 + oy, 19, 1, 'arm', 0, 0, 1); b.rect(cx - 7, cy + 2 + oy, 15, 1, 'arm', 0, 0, 1); return; }
      b.ell(cx, cy + oy, 12, ry, ready ? 'gold' : 'sp5', (px, py, nx, ny) => (ny < -0.5 ? 3 : nx * nx + ny * ny > 0.74 ? 3 : nx - ny > 0.5 ? 5 : 4), 0, 1);
      b.rect(cx - 4 + lx, cy - 1 + ly + oy, 9, 3, 'ink', 0, 0, 1); b.rect(cx - 6 + lx, cy + ly + oy, 13, 1, 'ink', 0, 0, 1);      // the slit of an octopus's eye
      b.rect(cx + 3 + lx, cy - 4 + ly + oy, 2, 2, 'white', 5, 0, 1);
    });
  }

  // ---------- the arm ----------
  // one easy curve under water from the lair, then the way the thumb drew it; a line of suckers that glow; the water lit round it in two rings
  function arm(sc, fx, t) {
    const b = NB, sim = sc.sim, a = sim.arm, lv = sim.lv, won = sc.state === 'won', pull = won && sc.pull, seaRow = SEA + oy, pts = [];
    let ex, ey, mast = null;
    if (pull) { mast = tp(MX + pull.side * RING, pull.y); if (mast[1] < SEA - 1) { ex = pull.ax; ey = SEA; } else { ex = mast[0]; ey = Math.min(mast[1], bot - 60); mast = null; } }
    else if (a.trail.length) { ex = a.trail[0].x; ey = SEA; } else { ex = a.x; ey = a.y; }
    const qx = (BX + ex) / 2 + (ex - BX) * 0.2 + Math.sin(t * 1.3) * 9, qy = (BY + ey) / 2 + 34, N = 26;
    for (let i = 0; i <= N; i++) { const k = i / N, q = 1 - k, wv = Math.sin(k * 9 - t * 2.2) * 2.4 * Math.sin(k * Math.PI), tx = 2 * q * (qx - BX) + 2 * k * (ex - qx), ty = 2 * q * (qy - BY) + 2 * k * (ey - qy), tl = hyp(tx, ty) || 1;
      pts.push([q * q * BX + 2 * q * k * qx + k * k * ex - ty / tl * wv, q * q * BY + 2 * q * k * qy + k * k * ey + tx / tl * wv]); }
    const under = pts.length;
    if (mast) pts.push(mast); else if (!pull && a.trail.length) { for (let i = 1; i < a.trail.length; i++) pts.push([a.trail[i].x, a.trail[i].y]); pts.push([a.x, a.y]); }
    const n = pts.length, cum = [0]; for (let i = 1; i < n; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[n - 1] || 1, Lu = cum[under - 1] || 1, rb = 10.4 + (a.len - 400) / 70, rs = U.K.TOUCH + 0.4, rt = 3.2, out = n > under, hurt = a.stun > 0;
    const rad = (i) => (!out ? rb - (rb - rt) * Math.pow(cum[i] / L, 0.8) : i < under ? rb - (rb - rs) * Math.pow(cum[i] / Lu, 0.8) : rs - (rs - rt) * (cum[i] - Lu) / ((L - Lu) || 1));
    // its light in the water: two clean rings round the part that is under
    GBOX[0] = W; GBOX[1] = VH; GBOX[2] = 0; GBOX[3] = 0;
    for (let i = 1; i < under; i++) glowMark(pts[i - 1][0], pts[i - 1][1] + oy, pts[i][0], pts[i][1] + oy, rad(i) + 11, (rad(i) + 5) * (rad(i) + 5), seaRow + 3);
    glowApply(b);
    // the limb, part by part from the lair to the tip, each with the dark line round it
    const sore = (i) => hurt && cum[i] > L - 44, ARM = RI.arm, HURT = RI.hurt;
    for (let i = 1; i < n; i++) limb(b, pts[i - 1][0], pts[i - 1][1] + oy, pts[i][0], pts[i][1] + oy, rad(i - 1), rad(i), sore(i) ? HURT : ARM, i >= under ? 3 : cum[i] < 40 ? 0 : 1, 1.2);
    b.ell(BX, BY + 8 + oy, rb + 8, 8, 'arm', (px, py, nx, ny) => (ny < -0.1 ? -9 : ny < 0.25 ? 1 : 0), 2, 1);      // a fold of the body over the limb's foot: it grows out of the body (before, it ended in a round stub lying on the face)
    // suckers along one side, brighter out of the water
    let next = 20; for (let i = 1; i < n; i++) { while (next <= cum[i]) { const k = (next - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), x = pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * k, y = pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * k, dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = hyp(dx, dy) || 1, r = rad(i) - 2.2;
      const sx = Math.round(x + dy / l * r - 0.5), sy = Math.round(y - dx / l * r - 0.5) + oy; b.rect(sx, sy, 2, 2, 'arm', i >= under ? 5 : next < 60 ? 3 : 4, 2, 1); next += 9; } }
    // the tip: one bright sucker, so the eye finds it
    if (!pull) { const tx = Math.round(a.x), ty = Math.round(a.y) + oy; b.rect(tx - 1, ty - 1, 2, 2, 'sp1', 5, 2, 1); }
    // the coils on the mast, each a turn of the same limb
    const w = a.wrap;
    if (w) {
      const turns = Math.abs(w.th) / TAU, c0 = tp(MX, w.y);
      for (let k = 0; k < turns; k++) { const f = Math.min(1, turns - k), y0 = c0[1] - k * (U.K.RISE + 1) + 2 + oy, x0 = c0[0] - RING * w.side, x1 = x0 + 2 * RING * w.side * f; if (y0 > VH) continue;
        tube(b, x0, y0, x1, y0 - 3 * f, 4.2, 4.2, 'arm', 0, 2, 1, true); tube(b, x0, y0, x1, y0 - 3 * f, 3, 3, 'arm', 3, 2, 1, false);
        if (f > 0.6) b.rect(Math.round(c0[0]) - 1, Math.round(y0 - 1.5 * f) - 1, 2, 2, 'arm', 5, 2, 1); }
    }
    // those it holds: they kick; the tip is wound round their legs, so the rest of them shows. While it coils the mast they hang beside
    // the coils, on the side the arm came from (a few px from where the rules have them: nothing can touch them there); when the ship
    // is pulled under they go down with the mast
    if (a.held.length) {
      let id = 80; b.clip = pull ? seaRow : 0;
      const at = a.held.map((c, i) => { const x = w ? MX + w.side * (RING + 10 + 7 * i) : c.x; return pull ? tp(x, c.y + 8) : [x, c.y + 8]; }), xs = at.map((q) => q[0]);
      a.held.forEach((c, i) => { man(at[i][0], at[i][1], 'held', i & 1 ? -1 : 1, lookOf(sim, c), id, Math.floor(t * 11) + i, t); ring1(b, id); id++; });
      const xa = Math.min(...xs) - 5, xb = Math.max(...xs) + 5, yy = at[0][1] - 6 + oy, x0 = w ? (w.side < 0 ? xb : xa) : xa, x1 = w ? (w.side < 0 ? xa : xb) : xb;
      tube(b, x0, yy, x1, yy, 3, 3, 'arm', 0, 2, 1, true); tube(b, x0, yy, x1, yy, 2, 2, 'arm', 3, 2, 1, false); b.rect(Math.round(x1) - 1, Math.round(yy) - 1, 2, 2, 'arm', 5, 2, 1);
      b.clip = 0;
    }
    // foam where it breaks the surface
    if (a.trail.length && !pull) { const x = Math.round(a.trail[0].x), r = Math.round(rad(under - 1)) + 2, f = Math.floor(t * 9) & 1; b.rect(x - r - 2 - f, seaRow - 1, 3, 1, 'white', 5, 0, 1); b.rect(x + r - f, seaRow - 1, 3, 1, 'white', 5, 0, 1); b.rect(x - r - 1, seaRow, 2, 1, 'white', 4, 0, 1); b.rect(x + r + 1, seaRow, 2, 1, 'white', 4, 0, 1); }
  }

  // ---------- the top strip: which ship, how near port she is, how long the arm is and how long it must be ----------
  function hud(sc, fx, t, ready, fixed, hint) {
    const b = NB, sim = sc.sim, a = sim.arm, y = oy;
    { const n = (y + 46) * W, INK = RI.ink; b.R.fill(INK, 0, n + W); b.S.fill(0, 0, n); b.S.fill(3, n, n + W); b.EM.fill(1, 0, n + W); b.ID.fill(0, 0, n + W); }      // the strip's flat ground and the line under it
    const boat = (x, yy, r, s) => { b.rect(x, yy + 6, 9, 2, r, s, 0, 1); b.rect(x + 1, yy + 8, 7, 1, r, s, 0, 1); b.rect(x + 4, yy, 1, 6, r, s, 0, 1); b.rect(x + 5, yy + 1, 3, 4, r, s > 3 ? s - 1 : s, 0, 1); };
    for (let i = 0; i < 3; i++) boat(7 + i * 13, y + 8, i === sc.li ? 'gold' : i < sc.li ? 'arm' : 'ink', i === sc.li ? 4 : i < sc.li ? 3 : 4);
    // the way to port: a ship on a line of waves, a lighthouse at its end; both turn red when she is nearly in
    const hot = sim.port > 0.75 && !sim.over && (Math.floor(t * 6) & 1), x0 = 58, x1 = 270, col = hot ? 'red' : 'cream';
    for (let x = x0; x <= x1; x += 4) b.rect(x, y + 18 + ((x >> 2) & 1), 2, 1, col, hot ? 4 : 2, 0, 1);
    boat(Math.round(x0 + (x1 - x0 - 8) * sim.port), y + 9, col, hot ? 5 : 5);
    b.rect(277, y + 9, 5, 11, col, hot ? 4 : 4, 0, 1); b.rect(277, y + 13, 5, 2, 'red', 3, 0, 1); b.rect(276, y + 20, 7, 1, col, 3, 0, 1); b.rect(276, y + 5, 7, 4, 'fire', (t % 2.6) < 0.5 || hot ? 5 : 3, 0, 1); b.rect(275, y + 4, 9, 1, col, 3, 0, 1);
    if (!fixed) { b.rect(308, y + 4, 47, 1, 'cream', 2, 0, 1); b.rect(308, y + 22, 47, 1, 'cream', 2, 0, 1); b.rect(308, y + 4, 1, 19, 'cream', 2, 0, 1); b.rect(354, y + 4, 1, 19, 'cream', 2, 0, 1); HD.btext(b, 'RETRY', 331, y + 10, 'cream', 4); }
    // the arm: as long as it is, the part that is out, and a flag where it is long enough to pull her under
    const lo = 338, hi = sim.need + 30, bx = 26, bw = 324, at = (v) => Math.round(bx + bw * clamp((v - lo) / (hi - lo), 0, 1)), ax = at(a.len), fl = t - fx.lenAt < 0.5;
    tube(b, 9, y + 39, 13, y + 33, 3.2, 2.2, 'arm', 2, 0, 1); tube(b, 13, y + 33, 17, y + 31, 2.2, 1.4, 'arm', 2, 0, 1); b.rect(10, y + 36, 2, 2, 'sp1', 5, 0, 1);
    b.rect(bx - 1, y + 30, bw + 2, 10, 'ink', 3, 0, 1); b.rect(bx, y + 31, bw, 8, 'ink', 0, 0, 1);
    b.rect(bx, y + 31, ax - bx, 8, ready ? 'gold' : 'arm', (px, py) => (py < y + 33 ? (ready ? 5 : 4) : py < y + 37 ? (ready ? 4 : 3) : (ready ? 3 : 2)), 0, 1);
    for (let x = bx + 5; x < ax - 2; x += 9) b.rect(x, y + 36, 2, 2, ready ? 'gold' : 'sp1', 5, 0, 1);
    if (fl && fx.grow) b.rect(at(a.len - fx.grow), y + 31, ax - at(a.len - fx.grow), 8, 'white', 5, 0, 1);
    if (fl && fx.lose) b.rect(ax, y + 31, at(a.len + fx.lose) - ax, 8, 'red', 4, 0, 1);
    if (a.trail.length) b.rect(bx, y + 34, at(sim.used()) - bx, 2, 'white', 5, 0, 1);
    const fxx = at(sim.need); b.rect(fxx - 1, y + 26, 2, 16, 'gold', 5, 0, 1); for (let i = 0; i < 8; i++) b.rect(fxx + 1 + i, y + 26 + (i >> 1), 1, 7 - i - (i >> 1), 'gold', i < 4 ? 4 : 3, 0, 1);
    if (hint && hint.flag) { const bob = Math.floor(t * 4) & 1, ay = y + 14 + bob; b.rect(fxx - 6, ay - 1, 11, 9, 'ink', 0, 0, 1); b.rect(fxx - 2, ay, 3, 4, 'gold', 5, 0, 1); for (let i = 0; i < 4; i++) b.rect(fxx - 4 + i, ay + 4 + i, 7 - 2 * i, 1, 'gold', 5, 0, 1); }      // "to the flag": an arrow that bobs over it
  }

  // ---------- words: one line under the surface, marks that rise from what happened, the cards that open and close a ship ----------
  function words(sc, fx, t, ready, hint) {
    const b = NB, sim = sc.sim, a = sim.arm, lv = sim.lv, seen = sc.seen, e = sc.endT, won = sc.state === 'won';
    const w = a.wrap;
    if (w && !sim.over) { const hit = t - sc.coilT < 0.25, done = w.coils >= lv.coils; say(`${w.coils}/${lv.coils}`, MX + (w.side < 0 ? 34 : -34), w.y - 6 + oy, [hit ? 20 : 15], done || hit ? 'gold' : 'cream', 60); }
    if (ready && !seen.coil && !w) {      // a point of light that circles the band: the move the thumb must make
      const cx = MX, cy = lv.band[1] - 10 + oy, n = 24, hd = Math.floor(t * 18) % n;
      for (let i = 0; i < n; i++) { const aa = i / n * TAU - Math.PI / 2, lag = (hd - i + n) % n, x = Math.round(cx + Math.cos(aa) * 20), y = Math.round(cy + Math.sin(aa) * 20); if (lag < 6) { b.rect(x - 2, y - 2, 5, 5, 'ink', 0, 0, 1); } }
      for (let i = 0; i < n; i++) { const aa = i / n * TAU - Math.PI / 2, lag = (hd - i + n) % n, x = Math.round(cx + Math.cos(aa) * 20), y = Math.round(cy + Math.sin(aa) * 20); if (lag < 6) b.rect(x - 1, y - 1, 3, 3, 'gold', lag < 2 ? 5 : 4, 0, 1); else b.rect(x, y, 2, 2, 'gold', 3, 0, 1); }
    }
    sc.pops.forEach((p) => { if (p.life - p.t < 0.12 || sc.pops.some((q) => q !== p && q.t < p.t && Math.abs(q.x - p.x) < 130)) return; say(p.s, clamp(p.x, 76, 284), SEA + 22 - p.t * 11 + oy, [p.big ? 16 : 13], p.col, 200); });      // in the water under where it happened (the deck stays clear); a newer mark at the same place takes the older one's place
    const h = hint; if (h) say(h.text, 180, SEA + 42 + oy, [15, 14, 13, 12, 11], h.gold ? 'gold' : 'cream', 348);
    if (!seen.drag && !sim.over) {
      // the thumb that shows the move, and the game's name over the ship
      const k = (t % 1.6) / 1.6, hy = Math.round(548 - Math.min(1, k * 1.5) * 92) + oy, hx = 180;
      if (k < 0.86) { for (let yy = hy + 20; yy < 548 + oy; yy += 5) b.rect(hx, yy, 2, 2, 'cream', 4, 0, 1);
        const F = ['....##......', '...#..#.....', '...#..#.....', '...#..#.....', '...#..###...', '...#..#..##.', '.###..#..#.#', '#..#..#..#.#', '#..#.......#', '#..........#', '.#.........#', '.#........#.', '..#.......#.', '...#......#.', '...########.'];
        F.forEach((row, j) => { const a0 = row.indexOf('#'), a1 = row.lastIndexOf('#'); for (let i = a0; i <= a1; i++) b.put(hx - 5 + i, hy + j, row[i] === '#' ? 'ink' : 'cream', row[i] === '#' ? 0 : 5, 0, 1); }); }
      say('UNDERTOW', 180, 56 + oy, [46, 42, 38, 34, 30], 'cream', 336);
      say('PULL HER UNDER BEFORE SHE MAKES PORT', 180, 104 + oy, [13, 12, 11, 10], 'gold', 340);
    } else if (!sc.armed && !sim.over) {
      say(lv.name, 180, SEA + 76 + oy, [30, 26, 22], 'cream', 330); say(`SHIP ${sc.li + 1} OF ${U.LEVELS.length}`, 180, SEA + 112 + oy, [13, 12], 'gold', 300);
    }
    // the end of a ship
    const cardAt = won ? 2.2 : 1.0;
    if (sim.over && e > cardAt) {
      const py = 306 + oy, last = sc.li === U.LEVELS.length - 1, edge = won ? 'gold' : 'red';
      b.rect(26, py, 308, 98, edge, 4, 0, 1); b.rect(28, py + 2, 304, 94, 'ink', 1, 0, 1); b.rect(30, py + 4, 300, 1, edge, 2, 0, 1); b.rect(30, py + 91, 300, 1, edge, 2, 0, 1);
      say(won ? 'PULLED UNDER' : 'SHE MADE PORT', 180, py + 12, [26, 24, 22, 20], edge, 290);
      const secs = sc.endSecs, cuts = `${sim.cuts} ${sim.cuts === 1 ? 'CUT' : 'CUTS'}`;
      const line = won ? `${secs} S${sc.wasBest !== undefined ? (secs < sc.wasBest ? ' (BEST!)' : ` (BEST ${sc.best[sc.li]})`) : ''}   ${sim.eaten} EATEN   ${cuts}` : `${sim.eaten} EATEN   ${cuts}   ARM ${Math.round((a.len - 338) / 10)} OF ${Math.round((sim.need - 338) / 10)}`;
      say(line, 180, py + 46, [13, 12, 11, 10], 'cream', 292);
      if (e > cardAt + 0.6) say(won ? (last ? 'THE LAST SHIP. TAP TO START OVER' : 'TAP FOR THE NEXT SHIP') : 'TAP TO TRY AGAIN', 180, py + 70, [14, 13, 12, 11], Math.sin(t * 5) > -0.4 ? 'cream' : 'rope', 292);
    }
  }

  window.UDPixel = { frame, test: TEST };
})();
