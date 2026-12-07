// GREY-BOX TOY: Black Box. Plain shapes, no art. A crashed airliner's cabin seen from above, the aisle up the middle of the screen.
// What is being tested (the doing, not the look):
//   1. The only light is the seatbelt signs: each row's sign goes on and off on its own rhythm and flickers for a moment before it goes out.
//      A lit row shows its seats and whoever sits in them. A dark row shows nothing.
//   2. Something sits in the cabin. It moves only while its row is dark, towards you, faster than you walk.
//      The moment it is in a lit row it sits still, in a seat, in plain view: it cannot cross a lit row unseen. In a lit row you are safe.
//   3. In a dark row, if it reaches you, it has you. Smoke rises from the tail, so you cannot wait for ever.
//   4. Drag up to walk forward, down to walk back (a short drag is slow, a long one fast). Stand still at the cockpit door to open it.
//   5. (Thomas's yes, 7 Dec) The call button: tap any row to light it for two seconds, three times a run. You make the wall, or the reveal, yourself.
// The mission: from the tail to the cockpit door, past it, and through.
(function () {
  'use strict';
  const S = window.Studio, RES = 2, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ROWS = 16, ROWH = 30, Y0 = 76, AX = 180, CX0 = 70, CX1 = 290, AX0 = 164, AX1 = 196;   // the cabin: 16 rows, the door above row 0, the tail below row 15
  // the numbers of the toy, in one place so that the test scripts can try others (window.__bbCfg before the game loads)
  const C = Object.assign({
    WALK: 80, VIT: 110, WAKE: 0.8, CATCH: 15, EYES: 46,      // you walk; in the dark it comes faster; it takes a moment to get up when its light goes
    HOLD: 1.6,                                               // a sign over it holds at most this long once it sits there (0 = the sign keeps its own time)
    ON0: 2, ON1: 4, OFF0: 3, OFF1: 6, FLICK: 0.7,            // seconds a sign stays on, stays off, and flickers before going out
    SMOKE: 18, SMOKE0: 160, DOOR: 2,                         // the smoke rises so fast from so far below the tail; the door takes so long
    IT0: 3, IT1: 6, ITLIT: 2.5, STARTLIT: 6,                 // it starts in one of these rows, lit this long; your own row stays lit this long
    CALLS: 3, CALLT: 2, TAP: 0.3,                            // calls a run, seconds a call lights a row, the longest press that still counts as a tap
  }, window.__bbCfg || {});
  const WALK = C.WALK, VIT = C.VIT, WAKE = C.WAKE, CATCH = C.CATCH, EYES = C.EYES, FLICK = C.FLICK, SMOKE = C.SMOKE, SMOKE0 = C.SMOKE0, DOOR = C.DOOR, DRAG = 5, PUSH = 40;
  const YB = Y0 + ROWS * ROWH;
  const rowOf = (y) => clamp(Math.floor((y - Y0) / ROWH), 0, ROWS - 1);
  const rowY = (r) => Y0 + r * ROWH;

  S.defineSfx('ding', [{ type: 'sine', f0: 1240, f1: 1230, at: 0, dur: 0.18, vol: 0.07 }]);
  S.defineSfx('out', [{ type: 'square', f0: 90, f1: 60, at: 0, dur: 0.08, vol: 0.05 }]);
  S.defineSfx('buzz', [{ type: 'square', f0: 110, f1: 110, at: 0, dur: 0.05, vol: 0.04 }, { type: 'square', f0: 110, f1: 110, at: 0.12, dur: 0.05, vol: 0.04 }]);
  S.defineSfx('creak', [{ type: 'sawtooth', f0: 140, f1: 90, at: 0, dur: 0.14, vol: 0.09 }]);
  S.defineSfx('sit', [{ type: 'noise', at: 0, dur: 0.08, vol: 0.08 }, { type: 'sine', f0: 100, f1: 70, at: 0, dur: 0.12, vol: 0.1 }]);
  S.defineSfx('step', [{ type: 'sine', f0: 86, f1: 60, at: 0, dur: 0.06, vol: 0.07 }]);
  S.defineSfx('caught', [{ type: 'sawtooth', f0: 420, f1: 70, at: 0, dur: 0.35, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.12 }]);
  S.defineSfx('door', [{ type: 'square', f0: 220, f1: 220, at: 0, dur: 0.04, vol: 0.05 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);

  let current = null, started = false, runs = 0;      // the first run waits for a tap; later runs start at once, each with new lights and seating

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }      // the test tools pass a seed; a person gets a different cabin every run
      if (!window.__bbHooked) { window.__bbHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.p = { y: rowY(ROWS - 1) + ROWH / 2, th: 0, still: 0, stepT: 0 };
      const itRow = C.IT0 + Math.floor(this.rand() * (C.IT1 - C.IT0 + 1));          // between you and the door
      this.it = { y: rowY(itRow) + ROWH / 2, frozen: true, wake: WAKE, seat: itRow % 2, moves: 0, lastRow: itRow, seenRow: itRow, revealed: 0 };
      const onFrac = (C.ON0 + C.ON1) / (C.ON0 + C.ON1 + C.OFF0 + C.OFF1);
      this.lights = Array.from({ length: ROWS }, () => { const on = this.rand() < onFrac; return { on, left: on ? C.ON0 * 0.5 + this.rand() * C.ON1 : C.OFF0 * 0.5 + this.rand() * C.OFF1, call: 0 }; });
      this.lights[itRow] = { on: true, left: C.ITLIT, call: 0 };                    // you see it before anything happens
      this.lights[ROWS - 1] = { on: true, left: C.STARTLIT, call: 0 };              // and you see where you stand
      this.smokeY = YB + SMOKE0; this.open = 0; this.passed = false; this.why = ''; this.lostAt = -1; this.calls = C.CALLS; this.called = 0;
      this.msg = null; this.shake = 0; this.stick = null; this.knob = null; this.press = null; this.firstMove = false;
      this.log = []; this.swallow = !!S.input.down;      // a finger still down from the tap that restarted the run
      this.touch = 'ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0;
      this.registerTools();
      S.bindInput(this);
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,S,UP,DOWN,ENTER,SPACE') : null;
    }

    say(str, col) { this.msg = { str, col: col || '#ffffff', t: 2.4 }; }
    remain(r) { const L = this.lights[r]; return Math.max(L.on ? L.left : 0, L.call); }      // seconds of light left in a row, its own sign or a call
    lit(r) { return this.remain(r) > 0; }
    flicker(r) { const x = this.remain(r); return x > 0 && x < FLICK; }
    // the call button: a tap on a row lights it for a moment, three times a run
    call(r) {
      if (this.calls <= 0) { S.sfx('buzz'); this.say('NO CALLS LEFT', '#ffb347'); return false; }
      this.calls -= 1; this.called += 1; this.lights[r].call = Math.max(this.lights[r].call, C.CALLT); S.sfx('ding'); return true;
    }
    itRow() { return rowOf(this.it.y); }
    myRow() { return rowOf(this.p.y); }
    itVisible() { return this.lit(this.itRow()); }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), P = this.p, it = this.it;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state === 'ready') { if (S.input.pressed || (this.keys && this.keys.ENTER.isDown)) { this.state = 'playing'; started = true; this.swallow = true; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > 1.2 && (S.input.pressed || (this.keys && this.keys.ENTER.isDown))) this.scene.restart(); return; }
      // ---------- input: a vertical drag walks; up is forward ----------
      let th = 0;
      const touching = S.fixed ? S.input.down : this.input.activePointer.isDown, px = S.input.x / RES, py = S.input.y / RES;
      if (touching && !this.press) { this.press = { x: px, y: py, ox: px, oy: py, t0: this.t, moved: 0 }; if (this.swallow) this.press.moved = 99; }      // the touch that started the run is not a call
      else if (S.input.pressed && !touching && !this.press && !this.swallow && py >= Y0 && py < YB && px > CX0 - 12 && px < CX1 + 12) this.call(rowOf(py));      // a tap that began and ended between two frames
      if (!touching) this.swallow = false;
      if (this.press) {
        this.press.moved = Math.max(this.press.moved, Math.abs(px - this.press.ox), Math.abs(py - this.press.oy));
        this.press.x = px;
        if (Math.abs(py - this.press.y) > PUSH + DRAG) this.press.y = py - Math.sign(py - this.press.y) * (PUSH + DRAG);      // the lever follows the thumb past its range, so turning round is quick
        const dy = py - this.press.y;
        th = -clamp((Math.abs(dy) - DRAG) / PUSH, 0, 1) * Math.sign(dy);
        this.stick = { x: this.press.x, y: this.press.y }; this.knob = { x: this.press.x, y: this.press.y + clamp(dy, -PUSH - DRAG, PUSH + DRAG) };
        if (!touching) {      // a short press that did not move is a tap: it calls the row under the finger
          const pr = this.press; this.press = null; this.stick = null; this.knob = null; th = 0;
          if (this.t - pr.t0 < C.TAP && pr.moved < 8 && pr.oy >= Y0 && pr.oy < YB && pr.ox > CX0 - 12 && pr.ox < CX1 + 12) this.call(rowOf(pr.oy));
        }
      }
      const K = this.keys;
      if (K) { if (K.UP.isDown || K.W.isDown) th = 1; else if (K.DOWN.isDown || K.S.isDown) th = -1; if (Phaser.Input.Keyboard.JustDown(K.SPACE)) this.call(Math.max(0, this.myRow() - 1)); }
      P.th = th;
      // ---------- you ----------
      if (Math.abs(th) > 0.05) { P.y = clamp(P.y - th * WALK * dt, Y0 + 6, YB - 6); P.still = 0; this.firstMove = true; if ((P.stepT -= Math.abs(th) * dt) <= 0) { P.stepT = 0.34; S.sfx('step', 0.9 + this.fx() * 0.2); } }
      else P.still += dt;
      // ---------- the signs ----------
      for (let r = 0; r < ROWS; r++) {
        const L = this.lights[r], wasLit = this.lit(r), wasFlick = this.flicker(r);
        L.left -= dt; L.call = Math.max(0, L.call - dt);
        if (L.left <= 0) { L.on = !L.on; L.left = L.on ? C.ON0 + this.rand() * (C.ON1 - C.ON0) : C.OFF0 + this.rand() * (C.OFF1 - C.OFF0); }
        if (wasLit !== this.lit(r) && Math.abs(r - this.myRow()) <= 4) S.sfx(this.lit(r) ? 'ding' : 'out');
        if (wasLit && this.lit(r) && !wasFlick && this.flicker(r) && Math.abs(r - this.myRow()) <= 2) S.sfx('buzz');
      }
      // ---------- it: still in the light, moving in the dark, always towards you ----------
      const r = this.itRow();
      if (this.lit(r)) { if (!it.frozen) this.sit(r); it.wake = WAKE; it.seenRow = r; }
      else {
        it.frozen = false;
        if (it.wake > 0) it.wake -= dt;
        else {
          const dir = Math.sign(P.y - it.y) || -1;
          let ny = clamp(it.y + dir * VIT * dt, Y0 + 4, YB - 4);
          const nr = rowOf(ny);
          if (nr !== r && this.lit(nr)) ny = dir > 0 ? rowY(nr) + 3 : rowY(nr + 1) - 3;      // into the light, and no further
          if (nr !== r) { it.moves += 1; it.lastRow = nr; if (Math.abs(nr - this.myRow()) <= 5) S.sfx('creak', 0.8 + 0.5 * (1 - Math.abs(nr - this.myRow()) / 5)); }
          it.y = ny;
          if (nr !== r && this.lit(nr)) { this.sit(nr); it.wake = WAKE; it.seenRow = nr; }
        }
      }
      if (!this.passed && it.y > P.y) { this.passed = true; this.say('IT IS BEHIND YOU NOW. KEEP LIGHT BETWEEN YOU', '#ffd23a'); }
      if (Math.abs(it.y - P.y) < CATCH && it.wake <= 0 && !this.lit(this.myRow()) && !this.lit(this.itRow())) { this.lostAt = this.myRow(); this.finish(false, 'IT HAD YOU IN THE DARK OF ROW ' + (this.myRow() + 1)); return; }
      // ---------- the smoke ----------
      this.smokeY -= SMOKE * dt;
      if (P.y > this.smokeY - 4) { this.finish(false, 'THE SMOKE TOOK YOU IN ROW ' + (this.myRow() + 1)); return; }
      // ---------- the door ----------
      const atDoor = P.y < Y0 + 14;
      if (atDoor && P.still > 0.1) { const o0 = this.open; this.open += dt; if (Math.floor(this.open * 4) !== Math.floor(o0 * 4)) S.sfx('door'); if (this.open >= DOOR) { this.finish(true); return; } }
      else this.open = Math.max(0, this.open - dt * 2);
    }

    // it sits down in the light: in a seat, in plain view, and the sign over it will not hold for long
    sit(r) { const it = this.it; it.frozen = true; it.seat = r % 2; S.sfx('sit'); if (C.HOLD > 0) this.lights[r].left = Math.min(this.lights[r].left, C.HOLD); if (it.moves > 0 && it.revealed === 0) { it.revealed = this.t; this.say('THERE. IT MOVED WHILE ITS ROW WAS DARK', '#ff7a6a'); } }

    finish(won, why) { if (this.state !== 'playing') return; this.state = won ? 'won' : 'lost'; this.why = why || ''; this.endT = 0; S.sfx(won ? 'won' : (why && why.startsWith('IT') ? 'caught' : 'lost')); if (!won && why && why.startsWith('IT')) this.shake = 6; }

    // ---------- test players ----------
    // intended: knows where it is even in the dark and how long each sign has left (what a perfect player could at best infer).
    // fair: sees only what a person sees (it when lit, the signs, the flicker) and reasons: it cannot have crossed a row that has stayed lit.
    // naive: walks straight up. lightonly: only ever steps into lit rows, never into the dark.
    registerTools() {
      const self = this;
      const make = (kind) => {
        let phase = 'rest', belief = null, lastT = 0;
        const rest = () => { phase = 'rest'; return { down: false, x: AX * RES, y: 400 * RES }; };
        let tapping = -1, tapNext = -1;
        const down = (r) => { tapping = r; return { down: true, x: (AX + 70) * RES, y: (rowY(r) + ROWH / 2) * RES }; };
        const tap = (r) => { if (phase === 'rest') return down(r); phase = 'rest'; tapNext = r; return { down: false, x: AX * RES, y: 400 * RES }; };      // the call button: lift the thumb, touch row r, lift again
        const go = (dir) => {      // dir: +1 forward (up the screen), -1 back, 0 stand
          if (dir === 0) return rest();
          if (phase === 'rest') { phase = 'origin'; return { down: true, x: AX * RES, y: 400 * RES }; }
          phase = 'drag'; return { down: true, x: AX * RES, y: (400 - dir * (DRAG + PUSH + 4)) * RES };
        };
        const nearestLit = (from, dir, limit) => { for (let r = from + dir, k = 0; r >= 0 && r < ROWS && k < (limit || ROWS); r += dir, k++) if (self.lit(r)) return r; return -1; };
        return () => {
          const P = self.p, it = self.it, my = self.myRow(), dt = self.t - lastT; lastT = self.t;
          const smokeNear = self.smokeY - P.y < 48, atDoor = P.y < Y0 + 14;
          if (tapping >= 0) { const r = tapping; tapping = -1; return { down: false, x: (AX + 70) * RES, y: (rowY(r) + ROWH / 2) * RES }; }      // lift where it touched
          if (tapNext >= 0) { const r = tapNext; tapNext = -1; return down(r); }
          const calls = self.calls;
          if (atDoor) { if (calls > 0 && !self.lit(0) && !self.itVisible() && self.passed) return tap(0); return go(0); }
          if (kind === 'naive') return go(1);
          if (kind === 'tapper') { if (calls > 0 && my > 0 && !self.lit(my - 1)) return tap(my - 1); return go(1); }      // spends the calls on whatever is dark ahead, never waits
          if (kind === 'lightonly') { if (smokeNear) return go(1); const up = my - 1; if (up < 0) return go(1); return go(self.lit(up) ? 1 : (self.lit(my) ? 0 : 1)); }
          // where it is, or where it could be
          const vis = self.itVisible(), ir = self.itRow();
          let lo, hi;      // the stretch of aisle it could be in, as y
          if (kind === 'fair') {
            if (vis || !belief) belief = { lo: it.y, hi: it.y };
            else {      // it moves towards me, no faster than VIT, and stops in the first lit row on the way
              const dir = Math.sign(P.y - belief.hi) || 1;
              let h = belief.hi + dir * VIT * dt;
              // a row that is lit and shows nothing cannot hold it: the stretch stops at the edge of the first such row on its way
              for (let q = rowOf(belief.hi); dir > 0 ? q <= rowOf(h) : q >= rowOf(h); q += dir) if (q !== rowOf(belief.lo) && self.lit(q)) { h = dir > 0 ? rowY(q) - 1 : rowY(q + 1) + 1; break; }
              belief.hi = clamp(h, Y0 + 4, YB - 4);
            }
            lo = Math.min(belief.lo, belief.hi); hi = Math.max(belief.lo, belief.hi);
          } else { lo = hi = it.y; }
          const inRange = (r) => rowY(r + 1) > lo - 1 && rowY(r) < hi + 1;      // could it be in row r?
          const left = (r) => kind === 'fair' ? (self.flicker(r) ? 0 : 9) : self.lights[r].left;      // the fair player only knows that a flickering row is about to go out
          const above = !self.passed;      // the game says so the moment you are past it
          if (smokeNear) return go(1);     // the smoke is certain; it is only possible
          if (above && vis) {      // it sits still in a lit row: walk up, and cross its row only while the light will hold
            if (my === ir) return go(1);      // committed: through, before the light goes
            const cross = (P.y - rowY(ir)) / WALK + 0.15;      // time to get out of the top of its row
            if (left(ir) + WAKE > cross + 0.2) return go(1);
            return go(self.lit(my) && left(my) > left(ir) + WAKE + 0.4 ? 0 : 1);      // its light is going: wait in my own light (it will come and sit by me), or dash through now
          }
          if (above) {      // it is loose in the dark above me, coming
            if (kind === 'fair') {
              if (calls > 0 && my > 0 && inRange(my - 1) && !self.lit(my - 1) && (!self.lit(my) || self.flicker(my) || smokeNear)) return tap(my - 1);      // make the wall where it may be
              if (self.lit(my) && left(my) > 0.3) return go(inRange(my - 1) || inRange(my) ? 0 : 1);
              const litUp = nearestLit(my, -1, 4), litDown = nearestLit(my, 1, 4);
              const upSafe = litUp >= 0 && !inRange(litUp) && !Array.from({ length: my - litUp }, (_, k) => my - 1 - k).some(inRange);
              if (upSafe) return go(1);
              if (!inRange(my - 1) && !inRange(my)) return go(1);
              return go(litDown >= 0 ? -1 : -1);
            }
            if (calls > 0 && ir < my && ir >= my - 3 && !self.lit(ir) && (!self.lit(my) || self.lights[my].left < 1.0)) return tap(ir);      // reveal it where it is
            // all-knowing: which lit row between us will still be lit when it gets there? wait just below it, then go through as it sits
            let wall = -1, tt = it.wake;
            for (let q = ir + 1; q < my; q++) { tt += ROWH / VIT; if (self.lit(q) && self.lights[q].left > tt + 0.05) { wall = q; break; } }
            if (wall >= 0) { if (my === wall + 1) return go(0); if (my > wall + 1) return go(self.lit(my - 1) && self.lights[my - 1].left < 0.5 ? 0 : 1); return go(-1); }
            const arrive = it.wake + (P.y - it.y) / VIT;      // no wall: it reaches me in this many seconds; be in light by then
            if (self.lit(my) && self.lights[my].left > arrive + 0.1) return go(0);
            for (let q = my + 1; q < Math.min(ROWS, my + 5); q++) if (self.lit(q) && self.lights[q].left > arrive + (q - my) * ROWH / WALK + 0.1) return go(-1);
            for (let q = my - 1; q > ir; q--) if (self.lit(q) && self.lights[q].left > (my - q) * ROWH / WALK + 0.3 && (it.y + VIT * (arrive - (my - q) * ROWH / WALK)) < rowY(q + 1)) return go(1);
            return go(-1);
          }
          // it is behind me: keep going, resting in lit rows while it is loose and close
          const loose = !vis, close = P.y - lo < ROWH * 2.5;
          if (loose && close && my > 0 && self.lit(my) && left(my) > WAKE + 0.4 && !self.lit(my - 1)) return go(0);      // let it come and sit beside me in the light, then go
          return go(1);
        };
      };
      // a person: the fair player's decisions, but each one reaches the thumb only after so many frames (27 = 0.45 s, 36 = 0.6 s)
      const lag = (pol, n) => { const q = []; return () => { q.push(pol()); return q.length > n ? q.shift() : { down: false, x: AX * RES, y: 400 * RES }; }; };
      S.registerApi({
        observe: () => ({ t: this.t, calls: this.calls, p: Math.round(this.p.y), row: this.myRow(), it: [Math.round(this.it.y), this.itRow(), this.it.frozen, this.itVisible()], moves: this.it.moves, passed: this.passed, smoke: Math.round(this.smokeY), open: +this.open.toFixed(1), lights: this.lights.map((L, r) => this.lit(r) ? (this.flicker(r) ? 2 : 1) : 0), left: this.lights.map((L, r) => +this.remain(r).toFixed(1)) }),
        status: () => ({ state: this.state, score: (ROWS - 1 - this.myRow()) * 5 + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), fair: make('fair'), naive: make('naive'), lightonly: make('lightonly'), tapper: make('tapper'), person: lag(make('fair'), 27), person60: lag(make('fair'), 36) },
      });
    }

    // ---------- drawing: plain shapes only ----------
    draw() {
      const ctx = this.game.context; if (S.mode === 'bot' || !ctx) return;
      const H = this.H, P = this.p, it = this.it, t = this.t, my = this.myRow(), ir = this.itRow();
      ctx.save(); ctx.setTransform(RES, 0, 0, RES, 0, 0);
      ctx.fillStyle = '#07080b'; ctx.fillRect(-10, -10, 380, H + 20);
      ctx.save(); ctx.translate(this.shake > 0.3 ? Math.sin(t * 70) * this.shake * 0.6 : 0, this.shake > 0.3 ? Math.cos(t * 53) * this.shake * 0.6 : 0);
      // the fuselage
      ctx.fillStyle = '#0d0f13'; ctx.fillRect(CX0 - 6, Y0 - 22, CX1 - CX0 + 12, YB - Y0 + 50);
      ctx.strokeStyle = '#23272f'; ctx.lineWidth = 3; ctx.strokeRect(CX0 - 6, Y0 - 22, CX1 - CX0 + 12, YB - Y0 + 50);
      // the rows: lit ones show their seats, dark ones show nothing but the dead sign
      for (let r = 0; r < ROWS; r++) {
        const y = rowY(r), on = this.lit(r), fl = this.flicker(r), blink = fl && Math.floor(t * 14) % 2 === 0;
        if (on && !blink) {
          ctx.fillStyle = 'rgba(255,214,120,0.07)'; ctx.fillRect(CX0 - 4, y, CX1 - CX0 + 8, ROWH);
          ctx.fillStyle = '#2e333c'; ctx.fillRect(AX0, y, AX1 - AX0, ROWH);
          ctx.fillStyle = '#3a404b'; for (let k = 0; k < 3; k++) { ctx.fillRect(CX0 + 6 + k * 28, y + 4, 24, ROWH - 8); ctx.fillRect(AX1 + 4 + k * 28, y + 4, 24, ROWH - 8); }
          ctx.fillStyle = '#4a515d'; for (let k = 0; k < 3; k++) { ctx.fillRect(CX0 + 6 + k * 28, y + 4, 24, 5); ctx.fillRect(AX1 + 4 + k * 28, y + 4, 24, 5); }      // seat backs
        } else { ctx.strokeStyle = 'rgba(60,66,78,0.25)'; ctx.lineWidth = 1; ctx.strokeRect(AX0, y + 0.5, AX1 - AX0, ROWH - 1); }
        // the seatbelt sign over each side of the row
        const sc = on && !blink ? (this.lights[r].call > 0 ? '#ffffff' : fl ? '#ffb347' : '#ffd23a') : '#1a1c22';      // a called row burns white
        ctx.fillStyle = sc; ctx.fillRect(CX0 - 2, y + 11, 6, 8); ctx.fillRect(CX1 - 4, y + 11, 6, 8);
        if (on && !blink) { ctx.fillStyle = 'rgba(255,210,58,0.16)'; ctx.fillRect(CX0 - 2, y + 9, 6, 12); ctx.fillRect(CX1 - 4, y + 9, 6, 12); }
        ctx.fillStyle = on ? '#6f7786' : '#2b3039'; ctx.font = '9px monospace'; ctx.textAlign = 'right'; ctx.fillText(String(r + 1), CX0 - 10, y + 19);
      }
      // the tail and the door
      ctx.fillStyle = '#15171d'; ctx.fillRect(CX0 - 4, YB, CX1 - CX0 + 8, 24); ctx.fillStyle = '#4a515d'; ctx.font = '9px monospace'; ctx.textAlign = 'center'; ctx.fillText('TAIL', AX, YB + 15);
      ctx.fillStyle = this.open > 0 ? '#7fd88b' : '#8b93a5'; ctx.fillRect(AX0 - 2, Y0 - 12, AX1 - AX0 + 4, 7);
      ctx.fillStyle = '#8b93a5'; ctx.fillText('COCKPIT', AX, Y0 - 15);
      if (this.open > 0) { ctx.strokeStyle = '#7fd88b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(AX, Y0 + 10, 15, -TAU / 4, -TAU / 4 + TAU * this.open / DOOR); ctx.stroke(); }
      // it: seated in plain view in a lit row; in the dark, eyes only when it is almost on you
      if (this.state === 'playing' ? this.itVisible() : true) {
        const y = rowY(ir) + ROWH / 2, x = it.seat ? AX1 + 16 : AX0 - 16;
        ctx.fillStyle = '#0a0b0e'; ctx.beginPath(); ctx.arc(x, y, 11, 0, TAU); ctx.fill();
        ctx.strokeStyle = this.state === 'lost' ? '#ff7a6a' : '#3a404b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = Math.abs(ir - my) <= 1 ? '#ff7a6a' : '#e8edf5'; ctx.fillRect(x - 5, y - 3, 3, 3); ctx.fillRect(x + 2, y - 3, 3, 3);
      } else if (!it.frozen && Math.abs(it.y - P.y) < EYES) {
        ctx.fillStyle = '#ff7a6a'; ctx.fillRect(AX - 5, it.y - 3, 3, 3); ctx.fillRect(AX + 2, it.y - 3, 3, 3);
      }
      // you
      ctx.fillStyle = this.lit(my) ? '#ffffff' : '#9aa3b2'; ctx.beginPath(); ctx.arc(AX, P.y, 7, 0, TAU); ctx.fill();
      ctx.fillStyle = '#23272f'; ctx.beginPath(); ctx.arc(AX, P.y - 2.5, 2.4, 0, TAU); ctx.fill();
      if (!this.lit(my)) { ctx.strokeStyle = 'rgba(255,255,255,0.12)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(AX, P.y, 14, 0, TAU); ctx.stroke(); }
      // the smoke
      const sy = this.smokeY; if (sy < H + 30) { ctx.fillStyle = 'rgba(150,150,165,0.5)'; ctx.beginPath(); ctx.moveTo(-10, H + 20); ctx.lineTo(-10, sy + 6); for (let x = -10; x <= 370; x += 10) ctx.lineTo(x, sy + Math.sin(x * 0.07 + t * 2.2) * 5); ctx.lineTo(370, H + 20); ctx.closePath(); ctx.fill(); ctx.fillStyle = 'rgba(190,190,205,0.35)'; ctx.fillRect(-10, sy + 22, 380, H); }
      ctx.restore();
      // the drag lever
      if (this.stick && !S.fixed && this.state === 'playing') { ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(this.stick.x, this.stick.y - PUSH - DRAG); ctx.lineTo(this.stick.x, this.stick.y + PUSH + DRAG); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(this.knob.x, this.knob.y, 9, 0, TAU); ctx.fill(); }
      // ---------- top: rows to go, the smoke, where it was last seen ----------
      ctx.fillStyle = '#07080b'; ctx.fillRect(0, 0, 360, 52);
      ctx.textAlign = 'left'; ctx.font = 'bold 11px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText(`ROWS TO GO ${my}`, 10, 16);
      ctx.fillStyle = '#c8cedb'; ctx.fillText('SMOKE', 206, 16); ctx.fillStyle = '#3a404b'; ctx.fillRect(250, 7, 100, 10); ctx.fillStyle = sy - P.y < 90 ? '#ff7a6a' : '#8b93a5'; ctx.fillRect(250, 7, 100 * clamp(1 - (sy - Y0) / (YB + SMOKE0 - Y0), 0, 1), 10);
      ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'left'; ctx.fillText('CALLS', 250, 34);
      for (let k = 0; k < C.CALLS; k++) { ctx.fillStyle = k < this.calls ? '#ffffff' : '#2b3039'; ctx.fillRect(292 + k * 14, 26, 10, 9); }
      ctx.fillStyle = '#8b93a5'; ctx.font = '10px monospace'; ctx.fillText(this.itVisible() ? `IT SITS IN ROW ${ir + 1}` : `LAST SEEN IN ROW ${it.seenRow + 1}. NOW: UNKNOWN`, 10, 32);
      // ---------- hints: only what applies right now ----------
      const line = (s, y, col) => { ctx.font = 'bold 12px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(8,9,12,0.85)'; const w = ctx.measureText(s).width + 14; ctx.fillRect(180 - w / 2, y - 12, w, 17); ctx.fillStyle = col; ctx.fillText(s, 180, y); };
      if (this.state === 'playing') {
        const hy = Math.min(H, 640) - 14;
        if (this.msg && this.msg.str) line(this.msg.str, hy, this.msg.col);
        else if (this.t < 5.5 && this.itVisible() && it.moves === 0) { line(`THAT IS IT, IN ROW ${ir + 1}. IT ONLY MOVES IN THE DARK`, hy - 18, '#ff7a6a'); line(this.touch ? 'DRAG UP TO WALK TO THE COCKPIT' : 'ARROW KEYS WALK. UP IS FORWARD', hy, '#c8cedb'); }
        else if (!this.firstMove) line(this.touch ? 'DRAG UP TO WALK. THE SMOKE IS COMING' : 'PRESS UP TO WALK. THE SMOKE IS COMING', hy, '#c8cedb');
        else if (this.itVisible() && ir === my) line('IT IS IN YOUR ROW. THE LIGHT HOLDS IT. GO', hy, '#ff7a6a');
        else if (this.flicker(my)) line('YOUR LIGHT IS GOING. MOVE', hy, '#ffb347');
        else if (sy - P.y < 70) line('THE SMOKE IS ON YOU. UP', hy, '#ff7a6a');
        else if (P.y < Y0 + 14 && this.open < DOOR) line('HOLD STILL. THE DOOR TAKES A MOMENT', hy, '#7fd88b');
        else if (!this.itVisible() && !this.passed && it.moves > 0 && !this.lit(my) && this.t < 40) line(this.calls > 0 ? 'IN THE DARK, AND IT IS LOOSE. FIND LIGHT, OR TAP A ROW' : 'YOU ARE IN THE DARK AND IT IS LOOSE. FIND LIGHT', hy, '#ff7a6a');
        else if (this.t < 12) line('IT CANNOT CROSS A LIT ROW UNSEEN. A LIT ROW IS SAFE', hy, '#c8cedb');
        else if (this.called === 0 && this.t < 24) line(this.touch ? 'TAP ANY ROW TO LIGHT IT FOR 2 S. YOU HAVE 3 CALLS' : 'CLICK ANY ROW TO LIGHT IT FOR 2 S (SPACE: THE ROW AHEAD). 3 CALLS', hy, '#c8cedb');
        else if (!this.itVisible() && !this.passed && it.moves > 0 && this.t < 30) line('IT IS LOOSE IN THE DARK. WAIT IN LIGHT, OR GO WHERE IT CANNOT BE', hy, '#c8cedb');
      } else if (this.state === 'ready') {
        ctx.fillStyle = 'rgba(8,9,12,0.84)'; ctx.fillRect(0, 52, 360, H);
        const y = Math.round(Math.min(H, 640) * 0.34);
        ctx.textAlign = 'center'; ctx.fillStyle = '#ffffff'; ctx.font = 'bold 22px monospace'; ctx.fillText('BLACK BOX', 180, y);
        ctx.fillStyle = '#8b93a5'; ctx.font = '12px monospace'; ctx.fillText('GREY TOY: ONE AISLE, NO ART', 180, y + 22);
        ctx.fillStyle = '#c8cedb'; ctx.font = 'bold 12px monospace';
        ['THE PLANE IS DOWN. THE CABIN IS DARK.', 'ONLY THE SEATBELT SIGNS GIVE LIGHT.', 'SOMETHING SITS IN THE CABIN.', 'IT MOVES WHEN ITS ROW IS DARK. FAST.', 'IN A LIT ROW IT SITS STILL, AND YOU ARE SAFE.', 'TAP A ROW TO LIGHT IT FOR A MOMENT. THREE CALLS.', 'SMOKE RISES FROM THE TAIL.', 'GET TO THE COCKPIT DOOR.'].forEach((str, k) => ctx.fillText(str, 180, y + 58 + k * 20));
        ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffd23a' : '#8a6c36'; ctx.font = 'bold 15px monospace'; ctx.fillText(this.touch ? 'TAP TO START' : 'CLICK TO START', 180, y + 222);
      } else {
        const won = this.state === 'won', EY = Math.round(Math.min(H, 640) * 0.36);
        ctx.fillStyle = 'rgba(8,9,12,0.8)'; ctx.fillRect(0, 0, 360, H);
        ctx.fillStyle = 'rgba(8,9,12,0.93)'; ctx.fillRect(14, EY - 30, 332, 150); ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 2; ctx.strokeRect(14, EY - 30, 332, 150);
        ctx.textAlign = 'center'; ctx.fillStyle = won ? '#7fd88b' : '#ff7a6a'; ctx.font = 'bold 20px monospace'; ctx.fillText(won ? 'INTO THE COCKPIT' : 'THE CABIN KEEPS YOU', 180, EY);
        ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px monospace'; ctx.fillText(won ? 'THE DOOR SHUTS BEHIND YOU. FOR NOW.' : this.why, 180, EY + 30);
        ctx.font = '12px monospace'; ctx.fillStyle = '#c8cedb'; ctx.fillText(`ROWS ${ROWS - 1 - my}/${ROWS}   IT MOVED ${it.moves} ROWS   TIME ${Math.round(this.t)}s`, 180, EY + 56);
        if (!won) ctx.fillText(`IT WAS IN ROW ${ir + 1} (RINGED IN RED)`, 180, EY + 76);
        if (this.endT > 1.2) { ctx.fillStyle = Math.sin(t * 4) > -0.3 ? '#ffffff' : '#8b93a5'; ctx.font = 'bold 13px monospace'; ctx.fillText(this.touch ? 'TAP TO PLAY AGAIN' : 'CLICK OR PRESS ENTER TO PLAY AGAIN', 180, EY + 106); }
      }
      ctx.restore();
    }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#07080b' });
})();
