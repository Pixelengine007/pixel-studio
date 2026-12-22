// Firework Hop (Invented Worlds #1, 13 Dec 2026): Pip the tree frog rides the festival's rockets up the night sky, hopping to the next
// rocket before hers bursts, from the lake town's pier to the moon. Look: games/firework-hop/look.md. Built on shared/stage.js, hd.js, beasts.js.
(function () {
  'use strict';
  const HD = window.HD, B = window.Beasts, TAU = Math.PI * 2, clamp = HD.clamp;
  const W = 360, H = 640, WW = 560, WH = 3420, LAKE = 3290;
  const alt = (y) => LAKE - y, yAt = (a) => LAKE - a;
  const GR = 140, GF = 640, HOP = 400, INH = 0.5, FS = 1.7;      // rocket gravity, frog gravity, hop speed, share of the rocket's speed kept, Pip's size
  const MOON = { x: 372, y: yAt(2990), r: 96 };
  const COL = { frog: '#56c43c', flank: '#3f63d8', toe: '#ff8c2a', eye: '#e8342a', belly: '#f3ecb0', scarf: '#ffcf2e', lamp: '#ff6a3a' };
  const ROCK = ['#e2483a', '#3a7ce2', '#8a4ae2', '#e28a2a', '#2ab08a'];
  const FW = ['#ff4fb0', '#4fe0ff', '#b4ff4f', '#ffd24f', '#ffffff', '#ff8a4f', '#a07aff'];
  const LEVELS = [
    { name: 'FIRST SPARK', goal: 820, par: 12, vm: [50, 100], every: 0.62, spread: [32, 72], fuse: 1.6, wind: 0, crack: 0 },
    { name: 'NIGHT BREEZE', goal: 1330, par: 15, vm: [90, 150], every: 0.88, spread: [46, 112], fuse: 1.12, wind: 80, crack: 0 },
    { name: 'CLOUD BANK', goal: 1900, par: 21, vm: [100, 160], every: 0.92, spread: [50, 124], fuse: 1.06, wind: 30, crack: 0 },
    { name: 'CRACKERS', goal: 2520, par: 24, vm: [105, 170], every: 0.92, spread: [54, 130], fuse: 1.0, wind: 45, crack: 0.3 },
    { name: 'GRAND FINALE', goal: 3100, par: 26, vm: [110, 180], every: 0.9, spread: [56, 136], fuse: 0.96, wind: 65, crack: 0.22, moon: true },
  ];
  const CLOUD0 = 1380, CLOUD1 = 1760;      // the cloud bank, in altitude

  // ---------- the town's fixed lights: lanterns on strings, house windows, the willow's lanterns ----------
  const LAMPS = [];
  const HSC = 1.75, HOUSES = [{ x: 52, w: 48 }, { x: 150, w: 44 }, { x: 398, w: 46 }, { x: 560, w: 46 }];
  const PIER = { x0: 208, x1: 344, y: LAKE - 16 };
  const roofY = (h) => LAKE - (22 + 30) * HSC;
  const WILLOW = { x: 470, top: yAt(650) };
  function strings() {      // catenaries between roof peaks and pier posts; each lantern's position and colour
    const tops = []; HOUSES.forEach((hs, i) => { const r = hs.w * HSC * 0.5 + 8; if (i === 2) tops.push([PIER.x0, LAKE - 92], [PIER.x1, LAKE - 92]); tops.push([hs.x - r * 0.9, roofY() + 4], [hs.x + r * 0.9, roofY() + 4]); });
    const cs = ['#ff5a4a', '#ffc23a', '#ff7ac8', '#4ad8c8'];
    let n = 0;
    for (let i = 0; i + 1 < tops.length; i++) { const [x0, y0] = tops[i], [x1, y1] = tops[i + 1], sag = 10 + Math.abs(x1 - x0) * 0.12, k = Math.max(1, Math.round((x1 - x0) / 15));
      for (let j = 1; j < k; j++) { const u = j / k; LAMPS.push({ x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u + sag * 4 * u * (1 - u) + 4, c: cs[n++ % 4], line: [x0, y0, x1, y1, sag] }); } }
    [[438, yAt(470)], [492, yAt(500)], [452, yAt(560)], [512, yAt(430)], [470, yAt(610)]].forEach(([x, y], i) => LAMPS.push({ x, y, c: cs[(i + 1) % 4], willow: 1 }));
    for (let i = LAMPS.length - 1; i >= 0; i--) if (!LAMPS[i].willow && LAMPS[i].line && LAMPS[i].line[2] - LAMPS[i].line[0] > 140) LAMPS.splice(i, 1);      // no string across the gap over the pier's rockets
  }
  strings();
  const LINES = []; LAMPS.forEach((l) => { if (l.line && !LINES.includes(l.line)) LINES.push(l.line); });

  // ---------- sounds: every sound has energy above 400 Hz, so a phone speaker plays it ----------
  const S = window.Studio;
  S.defineSfx('boom', [{ type: 'noise', at: 0, dur: 0.5, vol: 0.32, bp: 700, q: 0.6 }, { type: 'triangle', f0: 180, f1: 60, at: 0, dur: 0.35, vol: 0.16 }, { type: 'noise', at: 0.08, dur: 0.6, vol: 0.08, bp: 3200, q: 0.8, att: 0.05 }]);
  S.defineSfx('crackle', [0, 0.05, 0.11, 0.16, 0.22, 0.27].map((t, i) => ({ type: 'noise', at: t, dur: 0.04, vol: 0.18 - i * 0.02, bp: 2600, q: 2 })).concat([{ type: 'square', f0: 900, f1: 300, at: 0, dur: 0.12, vol: 0.06 }]));
  S.defineSfx('hop', [{ type: 'triangle', f0: 420, f1: 980, at: 0, dur: 0.12, vol: 0.12 }, { type: 'square', f0: 980, f1: 1200, at: 0.08, dur: 0.05, vol: 0.04 }]);
  S.defineSfx('land', [{ type: 'square', f0: 660, f1: 880, at: 0, dur: 0.05, vol: 0.08 }, { type: 'square', f0: 1320, f1: 1320, at: 0.05, dur: 0.07, vol: 0.06 }]);
  S.defineSfx('whistle', [{ type: 'sine', f0: 900, f1: 2200, at: 0, dur: 0.5, vol: 0.05 }]);
  S.defineSfx('fizz', [{ type: 'noise', at: 0, dur: 0.12, vol: 0.12, bp: 4200, q: 1.5 }, { type: 'square', f0: 1760, f1: 1760, at: 0, dur: 0.04, vol: 0.05 }]);
  S.defineSfx('kaboom', [{ type: 'noise', at: 0, dur: 0.6, vol: 0.4, bp: 500, q: 0.5 }, { type: 'sawtooth', f0: 300, f1: 70, at: 0, dur: 0.4, vol: 0.14 }, { type: 'square', f0: 880, f1: 440, at: 0.1, dur: 0.25, vol: 0.06 }]);
  S.defineSfx('splash', [{ type: 'noise', at: 0, dur: 0.35, vol: 0.26, bp: 2200, q: 0.7 }, { type: 'noise', at: 0.06, dur: 0.25, vol: 0.12, bp: 800, q: 1 }]);

  // ---------- the world ----------
  function setup(G) {
    return { rockets: [], sparks: [], smoke: [], rings: [], lights: [], far: [], wisps: [], frog: null, spawnT: 0.4, decoT: 1.5, lastSide: 1, farT: 0, windT: 0, wind: 0, windTo: 0, chain: 0, best: 0,
      planT: 0, aim: null, landT: 0, flash: 0, soot: 0, demoOver: false, goalHit: false, t: 0, blinkT: 2, blink: 0, assistT: 0, startT: 0, stars: [], top: 0 };
  }
  function newRocket(G, w, x, y, vy0, fuse, kind) {
    const q = { x, y, vx: G.rnd(-14, 14), vy: -vy0, t: 0, fuse, kind: kind || 'rocket', col: kind === 'cracker' ? '#e23a3a' : G.pick(ROCK), burst: kind === 'cracker' ? 'ring' : G.pick(['peony', 'chrys', 'willow', 'peony', 'chrys']), fc: G.pick(FW), alive: true, ang: 0, puffT: 0, id: 0 };
    if (q.burst === 'willow') q.fc = '#ffd24f';
    w.rockets.push(q); return q;
  }
  function startPip(G, w) {      // Pip on a rocket leaving the pier
    const L = LEVELS[G.level - 1], q = newRocket(G, w, 276, PIER.y - 4, Math.sqrt(2 * GR * 380), Math.sqrt(2 * GR * 380) / GR * 0.92);
    q.vx = 0; w.frog = { x: q.x, y: q.y, vx: 0, vy: 0, state: 'ride', rock: q, left: null, leftT: 9, face: 1, airT: 0, rideT: 0, spin: 0, ride0: alt(q.y), lastRide: 0 };
    w.best = 0; w.chain = 0; w.goalHit = false; w.wind = 0; w.windTo = L.wind ? L.wind : 0; w.windT = 3;
  }
  function level(G, w, n) {
    const L = LEVELS[n - 1]; G.goal = 1; G.limit = 0; w.rockets = []; w.sparks = []; w.smoke = []; w.rings = []; w.lights = []; w.spawnT = 0.3; w.decoT = 1.2; w.startT = 0; w.top = 0;
    startPip(G, w);
    w.stars = []; for (let i = 0; i < 6; i++) w.stars.push(G.rnd(0, 1));
  }
  const camBottom = (G) => G.cam.y + H / 2 / G.cam.k;

  // ---------- rules ----------
  function burst(G, w, q) {
    q.alive = false; const n = q.burst === 'willow' ? 46 : q.burst === 'ring' ? 40 : 58, sp = q.burst === 'willow' ? 70 : q.burst === 'ring' ? 150 : 120;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + G.rnd(-0.05, 0.05), v = q.burst === 'ring' ? sp : sp * G.rnd(0.55, 1);
      w.sparks.push({ x: q.x, y: q.y, vx: Math.cos(a) * v + q.vx * 0.3, vy: Math.sin(a) * v + q.vy * 0.2, life: q.burst === 'willow' ? G.rnd(1.4, 2.0) : G.rnd(0.8, 1.2), max: 1.6, col: i % 7 === 0 && q.burst !== 'ring' ? '#ffffff' : q.fc, kind: q.burst, px: q.x, py: q.y }); }
    w.lights.push({ x: q.x, y: q.y, r: q.kind === 'cracker' ? 110 : 150, s: 2.8, t: 0, life: 0.7 });
    if (q.kind === 'cracker') { w.rings.push({ x: q.x, y: q.y, r: 4, t: 0 }); G.sfx('crackle'); } else G.sfx('boom');
    const f = w.frog;
    if (f && f.state === 'ride' && f.rock === q) blast(G, w, q.kind === 'cracker' ? 'CRACKED!' : 'KABOOM!');
    else if (f && q === f.left && f.leftT < 0.6 && f.lastRide >= 90 && (f.state === 'air' || f.state === 'ride') && G.mode === 'play') { G.callout('CLOSE ONE!', 'gold'); G.shake(3, 0.25); }
  }
  function blast(G, w, msg) {
    const f = w.frog; f.state = 'air'; f.vy = -250; f.vx = G.rnd(-70, 70); f.left = f.rock; f.leftT = 0; f.rock = null; f.spin = 1; w.soot = 2.8; w.chain = 0; f.airT = 0;
    G.sfx('kaboom'); G.shake(6, 0.4); if (G.mode === 'play') { G.callout(msg, 'red'); G.burst(f.x, f.y - 20, 12, ['red', 'cream'], 90); w.blown = true; }
  }
  // the hop that meets rocket q: the launch that puts Pip's feet on its cone at some moment tau (her speed is fixed, so too far is too far)
  function aimAt(f, r0, q, wind) {
    const ivx = r0 ? r0.vx * INH : 0, ivy = r0 ? r0.vy * INH : 0; let best = null;
    for (let tau = 0.12; tau <= 0.8; tau += 0.02) {
      const qx = q.x + q.vx * tau + 0.5 * wind * 0.15 * tau * tau, qy = q.y + q.vy * tau + 0.5 * GR * tau * tau + 4;
      const vx = (qx - f.x - 0.5 * wind * tau * tau) / tau, vy = (qy - f.y - 0.5 * GF * tau * tau) / tau, hs = Math.hypot(vx - ivx, vy - ivy), err = Math.abs(hs - HOP);
      if (!best || err < best.err - 1) best = { err, vx, vy, tau, hs };
    }
    if (best.err < HOP * 0.2) { const k = HOP / best.hs; return { vx: ivx + (best.vx - ivx) * k, vy: ivy + (best.vy - ivy) * k, ok: true, tau: best.tau }; }
    const dx = best.vx - ivx, dy = best.vy - ivy, l = Math.hypot(dx, dy) || 1; return { vx: ivx + dx / l * HOP, vy: ivy + dy / l * HOP, ok: false, tau: best.tau };      // out of reach: she jumps for it anyway, and falls short
  }
  // which rocket a tap means: the nearest to where the thumb came down (as it is now, or a moment ago: people tap what they saw)
  function tapped(w, f, tx, ty) { let best = null, bd = 74; w.tapD = 999;
    for (const q of w.rockets) { if (q === f.rock || !q.alive) continue; let d = Math.hypot(q.x - tx, q.y + 16 - ty); for (let b = 0; b <= 0.46; b += 0.115) { const bt = Math.min(b, q.t), vy = q.vy - GR * bt; d = Math.min(d, Math.hypot(q.x - q.vx * bt - tx, q.y - (q.vy * bt - 0.5 * GR * bt * bt) - ty)); } if (d < w.tapD) w.tapD = d; if (d < bd) { bd = d; best = q; } }
    return best; }
  function endPay(G, L) { G.add(Math.max(0, Math.round((L.par * 2 - G.rt) * 20))); if (G.hurtLv === 0) { G.add(100); G.callout('CLEAN CLIMB!', 'gold'); } }
  // a ride is graded when she leaves it: the height gained on that rocket
  function rideEnd(G, w) { const f = w.frog, gain = alt(f.y) - (f.ride0 === undefined ? alt(f.y) : f.ride0); f.lastRide = gain; }
  function hop(G, w, tx, ty) {      // a tap on a rocket hops to meet it; a tap on empty sky hops that way
    const f = w.frog, q0 = f.rock, q = tapped(w, f, tx, ty), L = LEVELS[G.level - 1]; let v;
    if (q) { v = aimAt(f, q0, q, w.wind); if (v.ok) q.fuse = Math.max(q.fuse, q.t + v.tau + 0.35); }
    else if (L.moon && Math.hypot(tx - MOON.x, ty - MOON.y) < MOON.r + 40) v = aimAt(f, q0, { x: clamp(tx, MOON.x - MOON.r, MOON.x + MOON.r * 0.4), y: Math.min(ty, MOON.y - MOON.r * 0.5), vx: 0, vy: 0 }, w.wind);
    else { if (w.tapD > 130) f.whiff = 0.3; return; }
    rideEnd(G, w);
    f.vx = v.vx; f.vy = v.vy; f.state = 'air'; f.left = q0; f.leftT = 0; f.rock = null; f.face = f.vx >= 0 ? 1 : -1; f.airT = 0; f.spin = 0; f.target = q || null;
    G.sfx('hop');
  }
  function catchCheck(f, rockets) {      // is Pip on a rocket's cone? (forgiving: 15 px either side, from just above the tip to below it)
    let best = null, bd = 1e9;
    for (const q of rockets) { if (!q.alive || q.fuse - q.t < 0.12 || (q === f.left && f.leftT < 0.22)) continue; const dx = f.x - q.x, dy = f.y - q.y;
      if (Math.abs(dx) < 17 && dy > -18 && dy < 26) { const d = Math.abs(dx) + Math.abs(dy) * 0.5; if (d < bd) { bd = d; best = q; } } }
    return best;
  }
  function stepRocket(q, dt, wind) { q.t += dt; q.vy += GR * dt; q.vx += wind * 0.15 * dt; q.x += q.vx * dt; q.y += q.vy * dt; }
  // the planner: what the intended player (bot and start-screen demo) would tap now: the rocket whose aimed hop the rules would really land
  function plan(G, w) {
    const f = w.frog; if (!f || f.state !== 'ride') return null; const r = f.rock, left = r.fuse - r.t, L = LEVELS[G.level - 1]; let best = null;
    const tryHop = (v, target, isMoon) => { const sim = { x: f.x, y: f.y, vx: v.vx, vy: v.vy }, rs = w.rockets.filter((z) => z.alive && z !== r).map((z) => ({ x: z.x, y: z.y, vx: z.vx, vy: z.vy, t: z.t, fuse: z.fuse, alive: true, src: z, kind: z.kind }));
      for (let k = 0; k < 60; k++) { const dt = 1 / 60; rs.forEach((z) => { stepRocket(z, dt, w.wind); if (z.t >= z.fuse) z.alive = false; }); sim.vx += w.wind * dt; sim.vy += GF * dt; sim.x += sim.vx * dt; sim.y += sim.vy * dt;
        if (L.moon && Math.hypot(sim.x - MOON.x, sim.y - MOON.y) < MOON.r + 4) return sim.y < MOON.y + MOON.r * 0.35 ? { moon: true, t: k / 60 } : null;
        const c = catchCheck({ x: sim.x, y: sim.y, left: null, leftT: 9 }, rs); if (c) return { c, t: k / 60 }; if (sim.y - f.y > 400) return null; }
      return null; };
    for (const q of w.rockets) { if (q === r || !q.alive || q.fuse - q.t < 0.5) continue; if (Math.abs(q.x - f.x) > 200 || q.y - f.y > 340 || f.y - q.y > 220) continue;
      const v = aimAt(f, r, q, w.wind); if (!v.ok) continue; const res = tryHop(v, q); if (!res || !res.c) continue; const c = res.c;
      const rise = c.vy < 0 ? c.vy * c.vy / (2 * GR) : 0, gain = (f.y - c.y) + rise * 0.9, life = c.fuse - c.t; if (life < 0.45 || c.kind === 'cracker') continue;
      let near = 0; for (const z of w.rockets) if (z.alive && z.kind === 'cracker' && z.fuse - z.t < 1.6 && Math.hypot(z.x - c.x, z.y - c.y) < 110) near = 1;
      const sc = gain + life * 40 - near * 400; if (!best || sc > best.sc) best = { x: q.x, y: q.y, sc, gain, q }; }
    if (L.moon && Math.abs(f.y - MOON.y) < 260) for (const ang of [-2.5, -2.2, -1.9, -1.6]) { const px = MOON.x + Math.cos(ang) * MOON.r * 0.8, py = MOON.y + Math.sin(ang) * MOON.r * 0.8;
      const v = aimAt(f, r, { x: clamp(px, MOON.x - MOON.r, MOON.x + MOON.r * 0.4), y: Math.min(py, MOON.y - MOON.r * 0.5), vx: 0, vy: 0 }, w.wind), res = tryHop(v); if (res && res.moon && res.t < left) { best = { x: px, y: py, sc: 1e6, gain: 9999, moon: true }; break; } }
    if (best) { const rise = r.vy < 0 ? r.vy * r.vy / (2 * GR) : 0; best.go = best.moon || left < 0.75 || (best.gain > rise + 60 && f.rideT > 0.25) || (left < 1.1 && best.gain > rise); }
    return best;
  }
  // the spawner: each 'route' rocket is aimed to pass Pip's height a moment from now, still rising, a hop to one side (so every climb is
  // a chain of catchable rockets, never hopeless); between them a few rockets go up anywhere, for the show and for other routes
  function spawner(G, w, dt, L) {
    const f = w.frog; w.spawnT -= dt; w.decoT -= dt;
    const camB = G.mode === 'play' ? camBottom(G) : LAKE + 20, y0 = Math.min(camB + 30, PIER.y - 2), topY = L.moon ? MOON.y - 30 : yAt(L.goal + 300);
    const fy = (T) => { if (f.state === 'ride') { const r = f.rock; return r.y + r.vy * T + 0.5 * GR * T * T; } return f.y; };
    const fx = (T) => (f.state === 'ride' ? f.rock.x + f.rock.vx * T : f.x);
    if (w.spawnT <= 0 && (f.state === 'ride' || f.state === 'air')) {
      const left = f.state === 'ride' ? f.rock.fuse - f.rock.t : 1.2, vm = G.rnd(L.vm[0], L.vm[1]);
      let T = 1.2;
      for (let it = 0; it < 3; it++) { const D = Math.max(60, y0 - fy(T)); T = (-vm + Math.sqrt(vm * vm + 2 * GR * D)) / GR; }
      if (T > left - 0.15 && f.state === 'ride') { const T2 = Math.max(0.35, left - 0.25), D = Math.max(60, y0 - fy(T2)); T = T2; }      // her fuse is short: this one comes faster
      const D = Math.max(60, y0 - fy(T)), v0 = D / T + 0.5 * GR * T, side = (w.lastSide = -(w.lastSide || 1)) * (G.rand() < 0.25 ? -1 : 1);
      let x = fx(T) + side * G.rnd(L.spread[0], L.spread[1]); if (x < 30 || x > WW - 30) x = fx(T) - side * G.rnd(L.spread[0], L.spread[1]);
      if (L.moon && fy(T) < MOON.y + MOON.r + 120) x = Math.min(x, MOON.x - MOON.r - 34);
      if (y0 - v0 * v0 / (2 * GR) > topY - 200 || fy(T) > topY) {
        const crack = G.rand() < L.crack, apexT = v0 / GR, q = newRocket(G, w, clamp(x, 24, WW - 24), y0, v0, crack ? Math.max(T + 0.12, apexT * 0.55) : Math.max(T + 0.75, apexT * L.fuse * G.rnd(0.92, 1.02)), crack ? 'cracker' : 'rocket');
        q.vx = 0; q.route = true; }
      w.spawnT = Math.max(0.45, T * 0.62) * L.every * G.rnd(0.85, 1.15);
    }
    if (w.decoT <= 0) { w.decoT = G.rnd(1.6, 3.0); const v0 = G.rnd(260, 390), crack = G.rand() < L.crack;
      newRocket(G, w, G.rnd(30, WW - 30), y0, v0, v0 / GR * (crack ? 0.6 : G.rnd(0.8, 1.0)), crack ? 'cracker' : 'rocket'); }
  }
  function update(G, w, dt) {
    const L = LEVELS[G.level - 1], f = w.frog, I = G.in; w.t += dt; w.startT += dt;
    // wind: gusts that change side every few seconds
    if (L.wind) { w.windT -= dt; if (w.windT <= 0) { w.windT = G.rnd(2.8, 4.6); w.windTo = (w.windTo > 0 ? -1 : 1) * L.wind * G.rnd(0.6, 1); } w.wind += (w.windTo - w.wind) * Math.min(1, dt * 1.5); } else w.wind = 0;
    spawner(G, w, dt, L);
    w.planT -= dt; if (w.planT <= 0) { w.aim = plan(G, w); w.planT = 0.1; }
    // the rockets
    for (const q of w.rockets) { if (!q.alive) continue; stepRocket(q, dt, w.wind); if (q.vy < -30) q.ang = clamp(Math.atan2(q.vx, -q.vy), -0.5, 0.5);
      q.puffT -= dt; if (q.puffT <= 0) { q.puffT = 0.07; const ex = q.x - Math.sin(q.ang) * 38, ey = q.y + Math.cos(q.ang) * 38; w.smoke.push({ x: ex + G.rnd(-1, 1), y: ey, r: 1.6, t: 0, life: 0.75, vx: w.wind * 0.3 + G.rnd(-8, 8) }); }
      if (q.t >= q.fuse) burst(G, w, q); }
    w.rockets = w.rockets.filter((q) => q.alive && q.y < LAKE + 60);
    for (const q of w.rockets) q.reach = f.state === 'ride' && q !== f.rock && q.fuse - q.t > 0.35 && Math.abs(q.x - f.x) < 220 && aimAt(f, f.rock, q, w.wind).ok;
    // Pip
    f.leftT += dt;
    if (f.state === 'ride') { const q = f.rock; f.x = q.x; f.y = q.y; f.rideT += dt; f.whiff = Math.max(0, (f.whiff || 0) - dt); if (I.pressed && f.rideT > 0.2 && !(f.whiff > 0)) hop(G, w, I.wx, I.wy); }
    else if (f.state === 'air') { f.airT += dt; f.vx += w.wind * dt; f.vy += GF * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (f.x < 12) { f.x = 12; f.vx = Math.abs(f.vx) * 0.4; } if (f.x > WW - 12) { f.x = WW - 12; f.vx = -Math.abs(f.vx) * 0.4; }
      const q = catchCheck(f, w.rockets);
      if (q) { f.state = 'ride'; f.rock = q; f.rideT = 0; w.landT = 0.45; w.landAt = { x: f.x, y: f.y, t: 0 }; w.chain += 1; f.spin = 0; f.ride0 = alt(f.y); G.sfx('land'); if (G.mode === 'play' && w.blown) G.callout('SAVED!', 'green'); w.blown = false; }
      else if (L.moon && Math.hypot(f.x - MOON.x, f.y - MOON.y) < MOON.r + 4 && f.y < MOON.y + MOON.r * 0.35) {      // the moon: any touch above its middle is a landing
        f.state = 'moon'; f.ma = clamp(Math.atan2(f.y - MOON.y, f.x - MOON.x), -2.7, -0.4); f.mx = MOON.x + Math.cos(f.ma) * MOON.r; f.my = MOON.y + Math.sin(f.ma) * MOON.r; f.x = f.mx; f.y = f.my; G.sfx('land');
        for (let i = 0; i < 5; i++) { const q2 = { x: G.rnd(60, 500), y: f.y + G.rnd(-60, 160), vx: 0, vy: 0, fc: G.pick(FW), burst: G.pick(['peony', 'chrys', 'willow']), kind: 'rocket', alive: true }; q2.fc = G.pick(FW); w.rockets.push(q2); q2.t = 0; q2.fuse = 0.15 + i * 0.25; q2.puffT = 9; }
        if (G.mode === 'play') { endPay(G, LEVELS[G.level - 1]); G.callout('THE MOON!', 'green'); G.gain(1); } } }
    else if (f.state === 'moon') { moonWalk(f, dt); }
    else if (f.state === 'garland') { f.x = f.gx; f.y = f.gy; }
    // fell out of the picture: a rescue rocket comes up under her (a life lost)
    const camB = G.mode === 'play' ? camBottom(G) : LAKE + 10;
    if (f.state === 'air' && (f.y > camB + 36 || f.y > LAKE + 4)) {
      if (G.mode !== 'play') { w.demoOver = true; }
      else { G.sfx('splash'); G.hurt(f.y > LAKE - 40 ? 'SPLASH!' : 'FELL!', f.x, Math.min(f.y, camB) - 30); w.chain = 0; w.blown = false;
        if (G.mode === 'play') { const vy0 = Math.sqrt(2 * GR * 330), q = newRocket(G, w, clamp(f.x, 40, WW - 40), Math.min(camB + 20, PIER.y - 4), vy0, vy0 / GR * 0.95); q.vx = 0; f.state = 'ride'; f.rock = q; f.x = q.x; f.y = q.y; f.rideT = 0; f.spin = 0; f.ride0 = alt(f.y); } } }
    // height, goal
    const a = alt(f.y); if (a > w.best) { if (G.mode === 'play') G.score += Math.floor(a / 10) - Math.floor(w.best / 10); w.best = a; }
    if (!L.moon && a >= L.goal && !w.goalHit && (f.state === 'ride' || f.state === 'air')) { w.goalHit = true; if (f.state === 'ride') rideEnd(G, w); if (G.mode === 'play') endPay(G, L); f.state = 'garland'; f.gx = f.x; f.gy = yAt(L.goal) + 10 * 4 * ((f.x % 80) / 80) * (1 - (f.x % 80) / 80); f.x = f.gx; f.y = f.gy; G.sfx('land'); for (let i = 0; i < 4; i++) { const q2 = newRocket(G, w, f.x + G.rnd(-120, 120), f.y + G.rnd(-80, 40), 0, 0.1 + i * 0.22); q2.vy = 0; q2.puffT = 9; } if (G.mode === 'play') { G.callout(L.name + '!', 'green'); G.gain(1); } }
    if (G.mode !== 'play' && (alt(f.y) > 640)) w.demoOver = true;
    effects(G, w, dt);
  }
  function effects(G, w, dt) {
    const f = w.frog;
    for (const p of w.sparks) { p.px = p.x; p.py = p.y; p.vx *= 1 - 1.2 * dt; p.vy = p.vy * (1 - 1.2 * dt) + (p.kind === 'willow' ? 46 : 70) * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; }
    w.sparks = w.sparks.filter((p) => p.life > 0);
    for (const s of w.smoke) { s.t += dt; s.x += s.vx * dt; s.y -= 6 * dt; s.r += 3.2 * dt; }
    w.smoke = w.smoke.filter((s) => s.t < s.life);
    for (const r of w.rings) { r.t += dt; r.r = 4 + r.t * 200;      // a cracker's ring knocks Pip off whatever she is on, or pushes her in the air
      if (f && !r.hit && Math.abs(Math.hypot(f.x - r.x, f.y - 14 - r.y) - r.r) < 10 && r.t < 0.3) { r.hit = true; if (f.state === 'ride') blast(G, w, 'CRACKED!'); else if (f.state === 'air') { const a = Math.atan2(f.y - r.y, f.x - r.x); f.vx += Math.cos(a) * 160; f.vy += Math.sin(a) * 120; } } }
    w.rings = w.rings.filter((r) => r.t < 0.4);
    for (const l of w.lights) l.t += dt; w.lights = w.lights.filter((l) => l.t < l.life);
    w.landT = Math.max(0, w.landT - dt); w.soot = Math.max(0, w.soot - dt);
    if (f && f.state === 'air' && !f.spin && w.t % 0.04 < dt) (w.trail = w.trail || []).push({ x: f.x - f.face * 4, y: f.y - 10, t: 0 }); if (w.trail) { for (const q of w.trail) q.t += dt; w.trail = w.trail.filter((q) => q.t < 0.45); }
    w.blinkT -= dt; if (w.blinkT <= 0) { w.blink = 0.12; w.blinkT = 2.4 + G.rand() * 2.4; } w.blink = Math.max(0, w.blink - dt);
    w.farT -= dt; if (w.farT <= 0) { w.farT = G.rnd(0.6, 1.6); w.far.push({ x: G.rnd(20, 340), y: G.rnd(40, 300), t: 0, c: G.pick(FW), n: 14 + Math.floor(G.rand() * 8) }); }
    for (const p of w.far) p.t += dt; w.far = w.far.filter((p) => p.t < 1.4);
    if (f && f.spin) f.spin += dt * 3;
  }
  function moonWalk(f, dt) { f.ma += (-1.72 - f.ma) * Math.min(1, dt * 2.6); f.mx = MOON.x + Math.cos(f.ma) * (MOON.r - 2); f.my = MOON.y + Math.sin(f.ma) * (MOON.r - 2); f.x = f.mx; f.y = f.my; f.face = 1; }      // she scrambles up to the top
  function idle(G, w, dt) { if (G.mode === 'title') return; const f = w.frog; if (!f) return; if (f.state === 'moon') moonWalk(f, dt);
    if (G.mode === 'end' && G.won) { w.celebT = (w.celebT || 0) - dt; if (w.celebT <= 0) { w.celebT = G.rnd(0.35, 0.8); const q = newRocket(G, w, MOON.x + G.rnd(-200, 160), MOON.y + G.rnd(-60, 200), 0, 0.05); q.vy = 0; q.puffT = 9; } }
    for (const q of w.rockets) { if (!q.alive) continue; if (f.state === 'ride' && f.rock === q) { q.t = Math.min(q.t, q.fuse - 0.3); } stepRocket(q, dt, w.wind); if (q.t >= q.fuse) { const keep = G.mode; burst(G, w, q); } }
    if (f.state === 'ride') { f.x = f.rock.x; f.y = f.rock.y; } else if (f.state === 'garland') { f.x = f.gx; f.y = f.gy; }
    effects(G, w, dt); }

  // ---------- drawing: a cloud (X, Y: its middle in pixels): bumps on top, a flat base, shaded top to bottom, a moonlit rim ----------
  function cloud(b, X, Y, rx, ry, seed, ramp) {
    const n = 4 + Math.floor(HD.hash(seed, 1) * 3), bumps = [];
    for (let i = 0; i < n; i++) { const u = (i + 0.5) / n * 2 - 1; bumps.push([X + u * rx * 0.78, Y - ry * (0.15 + (1 - u * u) * 0.55) + HD.hash(seed, i + 2) * ry * 0.2, ry * (0.55 + (1 - u * u) * 0.5 + HD.hash(seed, i + 9) * 0.2)]); }
    const x0 = Math.floor(X - rx - 2), x1 = Math.ceil(X + rx + 2), y0 = Math.floor(Y - ry * 1.6), y1 = Math.ceil(Y + ry * 0.55), base = Y + ry * 0.45, rI = HD.RI[ramp];
    for (let py = Math.max(0, y0); py <= Math.min(b.H - 1, y1); py++) for (let px = Math.max(0, x0); px <= Math.min(b.W - 1, x1); px++) {
      if (py > base) continue; let inside = false, top = 1e9, edge = 0;
      for (const [bx, by, br] of bumps) { const d = Math.hypot(px + 0.5 - bx, (py + 0.5 - by) * 1.15); if (d < br) { inside = true; const e = br - d; if (e > edge) edge = e; } if (Math.abs(px + 0.5 - bx) < br) top = Math.min(top, by - Math.sqrt(Math.max(0, br * br - (px + 0.5 - bx) * (px + 0.5 - bx))) / 1.15); }
      if (!inside) { const ex = (px + 0.5 - X) / rx, ey = (py + 0.5 - (Y + ry * 0.05)) / (ry * 0.5); if (ex * ex + ey * ey > 1) continue; }
      const k = (py - (Y - ry * 1.1)) / (base - (Y - ry * 1.1)); let sh = k < 0.3 ? 4 : k < 0.62 ? 3 : 2; if (py > base - 2) sh = 1;
      const lx = px - X; if (edge < 2.2 && inside && lx > -rx * 0.2 && py < Y) sh = 5;
      const i = py * b.W + px; b.R[i] = rI; b.S[i] = sh; b.EM[i] = 0; b.ID[i] = 0; }
  }

  // ---------- drawing: Pip ----------
  function pip(b, X, Y, s, o) {
    const id = o.id || 0, sd = o.face || 1, ln = o.lean || 0, pose = o.pose || 'sit', soot = o.soot ? 1 : 0;
    const P = (ux, uy) => [X + (ux - ln * uy) * s, Y + uy * s];
    const ell = (ux, uy, rx, ry, ramp, sh) => { const [px, py] = P(ux, uy); b.ell(px, py, rx * s, ry * s, ramp, sh, id); };
    const blob = (ux, uy, rx, ry, ramp, base) => { const [px, py] = P(ux, uy); B.blob(b, px, py, rx * s, ry * s, ramp, base - soot, id); };
    const limb = (x0, y0, x1, y1, w0, w1, ramp, base) => { const a = P(x0, y0), c = P(x1, y1); B.limb(b, a[0], a[1], c[0], c[1], w0 * s, w1 * s, ramp, base - soot, id); };
    const toes = (ux, uy, dir) => [-1, 0, 1].forEach((k) => ell(ux + k * 2.2 * dir, uy, 1.25, 1.1, COL.toe, 4));
    // the lantern on her back, on a bent stick: it lights her (a warm light of her own)
    const lx = -sd * 13, ly = pose === 'leap' ? -42 : -40, sw = Math.sin(o.t * 5) * 1.2;
    limb(-sd * 6, -16, lx + sw * 0.4, ly + 4, 0.7, 0.6, '#8a5a2a', 2);
    const [lpx, lpy] = P(lx + sw, ly + 6); b.line(lpx, lpy - 3 * s, lpx, lpy, 'ink', 1, 1, id); b.ell(lpx, lpy + 4 * s, 4.2 * s, 4.6 * s, COL.lamp, (px, py, nx, ny) => (Math.abs(nx) < 0.25 ? 5 : nx > 0.4 ? 4 : nx < -0.5 ? 3 : 4), id, 1); b.rect(Math.round(lpx - 2.4 * s), Math.round(lpy - 0.6 * s), Math.round(4.8 * s), Math.max(1, Math.round(1.3 * s)), 'ink', 2, id); b.rect(Math.round(lpx - 2 * s), Math.round(lpy + 8.4 * s), Math.round(4 * s), Math.max(1, Math.round(1.2 * s)), 'ink', 2, id);
    if (pose === 'leap') {      // stretched out: legs long behind, arms reaching
      limb(-6, -8, -8, 3, 3.2, 2.4, COL.frog, 2); limb(-8, 3, -6, 11, 2.3, 1.8, COL.frog, 2); limb(6, -8, 8, 3, 3.2, 2.4, COL.frog, 3); limb(8, 3, 6, 11, 2.3, 1.8, COL.frog, 3);
      ell(-6, 12, 3.6, 1.8, COL.toe, 3); ell(6, 12, 3.6, 1.8, COL.toe, 4); toes(-6, 13.6, 1); toes(6, 13.6, 1);
      blob(0, -14, 11, 12.6, COL.frog, 2); ell(sd * 1.6, -11, 7.2, 7.4, COL.belly, 4); ell(-sd * 8, -13, 3.6, 6.4, COL.flank, 2); ell(-sd * 8.2, -13, 0.8, 5, COL.belly, 4);
      limb(-8, -17, -12, -28, 1.9, 1.5, COL.frog, 2); limb(8, -17, 12, -28, 1.9, 1.5, COL.frog, 3); toes(-12, -29.5, 1); toes(12, -29.5, 1);
    } else if (pose === 'hang') {      // hanging from the garland by both hands, legs swinging
      const sw2 = Math.sin(o.t * 4) * 2; limb(-5, -6, -6 + sw2, 6, 2.8, 2.2, COL.frog, 2); limb(5, -6, 6 + sw2, 6, 2.8, 2.2, COL.frog, 3); ell(-6 + sw2, 7, 3.4, 1.8, COL.toe, 3); ell(6 + sw2, 7, 3.4, 1.8, COL.toe, 4);
      blob(0, -13, 12, 11.6, COL.frog, 2); ell(sd * 1.5, -10, 7.6, 6.8, COL.belly, 4); ell(-sd * 8.4, -12, 3.6, 6, COL.flank, 2);
      limb(-8, -16, -6, -30, 1.9, 1.5, COL.frog, 2); limb(8, -16, 6, -30, 1.9, 1.5, COL.frog, 3); toes(-6, -31, 1); toes(6, -31, 1);
    } else if (pose === 'fall') {      // flailing: arms up and out, legs dangling
      limb(-5, -6, -8, 6, 2.8, 2.2, COL.frog, 2); limb(5, -6, 8, 6, 2.8, 2.2, COL.frog, 3); ell(-8, 7, 3.4, 1.8, COL.toe, 3); ell(8, 7, 3.4, 1.8, COL.toe, 4);
      blob(0, -13, 12, 11.6, COL.frog, 2); ell(sd * 1.5, -10, 7.6, 6.8, COL.belly, 4); ell(-sd * 8.4, -12, 3.6, 6, COL.flank, 2);
      const fl = Math.sin(o.t * 22) * 2.5; limb(-9, -15, -16, -22 + fl, 1.9, 1.5, COL.frog, 2); limb(9, -15, 16, -22 - fl, 1.9, 1.5, COL.frog, 3); toes(-16.5, -23 + fl, 1); toes(16.5, -23 - fl, 1);
    } else {      // sitting (on a rocket or the moon); cheer: arms up
      ell(-9, -5.5, 7, 5.6, COL.frog, (px, py, nx, ny) => clamp(B.lit(nx, ny, 2) - soot, 0, 5)); ell(9, -5.5, 7, 5.6, COL.frog, (px, py, nx, ny) => clamp(B.lit(nx, ny, 2) - soot, 0, 5));
      ell(-12, -0.8, 5.8, 1.9, COL.toe, 3); ell(12, -0.8, 5.8, 1.9, COL.toe, 4); toes(-14, 0.4, 1); toes(14, 0.4, 1);
      blob(0, -12.5, 12.5, 11, COL.frog, 2); ell(sd * 2, -9.5, 8, 6.4, COL.belly, (px, py, nx, ny) => (ny < -0.4 ? 3 : 4) - soot); ell(-sd * 8.6, -11.6, 3.8, 6, COL.flank, 2 - soot); ell(-sd * 8.8, -11.6, 0.8, 4.6, COL.belly, 4 - soot);
      if (pose === 'cheer') { const wv = Math.sin(o.t * 9) * 2; limb(-8, -15, -12, -30 + wv, 1.9, 1.5, COL.frog, 2); limb(8, -15, 12, -30 - wv, 1.9, 1.5, COL.frog, 3); toes(-12, -31.5 + wv, 1); toes(12, -31.5 - wv, 1); }
      else { limb(-8, -12, -6, -3, 1.9, 1.6, COL.frog, 2); limb(8, -12, 6, -3, 1.9, 1.6, COL.frog, 3); toes(-6, -2, 1); toes(6, -2, 1); }
    }
    const hy = pose === 'leap' ? -24 : -22.5;
    blob(-6.6, hy, 5.8, 5.6, COL.frog, 2); blob(6.6, hy, 5.8, 5.6, COL.frog, 3);
    // the scarf, its tails streaming the way the air goes
    const [scx, scy] = P(0, -12.2); b.ell(scx, scy, 9.8 * s, 1.7 * s, COL.scarf, (px, py, nx, ny) => (ny < -0.2 ? 4 : nx * sd > 0.4 ? 4 : 3), id);
    const tx = -(o.vx || 0) * 0.025 - sd * 6, ty = (o.vy || 0) * -0.02 + 3, fl2 = Math.sin(o.t * 16) * 1.6;
    limb(-sd * 7, -12, -sd * 7 + tx, -12 + ty + fl2, 1.4, 1.1, COL.scarf, 3); limb(-sd * 6, -11.5, -sd * 6 + tx * 0.8, -10 + ty + 2 - fl2, 1.2, 0.9, COL.scarf, 2);
    b.outline(id);
    // the face: eyes on top, red irises; a wide frog mouth
    const [ex, ey] = P(o.look ? o.look[0] * 0.6 : 0, hy - 0.4), expr = o.expr || 'calm';
    B.eyes(b, ex, ey, 4.4 * s, 13.2 * s, expr, { iris: COL.eye, look: o.look || [0.2 * sd, 0], blink: o.blink, skin: COL.frog, skinSh: 2, id, pupil: 0.46 });
    const [mx, my] = P(sd * 0.6, hy + 7.2), E = B.EXPR[expr] || B.EXPR.calm;
    B.mouth(b, mx, my, (expr === 'joy' || expr === 'fear' ? 9 : 13) * s, E.mouth === 'smile' ? 'grin' : E.mouth, { id, ink: '#1a3a1a', tongue: '#ff7a9a' });
    if (soot) for (let k = 0; k < 4; k++) { const [px, py] = P(-6 + k * 4, -16 + (k % 2) * 3); b.ell(px, py, 2.2 * s, 1.5 * s, 'ink', 1, id); }
    const [lx2, ly2] = P(lx + sw, ly + 10); return { lamp: [lx2, ly2] };
  }
  // ---------- drawing: a rocket (x, y: the cone's tip), its fuse showing how long it has ----------
  function rocket(b, q, X, Y, s, t, id) {
    const a = q.ang, ux = Math.sin(a), uy = -Math.cos(a), L = 30 * s, Wd = 5 * s, left = q.fuse - q.t, warn = left < 0.8, shake = warn ? Math.sin(t * 60) * s * 0.8 : 0, x0 = X + shake;
    const bx = x0 - ux * 8 * s, by = Y - uy * 8 * s, ex = bx - ux * L, ey = by - uy * L;
    b.line(ex, ey, ex - ux * 22 * s, ey - uy * 22 * s, '#9a6a3a', 2, Math.max(1, Math.round(s * 1.5)), id);      // the stick
    HD.tube(b, bx, by, ex, ey, Wd, Wd, q.col, 2, id);
    for (let k = 1; k < 5; k++) { const u = k / 5, cx = bx - ux * L * u, cy = by - uy * L * u; b.line(cx - uy * -Wd * 0.9 + ux * 1.5 * s, cy + ux * -Wd * 0.9 + uy * 1.5 * s, cx + uy * -Wd * 0.9 - ux * 1.5 * s, cy - ux * -Wd * 0.9 - uy * 1.5 * s, 'white', 4, Math.max(1, Math.round(s)), id); }
    b.line(bx - uy * Wd * 0.9, by + ux * Wd * 0.9, bx + uy * Wd * 0.9, by - ux * Wd * 0.9, 'gold', 4, Math.max(1, Math.round(s * 1.5)), id);
    b.poly([[x0, Y], [bx - uy * Wd * 1.1, by + ux * Wd * 1.1], [bx + uy * Wd * 1.1, by - ux * Wd * 1.1]], q.kind === 'cracker' ? 'white' : 'gold', (px) => (px > x0 ? 4 : 3), id);
    // the fuse: a cord down the side that burns away; red and flashing for the last 0.8 s
    const fl = clamp(left / 2.2, 0, 1), fx0 = bx + uy * Wd * 1.2, fy0 = by - ux * Wd * 1.2, fx1 = fx0 - ux * L * fl, fy1 = fy0 - uy * L * fl;
    if (fl > 0.02) b.line(fx0, fy0, fx1, fy1, warn ? 'red' : '#d8c8a0', warn ? 4 : 3, Math.max(1, Math.round(s)), id);
    b.ell(fx1, fy1, 1.4 * s, 1.4 * s, warn && Math.floor(t * 12) % 2 ? 'white' : '#ffd24f', 5, id, 1);
    if (warn && Math.floor(t * 12) % 2) b.ell(x0 - ux * 12 * s, Y - uy * 12 * s, Wd * 1.6, Wd * 1.6, 'white', 4, id, 1);
    // the jet: sparks out of the tail
    for (let k = 0; k < 10; k++) { const h1 = HD.hash(k + Math.floor(t * 30) * 7, q.x), h2 = HD.hash(k * 3 + 1, Math.floor(t * 30) + q.y), d = 2 + h1 * 12; b.put(ex - ux * d * s + (h2 - 0.5) * 5 * s, ey - uy * d * s + (h1 - 0.5) * 3 * s, h1 > 0.6 ? 'white' : '#ffb23a', 5, 0, 1); }
    return [ex, ey];
  }

  // ---------- the still world: the lake town, the great willow, the moon (painted once per scale) ----------
  function paint(G, w, b, g, s) {
    const P = (x) => Math.round(x);
    // the lake: dark water in clean bands; the lanterns' reflections as warm dashes
    g.rect(0, LAKE, WW, WH - LAKE, '#24427a', (px, py) => { const yy = g.wy(py) - LAKE; return yy < 3 ? 3 : (Math.floor(yy / 7) % 3 === 0 ? 2 : 1); }, 0);

    // lily pads, some with a frog
    [[24, 8], [96, 22], [160, 12], [350, 18], [420, 30], [520, 14], [250, 40]].forEach(([x, dy], i) => { const y = LAKE + dy; g.ell(x, y, 13, 3.6, '#3a8a3a', (px, py, nx, ny) => (Math.abs(nx - 0.55) < 0.12 && ny < 0.1 ? -9 : ny < -0.2 ? 3 : 2), 210 + i); b.outline(210 + i, false);
      if (i % 2 === 0) { B.blob(b, g.X(x - 2), g.Y(y - 5), 5 * s, 4.2 * s, '#4aa83a', 2, 220 + i); [-1, 1].forEach((sd) => B.blob(b, g.X(x - 2 + sd * 2.6), g.Y(y - 8.6), 2.2 * s, 2.2 * s, '#4aa83a', 2, 220 + i)); b.outline(220 + i, false); [-1, 1].forEach((sd) => b.put(g.X(x - 2 + sd * 2.6), g.Y(y - 8.8), 'ink', 0, 220 + i)); } });
    // reeds and cattails at the edges
    const reeds = (x0, n, seed) => { for (let i = 0; i < n; i++) { const x = x0 + i * 4.2 + HD.hash(i, seed) * 3, h = 26 + HD.hash(i + 5, seed) * 30, lean = (HD.hash(i + 9, seed) - 0.5) * 8; g.line(x, LAKE + 2, x + lean, LAKE - h, '#2a7a3a', 1 + (i % 3 === 0 ? 2 : 1), 1, 0); if (i % 3 === 1) g.rect(x + lean - 1.2, LAKE - h - 1, 2.4, 7, '#7a4a22', 2, 0); } };
    reeds(0, 6, 1); reeds(150, 4, 2); reeds(340, 5, 3); reeds(530, 7, 4);
    // stilt houses with leaf roofs and warm round windows (frog-sized: they tower over Pip)
    HOUSES.forEach((hs, i) => { const k = HSC, x = hs.x, wd = hs.w * k, fy = LAKE - 22 * k, id = 230 + i, bh = 30 * k;
      for (let j = 0; j < 4; j++) { const sx = x - wd / 2 + 6 + j * (wd - 12) / 3; g.rect(sx - 2, fy, 4, 22 * k + 8, '#5a3a22', (px) => (px > g.X(sx + 0.5) ? 2 : 1), id); }
      g.rect(x - wd / 2 - 5, fy - 4, wd + 10, 6, '#7a5432', (px, py) => (py < g.Y(fy - 2.5) ? 3 : 2), id);
      g.rect(x - wd / 2, fy - bh, wd, bh - 3, '#b0864a', (px, py) => { const u = (g.wx(px) - (x - wd / 2)) / wd, v = (g.wy(py) - (fy - bh)) / bh; return (Math.floor((g.wx(px) - x) / 5) & 1 ? 2 : 3) + (u > 0.74 ? 1 : 0) - (u < 0.1 ? 1 : 0) - (v > 0.86 ? 1 : 0) - (Math.floor(g.wy(py) / 9) % 2 && Math.floor((g.wx(px) - x) / 5) % 2 ? 0 : 0); }, id);      // woven reed walls
      const dx = i % 2 ? 12 : -12; g.rect(x + dx - 7, fy - 30, 14, 27, '#3a2416', (px) => (px > g.X(x + dx + 4) ? 2 : 1), id); g.ell(x + dx, fy - 30, 7, 6, '#3a2416', 1, id); g.rect(x + dx + 3, fy - 17, 2, 2, 'gold', 4, id);      // the door and its knob
      const wx = x - dx * 1.1; g.ell(wx, fy - 30, 8.5, 8.5, '#5a3a22', 2, id); g.ell(wx, fy - 30, 6.5, 6.5, '#ffcf6a', (px, py, nx, ny) => (nx > 0.3 || ny < -0.4 ? 5 : 4), id, 1); g.line(wx - 6.5, fy - 30, wx + 6.5, fy - 30, '#5a3a22', 2, 1.2, id); g.line(wx, fy - 36.5, wx, fy - 23.5, '#5a3a22', 2, 1.2, id);
      g.rect(x - wd / 2 + 3, fy - 3, wd - 6, 2, '#5a3a22', 1, id);      // the threshold
      // a frog at the window, watching the sky
      B.blob(b, g.X(wx), g.Y(fy - 27), 5 * s, 4 * s, '#4aa83a', 2, id); [-1, 1].forEach((sd) => { b.ell(g.X(wx + sd * 2.4), g.Y(fy - 31), 2.1 * s, 2.1 * s, 'white', 4, id); b.put(g.X(wx + sd * 2.4), g.Y(fy - 31.6), 'ink', 0, id); });
      // the roof: a giant leaf over the house, veins and a curled tip
      const ry = fy - bh, rw = wd * 0.5 + 10;
      g.ell(x, ry + 3, rw, 30, '#3aa04a', (px, py, nx, ny) => (ny > 0.12 ? -9 : B.lit(nx, ny, 2) + (Math.abs(nx * 7 - Math.round(nx * 7)) < 0.07 && ny < -0.08 ? -1 : 0)), id);
      g.line(x - rw, ry + 3, x + rw, ry + 3, '#2a7a3a', 1, 1.6, id); g.line(x, ry - 26, x, ry + 2, '#2a7a3a', 1, 1.4, id); g.tube(x + rw - 6, ry + 2, x + rw + 7, ry - 6, 3.4, 1.8, '#3aa04a', 2, id);
      g.line(x - 3, ry - 26, x - 6, ry - 40, '#5a8a2a', 2, 2, id);      // the stalk on top
      b.outline(id);
    });
    // the pier and its rocket racks; the fire master toad with his long match
    g.rect(PIER.x0, PIER.y, PIER.x1 - PIER.x0, 5, '#8a6038', (px, py) => (Math.floor(g.wx(px) / 8) % 2 ? 3 : 2) + (py < g.Y(PIER.y + 1.5) ? 1 : 0), 240);
    for (let x = PIER.x0 + 4; x < PIER.x1; x += 22) g.rect(x, PIER.y + 5, 3, 22, '#5a3a22', 1, 240);
    [PIER.x0, PIER.x1].forEach((x) => { g.rect(x - 2, LAKE - 92, 4, 80, '#6a4428', 2, 240); g.rect(x - 4, LAKE - 94, 8, 4, '#8a6038', 3, 240); });
    g.rect(PIER.x0 + 72, PIER.y - 26, 40, 3, '#6a4428', 2, 240); for (let k = 0; k < 4; k++) { const x = PIER.x0 + 76 + k * 10; g.rect(x - 1.5, PIER.y - 22, 3, 22, ROCK[k], 2, 240); g.poly([[x, PIER.y - 28], [x - 2.2, PIER.y - 22], [x + 2.2, PIER.y - 22]], 'gold', 3, 240); }
    b.outline(240);
    const tx = PIER.x0 + 30, ty = PIER.y, tk = 1.5; B.blob(b, g.X(tx), g.Y(ty - 11 * tk), 13 * tk * s, 10.5 * tk * s, '#8a7a3a', 2, 241); g.ell(tx + 3, ty - 7 * tk, 8 * tk, 5 * tk, '#d8c890', 3, 241);
    [-1, 1].forEach((sd) => B.blob(b, g.X(tx + sd * 6 * tk), g.Y(ty - 20 * tk), 4.6 * tk * s, 4.4 * tk * s, '#8a7a3a', 2, 241)); g.line(tx + 14, ty - 14, tx + 34, ty - 50, '#c8a068', 3, 1.4, 241); b.outline(241);
    g.ell(tx + 34, ty - 51, 2.2, 2.2, '#ffd24f', 5, 241, 1);
    B.eyes(b, g.X(tx), g.Y(ty - 30.6), 4.8 * s, 18 * s, 'sleepy', { iris: '#c8a020', skin: '#8a7a3a', skinSh: 2, id: 241 }); B.mouth(b, g.X(tx + 1), g.Y(ty - 20), 17 * s, 'smile', { id: 241, ink: '#3a2a10' });
    // the great willow: a gnarled trunk, a crown of drooping fronds with lanterns in it
    const wx = WILLOW.x; g.tube(wx + 6, LAKE + 4, wx - 4, yAt(260), 12, 9, '#6a4a32', 1, 250); g.tube(wx - 4, yAt(260), wx + 4, yAt(470), 9, 7, '#6a4a32', 1, 250); g.tube(wx, yAt(380), wx - 40, yAt(500), 5, 3, '#6a4a32', 1, 250); g.tube(wx + 2, yAt(420), wx + 46, yAt(540), 5, 3, '#6a4a32', 1, 250);
    for (let k = 0; k < 14; k++) { const yy = yAt(30 + k * 32), xx = wx + 1 - k * 0.6 + (k % 2 ? 4 : -4); g.line(xx, yy, xx + (k % 2 ? 3 : -3), yy - 12, '#4a3020', 1, 1.2, 250); }
    b.outline(250);
    const crown = (x) => { const u = (x - wx) / 92; return Math.abs(u) > 1 ? null : WILLOW.top + 60 * u * u + 6 * Math.sin(u * 9); };
    for (let i = 0; i < 120; i++) { const x = wx - 92 + i * 1.55, top = crown(x); if (top === null) continue; const len = 80 + HD.hash(i, 31) * 150, sh = HD.hash(i, 7) > 0.6 ? 3 : HD.hash(i, 8) > 0.3 ? 2 : 1, bend = (HD.hash(i, 9) - 0.5) * 6;
      g.line(x, top, x + bend, top + len, '#4a9a3a', (u) => (u < 0.15 ? sh + 1 : sh), 1.3, 251); }
    for (let i = 0; i < 40; i++) { const x = wx - 80 + HD.hash(i, 3) * 160, top = crown(x); if (top === null) continue; g.ell(x, top + 6 + HD.hash(i, 4) * 30, 10 + HD.hash(i, 5) * 8, 7, '#4a9a3a', (px, py, nx, ny) => B.lit(nx, ny, 2), 251); }
    b.outline(251, false);
    // lantern strings
    for (const [x0, y0, x1, y1, sag] of LINES) for (let k = 0; k <= 40; k++) { const u = k / 40; g.rect(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag * 4 * u * (1 - u), 1, 1, 'ink', 1, 0); }
    for (const l of LAMPS) { g.rect(l.x - 0.5, l.y - 6, 1, 3, 'ink', 1, 0); g.ell(l.x, l.y, 3.4, 4.2, l.c, (px, py, nx, ny) => (nx > 0.3 ? 5 : ny > 0.4 ? 3 : 4), 0, 1); g.rect(l.x - 2, l.y - 4.6, 4, 1.2, 'ink', 2, 0); }
    // the lake mirrors the town above it, darker, broken into ripples
    const sY = Math.round(LAKE * s), n = Math.min(Math.round(170 * s), b.H - sY - 1);
    for (let k = 1; k < n; k++) { const src = sY - k, dst = sY + k + 1; if (src < 0 || dst >= b.H) break; const off = Math.round(Math.sin(k * 0.55) * 1.6 * s), dim = k < 40 * s ? 1 : 2;
      for (let x = 0; x < b.W; x++) { const xs = x - off; if (xs < 0 || xs >= b.W) continue; const i = src * b.W + xs, j = dst * b.W + x; if (b.R[i] < 0 || (k % Math.max(2, Math.round(3 * s)) === 0)) continue;
        b.R[j] = b.R[i]; b.S[j] = Math.max(0, b.S[i] - dim); b.EM[j] = b.EM[i] === 1 ? 1 : 0; b.ID[j] = 0; } }
    // the moon at the top of the sky: pale, cratered, glowing
    g.ell(MOON.x, MOON.y, MOON.r, MOON.r, '#f4ecc4', (px, py, nx, ny) => { const l = nx * 0.5 - ny * 0.6; return l > 0.5 ? 5 : l > -0.2 ? 4 : l > -0.7 ? 3 : 2; }, 0, 1);
    [[-30, -20, 18], [24, 30, 14], [-44, 40, 10], [40, -38, 9], [6, -60, 7], [-8, 8, 12], [56, 10, 8]].forEach(([dx, dy, r]) => { g.ell(MOON.x + dx, MOON.y + dy, r, r * 0.9, '#f4ecc4', (px, py, nx, ny) => (nx + ny < -0.6 ? 1 : 2), 0, 1); g.ell(MOON.x + dx + r * 0.15, MOON.y + dy + r * 0.12, r * 0.78, r * 0.7, '#f4ecc4', 3, 0, 1); });
  }

  // ---------- the far layer: the sky by altitude, stars, the far shore, far fireworks ----------
  const SKYP = ['#0c0e2a', '#141a44', '#1e2660', '#2e3480', '#4a3e8e', '#7a4e98'].map((h) => HD.PACK(...HD.HEX(h)));
  // the sky's gradient: 36 colours from the violet glow over the town to the deep blue of the star belt (each row one colour: clean bands)
  const SKYK = [[0, '#56386e'], [120, '#3c3070'], [380, '#292a66'], [900, '#1c2158'], [1600, '#141a4a'], [2250, '#0e1236'], [2700, '#121842'], [3400, '#1a2252']];
  const mixHex = (a, b, u) => { const A = HD.HEX(a), Bc = HD.HEX(b); return '#' + A.map((v, i) => Math.round(v + (Bc[i] - v) * u).toString(16).padStart(2, '0')).join(''); };
  const SKY36 = []; for (let i = 0; i < 36; i++) { const a = i / 35 * 3400; let j = 0; while (j < SKYK.length - 2 && a > SKYK[j + 1][0]) j++; SKY36.push(mixHex(SKYK[j][1], SKYK[j + 1][1], clamp((a - SKYK[j][0]) / (SKYK[j + 1][0] - SKYK[j][0]), 0, 1))); }
  for (let r = 0; r < 6; r++) HD.addRamp('fhsky' + r, SKY36.slice(r * 6, r * 6 + 6));
  const HALO = ['#2a3470', '#384688', '#4c5ca0'];
  HALO.forEach((h, i) => HD.addRamp('fhhalo' + i, [h, h, h, h, h, h]));
  const HOUR = { cold: [0.5, 0.58, 1.0, 10, 0.4], haze: [52, 50, 120, 0.5], sky: SKYP, k: 0 };
  function far(G, w, b, cam, s) {
    const top = cam.y - H / 2 / cam.k;      // the world y at the top of the screen
    for (let y = 0; y < H; y++) { const wy = top + y / cam.k, i = clamp(Math.round(alt(wy) / 3400 * 35), 0, 35); b.rect(0, y, W, 1, 'fhsky' + Math.floor(i / 6), i % 6, 0, 1); }
    const mY = H / 2 + (MOON.y - cam.y) * cam.k, mX = W / 2 + (MOON.x - cam.x) * cam.k;      // the moon's halo, in three clean rings
    if (mY > -300 && mY < H + 300) [250, 190, 140].forEach((r, i) => b.ell(mX, mY, r * cam.k, r * cam.k, 'fhhalo' + i, 0, 0, 1));
    else { const a = clamp(alt(cam.y) / 3000, 0, 1), r = Math.round(8 + a * 26), mx = 292, my = Math.round(84 + (1 - a) * 18); b.ell(mx, my, r + 7, r + 7, 'fhhalo2', 0, 0, 1); b.ell(mx, my, r, r, '#fff2cc', (px, py, nx, ny) => (nx > 0.3 && ny > -0.3 ? 3 : 4), 0, 1); b.ell(mx - r * 0.3, my - r * 0.2, r * 0.18, r * 0.18, '#fff2cc', 2, 0, 1); b.ell(mx + r * 0.2, my + r * 0.35, r * 0.12, r * 0.12, '#fff2cc', 2, 0, 1); }
    // stars: thicker the higher you are; they twinkle
    const off = cam.y * 0.4 * cam.k;
    for (let gy = -1; gy < Math.ceil(H / 22) + 1; gy++) { const cell = Math.floor(off / 22) + gy, sy = cell * 22 - off; for (let gx = 0; gx < 17; gx++) { const h = HD.hash(gx * 131 + cell, 77), a = alt(top + (sy + 11) / cam.k); if (h > (a < 400 ? 0.92 : a < 1300 ? 0.75 : 0.55)) continue;
      const x = gx * 22 + HD.hash(gx, cell) * 20, y = sy + HD.hash(cell, gx + 3) * 20, tw = Math.sin(w.t * 3 + h * 40) > 0.6, big = h < 0.12 && a > 900;
      b.put(x, y, 'white', tw ? 5 : 4, 0, 1); if (big || (tw && h < 0.3)) { b.put(x - 1, y, 'white', 3, 0, 1); b.put(x + 1, y, 'white', 3, 0, 1); b.put(x, y - 1, 'white', 3, 0, 1); b.put(x, y + 1, 'white', 3, 0, 1); } } }
    // the far shore: hills across the lake, half lost in the night air
    const hb = 0, shoreY = H / 2 + (LAKE - 4 - cam.y) * cam.k - (cam.y - (LAKE - 300)) * cam.k * 0.25;      // the far shore sits on the lake, sliding a little slower than the town
    if (shoreY > -10 && shoreY < H + 120) { for (let x = 0; x < W; x++) { const hh = (18 + HD.fbm(x * 0.014 + 3, 5) * 40) * cam.k; b.rect(x, Math.round(shoreY - hh), 1, Math.round(hh + 4), '#2c3460', (px, py) => (py < shoreY - hh + 2 ? 2 : 1), 0); }
      for (let x = 4; x < W; x += 7) { const hh = (18 + HD.fbm(x * 0.014 + 3, 5) * 40) * cam.k; if (HD.hash(x, 2) > 0.55) b.put(x, Math.round(shoreY - hh * 0.35), HD.hash(x, 5) > 0.5 ? '#ffcf6a' : '#ff8ab0', 4, 0, 1); } }
    // far clouds, slower, half lost in the night air
    for (let i = 0; i < 9; i++) { const fa = 500 + i * 330, fy = H / 2 + (yAt(fa) - cam.y) * cam.k * 0.55, fx = ((HD.hash(i, 21) * 520 + w.t * 3) % 520) - 80; if (fy < -60 || fy > H + 40) continue; cloud(b, fx, fy, (80 + HD.hash(i, 22) * 50) * cam.k, (24 + HD.hash(i, 23) * 10) * cam.k, i + 50, '#5a62a0'); }
    // high up, the milky way: a band of fine stars; now and then a shooting star
    const aTop = alt(top); if (aTop > 1700) { const k0 = clamp((aTop - 1700) / 600, 0, 1); for (let i = 0; i < 260 * k0; i++) { const u = HD.hash(i, 91), x = u * W, y = (x * 0.55 + 60 + (HD.hash(i, 92) - 0.5) * 70 + off * 0.3) % (H + 80) - 40; b.put(x, y, HD.hash(i, 93) > 0.85 ? '#ffb0d8' : HD.hash(i, 94) > 0.8 ? '#b0d8ff' : 'white', HD.hash(i, 95) > 0.6 ? 4 : 3, 0, 1); } }
    const st = (w.t % 5.2) / 0.6; if (st < 1 && aTop > 900) { const sx = 300 - st * 160, sy = 60 + st * 70 + (Math.floor(w.t / 5.2) % 4) * 60; for (let k = 0; k < 14; k++) b.put(sx + k * 2.2, sy - k * 1, 'white', k < 3 ? 5 : k < 8 ? 4 : 3, 0, 1); }
    // far fireworks over other towns
    for (const p of w.far) { const k = p.t / 1.4, r = 6 + k * 18; for (let i = 0; i < p.n; i++) { const a = i / p.n * TAU; b.put(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r + k * k * 10, p.c, k < 0.5 ? 4 : 3, 0, 1); } }
    void hb; void s;
  }

  // ---------- what moves, drawn back to front ----------
  const HINT = { type: 'tap', x: 230, y: 250 };
  function draw(G, w, g, NB) {
    const s = g.K, t = w.t, f = w.frog, L = LEVELS[G.level - 1];
    if (w.aim) { HINT.x = clamp(g.X(w.aim.x), 20, 340); HINT.y = clamp(g.Y(w.aim.y), 40, 600); }
    G.mood.hour = HOUR; G.mood.night = 1;
    // sky lanterns drifting up between the willow and the clouds
    for (let i = 0; i < 34; i++) { const ax = 30 + HD.hash(i, 61) * 500, aa = 260 + i * 82 + ((t * 7 + i * 37) % 70), x = ax + Math.sin(t * 0.7 + i) * 8, y = yAt(aa); const X = g.X(x), Y = g.Y(y); if (Y < -20 || Y > H + 20) continue;
      NB.rect(Math.round(X - 4 * s), Math.round(Y - 6 * s), Math.round(8 * s), Math.round(11 * s), '#ff9a4a', (px) => (px > X + 1 ? 5 : px < X - 2 * s ? 3 : 4), 0, 1); NB.rect(Math.round(X - 4.5 * s), Math.round(Y - 7 * s), Math.round(9 * s), Math.max(1, Math.round(1.5 * s)), 'ink', 2, 0); NB.rect(Math.round(X - 3 * s), Math.round(Y + 5 * s), Math.round(6 * s), Math.max(1, Math.round(1.5 * s)), 'ink', 2, 0); NB.put(X, Y + 7 * s, '#ffd24f', 5, 0, 1); NB.light(X, Y, 14 * s, 1.2); }
    // the goal: a garland of lanterns across the sky at the show's height
    if (!L.moon) { const gy = yAt(L.goal), Y = g.Y(gy); if (Y > -20 && Y < H + 20) { for (let x = 0; x < WW; x += 2) { const u = (x % 80) / 80, yy = gy + 10 * 4 * u * (1 - u); NB.put(g.X(x), g.Y(yy), 'ink', 2, 0); }
      for (let x = 20; x < WW; x += 40) { const u = (x % 80) / 80, yy = gy + 10 * 4 * u * (1 - u) + 6; NB.ell(g.X(x), g.Y(yy), 4 * s, 5 * s, w.goalHit ? '#7aff8a' : '#ffd24f', (px, py, nx, ny) => (nx > 0.3 ? 5 : 4), 0, 1); NB.light(g.X(x), g.Y(yy), 30 * s, 1.8); } } }
    // smoke behind everything that flies
    for (const p of w.smoke) { const k = p.t / p.life, rr = p.r * s * (k > 0.7 ? 1 - (k - 0.7) * 2 : 1); if (rr >= 0.7) NB.ell(g.X(p.x), g.Y(p.y), rr, rr * 0.9, '#9a98c0', k < 0.25 ? 4 : k < 0.6 ? 3 : 2, 0); }
    // the rockets, with their fuse light
    for (const q of w.rockets) { if (!q.alive || q.fuse - q.t > 50) continue; const X = g.X(q.x), Y = g.Y(q.y); if (Y < -60 || Y > H + 80 || q.vy === 0 && q.puffT > 5) continue; q.id = G.id(); const tail = rocket(NB, q, X, Y, s, t, q.id); NB.outline(q.id); NB.light(tail[0], tail[1], 30 * s, 1.6);
      if (q.reach && G.mode === 'play') { const k = Math.sin(t * 8) > 0 ? 1 : 0; NB.ell(X, Y + 5 * s, (14 + k) * s, (14 + k) * s, '#7cf0a0', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.86 ? 4 + k : -9), 0, 1); } }
    // the cloud bank: drawn over the rockets, so only their glow shows inside it
    const cy0 = yAt(CLOUD1), cy1 = yAt(CLOUD0);
    if (g.Y(cy0) < H + 60 && g.Y(cy1) > -60) for (let i = 0; i < 26; i++) { const x = (HD.hash(i, 41) * 640 - 40 + t * (4 + HD.hash(i, 42) * 6)) % 640 - 40, y = cy0 + 30 + HD.hash(i, 43) * (cy1 - cy0 - 60), rx = 46 + HD.hash(i, 44) * 50, ry = 18 + HD.hash(i, 45) * 14;
      const X = g.X(x), Y = g.Y(y); if (Y < -ry * 2 * s - 10 || Y > H + ry * s + 10) continue; cloud(NB, X, Y, rx * s, ry * s, i, '#8e94c4'); }
    // a cracker's ring
    for (const r of w.rings) { const n = Math.round(r.r * 1.4 * s) + 8; for (let i = 0; i < n; i++) { const a = i / n * TAU; NB.put(g.X(r.x + Math.cos(a) * r.r), g.Y(r.y + Math.sin(a) * r.r), i % 3 ? 'red' : 'white', 5, 0, 1); } }
    // the sparks of her hop, and the ring where she landed
    if (w.trail) for (const q of w.trail) { const k = 1 - q.t / 0.45, z = Math.max(1, Math.round((1 + k * 1.6) * s)); NB.rect(Math.round(g.X(q.x)) - (z >> 1), Math.round(g.Y(q.y)) - (z >> 1), z, z, k > 0.6 ? '#fff6c0' : k > 0.3 ? '#ffd23a' : '#ff9a3c', k > 0.5 ? 5 : 4, 0, 1); }
    if (w.landAt && w.landT > 0.2) { const u = 1 - (w.landT - 0.2) / 0.25, r = (6 + u * 16) * s; NB.ell(g.X(w.landAt.x), g.Y(w.landAt.y) + 4 * s, r, r * 0.45, '#fff6c0', (px, py, nx, ny) => (Math.hypot(nx, ny) > 0.8 ? 5 : -9), 0, 1); }
    // Pip
    if (f) { const left = f.state === 'ride' ? f.rock.fuse - f.rock.t : 9, pose = f.state === 'moon' ? 'cheer' : f.state === 'garland' ? 'hang' : f.state === 'air' ? (f.spin || f.vy > 120 ? 'fall' : 'leap') : 'sit';
      const expr = w.soot > 0 ? 'dizzy' : f.state === 'moon' || f.state === 'garland' ? 'joy' : f.state === 'air' ? (f.vy > 160 ? 'fear' : f.airT < 0.15 ? 'focus' : 'joy') : left < 0.8 ? 'fear' : w.landT > 0 ? 'happy' : 'calm';
      const look = f.state === 'ride' && w.aim ? [clamp((w.aim.x - f.x) / 80, -1, 1), clamp((w.aim.y - f.y) / 80, -1, 0.5)] : [f.face * 0.3, f.state === 'air' ? -0.4 : 0];
      const id = G.id(), X = g.X(f.x), Y = g.Y(f.y) + (f.state === 'ride' ? 5 * s : f.state === 'garland' ? 30 * s : 0), r = pip(NB, X, Y, s * FS, { id, face: f.face, pose, expr, look, blink: w.blink > 0 && expr !== 'fear', lean: f.state === 'ride' ? f.rock.ang * 0.8 : clamp(f.vx / 900, -0.3, 0.3), t, vx: f.vx, vy: f.vy, soot: w.soot > 0 });
      NB.light(r.lamp[0], r.lamp[1], 54 * s, 2.2); }
    // the sparks of every burst; each burst lights the night for a moment
    for (const p of w.sparks) { const k = p.life / p.max, X = g.X(p.x), Y = g.Y(p.y), sh = k > 0.55 ? 5 : k > 0.3 ? 4 : 3; if (Y < -4 || Y > H + 4) continue;
      if (p.kind === 'chrys' || p.kind === 'willow') NB.line(g.X(p.px - (p.x - p.px) * 2), g.Y(p.py - (p.y - p.py) * 2), X, Y, p.col, sh - 1, 1, 0, 1); NB.put(X, Y, p.col, sh, 0, 1); if (s > 0.9 && k > 0.5) NB.put(X + 1, Y, p.col, sh - 1, 0, 1); }
    for (const l of w.lights) { const k = l.t / l.life; NB.light(g.X(l.x), g.Y(l.y), l.r * s * (0.7 + k * 0.4), l.s * (1 - k)); }
    // the town's lanterns light the town
    for (const l of LAMPS) { const X = g.X(l.x), Y = g.Y(l.y); if (Y < -40 || Y > H + 40) continue; NB.light(X, Y, 30 * s, 1.7); }
    HOUSES.forEach((hs, i) => { const X = g.X(hs.x - (i % 2 ? 12 : -12) * 1.1), Y = g.Y(LAKE - 22 * HSC - 30); if (Y > -60 && Y < H + 60) NB.light(X, Y, 40 * s, 1.8); });
    // fireflies over the reeds
    for (let i = 0; i < 10; i++) { const x = (HD.hash(i, 71) * WW + Math.sin(t * 0.8 + i) * 14) % WW, y = LAKE - 20 - HD.hash(i, 72) * 60 + Math.sin(t * 1.3 + i * 2) * 8, on = Math.sin(t * 2 + i * 1.7) > -0.2; if (on) NB.put(g.X(x), g.Y(y), '#d8ff6a', 5, 0, 1); }
    // the wind: streaks that blow across
    if (L.wind && G.mode !== 'title' && Math.abs(w.wind) > 15) for (let i = 0; i < 7; i++) { const k = ((t * (0.5 + HD.hash(i, 83) * 0.4) + i / 7) % 1), dir = Math.sign(w.wind), x = dir > 0 ? -40 + k * 440 : 400 - k * 440, y = (HD.hash(i, 81) * H + Math.sin(t + i) * 10) % H, len = Math.abs(w.wind) * 0.35 + 10;
      for (let j = 0; j < len; j++) NB.put(x - dir * j, y + Math.sin((x - dir * j) * 0.05 + i) * 2, '#c8d0ff', j < len * 0.3 ? 3 : 2, 0, 1);
      NB.ell(x + dir * 4, y + Math.sin(t * 6 + i) * 3, 2.2, 1.4, '#ff9ac8', 4, 0, 1); }
    // the title or the end: the logo, the lantern boats
    if (G.mode === 'title') title(G, w, NB);
  }
  // the start picture's own parts, in screen pixels: the logo in the sky and five lantern boats on the lake (the level picker)
  const BOATS = [0, 1, 2, 3, 4].map((i) => [44 + i * 68, 600]);
  function title(G, w, NB) {
    const t = w.t, sv = G.save, first = (() => { for (let i = 1; i <= 5; i++) if (!sv.lv[i - 1] || !sv.lv[i - 1].stars) return Math.min(i, sv.open); return 1; })();
    HD.big(NB, 'FIREWORK', 180, 34, 40, '#ffb23a'); HD.big(NB, 'HOP', 180, 80, 58, '#ff5a8a');
    for (let i = 0; i < 9; i++) { const a = t * 2 + i * 0.7, x = 180 + Math.cos(a) * (110 + i * 6), y = 76 + Math.sin(a * 1.3) * 40; if (Math.sin(t * 6 + i) > 0) NB.put(x, y, i % 2 ? '#ffd24f' : '#ff7ac8', 5, 0, 1); }
    BOATS.forEach(([bx, by], i) => { const open = i + 1 <= sv.open, done = sv.lv[i] && sv.lv[i].stars, bob = Math.sin(t * 2 + i) * 1.5, y = by + bob, pulse = i + 1 === first && Math.floor(t * 2.5) % 2;
      NB.poly([[bx - 20, y + 6], [bx + 20, y + 6], [bx + 14, y + 14], [bx - 14, y + 14]], '#6a4428', (px, py) => (py < y + 8 ? 3 : 2), 245);
      NB.line(bx - 20, y + 6, bx + 20, y + 6, '#a8784a', 4, 1, 245); NB.line(bx, y + 6, bx, y - 6, '#4a2e18', 2, 1, 245);
      NB.ell(bx, y - 14, 11, 12, open ? (done ? '#ffcf4a' : '#ff6a4a') : '#5a5a7a', open ? (px, py, nx, ny) => (nx > 0.35 ? 5 : nx < -0.5 ? 3 : 4) : 2, 245, open ? 1 : 0);
      NB.rect(bx - 6, y - 27, 12, 2, 'ink', 2, 245); NB.rect(bx - 6, y - 3, 12, 2, 'ink', 2, 245);
      HD.digits(NB, String(i + 1), bx, y - 19, 2, open ? 'ink' : '#9a9ab8', open ? 1 : 3);
      if (open) NB.light(bx, y - 14, pulse ? 46 : 36, pulse ? 2.4 : 1.8);
      for (let k = 0; k < 4; k++) NB.rect(bx - 6 + k * 3 + (k % 2), y + 16 + k * 3, 4 - (k >> 1), 1, open ? '#ffcf6a' : '#5a5a7a', 3, 0, 1); });
  }
  function levelAt(G, x, y) { for (let i = 0; i < 5; i++) { const [bx, by] = BOATS[i]; if (Math.abs(x - bx) < 30 && y > by - 34 && y < by + 24) return i + 1; } return 0; }

  // ---------- the interface ----------
  const FROGI = ['0110110', '1111111', '1101011', '1111111', '0111110'];
  function frogIcon(ui, x, y, on) { FROGI.forEach((row, j) => [...row].forEach((c, i) => { if (c === '1') ui.px(x + i * 2, y + j * 2, 2, 2, on ? (j === 2 && (i === 2 || i === 4) ? '#e8342a' : '#56c43c') : '#3a3450'); else if (on && j === 2) ui.px(x + i * 2, y + j * 2, 2, 2, '#ffffff'); })); }
  function hud(G, w, ui) {
    const L = LEVELS[G.level - 1], f = w.frog;
    for (let i = 0; i < 3; i++) frogIcon(ui, 8 + i * 18, 8, i < G.lives);
    ui.text(String(G.score), 352, 8, '#ffd23a', 'r');
    // the altitude string on the right: pier to the goal lantern, Pip on it
    const top = 54, bot = 560, goal = L.moon ? 3100 : L.goal, k = clamp(alt(f.y) / goal, 0, 1), bk = clamp(w.best / goal, 0, 1);
    for (let y = top; y <= bot; y += 3) ui.px(352, y, 1, 2, 'rgba(255, 240, 200, 0.5)');
    ui.px(351, Math.round(bot - (bot - top) * bk), 3, 1, '#ffd23a');
    if (L.moon) { ui.px(346, top - 10, 12, 10, '#f4ecc4'); ui.px(348, top - 12, 8, 14, '#f4ecc4'); } else { ui.px(348, top - 9, 9, 10, '#ffd24f'); ui.px(349, top - 11, 7, 1, '#06040c'); }
    const py = Math.round(bot - (bot - top) * k); ui.px(347, py - 3, 11, 7, '#06040c'); ui.px(348, py - 2, 9, 5, '#56c43c'); ui.px(349, py - 3, 2, 2, '#ffffff'); ui.px(354, py - 3, 2, 2, '#ffffff');
    if (w.startT < 2.6 && G.mode === 'play') { ui.box(70, 64, 220, 34, 'rgba(14, 10, 34, 0.84)', '#ff9a3c'); ui.text('SHOW ' + G.level, 180, 70, '#ffd23a'); ui.text(L.name, 180, 84, '#ffffff'); }
  }
  function clearPanel(G, w, ui) {
    const L = LEVELS[G.level - 1]; ui.box(50, 240, 260, 104, 'rgba(14, 10, 34, 0.86)', '#ff9a3c'); ui.text('SHOW ' + G.level + ' DONE', 180, 252, '#ffd23a'); ui.big(L.name, 180, 266, 20, '#fff4a8', '#ffb31a');
    for (let q = 0; q < 3; q++) if (G.modeT > 0.3 + q * 0.25) ui.star(150 + q * 30, 304, q < G.lastStars, true);
    if (G.level < 5) ui.text('NEXT: ' + LEVELS[G.level].name, 180, 328, '#cfe8ff');
  }
  function endPanel(G, w, ui) {
    if (G.modeT < 1.0) return; const tot = G.save.lv.reduce((a, l) => a + (l ? l.stars : 0), 0);
    ui.box(30, 440, 300, 120, 'rgba(14, 10, 34, 0.86)', '#ff9a3c');
    if (G.won) { ui.big('PIP REACHED', 180, 452, 22, '#fff4a8', '#ffb31a'); ui.big('THE MOON!', 180, 478, 22, '#fff4a8', '#ffb31a'); }
    else { ui.big('THE SHOW', 180, 452, 22, '#ffc0b4', '#ec5550'); ui.big('IS OVER', 180, 478, 22, '#ffc0b4', '#ec5550'); }
    ui.text('HEIGHT ' + Math.round(w.best) + '   STARS ' + tot + ' OF 15', 180, 512, '#ffd23a');
    if (Math.floor(G.t * 2) % 2 === 0) ui.text((G.won ? 'TAP TO GO ON' : 'TAP TO TRY AGAIN'), 180, 536, '#ffffff');
  }
  function titlePanel(G, w, ui) { }

  // ---------- the intended player (bot tests and the start screen's demo): it taps where the planner aims ----------
  let lastTap = -9;
  const HIST = [];      // what a person saw, frame by frame: where on the screen the rocket to hop to was (first reachable, and the perfect player's choice)
  function observe(G, w) { const f = w.frog, c = G.cam, scr = (a) => (a ? { x: W / 2 + (a.x - c.x) * c.k, y: H / 2 + (a.y - c.y) * c.k } : null), aim = w.aim && w.aim.go ? { x: w.aim.x, y: w.aim.y } : null;
    HIST.push({ any: f.state === 'ride' && f.rideT > 0.3 ? scr(w.aim) : null, go: scr(aim), left: f.state === 'ride' ? f.rock.fuse - f.rock.t : 9 }); if (HIST.length > 60) HIST.shift();
    return { fx: f.x, fy: f.y, state: f.state, aim, late: (n) => HIST[Math.max(0, HIST.length - 1 - n)], alt: alt(f.y), best: w.best, rnd: G.rand }; }
  function intended(o, fr) {
    if (fr === 0) lastTap = -9; if (fr - lastTap === 1) return { down: false };
    if (o.state === 'ride' && o.aim && fr - lastTap > 8) { lastTap = fr; const c = o.cam; return { down: true, x: W / 2 + (o.aim.x - c.x) * c.k, y: H / 2 + (o.aim.y - c.y) * c.k }; }
    return { down: false };
  }
  // people: they tap what they saw a reaction time ago, a little off; 'eager' ones take the first rocket in reach, others wait for a good one
  function person(delay, err, eager) { let last = -9; return (o, fr) => { if (fr === 0) { last = -9; HIST.length = 0; } if (fr - last === 1) return { down: false };
    const h = o.late(Math.round(delay * 60)), a = h && (eager ? h.any : h.go || (h.left < 1.0 + delay ? h.any : null)); if (o.state === 'ride' && a && fr - last > 14) { last = fr; return { down: true, x: a.x + (o.rnd() - 0.5) * 2 * err, y: a.y + (o.rnd() - 0.5) * 2 * err }; }
    return { down: false }; }; }
  window.Stage.run({
    slug: 'firework-hop', quickRetry: true, freshRuns: true, title: 'Firework Hop', world: { W: WW, H: WH }, scales: [0.8, 1], night: true, lives: 3,
    levels: LEVELS.map((l) => ({ name: l.name, par: l.par })), uiColors: { edge: '#ff9a3c', text: '#ffd23a', panel: 'rgba(14, 10, 34, 0.84)' },
    setup, level, update, idle, draw, far, paint, hud, clearPanel, endPanel, titlePanel, levelAt, badges: false, demo: true, demoLen: 13, demoDone: (G, w) => w.demoOver,
    camera: (G, w) => { const f = w.frog; return { x: clamp(f.x, 180, WW - 180), y: f.state === 'moon' ? f.y : f.y - (f.state === 'air' && f.vy > 0 ? 40 : 90), k: 1 }; },
    establish: (G, w) => (G.mode === 'end' && G.won ? { x: MOON.x - 20, y: MOON.y + 60, k: 1 } : { x: WW / 2 - 20, y: yAt(300), k: 0.8 }),
    hint: HINT,
    observe, intended, policies: { person25: person(0.25, 10), person40: person(0.4, 16), person60: person(0.6, 22), eager40: person(0.4, 16, true), eager60: person(0.6, 22, true) },
  });
})();
