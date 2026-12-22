// Gameplay-check adapter: NIGHT DEPOT (grey toy, games/toy-depot). Definitions written before the first full run.
// Round: one night, from the start until dawn (84 s), an early "all eight home", or three lit houses (loss).
// Escalation steps: the game's own status().step: 0 trams only, 1 buses join and honk (16 s), 2 the old tram wakes and
//   charges (34 s), 3 the rails wake (50 s). step() is the step the game is in; a loss belongs to that step.
// Score: the game's own: status().score (100 per tram home, +60 if it came in fast, 30 per bus home, 20 per sleeping house).
// Risky option: "rush" a tram (walk close behind it with the lantern, so it drives fast). Reward: +60 when it enters the
//   depot fast, and it gets there sooner. Risk: fast trams spark and bang more, which wakes the town, and three lit houses
//   lose the night. The safe options are push (a longer gap, slower tram), whistle and wait. Note: no on-screen text tells
//   the player about the fast bonus; it shows only in the score counter.
// Decisions (polled twice a second; a choice stays in force): which loose tram or bus to deal with and how, to stand at
//   the depot and call (added after the first smoke run; move kind whistle), or to wait.
// Move kinds: push, rush, whistle (call it from the depot side), wait (stand still), dodge (step out of a charge, a reflex,
//   recorded when it starts, not a decision).
// Bots read only observe(): positions, headings and states of what is drawn, lit houses, blinking and lit rails, the clock
//   and the count. Speeds are worked out from positions between frames, as an eye does. The game's own intended() player is
//   not used: it does not walk round the buildings.
// Walking round walls (a path on an 8 px grid) is given to every bot that goes somewhere; a person does it without thought.
(function () {
  'use strict';
  const GAME_FOLDER = 'toy-depot';
  const S = window.__studio;
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ---------- the map as drawn ----------
  const RECTS = [[70, 46, 148, 296], [212, 46, 290, 296], [70, 436, 148, 544], [212, 436, 290, 544]];
  const openDist = (x, y) => {
    let d = Math.min(x - 10, 350 - x, y - 46, 626 - y, hyp(x - 180, y - 368) - 26);
    for (const r of RECTS) d = Math.min(d, hyp(x - clamp(x, r[0], r[2]), y - clamp(y, r[1], r[3])));
    return d;
  };
  const C = 8, NX = 43, NY = 73, N = NX * NY;
  const cx = (i) => 10 + C / 2 + C * (i % NX), cy = (i) => 46 + C / 2 + C * Math.floor(i / NX);
  const cellOf = (x, y) => clamp(Math.floor((y - 46) / C), 0, NY - 1) * NX + clamp(Math.floor((x - 10) / C), 0, NX - 1);
  const OD = Float32Array.from({ length: N }, (_, i) => openDist(cx(i), cy(i)));
  const NB8 = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
  // cheapest distance from the goals to every cell, for a body needing `clear` px; extra(i) makes places dearer
  function field(goals, clear, extra) {
    const D = new Float32Array(N).fill(1e9), heap = [];
    const push = (d, i) => { heap.push([d, i]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= d) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let a = 2 * k + 1; if (a >= heap.length) break; if (a + 1 < heap.length && heap[a + 1][0] < heap[a][0]) a++; if (heap[a][0] >= heap[k][0]) break; [heap[a], heap[k]] = [heap[k], heap[a]]; k = a; } } return top; };
    goals.forEach((i) => { D[i] = 0; push(0, i); });
    while (heap.length) {
      const [d, i] = pop(); if (d > D[i]) continue;
      const x = i % NX, y = Math.floor(i / NX);
      for (const [ox, oy, w] of NB8) {
        const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= NX || Y >= NY) continue;
        const j = Y * NX + X; if (OD[j] < clear) continue;
        const nd = d + w * C * (1 + (OD[j] < clear + 10 ? 1 : 0) + (extra ? extra(j) : 0));
        if (nd < D[j]) { D[j] = nd; push(nd, j); }
      }
    }
    return D;
  }
  function downhill(D, x, y, n) {       // the way from (x, y) towards the goals: up to n cells
    let i = cellOf(x, y); const path = [];
    for (let k = 0; k < n; k++) {
      const X = i % NX, Y = Math.floor(i / NX); let best = -1, bd = D[i];
      for (const [ox, oy] of NB8) { const a = X + ox, b = Y + oy; if (a < 0 || b < 0 || a >= NX || b >= NY) continue; const j = b * NX + a; if (D[j] < bd) { bd = D[j]; best = j; } }
      if (best < 0) break; i = best; path.push([cx(i), cy(i)]);
    }
    return path;
  }
  const clearLine = (x0, y0, x1, y1, c) => { const n = Math.ceil(hyp(x1 - x0, y1 - y0) / 4); for (let k = 1; k <= n; k++) if (openDist(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n) < c) return false; return true; };
  const farthest = (path, x, y, c) => { let p = path[0]; for (const q of path) { if (clearLine(x, y, q[0], q[1], c)) p = q; else break; } return p; };
  const depotGoals = []; for (let i = 0; i < N; i++) if (cy(i) > 572 && OD[i] >= 10) depotGoals.push(i);
  const DEPOT = field(depotGoals, 10);   // how far a tram has to drive from anywhere to the depot

  const CACHE = new Map();             // walking ways already worked out (a way depends only on the drawn map)

  // ---------- walking: the finger point that takes you to (gx, gy) round the walls ----------
  function walk(V, m, gx, gy, avoid) {
    const P = V.player; gx = clamp(gx, 16, 344); gy = clamp(gy, 52, 620);
    const d = hyp(gx - P.x, gy - P.y); if (d < 4) return { down: false };
    let near = !avoid || hyp(P.x - avoid.x, P.y - avoid.y) > 60;
    if (near && clearLine(P.x, P.y, gx, gy, 4) && (!avoid || segDist(avoid.x, avoid.y, P.x, P.y, gx, gy) > 34)) return { down: true, x: gx, y: gy };
    let g = cellOf(gx, gy);
    if (OD[g] < 5) { let bd = 1e9; for (let i = 0; i < N; i++) if (OD[i] >= 5) { const q = hyp(cx(i) - gx, cy(i) - gy); if (q < bd) { bd = q; g = i; } } }
    // a way is worked out once for a goal (and a tram to walk round), then used again while neither has moved a cell
    const coarse = (i) => { const j = (Math.floor(i / NX) | 1) * NX + Math.min(NX - 1, (i % NX) | 1); return j < N && OD[j] >= 5 ? j : i; };   // to 16 px, so ways are reused
    g = coarse(g);
    const a = avoid ? coarse(cellOf(avoid.x, avoid.y)) : -1, key = g * (N + 1) + a + 1;
    let D = CACHE.get(key);
    if (!D) {
      D = field([g], 5, avoid ? (j) => { const q = hyp(cx(j) - cx(a), cy(j) - cy(a)); return q < 46 ? 5 * (1 - q / 46) : 0; } : null);
      if (CACHE.size > 1500) CACHE.clear();
      CACHE.set(key, D);
    }
    const path = downhill(D, P.x, P.y, 9); if (!path.length) return { down: true, x: gx, y: gy };
    let q = farthest(path, P.x, P.y, 4);
    const l = hyp(q[0] - P.x, q[1] - P.y) || 1, k = Math.max(1, 20 / l);   // a finger at least 20 px off walks at full speed
    return { down: true, x: P.x + (q[0] - P.x) * k, y: P.y + (q[1] - P.y) * k };
  }
  function segDist(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, u = clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1); return hyp(px - x0 - dx * u, py - y0 - dy * u); }

  // ---------- reading the screen ----------
  const loose = (V) => V.trams.filter((t) => t.st === 'graze' || t.st === 'escape');
  const lr = (t) => (t.kind === 'old' ? 46 : t.kind === 'bus' ? 70 : 84);
  const route = (t) => Math.min(1500, DEPOT[cellOf(t.x, t.y)]);
  function heading(t) {                 // which way this tram should go now: a look ahead along the way home
    const path = downhill(DEPOT, t.x, t.y, 8);
    if (!path.length) return [0, 1];
    const q = farthest(path, t.x, t.y, 9), l = hyp(q[0] - t.x, q[1] - t.y) || 1;
    return [(q[0] - t.x) / l, (q[1] - t.y) / l];
  }
  const railDanger = (V, t) => V.rails.some((r) => (r.aw || r.warn) && segDist(t.x, t.y, r.x0, r.y0, r.x1, r.y1) < 30);

  // the stand-behind point for driving tram t in direction dir with a gap
  function behind(V, m, t, dir, gap) {
    const P = V.player, v = m.vel[t.id] || [0, 0];
    const x = t.x + v[0] * 0.25, y = t.y + v[1] * 0.25;
    let g = gap * lr(t) / 84, bx = x - dir[0] * g, by = y - dir[1] * g;
    while (openDist(bx, by) < 5 && g > 16) { g -= 4; bx = x - dir[0] * g; by = y - dir[1] * g; }
    if (openDist(bx, by) < 5) {          // no room behind: the nearest open spot on that side
      let best = null, bs = 1e9;
      for (let a = 0; a < 16; a++) { const px = x + Math.cos(a * Math.PI / 8) * 34, py = y + Math.sin(a * Math.PI / 8) * 34; if (openDist(px, py) < 6) continue; const s = (px - x) * dir[0] + (py - y) * dir[1]; if (s < bs) { bs = s; best = [px, py]; } }
      if (best) [bx, by] = best;
    }
    const ahead = ((P.x - x) * dir[0] + (P.y - y) * dir[1]) / (hyp(P.x - x, P.y - y) || 1);
    return { x: bx, y: by, round: ahead > -0.5 };
  }
  function drive(V, m, t, gap) {
    const b = behind(V, m, t, heading(t), gap);
    return walk(V, m, b.x, b.y, b.round ? t : null);
  }

  const PUSH_GAP = 54, RUSH_GAP = 24;

  // ---------- calling them home: stand at the depot's mouth and whistle for whoever is in earshot ----------
  // Added after the first smoke run, where the one-trick sameRhythm bot (depot and whistle on a timer) beat the strong bot.
  // The strong bot now knows the trick and uses it with its eyes open: it calls only when a tram can hear it, goes out for
  // trams that cannot, steps out of a charge when it is out herding, and calls its first calls from the middle of the map so
  // the far trams start down. Settings were chosen on seeds 101-130, not on the seeds of the smoke run (1-30).
  const POST = [180, 590], MID = [180, 334], EARSHOT = 236;
  const callable = (V, x, y) => loose(V).filter((t) => {
    if (hyp(t.x - x, t.y - y) > EARSHOT || t.y > y - 20) return false;
    if (t.kind === 'old' && (t.cs === 'tele' || t.cs === 'charge')) return false;
    return !(t.kind === 'bus' && V.penned < V.quota);
  });
  // how much calling is worth now: above any push while someone would hear it at the post, nothing when no one would
  function callValue(V, m) {
    const P = V.player, n = callable(V, POST[0], POST[1]).length; if (!n) return -400;
    const spoil = V.trams.filter((t) => t.st === 'pen' && t.y < POST[1] + 10 && hyp(t.x - POST[0], t.y - POST[1]) < 80).length;
    return 1500 + 100 * Math.min(4, n) - hyp(P.x - POST[0], P.y - POST[1]) * 0.4 - spoil * 80 + (m.cur && m.cur.how === 'call' ? 90 : 0) - (V.houses.filter((h) => h.awake).length >= 2 ? 80 : 0);
  }

  // ---------- the decision: which one, and how ----------
  function options(V, m) {
    const P = V.player, list = loose(V), lit = V.houses.filter((h) => h.awake).length, out = [];
    const scored = list.map((t) => {
      const h = heading(t), pd = hyp(t.x - P.x, t.y - P.y);
      let s = 1000 - route(t) * 0.7 - pd * 0.55;
      if (t.kind === 'old') s -= 90;
      if (t.kind === 'bus') s -= (V.penned >= V.quota ? -20 : 110);
      if (railDanger(V, t)) s -= 250;
      s -= (m.stale[t.id] || 0);
      if (m.best === t.id) s += 90;
      const ahead = ((P.x - t.x) * h[0] + (P.y - t.y) * h[1]) / (pd || 1);
      return { t, s, pd, ahead };
    }).sort((a, b) => b.s - a.s);
    if (scored.length) m.best = scored[0].t.id;
    // the town: with two lights on, or the night already won, hurrying is not worth it
    const careful = lit >= 2 ? 1 : 0;
    scored.forEach((o) => {
      const id = o.t.id, canCall = o.pd > 95 && o.pd < 225 && o.ahead > 0.4;
      out.push({ label: 'push:' + id, value: o.s, calm: -o.pd, risky: false, id, how: 'push' });
      out.push({ label: 'rush:' + id, value: o.s - 25 - careful * 200, calm: -o.pd - 1000, risky: true, id, how: 'rush' });
      out.push({ label: 'whistle:' + id, value: o.s + (canCall ? 10 : -120), calm: -o.pd - 500, risky: false, id, how: 'whistle' });
    });
    // the calm player's rule of thumb has no calling from the depot
    if (m.bot !== 'calm') out.push({ label: 'whistle:depot', value: callValue(V, m), calm: -6000, risky: false, how: 'call' });
    out.push({ label: 'wait:still', value: -500, calm: -5000, risky: false, how: 'wait' });
    out.sort((a, b) => (a.label < b.label ? -1 : 1));      // a fixed order, so the same choices read as the same situation
    return out;
  }

  // the old tram winds up or charges: step off its line (every bot that reacts to the screen)
  function dodge(V, ctx) {
    const P = V.player, m = ctx.mem;
    const t = V.trams.find((q) => q.kind === 'old' && (q.cs === 'tele' || q.cs === 'charge') && hyp(q.x - P.x, q.y - P.y) < 260 && q.st !== 'pen');
    if (!t) { m.dodging = false; return null; }
    const hx = Math.cos(t.a), hy = Math.sin(t.a);
    if (t.cs === 'charge' && (P.x - t.x) * hx + (P.y - t.y) * hy < -20) return null;   // it has gone past
    const side = (P.x - t.x) * -hy + (P.y - t.y) * hx >= 0 ? 1 : -1;
    let best = null, bs = -1e9;
    for (let a = 0; a < 16; a++) {
      const px = P.x + Math.cos(a * Math.PI / 8) * 60, py = P.y + Math.sin(a * Math.PI / 8) * 60;
      if (openDist(px, py) < 6 || !clearLine(P.x, P.y, px, py, 4)) continue;
      const off = ((px - t.x) * -hy + (py - t.y) * hx) * side;
      const s = off + hyp(px - t.x, py - t.y) * 0.2;
      if (s > bs) { bs = s; best = [px, py]; }
    }
    if (!best) return null;
    if (!m.dodging) { m.dodging = true; ctx.rec.move('dodge:' + t.id); }
    return { down: true, x: best[0], y: best[1] };
  }

  // a tap: one frame down after the finger is up, then up again (the whistle)
  function tap(m, P) { m.taps = [{ down: false }, { down: true, x: P.x, y: P.y }, { down: false }]; m.called = m.f; }

  function input(V, ctx) {
    const m = ctx.mem, bot = ctx.bot, P = V.player;
    m.bot = bot;
    if (V.mode !== 'play') return { down: false };
    m.f = (m.f || 0) + 1;
    m.vel = m.vel || {}; m.prev = m.prev || {}; m.stale = m.stale || {};
    V.trams.forEach((t) => { const p = m.prev[t.id]; if (p) { const o = m.vel[t.id] || [0, 0]; m.vel[t.id] = [o[0] * 0.7 + (t.x - p[0]) * 18, o[1] * 0.7 + (t.y - p[1]) * 18]; } m.prev[t.id] = [t.x, t.y]; });
    if (bot === 'alwaysWait') return { down: false };
    if (bot === 'sameRhythm') {          // every 2 s: finger on the depot for 1.6 s, then a whistle tap
      const k = (m.f - 1) % 120;
      if (k === 0) ctx.rec.move('push:depot');
      if (k < 96) return { down: true, x: 180, y: 590 };
      if (k === 105) { ctx.rec.move('whistle:rhythm'); return { down: true, x: P.x, y: P.y }; }
      return { down: false };
    }
    if (P.stun) return { down: false };
    if (m.taps && m.taps.length) return m.taps.shift();
    const near = () => loose(V).reduce((a, t) => (!a || hyp(t.x - P.x, t.y - P.y) < hyp(a.x - P.x, a.y - P.y) ? t : a), null);
    if (bot === 'atOnce') {              // whistle the moment it can, run at whatever is nearest
      if (V.whistleReady && m.f - (m.called || -99) > 62) { ctx.rec.move('whistle:now'); tap(m, P); return m.taps.shift(); }
      const t = near(); if (!t) return { down: false };
      if (m.tid !== t.id) { m.tid = t.id; ctx.rec.move('rush:' + t.id); }
      return { down: true, x: t.x, y: t.y };
    }
    if (bot === 'sameSide') {            // always the nearest, always from straight above, pushing it down
      const t = near(); if (!t) return { down: false };
      if (m.tid !== t.id) { m.tid = t.id; ctx.rec.move('push:' + t.id); }
      return walk(V, m, t.x, t.y - 40, null);
    }
    // at the post it keeps calling; out herding it steps out of the old tram's way
    const d = m.cur && m.cur.how === 'call' ? null : dodge(V, ctx); if (d) return d;
    const L = loose(V);
    const gone = !m.cur || (m.cur.id !== undefined && !L.some((t) => t.id === m.cur.id));
    if (gone || (m.f % 30) === 0) {
      m.cur = GC.decide(ctx, options(V, m));
    }
    const c = m.cur; if (!c) return { down: false };
    if (c.how === 'call') {             // go to the post; whistle when someone will hear it and the last call is wearing off
      const [x, y] = V.t < 8 ? MID : POST;
      if (V.whistleReady && m.f - (m.called || -999) > 118 && callable(V, P.x, P.y).length) { tap(m, P); return m.taps.shift(); }
      return hyp(x - P.x, y - P.y) < 4 ? { down: false } : { down: true, x, y };     // a straight finger, as a thumb held on a spot
    }
    if (c.how === 'wait') return { down: false };
    const t = L.find((q) => q.id === c.id); if (!t) { m.cur = null; return { down: false }; }
    // a tram that will not come nearer home is put down the list for a while (not for the calm player)
    if (bot !== 'calm') {
      for (const k in m.stale) m.stale[k] = Math.max(0, m.stale[k] - 0.15);
      if (m.tid !== t.id) { m.tid = t.id; m.mark = route(t); m.markF = m.f; }
      else if (m.f - m.markF > 420) { if (route(t) > m.mark - 60) m.stale[t.id] = 300; m.mark = route(t); m.markF = m.f; }
    }
    if (bot === 'calm') {                // rule of thumb: stand on the far side of it from where it should go, one street at a time
      const lane = t.x < 109 ? 40 : t.x > 251 ? 320 : 180;
      const g = Math.abs(t.x - lane) > 24 && (t.y < 296 || t.y > 436) ? [lane, t.y] : (t.y > 296 && t.y < 436 ? [lane, 470] : [lane, t.y + 100]);
      const l = hyp(g[0] - t.x, g[1] - t.y) || 1, dir = [(g[0] - t.x) / l, (g[1] - t.y) / l];
      const b = behind(V, m, t, dir, c.how === 'rush' ? RUSH_GAP : PUSH_GAP);
      if (c.how !== 'whistle') return walk(V, m, b.x, b.y, b.round ? t : null);
    }
    if (c.how === 'whistle') {
      const h = heading(t), pd = hyp(t.x - P.x, t.y - P.y), ahead = ((P.x - t.x) * h[0] + (P.y - t.y) * h[1]) / (pd || 1);
      if (V.whistleReady && ahead > 0.2 && pd > 95 && pd < 230 && m.f - (m.called || -999) > 150) { tap(m, P); return m.taps.shift(); }
      if (m.f - (m.called || -999) < 140 && pd > lr(t)) return { down: false };       // wait for it to come
      return drive(V, m, t, PUSH_GAP);
    }
    return drive(V, m, t, c.how === 'rush' ? RUSH_GAP : PUSH_GAP);
  }

  window.GC_ADAPTER = {
    name: 'toy-depot', maxFrames: 60 * 100, decisions: 'poll',
    reset(seed) { S.setInput({ down: false }); S.step(1); S.api.reset(seed); },
    view() { return S.api.observe(); },
    input,
    status() { return S.api.status(); },
    score() { return S.api.status().score; },
    step() { return S.api.status().step; },
    extra() { const s = S.api.status(); return { penned: s.penned, awake: s.awake, reason: s.reason, time: Math.round(s.time), bangs: s.bangs, outs: s.outs, stuns: s.stuns }; },
  };
})();
