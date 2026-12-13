// Gameplay-check adapter: ROPE AND GIANTS, grey toy 3 with keys (games/toy-giants, the build later called Tanglefoot).
// NOTE (setup calibration, 13-14 Dec 2026): the noisy bot is set by gc.js and ideas/check-settings.json, not by the
// line about it below: a wrong move in 1 of 8 decisions, and the wrong move is the next-best option. Nothing else changed.
// Written before any run; the definitions below are not changed to get a verdict.
//
// ROUND: one night = one go as a player meets it: fourteen giants come down the field to a village with three lamps; the
//   round ends when all giants are down (won) or the third lamp is out (lost). Reason: that is the game's own unit (the
//   toy says "one night is fourteen giants") and its own start-to-end.
// ESCALATION STEPS: the six waves of the game's NIGHT table, 0..5: [1 giant] [2 giants] [2, the first big one needing two
//   rings] [3 giants in a column at x 205] [3 giants across the field] [3 giants, a big one in the middle]. step() = the
//   wave of the latest giant that has spawned; when the round is lost, the wave of the giant that put out the lamp
//   (the one that got through or fell on the houses). Reason: the rules themselves escalate through these waves.
// SCORE: the game's own status().score (10 x combo^2 for every giant that goes down; a pull that fells k giants at once
//   is 10+40+90+...).
// RISKY OPTION: adding a second (third...) giant to the rope before pulling ("extend"). Reward: one pull then fells
//   several giants and the combo score grows with the square. Risk: while tied to a giant the rope holds you within its
//   leash, the giants keep walking towards the village and after you, so there is less room to dodge, a squash cancels
//   your laps, and the ones left walk on towards the lamps. Pulling at once is the safe option. Marked risky: "extend:*";
//   the safe ones: "pull:*" at the same decision.
// MOVE KINDS (kind:detail): ring (start a ring round a giant; detail = which giant, in order of arrival), ring-big (the
//   same for a big giant, which needs two rings), extend (add another giant to the rope; risky), pull (run away from the
//   giant on the rope, so it falls the other way; detail = the compass direction it will fall), run (one-trick bots only).
// THE BOTS (they read only view(): giants on the screen with their feet, landing circles, rings, the rope, the lamps; never
//   giants that have not come on screen, never the timetable):
//   strong     for every giant it could ring it looks ahead: where the pull would drop it (16 angles of fall, the chain of
//              dominoes along the fall, the houses), how soon each giant reaches the village, how far it is; it rings
//              the best target with the game's own rule (full lap at radius 60, two for a big one), dodges every landing
//              foot (looks 1 s ahead for 16 directions), then chooses the fall direction among 8 and whether to add
//              another giant, and looks again before every decision.
//   noisy      strong, but 1 decision in 4 is a random other option (GC.decide).
//   calm       one rule of thumb: the giant nearest the village first, run to the south of it and pull so it falls north.
//              No look-ahead for combos, never adds a giant; it does dodge feet.
//   sameSide   one trick: always the giant nearest the village, always circle it the same way and always pull so that it
//              falls east. No dodging.
//   sameRhythm one trick: runs a square path, 50 frames each way (east, south, west, north), whatever is on screen.
//   atOnce     one trick: runs to the nearest giant as soon as one appears, rings it and pulls the moment the ring is
//              closed, straight away from where it stands. No dodging, no looking at what the fall hits.
//   alwaysWait one trick: never touches the screen.
//   greedy     strong, but always adds another giant to the rope when it can (any giant near enough to be circled
//              without leaving the leash), until none is left; then pulls.
//   safe       strong, but never adds a giant: every rope is one giant.
//   random     a random option at every decision (target, then fall direction or adding a giant), no dodging.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-giants';
  const S = window.__studio;
  const sc = () => S.game.scene.scenes[0];
  const RES = 2, TAU = Math.PI * 2, SPEED = 178, LEASH = 112, ORBIT = 60;
  const GROUPS = [0, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 5];     // giant n (order of arrival) -> wave
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const wrap = (a) => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
  const NAMES = ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'];       // fall direction k*45 degrees, screen angles (y down)

  // ---------- what a player can see ----------
  function view() {
    const s = sc(), P = s.p;
    return {
      over: s.state !== 'playing', H: s.H, hits: s.hits,
      P: { x: P.x, y: P.y, stun: P.stun },
      chain: s.chain.map((c) => ({ id: c.id, kind: c.kind, rings: c.rings })),
      trees: s.trees.map((t) => ({ x: t.x, y: t.y })),
      giants: s.giants.filter((g) => g.y > -20).map((g) => ({
        id: g.id, n: +g.id.slice(1), x: g.x, y: g.y, hx: g.hx, hy: g.hy, big: g.big, need: g.need, rings: g.rings, lap: g.lap,
        state: g.state, chase: g.chase, st: g.st, landX: g.landX, landY: g.landY, dir: g.dir, ft: g.ft,
      })),
    };
  }

  // ---------- small helpers ----------
  const walkers = (V) => V.giants.filter((g) => g.state === 'walk');
  const period = (g) => (g.chase ? 0.6 : g.big ? 0.9 : 0.74);
  function velocity(m, g) {                           // from where the giant was a half second ago
    const h = m.hist && m.hist[g.id];
    if (h && h.length >= 30) { const o = h[h.length - 30]; return { x: (g.x - o.x) / 0.5, y: (g.y - o.y) / 0.5 }; }
    return { x: g.hx * 32, y: g.hy * 32 };
  }
  function trackHist(V, m) {
    m.hist = m.hist || {};
    V.giants.forEach((g) => { const h = (m.hist[g.id] = m.hist[g.id] || []); h.push({ x: g.x, y: g.y }); if (h.length > 40) h.shift(); });
  }
  function project(m, V, T) {                         // where the standing giants will be in T seconds, as plain objects
    return walkers(V).map((g) => { const v = velocity(m, g); return { id: g.id, big: g.big, need: g.need, x: g.x + v.x * T, y: g.y + clamp(v.y, 0, 80) * T - (v.y < 0 ? 0 : 0), now: g }; });
  }
  function urgency(m, g) {                            // how soon this giant reaches the village (y > H - 96), against what it takes to deal with it
    const v = velocity(m, g), tReach = (544 - g.y) / Math.max(v.y, 8), tNeed = 6 + (g.big ? 3 : 0);
    return 150 * clamp((9 - (tReach - tNeed)) / 9, 0, 1);
  }

  // the fall: who goes down if the rope's last giant falls towards angle f, and what that costs in lamps
  function simulate(chainG, f, all, H) {
    const down = [], dirOf = new Map();
    const last = chainG[chainG.length - 1];
    dirOf.set(last.id, { x: Math.cos(f), y: Math.sin(f) });
    for (let i = chainG.length - 2; i >= 0; i--) {
      const a = chainG[i], b = chainG[i + 1], ex = a.x - b.x, ey = a.y - b.y, el = Math.hypot(ex, ey) || 1;
      dirOf.set(a.id, { x: ex / el, y: ey / el });
    }
    const queue = chainG.slice(), seen = new Set(chainG.map((g) => g.id)); let houses = 0;
    while (queue.length) {
      const g = queue.shift(), d = dirOf.get(g.id); down.push(g);
      if (g.y + d.y * 140 > H - 58) houses += 1;
      all.forEach((o) => {
        if (seen.has(o.id)) return;
        const rx = o.x - g.x, ry = o.y - g.y, along = rx * d.x + ry * d.y, side = Math.abs(rx * d.y - ry * d.x);
        if (along > 10 && along < 150 && side < 36) { seen.add(o.id); dirOf.set(o.id, d); queue.push(o); }
      });
    }
    return { down, houses: Math.min(houses, 1) };
  }
  function feasible(last, f, H) {                     // can you stand opposite the fall, beyond the leash, on the field?
    const L = LEASH + (last.big ? 10 : 0) + 8, px = last.x - Math.cos(f) * L, py = last.y - Math.sin(f) * L;
    return px > 10 && px < 350 && py > 62 && py < H - 72;
  }
  function pullValue(m, V, chainG, f) {               // chainG: projected giants, last = on your end of the rope
    const all = project(m, V, 1.5).filter((o) => !chainG.some((c) => c.id === o.id));
    const r = simulate(chainG, f, all, V.H);
    let pts = 0; r.down.forEach((g, i) => { pts += 10 * (i + 1) * (i + 1) + (g.now ? urgency(m, g.now) : 0); });
    return pts - 200 * r.houses + (feasible(chainG[chainG.length - 1], f, V.H) ? 0 : -300);
  }
  function bestPull(m, V, chainG) {
    let best = -1e9, bf = 0;
    for (let k = 0; k < 8; k++) { const f = k * Math.PI / 4, v = pullValue(m, V, chainG, f); if (v > best) { best = v; bf = f; } }
    return { value: best, f: bf };
  }
  const asProj = (m, V, g, T) => { const v = velocity(m, g); return { id: g.id, big: g.big, need: g.need, x: g.x + v.x * T, y: g.y + clamp(v.y, 0, 80) * T, now: g }; };

  // ---------- movement ----------
  const out = (ux, uy, mag) => (mag < 0.13 ? { down: true, x: 180 * RES, y: 400 * RES } : { down: true, x: (180 + ux * 40 * Math.min(1, mag)) * RES, y: (400 + uy * 40 * Math.min(1, mag)) * RES });
  // choose among 16 directions: follow the wish (a vector), but never end a second of running on a landing foot
  function steer(V, wx, wy, dodge) {
    const P = V.P, wl = Math.hypot(wx, wy);
    if (!dodge) return wl < 1e-6 ? out(0, 0, 0) : out(wx / wl, wy / wl, Math.min(1, wl));
    const land = walkers(V).map((g) => ({ x: g.landX, y: g.landY, r: (g.big ? 31 : 26) + 20, tl: (1 - g.st) * period(g) })).filter((l) => l.tl < 1.2);
    let best = null;
    for (let k = -1; k < 16; k++) {
      const ux = k < 0 ? 0 : Math.cos(k * TAU / 16), uy = k < 0 ? 0 : Math.sin(k * TAU / 16);
      let score = ux * wx + uy * wy;
      land.forEach((l) => {
        const tl = Math.max(l.tl, 0.05), px = P.x + ux * SPEED * tl * 0.9, py = P.y + uy * SPEED * tl * 0.9, d = Math.hypot(px - l.x, py - l.y);
        if (d < l.r) score -= 6 * (1 - d / l.r) + 2;
      });
      if (!best || score > best.score) best = { score, ux, uy };
    }
    return best.ux === 0 && best.uy === 0 ? out(0, 0, 0) : out(best.ux, best.uy, Math.max(0.5, Math.min(1, wl)));
  }
  function orbitWish(P, g, dir, R) {                  // run round g at radius R, `dir` +1 = increasing screen angle
    const a = Math.atan2(P.y - g.y, P.x - g.x), na = a + dir * 0.7, tx = g.x + Math.cos(na) * R, ty = g.y + Math.sin(na) * R;
    return { x: tx - P.x, y: ty - P.y };
  }

  // the radius at which a full lap fits on the field (you cannot run above y 60 or past the side edges)
  const orbitR = (g) => Math.min(g.big ? ORBIT + 8 : ORBIT, g.x - 12, 348 - g.x, g.y - 64, 566 - g.y);
  const ringable = (g) => orbitR(g) >= 38;

  // ---------- decisions ----------
  const lastGiant = (V) => { const gs = V.chain.filter((c) => c.kind === 'giant'); return gs.length ? gs[gs.length - 1] : null; };
  function decideTarget(V, ctx) {
    const m = ctx.mem, P = V.P, bot = ctx.bot;
    const cands = walkers(V).filter((g) => ringable(g) && g.rings < g.need && !V.chain.some((c) => c.id === g.id));
    if (!cands.length && !(['strong','noisy','greedy','safe'].includes(bot) && walkers(V).some((g) => !ringable(g) && g.y < 250))) return null;
    if (bot === 'sameSide' || bot === 'atOnce') {
      const g = bot === 'atOnce' ? cands.reduce((a, b) => (Math.hypot(a.x - P.x, a.y - P.y) < Math.hypot(b.x - P.x, b.y - P.y) ? a : b)) : cands.reduce((a, b) => (a.y > b.y ? a : b));
      ctx.rec.move((g.big ? 'ring-big:g' : 'ring:g') + g.n);
      return { type: 'ring', id: g.id, dir: bot === 'sameSide' ? 1 : (g.x > 180 ? -1 : 1) };
    }
    const options = cands.map((g) => {
      const dist = Math.hypot(g.x - P.x, g.y - P.y), T = dist / 150 + 2.2 * g.need + 1.0;
      const pr = asProj(m, V, g, T), bp = bestPull(m, V, [pr]);
      return { label: (g.big ? 'ring-big:g' : 'ring:g') + g.n, value: bp.value - 0.08 * dist - (g.big ? 12 : 0), calm: g.y, id: g.id, dir: g.x > 180 ? -1 : 1 };
    });
    // waiting: a giant that is not yet circlable (too high on the field) may give a better pull when it is; look at where it will be
    const soon = walkers(V).filter((g) => !ringable(g) && g.y < 250 && !V.chain.some((c) => c.id === g.id));
    let wv = -1e9;
    soon.forEach((g) => {
      const v = velocity(m, g), tIn = Math.max(0, (102 - g.y) / Math.max(v.y, 10)), T = tIn + 3.5;
      const pr = asProj(m, V, g, T); pr.x = clamp(pr.x, 80, 280); pr.y = Math.max(pr.y, 110);
      wv = Math.max(wv, bestPull(m, V, [pr]).value - 0.5 * 60 * tIn / 30 - 12);
    });
    if (ctx.bot === 'strong' || ctx.bot === 'noisy' || ctx.bot === 'greedy' || ctx.bot === 'safe') options.push({ label: 'wait:soon', value: wv, calm: -1e9, wait: true });
    const pick = GC.decide(ctx, options);
    if (pick.wait) {                                   // a wait that goes on is one move, not one every 45 frames
      const mv = ctx.rec.moves, n = mv.length;
      if (n > 1 && mv[n - 2].l.indexOf('wait') === 0) mv.pop();
      return { type: 'wait', until: ctx.frame + 45 };
    }
    return { type: 'ring', id: pick.id, dir: pick.dir };
  }
  function decideAfterRing(V, ctx) {                  // the last giant on the rope is fully ringed: pull, or add another giant
    const m = ctx.mem, bot = ctx.bot, P = V.P;
    const chainG = V.chain.filter((c) => c.kind === 'giant').map((c) => V.giants.find((g) => g.id === c.id)).filter(Boolean);
    if (!chainG.length) return null;
    const last = chainG[chainG.length - 1];
    if (bot === 'sameSide') { ctx.rec.move('pull:E'); return { type: 'pull', f: 0 }; }
    if (bot === 'atOnce') { const f = Math.atan2(last.y - P.y, last.x - P.x); ctx.rec.move('pull:out'); return { type: 'pull', f }; }
    const pj = chainG.map((g) => asProj(m, V, g, 1.5));
    const options = [];
    const curA = Math.atan2(P.y - last.y, P.x - last.x);
    for (let k = 0; k < 8; k++) {
      const f = k * Math.PI / 4, travel = Math.abs(wrap(f + Math.PI - curA));
      options.push({ label: 'pull:' + NAMES[k], value: pullValue(m, V, pj, f) - 8 * travel, calm: (feasible(last, f, V.H) ? 0 : -300) - 10 * Math.abs(wrap(f + Math.PI / 2)), risky: false, f });
    }
    // adding a giant: only one that can be circled without leaving the leash round the giant already on the rope
    walkers(V).filter((g) => g.rings === 0 && !(m.noExt && m.noExt.has(g.id)) && !V.chain.some((c) => c.id === g.id) && orbitR(g) >= 34 && Math.hypot(g.x - last.x, g.y - last.y) <= 70).forEach((g) => {
      const pb = asProj(m, V, g, 1.5), bp = bestPull(m, V, pj.concat([pb]));
      options.push({ label: 'extend:g' + g.n, value: bp.value - 20, calm: -1000, risky: true, add: g.id });
    });
    const pick = GC.decide(ctx, options);
    return pick.add ? { type: 'ring', id: pick.add, dir: pick.add && last.x > 180 ? -1 : 1, extra: true } : { type: 'pull', f: pick.f };
  }

  // ---------- the bot ----------
  const SQUARE = [[1, 0, 'E'], [0, 1, 'S'], [-1, 0, 'W'], [0, -1, 'N']];
  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, P = V.P;
    trackHist(V, m);
    m.fr = (m.fr || 0) + 1;
    if (V.over) return { down: false };
    if (bot === 'alwaysWait') return { down: false };
    if (m.fr === 1) return out(0, 0, 0);               // first touch: the stick is centred here
    if (bot === 'sameRhythm') {
      const k = Math.floor(m.fr / 50) % 4;
      if (m.k !== k) { m.k = k; ctx.rec.move('run:' + SQUARE[k][2]); }
      return out(SQUARE[k][0], SQUARE[k][1], 1);
    }
    const dodge = ['strong', 'noisy', 'greedy', 'safe', 'calm'].includes(bot);
    const gChain = V.chain.filter((c) => c.kind === 'giant');
    const lastC = gChain[gChain.length - 1];
    // is the act we were on still good?
    if (m.act) {
      if (m.act.type === 'wait') { if (ctx.frame >= m.act.until) m.act = null; }
      else if (m.act.type === 'ring') {
        const g = V.giants.find((q) => q.id === m.act.id);
        if (!g || g.state !== 'walk' || g.rings >= g.need) m.act = null;
        else if (m.act.extra && lastC) {                // leaving the leash round the first giant: give the ring up
          const a = V.giants.find((q) => q.id === lastC.id);
          if (!a || a.state !== 'walk' || Math.hypot(a.x - g.x, a.y - g.y) + 34 > LEASH - 4) { m.act = null; m.noExt = (m.noExt || new Set()).add(g.id); }
        }
      } else if (m.act.type === 'pull') {
        const done = !gChain.length || !V.giants.some((q) => q.id === lastC.id && q.state === 'walk');
        if (done) m.act = null;
      }
    }
    if (!m.act) {
      if (!gChain.length) m.act = decideTarget(V, ctx);
      else {
        const g = V.giants.find((q) => q.id === lastC.id);
        if (g && g.state === 'walk' && g.rings < g.need) m.act = { type: 'ring', id: g.id, dir: g.x > 180 ? -1 : 1 };
        else m.act = decideAfterRing(V, ctx);
      }
    }
    const a = m.act;
    if (a && a.type === 'ring' && a.extra) { a.n = (a.n || 0) + 1; if (a.n > 420) { (m.noExt = m.noExt || new Set()).add(a.id); m.act = null; return steer(V, 0, 0, dodge); } }
    if (!a) {                                          // nothing to do: wait in the middle of the field, ready
      return steer(V, (180 - P.x) / 60, (330 - P.y) / 60, dodge);
    }
    if (a.type === 'wait') return steer(V, (180 - P.x) / 60, (330 - P.y) / 60, dodge);
    if (a.type === 'ring') {
      const g = V.giants.find((q) => q.id === a.id);
      let R = clamp(orbitR(g), 34, g.big ? ORBIT + 8 : ORBIT);
      if (a.extra && lastC) { const A = V.giants.find((q) => q.id === lastC.id); if (A) R = clamp(LEASH - 6 - Math.hypot(A.x - g.x, A.y - g.y), 34, ORBIT); }
      const w = orbitWish(P, g, a.dir, R), l = Math.hypot(w.x, w.y) || 1;
      return steer(V, w.x / l, w.y / l, dodge);
    }
    // pull: get to the side opposite the fall, then run straight out
    const last = V.giants.find((q) => q.id === lastC.id);
    const dx = P.x - last.x, dy = P.y - last.y, cur = Math.atan2(dy, dx), want = a.f + Math.PI, diff = wrap(want - cur);
    if (Math.abs(diff) > 0.4) {
      const s = Math.sign(diff), w = orbitWish(P, last, s, clamp(orbitR(last), 34, ORBIT));
      return steer(V, w.x, w.y, dodge);
    }
    return steer(V, Math.cos(want) + Math.sin(want) * -diff * 0.5, Math.sin(want) + Math.cos(want) * diff * 0.5, dodge);
  }

  // ---------- the round's bookkeeping ----------
  let T = { t: -1, hits: 0, snap: [], culprit: null };
  window.GC_ADAPTER = {
    name: 'toy-giants', maxFrames: 60 * 170,
    reset(seed) {
      S.api.reset(seed);
      S.setInput({ down: false });
      S.step(2);
      T = { t: -1, hits: 0, snap: [], culprit: null };
    },
    view, input,
    status() { const s = sc(); return { over: s.state !== 'playing', won: s.state === 'won' }; },
    score() { return S.api.status().score; },
    step() {
      const s = sc();
      if (s.t !== T.t || s.hits !== T.hits) {
        if (s.hits > T.hits) {
          const fall = T.snap.filter((g) => g.state === 'fall'), walk = T.snap.filter((g) => g.state === 'walk');
          const c = (fall.length ? fall : walk).sort((a, b) => b.y - a.y)[0];
          if (c) T.culprit = c.n;
        }
        T.hits = s.hits; T.t = s.t; T.snap = s.giants.map((g) => ({ n: +g.id.slice(1), y: g.y, state: g.state }));
      }
      if (s.state === 'lost' && T.culprit !== null) return GROUPS[T.culprit];
      return GROUPS[Math.max(0, s.next - 1)];
    },
    extra() { const s = sc(); return { down: s.down, hits: s.hits, best: s.bestCombo, t: Math.round(s.t * 10) / 10 }; },
  };
})();
