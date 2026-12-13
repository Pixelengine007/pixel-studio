// Gameplay-check adapter: FIST FIGHT, version 8 (old build in /home/claude/check-builds/fistfight-v8; rules in games/fist-fight/game.js).
// NOTE (setup calibration, 13-14 Dec 2026): the noisy bot is set by gc.js and ideas/check-settings.json, not by the
// line about it below: a wrong move in 1 of 8 decisions, and the wrong move is the next-best option. Also added in setup:
// decisions: 'poll' in GC_ADAPTER, so a decision counts only when the options or the best of them change.
// Written before any run; nothing below was changed to steer a verdict.
//
// ROUND: the ladder a player meets: fight 1, then a harder fight 2 after a win, fight 3 ... until a fight is lost, capped at 12 fights
//   (a round that wins fight 12 is a won round). Reason: the game itself is one fight at a time and gets harder with each win (?level=N);
//   a player's go is "how far up the ladder do I get". Between fights: history.replaceState on ?level=, then the game's reset.
// ESCALATION STEPS: the fights. step() = fight number - 1 (0 on fight 1; the lost fight's number - 1 when lost; 11 on a won ladder).
//   Reason: the game's rules make him quicker, hit harder and open for less time each fight.
// SCORE: the game's own status().score (damage landed + 100 for a win), summed over the fights of the round.
// RISKY OPTION: yes, one. When he winds up his big punch the player can CUT it (punch him now: +3 damage, he is stunned about a second,
//   so a long free string follows) or EVADE it (step back out of reach: he misses, is open ~0.9 s, then you step in). Cutting pays more
//   but if it is a moment too late or the thumb is busy the 24-damage punch lands; evading is safe but costs floor and time.
//   'cut' is marked risky, 'evade' (and guarding) safe. Every other decision has no risk marked.
// MOVE KINDS: guard (hold still), punch, step-in, step-back, cut (a punch thrown into his wind-up), evade (stepping back from the big punch).
// REACTION DELAY (same for every bot that reads the screen): 12 frames = 0.2 s. They see HIS pose 12 frames late; their own pose at once.
//   They tap a punch at most every 14 frames (about four a second, like a person).
// WHAT BOTS MAY SEE (view): both men's poses (guard, punch, open states, wind-up, swing, hurt, down), places on the floor, the health bars.
//   Not seen: his internal timers, the length of an opening or wind-up, his random choices, the fight's level numbers.
// BOTS:
//   strong: reads his pose (delayed) and looks again every 0.3 s: guards against his quick punches, punches when he is visibly open
//     (steps in first if out of reach, no more than a jab-cross-hook, not into a stale opening), cuts or evades the big punch
//     (cuts when it is in reach and quick enough, evades when its health is low), steps in when he is far.
//   noisy: strong, with a wrong move at 1 in 4 decisions.
//   calm: one rule of thumb: keep the guard up; when he looks open, punch; never walk, never dodge.
//   sameSide: always steps back (runs to the edge), never punches or guards.
//   sameRhythm: guard up and a punch every half second whatever he does.
//   atOnce: rushes at once: steps in and punches every chance, never guards.
//   alwaysWait: guard up, never does anything else (waits as long as the game allows).
//   greedy / safe: strong, but always cut / always evade the big punch (the risky decision).
//   random: a random option (guard, punch, step in, step back) every 0.3 s.
(function () {
  'use strict';
  const GAME_FOLDER = 'fist-fight';
  const S = window.__studio;
  const sc = () => S.game.scene.scenes[0];
  const MAXL = 12, DELAY = 12, TAP = 14, REACH = 92, EDGE = 96;
  const st = { lvl: 1, acc: 0, seed: 1 };
  const OPEN = ['recoil', 'miss', 'stun', 'hit'];

  function view() {
    const s = sc();
    return {
      state: s.state, level: st.lvl,
      p: { st: s.p.st, pos: s.p.pos, hp: s.p.hp, block: s.p.block },
      e: { st: s.e.st, pos: s.e.pos, hp: s.e.hp },
    };
  }
  function load(lvl, seed) {
    const u = new URL(location.href); u.searchParams.set('level', String(lvl)); history.replaceState(null, '', u.toString());
    st.lvl = lvl; S.api.reset(seed);
    let i = 0; while ((sc().state !== 'playing' || sc().level !== lvl || sc().t > 0.05) && i++ < 40) S.step(1);
  }

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, f = ctx.frame;
    if (V.state === 'won' && st.lvl < MAXL) { st.acc += S.api.status().score; load(st.lvl + 1, st.seed * 1000 + st.lvl + 1); m.hist = []; m.until = 0; m.n = 0; m.tap = -99; m.dSt = ''; return {}; }
    if (V.state !== 'playing') return {};
    if (!m.hist) { m.hist = []; m.until = 0; m.n = 0; m.tap = -99; m.dSt = ''; m.dSince = 0; m.act = 'guard'; }
    m.hist.push(V.e); if (m.hist.length > DELAY + 1) m.hist.shift();
    const d = m.hist[0], P = V.p;
    if (d.st !== m.dSt) { m.changed = true; m.dSt = d.st; m.dSince = 0; if (OPEN.indexOf(d.st) >= 0 && m.wasOpen !== true || d.st === 'windup') m.n = 0; } else m.dSince += 1;
    m.wasOpen = OPEN.indexOf(d.st) >= 0;

    // ---- one-trick bots ----
    if (bot === 'alwaysWait') return { block: true };
    if (bot === 'sameSide') { if (f % 30 === 0) ctx.rec.move('step-back:always'); return { mx: -1 }; }
    if (bot === 'sameRhythm') { const go = f % 30 === 0; if (go) ctx.rec.move('punch:rhythm'); return { block: true, punch: go }; }
    if (bot === 'atOnce') {
      const gap = V.e.pos - P.pos, go = f % TAP === 0;
      if (gap > REACH - 4) { if (f % 30 === 0) ctx.rec.move('step-in:rush'); return { mx: 1 }; }
      if (go) ctx.rec.move('punch:rush'); return { punch: true };
    }
    // ---- bots that read the screen ----
    if (P.st !== 'guard' && P.st !== 'punch') { m.until = 0; return {}; }      // hurt, down, or recoiling: nothing to do
    const gap = d.pos - P.pos, far = gap > REACH - 4, open = OPEN.indexOf(d.st) >= 0;
    const age = m.dSince + DELAY;
    if (f >= m.until || m.changed) {
      m.changed = false;
      let good, opts;
      const mk = (act, label, value, extra) => Object.assign({ label, act, value, calm: act === (open ? 'punch' : 'guard') ? 1 : 0.1 }, extra || {});
      if (d.st === 'windup' || d.st === 'swing') {
        const canEvade = P.pos > -EDGE + 14 && d.st === 'windup' || (d.st === 'swing' && m.act === 'evade' && P.pos > -EDGE + 3);
        const canCut = d.st === 'windup' && P.st === 'guard' && !far && age <= 22;
        opts = [mk('cut', 'cut:windup', canCut ? 1.0 : 0.05, { risky: true }), mk('evade', 'evade:bigpunch', canEvade ? (P.hp < 35 || !canCut ? 1.1 : 0.8) : 0.05, { risky: false }),
          mk('guard', 'guard:bigpunch', 0.1, { risky: false })];
        m.until = f + 60;
      } else {
        const stale = open && (d.st === 'recoil' || d.st === 'miss') && m.dSince > 10 && m.n === 0;
        good = open ? (far ? 'in' : (m.n < 3 && !stale ? 'punch' : 'guard')) : (d.st === 'punch' ? 'guard' : (gap > REACH + 6 ? 'in' : 'guard'));
        const L = { guard: 'guard:' + d.st, punch: 'punch:' + d.st, in: 'step-in:' + d.st, out: 'step-back:' + d.st };
        opts = ['guard', 'punch', 'in', 'out'].map((a) => mk(a, L[a], a === good ? 1 : 0.2));
        m.until = f + 18;
      }
      const pick = GC.decide(ctx, opts);
      m.act = pick.act;
    }
    const act = m.act;
    if (act === 'guard') return { block: true };
    if (act === 'in') return { mx: 1 };
    if (act === 'out' || act === 'evade') return { mx: -1 };
    // punch / cut
    if (far) return { mx: 1 };
    if (f - m.tap >= TAP) { m.tap = f; m.n += 1; return { punch: true }; }
    return { block: true };
  }

  window.GC_ADAPTER = {
    name: 'fist-fight-v8', maxFrames: 60 * 60 * 14,
    decisions: 'poll',      // the bot looks again every 18 frames at a choice (guard, punch, step) that stays in force: see GC.decide
    reset(seed) { st.seed = seed; st.acc = 0; load(1, seed * 1000 + 1); },
    view, input,
    status() { const s = sc(); if (s.state === 'lost') return { over: true, won: false }; if (s.state === 'won' && st.lvl >= MAXL) return { over: true, won: true }; return { over: false, won: false }; },
    score() { return st.acc + S.api.status().score; },
    step() { return st.lvl - 1; },
    extra() { const s = sc(); return { level: st.lvl, hp: [s.p.hp, s.e.hp] }; },
  };
})();
