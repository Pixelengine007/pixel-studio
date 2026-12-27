// TOP HEAVY, chapter one. One room: a giant asleep at his kitchen table, six things to steal. The picture is pixel.js.
// The rules are the grey toy's (games/toy-top-heavy/game.js), copied without a change: everything from the next line to the
// line "the page" below is the same text, and tools/dev/th_same.js plays both on the same seeds to prove it.
// What is being tested (the doing, not the look):
//   1. Everything you take stacks on your back as a real object, in the order you took it.
//   2. The stack leans when you speed up, slow down, jump or land. The taller it is, and the heavier it is up top,
//      the further it leans and the longer it swings. Past a thing's grip it slides (you see it slide and hear it
//      creak); past its edge it falls, and everything above it goes with it.
//   3. What falls makes noise: by what it is (the anvil clangs, the vase smashes, the pillow makes none) and by how
//      near his ear it lands. Enough noise wakes the giant. So does dawn.
//   4. Awake, his hand comes down where you are. The hole in the wall is the way out: you keep what you carry out.
//   5. The room pushes back: the lamp over the table knocks off what is too tall, his breath blows across the table,
//      the clothesline sags and bounces, the chicken flaps.
// The rules live in Sim (no drawing, no browser), so the same code runs in the page and in tools/dev/th.js under node.
(function () {
  'use strict';
  const TAU = Math.PI * 2, hyp = Math.hypot;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sgn = (v) => (v < 0 ? -1 : 1);

  // every number of the rules in one place (lengths in px of a 360 x 640 field, times in seconds)
  const K = {
    G: 1300, VMAX: 115, ACC: 420, DEC: 380, BRAKE: 560, AIR: 260, JV: 460, FALL: 720,      // the thief: gravity, walking, jumping
    COYOTE: 0.09, BUFFER: 0.14, DROP: 0.22, PW: 16, PH: 26,                     // forgiving jumps; drop-through; his size
    LOADV: 0.05, LOADJ: 0.014,                                                  // speed and jump lost per unit of weight carried
    STIFF: 405000, I0: 720, DAMP: 1.6, SOFT: 0.72,                              // the stack: how hard his back holds it upright, damping, a pillow under things
    SLIP: 0.42, SLIDE: 300, ACCSLIP: 0.35, SHRUG: 10, TOPPLE: 1.25,             // grip as a lean (rad), how fast a thing slides past it, how much a jolt counts, settling it back
    RUNGRIP: 0.25, LANDV: 300, LANDDIP: 600, LANDT: 0.18,                       // running and landing loosen the stack
    TAKE: 0.35, STILL: 14,                                                      // stand this long, this slow, on a thing to take it
    WAKE: 100, SETTLE: 5, NIGHT: 120, DAWNP: 1.7, NEAR: 1.7, FAR: 0.45, HEAR: 220, // the giant's sleep: noise sinks back, dawn does not
    THUD: 3, THUDV: 360,                                                        // a loaded thief landing hard makes noise too
    BREATH: [1.8, 1.0, 1.4], WIND: 14.5, WPUSH: 120, WREACH: 200,                 // his breath: in, out (the gust), rest; how hard it blows, and how far
    FLAP: 80, FLAPT: [5.5, 3], TURNT: [3, 4], TELL: 0.9,                        // the chicken
    ROPEK: 247, ROPEC: 6.3, SAG0: 6, SAG1: 20,                                  // the clothesline: spring, damping, sag empty and loaded
    HANDV: 160, HANDUP: 15, WIND_UP: 0.5, LIFT: 0.4, RISE: 1.4, REACH: 30,      // his hand, awake
    GOOD: 40,                                                                   // a haul this good counts as a win (for the test tools)
  };

  // the six things. w x h, m: weight; grip: how hard it holds on the thing below; top: how well what sits on it holds
  // (honey: glued; a vase's neck and a ball's top: badly); noise: what its fall is worth at full speed
  const ITEMS = {
    anvil: { name: 'ANVIL', w: 32, h: 17, m: 3.0, grip: 1.5, top: 1.2, val: 20, noise: 48, kind: 'heavy' },
    vase: { name: 'VASE', w: 18, h: 29, m: 0.9, grip: 1.0, top: 0.55, val: 30, noise: 45, kind: 'fragile', breaks: true },
    chicken: { name: 'CHICKEN', w: 22, h: 18, m: 0.8, grip: 0.9, top: 0.8, val: 20, noise: 18, kind: 'alive' },
    pillow: { name: 'PILLOW', w: 34, h: 13, m: 0.4, grip: 1.2, top: 1.0, val: 5, noise: 0, kind: 'soft' },
    honey: { name: 'HONEY', w: 19, h: 20, m: 1.2, grip: 1.0, top: 99, val: 10, noise: 26, kind: 'sticky' },
    ball: { name: 'BALL', w: 19, h: 19, m: 0.6, grip: 0.5, top: 0.75, val: 15, noise: 14, kind: 'bouncy' },
  };
  const ORDER = ['pillow', 'honey', 'anvil', 'vase', 'ball', 'chicken'];

  // the room. Ledges are one-way (jump up through, drop down through) except the floor and the high shelf.
  const ROOM = {
    floor: 604, ceil: 32, exitX: 14, wallL: 8, wallR: 352,
    ledges: [
      { id: 'floor', x0: 0, x1: 244, y: 604, solid: true },
      { id: 'chair', x0: 44, x1: 114, y: 548 },
      { id: 'table', x0: 98, x1: 246, y: 492 },
      { id: 'shelfA', x0: 0, x1: 114, y: 436 },
      { id: 'shelfB', x0: 0, x1: 98, y: 380 },
      { id: 'shelfC', x0: 0, x1: 86, y: 324 },
      { id: 'high', x0: 268, x1: 360, y: 318, solid: true },
    ],
    rope: { id: 'rope', x0: 86, y0: 324, x1: 268, y1: 318 },
    lamp: { x0: 162, x1: 206, y0: 356, y1: 374, cx: 184 },
    head: { cx: 324, cy: 414, rx: 72, ry: 62 }, arm: { x0: 246, x1: 360, y0: 476, y1: 492 }, boots: { x0: 244, y0: 556 },
    nose: { x: 246, y: 428 }, ear: { x: 338, y: 414 },
    start: { x: 44, on: 'floor' }, leave: 0.4,
    items: { pillow: { x: 150, on: 'floor' }, honey: { x: 20, on: 'shelfB' }, anvil: { x: 118, on: 'table' }, vase: { x: 220, on: 'table' }, ball: { x: 22, on: 'shelfA' }, chicken: { x: 322, on: 'high' } },
  };
  const LEDGE = {}; ROOM.ledges.forEach((l) => { LEDGE[l.id] = l; });

  function mulberry(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // the giant's left edge at height y (his face, his forearm on the table, his boots under it): nothing passes it
  function giantLeft(y) {
    const h = ROOM.head, a = ROOM.arm;
    let x = 999;
    if (y >= a.y0 && y <= a.y1 + 0.01) x = Math.min(x, a.x0);
    if (y >= ROOM.boots.y0) x = Math.min(x, ROOM.boots.x0);
    const u = (y - h.cy) / h.ry;
    if (u > -1 && u < 1) x = Math.min(x, h.cx - h.rx * Math.sqrt(1 - u * u));
    if (y > ROOM.nose.y - 12 && y < ROOM.nose.y + 10) x = Math.min(x, ROOM.nose.x);
    return x;
  }
  function inHead(x, y) { const h = ROOM.head, u = (x - h.cx) / h.rx, v = (y - h.cy) / h.ry; return u * u + v * v < 1 || (x >= ROOM.arm.x0 && y >= ROOM.arm.y0 && y <= ROOM.arm.y1); }

  // ======================================================================================================
  // The rules
  // ======================================================================================================
  class Sim {
    constructor(rnd) {
      this.rnd = rnd; this.t = 0; this.over = false; this.won = false; this.escaped = false; this.caught = false; this.haul = 0; this.endT = 0;
      this.ev = [];
      this.p = { x: ROOM.start.x, y: LEDGE[ROOM.start.on].y, vx: 0, vy: 0, on: ROOM.start.on, coyote: 0, buffer: 0, dropT: 0, face: 1, still: 0, takeT: 0, takeId: null, dipT: 0, dipK: 0, phase: 0, ab: 0, abf: 0, air: 0, peak: 0 };
      this.st = { items: [], th: 0, om: 0, omd: 0, slideOn: [] };      // the stack, bottom first; items: { id, s }
      this.cmd = { move: 0, jump: false, drop: false };
      this.loose = ORDER.map((id) => { const at = ROOM.items[id]; return { id, x: at.x, y: LEDGE[at.on].y, vx: 0, vy: 0, on: at.on, rest: true, spin: 0, broken: false, bounces: 0, wdir: 1 }; });
      this.rope = { sag: K.SAG0, v: 0, acc: 0 };
      this.z = 0; this.awake = false; this.wt = 0; this.said60 = false; this.said80 = false;
      this.hand = null;
      this.chick = { flapT: K.FLAPT[0] + rnd() * K.FLAPT[1], turnT: K.TURNT[0] + rnd() * K.TURNT[1], face: rnd() < 0.5 ? -1 : 1, tell: false };
      // what happened, for the end card and the tools
      this.fell = 0; this.smashed = 0; this.noiseSum = 0; this.loudest = null; this.took = 0; this.maxStack = 0; this.beamHits = 0; this.bonks = 0; this.slams = 0;
    }

    // the thumb or keys: move -1..1 (how fast, which way), jump and drop are presses
    input(move, jump, drop) { this.cmd.move = clamp(move || 0, -1, 1); if (jump) this.cmd.jump = true; if (drop) this.cmd.drop = true; }

    mass() { let m = 0; for (const it of this.st.items) m += ITEMS[it.id].m; return m; }
    worth() { let v = 0; for (const it of this.st.items) v += ITEMS[it.id].val; return v; }
    dawn() { return 100 * Math.pow(Math.min(1, this.t / K.NIGHT), K.DAWNP); }
    meter() { return this.awake ? 100 : Math.min(100, this.dawn() + this.z); }
    score() { return this.escaped ? this.haul : 0; }
    // where his breath is in its cycle: 'in', 'out' (w: how hard it blows now, 0..1) or 'rest'
    breath() {
      const b = K.BREATH, per = b[0] + b[1] + b[2], u = this.t % per;
      if (this.awake) return { k: 'rest', w: 0, u: 0 };
      if (u < b[0]) return { k: 'in', w: 0, u: u / b[0] };
      if (u < b[0] + b[1]) { const v = (u - b[0]) / b[1]; return { k: 'out', w: Math.sin(Math.PI * v), u: v }; }
      return { k: 'rest', w: 0, u: (u - b[0] - b[1]) / b[2] };
    }

    // ---------- supports: the y of a ledge or the clothesline at x (null: x is off it)
    top(id, x) {
      if (id === 'rope') {
        const r = ROOM.rope; if (x < r.x0 || x > r.x1) return null;
        const u = (x - r.x0) / (r.x1 - r.x0); return r.y0 + (r.y1 - r.y0) * u + this.rope.sag * 4 * u * (1 - u);
      }
      const l = LEDGE[id]; if (x < l.x0 || x > l.x1) return null; return l.y;
    }
    supports() { return ['floor', 'chair', 'table', 'shelfA', 'shelfB', 'shelfC', 'high', 'rope']; }
    oneWay(id) { return id !== 'floor' && id !== 'high'; }

    // ---------- the stack's shape: for item j its height along the stack (centre), its sideways slide, and where it is drawn
    geom() {
      const st = this.st, p = this.p, out = []; let d = 0, S = 0;
      const bx = p.x, by = p.y - K.PH, s = Math.sin(st.th), c = Math.cos(st.th);
      for (let j = 0; j < st.items.length; j++) {
        const it = st.items[j], I = ITEMS[it.id]; S += it.s;
        const yc = d + I.h / 2;
        const cx = bx + yc * s + S * c, cy = by - yc * c + S * s;
        const hx = Math.abs(c) * I.w / 2 + Math.abs(s) * I.h / 2, hy = Math.abs(s) * I.w / 2 + Math.abs(c) * I.h / 2;
        out.push({ j, id: it.id, yc, S, cx, cy, hx, hy, w: I.w, h: I.h, m: I.m });
        d += I.h;
      }
      return out;
    }
    height() { let h = 0; for (const it of this.st.items) h += ITEMS[it.id].h; return h; }
    // how well joint j holds (in rad of lean): the grip of item j on what is under it (the thief's back for j = 0)
    holdOf(j) {
      const it = this.st.items[j], I = ITEMS[it.id];
      if (j === 0) return K.SLIP * Math.min(I.grip, 1.4);
      const below = ITEMS[this.st.items[j - 1].id];
      if (below.top >= 99) return Infinity;      // honey: what sits on it is glued
      return K.SLIP * Math.min(I.grip, below.top);
    }
    edgeOf(j) { const it = ITEMS[this.st.items[j].id], w = j === 0 ? K.PW + 8 : ITEMS[this.st.items[j - 1].id].w; return 0.45 * Math.min(w, it.w) + 2; }

    noise(L, x, y, what) {
      if (L <= 0 || this.over) return;
      const d = hyp(x - ROOM.ear.x, y - ROOM.ear.y), att = clamp(K.NEAR - d / K.HEAR, K.FAR, K.NEAR), n = L * att;
      if (!this.awake) {
        this.z += n; this.noiseSum += n;
        if (!this.loudest || n > this.loudest.n) this.loudest = { n, what };
      }
      this.ev.push({ k: 'noise', x, y, n, what });
    }

    step(dt) {
      const n = Math.max(1, Math.ceil(dt * 120 - 1e-6)), h = dt / n;
      for (let i = 0; i < n; i++) this.sub(h);
      this.cmd.jump = false; this.cmd.drop = false;
    }

    sub(dt) {
      this.t += dt;
      if (this.over) { this.endT += dt; this.stepLoose(dt); return; }
      this.stepRope(dt);
      this.stepThief(dt);
      if (this.over) return;
      this.stepStack(dt);
      this.stepLoose(dt);
      this.stepTake(dt);
      this.stepGiant(dt);
    }

    stepRope(dt) {
      const r = this.rope, p = this.p, R = ROOM.rope;
      let target = K.SAG0;
      if (p.on === 'rope') { const u = clamp((p.x - R.x0) / (R.x1 - R.x0), 0, 1); target += K.SAG1 * (2 + this.mass()) / 9 * 4 * u * (1 - u) * 1.4; }
      const a = -K.ROPEK * (r.sag - target) - K.ROPEC * r.v;
      r.v += a * dt; r.sag += r.v * dt; r.acc = a;
    }

    stepThief(dt) {
      const p = this.p, cmd = this.cmd, M = this.mass();
      const vmax = K.VMAX / (1 + K.LOADV * M);
      if (cmd.jump) { p.buffer = K.BUFFER; cmd.jump = false; }
      if (p.buffer > 0) p.buffer -= dt;
      if (p.dropT > 0) p.dropT -= dt;
      if (p.dipT > 0) p.dipT -= dt;
      // his breath pushes you back from his face
      const br = this.breath(); let push = 0;
      if (br.w > 0 && p.x < ROOM.nose.x + 4) { const d = hyp(p.x - ROOM.nose.x, p.y - 10 - ROOM.nose.y), f = clamp(1 - d / K.WREACH, 0, 1); push = -K.WPUSH * br.w * f; }
      this.windF = br.w > 0 ? br.w * clamp(1 - hyp(p.x - ROOM.nose.x, p.y - 10 - ROOM.nose.y) / K.WREACH, 0, 1) * (p.x < ROOM.nose.x + 4 ? 1 : 0) : 0;
      const target = cmd.move * vmax, vx0 = p.vx;
      if (p.on) {
        const speeding = Math.abs(target) > Math.abs(p.vx) && sgn(target) === sgn(p.vx || target);
        const a = speeding ? K.ACC * (0.3 + 0.7 * Math.abs(cmd.move)) : target * p.vx < 0 ? K.BRAKE : K.DEC;      // letting go stops you more gently than pushing the other way
        p.vx += clamp(target - p.vx, -a * dt, a * dt);
      } else p.vx += clamp(target - p.vx, -K.AIR * dt, K.AIR * dt);
      p.vx += push * dt;
      if (Math.abs(cmd.move) > 0.05) p.face = sgn(cmd.move);
      // jumping and dropping
      if (p.buffer > 0 && (p.on || p.coyote > 0)) {
        p.vy = -K.JV * (1 - K.LOADJ * M); p.on = null; p.coyote = 0; p.buffer = 0; p.air = 0; p.peak = p.y;
        this.ev.push({ k: 'jump', x: p.x, y: p.y });
      }
      if (cmd.drop && p.on && this.oneWay(p.on) && p.on !== 'rope') { p.dropT = K.DROP; p.on = null; p.vy = 30; p.coyote = 0; p.peak = p.y; this.ev.push({ k: 'drop' }); }
      cmd.drop = false;
      if (p.coyote > 0) p.coyote -= dt;
      // move sideways, stopped by the walls and the giant
      const xPrev = p.x; p.x += p.vx * dt;
      if (p.x < ROOM.wallL) { p.x = ROOM.wallL; p.vx = 0; }
      if (p.x > ROOM.wallR) { p.x = ROOM.wallR; p.vx = 0; }
      const gl = Math.min(giantLeft(p.y - 2), giantLeft(p.y - K.PH / 2), giantLeft(p.y - K.PH + 2));
      if (p.x + K.PW / 2 > gl) { p.x = Math.min(xPrev, gl - K.PW / 2); if (p.vx > 0) p.vx = 0; }
      p.ab = (p.vx - vx0) / dt;
      p.abf += (p.ab - p.abf) * Math.min(1, dt / 0.05);
      // up and down
      const yPrev = p.y;
      if (p.on) {
        const y = this.top(p.on, p.x);
        if (y === null) {
          // walked off this ledge: onto another at the same height, or into the air
          let next = null;
          for (const id of this.supports()) { if (id === p.on) continue; const ty = this.top(id, p.x); if (ty !== null && Math.abs(ty - p.y) < 6) { next = id; break; } }
          if (next) { p.on = next; p.y = this.top(next, p.x); }
          else { p.on = null; p.coyote = K.COYOTE; p.vy = 0; p.peak = p.y; p.air = 0; }
        } else p.y = y;
      }
      if (!p.on) {
        p.vy = Math.min(K.FALL, p.vy + K.G * dt); p.y += p.vy * dt; p.air += dt;
        if (p.y < p.peak) p.peak = p.y;
        if (p.y - K.PH < ROOM.ceil) { p.y = ROOM.ceil + K.PH; if (p.vy < 0) p.vy = 0; }
        if (p.vy >= 0) {
          let best = null, by = 1e9;
          for (const id of this.supports()) {
            if (p.dropT > 0 && this.oneWay(id)) continue;
            const ty = this.top(id, p.x); if (ty === null) continue;
            if (yPrev <= ty + 0.5 && p.y >= ty && ty < by) { best = id; by = ty; }
          }
          if (best) this.land(best, by);
        }
        if (p.y > ROOM.floor + 40) { p.y = ROOM.floor; p.on = 'floor'; p.vy = 0; }      // never falls out of the room
      }
      if (p.on === 'floor' && p.x <= ROOM.exitX && cmd.move < -0.2 && this.st.items.length) { p.leaveT = (p.leaveT || 0) + dt; if (p.leaveT >= ROOM.leave) this.escape(); }
      else p.leaveT = 0;
      if (p.on === 'floor' && p.x <= ROOM.exitX && !this.st.items.length && !this.saidEmpty) { this.saidEmpty = true; this.ev.push({ k: 'empty' }); }
      if (p.x > ROOM.exitX + 20) this.saidEmpty = false;
    }

    land(id, y) {
      const p = this.p, v = p.vy;
      p.y = y; p.on = id; p.vy = 0;
      if (id === 'rope') this.rope.v += v * 0.12;
      if (v > K.LANDV) { p.dipK = Math.min(0.6, (v - K.LANDV) / K.LANDDIP); p.dipT = K.LANDT; }
      const M = this.mass();
      if (v > K.THUDV && M > 0) this.noise(K.THUD * M * (v - K.THUDV) / 200, p.x, p.y, 'YOUR LANDING');
      this.ev.push({ k: 'land', x: p.x, y: p.y, v });
    }

    escape() {
      const p = this.p;
      this.over = true; this.escaped = true; this.haul = this.worth(); this.won = this.haul >= K.GOOD; p.vx = 0;
      this.ev.push({ k: 'exit', haul: this.haul });
    }

    stepStack(dt) {
      const st = this.st, p = this.p, n = st.items.length;
      if (!n) { st.th = 0; st.om = 0; st.omd = 0; return; }
      const g = this.geom();
      // gravity as the stack feels it: less in the air, less while the clothesline drops under you
      let G = p.on ? K.G : K.G * 0.15;
      if (p.on === 'rope') { const R = ROOM.rope, u = clamp((p.x - R.x0) / (R.x1 - R.x0), 0, 1); G = Math.max(200, K.G - this.rope.acc * 4 * u * (1 - u)); }
      let Q = 0, Qs = 0, I = K.I0, soft = false;
      for (let j = 0; j < n; j++) { const q = g[j]; Q += q.m * q.yc; Qs += q.m * q.S; I += q.m * (q.yc * q.yc + q.S * q.S); if (st.items[j].id === 'pillow' && j < n - 1) soft = true; }
      const kap = K.STIFF * (soft ? K.SOFT : 1);
      const ab = p.on ? p.ab : 0;
      // his breath leans it away from his face
      let tw = 0;
      if (this.windF > 0) for (let j = 0; j < n; j++) tw -= K.WIND * this.windF * (g[j].w * g[j].h / 300) * g[j].yc;
      const s = Math.sin(st.th), c = Math.cos(st.th);
      const torque = -kap * st.th + G * (Q * s + Qs * c) - ab * Q * c + tw;
      st.omd = torque / I - K.DAMP * st.om;
      st.om += st.omd * dt; st.th += st.om * dt;
      // the chicken: it turns now and then, and flaps (after puffing up) toward where it faces
      const ci = st.items.findIndex((it) => it.id === 'chicken');
      if (ci >= 0) {
        const ch = this.chick;
        ch.turnT -= dt; if (ch.turnT <= 0 && !ch.tell) { ch.face = -ch.face; ch.turnT = K.TURNT[0] + this.rnd() * K.TURNT[1]; }
        ch.flapT -= dt;
        if (!ch.tell && ch.flapT <= K.TELL) { ch.tell = true; this.ev.push({ k: 'tell' }); }
        if (ch.flapT <= 0) { ch.tell = false; ch.flapT = K.FLAPT[0] + this.rnd() * K.FLAPT[1]; st.om += K.FLAP * ch.face * g[ci].yc / I; this.noise(4, g[ci].cx, g[ci].cy, 'THE CHICKEN'); this.ev.push({ k: 'flap', face: ch.face }); }
      }
      // grip: running bobs it loose a little, a hard landing a lot
      let gm = 1;
      if (p.on) { const vmax = K.VMAX / (1 + K.LOADV * this.mass()); p.phase += Math.abs(p.vx) * dt / 9; gm -= K.RUNGRIP * Math.pow(Math.min(1, Math.abs(p.vx) / vmax), 2); }
      if (p.dipT > 0) gm *= 1 - p.dipK;
      if (p.on === 'rope') gm *= clamp(G / K.G, 0.3, 1.2);
      this.gm = gm;
      if (!p.on) return;      // in the air nothing slides
      // slides: past its grip a thing slides; standing still you settle it back; past its edge it falls with all above it
      const shrug = Math.abs(p.vx) < 6 && p.on !== 'rope' && Math.abs(st.th) < 0.12;
      let Mup = 0, MYup = 0;
      const ybar = new Array(n);
      for (let j = n - 1; j >= 0; j--) { Mup += g[j].m; MYup += g[j].m * g[j].yc; ybar[j] = MYup / Mup; }
      for (let j = 0; j < n; j++) {
        const it = st.items[j];
        const te = st.th - K.ACCSLIP * (p.abf + st.omd * ybar[j]) / K.G;
        const hold = this.holdOf(j) * gm;
        if (Math.abs(te) > hold) {
          it.s += sgn(te) * K.SLIDE * (Math.abs(te) - hold) * dt;
          if (!st.slideOn[j]) { st.slideOn[j] = true; this.ev.push({ k: 'slide', j, id: it.id }); }
        } else {
          st.slideOn[j] = false;
          if (shrug) it.s -= clamp(it.s, -K.SHRUG * dt, K.SHRUG * dt);
        }
        if (Math.abs(it.s) > this.edgeOf(j)) { this.spill(j, sgn(it.s), 'slid'); return; }
      }
      if (Math.abs(st.th) > K.TOPPLE) { this.spill(0, sgn(st.th), 'toppled'); return; }
      // the lamp, the giant's face and the ceiling knock off what touches them
      const L = ROOM.lamp;
      for (let j = 0; j < n; j++) {
        const q = g[j];
        if (q.cx + q.hx > L.x0 && q.cx - q.hx < L.x1 && q.cy + q.hy > L.y0 && q.cy - q.hy < L.y1) { this.beamHits++; this.noise(8, L.cx, L.y1, 'THE LAMP'); this.ev.push({ k: 'beam', j }); this.spill(j, p.vx > 0 ? -1 : 1, 'lamp'); return; }
        if (inHead(q.cx + q.hx, q.cy) || inHead(q.cx + q.hx * 0.7, q.cy - q.hy)) { this.bonks++; this.noise(16, q.cx + q.hx, q.cy, 'HIS FACE'); this.ev.push({ k: 'bonk', j }); this.spill(j, -1, 'face'); return; }
        if (q.cy - q.hy < ROOM.ceil) { this.spill(j, p.vx > 0 ? -1 : 1, 'ceiling'); return; }
      }
    }

    // items j and up leave the stack and fall, each with the speed it had
    spill(j, dir, why) {
      const st = this.st, p = this.p, g = this.geom(), s = Math.sin(st.th), c = Math.cos(st.th);
      const gone = st.items.splice(j);
      for (let k = 0; k < gone.length; k++) {
        const q = g[j + k];
        const vx = p.vx + st.om * (q.yc * c - q.S * s) + dir * (why === 'lamp' || why === 'face' ? 70 : 45) * c;
        const vy = (p.on ? 0 : p.vy) + st.om * (q.yc * s + q.S * c) - 30 - k * 12;
        const L = this.loose.find((o) => o.id === gone[k].id);
        Object.assign(L, { x: q.cx, y: q.cy + q.h / 2, vx, vy, on: null, rest: false, spin: dir * (2 + k), rot: st.th, bounces: 0, from: q.cy, why });
        this.fell++;
        this.ev.push({ k: 'fall', id: gone[k].id, why, x: q.cx, y: q.cy });
      }
      st.slideOn.length = st.items.length;
      if (gone.some((it) => it.id === 'chicken')) this.chick.tell = false;
      this.ev.push({ k: 'spill', n: gone.length, why });
    }

    stepLoose(dt) {
      for (const L of this.loose) {
        if (L.broken || this.inStack(L.id)) continue;
        const I = ITEMS[L.id];
        if (L.rest) {
          if (L.id === 'chicken' && !this.over) {
            // a chicken on the loose walks to and fro on whatever it landed on
            const lg = LEDGE[L.on]; if (!lg) continue;
            L.x += L.wdir * 14 * dt;
            if (L.x < lg.x0 + 8) { L.x = lg.x0 + 8; L.wdir = 1; }
            const right = Math.min(lg.x1 - 8, L.on === 'floor' ? ROOM.boots.x0 - 10 : L.on === 'table' ? ROOM.arm.x0 - 10 : 999);
            if (L.x > right) { L.x = right; L.wdir = -1; }
          }
          continue;
        }
        const flutter = L.id === 'chicken';
        L.vy = Math.min(flutter ? 90 : K.FALL, L.vy + (flutter ? 420 : K.G) * dt);
        if (flutter) L.vx *= 1 - 1.5 * dt;
        const yPrev = L.y; L.x += L.vx * dt; L.y += L.vy * dt; L.rot = (L.rot || 0) + L.spin * dt;
        if (L.x < 8) { L.x = 8; L.vx = Math.abs(L.vx) * 0.5; }
        if (L.x > 352) { L.x = 352; L.vx = -Math.abs(L.vx) * 0.5; }
        if (L.y > ROOM.arm.y0 + 2 && L.x > ROOM.arm.x0 - 6) { L.x = ROOM.arm.x0 - 6; L.vx = -Math.abs(L.vx) * 0.4 - 10; }      // his legs and boots under the table
        // off the giant: it bounces back toward the room, and he feels it
        if (inHead(L.x + I.w / 2, L.y - I.h / 2)) {
          L.x = Math.min(L.x, giantLeft(L.y - I.h / 2) - I.w / 2 - 1); L.vx = -Math.abs(L.vx) * 0.4 - 30;
          if (!L.hitHim) { L.hitHim = true; this.noise(I.noise * 0.6 + 6, L.x, L.y, 'IT HIT HIM'); this.ev.push({ k: 'hithim', id: L.id, x: L.x, y: L.y }); }
        }
        if (L.vy < 0) continue;
        let best = null, by = 1e9;
        for (const l of ROOM.ledges) { if (L.x < l.x0 || L.x > l.x1) continue; if (yPrev <= l.y + 0.5 && L.y >= l.y && l.y < by) { best = l; by = l.y; } }
        // the giant's forearm on the table is a ledge for things too (they roll off it onto the table)
        if (!best && L.x >= ROOM.arm.x0 && yPrev <= ROOM.arm.y0 + 0.5 && L.y >= ROOM.arm.y0) { L.y = ROOM.arm.y0; L.vy = -L.vy * 0.3; L.vx = -Math.abs(L.vx) - 40; continue; }
        if (!best) continue;
        L.y = best.y; const v = L.vy;
        if (I.breaks && v > 150) {
          L.broken = true; this.smashed++; this.noise(I.noise * clamp(v / 420, 0.5, 1.25), L.x, L.y, 'THE VASE');
          this.ev.push({ k: 'smash', id: L.id, x: L.x, y: L.y }); continue;
        }
        if (L.id === 'ball' && v > 90 && L.bounces < 6) {
          L.bounces++; L.vy = -v * 0.62; L.vx *= 0.85;
          this.noise(I.noise * clamp(v / 450, 0.2, 1), L.x, L.y, 'THE BALL'); this.ev.push({ k: 'bounce', id: L.id, x: L.x, y: L.y, v }); continue;
        }
        L.vy = 0; L.vx = 0; L.on = best.id; L.rest = true; L.rot = 0; L.spin = 0; L.hitHim = false;
        L.x = clamp(L.x, best.x0 + 4, best.x1 - 4);
        if (best.id === 'floor') L.x = Math.min(L.x, ROOM.boots.x0 - 8);
        if (best.id === 'table') L.x = Math.min(L.x, ROOM.arm.x0 - 8);
        if (flutter) { this.noise(I.noise, L.x, L.y, 'THE CHICKEN'); this.ev.push({ k: 'squawk', x: L.x, y: L.y }); }
        else { this.noise(I.noise * clamp(v / 420, 0.35, 1.25), L.x, L.y, 'THE ' + I.name); this.ev.push({ k: 'landed', id: L.id, x: L.x, y: L.y, v }); }
      }
    }

    inStack(id) { for (const it of this.st.items) if (it.id === id) return true; return false; }

    // stand still on a thing to take it
    stepTake(dt) {
      const p = this.p;
      let near = null, nd = 1e9;
      if (p.on && Math.abs(p.vx) < K.STILL) {
        for (const L of this.loose) {
          if (L.broken || !L.rest || L.on !== p.on || this.inStack(L.id)) continue;
          const d = Math.abs(L.x - p.x); if (d < Math.max(5, ITEMS[L.id].w / 2 - 3) && d < nd) { near = L; nd = d; }      // standing over it, not beside it
        }
      }
      if (!near) { p.takeT = 0; p.takeId = null; return; }
      if (p.takeId !== near.id) { p.takeId = near.id; p.takeT = 0; }
      p.takeT += dt;
      if (p.takeT >= K.TAKE) {
        this.st.items.push({ id: near.id, s: 0 }); this.st.slideOn.push(false);
        near.rest = false; near.on = null; p.takeT = 0; p.takeId = null; this.took++;
        this.maxStack = Math.max(this.maxStack, this.st.items.length);
        if (near.id === 'chicken') { this.chick.flapT = Math.max(this.chick.flapT, 2.5); this.chick.tell = false; }
        this.ev.push({ k: 'take', id: near.id, n: this.st.items.length });
      }
    }

    stepGiant(dt) {
      if (!this.awake) {
        this.z = Math.max(0, this.z - K.SETTLE * dt);
        const m = this.meter();
        if (!this.said60 && m >= 60) { this.said60 = true; this.ev.push({ k: 'stir', level: 1 }); }
        if (!this.said80 && m >= 80) { this.said80 = true; this.ev.push({ k: 'stir', level: 2 }); }
        if (m < 50) this.said60 = false;
        if (m < 70) this.said80 = false;
        if (m >= K.WAKE) { this.awake = true; this.wt = 0; this.wokeBy = this.t >= K.NIGHT - 0.01 ? 'DAWN' : this.loudest ? this.loudest.what : 'NOISE'; this.ev.push({ k: 'wake' }); }
        return;
      }
      this.wt += dt;
      const p = this.p;
      if (!this.hand) { if (this.wt >= K.RISE) { this.hand = { st: 'track', x: ROOM.head.cx - 20, y: ROOM.head.cy - 40, t: 0, v: K.HANDV, sx: 0, sy: 0 }; this.ev.push({ k: 'hand' }); } return; }
      const H = this.hand; H.t += dt;
      const surf = this.surfaceUnder(p);
      if (H.st === 'track') {
        const tx = p.x, ty = surf - 70, dx = tx - H.x, dy = ty - H.y, d = hyp(dx, dy), stp = Math.min(d, H.v * dt);
        if (d > 0.01) { H.x += dx / d * stp; H.y += dy / d * stp; }
        if (Math.abs(dx) < 10 && Math.abs(dy) < 24 && H.t > 0.35) { H.st = 'wind'; H.t = 0; H.sx = H.x; H.sy = surf; this.ev.push({ k: 'windup', x: H.sx, y: H.sy }); }
      } else if (H.st === 'wind') {
        if (H.t >= K.WIND_UP) {
          H.st = 'slam'; H.t = 0; H.y = H.sy - 14; this.slams++;
          const hit = Math.abs(p.x - H.sx) < K.REACH && Math.abs(p.y - H.sy) < 26;
          this.ev.push({ k: 'slam', x: H.sx, y: H.sy, hit });
          if (hit) { this.over = true; this.caught = true; this.haul = 0; this.won = false; this.ev.push({ k: 'caught' }); return; }
          // the room shakes: the stack is jolted away from where it came down
          const dx = p.x - H.sx, st = this.st;
          if (st.items.length) { let I = K.I0; for (const q of this.geom()) I += q.m * q.yc * q.yc; st.om += sgn(dx) * clamp(1 - Math.abs(dx) / 220, 0.25, 1) * 3200 / Math.sqrt(I) * 0.05; }
          p.dipK = 0.5; p.dipT = 0.22;
        }
      } else if (H.st === 'slam') {
        if (H.t >= 0.12) { H.st = 'lift'; H.t = 0; }
      } else if (H.st === 'lift') {
        H.y -= 160 * dt;
        if (H.t >= K.LIFT) { H.st = 'track'; H.t = 0; H.v += K.HANDUP; }
      }
    }
    // the surface under the thief (where a hand coming down would meet him)
    surfaceUnder(p) {
      if (p.on) return p.y;
      let best = ROOM.floor;
      for (const id of this.supports()) { const ty = this.top(id, p.x); if (ty !== null && ty >= p.y - 1 && ty < best) best = ty; }
      return best;
    }
  }

  // ======================================================================================================
  // Test players. They read the rules' state and press the same controls a thumb would.
  // ======================================================================================================
  // how to get from one support to the next: walk to x and jump (dir: keep walking that way in the air),
  // walk off an end, or drop through
  const EDGES = {
    floor: { chair: { jump: 64 }, exit: { exit: true } },
    chair: { floor: { off: -1 }, table: { jump: 106 } },
    table: { chair: { off: -1 }, shelfA: { jump: 106 } },
    shelfA: { table: { off: 1 }, shelfB: { jump: 64 } },
    shelfB: { shelfA: { off: 1 }, shelfC: { jump: 56 } },
    shelfC: { shelfB: { drop: 56 }, rope: { walk: 1 } },
    rope: { shelfC: { walk: -1 }, high: { walk: 1 } },
    high: { rope: { walk: -1 } },
  };
  function route(from, to) {
    if (from === to) return [from];
    const prev = { [from]: null }, q = [from];
    while (q.length) { const a = q.shift(); for (const b of Object.keys(EDGES[a] || {})) { if (b in prev) continue; prev[b] = a; if (b === to) { const path = [b]; let c = a; while (c) { path.unshift(c); c = prev[c]; } return path; } q.push(b); } }
    return null;
  }

  // a test player's way of playing: the order it takes things in, how careful it is, how late it sees the lean
  const BOTS = {
    // knows the room: the anvil first (low and heavy), honey under the ball (glued), the vase between breaths,
    // never more than four things under the lamp, the pillow last (on top: light and silent)
    intended: { plan: ['anvil', 'honey', 'ball', 'vase', 'chicken', 'pillow'], care: 1.0, late: 0.05, wobble: 0.02, breath: true, lampSafe: true, bank: 0 },
    // a careful person who has learned the order but reacts later
    person: { plan: ['anvil', 'honey', 'ball', 'vase', 'chicken', 'pillow'], care: 0.85, late: 0.25, wobble: 0.08, breath: true, lampSafe: true, bank: 0 },
    // a first-timer: takes the nearest thing next, hurries, does not know about the lamp or his breath
    novice: { plan: 'nearest', care: 0.55, late: 0.4, wobble: 0.15, breath: false, lampSafe: false, bank: 0 },
    // greedy but careful: nearest first, watches the lamp
    greedy: { plan: 'nearest', care: 0.8, late: 0.25, wobble: 0.08, breath: true, lampSafe: true, bank: 0 },
    // knows the order, but plays like a thumb on glass: the stick moves fast, it lets go to stop, it sees the lean late, it ignores his breath
    thumb: { plan: ['anvil', 'honey', 'ball', 'vase', 'chicken', 'pillow'], care: 0.5, late: 0.35, wobble: 0.1, breath: false, lampSafe: true, bank: 0 },
    // banks early: three things and out
    banker: { plan: ['anvil', 'honey', 'ball'], care: 0.9, late: 0.2, wobble: 0.06, breath: true, lampSafe: true, bank: 0 },
  };

  function makeBot(sim, B, rnd) {
    const hist = [];      // the lean as it was seen a moment ago
    let goal = null, wait = 0, jumped = 0, airDir = 0, lastOn = null, stuck = 0, lastX = 0, pace = 0;
    const plan = Array.isArray(B.plan) ? B.plan.slice() : null;
    function nextGoal() {
      if (plan) { while (plan.length) { const id = plan[0]; const L = sim.loose.find((o) => o.id === id); if (!L || L.broken || sim.inStack(id)) { plan.shift(); continue; } return id; } return 'exit'; }
      // nearest by route length
      let best = 'exit', bd = 1e9;
      for (const L of sim.loose) { if (L.broken || sim.inStack(L.id) || !L.rest) continue; const r = route(sim.p.on || 'floor', L.on); if (!r) continue; const d = r.length * 120 + Math.abs(L.x - sim.p.x); if (d < bd) { bd = d; best = L.id; } }
      return best;
    }
    return function () {
      const p = sim.p, st = sim.st;
      hist.push(st.th); const lagN = Math.round(B.late * 60); const thSeen = hist.length > lagN ? hist[hist.length - 1 - lagN] : 0; if (hist.length > 120) hist.shift();
      let move = 0, jump = false, drop = false;
      if (sim.over) return { move, jump, drop };
      if (sim.awake) goal = 'exit';
      else if (!goal || goal === 'exit' || sim.inStack(goal) || (sim.loose.find((o) => o.id === goal) || {}).broken) goal = nextGoal();
      // a chicken that has fallen keeps walking: chase it only if it is not the plan's to skip
      if (!p.on) { move = jumped > 0 ? airDir * 0.5 : 0; jumped -= 1 / 60; return { move, jump, drop }; }
      const tgt = goal === 'exit' ? { on: 'floor', x: 0 } : (() => { const L = sim.loose.find((o) => o.id === goal); return L && L.rest ? { on: L.on, x: L.x } : null; })();
      if (!tgt) return { move: 0, jump, drop };      // what it wants is still falling
      const path = route(p.on, tgt.on);
      if (!path) return { move: 0, jump, drop };
      let wantX, act = null;
      if (path.length === 1) wantX = tgt.x;
      else {
        const e = EDGES[path[0]][path[1]];
        if (e.jump !== undefined) { wantX = e.jump; act = 'jump'; }
        else if (e.drop !== undefined) { wantX = e.drop; act = 'drop'; }
        else if (e.off) { wantX = e.off < 0 ? LEDGE[p.on].x0 - 8 : LEDGE[p.on].x1 + 8; }
        else if (e.walk) { wantX = e.walk > 0 ? 400 : -40; }
        else if (e.exit) wantX = 0;
      }
      // the lamp: never walk under it with too tall a stack (a careful player waits, a novice does not know)
      const L = ROOM.lamp, under = (x) => x > L.x0 - 10 && x < L.x1 + 10;
      if (B.lampSafe && p.on === 'table' && sim.height() + K.PH > LEDGE.table.y - L.y1 - 2 && ((p.x < L.x0 - 10 && wantX > L.x0 - 12) || (p.x > L.x1 + 10 && wantX < L.x1 + 12))) wantX = p.x < L.x0 ? L.x0 - 14 : L.x1 + 14;
      // his breath: wait out of reach while he breathes out, go in right after
      const br = sim.breath();
      if (B.breath && p.on === 'table' && wantX > 150) {
        const nearNose = (x) => ROOM.nose.x - x < 120;
        if ((br.k === 'out' || (br.k === 'in' && br.u > 0.55)) && nearNose(wantX) && !nearNose(p.x)) wantX = Math.min(wantX, ROOM.nose.x - 125);
        if (br.k === 'in' && br.u > 0.8 && nearNose(p.x) && goal !== 'vase') wantX = Math.min(wantX, ROOM.nose.x - 125);
      }
      const dx = wantX - p.x;
      const vmax = K.VMAX / (1 + K.LOADV * sim.mass()), n = st.items.length, hgt = sim.height();
      // how fast it dares to go: slower with a taller stack, slowest near the goal
      const dare = clamp(B.care === 1 ? 1 - hgt / 150 : 1 - B.care * hgt / 170, 0.22, 1);
      let v = sgn(dx) * Math.min(1, Math.sqrt(2 * 150 * Math.abs(dx)) / vmax, Math.abs(dx) / 12) * dare;
      if (goal === 'exit' && p.on === 'floor' && p.x < 40) v = -0.6;
      if (Math.abs(dx) < 2.5) v = 0;
      // keep under the stack: if it leans, step the way it leans (and do not stop dead while it swings)
      if (Math.abs(dx) > 10) v += (B.care * 2.2) * thSeen;      // near where it wants to be it stands still and lets the stack settle by itself
      v += (rnd() - 0.5) * B.wobble * 2;
      // soft starts: the stick moves at a limited pace
      const maxStep = (0.6 + 1.4 * (1 - B.care)) / 60 * (n ? 1 : 3), back = Math.abs(v) < Math.abs(pace) || v * pace < 0 ? 1.6 : 1;
      pace += clamp(v - pace, -maxStep * back, maxStep * back);
      move = clamp(pace, -1, 1);
      if (act && Math.abs(dx) < 3 && Math.abs(p.vx) < 10 + (1 - B.care) * 30 && Math.abs(st.th) < 0.08 + (1 - B.care) * 0.3) {
        const e = EDGES[path[0]][path[1]];
        if (act === 'jump') { jump = true; jumped = 0.5; airDir = e.dir || 0; } else drop = true;
        if (e.dir) { pace = e.dir * 0.45; move = pace; }
      }
      // stuck against something (it happens): hop
      if (Math.abs(p.x - lastX) < 0.05 && Math.abs(dx) > 6 && Math.abs(move) > 0.3) { stuck += 1 / 60; if (stuck > 1.5) { jump = true; stuck = 0; } } else stuck = 0;
      lastX = p.x; lastOn = p.on;
      return { move, jump, drop };
    };
  }
  // a scribbling thumb: random walking, random jumps and drops
  function makeWild(sim, rnd) {
    let move = 0, t = 0;
    return function () { t -= 1 / 60; if (t <= 0) { move = rnd() * 2 - 1; t = 0.2 + rnd() * 1.2; } return { move, jump: rnd() < 0.03, drop: rnd() < 0.01 }; };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { K, ITEMS, ROOM, LEDGE, Sim, BOTS, makeBot, makeWild, mulberry, route, giantLeft, inHead };
  if (typeof window === 'undefined' || !window.Studio) return;

  // =====================================================================================================
  // The page: the thumb, the sound, the words. The picture is drawn by pixel.js (window.THPixel), which only reads.
  // =====================================================================================================
  const S = window.Studio;
  const DESK = !S.fixed && !('ontouchstart' in window) && !(navigator.maxTouchPoints > 0);      // a computer: keys and a mouse, no thumb
  const FIT = Math.min(window.innerWidth / 360, window.innerHeight / 640) * (window.devicePixelRatio || 1);      // screen pixels per game pixel
  const RES = S.fixed ? 1 : DESK ? clamp(Math.ceil(FIT - 0.02), 1, 3) : FIT < 1.9 ? 2 : 1;      // a phone: 1, enlarged pixel by pixel by the page; a computer window (or a touch screen that shows it small): the next whole size up, see the last lines of frame in pixel.js
  window.THRules = { K, ITEMS, ROOM, LEDGE, giantLeft, inHead };
  const N = (type, f0, f1, at, dur, vol, x) => Object.assign({ type, f0, f1, at, dur, vol }, x || {});
  S.defineSfx('jump', [N('square', 300, 520, 0, 0.08, 0.1)]);
  S.defineSfx('land', [N('triangle', 150, 70, 0, 0.08, 0.2), N('triangle', 430, 210, 0, 0.06, 0.12)]);
  S.defineSfx('take', [N('square', 660, 990, 0, 0.07, 0.13), N('square', 990, 1320, 0.06, 0.06, 0.1)]);
  S.defineSfx('creak', [N('sawtooth', 430, 330, 0, 0.11, 0.3, { bp: 1300, q: 3 }), N('sawtooth', 520, 380, 0.1, 0.12, 0.26, { bp: 1500, q: 3 })]);
  S.defineSfx('clang', [N('square', 880, 860, 0, 0.5, 0.18), N('square', 1318, 1300, 0, 0.35, 0.1), N('noise', 0, 0, 0, 0.08, 0.3, { bp: 2500, q: 1 })]);
  S.defineSfx('smash', [N('noise', 0, 0, 0, 0.35, 0.32, { bp: 3200, q: 1 }), N('noise', 0, 0, 0.05, 0.2, 0.2, { bp: 6000, q: 2 }), N('square', 1800, 2400, 0, 0.05, 0.08)]);
  S.defineSfx('thud', [N('triangle', 120, 55, 0, 0.18, 0.3), N('triangle', 360, 150, 0, 0.12, 0.26), N('noise', 0, 0, 0, 0.1, 0.3, { bp: 900, q: 1 })]);
  S.defineSfx('boing', [N('triangle', 240, 540, 0, 0.13, 0.16), N('square', 480, 1080, 0, 0.13, 0.07)]);
  S.defineSfx('soft', [N('noise', 0, 0, 0, 0.12, 0.08, { bp: 600, q: 1 })]);
  S.defineSfx('squawk', [N('square', 900, 620, 0, 0.14, 0.14), N('square', 1250, 820, 0.12, 0.16, 0.12)]);
  S.defineSfx('bok', [N('square', 520, 470, 0, 0.07, 0.11), N('square', 560, 500, 0.12, 0.08, 0.11)]);
  S.defineSfx('flap', [N('noise', 0, 0, 0, 0.06, 0.5, { bp: 1400, q: 1 }), N('noise', 0, 0, 0.09, 0.06, 0.5, { bp: 1400, q: 1 }), N('noise', 0, 0, 0.18, 0.06, 0.44, { bp: 1400, q: 1 })]);
  S.defineSfx('bonk', [N('triangle', 220, 110, 0, 0.16, 0.26), N('square', 440, 230, 0, 0.12, 0.09), N('noise', 0, 0, 0, 0.06, 0.3, { bp: 1100, q: 1 })]);
  S.defineSfx('clink', [N('square', 1700, 1650, 0, 0.12, 0.1), N('square', 2550, 2500, 0, 0.08, 0.06)]);
  S.defineSfx('inhale', [N('noise', 0, 0, 0, 1.5, 0.06, { bp: 700, q: 1, att: 1.2 })]);
  S.defineSfx('exhale', [N('noise', 0, 0, 0, 0.9, 0.12, { bp: 380, q: 1, att: 0.15 }), N('sawtooth', 70, 60, 0, 0.7, 0.05, { bp: 300, q: 1, att: 0.1 })]);
  S.defineSfx('stir', [N('sawtooth', 95, 70, 0, 0.55, 0.16, { bp: 500, q: 1, att: 0.08 })]);
  S.defineSfx('wake', [N('sawtooth', 130, 55, 0, 1.3, 0.24, { bp: 700, q: 1, att: 0.1 }), N('noise', 0, 0, 0, 1.0, 0.16, { bp: 500, q: 1, att: 0.1 })]);
  S.defineSfx('windup', [N('square', 330, 700, 0, 0.45, 0.07)]);
  S.defineSfx('slam', [N('noise', 0, 0, 0, 0.3, 0.75, { bp: 1000, q: 0.6 }), N('triangle', 90, 38, 0, 0.32, 0.3), N('square', 330, 120, 0, 0.22, 0.16)]);
  S.defineSfx('out', [523, 659, 784, 1047].map((f, i) => N('square', f, f, i * 0.09, 0.12, 0.13)));
  S.defineSfx('crow', [N('square', 620, 830, 0, 0.12, 0.05), N('square', 830, 880, 0.14, 0.3, 0.06), N('square', 880, 520, 0.46, 0.28, 0.05)]);      // a cock, far off: dawn is near
  S.defineSfx('caught', [N('square', 392, 196, 0, 0.5, 0.15), N('triangle', 98, 49, 0.1, 0.6, 0.22), N('square', 740, 370, 0.5, 0.35, 0.08)]);

  const seen = { walk: false, jump: false, take: false, stack: false, slide: 0, stir: false, drop: false, dropSaid: 0, out: false, lamp: false, breath: false, empty: 0 };      // what the player has already done (hints stop then)
  let best = -1, current = null, plays = 0;

  class Night extends Phaser.Scene {
    constructor() { super('night'); }

    create() {
      current = this; plays += 1;
      this.H = S.view.height; this.OY = 0;      // the picture is a close-up that follows the thief (pixel.js); a taller phone sees more of the room above and below him
      this.pan = S.fixed || plays > 1 || /[?&]intro=0/.test(location.search) ? 1 : 0; this.panGo = false;      // a first visit opens on the giant's sleeping face; the first tap slides the view down to the thief (0: on his face, 1: on you)
      if (!window.__thHooked) { window.__thHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.sim = new Sim(S.rng(S.fixed ? S.seed * 31 + 7 : (Date.now() % 100000) + plays * 977));
      this.state = 'playing'; this.endT = 0; this.clock = 0; this.shake = 0; this.msg = null; this.rings = []; this.bits = []; this.pops = []; this.creakT = -9; this.lastBreath = ''; this.landed = [];
      this.countK = 0; this.stick = null; this.fingers = {}; this.saidDawn = false; this.jumpQ = false; this.dropQ = false; this.keyT = 0; this.started = S.fixed; this.armed = S.fixed; this.plays = plays;
      this.registerTools();
      if (!S.fixed) {
        while (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
        this.input.on('pointerdown', (ptr) => this.down(ptr));
        this.input.on('pointermove', (ptr) => this.move(ptr));
        this.input.on('pointerup', (ptr) => this.up(ptr)); this.input.on('pointerupoutside', (ptr) => this.up(ptr));
        this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,A,D,UP,W,SPACE,DOWN,S,SHIFT') : null;
        if (this.input.keyboard) {
          this.input.keyboard.on('keydown', () => { if (this.pan < 1) this.panGo = true; });
          ['UP', 'W', 'SPACE'].forEach((c) => this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.jumpQ = true; }));
          ['DOWN', 'S'].forEach((c) => this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.dropQ = true; }));
        }
        if (!window.__thMenu) {
          window.__thMenu = true; window.addEventListener('contextmenu', (ev) => ev.preventDefault());
          // the page loses the player (another app, another window, a call): every finger and key is let go, so the thief never walks on by himself
          const letGo = () => { if (!current) return; current.stick = null; current.fingers = {}; current.jumpQ = false; current.dropQ = false; if (current.input && current.input.keyboard) current.input.keyboard.resetKeys(); };
          window.addEventListener('blur', letGo); document.addEventListener('visibilitychange', letGo);
        }
      }
      S.bindInput(this);
    }

    // ---------- the fingers. One finger is the thumb: it slides sideways to walk (further = faster), flicks up to jump and down to drop through
    // a shelf. Any other finger that goes down is a tap: a jump. A finger that went down and has done nothing since is only resting on the glass
    // (the hand that holds the phone): the next finger down is then the thumb, and if that one goes straight up again it was a tap. When the
    // thumb lifts, a finger that is still down carries on as the thumb.
    fx(ptr) { return { x: ptr.x / RES, y: ptr.y / RES - this.OY }; }
    newStick(id, q, relief) { return { id, ax: q.x, x: q.x, y: q.y, x0: q.x, y0: q.y, lx: q.x, ly: q.y, used: false, relief: !!relief, jArm: true, dArm: true, noJump: 0, noDrop: 0, t: 0 }; }
    down(ptr) {
      const q = this.fx(ptr);
      if (this.state !== 'playing') { if (this.endT > 1.2) this.scene.restart(); return; }
      if (this.pan < 1) this.panGo = true;      // the first tap of a first visit: the view slides to the thief; the finger may stay down and is the thumb once it has arrived
      else if (ptr.y / RES < 30 && q.x > 300) { this.scene.restart(); return; }      // the RETRY corner (top strip, right)
      this.fingers[ptr.id] = q;
      const st = this.stick;
      if (!st) this.stick = this.newStick(ptr.id, q);
      else if (st.id === ptr.id) this.stick = this.newStick(ptr.id, q);      // the same finger again without its lift having been seen: start afresh
      else if (!st.used) this.stick = this.newStick(ptr.id, q, true);      // the finger that was down is resting: this one is the thumb
      else this.jumpQ = true;
      this.started = true;
    }
    move(ptr) {
      const q = this.fx(ptr), st = this.stick;
      if (this.fingers[ptr.id]) this.fingers[ptr.id] = q;
      if (st && ptr.id === st.id) { st.x = q.x; st.y = q.y; if (Math.abs(q.x - st.x0) > 8 || Math.abs(q.y - st.y0) > 8) st.used = true; }
    }
    up(ptr) {
      delete this.fingers[ptr.id];
      const st = this.stick; if (!st || ptr.id !== st.id) return;
      if (st.relief && !st.used && st.t < 0.3) this.jumpQ = true;      // it came down beside a resting finger and went straight up again: a tap
      const other = Object.keys(this.fingers)[0];
      this.stick = other !== undefined ? this.newStick(+other, this.fingers[other]) : null;
    }

    readControls(dt) {
      let move = 0, jump = false, drop = false;
      if (S.fixed) {
        const I = S.input;
        if (typeof I.move === 'number') return { move: I.move, jump: !!I.jump, drop: !!I.drop };      // a test player presses the controls directly
        // the simple test strategies press a thumb and the arrow keys
        if (I.down && !this.bstick) this.bstick = { ax: I.x / RES, ay: I.y / RES };
        if (!I.down) this.bstick = null;
        if (this.bstick) move = clamp((I.x / RES - this.bstick.ax) / 36, -1, 1);
        if (I.left) move = -1; if (I.right) move = 1;
        return { move, jump, drop };
      }
      const st = this.stick;
      if (st) {
        st.t += dt;
        let dx = st.x - st.ax;
        if (Math.abs(dx) > 52) { st.ax = st.x - 52 * Math.sign(dx); dx = 52 * Math.sign(dx); }
        move = Math.abs(dx) < 4 ? 0 : clamp((dx - 4 * Math.sign(dx)) / 36, -1, 1);
        // a flick: the thumb is well above (or below) where it was a moment ago, a point that follows it a fifth of a second behind, and it went
        // more up-and-down than sideways. So a second flick needs no coming back first, a slow drift is no flick, and the slanting arc a thumb
        // draws when it slides fast is a walk. Coming straight back after a flick is not the opposite flick.
        const fy = st.y - st.ly, fxx = st.x - st.lx, steep = Math.abs(fy) > 0.7 * Math.abs(fxx);      // steeper than about 35 degrees: a slide with the hand's slant is up to 30, a flick up-and-across 40 and more
        st.noJump -= dt; st.noDrop -= dt;
        if (fy < -13 && steep && st.jArm && st.noJump <= 0) { jump = true; st.jArm = false; st.noDrop = 0.35; st.used = true; }
        if (fy > -5) st.jArm = true;
        if (fy > 14 && steep && st.dArm && st.noDrop <= 0) { drop = true; st.dArm = false; st.noJump = 0.35; st.used = true; }
        if (fy < 5) st.dArm = true;
        const lag = 1 - Math.exp(-dt / 0.2); st.lx += (st.x - st.lx) * lag; st.ly += (st.y - st.ly) * lag;
      }
      const k = this.keys;
      if (k) {
        const l = k.LEFT.isDown || k.A.isDown, r = k.RIGHT.isDown || k.D.isDown;
        if (l || r) { this.keyT += dt; const v = Math.min(1, 0.35 + this.keyT * 1.3) * (k.SHIFT.isDown ? 0.4 : 1); move = l && !r ? -v : r && !l ? v : 0; }
        else this.keyT = 0;
      }
      if (this.jumpQ) { jump = true; this.jumpQ = false; }
      if (this.dropQ) { drop = true; this.dropQ = false; }
      return { move, jump, drop };
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), sim = this.sim;
      S.input.update(); this.clock += dt;
      if (this.state !== 'playing') {
        this.endT += dt; sim.step(dt); this.tell(dt);
        if (sim.escaped) { const n = sim.st.items.length, k = Math.min(n, Math.max(0, Math.floor((this.endT - 0.5) / 0.22) + 1)); while (this.countK < k) { S.sfx('take', 1 + this.countK * 0.1); this.countK += 1; } }
        if (S.fixed && this.endT > 0.5) return;
        if (!S.fixed && this.endT > 1.2 && this.keys && (this.keys.SPACE.isDown || this.keys.UP.isDown)) this.scene.restart();
        return;
      }
      if (this.pan < 1) {      // the opening slide: nothing is played until the view is on the thief; a finger still down then starts afresh as the thumb
        if (this.panGo) this.pan = Math.min(1, this.pan + dt / 1.5);
        this.jumpQ = false; this.dropQ = false;
        if (this.pan >= 1) { const id = Object.keys(this.fingers)[0]; this.stick = id !== undefined ? this.newStick(+id, this.fingers[id]) : null; }
        this.tell(dt); return;
      }
      const c = this.readControls(dt);
      if (c.move || c.jump) this.armed = true;
      sim.input(c.move, c.jump, c.drop);
      if (this.armed) sim.step(dt);
      this.tell(dt);
      if (sim.over) { this.state = sim.won ? 'won' : 'lost'; this.endT = 0; if (sim.escaped) best = Math.max(best, sim.haul); }
    }

    say(text, secs) { this.msg = { text, t: secs || 2.4, life: secs || 2.4 }; }
    // the lesson a first visit has not had yet: walk, then take (the pillow lies on the way), then jump
    lesson() { return S.fixed || this.state !== 'playing' ? null : !seen.walk ? 'walk' : !seen.take ? 'take' : !seen.jump ? 'jump' : null; }
    // the words on screen: a passing line if there is one, else the lesson's
    line() {
      if (this.pan < 1) return null;
      if (this.msg) return this.msg.text;
      const l = this.lesson();
      return l === 'walk' ? (DESK ? 'ARROW KEYS OR DRAG TO WALK' : 'DRAG LEFT OR RIGHT TO WALK') : l === 'take' ? 'STAND STILL ON IT TO TAKE IT' : l === 'jump' ? (DESK ? 'SPACE OR FLICK UP TO JUMP' : 'FLICK UP TO JUMP') : null;
    }
    desk() { return DESK; }
    best() { return best; }

    // turn what the rules report into sound, marks and a line of words (the picture reads the marks)
    tell(dt) {
      const sim = this.sim, ev = sim.ev, p = sim.p;
      const ring = (x, y, n) => this.rings.push({ x, y, n, t: 0 });
      const pop = (s, x, y, col) => this.pops.push({ s, x, y, t: 0, col: col || 'cream' });
      for (const e of ev) {
        if (e.k === 'jump') { S.sfx('jump'); seen.jump = true; }
        else if (e.k === 'land') { if (e.v > 260) S.sfx('land', clamp(1.2 - sim.mass() * 0.06, 0.7, 1.2)); this.landed.push({ x: e.x, y: e.y, v: e.v, t: 0 }); }
        else if (e.k === 'drop') seen.drop = true;
        else if (e.k === 'take') {
          S.sfx('take', 1 + e.n * 0.08); pop(`+${ITEMS[e.id].val}`, p.x, p.y - K.PH - sim.height() - 8, 'gold');
          if (!seen.take) { seen.take = true; this.say('IT STACKS ON YOUR BACK', 2.6); }
          else if (e.n === 2 && !seen.stack) { seen.stack = true; this.say('TALLER STACKS SWAY MORE', 3); }
          else if (e.n === 3 && !seen.out) { seen.out = true; this.say('GO HOME TO KEEP YOUR LOOT', 3.2); }
        }
        else if (e.k === 'slide') { if (this.clock - this.creakT > 0.35) { this.creakT = this.clock; S.sfx('creak', 0.9 + (this.clock * 7.31 % 1) * 0.2); } if (seen.slide < 2 && sim.st.items.length > 1) { seen.slide += 1; this.say('SLIDING! STEP UNDER IT', 2.6); } }
        else if (e.k === 'fall') { if (e.why === 'lamp' && !seen.lamp) { seen.lamp = true; this.say('TOO TALL FOR THE LAMP', 2.4); } }
        else if (e.k === 'beam') { S.sfx('clink'); this.lampKick = (sim.p.vx >= 0 ? 1 : -1); }
        else if (e.k === 'bonk') { S.sfx('bonk'); this.say('YOU BUMPED HIS FACE!', 2.2); }
        else if (e.k === 'hithim') S.sfx('bonk', 0.8);
        else if (e.k === 'landed') { const id = e.id; S.sfx(id === 'anvil' ? 'clang' : id === 'pillow' ? 'soft' : 'thud'); if (id === 'anvil') this.shake = Math.max(this.shake, 0.18); this.bits.push({ kind: 'dust', x: e.x, y: e.y, t: 0, n: id === 'anvil' ? 7 : 4 }); }
        else if (e.k === 'bounce') S.sfx('boing', 0.8 + e.v / 900);
        else if (e.k === 'smash') { S.sfx('smash'); for (let i = 0; i < 10; i++) { const a = (i * 2.39996) % (Math.PI * 2); this.bits.push({ kind: 'shard', x: e.x + Math.cos(a) * 3, y: e.y - 3, vx: Math.cos(a) * (50 + (i * 37) % 90), vy: -70 - (i * 53) % 110, t: 0, c: i % 3 }); } }
        else if (e.k === 'squawk') S.sfx('squawk');
        else if (e.k === 'tell') S.sfx('bok');
        else if (e.k === 'flap') { S.sfx('flap'); this.flapT = this.clock; }
        else if (e.k === 'noise') { if (e.n >= 1) ring(e.x, e.y, e.n); }
        else if (e.k === 'stir') { S.sfx('stir', e.level === 2 ? 0.85 : 1); if (!seen.stir) { seen.stir = true; this.say(e.level === 2 ? 'HE IS WAKING! BE QUIET' : 'HE STIRS. NOISE WAKES HIM', 2.8); } }
        else if (e.k === 'wake') { S.sfx('wake'); this.shake = 0.6; this.say(sim.wokeBy === 'DAWN' ? 'DAWN! RUN FOR THE HOLE!' : 'AWAKE! RUN FOR THE HOLE!', 3); }
        else if (e.k === 'windup') S.sfx('windup');
        else if (e.k === 'slam') { S.sfx('slam'); this.shake = 0.45; this.bits.push({ kind: 'dust', x: e.x, y: e.y, t: 0, n: 9 }); }
        else if (e.k === 'exit') { S.sfx('out'); }
        else if (e.k === 'caught') { S.sfx('caught'); }
        else if (e.k === 'empty') { if (seen.empty < 3) { seen.empty += 1; this.say('TAKE SOMETHING FIRST', 1.8); } }
      }
      ev.length = 0;
      // his breathing, heard
      const br = sim.breath();
      if (br.k !== this.lastBreath && this.armed) { if (br.k === 'in') S.sfx('inhale'); else if (br.k === 'out') S.sfx('exhale'); this.lastBreath = br.k; }
      if (!seen.breath && br.k === 'out' && sim.windF > 0.25 && sim.st.items.length) { seen.breath = true; this.say('HIS BREATH BLOWS THE STACK', 2.6); }
      // the lessons of a first visit (line() says them): walking is learned by walking
      if (!seen.walk && Math.abs(p.vx) > 20) seen.walk = true;
      if (!seen.drop && seen.dropSaid < 2 && p.on === 'shelfC' && !this.msg && !this.lesson()) { seen.dropSaid += 1; this.say(DESK ? 'DOWN ARROW TO DROP' : 'FLICK DOWN TO DROP', 2.6); }      // twice at most: the clothesline is the other way on
      // dawn is near: said once a night, with a cock far off, while there is still time to go home
      if (!this.saidDawn && !sim.awake && !sim.over && sim.dawn() >= 55) { this.saidDawn = true; S.sfx('crow'); this.say('DAWN IS NEAR. HE WILL WAKE', 3.2); }
      if (this.shake > 0) this.shake -= dt;
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      this.rings = this.rings.filter((r) => (r.t += dt) < 0.8);
      this.pops = this.pops.filter((q) => (q.t += dt) < 1);
      this.landed = this.landed.filter((q) => (q.t += dt) < 0.25);
      this.bits = this.bits.filter((b) => { b.t += dt; if (b.kind === 'shard') { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t < 0.7; } return b.t < 0.5; });
    }

    // ---------- hooks for the test tools ----------
    registerTools() {
      const mk = (name) => {
        let made = null, f = null;
        return () => {
          if (made !== this.sim) { made = this.sim; f = name === 'wild' ? makeWild(this.sim, S.rng(S.seed * 101 + 7)) : makeBot(this.sim, BOTS[name], S.rng(S.seed * 101 + 7)); }
          const r = f(); return { down: false, move: r.move, jump: r.jump, drop: r.drop };
        };
      };
      S.registerApi({
        observe: () => { const s = this.sim, p = s.p; return { t: s.t, x: p.x, y: p.y, on: p.on, carry: s.st.items.map((i) => i.id), lean: s.st.th, meter: s.meter(), awake: s.awake, worth: s.worth() }; },
        status: () => ({ state: this.state, score: this.sim.score(), time: this.sim.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: mk('intended'), person: mk('person'), thumb: mk('thumb'), novice: mk('novice'), greedy: mk('greedy'), banker: mk('banker'), wild: mk('wild') },
      });
      S.api.sim = () => this.sim;
      S.api.scene = () => this;
    }

    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx || !window.THPixel) return;
      window.THPixel.frame(this, ctx);
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Night], backgroundColor: '#140f1a' });
})();
