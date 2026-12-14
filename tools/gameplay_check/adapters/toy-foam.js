// Gameplay-check adapter: SOAP FOAM, grey toy (games/toy-foam: swimmers hidden in pool foam tire on their own; you swipe to blow foam
// aside, hard or gently, and tap a head to haul the swimmer out).
// DEFINITIONS, fixed before the first run (reason in each line):
// Round: one pool session as a player meets it: from the start (foam everywhere, five swimmers in) to the game's own end: a win (all ten
//   swimmers have been hauled out or gone under, with fewer than two lost) or a loss (the second swimmer goes under). Reason: the toy is
//   one rescue; the game ends it itself.
// Escalation steps: the game's own `step` (0..2): 0 foam only; 1 the pool jets come on (a lane of fresh foam, more swimmers jump in);
//   2 a toddler with a bubble wand (floating bubbles hide heads, more swimmers jump in). A lost round fails at the step it ended in.
//   Reason: the rules escalate on exactly these two timed events and name them on screen (JETS ON!, A TODDLER WITH A WAND!).
// Score: the game's own, status().score (100 per haul, +100 if it was a close one, +40 x combo, -100 per swimmer lost, +200 for a win with
//   nobody lost).
// Risky option: the HARD swipe. A fast swipe opens a wide strip of foam at once (reward: the foam over a glugging swimmer or over a whole
//   lane is gone in half a second) but it burns breath (about 60 for one full lane, 0 breath = no hard swipes until 25 comes back), throws
//   spray that thickens the foam round it, and startles any swimmer near it (-2.5 s of its tiring clock). The GENTLE swipe is the safe
//   option: narrow, cheap, contained, but it cannot open thick foam in time. So in every decision about a swipe, hard is risky:true and
//   gentle is risky:false; waiting, hauling and bubble popping carry no risk and are not marked.
// Move kinds: haul (tap a visible head or snorkel tip; detail head or tip), pop (tap a floating bubble), hard-sweep, gentle-sweep
//   (detail: clue = over a glugging swimmer, lane0..lane5 = a lane across the pool), wait (rest and let the breath come back).
//   Trick bots add the same kinds as they act, plus tap-mid (sameRhythm's blind tap).
// What the bots do (they read only view(): heads and snorkel tips out of the foam, the glugging spots, the bubbles, the foam as a coarse
//   grid of thickness, the breath bar and its lock, the jet lane, the rescued and lost counts; never a swimmer's tiring clock or any
//   swimmer hidden under foam without a glug):
//   strong     taps a visible head at once (one with a glug beside it first), pops bubbles, otherwise chooses a swipe: over a glugging spot
//              hard (if the breath bar is at 20 or more) or gentle (if the foam there is thin), else the lane where foam is thickest and not
//              swept lately, hard only when the breath bar is at 60 or more (20 over a glug), gentle only on the thickest lane and only if it is thin, otherwise waits; waits for breath when low. It looks
//              again before every decision and drops a swipe the moment a head shows.
//   noisy      strong with the next-best option in 1 of 8 decisions (gc.js).
//   calm       one rule of thumb: tap any head you see, otherwise swipe gently down the lanes in turn, over and over; ignores glugs.
//   sameSide   one trick: always the same lane (the middle), left to right, hard; taps visible heads.
//   sameRhythm one trick: a fixed beat whatever the screen shows: a gentle full-width swipe down the lanes in turn, a blind tap in the
//              middle of the pool every second swipe.
//   atOnce     one trick: acts at every first chance, never waits or reads: taps heads and bubbles the moment they show, otherwise hard
//              swipes lane after lane the moment the last one ends (breath or not).
//   alwaysWait never touches the screen.
//   greedy     strong, but takes the hard swipe whenever those breath thresholds are met (taps and pops as strong does).
//   safe       strong, but never swipes hard.
//   random     a random option (tap, swipe or rest) at every decision; completes the swipe it chose.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-foam';
  const S = window.__studio;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HARD = 8.5, GENTLE = 2.6;                 // pixels a frame: a hard swipe is about 510 px/s, a gentle one about 156 px/s
  const LANE_N = 6;

  // ---------- what a player sees ----------
  function view() {
    const o = S.api.observe();
    return { time: o.time, step: o.step, breath: o.breath, lock: o.lock, heads: o.heads, clues: o.clues, bubbles: o.bubbles,
      foam: o.foam, cell: o.cell, pool: o.pool, rescued: o.rescued, lost: o.lost, jet: o.jet, touching: o.touching };
  }
  const laneY = (V, k) => V.pool.y0 + 40 + k * 70;
  const thickAt = (V, x, y) => { const r = V.foam[clamp(Math.floor((y - V.pool.y0) / V.cell), 0, V.foam.length - 1)]; return r[clamp(Math.floor((x - V.pool.x0) / V.cell), 0, r.length - 1)]; };
  const laneAvg = (V, k) => { const r = V.foam[clamp(Math.floor((laneY(V, k) - V.pool.y0) / V.cell), 0, V.foam.length - 1)]; return r.reduce((a, c) => a + c, 0) / r.length; };
  const near = (a, b, d) => Math.hypot(a.x - b.x, a.y - b.y) < d;

  // ---------- strokes as one point a frame ----------
  function pathOf(pts, sp) {
    const out = [];
    for (let a = 0; a + 1 < pts.length; a++) { const [ax, ay] = pts[a], [bx, by] = pts[a + 1], d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(d / sp)); for (let u = 0; u < n; u++) out.push([ax + (bx - ax) * u / n, ay + (by - ay) * u / n]); }
    const l = pts[pts.length - 1]; out.push([l[0], l[1]]);
    return out;
  }
  function lanePath(V, k, hard, dir) {
    const y = laneY(V, k) + (hard ? 0 : (dir > 0 ? -10 : 10)), a = V.pool.x0 + 14, b = V.pool.x1 - 14;
    return pathOf(dir > 0 ? [[a, y], [b, y]] : [[b, y], [a, y]], hard ? HARD : GENTLE);
  }
  function cluePath(V, cl, hard) {
    const y = clamp(cl.y, V.pool.y0 + 14, V.pool.y1 - 14), x0 = clamp(cl.x - 46, V.pool.x0 + 6, V.pool.x1 - 6), x1 = clamp(cl.x + 46, V.pool.x0 + 6, V.pool.x1 - 6);
    return hard ? pathOf([[x0, y - 14], [x1, y - 14], [x1, y + 14], [x0, y + 14]], HARD) : pathOf([[x0, y], [x1, y]], GENTLE);
  }
  
  // the options of a decision
  function tapOptions(V) {
    const o = [];
    V.heads.forEach((h, i) => o.push({ label: 'haul:' + (h.tip ? 'tip' : 'head'), value: 100 + (V.clues.some((c) => near(c, h, 30)) ? 50 : 0) - i * 0.01, tap: { x: h.x, y: h.y } }));
    V.bubbles.forEach((b) => o.push({ label: 'pop:bubble', value: V.clues.some((c) => near(c, b, b.r + 14)) ? 60 : (thickAt(V, b.x, b.y) < 0.3 ? 25 : 15), tap: { x: b.x, y: b.y } }));
    return o;
  }
  function sweepOptions(V, m, bot) {
    const o = [], all = bot === 'random', cyc = (m.cyc || 0) % LANE_N;
    const canHard = (path, need) => all ? !V.lock : (!V.lock && V.breath >= need);
    if (V.clues.length && bot !== 'calm' || (V.clues.length && all)) {
      const cl = V.clues[0], thick = thickAt(V, cl.x, cl.y);
      const hp = cluePath(V, cl, true), gp = cluePath(V, cl, false);
      if (canHard(hp, 20)) o.push({ label: 'hard-sweep:clue', value: 80 + (thick > 0.6 ? 10 : 0), risky: true, path: hp });
      o.push({ label: 'gentle-sweep:clue', value: thick < 0.6 ? 75 : 40, risky: false, path: gp });
    }
    const baseOf = (k) => laneAvg(V, k) * 3 + Math.min(V.time - ((m.swept || {})[k] ?? -20), 30) * 0.12;
    let bestK = 0; for (let k = 1; k < LANE_N; k++) if (baseOf(k) > baseOf(bestK)) bestK = k;      // the thickest lane not swept lately
    for (let k = 0; k < LANE_N; k++) {
      const a = laneAvg(V, k), age = V.time - ((m.swept || {})[k] ?? -20), base = a * 3 + Math.min(age, 30) * 0.12;
      const dir = (m.dir || 1);
      const hp = lanePath(V, k, true, dir), gp = lanePath(V, k, false, dir);
      if (canHard(hp, 60)) o.push({ label: 'hard-sweep:lane' + k, value: base + 4, risky: true, path: hp, lane: k, calm: 0 });
      o.push({ label: 'gentle-sweep:lane' + k, value: base * (k !== bestK || a > 0.65 ? 0.1 : 0.95), risky: false, path: gp, lane: k, calm: k === cyc ? 50 : 0 });
    }
    o.push({ label: 'wait:rest', value: 1.0 + (V.breath < 30 ? 3 : 0), calm: 0, wait: 30 });
    return o;
  }

  // ---------- the input, a frame at a time ----------
  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (bot === 'alwaysWait') return { down: false };
    if (V.time < (m.lastTime ?? -1)) { m.path = null; m.waitF = 0; m.rel = 0; m.swept = {}; m.k = 0; m.cyc = 0; m.dir = 1; m.f = 0; m.tapNext = 0; }
    m.lastTime = V.time;
    if (m.tapNext) { m.tapNext = 0; return { down: false }; }        // the finger comes up: that is the tap
    if (m.rel) { m.rel = 0; return { down: false }; }                // lift the finger between two swipes
    if (m.waitF > 0) { m.waitF -= 1; return { down: false }; }

    // fixed-beat tricks that read nothing
    if (bot === 'sameRhythm') {
      m.f = (m.f || 0) + 1;
      if (!m.path) {
        m.k = (m.k || 0) + 1;
        if (m.k % 2 === 0) { ctx.rec.move('tap-mid:pool'); m.tapNext = 1; return { down: true, x: 180, y: 340 }; }
        const lane = (m.k >> 1) % LANE_N; m.dir = -(m.dir || 1);
        ctx.rec.move('gentle-sweep:lane' + lane);
        m.path = lanePath(V, lane, false, m.dir); m.i = 0;
      }
    }

    // taps (every bot but alwaysWait and sameRhythm looks at the heads and bubbles; random takes them as options like the rest)
    const interrupt = bot !== 'sameRhythm' && bot !== 'random';
    if (interrupt || !m.path) {
      if (bot !== 'sameRhythm' && bot !== 'random') {
        let taps = tapOptions(V);
        if (bot === 'sameSide') taps = taps.filter((t) => t.label.startsWith('haul'));
        if (taps.length) {
          m.path = null; m.rel = 0;
          let pick;
          if (bot === 'sameSide' || bot === 'atOnce') { pick = taps[0]; ctx.rec.move(pick.label); }
          else pick = GC.decide(ctx, taps);
          m.tapNext = 1;
          return { down: true, x: pick.tap.x, y: pick.tap.y };
        }
      }
    }

    // a swipe in progress
    if (m.path) {
      const pt = m.path[m.i++];
      if (m.i >= m.path.length) { m.path = null; m.rel = 1; }
      return { down: true, x: pt[0], y: pt[1] };
    }

    // choose the next thing to do
    let pick = null;
    if (bot === 'sameSide') {
      const p = lanePath(V, 2, true, 1); ctx.rec.move('hard-sweep:lane2'); pick = { path: p, lane: 2 };
    } else if (bot === 'atOnce') {
      m.k = ((m.k || 0) + 1) % LANE_N; const p = lanePath(V, m.k, true, (m.dir = -(m.dir || 1))); ctx.rec.move('hard-sweep:lane' + m.k); pick = { path: p, lane: m.k };
    } else if (bot === 'random') {
      pick = GC.decide(ctx, tapOptions(V).concat(sweepOptions(V, m, bot)));
    } else if (bot !== 'sameRhythm') {
      pick = GC.decide(ctx, sweepOptions(V, m, bot));
    }
    if (!pick) return { down: false };
    if (pick.tap) { m.tapNext = 1; return { down: true, x: pick.tap.x, y: pick.tap.y }; }
    if (pick.wait) { m.waitF = pick.wait; return { down: false }; }
    if (pick.lane !== undefined) { (m.swept = m.swept || {})[pick.lane] = V.time; m.dir = -(m.dir || 1); m.cyc = (m.cyc || 0) + (bot === 'calm' ? 1 : 0); }
    m.path = pick.path; m.i = 0;
    const pt = m.path[m.i++]; if (m.i >= m.path.length) { m.path = null; m.rel = 1; }
    return { down: true, x: pt[0], y: pt[1] };
  }

  window.GC_ADAPTER = {
    name: 'toy-foam', maxFrames: 60 * 150,
    reset(seed) { S.api.reset(seed); S.setInput({ down: false }); S.step(1); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { rescued: s.rescued, lost: s.lost, time: Math.round(s.time) }; },
  };
})();
