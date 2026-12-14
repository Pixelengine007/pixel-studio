// VERSION 2: first-seconds readability only (picture and staging, rules untouched): a sheep is seen sinking into the snow as the round starts, then a wool tuft and a kicking hoof show where it lies; every breath-hole sits on a faint warm bulge that swells with the breath; a wool flash when the crook is near a hole; one opening line.
// Drift Probe (grey-box toy, cycle 2): after a blizzard, find buried sheep by probing the snow with your crook, then dig them out.
// The decision, again and again: walk the cold field to a drift by the walls (sheep there only sometimes, but they last) or to a yellow
// breath-hole (something breathes there, sheep or hare, and snow is filling it). Rules in one place below; look drawn with shared/hd.js.
(function () {
  'use strict';
  const S = window.Studio, HD = window.HD, W = 360, H = 640, DT = 1 / 60, DTMS = 1000 / 60, TAU = Math.PI * 2, clamp = HD.clamp;
  HD.addRamp('snow', ['#56688f', '#6f84ae', '#8ea3cb', '#abbfe0', '#c7d7ee', '#e6f0fc']);
  HD.addRamp('ice', ['#2c4e78', '#44709a', '#6a9bc0', '#92c0dc', '#bce0f0', '#e8f8ff']);
  HD.addRamp('dusk', ['#0c0a1c', '#161430', '#221e46', '#322c5c', '#463e74', '#5e5490']);

  // ---------- the rules' numbers ----------
  const ROUND = 95, NEED = 7;                       // seconds of cold; adult sheep that must be saved
  const STEPS = [0, 16, 32, 46];                    // step 1 snow falls, 2 freed sheep wander back, 3 the stream cracks
  const FLD = { x0: 28, y0: 86, x1: 332, y1: 596 };
  const STREAM = { y0: 304, y1: 334, stones: [88, 272] };
  const FOLD = { x0: 256, y0: 534, x1: 334, y1: 598, cx: 296, cy: 568 };
  const DRIFTS = [{ x: 80, y: 98, r: 26 }, { x: 180, y: 96, r: 28 }, { x: 282, y: 98, r: 26 }, { x: 46, y: 178, r: 26 }, { x: 46, y: 262, r: 24 },
    { x: 314, y: 392, r: 26 }, { x: 314, y: 470, r: 24 }, { x: 72, y: 572, r: 28 }, { x: 160, y: 576, r: 24 }];
  const SPEED = 64, WADE = 0.5, PROBE_REACH = 22, DIG_REACH = 16, HIT_R = 10, NEAR_R = 26;
  const PROBE_T = 0.45, PROBE_DEEP = 0.9, DIG_FAST = 1.3, DIG_CAREFUL = 3.0, HOLD_T = 0.35, WHISTLE_T = 0.4;
  const HOLE_LIFE = 16, FILL = [1, 1.7, 1.7, 2.0];
  const WALL_DRAIN = 1.15, HOLE_DRAIN = 3.4;

  S.defineSfx('probe', [{ type: 'noise', at: 0, dur: 0.09, vol: 0.2, bp: 1400, q: 0.8 }, { type: 'triangle', f0: 520, f1: 300, at: 0, dur: 0.08, vol: 0.1 }]);
  S.defineSfx('hit', [{ type: 'triangle', f0: 620, f1: 540, at: 0, dur: 0.12, vol: 0.16 }, { type: 'triangle', f0: 540, f1: 700, at: 0.12, dur: 0.16, vol: 0.14 }]);
  S.defineSfx('miss', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.06, bp: 900, q: 1 }]);
  S.defineSfx('dig', [{ type: 'noise', at: 0, dur: 0.1, vol: 0.14, bp: 1100, q: 0.9 }]);
  S.defineSfx('free', [{ type: 'noise', at: 0, dur: 0.3, vol: 0.2, bp: 1800, q: 0.7 }, { type: 'triangle', f0: 660, f1: 600, at: 0.05, dur: 0.14, vol: 0.18 }, { type: 'triangle', f0: 600, f1: 780, at: 0.2, dur: 0.2, vol: 0.18 }, { type: 'square', f0: 1047, f1: 1047, at: 0.4, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('hare', [{ type: 'square', f0: 1200, f1: 1800, at: 0, dur: 0.08, vol: 0.07 }, { type: 'noise', at: 0, dur: 0.18, vol: 0.1, bp: 2400, q: 1 }]);
  S.defineSfx('collapse', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.34, bp: 600, q: 0.5 }, { type: 'sawtooth', f0: 400, f1: 90, at: 0, dur: 0.4, vol: 0.12 }]);
  S.defineSfx('whistle', [{ type: 'sine', f0: 1500, f1: 2300, at: 0, dur: 0.3, vol: 0.09 }]);
  S.defineSfx('crack', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.2, bp: 3000, q: 2 }, { type: 'square', f0: 1400, f1: 500, at: 0, dur: 0.1, vol: 0.06 }]);
  S.defineSfx('stage', [{ type: 'sine', f0: 880, f1: 880, at: 0, dur: 0.12, vol: 0.08 }, { type: 'sine', f0: 660, f1: 660, at: 0.14, dur: 0.2, vol: 0.08 }]);
  S.defineSfx('frozen', [{ type: 'triangle', f0: 520, f1: 260, at: 0, dur: 0.4, vol: 0.12 }]);
  S.defineSfx('sink', [{ type: 'noise', at: 0, dur: 0.25, vol: 0.12, bp: 700, q: 0.7 }, { type: 'triangle', f0: 500, f1: 300, at: 0, dur: 0.25, vol: 0.1 }]);
  S.defineSfx('end', [{ type: 'triangle', f0: 440, f1: 330, at: 0, dur: 0.3, vol: 0.12 }, { type: 'triangle', f0: 330, f1: 220, at: 0.3, dur: 0.5, vol: 0.12 }]);

  let G = null, press = null, queued = null;
  const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
  const stepOf = (t) => (t >= STEPS[3] ? 3 : t >= STEPS[2] ? 2 : t >= STEPS[1] ? 1 : 0);
  const inDrift = (x, y) => DRIFTS.some((d) => dist(x, y, d.x, d.y) < d.r);
  const inStream = (y) => y > STREAM.y0 - 4 && y < STREAM.y1 + 4;

  // ---------- one round, from a seed ----------
  function reset(seed) {
    if (seed !== undefined) S.seed = seed;
    const rand = S.rng(S.seed * 977 + 5), rnd = (a, b) => a + (b - a) * rand();
    G = { rand, rnd, t: 0, step: 0, mode: S.fixed ? 'play' : (G && G.mode === 'end' ? 'play' : (G ? G.mode : 'title')), et: 0, frame: 0, score: 0, saved: 0, lambs: 0, lostLambs: 0, frozen: 0, sunk: 0,
      shep: { x: 180, y: 432, state: 'idle', path: [], act: null, timer: 0, dur: 0, face: 1, anim: 0, tx: 0, ty: 0, careful: false, crackT: 0 },
      sheep: [], holes: [], marks: [], dimples: [], sunkAt: [], parts: [], floats: [], hares: [], banner: '', bannerT: 0, won: false, hinted: false, nextId: 1, digs: [], lastEvent: '' };
    const placed = [];
    const place = (near, minD) => {
      for (let n = 0; n < 400; n++) {
        const x = rnd(FLD.x0 + 14, FLD.x1 - 14), y = rnd(FLD.y0 + 20, FLD.y1 - 14);
        if (inStream(y) || (y > STREAM.y0 - 22 && y < STREAM.y1 + 22)) continue;
        if (x > FOLD.x0 - 16 && y > FOLD.y0 - 16) continue;
        if (DRIFTS.some((d) => dist(x, y, d.x, d.y) < d.r + 18)) continue;
        if (placed.some((p) => dist(x, y, p.x, p.y) < (minD || 52))) continue;
        if (near && dist(x, y, G.shep.x, G.shep.y) > near) continue;
        placed.push({ x, y }); return { x, y };
      }
      const x = rnd(FLD.x0 + 20, FLD.x1 - 20), y = rnd(FLD.y0 + 30, STREAM.y0 - 30); placed.push({ x, y }); return { x, y };
    };
    const mkSheep = (o) => { const s = Object.assign({ id: G.nextId++, state: 'buried', warm: 100, twin: false, big: false, kind: 'wall', start: 0, drain: WALL_DRAIN, lambs: [], award: 0, strayT: 0, hole: null, tx: 0, ty: 0, face: 1, anim: 0, fx: 0, fy: 0, stray: 0 }, o); G.sheep.push(s); return s; };
    const addLambs = (s) => { const a = rnd(0, TAU); s.lambs = [{ x: s.x + Math.cos(a) * 14, y: s.y + Math.sin(a) * 14, found: false }, { x: s.x - Math.cos(a) * 14, y: s.y - Math.sin(a) * 14, found: false }]; };
    // sheep in wall drifts: three of nine, one of them a ewe sheltering twins
    const order = DRIFTS.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    for (let k = 0; k < 3; k++) {
      const d = DRIFTS[order[k]], a = rnd(0, TAU), r = rnd(0, 14), s = mkSheep({ x: d.x + Math.cos(a) * r, y: d.y + Math.sin(a) * r, kind: 'wall', twin: k === 0, big: k === 0, drain: k === 0 ? 1.0 : WALL_DRAIN });
      if (s.twin) addLambs(s);
    }
    // sheep that breathe through a hole: five, the last late and a twin ewe, one a ram (big, no lambs)
    const times = [1.5, 6, 12, 19, 28, 44], ram = Math.floor(rnd(0, 5));
    for (let k = 0; k < 6; k++) {
      const p = place(k === 0 ? 170 : 0), tw = k === 5, rm = k === ram, open = Math.max(0.5, times[k] + rnd(-3, 3));
      const s = mkSheep({ x: p.x, y: p.y, kind: 'hole', twin: tw, big: tw || rm, start: open, drain: tw ? 2.4 : rm ? 2.6 : HOLE_DRAIN });
      if (tw) addLambs(s);
      s.hole = { id: G.nextId++, x: p.x, y: p.y, sheep: s, open, age: 0, closed: false, period: rnd(1.5, 2.3), r: tw || rm ? 7 : rnd(4.5, 6.5) };
      G.holes.push(s.hole);
    }
    // hares: yellow holes with nothing under them but a hare
    for (let k = 0; k < 6; k++) {
      const p = place(0, 40);
      G.holes.push({ id: G.nextId++, x: p.x, y: p.y, sheep: null, open: k === 0 ? 0.5 : rnd(2, 72), age: 0, closed: false, period: rnd(0.6, 1.7), r: rnd(3, 5.5) });
    }
    G.opener = G.sheep.find((q) => q.kind === 'hole'); G.banner = 'THE FLOCK IS BURIED - PROBE THE SNOW'; G.bannerT = 5;
    press = null; queued = null;
  }

  const addMark = (m) => { m.id = G.nextId++; G.marks.push(m); return m; };
  const float = (txt, x, y, ramp) => G.floats.push({ txt, x, y, t: 0, ramp: ramp || 'gold' });
  const puff = (x, y, n, ramp, sp, up) => { for (let i = 0; i < n; i++) { const a = G.rand() * TAU, v = sp * (0.3 + G.rand() * 0.7); G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (up || 0), life: 0.4 + G.rand() * 0.5, ramp, s: G.rand() < 0.3 ? 2 : 1, g: 120 }); } };
  const holeSpeed = () => FILL[G.step];
  const holeVisible = (h) => G.t >= h.open && !h.closed;
  const holeLeft = (h) => (HOLE_LIFE - h.age) / holeSpeed();

  // ---------- input: a tap names what it means ----------
  function classify(x, y) {
    if (y < 44) return { type: 'none' };
    for (const s of G.sheep) if (s.state === 'freed' && dist(x, y, s.x, s.y - 4) < 24) return { type: 'whistle', s };
    let best = null, bd = 20;
    for (const m of G.marks) if (m.kind === 'hit' && !m.dug && m.s.state === 'found') { const d = dist(x, y, m.x, m.y); if (d < bd) { bd = d; best = m; } }
    if (best) return { type: 'marker', m: best };
    return { type: 'probe', x: clamp(x, FLD.x0, FLD.x1), y: clamp(y, FLD.y0, FLD.y1) };
  }
  function planWalk(tx, ty, reach) {
    const s = G.shep, d = dist(tx, ty, s.x, s.y); if (d <= reach) return [];
    let ex = tx - (tx - s.x) / d * reach, ey = ty - (ty - s.y) / d * reach; ex = clamp(ex, FLD.x0 - 6, FLD.x1 + 6); ey = clamp(ey, FLD.y0 - 6, FLD.y1 + 6);
    const pts = [];
    if (G.step >= 3) {      // the ice holds only at the stepping stones
      const lo = STREAM.y0 - 6, hi = STREAM.y1 + 6;
      if ((s.y < lo && ey > hi) || (s.y > hi && ey < lo)) {
        const sx = STREAM.stones.reduce((a, c) => (Math.abs(s.x - c) + Math.abs(c - ex) < Math.abs(s.x - a) + Math.abs(a - ex) ? c : a));
        pts.push([sx, s.y < lo ? lo : hi], [sx, s.y < lo ? hi : lo]);
      }
    }
    pts.push([ex, ey]); return pts;
  }
  function issue(cmd, careful) {
    const s = G.shep;
    if (cmd.type === 'whistle') { s.state = 'whistle'; s.timer = 0; s.dur = WHISTLE_T; s.face = cmd.s.x >= s.x ? 1 : -1; cmd.s.state = 'called'; cmd.s.tx = FOLD.cx + G.rnd(-24, 24); cmd.s.ty = FOLD.cy + G.rnd(-18, 18); S.sfx('whistle'); return; }
    if (cmd.type === 'marker') { s.path = planWalk(cmd.m.x, cmd.m.y, DIG_REACH); s.act = { type: 'dig', m: cmd.m, careful }; }
    else if (cmd.type === 'probe') { s.path = planWalk(cmd.x, cmd.y, PROBE_REACH); s.act = { type: 'probe', x: cmd.x, y: cmd.y }; }
    else return;
    s.state = 'walk'; G.hinted = true;
  }
  function handleInput(I) {
    const s = G.shep;
    if (I.pressed) { press = { x: I.x, y: I.y, t: 0, target: classify(I.x, I.y) }; if (press.target.type !== 'marker') { if (s.state === 'idle' || s.state === 'walk') issue(press.target, false); else queued = { cmd: press.target, careful: false }; if (press.target.type !== 'marker') press = null; } }
    if (press) {
      press.t += DT;
      if (I.released || (I.down && press.t >= HOLD_T)) { const careful = press.t >= HOLD_T; if (s.state === 'idle' || s.state === 'walk') issue(press.target, careful); else queued = { cmd: press.target, careful }; press = null; }
    }
    if (queued && (s.state === 'idle')) { const q = queued; queued = null; if (q.cmd.type !== 'marker' || (q.cmd.m.s.state === 'found')) issue(q.cmd, q.careful); }
  }

  // ---------- the probe ----------
  function buriedUnits() {
    const u = [];
    for (const s of G.sheep) if (s.state === 'buried' || s.state === 'found') {
      u.push({ s, x: s.x, y: s.y, lamb: null });
      s.lambs.forEach((l) => { if (!l.found && s.state !== 'digging') u.push({ s, x: l.x, y: l.y, lamb: l }); });
    }
    return u;
  }
  function doProbe(px, py) {
    // a hare under an open hole
    for (const h of G.holes) if (!h.sheep && holeVisible(h) && dist(px, py, h.x, h.y) <= HIT_R) {
      h.closed = true; G.hares.push({ x: h.x, y: h.y, vx: G.rnd(-1, 1) > 0 ? 90 : -90, vy: G.rnd(-40, 40), t: 0 }); addMark({ x: px, y: py, kind: 'hare', t: G.t }); S.sfx('hare'); float('HARE', h.x, h.y - 14, 'white'); puff(h.x, h.y, 8, 'white', 50, 20); return;
    }
    let best = null, bd = 1e9;
    for (const u of buriedUnits()) { const d = dist(px, py, u.x, u.y); if (d < bd) { bd = d; best = u; } }
    if (best && bd <= HIT_R) {
      const s = best.s;
      if (best.lamb) { best.lamb.found = true; addMark({ x: best.lamb.x, y: best.lamb.y, kind: 'lamb', s, t: G.t }); S.sfx('hit'); float('LAMB!', best.lamb.x, best.lamb.y - 12, 'cream'); return; }
      if (s.state === 'found') return;
      s.state = 'found'; s.foundAt = G.t;
      if (s.hole && !s.hole.closed) { s.fresh = Math.round(60 * clamp(1 - s.hole.age / HOLE_LIFE, 0, 1)); }
      addMark({ x: s.x, y: s.y, kind: 'hit', s, big: s.big, dug: false, t: G.t }); S.sfx('hit'); float(s.big ? 'WIDE WOOL!' : 'WOOL!', s.x, s.y - 14, 'cream'); return;
    }
    if (G.marks.some((m) => (m.kind === 'miss' || m.kind === 'near') && dist(m.x, m.y, px, py) < 5)) { S.sfx('miss'); return; }
    if (best && bd <= NEAR_R) { const q = Math.max(6, Math.round(bd / 6) * 6), dx = best.x - px, dy = best.y - py, l = Math.hypot(dx, dy) || 1; addMark({ x: px, y: py, kind: 'near', ax: dx / l * q, ay: dy / l * q, t: G.t }); S.sfx('hit', 0.7); return; }
    addMark({ x: px, y: py, kind: 'miss', t: G.t }); S.sfx('miss');
  }

  // ---------- digging ----------
  function finishDig(m, careful) {
    const s = m.s, lambsFound = s.lambs.length > 0 && s.lambs.every((l) => l.found);
    m.dug = true; s.state = G.step >= 2 && !s.twin ? 'freed' : 'called'; s.strayT = 5; s.tx = FOLD.cx + G.rnd(-24, 24); s.ty = FOLD.cy + G.rnd(-18, 18); s.fx = s.x; s.fy = s.y;
    G.digs.push({ x: s.x, y: s.y }); S.sfx('free'); puff(s.x, s.y - 4, 16, 'white', 70, 30);
    s.award = 100 + Math.round(s.warm * 0.5) + (s.fresh || 0); G.score += s.award; G.saved += 1; float('+' + s.award, s.x, s.y - 18, 'gold');
    if (s.twin) {
      if (careful || lambsFound) { s.lambsOk = true; G.lambs += 2; G.score += 160; float('TWINS +160', s.x, s.y - 30, 'gold'); }
      else { G.lostLambs += 2; G.score = Math.max(0, G.score - 30); S.sfx('collapse'); G.shake = 0.5; puff(s.x, s.y, 26, 'snow', 90, 20); float('BANK FELL ON THE LAMBS', s.x, s.y - 30, 'red'); }
    }
  }

  // ---------- the clock of the round ----------
  function update() {
    const dt = DT, s = G.shep;
    G.t += dt; const ns = stepOf(G.t);
    if (ns !== G.step) {
      G.step = ns; S.sfx('stage');
      G.banner = ns === 1 ? 'SNOW FALLS - HOLES FILL FAST' : ns === 2 ? 'FREED SHEEP WANDER - WHISTLE THEM' : 'THE STREAM CRACKS - USE THE STONES'; G.bannerT = 4;
    }
    if (G.bannerT > 0) G.bannerT -= dt;
    if (G.shake > 0) G.shake -= dt;
    // holes fill
    for (const h of G.holes) if (G.t >= h.open && !h.closed) { h.age += dt * holeSpeed(); if (h.age >= HOLE_LIFE) { h.closed = true; G.dimples.push({ x: h.x, y: h.y, sheep: !!h.sheep }); } }
    // warmth
    for (const sh of G.sheep) {
      if ((sh.state === 'buried' || sh.state === 'found' || sh.state === 'digging') && G.t >= sh.start) {
        sh.warm -= sh.drain * dt;
        if (sh.warm <= 0) {
          sh.warm = 0; sh.state = 'dead'; G.frozen += 1; S.sfx('frozen'); float('FROZEN', sh.x, sh.y - 12, 'sp1');
          G.marks.forEach((m) => { if (m.s === sh) m.dead = true; });
          if (s.act && s.act.m && s.act.m.s === sh) { s.state = 'idle'; s.act = null; s.path = []; }
        }
      }
    }
    // the shepherd
    s.anim += dt;
    if (s.state === 'walk') {
      if (s.act && s.act.m && s.act.m.s.state !== 'found') { s.state = 'idle'; s.act = null; s.path = []; }
      else if (!s.path.length) startAct();
      else {
        const p = s.path[0], d = dist(s.x, s.y, p[0], p[1]), k = inDrift(s.x, s.y) ? WADE : 1, v = SPEED * k * dt;
        s.face = p[0] >= s.x ? 1 : -1;
        if (d <= v) { s.x = p[0]; s.y = p[1]; s.path.shift(); } else { s.x += (p[0] - s.x) / d * v; s.y += (p[1] - s.y) / d * v; }
        if (G.step >= 3 && inStream(s.y)) { s.crackT -= dt; if (s.crackT <= 0) { s.crackT = 0.32; S.sfx('crack'); puff(s.x, s.y, 3, 'ice', 30, 5); } }
        if (!s.path.length && s.state === 'walk') startAct();
      }
    } else if (s.state === 'probe' || s.state === 'dig' || s.state === 'whistle') {
      s.timer += dt;
      if (s.state === 'dig' && Math.floor(s.timer * 6) !== Math.floor((s.timer - dt) * 6)) { S.sfx('dig'); puff(s.act.m.x, s.act.m.y, 3, 'snow', 40, 25); }
      if (s.timer >= s.dur) {
        const a = s.act; s.state = 'idle'; s.act = null;
        if (a && a.type === 'probe') doProbe(a.x, a.y);
        else if (a && a.type === 'dig') { if (a.m.s.state === 'digging') finishDig(a.m, a.careful); }
      }
    }
    // freed sheep: trot to the fold, or wander back into a drift
    for (const sh of G.sheep) {
      if (sh.state === 'called') { const d = dist(sh.x, sh.y, sh.tx, sh.ty), v = 40 * dt; sh.face = sh.tx >= sh.x ? 1 : -1; sh.anim += dt; if (d <= v) { sh.x = sh.tx; sh.y = sh.ty; sh.state = 'folded'; } else { sh.x += (sh.tx - sh.x) / d * v; sh.y += (sh.ty - sh.y) / d * v; } }
      else if (sh.state === 'freed') {
        sh.strayT -= dt;
        if (sh.strayT <= 0) { let bd = 1e9, bi = 0; DRIFTS.forEach((d, i) => { const q = dist(sh.x, sh.y, d.x, d.y); if (q < bd) { bd = q; bi = i; } }); sh.dr = bi; sh.state = 'strayed'; sh.stray = 0; float('WANDERING!', sh.x, sh.y - 16, 'red'); }
      } else if (sh.state === 'strayed') {
        const d = DRIFTS[sh.dr], q = dist(sh.x, sh.y, d.x, d.y), v = 20 * dt; sh.face = d.x >= sh.x ? 1 : -1; sh.anim += dt; sh.stray += dt;
        if (q <= 8 || sh.stray > 9) {
          sh.state = 'buried'; sh.warm = Math.min(sh.warm, 55); sh.kind = 'wall'; sh.drain = WALL_DRAIN; sh.start = 0; sh.hole = null; sh.big = false; sh.fresh = 0;
          G.saved -= 1; G.score = Math.max(0, G.score - sh.award); sh.award = 0; G.sunk += 1; G.sunkAt.push({ x: sh.x, y: sh.y }); S.sfx('sink'); puff(sh.x, sh.y, 12, 'white', 50, 20); float('BURIED AGAIN', sh.x, sh.y - 14, 'red');
          G.marks.forEach((m) => { if (m.s === sh) m.gone = true; });
        } else { sh.x += (d.x - sh.x) / q * v; sh.y += (d.y - sh.y) / q * v; }
      }
    }
    G.hares.forEach((h) => { h.t += dt; h.x += h.vx * dt; h.y += h.vy * dt; }); G.hares = G.hares.filter((h) => h.t < 1.2);
    G.parts.forEach((p) => { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }); G.parts = G.parts.filter((p) => p.life > 0);
    G.floats.forEach((f) => { f.t += dt; f.y -= 14 * dt; }); G.floats = G.floats.filter((f) => f.t < 1.4);
    // the end
    const adults = G.sheep.filter((q) => q.state === 'folded' || q.state === 'called' || q.state === 'dead');
    if (G.t >= ROUND || adults.length === G.sheep.length) finish();
  }
  function startAct() {
    const s = G.shep, a = s.act; if (!a) { s.state = 'idle'; return; }
    s.timer = 0;
    if (a.type === 'probe') { s.state = 'probe'; s.dur = inDrift(a.x, a.y) ? PROBE_DEEP : PROBE_T; s.face = a.x >= s.x ? 1 : -1; S.sfx('probe'); }
    else if (a.type === 'dig') { if (a.m.s.state !== 'found') { s.state = 'idle'; s.act = null; return; } a.m.s.state = 'digging'; s.state = 'dig'; s.dur = a.careful ? DIG_CAREFUL : DIG_FAST; s.face = a.m.x >= s.x ? 1 : -1; }
  }
  function finish() {
    if (G.mode === 'end') return;
    G.won = G.saved >= NEED; G.mode = 'end'; G.et = 0; S.sfx(G.won ? 'free' : 'end');
  }
  function tick() {
    S.input.update(); const I = S.input;
    if (!G) return;
    if (G.mode === 'title') { if (I.pressed && !S.fixed) { G.mode = 'play'; } return; }
    if (G.mode === 'end') { G.et += DT; if (!S.fixed && G.et > 0.9 && I.pressed) { S.seed += 1; reset(S.seed); G.mode = 'play'; } return; }
    G.frame += 1; handleInput(I); update();
  }

  // ---------- what a player can see ----------
  function observe() {
    const s = G.shep;
    return {
      mode: G.mode, t: G.t, step: G.step, timeLeft: ROUND - G.t, saved: G.saved, need: NEED, speed: SPEED,
      shep: { x: s.x, y: s.y, busy: s.state !== 'idle' || !!queued },
      drifts: DRIFTS.map((d) => ({ x: d.x, y: d.y, r: d.r })),
      holes: G.holes.filter(holeVisible).map((h) => ({ id: h.id, x: h.x, y: h.y, r: h.r, period: h.period, life: holeLeft(h) })),
      dimples: G.dimples.map((d) => ({ x: d.x, y: d.y })).concat(G.sunkAt.map((d) => ({ x: d.x, y: d.y, sunk: true }))),
      marks: G.marks.filter((m) => !m.gone).map((m) => ({ id: m.id, x: m.x, y: m.y, kind: m.kind, ax: m.ax || 0, ay: m.ay || 0, big: !!m.big, dug: !!m.dug || (m.s && m.s.state !== 'found' && m.kind === 'hit'), warm: m.s ? m.s.warm / 100 : 1, dead: !!m.dead })),
      freed: G.sheep.filter((q) => q.state === 'freed' || q.state === 'strayed' || q.state === 'called' || q.state === 'folded').map((q) => ({ x: q.x, y: q.y, state: q.state })),
      stream: { y0: STREAM.y0, y1: STREAM.y1, stones: STREAM.stones },
    };
  }
  function status() {
    const over = G.mode === 'end';
    return { state: over ? (G.won ? 'won' : 'lost') : 'playing', over, won: over && G.won, score: G.score, step: G.step, time: G.t, saved: G.saved, lambs: G.lambs };
  }

  // the intended player: reads only observe(); holes first when they breathe like a sheep and can be reached before they fill, else the walls
  const memo = { cmd: null, followed: new Set() };
  const player = (mode) => function (o, f) { return intended(o, f, mode); };
  function intended(o, f, mode) {
    if (f === 0) { memo.cmd = null; memo.followed = new Set(); }
    const c = memo.cmd;
    if (c) { if (c.i < c.hold) { c.i += 1; return { down: true, x: c.x, y: c.y }; } memo.cmd = null; return { down: false }; }
    if (o.mode !== 'play' || o.shep.busy) return { down: false };
    const a = choose(o, mode); if (!a) return { down: false };
    memo.cmd = { x: a.x, y: a.y, hold: a.hold || 1, i: 1 }; return { down: true, x: a.x, y: a.y };
  }
  function choose(o, mode) {
    const s = o.shep, D = (x, y) => Math.hypot(x - s.x, y - s.y), T = (x, y, r) => Math.max(0, D(x, y) - r) / o.speed, marked = (x, y, r) => o.marks.some((m) => Math.hypot(m.x - x, m.y - y) < r);
    for (const fr of o.freed) if (fr.state === 'freed') return { x: fr.x, y: fr.y - 4 };
    let best = null, bs = 1e9;
    for (const m of o.marks) if (m.kind === 'hit' && !m.dug && !m.dead) { const sc = D(m.x, m.y) + m.warm * 120; if (sc < bs) { bs = sc; best = m; } }
    if (best) return { x: best.x, y: best.y, hold: best.big ? 24 : 1 };
    for (const m of o.marks) if (m.kind === 'near' && !memo.followed.has(m.id)) { const tx = m.x + m.ax, ty = m.y + m.ay; memo.followed.add(m.id); if (!marked(tx, ty, 4)) return { x: tx, y: ty }; }
    let hb = null, hs = -1;
    if (mode === 'wallfirst') { const dr = nearestDrift(o, D, T, marked); if (dr) return dr; }
    for (const h of o.holes) {
      if ((h.period < 1.62 && mode !== 'holesall') || marked(h.x, h.y, 6)) continue; const tt = T(h.x, h.y, PROBE_REACH) + 0.5; if (tt + 0.3 > h.life) continue;
      const sc = 1 / (tt + 1.5) + 0.6 / h.life; if (sc > hs) { hs = sc; hb = h; }
    }
    if (hb) return { x: hb.x, y: hb.y };
    for (const d of o.dimples) if (d.sunk && !marked(d.x, d.y, 8)) return { x: d.x, y: d.y };
    if (mode === 'holesonly' || mode === 'holesall') { for (const h of o.holes) if (!marked(h.x, h.y, 6)) return { x: h.x, y: h.y }; return null; }
    let db = null, dd = 1e9;
    for (const d of o.drifts) { if (marked(d.x, d.y, 10)) continue; const t = T(d.x, d.y, PROBE_REACH); if (t < dd) { dd = t; db = d; } }
    if (db) return { x: db.x, y: db.y };
    for (const h of o.holes) if (!marked(h.x, h.y, 6)) { const tt = T(h.x, h.y, PROBE_REACH) + 0.5; if (tt + 0.3 < h.life) return { x: h.x, y: h.y }; }
    let bq = null, qd = 1e9;
    for (const d of o.dimples) if (!marked(d.x, d.y, 8)) { const t = T(d.x, d.y, PROBE_REACH); if (t < qd) { qd = t; bq = d; } }
    return bq ? { x: bq.x, y: bq.y } : null;
  }

  function nearestDrift(o, D, T, marked) { let db = null, dd = 1e9; for (const d of o.drifts) { if (marked(d.x, d.y, 10)) continue; const t = T(d.x, d.y, PROBE_REACH); if (t < dd) { dd = t; db = d; } } return db ? { x: db.x, y: db.y } : null; }

  // ---------- drawing ----------
  const root = document.getElementById('game') || document.body; root.innerHTML = '';
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'); root.appendChild(cv);
  const off = document.createElement('canvas'); off.width = W; off.height = H; const octx = off.getContext('2d'), img = octx.createImageData(W, H), o32 = new Uint32Array(img.data.buffer);
  const NB = HD.Buf(W, H, true), BASE = HD.Buf(W, H, true);
  let K = 3, baseStep = -1;
  function layout() {
    const vw = window.innerWidth || W, vh = window.innerHeight || H, sc = Math.min(vw / W, vh / H), dpr = window.devicePixelRatio || 1, cssW = Math.floor(W * sc), cssH = Math.floor(H * sc);
    K = S.mode === 'clip' ? 3 : Math.max(1, Math.min(6, Math.ceil(cssW * dpr / W))); cv.width = W * K; cv.height = H * K; cv.style.width = cssW + 'px'; cv.style.height = cssH + 'px'; cv.style.imageRendering = 'pixelated';
    const rot = document.getElementById('rotate'); if (rot) rot.style.display = (vw > vh * 1.15 && ('ontouchstart' in window)) ? 'flex' : 'none';
  }
  layout(); window.addEventListener('resize', layout);
  if (!S.fixed) {
    const pos = (e) => { const r = cv.getBoundingClientRect(); S.input.x = (e.clientX - r.left) / r.width * W; S.input.y = (e.clientY - r.top) / r.height * H; };
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); pos(e); S.input.down = true; S.input._tap = true; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } S.unlockAudio(); });
    cv.addEventListener('pointermove', pos);
    const up = (e) => { pos(e); S.input.down = false; S.unlockAudio(); }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }

  function stone(b, x0, y0, x1, y1, id) {      // a dry-stone wall: rows of blocks, a snow cap
    const h = y1 - y0, w = x1 - x0, horiz = w >= h;
    if (horiz) { b.rect(x0, y0, w, h, 'stone', 2, id); for (let r = 0; r < Math.ceil(h / 6); r++) for (let x = x0 + (r % 2) * 7; x < x1; x += 14) { b.rect(x, y0 + r * 6, 13, 5, 'stone', 3 + ((x / 14 + r) % 3 === 0 ? 1 : 0), id); } b.rect(x0, y0 - 2, w, 3, 'snow', 5, id); b.rect(x0, y0 + h, w, 1, 'stone', 0, id); }
    else { b.rect(x0, y0, w, h, 'stone', 2, id); for (let r = 0; r < Math.ceil(h / 6); r++) for (let q = 0; q < Math.ceil(w / 7); q++) b.rect(x0 + q * 7 + (r % 2) * 3, y0 + r * 6, 6, 5, 'stone', 3 + ((q + r) % 3 === 0 ? 1 : 0), id); b.rect(x0 - 1, y0, 2, h, 'snow', 5, id); b.rect(x1 - 1, y0, 1, h, 'stone', 1, id); }
  }
  function buildBase() {
    const b = BASE; HD.clear(b); baseStep = G.step;
    b.rect(0, 0, W, 72, 'dusk', 2); for (let i = 0; i < 26; i++) b.rect(HD.hash(i, 1) * W, HD.hash(i, 2) * 40, 1, 1, 'white', 5, 0, 1);      // dusk sky above the top wall
    b.ell(60, 52, 30, 12, 'dusk', 3); b.ell(250, 56, 46, 14, 'dusk', 3);
    b.rect(0, 72, W, H - 72, 'snow', 4);
    for (let i = 0; i < 16; i++) { const x = HD.hash(i, 3) * W, y = 100 + HD.hash(i, 4) * 500, rx = 36 + HD.hash(i, 5) * 40, ry = 6 + HD.hash(i, 6) * 8; b.ell(x, y + 3, rx, ry, 'snow', 3); b.ell(x + 2, y, rx, ry, 'snow', 5); }
    // the stream: frozen, with cracks that grow as the night goes on
    b.rect(0, STREAM.y0, W, STREAM.y1 - STREAM.y0, 'ice', 3); b.rect(0, STREAM.y0, W, 3, 'ice', 5); b.rect(0, STREAM.y1 - 3, W, 3, 'ice', 2);
    for (let i = 0; i < 6 + G.step * 6; i++) { const x = HD.hash(i, 7) * W, y = STREAM.y0 + 6 + HD.hash(i, 8) * 18, l = 10 + HD.hash(i, 9) * 20; b.line(x, y, x + l, y + (HD.hash(i, 10) - 0.5) * 8, 'ice', G.step >= 3 ? 0 : 1, 1); }
    STREAM.stones.forEach((sx) => { for (let k = 0; k < 3; k++) { b.ell(sx - 14 + k * 14, STREAM.y0 + 8 + (k % 2) * 6 + 6, 7, 5, 'rock', undefined); b.ell(sx - 14 + k * 14, STREAM.y0 + 5 + (k % 2) * 6 + 6, 5, 3, 'snow', 5); } });
    // the fold
    b.rect(FOLD.x0, FOLD.y0, FOLD.x1 - FOLD.x0, FOLD.y1 - FOLD.y0, 'straw', 3);
    for (let x = FOLD.x0; x <= FOLD.x1; x += 8) { b.rect(x, FOLD.y0 - 6, 2, 8, 'wood', 3); b.rect(x, FOLD.y1 - 6, 2, 8, 'wood', 3); }
    for (let y = FOLD.y0; y <= FOLD.y1; y += 8) b.rect(FOLD.x0 - 1, y - 6, 2, 8, 'wood', 3);
    b.rect(FOLD.x0, FOLD.y0 - 4, FOLD.x1 - FOLD.x0, 2, 'wood', 4); b.rect(FOLD.x0, FOLD.y1 - 4, FOLD.x1 - FOLD.x0, 2, 'wood', 4); b.rect(FOLD.x0 - 1, FOLD.y0, 2, FOLD.y1 - FOLD.y0, 'wood', 4);
    // drifts piled against the walls
    DRIFTS.forEach((d, i) => { b.ell(d.x + 2, d.y + 8, d.r * 1.25, d.r * 0.55, 'snow', 2); b.ell(d.x, d.y, d.r * 1.15, d.r * 0.85, 'snow'); b.ell(d.x + 3, d.y - 4, d.r * 0.62, d.r * 0.38, 'snow', 5); });
    // walls last, so the drifts lean on them
    stone(b, 12, 70, 348, 82, 0); stone(b, 6, 70, 18, 610, 0); stone(b, 342, 70, 354, 610, 0); stone(b, 6, 604, 354, 616, 0);
    b.rect(0, 616, W, 24, 'dusk', 2);
  }
  function drawSheep(b, x, y, id, o) {
    x = Math.round(x); y = Math.round(y); const f = o.face || 1, bob = o.bob || 0;
    b.ell(x, y + 1, 9, 2.5, 'snow', 2);
    for (const lx of [-5, -2, 2, 5]) b.rect(x + lx, y - 4 + bob, 1, 5 - bob, 'ink', 2, id);
    b.ell(x, y - 9 + bob, 9, 6.5, 'cream', undefined, id); b.ell(x - f * 2, y - 12 + bob, 5, 3, 'cream', 5, id);
    b.ell(x + f * 8, y - 10 + bob, 3.5, 3.2, 'ink', 3, id); b.rect(x + f * 8 + (f > 0 ? 0 : -1), y - 12 + bob, 1, 1, 'white', 5, id);
    b.outline(id);
  }
  function drawLamb(b, x, y, id) { x = Math.round(x); y = Math.round(y); b.ell(x, y + 1, 6, 2, 'snow', 2); b.ell(x, y - 5, 6, 4.2, 'cream', undefined, id); b.ell(x + 5, y - 6, 2.6, 2.4, 'ink', 3, id); b.rect(x - 3, y - 2, 1, 3, 'ink', 2, id); b.rect(x + 2, y - 2, 1, 3, 'ink', 2, id); b.outline(id); }
  function drawShep(b, s) {
    const id = 1, x = Math.round(s.x), y = Math.round(s.y), f = s.face, walking = s.state === 'walk' && s.path.length > 0, ph = Math.floor(s.anim * 7) % 2, bob = walking ? ph : 0;
    let dig = 0; if (s.state === 'dig') dig = Math.floor(s.timer * 6) % 2 ? 3 : 0;
    b.ell(x, y + 1, 8, 2.6, 'snow', 2);
    b.rect(x - 4, y - 7, 3, 7 - (walking && ph ? 1 : 0), 'wine', 2, id); b.rect(x + 1, y - 7, 3, 7 - (walking && !ph ? 1 : 0), 'wine', 3, id);
    b.rect(x - 4, y - 1, 3, 2, 'ink', 1, id); b.rect(x + 1, y - 1, 3, 2, 'ink', 1, id);
    b.ell(x, y - 14 - bob + dig * 0.4, 7, 8.5, 'red', undefined, id);
    b.rect(x - 7, y - 11 - bob + dig * 0.4, 14, 2, 'ink', 2, id);
    b.ell(x, y - 24 - bob + dig * 0.6, 4.4, 4.6, 'skin', undefined, id);
    b.rect(x - 4, y - 21 - bob + dig * 0.6, 8, 2, 'gold', 4, id);
    b.rect(x - 6, y - 29 - bob + dig * 0.6, 12, 3, 'wood', 3, id); b.rect(x - 4, y - 33 - bob + dig * 0.6, 8, 4, 'wood', 4, id);
    b.rect(x + f * 2 - 1, y - 25 - bob + dig * 0.6, 1, 1, 'ink', 1, id);
    // the crook: held up while walking, pushed into the snow at the target when probing
    const hx = x + f * 7, hy = y - 13 - bob;
    if (s.state === 'probe' && s.act) { const k = Math.min(1, s.timer / s.dur), e = k < 0.5 ? k * 2 : 1, tx = hx + (s.act.x - hx) * (0.4 + 0.6 * e), ty = hy + (s.act.y - hy) * (0.4 + 0.6 * e); b.line(hx, hy, tx, ty, 'wood', 4, 2, id); b.rect(Math.round(tx) - 1, Math.round(ty) - 1, 3, 3, 'wood', 5, id); }
    else if (s.state === 'dig' && s.act) { b.line(hx, hy, s.act.m.x, s.act.m.y - 3 + dig, 'wood', 3, 2, id); }
    else { b.line(hx, hy, hx + f * 2, y - 40, 'wood', 4, 2, id); b.line(hx + f * 2, y - 40, hx - f * 2, y - 42, 'wood', 5, 2, id); }
    b.outline(id);
  }
  function drawWorld(g) {
    const b = NB; HD.copyWin(b, BASE, 0, 0); const t = G.t;
    // dug pits
    for (const d of G.digs) { b.ell(d.x, d.y, 11, 5, 'snow', 1); b.ell(d.x, d.y - 1, 8, 3, 'snow', 2); }
    for (const d of G.dimples) { b.ell(d.x, d.y, 4, 2, 'snow', 3); }
    for (const d of G.sunkAt) { b.ell(d.x, d.y, 5, 2.5, 'snow', 3); }
    // the opening beat: the nearest sheep is seen sinking into the drift, then only a wool tuft, a kicking hoof and its breath show
    const op = G.opener;
    if (op && op.state === 'buried' && op.hole && !op.hole.closed) {
      const ox = Math.round(op.x), oy = Math.round(op.y), sink = clamp(t / 2.8, 0, 1), d = Math.round(sink * 10), fc = ox < G.shep.x ? 1 : -1;
      if (sink < 1) drawSheep(b, ox, oy + d, 8, { face: fc, bob: 0 });
      b.ell(ox, oy + 1, 14, 5.4, 'snow', 3); b.ell(ox, oy, 13, 4.6, 'snow', 4); b.ell(ox - 2, oy - 1, 9, 2.8, 'snow', 5);
      if (sink >= 1 || d > 3) { b.ell(ox - 2, oy - 3, 5, 2.4, 'cream', 4); b.ell(ox - 3, oy - 4, 2.6, 1.3, 'cream', 5); }
      const kick = t > 0.3 && Math.floor(t * 3) % 2 === 0; b.rect(ox + 6, oy - (kick ? 6 : 4), 1, kick ? 4 : 2, 'ink', 2); if (kick) b.rect(ox + 7, oy - 7, 2, 1, 'ink', 3);
      if (!holeVisible(op.hole)) for (let i = 0; i < 3; i++) { const ph = ((t / op.hole.period) + i / 3) % 1; b.ell(ox - 2 + Math.sin(ph * 5 + i * 2) * 1.5, oy - 6 - ph * 14, 1.4 + ph * 2.4, (1.4 + ph * 2.4) * 0.8, 'white', ph < 0.6 ? 5 : 4, 0, 1); }
    }
    // breath-holes: a melted ring, a dark pit, steam at the sheep's or the hare's own rhythm
    for (const h of G.holes) if (holeVisible(h)) {
      const k = h.age / HOLE_LIFE, r = Math.max(2, h.r * (1 - k * 0.55));
      const sw = 1 + 0.12 * Math.sin(t / h.period * TAU), bw = (r + 7) * sw * (1 - k * 0.3);      // something alive under the snow: a warm bulge that swells with each breath
      b.ell(h.x, h.y + 2, bw, bw * 0.5, 'cream', 3); b.ell(h.x - 1, h.y + 1, bw * 0.72, bw * 0.36, 'cream', 4); b.ell(h.x - 2, h.y, bw * 0.4, bw * 0.2, 'snow', 5);
      b.ell(h.x, h.y, r + 2.2, (r + 2.2) * 0.6, 'fire', 4, 0, 1); b.ell(h.x, h.y, r, r * 0.6, 'ink', 1);
      for (let i = 0; i < 3; i++) { const ph = ((t / h.period) + i / 3) % 1, py = h.y - 3 - ph * 16, pr = 1.4 + ph * 2.6; if (k < 0.95) b.ell(h.x + Math.sin(ph * 5 + i * 2) * 1.5, py, pr, pr * 0.8, 'white', ph < 0.6 ? 5 : 4, 0, 1); }
    }
    // the crook near a breath-hole: a flash of wool
    if (G.shep.state === 'probe' && G.shep.act && G.shep.timer / G.shep.dur > 0.4) for (const h of G.holes) if (holeVisible(h) && dist(G.shep.act.x, G.shep.act.y, h.x, h.y) < HIT_R + 6) { const fl = 1 + Math.floor(G.shep.timer * 12) % 2; b.ell(h.x, h.y - 2, 4 + fl, 2.6 + fl * 0.5, 'cream', 5, 0, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + G.shep.timer * 4; b.rect(h.x + Math.cos(a) * (7 + fl), h.y - 2 + Math.sin(a) * (4 + fl), 1, 1, 'cream', 5, 0, 1); } }
    // marks of the crook
    for (const m of G.marks) {
      if (m.gone) continue;
      if (m.kind === 'miss') { b.line(m.x - 2, m.y - 2, m.x + 2, m.y + 2, 'stone', 3, 1); b.line(m.x - 2, m.y + 2, m.x + 2, m.y - 2, 'stone', 3, 1); }
      else if (m.kind === 'hare') { b.ell(m.x, m.y, 3, 1.6, 'stone', 3); }
      else if (m.kind === 'near') { b.ell(m.x, m.y, 3, 2, 'stone', 2); const l = Math.hypot(m.ax, m.ay), ex = m.x + m.ax, ey = m.y + m.ay; b.line(m.x, m.y, ex, ey, 'sp1', 4, 1, 0, 1); const ux = m.ax / l, uy = m.ay / l; b.put(ex + ux, ey + uy, 'sp1', 5, 0, 1); b.put(ex - uy * 2 - ux, ey + ux * 2 - uy, 'sp1', 5, 0, 1); b.put(ex + uy * 2 - ux, ey - ux * 2 - uy, 'sp1', 5, 0, 1); }
      else if (m.kind === 'lamb' && (m.s.state === 'buried' || m.s.state === 'found' || m.s.state === 'digging')) { b.ell(m.x, m.y - 2, 4, 2.6, 'cream', undefined); }
      else if (m.kind === 'hit' && !m.dug) {
        const dig = m.s.state === 'digging'; b.ell(m.x, m.y + 1, 11, 4, 'snow', 1);
        for (const [dx, dy, r] of [[-5, -3, 4], [0, -5, 5], [5, -3, 4], [-1, -2, 4]]) b.ell(m.x + dx, m.y + dy, r, r * 0.8, 'cream', undefined);
        const w = clamp(m.s.warm / 100, 0, 1), col = w > 0.5 ? 'gold' : w > 0.25 ? 'fire' : 'red'; b.rect(m.x - 8, m.y - 16, 16, 4, 'ink', 1, 0, 1); b.rect(m.x - 7, m.y - 15, Math.max(1, Math.round(14 * w)), 2, col, 4, 0, 1);
        if (m.big) { b.rect(m.x - 1, m.y - 21, 2, 3, 'gold', 5, 0, 1); b.rect(m.x - 1, m.y - 17, 2, 1, 'gold', 5, 0, 1); }
        if (!dig && Math.floor(t * 2) % 2 === 0) b.ell(m.x + 6, m.y - 9, 1.4, 1.4, 'white', 5, 0, 1);
      }
    }
    // sheep that are out of the snow
    let n = 10;
    const bySheep = G.sheep.filter((q) => q.state === 'called' || q.state === 'folded' || q.state === 'freed' || q.state === 'strayed').sort((a, c) => a.y - c.y);
    for (const q of bySheep) {
      const moving = q.state === 'called' || q.state === 'strayed', bob = moving && Math.floor(q.anim * 6) % 2 ? 1 : 0, id = n++;
      drawSheep(b, q.x, q.y, id, { face: q.face, bob });
      if (q.state === 'freed') { const ph = (t * 1.2) % 1; b.ell(q.x - 5 + Math.sin(ph * 6) * 2, q.y - 20 - ph * 10, 2, 1.6, 'white', 5, 0, 1); b.rect(q.x - 1, q.y - 30, 2, 5, 'gold', 5, 0, 1); b.rect(q.x - 1, q.y - 23, 2, 2, 'gold', 5, 0, 1); }
      if (q.state === 'strayed') { b.rect(q.x - 1, q.y - 28, 2, 5, 'red', 4, 0, 1); b.rect(q.x - 1, q.y - 21, 2, 2, 'red', 4, 0, 1); }
      if (q.twin && q.lambsOk && (q.state === 'called' || q.state === 'folded')) for (let k = 0; k < 2; k++) drawLamb(b, q.x - 10 + k * 20, q.y + 2 - k, n++);
    }
    // the hares
    for (const h of G.hares) { const id = n++, x = Math.round(h.x), y = Math.round(h.y - Math.abs(Math.sin(h.t * 14)) * 6); b.ell(x, y - 3, 5, 3, 'dust', undefined, id); b.ell(x + (h.vx > 0 ? 4 : -4), y - 5, 2.4, 2.2, 'dust', 5, id); b.rect(x + (h.vx > 0 ? 4 : -5), y - 10, 1, 4, 'dust', 4, id); b.rect(x + (h.vx > 0 ? 3 : -4), y - 10, 1, 4, 'dust', 3, id); b.outline(id); }
    drawShep(b, G.shep);
    // falling snow, once the snow falls
    if (G.step >= 1) for (let i = 0; i < 80; i++) { const x = (HD.hash(i, 21) * W + t * (12 + HD.hash(i, 22) * 14) + Math.sin(t + i) * 4) % W, y = (HD.hash(i, 23) * H + t * (40 + HD.hash(i, 24) * 40)) % H, sz = i % 5 === 0 ? 2 : 1; b.rect(x, y, sz, sz, 'white', 5, 0, 1); }
    G.parts.forEach((p) => b.rect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s, p.ramp, p.life > 0.25 ? 5 : 3, 0, 1));
    G.floats.forEach((f) => HD.btext(b, f.txt, clamp(f.x, 40 + f.txt.length * 3, W - 40 - f.txt.length * 3), f.y, f.ramp, 5, 'c'));
    HD.resolve(b, null, o32, { night: 0, bg: 0xff1a1010 });
    octx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0c0a14'; ctx.fillRect(0, 0, cv.width, cv.height);
    let dx = 0, dy = 0; if (G.shake > 0) { dx = Math.round(Math.sin(G.t * 90) * 2) * K; dy = Math.round(Math.cos(G.t * 70) * 2) * K; }
    ctx.drawImage(off, 0, 0, W, H, dx, dy, W * K, H * K);
  }
  const tx = (str, x, y, col, align, k) => HD.text(ctx, str, x * K, y * K, (k || 1) * K, col || '#fff4e0', '#06040c', align === 'l' ? 'left' : align === 'r' ? 'right' : 'center');
  const box = (x, y, w, h, col, edge) => { ctx.fillStyle = col || 'rgba(8, 6, 16, 0.86)'; ctx.fillRect(x * K, y * K, w * K, h * K); if (edge) { ctx.fillStyle = edge; ctx.fillRect((x + 4) * K, y * K, (w - 8) * K, K); ctx.fillRect((x + 4) * K, (y + h - 1) * K, (w - 8) * K, K); } };
  const px = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x) * K, Math.round(y) * K, w * K, h * K); };
  function drawHud() {
    box(0, 0, W, 40, 'rgba(8, 6, 16, 0.9)');
    tx('SAVED ' + G.saved + '/' + NEED, 8, 6, G.saved >= NEED ? '#9cf79c' : '#fff4e0', 'l', 2); tx(String(G.score), W - 8, 6, '#ffd23a', 'r', 2);
    const left = clamp(1 - G.t / ROUND, 0, 1), bw = W - 16; px(8, 26, bw, 6, '#1a1428'); px(8, 26, Math.round(bw * left), 6, left < 0.25 ? '#ff6a5a' : '#8ac8ff');
    for (let i = 1; i < 4; i++) px(8 + Math.round(bw * (1 - STEPS[i] / ROUND)), 24, 1, 10, G.step >= i ? '#ffd23a' : '#5a5470');
    if (G.bannerT > 0 && G.mode === 'play') { box(20, 46, W - 40, 16, 'rgba(8, 6, 16, 0.8)'); tx(G.banner, W / 2, 50, '#ffd23a', 'c', 1); }
    if (G.mode === 'play') { box(0, 618, W, 22, 'rgba(8, 6, 16, 0.9)'); tx(!G.hinted ? 'TAP SNOW TO PROBE' : G.marks.some((m) => m.kind === 'hit' && !m.dug) ? 'TAP WOOL TO DIG - HOLD FOR CAREFUL' : 'YELLOW HOLE BREATHES - WALLS HOLD SHEEP TOO', W / 2, 625, '#cfe8ff', 'c', 1); }
  }
  function drawScreens() {
    if (G.mode === 'title') {
      box(30, 170, 300, 230, null, '#e29a1c'); tx('DRIFT PROBE', W / 2, 184, '#ffd23a', 'c', 3);
      const L = ['THE BLIZZARD IS OVER.', 'SHEEP ARE BURIED IN THE SNOW.', '', 'TAP SNOW: WALK AND PROBE', 'WOOL: TAP TO DIG, HOLD TO DIG CAREFUL', 'YELLOW HOLES: A SHEEP BREATHES,', 'OR JUST A HARE. WALLS HOLD SHEEP.', 'THE COLD TAKES THEM. SAVE ' + NEED + '.'];
      L.forEach((s, i) => tx(s, W / 2, 222 + i * 14, i < 2 ? '#fff4e0' : '#cfe8ff', 'c', 1)); if (Math.floor(performance.now() / 500) % 2 === 0) tx('TAP TO START', W / 2, 372, '#ffffff', 'c', 2);
    } else if (G.mode === 'end' && G.et > 0.6) {
      box(34, 200, 292, 236, null, G.won ? '#7cf08a' : '#ff6a5a'); tx(G.won ? 'FLOCK SAFE' : 'TOO FEW HOME', W / 2, 214, G.won ? '#9cf79c' : '#ff9a8a', 'c', 3);
      const rows = [['SHEEP SAVED', G.saved + '/' + NEED], ['LAMBS SAVED', String(G.lambs)], ['LAMBS LOST', String(G.lostLambs)], ['FROZEN', String(G.frozen)], ['BURIED AGAIN', String(G.sunk)], ['SCORE', String(G.score)]];
      rows.forEach((r, i) => { tx(r[0], 60, 262 + i * 18, '#cfe8ff', 'l', 1); tx(r[1], 300, 262 + i * 18, i === 5 ? '#ffd23a' : '#fff4e0', 'r', 1); });
      if (G.et > 0.9 && Math.floor(G.et * 2) % 2 === 0) tx('TAP TO TRY AGAIN', W / 2, 400, '#ffffff', 'c', 1);
    }
  }
  function render() { if (baseStep !== G.step) buildBase(); drawWorld(); drawHud(); drawScreens(); }

  S.registerApi({ observe, status, reset: (seed) => { reset(seed); G.mode = 'play'; }, policies: { intended: player('read'), wallfirst: player('wallfirst'), holesonly: player('holesonly'), holesall: player('holesall') } });
  reset(S.seed); if (S.fixed) G.mode = 'play'; else G.mode = 'title';
  if (S.fixed) { S.game = { canvas: cv, step: () => { tick(); if (S.mode === 'clip') render(); }, loop: { sleep() {} } }; S.ready = true; if (S.mode === 'clip') render(); }
  else { let acc = 0, last = performance.now(); const frame = (now) => { acc += Math.min(100, now - last); last = now; let n = 0; while (acc >= DTMS && n < 6) { S.frameIndex += 1; tick(); acc -= DTMS; n++; } if (n >= 6) acc = 0; render(); requestAnimationFrame(frame); }; S.game = { canvas: cv, step: () => { tick(); render(); }, loop: { sleep() {} } }; S.ready = true; requestAnimationFrame(frame); }
})();
