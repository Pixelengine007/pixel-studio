// Gameplay-check adapter: CHIPPER TANGLE (toy, games/toy-chipper). Written before the first full run; definitions fixed here.
// ROUND: one yard, as a player meets it: from the first tap until the truck leaves (85 s), the fuel runs out, a hedgehog goes
//   in (loss), or the yard is clear after the fourth load (win). maxFrames 60 * 100.
// ESCALATION STEPS: the game's own four loads of brash (WAVES): 0 first pile, 1 THORNY BRASH, 2 SOMETHING IS BURIED,
//   3 DULL BLADE: MOUTH 6. step() = status().step (the load now in the yard); a lost round belongs to the load in the yard at the end.
// SCORE: the game's own status().score (chips, lifts, jam penalty, win bonus).
// RISKY OPTION: feeding a tangle whose bulk number is over the mouth (the badge turns gold/red): it may jam (20% per unit over),
//   which costs seconds, 30 points and a worse tangle, but it saves cutting taps and gets a big multi-stick score at once.
//   Safe options in such a decision: feeding a tangle that fits, cutting a knot, lifting a glove/hedgehog. A decision that has no
//   over-the-mouth tangle on offer carries no risk flag. Tangles holding a glove or hedgehog (the gold ring) are never offered as
//   a feed: a player who reads the ring lifts it first; the adapter does not model feeding one on purpose.
// MOVE KINDS: lift (take out a glove/hedgehog), feed (a tangle that fits), gamble (a tangle over the mouth), cut (unhook a knot).
//   Details: feed:<bulk>, gamble:<bulk>/<mouth>, cut:<bulk of tangle>.
// DECISIONS: every look (every 24 frames for planners) is a decision of its own: the game's state changes (feed ends, a cut
//   falls) between looks, and a slip is put right at the next look. Not 'poll'.
// WHAT BOTS SEE: Studio's observe(): sticks, knots (with taps left), items, tangles with the bulk number on screen, mouth, clock, fuel.
//   Not the random numbers: jam rolls, where later loads will land.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-chipper';
  const S = window.__studio;
  const view = () => S.api.observe();

  function distSeg(px, py, b) {
    const dx = b.x2 - b.x1, dy = b.y2 - b.y1, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((px - b.x1) * dx + (py - b.y1) * dy) / l2)) : 0;
    return Math.hypot(px - (b.x1 + dx * t), py - (b.y1 + dy * t));
  }
  const byIdOf = (V) => { const m = {}; V.branches.forEach((b, i) => { m[b.id] = b; b.i = i; }); return m; };
  // a point on one of the tangle's sticks where no stick above it, knot or item takes the tap
  function aim(V, c, byid) {
    const cand = c.ids.map((id) => byid[id]).sort((p, q) => q.i - p.i);
    for (const b of cand) for (const t of [0.5, 0.35, 0.65, 0.2, 0.8]) {
      const x = b.x1 + (b.x2 - b.x1) * t, y = b.y1 + (b.y2 - b.y1) * t;
      if (V.branches.some((q) => q.i > b.i && q.ok && distSeg(x, y, q) <= q.r + 1)) continue;
      if (V.hooks.some((h) => Math.hypot(x - h.x, y - h.y) < 15)) continue;
      if (V.items.some((it) => Math.hypot(x - it.x, y - it.y) < 19)) continue;
      return { x, y };
    }
    const b = cand[0]; return { x: (b.x1 + b.x2) / 2, y: (b.y1 + b.y2) / 2 };
  }
  // how a knot splits its tangle: the piece sizes on either side, and whether it is a bridge
  function cutInfo(V, c, h, byid) {
    const hs = V.hooks.filter((g) => c.ids.includes(g.a) && c.ids.includes(g.b));
    const seen = new Set([h.a]), q = [h.a];
    while (q.length) { const x = q.pop(); hs.forEach((g) => { if (g === h) return; const y = g.a === x ? g.b : g.b === x ? g.a : null; if (y !== null && !seen.has(y)) { seen.add(y); q.push(y); } }); }
    if (seen.has(h.b)) return { bridge: false };
    const sa = [...seen].reduce((u, id) => u + byid[id].bulk, 0), sb = c.bulk - sa;
    return { bridge: true, sa, sb };
  }
  const liveClumps = (V, byid) => V.clumps.filter((c) => c.ids.every((id) => byid[id] && byid[id].ok));

  // all the options a player has this look
  let GC_BOT = '';
  function options(V) {
    const byid = byIdOf(V), live = liveClumps(V, byid), idle = !V.busy, out = [];
    const over = live.filter((c) => !c.item && c.bulk > V.C);
    const feedable = live.filter((c) => !c.item);
    const hasRisk = idle && over.length > 0;
    // a careful player also reads the fuel bar: each feed costs 6 + half its bulk, so if the tangles left need more fuel than
    // is in the tank, fewer, bigger feeds (gambles) are worth the jam risk. need is what feeding every tangle once would cost.
    const need = feedable.reduce((u, c) => u + 6 + 0.5 * c.bulk, 0) + 6 * over.length;
    const tight = Math.max(0, Math.min(1, (need / Math.max(1, V.fuel) - 0.7) / 0.3));
    const urgency = Math.max(0, Math.min(1, (V.t - 50) / 35));
    V.items.forEach((it) => out.push({ label: 'lift:' + it.kind, value: 500, calm: 500, risky: hasRisk ? false : undefined, act: { x: it.x, y: it.y } }));
    if (idle) {
      feedable.forEach((c) => {
        const a = aim(V, c, byid);
        if (c.bulk <= V.C) {
          const small = c.bulk < 4 && over.length > 0;
          out.push({ label: 'feed:' + c.bulk, value: small ? 60 + c.bulk : 200 + 5 * c.bulk, calm: 100 + c.bulk, risky: hasRisk ? false : undefined, act: a });
        } else {
          const p = Math.min(0.95, 0.2 * (c.bulk - V.C));
          out.push({ label: 'gamble:' + c.bulk + '/' + V.C, value: 60 + 2 * c.bulk - 200 * p + 120 * Math.max(urgency, tight), calm: -10, risky: true, act: a });
        }
      });
    }
    // knots (any tangle): cutting is worth it when it leaves a piece that fits the mouth
    V.hooks.forEach((h) => {
      const c = V.clumps.find((q) => q.ids.includes(h.a)); if (!c) return;
      if (!c.ids.every((id) => byid[id] && byid[id].ok)) return;
      if (c.bulk <= V.C && GC_BOT !== 'random') return;      // a player does not cut a tangle that already fits (or one holding a glove/hedgehog: lift it); only random taps there
      if (c.item && GC_BOT !== 'random') return;
      let v, cv = 10;
      if (c.item) { v = -80; } else if (c.bulk <= V.C) { v = -50; } else {
        const k = cutInfo(V, c, h, byid);
        if (!k.bridge) v = -100 - h.taps * 6;
        else {      // look ahead: fewest feeds left for the two pieces (each feed costs fuel)
          const fit = Math.max(k.sa <= V.C ? k.sa : 0, k.sb <= V.C ? k.sb : 0); v = 200 - 25 * (Math.ceil(k.sa / V.C) + Math.ceil(k.sb / V.C)) + fit * 3 - h.taps * 6; }
      }
      out.push({ label: 'cut:' + c.bulk, value: v, calm: cv, risky: hasRisk ? false : undefined, act: { x: h.x, y: h.y } });
    });
    return out;
  }

  const CADENCE = { strong: 24, noisy: 24, greedy: 24, safe: 24, calm: 45, random: 30, sameSide: 30, atOnce: 6, sameRhythm: 45 };
  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (V.over || bot === 'alwaysWait') return { down: false };
    m.f = (m.f || 0) + 1;
    if (m.f % (CADENCE[bot] || 24) !== 0) return { down: false };
    const tap = (a, kind) => { if (kind) ctx.rec.move(kind); return { down: true, x: a.x, y: a.y }; };
    if (bot === 'sameRhythm') {          // a fixed tour of points over the yard, whatever is there
      m.k = (m.k || 0) + 1; const pts = [[80, 300], [250, 300], [80, 420], [250, 420], [165, 360], [165, 500]];
      const p = pts[m.k % pts.length]; return tap({ x: p[0], y: p[1] }, 'tap:tour');
    }
    const byid = byIdOf(V);
    if (bot === 'sameSide') {            // always the tangle furthest left, fed or not
      if (V.busy) return { down: false };
      const live = liveClumps(V, byid).sort((p, q) => p.cx - q.cx); if (!live.length) return { down: false };
      return tap(aim(V, live[0], byid), 'feed:left');
    }
    if (bot === 'atOnce') {              // the first tangle in the list the moment the chipper is free; never reads numbers, rings or knots
      if (V.busy) return { down: false };
      const live = liveClumps(V, byid); if (!live.length) return { down: false };
      return tap(aim(V, live[0], byid), 'feed:first');
    }
    GC_BOT = bot; const opts = options(V); if (!opts.length) return { down: false };
    const o = GC.decide(ctx, opts);
    return o ? { down: true, x: o.act.x, y: o.act.y } : { down: false };
  }

  window.GC_ADAPTER = {
    name: 'toy-chipper', maxFrames: 60 * 100,
    reset(seed) { S.api.reset(seed); S.step(1); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { reason: s.reason, feeds: s.feeds, jams: s.jams, cuts: s.cuts, fuel: s.fuel, left: s.left, time: Math.round(s.time) }; },
  };
})();
