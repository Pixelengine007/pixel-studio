// Gameplay-check adapter: HEARSAY (chapter one, games/hearsay). Written for version 20 (commit b657fe6), the build Thomas
// called "Now it's to easy" (10 Dec 2026, 23:01); it also fits later versions with the same rules.
// A round is one week (seven nights). The escalation steps are the nights: each dawn adds quarrels, each day is shorter.
// step() = dawns survived (0 on day 1, 7 on a won week). The score is the game's own: status().score.
// Bots read the village as a player sees it: who lives where, who is outside, the feuds (shown as ticks and crosses once
// someone is chosen), which pairs slept together before (the candle), which house is nearest the forest. Never the quarrels to come.
// Decisions: every send (a villager to a house) is one decision between the ten houses. Planning bots plan again before every send.
// Move kinds (by what the house holds when the villager is sent): rejoin (someone they slept beside before), join (someone new),
// foe (someone they feud with), wait (an empty house), full (two inside).
// Risk: this game has no risky option with a reward (the knock is a danger with nothing to win), so no decision is marked risky.
(function () {
  'use strict';
  const GAME_FOLDER = 'hearsay';
  const S = window.__studio;
  const sc = () => S.game.scene.scenes[0];
  const key = (a, b) => (a < b ? a + ':' + b : b + ':' + a);

  // what a player can see
  function view() {
    const s = sc();
    return {
      phase: s.phase, night: s.night, left: s.left, sel: s.sel, state: s.state,
      v: s.v.map((p) => ({ id: p.id, letter: p.letter, alive: p.alive, house: p.house, state: p.state, x: p.x, y: p.y, target: p.target })),
      houses: s.houses.map((h) => ({ id: h.id, x: h.x, y: h.y, row: h.row, occ: h.occ.map((q) => q.id) })),
      feuds: Object.assign({}, s.feuds), slept: Object.assign({}, s.slept),
    };
  }
  const feud = (V, a, b) => !!V.feuds[key(a, b)];
  const old = (V, a, b) => (V.slept[key(a, b)] || 0) > 0;
  const rank = (h) => h.row * 1000 + Math.abs(h.x - 180) + (h.x > 180 ? 1 : 0);
  function kindOf(V, pid, hid) {
    const occ = V.houses[hid].occ.filter((q) => q !== pid);
    if (occ.length >= 2) return 'full';
    if (!occ.length) return 'wait';
    if (feud(V, pid, occ[0])) return 'foe';
    return old(V, pid, occ[0]) ? 'rejoin' : 'join';
  }
  const lonely = (V) => V.v.filter((p) => p.alive && (p.state !== 'home' || V.houses[p.house].occ.length < 2));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- the day's plans: lists of [villager, house] ----------
  // strong: the game's own planner (its intended test player): a largest matching that avoids feuds, old pairs kept together,
  // and an old pair placed in the house the knock will come to. It reads only what is on screen.
  const planStrong = () => sc().plan();
  // calm: the simplest plan a calm player tries: everyone alone, in turn, to the nearest house with one person in it who is no foe
  function planCalm(V) {
    const out = [], filled = new Set();
    lonely(V).forEach((p) => {
      if (filled.has(p.id)) return;
      let best = null;
      V.houses.forEach((h) => {
        const occ = h.occ.filter((q) => q !== p.id);
        if (occ.length !== 1 || filled.has(occ[0]) || feud(V, p.id, occ[0])) return;
        if (V.houses[h.id].occ.includes(p.id)) return;
        if (!best || dist(p, h) < dist(p, best)) best = h;
      });
      if (best) { out.push([p.id, best.id]); filled.add(p.id); filled.add(best.occ.find((q) => q !== p.id)); }
    });
    return out;
  }
  // atOnce: the moment the day starts, everyone alone to the nearest house with room, foes or not
  function planAtOnce(V) {
    const room = V.houses.map((h) => h.occ.length);
    return lonely(V).map((p) => {
      let best = null;
      V.houses.forEach((h) => { if (room[h.id] < 2 && p.house !== h.id && (!best || dist(p, h) < dist(p, best))) best = h; });
      if (best) { room[best.id] += 1; return [p.id, best.id]; }
      return null;
    }).filter(Boolean);
  }
  // sameSide: everyone alone goes to the same house, the top left one
  const planSameSide = (V) => lonely(V).map((p) => [p.id, 0]);

  // ---------- carrying out a plan with taps, like a person: choose the villager, then tap the house ----------
  const PACE = { strong: 18, noisy: 18, greedy: 18, safe: 18, calm: 36, random: 30, atOnce: 6, sameSide: 18 };
  const READ = { strong: 60, noisy: 60, greedy: 60, safe: 60, calm: 120, random: 30, atOnce: 1, sameSide: 30 };
  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot;
    if (V.state !== 'playing') return { down: false };
    if (bot === 'alwaysWait') return { down: false };
    if (V.phase === 'morning') {                       // skip the morning's hearsay with a tap, as players do (the calm player reads it)
      m.day = -1;
      if (bot === 'calm') return { down: false };
      m.mt = (m.mt || 0) + 1; return { down: m.mt % 2 === 0, x: 180, y: 20 };
    }
    if (V.phase !== 'day') { m.day = -1; return { down: false }; }
    if (bot === 'sameRhythm') {                        // one trick: a tap every 45 frames, villagers and houses in turn, whatever happens
      m.f = (m.f || 0) + 1;
      if (m.f % 45 !== 0) return { down: false };
      m.k = (m.k || 0) + 1;
      if (m.k % 2 === 1) { const alive = V.v.filter((p) => p.alive); const p = alive[(m.k >> 1) % alive.length]; m.p = p.id; return { down: true, x: p.x, y: p.y }; }
      const h = V.houses[(m.k >> 1) % 10];
      if (V.sel !== null) ctx.rec.move(kindOf(V, V.sel, h.id) + ':' + V.v[V.sel].letter + '->' + h.id);
      return { down: true, x: h.x, y: h.y };
    }
    if (m.day !== V.night) { m.day = V.night; m.cool = READ[bot] || 30; m.cur = null; m.plan = null; m.i = 0; }
    if (m.cool > 0) { m.cool -= 1; return { down: false }; }
    const done = (pid, hid) => { const p = V.v[pid]; return !p.alive || p.target === hid || (p.house === hid && p.state === 'home'); };
    // the next decision. Planning bots look again before every move (a slip can be put right, as a person would);
    // atOnce makes its list once, at the start of the day, and runs through it.
    if (!m.cur) {
      let cmd = null;
      if (bot === 'atOnce' || bot === 'random') {
        if (!m.plan) m.plan = bot === 'atOnce' ? planAtOnce(V) : Array.from({ length: 6 }, () => { const alive = V.v.filter((p) => p.alive); return [alive[Math.floor(ctx.rng() * alive.length)].id, -1]; });
        while (m.i < m.plan.length && m.plan[m.i][1] >= 0 && done(m.plan[m.i][0], m.plan[m.i][1])) m.i += 1;
        cmd = m.plan[m.i] || null; if (cmd) m.i += 1;
      } else {
        const plan = bot === 'calm' ? planCalm(V) : bot === 'sameSide' ? planSameSide(V) : planStrong();
        cmd = plan.find(([pid, hid]) => !done(pid, hid)) || null;
      }
      if (!cmd) { m.cool = 30; return { down: false }; }      // nothing to do now: look again in half a second
      const p = V.v[cmd[0]];
      if (!p.alive) { m.cool = 10; return { down: false }; }
      let hid = cmd[1];
      if (['strong', 'noisy', 'greedy', 'safe', 'random'].includes(bot)) {
        const opts = V.houses.filter((h) => !(p.house === h.id && p.state === 'home')).map((h) => ({ label: kindOf(V, p.id, h.id) + ':' + p.letter + '->' + h.id, value: h.id === cmd[1] ? 1 : ctx.rng() * 0.5, hid: h.id }));
        hid = GC.decide(ctx, opts).hid;
      } else ctx.rec.move(kindOf(V, p.id, hid) + ':' + p.letter + '->' + hid);
      m.cur = [p.id, hid];
    }
    const p = V.v[m.cur[0]], h = V.houses[m.cur[1]];
    if (!p.alive || p.target === h.id || (p.house === h.id && p.state === 'home')) { m.cur = null; return { down: false }; }
    m.cool = PACE[bot] || 18;
    if (V.sel !== p.id) return { down: true, x: p.x, y: p.y };       // choose them first
    m.cur = null;
    return { down: true, x: h.x, y: h.y };
  }

  window.GC_ADAPTER = {
    name: 'hearsay', maxFrames: 60 * 300,
    reset(seed) {
      S.api.reset(seed);
      let i = 0; while ((sc().state !== 'playing' || sc().t > 0.05) && i++ < 30) S.step(1);
    },
    view, input,
    status() { const s = sc(); return { over: s.state !== 'playing', won: s.state === 'won' }; },
    score() { return S.api.status().score; },
    step() { const s = sc(); if (s.state === 'lost' || s.phase === 'night') return Math.max(0, s.night - 1); return s.night; },
    extra() { const s = sc(); return { alive: s.alive().length, night: s.night }; },
  };
})();
