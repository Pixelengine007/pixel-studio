// The gameplay check's bot runner (part 1 of "The gameplay check" in claude/2026-12-13-idea-plan.md).
// Injected into a game page opened in bot mode (?mode=bot&seed=N), after the game's adapter (adapters/<name>.js), which
// sets window.GC_ADAPTER. tools/gameplay_check/run.py calls GC.round(bot, seed, opts) once per seeded round.
//
// The adapter knows one game; this file is the same for every game. It holds:
//   - the list of bots and what they are (BOTS below);
//   - decide(): the one rule by which bots choose between a game's options at a decision;
//   - round(): plays one seeded round with one bot and records what the tests need.
// Bots read only what a player can see on the screen: the adapter's view() is that, and nothing else is passed to bots.
(function () {
  'use strict';
  const S = window.__studio;

  // a small seeded random source of our own (the game's own must not be disturbed)
  function rngOf(seed) {
    let a = (seed >>> 0) || 1;
    return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // strong: looks ahead and uses the core decision. noisy: strong, with a wrong move in `noise` of its decisions (1 in 8,
  // set in setup; ideas/check-settings.json): the wrong move is the next-best option, not any option.
  // calm: the simplest plan a calm player would try. sameSide, sameRhythm, atOnce, alwaysWait: one-trick bots.
  // greedy / safe: strong, but always take / always refuse the risky option. random: a random option at every decision.
  const BOTS = ['strong', 'noisy', 'calm', 'sameSide', 'sameRhythm', 'atOnce', 'alwaysWait', 'greedy', 'safe', 'random'];

  // decide(ctx, options): the shared rule for a decision between options.
  //   options: [{ label, value, risky?, calm?, ...anything the adapter needs to carry out the move }]
  //   value: the strong policy's estimate (higher is better); calm: the calm bot's (optional, else value);
  //   risky: true for the risky option(s), false for the safe one(s), absent when the decision has no risk in it.
  // Returns the chosen option (and records it as a move), or null when there are no options.
  //
  // Two rules set in setup (13 Dec 2026, see ideas/calibration.md):
  //   - In an adapter that polls (GC_ADAPTER.decisions === 'poll': it looks again many times a second at a choice that stays in
  //     force, as a fight does), a decision counts only when the situation has changed: other options on offer, or another best
  //     option. Otherwise the noisy bot would get a fresh chance to slip at every look, so its error rate would depend on how
  //     often the adapter looks. While nothing has changed, every bot carries on with what it chose, and nothing new is recorded;
  //     a wrong choice lasts until the situation changes, as a misread does. In every other adapter each call is a decision of
  //     its own (a command such as sending a villager), so a slip can be put right at the next call, as a person would.
  //   - The noisy bot's slip is the next-best option (ties broken at random), not any option: a person who plays like the
  //     strong bot misjudges, but does not pull a giant onto the village on purpose.
  function decide(ctx, options, meta) {
    if (!options || !options.length) return null;
    const r = ctx.rng, val = (o, key) => (o[key] ?? o.value);
    const best = (list, key) => list.reduce((a, b) => (val(b, key) > val(a, key) ? b : a));
    const top = best(options, 'value');
    const sig = options.map((o) => o.label).join('|') + '>' + top.label;
    const prev = ctx.lastDecision;
    if (ctx.poll && prev && prev.sig === sig) {
      const same = options.find((o) => o.label === prev.label);
      if (same) return same;
    }
    let pick, wrong = false;
    switch (ctx.bot) {
      case 'random': pick = options[Math.floor(r() * options.length)]; break;
      case 'calm': pick = best(options, 'calm'); break;
      case 'greedy': case 'safe': {
        const want = ctx.bot === 'greedy', pool = options.filter((o) => o.risky === want);
        pick = best(pool.length ? pool : options, 'value'); break;
      }
      case 'noisy': {
        pick = top;
        if (options.length > 1 && r() < ctx.noise) {
          const others = options.filter((o) => o !== top), hi = Math.max(...others.map((o) => o.value));
          const near = others.filter((o) => o.value === hi);
          pick = near[Math.floor(r() * near.length)]; wrong = true;
        }
        break;
      }
      default: pick = top;
    }
    ctx.lastDecision = { sig, label: pick.label };
    ctx.rec.move(pick.label, pick.risky, Object.assign({ n: options.length, wrong }, meta || {}));
    return pick;
  }

  // one seeded round: the adapter resets the game, then every frame the bot reads the view and gives the input
  function round(bot, seed, opts) {
    const A = window.GC_ADAPTER, o = opts || {};
    const rec = { moves: [], marks: {} };
    const ctx = { bot, seed, rng: rngOf(Math.imul(seed, 2654435761) ^ hash(bot)), rec, mem: {}, noise: o.noise ?? 0.25, frame: 0, poll: A.decisions === 'poll' };
    rec.move = (label, risky, meta) => rec.moves.push(Object.assign({ l: label, s: A.step(), f: ctx.frame, r: risky === undefined ? null : !!risky }, meta || {}));
    A.reset(seed, ctx);
    let maxStep = A.step(), f = 0;
    const cap = o.maxFrames || A.maxFrames;
    const timeline = [];  // one sample a second: every numeric field of status()
    const sample = () => {
      const st = A.status(), row = { f };
      for (const k in st) if (typeof st[k] === 'number' && isFinite(st[k])) row[k] = st[k];
      row.score = A.score();
      timeline.push(row);
    };
    while (f < cap) {
      const st = A.status();
      if (st.over) break;
      if (f % 60 === 0) sample();
      ctx.frame = f;
      const inp = A.input(A.view(), ctx) || { down: false };
      S.setInput(inp); S.step(1); f++;
      const s = A.step(); if (s > maxStep) maxStep = s;
    }
    sample();
    const st = A.status();
    return {
      bot, seed, frames: f, timedOut: !st.over, won: !!st.won, over: !!st.over,
      score: A.score(), reached: maxStep, failedAt: st.over && !st.won ? A.step() : null,
      survived: A.survived ? !!A.survived(st) : !!st.won,
      moves: rec.moves, marks: rec.marks, extra: A.extra ? A.extra() : null, timeline,
    };
  }

  // the first k moves of a round, for "no two of 10 seeded rounds open with the same moves"
  window.GC = { BOTS, decide, round, rngOf, hash };
})();
