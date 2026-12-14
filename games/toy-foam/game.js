// VERSION 2: picture only (no seams in the water, organic foam edge, one 2 px pixel grid for foam, water and every line of text, readable text on plates, no stray gauge marks).
// Soap Foam (toy, cycle 2): someone poured washing-up liquid in the pool. Swimmers are hidden in the foam and tire on their own.
// You swipe to blow foam aside (fast swipe = hard: wide and strong but it burns breath, throws spray and startles swimmers;
// slow swipe = gentle: narrow, cheap, contained) and tap a head to haul that swimmer out (which sheds soap into the foam).
// Steps (status().step): 0 = foam only, 1 = pool jets on (a lane of fresh foam runs across the pool, more swimmers jump in),
// 2 = a toddler with a bubble wand (floating bubbles hide heads above the foam, more swimmers jump in).
// Risk designed against: "gentle systematic sweeping always wins". Swimmers slip under on their own clock, the foam regrows, the
// breath bar makes every hard stroke cost, spray and startling make hard strokes cost near swimmers and walls, and thick foam
// cannot be opened by a gentle stroke in time. Neither force is right everywhere.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, clamp = HD.clamp, TAU = HD.TAU;
  const W = 360, H = 640;
  const C = 6, GW = 54, GH = 72, PX = 18, PY = 130, PW = GW * C, PH = GH * C;      // the pool: a grid of 6 px foam cells
  const TOTAL = 10, MAXLOST = 2;
  const DT = 1 / 60;
  const CAPS = ['#e2483a', '#3a7ce2', '#e8b02a', '#8a4ae2', '#2ab08a', '#ff7ac8'];

  // ---------- sounds (all above 400 Hz so a phone speaker plays them) ----------
  S.defineSfx('puff', [{ type: 'noise', at: 0, dur: 0.14, vol: 0.07, bp: 1800, q: 0.8, att: 0.03 }]);
  S.defineSfx('gust', [{ type: 'noise', at: 0, dur: 0.2, vol: 0.12, bp: 900, q: 0.6, att: 0.04 }]);
  S.defineSfx('haul', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.2, bp: 2400, q: 0.7 }, { type: 'triangle', f0: 520, f1: 1040, at: 0.05, dur: 0.2, vol: 0.12 }]);
  S.defineSfx('close', [{ type: 'triangle', f0: 784, f1: 784, at: 0, dur: 0.1, vol: 0.12 }, { type: 'triangle', f0: 1175, f1: 1175, at: 0.09, dur: 0.18, vol: 0.12 }]);
  S.defineSfx('glug', [{ type: 'sine', f0: 600, f1: 900, at: 0, dur: 0.07, vol: 0.07 }]);
  S.defineSfx('glub', [{ type: 'sine', f0: 700, f1: 420, at: 0, dur: 0.3, vol: 0.14 }, { type: 'noise', at: 0, dur: 0.25, vol: 0.12, bp: 1500, q: 1 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.18, bp: 2000, q: 0.7 }, { type: 'noise', at: 0.05, dur: 0.2, vol: 0.08, bp: 800, q: 1 }]);
  S.defineSfx('jets', [{ type: 'noise', at: 0, dur: 0.8, vol: 0.14, bp: 1200, q: 0.5, att: 0.2 }, { type: 'sawtooth', f0: 440, f1: 660, at: 0, dur: 0.5, vol: 0.04 }]);
  S.defineSfx('wand', [{ type: 'sine', f0: 900, f1: 1500, at: 0, dur: 0.18, vol: 0.06 }, { type: 'sine', f0: 1200, f1: 1800, at: 0.12, dur: 0.18, vol: 0.05 }]);
  S.defineSfx('pop', [{ type: 'square', f0: 1400, f1: 500, at: 0, dur: 0.05, vol: 0.07 }]);
  S.defineSfx('miss', [{ type: 'square', f0: 520, f1: 420, at: 0, dur: 0.07, vol: 0.05 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 520, f1: 420, at: 0, dur: 0.25, vol: 0.1 }, { type: 'sawtooth', f0: 420, f1: 330, at: 0.25, dur: 0.4, vol: 0.1 }]);

  // ---------- the world ----------
  let g = null;
  const ptr = { down: false, x: 0, y: 0 };

  function newGame(seed) {
    const rand = S.rng(seed), rnd = (a, b) => a + (b - a) * rand();
    const q = { seed, rand, rnd, t: 0, frame: 0, step: 0, over: false, won: false, score: 0, rescued: 0, lost: 0, endT: 0, spawned: 0,
      foam: new Float32Array(GW * GH), tmp: new Float32Array(GW * GH), swimmers: [], bubbles: [], parts: [], floats: [], hauls: [], saved: [],
      breath: 100, lock: false, soap: 0, jet: null, jetT: rnd(19, 25), kidT: rnd(43, 51), kid: null, kidSpawn: 0, wind: rnd(-1, 1) > 0 ? 1 : -1,
      combo: 0, lastSave: -99, call: null, callT: 0, T: null, puffT: 0, glugT: 0, shake: 0, stuck: 0, pending: [], jetLane: 0 };
    // the foam: thick almost everywhere, with thick heaps and thin patches that differ by seed
    const heaps = [], thins = [];
    for (let i = 0; i < 4; i++) heaps.push({ x: rnd(8, GW - 8), y: rnd(8, GH - 8), r: rnd(7, 12), v: rnd(0.5, 0.8) });
    for (let i = 0; i < 3; i++) thins.push({ x: rnd(6, GW - 6), y: rnd(6, GH - 6), r: rnd(5, 9), v: rnd(0.25, 0.4) });
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      let v = 1.0 + HD.fbm(x * 0.13, seed + y * 0.11) * 0.35;
      heaps.forEach((h) => { const d = Math.hypot(x - h.x, y - h.y) / h.r; if (d < 1) v += h.v * (1 - d * d); });
      thins.forEach((h) => { const d = Math.hypot(x - h.x, y - h.y) / h.r; if (d < 1) v -= h.v * (1 - d * d); });
      q.foam[y * GW + x] = clamp(v, 0.5, 1.8);
    }
    g = q;
    // the first swimmers: a cluster of two, the rest spread out; each tires on its own clock
    const place = (near) => { for (let k = 0; k < 60; k++) { const x = near ? near.x + rnd(-24, 24) : rnd(PX + 40, PX + PW - 40), y = near ? near.y + rnd(-24, 24) : rnd(PY + 40, PY + PH - 40);
      if (x < PX + 28 || x > PX + PW - 28 || y < PY + 28 || y > PY + PH - 28) continue;
      if (q.swimmers.every((s) => Math.hypot(s.x - x, s.y - y) > (near ? 22 : 74))) return { x, y }; } return { x: rnd(PX + 40, PX + PW - 40), y: rnd(PY + 40, PY + PH - 40) }; };
    const first = addSwimmer(place(), 19 + rnd(0, 3));
    addSwimmer(place({ x: first.x, y: first.y }), 22 + rnd(0, 3));
    addSwimmer(place(), 27 + rnd(0, 4)); addSwimmer(place(), 24 + rnd(0, 3)); addSwimmer(place(), 30 + rnd(0, 4));
    return q;
  }
  function addSwimmer(pos, tire) {
    const i = g.spawned++, s = { id: 10 + i, n: i, x: pos.x, y: pos.y, vx: 0, vy: 0, ang: g.rnd(0, TAU), tire, tireMax: tire, snork: g.rand() < 0.45, cap: i % CAPS.length,
      state: 'in', vis: 0, startle: 0, glug: 0, tip: false, head: false };
    g.swimmers.push(s); return s;
  }

  // ---------- foam helpers ----------
  const cellAt = (x, y) => [Math.floor((x - PX) / C), Math.floor((y - PY) / C)];
  function coverAt(x, y) {      // the foam over a point: the mean of the 3 x 3 cells round it
    const [cx, cy] = cellAt(x, y); let sum = 0, n = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = clamp(cx + i, 0, GW - 1), b = clamp(cy + j, 0, GH - 1); sum += g.foam[b * GW + a]; n++; }
    return sum / n;
  }
  function addFoam(cx, cy, v, cap) { cx = clamp(Math.round(cx), 0, GW - 1); cy = clamp(Math.round(cy), 0, GH - 1); const i = cy * GW + cx; g.foam[i] = Math.min(cap, g.foam[i] + v); }
  const HEAD_SEE = 0.34, TIP_SEE = 0.55;
  function updateSight(s) {
    const c = coverAt(s.x, s.y), covered = g.bubbles.some((b) => Math.hypot(b.x - s.x, b.y - s.y) < b.r * 0.9 + 3);
    const tc = coverAt(s.x + 6, s.y - 9);
    s.head = s.state === 'in' && c < HEAD_SEE && !covered;
    s.tip = s.state === 'in' && s.snork && !s.head && tc < TIP_SEE && !g.bubbles.some((b) => Math.hypot(b.x - (s.x + 6), b.y - (s.y - 9)) < b.r * 0.9 + 2);
    s.cover = c;
  }

  // ---------- blowing ----------
  const speedToP = (sp) => clamp((sp - 70) / 420, 0, 1);
  function brush(x, y, ux, uy, p, k) {
    const cx = (x - PX) / C - 0.5, cy = (y - PY) / C - 0.5, r = 2.4 + 4.2 * p, f = g.foam;
    const x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(GW - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(GH - 1, Math.ceil(cy + r));
    const power = (0.022 + 0.48 * p * p) * k; let rem = 0;
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - cx, j - cy) / r; if (d >= 1) continue;
      const a = Math.min(f[j * GW + i], power * (1 - d * d)); f[j * GW + i] -= a; rem += a;
    }
    if (rem <= 0) return;
    const spray = p < 0.3 ? 0 : (p - 0.3) / 0.7 * 0.8, heap = rem * (1 - spray), ang = Math.atan2(uy, ux);
    [[ang + 1.4, 1.2, 0.36], [ang - 1.4, 1.2, 0.36], [ang, 1.6, 0.28]].forEach(([a, m, share]) => addFoam(cx + Math.cos(a) * (r + m), cy + Math.sin(a) * (r + m), heap * share, 2.0));
    if (spray > 0) { const rr = 7 + 12 * p; for (let n = 0; n < 3; n++) { const a = g.rand() * TAU, d = Math.sqrt(g.rand()) * rr; addFoam(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rem * spray / 3, 1.4); } }
    const reach = r * C + 6;
    g.bubbles.forEach((b) => { if (Math.hypot(b.x - x, b.y - y) < reach + b.r) { b.vx += ux * 150 * (0.3 + p) * k; b.vy += uy * 150 * (0.3 + p) * k; } });
    if (p > 0.55) g.swimmers.forEach((s) => { if (s.state === 'in' && Math.hypot(s.x - x, s.y - y) < r * C * 1.25) { s.vx += ux * 55 * p * k; s.vy += uy * 55 * p * k; if (s.startle <= 0) { s.tire -= 2.5; s.pan = 0.6; } s.startle = 1.5; } });
  }
  function blowSeg(x0, y0, x1, y1, speed, dt) {
    const d = Math.hypot(x1 - x0, y1 - y0); if (d < 0.5) return;
    let p = speedToP(speed);
    if (g.lock) p = Math.min(p, 0.12);
    const ux = (x1 - x0) / d, uy = (y1 - y0) / d, n = Math.max(1, Math.round(d / 3)), k = d / n / 3;
    for (let i = 1; i <= n; i++) { const u = i / n, px = x0 + (x1 - x0) * u, py = y0 + (y1 - y0) * u; if (px >= PX - 6 && px <= PX + PW + 6 && py >= PY - 6 && py <= PY + PH + 6) brush(px, py, ux, uy, p, k); }
    g.breath = Math.max(0, g.breath - (3 + 90 * p * p) * dt);
    if (g.breath <= 0) g.lock = true;
    g.blowing = 0.12; g.lastP = p;
    g.puffT -= dt; if (g.puffT <= 0) { g.puffT = p > 0.5 ? 0.16 : 0.26; S.sfx(p > 0.5 ? 'gust' : 'puff', 0.9 + p * 0.5); }
  }

  // ---------- input ----------
  function tDown(x, y) { g.T = { sx: x, sy: y, px: x, py: y, t0: g.t, travel: 0, speed: 0 }; }
  function tUp() {
    const T = g.T; g.T = null; if (!T || g.over) return;
    if (T.travel < 12 && g.t - T.t0 < 0.45) doTap(T.sx, T.sy);
  }
  function tMove(dt) {
    const T = g.T; if (!T) return;
    const dx = ptr.x - T.px, dy = ptr.y - T.py, d = Math.hypot(dx, dy);
    T.travel += d;
    T.speed = T.speed * 0.4 + (d / dt) * 0.6;
    if (T.travel > 8 && d > 0.4) blowSeg(T.px, T.py, ptr.x, ptr.y, T.speed, dt);
    T.px = ptr.x; T.py = ptr.y;
  }
  function doTap(x, y) {
    // a floating bubble first, then a visible head, then nothing
    let bb = null, bd = 1e9;
    g.bubbles.forEach((b) => { const d = Math.hypot(b.x - x, b.y - y); if (d < b.r + 6 && d < bd) { bd = d; bb = b; } });
    if (bb) { bb.life = 0; popFx(bb.x, bb.y, bb.r); return; }
    let best = null, bdist = 1e9;
    g.swimmers.forEach((s) => { if (s.state !== 'in') return; let d = 1e9;
      if (s.head) d = Math.hypot(s.x - x, s.y - y) - 17; else if (s.tip) d = Math.hypot(s.x + 6 - x, s.y - 9 - y) - 14;
      if (d < 0 && d < bdist) { bdist = d; best = s; } });
    if (best) { haul(best); return; }
    g.breath = Math.max(0, g.breath - 6); S.sfx('miss');
    g.parts.push({ x, y, r: 2, ring: true, life: 0.35, max: 0.35, ramp: 'white' });
  }
  function haul(s) {
    const close = s.tire < 4, soon = g.t - g.lastSave < 5;
    g.combo = soon ? g.combo + 1 : 0; g.lastSave = g.t;
    const pts = 100 + (close ? 100 : 0) + (g.combo > 0 ? 40 * Math.min(3, g.combo) : 0);
    g.score += pts; g.rescued++; s.state = 'saved';
    const slot = g.saved.length; g.saved.push({ cap: s.cap, n: slot });
    g.hauls.push({ s, x0: s.x, y0: s.y, t: 0, slot, pts });
    // the soap she shakes off feeds the foam round the place, and the pool grows a little foamier
    const [cx, cy] = cellAt(s.x, s.y);
    for (let j = -5; j <= 5; j++) for (let i = -5; i <= 5; i++) { const d = Math.hypot(i, j); if (d <= 5) addFoam(cx + i, cy + j, 0.6 * (1 - d / 6), 1.6); }
    g.soap += 0.1;
    S.sfx('haul'); if (close) S.sfx('close');
    for (let i = 0; i < 10; i++) { const a = g.rand() * TAU; g.parts.push({ x: s.x, y: s.y, vx: Math.cos(a) * 50, vy: Math.sin(a) * 50 - 30, r: 1.5, life: 0.5, max: 0.5, ramp: 'sp1' }); }
    callout(close ? 'CLOSE ONE! +' + pts : (g.combo > 0 ? 'COMBO! +' + pts : '+' + pts), close ? 'gold' : 'sp3');
  }
  function popFx(x, y, r) { S.sfx('pop'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.parts.push({ x, y, vx: Math.cos(a) * 40, vy: Math.sin(a) * 40, r: 1, life: 0.3, max: 0.3, ramp: 'sp2' }); } }
  function callout(txt, ramp) { g.call = txt; g.callRamp = ramp || 'gold'; g.callT = 1.4; }

  // ---------- escalation ----------
  function startJets() {
    g.step = 1; g.jet = { lane: Math.round(g.rnd(10, GH - 12)), t: 0, next: 11, flash: 1 };
    callout('JETS ON!', 'sp1'); S.sfx('jets');
    for (let i = 0; i < 2; i++) g.pending.push({ at: g.t + 1 + i * 2.2, tire: 19 + g.rnd(0, 3) });
  }
  function startKid() {
    g.step = 2; g.kid = { t: 0 }; g.kidSpawn = 1.2;
    callout('A TODDLER WITH A WAND!', 'sp2'); S.sfx('wand');
    for (let i = 0; i < 3; i++) g.pending.push({ at: g.t + 1.5 + i * 2.5, tire: 17 + g.rnd(0, 3) });
  }

  // ---------- one fixed step ----------
  function foamStep(dt) {
    const f = g.foam, o = g.tmp, gr = 0.14 * (1 + g.soap) * (g.step >= 1 ? 1.25 : 1);
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const i = y * GW + x, v = f[i];
      const a = (f[y > 0 ? i - GW : i] + f[y < GH - 1 ? i + GW : i] + f[x > 0 ? i - 1 : i] + f[x < GW - 1 ? i + 1 : i]) * 0.25;
      let nv = v + dt * ((a - v) * 1.3 + gr * (1 - v) * (0.15 + 0.85 * Math.min(1, a)));
      if (nv > 1) nv -= (nv - 1) * 0.35 * dt;
      o[i] = nv < 0 ? 0 : nv;
    }
    if (g.jet) {      // the jet lane: foam runs from the left wall across the pool, fresh foam enters at the wall
      const L = g.jet.lane, k = Math.min(1, 5 * dt);
      for (let j = L - 2; j <= L + 2; j++) { if (j < 0 || j >= GH) continue; o[j * GW] += (0.95 - o[j * GW]) * 0.6;
        for (let x = GW - 1; x >= 1; x--) { const i = j * GW + x; o[i] += (o[i - 1] - o[i]) * k; } }
    }
    g.foam = o; g.tmp = f;
  }
  function tick() {
    g.frame++;
    const dt = DT;
    if (S.fixed) {
      S.input.update(); const down = !!S.input.down, was = !!g.T;
      ptr.x = S.input.x; ptr.y = S.input.y;
      if (down && !was) tDown(ptr.x, ptr.y); else if (!down && was) tUp();
    }
    if (g.over) { g.endT += dt; fxStep(dt); return; }
    g.t += dt;
    if (g.step === 0 && g.t >= g.jetT) startJets();
    if (g.step === 1 && g.t >= g.kidT) startKid();
    for (let i = g.pending.length - 1; i >= 0; i--) if (g.t >= g.pending[i].at) {      // swimmers who jump in later
      const e = g.pending.splice(i, 1)[0], side = g.rand() < 0.5 ? 0 : 1, x = side ? PX + PW - 30 - g.rnd(0, 40) : PX + 30 + g.rnd(0, 40), y = g.rnd(PY + 60, PY + PH - 60);
      const s = addSwimmer({ x, y }, e.tire); S.sfx('splash'); g.parts.push({ x: s.x, y: s.y, r: 3, ring: true, life: 0.6, max: 0.6, ramp: 'sp1' });
    }
    tMove(dt);
    if (g.blowing > 0) g.blowing -= dt; else if (g.lock && g.breath >= 25) g.lock = false;
    g.breath = Math.min(100, g.breath + (g.blowing > 0 ? 2 : 13) * dt);
    if (g.lock && g.breath >= 25 && !(g.blowing > 0)) g.lock = false;
    if (g.frame % 3 === 0) foamStep(dt * 3);
    // the jet: moves to a new lane now and then, pushes swimmers along
    if (g.jet) { g.jet.t += dt; g.jet.flash = Math.max(0, g.jet.flash - dt); if (g.jet.t > g.jet.next) { g.jet.t = 0; g.jet.next = 10 + g.rnd(0, 4); g.jet.lane = Math.round(g.rnd(8, GH - 10)); g.jet.flash = 1; S.sfx('jets', 1.1); } }
    // the toddler's bubbles
    if (g.kid) { g.kid.t += dt; g.kidSpawn -= dt;
      if (g.kidSpawn <= 0 && g.bubbles.length < 6) { g.kidSpawn = 1.3 + g.rnd(0, 0.8); g.bubbles.push({ x: PX + 14, y: PY + PH - 8, r: g.rnd(8, 12), vx: g.rnd(10, 22) * g.wind * -1 + (g.wind > 0 ? 6 : 14), vy: g.rnd(-30, -16), life: g.rnd(7, 10), wob: g.rnd(0, TAU) }); S.sfx('wand', 1.3); } }
    g.bubbles.forEach((b) => { b.life -= dt; b.wob += dt * 2; b.x += (b.vx + Math.sin(b.wob) * 6) * dt; b.y += b.vy * dt; b.vx *= 1 - 0.8 * dt; b.vy += (-12 - b.vy) * 0.5 * dt;
      if (b.x < PX + 4 || b.x > PX + PW - 4 || b.y < PY + 4 || b.y > PY + PH + 12) b.life = Math.min(b.life, 0); });
    for (let i = g.bubbles.length - 1; i >= 0; i--) if (g.bubbles[i].life <= 0) { const b = g.bubbles.splice(i, 1)[0]; popFx(b.x, b.y, b.r); }
    // the swimmers
    g.swimmers.forEach((s) => {
      if (s.state !== 'in') return;
      s.tire -= dt;
      s.ang += g.rnd(-1, 1) * dt * 3; let sp = 7 + (s.tireMax - s.tire < 3 ? 4 : 0);
      s.startle = Math.max(0, s.startle - dt); s.pan = Math.max(0, (s.pan || 0) - dt);
      let jx = 0; if (g.jet && Math.abs((s.y - PY) / C - g.jet.lane) < 3.5) jx = 16;
      s.x += (Math.cos(s.ang) * sp + s.vx + jx) * dt; s.y += (Math.sin(s.ang) * sp + s.vy) * dt;
      s.vx *= 1 - 2.2 * dt; s.vy *= 1 - 2.2 * dt;
      const m = 18; if (s.x < PX + m) { s.x = PX + m; s.ang = g.rnd(-1, 1); } if (s.x > PX + PW - m) { s.x = PX + PW - m; s.ang = Math.PI + g.rnd(-1, 1); }
      if (s.y < PY + m) { s.y = PY + m; s.ang = g.rnd(0.4, 2.7); } if (s.y > PY + PH - m) { s.y = PY + PH - m; s.ang = -g.rnd(0.4, 2.7); }
      updateSight(s);
      s.vis = clamp(s.vis + ((s.head ? 1 : 0) - s.vis) * Math.min(1, 14 * dt), 0, 1);
      if (s.tire < 4) { s.glug -= dt; if (s.glug <= 0) { s.glug = 0.45; S.sfx('glug', 0.8 + (4 - s.tire) * 0.1);
        g.parts.push({ x: s.x + g.rnd(-3, 3), y: s.y - 2, vx: 0, vy: -14, r: 2.4, life: 0.8, max: 0.8, ramp: 'sp1', glug: true }); } }
      if (s.tire <= 0) { s.state = 'under'; g.lost++; g.score = Math.max(0, g.score - 100); S.sfx('glub'); g.shake = 0.3;
        g.parts.push({ x: s.x, y: s.y, r: 3, ring: true, life: 0.8, max: 0.8, ramp: 'red' }); callout('GLUB! SOMEONE WENT UNDER', 'red'); }
    });
    // end?
    const inPool = g.swimmers.filter((s) => s.state === 'in').length;
    if (g.lost >= MAXLOST) { g.over = true; g.won = false; S.sfx('lost'); }
    else if (inPool === 0 && g.pending.length === 0 && g.spawned >= TOTAL) { g.over = true; g.won = true; if (g.lost === 0) g.score += 200; S.sfx('won'); }
    fxStep(dt);
  }
  function fxStep(dt) {
    g.parts.forEach((p) => { p.life -= dt; if (!p.ring) { p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt; if (!p.glug) p.vy = (p.vy || 0) + 80 * dt; } });
    g.parts = g.parts.filter((p) => p.life > 0);
    g.hauls.forEach((h) => { h.t += dt; }); g.hauls = g.hauls.filter((h) => h.t < 0.8);
    if (g.callT > 0) g.callT -= dt;
    if (g.shake > 0) g.shake -= dt;
  }

  // ---------- what the player sees, and the intended player ----------
  function observe() {
    const heads = [], clues = [];
    g.swimmers.forEach((s) => { if (s.state !== 'in') return;
      if (s.head) heads.push({ x: Math.round(s.x), y: Math.round(s.y), snorkel: s.snork }); else if (s.tip) heads.push({ x: Math.round(s.x + 6), y: Math.round(s.y - 9), snorkel: true, tip: true });
      if (s.tire < 4) clues.push({ x: Math.round(s.x), y: Math.round(s.y) }); });
    const foam = []; for (let y = 0; y < GH; y += 6) { const row = []; for (let x = 0; x < GW; x += 6) { let sum = 0; for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) sum += g.foam[(y + j) * GW + x + i]; row.push(Math.round(sum / 36 * 10) / 10); } foam.push(row); }
    return { time: g.t, step: g.step, breath: g.breath, lock: g.lock, heads, clues, bubbles: g.bubbles.map((b) => ({ x: Math.round(b.x), y: Math.round(b.y), r: Math.round(b.r) })),
      foam, cell: 36, pool: { x0: PX, y0: PY, x1: PX + PW, y1: PY + PH }, inPool: g.swimmers.filter((s) => s.state === 'in').length + g.pending.length, rescued: g.rescued, lost: g.lost,
      jet: g.jet ? { lane: g.jet.lane } : null, touching: !!g.T };
  }
  function status() { return { state: g.over ? (g.won ? 'won' : 'lost') : 'playing', over: g.over, won: g.won, score: g.score, step: g.step, time: g.t, rescued: g.rescued, lost: g.lost }; }

  // a player who reads the screen: taps visible heads at once, pops bubbles over clear water, opens the foam in strokes
  // (hard across thick foam when there is breath, gentle at walls and when breath runs low), and rushes to a glugging spot
  function makePolicy(mode) {
    const ps = { stroke: null, i: 0, tap: 0, last: -1, swept: {}, rest: 0 };
    const LANES = [0, 1, 2, 3, 4, 5].map((k) => PY + 40 + k * 70);
    return function (o) {
      if (o.time < ps.last) { ps.stroke = null; ps.tap = 0; ps.swept = {}; ps.rest = 0; }
      ps.last = o.time;
      if (ps.tap === 1) { ps.tap = 0; return { down: false }; }
      const urgent = o.heads.slice().sort((a, b) => a.y - b.y)[0];
      if (urgent) { ps.stroke = null; ps.tap = 1; return { down: true, x: urgent.x, y: urgent.y }; }
      for (const b of o.bubbles) { const cr = o.foam[Math.min(o.foam.length - 1, Math.floor((b.y - o.pool.y0) / 36))]; const v = cr ? cr[Math.min(cr.length - 1, Math.max(0, Math.floor((b.x - o.pool.x0) / 36)))] : 1; if (v < 0.3) { ps.stroke = null; ps.tap = 1; return { down: true, x: b.x, y: b.y }; } }
      if (!ps.stroke) {
        if (ps.rest > 0) { ps.rest--; return { down: false }; }
        if (mode === 'hard') { if (o.lock || o.breath < 15) ps.wait = true; if (ps.wait && o.breath >= 50) ps.wait = false; if (ps.wait && !o.clues.length) return { down: false }; }
        let pts = null, sp;
        const cl = o.clues[0];
        let hard = mode === 'hard' || (mode === 'mix' && o.breath >= 60 && !o.lock);
        if (cl && mode !== 'gentle' && o.breath >= 20 && !o.lock) hard = true;
        if (cl) { const y = clamp(cl.y, o.pool.y0 + 14, o.pool.y1 - 14), x0 = clamp(cl.x - 46, o.pool.x0 + 6, o.pool.x1 - 6), x1 = clamp(cl.x + 46, o.pool.x0 + 6, o.pool.x1 - 6); pts = hard ? [[x0, y - 14], [x1, y - 14], [x1, y + 14], [x0, y + 14]] : [[x0, y], [x1, y]]; }
        else {
          // the lane with the thickest foam, not swept lately
          let bestK = 0, bestS = -1e9, bestAvg = 1;
          LANES.forEach((ly, k) => { const row = Math.min(o.foam.length - 1, Math.floor((ly - o.pool.y0) / 36)); const r = o.foam[row]; const avg = r.reduce((a, c) => a + c, 0) / r.length; const age = o.time - (ps.swept[k] || -20); const sc = avg * 3 + Math.min(age, 30) * 0.12; if (sc > bestS) { bestS = sc; bestK = k; bestAvg = avg; } });
          if (!hard && mode === 'mix' && bestAvg > 0.65) { return { down: false }; }      // too thick for a gentle stroke: wait for breath
          ps.swept[bestK] = o.time; ps.dirn = -(ps.dirn || 1); const y = LANES[bestK] + (hard ? 0 : (ps.dirn > 0 ? -10 : 10));
          pts = ps.dirn > 0 ? [[o.pool.x0 + 14, y], [o.pool.x1 - 14, y]] : [[o.pool.x1 - 14, y], [o.pool.x0 + 14, y]];
        }
        sp = hard ? 8.5 : 2.6;
        // turn the corners into points spaced one frame's travel apart
        const path = []; for (let a = 0; a + 1 < pts.length; a++) { const [ax, ay] = pts[a], [bx, by] = pts[a + 1], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / sp)); for (let u = 0; u < n; u++) path.push([ax + (bx - ax) * u / n, ay + (by - ay) * u / n]); }
        ps.stroke = path; ps.i = 0;
      }
      const pt = ps.stroke[ps.i++];
      if (ps.i >= ps.stroke.length) { ps.stroke = null; }
      return { down: true, x: pt[0], y: pt[1] };
    };
  }

  // ---------- drawing ----------
  let cv = null, ctx = null, off = null, octx = null, img = null, o32 = null, NB = null, BG = null, K = 3;
  const MOOD = { night: 0, hour: null, dim: 0, vig: false, danger: false, flash: 0, bg: 0xff3a2a1a };
  HD.addRamp('foam', ['#6c8fb8', '#9ab9d8', '#c6dcee', '#e4f0f9', '#f4faff', '#ffffff']);
  HD.addRamp('pool', ['#0b3f78', '#115a9e', '#1a78c2', '#2c96dc', '#52b4ee', '#8cd2fa']);
  HD.addRamp('poolfloor', ['#0a3668', '#0f4e8c', '#1668b0', '#237fc8', '#3c98dc', '#66b6ee']);
  const FOAM = 'foam', WATER = 'pool', DECK = 'cream', FLOOR = 'poolfloor';

  function buildBG() {
    const b = HD.Buf(W, H, true);
    b.rect(0, 0, W, H, DECK, 3);
    for (let y = 0; y < H; y += 24) for (let x = 0; x < W; x += 24) b.rect(x, y, 24, 24, DECK, ((x / 24 + y / 24) & 1) ? 3 : 4);
    // coping and the pool
    b.rect(PX - 9, PY - 9, PW + 18, PH + 18, 'white', 4); b.rect(PX - 9, PY - 9, PW + 18, 1, 'white', 5); b.rect(PX - 9, PY - 9, 1, PH + 18, 'white', 5); b.rect(PX - 9, PY + PH + 8, PW + 18, 1, 'white', 2); b.rect(PX + PW + 8, PY - 9, 1, PH + 18, 'white', 2);
    b.rect(PX - 2, PY - 2, PW + 4, PH + 4, 'ink', 2);
    b.rect(PX, PY, PW, PH, WATER, 3);
    // open water: plain, with a few 2 px glints (no grid lines, no centre line)
    const r = S.rng(7); for (let i = 0; i < 70; i++) { const x = PX + 6 + r() * (PW - 28), y = PY + 4 + r() * (PH - 8); b.rect(Math.round(x / 2) * 2, Math.round(y / 2) * 2, 8 + 2 * Math.round(r() * 4), 2, WATER, 4); }
    // the lifeguard chair on the deck, top left
    const kt = HD.kit(b, 0, 0, 1), id = 1;
    b.line(30, 56, 22, 118, 'white', 3, 3, id); b.line(56, 56, 64, 118, 'white', 3, 3, id); b.line(27, 90, 59, 90, 'white', 3, 2, id); b.line(25, 104, 61, 104, 'white', 3, 2, id);
    b.rect(24, 52, 40, 6, 'red', 3, id); b.rect(24, 52, 40, 2, 'red', 4, id); b.rect(26, 28, 5, 26, 'red', 3, id); b.rect(57, 28, 5, 26, 'red', 3, id);
    b.rect(28, 38, 32, 14, 'white', 4, id);
    b.line(44, 6, 44, 30, 'white', 4, 2, id); b.ell(44, 12, 26, 9, 'red', (px, py, nx, ny) => (Math.abs(Math.round((px - 44) / 6)) % 2 ? 4 : 3), id); b.rect(18, 12, 52, 5, 'cream', 4, id);
    HD.tube(b, 40, 44, 40, 50, 4, 4, 'red', 3, id); b.ell(44, 40, 5, 5.2, 'skin', undefined, id); b.rect(40, 39, 9, 2, 'ink', 1, id); b.rect(46, 45, 1, 5, 'white', 5, 0, 1);
    b.rect(38, 36, 12, 3, 'wood', 2, id); b.line(46, 46, 52, 56, 'gold', 4, 1, id);
    b.outline(id);
    return b;
  }
  // the foam on a 2 px grid: every blob is built of 2 x 2 blocks, so foam, water glints, text and the rest share one pixel size
  function blob2(b, cx, cy, rx, ry, ramp, shadeFn, x0, y0, x1, y1, em) {
    const ri = HD.RI[ramp], R = b.R, S = b.S, E = b.EM, D = b.ID, bcx = Math.round(cx / 2), bcy = Math.round(cy / 2), rbx = Math.max(1, rx / 2), rby = Math.max(1, ry / 2);
    for (let j = Math.floor(bcy - rby); j <= Math.ceil(bcy + rby); j++) { const ny = (j - bcy) / rby; for (let i = Math.floor(bcx - rbx); i <= Math.ceil(bcx + rbx); i++) {
      const nx = (i - bcx) / rbx; if (nx * nx + ny * ny > 1) continue; const X = i * 2, Y = j * 2; if (X < x0 || Y < y0 || X + 2 > x1 || Y + 2 > y1) continue;
      const sh = shadeFn(nx, ny), k = Y * W + X; R[k] = ri; R[k + 1] = ri; R[k + W] = ri; R[k + W + 1] = ri; S[k] = sh; S[k + 1] = sh; S[k + W] = sh; S[k + W + 1] = sh; E[k] = em; E[k + 1] = em; E[k + W] = em; E[k + W + 1] = em; D[k] = 0; D[k + 1] = 0; D[k + W] = 0; D[k + W + 1] = 0; } }
  }
  function drawFoam(b) {
    const f = g.foam, hh = HD.hash, x0 = PX, y0 = PY, x1 = PX + PW, y1 = PY + PH;
    for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
      const v = f[y * GW + x]; if (v < 0.06) continue;
      const h1 = hh(x * 7.1 + y * 3.3, 5), h2 = hh(y * 5.7 + x * 1.3, 9), h3 = hh(x * 2.9 + y * 8.1, 13);
      const cx = PX + x * C + C / 2 + (h1 - 0.5) * 3, cy = PY + y * C + C / 2 + (h2 - 0.5) * 3 - (Math.min(v, 1.7) * 4 - 3);
      if (v < 0.22) { blob2(b, cx, cy, 2 + v * 7, 2 + v * 6, WATER, () => 4, x0, y0, x1, y1, 1); continue; }
      const r = 3.3 + Math.min(v, 1.6) * 2.9 + h2 * 1.1, bonus = (v + (h3 - 0.5) * 0.7) > 0.95 ? 1 : 0;      // the bright step comes and goes cell by cell, so no band has a ruler edge
      blob2(b, cx, cy, r, r * 0.92, FOAM, (nx, ny) => clamp(HD.lit3(nx, ny) + bonus + 1, 2, 5), x0, y0, x1, y1, 0);
      if (v > 0.5 && h1 > 0.55) { const hx = Math.round((cx + r * 0.25) / 2) * 2, hy = Math.round((cy - r * 0.55) / 2) * 2; if (hx >= x0 && hy >= y0 && hx + 2 <= x1 && hy + 2 <= y1) b.rect(hx, hy, 2, 2, FOAM, 5, 0, 1); }
    }
  }
  function drawHead(b, s, px, py) {
    const id = s.id, cap = CAPS[s.cap], tired = s.tire < 8, rise = 1 - s.vis;
    const x = Math.round(px), y = Math.round(py + 5 * rise + Math.sin(g.t * 3 + s.n) * 0.8);
    b.ell(x, y + 5, 10, 4.5, '#9fdcf5', 4, 0, 1); b.ell(x, y + 5, 7, 2.8, WATER, 3, 0, 1);
    if (tired) { const w = Math.sin(g.t * 9 + s.n) * 3; HD.tube(b, x - 6, y + 3, x - 9, y - 6 + w, 1.4, 1.4, 'skin', 3, id); HD.tube(b, x + 6, y + 3, x + 9, y - 6 - w, 1.4, 1.4, 'skin', 3, id); }
    if (s.snork) { b.line(x + 4, y, x + 7, y - 11, 'gold', 4, 2, id); b.rect(x + 6, y - 13, 3, 3, 'red', 4, id); }
    b.ell(x, y, 5.6, 5.6, 'skin', (px2, py2, nx, ny) => HD.lit3(nx, ny) + 1, id);
    b.ell(x, y - 3.4, 5.8, 3.0, cap, (px2, py2, nx, ny) => HD.lit3(nx, ny) + 1, id);
    b.put(x - 2, y + 1, 'ink', 1, id); b.put(x + 2, y + 1, 'ink', 1, id);
    if (tired) { b.rect(x - 1, y + 3, 3, 2, 'ink', 1, id); } else b.rect(x - 1, y + 3, 3, 1, 'red', 2, id);
    b.outline(id);
  }
  function drawTip(b, s) { const x = Math.round(s.x + 6), y = Math.round(s.y - 9); b.ell(x, y + 4, 6, 2.6, '#9fdcf5', 4, 0, 1); b.rect(x - 1, y - 3, 3, 7, 'gold', 4, s.id); b.rect(x - 2, y - 4, 5, 2, 'red', 4, s.id); b.outline(s.id); }
  function drawBody(b, x, y, cap, id, wave) {      // a small saved figure standing on the deck
    HD.tube(b, x, y - 2, x, y + 8, 3.3, 3.3, cap, 3, id); b.ell(x, y - 6, 3.6, 3.7, 'skin', undefined, id); b.ell(x, y - 8, 3.8, 2.4, cap, (a, c, nx, ny) => HD.lit3(nx, ny) + 1, id);
    b.rect(x - 2, y + 8, 2, 5, 'skin', 3, id); b.rect(x + 1, y + 8, 2, 5, 'skin', 3, id);
    HD.tube(b, x + 3, y - 1, x + 5, y - 5 + (wave ? Math.sin(g.t * 8 + x) * 2 : 0), 1.1, 1.1, 'skin', 3, id); b.outline(id);
  }
  function drawBubble(b, bb) { const x = Math.round(bb.x), y = Math.round(bb.y), r = bb.r, id = 200;
    b.ell(x, y, r, r, '#c8b8ff', (px, py, nx, ny) => (nx * nx + ny * ny > 0.62 ? 4 : 3), id);
    b.ell(x - r * 0.2, y + r * 0.1, r * 0.55, r * 0.55, '#a8e8ff', 2, id);
    b.ell(x + r * 0.28, y - r * 0.38, r * 0.2, r * 0.14, 'white', 5, 0, 1); b.outline(id); }
  function draw() {
    HD.copyWin(NB, BG, 0, 0);
    const b = NB;
    drawFoam(b);
    // jet: nozzle on the left wall and streaks in the lane
    if (g.jet) { const ly = PY + g.jet.lane * C + C / 2, fl = g.jet.flash > 0 && Math.floor(g.t * 8) % 2 === 0;
      b.rect(PX - 10, ly - 8, 10, 16, 'ink', 2); b.rect(PX - 9, ly - 7, 8, 14, 'gold', 3); b.rect(PX - 9, ly - 7, 8, 2, 'gold', 5); b.rect(PX - 3, ly - 4, 3, 8, fl ? 'gold' : 'sp1', 4, 0, 1);
      for (let i = 0; i < 6; i++) { const x = PX + 4 + (((g.t * 130 + i * 56) % (PW - 8))), yy = ly + Math.sin(i * 2.1) * 8; b.rect(Math.round(x), Math.round(yy), 9, 1, 'sp1', 5, 0, 1); } }
    // swimmers
    g.swimmers.forEach((s) => { if (s.state !== 'in') return; if (s.head) drawHead(b, s, s.x, s.y); else if (s.tip) drawTip(b, s); });
    // glugs and rings
    g.parts.forEach((p) => { if (p.ring) { const k = 1 - p.life / p.max, rr = p.r + k * 12, n = Math.max(12, Math.round(rr * 3)); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.put(p.x + Math.cos(a) * rr, p.y + Math.sin(a) * rr * 0.7, p.ramp, p.life > p.max * 0.4 ? 5 : 3, 0, 1); } }
      else if (p.glug) { b.ell(p.x, p.y, 2.6, 2.6, 'sp1', 4, 0, 1); b.ell(p.x, p.y, 1.2, 1.2, 'white', 5, 0, 1); }
      else b.rect(Math.round(p.x), Math.round(p.y), 2, 2, p.ramp, p.life > p.max * 0.4 ? 5 : 3, 0, 1); });
    g.bubbles.forEach((bb) => drawBubble(b, bb));
    // hauled swimmers fly to their place on the deck
    g.hauls.forEach((h) => { const u = clamp(h.t / 0.7, 0, 1), tx = 96 + h.slot * 25, ty = 108, x = h.x0 + (tx - h.x0) * u, y = h.y0 + (ty - h.y0) * u - Math.sin(u * Math.PI) * 50;
      drawBody(b, x, y, CAPS[h.s.cap], 220, false); });
    // the saved, on the deck
    g.saved.forEach((sv, i) => { const hl = g.hauls.find((h) => h.slot === i && h.t < 0.7); if (!hl) drawBody(b, 96 + i * 25, 108, CAPS[sv.cap], 30 + i, true); });
    // the toddler with the wand, on the deck at the bottom left
    if (g.kid) { const x = 40, y = 606, wv = Math.sin(g.kid.t * 5);
      HD.tube(b, x, y + 4, x, y + 14, 4, 4, 'sp3', 3, 2); b.rect(x - 3, y + 14, 3, 6, 'skin', 3, 2); b.rect(x + 1, y + 14, 3, 6, 'skin', 3, 2); b.ell(x, y - 2, 5, 5, 'skin', undefined, 2); b.ell(x, y - 4, 5.2, 3, 'wood', 3, 2);
      b.put(x - 2, y - 1, 'ink', 1, 2); b.put(x + 2, y - 1, 'ink', 1, 2);
      HD.tube(b, x + 3, y + 6, x + 12, y - 4 + wv * 3, 1.3, 1.3, 'skin', 3, 2); b.line(x + 12, y - 4 + wv * 3, x + 18, y - 12 + wv * 3, 'rope', 3, 1, 2); b.ell(x + 20, y - 14 + wv * 3, 4, 4, 'sp2', 4, 2, 1); b.outline(2); }
    drawHud(b);
    HD.resolve(NB, null, o32, MOOD);
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; let dx = 0, dy = 0; if (g.shake > 0) { dx = Math.round((g.rand() - 0.5) * 4) * K; dy = Math.round((g.rand() - 0.5) * 4) * K; }
    ctx.fillStyle = '#0e2a3a'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.drawImage(off, dx, dy, W * K, H * K);
  }
  // text: the 5 x 7 house font at one size only (2 px a cell), light on a dark plate, aligned to the 2 px grid
  function tx(b, str, x, y, ramp, align, plate) {
    str = String(str).toUpperCase(); const w = str.length * 12 - 2; x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2;
    const x0 = Math.round((align === 'l' ? x : align === 'r' ? x - w : x - w / 2) / 2) * 2;
    if (plate) { b.rect(x0 - 4, y - 2, w + 8, 18, 'ink', 1, 0, 1); b.rect(x0 - 4, y - 2, w + 8, 2, 'ink', 3, 0, 1); }
    HD.btext(b, str, x0, y, ramp, 5, 'l', 2);
  }
  function drawHud(b) {
    tx(b, String(g.score), 350, 4, 'gold', 'r', true);
    tx(b, 'IN POOL ' + g.swimmers.filter((s) => s.state === 'in').length + (g.pending.length ? '+' + g.pending.length : ''), 350, 22, 'white', 'r', true);
    // ten pips: saved, lost, in the pool, not yet in
    for (let i = 0; i < TOTAL; i++) { const x = 100 + i * 12, y = 14, s = g.swimmers[i];
      const st = s ? s.state : 'later', ramp = st === 'saved' ? 'sp3' : st === 'under' ? 'red' : st === 'in' ? 'sp1' : 'stone';
      b.ell(x, y, 4, 4, ramp, st === 'later' ? 2 : 4, 0, 1); if (st === 'under') { b.line(x - 2, y - 2, x + 2, y + 2, 'white', 5, 1, 0, 1); b.line(x - 2, y + 2, x + 2, y - 2, 'white', 5, 1, 0, 1); } }
    tx(b, 'LOST ' + g.lost + '/' + MAXLOST, 350, 40, g.lost ? 'red' : 'white', 'r', true);
    if (g.t < 9 && !g.over) { tx(b, 'SOAP FOAM', 154, 30, 'sp1', 'c', true); tx(b, 'SWIPE TO BLOW FOAM', 215, 60, 'white', 'c', true); tx(b, 'TAP A HEAD TO HAUL IT', 215, 80, 'white', 'c', true); }
    // the breath bar under the pool, its label under the bar
    const bx = 28, by = 576, bw = 304;
    b.rect(bx - 2, by - 2, bw + 4, 18, 'ink', 1, 0, 1); b.rect(bx, by, bw, 14, 'ink', 3, 0, 1);
    const fw = Math.round(bw * g.breath / 100); if (fw > 0) b.rect(bx, by, fw, 14, g.lock ? 'red' : 'sp1', 4, 0, 1); if (fw > 0) b.rect(bx, by, fw, 4, g.lock ? 'red' : 'sp1', 5, 0, 1);
    tx(b, g.lock ? 'OUT OF BREATH' : 'BREATH', 180, 596, g.lock ? 'red' : 'white', 'c', true);
    if (g.t < 9 && !g.over) tx(b, 'FAST SWIPE COSTS BREATH', 180, 616, 'white', 'c', true);
    // call-out
    if (g.callT > 0 && g.call && !g.over) tx(b, g.call, 180, 150, g.callRamp, 'c', true);
    if (g.over && g.endT > 0.7) {
      const px = 40, py = 200, pw = 280, ph = 190;
      b.rect(px, py, pw, ph, 'ink', 1, 0, 1); b.rect(px + 4, py + 4, pw - 8, ph - 8, 'ink', 2, 0, 1); b.rect(px, py, pw, 4, g.won ? 'gold' : 'red', 4, 0, 1); b.rect(px, py + ph - 4, pw, 4, g.won ? 'gold' : 'red', 4, 0, 1);
      tx(b, g.won ? (g.lost === 0 ? 'ALL ACCOUNTED FOR!' : 'THE POOL IS CLEAR') : 'TOO MANY WENT UNDER', 180, py + 16, g.won ? 'gold' : 'red', 'c');
      tx(b, 'SCORE ' + g.score, 180, py + 44, 'white', 'c');
      tx(b, 'HAULED OUT ' + g.rescued + ' OF ' + TOTAL, 180, py + 72, 'cream', 'c');
      tx(b, 'LOST ' + g.lost, 180, py + 92, g.lost ? 'red' : 'white', 'c');
      tx(b, 'FOAM LEVEL ' + (g.step + 1), 180, py + 112, 'sp1', 'c');
      tx(b, 'TAP TO TRY AGAIN', 180, py + 154, 'gold', 'c');
    }
  }

  // ---------- boot ----------
  function start() {
    const root = document.getElementById('game') || document.body; root.innerHTML = '';
    cv = document.createElement('canvas'); ctx = cv.getContext('2d'); root.appendChild(cv);
    off = document.createElement('canvas'); off.width = W; off.height = H; octx = off.getContext('2d'); img = octx.createImageData(W, H); o32 = new Uint32Array(img.data.buffer);
    NB = HD.Buf(W, H); BG = buildBG();
    function layout() { const vw = window.innerWidth || W, vh = window.innerHeight || H, s = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * s), cssH = Math.floor(H * s);
      K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
      const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none'; }
    layout(); window.addEventListener('resize', layout);
    const seed0 = S.fixed ? S.seed : (Date.now() % 1000003);
    let runs = 0;
    function reset(seed) { runs++; newGame(seed === undefined ? (Date.now() % 1000003) + runs * 7919 : seed); ptr.down = false; }
    reset(seed0);
    if (!S.fixed) {
      const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
      cv.addEventListener('pointerdown', (e) => { e.preventDefault(); S.unlockAudio(); const [x, y] = pos(e); ptr.x = x; ptr.y = y; ptr.down = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ }
        if (g.over) { if (g.endT > 0.9) reset(); return; } tDown(x, y); });
      cv.addEventListener('pointermove', (e) => { const [x, y] = pos(e); ptr.x = x; ptr.y = y; });
      const up = (e) => { if (!ptr.down) return; const [x, y] = pos(e); ptr.x = x; ptr.y = y; ptr.down = false; tUp(); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', () => { ptr.down = false; g.T = null; });
      document.addEventListener('visibilitychange', () => { if (document.hidden) { ptr.down = false; g.T = null; } });
    }
    S.registerApi({
      observe: () => observe(), status: () => status(),
      reset: (seed) => { reset(seed === undefined ? S.seed : seed); },
      policies: { intended: makePolicy('mix'), hard: makePolicy('hard'), gentle: makePolicy('gentle') },
    });
    const DTMS = 1000 / 60;
    if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') draw(); }, loop: { sleep() {} } }; S.ready = true; if (S.mode === 'clip') draw(); }
    else { let acc = 0, last = performance.now();
      const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; tick(); acc -= DTMS; n++; } if (n >= 6) acc = 0; draw(); requestAnimationFrame(frame); };
      S.game = { canvas: cv, step: () => { tick(); draw(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame); }
  }
  start();
})();
