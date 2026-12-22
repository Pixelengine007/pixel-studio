// Gameplay-check adapter: TEA DANCE (grey toy, games/toy-teadance, VERSION 2).
// THE VERSION 2 RULE: in a waltz or tango a pair dances well only with equal gems or six or more between them (a widower's pair always
// counts); any other pair stumbles (no score, points and mood lost, a floor place held 6 s). The conga takes anyone but him.
// ROUND: one dance night, from the first call to the end (80 s on the band's clock): won at the goal score (140), lost when the hall's
// mood reaches 0 or the time runs out. That is one go as a player meets it (a tap after it starts a new night).
// ESCALATION STEPS: the game's own status().step: 0 waltz only, 1 the tango has been called, 2 the conga, 3 the widower has arrived.
// A lost round belongs to the step it ended in. A strong night can be won before step 3.
// SCORE: the game's own, status().score.
// RISKY OPTION (two, both a higher reward that raises the chance of losing):
//   1. pairing two star dancers (both 4+ gems) in a waltz or tango: more points (and the spotlight's mood), but the longest dance,
//      so one of the three floor places stays taken while the others' patience runs down;
//   2. starting a conga line: the biggest single score (+8 and all five skills), but it holds two floor places, and it breaks
//      (mood lost) if its dancers walk out or the caller moves on before it has five.
// In a decision that offers one of these, the other options (other pairs, holding) are the safe ones. Dropping further dancers on a
// line already started is not counted as a new risk.
// MOVE KINDS (what sort of pair goes out, not which dance is being called, so the caller alone cannot change the mix):
//   even (an ordinary pair), lift (2 gems or fewer with 4 or more), star (both 4+), widower (the widower's partner), conga (start a
//   line or add to it), clash (a waltz or tango pair that will stumble), hold (do nothing until the situation changes). Detail: gems, Tall/Short and floor spot of both dancers.
// What bots read: the game's observe() only (the waiting dancers' place, gems, height, patience bar and flower; the line; the caller's
// dance, the 3 s warning of the next one and the time since the call; mood, score, time left; whether there is room on the floor).
// Decisions: 'poll', because "hold" stays in force: the bot looks again and again and a decision counts when the options or the
// best of them change. A pair is one drag (press on one dancer, release on the other).
// Strong bot: the game's own intended test player, rewritten over observe() (it reads nothing hidden): only pairs that dance well,
// and it holds when none is on offer; among them what the pair scores, the walk-outs it prevents, and points per second of floor
// held when the hall is crowded; it starts a conga line only with four or more waiting and early in the call.
// noisy, greedy, safe and random choose from the same options. A pair that would stumble stays on offer, valued below holding: the
// strong bot never takes it, noisy can slip into it (when holding was best), random and calm can pick it.
// Calm bot: whoever has the lowest patience bar, with the next lowest legal partner, at a slower pace.
// One-trick bots: atOnce drags the newest arrival onto the first legal partner as soon as it can; sameSide always takes the
// leftmost, topmost dancer onto the next legal one in that order; sameRhythm drags spot to spot in a fixed cycle once a second,
// whatever happens; alwaysWait never touches.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-teadance';
  const S = window.__studio;
  const obs = () => S.api.observe();
  const st = () => S.api.status();

  // constants a player learns by playing (the strong bot's estimates, as in the game's own test player)
  const PATMAX = 25, STORM_S = 2, STORM_M0 = 7, STORM_M1 = 2.2;
  const SPOTS = [];
  [240, 315, 390, 465, 540].forEach((y) => { SPOTS.push({ x: 46, y }); SPOTS.push({ x: 314, y }); });

  const PACE = { strong: 48, noisy: 48, greedy: 48, safe: 48, random: 48, calm: 72, atOnce: 6, sameSide: 48 };

  function legal(o, a, b) {
    if (a.id === b.id) return false;
    if (o.dance === 'conga') return !a.widower && !b.widower;
    if (o.dance === 'tango' && a.tall === b.tall) return false;
    if ((a.widower && !b.danced) || (b.widower && !a.danced)) return false;
    return true;
  }
  // the rule: equals, or six gems between them; the widower's pairs always count
  const matched = (a, b) => a.widower || b.widower || a.skill === b.skill || a.skill + b.skill >= 6;
  // score and seconds of the dance, as the rules give them for a waltz or tango that goes well
  function pairValue(a, b, dance) {
    const sa = a.skill, sb = b.skill;
    if (a.widower || b.widower) return { score: 22 + (a.widower ? sb : sa), dur: 8 };
    const brill = sa >= 4 && sb >= 4, lift = Math.min(sa, sb) <= 2 && Math.max(sa, sb) >= 4;
    if (dance === 'tango') return { score: Math.round(1.6 * (sa + sb + 4)), dur: 3.6 + 0.3 * (sa + sb) };
    return { score: Math.round(1.6 * (sa + sb + (brill ? 3 : 0) + (lift ? 2 : 0))), dur: 3.2 + 0.45 * (sa + sb) };
  }
  function strongValue(o, a, b) {
    const pv = pairValue(a, b, o.dance);
    let v = pv.score;
    [a, b].forEach((d) => {
      const secs = d.pat * PATMAX, loss = STORM_S + d.skill + 0.4 * (STORM_M0 + STORM_M1 * d.skill);
      if (secs < 7) v += loss; else if (secs < 12) v += loss * 0.4;
    });
    if (a.widower || b.widower) v += 30; else if (o.widower && (a.danced || b.danced)) v -= 8;
    return v / Math.pow(pv.dur, o.waiting.length >= 4 ? 1 : 0.4);
  }
  const calmValue = (a, b) => -Math.min(a.pat, b.pat) * 100 - Math.max(a.pat, b.pat) * 10;

  const who = (d) => d.skill + (d.tall ? 'T' : 'S') + (d.widower ? 'W' : '') + '@' + Math.round(d.x) + ',' + Math.round(d.y);
  function kindOf(o, a, b) {
    if (o.dance === 'conga') return 'conga';
    if (a.widower || b.widower) return 'widower';
    if (!matched(a, b)) return 'clash';
    if (Math.min(a.skill, b.skill) >= 4) return 'star';
    if (Math.min(a.skill, b.skill) <= 2 && Math.max(a.skill, b.skill) >= 4) return 'lift';
    return 'even';
  }
  const label = (o, a, b) => kindOf(o, a, b) + ':' + who(a) + '+' + (o.dance === 'conga' && o.line ? 'line' : who(b));

  // the options on the screen now: [{label, value, calm, risky, a, b}], with "hold" when there is anything to do
  function options(o) {
    const out = [];
    let risk = false;
    if (o.dance === 'conga') {
      const w = o.waiting.filter((d) => !d.widower);
      if (o.line) {
        if (o.line.done || o.line.n >= 5) return [];
        const head = o.line.members[0];
        w.forEach((d) => out.push({ a: d, b: head, label: label(o, d, head), value: 2 - d.pat, calm: 2 - d.pat }));
        if (out.length) out.push({ label: 'hold:line', value: -1, calm: -1000 });
        return out;
      }
      if (!o.freeLine) return [];
      const gate = w.length >= 4 && o.callAge <= 4.5;
      for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
        const [a, b] = w[i].pat <= w[j].pat ? [w[i], w[j]] : [w[j], w[i]];
        const u = 2 - a.pat - b.pat * 0.1;
        out.push({ a, b, label: label(o, a, b), value: gate ? u : u - 10, calm: calmValue(a, b), risky: true });
      }
      if (out.length) out.push({ label: 'hold:', value: gate ? -1 : 0, calm: -1000, risky: false });
      return out;
    }
    if (!o.freeSlot) return [];
    const w = o.waiting;
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
      const a = w[i], b = w[j];
      if (!legal(o, a, b)) continue;
      const star = !a.widower && !b.widower && Math.min(a.skill, b.skill) >= 4;
      if (star) risk = true;
      out.push({ a, b, label: label(o, a, b), value: matched(a, b) ? strongValue(o, a, b) : -1000, calm: calmValue(a, b), risky: star });
    }
    if (!out.length) return [];
    out.push({ label: 'hold:', value: -100, calm: -1000, risky: false });
    if (!risk) out.forEach((p) => { delete p.risky; });
    return out;
  }

  // one drag: press on a, carry, release on b (b is read again at release: a conga line moves)
  function drag(m, a, b) {
    const ay = a.y - 24;
    m.q = [
      () => ({ down: true, x: a.x, y: ay }),
      () => ({ down: true, x: (a.x + b.x) / 2, y: (ay + b.y - 24) / 2 }),
      () => ({ down: true, x: b.x, y: b.y - 24 }),
      (o) => {
        const now = (o.line && o.line.members.find((d) => d.id === b.id)) || b;
        return { down: false, x: now.x, y: now.y - 24 };
      },
    ];
    return m.q.shift()();
  }

  function input(o, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (m.q && m.q.length) return m.q.shift()(o);
    if (bot === 'alwaysWait') return { down: false };
    if (m.cool > 0) { m.cool -= 1; return { down: false }; }
    const idle = (n) => { m.cool = n; return { down: false }; };

    if (bot === 'sameRhythm') {          // spot i onto spot i + 1, i + 3, ... in turn, once a second
      if (ctx.frame === 0 || ctx.frame % 60 !== 0) return { down: false };
      const k = m.k = (m.k || 0) + 1;
      const i = k % 10, j = (i + 1 + 2 * (Math.floor(k / 10) % 5)) % 10;
      const at = (s) => o.waiting.find((d) => Math.round(d.x) === s.x && Math.round(d.y) === s.y);
      const a = at(SPOTS[i]), b = at(SPOTS[j]);
      if (a && b) ctx.rec.move(label(o, a, b));
      return drag(m, a || SPOTS[i], b || SPOTS[j]);
    }

    if (bot === 'atOnce' || bot === 'sameSide') {
      const order = o.waiting.slice().sort(bot === 'atOnce' ? (p, q) => q.id - p.id : (p, q) => p.x - q.x || p.y - q.y);
      let pick = null;
      if (o.dance === 'conga' && o.line) {
        if (!o.line.done && o.line.n < 5) { const a = order.find((d) => !d.widower); if (a) pick = { a, b: o.line.members[0] }; }
      } else if (o.dance === 'conga' ? o.freeLine : o.freeSlot) {
        for (let i = 0; i < order.length && !pick; i++) {
          const b = order.slice(i + 1).find((d) => legal(o, order[i], d));
          if (b) pick = { a: order[i], b };
        }
      }
      if (!pick) return idle(3);
      ctx.rec.move(label(o, pick.a, pick.b));
      m.cool = PACE[bot];
      return drag(m, pick.a, pick.b);
    }

    const list = options(o);
    if (!list.length) return idle(6);
    const c = GC.decide(ctx, list);
    if (!c.a) return idle(12);
    m.cool = PACE[bot];
    return drag(m, c.a, c.b);
  }

  window.GC_ADAPTER = {
    name: 'toy-teadance', maxFrames: 60 * 100, decisions: 'poll',
    reset(seed) {
      S.setInput({ down: false }); S.step(1);      // lift the finger left from the round before
      S.api.reset(seed);
    },
    view: obs, input,
    status() { const s = st(); return { over: s.over, won: s.won, mood: s.mood, time: s.time }; },
    score() { return st().score; },
    step() { return st().step; },
    extra() { const s = st(); return Object.assign({ why: s.why, time: Math.round(s.time) }, s.stats); },
  };
})();
