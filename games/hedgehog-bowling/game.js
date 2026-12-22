// Hedgehog Bowling (Invented Worlds, rank #10, built eighth, 13 Dec 2026).
// A gang of balloon monsters is floating the birthday cakes out of the window. Spike the hedgehog curls into a spiky ball: flick him
// (swipe, or tap where he should roll) and he rolls across the floor, bounces off the walls and the presents, and pops every balloon he
// touches while he rolls. Each pop slows a gang; pop them all and the cake drops back. A cake that reaches the window costs a life.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, X0 = 22, X1 = 338, Y0 = 108, Y1 = 552, PLATE = Y1 + 18, ESC = 134, WX = 180;
  const R = 12, BR = 11, FR = 260, PMIN = 220, PMAX = 580, READY = 60, POPV = 30, DT = 1 / 60, HOME = [180, 440], BJ = 110, BT = 1.3;
  const spring = (a) => (a <= 0 ? 0 : a >= BT ? BJ : BJ * (1 - (1 - a / BT) ** 3));      // a gang springs up off the table before it settles to its float

  // ---------- the five parties: gangs [comes out at, plate x, balloons, rise speed]; presents to bounce off; a fan by a wall ----------
  const LV = [
    { name: 'PARTY TIME', par: 30, gangs: [[0.5, 180, 3, 26], [6, 60, 3, 28], [6.5, 300, 3, 28], [13, 120, 3, 30], [13.5, 240, 3, 30]] },
    { name: 'MORE CAKE', par: 36, gangs: [[0.5, 120, 3, 30], [1, 240, 3, 30], [7, 60, 3, 32], [7.5, 180, 4, 32], [8, 300, 3, 32], [15, 120, 4, 34], [15.5, 240, 4, 34]] },
    { name: 'THE BIG CAKE', par: 42, boxes: [[60, 292, 38, 30], [262, 292, 38, 30]], gangs: [[0.5, 180, 8, 18], [5, 60, 3, 34], [5.5, 300, 3, 34], [12, 120, 4, 34], [12.5, 240, 4, 34], [19, 60, 3, 36], [19.5, 300, 3, 36]] },
    { name: 'THE FAN', par: 44, fan: 56, gangs: [[0.5, 120, 3, 34], [1, 240, 4, 34], [7, 60, 3, 36], [7.5, 180, 4, 36], [8, 300, 3, 36], [14, 120, 4, 38], [14.5, 240, 4, 38], [15, 180, 5, 32]] },
    { name: 'THE BIRTHDAY', par: 52, fan: -44, boxes: [[150, 262, 60, 26]], gangs: [[0.5, 60, 4, 36], [1, 300, 4, 36], [6, 180, 8, 22], [11, 120, 4, 38], [11.5, 240, 4, 38], [17, 60, 3, 40], [17.5, 180, 4, 40], [18, 300, 3, 40], [24, 120, 4, 42], [24.5, 240, 4, 42]] },
  ];
  const BCOL = ['#e8485a', '#4a96e8', '#f2c43a', '#56c45a', '#b85ae8', '#f0883a', '#3ac8c0'];
  const GUESTS = [{ x: 62, k: 'hog', c: '#8a6242' }, { x: 138, k: 'mouse', c: '#a8a0a8' }, { x: 222, k: 'rabbit', c: '#e8e0d8' }, { x: 298, k: 'badger', c: '#5a5660' }];

  // ---------- sounds ----------
  S.defineSfx('flick', [{ type: 'noise', at: 0, dur: 0.09, vol: 0.12, bp: 900, q: 1 }, { type: 'triangle', f0: 520, f1: 880, at: 0, dur: 0.09, vol: 0.05 }]);
  S.defineSfx('pop', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.3, bp: 2400, q: 0.7 }, { type: 'triangle', f0: 1300, f1: 420, at: 0, dur: 0.06, vol: 0.07 }]);
  S.defineSfx('bonk', [{ type: 'triangle', f0: 520, f1: 360, at: 0, dur: 0.07, vol: 0.1 }, { type: 'noise', at: 0, dur: 0.04, vol: 0.08, bp: 1300, q: 1 }]);
  S.defineSfx('saved', [{ type: 'triangle', f0: 784, f1: 784, at: 0, dur: 0.08, vol: 0.08 }, { type: 'triangle', f0: 988, f1: 988, at: 0.08, dur: 0.08, vol: 0.08 }, { type: 'triangle', f0: 1319, f1: 1319, at: 0.16, dur: 0.16, vol: 0.08 }]);
  S.defineSfx('strike', [{ type: 'square', f0: 523, f1: 523, at: 0, dur: 0.07, vol: 0.06 }, { type: 'square', f0: 659, f1: 659, at: 0.07, dur: 0.07, vol: 0.06 }, { type: 'square', f0: 784, f1: 784, at: 0.14, dur: 0.07, vol: 0.06 }, { type: 'square', f0: 1047, f1: 1047, at: 0.21, dur: 0.22, vol: 0.07 }]);
  S.defineSfx('gone', [{ type: 'square', f0: 620, f1: 420, at: 0, dur: 0.16, vol: 0.07 }, { type: 'square', f0: 420, f1: 230, at: 0.16, dur: 0.3, vol: 0.07 }]);
  S.defineSfx('giggle', [{ type: 'triangle', f0: 1500, f1: 1800, at: 0, dur: 0.05, vol: 0.05 }, { type: 'triangle', f0: 1650, f1: 1950, at: 0.08, dur: 0.05, vol: 0.05 }, { type: 'triangle', f0: 1800, f1: 2100, at: 0.16, dur: 0.06, vol: 0.05 }]);
  S.defineSfx('thud', [{ type: 'triangle', f0: 420, f1: 260, at: 0, dur: 0.09, vol: 0.11 }, { type: 'noise', at: 0, dur: 0.05, vol: 0.07, bp: 900, q: 1 }]);

  // ---------- the world: where a gang is, worked out from its own clock (the planner uses the same functions) ----------
  function gangX(L, q, t, y) { const age = Math.max(0, t - q.t0); let x = q.x0 + Math.sin(age * 0.9 + q.ph) * q.sway; if (L.fan) x += L.fan * (0.5 + 0.5 * Math.sin(t * 0.45)) * Math.min(1, age / 2);
    const f = clamp((ESC + 150 - y) / 150, 0, 1); x += (WX - x) * f * f * 0.7; return clamp(x, X0 + 26, X1 - 26); }
  function gangAt(L, q, t, rise) { const y = PLATE - (rise === undefined ? q.rise : rise); return { x: gangX(L, q, t, y), y }; }
  function balloonAt(p, b, j, t) { const a = b.a + t * 0.6; return [p.x + Math.cos(a) * b.r, p.y - 34 + Math.sin(a) * b.r * 0.6 + Math.sin(t * 2.1 + j) * 2]; }
  const live = (q) => q.balloons.reduce((n, b) => n + (b.popped ? 0 : 1), 0);
  // Spike rolls in three small steps a frame: friction, the walls, the presents
  function advance(h, dt, boxes) { let hits = 0; const s = dt / 3, d = FR * s;
    for (let k = 0; k < 3; k++) { const sp = Math.hypot(h.vx, h.vy); if (sp <= d) { h.vx = 0; h.vy = 0; break; } h.vx -= h.vx / sp * d; h.vy -= h.vy / sp * d; h.x += h.vx * s; h.y += h.vy * s;
      if (h.x < X0 + R) { h.x = X0 + R; h.vx = Math.abs(h.vx) * 0.85; hits++; } else if (h.x > X1 - R) { h.x = X1 - R; h.vx = -Math.abs(h.vx) * 0.85; hits++; }
      if (h.y < Y0 + R) { h.y = Y0 + R; h.vy = Math.abs(h.vy) * 0.85; hits++; } else if (h.y > Y1 - R) { h.y = Y1 - R; h.vy = -Math.abs(h.vy) * 0.85; hits++; }
      if (boxes) for (const bx of boxes) { const cx = clamp(h.x, bx[0], bx[0] + bx[2]), cy = clamp(h.y, bx[1], bx[1] + bx[3]), ex = h.x - cx, ey = h.y - cy, e = Math.hypot(ex, ey);
        if (e >= R) continue; let nx = 0, ny = -1; if (e > 0.001) { nx = ex / e; ny = ey / e; } h.x = cx + nx * R; h.y = cy + ny * R; const vn = h.vx * nx + h.vy * ny; if (vn < 0) { h.vx -= 1.85 * vn * nx; h.vy -= 1.85 * vn * ny; } hits++; } }
    return hits; }
  function flickOf(I, h) { if (I.swipe && I.swipe.len > 20) return { a: Math.atan2(I.swipe.dy, I.swipe.dx), p: clamp(I.swipe.len * 4.2, PMIN, PMAX) };
    const dx = I.x - h.x, dy = I.y - h.y, d = Math.hypot(dx, dy); if (d < 8) return null; return { a: Math.atan2(dy, dx), p: clamp(Math.sqrt(3 * FR * d), PMIN, PMAX) }; }

  function setup() { return { t: 0, lt: 0, startT: 0, L: null, hog: null, gangs: [], parts: [], drops: [], cheer: 0, sad: 0, queued: null, demoOver: false }; }
  function level(G, w, n) {
    const L = LV[n - 1]; w.L = L; G.goal = L.gangs.length; G.limit = 0; w.lt = 0; w.startT = 0; w.parts = []; w.drops = []; w.queued = null; w.cheer = 0; w.sad = 0;
    w.gangs = L.gangs.map(([t0, x0, nb, v], i) => ({ i, t0, x0, nb, v, ph: i * 1.7 + 0.4, sway: nb > 5 ? 14 : 26, rise: 0, base: 0, alive: false, done: false, saved: false, home: false, esc: -1, firstRoll: -1,
      balloons: Array.from({ length: nb }, (_, j) => ({ a: j / nb * TAU + i, r: nb > 5 ? 26 : nb > 3 ? 18 : 15, popped: false, c: BCOL[(i * 2 + j) % BCOL.length] })) }));
    w.hog = { x: HOME[0], y: HOME[1], vx: 0, vy: 0, spin: 0, face: -Math.PI / 2, roll: 0, combo: 0, saves: 0, bounces: 0, stopT: 9, dizzy: 0 }; G.repaint();
  }
  function go(G, w, f) { const h = w.hog; h.vx = Math.cos(f.a) * f.p; h.vy = Math.sin(f.a) * f.p; h.roll += 1; h.combo = 0; h.saves = 0; h.bounces = 0; h.stopT = 0; G.sfx('flick'); }
  function update(G, w, dt) {
    const L = w.L, I = G.in, h = w.hog, play = G.mode === 'play'; if (!L) return; w.t += dt; w.lt += dt; w.startT += dt; tick(G, w, dt);
    // the gangs come out from under the table one by one and float towards the window; fewer balloons, slower
    for (const q of w.gangs) { if (q.done) continue;
      if (!q.alive) { if (w.lt < q.t0) continue; q.alive = true; q.t0 = w.lt; G.sfx('giggle'); }
      q.base += q.v * (0.4 + 0.6 * live(q) / q.nb) * dt; q.rise = q.base + spring(w.lt - q.t0);
      if (PLATE - q.rise < ESC) { q.done = true; q.esc = 0; w.sad = 1.8; G.sfx('gone'); if (play) { G.hurt('CAKE GONE!'); G.goal -= 1; G.gain(0); } else if (w.gangs.every((g2) => g2.done)) w.demoOver = true; } }
    // the flick: when Spike is nearly still; a flick made while he still rolls waits a moment for him
    const sp0 = Math.hypot(h.vx, h.vy);
    if (I.released) { const f = flickOf(I, h); if (f) { if (sp0 < READY) go(G, w, f); else w.queued = { f, t: 0.35 }; } }
    if (w.queued) { w.queued.t -= dt; if (sp0 < READY) { go(G, w, w.queued.f); w.queued = null; } else if (w.queued.t <= 0) w.queued = null; }
    const was = Math.hypot(h.vx, h.vy), hits = advance(h, dt, L.boxes), sp = Math.hypot(h.vx, h.vy); h.spin += sp * dt / R;
    if (hits && was > 70) { h.bounces += 1; G.sfx('bonk', 0.9 + Math.min(1, was / PMAX) * 0.3); for (let j = 0; j < 5; j++) w.parts.push({ k: 'dust', x: h.x + G.rnd(-6, 6), y: h.y + G.rnd(-6, 6), vx: G.rnd(-30, 30), vy: G.rnd(-30, 30), life: G.rnd(0.25, 0.45) }); if (was > 300) G.shake(1.5, 0.12); }
    if (sp > 260 && w.t % 0.05 < dt) w.parts.push({ k: 'dust', x: h.x - h.vx / sp * 10 + G.rnd(-3, 3), y: h.y + 6 + G.rnd(-2, 2), vx: -h.vx * 0.05, vy: -h.vy * 0.05, life: 0.4 });
    if (was > 0 && sp === 0) { h.stopT = 0; h.dizzy = h.bounces >= 3 ? 0.9 : 0; }
    if (sp === 0) { h.stopT += dt; h.dizzy = Math.max(0, h.dizzy - dt); }
    // the pops: only while he rolls (a resting hedgehog lays his spines flat)
    if (sp > POPV) for (const q of w.gangs) { if (!q.alive || q.done) continue; const p = gangAt(L, q, w.lt);
      for (let j = 0; j < q.nb; j++) { const b = q.balloons[j]; if (b.popped) continue; const [bx, by] = balloonAt(p, b, j, w.lt); if ((bx - h.x) ** 2 + (by - h.y) ** 2 > (R + BR) ** 2) continue;
        b.popped = true; h.combo += 1; if (q.firstRoll < 0) q.firstRoll = h.roll; if (h.combo >= 2 && G.mode === 'play') G.float('x' + h.combo, h.x, h.y - 26, h.combo >= 4 ? 'gold' : 'cream'); G.sfx('pop', 1 + Math.min(h.combo - 1, 8) * 0.09); if (play) G.add(10 * h.combo);
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + G.rnd(0, 0.5), v = G.rnd(50, 120); w.parts.push({ k: 'bit', x: bx, y: by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.25, 0.5), c: b.c }); }
        w.parts.push({ k: 'ring', x: bx, y: by, life: 0.14 });
        if (q.balloons.every((bb) => bb.popped)) { if (save(G, w, q)) return; break; } } }
    // Spike turns to face the gang nearest the window while he waits
    if (sp === 0) { let tgt = null; for (const q of w.gangs) if (q.alive && !q.done && (!tgt || q.rise > tgt.rise)) tgt = q; if (tgt) { const p = gangAt(L, tgt, w.lt), a = clamp(Math.atan2(p.y - 34 - h.y, p.x - h.x), -Math.PI + 0.5, -0.5); h.face += clamp(a - h.face, -dt * 4, dt * 4); } }
  }
  function save(G, w, q) {
    const h = w.hog, p = gangAt(w.L, q, w.lt), strike = q.firstRoll === h.roll; q.done = true; q.saved = true; h.saves += 1; w.cheer = 1.5;
    w.drops.push({ q, x: p.x, y: p.y, t: 0, big: q.nb > 5 }); G.sfx(strike ? 'strike' : 'saved'); G.shake(strike ? 3 : 1.5, 0.2);
    if (strike) for (let k = 0; k < 30; k++) { const a = G.rnd(-Math.PI, 0), v = G.rnd(80, 220); w.parts.push({ k: 'bit', x: p.x, y: p.y - 10, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: G.rnd(0.6, 1.1), c: BCOL[k % BCOL.length] }); }
    if (G.mode === 'play') { G.add(strike ? 150 : 50, p.x, p.y - 30); const late = p.y < ESC + 45; if (G.got + 1 >= G.goal && G.hurtLv === 0) { G.add(200); G.float('EVERY CAKE SAVED! +200', p.x, p.y - 58, 'gold'); }      // a save at the last moment is called out but pays nothing extra: being slow must not pay; a level without a lost cake does
      G.callout(strike && h.saves > 1 ? 'DOUBLE STRIKE!' : strike ? 'STRIKE!' : h.saves > 1 ? 'DOUBLE!' : late ? 'JUST IN TIME!' : 'CAKE SAVED!', strike || late ? 'gold' : 'green'); G.gain(1); return G.mode !== 'play'; }
    if (w.gangs.every((g2) => g2.done)) w.demoOver = true; return false;
  }
  function tick(G, w, dt) {
    for (const p of w.parts) { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (p.k === 'bit') { p.vx *= 0.9; p.vy = p.vy * 0.9 + 60 * dt; } p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    for (const d of w.drops) { d.t += dt; if (d.t > 0.32 && !d.thud) { d.thud = true; G.sfx('thud'); } if (d.t >= 1.7) d.q.home = true; } w.drops = w.drops.filter((d) => d.t < 1.7);
    for (const q of w.gangs) if (q.esc >= 0) q.esc += dt; w.cheer = Math.max(0, w.cheer - dt); w.sad = Math.max(0, w.sad - dt);
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.L) return; w.t += dt; tick(G, w, dt); }

  // ---------- drawing ----------
  const WOOD = '#d6a46c', RUG = '#5a8ad0';
  function inBeam(px, py) { return py > Y0 && py < 430 && px > 150 - (py - Y0) * 0.42 && px < 212 - (py - Y0) * 0.08; }
  function paint(G, w, b, g) {
    const L = w.L; if (!L) return;
    // the far wall: striped paper, a round window on a blue sky, curtains, bunting, a skirting board
    g.rect(0, 0, W, Y0, '#f0d4c4', (px) => ((px + 3) % 16 < 6 ? 4 : 3), 0);
    g.ell(180, 64, 38, 40, '#f8f4ec', 4, 0); g.ell(180, 64, 32, 34, '#8ccaf4', (px, py) => (py < 50 ? 4 : py < 74 ? 3 : 2), 0, 1);
    g.ell(168, 70, 13, 6, 'white', 5, 0, 1); g.ell(180, 66, 10, 7, 'white', 5, 0, 1); g.ell(194, 72, 9, 5, 'white', 4, 0, 1); g.ell(200, 46, 7, 7, '#ffe27a', 5, 0, 1);
    g.rect(179, 30, 2, 68, '#f8f4ec', 4, 0); g.rect(148, 63, 64, 2, '#f8f4ec', 4, 0);
    [[128, 24], [208, 24]].forEach(([x, y]) => g.poly([[x, y], [x + 24, y], [x + (x < 180 ? 18 : 6), y + 82], [x + (x < 180 ? 4 : 20), y + 82]], '#e86a8a', (px) => (Math.floor(px / 4) % 2 ? 4 : 3), 0));
    for (let i = 0; i < 15; i++) { const x0 = X0 + i * 21, sag = Math.sin((i + 0.5) / 15 * Math.PI) * 10; g.poly([[x0 + 2, 34 + sag], [x0 + 18, 34 + sag], [x0 + 10, 48 + sag]], BCOL[i % BCOL.length], 4, 0); }
    g.rect(0, Y0 - 8, W, 8, '#9a6440', (px, py) => (py < Y0 - 6 ? 4 : 3), 0);
    // the floor: honey planks, the sun falling through the window, a round rug
    g.rect(X0, Y0, X1 - X0, Y1 - Y0, WOOD, (px, py) => { const y = py - Y0, row = Math.floor(y / 14), off = (row * 53) % 140, x = px - X0 + off, sun = inBeam(px, py) ? 1 : 0;
      if (y % 14 === 13 || x % 140 === 0) return 2 + sun; return (HD.hash(Math.floor(x / 140) * 31 + row, 3) > 0.6 ? 4 : 3) + sun; }, 0);
    g.ell(180, 392, 118, 74, '#e8c46a', (px, py) => 3 + (inBeam(px, py) ? 1 : 0), 0); g.ell(180, 392, 110, 68, RUG, (px, py, nx, ny) => { const r = Math.hypot(nx, ny), sun = inBeam(px, py) ? 1 : 0; return (r > 0.7 && r < 0.8 ? 4 : r < 0.3 ? 4 : 3) + sun - (r > 0.92 ? 1 : 0); }, 0);
    // the side walls
    g.rect(0, Y0, X0, H - Y0, '#9a6440', (px) => (px > X0 - 4 ? 4 : 2), 0); g.rect(X1, Y0, W - X1, H - Y0, '#9a6440', (px) => (px < X1 + 4 ? 4 : 2), 0);
    // presents to bounce off
    if (L.boxes) L.boxes.forEach((bx, i) => { const [x, y, ww, hh] = bx, c = ['#4ab4a0', '#e8586a', '#7a6ae0'][i % 3], id = 230 + i; g.rect(x, y + 4, ww, hh - 4, c, (px, py) => (py > y + hh - 9 ? 2 : 3), id); g.rect(x, y, ww, hh - 9, c, (px) => (px < x + 6 ? 5 : 4), id);
      g.rect(x + ww / 2 - 3, y, 6, hh, '#ffe27a', (px, py) => (py > y + hh - 9 ? 3 : 4), id); g.rect(x, y + (hh - 9) / 2 - 3, ww, 6, '#ffe27a', 4, id); g.ell(x + ww / 2 - 6, y + 2, 6, 4, '#ffe27a', 5, id); g.ell(x + ww / 2 + 6, y + 2, 6, 4, '#ffe27a', 4, id); b.outline(id); });
    // the party table along the bottom: a white cloth with a pink edge, a plate for every cake
    g.rect(X0 - 8, Y1, X1 - X0 + 16, 38, '#f4ece2', (px, py) => (py < Y1 + 3 ? 5 : 4), 0); g.rect(X0 - 8, Y1 + 36, X1 - X0 + 16, 10, '#f080a0', (px) => (px % 12 < 6 ? 4 : 3), 0);
    for (let x = X0 - 8; x < X1 + 8; x += 12) g.ell(x + 6, Y1 + 46, 6, 4, '#f080a0', 3, 0);
    const big = {}; L.gangs.forEach((gg) => { big[gg[1]] = big[gg[1]] || gg[2] > 5; }); Object.keys(big).forEach((k) => { const x = +k; g.ell(x, PLATE + 3, big[k] ? 22 : 16, 6, 'white', 4, 0); g.ell(x, PLATE + 3, big[k] ? 17 : 12, 4, '#d8d4dc', 4, 0); });
    g.rect(0, Y1 + 50, W, H - Y1 - 50, '#a8704a', (px, py) => (py < Y1 + 53 ? 2 : 3), 0);
  }
  function cake(b, x, y, s, id) {
    const w2 = Math.round(12 * s), top = Math.round(y - 7 * s), bot = Math.round(y + 4 * s), xi = Math.round(x);
    b.ell(xi, bot, w2, 3.4 * s, '#f6dcb8', 2, id); b.rect(xi - w2, top, w2 * 2, bot - top, '#f6dcb8', (px) => (px < xi - w2 * 0.4 ? 4 : px > xi + w2 * 0.5 ? 2 : 3), id);
    if (s > 1.2) b.rect(xi - w2, Math.round(y - 1 * s), w2 * 2, 2, '#f8a0bc', 3, id);
    for (let k = -2; k <= 2; k++) b.ell(xi + k * w2 * 0.42, top + 2.5 * s, 2 * s, 2.8 * s, '#f8a0bc', 4, id);
    b.ell(xi, top, w2, 4 * s, '#f8a0bc', (px, py, nx, ny) => (nx < -0.2 && ny < 0 ? 5 : 4), id);
    b.rect(xi - 1, Math.round(top - 9 * s), 2, Math.round(8 * s), '#8ac8f0', (px) => (px < xi ? 5 : 3), id); b.outline(id);
    b.ell(xi, top - 10 * s - 1, 1.6, 2.6, '#ffc84a', 5, 0, 1);
  }
  function balloon(b, x, y, c, id, expr, mouthK, look) {
    b.ell(x, y, BR, BR * 1.14, c, (px, py, nx, ny) => (nx + ny > 0.75 ? 2 : 3), id); b.poly([[x - 2.5, y + BR * 1.08], [x + 2.5, y + BR * 1.08], [x, y + BR * 1.1 + 3]], c, 2, id);
    b.ell(x - 5, y - 6, 2.2, 3, 'white', 5, id); b.outline(id);
    B.eyes(b, x, y - 1, 2.1, 7, expr, { iris: '#1a1020', look, skin: c, skinSh: 3, id }); B.mouth(b, x, y + 5, 7, mouthK, { id });
  }
  function ball(b, x, y, spin, id) {
    for (let j = 0; j < 16; j++) { const a = j / 16 * TAU + spin; b.poly([[x + Math.cos(a - 0.2) * R * 0.8, y + Math.sin(a - 0.2) * R * 0.8], [x + Math.cos(a) * (R + 5), y + Math.sin(a) * (R + 5)], [x + Math.cos(a + 0.2) * R * 0.8, y + Math.sin(a + 0.2) * R * 0.8]], '#6a4a32', Math.sin(a) < -0.2 ? 3 : 2, id); }
    b.ell(x, y, R, R, '#8a6242', (px, py, nx, ny) => (nx < -0.25 && ny < -0.25 ? 4 : nx + ny > 0.8 ? 2 : 3), id);
    for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + spin; b.line(x + Math.cos(a) * 3, y + Math.sin(a) * 3, x + Math.cos(a) * 9, y + Math.sin(a) * 9, '#4a3020', 2, 1, id); }
    b.outline(id);
  }
  function hog(b, x, y, f, id, expr) {
    const fx = Math.cos(f), fy = Math.sin(f);
    for (let j = 0; j < 13; j++) { const a = f + Math.PI + (j / 12 - 0.5) * 3.7; b.poly([[x + Math.cos(a - 0.24) * 9, y + Math.sin(a - 0.24) * 8], [x + Math.cos(a) * 19, y + Math.sin(a) * 16], [x + Math.cos(a + 0.24) * 9, y + Math.sin(a + 0.24) * 8]], '#6a4a32', Math.sin(a) < 0 ? 3 : 2, id); }
    b.ell(x, y, 13, 11, '#8a6242', (px, py, nx, ny) => (ny < -0.35 ? 4 : ny > 0.5 ? 2 : 3), id);
    const hx = x + fx * 8, hy = y + fy * 6; b.ell(hx, hy, 9, 7.5, '#ecd2a8', (px, py, nx, ny) => (ny < -0.25 ? 5 : 4), id); b.ell(x + fx * 16, y + fy * 13, 2.4, 2.1, '#2a1a1a', 1, id); b.outline(id);
    B.eyes(b, hx + fx, hy - 1, 2.3, 7, expr, { iris: '#1a1010', look: [fx * 0.6, fy * 0.6], skin: '#ecd2a8', skinSh: 4, id });
  }
  function guest(b, gst, i, t, w) {
    const id = 220 + i, cheer = w.cheer > 0, sad = w.sad > 0 && !cheer, jump = cheer ? Math.abs(Math.sin(t * 10 + i * 1.3)) * 7 : 0, dr = sad ? 3 : 0, x = gst.x, y = 622 - jump, c = gst.c;
    const sh = (px, py, nx, ny) => (nx < -0.35 && ny < 0.2 ? 4 : nx > 0.45 ? 2 : 3);
    if (cheer) [-1, 1].forEach((s) => b.ell(x + s * 16, y - 26 - jump * 0.5, 4, 6, c, 3, id));
    b.ell(x, y + 8, 17, 14, c, sh, id); const hy = y - 13 + dr;
    if (gst.k === 'rabbit') [-1, 1].forEach((s) => b.ell(x + s * 6 + s * dr, hy - 16 + dr * 2, 3.6, 10 - dr, c, sh, id));
    if (gst.k === 'mouse') [-1, 1].forEach((s) => b.ell(x + s * 11, hy - 8 + dr, 7, 7, c, sh, id));
    b.ell(x, hy, 12, 11, c, sh, id);
    if (gst.k === 'hog') for (let j = 0; j < 9; j++) { const a = Math.PI * (1.05 + j / 8 * 0.9); b.poly([[x + Math.cos(a - 0.3) * 10, hy + 6 + Math.sin(a - 0.3) * 12], [x + Math.cos(a) * 18, hy + 6 + Math.sin(a) * 22], [x + Math.cos(a + 0.3) * 10, hy + 6 + Math.sin(a + 0.3) * 12]], '#6a4a32', 3, id); }
    if (gst.k === 'badger') { b.rect(x - 2, hy - 11, 4, 12, 'white', 4, id); [-1, 1].forEach((s) => b.ell(x + s * 9, hy - 8, 3, 3, c, 2, id)); }
    if (gst.k === 'mouse') b.line(x + 14, y + 16, x + 24, y + 10 - Math.sin(t * 3) * 4, '#c8a0a8', 3, 1, id);
    b.outline(id);
  }
  function draw(G, w, g, NB) {
    const L = w.L, h = w.hog; if (!L) return; const t = w.t, lt = w.lt, sp = Math.hypot(h.vx, h.vy);
    // cakes still on the table, and those carried home
    const stack = {}; for (const q of w.gangs) if (!q.alive || q.home) { const n = stack[q.x0] = (stack[q.x0] || 0) + 1; cake(NB, q.x0, PLATE - (n - 1) * 6, q.nb > 5 ? 1.5 : 1, G.id()); }
    // shadows on the floor under the gangs, Spike's shadow
    for (const q of w.gangs) { if (!q.alive || q.done) continue; const p = gangAt(L, q, lt); NB.ell(p.x, p.y + 16, q.nb > 5 ? 26 : 16, 5, WOOD, 2, 0); }
    NB.ell(h.x + 2, h.y + R - 1, R, 4, WOOD, 2, 0);
    // saved cakes: dropped to the floor, then carried back to their plates
    for (const d of w.drops) { const big = d.big ? 1.5 : 1; let x = d.x, y = d.y, s = big; if (d.t < 0.32) { const k = d.t / 0.32; y = d.y - 14 * (1 - k * k); } else if (d.t < 0.42) s = big * (1.15 - (d.t - 0.32)); else if (d.t > 0.9) { const k = clamp((d.t - 0.9) / 0.8, 0, 1), e = k * k * (3 - 2 * k); x = d.x + (d.q.x0 - d.x) * e; y = d.y + (PLATE - d.y) * e; }
      cake(NB, x, y, s, G.id()); if (d.t > 0.32 && d.t < 0.9) for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + t * 3; NB.ell(x + Math.cos(a) * 20, y - 8 + Math.sin(a) * 10, 1.5, 1.5, '#fff4a8', 5, 0, 1); } }
    // Spike: a spiky ball while he rolls; a hedgehog when he stops
    { const id = G.id(); if (sp > 0 || h.stopT < 0.15) ball(NB, h.x, h.y, h.spin, id); else hog(NB, h.x, h.y, h.face, id, h.dizzy > 0 ? 'dizzy' : (w.sad > 0 ? 'sad' : w.cheer > 0 ? 'joy' : 'focus')); }
    if (G.mode === 'play' && sp < READY && h.stopT > 1.4 && w.startT > 1 && Math.floor(t * 2) % 2) NB.ell(h.x, h.y, R + 10, R + 9, 'white', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.86 ? 5 : -9), 0, 1);
    // the aim, while the finger is down
    const I = G.in; if (G.mode === 'play' && I && I.down) { const moved = Math.hypot(I.x - I.sx, I.y - I.sy), f = moved > 20 ? { a: Math.atan2(I.y - I.sy, I.x - I.sx), p: clamp(moved * 4.2, PMIN, PMAX) } : (() => { const dx = I.x - h.x, dy = I.y - h.y, d = Math.hypot(dx, dy); return d < 8 ? null : { a: Math.atan2(dy, dx), p: clamp(Math.sqrt(3 * FR * d), PMIN, PMAX) }; })();
      if (f) { const n = Math.round(3 + (f.p - PMIN) / (PMAX - PMIN) * 6); for (let k = 1; k <= n; k++) NB.ell(h.x + Math.cos(f.a) * (R + 6 + k * 9), h.y + Math.sin(f.a) * (R + 6 + k * 9), k === n ? 3 : 2, k === n ? 3 : 2, 'white', 5, 0, 1); } }
    // the gangs: strings, the cake they carry, their balloons
    for (const q of w.gangs) { if (!q.alive || (q.done && (q.saved || q.esc > 1.3))) continue; let p = gangAt(L, q, lt), shrink = 1;
      if (q.esc >= 0) { const k = clamp(q.esc / 1.3, 0, 1); p = { x: p.x + (WX - p.x) * k, y: ESC - k * 70 }; shrink = 1 - k * 0.5; }
      const near = !q.done && Math.hypot(p.x - h.x, p.y - 34 - h.y) < 90 && sp > POPV, top = p.y < ESC + 90, expr = near ? 'fear' : top || q.esc >= 0 ? 'joy' : 'angry', mk = near ? 'o' : top ? 'grin' : 'teeth';
      const bs = q.balloons.map((b, j) => { const [x, y] = balloonAt(p, b, j, lt); return { b, x: p.x + (x - p.x) * shrink, y: p.y + (y - p.y) * shrink }; });
      for (const o of bs) if (!o.b.popped) NB.line(o.x, o.y + BR, p.x, p.y - 8 * shrink, '#f4f0e8', 4, 1, 0);
      cake(NB, p.x, p.y, (q.nb > 5 ? 1.5 : 1) * shrink, G.id());
      for (const o of bs) if (!o.b.popped) balloon(NB, Math.round(o.x), Math.round(o.y), o.b.c, G.id(), expr, mk, [(h.x - o.x) / 160, (h.y - o.y) / 160]); }
    // bits of balloon, rings and dust
    for (const p of w.parts) { if (p.k === 'bit') NB.rect(Math.round(p.x), Math.round(p.y), 2, 2, p.c, 3, 0); else if (p.k === 'ring') NB.ell(p.x, p.y, 15 - p.life * 40, 15 - p.life * 40, 'white', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.75 ? 5 : -9), 0, 1); else NB.ell(p.x, p.y, 3 + (0.45 - p.life) * 8, 2 + (0.45 - p.life) * 5, '#f4e8d0', 4, 0); }
    // the fan by the wall, and the wind it makes
    if (L.fan) { const side = L.fan > 0 ? -1 : 1, fx = side < 0 ? 10 : W - 10, fy = 330, s = 0.5 + 0.5 * Math.sin(lt * 0.45), id = G.id();
      NB.rect(fx - 8, fy - 2, 16, 26, '#c8ccd8', 3, id); NB.ell(fx, fy - 6, 13, 13, '#9aa2b8', 3, id); for (let k = 0; k < 3; k++) { const a = lt * 18 + k / 3 * TAU; NB.ell(fx + Math.cos(a) * 6, fy - 6 + Math.sin(a) * 6, 4, 4, '#e8ecf4', 4, id); } NB.ell(fx, fy - 6, 2.5, 2.5, '#5a6278', 2, id); NB.outline(id);
      for (let k = 0; k < Math.round(3 + s * 6); k++) { const yy = 150 + ((k * 61) % 360), xx = side < 0 ? X0 + ((lt * 160 + k * 97) % 300) : X1 - ((lt * 160 + k * 97) % 300); NB.rect(Math.round(xx), Math.round(yy), 10, 1, 'white', 5, 0, 1); } }
    if (w.sad > 0.9 && Math.floor(t * 8) % 2) NB.ell(180, 64, 41, 43, '#ec3a3a', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.86 ? 4 : -9), 0, 1);
    // the guests, seen from behind as they watch
    GUESTS.forEach((gst, i) => guest(NB, gst, i, t, w));
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: five party hats to choose a party ----------
  const HATS = [0, 1, 2, 3, 4].map((i) => [48 + i * 66, 440]);
  function title(G, w, NB) {
    NB.rect(28, 196, 304, 108, '#7a3a2a', (px, py) => (py < 200 ? 4 : 2), 0); NB.rect(28, 300, 304, 4, '#5a2a1a', 2, 0);
    HD.big(NB, 'HEDGEHOG', 180, 206, 40, '#f2c43a'); HD.big(NB, 'BOWLING', 180, 252, 44, '#f080a0');
    const sv = G.save; HATS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, c = open ? BCOL[i] : '#a8a0b0'; NB.poly([[x - 22, y + 20], [x, y - 28], [x + 22, y + 20]], c, (px) => (Math.floor((px - x + 30) / 7) % 2 ? 4 : 3), id); NB.ell(x, y - 28, 5, 5, 'white', 5, id); NB.ell(x, y + 20, 22, 5, c, 2, id); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 6, 3, open ? '#ffffff' : '#7a7488', 5); const st = sv.lv[i] ? sv.lv[i].stars : 0; for (let q = 0; q < 3; q++) NB.rect(x - 12 + q * 9, y + 30, 6, 6, q < st ? '#ffd24a' : '#5a5470', 4, 0, q < st ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = HATS[i]; if (Math.abs(x - cx) < 30 && Math.abs(y - cy) < 36) return i + 1; } return 0; }
  // ---------- the interface ----------
  function hud(G, w, ui) {
    ui.box(0, 0, W, 20, 'rgba(70, 34, 24, 0.72)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 12 + i * 17; ui.px(x - 6, 9, 13, 7, on ? '#f6dcb8' : '#3a2a30'); ui.px(x - 6, 6, 13, 3, on ? '#f8a0bc' : '#3a2a30'); ui.px(x, 2, 1, 4, on ? '#8ac8f0' : '#3a2a30'); }
    ui.text(String(G.score), 64, 7, '#ffd23a', 'l');
    const n = w.gangs.length; for (let i = 0; i < n; i++) { const q = w.gangs[i], x = 348 - (n - i) * 15, c = q.saved ? '#7cf08a' : q.done ? '#ff6a5a' : q.alive ? BCOL[(i * 2) % BCOL.length] : '#6a5a5a'; ui.px(x, 4, 9, 9, c); ui.px(x + 4, 13, 1, 4, c); }
    if (w.startT < 2.4 && G.mode === 'play') { ui.box(70, 300, 220, 36, 'rgba(70, 34, 24, 0.88)', '#f2c43a'); ui.text('PARTY ' + G.level, 180, 307, '#ffd23a'); ui.text(w.L.name, 180, 321, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.4 && w.startT < 10) { ui.box(36, 340, 288, 30, 'rgba(70, 34, 24, 0.75)'); ui.text('SWIPE TO BOWL SPIKE AT THE BALLOONS', 180, 344, '#ffffff'); ui.text('POP THEM BEFORE THE CAKE FLIES OUT', 180, 357, '#ffd23a'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 104, 'rgba(70, 34, 24, 0.9)', '#f2c43a'); ui.text('PARTY ' + G.level + ' SAVED', 180, 242, '#ffd23a'); ui.big(w.L.name, 180, 256, 18, '#fff4f8', '#e8485a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 230, 300, 124, 'rgba(70, 34, 24, 0.92)', '#f2c43a');
    if (G.won) { ui.big('HAPPY', 180, 242, 22, '#fff4f8', '#e8485a'); ui.big('BIRTHDAY!', 180, 268, 22, '#fff4a8', '#ffb31a'); } else { ui.big('NO CAKE', 180, 242, 22, '#ffc0b4', '#ec5550'); ui.big('THIS YEAR', 180, 268, 22, '#ffc0b4', '#ec5550'); }
    ui.text('SCORE ' + G.score + '   STARS ' + tot + ' OF 15', 180, 304, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 328, '#ffffff'); }

  // ---------- the planner: from where Spike sits, every direction at four strengths, his roll against the gangs as they will be ----------
  const NF = 150;
  function futures(o, t0) {
    const list = [];
    for (const q of o.gangs) { if (!q.alive || q.done) continue; const rate = q.v * (0.4 + 0.6 * q.left / q.nb), urg = clamp(q.rise / (PLATE - ESC), 0, 1);
      for (let j = 0; j < q.nb; j++) { if (q.popped[j]) continue; const xs = new Float32Array(NF), ys = new Float32Array(NF), b = q.balloons[j];
        for (let f = 0; f < NF; f++) { const t = t0 + f * DT, p = gangAt(o.L, q, t, q.base + rate * (t - o.t) + spring(t - q.t0)), [x, y] = balloonAt(p, b, j, t); xs[f] = x; ys[f] = y; }
        list.push({ g: q.i, xs, ys, val: 1 + 3 * urg * urg }); } }
    return list; }
  const HIT = (R + BR - 2) ** 2;
  // maxB: how many bounces before the first pop the player can see coming (the planner sees them all; a person sees one)
  function rollout(o, fut, a, p, maxB) {
    const h = { x: o.hx, y: o.hy, vx: Math.cos(a) * p, vy: Math.sin(a) * p }, hit = new Uint8Array(fut.length); let score = 0, pops = 0, bn = 0;
    for (let f = 0; f < NF; f++) { bn += advance(h, DT, o.L.boxes); if (h.vx * h.vx + h.vy * h.vy < POPV * POPV) break; if (!pops && bn > maxB) break;
      for (let k = 0; k < fut.length; k++) { if (hit[k]) continue; const e = fut[k], dx = e.xs[f] - h.x, dy = e.ys[f] - h.y; if (dx * dx + dy * dy < HIT) { hit[k] = 1; score += e.val; pops++; } } }
    if (pops) for (const q of o.gangs) { if (!q.alive || q.done) continue; let all = true; for (let k = 0; k < fut.length; k++) if (fut[k].g === q.i && !hit[k]) { all = false; break; } if (all) score += 2; }
    return { score, pops, x: h.x, y: h.y }; }
  function choose(o, t0, maxB) { const fut = futures(o, t0); if (!fut.length) return null; let best = null;
    for (let a = 0; a < TAU; a += 0.03) for (const p of [PMIN, 330, 450, PMAX]) { const r = rollout(o, fut, a, p, maxB === undefined ? 99 : maxB); if (!r.pops) continue; const v = r.score - Math.abs(r.y - HOME[1]) * 0.004 - Math.abs(r.x - HOME[0]) * 0.002; if (!best || v > best.v) best = { a, p, v }; }
    return best; }
  function observe(G, w) { if (!w.L) return {}; const h = w.hog; return { L: w.L, t: w.lt, hx: h.x, hy: h.y, ready: Math.hypot(h.vx, h.vy) < READY, seed: S.seed || 1,
    gangs: w.gangs.map((q) => ({ i: q.i, x0: q.x0, ph: q.ph, sway: q.sway, t0: q.t0, nb: q.nb, v: q.v, rise: q.rise, base: q.base, alive: q.alive, done: q.done, balloons: q.balloons, popped: q.balloons.map((b) => b.popped), left: live(q) })) }; }
  const tapFor = (o, a, p) => { const d = p * p / (3 * FR); return { x: o.hx + Math.cos(a) * d, y: o.hy + Math.sin(a) * d }; };
  function homeRoll(o) { const dx = HOME[0] - o.hx, dy = HOME[1] - o.hy; return Math.hypot(dx, dy) < 50 ? null : { a: Math.atan2(dy, dx), p: PMIN }; }
  const M0 = { step: 0, p: null, wait: 0 };
  function intended(o) { if (!o.L) return { down: false }; if (M0.step === 1) { M0.step = 0; return Object.assign({}, M0.p, { down: false }); }
    if (!o.ready || M0.wait-- > 0) return { down: false }; const c = choose(o, o.t + 2 * DT) || homeRoll(o); if (!c) { M0.wait = 8; return { down: false }; }
    M0.p = tapFor(o, c.a, c.p); M0.step = 1; return Object.assign({}, M0.p, { down: true }); }
  // a person: sees the room, decides, and flicks a moment later, a little off in direction and strength
  function person(delay, err) { const me = { step: 0, p: null, at: -1, c: null, wait: 0 };
    return (o, f) => { if (!o.L) return { down: false }; if (me.step === 1) { me.step = 0; return Object.assign({}, me.p, { down: false }); }
      if (me.at >= 0) { if (f < me.at) return { down: false }; me.at = -1; if (!o.ready) return { down: false }; const e1 = Math.sin(f * 0.41 + o.seed * 3.3), e2 = Math.sin(f * 0.73 + o.seed * 1.7); me.p = tapFor(o, me.c.a + e1 * err, me.c.p * (1 + e2 * err * 2)); me.step = 1; return Object.assign({}, me.p, { down: true }); }
      if (!o.ready || me.wait-- > 0) return { down: false }; const m = 1 + 0.6 * Math.sin(f * 0.29 + o.seed * 2.1), c = choose(o, o.t + (2 + delay * 60 * m) * DT, 1) || homeRoll(o); if (!c) { me.wait = 12; return { down: false }; } me.c = c; me.at = f + Math.round(delay * 60); return { down: false }; }; }

  window.Stage.run({
    slug: 'hedgehog-bowling', quickRetry: true, freshRuns: true, title: 'Hedgehog Bowling', world: { W, H }, scales: [1], night: false, lives: 3,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#f2c43a', text: '#ffd23a', panel: 'rgba(70, 34, 24, 0.88)' },
    setup, level, update, idle, draw, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 35, demoDone: (G, w) => w.demoOver,
    camera: () => ({ x: W / 2, y: H / 2, k: 1 }), establish: () => ({ x: W / 2, y: H / 2, k: 1 }),
    hint: { type: 'swipe', x: 180, y: 520, x2: 168, y2: 400 },
    observe, intended, policies: { person25: person(0.25, 0.07), person40: person(0.4, 0.1), person60: person(0.6, 0.14) },
  });
})();
