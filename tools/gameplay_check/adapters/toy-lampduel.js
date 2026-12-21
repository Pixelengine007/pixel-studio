// Gameplay-check adapter: LAMP DUEL (toy, games/toy-lampduel). The definitions below were written before the first full run.
// ROUND: one duel, up to 90 s: won by knocking the foe out, or being ahead at the bell with 35+ damage dealt; anything else is a loss.
// ESCALATION STEPS: the game's own four stages (status().step, at 0, 7, 15 and 23 s): still lamp, swinging lamp, two lamps, a moth.
//   step() = that stage, which is also the stage a lost round belongs to.
// SCORE: the game's own status().score (damage dealt + half the health left + 50 for a win; it is 0 until the duel is over).
// RISKY OPTION: the stance. "giant" (near the lamp) is risky: its blows do up to more than twice the damage and reach further, but the
//   body is a far bigger, slower target with a long wind-up. "small" (far from the lamp) is safe: quick and hard to hit, weak blows.
//   "mid" (half-way) is a third, not risky option. Game VERSION 2 punishes the half stance, so the strong bot takes the stance that
//   answers the foe's size (small against a giant, giant against a small one) and values mid lowest. The calm bot (half size) is
//   unchanged.
// MOVE KINDS: giant, mid, small (which stance to take); strike (let go), hold (keep the finger down with the foe in reach);
//   dodge (move out of or under a blow seen coming), stay (stand and take it, or trade). Detail: what the foe was doing.
// WHAT BOTS READ: the game's own observation of what is drawn: the two shadows from each lamp (place, size, pose), the health bars,
//   the breath lines, the striking side and reach of a blow (the marks on the skirting), the lamps, the clock and the stage. Never the
//   foe's temperament, its timers or the random state. The foe is seen 0.18 s late (a person's reaction; the game's own test player
//   does the same). Reach, size and timing of a stance are the game's rules, which a player learns by playing.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-lampduel';
  const S = window.__studio;
  const FX0 = 14, FX1 = 346, SY0 = 482, SY1 = 596, BREATH = 0.6, LAG = 11, UNDER = 0.55;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const HW = (n) => 11 + 34 * n, REACH = (n) => 36 + 130 * n, WIND = (n) => 0.14 + 0.56 * n, BACK = (r) => r * 0.3;
  const ducks = (an, dn) => an > 0.6 && dn < 0.35;
  const ny = (n) => SY1 - n * (SY1 - SY0);
  const zoneHits = (ax, dir, reach, dx, hw, low) => {
    if (low && Math.abs(dx - ax) < low) return false;
    const a = ax - dir * BACK(reach), b = ax + dir * reach;
    return Math.min(a, b) <= dx + hw && Math.max(a, b) >= dx - hw;
  };

  function view() {
    const o = S.api.observe();
    const fig = (f) => ({ wx: f.wx.slice(), wb: f.wb, n: f.n, st: f.st, calm: f.calm, hp: f.hp, reach: f.reach, dir: f.dir, open: f.open, low: f.low, hw: f.hw, id: f.id });
    return { t: o.t, step: o.step, lamps: o.lampX.slice(), me: fig(o.me), foe: fig(o.foe), over: o.over };
  }

  // where to stand to be out of a blow: past its far end, behind the one who throws it, or (small) in under a high one
  function dodgeTo(ax, dir, reach, hw, mx, low) {
    const lo = FX0 + hw, hi = FX1 - hw, m = reach > 80 ? 40 : 10;
    const a = clamp(ax + dir * (reach + hw + m), lo, hi), b = clamp(ax - dir * (BACK(reach) + hw + m), lo, hi);
    const opts = [a, b].filter((x) => !zoneHits(ax, dir, reach, x, hw, low));
    if (low) opts.push(clamp(ax + (Math.sign(mx - ax) || dir) * low * 0.6, lo, hi));
    return (opts.length ? opts : [a, b]).reduce((p, q) => (Math.abs(q - mx) < Math.abs(p - mx) ? q : p));
  }

  // one kind of decision keeps its own memory, so that a choice holds (and a slip lasts) until that situation changes
  function choose(ctx, type, options) {
    const m = ctx.mem;
    ctx.lastDecision = m.last[type];
    const pick = GC.decide(ctx, options);
    m.last[type] = ctx.lastDecision;
    return pick;
  }

  // ---------- the finger ----------
  // hold at (x, stance); to strike, lift for one frame (only possible if it was down the frame before)
  function finger(m, x, n, strike) {
    x = clamp(x, FX0, FX1);
    if (strike && m.down) { m.down = false; return { down: false, x, y: ny(n) }; }
    m.down = true;
    return { down: true, x, y: ny(n) };
  }

  // ---------- the deciding bots ----------
  function thinker(V, ctx) {
    const m = ctx.mem, me = V.me;
    m.hist.push(V.foe); if (m.hist.length > LAG + 1) m.hist.shift();
    const fo = m.hist[0];
    const mx = me.wx[0], fx = fo.wx[0], dir = Math.sign(fx - mx) || 1;
    const two = V.lamps[1] !== null;
    const busy = fo.st === 'hurt' || fo.st === 'recover';
    const open = fo.st === 'hurt' || (fo.st === 'recover' && fo.open);
    const what = fo.st === 'recover' && fo.open ? 'missed' : fo.st;

    // 1. the stance: the answer to the foe's size (small ducks a giant and hits it harder, a giant catches a small or half one);
    // small when well ahead near the bell. Half size is the wrong size against either. While the foe is between sizes, keep the last reading.
    if (fo.n > 0.62) m.foeBig = true; else if (fo.n < 0.38 || m.foeBig === undefined) m.foeBig = fo.n > 0.5;
    const lateAhead = V.t > 70 && me.hp - fo.hp > 15;
    const wantBig = !m.foeBig && !lateAhead, vs = 'foe-' + (m.foeBig ? 'giant' : 'small');
    const stance = choose(ctx, 'stance', [
      { label: 'giant:' + vs, value: wantBig ? 1 : 0.5, risky: true, n: 1 },
      { label: 'small:' + vs, value: wantBig ? 0.5 : 1, risky: false, n: 0 },
      { label: 'mid:' + vs, value: 0, risky: false, n: 0.5 },
    ]);
    const n = stance.n, big = n > 0.7, mid = n === 0.5;

    // 2. a blow seen coming: get out of it, or stand
    const low = me.n < 0.35 ? fo.low : 0;
    if ((fo.st === 'wind' || fo.st === 'strike') && fo.id !== m.seen) {
      let hit = false;
      for (const a of two ? fo.wx : [fo.wx[0]]) for (const d of two ? me.wx : [me.wx[0]]) if (zoneHits(a, fo.dir, fo.reach, d, me.hw, low)) hit = true;
      if (hit) {
        m.seen = fo.id;
        // standing pays only when my quick small blow lands well before a slow giant's one, and it is one I cannot walk out of
        const trade = me.st === 'idle' && me.calm >= BREATH && me.n < 0.3 && fo.n > 0.75 && zoneHits(mx, dir, REACH(me.n), fx, fo.hw) && Math.abs(fx - mx) < 40;
        const x = dodgeTo(fx, fo.dir, fo.reach, me.hw, mx, low);
        const d = choose(ctx, 'dodge' + fo.id, [
          { label: 'dodge:' + (x < mx ? 'left' : 'right'), value: trade ? 0 : 1, x },
          { label: 'stay:foe-' + (fo.n > 0.55 ? 'giant' : 'small'), value: trade ? 1 : 0, x: null },
        ]);
        if (d.x !== null) { m.dodgeX = d.x; m.dodgeUntil = V.t + 0.55; }
      }
    }
    const dodging = V.t < m.dodgeUntil;

    // 3. where to stand
    const toP = Math.sign(fx - mx) || 1;
    let x;
    if (big) x = fx - toP * REACH(1) * (fo.n < 0.35 ? 0.4 : 0.72);
    else if (mid) x = fx - toP * REACH(me.n) * 0.7;
    else if (open || (busy && fo.n > 0.6) || (me.calm >= BREATH && fo.st !== 'wind')) x = fx - toP * (REACH(0) * 0.75 + (fo.n > 0.5 ? HW(fo.n) * 0.5 : 0));
    else x = clamp(fx - toP * (fo.n > 0.5 ? 150 : REACH(fo.n) + me.hw + 12), FX0 + me.hw, FX1 - me.hw);
    if (dodging) x = m.dodgeX;

    // 4. let go, or keep holding: asked only when free to strike and the foe is within reach
    let strike = false;
    const reach = REACH(me.n);
    let inReach = false;
    for (const a of two ? me.wx : [mx]) for (const d of two ? fo.wx : [fx]) if (zoneHits(a, dir, reach, d, fo.hw)) inReach = true;
    // (not while still changing size: a half shadow's blow glances off)
    if (me.st === 'idle' && inReach && Math.abs(me.n - n) < 0.3 && (mid || me.n < 0.35 || me.n > 0.65)) {
      const rushed = me.calm < BREATH;
      const slips = ducks(me.n, fo.n) && Math.abs(fx - mx) >= reach * UNDER && !busy;      // a high blow that a small shadow goes under
      let good = !slips && (!rushed || (open && WIND(me.n) < 0.35));
      if (good && dodging && !open) good = false;
      // a slow giant's blow at a foe with its hands free is walked out of: better at a busy, winding or large one, or close up
      if (good && me.n > 0.5 && fo.st === 'idle' && fo.n < 0.5 && Math.abs(fx - mx) > reach * 0.5) good = false;
      const s = choose(ctx, 'strike', [
        { label: 'strike:' + what, value: good ? 1 : 0, go: true },
        { label: 'hold:' + what, value: good ? 0 : 1, go: false },
      ]);
      strike = s.go;
    } else m.last.strike = null;
    const inp = finger(m, x, n, strike);
    if (strike && !inp.down) m.last.strike = null;
    return inp;
  }

  // ---------- the simple bots ----------
  function simple(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, me = V.me, fo = V.foe;
    const mx = me.wx[0], fx = fo.wx[0], dir = Math.sign(fx - mx) || 1;
    const let_go = (x, n, label) => { const inp = finger(m, x, n, true); if (!inp.down) ctx.rec.move(label); return inp; };
    if (bot === 'alwaysWait') return { down: false, x: 180, y: SY1 };
    if (bot === 'sameRhythm') {          // the middle of the floor, half size, let go once a second
      if (ctx.frame % 60 === 59) return let_go(180, 0.5, 'strike:rhythm');
      return finger(m, 180, 0.5, false);
    }
    if (bot === 'sameSide') {            // always a giant on the left side; let go whenever the foe is in reach
      const go = me.st === 'idle' && me.n > 0.9 && zoneHits(mx, dir, REACH(me.n), fx, fo.hw);
      return go ? let_go(90, 1, 'strike:left') : finger(m, 90, 1, false);
    }
    if (bot === 'atOnce') {              // walk at the foe and let go the moment the hands are free
      const x = fx - dir * 40;
      return me.st === 'idle' ? let_go(x, 0.5, 'strike:at-once') : finger(m, x, 0.5, false);
    }
    // calm: one rule of thumb: half size, walk up to reach, let go when the breath line is full and the foe is in reach
    const x = fx - dir * REACH(0.5) * 0.7;
    const go = me.st === 'idle' && me.calm >= BREATH && zoneHits(mx, dir, REACH(me.n), fx, fo.hw);
    return go ? let_go(x, 0.5, 'strike:' + fo.st) : finger(m, x, 0.5, false);
  }

  const DECIDERS = ['strong', 'noisy', 'greedy', 'safe', 'random'];

  window.GC_ADAPTER = {
    name: 'toy-lampduel', maxFrames: 60 * 100, decisions: 'poll',
    reset(seed, ctx) {
      // lift the finger and let the game's input forget the last round, so that no release carries over
      S.setInput({ down: false, x: 180, y: SY1 }); S.input.update(); S.input.update();
      S.api.reset(seed);
      Object.assign(ctx.mem, { hist: [], last: {}, down: false, seen: -1, dodgeUntil: -1, dodgeX: 0, foeBig: undefined });
    },
    view,
    input(V, ctx) {
      if (V.over) return { down: false };
      return DECIDERS.includes(ctx.bot) ? thinker(V, ctx) : simple(V, ctx);
    },
    status() { const s = S.api.status(); return { over: s.over, won: s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { time: Math.round(s.time * 10) / 10, hpMe: s.hpMe, hpFoe: s.hpFoe, why: s.why, foe: s.foe }; },
  };
})();
