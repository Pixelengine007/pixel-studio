// Gameplay-check adapter: THE NIGHT TRAIN, grey toy 2 (games/toy-train, an old build: one carriage, plain shapes).
// NOTE (setup calibration, 13-14 Dec 2026): the noisy bot is set by gc.js and ideas/check-settings.json, not by the
// line about it below: a wrong move in 1 of 8 decisions, and the wrong move is the next-best option. Nothing else changed.
// DEFINITIONS, fixed before the first run (reason in each line):
// Round: one run as a player meets it: from the first light to the door unlocking (win) or the nerve running out (loss).
//   Reason: the toy is one carriage with one mission; a run ends only by those two things.
// Escalation steps: step = pi, the number of the light+tunnel pair (0 = the first light and the first tunnel, 1 = the second light
//   and tunnel, ...). Reason: the rules say "in the first tunnel one of them gets up, in the second two, and so on" (up to four); a
//   pair is the stretch the player prepares for in the light and survives in the tunnel. A loss in tunnel k belongs to step k-1, so
//   "reaches step 1" means "got through the first tunnel". Rounds that reach maxFrames (200 s) count as timed out.
// Score: the game's own status().score (luggage searched x10 + nerve left /10 + 100 for a win). Reason: the spec.
// Risky option: RUNNING IN THE DARK (full push of the stick, 115 instead of 56 a second, but heard: every passenger who is up
//   within 220 turns to where you are). It is offered at two decisions in a tunnel: the way to the hiding seat (reward: arriving
//   sooner) and, once the key is held, the way to the front door (reward: the win, and no later tunnel, sooner). Everything else
//   (the choice of luggage, of seat, of walking silently) carries no mark. Running in the LIGHT is free (nobody is up to hear it)
//   and is not a decision with risk. Reason: the game's own stated trade (rule 3: running is heard, a light push is silent).
// Move kinds: search (go and search a case), door (go to the front door with the key), hide (silent walk to a seat away from where
//   they will look), slip (silent walk away from one that is coming), dash (the risky run in the dark), dodge (step into a seat
//   bay to let one pass in the aisle), flee (pull away when it has hold of you), plus trick-bot kinds (rhythm, wait).
// What the bots do (they read only view(): the screen as a player sees it; never which passengers are false):
//   strong     searches luggage in the light by value (travel + search time, a tour that stays short), goes for the door as soon
//              as it holds the key; in a tunnel it takes the seat that is farthest from where it was seen (and away from letters it
//              has SEEN change seats, which are certainly false), walking silently round risers it can see; it slips to another
//              seat when one comes near, lets one pass in the aisle by stepping into a bay, pulls away at once when held, and
//              looks again before each decision.
//   noisy      strong, with a wrong option (any other option of the same decision) in 1 of 4 decisions (GC.decide).
//   calm       one rule of thumb: search the nearest luggage; with 3 s or less to the tunnel sit in the nearest window seat and stay
//              there; pull away if held; no look-ahead, never reads who moved.
//   sameSide   one trick: the left side only (left cases, then sits in the left front window seat and never leaves it).
//   sameRhythm one trick: runs up the aisle 2 s, stands 1 s, runs down 2 s, stands 1 s, forever.
//   atOnce     one trick: runs at once to the nearest luggage, then the next, then the door; never hides, never waits.
//   alwaysWait one trick: never touches the screen.
//   greedy     strong, but always takes the risky option (runs in the dark) when a decision offers it.
//   safe       strong, but never runs in the dark.
//   random     a random option at every decision (a new one when the last is done or after 4 s); no reflexes.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-train';
  const S = window.__studio;
  const sc = () => S.game.scene.scenes[0];
  const RES = 2, RUN = 115, TIP = 56, SEARCH = 2.5, UNLOCK = 2.5;
  const AX0 = 164, AX1 = 196, YT = 112, ROW0 = 158, PITCH = 50, NBAY = 8, YB = ROW0 + NBAY * PITCH + 36;
  const SCHED = [[12, 7], [10, 8], [10, 9], [10, 10]], AFTER = [9, 10];     // what the track strip shows ahead: [light, tunnel] seconds
  const dur = (i, dark) => (i < SCHED.length ? SCHED[i] : AFTER)[dark ? 1 : 0];
  const inAisle = (x) => x >= AX0 && x <= AX1;
  const bayOf = (y) => { const i = Math.floor((y - ROW0) / PITCH); return i >= 0 && i < NBAY ? i : -1; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const CENTRE = { down: true, x: 180 * RES, y: 400 * RES };
  const DOOR = { x: 180, y: YT + 14 };

  // ---------- what a player sees ----------
  function view() {
    const s = sc(), P = s.p, dark = s.dark;
    const d = (q) => Math.hypot(q.x - P.x, q.y - P.y);
    const seated = [], up = [];
    s.pass.forEach((q) => {
      if (q.state === 'sit') { if (!dark || d(q) < 44) seated.push({ name: q.name, x: q.x, y: q.y }); }       // in the dark only the small circle round you shows
      else if (d(q) < 130) up.push({ x: q.x, y: q.y, name: d(q) < 44 ? q.name : null });                          // ones that are up: eyes show within 130
    });
    const si = s.cases.indexOf(s.searching);
    return {
      state: s.state, t: s.t, dark, left: Math.ceil(s.left), pi: s.pi, nerve: Math.round(s.nerve), searched: s.searched, key: s.hasKey,
      p: { x: P.x, y: P.y }, held: P.held > 0, unlock: s.unlock,
      cases: s.cases.map((c, k) => ({ k, i: c.i, side: c.side, x: c.x, y: c.y, open: c.open })),
      searchIdx: si, searchProg: si >= 0 ? s.cases[si].prog : 0,
      seats: s.seats.map((q) => ({ i: q.i, side: q.side, win: q.win, x: q.x, y: q.y })),
      seated, up,
    };
  }

  // ---------- geometry: how long a walk is (out of the bay, along the aisle, into the bay) ----------
  function plen(a, b) {
    const aa = inAisle(a.x), ba = inAisle(b.x);
    if (!aa && !ba && Math.abs(a.y - b.y) < 16 && (a.x < 180) === (b.x < 180)) return dist(a, b);
    return (aa ? 0 : Math.abs(a.x - 180)) + Math.abs(a.y - b.y) + (ba ? 0 : Math.abs(b.x - 180));
  }
  // one frame of input toward a goal, the way a thumb would: out of the bay, along the aisle, into the bay
  function goTo(P, g, pace) {
    const inA = inAisle(P.x), gA = inAisle(g.x), same = !inA && !gA && Math.abs(P.y - g.y) < 16 && (P.x < 180) === (g.x < 180);
    if (Math.hypot(g.x - P.x, g.y - P.y) < 2.5) return CENTRE;
    let tx, ty;
    if (same) { tx = g.x; ty = g.y; } else if (!inA) { tx = 180; ty = P.y; } else if (Math.abs(P.y - g.y) > 2.5) { tx = P.x; ty = g.y; } else { tx = g.x; ty = g.y; }
    const dx = tx - P.x, dy = ty - P.y, dd = Math.hypot(dx, dy) || 1;
    return { down: true, x: (180 + dx / dd * 40 * pace) * RES, y: (400 + dy / dd * 40 * pace) * RES };
  }
  const stand = (c) => ({ x: c.side ? c.x - 50 : c.x + 50, y: c.y });         // within reach of the case (66), inside its bay
  const seatId = (h) => 'b' + h.i + (h.side ? 'R' : 'L') + (h.win ? 'w' : 'a');

  // ---------- plans ----------
  // light: which luggage next, or the door
  function lightPlan(V, m, ctx, bot) {
    const P = V.p, opts = [], un = V.cases.filter((c) => !c.open);
    if (V.key) {
      const t = plen(P, DOOR) / RUN;
      opts.push({ label: 'door:front', value: 30 - t - UNLOCK, calm: 100, act: { kind: 'door', g: DOOR, pace: 1 } });
    } else {
      un.forEach((c) => {
        const g = stand(c), t = plen(P, g) / RUN, others = un.filter((o) => o !== c);
        const nxt = others.length ? others.reduce((a, o) => a + plen(g, stand(o)) / RUN, 0) / others.length : 0;     // a short tour
        opts.push({ label: 'search:' + 'b' + c.i + (c.side ? 'R' : 'L'), value: 10 - t - SEARCH * (1 - Math.min(1, (m.partial[c.k] || 0) / SEARCH)) - 0.25 * nxt, calm: -t, act: { kind: 'search', ci: c.k, g, pace: 1 } });
      });
    }
    return opts;
  }
  // risers are drawn to where you were seen; they search a growing circle round it. A seat far from there, away from known-false letters.
  function hideValue(V, m, H, threat) {
    let v = Math.min(dist(threat, H), 320) / 32;
    const tw = plen(V.p, H) / TIP;
    m.fals.forEach((name) => { const f = m.seen[name]; if (f && dist(f, H) < 70) v -= 3; });
    v -= tw * 0.15;
    if (tw > V.left + 1.5) v -= 2;
    // the way there must not run into one that is up and can be seen
    if (V.up.length) {
      const aisleA = { x: 180, y: V.p.y }, aisleB = { x: 180, y: H.y }, lo = Math.min(aisleA.y, aisleB.y) - 20, hi = Math.max(aisleA.y, aisleB.y) + 20;
      if (V.up.some((q) => inAisle(q.x) && q.y > lo && q.y < hi)) v -= 4;
      if (V.up.some((q) => dist(q, H) < 50)) v -= 4;
    }
    return v;
  }
  // dark: where to go (and with a key, the door). tag is the move kind: hide, or slip when one is coming.
  function darkPlan(V, m, ctx, bot, threat, tag) {
    const P = V.p, opts = [], risky = bot === 'greedy' || bot === 'safe' || ctx.dashMarks;
    let best = null;
    V.seats.forEach((H) => {
      if (!(H.y > YT + 14 && H.y < YB - 14)) return;
      const v = hideValue(V, m, H, threat), g = { x: H.x, y: H.y };
      const tw = plen(P, g) / TIP;
      const o = { label: tag + ':' + seatId(H), value: v, calm: H.win ? -tw : -999, risky: false, act: { kind: 'hide', g, pace: 0.45 } };
      opts.push(o); if (!best || v > best.value) best = o;
    });
    // the risky way: the same seat at a run (arrives sooner, heard by everything that is up)
    opts.push({ label: 'dash:' + best.label.split(':')[1], value: best.value - 1.5, calm: -9999, risky: true, act: { kind: 'hide', g: best.act.g, pace: 1 } });
    if (V.key) {
      const len = plen(P, DOOR), rem = Math.max(0, UNLOCK - V.unlock), tw = len / TIP + rem, tr = len / RUN + rem;      // the lock keeps its progress a while
      opts.push({ label: 'door:front', value: 14 - 0.9 * tw, calm: -9999, risky: false, act: { kind: 'door', g: DOOR, pace: 0.45 } });
      opts.push({ label: 'dash:door', value: 14 - 0.9 * tr - 3 + (tw > V.left + 1 && tr < V.left ? 6 : 0), calm: -9999, risky: true, act: { kind: 'door', g: DOOR, pace: 1 } });
    }
    return opts;
  }
  const SMART = ['strong', 'noisy', 'greedy', 'safe'];

  function choose(ctx, opts) {
    const o = GC.decide(ctx, opts);
    return o ? Object.assign({ label: o.label }, o.act) : null;
  }

  // ---------- the bot, one frame ----------
  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (V.state !== 'playing') return { down: false };
    if (!m.init) {
      m.init = true; m.seen = {}; m.fals = new Set(); m.snap = null; m.dark = V.dark; m.act = null; m.partial = {}; m.cool = 0; m.rh = 0;
      if (bot === 'alwaysWait') ctx.rec.move('wait:idle');
      return bot === 'alwaysWait' ? { down: false } : CENTRE;
    }
    if (bot === 'alwaysWait') return { down: false };
    const P = V.p, t = V.t;
    // memory: where every letter was last seen sitting; who moved between one light and the next
    V.seated.forEach((q) => { m.seen[q.name] = { x: q.x, y: q.y }; });
    if (V.searchIdx >= 0) m.partial[V.searchIdx] = Math.max(m.partial[V.searchIdx] || 0, V.searchProg);
    if (V.dark !== m.dark) {
      m.dark = V.dark; m.act = null; m.slipT = -9; m.after = null;
      if (V.dark) { m.snap = JSON.parse(JSON.stringify(m.seen)); m.thr = { x: P.x, y: P.y }; }
      else if (m.snap) Object.keys(m.snap).forEach((n) => { if (m.seen[n] && dist(m.seen[n], m.snap[n]) > 3) m.fals.add(n); });     // sat elsewhere: certainly one of them
    }

    // ---------- one-trick bots ----------
    if (bot === 'sameRhythm') {
      const ph = Math.floor((m.rh++ % 360) / 60);       // 120 frames running up, 60 standing, 120 down, 60 standing
      const k = m.rh % 360, dir = k < 120 ? 'up' : k < 180 ? 'stand' : k < 300 ? 'down' : 'stand';
      if (k % 180 === 1) ctx.rec.move('rhythm:' + dir);
      if (dir === 'stand') return CENTRE;
      return goTo(P, { x: 180, y: dir === 'up' ? YT + 14 : YB - 14 }, 1);
    }
    if (bot === 'sameSide' || bot === 'atOnce') {
      if (!m.wrapped) { m.wrapped = true; const rec0 = ctx.rec.move; ctx.rec.move = (l, r, mt) => { if (m.lastLabel !== l) { m.lastLabel = l; rec0(l, r, mt); } }; }      // one record per change of what it does
      if (V.dark !== undefined && !m.act) {
        if (bot === 'atOnce') {
          if (V.key) { m.act = { kind: 'door', g: DOOR, pace: 1 }; ctx.rec.move('door:front'); }
          else {
            const un = V.cases.filter((c) => !c.open).sort((a, b) => plen(P, stand(a)) - plen(P, stand(b)))[0];
            if (un) { m.act = { kind: 'search', ci: un.k, g: stand(un), pace: 1 }; ctx.rec.move('search:b' + un.i + (un.side ? 'R' : 'L')); }
          }
        } else {
          const left = V.cases.filter((c) => !c.open && c.side === 0).sort((a, b) => plen(P, stand(a)) - plen(P, stand(b)))[0];
          if (V.key) { m.act = { kind: 'door', g: DOOR, pace: 0.45 }; ctx.rec.move('door:front'); }
          else if (left && !(V.left <= 3 && !V.dark) && !V.dark) { m.act = { kind: 'search', ci: left.k, g: stand(left), pace: 0.45 }; ctx.rec.move('search:b' + left.i + 'L'); }
          else { const g = { x: 92, y: ROW0 + 25 }; m.act = { kind: 'hide', g, pace: 0.45 }; ctx.rec.move('hide:b0Lw'); }
        }
      }
      if (m.act && m.act.kind === 'search' && V.cases[m.act.ci].open) m.act = null;
      if (bot === 'sameSide' && m.act && m.act.kind === 'search' && (V.dark || V.left <= 3)) m.act = null;
      if (bot === 'sameSide' && m.act && m.act.kind === 'hide' && !V.dark && V.left > 3 && !V.key) m.act = null;
      return m.act ? goTo(P, m.act.g, m.act.pace) : CENTRE;
    }

    // ---------- bots that choose ----------
    const thinks = SMART.includes(bot) || bot === 'calm';
    // pulled loose: it has hold of you
    if (V.dark && V.held && thinks && !(m.act && m.act.kind === 'flee')) {
      const holder = V.up.slice().sort((a, b) => dist(a, P) - dist(b, P))[0];
      const goUp = holder ? holder.y > P.y : P.y > 350;
      m.thr = holder ? { x: holder.x, y: holder.y } : { x: P.x, y: P.y };
      m.act = { kind: 'flee', g: { x: 180, y: goUp ? YT + 14 : YB - 14 }, pace: 1, until: t + 2.2 };
      ctx.rec.move('flee:' + (goUp ? 'up' : 'down'));
    }
    if (m.act && m.act.until && t >= m.act.until) { m.act = null; m.cool = 0; }
    if (bot === 'random' && m.act && t >= (m.act.t0 || 0) + 4) m.act = null;
    // one that is up blocks the aisle ahead: step into a bay and let it go by
    if (V.dark && SMART.includes(bot) && (!m.act || m.act.kind === 'hide' || m.act.kind === 'door') && inAisle(P.x) && bayOf(P.y) >= 0) {
      const g = m.act ? m.act.g : P, ahead = g.y >= P.y ? 1 : -1;
      const near = V.up.find((q) => inAisle(q.x) && Math.abs(q.y - P.y) < 115 && (q.y - P.y) * ahead > 0 && !(Math.abs(g.y - P.y) < 8));
      if (near) {
        const i = bayOf(P.y), sd = near.x < P.x ? 1 : 0, st = V.seats.find((q) => q.i === i && q.side === sd && q.win) || V.seats.find((q) => q.i === i && q.win);
        m.act = { kind: 'dodge', g: { x: st.x, y: st.y }, pace: 0.45, until: t + 1.6 };
        ctx.rec.move('dodge:b' + i + (st.side ? 'R' : 'L'));
      }
    }
    // standing in a hiding place and one comes near: slip away to another seat, away from it
    if (V.dark && SMART.includes(bot) && m.act && m.act.kind === 'hide' && t - (m.slipT || -9) > 2) {
      const q = V.up.find((u) => dist(u, P) < 70 && dist(u, m.act.g) < 90);
      if (q) { m.slipT = t; m.act = null; m.thr = { x: q.x, y: q.y }; m.slip = true; }
    }
    if (!m.act) {
      let a = null;
      if (V.dark) {
        const tag = m.slip ? 'slip' : 'hide'; m.slip = false;
        const opts = darkPlan(V, m, ctx, bot, m.thr || P, tag);
        a = choose(ctx, opts);
        // standing still where it already is counts as no walk: nothing more to do
      } else {
        if (bot === 'calm' && V.left <= 3 && !V.key) {
          const opts = darkPlan(V, m, ctx, bot, { x: P.x, y: P.y }, 'hide').filter((o) => !o.risky && o.label.indexOf('door') < 0);
          a = choose(ctx, opts);
        } else {
          const opts = lightPlan(V, m, ctx, bot);
          a = opts.length ? choose(ctx, opts) : null;
        }
      }
      if (!a) return CENTRE;
      a.t0 = t; m.act = a;
    }
    const a = m.act;
    if (a.kind === 'search' && V.cases[a.ci].open) { m.act = null; return CENTRE; }
    if (a.kind === 'door' && !V.key && !V.dark) { m.act = null; return CENTRE; }
    return goTo(P, a.g, a.pace);
  }

  window.GC_ADAPTER = {
    name: 'toy-train', maxFrames: 60 * 200,
    reset(seed) {
      const s0 = sc(), oldRand = s0.rand;
      S.setInput({ down: false });
      S.api.reset(seed);
      let i = 0; while ((sc().rand === oldRand || sc().t > 0.05) && i++ < 20) S.step(1);
      S.setInput({ down: false }); S.step(1);
    },
    view, input,
    status() { const s = sc(); return { over: s.state !== 'playing', won: s.state === 'won' }; },
    score() { return S.api.status().score; },
    step() { return sc().pi; },
    extra() { const s = sc(); return { tunnels: s.tunnels, searched: s.searched, nerve: Math.round(s.nerve), grabs: s.grabs, t: +s.t.toFixed(1), key: s.hasKey }; },
  };
})();
