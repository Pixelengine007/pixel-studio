// CLEAN PUPPY (arcade #33), new 13 Dec 2026 at the arcade quality bar. The hour before the dog show: a freshly washed white puppy and
// a back garden full of puddles after the rain. The puppy dashes in straight lines after everything that moves (butterflies, a frog,
// the cat on the fence) and straight through the mud. Tap the lawn and its owner throws a ball there: the puppy dashes for the ball
// instead. Keep its dashes clear of the puddles until show time; a splash is a life and a wipe-down.
(function () {
  'use strict';
  const HD = window.HD, PP = window.People, S = window.Studio, TAU = Math.PI * 2;
  const WW = 180, WH = 320, KP = 2.0, DT = 1 / 60, SPD = 50, PLAY = 1.4, LX0 = 10, LX1 = 170, LY0 = 146, LY1 = 280, OWN = [90, 300];
  const GATE = [90, 160, 15, 7];
  const LV = [
    { name: 'AFTER THE RAIN', line: 'THROW THE BALL WHERE THE LAWN IS DRY', dur: 16, pud: [GATE, [42, 214, 16, 8], [134, 236, 18, 9]], fly: 3.2, frog: false, cat: false, grow: false, sky: 0 },
    { name: 'MUDDY LAWN', line: 'THE FROG LIVES IN THE PUDDLES', dur: 18, pud: [GATE, [40, 196, 14, 7], [138, 200, 15, 7], [70, 252, 16, 8], [126, 262, 13, 7]], fly: 3.4, frog: true, cat: false, grow: false, sky: 0 },
    { name: 'THE CAT', line: 'IT WALKS THE FENCE. PUDDLES ALONG IT', dur: 18, pud: [GATE, [36, 166, 14, 7], [146, 168, 14, 7], [62, 230, 15, 7], [124, 238, 15, 7]], fly: 4.0, frog: false, cat: true, grow: false, sky: 1 },
    { name: 'DOWNPOUR', line: 'THE PUDDLES ARE GROWING', dur: 18, pud: [GATE, [44, 206, 11, 6], [136, 210, 11, 6], [90, 236, 12, 6], [36, 262, 11, 6], [146, 264, 11, 6]], fly: 3.6, frog: false, cat: false, grow: true, sky: 2 },
    { name: 'SHOW TIME', line: 'EVERYTHING AT ONCE. KEEP HER WHITE', dur: 20, pud: [GATE, [36, 172, 13, 6], [146, 176, 13, 6], [62, 222, 14, 7], [122, 226, 14, 7], [90, 262, 15, 7]], fly: 3.0, frog: true, cat: true, grow: false, sky: 3 },
  ];
  LV.forEach((L) => { L.goal = 1; L.time = L.dur + 8; });
  S.defineSfx('throw', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.06, bp: 1800, q: 0.8 }, { type: 'triangle', f0: 500, f1: 700, at: 0, dur: 0.08, vol: 0.04 }]);
  S.defineSfx('squeak', [{ type: 'triangle', f0: 1400, f1: 1800, at: 0, dur: 0.07, vol: 0.06 }, { type: 'triangle', f0: 1800, f1: 1300, at: 0.08, dur: 0.07, vol: 0.05 }]);
  S.defineSfx('yip', [{ type: 'triangle', f0: 900, f1: 1300, at: 0, dur: 0.06, vol: 0.07 }, { type: 'triangle', f0: 1100, f1: 1500, at: 0.1, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.4, vol: 0.18, bp: 600, q: 0.6, att: 0.005 }, { type: 'triangle', f0: 200, f1: 90, at: 0, dur: 0.25, vol: 0.08 }]);
  S.defineSfx('croak', [{ type: 'sawtooth', f0: 160, f1: 120, at: 0, dur: 0.12, vol: 0.06 }, { type: 'sawtooth', f0: 170, f1: 120, at: 0.18, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('meow', [{ type: 'triangle', f0: 600, f1: 900, at: 0, dur: 0.15, vol: 0.05 }, { type: 'triangle', f0: 900, f1: 500, at: 0.15, dur: 0.25, vol: 0.05 }]);
  const OWNER = { skin: '#f0c8a0', hair: ['#c8783a', 3], hairStyle: 'pigtails', top: 'dress', c: ['#3a7ae8', 3], iris: 'sp1', bh: 0.9 };

  // ---------- the garden as plain steps, shared by the game and the bot ----------
  const pudSize = (L, p, t) => (L.grow ? Math.min(1.7, 1 + t * 0.045) : 1);
  const inPud = (L, x, y, t, m) => L.pud.some((p) => { const k = pudSize(L, p, t); return ((x - p[0]) / (p[2] * k * m)) ** 2 + ((y - p[1]) / (p[3] * k * m)) ** 2 < 1; });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function flyPos(f, t) { const u = (t - f.t0) / f.dur; return [f.x0 + (f.x1 - f.x0) * u + Math.sin(u * 9 + f.ph) * 10, f.y0 + (f.y1 - f.y0) * u + Math.cos(u * 7 + f.ph) * 8]; }
  // where the puppy wants to go right now
  function target(w) { const p = w.pup;
    if (w.ball && !w.ball.done && !w.ball.dud) return { k: 'ball', x: w.ball.x, y: w.ball.y };
    const near = [], t = w.t;
    w.flies.forEach((f) => { const q = flyPos(f, t); near.push({ k: 'fly', x: q[0], y: q[1] }); });
    if (w.frog && w.frog.st === 'out') near.push({ k: 'frog', x: w.frog.x, y: w.frog.y });
    if (w.cat) near.push({ k: 'cat', x: w.cat.x, y: LY0 - 2 });
    if (p.mode === 'play' && p.timer > 0.4) return null;
    let best = null, bd = 1e9; near.forEach((n) => { const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < bd && d < 110) { bd = d; best = n; } });
    if (best) return best;
    return p.wander ? { k: 'wander', x: p.wander[0], y: p.wander[1] } : null;
  }

  // ---------- painting ----------
  const SKY = ['#5aa0e0', '#6aa8e0', '#5a6a8a', '#7ab0e8'];
  function paintAll(G, w, b, g) {
    const L = w.d;
    // the lawn in mowing stripes with wet glints, flower borders, the path, the shed and the fence along the top
    g.rect(0, 0, WW, WH, '#3a9a3a', (px, py) => { const x = g.wx(px), y = g.wy(py), band = Math.floor((x + 4) / 22) % 2, h = HD.hash(Math.floor(x / 1.5) + Math.floor(y / 1.5) * 151, 3); return h < 0.03 ? 5 : band ? 4 : 3; });
    g.rect(0, 0, WW, 110, SKY[L.sky], 3, 0, 1); for (let k = 0; k < 4; k++) g.ell(20 + k * 46, 30 + (k % 2) * 18, 16, 7, L.sky === 2 ? '#8a94a8' : 'white', L.sky === 2 ? 3 : 4, 0, 1);
    g.rect(0, 80, WW, 34, '#2a7a3a', (px, py) => (g.wy(py) < 86 ? 4 : 3)); for (let k = 0; k < 9; k++) g.ell(10 + k * 21, 84, 13, 9, '#2a7a3a', k % 2 ? 3 : 4);
    g.rect(108, 70, 50, 40, '#c8503a', (px, py) => ((Math.floor(g.wy(py) / 4) % 2) ? 3 : 4)); g.rect(112, 84, 10, 10, '#a8d4f4', 4); g.rect(132, 88, 14, 22, '#7a4a2a', 3); g.poly([[104, 72], [162, 72], [154, 58], [112, 58]], '#5a3a2a', 3);
    g.rect(0, 112, 10, 30, '#8a5a32', 3); g.rect(170, 112, 10, 30, '#8a5a32', 3);
    for (let k = 0; k < 19; k++) { const x = k * 10; if (Math.abs(x + 5 - GATE[0]) < 12) continue; g.rect(x, 116, 8, 26, '#e8d8b8', (px) => (g.wx(px) - x < 2 ? 5 : 4)); g.poly([[x, 116], [x + 8, 116], [x + 4, 112]], '#e8d8b8', 5); }
    g.rect(0, 122, WW, 2, '#c8b898', 3); g.rect(0, 134, WW, 2, '#c8b898', 3); g.rect(GATE[0] - 11, 118, 22, 22, '#7a5a3a', (px, py) => ((Math.floor(g.wx(px) / 3)) % 2 ? 3 : 4));
    // flower borders down the sides and along the bottom
    for (const side of [0, 1]) { const x0 = side ? 172 : 0; g.rect(x0, 140, 8, 150, '#6a4a2a', 3); for (let k = 0; k < 14; k++) { const y = 146 + k * 10, x = x0 + 4; g.ell(x, y, 3, 3, ['#e8303e', '#f4c020', '#ff8ab0', '#9a6ae0'][(k + side) % 4], 4); g.ell(x, y, 1, 1, '#fff0a0', 5); } }
    g.rect(0, 284, WW, 36, '#c8b898', (px, py) => { const x = g.wx(px), y = g.wy(py), row = Math.floor((y - 284) / 10), j = ((x + (row % 2) * 9) % 18 + 18) % 18; return (y - 284) % 10 < 0.8 || j < 0.8 ? 2 : (HD.hash(row * 17 + Math.floor((x + (row % 2) * 9) / 18), 3) < 0.4 ? 4 : 3); });
    // the washing line with a towel
    g.line(14, 106, 100, 100, '#5a5a6a', 3, 0.5); g.rect(40, 103, 12, 10, '#ff8ab0', 4); g.rect(64, 102, 8, 12, '#ffffff', 4);
    if (L.sky === 3) for (let k = 0; k < 16; k++) { const x = k * 11 + 4; g.poly([[x, 112], [x + 6, 112], [x + 3, 117]], ['#e8303e', '#f4c020', '#3a7ae8', '#2ab05a'][k % 4], 4); }
  }

  // ---------- drawing ----------
  function puddle(g, p, k, t) { const rx = p[2] * k, ry = p[3] * k; g.ell(p[0], p[1] + 0.6, rx + 1.4, ry + 1, '#5a3a1a', 2); g.ell(p[0], p[1], rx, ry, '#7a5028', (px, py, nx, ny) => (ny < -0.4 ? 4 : 3));
    g.ell(p[0] - rx * 0.25, p[1] - ry * 0.25, rx * 0.45, ry * 0.32, '#a8c8e0', 4, 0, 0); const r2 = (t * 0.7 + p[0] * 0.01) % 1; g.ell(p[0] + rx * 0.2, p[1] + ry * 0.1, rx * 0.3 * r2 + 1, ry * 0.3 * r2 + 0.5, '#9a7040', 4); }
  function puppy(g0, x, y, sd, mode, t, mud, wag) {
    const Z = 1.45, g = { ell: (cx, cy, rx, ry, r, sh, id, em) => g0.ell(x + (cx - x) * Z, y + (cy - y) * Z, rx * Z, ry * Z, r, sh, id, em), line: (x0, y0, x1, y1, r, sh, wd, id, em) => g0.line(x + (x0 - x) * Z, y + (y0 - y) * Z, x + (x1 - x) * Z, y + (y1 - y) * Z, r, sh, wd * Z, id, em) };
    const run = mode === 'run', bob = run ? Math.abs(Math.sin(t * 16)) * 1.4 : 0, yy = y - bob, fur = mud > 0 ? '#9a6a3a' : 'white';
    g.ell(x, y + 1.6, 9, 2.4, '#2a6a2a', 2);
    for (let k = 0; k < 4; k++) { const lx = x + (k < 2 ? -4 : 3.6) * 1 + (k % 2) * 1.4, ph = run ? Math.sin(t * 16 + k * 1.7) * 2 : 0; g.line(lx, yy + 1, lx + ph * 0.6, y + 1.2, fur, 4, 1.6); }
    for (let k = 0; k < 7; k++) { const a = k / 7 * TAU; g.ell(x + Math.cos(a) * 3.6 - sd * 0.6, yy - 4 + Math.sin(a) * 2.2, 3, 2.6, fur, (px, py, nx, ny) => (ny < -0.3 ? 5 : 4)); }
    const tw = Math.sin(t * (wag ? 22 : 8)) * 2; g.ell(x - sd * 7, yy - 6 + tw * 0.3, 2.2, 2.2, fur, 5); g.ell(x - sd * 8 + tw * 0.4, yy - 8, 1.6, 1.6, fur, 5);
    const hx = x + sd * 6, hy = yy - 8; g.ell(hx, hy, 3.6, 3.4, fur, (px, py, nx, ny) => (ny < -0.2 ? 5 : 4)); g.ell(hx - sd * 2.4, hy + 0.6, 1.8, 3, fur, 3); g.ell(hx + sd * 2.6, hy + 1, 1.6, 1.2, fur, 4);
    g.ell(hx + sd * 3.8, hy + 0.8, 0.8, 0.7, 'ink', 0); g.ell(hx + sd * 1.4, hy - 0.6, 0.6, 0.7, 'ink', 0); g.ell(hx - sd * 0.6, hy - 3.2, 1.4, 0.9, '#ff5aa0', 4); g.ell(hx - sd * 0.6 + 1.4, hy - 3.4, 1.2, 0.9, '#ff5aa0', 4);
    if (mud > 0) for (let k = 0; k < 8; k++) g.ell(x - 6 + HD.hash(k, 3) * 14, yy - 9 + HD.hash(k, 5) * 9, 1.6, 1.2, '#5a3a1a', 3);
  }
  function bfly(g, x, y, t, c) { const f = Math.abs(Math.sin(t * 18)); g.ell(x - 2 * f, y, 2 * f + 0.4, 1.6, c, 4, 0, 1); g.ell(x + 2 * f, y, 2 * f + 0.4, 1.6, c, 4, 0, 1); g.rect(x - 0.3, y - 1, 0.6, 2.4, 'ink', 1); }

  Stage.run({
    slug: 'clean-puppy', title: 'CLEAN PUPPY', lives: 3, world: { W: WW, H: WH }, scales: [KP], levels: LV, timeMsg: 'TOO LATE',
    hint: { type: 'tap', x: 260, y: 400 }, uiColors: { edge: '#ff5aa0', text: '#ffffff', panel: 'rgba(30, 60, 40, 0.9)', dim: '#8aa88a' },
    camera: () => ({ x: WW / 2, y: WH / 2, k: KP }), establish: () => ({ x: WW / 2, y: WH / 2, k: KP }),
    setup(G) { return { pup: { x: 90, y: 230, sd: 1, mode: 'sniff', timer: 1, mud: 0, wander: null }, flies: [], ball: null, t: 0 }; },
    level(G, w, n) { const L = LV[n - 1]; w.d = L; w.n = n; G.goal = 1; G.limit = L.time; w.t = 0; w.pup = { x: 90, y: 196, sd: 1, mode: 'sniff', timer: 1.2, mud: 0, wander: null, ex: 0 }; w.flies = []; w.ball = null; w.nextFly = 1.4; w.frog = null; w.nextFrog = 3; w.cat = null; w.nextCat = 2.5; w.drops = []; w.won = false; w.throwT = 0;
      G.mood.night = 0; G.mood.hour = HD.hourKeys(L.sky === 2 ? 0.55 : 0.45, 'day'); G.mood.dim = 0; G.mood.warmLut = 'normal'; G.repaint(); },
    stars(G, w) { return 1 + (G.hurtLv === 0 ? 1 : 0) + (G.hurtLv <= 1 ? 1 : 0); },
    paint(G, w, b, g, s) { paintAll(G, w, b, g); },

    // ---------- the play ----------
    update(G, w, dt) {
      const L = w.d, I = G.in, p = w.pup; if (G.punch || w.won) return; w.t += DT; w.throwT -= DT; p.ex -= DT;
      w.drops.forEach((d) => { d.x += d.vx * DT; d.y += d.vy * DT; d.vy += 200 * DT; d.life -= DT; }); w.drops = w.drops.filter((d) => d.life > 0);
      // a tap: the owner throws a ball to that spot on the lawn
      if (G.mode === 'play' && I.pressed) { const x = clamp(I.wx, LX0, LX1), y = clamp(I.wy, LY0, LY1), lb = w.lastBall, dud = Math.hypot(x - p.x, y - p.y) < 22 || (lb && w.t - lb.t < 3 && Math.hypot(x - lb.x, y - lb.y) < 30);
        w.ball = { x, y, t: 0, done: false, dud, x0: OWN[0], y0: OWN[1] - 18 }; if (!dud) w.lastBall = { x, y, t: w.t }; else { w.yawn = 0.9; } w.throwT = 0.35; G.sfx('throw'); }
      if (w.ball && !w.ball.done) { w.ball.t += DT; if (w.ball.dud && w.ball.t > 1.2) w.ball.done = true; } w.yawn = (w.yawn || 0) - DT;
      // the things that move: butterflies, the frog by a puddle, the cat on the fence
      w.nextFly -= DT; if (w.nextFly <= 0) { const sd = G.rand() < 0.5 ? -1 : 1, y0 = LY0 + 10 + G.rand() * 110; w.flies.push({ t0: w.t, dur: 4.2, x0: sd < 0 ? LX0 - 6 : LX1 + 6, y0, x1: sd < 0 ? LX1 + 6 : LX0 - 6, y1: clamp(y0 + (G.rand() - 0.5) * 80, LY0, LY1), ph: G.rand() * 6, c: ['#ffd23a', '#ff8ab0', '#8ad0ff'][Math.floor(G.rand() * 3)] }); w.nextFly = L.fly * (0.8 + G.rand() * 0.4); }
      w.flies = w.flies.filter((f) => w.t - f.t0 < f.dur);
      if (L.frog) { if (!w.frog) { w.nextFrog -= DT; if (w.nextFrog <= 0) { const pd = L.pud[1 + Math.floor(G.rand() * (L.pud.length - 1))], sd = G.rand() < 0.5 ? -1 : 1; w.frog = { st: 'out', x: pd[0] + sd * (pd[2] + 4), y: pd[1], pd, t: 0 }; G.sfx('croak'); } }
        else { w.frog.t += DT; if (w.frog.st === 'out' && (Math.hypot(p.x - w.frog.x, p.y - w.frog.y) < 22 || w.frog.t > 3.6)) { w.frog.st = 'in'; w.frog.t = 0; G.sfx('splash'); } if (w.frog.st === 'in') { w.frog.x += (w.frog.pd[0] - w.frog.x) * Math.min(1, DT * 8); if (w.frog.t > 0.5) { w.frog = null; w.nextFrog = 3 + G.rand() * 2; } } } }
      if (L.cat) { if (!w.cat) { w.nextCat -= DT; if (w.nextCat <= 0) { const sd = G.rand() < 0.5 ? -1 : 1; w.cat = { x: sd < 0 ? -6 : WW + 6, v: -sd * 22 }; G.sfx('meow'); } }
        else { w.cat.x += w.cat.v * DT; if (w.cat.x < -10 || w.cat.x > WW + 10) { w.cat = null; w.nextCat = 4 + G.rand() * 2; } } }
      // the puppy: dashes at what it wants; a splash in any puddle
      if (p.mode === 'mud') { p.timer -= DT; if (p.timer <= 0) { p.mode = 'sniff'; p.timer = 0.4; p.mud = 0; p.wander = null; for (let k = 0; k < 40 && inPud(L, p.x, p.y, w.t, 1.3); k++) { const pd = L.pud.reduce((a, q) => (Math.hypot(p.x - q[0], p.y - q[1]) < Math.hypot(p.x - a[0], p.y - a[1]) ? q : a)), dx = p.x - pd[0], dy = p.y - pd[1], d = Math.hypot(dx, dy) || 1; p.x = clamp(p.x + dx / d * 2, LX0, LX1); p.y = clamp(p.y + dy / d * 2, LY0, LY1); } } }
      else { const tg = target(w);
        if (p.mode === 'play') { p.timer -= DT; if (p.timer <= 0) { p.mode = 'sniff'; p.timer = 0.3; } }
        else if (p.mode === 'sniff') { p.timer -= DT; if (p.timer <= 0 || (tg && tg.k !== 'wander')) { p.mode = 'run'; if (!tg || tg.k === 'wander') p.wander = [LX0 + 12 + G.rand() * (LX1 - LX0 - 24), LY0 + 10 + G.rand() * (LY1 - LY0 - 20)]; } }
        if (p.mode === 'run') { const t2 = target(w) || { k: 'wander', x: p.x, y: p.y }; if (t2.k !== p.lastK && t2.k !== 'wander' && t2.k !== 'ball') { p.ex = 0.6; G.sfx('yip'); } p.lastK = t2.k;
          const dx = t2.x - p.x, dy = t2.y - p.y, d = Math.hypot(dx, dy);
          if (d < 2.5) { if (t2.k === 'ball') { p.mode = 'play'; p.timer = PLAY; w.ball.done = true; G.sfx('squeak'); } else if (t2.k === 'wander') { p.mode = 'sniff'; p.timer = 0.7; p.wander = null; } }
          else { const st = Math.min(d, SPD * DT); p.x += dx / d * st; p.y += dy / d * st; if (Math.abs(dx) > 0.5) p.sd = dx > 0 ? 1 : -1; } }
        p.x = clamp(p.x, LX0, LX1); p.y = clamp(p.y, LY0 - 4, LY1);
        if (inPud(L, p.x, p.y, w.t, 0.9)) { p.mode = 'mud'; p.timer = 1.6; p.mud = 1; w.ball = null; G.sfx('splash'); G.shake(3, 0.25); for (let k = 0; k < 18; k++) { const a = -Math.PI * G.rand(); w.drops.push({ x: p.x, y: p.y - 4, vx: Math.cos(a) * 50, vy: Math.sin(a) * 70, life: 0.8 }); } G.hurt('SPLASH!'); } }
      if (w.t >= L.dur && G.mode === 'play' && p.mode !== 'mud') { w.won = true; G.add(Math.round(200 * G.level * (G.lives / 3) + 300 * G.level), 90, 200); G.callout('SHOW TIME!', 'gold'); G.gain(1); }
    },

    // ---------- the picture, every frame ----------
    draw(G, w, g, b) {
      const L = w.d, p = w.pup, t = G.t;
      L.pud.forEach((pd) => puddle(g, pd, pudSize(L, pd, w.t), t));
      if (L.grow) for (let k = 0; k < 40; k++) { const x = (HD.hash(k, 7) * 190 + t * 20) % 186 - 3, y = (HD.hash(k, 9) * 320 + t * 220) % 320; g.line(x, y, x - 0.8, y + 4, '#c8d8f0', 4, 0.5, 0, 1); }
      if (w.frog) { const f = w.frog, up = f.st === 'in' ? Math.min(1, f.t * 3) : 0; if (up < 1) { g.ell(f.x, f.y - 2, 4 * (1 - up * 0.5), 3 * (1 - up * 0.5), '#3ab03a', (px, py, nx, ny) => (ny < -0.2 ? 5 : 3)); g.ell(f.x - 1.6, f.y - 4.4, 1, 1, '#f4f4c0', 5); g.ell(f.x + 1.6, f.y - 4.4, 1, 1, '#f4f4c0', 5); g.ell(f.x - 1.6, f.y - 4.4, 0.45, 0.45, 'ink', 0); g.ell(f.x + 1.6, f.y - 4.4, 0.45, 0.45, 'ink', 0); } }
      if (w.cat) { const c = w.cat, sd = Math.sign(c.v), x = c.x, y = 112, st = Math.sin(t * 10); g.ell(x, y, 6, 2.6, '#e8902a', 4); g.ell(x + sd * 6, y - 2, 3, 2.8, '#e8902a', 4); g.poly([[x + sd * 4.6, y - 4], [x + sd * 5.8, y - 7], [x + sd * 6.8, y - 4]], '#e8902a', 3); g.poly([[x + sd * 6.6, y - 4], [x + sd * 7.6, y - 7], [x + sd * 8.4, y - 4]], '#e8902a', 3); g.line(x - sd * 6, y - 1, x - sd * 10, y - 6 + st, '#e8902a', 3, 1.2); g.ell(x + sd * 7.4, y - 2.2, 0.6, 0.6, 'ink', 0); }
      w.flies.forEach((f) => { const q = flyPos(f, w.t); bfly(g, q[0], q[1], t + f.ph, f.c); });
      if (w.ball && !w.ball.done) { const e = Math.min(1, w.ball.t / 0.4), x = w.ball.x0 + (w.ball.x - w.ball.x0) * e, y = w.ball.y0 + (w.ball.y - w.ball.y0) * e - Math.sin(e * Math.PI) * 26; if (e >= 1) g.ell(x, y + 1, 2.4, 0.8, '#2a6a2a', 2); g.ell(x, y, 2.2, 2.2, '#e8303e', (px, py, nx, ny) => (nx < -0.2 && ny < -0.2 ? 5 : 4)); g.rect(x - 2, y - 0.3, 4, 0.6, 'white', 5); }
      puppy(g, p.x, p.y, p.sd, p.mode, t, p.mud, p.mode === 'play');
      if (p.mode === 'play') g.ell(p.x + p.sd * 13.4, p.y - 10, 2.6, 2.6, '#e8303e', 4);
      if (p.ex > 0) { g.rect(p.x - 1.2, p.y - 30, 2.4, 7, '#ffffff', 5, 0, 1); g.rect(p.x - 1.2, p.y - 21.4, 2.4, 2.4, '#ffffff', 5, 0, 1); }
      if (w.yawn > 0) { g.rect(p.x - 9, p.y - 31, 18, 7, 'white', 5, 0, 1); HD.btext(b, 'MEH', g.X(p.x), g.Y(p.y - 30.2), '#5a7a5a', 1, 'c'); }
      w.drops.forEach((d) => g.ell(d.x, d.y, 1.2, 1, '#7a5028', 4));
      // the owner at the bottom, throwing
      { const md = p.mode === 'mud' ? 'fear' : w.won ? 'smile' : 'hope', thr = w.throwT > 0; PP.draw(b, g.X(OWN[0]), g.Y(OWN[1] + 24), OWNER, { K: 2.6, id: G.id(), expr: md, side: 1, back: true, arms: thr ? [[0.4, 0.5], [2.8, 0.2]] : p.mode === 'mud' ? [[2.6, 2.6], [2.6, 2.6]] : [[0.4, 0.5], [0.5, 0.6]] }); g.ell(OWN[0] - 9, OWN[1] - 6, 3, 3, '#f4c020', 4); g.ell(OWN[0] - 9, OWN[1] - 6, 1.4, 1.4, '#e8303e', 4); }
    },
    hud(G, w, ui) {
      const L = w.d; ui.big(String(G.score), 10, 6, 16, '#ffffff', '#ffd0e0', 'l');
      for (let i = 0; i < 3; i++) { const x = 312 + i * 15, on = i < G.lives, rows = ['0110110', '1111111', '1111111', '0111110', '0011100', '0001000']; rows.forEach((row, j) => [...row].forEach((c, k) => { if (c === '1') ui.px(x + k * 2 - 1, 8 + j * 2, 2, 2, on ? (j < 2 && k > 0 && k < 3 ? '#ffb0a8' : '#ff4a5a') : '#3a3a50'); })); }
      const left = Math.max(0, Math.ceil(L.dur - w.t)); ui.box(110, 26, 140, 30, 'rgba(30, 60, 40, 0.88)', '#ff5aa0'); ui.text('SHOW IN', 180, 31, '#ffd0e0'); ui.big('0:' + String(left).padStart(2, '0'), 180, 40, 14, '#ffffff', '#ff5aa0');
      ui.text(L.name, 180, 624, '#ffffff');
      if (G.mode === 'play' && G.level === 1 && G.rt < 9) { ui.box(30, 160, 300, 34, 'rgba(30, 60, 40, 0.92)', '#ff5aa0'); ui.text('TAP THE LAWN TO THROW HER BALL', 180, 166, '#ffffff'); ui.text('KEEP HER DASHES OUT OF THE MUD', 180, 180, '#ffd0e0'); }
    },
    clearPanel(G, w, ui) { const n = Math.min(G.levels, G.level + 1), d = LV[n - 1]; ui.box(40, 230, 280, 150, 'rgba(30, 60, 40, 0.92)', '#ff5aa0');
      ui.text('STILL WHITE!', 180, 244, '#ff8ac0'); for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.2) ui.star(150 + q * 30, 262, q < G.lastStars, true);
      ui.text('NEXT', 180, 300, '#ffd0e0'); ui.big(d.name, 180, 314, d.name.length > 12 ? 16 : 22, '#ffffff', '#ff5aa0'); ui.text(d.line, 180, 352, '#ffd0e0'); },
    titlePanel(G, w, ui) { ui.box(30, 230, 300, 170, 'rgba(30, 60, 40, 0.9)', '#ff5aa0');
      ui.big('CLEAN PUPPY', 180, 246, 28, '#ffffff', '#ff5aa0'); ui.text('THE DOG SHOW IS IN AN HOUR', 180, 282, '#ffd0e0');
      ui.text('TAP THE LAWN TO THROW HER BALL', 180, 304, '#ffffff'); ui.text('AND KEEP HER OUT OF THE MUD', 180, 318, '#ffffff');
      if (Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO PLAY', 180, 356, '#ffffff'); const n = Math.min(G.save.open, LV.length); ui.text(n + ': ' + LV[n - 1].name, 180, 374, '#ffd0e0'); },
    endPanel(G, w, ui) { if (G.modeT < 0.5) return; ui.box(40, 230, 280, 170, 'rgba(30, 60, 40, 0.92)', '#ff5aa0');
      ui.big(G.won ? 'BEST IN SHOW' : 'MUDDY PUP', 180, 250, 22, '#ffffff', G.won ? '#ff5aa0' : '#a8b8a0'); ui.text(G.won ? 'WHITE AS SNOW AT EVERY SHOW' : 'NO SHOW TODAY', 180, 294, '#ffd0e0'); ui.text('SCORE ' + G.score, 180, 314, '#ffffff');
      const all = G.save.lv.reduce((a, L) => a + (L ? L.stars : 0), 0); ui.text('STARS ' + all + ' OF ' + LV.length * 3, 180, 330, '#ff5aa0'); if (G.modeT > 1.4 && Math.floor(G.t * 2) % 2 === 0) ui.text('TAP TO GO ON', 180, 370, '#ffffff'); },
    observe(G, w) { return { lv: G.level, punch: !!G.punch || w.won, w: w }; },
    intended(o, f) {
      if (o.punch || f % 2) return { down: false };
      const w = o.w, L = LV[o.lv - 1], p = w.pup; if (p.mode === 'mud' || (w.ball && !w.ball.done && !w.ball.dud)) return { down: false }; const lb = w.lastBall;
      // follow its next second and a half exactly: who it will chase and where that takes it
      const sim = () => { const q = { x: p.x, y: p.y }, save = { mode: p.mode, timer: p.timer, x: p.x, y: p.y }; let bad = false; const t0 = w.t;
        for (let i = 0; i < 90 && !bad; i++) { const tt = t0 + i * DT; let tg = null;
          if (p.mode === 'play' && save.timer - i * DT > 0.4) tg = null; else { const near = []; w.flies.forEach((fl) => { if (tt - fl.t0 < fl.dur) { const z = flyPos(fl, tt); near.push(z); } }); if (w.frog && w.frog.st === 'out') near.push([w.frog.x, w.frog.y]); if (w.cat) near.push([w.cat.x + w.cat.v * i * DT, LY0 - 2]);
            let bd = 1e9; near.forEach((n) => { const d = Math.hypot(n[0] - q.x, n[1] - q.y); if (d < bd && d < 110) { bd = d; tg = n; } }); if (!tg && p.wander) tg = p.wander; }
          if (tg) { const dx = tg[0] - q.x, dy = tg[1] - q.y, d = Math.hypot(dx, dy); if (d > 2.5) { const st = Math.min(d, SPD * DT); q.x += dx / d * st; q.y += dy / d * st; } }
          if (inPud(L, q.x, q.y, tt, 1.3)) bad = true; }
        return bad; };
      if (!sim()) return { down: false };
      // throw it somewhere close whose straight dash is dry
      let best = null, bs = -1e9;
      for (let k = 0; k < 16; k++) for (const dist of [22, 32, 42]) { const a = k / 16 * TAU, cx = clamp(p.x + Math.cos(a) * dist, LX0 + 6, LX1 - 6), cy = clamp(p.y + Math.sin(a) * dist, LY0 + 8, LY1 - 4); let ok = true, mn = 1e9;
        const dx = cx - p.x, dy = cy - p.y, d = Math.hypot(dx, dy) || 1; for (let s2 = 0; s2 <= d; s2 += 2) { const x = p.x + dx / d * s2, y = p.y + dy / d * s2; if (inPud(L, x, y, w.t + 1.5, 1.45)) { ok = false; break; } }
        if (!ok || inPud(L, cx, cy, w.t + 2.5, 1.9) || Math.hypot(cx - p.x, cy - p.y) < 24 || (lb && w.t - lb.t < 3.2 && Math.hypot(cx - lb.x, cy - lb.y) < 33)) continue; L.pud.forEach((pd) => { mn = Math.min(mn, Math.hypot(cx - pd[0], cy - pd[1]) - pd[2] * pudSize(L, pd, w.t + 2.5)); }); const sc = mn - Math.abs(dist - 30) * 0.15 - (w.cat ? Math.max(0, 40 - (cy - LY0)) : 0);
        if (sc > bs) { bs = sc; best = [cx, cy]; } }
      if (!best) return { down: false };
      return { down: true, x: best[0] * KP, y: best[1] * KP };
    },
  });
})();
