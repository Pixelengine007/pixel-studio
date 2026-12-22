// Star Net (Invented Worlds, rank #36, built tenth, 22 Dec 2026): the stars are falling on the town, and two owls carry a net between
// them. Hold and drag to fly the net under the stars. Stars in the net heat it: the more it holds, the faster. Let go to toss them
// back into the sky, where they join the constellation. More stars in one toss pay far more, but hold too long and the net burns
// through and the stars pop out. Card and look: games/star-net/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, NY = 470, NW = 34, SPEED = 520, ROOF = 566, XL = 44, XR = 316, HG = 0.08, HB = 0.16;

  // ---------- the five nights: each adds one thing ----------
  const LV = [
    { name: 'FIRST LIGHT', sign: 'THE HARE', par: 32, goal: 12, gap: [1.3, 1.9], fall: [95, 115], blue: 0, shape: [[90, 170], [120, 120], [110, 70], [135, 110], [150, 72], [160, 120], [215, 135], [255, 175], [215, 200], [140, 195], [90, 170]] },
    { name: 'BLUE STARS', sign: 'THE FISH', par: 32, goal: 14, gap: [0.95, 1.5], fall: [105, 130], blue: 0.35, shape: [[70, 150], [110, 115], [180, 100], [240, 125], [290, 95], [280, 150], [290, 205], [240, 175], [180, 200], [110, 185], [70, 150]] },
    { name: 'THE WIND', sign: 'THE CAT', par: 36, goal: 16, gap: [0.95, 1.5], fall: [110, 135], blue: 0.3, wind: true, shape: [[100, 200], [95, 120], [80, 75], [115, 100], [150, 100], [185, 75], [170, 120], [200, 160], [260, 150], [285, 110], [270, 190], [200, 215], [100, 200]] },
    { name: 'THE CLOUD', sign: 'THE BEAR', par: 38, goal: 18, gap: [0.85, 1.3], fall: [116, 142], blue: 0.38, cloud: true, shape: [[70, 180], [80, 120], [70, 95], [95, 100], [120, 90], [130, 115], [200, 105], [270, 125], [290, 175], [260, 215], [235, 180], [150, 185], [110, 215], [70, 180]] },
    { name: 'THE SHOWER', sign: 'THE DRAGON', par: 40, goal: 22, gap: [0.85, 1.3], fall: [120, 150], blue: 0.35, wind: true, cloud: true, shower: true, shape: [[60, 120], [100, 90], [90, 70], [125, 85], [150, 110], [190, 90], [215, 60], [225, 100], [265, 115], [300, 165], [270, 205], [240, 170], [190, 185], [150, 215], [110, 175], [60, 120]] },
  ];
  // n points at equal steps along a shape's outline: the places of the constellation's stars
  function along(poly, n) { const seg = [], P = []; let tot = 0; for (let i = 1; i < poly.length; i++) { const d = Math.hypot(poly[i][0] - poly[i - 1][0], poly[i][1] - poly[i - 1][1]); seg.push(d); tot += d; }
    for (let k = 0; k < n; k++) { let d = tot * k / n, i = 0; while (d > seg[i]) { d -= seg[i]; i++; } const u = d / seg[i]; P.push([poly[i][0] + (poly[i + 1][0] - poly[i][0]) * u, poly[i][1] + (poly[i + 1][1] - poly[i][1]) * u]); } return P; }
  // when and where a falling star reaches the net's height (a star that popped out of a burnt net first rises, then comes down)
  function eta(s) { if (s.g) { const d = NY - s.y, t = (-s.vy + Math.sqrt(Math.max(0, s.vy * s.vy + 2 * s.g * d))) / s.g; return { t, x: clamp(s.x + s.vx * t, 42, 318) }; } const t = (NY - s.y) / s.vy; return { t, x: clamp(s.x + s.vx * t, 42, 318) }; }

  // ---------- sounds (all above 300 Hz, for a phone speaker) ----------
  S.defineSfx('catch', [{ type: 'triangle', f0: 1175, f1: 1568, at: 0, dur: 0.08, vol: 0.06 }]);
  S.defineSfx('toss', [{ type: 'triangle', f0: 784, f1: 1568, at: 0, dur: 0.14, vol: 0.06 }, { type: 'triangle', f0: 1568, f1: 2093, at: 0.12, dur: 0.14, vol: 0.06 }, { type: 'noise', at: 0, dur: 0.12, vol: 0.05, bp: 3200, q: 1 }]);
  S.defineSfx('place', [{ type: 'triangle', f0: 2093, f1: 2093, at: 0, dur: 0.07, vol: 0.05 }]);
  S.defineSfx('sizzle', [{ type: 'noise', at: 0, dur: 0.18, vol: 0.05, bp: 4200, q: 1.4 }]);
  S.defineSfx('burn', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.16, bp: 1400, q: 0.7 }, { type: 'square', f0: 880, f1: 360, at: 0, dur: 0.3, vol: 0.06 }]);
  S.defineSfx('roof', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.14, bp: 800, q: 0.8 }, { type: 'sawtooth', f0: 420, f1: 320, at: 0, dur: 0.25, vol: 0.06 }]);
  S.defineSfx('gust', [{ type: 'noise', at: 0, dur: 0.7, vol: 0.05, bp: 1100, q: 0.5, att: 0.3 }]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, net: 180, tx: 180, load: [], heat: 0, lock: 0, hole: 0, stars: [], fly: [], fires: [], parts: [], pts: [], placed: 0, spawnT: 1, grace: 0, burns: 0, startT: 0, gust: null, gustT: 4, showerT: 6, queue: 0, demoOver: false, sizz: 0, joy: 0 }; }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; G.goal = L.goal; G.limit = 90; w.pts = along(L.shape, L.goal); w.placed = 0; w.load = []; w.heat = 0; w.lock = 0; w.hole = 0; w.stars = []; w.fly = []; w.fires = []; w.parts = []; w.spawnT = 0.8; w.grace = 0; w.burns = 0; w.startT = 0; w.gust = null; w.gustT = G.rnd(4, 6); w.showerT = G.rnd(6, 8); w.queue = 0; w.demoOver = false; w.net = 180; w.tx = 180; w.fed = 0; G.repaint(); }
  function puff(G, w, x, y, c, n) { for (let i = 0; i < (n || 8); i++) { const a = G.rnd(0, TAU), v = G.rnd(20, 90); w.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.3, 0.6), c }); } }
  const rate = (w) => w.load.reduce((a, s) => a + (s.blue ? HB : HG), 0);
  // a new star comes only where a net flown well can still reach it between the stars already falling
  function spawn(G, w) { const L = w.L, blue = G.rnd(0, 1) < L.blue, vy = G.rnd(L.fall[0], L.fall[1]) * (blue ? 1.45 : 1), ta = (NY + 12) / vy; const A = w.stars.filter((s) => s.y < NY && !s.g).map(eta);
    for (let k = 0; k < 10; k++) { const x = G.rnd(XL, XR); if (A.every((a) => Math.abs(x - a.x) <= SPEED * Math.abs(ta - a.t) - 40)) { w.stars.push({ x, y: -12, vx: 0, vy, blue, tw: G.rnd(0, TAU) }); return true; } } return false; }
  function toss(G, w) { const n = w.load.length, play = G.mode === 'play'; if (!n) return; const blues = w.load.filter((s) => s.blue).length, pts = 10 * n * n + 20 * blues;
    w.load.forEach((s, i) => { const p = w.pts[Math.min(w.pts.length - 1, w.placed + i)]; w.fly.push({ x0: w.net + (i - (n - 1) / 2) * 9, y0: NY - 6, x1: p[0], y1: p[1], t: -i * 0.07, blue: s.blue, at: w.placed + i }); });
    w.load = []; w.heat = 0; w.lock = 0.25; w.joy = 0.6; w.fed += n; G.sfx('toss');
    if (play) { G.add(pts, w.net, NY - 44); if (n > 1) G.callout(n + ' STARS!', n > 3 ? 'gold' : 'green'); if (G.got + n >= G.goal) endPay(G, w); G.gain(n); } else if (w.fed >= w.L.goal) w.demoOver = true; }
  function endPay(G, w) { if (G.hurtLv === 0) { G.add(100); G.float('NO ROOF LOST +100', 180, 272, 'gold'); } if (w.burns === 0) { G.add(100); G.float('NEVER BURNT +100', 180, 250, 'gold'); } }
  // the net burns through: the stars pop up out of it and come down again; the hole mends in time to catch them once more
  function burn(G, w) { for (const s of w.load) w.stars.push({ x: w.net + G.rnd(-18, 18), y: NY - 10, vx: G.rnd(-70, 70), vy: -G.rnd(150, 185), g: 300, blue: s.blue, tw: 0 }); w.load = []; w.heat = 0; w.hole = 0.7; w.burns += 1; G.shake(4, 0.3); G.sfx('burn'); puff(G, w, w.net, NY, '#ff8a4a', 16); if (G.mode === 'play') G.callout('BURNT THROUGH!', 'red'); }
  function stepBits(G, w, dt) { for (const p of w.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); for (const q of w.fires) q.life -= dt; w.fires = w.fires.filter((q) => q.life > 0);
    for (const q of w.fly) { const was = q.t; q.t += dt * 2; if (q.t >= 1 && was < 1) { w.placed = Math.max(w.placed, q.at + 1); G.sfx('place'); puff(G, w, q.x1, q.y1, '#fff2a8', 5); } } w.fly = w.fly.filter((q) => q.t < 1);
    w.lock = Math.max(0, w.lock - dt); w.hole = Math.max(0, w.hole - dt); w.grace = Math.max(0, w.grace - dt); w.joy = Math.max(0, w.joy - dt); }
  function update(G, w, dt) {
    const L = w.L, I = G.in; w.t += dt; w.startT += dt; if (!L) return; stepBits(G, w, dt); const play = G.mode === 'play';
    // the thumb: hold and drag to fly the net, let go to toss what it holds
    if (I.down) w.tx = clamp(I.x, 72, 288); if (I.released) toss(G, w);
    const dx = w.tx - w.net; w.net += clamp(dx, -SPEED * dt, SPEED * dt);
    // the sky: new stars, gusts of wind, a shower now and then
    w.spawnT -= dt; if (w.spawnT <= 0) { if (spawn(G, w)) { if (w.queue > 0) { w.queue -= 1; w.spawnT = 0.42; } else w.spawnT = G.rnd(L.gap[0], L.gap[1]); } else w.spawnT = 0.15; }
    if (L.shower) { w.showerT -= dt; if (w.showerT <= 0) { w.showerT = G.rnd(7, 9); w.queue = 3; w.spawnT = Math.min(w.spawnT, 0.3); } }
    if (L.wind) { if (w.gust) { w.gust.t -= dt; if (w.gust.t <= 0) w.gust = null; } else { w.gustT -= dt; if (w.gustT <= 0) { w.gust = { t: 1.2, ax: (G.rnd(0, 1) < 0.5 ? -1 : 1) * 70 }; w.gustT = G.rnd(4.5, 7); G.sfx('gust'); } } }
    // the net heats with what it holds
    const r = rate(w); if (r > 0) { w.heat += r * dt; w.sizz -= dt; if (w.heat > 0.7 && w.sizz <= 0) { w.sizz = 0.22; G.sfx('sizzle'); } if (w.heat >= 1) burn(G, w); } else w.heat = Math.max(0, w.heat - 0.6 * dt);
    for (const s of w.stars) { if (s.g) s.vy = Math.min(150, s.vy + s.g * dt); else if (w.gust) s.vx += w.gust.ax * dt; else s.vx *= 1 - 0.8 * dt; const y0 = s.y; s.x += s.vx * dt; s.y += s.vy * dt; s.tw += dt * 6; if (s.x < 42) { s.x = 42; s.vx = Math.abs(s.vx) * 0.5; } if (s.x > 318) { s.x = 318; s.vx = -Math.abs(s.vx) * 0.5; }
      if (s.vy > 0 && y0 < NY + 6 && s.y >= NY - 8 && Math.abs(s.x - w.net) <= NW && w.lock <= 0 && w.hole <= 0) { s.done = true; w.load.push({ blue: s.blue }); G.sfx('catch'); puff(G, w, s.x, NY - 4, s.blue ? '#a8e0ff' : '#fff2a8', 5); continue; }
      if (s.y >= ROOF) { s.done = true; w.fires.push({ x: s.x, life: 2.2 }); puff(G, w, s.x, ROOF, '#ff8a4a', 12); G.sfx('roof'); G.shake(3, 0.2); if (play && w.grace <= 0) { w.grace = 1.5; G.hurt('ROOF ON FIRE!'); } } }
    w.stars = w.stars.filter((s) => !s.done);
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; stepBits(G, w, dt); }

  // ---------- drawing ----------
  const HOUSES = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ x: i * 52 - 2, w: 48, top: 594 - (i * 7 % 3) * 9, peak: 30 + (i % 2) * 9, c: ['#5a3a4a', '#4a4468', '#6a4438', '#44506a', '#5a4458', '#6a4a3a', '#4a4a66'][i] }));
  // the night sky in clean bands, the moon, far hills, and the town along the bottom with its lit windows
  function paint(G, w, b, g, s) { if (!w.L) return;
    [[0, '#0e1440'], [110, '#141b50'], [250, '#1a2360'], [400, '#232d72'], [500, '#343a86']].forEach(([y, c], i, a) => g.rect(0, y, W, (i < 4 ? a[i + 1][0] : H) - y, c, 3, 0));
    for (let i = 0; i < 70; i++) { const x = Math.floor(HD.hash(i * 3.1, 7) * W), y = Math.floor(HD.hash(i * 5.7, 9) * 470); g.rect(x, y, 1, 1, '#c8d0ff', i % 3 ? 3 : 5, 0, 1); }
    g.ell(292, 96, 34, 34, '#f4ecc8', (px, py, nx, ny) => (nx * 0.6 + ny * 0.5 > 0.55 ? 3 : 5), 0, 1); [[282, 88, 6], [300, 106, 4], [296, 82, 3]].forEach(([x, y, r]) => g.ell(x, y, r, r, '#d8ceA0', 3, 0, 1));
    g.ell(70, 580, 150, 60, '#232a5a', 2, 0); g.ell(280, 590, 170, 64, '#202652', 2, 0);
    HOUSES.forEach((h, i) => { const id = 10 + i; g.rect(h.x, h.top, h.w, H - h.top, h.c, (px) => (px - h.x < 5 ? 4 : px - h.x > h.w - 6 ? 2 : 3), id); g.poly([[h.x - 4, h.top], [h.x + h.w / 2, h.top - h.peak], [h.x + h.w + 4, h.top]], '#3a2a3a', (i % 2 ? 3 : 2), id); g.rect(h.x + h.w - 16, h.top - h.peak + 4, 7, 16, '#3a2a3a', 2, id); b.outline(id);
      [[9, 12], [29, 12]].forEach(([dx, dy], j) => { if ((i + j) % 3 === 2) return; g.rect(h.x + dx, h.top + dy, 10, 12, '#ffd86a', (px, py) => (px === h.x + dx + 4 || py === h.top + dy + 5 ? 2 : 5), 0, 1); }); });
  }
  const HOUR = HD.hourKeys(0.2, 'night');
  function star(NB, x, y, r, blue, tw, lit) { const c = blue ? '#9adcff' : '#ffe46a', k = 1 + Math.sin(tw) * 0.18; NB.ell(x, y, r * 0.62, r * 0.62, c, 5, 0, 1); NB.rect(Math.round(x - r * k), Math.round(y - 1), Math.round(r * k * 2), 2, c, 5, 0, 1); NB.rect(Math.round(x - 1), Math.round(y - r * k), 2, Math.round(r * k * 2), c, 5, 0, 1); NB.ell(x, y, r * 0.3, r * 0.3, 'white', 5, 0, 1); }
  function owl(NB, G, x, y, t, sd, mood) { const id = G.id(), br = '#9a6a3e', flap = Math.sin(t * 16 + (sd > 0 ? 0 : 1.2)), wy = flap * 9;
    [-1, 1].forEach((q) => NB.poly([[x + q * 10, y - 6], [x + q * 30, y - 10 + wy], [x + q * 26, y + 4 + wy * 0.6], [x + q * 12, y + 8]], br, flap > 0 ? 2 : 3, id));      // the wings
    NB.ell(x, y, 17, 22, br, (px, py, nx, ny) => (nx * 0.4 - ny * 0.5 > 0.35 ? 4 : ny > 0.6 ? 2 : 3), id); NB.ell(x, y + 7, 11, 13, '#e8cfa0', (px, py) => ((Math.floor(py / 4) + Math.floor(px / 5)) % 2 ? 4 : 5), id);
    [-1, 1].forEach((q) => NB.poly([[x + q * 6, y - 18], [x + q * 15, y - 30], [x + q * 15, y - 14]], br, 2, id)); NB.outline(id);
    [-1, 1].forEach((q) => NB.ell(x + q * 7, y - 8, 7.5, 7.5, '#f4e8d0', 5, id));
    if (mood === 'joy' || mood === 'dizzy') B.eyes(NB, x, y - 8, 4.6, 14, mood, { skin: '#f4e8d0', skinSh: 5, id });
    else [-1, 1].forEach((q) => { const ex = x + q * 7 - sd * 1.4, ey = y - 8 + (mood === 'sad' ? 1.5 : 0.5), r = mood === 'fear' ? 1.8 : mood === 'worry' ? 2.6 : 3.4; NB.ell(ex, ey, r + 1.6, r + 1.6, '#e8a020', 4, 0); NB.ell(ex, ey, r, r, 'ink', 1, 0); NB.rect(Math.round(ex - 1), Math.round(ey - 2), 1, 1, 'white', 5, 0); if (mood === 'sad' || mood === 'worry') NB.line(x + q * 2, y - 16 + (mood === 'sad' ? 0 : -1), x + q * 12, y - 13, '#5a3a20', 2, 1, 0); }); NB.poly([[x - 3, y - 3], [x + 3, y - 3], [x, y + 3]], '#f0a030', 4, id);
    NB.line(x - sd * 6, y + 20, x - sd * 12, y + 28, '#f0a030', 3, 2, 0); }
  function draw(G, w, g, NB) { const L = w.L; if (!L) return; const t = w.t, end = G.mode !== 'play' && G.mode !== 'title' && G.mode !== 'clear', lost = end && !G.won; G.mood.night = 0;      // the sky is painted as night; no light pools, so nothing draws a disc around a star
    // the constellation: its places, the stars already back, and the lines between neighbours that are both back
    const P = w.pts, n = G.mode === 'clear' || (end && G.won) ? P.length : w.placed;
    for (let i = 0; i < P.length; i++) { if (i < n && (i + 1) % P.length < n && (i + 1 < P.length || n === P.length)) { const q = P[(i + 1) % P.length]; NB.line(P[i][0], P[i][1], q[0], q[1], '#8aa0ff', 4, 1, 0, 1); } }
    P.forEach((p, i) => { if (i < n) star(NB, p[0], p[1], 5, false, t * 2 + i, false); else { NB.rect(Math.round(p[0] - 1), Math.round(p[1]), 3, 1, '#6a78c0', 4, 0, 1); NB.rect(Math.round(p[0]), Math.round(p[1] - 1), 1, 3, '#6a78c0', 4, 0, 1); } });
    for (const q of w.fly) if (q.t > 0) { const x = q.x0 + (q.x1 - q.x0) * q.t, y = q.y0 + (q.y1 - q.y0) * q.t; NB.line(q.x0 + (q.x1 - q.x0) * Math.max(0, q.t - 0.25), q.y0 + (q.y1 - q.y0) * Math.max(0, q.t - 0.25), x, y, q.blue ? '#9adcff' : '#ffe46a', 5, 2, 0, 1); star(NB, x, y, 6, q.blue, t * 9, false); }
    // falling stars with their tails
    for (const s of w.stars) { if (!s.g) for (let j = 1; j < 4; j++) NB.rect(Math.round(s.x - s.vx * j * 0.03 - 1), Math.round(s.y - j * (s.blue ? 11 : 8)), 2, 4, s.blue ? '#9adcff' : '#ffe46a', 5 - j, 0, 1); star(NB, s.x, s.y, s.blue ? 6 : 7, s.blue, s.tw, true); }
    if (L.cloud) { const cx = (t * 14) % 560 - 100, id = G.id(); [[0, 0, 62, 24], [-44, 8, 40, 18], [46, 10, 44, 18], [10, -14, 38, 20]].forEach(([dx, dy, rx, ry]) => NB.ell(cx + dx, 300 + dy, rx, ry, '#8a90c0', (px, py, nx, ny) => (ny < -0.3 ? 5 : ny > 0.5 ? 3 : 4), id, 1)); NB.outline(id); }      // a cloud that hides what falls behind it
    if (w.gust) for (let j = 0; j < 9; j++) { const y = 80 + j * 46, x = ((t * 420 * Math.sign(w.gust.ax) + j * 97) % 420 + 420) % 420 - 30; NB.rect(Math.round(x), y, 26, 1, 'white', 5, 0, 1); }
    // fires on the roofs
    const fires = lost ? HOUSES.map((h) => ({ x: h.x + h.w / 2, life: 2 })) : w.fires; for (const q of fires) { const k = Math.min(1, q.life), f = Math.sin(t * 20 + q.x); NB.ell(q.x, ROOF - 6 - k * 4, 9 * k, (12 + f * 3) * k, '#ff6a2a', 4, 0, 1); NB.ell(q.x, ROOF - 4 - k * 2, 5 * k, (7 + f * 2) * k, '#ffd84a', 5, 0, 1); }
    // the net between the two owls: it sags with what it holds and glows with its heat
    const x = w.net, hot = w.heat, nc = hot > 0.85 ? (Math.floor(t * 14) % 2 ? '#ffffff' : '#ff4a2a') : hot > 0.6 ? '#ff7a3a' : hot > 0.3 ? '#ffc04a' : '#e8ecff', sag = 5 + w.load.length * 2.5, hole = w.hole > 0;
    for (let i = -6; i <= 6; i++) { const u = i / 6, y = NY - 4 + (1 - u * u) * sag; if (hole && Math.abs(i) < 3) continue; if (i < 6) { const u2 = (i + 1) / 6; if (!(hole && Math.abs(i + 1) < 3)) NB.line(x + u * NW, y, x + u2 * NW, NY - 4 + (1 - u2 * u2) * sag, nc, 5, 2, 0, 1); } NB.line(x + u * NW, NY - 5, x + u * NW, y, nc, 4, 1, 0, 1); }
    NB.line(x - NW, NY - 5, x + NW, NY - 5, nc, 5, 1, 0, 1);
    w.load.forEach((s, i) => star(NB, x + (i - (w.load.length - 1) / 2) * 10, NY - 2 + sag * 0.5, 5, s.blue, t * 8 + i, false));
    if (w.load.length) { NB.rect(Math.round(x - 22), NY - 44, 44, 6, '#141838', 1, 0, 1); NB.rect(Math.round(x - 20), NY - 42, Math.round(40 * clamp(hot, 0, 1)), 2, hot > 0.7 ? (Math.floor(t * 10) % 2 ? '#ffffff' : '#ff4a2a') : '#ffc04a', 5, 0, 1); }      // how hot the net is
    const mood = hole ? 'dizzy' : lost ? 'sad' : w.joy > 0 || (end && G.won) ? 'joy' : hot > 0.7 ? 'fear' : hot > 0.4 ? 'worry' : 'happy'; owl(NB, G, x - NW - 16, NY - 18 + Math.sin(t * 5) * 2, t, -1, mood); owl(NB, G, x + NW + 16, NY - 18 + Math.cos(t * 5) * 2, t, 1, mood);
    for (const q of w.parts) NB.rect(Math.round(q.x), Math.round(q.y), 2, 2, q.c, 5, 0, 1);
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: the name over the game playing itself, five nights to pick ----------
  const CARDS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 350]);
  function title(G, w, NB) { NB.rect(30, 236, 300, 58, '#10143a', (px, py) => (py < 239 || py > 290 ? 3 : 1), 0, 1); HD.big(NB, 'STAR NET', 180, 246, 38, '#ffe46a');
    const sv = G.save; CARDS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i; NB.rect(x - 24, y - 30, 48, 58, open ? '#f4ecdc' : '#8a84a0', (px, py) => (py < y - 24 ? 5 : px > x + 16 ? 3 : 4), id, 1); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 18, 3, open ? '#2a2a5a' : '#5a5470', 1); if (open) star(NB, x, y + 5, 5, i % 2 === 1, 0, false); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 17, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, 1); }); }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CARDS[i]; if (Math.abs(x - cx) < 28 && Math.abs(y - cy) < 32) return i + 1; } return 0; }
  // ---------- the interface: houses for lives, the stars put back ----------
  function hud(G, w, ui) { ui.box(0, 0, W, 22, 'rgba(12, 14, 40, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 8 + i * 17; ui.px(x, 10, 12, 8, on ? '#c88a5a' : '#3a3048'); ui.px(x + 2, 7, 8, 3, on ? '#8a4a3a' : '#3a3048'); ui.px(x + 4, 5, 4, 2, on ? '#8a4a3a' : '#3a3048'); if (on) ui.px(x + 5, 13, 3, 3, '#ffd86a'); }
    ui.text(G.got + ' OF ' + G.goal + ' STARS BACK', 344, 8, '#ffe8c0', 'r');
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 330, 220, 36, 'rgba(12, 14, 40, 0.86)', '#ffe46a'); ui.text('NIGHT ' + G.level, 180, 337, '#ffd23a'); ui.text(w.L.name, 180, 351, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 12) { ui.box(34, 586, 292, 44, 'rgba(12, 14, 40, 0.78)'); ui.text('HOLD AND DRAG: FLY THE NET UNDER THE STARS', 180, 590, '#ffffff'); ui.text('LET GO: TOSS THEM BACK INTO THE SKY', 180, 603, '#ffe46a'); ui.text('MORE IN ONE TOSS PAYS MORE. DO NOT LET IT BURN', 180, 616, '#ffb08a'); }
    if (G.level === 2 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(60, 600, 240, 18, 'rgba(12, 14, 40, 0.78)'); ui.text('BLUE STARS FALL FASTER AND BURN HOTTER', 180, 605, '#9adcff'); }
    if (G.level === 3 && G.mode === 'play' && w.startT > 2.4 && w.startT < 8) { ui.box(60, 600, 240, 18, 'rgba(12, 14, 40, 0.78)'); ui.text('THE WIND BLOWS THE STARS SIDEWAYS', 180, 605, '#ffffff'); } }
  function clearPanel(G, w, ui) { ui.box(50, 300, 260, 104, 'rgba(12, 14, 40, 0.88)', '#ffe46a'); ui.text('NIGHT ' + G.level, 180, 312, '#ffd23a'); ui.big(w.L.sign + ' IS BACK', 180, 326, 14, '#fff4c8', '#ffb31a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 362, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 388, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 300, 300, 124, 'rgba(12, 14, 40, 0.9)', '#ffe46a');
    if (G.won) { ui.big('THE SKY', 180, 312, 22, '#fff4c8', '#ffb31a'); ui.big('IS WHOLE AGAIN', 180, 338, 20, '#fff4c8', '#ffb31a'); } else { ui.big('THE TOWN', 180, 312, 22, '#ffc0b4', '#ec5550'); ui.big('IS ON FIRE', 180, 338, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 374, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text(G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN', 180, 398, '#ffffff'); }

  // ---------- the test players ----------
  function observe(G, w) { if (!w.L) return {}; return { L: w.L, net: w.net, load: w.load.length, heat: w.heat, rate: rate(w), lock: w.lock, hole: w.hole, seed: S.seed || 1, stars: w.stars.filter((s) => s.y < NY - 8 || s.vy < 0).map((s) => { const e = eta(s); return { t: e.t, x: e.x, blue: s.blue }; }) }; }
  // a player: looks again every `delay` seconds, flies to the star that comes down first among those it can still reach, and tosses when the net
  // would burn before the next star is in, or when too little time would be left after it (a slower player leaves more room, so tosses smaller nets)
  function player(delay, err) { const me = { tx: 180, at: 0, up: 0, toss: false }; return (o, f) => { if (!o.L) return { down: false };
    if (me.up > 0) { me.up -= 1; return { down: false, x: me.tx, y: 520 }; }
    if (f >= me.at) { me.at = f + Math.max(1, Math.round(delay * 60)); const A = o.stars.filter((s) => s.t > 0.02).sort((a, b) => a.t - b.t); let x = o.net, t = Math.max(o.hole, 0), first = null;
      for (const s of A) if (Math.abs(s.x - x) / SPEED <= s.t - t + 0.03 && s.t > o.hole) { if (!first) first = s; x = s.x; t = s.t; }
      me.tx = first ? clamp(first.x + (err ? Math.sin(f * 0.37 + o.seed * 4.1) * err : 0), 72, 288) : o.net;
      const tb = o.rate > 0 ? (1 - o.heat) / o.rate : 99, after = first ? (1 - o.heat - o.rate * first.t) / (o.rate + (first.blue ? HB : HG)) : 99;
      const room = delay ? 0.5 + delay : 0.16; me.toss = o.load > 0 && (first ? (first.t + (delay ? 0.15 : 0.05) > tb - delay || after < room) && first.t > 0.3 : tb < (delay ? 1.2 + delay : 0.5)); }
    if (me.toss && o.load > 0 && o.lock <= 0) { me.toss = false; me.up = 2; return { down: false, x: me.tx, y: 520 }; }
    return { down: true, x: me.tx, y: 520 }; }; }
  const intended = player(0, 0);

  window.Stage.run({
    slug: 'star-net', quickRetry: true, freshRuns: true, title: 'Star Net', world: { W, H }, scales: [1], night: true, lives: 3, vig: false,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#ffe86a', text: '#ffd23a', panel: 'rgba(12, 14, 40, 0.86)' }, timeMsg: 'DAWN!',
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 34, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'drag', x: 130, y: 520, x2: 230, y2: 520 },
    observe, intended, policies: { person25: player(0.25, 8), person40: player(0.4, 12), person60: player(0.6, 16) },
  });
})();
