// Rocket Snail (Invented Worlds, rank #5, built fourth, 13 Dec 2026): Shelly's shell is a rocket that burns her own slime. On the ground
// she crawls, slowly, and sticks to anything (up walls too); hold to burn and she flies, fast, the way her nozzle points. Slime is fuel
// and life at once: dew and wet things give it back, the sun takes it. Cross the garden to the lettuce. Look: games/rocket-snail/look.md.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, S = window.Studio, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, R = 7, GRAV = 420, THR = 820, ANG = -1.12, VMX = 310, CRAWL = 15, BURN = 22, DRAIN = 0.8, DEW = 25, WET = 24, SZ = 1.6;
  const TX = Math.cos(ANG), TY = Math.sin(ANG);

  // ---------- the five gardens: solids [x, y, w, h, kind] (she sticks to tops and to left sides), water [x0, x1, y], dew, wet places ----------
  const lawn = (x0, x1, y, Hh) => [x0, y, x1 - x0, Hh - y, 'lawn'];
  const LV = [
    { name: 'MORNING LAWN', hour: 0, W: 2300, H: 1100, par: 34, goal: [2060, 800], start: [70, 800],
      solids: [lawn(0, 2300, 800, 1100), [300, 760, 76, 40, 'brick'], [560, 716, 70, 84, 'pot'], [830, 704, 96, 96, 'can'], [1170, 676, 64, 124, 'wall'], [1480, 744, 120, 56, 'rock'], [1760, 708, 76, 92, 'pot']],
      dew: [[190, 788], [470, 788], [596, 704], [740, 788], [1000, 788], [1202, 664], [1380, 788], [1540, 732], [1700, 788], [1798, 696], [1960, 788]], wet: [], deco: [[150, 'daisy'], [420, 'tulip'], [700, 'daisy'], [1080, 'tulip'], [1330, 'daisy'], [1650, 'tulip'], [1920, 'daisy']] },
    { name: 'THE POND', hour: 1, W: 2500, H: 1100, par: 38, goal: [2260, 800], start: [70, 800],
      solids: [lawn(0, 720, 800, 1100), [340, 728, 70, 72, 'pot'], [840, 830, 88, 10, 'pad'], [1030, 756, 76, 84, 'rock'], [1200, 830, 88, 10, 'pad'], [1370, 830, 88, 10, 'pad'], lawn(1530, 2500, 800, 1100), [1780, 748, 150, 52, 'log'], [2040, 716, 70, 84, 'pot']],
      water: [[720, 1530, 836]], dew: [[220, 788], [374, 716], [600, 788], [884, 822], [1068, 744], [1244, 822], [1414, 822], [1660, 788], [1855, 736], [2075, 704], [2200, 788]], wet: [], deco: [[120, 'daisy'], [520, 'tulip'], [700, 'reed'], [1580, 'reed'], [1700, 'daisy'], [2180, 'tulip']] },
    { name: 'THE GREENHOUSE', hour: 2, W: 1500, H: 1200, par: 40, goal: [1250, 464], start: [70, 1000], heat: 1.8, glass: true,
      solids: [lawn(0, 1500, 1000, 1200), [0, 0, 24, 1000, 'frame'], [1476, 0, 24, 1000, 'frame'], [0, 0, 1500, 120, 'roof'], [190, 884, 260, 12, 'shelf'], [480, 780, 260, 12, 'shelf'], [770, 676, 240, 12, 'shelf'], [1070, 572, 170, 12, 'shelf'], [1190, 464, 286, 14, 'ledge'],
        [300, 848, 56, 36, 'tray'], [580, 744, 56, 36, 'tray'], [860, 640, 56, 36, 'tray']], pipes: [[250, 1476, 1000]],
      dew: [[150, 988], [250, 872], [420, 872], [530, 768], [700, 768], [800, 664], [960, 664], [1100, 560], [1210, 560], [1240, 452]], wet: [[520, 700, 70, 80], [1100, 488, 60, 84], [100, 900, 60, 100]], deco: [] },
    { name: 'THE THRUSH', hour: 3, W: 2500, H: 1100, par: 40, goal: [2280, 800], start: [70, 800], thrush: [260, 2160],
      solids: [lawn(0, 2500, 800, 1100), [300, 700, 84, 100, 'pot'], [650, 640, 34, 160, 'pillar'], [608, 618, 118, 22, 'bath'], [990, 660, 96, 140, 'pots'], [1330, 690, 104, 110, 'bucket'], [1660, 708, 130, 92, 'rock'], [1990, 680, 84, 120, 'pot']],
      dew: [[160, 788], [342, 688], [667, 606], [1038, 648], [1382, 678], [1725, 696], [2032, 668], [2200, 788]], wet: [[618, 604, 98, 16]], deco: [[200, 'tulip'], [520, 'daisy'], [880, 'daisy'], [1220, 'tulip'], [1560, 'daisy'], [1880, 'tulip'], [2160, 'daisy']] },
    { name: 'THE VEGETABLE PATCH', hour: 4, W: 2900, H: 1100, par: 48, goal: [2560, 690], start: [70, 800], hog: [1560, 1990],
      solids: [lawn(0, 2900, 800, 1100), [420, 598, 30, 202, 'fence'], [700, 756, 84, 44, 'cabbage'], [880, 756, 84, 44, 'cabbage'], [1060, 756, 84, 44, 'cabbage'], [2040, 728, 110, 72, 'cabbage'], [2400, 690, 360, 110, 'heap']],
      hot: [[1180, 1500]], dew: [[180, 788], [380, 788], [600, 788], [742, 744], [922, 744], [1102, 744], [1530, 788], [1800, 788], [2095, 716], [2300, 788], [2480, 678]], wet: [], deco: [[160, 'tulip'], [560, 'daisy'], [1640, 'tulip'], [1900, 'daisy'], [2280, 'tulip']] },
  ];
  LV.forEach((L) => { L.heat = L.heat || 1; L.water = L.water || []; L.hot = L.hot || []; L.pipes = L.pipes || []; });
  const prog = (L, x, y) => (L.glass ? (L.H - y) * 2 + x * 0.25 : x);      // how far along the garden a place is (the greenhouse goes up)

  // ---------- sounds ----------
  S.defineSfx('burn', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.12, bp: 1600, q: 0.7 }, { type: 'sawtooth', f0: 520, f1: 640, at: 0, dur: 0.1, vol: 0.03 }]);
  S.defineSfx('stick', [{ type: 'triangle', f0: 880, f1: 520, at: 0, dur: 0.07, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.08, bp: 2400, q: 1.5 }]);
  S.defineSfx('dew', [{ type: 'triangle', f0: 1568, f1: 2093, at: 0, dur: 0.07, vol: 0.07 }, { type: 'triangle', f0: 2637, f1: 2637, at: 0.05, dur: 0.08, vol: 0.04 }]);
  S.defineSfx('bonk', [{ type: 'square', f0: 420, f1: 200, at: 0, dur: 0.1, vol: 0.08 }, { type: 'noise', at: 0, dur: 0.06, vol: 0.1, bp: 900, q: 1 }]);
  S.defineSfx('plop', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.24, bp: 1800, q: 0.7 }, { type: 'triangle', f0: 700, f1: 1400, at: 0, dur: 0.12, vol: 0.06 }]);
  S.defineSfx('peck', [{ type: 'square', f0: 1400, f1: 900, at: 0, dur: 0.05, vol: 0.08 }, { type: 'square', f0: 1400, f1: 900, at: 0.08, dur: 0.05, vol: 0.08 }]);
  S.defineSfx('chirp', [{ type: 'triangle', f0: 2400, f1: 3200, at: 0, dur: 0.08, vol: 0.06 }, { type: 'triangle', f0: 3000, f1: 2200, at: 0.1, dur: 0.1, vol: 0.05 }]);
  S.defineSfx('fizz', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.14, bp: 3400, q: 1, att: 0.1 }]);
  S.defineSfx('party', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.1, bp: 2800, q: 0.6, att: 0.1 }, ...[784, 988, 1175, 1568].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.09, dur: 0.12, vol: 0.06 }))]);

  // ---------- the flight: one step of the rules, shared by the game and the planner ----------
  function airStep(L, q, hold, dt) {      // q: { x, y, vx, vy }; returns null, or what she met: { k: 'top'|'wall'|'water', i }
    if (hold) { q.vx += TX * THR * dt; q.vy += TY * THR * dt; } q.vy += GRAV * dt; if (!hold) q.vx *= 1 - 0.25 * dt;
    const sp = Math.hypot(q.vx, q.vy); if (sp > VMX) { q.vx *= VMX / sp; q.vy *= VMX / sp; }
    const px = q.x, py = q.y; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.x < R) { q.x = R; q.vx = 0; } if (q.x > L.W - R) { q.x = L.W - R; q.vx = 0; }
    for (let i = 0; i < L.solids.length; i++) { const o = L.solids[i]; if (q.x < o[0] - R || q.x > o[0] + o[2] + R || q.y < o[1] - R || q.y > o[1] + o[3] + R) continue;
      if (o[4] === 'frame' || o[4] === 'roof') { if (o[4] === 'roof') { q.y = o[1] + o[3] + R; q.vy = Math.abs(q.vy) * 0.2; } else { q.x = px < o[0] ? o[0] - R : o[0] + o[2] + R; q.vx = -q.vx * 0.3; } return { k: 'bonk', i }; }      // glass and its frame: nothing to stick to
      if (py <= o[1] - R + 0.5 && q.vy >= 0) { q.y = o[1] - R; return { k: L.pipes.some(([a, b, y]) => q.x > a && q.x < b && Math.abs(o[1] - y) < 1) ? 'pipe' : 'top', i }; }
      if (px <= o[0] - R + 0.5 && q.vx > 0) { q.x = o[0] - R; return { k: 'wall', i }; }
      if (py >= o[1] + o[3] + R - 0.5) { q.y = o[1] + o[3] + R; q.vy = Math.abs(q.vy) * 0.2; return { k: 'bonk', i }; }
      if (px >= o[0] + o[2] + R - 0.5) { q.x = o[0] + o[2] + R; q.vx = 0; return { k: 'bonk', i }; }
      q.y = o[1] - R; return { k: 'top', i }; }
    for (const [x0, x1, wy] of L.water) if (q.x > x0 && q.x < x1 && q.y > wy) return { k: 'water' };
    if (q.y > L.H) return { k: 'water' };
    return null;
  }
  // what she would land on after burning for t seconds from here (the planner's look ahead)
  function sim(L, x, y, vx, vy, t, maxT) {
    const q = { x, y, vx, vy }, dt = 1 / 60; let f = 0;
    for (; f < maxT * 60; f++) { const r = airStep(L, q, f * dt < t, dt); if (r && r.k !== 'bonk') return { k: r.k, i: r.i, x: q.x, y: q.y, t: f * dt }; }
    return { k: 'none', x: q.x, y: q.y, t: maxT };
  }

  // ---------- the world ----------
  function setup(G) { return { t: 0, sn: null, dew: [], parts: [], trail: [], startT: 0, demoOver: false, done: false }; }
  function level(G, w, n) {
    const L = LV[n - 1]; w.L = L; G.goal = 1; G.limit = 90; w.done = false; w.startT = 0; w.parts = []; w.trail = []; w.winT = 0;
    w.dew = L.dew.map(([x, y], i) => ({ x, y, ph: i * 1.3, gone: false }));
    const s0 = startAt(L, L.start[0], L.start[1]); w.sn = { x: s0.x, y: s0.y, vx: 0, vy: 0, st: 'top', i: s0.i, slime: 100, hold: false, burnT: 0, dead: 0, why: '', face: 'calm', bonkT: 0, ang: 0, walk: 0, flame: 0, safe: { x: s0.x, i: s0.i }, airT: 0 };
    w.bird = L.thrush ? { x: L.thrush[0] + 400, st: 'look', t: 0, dir: -1, hop: 0, peck: 0, see: 0 } : null;
    w.hog = L.hog ? { x: L.hog[0], dir: 1, walk: 0 } : null;
    G.repaint();
  }
  function startAt(L, x, y0) { let best = null; L.solids.forEach((o, i) => { if (x >= o[0] && x <= o[0] + o[2] && o[1] >= y0 - 2 && (best === null || o[1] < L.solids[best][1])) best = i; }); const o = L.solids[best]; return { x, y: o[1] - R, i: best }; }
  function die(G, w, why) { const s = w.sn; if (s.dead > 0 || w.done) return; s.dead = 1.4; s.why = why; s.vx = s.vy = 0; s.hold = false;
    if (why === 'SPLASH!') { G.sfx('plop'); for (let i = 0; i < 14; i++) w.parts.push({ x: s.x, y: s.y, vx: G.rnd(-60, 60), vy: G.rnd(-160, -60), life: 0.8, c: '#bfe6ff', g: 400 }); }
    else if (why === 'DRIED UP!' || why === 'TOO HOT!') G.sfx('fizz'); else G.sfx('peck');
    if (G.mode === 'play') G.hurt(why); else w.demoOver = true; }
  function respawn(G, w) { const s = w.sn, L = w.L, o = L.solids[s.safe.i]; s.x = clamp(s.safe.x, o[0] + 2, o[0] + o[2] - 2); s.y = o[1] - R; s.i = s.safe.i; s.st = 'top'; s.vx = s.vy = 0; s.slime = 100; s.dead = 0; w.trail = [];
    if (w.bird) { w.bird.x = clamp(s.x + 420, L.thrush[0], L.thrush[1]); w.bird.st = 'look'; } if (w.hog) w.hog.x = s.x < L.hog[0] ? L.hog[1] : L.hog[0]; }
  const onLawn = (w) => { const s = w.sn; return s.st === 'top' && w.L.solids[s.i][4] === 'lawn'; };

  function update(G, w, dt) {
    const L = w.L, s = w.sn, I = G.in; w.t += dt; w.startT += dt; if (!s) return;
    stepBits(G, w, dt);
    if (s.dead > 0) { s.dead -= dt; if (s.dead <= 0) respawn(G, w); return; }
    if (w.done) { w.winT += dt; return; }
    const want = (I.down || I.right) && s.slime > 0;
    // the slime: the sun takes it, a burn takes a lot, dew and wet places give it back
    const hot = s.st === 'top' && L.hot.some(([a, b]) => s.x > a && s.x < b) ? 4 : 1;
    s.slime -= DRAIN * L.heat * hot * dt; if (want) s.slime -= BURN * dt;
    for (const z of L.wet) if (s.x > z[0] && s.x < z[0] + z[2] && s.y > z[1] && s.y < z[1] + z[3]) s.slime += WET * dt;
    for (const d of w.dew) if (!d.gone && Math.hypot(d.x - s.x, d.y - s.y) < 14) { d.gone = true; s.slime += DEW; G.sfx('dew'); for (let k = 0; k < 8; k++) w.parts.push({ x: d.x, y: d.y, vx: G.rnd(-50, 50), vy: G.rnd(-70, 10), life: 0.5, c: '#d8f4ff', g: 200 }); }
    s.slime = Math.min(100, s.slime); if (s.slime <= 0) { s.slime = 0; die(G, w, hot > 1 ? 'TOO HOT!' : 'DRIED UP!'); return; }
    s.hold = want; s.flame = want ? Math.min(1, s.flame + dt * 10) : Math.max(0, s.flame - dt * 6);
    if (want && s.st === 'wall') { const o = L.solids[s.i]; s.vy = Math.max(s.vy - 900 * dt, -230); s.y += s.vy * dt; s.x = o[0] - R; if (s.y < o[1] - R) { s.st = 'air'; s.vx = 70; s.airT = 0; } }      // a burn on a wall: up it like a rocket, and off the top
    else if (want && s.st !== 'air') { s.st = 'air'; s.vx = 0; s.vy = 0; s.airT = 0; G.sfx('burn'); }
    if (!want && s.st === 'wall') s.vy = 0;
    if (want && w.t % 0.11 < dt) { G.sfx('burn'); }
    if (s.st === 'air') {
      s.airT += dt; for (let k = 0; k < 3; k++) { const r = airStep(L, s, want, dt / 3); if (!r) continue;
        if (r.k === 'water') { die(G, w, 'SPLASH!'); return; } if (r.k === 'pipe') { die(G, w, 'TOO HOT!'); return; }
        if (r.k === 'bonk') { s.bonkT = 0.6; G.sfx('bonk'); continue; }
        s.st = r.k; s.i = r.i; s.vx = s.vy = 0; G.sfx('stick'); const o = L.solids[r.i]; if (r.k === 'top' && o[2] >= 80 && prog(L, s.x, s.y) > prog(L, s.safe.x, L.solids[s.safe.i][1]) - 1) s.safe = { x: Math.max(o[0] + 10, Math.min(s.x, o[0] + o[2] - 80)), i: r.i }; break; }      // a place to come back to: wide enough, and not at its very edge
      if (want) { for (let k = 0; k < 3; k++) w.parts.push({ x: s.x - TX * 24 + G.rnd(-3, 3), y: s.y - TY * 24 + 4 + G.rnd(-3, 3), vx: -TX * 150 + G.rnd(-40, 40), vy: -TY * 150 + G.rnd(-40, 40), life: G.rnd(0.35, 0.6), c: G.pick(['#5ae05a', '#9af07a', '#d8ff9a', '#ffe86a']), g: 320, sz: G.rnd(1.6, 2.8) });
        if (w.t % 0.07 < dt) w.parts.push({ x: s.x - TX * 30, y: s.y - TY * 30 + 4, vx: -TX * 40 + G.rnd(-10, 10), vy: -TY * 40 - 12, life: 0.7, c: '#eef4e6', g: -20, puff: 1 }); }
    } else if (!(want && s.st === 'wall')) { crawl(G, w, dt); if (s.st === 'top' && L.pipes.some(([a, b, y]) => s.x > a && s.x < b && Math.abs(L.solids[s.i][1] - y) < 1)) { die(G, w, 'TOO HOT!'); return; } }
    // the thrush and the hedgehog
    stepBird(G, w, dt); stepHog(G, w, dt);
    // the lettuce, the window, the heap: a safe landing there wins the day
    if (s.st === 'top' && s.x >= L.goal[0] && s.y <= L.goal[1] && !w.done) { w.done = true; G.sfx('party'); if (G.mode === 'play') { G.callout(G.level === 5 ? 'PARTY!' : 'MADE IT!', 'green'); { const sp = Math.max(0, Math.round((L.par * 2 - G.rt) * 10)), sl = Math.round(s.slime); G.add(sp + sl); if (sp) G.float('FAST +' + sp, s.x, s.y - 82, 'cream'); G.float('SLIME LEFT +' + sl, s.x, s.y - 56, 'cream'); } if (G.hurtLv === 0) { G.add(100); G.float('NOT A SCRATCH +100', s.x, s.y - 30, 'gold'); } G.gain(1); } else w.demoOver = true; }
  }
  function crawl(G, w, dt) {
    const L = w.L, s = w.sn, o = L.solids[s.i]; s.walk += dt * 6;
    if (s.st === 'top') { s.x += CRAWL * dt; s.y = o[1] - R;
      for (let i = 0; i < L.solids.length; i++) { const q = L.solids[i]; if (i !== s.i && s.x + R >= q[0] && s.x < q[0] + 4 && s.y > q[1] - R && s.y <= q[1] + q[3]) { s.st = 'wall'; s.i = i; s.x = q[0] - R; G.sfx('stick'); return; } }      // a wall ahead: up it goes
      if (s.x > o[0] + o[2] + R * 0.8) { s.st = 'air'; s.vx = CRAWL; s.vy = 0; s.airT = 0; }      // over the edge
    } else { s.y -= CRAWL * dt; s.x = o[0] - R; if (s.y < o[1] - R * 0.3) { s.st = 'top'; s.x = o[0] + 1; s.y = o[1] - R; } }
    if (!w.trail.length || Math.hypot(w.trail[w.trail.length - 1].x - s.x, w.trail[w.trail.length - 1].y - s.y) > 3) { w.trail.push({ x: s.x + (s.st === 'wall' ? R : 0), y: s.y + (s.st === 'top' ? R : 0), t: 0 }); if (w.trail.length > 120) w.trail.shift(); }
  }
  function stepBird(G, w, dt) {
    const b = w.bird, s = w.sn; if (!b) return; const L = w.L; b.t += dt; b.peck = Math.max(0, b.peck - dt); b.hop = Math.max(0, b.hop - dt);
    const ground = onLawn(w), d = s.x - b.x; b.see = ground && Math.abs(d) < 380 ? Math.min(1, b.see + dt * 3) : Math.max(0, b.see - dt);
    if (b.hop <= 0) { let tx; if (b.see > 0.5) tx = s.x; else tx = clamp(s.x + Math.sin(b.t * 0.4) * 160 + 120, L.thrush[0], L.thrush[1]);
      const dx = tx - b.x; if (Math.abs(dx) > 8) { b.dir = Math.sign(dx); b.x += b.dir * Math.min(Math.abs(dx), b.see > 0.5 ? 50 : 26); b.hop = b.see > 0.5 ? 0.32 : 0.7; b.x = clamp(b.x, L.thrush[0], L.thrush[1]); } else b.hop = 0.4; }
    if (ground && Math.abs(s.x - b.x - b.dir * 30) < 22 && s.dead <= 0) { b.peck = 0.4; die(G, w, 'PECKED!'); }
    if (b.see > 0.5 && b.t % 1.6 < dt) G.sfx('chirp');
  }
  function stepHog(G, w, dt) { const h = w.hog, s = w.sn; if (!h) return; const L = w.L; h.x += h.dir * 30 * dt; h.walk += dt * 8; if (h.x > L.hog[1]) h.dir = -1; if (h.x < L.hog[0]) h.dir = 1;
    if (onLawn(w) && Math.abs(s.x - h.x) < 24 && s.dead <= 0) die(G, w, 'MUNCHED!'); }
  function stepBits(G, w, dt) {
    for (const p of w.parts) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; } w.parts = w.parts.filter((p) => p.life > 0);
    for (const q of w.trail) q.t += dt; w.trail = w.trail.filter((q) => q.t < 7); const s = w.sn; if (s) s.bonkT = Math.max(0, s.bonkT - dt);
  }
  function idle(G, w, dt) { if (G.mode === 'title' || !w.sn) return; w.t += dt; w.winT += dt; stepBits(G, w, dt); }

  // ---------- drawing: Shelly, drawn upright in a small picture of her own, then turned onto the surface or along her flight ----------
  const SB = HD.Buf(120, 120);
  function snailPic(s, k, G, w) {      // into SB: foot on (60, 70), facing right
    HD.clear(SB); const id = 251, X = 60, Y = 70, t = w.t, ex = s.face, cr = s.st !== 'air' ? Math.sin(s.walk) * 0.6 : 0;
    if (s.flame > 0) { const f = s.flame * (0.8 + 0.2 * Math.sin(t * 40)), fl = 0.85 + 0.15 * Math.sin(t * 57); [[32, '#3ac84a', 2, 6], [26, '#5ae05a', 3, 5], [18, '#b8ff7a', 4, 3.6], [9, '#fff6a0', 5, 2]].forEach(([L0, c, sh, hw]) => SB.poly([[X - 11 * k, Y - (5 + hw) * k], [X - (11 + L0 * f * fl) * k, Y - 5 * k], [X - 11 * k, Y - (5 - hw) * k]], c, sh, 0, 1)); }
    SB.ell(X + cr * k, Y - 3 * k, 12 * k, 3.6 * k, '#efe0c0', (px, py, nx, ny) => (ny < -0.2 ? 4 : 3), id);
    HD.tube(SB, X + 7 * k, Y - 4 * k, X + 10 * k, Y - 9 * k, 3.6 * k, 3.2 * k, '#efe0c0', 3, id);
    [[9, -17, 0.6], [13, -16, 0]].forEach(([ex2, ey, sh]) => HD.tube(SB, X + 10 * k, Y - 9 * k, X + ex2 * k, Y + ey * k + Math.sin(t * 3 + sh) * 0.6 * k, 1.1 * k, 0.9 * k, '#e8d6b0', 3, id));
    SB.ell(X - 2 * k, Y - 11 * k, 9.2 * k, 8.6 * k, '#d8843a', (px, py, nx, ny) => { const a = Math.atan2(ny, nx), r = Math.hypot(nx, ny), sp = (a / TAU + 1) % 1 * 0.9 + 0.1; return Math.abs(r - sp) < 0.1 || Math.abs(r - sp + 0.45) < 0.08 ? 1 : nx * 0.5 - ny * 0.7 > 0.35 ? 4 : 3; }, id);
    SB.poly([[X - 9 * k, Y - 14 * k], [X - 14 * k, Y - 17 * k], [X - 11 * k, Y - 10 * k]], '#c84a3a', 3, id); SB.poly([[X - 9 * k, Y - 7 * k], [X - 14 * k, Y - 4 * k], [X - 9 * k, Y - 3 * k]], '#c84a3a', 2, id);
    SB.rect(Math.round(X - 13 * k), Math.round(Y - 10 * k), Math.round(4 * k), Math.round(5 * k), GOLDN, (px, py) => (py < Y - 8 * k ? 5 : 3), id);
    SB.outline(id);
    [[9, -17], [13, -16]].forEach(([ex2, ey], j) => B.eye(SB, X + ex2 * k, Y + ey * k + Math.sin(t * 3 + (j ? 0 : 0.6)) * 0.6 * k, 2.2 * k, { iris: '#3a2a1a', look: [0.6, ex === 'fear' ? -0.4 : 0.1], lid: ex === 'focus' ? 0.35 : ex === 'sleepy' ? 0.6 : 0.08, tall: ex === 'fear' ? 1.25 : 1.05, skin: '#e8d6b0', skinSh: 3, id }));
    if (ex === 'joy' || ex === 'happy') B.mouth(SB, X + 12 * k, Y - 6 * k, 3 * k, 'grin', { id }); else if (ex === 'fear' || ex === 'dizzy') B.mouth(SB, X + 12 * k, Y - 6 * k, 2.4 * k, 'o', { id }); else B.mouth(SB, X + 12 * k, Y - 6 * k, 2.4 * k, 'smile', { id });
  }
  const GOLDN = '#e8b830';
  function blitTurned(dst, ang, dx, dy) {      // SB onto the picture, turned by ang about its foot point; nearest pixel, so it stays pixel art
    const c = Math.cos(-ang), sn = Math.sin(-ang), r = 60; for (let py = Math.max(0, Math.floor(dy - r)); py < Math.min(dst.H, dy + r); py++) for (let px = Math.max(0, Math.floor(dx - r)); px < Math.min(dst.W, dx + r); px++) {
      const u = (px + 0.5 - dx) * c - (py + 0.5 - dy) * sn + 60, v = (px + 0.5 - dx) * sn + (py + 0.5 - dy) * c + 70, iu = Math.floor(u), iv = Math.floor(v); if (iu < 0 || iv < 0 || iu >= 120 || iv >= 120) continue;
      const j = iv * 120 + iu; if (SB.R[j] < 0) continue; const i = py * dst.W + px; dst.R[i] = SB.R[j]; dst.S[i] = SB.S[j]; dst.EM[i] = SB.EM[j]; dst.ID[i] = SB.EM[j] === 2 ? 0 : 0; }
  }

  // ---------- the garden's things ----------
  const LAWN = '#5aa83c', SOIL = '#6a4228', BRICK = '#c4583c', TERRA = '#d07440', WOODC = '#9a6a3c', STONE = '#9a9aa4';
  function solid(b, g, o, id, Lh) {
    const [x, y, w2, h2, k] = o, X = (v) => g.X(v), Y = (v) => g.Y(v), s = g.K;
    if (k === 'lawn') { g.rect(x, y, w2, h2, SOIL, (px, py) => { const yy = g.wy(py) - y, xx = g.wx(px); if (yy < 10) return 3; const h = HD.hash(Math.floor(xx / 7) + Math.floor(yy / 7) * 131, 3); return h > 0.93 ? 4 : h < 0.06 ? 1 : yy > 120 ? 1 : 2; });
      g.rect(x, y - 1, w2, 8, LAWN, (px, py) => (py < Y(y + 1) ? 4 : 3), id);
      for (let xx = x + 2; xx < x + w2; xx += 3.2) { const hh = 6 + HD.hash(xx, 7) * 20 + (HD.hash(xx, 9) > 0.92 ? 14 : 0), lean = (HD.hash(xx, 11) - 0.5) * 6; g.tube(xx, y + 2, xx + lean, y - hh, 1.3, 0.5, HD.hash(xx, 5) > 0.5 ? LAWN : '#78c048', HD.hash(xx, 13) > 0.6 ? 3 : 2, id); } }
    else if (k === 'brick' || k === 'wall') { g.rect(x, y, w2, h2, BRICK, (px, py) => { const yy = g.wy(py) - y, row = Math.floor(yy / 9), xx = g.wx(px) - x + (row % 2 ? 9 : 0); return g.wx(px) > x + w2 - 8 ? 4 : 3; }, id);
      for (let py = Math.round(Y(y)); py < Y(y + h2); py++) for (let px = Math.round(X(x)); px < X(x + w2); px++) { const yy = g.wy(py) - y, row = Math.floor(yy / 9), xx = g.wx(px) - x + (row % 2 ? 9 : 0), i = py * b.W + px; if ((yy % 9 < 1.2 || xx % 18 < 1.2) && i >= 0 && i < b.R.length) { b.R[i] = HD.RI['#e8dcc4']; b.S[i] = 3; } }
      if (k === 'wall') g.rect(x - 4, y - 8, w2 + 8, 9, STONE, (px, py) => (py < Y(y - 6) ? 5 : 3), id); }
    else if (k === 'pot' || k === 'pots') { const n = k === 'pots' ? 2 : 1; for (let j = 0; j < n; j++) { const hh = h2 / n, yy = y + j * hh, ins = j * 6;
        g.poly([[x + ins, yy + 12], [x + w2 - ins, yy + 12], [x + w2 - 8 - ins, yy + hh], [x + 8 + ins, yy + hh]], TERRA, (px) => (px > X(x + w2 - 22) ? 4 : px < X(x + 18) ? 2 : 3), id); g.rect(x - 4 + ins, yy, w2 + 8 - 2 * ins, 13, TERRA, (px, py) => (py < Y(yy + 3) ? 5 : 4), id); }
      if (k === 'pot') { g.rect(x + 2, y + 1, w2 - 4, 4, SOIL, 2, id); const cx = x + w2 / 2; g.tube(cx, y, cx + 4, y - 40, 2, 1.4, '#4a9a3a', 3, id); g.ell(cx - 8, y - 18, 9, 4, '#5ab040', 3, id); g.ell(cx + 12, y - 28, 9, 4, '#5ab040', 4, id); g.ell(cx + 4, y - 44, 8, 8, '#f05a7a', 4, id); g.ell(cx + 4, y - 44, 3, 3, '#ffd84a', 5, id); } }
    else if (k === 'can') { g.rect(x, y + 10, w2, h2 - 10, '#4a9a7a', (px) => (px > X(x + w2 - 20) ? 4 : px < X(x + 14) ? 2 : 3), id); g.ell(x + w2 / 2, y + 10, w2 / 2, 6, '#4a9a7a', 4, id);
      g.tube(x + w2 - 6, y + 40, x + w2 + 46, y - 14, 5, 3.6, '#4a9a7a', 3, id); g.ell(x + w2 + 48, y - 16, 7, 5, '#3a7a60', 3, id); g.tube(x + 16, y + 6, x + w2 / 2, y - 26, 3, 3, '#3a7a60', 3, id); g.tube(x + w2 / 2, y - 26, x + w2 - 14, y + 6, 3, 3, '#3a7a60', 3, id); }
    else if (k === 'rock') { g.ell(x + w2 / 2, y + h2 * 0.62, w2 / 2 + 2, h2 * 0.66, STONE, undefined, id); g.rect(x, y + h2 * 0.6, w2, h2 * 0.4, STONE, 2, id); g.ell(x + w2 * 0.35, y + h2 * 0.3, 10, 4, '#7ab060', 4, id); }
    else if (k === 'pad') { g.ell(x + w2 / 2, y + 4, w2 / 2 + 6, 6, '#4a9a3c', (px, py, nx, ny) => (ny < -0.2 ? 4 : nx > 0.6 && Math.abs(ny) < 0.2 ? -9 : 3), id); g.ell(x + w2 * 0.3, y - 2, 6, 5, '#f4a0c0', 4, id); g.ell(x + w2 * 0.3, y - 3, 2, 2, '#ffe070', 5, id); }
    else if (k === 'log') { g.rect(x, y, w2, h2, WOODC, (px, py) => (Math.floor((g.wy(py) - y) / 6) % 3 === 0 ? 2 : py < Y(y + 6) ? 4 : 3), id); g.ell(x + w2, y + h2 / 2, 10, h2 / 2, '#d8b07a', (px, py, nx, ny) => (Math.abs(Math.hypot(nx, ny) - 0.5) < 0.1 ? 2 : 4), id); }
    else if (k === 'shelf' || k === 'ledge') { g.rect(x, y, w2, h2, k === 'ledge' ? 'white' : WOODC, (px, py) => (py < Y(y + 3) ? 5 : 3), id); if (k === 'shelf') { g.rect(x + 8, y + h2, 5, 30, WOODC, 2, id); g.rect(x + w2 - 13, y + h2, 5, 30, WOODC, 2, id); g.line(x + 10, y + h2 + 30, x + 40, y + h2, WOODC, 2, 2, id); } }
    else if (k === 'tray') { g.rect(x, y + 12, w2, h2 - 12, '#2a2a34', 2, id); g.rect(x, y + 12, w2, 4, '#3a3a48', 3, id); for (let xx = x + 5; xx < x + w2 - 2; xx += 7) { g.tube(xx, y + 13, xx + 1, y + 2, 1, 0.8, '#6ac84a', 3, id); g.ell(xx + 2, y + 2, 3, 2, '#8ae05a', 4, id); } }
    else if (k === 'frame' || k === 'roof') { g.rect(x, y, w2, h2, 'white', (px) => (px > X(x + w2 - 6) ? 3 : 4), id); }
    else if (k === 'pillar') g.rect(x, y, w2, h2, STONE, (px) => (px > X(x + w2 - 10) ? 4 : px < X(x + 8) ? 2 : 3), id);
    else if (k === 'bath') { g.ell(x + w2 / 2, y + 6, w2 / 2 + 4, 14, STONE, (px, py, nx, ny) => (ny < -0.45 ? -9 : ny > 0.2 ? 2 : 3), id); g.ell(x + w2 / 2, y + 2, w2 / 2, 5, '#7ac0e8', (px, py, nx, ny) => (nx > 0.2 && ny < 0 ? 5 : 4), id); }
    else if (k === 'bucket') { g.poly([[x + 8, y], [x + w2 - 8, y], [x + w2, y + h2], [x, y + h2]], '#8aa0b8', (px) => (Math.floor(g.wx(px) / 9) % 2 ? 3 : 4), id); g.rect(x - 4, y + h2 - 10, w2 + 8, 10, '#6a7a90', 3, id); }
    else if (k === 'fence') { g.rect(x, y, w2, h2, '#b08a5a', (px) => (px > X(x + w2 - 7) ? 4 : px < X(x + 6) ? 2 : 3), id); g.poly([[x, y], [x + w2 / 2, y - 14], [x + w2, y]], '#b08a5a', 4, id); for (let yy = y + 30; yy < y + h2; yy += 60) g.rect(x + w2 / 2 - 2, yy, 4, 4, '#5a5a6a', 3, id); }
    else if (k === 'cabbage') { const cx = x + w2 / 2; g.ell(cx, y + h2 * 0.62, w2 / 2 + 4, h2 * 0.7, '#7ac05a', (px, py, nx, ny) => (Math.abs(Math.sin(Math.atan2(ny, nx) * 5)) < 0.12 ? 2 : nx * 0.5 - ny * 0.7 > 0.3 ? 4 : 3), id); g.rect(x, y + h2 * 0.7, w2, h2 * 0.3, '#5aa040', 2, id); }
    else if (k === 'heap') { g.poly([[x, y + h2], [x + 40, y + 10], [x + w2 - 50, y], [x + w2, y + h2]], '#6a4a2a', (px, py) => (HD.hash(Math.floor(g.wx(px) / 6) + Math.floor(g.wy(py) / 6) * 77, 2) > 0.86 ? 4 : 2), id); g.rect(x + 30, y, w2 - 70, 12, '#6a4a2a', 3, id);
      [[60, 18, '#f0902a'], [130, 8, '#f4f0d8'], [200, 14, '#8ac84a'], [270, 10, '#f0902a'], [320, 22, '#d8c040']].forEach(([dx, dy, c]) => g.ell(x + dx, y + dy, 8, 4, c, 4, id)); }
    b.outline(id);
  }
  function deco(b, g, x, k, gy, id) {      // flowers and reeds in the back of the lawn: nothing to stand on
    if (k === 'daisy') { const hh = 90 + HD.hash(x, 3) * 50; g.tube(x, gy, x + 6, gy - hh, 1.8, 1.2, '#4a9a3a', 2, id); g.ell(x - 10, gy - hh * 0.4, 12, 4, '#5ab040', 3, id); for (let k2 = 0; k2 < 10; k2++) { const a = k2 / 10 * TAU; g.ell(x + 6 + Math.cos(a) * 11, gy - hh + Math.sin(a) * 11, 5, 5, 'white', 4, id); } g.ell(x + 6, gy - hh, 7, 7, '#ffcf3a', undefined, id); }
    else if (k === 'tulip') { const hh = 110 + HD.hash(x, 4) * 40; g.tube(x, gy, x - 4, gy - hh, 1.8, 1.2, '#4a9a3a', 2, id); g.ell(x + 8, gy - hh * 0.35, 5, 22, '#5ab040', 3, id); g.ell(x - 4, gy - hh, 10, 13, '#e8484a', undefined, id); g.poly([[x - 14, gy - hh - 4], [x - 9, gy - hh - 20], [x - 4, gy - hh - 8], [x + 1, gy - hh - 20], [x + 6, gy - hh - 4]], '#e8484a', 4, id); }
    else if (k === 'reed') { for (let j = 0; j < 7; j++) { const xx = x + j * 9 - 30, hh = 70 + HD.hash(xx, 6) * 60; g.tube(xx, gy + 30, xx + 6, gy - hh, 1.6, 1, '#6a9a3a', 2, id); if (j % 3 === 1) g.ell(xx + 6, gy - hh + 10, 3.4, 12, '#7a4a2a', 3, id); } }
    b.outline(id);
  }
  function paint(G, w, b, g, s) {
    const L = w.L; if (!L) return; let id = 1;
    if (L.glass) {      // the glass house: white bars over the garden beyond, tomato vines on strings, hanging baskets
      for (let x = 24; x < L.W; x += 100) g.rect(x, 120, 3, 880, 'white', 4, 0); for (let y = 260; y < 1000; y += 140) g.rect(24, y, L.W - 48, 3, 'white', 4, 0);
      for (const vx of [140, 640, 960, 1360]) { g.line(vx, 120, vx, 1000, '#d8c8a8', 3, 0.6, 0); for (let y = 160; y < 980; y += 26) { const sd = (y / 26) % 2 ? 1 : -1; g.ell(vx + sd * 8, y, 9, 4, '#4a9a3a', 3, 0); if (y % 104 === 4) g.ell(vx - sd * 6, y + 10, 5, 5, '#e8483a', 4, 0); } }
      for (const [hx, hy] of [[330, 300], [860, 250], [1240, 200]]) { g.line(hx, 120, hx, hy - 20, '#8a8a98', 2, 0.6, 0); g.ell(hx, hy, 26, 14, '#b0703a', (px, py, nx, ny) => (ny < -0.4 ? -9 : nx > 0.3 ? 4 : 3), 0); for (let k = 0; k < 6; k++) g.tube(hx - 20 + k * 8, hy, hx - 24 + k * 9, hy + 30 + (k % 3) * 14, 1.4, 1, '#5ab040', 3, 0); g.ell(hx - 4, hy - 8, 20, 9, '#5ab040', 4, 0); } }
    (L.deco || []).forEach(([x, k]) => { deco(b, g, x, k, 800, 100 + (id++ % 50)); });
    for (const [x0, x1, wy] of L.water) { g.rect(x0, wy, x1 - x0, L.H - wy, '#3a7ac0', (px, py) => { const yy = g.wy(py) - wy, xx = g.wx(px); return yy < 2 ? 5 : (Math.abs((xx * 0.6 + yy * 2.5) % 54) < 6 && Math.floor(yy / 12) % 2 === 0) ? 4 : yy > 80 ? 1 : 2; }, 0); }
    L.solids.forEach((o, i) => solid(b, g, o, 150 + (i % 90), L.H));
    for (const z of L.wet) if (L.glass) { g.rect(z[0] + z[2] / 2 - 6, z[1] - 16, 12, 12, '#8a9aa8', 3, 0); g.rect(z[0] + z[2] / 2 - 2, z[1] - 22, 4, 8, '#8a9aa8', 2, 0); }
    for (const [x0, x1] of L.hot) g.rect(x0, 796, x1 - x0, 6, '#e8d8b0', (px) => (Math.floor(g.wx(px) / 46) % 2 ? 4 : 5), 0);
    for (const [x0, x1, y] of L.pipes) { [y - 7, y - 18].forEach((py, j) => g.tube(x0, py, x1, py, 6, 6, '#d87a3a', j ? 3 : 2, 0)); for (let x = x0 + 20; x < x1; x += 120) g.rect(x, y - 24, 6, 24, '#8a8a98', 3, 0); }
    // the goal: the lettuce, the open window, the heap's party flag
    const [gx] = L.goal; if (L.glass) { g.rect(1300, 294, 176, 170, '#bfe8ff', (px, py) => (g.wy(py) > 394 ? 4 : 5), 0, 1); g.rect(1300, 294, 176, 6, 'white', 5, 0); g.ell(1380, 424, 60, 26, '#7ac05a', 4, 0, 1); g.ell(1440, 404, 30, 20, '#5ab040', 3, 0, 1); }
    else if (L !== LV[4]) { const cx = gx + 50, cy = 800; for (let k = 0; k < 9; k++) { const a = Math.PI + k / 8 * Math.PI; g.ell(cx + Math.cos(a) * 30, cy - 24 + Math.sin(a) * 26, 20, 16, k % 2 ? '#9ae05a' : '#7ac84a', (px, py, nx, ny) => (Math.abs(nx) < 0.1 ? 5 : ny < -0.3 ? 4 : 3), 240); } g.ell(cx, cy - 26, 26, 22, '#b8f07a', (px, py, nx, ny) => (Math.abs(nx) < 0.08 ? 3 : 4), 240); b.outline(240); }
  }

  // ---------- the far layer: the hour's sky, the sun, the house and the hedge, butterflies ----------
  const SKIES = [[['#3a3a7a', 0], ['#a868a0', 0.45], ['#f4a8a0', 0.8], ['#ffd8b0', 1]], [['#4a8ad8', 0], ['#7ab0e8', 0.5], ['#bfe0f4', 1]], [['#9ad8f0', 0], ['#d8f0f8', 0.6], ['#ffffff', 1]], [['#5a90d0', 0], ['#9ac0e0', 0.5], ['#f4dcb0', 1]], [['#4a4a8a', 0], ['#c4708a', 0.4], ['#f4a060', 0.75], ['#ffe08a', 1]]];
  const mix = (a, b, u) => { const A = HD.HEX(a), C = HD.HEX(b); return '#' + A.map((v, i) => Math.round(v + (C[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  SKIES.forEach((K, li) => { const SK = []; for (let i = 0; i < 24; i++) { const u = i / 23; let j = 0; while (j < K.length - 2 && u > K[j + 1][1]) j++; SK.push(mix(K[j][0], K[j + 1][0], (u - K[j][1]) / (K[j + 1][1] - K[j][1]))); } for (let r = 0; r < 4; r++) HD.addRamp('rs' + li + r, SK.slice(r * 6, r * 6 + 6)); });
  const HOURS = [0.08, 0.3, 0.5, 0.7, 0.9].map((k) => HD.hourKeys(k, 'day'));
  function far(G, w, b, cam) {
    const L = w.L; if (!L) return; const li = LV.indexOf(L), sy0 = (cam.y - 500) * 0.06;
    for (let y = 0; y < H; y++) { const i = clamp(Math.round((y / H) * 23 + sy0), 0, 23); b.rect(0, y, W, 1, 'rs' + li + Math.floor(i / 6), i % 6, 0, 1); }
    const sx = [70, 120, 200, 260, 300][li], sy = [420, 150, 60, 140, 380][li] - sy0 * 10, sc = ['#ffd0b0', '#fff4d0', '#ffffff', '#fff0c0', '#ffc070'][li]; [38, 28, 20].forEach((r, i) => b.ell(sx, sy, r, r, sc, 3 + i, 0, 1));
    if (!L.glass) { const hx = 200 - (cam.x * 0.08) % 900, hy = 300 - sy0 * 6; b.rect(hx, hy, 300, 400, '#e8d8c0', 3, 0); for (let k = 0; k < 3; k++) b.rect(hx + 30 + k * 90, hy + 50, 50, 64, '#6a8ab8', 3, 0); b.poly([[hx - 20, hy], [hx + 150, hy - 90], [hx + 320, hy]], '#a85a40', 2, 0);
      for (let x = 0; x < W; x++) { const wx = x + cam.x * 0.22, hh = 60 + 40 * HD.fbm(wx * 0.012, 4); b.rect(x, Math.round(470 - hh - sy0 * 8), 1, H, '#3a7a3a', 2, 0); }
      for (let x = 0; x < W; x++) { const wx = x + cam.x * 0.4, hh = 30 + 30 * HD.fbm(wx * 0.02, 8); b.rect(x, Math.round(560 - hh - sy0 * 12), 1, H, '#4a8a3a', 3, 0); } }
    else { for (let x = 0; x < W; x++) { const wx = x + cam.x * 0.15, hh = 80 + 40 * HD.fbm(wx * 0.01, 5); b.rect(x, Math.round(480 - hh), 1, H, '#7ab07a', 3, 0); } for (let x = 0; x < W; x += 40) b.rect(x - (cam.x * 0.3) % 40, 0, 3, H, 'white', 5, 0); }
    for (let k = 0; k < 3; k++) { const t = w.t + k * 5, bx = (k * 140 + t * 18 - cam.x * 0.3) % 420 - 30, by = 200 + k * 60 + Math.sin(t * 1.3 + k) * 30, f = Math.sin(t * 14) > 0; b.rect(bx, by, f ? 4 : 2, 3, ['#ffd84a', '#ff9ac0', 'white'][k], 4, 0, 1); b.rect(bx + 4, by, f ? 4 : 2, 3, ['#ffd84a', '#ff9ac0', 'white'][k], 4, 0, 1); }
  }

  // ---------- what moves ----------
  function draw(G, w, g, NB) {
    const L = w.L, s = w.sn; if (!s) return; const k = g.K, t = w.t; G.mood.night = 0; G.mood.hour = HOURS[LV.indexOf(L)];
    // the slime trail, shining
    for (const q of w.trail) if (q.t < 6.5) NB.rect(Math.round(g.X(q.x)) - 1, Math.round(g.Y(q.y)) - 1, Math.max(2, Math.round(2 * k)), Math.max(1, Math.round(1.2 * k)), q.t < 3 ? '#e8f8ff' : '#b8d8e8', 4, 0, q.t < 3 ? 1 : 0);
    // dew, and the sprinklers' rain
    for (const d of w.dew) { if (d.gone) continue; const X = g.X(d.x), Y = g.Y(d.y) - Math.abs(Math.sin(t * 2 + d.ph)) * 2 * k; NB.ell(X, Y, 4 * k, 4.6 * k, '#9ad8ff', (px, py, nx, ny) => (nx > 0.1 && ny < -0.1 ? 5 : 4), 0, 1); NB.rect(Math.round(X + 1.2 * k), Math.round(Y - 2.4 * k), Math.max(1, Math.round(k)), Math.max(1, Math.round(k)), 'white', 5, 0, 1); }
    for (const z of L.wet) for (let i = 0; i < 14; i++) { const u = (t * 1.6 + i * 0.137) % 1, x = z[0] + ((i * 37) % 97) / 97 * z[2], y = z[1] + u * z[3]; NB.rect(Math.round(g.X(x)), Math.round(g.Y(y)), Math.max(1, Math.round(k)), Math.max(2, Math.round(3 * k)), '#9ad8ff', 5, 0, 1); }
    for (const [x0, x1, y] of L.pipes) for (let i = 0; i < 18; i++) { const x = x0 + ((i * 53) % 101) / 101 * (x1 - x0), yy = y - 26 - ((t * 24 + i * 7) % 30); NB.rect(Math.round(g.X(x + Math.sin(t * 4 + i) * 2)), Math.round(g.Y(yy)), Math.max(1, Math.round(k)), Math.max(1, Math.round(2 * k)), '#ffd8a0', 5, 0, 1); }
    for (const [x0, x1] of L.hot) for (let i = 0; i < 10; i++) { const x = x0 + ((i * 53) % 101) / 101 * (x1 - x0), y = 790 - ((t * 20 + i * 7) % 26); NB.rect(Math.round(g.X(x + Math.sin(t * 4 + i) * 2)), Math.round(g.Y(y)), Math.max(1, Math.round(k)), Math.max(1, Math.round(2 * k)), '#fff4d0', 5, 0, 1); }
    // the thrush, the hedgehog
    if (w.bird) bird(G, w, NB, g, w.bird); if (w.hog) hog(G, w, NB, g, w.hog);
    // the party on the heap
    if (L === LV[4]) for (let i = 0; i < 4; i++) { const x = 2610 + i * 34, j = w.done ? Math.abs(Math.sin(t * 7 + i)) * 10 : Math.abs(Math.sin(t * 2 + i)) * 2; friend(G, w, NB, g, x, 690 - j, i); }
    // Shelly
    const air = s.st === 'air', ang = s.dead > 0 ? 0 : air ? Math.atan2(s.vy, Math.max(30, s.vx)) * 0.8 : s.st === 'wall' ? -Math.PI / 2 : 0;
    s.face = s.dead > 0 ? 'dizzy' : w.done ? 'joy' : s.bonkT > 0 ? 'dizzy' : (w.bird && w.bird.see > 0.5) || (w.hog && Math.abs(w.hog.x - s.x) < 90 && onLawn(w)) ? 'fear' : s.hold ? 'focus' : s.slime < 20 ? 'sleepy' : air ? 'happy' : 'calm';
    if (s.dead <= 0 || Math.floor(t * 10) % 2) { snailPic(s, k * SZ, G, w); const ox = s.st === 'wall' ? R : 0, oy = s.st === 'top' ? R : air ? R * 0.5 : 0; blitTurned(NB, ang, g.X(s.x + ox), g.Y(s.y + oy)); }
    for (const p of w.parts) { if (p.puff) { const r = (2.5 + (0.7 - p.life) * 11) * k; NB.ell(g.X(p.x), g.Y(p.y), r, r, p.c, p.life > 0.35 ? 4 : 3, 0); continue; } const z = Math.max(1, Math.round((p.sz || 1.6) * k)); NB.rect(Math.round(g.X(p.x)), Math.round(g.Y(p.y)), z, z, p.c, 5, 0, 1); }
    if (G.mode === 'title') title(G, w, NB);
  }
  function bird(G, w, NB, g, b) {      // the thrush: speckled breast, a head cocked at the ground, hops
    const k = g.K, X = g.X(b.x), Y = g.Y(800) - (b.hop > 0.2 ? Math.sin((b.hop - 0.2) * 20) * 6 * k : 0), d = b.dir, id = G.id();
    [-6, 6].forEach((lx) => { HD.tube(NB, X + lx * k, Y - 22 * k, X + (lx + d * 3) * k, Y, 1.4 * k, 1.2 * k, '#c8a080', 2, id); });
    HD.tube(NB, X - d * 26 * k, Y - 44 * k, X - d * 52 * k, Y - 36 * k, 8 * k, 4 * k, '#8a6a4a', 2, id);
    NB.ell(X, Y - 44 * k, 30 * k, 22 * k, '#9a7a56', (px, py, nx, ny) => (nx * d > 0.1 && ny > -0.4 ? 4 : nx * d < -0.4 ? 2 : 3), id);
    for (let i = 0; i < 12; i++) NB.ell(X + d * (6 + (i % 4) * 5) * k, Y - (34 + Math.floor(i / 4) * 7) * k, 1.6 * k, 2 * k, '#4a3a2a', 1, id);
    const hy = Y - (66 - (b.peck > 0 ? 18 : 0)) * k, hx = X + d * (24 + (b.peck > 0 ? 8 : 0)) * k; NB.ell(hx, hy, 14 * k, 12 * k, '#9a7a56', (px, py, nx, ny) => (ny < -0.3 ? 4 : 3), id);
    NB.poly([[hx + d * 10 * k, hy - 2 * k], [hx + d * 26 * k, hy + 3 * k], [hx + d * 10 * k, hy + 5 * k]], '#e8b040', 4, id); NB.outline(id);
    B.eye(NB, hx + d * 5 * k, hy - 3 * k, 3.4 * k, { iris: '#1a1410', look: [d * 0.5, b.see > 0.5 ? 0.8 : 0.3], lid: b.see > 0.5 ? 0.3 : 0.1, slant: b.see > 0.5 ? 0.5 * d : 0, skin: '#9a7a56', skinSh: 3, id });
    if (b.see > 0.5) { const ey = hy - 34 * k + Math.sin(w.t * 12) * 2 * k, eid = G.id(); NB.rect(Math.round(hx - 4 * k), Math.round(ey - 4 * k), Math.round(8 * k), Math.round(18 * k), '#ec3a3a', 4, eid); NB.rect(Math.round(hx - 4 * k), Math.round(ey + 17 * k), Math.round(8 * k), Math.round(7 * k), '#ec3a3a', 4, eid); NB.outline(eid); }
  }
  function hog(G, w, NB, g, h) { const k = g.K, X = g.X(h.x), Y = g.Y(800), d = h.dir, id = G.id();
    [-10, 8].forEach((lx, i) => HD.tube(NB, X + lx * k, Y - 8 * k, X + (lx + Math.sin(h.walk + i * 3) * 3) * k, Y, 2.4 * k, 2 * k, '#6a4a3a', 1, id));
    NB.ell(X - d * 4 * k, Y - 18 * k, 26 * k, 17 * k, '#5a4a3a', (px, py, nx, ny) => ((Math.floor((px - X) / (2 * k)) + Math.floor((py - Y) / (3 * k))) % 3 === 0 ? 4 : ny < -0.2 ? 2 : 1), id);
    NB.ell(X + d * 20 * k, Y - 12 * k, 11 * k, 9 * k, '#c8a07a', (px, py, nx, ny) => (nx * d > 0.3 ? 4 : 3), id); NB.ell(X + d * 31 * k, Y - 12 * k, 2.4 * k, 2.4 * k, '#2a1a1a', 2, id); NB.outline(id);
    B.eye(NB, X + d * 22 * k, Y - 15 * k, 2 * k, { iris: '#1a1410', look: [d * 0.6, 0.2], skin: '#c8a07a', skinSh: 3, id }); }
  function friend(G, w, NB, g, x, y, i) { const k = g.K, X = g.X(x), Y = g.Y(y), id = G.id(), c = ['#7ac0e8', '#e87a9a', '#f0c84a', '#9ae07a'][i];
    NB.ell(X, Y - 3 * k, 10 * k, 3.4 * k, '#efe0c0', 3, id); NB.ell(X - 2 * k, Y - 10 * k, 7.4 * k, 7 * k, c, undefined, id); HD.tube(NB, X + 7 * k, Y - 5 * k, X + 10 * k, Y - 15 * k, 0.9 * k, 0.7 * k, '#e8d6b0', 3, id); NB.outline(id);
    B.eye(NB, X + 10 * k, Y - 15 * k, 1.8 * k, { iris: '#3a2a1a', look: [-0.6, 0], skin: '#e8d6b0', skinSh: 3, id }); if (i === 1) { NB.rect(Math.round(X - 6 * k), Math.round(Y - 22 * k), Math.round(5 * k), Math.round(5 * k), '#e84a3a', 4, id, 1); } }

  // ---------- the start picture: the name, five seed packets to pick a garden ----------
  const PKT = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 588]);
  function title(G, w, NB) {
    HD.big(NB, 'ROCKET', 180, 22, 46, '#ff8a3a'); HD.big(NB, 'SNAIL', 180, 70, 54, '#8ae05a');
    const sv = G.save; PKT.forEach(([x, y], i) => { const open = i + 1 <= sv.open, id = 240 + i, c = open ? ['#f0c8a0', '#a8d8f0', '#f0f0d8', '#f4d090', '#f0a890'][i] : '#a8a0b0', bob = Math.sin(w.t * 2 + i) * 1.5;
      NB.rect(x - 24, y - 26 + bob, 48, 50, c, (px, py) => (py < y - 20 + bob ? 5 : px > x + 16 ? 4 : 3), id); NB.rect(x - 24, y - 26 + bob, 48, 4, 'white', 5, id); NB.outline(id);
      NB.ell(x, y - 6 + bob, 12, 10, open ? ['#ff8a3a', '#5aa8e0', '#8ae05a', '#9a7a56', '#c87ae0'][i] : '#7a7488', 3, 0); HD.digits(NB, String(i + 1), x, y + 8 + bob, 2, open ? '#4a2a1a' : '#6a6a7a', 1);
      const L5 = sv.lv[i]; for (let q = 0; q < 3; q++) NB.rect(x - 11 + q * 9, y + 28 + bob, 5, 5, L5 && q < L5.stars ? '#ffd24a' : '#5a5470', 4, 0, L5 && q < L5.stars ? 1 : 0); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [px, py] = PKT[i]; if (Math.abs(x - px) < 28 && Math.abs(y - py) < 32) return i + 1; } return 0; }

  // ---------- the interface ----------
  function hud(G, w, ui) {
    const s = w.sn, L = w.L; ui.box(0, 0, W, 24, 'rgba(20, 34, 24, 0.7)');
    for (let i = 0; i < 3; i++) { const x = 12 + i * 15, on = i < G.lives; ui.px(x - 4, 9, 9, 8, on ? '#d8843a' : '#3a3a40'); ui.px(x - 2, 11, 4, 4, on ? '#8a4a1a' : '#2a2a30'); ui.px(x - 6, 16, 13, 3, on ? '#efe0c0' : '#3a3a40'); }
    const sl = clamp(s.slime / 100, 0, 1), c = sl < 0.2 ? (Math.floor(G.t * 4) % 2 ? '#ff6a5a' : '#ffb0a0') : '#8ae05a'; ui.px(70, 7, 8, 10, '#9ad8ff'); ui.px(72, 5, 4, 3, '#9ad8ff');
    ui.px(84, 8, 150, 8, '#1a2a20'); ui.px(84, 8, Math.round(150 * sl), 8, c); ui.px(84, 8, Math.round(150 * sl), 2, '#d8ffc0');
    const pr = clamp((prog(L, s.x, s.y) - prog(L, L.start[0], L.start[1])) / (prog(L, L.goal[0], L.goal[1]) - prog(L, L.start[0], L.start[1])), 0, 1); ui.px(246, 11, 100, 2, '#3a5a40'); ui.px(246 + Math.round(pr * 96), 8, 5, 6, '#d8843a'); ui.px(344, 7, 6, 8, '#9ae05a');
    if (w.startT < 2.6 && G.mode === 'play') { ui.box(70, 64, 220, 36, 'rgba(20, 34, 24, 0.86)', '#8ae05a'); ui.text('GARDEN ' + G.level, 180, 71, '#ffd23a'); ui.text(L.name, 180, 85, '#ffffff'); }
    if (G.level === 1 && G.mode === 'play' && w.startT > 2.6 && w.startT < 9) { ui.box(70, 108, 220, 30, 'rgba(20, 34, 24, 0.7)'); ui.text('HOLD TO BURN SLIME AND FLY', 180, 112, '#ffffff'); ui.text('LET GO TO FALL. DEW IS SLIME', 180, 125, '#9ad8ff'); }
    if (L.heat > 1 && G.mode === 'play' && w.startT > 2.6 && w.startT < 7) { ui.box(90, 108, 180, 18, 'rgba(60, 30, 20, 0.7)'); ui.text('HOT! SLIME DRIES FAST', 180, 112, '#ffd0a0'); }
  }
  function clearPanel(G, w, ui) { ui.box(50, 230, 260, 104, 'rgba(20, 34, 24, 0.88)', '#8ae05a'); ui.text('GARDEN ' + G.level + ' CROSSED', 180, 242, '#ffd23a'); ui.big(w.L.name, 180, 256, 18, '#d8ffc0', '#5ab040');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 292, q < G.lastStars, true); if (G.level < 5) ui.text('NEXT: ' + LV[G.level].name, 180, 318, '#e8ffd8'); }
  function endPanel(G, w, ui) { if (G.modeT < 1) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0); ui.box(30, 470, 300, 124, 'rgba(20, 34, 24, 0.88)', '#8ae05a');
    if (G.won) { ui.big('PARTY ON', 180, 482, 22, '#d8ffc0', '#5ab040'); ui.big('THE HEAP!', 180, 508, 22, '#ffe0a8', '#ff8a3a'); } else { ui.big('THE GARDEN', 180, 482, 22, '#ffc0b4', '#ec5550'); ui.big('WON TODAY', 180, 508, 22, '#ffc0b4', '#ec5550'); }
    ui.text('STARS ' + tot + ' OF 15', 180, 544, '#ffd23a'); if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 568, '#ffffff'); }

  // ---------- the planner: from where she sits, try burns of different lengths and take the best landing ----------
  const TRY = [0.08, 0.14, 0.2, 0.28, 0.36, 0.45, 0.55, 0.66, 0.8, 0.95, 1.15];
  function choose(L, o, x, y, slime, danger, here) {      // value: the way gained, and slime counted as way (a dewdrop is worth a long hop)
    const p0 = prog(L, x, y); let best = null;
    for (const t of TRY) { const cost = t * BURN + 2; if (cost > slime - (danger ? 2 : 12)) continue; const r = sim(L, x, y, 0, 0, t, 5); if ((r.k !== 'top' && r.k !== 'wall') || r.i === here) continue;      // the pond, the pipes, nothing, or the same perch: no
      const o2 = L.solids[r.i], gain = o.dew.filter((d) => Math.abs(d.x - r.x) < 34 && Math.abs(d.y - r.y) < 34).length * DEW, after = Math.min(100, slime - cost + gain);
      let v = prog(L, r.x, r.y) - p0 + (after - slime) * (after > 45 && !L.hot.some(([a, b]) => b > x && a < x + 700) ? 1.5 : 4);      // with plenty of slime and no hot stretch ahead she spends it on speed if (after < 18 && !danger) v -= 200; if (r.k === 'wall') v -= (r.y - (o2[1] - R)) / CRAWL * 9; else if (o2[0] + o2[2] - r.x < 60 && o2[4] !== 'lawn') v -= 90;      // no room left on it to start the next burn
      if (o.bird && o2[4] === 'lawn' && Math.abs(r.x - o.bird.x) < 220) v -= 400; if (o.hog && o2[4] === 'lawn' && Math.abs(r.x - o.hog.x) < 120) v -= 400; if (L.hot.some(([a, b]) => r.x > a - 20 && r.x < b) && o2[4] === 'lawn') v -= 140;
      if (!best || v > best.v) best = { t, v, r }; }
    return best;
  }
  function decide(o, st, P) {      // st: what the player sees; P: the player's own memory (the burn it is in)
    const L = o.L; if (P.burn > 0) { P.burn -= 1 / 60; return P.burn > 0; }
    if (st.st === 'air' || o.dead || o.done) return false;
    { const q = L.solids[st.i]; if (st.st === 'top' && q[0] + q[2] > L.goal[0] && q[1] <= L.goal[1] + R + 1 && L.goal[0] - st.x < 110 && !(o.bird && Math.abs(o.bird.x - st.x) < 200)) return false; }      // on the last stretch: just crawl in
    if (st.st === 'wall') { const q = L.solids[st.i], left = st.y - (q[1] - R); if (left > 60 && st.slime > 35) { P.burn = left / 190 + 0.12; return true; } return false; }
    if (P.wait-- > 0) return false; P.wait = 3;
    const danger = (o.bird && st.lawn && Math.abs(o.bird.x - st.x) < 200) || (o.hog && st.lawn && Math.abs(o.hog.x - st.x) < 110 && Math.sign(o.hog.x - st.x) * o.hog.dir < 0) || (st.hotHere);
    const c = choose(L, o, st.x, st.y, st.slime, danger, st.i); if (!c) return false;
    const ahead = L.solids.some((q, i) => i !== st.i && q[0] > st.x && q[0] - st.x < 40 && q[1] < st.y - 60 && q[1] + q[3] > st.y), edge = st.st === 'top' && L.solids[st.i][0] + L.solids[st.i][2] - st.x < 12 + (P.ahead || 0) && ['water', 'none', 'pipe'].includes(sim(L, st.x + 12, st.y, CRAWL, 0, 0, 4).k);
    if (c.v > (danger ? -600 : ahead || edge ? -150 : 40)) { P.burn = c.t * P.over + P.late; return true; }
    return false;
  }
  const HIST = [];
  function observe(G, w) { const s = w.sn, L = w.L; if (!s) return {}; const st = { x: s.x, y: s.y, st: s.st, i: s.i, slime: s.slime, lawn: onLawn(w), hotHere: s.st === 'top' && L.hot.some(([a, b]) => s.x > a - 30 && s.x < b) };
    HIST.push(st); if (HIST.length > 90) HIST.shift();
    return Object.assign({ L, seed: S.seed || 1, dead: s.dead > 0, done: w.done, bird: w.bird ? { x: w.bird.x } : null, hog: w.hog ? { x: w.hog.x, dir: w.hog.dir } : null, dew: w.dew.filter((d) => !d.gone), late: (n) => HIST[Math.max(0, HIST.length - 1 - n)] }, st); }
  const PI0 = { burn: 0, wait: 0, over: 1, late: 0 };
  function intended(o, f) { if (f === 0) { PI0.burn = 0; PI0.wait = 0; HIST.length = 0; } if (!o.L) return { down: false }; return { down: decide(o, o, PI0), x: 180, y: 420 }; }
  function person(delay, err) { const P = { burn: 0, wait: 0, over: 1, late: 0, ahead: CRAWL * delay * 1.6 + 6 }; return (o, f) => { if (f === 0) { P.burn = 0; P.wait = 0; HIST.length = 0; } if (!o.L) return { down: false };
    const st = o.late(Math.round(delay * 60)) || o; if (st.st === 'air' && P.burn <= 0) return { down: false };
    if (P.burn <= 0) { P.over = 1 + Math.sin(f * 0.37 + delay * 11 + o.seed * 2.3) * err; P.late = delay * 0.25; }      // a burn a little too long or short, let go a little late
    const v = decide(o, P.burn > 0 ? o : Object.assign({}, o, st), P); return { down: v, x: 180, y: 420 }; }; }

  window.Stage.run({
    slug: 'rocket-snail', quickRetry: true, freshRuns: true, title: 'Rocket Snail', world: { W: 2900, H: 1200 }, scales: [0.62, 1.25], night: false, lives: 3,
    levels: LV.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#8ae05a', text: '#ffd23a', panel: 'rgba(20, 34, 24, 0.86)' },
    setup, level, update, idle, draw, far, paint, hud, clearPanel, endPanel, titlePanel: () => {}, levelAt, badges: false, demo: true, demoLen: 40, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const s = w.sn, L = w.L; return { x: Math.min(s.x + 72, L.W - 144), y: Math.min(s.y - 110, L.H - 256), k: 1.25 }; },
    establish: (G, w) => { const s = w.sn; if (!s) return { x: 300, y: 600, k: 0.62 }; return G.mode === 'end' ? { x: s.x, y: s.y - 120, k: 0.62 } : { x: s.x + 160, y: s.y - 200, k: 0.62 }; },
    hint: { type: 'hold', x: 180, y: 420 }, timeMsg: 'TOO SLOW!',
    observe, intended, policies: { person25: person(0.25, 0.12), person40: person(0.4, 0.18), person60: person(0.6, 0.24) },
  });
})();
