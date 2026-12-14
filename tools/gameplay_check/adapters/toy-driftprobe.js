// Gameplay-check adapter: DRIFT PROBE (grey toy, games/toy-driftprobe). Written before the first full run; the definitions below are not changed to get a verdict.
// ROUND: one night in the cold field, from the first frame to the end: 95 s of cold, or earlier when every adult sheep is folded, called or frozen.
//   A win is 7 adult sheep saved (status().saved >= 7); a loss is fewer, whatever the reason (frozen, buried again, out of time).
// ESCALATION STEPS: the game's own four stages (status().step), set by the clock at 0 / 16 / 32 / 46 s: 0 the quiet start, 1 snow falls (breath-holes
//   fill 1.7 times faster), 2 freed sheep wander back into the drifts unless whistled, 3 the stream cracks (it can be crossed only at the stones).
//   step() = that stage, which is also the stage a lost round belongs to.
// SCORE: the game's own status().score (100 + half the warmth left + the freshness bonus per sheep, +160 for twins dug carefully, -30 and no bonus
//   when the bank falls on the lambs, minus the award of a sheep that is buried again).
// RISKY OPTION: where to search next. A yellow breath-hole is the risky choice: a sheep found there is worth up to 60 more (freshness) and is the
//   only way to reach seven (only three sheep lie in the wall drifts), but the hole fills and shuts in 16 s (faster after step 1), the walk may
//   take too long, and it may be a hare under it (a wasted walk and probe). A wall drift is the safe choice: the sheep there last, but only some
//   drifts hold one and a probe may miss. So: probe-hole is risky: true; probe-drift, probe-dimple, probe-closed are risky: false. The choices
//   among digging, whistling and following a 'near' arrow carry no risk and are left unmarked (they are decided first, before the search).
//   (A fast dig of a wide-wool sheep, which may be a twin ewe, is a second kind of risk; it is only a move kind here, not marked, since it saves
//   time without raising the reward.)
// MOVE KINDS: whistle (call a freed sheep to the fold), dig-fast (tap a flag: quick dig), dig-careful (hold the flag: slow dig that saves lambs),
//   follow-near (probe where a 'near' arrow points), probe-hole (a yellow breath-hole), probe-drift (a wall drift), probe-dimple (where a sheep
//   was buried again), probe-closed (a hole that has already filled), tap / probe-left (one-trick bots).
// WHAT BOTS READ: only the game's own observe() (the drawn field: the drifts, the visible breath-holes and how fast each breathes, the marks the
//   probes left including the arrows of near misses and the warmth shown on found sheep, freed sheep, the shepherd). The period of a hole's
//   breathing is what separates a hare (fast) from a sheep (slow), as the game's own test player reads it. How long a hole has left (`life`)
//   is the filling ring drawn on it. Never which drift holds a sheep, the random state, or sheep and holes yet to appear.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-driftprobe';
  const S = window.__studio;
  const PROBE_REACH = 22, SPEED_K = 1;
  const view = () => S.api.observe();
  const cell = (x, y) => 'c' + Math.floor(x / 90) + Math.floor(y / 130);
  const FIELD_PTS = [[80, 150], [250, 200], [100, 420], [280, 460], [180, 240], [60, 540], [200, 380], [300, 140]];

  const dist = (a, b, c, d) => Math.hypot(a - c, b - d);
  const marked = (V, x, y, r) => V.marks.some((m) => dist(m.x, m.y, x, y) < r);
  const T = (V, x, y, reach) => Math.max(0, dist(x, y, V.shep.x, V.shep.y) - reach) / (V.speed * SPEED_K);
  const tap = (x, y) => [{ down: true, x, y }, { down: false, x, y }];
  const hold = (x, y) => { const s = []; for (let i = 0; i < 24; i++) s.push({ down: true, x, y }); s.push({ down: false, x, y }); return s; };
  const driftIdx = (V, d) => V.drifts.indexOf(d);

  // every move a player could make now, as options for GC.decide (script = the thumb's frames)
  function options(V, m) {
    const fixed = [], search = [];
    for (const fr of V.freed) if (fr.state === 'freed') fixed.push({ label: 'whistle:f', value: 100, calm: 100, script: tap(fr.x, fr.y - 4) });
    for (const k of V.marks) {
      if (k.kind !== 'hit' || k.dug || k.dead) continue;
      const sc = dist(k.x, k.y, V.shep.x, V.shep.y) + k.warm * 120, base = 90 - sc / 20, id = cell(k.x, k.y);
      fixed.push({ label: 'dig-fast:' + id, value: base - (k.big ? 0.5 : 0), calm: 90, script: tap(k.x, k.y) });
      fixed.push({ label: 'dig-careful:' + id, value: base - (k.big ? 0 : 0.5), calm: 0, script: hold(k.x, k.y) });
    }
    for (const k of V.marks) {
      if (k.kind !== 'near' || m.followed.has(k.id)) continue;
      const tx = k.x + k.ax, ty = k.y + k.ay;
      if (marked(V, tx, ty, 4)) { m.followed.add(k.id); continue; }
      fixed.push({ label: 'follow-near:' + cell(tx, ty), value: 70, calm: 0, script: tap(tx, ty), follow: k.id });
    }
    for (const h of V.holes) {
      if (marked(V, h.x, h.y, 6)) continue;
      const tt = T(V, h.x, h.y, PROBE_REACH) + 0.5; if (tt + 0.3 > h.life) continue;          // it would shut before the shepherd got there
      const sc = 1 / (tt + 1.5) + 0.6 / h.life, hare = h.period < 1.62;                       // fast breathing reads as a hare
      search.push({ label: 'probe-hole:' + cell(h.x, h.y), value: hare ? 20 + 5 * sc : 60 + 10 * sc, calm: 0, risky: true, script: tap(h.x, h.y), hole: true });
    }
    for (const d of V.dimples) {
      if (marked(V, d.x, d.y, 8)) continue;
      search.push({ label: (d.sunk ? 'probe-dimple:' : 'probe-closed:') + cell(d.x, d.y), value: d.sunk ? 50 : 10 - T(V, d.x, d.y, PROBE_REACH) * 0.1, calm: 0, risky: false, script: tap(d.x, d.y) });
    }
    for (const d of V.drifts) {
      if (marked(V, d.x, d.y, 10)) continue;
      const t = T(V, d.x, d.y, PROBE_REACH);
      search.push({ label: 'probe-drift:d' + driftIdx(V, d), value: 45 - t, calm: 45 - t, risky: false, script: tap(d.x, d.y) });
    }
    return { fixed, search };
  }

  const REACT = { strong: 9, noisy: 9, greedy: 9, safe: 9, random: 9, calm: 30, atOnce: 0, sameSide: 0 };

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, f = ctx.frame;
    if (!m.init) { m.init = true; m.followed = new Set(); m.script = []; m.idle = 0; m.k = 0; }
    if (V.mode !== 'play') return { down: false };
    if (bot === 'alwaysWait') return { down: false };
    if (m.script.length) return m.script.shift();
    if (bot === 'sameRhythm') {
      // one trick: a tap every 70 frames at a fixed round of spots, busy or not, whatever is on screen
      if (f % 70 !== 5) return { down: false };
      const p = FIELD_PTS[m.k++ % FIELD_PTS.length];
      ctx.rec.move('tap:' + cell(p[0], p[1]));
      return { down: true, x: p[0], y: p[1] };
    }
    if (V.shep.busy) { m.idle = 0; return { down: false }; }
    m.idle += 1;
    if (m.idle < (REACT[bot] ?? 9)) return { down: false };

    if (bot === 'sameSide') {
      // one trick: probe the drifts on the left wall, again and again, one after another; never dig, never whistle
      const left = V.drifts.filter((d) => d.x <= 100);
      const d = left[m.k % left.length], off = [[0, 0], [10, 6], [-8, 8], [6, -8], [-10, -4]][Math.floor(m.k / left.length) % 5]; m.k++;
      ctx.rec.move('probe-left:d' + driftIdx(V, d));
      m.idle = 0; m.script = tap(d.x + off[0], d.y + off[1]); return m.script.shift();
    }
    if (bot === 'atOnce') {
      // one trick: at the first chance tap whatever is nearest and on screen (a flag, a freed sheep, a breath-hole, a drift); quick taps only
      let best = null, bd = 1e9;
      const consider = (kind, x, y, tx, ty) => { const d = dist(x, y, V.shep.x, V.shep.y); if (d < bd) { bd = d; best = { kind, x: tx ?? x, y: ty ?? y }; } };
      for (const fr of V.freed) if (fr.state === 'freed') consider('whistle', fr.x, fr.y, fr.x, fr.y - 4);
      for (const k of V.marks) if (k.kind === 'hit' && !k.dug && !k.dead) consider('dig-fast', k.x, k.y);
      for (const h of V.holes) if (!marked(V, h.x, h.y, 6)) consider('probe-hole', h.x, h.y);
      for (const d of V.drifts) if (!marked(V, d.x, d.y, 10)) consider('probe-drift', d.x, d.y);
      if (!best) return { down: false };
      ctx.rec.move(best.kind + ':' + cell(best.x, best.y));
      m.idle = 0; m.script = tap(best.x, best.y); return m.script.shift();
    }

    // the planning bots (strong, noisy, calm, greedy, safe, random)
    const o = options(V, m);
    let list;
    if (bot === 'random') list = o.fixed.concat(o.search);
    else list = o.fixed.length ? o.fixed : o.search;
    if (!list.length) return { down: false };
    if (bot === 'calm' && Math.max(...list.map((q) => q.calm)) <= 0) return { down: false };   // a rule of thumb: drifts, flags, wanderers; nothing else
    const pick = GC.decide(ctx, list);
    if (!pick) return { down: false };
    if (pick.follow !== undefined) m.followed.add(pick.follow);
    m.idle = 0; m.script = pick.script.slice(); return m.script.shift();
  }

  window.GC_ADAPTER = {
    name: 'toy-driftprobe', maxFrames: 60 * 100,
    reset(seed) { S.api.reset(seed); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { saved: s.saved, lambs: s.lambs, t: Math.round(s.time) }; },
  };
})();
