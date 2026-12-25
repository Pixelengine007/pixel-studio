// GREY-BOX TOY: Undertow. Plain shapes, no art. One kraken arm under a ship; three ships, each a short hunt.
// What is being tested (the doing, not the look):
//   1. You draw the arm's way with your thumb. Under water it is free and unseen. Above water it lies where you drew it,
//      and it can only be as long as it is.
//   2. Touch a sailor and he sticks (up to three in one reach). Let go: the arm slides back down its own length with
//      all it holds; what goes under is eaten and makes the arm longer.
//   3. Every harpooner's sight line sweeps. A line that touches the arm turns red and he throws at the place where
//      the arm leaves the water. If any arm is still out when the harpoon lands, everything that is out is lost.
//   4. A harpooner with a harpoon in his hand cannot be taken. While he fetches another, he can.
//   5. Touch the mast and draw circles: every circle is a coil. Let go with enough coils and the ship goes under.
//   6. The ship makes for port, slower with fewer hands. In port she is lost.
// The rules live in Sim (no drawing, no browser), so the same code runs in the page and in tools/dev/ut.js under node.
(function () {
  'use strict';
  const TAU = Math.PI * 2, RAD = Math.PI / 180, hyp = Math.hypot;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // every number of the rules in one place (lengths in px of a 360 x 640 field, times in seconds)
  const K = {
    SEA: 268, BX: 180, BY: 606, MX: 180,      // the surface, the lair the arm grows from, the mast
    GAIN: 1.3, V: 900, RET: 800, SEG: 4,      // the tip moves 1.3 px per px of thumb; how fast it goes out and how fast it slides back
    GRAB: 12, HOLD: 3, G: 60, CHAIN: [0, 10, 20],      // reach of a grab, sailors held at once, growth per sailor, extra for the second and third in one reach
    RING: 9, RISE: 5,                         // a coil: its radius, and how far each lies above the last
    TOUCH: 4.5, HSPD: 760, STUN: 0.35,        // a sight line this near the arm has seen it; a harpoon's speed; a cut arm hangs this long
    LURK: 26, REGROW: 40, HAND: 5,            // where it waits under the surface; a cut arm grows back to its first length; a new hand comes on deck after so long
    WALK: 16, FLEE: 70, SEE: 50, START: 0.25, // the crew: walking, running from the arm, how near the arm must be, how long they stand startled
  };

  // three ships. dl, dr: the ends of the deck; top: the mast head; yard: the spar sailors stand on; band: where the mast can be coiled
  // (its foot costs the least arm); aloft: sailors on the yard;
  // coils: how many hold her; port: seconds to port with all hands; len: the arm at the start.
  const LEVELS = [
    { name: 'THE SKIFF', dl: 118, dr: 242, deck: 246, top: 150, yard: 166, band: [184, 222], crew: 3, coils: 2, port: 80, len: 400,
      guards: [{ at: 'r', per: 5.2, lock: 0.55, reload: 2.8, R: 200 }] },
    { name: 'THE SLOOP', dl: 92, dr: 268, deck: 242, top: 110, yard: 132, band: [176, 218], crew: 4, aloft: 1, coils: 3, port: 90, len: 400,
      guards: [{ at: 'l', per: 4.4, lock: 0.42, reload: 2.2, R: 210 }, { at: 'r', per: 3.6, lock: 0.42, reload: 2.2, R: 210 }] },
    { name: 'THE WHALER', dl: 70, dr: 290, deck: 240, top: 72, yard: 104, band: [170, 216], crew: 4, aloft: 2, coils: 4, port: 120, len: 400,
      guards: [{ at: 'l', per: 4.2, lock: 0.36, reload: 2, R: 230 }, { at: 'r', per: 3.4, lock: 0.36, reload: 2, R: 230 }, { at: 'nest', per: 5, lock: 0.45, reload: 2.4, R: 240 }] },
  ];

  function mulberry(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // a harpooner's sight line swings to and fro between two angles; p counts its swings
  function angleOf(g, p) { const u = p - Math.floor(p), k = u < 0.5 ? u * 2 : 2 - u * 2; return g.a0 + (g.a1 - g.a0) * k; }
  // where the line ends: at its reach, or on the water
  function sight(g, ang) { let ex = g.x + g.R * Math.cos(ang), ey = g.y + g.R * Math.sin(ang); if (ey > K.SEA) { const k = (K.SEA - g.y) / (ey - g.y); ex = g.x + (ex - g.x) * k; ey = K.SEA; } return [ex, ey]; }
  // does the line at this angle touch any of these points of the arm? (pts: x, y, x, y, ...)
  function touch(g, ang, pts) {
    const e = sight(g, ang), vx = e[0] - g.x, vy = e[1] - g.y, vv = vx * vx + vy * vy || 1, r2 = K.TOUCH * K.TOUCH;
    for (let i = 0; i < pts.length; i += 2) {
      const wx = pts[i] - g.x, wy = pts[i + 1] - g.y; let k = (wx * vx + wy * vy) / vv; k = k < 0 ? 0 : k > 1 ? 1 : k;
      const dx = wx - vx * k, dy = wy - vy * k; if (dx * dx + dy * dy <= r2) return true;
    }
    return false;
  }

  class Sim {
    constructor(li, rnd) {
      const lv = LEVELS[li]; this.li = li; this.lv = lv; this.rnd = rnd;
      this.t = 0; this.port = 0; this.over = false; this.won = false; this.endT = 0; this.ev = []; this.expo = [];
      this.eaten = 0; this.cuts = 0; this.close = 0; this.most = 0; this.lost = 0;
      // the arm it takes to coil this mast: from the lair to the surface beside it, up to the foot of the band, the coils, a little over
      this.need = hyp(K.MX - K.RING - K.BX, K.SEA - K.BY) + (K.SEA - lv.band[1] + 2) + lv.coils * TAU * K.RING + 10;
      this.arm = { len: lv.len, peak: lv.len, x: K.MX - 30, y: K.SEA + K.LURK, tx: 0, ty: 0, trail: [], base: 0, wrap: null, held: [], stun: 0, nowrap: 0, outT: -9, underT: -9, tautT: -9, armedT: -9 };
      this.thumb = { down: false, was: false, x: 0, y: 0, px: 0, py: 0 };
      this.crew = []; this.guards = []; this.harps = []; this.handT = 0;
      lv.guards.forEach((s) => {
        const g = { at: s.at, per: s.per, lockT: s.lock, reloadT: s.reload, R: s.R, p: rnd(), state: 'scan', t: 0, at0: -9, tx: 0, ty: 0, gone: false };
        if (s.at === 'r') { g.x = lv.dr - 12; g.y = lv.deck - 16; g.a0 = 150 * RAD; g.a1 = 270 * RAD; }
        else if (s.at === 'l') { g.x = lv.dl + 12; g.y = lv.deck - 16; g.a0 = 30 * RAD; g.a1 = -90 * RAD; }
        else { g.x = K.MX; g.y = lv.top + 4; g.a0 = 25 * RAD; g.a1 = 155 * RAD; }
        g.ang = angleOf(g, g.p);
        g.c = { kind: 'guard', g, x: g.x, y: g.y + 8, state: 'post', t: 0, vy: 0 };
        this.guards.push(g); this.crew.push(g.c);
      });
      for (let i = 0; i < lv.crew; i++) {
        const lo = lv.dl + 26, hi = lv.dr - 26, x = lo + (hi - lo) * (i + 0.2 + 0.6 * rnd()) / lv.crew;
        this.crew.push({ kind: 'sailor', x, y: lv.deck - 8, state: 'walk', t: 0, vy: 0, goal: x, w: rnd() * 1.5, run: 0, dir: 1 });
      }
      // sailors aloft stand on the yard: only a longer arm reaches them, and it shows more of itself doing so
      for (let i = 0; i < (lv.aloft || 0); i++) this.crew.push({ kind: 'sailor', x: K.MX + (i % 2 ? 21 : -21), y: lv.yard - 8, state: 'perch', t: 0, vy: 0, goal: K.MX, w: 0, run: 0, dir: 1 });
      this.hands = this.crew.length;
    }

    // the thumb: down or up, and where (field px)
    input(down, x, y) { this.thumb.down = !!down; if (down) { this.thumb.x = x; this.thumb.y = y; } }

    trailLen() { const a = this.arm, n = a.trail.length; if (!n) return 0; const q = a.trail[n - 1]; return (n - 1) * K.SEG + hyp(a.x - q.x, a.y - q.y); }
    // how much arm is in use: from the lair to where it leaves the water, what lies above, and the coils
    used() { const a = this.arm; return a.trail.length ? a.base + this.trailLen() + (a.wrap ? Math.abs(a.wrap.th) * K.RING : 0) : hyp(a.x - K.BX, a.y - K.BY); }
    score() { return this.won ? 1000 + Math.round((1 - this.port) * this.lv.port) * 10 : Math.min(900, this.eaten * 40 + (this.arm.wrap ? this.arm.wrap.coils * 40 : 0)); }
    taut() { if (this.t - this.arm.tautT > 0.6) { this.arm.tautT = this.t; this.ev.push({ k: 'taut', x: this.arm.x, y: this.arm.y }); } }

    step(dt) {
      this.t += dt;
      if (this.over) { this.endT += dt; this.thumb.down = false; if (!this.won) { this.stepArm(dt); this.buildExpo(); this.stepCrew(dt); } return; }
      this.stepArm(dt); this.buildExpo(); this.stepCrew(dt); this.stepGuards(dt);
      if (this.over) return;
      const a = this.arm;
      if (a.len < this.lv.len) a.len = Math.min(this.lv.len, a.len + K.REGROW * dt);
      let alive = 0; for (const c of this.crew) if (c.state !== 'gone') alive++;
      this.port += dt * (0.45 + 0.55 * Math.min(1, alive / this.hands)) / this.lv.port;
      if (this.port >= 1) { this.port = 1; this.over = true; this.won = false; this.ev.push({ k: 'port' }); }
    }

    stepArm(dt) {
      const a = this.arm, th = this.thumb, lv = this.lv, x0 = a.x, y0 = a.y;
      if (a.stun > 0) a.stun -= dt;
      if (a.nowrap > 0) a.nowrap -= dt;
      if (th.down && !th.was) { a.tx = a.x; a.ty = a.y; th.px = th.x; th.py = th.y; }
      if (th.down) { a.tx = clamp(a.tx + (th.x - th.px) * K.GAIN, 6, 354); a.ty = clamp(a.ty + (th.y - th.py) * K.GAIN, 24, 632); th.px = th.x; th.py = th.y; }
      th.was = th.down;
      if (!th.down) this.retract(K.RET * dt, true);
      else if (a.stun > 0) { a.tx = a.x; a.ty = a.y; }      // the cut arm hangs for a moment
      else if (a.wrap) this.stir();
      else {
        let budget = K.V * dt;
        if (!a.trail.length) budget = this.swim(budget);
        if (budget > 0 && a.trail.length) this.reach(budget, dt);
        // it has come to the mast, in the band, and that is where the thumb led it: from here circles are coils
        if (a.trail.length && !a.wrap && a.nowrap <= 0 && (hyp(a.x - x0, a.y - y0) < 6 || hyp(a.tx - a.x, a.ty - a.y) < 10) && Math.abs(a.x - K.MX) <= K.RING + 1 && a.y >= lv.band[0] && a.y <= lv.band[1] && Math.abs(a.tx - K.MX) <= 18) {
          a.wrap = { y: a.y, side: a.x < K.MX ? -1 : 1, th: 0, h: null, ax: th.x, ay: th.y, ox: th.x, oy: th.y, coils: 0, said: false };
          this.ev.push({ k: 'mast', x: K.MX, y: a.y });
        }
      }
      if (a.held.length) { if (!a.trail.length) this.swallow(); else a.held.forEach((c, i) => { c.x = a.x + (i - (a.held.length - 1) / 2) * 7; c.y = a.y - 3; }); }
    }

    // under water the tip goes straight to where the thumb leads; it returns what is left of the step if it broke the surface
    swim(budget) {
      const a = this.arm, dx = a.tx - a.x, dy = a.ty - a.y, d = hyp(dx, dy); if (d < 0.01) return 0;
      const step = Math.min(budget, d); let nx = a.x + dx / d * step, ny = a.y + dy / d * step;
      if (ny < K.SEA) {
        const k = (a.y - K.SEA) / (a.y - ny), ax = a.x + (nx - a.x) * k, base = hyp(ax - K.BX, K.SEA - K.BY);
        if (base > a.len - 1) { this.taut(); a.x = ax; a.y = K.SEA + 0.5; a.tx = a.x; a.ty = a.y; return 0; }
        a.trail = [{ x: ax, y: K.SEA }]; a.base = base; a.x = ax; a.y = K.SEA; a.outT = this.t; this.ev.push({ k: 'rise', x: ax });
        return step * (1 - k);
      }
      const r = hyp(nx - K.BX, ny - K.BY);
      if (r > a.len) { nx = K.BX + (nx - K.BX) * a.len / r; ny = K.BY + (ny - K.BY) * a.len / r; a.tx = nx; a.ty = ny; }
      a.x = nx; a.y = ny; return 0;
    }

    // above water: the tip goes toward the thumb's point and lays the arm behind it; pulled back against itself, it slides back
    reach(budget, dt) {
      const a = this.arm, dx = a.tx - a.x, dy = a.ty - a.y, d = hyp(dx, dy); if (d < 0.5) return;
      let last = a.trail[a.trail.length - 1], ux = a.x - last.x, uy = a.y - last.y, ul = hyp(ux, uy);
      if (ul < 0.5 && a.trail.length > 1) { const q = a.trail[a.trail.length - 2]; ux = last.x - q.x; uy = last.y - q.y; ul = hyp(ux, uy); }
      if (ul < 0.5) { ux = 0; uy = -1; ul = 1; }
      if ((dx * ux + dy * uy) / (ul * d) < -0.35) { this.retract(Math.min(K.RET * dt, d), false); return; }
      const room = a.len - this.used();
      if (room < 0.5) { this.taut(); const k = Math.min(1, 14 / d); a.tx = a.x + dx * k; a.ty = a.y + dy * k; return; }
      const step = Math.min(budget, d, room), nx = clamp(a.x + dx / d * step, 6, 354), ny = clamp(a.y + dy / d * step, 24, K.SEA - 0.5);
      this.grabAlong(a.x, a.y, nx, ny);
      a.x = nx; a.y = ny;
      for (;;) { const lx = a.x - last.x, ly = a.y - last.y, ll = hyp(lx, ly); if (ll < K.SEG) break; last = { x: last.x + lx / ll * K.SEG, y: last.y + ly / ll * K.SEG }; a.trail.push(last); }
    }

    // on the mast: every full turn of the thumb's way, wherever on the glass it is drawn, is one coil
    stir() {
      const a = this.arm, w = a.wrap, th = this.thumb, ddx = th.x - w.ax, ddy = th.y - w.ay;
      if (hyp(ddx, ddy) >= 5) {
        const h = Math.atan2(ddy, ddx);
        if (w.h !== null) { let d = h - w.h; if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU; if (Math.abs(d) < 2) w.th += d; }
        w.h = h; w.ax = th.x; w.ay = th.y;
      }
      const max = Math.max(0, a.len - a.base - this.trailLen()) / K.RING;      // only as much coil as there is arm
      if (Math.abs(w.th) > max) { w.th = Math.sign(w.th) * max; this.taut(); }
      const c = Math.floor(Math.abs(w.th) / TAU + 0.02);
      if (c > w.coils) this.ev.push({ k: 'coil', n: c, x: K.MX, y: w.y });
      w.coils = c;
      // the thumb went off in a line without turning: it lets go of the mast
      if (Math.abs(w.th) < 0.6 && hyp(th.x - w.ox, th.y - w.oy) > 80) { a.wrap = null; a.nowrap = 0.5; a.tx = clamp(a.x + (th.x - w.ox) * 0.5, 6, 354); a.ty = clamp(a.y + (th.y - w.oy) * 0.5, 24, 632); }
    }

    // the arm slides back along itself by r px, coils first; released with enough coils on, it pulls the ship under instead
    retract(r, released) {
      const a = this.arm, w = a.wrap;
      if (w) {
        if (released && w.coils >= this.lv.coils) { this.pull(); return; }
        if (released && !w.said && Math.abs(w.th) > 3) { w.said = true; this.ev.push({ k: 'slip', x: K.MX, y: w.y }); }
        const take = Math.min(Math.abs(w.th) * K.RING, r);
        w.th -= Math.sign(w.th) * take / K.RING; r -= take;
        if (Math.abs(w.th) * K.RING > 0.5) return;
        a.wrap = null; a.nowrap = 0.3;
      }
      while (r > 0 && a.trail.length) {
        const last = a.trail[a.trail.length - 1], d = hyp(a.x - last.x, a.y - last.y);
        if (d > r) { a.x += (last.x - a.x) / d * r; a.y += (last.y - a.y) / d * r; r = 0; break; }
        r -= d; a.x = last.x; a.y = last.y;
        if (a.trail.length > 1) a.trail.pop(); else { a.trail.length = 0; a.y = K.SEA + 1; a.underT = this.t; this.ev.push({ k: 'dive', x: a.x }); }
      }
      if (released && !a.trail.length && r > 0 && a.y < K.SEA + K.LURK) a.y = Math.min(K.SEA + K.LURK, a.y + r);
    }

    grabAlong(x0, y0, x1, y1) {
      const a = this.arm; if (a.held.length >= K.HOLD) return;
      const vx = x1 - x0, vy = y1 - y0, vv = vx * vx + vy * vy || 1;
      for (const c of this.crew) {
        if (a.held.length >= K.HOLD) break;
        if (c.state !== 'walk' && c.state !== 'post' && c.state !== 'stun' && c.state !== 'perch') continue;
        let k = ((c.x - x0) * vx + (c.y - y0) * vy) / vv; k = k < 0 ? 0 : k > 1 ? 1 : k;
        if (hyp(c.x - x0 - vx * k, c.y - y0 - vy * k) > K.GRAB) continue;
        if (c.kind === 'guard' && c.g.state !== 'reload') { if (this.t - a.armedT > 1) { a.armedT = this.t; this.ev.push({ k: 'armed', x: c.x, y: c.y }); } continue; }
        if (c.kind === 'guard') c.g.gone = true;
        c.state = 'held'; a.held.push(c); this.ev.push({ k: 'grab', x: c.x, y: c.y, n: a.held.length, guard: c.kind === 'guard' });
      }
    }

    // what it holds has gone under: eaten, and the arm is longer for it
    swallow() {
      const a = this.arm, n = a.held.length;
      a.held.forEach((c, i) => { const gain = K.G + K.CHAIN[Math.min(i, 2)]; c.state = 'gone'; a.len += gain; this.eaten++; this.ev.push({ k: 'eat', x: a.x, i, n, gain }); });
      if (a.len > a.peak) a.peak = a.len;
      if (n > this.most) this.most = n;
      a.held = [];
    }

    // a harpoon has landed where the arm leaves the water: everything that is out is lost
    cut() {
      const a = this.arm, lost = this.used() - a.base;
      this.ev.push({ k: 'cut', pts: this.expo.slice(), lost, x: a.trail[0].x });
      a.held.forEach((c) => { c.state = 'fall'; c.vy = 0; if (c.kind === 'guard') c.g.state = 'reload'; });
      a.held = []; a.len -= lost; this.lost += lost; this.cuts++;
      a.x = a.trail[0].x; a.y = K.SEA + 1; a.trail.length = 0; a.wrap = null; a.stun = K.STUN; a.tx = a.x; a.ty = a.y; a.underT = this.t - 9;
    }

    pull() { const w = this.arm.wrap; this.over = true; this.won = true; this.harps.length = 0; this.ev.push({ k: 'pull', y: w.y, side: w.side }); }

    // what of the arm can be seen: the points above the water, and the coils
    buildExpo() {
      const a = this.arm, e = this.expo; e.length = 0;
      if (!a.trail.length) return;
      for (const p of a.trail) e.push(p.x, p.y);
      e.push(a.x, a.y);
      if (a.wrap) { const h = K.RISE * Math.abs(a.wrap.th) / TAU + 3; e.push(K.MX - K.RING, a.wrap.y - h, K.MX + K.RING, a.wrap.y - h, K.MX - K.RING, a.wrap.y, K.MX + K.RING, a.wrap.y); }
    }

    stepCrew(dt) {
      const lv = this.lv, e = this.expo;
      // while fewer sailors are on deck than she sailed with, another comes up from below after a while: there is always something to eat
      let on = 0; for (const c of this.crew) if (c.kind === 'sailor' && c.state !== 'gone' && c.state !== 'perch') on++;
      if (on >= lv.crew || this.over) this.handT = 0;
      else if ((this.handT += dt) >= K.HAND) { this.handT = 0; const x = K.MX + (this.rnd() < 0.5 ? -1 : 1) * (22 + this.rnd() * 14); this.crew.push({ kind: 'sailor', x, y: lv.deck - 8, state: 'stun', t: 0.5, vy: 0, goal: x, w: 0, run: 0, dir: 1 }); this.ev.push({ k: 'hand', x }); }
      for (const c of this.crew) {
        if (c.state === 'gone' || c.state === 'held') continue;
        if (c.state === 'fall') {
          c.vy += 700 * dt; c.y += c.vy * dt;
          if (c.x > lv.dl - 6 && c.x < lv.dr + 6 && c.y >= lv.deck - 8) { c.y = lv.deck - 8; c.x = clamp(c.x, lv.dl + 8, lv.dr - 8); c.state = 'stun'; c.t = 1.2; this.ev.push({ k: 'thud', x: c.x }); }
          else if (c.y >= K.SEA) { c.y = K.SEA; c.state = 'swim'; c.t = 2.5; this.ev.push({ k: 'splash', x: c.x }); }
          continue;
        }
        if (c.state === 'swim') { if ((c.t -= dt) <= 0) { c.x = c.x < K.MX ? lv.dl + 10 : lv.dr - 10; c.y = lv.deck - 8; c.state = 'stun'; c.t = 0.6; } continue; }
        if (c.state === 'stun') {
          if ((c.t -= dt) <= 0) { if (c.kind === 'guard') { c.x = c.g.x; c.y = c.g.y + 8; c.state = 'post'; c.g.gone = false; c.g.state = 'reload'; c.g.t = c.g.reloadT; } else c.state = 'walk'; }
          continue;
        }
        if (c.kind === 'guard' || c.state === 'perch') continue;
        // a sailor runs from the arm when it is near, and wanders when it is not
        let near = false, nx = 0, best = K.SEE * K.SEE;
        for (let i = 0; i < e.length; i += 2) { const dx = e[i] - c.x, dy = e[i + 1] - c.y, d = dx * dx + dy * dy; if (d < best) { best = d; nx = e[i]; near = true; } }
        if (near) { if (c.run <= 0) c.start = K.START; c.run = 0.9; c.dir = c.x >= nx ? 1 : -1; }
        if (c.start > 0) c.start -= dt;      // he sees it, and stands a moment before he runs
        else if (c.run > 0) { c.run -= dt; c.x = clamp(c.x + c.dir * K.FLEE * dt, lv.dl + 8, lv.dr - 8); }
        else if (c.w > 0) c.w -= dt;
        else { const d = c.goal - c.x; if (Math.abs(d) < 1) { c.goal = lv.dl + 14 + this.rnd() * (lv.dr - lv.dl - 28); c.w = 0.4 + this.rnd() * 1.6; } else c.x += Math.sign(d) * Math.min(Math.abs(d), K.WALK * dt); }
      }
    }

    stepGuards(dt) {
      const a = this.arm;
      for (const g of this.guards) {
        if (g.gone) continue;
        if (g.state === 'scan') {
          g.p += dt / g.per; g.ang = angleOf(g, g.p);
          if (a.trail.length && touch(g, g.ang, this.expo)) { g.state = 'lock'; g.t = g.lockT; g.at0 = this.t; g.tx = a.trail[0].x; g.ty = K.SEA - 2; this.ev.push({ k: 'lock', x: g.x, y: g.y }); }
        } else if (g.state === 'lock') {
          if ((g.t -= dt) <= 0) {
            const d = hyp(g.tx - g.x, g.ty - g.y);
            this.harps.push({ x0: g.x, y0: g.y, x1: g.tx, y1: g.ty, t: 0, dur: Math.max(0.05, d / K.HSPD), at0: g.at0 });
            g.state = 'reload'; g.t = g.reloadT; this.ev.push({ k: 'throw', x: g.x, y: g.y });
          }
        } else if ((g.t -= dt) <= 0) { g.state = 'scan'; this.ev.push({ k: 'ready', x: g.x, y: g.y }); }
      }
      for (let i = this.harps.length - 1; i >= 0; i--) {
        const h = this.harps[i]; if ((h.t += dt) < h.dur) continue;
        this.harps.splice(i, 1);
        if (a.trail.length && Math.abs(a.trail[0].x - h.x1) < 10) this.cut();
        else { this.ev.push({ k: 'miss', x: h.x1 }); if (this.t - a.underT < 0.3) { this.close++; this.ev.push({ k: 'close', x: h.x1 }); } }
      }
    }
  }

  // ---------- test players: they press the same thumb a person does ----------
  // react: how late they see what a harpooner does; noise: how far off the thumb lands; err: how far they misjudge a swinging line (degrees);
  // look: how far ahead they read the lines before a reach (seconds); hand: thumb px a frame; stir: how fast they draw circles;
  // margin: the spare time they want; watch: keeps reading the lines while the arm is out (only the perfect one)
  const BOTS = {
    intended: { react: 0, noise: 0, err: 0, look: 9, hand: 30, stir: 14, margin: 0.12, pause: [0.05, 0.1], greedy: true, bait: 1.2, watch: true },
    person25: { react: 0.25, noise: 3, err: 6, look: 1.2, hand: 13, stir: 12, margin: 0.1, pause: [0.3, 0.7], greedy: true, bait: 2 },
    person40: { react: 0.4, noise: 5, err: 11, look: 0.7, hand: 10, stir: 10.5, margin: 0.05, pause: [0.5, 1.1], greedy: true, bait: 2.5 },
    person60: { react: 0.6, noise: 7, err: 18, look: 0.35, hand: 8, stir: 9, margin: 0, pause: [0.8, 1.6], greedy: false, bait: 3 },
    novice: { react: 0.6, noise: 9, err: 25, look: 0.15, hand: 6, stir: 8, margin: 0, pause: [1.2, 2.6], greedy: false, bait: 0 },      // a first try: slow, looks at nothing, never baits
  };
  const column = (x, top) => { const p = []; for (let y = K.SEA; y > top; y -= 4) p.push(x, y); p.push(x, top); return p; };

  function makeBot(sim, o, rnd) {
    const lv = sim.lv, a = sim.arm, th = { down: false, x: 180, y: 470 }, hist = [], errs = sim.guards.map(() => 0);
    let phase = 'idle', plan = null, pause = 0.2, tPhase = 0, idle = 0, ang = 0, cx = 0, cy = 0, errT = 0, nx = 0, ny = 0, noiseT = 0, gotT = 0;
    const lag = Math.round(o.react * 60);
    const believed = () => hist[Math.max(0, hist.length - 1 - lag)];
    // where it thinks harpooner i's line will be tau seconds from now (null: he is not looking)
    const angleAt = (b, i, tau) => {
      const g = sim.guards[i], s = b.g[i]; if (s.gone) return null;
      const lead = tau + o.react; let p;
      if (s.s === 'scan') p = s.p + lead / g.per;
      else { const rem = s.s === 'lock' ? s.t + g.reloadT : s.t; if (lead < rem) return null; p = s.p + (lead - rem) / g.per; }
      return angleOf(g, p) + errs[i];
    };
    // when, in the next dur seconds, would a line first touch this shape of the arm?
    const firstTouch = (shape, dur) => {
      const b = believed();
      for (let tau = 0; tau <= dur; tau += 0.04) {
        const pts = shape(tau); if (!pts.length) continue;
        for (let i = 0; i < sim.guards.length; i++) { const an = angleAt(b, i, tau); if (an !== null && touch(sim.guards[i], an, pts)) return { tau, i }; }
      }
      return null;
    };
    const pluckPlan = (c) => {
      const nest = c.kind === 'guard' && c.g.at === 'nest', ex = nest ? K.MX - 22 : clamp(c.x, 8, 352), top = c.y, h = K.SEA - top + (nest ? 22 : 0);
      if (hyp(ex - K.BX, K.SEA - K.BY) + h + 3 > a.len) return null;
      const t0 = hyp(ex - a.x, K.SEA + 8 - a.y) / K.V, t1 = t0 + h / K.V + 0.06, t2 = t1 + h / K.RET;
      return { kind: 'pluck', c, ex, top, nest, dur: t2 + 0.03, need: t1,
        shape: (tau) => (tau < t0 || tau > t2 ? [] : column(ex, tau < t1 ? Math.max(top, K.SEA - (tau - t0) * K.V) : Math.min(K.SEA, top + (tau - t1) * K.RET))) };
    };
    const coilPlan = () => {
      if (a.len < sim.need) return null;
      const side = a.x <= K.MX ? -1 : 1, ex = K.MX + side * K.RING, top = lv.band[1] - 3, h = K.SEA - top;
      const t0 = hyp(ex - a.x, K.SEA + 8 - a.y) / K.V, t1 = t0 + h / K.V + 0.1, t2 = t1 + lv.coils * TAU / o.stir + 0.1;
      return { kind: 'coil', ex, top, dur: t2, need: t2,
        shape: (tau) => (tau < t0 ? [] : column(ex, Math.max(top, K.SEA - (tau - t0) * K.V)).concat(tau > t1 ? [K.MX - K.RING, top - 14, K.MX + K.RING, top - 14, K.MX + K.RING, top] : [])) };
    };
    // show a little arm in his sight so that he throws, and be gone when it lands
    const baitPlan = (i) => { const g = sim.guards[i]; return { kind: 'bait', i, ex: g.at === 'r' ? g.x - 84 : g.at === 'l' ? g.x + 84 : K.MX + 64, top: K.SEA - 9, dur: 4 }; };
    const decide = () => {
      const b = believed(), cands = [];
      sim.guards.forEach((g, i) => {      // a harpooner fetching a new harpoon: take him if there is time
        const s = b.g[i]; if (s.gone || s.s === 'scan' || g.c.state !== 'post') return;
        const p = pluckPlan(g.c), rem = (s.s === 'lock' ? s.t + g.reloadT : s.t) - o.react;
        if (p && p.need < rem - 0.12) cands.push(p);
      });
      const cp = coilPlan();
      if (cp) cands.push(cp);
      else sim.crew.filter((c) => c.kind === 'sailor' && (c.state === 'walk' || c.state === 'stun' || c.state === 'perch')).sort((p, q) => Math.abs(p.x - a.x) - Math.abs(q.x - a.x)).slice(0, 3).forEach((c) => { const p = pluckPlan(c); if (p) cands.push(p); });
      let block = -1;
      for (const p of cands) { const hit = firstTouch(p.shape, Math.min(p.dur + o.margin, o.look)); if (!hit) return p; if (block < 0) block = hit.i; }
      if (o.bait && idle > o.bait) { if (block < 0) block = sim.guards.findIndex((g, i) => !b.g[i].gone && b.g[i].s === 'scan'); if (block >= 0) return baitPlan(block); }
      return null;
    };
    const out = () => ({ down: th.down, x: th.x, y: th.y });
    const go = (ph) => { phase = ph; tPhase = 0; };
    // move the thumb so that the tip's goal becomes this point
    const aim = (px, py) => { th.x = clamp(th.x + clamp((px + nx - a.tx) / K.GAIN, -o.hand, o.hand), 8, 352); th.y = clamp(th.y + clamp((py + ny - a.ty) / K.GAIN, -o.hand, o.hand), 276, 634); };

    return function () {
      const dt = 1 / 60;
      hist.push({ g: sim.guards.map((g) => ({ s: g.state, p: g.p, t: g.t, gone: g.gone, at0: g.at0 })), h: sim.harps.map((h) => ({ at0: h.at0, left: h.dur - h.t })) });
      if (hist.length > 90) hist.shift();
      if ((errT -= dt) <= 0) { errT = 0.6; for (let i = 0; i < errs.length; i++) errs[i] = (rnd() * 2 - 1) * o.err * RAD; }
      if ((noiseT -= dt) <= 0) { noiseT = 0.15; nx = (rnd() * 2 - 1) * o.noise; ny = (rnd() * 2 - 1) * o.noise; }
      tPhase += dt;
      if (sim.over) { th.down = false; return out(); }
      if (phase === 'idle') {
        th.down = false; idle += dt;
        if (a.trail.length || a.held.length || a.stun > 0 || (pause -= dt) > 0) return out();
        plan = decide();
        if (plan) { th.down = true; th.x = 180; th.y = 470; idle = 0; gotT = 0; go('go'); }
        return out();
      }
      const b = believed();
      if (phase !== 'out' && a.trail.length) {
        // he has seen it: when will the first harpoon thrown at this reach land, as far as it knows?
        let impact = Infinity;
        b.g.forEach((s, i) => { if (!s.gone && s.s === 'lock' && s.at0 >= a.outT - 1e-6) impact = Math.min(impact, s.t - o.react + hyp(sim.guards[i].x - a.trail[0].x, sim.guards[i].y - K.SEA) / K.HSPD); });
        b.h.forEach((h) => { if (h.at0 >= a.outT - 1e-6) impact = Math.min(impact, h.left - o.react); });
        const left = phase === 'stir' && a.wrap ? (lv.coils * TAU - Math.abs(a.wrap.th)) / o.stir + 0.04 : Infinity;      // coils still to draw
        if (impact < Infinity) { if (!(left < impact - 0.04)) go('out'); }
        else if (o.watch && plan.kind !== 'bait' && (phase === 'rise' || phase === 'stir')) {
          const want = left < Infinity ? left : 0.1, hit = firstTouch(() => sim.expo, want + (sim.used() - a.base) / K.RET + 0.08);
          if (hit && !(left < hit.tau + sim.guards[hit.i].lockT)) go('out');
        }
      }
      if (phase === 'go') {      // under water, to the place where it will come up
        aim(plan.ex, K.SEA + 8);
        if (hyp(a.x - plan.ex, a.y - (K.SEA + 8)) < 4 || tPhase > 1.5) go('rise');
      } else if (phase === 'rise') {
        if (plan.kind === 'coil') {
          aim(plan.ex, plan.top);
          if (a.wrap) { go('stir'); ang = 0; cx = th.x - 26; cy = th.y; } else if (tPhase > 1.2) go('out');
        } else if (plan.kind === 'bait') { aim(plan.ex, plan.top); if (tPhase > 4) go('out'); }
        else {
          const c = plan.c;
          if (c.state === 'held') {      // got him. One more, if it is near, in reach and no line is coming? Else let go, a moment after seeing it has him
            if (gotT === 0) gotT = sim.t;
            const more = o.greedy && a.held.length < K.HOLD ? sim.crew.find((q) => q.kind === 'sailor' && (q.state === 'walk' || q.state === 'stun') && Math.abs(q.x - a.x) < 36 && Math.abs(q.y - a.y) < 12 && sim.used() + Math.abs(q.x - a.x) + 4 < a.len) : null;
            if (more && !firstTouch(() => sim.expo, Math.min(0.3, o.look))) { plan.c = more; plan.nest = false; tPhase = 0; gotT = 0; }
            else if (sim.t - gotT >= o.react * 0.5 + 0.03) go('out');
          } else if ((c.state !== 'walk' && c.state !== 'stun' && c.state !== 'post' && c.state !== 'perch') || (c.kind === 'guard' && c.g.state !== 'reload') || tPhase > 0.9) go('out');
          else if (plan.nest && a.y > c.y + 4) aim(plan.ex, c.y);      // up beside the mast first, then in
          else aim(c.x, c.y);
        }
      } else if (phase === 'stir') {
        if (!a.wrap || a.wrap.coils >= lv.coils || (a.len - sim.used() < 1 && tPhase > 0.5)) go('out');      // done, cut off, or no arm left for another turn
        else { ang += o.stir * dt; th.x = cx + 26 * Math.cos(ang); th.y = cy + 26 * Math.sin(ang); }
      }
      if (phase === 'out') { th.down = false; if (!a.trail.length && !a.wrap) { pause = o.pause[0] + rnd() * (o.pause[1] - o.pause[0]); go('idle'); } }
      return out();
    };
  }

  // a thumb that scribbles: for hunting errors, and to see that scribbling does not win
  function makeWild(sim, rnd) {
    const th = { down: false, x: 180, y: 470 }; let t = 0, gx = 180, gy = 400;
    return function () {
      if ((t -= 1 / 60) <= 0) { t = 0.2 + rnd() * 0.9; th.down = rnd() < 0.8; gx = 20 + rnd() * 320; gy = 280 + rnd() * 340; }
      th.x += clamp(gx - th.x, -22, 22); th.y += clamp(gy - th.y, -22, 22);
      return { down: th.down, x: th.x, y: th.y };
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { K, LEVELS, Sim, BOTS, makeBot, makeWild, mulberry, angleOf, sight, touch };
  if (typeof window === 'undefined' || !window.Studio) return;

  // =====================================================================================================
  // The page: plain shapes, sound, hints. It reads the rules and never changes them.
  // =====================================================================================================
  const S = window.Studio, RES = 2;
  const N = (type, f0, f1, at, dur, vol, x) => Object.assign({ type, f0, f1, at, dur, vol }, x || {});
  S.defineSfx('rise', [N('noise', 0, 0, 0, 0.08, 0.12, { bp: 1800, q: 1 })]);
  S.defineSfx('dive', [N('noise', 0, 0, 0, 0.1, 0.1, { bp: 700, q: 1 })]);
  S.defineSfx('grab', [N('square', 520, 780, 0, 0.06, 0.14)]);
  S.defineSfx('eat', [N('square', 180, 90, 0, 0.12, 0.2), N('triangle', 520, 660, 0.08, 0.09, 0.14)]);
  S.defineSfx('lock', [N('square', 1245, 1245, 0, 0.05, 0.16), N('square', 1245, 1245, 0.09, 0.05, 0.16)]);
  S.defineSfx('throw', [N('noise', 0, 0, 0, 0.12, 0.16, { bp: 2600, q: 1 })]);
  S.defineSfx('miss', [N('noise', 0, 0, 0, 0.14, 0.1, { bp: 900, q: 1 })]);
  S.defineSfx('close', [N('triangle', 880, 1320, 0, 0.1, 0.14)]);
  S.defineSfx('cut', [N('noise', 0, 0, 0, 0.2, 0.34), N('square', 200, 60, 0, 0.22, 0.22)]);
  S.defineSfx('armed', [N('square', 160, 160, 0, 0.08, 0.14)]);
  S.defineSfx('mast', [N('triangle', 300, 240, 0, 0.08, 0.16)]);
  S.defineSfx('coil', [N('triangle', 330, 392, 0, 0.1, 0.2)]);
  S.defineSfx('slip', [N('triangle', 300, 150, 0, 0.18, 0.14)]);
  S.defineSfx('taut', [N('square', 110, 110, 0, 0.05, 0.12)]);
  S.defineSfx('pull', [N('triangle', 160, 50, 0, 1.2, 0.3), N('noise', 0, 0, 0.1, 1.0, 0.12, { bp: 400, q: 1 })]);
  S.defineSfx('port', [392, 330, 262].map((f, i) => N('square', f, f, i * 0.16, 0.16, 0.14)));
  S.defineSfx('under', [262, 330, 392, 523].map((f, i) => N('square', f, f, 1.3 + i * 0.1, 0.13, 0.14)));

  const C = {
    sky: '#1f2c47', moon: '#e9e5cc', far: '#141d30', lamp: '#ffd766', sea0: '#185066', sea1: '#103a4d', sea2: '#0a2634', lair: '#04121a', foam: '#bfe6ea',
    hull: '#7b5637', deck: '#b08656', mast: '#3a2a20', band: '#d7bd7c', sail: '#ddd6c2', man: '#f3f0e6', guard: '#f59a3a', idle: '#98a2ae',
    line: 'rgba(255,255,255,0.75)', red: '#ff4b3e', arm: '#4fc0a6', deep: '#2c7f79', suck: '#cdf5e8', gold: '#ffd766', ink: '#0b1420', white: '#ffffff',
  };
  const params = new URLSearchParams(window.location.search);
  const seen = { drag: false, eat: false, lock: false, coil: false, took: 0, port: false, cut: 0, armed: 0 };      // what the player has already done (hints stop then)
  const best = [];      // the quickest time for each ship, on this page
  let current = null, levelIndex = 0, plays = 0;

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this; plays += 1;
      this.H = S.view.height; this.OY = Math.floor(clamp(this.H - 640, 0, 60) * 0.4);      // on a tall phone the sea gets the extra room
      if (S.fixed) levelIndex = params.get('level') !== null ? clamp(parseInt(params.get('level'), 10) - 1, 0, LEVELS.length - 1) : (S.seed - 1) % LEVELS.length;
      if (!window.__utHooked) { window.__utHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.li = levelIndex;
      this.sim = new Sim(this.li, S.rng(S.fixed ? S.seed * 31 + 7 : (Date.now() % 100000) + plays * 977));
      this.armed = S.fixed;      // in play the ship's clock starts with the first touch
      this.state = 'playing'; this.endT = 0; this.clock = 0; this.skip = !S.fixed; this.shake = 0;
      this.pops = []; this.bits = []; this.rings = []; this.msg = null; this.pull = null; this.coilT = -9; seen.port = false;
      this.registerTools();
      S.bindInput(this);
      if (!S.fixed) this.input.on('pointerupoutside', () => { S.input.down = false; });      // a mouse let go outside the picture is still let go
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), sim = this.sim;
      S.input.update(); this.clock += dt;
      const x = S.input.x / RES, y = S.input.y / RES - this.OY, down = S.input.down;
      if (!down) this.skip = false;      // the tap that started this ship is not a reach
      if (this.state !== 'playing') {
        this.endT += dt; sim.input(false, x, y); sim.step(dt); this.tell(dt);
        if (this.endT > (this.state === 'won' ? 2.8 : 1.6) && S.input.pressed) { if (this.state === 'won') levelIndex = (this.li + 1) % LEVELS.length; this.scene.restart(); }
        return;
      }
      if (!S.fixed && S.input.pressed && y < 28 && x > 300) { this.scene.restart(); return; }      // the RETRY corner
      const use = down && !this.skip;
      if (use) this.armed = true;
      sim.input(use, x, y);
      if (this.armed) sim.step(dt);
      this.tell(dt);
      if (sim.over) { this.state = sim.won ? 'won' : 'lost'; this.endT = 0; this.endSecs = Math.round(sim.t); }      // the card shows what the hunt took (the clock ran on under it before)
    }

    // turn what the rules report into sound, marks and a line of words
    tell(dt) {
      const sim = this.sim, ev = sim.ev, say = (text, secs) => { this.msg = { text, t: secs || 2.2 }; };
      const pop = (s, x, y, col, big) => this.pops.push({ s, x, y, t: 0, life: big ? 1.3 : 0.9, col: col || C.white, big: !!big });
      let meal = 0;
      for (let i = 0; i < ev.length; i++) {
        const e = ev[i];
        if (e.k === 'rise') { S.sfx('rise'); this.rings.push({ x: e.x, t: 0 }); seen.drag = true; }
        else if (e.k === 'dive') { S.sfx('dive'); this.rings.push({ x: e.x, t: 0 }); }
        else if (e.k === 'grab') { S.sfx('grab', 1 + (e.n - 1) * 0.15); if (e.guard) seen.took = 9; }
        else if (e.k === 'eat') { S.sfx('eat', 1 + e.i * 0.12); seen.eat = true; meal += e.gain; if (e.i === e.n - 1) { const f = Math.round(meal / 10); meal = 0; pop(e.n === 1 ? `+${f} FATHOMS` : `${e.n === 2 ? 'TWO' : 'THREE'} AT ONCE  +${f}`, e.x, K.SEA - 14, e.n > 1 ? C.gold : C.suck, e.n > 1); } }
        else if (e.k === 'lock') { S.sfx('lock'); if (!seen.lock) say('RED LINE: HE THROWS. LET GO AND DIVE!', 2.6); }
        else if (e.k === 'throw') { S.sfx('throw'); this.threw = sim.t; }
        else if (e.k === 'miss') { S.sfx('miss'); this.rings.push({ x: e.x, t: 0 }); if (seen.took < 3) { seen.took += 1; say('HIS HAND IS EMPTY NOW. TAKE HIM!', 2.2); } }
        else if (e.k === 'close') { S.sfx('close'); seen.lock = true; pop('CLOSE!', e.x, K.SEA - 22, C.gold, true); }
        else if (e.k === 'cut') { S.sfx('cut'); this.shake = 0.3; seen.lock = true; this.bits.push({ pts: e.pts, t: 0 }); pop(`CUT  -${Math.round(e.lost / 10)}`, e.x, K.SEA - 26, C.red, true); if ((seen.cut += 1) <= 3) say('THE HARPOON TOOK ALL THAT WAS OUT', 2.4); }
        else if (e.k === 'armed') { S.sfx('armed'); if ((seen.armed += 1) <= 3) say('HARPOON IN HAND. TAKE HIM AFTER HE HAS THROWN', 2.6); }
        else if (e.k === 'mast') S.sfx('mast');
        else if (e.k === 'coil') { S.sfx('coil', 1 + (e.n - 1) * 0.18); seen.coil = true; this.coilT = this.clock; }
        else if (e.k === 'slip') { S.sfx('slip'); say(`IT SLIPS. ${['', 'ONE', 'TWO', 'THREE', 'FOUR'][sim.lv.coils]} COILS HOLD HER`, 2.4); }
        else if (e.k === 'taut') { S.sfx('taut'); const w = sim.arm.wrap; if (w) say(w.y < sim.lv.band[1] - 12 ? 'TOO SHORT UP HERE. COIL LOWER, OR EAT MORE' : 'TOO SHORT. EAT MORE', 1.8); }
        else if (e.k === 'pull') { S.sfx('pull'); S.sfx('under'); this.shake = 0.5; this.pull = { y: e.y, side: e.side, ax: sim.arm.trail.length ? sim.arm.trail[0].x : K.MX }; const t0 = Math.round(sim.t); this.wasBest = best[this.li]; if (best[this.li] === undefined || t0 < best[this.li]) best[this.li] = t0; }
        else if (e.k === 'port') S.sfx('port');
        else if (e.k === 'splash') { S.sfx('miss', 0.8); this.rings.push({ x: e.x, t: 0 }); }
      }
      ev.length = 0;
      if (!seen.port && sim.port > 0.8 && !sim.over) { seen.port = true; say('SHE IS NEARLY IN PORT!', 2.4); }
      if (this.shake > 0) this.shake -= dt;
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      this.pops = this.pops.filter((p) => (p.t += dt) < p.life);
      this.bits = this.bits.filter((b) => (b.t += dt) < 0.9);
      this.rings = this.rings.filter((r) => (r.t += dt) < 0.5);
    }

    // ---------- hooks for the test tools ----------
    registerTools() {
      const mk = (name) => {
        let made = null, f = null;
        return () => {
          if (made !== this.sim) { made = this.sim; f = name === 'wild' ? makeWild(this.sim, S.rng(S.seed * 101 + 7)) : makeBot(this.sim, BOTS[name], S.rng(S.seed * 101 + 7)); }
          const r = f(); return { down: r.down, x: r.x * RES, y: (r.y + this.OY) * RES };
        };
      };
      S.registerApi({
        observe: () => { const s = this.sim, a = s.arm; return { t: s.t, level: this.li + 1, port: s.port, len: Math.round(a.len), need: Math.round(s.need), out: Math.round(s.trailLen()), held: a.held.length, coils: a.wrap ? a.wrap.coils : 0, crew: s.crew.filter((c) => c.state !== 'gone').length, guards: s.guards.map((g) => (g.gone ? 'gone' : g.state)), eaten: s.eaten, cuts: s.cuts }; },
        status: () => ({ state: this.state, score: this.sim.score(), time: this.sim.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: mk('intended'), person25: mk('person25'), person40: mk('person40'), person60: mk('person60'), novice: mk('novice'), wild: mk('wild') },
      });
      S.api.sim = () => this.sim; S.api.levels = LEVELS.length;
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const sim = this.sim, lv = sim.lv, a = sim.arm, H = this.H, OY = this.OY, t = this.clock, SEA = K.SEA, MX = K.MX;
      const txt = (s, x, y, font, col, align) => { ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.fillText(s, x, y); };
      const line = (x0, y0, x1, y1) => { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
      const disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
      const won = this.state === 'won', lost = this.state === 'lost', e = this.endT;
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.textBaseline = 'alphabetic'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.translate(this.shake > 0 ? Math.sin(t * 95) * this.shake * 5 : 0, OY);

      // sky, moon, and the port's light coming nearer along the horizon
      ctx.fillStyle = C.sky; ctx.fillRect(-20, -OY - 10, 400, SEA + OY + 10);
      ctx.fillStyle = C.moon; disc(60, 86, 15);
      const px = 384 - sim.port * 74;
      ctx.fillStyle = C.far; ctx.fillRect(px - 2, SEA - 8, 80, 8); ctx.fillRect(px + 6, SEA - 34, 9, 28);
      ctx.fillStyle = C.lamp; ctx.fillRect(px + 7, SEA - 39, 7, 6);
      // the sea in three flat bands, and the lair
      ctx.fillStyle = C.sea0; ctx.fillRect(-20, SEA, 400, 80);
      ctx.fillStyle = C.sea1; ctx.fillRect(-20, SEA + 80, 400, 130);
      ctx.fillStyle = C.sea2; ctx.fillRect(-20, SEA + 210, 400, H - SEA - 190);
      ctx.fillStyle = C.lair; ctx.beginPath(); ctx.ellipse(K.BX, K.BY + 16, 64, 24, 0, 0, TAU); ctx.fill();

      // ---- the ship and her crew (she goes under when pulled, and sails off when she makes port)
      const sink = won ? Math.min(1, e / 2.2) : 0, dyS = sink * sink * (SEA - lv.top + 70), dxS = lost ? e * e * 150 : 0;
      ctx.save();
      ctx.beginPath(); ctx.rect(-20, -OY - 20, 400, SEA + OY + (won ? 20 : 40)); ctx.clip();      // under the surface she is gone
      ctx.translate(dxS, dyS);
      if (won) { ctx.translate(MX, lv.deck); ctx.rotate((this.pull ? this.pull.side : -1) * 0.1 * sink); ctx.translate(-MX, -lv.deck); }
      ctx.fillStyle = C.hull; ctx.beginPath(); ctx.moveTo(lv.dl - 12, lv.deck); ctx.lineTo(lv.dr + 12, lv.deck); ctx.lineTo(lv.dr - 4, SEA + 16); ctx.lineTo(lv.dl + 4, SEA + 16); ctx.closePath(); ctx.fill();
      ctx.fillStyle = C.deck; ctx.fillRect(lv.dl - 12, lv.deck - 2, lv.dr - lv.dl + 24, 4);
      ctx.fillStyle = C.mast; ctx.fillRect(MX - 3, lv.top, 6, lv.deck - lv.top);
      ctx.fillStyle = C.sail; ctx.fillRect(MX - 30, lv.yard, 60, 8);
      const ready = !sim.over && a.len >= sim.need;      // long enough: the band where it can be coiled lights up
      ctx.fillStyle = ready && Math.sin(t * 7) > 0 ? C.gold : C.band; ctx.fillRect(MX - 4, lv.band[0], 8, lv.band[1] - lv.band[0]);
      if (lv.guards.some((g) => g.at === 'nest')) { ctx.fillStyle = C.hull; ctx.fillRect(MX - 11, lv.top + 20, 22, 3); }
      ctx.fillStyle = C.red; ctx.fillRect(MX + 3, lv.top, 12, 6);
      sim.crew.forEach((c) => {
        if (c.state === 'gone' || c.state === 'held') return;
        if (c.state === 'swim') { ctx.fillStyle = C.man; disc(c.x, SEA - 2, 3.4); return; }
        const g = c.kind === 'guard' ? c.g : null, col = g ? (g.state === 'reload' ? C.idle : g.state === 'lock' ? C.red : C.guard) : C.man;
        ctx.fillStyle = col;
        if (c.state === 'stun') { ctx.fillRect(c.x - 7, c.y + 3, 14, 5); disc(c.x - 9, c.y + 5, 3.4); return; }
        const low = g && g.state === 'reload' ? 4 : 0, lean = c.run > 0 ? c.dir * 2.5 : 0;      // fetching a harpoon, he stoops
        ctx.fillRect(c.x - 3 + lean * 0.4, c.y - 3.5 + low, 6, 11.5 - low); disc(c.x + lean, c.y - 7 + low, 3.6);
        if (g && g.state !== 'reload') { const an = g.state === 'lock' ? Math.atan2(g.ty - g.y, g.tx - g.x) : g.ang; ctx.strokeStyle = C.white; ctx.lineWidth = 1.6; line(g.x - Math.cos(an) * 6, g.y - Math.sin(an) * 6, g.x + Math.cos(an) * 9, g.y + Math.sin(an) * 9); }
        if (g && g.state === 'reload') { ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c.x, c.y - 16, 5, -Math.PI / 2, -Math.PI / 2 + TAU * (g.t / g.reloadT)); ctx.stroke(); }      // the ring empties: so long he is unarmed
      });
      ctx.restore();
      ctx.fillStyle = 'rgba(24,80,102,0.6)'; ctx.fillRect(-20, SEA, 400, 18);      // the hull below the waterline, seen through the water

      // ---- the sight lines
      if (!sim.over) sim.guards.forEach((g) => {
        if (g.gone) return;
        if (g.state === 'scan') { const s = sight(g, g.ang); ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.setLineDash([4, 5]); line(g.x, g.y, s[0], s[1]); ctx.setLineDash([]); ctx.fillStyle = C.line; disc(s[0], s[1], 2.6); }
        else if (g.state === 'lock') { const k = 1 - g.t / g.lockT; ctx.strokeStyle = C.red; ctx.lineWidth = 1.5 + k * 2; line(g.x, g.y, g.tx, g.ty); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(g.tx, g.ty, 12 - k * 6, 0, TAU); ctx.stroke(); txt('!', g.x, g.y - 18, 'bold 15px monospace', C.red); }
      });

      // ---- the arm: one easy curve under water from the lair, then the way it was drawn
      const pull = won && this.pull, pts = [];
      const ex = pull ? pull.ax : a.trail.length ? a.trail[0].x : a.x, ey = pull || a.trail.length ? SEA : a.y;
      const qx = (K.BX + ex) / 2 + (ex - K.BX) * 0.2 + Math.sin(t * 1.3) * 9, qy = (K.BY + ey) / 2 + 34;
      for (let i = 0; i <= 14; i++) { const k = i / 14, q = 1 - k; pts.push([q * q * K.BX + 2 * q * k * qx + k * k * ex, q * q * K.BY + 2 * q * k * qy + k * k * ey]); }
      const under = pts.length;
      if (pull) { const py = pull.y + dyS; if (py < SEA) pts.push([MX + pull.side * K.RING, py]); }
      else if (a.trail.length) { for (let i = 2; i < a.trail.length; i += 2) pts.push([a.trail[i].x, a.trail[i].y]); pts.push([a.x, a.y]); }
      const thick = 13 + (a.len - 400) / 45, n = pts.length;
      for (let i = 1; i < n; i++) { ctx.strokeStyle = i < under ? C.deep : a.stun > 0 ? C.red : C.arm; ctx.lineWidth = thick - (thick - 6) * (i / (n - 1)); line(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); }
      ctx.fillStyle = C.suck;
      for (let i = under + 1; i < n; i += 2) { const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = hyp(dx, dy) || 1, w = (thick - (thick - 6) * (i / (n - 1))) / 2 - 1.5; disc(pts[i][0] - dy / l * w, pts[i][1] + dx / l * w, 1.3); }
      if (!pull) { ctx.fillStyle = a.trail.length ? C.suck : C.arm; disc(a.x, a.y, a.trail.length ? 3.2 : 4.5); }
      // the coils on the mast
      const w = a.wrap;
      if (w) {
        const turns = Math.abs(w.th) / TAU, wy = w.y + (pull ? dyS : 0);
        if (wy < SEA) for (let k = 0; k < turns; k++) {
          const f = Math.min(1, turns - k), y0 = wy - k * (K.RISE + 2) + 2, x0 = MX - 11 * w.side, x1 = x0 + 22 * w.side * f;
          ctx.strokeStyle = C.suck; ctx.lineWidth = 7.5; line(x0, y0, x1, y0 - 4 * f); ctx.strokeStyle = C.arm; ctx.lineWidth = 5; line(x0, y0, x1, y0 - 4 * f);
        }
        if (!sim.over) txt(`${w.coils}/${lv.coils}`, MX + (w.side < 0 ? 28 : -28), w.y + 4, t - this.coilT < 0.25 ? 'bold 18px monospace' : 'bold 13px monospace', w.coils >= lv.coils || t - this.coilT < 0.25 ? C.gold : C.white);
      }
      // what it holds
      a.held.forEach((c, i) => { const wig = Math.sin(t * 22 + i * 2) * 2; ctx.fillStyle = c.kind === 'guard' ? C.idle : C.man; ctx.fillRect(c.x - 3, c.y - 3 + wig * 0.3, 6, 10); disc(c.x + wig * 0.4, c.y - 6, 3.4); });
      // harpoons in the air, what was cut off, rings on the water
      sim.harps.forEach((h) => { const k = h.t / h.dur, hx = h.x0 + (h.x1 - h.x0) * k, hy = h.y0 + (h.y1 - h.y0) * k, l = hyp(h.x1 - h.x0, h.y1 - h.y0) || 1; ctx.strokeStyle = C.white; ctx.lineWidth = 2; line(hx, hy, hx - (h.x1 - h.x0) / l * 16, hy - (h.y1 - h.y0) / l * 16); });
      this.bits.forEach((b) => { ctx.globalAlpha = 1 - b.t / 0.9; ctx.strokeStyle = C.red; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < b.pts.length; i += 2) { const y = b.pts[i + 1] + 150 * b.t * b.t; if (i) ctx.lineTo(b.pts[i] + b.t * 14, y); else ctx.moveTo(b.pts[i] + b.t * 14, y); } ctx.stroke(); ctx.globalAlpha = 1; });
      ctx.strokeStyle = C.foam; ctx.lineWidth = 1.5;
      this.rings.forEach((r) => { ctx.globalAlpha = 1 - r.t / 0.5; ctx.beginPath(); ctx.ellipse(r.x, SEA, 6 + r.t * 44, 2 + r.t * 6, 0, 0, TAU); ctx.stroke(); });
      ctx.globalAlpha = 0.55; ctx.beginPath(); for (let x = -10; x <= 370; x += 10) { const y = SEA + Math.sin(x * 0.06 + t * 1.6) * 1.4; if (x > -10) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); ctx.globalAlpha = 1;
      if (won) for (let i = 0; i < 9; i++) { const k = (e * 0.9 + i * 0.37) % 1; ctx.globalAlpha = (1 - k) * Math.min(1, e); ctx.fillStyle = C.foam; disc(MX - 70 + ((i * 53) % 140), SEA + 70 - k * 70, 2 + (i % 3)); ctx.globalAlpha = 1; }
      this.pops.forEach((p) => { ctx.globalAlpha = Math.min(1, (p.life - p.t) * 3); txt(p.s, clamp(p.x, 70, 290), p.y - p.t * 26, p.big ? 'bold 14px monospace' : 'bold 12px monospace', p.col); ctx.globalAlpha = 1; });

      // ---- the top strip: which ship, how near port she is, how long the arm is and how long it must be
      ctx.fillStyle = 'rgba(8,14,26,0.6)'; ctx.fillRect(-20, -OY - 10, 400, OY + 52);
      txt(`${this.li + 1}/${LEVELS.length}  ${lv.name}`, 10, 16, 'bold 11px monospace', C.white, 'left');
      const hot = sim.port > 0.75 && Math.sin(t * 9) > 0;
      ctx.strokeStyle = hot ? C.red : 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; line(150, 12, 262, 12);
      ctx.fillStyle = C.lamp; ctx.fillRect(264, 5, 5, 11); txt('PORT', 272, 16, 'bold 9px monospace', hot ? C.red : C.lamp, 'left');
      const sx = 150 + 112 * sim.port; ctx.fillStyle = hot ? C.red : C.white; ctx.beginPath(); ctx.moveTo(sx - 6, 16); ctx.lineTo(sx + 6, 16); ctx.lineTo(sx + 3, 20); ctx.lineTo(sx - 3, 20); ctx.closePath(); ctx.fill(); ctx.fillRect(sx - 1, 6, 2, 10);
      if (!S.fixed) { ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(306, 4, 48, 18); txt('RETRY', 330, 17, 'bold 10px monospace', C.white); }
      const lo = 338, hi = sim.need + 30, bx = 44, bw = 306, at = (v) => bx + bw * clamp((v - lo) / (hi - lo), 0, 1);
      txt('ARM', 10, 39, 'bold 10px monospace', C.arm, 'left');
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fillRect(bx, 31, bw, 8);
      ctx.fillStyle = ready ? C.gold : C.arm; ctx.fillRect(bx, 31, at(a.len) - bx, 8);
      if (a.trail.length) { ctx.fillStyle = C.suck; ctx.fillRect(bx, 34, at(sim.used()) - bx, 2); }      // how much of it is out now
      const fx = at(sim.need); ctx.fillStyle = C.gold; ctx.fillRect(fx - 1, 27, 2, 16); ctx.beginPath(); ctx.moveTo(fx + 1, 27); ctx.lineTo(fx + 9, 30); ctx.lineTo(fx + 1, 33); ctx.closePath(); ctx.fill();

      // ---- one line of words under the surface, and the thumb that shows the move
      let hint = this.msg ? this.msg.text : '';
      if (!hint && !sim.over) {
        if (!seen.drag) hint = 'DRAG ANYWHERE. THE ARM FOLLOWS YOUR THUMB';
        else if (a.held.length && !seen.eat) hint = 'LET GO: IT PULLS HIM UNDER';
        else if (w) hint = w.coils >= lv.coils ? 'LET GO: PULL HER UNDER' : `DRAW CIRCLES: ${w.coils} OF ${lv.coils} COILS`;
        else if (ready && !seen.coil) hint = 'LONG ENOUGH. TOUCH THE MAST, THEN DRAW CIRCLES';
        else if (seen.eat && !ready && sim.eaten < 2) hint = 'EAT UNTIL THE ARM REACHES THE FLAG';
      }
      if (hint) { ctx.font = 'bold 12px monospace'; const wd = ctx.measureText(hint).width + 16; ctx.fillStyle = 'rgba(6,14,22,0.78)'; ctx.fillRect(180 - wd / 2, SEA + 45, wd, 22); txt(hint, 180, SEA + 60.5, 'bold 12px monospace', this.msg ? C.gold : C.white); }
      if (!seen.drag && !sim.over) {
        const k = (t % 1.5) / 1.5, hy = 548 - Math.min(1, k * 1.5) * 86;
        ctx.globalAlpha = k < 0.8 ? 0.85 : (1 - k) * 4; ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(180, hy, 15, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.25)'; disc(180, hy, 15);
        ctx.setLineDash([3, 6]); line(180, 548, 180, hy + 17); ctx.setLineDash([]); ctx.globalAlpha = 1;
        txt('UNDERTOW', 196, 96, 'bold 34px monospace', C.white); txt('PULL HER UNDER BEFORE SHE MAKES PORT', 196, 115, 'bold 10px monospace', C.gold); txt('a grey toy: plain shapes on purpose', 196, 130, '10px monospace', C.foam);
      }

      // ---- the end of a ship
      const cardAt = won ? 2.2 : 1.0;
      if (sim.over && e > cardAt) {
        const py = 300, last = this.li === LEVELS.length - 1;
        ctx.fillStyle = 'rgba(6,14,22,0.9)'; ctx.fillRect(28, py, 304, 96); ctx.strokeStyle = won ? C.gold : C.red; ctx.lineWidth = 2; ctx.strokeRect(28, py, 304, 96);
        txt(won ? 'PULLED UNDER' : 'SHE MADE PORT', 180, py + 30, 'bold 20px monospace', won ? C.gold : C.red);
        txt(won ? `${this.endSecs} S${this.wasBest !== undefined ? (this.endSecs < this.wasBest ? '  (BEST!)' : `  (BEST ${best[this.li]})`) : ''}   ${sim.eaten} EATEN   ${sim.cuts} ${sim.cuts === 1 ? 'CUT' : 'CUTS'}` : `${sim.eaten} EATEN   ${sim.cuts} ${sim.cuts === 1 ? 'CUT' : 'CUTS'}   ARM ${Math.round((a.len - 338) / 10)} OF ${Math.round((sim.need - 338) / 10)}`, 180, py + 52, '11px monospace', C.white);
        if (e > cardAt + 0.6) txt(won ? (last ? 'THAT WAS THE LAST SHIP. TAP TO START OVER' : 'TAP FOR THE NEXT SHIP') : 'TAP TO TRY AGAIN', 180, py + 78, 'bold 11px monospace', Math.sin(t * 5) > -0.4 ? C.white : C.foam);
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: C.sea2 });
})();
