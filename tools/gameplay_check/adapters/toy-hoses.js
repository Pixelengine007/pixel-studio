// Gameplay-check adapter: TWO HOSES, grey toy 1 (games/toy-hoses: race your sister to fill a paddling pool; both hoses run off one tap).
// DEFINITIONS, fixed before the first run (reason in each line):
// Round: one race as a player meets it: from the start (both pools empty) to a win (your pool full first, or more water than hers when
//   the 2 minutes run out) or a loss (hers full first, or less water at 2 minutes). Reason: the toy is one race; the game ends it itself.
// Escalation steps: step = the game's own `step` (0..3): 0 plain two hoses; 1 at 18 s dad starts washing the car (a third hose, his);
//   2 at 36 s the dog is loose and drags hose loops about; 3 at 54 s the hoses knot (the dog drags a hose across another, so one foot
//   can stop two). A lost round fails at the step it ended in. Reason: the rules escalate on exactly these timed events and name them.
// Score: the game's own, status().score (litres in your pool + 2 x gush litres + 5 x seconds her hose was stopped - 25 per blast, and
//   +100 + seconds left for a win).
// VERSION 2 rules the adapter plays by (game.js top comment): your loose nozzle fills at 0.3 of the flow; standing on one hose for more
//   than 4 s bucks you off (stun 3.5 s, locked out of that hose 5 s) and re-tapping the hose you stand on does NOT reset that timer, so a stand is
//   a timed raid: leave by about 3.6 s. While you hold your nozzle at your pool `me.aim` grows over 7 s and your fill rate is
//   flow x (1 - 0.7 x aim); a tap on your own pool while holding re-aims (aim back to 0, no walking); arriving at the pool also resets it.
//   A blast costs 25 score, stuns both girls 3 s and stops the flow 2.5 s.
// Risky option: the game has one trade: standing on a hose stops it, but your nozzle is then loose (it fills your pool at 0.3 of the
//   flow), and staying on a hose has a price: if BOTH hoses are stopped at once the splitter's pressure climbs and it blasts (-25, both
//   girls knocked flat, no water for a while), and after 4 s on one hose it bucks you off (3.5 s stun, 5 s lock). So the risky
//   option is marked only where that price is really on the table, and the safe option in the same decision is marked false:
//     - at your pool: STANDING ON HER HOSE while she is already standing on yours (both hoses would be stopped) is risky (the reward: your
//       own flow is not lost to her), staying or re-aiming at the pool is safe;
//     - on a hose: KEEPING YOUR FOOT on while her hose is stopped and either the pressure shows (> 0.2) or the buck is near (3 s or more on
//       this hose) is risky (the reward: she stays stopped longer; the price: the blast or the buck), going back to your pool is safe.
//   In every other decision nothing is marked (no risk in it).
// Move kinds: stay (wait at your pool), reaim (tap your own pool to point the nozzle again), stand (go and stand on her hose; detail her /
//   her+dad when that one foot also stops dad's hose), keep (stay on the hose), return (go back to your pool), plus trick-bot kinds: rhythm, wait.
// What the bots do (they read only view(): the water, hoses, pressure and kids as a player sees them; never the sister's plan):
//   strong     weighs, in litres gained minus litres she gains, standing (walk out, a foot on her hose, walk back) against staying,
//              picks the best spot on her hose (also the one that stops dad's hose as well), treats a stand as a timed raid: stays on it
//              while her hose is stopped, but leaves by 3.6 s on that hose (before the buck; the game's timer is mirrored from what it sees of
//              its own state), or sooner when a blast would cost more than it pays; at the pool it re-aims (taps its pool) once aim has
//              drifted to about 0.2 (an attention cost), and its stand values count the aim a return would reset; looks again 6 times a second (poll).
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
  const SUPPLY = 6.5, LOOSE = 0.3, SPEED = 165, REACHB = 9, BUCK = 4.0, LEAVE = 3.6, REAIM_COST = 2.5;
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
        const val = (tw + 1.0) * wk + 3.3 * (LOOSE * fl[0] - fl[1] * hm) + 0.7 * V.me.aim * mine.flow * 2 - (both ? 3 : 0) - (both && V.pressure > 0.4 ? 12 : 0);
        out.push({ c, val, both, dad: !!near[2], own: !!near[0] });
      });
    });
    return out;
  }
  const bestOf = (list) => list.reduce((a, b) => (b.val > a.val ? b : a), list[0]);

  // ---------- the strong rule (also the base of noisy, greedy, safe and random's options) ----------
  function holdOptions(V, m) {
    const mine = hoseOf(V, 0), hers = hoseOf(V, 1), hm = herMult(V);
    const aim = V.me.aim || 0, stayRate = mine.flow * (1 - (1 - LOOSE) * aim) - hers.flow * hm, H = 4.3 + 1;
    const list = stands(V, m);
    const opts = [{ label: 'stay:pool', value: stayRate * H, risky: undefined, act: 'stay' }];
    // a tap on my pool points the nozzle again: worth what the drift would cost over the horizon, less the attention it takes
    opts.push({ label: 'reaim:pool', value: stayRate * H + (1 - LOOSE) * mine.flow * aim * H - REAIM_COST, risky: undefined, act: 'reaim' });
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
    const T = m.sT, p = V.pressure, stopped = hers.kinkBy[0];
    const herF = hers.flow, myF = mine.flow, rateKeep = LOOSE * myF - herF * hm;
    // after I go: her hose runs again (unless something else stops it); mine stays as it is
    const fl = flowsIf(V, (x) => x.kinkBy[1] && x.id !== 1 && x.id !== 2 ? true : x.id === 0 ? mine.kinkBy[1] : false);
    const tb = dist(V.me, HOLD) / SPEED, G = 1.5;
    const rateGo = tb * (LOOSE * fl[0] - fl[1] * hm) + (G - tb) * (fl[0] - fl[1] * hm);
    const rising = stopped && mine.kinkBy[1], proj = p + (rising ? 0.35 : -0.4) * G;
    // a timed raid: the buck comes at 4 s on one hose (stun 3.5 s, lock 5 s), so the foot comes off by LEAVE
    const keepV = !stopped ? -5 : T >= LEAVE ? -40 : G * rateKeep - (proj >= 1 ? 35 : 6 * Math.max(0, proj - 0.5));
    const late = stopped && (p > 0.2 || T >= 3.0);
    return [
      { label: 'keep:stand', value: keepV, risky: late ? true : undefined, act: 'keep' },
      { label: 'return:pool', value: rateGo, risky: late ? false : undefined, act: 'return' },
    ];
  }

  // ---------- the one-trick bots' hose point: where her hose starts to bend (what a player would tap first) ----------
  function herPoint(V) { const h = hoseOf(V, 1); if (!h) return null; const p = h.pts[Math.min(h.pts.length - 1, Math.floor(h.pts.length * 0.45))]; return { x: p.x, y: p.y }; }

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, f = ctx.frame;
    if (!m.init) { m.init = true; m.lock = {}; m.prev = null; m.sT = 0; m.lastT = 0; m.release = false; m.lastPos = { x: 0, y: 0 }; m.rt = 0; }
    // track my own state: when I started standing, and a buck (3.9 s or more on one hose, then thrown) locks me out of that hose for 3 s
    // the game's stand timer, as a player would count it: runs while standing, resets at the pool and on a buck (a tap on the same hose does not reset it)
    if (m.prev === 'stand' && V.me.state === 'stand') m.sT += V.t - m.lastT;
    if (V.me.state === 'hold') m.sT = 0;
    if (m.prev === 'stand' && V.me.state === 'stun' && !V.blast && m.sT >= 3.9) { V.hoses.forEach((h) => { if (dHose(h, m.lastPos) <= 12) m.lock[h.id] = V.t + 5.0; }); m.sT = 0; }
    m.lastT = V.t;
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
        opts = opts.filter((o) => o.label !== 'stand:her+dad' && o.act !== 'reaim'); opts.forEach((o) => { o.value = o.calm; });
      }
      if (bot === 'random') ctx.lastDecision = null;
      const pick = GC.decide(ctx, opts);
      if (pick && pick.act === 'stand') { m.calmWait = V.t + 3 + 3; return tap(pick.c.x, pick.c.y); }
      if (pick && pick.act === 'reaim') return tap(POOL.x, POOL.y);
      return { down: false };
    }
    if (st === 'stand') {
      const opts = standOptions(V, m);
      if (bot === 'calm') { const T = m.sT; opts[0].calm = T < 3 ? 1 : -1; opts[1].calm = 0; opts.forEach((o) => { o.value = o.calm; }); }
      if (bot === 'random') ctx.lastDecision = null;
      const pick = GC.decide(ctx, opts);
      if (pick && pick.act === 'return') return tap(POOL.x, POOL.y);
      // keep: nothing to do, the foot stays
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
