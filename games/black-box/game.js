// BLACK BOX, chapter one: the rules of the grey toy, unchanged; the picture is drawn by pixel.js (window.BBPixel) with the studio's HD pixel engine.
// (The toy's notes:) A crashed airliner's cabin seen from above, the aisle up the middle of the screen.
// What is being tested (the doing, not the look):
//   1. The only light is the seatbelt signs: each row's sign goes on and off on its own rhythm and flickers for a moment before it goes out.
//      A lit row shows its seats and whoever sits in them. A dark row shows nothing.
//   2. Something sits in the cabin. It moves only while its row is dark, towards you, faster than you walk.
//      The moment it is in a lit row it sits still, in a seat, in plain view: it cannot cross a lit row unseen. In a lit row you are safe.
//   3. In a dark row, if it reaches you, it has you. Smoke rises from the tail, so you cannot wait for ever.
//   4. Drag up to walk forward, down to walk back (a short drag is slow, a long one fast). Stand still at the cockpit door to open it.
//      (Thomas, 12 Dec, by card "Anywhere in the cabin":) the drag is a free stick: walk any way, up and down the aisle and sideways into the gap
//      in front of each row's seats; the seats block you. In the dark it comes for you there too: along the aisle to your row, then into the gap.
//   5. (Thomas's yes, 7 Dec) The call button: tap any row to light it for two seconds, three times a run. You make the wall, or the reveal, yourself.
// The mission: from the tail to the cockpit door, past it, and through.
// (10 Dec, his "improve what we already have": the numbers retuned, no rule added; measured with tools/dev/bbfeel.py, see the decision log.)
(function () {
  'use strict';
  const S = window.Studio, RES = 1, TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ROWS = 16, ROWH = 30, Y0 = 76, AX = 180, CX0 = 70, CX1 = 290, AX0 = 164, AX1 = 196;   // the cabin: 16 rows, the door above row 0, the tail below row 15
  const SEATC = [88, 116, 144, 216, 244, 272], ITX = [144, 216];      // the seats' centres across the cabin (as pixel.js draws them); the aisle seats, where it sits on reaching a lit row from the aisle
  const GAP0 = 0.5, GAP1 = 4;      // where you can stand in a row away from the aisle: the gap between the seat back ahead (it ends 4 above the row) and the front of this row's cushions (5 below its top), your centre kept inside the row
  // can you stand here? the aisle, all its length; or the gap in front of a row's seats, wall to wall
  const walkable = (x, y) => { if (y < Y0 + 6 || y > YB - 6) return false; if (x >= AX0 + 5 && x <= AX1 - 5) return true; if (x < CX0 + 6 || x > CX1 - 6) return false; const oy = y - rowY(rowOf(y)); return oy >= GAP0 && oy <= GAP1; };
  // the numbers of the toy, in one place so that the test scripts can try others (window.__bbCfg before the game loads)
  const C = Object.assign({
    WALK: 60, VIT: 110, WAKE: 0.8, CATCH: 15, EYES: 46,      // you walk (a brisk walk through a wreck; 80 was a jog); in the dark it comes faster; it takes a moment to get up when its light goes
    HOLD: 1.6,                                               // a sign over it holds at most this long once it sits there (0 = the sign keeps its own time)
    ON0: 2, ON1: 4, OFF0: 3, OFF1: 6, FLICK: 0.7,            // seconds a sign stays on, stays off, and flickers before going out
    SMOKE: 26, SMOKE0: 160, DOOR: 3,                         // the smoke rises so fast from so far below the tail (18 never came near a player who kept moving: waiting for ever won); the door is jammed, so long to force (2)
    IT0: 5, IT1: 8, ITLIT: 2.5, STARTLIT: 6,                 // it starts in one of these rows (mid-cabin; 3-6 met you near the door), lit this long; your own row stays lit this long
    CALLS: 3, CALLT: 2, TAP: 0.3,                            // calls a run, seconds a call lights a row, the longest press that still counts as a tap
  }, window.__bbCfg || {});
  const WALK = C.WALK, VIT = C.VIT, WAKE = C.WAKE, CATCH = C.CATCH, EYES = C.EYES, FLICK = C.FLICK, SMOKE = C.SMOKE, SMOKE0 = C.SMOKE0, DOOR = C.DOOR, DRAG = 5, PUSH = 40;
  const YB = Y0 + ROWS * ROWH;
  const rowOf = (y) => clamp(Math.floor((y - Y0) / ROWH), 0, ROWS - 1);
  const rowY = (r) => Y0 + r * ROWH;

  // the sounds (8 Dec, third pass): the danger loudest during play (a sign going out near you, it moving, it caught by the light), the friendly ones softer;
  // every sound has energy above 400 Hz so a phone speaker plays it (the toy's steps and light-out were pure low tones a phone cannot play)
  S.defineSfx('ding', [{ type: 'sine', f0: 1240, f1: 1230, at: 0, dur: 0.16, vol: 0.035 }, { type: 'sine', f0: 1860, f1: 1850, at: 0, dur: 0.08, vol: 0.012 }]);
  S.defineSfx('out', [{ type: 'noise', at: 0, dur: 0.018, vol: 0.2 }, { type: 'square', f0: 330, f1: 95, at: 0.01, dur: 0.22, vol: 0.063 }]);
  S.defineSfx('buzz', [{ type: 'sawtooth', f0: 240, f1: 240, at: 0, dur: 0.05, vol: 0.075 }, { type: 'sawtooth', f0: 240, f1: 240, at: 0.12, dur: 0.05, vol: 0.075 }]);
  S.defineSfx('creak', [{ type: 'sawtooth', f0: 430, f1: 290, at: 0, dur: 0.24, vol: 0.075 }, { type: 'square', f0: 215, f1: 150, at: 0.02, dur: 0.2, vol: 0.0375 }]);
  S.defineSfx('sit', [{ type: 'noise', at: 0, dur: 0.06, vol: 0.11 }, { type: 'sine', f0: 110, f1: 70, at: 0, dur: 0.14, vol: 0.12 }, { type: 'sawtooth', f0: 520, f1: 370, at: 0.03, dur: 0.14, vol: 0.05 }]);
  S.defineSfx('step', [{ type: 'sine', f0: 140, f1: 90, at: 0, dur: 0.06, vol: 0.09 }, { type: 'noise', at: 0, dur: 0.022, vol: 0.04 }]);
  S.defineSfx('caught', [{ type: 'sawtooth', f0: 420, f1: 70, at: 0, dur: 0.35, vol: 0.16 }, { type: 'noise', at: 0, dur: 0.2, vol: 0.12 }]);
  S.defineSfx('door', [{ type: 'noise', at: 0, dur: 0.012, vol: 0.11 }, { type: 'square', f0: 300, f1: 280, at: 0, dur: 0.03, vol: 0.055 }]);
  S.defineSfx('won', [523, 659, 784, 1047].map((f, i) => ({ type: 'triangle', f0: f, f1: f, at: i * 0.1, dur: 0.22, vol: 0.12 })));
  S.defineSfx('lost', [{ type: 'sawtooth', f0: 200, f1: 50, at: 0, dur: 0.8, vol: 0.14 }]);
  // the body and the wreck (played by the picture, never by the rules): a heartbeat, a cough, the hull groaning
  S.defineSfx('heart', [{ type: 'sine', f0: 68, f1: 48, at: 0, dur: 0.13, vol: 0.2 }, { type: 'triangle', f0: 150, f1: 105, at: 0, dur: 0.08, vol: 0.06 }, { type: 'noise', bp: 220, q: 2.5, at: 0, dur: 0.06, vol: 0.3 },
    { type: 'sine', f0: 62, f1: 45, at: 0.2, dur: 0.12, vol: 0.14 }, { type: 'triangle', f0: 135, f1: 95, at: 0.2, dur: 0.07, vol: 0.04 }, { type: 'noise', bp: 200, q: 2.5, at: 0.2, dur: 0.05, vol: 0.2 }]);
  S.defineSfx('cough', [{ type: 'noise', bp: 950, q: 1.3, at: 0, dur: 0.1, vol: 0.32, att: 0.006 }, { type: 'sawtooth', f0: 240, f1: 170, at: 0, dur: 0.07, vol: 0.018 }, { type: 'noise', bp: 700, q: 1.3, at: 0.15, dur: 0.12, vol: 0.24, att: 0.006 }, { type: 'sawtooth', f0: 210, f1: 150, at: 0.15, dur: 0.08, vol: 0.013 }]);
  S.defineSfx('groan', [{ type: 'sawtooth', f0: 96, f1: 72, at: 0, dur: 1.5, vol: 0.05, att: 0.3 }, { type: 'sawtooth', f0: 143, f1: 109, at: 0.05, dur: 1.3, vol: 0.03, att: 0.35 }, { type: 'noise', bp: 320, q: 3, at: 0, dur: 1.1, vol: 0.16, att: 0.25 },
    { type: 'square', f0: 640, f1: 590, at: 0.45, dur: 0.4, vol: 0.01, att: 0.1 }, { type: 'noise', bp: 1800, q: 4, at: 0.55, dur: 0.35, vol: 0.05, att: 0.05 }]);

  let current = null, started = false, runs = 0;      // the first run waits for a tap; later runs start at once, each with new lights and seating

  class Toy extends Phaser.Scene {
    constructor() { super('toy'); }

    create() {
      current = this;
      this.H = S.view.height;
      if (!S.fixed) { runs += 1; S.seed = (Date.now() % 1000003) + runs * 7919; }      // the test tools pass a seed; a person gets a different cabin every run
      this.C = C; if (!window.__bbHooked) { window.__bbHooked = true; this.game.events.on('postrender', () => current && current.draw()); }
      this.rand = S.rng(S.seed); this.fx = S.rng(S.seed * 7 + 3);
      this.t = 0; this.state = S.fixed || started ? 'playing' : 'ready'; this.endT = 0;
      this.p = { x: AX, y: rowY(ROWS - 1) + ROWH / 2, th: 0, vx: 0, vy: 0, still: 0, stepT: 0 };
      const itRow = C.IT0 + Math.floor(this.rand() * (C.IT1 - C.IT0 + 1));          // between you and the door
      this.it = { x: ITX[itRow % 2], y: rowY(itRow) + ROWH / 2, frozen: true, wake: WAKE, seat: itRow % 2, moves: 0, lastRow: itRow, seenRow: itRow, revealed: 0 };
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
      this.keys = !S.fixed && this.input.keyboard ? this.input.keyboard.addKeys('W,S,A,D,UP,DOWN,LEFT,RIGHT,ENTER,SPACE') : null;
      this.prim = null; this.sec = {}; this.seen = {};      // the finger that walks, and any other finger (a second thumb tapping a row)
      if (!S.fixed && this.input.manager.pointersTotal < 2) this.input.addPointer(1);
      if (!S.fixed) for (const q of this.input.manager.pointers) this.seen[q.id] = q.downTime;      // the tap that restarted the run (play again goes straight to playing) is not a call      // Phaser tracks one finger unless asked: a second thumb's tap was dropped
    }

    // which row a tap on the screen calls: the picture knows its camera; with no picture (the bot test) the screen is the cabin
    tapRow(x, y) { const f = window.BBPixel && window.BBPixel.rowAt; if (f && window.BBPixel.cache()) return f(x, y); return y >= Y0 && y < YB && x > CX0 - 12 && x < CX1 + 12 ? rowOf(y) : -1; }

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

    otherFingers(pts, touching) {      // a short tap by a finger other than the walking one calls the row under it, as a tap with the walking finger does
      for (const q of pts) {
        if (q === this.prim) continue;
        const s = this.sec[q.id];
        if (q.isDown && (!s || s.dt !== q.downTime)) this.sec[q.id] = { dt: q.downTime, t0: this.t, x: q.x, y: q.y, moved: this.swallow ? 99 : 0, row: this.tapRow(q.x / RES, q.y / RES) };
        else if (q.isDown) s.moved = Math.max(s.moved, Math.abs(q.x - s.x) / RES, Math.abs(q.y - s.y) / RES);
        else if (s) { s.moved = Math.max(s.moved, Math.abs(q.upX - s.x) / RES, Math.abs(q.upY - s.y) / RES); delete this.sec[q.id]; this.seen[q.id] = s.dt; if (this.t - s.t0 < C.TAP && s.moved < 8 && s.row >= 0) this.call(s.row); }
        else if (!this.swallow && q.downTime > (this.seen[q.id] || 0) && q.upTime >= q.downTime) {      // pressed and lifted between two frames (a quick tap or click, by any finger)
          this.seen[q.id] = q.downTime;
          if (q.upTime - q.downTime < C.TAP * 1000 && Math.max(Math.abs(q.upX - q.downX), Math.abs(q.upY - q.downY)) / RES < 8) { const r = this.tapRow(q.downX / RES, q.downY / RES); if (r >= 0) this.call(r); }
        }
      }
    }

    update(time, delta) {
      const dt = Math.min(delta / 1000, 1 / 30), P = this.p, it = this.it;
      S.input.update();
      this.t += dt; this.shake = Math.max(0, this.shake - dt * 14);
      if (this.msg && (this.msg.t -= dt) <= 0) this.msg = null;
      if (this.state !== 'playing' && !S.fixed) for (const q of this.input.manager.pointers) this.seen[q.id] = q.downTime;      // presses before the run (the start tap) or after it are never calls
      if (this.state === 'ready') { if (S.input.pressed || (this.keys && this.keys.ENTER.isDown)) { this.state = 'playing'; started = true; this.swallow = true; } return; }
      if (this.state !== 'playing') { this.endT += dt; if (this.endT > (this.state === 'won' ? 2.2 : 1.5) && (S.input.pressed || (this.keys && this.keys.ENTER.isDown))) this.scene.restart(); return; }
      // ---------- input: a vertical drag walks; up is forward ----------
      let sx = 0, sy = 0;      // the stick: where you push, as a fraction of a full push (up is forward)
      let touching, px, py;
      if (S.fixed) { touching = S.input.down; px = S.input.x / RES; py = S.input.y / RES; }
      else {      // the walking finger is the one that came down first; it alone moves the lever
        const pts = this.input.manager.pointers;
        if (this.prim && !this.prim.isDown) this.prim = null;
        if (!this.prim) { let best = null; for (const q of pts) if (q.isDown && (!best || q.downTime < best.downTime)) best = q; if (best) { if (this.press) { this.press = null; this.stick = null; this.knob = null; } this.prim = best; delete this.sec[best.id]; this.seen[best.id] = best.downTime; } }      // a finger that takes over (the walking one lifted) starts its own lever, not the old one's
        touching = !!this.prim; px = (touching ? this.prim.x : S.input.x) / RES; py = (touching ? this.prim.y : S.input.y) / RES;
        this.otherFingers(pts, touching);
      }
      if (touching && !this.press) { this.press = { x: px, y: py, ox: px, oy: py, t0: this.t, moved: 0, row: this.tapRow(px, py) }; if (this.swallow) this.press.moved = 99; }      // the touch that started the run is not a call
      else if (S.fixed && S.input.pressed && !touching && !this.press && !this.swallow && this.tapRow(px, py) >= 0) this.call(this.tapRow(px, py));      // a tap that began and ended between two frames (the tools'; a person's is read from the finger itself in otherFingers: S.input.pressed is also set by UP, W and SPACE, so walking by keys spent a call at the mouse)
      if (!touching) this.swallow = false;
      if (this.press) {
        this.press.moved = Math.max(this.press.moved, Math.abs(px - this.press.ox), Math.abs(py - this.press.oy));
        let dx = px - this.press.x, dy = py - this.press.y, d = Math.hypot(dx, dy);
        if (d > PUSH + DRAG) { const k = (d - PUSH - DRAG) / d; this.press.x += dx * k; this.press.y += dy * k; dx = px - this.press.x; dy = py - this.press.y; d = PUSH + DRAG; }      // the stick follows the thumb past its range, so turning round is quick
        const f = d > 0 ? clamp((d - DRAG) / PUSH, 0, 1) / d : 0; sx = dx * f; sy = dy * f;      // any way: a short push is slow, a long one fast
        this.stick = { x: this.press.x, y: this.press.y }; this.knob = { x: this.press.x + dx, y: this.press.y + dy };
        if (!touching) {      // a short press that did not move is a tap: it calls the row under the finger
          const pr = this.press; this.press = null; this.stick = null; this.knob = null; sx = 0; sy = 0;
          if (this.t - pr.t0 < C.TAP && pr.moved < 8 && pr.row >= 0) this.call(pr.row);      // the row under the finger when it touched, even if the view moved since
        }
      }
      const K = this.keys;
      if (K) { const kx = (K.RIGHT.isDown || K.D.isDown ? 1 : 0) - (K.LEFT.isDown || K.A.isDown ? 1 : 0), ky = (K.DOWN.isDown || K.S.isDown ? 1 : 0) - (K.UP.isDown || K.W.isDown ? 1 : 0); if (kx || ky) { const n = Math.hypot(kx, ky); sx = kx / n; sy = ky / n; } if (Phaser.Input.Keyboard.JustDown(K.SPACE)) this.call(Math.max(0, this.myRow() - 1)); }
      // ---------- you: anywhere you can stand ----------
      const sp = Math.hypot(sx, sy);
      if (sp > 0.05) {
        // help into and out of the gaps: pushing sideways near a row's gap slides you to it, pushing along the aisle from a gap draws you back to the aisle
        const inAisle = P.x >= AX0 + 5 && P.x <= AX1 - 5, gy = rowY(rowOf(P.y)) + (GAP0 + GAP1) / 2;
        let vx = sx, vy = sy;
        if (inAisle && Math.abs(sx) > Math.abs(sy) && Math.abs(P.y - gy) > 1.6 && Math.abs(P.y - gy) < 13) vy = Math.sign(gy - P.y) * Math.max(Math.abs(vy), 0.7 * Math.abs(sx));
        if (!inAisle && Math.abs(sy) > Math.abs(sx)) vx = Math.sign(AX - P.x) * Math.max(Math.abs(vx), Math.abs(sy));
        const nx = P.x + vx * WALK * dt, ny = P.y + vy * WALK * dt;
        if (walkable(nx, ny)) { P.x = nx; P.y = ny; } else if (walkable(nx, P.y)) P.x = nx; else if (walkable(P.x, ny)) P.y = ny;
        P.still = 0; this.firstMove = true; if ((P.stepT -= sp * dt) <= 0) { P.stepT = 0.34; S.sfx('step', 0.9 + this.fx() * 0.2); }
      } else P.still += dt;
      P.th = sp; P.vx = sx; P.vy = sy;      // how hard you push (0-1) and which way: the picture walks and turns you by these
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
        else if (Math.abs(it.y - P.y) > 2.5 && Math.abs(it.x - AX) > 1) {      // in a gap or a seat and you are not level with it: back out to the aisle first
          if (Math.abs(it.x - AX) < 40 && Math.abs(it.x - ITX[it.x < AX ? 0 : 1]) < 2) it.x = AX;      // from the aisle seat it is in the aisle at once (as before you could move sideways)
          else it.x += Math.sign(AX - it.x) * Math.min(Math.abs(AX - it.x), VIT * dt);
        }
        else if (Math.abs(it.y - P.y) > 2.5) {      // along the aisle, always towards you
          const dir = Math.sign(P.y - it.y) || -1;
          let ny = clamp(it.y + dir * Math.min(VIT * dt, Math.abs(P.y - it.y)), Y0 + 4, YB - 4);
          const nr = rowOf(ny);
          if (nr !== r && this.lit(nr)) ny = dir > 0 ? rowY(nr) + 3 : rowY(nr + 1) - 3;      // into the light, and no further
          if (nr !== r) { it.moves += 1; it.lastRow = nr; if (Math.abs(nr - this.myRow()) <= 5) S.sfx('creak', 0.8 + 0.5 * (1 - Math.abs(nr - this.myRow()) / 5)); }
          it.y = ny;
          if (nr !== r && this.lit(nr)) { this.sit(nr); it.wake = WAKE; it.seenRow = nr; }
        }
        else it.x += Math.sign(P.x - it.x) * Math.min(Math.abs(P.x - it.x), VIT * dt);      // level with you: into the gap after you
      }
      if (!this.passed && it.y > P.y) { this.passed = true; this.say('IT IS BEHIND YOU NOW', '#ffd23a'); }
      if (Math.hypot(it.x - P.x, it.y - P.y) < CATCH && it.wake <= 0 && !this.lit(this.myRow()) && !this.lit(this.itRow())) { this.lostAt = this.myRow(); this.finish(false, 'IT TOOK YOU IN ROW ' + (this.myRow() + 1)); return; }
      // ---------- the smoke ----------
      this.smokeY -= SMOKE * dt;
      if (P.y > this.smokeY - 4) { this.finish(false, 'THE SMOKE TOOK YOU IN ROW ' + (this.myRow() + 1)); return; }
      // ---------- the door ----------
      const atDoor = P.y < Y0 + 14 && Math.abs(P.x - AX) < 16;
      if (atDoor && P.still > 0.1) { const o0 = this.open; this.open += dt; if (Math.floor(this.open * 4) !== Math.floor(o0 * 4)) S.sfx('door'); if (this.open >= DOOR) { this.finish(true); return; } }
      else this.open = Math.max(0, this.open - dt * 2);
    }

    // it sits down in the light: in a seat, in plain view, and the sign over it will not hold for long
    sit(r) { const it = this.it; it.frozen = true; if (Math.abs(it.x - AX) < 6) it.x = ITX[r % 2]; else it.x = SEATC.reduce((a, c) => (Math.abs(c - it.x) < Math.abs(a - it.x) ? c : a), SEATC[0]); it.seat = it.x < AX ? 0 : 1; S.sfx('sit'); if (C.HOLD > 0) this.lights[r].left = Math.min(this.lights[r].left, C.HOLD); if (it.moves > 0 && it.revealed === 0) { it.revealed = this.t; this.say('THERE. IT MOVED IN THE DARK', '#ff7a6a'); } }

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
        const at = (r) => { const q = window.BBPixel && window.BBPixel.rowPoint && window.BBPixel.rowPoint(r); return q || [(AX + 70) * RES, (rowY(r) + ROWH / 2) * RES]; };      // where row r is on the screen (the picture's camera decides)
        let lastR = -1, lastT2 = -9;      // a person remembers the row they have just called, and does not call it again straight away (with a slow thumb the same decision would otherwise repeat until the light shows)
        const down = (r) => { tapping = r; lastR = r; lastT2 = self.t; const [x, y] = at(r); return { down: true, x, y }; };
        const tap = (r) => { if (r === lastR && self.t - lastT2 < 1.2) return rest(); if (phase === 'rest') return down(r); phase = 'rest'; tapNext = r; return { down: false, x: AX * RES, y: 400 * RES }; };      // the call button: lift the thumb, touch row r, lift again
        const go = (dir) => {      // dir: +1 forward (up the screen), -1 back, 0 stand
          if (dir === 0) return rest();
          if (phase === 'rest') { phase = 'origin'; return { down: true, x: AX * RES, y: 400 * RES }; }
          phase = 'drag'; return { down: true, x: AX * RES, y: (400 - dir * (DRAG + PUSH + 4)) * RES };
        };
        const nearestLit = (from, dir, limit) => { for (let r = from + dir, k = 0; r >= 0 && r < ROWS && k < (limit || ROWS); r += dir, k++) if (self.lit(r)) return r; return -1; };
        return () => {
          const P = self.p, it = self.it, my = self.myRow(), dt = self.t - lastT; lastT = self.t;
          const smokeNear = self.smokeY - P.y < 48, atDoor = P.y < Y0 + 14;
          if (tapping >= 0) { const r = tapping; tapping = -1; const [x, y] = at(r); return { down: false, x, y }; }      // lift where it touched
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
        observe: () => ({ t: this.t, calls: this.calls, p: Math.round(this.p.y), px: Math.round(this.p.x), itx: Math.round(this.it.x), row: this.myRow(), it: [Math.round(this.it.y), this.itRow(), this.it.frozen, this.itVisible()], moves: this.it.moves, passed: this.passed, smoke: Math.round(this.smokeY), open: +this.open.toFixed(1), lights: this.lights.map((L, r) => this.lit(r) ? (this.flicker(r) ? 2 : 1) : 0), left: this.lights.map((L, r) => +this.remain(r).toFixed(1)) }),
        status: () => ({ state: this.state, score: (ROWS - 1 - this.myRow()) * 5 + (this.state === 'won' ? 100 : 0), time: this.t }),
        reset: (seed) => { S.seed = seed; this.scene.restart(); },
        policies: { intended: make(), showcase: make(), fair: make('fair'), naive: make('naive'), lightonly: make('lightonly'), tapper: make('tapper'), person: lag(make('fair'), 27), person60: lag(make('fair'), 36) },
      });
    }

    draw() { if (S.mode === 'bot' || !this.game.context) return; window.BBPixel.frame(this, this.game.context); }
  }

  S.createGame({ smooth: true, width: 360, height: 640, res: RES, scenes: [Toy], backgroundColor: '#04030a' });
})();
