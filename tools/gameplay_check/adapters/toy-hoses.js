// Gameplay-check adapter: TWO HOSES, grey toy 1 (games/toy-hoses: race your sister to fill a paddling pool; both hoses run off one tap).
// DEFINITIONS, fixed before the first run (reason in each line):
// Round: one race as a player meets it: from the start (both pools empty) to a win (your pool full first, or more water than hers when
//   the 2 minutes run out) or a loss (hers full first, or less water at 2 minutes). Reason: the toy is one race; the game ends it itself.
// Escalation steps: step = the game's own `step` (0..3): 0 plain two hoses; 1 at 18 s dad starts washing the car (a third hose, his);
//   2 at 36 s the dog is loose and drags hose loops about; 3 at 54 s the hoses knot (the dog drags a hose across another, so one foot
//   can stop two). A lost round fails at the step it ended in. Reason: the rules escalate on exactly these timed events and name them.
// Score: the game's own, status().score (litres in your pool + 2 x gush litres + 5 x seconds her hose was stopped - 10 per blast, and
//   +100 + seconds left for a win).
// Risky option: the game has one trade: standing on a hose stops it, but your nozzle is then loose (it fills your pool at 0.4 of the
//   flow), and staying on a hose has a price: if BOTH hoses are stopped at once the splitter's pressure climbs and it blasts (-10, both
//   girls knocked flat, no water for a moment), and after 4 s on one hose it bucks you off and locks you out of it. So the risky
//   option is marked only where that price is really on the table, and the safe option in the same decision is marked false:
//     - at your pool: STANDING ON HER HOSE while she is already standing on yours (both hoses would be stopped) is risky (the reward: your
//       own flow is not lost to her), staying at the pool is safe;
//     - on a hose: KEEPING YOUR FOOT on while the pressure shows (> 0.2) and her hose is stopped is risky (the reward: she stays
//       stopped longer; the price: the blast), going back to your pool is safe. (The 4 s buck is not a decision for the bots: a tap
//       on the hose you stand on keeps you there, and the strong bot and its variants do that every 3 s; see the limits in the report.)
//   In every other decision nothing is marked (no risk in it).
// Move kinds: stay (wait at your pool), stand (go and stand on her hose; detail her / her+dad when that one foot also stops dad's hose),
//   keep (stay on the hose), return (go back to your pool), plus trick-bot kinds: rhythm, wait.
// What the bots do (they read only view(): the water, hoses, pressure and kids as a player sees them; never the sister's plan):
//   strong     weighs, in litres gained minus litres she gains, standing (walk out, a foot on her hose, walk back) against staying,
//              picks the best spot on her hose (also the one that stops dad's hose as well), stays on it (tapping the same hose again every 3 s so the hose does not buck it off)
//              while her hose is stopped, goes back when it is not or when a blast would cost more than it pays; it looks again 6 times a second (poll).
//   noisy      strong with a wrong option in 1 of 8 decisions (gc.js: the next-best option); a wrong choice lasts until the situation changes.
//   calm       one rule of thumb: when your pool is not ahead, stand on the nearest point of her hose for 3 s, then go back and wait.
//   sameSide   one trick: always stands on her hose (the point nearest where it starts), and never goes back to the pool.
//   sameRhythm one trick: taps her loop for 3 s, then your pool for 3 s, forever, whatever happens.
//   atOnce     one trick: acts at every first chance, never waits: the moment it is free it taps her hose, the moment it stands there it
//              taps its pool, the moment it is at the pool it taps her hose again; never reads the pressure or the fill.
//   alwaysWait never touches the screen.
//   greedy     strong, but always takes the risky option (retaliates when she stands on yours; keeps its foot on late).
//   safe       strong, but never takes the risky option.
//   random     a random option at every decision, once a second.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-hoses';
  const S = window.__studio;
  const SUPPLY = 6.5, LOOSE = 0.4, SPEED = 165, REACHB = 9, REFRESH = 3.0;
  const POOL = { x: 86, y: 560 }, HOLD = { x: 86, y: 520 };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ---------- what a player sees ----------
  function view() {
    const o = S.api.observe();
    return {
      t: o.t, step: o.step, over: o.over, fill: o.fill, pressure: o.pressure, blast: o.blast,
      me: o.me, her: o.her, dog: o.dog,
      hoses: o.hoses.map((h) => ({ id: h.id, pts: h.pts, kinked: h.kinked, kinkBy: h.kinkBy, flow: h.flow })),
    };
  }
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy; let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
    return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
  }
  const dHose = (h, c) => { let d = 1e9; for (let i = 0; i + 1 < h.pts.length; i++) d = Math.min(d, segDist(c.x, c.y, h.pts[i].x, h.pts[i].y, h.pts[i + 1].x, h.pts[i + 1].y)); return d; };
  const hoseOf = (V, id) => V.hoses.find((h) => h.id === id);
  const standable = (c) => c.y >= 130 && c.y <= 594 && c.x >= 16 && c.x <= 344 && !(c.x < 165 && c.y > 500);
  const herMult = (V) => (V.her.state === 'hold' ? 1 : LOOSE);

  // the flows that would follow if the hoses in `kinked` (a function of a hose) were stopped
  function flowsIf(V, kinked) {
    const act = V.hoses.filter((h) => !kinked(h)).length, share = SUPPLY / Math.max(1, act), out = {};
    V.hoses.forEach((h) => { out[h.id] = kinked(h) ? 0 : share; });
    return out;
  }
  // my feet: the places on her hose (and dad's) where a stand would stop her hose, with what each is worth (litres gained minus litres she gains)
  function stands(V, m) {
    const me = V.me, mine = hoseOf(V, 0), hers = hoseOf(V, 1), hm = herMult(V);
    if (!mine || !hers) return [];
    const nowMine = mine.flow, nowHers = hers.flow, wk = LOOSE * nowMine - nowHers * hm;
    const out = [];
    V.hoses.forEach((h) => {
      if (h.id === 0 || (m.lock[h.id] || 0) > V.t) return;
      const pts = [];
      for (let i = 0; i < h.pts.length; i++) { pts.push(h.pts[i]); if (i + 1 < h.pts.length) pts.push({ x: (h.pts[i].x + h.pts[i + 1].x) / 2, y: (h.pts[i].y + h.pts[i + 1].y) / 2 }); }
      pts.forEach((c) => {
        if (!standable(c)) return;
        const near = {}; V.hoses.forEach((x) => { near[x.id] = dHose(x, c) <= REACHB; });
        if (!near[1]) return;
        if (m.lock[1] > V.t) return;
        const kinked = (x) => x.kinkBy[1] || near[x.id] || (x.id === 0 && x.kinkBy[1]);
        const fl = flowsIf(V, kinked), tw = dist(me, c) / SPEED;
        const both = kinked(mine) && kinked(hers);
        const val = (tw + 1.0) * wk + 3.3 * (LOOSE * fl[0] - fl[1] * hm) - (both ? 1.5 : 0) - (both && V.pressure > 0.6 ? 3 : 0);
        out.push({ c, val, both, dad: !!near[2], own: !!near[0] });
      });
    });
    return out;
  }
  const bestOf = (list) => list.reduce((a, b) => (b.val > a.val ? b : a), list[0]);

  // ---------- the strong rule (also the base of noisy, greedy, safe and random's options) ----------
  function holdOptions(V, m) {
    const mine = hoseOf(V, 0), hers = hoseOf(V, 1), hm = herMult(V);
    const stayRate = mine.flow - hers.flow * hm, H = 4.3 + 1;
    const list = stands(V, m);
    const opts = [{ label: 'stay:pool', value: stayRate * H, risky: undefined, act: 'stay' }];
    const alone = list.filter((s) => !s.dad && !s.own), withDad = list.filter((s) => s.dad && !s.own);
    if (alone.length) { const b = bestOf(alone); opts.push({ label: 'stand:her', value: b.val, risky: undefined, act: 'stand', c: b.c, both: b.both }); }
    if (withDad.length) { const b = bestOf(withDad); opts.push({ label: 'stand:her+dad', value: b.val, risky: undefined, act: 'stand', c: b.c, both: b.both }); }
    // the risk is on the table when she is already standing on my hose: a stand then stops both hoses
    const herOnMine = mine.kinkBy[1];
    if (herOnMine) opts.forEach((o) => { o.risky = o.act === 'stand'; });
    opts.forEach((o) => { if (o.act === 'stand' && o.both) o.value = o.value; });
    return opts;
  }
  function standOptions(V, m) {
    const mine = hoseOf(V, 0), hers = hoseOf(V, 1), hm = herMult(V);
    const T = V.t - m.standSince, p = V.pressure, stopped = hers.kinkBy[0];
    const herF = hers.flow, myF = mine.flow, rateKeep = LOOSE * myF - herF * hm;
    // after I go: her hose runs again (unless something else stops it); mine stays as it is
    const fl = flowsIf(V, (x) => x.kinkBy[1] && x.id !== 1 && x.id !== 2 ? true : x.id === 0 ? mine.kinkBy[1] : false);
    const tb = dist(V.me, HOLD) / SPEED, G = 1.5;
    const rateGo = tb * (LOOSE * fl[0] - fl[1] * hm) + (G - tb) * (fl[0] - fl[1] * hm);
    const keepV = stopped ? G * rateKeep - 4 * Math.max(0, p - 0.6) : -5;
    const late = stopped && p > 0.2;
    return [
      { label: 'keep:stand', value: keepV, risky: late ? true : undefined, act: 'keep' },
      { label: 'return:pool', value: rateGo, risky: late ? false : undefined, act: 'return' },
    ];
  }

  // ---------- the one-trick bots' hose point: where her hose starts to bend (what a player would tap first) ----------
  function herPoint(V) { const h = hoseOf(V, 1); if (!h) return null; const p = h.pts[Math.min(h.pts.length - 1, Math.floor(h.pts.length * 0.45))]; return { x: p.x, y: p.y }; }

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, f = ctx.frame;
    if (!m.init) { m.init = true; m.lock = {}; m.prev = null; m.standSince = 0; m.release = false; m.lastPos = { x: 0, y: 0 }; m.rt = 0; }
    // track my own state: when I started standing, and a buck (3.9 s or more on one hose, then thrown) locks me out of that hose for 3 s
    if (V.me.state === 'stand' && m.prev !== 'stand') m.standSince = V.t;
    if (m.prev === 'stand' && V.me.state === 'stun' && !V.blast && V.t - m.standSince >= 3.9) V.hoses.forEach((h) => { if (dHose(h, m.lastPos) <= 12) m.lock[h.id] = V.t + 3.0; });
    if (V.me.state === 'stand') m.lastPos = { x: V.me.x, y: V.me.y };
    m.prev = V.me.state;
    if (m.release) { m.release = false; return { down: false }; }       // a tap is down for one frame
    const tap = (x, y) => { m.release = true; return { down: true, x, y }; };
    if (V.over || bot === 'alwaysWait') return { down: false };
    const st = V.me.state;
    if (bot === 'sameRhythm') {
      if (f % 180 !== 0) return { down: false };
      const toHose = (f / 180) % 2 === 0;
      ctx.rec.move('rhythm:' + (toHose ? 'hose' : 'pool'));
      return toHose ? tap(248, 290) : tap(POOL.x, POOL.y);
    }
    if (st === 'stun' || V.blast) return { down: false };
    const look = bot === 'random' ? 60 : bot === 'calm' ? 12 : bot === 'atOnce' ? 1 : 10;
    if (f % look !== 0) return { down: false };

    if (bot === 'atOnce') {
      const p = herPoint(V);
      if (st === 'walk' || !p) return { down: false };
      if (st === 'stand') { ctx.rec.move('return:pool'); return tap(POOL.x, POOL.y); }
      ctx.rec.move('stand:her'); return tap(p.x, p.y);
    }
    if (bot === 'sameSide') {
      const hers = hoseOf(V, 1), p = herPoint(V);
      if (!p) return { down: false };
      const onHers = st === 'stand' && hers.kinkBy[0];
      if (st !== 'stand' && st !== 'hold') return { down: false };
      if (onHers) return { down: false };       // already stopping her: stay there
      ctx.rec.move('stand:her');
      return tap(p.x, p.y);
    }
    if (st === 'walk') return { down: false };

    if (st === 'hold') {
      let opts = holdOptions(V, m);
      if (bot === 'calm') {
        const behind = V.fill[0] <= V.fill[1];
        opts.forEach((o) => { o.calm = o.act === 'stay' ? 0 : behind ? 1 : -1; });
        m.calmWait = m.calmWait || 0;
        if (V.t < m.calmWait) opts.forEach((o) => { o.calm = o.act === 'stay' ? 1 : -1; });
        opts = opts.filter((o) => o.label !== 'stand:her+dad'); opts.forEach((o) => { o.value = o.calm; });
      }
      if (bot === 'random') ctx.lastDecision = null;
      const pick = GC.decide(ctx, opts);
      if (pick && pick.act === 'stand') { m.calmWait = V.t + 3 + 3; return tap(pick.c.x, pick.c.y); }
      return { down: false };
    }
    if (st === 'stand') {
      const opts = standOptions(V, m);
      if (bot === 'calm') { const T = V.t - m.standSince; opts[0].calm = T < 3 ? 1 : -1; opts[1].calm = 0; opts.forEach((o) => { o.value = o.calm; }); }
      if (bot === 'random') ctx.lastDecision = null;
      const pick = GC.decide(ctx, opts);
      if (pick && pick.act === 'return') return tap(POOL.x, POOL.y);
      if (pick && pick.act === 'keep' && bot !== 'calm' && bot !== 'random' && V.t - m.standSince >= REFRESH) {      // tap the same hose again: the foot stays
        const hers = hoseOf(V, 1); let best = null;
        for (let i = 0; i + 1 < hers.pts.length; i++) for (let k = 0; k <= 4; k++) { const c = { x: hers.pts[i].x + (hers.pts[i + 1].x - hers.pts[i].x) * k / 4, y: hers.pts[i].y + (hers.pts[i + 1].y - hers.pts[i].y) * k / 4 }, d = dist(c, V.me); if (!best || d < best.d) best = { c, d }; }
        if (best && best.d < 14) { m.standSince = V.t; return tap(best.c.x, best.c.y); }
      }
    }
    return { down: false };
  }

  window.GC_ADAPTER = {
    name: 'toy-hoses', maxFrames: 60 * 126, decisions: 'poll',
    reset(seed) { S.api.reset(seed); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(), o = S.api.observe(); return { blasts: s.blasts, time: Math.round(s.time), you: Math.round(o.fill[0]), her: Math.round(o.fill[1]) }; },
  };
})();
