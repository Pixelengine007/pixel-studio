// SEA SPARKLE (arcade #36), new 13 Dec 2026 at the arcade quality bar. A dark bay at night full of glowing plankton: wherever the kayak
// goes the water lights up behind it and stays lit. Each round a dotted outline floats on the water; paddle through its dots in order and
// your wake draws the picture in light. Hold and drag: the kayak paddles toward your finger (it slows to pivot when you point behind it);
// let go and it glides to a stop. Rocks and drifting jellyfish are a bump (a life). Rounds: a star, a heart, a fish, a whale, the moon.
(function () {
  'use strict';
  const HD = window.HD, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, VMAX = 44, TURN = 3.6, DOT = 9, BX0 = 22, BX1 = 158, BY0 = 46, BY1 = 284, SX = 90, SY = 282;
  const WATER = '#16386a', WR = HD.RI[WATER], GL1 = HD.RI['#1a64a2'], GL2 = HD.RI['#1aa2cc'], SPK = HD.RI['#aef8ff'];
  // the pictures, as dots in order from where the kayak first reaches them
  const star = () => { const p = []; for (let j = 0; j < 10; j++) { const k = (j + 5) % 10, a = -Math.PI / 2 + k / 10 * TAU, r = k % 2 ? 26 : 60; p.push([90 + Math.cos(a) * r, 170 + Math.sin(a) * r]); } return p; };
  const heart = () => { const p = []; for (let k = 0; k < 12; k++) { const t = Math.PI + k / 12 * TAU, x = 16 * Math.sin(t) ** 3, y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t); p.push([90 + x * 3.8, 164 - y * 3.8]); } return p; };
  const fish = () => [[48, 168], [62, 136], [92, 122], [120, 134], [134, 156], [150, 138], [162, 140], [154, 168], [162, 196], [150, 198], [134, 180], [120, 202], [92, 214], [62, 200]].map(([x, y]) => [40 + (x - 48) * 0.92, y]);
  const whale = () => [[30, 204], [30, 178], [46, 154], [76, 142], [108, 146], [132, 160], [144, 146], [146, 124], [158, 134], [170, 118], [162, 150], [148, 182], [120, 206], [84, 216], [52, 216]].map(([x, y]) => [32 + (x - 30) * 0.84, y]);
  const moon = () => { const p = [], a0 = 0.263 * Math.PI, a1 = TAU - a0; for (let j = 0; j <= 8; j++) { const a = a0 + (a1 - a0) * j / 8; p.push([92 + Math.cos(a) * 62, 170 + Math.sin(a) * 62]); }
    const b0 = 1.62 * Math.PI, b1 = 0.38 * Math.PI; for (let j = 1; j <= 5; j++) { const a = b0 + (b1 - b0) * j / 6; p.push([116 + Math.cos(a) * 49, 170 + Math.sin(a) * 49]); } return p; };
  const LV = [
    { name: 'A STAR', line: 'PADDLE THROUGH THE DOTS IN ORDER', pic: star, rocks: [[34, 258, 8], [148, 254, 7]], jel: [], cur: 0 },
    { name: 'A HEART', line: 'MIND THE ROCKS', pic: heart, rocks: [[90, 192, 7], [42, 248, 8], [140, 250, 8]], jel: [], cur: 0 },
    { name: 'A FISH', line: 'JELLYFISH DRIFT. DON\'T TOUCH', pic: fish, rocks: [[96, 168, 8]], jel: [[64, 100, 12], [100, 246, 14]], cur: 0, eye: [56, 160] },
    { name: 'A WHALE', line: 'THE BIGGEST PICTURE YET', pic: whale, rocks: [[92, 182, 8], [40, 112, 7]], jel: [[78, 106, 16], [70, 248, 14]], cur: 0, eye: [44, 192], spout: [48, 148] },
    { name: 'THE MOON', line: 'A CURRENT PULLS YOU SIDEWAYS', pic: moon, rocks: [[106, 170, 8], [150, 250, 7]], jel: [[38, 96, 10], [100, 84, 14], [60, 252, 12]], cur: 8 },
  ];
  LV.forEach((L) => { L.goal = 1; });
  const NOTES = [523, 587, 659, 784, 880, 1046, 1175, 1318];
  NOTES.forEach((f, i) => S.defineSfx('dot' + i, [{ type: 'triangle', f0: f, f1: f, at: 0, dur: 0.22, vol: 0.05 }, { type: 'sine', f0: f * 2, f1: f * 2, at: 0.02, dur: 0.3, vol: 0.02 }]));
  S.defineSfx('paddle', [{ type: 'noise', at: 0, dur: 0.16, vol: 0.03, bp: 1200, q: 0.7, att: 0.03 }]);
  S.defineSfx('bump', [{ type: 'triangle', f0: 150, f1: 70, at: 0, dur: 0.2, vol: 0.13 }, { type: 'noise', at: 0, dur: 0.16, vol: 0.08, bp: 600, q: 1 }]);
  S.defineSfx('sting', [{ type: 'square', f0: 900, f1: 300, at: 0, dur: 0.18, vol: 0.05 }, { type: 'noise', at: 0, dur: 0.1, vol: 0.05, bp: 3000, q: 2 }]);
  S.defineSfx('done', [0, 0.08, 0.16, 0.24, 0.32, 0.44].map((at, i) => ({ type: 'triangle', f0: [523, 659, 784, 1046, 1318, 1568][i], f1: [523, 659, 784, 1046, 1318, 1568][i], at, dur: 0.6, vol: 0.045 })));

  // ---------- helpers ----------
  const oval = (g, x, y, a, rl, rw, ramp, sh, id, em) => { const pts = [], c = Math.cos(a), s = Math.sin(a); for (let q = 0; q < 16; q++) { const t = q / 16 * TAU, u = Math.cos(t) * rl, v = Math.sin(t) * rw; pts.push([x + c * u - s * v, y + s * u + c * v]); } g.poly(pts, ramp, sh, id, em); };
  function brighten(b, g, pts, k) { const P = pts.map(([x, y]) => [g.X(x), g.Y(y)]), ya = Math.max(0, Math.floor(Math.min(...P.map((q) => q[1])))), yb = Math.min(b.H, Math.ceil(Math.max(...P.map((q) => q[1]))));
    for (let y = ya; y < yb; y++) { const yc = y + 0.5, xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], c = P[(i + 1) % P.length]; if ((a[1] <= yc) !== (c[1] <= yc)) xs.push(a[0] + (yc - a[1]) / (c[1] - a[1]) * (c[0] - a[0])); } xs.sort((u, v) => u - v);
      for (let j = 0; j + 1 < xs.length; j += 2) { const xa = Math.max(0, Math.round(xs[j])), xb = Math.min(b.W, Math.round(xs[j + 1])); for (let x = xa, i = y * b.W + xa; x < xb; x++, i++) if (b.R[i] >= 0 && b.EM[i] !== 1) b.S[i] = Math.max(0, Math.min(5, b.S[i] + k)); } } }
  const beachY = (x) => 294 + Math.sin(x * 0.08) * 2.4 + Math.sin(x * 0.21 + 1) * 1.2;
  const shoreX = (y, sd) => { const k = y / 17, e = 8 + Math.abs(Math.sin(k * 1.5)) * 8 + Math.sin(y * 0.11) * 2; return sd ? WW - e - 1 : e; };

  // one stretch of the wake, laid into the still picture for good: the water around it glows in two rings, a bright line on top
  function seg(w, p, q) { const c = w.cv; if (!c) return; const b = c.b, K = c.K, Wd = b.W, R = b.R, S2 = b.S, EM = b.EM, M = c.mark, WM = c.water;
    const ax = p.x * K, ay = p.y * K, dx = (q.x - p.x) * K, dy = (q.y - p.y) * K, ll = dx * dx + dy * dy || 1, ro = 3.4 * K, ri = 2.0 * K, ro2 = ro * ro, ri2 = ri * ri;
    const xa = Math.max(0, Math.floor(Math.min(ax, ax + dx) - ro)), xb = Math.min(Wd - 1, Math.ceil(Math.max(ax, ax + dx) + ro)), ya = Math.max(0, Math.floor(Math.min(ay, ay + dy) - ro)), yb = Math.min(b.H - 1, Math.ceil(Math.max(ay, ay + dy) + ro));
    for (let y = ya; y <= yb; y++) for (let x = xa, i = y * Wd + xa; x <= xb; x++, i++) { if (!WM[i] || M[i] >= 2 || EM[i] === 1) continue;
      const px = x + 0.5 - ax, py = y + 0.5 - ay; let u = (px * dx + py * dy) / ll; u = u < 0 ? 0 : u > 1 ? 1 : u; const ex = px - u * dx, ey = py - u * dy, d2 = ex * ex + ey * ey, lv = d2 <= ri2 ? 2 : d2 <= ro2 ? 1 : 0;
      if (lv <= M[i]) continue; if (lv === 2) { R[i] = GL2; S2[i] = Math.min(5, S2[i] + 1); } else if (HD.hash(i, 17) < 0.045) { R[i] = SPK; S2[i] = 4; EM[i] = 1; } else R[i] = GL1; M[i] = lv; }
    c.g.line(p.x, p.y, q.x, q.y, '#6aeeff', 3, 0.9, 0, 1); }

  // ---------- the still picture: the bay, its shores, the headland and lighthouse, the camp on the beach ----------
  function boulder(g, x, y, r, tone) { g.ell(x, y, r, r * 0.86, tone, (px, py, nx, ny) => (nx + ny < -0.55 ? 4 : nx + ny > 0.7 ? 2 : 3)); g.ell(x - r * 0.35, y - r * 0.32, r * 0.3, r * 0.22, tone, 5); }
  function rock(g, x, y, r) { g.ell(x, y, r + 3.2, r * 0.86 + 3, '#24588a', 3);
    for (let q = 0; q < 20; q++) { if (q % 4 === 3) continue; const a = q / 20 * TAU; g.rect(x + Math.cos(a) * (r + 1.6) - 0.5, y + Math.sin(a) * (r * 0.86 + 1.6) - 0.5, 1, 1, '#7af0ff', 4, 0, 1); }
    boulder(g, x, y, r, '#5a5a6e'); for (let q = 0; q < 5; q++) { const a = HD.hash(x * 3 + q, y) * TAU, d = r * 0.62; g.ell(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.86, 0.9, 0.7, q % 2 ? '#3a7a4a' : '#c8c0a8', 3); } }
  function paintAll(G, w, b, g) {
    const L = w.d;
    // the water: navy with slow swell lines
    g.rect(0, 0, WW, WH, WATER, 3);
    for (let cy = 0; cy < 36; cy++) for (let cx = 0; cx < 14; cx++) { const hx = HD.hash(cx * 7 + cy * 131, 2), hy = HD.hash(cx * 13 + cy * 71, 5), x = cx * 13 + hx * 9 - 2, y = cy * 9 + hy * 5, len = 3 + HD.hash(cx + cy * 19, 8) * 6;
      g.rect(x, y, len, 0.5, WATER, 4); g.rect(x + 1, y + 0.5, len - 1.5, 0.5, WATER, 2); }
    // the moon's light broken on the swell, top left
    for (let k = 0; k < 16; k++) { const y = 44 + k * 4.4, span = 26 * (1 - Math.abs(k - 7.5) / 9), x = 44 - span / 2 + HD.hash(k, 61) * span * 0.5; g.rect(x, y + 2.2, 2 + HD.hash(k, 62) * 5, 0.5, WATER, 4); g.rect(x + span * 0.55, y + 1, 2 + HD.hash(k, 63) * 4, 0.5, WATER, 4); }
    for (let k = 0; k < 12; k++) { const y = 50 + k * 4.8, span = 16 * (1 - Math.abs(k - 5.5) / 7), cx = 44 + Math.sin(k * 1.9) * 2.4; if (span < 2) continue; let x = cx - span / 2; while (x < cx + span / 2) { const len = 1.5 + HD.hash(k * 5 + x, 3) * 4.5; g.rect(x, y, Math.min(len, cx + span / 2 - x), k % 2 ? 0.5 : 1, HD.hash(k, x) < 0.5 ? '#e8f0ff' : '#a8c8f0', 4, 0, 1); x += len + 1 + HD.hash(x, k) * 2.5; } }
    // the shores, left and right: shallows, rocks, boulders and a surf that glows
    for (const sd of [0, 1]) { const pts = [[sd ? WW + 2 : -2, -4]], sh = [[sd ? WW + 2 : -2, -4]]; for (let y = -4; y <= 300; y += 4) { const x = shoreX(y, sd); pts.push([x, y]); sh.push([x + (sd ? -6 : 6), y]); } pts.push([sd ? WW + 2 : -2, 304]); sh.push([sd ? WW + 2 : -2, 304]);
      g.poly(sh, '#1e4c7e', (px, py) => (HD.hash(Math.floor(g.wx(px) / 2), Math.floor(g.wy(py) / 2)) < 0.15 ? 4 : 3));
      g.poly(pts, '#383844', 2);
      for (let q = 0; q < 44; q++) { const y = q * 7 + HD.hash(q, sd + 5) * 4, x = shoreX(y, sd) + (sd ? 1 : -1) * (5 + HD.hash(q, sd) * 7); boulder(g, x, y, 3.6 + HD.hash(q, sd + 2) * 3, q % 4 ? '#56566a' : '#6a5e50'); }
      for (let q = 0; q < 34; q++) { const y = q * 9 + 3 + HD.hash(q, sd + 7) * 5, x = shoreX(y, sd) + (sd ? 1 : -1) * (1.4 + HD.hash(q, sd + 3) * 2); boulder(g, x, y, 2 + HD.hash(q, sd + 4) * 1.8, q % 3 ? '#62627a' : '#76685a'); }
      for (let y = -2; y < 296; y += 1.5) { if (HD.hash(Math.floor(y * 2), sd + 9) < 0.35) continue; const x = shoreX(y, sd) + (sd ? -1.6 : 1.6); g.rect(x - 0.5, y, 1, 1, HD.hash(Math.floor(y), sd) < 0.5 ? '#7af0ff' : '#bafcff', 4, 0, 1); } }
    // the headland, top right, with its lighthouse
    g.poly([[110, -4], [184, -4], [184, 52], [168, 54], [152, 44], [136, 32], [122, 16]], '#2e5236', 3);
    for (let q = 0; q < 14; q++) { const x = 124 + HD.hash(q, 31) * 56, y = -2 + HD.hash(q, 37) * 40; if (y > (x - 110) * 0.85 + 4 || Math.abs(x - 156) < 7 && y < 38) continue; g.ell(x, y, 3 + HD.hash(q, 3) * 2, 2.2 + HD.hash(q, 4), '#24442c', (px, py, nx, ny) => (ny < -0.3 ? 4 : 2)); }
    g.line(156, 38, 162, 46, '#7a6a52', 3, 1.6); g.line(162, 46, 172, 50, '#7a6a52', 3, 1.6);
    for (let q = 0; q < 12; q++) { const u = q / 11, x = 112 + u * 70, y = u < 0.2 ? -2 + u * 90 : u < 0.4 ? 16 + (u - 0.2) * 80 : u < 0.6 ? 32 + (u - 0.4) * 60 : 44 + (u - 0.6) * 25; boulder(g, x, y + 1, 3.2, '#5e5e6e'); g.rect(x - 2, y + 4.4, 4, 1, '#7af0ff', 4, 0, 1); }
    g.ell(156, 34, 14, 7, '#46744a', 4); g.ell(156, 33, 8, 3.4, '#2a2a3a', 2);      // the lamp's light on the grass, and the tower's shadow
    g.poly([[151, 33], [161, 33], [159.4, 6], [152.6, 6]], '#f0f0f0', (px, py) => (g.wx(px) < 156 ? 4 : 3));
    for (let k = 0; k < 3; k++) g.poly([[151.4 + k * 0.6, 28 - k * 9], [160.6 - k * 0.6, 28 - k * 9], [160.4 - k * 0.6, 24 - k * 9], [151.6 + k * 0.6, 24 - k * 9]], '#e8303e', (px, py) => (g.wx(px) < 156 ? 4 : 3));
    g.rect(151, 3, 10, 3.4, '#2a2a3a', 2); g.rect(152.4, -1.6, 7.2, 4.8, '#ffe8a0', 5, 0, 1); g.rect(151.6, -3, 8.8, 1.6, '#3a3a4a', 2);
    // the beach: sand, warm where the fire and the lantern light it; a surf line that glows
    const bp = [[-2, 330]]; for (let x = -2; x <= WW + 2; x += 3) bp.push([x, beachY(x)]); bp.push([WW + 2, 330]);
    g.poly(bp, '#8e806e', (px, py) => { const x = g.wx(px), y = g.wy(py); return y < beachY(x) + 2 ? 2 : HD.hash(Math.floor(x * 1.5), Math.floor(y * 1.5)) < 0.1 ? 2 : 3; });
    g.ell(146, 311, 22, 9, '#a88a62', 3); g.ell(146, 311, 13, 6, '#d8a868', 4); g.ell(112, 303, 9, 4, '#a88a62', 3);
    for (let x = 0; x < WW; x += 1.6) { if (HD.hash(Math.floor(x * 3), 21) < 0.3) continue; g.rect(x, beachY(x) - 1.4, 1.6, 0.9, HD.hash(Math.floor(x), 3) < 0.6 ? '#7af0ff' : '#e8fcff', 4, 0, 1); }
    // the tent, its guy lines; a log by the fire; two kayaks pulled up; footprints down to the water
    g.poly([[10, 302], [32, 300], [34, 316], [12, 318]], '#e8702a', (px, py) => { const x = g.wx(px), y = g.wy(py); return (y - 309) - (x - 22) * 0.09 < 0 ? 4 : 2; }); g.line(11, 310, 33, 308, '#ffb06a', 4, 0.7);
    for (const [a, c] of [[[10, 302], [6, 299]], [[32, 300], [36, 297]], [[12, 318], [8, 320]], [[34, 316], [38, 318]]]) g.line(a[0], a[1], c[0], c[1], '#c8b8a0', 4, 0.4);
    g.ell(34, 309, 2, 3, '#3a2010', 1); g.poly([[130, 303], [138, 302], [138.4, 305], [130.4, 306]], '#6a4a2a', (px, py) => (g.wy(py) < 304 ? 4 : 2)); g.poly([[158, 314], [165, 316], [164.4, 319], [157.4, 317]], '#6a4a2a', (px, py) => (g.wy(py) < 316 ? 4 : 2));
    oval(g, 56, 306, -0.25, 13, 3.2, '#f4c020', (px, py) => (g.wy(py) < 305.5 ? 4 : 3)); oval(g, 55, 306.2, -0.25, 3.6, 2, '#2a2a3a', 1);
    oval(g, 72, 313, -0.1, 13, 3.2, '#3ac85a', (px, py) => (g.wy(py) < 312.5 ? 4 : 3)); oval(g, 71, 313.1, -0.1, 3.6, 2, '#2a2a3a', 1);
    for (let q = 0; q < 6; q++) { const x = 92 + Math.sin(q * 1.1) * 2 + (q % 2 ? 2 : -2), y = 316 - q * 3.4; g.ell(x, y, 0.7, 1, '#6a5e50', 2); }
    for (let q = 0; q < 7; q++) { const a = q / 7 * TAU; boulder(g, 146 + Math.cos(a) * 5.4, 309 + Math.sin(a) * 3.8, 1.4, '#7a7a84'); }
    g.line(142, 307, 150, 311, '#5a3a1e', 2, 1.4); g.line(142, 311, 150, 307, '#6a4a2a', 3, 1.4);
    g.rect(111.4, 296, 1.2, 8, '#5a4a3a', 3); g.rect(110.2, 294, 3.6, 2.4, '#3a3a4a', 2);
    // the rocks of this round
    if (L) L.rocks.forEach(([x, y, r]) => rock(g, x, y, r));
  }

  // ---------- the moving parts ----------
  function kayak(g, k, id) {
    const c = Math.cos(k.h), s = Math.sin(k.h), P = (f, sd) => [k.x + c * f - s * sd, k.y + s * f + c * sd];
    if (k.v > 16) { const bw = Math.min(1, (k.v - 16) / 22); g.line(...P(17, 0), ...P(10, 4 + 3 * bw), '#bafcff', 4, 0.7, 0, 1); g.line(...P(17, 0), ...P(10, -4 - 3 * bw), '#bafcff', 4, 0.7, 0, 1); }
    const hull = [P(16.5, 0), P(11, 3), P(2, 4), P(-8, 3.6), P(-14, 2), P(-16, 0), P(-14, -2), P(-8, -3.6), P(2, -4), P(11, -3)];
    g.poly(hull, '#e8303e', (px, py) => { const x = g.wx(px) - k.x, y = g.wy(py) - k.y; return x + y < -2.5 ? 4 : x + y > 3 ? 2 : 3; }, id);
    g.line(...P(15, 0), ...P(5, 0), '#ff9aa8', 4, 0.6, id); g.line(...P(-7, 0), ...P(-15, 0), '#ff9aa8', 4, 0.6, id);
    oval(g, ...P(-1, 0), k.h, 5, 3, '#2a2a3a', 1, id);
    const pa = k.h + Math.PI / 2 + Math.sin(k.ph) * 0.45, pc = Math.cos(pa), ps = Math.sin(pa), m = P(1.8, 0), e1 = [m[0] + pc * 13, m[1] + ps * 13], e2 = [m[0] - pc * 13, m[1] - ps * 13], h1 = [m[0] + pc * 4.4, m[1] + ps * 4.4], h2 = [m[0] - pc * 4.4, m[1] - ps * 4.4];
    g.line(e1[0], e1[1], e2[0], e2[1], '#3a3a4a', 3, 0.8, id); oval(g, e1[0], e1[1], pa, 3.2, 1.5, '#f4c020', 4, id); oval(g, e2[0], e2[1], pa, 3.2, 1.5, '#f4c020', 4, id);
    oval(g, ...P(-1.4, 0), k.h, 2.6, 3.8, '#f47a1a', (px, py) => (g.wx(px) - k.x + g.wy(py) - k.y < -0.5 ? 4 : 3), id);
    g.line(...P(-0.4, 2.8), h1[0], h1[1], '#2ab0a0', 3, 1.1, id); g.line(...P(-0.4, -2.8), h2[0], h2[1], '#2ab0a0', 3, 1.1, id); g.ell(h1[0], h1[1], 0.9, 0.9, '#f0c8a0', 4, id); g.ell(h2[0], h2[1], 0.9, 0.9, '#f0c8a0', 4, id);
    g.ell(...P(1.3, 0), 1.3, 1.3, '#f0c8a0', 4, id); g.ell(...P(-0.4, 0), 2.1, 2.1, '#3a5ad8', (px, py, nx, ny) => (nx + ny < -0.3 ? 4 : 3), id); g.ell(...P(-0.6, 0), 0.8, 0.8, '#ffffff', 4, id);
  }
  function jelly(g, j, t) {
    const p = 1 + Math.sin(t * 3 + j.ph) * 0.1, r = 6.2 * p, sp = Math.hypot(j.vx, j.vy) || 1, bx = -j.vx / sp, by = -j.vy / sp;
    g.ell(j.x, j.y, r + 3, r + 3, '#33307a', 3);
    for (let q = 0; q < 4; q++) { const o = (q - 1.5) * 2.2; let x0 = j.x + bx * r * 0.7 - by * o, y0 = j.y + by * r * 0.7 + bx * o; for (let u = 1; u <= 4; u++) { const wv = Math.sin(u * 1.4 + t * 4 + q) * 1.2, x1 = j.x + bx * (r * 0.7 + u * 3) - by * (o + wv), y1 = j.y + by * (r * 0.7 + u * 3) + bx * (o + wv); g.line(x0, y0, x1, y1, '#e88aff', 4, 0.5, 0, 1); x0 = x1; y0 = y1; } }
    g.ell(j.x, j.y, r, r, '#b46ae0', (px, py, nx, ny) => (nx + ny < -0.6 ? 5 : 4), 0, 1);
    for (let q = 0; q < 4; q++) { const a = q * Math.PI / 2 + t * 0.3; g.ell(j.x + Math.cos(a) * r * 0.4, j.y + Math.sin(a) * r * 0.4, r * 0.24, r * 0.24, '#ff7ad0', 4, 0, 1); }
    g.ell(j.x, j.y, r * 0.16, r * 0.16, '#ffe0f8', 5, 0, 1); for (let q = 0; q < 14; q++) { const a = q / 14 * TAU + t * 0.6; g.rect(j.x + Math.cos(a) * r - 0.4, j.y + Math.sin(a) * r - 0.4, 0.8, 0.8, '#f8c8ff', 5, 0, 1); }
  }
  // a glowing line in two widths: the halo and the core (for the title picture and a finished picture)
  const glowLine = (g, a, c, sh) => { g.line(a[0], a[1], c[0], c[1], '#2a90cc', 4, 3.6, 0, 1); g.line(a[0], a[1], c[0], c[1], '#c8fcff', sh, 1.3, 0, 1); };

  function newLevel(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; w.t = 0; w.k = { x: SX, y: SY, h: -Math.PI / 2, v: 0, ph: 0, inv: 0 };
    w.dots = L.pic().map(([x, y]) => ({ x, y, lit: false })); w.dots.push({ x: w.dots[0].x, y: w.dots[0].y, lit: false, close: true }); w.next = 0; w.trail = [{ x: SX, y: SY, t: 0 }]; w.spark = []; w.done = false; w.doneT = 0; w.strokeT = 0;
    w.jel = L.jel.map(([cx, cy, r], i) => ({ cx, cy, r, ph: i * 2.1 + 0.5, x: cx, y: cy, vx: 0, vy: 1 })); moveJel(w);
    let per = Math.hypot(w.dots[0].x - SX, w.dots[0].y - SY); for (let q = 1; q < w.dots.length; q++) per += Math.hypot(w.dots[q].x - w.dots[q - 1].x, w.dots[q].y - w.dots[q - 1].y); w.per = per; }
  function moveJel(w) { w.jel.forEach((j) => { const a = w.t * 0.5 + j.ph, c = w.t * 0.4 + j.ph; j.x = j.cx + Math.cos(a) * j.r; j.y = j.cy + Math.sin(c) * j.r * 0.8; j.vx = -Math.sin(a) * j.r * 0.5; j.vy = Math.cos(c) * j.r * 0.32; }); }
  // what moves without the player: the jellyfish, the sparks, a gliding kayak
  function ambient(w) { w.t += DT; moveJel(w); w.spark.forEach((s2) => { s2.life -= DT; s2.x += s2.vx * DT; s2.y += s2.vy * DT; }); w.spark = w.spark.filter((s2) => s2.life > 0); if (w.done) w.doneT += DT; }

  Stage.run({
    slug: 'sea-sparkle', title: 'SEA SPARKLE', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'THE TIDE TURNED',
    hint: { type: 'drag', x: 180, y: 560, x2: 180, y2: 420 }, uiColors: { edge: '#5ae8ff', text: '#ffffff', panel: 'rgba(10, 30, 60, 0.9)', dim: '#6a8aaa' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { const w = {}; newLevel(G, w, 1); G.mood.night = 0; G.mood.dim = 0; G.mood.vig = true; G.mood.warmLut = 'normal'; G.mood.hour = HD.hourKeys(0.5, 'day'); return w; },
    level(G, w, n) { newLevel(G, w, n); const L = w.d; G.goal = 1; G.limit = Math.ceil(w.per / VMAX * 1.7 + 6 + (L.jel.length ? 4 : 0) + (L.cur ? 4 : 0)); G.mood.night = 0; G.mood.dim = 0; G.mood.vig = true; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.rt < G.limit * 0.62 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); const n = b.W * b.H, wm = new Uint8Array(n); for (let i = 0; i < n; i++) wm[i] = b.R[i] === WR ? 1 : 0; w.cv = { b, g, K: s, mark: new Uint8Array(n), water: wm };
      for (let q = 1; q < w.trail.length; q++) seg(w, w.trail[q - 1], w.trail[q]); },
    idle(G, w) { ambient(w); const k = w.k; k.v *= Math.exp(-DT * 0.9); k.x += Math.cos(k.h) * k.v * DT; k.y += Math.sin(k.h) * k.v * DT; },

    // ---------- the play ----------
    update(G, w) {
      const L = w.d, I = G.in, k = w.k; ambient(w); k.inv -= DT;
      if (w.done) { k.v *= Math.exp(-DT * 0.9); k.x += Math.cos(k.h) * k.v * DT; k.y += Math.sin(k.h) * k.v * DT; return; }
      // hold to paddle toward the finger: full speed when it's ahead, slowing to pivot when it's behind; let go and glide to a stop
      if (I.down) { const a = Math.atan2(I.wy - k.y, I.wx - k.x); let d = a - k.h; while (d > Math.PI) d -= TAU; while (d < -Math.PI) d += TAU; const far = Math.hypot(I.wx - k.x, I.wy - k.y);
        k.h += Math.max(-TURN * DT, Math.min(TURN * DT, d)); const tv = VMAX * (0.3 + 0.7 * Math.max(0, Math.cos(d))) * (far < 6 ? 0.4 : 1); k.v += (tv - k.v) * Math.min(1, DT * 3); k.ph += DT * 8;
        w.strokeT -= DT; if (w.strokeT <= 0) { w.strokeT = Math.PI / 8; G.sfx('paddle'); const sd = Math.cos(k.ph) > 0 ? 1 : -1, pa = k.h + Math.PI / 2 + Math.sin(k.ph) * 0.45, bx = k.x + Math.cos(pa) * 13 * sd, by = k.y + Math.sin(pa) * 13 * sd;
          for (let q = 0; q < 6; q++) w.spark.push({ x: bx + (G.rand() - 0.5) * 4, y: by + (G.rand() - 0.5) * 4, vx: -Math.cos(k.h) * (6 + G.rand() * 10), vy: -Math.sin(k.h) * (6 + G.rand() * 10), life: 0.7 + G.rand() * 0.7 }); } }
      else k.v *= Math.exp(-DT * 0.9);
      k.x += Math.cos(k.h) * k.v * DT + L.cur * DT; k.y += Math.sin(k.h) * k.v * DT;
      if (k.x < BX0 || k.x > BX1) { k.x = Math.max(BX0, Math.min(BX1, k.x)); k.h = Math.PI - k.h; k.v *= 0.5; } if (k.y < BY0 || k.y > BY1) { k.y = Math.max(BY0, Math.min(BY1, k.y)); k.h = -k.h; k.v *= 0.5; }
      // the wake: a new stretch laid into the water every couple of units
      const last = w.trail[w.trail.length - 1]; if (Math.hypot(k.x - last.x, k.y - last.y) > 2.2) { const p = { x: k.x, y: k.y, t: w.t }; seg(w, last, p); w.trail.push(p); }
      // the next dot
      const dn = w.dots[w.next], nx = k.x + Math.cos(k.h) * 7, ny = k.y + Math.sin(k.h) * 7;
      if (dn && (Math.hypot(nx - dn.x, ny - dn.y) < DOT || Math.hypot(k.x - dn.x, k.y - dn.y) < DOT)) { dn.lit = true; w.next += 1; G.sfx('dot' + Math.min(NOTES.length - 1, Math.floor(w.next / w.dots.length * NOTES.length))); G.add(50 * G.level, dn.x, dn.y - 10);
        for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; w.spark.push({ x: dn.x, y: dn.y, vx: Math.cos(a) * 22, vy: Math.sin(a) * 22, life: 0.6 + G.rand() * 0.5 }); }
        if (w.next >= w.dots.length) { w.done = true; G.sfx('done'); G.callout(L.name + '!', '#5ae8ff'); G.add(Math.round(200 * G.level + 300 * G.level * Math.max(0.2, 1 - G.rt / G.limit)), 90, 150); G.gain(1); return; } }
      // rocks and jellyfish: a bump sends you back
      if (k.inv <= 0) { const fx = k.x + Math.cos(k.h) * 13, fy = k.y + Math.sin(k.h) * 13, hr = L.rocks.find((r) => Math.hypot(fx - r[0], fy - r[1]) < r[2] + 1.5 || Math.hypot(k.x - r[0], k.y - r[1]) < r[2] + 3), hj = w.jel.find((j) => Math.hypot(fx - j.x, fy - j.y) < 7.5 || Math.hypot(k.x - j.x, k.y - j.y) < 9);
        if (hr || hj) { const ox = hr ? hr[0] : hj.x, oy = hr ? hr[1] : hj.y; k.h = Math.atan2(k.y - oy, k.x - ox); k.v = 28; k.inv = 1.3; G.sfx(hj ? 'sting' : 'bump'); G.hurt(hj ? 'STUNG!' : 'BUMP!'); } }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, k = w.k, t = G.t, title = G.mode === 'title';
      // the lighthouse beam sweeping the bay
      { const a = Math.PI * 0.76 + Math.sin(t * 0.45) * 0.62, x0 = 156, y0 = 1, R = 300; brighten(b, g, [[x0, y0], [x0 + Math.cos(a - 0.07) * R, y0 + Math.sin(a - 0.07) * R], [x0 + Math.cos(a + 0.07) * R, y0 + Math.sin(a + 0.07) * R]], 1); }
      // the lamp's glow and the fire on the beach
      g.rect(152.4, -1.6, 7.2, 4.8, '#fff4c0', 5, 0, 1);
      for (let q = 0; q < 5; q++) { const a = q * 1.3 + t * 7, fx = 146 + Math.sin(a) * 1.6, fy = 309 + Math.cos(a * 1.3) * 1.1, r = 2.6 - q * 0.35 + Math.sin(t * 11 + q) * 0.4; g.ell(fx, fy, r, r * 0.8, q < 2 ? '#ff7a1a' : '#ffd23a', q < 2 ? 4 : 5, 0, 1); }
      for (let q = 0; q < 4; q++) { const u = (t * 0.7 + q / 4) % 1; g.rect(146 + Math.sin(q * 2 + t) * 3 * u, 309 - u * 14, 0.8, 0.8, u < 0.5 ? '#ffd23a' : '#ff7a1a', 5, 0, 1); }
      g.rect(110.6, 294.6, 2.8, 1.4, Math.floor(t * 3) % 7 ? '#ffe8a0' : '#fff8d8', 5, 0, 1);
      // a current: streaks drifting across
      if (L.cur) for (let q = 0; q < 16; q++) { const x = ((HD.hash(q, 1) * 200 + t * L.cur * 3.2) % 200) - 10, y = 52 + HD.hash(q, 2) * 226; g.line(x, y, x + 6, y, '#3a74b0', 4, 0.6); }
      // plankton twinkling here and there
      for (let q = 0; q < 70; q++) { if (HD.hash(q, Math.floor(t * 2.5 + q * 0.37)) > 0.3) continue; const x = 26 + HD.hash(q, 11) * 128, y = 50 + HD.hash(q, 13) * 236; g.rect(x, y, 0.8, 0.8, q % 4 ? '#5ae8ff' : '#e8fcff', 4, 0, 1); }
      // the freshest stretch of the wake burns brightest
      const tr = w.trail; for (let q = tr.length - 1; q > 0; q--) { const age = w.t - tr[q].t; if (age > 2.6) break; g.line(tr[q - 1].x, tr[q - 1].y, tr[q].x, tr[q].y, age < 0.8 ? '#e8fcff' : '#9af6ff', age < 1.4 ? 5 : 4, age < 1 ? 1.6 : 1.2, 0, 1);
        if (q % 3 === 0 && HD.hash(q, Math.floor(t * 6)) < 0.4) g.rect(tr[q].x + (HD.hash(q, 7) - 0.5) * 7, tr[q].y + (HD.hash(q, 9) - 0.5) * 7, 0.8, 0.8, '#ffffff', 5, 0, 1); }
      // the picture's dots: the next one pulses gold, lit ones shine, the rest wait faintly; a finished picture blazes round its outline
      const dots = w.dots;
      if (!title) { if (w.done) { const n = dots.length - 1, upto = Math.min(n, Math.floor(w.doneT / 0.7 * n) + 1); for (let q = 0; q < upto; q++) glowLine(g, [dots[q].x, dots[q].y], [dots[q + 1].x, dots[q + 1].y], Math.floor(t * 8) % 2 ? 5 : 4);
          if (w.doneT > 0.7) { if (L.eye) { g.ell(L.eye[0], L.eye[1], 3.4, 3.4, '#2a90cc', 4, 0, 1); g.ell(L.eye[0], L.eye[1], 2, 2, '#ffffff', 5, 0, 1); } if (L.spout) for (let q = 0; q < 22; q++) { const u = ((w.doneT * 0.9 + q / 22) % 1), a = -Math.PI / 2 + (HD.hash(q, 3) - 0.5) * 1.3; g.rect(L.spout[0] + Math.cos(a) * u * 26 - 0.7, L.spout[1] + Math.sin(a) * u * 26 + u * u * 12, 1.4, 1.4, u < 0.5 ? '#ffffff' : '#7af0ff', 5, 0, 1); } } }
        dots.forEach((d, q) => { if (d.close && q !== w.next) return; if (d.lit) { g.ell(d.x, d.y, 2.2, 2.2, '#c8fcff', 5, 0, 1); }
          else if (q === w.next) { const p = 2.4 + Math.sin(t * 6) * 0.7, rr = 4 + ((t * 1.6) % 1) * 7; for (let e = 0; e < 16; e++) { const a = e / 16 * TAU; g.rect(d.x + Math.cos(a) * rr - 0.4, d.y + Math.sin(a) * rr - 0.4, 0.8, 0.8, '#f4c020', 4, 0, 1); } g.ell(d.x, d.y, p + 1.4, p + 1.4, '#f4a020', 4, 0, 1); g.ell(d.x, d.y, p, p, '#fff0a0', 5, 0, 1); }
          else g.ell(d.x, d.y, 1.5, 1.5, '#8aa8d0', 3, 0, 1); });
        if (!w.done && dots[w.next] && w.next + 1 < dots.length) { const a = dots[w.next], c = dots[w.next + 1]; for (let q = 1; q < 6; q++) { const u = q / 6; g.rect(a.x + (c.x - a.x) * u - 0.4, a.y + (c.y - a.y) * u - 0.4, 0.8, 0.8, '#a8b8e0', 3, 0, 1); } } }
      // the title's picture: a whale already drawn in light
      if (title) { const wh = whale().map(([x, y]) => [x, y - 16]); wh.push(wh[0]); for (let q = 0; q + 1 < wh.length; q++) glowLine(g, wh[q], wh[q + 1], Math.floor(t * 3 + q) % 5 ? 4 : 5); g.ell(44, 176, 2.6, 2.6, '#2a90cc', 4, 0, 1); g.ell(44, 176, 1.4, 1.4, '#ffffff', 5, 0, 1);
        for (let q = 0; q < 12; q++) { const u = ((t * 0.9 + q / 12) % 1), a = -Math.PI / 2 + (HD.hash(q, 3) - 0.5) * 1.2; g.rect(48 + Math.cos(a) * u * 22, 132 + Math.sin(a) * u * 22 + u * u * 10, 1, 1, u < 0.5 ? '#ffffff' : '#7af0ff', 5, 0, 1); } }
      // the jellyfish, the kayak (blinking after a bump), the sparks of plankton from the paddle
      w.jel.forEach((j) => jelly(g, j, t));
      const kk = title ? { x: 150, y: 184, h: -1.9, v: 24, ph: t * 7, inv: 0 } : k;
      if (kk.inv <= 0 || Math.floor(t * 12) % 2) { const id = G.id(); kayak(g, kk, id); b.outline(id, true); }
      w.spark.forEach((s2) => g.rect(s2.x - 0.45, s2.y - 0.45, 0.9, 0.9, s2.life > 0.5 ? '#ffffff' : '#5ae8ff', 5, 0, 1));
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#bcf4ff', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#2a3a50'); })); }
      ui.box(108, 24, 144, 28, 'rgba(10, 30, 60, 0.86)', '#5ae8ff'); ui.text(L.name + '  ' + Math.min(w.next, w.dots.length - 1) + ' / ' + (w.dots.length - 1), 180, 30, '#ffffff');
      const u = Math.min(1, G.rt / G.limit); ui.px(114, 43, 132, 4, '#0a1a2a'); ui.px(114, 43, 132 * (1 - u), 4, u > 0.8 ? '#ff5a3a' : '#5ae8ff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 10) { ui.box(30, 58, 300, 34, 'rgba(10, 30, 60, 0.9)', '#5ae8ff'); ui.text('HOLD AND DRAG: THE KAYAK FOLLOWS', 180, 64, '#ffffff'); ui.text('PADDLE THROUGH THE GOLD DOT, THEN THE NEXT', 180, 78, '#ffe080'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 486, 280, 104, 'rgba(10, 30, 60, 0.92)', '#5ae8ff');
      ui.text('DRAWN IN LIGHT', 180, 496, '#5ae8ff'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 512, q < G.lastStars, true);
      ui.text('NEXT', 180, 538, '#bcf4ff'); ui.big(d.name, 180, 550, 20, '#ffffff', '#5ae8ff'); ui.text(d.line, 180, 576, '#bcf4ff'); },
    titlePanel(G, w, ui) { ui.box(30, 420, 300, 122, 'rgba(10, 30, 60, 0.9)', '#5ae8ff');
      ui.big('SEA SPARKLE', 180, 432, 30, '#ffffff', '#5ae8ff'); ui.text('THE BAY GLOWS WHERE YOU PADDLE', 180, 468, '#bcf4ff');
      ui.text('HOLD AND DRAG TO STEER', 180, 486, '#ffffff'); ui.text('THROUGH THE DOTS: DRAW IN LIGHT', 180, 500, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 522, '#ffe080'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 470, 280, 124, 'rgba(10, 30, 60, 0.92)', '#5ae8ff');
      ui.big(G.won ? 'THE BAY SHINES' : 'BACK TO SHORE', 180, 482, 22, '#ffffff', G.won ? '#5ae8ff' : '#8aa8c8'); ui.text(G.won ? 'EVERY PICTURE DRAWN IN LIGHT' : 'THE TIDE TURNED', 180, 512, '#bcf4ff'); ui.text('SCORE ' + G.score, 180, 530, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 546, '#5ae8ff'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 572, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch || w.done, w }; },
    intended(o) {
      if (o.punch) return { down: false };
      const w = o.w, L = LV[o.lv - 1], k = w.k, dn = w.dots[w.next]; if (!dn) return { down: false };
      let tx = dn.x, ty = dn.y, wait = false;
      // a jellyfish over the dot: hold back until it drifts off
      if (w.jel.some((j) => Math.hypot(j.x - dn.x, j.y - dn.y) < 19)) { const a = Math.atan2(k.y - dn.y, k.x - dn.x); tx = dn.x + Math.cos(a) * 32; ty = dn.y + Math.sin(a) * 32; wait = true; }
      // anything on the straight way: aim past it on the near side
      const obs = L.rocks.map((r) => [r[0], r[1], r[2] + 10]).concat(w.jel.map((j) => [j.x + j.vx * 0.8, j.y + j.vy * 0.8, 18]));
      for (const [ox, oy, rr] of obs) { const dx = tx - k.x, dy = ty - k.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, px = ox - k.x, py = oy - k.y, along = px * ux + py * uy, perp = px * uy - py * ux;
        if (along > -2 && along < d + 2 && Math.abs(perp) < rr) { const s = perp > 0 ? -1 : 1; tx = ox + uy * s * (rr + 6); ty = oy - ux * s * (rr + 6); break; } }
      if (wait && Math.hypot(tx - k.x, ty - k.y) < 10) return { down: false };
      return { down: true, x: tx * KP, y: ty * KP };
    },
  });
})();
