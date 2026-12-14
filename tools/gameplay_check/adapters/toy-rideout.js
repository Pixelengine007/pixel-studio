// Gameplay-check adapter: RIDE OUT (toy 1, games/toy-rideout). Written before the first full run; the definitions below are not changed to get a verdict.
// ROUND: one ride, from the start street to the park: a win is arriving (the roundabout done) with 10+ riders, a loss is fewer than 6
//   riders on the way, the sun setting (120 s) or arriving with fewer than 10.
// ESCALATION STEPS: the game's own five stages (status().step): 0 cars, 1 buses (ignore one blocker), 2 a police car picks off
//   stragglers, 3 a rival crew lures riders who dawdle, 4 the roundabout with five exits. step() = that stage, which is also the stage
//   a lost round belongs to.
// SCORE: the game's own status().score (riders x 10 + close-call and time bonus).
// RISKY OPTION: at a junction where a car will come through while the pack crosses, "run" (cross unguarded) is risky: it keeps the rider
//   and the time and can earn CLOSE! (+8), but a hit costs two riders and a stall. The safe options are "block" (a rider leaves the pack)
//   and "hold" (slow down, lose time bonus). At the roundabout, "skip" an exit (do not block it) is the risky one against "block".
// MOVE KINDS: turn (swipe to a new heading), straight (keep the heading at a junction), block (tap an arm), hold (slow down),
//   run (cross a hazard junction unguarded), skip (leave a roundabout exit open), tap (the rhythm bot).
// WHAT BOTS READ: the game's own test-player observation (junction ahead, the cars on its two side roads with their screen positions,
//   type and the time they will reach the crossing, the pack length, the park's cell, the police gap, the rival flag). The cars' time to
//   the crossing is worked out by the game from what is on the screen; a person estimates it by eye. Never the random state or cars to come.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-rideout';
  const S = window.__studio;
  const COLS = 6, ROWS = 16, CRUISE = 54;
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const inGrid = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
  const NAME = ['north', 'east', 'south', 'west'];

  function view() { return S.api.observe(); }

  // wanted heading at a junction: the intended player's rule (a turn toward the park, never a U-turn)
  function wantedHeading(V, j) {
    const dc = V.goal.c - j.c, dr = V.goal.r - j.r, h = V.heading, vert = h === 0 || h === 2;
    let want = h;
    if (vert) { if (dr === 0 && dc !== 0) want = dc > 0 ? 1 : 3; else if (dr !== 0 && ((dr < 0) !== (h === 0))) want = dr < 0 ? 0 : 2; }
    else { if (dc === 0 && dr !== 0) want = dr > 0 ? 2 : 0; else if (dc !== 0 && ((dc > 0) !== (h === 1))) want = dc > 0 ? 1 : 3; }
    if (want === (h + 2) % 4) want = (h + 1) % 4;
    return want;
  }
  const swipeScript = (d) => { const x = 180, y = 400, mv = 54; return [{ down: true, x, y }, { down: true, x: x + DX[d] * mv, y: y + DY[d] * mv }, { down: false, x, y }]; };
  const tapScript = (x, y) => [{ down: true, x, y }, { down: false, x, y }, { down: false, x, y }];
  const onScreen = (x, y) => x > 4 && x < 356 && y > 30 && y < 612;     // a thumb can reach it (not under the bars, not off screen)
  const kindOfHeading = (h, d) => (d === h ? 'straight' : 'turn') + ':' + NAME[d];

  // the hazard at the junction ahead: the nearest car that will be in the crossing while the pack is, on a road we do not turn into
  function hazardOf(V, m) {
    const j = V.junc; if (!j || j.ring) return null;
    const vv = V.speed > 30 ? V.speed : CRUISE, tEnter = Math.max(0, (j.dist - 24) / vv), tClear = tEnter + (V.packLen + 46) / vv;
    let hz = null;
    for (const a of j.arms) for (const c of a.cars) {
      if (m.turnId === j.id && a.d === m.turnWant) continue;
      if (c.stopped || c.eta < 0) continue;
      const need = c.type === 'bus' ? 2 : 1, w0 = c.eta - 0.7, w1 = c.eta + (c.type === 'bus' ? 1.5 : 0.9);
      if (w0 < tClear && w1 > tEnter && j.dist < 340 && (!hz || c.eta < hz.c.eta)) hz = { a, c, need, tEnter };
    }
    if (hz) hz.carFirst = hz.c.eta < hz.tEnter + 0.5;
    return hz;
  }

  // a decision is made once for each situation and then carried out until the situation changes (a slip lasts as a misread does)
  function decideOnce(ctx, sig, options) {
    const m = ctx.mem;
    if (m.sig !== sig) { m.sig = sig; m.choice = GC.decide(ctx, options); }
    return m.choice;
  }

  const PLAN = ['strong', 'noisy', 'calm', 'greedy', 'safe', 'random'];

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, f = ctx.frame;
    if (V.state !== 'playing') return { down: false };
    if (m.script && m.script.length) return m.script.shift();
    const j = V.junc;
    m.lastBlock = m.lastBlock || {}; m.done = m.done || {};

    if (bot === 'alwaysWait') return { down: false };
    if (bot === 'sameRhythm') {                       // a tap in the middle of the screen every two seconds, whatever happens
      if (f % 120 !== 60) return { down: false };
      ctx.rec.move('tap:rhythm'); m.script = tapScript(180, 330); return m.script.shift();
    }
    if (bot === 'sameSide') {                         // always swipe east at every junction; nothing else
      if (j && !j.ring && j.dist < 440 && j.dist > 22 && m.done[j.id] === undefined) {
        m.done[j.id] = 1;
        if (V.heading !== 1) { ctx.rec.move('turn:east'); m.script = swipeScript(1); return m.script.shift(); }
        ctx.rec.move('straight:east');
      }
      return { down: false };
    }
    if (bot === 'atOnce') {                           // acts at the first chance: turn the moment a junction shows, block every road at once
      if (!j) return { down: false };
      if (!j.ring && j.dist < 440 && j.dist > 22 && m.done[j.id] === undefined) {
        m.done[j.id] = 1; m.turnId = j.id; m.turnWant = wantedHeading(V, j);
        if (m.turnWant !== V.heading) { ctx.rec.move(kindOfHeading(V.heading, m.turnWant)); m.script = swipeScript(m.turnWant); return m.script.shift(); }
      }
      if (j.dist < 340 || V.mode === 'ring') for (const a of j.arms) {
        const k = j.id + '/' + a.key + '/' + a.blockers;
        if (m.done[k] !== undefined || a.blockers >= 1 || V.spare < 6 || !onScreen(a.sx, a.sy)) continue;
        m.done[k] = 1; ctx.rec.move('block:' + (j.ring ? 'ring' : 'side')); m.script = tapScript(a.sx, a.sy); return m.script.shift();
      }
      return { down: false };
    }

    // ----- the planning bots: strong, noisy, calm, greedy, safe, random -----
    if (!j) return { down: false };

    // 1. the turn at the junction ahead
    if (!j.ring && j.dist < 440 && j.dist > 22 && m.turnId !== j.id) {
      m.turnId = j.id;
      const h = V.heading, best = wantedHeading(V, j);
      const opts = [];
      for (let d = 0; d < 4; d++) {
        if (d === (h + 2) % 4 || !inGrid(j.c + DX[d], j.r + DY[d])) continue;
        opts.push({ label: kindOfHeading(h, d) + '@' + j.id, value: d === best ? 2 : 1, d });
      }
      const pick = opts.length > 1 ? GC.decide(ctx, opts) : (opts[0] || { d: h });
      m.turnWant = pick.d;
      if (pick.d !== h) { m.script = swipeScript(pick.d); return m.script.shift(); }
    }

    // 2. the roundabout: a rider on every exit
    if (j.ring) {
      if (!(j.dist < 330 || V.mode === 'ring')) return { down: false };
      for (const a of j.arms) {
        const need = a.cars.some((c) => c.type === 'bus') ? 2 : 1;
        if (a.blockers >= need || V.spare <= 7 || !onScreen(a.sx, a.sy)) continue;
        if ((m.lastBlock[a.key] || -999) > f - 30) continue;
        const sig = 'ring/' + a.key + '/' + a.blockers;
        if (m.ringSig !== sig + '|' + a.key) {
          m.ringSig = sig + '|' + a.key;
          m.ringChoice = GC.decide(ctx, [{ label: 'block:ring', value: 2, calm: 2, risky: false }, { label: 'skip:ring', value: 1, calm: 1, risky: true }]);
        }
        if (m.ringChoice && m.ringChoice.label.startsWith('block')) { m.lastBlock[a.key] = f; m.script = tapScript(a.sx, a.sy); return m.script.shift(); }
      }
      return { down: false };
    }

    // 3. cars coming at the junction ahead
    let hz;
    if (bot === 'calm') {                             // a rule of thumb, no look-ahead: a car on a side road soon -> slow down; never block
      const near = j.dist < 340 && j.arms.some((a) => a.cars.some((c) => !c.stopped && c.eta > 0 && c.eta < 3.5));
      if (!near) return { down: false };
      const ch = decideOnce(ctx, 'calm/' + j.id, [{ label: 'hold:slow', value: 1, calm: 2 }, { label: 'run:calm', value: 2, calm: 1, risky: true }]);
      return ch && ch.label.startsWith('hold') ? { down: true, x: 180, y: 300 } : { down: false };
    }
    hz = hazardOf(V, m);
    if (!hz) { m.sig = null; return { down: false }; }
    const { a, c, need, carFirst } = hz;
    const canBlock = a.blockers < need && V.spare > 8 && c.eta - (j.dist + 50) / 240 > 1.0 && onScreen(a.sx, a.sy);
    const canHold = carFirst && !V.rival && c.eta < 3.2;
    const opts = [];
    if (canBlock) opts.push({ label: 'block:' + c.type, value: 3, risky: false });
    if (canHold) opts.push({ label: 'hold:' + c.type, value: 2, risky: false });
    opts.push({ label: 'run:' + c.type, value: carFirst ? 0.5 : 1.5, risky: true });
    if (opts.length === 1) return { down: false };      // nothing to choose: cross and hope
    const ch = decideOnce(ctx, [j.id, a.key, c.type, a.blockers, canBlock, canHold].join('/'), opts);
    if (!ch) return { down: false };
    if (ch.label.startsWith('block') && canBlock && (m.lastBlock[a.key] || -999) <= f - 27) { m.lastBlock[a.key] = f; m.script = tapScript(a.sx, a.sy); return m.script.shift(); }
    if (ch.label.startsWith('hold') && canHold) return { down: true, x: 180, y: 300 };
    return { down: false };
  }

  window.GC_ADAPTER = {
    name: 'toy-rideout', maxFrames: 60 * 125,
    reset(seed) { S.api.reset(seed); S.step(1); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { riders: s.riders, t: Math.round(s.time), note: s.note, crashes: s.stats.crashes, tickets: s.stats.tickets, lured: s.stats.lured, blocks: s.stats.blocks, close: s.stats.close }; },
  };
})();
