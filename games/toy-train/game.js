// GREY-BOX TOY: the night train. Plain shapes, no art. One carriage, seen from above; the train runs up the screen.
// What is being tested (the doing, not the look):
//   1. You can see the next tunnel coming on the track strip. The light is for searching, the dark is for surviving.
//   2. In the dark some passengers get up and walk to where they last saw you. Be seen in one place, slip away to another.
//   3. Running is heard (they turn towards the noise). Walking slowly is silent. A light push on the stick is slow, a full push runs.
//   4. When the light comes back they are sitting in other seats. You learn who they are by noticing who moved.
//   5. In the first tunnel one of them gets up, in the second two, and so on. You cannot squeeze past one in the aisle: step into a seat bay and let it go by.
// The mission: find the key in the luggage and unlock the door at the front.
// While one of them has hold of you your nerve drains fast and you move at half speed: tear yourself loose at once. Standing still in its grip is the end.
// Version 2 (after a double check): the carriage is the same length on every screen; every run seats the passengers differently; the toy waits for a tap before it starts;
// passengers carry a letter so you can see who moved; the WC and both ends of the aisle are searched like any other place.
(function () {
  'use strict';
  const S = window.Studio, RES = 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const RUN = 115, TIP = 56, WSPD = 60, DRAIN = 45, CASES = 7, KEY_AT = 5, SEARCH = 2.5, UNLOCK = 2.5, HEAR = 220, GRAB = 20, PASSENGERS = 11, WRONG = 4;
  const SCHED = [[12, 7], [10, 8], [10, 9], [10, 10]], AFTER = [9, 10];      // seconds of light, then seconds of tunnel
  const CX0 = 64, CX1 = 296, AX0 = 164, AX1 = 196, YT = 112, ROW0 = 158, PITCH = 50, NBAY = 8;      // the carriage starts below the top strip and the hint lines
  const SEATX = [[92, 136], [268, 224]];                                       // [side][window, aisle]

  S.defineSfx('clack', [{ type: 'noise', at: 0, dur: 0.025, vol: 0.05 }, { type: 'noise', at: 0.11, dur: 0.025, vol: 0.04 }]);
  S.defineSfx('whoosh', [{ type: 'noise', at: 0, dur: 0.7, vol: 0.16 }, { type: 'sine', f0: 120, f1: 50, at: 0, dur: 0.8, vol: 0.2 }]);
  S.defineSfx('buzz', [{ type: 'square', f0: 100, f1: 100, at: 0, dur: 0.07, vol: 0.05 }, { type: 'square', f0: 100, f1: 100, at: 0.12, dur: 0.16, vol: 0.05 }]);
  S.defineSfx('step', [{ type: 'sine', f0: 86, f1: 60, at: 0, dur: 0.07, vol: 0.12 }]);
  S.defineSfx('pound', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.16 }, { type: 'sine', f0: 110, f1: 60, at: 0, dur: 0.12, vol: 0.24 }]);
  S.defineSfx('grab', [{ type: 'sawtooth', f0: 420, f1: 70, at: 0, dur: 0.35, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.12 }]);
  S.defineSfx('rustle', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.04 }]);
  S.defineSfx('nothing', [{ type: 'sine', f0: 300, f1: 220, at: 0, dur: 0.12, vol: 0.07 }]);
  S.defineSfx('key', [880, 1175, 1568].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.08, dur: 0.16, vol: 0.12 })));
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  let current = null, started = false, runs = 0;      // the first run waits for a tap; later runs start at once, each with new seating

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      const n = this.n = NBAY; this.YB = ROW0 + n * PITCH + 36;      // the same carriage on every screen: a taller phone only gets more room below it for the thumb
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }      // the test tools pass a seed; a person gets different seating every run
      if (!window.__ttHooked) { window.__ttHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.p = { x: 180, y: this.YB - 16, wx: 0, wy: 0, held: 0, still: 0, run: false };
      // seats: every bay has a window seat and an aisle seat, except the cubicle (last bay on the left)
      this.seats = [];
      for (let i = 0; i < n; i++) for (let side = 0; side < 2; side++) { if (i === n - 1 && side === 0) continue; for (let k = 0; k < 2; k++) this.seats.push({ i, side, win: k === 0, x: SEATX[side][k], y: ROW0 + i * PITCH + 25, who: null }); }
      const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
      const names = shuffle('ABCDEFGHIJKLMNOPRSTUVWXZ'.split(''));       // a letter each, so that you can tell who has moved
      this.pass = shuffle(this.seats.slice()).slice(0, PASSENGERS).map((s, k) => { const q = { id: k, name: names[k], seat: s, x: s.x, y: s.y, wrong: k < WRONG, state: 'sit', tx: 0, ty: 0, cx: 0, cy: 0, lane: k % 2 ? 177 : 183, wait: 0, searchT: 0, stepT: 0, stun: 0, holding: false, moved: false }; s.who = q; return q; });
      const bays = []; for (let i = 0; i < n; i++) for (let side = 0; side < 2; side++) if (!(i === n - 1 && side === 0)) bays.push({ i, side });
      this.cases = shuffle(bays).slice(0, CASES).map((b) => ({ i: b.i, side: b.side, x: b.side ? CX1 - 12 : CX0 + 12, y: ROW0 + b.i * PITCH + 25, open: false, prog: 0 }));
      this.cub = { i: n - 1, y0: ROW0 + (n - 1) * PITCH, hp: 100, bolted: false, broken: false };
      this.movedN = 0; this.searched = 0; this.hasKey = false; this.nerve = 100; this.grabs = 0; this.unlock = 0; this.tunnels = 0;
      this.dark = false; this.pi = 0; this.left = SCHED[0][0]; this.darkT = 0; this.lightT = 9; this.seen = null;
      this.log = [];              // every grab, for the test tools
      this.rings = []; this.msg = null; this.shake = 0; this.stick = null; this.clackT = 0; this.noiseT = 0;
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.registerTools();
      S.bindInput(this);
      // keyboard: arrows or WASD run, hold Shift to walk slowly (the page needs one click first so it listens to the keys)
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,ENTER,SHIFT') : null;
    }

    dur(i, dark) { return (i < SCHED.length ? SCHED[i] : AFTER)[dark ? 1 : 0]; }
    seatAt(i, side, win) { return this.seats.find((s) => s.i === i && s.side === side && s.win === win); }
    inAisle(x) { return x >= AX0 && x <= AX1; }
    bayOf(y) { const i = Math.floor((y - ROW0) / PITCH); return i >= 0 && i < this.n ? i : -1; }
    inCub(x, y) { return x < AX0 && this.bayOf(y) === this.cub.i; }
    say(str, col) { this.msg = { str, col: col || '#ffffff', t: 2.2 }; }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), P = this.p;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      this.rings.forEach((r) => { r.a += dt; }); this.rings = this.rings.filter((r) => r.a < 0.6);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state === 'ready') { if (S.input.pressed || (this.keys && this.keys.ENTER.isDown)) { this.state = 'playing'; started = true; } return; }      // nothing runs until you tap
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > 1.2 && (S.input.pressed || (this.keys && this.keys.ENTER.isDown))) this.scene.restart(); return; }
      if ((this.clackT -= dt) <= 0) { this.clackT = 0.62; S.sfx('clack', this.dark ? 0.8 : 1); }
      // the track: light, then tunnel, then light
      this.left -= dt;
      if (this.left <= 0) { if (!this.dark) { this.dark = true; this.left = this.dur(this.pi, true); this.enterDark(); } else { this.dark = false; this.pi += 1; this.left = this.dur(this.pi, false); this.enterLight(); } }
      if (this.dark) this.darkT += dt; else { this.lightT += dt; this.nerve = Math.min(100, this.nerve + 3.5 * dt); }      // in the light you get your nerve back, slowly
      // floating stick: a light push walks slowly and silently, a full push runs
      let wx = 0, wy = 0;
      const K = this.keys, touching = S.fixed ? S.input.down : this.input.activePointer.isDown;
      if (touching && !this.stick) this.stick = { x: S.input.x / RES, y: S.input.y / RES };
      if (!touching) this.stick = null;
      this.knob = null;
      if (this.stick) { const dx = S.input.x / RES - this.stick.x, dy = S.input.y / RES - this.stick.y, d = Math.hypot(dx, dy); if (d > 4) { const k = Math.min(1, d / 40) / d; wx = dx * k; wy = dy * k; } this.knob = { x: this.stick.x + wx * 40, y: this.stick.y + wy * 40 }; }
      if (K) { const kx = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0), ky = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0); if (kx || ky) { const n = Math.hypot(kx, ky), m = K.SHIFT.isDown ? 0.4 : 1; wx = kx / n * m; wy = ky / n * m; } }
      const mag = Math.hypot(wx, wy); P.run = mag > 0.6; P.wx = wx; P.wy = wy;
      if (P.held > 0) P.held -= dt;
      if (mag > 0.05) { const sp = (P.run ? RUN : TIP) * (P.held > 0 ? 0.45 : 1); this.movePlayer(wx / mag * sp * dt, wy / mag * sp * dt); P.still = 0; if (this.cub.bolted) this.cub.bolted = false; if (P.run && (this.noiseT -= dt) <= 0) { this.noiseT = 0.28; this.noise(P.x, P.y, 1); } }
      else { P.still += dt; this.noiseT = 0; }
      // the cubicle bolts when you stand still inside it; searching a case and working the lock both need you to stand still
      if (this.inCub(P.x, P.y) && P.still > 0.3 && !this.cub.broken && !this.cub.bolted) { this.cub.bolted = true; S.sfx('nothing', 1.5); if (this.dark) this.noise(P.x + 60, P.y, 0.55); }      // the bolt clacks: anything close to the door hears it
      const bay = this.inAisle(P.x) ? -1 : this.bayOf(P.y), side = P.x < 180 ? 0 : 1;
      const byCase = bay >= 0 && P.still > 0.15 ? this.cases.find((q) => !q.open && q.i === bay && q.side === side && Math.hypot(q.x - P.x, q.y - P.y) < 66) : null;
      const c = this.dark ? null : byCase; this.tooDark = this.dark && !!byCase;      // you cannot search what you cannot see
      this.searching = c;
      if (c) {
        c.prog += dt; if (Math.floor(c.prog / 0.5) !== Math.floor((c.prog - dt) / 0.5)) S.sfx('rustle');
        if (c.prog >= SEARCH) { c.open = true; this.searched += 1; if (this.searched === KEY_AT) { this.hasKey = true; S.sfx('key'); this.say('THE KEY! THE DOOR IS AT THE FRONT', '#ffd23a'); } else { S.sfx('nothing'); this.say('NOTHING IN THIS ONE', '#c8cedb'); } }
      }
      const atDoor = this.inAisle(P.x) && P.y < YT + 26;
      if (atDoor && P.still > 0.1) { if (this.hasKey) { this.unlock += dt; if (this.unlock >= UNLOCK) this.finish(true); } else if (!this.msg) this.say('LOCKED. THE KEY IS IN THE LUGGAGE', '#ff7a6a'); } else this.unlock = Math.max(0, this.unlock - dt * 2);
      if (this.dark) this.pass.forEach((q) => { if (q.wrong && q.state !== 'sit') this.updateWrong(q, dt); });
    }

    // you move in the aisle and in and out of the seat bays; the seat backs are walls
    movePlayer(dx, dy) {
      const P = this.p; let nx = P.x + dx, ny = P.y + dy;
      if (this.inAisle(P.x)) {
        ny = clamp(ny, YT + 12, this.YB - 10);
        if (nx < AX0 || nx > AX1) { const i = this.bayOf(ny), y0 = ROW0 + i * PITCH; if (i >= 0 && ny >= y0 + 9 && ny <= y0 + 41) nx = clamp(nx, CX0 + 12, CX1 - 12); else nx = clamp(nx, AX0, AX1); }
      } else { const y0 = ROW0 + this.bayOf(P.y) * PITCH; ny = clamp(ny, y0 + 9, y0 + 41); nx = clamp(nx, CX0 + 12, CX1 - 12); }
      P.x = nx; P.y = ny;
    }

    noise(x, y, power) {
      this.rings.push({ x, y, a: 0, r: 26 * power });
      if (!this.dark) return;
      this.pass.forEach((q) => { if (q.wrong && q.state !== 'sit' && Math.hypot(q.x - x, q.y - y) < HEAR * power) { q.tx = q.cx = x; q.ty = q.cy = y; q.searchT = 0; if (q.state !== 'rise') q.state = 'hunt'; } });
    }

    enterDark() {
      const P = this.p; this.darkT = 0; this.tunnels += 1; this.seen = { x: P.x, y: P.y }; S.sfx('whoosh');
      const up = this.pass.filter((q) => q.wrong).sort((a, b) => dist(a, P) - dist(b, P)).slice(0, Math.min(WRONG, this.tunnels));
      up.forEach((q) => { q.state = 'rise'; q.wait = 0.9 + this.rand() * 0.5; q.tx = q.cx = P.x; q.ty = q.cy = P.y; q.searchT = 0; q.stun = 0; q.holding = false; q.seat.who = null; q.from = q.seat; });
    }

    enterLight() {
      this.lightT = 0; S.sfx('buzz');
      // when the light comes back each of them is simply sitting in the nearest empty seat
      this.movedN = 0;
      this.pass.forEach((q) => { q.holding = false; q.stun = 0; if (!q.wrong || q.state === 'sit') return; const free = this.seats.filter((s) => !s.who && Math.hypot(s.x - this.p.x, s.y - this.p.y) > 16).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0]; q.moved = free !== q.from; if (q.moved) this.movedN += 1; q.seat = free; free.who = q; q.x = free.x; q.y = free.y; q.state = 'sit'; });
    }

    // out of the bay, along the aisle, into the bay: returns true on arrival
    walk(w, gx, gy, step) {
      const inA = w.x > AX0 - 1 && w.x < AX1 + 1, gA = this.inAisle(gx);
      const same = !inA && !gA && Math.abs(w.y - gy) < 3 && (w.x < 180) === (gx < 180);
      let tx, ty;
      if (same) { tx = gx; ty = w.y; }
      else if (!inA) { tx = w.lane; ty = w.y; }
      else if (Math.abs(w.y - gy) > 1.5) { tx = w.x; ty = gy; }
      else { tx = gA ? clamp(gx, AX0 + 6, AX1 - 6) : gx; ty = gy; }
      const dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
      if (d <= step) { w.x = tx; w.y = ty; } else { w.x += dx / d * step; w.y += dy / d * step; }
      return Math.hypot((gA ? clamp(gx, AX0 + 6, AX1 - 6) : gx) - w.x, gy - w.y) < 2;
    }

    updateWrong(w, dt) {
      const P = this.p, cub = this.cub, cy = cub.y0 + 25;
      if (this.state !== 'playing') return;
      if (w.state === 'rise') { w.wait -= dt; if (w.wait <= 0) w.state = 'hunt'; return; }
      if (w.stun > 0) { w.stun -= dt; return; }                 // you tore yourself loose: it reels for a moment
      const touching = dist(w, P) < GRAB + (w.holding ? 7 : 0) && !(this.inCub(P.x, P.y) && cub.bolted);
      if (touching) {                                            // it has hold of you: nerve drains, you move at half speed, it stands where it is
        if (!w.holding) { w.holding = true; this.grabbed(w); }
        this.nerve -= (this.tunnels === 1 ? 30 : DRAIN) * dt; P.held = 0.15;      // the first tunnel is a little kinder, so the lesson is not the end of the run
        if (this.nerve <= 0) { this.nerve = 0; this.finish(false); }
        return;
      }
      if (w.holding) { w.holding = false; w.stun = 2; return; }
      let gx = w.tx, gy = w.ty; const shut = this.inCub(gx, gy) && cub.bolted;
      if (shut) { gx = w.lane; gy = cy; }
      const x0 = w.x, y0 = w.y, there = this.walk(w, gx, gy, WSPD * dt);
      if (Math.hypot(w.x - x0, w.y - y0) > 0.1 && (w.stepT -= dt) <= 0) { w.stepT = 0.5; if (dist(w, P) < 150) S.sfx('step', 0.8 + this.fx() * 0.3); }
      if (there) {
        if (shut) { cub.hp -= 20 * dt; if ((w.stepT -= dt) <= 0) { w.stepT = 0.42; S.sfx('pound'); this.shake = Math.max(this.shake, 2); } if (cub.hp <= 0) { cub.hp = 0; cub.broken = true; cub.bolted = false; this.say('THE DOOR GAVE WAY', '#ff7a6a'); } }
        else {   // nothing here: feel around, a little wider all the time
          w.state = 'search'; w.searchT += dt;
          if ((w.wait -= dt) <= 0) { w.wait = 0.9; const R = 90 + 10 * w.searchT, spots = this.seats.map((q) => ({ x: q.x, y: q.y })).concat(Array.from({ length: this.n }, (q, i) => ({ x: w.lane, y: ROW0 + i * PITCH + 25 })), [{ x: w.lane, y: YT + 16 }, { x: w.lane, y: this.YB - 14 }, { x: SEATX[0][0], y: cy }]).filter((q) => Math.hypot(q.x - w.cx, q.y - w.cy) < R && Math.hypot(q.x - w.x, q.y - w.y) > 8); if (spots.length) { const q = spots[Math.floor(this.rand() * spots.length)]; w.tx = q.x; w.ty = q.y; } }
        }
      }
    }

    grabbed(w) {
      const P = this.p; this.grabs += 1; this.shake = 6; S.sfx('grab'); this.say('IT HAS YOU. PULL AWAY!', '#ff7a6a');
      this.log.push({ t: +this.t.toFixed(1), darkT: +this.darkT.toFixed(1), p: [Math.round(P.x), Math.round(P.y)], still: +P.still.toFixed(1), aisle: this.inAisle(P.x), by: w.state, searchT: +w.searchT.toFixed(1), fromSeen: this.seen ? Math.round(dist(P, this.seen)) : -1, fromCentre: Math.round(Math.hypot(P.x - w.cx, P.y - w.cy)), up: this.pass.filter((q) => q.wrong && q.state !== 'sit').length });
      this.pass.forEach((q) => { if (q.wrong && q !== w && q.state !== 'rise' && q.state !== 'sit') { q.tx = q.cx = P.x; q.ty = q.cy = P.y; q.searchT = 0; q.state = 'hunt'; } });      // the others turn towards the struggle
    }

    finish(won) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.endT = 0; S.sfx(won ? 'won' : 'lost'); }

    // ---------- test bot (it knows who the wrong ones are; a player has to work that out) ----------
    registerTools() {
      const self = this;
      const plan = () => {    // a window seat far from all of them to end up in, and a place a few bays away to be seen in when the light goes
        const wrongs = self.pass.filter((q) => q.wrong), cyW = wrongs.reduce((a, q) => a + q.y, 0) / wrongs.length;
        const free = self.seats.filter((s) => s.win && !s.who);
        const h = free.map((s) => ({ s, m: Math.min(...wrongs.map((q) => Math.hypot(q.x - s.x, q.y - s.y))) })).sort((a, b) => b.m - a.m)[0].s;
        let dy = h.y + (cyW < h.y ? -185 : 185); if (dy < YT + 14 || dy > self.YB - 14) dy = h.y + (cyW < h.y ? 185 : -185);
        return { h: { x: h.x, y: h.y }, d: { x: 180, y: clamp(dy, YT + 14, self.YB - 14) } };
      };
      const blind = (kind) => {   // what a sensible newcomer might do, knowing nothing about who they are
        if (kind === 'camper') return { d: { x: 92, y: self.cub.y0 + 25 }, h: { x: 92, y: self.cub.y0 + 25 } };
        if (kind === 'wc2') return { d: { x: 180, y: self.cub.y0 + 25 }, h: { x: 92, y: self.cub.y0 + 25 } };      // seen in the aisle by the WC, then inside and bolted
        if (kind === 'vest') return { d: { x: 180, y: ROW0 + Math.floor(self.n / 2) * PITCH + 25 }, h: { x: 180, y: YT + 14 } };      // seen in the middle, then stand at the front door
        const mid = Math.floor(self.n / 2), up = self.tunnels % 2 === 0, i = clamp(mid + (up ? -3 : 3), 0, self.n - 2), cand = self.seats.filter((q) => q.win && q.i === i && !q.who);
        const h = cand[0] || self.seats.filter((q) => q.win && !q.who && Math.abs(q.i - mid) >= 3)[0] || self.seats.filter((q) => q.win && !q.who)[0];
        return { d: { x: 180, y: ROW0 + mid * PITCH + 25 }, h: { x: h.x, y: h.y } };
      };
      const make = (kind) => {
        let first = true, pl = null, panic = 0, lastT = 0;
        const centre = { down: true, x: 180 * RES, y: 400 * RES };
        const goTo = (g, pace) => {      // route like a person: out of the bay, along the aisle, into the bay
          const P = self.p, inA = self.inAisle(P.x), gA = self.inAisle(g.x), same = !inA && !gA && Math.abs(P.y - g.y) < 16 && (P.x < 180) === (g.x < 180);
          if (Math.hypot(g.x - P.x, g.y - P.y) < 2.5) return centre;
          let tx, ty;
          if (same) { tx = g.x; ty = g.y; } else if (!inA) { tx = 180; ty = P.y; } else if (Math.abs(P.y - g.y) > 1) { tx = P.x; ty = g.y; } else { tx = g.x; ty = g.y; }
          const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy) || 1;
          return { down: true, x: (180 + dx / d * 40 * pace) * RES, y: (400 + dy / d * 40 * pace) * RES };
        };
        return () => {
          if (first) { first = false; pl = null; panic = 0; lastT = self.t; return centre; }
          const P = self.p, dt = self.t - lastT; lastT = self.t;
          const up = self.pass.filter((q) => q.wrong && q.state !== 'sit' && q.state !== 'rise');
          const holder = self.pass.find((q) => q.holding);
          if (holder && panic <= 0 && kind !== 'still') { panic = 2.2; pl = { flee: { x: 180, y: holder.y < P.y ? self.YB - 14 : YT + 14 } }; }
          if (!self.dark) {
            panic = 0;
            const c = self.cases.filter((q) => !q.open).sort((a, b) => dist(P, a) - dist(P, b))[0];
            const work = self.hasKey || !c ? { x: 180, y: YT + 14 } : self.seatAt(c.i, c.side, true);
            const finishing = self.hasKey && dist(P, work) / RUN + UNLOCK - self.unlock < self.left - 0.3;
            if (kind === 'still') return goTo(work, 1);
            if (self.left < 4 && !finishing) { if (!pl || !pl.d) pl = kind ? blind(kind) : plan(); return goTo(pl.d, 1); }
            pl = null; return goTo(work, 1);
          }
          if (kind === 'still') return centre;
          if (kind === 'camper') return goTo({ x: 92, y: self.cub.y0 + 25 }, 0.45);
          if (panic > 0) { panic -= dt; if (panic > 0) return goTo(pl.flee, 1); pl = kind ? blind(kind) : plan(); }       // grabbed: run, then go quiet somewhere else
          if (!pl || !pl.h) pl = kind ? blind(kind) : plan();
          const near = up.find((q) => Math.hypot(q.x - P.x, q.y - P.y) < (self.inAisle(q.x) && self.inAisle(P.x) ? 115 : 70));
          if (near && self.inAisle(P.x) && self.bayOf(P.y) >= 0) { const i = self.bayOf(P.y), sd = near.x < P.x ? 1 : 0, st = self.seatAt(i, sd, true) || self.seatAt(i, 1 - sd, true); return goTo({ x: st.x, y: st.y }, 0.45); }      // let it pass
          if (near && !self.inAisle(P.x)) return goTo({ x: P.x < 180 ? SEATX[0][0] : SEATX[1][0], y: ROW0 + self.bayOf(P.y) * PITCH + 25 }, 0.45);
          return goTo(pl.h, 0.45);
        };
      };
      S.registerApi({
        observe: () => ({ t: this.t, dark: this.dark, left: this.left, nerve: Math.round(this.nerve), grabs: this.grabs, searched: this.searched, key: this.hasKey, tunnels: this.tunnels, p: [Math.round(this.p.x), Math.round(this.p.y)], door: Math.round(this.cub.hp), log: this.log, wrong: this.pass.filter((q) => q.wrong).map((q) => [q.state, Math.round(q.x), Math.round(q.y)]) }),
        status: () => ({ state: this.state, score: this.searched * 10 + Math.round(this.nerve / 10) + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), naive: make('naive'), still: make('still'), camper: make('camper'), wc2: make('wc2'), vest: make('vest') },
      });
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const H = this.H, YB = this.YB, P = this.p, t = this.t, n = this.n, cub = this.cub;
      const dark = this.dark && this.state === 'playing';
      const outline = () => { ctx.strokeRect(CX0, YT - 14, CX1 - CX0, YB - YT + 28); ctx.beginPath(); for (let i = 0; i <= n; i++) { const y = ROW0 + i * PITCH; ctx.moveTo(CX0 + 2, y); ctx.lineTo(AX0 - 4, y); ctx.moveTo(AX1 + 4, y); ctx.lineTo(CX1 - 2, y); } ctx.stroke(); };
      const dying = dark && this.darkT < 0.45, strobe = dark && (dying ? Math.floor(this.darkT * 18) % 2 === 0 : (this.darkT % 0.95) < 0.1);
      const flicker = !this.dark && this.lightT < 0.35 && Math.floor(this.lightT * 22) % 2 === 0;
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.fillStyle = '#14161b'; ctx.fillRect(-10, -10, 380, H + 20);
      ctx.save();
      ctx.translate(Math.sin(t * 2.3) * 0.9 + (this.shake > 0.3 ? Math.sin(t * 70) * this.shake * 0.6 : 0), this.shake > 0.3 ? Math.cos(t * 53) * this.shake * 0.6 : 0);
      // sleepers rushing past outside, so the train reads as moving
      ctx.fillStyle = '#1d2027'; for (let k = 0; k < 16; k++) { const y = ((k * 48 + t * 260) % (H + 48)) - 24; ctx.fillRect(40, y, 16, 5); ctx.fillRect(304, y, 16, 5); }
      // the carriage you came from, where a taller screen leaves room; your thumb rests there
      if (H - YB > 60) { ctx.fillStyle = '#1b1e25'; ctx.fillRect(CX0, YB + 34, CX1 - CX0, H - YB); ctx.strokeStyle = '#30353f'; ctx.lineWidth = 3; ctx.strokeRect(CX0, YB + 34, CX1 - CX0, H - YB); ctx.fillStyle = '#30353f'; ctx.fillRect(173, YB + 14, 14, 20); }
      // the carriage
      ctx.fillStyle = '#2b3039'; ctx.fillRect(CX0, YT - 14, CX1 - CX0, YB - YT + 28);
      ctx.fillStyle = '#323843'; ctx.fillRect(AX0, YT - 14, AX1 - AX0, YB - YT + 28);
      ctx.strokeStyle = '#59606d'; ctx.lineWidth = 3; ctx.strokeRect(CX0, YT - 14, CX1 - CX0, YB - YT + 28);
      ctx.fillStyle = '#b9c2d0'; for (let i = 0; i < n; i++) { ctx.fillRect(CX0 - 2, ROW0 + i * PITCH + 12, 3, 26); ctx.fillRect(CX1 - 1, ROW0 + i * PITCH + 12, 3, 26); }      // windows
      ctx.strokeStyle = '#4a515d'; ctx.lineWidth = 3;
      for (let i = 0; i <= n; i++) { const y = ROW0 + i * PITCH; ctx.beginPath(); ctx.moveTo(CX0 + 2, y); ctx.lineTo(AX0 - 4, y); ctx.moveTo(AX1 + 4, y); ctx.lineTo(CX1 - 2, y); ctx.stroke(); }
      ctx.fillStyle = '#3a404b'; this.seats.forEach((s) => ctx.fillRect(s.x - 13, s.y - 13, 26, 26));
      // the cubicle and its door
      ctx.fillStyle = '#262a32'; ctx.fillRect(CX0 + 3, cub.y0 + 3, AX0 - CX0 - 9, PITCH - 6);
      ctx.fillStyle = '#6f7786'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText('WC', CX0 + 20, cub.y0 + 16);
      if (!cub.broken) { ctx.strokeStyle = cub.bolted ? '#ffd23a' : '#8b93a5'; ctx.lineWidth = cub.bolted ? 4 : 2; ctx.beginPath(); if (cub.bolted) { ctx.moveTo(AX0 - 5, cub.y0 + 6); ctx.lineTo(AX0 - 5, cub.y0 + 44); } else { ctx.moveTo(AX0 - 5, cub.y0 + 6); ctx.lineTo(AX0 - 28, cub.y0 + 10); } ctx.stroke(); }
      if (cub.hp < 100 && !cub.broken) { ctx.fillStyle = '#1a1c22'; ctx.fillRect(CX0 + 10, cub.y0 + 40, 60, 5); ctx.fillStyle = cub.hp > 40 ? '#ffd23a' : '#ff7a6a'; ctx.fillRect(CX0 + 10, cub.y0 + 40, 60 * cub.hp / 100, 5); }
      // the luggage
      this.cases.forEach((c) => { if (c.open) { ctx.strokeStyle = '#59606d'; ctx.lineWidth = 2; ctx.strokeRect(c.x - 7, c.y - 11, 14, 22); } else { ctx.fillStyle = '#c9a25a'; ctx.fillRect(c.x - 7, c.y - 11, 14, 22); ctx.fillStyle = '#8a6c36'; ctx.fillRect(c.x - 7, c.y - 2, 14, 3); } if (c === this.searching) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(c.x, c.y, 17, -TAU / 4, -TAU / 4 + TAU * c.prog / SEARCH); ctx.stroke(); } });
      // the door at the front
      ctx.fillStyle = this.hasKey ? '#7fd88b' : '#ff7a6a'; ctx.fillRect(AX0 + 2, YT - 16, AX1 - AX0 - 4, 6);
      if (this.unlock > 0) { ctx.strokeStyle = '#7fd88b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(180, YT + 4, 15, -TAU / 4, -TAU / 4 + TAU * this.unlock / UNLOCK); ctx.stroke(); }
      ctx.fillStyle = '#8b93a5'; ctx.font = '9px monospace'; ctx.fillText(this.hasKey ? 'DOOR' : 'LOCKED', 180, YT + 2);
      // passengers: in the light they all look the same
      this.pass.forEach((q) => { const up = q.wrong && q.state !== 'sit'; ctx.fillStyle = up ? (q.stun > 0 ? '#474d58' : q.holding ? '#b0544a' : '#6c7482') : '#9aa3b2'; ctx.beginPath(); ctx.arc(q.x, q.y, up ? 11 : 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#1a1c22'; ctx.font = 'bold 11px monospace'; ctx.textAlign = 'center'; ctx.fillText(q.name, q.x, q.y + 4); });
      // you
      { ctx.fillStyle = P.held > 0 && Math.floor(t * 16) % 2 ? '#ff7a6a' : '#ffffff'; ctx.beginPath(); ctx.arc(P.x, P.y, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#23272f'; ctx.beginPath(); ctx.arc(P.x + P.wx * 3, P.y + P.wy * 3, 2.4, 0, TAU); ctx.fill(); }
      // the dark: you see a small circle round yourself, and everything for an instant when a tunnel lamp passes
      if (dark || flicker) {
        ctx.fillStyle = `rgba(4,5,8,${strobe ? 0.5 : flicker ? 0.8 : 0.96})`;
        ctx.beginPath(); ctx.rect(-20, -20, 400, H + 40); if (!flicker) ctx.arc(P.x, P.y, 44, 0, TAU, true); ctx.fill('evenodd');
        if (!flicker && !strobe) { ctx.fillStyle = 'rgba(4,5,8,0.45)'; ctx.beginPath(); ctx.arc(P.x, P.y, 44, 0, TAU); ctx.arc(P.x, P.y, 26, 0, TAU, true); ctx.fill('evenodd'); }
        if (dark && !strobe) { ctx.strokeStyle = 'rgba(139,147,165,0.2)'; ctx.lineWidth = 2; outline(); }
        if (strobe) { ctx.fillStyle = '#e8edf5'; for (let i = 0; i < n; i++) { ctx.fillRect(CX0 - 3, ROW0 + i * PITCH + 12, 5, 26); ctx.fillRect(CX1 - 2, ROW0 + i * PITCH + 12, 5, 26); } }
        if (dark) this.pass.forEach((q) => { if (!q.wrong || q.state === 'sit') return; const d = dist(q, P); if (d > 130 && !strobe) return; ctx.fillStyle = d < 60 ? '#ff7a6a' : '#e8edf5'; ctx.fillRect(q.x - 4, q.y - 4, 2.5, 2.5); ctx.fillRect(q.x + 1.5, q.y - 4, 2.5, 2.5); });     // their eyes
      }
      this.rings.forEach((r) => { ctx.strokeStyle = `rgba(255,255,255,${0.5 * (1 - r.a / 0.6)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(r.x, r.y, 8 + r.r * r.a / 0.6, 0, TAU); ctx.stroke(); });
      ctx.restore();
      // the thumb stick: inside the inner ring you walk silently, outside it you run
      if (this.stick && !S.fixed && this.state === 'playing') { ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(this.stick.x, this.stick.y, 40, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.beginPath(); ctx.arc(this.stick.x, this.stick.y, 24, 0, TAU); ctx.stroke(); const k = this.knob || this.stick; ctx.fillStyle = P.run ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.arc(k.x, k.y, 9, 0, TAU); ctx.fill(); ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = P.run ? '#ff7a6a' : '#7fd88b'; ctx.fillText(P.run ? 'RUNNING: HEARD' : 'SILENT', this.stick.x, this.stick.y - 48); }
      // ---------- top strip: nerve, luggage, key, and the track ahead ----------
      ctx.fillStyle = '#0d0f13'; ctx.fillRect(0, 0, 360, 100);
      ctx.textAlign = 'left'; ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText('NERVE', 10, 15);
      ctx.fillStyle = '#3a404b'; ctx.fillRect(52, 6, 50, 10); ctx.fillStyle = this.nerve > 35 ? '#7fd88b' : '#ff7a6a'; ctx.fillRect(52, 6, 50 * this.nerve / 100, 10);
      ctx.fillStyle = '#c8cedb'; ctx.fillText(`LUGGAGE ${this.searched}/${CASES}`, 112, 15);
      ctx.fillStyle = this.hasKey ? '#ffd23a' : '#59606d'; ctx.fillText(this.hasKey ? 'KEY: YES' : 'KEY: NO', 228, 15);
      const X0 = 44, PX = 11, YL = 33; ctx.fillStyle = '#59606d'; ctx.fillRect(X0, YL, 360 - X0 - 8, 2);
      let x = X0, i = this.pi, dk = this.dark, left = this.left;
      for (let k = 0; k < 6 && x < 352; k++) { const w = left * PX; if (dk) { ctx.fillStyle = '#000000'; ctx.fillRect(x, YL - 9, Math.min(w, 352 - x), 20); ctx.strokeStyle = '#8b93a5'; ctx.lineWidth = 1.5; ctx.strokeRect(x, YL - 9, Math.min(w, 352 - x), 20); } x += w; if (dk) { dk = false; i += 1; } else dk = true; left = this.dur(i, dk); }
      ctx.fillStyle = '#ffffff'; ctx.fillRect(X0 - 14, YL - 6, 16, 13); ctx.fillStyle = '#0d0f13'; ctx.fillRect(X0 - 11, YL - 3, 4, 4); ctx.fillRect(X0 - 5, YL - 3, 4, 4);
      ctx.textAlign = 'center'; ctx.font = 'bold 13px monospace';
      const secs = Math.ceil(this.left);
      if (this.state === 'playing' || this.state === 'ready') { if (this.dark) { ctx.fillStyle = '#e8edf5'; ctx.fillText(`IN THE TUNNEL. LIGHT IN ${secs}`, 180, 57); } else { ctx.fillStyle = secs <= 4 ? '#ff7a6a' : '#c8cedb'; ctx.fillText(`TUNNEL IN ${secs}`, 180, 57); } }
      // ---------- hints: only what applies right now ----------
      const line = (s, y, col) => { ctx.font = 'bold 12px monospace'; ctx.fillStyle = 'rgba(8,9,12,0.8)'; const w = ctx.measureText(s).width + 14; ctx.fillRect(180 - w / 2, y - 12, w, 17); ctx.fillStyle = col; ctx.fillText(s, 180, y); };
      if (this.state === 'playing') {
        const hy = 94;
        if (this.msg && this.msg.str) line(this.msg.str, hy, this.msg.col);
        else if (this.tunnels === 0 && this.left > 5 && this.searched === 0) { line('FIND THE KEY IN THE LUGGAGE', hy - 18, '#ffd23a'); line(this.touch ? 'DRAG TO WALK. STAND STILL BY A CASE' : 'ARROW KEYS OR DRAG. STAND STILL BY A CASE', hy, '#c8cedb'); }
        else if (this.tunnels === 0 && !this.dark && this.left <= 5) line('A TUNNEL IS COMING', hy, '#ff7a6a');
        else if (this.dark && this.tunnels === 1) { line('THEY GO TO WHERE THEY LAST SAW YOU', hy - 18, '#ff7a6a'); line(this.touch ? 'SLIP AWAY: A LIGHT PUSH IS SILENT' : 'SLIP AWAY: HOLD SHIFT TO WALK SILENTLY', hy, '#c8cedb'); }
        else if (!this.dark && this.tunnels >= 1 && this.lightT < 4) line(this.movedN === 0 ? 'EVERYONE IS BACK IN THE SAME SEAT' : this.movedN === 1 ? 'ONE OF THEM HAS CHANGED SEATS' : `${this.movedN} OF THEM HAVE CHANGED SEATS`, hy, '#ffd23a');
        else if (this.dark && this.cub.bolted) line('BOLTED IN. THE DOOR WILL NOT LAST', hy, '#ffd23a');
        else if (this.tooDark && this.tunnels > 1) line('TOO DARK TO SEARCH', hy, '#c8cedb');
        else if (this.dark && this.tunnels === 2) { line('TWO OF THEM THIS TIME', hy - 18, '#ff7a6a'); line(this.touch ? 'RUNNING IS HEARD. A LIGHT PUSH IS SILENT' : 'RUNNING IS HEARD. SHIFT WALKS SILENTLY', hy, '#c8cedb'); }
        else if (this.dark && this.tunnels === 3 && this.darkT < 4) line('NO WAY PAST THEM IN THE AISLE: USE THE SEATS', hy, '#c8cedb');
      } else if (this.state === 'ready') {
        ctx.fillStyle = 'rgba(8,9,12,0.78)'; ctx.fillRect(0, 100, 360, H);
        const y = Math.round(Math.min(H, 640) * 0.36);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace'; ctx.fillText('THE NIGHT TRAIN', 180, y);
        ctx.fillStyle = '#8b93a5'; ctx.font = '12px monospace'; ctx.fillText('GREY TOY: ONE CARRIAGE, NO ART', 180, y + 22);
        ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 12px monospace';
        ['FIND THE KEY IN THE LUGGAGE.', 'UNLOCK THE DOOR AT THE FRONT.', 'IN THE TUNNELS SOME PASSENGERS GET UP.', 'THEY GO TO WHERE THEY LAST SAW YOU.'].forEach((str, k) => ctx.fillText(str, 180, y + 58 + k * 20));
        ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36'; ctx.font = 'bold 15px monospace'; ctx.fillText(this.touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 164);
      } else {
        const won = this.state === 'won', EY = Math.round(Math.min(H, 640) * 0.36);
        ctx.fillStyle = 'rgba(8,9,12,0.84)'; ctx.fillRect(0, 0, 360, H);
        ctx.strokeStyle = 'rgba(255,122,106,0.8)'; ctx.lineWidth = 2.5; this.pass.forEach((q) => { if (q.wrong) { ctx.beginPath(); ctx.arc(q.x, q.y, 13, 0, TAU); ctx.stroke(); ctx.fillStyle = '#ff7a6a'; ctx.font = 'bold 11px monospace'; ctx.fillText(q.name, q.x, q.y + 4); } });
        ctx.fillStyle = 'rgba(8,9,12,0.93)'; ctx.fillRect(14, EY - 30, 332, 162); ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 2; ctx.strokeRect(14, EY - 30, 332, 162);
        ctx.fillStyle = won ? '#7fd88b' : '#ff7a6a'; ctx.font = 'bold 20px monospace'; ctx.fillText(won ? 'THROUGH THE DOOR' : 'THEY HAVE YOU', 180, EY);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 13px monospace'; ctx.fillText(won ? 'THE NEXT CARRIAGE IS DARKER' : 'THE TRAIN GOES ON WITHOUT YOU', 180, EY + 30);
        ctx.font = '12px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText(`TUNNELS ${this.tunnels}   NERVE LEFT ${Math.round(this.nerve)}%   TIME ${Math.round(this.t)}s`, 180, EY + 56);
        // after the run you may know: which of them were never passengers
        ctx.fillText(`NOT PASSENGERS: ${this.pass.filter((q) => q.wrong).map((q) => q.name).sort().join(', ')} (RINGED IN RED)`, 180, EY + 76);
        if (this.endT > 1.2) { ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffffff' : '#8b93a5'; ctx.font = 'bold 13px monospace'; ctx.fillText(this.touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER TO PLAY AGAIN', 180, EY + 118); }
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#14161b' });
})();
