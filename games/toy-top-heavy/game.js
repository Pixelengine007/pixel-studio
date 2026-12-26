// GREY-BOX TOY: Top Heavy. Plain shapes, no art. One room: a giant asleep at his kitchen table, six things to steal.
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

  // ======================================================================================================
  // The page: plain shapes, sound, hints. It reads the rules and never changes them.
  // ======================================================================================================
  const S = window.Studio, RES = 2;
  const N = (type, f0, f1, at, dur, vol, x) => Object.assign({ type, f0, f1, at, dur, vol }, x || {});
  S.defineSfx('jump', [N('square', 300, 520, 0, 0.08, 0.1)]);
  S.defineSfx('land', [N('triangle', 150, 70, 0, 0.08, 0.22)]);
  S.defineSfx('take', [N('square', 660, 990, 0, 0.07, 0.13), N('square', 990, 1320, 0.06, 0.06, 0.1)]);
  S.defineSfx('creak', [N('sawtooth', 210, 150, 0, 0.16, 0.08, { bp: 900, q: 2 })]);
  S.defineSfx('clang', [N('square', 880, 860, 0, 0.5, 0.18), N('square', 1318, 1300, 0, 0.35, 0.1), N('noise', 0, 0, 0, 0.08, 0.3, { bp: 2500, q: 1 })]);
  S.defineSfx('smash', [N('noise', 0, 0, 0, 0.35, 0.32, { bp: 3200, q: 1 }), N('noise', 0, 0, 0.05, 0.2, 0.2, { bp: 6000, q: 2 }), N('square', 1800, 2400, 0, 0.05, 0.08)]);
  S.defineSfx('thud', [N('triangle', 120, 55, 0, 0.18, 0.32), N('noise', 0, 0, 0, 0.1, 0.18, { bp: 400, q: 1 })]);
  S.defineSfx('boing', [N('triangle', 240, 540, 0, 0.13, 0.2)]);
  S.defineSfx('soft', [N('noise', 0, 0, 0, 0.12, 0.08, { bp: 600, q: 1 })]);
  S.defineSfx('squawk', [N('square', 900, 620, 0, 0.14, 0.14), N('square', 1250, 820, 0.12, 0.16, 0.12)]);
  S.defineSfx('bok', [N('square', 520, 470, 0, 0.07, 0.11), N('square', 560, 500, 0.12, 0.08, 0.11)]);
  S.defineSfx('flap', [N('noise', 0, 0, 0, 0.06, 0.16, { bp: 1400, q: 1 }), N('noise', 0, 0, 0.09, 0.06, 0.16, { bp: 1400, q: 1 }), N('noise', 0, 0, 0.18, 0.06, 0.14, { bp: 1400, q: 1 })]);
  S.defineSfx('bonk', [N('triangle', 220, 110, 0, 0.16, 0.3), N('noise', 0, 0, 0, 0.06, 0.2, { bp: 800, q: 1 })]);
  S.defineSfx('clink', [N('square', 1700, 1650, 0, 0.12, 0.1), N('square', 2550, 2500, 0, 0.08, 0.06)]);
  S.defineSfx('inhale', [N('noise', 0, 0, 0, 1.5, 0.06, { bp: 700, q: 1, att: 1.2 })]);
  S.defineSfx('exhale', [N('noise', 0, 0, 0, 0.9, 0.12, { bp: 380, q: 1, att: 0.15 }), N('sawtooth', 70, 60, 0, 0.7, 0.05, { bp: 300, q: 1, att: 0.1 })]);
  S.defineSfx('stir', [N('sawtooth', 95, 70, 0, 0.55, 0.16, { bp: 500, q: 1, att: 0.08 })]);
  S.defineSfx('wake', [N('sawtooth', 130, 55, 0, 1.3, 0.24, { bp: 700, q: 1, att: 0.1 }), N('noise', 0, 0, 0, 1.0, 0.16, { bp: 500, q: 1, att: 0.1 })]);
  S.defineSfx('windup', [N('square', 180, 360, 0, 0.45, 0.06)]);
  S.defineSfx('slam', [N('noise', 0, 0, 0, 0.3, 0.38, { bp: 300, q: 1 }), N('triangle', 90, 38, 0, 0.32, 0.36)]);
  S.defineSfx('out', [523, 659, 784, 1047].map((f, i) => N('square', f, f, i * 0.09, 0.12, 0.13)));
  S.defineSfx('caught', [N('square', 392, 196, 0, 0.5, 0.16), N('triangle', 98, 49, 0.1, 0.6, 0.24)]);

  const C = {
    wall: '#3b3440', wall2: '#342e39', ceil: '#2a2530', floor: '#4b3a30', floor2: '#3e3028', wood: '#8a5a3a', wood2: '#6e4529', woodTop: '#a8724a',
    skin: '#d9a27c', skin2: '#c18a66', lid: '#9c6a4c', hair: '#4a3022', sleeve: '#3f5b82', sleeve2: '#344d70', shirt: '#7a6a8c',
    night: '#1d2748', dawn0: '#3a3f6e', dawn1: '#e7a27a', moon: '#e9e5cc', lamp: '#e8c25a', light: 'rgba(255,220,140,0.10)', rope: '#d6cbb0',
    thief: '#8a7f98', thief2: '#5c536a', mask: '#16141c', eye: '#ffffff', ink: '#0e0c12', white: '#ffffff', red: '#ff4b3e', gold: '#ffd766', pale: '#c9c3d6', dim: 'rgba(255,255,255,0.5)',
    anvil: '#5d6470', anvil2: '#3e434c', vase: '#4f86d6', vase2: '#2f5ea8', chick: '#f4f1ea', comb: '#e23c3c', beak: '#f2b233', pillow: '#c7b6e6', pillow2: '#a796c9',
    honey: '#e5a12a', honey2: '#b8781a', lid2: '#6b4a2a', ball: '#e2483c', ball2: '#ffffff',
  };
  const params = new URLSearchParams(window.location.search);
  const seen = { walk: false, jump: false, take: false, stack: false, slide: 0, stir: false, drop: false, out: false, lamp: false, breath: false, empty: 0 };      // what the player has already done (hints stop then)
  let best = -1, current = null, plays = 0;

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this; plays += 1;
      this.H = S.view.height; this.OY = Math.floor(clamp(this.H - 640, 0, 120) * 0.5);      // on a tall phone the wall above gets the extra room
      if (!window.__thHooked) { window.__thHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.sim = new Sim(S.rng(S.fixed ? S.seed * 31 + 7 : (Date.now() % 100000) + plays * 977));
      this.state = 'playing'; this.endT = 0; this.clock = 0; this.shake = 0; this.msg = null; this.rings = []; this.bits = []; this.pops = []; this.creakT = -9; this.lastBreath = '';
      this.stick = null; this.jumpQ = false; this.dropQ = false; this.keyT = 0; this.started = S.fixed; this.armed = S.fixed;
      this.registerTools();
      if (!S.fixed) {
        while (this.input.manager.pointersTotal < 3) this.input.addPointer(1);
        this.input.on('pointerdown', (ptr) => this.down(ptr));
        this.input.on('pointermove', (ptr) => this.move(ptr));
        this.input.on('pointerup', (ptr) => this.up(ptr)); this.input.on('pointerupoutside', (ptr) => this.up(ptr));
        this.keys = this.input.keyboard ? this.input.keyboard.addKeys('LEFT,RIGHT,A,D,UP,W,SPACE,DOWN,S,SHIFT') : null;
        if (this.input.keyboard) {
          ['UP', 'W', 'SPACE'].forEach((c) => this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.jumpQ = true; }));
          ['DOWN', 'S'].forEach((c) => this.input.keyboard.on('keydown-' + c, (ev) => { if (!ev.repeat) this.dropQ = true; }));
        }
        if (!window.__thMenu) { window.__thMenu = true; window.addEventListener('contextmenu', (ev) => ev.preventDefault()); }
      }
      S.bindInput(this);
      if (plays === 1 && !S.fixed) this.say('DRAG LEFT OR RIGHT TO WALK', 99);
    }

    // ---------- the thumb: put it down anywhere and slide it sideways to walk (further = faster); flick up to jump,
    // flick down to drop through a shelf. A second finger anywhere also jumps.
    fx(ptr) { return { x: ptr.x / RES, y: ptr.y / RES - this.OY }; }
    down(ptr) {
      const q = this.fx(ptr);
      if (this.state !== 'playing') { if (this.endT > 1.2) this.scene.restart(); return; }
      if (ptr.y / RES < 30 && q.x > 300) { this.scene.restart(); return; }      // the RETRY corner (top strip, right)
      if (!this.stick) this.stick = { id: ptr.id, ax: q.x, ay: q.y, x: q.x, y: q.y, jArm: true, dArm: true, t: 0 };
      else this.jumpQ = true;
      this.started = true;
    }
    move(ptr) { if (this.stick && ptr.id === this.stick.id) { const q = this.fx(ptr); this.stick.x = q.x; this.stick.y = q.y; } }
    up(ptr) { if (this.stick && ptr.id === this.stick.id) this.stick = null; }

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
        let dy = st.y - st.ay;
        if (dy < -22 && st.jArm) { jump = true; st.jArm = false; st.ay = st.y + 22; dy = -22; }
        if (dy > -8) st.jArm = true;
        if (dy > 24 && st.dArm) { drop = true; st.dArm = false; st.ay = st.y - 24; dy = 24; }
        if (dy < 10) st.dArm = true;
        if (Math.abs(dy) < 16) st.ay += (st.y - st.ay) * Math.min(1, dt * 1.5);      // a thumb that drifts slowly does not jump: only a flick does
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
        if (S.fixed && this.endT > 0.5) return;
        if (!S.fixed && this.endT > 1.2 && this.keys && (this.keys.SPACE.isDown || this.keys.UP.isDown)) this.scene.restart();
        return;
      }
      const c = this.readControls(dt);
      if (c.move || c.jump) this.armed = true;
      sim.input(c.move, c.jump, c.drop);
      if (this.armed) sim.step(dt);
      this.tell(dt);
      if (sim.over) { this.state = sim.won ? 'won' : 'lost'; this.endT = 0; if (sim.escaped) best = Math.max(best, sim.haul); }
    }

    say(text, secs) { this.msg = { text, t: secs || 2.4, life: secs || 2.4 }; }

    // turn what the rules report into sound, marks and a line of words
    tell(dt) {
      const sim = this.sim, ev = sim.ev, p = sim.p;
      const ring = (x, y, n) => this.rings.push({ x, y, n, t: 0 });
      const pop = (s, x, y, col) => this.pops.push({ s, x, y, t: 0, col: col || C.white });
      for (const e of ev) {
        if (e.k === 'jump') { S.sfx('jump'); seen.jump = true; }
        else if (e.k === 'land') { if (e.v > 260) S.sfx('land', clamp(1.2 - sim.mass() * 0.06, 0.7, 1.2)); }
        else if (e.k === 'drop') seen.drop = true;
        else if (e.k === 'take') {
          S.sfx('take', 1 + e.n * 0.08); pop(`+${ITEMS[e.id].val}`, p.x, p.y - K.PH - sim.height() - 8, C.gold);
          if (!seen.take) { seen.take = true; this.say('IT STACKS ON YOUR BACK. EASY DOES IT', 3); }
          else if (e.n === 2 && !seen.stack) { seen.stack = true; this.say('THE TALLER THE STACK, THE MORE IT SWAYS', 3); }
          else if (e.n === 3 && !seen.out) { seen.out = true; this.say('GO HOME BY THE HOLE TO KEEP WHAT YOU CARRY', 3.2); }
        }
        else if (e.k === 'slide') { if (this.clock - this.creakT > 0.35) { this.creakT = this.clock; S.sfx('creak', 0.9 + Math.random() * 0.2); } if (seen.slide < 2 && sim.st.items.length > 1) { seen.slide += 1; this.say('IT IS SLIDING! STEP UNDER IT, OR STAND STILL', 2.6); } }
        else if (e.k === 'fall') { if (e.why === 'lamp' && !seen.lamp) { seen.lamp = true; this.say('TOO TALL FOR THE LAMP', 2.4); } }
        else if (e.k === 'beam') S.sfx('clink');
        else if (e.k === 'bonk') { S.sfx('bonk'); this.say('YOU BUMPED HIS FACE!', 2.2); }
        else if (e.k === 'hithim') S.sfx('bonk', 0.8);
        else if (e.k === 'landed') { const id = e.id; S.sfx(id === 'anvil' ? 'clang' : id === 'honey' ? 'thud' : id === 'pillow' ? 'soft' : 'thud', id === 'pillow' ? 1 : 1); if (id === 'anvil') this.shake = Math.max(this.shake, 0.18); }
        else if (e.k === 'bounce') S.sfx('boing', 0.8 + e.v / 900);
        else if (e.k === 'smash') { S.sfx('smash'); for (let i = 0; i < 9; i++) this.bits.push({ x: e.x, y: e.y - 3, vx: (Math.random() - 0.5) * 140, vy: -60 - Math.random() * 120, t: 0, c: i % 2 ? C.vase : C.vase2 }); }
        else if (e.k === 'squawk') S.sfx('squawk');
        else if (e.k === 'tell') S.sfx('bok');
        else if (e.k === 'flap') S.sfx('flap');
        else if (e.k === 'noise') { if (e.n >= 1) ring(e.x, e.y, e.n); }
        else if (e.k === 'stir') { S.sfx('stir', e.level === 2 ? 0.85 : 1); if (!seen.stir) { seen.stir = true; this.say(e.level === 2 ? 'HE IS WAKING UP! LEAVE, OR BE QUIET' : 'HE STIRS. NOISE WAKES HIM', 2.8); } }
        else if (e.k === 'wake') { S.sfx('wake'); this.shake = 0.6; this.say(sim.wokeBy === 'DAWN' ? 'DAWN! HE WAKES UP. RUN FOR THE HOLE!' : 'HE IS AWAKE! RUN FOR THE HOLE!', 3); }
        else if (e.k === 'windup') S.sfx('windup');
        else if (e.k === 'slam') { S.sfx('slam'); this.shake = 0.45; }
        else if (e.k === 'exit') { S.sfx('out'); }
        else if (e.k === 'caught') { S.sfx('caught'); }
        else if (e.k === 'empty') { if (seen.empty < 3) { seen.empty += 1; this.say('TAKE SOMETHING FIRST', 1.8); } }
      }
      ev.length = 0;
      // his breathing, heard
      const br = sim.breath();
      if (br.k !== this.lastBreath && this.armed) { if (br.k === 'in') S.sfx('inhale'); else if (br.k === 'out') S.sfx('exhale'); this.lastBreath = br.k; }
      if (!seen.breath && br.k === 'out' && sim.windF > 0.25 && sim.st.items.length) { seen.breath = true; this.say('HIS BREATH BLOWS ACROSS THE TABLE', 2.6); }
      // first-time lines about the controls
      if (!seen.walk && Math.abs(p.vx) > 20) { seen.walk = true; if (this.msg && this.msg.life >= 99) this.say('FLICK UP TO JUMP', 99); }
      if (seen.walk && !seen.jump && this.msg && this.msg.life >= 99 && this.msg.text !== 'FLICK UP TO JUMP') this.say('FLICK UP TO JUMP', 99);
      if (seen.jump && this.msg && this.msg.text === 'FLICK UP TO JUMP') { if (seen.take) this.msg = null; else this.say('STAND STILL ON A THING TO TAKE IT', 3.2); }
      if (!seen.take && !this.msg && p.takeT > 0.05) this.say('STAND STILL ON A THING TO TAKE IT', 2);
      if (!seen.drop && p.on === 'shelfC' && !this.msg) this.say('FLICK DOWN TO DROP THROUGH A SHELF', 2.6);
      if (this.shake > 0) this.shake -= dt;
      if (this.msg && this.msg.life < 99 && (this.msg.t -= dt) <= 0) this.msg = null;
      this.rings = this.rings.filter((r) => (r.t += dt) < 0.8);
      this.pops = this.pops.filter((q) => (q.t += dt) < 1);
      this.bits = this.bits.filter((b) => { b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; return b.t < 0.7; });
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
        policies: { intended: mk('intended'), person: mk('person'), novice: mk('novice'), greedy: mk('greedy'), banker: mk('banker'), wild: mk('wild') },
      });
      S.api.sim = () => this.sim;
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const sim = this.sim, p = sim.p, H = this.H, OY = this.OY, t = this.clock, R = ROOM;
      const txt = (s, x, y, font, col, align) => { ctx.font = font; ctx.fillStyle = col; ctx.textAlign = align || 'center'; ctx.fillText(s, x, y); };
      const rect = (x, y, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(x, y, w, h); };
      const disc = (x, y, r, col) => { if (col) ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
      const ell = (x, y, rx, ry, col) => { if (col) ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); };
      const line = (x0, y0, x1, y1, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w || 1; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
      const meter = sim.meter(), dawnU = Math.min(1, sim.t / K.NIGHT), over = this.state !== 'playing', e = this.endT;
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.textBaseline = 'alphabetic'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      rect(0, 0, 360, H, C.ceil);
      ctx.translate(this.shake > 0 ? Math.sin(t * 90) * this.shake * 6 : 0, OY);

      // the room: wall, ceiling beam, floor, the window with the night turning to dawn
      rect(0, R.ceil - OY - 2, 360, R.floor - R.ceil + OY + 2, C.wall);
      for (let x = 0; x < 360; x += 40) rect(x, R.ceil, 20, R.floor - R.ceil, C.wall2);
      rect(0, R.ceil - 6, 360, 8, C.ceil);
      rect(0, R.floor, 360, H - R.floor, C.floor); rect(0, R.floor, 360, 3, C.floor2);
      const mix = (a, b, u) => { const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16)); return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * u)).join(',')})`; };
      const sky = dawnU < 0.6 ? mix(C.night, C.dawn0, dawnU / 0.6) : mix(C.dawn0, C.dawn1, (dawnU - 0.6) / 0.4);
      rect(12, 120, 74, 160, C.wood2); rect(16, 124, 66, 152, sky);
      if (dawnU < 0.8) disc(60 - dawnU * 26, 160 + dawnU * 80, 10, C.moon);
      rect(48, 124, 3, 152, C.wood2); rect(16, 198, 66, 3, C.wood2);
      // the hole in the wall: the way home
      ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(0, R.floor); ctx.lineTo(0, R.floor - 40); ctx.quadraticCurveTo(24, R.floor - 42, 26, R.floor); ctx.closePath(); ctx.fill();
      txt('HOME', 14, R.floor - 48, 'bold 9px monospace', sim.st.items.length ? C.gold : C.dim);
      if (sim.st.items.length && p.on === 'floor' && p.x < 70 && !over) { ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(38, R.floor - 24); ctx.lineTo(31, R.floor - 19); ctx.lineTo(38, R.floor - 14); ctx.stroke(); }

      // shelves, the high shelf, the stool, the chair, the table
      const shelf = (l) => { rect(l.x0, l.y, l.x1 - l.x0, 6, C.woodTop); rect(l.x0, l.y + 6, l.x1 - l.x0, 3, C.wood2); };
      shelf(LEDGE.shelfA); shelf(LEDGE.shelfB); shelf(LEDGE.shelfC); shelf(LEDGE.high);
      ctx.fillStyle = C.wood2; [[LEDGE.shelfA.x1 - 16, LEDGE.shelfA.y], [LEDGE.shelfB.x1 - 16, LEDGE.shelfB.y], [LEDGE.shelfC.x1 - 16, LEDGE.shelfC.y], [LEDGE.high.x0 + 10, LEDGE.high.y]].forEach(([x, y]) => { ctx.beginPath(); ctx.moveTo(x, y + 9); ctx.lineTo(x + 9, y + 9); ctx.lineTo(x, y + 24); ctx.closePath(); ctx.fill(); });
      const ch = LEDGE.chair, tb = LEDGE.table;
      rect(ch.x0, ch.y, ch.x1 - ch.x0, 9, C.wood); rect(ch.x0 + 3, ch.y + 9, 7, R.floor - ch.y - 9, C.wood2); rect(ch.x1 - 11, ch.y + 9, 7, R.floor - ch.y - 9, C.wood2); rect(ch.x0, ch.y - 84, 8, 84, C.wood2); rect(ch.x0, ch.y - 84, 30, 7, C.wood2);
      rect(tb.x0, tb.y, 360 - tb.x0, 11, C.woodTop); rect(tb.x0, tb.y + 11, 360 - tb.x0, 4, C.wood2); rect(tb.x0 + 10, tb.y + 15, 10, R.floor - tb.y - 15, C.wood2);

      // the giant, asleep at the table with his head on his arm
      const H0 = R.head, br = sim.breath(), swell = br.k === 'in' ? br.u * 2.2 : br.k === 'out' ? (1 - br.u) * 2.2 : 0, aw = sim.awake ? Math.min(1, sim.wt / 1.0) : 0, lift = sim.awake ? Math.min(1, Math.max(0, sim.wt - 0.6) / 0.8) * 26 : 0;
      ctx.fillStyle = C.shirt; ctx.beginPath(); ctx.moveTo(318, R.floor); ctx.lineTo(318, 500); ctx.quadraticCurveTo(326, 370 - lift, 372, 330 - lift); ctx.lineTo(372, R.floor); ctx.closePath(); ctx.fill();      // his back
      rect(R.boots.x0 + 4, R.boots.y0, 64, R.floor - R.boots.y0, C.hair); rect(R.boots.x0, R.floor - 14, 76, 14, C.ink);      // his boots under the table
      rect(312, 506, 60, 60, C.sleeve2);
      ctx.save(); ctx.translate(0, -lift);
      ell(H0.cx + 4, H0.cy + 2, H0.rx + 2 + swell, H0.ry + 2 + swell, C.skin2);
      ell(H0.cx, H0.cy, H0.rx + swell, H0.ry + swell, C.skin);
      ctx.fillStyle = C.hair; ctx.beginPath(); ctx.ellipse(H0.cx + 14, H0.cy - 22, H0.rx - 6, H0.ry - 16, -0.25, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
      ctx.fillStyle = C.skin2; ctx.beginPath(); ctx.moveTo(R.nose.x + 14, R.nose.y - 16); ctx.lineTo(R.nose.x - 2, R.nose.y + 4); ctx.lineTo(R.nose.x + 14, R.nose.y + 8); ctx.closePath(); ctx.fill();
      ell(R.ear.x, R.ear.y, 10, 14, C.skin2); ell(R.ear.x, R.ear.y, 5, 8, C.lid);
      const ex = H0.cx - 50, ey = H0.cy - 10;
      if (aw > 0) { ell(ex, ey, 11, 9 * aw, C.white); disc(ex - 3, ey, 4.5 * aw, C.ink); }
      else {
        const twitch = meter > 80 ? Math.sin(t * 23) * 1.5 : meter > 60 ? Math.sin(t * 9) * 0.8 : 0;
        ctx.strokeStyle = C.lid; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ex - 11, ey + twitch * 0.3); ctx.quadraticCurveTo(ex, ey + 6 + twitch, ex + 11, ey); ctx.stroke();
        if (meter > 88 && Math.sin(t * 5) > 0.6) { ell(ex, ey + 2, 7, 2, C.white); disc(ex - 2, ey + 2, 1.6, C.ink); }      // an eye opening a slit
      }
      ctx.strokeStyle = C.lid; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(H0.cx - 66, H0.cy + 40); ctx.quadraticCurveTo(H0.cx - 58, H0.cy + (br.k === 'out' ? 45 : 43), H0.cx - 48, H0.cy + 39); ctx.stroke();      // mouth
      ctx.restore();
      rect(R.arm.x0, R.arm.y0, R.arm.x1 - R.arm.x0, R.arm.y1 - R.arm.y0, C.sleeve); ell(R.arm.x0 + 4, R.arm.y0 + 8, 8, 8, C.sleeve);
      ell(R.arm.x0 + 2, R.arm.y0 + 10, 9, 6, C.skin);      // his hand under his chin
      // Zzz while deep asleep, his breath while he breathes out
      if (!sim.awake) {
        const zN = meter < 40 ? 3 : meter < 70 ? 2 : meter < 88 ? 1 : 0;
        for (let i = 0; i < zN; i++) { const u = ((t * 0.4 + i / 3) % 1); txt('Z', H0.cx + 20 + u * 16 + i * 4, H0.cy - H0.ry - 6 - u * 16, `bold ${9 + u * 7}px monospace`, `rgba(255,255,255,${0.6 * (1 - u)})`); }
        if (br.k === 'out') {
          ctx.strokeStyle = `rgba(230,240,255,${0.55 * br.w})`; ctx.lineWidth = 1.5;
          for (let i = 0; i < 7; i++) { const u = ((t * 1.8 + i * 0.37) % 1), x = R.nose.x - 6 - u * (K.WREACH - 20), y = R.nose.y + 4 + Math.sin(i * 2.1) * 26 * u + u * 30; line(x, y, x - 14 + u * 4, y, ctx.strokeStyle, 1.5); }
        } else if (br.k === 'in' && br.u > 0.2) {
          ctx.fillStyle = 'rgba(230,240,255,0.35)';
          for (let i = 0; i < 4; i++) { const u = 1 - ((t * 1.2 + i * 0.25) % 1); disc(R.nose.x - 4 - u * 70, R.nose.y + 6 + Math.sin(i * 1.7) * 18 * u + u * 20, 1.2, null); }
        }
      }

      // the lamp over the table and its light
      const L = R.lamp;
      line(L.cx, R.ceil, L.cx, L.y0, C.ink, 1.5);
      ctx.fillStyle = C.light; ctx.beginPath(); ctx.moveTo(L.x0 + 4, L.y1); ctx.lineTo(L.x1 - 4, L.y1); ctx.lineTo(L.x1 + 30, tb.y); ctx.lineTo(L.x0 - 30, tb.y); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a6a3a'; ctx.beginPath(); ctx.moveTo(L.x0 + 10, L.y0); ctx.lineTo(L.x1 - 10, L.y0); ctx.lineTo(L.x1, L.y1); ctx.lineTo(L.x0, L.y1); ctx.closePath(); ctx.fill();
      rect(L.cx - 5, L.y1 - 1, 10, 4, C.lamp);
      // its clearance, shown while you walk the table with a tall stack
      if (p.on === 'table' && !over && sim.height() > 30) { const clear = tb.y - L.y1, tall = K.PH + sim.height(); ctx.setLineDash([3, 3]); line(L.x0 - 18, L.y1, L.x1 + 18, L.y1, tall >= clear ? C.red : 'rgba(255,255,255,0.35)', 1); ctx.setLineDash([]); }

      // the clothesline
      const rp = R.rope;
      ctx.strokeStyle = C.rope; ctx.lineWidth = 1.5; ctx.beginPath();
      for (let i = 0; i <= 24; i++) { const x = rp.x0 + (rp.x1 - rp.x0) * i / 24, y = sim.top('rope', x); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      [[0.28, '#8fb3d9'], [0.62, '#d98f8f']].forEach(([u, col]) => { const x = rp.x0 + (rp.x1 - rp.x0) * u, y = sim.top('rope', x); rect(x - 4, y, 8, 12, col); rect(x - 1, y - 2, 2, 4, C.wood2); });      // two socks pegged on it
      disc(rp.x0, rp.y0, 2, C.ink); disc(rp.x1, rp.y1, 2, C.ink);

      // things lying about (with what they are worth), and the shards of a vase
      for (const Lo of sim.loose) {
        if (Lo.broken || sim.inStack(Lo.id)) continue;
        ctx.save(); ctx.translate(Lo.x, Lo.y - ITEMS[Lo.id].h / 2); ctx.rotate(Lo.rest ? 0 : Lo.rot || 0);
        this.item(ctx, Lo.id, Lo.id === 'chicken' ? (Lo.rest ? Lo.wdir : sgn(Lo.vx)) : 1, false, false);
        ctx.restore();
        if (Lo.rest && !over) txt(String(ITEMS[Lo.id].val), Lo.x, Lo.y - ITEMS[Lo.id].h - 5, 'bold 8px monospace', 'rgba(255,215,102,0.85)');
      }
      for (const L2 of sim.loose) if (L2.broken) { ctx.fillStyle = C.vase2; for (let i = 0; i < 4; i++) rect(L2.x - 8 + i * 5, L2.y - 2 - (i % 2), 3, 2, i % 2 ? C.vase : C.vase2); }
      this.bits.forEach((b) => rect(b.x, b.y, 3, 2, b.c));

      // the thief and the stack on his back
      if (!(sim.caught && e > 0.15)) {
        const walk = p.on && Math.abs(p.vx) > 5, ph = p.phase * TAU / 1.6, lx = walk ? Math.sin(ph) * 4 : 0, top = p.y - K.PH;
        line(p.x - 3, p.y - 8, p.x - 3 + lx, p.y, C.thief2, 4); line(p.x + 3, p.y - 8, p.x + 3 - lx, p.y, C.thief2, 4);
        const bob = walk ? Math.abs(Math.sin(ph)) * 1.2 : 0;
        line(p.x - 6, top + 11 - bob, p.x - 9, top + 1, C.thief2, 3.5); line(p.x + 6, top + 11 - bob, p.x + 9, top + 1, C.thief2, 3.5);      // arms up, holding the stack
        ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 8.5, top + 1.5 - bob, 17, 19, 6) : ctx.rect(p.x - 8.5, top + 1.5 - bob, 17, 19); ctx.fill();
        ctx.fillStyle = C.thief; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(p.x - 7.5, top + 2.5 - bob, 15, 17, 5) : ctx.rect(p.x - 7.5, top + 2.5 - bob, 15, 17); ctx.fill();
        rect(p.x - 7.5, top + 6 - bob, 15, 5, C.mask); rect(p.x - 4 + p.face * 2, top + 7 - bob, 3, 3, C.eye); rect(p.x + 1 + p.face * 2, top + 7 - bob, 3, 3, C.eye);
        rect(p.x - 7.5, top + 15 - bob, 15, 2, C.thief2);      // a belt
        const g = sim.geom(), st = sim.st;
        for (const q of g) {
          ctx.save(); ctx.translate(q.cx, q.cy - bob); ctx.rotate(st.th);
          this.item(ctx, q.id, q.id === 'chicken' ? sim.chick.face : 1, q.id === 'chicken' && sim.chick.tell, !!st.slideOn[q.j]);
          ctx.restore();
        }
        // taking a thing: a ring fills while you stand on it; leaving by the hole: the same
        if (p.takeId && p.takeT > 0) { const Lo = sim.loose.find((o) => o.id === p.takeId); ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(Lo.x, Lo.y - ITEMS[Lo.id].h / 2, ITEMS[Lo.id].w / 2 + 5, -Math.PI / 2, -Math.PI / 2 + TAU * p.takeT / K.TAKE); ctx.stroke(); }
        if (p.leaveT > 0) { ctx.strokeStyle = C.gold; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(10, R.floor - 14, 12, -Math.PI / 2, -Math.PI / 2 + TAU * p.leaveT / R.leave); ctx.stroke(); }
      }

      // before the first move: who you are
      if (!this.armed && !over && Math.sin(t * 6) > -0.5) { txt('YOU', p.x, p.y - K.PH - 14, 'bold 10px monospace', C.gold); ctx.fillStyle = C.gold; ctx.beginPath(); ctx.moveTo(p.x - 4, p.y - K.PH - 10); ctx.lineTo(p.x + 4, p.y - K.PH - 10); ctx.lineTo(p.x, p.y - K.PH - 5); ctx.closePath(); ctx.fill(); }
      // noise: a ring for every sound, the bigger and redder the more it adds to his waking
      this.rings.forEach((r) => { const u = r.t / 0.8; ctx.strokeStyle = r.n > 30 ? `rgba(255,75,62,${1 - u})` : r.n > 12 ? `rgba(255,170,80,${1 - u})` : `rgba(255,255,255,${0.7 * (1 - u)})`; ctx.lineWidth = r.n > 30 ? 3 : 2; ctx.beginPath(); ctx.arc(r.x, r.y, 6 + u * (16 + r.n * 1.2), 0, TAU); ctx.stroke(); });
      this.pops.forEach((q) => txt(q.s, q.x, q.y - q.t * 20, 'bold 11px monospace', q.col));

      // awake: his hand
      const hd = sim.hand;
      if (hd) {
        if (hd.st === 'wind') { const u = Math.min(1, hd.t / K.WIND_UP); ctx.fillStyle = `rgba(0,0,0,${0.25 + 0.35 * u})`; ctx.beginPath(); ctx.ellipse(hd.sx, hd.sy, K.REACH, 5, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(hd.sx, hd.sy, K.REACH, 5, 0, 0, TAU); ctx.stroke(); }
        const hy = hd.st === 'wind' ? hd.y - 18 * Math.min(1, hd.t / K.WIND_UP) : hd.y;
        line(hd.x + 30, hy - 10, 380, hy - 140, C.sleeve, 26);
        ell(hd.x, hy, 26, 16, C.skin2); ell(hd.x - 2, hy - 2, 24, 14, C.skin);
        for (let i = 0; i < 4; i++) rect(hd.x - 22 + i * 11, hy + 8, 8, 10, C.skin);
      }

      ctx.restore();
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      // the top strip: what is on your back, how near he is to waking, retry
      rect(0, 0, 360, 30, 'rgba(14,12,18,0.85)');
      txt(`ON YOUR BACK ${sim.worth()}`, 8, best >= 0 ? 15 : 19, 'bold 11px monospace', sim.st.items.length ? C.gold : C.pale, 'left');
      if (best >= 0) txt(`BEST ${best}`, 8, 26, 'bold 8px monospace', C.dim, 'left');
      const mx = 132, mw = 120, my = 9;
      rect(mx, my, mw, 10, '#1a1820'); rect(mx, my, mw * Math.min(1, sim.dawn() / 100), 10, '#6d6a8a');
      if (!sim.awake) rect(mx + mw * Math.min(1, sim.dawn() / 100), my, mw * Math.min(1 - sim.dawn() / 100, sim.z / 100), 10, meter > 80 ? C.red : '#e08a3a'); else rect(mx, my, mw, 10, C.red);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(mx, my, mw, 10);
      txt('Z', mx - 8, my + 9, 'bold 10px monospace', C.pale); ell(mx + mw + 9, my + 5, 5, sim.awake ? 4 : 1.5, C.white); if (sim.awake) disc(mx + mw + 8, my + 5, 2, C.ink);
      txt(sim.awake ? 'AWAKE' : meter > 80 ? 'WAKING' : 'ASLEEP', mx + mw / 2, my + 19, 'bold 7px monospace', sim.awake || meter > 80 ? C.red : C.dim);
      if (!S.fixed) { ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.strokeRect(306, 5, 48, 18); txt('RETRY', 330, 18, 'bold 10px monospace', C.white); }
      // a line of words (on the floor strip)
      if (this.msg && !over) {
        const u = this.msg.life >= 99 ? 1 : Math.min(1, this.msg.t / 0.3, (this.msg.life - this.msg.t) / 0.2 + 0.2);
        ctx.globalAlpha = u; rect(0, R.floor + OY + 6, 360, 26, 'rgba(10,8,14,0.7)'); txt(this.msg.text, 180, R.floor + OY + 23, 'bold 11px monospace', C.white); ctx.globalAlpha = 1;
      }
      // the thumb: where it was put down, and how far it slid
      const sk = this.stick;
      if (sk && !over) { ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sk.ax, sk.ay + OY, 30, 0, TAU); ctx.stroke(); disc(sk.x, sk.y + OY, 9, 'rgba(255,255,255,0.25)'); }
      // the end card
      if (over) {
        const u = Math.min(1, e / 0.5), py = 230 + OY;
        ctx.globalAlpha = u; rect(24, py, 312, 150, 'rgba(10,8,14,0.92)'); ctx.strokeStyle = sim.escaped ? C.gold : C.red; ctx.lineWidth = 2; ctx.strokeRect(24, py, 312, 150);
        if (sim.escaped) {
          txt('HOME!', 180, py + 30, 'bold 22px monospace', C.gold);
          txt(`YOU CARRIED OUT ${sim.haul}`, 180, py + 54, 'bold 13px monospace', C.white);
          const ids = sim.st.items.map((it) => it.id), w = ids.reduce((a, id) => a + ITEMS[id].w + 6, -6);
          let x = 180 - w / 2; ids.forEach((id) => { ctx.save(); ctx.translate(x + ITEMS[id].w / 2, py + 82); this.item(ctx, id, 1, false, false); ctx.restore(); x += ITEMS[id].w + 6; });
          txt(sim.haul >= 100 ? 'ALL SIX. A PERFECT NIGHT' : best === sim.haul && plays > 1 ? 'YOUR BEST YET' : `BEST ${best}  OF 100`, 180, py + 112, 'bold 10px monospace', C.pale);
        } else {
          txt('CAUGHT!', 180, py + 32, 'bold 22px monospace', C.red);
          txt(sim.wokeBy === 'DAWN' ? 'DAWN WOKE HIM' : `${sim.wokeBy} WOKE HIM`, 180, py + 58, 'bold 12px monospace', C.white);
          txt(sim.wokeBy === 'DAWN' ? 'GO HOME BEFORE THE SKY TURNS PINK' : 'WHAT FALLS MAKES NOISE. NEAR HIS EAR, MORE', 180, py + 82, 'bold 9px monospace', C.pale);
          txt(`${sim.took} TAKEN  ${sim.fell} DROPPED  ${sim.smashed ? 'VASE SMASHED' : ''}`, 180, py + 104, 'bold 9px monospace', C.dim);
        }
        if (e > 1.2) txt('TAP TO TRY AGAIN', 180, py + 136, 'bold 11px monospace', Math.sin(t * 5) > -0.4 ? C.white : C.pale);
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }

    // one of the six things, centred on (0, 0); hot: it is sliding (red edge)
    item(ctx, id, face, tell, hot) {
      const I = ITEMS[id], w = I.w, h = I.h, x = -w / 2, y = -h / 2;
      const R2 = (a, b, c, d, col) => { ctx.fillStyle = col; ctx.fillRect(a, b, c, d); };
      if (id === 'anvil') { R2(x + 6, y + 9, w - 12, 4, C.anvil2); R2(x + 4, y, w - 4, 6, C.anvil); R2(x, y + 1, 6, 3, C.anvil); R2(x + 8, y + 6, w - 14, 4, C.anvil); }
      else if (id === 'vase') { ctx.fillStyle = C.vase; ctx.beginPath(); ctx.ellipse(0, 4, w / 2, h / 2 - 4, 0, 0, TAU); ctx.fill(); R2(-2.5, y + 1, 5, 8, C.vase); R2(-4, y, 8, 2, C.vase2); R2(-w / 2 + 2, 4, w - 4, 2, C.vase2); }
      else if (id === 'chicken') {
        const s = tell ? 1.18 : 1;
        ctx.save(); ctx.scale(s, s);
        ctx.fillStyle = C.chick; ctx.beginPath(); ctx.ellipse(0, 1, w / 2, h / 2 - 1, 0, 0, TAU); ctx.fill();
        if (tell) { ctx.fillStyle = '#dcd6ca'; ctx.beginPath(); ctx.ellipse(-face * 3, -1, 8, 3, -face * 0.5, 0, TAU); ctx.fill(); }
        R2(face * 3 - 2, y - 2, 4, 3, C.comb); ctx.fillStyle = C.beak; ctx.beginPath(); ctx.moveTo(face * (w / 2 - 1), -2); ctx.lineTo(face * (w / 2 + 4), 0); ctx.lineTo(face * (w / 2 - 1), 1); ctx.closePath(); ctx.fill();
        R2(face * 4 - 1, -3, 2, 2, C.ink);
        ctx.restore();
      }
      else if (id === 'pillow') { ctx.fillStyle = C.pillow; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 4) : ctx.rect(x, y, w, h); ctx.fill(); R2(x + 3, -0.5, w - 6, 1, C.pillow2); }
      else if (id === 'honey') { R2(x + 1, y + 3, w - 2, h - 3, C.honey); R2(x, y, w, 4, C.lid2); R2(x + 3, y + 7, w - 6, 4, '#f6d48a'); }
      else if (id === 'ball') { ctx.fillStyle = C.ball; ctx.beginPath(); ctx.arc(0, 0, w / 2, 0, TAU); ctx.fill(); ctx.strokeStyle = C.ball2; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, w / 2 - 1, -0.6, 0.9); ctx.stroke(); }
      if (hot) { ctx.strokeStyle = C.red; ctx.lineWidth = 1.5; ctx.strokeRect(x - 1.5, y - 1.5, w + 3, h + 3); }
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: C.ceil });
})();
