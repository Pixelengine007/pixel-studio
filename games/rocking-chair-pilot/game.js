// Rocking Chair Pilot (Invented Worlds, rank #7, built sixth, 13 Dec 2026): Granny Tortoise's rocking chair flies while it rocks. Tap to
// push off: a push as the chair swings back through the middle rocks it harder, a push the wrong way calms it. Rock harder to climb, let
// it settle to sink; rock too far and it flips right over. Fly over the hedgehogs' village and land in the garden. Look: look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, WH = 1000, GROUND = 900, R = 15, W0 = TAU / 1.1, DAMP = 0.32, KICK = 1.15, AH = 0.4, LIFTK = 300, FLIP = 1.02;

  // ---------- the five flights: features along the village ----------
  const LV = [
    { name: 'THE VILLAGE GREEN', par: 40, W: 2400, hour: 0, f: [['house', 300, 90, 120, 0, 0], ['tree', 450, 150], ['house', 560, 100, 150, 0, 1], ['house', 700, 80, 110, 1, 2], ['tree', 840, 170], ['pond', 920, 1080], ['house', 1160, 110, 160, 0, 3], ['tree', 1330, 140], ['house', 1420, 90, 130, 0, 0], ['house', 1560, 100, 180, 0, 2], ['tree', 1720, 160], ['house', 1820, 90, 120, 0, 1], ['goal', 2040, 2240], ['hog', 2140], ['hog', 620], ['hog', 1480]] },
    { name: 'WASHING DAY', par: 44, W: 2600, hour: 1, f: [['house', 280, 90, 140, 0, 1], ['line', 370, 520, 760], ['house', 520, 90, 150, 0, 3], ['house', 700, 100, 170, 0, 0], ['line', 800, 980, 700], ['house', 980, 90, 150, 0, 2], ['tree', 1140, 170], ['house', 1240, 100, 180, 0, 1], ['line', 1340, 1520, 640], ['line', 1340, 1520, 820], ['house', 1520, 90, 160, 0, 3], ['tree', 1690, 150], ['house', 1790, 100, 150, 0, 0], ['line', 1890, 2060, 720], ['house', 2060, 80, 130, 0, 2], ['goal', 2260, 2460], ['hog', 2360], ['hog', 760]] },
    { name: 'THE WINDMILL', par: 46, W: 2800, hour: 2, f: [['house', 300, 90, 140, 0, 1], ['poplar', 470, 240], ['house', 580, 100, 160, 0, 0], ['tower', 790, 70, 300], ['house', 950, 90, 150, 0, 2], ['poplar', 1090, 250], ['mill', 1290, 220], ['house', 1480, 100, 160, 0, 3], ['poplar', 1640, 240], ['house', 1720, 90, 150, 0, 1], ['mill', 1960, 210], ['house', 2140, 100, 160, 0, 0], ['goal', 2440, 2640], ['hog', 2540]] },
    { name: 'THE GEESE', par: 46, W: 2700, hour: 3, f: [['house', 300, 100, 140, 0, 0], ['tree', 460, 160], ['house', 560, 100, 160, 0, 2], ['geese', 1100, 620, 3, 40], ['house', 760, 90, 130, 0, 1], ['tree', 900, 180], ['house', 1000, 110, 170, 0, 3], ['geese', 1700, 540, 4, 46], ['house', 1200, 90, 150, 0, 0], ['pond', 1340, 1520], ['house', 1600, 100, 160, 0, 2], ['geese', 2300, 700, 4, 45], ['tree', 1780, 170], ['house', 1900, 100, 140, 0, 1], ['goal', 2360, 2560], ['hog', 2460]] },
    { name: 'THE FAIR', par: 50, W: 3000, hour: 4, f: [['house', 300, 100, 150, 0, 2], ['tent', 480, 140, 130], ['bunting', 620, 820, 690], ['helter', 900, 300], ['balloons', 1080, 760], ['tent', 1150, 160, 140], ['wheel', 1450, 170], ['bunting', 1640, 1840, 650], ['tent', 1860, 140, 120], ['balloons', 2050, 820], ['helter', 2200, 280], ['bunting', 2300, 2480, 700], ['tent', 2500, 120, 130], ['goal', 2700, 2900], ['hog', 2800], ['hog', 1000], ['hog', 1980]] },
  ];
  LV.forEach((L) => { L.W += 380; L.f.forEach((f) => { f[1] += 380; if (['line', 'bunting', 'pond', 'goal'].includes(f[0])) f[2] += 380; }); });      // a long green to take off from
  // the solid things each feature makes: rect [x, y, w, h], seg [x0, y0, x1, y1, r], circ [x, y, r]; moving ones are made per frame
  function build(L) {
    const rects = [], segs = [], circs = [], ponds = [], deco = []; let goal = null;
    for (const f of L.f) { const [k, x] = f;
      if (k === 'house') { const [, , w, h, roof] = f, top = GROUND - h; rects.push([x, top, w, h]); if (!roof) { const ap = top - w * 0.45; segs.push([x - 4, top, x + w / 2, ap, 3], [x + w / 2, ap, x + w + 4, top, 3]); } rects.push([x + w * 0.66, top - w * 0.45 + 6, 12, w * 0.32]); }
      else if (k === 'tree') { const h = f[2]; rects.push([x - 5, GROUND - h * 0.6, 10, h * 0.6]); circs.push([x, GROUND - h * 0.78, h * 0.28]); }
      else if (k === 'poplar') { const h = f[2]; rects.push([x - 4, GROUND - 60, 8, 60]); for (let j = 0; j < 4; j++) circs.push([x, GROUND - 70 - j * (h - 90) / 3, 22 - j * 3]); }
      else if (k === 'line') { const [, x0, x1, y] = f; segs.push([x0, GROUND, x0, y - 8, 3], [x1, GROUND, x1, y - 8, 3]); for (let j = 0; j < 6; j++) { const u0 = j / 6, u1 = (j + 1) / 6; segs.push([x0 + (x1 - x0) * u0, y + Math.sin(u0 * Math.PI) * 18, x0 + (x1 - x0) * u1, y + Math.sin(u1 * Math.PI) * 18, 6]); } }
      else if (k === 'bunting') { const [, x0, x1, y] = f; segs.push([x0, GROUND, x0, y - 8, 3], [x1, GROUND, x1, y - 8, 3]); for (let j = 0; j < 6; j++) { const u0 = j / 6, u1 = (j + 1) / 6; segs.push([x0 + (x1 - x0) * u0, y + Math.sin(u0 * Math.PI) * 26, x0 + (x1 - x0) * u1, y + Math.sin(u1 * Math.PI) * 26, 8]); } }
      else if (k === 'pond') ponds.push([x, f[2]]);
      else if (k === 'tower') { const [, , w, h] = f, top = GROUND - h; rects.push([x, top, w, h]); segs.push([x - 4, top, x + w / 2, top - 70, 3], [x + w / 2, top - 70, x + w + 4, top, 3]); }
      else if (k === 'mill') { const h = f[2]; rects.push([x - 34, GROUND - h, 68, h]); segs.push([x - 38, GROUND - h, x, GROUND - h - 40, 3], [x, GROUND - h - 40, x + 38, GROUND - h, 3]); }
      else if (k === 'tent') { const [, , w, h] = f, top = GROUND - h; rects.push([x, top, w, h]); segs.push([x - 8, top, x + w / 2, top - 50, 3], [x + w / 2, top - 50, x + w + 8, top, 3]); }
      else if (k === 'helter') { const h = f[2]; rects.push([x - 24, GROUND - h, 48, h]); segs.push([x - 30, GROUND - h, x, GROUND - h - 60, 3], [x, GROUND - h - 60, x + 30, GROUND - h, 3]); }
      else if (k === 'wheel') { const r = f[2], cy = GROUND - r - 30; segs.push([x - r * 0.5, GROUND, x, cy, 4], [x + r * 0.5, GROUND, x, cy, 4]); for (let j = 0; j < 16; j++) { const a0 = j / 16 * TAU, a1 = (j + 1) / 16 * TAU; segs.push([x + Math.cos(a0) * r, cy + Math.sin(a0) * r, x + Math.cos(a1) * r, cy + Math.sin(a1) * r, 6]); } }
      else if (k === 'goal') goal = [x, f[2]];
      else deco.push(f); }
    return { rects, segs, circs, ponds, goal, deco };
  }
  // what moves: the windmill sails, geese, balloons (as they are at time t)
  function movers(L, t) {
    const segs = [], circs = [];
    for (const f of L.f) { const [k, x] = f;
      if (k === 'mill') { const h = f[2], cx = x, cy = GROUND - h + 10, a0 = t * 0.9; for (let j = 0; j < 4; j++) { const a = a0 + j * TAU / 4; segs.push([cx, cy, cx + Math.cos(a) * 84, cy + Math.sin(a) * 84, 9]); } }
      else if (k === 'geese' && f.gx !== undefined) { const [, , y0, n] = f, gx = (f.sgx !== undefined && t >= f.sgt ? f.sgx : f.gx) - (t - (f.sgx !== undefined && t >= f.sgt ? f.sgt : f.gt)) * f[4]; for (let j = 0; j < n; j++) { const off = Math.abs(j - (n - 1) / 2); circs.push([gx + off * 26, y0 + off * 16 + Math.sin(t * 6 + j) * 3, 12]); } }
      else if (k === 'balloons') { const [, bx, by] = f; for (let j = 0; j < 3; j++) { const y = GROUND - ((t * 34 + j * 120 + (GROUND - by)) % 520); circs.push([bx + Math.sin(t + j * 2) * 14 + (j - 1) * 30, y, 14]); } } }
    return { segs, circs };
  }
  const segDist = (px, py, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, u = clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1); return Math.hypot(px - x0 - dx * u, py - y0 - dy * u); };
  function hits(C, M, x, y, r) {
    for (const [rx, ry, rw, rh] of C.rects) { const qx = clamp(x, rx, rx + rw), qy = clamp(y, ry, ry + rh); if (Math.hypot(x - qx, y - qy) < r) return true; }
    for (const s of C.segs) if (segDist(x, y, s[0], s[1], s[2], s[3]) < r + s[4] * 0.5) return true;
    for (const c of C.circs) if (Math.hypot(x - c[0], y - c[1]) < r + c[2]) return true;
    if (M) { for (const s of M.segs) if (segDist(x, y, s[0], s[1], s[2], s[3]) < r + s[4] * 0.5) return true; for (const c of M.circs) if (Math.hypot(x - c[0], y - c[1]) < r + c[2]) return true; }
    return false;
  }

  // ---------- sounds ----------
  S.defineSfx('creak', [{ type: 'sawtooth', f0: 620, f1: 540, at: 0, dur: 0.09, vol: 0.035 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.04, bp: 1800, q: 2 }]);
  S.defineSfx('push', [{ type: 'triangle', f0: 660, f1: 880, at: 0, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('brake', [{ type: 'triangle', f0: 520, f1: 440, at: 0, dur: 0.06, vol: 0.05 }]);
  S.defineSfx('crash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.28, bp: 900, q: 0.6 }, { type: 'square', f0: 360, f1: 120, at: 0, dur: 0.25, vol: 0.08 }]);
  S.defineSfx('flip', [{ type: 'triangle', f0: 400, f1: 1200, at: 0, dur: 0.3, vol: 0.07 }, { type: 'triangle', f0: 1200, f1: 600, at: 0.3, dur: 0.3, vol: 0.06 }]);
  S.defineSfx('honk', [{ type: 'square', f0: 520, f1: 480, at: 0, dur: 0.12, vol: 0.05 }, { type: 'square', f0: 520, f1: 470, at: 0.18, dur: 0.12, vol: 0.05 }]);
  S.defineSfx('land', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.12, bp: 700, q: 1 }, { type: 'triangle', f0: 880, f1: 1320, at: 0.05, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.26, bp: 2000, q: 0.6 }, { type: 'triangle', f0: 600, f1: 1300, at: 0, dur: 0.15, vol: 0.06 }]);
  S.defineSfx('cheer2', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.1, bp: 2800, q: 0.6, att: 0.1 }, ...[784, 988, 1175, 1568].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.09, dur: 0.12, vol: 0.06 }))]);

  // ---------- the world ----------
  function setup(G) { return { t: 0, ch: null, parts: [], startT: 0, demoOver: false, done: false }; }
  function level(G, w, n) { const L = LV[n - 1]; w.L = L; w.C = build(L); L.f.forEach((f) => { if (f[0] === 'geese') { f.gx = f[1]; f.gt = 0; } }); G.goal = 1; G.limit = 80; w.done = false; w.startT = 0; w.parts = []; w.ch = chair(150); w.safe = 150; w.P = plan(w); G.repaint(); }
  const chair = (x) => ({ x, y: GROUND - R, vx: 0, vy: 0, th: 0, om: 0, ground: true, crash: 0, why: '', flipA: 0, umb: false, kickT: 0, brakeT: 0, lastSide: 0, face: 'calm' });
  const amp = (c) => Math.sqrt(c.th * c.th + (c.om / W0) * (c.om / W0));
  function crash(G, w, why) { const c = w.ch; if (c.crash > 0 || w.done) return; c.crash = 2.2; c.why = why; c.umb = why === 'FLIPPED!'; G.sfx(why === 'SPLASH!' ? 'splash' : why === 'FLIPPED!' ? 'flip' : 'crash'); G.shake(4, 0.3);
    for (let i = 0; i < 14; i++) w.parts.push({ x: c.x, y: c.y, vx: G.rnd(-80, 80), vy: G.rnd(-140, -20), life: 0.9, c: why === 'SPLASH!' ? '#9ad8ff' : G.pick(['#d8a464', '#c84a4a', '#e8e0d0']), g: 300 });
    if (G.mode === 'play') G.hurt(why); else w.demoOver = true; }
  function update(G, w, dt) {
    const L = w.L, C = w.C, c = w.ch, I = G.in; w.t += dt; w.startT += dt; if (!c) return; stepBits(G, w, dt);
    if (c.crash > 0) { c.crash -= dt; if (c.umb) { c.y = Math.min(GROUND - R, c.y + 50 * dt); c.flipA += dt * 4; } else { c.vy += 400 * dt; c.y = Math.min(GROUND - R, c.y + c.vy * dt); c.flipA += dt * 6; }
      if (c.crash <= 0) { w.ch = chair(w.safe); w.ch.th = 0.45; } return; }      // back at the last open ground, already rocking
    if (w.done) { c.vx *= 0.9; c.om *= 0.96; c.th += c.om * dt; return; }
    // the rocking: a spring with a little friction; a tap pushes the chair back
    if (I.pressed) { const good = c.om > -KICK * 0.5; c.om += KICK; G.sfx(good ? 'push' : 'brake'); c.kickT = 0.25; for (let i = 0; i < 7; i++) w.parts.push({ x: c.x - 22 + G.rnd(-4, 4), y: c.y + 6 + G.rnd(-6, 6), vx: G.rnd(-90, -30) + c.vx * 0.3, vy: G.rnd(-30, 30), life: G.rnd(0.25, 0.45), c: good ? G.pick(['#fff4a8', '#ffd23a', '#ffffff']) : '#a0a0b0', g: 0, puff: 1 }); if (G.mode === 'play' && w.t - (c.creakT || 0) > 0.2) { G.sfx('creak'); c.creakT = w.t; } }
    c.om += (-W0 * W0 * c.th - DAMP * c.om) * dt; c.th += c.om * dt; c.kickT = Math.max(0, c.kickT - dt);
    const A = amp(c); if (A > FLIP) { crash(G, w, 'FLIPPED!'); return; }
    // rocking hard lifts it; flying, it goes on at a speed that grows with the rocking
    const want = -(A - AH) * LIFTK; c.vy += (want - c.vy) * Math.min(1, dt * 3);
    if (c.ground && c.vy < 0 && A > AH) c.ground = false; if (c.ground) { c.vy = 0; c.vx *= 0.9; } else c.vx += (55 + 45 * A - c.vx) * Math.min(1, dt * 2);
    c.x += c.vx * dt; c.y += c.vy * dt; if (c.y < 60) { c.y = 60; c.vy = 0; }
    if (c.y >= GROUND - R && !c.ground) { c.y = GROUND - R; c.ground = true; c.vy = 0;
      if (C.ponds.some(([a, b]) => c.x > a && c.x < b)) { crash(G, w, 'SPLASH!'); return; }
      if (C.goal && c.x > C.goal[0] && c.x < C.goal[1]) { w.done = true; G.sfx('cheer2'); if (G.mode === 'play') { G.callout('LANDED!', 'green'); { const sp = Math.max(0, Math.round((L.par * 2 - G.rt) * 10)); G.add(sp); if (sp) G.float('FAST +' + sp, c.x, c.y - 70, 'cream'); } if (G.hurtLv === 0) { G.add(100); G.float('NOT A BUMP +100', c.x, c.y - 44, 'gold'); } G.gain(1); } else w.demoOver = true; return; }
      G.sfx('land'); if (w.safe < c.x - 40) w.safe = Math.max(w.safe, c.x - 60); }
    if (c.x > L.W - 30) { c.x = L.W - 30; c.vx = 0; }
    if (hits(C, movers(L, w.t), c.x, c.y, R)) { crash(G, w, 'BUMP!'); return; }
    // a quiet record of where it is safe to start again: open ground behind it
    if (!c.ground && c.x - 200 > w.safe && runway(C, c.x - 200)) w.safe = c.x - 200;
    for (const f of L.f) if (f[0] === 'geese') { const gx = f.gx - (w.t - f.gt) * f[4]; if (gx < c.x - 420) { f.gx = c.x + 560 + (f[2] % 7) * 20; f.gt = w.t; } }      // a flock that has gone by comes round again, ahead and out of sight
    if (L.f.some((f) => f[0] === 'geese') && Math.floor(w.t / 2.4) !== Math.floor((w.t - dt) / 2.4)) { if (G.mode === 'play') G.sfx('honk'); }
  }
  // a place to start again from: open ground with room ahead to rock up and climb (no house, tree or pond for 320 units)
  function runway(C, x) { for (let d = -20; d < 320; d += 10) { if (C.ponds.some(([a, b]) => x + d > a - 20 && x + d < b + 20)) return false; if (hits(C, null, x + d, GROUND - R - 2, R + 4) || hits(C, null, x + d, GROUND - 60, R)) return false; } return true; }
  function stepBits(G, w, dt) { for (const p of w.parts) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0); }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.ch) return; w.t += dt; stepBits(G, w, dt); const c = w.ch; c.om += (-W0 * W0 * c.th - 1.4 * c.om) * dt; c.th += c.om * dt; }

  // ---------- drawing: Granny and her chair, drawn upright, then tilted by the rocking ----------
  const SB = HD.Buf(140, 140), PX = 70, PY = 74;
  function chairPic(c, k, G, w, foot) {
    HD.clear(SB); const id = 251, id2 = 252, X = PX, Y = PY, Wd = '#c88a4a';
    for (let i = -12; i < 12; i++) { const x0 = X + i * 2.2 * k, x1 = X + (i + 1) * 2.2 * k, y0 = Y + (22 - 0.016 * (i * 2.2) * (i * 2.2)) * k, y1 = Y + (22 - 0.016 * ((i + 1) * 2.2) * ((i + 1) * 2.2)) * k; HD.tube(SB, x0, y0, x1, y1, 1.8 * k, 1.8 * k, Wd, 2, id); }
    [[-14, 4], [12, 6]].forEach(([lx, ly]) => HD.tube(SB, X + lx * k, Y + ly * k, X + lx * k, Y + 21 * k, 1.5 * k, 1.5 * k, Wd, 2, id));
    HD.tube(SB, X - 16 * k, Y + 4 * k, X - 24 * k, Y - 34 * k, 2 * k, 1.8 * k, Wd, 2, id); for (let j = 0; j < 3; j++) HD.tube(SB, X - 15 * k - j * 1.6 * k, Y + 2 * k, X - 19 * k - j * 1.6 * k, Y - 30 * k, 0.9 * k, 0.9 * k, Wd, 3, id);
    SB.rect(Math.round(X - 17 * k), Math.round(Y + 2 * k), Math.round(32 * k), Math.round(3 * k), Wd, 3, id); SB.outline(id);
    // Granny: shell against the backrest, shawl, head with spectacles and a bun, a foot that pushes
    SB.ell(X - 6 * k, Y - 10 * k, 12 * k, 14 * k, '#8a7a5a', (px, py, nx, ny) => ((Math.floor((px - X) / (4 * k)) + Math.floor((py - Y) / (4 * k))) % 2 ? 3 : 2) + (nx * 0.5 - ny * 0.6 > 0.4 ? 1 : 0), id2);
    SB.rect(Math.round(X - 14 * k), Math.round(Y - 2 * k), Math.round(26 * k), Math.round(6 * k), '#c84a4a', (px, py) => ((Math.floor((px - X) / (2 * k)) + Math.floor((py - Y) / (2 * k))) % 2 ? 5 : 3), id2);
    HD.tube(SB, X + 4 * k, Y - 2 * k, X + 12 * k, Y + 12 * k, 2.6 * k, 2.2 * k, '#8aa070', 3, id2); SB.ell(X + 13 * k, Y + 13 * k, 3.4 * k, 2 * k, '#8aa070', foot ? 5 : 3, id2, foot ? 1 : 0);
    SB.ell(X + 2 * k, Y - 12 * k, 9 * k, 7 * k, '#b88ad8', (px, py, nx, ny) => (Math.floor((px - X) / (3 * k)) % 2 ? 4 : 3), id2);
    HD.tube(SB, X + 4 * k, Y - 14 * k, X + 9 * k, Y - 22 * k, 3 * k, 3 * k, '#8aa070', 3, id2); SB.ell(X + 10 * k, Y - 26 * k, 7 * k, 6.4 * k, '#94aa7a', undefined, id2);
    SB.ell(X + 6 * k, Y - 32 * k, 4 * k, 3.4 * k, '#e8e4dc', 4, id2); HD.tube(SB, X + 2 * k, Y - 36 * k, X + 10 * k, Y - 30 * k, 0.6 * k, 0.6 * k, '#e8b830', 4, id2); SB.outline(id2);
    const ex = c.face, lk = [0.7, ex === 'fear' ? -0.3 : 0.1]; B.eye(SB, X + 13 * k, Y - 27 * k, 2.1 * k, { iris: '#3a2a1a', look: lk, lid: ex === 'sleepy' ? 0.5 : ex === 'focus' ? 0.3 : 0.12, tall: ex === 'fear' ? 1.25 : 1.05, skin: '#94aa7a', skinSh: 3, id: id2 });
    for (let a = 0; a < 18; a++) SB.put(X + 13 * k + Math.cos(a / 18 * TAU) * 3 * k, Y - 27 * k + Math.sin(a / 18 * TAU) * 3 * k, '#e8b830', 4, id2);
    B.mouth(SB, X + 15 * k, Y - 22 * k, 3 * k, ex === 'joy' || ex === 'happy' ? 'grin' : ex === 'fear' ? 'o' : ex === 'dizzy' ? 'wavy' : 'smile', { id: id2 });
    if (c.umb) { HD.tube(SB, X + 4 * k, Y - 30 * k, X + 4 * k, Y - 64 * k, 0.8 * k, 0.8 * k, '#3a3a40', 2, 0); SB.ell(X + 4 * k, Y - 64 * k, 26 * k, 14 * k, '#4a3a6a', (px, py, nx, ny) => (ny > 0.1 ? -9 : Math.floor((px - X) / (6 * k)) % 2 ? 3 : 2), 253); SB.outline(253); }
  }
  function blitTurned(dst, ang, dx, dy) { const c = Math.cos(-ang), sn = Math.sin(-ang), r = 70; for (let py = Math.max(0, Math.floor(dy - r)); py < Math.min(dst.H, dy + r); py++) for (let px = Math.max(0, Math.floor(dx - r)); px < Math.min(dst.W, dx + r); px++) {
    const u = (px + 0.5 - dx) * c - (py + 0.5 - dy) * sn + PX, v = (px + 0.5 - dx) * sn + (py + 0.5 - dy) * c + PY, iu = Math.floor(u), iv = Math.floor(v); if (iu < 0 || iv < 0 || iu >= 140 || iv >= 140) continue; const j = iv * 140 + iu; if (SB.R[j] < 0) continue; const i = py * dst.W + px; dst.R[i] = SB.R[j]; dst.S[i] = SB.S[j]; dst.EM[i] = SB.EM[j]; dst.ID[i] = 0; } }

  // ---------- the still village ----------
  const WALLS = ['#f2e2c4', '#f0c4b4', '#c8dce0', '#e8d8f0'], ROOFS = ['#c8643c', '#6a7488', '#b84a3a', '#8a5a3a'];
  function paint(G, w, b, g, s) {
    const L = w.L, C = w.C; if (!L) return;
    g.rect(0, GROUND, L.W, WH - GROUND, '#6ab048', (px, py) => { const yy = g.wy(py) - GROUND, xx = g.wx(px); return yy < 3 ? 4 : Math.floor((xx + yy * 0.3) / 40) % 2 ? 3 : 2; }, 0);
    for (let x = 6; x < L.W; x += 5) { const hh = 4 + HD.hash(x, 3) * 8; g.tube(x, GROUND + 2, x + (HD.hash(x, 4) - 0.5) * 3, GROUND - hh, 1, 0.4, '#7ac858', HD.hash(x, 5) > 0.5 ? 3 : 4, 0); }
    for (const [a, c2] of C.ponds) { g.ell((a + c2) / 2, GROUND + 6, (c2 - a) / 2, 16, '#4a90d0', (px, py, nx, ny) => (ny < -0.4 ? -9 : Math.abs(((g.wx(px) * 0.7) % 30)) < 3 ? 4 : 3), 0); for (let j = 0; j < 3; j++) { const dx = a + 40 + j * (c2 - a - 80) / 2; g.ell(dx, GROUND + 2, 7, 4, 'white', 4, 0); g.ell(dx + 6, GROUND - 3, 3.4, 3, 'white', 4, 0); g.rect(dx + 8, GROUND - 3, 3, 1.4, '#ff9a2a', 4, 0); } }
    if (C.goal) { const [a, c2] = C.goal; g.rect(a, GROUND - 2, c2 - a, 4, '#e8e0c0', 4, 0); for (let x = a; x < c2; x += 16) g.rect(x, GROUND - 26, 3, 26, 'white', 4, 0); g.rect(a, GROUND - 24, c2 - a, 2, 'white', 4, 0); for (let x = a + 30; x < c2 - 20; x += 46) { g.tube(x, GROUND, x, GROUND - 22, 1.2, 1, '#4a9a3a', 3, 0); g.ell(x, GROUND - 24, 5, 5, ['#f05a7a', '#ffd84a', '#c87ae0'][Math.floor(x / 46) % 3], 4, 0); } }
    let id = 1; for (const f of L.f) { const [k, x] = f; id = 100 + (id % 120) + 1;
      if (k === 'house') { const [, , ww, h, roof, ci] = f, top = GROUND - h, wall = WALLS[ci % 4], rc = ROOFS[ci % 4];
        g.rect(x, top, ww, h, wall, (px) => (px > g.X(x + ww - 10) ? 4 : px < g.X(x + 6) ? 2 : 3), id); if (!roof) g.poly([[x - 6, top + 2], [x + ww / 2, top - ww * 0.45 - 2], [x + ww + 6, top + 2]], rc, (px, py) => (Math.floor((g.wy(py) - top) / 6) % 2 ? 2 : 3) + (px > g.X(x + ww / 2) ? 1 : 0), id); else g.rect(x - 3, top - 8, ww + 6, 9, rc, 3, id);
        g.rect(x + ww * 0.66, top - ww * 0.45 + 6, 12, ww * 0.32, '#9a5a4a', 2, id); for (let yy = top + 20; yy < GROUND - 40; yy += 40) for (let xx = x + 12; xx < x + ww - 22; xx += 30) { g.rect(xx, yy, 16, 20, '#7aa8d8', (px, py) => (py < g.Y(yy + 8) && px > g.X(xx + 8) ? 5 : 3), id); g.rect(xx - 2, yy + 20, 20, 4, '#9a6a3a', 3, id); g.ell(xx + 3, yy + 19, 3, 3, '#f05a7a', 4, id); g.ell(xx + 11, yy + 19, 3, 3, '#ffd84a', 4, id); }
        g.rect(x + ww / 2 - 9, GROUND - 32, 18, 32, '#6a4a8a', 3, id); g.ell(x + ww / 2 - 5, GROUND - 16, 1.4, 1.4, '#e8b830', 5, id); b.outline(id); }
      else if (k === 'tree') { const h = f[2]; g.rect(x - 5, GROUND - h * 0.6, 10, h * 0.6, '#6a4a2a', (px) => (px > g.X(x + 1) ? 3 : 2), id); g.ell(x, GROUND - h * 0.78, h * 0.3, h * 0.28, '#3a8a3a', undefined, id); g.ell(x - h * 0.12, GROUND - h * 0.86, h * 0.14, h * 0.12, '#5aaa4a', 4, id); b.outline(id); }
      else if (k === 'poplar') { const h = f[2]; g.rect(x - 4, GROUND - 60, 8, 60, '#6a4a2a', 2, id); g.ell(x, GROUND - h * 0.55, 24, h * 0.48, '#3a7a3a', undefined, id); b.outline(id); }
      else if (k === 'line') { const [, x0, x1, y] = f; [x0, x1].forEach((px) => g.rect(px - 2, y - 8, 4, GROUND - y + 8, '#8a6a4a', 2, id)); for (let j = 0; j < 40; j++) { const u = j / 40, xx = x0 + (x1 - x0) * u, yy = y + Math.sin(u * Math.PI) * 18; g.rect(xx, yy, (x1 - x0) / 40 + 1, 1.4, '#e8e0d0', 4, id); if (j % 5 === 2) g.rect(xx - 6, yy, 12, 16 + (j % 3) * 6, ['#e85a5a', '#5aa0e8', '#f0d040', 'white'][(j + Math.floor(x0)) % 4], (px, py) => (py > g.Y(yy + 4) ? 3 : 4), id); } b.outline(id); }
      else if (k === 'bunting') { const [, x0, x1, y] = f; [x0, x1].forEach((px) => g.rect(px - 2, y - 8, 4, GROUND - y + 8, '#c8a060', 3, id)); for (let j = 0; j < 30; j++) { const u = j / 30, xx = x0 + (x1 - x0) * u, yy = y + Math.sin(u * Math.PI) * 26; g.poly([[xx, yy], [xx + 6, yy], [xx + 3, yy + 9]], ['#e85a5a', '#5aa0e8', '#f0d040', '#5ac05a'][j % 4], 4, id); } b.outline(id); }
      else if (k === 'tower') { const [, , ww, h] = f, top = GROUND - h; g.rect(x, top, ww, h, '#c8b89a', (px, py) => (Math.floor(g.wy(py) / 12) % 2 && px % 7 < 1 ? 2 : px > g.X(x + ww - 10) ? 4 : 3), id); g.poly([[x - 4, top], [x + ww / 2, top - 70], [x + ww + 4, top]], '#5a6a7a', (px) => (px > g.X(x + ww / 2) ? 3 : 2), id); g.ell(x + ww / 2, top + 40, 20, 20, '#f4f0e0', 4, id); b.outline(id); g.line(x + ww / 2, top + 40, x + ww / 2, top + 26, 'ink', 1, 2, 0); g.line(x + ww / 2, top + 40, x + ww / 2 + 10, top + 44, 'ink', 1, 2, 0); }
      else if (k === 'mill') { const h = f[2]; g.poly([[x - 34, GROUND], [x - 24, GROUND - h], [x + 24, GROUND - h], [x + 34, GROUND]], '#e8e0d0', (px) => (px > g.X(x + 10) ? 4 : 3), id); g.poly([[x - 38, GROUND - h], [x, GROUND - h - 40], [x + 38, GROUND - h]], '#8a5a3a', 3, id); g.rect(x - 9, GROUND - 40, 18, 40, '#6a4a2a', 2, id); b.outline(id); }
      else if (k === 'tent') { const [, , ww, h] = f, top = GROUND - h; g.rect(x, top, ww, h, '#e85a5a', (px) => (Math.floor(g.wx(px) / 14) % 2 ? 5 : 3), id); g.poly([[x - 8, top], [x + ww / 2, top - 50], [x + ww + 8, top]], '#e85a5a', (px) => (Math.floor(g.wx(px) / 14) % 2 ? 4 : 2), id); g.rect(x + ww / 2 - 14, GROUND - 40, 28, 40, '#5a2a2a', 1, id); b.outline(id); }
      else if (k === 'helter') { const h = f[2]; g.rect(x - 24, GROUND - h, 48, h, '#f0e8d0', (px, py) => (Math.floor((g.wy(py) + g.wx(px) * 0.6) / 22) % 2 ? 4 : 2), id); g.poly([[x - 30, GROUND - h], [x, GROUND - h - 60], [x + 30, GROUND - h]], '#e85a5a', 3, id); b.outline(id); }
      else if (k === 'wheel') { const r = f[2], cy = GROUND - r - 30; g.line(x - r * 0.5, GROUND, x, cy, '#8a8a98', 3, 4, id); g.line(x + r * 0.5, GROUND, x, cy, '#8a8a98', 3, 4, id); for (let j = 0; j < 64; j++) { const a = j / 64 * TAU; g.rect(x + Math.cos(a) * r - 1.5, cy + Math.sin(a) * r - 1.5, 3, 3, '#e8483a', 4, id); } for (let j = 0; j < 8; j++) { const a = j / 8 * TAU; g.line(x, cy, x + Math.cos(a) * r, cy + Math.sin(a) * r, '#d8d0c0', 3, 1.4, id); g.ell(x + Math.cos(a) * r, cy + Math.sin(a) * r + 8, 7, 6, ['#5aa0e8', '#f0d040', '#5ac05a', '#c87ae0'][j % 4], 4, id); } b.outline(id); } }
  }
  // ---------- the far layer: the afternoon sky, clouds, hills ----------
  const SKIES = [[['#7ab8f0', 0], ['#b8dcf4', 0.7], ['#f4e8d0', 1]], [['#6aacec', 0], ['#a8d4f2', 0.7], ['#f8e4c4', 1]], [['#6aa4e4', 0], ['#a8ccec', 0.6], ['#fadcb0', 1]], [['#7a9ad8', 0], ['#c8b8d8', 0.6], ['#fcc898', 1]], [['#5a6ab8', 0], ['#c87aa0', 0.55], ['#ffb070', 0.85], ['#ffe0a0', 1]]];
  const mix = (a, b, u) => { const A = HD.HEX(a), C = HD.HEX(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  SKIES.forEach((K, li) => { const SK = []; for (let i = 0; i < 24; i++) { const u = i / 23; let j = 0; while (j < K.length - 2 && u > K[j + 1][1]) j++; SK.push(mix(K[j][0], K[j + 1][0], (u - K[j][1]) / (K[j + 1][1] - K[j][1]))); } for (let r = 0; r < 4; r++) HD.addRamp('rcs' + li + r, SK.slice(r * 6, r * 6 + 6)); });
  const HOURS = [0.62, 0.66, 0.7, 0.74, 0.8].map((k) => HD.hourKeys(k, 'day'));
  function far(G, w, b, cam) {
    const L = w.L; if (!L) return; const li = LV.indexOf(L), oy = (cam.y - 600) * 0.1;
    for (let y = 0; y < H; y++) { const i = clamp(Math.round((y / H) * 23 + oy * 0.05), 0, 23); b.rect(0, y, W, 1, 'rcs' + li + Math.floor(i / 6), i % 6, 0, 1); }
    const sx = 70 - (cam.x * 0.01) % 30, sy = [140, 170, 210, 260, 330][li]; [34, 26, 18].forEach((r, i) => b.ell(sx, sy - oy, r, r, '#fff4d0', 3 + i, 0, 1));
    for (let k = 0; k < 7; k++) { const cx = ((k * 130 - cam.x * 0.12 + w.t * 4) % 520 + 520) % 520 - 80, cy = 120 + (k % 3) * 70 - oy; for (let j = 0; j < 4; j++) b.ell(cx + j * 16, cy - (j % 2) * 8, 22, 13, 'white', (px, py, nx, ny) => (ny < -0.2 ? 5 : 4), 0, 1); }
    for (let x = 0; x < W; x++) { const wx = x + cam.x * 0.15, hh = 60 + 50 * HD.fbm(wx * 0.006, 3); b.rect(x, Math.round(520 - hh - oy * 4), 1, H, '#8ab878', 3, 0); }
    for (let x = 0; x < W; x++) { const wx = x + cam.x * 0.3, hh = 30 + 30 * HD.fbm(wx * 0.012, 7); b.rect(x, Math.round(580 - hh - oy * 6), 1, H, '#6aa060', 3, 0); }
  }
  // ---------- what moves ----------
  function draw(G, w, g, NB) {
    const L = w.L, c = w.ch; if (!c) return; const k = g.K, t = w.t; G.mood.night = 0; G.mood.hour = HOURS[LV.indexOf(L)];
    const M = movers(L, t);
    for (const s of M.segs) NB.line(g.X(s[0]), g.Y(s[1]), g.X(s[2]), g.Y(s[3]), '#e8e0d0', 4, Math.max(2, Math.round(7 * k)), 0);
    for (const f of L.f) if (f[0] === 'mill') { const cy = GROUND - f[2] + 10; NB.ell(g.X(f[1]), g.Y(cy), 6 * k, 6 * k, '#6a4a2a', 2, 0); }
    for (const q of M.circs) { const geese = L.f.some((f) => f[0] === 'geese'); const X = g.X(q[0]), Y = g.Y(q[1]), id = G.id();
      if (geese) { NB.ell(X, Y, 11 * k, 6 * k, 'white', (px, py, nx, ny) => (ny < 0 ? 5 : 3), id); const fl = Math.sin(t * 9 + q[0]) * 6 * k; NB.poly([[X - 4 * k, Y - 2 * k], [X + 6 * k, Y - 2 * k], [X + 2 * k, Y - 10 * k - fl]], '#e8e8f0', 4, id); HD.tube(NB, X - 9 * k, Y - 2 * k, X - 15 * k, Y - 8 * k, 2 * k, 1.6 * k, 'white', 4, id); NB.poly([[X - 15 * k, Y - 9 * k], [X - 21 * k, Y - 8 * k], [X - 15 * k, Y - 6 * k]], '#ff9a2a', 4, id); NB.outline(id); }
      else { NB.ell(X, Y, 13 * k, 15 * k, ['#e85a5a', '#5aa0e8', '#f0d040'][Math.floor(q[0]) % 3], (px, py, nx, ny) => (nx > 0.2 && ny < -0.2 ? 5 : 3), id); NB.outline(id); NB.line(X, Y + 15 * k, X + Math.sin(t * 2) * 3 * k, Y + 40 * k, 'white', 4, 1, 0); } }
    for (const f of L.f) if (f[0] === 'hog') { const X = g.X(f[1]), Y = g.Y(GROUND), id = G.id(), wave = Math.sin(t * 8 + f[1]) > 0 && Math.abs(c.x - f[1]) < 260; NB.ell(X, Y - 9 * k, 11 * k, 9 * k, '#7a5a3a', (px, py) => ((Math.floor((px - X) / (2 * k)) + Math.floor((py - Y) / (3 * k))) % 3 ? 2 : 3), id); NB.ell(X + 6 * k, Y - 8 * k, 6 * k, 5.4 * k, '#d8b088', 4, id); NB.outline(id);
      B.eye(NB, X + 8 * k, Y - 10 * k, 1.6 * k, { iris: '#2a1a1a', look: [c.x < f[1] ? -0.7 : 0.7, -0.6], skin: '#d8b088', skinSh: 4, id }); HD.tube(NB, X + 4 * k, Y - 10 * k, X + (wave ? 8 : 6) * k, Y - (wave ? 22 : 18) * k, 1.2 * k, 1 * k, '#d8b088', 4, id); }
    // Granny
    const A = amp(c); c.face = c.crash > 0 ? 'dizzy' : w.done ? 'joy' : A > 0.86 ? 'fear' : A > 0.7 ? 'worry' : c.ground ? 'calm' : 'happy';
    const foot = !c.crash && c.om > 0 && Math.abs(c.th) < 0.14;
    chairPic(c, k * 1.2, G, w, foot); const ang = c.crash > 0 ? (c.umb ? Math.PI * Math.min(1, c.flipA) : c.flipA) : -c.th * 0.9; blitTurned(NB, ang, g.X(c.x), g.Y(c.y) - 8 * k);
    if (c.kickT > 0) for (let j = 0; j < 3; j++) NB.rect(Math.round(g.X(c.x) - (10 + j * 6 + (0.25 - c.kickT) * 40) * k), Math.round(g.Y(c.y) + (8 + j * 3) * k), Math.max(1, Math.round(4 * k)), Math.max(1, Math.round(k)), 'white', 5, 0, 1);
    for (const p of w.parts) { if (p.puff) { const r = (1.5 + (0.45 - p.life) * 9) * k; NB.ell(g.X(p.x), g.Y(p.y), r, r, p.c, 5, 0, 1); continue; } NB.rect(Math.round(g.X(p.x)), Math.round(g.Y(p.y)), Math.max(1, Math.round(2 * k)), Math.max(1, Math.round(2 * k)), p.c, 4, 0); }
    if (G.mode === 'title') title(G, w, NB);
  }
  // ---------- the start picture: five teacups ----------
  const CUPS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 592]);
  function title(G, w, NB) {
    HD.big(NB, 'ROCKING CHAIR', 180, 24, 30, '#c88a4a'); HD.big(NB, 'PILOT', 180, 58, 54, '#b88ad8');
    const sv = G.save; CUPS.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, c = open ? ['#f0c4b4', '#c8dce0', '#f2e2c4', '#e8d8f0', '#ffd8a0'][i] : '#a8a0b0';
      NB.ell(x, y + 14, 26, 6, '#f4f0e8', 4, id); NB.poly([[x - 20, y - 16], [x + 20, y - 16], [x + 14, y + 12], [x - 14, y + 12]], c, (px) => (px > x + 8 ? 4 : 3), id); NB.ell(x, y - 16, 20, 5, '#8a5a3a', 2, id); NB.ell(x + 22, y - 4, 6, 8, c, 3, id); NB.outline(id);
      HD.digits(NB, String(i + 1), x, y - 6, 3, open ? '#5a3a2a' : '#7a7488', 1); const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 24, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [cx, cy] = CUPS[i]; if (Math.abs(x - cx) < 30 && Math.abs(y - cy) < 30) return i + 1; } return 0; }
  // ---------- the interface ----------
  function hud(G, w, ui) {
    const c = w.ch, A = amp(c); ui.box(0, 0, W, 24, 'rgba(60, 40, 30, 0.6)');
    for (let i = 0; i < 3; i++) { const on = i < G.lives, x = 14 + i * 16; ui.px(x - 5, 7, 10, 10, on ? '#b88ad8' : '#3a3040'); ui.px(x - 3, 9, 6, 1, on ? '#e8d0f8' : '#3a3040'); ui.px(x - 4, 12, 8, 1, on ? '#8a5aa8' : '#3a3040'); }
    // the rock meter: an arc, grey (sinking), green (flying), red (flipping)
    const cx = 180, cy = 40, rr = 30; for (let a = 0; a <= 48; a++) { const u = a / 48, ang = Math.PI + u * Math.PI, v = u * 1.1, col = v > 0.86 ? '#ff5a4a' : v > AH ? '#7cf08a' : '#a0a0b0'; ui.px(Math.round(cx + Math.cos(ang) * rr), Math.round(cy + Math.sin(ang) * rr), 3, 3, col); }
    const ua = Math.PI + clamp(A / 1.1, 0, 1) * Math.PI; for (let j = 0; j < 22; j++) ui.px(Math.round(cx + Math.cos(ua) * j), Math.round(cy + Math.sin(ua) * j), 2, 2, '#ffffff');
    ui.text('SINK', cx - 46, 34, '#c8c8d8', 'r'); ui.text('FLY', cx, 4, '#7cf08a'); ui.text('FLIP', cx + 46, 34, '#ff7a6a', 'l');
    for (const q of movers(w.L, w.t).circs) { if (!w.L.f.some((f) => f[0] === 'geese')) break; const [sx, sy] = G.toScreen(q[0], q[1]); if (sx > W - 4 && sx < W + 260 && Math.floor(G.t * 4) % 2) { ui.px(W - 12, Math.round(sy) - 6, 4, 9, '#ff5a4a'); ui.px(W - 12, Math.round(sy) + 5, 4, 3, '#ff5a4a'); break; } }      // geese coming: a red mark at the edge, at their height
    const L = w.L, pr = clamp((c.x - 150) / ((w.C.goal ? w.C.goal[0] : L.W) - 150), 0, 1); ui.px(250, 11, 96, 2, '#6a5a4a'); ui.px(250 + Math.round(pr * 92), 8, 5, 7, '#b88ad8'); ui.px(344, 6, 6, 9, '#7cf08a');
    if (w.startT < 2.6 && G.mode === 'play') { ui.box(70, 90, 220, 36, 'rgba(60, 40, 30, 0.86)', '#c88a4a'); ui.text('FLIGHT ' + G.level, 180, 97, '#ffd23a'); ui.text(L.name, 180, 111, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.6 && w.startT < 10) { ui.box(54, 132, 252, 30, 'rgba(60, 40, 30, 0.7)'); ui.text('TAP AS SHE SWINGS BACK TO ROCK', 180, 136, '#ffffff'); ui.text('ROCK HARDER TO CLIMB. NOT TOO HARD!', 180, 149, '#ffd23a'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 104, 'rgba(60, 40, 30, 0.88)', '#c88a4a'); ui.text('FLIGHT ' + G.level + ' LANDED', 180, 242, '#ffd23a'); ui.big(w.L.name, 180, 256, 16, '#f0e0ff', '#b88ad8');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#ffe8d8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 470, 300, 124, 'rgba(60, 40, 30, 0.88)', '#c88a4a');
    if (G.won) { ui.big('TEA AT', 180, 482, 22, '#f0e0ff', '#b88ad8'); ui.big('THE FAIR!', 180, 508, 22, '#fff4a8', '#ffb31a'); } else { ui.big('GRANNY', 180, 482, 22, '#ffc0b4', '#ec5550'); ui.big('WALKS HOME', 180, 508, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 544, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 568, '#ffffff'); }

  // ---------- the planner: a flight path over the still village, then a height to hold at each point; taps that rock to that height ----------
  const CW = 8, YB = 8;
  function plan(w) {
    const C = w.C, L = w.L, nx = Math.ceil(L.W / CW), ny = Math.ceil(GROUND / YB), free = new Uint8Array(nx * ny);
    const mills = L.f.filter((f) => f[0] === 'mill').map((f) => [f[1], GROUND - f[2] + 10]);
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = i * CW, y = j * YB; free[i * ny + j] = y > 80 && y < GROUND - R - 2 && !hits(C, null, x, y, R + 24) && !mills.some(([mx, my]) => Math.hypot(x - mx, y - my) < 84 + R + 22) ? 1 : 0; }
    const gx = C.goal ? C.goal[0] + 90 : L.W - 100, pref = (x) => (x > gx - 560 ? GROUND - R - Math.max(0, (gx - x) * 0.45) : GROUND - 260);
    const cost = new Float32Array(nx * ny).fill(1e9), from = new Int16Array(nx * ny).fill(-1), sj = Math.floor((GROUND - R - 4) / YB);
    for (let j = 0; j < ny; j++) if (free[j] || j === sj) cost[j] = Math.abs(j - sj) * 50;
    for (let i = 1; i < nx; i++) for (let j = 0; j < ny; j++) { if (!free[i * ny + j]) continue; const pj = pref(i * CW) / YB; for (let d = -1; d <= 1; d++) { const q = j + d; if (q < 0 || q >= ny) continue; const c0 = cost[(i - 1) * ny + q]; if (c0 >= 1e9) continue; const c1 = c0 + Math.abs(j - pj) * 0.4 + (d ? 0.6 : 0); if (c1 < cost[i * ny + j]) { cost[i * ny + j] = c1; from[i * ny + j] = q; } } }
    const path = new Float32Array(nx); let bj = -1, bc = 1e9; const li = nx - 1; for (let j = 0; j < ny; j++) if (cost[li * ny + j] < bc) { bc = cost[li * ny + j]; bj = j; }
    for (let i = li; i >= 0; i--) { path[i] = bj * YB; if (i > 0) bj = from[i * ny + bj] >= 0 ? from[i * ny + bj] : bj; }
    return { path, nx };
  }
  const pathY = (P, x) => P.path[clamp(Math.floor(x / CW), 0, P.nx - 1)];
  function want(o, st, P) {      // the rocking it wants: from the height it should be at a little ahead, and what flies at it
    let ty = 1e9; for (let d = 20; d <= 320; d += 16) ty = Math.min(ty, pathY(P, st.x + d)); const ahead = o.mov.filter((q) => q[0] > st.x - 20 && q[0] < st.x + 220 && Math.abs(q[1] - st.y) < 70);
    if (ahead.length) { const top = Math.min(...ahead.map((q) => q[1])), bot = Math.max(...ahead.map((q) => q[1])); ty = bot + 70 <= ty ? Math.max(st.y > bot ? bot + 70 : ty, bot + 70) : Math.min(ty, top - 70); }      // under the flock if the village leaves room, else over it
    ty = clamp(ty, 90, GROUND - R); want.ty = ty; const vy = clamp((ty - st.y) * 1.3, -95, 55); return clamp(AH - vy / LIFTK, 0.12, 0.84);      // climbs can be steep, descents gentle: the rocking is slow to build back up
  }
  // the look ahead: the chair's rules run forward a few seconds, with this tap or without it, rocking by a simple habit after that
  function rollout(o, st, tapNow, T) {
    const L = o.L, C = o.C, P = o.P, q = { x: st.x, y: st.y, vx: st.vx, vy: st.vy, th: st.th, om: st.om, ground: st.ground }, dt = 1 / 30; let cost = 0, prev = q.th;
    if (tapNow) q.om += KICK;
    for (let i = 1; i <= T * 30; i++) {
      q.om += (-W0 * W0 * q.th - DAMP * q.om) * dt; q.th += q.om * dt; const A = Math.sqrt(q.th * q.th + (q.om / W0) * (q.om / W0)); if (A > FLIP) return { crash: true, cost: 1e9 - i };
      if (i > 3 && ((prev < 0 && q.th >= 0 && q.om > 0) || (prev > 0 && q.th <= 0 && q.om < 0))) { const A0 = want(o, q, P); if ((q.om > 0 && A < A0 - 0.03) || (q.om < 0 && A > A0 + 0.07)) q.om += KICK; }      // the habit: push when it should rock harder, brake when it should calm
      prev = q.th; const A2 = Math.sqrt(q.th * q.th + (q.om / W0) * (q.om / W0)), wv = -(A2 - AH) * LIFTK; q.vy += (wv - q.vy) * Math.min(1, dt * 3);
      if (q.ground && q.vy < 0 && A2 > AH) q.ground = false; if (q.ground) { q.vy = 0; q.vx *= 0.8; } else q.vx += (55 + 45 * A2 - q.vx) * Math.min(1, dt * 2);
      q.x += q.vx * dt; q.y += q.vy * dt; if (q.y < 60) { q.y = 60; q.vy = 0; }
      if (q.y >= GROUND - R) { q.y = GROUND - R; if (!q.ground) { q.ground = true; q.vy = 0; if (C.goal && q.x > C.goal[0] && q.x < C.goal[1]) return { crash: false, cost: cost - 5000 }; if (C.ponds.some(([a, b]) => q.x > a && q.x < b)) return { crash: true, cost: 1e9 - i }; } }
      if (hits(C, movers(L, o.t + i * dt), q.x, q.y, R + 2)) return { crash: true, cost: 1e9 - i };
      cost += Math.abs(q.y - want.ty) + (q.ground && !(C.goal && q.x > C.goal[0] - 200) ? 3 : 0);
    }
    return { crash: false, cost };
  }
  function better(o, st) { const a = rollout(o, st, true, 2.4), b = rollout(o, st, false, 2.4); if (a.crash !== b.crash) return !a.crash; return a.cost < b.cost; }
  const HIST = [];
  function observe(G, w) { const c = w.ch; if (!c) return {}; const st = { x: c.x, y: c.y, vx: c.vx, vy: c.vy, th: c.th, om: c.om, ground: c.ground, A: amp(c), crash: c.crash > 0, done: w.done }; HIST.push(st); if (HIST.length > 90) HIST.shift();
    w.L.f.forEach((f) => { if (f[0] === 'geese') { f.sgx = f.gx; f.sgt = f.gt; } });
    const M = movers(w.L, w.t + 0.6); return Object.assign({ P: w.P, L: w.L, C: w.C, t: w.t, mov: M.circs, seed: S.seed || 1, late: (n) => HIST[Math.max(0, HIST.length - 1 - n)] }, st); }
  // when to tap: only as the chair passes the middle (going back, a push rocks it harder; going forward, a push calms it), and only if the look ahead says so
  const CR = { prev: 0 };
  function crossing(o, mem) { const c = (mem.prev < 0 && o.th >= 0 && o.om > 0) || (mem.prev > 0 && o.th <= 0 && o.om < 0); mem.prev = o.th; return c; }
  function intended(o, f) { if (f === 0) { CR.prev = 0; HIST.length = 0; } if (!o.P || o.crash || o.done) { CR.prev = 0; return { down: false }; }
    if (o.A < 0.05) return { down: f % 20 === 0, x: 180, y: 420 }; const c = crossing(o, CR); return { down: c && better(o, o), x: 180, y: 420 }; }
  function person(delay, jit) { const me = { prev: 0, at: -1 }; return (o, f) => { if (f === 0) { me.prev = 0; me.at = -1; HIST.length = 0; } if (!o.P || o.crash || o.done) { me.prev = 0; return { down: false }; }
    if (me.at === f) { me.at = -1; return { down: true, x: 180, y: 420 }; } if (o.A < 0.05) return { down: f % 24 === 0, x: 180, y: 420 };
    if (crossing(o, me) && me.at < f) { const st = o.late(Math.round(delay * 60)) || o, view = Object.assign({}, o, { x: o.x - (o.x - st.x) * 0.5, y: o.y - (o.y - st.y) * 0.5 });      // they judge where she is a little late; the beat they feel
      if (better(o, view)) me.at = f + 1 + Math.round(Math.abs(Math.sin(f * 0.21 + o.seed * 3.1 + delay * 9)) * jit * 60); }
    return { down: false }; }; }

  window.Stage.run({
    slug: 'rocking-chair-pilot', quickRetry: true, freshRuns: true, title: 'Rocking Chair Pilot', world: { W: 3000, H: WH }, scales: [0.64, 1.25], night: false, lives: 3,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#c88a4a', text: '#ffd23a', panel: 'rgba(60, 40, 30, 0.86)' }, timeMsg: 'TEA IS COLD!',
    setup, level, update, idle, draw, far, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 40, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const c = w.ch, L = w.L; return { x: Math.min(c.x + 70, L.W - 144), y: Math.min(c.y - 30, WH - 256), k: 1.25 }; },
    establish: (G, w) => { const c = w.ch; if (!c) return { x: 300, y: 600, k: 0.64 }; return G.mode === 'end' ? { x: c.x, y: c.y - 80, k: 0.64 } : { x: c.x + 160, y: c.y - 160, k: 0.64 }; },
    hint: { type: 'tap', x: 180, y: 420 },
    observe, intended, policies: { person25: person(0.25, 0.05), person40: person(0.4, 0.08), person60: person(0.6, 0.12) },
  });
})();
