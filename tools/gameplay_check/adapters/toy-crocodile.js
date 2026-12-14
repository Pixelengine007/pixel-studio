// Gameplay-check adapter: CROCODILE LINE, grey toy (games/toy-crocodile): lead a hand-holding line of eight schoolkids from the
// bottom of the park, through four hedge walls with one gap each, to the school van at the top before the bell (62 s).
// DEFINITIONS, fixed before the first run (reason in each line):
// Round: one walk as a player meets it, from the first step to the teacher reaching the van (win if 6 or more of the 8 own kids
//   are with the line, else a loss) or the bell (loss). Reason: the toy is one park with one mission; it ends only by those.
// Escalation steps: the game's own status().step, 0..3 = the number of hedge walls passed, capped at 3: 0 hedges and ponds;
//   1 a loose dog; 2 puddles and a kid who sits down; 3 another school's line crosses and hands swap. A loss belongs to the
//   step the walk had reached. Reason: the rules escalate by exactly these stages as the line moves up the park.
// Score: the game's own status().score (own kids on the van x100 + whole seconds left x3 + close-shave bonus; a bell loss pays
//   20 per own kid with the line + the bonus). Reason: the spec.
// Risky option: CUTTING THE TIGHT WAY at a hedge gap (aiming for the gap's inner corner, 0.12 of the way across): the shortest
//   way and the way that earns the +10 close shaves and the most seconds left, but the tail clips the bench and hedge end and a
//   kid who is bumped lets go. The mid way (0.5) and the wide way (0.8, through the gap's outer side, longer, towards the duck
//   pond) are marked safe: they cost seconds and the pond pulls kids away, but a bump is not their risk. Going back for a stray
//   kid and the walk to the van carry no mark (no choice of risk there).
// Move kinds: tight, mid, wide (the way through the gap of hedge wall h), fetch (go back for a stray kid), hold (stop for a
//   sitting or straining kid, or for the other school's line), door (walk straight at the van), plus trick-bot kinds
//   (rhythm, rush, left).
// What the bots do (they read only view(): what is drawn; never a kid's hidden duck-distraction, never what comes later):
//   strong     the game's own intended steering, rewritten here on view(): stops when a kid sits or strains (red hands), picks the
//              way through the next gap by the slack on the bell bar (mid when time is easy, tight when pressed), goes back for a
//              stray kid close by when the clock allows, pushes off benches, lamps, ponds, hedges, puddles and the dog, waits for
//              the other school's line to pass, shakes loose when stuck, and looks again every frame.
//   noisy      strong, with a wrong option (the next-best way through the gap, or a pointless fetch) in the shared share of decisions.
//   calm       one rule of thumb: walk to the middle of each gap and on to the van, pushing only off hedges; no strays, never
//              waits for anyone.
//   sameSide   one trick: always aims for the left edge of every gap, whatever side it is on.
//   sameRhythm one trick: drags up and to the right for 1.5 s, then up and to the left for 1.5 s, forever.
//   atOnce     one trick: drags in a straight line at the van, never waiting, turning or fetching.
//   alwaysWait one trick: never touches the screen.
//   greedy     strong, but always the tight way when offered; safe: strong, but never the tight way.
//   random     a random option at every decision (a new one when the options change).
// Limits of the adapter (for the record): the bots see the kids' state, not which kid a duck is tempting (distract is not drawn);
//   they do not read who has swapped hands except by jacket colour; bots never use the start-screen tap (the game starts in play
//   mode in bot mode); the strong bot cannot find a path round a stuck line other than its shake-loose move.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-crocodile';
  const S = window.__studio;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const FR = { tight: 0.12, mid: 0.5, wide: 0.8 };
  const LANES = [573, 450, 350, 250, 140];

  function view() {
    const o = S.api.observe();
    return {
      t: o.t, timeLeft: o.timeLeft, step: o.step, lead: o.lead,
      kids: o.kids.map((k) => ({ id: k.id, x: k.x, y: k.y, own: k.own, st: k.st, strain: k.strain, inChain: k.inChain })),
      hedges: o.hedges, gaps: o.gaps, benches: o.benches, lamps: o.lamps, ponds: o.ponds, puddles: o.puddles, dog: o.dog, other: o.other, door: o.door,
    };
  }
  function lineHitsHedge(V, ax, ay, bx, by) {
    for (const h of V.hedges) { const n = 8; for (let i = 0; i <= n; i++) { const x = ax + (bx - ax) * i / n, y = ay + (by - ay) * i / n; if (x > h.x0 - 4 && x < h.x1 + 4 && y > h.y0 - 4 && y < h.y1 + 4) return true; } }
    return false;
  }
  const nextWall = (V) => { const L = V.lead; let k = 0; while (k < V.hedges.length && L.y < V.hedges[k].y0 - 4) k++; return k; };
  const slackOf = (V, k) => { const L = V.lead; return V.timeLeft - (Math.max(0, L.y - V.door.y) + (4 - k) * 260) / 52; };
  const gapPoint = (V, k, frac) => { const g = V.gaps[k]; return g.xin + g.side * g.gw * frac; };

  // steer towards (tx, ty), pushed off what the line would catch on. full: lamps, ponds, benches, puddles, dog; else hedges only.
  function steer(V, m, tx, ty, full) {
    const L = V.lead;
    if (V.t < 0.2) { m.hist = []; m.escape = 0; }
    m.hist = m.hist || []; m.hist.push([L.x, L.y]); if (m.hist.length > 200) m.hist.shift();
    if (m.escape > 0) { m.escape--; const lane = LANES.reduce((q, c) => (Math.abs(c - L.y) < Math.abs(q - L.y) ? c : q), 573); return { down: true, x: L.x + (m.escDir || 1) * 30, y: lane }; }
    if (m.hist.length >= 200 && Math.hypot(m.hist[0][0] - L.x, m.hist[0][1] - L.y) < 8) { m.escape = 60; m.escDir = (tx - L.x) >= 0 ? 1 : -1; m.hist = []; }
    let dx = tx - L.x, dy = ty - L.y; const dl = Math.hypot(dx, dy) || 1; dx /= dl; dy /= dl;
    const hx = dx, hy = dy;
    const push = (px, py, R2, w) => { const ex = L.x - px, ey = L.y - py, ed = Math.hypot(ex, ey); if (ed < R2 && ed > 0.1) { dx += ex / ed * (1 - ed / R2) * w; dy += ey / ed * (1 - ed / R2) * w; } };
    const round = (cx, cy, R2, w) => {
      const ox = cx - L.x, oy = cy - L.y, od = Math.hypot(ox, oy); if (od > R2 || od < 0.1 || ox * hx + oy * hy < 0) return;
      const cr = hx * oy - hy * ox, side = Math.abs(cr) < 5 ? (m.lastSide || 1) : (cr > 0 ? -1 : 1); m.lastSide = side; const k2 = (1 - od / R2) * w;
      dx -= hy * side * k2; dy += hx * side * k2;
    };
    if (full) {
      V.lamps.forEach((c) => { push(c.x, c.y, 34, 1.4); round(c.x, c.y, 40, 2.2); });
      V.ponds.forEach((c) => { push(c.x, c.y, c.r + 30, 1.4); round(c.x, c.y, c.r + 34, 2.2); });
      V.benches.forEach((c) => push(clamp(L.x, c.x0, c.x1), clamp(L.y, c.y0, c.y1), 24, 1.6));
      V.puddles.forEach((c) => push(c.x, c.y, c.r + 12, 1.2));
      if (V.dog) push(V.dog.x, V.dog.y, 30, 0.6);
    }
    V.hedges.forEach((h) => push(clamp(L.x, h.x0, h.x1), clamp(L.y, h.y0, h.y1), 14, 0.9));
    const mg = Math.hypot(dx, dy) || 1;
    return { down: true, x: L.x + dx / mg * 40, y: L.y + dy / mg * 40 };
  }
  // where the way through the gap of wall k leads: (aim point for a given x)
  function gapAim(V, k, xp) {
    const g = V.gaps[k], L = V.lead;
    if (L.y > g.y + 8) { if (Math.abs(L.x - xp) > 16 && L.y > g.y + 26) return [xp, g.y + 34]; return [xp, g.y - 46]; }
    return [xp, g.y - 50];
  }

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, L = V.lead;
    if (bot === 'alwaysWait') return { down: false };
    if (bot === 'sameRhythm') {
      m.f = (m.f || 0) + 1; const ph = Math.floor(m.f / 90) % 2;
      if (m.f % 90 === 1) ctx.rec.move('rhythm:' + (ph ? 'left' : 'right'));
      return { down: true, x: L.x + (ph ? -40 : 40), y: L.y - 40 };
    }
    if (bot === 'atOnce') {
      if (!m.said) { m.said = 1; ctx.rec.move('rush:van'); }
      return { down: true, x: V.door.x, y: V.door.y };
    }
    const chain = V.kids.filter((k) => k.inChain);
    const k = nextWall(V);
    if (bot === 'calm') {
      if (!m.said) { m.said = 1; ctx.rec.move('mid:calm'); }
      if (k >= V.hedges.length) return steer(V, m, V.door.x, V.door.y, false);
      const [tx, ty] = gapAim(V, k, gapPoint(V, k, 0.5)); return steer(V, m, tx, ty, false);
    }
    if (bot === 'sameSide') {
      if (!m.said) { m.said = 1; ctx.rec.move('left:every gap'); }
      if (k >= V.hedges.length) return steer(V, m, V.door.x, V.door.y, true);
      const g = V.gaps[k], xp = g.side > 0 ? g.xin + 14 : 14;           // the gap's left edge
      const [tx, ty] = gapAim(V, k, xp); return steer(V, m, tx, ty, true);
    }
    // strong family: strong, noisy, greedy, safe, random
    if (chain.some((c) => c.st === 'sit') || chain.some((c) => c.strain > 0.4)) { if (!m.holding) { m.holding = true; ctx.rec.move('hold:kid'); } return { down: true, x: L.x, y: L.y }; }
    m.holding = false;
    let tx, ty;
    const opts = [];
    if (k >= V.hedges.length) {
      tx = V.door.x; ty = V.door.y;
      if (!m.door) { m.door = true; ctx.rec.move('door:van'); }
      if (V.other && L.y > 130 && L.y < 195) {
        const dir = Math.sign(V.other[0].x - V.other[1].x), tx0 = V.other[0].x;
        const free = dir > 0 ? (V.other.every((n) => n.x > 250) || tx0 < -45) : (V.other.every((n) => n.x < 110) || tx0 > 405);
        if (!free) { if (!m.waiting) { m.waiting = true; ctx.rec.move('hold:other line'); } return { down: true, x: L.x, y: L.y }; }
      }
      m.waiting = false;
    } else {
      const slack = slackOf(V, k), want = slack > 22 ? 0.5 : slack > 10 ? 0.34 : 0.16;
      ['tight', 'mid', 'wide'].forEach((n) => opts.push({ label: n + ':h' + k, value: -Math.abs(FR[n] - want), risky: n === 'tight', calm: n === 'mid' ? 1 : 0, way: n }));
    }
    // a stray close by the clock allows
    let best = null, bd = 1e9; const have = chain.length, hungry = have < 7;
    V.kids.forEach((s2) => { if (s2.inChain) return; const d = Math.hypot(s2.x - L.x, s2.y - L.y); if (d < bd && d < (hungry ? 150 : 70) && !lineHitsHedge(V, L.x, L.y, s2.x, s2.y)) { bd = d; best = s2; } });
    if (best && opts.length) {
      const slack = slackOf(V, k), good = slack > (hungry ? 0 : 8) && V.timeLeft > bd / 30 + 8;
      opts.push({ label: 'fetch:k' + best.id, value: good ? 1 : -1, calm: -2, fetch: best });
    } else if (best && !opts.length) {
      const good = V.timeLeft > bd / 30 + 8 && V.timeLeft > 12;
      if (good) { tx = best.x; ty = best.y; }
    }
    if (opts.length) {
      const pick = GC.decide(ctx, opts);
      if (pick.fetch) { tx = pick.fetch.x; ty = pick.fetch.y; }
      else { const [ax, ay] = gapAim(V, k, gapPoint(V, k, FR[pick.way])); tx = ax; ty = ay; }
    }
    return steer(V, m, tx, ty, true);
  }

  window.GC_ADAPTER = {
    name: 'toy-crocodile', maxFrames: 60 * 80, decisions: 'poll',
    reset(seed) { S.api.reset(seed); S.step(1); },
    view, input,
    status() { const s = S.api.status(); return { over: !!s.over, won: !!s.won }; },
    score() { return S.api.status().score; },
    step() { return Math.min(3, S.api.status().step); },
    extra() { const s = S.api.status(); return { aboard: s.aboard, wrong: s.wrong, why: s.why, lost: s.lost, lossBy: s.lossBy }; },
  };
})();
