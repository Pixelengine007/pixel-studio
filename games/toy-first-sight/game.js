// GREY-BOX TOY: First Sight. Plain shapes, no art. A farmyard seen from above, one screen, a few short yards.
// What is being tested (the doing, not the look):
//   1. Eggs hatch on clocks you can see. A newborn duckling follows the first creature or machine it sees, for good:
//      its mother, the cat, the robot mower, or a duckling that already follows one of them. If it sees two, the nearest.
//   2. It sees a short way, and not through a hedge or a shut gate. Until it has seen somebody it sits and waits.
//   3. You never move a duckling. You have two acts, one tap each: throw bread (the mother walks to it, round the hedges)
//      and shut or open a gate (a shut gate hides what is behind it, turns the cat and the mower round, and stops the mother too).
//   4. A yard ends when every duckling follows somebody, or at sunset. Enough of them behind the mother and you go on.
// The rules live in Sim (no drawing, no browser), so the same code runs in the page and in tools/dev/fs.js under node.
(function () {
  'use strict';
  const TAU = Math.PI * 2, hyp = Math.hypot;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- the rules' numbers ----------
  const K = {
    VIEW: 84,      // how far a newborn sees
    MOM: 42,       // the mother's walk, px a second
    CAT: 46,
    MOW: 34,
    JOIN: 92,      // a duckling running to its place in the line
    GAP: 15,       // room between two in a line
    LEAD: 9,       // extra room between a head and the first in its line
    EAT: 0.35,     // seconds she spends on the bread
    HOME: 7,       // a won yard: at most this long for the walk home to the pond before the result is shown
    HOMEFAIL: 1.4, // a lost yard: the result comes quickly
    HURRY: 2,      // she walks home this much faster
    DONE: 1.0,     // wait after the last duckling has chosen
    DOOMED: 2.4,   // wait after the choice that loses the yard, so the wrong parade is seen
    REACH: 22,     // a tap this near the middle of a gate works the gate (the ring drawn round it)
  };
  const F = { x0: 4, y0: 72, x1: 356, y1: 592 };      // the yard
  const CELL = 8, GW = 45, GH = 80, RM = 13, RD = 6;  // path grid; RM, RD: the room the mother and a duckling need
  const HZ = (x1, x2, y) => [x1, y - 3, x2 - x1, 6];  // a hedge lying east-west
  const VT = (x, y1, y2) => [x - 3, y1, 6, y2 - y1];  // a hedge lying north-south
  const POND = { x: 78, y: 544, rx: 62, ry: 36 };
  const MOTHER = { x: 100, y: 512, back: [-0.6, 0.8] };

  // ---------- the yards ----------
  // walls: [x, y, w, h, kind]; gates: { r: [x, y, w, h] }; eggs: { x, y, t: hatches at };
  // walkers: { kind: 'cat' | 'mow', path, closed (a round) or not (there and back), start, dir, delay, back: where its tail lies at the start,
  //            followers: ducklings that already follow it when the yard opens (they are not counted) };
  // script: the intended player's taps ({ t, x, y } bread, { t, g } a gate); hand: where the first hint points.
  const LEVELS = [
    {
      name: 'FIRST SIGHT', time: 22, need: 1, pond: POND, mother: MOTHER,
      walls: [VT(158, 236, 372), [268, 76, 84, 40, 'barn']],
      gates: [],
      eggs: [{ x: 205, y: 304, t: 8 }],
      walkers: [{ kind: 'cat', closed: true, delay: 5.6, back: [1, 0], followers: 1, path: [[310, 134], [310, 252], [262, 302], [310, 352], [310, 470], [338, 470], [338, 134]] }],
      hand: { x: 200, y: 372 }, note: 'THIS ONE SAW THE CAT FIRST',
      hint: ['A DUCKLING FOLLOWS THE FIRST THING IT SEES.', 'TAP TO THROW BREAD. THE MOTHER GOES TO IT.'],
      script: [{ t: 0.1, x: 200, y: 372 }],
    },
    {
      name: 'THE GATE', time: 30, need: 2, pond: POND, mother: MOTHER,
      walls: [VT(60, 172, 290), VT(180, 172, 290), HZ(57, 100, 175), HZ(140, 183, 175), [268, 76, 84, 40, 'barn']],
      gates: [{ r: [100, 172, 40, 6] }],
      eggs: [{ x: 120, y: 222, t: 3 }, { x: 262, y: 468, t: 7 }],
      walkers: [{ kind: 'cat', closed: false, start: 276, dir: -1, path: [[40, 142], [316, 142], [316, 520]] }],
      hand: { g: 0 },
      hint: ["IT CAN'T SEE THROUGH A SHUT GATE.", 'TAP A GATE TO SHUT OR OPEN IT.'],
      script: [{ t: 0.1, g: 0 }, { t: 0.5, x: 120, y: 284 }, { t: 6.5, x: 205, y: 440 }],
    },
    {
      name: 'THE MOWER', time: 26, need: 2, pond: POND, mother: MOTHER,
      walls: [[268, 76, 84, 40, 'barn']],
      gates: [],
      eggs: [{ x: 110, y: 262, t: 7 }, { x: 250, y: 398, t: 10.6 }],
      walkers: [{ kind: 'mow', closed: false, path: [[50, 330], [310, 330]] }],
      hint: ['IF IT SEES TWO, IT FOLLOWS THE NEAREST.', 'THE DASHED LINE SHOWS WHO IT WOULD FOLLOW NOW.'],
      script: [{ t: 0.1, x: 150, y: 300 }, { t: 7.1, x: 235, y: 372 }],
    },
    {
      name: 'TURN THE CAT', time: 40, need: 2, pond: POND, mother: MOTHER,
      walls: [HZ(211, 262, 250), HZ(302, 353, 250), VT(214, 247, 373), HZ(211, 353, 370), VT(350, 247, 373), [8, 76, 84, 36, 'barn']],
      gates: [{ r: [262, 247, 40, 6] }],
      eggs: [{ x: 120, y: 478, t: 5 }, { x: 282, y: 322, t: 6 }],
      walkers: [{ kind: 'mow', closed: false, path: [[44, 425], [186, 425]] }, { kind: 'cat', closed: false, path: [[60, 130], [60, 200], [282, 200], [282, 292]] }],
      hint: ['THE CAT TURNS ROUND AT A SHUT GATE.', 'THE MOTHER CANNOT PASS ONE EITHER.'],
      script: [{ t: 0.1, g: 0 }, { t: 5.2, x: 282, y: 284 }, { t: 14.6, g: 0 }],
    },
    {
      name: 'THE WHOLE YARD', time: 55, need: 4, pond: POND, mother: MOTHER,
      walls: [
        VT(40, 173, 293), VT(160, 173, 293), HZ(37, 80, 176), HZ(120, 163, 176), HZ(37, 163, 290),
        HZ(229, 272, 420), HZ(312, 355, 420), VT(232, 417, 533), HZ(229, 355, 530), VT(352, 417, 533),
        [268, 76, 84, 40, 'barn'],
      ],
      gates: [{ r: [80, 173, 40, 6] }, { r: [272, 417, 40, 6] }],
      eggs: [{ x: 190, y: 470, t: 3 }, { x: 100, y: 226, t: 6.5 }, { x: 120, y: 398, t: 9 }, { x: 236, y: 262, t: 14 }, { x: 292, y: 480, t: 18 }],
      walkers: [{ kind: 'mow', closed: false, path: [[50, 330], [250, 330]] }, { kind: 'cat', closed: false, start: 302, dir: -1, path: [[30, 148], [332, 148], [332, 380], [292, 380], [292, 450]] }],
      hint: ['FIVE EGGS, ONE CAT, ONE MOWER, TWO GATES.', 'FOUR BEHIND THE MOTHER IS ENOUGH.'],
      script: [{ t: 0.1, g: 0 }, { t: 0.4, g: 1 }, { t: 0.7, x: 155, y: 478 }, { t: 3.3, x: 140, y: 424 }, { t: 9.3, x: 198, y: 292 }, { t: 14.3, x: 100, y: 150 }, { t: 20.6, g: 0 }, { t: 21.6, x: 292, y: 392 }, { t: 30.2, g: 1 }, { t: 30.5, x: 292, y: 446 }],
    },
  ];

  // ---------- geometry ----------
  // does the segment a-b touch the rectangle? (Liang-Barsky); returns where it enters (0..1), or 2 when it misses
  function segRectT(ax, ay, bx, by, rx, ry, rw, rh) {
    const dx = bx - ax, dy = by - ay;
    let t0 = 0, t1 = 1, p, q, r;
    p = -dx; q = ax - rx;
    if (p === 0) { if (q < 0) return 2; } else { r = q / p; if (p < 0) { if (r > t1) return 2; if (r > t0) t0 = r; } else { if (r < t0) return 2; if (r < t1) t1 = r; } }
    p = dx; q = rx + rw - ax;
    if (p === 0) { if (q < 0) return 2; } else { r = q / p; if (p < 0) { if (r > t1) return 2; if (r > t0) t0 = r; } else { if (r < t0) return 2; if (r < t1) t1 = r; } }
    p = -dy; q = ay - ry;
    if (p === 0) { if (q < 0) return 2; } else { r = q / p; if (p < 0) { if (r > t1) return 2; if (r > t0) t0 = r; } else { if (r < t0) return 2; if (r < t1) t1 = r; } }
    p = dy; q = ry + rh - ay;
    if (p === 0) { if (q < 0) return 2; } else { r = q / p; if (p < 0) { if (r > t1) return 2; if (r > t0) t0 = r; } else { if (r < t0) return 2; if (r < t1) t1 = r; } }
    return t0;
  }
  function distRect(x, y, r) { const dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - y, 0, y - r.y - r.h); return hyp(dx, dy); }

  // a walker's way: the corner points, as stretches with their lengths
  function wayOf(pts, closed) {
    const seg = [], n = pts.length, m = closed ? n : n - 1;
    let len = 0;
    for (let i = 0; i < m; i++) { const a = pts[i], b = pts[(i + 1) % n], d = hyp(b[0] - a[0], b[1] - a[1]); seg.push({ a, b, d, s0: len }); len += d; }
    return { seg, len, closed, pts };
  }
  function wayAt(w, s) {
    if (w.closed) s = ((s % w.len) + w.len) % w.len; else s = clamp(s, 0, w.len);
    for (let i = 0; i < w.seg.length; i++) { const g = w.seg[i]; if (s <= g.s0 + g.d) { const u = g.d ? (s - g.s0) / g.d : 0; return { x: g.a[0] + (g.b[0] - g.a[0]) * u, y: g.a[1] + (g.b[1] - g.a[1]) * u }; } }
    const g = w.seg[w.seg.length - 1];
    return { x: g.b[0], y: g.b[1] };
  }

  // ---------- the rules ----------
  class Sim {
    constructor(L) {
      this.L = L; this.t = 0; this.phase = 'play'; this.over = false; this.endIn = -1; this.homeT = 0; this.playT = 0;
      this.ev = []; this.result = null; this.taps = 0; this.grids = {}; this.skip = false;
      this.walls = L.walls.map((r) => ({ x: r[0], y: r[1], w: r[2], h: r[3], kind: r[4] || 'hedge' }));
      this.gates = (L.gates || []).map((g, i) => ({ id: i, x: g.r[0], y: g.r[1], w: g.r[2], h: g.r[3], cx: g.r[0] + g.r[2] / 2, cy: g.r[1] + g.r[3] / 2, open: g.open !== false, deny: 0 }));
      const m = L.mother, bl = hyp(m.back[0], m.back[1]), bx = m.back[0] / bl, by = m.back[1] / bl;
      this.mom = { kind: 'mom', x: m.x, y: m.y, fx: -bx, fy: -by, r: 11, path: [], bread: null, goal: null, eat: 0, replan: 0, key: '', trail: [], line: [], moving: false };
      this.seedTrail(this.mom, bx, by);
      this.walkers = L.walkers.map((w) => {
        const way = wayOf(w.path, !!w.closed), s = w.start || 0, dir = w.dir || 1, p = wayAt(way, s), q = wayAt(way, s + dir * 4);
        const d = hyp(q.x - p.x, q.y - p.y) || 1;
        const o = { kind: w.kind, way, s, dir, delay: w.delay || 0, v: w.kind === 'cat' ? K.CAT : K.MOW, x: p.x, y: p.y, fx: (q.x - p.x) / d, fy: (q.y - p.y) / d, r: 10, trail: [], line: [], moving: false };
        if (w.back) this.seedTrail(o, w.back[0], w.back[1]); else this.seedTrail(o, -o.fx, -o.fy);
        return o;
      });
      this.ducks = L.eggs.map((e, i) => ({ kind: 'duck', id: i, nx: e.x, ny: e.y, x: e.x, y: e.y, fx: 0, fy: 1, r: 5, hatch: e.t, state: 'egg', head: null, saw: null, idx: -1, path: [], replan: 0, born: 0, chose: 0 }));
      // ducklings that chose the cat or the mower before the yard opened: they show the rule, and can be seen like any other
      this.walkers.forEach((o, i) => { for (let k = 0; k < (L.walkers[i].followers || 0); k++) { const q = this.slot(o, K.LEAD + (o.line.length + 1) * K.GAP); const d = { kind: 'duck', id: this.ducks.length, extra: true, nx: q.x, ny: q.y, x: q.x, y: q.y, fx: o.fx, fy: o.fy, r: 5, hatch: 0, state: 'line', head: o, saw: o.kind, idx: o.line.length, path: [], replan: 0, born: 0, chose: 0 }; o.line.push(d); this.ducks.push(d); } });
    }

    // a line needs somewhere to stand before its head has walked anywhere: a short tail behind the head
    seedTrail(h, bx, by) { const len = 50 + K.GAP * (this.L.eggs.length + 2); for (let d = len; d >= 0; d -= 2) h.trail.push({ x: h.x + bx * d, y: h.y + by * d }); }
    pushTrail(h) { const tr = h.trail, q = tr[tr.length - 1]; if (hyp(h.x - q.x, h.y - q.y) >= 2) { tr.push({ x: h.x, y: h.y }); if (tr.length > 700) tr.splice(0, 200); } }
    // the place dist behind a head, along the way it came
    slot(h, dist) {
      const tr = h.trail;
      let px = h.x, py = h.y, left = dist;
      for (let i = tr.length - 1; i >= 0; i--) {
        const q = tr[i], d = hyp(px - q.x, py - q.y);
        if (d >= left && d > 0) { const u = left / d; return { x: px + (q.x - px) * u, y: py + (q.y - py) * u }; }
        left -= d; px = q.x; py = q.y;
      }
      return { x: px, y: py };
    }

    // ----- what blocks sight and feet -----
    cut(ax, ay, bx, by) {                                   // is the straight line between two points blocked? (sight)
      for (let i = 0; i < this.walls.length; i++) { const r = this.walls[i]; if (segRectT(ax, ay, bx, by, r.x, r.y, r.w, r.h) <= 1) return true; }
      for (let i = 0; i < this.gates.length; i++) { const r = this.gates[i]; if (!r.open && segRectT(ax, ay, bx, by, r.x, r.y, r.w, r.h) <= 1) return true; }
      return false;
    }
    gateCut(ax, ay, bx, by) { for (let i = 0; i < this.gates.length; i++) { const r = this.gates[i]; if (!r.open && segRectT(ax, ay, bx, by, r.x - 2, r.y - 2, r.w + 4, r.h + 4) <= 1) return true; } return false; }
    free(x, y, rad) {                                       // can a body of this size stand here?
      if (x - rad < F.x0 || x + rad > F.x1 || y - rad < F.y0 || y + rad > F.y1) return false;
      for (let i = 0; i < this.walls.length; i++) if (distRect(x, y, this.walls[i]) < rad) return false;
      for (let i = 0; i < this.gates.length; i++) if (!this.gates[i].open && distRect(x, y, this.gates[i]) < rad) return false;
      return true;
    }
    gateKey() { let k = ''; for (let i = 0; i < this.gates.length; i++) k += this.gates[i].open ? '1' : '0'; return k; }
    grid(rad) {
      const key = rad + ':' + this.gateKey();
      let g = this.grids[key];
      if (!g) { g = new Uint8Array(GW * GH); for (let cy = 0; cy < GH; cy++) for (let cx = 0; cx < GW; cx++) g[cy * GW + cx] = this.free(cx * CELL + CELL / 2, cy * CELL + CELL / 2, rad) ? 0 : 1; this.grids[key] = g; }
      return g;
    }
    cellNear(g, x, y) {                                      // the free cell nearest a point (the point's own cell when free)
      const cx = clamp(Math.floor(x / CELL), 0, GW - 1), cy = clamp(Math.floor(y / CELL), 0, GH - 1);
      if (!g[cy * GW + cx]) return cy * GW + cx;
      let best = -1, bd = 1e9;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH || g[Y * GW + X]) continue;
        const d = hyp(X * CELL + CELL / 2 - x, Y * CELL + CELL / 2 - y); if (d < bd) { bd = d; best = Y * GW + X; }
      }
      return best;
    }
    clear(ax, ay, bx, by, rad) { const d = hyp(bx - ax, by - ay), n = Math.max(1, Math.ceil(d / 4)); for (let i = 1; i <= n; i++) { const u = i / n; if (!this.free(ax + (bx - ax) * u, ay + (by - ay) * u, rad - 0.75)) return false; } return true; }

    // the way on foot from one point to another (A* on the grid, then straightened). When the goal cannot be reached, the way to the nearest point that can.
    route(x0, y0, x1, y1, rad) {
      const g = this.grid(rad), a = this.cellNear(g, x0, y0), b = this.cellNear(g, x1, y1), N = GW * GH;
      if (a < 0 || b < 0) return [];
      if (!this.A) this.A = { gs: new Float32Array(N), from: new Int32Array(N), done: new Uint8Array(N), heap: [] };
      const { gs, from, done } = this.A, heap = this.A.heap; gs.fill(1e9); done.fill(0); heap.length = 0;
      const bx = b % GW, by = (b / GW) | 0;
      const h = (i) => { const dx = Math.abs((i % GW) - bx), dy = Math.abs(((i / GW) | 0) - by); return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy); };
      const push = (i, f) => { heap.push([f, i]); let c = heap.length - 1; while (c > 0) { const p = (c - 1) >> 1; if (heap[p][0] <= heap[c][0]) break; const tmp = heap[p]; heap[p] = heap[c]; heap[c] = tmp; c = p; } };
      const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let c = 0; for (;;) { const l = c * 2 + 1, r = l + 1; let m = c; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === c) break; const tmp = heap[m]; heap[m] = heap[c]; heap[c] = tmp; c = m; } } return top[1]; };
      gs[a] = 0; from[a] = -1; push(a, h(a));
      let best = a, bh = h(a), found = false;
      while (heap.length) {
        const c = pop(); if (done[c]) continue; done[c] = 1;
        if (c === b) { found = true; break; }
        const hc = h(c); if (hc < bh) { bh = hc; best = c; }
        const cx = c % GW, cy = (c / GW) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const X = cx + dx, Y = cy + dy; if (X < 0 || Y < 0 || X >= GW || Y >= GH) continue;
          const n = Y * GW + X; if (g[n] || done[n]) continue;
          if (dx && dy && (g[cy * GW + X] || g[Y * GW + cx])) continue;      // no cutting a corner
          const cost = gs[c] + (dx && dy ? Math.SQRT2 : 1);
          if (cost < gs[n]) { gs[n] = cost; from[n] = c; push(n, cost + h(n)); }
        }
      }
      const end = found ? b : best, cells = [];
      for (let c = end; c !== -1; c = from[c]) cells.push(c);
      cells.reverse();
      const pts = cells.map((c) => ({ x: (c % GW) * CELL + CELL / 2, y: ((c / GW) | 0) * CELL + CELL / 2 }));
      if (found && this.free(x1, y1, rad - 0.75)) { const lastC = pts[pts.length - 1]; if (hyp(lastC.x - x1, lastC.y - y1) <= CELL * 1.5) pts[pts.length - 1] = { x: x1, y: y1 }; else pts.push({ x: x1, y: y1 }); }
      pts[0] = { x: x0, y: y0 };
      const out = [];
      let i = 0;
      while (i < pts.length - 1) { let j = i + 1; while (j + 1 < pts.length && this.clear(pts[i].x, pts[i].y, pts[j + 1].x, pts[j + 1].y, rad)) j++; out.push(pts[j]); i = j; }
      return out;
    }
    walk(e, speed, dt) {                                     // step a body along its path; true when it moved
      let step = speed * dt, moved = false;
      while (step > 0 && e.path.length) {
        const q = e.path[0], dx = q.x - e.x, dy = q.y - e.y, d = hyp(dx, dy);
        if (d <= step) { e.x = q.x; e.y = q.y; e.path.shift(); step -= d; if (d > 0.01) { e.fx = dx / d; e.fy = dy / d; moved = true; } }
        else { e.x += dx / d * step; e.y += dy / d * step; e.fx = dx / d; e.fy = dy / d; step = 0; moved = true; }
      }
      return moved;
    }

    // ----- the two acts -----
    tap(x, y) {
      if (this.phase !== 'play') return null;
      let g = null, gd = K.REACH;
      this.gates.forEach((q) => { const d = hyp(x - q.cx, y - q.cy); if (d <= gd) { gd = d; g = q; } });
      if (g) { this.taps += 1; return this.toggle(g) ? 'gate' : 'deny'; }
      if (x < F.x0 || x > F.x1 || y < F.y0 || y > F.y1) return null;
      const grid = this.grid(RM), c = this.cellNear(grid, x, y); if (c < 0) return null;
      const p = this.free(x, y, RM) ? { x, y } : { x: (c % GW) * CELL + CELL / 2, y: ((c / GW) | 0) * CELL + CELL / 2 };
      const m = this.mom; m.bread = p; m.goal = p; m.eat = 0; m.replan = 0; this.taps += 1;
      this.ev.push({ k: 'bread', x: p.x, y: p.y });
      return 'bread';
    }
    bodies() { return [this.mom].concat(this.walkers, this.ducks.filter((d) => d.state !== 'egg')); }
    // is a line passing through this gate right now? (the way from a head back to the last one behind it)
    lineThrough(g) {
      return [this.mom].concat(this.walkers).some((h) => {
        if (!h.line.length) return false;
        let px = h.x, py = h.y, left = K.LEAD + h.line.length * K.GAP + 8;
        for (let i = h.trail.length - 1; i >= 0 && left > 0; i--) { const q = h.trail[i]; if (segRectT(px, py, q.x, q.y, g.x - 6, g.y - 6, g.w + 12, g.h + 12) <= 1) return true; left -= hyp(px - q.x, py - q.y); px = q.x; py = q.y; }
        return false;
      });
    }
    toggle(g) {
      if (g.open && (this.bodies().some((e) => distRect(e.x, e.y, g) < e.r + 5) || this.lineThrough(g))) { g.deny = 0.35; this.ev.push({ k: 'deny', x: g.cx, y: g.cy }); return false; }      // a gate does not shut on anybody
      g.open = !g.open; this.mom.replan = 0; this.ducks.forEach((d) => { d.replan = 0; });
      this.ev.push({ k: g.open ? 'open' : 'shut', x: g.cx, y: g.cy });
      return true;
    }

    // the nearest creature or machine a newborn at this nest can see now, or null
    sees(d) {
      let best = null, bd = K.VIEW;
      const look = (e, head, kind) => { const dist = hyp(e.x - d.nx, e.y - d.ny); if (dist <= bd && !this.cut(d.nx, d.ny, e.x, e.y)) { bd = dist; best = { e, head, kind }; } };
      look(this.mom, this.mom, 'mom');
      this.walkers.forEach((w) => look(w, w, w.kind));
      this.ducks.forEach((o) => { if (o !== d && (o.state === 'join' || o.state === 'line')) look(o, o.head, 'duck'); });
      return best;
    }
    count() {
      const own = this.ducks.filter((d) => !d.extra), n = own.length;
      let good = 0, cat = 0, mow = 0, pending = 0;
      own.forEach((d) => { if (!d.head) pending += 1; else if (d.head === this.mom) good += 1; else if (d.head.kind === 'cat') cat += 1; else mow += 1; });
      return { n, good, cat, mow, pending, bad: cat + mow, need: this.L.need };
    }

    step(dt) {
      this.t += dt;
      const play = this.phase === 'play', m = this.mom;
      this.gates.forEach((g) => { if (g.deny > 0) g.deny -= dt; });
      // eggs hatch; a newborn looks until it sees somebody
      if (play) this.ducks.forEach((d) => {
        if (d.state === 'egg' && this.t >= d.hatch) { d.state = 'look'; d.born = this.t; this.ev.push({ k: 'hatch', x: d.nx, y: d.ny }); }
        if (d.state === 'look') {
          const s = this.sees(d);
          if (s) { d.state = 'join'; d.head = s.head; d.saw = s.kind; d.chose = this.t; d.idx = s.head.line.length; s.head.line.push(d); d.replan = 0; this.ev.push({ k: s.head === m ? 'good' : 'bad', x: d.nx, y: d.ny, sx: s.e.x, sy: s.e.y, who: s.head.kind }); }
        }
      });
      // the mother: to the bread, or home
      m.moving = false;
      if (m.eat > 0) { m.eat -= dt; if (m.eat <= 0) { m.bread = null; m.goal = null; this.ev.push({ k: 'ate', x: m.x, y: m.y }); } }
      else if (m.goal) {
        const key = this.gateKey();
        m.replan -= dt;
        if (m.replan <= 0 || key !== m.key) { m.path = this.route(m.x, m.y, m.goal.x, m.goal.y, RM); m.key = key; m.replan = 0.5; }
        m.moving = this.walk(m, play ? K.MOM : K.MOM * K.HURRY, dt);
        if (m.moving) this.pushTrail(m);
        if (!m.path.length && hyp(m.goal.x - m.x, m.goal.y - m.y) < 3) { if (m.bread) m.eat = K.EAT; else m.goal = null; }
      }
      // the cat and the mower keep to their ways; a shut gate turns them round
      this.walkers.forEach((w) => {
        w.moving = false;
        if (this.t < w.delay) return;
        let a = wayAt(w.way, w.s + w.dir * 14);
        if (this.gateCut(w.x, w.y, a.x, a.y)) { w.dir = -w.dir; a = wayAt(w.way, w.s + w.dir * 14); if (this.gateCut(w.x, w.y, a.x, a.y)) return; }      // shut in on both sides: it stands
        let s = w.s + w.dir * w.v * dt;
        if (!w.way.closed) { if (s > w.way.len) { s = 2 * w.way.len - s; w.dir = -1; } else if (s < 0) { s = -s; w.dir = 1; } } else s = ((s % w.way.len) + w.way.len) % w.way.len;
        const q = wayAt(w.way, s), dx = q.x - w.x, dy = q.y - w.y, d = hyp(dx, dy);
        if (d > 0.001) { w.fx = dx / d; w.fy = dy / d; }
        w.s = s; w.x = q.x; w.y = q.y; w.moving = true; this.pushTrail(w);
      });
      // ducklings run to their place behind whoever they chose, then keep it
      this.ducks.forEach((d) => {
        if (d.state !== 'join' && d.state !== 'line') return;
        const sl = this.slot(d.head, K.LEAD + (d.idx + 1) * K.GAP);
        if (d.state === 'join') {
          d.replan -= dt;
          if (d.replan <= 0) { d.path = this.route(d.x, d.y, sl.x, sl.y, RD); d.replan = 0.3; }
          this.walk(d, K.JOIN, dt);
          if (hyp(sl.x - d.x, sl.y - d.y) < 6) d.state = 'line';
        } else {
          const dx = sl.x - d.x, dy = sl.y - d.y, dist = hyp(dx, dy), stepLen = Math.min(dist, K.JOIN * dt);
          if (dist > 0.05) { d.x += dx / dist * stepLen; d.y += dy / dist * stepLen; if (dist > 0.6) { d.fx = dx / dist; d.fy = dy / dist; } }
        }
      });
      // when a yard ends
      if (play) {
        const c = this.count();
        if (this.t >= this.L.time) this.goHome();
        else {
          const wait = c.pending === 0 ? K.DONE : c.bad > c.n - c.need ? K.DOOMED : -1;
          if (wait < 0) this.endIn = -1;
          else { if (this.endIn < 0) this.endIn = wait; this.endIn -= dt; if (this.endIn <= 0) this.goHome(); }
        }
      } else if (!this.over) {
        this.homeT += dt;
        const r = this.result;
        if (this.skip || this.homeT >= (r.pass ? K.HOME : K.HOMEFAIL) || (r.pass && !m.goal && this.homeT >= 1.2)) { this.over = true; this.ev.push({ k: r.pass ? 'won' : 'lost' }); }
      }
    }
    goHome() {
      const c = this.count(), m = this.mom, p = this.L.pond;
      this.phase = 'home'; this.playT = this.t;
      this.result = { n: c.n, good: c.good, cat: c.cat, mow: c.mow, alone: c.pending, need: c.need, pass: c.good >= c.need, perfect: c.good === c.n };
      this.gates.forEach((g) => { g.open = true; });      // evening: the gates stand open and everybody goes home
      m.bread = null; m.eat = 0; m.goal = { x: p.x + 8, y: p.y }; m.replan = 0;
      this.ev.push({ k: 'home' });
    }
    // the edge of what a newborn at this nest would see, as a ring of points (for drawing only)
    fan(d) {
      const pts = [];
      for (let i = 0; i < 72; i++) {
        const a = i / 72 * TAU, bx = d.nx + Math.cos(a) * K.VIEW, by = d.ny + Math.sin(a) * K.VIEW;
        let t = 1;
        this.walls.forEach((r) => { const u = segRectT(d.nx, d.ny, bx, by, r.x, r.y, r.w, r.h); if (u < t) t = u; });
        this.gates.forEach((r) => { if (r.open) return; const u = segRectT(d.nx, d.ny, bx, by, r.x, r.y, r.w, r.h); if (u < t) t = u; });
        pts.push({ x: d.nx + (bx - d.nx) * t, y: d.ny + (by - d.ny) * t });
      }
      return pts;
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { K, F, LEVELS, Sim, distRect };
  if (typeof window === 'undefined' || !window.Studio) return;

  // =====================================================================================================
  // the page: input, sound, plain-shape drawing, the hooks for the test tools
  // =====================================================================================================
  const S = window.Studio, RES = 2;
  S.defineSfx('bread', [{ type: 'sine', f0: 620, f1: 420, at: 0, dur: 0.07, vol: 0.1 }]);
  S.defineSfx('ate', [{ type: 'square', f0: 300, f1: 240, at: 0, dur: 0.05, vol: 0.06 }, { type: 'square', f0: 330, f1: 250, at: 0.08, dur: 0.06, vol: 0.06 }]);
  S.defineSfx('shut', [{ type: 'noise', at: 0, dur: 0.05, vol: 0.14 }, { type: 'triangle', f0: 190, f1: 140, at: 0.01, dur: 0.09, vol: 0.12 }]);
  S.defineSfx('open', [{ type: 'triangle', f0: 240, f1: 330, at: 0, dur: 0.09, vol: 0.1 }]);
  S.defineSfx('deny', [{ type: 'square', f0: 150, f1: 120, at: 0, dur: 0.1, vol: 0.07 }]);
  S.defineSfx('hatch', [{ type: 'noise', at: 0, dur: 0.04, vol: 0.14 }, { type: 'sine', f0: 1500, f1: 1900, at: 0.05, dur: 0.07, vol: 0.09 }]);
  S.defineSfx('good', [{ type: 'sine', f0: 880, f1: 880, at: 0, dur: 0.09, vol: 0.11 }, { type: 'sine', f0: 1320, f1: 1320, at: 0.09, dur: 0.16, vol: 0.11 }]);
  S.defineSfx('bad', [{ type: 'sawtooth', f0: 330, f1: 300, at: 0, dur: 0.12, vol: 0.09 }, { type: 'sawtooth', f0: 220, f1: 160, at: 0.13, dur: 0.22, vol: 0.1 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'triangle', f0: 392, f1: 370, at: 0, dur: 0.2, vol: 0.1 }, { type: 'triangle', f0: 294, f1: 262, at: 0.22, dur: 0.4, vol: 0.1 }]);

  const C = {
    out: '#6f8f66', yard: '#a9c796', lane: '#bcd6a8', hedge: '#35613a', hedgeTop: '#4b7d4c', barn: '#b4573f', barnRoof: '#8f3f2d',
    pond: '#74bfe8', pondRim: '#c9e9fa', ink: '#18301c', paper: '#f4f0e2', soft: '#5d7a5f', gate: '#f0a81e', gateDark: '#9a6406',
    nest: '#8a683a', straw: '#dcbd7e', egg: '#fffaf0', duck: '#ffd43b', beak: '#f08a1c', mom: '#ffffff', cat: '#2a2a33', mow: '#e2483d',
    good: '#16833a', bad: '#d6372c', bread: '#c98f4a',
  };
  const params = new URLSearchParams(window.location.search);
  let current = null, levelIndex = 0;

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      this.OY = Math.floor(clamp((this.H - 640) / 2, 0, 80));      // on a tall phone the yard sits a little lower
      if (S.fixed) levelIndex = params.get('level') !== null ? clamp(parseInt(params.get('level'), 10) - 1, 0, LEVELS.length - 1) : (S.seed - 1) % LEVELS.length;
      if (!window.__fsHooked) { window.__fsHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.li = levelIndex; this.L = LEVELS[this.li]; this.sim = new Sim(this.L);
      this.armed = S.fixed;                                          // in play the clock starts with the first tap
      this.state = 'playing'; this.endT = 0; this.clock = 0; this.fx = []; this.fans = {}; this.skip = true;
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.registerTools();
      S.bindInput(this);
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), sim = this.sim;
      S.input.update();
      this.clock += dt;
      this.fx = this.fx.filter((f) => (f.t += dt) < f.life);
      const pressed = S.input.pressed && !(this.skip && !S.fixed && S.input.down && this.clock < 0.25);      // the tap that restarted the yard is not a tap in the new one
      if (!S.input.down) this.skip = false;
      const x = S.input.x / RES, y = S.input.y / RES - this.OY;
      if (this.state !== 'playing') {
        this.endT += dt; sim.step(dt); this.sounds();
        if (this.endT > 0.9 && pressed) { if (this.state === 'won') levelIndex = (this.li + 1) % LEVELS.length; this.scene.restart(); }
        return;
      }
      if (pressed) {
        if (!S.fixed && S.input.y / RES < 66 && x > 268) { this.scene.restart(); return; }      // the RETRY corner
        if (sim.phase === 'home') sim.skip = true;      // a tap skips the walk home
        const what = sim.tap(x, y);
        if (what) this.armed = true;
      }
      if (this.armed) sim.step(dt);
      this.sounds();
      if (sim.over) { this.state = sim.result.pass ? 'won' : 'lost'; this.endT = 0; }
    }

    // turn what the rules report into sound and small marks
    sounds() {
      const ev = this.sim.ev;
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.k === 'bread') { S.sfx('bread'); this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.35, col: C.bread }); }
        else if (e.k === 'ate') S.sfx('ate');
        else if (e.k === 'shut' || e.k === 'open') { S.sfx(e.k); this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.3, col: C.gate }); }
        else if (e.k === 'deny') S.sfx('deny');
        else if (e.k === 'hatch') { S.sfx('hatch'); this.fx.push({ k: 'ring', x: e.x, y: e.y, t: 0, life: 0.45, col: '#ffffff' }); }
        else if (e.k === 'good' || e.k === 'bad') { S.sfx(e.k); this.fx.push({ k: e.k, x: e.x, y: e.y, sx: e.sx, sy: e.sy, t: 0, life: 1.3 }); }
        else if (e.k === 'won' || e.k === 'lost') S.sfx(e.k);
      }
      ev.length = 0;
    }

    // ---------- hooks for the test tools ----------
    registerTools() {
      const self = this;
      // the intended player follows the yard's script: one tap per step, a frame apart
      const scripted = (pick) => {
        let i = 0, up = true;
        return () => {
          const sim = self.sim, sc = pick(self.L.script);
          if (self.state !== 'playing' || !up) { up = true; return { down: false }; }
          const s = sc[i];
          if (!s || sim.t < s.t) return { down: false };
          i += 1; up = false;
          const g = s.g !== undefined ? sim.gates[s.g] : null;
          return { down: true, x: (g ? g.cx : s.x) * RES, y: ((g ? g.cy : s.y) + self.OY) * RES };
        };
      };
      S.registerApi({
        observe: () => { const sim = this.sim, c = sim.count(); return { t: sim.t, level: this.li + 1, phase: sim.phase, count: c, mom: { x: Math.round(sim.mom.x), y: Math.round(sim.mom.y) }, gates: sim.gates.map((g) => g.open), ducks: sim.ducks.map((d) => ({ state: d.state, with: d.head ? d.head.kind : null, saw: d.saw })) }; },
        status: () => { const c = this.sim.count(); return { state: this.state, score: c.good * 10 + (this.state === 'won' ? 100 : 0), time: this.sim.t }; },
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: scripted((s) => s), showcase: scripted((s) => s), nogate: scripted((s) => s.filter((q) => q.g === undefined)), nobread: scripted((s) => s.filter((q) => q.g !== undefined)) },
      });
      S.api.sim = () => this.sim;
      S.api.levels = LEVELS.length;
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const sim = this.sim, L = this.L, H = this.H, OY = this.OY, t = this.clock, m = sim.mom, now = sim.phase === 'play' ? sim.t : sim.playT;
      const txt = (str, x, y, font, col, align) => { ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.fillText(str, x, y); };
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.textBaseline = 'alphabetic'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.fillStyle = C.out; ctx.fillRect(-10, -10, 380, H + 20);
      ctx.translate(0, OY);
      // the yard, the pond, the ways the cat and the mower keep to
      ctx.fillStyle = C.yard; ctx.fillRect(F.x0, F.y0, F.x1 - F.x0, F.y1 - F.y0);
      sim.walkers.forEach((w) => {
        const pts = w.way.pts;
        if (w.kind === 'mow') { ctx.strokeStyle = C.lane; ctx.lineWidth = 22; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.stroke(); }
        ctx.strokeStyle = w.kind === 'cat' ? 'rgba(42,42,51,0.34)' : 'rgba(226,72,61,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([2, 7]);
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); if (w.way.closed) ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
      });
      const P = L.pond;
      ctx.fillStyle = C.pondRim; ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx + 3, P.ry + 3, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = C.pond; ctx.beginPath(); ctx.ellipse(P.x, P.y, P.rx, P.ry, 0, 0, TAU); ctx.fill();
      txt('POND', P.x, P.y + P.ry - 8, 'bold 9px monospace', 'rgba(24,48,28,0.45)');
      // what each newborn would see: a pale fan around every nest whose duckling has not chosen yet
      const key = sim.gateKey();
      sim.ducks.forEach((d) => {
        if (d.head) return;
        const fk = d.id + ':' + key, pts = this.fans[fk] || (this.fans[fk] = sim.fan(d));
        const soon = d.state === 'look' ? 1 : clamp(1 - (d.hatch - now) / 8, 0.25, 1);
        ctx.fillStyle = `rgba(255,255,255,${0.1 + 0.2 * soon + (d.state === 'look' ? 0.06 * Math.sin(t * 6) : 0)})`;
        ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.35 + 0.4 * soon})`; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.stroke(); ctx.setLineDash([]);
      });
      // hedges, the barn, gates
      sim.walls.forEach((r) => {
        if (r.kind === 'barn') { ctx.fillStyle = C.barn; ctx.fillRect(r.x, r.y, r.w, r.h); ctx.fillStyle = C.barnRoof; ctx.fillRect(r.x, r.y + r.h / 2 - 2, r.w, 4); txt('BARN', r.x + r.w / 2, r.y + r.h - 6, 'bold 9px monospace', 'rgba(255,255,255,0.75)'); return; }
        ctx.fillStyle = C.hedge; ctx.fillRect(r.x - 1, r.y - 1, r.w + 2, r.h + 2); ctx.fillStyle = C.hedgeTop; ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
      });
      sim.gates.forEach((g) => {
        const horiz = g.w >= g.h, sh = g.deny > 0 ? Math.sin(t * 60) * 2 : 0;
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.strokeStyle = `rgba(255,255,255,${0.6 + 0.25 * Math.sin(t * 3 + g.id)})`; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(g.cx, g.cy, K.REACH, 0, TAU); ctx.fill(); ctx.stroke();      // the ring: a tap inside it works the gate
        ctx.fillStyle = C.gateDark;
        if (horiz) { ctx.fillRect(g.x - 3, g.y - 3, 6, g.h + 6); ctx.fillRect(g.x + g.w - 3, g.y - 3, 6, g.h + 6); } else { ctx.fillRect(g.x - 3, g.y - 3, g.w + 6, 6); ctx.fillRect(g.x - 3, g.y + g.h - 3, g.w + 6, 6); }      // the posts
        if (!g.open) { ctx.fillStyle = C.gateDark; ctx.fillRect(g.x - 1 + sh, g.y - 2, g.w + 2, g.h + 4); ctx.fillStyle = C.gate; ctx.fillRect(g.x + sh, g.y - 1, g.w, g.h + 2); }
        else {
          // open: the leaf stands swung aside, and a dotted line shows where it would shut
          ctx.fillStyle = C.gate;
          if (horiz) ctx.fillRect(g.x - 3 + sh, g.y - g.w * 0.62, 5, g.w * 0.62); else ctx.fillRect(g.x - g.h * 0.62, g.y - 3 + sh, g.h * 0.62, 5);
          ctx.strokeStyle = 'rgba(154,100,6,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]); ctx.beginPath(); if (horiz) { ctx.moveTo(g.x, g.cy); ctx.lineTo(g.x + g.w, g.cy); } else { ctx.moveTo(g.cx, g.y); ctx.lineTo(g.cx, g.y + g.h); } ctx.stroke(); ctx.setLineDash([]);
        }
      });
      // the bread and the way the mother will take to it
      if (m.bread && sim.phase === 'play') {
        if (m.path.length) { ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2; ctx.setLineDash([1, 6]); ctx.beginPath(); ctx.moveTo(m.x, m.y); m.path.forEach((p) => ctx.lineTo(p.x, p.y)); ctx.stroke(); ctx.setLineDash([]); }
        ctx.fillStyle = '#7a5326'; ctx.beginPath(); ctx.arc(m.bread.x, m.bread.y, 5.5, 0, TAU); ctx.fill(); ctx.fillStyle = C.bread; ctx.beginPath(); ctx.arc(m.bread.x, m.bread.y, 4, 0, TAU); ctx.fill();
      }
      // nests, eggs and their clocks
      sim.ducks.forEach((d) => {
        if (d.extra) return;
        ctx.fillStyle = C.nest; ctx.beginPath(); ctx.arc(d.nx, d.ny, 12, 0, TAU); ctx.fill(); ctx.fillStyle = C.straw; ctx.beginPath(); ctx.arc(d.nx, d.ny, 9, 0, TAU); ctx.fill();
        if (d.state !== 'egg') return;
        const left = Math.max(0, d.hatch - now), wob = left < 2.5 ? Math.sin(t * 28) * (2.5 - left) * 0.9 : 0;
        ctx.fillStyle = '#7b6a4a'; ctx.beginPath(); ctx.ellipse(d.nx + wob, d.ny, 6.6, 8.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = C.egg; ctx.beginPath(); ctx.ellipse(d.nx + wob, d.ny, 5.4, 7, 0, 0, TAU); ctx.fill();
        if (left < 2.5) { ctx.strokeStyle = '#7b6a4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.nx + wob - 3, d.ny - 1); ctx.lineTo(d.nx + wob - 1, d.ny + 2); ctx.lineTo(d.nx + wob + 1, d.ny - 1); ctx.lineTo(d.nx + wob + 3, d.ny + 2); ctx.stroke(); }
        // the clock: a ring that runs out, and the seconds
        const total = Math.max(d.hatch, 0.01), urgent = left < 3;
        ctx.strokeStyle = 'rgba(24,48,28,0.25)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d.nx, d.ny, 16, 0, TAU); ctx.stroke();
        ctx.strokeStyle = urgent ? C.bad : C.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(d.nx, d.ny, 16, -TAU / 4, -TAU / 4 + TAU * (left / total)); ctx.stroke();
        const lab = String(Math.ceil(left)), ly = d.ny - 22;
        ctx.fillStyle = urgent ? C.bad : C.ink; ctx.beginPath(); ctx.arc(d.nx, ly - 4, 9, 0, TAU); ctx.fill(); txt(lab, d.nx, ly, 'bold 12px monospace', '#ffffff');
      });
      // who each waiting newborn (or egg about to hatch) would follow if it looked now
      sim.ducks.forEach((d) => {
        if (d.head || sim.phase !== 'play') return;
        const s = sim.sees(d); if (!s) return;
        const good = s.head === m, strong = d.state === 'look' || d.hatch - sim.t < 3;
        ctx.strokeStyle = good ? C.good : C.bad; ctx.globalAlpha = strong ? 0.95 : 0.5; ctx.lineWidth = strong ? 2.5 : 1.5; ctx.setLineDash([5, 5]); ctx.lineDashOffset = -t * 20;
        ctx.beginPath(); ctx.moveTo(d.nx, d.ny); ctx.lineTo(s.e.x, s.e.y); ctx.stroke(); ctx.setLineDash([]); ctx.lineDashOffset = 0; ctx.globalAlpha = 1;
      });
      // ducklings
      const duckling = (x, y, fx, fy, ring) => {
        if (ring) { ctx.strokeStyle = ring; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 9.5, 0, TAU); ctx.stroke(); }
        ctx.fillStyle = '#8a6a12'; ctx.beginPath(); ctx.arc(x, y, 7, 0, TAU); ctx.arc(x + fx * 5, y + fy * 5, 5, 0, TAU); ctx.fill(); ctx.fillStyle = C.duck; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill();
        ctx.fillStyle = C.duck; ctx.beginPath(); ctx.arc(x + fx * 5, y + fy * 5, 4, 0, TAU); ctx.fill(); ctx.fillStyle = C.beak; ctx.beginPath(); ctx.arc(x + fx * 9, y + fy * 9, 2, 0, TAU); ctx.fill();
      };
      sim.ducks.forEach((d) => {
        if (d.state === 'egg') return;
        if (d.state === 'look') {
          const a = t * 3.2 + d.id; duckling(d.x, d.y, Math.cos(a), Math.sin(a) * 0.9, null);      // it looks round
          ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(d.nx, d.ny - 22, 9, 0, TAU); ctx.fill(); txt('?', d.nx, d.ny - 18, 'bold 13px monospace', C.ink);
          return;
        }
        duckling(d.x, d.y, d.fx, d.fy, d.head === m ? null : C.bad);
      });
      // the mower, the cat, the mother
      sim.walkers.forEach((w) => {
        const a = Math.atan2(w.fy, w.fx);
        ctx.save(); ctx.translate(w.x, w.y); ctx.rotate(a);
        if (w.kind === 'mow') {
          ctx.fillStyle = '#7d1f18'; ctx.fillRect(-12, -10, 24, 20); ctx.fillStyle = C.mow; ctx.fillRect(-11, -9, 22, 18);
          ctx.fillStyle = '#2b2b2b'; ctx.fillRect(-9, -12, 7, 3); ctx.fillRect(-9, 9, 7, 3); ctx.fillStyle = '#ffd9d5'; ctx.fillRect(4, -5, 4, 10);
        } else if (!w.moving && sim.t < w.delay) {
          ctx.rotate(-a); ctx.fillStyle = C.cat; ctx.beginPath(); ctx.arc(0, 0, 10, 0, TAU); ctx.fill(); ctx.strokeStyle = '#55556a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 6, 0.4, 4.6); ctx.stroke();      // asleep, curled up
        } else {
          ctx.strokeStyle = C.cat; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.quadraticCurveTo(-18, Math.sin(t * 7) * 5, -21, Math.sin(t * 7 + 1) * 6); ctx.stroke();      // tail
          ctx.fillStyle = C.cat; ctx.beginPath(); ctx.ellipse(0, 0, 12, 7.5, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(11, 0, 6.2, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.moveTo(9, -5); ctx.lineTo(13, -11); ctx.lineTo(15, -4); ctx.fill(); ctx.beginPath(); ctx.moveTo(9, 5); ctx.lineTo(13, 11); ctx.lineTo(15, 4); ctx.fill();      // ears
          ctx.fillStyle = '#d7e36a'; ctx.fillRect(13, -3, 2, 2); ctx.fillRect(13, 1, 2, 2);
        }
        ctx.restore();
        if (w.kind === 'cat' && sim.t < w.delay) txt('Zz', w.x + 13, w.y - 9 + Math.sin(t * 2) * 2, 'bold 11px monospace', C.ink, 'left');
      });
      {
        const a = Math.atan2(m.fy, m.fx), bob = m.moving ? Math.sin(t * 14) * 0.12 : 0;
        ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(a + bob);
        ctx.fillStyle = '#6b7780'; ctx.beginPath(); ctx.ellipse(-1, 0, 13.5, 10.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = C.mom; ctx.beginPath(); ctx.ellipse(-1, 0, 12, 9, 0, 0, TAU); ctx.fill();
        ctx.fillStyle = '#6b7780'; ctx.beginPath(); ctx.arc(10, 0, 7, 0, TAU); ctx.fill(); ctx.fillStyle = C.mom; ctx.beginPath(); ctx.arc(10, 0, 5.8, 0, TAU); ctx.fill();
        ctx.fillStyle = C.beak; ctx.beginPath(); ctx.moveTo(14.5, -3); ctx.lineTo(21, 0); ctx.lineTo(14.5, 3); ctx.fill();
        ctx.fillStyle = C.ink; ctx.fillRect(10, -4, 2, 2); ctx.fillRect(10, 2, 2, 2);
        ctx.restore();
      }
      // marks: a heart where a duckling chose its mother, a red mark where it chose wrong
      this.fx.forEach((f) => {
        const u = f.t / f.life;
        if (f.k === 'ring') { ctx.strokeStyle = f.col; ctx.globalAlpha = 1 - u; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(f.x, f.y, 6 + u * 20, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; return; }
        const good = f.k === 'good', y = f.y - 26 - u * 14;
        ctx.globalAlpha = clamp(2.2 - u * 2.2, 0, 1);
        ctx.strokeStyle = good ? C.good : C.bad; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.sx, f.sy); ctx.stroke();
        if (good) { ctx.fillStyle = '#e8365d'; ctx.beginPath(); ctx.arc(f.x - 4, y - 3, 5, 0, TAU); ctx.arc(f.x + 4, y - 3, 5, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(f.x - 8.6, y - 0.5); ctx.lineTo(f.x, y + 9); ctx.lineTo(f.x + 8.6, y - 0.5); ctx.fill(); }
        else { ctx.fillStyle = C.bad; ctx.beginPath(); ctx.arc(f.x, y, 10, 0, TAU); ctx.fill(); txt('!', f.x, y + 5, 'bold 14px monospace', '#ffffff'); }
        ctx.globalAlpha = 1;
      });
      // before the first tap: where to tap
      if (!this.armed && this.state === 'playing') {
        if (L.note) { const w0 = sim.walkers[0], tw = L.note.length * 6.1 + 12; ctx.fillStyle = 'rgba(24,48,28,0.86)'; ctx.fillRect(w0.x - 16 - tw, w0.y - 9, tw, 17); txt(L.note, w0.x - 22, w0.y + 4, 'bold 10px monospace', '#ffffff', 'right'); }
        const hd = L.hand, hx = hd ? (hd.g !== undefined ? sim.gates[hd.g].cx : hd.x) : null, hy = hd ? (hd.g !== undefined ? sim.gates[hd.g].cy : hd.y) : null;
        if (hd) { const p = (t * 1.2) % 1; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.globalAlpha = 1 - p; ctx.beginPath(); ctx.arc(hx, hy, 8 + p * 20, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(hx, hy, 6, 0, TAU); ctx.fill(); ctx.fillStyle = C.ink; ctx.fillRect(hx - 15, hy + 14, 30, 15); txt('TAP', hx, hy + 25, 'bold 11px monospace', '#ffffff'); }
      }
      // the two lines under the yard
      ctx.fillStyle = C.ink; ctx.fillRect(0, F.y1 + 2, 360, 640 - F.y1 + 200);
      (L.hint || []).forEach((str, i) => txt(str, 180, F.y1 + 19 + i * 15, (i ? '' : 'bold ') + '11px monospace', i ? '#cfe3c7' : '#ffffff'));
      ctx.translate(0, -OY);
      // the strip along the top: which yard, the sun, who follows whom
      const c = sim.count(), T = L.time, sun = clamp((sim.phase === 'play' ? sim.t : sim.playT) / T, 0, 1);
      ctx.fillStyle = C.paper; ctx.fillRect(0, 0, 360, F.y0 - 6 + OY);
      txt(`YARD ${this.li + 1}/${LEVELS.length}`, 10, 18, 'bold 12px monospace', C.ink, 'left'); txt(L.name, 86, 18, 'bold 12px monospace', C.soft, 'left');
      ctx.fillStyle = '#d9d3bd'; ctx.fillRect(10, 26, 250, 6); ctx.fillStyle = sun > 0.8 ? C.bad : '#f0a81e'; ctx.fillRect(10, 26, 250 * sun, 6);
      ctx.fillStyle = '#f0a81e'; ctx.beginPath(); ctx.arc(10 + 250 * sun, 29, 6, 0, TAU); ctx.fill();
      if (!this.armed && this.state === 'playing') { ctx.fillStyle = C.ink; ctx.fillRect(10, 21, 252, 16); txt('THE CLOCK STARTS WITH YOUR FIRST TAP', 136, 33, 'bold 10px monospace', '#ffffff'); }
      else txt('SUNSET', 260, 43, '9px monospace', C.soft, 'right');
      sim.ducks.filter((d) => !d.extra).forEach((d, i) => {
        const x = 18 + i * 22, y = 50;
        if (d.state === 'egg') { ctx.fillStyle = '#b9b29a'; ctx.beginPath(); ctx.ellipse(x, y, 5, 6.5, 0, 0, TAU); ctx.fill(); }
        else if (d.state === 'look') { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.fill(); ctx.stroke(); txt('?', x, y + 4, 'bold 10px monospace', C.ink); }
        else { ctx.fillStyle = d.head === m ? C.good : C.bad; ctx.beginPath(); ctx.arc(x, y, 8, 0, TAU); ctx.fill(); ctx.fillStyle = C.duck; ctx.beginPath(); ctx.arc(x, y, 5, 0, TAU); ctx.fill(); }
      });
      txt(`NEED ${c.need} OF ${c.n} BEHIND MOTHER`, 18 + c.n * 22, 54, '10px monospace', C.soft, 'left');
      if (!S.fixed) { ctx.fillStyle = C.ink; ctx.fillRect(282, 8, 70, 30); txt('RETRY', 317, 28, 'bold 12px monospace', '#ffffff'); }
      // the end of a yard
      if (this.state !== 'playing') {
        const r = sim.result, won = this.state === 'won', last = this.li === LEVELS.length - 1, py = F.y0 + 8 + OY;
        ctx.fillStyle = 'rgba(244,240,226,0.96)'; ctx.fillRect(24, py, 312, 84); ctx.strokeStyle = won ? C.good : C.bad; ctx.lineWidth = 3; ctx.strokeRect(24, py, 312, 84);
        const head = won ? (r.perfect ? (r.n === 1 ? 'IT FOLLOWS ITS MOTHER' : `ALL ${r.n} FOLLOW THEIR MOTHER`) : `${r.good} OF ${r.n} FOLLOW THEIR MOTHER`) : r.cat && r.cat >= r.mow ? (r.cat === 1 ? 'ONE FOLLOWS THE CAT' : `${r.cat} FOLLOW THE CAT`) : r.mow ? (r.mow === 1 ? 'ONE FOLLOWS THE MOWER' : `${r.mow} FOLLOW THE MOWER`) : 'SUNSET. NOT ENOUGH FOUND HER';
        txt(head, 180, py + 26, 'bold 15px monospace', won ? C.good : C.bad);
        const parts = [`MOTHER ${r.good}`].concat(r.cat ? [`CAT ${r.cat}`] : [], r.mow ? [`MOWER ${r.mow}`] : [], r.alone ? [`NOBODY ${r.alone}`] : [], [`NEEDED ${r.need}`]);
        txt(parts.join('   '), 180, py + 47, '11px monospace', C.ink);
        if (this.endT > 0.9) txt(won ? (last ? 'THAT IS THE WHOLE TOY. TAP TO START OVER' : 'TAP FOR THE NEXT YARD') : 'TAP TO TRY AGAIN', 180, py + 70, 'bold 12px monospace', Math.sin(t * 5) > -0.4 ? C.ink : C.soft);
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: C.out });
})();
